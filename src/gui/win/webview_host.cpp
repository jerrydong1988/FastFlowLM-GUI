#include "webview_host.hpp"
#include "../core/utf8_win.hpp"
#include "../resource.h"

#include <filesystem>
#include <shlobj.h>
#include <shlwapi.h>
#include <shellapi.h>

namespace flm_gui {

namespace {

constexpr wchar_t kAppOrigin[] = L"https://app.fastflowlm.local/";

std::wstring get_webview_user_data_dir() {
    PWSTR local_app_data = nullptr;
    std::filesystem::path base;
    if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &local_app_data)) && local_app_data) {
        base = std::filesystem::path(local_app_data);
        CoTaskMemFree(local_app_data);
    } else {
        base = std::filesystem::temp_directory_path();
    }
#ifdef FLM_GUI_TEST_INSTANCE
    const auto dir = std::filesystem::temp_directory_path() / L"FLMWebViewTest";
#else
    const auto dir = base / L"FastFlowLM" / L"WebView2";
#endif
    std::error_code ec;
    std::filesystem::create_directories(dir, ec);
    return dir.wstring();
}

bool load_embedded_resource(int resource_id, const wchar_t* resource_type, const void*& data, DWORD& size) {
    HMODULE mod = GetModuleHandleW(nullptr);
    HRSRC res = FindResourceW(mod, MAKEINTRESOURCEW(resource_id), resource_type);
    if (!res) return false;
    HGLOBAL loaded = LoadResource(mod, res);
    if (!loaded) return false;
    data = LockResource(loaded);
    size = SizeofResource(mod, res);
    return data != nullptr && size > 0;
}

} // namespace

WebViewHost::~WebViewHost() {
    close();
}

void WebViewHost::initialize(HWND parent,
                             bool initial_dark,
                             MessageHandler on_message,
                             ReadyHandler on_ready,
                             FailureHandler on_failure) {
    parent_ = parent;
    initial_dark_ = initial_dark;
    on_message_ = std::move(on_message);
    on_ready_ = std::move(on_ready);
    on_failure_ = std::move(on_failure);

    const std::wstring user_data = get_webview_user_data_dir();
    const HRESULT hr = CreateCoreWebView2EnvironmentWithOptions(
        nullptr,
        user_data.c_str(),
        nullptr,
        Microsoft::WRL::Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
            [this](HRESULT result, ICoreWebView2Environment* env) -> HRESULT {
                if (FAILED(result) || !env) {
                    if (on_failure_) on_failure_(result);
                    return S_OK;
                }
                env_ = env;
                env_->CreateCoreWebView2Controller(
                    parent_,
                    Microsoft::WRL::Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                        [this](HRESULT ctrl_hr, ICoreWebView2Controller* controller) -> HRESULT {
                            if (FAILED(ctrl_hr) || !controller) {
                                if (on_failure_) on_failure_(ctrl_hr);
                                return S_OK;
                            }
                            controller_ = controller;
                            controller_->get_CoreWebView2(&webview_);
                            if (!webview_) {
                                if (on_failure_) on_failure_(E_FAIL);
                                return S_OK;
                            }

                            set_background_dark(initial_dark_);

                            Microsoft::WRL::ComPtr<ICoreWebView2Settings> settings;
                            if (SUCCEEDED(webview_->get_Settings(&settings)) && settings) {
                                settings->put_IsStatusBarEnabled(FALSE);
                                settings->put_IsZoomControlEnabled(FALSE);
                                settings->put_AreDefaultContextMenusEnabled(TRUE);
                                settings->put_AreDevToolsEnabled(FALSE);
                                settings->put_IsWebMessageEnabled(TRUE);
                            }

                            setup_resource_handler();

                            EventRegistrationToken msg_token{};
                            webview_->add_WebMessageReceived(
                                Microsoft::WRL::Callback<ICoreWebView2WebMessageReceivedEventHandler>(
                                    [this](ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
                                        LPWSTR raw = nullptr;
                                        if (SUCCEEDED(args->get_WebMessageAsJson(&raw)) && raw) {
                                            const std::string utf8 = wide_to_utf8(raw);
                                            CoTaskMemFree(raw);
                                            if (on_message_) on_message_(utf8);
                                        }
                                        return S_OK;
                                    }).Get(),
                                &msg_token);

                            EventRegistrationToken nav_token{};
                            webview_->add_NavigationStarting(
                                Microsoft::WRL::Callback<ICoreWebView2NavigationStartingEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
                                        LPWSTR uri_raw = nullptr;
                                        if (SUCCEEDED(args->get_Uri(&uri_raw)) && uri_raw) {
                                            const std::wstring uri(uri_raw);
                                            CoTaskMemFree(uri_raw);
                                            if (uri.rfind(kAppOrigin, 0) != 0) {
                                                args->put_Cancel(TRUE);
                                                if (uri.rfind(L"https://", 0) == 0 || uri.rfind(L"http://", 0) == 0) {
                                                    ShellExecuteW(nullptr, L"open", uri.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
                                                }
                                            }
                                        }
                                        return S_OK;
                                    }).Get(),
                                &nav_token);

                            EventRegistrationToken new_win_token{};
                            webview_->add_NewWindowRequested(
                                Microsoft::WRL::Callback<ICoreWebView2NewWindowRequestedEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NewWindowRequestedEventArgs* args) -> HRESULT {
                                        args->put_Handled(TRUE);
                                        LPWSTR uri_raw = nullptr;
                                        if (SUCCEEDED(args->get_Uri(&uri_raw)) && uri_raw) {
                                            const std::wstring uri(uri_raw);
                                            CoTaskMemFree(uri_raw);
                                            if (uri.rfind(L"https://", 0) == 0 || uri.rfind(L"http://", 0) == 0) {
                                                ShellExecuteW(nullptr, L"open", uri.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
                                            }
                                        }
                                        return S_OK;
                                    }).Get(),
                                &new_win_token);

                            EventRegistrationToken perm_token{};
                            webview_->add_PermissionRequested(
                                Microsoft::WRL::Callback<ICoreWebView2PermissionRequestedEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2PermissionRequestedEventArgs* args) -> HRESULT {
                                        COREWEBVIEW2_PERMISSION_KIND kind = COREWEBVIEW2_PERMISSION_KIND_UNKNOWN_PERMISSION;
                                        LPWSTR uri_raw = nullptr;
                                        if (SUCCEEDED(args->get_PermissionKind(&kind)) &&
                                            SUCCEEDED(args->get_Uri(&uri_raw)) && uri_raw) {
                                            const std::wstring uri(uri_raw);
                                            CoTaskMemFree(uri_raw);
                                            if (uri.rfind(kAppOrigin, 0) == 0 &&
                                                (kind == COREWEBVIEW2_PERMISSION_KIND_MICROPHONE ||
                                                 kind == COREWEBVIEW2_PERMISSION_KIND_CLIPBOARD_READ)) {
                                                args->put_State(COREWEBVIEW2_PERMISSION_STATE_ALLOW);
                                            }
                                        }
                                        return S_OK;
                                    }).Get(),
                                &perm_token);

                            RECT rc{};
                            GetClientRect(parent_, &rc);
                            resize(rc);
                            webview_->Navigate(L"https://app.fastflowlm.local/index.html");
                            if (on_ready_) on_ready_();
                            return S_OK;
                        }).Get());
                return S_OK;
            }).Get());

    if (FAILED(hr) && on_failure_) {
        on_failure_(hr);
    }
}

void WebViewHost::setup_resource_handler() {
    if (!webview_ || !env_) return;
    webview_->AddWebResourceRequestedFilter(
        L"https://app.fastflowlm.local/*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);

    EventRegistrationToken token{};
    webview_->add_WebResourceRequested(
        Microsoft::WRL::Callback<ICoreWebView2WebResourceRequestedEventHandler>(
            [this](ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* args) -> HRESULT {
                Microsoft::WRL::ComPtr<ICoreWebView2WebResourceRequest> req;
                if (FAILED(args->get_Request(&req)) || !req) return S_OK;

                LPWSTR uri_raw = nullptr;
                if (FAILED(req->get_Uri(&uri_raw)) || !uri_raw) return S_OK;
                std::wstring uri(uri_raw);
                CoTaskMemFree(uri_raw);

                const std::wstring prefix(kAppOrigin);
                if (uri.rfind(prefix, 0) != 0) return S_OK;

                std::wstring rel = uri.substr(prefix.size());
                const std::size_t q = rel.find(L'?');
                if (q != std::wstring::npos) rel.resize(q);
                const std::size_t h = rel.find(L'#');
                if (h != std::wstring::npos) rel.resize(h);

                int res_id = 0;
                const wchar_t* mime = L"application/octet-stream";
                if (rel.empty() || rel == L"index.html") {
                    res_id = IDR_WEB_INDEX_HTML;
                    mime = L"text/html; charset=utf-8";
                } else if (rel == L"styles.css") {
                    res_id = IDR_WEB_STYLES_CSS;
                    mime = L"text/css; charset=utf-8";
                } else if (rel == L"app.js") {
                    res_id = IDR_WEB_APP_JS;
                    mime = L"application/javascript; charset=utf-8";
                }

                if (res_id != 0) {
                    const void* data = nullptr;
                    DWORD size = 0;
                    if (load_embedded_resource(res_id, RT_RCDATA, data, size)) {
                        Microsoft::WRL::ComPtr<IStream> stream;
                        stream.Attach(SHCreateMemStream(static_cast<const BYTE*>(data), size));
                        const std::wstring headers = std::wstring(L"Content-Type: ") + mime + L"\r\nCache-Control: no-cache";
                        Microsoft::WRL::ComPtr<ICoreWebView2WebResourceResponse> resp;
                        if (SUCCEEDED(env_->CreateWebResourceResponse(stream.Get(), 200, L"OK", headers.c_str(), &resp))) {
                            args->put_Response(resp.Get());
                            return S_OK;
                        }
                    }
                }

                Microsoft::WRL::ComPtr<ICoreWebView2WebResourceResponse> not_found;
                if (SUCCEEDED(env_->CreateWebResourceResponse(nullptr, 404, L"Not Found", L"Content-Type: text/plain", &not_found))) {
                    args->put_Response(not_found.Get());
                }
                return S_OK;
            }).Get(),
        &token);
}

void WebViewHost::resize(const RECT& bounds) {
    if (controller_) {
        controller_->put_Bounds(bounds);
    }
}

void WebViewHost::set_visible(bool visible) {
    if (controller_) {
        controller_->put_IsVisible(visible ? TRUE : FALSE);
    }
}

void WebViewHost::set_background_dark(bool dark) {
    if (!controller_) return;
    Microsoft::WRL::ComPtr<ICoreWebView2Controller2> ctrl2;
    if (SUCCEEDED(controller_.As(&ctrl2)) && ctrl2) {
        COREWEBVIEW2_COLOR color{};
        color.A = 255;
        if (dark) {
            color.R = 11; color.G = 15; color.B = 23; // #0B0F17
        } else {
            color.R = 244; color.G = 246; color.B = 250; // #F4F6FA
        }
        ctrl2->put_DefaultBackgroundColor(color);
    }
}

void WebViewHost::post_json_on_ui_thread(const std::string& json_payload) {
    if (!webview_) return;
    const std::wstring wide = utf8_to_wide(json_payload);
    webview_->PostWebMessageAsJson(wide.c_str());
}

void WebViewHost::close() {
    if (controller_) {
        controller_->Close();
        controller_.Reset();
    }
    webview_.Reset();
    env_.Reset();
}

} // namespace flm_gui
