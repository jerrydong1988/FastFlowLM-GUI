#pragma once

#include "../core/app_settings.hpp"
#include "../core/command_builder.hpp"
#include "../core/flm_locator.hpp"
#include "../core/http_client.hpp"
#include "../core/process_runner.hpp"
#include "../core/progress_parser.hpp"
#include "main_window.hpp"

#include <atomic>
#include <condition_variable>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <future>
#include <optional>
#include <vector>
#include <nlohmann/json.hpp>

namespace flm_gui {

class BackendBridge : public std::enable_shared_from_this<BackendBridge> {
public:
    BackendBridge(MainWindow& window, AppSettings settings, std::filesystem::path settings_path);
    ~BackendBridge();

    void start_background();
    void shutdown();

    void handle_web_message(const std::string& raw_json);
    void handle_tray_start_server();
    void handle_tray_stop_server();
    void handle_tray_open_terminal();
    void handle_system_theme_changed(bool system_dark);
    void handle_tray_hint_shown();

    bool effective_dark_mode() const;
    std::string effective_language() const;

private:
    void push_event(const std::string& event_name, const nlohmann::json& data);
    void reply_ok(const nlohmann::json& id, const nlohmann::json& data);
    void reply_err(const nlohmann::json& id, const std::string& code, const std::string& message);

    nlohmann::json build_server_state_json();
    nlohmann::json build_pull_state_json();
    void sync_tray_state();

    void telemetry_loop();
    void run_async(std::function<void(std::shared_ptr<BackendBridge>)> task);
    void ensure_flm_version_queried();
    nlohmann::json fetch_models_internal();
    void start_serve_internal(const ServerConfig& cfg, std::function<void(bool, std::string, std::string)> done,
                              uint64_t restore_generation = 0);
    void stop_serve_internal();
    void start_pull_internal(const std::string& tag, bool force, bool modelscope, bool update,
                             std::function<void(bool, std::string, std::string)> done);
    void open_terminal_internal();
    static nlohmann::json parse_json_lenient(const std::string& raw);

    MainWindow& window_;
    std::filesystem::path settings_path_;
    std::filesystem::path self_exe_;

    mutable std::mutex state_mutex_;
    AppSettings settings_;
    FlmEnvironment env_;
    std::string flm_version_;
    nlohmann::json cached_models_ = nlohmann::json::array();
    nlohmann::json last_validate_ = nullptr;
    bool system_dark_ = false;

    // Server runtime state
    std::mutex serve_lifecycle_mutex_;
    ManagedProcess serve_proc_;
    std::atomic<bool> serve_stop_requested_{false};
    std::string serve_mode_ = "stopped"; // "stopped", "starting", "running", "external"
    std::string serve_command_;
    std::string last_serve_error_;
    ServerConfig active_serve_cfg_;
    std::optional<ServerConfig> rollback_;
    bool restoring_ = false;
    std::atomic<uint64_t> generation_{0};
    std::mutex tasks_mutex_;
    std::vector<std::future<void>> tasks_;
    nlohmann::json last_ps_ = nullptr;
    nlohmann::json last_devices_ = nullptr;

    // Pull runtime state
    std::mutex pull_lifecycle_mutex_;
    ManagedProcess pull_proc_;
    std::string pull_tag_;
    std::string pull_command_;
    PullProgress pull_progress_;
    bool pull_active_ = false;

    // Chat & ASR streaming cancellation
    std::mutex chat_mutex_;
    std::shared_ptr<StreamCancelToken> active_chat_cancel_;
    std::uint64_t chat_seq_ = 0;

    std::mutex asr_mutex_;
    std::shared_ptr<StreamCancelToken> active_asr_cancel_;
    std::uint64_t asr_seq_ = 0;

    std::mutex tts_mutex_;
    std::shared_ptr<StreamCancelToken> active_tts_cancel_;
    std::uint64_t tts_seq_ = 0;

    LogRingBuffer logs_{5000};

    std::atomic<bool> shutting_down_{false};
    std::mutex telemetry_cv_mutex_;
    std::condition_variable telemetry_cv_;
    std::thread telemetry_thread_;
};

} // namespace flm_gui
