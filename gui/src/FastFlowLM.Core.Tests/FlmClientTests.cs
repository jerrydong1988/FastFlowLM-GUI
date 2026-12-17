using System.Diagnostics;
using FastFlowLM.Core;
using Xunit;

namespace FastFlowLM.Core.Tests;

public sealed class FlmClientTests : IDisposable
{
    private readonly string _temp;
    private readonly string _fake;
    private readonly string? _oldBin;

    public FlmClientTests()
    {
        _oldBin = Environment.GetEnvironmentVariable("FLM_BIN");
        _temp = Path.Combine(Path.GetTempPath(), "flm-gui-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(_temp);
        _fake = Path.Combine(_temp, "flm.cmd");
        File.WriteAllText(_fake, """
            @echo off
            if /I "%~1"=="version" (
              echo {"version":"test-1","audio":false}
              exit /b 0
            )
            if /I "%~1"=="list" (
              echo {"models":[{"name":"llama3.2:1b","installed":true},{"name":"gemma3:4b","installed":false}]}
              exit /b 0
            )
            if /I "%~1"=="pull" (
              echo pull %~2
              exit /b 0
            )
            if /I "%~1"=="serve" (
              python -B -u -c "print('serving', flush=True); import time; time.sleep(30)"
              exit /b 0
            )
            if /I "%~1"=="remove" (
              echo removed %~2
              exit /b 0
            )
            if /I "%~1"=="validate" (
              echo {"stack":"missing"}
              exit /b 1
            )
            echo unexpected %*
            exit /b 2
            """);
        Environment.SetEnvironmentVariable("FLM_BIN", _fake);
    }

    public void Dispose()
    {
        Environment.SetEnvironmentVariable("FLM_BIN", _oldBin);
        try
        {
            Directory.Delete(_temp, recursive: true);
        }
        catch (IOException)
        {
        }
    }

    [Fact]
    public async Task MissingFlmDoesNotClaimNpu()
    {
        Environment.SetEnvironmentVariable("FLM_BIN", Path.Combine(_temp, "missing.exe"));
        using var client = new FlmClient();
        var status = await client.GetStatusAsync();
        Assert.False(status.Installed);
        Assert.False(status.NpuChecked);
        Assert.False(status.NpuRunning);
        var error = Assert.Throws<FlmException>(() => client.StartPull("llama3.2:1b", false, false));
        Assert.Equal("not-installed", error.Code);
    }

    [Fact]
    public async Task VersionAndModelsUseFakeFlm()
    {
        using var client = new FlmClient();
        var status = await client.GetStatusAsync();
        Assert.True(status.Installed);
        Assert.Equal("test-1", status.Version);
        Assert.False(status.NpuRunning);
        var models = await client.ListAsync("installed");
        Assert.Equal("json", models.Format);
        Assert.Equal("llama3.2:1b", models.Models[0].Name);
        Assert.True(models.Models[0].Installed);
    }

    [Fact]
    public void RejectsShellMetacharacters()
    {
        using var client = new FlmClient();
        var error = Assert.Throws<FlmException>(() => client.StartPull("llama3.2:1b & calc.exe", false, false));
        Assert.Equal("bad-tag", error.Code);
        var argv = FlmCommand.Build(_fake, ["pull", "llama3.2:1b", "--force"]);
        Assert.DoesNotContain("&", string.Join(" ", argv));
        Assert.Equal(["pull", "llama3.2:1b", "--force"], argv.TakeLast(3));
    }

    [Fact]
    public async Task PullCommandExits()
    {
        var argv = FlmCommand.Build(_fake, ["pull", "llama3.2:1b", "--force"]);
        using var process = new Process { StartInfo = FlmCommand.StartInfo(argv, false) };
        process.Start();
        process.StandardInput.Close();
        var stdout = process.StandardOutput.ReadToEndAsync();
        var stderr = process.StandardError.ReadToEndAsync();
        var finished = process.WaitForExit(3000);
        var text = finished ? await stdout : "timeout";
        var err = finished ? await stderr : "";
        Assert.True(finished, string.Join(" | ", argv) + " out=" + text + " err=" + err);
        Assert.Equal(0, process.ExitCode);
    }

    [Fact]
    public async Task PullServeStopAndRemove()
    {
        using var client = new FlmClient();
        var pull = client.StartPull("llama3.2:1b", force: true, modelscope: false);
        Assert.Contains("flm pull llama3.2:1b --force", pull.Display);
        var deadline = DateTime.UtcNow.AddSeconds(10);
        var snapshot = pull;
        while (snapshot.Running && DateTime.UtcNow < deadline)
        {
            await Task.Delay(100);
            snapshot = client.Latest("pull") ?? snapshot;
        }

        Assert.Equal(0, snapshot.ExitCode);
        Assert.Contains("llama3.2:1b", snapshot.Output);

        var serve = client.StartServe("llama3.2:1b", 52625, "127.0.0.1");
        Assert.Contains("--port 52625", serve.Display);
        deadline = DateTime.UtcNow.AddSeconds(10);
        var running = false;
        while (DateTime.UtcNow < deadline)
        {
            var current = client.Latest("serve");
            if (current?.Running == true)
            {
                running = true;
                break;
            }

            await Task.Delay(100);
        }

        Assert.True(running);
        Assert.True(client.Stop("serve"));
        deadline = DateTime.UtcNow.AddSeconds(10);
        while (DateTime.UtcNow < deadline)
        {
            if (client.Latest("serve")?.Running != true)
            {
                break;
            }

            await Task.Delay(100);
        }

        Assert.NotEqual(true, client.Latest("serve")?.Running);
        var removed = await client.RemoveAsync("gemma3:4b");
        Assert.True(removed.Ok);
        Assert.Contains("gemma3:4b", removed.Output);
    }

    [Fact]
    public async Task ValidateFailureDoesNotMarkNpuRunning()
    {
        using var client = new FlmClient();
        var result = await client.ValidateAsync();
        Assert.False(result.Ok);
        var status = await client.GetStatusAsync();
        Assert.False(status.NpuRunning);
    }
}

public sealed class CatalogAndInstallerTests
{
    [Fact]
    public void LanguagesShareKeys()
    {
        foreach (var key in TextCatalog.Keys)
        {
            Assert.False(string.IsNullOrWhiteSpace(TextCatalog.T(TextCatalog.Chinese, key)));
            Assert.False(string.IsNullOrWhiteSpace(TextCatalog.T(TextCatalog.English, key)));
        }

        Assert.Contains("32.0.203.311", string.Join(" ", TextCatalog.InstallSteps(TextCatalog.English)));
        Assert.Contains("WinSetup.ps1", string.Join(" ", TextCatalog.InstallSteps(TextCatalog.Chinese)));
        Assert.DoesNotContain("flm-setup.msi", string.Join(" ", TextCatalog.InstallSteps(TextCatalog.English)));
    }

    [Fact]
    public void SettingsRoundTrip()
    {
        var path = Path.Combine(Path.GetTempPath(), "flm-settings-" + Guid.NewGuid().ToString("N") + ".json");
        var settings = new AppSettings { Language = TextCatalog.English };
        settings.Save(path);
        var loaded = AppSettings.Load(path);
        Assert.Equal(TextCatalog.English, loaded.Language);
        File.Delete(path);
    }

    [Fact]
    public void MsiexecArgumentsStaySeparate()
    {
        var args = FlmCommand.MsiexecArguments(@"C:\Temp\flm-setup.msi");
        Assert.Equal(["/i", @"C:\Temp\flm-setup.msi", "/qn", "/norestart"], args);
        Assert.False(FlmCommand.IsInsideDirectory(@"C:\Program Files\FastFlowLM Manager", @"..\Windows\notepad.exe"));
        Assert.True(FlmCommand.IsInsideDirectory(@"C:\Program Files\FastFlowLM Manager", "FastFlowLM-Manager.exe"));
    }

    [Fact]
    public void LanguageSwitchRefreshesText()
    {
        var text = new UiStrings(TextCatalog.English);
        Assert.Equal("FastFlowLM Manager", text.Title);
        text.SetLanguage(TextCatalog.Chinese);
        Assert.Equal("FastFlowLM 管理器", text.Title);
        Assert.Contains("未查询 NPU", text.NpuNotQueried);
    }
}
