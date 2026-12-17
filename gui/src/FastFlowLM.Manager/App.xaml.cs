using System.Windows;
using FastFlowLM.Core;

namespace FastFlowLM.Manager;

public partial class App : Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var settings = AppSettings.Load();
        var text = new UiStrings(settings.Language);
        var window = new MainWindow(settings, text);
        MainWindow = window;
        window.Show();
    }
}
