using System.Diagnostics;
using System.IO;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;
using FastFlowLM.Core;

namespace FastFlowLM.Manager;

public partial class MainWindow : Window
{
    private enum Screen
    {
        Status,
        Models,
        Server,
    }

    private readonly AppSettings _settings;
    private readonly UiStrings _text;
    private readonly FlmClient _client = new();
    private readonly DispatcherTimer _timer;
    private readonly bool _ready;
    private Screen _screen = Screen.Status;
    private string _filter = "installed";
    private string? _selectedTag;
    private FlmStatus? _status;
    private ModelListResult? _models;
    private string? _npuNote;
    private string _log = "";
    private string _notes = "";
    private bool _dotShown;
    private int _refreshing;

    public MainWindow(AppSettings settings, UiStrings text)
    {
        _settings = settings;
        _text = text;
        InitializeComponent();
        DataContext = _text;
        ApplyLanguageChrome();
        _ready = true;
        Show(Screen.Status);
        _timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(4) };
        _timer.Tick += async (_, _) => await RefreshAsync();
        Loaded += async (_, _) => await RefreshAsync();
        _timer.Start();
    }

    protected override void OnClosed(EventArgs e)
    {
        _timer.Stop();
        _client.StopAll();
        _client.Dispose();
        base.OnClosed(e);
    }

    private void LangZh_Click(object sender, RoutedEventArgs e) => SwitchLanguage(TextCatalog.Chinese);

    private void LangEn_Click(object sender, RoutedEventArgs e) => SwitchLanguage(TextCatalog.English);

    private void NavStatus_Click(object sender, RoutedEventArgs e) => Show(Screen.Status);

    private void NavModels_Click(object sender, RoutedEventArgs e) => Show(Screen.Models);

    private void NavServer_Click(object sender, RoutedEventArgs e) => Show(Screen.Server);

    private void FilterInstalled_Click(object sender, RoutedEventArgs e) => SetFilter("installed");

    private void FilterAll_Click(object sender, RoutedEventArgs e) => SetFilter("all");

    private void FilterNot_Click(object sender, RoutedEventArgs e) => SetFilter("not-installed");

    private async void SetFilter(string filter)
    {
        if (!_ready || _filter == filter)
        {
            PaintFilter();
            return;
        }

        _filter = filter;
        PaintFilter();
        await RefreshAsync();
    }

    private void SwitchLanguage(string language)
    {
        if (!_ready || _text.Language == language)
        {
            ApplyLanguageChrome();
            return;
        }

        _text.SetLanguage(language);
        _settings.Language = language;
        _settings.Save();
        ApplyLanguageChrome();
        Render();
    }

    private void Show(Screen screen)
    {
        _screen = screen;
        PaintRail();
        Render();
    }

    private async void Validate_Click(object sender, RoutedEventArgs e)
    {
        NpuResult.Text = _text.ValidateRunning;
        try
        {
            var result = await _client.ValidateAsync();
            _npuNote = result.Ok ? _text.NpuStackOk : _text.NpuFailed;
            if (!string.IsNullOrWhiteSpace(result.Output))
            {
                _npuNote += Environment.NewLine + result.Output.Trim();
            }

            NpuResult.Text = _npuNote;
        }
        catch (FlmException ex)
        {
            NpuResult.Text = _text.Explain(ex);
        }
    }

    private void OpenSetup_Click(object sender, RoutedEventArgs e)
    {
        var beside = Path.Combine(AppContext.BaseDirectory, "FastFlowLM-Setup.exe");
        if (File.Exists(beside))
        {
            Process.Start(new ProcessStartInfo { FileName = beside, UseShellExecute = true });
            return;
        }

        MessageBox.Show(FlmCommand.OfficialMsiUrl, _text.OpenSetup, MessageBoxButton.OK, MessageBoxImage.Information);
    }

    private async void Download_Click(object sender, RoutedEventArgs e)
    {
        if (_selectedTag is null)
        {
            return;
        }

        try
        {
            var job = _client.StartPull(_selectedTag, ForceBox.IsChecked == true, ModelScopeBox.IsChecked == true);
            Note(job.Display);
            await RefreshAsync();
        }
        catch (FlmException ex)
        {
            Note(_text.Explain(ex));
        }
    }

    private async void CancelDownload_Click(object sender, RoutedEventArgs e)
    {
        var stopped = _client.Stop("pull");
        Note(stopped ? TextCatalog.T(_text.Language, "stopped") : _text.StopDetail("pull"));
        await RefreshAsync();
    }

    private void RememberAndOpenServer_Click(object sender, RoutedEventArgs e) => Show(Screen.Server);

    private async void Remove_Click(object sender, RoutedEventArgs e)
    {
        if (_selectedTag is null)
        {
            return;
        }

        if (MessageBox.Show(_text.FormatRemove(_selectedTag), "FastFlowLM", MessageBoxButton.OKCancel, MessageBoxImage.Warning) != MessageBoxResult.OK)
        {
            return;
        }

        try
        {
            var result = await _client.RemoveAsync(_selectedTag);
            Note(result.Display + Environment.NewLine + result.Output);
            await RefreshAsync();
        }
        catch (FlmException ex)
        {
            Note(_text.Explain(ex));
        }
    }

    private async void StartServer_Click(object sender, RoutedEventArgs e)
    {
        if (string.IsNullOrWhiteSpace(_selectedTag))
        {
            ChooseTagText.Visibility = Visibility.Visible;
            return;
        }

        try
        {
            if (!int.TryParse(PortBox.Text.Trim(), out var port))
            {
                throw new FlmException("bad-port", "Invalid port.");
            }

            var job = _client.StartServe(_selectedTag, port, "127.0.0.1");
            Note(job.Display);
            await RefreshAsync();
        }
        catch (FlmException ex)
        {
            Note(_text.Explain(ex));
        }
    }

    private async void StopServer_Click(object sender, RoutedEventArgs e)
    {
        var stopped = _client.Stop("serve");
        Note(stopped ? TextCatalog.T(_text.Language, "stopped") : _text.StopDetail("serve"));
        await RefreshAsync();
    }

    private void ModelList_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (ModelList.SelectedItem is ModelItem item)
        {
            _selectedTag = item.Name;
        }

        PaintInspector();
    }

    private async Task RefreshAsync()
    {
        if (Interlocked.Exchange(ref _refreshing, 1) == 1)
        {
            return;
        }

        try
        {
            _status = await _client.GetStatusAsync();
            if (_status.Installed)
            {
                _models = await _client.ListAsync(_filter);
            }
            else
            {
                _models = null;
            }

            var pull = _client.Latest("pull");
            var serve = _client.Latest("serve");
            var ps = await _client.ReadPsAsync();
            _log = CombineLog(JoinLog(pull, serve), _notes);
            if (ps.ServerRunning)
            {
                LoadedText.Text = ps.Error is null ? ps.Body : TextCatalog.T(_text.Language, ps.Error);
            }

            Render();
        }
        catch (FlmException ex)
        {
            Note(_text.Explain(ex));
        }
        finally
        {
            Interlocked.Exchange(ref _refreshing, 0);
        }
    }

    private void Render()
    {
        var installed = _status?.Installed == true;
        var running = _client.Latest("serve")?.Running == true;
        RailFooter.Text = installed
            ? "flm " + (_status?.Version ?? "")
            : _text.RailMissing;
        UpdateDot(running);

        var showInstall = !installed;
        InstallScreen.Visibility = showInstall ? Visibility.Visible : Visibility.Collapsed;
        StatusScreen.Visibility = !showInstall && _screen == Screen.Status ? Visibility.Visible : Visibility.Collapsed;
        ModelsScreen.Visibility = !showInstall && _screen == Screen.Models ? Visibility.Visible : Visibility.Collapsed;
        ServerScreen.Visibility = !showInstall && _screen == Screen.Server ? Visibility.Visible : Visibility.Collapsed;

        if (!showInstall && _screen == Screen.Status)
        {
            StatusTitle.Text = _status?.Version is null ? _text.VersionUnavailable : "flm " + _status.Version;
            PathValue.Text = _status?.Path ?? _text.PathMissing;
            var serve = _client.Latest("serve");
            ServerValue.Text = running
                ? _text.RunningWord + (serve?.Port is int port ? "  " + port : "")
                : _text.StoppedWord;
            if (!string.IsNullOrEmpty(_npuNote))
            {
                NpuResult.Text = _npuNote;
            }
        }

        if (!showInstall && _screen == Screen.Models)
        {
            RenderModels();
        }

        if (!showInstall && _screen == Screen.Server)
        {
            RenderServer(running);
        }

        LogBox.Text = _log;
        LogBox.ScrollToEnd();
    }

    private void RenderModels()
    {
        PaintFilter();
        if (_models is null)
        {
            return;
        }

        if (_models.Format != "json")
        {
            ModelEmpty.Text = _text.ListNotJson + Environment.NewLine + _models.Text;
            ModelEmpty.Visibility = Visibility.Visible;
            ModelList.ItemsSource = null;
            return;
        }

        if (_models.Models.Count == 0)
        {
            ModelEmpty.Text = _text.NoModels;
            ModelEmpty.Visibility = Visibility.Visible;
            ModelList.ItemsSource = null;
            PaintInspector();
            return;
        }

        ModelEmpty.Visibility = Visibility.Collapsed;
        var pulling = _client.Latest("pull");
        var items = _models.Models.Select(row => new ModelItem
        {
            Name = row.Name,
            State = row.Installed == true ? _text.FilterInstalled : row.Installed == false ? _text.FilterNot : "",
            Extra = row.Extra,
            Installed = row.Installed == true,
            StateBrush = row.Installed == true ? Freeze(Color.FromRgb(14, 122, 61)) : Freeze(Color.FromRgb(92, 107, 122)),
            BarVisibility = pulling?.Running == true && pulling.Tag == row.Name ? Visibility.Visible : Visibility.Collapsed,
        }).ToList();
        ModelList.ItemsSource = items;
        var match = items.FirstOrDefault(item => item.Name == _selectedTag) ?? items[0];
        _selectedTag = match.Name;
        ModelList.SelectedItem = match;
        PaintInspector();
    }

    private void RenderServer(bool running)
    {
        var serve = _client.Latest("serve");
        ServerTitle.Text = running ? _text.RunningTitle : _text.NotRunningTitle;
        var hasTag = !string.IsNullOrWhiteSpace(_selectedTag);
        ChooseTagText.Visibility = hasTag || running ? Visibility.Collapsed : Visibility.Visible;
        ServerCommand.Text = running
            ? serve?.Display ?? ""
            : hasTag ? _selectedTag! : "";
        PortBlock.Visibility = running ? Visibility.Collapsed : Visibility.Visible;
        StopButton.Visibility = running ? Visibility.Visible : Visibility.Collapsed;
        if (!running)
        {
            LoadedText.Text = "";
        }
    }

    private void PaintInspector()
    {
        var item = ModelList.SelectedItem as ModelItem;
        var has = item is not null;
        InspectorHint.Visibility = has ? Visibility.Collapsed : Visibility.Visible;
        InspectorActions.Visibility = has ? Visibility.Visible : Visibility.Collapsed;
        InspectorTag.Text = item?.Name ?? "";
        InspectorExtra.Text = item?.Extra ?? "";
        RemoveButton.Visibility = item?.Installed == true ? Visibility.Visible : Visibility.Collapsed;
        var pulling = _client.Latest("pull");
        var thisPull = pulling?.Running == true && pulling.Tag == item?.Name;
        DownloadButton.Visibility = thisPull ? Visibility.Collapsed : Visibility.Visible;
        CancelDownloadButton.Visibility = thisPull ? Visibility.Visible : Visibility.Collapsed;
    }

    private void PaintRail()
    {
        PaintRailButton(NavStatus, _screen == Screen.Status);
        PaintRailButton(NavModels, _screen == Screen.Models);
        PaintRailButton(NavServer, _screen == Screen.Server);
    }

    private static void PaintRailButton(Button button, bool selected)
    {
        button.FontWeight = selected ? FontWeights.SemiBold : FontWeights.Regular;
        button.BorderBrush = selected ? Freeze(Color.FromRgb(15, 108, 189)) : Brushes.Transparent;
        button.Background = selected ? Freeze(Color.FromRgb(22, 40, 64)) : Brushes.Transparent;
    }

    private void PaintFilter()
    {
        PaintSegment(FilterInstalled, _filter == "installed", left: true, right: false);
        PaintSegment(FilterAll, _filter == "all", left: false, right: false);
        PaintSegment(FilterNot, _filter == "not-installed", left: false, right: true);
    }

    private void ApplyLanguageChrome()
    {
        PaintSegment(LangZh, _text.Language == TextCatalog.Chinese, left: true, right: false);
        PaintSegment(LangEn, _text.Language == TextCatalog.English, left: false, right: true);
        PaintFilter();
        PaintRail();
    }

    private static void PaintSegment(Button button, bool selected, bool left, bool right)
    {
        button.Background = selected ? Freeze(Color.FromRgb(27, 40, 52)) : Brushes.White;
        button.Foreground = selected ? Brushes.White : Freeze(Color.FromRgb(27, 40, 52));
        button.BorderBrush = Freeze(Color.FromRgb(227, 232, 238));
        button.BorderThickness = new Thickness(1);
        button.Margin = new Thickness(left ? 0 : -1, 0, 0, 0);
    }

    private void UpdateDot(bool running)
    {
        if (running && !_dotShown)
        {
            ServerDot.Visibility = Visibility.Visible;
            ServerDot.BeginAnimation(OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(280)));
            _dotShown = true;
        }
        else if (!running)
        {
            ServerDot.BeginAnimation(OpacityProperty, null);
            ServerDot.Visibility = Visibility.Collapsed;
            _dotShown = false;
        }
    }

    private void Note(string line)
    {
        if (string.IsNullOrWhiteSpace(line))
        {
            return;
        }

        _notes = string.IsNullOrEmpty(_notes) ? line : _notes + Environment.NewLine + line;
        _log = CombineLog(JoinLog(_client.Latest("pull"), _client.Latest("serve")), _notes);
        LogBox.Text = _log;
        LogBox.ScrollToEnd();
    }

    private static string CombineLog(string jobs, string notes)
    {
        if (string.IsNullOrEmpty(jobs))
        {
            return notes;
        }

        return string.IsNullOrEmpty(notes) ? jobs : jobs + Environment.NewLine + Environment.NewLine + notes;
    }

    private static string JoinLog(JobSnapshot? pull, JobSnapshot? serve)
    {
        var parts = new List<string>();
        if (pull is not null)
        {
            parts.Add(pull.Display + Environment.NewLine + pull.Output);
        }

        if (serve is not null)
        {
            parts.Add(serve.Display + Environment.NewLine + serve.Output);
        }

        return string.Join(Environment.NewLine + Environment.NewLine, parts);
    }

    private static SolidColorBrush Freeze(Color color)
    {
        var brush = new SolidColorBrush(color);
        brush.Freeze();
        return brush;
    }
}

public sealed class ModelItem
{
    public required string Name { get; init; }
    public required string State { get; init; }
    public required string Extra { get; init; }
    public required bool Installed { get; init; }
    public required Brush StateBrush { get; init; }
    public Visibility BarVisibility { get; init; }
}
