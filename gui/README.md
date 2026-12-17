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

Build `flm.exe` first with `src\WinSetup.ps1`. On Chinese Windows, MSVC’s default code page rejects UTF-8 sources, so configure with `/utf-8` (and keep `/EHsc`). The staged runtime must be `src\out\flm.exe` plus its DLLs, `model_list.json`, `model_info.json`, and `xclbins`.

The script then publishes the manager, zips that runtime, and embeds both in:

`gui\artifacts\setup\FastFlowLM-Setup.exe`

Run that executable as administrator. It installs the manager to `C:\Program Files\FastFlowLM Manager` and the runtime to `C:\Program Files\FastFlowLM Manager\flm`. The manager runs that `flm.exe` and does not search PATH or a separate FastFlowLM install. There is no `flm-setup.msi` step.

## Commands

| Action | Command |
| --- | --- |
| Install check | `flm\flm.exe version --json` next to the manager |
| NPU stack check | `flm validate --json` |
| List models | `flm list --json --filter installed\|all\|not-installed` |
| Download | `flm pull <tag>` with optional `--force` and `--modelscope 1` |
| Start server | `flm serve <tag> --host 127.0.0.1 --port <port>` |
| Loaded models | `GET http://127.0.0.1:<port>/api/ps` |
| Stop | End the `flm serve` or `flm pull` process this window started |
| Remove | `flm remove <tag>` |

`flm help` has no `ps` or `stop` command. `flm run` stays a terminal command and is not launched here.

If `flm` is missing, the window shows the documented install steps and does not claim the NPU is running.

`FLM_BIN` is only a fallback when the bundled `flm\flm.exe` is absent, which is how the tests point at a fake `flm`.

## Tests

```powershell
dotnet test gui\FastFlowLM.slnx
```

The tests use a fake `flm` and do not download models or run the official MSI.
