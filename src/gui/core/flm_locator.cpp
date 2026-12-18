#include "flm_locator.hpp"
#include "utf8_win.hpp"

#include <algorithm>
#include <cwctype>
#include <shlobj.h>

namespace flm_gui {

namespace {

constexpr wchar_t kUserEnvKey[] = L"Environment";
constexpr wchar_t kMachineEnvKey[] = L"SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment";
constexpr wchar_t kRunKey[] = L"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
constexpr wchar_t kRunValueName[] = L"FastFlowLM";

std::optional<std::wstring> read_reg_string(HKEY root, const wchar_t* subkey, const wchar_t* value_name) {
    HKEY key = nullptr;
    if (RegOpenKeyExW(root, subkey, 0, KEY_READ, &key) != ERROR_SUCCESS) {
        return std::nullopt;
    }
    DWORD type = 0;
    DWORD bytes = 0;
    const LONG q1 = RegQueryValueExW(key, value_name, nullptr, &type, nullptr, &bytes);
    if (q1 != ERROR_SUCCESS || (type != REG_SZ && type != REG_EXPAND_SZ) || bytes == 0) {
        RegCloseKey(key);
        return std::nullopt;
    }
    std::wstring buf(bytes / sizeof(wchar_t), L'\0');
    const LONG q2 = RegQueryValueExW(key, value_name, nullptr, &type, reinterpret_cast<LPBYTE>(buf.data()), &bytes);
    RegCloseKey(key);
    if (q2 != ERROR_SUCCESS) return std::nullopt;
    while (!buf.empty() && buf.back() == L'\0') buf.pop_back();
    return buf;
}

std::wstring expand_env_vars(const std::wstring& value) {
    if (value.find(L'%') == std::wstring::npos) return value;
    const DWORD needed = ExpandEnvironmentStringsW(value.c_str(), nullptr, 0);
    if (needed == 0) return value;
    std::wstring expanded(needed, L'\0');
    const DWORD written = ExpandEnvironmentStringsW(value.c_str(), expanded.data(), needed);
    if (written == 0) return value;
    while (!expanded.empty() && expanded.back() == L'\0') expanded.pop_back();
    return expanded;
}

std::optional<std::wstring> get_process_env(const wchar_t* name) {
    const DWORD needed = GetEnvironmentVariableW(name, nullptr, 0);
    if (needed == 0) return std::nullopt;
    std::wstring val(needed, L'\0');
    const DWORD written = GetEnvironmentVariableW(name, val.data(), needed);
    if (written == 0) return std::nullopt;
    val.resize(written);
    return val;
}

void broadcast_env_change() {
    DWORD_PTR result = 0;
    SendMessageTimeoutW(
        HWND_BROADCAST, WM_SETTINGCHANGE, 0,
        reinterpret_cast<LPARAM>(L"Environment"),
        SMTO_ABORTIFHUNG, 2000, &result);
}

std::wstring normalize_dir_for_compare(const std::filesystem::path& dir) {
    std::error_code ec;
    std::wstring s = dir.lexically_normal().wstring();
    while (s.size() > 3 && (s.back() == L'\\' || s.back() == L'/')) {
        s.pop_back();
    }
    std::transform(s.begin(), s.end(), s.begin(), [](wchar_t ch) {
        if (ch == L'/') return L'\\';
        return static_cast<wchar_t>(std::towlower(ch));
    });
    return s;
}

} // namespace

nlohmann::json FlmEnvironment::to_json() const {
    return nlohmann::json{
        {"flmExePath", flm_exe_path},
        {"guiExePath", gui_exe_path},
        {"installDir", install_dir},
        {"modelPath", model_path},
        {"modelPathSource", model_path_source},
        {"defaultPort", default_port},
        {"inPath", in_path},
        {"autoStartEnabled", auto_start_enabled},
        {"modelDiskFreeBytes", model_disk_free_bytes},
        {"modelDiskTotalBytes", model_disk_total_bytes},
    };
}

std::filesystem::path FlmLocator::get_self_exe_path() {
    std::wstring buf(MAX_PATH, L'\0');
    for (;;) {
        const DWORD len = GetModuleFileNameW(nullptr, buf.data(), static_cast<DWORD>(buf.size()));
        if (len == 0) return {};
        if (len < buf.size() - 1) {
            buf.resize(len);
            return std::filesystem::path(buf);
        }
        buf.resize(buf.size() * 2);
    }
}

std::optional<std::filesystem::path> FlmLocator::find_flm_executable(
    const std::filesystem::path& self_dir,
    const std::optional<std::filesystem::path>& explicit_override) {
    std::error_code ec;

    if (explicit_override && !explicit_override->empty() &&
        std::filesystem::is_regular_file(*explicit_override, ec)) {
        return std::filesystem::weakly_canonical(*explicit_override, ec);
    }

    if (const auto env_bin = get_process_env(L"FLM_BIN"); env_bin && !env_bin->empty()) {
        const std::filesystem::path p(*env_bin);
        if (std::filesystem::is_regular_file(p, ec)) {
            return std::filesystem::weakly_canonical(p, ec);
        }
    }

    if (!self_dir.empty()) {
        const auto sibling = self_dir / L"flm.exe";
        if (std::filesystem::is_regular_file(sibling, ec)) {
            return std::filesystem::weakly_canonical(sibling, ec);
        }
    }

    // Standard Program Files\flm install path
    PWSTR pf = nullptr;
    if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_ProgramFilesX64, 0, nullptr, &pf)) && pf) {
        const auto installed = std::filesystem::path(pf) / L"flm" / L"flm.exe";
        CoTaskMemFree(pf);
        if (std::filesystem::is_regular_file(installed, ec)) {
            return std::filesystem::weakly_canonical(installed, ec);
        }
    }

    // PATH search
    wchar_t found[MAX_PATH] = {};
    const DWORD n = SearchPathW(nullptr, L"flm.exe", nullptr, MAX_PATH, found, nullptr);
    if (n > 0 && n < MAX_PATH) {
        return std::filesystem::path(found);
    }

    return std::nullopt;
}

std::string FlmLocator::get_default_model_path() {
    PWSTR profile = nullptr;
    if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_Profile, 0, nullptr, &profile)) && profile) {
        const auto p = std::filesystem::path(profile) / L".flm";
        CoTaskMemFree(profile);
        return wide_to_utf8(p.wstring());
    }
    return ".flm";
}

bool FlmLocator::is_dir_in_path_list(std::wstring_view path_list, const std::filesystem::path& dir) {
    const std::wstring target = normalize_dir_for_compare(dir);
    if (target.empty()) return false;

    std::size_t start = 0;
    while (start <= path_list.size()) {
        const std::size_t sep = path_list.find(L';', start);
        const std::wstring_view raw = (sep == std::wstring_view::npos)
            ? path_list.substr(start)
            : path_list.substr(start, sep - start);
        if (!raw.empty()) {
            const std::wstring expanded = expand_env_vars(std::wstring(raw));
            if (normalize_dir_for_compare(std::filesystem::path(expanded)) == target) {
                return true;
            }
        }
        if (sep == std::wstring_view::npos) break;
        start = sep + 1;
    }
    return false;
}

bool FlmLocator::is_dir_in_system_or_user_path(const std::filesystem::path& dir) {
    if (const auto user_path = read_reg_string(HKEY_CURRENT_USER, kUserEnvKey, L"Path")) {
        if (is_dir_in_path_list(*user_path, dir)) return true;
    }
    if (const auto sys_path = read_reg_string(HKEY_LOCAL_MACHINE, kMachineEnvKey, L"Path")) {
        if (is_dir_in_path_list(*sys_path, dir)) return true;
    }
    if (const auto proc_path = get_process_env(L"Path")) {
        if (is_dir_in_path_list(*proc_path, dir)) return true;
    }
    return false;
}

FlmEnvironment FlmLocator::inspect_environment(
    const std::filesystem::path& self_exe,
    const std::optional<std::filesystem::path>& explicit_override) {
    FlmEnvironment env;
    env.gui_exe_path = wide_to_utf8(self_exe.wstring());
    const auto self_dir = self_exe.parent_path();
    const auto flm = find_flm_executable(self_dir, explicit_override);
    if (flm) {
        env.flm_exe_path = wide_to_utf8(flm->wstring());
        env.install_dir = wide_to_utf8(flm->parent_path().wstring());
        env.in_path = is_dir_in_system_or_user_path(flm->parent_path());
    } else {
        env.install_dir = wide_to_utf8(self_dir.wstring());
    }

    if (const auto u = read_reg_string(HKEY_CURRENT_USER, kUserEnvKey, L"FLM_MODEL_PATH"); u && !u->empty()) {
        env.model_path = wide_to_utf8(expand_env_vars(*u));
        env.model_path_source = "env_user";
    } else if (const auto m = read_reg_string(HKEY_LOCAL_MACHINE, kMachineEnvKey, L"FLM_MODEL_PATH"); m && !m->empty()) {
        env.model_path = wide_to_utf8(expand_env_vars(*m));
        env.model_path_source = "env_machine";
    } else if (const auto p = get_process_env(L"FLM_MODEL_PATH"); p && !p->empty()) {
        env.model_path = wide_to_utf8(*p);
        env.model_path_source = "env_process";
    } else {
        env.model_path = get_default_model_path();
        env.model_path_source = "default";
    }

    // Read FLM_SERVE_PORT
    auto parse_port = [](const std::optional<std::wstring>& raw) -> std::optional<int> {
        if (!raw || raw->empty()) return std::nullopt;
        try {
            const int v = std::stoi(*raw);
            if (v >= 1 && v <= 65535) return v;
        } catch (...) {}
        return std::nullopt;
    };
    if (auto p = parse_port(read_reg_string(HKEY_CURRENT_USER, kUserEnvKey, L"FLM_SERVE_PORT"))) {
        env.default_port = *p;
    } else if (auto p2 = parse_port(read_reg_string(HKEY_LOCAL_MACHINE, kMachineEnvKey, L"FLM_SERVE_PORT"))) {
        env.default_port = *p2;
    } else if (auto p3 = parse_port(get_process_env(L"FLM_SERVE_PORT"))) {
        env.default_port = *p3;
    }

    env.auto_start_enabled = is_auto_start_enabled();

    // Disk free space on model path (walk up to existing ancestor if dir doesn't exist yet)
    std::filesystem::path probe = utf8_to_wide(env.model_path);
    std::error_code ec;
    while (!probe.empty() && !std::filesystem::exists(probe, ec)) {
        const auto parent = probe.parent_path();
        if (parent == probe) break;
        probe = parent;
    }
    if (!probe.empty()) {
        ULARGE_INTEGER free_avail{}, total_bytes{}, total_free{};
        if (GetDiskFreeSpaceExW(probe.c_str(), &free_avail, &total_bytes, &total_free)) {
            env.model_disk_free_bytes = free_avail.QuadPart;
            env.model_disk_total_bytes = total_bytes.QuadPart;
        }
    }

    return env;
}

bool FlmLocator::set_user_model_path(const std::string& path, std::string& error) {
    if (path.empty()) {
        error = "Model path cannot be empty.";
        return false;
    }
    const std::wstring wpath = utf8_to_wide(path);
    std::error_code ec;
    std::filesystem::create_directories(std::filesystem::path(wpath), ec);
    if (ec) {
        error = "Failed to create directory: " + ec.message();
        return false;
    }

    HKEY key = nullptr;
    const LONG rc = RegCreateKeyExW(HKEY_CURRENT_USER, kUserEnvKey, 0, nullptr, 0, KEY_SET_VALUE, nullptr, &key, nullptr);
    if (rc != ERROR_SUCCESS) {
        error = "Failed to open user Environment registry key.";
        return false;
    }
    const DWORD bytes = static_cast<DWORD>((wpath.size() + 1) * sizeof(wchar_t));
    const LONG wr = RegSetValueExW(key, L"FLM_MODEL_PATH", 0, REG_SZ,
                                   reinterpret_cast<const BYTE*>(wpath.c_str()), bytes);
    RegCloseKey(key);
    if (wr != ERROR_SUCCESS) {
        error = "Failed to write FLM_MODEL_PATH to registry.";
        return false;
    }
    SetEnvironmentVariableW(L"FLM_MODEL_PATH", wpath.c_str());
    broadcast_env_change();
    return true;
}

bool FlmLocator::set_user_default_port(int port, std::string& error) {
    if (port < 1 || port > 65535) {
        error = "Port must be between 1 and 65535.";
        return false;
    }
    const std::wstring wport = std::to_wstring(port);
    HKEY key = nullptr;
    const LONG rc = RegCreateKeyExW(HKEY_CURRENT_USER, kUserEnvKey, 0, nullptr, 0, KEY_SET_VALUE, nullptr, &key, nullptr);
    if (rc != ERROR_SUCCESS) {
        error = "Failed to open user Environment registry key.";
        return false;
    }
    const DWORD bytes = static_cast<DWORD>((wport.size() + 1) * sizeof(wchar_t));
    const LONG wr = RegSetValueExW(key, L"FLM_SERVE_PORT", 0, REG_SZ,
                                   reinterpret_cast<const BYTE*>(wport.c_str()), bytes);
    RegCloseKey(key);
    if (wr != ERROR_SUCCESS) {
        error = "Failed to write FLM_SERVE_PORT to registry.";
        return false;
    }
    SetEnvironmentVariableW(L"FLM_SERVE_PORT", wport.c_str());
    broadcast_env_change();
    return true;
}

bool FlmLocator::ensure_dir_in_user_path(const std::filesystem::path& dir, std::string& error) {
    if (dir.empty()) {
        error = "Directory is empty.";
        return false;
    }
    if (is_dir_in_system_or_user_path(dir)) {
        return true;
    }
    std::wstring current = read_reg_string(HKEY_CURRENT_USER, kUserEnvKey, L"Path").value_or(L"");
    const std::wstring entry = dir.lexically_normal().wstring();
    std::wstring updated = current;
    if (!updated.empty() && updated.back() != L';') {
        updated.push_back(L';');
    }
    updated += entry;

    HKEY key = nullptr;
    const LONG rc = RegCreateKeyExW(HKEY_CURRENT_USER, kUserEnvKey, 0, nullptr, 0, KEY_SET_VALUE, nullptr, &key, nullptr);
    if (rc != ERROR_SUCCESS) {
        error = "Failed to open user Environment registry key.";
        return false;
    }
    const DWORD bytes = static_cast<DWORD>((updated.size() + 1) * sizeof(wchar_t));
    const LONG wr = RegSetValueExW(key, L"Path", 0, REG_EXPAND_SZ,
                                   reinterpret_cast<const BYTE*>(updated.c_str()), bytes);
    RegCloseKey(key);
    if (wr != ERROR_SUCCESS) {
        error = "Failed to update user PATH.";
        return false;
    }
    broadcast_env_change();
    return true;
}

bool FlmLocator::is_auto_start_enabled() {
    const auto val = read_reg_string(HKEY_CURRENT_USER, kRunKey, kRunValueName);
    return val.has_value() && !val->empty();
}

bool FlmLocator::set_auto_start_enabled(const std::filesystem::path& gui_exe, bool enabled, std::string& error) {
    HKEY key = nullptr;
    const LONG rc = RegCreateKeyExW(HKEY_CURRENT_USER, kRunKey, 0, nullptr, 0, KEY_SET_VALUE, nullptr, &key, nullptr);
    if (rc != ERROR_SUCCESS) {
        error = "Failed to open Windows Startup registry key.";
        return false;
    }
    LONG op = ERROR_SUCCESS;
    if (enabled) {
        const std::wstring cmd = quote_win32_arg(gui_exe.wstring()) + L" --minimized";
        const DWORD bytes = static_cast<DWORD>((cmd.size() + 1) * sizeof(wchar_t));
        op = RegSetValueExW(key, kRunValueName, 0, REG_SZ,
                            reinterpret_cast<const BYTE*>(cmd.c_str()), bytes);
    } else {
        op = RegDeleteValueW(key, kRunValueName);
        if (op == ERROR_FILE_NOT_FOUND) op = ERROR_SUCCESS;
    }
    RegCloseKey(key);
    if (op != ERROR_SUCCESS) {
        error = "Failed to update Windows Startup entry.";
        return false;
    }
    return true;
}

} // namespace flm_gui
