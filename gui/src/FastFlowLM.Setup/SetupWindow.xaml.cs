using System.Diagnostics;
using System.IO;
using System.IO.Compression;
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
        Append(TextCatalog.T(_text.Language, "setupExtract") + " " + destination);
        Append(TextCatalog.T(_text.Language, "setupDownload"));
        if (_dryRun)
        {
            return;
        }

        var managerZip = Assembly.GetExecutingAssembly().GetManifestResourceStream("manager.zip");
        var flmZip = Assembly.GetExecutingAssembly().GetManifestResourceStream("flm.zip");
        if (managerZip is null || flmZip is null)
        {
            managerZip?.Dispose();
            flmZip?.Dispose();
            Append(TextCatalog.T(_text.Language, "setupNoPayload"));
            return;
        }

        if (Directory.Exists(destination))
        {
            Directory.Delete(destination, recursive: true);
        }

        Directory.CreateDirectory(destination);
        using (managerZip)
        {
            ExtractZip(managerZip, destination);
        }

        var flmDir = Path.Combine(destination, "flm");
        Directory.CreateDirectory(flmDir);
        using (flmZip)
        {
            ExtractZip(flmZip, flmDir);
        }

        _managerExe = Path.Combine(destination, "FastFlowLM-Manager.exe");
        CreateShortcut(_managerExe);
        var bundled = Path.Combine(flmDir, "flm.exe");
        Append(File.Exists(bundled)
            ? TextCatalog.T(_text.Language, "setupDone")
            : TextCatalog.T(_text.Language, "setupFailed"));
        LaunchButton.IsEnabled = File.Exists(_managerExe) && File.Exists(bundled);
    }

    private static void ExtractZip(Stream payload, string destination)
    {
        using var archive = new ZipArchive(payload, ZipArchiveMode.Read, leaveOpen: true);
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
