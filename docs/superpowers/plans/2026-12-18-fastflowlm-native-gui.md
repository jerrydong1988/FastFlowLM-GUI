# FastFlowLM Native Windows Desktop GUI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate a native C++20 Win32 + WebView2 Windows GUI (`FastFlowLM.exe`) with system tray residency, redesigned bilingual light/dark UI, real-time progress/logging, and unified official Windows installer into FastFlowLM's `src/` CMake build.

**Architecture:** Keep `flm.exe` (`SUBSYSTEM:CONSOLE`) 100% CLI-compatible with three minimal opt-in hooks (`flm gui`, `FLM_SHUTDOWN_EVENT`, `FLM_PROGRESS_JSON=1`). Build `FastFlowLM.exe` (`SUBSYSTEM:WINDOWS`) under `src/gui/` with a testable C++20 core library (`flm_gui_core`), a thin Win32 + static WebView2 host embedding web assets via RCDATA, and update `src/inno/flm.iss` & `src/wix/flm.wxs` to ship both executables together in `C:\Program Files\flm\`.

**Tech Stack:** C++20 (MSVC 14.52 / Ninja / CMake), Win32 API (Shell_NotifyIconW, DWM, WinHTTP, JobObject, IFileOpenDialog), Microsoft Edge WebView2 Static SDK (`WebView2LoaderStatic.lib`), nlohmann/json, Vanilla HTML5/CSS3/ES6, Inno Setup 6 / WiX v5.

**Spec:** `docs/superpowers/specs/2026-12-18-fastflowlm-native-gui-design.md`

## Global Constraints
- Target OS: Windows x64 (`WIN32`), MSVC compiled with `/utf-8 /EHsc`, C++20.
- Zero external runtimes required for `FastFlowLM.exe` beyond standard Windows 10/11 system components (Edge WebView2 Runtime).
- Zero breaking changes to upstream `flm` CLI behavior when GUI env vars are unset.
- Strict input validation on all CLI arguments passed to `flm.exe` (no shell injection; direct `CreateProcessW` argv quoting).
- UI must support runtime `zh-CN` / `en-US` switching and `system` / `light` / `dark` themes synced with native DWM title bar.

## Review Focus
1. **Unicode paths & Chinese Windows locale**: Model paths (`FLM_MODEL_PATH`), `--model-dir`, and executable paths containing spaces or CJK characters must pass cleanly across UTF-8 JSON <-> UTF-16 Win32 APIs.
2. **Stalled or cancelled downloads / server stops**: Cancelling `flm pull` or stopping `flm serve` must terminate cleanly without hanging the UI thread or leaving zombie child processes.
3. **External `flm serve` already running**: Opening the GUI when a terminal already runs `flm serve` on the configured port must detect and attach read-only (telemetry + chat) without falsely claiming failure or killing the external process.
4. **Malformed or partial JSON / SSE streams**: Non-JSON output from `flm`, truncated SSE chunks, or `--cors 0` must degrade gracefully without crashing the C++ host or freezing the UI.
5. **Fresh / non-NPU machines & upgrade-in-place**: Missing NPU hardware must report accurate `flm validate --json` facts rather than crashing; installer upgrades must close running `FastFlowLM.exe`/`flm.exe` cleanly and preserve existing `FLM_MODEL_PATH` / `FLM_SERVE_PORT`.

---

### Task 1: Minimal Upstream `flm` Hooks (`src/`)

**Files:**
- Modify: `src/include/utils/vm_args.hpp`
- Modify: `src/src/main.cpp`
- Modify: `src/pull/download_model.cpp`

**Interfaces:**
- Produces:
  - `flm gui` CLI subcommand on Windows (launches sibling `FastFlowLM.exe`).
  - `FLM_SHUTDOWN_EVENT` env var support in `flm serve` on Windows for graceful console-free shutdown.
  - `FLM_PROGRESS_JSON=1` env var support in `download_utils::download_multiple_files` / `download_file_atomic` emitting `@@FLM_PROGRESS@@ {...}\n` lines.

- [ ] **Step 1:** Add `gui` command recognition & help text (guarded by `#ifdef _WIN32`) in `src/include/utils/vm_args.hpp`.
- [ ] **Step 2:** Handle `parsed_args.command == "gui"` early in `run_flm()` in `src/src/main.cpp` using `ShellExecuteW` on sibling `FastFlowLM.exe`.
- [ ] **Step 3:** Add `FLM_SHUTDOWN_EVENT` Win32 event watcher thread with RAII cleanup in `serve` branch of `src/src/main.cpp` (calling `server->stop()` cleanly on exit).
- [ ] **Step 4:** Add opt-in `FLM_PROGRESS_JSON=1` tracking context to `src/pull/download_model.cpp` emitting throttled JSON progress lines (including resume `offset`, file/overall bytes, speed_bps, stage).
- [ ] **Step 5:** Rebuild `flm.exe` with Ninja and verify `flm --help`, `flm version --json`, `flm list --json`, and `FLM_SHUTDOWN_EVENT` graceful exit behavior.

---

### Task 2: Native C++20 Core Library (`src/gui/core/`) & Automated Tests

**Files:**
- Create: `src/gui/core/utf8_win.hpp`
- Create: `src/gui/core/app_settings.hpp`, `src/gui/core/app_settings.cpp`
- Create: `src/gui/core/flm_locator.hpp`, `src/gui/core/flm_locator.cpp`
- Create: `src/gui/core/command_builder.hpp`, `src/gui/core/command_builder.cpp`
- Create: `src/gui/core/progress_parser.hpp`, `src/gui/core/progress_parser.cpp`
- Create: `src/gui/core/process_runner.hpp`, `src/gui/core/process_runner.cpp`
- Create: `src/gui/core/http_client.hpp`, `src/gui/core/http_client.cpp`
- Create: `src/gui/tests/gui_core_tests.cpp`

**Interfaces:**
- Produces: `flm_gui_core` static library exposing `flm_gui::AppSettings`, `flm_gui::FlmLocator`, `flm_gui::CommandBuilder`, `flm_gui::ProgressParser`, `flm_gui::ProcessRunner`, `flm_gui::HttpClient`.

- [ ] **Step 1:** Implement `utf8_win.hpp` (UTF-8 <-> UTF-16 conversions, Win32 argv quoting per Microsoft C runtime rules).
- [ ] **Step 2:** Implement `AppSettings` JSON persistence (`%LOCALAPPDATA%\FastFlowLM\settings.json`) with sensible defaults and migration safety.
- [ ] **Step 3:** Implement `FlmLocator` (`flm.exe` discovery, HKCU/HKLM `FLM_MODEL_PATH` & `FLM_SERVE_PORT` read/write + `WM_SETTINGCHANGE`, user `PATH` check/add, Windows Startup registry toggle, disk free space query).
- [ ] **Step 4:** Implement `CommandBuilder` strict validation and command construction for `serve`, `pull`, `remove`, `check`, `validate`, `list`, `version`.
- [ ] **Step 5:** Implement `ProgressParser` (parses `@@FLM_PROGRESS@@` JSON, ANSI stripping, legacy line fallback).
- [ ] **Step 6:** Implement `ProcessRunner` (`CreateProcessW` with Job Object, streaming pipe reader threads for real-time stdout/stderr lines, graceful `FLM_SHUTDOWN_EVENT` stop, 5000-line ring buffer, one-shot `RunCapture`).
- [ ] **Step 7:** Implement `HttpClient` (WinHTTP JSON GET/POST + SSE streaming POST with cancellation and TTFT/tok/s timing).
- [ ] **Step 8:** Write `src/gui/tests/gui_core_tests.cpp` covering all Review Focus cases (Unicode paths, command validation & quoting, progress parsing, ANSI stripping, real-time streaming fake-flm process + graceful stop, settings round-trip, SSE parser).

---

### Task 3: Win32 Shell, System Tray, WebView2 Host & Backend Bridge (`src/gui/win/`)

**Files:**
- Create: `src/gui/app.manifest`
- Create: `src/gui/resource.h`, `src/gui/resource.rc`
- Create: `src/gui/win/main.cpp`
- Create: `src/gui/win/main_window.hpp`, `src/gui/win/main_window.cpp`
- Create: `src/gui/win/webview_host.hpp`, `src/gui/win/webview_host.cpp`
- Create: `src/gui/win/backend_bridge.hpp`, `src/gui/win/backend_bridge.cpp`

**Interfaces:**
- Consumes: `flm_gui_core`, embedded RCDATA web resources, `WebView2.h` + `WebView2LoaderStatic.lib`.
- Produces: `FastFlowLM.exe` (`SUBSYSTEM:WINDOWS`).

- [ ] **Step 1:** Create `app.manifest`, `resource.h`, and `resource.rc` embedding `../inno/logo.ico` and `web/{index.html,styles.css,app.js}`.
- [ ] **Step 2:** Implement `WebViewHost` using static WebView2 loader, in-memory RCDATA `WebResourceRequested` (`https://app.fastflowlm.local/`), dark/light background color initialization, and JSON message send/receive.
- [ ] **Step 3:** Implement `MainWindow` with single-instance wakeup handling, DWM dark title bar (`DWMWA_USE_IMMERSIVE_DARK_MODE`), `Shell_NotifyIconW` system tray icon + localized right-click menu + balloon tip, close-to-tray behavior, native folder picker & save-file dialog helpers.
- [ ] **Step 4:** Implement `BackendBridge` wiring all RPC actions (`bootstrap`, `refresh_models`, `validate_npu`, `start_pull`, `cancel_pull`, `remove_model`, `check_model`, `start_serve`, `stop_serve`, `chat_send`, `chat_stop`, `save_settings`, `update_env`, `pick_folder`, `export_logs`, `open_terminal`, `open_folder`, `add_to_path`, `quit_app`) and background telemetry/status broadcaster (including external `flm serve` detection).
- [ ] **Step 5:** Implement `wWinMain` in `src/gui/win/main.cpp` with COM/DPI initialization, single-instance mutex, `--minimized` support, and graceful shutdown.

---

### Task 4: Redesigned Bilingual Light/Dark Modern Desktop UI (`src/gui/web/`)

**Files:**
- Create: `src/gui/web/index.html`
- Create: `src/gui/web/styles.css`
- Create: `src/gui/web/app.js`

- [ ] **Step 1:** Build semantic HTML shell in `index.html` with sleek sidebar navigation (6 views: Dashboard, Models, Server, Playground, Logs, Settings), top compact status/theme/language bar, and modal/toast containers.
- [ ] **Step 2:** Craft `styles.css` with complete Light & Dark design token systems, smooth theme transitions, crisp Fluent cards, segmented controls, custom scrollbars, telemetry sparkline styles, progress bars, chat bubbles, collapsible `<think>` blocks, and responsive layout down to 960×640.
- [ ] **Step 3:** Implement `app.js` with complete `zh` / `en` i18n dictionary, WebView2 IPC client + event dispatcher, real-time Dashboard + SVG sparkline telemetry charts, full Models catalog/search/filter/inspector/live download progress, full Server configuration + live CLI preview, streaming Markdown Chat Playground with code copy & cancellation, live filterable Logs viewer, and Settings/Environment management.

---

### Task 5: CMake Integration, Build Scripts, Legacy Cleanup & Tests

**Files:**
- Create: `src/gui/CMakeLists.txt`
- Modify: `src/CMakeLists.txt`
- Modify: `src/WinSetup.ps1`
- Modify: `README.md`
- Modify: `.gitignore`
- Remove: legacy root `gui/` directory

- [ ] **Step 1:** Create `src/gui/CMakeLists.txt` with auto-discovery for WebView2 native SDK (cache var -> `third_party/webview2` -> `%USERPROFILE%\.nuget\packages\microsoft.web.webview2\*`), building `flm_gui_core`, `FastFlowLM` (`WIN32`), and `flm_gui_tests`.
- [ ] **Step 2:** Hook `FLM_BUILD_GUI` into `src/CMakeLists.txt` (copying `FastFlowLM.exe` to `src/out/` on `POST_BUILD`) and stage `FastFlowLM.exe` in `src/WinSetup.ps1`.
- [ ] **Step 3:** Remove obsolete root `gui/` (.NET 11 wrapper) and update `README.md` & `.gitignore`.
- [ ] **Step 4:** Build `flm`, `FastFlowLM`, and `flm_gui_tests` with MSVC + Ninja; run `flm_gui_tests.exe` and verify 100% pass.

---

### Task 6: Unified Windows Installer & End-to-End Verification

**Files:**
- Modify: `src/inno/flm.iss`
- Modify: `src/inno/get_files.bat`
- Create: `src/inno/build_installer.ps1`
- Modify: `src/wix/flm.wxs`
- Modify: `src/wix/get_files.bat`

- [ ] **Step 1:** Update `src/inno/flm.iss` to ship `FastFlowLM.exe` alongside `flm.exe`, default shortcuts to `FastFlowLM.exe` (plus CLI terminal shortcut), add optional "Launch FastFlowLM at Windows startup" task, write `FLM_MODEL_PATH` cleanly per-user (HKCU) and `PATH`/`FLM_SERVE_PORT` per-machine (HKLM), enable `CloseApplications=force` & post-install launch option, and output `FastFlowLM-Setup.exe`.
- [ ] **Step 2:** Mirror `FastFlowLM.exe` and shortcuts in `src/wix/flm.wxs` and `src/wix/get_files.bat`, and add `src/inno/build_installer.ps1` one-command installer build script.
- [ ] **Step 3:** Verify live `FastFlowLM.exe` launch, `flm gui` launch, `flm.exe` CLI parity, `flm_gui_tests.exe` full pass, and build the final single-file Windows installer `FastFlowLM-Setup.exe` (installing Inno Setup 6 if needed or verifying installer compilation).
- [ ] **Step 4:** Run full verification checklist and clean git commit(s).
