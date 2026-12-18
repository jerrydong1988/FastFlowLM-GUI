#pragma once

#include <cstdint>
#include <filesystem>
#include <optional>
#include <string>
#include <nlohmann/json.hpp>

namespace flm_gui {

struct FlmEnvironment {
    std::string flm_exe_path;
    std::string gui_exe_path;
    std::string install_dir;
    std::string model_path;
    std::string model_path_source; // "env_user", "env_machine", "env_process", "default"
    int default_port = 52625;
    bool in_path = false;
    bool auto_start_enabled = false;
    std::uint64_t model_disk_free_bytes = 0;
    std::uint64_t model_disk_total_bytes = 0;

    nlohmann::json to_json() const;
};

class FlmLocator {
public:
    static std::filesystem::path get_self_exe_path();

    static std::optional<std::filesystem::path> find_flm_executable(
        const std::filesystem::path& self_dir,
        const std::optional<std::filesystem::path>& explicit_override = std::nullopt);

    static FlmEnvironment inspect_environment(
        const std::filesystem::path& self_exe,
        const std::optional<std::filesystem::path>& explicit_override = std::nullopt);

    static std::string get_default_model_path();
    static bool is_dir_in_path_list(std::wstring_view path_list, const std::filesystem::path& dir);
    static bool is_dir_in_system_or_user_path(const std::filesystem::path& dir);

    static bool set_user_model_path(const std::string& path, std::string& error);
    static bool set_user_default_port(int port, std::string& error);
    static bool ensure_dir_in_user_path(const std::filesystem::path& dir, std::string& error);

    static bool is_auto_start_enabled();
    static bool set_auto_start_enabled(const std::filesystem::path& gui_exe, bool enabled, std::string& error);
};

} // namespace flm_gui
