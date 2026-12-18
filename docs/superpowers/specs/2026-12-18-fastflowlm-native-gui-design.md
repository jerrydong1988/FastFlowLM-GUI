# FastFlowLM Native Windows Desktop GUI & Unified Installer Design

**Date:** 2026-12-18
**Status:** Approved (Approach A selected by user)

## 1. Intent & Why

FastFlowLM (`flm`) is an AMD Ryzen AI NPU + iGPU inference engine whose upstream Windows distribution is CLI-only. The prior `.NET 11` WPF wrapper (`gui/`) lived outside the FastFlowLM CMake build, shipped a 269 MB non-standalone zip-extractor setup that broke standard `flm` installation (`PATH`, `FLM_MODEL_PATH`, `FLM_SERVE_PORT`, uninstall registry), suffered from blocking `ReadToEndAsync()` output (zero live logs or download progress), killed `flm serve` when the window closed, and ignored native engine capabilities like `/v1/flm/devices`.

This design integrates a **native C++20 Windows desktop application (`FastFlowLM.exe`)** directly into FastFlowLM's `src/` CMake build and official Windows installer pipeline (`src/inno/flm.iss` & `src/wix/flm.wxs`), delivering:
- **One unified Windows installation**: installs to `C:\Program Files\flm\` with `flm.exe` + `FastFlowLM.exe` + engine DLLs + `xclbins` + `model_list.json` + `model_info.json`, configures `PATH`, `FLM_MODEL_PATH`, `FLM_SERVE_PORT`, Start Menu / Desktop shortcuts, optional startup-to-tray, and standard Windows Add/Remove Programs uninstallation.
- **Full desktop management + background system tray residency**: NPU/GPU telemetry, model catalog browsing with real-time download progress & cancellation, complete server configuration & live logs, built-in streaming chat playground, runtime Chinese/English switching, and Light/Dark/System theme with matching native Windows DWM title bar.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Native C++20 Win32 + static WebView2 (`WebView2LoaderStatic.lib`) executable (`FastFlowLM.exe`, `SUBSYSTEM:WINDOWS`, ~2–3 MB, zero `.NET` / `Node` / `Python` runtime).
- Keep `flm.exe` 100% upstream CLI-compatible (`SUBSYSTEM:CONSOLE`), adding only minimal, cleanly isolated hooks:
  1. `flm gui` command on Windows to launch/focus sibling `FastFlowLM.exe`.
  2. Opt-in `FLM_SHUTDOWN_EVENT` Win32 event listener in `flm serve` for clean, console-free graceful shutdown.
  3. Opt-in `FLM_PROGRESS_JSON=1` structured NDJSON progress events (`@@FLM_PROGRESS@@ {...}`) during `flm pull`.
- Embed all UI web assets (`index.html`, `styles.css`, `app.js`, official icon) as Win32 RCDATA resources inside `FastFlowLM.exe` and serve them in memory via WebView2 `WebResourceRequested` (`https://app.fastflowlm.local/`) — zero temp files, zero extra localhost ports.
- Native Win32 system tray (`Shell_NotifyIconW`) with localized context menu, close-to-tray residency, single-instance activation, Job Object orphan protection, and detection/attachment to externally started `flm serve` instances.
- Modern, refined Fluent Windows UI supporting `zh-CN` / `en-US` runtime switching and `system` / `light` / `dark` themes.
- Official standard Windows installer via `src/inno/flm.iss` (Inno Setup single-file `FastFlowLM-Setup.exe`) and updated `src/wix/flm.wxs` (WiX v5 MSI).
- Remove legacy root `gui/` `.NET 11` wrapper to eliminate dual-stack bloat.

### Non-Goals
- Linking the 40+ NPU/hip-ep engine DLLs directly inside the GUI process (isolating `flm.exe` protects tray/UI stability and honors `hip-ep` exit guards).
- Linux/macOS GUI implementation (Windows-only `WIN32` CMake option `FLM_BUILD_GUI`).
- Rewriting or modifying upstream NPU inference kernels or model backends.

### Anti-Goals
- Leaving `flm` unusable from PowerShell/CMD after installation.
- Blocking UI reads or swallowing stdout/stderr until process exit.
- Claiming NPU is active when `flm validate` fails or has not been run.
- Shipping scattered runtime DLLs beside the installer executable.

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **A (Selected)** | Native C++20 `src/gui/` in `src/CMakeLists.txt` + Win32 tray/process host + statically linked WebView2 UI + official Inno Setup / WiX installer | Single C++ build chain, ~2–3 MB GUI exe, zero `.NET` bloat, crisp Fluent UI + Markdown chat + charts, clean upstream rebase; relies on Windows built-in WebView2 Runtime | **Selected** |
| **B** | Native C++20 `src/gui/` + Direct3D11 + Dear ImGui | Zero WebView2 dependency, lowest RAM (~20 MB); weaker Chinese IME, Markdown copy, DPI & Fluent desktop polish | Rejected |
| **C** | Rewrite legacy C# WPF + official Inno Setup | Familiar WPF controls; maintains dual C++/.NET toolchain, adds 70–100 MB runtime bloat, requires replacing preview .NET 11 SDK | Rejected |

## 4. Detailed Architecture

### 4.1 Upstream Engine Hooks (`src/`)
1. **`src/include/utils/vm_args.hpp` & `src/src/main.cpp`**:
   - Recognize command `"gui"` (Windows only). Locate `FastFlowLM.exe` in `utils::get_executable_directory()`, invoke `ShellExecuteW(NULL, L"open", ...)`. Print clear error if missing.
   - In `serve` on Windows, if `FLM_SHUTDOWN_EVENT` env var is non-empty, open the named event and monitor it alongside an internal exit handle; when signaled, set `running = false; cv.notify_one();` so `serve` exits cleanly without needing a console Ctrl+C.
2. **`src/pull/download_model.cpp`**:
   - Check `FLM_PROGRESS_JSON` env var (`"1"`).
   - Maintain a lightweight `DownloadProgressContext` across `download_multiple_files`: total expected bytes across all files, completed bytes before current file, current file index/count/name/expected_size/resume_offset, and sliding speed window.
   - Emit `@@FLM_PROGRESS@@ <json>\n` flushed immediately at file start, every ~200 ms during transfer, at verification start, and at file completion.

### 4.2 Native C++20 Core (`src/gui/core/`)
Compiled as static library `flm_gui_core` (zero WebView2 dependency) for fast unit & integration testing:
- **`app_settings`**: Persists `%LOCALAPPDATA%\FastFlowLM\settings.json` (`language`: `"auto"|"zh"|"en"`, `theme`: `"system"|"light"|"dark"`, `closeToTray`: `true`, `autoStartServer`: `false`, server config defaults, chat parameters).
- **`flm_locator`**: Resolves `flm.exe` strictly in deterministic priority: sibling `flm.exe` -> `FLM_BIN` env override -> `C:\Program Files\flm\flm.exe` -> `PATH` search. Reads/writes HKCU `FLM_MODEL_PATH`, `FLM_SERVE_PORT`, user `PATH` helper, and `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` (`FastFlowLM` = `"<exe>" --minimized`), broadcasting `WM_SETTINGCHANGE`.
- **`command_builder`**: Strict validation of model tags, ports (`1..65535`), hosts (`127.0.0.1`, `0.0.0.0`, `localhost`, `::1`, or valid hostname/IP without shell metacharacters), power modes (`default|powersaver|balanced|performance|turbo`), positive `ctx_len`, `max_loaded_models` (`1|2`), optional ASR/embed/decision tags, `--model-dir` + `--family`, and produces both exact argument vector and human-readable CLI preview string.
- **`progress_parser`**: Parses `@@FLM_PROGRESS@@ {...}` JSON payloads, strips ANSI escape sequences for clean logs, and falls back to parsing upstream `[FLM] Downloading: X% (A MB / B MB)` lines if connected to an older `flm.exe`.
- **`process_runner`**: Spawns child processes via `CreateProcessW` with `CREATE_NO_WINDOW`, UTF-8 redirected stdout/stderr pipes read continuously on background reader threads, Win32 Job Object (`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`), named `FLM_SHUTDOWN_EVENT` graceful stop with timeout fallback, and thread-safe 5,000-line ring buffer.
- **`http_client`**: Native `WinHTTP` wrapper for synchronous/async JSON calls (`/health`, `/api/version`, `/api/ps`, `/v1/flm/devices`) and streaming SSE POST (`/v1/chat/completions`, `/api/cancel`) with cancellation token and TTFT / tokens-per-second metrics.

### 4.3 Win32 Shell & WebView2 Host (`src/gui/win/`)
- **Single-Instance**: Named mutex `Local\FastFlowLM_Desktop_SingleInstance`; secondary invocation broadcasts `RegisterWindowMessageW(L"FastFlowLM_Wakeup")` to restore & foreground the existing window.
- **Native Chrome & Tray**: Standard Win32 window with Per-Monitor V2 DPI, `DWMWA_USE_IMMERSIVE_DARK_MODE` synced with active theme, `Shell_NotifyIconW` tray icon with live tooltip & localized context menu (Show / Start or Stop Server / Open CLI Terminal / Quit), optional `--minimized` startup flag, and native Windows Folder Picker (`IFileOpenDialog` `FOS_PICKFOLDERS`) + Save File Dialog (`IFileSaveDialog`).
- **WebView2 Integration**: Statically linked `WebView2LoaderStatic.lib`. User data stored in `%LOCALAPPDATA%\FastFlowLM\WebView2`. Serves embedded RCDATA resources on `https://app.fastflowlm.local/`. Missing WebView2 Runtime triggers a clean native TaskDialog with download link.
- **IPC Protocol**: JSON RPC messages `{id, action, payload}` -> `{id, ok, data, error}` plus server-pushed events `{event, data}` (`log`, `pull_progress`, `server_state`, `telemetry`, `chat_delta`, `chat_done`, `tray_action`).

### 4.4 Redesigned UI (`src/gui/web/`)
- **Design Language**: Windows 11 Fluent precision aesthetic with clean slate surfaces, subtle elevation borders, tabular numerals for telemetry, FastFlowLM 4-node cyclic flow vector emblem, and crisp focus/hover affordances.
- **Themes**: `Light`, `Dark`, and `System` (tracks `prefers-color-scheme` and updates native Win32 title bar simultaneously).
- **Languages**: Complete `zh-CN` & `en-US` dictionaries switched instantaneously without reload, synced with Win32 tray menu.
- **Views**:
  1. **Dashboard**: Version/path status, on-demand NPU stack validation (`flm validate --json`), server quick controls & copyable API endpoints, live NPU/GPU utilization & memory sparklines (`/v1/flm/devices`), loaded models (`/api/ps`).
  2. **Models**: Installed/All/Not-Installed filter tabs, instant search, capability chips (Chat/Vision/Audio/Embed/Rerank/Think/Tools), detail drawer, HuggingFace/ModelScope download with real-time progress bar + speed + cancel, `flm check`, `flm remove` with confirmation, one-click Serve/Chat.
  3. **Server**: Structured config for model/on-demand/local `--model-dir`, host/port/CORS, NPU power mode (`powersaver|balanced|performance|turbo`), context length, max loaded models, preemption, companion ASR/Embedding/Decision models, prefix cache, and live equivalent CLI command preview.
  4. **Playground**: Streaming chat via `/v1/chat/completions`, collapsible `<think>` reasoning blocks, safe Markdown + fenced code block copy, model selector, system prompt, temperature/max tokens, stop generation, TTFT & tok/s stats, quick start-server prompt when idle.
  5. **Logs**: Real-time streaming log viewer for `flm serve` and `flm pull`, search/filter, pause auto-scroll, clear, copy, export `.log`.
  6. **Settings**: Theme, language, close-to-tray, Windows startup, auto-start server, `FLM_MODEL_PATH` folder picker + disk free space + open folder, `FLM_SERVE_PORT`, `PATH` status & repair, open PowerShell CLI.

### 4.5 Build & Installer Pipeline
- `src/CMakeLists.txt`: Add `option(FLM_BUILD_GUI "Build the native Windows GUI (FastFlowLM.exe)" ON)` on `WIN32`, `add_subdirectory(gui)`, copy `FastFlowLM.exe` to `src/out/` on `POST_BUILD`.
- `src/WinSetup.ps1`: Stage `FastFlowLM.exe` alongside `flm.exe` into `src/out/`.
- `src/inno/flm.iss` & `src/inno/get_files.bat` + `src/inno/build_installer.ps1`: Package `flm.exe`, `FastFlowLM.exe`, DLLs, `model_list.json`, `model_info.json`, `xclbins`, and license texts into single-file `FastFlowLM-Setup.exe`; install to `{pf64}\flm`, set `PATH`, HKCU `FLM_MODEL_PATH`, HKLM `FLM_SERVE_PORT`, Start Menu/Desktop shortcuts for `FastFlowLM.exe` + CLI, optional run-at-startup task, `CloseApplications` / graceful stop before upgrade/uninstall, and post-install launch checkbox.
- `src/wix/flm.wxs` & `src/wix/get_files.bat`: Mirror `FastFlowLM.exe` and shortcuts so WiX MSI builds stay in sync.
- Remove legacy root `gui/` directory and update root `README.md` with Windows GUI & build instructions.
