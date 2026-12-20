#include "../core/app_settings.hpp"
#include "backend_bridge.hpp"
#include "main_window.hpp"

#include <commctrl.h>
#include <objbase.h>
#include <shellapi.h>
#include <string>

namespace {

bool has_minimized_flag(LPWSTR cmdline) {
    if (!cmdline || !*cmdline) return false;
    int argc = 0;
    LPWSTR* argv = CommandLineToArgvW(cmdline, &argc);
    if (!argv) return false;
    bool found = false;
    for (int i = 0; i < argc; ++i) {
        if (_wcsicmp(argv[i], L"--minimized") == 0 || _wcsicmp(argv[i], L"--tray") == 0) {
            found = true;
            break;
        }
    }
    LocalFree(argv);
    return found;
}

} // namespace

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, LPWSTR cmdline, int) {
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);

#ifdef FLM_GUI_TEST_INSTANCE
    HANDLE single_mutex = nullptr;
#else
    HANDLE single_mutex = CreateMutexW(nullptr, FALSE, L"Local\\FastFlowLM_Desktop_SingleInstance_v1");
    if (single_mutex && GetLastError() == ERROR_ALREADY_EXISTS) {
        AllowSetForegroundWindow(ASFW_ANY);
        const UINT wakeup = flm_gui::MainWindow::wakeup_message_id();
        if (wakeup != 0) {
            PostMessageW(HWND_BROADCAST, wakeup, 0, 0);
        }
        CloseHandle(single_mutex);
        return 0;
    }

#endif
    const HRESULT com_hr = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    INITCOMMONCONTROLSEX icc{sizeof(icc), ICC_STANDARD_CLASSES};
    InitCommonControlsEx(&icc);

#ifdef FLM_GUI_TEST_INSTANCE
    const auto settings_path = std::filesystem::temp_directory_path() / L"flm-desktop-probe.json";
#else
    const auto settings_path = flm_gui::AppSettings::default_path();
#endif
    const flm_gui::AppSettings settings = flm_gui::AppSettings::load(settings_path);
    const bool start_minimized = has_minimized_flag(cmdline);

    flm_gui::MainWindow window;
    auto bridge = std::make_shared<flm_gui::BackendBridge>(window, settings, settings_path);

    flm_gui::WindowCallbacks cbs;
    cbs.on_web_message = [bridge](const std::string& msg) { bridge->handle_web_message(msg); };
    cbs.on_web_ready = []() {};
    cbs.on_tray_start_server = [bridge]() { bridge->handle_tray_start_server(); };
    cbs.on_tray_stop_server = [bridge]() { bridge->handle_tray_stop_server(); };
    cbs.on_tray_open_terminal = [bridge]() { bridge->handle_tray_open_terminal(); };
    cbs.on_system_theme_changed = [bridge](bool dark) { bridge->handle_system_theme_changed(dark); };
    cbs.on_tray_hint_shown = [bridge]() { bridge->handle_tray_hint_shown(); };
    cbs.on_before_quit = [bridge]() { bridge->shutdown(); };

    if (!window.create(instance,
                       start_minimized,
                       bridge->effective_dark_mode(),
                       bridge->effective_language(),
                       settings.close_to_tray,
                       settings.tray_hint_shown,
                       std::move(cbs))) {
        bridge->shutdown();
        if (SUCCEEDED(com_hr)) CoUninitialize();
        if (single_mutex) CloseHandle(single_mutex);
        return 1;
    }

    bridge->start_background();

    MSG msg{};
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    bridge->shutdown();
    if (SUCCEEDED(com_hr)) CoUninitialize();
    if (single_mutex) CloseHandle(single_mutex);
    return static_cast<int>(msg.wParam);
}
