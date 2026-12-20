#pragma once

#include "app_settings.hpp"

#include <string>
#include <string_view>
#include <vector>

namespace flm_gui {

struct CommandSpec {
    bool ok = false;
    std::string error_code;
    std::string error_message;
    std::vector<std::string> args;
    std::string display;
};

class CommandBuilder {
public:
    static bool is_valid_tag(std::string_view tag);
    static bool is_valid_host(std::string_view host);
    static bool is_valid_port(int port);
    static bool is_valid_power_mode(std::string_view mode);
    static bool is_valid_filter(std::string_view filter);
    static bool is_valid_family(std::string_view family);

    static std::string format_display(const std::vector<std::string>& args);

    static CommandSpec build_version();
    static CommandSpec build_validate();
    static CommandSpec build_list(std::string_view filter);
    static CommandSpec build_pull(std::string_view tag, bool force, bool modelscope, bool dry_run = false, bool update = false);
    static CommandSpec build_remove(std::string_view tag);
    static CommandSpec build_check(std::string_view tag, bool modelscope = false);
    static CommandSpec build_serve(const ServerConfig& config, bool modelscope = false);
};

} // namespace flm_gui
