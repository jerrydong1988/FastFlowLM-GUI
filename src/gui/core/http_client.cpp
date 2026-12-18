#include "http_client.hpp"
#include "utf8_win.hpp"

#include <chrono>

namespace flm_gui {

void StreamCancelToken::cancel() {
    cancelled.store(true);
    std::lock_guard lock(handle_mutex);
    if (active_request) {
        WinHttpCloseHandle(active_request);
        active_request = nullptr;
    }
}

void StreamCancelToken::attach(HINTERNET req) {
    std::lock_guard lock(handle_mutex);
    active_request = req;
    if (cancelled.load() && active_request) {
        WinHttpCloseHandle(active_request);
        active_request = nullptr;
    }
}

void StreamCancelToken::detach() {
    std::lock_guard lock(handle_mutex);
    active_request = nullptr;
}

std::string HttpClient::normalize_connect_host(const std::string& host) {
    if (host.empty() || host == "0.0.0.0" || host == "::" || host == "[::]") {
        return "127.0.0.1";
    }
    return host;
}

void HttpClient::consume_sse_buffer(
    std::string& buffer,
    const std::function<void(const std::string& data_payload)>& on_data) {
    std::size_t pos = 0;
    while (pos < buffer.size()) {
        const std::size_t nl = buffer.find('\n', pos);
        if (nl == std::string::npos) break;
        std::string line = buffer.substr(pos, nl - pos);
        pos = nl + 1;
        if (!line.empty() && line.back() == '\r') {
            line.pop_back();
        }
        if (line.rfind("data:", 0) == 0) {
            std::string payload = line.substr(5);
            if (!payload.empty() && payload.front() == ' ') {
                payload.erase(0, 1);
            }
            if (!payload.empty() && on_data) {
                on_data(payload);
            }
        }
    }
    if (pos > 0) {
        buffer.erase(0, pos);
    }
}

namespace {

std::string format_winhttp_error(DWORD code, const char* fallback_prefix) {
    switch (code) {
        case ERROR_WINHTTP_CANNOT_CONNECT:
            return "Unable to connect to FastFlowLM server (server may be stopped or still starting).";
        case ERROR_WINHTTP_TIMEOUT:
            return "Request to FastFlowLM server timed out.";
        case ERROR_WINHTTP_CONNECTION_ERROR:
            return "Connection to FastFlowLM server was interrupted.";
        case ERROR_WINHTTP_NAME_NOT_RESOLVED:
            return "Could not resolve server host address.";
        default:
            return std::string(fallback_prefix) + " (code " + std::to_string(code) + ")";
    }
}

HttpResponse perform_simple_request(const wchar_t* method,
                                    const std::string& host,
                                    int port,
                                    const std::string& path,
                                    const std::string* body,
                                    std::uint32_t timeout_ms) {
    HttpResponse res;
    HINTERNET session = WinHttpOpen(
        L"FastFlowLM-Desktop/1.0",
        WINHTTP_ACCESS_TYPE_NO_PROXY,
        WINHTTP_NO_PROXY_NAME,
        WINHTTP_NO_PROXY_BYPASS,
        0);
    if (!session) {
        res.error = "WinHttpOpen failed";
        return res;
    }
    WinHttpSetTimeouts(session, static_cast<int>(timeout_ms), static_cast<int>(timeout_ms),
                       static_cast<int>(timeout_ms), static_cast<int>(timeout_ms));

    const std::wstring whost = utf8_to_wide(HttpClient::normalize_connect_host(host));
    HINTERNET connect = WinHttpConnect(session, whost.c_str(), static_cast<INTERNET_PORT>(port), 0);
    if (!connect) {
        res.error = "WinHttpConnect failed";
        WinHttpCloseHandle(session);
        return res;
    }

    const std::wstring wpath = utf8_to_wide(path);
    HINTERNET request = WinHttpOpenRequest(
        connect, method, wpath.c_str(), nullptr,
        WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (!request) {
        res.error = "WinHttpOpenRequest failed";
        WinHttpCloseHandle(connect);
        WinHttpCloseHandle(session);
        return res;
    }

    const wchar_t* headers = body ? L"Content-Type: application/json\r\n" : WINHTTP_NO_ADDITIONAL_HEADERS;
    const DWORD header_len = body ? static_cast<DWORD>(-1L) : 0;
    LPVOID body_ptr = body && !body->empty() ? const_cast<char*>(body->data()) : WINHTTP_NO_REQUEST_DATA;
    const DWORD body_len = body ? static_cast<DWORD>(body->size()) : 0;

    if (!WinHttpSendRequest(request, headers, header_len, body_ptr, body_len, body_len, 0) ||
        !WinHttpReceiveResponse(request, nullptr)) {
        res.error = "HTTP request failed (code " + std::to_string(GetLastError()) + ")";
        WinHttpCloseHandle(request);
        WinHttpCloseHandle(connect);
        WinHttpCloseHandle(session);
        return res;
    }

    DWORD status = 0;
    DWORD status_size = sizeof(status);
    WinHttpQueryHeaders(request, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                        WINHTTP_HEADER_NAME_BY_INDEX, &status, &status_size, WINHTTP_NO_HEADER_INDEX);
    res.status_code = static_cast<int>(status);

    for (;;) {
        DWORD avail = 0;
        if (!WinHttpQueryDataAvailable(request, &avail) || avail == 0) break;
        const std::size_t old_size = res.body.size();
        res.body.resize(old_size + avail);
        DWORD read = 0;
        if (!WinHttpReadData(request, res.body.data() + old_size, avail, &read)) break;
        res.body.resize(old_size + read);
        if (res.body.size() > 8 * 1024 * 1024) break;
    }

    res.ok = (res.status_code >= 200 && res.status_code < 300);
    WinHttpCloseHandle(request);
    WinHttpCloseHandle(connect);
    WinHttpCloseHandle(session);
    return res;
}

} // namespace

HttpResponse HttpClient::get(const std::string& host, int port, const std::string& path,
                             std::uint32_t timeout_ms) {
    return perform_simple_request(L"GET", host, port, path, nullptr, timeout_ms);
}

HttpResponse HttpClient::post_json(const std::string& host, int port, const std::string& path,
                                   const std::string& json_body,
                                   std::uint32_t timeout_ms) {
    return perform_simple_request(L"POST", host, port, path, &json_body, timeout_ms);
}

SseStreamResult HttpClient::stream_sse_post(
    const std::string& host,
    int port,
    const std::string& path,
    const std::string& json_body,
    const std::shared_ptr<StreamCancelToken>& cancel_token,
    const std::function<void(const std::string& data_payload)>& on_data) {
    SseStreamResult res;
    const auto t0 = std::chrono::steady_clock::now();
    bool got_first = false;

    HINTERNET session = WinHttpOpen(
        L"FastFlowLM-Desktop/1.0",
        WINHTTP_ACCESS_TYPE_NO_PROXY,
        WINHTTP_NO_PROXY_NAME,
        WINHTTP_NO_PROXY_BYPASS,
        0);
    if (!session) {
        res.error = "WinHttpOpen failed";
        return res;
    }
    // Generous receive timeout for large prompt prefill on NPU
    WinHttpSetTimeouts(session, 5000, 10000, 30000, 300000);

    const std::wstring whost = utf8_to_wide(normalize_connect_host(host));
    HINTERNET connect = WinHttpConnect(session, whost.c_str(), static_cast<INTERNET_PORT>(port), 0);
    if (!connect) {
        res.error = "Failed to connect to FastFlowLM server.";
        WinHttpCloseHandle(session);
        return res;
    }

    const std::wstring wpath = utf8_to_wide(path);
    HINTERNET request = WinHttpOpenRequest(
        connect, L"POST", wpath.c_str(), nullptr,
        WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (!request) {
        res.error = "WinHttpOpenRequest failed";
        WinHttpCloseHandle(connect);
        WinHttpCloseHandle(session);
        return res;
    }

    if (cancel_token) cancel_token->attach(request);

    auto close_request = [&]() {
        bool should_close = true;
        if (cancel_token) {
            std::lock_guard lock(cancel_token->handle_mutex);
            if (cancel_token->active_request == nullptr) {
                should_close = false;
            } else {
                cancel_token->active_request = nullptr;
            }
        }
        if (should_close) {
            WinHttpCloseHandle(request);
        }
    };

    const wchar_t* headers = L"Content-Type: application/json\r\nAccept: text/event-stream\r\n";
    const BOOL sent = WinHttpSendRequest(
        request, headers, static_cast<DWORD>(-1L),
        const_cast<char*>(json_body.data()),
        static_cast<DWORD>(json_body.size()),
        static_cast<DWORD>(json_body.size()), 0);
    const BOOL received = sent && WinHttpReceiveResponse(request, nullptr);

    if (!received) {
        if (cancel_token && cancel_token->cancelled.load()) {
            res.cancelled = true;
            res.ok = true;
        } else {
            res.error = format_winhttp_error(GetLastError(), "Failed to reach server");
        }
        close_request();
        WinHttpCloseHandle(connect);
        WinHttpCloseHandle(session);
        return res;
    }

    DWORD status = 0;
    DWORD status_size = sizeof(status);
    WinHttpQueryHeaders(request, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                        WINHTTP_HEADER_NAME_BY_INDEX, &status, &status_size, WINHTTP_NO_HEADER_INDEX);
    res.status_code = static_cast<int>(status);

    std::string raw_error_body;
    std::string sse_buf;
    char chunk[4096];
    bool saw_done = false;
    DWORD stream_err = 0;

    for (;;) {
        if (cancel_token && cancel_token->cancelled.load()) {
            res.cancelled = true;
            break;
        }
        DWORD avail = 0;
        if (!WinHttpQueryDataAvailable(request, &avail)) {
            if (cancel_token && cancel_token->cancelled.load()) {
                res.cancelled = true;
            } else {
                stream_err = GetLastError();
            }
            break;
        }
        if (avail == 0) break;

        const DWORD to_read = avail < sizeof(chunk) ? avail : static_cast<DWORD>(sizeof(chunk));
        DWORD read = 0;
        if (!WinHttpReadData(request, chunk, to_read, &read)) {
            if (cancel_token && cancel_token->cancelled.load()) {
                res.cancelled = true;
            } else {
                stream_err = GetLastError();
            }
            break;
        }
        if (read == 0) break;

        if (res.status_code >= 200 && res.status_code < 300) {
            sse_buf.append(chunk, read);
            consume_sse_buffer(sse_buf, [&](const std::string& payload) {
                if (payload == "[DONE]") {
                    saw_done = true;
                } else if (!got_first) {
                    got_first = true;
                    res.ttft_ms = std::chrono::duration<double, std::milli>(
                        std::chrono::steady_clock::now() - t0).count();
                }
                if (on_data) on_data(payload);
            });
        } else {
            if (raw_error_body.size() < 16384) {
                raw_error_body.append(chunk, read);
            }
        }
    }

    // Flush trailing line if stream closed without final newline
    if (!sse_buf.empty() && res.status_code >= 200 && res.status_code < 300) {
        sse_buf.push_back('\n');
        consume_sse_buffer(sse_buf, [&](const std::string& payload) {
            if (payload == "[DONE]") saw_done = true;
            if (on_data) on_data(payload);
        });
    }

    res.total_ms = std::chrono::duration<double, std::milli>(
        std::chrono::steady_clock::now() - t0).count();

    if (res.cancelled) {
        res.ok = true;
    } else if (res.status_code >= 200 && res.status_code < 300) {
        if (stream_err != 0 && !saw_done) {
            res.ok = false;
            res.error = format_winhttp_error(stream_err, "Stream interrupted");
        } else {
            res.ok = true;
        }
    } else {
        res.ok = false;
        res.error = raw_error_body.empty()
            ? ("HTTP " + std::to_string(res.status_code))
            : raw_error_body;
    }

    close_request();
    WinHttpCloseHandle(connect);
    WinHttpCloseHandle(session);
    return res;
}

} // namespace flm_gui
