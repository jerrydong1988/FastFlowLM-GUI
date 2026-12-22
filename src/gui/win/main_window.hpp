#pragma once

#include "webview_host.hpp"

#include <deque>
#include <functional>
#include <mutex>
#include <optional>
#include <string>

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <shellapi.h>

namespace flm_gui {

struct TrayDisplayState {
    std::string language = "zh"; // "zh" or "en"
    bool server_running = false;
    bool external_server = false;
    int port = 52625;
    std::string model_tag;
};

struct WindowCallbacks {
    std::function<void(const std::string& json_msg)> on_web_message;
    std::function<void()> on_web_ready;
    std::function<void()> on_tray_start_server;
    std::function<void()> on_tray_stop_server;
    std::function<void()> on_tray_open_terminal;
    std::function<void(bool system_dark)> on_system_theme_changed;
    std::function<void()> on_tray_hint_shown;
    std::function<void()> on_before_quit;
};

class MainWindow {
public:
    static constexpr UINT WM_APP_TRAY = WM_APP + 10;
    static constexpr UINT WM_APP_RUN_UI = WM_APP + 11;

    MainWindow();
    ~MainWindow();

    MainWindow(const MainWindow&) = delete;
    MainWindow& operator=(const MainWindow&) = delete;

    static UINT wakeup_message_id();
    static bool detect_system_dark_mode();

    bool create(HINSTANCE instance,
                bool start_minimized,
                bool initial_dark,
                const std::string& initial_language,
                bool close_to_tray,
                bool tray_hint_shown,
                WindowCallbacks callbacks);

    HWND hwnd() const { return hwnd_; }
    bool is_visible() const;

    void invoke_on_ui(std::function<void()> fn);
    void post_web_json(const std::string& json_str);

    void show_and_activate();
    void hide_to_tray();
    void request_quit();

    void apply_dark_mode(bool dark);
    void set_close_to_tray(bool enabled);
    void update_tray_state(const TrayDisplayState& state);

    std::optional<std::string> show_folder_picker(const std::string& title, const std::string& initial_dir);
    std::optional<std::string> show_file_picker(const std::string& title, const std::string& filter_kind);
    std::optional<std::string> show_save_log_dialog(const std::string& title, const std::string& default_name);
    std::optional<std::string> show_save_audio_dialog(const std::string& title, const std::string& default_name);

private:
    static LRESULT CALLBACK wnd_proc_thunk(HWND hwnd, UINT msg, WPARAM wparam, LPARAM lparam);
    LRESULT handle_message(UINT msg, WPARAM wparam, LPARAM lparam);

    void init_tray_icon();
    void remove_tray_icon();
    void refresh_tray_tooltip();
    void show_tray_context_menu();
    void show_tray_balloon(const std::wstring& title, const std::wstring& body);
    void drain_ui_queue();
    void show_webview_missing_dialog(HRESULT hr);

    HINSTANCE instance_ = nullptr;
    HWND hwnd_ = nullptr;
    HICON icon_ = nullptr;
    UINT taskbar_created_msg_ = 0;
    UINT wakeup_msg_ = 0;

    bool tray_added_ = false;
    bool close_to_tray_ = true;
    bool tray_hint_shown_ = false;
    bool force_quit_ = false;
    bool is_dark_ = false;
    TrayDisplayState tray_state_;
    WindowCallbacks callbacks_;
    WebViewHost webview_;

    std::mutex ui_queue_mutex_;
    std::deque<std::function<void()>> ui_queue_;
};

} // namespace flm_gui
