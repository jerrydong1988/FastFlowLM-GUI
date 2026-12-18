#include "progress_parser.hpp"

#include <algorithm>
#include <regex>

namespace flm_gui {

nlohmann::json PullProgress::to_json() const {
    return nlohmann::json{
        {"event", event},
        {"file", file},
        {"index", index},
        {"totalFiles", total_files},
        {"fileBytesDone", file_bytes_done},
        {"fileBytesTotal", file_bytes_total},
        {"overallBytesDone", overall_bytes_done},
        {"overallBytesTotal", overall_bytes_total},
        {"speedBps", speed_bps},
        {"percent", percent},
    };
}

std::string ProgressParser::strip_ansi(std::string_view input) {
    std::string out;
    out.reserve(input.size());
    for (std::size_t i = 0; i < input.size(); ++i) {
        const unsigned char c = static_cast<unsigned char>(input[i]);
        if (c == 0x1B && i + 1 < input.size() && input[i + 1] == '[') {
            i += 2;
            while (i < input.size()) {
                const unsigned char esc = static_cast<unsigned char>(input[i]);
                if (esc >= 0x40 && esc <= 0x7E) break;
                ++i;
            }
            continue;
        }
        if (c == '\r') continue;
        out.push_back(static_cast<char>(c));
    }
    return out;
}

bool ProgressParser::is_structured_progress_line(std::string_view raw_line) {
    return raw_line.rfind(kJsonPrefix, 0) == 0;
}

std::optional<PullProgress> ProgressParser::parse_line(std::string_view raw_line,
                                                       const PullProgress* previous) {
    if (is_structured_progress_line(raw_line)) {
        const std::string_view payload = raw_line.substr(kJsonPrefix.size());
        const auto parsed = nlohmann::json::parse(payload.begin(), payload.end(), nullptr, /*allow_exceptions=*/false);
        if (!parsed.is_object()) return std::nullopt;
        PullProgress p;
        p.event = parsed.value("event", std::string("progress"));
        p.file = parsed.value("file", std::string());
        p.index = parsed.value("index", std::size_t{0});
        p.total_files = parsed.value("total_files", std::size_t{0});
        p.file_bytes_done = parsed.value("file_bytes_done", std::uint64_t{0});
        p.file_bytes_total = parsed.value("file_bytes_total", std::uint64_t{0});
        p.overall_bytes_done = parsed.value("overall_bytes_done", std::uint64_t{0});
        p.overall_bytes_total = parsed.value("overall_bytes_total", std::uint64_t{0});
        p.speed_bps = parsed.value("speed_bps", 0.0);
        p.percent = std::clamp(parsed.value("percent", 0.0), 0.0, 100.0);
        return p;
    }

    const std::string clean = strip_ansi(raw_line);
    if (clean.empty()) return std::nullopt;

    // Legacy fallback 1: "[FLM]  Downloading 2/5: model.safetensors"
    static const std::regex kFileStartRe(R"(Downloading\s+(\d+)/(\d+):\s+(.+)$)");
    std::smatch m;
    if (std::regex_search(clean, m, kFileStartRe)) {
        PullProgress p = previous ? *previous : PullProgress{};
        p.event = "file_start";
        p.index = static_cast<std::size_t>(std::stoull(m[1].str()));
        p.total_files = static_cast<std::size_t>(std::stoull(m[2].str()));
        p.file = m[3].str();
        return p;
    }

    // Legacy fallback 2: "[FLM]  Downloading: 45.2% (123.4MB / 273.0MB)"
    static const std::regex kLegacyPctRe(R"(Downloading:\s*([0-9]+(?:\.[0-9]+)?)%\s*\(([0-9]+(?:\.[0-9]+)?)MB\s*/\s*([0-9]+(?:\.[0-9]+)?)MB\))");
    if (std::regex_search(clean, m, kLegacyPctRe)) {
        PullProgress p = previous ? *previous : PullProgress{};
        p.event = "progress";
        p.percent = std::clamp(std::stod(m[1].str()), 0.0, 100.0);
        p.file_bytes_done = static_cast<std::uint64_t>(std::stod(m[2].str()) * 1024.0 * 1024.0);
        p.file_bytes_total = static_cast<std::uint64_t>(std::stod(m[3].str()) * 1024.0 * 1024.0);
        p.overall_bytes_done = p.file_bytes_done;
        p.overall_bytes_total = p.file_bytes_total;
        return p;
    }

    return std::nullopt;
}

} // namespace flm_gui
