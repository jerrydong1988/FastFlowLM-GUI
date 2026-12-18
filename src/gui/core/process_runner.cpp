#include "process_runner.hpp"
#include "utf8_win.hpp"

#include <algorithm>
#include <chrono>
#include <cwctype>
#include <sstream>

namespace flm_gui {

namespace {

struct CaseInsensitiveWLess {
    bool operator()(const std::wstring& a, const std::wstring& b) const {
        const std::size_t n = std::min(a.size(), b.size());
        for (std::size_t i = 0; i < n; ++i) {
            const wchar_t ca = static_cast<wchar_t>(std::towlower(a[i]));
            const wchar_t cb = static_cast<wchar_t>(std::towlower(b[i]));
            if (ca != cb) return ca < cb;
        }
        return a.size() < b.size();
    }
};

std::int64_t now_epoch_ms() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count();
}

std::wstring build_launch_command_line(const std::filesystem::path& exe,
                                       const std::vector<std::string>& args) {
    std::wstring ext = exe.extension().wstring();
    std::transform(ext.begin(), ext.end(), ext.begin(), [](wchar_t ch) {
        return static_cast<wchar_t>(std::towlower(ch));
    });
    std::vector<std::wstring> wargs;
    wargs.reserve(args.size());
    for (const auto& a : args) {
        wargs.push_back(utf8_to_wide(a));
    }
    if (ext == L".cmd" || ext == L".bat") {
        std::wstring inner = build_win32_cmdline(exe.wstring(), wargs);
        return L"cmd.exe /d /c \"" + inner + L"\"";
    }
    return build_win32_cmdline(exe.wstring(), wargs);
}

std::string format_win32_error(DWORD code) {
    wchar_t* msg = nullptr;
    const DWORD len = FormatMessageW(
        FORMAT_MESSAGE_ALLOCATE_BUFFER | FORMAT_MESSAGE_FROM_SYSTEM | FORMAT_MESSAGE_IGNORE_INSERTS,
        nullptr, code, MAKELANGID(LANG_NEUTRAL, SUBLANG_DEFAULT),
        reinterpret_cast<LPWSTR>(&msg), 0, nullptr);
    std::string out;
    if (len > 0 && msg) {
        out = wide_to_utf8(std::wstring_view(msg, len));
        LocalFree(msg);
        while (!out.empty() && (out.back() == '\r' || out.back() == '\n')) out.pop_back();
    } else {
        out = "Win32 error " + std::to_string(code);
    }
    return out;
}

std::atomic<std::uint64_t> g_event_seq{1};

} // namespace

LogRingBuffer::LogRingBuffer(std::size_t max_entries) : max_entries_(max_entries) {}

void LogRingBuffer::append(std::string source, std::string text) {
    std::lock_guard lock(mutex_);
    entries_.push_back(LogEntry{now_epoch_ms(), std::move(source), std::move(text)});
    while (entries_.size() > max_entries_) {
        entries_.pop_front();
    }
}

std::vector<LogEntry> LogRingBuffer::snapshot() const {
    std::lock_guard lock(mutex_);
    return std::vector<LogEntry>(entries_.begin(), entries_.end());
}

void LogRingBuffer::clear() {
    std::lock_guard lock(mutex_);
    entries_.clear();
}

std::string LogRingBuffer::export_text() const {
    std::lock_guard lock(mutex_);
    std::ostringstream oss;
    for (const auto& e : entries_) {
        oss << "[" << e.source << "] " << e.text << "\n";
    }
    return oss.str();
}

std::vector<wchar_t> ProcessRunner::build_environment_block(
    const std::map<std::string, std::string>& overrides) {
    std::map<std::wstring, std::wstring, CaseInsensitiveWLess> env_map;
    if (LPWCH raw = GetEnvironmentStringsW()) {
        const wchar_t* ptr = raw;
        while (*ptr) {
            std::wstring entry(ptr);
            ptr += entry.size() + 1;
            const std::size_t eq = entry.find(L'=');
            if (eq != std::wstring::npos && eq > 0) {
                env_map[entry.substr(0, eq)] = entry.substr(eq + 1);
            }
        }
        FreeEnvironmentStringsW(raw);
    }
    for (const auto& [k, v] : overrides) {
        env_map[utf8_to_wide(k)] = utf8_to_wide(v);
    }

    std::vector<wchar_t> block;
    for (const auto& [k, v] : env_map) {
        block.insert(block.end(), k.begin(), k.end());
        block.push_back(L'=');
        block.insert(block.end(), v.begin(), v.end());
        block.push_back(L'\0');
    }
    if (block.empty()) block.push_back(L'\0');
    block.push_back(L'\0');
    return block;
}

ManagedProcess::ManagedProcess() = default;

ManagedProcess::~ManagedProcess() {
    stop(2000);
    wait();
    cleanup_handles();
}

bool ManagedProcess::start(const ProcessLaunchOptions& options,
                           LineCallback on_line,
                           ExitCallback on_exit,
                           std::string& error) {
    if (running_.load()) {
        error = "Process is already running.";
        return false;
    }
    wait();
    cleanup_handles();

    SECURITY_ATTRIBUTES sa{};
    sa.nLength = sizeof(sa);
    sa.bInheritHandle = TRUE;

    HANDLE pipe_read = nullptr;
    HANDLE pipe_write = nullptr;
    if (!CreatePipe(&pipe_read, &pipe_write, &sa, 0)) {
        error = "CreatePipe failed: " + format_win32_error(GetLastError());
        return false;
    }
    SetHandleInformation(pipe_read, HANDLE_FLAG_INHERIT, 0);

    HANDLE nul_in = CreateFileW(
        L"NUL", GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
        &sa, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr);

    std::map<std::string, std::string> env = options.env_overrides;
    HANDLE shutdown_ev = nullptr;
    if (options.use_shutdown_event) {
        const std::uint64_t seq = g_event_seq.fetch_add(1);
        const std::string ev_name =
            "Local\\FastFlowLM_Stop_" + std::to_string(GetCurrentProcessId()) + "_" + std::to_string(seq);
        shutdown_ev = CreateEventA(nullptr, TRUE, FALSE, ev_name.c_str());
        if (shutdown_ev) {
            env["FLM_SHUTDOWN_EVENT"] = ev_name;
        }
    }

    HANDLE job = CreateJobObjectW(nullptr, nullptr);
    if (job) {
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION jeli{};
        jeli.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        SetInformationJobObject(job, JobObjectExtendedLimitInformation, &jeli, sizeof(jeli));
    }

    std::wstring cmdline = build_launch_command_line(options.executable, options.args);
    std::vector<wchar_t> cmd_buf(cmdline.begin(), cmdline.end());
    cmd_buf.push_back(L'\0');

    std::vector<wchar_t> env_block = ProcessRunner::build_environment_block(env);

    std::wstring cwd;
    if (!options.working_dir.empty()) {
        cwd = options.working_dir.wstring();
    } else if (options.executable.has_parent_path()) {
        cwd = options.executable.parent_path().wstring();
    }

    STARTUPINFOW si{};
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESTDHANDLES;
    si.hStdInput = (nul_in != INVALID_HANDLE_VALUE) ? nul_in : nullptr;
    si.hStdOutput = pipe_write;
    si.hStdError = pipe_write;

    PROCESS_INFORMATION pi{};
    const DWORD flags = CREATE_NO_WINDOW | CREATE_UNICODE_ENVIRONMENT | CREATE_SUSPENDED;
    const BOOL created = CreateProcessW(
        nullptr,
        cmd_buf.data(),
        nullptr,
        nullptr,
        TRUE,
        flags,
        env_block.data(),
        cwd.empty() ? nullptr : cwd.c_str(),
        &si,
        &pi);

    CloseHandle(pipe_write);
    if (nul_in != INVALID_HANDLE_VALUE) CloseHandle(nul_in);

    if (!created) {
        error = "CreateProcessW failed: " + format_win32_error(GetLastError());
        CloseHandle(pipe_read);
        if (job) CloseHandle(job);
        if (shutdown_ev) CloseHandle(shutdown_ev);
        return false;
    }

    if (job) {
        AssignProcessToJobObject(job, pi.hProcess);
    }
    ResumeThread(pi.hThread);
    CloseHandle(pi.hThread);

    {
        std::lock_guard lock(mutex_);
        process_handle_ = pi.hProcess;
        job_handle_ = job;
        pipe_read_ = pipe_read;
        shutdown_event_ = shutdown_ev;
    }
    pid_.store(pi.dwProcessId);
    exit_code_.store(-1);
    running_.store(true);

    worker_thread_ = std::thread([this, pipe_read, proc = pi.hProcess,
                                  on_line = std::move(on_line),
                                  on_exit = std::move(on_exit)]() {
        std::string pending;
        char chunk[4096];
        DWORD read = 0;
        while (ReadFile(pipe_read, chunk, sizeof(chunk), &read, nullptr) && read > 0) {
            pending.append(chunk, read);
            std::size_t pos = 0;
            while (pos < pending.size()) {
                const std::size_t delim = pending.find_first_of("\r\n", pos);
                if (delim == std::string::npos) break;
                const std::string line = pending.substr(pos, delim - pos);
                pos = delim + 1;
                if (pending[delim] == '\r' && pos < pending.size() && pending[pos] == '\n') {
                    ++pos;
                }
                if (!line.empty() && on_line) {
                    on_line(line);
                }
            }
            if (pos > 0) {
                pending.erase(0, pos);
            }
            if (pending.size() > 65536) {
                if (on_line) on_line(pending);
                pending.clear();
            }
        }
        if (!pending.empty() && on_line) {
            on_line(pending);
        }

        WaitForSingleObject(proc, INFINITE);
        DWORD code = 0;
        GetExitCodeProcess(proc, &code);
        exit_code_.store(static_cast<int>(code));
        running_.store(false);
        if (on_exit) {
            on_exit(static_cast<int>(code));
        }
    });

    return true;
}

bool ManagedProcess::is_running() const {
    return running_.load();
}

int ManagedProcess::exit_code() const {
    return exit_code_.load();
}

std::uint32_t ManagedProcess::pid() const {
    return pid_.load();
}

void ManagedProcess::stop(std::uint32_t graceful_timeout_ms) {
    HANDLE proc = nullptr;
    HANDLE job = nullptr;
    HANDLE ev = nullptr;
    {
        std::lock_guard lock(mutex_);
        proc = process_handle_;
        job = job_handle_;
        ev = shutdown_event_;
    }
    if (!proc || !running_.load()) return;

    if (ev) {
        SetEvent(ev);
        if (WaitForSingleObject(proc, graceful_timeout_ms) == WAIT_OBJECT_0) {
            return;
        }
    }

    if (job) {
        TerminateJobObject(job, 1);
    } else {
        TerminateProcess(proc, 1);
    }
    WaitForSingleObject(proc, 2000);
}

void ManagedProcess::wait() {
    if (worker_thread_.joinable()) {
        worker_thread_.join();
    }
}

void ManagedProcess::cleanup_handles() {
    std::lock_guard lock(mutex_);
    if (pipe_read_) { CloseHandle(pipe_read_); pipe_read_ = nullptr; }
    if (process_handle_) { CloseHandle(process_handle_); process_handle_ = nullptr; }
    if (job_handle_) { CloseHandle(job_handle_); job_handle_ = nullptr; }
    if (shutdown_event_) { CloseHandle(shutdown_event_); shutdown_event_ = nullptr; }
}

ProcessCaptureResult ProcessRunner::run_capture(const ProcessLaunchOptions& options,
                                                std::uint32_t timeout_ms) {
    ProcessCaptureResult res;
    ManagedProcess proc;
    std::mutex out_mutex;
    std::string collected;
    std::atomic<bool> done{false};

    const bool started = proc.start(
        options,
        [&](const std::string& line) {
            std::lock_guard lock(out_mutex);
            if (collected.size() < 2 * 1024 * 1024) {
                if (!collected.empty()) collected.push_back('\n');
                collected += line;
            }
        },
        [&](int) {
            done.store(true);
        },
        res.error);

    if (!started) {
        return res;
    }
    res.started = true;

    const auto deadline = std::chrono::steady_clock::now() + std::chrono::milliseconds(timeout_ms);
    while (!done.load()) {
        if (std::chrono::steady_clock::now() >= deadline) {
            res.timed_out = true;
            proc.stop(0);
            break;
        }
        std::this_thread::sleep_for(std::chrono::milliseconds(20));
    }
    proc.wait();

    res.exit_code = res.timed_out ? 124 : proc.exit_code();
    {
        std::lock_guard lock(out_mutex);
        res.output = std::move(collected);
    }
    return res;
}

} // namespace flm_gui
