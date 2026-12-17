namespace FastFlowLM.Core;

public static class TextCatalog
{
    public const string Chinese = "zh";
    public const string English = "en";

    public static IReadOnlyCollection<string> Keys => Zh.Keys;

    public static string T(string language, string key)
    {
        var table = language == Chinese ? Zh : En;
        if (table.TryGetValue(key, out var value))
        {
            return value;
        }

        return En.TryGetValue(key, out var fallback) ? fallback : key;
    }

    public static IReadOnlyList<string> InstallSteps(string language)
    {
        if (language == Chinese)
        {
            return
            [
                "从 GitHub 最新发行版下载 flm-setup.msi。",
                "运行安装程序。若出现 SmartScreen，选择“更多信息”，然后“仍要运行”。",
                "在下载目录静默安装：.\\flm-setup.msi /qn",
                "安装 AMD NPU 驱动 32.0.203.311 或更高版本（任务管理器 → 性能 → NPU）。",
                "打开新的 PowerShell，使 flm 进入 PATH，然后刷新。",
            ];
        }

        return
        [
            "Download flm-setup.msi from the latest GitHub release.",
            "Run the installer. If SmartScreen appears, choose More info, then Run anyway.",
            "Silent install from the download folder: .\\flm-setup.msi /qn",
            "Install AMD NPU driver 32.0.203.311 or newer (Task Manager → Performance → NPU).",
            "Open a new PowerShell window so flm is on PATH, then refresh.",
        ];
    }

    private static readonly Dictionary<string, string> Zh = new()
    {
        ["eyebrow"] = "本机管理",
        ["title"] = "FastFlowLM 管理器",
        ["langZh"] = "中文",
        ["langEn"] = "English",
        ["refresh"] = "刷新",
        ["installed"] = "已安装 flm",
        ["notInstalled"] = "未安装 flm",
        ["serverRunning"] = "服务运行中",
        ["serverStopped"] = "服务已停止",
        ["npuNotAssumed"] = "未假定 NPU 正在运行",
        ["versionMissing"] = "未安装",
        ["versionUnavailable"] = "无法读取版本",
        ["pathMissing"] = "在 PATH 和 Program Files\\flm 中都没有找到 flm.exe。",
        ["npuNotQueried"] = "未安装 flm，因此没有查询 NPU。",
        ["npuUnchecked"] = "尚未检查 NPU。点击“检查 NPU”会运行 flm validate。这只检查软件栈，不表示有模型正在运行。",
        ["npuFailed"] = "flm validate 失败。不会把 NPU 报告为正在运行。",
        ["npuStackOk"] = "flm validate 退出码为 0。这是软件栈检查，不表示 NPU 上有模型正在运行。",
        ["checkNpu"] = "检查 NPU",
        ["validateRunning"] = "正在运行 flm validate --json …",
        ["installHeading"] = "安装 flm",
        ["installSummary"] = "flm 不在 PATH 上。Windows 安装包是官方的 flm-setup.msi。",
        ["chainNote"] = "FastFlowLM 安装程序会先装上这个管理器，再下载并运行官方 flm-setup.msi。本程序不重新打包 NPU 二进制。",
        ["msiLabel"] = "官方安装包",
        ["models"] = "模型",
        ["filter"] = "筛选",
        ["filterInstalled"] = "已安装",
        ["filterAll"] = "全部",
        ["filterNot"] = "未安装",
        ["noModels"] = "这个筛选下没有模型。填写标签后才会下载，例如 llama3.2:1b。",
        ["modelsNeedFlm"] = "安装 flm 之后才能列出模型。",
        ["listNotJson"] = "flm list 没有返回 JSON。",
        ["download"] = "下载",
        ["modelTag"] = "模型标签",
        ["force"] = "使用 --force 重新下载",
        ["modelscope"] = "从 ModelScope 下载（--modelscope）",
        ["startDownload"] = "开始下载",
        ["cancelDownload"] = "取消下载",
        ["server"] = "服务",
        ["port"] = "端口",
        ["hostFixed"] = "地址固定为 127.0.0.1。flm run 是交互式终端会话，此窗口只启动 flm serve。",
        ["startServer"] = "启动服务",
        ["stopServer"] = "停止服务",
        ["loadedModels"] = "已加载模型",
        ["psHint"] = "来自本窗口启动的服务上的 GET /api/ps。flm 没有 ps 或 stop 子命令。",
        ["noServer"] = "本窗口没有留下正在运行的 flm serve。",
        ["serverStarted"] = "本窗口已启动",
        ["remove"] = "移除",
        ["confirmRemove"] = "从本机模型目录移除 {0}？",
        ["commandsHeading"] = "此窗口调用的命令",
        ["commandsBody"] = "flm version --json；flm validate --json；flm list --json --filter；flm pull；flm serve --host 127.0.0.1 --port；flm remove。停止会结束本窗口启动的进程。",
        ["runNote"] = "终端对话不在这里启动：flm run <标签>",
        ["notInstalledAction"] = "未安装 flm，因此没有执行这个操作。",
        ["badTag"] = "模型标签应类似 llama3.2:1b（字母、数字、. _ : -）。",
        ["badPort"] = "端口必须是 1 到 65535 的整数。",
        ["badHost"] = "服务地址只能是 127.0.0.1。",
        ["badFilter"] = "筛选必须是 all、installed 或 not-installed。",
        ["busyPull"] = "已有一个下载在运行。",
        ["busyServe"] = "本窗口启动的服务已在运行。",
        ["noPull"] = "没有由本窗口启动的下载进程。",
        ["noServeStop"] = "没有由本窗口启动的服务进程。",
        ["stopped"] = "已停止本窗口启动的进程。",
        ["psDown"] = "flm serve 已启动，但 GET /api/ps 还没有响应。",
        ["psNone"] = "本窗口没有正在运行的 flm serve。",
        ["setupTitle"] = "安装 FastFlowLM",
        ["setupSubtitle"] = "一个安装程序：先安装管理器，再运行官方 FastFlowLM 安装包。",
        ["setupInstall"] = "安装",
        ["setupClose"] = "关闭",
        ["setupLaunch"] = "打开管理器",
        ["setupWorking"] = "正在安装…",
        ["setupExtract"] = "正在安装管理器…",
        ["setupDownload"] = "正在下载官方 flm-setup.msi …",
        ["setupMsiexec"] = "正在运行官方安装包…",
        ["setupDone"] = "管理器已安装。官方安装包退出码为 {0}。",
        ["setupFailed"] = "安装没有完成。",
        ["setupNoPayload"] = "这个安装程序里没有管理器文件。请先运行 gui\\build.ps1。",
        ["setupChain"] = "不把 FastFlowLM 的 MSI 打进本程序。安装时从官方地址下载，再用 msiexec /i /qn 运行。",
        ["setupUrl"] = "官方地址",
    };

    private static readonly Dictionary<string, string> En = new()
    {
        ["eyebrow"] = "Local manager",
        ["title"] = "FastFlowLM Manager",
        ["langZh"] = "中文",
        ["langEn"] = "English",
        ["refresh"] = "Refresh",
        ["installed"] = "flm installed",
        ["notInstalled"] = "flm not installed",
        ["serverRunning"] = "server running",
        ["serverStopped"] = "server stopped",
        ["npuNotAssumed"] = "NPU workload not assumed",
        ["versionMissing"] = "not installed",
        ["versionUnavailable"] = "version unavailable",
        ["pathMissing"] = "flm.exe was not found on PATH or in Program Files\\flm.",
        ["npuNotQueried"] = "flm is not installed, so the NPU was not queried.",
        ["npuUnchecked"] = "The NPU has not been checked. Check NPU runs flm validate. That checks the stack and does not mean a model is running.",
        ["npuFailed"] = "flm validate failed. The NPU is not reported as running.",
        ["npuStackOk"] = "flm validate exited 0. That checks the stack. It does not mean a model is running on the NPU.",
        ["checkNpu"] = "Check NPU",
        ["validateRunning"] = "Running flm validate --json …",
        ["installHeading"] = "Install flm",
        ["installSummary"] = "flm is not on PATH. The Windows package is the official flm-setup.msi.",
        ["chainNote"] = "FastFlowLM Setup installs this manager, then downloads and runs the official flm-setup.msi. It does not repackage the NPU binaries.",
        ["msiLabel"] = "Official installer",
        ["models"] = "Models",
        ["filter"] = "Filter",
        ["filterInstalled"] = "Installed",
        ["filterAll"] = "All",
        ["filterNot"] = "Not installed",
        ["noModels"] = "No models for this filter. Nothing downloads until you start a pull, for example llama3.2:1b.",
        ["modelsNeedFlm"] = "Install flm before listing models.",
        ["listNotJson"] = "flm list did not return JSON.",
        ["download"] = "Download",
        ["modelTag"] = "Model tag",
        ["force"] = "Re-download with --force",
        ["modelscope"] = "Download from ModelScope (--modelscope)",
        ["startDownload"] = "Start download",
        ["cancelDownload"] = "Cancel download",
        ["server"] = "Server",
        ["port"] = "Port",
        ["hostFixed"] = "Host is fixed to 127.0.0.1. flm run is an interactive terminal session, so this window starts flm serve.",
        ["startServer"] = "Start server",
        ["stopServer"] = "Stop server",
        ["loadedModels"] = "Loaded models",
        ["psHint"] = "GET /api/ps on the server this window started. flm has no ps or stop subcommand.",
        ["noServer"] = "This window has not left an flm serve process running.",
        ["serverStarted"] = "This window started",
        ["remove"] = "Remove",
        ["confirmRemove"] = "Remove {0} from local model storage?",
        ["commandsHeading"] = "Commands this window runs",
        ["commandsBody"] = "flm version --json; flm validate --json; flm list --json --filter; flm pull; flm serve --host 127.0.0.1 --port; flm remove. Stop ends the process this window started.",
        ["runNote"] = "Terminal chat is not started here: flm run <tag>",
        ["notInstalledAction"] = "flm is not installed, so this action was not run.",
        ["badTag"] = "Model tag must look like llama3.2:1b (letters, digits, . _ : -).",
        ["badPort"] = "Port must be an integer from 1 to 65535.",
        ["badHost"] = "Server host must be 127.0.0.1.",
        ["badFilter"] = "Filter must be all, installed, or not-installed.",
        ["busyPull"] = "A download is already running.",
        ["busyServe"] = "A server started by this window is already running.",
        ["noPull"] = "No download started by this window is running.",
        ["noServeStop"] = "No server started by this window is running.",
        ["stopped"] = "Stopped the process started by this window.",
        ["psDown"] = "flm serve is up, but GET /api/ps did not respond yet.",
        ["psNone"] = "No flm serve process started by this window is running.",
        ["setupTitle"] = "Install FastFlowLM",
        ["setupSubtitle"] = "One setup installs the manager, then runs the official FastFlowLM installer.",
        ["setupInstall"] = "Install",
        ["setupClose"] = "Close",
        ["setupLaunch"] = "Open manager",
        ["setupWorking"] = "Installing…",
        ["setupExtract"] = "Installing the manager…",
        ["setupDownload"] = "Downloading the official flm-setup.msi …",
        ["setupMsiexec"] = "Running the official installer…",
        ["setupDone"] = "The manager is installed. The official installer exited {0}.",
        ["setupFailed"] = "Setup did not finish.",
        ["setupNoPayload"] = "This setup has no manager files. Run gui\\build.ps1 first.",
        ["setupChain"] = "The FastFlowLM MSI is not packed into this program. Setup downloads it from the official address and runs msiexec /i /qn.",
        ["setupUrl"] = "Official address",
    };
}
