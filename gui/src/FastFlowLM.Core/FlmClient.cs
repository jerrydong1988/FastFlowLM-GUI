using System.Diagnostics;
using System.Net.Http;
using System.Text;
using System.Text.Json;

namespace FastFlowLM.Core;

public sealed record FlmStatus(
    bool Installed,
    string? Path,
    string? Version,
    int? VersionExitCode,
    bool NpuChecked,
    bool NpuRunning,
    bool? NpuStackOk,
    string NpuDetail,
    bool ServerRunning,
    string? ServerDisplay);

public sealed record CommandResult(bool Ok, int ExitCode, string Display, string Output);

public sealed record ModelRow(string Name, bool? Installed, string Extra);

public sealed record ModelListResult(bool Ok, int ExitCode, string Format, IReadOnlyList<ModelRow> Models, string Text);

public sealed record JobSnapshot(
    string Id,
    string Kind,
    string Display,
    string Tag,
    int? Port,
    string Host,
    bool Running,
    int? ExitCode,
    string Output);

public sealed record PsResult(bool ServerRunning, string? Endpoint, string? Error, string Body);

public sealed class FlmClient : IDisposable
{
    private const int OutputLimit = 100_000;
    private readonly object _gate = new();
    private readonly Dictionary<string, LiveJob> _jobs = [];
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(2) };
    private int _seq;
    private string? _pullId;
    private string? _serveId;

    public async Task<FlmStatus> GetStatusAsync(CancellationToken cancellationToken = default)
    {
        var path = FlmCommand.FindExecutable();
        JobSnapshot? serve;
        lock (_gate)
        {
            serve = SnapshotUnlocked(_serveId);
        }
        if (path is null)
        {
            return new FlmStatus(false, null, null, null, false, false, null, "npuNotQueried", serve?.Running == true, serve?.Display);
        }

        var result = await RunAsync(path, ["version", "--json"], TimeSpan.FromSeconds(20), quietUpdate: true, cancellationToken);
        string? version = null;
        var json = ParseJson(result.Output);
        if (json is not null && json.RootElement.TryGetProperty("version", out var value) && value.ValueKind == JsonValueKind.String)
        {
            version = value.GetString();
        }

        json?.Dispose();
        return new FlmStatus(
            true,
            path,
            version,
            result.ExitCode,
            false,
            false,
            null,
            "npuUnchecked",
            serve?.Running == true,
            serve?.Display);
    }

    public async Task<ModelListResult> ListAsync(string filter, CancellationToken cancellationToken = default)
    {
        FlmCommand.EnsureFilter(filter);
        var path = RequireFlm();
        var result = await RunAsync(path, ["list", "--json", "--filter", filter], TimeSpan.FromSeconds(90), quietUpdate: true, cancellationToken);
        var json = ParseJson(result.Output);
        var models = json is null ? null : ReadModels(json.RootElement);
        json?.Dispose();
        return new ModelListResult(result.ExitCode == 0, result.ExitCode, models is null ? "text" : "json", models ?? [], models is null ? result.Output : "");
    }

    public JobSnapshot StartPull(string tag, bool force, bool modelscope)
    {
        FlmCommand.EnsureTag(tag);
        var path = RequireFlm();
        var args = new List<string> { "pull", tag };
        if (force)
        {
            args.Add("--force");
        }

        if (modelscope)
        {
            args.Add("--modelscope");
            args.Add("1");
        }

        return StartJob("pull", path, args, tag, null, "127.0.0.1");
    }

    public JobSnapshot StartServe(string tag, int port, string? host)
    {
        FlmCommand.EnsureTag(tag);
        var actualPort = FlmCommand.EnsurePort(port);
        var actualHost = FlmCommand.EnsureHost(host);
        var path = RequireFlm();
        var args = new List<string> { "serve", tag, "--host", actualHost, "--port", actualPort.ToString() };
        return StartJob("serve", path, args, tag, actualPort, actualHost);
    }

    public bool Stop(string kind)
    {
        Process? process;
        lock (_gate)
        {
            var id = kind == "pull" ? _pullId : _serveId;
            process = id is not null && _jobs.TryGetValue(id, out var job) ? job.Process : null;
        }

        if (process is null || process.HasExited)
        {
            return false;
        }

        try
        {
            process.Kill(entireProcessTree: true);
        }
        catch (InvalidOperationException)
        {
        }
        catch (System.ComponentModel.Win32Exception)
        {
        }

        return true;
    }

    public void StopAll()
    {
        Stop("serve");
        Stop("pull");
    }

    public async Task<CommandResult> RemoveAsync(string tag, CancellationToken cancellationToken = default)
    {
        FlmCommand.EnsureTag(tag);
        var path = RequireFlm();
        var result = await RunAsync(path, ["remove", tag], TimeSpan.FromSeconds(120), quietUpdate: false, cancellationToken);
        return new CommandResult(result.ExitCode == 0, result.ExitCode, $"flm remove {tag}", result.Output);
    }

    public async Task<CommandResult> ValidateAsync(CancellationToken cancellationToken = default)
    {
        var path = RequireFlm();
        var result = await RunAsync(path, ["validate", "--json"], TimeSpan.FromSeconds(45), quietUpdate: true, cancellationToken);
        return new CommandResult(result.ExitCode == 0, result.ExitCode, "flm validate --json", result.Output);
    }

    public async Task<PsResult> ReadPsAsync(CancellationToken cancellationToken = default)
    {
        JobSnapshot? serve;
        lock (_gate)
        {
            serve = SnapshotUnlocked(_serveId);
        }

        if (serve is null || !serve.Running || serve.Port is null)
        {
            return new PsResult(false, null, "psNone", "");
        }

        var endpoint = $"http://{serve.Host}:{serve.Port}/api/ps";
        try
        {
            using var response = await _http.GetAsync(endpoint, cancellationToken);
            var body = await response.Content.ReadAsStringAsync(cancellationToken);
            return new PsResult(true, endpoint, null, body);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or IOException)
        {
            return new PsResult(true, endpoint, "psDown", ex.Message);
        }
    }

    public JobSnapshot? Latest(string kind)
    {
        lock (_gate)
        {
            return SnapshotUnlocked(kind == "pull" ? _pullId : _serveId);
        }
    }

    public void Dispose()
    {
        StopAll();
        _http.Dispose();
    }

    private string RequireFlm() =>
        FlmCommand.FindExecutable() ?? throw new FlmException("not-installed", "flm is not installed.");

    private JobSnapshot StartJob(string kind, string executable, IReadOnlyList<string> args, string tag, int? port, string host)
    {
        lock (_gate)
        {
            var activeId = kind == "pull" ? _pullId : _serveId;
            if (SnapshotUnlocked(activeId)?.Running == true)
            {
                throw new FlmException(kind == "pull" ? "busy-pull" : "busy-serve", "A job is already running.");
            }
        }

        var argv = FlmCommand.Build(executable, args);
        var process = new Process { StartInfo = FlmCommand.StartInfo(argv, quietUpdate: false) };
        process.Start();
        process.StandardInput.Close();
        var job = new LiveJob
        {
            Id = "job-" + Interlocked.Increment(ref _seq),
            Kind = kind,
            Display = FlmCommand.Display(argv),
            Tag = tag,
            Port = port,
            Host = host,
            Process = process,
        };
        lock (_gate)
        {
            _jobs[job.Id] = job;
            if (kind == "pull")
            {
                _pullId = job.Id;
            }
            else
            {
                _serveId = job.Id;
            }
        }

        var stdout = process.StandardOutput.ReadToEndAsync();
        var stderr = process.StandardError.ReadToEndAsync();
        _ = Task.Run(async () =>
        {
            try
            {
                var output = await stdout.ConfigureAwait(false);
                output += await stderr.ConfigureAwait(false);
                await process.WaitForExitAsync().ConfigureAwait(false);
                CompleteJob(job, output, process.ExitCode);
            }
            catch (Exception ex)
            {
                CompleteJob(job, ex.ToString(), -1);
            }
        });
        return job.Snapshot();
    }

    private void CompleteJob(LiveJob job, string output, int exitCode)
    {
        lock (_gate)
        {
            job.Output = output.Length > OutputLimit ? output[^OutputLimit..] : output;
            job.ExitCode = exitCode;
        }
    }

    private JobSnapshot? SnapshotUnlocked(string? id)
    {
        if (id is null || !_jobs.TryGetValue(id, out var job))
        {
            return null;
        }

        return job.Snapshot();
    }

    private static async Task<(int ExitCode, string Output)> RunAsync(
        string executable,
        IReadOnlyList<string> args,
        TimeSpan timeout,
        bool quietUpdate,
        CancellationToken cancellationToken)
    {
        var argv = FlmCommand.Build(executable, args);
        using var process = new Process { StartInfo = FlmCommand.StartInfo(argv, quietUpdate) };
        var builder = new StringBuilder();
        process.Start();
        process.StandardInput.Close();
        var stdout = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var stderr = process.StandardError.ReadToEndAsync(cancellationToken);
        using var timeoutSource = new CancellationTokenSource(timeout);
        using var linked = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, timeoutSource.Token);
        try
        {
            await process.WaitForExitAsync(linked.Token);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            TryKill(process);
            return (124, builder + "\n[timed out]");
        }

        builder.Append(await stdout);
        builder.Append(await stderr);
        var text = builder.ToString();
        if (text.Length > OutputLimit)
        {
            text = text[^OutputLimit..];
        }

        return (process.ExitCode, text);
    }

    private static void TryKill(Process process)
    {
        try
        {
            if (!process.HasExited)
            {
                process.Kill(entireProcessTree: true);
            }
        }
        catch (InvalidOperationException)
        {
        }
        catch (System.ComponentModel.Win32Exception)
        {
        }
    }

    private static JsonDocument? ParseJson(string text)
    {
        var raw = text.Trim();
        if (raw.Length == 0)
        {
            return null;
        }

        try
        {
            return JsonDocument.Parse(raw);
        }
        catch (JsonException)
        {
            var start = raw.IndexOf('{');
            var end = raw.LastIndexOf('}');
            if (start >= 0 && end > start)
            {
                try
                {
                    return JsonDocument.Parse(raw[start..(end + 1)]);
                }
                catch (JsonException)
                {
                    return null;
                }
            }
        }

        return null;
    }

    private static List<ModelRow>? ReadModels(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("models", out var models) || models.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        var rows = new List<ModelRow>();
        foreach (var item in models.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.Object)
            {
                continue;
            }

            var name = item.TryGetProperty("name", out var nameValue) && nameValue.ValueKind == JsonValueKind.String
                ? nameValue.GetString() ?? ""
                : "";
            bool? installed = item.TryGetProperty("installed", out var installedValue) && installedValue.ValueKind is JsonValueKind.True or JsonValueKind.False
                ? installedValue.GetBoolean()
                : null;
            var extra = new List<string>();
            foreach (var property in item.EnumerateObject())
            {
                if (property.Name is "name" or "installed")
                {
                    continue;
                }

                if (property.Value.ValueKind is JsonValueKind.String or JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False)
                {
                    extra.Add(property.Name + ": " + property.Value);
                }

                if (extra.Count == 4)
                {
                    break;
                }
            }

            rows.Add(new ModelRow(name, installed, string.Join(" · ", extra)));
        }

        return rows;
    }

    private sealed class LiveJob
    {
        public required string Id { get; init; }
        public required string Kind { get; init; }
        public required string Display { get; init; }
        public required string Tag { get; init; }
        public int? Port { get; init; }
        public required string Host { get; init; }
        public Process? Process { get; set; }
        public string Output { get; set; } = "";
        public int? ExitCode { get; set; }

        public JobSnapshot Snapshot()
        {
            var running = ExitCode is null;
            return new JobSnapshot(Id, Kind, Display, Tag, Port, Host, running, ExitCode, Output.Length > 8000 ? Output[^8000..] : Output);
        }
    }
}
