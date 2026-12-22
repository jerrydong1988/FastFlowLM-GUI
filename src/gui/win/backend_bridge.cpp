#include <winsock2.h>
#include <ws2tcpip.h>
#include "backend_bridge.hpp"
#include "../app_version.hpp"
#include "../core/utf8_win.hpp"

#include <algorithm>
#include <cctype>
#include <chrono>
#include <fstream>
#include <future>
#include <sstream>
#include <map>
#include <shellapi.h>

namespace flm_gui {

namespace {

// Probe a changed IPv4 endpoint before taking down a healthy instance.
bool port_available(const std::string& host, int port) {
    WSADATA data{};
    if (WSAStartup(MAKEWORD(2, 2), &data)) return false;
    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_port = htons(static_cast<u_short>(port));
    bool free = false;
    SOCKET sock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (sock != INVALID_SOCKET) {
        BOOL exclusive = TRUE;
        setsockopt(sock, SOL_SOCKET, SO_EXCLUSIVEADDRUSE, reinterpret_cast<const char*>(&exclusive), sizeof(exclusive));
        free = InetPtonA(AF_INET, host.c_str(), &addr.sin_addr) == 1 &&
               bind(sock, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) == 0;
        closesocket(sock);
    }
    WSACleanup();
    return free;
}

std::string lower_ascii(std::string s) {
    std::transform(s.begin(), s.end(), s.begin(), [](unsigned char c) {
        return static_cast<char>(std::tolower(c));
    });
    return s;
}

bool looks_like_error_line(const std::string& line) {
    const std::string low = lower_ascii(line);
    return low.find("[error]") != std::string::npos ||
           low.find("error:") != std::string::npos ||
           low.find("failed to ") != std::string::npos ||
           low.find("is not ") != std::string::npos ||
           low.find("cannot ") != std::string::npos ||
           low.find("could not ") != std::string::npos ||
           (low.find("port ") != std::string::npos && low.find("use") != std::string::npos);
}

bool is_log_prefix_line(const std::string& line) {
    return line.rfind("[FLM]", 0) == 0 ||
           line.rfind("[LOG]", 0) == 0 ||
           line.rfind("[INFO]", 0) == 0 ||
           line.rfind("====", 0) == 0 ||
           line.rfind("flm.http_", 0) == 0;
}

std::string first_loaded_model_from_ps(const nlohmann::json& ps) {
    if (!ps.is_object() || !ps.contains("models") || !ps.at("models").is_array()) return {};
    for (const auto& item : ps.at("models")) {
        if (!item.is_object()) continue;
        std::string name = item.value("name", item.value("model", std::string()));
        if (!name.empty() && name != "model-faker") return name;
    }
    return {};
}

std::string guess_mime_from_ext(const std::string& ext_lower) {
    if (ext_lower == ".png") return "image/png";
    if (ext_lower == ".jpg" || ext_lower == ".jpeg") return "image/jpeg";
    if (ext_lower == ".webp") return "image/webp";
    if (ext_lower == ".bmp") return "image/bmp";
    if (ext_lower == ".wav") return "audio/wav";
    if (ext_lower == ".mp3") return "audio/mpeg";
    if (ext_lower == ".m4a") return "audio/mp4";
    if (ext_lower == ".flac") return "audio/flac";
    if (ext_lower == ".ogg" || ext_lower == ".oga" || ext_lower == ".opus") return "audio/ogg";
    if (ext_lower == ".webm") return "audio/webm";
    return "application/octet-stream";
}

bool read_file_bytes_limited(const std::filesystem::path& path, std::size_t max_bytes,
                             std::string& out, std::string& error) {
    std::error_code ec;
    const auto sz = std::filesystem::file_size(path, ec);
    if (ec) {
        error = "Failed to inspect file size.";
        return false;
    }
    if (sz == 0) {
        error = "Selected file is empty.";
        return false;
    }
    if (sz > max_bytes) {
        error = "File is too large (limit " + std::to_string(max_bytes / (1024 * 1024)) + " MB).";
        return false;
    }
    std::ifstream in(path, std::ios::binary);
    if (!in.is_open()) {
        error = "Failed to open file.";
        return false;
    }
    out.resize(static_cast<std::size_t>(sz));
    in.read(out.data(), static_cast<std::streamsize>(sz));
    if (!in) {
        error = "Failed to read file contents.";
        return false;
    }
    return true;
}

std::string extract_error_message_from_text(const std::string& raw) {
    if (raw.empty()) return {};
    const auto j = nlohmann::json::parse(raw, nullptr, false);
    if (j.is_object()) {
        if (j.contains("error")) {
            const auto& err = j.at("error");
            if (err.is_object() && err.contains("message") && err.at("message").is_string()) {
                return err.at("message").get<std::string>();
            }
            if (err.is_string()) {
                return err.get<std::string>();
            }
        }
        if (j.contains("detail") && j.at("detail").is_string()) {
            return j.at("detail").get<std::string>();
        }
        if (j.contains("message") && j.at("message").is_string()) {
            return j.at("message").get<std::string>();
        }
    }
    return raw;
}

std::string extract_http_error_message(const HttpResponse& resp) {
    if (!resp.body.empty()) {
        return extract_error_message_from_text(resp.body);
    }
    if (!resp.error.empty()) return extract_error_message_from_text(resp.error);
    return "HTTP " + std::to_string(resp.status_code);
}

std::string wrap_pcm16_wav(std::string_view pcm_bytes, std::uint32_t sample_rate = 24000) {
    const std::uint32_t data_size = static_cast<std::uint32_t>(pcm_bytes.size());
    const std::uint32_t riff_size = 36u + data_size;
    const std::uint32_t byte_rate = sample_rate * 2u;
    std::string wav;
    wav.reserve(44 + pcm_bytes.size());
    auto put_u16 = [&](std::uint16_t v) {
        wav.push_back(static_cast<char>(v & 0xFF));
        wav.push_back(static_cast<char>((v >> 8) & 0xFF));
    };
    auto put_u32 = [&](std::uint32_t v) {
        wav.push_back(static_cast<char>(v & 0xFF));
        wav.push_back(static_cast<char>((v >> 8) & 0xFF));
        wav.push_back(static_cast<char>((v >> 16) & 0xFF));
        wav.push_back(static_cast<char>((v >> 24) & 0xFF));
    };
    wav.append("RIFF", 4);
    put_u32(riff_size);
    wav.append("WAVEfmt ", 8);
    put_u32(16u);          // PCM fmt chunk size
    put_u16(1u);           // PCM format
    put_u16(1u);           // mono
    put_u32(sample_rate);  // sample rate (24000 Hz)
    put_u32(byte_rate);    // byte rate
    put_u16(2u);           // block align
    put_u16(16u);          // bits per sample
    wav.append("data", 4);
    put_u32(data_size);
    wav.append(pcm_bytes.data(), pcm_bytes.size());
    return wav;
}

} // namespace

BackendBridge::BackendBridge(MainWindow& window, AppSettings settings, std::filesystem::path settings_path)
    : window_(window),
      settings_path_(std::move(settings_path)),
      self_exe_(FlmLocator::get_self_exe_path()),
      settings_(std::move(settings)) {
    system_dark_ = MainWindow::detect_system_dark_mode();
    env_ = FlmLocator::inspect_environment(self_exe_);
    std::error_code ec;
    const bool has_saved_settings = std::filesystem::exists(settings_path_, ec);
    if (!has_saved_settings || settings_.server.port <= 0) {
        settings_.server.port = env_.default_port;
    }
    active_serve_cfg_ = settings_.server;
}

BackendBridge::~BackendBridge() {
    shutdown();
}

bool BackendBridge::effective_dark_mode() const {
    std::lock_guard lock(state_mutex_);
    if (settings_.theme == "dark") return true;
    if (settings_.theme == "light") return false;
    return system_dark_;
}

std::string BackendBridge::effective_language() const {
    std::lock_guard lock(state_mutex_);
    return AppSettings::resolve_language(settings_.language);
}

void BackendBridge::start_background() {
    sync_tray_state();
    telemetry_thread_ = std::thread([this]() { telemetry_loop(); });

    run_async([](std::shared_ptr<BackendBridge> self) {
        self->ensure_flm_version_queried();
        const auto models = self->fetch_models_internal();
        if (models.is_array()) {
            self->push_event("models_updated", {{"models", models}});
        }

        bool auto_start = false;
        ServerConfig cfg;
        {
            std::lock_guard lock(self->state_mutex_);
            auto_start = self->settings_.auto_start_server && !self->env_.flm_exe_path.empty();
            cfg = self->settings_.server;
        }
        if (auto_start && !self->shutting_down_.load()) {
            self->start_serve_internal(cfg, nullptr);
        }
    });
}

void BackendBridge::shutdown() {
    if (shutting_down_.exchange(true)) return;
    telemetry_cv_.notify_all();
    {
        std::lock_guard lock(chat_mutex_);
        if (active_chat_cancel_) active_chat_cancel_->cancel();
    }
    {
        std::lock_guard lock(asr_mutex_);
        if (active_asr_cancel_) active_asr_cancel_->cancel();
    }
    {
        std::lock_guard lock(tts_mutex_);
        if (active_tts_cancel_) active_tts_cancel_->cancel();
    }
    {
        std::lock_guard lock(pull_lifecycle_mutex_);
        pull_proc_.stop(500);
        pull_proc_.wait();
    }
    {
        std::lock_guard lock(serve_lifecycle_mutex_);
        serve_stop_requested_.store(true);
        serve_proc_.stop(4000);
        serve_proc_.wait();
    }
    if (telemetry_thread_.joinable()) {
        telemetry_thread_.join();
    }
    std::vector<std::future<void>> pending;
    {
        std::lock_guard lock(tasks_mutex_);
        pending.swap(tasks_);
    }
    for (auto& operation : pending) operation.wait();
}

void BackendBridge::run_async(std::function<void(std::shared_ptr<BackendBridge>)> task) {
    if (shutting_down_.load()) return;
    auto self = shared_from_this();
    std::lock_guard lock(tasks_mutex_);
    if (shutting_down_.load()) return;
    std::erase_if(tasks_, [](auto& item) {
        return item.wait_for(std::chrono::seconds(0)) == std::future_status::ready;
    });
    tasks_.push_back(std::async(std::launch::async, [self = std::move(self), task = std::move(task)] {
        if (self->shutting_down_.load()) return;
        try { task(self); }
        catch (const std::exception& e) {
            self->push_event("operation_error", {{"message", e.what()}});
        }
    }));
}

void BackendBridge::push_event(const std::string& event_name, const nlohmann::json& data) {
    if (shutting_down_.load()) return;
    nlohmann::json msg = {
        {"type", "event"},
        {"event", event_name},
        {"data", data},
    };
    window_.post_web_json(msg.dump());
}

void BackendBridge::reply_ok(const nlohmann::json& id, const nlohmann::json& data) {
    if (shutting_down_.load()) return;
    nlohmann::json msg = {
        {"type", "response"},
        {"id", id},
        {"ok", true},
        {"data", data},
    };
    window_.post_web_json(msg.dump());
}

void BackendBridge::reply_err(const nlohmann::json& id, const std::string& code, const std::string& message) {
    if (shutting_down_.load()) return;
    nlohmann::json msg = {
        {"type", "response"},
        {"id", id},
        {"ok", false},
        {"error", {{"code", code}, {"message", message}}},
    };
    window_.post_web_json(msg.dump());
}

nlohmann::json BackendBridge::parse_json_lenient(const std::string& raw) {
    auto parsed = nlohmann::json::parse(raw, nullptr, /*allow_exceptions=*/false);
    if (!parsed.is_discarded()) return parsed;
    const std::size_t start = raw.find('{');
    const std::size_t end = raw.rfind('}');
    if (start != std::string::npos && end != std::string::npos && end > start) {
        parsed = nlohmann::json::parse(raw.substr(start, end - start + 1), nullptr, false);
        if (!parsed.is_discarded()) return parsed;
    }
    return nullptr;
}

nlohmann::json BackendBridge::build_server_state_json() {
    std::lock_guard lock(state_mutex_);
    const bool managed = serve_proc_.is_running();
    const bool running = (serve_mode_ == "running" || serve_mode_ == "external");
    const std::string host = active_serve_cfg_.host.empty() ? "127.0.0.1" : active_serve_cfg_.host;
    const std::string connect_host = HttpClient::normalize_connect_host(host);
    return nlohmann::json{
        {"mode", serve_mode_},
        {"running", running},
        {"starting", serve_mode_ == "starting"},
        {"managed", managed},
        {"external", serve_mode_ == "external"},
        {"host", host},
        {"port", active_serve_cfg_.port},
        {"baseUrl", "http://" + connect_host + ":" + std::to_string(active_serve_cfg_.port)},
        {"localDir", managed && active_serve_cfg_.use_local_dir},
        {"modelTag", managed && !active_serve_cfg_.use_local_dir ? active_serve_cfg_.model_tag : ""},
        {"asrTag", managed ? active_serve_cfg_.asr_tag : ""},
        {"ttsTag", managed ? active_serve_cfg_.tts_tag : ""},
        {"embedTag", managed ? active_serve_cfg_.embed_tag : ""},
        {"decisionTag", managed ? active_serve_cfg_.decision_tag : ""},
        {"powerMode", active_serve_cfg_.power_mode},
        {"preemption", managed && active_serve_cfg_.preemption},
        {"command", serve_command_},
        {"lastError", last_serve_error_},
        {"pid", managed ? serve_proc_.pid() : 0},
        {"ps", last_ps_},
        {"devices", last_devices_},
    };
}

nlohmann::json BackendBridge::build_pull_state_json() {
    std::lock_guard lock(state_mutex_);
    return nlohmann::json{
        {"active", pull_active_ && pull_proc_.is_running()},
        {"tag", pull_tag_},
        {"command", pull_command_},
        {"progress", pull_progress_.to_json()},
    };
}

void BackendBridge::sync_tray_state() {
    TrayDisplayState st;
    {
        std::lock_guard lock(state_mutex_);
        st.language = AppSettings::resolve_language(settings_.language);
        st.server_running = (serve_mode_ == "running" || serve_mode_ == "starting" || serve_mode_ == "external");
        st.external_server = (serve_mode_ == "external");
        st.port = active_serve_cfg_.port;
        if (!st.server_running) {
            st.model_tag.clear();
        } else if (const auto live = first_loaded_model_from_ps(last_ps_); !live.empty()) {
            st.model_tag = live;
        } else if (active_serve_cfg_.use_local_dir) {
            st.model_tag = active_serve_cfg_.family;
        } else if (!active_serve_cfg_.model_tag.empty()) {
            st.model_tag = active_serve_cfg_.model_tag;
        } else if (const auto loaded = first_loaded_model_from_ps(last_ps_); !loaded.empty()) {
            st.model_tag = loaded;
        } else if (!active_serve_cfg_.asr_tag.empty()) {
            st.model_tag = "ASR: " + active_serve_cfg_.asr_tag;
        } else if (!active_serve_cfg_.tts_tag.empty()) {
            st.model_tag = "TTS: " + active_serve_cfg_.tts_tag;
        } else if (!active_serve_cfg_.embed_tag.empty()) {
            st.model_tag = "Embed: " + active_serve_cfg_.embed_tag;
        } else if (!active_serve_cfg_.decision_tag.empty()) {
            st.model_tag = "Decision: " + active_serve_cfg_.decision_tag;
        }
    }
    window_.invoke_on_ui([this, st]() {
        window_.update_tray_state(st);
    });
}

void BackendBridge::ensure_flm_version_queried() {
    std::string exe;
    {
        std::lock_guard lock(state_mutex_);
        env_ = FlmLocator::inspect_environment(self_exe_);
        exe = env_.flm_exe_path;
    }
    if (exe.empty()) return;

    ProcessLaunchOptions opts;
    opts.executable = utf8_to_wide(exe);
    opts.args = CommandBuilder::build_version().args;
    opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
    const auto res = ProcessRunner::run_capture(opts, 15000);
    if (res.started && res.exit_code == 0) {
        const auto j = parse_json_lenient(res.output);
        if (j.is_object() && j.contains("version") && j.at("version").is_string()) {
            std::lock_guard lock(state_mutex_);
            flm_version_ = j.at("version").get<std::string>();
        }
    }
}

nlohmann::json BackendBridge::fetch_models_internal() {
    std::string exe;
    std::string model_path;
    {
        std::lock_guard lock(state_mutex_);
        exe = env_.flm_exe_path;
        model_path = env_.model_path;
    }
    if (exe.empty()) return nullptr;

    ProcessLaunchOptions opts;
    opts.executable = utf8_to_wide(exe);
    opts.args = CommandBuilder::build_list("all").args;
    opts.env_overrides["FLM_DESKTOP_METADATA"] = "1";
    {
        std::lock_guard lock(state_mutex_);
        const auto& options = settings_.server.advanced;
        if (options.contains("model-extension") && options.at("model-extension").is_string()) {
            std::istringstream paths(options.at("model-extension").get<std::string>());
            for (std::string path; std::getline(paths, path); )
                if (!path.empty() && path.front() != '-') opts.args.insert(opts.args.end(), {"--model-extension", path});
        }
    }
    opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
    if (!model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = model_path;

    const auto res = ProcessRunner::run_capture(opts, 60000);
    if (!res.started || res.exit_code != 0) {
        return nullptr;
    }
    const auto j = parse_json_lenient(res.output);
    if (j.is_object() && j.contains("models") && j.at("models").is_array()) {
        std::lock_guard lock(state_mutex_);
        cached_models_ = j.at("models");
        return cached_models_;
    }
    return nullptr;
}

void BackendBridge::telemetry_loop() {
    while (!shutting_down_.load()) {
        const int interval_ms = window_.is_visible() ? 2000 : 5000;
        {
            std::unique_lock lock(telemetry_cv_mutex_);
            telemetry_cv_.wait_for(lock, std::chrono::milliseconds(interval_ms),
                                   [this]() { return shutting_down_.load(); });
        }
        if (shutting_down_.load()) break;

        std::string host;
        int port = 52625;
        bool managed_running = false;
        std::string prev_mode;
        const auto generation = generation_.load();
        {
            std::lock_guard lock(state_mutex_);
            managed_running = serve_proc_.is_running();
            prev_mode = serve_mode_;
            host = managed_running ? active_serve_cfg_.host : settings_.server.host;
            port = managed_running ? active_serve_cfg_.port : settings_.server.port;
        }

        const auto health = HttpClient::get(host, port, "/health", 800);
        nlohmann::json ps_json = nullptr;
        nlohmann::json dev_json = nullptr;

        if (health.ok) {
            const auto ps_res = HttpClient::get(host, port, "/api/ps", 1200);
            if (ps_res.ok) ps_json = parse_json_lenient(ps_res.body);
            if (ps_json.is_object()) {
                const auto h = parse_json_lenient(health.body);
                if (h.is_object() && h.contains("model")) ps_json["current"] = h["model"];
                // Older servers expose decisions separately; never infer support from /health.
                if (!ps_json.contains("slots") && !managed_running) {
                    auto r = HttpClient::get(host, port, "/v1/systemone/models", 900);
                    auto models = parse_json_lenient(r.body);
                    if (r.ok && models.is_object() && models.contains("data") && models["data"].is_array() &&
                        !models["data"].empty() && models["data"][0].is_object())
                        ps_json["slots"]["decision"] = models["data"][0].value("id", "");
                }
            }
            const auto dev_res = HttpClient::get(host, port, "/v1/flm/devices", 1500);
            if (dev_res.ok) dev_json = parse_json_lenient(dev_res.body);
        }

        std::string next_mode = prev_mode;
        if (managed_running) {
            next_mode = health.ok ? "running" : "starting";
        } else if (health.ok) {
            next_mode = "external";
        } else {
            next_mode = "stopped";
        }

        bool loaded_changed = false;
        {
            std::lock_guard lock(state_mutex_);
            if (generation != generation_.load() || managed_running != serve_proc_.is_running() ||
                prev_mode != serve_mode_) continue;
            if (ps_json.is_object() && ps_json.contains("slots") && last_ps_.is_object() &&
                last_ps_.contains("slots") && next_mode == prev_mode) {
                for (auto k : {"embed", "rerank", "tts"}) {
                    if (!ps_json["slots"].contains(k) && last_ps_["slots"].contains(k))
                        ps_json["slots"][k] = last_ps_["slots"][k];
                }
            }
            const std::string prev_loaded = first_loaded_model_from_ps(last_ps_);
            const std::string next_loaded = first_loaded_model_from_ps(ps_json);
            loaded_changed = (prev_loaded != next_loaded);
            serve_mode_ = next_mode;
            if (next_mode == "running" && prev_mode == "starting") {
                rollback_.reset();
                auto next = settings_;
                next.server = active_serve_cfg_;
                if (restoring_) {
                    push_event("server_restored", next.to_json().at("server"));
                    restoring_ = false;
                }
                if (next.save(settings_path_)) {
                    settings_ = next;
                    push_event("server_saved", settings_.to_json().at("server"));
                } else {
                    push_event("operation_error", {{"message", "Could not save server settings."}});
                }
                last_serve_error_.clear();
            } else if (next_mode == "external") {
                active_serve_cfg_ = {};
                serve_command_.clear();
                active_serve_cfg_.host = host;
                active_serve_cfg_.port = port;
            }
            last_ps_ = ps_json;
            last_devices_ = dev_json;
        }

        if (next_mode != prev_mode) {
            sync_tray_state();
            push_event("server_state", build_server_state_json());
        } else if (health.ok) {
            if (loaded_changed) sync_tray_state();
            push_event("telemetry", {
                {"ps", ps_json},
                {"devices", dev_json},
                {"mode", next_mode},
                {"port", port},
            });
        }
    }
}

void BackendBridge::start_serve_internal(const ServerConfig& cfg,
                                         std::function<void(bool, std::string, std::string)> done,
                                         uint64_t restore_generation) {
    bool use_modelscope = false;
    std::string exe;
    std::string model_path;
    {
        std::lock_guard lock(state_mutex_);
        exe = env_.flm_exe_path;
        model_path = env_.model_path;
        use_modelscope = settings_.prefer_modelscope;
    }

    const auto spec = CommandBuilder::build_serve(cfg, use_modelscope);
    if (!spec.ok) {
        if (done) done(false, spec.error_code, spec.error_message);
        return;
    }
    if (exe.empty()) {
        if (done) done(false, "not-installed", "flm.exe was not found.");
        return;
    }

    std::string spawn_err;
    {
        std::lock_guard lifecycle_lock(serve_lifecycle_mutex_);
        if (shutting_down_.load()) {
            if (done) done(false, "shutting-down", "Application is shutting down.");
            return;
        }

        if (restore_generation && restore_generation != generation_.load()) return;
        std::optional<ServerConfig> fallback;
        const bool replacing = serve_proc_.is_running();
        ServerConfig previous;
        {
            std::lock_guard lock(state_mutex_);
            previous = active_serve_cfg_;
            if (replacing && !restore_generation)
                fallback = serve_mode_ == "running" ? std::optional(previous) : rollback_;
        }
        if ((!replacing || cfg.port != previous.port) && !port_available(cfg.host, cfg.port)) {
            if (done) done(false, "port-in-use", "Cannot bind to " + cfg.host + ":" + std::to_string(cfg.port));
            return;
        }
        const uint64_t generation = ++generation_;
        // Stop any existing managed server before launching a new one.
        if (serve_proc_.is_running()) {
            serve_stop_requested_.store(true);
            serve_proc_.stop(4000);
            serve_proc_.wait();
        }
        serve_stop_requested_.store(false);

        // Recheck after releasing our own port. A competing process may have won the race.
        if (replacing && !port_available(cfg.host, cfg.port)) {
            if (done) done(false, "port-in-use", "Cannot rebind the service port.");
            if (fallback && fallback->port != cfg.port)
                run_async([old = *fallback, generation](auto self) { self->start_serve_internal(old, nullptr, generation); });
            return;
        }

        ProcessLaunchOptions opts;
        opts.executable = utf8_to_wide(exe);
        opts.args = spec.args;
        opts.use_shutdown_event = true;
        opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
        if (!model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = model_path;

        {
            std::lock_guard lock(state_mutex_);
            rollback_ = fallback;
            restoring_ = restore_generation != 0;
            active_serve_cfg_ = cfg;
            serve_command_ = spec.display;
            serve_mode_ = "starting";
            last_serve_error_.clear();
            last_ps_ = nullptr;
            last_devices_ = nullptr;
        }

        logs_.append("system", "$ " + spec.display);
        push_event("log", {{"source", "system"}, {"text", "$ " + spec.display}});

        auto self = shared_from_this();
        auto err_follow_lines = std::make_shared<int>(0);
        const bool ok = serve_proc_.start(
            opts,
            [self, err_follow_lines](const std::string& raw_line) {
                const std::string clean = ProgressParser::strip_ansi(raw_line);
                if (clean.empty()) return;
                {
                    std::lock_guard lock(self->state_mutex_);
                    if (looks_like_error_line(clean)) {
                        if (self->last_serve_error_.empty()) {
                            self->last_serve_error_ = clean;
                        } else if (self->last_serve_error_.size() < 480 &&
                                   self->last_serve_error_.find(clean) == std::string::npos) {
                            self->last_serve_error_ += "\n" + clean;
                        }
                        *err_follow_lines = 4;
                    } else if (*err_follow_lines > 0) {
                        if (is_log_prefix_line(clean)) {
                            *err_follow_lines = 0;
                        } else if (self->last_serve_error_.size() < 520) {
                            const char sep = (!self->last_serve_error_.empty() && self->last_serve_error_.back() == ':') ? '\n' : ' ';
                            self->last_serve_error_ += sep;
                            self->last_serve_error_ += clean;
                            --(*err_follow_lines);
                        } else {
                            *err_follow_lines = 0;
                        }
                    }
                }
                self->logs_.append("serve", clean);
                self->push_event("log", {{"source", "serve"}, {"text", clean}});
            },
            [self, generation](int exit_code) {
                std::optional<ServerConfig> restore;
                const bool intentional = self->serve_stop_requested_.load() || self->shutting_down_.load();
                std::string err_summary;
                {
                    std::lock_guard lock(self->state_mutex_);
                    if (!intentional && self->serve_mode_ == "starting") restore = self->rollback_;
                    self->rollback_.reset();
                    self->serve_mode_ = "stopped";
                    self->last_ps_ = nullptr;
                    self->last_devices_ = nullptr;
                    if (!intentional && (exit_code != 0 || restore)) {
                        if (self->last_serve_error_.empty()) {
                            self->last_serve_error_ = "flm serve exited with code " + std::to_string(exit_code);
                        }
                        err_summary = self->last_serve_error_;
                    } else {
                        self->last_serve_error_.clear();
                    }
                }
                const std::string msg = "flm serve exited (code " + std::to_string(exit_code) + ")";
                self->logs_.append("system", msg);
                self->push_event("log", {{"source", "system"}, {"text", msg}});
                self->sync_tray_state();
                self->push_event("server_state", self->build_server_state_json());
                if (!intentional && (exit_code != 0 || restore)) {
                    if (restore) self->run_async([old = *restore, generation](auto bridge) {
                        bridge->start_serve_internal(old, nullptr, generation);
                    });
                    self->push_event("server_exited", {
                        {"unexpected", true},
                        {"exitCode", exit_code},
                        {"error", err_summary},
                    });
                }
            },
            spawn_err);

        if (!ok) {
            {
                std::lock_guard lock(state_mutex_);
                serve_mode_ = "stopped";
                last_serve_error_ = spawn_err;
            }
            sync_tray_state();
            push_event("server_state", build_server_state_json());
            if (fallback) run_async([old = *fallback, generation](auto bridge) {
                bridge->start_serve_internal(old, nullptr, generation);
            });
            if (done) done(false, "spawn-failed", spawn_err);
            return;
        }
    }

    sync_tray_state();
    push_event("server_state", build_server_state_json());
    telemetry_cv_.notify_all();
    if (done) done(true, "", "");
}

void BackendBridge::stop_serve_internal() {
    {
        std::lock_guard lifecycle_lock(serve_lifecycle_mutex_);
        ++generation_;
        if (!serve_proc_.is_running()) return;
        serve_stop_requested_.store(true);
        logs_.append("system", "Stopping flm serve...");
        push_event("log", {{"source", "system"}, {"text", "Stopping flm serve..."}});
        serve_proc_.stop(4000);
        serve_proc_.wait();
    }
    {
        std::lock_guard lock(state_mutex_);
        serve_mode_ = "stopped";
        last_serve_error_.clear();
        last_ps_ = nullptr;
        last_devices_ = nullptr;
    }
    sync_tray_state();
    push_event("server_state", build_server_state_json());
}

void BackendBridge::start_pull_internal(const std::string& tag,
                                        bool force,
                                        bool modelscope, bool update,
                                        std::function<void(bool, std::string, std::string)> done) {
    const auto spec = CommandBuilder::build_pull(tag, force, modelscope, false, update);
    if (!spec.ok) {
        if (done) done(false, spec.error_code, spec.error_message);
        return;
    }

    std::string exe;
    std::string model_path;
    {
        std::lock_guard lock(state_mutex_);
        exe = env_.flm_exe_path;
        model_path = env_.model_path;
    }
    if (exe.empty()) {
        if (done) done(false, "not-installed", "flm.exe was not found.");
        return;
    }

    std::string err;
    {
        std::lock_guard pull_lock(pull_lifecycle_mutex_);
        if (shutting_down_.load()) {
            if (done) done(false, "shutting-down", "Application is shutting down.");
            return;
        }
        if (pull_proc_.is_running()) {
            if (done) done(false, "busy-pull", "Another download is already in progress.");
            return;
        }

        ProcessLaunchOptions opts;
        opts.executable = utf8_to_wide(exe);
        opts.args = spec.args;
        opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
        opts.env_overrides["FLM_PROGRESS_JSON"] = "1";
        if (!model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = model_path;

        {
            std::lock_guard lock(state_mutex_);
            pull_active_ = true;
            pull_tag_ = tag;
            pull_command_ = spec.display;
            pull_progress_ = PullProgress{};
            pull_progress_.event = "starting";
        }

        logs_.append("system", "$ " + spec.display);
        push_event("log", {{"source", "system"}, {"text", "$ " + spec.display}});
        push_event("pull_state", build_pull_state_json());

        auto self = shared_from_this();
        auto pull_error = std::make_shared<std::string>();
        const bool ok = pull_proc_.start(
            opts,
            [self, pull_error](const std::string& raw_line) {
                PullProgress prev;
                std::string current_tag;
                {
                    std::lock_guard lock(self->state_mutex_);
                    prev = self->pull_progress_;
                    current_tag = self->pull_tag_;
                }
                if (const auto parsed = ProgressParser::parse_line(raw_line, &prev)) {
                    {
                        std::lock_guard lock(self->state_mutex_);
                        self->pull_progress_ = *parsed;
                    }
                    self->push_event("pull_progress", {
                        {"tag", current_tag},
                        {"progress", parsed->to_json()},
                    });
                }
                if (!ProgressParser::is_structured_progress_line(raw_line)) {
                    const std::string clean = ProgressParser::strip_ansi(raw_line);
                    if (!clean.empty()) {
                        if (looks_like_error_line(clean)) {
                            std::lock_guard lock(self->state_mutex_);
                            if (pull_error->empty()) {
                                *pull_error = clean;
                            }
                        }
                        self->logs_.append("pull", clean);
                        self->push_event("log", {{"source", "pull"}, {"text", clean}});
                    }
                }
            },
            [self, tag, pull_error](int exit_code) {
                std::string err_reason;
                {
                    std::lock_guard lock(self->state_mutex_);
                    self->pull_active_ = false;
                    if (exit_code == 0) {
                        self->pull_progress_.event = "done";
                        self->pull_progress_.percent = 100.0;
                    } else {
                        err_reason = *pull_error;
                    }
                }
                const std::string msg = "flm pull " + tag + " finished (code " + std::to_string(exit_code) + ")";
                self->logs_.append("system", msg);
                self->push_event("log", {{"source", "system"}, {"text", msg}});
                self->push_event("pull_done", {
                    {"tag", tag},
                    {"ok", exit_code == 0},
                    {"exitCode", exit_code},
                    {"error", err_reason},
                });
                self->push_event("pull_state", self->build_pull_state_json());
                if (exit_code == 0) {
                    self->run_async([](std::shared_ptr<BackendBridge> s) {
                        const auto models = s->fetch_models_internal();
                        if (models.is_array()) {
                            s->push_event("models_updated", {{"models", models}});
                        }
                    });
                }
            },
            err);

        if (!ok) {
            {
                std::lock_guard lock(state_mutex_);
                pull_active_ = false;
            }
            push_event("pull_state", build_pull_state_json());
            if (done) done(false, "spawn-failed", err);
            return;
        }
    }

    if (done) done(true, "", "");
}

void BackendBridge::open_terminal_internal() {
    std::string dir;
    {
        std::lock_guard lock(state_mutex_);
        dir = env_.install_dir;
    }
    const std::wstring wdir = utf8_to_wide(dir);
    // Prefer Windows Terminal if available, fallback to PowerShell.
    wchar_t wt_path[MAX_PATH] = {};
    if (SearchPathW(nullptr, L"wt.exe", nullptr, MAX_PATH, wt_path, nullptr) > 0) {
        const std::wstring args = L"-d " + quote_win32_arg(wdir) + L" powershell.exe -NoExit";
        ShellExecuteW(nullptr, L"open", wt_path, args.c_str(), wdir.c_str(), SW_SHOWNORMAL);
    } else {
        ShellExecuteW(nullptr, L"open", L"powershell.exe", L"-NoExit", wdir.c_str(), SW_SHOWNORMAL);
    }
}

void BackendBridge::handle_tray_start_server() {
    run_async([](std::shared_ptr<BackendBridge> self) {
        ServerConfig cfg;
        {
            std::lock_guard lock(self->state_mutex_);
            cfg = self->settings_.server;
        }
        self->start_serve_internal(cfg, nullptr);
    });
}

void BackendBridge::handle_tray_stop_server() {
    run_async([](std::shared_ptr<BackendBridge> self) {
        self->stop_serve_internal();
    });
}

void BackendBridge::handle_tray_open_terminal() {
    open_terminal_internal();
}

void BackendBridge::handle_system_theme_changed(bool system_dark) {
    bool effective_dark = false;
    {
        std::lock_guard lock(state_mutex_);
        system_dark_ = system_dark;
        effective_dark = (settings_.theme == "dark") || (settings_.theme == "system" && system_dark_);
    }
    window_.invoke_on_ui([this, effective_dark]() {
        window_.apply_dark_mode(effective_dark);
    });
    push_event("system_theme", {{"systemDark", system_dark}, {"effectiveDark", effective_dark}});
}

void BackendBridge::handle_tray_hint_shown() {
    std::lock_guard lock(state_mutex_);
    if (!settings_.tray_hint_shown) {
        settings_.tray_hint_shown = true;
        if (!settings_.save(settings_path_)) {
            settings_.tray_hint_shown = false;
            push_event("operation_error", {{"message", "Could not save tray settings."}});
        }
    }
}

void BackendBridge::handle_web_message(const std::string& raw_json) {
    const auto msg = nlohmann::json::parse(raw_json, nullptr, /*allow_exceptions=*/false);
    if (!msg.is_object()) return;

    const nlohmann::json id = msg.value("id", nlohmann::json(nullptr));
    const std::string action = msg.value("action", std::string());
    const nlohmann::json payload = msg.contains("payload") && msg.at("payload").is_object()
        ? msg.at("payload")
        : nlohmann::json::object();

    if (action == "bootstrap") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            self->ensure_flm_version_queried();
            nlohmann::json resp;
            {
                std::lock_guard lock(self->state_mutex_);
                self->env_ = FlmLocator::inspect_environment(self->self_exe_);
                const bool eff_dark = (self->settings_.theme == "dark") ||
                                      (self->settings_.theme == "system" && self->system_dark_);
                resp = {
                    {"settings", self->settings_.to_json()},
                    {"effectiveLanguage", AppSettings::resolve_language(self->settings_.language)},
                    {"systemDark", self->system_dark_},
                    {"effectiveDark", eff_dark},
                    {"env", self->env_.to_json()},
                    {"version", self->flm_version_},
                    {"appVersion", FLM_GUI_VERSION_STR},
                    {"models", self->cached_models_},
                    {"lastValidate", self->last_validate_},
                };
            }
            resp["server"] = self->build_server_state_json();
            resp["pull"] = self->build_pull_state_json();

            nlohmann::json log_arr = nlohmann::json::array();
            for (const auto& entry : self->logs_.snapshot()) {
                log_arr.push_back({{"ts", entry.timestamp_ms}, {"source", entry.source}, {"text", entry.text}});
            }
            resp["logs"] = std::move(log_arr);
            self->reply_ok(id, resp);
        });
        return;
    }

    if (action == "refresh_models") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            const auto models = self->fetch_models_internal();
            if (models.is_array()) {
                self->reply_ok(id, {{"models", models}});
            } else {
                self->reply_err(id, "list-failed", "Failed to query model catalog from flm list --json.");
            }
        });
        return;
    }

    if (action == "validate_npu") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            std::string exe;
            {
                std::lock_guard lock(self->state_mutex_);
                exe = self->env_.flm_exe_path;
            }
            if (exe.empty()) {
                self->reply_err(id, "not-installed", "flm.exe was not found.");
                return;
            }
            ProcessLaunchOptions opts;
            opts.executable = utf8_to_wide(exe);
            opts.args = CommandBuilder::build_validate().args;
            opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
            const auto res = ProcessRunner::run_capture(opts, 45000);
            const auto parsed = parse_json_lenient(res.output);
            nlohmann::json data = {
                {"ok", res.started && res.exit_code == 0},
                {"exitCode", res.exit_code},
                {"parsed", parsed},
                {"raw", ProgressParser::strip_ansi(res.output)},
            };
            {
                std::lock_guard lock(self->state_mutex_);
                self->last_validate_ = data;
            }
            self->reply_ok(id, data);
        });
        return;
    }

    if (action == "start_pull") {
        const std::string tag = payload.value("tag", std::string());
        const bool force = payload.value("force", false);
        const bool modelscope = payload.value("modelscope", false);
        const bool update = payload.value("update", false);
        run_async([id, tag, force, modelscope, update](std::shared_ptr<BackendBridge> self) {
            self->start_pull_internal(tag, force, modelscope, update, [&](bool ok, std::string code, std::string err) {
                if (ok) self->reply_ok(id, self->build_pull_state_json());
                else self->reply_err(id, code, err);
            });
        });
        return;
    }

    if (action == "check_updates") {
        run_async([id](auto self) {
            ProcessLaunchOptions opts;
            {
                std::lock_guard lock(self->state_mutex_);
                opts.executable = utf8_to_wide(self->env_.flm_exe_path);
                if (!self->env_.model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = self->env_.model_path;
            }
            opts.args = {"list", "--json", "--check-updates"};
            opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
            const auto result = ProcessRunner::run_capture(opts, 120000);
            const auto data = parse_json_lenient(result.output);
            if (!result.started || result.exit_code || !data.is_object() || !data.contains("models"))
                self->reply_err(id, "check-updates", "Could not query installed hip-ep models.");
            else self->reply_ok(id, data);
        });
        return;
    }

    if (action == "preview_pull") {
        const std::string tag = payload.value("tag", std::string());
        const bool force = payload.value("force", false);
        const bool modelscope = payload.value("modelscope", false);
        run_async([id, tag, force, modelscope](std::shared_ptr<BackendBridge> self) {
            const auto spec = CommandBuilder::build_pull(tag, force, modelscope, true);
            if (!spec.ok) {
                self->reply_err(id, spec.error_code, spec.error_message);
                return;
            }
            std::string exe, model_path;
            {
                std::lock_guard lock(self->state_mutex_);
                exe = self->env_.flm_exe_path;
                model_path = self->env_.model_path;
            }
            if (exe.empty()) {
                self->reply_err(id, "not-installed", "flm.exe was not found.");
                return;
            }
            ProcessLaunchOptions opts;
            opts.executable = utf8_to_wide(exe);
            opts.args = spec.args;
            opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
            if (!model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = model_path;
            const auto res = ProcessRunner::run_capture(opts, 30000);
            self->reply_ok(id, {
                {"ok", res.started && res.exit_code == 0},
                {"command", spec.display},
                {"output", ProgressParser::strip_ansi(res.output)},
            });
        });
        return;
    }

    if (action == "cancel_pull") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            {
                std::lock_guard pull_lock(self->pull_lifecycle_mutex_);
                if (self->pull_proc_.is_running()) {
                    self->pull_proc_.stop(200);
                    self->pull_proc_.wait();
                }
            }
            {
                std::lock_guard lock(self->state_mutex_);
                self->pull_active_ = false;
            }
            self->push_event("pull_state", self->build_pull_state_json());
            self->reply_ok(id, {{"cancelled", true}});
        });
        return;
    }

    if (action == "check_model") {
        const std::string tag = payload.value("tag", std::string());
        const bool modelscope = payload.value("modelscope", false);
        run_async([id, tag, modelscope](std::shared_ptr<BackendBridge> self) {
            const auto spec = CommandBuilder::build_check(tag, modelscope);
            if (!spec.ok) {
                self->reply_err(id, spec.error_code, spec.error_message);
                return;
            }
            std::string exe, model_path;
            {
                std::lock_guard lock(self->state_mutex_);
                exe = self->env_.flm_exe_path;
                model_path = self->env_.model_path;
            }
            if (exe.empty()) {
                self->reply_err(id, "not-installed", "flm.exe was not found.");
                return;
            }
            ProcessLaunchOptions opts;
            opts.executable = utf8_to_wide(exe);
            opts.args = spec.args;
            opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
            if (!model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = model_path;
            const auto res = ProcessRunner::run_capture(opts, 120000);
            const std::string clean = ProgressParser::strip_ansi(res.output);
            self->logs_.append("system", "$ " + spec.display + "\n" + clean);
            self->push_event("log", {{"source", "system"}, {"text", "$ " + spec.display + "\n" + clean}});
            self->reply_ok(id, {{"ok", res.started && res.exit_code == 0}, {"output", clean}});
        });
        return;
    }

    if (action == "remove_model") {
        const std::string tag = payload.value("tag", std::string());
        run_async([id, tag](std::shared_ptr<BackendBridge> self) {
            const auto spec = CommandBuilder::build_remove(tag);
            if (!spec.ok) {
                self->reply_err(id, spec.error_code, spec.error_message);
                return;
            }
            std::string exe, model_path;
            {
                std::lock_guard lock(self->state_mutex_);
                exe = self->env_.flm_exe_path;
                model_path = self->env_.model_path;
            }
            if (exe.empty()) {
                self->reply_err(id, "not-installed", "flm.exe was not found.");
                return;
            }
            ProcessLaunchOptions opts;
            opts.executable = utf8_to_wide(exe);
            opts.args = spec.args;
            opts.env_overrides["FLM_DISABLE_UPDATE_CHECK"] = "1";
            if (!model_path.empty()) opts.env_overrides["FLM_MODEL_PATH"] = model_path;
            const auto res = ProcessRunner::run_capture(opts, 120000);
            const std::string clean = ProgressParser::strip_ansi(res.output);
            self->logs_.append("system", "$ " + spec.display + "\n" + clean);
            self->push_event("log", {{"source", "system"}, {"text", "$ " + spec.display + "\n" + clean}});
            const auto models = self->fetch_models_internal();
            if (models.is_array()) {
                self->push_event("models_updated", {{"models", models}});
            }
            self->reply_ok(id, {
                {"ok", res.started && res.exit_code == 0},
                {"output", clean},
                {"models", models},
            });
        });
        return;
    }

    if (action == "start_serve") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            AppSettings temp;
            {
                std::lock_guard lock(self->state_mutex_);
                temp = self->settings_;
            }
            nlohmann::json wrapper = temp.to_json();
            if (payload.contains("server") && payload.at("server").is_object()) {
                wrapper["server"] = payload.at("server");
            } else {
                wrapper["server"] = payload;
            }
            const AppSettings parsed = AppSettings::from_json(wrapper);
            self->start_serve_internal(parsed.server, [&](bool ok, std::string code, std::string err) {
                if (ok) {
                    nlohmann::json state_json = self->build_server_state_json();
                    {
                        std::lock_guard lock(self->state_mutex_);
                        state_json["savedServer"] = self->settings_.to_json().at("server");
                    }
                    self->reply_ok(id, state_json);
                } else {
                    self->reply_err(id, code, err);
                }
            });
        });
        return;
    }

    if (action == "stop_serve") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            self->stop_serve_internal();
            self->reply_ok(id, self->build_server_state_json());
        });
        return;
    }

    if (action == "preview_serve_cmd") {
        AppSettings temp;
        {
            std::lock_guard lock(state_mutex_);
            temp = settings_;
        }
        nlohmann::json wrapper = temp.to_json();
        wrapper["server"] = payload;
        const AppSettings parsed = AppSettings::from_json(wrapper);
        const auto spec = CommandBuilder::build_serve(parsed.server, temp.prefer_modelscope);
        if (spec.ok) {
            reply_ok(id, {{"command", spec.display}});
        } else {
            reply_err(id, spec.error_code, spec.error_message);
        }
        return;
    }

    if (action == "diagnose") {
        const auto path = payload.value("path", "");
        const bool get = path == "/v1/models" || path == "/v1/systemone/models" ||
                         path == "/v1/version" || path == "/api/ps" || path == "/v1/flm/devices";
        if (!get && path != "/v1/chat/completions" && path != "/v1/systemone" && path != "/v1/route" && path != "/tokenize" && path != "/detokenize" &&
            path != "/apply-template" && path != "/v1/responses" && path != "/v1/messages" &&
            path != "/v1/completions" && path != "/api/chat" && path != "/api/generate") {
            reply_err(id, "unsupported", "Unknown diagnostic route");
            return;
        }
        run_async([id, path, get, payload](auto self) {
            ServerConfig active;
            {
                std::lock_guard lock(self->state_mutex_);
                active = self->active_serve_cfg_;
            }
            auto body = payload.value("body", nlohmann::json::object());
            if (!body.is_object()) { self->reply_err(id, "invalid", "Expected a JSON object"); return; }
            if (path.starts_with("/api/") || path == "/v1/chat/completions" || path == "/v1/responses" || path == "/v1/completions" || path == "/v1/messages")
                body["stream"] = false;
            const auto response = get ? HttpClient::get(active.host, active.port, path, 5000)
                                      : HttpClient::post_json(active.host, active.port, path, body.dump(), 90000);
            if (!response.ok) self->reply_err(id, "diagnostic", extract_http_error_message(response));
            else self->reply_ok(id, {{"body", response.body}, {"elapsedMs",response.elapsed_ms}});
        });
        return;
    }

    if (action == "chat_send") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }

            auto token = std::make_shared<StreamCancelToken>();
            std::uint64_t req_seq = 0;
            {
                std::lock_guard lock(self->chat_mutex_);
                if (self->active_chat_cancel_) self->active_chat_cancel_->cancel();
                self->active_chat_cancel_ = token;
                req_seq = ++self->chat_seq_;
            }

            nlohmann::json req_body = {
                {"model", payload.value("model", std::string())},
                {"messages", payload.value("messages", nlohmann::json::array())},
                {"temperature", payload.value("temperature", 0.7)},
                {"max_tokens", payload.value("maxTokens", 2048)},
                {"stream", true},
                {"stream_options", {{"include_usage", true}}},
            };
            if (payload.contains("options") && payload["options"].is_object()) {
                const auto& options = payload["options"];
                for (const auto key : {"top_p", "top_k", "min_p", "reasoning_effort", "tools", "tool_choice", "response_format"})
                    if (options.contains(key)) req_body[key] = options[key];
            }
            nlohmann::json usage = nullptr;
            std::string actual_model, api_error;
            std::map<int, std::pair<std::string, std::string>> tool_calls;
            const auto started = std::chrono::steady_clock::now();
            double first_content_ms = 0;
            self->reply_ok(id, {{"streamId", req_seq}});

            int chunk_count = 0;
            int completion_tokens = 0;
            const auto result = HttpClient::stream_sse_post(
                host, port, "/v1/chat/completions", req_body.dump(), token,
                [&](const std::string& data_line) {
                    if (data_line == "[DONE]") return;
                    const auto j = nlohmann::json::parse(data_line, nullptr, false);
                    if (!j.is_object()) return;
                    if (j.contains("model") && j["model"].is_string()) actual_model = j["model"].get<std::string>();
                    if (j.contains("error") && !j["error"].is_null()) api_error = j["error"].dump();
                    if (j.contains("usage") && j.at("usage").is_object()) {
                        usage = j["usage"];
                        completion_tokens = j.at("usage").value("completion_tokens", completion_tokens);
                    }
                    if (!j.contains("choices") || !j.at("choices").is_array() || j.at("choices").empty()) return;
                    const auto& choice = j.at("choices").at(0);
                    if (!choice.is_object() || !choice.contains("delta") || !choice.at("delta").is_object()) return;
                    const auto& delta = choice.at("delta");
                    const std::string content = delta.contains("content") && delta.at("content").is_string()
                        ? delta.at("content").get<std::string>() : "";
                    const std::string reasoning = delta.contains("reasoning_content") && delta.at("reasoning_content").is_string()
                        ? delta.at("reasoning_content").get<std::string>() : "";
                    if (delta.contains("tool_calls") && delta["tool_calls"].is_array()) {
                        for (const auto& call : delta["tool_calls"]) {
                            if (!call.is_object() || !call.contains("function") || !call["function"].is_object()) continue;
                            const auto& fn = call["function"];
                            auto& [name, arguments] = tool_calls[call.value("index", 0)];
                            if (fn.contains("name") && fn["name"].is_string()) name += fn["name"].get<std::string>();
                            if (fn.contains("arguments") && fn["arguments"].is_string()) arguments += fn["arguments"].get<std::string>();
                        }
                    }
                    if (!content.empty() || !reasoning.empty()) {
                        if (!first_content_ms)
                            first_content_ms = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now()-started).count();
                        ++chunk_count;
                        self->push_event("chat_delta", {
                            {"streamId", req_seq},
                            {"content", content},
                            {"reasoning", reasoning},
                        });
                    }
                });

            auto calls = nlohmann::json::array();
            for (const auto& [index, fn] : tool_calls)
                calls.push_back({{"index", index}, {"name", fn.first}, {"arguments", fn.second}});
            const int approx_tokens = usage.is_object() ? completion_tokens : chunk_count;
            const double gen_sec = std::max(0.001, (result.total_ms - first_content_ms) / 1000.0);
            const double tps = approx_tokens > 0 ? (static_cast<double>(approx_tokens) / gen_sec) : 0.0;

            const std::string raw_chat_err = api_error.empty() ? result.error : api_error;
            self->push_event("chat_done", {
                {"streamId", req_seq},
                {"ok", result.ok && api_error.empty()},
                {"cancelled", result.cancelled},
                {"error", extract_error_message_from_text(raw_chat_err)},
                {"calls", calls}, {"usage", usage}, {"actualModel", actual_model},
                {"ttftMs", first_content_ms},
                {"totalMs", result.total_ms},
                {"tokens", approx_tokens},
                {"tps", tps},
            });
        });
        return;
    }

    if (action == "chat_stop") {
        {
            std::lock_guard lock(chat_mutex_);
            if (active_chat_cancel_) active_chat_cancel_->cancel();
        }
        reply_ok(id, {{"stopped", true}});
        return;
    }

    if (action == "pick_file") {
        const std::string title = payload.value("title", std::string("Select File"));
        const std::string kind = payload.value("kind", std::string("image"));
        const bool include_b64 = payload.value("includeBase64", true);
        const std::size_t max_b64_bytes = kind == "image" ? (20ULL * 1024 * 1024) : (25ULL * 1024 * 1024);
        auto self = shared_from_this();
        window_.invoke_on_ui([self, id, title, kind, include_b64, max_b64_bytes]() {
            const auto chosen = self->window_.show_file_picker(title, kind);
            if (!chosen || chosen->empty()) {
                self->reply_ok(id, {{"path", ""}});
                return;
            }
            const std::filesystem::path fpath(utf8_to_wide(*chosen));
            std::error_code ec;
            const auto fsize = std::filesystem::file_size(fpath, ec);
            if (ec) {
                self->reply_err(id, "io-failed", "Unable to inspect selected file.");
                return;
            }
            const std::string ext = lower_ascii(wide_to_utf8(fpath.extension().wstring()));
            const std::string mime = kind == "video" ? (ext == ".mp4" ? "video/mp4" :
                ext == ".webm" ? "video/webm" : ext == ".mov" ? "video/quicktime" : "") : guess_mime_from_ext(ext);
            if (kind == "video" && (mime.empty() || fsize == 0 || fsize > max_b64_bytes)) {
                self->reply_err(id, "video-size", "MP4, MOV or WebM, up to 25 MiB.");
                return;
            }
            const std::string fname = wide_to_utf8(fpath.filename().wstring());
            std::string b64;
            if (include_b64 && fsize > 0 && fsize <= max_b64_bytes) {
                std::string raw, err;
                if (!read_file_bytes_limited(fpath, max_b64_bytes, raw, err)) {
                    self->reply_err(id, "io-failed", err);
                    return;
                }
                b64 = HttpClient::base64_encode(raw);
            } else if (kind == "image" && fsize > max_b64_bytes) {
                self->reply_err(id, "file-too-large", "Image file exceeds 20 MB limit.");
                return;
            }
            self->reply_ok(id, {
                {"path", *chosen},
                {"name", fname},
                {"size", static_cast<std::uint64_t>(fsize)},
                {"ext", ext},
                {"mime", mime},
                {"base64", b64},
            });
        });
        return;
    }

    if (action == "asr_transcribe") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }

            std::string audio_bytes;
            std::string filename = payload.value("filename", std::string("recording.wav"));
            std::string mime = payload.value("mime", std::string("audio/wav"));
            const std::string file_path = payload.value("filePath", std::string());
            const std::string audio_b64 = payload.value("audioBase64", std::string());

            if (!file_path.empty()) {
                const std::filesystem::path fpath(utf8_to_wide(file_path));
                std::string err;
                if (!read_file_bytes_limited(fpath, 150ULL * 1024 * 1024, audio_bytes, err)) {
                    self->reply_err(id, "io-failed", err);
                    return;
                }
                filename = wide_to_utf8(fpath.filename().wstring());
                mime = guess_mime_from_ext(lower_ascii(wide_to_utf8(fpath.extension().wstring())));
            } else if (!audio_b64.empty()) {
                if (!HttpClient::base64_decode(audio_b64, audio_bytes) || audio_bytes.empty()) {
                    self->reply_err(id, "bad-audio", "Failed to decode audio recording data.");
                    return;
                }
            } else {
                self->reply_err(id, "no-audio", "Please select an audio file or record audio first.");
                return;
            }

            std::vector<MultipartField> fields;
            const std::string model = payload.value("model", std::string("whisper-v3:turbo"));
            if (audio_bytes.size() >= 46 && audio_bytes.compare(0,4,"RIFF")==0 &&
                audio_bytes.compare(8,4,"WAVE")==0 && audio_bytes.compare(12,4,"fmt ")==0 &&
                audio_bytes[20] == 1 && audio_bytes[21] == 0 && audio_bytes[34] == 16 &&
                audio_bytes.compare(36,4,"data")==0 &&
                audio_bytes.find_first_not_of('\0',44) == std::string::npos) {
                self->reply_ok(id, {{"silent",true},{"streaming",false},{"elapsedMs",0},{"data",{{"text",""}}}});
                return;
            }
            if (!model.empty()) fields.push_back({"model", model});
            const std::string response_format = payload.value("responseFormat", std::string("verbose_json"));
            fields.push_back({"response_format", response_format});
            const std::string language = payload.value("language", std::string());
            if (!language.empty()) fields.push_back({"language", language});
            const std::string prompt = payload.value("prompt", std::string());
            if (!prompt.empty()) fields.push_back({"prompt", prompt});
            const bool stream = payload.value("stream", false);
            if (stream) fields.push_back({"stream", "true"});

            std::vector<MultipartFile> files = {
                {"file", filename, mime, std::move(audio_bytes)}
            };

            if (stream) {
                auto token = std::make_shared<StreamCancelToken>();
                std::uint64_t req_seq = 0;
                {
                    std::lock_guard lock(self->asr_mutex_);
                    if (self->active_asr_cancel_) self->active_asr_cancel_->cancel();
                    self->active_asr_cancel_ = token;
                    req_seq = ++self->asr_seq_;
                }
                self->reply_ok(id, {{"streamId", req_seq}, {"streaming", true}});

                std::string final_text;
                std::string answer_model;
                std::string server_err;
                const auto res = HttpClient::stream_sse_multipart(
                    host, port, "/v1/audio/transcriptions", fields, files, token,
                    [&](const std::string& data_line) {
                        if (data_line == "[DONE]") return;
                        const auto j = nlohmann::json::parse(data_line, nullptr, false);
                        if (!j.is_object()) return;
                        if (j.contains("error") && j.at("error").is_object()) {
                            server_err = j.at("error").value("message", std::string("Transcription error"));
                            return;
                        }
                        const std::string ev_type = j.value("type", std::string());
                        if (ev_type == "transcript.text.delta") {
                            const std::string delta = j.value("delta", std::string());
                            if (!delta.empty()) {
                                final_text += delta;
                                nlohmann::json ev = {{"streamId", req_seq}, {"delta", delta}};
                                if (j.contains("start")) ev["start"] = j.at("start");
                                if (j.contains("end")) ev["end"] = j.at("end");
                                self->push_event("asr_delta", ev);
                            }
                        } else if (ev_type == "transcript.text.done") {
                            if (j.contains("text") && j.at("text").is_string()) {
                                final_text = j.at("text").get<std::string>();
                            }
                            if (j.contains("model") && j.at("model").is_string()) {
                                answer_model = j.at("model").get<std::string>();
                            }
                        }
                    });

                std::string err_msg = !server_err.empty() ? server_err : res.error;
                if (!err_msg.empty() && err_msg.front() == '{') {
                    const auto ej = nlohmann::json::parse(err_msg, nullptr, false);
                    if (ej.is_object() && ej.contains("error") && ej.at("error").is_object()) {
                        err_msg = ej.at("error").value("message", err_msg);
                    }
                }
                nlohmann::json done_ev = {
                    {"streamId", req_seq},
                    {"ok", res.ok && server_err.empty()},
                    {"cancelled", res.cancelled},
                    {"error", err_msg},
                    {"text", final_text},
                    {"model", answer_model},
                    {"ttftMs", res.ttft_ms},
                    {"totalMs", res.total_ms},
                };
                // Fallback when a non-streaming ASR backend (e.g. Whisper) ignores stream=true and returns JSON/text.
                if (res.ok && server_err.empty() && final_text.empty() && !res.non_sse_body.empty()) {
                    const auto parsed = nlohmann::json::parse(res.non_sse_body, nullptr, false);
                    if (parsed.is_object()) {
                        if (parsed.contains("error")) {
                            done_ev["ok"] = false;
                            HttpResponse fake;
                            fake.status_code = res.status_code;
                            fake.body = res.non_sse_body;
                            done_ev["error"] = extract_http_error_message(fake);
                        } else {
                            if (parsed.contains("text") && parsed.at("text").is_string()) {
                                done_ev["text"] = parsed.at("text");
                            }
                            if (parsed.contains("model") && parsed.at("model").is_string()) {
                                done_ev["model"] = parsed.at("model");
                            }
                            if (parsed.contains("language") && parsed.at("language").is_string()) {
                                done_ev["language"] = parsed.at("language");
                            }
                            if (parsed.contains("duration") && parsed.at("duration").is_number()) {
                                done_ev["duration"] = parsed.at("duration");
                            }
                            if (parsed.contains("segments") && parsed.at("segments").is_array()) {
                                done_ev["segments"] = parsed.at("segments");
                            }
                        }
                    } else {
                        done_ev["text"] = res.non_sse_body;
                    }
                }
                self->push_event("asr_done", done_ev);
                return;
            }

            const auto resp = HttpClient::post_multipart(host, port, "/v1/audio/transcriptions", fields, files, 300000);
            if (!resp.ok) {
                self->reply_err(id, "asr-failed", extract_http_error_message(resp));
                return;
            }
            const auto parsed = nlohmann::json::parse(resp.body, nullptr, false);
            if (parsed.is_object() && parsed.contains("error")) {
                self->reply_err(id, "asr-failed", extract_http_error_message(resp));
                return;
            }
            nlohmann::json out = {
                {"ok", true},
                {"elapsedMs", resp.elapsed_ms},
                {"format", response_format},
                {"raw", resp.body},
            };
            if (!parsed.is_discarded()) {
                out["data"] = parsed;
            }
            self->reply_ok(id, out);
        });
        return;
    }

    if (action == "asr_stop") {
        {
            std::lock_guard lock(asr_mutex_);
            if (active_asr_cancel_) active_asr_cancel_->cancel();
        }
        reply_ok(id, {{"stopped", true}});
        return;
    }

    if (action == "tts_synthesize") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }

            const std::string input = payload.value("input", std::string());
            if (input.empty()) {
                self->reply_err(id, "no-input", "Please enter text to synthesize.");
                return;
            }

            nlohmann::json body = {
                {"input", input},
            };
            const std::string model = payload.value("model", std::string());
            if (!model.empty()) body["model"] = model;
            const std::string voice = payload.value("voice", std::string());
            if (!voice.empty()) body["voice"] = voice;
            const std::string instructions = payload.value("instructions", std::string());
            if (!instructions.empty()) body["instructions"] = instructions;
            const std::string language = payload.value("language", std::string("auto"));
            if (!language.empty()) body["language"] = language;
            if (payload.contains("seed") && payload.at("seed").is_number_integer()) {
                const auto seed_val = payload.at("seed").get<long long>();
                if (seed_val >= 0) body["seed"] = static_cast<unsigned long long>(seed_val);
            }

            // Optional voice-cloning fields for qwen3-tts:1.7b-base
            const std::string ref_file_path = payload.value("refFilePath", std::string());
            const std::string ref_audio_b64 = payload.value("refAudioBase64", std::string());
            if (!ref_file_path.empty()) {
                std::string raw_ref;
                std::string err;
                if (!read_file_bytes_limited(std::filesystem::path(utf8_to_wide(ref_file_path)),
                                             32ULL * 1024 * 1024, raw_ref, err)) {
                    self->reply_err(id, "io-failed", err);
                    return;
                }
                body["ref_audio"] = HttpClient::base64_encode(raw_ref);
            } else if (!ref_audio_b64.empty()) {
                body["ref_audio"] = ref_audio_b64;
            }
            const std::string ref_text = payload.value("refText", std::string());
            if (!ref_text.empty()) body["ref_text"] = ref_text;
            if (payload.value("xVectorOnly", false)) body["x_vector_only"] = true;

            const bool stream = payload.value("stream", true);
            if (stream) {
                body["stream_format"] = "sse";
                body["response_format"] = "pcm";

                auto token = std::make_shared<StreamCancelToken>();
                std::uint64_t req_seq = 0;
                {
                    std::lock_guard lock(self->tts_mutex_);
                    if (self->active_tts_cancel_) self->active_tts_cancel_->cancel();
                    self->active_tts_cancel_ = token;
                    req_seq = ++self->tts_seq_;
                }
                self->reply_ok(id, {{"streamId", req_seq}, {"streaming", true}});

                std::string pcm_bytes;
                std::string server_err;
                nlohmann::json done_meta = nullptr;
                int chunk_count = 0;
                const auto res = HttpClient::stream_sse_post(
                    host, port, "/v1/audio/speech", body.dump(), token,
                    [&](const std::string& data_line) {
                        if (data_line == "[DONE]") return;
                        const auto j = nlohmann::json::parse(data_line, nullptr, false);
                        if (!j.is_object()) return;
                        if (j.contains("error") && !j.at("error").is_null()) {
                            server_err = extract_error_message_from_text(j.dump());
                            return;
                        }
                        const std::string ev_type = j.value("type", std::string());
                        if (ev_type == "speech.audio.delta") {
                            const std::string chunk_b64 = j.value("audio", std::string());
                            std::string chunk_pcm;
                            if (!chunk_b64.empty() && HttpClient::base64_decode(chunk_b64, chunk_pcm)) {
                                pcm_bytes.append(chunk_pcm);
                                ++chunk_count;
                                if (chunk_count == 1 || (chunk_count % 3) == 0) {
                                    self->push_event("tts_progress", {
                                        {"streamId", req_seq},
                                        {"frames", chunk_count},
                                        {"durationSec", static_cast<double>(pcm_bytes.size()) / 48000.0},
                                    });
                                }
                            }
                        } else if (ev_type == "speech.audio.done") {
                            done_meta = j;
                        }
                    });

                std::uint32_t sample_rate = 24000;
                if (done_meta.is_object() && done_meta.contains("sample_rate") && done_meta.at("sample_rate").is_number_integer()) {
                    const int sr = done_meta.at("sample_rate").get<int>();
                    if (sr >= 8000 && sr <= 96000) sample_rate = static_cast<std::uint32_t>(sr);
                }

                std::string wav_b64;
                std::size_t wav_size = 0;
                double duration_sec = 0.0;
                if (!pcm_bytes.empty()) {
                    const std::string wav = wrap_pcm16_wav(pcm_bytes, sample_rate);
                    wav_size = wav.size();
                    wav_b64 = HttpClient::base64_encode(wav);
                    duration_sec = static_cast<double>(pcm_bytes.size()) / static_cast<double>(sample_rate * 2u);
                }
                if (done_meta.is_object() && done_meta.contains("duration") && done_meta.at("duration").is_number()) {
                    duration_sec = done_meta.at("duration").get<double>();
                }

                const std::string raw_err = !server_err.empty()
                    ? server_err
                    : (!res.non_sse_body.empty() ? res.non_sse_body : res.error);
                nlohmann::json ev = {
                    {"streamId", req_seq},
                    {"ok", res.ok && server_err.empty() && !wav_b64.empty()},
                    {"cancelled", res.cancelled},
                    {"error", extract_error_message_from_text(raw_err)},
                    {"audioBase64", wav_b64},
                    {"mime", "audio/wav"},
                    {"size", static_cast<std::uint64_t>(wav_size)},
                    {"duration", duration_sec},
                    {"frames", done_meta.is_object() ? done_meta.value("frames", chunk_count) : chunk_count},
                    {"sampleRate", sample_rate},
                    {"ttftMs", res.ttft_ms},
                    {"totalMs", res.total_ms},
                };
                if (done_meta.is_object()) {
                    for (const char* k : {"model", "voice", "language", "seed", "ended", "capped", "usage"}) {
                        if (done_meta.contains(k)) ev[k] = done_meta.at(k);
                    }
                }
                self->push_event("tts_done", ev);
                return;
            }

            body["stream_format"] = "audio";
            body["response_format"] = "wav";
            const auto resp = HttpClient::post_json(host, port, "/v1/audio/speech", body.dump(), 300000);
            if (!resp.ok) {
                self->reply_err(id, "tts-failed", extract_http_error_message(resp));
                return;
            }
            const double dur = resp.body.size() > 44 ? static_cast<double>(resp.body.size() - 44) / 48000.0 : 0.0;
            self->reply_ok(id, {
                {"ok", true},
                {"streaming", false},
                {"elapsedMs", resp.elapsed_ms},
                {"audioBase64", HttpClient::base64_encode(resp.body)},
                {"mime", "audio/wav"},
                {"size", static_cast<std::uint64_t>(resp.body.size())},
                {"duration", dur},
                {"sampleRate", 24000},
                {"model", model},
                {"voice", voice},
                {"language", language},
            });
        });
        return;
    }

    if (action == "tts_stop") {
        {
            std::lock_guard lock(tts_mutex_);
            if (active_tts_cancel_) active_tts_cancel_->cancel();
        }
        reply_ok(id, {{"stopped", true}});
        return;
    }

    if (action == "save_wav") {
        const std::string title = payload.value("title", std::string("Save WAV Audio"));
        const std::string default_name = payload.value("defaultName", std::string("speech.wav"));
        const std::string audio_b64 = payload.value("audioBase64", std::string());
        std::string wav_bytes;
        if (audio_b64.empty() || !HttpClient::base64_decode(audio_b64, wav_bytes) || wav_bytes.empty()) {
            reply_err(id, "bad-audio", "No synthesized WAV audio available to save.");
            return;
        }
        auto self = shared_from_this();
        window_.invoke_on_ui([self, id, title, default_name, bytes = std::move(wav_bytes)]() {
            const auto dest = self->window_.show_save_audio_dialog(title, default_name);
            if (!dest) {
                self->reply_ok(id, {{"saved", false}});
                return;
            }
            std::ofstream out(utf8_to_wide(*dest), std::ios::binary | std::ios::trunc);
            if (!out.is_open()) {
                self->reply_err(id, "io-failed", "Failed to write WAV file.");
                return;
            }
            out.write(bytes.data(), static_cast<std::streamsize>(bytes.size()));
            if (!out.good()) {
                self->reply_err(id, "io-failed", "Failed while writing WAV file.");
                return;
            }
            self->reply_ok(id, {{"saved", true}, {"path", *dest}});
        });
        return;
    }

    if (action == "run_embeddings") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }
            nlohmann::json body = {
                {"model", payload.value("model", std::string())},
                {"input", payload.contains("input") ? payload.at("input") : nlohmann::json::array()},
            };
            if (payload.contains("dimensions") && payload["dimensions"].is_number_integer() && payload["dimensions"].get<int>() > 0)
                body["dimensions"] = payload["dimensions"];
            body["encoding_format"] = payload.value("encoding", "float");
            const auto resp = HttpClient::post_json(host, port, "/v1/embeddings", body.dump(), 180000);
            if (!resp.ok) {
                self->reply_err(id, "embed-failed", extract_http_error_message(resp));
                return;
            }
            const auto parsed = nlohmann::json::parse(resp.body, nullptr, false);
            if (!parsed.is_object() || parsed.contains("error")) {
                self->reply_err(id, "embed-failed", extract_http_error_message(resp));
                return;
            }
            self->reply_ok(id, {
                {"ok", true},
                {"elapsedMs", resp.elapsed_ms},
                {"data", parsed},
            });
        });
        return;
    }

    if (action == "run_rerank") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }
            nlohmann::json body = {
                {"query", payload.value("query", std::string())},
                {"documents", payload.contains("documents") ? payload.at("documents") : nlohmann::json::array()},
                {"return_documents", true},
            };
            const std::string model = payload.value("model", std::string());
            if (!model.empty()) body["model"] = model;
            const std::string instruction = payload.value("instruction", std::string());
            if (!instruction.empty()) body["instruction"] = instruction;
            if (payload.contains("topN") && payload.at("topN").is_number_integer() && payload.at("topN").get<int>() > 0) {
                body["top_n"] = payload.at("topN").get<int>();
            }
            const auto resp = HttpClient::post_json(host, port, "/v1/rerank", body.dump(), 180000);
            if (!resp.ok) {
                self->reply_err(id, "rerank-failed", extract_http_error_message(resp));
                return;
            }
            const auto parsed = nlohmann::json::parse(resp.body, nullptr, false);
            if (!parsed.is_object() || parsed.contains("error")) {
                self->reply_err(id, "rerank-failed", extract_http_error_message(resp));
                return;
            }
            self->reply_ok(id, {
                {"ok", true},
                {"elapsedMs", resp.elapsed_ms},
                {"data", parsed},
            });
        });
        return;
    }

    if (action == "get_systemone_models") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }
            const auto resp = HttpClient::get(host, port, "/v1/systemone/models", 3000);
            if (!resp.ok) {
                self->reply_ok(id, {{"ok", false}, {"models", nlohmann::json::array()}});
                return;
            }
            const auto parsed = nlohmann::json::parse(resp.body, nullptr, false);
            const auto arr = (parsed.is_object() && parsed.contains("data") && parsed.at("data").is_array())
                ? parsed.at("data") : nlohmann::json::array();
            self->reply_ok(id, {{"ok", true}, {"models", arr}});
        });
        return;
    }

    if (action == "run_systemone") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string host;
            int port = 52625;
            {
                std::lock_guard lock(self->state_mutex_);
                host = self->active_serve_cfg_.host;
                port = self->active_serve_cfg_.port;
            }
            const nlohmann::json body = payload.contains("body") ? payload.at("body") : payload;
            const auto resp = HttpClient::post_json(host, port, "/v1/systemone", body.dump(), 180000);
            if (!resp.ok) {
                self->reply_err(id, "decision-failed", extract_http_error_message(resp));
                return;
            }
            const auto parsed = nlohmann::json::parse(resp.body, nullptr, false);
            if (!parsed.is_object()) {
                self->reply_err(id, "decision-failed", "Unexpected non-JSON response from /v1/systemone.");
                return;
            }
            self->reply_ok(id, {
                {"ok", true},
                {"elapsedMs", resp.elapsed_ms},
                {"data", parsed},
            });
        });
        return;
    }

    if (action == "save_settings") {
        AppSettings next;
        bool eff_dark = false;
        std::string eff_lang;
        {
            std::lock_guard lock(state_mutex_);
            nlohmann::json merged = settings_.to_json();
            for (const auto& [k, v] : payload.items()) {
                merged[k] = v;
            }
            next = AppSettings::from_json(merged);
            if (!next.save(settings_path_)) {
                reply_err(id, "settings-write", "Could not save settings.");
                return;
            }
            settings_ = next;
            eff_dark = (settings_.theme == "dark") || (settings_.theme == "system" && system_dark_);
            eff_lang = AppSettings::resolve_language(settings_.language);
        }
        window_.invoke_on_ui([this, eff_dark, close_to_tray = next.close_to_tray]() {
            window_.apply_dark_mode(eff_dark);
            window_.set_close_to_tray(close_to_tray);
        });
        sync_tray_state();
        reply_ok(id, {
            {"settings", next.to_json()},
            {"effectiveDark", eff_dark},
            {"effectiveLanguage", eff_lang},
        });
        return;
    }

    if (action == "update_env") {
        run_async([id, payload](std::shared_ptr<BackendBridge> self) {
            std::string err;
            if (payload.contains("modelPath") && payload.at("modelPath").is_string()) {
                if (!FlmLocator::set_user_model_path(payload.at("modelPath").get<std::string>(), err)) {
                    self->reply_err(id, "env-failed", err);
                    return;
                }
            }
            if (payload.contains("defaultPort") && payload.at("defaultPort").is_number_integer()) {
                if (!FlmLocator::set_user_default_port(payload.at("defaultPort").get<int>(), err)) {
                    self->reply_err(id, "env-failed", err);
                    return;
                }
            }
            if (payload.contains("autoStart") && payload.at("autoStart").is_boolean()) {
                if (!FlmLocator::set_auto_start_enabled(self->self_exe_, payload.at("autoStart").get<bool>(), err)) {
                    self->reply_err(id, "startup-failed", err);
                    return;
                }
            }
            FlmEnvironment refreshed;
            nlohmann::json updated_settings;
            {
                std::lock_guard lock(self->state_mutex_);
                const int old_default_port = self->env_.default_port;
                self->env_ = FlmLocator::inspect_environment(self->self_exe_);
                if (payload.contains("defaultPort") && payload.at("defaultPort").is_number_integer() &&
                    !self->serve_proc_.is_running() && self->settings_.server.port == old_default_port) {
                    auto next = self->settings_;
                    next.server.port = self->env_.default_port;
                    if (!next.save(self->settings_path_)) {
                        self->reply_err(id, "settings-write", "Environment updated, but could not persist the server port.");
                        return;
                    }
                    self->settings_ = next;
                    self->active_serve_cfg_.port = self->env_.default_port;
                }
                refreshed = self->env_;
                updated_settings = self->settings_.to_json();
            }
            const auto models = self->fetch_models_internal();
            if (models.is_array()) {
                self->push_event("models_updated", {{"models", models}});
            }
            self->reply_ok(id, {{"env", refreshed.to_json()}, {"models", models}, {"settings", updated_settings}});
        });
        return;
    }

    if (action == "add_to_path") {
        run_async([id](std::shared_ptr<BackendBridge> self) {
            std::string install_dir;
            {
                std::lock_guard lock(self->state_mutex_);
                install_dir = self->env_.install_dir;
            }
            std::string err;
            if (!FlmLocator::ensure_dir_in_user_path(utf8_to_wide(install_dir), err)) {
                self->reply_err(id, "path-failed", err);
                return;
            }
            FlmEnvironment refreshed;
            {
                std::lock_guard lock(self->state_mutex_);
                self->env_ = FlmLocator::inspect_environment(self->self_exe_);
                refreshed = self->env_;
            }
            self->reply_ok(id, {{"env", refreshed.to_json()}});
        });
        return;
    }

    if (action == "pick_folder") {
        const std::string title = payload.value("title", std::string("Select Folder"));
        const std::string initial = payload.value("initialDir", std::string());
        auto self = shared_from_this();
        window_.invoke_on_ui([self, id, title, initial]() {
            const auto chosen = self->window_.show_folder_picker(title, initial);
            self->reply_ok(id, {{"path", chosen.value_or("")}});
        });
        return;
    }

    if (action == "export_logs") {
        const std::string title = payload.value("title", std::string("Export Logs"));
        auto self = shared_from_this();
        window_.invoke_on_ui([self, id, title]() {
            const auto dest = self->window_.show_save_log_dialog(title, "fastflowlm.log");
            if (!dest) {
                self->reply_ok(id, {{"saved", false}});
                return;
            }
            std::ofstream out(utf8_to_wide(*dest), std::ios::binary | std::ios::trunc);
            if (!out.is_open()) {
                self->reply_err(id, "io-failed", "Failed to write log file.");
                return;
            }
            const std::string text = self->logs_.export_text();
            out.write(text.data(), static_cast<std::streamsize>(text.size()));
            self->reply_ok(id, {{"saved", true}, {"path", *dest}});
        });
        return;
    }

    if (action == "clear_logs") {
        logs_.clear();
        reply_ok(id, {{"cleared", true}});
        return;
    }

    if (action == "open_folder") {
        const std::string path = payload.value("path", std::string());
        if (!path.empty()) {
            const std::wstring wpath = utf8_to_wide(path);
            std::error_code ec;
            std::filesystem::create_directories(std::filesystem::path(wpath), ec);
            ShellExecuteW(nullptr, L"open", wpath.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
        }
        reply_ok(id, {{"ok", true}});
        return;
    }

    if (action == "open_terminal") {
        open_terminal_internal();
        reply_ok(id, {{"ok", true}});
        return;
    }

    if (action == "open_external_url") {
        const std::string url = payload.value("url", std::string());
        if (url.rfind("https://", 0) == 0 || url.rfind("http://", 0) == 0) {
            ShellExecuteW(nullptr, L"open", utf8_to_wide(url).c_str(), nullptr, nullptr, SW_SHOWNORMAL);
        }
        reply_ok(id, {{"ok", true}});
        return;
    }

    if (action == "quit_app") {
        reply_ok(id, {{"ok", true}});
        window_.request_quit();
        return;
    }

    reply_err(id, "unknown-action", "Unknown action: " + action);
}

} // namespace flm_gui
