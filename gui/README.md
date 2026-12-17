# FastFlowLM local manager

Powered by [FastFlowLM](https://github.com/ROCm/FastFlowLM).

This directory is a local web page that drives the `flm` CLI. It does not build or modify the NPU engine. Download starts only when you use Pull, which runs `flm pull`.

`%USERPROFILE%\Projects\llama-server-manager` is a large Tauri application, so this manager stays a single Python process instead of copying that stack.

## Start

From the repository root:

```powershell
python -B -X utf8 gui\server.py
```

The same process can be started with `powershell -NoProfile -File gui\start.ps1`.

It listens on `http://127.0.0.1:8765/` and opens a browser. Pass `--no-browser` to skip that, or `--port` to move the page. The listener accepts only a loopback address.

Closing the manager stops `flm pull` and `flm serve` processes that the page started.

## What the page calls

| Action | Command |
| --- | --- |
| Install check | `flm version --json` |
| NPU stack check | `flm validate --json` (button only) |
| List models | `flm list --json --filter installed\|all\|not-installed` |
| Download | `flm pull <tag>` with optional `--force` and `--modelscope 1` |
| Start server | `flm serve <tag> --host 127.0.0.1 --port <port>` |
| Loaded models | `GET http://127.0.0.1:<port>/api/ps` on the server this page started |
| Stop | End that `flm serve` or `flm pull` process |
| Remove | `flm remove <tag>` |

`flm help` lists `run`, `serve`, `pull`, `remove`, `check`, `list`, `version`, `help`, `port`, `validate`, and `bench`. It does not have `ps` or `stop` subcommands. `flm run <tag>` is interactive, so the page shows that command and does not launch a hidden chat.

If `flm` is not on PATH, the page shows the Windows installer from `docs/docs/install_win.md` (`flm-setup.msi`, silent `.\flm-setup.msi /qn`, NPU driver 32.0.203.311 or newer). It does not query the NPU in that case.

Status checks set `FLM_DISABLE_UPDATE_CHECK=1`. Pull, serve, and remove keep the surrounding environment.

Set `FLM_BIN` to an explicit `flm` executable when it is not on PATH.

## Tests

```powershell
python -B -X utf8 -m unittest discover -s gui -t gui
```

The tests use a fake `flm` and do not download models.
