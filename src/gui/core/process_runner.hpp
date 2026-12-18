#pragma once

#include <atomic>
#include <cstdint>
#include <deque>
#include <filesystem>
#include <functional>
#include <map>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>

namespace flm_gui {

struct LogEntry {
    std::int64_t timestamp_ms = 0;
    std::string source; // "serve", "pull", "system"
    std::string text;
};

class LogRingBuffer {
public:
    explicit LogRingBuffer(std::size_t max_entries = 5000);
    void append(std::string source, std::string text);
    std::vector<LogEntry> snapshot() const;
    void clear();
    std::string export_text() const;

private:
    std::size_t max_entries_;
    mutable std::mutex mutex_;
    std::deque<LogEntry> entries_;
};

struct ProcessCaptureResult {
    bool started = false;
    bool timed_out = false;
    int exit_code = -1;
    std::string output;
    std::string error;
};

struct ProcessLaunchOptions {
    std::filesystem::path executable;
    std::vector<std::string> args;
    std::filesystem::path working_dir;
    std::map<std::string, std::string> env_overrides;
    bool use_shutdown_event = false;
};

class ManagedProcess {
public:
    using LineCallback = std::function<void(const std::string& line)>;
    using ExitCallback = std::function<void(int exit_code)>;

    ManagedProcess();
    ~ManagedProcess();

    ManagedProcess(const ManagedProcess&) = delete;
    ManagedProcess& operator=(const ManagedProcess&) = delete;

    bool start(const ProcessLaunchOptions& options,
               LineCallback on_line,
               ExitCallback on_exit,
               std::string& error);

    bool is_running() const;
    int exit_code() const;
    std::uint32_t pid() const;
    void stop(std::uint32_t graceful_timeout_ms = 4000);
    void wait();

private:
    void cleanup_handles();

    mutable std::mutex mutex_;
    HANDLE process_handle_ = nullptr;
    HANDLE job_handle_ = nullptr;
    HANDLE pipe_read_ = nullptr;
    HANDLE shutdown_event_ = nullptr;
    std::atomic<bool> running_{false};
    std::atomic<int> exit_code_{-1};
    std::atomic<std::uint32_t> pid_{0};
    std::thread worker_thread_;
};

class ProcessRunner {
public:
    static ProcessCaptureResult run_capture(const ProcessLaunchOptions& options,
                                            std::uint32_t timeout_ms = 30000);

    static std::vector<wchar_t> build_environment_block(
        const std::map<std::string, std::string>& overrides);
};

} // namespace flm_gui
