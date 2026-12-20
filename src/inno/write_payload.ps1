# Both staging entry points call this before ISCC. Explicit entries keep the
# replacement check and preflight inventory in sync, including nested kernels.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$stage = Join-Path $PSScriptRoot 'stage'
$kernels = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\xclbins')).Path
$files = [Collections.Generic.List[string]]::new()
$checks = [Collections.Generic.List[string]]::new()

function Add-InstallerFile([string]$Source, [string]$Target) {
    # These names are inserted into both ISPP and Pascal string literals.
    if ($Target -notmatch '^[a-zA-Z0-9_. -]+(\\[a-zA-Z0-9_. -]+)*$' -or
        $Target.Split('\') -contains '..') { throw "Unsupported payload name: $Target" }
    $dir = [IO.Path]::GetDirectoryName($Target)
    $dest = '{app}'
    if ($dir) { $dest += '\' + $dir }
    # GetSHA256OfFile is evaluated by the compiler against the actual Source.
    $digest = '{#GetSHA256OfFile("' + $Source + '")}'
    $files.Add(('Source: "{0}"; DestDir: "{1}"; Flags: ignoreversion; Check: NeedsCopy(''{2}'', ''{3}'')' -f $Source,$dest,$Target,$digest))
    $checks.Add(("  InspectTarget('{0}', '{1}', Installing, Problems, Blocked);" -f $Target,$digest))
}

foreach ($name in 'FastFlowLM.exe','flm.exe','model_list.json','model_info.json') {
    Add-InstallerFile "stage\$name" $name
}
$dlls = @(Get-ChildItem -LiteralPath $stage -Filter '*.dll' -File | Sort-Object Name)
if (!$dlls.Count) { throw 'No staged runtime DLLs' }
foreach ($dll in $dlls) { Add-InstallerFile "stage\$($dll.Name)" $dll.Name }
Add-InstallerFile 'logo.ico' 'logo.ico'
Add-InstallerFile '..\..\THIRD_PARTY_NOTICES.txt' 'THIRD_PARTY_NOTICES.txt'
$assets = @(Get-ChildItem -LiteralPath $kernels -File -Recurse | Sort-Object FullName)
if (!$assets.Count) { throw 'No kernel payload' }
foreach ($asset in $assets) {
    $name = 'xclbins\' + $asset.FullName.Substring($kernels.Length + 1)
    Add-InstallerFile "..\$name" $name
}

$files | Set-Content -LiteralPath (Join-Path $stage 'files.iss') -Encoding ascii
$checks | Set-Content -LiteralPath (Join-Path $stage 'preflight.iss') -Encoding ascii
Write-Host "Prepared $($files.Count) payload entries."
