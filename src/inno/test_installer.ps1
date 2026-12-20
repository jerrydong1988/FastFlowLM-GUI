#Requires -Version 7
<#
.SYNOPSIS
  Build an unprivileged test installer and exercise real Windows file locks.
  Run after staging src\out. ScratchRoot must be a dedicated test directory.
  The production installer is never run. No PATH, shell or app registration.
#>
[CmdletBinding()]
param([Parameter(Mandatory)][string]$ScratchRoot)
$ErrorActionPreference = 'Stop'
$parent = (Get-Item -LiteralPath $ScratchRoot)
if (!$parent.PSIsContainer -or $parent.LinkType) { throw 'Use a real scratch directory' }
$id = [guid]::NewGuid().ToString('N')
$root = Join-Path $parent.FullName "flm-test-$id"
$src = Split-Path $PSScriptRoot -Parent
$fixture = Join-Path $root 'src'
$inno = Join-Path $fixture 'inno'
$app = Join-Path $root 'installed'
$exe = Join-Path $inno 'output\FastFlowLM-Setup.exe'
$zlib = Join-Path $app 'zlib1.dll'
$catalog = Join-Path $app 'model_info.json'
$originalTemp = $env:TEMP
$originalTmp = $env:TMP

function Assert-Result($Condition, [string]$Message) {
    if (!$Condition) { throw $Message }
}

function Invoke-Fixture([string]$Name, [int]$ExpectedExit, [string]$Program = $exe) {
    $log = Join-Path $root "$Name.log"
    $p = Start-Process -FilePath $Program -WindowStyle Hidden -Wait -PassThru -ArgumentList @(
        '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', ('/LOG="' + $log + '"'))
    if ($p.ExitCode -ne $ExpectedExit) {
        Get-Content -LiteralPath $log -Tail 16 | Write-Host
        throw "$Name exited $($p.ExitCode), expected $ExpectedExit"
    }
    Write-Host "$Name exited $($p.ExitCode) as expected"
    Get-Content -LiteralPath $log -Raw
}

function Assert-Payload {
    foreach ($entry in $expected.GetEnumerator()) {
        $path = Join-Path $app $entry.Key
        Assert-Result ((Get-FileHash -LiteralPath $path).Hash -eq $entry.Value) "Mismatch in $path"
    }
    Write-Host "Verified $($expected.Count) payload files"
}

function Invoke-WithReadLock([string]$Path, [scriptblock]$Action) {
    $lock = [IO.File]::Open($Path, 'Open', 'Read', 'Read')
    try { & $Action } finally { $lock.Dispose() }
}

New-Item -ItemType Directory -Path $root | Out-Null
try {
    $env:TEMP = $env:TMP = $root
    $out = Join-Path $fixture 'out'
    New-Item -ItemType Directory -Path $inno,$out | Out-Null
    Copy-Item "$PSScriptRoot\logo.ico","$PSScriptRoot\build_installer.ps1","$PSScriptRoot\write_payload.ps1" $inno
    Copy-Item "$src\out\flm.exe","$src\out\FastFlowLM.exe","$src\out\*.dll" $out
    Copy-Item "$src\model_info.json","$src\model_list.json" $fixture
    Copy-Item "$src\xclbins" $fixture -Recurse
    Copy-Item "$src\..\THIRD_PARTY_NOTICES.txt" $root

    # Keep the exact [Files], preflight and uninstall checks. Remove machine
    # integration and force a fresh AppId, destination and unelevated process.
    $iss = Get-Content -LiteralPath "$PSScriptRoot\flm.iss" -Raw
    $iss = $iss.Substring(0,$iss.IndexOf('[Icons]')) + $iss.Substring($iss.IndexOf('[Code]'))
    $iss = $iss.Substring(0,$iss.IndexOf('procedure CurStepChanged'))
    $isolated = @"
AppId=FLMTest$id
PrivilegesRequired=lowest
CreateUninstallRegKey=no
UsePreviousAppDir=no
"@
    $iss = $iss -replace '(?m)^AppId=.*$', $isolated
    $iss = $iss.Replace('{commonpf64}\flm', $app).Replace('ChangesEnvironment=yes','ChangesEnvironment=no')
    $iss = $iss.Replace('Compression=lzma2/normal','Compression=none')
    Assert-Result ($iss.Contains("DefaultDirName=$app") -and $iss.Contains("AppId=FLMTest$id") -and
        $iss -notmatch 'RegWrite|RegDelete|taskkill|\[Icons\]|\[Run\]|\[Registry\]|commonpf') 'Isolation failed'
    Set-Content -LiteralPath "$inno\flm.iss" -Value $iss -Encoding utf8BOM
    & "$inno\build_installer.ps1" | Out-Null
    $expected = @{}
    foreach ($f in Get-ChildItem -LiteralPath $out -File) { $expected[$f.Name] = (Get-FileHash $f.FullName).Hash }
    foreach ($f in Get-Item "$fixture\model*.json","$inno\logo.ico","$root\THIRD_PARTY_NOTICES.txt") {
        $expected[$f.Name] = (Get-FileHash $f.FullName).Hash
    }
    foreach ($f in Get-ChildItem -LiteralPath "$fixture\xclbins" -Recurse -File) {
        $expected[$f.FullName.Substring($fixture.Length+1)] = (Get-FileHash -LiteralPath $f.FullName).Hash
    }

    $null = Invoke-Fixture 'install' 0
    Assert-Payload
    $timestamp = ([datetime]'2001-02-03T04:05:06Z').ToUniversalTime()
    [IO.File]::SetLastWriteTimeUtc($zlib,$timestamp)
    $mod = [Runtime.InteropServices.NativeLibrary]::Load($zlib)
    try {
        Set-Content $catalog 'upgrade this file'
        $log = Invoke-Fixture 'mapped-identical' 0
        Assert-Result ($log.Contains("Keeping identical file: $zlib")) 'Mapped DLL was not skipped'
        Assert-Result ([IO.File]::GetLastWriteTimeUtc($zlib) -eq $timestamp) 'DLL timestamp changed'
        Assert-Payload
    } finally { [Runtime.InteropServices.NativeLibrary]::Free($mod) }

    Invoke-WithReadLock $zlib { $null = Invoke-Fixture 'shared-identical' 0 }
    # Simulate old files with the same size and timestamp as the packaged DLL.
    $bytes = [IO.File]::ReadAllBytes($zlib)
    $bytes[-1] = $bytes[-1] -bxor 1
    [IO.File]::WriteAllBytes($zlib,$bytes)
    [IO.File]::SetLastWriteTimeUtc($zlib,[IO.File]::GetLastWriteTimeUtc("$out\zlib1.dll"))
    Set-Content $catalog 'sentinel'
    $kernel = (Get-ChildItem "$app\xclbins" -Recurse -File | Select-Object -First 1).FullName
    Set-Content $kernel 'older kernel'
    Invoke-WithReadLock $zlib {
        Invoke-WithReadLock $kernel {
            $log = Invoke-Fixture 'locked-different' 7
            foreach ($file in $zlib,$kernel) {
                Assert-Result ($log.Contains("Blocked before changes: $file")) "Missed lock on $file"
            }
            Assert-Result ((Get-Content $catalog -Raw).Trim() -eq 'sentinel') 'Partial upgrade'
        }
    }
    Invoke-WithReadLock "$app\flm.exe" { $null = Invoke-Fixture 'active-cli' 7 }
    $null = Invoke-Fixture 'retry' 0
    Assert-Payload
    $null = Invoke-Fixture 'uninstall' 0 "$app\unins000.exe"
    foreach ($name in $expected.Keys) {
        Assert-Result (!(Test-Path -LiteralPath (Join-Path $app $name))) "Not removed: $name"
    }
    Write-Host 'PASS installer lock regression'
} finally {
    $env:TEMP = $originalTemp
    $env:TMP = $originalTmp
    $resolved = (Resolve-Path -LiteralPath $root).Path
    if ($resolved -ne (Join-Path $parent.FullName "flm-test-$id") -or (Get-Item $resolved).LinkType -or
        (Get-ChildItem -LiteralPath $resolved -Force -Recurse -Attributes ReparsePoint)) {
        throw "Refusing to clean unexpected test path $resolved"
    }
    Remove-Item -LiteralPath $resolved -Recurse -Force
}
