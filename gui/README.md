# FastFlowLM Manager

Powered by [FastFlowLM](https://github.com/ROCm/FastFlowLM).

This is a native Windows app. It drives the `flm` CLI. It does not build the NPU engine and it does not download model weights unless you click Start download.

The window switches between Chinese and English at runtime. The choice is saved in `%LOCALAPPDATA%\FastFlowLM\Manager\settings.json`.

## Launch the app

From the repository root, with the .NET 11 SDK:

```powershell
dotnet run --project gui\src\FastFlowLM.Manager\FastFlowLM.Manager.csproj
```

## Build the single installer

```powershell
powershell -NoProfile -File gui\build.ps1
```

The script publishes a self-contained manager, embeds it in the setup program, and writes:

`gui\artifacts\setup\FastFlowLM-Setup.exe`

Run that executable as administrator. It installs the manager to `C:\Program Files\FastFlowLM Manager` and adds a Start menu shortcut. It then downloads the official installer and runs:

```text
msiexec /i flm-setup.msi /qn /norestart
```

The official package is [flm-setup.msi](https://github.com/ROCm/FastFlowLM/releases/latest/download/flm-setup.msi), the same file documented in `docs/docs/install_win.md`. It installs `flm.exe` under `Program Files\flm` and adds that folder to PATH.

The MSI is not stored in this repository and is not repackaged. FastFlowLM's NPU binaries are covered by `LICENSE_BINARY.txt` and may be redistributed only unmodified, with that license. The MSI also contains third-party components. This setup leaves those bytes inside AMD's installer and only chains it.

`flm` is removed from Windows Settings (Apps), separately from the manager folder.

## Commands

| Action | Command |
| --- | --- |
| Install check | `flm version --json`, or `Program Files\flm\flm.exe` when PATH is stale |
| NPU stack check | `flm validate --json` |
| List models | `flm list --json --filter installed\|all\|not-installed` |
| Download | `flm pull <tag>` with optional `--force` and `--modelscope 1` |
| Start server | `flm serve <tag> --host 127.0.0.1 --port <port>` |
| Loaded models | `GET http://127.0.0.1:<port>/api/ps` |
| Stop | End the `flm serve` or `flm pull` process this window started |
| Remove | `flm remove <tag>` |

`flm help` has no `ps` or `stop` command. `flm run` stays a terminal command and is not launched here.

If `flm` is missing, the window shows the documented install steps and does not claim the NPU is running.

Set `FLM_BIN` when `flm.exe` is not on PATH and not in `Program Files\flm`.

## Tests

```powershell
dotnet test gui\FastFlowLM.slnx
```

The tests use a fake `flm` and do not download models or run the official MSI.
