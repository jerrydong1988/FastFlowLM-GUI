#include "command_builder.hpp"
#include "utf8_win.hpp"

#include <cctype>
#include <sstream>
#include <charconv>

namespace flm_gui {

namespace {

bool is_alnum_ascii(char ch) {
    return (ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9');
}

CommandSpec fail(std::string code, std::string msg) {
    CommandSpec spec;
    spec.ok = false;
    spec.error_code = std::move(code);
    spec.error_message = std::move(msg);
    return spec;
}

CommandSpec succeed(std::vector<std::string> args) {
    CommandSpec spec;
    spec.ok = true;
    spec.display = CommandBuilder::format_display(args);
    spec.args = std::move(args);
    return spec;
}

} // namespace

bool CommandBuilder::is_valid_tag(std::string_view tag) {
    if (tag.empty() || tag.size() > 128) return false;
    if (!is_alnum_ascii(tag.front())) return false;
    for (char ch : tag) {
        if (is_alnum_ascii(ch)) continue;
        if (ch == '.' || ch == '_' || ch == ':' || ch == '-' || ch == '/') continue;
        return false;
    }
    return true;
}

bool CommandBuilder::is_valid_host(std::string_view host) {
    if (host.empty() || host.size() > 253) return false;
    if (host.front() == '-') return false;
    for (char ch : host) {
        if (is_alnum_ascii(ch) || ch == '.' || ch == ':' || ch == '-' || ch == '[' || ch == ']') {
            continue;
        }
        return false;
    }
    return true;
}

bool CommandBuilder::is_valid_port(int port) {
    return port >= 1 && port <= 65535;
}

bool CommandBuilder::is_valid_power_mode(std::string_view mode) {
    return mode == "default" || mode == "powersaver" || mode == "balanced" ||
           mode == "performance" || mode == "turbo";
}

bool CommandBuilder::is_valid_filter(std::string_view filter) {
    return filter == "all" || filter == "installed" || filter == "not-installed";
}

bool CommandBuilder::is_valid_family(std::string_view family) {
    if (family.empty() || family.size() > 64) return false;
    if (!is_alnum_ascii(family.front())) return false;
    for (char ch : family) {
        if (is_alnum_ascii(ch) || ch == '.' || ch == '_' || ch == '-') continue;
        return false;
    }
    return true;
}

std::string CommandBuilder::format_display(const std::vector<std::string>& args) {
    std::string out = "flm";
    for (const auto& a : args) {
        out.push_back(' ');
        out += quote_display_arg(a);
    }
    return out;
}

CommandSpec CommandBuilder::build_version() {
    return succeed({"version", "--json"});
}

CommandSpec CommandBuilder::build_validate() {
    return succeed({"validate", "--json"});
}

CommandSpec CommandBuilder::build_list(std::string_view filter) {
    if (!is_valid_filter(filter)) {
        return fail("bad-filter", "Invalid model filter.");
    }
    return succeed({"list", "--json", "--filter", std::string(filter)});
}

CommandSpec CommandBuilder::build_pull(std::string_view tag, bool force, bool modelscope, bool dry_run, bool update) {
    if (update && (dry_run || modelscope)) return fail("bad-update", "Updates require Hugging Face and cannot use dry run.");
    if (!is_valid_tag(tag)) {
        return fail("bad-tag", "Invalid model tag.");
    }
    std::vector<std::string> args = {"pull", std::string(tag)};
    if (force) args.push_back("--force");
    if (update) args.push_back("--update");
    if (modelscope) {
        args.push_back("--modelscope");
        args.push_back("1");
    }
    if (dry_run) args.push_back("--dry-run");
    return succeed(std::move(args));
}

CommandSpec CommandBuilder::build_remove(std::string_view tag) {
    if (!is_valid_tag(tag)) {
        return fail("bad-tag", "Invalid model tag.");
    }
    return succeed({"remove", std::string(tag)});
}

CommandSpec CommandBuilder::build_check(std::string_view tag, bool modelscope) {
    if (!is_valid_tag(tag)) {
        return fail("bad-tag", "Invalid model tag.");
    }
    std::vector<std::string> args = {"check", std::string(tag)};
    if (modelscope) {
        args.push_back("--modelscope");
        args.push_back("1");
    }
    return succeed(std::move(args));
}

CommandSpec CommandBuilder::build_serve(const ServerConfig& config, bool modelscope) {
    const std::string host = config.host.empty() ? "127.0.0.1" : config.host;
    if (!is_valid_host(host)) {
        return fail("bad-host", "Invalid host address.");
    }
    if (!is_valid_port(config.port)) {
        return fail("bad-port", "Port must be between 1 and 65535.");
    }
    const std::string pmode = config.power_mode.empty() ? "performance" : config.power_mode;
    if (!is_valid_power_mode(pmode)) {
        return fail("bad-pmode", "Invalid NPU power mode.");
    }

    std::vector<std::string> args = {"serve"};

    if (config.use_local_dir) {
        if (config.model_dir.empty()) {
            return fail("bad-model-dir", "Local model directory is required.");
        }
        if (!is_valid_family(config.family)) {
            return fail("bad-family", "A valid model family is required with local model directory.");
        }
        args.push_back("--model-dir");
        args.push_back(config.model_dir);
        args.push_back("--family");
        args.push_back(config.family);
        if (!config.xclbin_folder.empty()) {
            args.push_back("--xclbin-folder");
            args.push_back(config.xclbin_folder);
        }
    } else if (!config.model_tag.empty() && config.model_tag != "model-faker") {
        if (!is_valid_tag(config.model_tag)) {
            return fail("bad-tag", "Invalid model tag.");
        }
        args.push_back(config.model_tag);
    }

    args.push_back("--host");
    args.push_back(host);
    args.push_back("--port");
    args.push_back(std::to_string(config.port));
    args.push_back("--pmode");
    args.push_back(pmode);

    if (config.ctx_len > 0) {
        if (config.ctx_len < 512 || config.ctx_len > 1048576) {
            return fail("bad-ctx", "Context length must be between 512 and 1048576.");
        }
        args.push_back("--ctx-len");
        args.push_back(std::to_string(config.ctx_len));
    }

    if (config.max_loaded_models == 2) {
        args.push_back("--max-loaded-models");
        args.push_back("2");
    }

    if (!config.cors) {
        args.push_back("--cors");
        args.push_back("0");
    }
    if (!config.cors_origins.empty()) {
        args.push_back("--cors-origins");
        args.push_back(config.cors_origins);
    }
    if (config.preemption) {
        args.push_back("--preemption");
        args.push_back("1");
    }

    // Only explicitly supported switches cross the WebView boundary.
    const auto& ext = config.advanced;
    if (!ext.is_object()) return fail("bad-options", "Expected an object of engine settings.");
    for (const auto& [key, raw] : ext.items()) {
        if (!raw.is_string()) return fail("bad-option", key);
        const auto value = raw.get<std::string>();
        if (value.empty()) continue;
        const auto flag = "--" + key;
        auto invalid = [&]() { return fail("invalid-option", "Invalid value for " + flag); };
        if (value.find('\0') != value.npos || value.size() > 8192) return invalid();
        if (key == "auto-model" || key == "allow-request-half-close") {
            if (value != "1") return invalid();
            args.push_back(flag);
            continue;
        }
        if (key == "auto-models") {
            if (!ext.contains("auto-model") || ext.at("auto-model") != "1" || value.back() == ',') return invalid();
            std::istringstream tags(value);
            std::string tag;
            while (std::getline(tags, tag, ',')) if (!is_valid_tag(tag)) return invalid();
        } else if (key == "model-extension") {
            std::istringstream paths(value);
            std::string path;
            while (std::getline(paths, path)) {
                if (path.empty()) continue;
                if (path.front() == '-') return invalid();
                args.insert(args.end(), {flag, path});
            }
            continue;
        } else if (key == "backend") {
            if (!is_valid_family(value)) return invalid();
        } else if (key == "kv-cache-bits") {
            if (value != "8" && value != "16") return invalid();
        } else if (key == "think" || key == "tools") {
            if (!config.use_local_dir || (value != "on" && value != "off")) return invalid();
        } else if (key == "kv-spill-dir" || key == "allow-raw-path") {
            if (value.front() == '-') return invalid();
        } else if (key == "kv-spill-max-gb") {
            double gb = 0;
            const auto result = std::from_chars(value.data(), value.data()+value.size(), gb);
            if (result.ec != std::errc{} || result.ptr != value.data()+value.size() ||
                !(gb > 0 && gb <= 1048576) || !ext.contains("kv-spill-dir") || ext.at("kv-spill-dir") == "") return invalid();
        } else {
            const bool allow_zero = key == "prefix-min-boundary" || key == "prefix-min-gain" ||
                key == "img-pre-resize" || key == "hot-context-protect-tokens" || key == "hot-context-idle-ttl";
            if (!allow_zero && key != "prefill-chunk-len" && key != "max-raw-frames" && key != "max-raw-mb" &&
                key != "idle-timeout" && key != "read-timeout" && key != "write-timeout" &&
                key != "max-requests-per-connection") return invalid();
            int number = 0;
            auto result = std::from_chars(value.data(), value.data()+value.size(), number);
            if (result.ec != std::errc{} || result.ptr != value.data()+value.size() ||
                number < (allow_zero ? 0 : 1) || (key == "img-pre-resize" && number > 8)) return invalid();
        }
        args.insert(args.end(), {flag, value});
    }
    if (config.prefix_slots > 32 || config.prefix_slots < -1 || config.prefix_cache_mb < -1)
        return fail("bad-prefix", "Prefix slots must be -1..32 and cache size cannot be below -1.");

    if (!config.asr_tag.empty()) {
        if (!is_valid_tag(config.asr_tag)) {
            return fail("bad-asr", "Invalid ASR model tag.");
        }
        args.push_back("--asr");
        args.push_back(config.asr_tag);
    }
    if (!config.tts_tag.empty()) {
        if (!is_valid_tag(config.tts_tag)) {
            return fail("bad-tts", "Invalid TTS model tag.");
        }
        args.push_back("--tts");
        args.push_back(config.tts_tag);
    }
    if (!config.embed_tag.empty()) {
        if (!is_valid_tag(config.embed_tag)) {
            return fail("bad-embed", "Invalid embedding model tag.");
        }
        args.push_back("--embed");
        args.push_back(config.embed_tag);
    }
    if (!config.decision_tag.empty()) {
        if (!is_valid_tag(config.decision_tag)) {
            return fail("bad-decision", "Invalid decision model tag.");
        }
        args.push_back("--decision");
        args.push_back(config.decision_tag);
    }

    if (config.prefix_slots >= 0) {
        args.push_back("--prefix-slots");
        args.push_back(std::to_string(config.prefix_slots));
    }
    if (config.prefix_cache_mb >= 0) {
        args.push_back("--prefix-cache-mb");
        args.push_back(std::to_string(config.prefix_cache_mb));
    }
    if (config.socket_connections > 0) {
        args.push_back("--socket");
        args.push_back(std::to_string(config.socket_connections));
    }
    if (config.npu_queue_len > 0) {
        args.push_back("--q-len");
        args.push_back(std::to_string(config.npu_queue_len));
    }
    if (modelscope) {
        args.push_back("--modelscope");
        args.push_back("1");
    }

    return succeed(std::move(args));
}

} // namespace flm_gui
