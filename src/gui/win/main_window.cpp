#include "main_window.hpp"
#include "../core/utf8_win.hpp"
#include "../resource.h"

#include <algorithm>
#include <commctrl.h>
#include <dwmapi.h>
#include <shobjidl.h>
#include <wrl/client.h>

namespace flm_gui {

namespace {

constexpr wchar_t kWindowClassName[] = L"FastFlowLMDesktopMainWindow";
constexpr UINT kTrayIconId = 1;

enum TrayMenuCmd : UINT {
    kCmdShow = 1001,
    kCmdStatusInfo = 1002,
    kCmdStartServer = 1003,
    kCmdStopServer = 1004,
    kCmdOpenTerminal = 1005,
    kCmdQuit = 1006,
};

#ifndef DWMWA_USE_IMMERSIVE_DARK_MODE
#define DWMWA_USE_IMMERSIVE_DARK_MODE 20
#endif

} // namespace

MainWindow::MainWindow() = default;

MainWindow::~MainWindow() {
    remove_tray_icon();
    webview_.close();
}

UINT MainWindow::wakeup_message_id() {
    static const UINT id = RegisterWindowMessageW(L"FastFlowLM_Desktop_Wakeup_v1");
    return id;
}

bool MainWindow::detect_system_dark_mode() {
    HKEY key = nullptr;
    if (RegOpenKeyExW(HKEY_CURRENT_USER,
                      L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize",
                      0, KEY_READ, &key) != ERROR_SUCCESS) {
        return false;
    }
    DWORD val = 1;
    DWORD size = sizeof(val);
    const LONG rc = RegQueryValueExW(key, L"AppsUseLightTheme", nullptr, nullptr,
                                     reinterpret_cast<LPBYTE>(&val), &size);
    RegCloseKey(key);
    return (rc == ERROR_SUCCESS) ? (val == 0) : false;
}

bool MainWindow::create(HINSTANCE instance,
                        bool start_minimized,
                        bool initial_dark,
                        const std::string& initial_language,
                        bool close_to_tray,
                        bool tray_hint_shown,
                        WindowCallbacks callbacks) {
    instance_ = instance;
    is_dark_ = initial_dark;
    tray_state_.language = (initial_language == "en") ? "en" : "zh";
    close_to_tray_ = close_to_tray;
    tray_hint_shown_ = tray_hint_shown;
    callbacks_ = std::move(callbacks);
    taskbar_created_msg_ = RegisterWindowMessageW(L"TaskbarCreated");
    wakeup_msg_ = wakeup_message_id();

    icon_ = static_cast<HICON>(LoadImageW(
        instance_, MAKEINTRESOURCEW(IDI_APP_ICON), IMAGE_ICON, 0, 0, LR_DEFAULTSIZE | LR_SHARED));

    WNDCLASSEXW wc{};
    wc.cbSize = sizeof(wc);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = wnd_proc_thunk;
    wc.hInstance = instance_;
    wc.hIcon = icon_;
    wc.hIconSm = icon_;
    wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = nullptr;
    wc.lpszClassName = kWindowClassName;
    RegisterClassExW(&wc);

    // Compute DPI-aware centered initial bounds clamped to the primary work area
    const HDC screen_dc = GetDC(nullptr);
    const int dpi = screen_dc ? GetDeviceCaps(screen_dc, LOGPIXELSX) : 96;
    if (screen_dc) ReleaseDC(nullptr, screen_dc);
    RECT work{};
    if (!SystemParametersInfoW(SPI_GETWORKAREA, 0, &work, 0)) {
        work.left = 0;
        work.top = 0;
        work.right = GetSystemMetrics(SM_CXSCREEN);
        work.bottom = GetSystemMetrics(SM_CYSCREEN);
    }
    const int work_w = std::max(640, static_cast<int>(work.right - work.left));
    const int work_h = std::max(480, static_cast<int>(work.bottom - work.top));
    const int desired_w = MulDiv(1240, dpi, 96);
    const int desired_h = MulDiv(800, dpi, 96);
    const int width = std::min(desired_w, std::max(640, work_w - 40));
    const int height = std::min(desired_h, std::max(480, work_h - 40));
    const int x = work.left + std::max(0, (work_w - width) / 2);
    const int y = work.top + std::max(0, (work_h - height) / 2);

    hwnd_ = CreateWindowExW(
        0,
        kWindowClassName,
        L"FastFlowLM",
        WS_OVERLAPPEDWINDOW,
        x,
        y,
        width,
        height,
        nullptr,
        nullptr,
        instance_,
        this);

    if (!hwnd_) return false;

    apply_dark_mode(initial_dark);
    init_tray_icon();

    if (!start_minimized) {
        ShowWindow(hwnd_, SW_SHOWNORMAL);
        UpdateWindow(hwnd_);
    }

    webview_.initialize(
        hwnd_,
        initial_dark,
        [this](const std::string& msg) {
            if (callbacks_.on_web_message) callbacks_.on_web_message(msg);
        },
        [this]() {
            if (callbacks_.on_web_ready) callbacks_.on_web_ready();
        },
        [this](HRESULT hr) {
            show_webview_missing_dialog(hr);
        });

    return true;
}

bool MainWindow::is_visible() const {
    return hwnd_ && IsWindowVisible(hwnd_) && !IsIconic(hwnd_);
}

void MainWindow::invoke_on_ui(std::function<void()> fn) {
    if (!hwnd_) return;
    {
        std::lock_guard lock(ui_queue_mutex_);
        ui_queue_.push_back(std::move(fn));
    }
    PostMessageW(hwnd_, WM_APP_RUN_UI, 0, 0);
}

void MainWindow::post_web_json(const std::string& json_str) {
    invoke_on_ui([this, payload = json_str]() {
        webview_.post_json_on_ui_thread(payload);
    });
}

void MainWindow::show_and_activate() {
    if (!hwnd_) return;
    if (!IsWindowVisible(hwnd_)) {
        ShowWindow(hwnd_, SW_SHOW);
    }
    if (IsIconic(hwnd_)) {
        ShowWindow(hwnd_, SW_RESTORE);
    }
    webview_.set_visible(true);
    SetForegroundWindow(hwnd_);
    BringWindowToTop(hwnd_);
}

void MainWindow::hide_to_tray() {
    if (!hwnd_) return;
    webview_.set_visible(false);
    ShowWindow(hwnd_, SW_HIDE);
    if (!tray_hint_shown_) {
        tray_hint_shown_ = true;
        if (tray_state_.language == "zh") {
            show_tray_balloon(L"FastFlowLM 正在后台运行", L"已最小化到系统托盘，点击托盘图标可随时恢复窗口。");
        } else {
            show_tray_balloon(L"FastFlowLM is running in the background",
                              L"Minimized to the system tray. Click the tray icon anytime to reopen.");
        }
        if (callbacks_.on_tray_hint_shown) callbacks_.on_tray_hint_shown();
    }
}

void MainWindow::request_quit() {
    invoke_on_ui([this]() {
        force_quit_ = true;
        if (hwnd_) {
            PostMessageW(hwnd_, WM_CLOSE, 0, 0);
        }
    });
}

void MainWindow::apply_dark_mode(bool dark) {
    is_dark_ = dark;
    if (!hwnd_) return;
    const BOOL value = dark ? TRUE : FALSE;
    DwmSetWindowAttribute(hwnd_, DWMWA_USE_IMMERSIVE_DARK_MODE, &value, sizeof(value));
    webview_.set_background_dark(dark);
}

void MainWindow::set_close_to_tray(bool enabled) {
    close_to_tray_ = enabled;
}

void MainWindow::update_tray_state(const TrayDisplayState& state) {
    tray_state_ = state;
    refresh_tray_tooltip();
}

void MainWindow::init_tray_icon() {
    if (!hwnd_) return;
    NOTIFYICONDATAW nid{};
    nid.cbSize = sizeof(nid);
    nid.hWnd = hwnd_;
    nid.uID = kTrayIconId;
    nid.uFlags = NIF_MESSAGE | NIF_ICON | NIF_TIP | NIF_SHOWTIP;
    nid.uCallbackMessage = WM_APP_TRAY;
    nid.hIcon = icon_;
    wcsncpy_s(nid.szTip, L"FastFlowLM", _TRUNCATE);
    if (Shell_NotifyIconW(NIM_ADD, &nid)) {
        nid.uVersion = NOTIFYICON_VERSION_4;
        Shell_NotifyIconW(NIM_SETVERSION, &nid);
        tray_added_ = true;
        refresh_tray_tooltip();
    }
}

void MainWindow::remove_tray_icon() {
    if (!tray_added_ || !hwnd_) return;
    NOTIFYICONDATAW nid{};
    nid.cbSize = sizeof(nid);
    nid.hWnd = hwnd_;
    nid.uID = kTrayIconId;
    Shell_NotifyIconW(NIM_DELETE, &nid);
    tray_added_ = false;
}

void MainWindow::refresh_tray_tooltip() {
    if (!tray_added_ || !hwnd_) return;
    std::wstring tip = L"FastFlowLM";
    const bool zh = (tray_state_.language == "zh");
    if (tray_state_.server_running) {
        tip += zh ? L" — 运行中 :" : L" — Running :";
        tip += std::to_wstring(tray_state_.port);
        if (!tray_state_.model_tag.empty()) {
            tip += L" (" + utf8_to_wide(tray_state_.model_tag) + L")";
        }
    } else {
        tip += zh ? L" — 服务已停止" : L" — Idle";
    }
    NOTIFYICONDATAW nid{};
    nid.cbSize = sizeof(nid);
    nid.hWnd = hwnd_;
    nid.uID = kTrayIconId;
    nid.uFlags = NIF_TIP | NIF_SHOWTIP;
    wcsncpy_s(nid.szTip, tip.c_str(), _TRUNCATE);
    Shell_NotifyIconW(NIM_MODIFY, &nid);
}

void MainWindow::show_tray_balloon(const std::wstring& title, const std::wstring& body) {
    if (!tray_added_ || !hwnd_) return;
    NOTIFYICONDATAW nid{};
    nid.cbSize = sizeof(nid);
    nid.hWnd = hwnd_;
    nid.uID = kTrayIconId;
    nid.uFlags = NIF_INFO;
    nid.dwInfoFlags = NIIF_INFO;
    wcsncpy_s(nid.szInfoTitle, title.c_str(), _TRUNCATE);
    wcsncpy_s(nid.szInfo, body.c_str(), _TRUNCATE);
    Shell_NotifyIconW(NIM_MODIFY, &nid);
}

void MainWindow::show_tray_context_menu() {
    HMENU menu = CreatePopupMenu();
    if (!menu) return;

    const bool zh = (tray_state_.language == "zh");
    AppendMenuW(menu, MF_STRING, kCmdShow, zh ? L"打开 FastFlowLM 主窗口" : L"Open FastFlowLM");
    SetMenuDefaultItem(menu, kCmdShow, FALSE);
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);

    std::wstring status_label;
    if (tray_state_.server_running) {
        if (tray_state_.external_server) {
            status_label = (zh ? L"外部服务运行中 :" : L"External Server :") + std::to_wstring(tray_state_.port);
        } else {
            status_label = (zh ? L"服务运行中 :" : L"Server Running :") + std::to_wstring(tray_state_.port);
        }
    } else {
        status_label = zh ? L"服务未启动" : L"Server Stopped";
    }
    AppendMenuW(menu, MF_STRING | MF_GRAYED | MF_DISABLED, kCmdStatusInfo, status_label.c_str());

    if (!tray_state_.server_running) {
        AppendMenuW(menu, MF_STRING, kCmdStartServer, zh ? L"启动本地服务" : L"Start Server");
    } else if (!tray_state_.external_server) {
        AppendMenuW(menu, MF_STRING, kCmdStopServer, zh ? L"停止本地服务" : L"Stop Server");
    }
    AppendMenuW(menu, MF_STRING, kCmdOpenTerminal, zh ? L"在终端中打开 flm" : L"Open flm Terminal");
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(menu, MF_STRING, kCmdQuit, zh ? L"退出 FastFlowLM" : L"Quit FastFlowLM");

    POINT pt{};
    GetCursorPos(&pt);
    SetForegroundWindow(hwnd_);
    const UINT cmd = TrackPopupMenu(
        menu, TPM_RETURNCMD | TPM_RIGHTBUTTON | TPM_NONOTIFY,
        pt.x, pt.y, 0, hwnd_, nullptr);
    PostMessageW(hwnd_, WM_NULL, 0, 0);
    DestroyMenu(menu);

    switch (cmd) {
        case kCmdShow:
            show_and_activate();
            break;
        case kCmdStartServer:
            if (callbacks_.on_tray_start_server) callbacks_.on_tray_start_server();
            break;
        case kCmdStopServer:
            if (callbacks_.on_tray_stop_server) callbacks_.on_tray_stop_server();
            break;
        case kCmdOpenTerminal:
            if (callbacks_.on_tray_open_terminal) callbacks_.on_tray_open_terminal();
            break;
        case kCmdQuit:
            force_quit_ = true;
            PostMessageW(hwnd_, WM_CLOSE, 0, 0);
            break;
        default:
            break;
    }
}

void MainWindow::drain_ui_queue() {
    std::deque<std::function<void()>> tasks;
    {
        std::lock_guard lock(ui_queue_mutex_);
        tasks.swap(ui_queue_);
    }
    for (auto& fn : tasks) {
        if (fn) fn();
    }
}

std::optional<std::string> MainWindow::show_folder_picker(const std::string& title,
                                                          const std::string& initial_dir) {
    Microsoft::WRL::ComPtr<IFileOpenDialog> dialog;
    if (FAILED(CoCreateInstance(CLSID_FileOpenDialog, nullptr, CLSCTX_ALL, IID_PPV_ARGS(&dialog)))) {
        return std::nullopt;
    }
    DWORD options = 0;
    dialog->GetOptions(&options);
    dialog->SetOptions(options | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST);
    if (!title.empty()) {
        dialog->SetTitle(utf8_to_wide(title).c_str());
    }
    if (!initial_dir.empty()) {
        Microsoft::WRL::ComPtr<IShellItem> folder;
        if (SUCCEEDED(SHCreateItemFromParsingName(utf8_to_wide(initial_dir).c_str(), nullptr, IID_PPV_ARGS(&folder)))) {
            dialog->SetFolder(folder.Get());
        }
    }
    if (FAILED(dialog->Show(hwnd_))) {
        return std::nullopt;
    }
    Microsoft::WRL::ComPtr<IShellItem> item;
    if (FAILED(dialog->GetResult(&item)) || !item) return std::nullopt;
    PWSTR path = nullptr;
    if (FAILED(item->GetDisplayName(SIGDN_FILESYSPATH, &path)) || !path) return std::nullopt;
    const std::string utf8 = wide_to_utf8(path);
    CoTaskMemFree(path);
    return utf8;
}

std::optional<std::string> MainWindow::show_file_picker(const std::string& title,
                                                        const std::string& filter_kind) {
    Microsoft::WRL::ComPtr<IFileOpenDialog> dialog;
    if (FAILED(CoCreateInstance(CLSID_FileOpenDialog, nullptr, CLSCTX_ALL, IID_PPV_ARGS(&dialog)))) {
        return std::nullopt;
    }
    DWORD options = 0;
    dialog->GetOptions(&options);
    dialog->SetOptions(options | FOS_FORCEFILESYSTEM | FOS_FILEMUSTEXIST);
    if (filter_kind == "image") {
        const COMDLG_FILTERSPEC filters[] = {
            { L"Images (*.png;*.jpg;*.jpeg;*.webp;*.bmp)", L"*.png;*.jpg;*.jpeg;*.webp;*.bmp" },
            { L"All Files (*.*)", L"*.*" },
        };
        dialog->SetFileTypes(2, filters);
    } else if (filter_kind == "video") {
        const COMDLG_FILTERSPEC filters[] = {{L"Video (*.mp4;*.webm;*.mov)", L"*.mp4;*.webm;*.mov"}};
        dialog->SetFileTypes(1, filters);
    } else if (filter_kind == "audio") {
        const COMDLG_FILTERSPEC filters[] = {
            { L"Audio (*.wav;*.mp3;*.m4a;*.flac;*.ogg;*.opus;*.webm)", L"*.wav;*.mp3;*.m4a;*.flac;*.ogg;*.opus;*.webm" },
            { L"All Files (*.*)", L"*.*" },
        };
        dialog->SetFileTypes(2, filters);
    } else {
        const COMDLG_FILTERSPEC filters[] = {
            { L"All Files (*.*)", L"*.*" },
        };
        dialog->SetFileTypes(1, filters);
    }
    if (!title.empty()) {
        dialog->SetTitle(utf8_to_wide(title).c_str());
    }
    if (FAILED(dialog->Show(hwnd_))) {
        return std::nullopt;
    }
    Microsoft::WRL::ComPtr<IShellItem> item;
    if (FAILED(dialog->GetResult(&item)) || !item) return std::nullopt;
    PWSTR path = nullptr;
    if (FAILED(item->GetDisplayName(SIGDN_FILESYSPATH, &path)) || !path) return std::nullopt;
    const std::string utf8 = wide_to_utf8(path);
    CoTaskMemFree(path);
    return utf8;
}

std::optional<std::string> MainWindow::show_save_log_dialog(const std::string& title,
                                                            const std::string& default_name) {
    Microsoft::WRL::ComPtr<IFileSaveDialog> dialog;
    if (FAILED(CoCreateInstance(CLSID_FileSaveDialog, nullptr, CLSCTX_ALL, IID_PPV_ARGS(&dialog)))) {
        return std::nullopt;
    }
    const COMDLG_FILTERSPEC filters[] = {
        { L"Log Files (*.log)", L"*.log" },
        { L"Text Files (*.txt)", L"*.txt" },
        { L"All Files (*.*)", L"*.*" },
    };
    dialog->SetFileTypes(3, filters);
    dialog->SetDefaultExtension(L"log");
    if (!title.empty()) {
        dialog->SetTitle(utf8_to_wide(title).c_str());
    }
    if (!default_name.empty()) {
        dialog->SetFileName(utf8_to_wide(default_name).c_str());
    }
    if (FAILED(dialog->Show(hwnd_))) {
        return std::nullopt;
    }
    Microsoft::WRL::ComPtr<IShellItem> item;
    if (FAILED(dialog->GetResult(&item)) || !item) return std::nullopt;
    PWSTR path = nullptr;
    if (FAILED(item->GetDisplayName(SIGDN_FILESYSPATH, &path)) || !path) return std::nullopt;
    const std::string utf8 = wide_to_utf8(path);
    CoTaskMemFree(path);
    return utf8;
}

std::optional<std::string> MainWindow::show_save_audio_dialog(const std::string& title,
                                                              const std::string& default_name) {
    Microsoft::WRL::ComPtr<IFileSaveDialog> dialog;
    if (FAILED(CoCreateInstance(CLSID_FileSaveDialog, nullptr, CLSCTX_ALL, IID_PPV_ARGS(&dialog)))) {
        return std::nullopt;
    }
    const COMDLG_FILTERSPEC filters[] = {
        { L"WAV Audio (*.wav)", L"*.wav" },
        { L"All Files (*.*)", L"*.*" },
    };
    dialog->SetFileTypes(2, filters);
    dialog->SetDefaultExtension(L"wav");
    if (!title.empty()) {
        dialog->SetTitle(utf8_to_wide(title).c_str());
    }
    if (!default_name.empty()) {
        dialog->SetFileName(utf8_to_wide(default_name).c_str());
    }
    if (FAILED(dialog->Show(hwnd_))) {
        return std::nullopt;
    }
    Microsoft::WRL::ComPtr<IShellItem> item;
    if (FAILED(dialog->GetResult(&item)) || !item) return std::nullopt;
    PWSTR path = nullptr;
    if (FAILED(item->GetDisplayName(SIGDN_FILESYSPATH, &path)) || !path) return std::nullopt;
    const std::string utf8 = wide_to_utf8(path);
    CoTaskMemFree(path);
    return utf8;
}

void MainWindow::show_webview_missing_dialog(HRESULT hr) {
    const bool zh = (tray_state_.language == "zh");
    const std::wstring title = zh ? L"需要 Microsoft Edge WebView2 运行时" : L"Microsoft Edge WebView2 Runtime Required";
    const std::wstring body = zh
        ? L"FastFlowLM 桌面界面需要 Windows 内置的 Microsoft Edge WebView2 运行时。\n\n是否现在打开官方下载页面？"
        : L"FastFlowLM Desktop requires the Microsoft Edge WebView2 Runtime.\n\nOpen the official Microsoft download page now?";
    (void)hr;
    const int choice = MessageBoxW(hwnd_, body.c_str(), title.c_str(), MB_YESNO | MB_ICONWARNING);
    if (choice == IDYES) {
        ShellExecuteW(nullptr, L"open",
                      L"https://developer.microsoft.com/en-us/microsoft-edge/webview2/",
                      nullptr, nullptr, SW_SHOWNORMAL);
    }
    force_quit_ = true;
    PostMessageW(hwnd_, WM_CLOSE, 0, 0);
}

LRESULT CALLBACK MainWindow::wnd_proc_thunk(HWND hwnd, UINT msg, WPARAM wparam, LPARAM lparam) {
    MainWindow* self = nullptr;
    if (msg == WM_NCCREATE) {
        const auto* cs = reinterpret_cast<CREATESTRUCTW*>(lparam);
        self = reinterpret_cast<MainWindow*>(cs->lpCreateParams);
        SetWindowLongPtrW(hwnd, GWLP_USERDATA, reinterpret_cast<LONG_PTR>(self));
        self->hwnd_ = hwnd;
    } else {
        self = reinterpret_cast<MainWindow*>(GetWindowLongPtrW(hwnd, GWLP_USERDATA));
    }
    if (self) {
        return self->handle_message(msg, wparam, lparam);
    }
    return DefWindowProcW(hwnd, msg, wparam, lparam);
}

LRESULT MainWindow::handle_message(UINT msg, WPARAM wparam, LPARAM lparam) {
    if (msg == wakeup_msg_ && wakeup_msg_ != 0) {
        show_and_activate();
        return 0;
    }
    if (msg == taskbar_created_msg_ && taskbar_created_msg_ != 0) {
        tray_added_ = false;
        init_tray_icon();
        return 0;
    }

    switch (msg) {
        case WM_APP_RUN_UI:
            drain_ui_queue();
            return 0;

        case WM_APP_TRAY: {
            const UINT ev = LOWORD(lparam);
            if (ev == WM_LBUTTONUP || ev == WM_LBUTTONDBLCLK || ev == NIN_SELECT || ev == NIN_KEYSELECT) {
                show_and_activate();
            } else if (ev == WM_RBUTTONUP || ev == WM_CONTEXTMENU) {
                show_tray_context_menu();
            }
            return 0;
        }

        case WM_SIZE: {
            RECT rc{};
            GetClientRect(hwnd_, &rc);
            webview_.resize(rc);
            return 0;
        }

        case WM_ERASEBKGND: {
            HDC hdc = reinterpret_cast<HDC>(wparam);
            RECT rc{};
            GetClientRect(hwnd_, &rc);
            HBRUSH br = CreateSolidBrush(is_dark_ ? RGB(11, 15, 23) : RGB(244, 246, 250));
            FillRect(hdc, &rc, br);
            DeleteObject(br);
            return 1;
        }

        case WM_DPICHANGED: {
            if (lparam) {
                const auto* suggested = reinterpret_cast<const RECT*>(lparam);
                SetWindowPos(hwnd_, nullptr,
                             suggested->left, suggested->top,
                             suggested->right - suggested->left,
                             suggested->bottom - suggested->top,
                             SWP_NOZORDER | SWP_NOACTIVATE);
            }
            return 0;
        }

        case WM_GETMINMAXINFO: {
            auto* mmi = reinterpret_cast<MINMAXINFO*>(lparam);
            const UINT dpi = hwnd_ ? GetDpiForWindow(hwnd_) : 96;
            const int scale_dpi = static_cast<int>(dpi ? dpi : 96);
            int min_w = MulDiv(920, scale_dpi, 96);
            int min_h = MulDiv(600, scale_dpi, 96);
            RECT work{};
            if (SystemParametersInfoW(SPI_GETWORKAREA, 0, &work, 0)) {
                const int work_w = static_cast<int>(work.right - work.left);
                const int work_h = static_cast<int>(work.bottom - work.top);
                if (work_w > 640) min_w = std::min(min_w, work_w - 40);
                if (work_h > 480) min_h = std::min(min_h, work_h - 40);
            }
            mmi->ptMinTrackSize.x = min_w;
            mmi->ptMinTrackSize.y = min_h;
            return 0;
        }

        case WM_SETTINGCHANGE: {
            if (lparam && wcscmp(reinterpret_cast<LPCWSTR>(lparam), L"ImmersiveColorSet") == 0) {
                const bool sys_dark = detect_system_dark_mode();
                if (callbacks_.on_system_theme_changed) {
                    callbacks_.on_system_theme_changed(sys_dark);
                }
            }
            return 0;
        }

        case WM_CLOSE: {
            if (!force_quit_ && close_to_tray_) {
                hide_to_tray();
                return 0;
            }
            if (callbacks_.on_before_quit) {
                callbacks_.on_before_quit();
            }
            remove_tray_icon();
            webview_.close();
            DestroyWindow(hwnd_);
            return 0;
        }

        case WM_DESTROY:
            PostQuitMessage(0);
            return 0;

        default:
            return DefWindowProcW(hwnd_, msg, wparam, lparam);
    }
}

} // namespace flm_gui
