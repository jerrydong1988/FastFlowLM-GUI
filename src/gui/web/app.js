(() => {
  'use strict';

  // ---- Bilingual Dictionary (zh-CN / en-US) ----
  const I18N = {
    zh: {
      'nav.dashboard': '总览',
      'nav.models': '模型库',
      'nav.server': '服务配置',
      'nav.chat': '对话测试',
      'nav.logs': '实时日志',
      'nav.settings': '设置',
      'common.refresh': '刷新',
      'common.copy': '复制',
      'common.copied': '已复制到剪贴板',
      'common.browse': '浏览…',
      'common.cancel': '取消',
      'common.confirm': '确定',
      'common.flmMissing': '未找到 flm.exe，请先完成安装或在设置中检查安装目录。',
      'dash.engineTitle': '本地推理服务',
      'dash.goChat': '对话测试',
      'dash.version': '引擎版本',
      'dash.endpoint': 'API 端点 (OpenAI / Ollama)',
      'dash.powerMode': '功耗模式',
      'dash.modelDir': '模型目录',
      'dash.npuTitle': 'NPU 运行栈检测',
      'dash.npuUnchecked': '尚未检测',
      'dash.npuReady': 'NPU 运行栈就绪',
      'dash.npuNotReady': 'NPU 未就绪或未检测到',
      'dash.npuChecking': '正在运行 flm validate…',
      'dash.checkNpu': '检测 NPU',
      'dash.npuHint': '点击“检测 NPU”将运行 flm validate --json 检查驱动与硬件就绪状态。',
      'dash.npuFound': 'NPU：已检测到',
      'dash.npuMissing': 'NPU：未检测到',
      'dash.driverOk': '驱动：正常',
      'dash.driverOutdated': '驱动：需更新',
      'dash.npuReadyDesc': 'AMD Ryzen AI NPU 硬件与驱动状态均正常，可直接运行本地加速推理。',
      'dash.npuMissingDesc': '未检测到支持的 AMD XDNA2 NPU 硬件，请确认当前设备支持 Ryzen AI NPU。',
      'dash.driverOutdatedDesc': '当前 NPU 驱动版本低于最低要求，请更新 AMD Ryzen AI NPU 驱动后重试。',
      'dash.npuFailDesc': 'NPU 运行栈检测未通过，请检查驱动安装状态。',
      'dash.npuLoad': 'NPU 实时利用率',
      'dash.gpuLoad': 'iGPU 实时利用率',
      'dash.memory': '系统可用内存 / 队列',
      'dash.npuShared': 'NPU 共享内存',
      'dash.diskFree': '模型盘可用空间',
      'dash.loadedModels': '当前已加载模型 (/api/ps)',
      'dash.quickInstalled': '本机已安装模型',
      'dash.manageAll': '管理全部 →',
      'dash.noLoaded': '当前没有常驻显存/内存中的模型（服务启动并收到请求后显示）。',
      'dash.noInstalled': '尚未下载任何模型，请前往“模型库”挑选并下载。',
      'dash.idleTelemetry': '启动推理服务后自动采集实时负载',
      'dash.activeQueued': '进行中 {active} · 排队 {queued}',
      'models.installed': '已安装',
      'models.all': '全部',
      'models.notInstalled': '未安装',
      'models.capAll': '全部',
      'models.searchPlaceholder': '搜索模型名称、家族或能力…',
      'models.selectHint': '在左侧选择一个模型查看详情与操作',
      'models.family': '模型家族',
      'models.params': '参数规模',
      'models.quant': '量化精度',
      'models.ctx': '默认上下文',
      'models.size': '磁盘大小',
      'models.backend': '执行后端',
      'models.useModelscope': '使用 ModelScope 镜像下载 (--modelscope)',
      'models.forceRedownload': '强制重新下载 (--force)',
      'models.download': '下载模型',
      'models.redownload': '重新下载 / 校验更新',
      'models.cancelDownload': '取消下载',
      'models.serveThis': '启动服务',
      'models.chatThis': '立即对话',
      'models.dryRun': '预览下载',
      'models.check': '校验文件',
      'models.remove': '移除本地模型',
      'models.noMatch': '当前筛选条件下没有匹配的模型。',
      'models.confirmRemoveTitle': '移除本地模型',
      'models.confirmRemoveMsg': '确定从本机模型目录删除 {tag} 吗？删除后如需使用需要重新下载。',
      'models.pullStarted': '已开始下载 {tag}',
      'models.pullDoneOk': '模型 {tag} 下载完成！',
      'models.pullDoneFail': '模型 {tag} 下载未完成（退出码 {code}），请查看实时日志。',
      'models.removed': '已移除模型 {tag}',
      'models.verifying': '正在校验文件哈希…',
      'models.roleAsr': '纯语音识别模型 — 通过服务配置中的“语音识别模型 (--asr)”加载，开放 /v1/audio/transcriptions 接口。',
      'models.roleEmbed': '向量嵌入模型 — 可直接设为“默认初始模型”单独运行，也可在伴生“向量嵌入模型 (--embed)”中与对话模型同时加载。',
      'models.roleRerank': '重排模型 — 设为“默认初始模型”即可提供 POST /v1/rerank 重排接口。',
      'models.roleDecision': '决策模型 — 通过服务配置中的“决策模型 (--decision)”加载，开放 POST /v1/systemone 接口。',
      'server.runtimeStatus': '运行状态',
      'server.start': '启动服务',
      'server.restart': '应用并重启',
      'server.stop': '停止服务',
      'server.stopped': '服务已停止',
      'server.starting': '正在启动服务…',
      'server.running': '服务运行中',
      'server.external': '外部服务运行中',
      'server.viewLogs': '查看日志',
      'server.unexpectedExit': '推理服务异常退出：{error}',
      'server.quickRoutedAsr': '已自动配置为语音识别服务 (--asr {tag})',
      'server.quickRoutedDecision': '已自动配置为决策模型服务 (--decision {tag})',
      'server.modelAndPerf': '模型与 NPU 性能',
      'server.useLocalDir': '加载本地模型目录 (--model-dir)',
      'server.initialModel': '默认初始模型',
      'server.initialModelAuto': '（留空：按需自动加载 / On-demand）',
      'server.initialModelHelp': '可选对话、多模态、向量嵌入或重排模型；留空为按需自动加载模式。纯语音识别模型（如 whisper-v3:turbo）请在右侧“高级选项 → 语音识别模型”中配置。',
      'server.localDirPath': '本地模型目录',
      'server.localFamily': '模型家族 (--family)',
      'server.xclbinFolder': 'XCLBIN 目录 (可选)',
      'server.powerMode': 'NPU 功耗模式 (--pmode)',
      'server.ctxLen': '上下文长度 (--ctx-len)',
      'server.ctxAuto': '模型默认',
      'server.custom': '自定义…',
      'server.maxLoaded': '最大常驻模型数',
      'server.maxLoaded1': '1 (单模型)',
      'server.maxLoaded2': '2 (NPU + iGPU 并行)',
      'server.preemption': '允许高优先级任务抢占 NPU (--preemption 1)',
      'server.networkAndAdvanced': '网络与伴生引擎',
      'server.host': '监听地址 (--host)',
      'server.hostLocal': '127.0.0.1 (仅本机)',
      'server.hostLan': '0.0.0.0 (局域网可访问)',
      'server.port': '端口 (--port)',
      'server.cors': '启用 CORS 跨域头',
      'server.corsOrigins': '额外允许的来源 (--cors-origins，可选)',
      'server.companionAndCache': '高级选项：伴生模型与 Prefix Cache',
      'server.companionHelp': '伴生模型会与左侧“默认初始模型”同时加载在同一端口上并行服务；若想单独运行语音识别或决策服务，请将“默认初始模型”留空并仅启用对应伴生模型。',
      'server.asrModel': '语音识别模型 (--asr)',
      'server.embedModel': '向量嵌入模型 (--embed)',
      'server.decisionModel': '决策模型 (--decision，可选)',
      'server.none': '不启用',
      'server.prefixSlots': 'Prefix Cache 槽位 (-1 默认)',
      'server.prefixMb': 'Prefix Cache 内存 MiB (-1 默认)',
      'server.socketConn': '最大连接数 (0 默认)',
      'server.npuQueue': 'NPU 请求队列上限 (0 默认)',
      'server.endpoints': '兼容接口地址（点击复制）',
      'pmode.powersaver': '节能',
      'pmode.balanced': '平衡',
      'pmode.performance': '性能',
      'pmode.turbo': '极速',
      'chat.model': '模型',
      'chat.systemPrompt': '系统提示词',
      'chat.temp': '温度',
      'chat.maxTokens': '最大长度',
      'chat.clear': '清空对话',
      'chat.sysPlaceholder': '输入可选的 System Prompt，例如：你是一个严谨的本地 AI 助手…',
      'chat.serverOffline': '本地推理服务尚未启动，启动后即可直接对话测试。',
      'chat.serverStarting': '正在启动推理服务并加载模型，请稍候…',
      'chat.startServerFirst': '请先启动本地推理服务后再发送消息。',
      'chat.startNow': '立即启动服务',
      'chat.welcomeTitle': 'FastFlowLM 本地对话测试台',
      'chat.welcomeSub': '直连本机 NPU / iGPU 推理服务，实时查看思考过程、首字延迟与生成速度。',
      'chat.inputPlaceholder': '输入消息… (Enter 发送，Shift+Enter 换行)',
      'chat.send': '发送',
      'chat.stop': '停止生成',
      'chat.stopped': '已停止',
      'chat.thinking': '思考过程',
      'chat.noModelSelected': '请先选择或下载一个对话模型。',
      'logs.all': '全部',
      'logs.serve': '服务',
      'logs.pull': '下载',
      'logs.system': '系统',
      'logs.searchPlaceholder': '过滤日志关键字…',
      'logs.autoScroll': '自动滚动',
      'logs.export': '导出 .log',
      'logs.clear': '清空',
      'logs.exported': '日志已导出到 {path}',
      'settings.appearanceAndApp': '外观与桌面行为',
      'settings.theme': '界面主题',
      'settings.themeSystem': '跟随系统',
      'settings.themeLight': '浅色',
      'settings.themeDark': '深色',
      'settings.language': '界面语言',
      'settings.closeToTray': '关闭窗口时最小化到系统托盘',
      'settings.closeToTraySub': '保持 FastFlowLM 服务在后台持续运行，不中断外部客户端连接。',
      'settings.autoStartWin': '开机自动启动 FastFlowLM（最小化到托盘）',
      'settings.autoStartWinSub': '写入当前用户 Windows 启动项，登录桌面后静默驻留托盘。',
      'settings.autoStartServer': '启动桌面端时自动拉起本地服务',
      'settings.autoStartServerSub': '使用已保存的服务配置自动运行 flm serve。',
      'settings.preferModelscope': '默认优先使用 ModelScope 镜像下载',
      'settings.preferModelscopeSub': '适合国内网络环境，加速模型权重拉取。',
      'settings.flmEnv': 'FastFlowLM 系统环境',
      'settings.flmExe': 'flm.exe 路径',
      'settings.pathStatus': '命令行 PATH 状态',
      'settings.inPath': '已加入 PATH',
      'settings.notInPath': '未在 PATH 中',
      'settings.addToPath': '加入 PATH',
      'settings.addedToPath': '已将 FastFlowLM 目录加入用户 PATH（新开终端生效）',
      'settings.modelPath': '模型存储目录 (FLM_MODEL_PATH)',
      'settings.openFolder': '打开',
      'settings.defaultPort': '默认服务端口 (FLM_SERVE_PORT)',
      'settings.saveEnv': '保存环境配置',
      'settings.envSaved': '环境配置已保存，并已同步到系统环境变量。',
      'settings.openTerminal': '打开 flm 命令行终端',
      'settings.docs': '官方文档',
      'settings.quitApp': '完全退出 FastFlowLM',
      'settings.diskFmt': '所在磁盘可用 {free} / 共 {total}',
    },
    en: {
      'nav.dashboard': 'Dashboard',
      'nav.models': 'Models',
      'nav.server': 'Server',
      'nav.chat': 'Playground',
      'nav.logs': 'Live Logs',
      'nav.settings': 'Settings',
      'common.refresh': 'Refresh',
      'common.copy': 'Copy',
      'common.copied': 'Copied to clipboard',
      'common.browse': 'Browse…',
      'common.cancel': 'Cancel',
      'common.confirm': 'Confirm',
      'common.flmMissing': 'flm.exe was not found. Please install FastFlowLM or check Settings.',
      'dash.engineTitle': 'Local Inference Server',
      'dash.goChat': 'Playground',
      'dash.version': 'Engine Version',
      'dash.endpoint': 'API Endpoint (OpenAI / Ollama)',
      'dash.powerMode': 'Power Mode',
      'dash.modelDir': 'Model Directory',
      'dash.npuTitle': 'NPU Stack Health',
      'dash.npuUnchecked': 'Not Checked Yet',
      'dash.npuReady': 'NPU Stack Ready',
      'dash.npuNotReady': 'NPU Not Ready / Not Found',
      'dash.npuChecking': 'Running flm validate…',
      'dash.checkNpu': 'Check NPU',
      'dash.npuHint': 'Click Check NPU to run flm validate --json and verify driver & hardware readiness.',
      'dash.npuFound': 'NPU: Found',
      'dash.npuMissing': 'NPU: Missing',
      'dash.driverOk': 'Driver: OK',
      'dash.driverOutdated': 'Driver: Update Required',
      'dash.npuReadyDesc': 'AMD Ryzen AI NPU hardware and driver are ready for local accelerated inference.',
      'dash.npuMissingDesc': 'No supported AMD XDNA2 NPU hardware was detected on this machine.',
      'dash.driverOutdatedDesc': 'Installed NPU driver is below the minimum required version. Please update your AMD Ryzen AI driver.',
      'dash.npuFailDesc': 'NPU stack validation did not pass. Please check your NPU driver status.',
      'dash.npuLoad': 'NPU Utilization',
      'dash.gpuLoad': 'iGPU Utilization',
      'dash.memory': 'Available RAM / Queue',
      'dash.npuShared': 'NPU Shared Memory',
      'dash.diskFree': 'Model Disk Free',
      'dash.loadedModels': 'Loaded Models (/api/ps)',
      'dash.quickInstalled': 'Installed Models',
      'dash.manageAll': 'Manage all →',
      'dash.noLoaded': 'No model currently resident in memory (populates once a request runs).',
      'dash.noInstalled': 'No models downloaded yet. Open Models to browse and pull.',
      'dash.idleTelemetry': 'Live telemetry activates while server is running',
      'dash.activeQueued': 'Active {active} · Queued {queued}',
      'models.installed': 'Installed',
      'models.all': 'All',
      'models.notInstalled': 'Not installed',
      'models.capAll': 'All',
      'models.searchPlaceholder': 'Search by tag, family, or capability…',
      'models.selectHint': 'Select a model on the left to inspect or manage it',
      'models.family': 'Family',
      'models.params': 'Parameters',
      'models.quant': 'Quantization',
      'models.ctx': 'Default Context',
      'models.size': 'Disk Size',
      'models.backend': 'Backend',
      'models.useModelscope': 'Download from ModelScope mirror (--modelscope)',
      'models.forceRedownload': 'Force re-download (--force)',
      'models.download': 'Download Model',
      'models.redownload': 'Re-download / Update',
      'models.cancelDownload': 'Cancel Download',
      'models.serveThis': 'Serve Model',
      'models.chatThis': 'Chat Now',
      'models.dryRun': 'Preview Pull',
      'models.check': 'Verify Files',
      'models.remove': 'Remove Local Model',
      'models.noMatch': 'No models match the current filter.',
      'models.confirmRemoveTitle': 'Remove Local Model',
      'models.confirmRemoveMsg': 'Remove {tag} from local model storage? You will need to download it again to use it.',
      'models.pullStarted': 'Started downloading {tag}',
      'models.pullDoneOk': 'Model {tag} downloaded successfully!',
      'models.pullDoneFail': 'Download for {tag} exited with code {code}. See Live Logs.',
      'models.removed': 'Removed model {tag}',
      'models.verifying': 'Verifying file integrity…',
      'models.roleAsr': 'Dedicated ASR model — configure via Server → Companion ASR (--asr) to serve /v1/audio/transcriptions.',
      'models.roleEmbed': 'Embedding model — run standalone as Initial Model or alongside a chat model via Companion Embedding (--embed).',
      'models.roleRerank': 'Reranking model — set as Initial Model to serve POST /v1/rerank.',
      'models.roleDecision': 'Decision model — configure via Server → Companion Decision (--decision) to serve POST /v1/systemone.',
      'server.runtimeStatus': 'Runtime Status',
      'server.start': 'Start Server',
      'server.restart': 'Apply & Restart',
      'server.stop': 'Stop Server',
      'server.stopped': 'Server Stopped',
      'server.starting': 'Starting Server…',
      'server.running': 'Server Running',
      'server.external': 'External Server Running',
      'server.viewLogs': 'View Logs',
      'server.unexpectedExit': 'Server exited unexpectedly: {error}',
      'server.quickRoutedAsr': 'Configured as standalone ASR service (--asr {tag})',
      'server.quickRoutedDecision': 'Configured as standalone Decision service (--decision {tag})',
      'server.modelAndPerf': 'Model & NPU Performance',
      'server.useLocalDir': 'Load local model folder (--model-dir)',
      'server.initialModel': 'Initial Model',
      'server.initialModelAuto': '(Blank: On-demand automatic loading)',
      'server.initialModelHelp': 'Supports chat, multimodal, embedding, or rerank models; leave blank for on-demand loading. Configure pure ASR models (e.g. whisper-v3:turbo) under Companion ASR (--asr).',
      'server.localDirPath': 'Local Model Folder',
      'server.localFamily': 'Model Family (--family)',
      'server.xclbinFolder': 'XCLBIN Folder (optional)',
      'server.powerMode': 'NPU Power Mode (--pmode)',
      'server.ctxLen': 'Context Length (--ctx-len)',
      'server.ctxAuto': 'Model Default',
      'server.custom': 'Custom…',
      'server.maxLoaded': 'Max Loaded Models',
      'server.maxLoaded1': '1 (Single model)',
      'server.maxLoaded2': '2 (NPU + iGPU concurrent)',
      'server.preemption': 'Allow high-priority preemption (--preemption 1)',
      'server.networkAndAdvanced': 'Network & Companion Engines',
      'server.host': 'Bind Host (--host)',
      'server.hostLocal': '127.0.0.1 (Localhost only)',
      'server.hostLan': '0.0.0.0 (LAN accessible)',
      'server.port': 'Port (--port)',
      'server.cors': 'Enable CORS headers',
      'server.corsOrigins': 'Additional CORS origins (--cors-origins, optional)',
      'server.companionAndCache': 'Advanced: Companion Models & Prefix Cache',
      'server.companionHelp': 'Companion models load simultaneously alongside the Initial Model on the same port. To serve ASR or Decision standalone, leave Initial Model blank and enable only the companion model.',
      'server.asrModel': 'ASR Model (--asr)',
      'server.embedModel': 'Embedding Model (--embed)',
      'server.decisionModel': 'Decision Model (--decision, optional)',
      'server.none': 'Disabled',
      'server.prefixSlots': 'Prefix Cache Slots (-1 default)',
      'server.prefixMb': 'Prefix Cache Memory MiB (-1 default)',
      'server.socketConn': 'Max Connections (0 default)',
      'server.npuQueue': 'NPU Queue Length (0 default)',
      'server.endpoints': 'Compatible Endpoints (click to copy)',
      'pmode.powersaver': 'Power Saver',
      'pmode.balanced': 'Balanced',
      'pmode.performance': 'Performance',
      'pmode.turbo': 'Turbo',
      'chat.model': 'Model',
      'chat.systemPrompt': 'System Prompt',
      'chat.temp': 'Temp',
      'chat.maxTokens': 'Max Tokens',
      'chat.clear': 'Clear',
      'chat.sysPlaceholder': 'Optional system prompt, e.g. You are a concise local AI assistant…',
      'chat.serverOffline': 'The local inference server is stopped. Start it to begin chatting.',
      'chat.serverStarting': 'Starting inference server and loading model…',
      'chat.startServerFirst': 'Please start the local inference server before sending messages.',
      'chat.startNow': 'Start Server Now',
      'chat.welcomeTitle': 'FastFlowLM Local Playground',
      'chat.welcomeSub': 'Direct streaming chat with your local Ryzen AI NPU / iGPU server, with reasoning & speed metrics.',
      'chat.inputPlaceholder': 'Type a message… (Enter to send, Shift+Enter for newline)',
      'chat.send': 'Send',
      'chat.stop': 'Stop',
      'chat.stopped': 'Stopped',
      'chat.thinking': 'Reasoning',
      'chat.noModelSelected': 'Please select or download a chat model first.',
      'logs.all': 'All',
      'logs.serve': 'Server',
      'logs.pull': 'Downloads',
      'logs.system': 'System',
      'logs.searchPlaceholder': 'Filter log lines…',
      'logs.autoScroll': 'Auto-scroll',
      'logs.export': 'Export .log',
      'logs.clear': 'Clear',
      'logs.exported': 'Logs exported to {path}',
      'settings.appearanceAndApp': 'Appearance & Desktop Behavior',
      'settings.theme': 'Theme',
      'settings.themeSystem': 'System',
      'settings.themeLight': 'Light',
      'settings.themeDark': 'Dark',
      'settings.language': 'Language',
      'settings.closeToTray': 'Minimize to system tray when closing window',
      'settings.closeToTraySub': 'Keep FastFlowLM running in the background without disconnecting API clients.',
      'settings.autoStartWin': 'Launch FastFlowLM at Windows startup (minimized)',
      'settings.autoStartWinSub': 'Adds a per-user startup entry to start silently in the system tray.',
      'settings.autoStartServer': 'Auto-start local server on app launch',
      'settings.autoStartServerSub': 'Automatically launches flm serve using your saved server settings.',
      'settings.preferModelscope': 'Prefer ModelScope mirror by default',
      'settings.preferModelscopeSub': 'Recommended for faster model downloads in China.',
      'settings.flmEnv': 'FastFlowLM System Environment',
      'settings.flmExe': 'flm.exe Path',
      'settings.pathStatus': 'CLI PATH Status',
      'settings.inPath': 'In PATH',
      'settings.notInPath': 'Not in PATH',
      'settings.addToPath': 'Add to PATH',
      'settings.addedToPath': 'Added FastFlowLM folder to user PATH (open a new terminal to use flm)',
      'settings.modelPath': 'Model Storage Directory (FLM_MODEL_PATH)',
      'settings.openFolder': 'Open',
      'settings.defaultPort': 'Default Server Port (FLM_SERVE_PORT)',
      'settings.saveEnv': 'Save Environment',
      'settings.envSaved': 'Environment variables saved and broadcast to Windows.',
      'settings.openTerminal': 'Open flm Terminal',
      'settings.docs': 'Documentation',
      'settings.quitApp': 'Quit FastFlowLM Completely',
      'settings.diskFmt': '{free} free of {total}',
    },
  };

  // ---- Application State ----
  const state = {
    view: 'dashboard',
    lang: 'zh',
    theme: 'system',
    systemDark: false,
    settings: null,
    env: null,
    version: '',
    models: [],
    modelFilter: 'installed',
    modelFilterTouched: false,
    modelCap: 'all',
    modelSearch: '',
    selectedTag: null,
    pendingServerSelects: { modelTag: null, asrTag: null, embedTag: null, decisionTag: null },
    serverBusy: false,
    server: { mode: 'stopped', running: false, starting: false, port: 52625, host: '127.0.0.1', baseUrl: 'http://127.0.0.1:52625' },
    pull: { active: false, tag: '', progress: {} },
    lastValidate: null,
    logs: [],
    logFilter: 'all',
    logSearch: '',
    npuHistory: [],
    gpuHistory: [],
    chatHistory: [],
    chatStreaming: false,
    activeStreamId: 0,
  };

  // ---- WebView2 JSON-RPC Bridge ----
  let rpcSeq = 1;
  const pendingRpc = new Map();

  function rpc(action, payload = {}) {
    return new Promise((resolve, reject) => {
      if (!window.chrome || !window.chrome.webview) {
        reject(new Error('WebView2 bridge unavailable'));
        return;
      }
      const id = rpcSeq++;
      pendingRpc.set(id, { resolve, reject });
      window.chrome.webview.postMessage({ id, action, payload });
    });
  }

  if (window.chrome && window.chrome.webview) {
    window.chrome.webview.addEventListener('message', (ev) => {
      const msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
      if (!msg) return;
      if (msg.type === 'response') {
        const entry = pendingRpc.get(msg.id);
        if (entry) {
          pendingRpc.delete(msg.id);
          if (msg.ok) entry.resolve(msg.data);
          else entry.reject(new Error(msg.error?.message || 'Operation failed'));
        }
      } else if (msg.type === 'event') {
        handleBackendEvent(msg.event, msg.data);
      }
    });
  }

  // ---- Helpers ----
  const $ = (id) => document.getElementById(id);

  function t(key, vars = null) {
    const dict = I18N[state.lang] || I18N.en;
    let str = dict[key] ?? I18N.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    let val = bytes;
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024;
      i++;
    }
    return `${val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
  }

  function toast(message, kind = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = message;
    $('toastStack').appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function copyText(text) {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => toast(t('common.copied'), 'success')).catch(() => {});
  }

  function showConfirmModal(title, message) {
    return new Promise((resolve) => {
      const backdrop = $('modalBackdrop');
      $('modalTitle').textContent = title;
      $('modalMessage').textContent = message;
      backdrop.classList.remove('hidden');
      const onKeyDown = (ev) => {
        if (ev.key === 'Escape') cleanup(false);
      };
      const onBackdropClick = (ev) => {
        if (ev.target === backdrop) cleanup(false);
      };
      const cleanup = (ans) => {
        backdrop.classList.add('hidden');
        $('modalConfirmBtn').onclick = null;
        $('modalCancelBtn').onclick = null;
        backdrop.removeEventListener('click', onBackdropClick);
        document.removeEventListener('keydown', onKeyDown);
        resolve(ans);
      };
      $('modalConfirmBtn').onclick = () => cleanup(true);
      $('modalCancelBtn').onclick = () => cleanup(false);
      backdrop.addEventListener('click', onBackdropClick);
      document.addEventListener('keydown', onKeyDown);
    });
  }

  // ---- Theme & Language ----
  function applyTheme(themeChoice, effectiveDark) {
    state.theme = themeChoice;
    const isDark = typeof effectiveDark === 'boolean'
      ? effectiveDark
      : (themeChoice === 'dark' || (themeChoice === 'system' && state.systemDark));
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');

    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeChoice === themeChoice);
    });
  }

  function applyLanguage(lang) {
    state.lang = lang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.langChoice === state.lang);
    });
    updatePageTitle();
    renderAll();
  }

  async function savePartialSettings(patch) {
    try {
      const res = await rpc('save_settings', patch);
      state.settings = res.settings;
      applyTheme(res.settings.theme, res.effectiveDark);
      if (patch.language) applyLanguage(res.effectiveLanguage);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  // ---- Navigation ----
  function switchView(view) {
    state.view = view;
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    document.querySelectorAll('.view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${view}`);
    });
    updatePageTitle();
    if (view === 'logs') scrollLogsToBottom();
    if (view === 'models' && state.models.length === 0) refreshModels();
  }

  function updatePageTitle() {
    $('pageTitle').textContent = t(`nav.${state.view}`);
  }

  // ---- Sparklines ----
  function renderSparkline(svgEl, samples, strokeVar) {
    const w = 240, h = 48;
    const pts = samples.length > 0 ? samples : [0];
    const maxPoints = 30;
    const padded = pts.length < maxPoints ? Array(maxPoints - pts.length).fill(0).concat(pts) : pts.slice(-maxPoints);
    const coords = padded.map((v, i) => {
      const x = (i / (maxPoints - 1)) * w;
      const clamped = Math.max(0, Math.min(100, Number(v) || 0));
      const y = h - 4 - (clamped / 100) * (h - 8);
      return [x, y];
    });
    const linePath = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${w},${h} L0,${h} Z`;
    svgEl.innerHTML = `
      <path d="${areaPath}" fill="var(${strokeVar})" fill-opacity="0.14" />
      <path d="${linePath}" fill="none" stroke="var(${strokeVar})" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    `;
  }

  // ---- Rendering: Dashboard & Server Chrome ----
  function renderServerChrome() {
    const s = state.server || {};
    const mode = s.mode || 'stopped';
    const running = mode === 'running' || mode === 'external';
    const starting = mode === 'starting';

    const statusText = mode === 'running'
      ? t('server.running')
      : mode === 'external'
        ? t('server.external')
        : starting
          ? t('server.starting')
          : t('server.stopped');

    const dotClass = mode === 'running' ? 'running' : mode === 'external' ? 'external' : starting ? 'starting' : '';

    // Rail
    $('navServerDot').className = `status-dot ${dotClass}`;
    $('railStatusDot').className = `status-dot ${dotClass}`;
    $('railServerState').textContent = statusText;
    const loadedFirst = Array.isArray(s.ps?.models)
      ? s.ps.models.map((m) => m.name || m.model).find((n) => n && n !== 'model-faker')
      : '';
    const activeLabel = s.modelTag || loadedFirst || (s.asrTag ? `ASR: ${s.asrTag}` : '') ||
      (s.embedTag ? `Embed: ${s.embedTag}` : '') || (s.decisionTag ? `Decision: ${s.decisionTag}` : '');
    const modelLabel = activeLabel ? ` · ${activeLabel}` : '';
    $('railServerMeta').textContent = `:${s.port || 52625}${modelLabel}`;

    const railBtn = $('railQuickToggle');
    if (running || starting) {
      railBtn.textContent = t('server.stop');
      railBtn.className = 'btn btn-sm btn-danger flex-1';
      railBtn.disabled = mode === 'external' || state.serverBusy;
    } else {
      railBtn.textContent = t('server.start');
      railBtn.className = 'btn btn-sm btn-primary flex-1';
      railBtn.disabled = state.serverBusy;
    }

    // Topbar endpoint
    const endpoint = `${s.baseUrl || `http://127.0.0.1:${s.port || 52625}`}/v1`;
    $('topbarEndpoint').textContent = endpoint;

    // Dashboard Hero
    $('dashServerDot').className = `status-dot lg ${dotClass}`;
    $('dashServerStatus').textContent = statusText;
    $('dashModeBadge').classList.toggle('hidden', mode !== 'external');
    $('dashStartBtn').classList.toggle('hidden', running || starting);
    $('dashStartBtn').disabled = state.serverBusy;
    $('dashStopBtn').classList.toggle('hidden', !(running || starting) || mode === 'external');
    $('dashStopBtn').disabled = state.serverBusy;
    $('dashVersion').textContent = state.version ? `v${state.version}` : '—';
    $('dashEndpoint').textContent = endpoint;
    $('dashPowerMode').textContent = s.powerMode || state.settings?.server?.powerMode || 'performance';
    $('dashModelDir').textContent = state.env?.modelPath || '—';
    $('railVersion').textContent = state.version ? `v${state.version} · Ryzen AI` : 'Ryzen AI';

    // Server View Hero
    $('srvStatusDot').className = `status-dot lg ${dotClass}`;
    $('srvStatusHeading').textContent = statusText;
    $('srvStartBtn').classList.toggle('hidden', running || starting);
    $('srvStartBtn').disabled = state.serverBusy;
    $('srvRestartBtn').classList.toggle('hidden', !(running || starting) || mode === 'external');
    $('srvRestartBtn').disabled = state.serverBusy;
    $('srvStopBtn').classList.toggle('hidden', !(running || starting) || mode === 'external');
    $('srvStopBtn').disabled = state.serverBusy;

    // Server Error Banner
    const showSrvErr = Boolean(!running && !starting && s.lastError);
    $('srvErrorBanner').classList.toggle('hidden', !showSrvErr);
    if (showSrvErr) $('srvErrorText').textContent = s.lastError;

    renderEndpointChips();

    // Chat Offline / Starting Banner
    $('chatOfflineBanner').classList.toggle('hidden', running);
    if (!running) {
      $('chatOfflineSpinner').classList.toggle('hidden', !starting);
      $('chatOfflineText').textContent = starting ? t('chat.serverStarting') : t('chat.serverOffline');
      $('chatQuickStartBtn').classList.toggle('hidden', starting);
      $('chatQuickStartBtn').disabled = state.serverBusy;
    }

    renderTelemetry();
    renderLoadedModels();
  }

  function renderEndpointChips() {
    const s = state.server || {};
    const base = s.baseUrl || `http://127.0.0.1:${s.port || 52625}`;
    const formAsr = $('srvAsrTag')?.value || s.asrTag || '';
    const formEmbed = $('srvEmbedTag')?.value || s.embedTag || '';
    const formDecision = $('srvDecisionTag')?.value || s.decisionTag || '';
    const formMain = $('srvModelSelect')?.value || s.modelTag || '';
    const formMainObj = state.models.find((m) => m.name === formMain);
    const eps = [
      `${base}/v1/chat/completions`,
      `${base}/api/chat`,
      `${base}/v1/messages`,
      `${base}/v1/models`,
    ];
    if (formAsr) eps.push(`${base}/v1/audio/transcriptions`);
    if (formEmbed || (formMainObj && isEmbedModel(formMainObj))) eps.push(`${base}/v1/embeddings`);
    if (formMainObj && isRerankModel(formMainObj)) eps.push(`${base}/v1/rerank`);
    if (formDecision) eps.push(`${base}/v1/systemone`);
    eps.push(`${base}/v1/flm/devices`, `${base}/health`);

    $('srvEndpointChips').innerHTML = eps.map((u) => `<span class="endpoint-chip" data-copy="${escapeHtml(u)}">${escapeHtml(u)}</span>`).join('');
    $('srvEndpointChips').querySelectorAll('.endpoint-chip').forEach((el) => {
      el.onclick = () => copyText(el.dataset.copy);
    });
  }

  function renderTelemetry() {
    const dev = state.server?.devices;
    if (dev && Array.isArray(dev.devices)) {
      const npu = dev.devices.find((d) => d.device === 'npu');
      const gpu = dev.devices.find((d) => d.device === 'gpu');
      const npuPct = npu && npu.utilization_percent != null ? Number(npu.utilization_percent) : null;
      const gpuPct = gpu && gpu.utilization_percent != null ? Number(gpu.utilization_percent) : null;

      $('metricNpuPct').textContent = npuPct !== null ? `${npuPct.toFixed(1)}%` : '—';
      $('metricNpuName').textContent = npu?.name || 'AMD Ryzen AI NPU';
      $('metricGpuPct').textContent = gpuPct !== null ? `${gpuPct.toFixed(1)}%` : '—';
      $('metricGpuName').textContent = gpu?.name || 'AMD Radeon iGPU';
      $('metricNpuMem').textContent = npu?.memory_shared_bytes != null ? formatBytes(npu.memory_shared_bytes) : '—';
      $('metricAvailRam').textContent = dev.system_memory_available_bytes != null ? formatBytes(dev.system_memory_available_bytes) : '—';
      const active = dev.server?.accelerator_busy ? 1 : 0;
      const queued = dev.server?.queued_requests ?? 0;
      $('metricQueueInfo').textContent = t('dash.activeQueued', { active, queued });
    } else {
      $('metricNpuPct').textContent = '—';
      $('metricNpuName').textContent = t('dash.idleTelemetry');
      $('metricGpuPct').textContent = '—';
      $('metricGpuName').textContent = t('dash.idleTelemetry');
      $('metricNpuMem').textContent = '—';
      $('metricAvailRam').textContent = '—';
      $('metricQueueInfo').textContent = t('dash.idleTelemetry');
    }

    if (state.env?.modelDiskFreeBytes) {
      $('metricDiskFree').textContent = formatBytes(state.env.modelDiskFreeBytes);
    }

    renderSparkline($('sparkNpu'), state.npuHistory, '--ryzen');
    renderSparkline($('sparkGpu'), state.gpuHistory, '--accent');
  }

  function renderLoadedModels() {
    const ps = state.server?.ps;
    const rawList = ps && Array.isArray(ps.models) ? ps.models : [];
    const list = rawList.filter((m) => (m.name || m.model) !== 'model-faker');
    $('dashLoadedCount').textContent = String(list.length);
    const box = $('dashLoadedList');
    if (list.length === 0) {
      box.className = 'empty-block';
      box.textContent = t('dash.noLoaded');
      return;
    }
    box.className = 'quick-model-list';
    box.innerHTML = list.map((m) => `
      <div class="quick-model-row">
        <div>
          <div class="mono" style="font-weight:600">${escapeHtml(m.name || m.model || 'unknown')}</div>
          <div class="muted" style="font-size:11.5px">${escapeHtml(m.details?.family || '')} ${m.details?.parameter_size ? '· ' + escapeHtml(m.details.parameter_size) : ''}</div>
        </div>
        <span class="pill pill-success">${m.size ? formatBytes(m.size) : 'Loaded'}</span>
      </div>
    `).join('');
  }

  function renderValidateCard() {
    const v = state.lastValidate;
    const chips = $('dashNpuChips');
    if (!v) {
      $('dashNpuHeadline').textContent = t('dash.npuUnchecked');
      chips.innerHTML = '';
      $('dashNpuHint').textContent = t('dash.npuHint');
      return;
    }
    const hasParsed = Boolean(v.parsed && typeof v.parsed === 'object');
    const p = hasParsed ? v.parsed : {};
    const ready = Boolean(v.ok && p.ready !== false);
    $('dashNpuHeadline').textContent = ready ? t('dash.npuReady') : t('dash.npuNotReady');

    const items = [];
    if (p.npu_platform) items.push(`<span class="pill pill-accent mono">${escapeHtml(p.npu_platform)}</span>`);
    if (typeof p.amd_device_found === 'boolean') {
      items.push(`<span class="pill ${p.amd_device_found ? 'pill-success' : 'pill-danger'}">${escapeHtml(p.amd_device_found ? t('dash.npuFound') : t('dash.npuMissing'))}</span>`);
    }
    if (typeof p.npu_driver_ok === 'boolean') {
      items.push(`<span class="pill ${p.npu_driver_ok ? 'pill-success' : 'pill-danger'}">${escapeHtml(p.npu_driver_ok ? t('dash.driverOk') : t('dash.driverOutdated'))}</span>`);
    }
    chips.innerHTML = items.join('');

    if (hasParsed) {
      if (ready) {
        $('dashNpuHint').textContent = t('dash.npuReadyDesc');
      } else if (typeof p.error === 'string' && p.error.trim()) {
        $('dashNpuHint').textContent = p.error.trim();
      } else if (p.amd_device_found === false) {
        $('dashNpuHint').textContent = t('dash.npuMissingDesc');
      } else if (p.npu_driver_ok === false) {
        $('dashNpuHint').textContent = t('dash.driverOutdatedDesc');
      } else {
        $('dashNpuHint').textContent = t('dash.npuFailDesc');
      }
    } else {
      $('dashNpuHint').textContent = (v.raw || '').trim().slice(0, 260) || t('dash.npuFailDesc');
    }
  }

  // ---- Rendering: Models ----
  function isEmbedModel(m) {
    const labels = Array.isArray(m.label) ? m.label : [];
    const family = (m.details?.family || '').toLowerCase();
    return m.model_kind === 'embedding' ||
      labels.includes('embeddings') ||
      labels.includes('embedding') ||
      family.startsWith('embed-');
  }

  function isRerankModel(m) {
    const labels = Array.isArray(m.label) ? m.label : [];
    return m.model_kind === 'rerank' ||
      labels.includes('reranking') ||
      labels.includes('rerank');
  }

  function isDecisionModel(m) {
    const labels = Array.isArray(m.label) ? m.label : [];
    return labels.includes('decision');
  }

  function isPureAsrModel(m) {
    const labels = Array.isArray(m.label) ? m.label : [];
    const family = (m.details?.family || '').toLowerCase();
    return labels.includes('transcription') ||
      family.startsWith('whisper') ||
      family === 'r2t2' ||
      family.startsWith('cohere-transcribe') ||
      family.startsWith('parakeet-tdt');
  }

  function isMainSlotModel(m) {
    return !isPureAsrModel(m) && !isDecisionModel(m);
  }

  function isChatModel(m) {
    return modelCaps(m).includes('chat');
  }

  function modelCaps(m) {
    const labels = Array.isArray(m.label) ? m.label : [];
    const caps = [];
    const embed = isEmbedModel(m);
    const rerank = isRerankModel(m);
    const decision = isDecisionModel(m);
    const pureAsr = isPureAsrModel(m);

    if (m.vlm || labels.includes('vision')) caps.push('vlm');
    if (m.asr || labels.includes('audio') || pureAsr) caps.push('audio');
    if (embed) caps.push('embed');
    if (rerank) caps.push('rerank');
    if (decision) caps.push('decision');
    if (m.details?.think || labels.includes('reasoning')) caps.push('think');
    if (!embed && !rerank && !decision && !pureAsr) caps.push('chat');
    return caps;
  }

  function updatePullRowProgress(tag, percent) {
    if (!tag) return;
    const rows = $('modelListContainer')?.querySelectorAll('.model-row') || [];
    for (const row of rows) {
      if (row.dataset.tag === tag) {
        const right = row.querySelector('.model-row-right');
        if (right) {
          right.innerHTML = `<span class="pill pill-accent mono">${Math.max(0, Math.min(100, Number(percent) || 0)).toFixed(0)}%</span>`;
        }
        break;
      }
    }
  }

  function renderModels() {
    const installed = state.models.filter((m) => m.installed);
    $('navInstalledBadge').textContent = String(installed.length);

    // On first load with 0 installed models, automatically show All catalog models instead of an empty screen.
    if (!state.modelFilterTouched && state.models.length > 0 && installed.length === 0 && state.modelFilter === 'installed') {
      state.modelFilter = 'all';
      $('modelFilterGroup').querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.filter === 'all');
      });
    }

    // Dashboard Quick Installed
    const quickBox = $('dashInstalledList');
    if (installed.length === 0) {
      quickBox.innerHTML = `<div class="empty-block">${escapeHtml(t('dash.noInstalled'))}</div>`;
    } else {
      quickBox.innerHTML = installed.slice(0, 6).map((m) => `
        <div class="quick-model-row">
          <div style="min-width:0">
            <div class="mono truncate" style="font-weight:600">${escapeHtml(m.name)}</div>
            <div class="muted" style="font-size:11.5px">${escapeHtml(m.details?.parameter_size || '')} · ${m.size ? formatBytes(m.size) : ''}</div>
          </div>
          <div class="btn-row">
            <button class="btn btn-xs btn-secondary" data-quick-serve="${escapeHtml(m.name)}">${escapeHtml(t('models.serveThis'))}</button>
            ${isChatModel(m) ? `<button class="btn btn-xs btn-primary" data-quick-chat="${escapeHtml(m.name)}">${escapeHtml(t('models.chatThis'))}</button>` : ''}
          </div>
        </div>
      `).join('');
      quickBox.querySelectorAll('[data-quick-serve]').forEach((b) => {
        b.onclick = () => quickServeModel(b.dataset.quickServe);
      });
      quickBox.querySelectorAll('[data-quick-chat]').forEach((b) => {
        b.onclick = () => quickChatModel(b.dataset.quickChat);
      });
    }

    // Filter list
    const q = state.modelSearch.trim().toLowerCase();
    const filtered = state.models.filter((m) => {
      if (state.modelFilter === 'installed' && !m.installed) return false;
      if (state.modelFilter === 'not-installed' && m.installed) return false;
      if (state.modelCap !== 'all' && !modelCaps(m).includes(state.modelCap)) return false;
      if (q) {
        const hay = `${m.name} ${m.details?.family || ''} ${m.backend || ''} ${(m.label || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const container = $('modelListContainer');
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-block">${escapeHtml(t('models.noMatch'))}</div>`;
    } else {
      container.innerHTML = filtered.map((m) => {
        const selected = m.name === state.selectedTag;
        const pullingThis = state.pull.active && state.pull.tag === m.name;
        const pills = [];
        if (m.vlm) pills.push('<span class="pill pill-accent">Vision</span>');
        if (isPureAsrModel(m)) {
          pills.push('<span class="pill pill-warning">ASR</span>');
        } else if (m.asr || (Array.isArray(m.label) && m.label.includes('audio'))) {
          pills.push('<span class="pill pill-warning">Audio</span>');
        }
        if (isEmbedModel(m)) pills.push('<span class="pill pill-success">Embed</span>');
        if (isRerankModel(m)) pills.push('<span class="pill pill-accent">Rerank</span>');
        if (isDecisionModel(m)) pills.push('<span class="pill pill-muted">Decision</span>');
        if (m.details?.think) pills.push('<span class="pill pill-ryzen">Think</span>');
        if (m.backend && m.backend.includes('oga')) pills.push('<span class="pill pill-muted">iGPU</span>');
        return `
          <div class="model-row ${selected ? 'selected' : ''}" data-tag="${escapeHtml(m.name)}">
            <div class="model-row-main">
              <div class="model-row-name mono">${escapeHtml(m.name)}</div>
              <div class="model-row-sub">
                <span>${escapeHtml(m.details?.parameter_size || '—')}</span>
                <span>·</span>
                <span>${escapeHtml(m.details?.quantization_level || '—')}</span>
                <span>·</span>
                <span class="mono">${m.size ? formatBytes(m.size) : '—'}</span>
                ${pills.join('')}
              </div>
            </div>
            <div class="model-row-right">
              ${pullingThis
                ? `<span class="pill pill-accent mono">${(state.pull.progress?.percent || 0).toFixed(0)}%</span>`
                : m.installed
                  ? `<span class="pill pill-success">${escapeHtml(t('models.installed'))}</span>`
                  : `<span class="pill pill-muted">${escapeHtml(t('models.notInstalled'))}</span>`}
            </div>
          </div>
        `;
      }).join('');
      container.querySelectorAll('.model-row').forEach((row) => {
        row.onclick = () => {
          state.selectedTag = row.dataset.tag;
          $('inspOutput').classList.add('hidden');
          renderModels();
        };
      });
    }

    renderModelInspector();
    populateModelSelects();
  }

  function renderModelInspector() {
    const model = state.models.find((m) => m.name === state.selectedTag);
    if (!model) {
      $('inspectorEmpty').classList.remove('hidden');
      $('inspectorBody').classList.add('hidden');
      return;
    }
    $('inspectorEmpty').classList.add('hidden');
    $('inspectorBody').classList.remove('hidden');

    $('inspTag').textContent = model.name;
    const pill = $('inspStatusPill');
    pill.textContent = model.installed ? t('models.installed') : t('models.notInstalled');
    pill.className = `pill ${model.installed ? 'pill-success' : 'pill-muted'}`;

    const badges = [];
    const covered = new Set();
    if (model.vlm) { badges.push('<span class="pill pill-accent">Vision</span>'); covered.add('vision'); }
    if (isPureAsrModel(model)) {
      badges.push('<span class="pill pill-warning">ASR</span>');
      covered.add('audio');
      covered.add('transcription');
    } else if (model.asr) {
      badges.push('<span class="pill pill-warning">Audio</span>');
      covered.add('audio');
    }
    if (isEmbedModel(model)) { badges.push('<span class="pill pill-success">Embed</span>'); covered.add('embeddings'); covered.add('embedding'); }
    if (isRerankModel(model)) { badges.push('<span class="pill pill-accent">Rerank</span>'); covered.add('reranking'); covered.add('rerank'); }
    if (isDecisionModel(model)) { badges.push('<span class="pill pill-muted">Decision</span>'); covered.add('decision'); }
    if (model.details?.think) { badges.push('<span class="pill pill-ryzen">Reasoning</span>'); covered.add('reasoning'); }
    if (Array.isArray(model.label)) {
      model.label.forEach((lbl) => {
        if (!covered.has(String(lbl).toLowerCase())) {
          badges.push(`<span class="pill pill-muted">${escapeHtml(lbl)}</span>`);
        }
      });
    }
    $('inspBadges').innerHTML = badges.join('');

    const roleHintEl = $('inspRoleHint');
    let roleHint = '';
    if (isPureAsrModel(model)) roleHint = t('models.roleAsr');
    else if (isEmbedModel(model)) roleHint = t('models.roleEmbed');
    else if (isRerankModel(model)) roleHint = t('models.roleRerank');
    else if (isDecisionModel(model)) roleHint = t('models.roleDecision');
    roleHintEl.textContent = roleHint;
    roleHintEl.classList.toggle('hidden', !roleHint);

    $('inspFamily').textContent = model.details?.family || '—';
    $('inspParams').textContent = model.details?.parameter_size || '—';
    $('inspQuant').textContent = model.details?.quantization_level || '—';
    $('inspCtx').textContent = model.default_context_length ? Number(model.default_context_length).toLocaleString() : '—';
    $('inspSize').textContent = model.size ? formatBytes(model.size) : '—';
    $('inspBackend').textContent = model.backend || 'flm';

    const pullingThis = state.pull.active && state.pull.tag === model.name;
    $('inspDownloadBtn').classList.toggle('hidden', pullingThis);
    $('inspDownloadBtn').textContent = model.installed ? t('models.redownload') : t('models.download');
    $('inspCancelBtn').classList.toggle('hidden', !pullingThis);
    $('inspChatBtn').classList.toggle('hidden', !isChatModel(model));
    $('inspRemoveBtn').classList.toggle('hidden', !model.installed);
  }

  function populateModelSelects() {
    const hasModels = state.models.length > 0;
    const srvSel = $('srvModelSelect');
    const prevSrv = state.pendingServerSelects.modelTag !== null
      ? state.pendingServerSelects.modelTag
      : srvSel.value;

    const mainCandidates = state.models.filter((m) => isMainSlotModel(m));
    const orderedMain = [
      ...mainCandidates.filter((m) => m.installed),
      ...mainCandidates.filter((m) => !m.installed),
    ];

    const srvOptions = [`<option value="">${escapeHtml(t('server.initialModelAuto'))}</option>`];
    const seen = new Set();
    for (const m of orderedMain) {
      if (seen.has(m.name)) continue;
      seen.add(m.name);
      const mark = m.installed ? '✓ ' : '';
      const suffix = isEmbedModel(m) ? ' [Embed]' : isRerankModel(m) ? ' [Rerank]' : '';
      srvOptions.push(`<option value="${escapeHtml(m.name)}">${mark}${escapeHtml(m.name)}${suffix}</option>`);
    }
    srvSel.innerHTML = srvOptions.join('');
    srvSel.value = seen.has(prevSrv) ? prevSrv : '';
    if (hasModels) state.pendingServerSelects.modelTag = null;

    // ASR, Embed & Decision companion selects (installed first, preserve active form value)
    const sortInstalledFirst = (list) => [...list.filter((m) => m.installed), ...list.filter((m) => !m.installed)];
    const asrModels = sortInstalledFirst(state.models.filter((m) => isPureAsrModel(m)));
    const embedModels = sortInstalledFirst(state.models.filter((m) => isEmbedModel(m)));
    const decisionModels = sortInstalledFirst(state.models.filter((m) => isDecisionModel(m)));

    const fillOptional = (el, list, pendingKey) => {
      if (!el) return;
      const current = state.pendingServerSelects[pendingKey] !== null
        ? state.pendingServerSelects[pendingKey]
        : el.value;
      const opts = [`<option value="">${escapeHtml(t('server.none'))}</option>`];
      const allowed = new Set();
      for (const m of list) {
        allowed.add(m.name);
        opts.push(`<option value="${escapeHtml(m.name)}">${m.installed ? '✓ ' : ''}${escapeHtml(m.name)}</option>`);
      }
      el.innerHTML = opts.join('');
      el.value = allowed.has(current) ? current : '';
      if (hasModels) state.pendingServerSelects[pendingKey] = null;
    };
    fillOptional($('srvAsrTag'), asrModels, 'asrTag');
    fillOptional($('srvEmbedTag'), embedModels, 'embedTag');
    fillOptional($('srvDecisionTag'), decisionModels, 'decisionTag');
    if (hasModels) {
      renderEndpointChips();
      updateServeCmdPreview();
    }

    // Chat model selector
    const chatSel = $('chatModelSelect');
    const prevChat = chatSel.value || state.server?.modelTag || '';
    const allChat = state.models.filter((m) => isChatModel(m));
    const chatCandidates = [...allChat.filter((m) => m.installed), ...allChat.filter((m) => !m.installed)];
    const chatOpts = chatCandidates.map((m) => `<option value="${escapeHtml(m.name)}">${m.installed ? '✓ ' : ''}${escapeHtml(m.name)}</option>`);
    chatSel.innerHTML = chatOpts.join('');
    if (prevChat && chatCandidates.some((m) => m.name === prevChat)) {
      chatSel.value = prevChat;
    } else if (chatCandidates.length > 0) {
      chatSel.value = chatCandidates[0].name;
    }
  }

  // ---- Pull Banner ----
  function renderPullBanner() {
    const banner = $('globalPullBanner');
    if (!state.pull.active) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    const p = state.pull.progress || {};
    $('pullBannerTag').textContent = state.pull.tag || '';
    if (p.event === 'verifying') {
      $('pullBannerFile').textContent = `${t('models.verifying')} (${p.file || ''})`;
    } else if (p.file) {
      const idx = p.totalFiles ? `[${p.index}/${p.totalFiles}] ` : '';
      $('pullBannerFile').textContent = `${idx}${p.file}`;
    } else {
      $('pullBannerFile').textContent = 'Connecting…';
    }
    const pct = Math.max(0, Math.min(100, Number(p.percent) || 0));
    $('pullBannerPct').textContent = `${pct.toFixed(1)}%`;
    $('pullBannerFill').style.width = `${pct.toFixed(1)}%`;
    $('pullBannerBytes').textContent = p.overallBytesTotal
      ? `${formatBytes(p.overallBytesDone || 0)} / ${formatBytes(p.overallBytesTotal)}`
      : `${formatBytes(p.fileBytesDone || 0)} / ${formatBytes(p.fileBytesTotal || 0)}`;
    $('pullBannerSpeed').textContent = p.speedBps > 0 ? `${formatBytes(p.speedBps)}/s` : '—';
  }

  // ---- Server Form Helpers ----
  function parseIntOr(raw, fallback) {
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : fallback;
  }

  function loadServerForm(cfg) {
    if (!cfg) return;
    state.pendingServerSelects = {
      modelTag: cfg.modelTag || '',
      asrTag: cfg.asrTag || '',
      embedTag: cfg.embedTag || '',
      decisionTag: cfg.decisionTag || '',
    };
    $('srvUseLocalDir').checked = Boolean(cfg.useLocalDir);
    $('srvCatalogModelBlock').classList.toggle('hidden', Boolean(cfg.useLocalDir));
    $('srvLocalDirBlock').classList.toggle('hidden', !cfg.useLocalDir);
    $('srvModelDir').value = cfg.modelDir || '';
    $('srvFamily').value = cfg.family || '';
    $('srvXclbin').value = cfg.xclbinFolder || '';
    $('srvModelSelect').value = cfg.modelTag || '';

    const pmode = cfg.powerMode || 'performance';
    $('srvPmodeGroup').querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.pmode === pmode);
    });

    const presets = ['0', '4096', '8192', '16384', '32768', '65536', '131072'];
    const ctxStr = String(cfg.ctxLen || 0);
    if (presets.includes(ctxStr)) {
      $('srvCtxLenPreset').value = ctxStr;
      $('srvCtxLenCustom').classList.add('hidden');
    } else {
      $('srvCtxLenPreset').value = 'custom';
      $('srvCtxLenCustom').value = ctxStr;
      $('srvCtxLenCustom').classList.remove('hidden');
    }

    $('srvMaxLoaded').value = String(cfg.maxLoadedModels || 1);
    $('srvPreemption').checked = Boolean(cfg.preemption);
    $('srvHostPreset').value = cfg.host === '0.0.0.0' ? '0.0.0.0' : '127.0.0.1';
    $('srvPort').value = String(cfg.port || 52625);
    $('srvCors').checked = cfg.cors !== false;
    $('srvCorsOrigins').value = cfg.corsOrigins || '';
    $('srvAsrTag').value = cfg.asrTag || '';
    $('srvEmbedTag').value = cfg.embedTag || '';
    $('srvDecisionTag').value = cfg.decisionTag || '';
    $('srvPrefixSlots').value = String(cfg.prefixSlots ?? -1);
    $('srvPrefixMb').value = String(cfg.prefixCacheMb ?? -1);
    $('srvSocket').value = String(cfg.socketConnections || 0);
    $('srvQueue').value = String(cfg.npuQueueLen || 0);

    const hasAdvanced = Boolean(
      cfg.asrTag || cfg.embedTag || cfg.decisionTag ||
      (cfg.prefixSlots != null && cfg.prefixSlots >= 0) ||
      (cfg.prefixCacheMb != null && cfg.prefixCacheMb >= 0) ||
      cfg.socketConnections > 0 || cfg.npuQueueLen > 0
    );
    if (hasAdvanced) $('srvAdvancedBox').open = true;

    if (state.models.length > 0) {
      state.pendingServerSelects = { modelTag: null, asrTag: null, embedTag: null, decisionTag: null };
    }
    updateServeCmdPreview();
  }

  function readServerForm() {
    const activePmode = $('srvPmodeGroup').querySelector('.seg-btn.active')?.dataset.pmode || 'performance';
    const ctxPreset = $('srvCtxLenPreset').value;
    const ctxLen = ctxPreset === 'custom'
      ? Math.max(0, parseIntOr($('srvCtxLenCustom').value, 0))
      : parseIntOr(ctxPreset, 0);

    return {
      modelTag: $('srvModelSelect').value || '',
      useLocalDir: $('srvUseLocalDir').checked,
      modelDir: $('srvModelDir').value.trim(),
      family: $('srvFamily').value.trim(),
      xclbinFolder: $('srvXclbin').value.trim(),
      host: $('srvHostPreset').value || '127.0.0.1',
      port: parseIntOr($('srvPort').value, 52625),
      powerMode: activePmode,
      ctxLen,
      maxLoadedModels: parseIntOr($('srvMaxLoaded').value, 1),
      cors: $('srvCors').checked,
      corsOrigins: $('srvCorsOrigins').value.trim(),
      preemption: $('srvPreemption').checked,
      asrTag: $('srvAsrTag').value || '',
      embedTag: $('srvEmbedTag').value || '',
      decisionTag: $('srvDecisionTag').value || '',
      prefixSlots: parseIntOr($('srvPrefixSlots').value, -1),
      prefixCacheMb: parseIntOr($('srvPrefixMb').value, -1),
      socketConnections: Math.max(0, parseIntOr($('srvSocket').value, 0)),
      npuQueueLen: Math.max(0, parseIntOr($('srvQueue').value, 0)),
    };
  }

  async function updateServeCmdPreview() {
    const cfg = readServerForm();
    renderEndpointChips();
    try {
      const res = await rpc('preview_serve_cmd', cfg);
      $('srvCmdPreview').textContent = res.command;
    } catch (e) {
      $('srvCmdPreview').textContent = `⚠ ${e.message}`;
    }
  }

  // ---- Logs ----
  function getFilteredLogs() {
    const q = state.logSearch.trim().toLowerCase();
    return state.logs.filter((entry) => {
      if (state.logFilter !== 'all' && entry.source !== state.logFilter) return false;
      if (q && !entry.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderLogs() {
    const filtered = getFilteredLogs();
    const term = $('logTerminal');
    term.innerHTML = filtered.slice(-1500).map((entry) => `
      <div class="log-line"><span class="log-tag ${escapeHtml(entry.source)}">[${escapeHtml(entry.source)}]</span>${escapeHtml(entry.text)}</div>
    `).join('');
    scrollLogsToBottom();
  }

  function appendLogEntry(entry) {
    state.logs.push(entry);
    if (state.logs.length > 5000) state.logs.shift();
    const q = state.logSearch.trim().toLowerCase();
    if (state.logFilter !== 'all' && entry.source !== state.logFilter) return;
    if (q && !entry.text.toLowerCase().includes(q)) return;
    const term = $('logTerminal');
    const div = document.createElement('div');
    div.className = 'log-line';
    div.innerHTML = `<span class="log-tag ${escapeHtml(entry.source)}">[${escapeHtml(entry.source)}]</span>${escapeHtml(entry.text)}`;
    term.appendChild(div);
    while (term.childElementCount > 1500) term.firstElementChild.remove();
    scrollLogsToBottom();
  }

  function scrollLogsToBottom() {
    if ($('logAutoScroll').checked) {
      const term = $('logTerminal');
      term.scrollTop = term.scrollHeight;
    }
  }

  // ---- Settings View ----
  function renderSettings() {
    const s = state.settings;
    const e = state.env;
    if (s) {
      $('setCloseToTray').checked = s.closeToTray !== false;
      $('setAutoStartServer').checked = Boolean(s.autoStartServer);
      $('setPreferModelscope').checked = Boolean(s.preferModelscope);
      $('inspModelscope').checked = Boolean(s.preferModelscope);
      $('chatSysPromptInput').value = s.chat?.systemPrompt || '';
      $('chatTemp').value = String(s.chat?.temperature ?? 0.7);
      $('chatTempVal').textContent = String(s.chat?.temperature ?? 0.7);
      $('chatMaxTokens').value = String(s.chat?.maxTokens ?? 2048);
    }
    if (e) {
      $('setAutoStartWin').checked = Boolean(e.autoStartEnabled);
      $('setFlmPath').textContent = e.flmExePath || '—';
      $('missingFlmBanner').classList.toggle('hidden', Boolean(e.flmExePath));

      const pathBadge = $('setPathBadge');
      pathBadge.textContent = e.inPath ? t('settings.inPath') : t('settings.notInPath');
      pathBadge.className = `pill ${e.inPath ? 'pill-success' : 'pill-warning'}`;
      $('setAddPathBtn').classList.toggle('hidden', Boolean(e.inPath || !e.flmExePath));

      $('setModelPath').value = e.modelPath || '';
      $('setDefaultPort').value = String(e.defaultPort || 52625);
      if (e.modelDiskTotalBytes > 0) {
        $('setDiskInfo').textContent = t('settings.diskFmt', {
          free: formatBytes(e.modelDiskFreeBytes),
          total: formatBytes(e.modelDiskTotalBytes),
        });
      }
    }
  }

  // ---- Safe Markdown Renderer for Playground ----
  function formatInlineMarkdown(line) {
    const inlineCodes = [];
    let s = line.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code>${code}</code>`);
      return `@@ICODE_${idx}@@`;
    });
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^\w*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    inlineCodes.forEach((html, idx) => {
      s = s.replace(`@@ICODE_${idx}@@`, html);
    });
    return s;
  }

  function parseTableRow(line) {
    let s = line.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
    return s.split('|').map((c) => c.trim());
  }

  function isTableSeparator(line) {
    const trimmed = line.trim();
    if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
    return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
  }

  function renderMarkdown(raw) {
    const escaped = escapeHtml(raw || '');
    const codeBlocks = [];
    const makeCodeBlock = (lang, code) => {
      const idx = codeBlocks.length;
      const label = lang || 'text';
      codeBlocks.push(`
        <div class="code-block-wrap">
          <div class="code-block-head">
            <span>${label}</span>
            <button class="btn btn-xs btn-ghost copy-code-btn" data-code-idx="${idx}">${escapeHtml(t('common.copy'))}</button>
          </div>
          <pre><code>${code}</code></pre>
        </div>
      `);
      return `@@CODEBLOCK_${idx}@@`;
    };

    let text = escaped.replace(/```([a-zA-Z0-9_+-]*)[ \t]*\n([\s\S]*?)```/g, (_, lang, code) => makeCodeBlock(lang, code));
    // Handle an unclosed trailing code fence gracefully during live streaming
    text = text.replace(/```([a-zA-Z0-9_+-]*)[ \t]*\n([\s\S]*)$/, (_, lang, code) => makeCodeBlock(lang, code));

    const lines = text.split('\n');
    const html = [];
    let listTag = null;
    const closeList = () => {
      if (listTag) {
        html.push(`</${listTag}>`);
        listTag = null;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith('@@CODEBLOCK_')) {
        closeList();
        html.push(trimmed);
      } else if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        closeList();
        const headers = parseTableRow(line);
        i += 2;
        const bodyRows = [];
        while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|') && !lines[i].trim().startsWith('@@CODEBLOCK_')) {
          bodyRows.push(parseTableRow(lines[i]));
          i++;
        }
        i--;
        const headHtml = headers.map((h) => `<th>${formatInlineMarkdown(h)}</th>`).join('');
        const bodyHtml = bodyRows.map((cells) =>
          `<tr>${headers.map((_, ci) => `<td>${formatInlineMarkdown(cells[ci] ?? '')}</td>`).join('')}</tr>`
        ).join('');
        html.push(`<div class="md-table-wrap"><table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`);
      } else if (/^[-*_]{3,}$/.test(trimmed)) {
        closeList();
        html.push('<hr>');
      } else if (/^#{3,6}\s+/.test(trimmed)) {
        closeList();
        html.push(`<h4>${formatInlineMarkdown(trimmed.replace(/^#{3,6}\s+/, ''))}</h4>`);
      } else if (/^#{1,2}\s+/.test(trimmed)) {
        closeList();
        html.push(`<h3>${formatInlineMarkdown(trimmed.replace(/^#{1,2}\s+/, ''))}</h3>`);
      } else if (/^&gt;\s?/.test(trimmed)) {
        closeList();
        html.push(`<blockquote>${formatInlineMarkdown(trimmed.replace(/^&gt;\s?/, ''))}</blockquote>`);
      } else if (/^\s*[-*+]\s+/.test(line)) {
        if (listTag !== 'ul') { closeList(); html.push('<ul>'); listTag = 'ul'; }
        html.push(`<li>${formatInlineMarkdown(line.replace(/^\s*[-*+]\s+/, ''))}</li>`);
      } else if (/^\s*\d+\.\s+/.test(line)) {
        if (listTag !== 'ol') { closeList(); html.push('<ol>'); listTag = 'ol'; }
        html.push(`<li>${formatInlineMarkdown(line.replace(/^\s*\d+\.\s+/, ''))}</li>`);
      } else if (trimmed === '') {
        closeList();
      } else {
        closeList();
        html.push(`<p>${formatInlineMarkdown(line)}</p>`);
      }
    }
    closeList();

    let finalHtml = html.join('');
    codeBlocks.forEach((blk, idx) => {
      finalHtml = finalHtml.replace(`@@CODEBLOCK_${idx}@@`, blk);
    });
    return finalHtml;
  }

  function extractThinkTags(content, explicitReasoning) {
    let reasoning = explicitReasoning || '';
    let visible = content || '';
    const match = visible.match(/<think>([\s\S]*?)(?:<\/think>|$)/);
    if (match) {
      reasoning = (reasoning ? reasoning + '\n' : '') + match[1].trim();
      visible = visible.replace(/<think>[\s\S]*?(?:<\/think>|$)/, '').trimStart();
    }
    return { reasoning, visible };
  }

  function buildAssistantBubbleHtml(m, preserveThinkOpen = null) {
    const { reasoning, visible } = extractThinkTags(m.content, m.reasoning);
    const thinkOpen = preserveThinkOpen !== null ? preserveThinkOpen : (m.streaming && !visible);
    const thinkHtml = reasoning
      ? `<details class="think-box" ${thinkOpen ? 'open' : ''}><summary>${escapeHtml(t('chat.thinking'))}</summary><div class="think-content">${escapeHtml(reasoning)}</div></details>`
      : '';
    const bodyHtml = visible
      ? `<div class="md-body">${renderMarkdown(visible)}</div>`
      : (m.streaming ? '<span class="spinner"></span>' : '');
    return `${thinkHtml}${bodyHtml}`;
  }

  function buildAssistantMetaHtml(m, idx) {
    if (m.streaming) return '';
    const { visible } = extractThinkTags(m.content, m.reasoning);
    const hasCopy = Boolean(visible && !m.error);
    if (!m.meta && !hasCopy) return '';
    const metaSpan = m.meta ? `<span>${escapeHtml(m.meta)}</span>` : '';
    const copyBtn = hasCopy
      ? `<button class="msg-copy-btn" data-copy-msg="${idx}">${escapeHtml(t('common.copy'))}</button>`
      : '';
    return `<div class="msg-meta">${metaSpan}${copyBtn}</div>`;
  }

  function wireCopyButtons(rootEl) {
    rootEl.querySelectorAll('.copy-code-btn').forEach((btn) => {
      btn.onclick = () => {
        const pre = btn.closest('.code-block-wrap')?.querySelector('pre code');
        if (pre) copyText(pre.textContent || '');
      };
    });
    rootEl.querySelectorAll('.msg-copy-btn').forEach((btn) => {
      btn.onclick = () => {
        const msg = state.chatHistory[Number(btn.dataset.copyMsg)];
        if (msg) {
          const { visible } = extractThinkTags(msg.content, msg.reasoning);
          copyText(visible || msg.content || '');
        }
      };
    });
  }

  let streamRafId = 0;
  function scheduleStreamRender() {
    if (streamRafId) return;
    streamRafId = requestAnimationFrame(() => {
      streamRafId = 0;
      updateActiveAssistantBubble();
    });
  }

  function updateActiveAssistantBubble() {
    const idx = state.chatHistory.length - 1;
    if (idx < 0) return;
    const m = state.chatHistory[idx];
    if (!m || m.role !== 'assistant') return;
    const box = $('chatMessages');
    const row = box.querySelector(`.msg-row.assistant[data-msg-idx="${idx}"]`);
    if (!row) {
      renderChatMessages();
      return;
    }
    const nearBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 96;
    const bubble = row.querySelector('.msg-bubble');
    if (bubble) {
      const existingThink = bubble.querySelector('.think-box');
      const preserveOpen = existingThink ? existingThink.open : null;
      bubble.innerHTML = buildAssistantBubbleHtml(m, preserveOpen);
    }
    const existingMeta = row.querySelector('.msg-meta');
    if (existingMeta) existingMeta.remove();
    const metaHtml = buildAssistantMetaHtml(m, idx);
    if (metaHtml) {
      row.insertAdjacentHTML('beforeend', metaHtml);
    }
    wireCopyButtons(row);
    if (nearBottom) {
      box.scrollTop = box.scrollHeight;
    }
  }

  function renderChatMessages() {
    if (streamRafId) {
      cancelAnimationFrame(streamRafId);
      streamRafId = 0;
    }
    const box = $('chatMessages');
    if (state.chatHistory.length === 0) {
      box.innerHTML = `
        <div class="chat-empty">
          <div class="chat-empty-title">${escapeHtml(t('chat.welcomeTitle'))}</div>
          <div class="chat-empty-sub">${escapeHtml(t('chat.welcomeSub'))}</div>
        </div>
      `;
      return;
    }

    box.innerHTML = state.chatHistory.map((m, idx) => {
      if (m.role === 'user') {
        return `
          <div class="msg-row user">
            <div class="msg-bubble">${escapeHtml(m.content).replace(/\n/g, '<br>')}</div>
          </div>
        `;
      }
      return `
        <div class="msg-row assistant" data-msg-idx="${idx}">
          <div class="msg-bubble">${buildAssistantBubbleHtml(m)}</div>
          ${buildAssistantMetaHtml(m, idx)}
        </div>
      `;
    }).join('');

    wireCopyButtons(box);
    box.scrollTop = box.scrollHeight;
  }

  // ---- Actions ----
  function applyServerResult(res) {
    if (!res) return;
    if (res.savedServer && state.settings) {
      state.settings.server = res.savedServer;
    }
    state.server = res;
    renderServerChrome();
  }

  async function startServeWithLock(cfg) {
    if (state.serverBusy) return false;
    state.serverBusy = true;
    renderServerChrome();
    try {
      const res = await rpc('start_serve', cfg);
      applyServerResult(res);
      return true;
    } catch (e) {
      toast(e.message, 'error');
      return false;
    } finally {
      state.serverBusy = false;
      renderServerChrome();
    }
  }

  async function stopServeWithLock() {
    if (state.serverBusy) return;
    state.serverBusy = true;
    renderServerChrome();
    try {
      const res = await rpc('stop_serve');
      applyServerResult(res);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      state.serverBusy = false;
      renderServerChrome();
    }
  }

  async function refreshModels() {
    try {
      const res = await rpc('refresh_models');
      state.models = res.models || [];
      renderModels();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function quickServeModel(tag) {
    const model = state.models.find((m) => m.name === tag);
    const baseCfg = readServerForm();
    let cfg = { ...baseCfg, useLocalDir: false, modelTag: tag };
    let notice = '';

    if (model && isPureAsrModel(model)) {
      cfg = { ...baseCfg, useLocalDir: false, modelTag: '', asrTag: tag };
      notice = t('server.quickRoutedAsr', { tag });
    } else if (model && isDecisionModel(model)) {
      cfg = { ...baseCfg, useLocalDir: false, modelTag: '', decisionTag: tag };
      notice = t('server.quickRoutedDecision', { tag });
    } else if (model && isEmbedModel(model)) {
      cfg = {
        ...baseCfg,
        useLocalDir: false,
        modelTag: tag,
        embedTag: baseCfg.embedTag === tag ? '' : baseCfg.embedTag,
      };
    }

    loadServerForm(cfg);
    switchView('server');
    const ok = await startServeWithLock(cfg);
    if (ok && notice) toast(notice, 'info');
  }

  async function quickChatModel(tag) {
    const model = state.models.find((m) => m.name === tag);
    if (model && !isChatModel(model)) return;
    $('chatModelSelect').value = tag;
    switchView('chat');
    if (!state.server.running && !state.server.starting) {
      const cfg = { ...readServerForm(), useLocalDir: false, modelTag: tag };
      loadServerForm(cfg);
      await startServeWithLock(cfg);
    }
  }

  async function sendChatMessage() {
    const text = $('chatInput').value.trim();
    if (!text || state.chatStreaming) return;
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    const model = $('chatModelSelect').value;
    if (!model) {
      toast(t('chat.noModelSelected'), 'error');
      return;
    }

    $('chatInput').value = '';
    state.chatHistory.push({ role: 'user', content: text });
    const assistantMsg = { role: 'assistant', content: '', reasoning: '', streaming: true, error: false, meta: '' };
    state.chatHistory.push(assistantMsg);
    state.chatStreaming = true;
    $('chatSendBtn').classList.add('hidden');
    $('chatStopBtn').classList.remove('hidden');
    renderChatMessages();

    const apiMessages = [];
    const sys = $('chatSysPromptInput').value.trim();
    if (sys) apiMessages.push({ role: 'system', content: sys });
    for (const m of state.chatHistory.slice(0, -1)) {
      if (m.error) continue;
      if (m.role === 'assistant') {
        const clean = extractThinkTags(m.content, m.reasoning).visible.trim();
        if (!clean) continue;
        apiMessages.push({ role: 'assistant', content: clean });
      } else if (m.content) {
        apiMessages.push({ role: m.role, content: m.content });
      }
    }

    const tempVal = parseFloat($('chatTemp').value);
    const maxTokVal = parseInt($('chatMaxTokens').value, 10);

    try {
      const res = await rpc('chat_send', {
        model,
        messages: apiMessages,
        temperature: Number.isFinite(tempVal) ? tempVal : 0.7,
        maxTokens: Number.isFinite(maxTokVal) && maxTokVal > 0 ? maxTokVal : 2048,
      });
      state.activeStreamId = res.streamId;
    } catch (e) {
      assistantMsg.streaming = false;
      assistantMsg.error = true;
      assistantMsg.content = `⚠️ ${e.message}`;
      state.chatStreaming = false;
      $('chatSendBtn').classList.remove('hidden');
      $('chatStopBtn').classList.add('hidden');
      renderChatMessages();
    }
  }

  // ---- Backend Push Event Handler ----
  function handleBackendEvent(event, data) {
    switch (event) {
      case 'server_state':
        state.server = data;
        renderServerChrome();
        break;

      case 'server_exited':
        if (data?.unexpected) {
          toast(t('server.unexpectedExit', { error: data.error || `code ${data.exitCode}` }), 'error');
        }
        break;

      case 'telemetry':
        state.server.ps = data.ps;
        state.server.devices = data.devices;
        if (data.devices && Array.isArray(data.devices.devices)) {
          const npu = data.devices.devices.find((d) => d.device === 'npu');
          const gpu = data.devices.devices.find((d) => d.device === 'gpu');
          if (npu && npu.utilization_percent != null) {
            state.npuHistory.push(Number(npu.utilization_percent));
            if (state.npuHistory.length > 30) state.npuHistory.shift();
          }
          if (gpu && gpu.utilization_percent != null) {
            state.gpuHistory.push(Number(gpu.utilization_percent));
            if (state.gpuHistory.length > 30) state.gpuHistory.shift();
          }
        }
        renderTelemetry();
        renderLoadedModels();
        break;

      case 'models_updated':
        state.models = data.models || [];
        renderModels();
        break;

      case 'pull_state':
        state.pull = data;
        renderPullBanner();
        renderModels();
        break;

      case 'pull_progress':
        state.pull.active = true;
        state.pull.tag = data.tag;
        state.pull.progress = data.progress;
        renderPullBanner();
        if (state.view === 'models') {
          updatePullRowProgress(data.tag, data.progress?.percent);
        }
        break;

      case 'pull_done':
        state.pull.active = false;
        renderPullBanner();
        renderModels();
        if (data.ok) toast(t('models.pullDoneOk', { tag: data.tag }), 'success');
        else toast(t('models.pullDoneFail', { tag: data.tag, code: data.exitCode }), 'error');
        break;

      case 'log':
        appendLogEntry({ source: data.source || 'system', text: data.text || '' });
        break;

      case 'chat_delta': {
        if (data.streamId !== state.activeStreamId) return;
        const last = state.chatHistory[state.chatHistory.length - 1];
        if (last && last.role === 'assistant') {
          if (data.reasoning) last.reasoning += data.reasoning;
          if (data.content) last.content += data.content;
          scheduleStreamRender();
        }
        break;
      }

      case 'chat_done': {
        if (data.streamId !== state.activeStreamId) return;
        if (streamRafId) {
          cancelAnimationFrame(streamRafId);
          streamRafId = 0;
        }
        const last = state.chatHistory[state.chatHistory.length - 1];
        if (last && last.role === 'assistant') {
          last.streaming = false;
          if (!data.ok && data.error) {
            last.error = !last.content;
            last.content += (last.content ? '\n\n' : '') + `⚠️ ${data.error}`;
          } else {
            const parts = [];
            if (data.tps > 0) parts.push(`${data.tps.toFixed(1)} tok/s`);
            if (data.ttftMs > 0) parts.push(`TTFT ${Math.round(data.ttftMs)} ms`);
            if (data.tokens > 0) parts.push(`${data.tokens} tok`);
            if (data.cancelled) parts.push(t('chat.stopped'));
            last.meta = parts.join(' · ');
          }
        }
        state.chatStreaming = false;
        $('chatSendBtn').classList.remove('hidden');
        $('chatStopBtn').classList.add('hidden');
        updateActiveAssistantBubble();
        break;
      }

      case 'system_theme':
        state.systemDark = Boolean(data.systemDark);
        applyTheme(state.theme, data.effectiveDark);
        break;
    }
  }

  function renderAll() {
    renderServerChrome();
    renderValidateCard();
    renderPullBanner();
    renderModels();
    renderLogs();
    renderSettings();
    renderChatMessages();
  }

  // ---- Wire DOM Listeners ----
  function wireEvents() {
    // Nav
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.onclick = () => switchView(btn.dataset.view);
    });

    // Theme toggles (topbar + settings)
    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.onclick = () => savePartialSettings({ theme: btn.dataset.themeChoice });
    });

    // Language toggles (topbar + settings)
    document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
      btn.onclick = () => savePartialSettings({ language: btn.dataset.langChoice });
    });

    // Copy endpoint
    $('topbarEndpoint').onclick = () => copyText($('topbarEndpoint').textContent);
    $('dashEndpoint').onclick = () => copyText($('dashEndpoint').textContent);

    // Rail quick actions
    $('railQuickToggle').onclick = async () => {
      if (state.server.running || state.server.starting) {
        await stopServeWithLock();
      } else {
        await startServeWithLock(readServerForm());
      }
    };
    $('railOpenTerminal').onclick = () => rpc('open_terminal');

    // Dashboard actions
    $('dashStartBtn').onclick = () => startServeWithLock(readServerForm());
    $('dashStopBtn').onclick = () => stopServeWithLock();
    $('dashOpenChatBtn').onclick = () => switchView('chat');
    $('dashManageModelsBtn').onclick = () => switchView('models');
    $('dashValidateBtn').onclick = async () => {
      $('dashNpuHeadline').textContent = t('dash.npuChecking');
      $('dashValidateBtn').disabled = true;
      try {
        state.lastValidate = await rpc('validate_npu');
        renderValidateCard();
      } catch (e) {
        toast(e.message, 'error');
      } finally {
        $('dashValidateBtn').disabled = false;
      }
    };

    // Global Pull Cancel
    $('pullBannerCancel').onclick = () => rpc('cancel_pull');

    // Models filters & search
    $('modelFilterGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.onclick = () => {
        state.modelFilterTouched = true;
        state.modelFilter = btn.dataset.filter;
        $('modelFilterGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderModels();
      };
    });
    $('modelCapFilters').querySelectorAll('.chip-btn').forEach((btn) => {
      btn.onclick = () => {
        state.modelCap = btn.dataset.cap;
        $('modelCapFilters').querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderModels();
      };
    });
    $('modelSearchInput').oninput = (e) => {
      state.modelSearch = e.target.value;
      renderModels();
    };
    $('modelsRefreshBtn').onclick = () => refreshModels();

    // Model inspector actions
    $('inspDownloadBtn').onclick = async () => {
      if (!state.selectedTag) return;
      try {
        await rpc('start_pull', {
          tag: state.selectedTag,
          force: $('inspForce').checked,
          modelscope: $('inspModelscope').checked,
        });
        toast(t('models.pullStarted', { tag: state.selectedTag }), 'info');
      } catch (e) { toast(e.message, 'error'); }
    };
    $('inspCancelBtn').onclick = () => rpc('cancel_pull');
    $('inspServeBtn').onclick = () => state.selectedTag && quickServeModel(state.selectedTag);
    $('inspChatBtn').onclick = () => state.selectedTag && quickChatModel(state.selectedTag);
    $('inspPreviewBtn').onclick = async () => {
      if (!state.selectedTag) return;
      try {
        const res = await rpc('preview_pull', {
          tag: state.selectedTag,
          force: $('inspForce').checked,
          modelscope: $('inspModelscope').checked,
        });
        $('inspOutput').textContent = res.output || '(no output)';
        $('inspOutput').classList.remove('hidden');
      } catch (e) { toast(e.message, 'error'); }
    };
    $('inspCheckBtn').onclick = async () => {
      if (!state.selectedTag) return;
      $('inspCheckBtn').disabled = true;
      try {
        const res = await rpc('check_model', {
          tag: state.selectedTag,
          modelscope: $('inspModelscope').checked,
        });
        $('inspOutput').textContent = res.output || (res.ok ? 'OK' : 'Failed');
        $('inspOutput').classList.remove('hidden');
      } catch (e) { toast(e.message, 'error'); }
      finally { $('inspCheckBtn').disabled = false; }
    };
    $('inspRemoveBtn').onclick = async () => {
      if (!state.selectedTag) return;
      const tag = state.selectedTag;
      const ok = await showConfirmModal(
        t('models.confirmRemoveTitle'),
        t('models.confirmRemoveMsg', { tag })
      );
      if (!ok) return;
      try {
        const res = await rpc('remove_model', { tag });
        if (res.models) state.models = res.models;
        renderModels();
        toast(t('models.removed', { tag }), 'success');
      } catch (e) { toast(e.message, 'error'); }
    };

    // Server form controls
    const serverInputs = [
      'srvUseLocalDir', 'srvModelSelect', 'srvModelDir', 'srvFamily', 'srvXclbin',
      'srvCtxLenPreset', 'srvCtxLenCustom', 'srvMaxLoaded', 'srvPreemption',
      'srvHostPreset', 'srvPort', 'srvCors', 'srvCorsOrigins',
      'srvAsrTag', 'srvEmbedTag', 'srvDecisionTag', 'srvPrefixSlots', 'srvPrefixMb', 'srvSocket', 'srvQueue',
    ];
    const textNumberInputs = new Set([
      'srvModelDir', 'srvFamily', 'srvXclbin', 'srvCtxLenCustom',
      'srvPort', 'srvCorsOrigins', 'srvPrefixSlots', 'srvPrefixMb', 'srvSocket', 'srvQueue',
    ]);
    serverInputs.forEach((id) => {
      const el = $(id);
      if (!el) return;
      const onChange = () => {
        if (id === 'srvModelSelect') state.pendingServerSelects.modelTag = null;
        if (id === 'srvAsrTag') state.pendingServerSelects.asrTag = null;
        if (id === 'srvEmbedTag') state.pendingServerSelects.embedTag = null;
        if (id === 'srvDecisionTag') state.pendingServerSelects.decisionTag = null;
        if (id === 'srvUseLocalDir') {
          const local = $('srvUseLocalDir').checked;
          $('srvCatalogModelBlock').classList.toggle('hidden', local);
          $('srvLocalDirBlock').classList.toggle('hidden', !local);
        }
        if (id === 'srvCtxLenPreset') {
          $('srvCtxLenCustom').classList.toggle('hidden', $('srvCtxLenPreset').value !== 'custom');
        }
        updateServeCmdPreview();
      };
      el.addEventListener('change', onChange);
      if (textNumberInputs.has(id)) {
        el.addEventListener('input', onChange);
      }
    });
    $('srvErrorLogsBtn').onclick = () => switchView('logs');
    $('srvPmodeGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.onclick = () => {
        $('srvPmodeGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        updateServeCmdPreview();
      };
    });
    $('srvBrowseModelDir').onclick = async () => {
      const res = await rpc('pick_folder', { title: t('server.localDirPath'), initialDir: $('srvModelDir').value });
      if (res.path) {
        $('srvModelDir').value = res.path;
        updateServeCmdPreview();
      }
    };
    $('srvCopyCmdBtn').onclick = () => copyText($('srvCmdPreview').textContent);

    const startOrRestart = () => startServeWithLock(readServerForm());
    $('srvStartBtn').onclick = startOrRestart;
    $('srvRestartBtn').onclick = startOrRestart;
    $('srvStopBtn').onclick = () => stopServeWithLock();

    // Chat controls
    $('chatSysPromptToggle').onclick = () => $('chatSysPromptDrawer').classList.toggle('hidden');
    const persistChatSettings = () => {
      const tempVal = parseFloat($('chatTemp').value);
      const maxTokVal = parseInt($('chatMaxTokens').value, 10);
      savePartialSettings({
        chat: {
          systemPrompt: $('chatSysPromptInput').value,
          temperature: Number.isFinite(tempVal) ? tempVal : 0.7,
          maxTokens: Number.isFinite(maxTokVal) && maxTokVal > 0 ? maxTokVal : 2048,
        },
      });
    };
    $('chatTemp').oninput = () => { $('chatTempVal').textContent = $('chatTemp').value; };
    $('chatTemp').onchange = persistChatSettings;
    $('chatMaxTokens').onchange = persistChatSettings;
    $('chatSysPromptInput').onchange = persistChatSettings;
    $('chatClearBtn').onclick = () => {
      if (state.chatStreaming) {
        state.activeStreamId += 1;
        state.chatStreaming = false;
        $('chatSendBtn').classList.remove('hidden');
        $('chatStopBtn').classList.add('hidden');
        rpc('chat_stop').catch(() => {});
      }
      state.chatHistory = [];
      renderChatMessages();
    };
    $('chatQuickStartBtn').onclick = async () => {
      const model = $('chatModelSelect').value;
      const cfg = { ...readServerForm(), useLocalDir: false, modelTag: model };
      loadServerForm(cfg);
      await startServeWithLock(cfg);
    };
    $('chatSendBtn').onclick = () => sendChatMessage();
    $('chatStopBtn').onclick = () => rpc('chat_stop');
    $('chatInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendChatMessage();
      }
    });

    // Logs controls
    $('logSourceFilter').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.onclick = () => {
        state.logFilter = btn.dataset.source;
        $('logSourceFilter').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderLogs();
      };
    });
    $('logSearchInput').oninput = (e) => {
      state.logSearch = e.target.value;
      renderLogs();
    };
    $('logCopyBtn').onclick = () => {
      const txt = getFilteredLogs().map((l) => `[${l.source}] ${l.text}`).join('\n');
      copyText(txt);
    };
    $('logExportBtn').onclick = async () => {
      try {
        const res = await rpc('export_logs', { title: t('logs.export') });
        if (res.saved) toast(t('logs.exported', { path: res.path }), 'success');
      } catch (e) { toast(e.message, 'error'); }
    };
    $('logClearBtn').onclick = async () => {
      await rpc('clear_logs');
      state.logs = [];
      renderLogs();
    };

    // Settings controls
    $('setCloseToTray').onchange = () => savePartialSettings({ closeToTray: $('setCloseToTray').checked });
    $('setAutoStartServer').onchange = () => savePartialSettings({ autoStartServer: $('setAutoStartServer').checked });
    $('setPreferModelscope').onchange = async () => {
      const v = $('setPreferModelscope').checked;
      $('inspModelscope').checked = v;
      await savePartialSettings({ preferModelscope: v });
      updateServeCmdPreview();
    };
    $('setAutoStartWin').onchange = async () => {
      try {
        const res = await rpc('update_env', { autoStart: $('setAutoStartWin').checked });
        state.env = res.env;
        renderSettings();
      } catch (e) {
        toast(e.message, 'error');
        renderSettings();
      }
    };
    $('setBrowseModelPath').onclick = async () => {
      const res = await rpc('pick_folder', { title: t('settings.modelPath'), initialDir: $('setModelPath').value });
      if (res.path) $('setModelPath').value = res.path;
    };
    $('setOpenModelPath').onclick = () => rpc('open_folder', { path: $('setModelPath').value });
    $('setSaveEnvBtn').onclick = async () => {
      try {
        const res = await rpc('update_env', {
          modelPath: $('setModelPath').value.trim(),
          defaultPort: parseIntOr($('setDefaultPort').value, 52625),
        });
        state.env = res.env;
        if (res.settings) {
          state.settings = res.settings;
          if (!state.server.running && !state.server.starting && res.settings.server) {
            $('srvPort').value = String(res.settings.server.port || 52625);
            updateServeCmdPreview();
          }
        }
        if (res.models) state.models = res.models;
        renderAll();
        toast(t('settings.envSaved'), 'success');
      } catch (e) { toast(e.message, 'error'); }
    };
    $('setAddPathBtn').onclick = async () => {
      try {
        const res = await rpc('add_to_path');
        state.env = res.env;
        renderSettings();
        toast(t('settings.addedToPath'), 'success');
      } catch (e) { toast(e.message, 'error'); }
    };
    $('setOpenTerminalBtn').onclick = () => rpc('open_terminal');
    $('setOpenDocsBtn').onclick = () => rpc('open_external_url', { url: 'https://fastflowlm.com/docs/' });
    $('setQuitAppBtn').onclick = () => rpc('quit_app');
  }

  // ---- Bootstrap ----
  async function boot() {
    wireEvents();
    try {
      const data = await rpc('bootstrap');
      state.settings = data.settings;
      state.env = data.env;
      state.version = data.version || '';
      state.models = Array.isArray(data.models) ? data.models : [];
      state.server = data.server || state.server;
      state.pull = data.pull || state.pull;
      state.lastValidate = data.lastValidate || null;
      state.logs = Array.isArray(data.logs) ? data.logs : [];
      state.systemDark = Boolean(data.systemDark);

      applyTheme(data.settings?.theme || 'system', data.effectiveDark);
      loadServerForm(data.settings?.server);
      applyLanguage(data.effectiveLanguage || 'zh');

      if (state.models.length === 0 && state.env?.flmExePath) {
        refreshModels();
      }
    } catch (e) {
      toast(e.message || 'Bootstrap failed', 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
