using System.Windows;
using FastFlowLM.Core;

namespace FastFlowLM.Setup;

public partial class App : Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var settings = AppSettings.Load();
        var text = new UiStrings(settings.Language);
        var window = new SetupWindow(settings, text, e.Args.Contains("--dry-run"));
        MainWindow = window;
        window.Show();
    }
}
