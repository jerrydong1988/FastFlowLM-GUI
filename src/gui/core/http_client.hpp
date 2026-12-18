#pragma once

#include <atomic>
#include <cstdint>
#include <functional>
#include <memory>
#include <mutex>
#include <string>

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <winhttp.h>

namespace flm_gui {

struct HttpResponse {
    bool ok = false;
    int status_code = 0;
    std::string body;
    std::string error;
};

struct StreamCancelToken {
    std::atomic<bool> cancelled{false};
    std::mutex handle_mutex;
    HINTERNET active_request = nullptr;

    void cancel();
    void attach(HINTERNET req);
    void detach();
};

struct SseStreamResult {
    bool ok = false;
    bool cancelled = false;
    int status_code = 0;
    double ttft_ms = 0.0;
    double total_ms = 0.0;
    std::string error;
};

class HttpClient {
public:
    static std::string normalize_connect_host(const std::string& host);

    static HttpResponse get(const std::string& host, int port, const std::string& path,
                            std::uint32_t timeout_ms = 2500);

    static HttpResponse post_json(const std::string& host, int port, const std::string& path,
                                  const std::string& json_body,
                                  std::uint32_t timeout_ms = 5000);

    static SseStreamResult stream_sse_post(
        const std::string& host,
        int port,
        const std::string& path,
        const std::string& json_body,
        const std::shared_ptr<StreamCancelToken>& cancel_token,
        const std::function<void(const std::string& data_payload)>& on_data);

    // Pure helper exposed for unit testing SSE line parsing.
    static void consume_sse_buffer(
        std::string& buffer,
        const std::function<void(const std::string& data_payload)>& on_data);
};

} // namespace flm_gui
