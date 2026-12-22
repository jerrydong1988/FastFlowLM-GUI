#pragma once

#include <filesystem>
#include <string>
#include <nlohmann/json.hpp>

namespace flm_gui {

struct ServerConfig {
    nlohmann::json advanced = nlohmann::json::object();
    std::string model_tag;
    bool use_local_dir = false;
    std::string model_dir;
    std::string family;
    std::string xclbin_folder;
    std::string host = "127.0.0.1";
    int port = 52625;
    std::string power_mode = "performance";
    int ctx_len = 0; // 0 = model default
    int max_loaded_models = 1;
    bool cors = true;
    std::string cors_origins;
    bool preemption = false;
    std::string asr_tag;
    std::string tts_tag;
    std::string embed_tag;
    std::string decision_tag;
    int prefix_slots = -1;
    int prefix_cache_mb = -1;
    int socket_connections = 0; // 0 = flm default
    int npu_queue_len = 0;      // 0 = flm default
};

struct ChatConfig {
    std::string system_prompt;
    double temperature = 0.7;
    int max_tokens = 2048;
};

struct AppSettings {
    std::string language = "auto"; // "auto", "zh", "en"
    std::string theme = "system";  // "system", "light", "dark"
    bool close_to_tray = true;
    bool auto_start_server = false;
    bool prefer_modelscope = false;
    bool tray_hint_shown = false;
    ServerConfig server;
    ChatConfig chat;

    static std::filesystem::path default_path();
    static std::string detect_system_language();
    static std::string resolve_language(const std::string& configured);
    static AppSettings load(const std::filesystem::path& path);
    bool save(const std::filesystem::path& path) const;

    nlohmann::json to_json() const;
    static AppSettings from_json(const nlohmann::json& j);
};

} // namespace flm_gui
