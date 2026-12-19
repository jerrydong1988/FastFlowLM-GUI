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

std::string HttpClient::base64_encode(std::string_view raw) {
    static constexpr char kAlphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::string out;
    out.reserve(((raw.size() + 2) / 3) * 4);
    std::size_t i = 0;
    while (i + 3 <= raw.size()) {
        const std::uint32_t n =
            (static_cast<std::uint32_t>(static_cast<unsigned char>(raw[i])) << 16) |
            (static_cast<std::uint32_t>(static_cast<unsigned char>(raw[i + 1])) << 8) |
            static_cast<std::uint32_t>(static_cast<unsigned char>(raw[i + 2]));
        out.push_back(kAlphabet[(n >> 18) & 0x3F]);
        out.push_back(kAlphabet[(n >> 12) & 0x3F]);
        out.push_back(kAlphabet[(n >> 6) & 0x3F]);
        out.push_back(kAlphabet[n & 0x3F]);
        i += 3;
    }
    if (i < raw.size()) {
        const std::uint32_t b0 = static_cast<unsigned char>(raw[i]);
        const std::uint32_t b1 = (i + 1 < raw.size()) ? static_cast<unsigned char>(raw[i + 1]) : 0;
        const std::uint32_t n = (b0 << 16) | (b1 << 8);
        out.push_back(kAlphabet[(n >> 18) & 0x3F]);
        out.push_back(kAlphabet[(n >> 12) & 0x3F]);
        out.push_back((i + 1 < raw.size()) ? kAlphabet[(n >> 6) & 0x3F] : '=');
        out.push_back('=');
    }
    return out;
}

bool HttpClient::base64_decode(std::string_view encoded, std::string& out) {
    static const auto val = [](unsigned char c) -> int {
        if (c >= 'A' && c <= 'Z') return c - 'A';
        if (c >= 'a' && c <= 'z') return c - 'a' + 26;
        if (c >= '0' && c <= '9') return c - '0' + 52;
        if (c == '+') return 62;
        if (c == '/') return 63;
        return -1;
    };
    out.clear();
    out.reserve((encoded.size() / 4) * 3);
    std::uint32_t acc = 0;
    int bits = 0;
    for (unsigned char c : encoded) {
        if (c == ' ' || c == '\r' || c == '\n' || c == '\t') continue;
        if (c == '=') break;
        const int v = val(c);
        if (v < 0) return false;
        acc = (acc << 6) | static_cast<std::uint32_t>(v);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            out.push_back(static_cast<char>((acc >> bits) & 0xFF));
        }
    }
    return true;
}

std::string HttpClient::build_multipart_body(
    const std::vector<MultipartField>& fields,
    const std::vector<MultipartFile>& files,
    const std::string& boundary) {
    auto sanitize_header_token = [](const std::string& s) {
        std::string clean;
        clean.reserve(s.size());
        for (char c : s) {
            if (c != '\r' && c != '\n' && c != '"') clean.push_back(c);
        }
        return clean;
    };
    std::string body;
    for (const auto& f : fields) {
        body += "--" + boundary + "\r\n";
        body += "Content-Disposition: form-data; name=\"" + sanitize_header_token(f.name) + "\"\r\n\r\n";
        body += f.value;
        body += "\r\n";
    }
    for (const auto& file : files) {
        const std::string fname = file.filename.empty() ? "audio.wav" : sanitize_header_token(file.filename);
        const std::string ctype = file.content_type.empty() ? "application/octet-stream" : sanitize_header_token(file.content_type);
        body += "--" + boundary + "\r\n";
        body += "Content-Disposition: form-data; name=\"" + sanitize_header_token(file.field_name) +
                "\"; filename=\"" + fname + "\"\r\n";
        body += "Content-Type: " + ctype + "\r\n\r\n";
        body.append(file.bytes.data(), file.bytes.size());
        body += "\r\n";
    }
    body += "--" + boundary + "--\r\n";
    return body;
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
                                    const std::wstring& extra_headers,
                                    const std::string* body,
                                    std::uint32_t timeout_ms) {
    HttpResponse res;
    const auto t0 = std::chrono::steady_clock::now();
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
    const int send_timeout = static_cast<int>(std::max<std::uint32_t>(timeout_ms, 30000));
    WinHttpSetTimeouts(session, 5000, 10000, send_timeout, static_cast<int>(timeout_ms));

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

    const wchar_t* headers = extra_headers.empty() ? WINHTTP_NO_ADDITIONAL_HEADERS : extra_headers.c_str();
    const DWORD header_len = extra_headers.empty() ? 0 : static_cast<DWORD>(-1L);
    LPVOID body_ptr = body && !body->empty() ? const_cast<char*>(body->data()) : WINHTTP_NO_REQUEST_DATA;
    const DWORD body_len = body ? static_cast<DWORD>(body->size()) : 0;

    if (!WinHttpSendRequest(request, headers, header_len, body_ptr, body_len, body_len, 0) ||
        !WinHttpReceiveResponse(request, nullptr)) {
        res.error = format_winhttp_error(GetLastError(), "HTTP request failed");
        res.elapsed_ms = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t0).count();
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
        if (res.body.size() > 16 * 1024 * 1024) break;
    }

    res.elapsed_ms = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t0).count();
    res.ok = (res.status_code >= 200 && res.status_code < 300);
    if (!res.ok && res.error.empty()) {
        res.error = res.body.empty() ? ("HTTP " + std::to_string(res.status_code)) : res.body;
    }
    WinHttpCloseHandle(request);
    WinHttpCloseHandle(connect);
    WinHttpCloseHandle(session);
    return res;
}

SseStreamResult perform_sse_post(
    const std::string& host,
    int port,
    const std::string& path,
    const std::wstring& extra_headers,
    const std::string& body,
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
    // Generous receive timeout for large prompt prefill / audio transcription on NPU
    WinHttpSetTimeouts(session, 5000, 10000, 60000, 300000);

    const std::wstring whost = utf8_to_wide(HttpClient::normalize_connect_host(host));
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

    const BOOL sent = WinHttpSendRequest(
        request, extra_headers.c_str(), static_cast<DWORD>(-1L),
        const_cast<char*>(body.data()),
        static_cast<DWORD>(body.size()),
        static_cast<DWORD>(body.size()), 0);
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

    bool is_event_stream = true;
    {
        wchar_t ct_buf[256] = {};
        DWORD ct_size = sizeof(ct_buf);
        if (WinHttpQueryHeaders(request, WINHTTP_QUERY_CONTENT_TYPE,
                                WINHTTP_HEADER_NAME_BY_INDEX, ct_buf, &ct_size, WINHTTP_NO_HEADER_INDEX)) {
            std::string ct = wide_to_utf8(ct_buf);
            for (char& ch : ct) {
                if (ch >= 'A' && ch <= 'Z') ch = static_cast<char>(ch - 'A' + 'a');
            }
            if (!ct.empty() && ct.find("event-stream") == std::string::npos) {
                is_event_stream = false;
            }
        }
    }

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
            if (!is_event_stream) {
                if (res.non_sse_body.size() < 16 * 1024 * 1024) {
                    res.non_sse_body.append(chunk, read);
                }
            } else {
                sse_buf.append(chunk, read);
                HttpClient::consume_sse_buffer(sse_buf, [&](const std::string& payload) {
                    if (payload == "[DONE]") {
                        saw_done = true;
                    } else if (!got_first) {
                        got_first = true;
                        res.ttft_ms = std::chrono::duration<double, std::milli>(
                            std::chrono::steady_clock::now() - t0).count();
                    }
                    if (on_data) on_data(payload);
                });
            }
        } else {
            if (raw_error_body.size() < 16384) {
                raw_error_body.append(chunk, read);
            }
        }
    }

    // Flush trailing line if stream closed without final newline
    if (is_event_stream && !sse_buf.empty() && res.status_code >= 200 && res.status_code < 300) {
        sse_buf.push_back('\n');
        HttpClient::consume_sse_buffer(sse_buf, [&](const std::string& payload) {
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

std::string make_boundary() {
    static std::atomic<std::uint64_t> seq{1};
    return "----FastFlowLMGUI" + std::to_string(GetCurrentProcessId()) + "_" + std::to_string(seq.fetch_add(1));
}

} // namespace

HttpResponse HttpClient::get(const std::string& host, int port, const std::string& path,
                             std::uint32_t timeout_ms) {
    return perform_simple_request(L"GET", host, port, path, L"", nullptr, timeout_ms);
}

HttpResponse HttpClient::post_json(const std::string& host, int port, const std::string& path,
                                   const std::string& json_body,
                                   std::uint32_t timeout_ms) {
    return perform_simple_request(L"POST", host, port, path, L"Content-Type: application/json\r\n", &json_body, timeout_ms);
}

HttpResponse HttpClient::post_multipart(
    const std::string& host,
    int port,
    const std::string& path,
    const std::vector<MultipartField>& fields,
    const std::vector<MultipartFile>& files,
    std::uint32_t timeout_ms) {
    const std::string boundary = make_boundary();
    const std::string body = build_multipart_body(fields, files, boundary);
    const std::wstring headers = L"Content-Type: multipart/form-data; boundary=" + utf8_to_wide(boundary) + L"\r\n";
    return perform_simple_request(L"POST", host, port, path, headers, &body, timeout_ms);
}

SseStreamResult HttpClient::stream_sse_post(
    const std::string& host,
    int port,
    const std::string& path,
    const std::string& json_body,
    const std::shared_ptr<StreamCancelToken>& cancel_token,
    const std::function<void(const std::string& data_payload)>& on_data) {
    return perform_sse_post(
        host, port, path,
        L"Content-Type: application/json\r\nAccept: text/event-stream\r\n",
        json_body, cancel_token, on_data);
}

SseStreamResult HttpClient::stream_sse_multipart(
    const std::string& host,
    int port,
    const std::string& path,
    const std::vector<MultipartField>& fields,
    const std::vector<MultipartFile>& files,
    const std::shared_ptr<StreamCancelToken>& cancel_token,
    const std::function<void(const std::string& data_payload)>& on_data) {
    const std::string boundary = make_boundary();
    const std::string body = build_multipart_body(fields, files, boundary);
    const std::wstring headers =
        L"Content-Type: multipart/form-data; boundary=" + utf8_to_wide(boundary) +
        L"\r\nAccept: text/event-stream\r\n";
    return perform_sse_post(host, port, path, headers, body, cancel_token, on_data);
}

} // namespace flm_gui
