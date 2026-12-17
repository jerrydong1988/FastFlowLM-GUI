$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$artifacts = Join-Path $root "artifacts"
$managerOut = Join-Path $artifacts "manager"
$setupOut = Join-Path $artifacts "setup"
$zip = Join-Path $artifacts "manager.zip"

if (Test-Path $artifacts) {
    Remove-Item -LiteralPath $artifacts -Recurse -Force
}
New-Item -ItemType Directory -Path $artifacts | Out-Null

dotnet publish (Join-Path $root "src\FastFlowLM.Manager\FastFlowLM.Manager.csproj") `
    -c Release -r win-x64 --self-contained true -o $managerOut
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($managerOut, $zip)

dotnet publish (Join-Path $root "src\FastFlowLM.Setup\FastFlowLM.Setup.csproj") `
    -c Release -r win-x64 --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:ManagerPayload=$zip `
    -o $setupOut
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Output ("Installer: " + (Join-Path $setupOut "FastFlowLM-Setup.exe"))
