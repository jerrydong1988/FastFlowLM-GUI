using System.Diagnostics;
using System.Text.RegularExpressions;

namespace FastFlowLM.Core;

public static partial class FlmCommand
{
    public const int DefaultPort = 52625;
    public static readonly System.Text.Encoding OutputEncoding = new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: false);
    public const string OfficialMsiUrl = "https://github.com/ROCm/FastFlowLM/releases/latest/download/flm-setup.msi";

    [GeneratedRegex("^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$")]
    private static partial Regex TagPattern();

    public static string? FindExecutable()
    {
        var over = Environment.GetEnvironmentVariable("FLM_BIN");
        if (!string.IsNullOrWhiteSpace(over))
        {
            return File.Exists(over) ? over : null;
        }

        var onPath = FindOnPath("flm.exe") ?? FindOnPath("flm.cmd") ?? FindOnPath("flm.bat") ?? FindOnPath("flm");
        if (onPath is not null)
        {
            return onPath;
        }

        var installed = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "flm", "flm.exe");
        return File.Exists(installed) ? installed : null;
    }

    public static void EnsureTag(string? tag)
    {
        if (string.IsNullOrWhiteSpace(tag) || !TagPattern().IsMatch(tag))
        {
            throw new FlmException("bad-tag", "Invalid model tag.");
        }
    }

    public static int EnsurePort(int? port)
    {
        var value = port ?? DefaultPort;
        if (value < 1 || value > 65535)
        {
            throw new FlmException("bad-port", "Invalid port.");
        }

        return value;
    }

    public static string EnsureHost(string? host)
    {
        if (string.IsNullOrWhiteSpace(host) || host == "localhost")
        {
            return "127.0.0.1";
        }

        if (host is "127.0.0.1" or "::1")
        {
            return host == "::1" ? "127.0.0.1" : host;
        }

        throw new FlmException("bad-host", "Invalid host.");
    }

    public static void EnsureFilter(string filter)
    {
        if (filter is not ("all" or "installed" or "not-installed"))
        {
            throw new FlmException("bad-filter", "Invalid filter.");
        }
    }

    public static IReadOnlyList<string> Build(string executable, IReadOnlyList<string> args)
    {
        var head = new List<string>();
        if (executable.EndsWith(".cmd", StringComparison.OrdinalIgnoreCase) ||
            executable.EndsWith(".bat", StringComparison.OrdinalIgnoreCase))
        {
            head.Add(Environment.GetEnvironmentVariable("COMSPEC") ?? "cmd.exe");
            head.Add("/d");
            head.Add("/c");
            head.Add(executable);
        }
        else
        {
            head.Add(executable);
        }

        head.AddRange(args);
        return head;
    }

    public static string Display(IReadOnlyList<string> argv)
    {
        var shown = argv.ToList();
        if (shown.Count >= 4 && shown[1] == "/d" && shown[2] == "/c")
        {
            shown = ["flm", .. shown.Skip(4)];
        }
        else if (shown.Count > 0)
        {
            shown[0] = "flm";
        }

        return string.Join(" ", shown);
    }

    public static ProcessStartInfo StartInfo(IReadOnlyList<string> argv, bool quietUpdate)
    {
        var info = new ProcessStartInfo
        {
            FileName = argv[0],
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            StandardOutputEncoding = OutputEncoding,
            StandardErrorEncoding = OutputEncoding,
        };
        for (var i = 1; i < argv.Count; i++)
        {
            info.ArgumentList.Add(argv[i]);
        }

        if (quietUpdate)
        {
            info.Environment["FLM_DISABLE_UPDATE_CHECK"] = "1";
        }

        return info;
    }

    public static string ManagerDirectory() =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "FastFlowLM Manager");

    public static IReadOnlyList<string> MsiexecArguments(string msiPath) =>
        ["/i", msiPath, "/qn", "/norestart"];

    public static bool IsInsideDirectory(string root, string entryName)
    {
        var dest = Path.GetFullPath(root);
        if (!dest.EndsWith(Path.DirectorySeparatorChar))
        {
            dest += Path.DirectorySeparatorChar;
        }

        var full = Path.GetFullPath(Path.Combine(dest, entryName.Replace('/', Path.DirectorySeparatorChar)));
        return full.StartsWith(dest, StringComparison.OrdinalIgnoreCase);
    }

    private static string? FindOnPath(string name)
    {
        var path = Environment.GetEnvironmentVariable("PATH");
        if (string.IsNullOrEmpty(path))
        {
            return null;
        }

        foreach (var dir in path.Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries))
        {
            try
            {
                var candidate = Path.Combine(dir.Trim(), name);
                if (File.Exists(candidate))
                {
                    return candidate;
                }
            }
            catch (ArgumentException)
            {
            }
        }

        return null;
    }
}

public sealed class FlmException : Exception
{
    public FlmException(string code, string message) : base(message)
    {
        Code = code;
    }

    public string Code { get; }
}
