#include "app_settings.hpp"
#include "utf8_win.hpp"

#include <algorithm>
#include <fstream>
#include <shlobj.h>

namespace flm_gui {

namespace {

template <typename T>
T read_or(const nlohmann::json& obj, const char* key, T fallback) {
    if (!obj.is_object() || !obj.contains(key)) return fallback;
    try {
        return obj.at(key).get<T>();
    } catch (...) {
        return fallback;
    }
}

} // namespace

std::filesystem::path AppSettings::default_path() {
    PWSTR local_app_data = nullptr;
    std::filesystem::path base;
    if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &local_app_data)) && local_app_data) {
        base = std::filesystem::path(local_app_data);
        CoTaskMemFree(local_app_data);
    } else {
        base = std::filesystem::temp_directory_path();
    }
    return base / L"FastFlowLM" / L"settings.json";
}

std::string AppSettings::detect_system_language() {
    const LANGID lang = GetUserDefaultUILanguage();
    return (PRIMARYLANGID(lang) == LANG_CHINESE) ? "zh" : "en";
}

std::string AppSettings::resolve_language(const std::string& configured) {
    if (configured == "zh" || configured == "en") return configured;
    return detect_system_language();
}

nlohmann::json AppSettings::to_json() const {
    return nlohmann::json{
        {"language", language},
        {"theme", theme},
        {"closeToTray", close_to_tray},
        {"autoStartServer", auto_start_server},
        {"preferModelscope", prefer_modelscope},
        {"trayHintShown", tray_hint_shown},
        {"server", {
            {"advanced", server.advanced},
            {"modelTag", server.model_tag},
            {"useLocalDir", server.use_local_dir},
            {"modelDir", server.model_dir},
            {"family", server.family},
            {"xclbinFolder", server.xclbin_folder},
            {"host", server.host},
            {"port", server.port},
            {"powerMode", server.power_mode},
            {"ctxLen", server.ctx_len},
            {"maxLoadedModels", server.max_loaded_models},
            {"cors", server.cors},
            {"corsOrigins", server.cors_origins},
            {"preemption", server.preemption},
            {"asrTag", server.asr_tag},
            {"ttsTag", server.tts_tag},
            {"embedTag", server.embed_tag},
            {"decisionTag", server.decision_tag},
            {"prefixSlots", server.prefix_slots},
            {"prefixCacheMb", server.prefix_cache_mb},
            {"socketConnections", server.socket_connections},
            {"npuQueueLen", server.npu_queue_len},
        }},
        {"chat", {
            {"systemPrompt", chat.system_prompt},
            {"temperature", chat.temperature},
            {"maxTokens", chat.max_tokens},
        }},
    };
}

AppSettings AppSettings::from_json(const nlohmann::json& j) {
    AppSettings s;
    if (!j.is_object()) return s;

    const std::string lang = read_or<std::string>(j, "language", "auto");
    if (lang == "auto" || lang == "zh" || lang == "en") {
        s.language = lang;
    }
    const std::string theme = read_or<std::string>(j, "theme", "system");
    if (theme == "system" || theme == "light" || theme == "dark") {
        s.theme = theme;
    }
    s.close_to_tray = read_or<bool>(j, "closeToTray", true);
    s.auto_start_server = read_or<bool>(j, "autoStartServer", false);
    s.prefer_modelscope = read_or<bool>(j, "preferModelscope", false);
    s.tray_hint_shown = read_or<bool>(j, "trayHintShown", false);

    if (j.contains("server") && j.at("server").is_object()) {
        const auto& srv = j.at("server");
        if (srv.contains("advanced") && srv.at("advanced").is_object())
            s.server.advanced = srv.at("advanced");
        s.server.model_tag = read_or<std::string>(srv, "modelTag", "");
        s.server.use_local_dir = read_or<bool>(srv, "useLocalDir", false);
        s.server.model_dir = read_or<std::string>(srv, "modelDir", "");
        s.server.family = read_or<std::string>(srv, "family", "");
        s.server.xclbin_folder = read_or<std::string>(srv, "xclbinFolder", "");
        s.server.host = read_or<std::string>(srv, "host", "127.0.0.1");
        s.server.port = std::clamp(read_or<int>(srv, "port", 52625), 1, 65535);
        s.server.power_mode = read_or<std::string>(srv, "powerMode", "performance");
        s.server.ctx_len = std::max(0, read_or<int>(srv, "ctxLen", 0));
        s.server.max_loaded_models = std::clamp(read_or<int>(srv, "maxLoadedModels", 1), 1, 2);
        s.server.cors = read_or<bool>(srv, "cors", true);
        s.server.cors_origins = read_or<std::string>(srv, "corsOrigins", "");
        s.server.preemption = read_or<bool>(srv, "preemption", false);
        s.server.asr_tag = read_or<std::string>(srv, "asrTag", "");
        s.server.tts_tag = read_or<std::string>(srv, "ttsTag", "");
        s.server.embed_tag = read_or<std::string>(srv, "embedTag", "");
        s.server.decision_tag = read_or<std::string>(srv, "decisionTag", "");
        s.server.prefix_slots = read_or<int>(srv, "prefixSlots", -1);
        s.server.prefix_cache_mb = read_or<int>(srv, "prefixCacheMb", -1);
        s.server.socket_connections = std::max(0, read_or<int>(srv, "socketConnections", 0));
        s.server.npu_queue_len = std::max(0, read_or<int>(srv, "npuQueueLen", 0));
    }

    if (j.contains("chat") && j.at("chat").is_object()) {
        const auto& chat = j.at("chat");
        s.chat.system_prompt = read_or<std::string>(chat, "systemPrompt", "");
        s.chat.temperature = std::clamp(read_or<double>(chat, "temperature", 0.7), 0.0, 2.0);
        s.chat.max_tokens = std::clamp(read_or<int>(chat, "maxTokens", 2048), 16, 131072);
    }

    return s;
}

AppSettings AppSettings::load(const std::filesystem::path& path) {
    try {
        std::ifstream in(path, std::ios::binary);
        if (!in.is_open()) return AppSettings{};
        const auto parsed = nlohmann::json::parse(in, nullptr, /*allow_exceptions=*/false);
        if (!parsed.is_object()) return AppSettings{};
        return from_json(parsed);
    } catch (...) {
        return AppSettings{};
    }
}

bool AppSettings::save(const std::filesystem::path& path) const {
    try {
        std::error_code ec;
        if (path.has_parent_path()) {
            std::filesystem::create_directories(path.parent_path(), ec);
            if (ec) return false;
        }
        const auto tmp = std::filesystem::path(path.wstring() + L".tmp");
        {
            std::ofstream out(tmp, std::ios::binary | std::ios::trunc);
            if (!out.is_open()) return false;
            const std::string payload = to_json().dump(2);
            out.write(payload.data(), static_cast<std::streamsize>(payload.size()));
            out.flush();
            if (!out.good()) return false;
        }
        return MoveFileExW(tmp.c_str(), path.c_str(), MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH) != 0;
    } catch (...) {
        return false;
    }
}

} // namespace flm_gui
