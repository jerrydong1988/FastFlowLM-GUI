#pragma once

#include <cstdint>
#include <optional>
#include <string>
#include <string_view>
#include <nlohmann/json.hpp>

namespace flm_gui {

struct PullProgress {
    std::string event; // "file_start", "progress", "verifying", "file_done", "done"
    std::string file;
    std::size_t index = 0;
    std::size_t total_files = 0;
    std::uint64_t file_bytes_done = 0;
    std::uint64_t file_bytes_total = 0;
    std::uint64_t overall_bytes_done = 0;
    std::uint64_t overall_bytes_total = 0;
    double speed_bps = 0.0;
    double percent = 0.0;

    nlohmann::json to_json() const;
};

class ProgressParser {
public:
    static constexpr std::string_view kJsonPrefix = "@@FLM_PROGRESS@@ ";

    static std::string strip_ansi(std::string_view input);

    // Parses either our structured @@FLM_PROGRESS@@ line or legacy flm pull lines.
    static std::optional<PullProgress> parse_line(std::string_view raw_line,
                                                  const PullProgress* previous = nullptr);

    // Returns true if the line was a structured machine-only progress line that should not spam text logs.
    static bool is_structured_progress_line(std::string_view raw_line);
};

} // namespace flm_gui
