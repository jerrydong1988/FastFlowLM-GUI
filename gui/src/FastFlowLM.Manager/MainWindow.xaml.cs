using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using FastFlowLM.Core;

namespace FastFlowLM.Manager;

public partial class MainWindow : Window
{
    private readonly AppSettings _settings;
    private readonly UiStrings _text;
    private readonly FlmClient _client = new();
    private readonly DispatcherTimer _timer;
    private readonly bool _ready;
    private FlmStatus? _status;
    private ModelListResult? _models;
    private string? _npuNote;
    private int _refreshing;

    public MainWindow(AppSettings settings, UiStrings text)
    {
        _settings = settings;
        _text = text;
        InitializeComponent();
        DataContext = _text;
        FilterBox.ItemsSource = new[] { "installed", "all", "not-installed" };
        FilterBox.SelectedIndex = 0;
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
        _timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(4) };
        _timer.Tick += async (_, _) => await RefreshAsync();
        Loaded += async (_, _) => await RefreshAsync();
        _timer.Start();
        UpdatePreviews();
    }

    protected override void OnClosed(EventArgs e)
    {
        _timer.Stop();
        _client.StopAll();
        _client.Dispose();
        base.OnClosed(e);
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
        Render();
        UpdatePreviews();
    }

    private async void Refresh_Click(object sender, RoutedEventArgs e) => await RefreshAsync();

    private async void Filter_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_ready)
        {
            await RefreshAsync();
        }
    }

    private async void Validate_Click(object sender, RoutedEventArgs e)
    {
        ValidateOutput.Text = _text.ValidateRunning;
        try
        {
            var result = await _client.ValidateAsync();
            _npuNote = result.Ok ? _text.NpuStackOk : _text.NpuFailed;
            ValidateOutput.Text = _npuNote + Environment.NewLine + Environment.NewLine + result.Output;
            NpuText.Text = _npuNote;
        }
        catch (FlmException ex)
        {
            ValidateOutput.Text = _text.Explain(ex);
        }
    }

    private async void Pull_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            var job = _client.StartPull(PullTag.Text.Trim(), ForceBox.IsChecked == true, ModelScopeBox.IsChecked == true);
            PullLog.Text = job.Display;
            await RefreshAsync();
        }
        catch (FlmException ex)
        {
            PullLog.Text = _text.Explain(ex);
        }
    }

    private async void CancelPull_Click(object sender, RoutedEventArgs e)
    {
        var stopped = _client.Stop("pull");
        PullLog.Text = stopped ? TextCatalog.T(_text.Language, "stopped") : _text.StopDetail("pull");

        await RefreshAsync();
    }

    private async void Serve_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            if (!int.TryParse(ServePort.Text.Trim(), out var port))
            {
                throw new FlmException("bad-port", "Invalid port.");
            }

            var job = _client.StartServe(ServeTag.Text.Trim(), port, "127.0.0.1");
            ServeLog.Text = job.Display;
            await RefreshAsync();
        }
        catch (FlmException ex)
        {
            ServeLog.Text = _text.Explain(ex);
        }
    }

    private async void StopServe_Click(object sender, RoutedEventArgs e)
    {
        var stopped = _client.Stop("serve");
        ServeLog.Text = stopped ? TextCatalog.T(_text.Language, "stopped") : _text.StopDetail("serve");
        await RefreshAsync();
    }

    private async void Remove_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button { Tag: string tag })
        {
            return;
        }

        if (MessageBox.Show(_text.FormatRemove(tag), _text.Title, MessageBoxButton.OKCancel, MessageBoxImage.Warning) != MessageBoxResult.OK)
        {
            return;
        }

        try
        {
            var result = await _client.RemoveAsync(tag);
            PullLog.Text = result.Display + Environment.NewLine + result.Output;
            await RefreshAsync();
        }
        catch (FlmException ex)
        {
            PullLog.Text = _text.Explain(ex);
        }
    }

    private void Preview_Changed(object sender, RoutedEventArgs e) => UpdatePreviews();

    private async Task RefreshAsync()
    {
        if (Interlocked.Exchange(ref _refreshing, 1) == 1)
        {
            return;
        }

        try
        {
            _status = await _client.GetStatusAsync();
            if (_status.Installed && FilterBox.SelectedItem is string filter)
            {
                _models = await _client.ListAsync(filter);
            }
            else
            {
                _models = null;
            }

            var ps = await _client.ReadPsAsync();
            Render();
            var pull = _client.Latest("pull");
            var serve = _client.Latest("serve");
            if (pull is not null)
            {
                PullLog.Text = pull.Display + Environment.NewLine + (pull.Running ? "running" : "exit " + pull.ExitCode) + Environment.NewLine + pull.Output;
            }

            if (serve is not null)
            {
                ServeLog.Text = serve.Display + Environment.NewLine + (serve.Running ? "running" : "exit " + serve.ExitCode) + Environment.NewLine + serve.Output;
            }

            PsLog.Text = ps.Error is null ? ps.Body : TextCatalog.T(_text.Language, ps.Error);
            if (ps.Error is not null && ps.Body.Length > 0)
            {
                PsLog.Text += Environment.NewLine + ps.Body;
            }
        }
        catch (FlmException ex)
        {
            VersionText.Text = _text.Explain(ex);
        }
        finally
        {
            Interlocked.Exchange(ref _refreshing, 0);
        }
    }

    private void Render()
    {
        var installed = _status?.Installed == true;
        var running = _status?.ServerRunning == true;
        InstallBadge.Background = installed ? new SolidColorBrush(Color.FromRgb(229, 244, 234)) : new SolidColorBrush(Color.FromRgb(253, 232, 230));
        InstallBadgeText.Foreground = installed ? new SolidColorBrush(Color.FromRgb(31, 107, 58)) : new SolidColorBrush(Color.FromRgb(141, 29, 24));
        InstallBadgeText.Text = installed ? _text.Installed : _text.NotInstalled;
        ServerBadge.Background = running ? new SolidColorBrush(Color.FromRgb(229, 244, 234)) : new SolidColorBrush(Color.FromRgb(253, 232, 230));
        ServerBadgeText.Foreground = running ? new SolidColorBrush(Color.FromRgb(31, 107, 58)) : new SolidColorBrush(Color.FromRgb(141, 29, 24));
        ServerBadgeText.Text = running ? _text.ServerRunning : _text.ServerStopped;
        VersionText.Text = _status is null
            ? ""
            : _status.Installed
                ? (_status.Version is null ? _text.VersionUnavailable : "flm " + _status.Version)
                : _text.VersionMissing;
        PathText.Text = _status?.Path ?? _text.PathMissing;
        NpuText.Text = _npuNote ?? (_status is null ? "" : TextCatalog.T(_text.Language, _status.NpuDetail));
        ServerText.Text = running && _status?.ServerDisplay is not null
            ? _text.ServerStarted + " " + _status.ServerDisplay
            : _text.NoServer;
        InstallPanel.Visibility = installed ? Visibility.Collapsed : Visibility.Visible;
        ValidateButton.IsEnabled = installed;
        PullButton.IsEnabled = installed;
        ServeButton.IsEnabled = installed;
        PullCancel.IsEnabled = _client.Latest("pull")?.Running == true;
        ServeStop.IsEnabled = running;
        if (!installed)
        {
            ModelEmpty.Text = _text.ModelsNeedFlm;
            ModelEmpty.Visibility = Visibility.Visible;
            ModelList.ItemsSource = null;
            return;
        }

        if (_models is null)
        {
            return;
        }

        if (_models.Format != "json")
        {
            ModelEmpty.Text = _text.ListNotJson;
            ModelEmpty.Visibility = Visibility.Visible;
            ModelList.ItemsSource = null;
            PullLog.Text = _models.Text;
            return;
        }

        if (_models.Models.Count == 0)
        {
            ModelEmpty.Text = _text.NoModels;
            ModelEmpty.Visibility = Visibility.Visible;
            ModelList.ItemsSource = null;
            return;
        }

        ModelEmpty.Visibility = Visibility.Collapsed;
        ModelList.ItemsSource = _models.Models.Select(row => new ModelItem
        {
            Name = row.Name,
            State = row.Installed == true ? _text.FilterInstalled : row.Installed == false ? _text.FilterNot : "",
            Extra = row.Extra,
            RemoveLabel = _text.Remove,
            RemoveVisibility = row.Installed == true ? Visibility.Visible : Visibility.Collapsed,
        }).ToList();
    }

    private void UpdatePreviews()
    {
        if (PullPreview is null || ServePreview is null)
        {
            return;
        }

        var pullTag = string.IsNullOrWhiteSpace(PullTag.Text) ? "<tag>" : PullTag.Text.Trim();
        var pull = "flm pull " + pullTag;
        if (ForceBox.IsChecked == true)
        {
            pull += " --force";
        }

        if (ModelScopeBox.IsChecked == true)
        {
            pull += " --modelscope 1";
        }

        PullPreview.Text = pull;
        var serveTag = string.IsNullOrWhiteSpace(ServeTag.Text) ? "<tag>" : ServeTag.Text.Trim();
        var port = string.IsNullOrWhiteSpace(ServePort.Text) ? "52625" : ServePort.Text.Trim();
        ServePreview.Text = "flm serve " + serveTag + " --host 127.0.0.1 --port " + port;
    }
}

public sealed class ModelItem
{
    public required string Name { get; init; }
    public required string State { get; init; }
    public required string Extra { get; init; }
    public required string RemoveLabel { get; init; }
    public Visibility RemoveVisibility { get; init; }
}
