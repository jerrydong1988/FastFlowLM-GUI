#include "backend_bridge.hpp"
#include "../core/utf8_win.hpp"

#include <algorithm>
#include <cctype>
#include <chrono>
#include <fstream>
#include <future>
#include <shellapi.h>

namespace flm_gui {

namespace {

bool looks_like_error_line(const std::string& line) {
    std::string low = line;
    std::transform(low.begin(), low.end(), low.begin(), [](unsigned char c) {
        return static_cast<char>(std::tolower(c));
    });
    return low.find("[error]") != std::string::npos ||
           low.find("error:") != std::string::npos ||
           low.find("failed to ") != std::string::npos ||
           low.find("is not ") != std::string::npos ||
           low.find("cannot ") != std::string::npos ||
           low.find("port ") != std::string::npos && low.find("use") != std::string::npos;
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
}

void BackendBridge::run_async(std::function<void(std::shared_ptr<BackendBridge>)> task) {
    if (shutting_down_.load()) return;
    auto self = shared_from_this();
    std::thread([self = std::move(self), task = std::move(task)]() {
        if (!self->shutting_down_.load()) {
            task(self);
        }
    }).detach();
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
        {"modelTag", active_serve_cfg_.use_local_dir ? active_serve_cfg_.model_dir : active_serve_cfg_.model_tag},
        {"asrTag", active_serve_cfg_.asr_tag},
        {"embedTag", active_serve_cfg_.embed_tag},
        {"decisionTag", active_serve_cfg_.decision_tag},
        {"powerMode", active_serve_cfg_.power_mode},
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
        if (active_serve_cfg_.use_local_dir) {
            st.model_tag = active_serve_cfg_.family;
        } else if (!active_serve_cfg_.model_tag.empty()) {
            st.model_tag = active_serve_cfg_.model_tag;
        } else if (const auto loaded = first_loaded_model_from_ps(last_ps_); !loaded.empty()) {
            st.model_tag = loaded;
        } else if (!active_serve_cfg_.asr_tag.empty()) {
            st.model_tag = "ASR: " + active_serve_cfg_.asr_tag;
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
            const std::string prev_loaded = first_loaded_model_from_ps(last_ps_);
            const std::string next_loaded = first_loaded_model_from_ps(ps_json);
            loaded_changed = (prev_loaded != next_loaded);
            serve_mode_ = next_mode;
            if (next_mode == "running") {
                last_serve_error_.clear();
            } else if (next_mode == "external") {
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
                                         std::function<void(bool, std::string, std::string)> done) {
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

        // Stop any existing managed server before launching a new one.
        if (serve_proc_.is_running()) {
            serve_stop_requested_.store(true);
            serve_proc_.stop(4000);
            serve_proc_.wait();
        }
        serve_stop_requested_.store(false);

        // Check if an external server is already listening on the same port.
        const auto existing = HttpClient::get(cfg.host, cfg.port, "/health", 600);
        if (existing.ok) {
            if (done) done(false, "port-in-use", "A FastFlowLM server is already responding on port " + std::to_string(cfg.port) + ".");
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
            settings_.server = cfg;
            settings_.save(settings_path_);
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
        const bool ok = serve_proc_.start(
            opts,
            [self](const std::string& raw_line) {
                const std::string clean = ProgressParser::strip_ansi(raw_line);
                if (clean.empty()) return;
                if (looks_like_error_line(clean)) {
                    std::lock_guard lock(self->state_mutex_);
                    self->last_serve_error_ = clean;
                }
                self->logs_.append("serve", clean);
                self->push_event("log", {{"source", "serve"}, {"text", clean}});
            },
            [self](int exit_code) {
                const bool intentional = self->serve_stop_requested_.load() || self->shutting_down_.load();
                std::string err_summary;
                {
                    std::lock_guard lock(self->state_mutex_);
                    self->serve_mode_ = "stopped";
                    self->last_ps_ = nullptr;
                    self->last_devices_ = nullptr;
                    if (!intentional && exit_code != 0) {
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
                if (!intentional && exit_code != 0) {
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
                                        bool modelscope,
                                        std::function<void(bool, std::string, std::string)> done) {
    const auto spec = CommandBuilder::build_pull(tag, force, modelscope, false);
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
        const bool ok = pull_proc_.start(
            opts,
            [self](const std::string& raw_line) {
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
                        self->logs_.append("pull", clean);
                        self->push_event("log", {{"source", "pull"}, {"text", clean}});
                    }
                }
            },
            [self, tag](int exit_code) {
                {
                    std::lock_guard lock(self->state_mutex_);
                    self->pull_active_ = false;
                    if (exit_code == 0) {
                        self->pull_progress_.event = "done";
                        self->pull_progress_.percent = 100.0;
                    }
                }
                const std::string msg = "flm pull " + tag + " finished (code " + std::to_string(exit_code) + ")";
                self->logs_.append("system", msg);
                self->push_event("log", {{"source", "system"}, {"text", msg}});
                self->push_event("pull_done", {{"tag", tag}, {"ok", exit_code == 0}, {"exitCode", exit_code}});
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
        settings_.save(settings_path_);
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
        run_async([id, tag, force, modelscope](std::shared_ptr<BackendBridge> self) {
            self->start_pull_internal(tag, force, modelscope, [&](bool ok, std::string code, std::string err) {
                if (ok) self->reply_ok(id, self->build_pull_state_json());
                else self->reply_err(id, code, err);
            });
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
            };

            self->reply_ok(id, {{"streamId", req_seq}});

            int chunk_count = 0;
            int completion_tokens = 0;
            const auto result = HttpClient::stream_sse_post(
                host, port, "/v1/chat/completions", req_body.dump(), token,
                [&](const std::string& data_line) {
                    if (data_line == "[DONE]") return;
                    const auto j = nlohmann::json::parse(data_line, nullptr, false);
                    if (!j.is_object()) return;
                    if (j.contains("usage") && j.at("usage").is_object()) {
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
                    if (!content.empty() || !reasoning.empty()) {
                        ++chunk_count;
                        self->push_event("chat_delta", {
                            {"streamId", req_seq},
                            {"content", content},
                            {"reasoning", reasoning},
                        });
                    }
                });

            const int approx_tokens = completion_tokens > 0 ? completion_tokens : chunk_count;
            const double gen_sec = std::max(0.001, (result.total_ms - result.ttft_ms) / 1000.0);
            const double tps = approx_tokens > 0 ? (static_cast<double>(approx_tokens) / gen_sec) : 0.0;

            self->push_event("chat_done", {
                {"streamId", req_seq},
                {"ok", result.ok},
                {"cancelled", result.cancelled},
                {"error", result.error},
                {"ttftMs", result.ttft_ms},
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
            settings_ = next;
            settings_.save(settings_path_);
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
                    self->settings_.server.port = self->env_.default_port;
                    self->active_serve_cfg_.port = self->env_.default_port;
                    self->settings_.save(self->settings_path_);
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
