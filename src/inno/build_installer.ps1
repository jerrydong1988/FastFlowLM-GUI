<#
.SYNOPSIS
    Stages FastFlowLM (flm.exe + FastFlowLM.exe + DLLs + xclbins) and builds the single-file Windows installer.
.DESCRIPTION
    Builds src\inno\output\FastFlowLM-Setup.exe using Inno Setup 6 (ISCC.exe).
#>
[CmdletBinding()]
param(
    [string]$OutputDir
)

$ErrorActionPreference = 'Stop'
$InnoDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SrcDir = Split-Path -Parent $InnoDir
$OutDir = Join-Path $SrcDir 'out'

if (-not (Test-Path (Join-Path $OutDir 'flm.exe'))) {
    throw "Missing $OutDir\flm.exe. Build FastFlowLM first with src\WinSetup.ps1."
}
if (-not (Test-Path (Join-Path $OutDir 'FastFlowLM.exe'))) {
    throw "Missing $OutDir\FastFlowLM.exe. Build the FastFlowLM GUI target first."
}

function Find-Iscc {
    $cmd = Get-Command iscc -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $candidates = @(
        "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
        "${env:ProgramFiles}\Inno Setup 6\ISCC.exe",
        "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) { return $c }
    }
    return $null
}

$iscc = Find-Iscc
if (-not $iscc) {
    throw "Inno Setup 6 (ISCC.exe) was not found. Install it with: winget install --id JRSoftware.InnoSetup -e"
}

$stageDir = Join-Path $InnoDir 'stage'
if (Test-Path $stageDir) {
    Remove-Item -LiteralPath $stageDir -Recurse -Force
}
New-Item -ItemType Directory -Path $stageDir | Out-Null

try {
    Copy-Item (Join-Path $OutDir 'flm.exe') $stageDir -Force
    Copy-Item (Join-Path $OutDir 'FastFlowLM.exe') $stageDir -Force
    Copy-Item (Join-Path $OutDir '*.dll') $stageDir -Force
    Copy-Item (Join-Path $SrcDir 'model_list.json') $stageDir -Force
    Copy-Item (Join-Path $SrcDir 'model_info.json') $stageDir -Force

    & (Join-Path $InnoDir 'write_payload.ps1')

    $isccArgs = @()
    if ($OutputDir) {
        New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
        $isccArgs += "/O$((Resolve-Path $OutputDir).Path)"
    }
    $isccArgs += (Join-Path $InnoDir 'flm.iss')

    Write-Host "Building FastFlowLM-Setup.exe with $iscc ..."
    & $iscc @isccArgs
    if ($LASTEXITCODE -ne 0) {
        throw "ISCC failed with exit code $LASTEXITCODE"
    }
}
finally {
    if (Test-Path $stageDir) {
        Remove-Item -LiteralPath $stageDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$finalExe = if ($OutputDir) { Join-Path (Resolve-Path $OutputDir).Path 'FastFlowLM-Setup.exe' } else { Join-Path $InnoDir 'output\FastFlowLM-Setup.exe' }
$hash = (Get-FileHash -LiteralPath $finalExe -Algorithm SHA256).Hash
"$hash  $([IO.Path]::GetFileName($finalExe))" | Set-Content -LiteralPath "$finalExe.sha256" -Encoding ascii
Write-Host "Installer ready: $finalExe"
