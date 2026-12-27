#include <winsock2.h>
#include <ws2tcpip.h>
#include "../core/app_settings.hpp"
#include "../core/command_builder.hpp"
#include "../core/flm_locator.hpp"
#include "../core/http_client.hpp"
#include "../core/process_runner.hpp"
#include "../core/progress_parser.hpp"
#include "../core/utf8_win.hpp"

#include <atomic>
#include <chrono>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <string>
#include <thread>
#include <vector>

using namespace flm_gui;

namespace {

int g_failures = 0;

void check(bool cond, const char* expr, const char* file, int line) {
    if (!cond) {
        std::cerr << "[FAIL] " << file << ":" << line << " -> " << expr << std::endl;
        ++g_failures;
    }
}

#define CHECK(expr) check((expr), #expr, __FILE__, __LINE__)

void test_utf8_and_quoting() {
    const std::string cjk = "C:\\模型目录\\Qwen 3.5\\测试";
    const std::wstring wide = utf8_to_wide(cjk);
    CHECK(wide_to_utf8(wide) == cjk);

    CHECK(quote_win32_arg(L"simple") == L"simple");
    CHECK(quote_win32_arg(L"") == L"\"\"");
    CHECK(quote_win32_arg(L"path with spaces\\") == L"\"path with spaces\\\\\"");
    CHECK(quote_win32_arg(L"say \"hi\"") == L"\"say \\\"hi\\\"\"");
}

void test_settings_roundtrip_and_resilience() {
    const auto tmp_dir = std::filesystem::temp_directory_path() / L"flm_gui_test_settings";
    std::error_code ec;
    std::filesystem::remove_all(tmp_dir, ec);
    const auto path = tmp_dir / L"settings.json";

    AppSettings s;
    s.language = "zh";
    s.theme = "dark";
    s.close_to_tray = false;
    s.prefer_modelscope = true;
    s.server.model_tag = "qwen3.5:4b";
    s.server.port = 53000;
    s.server.host = "0.0.0.0";
    s.server.power_mode = "turbo";
    s.server.ctx_len = 16384;
    s.server.max_loaded_models = 2;
    s.server.tts_tag = "qwen3-tts:1.7b-customvoice";
    s.server.advanced = {{"auto-model","1"}, {"kv-spill-dir","C:/temp/flm snapshots"},
                         {"hot-context-protect-tokens","0"}, {"hot-context-idle-ttl","600"}};
    s.server.model_dir = "D:\\模型\\Qwen3.5";
    s.chat.system_prompt = "你好，请简洁回答。";
    s.chat.temperature = 0.3;

    CHECK(s.save(path));
    const AppSettings loaded = AppSettings::load(path);
    CHECK(loaded.language == "zh");
    CHECK(loaded.theme == "dark");
    CHECK(loaded.close_to_tray == false);
    CHECK(loaded.prefer_modelscope == true);
    CHECK(loaded.server.model_tag == "qwen3.5:4b");
    CHECK(loaded.server.port == 53000);
    CHECK(loaded.server.host == "0.0.0.0");
    CHECK(loaded.server.power_mode == "turbo");
    CHECK(loaded.server.ctx_len == 16384);
    CHECK(loaded.server.max_loaded_models == 2);
    CHECK(loaded.server.tts_tag == "qwen3-tts:1.7b-customvoice");
    CHECK(loaded.server.advanced == s.server.advanced);
    CHECK(loaded.server.model_dir == "D:\\模型\\Qwen3.5");
    CHECK(loaded.chat.system_prompt == "你好，请简洁回答。");
    CHECK(std::abs(loaded.chat.temperature - 0.3) < 1e-6);

    // Corrupt file should fall back cleanly to defaults
    {
        std::ofstream bad(path, std::ios::binary | std::ios::trunc);
        bad << "{not valid json";
    }
    const AppSettings fallback = AppSettings::load(path);
    CHECK(fallback.language == "auto");
    CHECK(fallback.theme == "system");
    CHECK(fallback.server.port == 52625);

    std::filesystem::remove_all(tmp_dir, ec);
}

void test_command_builder() {
    CHECK(CommandBuilder::is_valid_tag("llama3.2:1b"));
    CHECK(CommandBuilder::is_valid_tag("qwen3.6-moe-core:35b-a3b"));
    CHECK(!CommandBuilder::is_valid_tag("--inject"));
    CHECK(!CommandBuilder::is_valid_tag("bad tag"));
    CHECK(!CommandBuilder::is_valid_tag("a;calc"));

    CHECK(CommandBuilder::is_valid_host("127.0.0.1"));
    CHECK(CommandBuilder::is_valid_host("0.0.0.0"));
    CHECK(CommandBuilder::is_valid_host("localhost"));
    CHECK(!CommandBuilder::is_valid_host("127.0.0.1 && calc"));

    const auto pull = CommandBuilder::build_pull("llama3.2:1b", true, true, false);
    CHECK(pull.ok);
    CHECK(pull.display == "flm pull llama3.2:1b --force --modelscope 1");

    const auto bad_pull = CommandBuilder::build_pull("--bad", false, false);
    CHECK(!bad_pull.ok);
    CHECK(bad_pull.error_code == "bad-tag");

    ServerConfig cfg;
    cfg.model_tag = "qwen3:4b";
    cfg.host = "0.0.0.0";
    cfg.port = 52625;
    cfg.power_mode = "balanced";
    cfg.ctx_len = 8192;
    cfg.max_loaded_models = 2;
    cfg.cors = false;
    cfg.preemption = true;
    cfg.asr_tag = "whisper-v3:turbo";
    cfg.tts_tag = "qwen3-tts:1.7b-customvoice";
    cfg.embed_tag = "embed-gemma:300m";

    const auto srv = CommandBuilder::build_serve(cfg);
    CHECK(srv.ok);
    CHECK(srv.display.find("flm serve qwen3:4b --host 0.0.0.0 --port 52625 --pmode balanced") == 0);
    CHECK(srv.display.find("--ctx-len 8192") != std::string::npos);
    CHECK(srv.display.find("--max-loaded-models 2") != std::string::npos);
    CHECK(srv.display.find("--cors 0") != std::string::npos);
    CHECK(srv.display.find("--preemption 1") != std::string::npos);
    CHECK(srv.display.find("--asr whisper-v3:turbo") != std::string::npos);
    CHECK(srv.display.find("--tts qwen3-tts:1.7b-customvoice") != std::string::npos);
    CHECK(srv.display.find("--embed embed-gemma:300m") != std::string::npos);

    ServerConfig bad_tts;
    bad_tts.tts_tag = "--inject";
    const auto bad_tts_res = CommandBuilder::build_serve(bad_tts);
    CHECK(!bad_tts_res.ok);
    CHECK(bad_tts_res.error_code == "bad-tts");

    ServerConfig options;
    CHECK(CommandBuilder::build_serve(options).display.find("--hot-context-") == std::string::npos);
    for (const std::string key : {"hot-context-protect-tokens", "hot-context-idle-ttl"}) {
        for (const std::string value : {"0", "900", "2147483647"}) {
            options.advanced = {{key, value}};
            const auto cmd = CommandBuilder::build_serve(options);
            CHECK(cmd.ok);
            CHECK(cmd.display.find("--" + key + " " + value) != std::string::npos);
        }
        for (const auto& invalid : {"-1", "2.5", "1e3", "2147483648", "1 --port 1234"}) {
            options.advanced = {{key, invalid}};
            CHECK(!CommandBuilder::build_serve(options).ok);
        }
    }
    options.advanced = {{"auto-model","1"},{"auto-models","llama3.2:1b,gemma4-it:e4b"},
        {"kv-spill-dir","D:/FLM Test"}, {"kv-spill-max-gb","2.5"}, {"prefix-min-gain","0"},
        {"backend","flm"}, {"model-extension","a.json\nb.json"}, {"allow-request-half-close","1"}};
    const auto advanced = CommandBuilder::build_serve(options);
    CHECK(advanced.ok);
    CHECK(advanced.display.find("--auto-model --auto-models llama3.2:1b,gemma4-it:e4b") != std::string::npos);
    CHECK(advanced.display.find("--model-extension a.json --model-extension b.json") != std::string::npos);
    CHECK(advanced.display.find("--kv-spill-dir \"D:/FLM Test\"") != std::string::npos);
    for (const auto& bad : { "auto-models", "think", "unknown", "idle-timeout", "kv-spill-max-gb", "kv-cache-bits" }) {
        options.advanced = {{bad,"0"}};
        CHECK(!CommandBuilder::build_serve(options).ok);
    }
    CHECK(CommandBuilder::build_pull("model:1b", false, false, false, true).display == "flm pull model:1b --update");
    CHECK(!CommandBuilder::build_pull("model:1b", false, true, false, true).ok);
    CHECK(!CommandBuilder::build_pull("model:1b", false, false, true, true).ok);

    // Local dir requires family
    ServerConfig local_cfg;
    local_cfg.use_local_dir = true;
    local_cfg.model_dir = "D:\\AI Models\\Qwen3.5";
    local_cfg.family = "";
    CHECK(!CommandBuilder::build_serve(local_cfg).ok);

    local_cfg.family = "qwen3.5";
    const auto local_srv = CommandBuilder::build_serve(local_cfg);
    CHECK(local_srv.ok);
    CHECK(local_srv.display.find("--model-dir \"D:\\AI Models\\Qwen3.5\" --family qwen3.5") != std::string::npos);

    // Standalone ASR & Decision with ModelScope mirror enabled
    ServerConfig asr_only;
    asr_only.model_tag = "";
    asr_only.asr_tag = "whisper-v3:turbo";
    asr_only.decision_tag = "d3:nano";
    const auto asr_srv = CommandBuilder::build_serve(asr_only, true);
    CHECK(asr_srv.ok);
    CHECK(asr_srv.display.find("flm serve --host 127.0.0.1") == 0);
    CHECK(asr_srv.display.find("--asr whisper-v3:turbo") != std::string::npos);
    CHECK(asr_srv.display.find("--decision d3:nano") != std::string::npos);
    CHECK(asr_srv.display.find("--modelscope 1") != std::string::npos);
}

void test_progress_parser() {
    CHECK(ProgressParser::strip_ansi("\x1b[32m[FLM]\x1b[0m  Ready\r") == "[FLM]  Ready");

    const std::string json_line =
        "@@FLM_PROGRESS@@ {\"event\":\"progress\",\"file\":\"model.safetensors\",\"index\":2,\"total_files\":5,"
        "\"file_bytes_done\":524288000,\"file_bytes_total\":1048576000,"
        "\"overall_bytes_done\":600000000,\"overall_bytes_total\":1200000000,"
        "\"speed_bps\":52428800.0,\"percent\":50.0}";
    CHECK(ProgressParser::is_structured_progress_line(json_line));
    const auto p = ProgressParser::parse_line(json_line);
    CHECK(p.has_value());
    CHECK(p->event == "progress");
    CHECK(p->file == "model.safetensors");
    CHECK(p->index == 2);
    CHECK(p->total_files == 5);
    CHECK(std::abs(p->percent - 50.0) < 0.01);
    CHECK(p->speed_bps > 50e6);

    // Malformed structured line returns nullopt safely
    CHECK(!ProgressParser::parse_line("@@FLM_PROGRESS@@ {broken").has_value());

    // Legacy fallback
    const auto f1 = ProgressParser::parse_line("[FLM]  Downloading 2/4: weights.bin");
    CHECK(f1.has_value());
    CHECK(f1->index == 2 && f1->total_files == 4 && f1->file == "weights.bin");

    const auto f2 = ProgressParser::parse_line("\x1b[K[FLM]  Downloading: 42.5% (127.5MB / 300.0MB)", &*f1);
    CHECK(f2.has_value());
    CHECK(f2->file == "weights.bin");
    CHECK(std::abs(f2->percent - 42.5) < 0.01);
}

void test_locator_and_path_matching() {
    CHECK(FlmLocator::is_dir_in_path_list(L"C:\\Windows\\System32;C:\\Program Files\\flm\\;D:\\Tools", L"c:\\program files\\flm"));
    CHECK(!FlmLocator::is_dir_in_path_list(L"C:\\Windows\\System32;C:\\Program Files\\flm2", L"C:\\Program Files\\flm"));

    const auto tmp_dir = std::filesystem::temp_directory_path() / L"flm_gui_test_locator";
    std::error_code ec;
    std::filesystem::remove_all(tmp_dir, ec);
    std::filesystem::create_directories(tmp_dir, ec);
    const auto fake_flm = tmp_dir / L"flm.exe";
    {
        std::ofstream f(fake_flm);
        f << "stub";
    }
    const auto found = FlmLocator::find_flm_executable(tmp_dir);
    CHECK(found.has_value());
    CHECK(found->filename() == L"flm.exe");
    std::filesystem::remove_all(tmp_dir, ec);
}

void test_sse_buffer_parsing() {
    std::string buf;
    std::vector<std::string> frames;
    auto cb = [&](const std::string& data) { frames.push_back(data); };

    buf += "data: {\"delta\":\"Hel";
    HttpClient::consume_sse_buffer(buf, cb);
    CHECK(frames.empty()); // partial line buffered

    buf += "lo\"}\r\n\r\n: keepalive\r\ndata: [DONE]\n";
    HttpClient::consume_sse_buffer(buf, cb);
    CHECK(frames.size() == 2);
    CHECK(frames[0] == "{\"delta\":\"Hello\"}");
    CHECK(frames[1] == "[DONE]");
    CHECK(buf.empty());

    CHECK(HttpClient::normalize_connect_host("0.0.0.0") == "127.0.0.1");
    CHECK(HttpClient::normalize_connect_host("127.0.0.1") == "127.0.0.1");
}

void test_streaming_process_and_ring_buffer() {
    // Verify real-time streaming arrives WHILE child is still running (before exit).
    const auto tmp_dir = std::filesystem::temp_directory_path() / L"flm_gui_test_proc";
    std::error_code ec;
    std::filesystem::remove_all(tmp_dir, ec);
    std::filesystem::create_directories(tmp_dir, ec);
    const auto script = tmp_dir / L"stream_test.cmd";
    {
        std::ofstream f(script, std::ios::binary);
        f << "@echo off\r\n"
          << "echo LINE_ONE\r\n"
          << "ping -n 3 127.0.0.1 >nul\r\n"
          << "echo LINE_TWO\r\n";
    }

    ManagedProcess proc;
    std::atomic<bool> saw_line_one_while_running{false};
    std::atomic<int> line_count{0};
    std::atomic<bool> exited{false};
    std::string err;

    ProcessLaunchOptions opts;
    opts.executable = script;
    CHECK(proc.start(
        opts,
        [&](const std::string& line) {
            ++line_count;
            if (line.find("LINE_ONE") != std::string::npos && !exited.load()) {
                saw_line_one_while_running.store(true);
            }
        },
        [&](int) { exited.store(true); },
        err));

    // Wait up to 1.5s for LINE_ONE before process finishes sleeping ~2s
    const auto start = std::chrono::steady_clock::now();
    while (!saw_line_one_while_running.load() &&
           std::chrono::steady_clock::now() - start < std::chrono::milliseconds(1500)) {
        std::this_thread::sleep_for(std::chrono::milliseconds(25));
    }
    CHECK(saw_line_one_while_running.load());
    CHECK(proc.is_running()); // Proves line arrived BEFORE process exited!

    proc.stop(200);
    proc.wait();
    CHECK(!proc.is_running());

    // LogRingBuffer cap test
    LogRingBuffer ring(3);
    ring.append("serve", "a");
    ring.append("serve", "b");
    ring.append("serve", "c");
    ring.append("serve", "d");
    const auto snap = ring.snapshot();
    CHECK(snap.size() == 3);
    CHECK(snap.front().text == "b");
    CHECK(snap.back().text == "d");

    std::filesystem::remove_all(tmp_dir, ec);
}

void test_sse_streaming_low_latency() {
    WSADATA wsa{};
    CHECK(WSAStartup(MAKEWORD(2, 2), &wsa) == 0);

    SOCKET listen_sock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    CHECK(listen_sock != INVALID_SOCKET);

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    addr.sin_port = 0;
    CHECK(bind(listen_sock, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) == 0);
    CHECK(listen(listen_sock, 1) == 0);

    int addr_len = sizeof(addr);
    CHECK(getsockname(listen_sock, reinterpret_cast<sockaddr*>(&addr), &addr_len) == 0);
    const int port = ntohs(addr.sin_port);

    std::thread server_thread([listen_sock]() {
        SOCKET client = accept(listen_sock, nullptr, nullptr);
        if (client == INVALID_SOCKET) return;
        BOOL nodelay = TRUE;
        setsockopt(client, IPPROTO_TCP, TCP_NODELAY, reinterpret_cast<const char*>(&nodelay), sizeof(nodelay));

        char req_buf[2048];
        recv(client, req_buf, sizeof(req_buf), 0);

        const std::string headers =
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: text/event-stream\r\n"
            "Cache-Control: no-cache\r\n"
            "Transfer-Encoding: chunked\r\n"
            "Connection: close\r\n\r\n";
        send(client, headers.data(), static_cast<int>(headers.size()), 0);

        for (int i = 0; i < 8; ++i) {
            const std::string body =
                "data: {\"id\":\"chatcmpl-test\",\"object\":\"chat.completion.chunk\","
                "\"choices\":[{\"index\":0,\"delta\":{\"content\":\"tok" + std::to_string(i) + "\"}}]}\n\n";
            char hex[32];
            std::snprintf(hex, sizeof(hex), "%zx\r\n", body.size());
            const std::string frame = std::string(hex) + body + "\r\n";
            send(client, frame.data(), static_cast<int>(frame.size()), 0);
            std::this_thread::sleep_for(std::chrono::milliseconds(60));
        }

        const std::string done = "data: [DONE]\n\n";
        char hex[32];
        std::snprintf(hex, sizeof(hex), "%zx\r\n", done.size());
        const std::string last_frame = std::string(hex) + done + "\r\n0\r\n\r\n";
        send(client, last_frame.data(), static_cast<int>(last_frame.size()), 0);
        closesocket(client);
    });

    std::vector<double> arrival_ms;
    const auto t0 = std::chrono::steady_clock::now();
    auto cancel = std::make_shared<StreamCancelToken>();
    const auto res = HttpClient::stream_sse_post(
        "127.0.0.1", port, "/v1/chat/completions", "{\"stream\":true}", cancel,
        [&](const std::string& payload) {
            if (payload == "[DONE]") return;
            const double ms = std::chrono::duration<double, std::milli>(
                std::chrono::steady_clock::now() - t0).count();
            arrival_ms.push_back(ms);
        });

    server_thread.join();
    closesocket(listen_sock);
    WSACleanup();

    CHECK(res.ok);
    CHECK(arrival_ms.size() == 8);
    if (arrival_ms.size() == 8) {
        const double spread_ms = arrival_ms.back() - arrival_ms.front();
        std::cout << "[SSE timing] first=" << arrival_ms.front()
                  << "ms last=" << arrival_ms.back()
                  << "ms spread=" << spread_ms << "ms" << std::endl;
        // If tokens were buffered until 4096B/EOF, all 8 chunks arrive together (spread ~0ms)!
        // True token-by-token streaming must spread across >= 250ms and deliver first chunk promptly.
        CHECK(arrival_ms.front() < 200.0);
        CHECK(spread_ms >= 250.0);
    }
}

void test_sse_stream_interrupted_reports_error() {
    WSADATA wsa{};
    CHECK(WSAStartup(MAKEWORD(2, 2), &wsa) == 0);

    SOCKET listen_sock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    CHECK(listen_sock != INVALID_SOCKET);

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    addr.sin_port = 0;
    CHECK(bind(listen_sock, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) == 0);
    CHECK(listen(listen_sock, 1) == 0);

    int addr_len = sizeof(addr);
    CHECK(getsockname(listen_sock, reinterpret_cast<sockaddr*>(&addr), &addr_len) == 0);
    const int port = ntohs(addr.sin_port);

    std::thread server_thread([listen_sock]() {
        SOCKET client = accept(listen_sock, nullptr, nullptr);
        if (client == INVALID_SOCKET) return;
        char req_buf[2048];
        recv(client, req_buf, sizeof(req_buf), 0);

        const std::string headers =
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: text/event-stream\r\n"
            "Transfer-Encoding: chunked\r\n"
            "Connection: close\r\n\r\n";
        send(client, headers.data(), static_cast<int>(headers.size()), 0);

        const std::string body = "data: {\"choices\":[{\"delta\":{\"content\":\"partial\"}}]}\n\n";
        char hex[32];
        std::snprintf(hex, sizeof(hex), "%zx\r\n", body.size());
        const std::string frame = std::string(hex) + body + "\r\n";
        send(client, frame.data(), static_cast<int>(frame.size()), 0);
        std::this_thread::sleep_for(std::chrono::milliseconds(40));

        // Force abrupt TCP RST without sending chunked terminator or [DONE]
        linger lg{1, 0};
        setsockopt(client, SOL_SOCKET, SO_LINGER, reinterpret_cast<const char*>(&lg), sizeof(lg));
        closesocket(client);
    });

    int received = 0;
    auto cancel = std::make_shared<StreamCancelToken>();
    const auto res = HttpClient::stream_sse_post(
        "127.0.0.1", port, "/v1/chat/completions", "{\"stream\":true}", cancel,
        [&](const std::string&) { ++received; });

    server_thread.join();
    closesocket(listen_sock);
    WSACleanup();

    CHECK(received == 1);
    CHECK(!res.ok);
    CHECK(!res.cancelled);
    CHECK(!res.error.empty());
}

void test_base64_and_multipart_body() {
    // Base64 RFC 4648 vectors + binary roundtrip
    CHECK(HttpClient::base64_encode("") == "");
    CHECK(HttpClient::base64_encode("f") == "Zg==");
    CHECK(HttpClient::base64_encode("fo") == "Zm8=");
    CHECK(HttpClient::base64_encode("foo") == "Zm9v");
    CHECK(HttpClient::base64_encode("foobar") == "Zm9vYmFy");

    std::string bin;
    for (int i = 0; i < 256; ++i) bin.push_back(static_cast<char>(i));
    const std::string enc = HttpClient::base64_encode(bin);
    std::string dec;
    CHECK(HttpClient::base64_decode(enc, dec));
    CHECK(dec == bin);

    // Whitespace tolerance & invalid char rejection
    std::string dec2;
    CHECK(HttpClient::base64_decode("Zm9v\r\nYmFy", dec2));
    CHECK(dec2 == "foobar");
    std::string bad;
    CHECK(!HttpClient::base64_decode("Zm9$YmFy", bad));

    // Multipart body construction + header injection sanitization
    const std::string wav_stub("RIFF\x00\x01\x02\x03WAVE", 12);
    const std::string body = HttpClient::build_multipart_body(
        {{"model", "whisper-v3:turbo"}, {"response_format", "verbose_json"}},
        {{"file", "bad\"\r\nname.wav", "audio/wav", wav_stub}},
        "TestBoundary123");
    CHECK(body.find("--TestBoundary123\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\nwhisper-v3:turbo\r\n") != std::string::npos);
    CHECK(body.find("filename=\"badname.wav\"") != std::string::npos);
    CHECK(body.find("Content-Type: audio/wav\r\n\r\n" + wav_stub + "\r\n") != std::string::npos);
    CHECK(body.find("--TestBoundary123--\r\n") != std::string::npos);
}

void test_multipart_http_and_asr_sse_streaming() {
    WSADATA wsa{};
    CHECK(WSAStartup(MAKEWORD(2, 2), &wsa) == 0);

    SOCKET listen_sock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    CHECK(listen_sock != INVALID_SOCKET);

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    addr.sin_port = 0;
    CHECK(bind(listen_sock, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) == 0);
    CHECK(listen(listen_sock, 4) == 0);

    int addr_len = sizeof(addr);
    CHECK(getsockname(listen_sock, reinterpret_cast<sockaddr*>(&addr), &addr_len) == 0);
    const int port = ntohs(addr.sin_port);

    auto read_full_http_request = [](SOCKET client) -> std::string {
        std::string req;
        char buf[2048];
        size_t header_end = std::string::npos;
        size_t content_len = 0;
        for (;;) {
            const int n = recv(client, buf, sizeof(buf), 0);
            if (n <= 0) break;
            req.append(buf, n);
            if (header_end == std::string::npos) {
                header_end = req.find("\r\n\r\n");
                if (header_end != std::string::npos) {
                    const std::string hdrs = req.substr(0, header_end);
                    auto pos = hdrs.find("Content-Length:");
                    if (pos == std::string::npos) pos = hdrs.find("content-length:");
                    if (pos != std::string::npos) {
                        content_len = static_cast<size_t>(std::strtoull(hdrs.c_str() + pos + 15, nullptr, 10));
                    }
                }
            }
            if (header_end != std::string::npos && req.size() >= header_end + 4 + content_len) {
                break;
            }
        }
        return req;
    };

    std::string captured_req_1;
    std::thread server_thread([&]() {
        // 1) Standard multipart POST -> JSON response
        SOCKET c1 = accept(listen_sock, nullptr, nullptr);
        if (c1 != INVALID_SOCKET) {
            captured_req_1 = read_full_http_request(c1);
            const std::string body = "{\"text\":\"hello world\",\"model\":\"whisper-v3:turbo\"}";
            const std::string resp =
                "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: " +
                std::to_string(body.size()) + "\r\nConnection: close\r\n\r\n" + body;
            send(c1, resp.data(), static_cast<int>(resp.size()), 0);
            closesocket(c1);
        }

        // 2) Streaming multipart POST -> SSE transcript.text.delta events
        SOCKET c2 = accept(listen_sock, nullptr, nullptr);
        if (c2 != INVALID_SOCKET) {
            (void)read_full_http_request(c2);
            const std::string hdr =
                "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\n"
                "Transfer-Encoding: chunked\r\nConnection: close\r\n\r\n";
            send(c2, hdr.data(), static_cast<int>(hdr.size()), 0);
            const std::vector<std::string> evs = {
                "data: {\"type\":\"transcript.text.delta\",\"delta\":\"Hello \"}\n\n",
                "data: {\"type\":\"transcript.text.delta\",\"delta\":\"NPU\"}\n\n",
                "data: {\"type\":\"transcript.text.done\",\"text\":\"Hello NPU\"}\n\n",
                "data: [DONE]\n\n"
            };
            for (const auto& ev : evs) {
                char hex[32];
                std::snprintf(hex, sizeof(hex), "%zx\r\n", ev.size());
                const std::string frame = std::string(hex) + ev + "\r\n";
                send(c2, frame.data(), static_cast<int>(frame.size()), 0);
            }
            const char* term = "0\r\n\r\n";
            send(c2, term, 5, 0);
            closesocket(c2);
        }

        // 3) Streaming multipart POST -> Server ignores stream=true and returns plain JSON
        SOCKET c3 = accept(listen_sock, nullptr, nullptr);
        if (c3 != INVALID_SOCKET) {
            (void)read_full_http_request(c3);
            const std::string body = "{\"text\":\"whisper fallback\",\"language\":\"en\",\"duration\":2.5}";
            const std::string resp =
                "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: " +
                std::to_string(body.size()) + "\r\nConnection: close\r\n\r\n" + body;
            send(c3, resp.data(), static_cast<int>(resp.size()), 0);
            closesocket(c3);
        }
    });

    const std::string audio_payload("RIFF\x00\x00\x00\x00WAVEfmt ", 16);
    const std::vector<MultipartField> fields = {{"model", "whisper-v3:turbo"}, {"response_format", "verbose_json"}};
    const std::vector<MultipartFile> files = {{"file", "sample.wav", "audio/wav", audio_payload}};

    // Case 1
    const auto r1 = HttpClient::post_multipart("127.0.0.1", port, "/v1/audio/transcriptions", fields, files, 5000);
    CHECK(r1.ok);
    CHECK(r1.status_code == 200);
    CHECK(r1.elapsed_ms >= 0.0);
    CHECK(r1.body.find("hello world") != std::string::npos);

    // Case 2
    std::vector<std::string> sse_events;
    auto cancel2 = std::make_shared<StreamCancelToken>();
    const auto r2 = HttpClient::stream_sse_multipart(
        "127.0.0.1", port, "/v1/audio/transcriptions", fields, files, cancel2,
        [&](const std::string& payload) { sse_events.push_back(payload); });
    CHECK(r2.ok);
    CHECK(r2.non_sse_body.empty());
    CHECK(sse_events.size() == 4);

    // Case 3
    std::vector<std::string> sse_events_3;
    auto cancel3 = std::make_shared<StreamCancelToken>();
    const auto r3 = HttpClient::stream_sse_multipart(
        "127.0.0.1", port, "/v1/audio/transcriptions", fields, files, cancel3,
        [&](const std::string& payload) { sse_events_3.push_back(payload); });
    CHECK(r3.ok);
    CHECK(sse_events_3.empty());
    CHECK(r3.non_sse_body.find("whisper fallback") != std::string::npos);

    server_thread.join();
    closesocket(listen_sock);
    WSACleanup();

    CHECK(captured_req_1.find("multipart/form-data; boundary=") != std::string::npos);
    CHECK(captured_req_1.find(audio_payload) != std::string::npos);
}

} // namespace

int main() {
    test_utf8_and_quoting();
    test_settings_roundtrip_and_resilience();
    test_command_builder();
    test_progress_parser();
    test_locator_and_path_matching();
    test_sse_buffer_parsing();
    test_streaming_process_and_ring_buffer();
    test_sse_streaming_low_latency();
    test_sse_stream_interrupted_reports_error();
    test_base64_and_multipart_body();
    test_multipart_http_and_asr_sse_streaming();

    if (g_failures == 0) {
        std::cout << "All FastFlowLM GUI core tests PASSED." << std::endl;
        return 0;
    }
    std::cerr << g_failures << " test assertion(s) FAILED." << std::endl;
    return 1;
}
