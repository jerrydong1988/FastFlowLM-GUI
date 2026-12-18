#pragma once

#include <functional>
#include <string>

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <wrl.h>
#include <WebView2.h>

namespace flm_gui {

class WebViewHost {
public:
    using MessageHandler = std::function<void(const std::string& json_message)>;
    using FailureHandler = std::function<void(HRESULT hr)>;
    using ReadyHandler = std::function<void()>;

    WebViewHost() = default;
    ~WebViewHost();

    WebViewHost(const WebViewHost&) = delete;
    WebViewHost& operator=(const WebViewHost&) = delete;

    void initialize(HWND parent,
                    bool initial_dark,
                    MessageHandler on_message,
                    ReadyHandler on_ready,
                    FailureHandler on_failure);

    void resize(const RECT& bounds);
    void set_visible(bool visible);
    void set_background_dark(bool dark);
    void post_json_on_ui_thread(const std::string& json_payload);
    void close();

private:
    void setup_resource_handler();

    HWND parent_ = nullptr;
    bool initial_dark_ = false;
    MessageHandler on_message_;
    ReadyHandler on_ready_;
    FailureHandler on_failure_;

    Microsoft::WRL::ComPtr<ICoreWebView2Environment> env_;
    Microsoft::WRL::ComPtr<ICoreWebView2Controller> controller_;
    Microsoft::WRL::ComPtr<ICoreWebView2> webview_;
};

} // namespace flm_gui
