#pragma once

#include <string>
#include <string_view>
#include <vector>

#ifdef _WIN32
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#endif

namespace flm_gui {

inline std::wstring utf8_to_wide(std::string_view input) {
    if (input.empty()) return {};
#ifdef _WIN32
    const int needed = MultiByteToWideChar(
        CP_UTF8, 0, input.data(), static_cast<int>(input.size()), nullptr, 0);
    if (needed <= 0) return {};
    std::wstring out(static_cast<std::size_t>(needed), L'\0');
    MultiByteToWideChar(
        CP_UTF8, 0, input.data(), static_cast<int>(input.size()), out.data(), needed);
    return out;
#else
    return std::wstring(input.begin(), input.end());
#endif
}

inline std::string wide_to_utf8(std::wstring_view input) {
    if (input.empty()) return {};
#ifdef _WIN32
    const int needed = WideCharToMultiByte(
        CP_UTF8, 0, input.data(), static_cast<int>(input.size()), nullptr, 0, nullptr, nullptr);
    if (needed <= 0) return {};
    std::string out(static_cast<std::size_t>(needed), '\0');
    WideCharToMultiByte(
        CP_UTF8, 0, input.data(), static_cast<int>(input.size()), out.data(), needed, nullptr, nullptr);
    return out;
#else
    return std::string(input.begin(), input.end());
#endif
}

// Quotes a single command-line argument according to Windows CommandLineToArgvW / CRT rules.
inline std::wstring quote_win32_arg(std::wstring_view arg) {
    if (arg.empty()) return L"\"\"";
    bool needs_quotes = false;
    for (wchar_t ch : arg) {
        if (ch == L' ' || ch == L'\t' || ch == L'\n' || ch == L'\v' || ch == L'"') {
            needs_quotes = true;
            break;
        }
    }
    if (!needs_quotes) return std::wstring(arg);

    std::wstring out;
    out.reserve(arg.size() + 4);
    out.push_back(L'"');
    std::size_t backslashes = 0;
    for (wchar_t ch : arg) {
        if (ch == L'\\') {
            ++backslashes;
        } else if (ch == L'"') {
            out.append(backslashes * 2 + 1, L'\\');
            out.push_back(L'"');
            backslashes = 0;
        } else {
            if (backslashes > 0) {
                out.append(backslashes, L'\\');
                backslashes = 0;
            }
            out.push_back(ch);
        }
    }
    if (backslashes > 0) {
        out.append(backslashes * 2, L'\\');
    }
    out.push_back(L'"');
    return out;
}

inline std::wstring build_win32_cmdline(const std::wstring& exe, const std::vector<std::wstring>& args) {
    std::wstring cmd = quote_win32_arg(exe);
    for (const auto& arg : args) {
        cmd.push_back(L' ');
        cmd += quote_win32_arg(arg);
    }
    return cmd;
}

inline std::string quote_display_arg(std::string_view arg) {
    return wide_to_utf8(quote_win32_arg(utf8_to_wide(arg)));
}

} // namespace flm_gui
