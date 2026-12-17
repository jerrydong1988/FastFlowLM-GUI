$ErrorActionPreference = "Stop"
python -B -X utf8 (Join-Path $PSScriptRoot "server.py") @args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
