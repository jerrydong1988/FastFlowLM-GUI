using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net.Http;
using System.Reflection;
using System.Windows;
using FastFlowLM.Core;

namespace FastFlowLM.Setup;

public partial class SetupWindow : Window
{
    private readonly AppSettings _settings;
    private readonly UiStrings _text;
    private readonly bool _dryRun;
    private readonly bool _ready;
    private string? _managerExe;

    public SetupWindow(AppSettings settings, UiStrings text, bool dryRun)
    {
        _settings = settings;
        _text = text;
        _dryRun = dryRun;
        InitializeComponent();
        DataContext = _text;
        if (text.Language == TextCatalog.Chinese)
        {
            LangZh.IsChecked = true;
        }
        else
        {
            LangEn.IsChecked = true;
        }

        LangZh.Checked += (_, _) => SwitchLanguage(TextCatalog.Chinese);
        LangEn.Checked += (_, _) => SwitchLanguage(TextCatalog.English);
        _ready = true;
        if (_dryRun)
        {
            Log.Text = "dry-run";
        }
    }

    private void SwitchLanguage(string language)
    {
        if (!_ready || _text.Language == language)
        {
            return;
        }

        _text.SetLanguage(language);
        _settings.Language = language;
        _settings.Save();
    }

    private async void Install_Click(object sender, RoutedEventArgs e)
    {
        InstallButton.IsEnabled = false;
        try
        {
            await InstallAsync();
        }
        catch (Exception ex)
        {
            Append(TextCatalog.T(_text.Language, "setupFailed"));
            Append(ex.Message);
        }
        finally
        {
            InstallButton.IsEnabled = true;
        }
    }

    private async Task InstallAsync()
    {
        var destination = FlmCommand.ManagerDirectory();
        var msiArgs = FlmCommand.MsiexecArguments(Path.Combine(Path.GetTempPath(), "flm-setup.msi"));
        Append(TextCatalog.T(_text.Language, "setupExtract") + " " + destination);
        Append("msiexec " + string.Join(" ", msiArgs));
        Append(FlmCommand.OfficialMsiUrl);
        if (_dryRun)
        {
            return;
        }

        using var payload = Assembly.GetExecutingAssembly().GetManifestResourceStream("manager.zip");
        if (payload is null)
        {
            Append(TextCatalog.T(_text.Language, "setupNoPayload"));
            return;
        }

        if (Directory.Exists(destination))
        {
            Directory.Delete(destination, recursive: true);
        }

        Directory.CreateDirectory(destination);
        using (var archive = new ZipArchive(payload, ZipArchiveMode.Read))
        {
            foreach (var entry in archive.Entries)
            {
                if (string.IsNullOrEmpty(entry.Name))
                {
                    continue;
                }

                if (!FlmCommand.IsInsideDirectory(destination, entry.FullName))
                {
                    throw new InvalidDataException(entry.FullName);
                }

                var target = Path.GetFullPath(Path.Combine(destination, entry.FullName));
                Directory.CreateDirectory(Path.GetDirectoryName(target)!);
                entry.ExtractToFile(target, overwrite: true);
            }
        }

        _managerExe = Path.Combine(destination, "FastFlowLM-Manager.exe");
        CreateShortcut(_managerExe);
        Append(TextCatalog.T(_text.Language, "setupDownload"));
        var msi = Path.Combine(Path.GetTempPath(), "flm-setup-" + Guid.NewGuid().ToString("N") + ".msi");
        using (var http = new HttpClient())
        {
            http.DefaultRequestHeaders.UserAgent.ParseAdd("FastFlowLM-Manager-Setup");
            http.Timeout = TimeSpan.FromMinutes(20);
            await using var input = await http.GetStreamAsync(FlmCommand.OfficialMsiUrl);
            await using var output = File.Create(msi);
            await input.CopyToAsync(output);
        }

        Append(TextCatalog.T(_text.Language, "setupMsiexec"));
        var info = new ProcessStartInfo
        {
            FileName = "msiexec.exe",
            UseShellExecute = false,
        };
        foreach (var arg in FlmCommand.MsiexecArguments(msi))
        {
            info.ArgumentList.Add(arg);
        }

        using var process = Process.Start(info) ?? throw new InvalidOperationException("msiexec");
        await process.WaitForExitAsync();
        try
        {
            File.Delete(msi);
        }
        catch (IOException)
        {
        }

        var ok = process.ExitCode is 0 or 3010;
        Append(string.Format(TextCatalog.T(_text.Language, ok ? "setupDone" : "setupFailed"), process.ExitCode));
        if (!ok && process.ExitCode != 0)
        {
            Append("msiexec " + process.ExitCode);
        }

        LaunchButton.IsEnabled = File.Exists(_managerExe);
    }

    private static void CreateShortcut(string target)
    {
        var menu = Environment.GetFolderPath(Environment.SpecialFolder.CommonPrograms);
        var link = Path.Combine(menu, "FastFlowLM Manager.lnk");
        var shellType = Type.GetTypeFromProgID("WScript.Shell");
        if (shellType is null)
        {
            return;
        }

        dynamic shell = Activator.CreateInstance(shellType)!;
        dynamic shortcut = shell.CreateShortcut(link);
        shortcut.TargetPath = target;
        shortcut.WorkingDirectory = Path.GetDirectoryName(target);
        shortcut.Save();
    }

    private void Launch_Click(object sender, RoutedEventArgs e)
    {
        if (_managerExe is not null && File.Exists(_managerExe))
        {
            Process.Start(new ProcessStartInfo { FileName = _managerExe, UseShellExecute = true });
        }
    }

    private void Close_Click(object sender, RoutedEventArgs e) => Close();

    private void Append(string line)
    {
        Log.AppendText(line + Environment.NewLine);
        Log.ScrollToEnd();
    }
}
