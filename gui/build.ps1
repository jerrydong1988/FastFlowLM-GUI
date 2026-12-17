$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$repo = Split-Path $root -Parent
$runtime = Join-Path $repo "src\out"
$flm = Join-Path $runtime "flm.exe"
if (-not (Test-Path -LiteralPath $flm)) {
    throw "src\out\flm.exe is missing. Build it with src\WinSetup.ps1 first. On Chinese Windows, configure with MSVC /utf-8."
}

$artifacts = Join-Path $root "artifacts"
$managerOut = Join-Path $artifacts "manager"
$setupOut = Join-Path $artifacts "setup"
$managerZip = Join-Path $artifacts "manager.zip"
$flmZip = Join-Path $artifacts "flm.zip"

if (Test-Path $artifacts) {
    Remove-Item -LiteralPath $artifacts -Recurse -Force
}
New-Item -ItemType Directory -Path $artifacts | Out-Null

dotnet publish (Join-Path $root "src\FastFlowLM.Manager\FastFlowLM.Manager.csproj") `
    -c Release -r win-x64 --self-contained true -o $managerOut
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($managerOut, $managerZip)
[System.IO.Compression.ZipFile]::CreateFromDirectory($runtime, $flmZip)

dotnet publish (Join-Path $root "src\FastFlowLM.Setup\FastFlowLM.Setup.csproj") `
    -c Release -r win-x64 --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:ManagerPayload=$managerZip `
    -p:FlmPayload=$flmZip `
    -o $setupOut
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$setup = Join-Path $setupOut "FastFlowLM-Setup.exe"
Copy-Item -LiteralPath $runtime -Destination (Join-Path $managerOut "flm") -Recurse -Force
Write-Output ("Installer: " + $setup)
Write-Output ("Bundled manager: " + (Join-Path $managerOut "FastFlowLM-Manager.exe"))
