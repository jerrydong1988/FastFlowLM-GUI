using System.ComponentModel;

namespace FastFlowLM.Core;

public sealed class UiStrings : INotifyPropertyChanged
{
    public UiStrings(string language)
    {
        Language = language == TextCatalog.Chinese ? TextCatalog.Chinese : TextCatalog.English;
    }

    public event PropertyChangedEventHandler? PropertyChanged;

    public string Language { get; private set; }

    public void SetLanguage(string language)
    {
        var next = language == TextCatalog.Chinese ? TextCatalog.Chinese : TextCatalog.English;
        if (next == Language)
        {
            return;
        }

        Language = next;
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(string.Empty));
    }

    public string Explain(FlmException exception)
    {
        var key = exception.Code switch
        {
            "not-installed" => "notInstalledAction",
            "bad-tag" => "badTag",
            "bad-port" => "badPort",
            "bad-host" => "badHost",
            "bad-filter" => "badFilter",
            "busy-pull" => "busyPull",
            "busy-serve" => "busyServe",
            _ => "",
        };
        return key.Length == 0 ? exception.Message : TextCatalog.T(Language, key);
    }

    public string Eyebrow => S("eyebrow");
    public string Title => S("title");
    public string LangZh => S("langZh");
    public string LangEn => S("langEn");
    public string Refresh => S("refresh");
    public string Installed => S("installed");
    public string NotInstalled => S("notInstalled");
    public string ServerRunning => S("serverRunning");
    public string ServerStopped => S("serverStopped");
    public string NpuNotAssumed => S("npuNotAssumed");
    public string VersionMissing => S("versionMissing");
    public string VersionUnavailable => S("versionUnavailable");
    public string PathMissing => S("pathMissing");
    public string NpuNotQueried => S("npuNotQueried");
    public string NpuUnchecked => S("npuUnchecked");
    public string NpuFailed => S("npuFailed");
    public string NpuStackOk => S("npuStackOk");
    public string CheckNpu => S("checkNpu");
    public string ValidateRunning => S("validateRunning");
    public string InstallHeading => S("installHeading");
    public string InstallSummary => S("installSummary");
    public string ChainNote => S("chainNote");
    public string MsiLabel => S("msiLabel");
    public string Models => S("models");
    public string Filter => S("filter");
    public string FilterInstalled => S("filterInstalled");
    public string FilterAll => S("filterAll");
    public string FilterNot => S("filterNot");
    public string NoModels => S("noModels");
    public string ModelsNeedFlm => S("modelsNeedFlm");
    public string ListNotJson => S("listNotJson");
    public string Download => S("download");
    public string ModelTag => S("modelTag");
    public string Force => S("force");
    public string Modelscope => S("modelscope");
    public string StartDownload => S("startDownload");
    public string CancelDownload => S("cancelDownload");
    public string Server => S("server");
    public string Port => S("port");
    public string HostFixed => S("hostFixed");
    public string StartServer => S("startServer");
    public string StopServer => S("stopServer");
    public string LoadedModels => S("loadedModels");
    public string PsHint => S("psHint");
    public string NoServer => S("noServer");
    public string ServerStarted => S("serverStarted");
    public string Remove => S("remove");
    public string CommandsHeading => S("commandsHeading");
    public string CommandsBody => S("commandsBody");
    public string RunNote => S("runNote");
    public string SetupTitle => S("setupTitle");
    public string SetupSubtitle => S("setupSubtitle");
    public string SetupInstall => S("setupInstall");
    public string SetupClose => S("setupClose");
    public string SetupLaunch => S("setupLaunch");
    public string SetupChain => S("setupChain");
    public string SetupUrl => S("setupUrl");
    public string NavStatus => S("navStatus");
    public string NavModels => S("navModels");
    public string NavServer => S("navServer");
    public string NotInstalledTitle => S("notInstalledTitle");
    public string InstallLead => S("installLead");
    public string OpenSetup => S("openSetup");
    public string PathLabel => S("pathLabel");
    public string ServerStateLabel => S("serverStateLabel");
    public string StoppedWord => S("stoppedWord");
    public string RunningWord => S("runningWord");
    public string NotRunningTitle => S("notRunningTitle");
    public string RunningTitle => S("runningTitle");
    public string ChooseTag => S("chooseTag");
    public string More => S("more");
    public string RailMissing => S("railMissing");
    public string SelectModel => S("selectModel");
    public string RunStays => S("runStays");
    public IReadOnlyList<string> InstallSteps => TextCatalog.InstallSteps(Language);

    public string FormatRemove(string tag) => string.Format(TextCatalog.T(Language, "confirmRemove"), tag);

    public string StopDetail(string kind) =>
        TextCatalog.T(Language, kind == "pull" ? "noPull" : "noServeStop");

    private string S(string key) => TextCatalog.T(Language, key);
}
