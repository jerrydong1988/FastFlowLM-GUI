(() => {
  'use strict';

  // ---- Bilingual Dictionary (zh-CN / en-US) ----
  const I18N = {
    zh: {
      'pmode.default': '默认',
      'test.bench': '基准测试 ×3',
      'test.changed': '已恢复原服务，请核对服务配置。',
      'test.wait': '正在核实已加载的模型',
      'test.options': '生成选项',
      'test.diagnose': '接口诊断',
      'test.route': '预览路由',
      'test.run': '发送请求',
      'test.silent': '检测到静音，未提交转写。',
      'test.details': '引擎用量',
      'test.tools': '工具调用（仅展示）',
      'test.video': '视频',
      'test.unsupported': '所选模型不支持该附件，或附件总量过大。',
      'test.once': '此模型仅使用当前输入',
      'test.example': '填入示例',
      'test.done': '完成',
      'test.dims': '维度',
      'test.hint': '可选。填写 JSON 对象以测试 tools、tool_choice 或 response_format。不会执行工具。',
      'test.sampling': '推理强度',
      'test.invalid': '选项无效，请检查数值与 JSON。',
      'test.noSpeech': '未识别到语音',
      'test.unsaved': '设置写入失败，请检查配置目录。',
      'eng.default': '引擎默认',
      'eng.original': '原始尺寸',
      'eng.scan': '检查模型更新',
      'eng.upgrade': '更新模型文件',
      'eng.none': '未发现可更新项，仅支持符合条件的已安装 OGA hip-ep 模型。',
      'eng.scanError': '有模型无法核实更新，请检查网络后重试。',
      'eng.available': '可更新',
      'eng.select': '选择',
      'eng.hint': '留空沿用引擎默认值。自动选模启用后，可在对话页选择 auto 或预览路由。',
      'eng.group0': '执行与智能路由',
      'eng.backend': '执行后端',
      'eng.kv-cache-bits': 'Core KV 位宽',
      'eng.prefill-chunk-len': '预填充分块长度',
      'eng.auto-model': '自动选模（实验性）',
      'eng.auto-models': '路由候选模型（英文逗号分隔）',
      'eng.think': '本地目录 · 思考',
      'eng.tools': '本地目录 · 工具',
      'eng.model-extension': '模型扩展清单（每行一个可信本地路径）',
      'eng.group1': '缓存与磁盘',
      'eng.hot-context-protect-tokens': '上下文保护阈值（token）',
      'eng.hot-context-idle-ttl': '保护空闲时限（秒）',
      'eng.hotContextHint': '缓存达到阈值后，模型在空闲时限内受保护，避免切换时被卸载。留空使用引擎默认值（普通请求 32768 token、3600 秒，auto 请求 8192 token、900 秒）。阈值填 0 关闭保护，时限填 0 立即过期。',
      'eng.prefix-min-gain': '快照最小增量（token）',
      'eng.prefix-min-boundary': '最小共享前缀（token）',
      'eng.kv-spill-dir': '会话缓存目录（停止服务时清理）',
      'eng.kv-spill-max-gb': '缓存限额（GB）',
      'eng.group2': '多媒体与连接',
      'eng.img-pre-resize': '图像预缩放高度',
      'eng.max-raw-frames': '原始帧数量上限',
      'eng.max-raw-mb': '原始图像上限（MiB）',
      'eng.allow-raw-path': '原始帧读取目录（留空禁用）',
      'eng.idle-timeout': '空闲超时（秒）',
      'eng.read-timeout': '读取超时（秒）',
      'eng.write-timeout': '写入超时（秒）',
      'eng.max-requests-per-connection': '单连接请求上限',
      'eng.allow-request-half-close': '允许客户端半关闭连接',
      'slot.external': '外部服务未确认此模型就绪。请在外部服务配置对应模型后重试。',
      'slot.mismatch': '当前服务与所选模型不匹配，请先启动对应服务。',
      'slot.base': '依赖 {tag}（{size}）· 预计需下载 {need}，以预览为准',
      'nav.dashboard': '总览',
      'nav.models': '模型库',
      'nav.server': '服务配置',
      'nav.chat': '模型测试',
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
      'dash.goChat': '模型测试',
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
      'models.testThis': '立即测试',
      'models.dryRun': '预览下载',
      'models.check': '校验文件',
      'models.remove': '移除本地模型',
      'models.noMatch': '当前筛选条件下没有匹配的模型。',
      'models.confirmRemoveTitle': '移除本地模型',
      'models.confirmRemoveMsg': '确定从本机模型目录删除 {tag} 吗？删除后如需使用需要重新下载。',
      'models.pullStarted': '已开始下载 {tag}',
      'models.pullDoneOk': '模型 {tag} 下载完成！',
      'models.pullDoneFail': '模型 {tag} 下载未完成（退出码 {code}），请查看实时日志。',
      'models.pullDoneFailReason': '模型 {tag} 下载失败：{error}',
      'models.hfOnlyHint': '该模型仅托管在 Hugging Face，不支持 ModelScope 镜像。',
      'models.removed': '已移除模型 {tag}',
      'models.verifying': '正在校验文件哈希…',
      'models.roleAsr': '纯语音识别模型 — 通过服务配置中的“语音识别模型 (--asr)”加载，开放 /v1/audio/transcriptions 接口。',
      'models.roleTts': '文字转语音模型 — 可直接设为“默认初始模型”单独运行，也可在伴生“语音合成模型 (--tts)”中与对话/语音识别模型同时加载，开放 POST /v1/audio/speech 接口。',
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
      'server.rerankCtxReset': '重排模型默认上下文为 {ctx}，已自动将过大的 --ctx-len ({prev}) 重置为模型默认以避免 NPU 内存不足',
      'server.ctxOversizeWarn': '当前模型默认上下文为 {def}，设为 {cur} 可能占用大量 NPU 共享内存；与伴生模型并行时建议选“模型默认”。',
      'server.preemptionHipepWarn': 'oga-hipep (iGPU) 后端不支持 NPU 抢占 (--preemption 1)，请取消勾选否则加载模型会报错。',
      'server.preemptionDisabledForHipep': '{tag} 使用 oga-hipep (iGPU) 后端，已自动关闭不兼容的 NPU 抢占 (--preemption 1)',
      'server.modelAndPerf': '模型与 NPU 性能',
      'server.useLocalDir': '加载本地模型目录 (--model-dir)',
      'server.initialModel': '默认初始模型',
      'server.initialModelAuto': '（留空：按需自动加载 / On-demand）',
      'server.initialModelHelp': '可选对话、多模态、语音合成 (TTS)、向量嵌入或重排模型；留空为按需自动加载模式。纯语音识别模型（如 whisper-v3:turbo / qwen3-asr:1.7b）请在右侧“高级选项 → 语音识别模型”中配置。',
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
      'server.companionHelp': '伴生模型会与左侧“默认初始模型”同时加载在同一端口上并行服务（支持同时挂载 ASR + TTS + Embed + Decision）；若想单独运行语音识别或决策服务，请将“默认初始模型”留空并仅启用对应伴生模型。',
      'server.asrModel': '语音识别模型 (--asr)',
      'server.ttsModel': '语音合成模型 (--tts)',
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
      'chat.hipepPreemptConflict': '当前服务开启了 NPU 抢占 (--preemption 1)，无法加载 oga-hipep (iGPU) 模型。',
      'chat.disablePreemptRestart': '关闭抢占并重启',
      'chat.welcomeTitle': 'FastFlowLM 本地对话测试台',
      'chat.welcomeSub': '直连本机 NPU / iGPU 推理服务，支持文本、思考过程、多模态图像与音频输入。',
      'chat.inputPlaceholder': '输入消息… (Enter 发送，Shift+Enter 换行，支持粘贴图片)',
      'chat.send': '发送',
      'chat.stop': '停止生成',
      'chat.stopped': '已停止',
      'chat.thinking': '思考过程',
      'chat.noModelSelected': '请先选择或下载一个对话模型。',
      'chat.attachImage': '附加图片（视觉模型）',
      'chat.attachAudio': '附加音频文件（多模态音频模型）',
      'chat.recordAudio': '麦克风录音（16kHz WAV）',
      'chat.imgShort': '图片',
      'chat.audioShort': '音频',
      'chat.recShort': '录音',
      'chat.recStopShort': '停止 {sec}s',
      'chat.micFailed': '无法访问麦克风：{err}',
      'pg.tabChat': '对话 / 多模态',
      'pg.tabAsr': '语音转写 (ASR)',
      'pg.tabTts': '语音合成 (TTS)',
      'pg.tabEmbed': '向量嵌入 (Embed)',
      'pg.tabRerank': '重排 (Rerank)',
      'pg.tabDecision': '决策模型 (Decision)',
      'pg.fillSample': '填入示例',
      'pg.clear': '清空',
      'pg.copyJson': '复制 JSON',
      'pg.resultPlaceholder': '运行测试后将在此显示结果。',
      'pg.asrModel': '语音模型',
      'pg.asrLang': '语种',
      'pg.langAuto': '自动检测',
      'pg.asrStream': '流式输出',
      'pg.asrStreamWhisperHint': 'Whisper 返回完整文本与时间戳；qwen3-asr / r2t2 / cohere / parakeet 支持实时流式输出',
      'pg.asrRun': '开始转写',
      'pg.asrQuickStart': '以此语音模型启动服务',
      'pg.asrNeedService': '当前服务未启用所选语音模型（当前：{active}），点击右侧按钮可一键切换并启动。',
      'pg.asrInputTitle': '音频来源',
      'pg.asrPickFile': '选择音频文件…',
      'pg.asrRecordStart': '麦克风录音',
      'pg.asrRecordStop': '停止录音 ({sec}s)',
      'pg.asrNoFile': '尚未选择音频文件，支持 WAV / MP3 / M4A / FLAC / OGG 或直接麦克风录音。',
      'pg.asrPrompt': '上下文提示词 (Prompt，可选)',
      'pg.asrPromptPh': '可填入专有名词或主题提示，帮助提升识别准确度…',
      'pg.asrResultTitle': '转写结果',
      'pg.asrSegments': '时间轴分段 (Segments)',
      'pg.asrNoAudioErr': '请先选择音频文件或录制一段语音。',
      'pg.ttsModel': '合成模型',
      'pg.ttsLang': '语种',
      'pg.ttsSeed': '种子',
      'pg.ttsStream': '流式合成',
      'pg.ttsRun': '合成语音',
      'pg.ttsQuickStart': '以此语音合成模型启动服务',
      'pg.ttsNeedService': '当前服务未启用文字转语音模型（--tts 或主模型为 TTS），点击右侧按钮可一键启用。',
      'pg.ttsInputTitle': '输入文本与音色配置',
      'pg.ttsText': '朗读文本 (最多 4,096 字符)',
      'pg.ttsTextPh': '输入需要转换为语音的文本…',
      'pg.ttsVoice': '预设音色 (Voice)',
      'pg.ttsInstructions': '风格指令 (Instructions，可选)',
      'pg.ttsInstructionsPh': '例如：用温和、稍慢且愉快的语气朗读 / Speak slowly and warmly',
      'pg.ttsRefAudio': '参考音频 (0.5–30 秒 WAV / FLAC / MP3)',
      'pg.ttsPickRef': '选择参考音频…',
      'pg.ttsNoRef': '尚未选择参考音频，建议 5–15 秒清晰人声（支持 WAV / FLAC / MP3 或直接录音）。',
      'pg.ttsRefText': '参考音频原文 (ref_text，可选，填写后克隆更还原)',
      'pg.ttsRefTextPh': '输入参考音频中实际说出的文字…',
      'pg.ttsXVectorOnly': '仅提取音色特征 (x_vector_only，忽略参考原文)',
      'pg.ttsResultTitle': '合成结果与试听',
      'pg.ttsSaveWav': '导出 WAV',
      'pg.ttsEmptyErr': '请先输入需要合成的文本。',
      'pg.ttsNoRefErr': 'Base 声音克隆模型需要提供 0.5–30 秒参考音频。',
      'pg.ttsProgressFmt': '正在 NPU 流式合成… 已生成 {sec} 秒 ({frames} 帧)',
      'pg.ttsReadyDesc': '合成完成！可直接在上方播放器试听，或点击“导出 WAV”保存到本地。',
      'pg.ttsSaved': '语音已保存到 {path}',
      'pg.embedModel': '向量模型',
      'pg.embedRun': '计算向量与相似度',
      'pg.embedQuickStart': '以此向量模型启动服务',
      'pg.embedNeedService': '当前服务未启用向量嵌入模型，点击右侧按钮可一键启用。',
      'pg.embedInputTitle': '输入文本（每行一条）',
      'pg.embedInputPh': '每行输入一条文本，用于生成向量并计算两两余弦相似度…',
      'pg.embedHelp': '建议输入 2–8 条文本（例如相关句、跨语言句与无关句），可直观检验向量区分度。',
      'pg.embedResultTitle': '余弦相似度矩阵与指标',
      'pg.embedVectorPreview': '向量前 10 维预览',
      'pg.embedEmptyErr': '请至少输入一条非空文本。',
      'pg.rerankModel': '重排模型',
      'pg.rerankRun': '运行重排评分',
      'pg.rerankQuickStart': '启动重排服务',
      'pg.rerankNeedService': '当前服务未加载重排模型（需将重排模型设为默认初始模型），点击右侧按钮可一键启动。',
      'pg.rerankInputTitle': '查询与候选文档',
      'pg.rerankQuery': '查询问题 (Query)',
      'pg.rerankQueryPh': '输入检索查询，例如：AMD Ryzen AI NPU 如何加速本地大模型？',
      'pg.rerankDocs': '候选文档（每行一条）',
      'pg.rerankDocsPh': '每行输入一条候选文档…',
      'pg.rerankInstr': '自定义指令 (Instruction，可选)',
      'pg.rerankInstrPh': '留空使用模型默认检索指令',
      'pg.rerankResultTitle': '重排得分排序',
      'pg.rerankEmptyErr': '请输入查询问题并至少提供一条候选文档。',
      'pg.decModel': '决策模型',
      'pg.decType': '题型',
      'pg.decTypeChoice': '多选分类 (choice)',
      'pg.decTypeNoul': '是非判断 (noul)',
      'pg.decTypeScore': '等级打分 (score)',
      'pg.decRun': '运行决策判断',
      'pg.decQuickStart': '以此决策模型启动服务',
      'pg.decNeedService': '当前服务未启用所选决策模型（当前：{active}），点击右侧按钮可一键启用。',
      'pg.decInputTitle': '输入上下文与判定条件',
      'pg.decAttachImg': '附加图片 (可选)',
      'pg.decState': '待判定上下文 (State)',
      'pg.decStatePh': '输入需要判断的文本、用户消息或事件描述…',
      'pg.decQuestion': '判定问题 (Instructions)',
      'pg.decQuestionPh': '例如：请判断这条消息的用户意图属于哪一类？',
      'pg.decCriteriaChoice': '候选项（每行一条，格式：键名: 说明）',
      'pg.decCriteriaNoul': '是非标签说明（可选，两行依次为 false 与 true）',
      'pg.decCriteriaScore': '评分等级（从低到高，每行一档，2–10 档）',
      'pg.decResultTitle': '判定结果与概率分布',
      'pg.decEmptyErr': '请先填写待判定上下文和候选项。',
      'pg.noneActive': '未启用',
      'pg.running': '运行中…',
      'pg.serverOffline': '本地推理服务尚未启动，启动后即可开始测试。',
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
      'pmode.default': 'Default',
      'test.bench': 'Benchmark ×3',
      'test.changed': 'Previous service restored. Review its configuration.',
      'test.wait': 'Checking loaded models',
      'test.options': 'Generation',
      'test.diagnose': 'API diagnostics',
      'test.route': 'Preview route',
      'test.run': 'Send request',
      'test.silent': 'Silent audio detected. Transcription skipped.',
      'test.details': 'Engine usage',
      'test.tools': 'Tool calls (display only)',
      'test.video': 'Video',
      'test.unsupported': 'Unsupported media or attachment size exceeded.',
      'test.once': 'Single turn only',
      'test.example': 'Example',
      'test.done': 'Done',
      'test.dims': 'Dimensions',
      'test.hint': 'Optional JSON object for tools, tool_choice or response_format. Tools are never executed.',
      'test.sampling': 'Reasoning effort',
      'test.invalid': 'Invalid options. Check values and JSON.',
      'test.noSpeech': 'No speech detected',
      'test.unsaved': 'Settings were not saved. Check the configuration folder.',
      'eng.default': 'Engine default',
      'eng.original': 'Original',
      'eng.scan': 'Check model updates',
      'eng.upgrade': 'Update model files',
      'eng.none': 'No eligible updates. Only supported installed OGA hip-ep models can be checked.',
      'eng.scanError': 'Some revisions could not be verified. Check connectivity and retry.',
      'eng.available': 'Update available',
      'eng.select': 'Browse',
      'eng.hint': 'Blank fields use engine defaults. Enable routing to select auto or preview a route in Chat.',
      'eng.group0': 'Execution and routing',
      'eng.backend': 'Backend',
      'eng.kv-cache-bits': 'Core KV bits',
      'eng.prefill-chunk-len': 'Prefill chunk length',
      'eng.auto-model': 'Automatic routing (experimental)',
      'eng.auto-models': 'Route allowlist (comma-separated tags)',
      'eng.think': 'Local folder · thinking',
      'eng.tools': 'Local folder · tools',
      'eng.model-extension': 'Extension manifests (trusted paths, one per line)',
      'eng.group1': 'Cache and storage',
      'eng.hot-context-protect-tokens': 'Context protection threshold (tokens)',
      'eng.hot-context-idle-ttl': 'Protection idle timeout (seconds)',
      'eng.hotContextHint': 'Protect models from eviction after the cache reaches the threshold. Leave blank for engine defaults (32768 tokens and 3600 seconds, or 8192 and 900 for auto requests). Set the threshold to 0 to disable protection or the timeout to 0 for immediate expiry.',
      'eng.prefix-min-gain': 'Minimum gain (tokens)',
      'eng.prefix-min-boundary': 'Minimum boundary (tokens)',
      'eng.kv-spill-dir': 'Snapshot folder (cleared on shutdown)',
      'eng.kv-spill-max-gb': 'Storage limit (GB)',
      'eng.group2': 'Media and connections',
      'eng.img-pre-resize': 'Image resize height',
      'eng.max-raw-frames': 'Raw frame limit',
      'eng.max-raw-mb': 'Raw image limit (MiB)',
      'eng.allow-raw-path': 'Raw frame folder (empty disables access)',
      'eng.idle-timeout': 'Idle timeout (s)',
      'eng.read-timeout': 'Read timeout (s)',
      'eng.write-timeout': 'Write timeout (s)',
      'eng.max-requests-per-connection': 'Requests per connection',
      'eng.allow-request-half-close': 'Allow client half-close',
      'slot.external': 'Model not confirmed on the external server. Configure it there first.',
      'slot.mismatch': 'Start the selected model before testing.',
      'slot.base': 'Requires {tag} ({size}) · estimated download {need}, see preview',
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
      'models.testThis': 'Test Now',
      'models.dryRun': 'Preview Pull',
      'models.check': 'Verify Files',
      'models.remove': 'Remove Local Model',
      'models.noMatch': 'No models match the current filter.',
      'models.confirmRemoveTitle': 'Remove Local Model',
      'models.confirmRemoveMsg': 'Remove {tag} from local model storage? You will need to download it again to use it.',
      'models.pullStarted': 'Started downloading {tag}',
      'models.pullDoneOk': 'Model {tag} downloaded successfully!',
      'models.pullDoneFail': 'Download for {tag} exited with code {code}. See Live Logs.',
      'models.pullDoneFailReason': 'Download for {tag} failed: {error}',
      'models.hfOnlyHint': 'Hosted on Hugging Face only; ModelScope mirror is not available.',
      'models.removed': 'Removed model {tag}',
      'models.verifying': 'Verifying file integrity…',
      'models.roleAsr': 'Dedicated ASR model — configure via Server → Companion ASR (--asr) to serve /v1/audio/transcriptions.',
      'models.roleTts': 'Text-to-Speech model — run standalone as Initial Model or alongside chat/ASR via Companion TTS (--tts) to serve POST /v1/audio/speech.',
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
      'server.rerankCtxReset': 'Rerank model defaults to {ctx} context; automatically reset oversized --ctx-len ({prev}) to Model Default to prevent NPU memory exhaustion.',
      'server.ctxOversizeWarn': 'Selected model defaults to {def} context; {cur} may reserve large NPU shared memory (use Model Default when pairing companion models).',
      'server.preemptionHipepWarn': 'The oga-hipep (iGPU) backend does not support NPU preemption (--preemption 1); uncheck it to avoid model load errors.',
      'server.preemptionDisabledForHipep': '{tag} uses the oga-hipep (iGPU) backend; automatically disabled incompatible NPU preemption (--preemption 1).',
      'server.modelAndPerf': 'Model & NPU Performance',
      'server.useLocalDir': 'Load local model folder (--model-dir)',
      'server.initialModel': 'Initial Model',
      'server.initialModelAuto': '(Blank: On-demand automatic loading)',
      'server.initialModelHelp': 'Supports chat, multimodal, TTS, embedding, or rerank models; leave blank for on-demand loading. Configure pure ASR models (e.g. whisper-v3:turbo / qwen3-asr:1.7b) under Companion ASR (--asr).',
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
      'server.companionHelp': 'Companion models load simultaneously alongside the Initial Model on the same port (ASR + TTS + Embed + Decision). To serve ASR or Decision standalone, leave Initial Model blank and enable only the companion model.',
      'server.asrModel': 'ASR Model (--asr)',
      'server.ttsModel': 'TTS Model (--tts)',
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
      'chat.hipepPreemptConflict': 'The running server has NPU preemption (--preemption 1) enabled, which does not support oga-hipep (iGPU) models.',
      'chat.disablePreemptRestart': 'Disable Preemption & Restart',
      'chat.welcomeTitle': 'FastFlowLM Local Playground',
      'chat.welcomeSub': 'Direct streaming chat with your local Ryzen AI NPU / iGPU server — supports text, reasoning, images, and audio.',
      'chat.inputPlaceholder': 'Type a message… (Enter to send, Shift+Enter for newline, Ctrl+V to paste image)',
      'chat.send': 'Send',
      'chat.stop': 'Stop',
      'chat.stopped': 'Stopped',
      'chat.thinking': 'Reasoning',
      'chat.noModelSelected': 'Please select or download a chat model first.',
      'chat.attachImage': 'Attach Image (Vision models)',
      'chat.attachAudio': 'Attach Audio File (Multimodal audio models)',
      'chat.recordAudio': 'Record Microphone (16kHz WAV)',
      'chat.imgShort': 'Image',
      'chat.audioShort': 'Audio',
      'chat.recShort': 'Mic',
      'chat.recStopShort': 'Stop {sec}s',
      'chat.micFailed': 'Microphone error: {err}',
      'pg.tabChat': 'Chat / Multimodal',
      'pg.tabAsr': 'Speech (ASR)',
      'pg.tabTts': 'Speech (TTS)',
      'pg.tabEmbed': 'Embeddings',
      'pg.tabRerank': 'Rerank',
      'pg.tabDecision': 'Decision',
      'pg.fillSample': 'Load Sample',
      'pg.clear': 'Clear',
      'pg.copyJson': 'Copy JSON',
      'pg.resultPlaceholder': 'Run a test to view results here.',
      'pg.asrModel': 'ASR Model',
      'pg.asrLang': 'Language',
      'pg.langAuto': 'Auto detect',
      'pg.asrStream': 'Stream',
      'pg.asrStreamWhisperHint': 'Whisper returns complete transcripts with timestamps; qwen3-asr / r2t2 / cohere / parakeet support SSE streaming',
      'pg.asrRun': 'Transcribe',
      'pg.asrQuickStart': 'Start Server with ASR Model',
      'pg.asrNeedService': 'Selected ASR model is not active on the server (active: {active}). Click to enable it.',
      'pg.asrInputTitle': 'Audio Input',
      'pg.asrPickFile': 'Choose Audio File…',
      'pg.asrRecordStart': 'Record Microphone',
      'pg.asrRecordStop': 'Stop Recording ({sec}s)',
      'pg.asrNoFile': 'No audio selected. Pick WAV / MP3 / M4A / FLAC / OGG or record with your microphone.',
      'pg.asrPrompt': 'Context Prompt (optional)',
      'pg.asrPromptPh': 'Optional domain terms or hints to improve recognition accuracy…',
      'pg.asrResultTitle': 'Transcript',
      'pg.asrSegments': 'Timed Segments',
      'pg.asrNoAudioErr': 'Please pick an audio file or record audio first.',
      'pg.ttsModel': 'TTS Model',
      'pg.ttsLang': 'Language',
      'pg.ttsSeed': 'Seed',
      'pg.ttsStream': 'Stream',
      'pg.ttsRun': 'Synthesize',
      'pg.ttsQuickStart': 'Start Server with TTS Model',
      'pg.ttsNeedService': 'No TTS model is active on the server (--tts or primary TTS model). Click to enable it.',
      'pg.ttsInputTitle': 'Text & Voice Settings',
      'pg.ttsText': 'Text to Speak (up to 4,096 chars)',
      'pg.ttsTextPh': 'Enter the text to synthesize into speech…',
      'pg.ttsVoice': 'Preset Voice',
      'pg.ttsInstructions': 'Style Instructions (optional)',
      'pg.ttsInstructionsPh': 'e.g. Speak slowly and warmly / Sound excited and cheerful',
      'pg.ttsRefAudio': 'Reference Audio (0.5–30 s WAV / FLAC / MP3)',
      'pg.ttsPickRef': 'Choose Reference Audio…',
      'pg.ttsNoRef': 'No reference audio selected. Use a clear 5–15 s WAV / FLAC / MP3 clip or record with your mic.',
      'pg.ttsRefText': 'Reference Transcript (ref_text, optional for closer clone)',
      'pg.ttsRefTextPh': 'Exact words spoken in the reference clip…',
      'pg.ttsXVectorOnly': 'Timbre only (x_vector_only, ignore reference transcript)',
      'pg.ttsResultTitle': 'Synthesized Audio',
      'pg.ttsSaveWav': 'Save WAV',
      'pg.ttsEmptyErr': 'Please enter text to synthesize first.',
      'pg.ttsNoRefErr': 'Base voice-cloning model requires a 0.5–30 s reference audio clip.',
      'pg.ttsProgressFmt': 'Synthesizing on NPU… {sec} s generated ({frames} frames)',
      'pg.ttsReadyDesc': 'Synthesis complete! Play the audio above or click Save WAV to export.',
      'pg.ttsSaved': 'Saved audio to {path}',
      'pg.embedModel': 'Embedding Model',
      'pg.embedRun': 'Compute Embeddings',
      'pg.embedQuickStart': 'Start Server with Embedding Model',
      'pg.embedNeedService': 'No embedding model is active on the server. Click to enable it.',
      'pg.embedInputTitle': 'Input Texts (one per line)',
      'pg.embedInputPh': 'Enter one sentence or chunk per line to compute embeddings & cosine similarity…',
      'pg.embedHelp': 'Enter 2–8 lines (e.g., related, cross-lingual, and unrelated sentences) to inspect semantic separation.',
      'pg.embedResultTitle': 'Cosine Similarity Matrix & Metrics',
      'pg.embedVectorPreview': 'First 10 Dimensions Preview',
      'pg.embedEmptyErr': 'Please enter at least one non-empty line.',
      'pg.rerankModel': 'Rerank Model',
      'pg.rerankRun': 'Run Rerank',
      'pg.rerankQuickStart': 'Start Rerank Server',
      'pg.rerankNeedService': 'No reranking model is active on the server. Click to start the rerank service.',
      'pg.rerankInputTitle': 'Query & Candidate Documents',
      'pg.rerankQuery': 'Query',
      'pg.rerankQueryPh': 'Enter a search query, e.g. How does AMD Ryzen AI NPU accelerate local LLMs?',
      'pg.rerankDocs': 'Candidate Documents (one per line)',
      'pg.rerankDocsPh': 'Enter one candidate document per line…',
      'pg.rerankInstr': 'Custom Instruction (optional)',
      'pg.rerankInstrPh': 'Leave blank for default retrieval instruction',
      'pg.rerankResultTitle': 'Ranked Relevance Scores',
      'pg.rerankEmptyErr': 'Please enter a query and at least one candidate document.',
      'pg.decModel': 'Decision Model',
      'pg.decType': 'Question Type',
      'pg.decTypeChoice': 'Choice (choice)',
      'pg.decTypeNoul': 'Yes / No (noul)',
      'pg.decTypeScore': 'Score Scale (score)',
      'pg.decRun': 'Run Decision',
      'pg.decQuickStart': 'Start Server with Decision Model',
      'pg.decNeedService': 'Selected decision model is not active (active: {active}). Click to enable it.',
      'pg.decInputTitle': 'Context & Criteria',
      'pg.decAttachImg': 'Attach Image (optional)',
      'pg.decState': 'Input Context (State)',
      'pg.decStatePh': 'Enter the text, user message, or event to classify/evaluate…',
      'pg.decQuestion': 'Question (Instructions)',
      'pg.decQuestionPh': 'e.g. Which user intent category best matches this message?',
      'pg.decCriteriaChoice': 'Options (one per line, format: key: description)',
      'pg.decCriteriaNoul': 'Boolean descriptions (optional, 2 lines: false then true)',
      'pg.decCriteriaScore': 'Ordered levels (low to high, one per line, 2–10 levels)',
      'pg.decResultTitle': 'Decision & Calibrated Probabilities',
      'pg.decEmptyErr': 'Please enter context and criteria options first.',
      'pg.noneActive': 'none',
      'pg.running': 'Running…',
      'pg.serverOffline': 'The local inference server is stopped. Start it to run tests.',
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
    appVersion: '',
    models: [],
    updates: new Map(),
    modelFilter: 'installed',
    modelFilterTouched: false,
    modelCap: 'all',
    modelSearch: '',
    selectedTag: null,
    pendingServerSelects: { modelTag: null, asrTag: null, ttsTag: null, embedTag: null, decisionTag: null },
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
    pgMode: 'chat',
    chatAttachments: [],
    asrAudio: null,
    asrRunning: false,
    asrStreamId: 0,
    asrText: '',
    ttsRefAudio: null,
    ttsRunning: false,
    ttsStreamId: 0,
    ttsLastAudioBase64: '',
    ttsLastBlobUrl: '',
    embedLastJson: null,
    decImages: [],
    decLastJson: null,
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
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.title = t(el.dataset.i18nTitle);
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
    const activeLabel = running ? (s.ps?.current || loadedFirst || loadedModels()[0]?.name || '') : '';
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
    const displayAppVer = state.appVersion || state.version;
    $('railVersion').textContent = displayAppVer ? `v${displayAppVer} · Ryzen AI` : 'Ryzen AI';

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

    renderChatBanner();
    renderPlaygroundBanners();
    renderTelemetry();
    renderLoadedModels();
  }

  function isOgaHipepModel(model) {
    return Boolean(model && (model.backend === 'oga-hipep' || String(model.name || '').toLowerCase().includes('oga-hipep')));
  }

  function renderChatBanner() {
    const s = state.server || {};
    const running = s.mode === 'running' || s.mode === 'external';
    const starting = s.mode === 'starting';
    const selectedTag = $('chatModelSelect')?.value || '';
    const selectedModel = state.models.find((m) => m.name === selectedTag);
    const hipepPreemptConflict = Boolean(running && s.mode === 'running' && s.preemption && isOgaHipepModel(selectedModel));

    const banner = $('chatOfflineBanner');
    if (!banner) return;
    const show = !running || hipepPreemptConflict;
    banner.classList.toggle('hidden', !show);
    if (!show) return;

    $('chatOfflineSpinner').classList.toggle('hidden', !starting);
    if (!running) {
      $('chatOfflineText').textContent = starting ? t('chat.serverStarting') : t('chat.serverOffline');
      $('chatQuickStartBtn').textContent = t('chat.startNow');
      $('chatQuickStartBtn').classList.toggle('hidden', starting);
    } else {
      $('chatOfflineText').textContent = t('chat.hipepPreemptConflict');
      $('chatQuickStartBtn').textContent = t('chat.disablePreemptRestart');
      $('chatQuickStartBtn').classList.remove('hidden');
    }
    $('chatQuickStartBtn').disabled = state.serverBusy;
  }

  function renderEndpointChips() {
    const s = state.server || {};
    const base = s.baseUrl || `http://127.0.0.1:${s.port || 52625}`;
    const formAsr = $('srvAsrTag')?.value || s.asrTag || '';
    const formTts = $('srvTtsTag')?.value || s.ttsTag || '';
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
    if (formTts || (formMainObj && isTtsModel(formMainObj))) eps.push(`${base}/v1/audio/speech`);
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

  function slots() {
    const s = state.server || {};
    if (!s.running) return {};
    return s.ps?.slots || (s.managed ? { asr: s.asrTag, tts: s.ttsTag, decision: s.decisionTag, embed: s.embedTag } : {});
  }

  function loadedModels() {
    const raw = state.server?.ps?.models;
    const list = (Array.isArray(raw) ? raw : []).filter(m => m && (m.name || m.model) && (m.name || m.model) !== 'model-faker');
    const live = slots();
    for (const role of ['asr', 'tts', 'embed', 'decision', 'rerank']) {
      const tag = live[role];
      if (!tag || list.some(m => (m.name || m.model) === tag)) continue;
      const meta = state.models.find(m => m.name === tag);
      list.push({name:tag, details:{family:role.toUpperCase(),parameter_size:meta?.details?.parameter_size || ''}});
    }
    return list;
  }

  function slotReady(role, tag) {
    if (!state.server?.running || !tag) return false;
    const live = slots();
    if (role === 'embed') return !!(live.embeddingEnabled || live.embed ||
      state.models.some(m => m.name === state.server.modelTag && isEmbedModel(m)));
    if (role === 'tts') return !!(live.tts ||
      (state.server.managed && state.models.some(m => m.name === state.server.modelTag && isTtsModel(m))));
    return (live[role] || (role === 'rerank' && state.server.managed && state.server.modelTag)) === tag;
  }

  function chatChoices() {
    const s = state.server || {};
    const local = (s.ps?.models || []).map(m => m.name || m.model).filter(name => name?.endsWith(':local'));
    if ((s.localDir && (s.running || s.starting)) || local.length)
      return local.map(name => ({name,installed:true}));
    const chat = state.models.filter(isChatModel);
    return [...(slots().auto ? [{name:'auto',installed:true}] : []),
            ...chat.filter(m=>m.installed), ...chat.filter(m=>!m.installed)];
  }

  function renderLoadedModels() {
    const list = loadedModels();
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
      family === 'qwen3-asr' ||
      family.startsWith('cohere-transcribe') ||
      family.startsWith('parakeet-tdt');
  }

  function isTtsModel(m) {
    const labels = Array.isArray(m.label) ? m.label : [];
    const family = (m.details?.family || '').toLowerCase();
    return m.model_kind === 'tts' ||
      labels.includes('tts') ||
      family.startsWith('qwen3-tts') ||
      family.endsWith('-tts');
  }

  function isTtsBaseModel(tag) {
    return String(tag || '').toLowerCase().includes('base');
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
    const tts = isTtsModel(m);

    if (m.vlm || labels.includes('vision')) caps.push('vlm');
    if (m.asr || labels.includes('audio') || pureAsr) caps.push('audio');
    if (tts) caps.push('tts');
    if (embed) caps.push('embed');
    if (rerank) caps.push('rerank');
    if (decision) caps.push('decision');
    for (const kind of ['tool-calling','speculative','single-turn']) if (labels.includes(kind)) caps.push(kind);
    if (m.details?.family === 'muse-glimmer1.5') caps.push('video');
    if (m.details?.think || labels.includes('reasoning')) caps.push('think');
    if (!embed && !rerank && !decision && !pureAsr && !tts) caps.push('chat');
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
            <button class="btn btn-xs btn-primary" data-quick-chat="${escapeHtml(m.name)}">${escapeHtml(isChatModel(m) ? t('models.chatThis') : t('models.testThis'))}</button>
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
        if (state.updates.get(m.name)?.status === 'update_available') pills.push('<span class="pill pill-success">'+t('eng.available')+'</span>');
        if (m.vlm) pills.push('<span class="pill pill-accent">Vision</span>');
        if (isPureAsrModel(m)) {
          pills.push('<span class="pill pill-warning">ASR</span>');
        } else if (m.asr || (Array.isArray(m.label) && m.label.includes('audio'))) {
          pills.push('<span class="pill pill-warning">Audio</span>');
        }
        if (isTtsModel(m)) pills.push('<span class="pill pill-accent">TTS</span>');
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

  function supportsModelscope(model, visited = new Set()) {
    if (!model || !model.ms_url || model.file_sources) return false;
    if (model.base_model && !visited.has(model.base_model)) {
      visited.add(model.base_model);
      const base = state.models.find((m) => m.name === model.base_model);
      if (base && !supportsModelscope(base, visited)) return false;
    }
    return true;
  }

  let lastInspectedTag = '';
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

    $('updateModel').classList.toggle('hidden', state.updates.get(model.name)?.status !== 'update_available' || state.pull.active);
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
    if (isTtsModel(model)) { badges.push('<span class="pill pill-accent">TTS</span>'); covered.add('tts'); }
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
    else if (isTtsModel(model)) roleHint = t('models.roleTts');
    else if (isEmbedModel(model)) roleHint = t('models.roleEmbed');
    else if (isRerankModel(model)) roleHint = t('models.roleRerank');
    else if (isDecisionModel(model)) roleHint = t('models.roleDecision');
    roleHintEl.textContent = roleHint;
    roleHintEl.classList.toggle('hidden', !roleHint);

    $('inspFamily').textContent = model.details?.family || '—';
    $('inspParams').textContent = model.details?.parameter_size || '—';
    $('inspQuant').textContent = model.details?.quantization_level || '—';
    $('inspCtx').textContent = model.default_context_length ? Number(model.default_context_length).toLocaleString() : '—';
    const base = state.models.find(m => m.name === model.base_model);
    const required = (model.installed ? 0 : Number(model.size || 0)) + (base && !base.installed ? Number(base.size || 0) : 0);
    $('inspSize').textContent = (model.size ? formatBytes(model.size) : '—') +
      (model.base_model ? ' · ' + t('slot.base', {tag:model.base_model,size:base ? formatBytes(base.size) : '?', need:base ? formatBytes(required) : '?'}) : '');
    $('inspBackend').textContent = model.backend || 'flm';

    const msOk = supportsModelscope(model);
    const msChk = $('inspModelscope');
    const tagChanged = lastInspectedTag !== model.name;
    lastInspectedTag = model.name;
    const wasDisabled = msChk.disabled;
    msChk.disabled = !msOk;
    if (!msOk) {
      msChk.checked = false;
    } else if (tagChanged || wasDisabled) {
      msChk.checked = Boolean(state.settings?.preferModelscope);
    }
    const msLabel = msChk.closest('label');
    if (msLabel) msLabel.style.opacity = msOk ? '1' : '0.55';
    $('inspModelscopeHint').classList.toggle('hidden', msOk);

    const pullingThis = state.pull.active && state.pull.tag === model.name;
    $('inspDownloadBtn').classList.toggle('hidden', pullingThis);
    $('inspDownloadBtn').textContent = model.installed ? t('models.redownload') : t('models.download');
    $('inspCancelBtn').classList.toggle('hidden', !pullingThis);
    $('inspChatBtn').classList.remove('hidden');
    $('inspChatBtn').textContent = isChatModel(model) ? t('models.chatThis') : t('models.testThis');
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
      const suffix = isTtsModel(m) ? ' [TTS]' : isEmbedModel(m) ? ' [Embed]' : isRerankModel(m) ? ' [Rerank]' : '';
      srvOptions.push(`<option value="${escapeHtml(m.name)}">${mark}${escapeHtml(m.name)}${suffix}</option>`);
    }
    srvSel.innerHTML = srvOptions.join('');
    srvSel.value = seen.has(prevSrv) ? prevSrv : '';
    if (hasModels) state.pendingServerSelects.modelTag = null;

    // ASR, TTS, Embed & Decision companion selects (installed first, preserve active form value)
    const sortInstalledFirst = (list) => [...list.filter((m) => m.installed), ...list.filter((m) => !m.installed)];
    const asrModels = sortInstalledFirst(state.models.filter((m) => isPureAsrModel(m)));
    const ttsModels = sortInstalledFirst(state.models.filter((m) => isTtsModel(m)));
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
    fillOptional($('srvTtsTag'), ttsModels, 'ttsTag');
    fillOptional($('srvEmbedTag'), embedModels, 'embedTag');
    fillOptional($('srvDecisionTag'), decisionModels, 'decisionTag');
    if (hasModels) {
      renderEndpointChips();
      updateServeCmdPreview();
    }

    // Chat model selector
    const chatSel = $('chatModelSelect');
    const prevChat = state.selectLiveChat ? (state.server?.ps?.current || state.server?.modelTag) : chatSel.value || state.server?.ps?.current || state.server?.modelTag || '';
    const chatCandidates = chatChoices();
    const chatOpts = chatCandidates.map((m) => `<option value="${escapeHtml(m.name)}">${m.installed ? '✓ ' : ''}${escapeHtml(m.name)}</option>`);
    chatSel.innerHTML = chatOpts.join('');
    if (prevChat && chatCandidates.some((m) => m.name === prevChat)) {
      chatSel.value = prevChat;
    } else if (chatCandidates.length > 0) {
      chatSel.value = chatCandidates[0].name;
    }

    if (state.server?.running && chatCandidates.length) state.selectLiveChat=false;
    syncChatFeatures();
    // Playground specialized selectors (ASR, Embed, Rerank, Decision)
    const fillPgSelect = (el, list, preferred) => {
      if (!el) return;
      const prev = el.value || preferred || '';
      el.innerHTML = list.map((m) => `<option value="${escapeHtml(m.name)}">${m.installed ? '✓ ' : ''}${escapeHtml(m.name)}</option>`).join('');
      if (prev && list.some((m) => m.name === prev)) el.value = prev;
      else if (list.length > 0) el.value = list[0].name;
    };
    const rerankModels = sortInstalledFirst(state.models.filter((m) => isRerankModel(m)));
    fillPgSelect($('asrModelSelect'), asrModels, slots().asr || state.server?.asrTag || state.settings?.server?.asrTag);
    fillPgSelect($('ttsModelSelect'), ttsModels, slots().tts || state.server?.ttsTag || state.settings?.server?.ttsTag);
    fillPgSelect($('embedModelSelect'), embedModels, slots().embed || state.server?.embedTag || state.settings?.server?.embedTag);
    fillPgSelect($('rerankModelSelect'), rerankModels, slots().rerank || state.server?.modelTag);
    fillPgSelect($('decModelSelect'), decisionModels, slots().decision || state.server?.decisionTag || state.settings?.server?.decisionTag);
    updateTtsModeUi();
    renderPlaygroundBanners();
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

  function reconcileEngineFields() {
    const local = $('srvUseLocalDir').checked;
    const model = !local && state.models.find(m => m.name === $('srvModelSelect').value);
    const backend = $('opt-backend');
    const options = model && model.backend_provider !== 'builtin' ? [model.backend] :
      model?.available_backends || (model ? [model.backend] : state.models.flatMap(m=>m.available_backends || [m.backend]));
    const names = [...new Set(options.filter(Boolean))];
    const current = backend.value || backend.dataset.pending || '';
    backend.innerHTML = '<option value="">' + escapeHtml(t('eng.default')) + '</option>' +
        names.map(name=>'<option>'+escapeHtml(name)+'</option>').join('');
    if (names.includes(current)) backend.value = current;
    if (state.models.length) delete backend.dataset.pending;
    const bits = $('opt-kv-cache-bits');
    bits.disabled = (backend.value || model?.backend) !== 'core';
    bits.querySelector('option[value="8"]').disabled = (model?.platform || state.lastValidate?.npu_platform) !== 'aie4';
    if (bits.selectedOptions[0]?.disabled) bits.value = '';
    $('opt-auto-models').disabled = !$('opt-auto-model').checked;
    $('opt-think').disabled = $('opt-tools').disabled = !local;
    $('opt-kv-spill-max-gb').disabled = !$('opt-kv-spill-dir').value.trim();
    $('srvEmbedTag').disabled = !!model && isEmbedModel(model);
    if ($('srvTtsTag')) $('srvTtsTag').disabled = !!model && isTtsModel(model);
  }

  function readEngineFields() {
    const entries = {};
    document.querySelectorAll('[data-engine]').forEach(el => {
      if (el.disabled) return;
      const value = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value.trim();
      if (value) entries[el.dataset.engine] = value;
    });
    return entries;
  }

  function loadServerForm(cfg) {
    if (!cfg) return;
    state.pendingServerSelects = {
      modelTag: cfg.modelTag || '',
      asrTag: cfg.asrTag || '',
      ttsTag: cfg.ttsTag || '',
      embedTag: cfg.embedTag || '',
      decisionTag: cfg.decisionTag || '',
    };
    document.querySelectorAll('[data-engine]').forEach(el => {
      const value = cfg.advanced?.[el.dataset.engine] || '';
      if (el.type === 'checkbox') el.checked = value === '1';
      else el.value = value;
      if (el.id === 'opt-backend') el.dataset.pending = value;
      if (value) el.closest('details').open = true;
    });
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
    if ($('srvTtsTag')) $('srvTtsTag').value = cfg.ttsTag || '';
    $('srvEmbedTag').value = cfg.embedTag || '';
    $('srvDecisionTag').value = cfg.decisionTag || '';
    $('srvPrefixSlots').value = String(cfg.prefixSlots ?? -1);
    $('srvPrefixMb').value = String(cfg.prefixCacheMb ?? -1);
    $('srvSocket').value = String(cfg.socketConnections || 0);
    $('srvQueue').value = String(cfg.npuQueueLen || 0);

    const hasAdvanced = Boolean(
      cfg.asrTag || cfg.ttsTag || cfg.embedTag || cfg.decisionTag ||
      (cfg.prefixSlots != null && cfg.prefixSlots >= 0) ||
      (cfg.prefixCacheMb != null && cfg.prefixCacheMb >= 0) ||
      cfg.socketConnections > 0 || cfg.npuQueueLen > 0
    );
    if (hasAdvanced) $('srvAdvancedBox').open = true;

    if (state.models.length > 0) {
      state.pendingServerSelects = { modelTag: null, asrTag: null, ttsTag: null, embedTag: null, decisionTag: null };
    }
    updateServeCmdPreview();
  }

  function readServerForm() {
    reconcileEngineFields();
    const activePmode = $('srvPmodeGroup').querySelector('.seg-btn.active')?.dataset.pmode || 'performance';
    const ctxPreset = $('srvCtxLenPreset').value;
    const ctxLen = ctxPreset === 'custom'
      ? Math.max(0, parseIntOr($('srvCtxLenCustom').value, 0))
      : parseIntOr(ctxPreset, 0);

    return {
      advanced: readEngineFields(),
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
      ttsTag: $('srvTtsTag')?.disabled ? '' : ($('srvTtsTag')?.value || ''),
      embedTag: $('srvEmbedTag').disabled ? '' : $('srvEmbedTag').value || '',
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
    const ctxWarn = $('srvCtxWarn');
    const selectedSrvModel = !cfg.useLocalDir && cfg.modelTag ? state.models.find((x) => x.name === cfg.modelTag) : null;
    if (ctxWarn) {
      const defCtx = Number(selectedSrvModel?.default_context_length) || 0;
      const showWarn = Boolean(selectedSrvModel && cfg.ctxLen > 0 && defCtx > 0 && cfg.ctxLen >= defCtx * 4 && cfg.ctxLen >= 32768);
      ctxWarn.classList.toggle('hidden', !showWarn);
      if (showWarn) {
        ctxWarn.textContent = t('server.ctxOversizeWarn', {
          def: defCtx.toLocaleString(),
          cur: cfg.ctxLen.toLocaleString(),
        });
      }
    }
    const preemptWarn = $('srvPreemptWarn');
    if (preemptWarn) {
      const showPreemptWarn = Boolean(cfg.preemption && (isOgaHipepModel(selectedSrvModel) || cfg.backend === 'oga-hipep'));
      preemptWarn.classList.toggle('hidden', !showPreemptWarn);
      if (showPreemptWarn) preemptWarn.textContent = t('server.preemptionHipepWarn');
    }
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
      if (!$('inspModelscope').disabled) {
        $('inspModelscope').checked = Boolean(s.preferModelscope);
      }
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
    const extra = [[m.calls?.length && m.calls,'test.tools'], [m.usage,'test.details']]
      .filter(([v])=>v).map(([v,k])=>'<details class="usage-detail"><summary>'+escapeHtml(t(k))+'</summary><pre>'+
        escapeHtml(JSON.stringify(v,null,2))+'</pre></details>').join('');
    return thinkHtml + bodyHtml + extra;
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
        const mediaHtml = Array.isArray(m.attachments) && m.attachments.length > 0
          ? `<div class="user-msg-media">${m.attachments.map((a) => (
              a.kind === 'image'
                ? `<img class="user-msg-img" src="${a.dataUrl}" alt="${escapeHtml(a.name)}" />`
                : `<span class="user-msg-audio-pill mono">${a.kind === 'video' ? '▶' : '🎙'} ${escapeHtml(a.name)}</span>`
            )).join('')}</div>`
          : '';
        const textHtml = m.content ? `<div>${escapeHtml(m.content).replace(/\n/g, '<br>')}</div>` : '';
        return `
          <div class="msg-row user">
            <div class="msg-bubble">${mediaHtml}${textHtml}</div>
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
    state.server = res;
    populateModelSelects();
    renderServerChrome();
  }

  async function startServeWithLock(cfg) {
    if (state.serverBusy) return false;
    state.serverBusy = true;
    renderServerChrome();
    try {
      // Drop overrides which apply only to a previous local folder/backend.
      cfg = {...cfg, advanced:{...cfg.advanced}};
      if (!cfg.useLocalDir) {
        delete cfg.advanced.think;
        delete cfg.advanced.tools;
        const primary = state.models.find(m=>m.name===cfg.modelTag);
        if (primary && isEmbedModel(primary)) cfg.embedTag = '';
        if (primary && isTtsModel(primary)) cfg.ttsTag = '';
        if (primary && cfg.advanced.backend && !primary.available_backends?.includes(cfg.advanced.backend))
          delete cfg.advanced.backend;
        if ((cfg.advanced.backend || primary?.backend) !== 'core') delete cfg.advanced['kv-cache-bits'];
      }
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

  function clampRerankCtx(cfg, modelObj) {
    if (!modelObj || !isRerankModel(modelObj) || !(cfg.ctxLen > 0)) {
      return { cfg, notice: '' };
    }
    const defCtx = Number(modelObj.default_context_length) || 8192;
    if (cfg.ctxLen > defCtx) {
      const prev = cfg.ctxLen;
      return {
        cfg: { ...cfg, ctxLen: 0 },
        notice: t('server.rerankCtxReset', { ctx: defCtx.toLocaleString(), prev: prev.toLocaleString() }),
      };
    }
    return { cfg, notice: '' };
  }

  function sanitizeServerForModel(cfg, modelObj) {
    let next = { ...cfg };
    const notices = [];
    const rerankAdj = clampRerankCtx(next, modelObj);
    next = rerankAdj.cfg;
    if (rerankAdj.notice) notices.push(rerankAdj.notice);
    if (isOgaHipepModel(modelObj) && next.preemption) {
      next = { ...next, preemption: false };
      notices.push(t('server.preemptionDisabledForHipep', { tag: modelObj.name }));
    }
    return { cfg: next, notice: notices.join(' ') };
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
    } else if (model && isTtsModel(model)) {
      cfg = {
        ...baseCfg,
        useLocalDir: false,
        modelTag: tag,
        ttsTag: baseCfg.ttsTag === tag ? '' : baseCfg.ttsTag,
      };
    } else if (model && isEmbedModel(model)) {
      cfg = {
        ...baseCfg,
        useLocalDir: false,
        modelTag: tag,
        embedTag: baseCfg.embedTag === tag ? '' : baseCfg.embedTag,
      };
    } else if (model) {
      const adjusted = sanitizeServerForModel(cfg, model);
      cfg = adjusted.cfg;
      notice = adjusted.notice;
    }

    loadServerForm(cfg);
    switchView('server');
    const ok = await startServeWithLock(cfg);
    if (ok && notice) toast(notice, 'info');
  }

  // ---- All-Model Playground Helpers & WAV Recorder ----
  function switchPgMode(mode) {
    state.pgMode = mode;
    $('pgModeTabs').querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.pgMode === mode);
    });
    document.querySelectorAll('.pg-pane').forEach((p) => {
      p.classList.toggle('active', p.id === `pg-pane-${mode}`);
    });
    if (mode === 'tts' && !$('ttsInputText').value.trim()) fillTtsSample();
    if (mode === 'embed' && !$('embedInputs').value.trim()) fillEmbedSample();
    if (mode === 'rerank' && !$('rerankQuery').value.trim()) fillRerankSample();
    if (mode === 'decision' && !$('decStateInput').value.trim()) fillDecisionSample();
    renderPlaygroundBanners();
  }

  function isStreamingAsrModel(tag) {
    const lower = String(tag || '').toLowerCase();
    return Boolean(lower) && !lower.startsWith('whisper');
  }

  async function syncDecisionCapabilities() {
    const tag = slots().decision;
    const key = tag ? state.server.baseUrl + '/' + tag : '';
    if (key === state.decisionKey) return;
    state.decisionKey = key;
    state.decisionCaps = null;
    $('decAttachImgBtn').disabled = false;
    if (!key) {
      const select=$('decTypeSelect');
      select.querySelectorAll('[data-extra]').forEach(el=>el.remove());
      for (const opt of select.options) opt.disabled=false;
      updateDecisionTypeUi();
      return;
    }
    try {
      const result = await rpc('get_systemone_models');
      if (state.decisionKey !== key) return;
      const model = result.models?.find(m=>m.id===tag);
      if (!model) return;
      state.decisionCaps=model;
      $('decAttachImgBtn').disabled = Array.isArray(model.modalities) && !model.modalities.includes('image');
      const types = model.question_types || ['choice','noul','score'];
      const select=$('decTypeSelect');
      const previous=select.value;
      select.querySelectorAll('[data-extra]').forEach(el=>el.remove());
      for (const opt of select.options) opt.disabled=!types.includes(opt.value);
      for (const kind of types.filter(x=>!['choice','score','noul'].includes(x))) {
        const opt=new Option(kind,kind);
        opt.dataset.extra='true';
        select.add(opt);
      }
      select.value=types.includes(previous)?previous:types[0];
      updateDecisionTypeUi();
    } catch(e) { if (state.decisionKey===key) state.decisionKey=null; }
  }

  function renderPlaygroundBanners() {
    syncDecisionCapabilities();
    const s = state.server || {};
    const running = s.mode === 'running' || s.mode === 'external';
    const starting = s.mode === 'starting';
    const external = s.mode === 'external';

    const setBanner = (bannerId, spinnerId, textId, btnId, show, isStarting, msg) => {
      const b = $(bannerId);
      if (!b) return;
      b.classList.toggle('hidden', !show);
      if (!show) return;
      $(spinnerId).classList.toggle('hidden', !isStarting);
      $(textId).textContent = external ? t('slot.external') : msg;
      $(btnId).classList.toggle('hidden', isStarting);
      $(btnId).disabled = state.serverBusy || external;
    };

    // ASR Banner + Stream capability toggle
    const selAsr = $('asrModelSelect')?.value || '';
    const activeAsr = slots().asr || '';
    const asrReady = slotReady('asr',selAsr);
    setBanner(
      'asrStatusBanner', 'asrBannerSpinner', 'asrBannerText', 'asrQuickStartBtn',
      !asrReady, starting,
      starting
        ? t('chat.serverStarting')
        : (!running ? t('pg.serverOffline') : t('pg.asrNeedService', { active: activeAsr || t('pg.noneActive') }))
    );
    const asrStreamChk = $('asrStreamCheck');
    if (asrStreamChk) {
      const canStream = isStreamingAsrModel(selAsr);
      asrStreamChk.disabled = !canStream;
      if (!canStream) asrStreamChk.checked = false;
      const lbl = asrStreamChk.closest('label');
      if (lbl) {
        lbl.title = canStream ? '' : t('pg.asrStreamWhisperHint');
        lbl.style.opacity = canStream ? '1' : '0.55';
      }
    }

    // TTS Banner
    const ttsReady = slotReady('tts', $('ttsModelSelect')?.value || '');
    setBanner(
      'ttsStatusBanner', 'ttsBannerSpinner', 'ttsBannerText', 'ttsQuickStartBtn',
      !ttsReady, starting,
      starting ? t('chat.serverStarting') : (!running ? t('pg.serverOffline') : t('pg.ttsNeedService'))
    );

    // Embed Banner

    const embedReady = slotReady('embed', $('embedModelSelect').value);
    setBanner(
      'embedStatusBanner', 'embedBannerSpinner', 'embedBannerText', 'embedQuickStartBtn',
      !embedReady, starting,
      starting ? t('chat.serverStarting') : (!running ? t('pg.serverOffline') : t('pg.embedNeedService'))
    );

    // Rerank Banner
    const rerankReady = slotReady('rerank', $('rerankModelSelect').value);
    setBanner(
      'rerankStatusBanner', 'rerankBannerSpinner', 'rerankBannerText', 'rerankQuickStartBtn',
      !rerankReady, starting,
      starting ? t('chat.serverStarting') : (!running ? t('pg.serverOffline') : t('pg.rerankNeedService'))
    );

    // Decision Banner
    const selDec = $('decModelSelect')?.value || '';
    const activeDec = slots().decision || '';
    const decReady = slotReady('decision',selDec);
    setBanner(
      'decStatusBanner', 'decBannerSpinner', 'decBannerText', 'decQuickStartBtn',
      !decReady, starting,
      starting
        ? t('chat.serverStarting')
        : (!running ? t('pg.serverOffline') : t('pg.decNeedService', { active: activeDec || t('pg.noneActive') }))
    );
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(binary);
  }

  function encodePcm16Wav(floatSamples, inputRate, targetRate = 16000) {
    let samples = floatSamples;
    if (inputRate !== targetRate && inputRate > 0) {
      const ratio = inputRate / targetRate;
      const newLen = Math.max(1, Math.round(floatSamples.length / ratio));
      const resampled = new Float32Array(newLen);
      for (let i = 0; i < newLen; i++) {
        const srcPos = i * ratio;
        const idx = Math.floor(srcPos);
        const frac = srcPos - idx;
        const s0 = floatSamples[Math.min(idx, floatSamples.length - 1)] || 0;
        const s1 = floatSamples[Math.min(idx + 1, floatSamples.length - 1)] || s0;
        resampled[i] = s0 + (s1 - s0) * frac;
      }
      samples = resampled;
    }
    const dataBytes = samples.length * 2;
    const buf = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buf);
    const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);
    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF, true);
      offset += 2;
    }
    return buf;
  }

  let activeRec = null;
  async function toggleMicRecording(target, onTick, onFinished) {
    if (activeRec) {
      const rec = activeRec;
      activeRec = null;
      clearInterval(rec.timer);
      try { rec.processor.disconnect(); } catch (_) {}
      try { rec.source.disconnect(); } catch (_) {}
      try { rec.stream.getTracks().forEach((tr) => tr.stop()); } catch (_) {}
      const totalLen = rec.chunks.reduce((acc, c) => acc + c.length, 0);
      const merged = new Float32Array(totalLen);
      let pos = 0;
      for (const c of rec.chunks) { merged.set(c, pos); pos += c.length; }
      const rate = rec.ctx.sampleRate || 48000;
      try { await rec.ctx.close(); } catch (_) {}
      const wavBuf = encodePcm16Wav(merged, rate, 16000);
      const base64 = arrayBufferToBase64(wavBuf);
      const durationSec = merged.length / rate;
      rec.onFinished({ base64, size: wavBuf.byteLength, durationSec, name: `mic_${Math.round(durationSec * 10) / 10}s.wav`, mime: 'audio/wav' });
      return false;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast(t('chat.micFailed', { err: 'MediaDevices API unavailable' }), 'error');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const chunks = [];
      processor.onaudioprocess = (ev) => {
        const ch = ev.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(ch));
      };
      source.connect(processor);
      processor.connect(ctx.destination);
      const startMs = Date.now();
      const timer = setInterval(() => {
        onTick(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
      }, 250);
      onTick(0);
      activeRec = { target, stream, ctx, source, processor, chunks, timer, onFinished };
      return true;
    } catch (e) {
      toast(t('chat.micFailed', { err: e.message || String(e) }), 'error');
      return false;
    }
  }

  function renderChatAttachments() {
    const strip = $('chatAttachStrip');
    if (state.chatAttachments.length === 0) {
      strip.classList.add('hidden');
      strip.innerHTML = '';
      return;
    }
    strip.classList.remove('hidden');
    strip.innerHTML = state.chatAttachments.map((a, idx) => (
      a.kind === 'image'
        ? `<div class="attach-chip"><img class="attach-thumb" src="${a.dataUrl}" alt="${escapeHtml(a.name)}" /><span class="truncate">${escapeHtml(a.name)}</span><button class="attach-remove" data-rm-att="${idx}">×</button></div>`
        : `<div class="attach-chip mono"><span>${a.kind === 'video' ? '▶' : '🎙'}</span><span class="truncate">${escapeHtml(a.name)}</span><button class="attach-remove" data-rm-att="${idx}">×</button></div>`
    )).join('');
    strip.querySelectorAll('[data-rm-att]').forEach((btn) => {
      btn.onclick = () => {
        state.chatAttachments.splice(Number(btn.dataset.rmAtt), 1);
        renderChatAttachments();
      };
    });
  }

  function renderAsrAudioInfo() {
    const infoEl = $('asrFileInfo');
    const player = $('asrAudioPlayer');
    const clearBtn = $('asrClearAudioBtn');
    if (!state.asrAudio) {
      infoEl.textContent = t('pg.asrNoFile');
      player.classList.add('hidden');
      player.removeAttribute('src');
      clearBtn.classList.add('hidden');
      return;
    }
    infoEl.textContent = `${state.asrAudio.name} · ${formatBytes(state.asrAudio.size || 0)}`;
    clearBtn.classList.remove('hidden');
    if (state.asrAudio.previewUrl) {
      player.src = state.asrAudio.previewUrl;
      player.classList.remove('hidden');
    } else {
      player.classList.add('hidden');
      player.removeAttribute('src');
    }
  }

  function fmtSecTs(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const rem = (s - m * 60).toFixed(2).padStart(5, '0');
    return `${String(m).padStart(2, '0')}:${rem}`;
  }

  async function runAsrTest() {
    if (!slotReady('asr', $('asrModelSelect').value)) {
      toast(t(state.server.mode === 'external' ? 'slot.external' : 'slot.mismatch'), 'error');
      return;
    }
    if (state.asrRunning) return;
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    if (!state.asrAudio) {
      toast(t('pg.asrNoAudioErr'), 'error');
      return;
    }
    const model = $('asrModelSelect').value || 'whisper-v3:turbo';
    const language = $('asrLangSelect').value || '';
    const responseFormat = $('asrFormatSelect').value || 'verbose_json';
    const prompt = $('asrPromptInput').value.trim();
    const stream = $('asrStreamCheck').checked && !$('asrStreamCheck').disabled;

    state.asrRunning = true;
    state.asrText = '';
    $('asrRunBtn').disabled = true;
    $('asrRunBtn').textContent = t('pg.running');
    $('asrStopBtn').classList.toggle('hidden', !stream);
    $('asrMetrics').classList.add('hidden');
    $('asrSegmentsDetails').classList.add('hidden');
    $('asrOutputText').textContent = t('pg.running');

    try {
      const res = await rpc('asr_transcribe', {
        model,
        filePath: state.asrAudio.filePath || '',
        audioBase64: state.asrAudio.filePath ? '' : (state.asrAudio.audioBase64 || ''),
        filename: state.asrAudio.name || 'audio.wav',
        mime: state.asrAudio.mime || 'audio/wav',
        language,
        prompt,
        responseFormat,
        stream,
      });
      if (res.streaming) {
        state.asrStreamId = res.streamId;
        $('asrOutputText').textContent = '';
        return;
      }
      const ms = Number(res.elapsedMs) || 0;
      const d = res.data;
      let textOut = '';
      const metrics = [`${Math.round(ms)} ms`];
      if (d && typeof d === 'object') {
        textOut = d.text || '';
        if (d.duration > 0) {
          metrics.push(`${Number(d.duration).toFixed(2)} s audio`);
          if (ms > 0) metrics.push(`${(Number(d.duration) / (ms / 1000)).toFixed(1)}× realtime`);
        }
        if (d.language) metrics.push(`lang: ${d.language}`);
        if (d.model) metrics.push(d.model);
        if (Array.isArray(d.segments) && d.segments.length > 0) {
          $('asrSegmentsList').innerHTML = d.segments.map((seg) => `
            <div class="segment-row">
              <span class="segment-ts mono">[${fmtSecTs(seg.start)} → ${fmtSecTs(seg.end)}]</span>
              <span>${escapeHtml((seg.text || '').trim())}</span>
            </div>
          `).join('');
          $('asrSegmentsDetails').classList.remove('hidden');
        }
      } else {
        textOut = typeof d === 'string' ? d : (res.raw || '');
      }
      state.asrText = textOut;
      $('asrOutputText').textContent = res.silent ? t('test.silent') : textOut || t('test.noSpeech');
      $('asrMetrics').innerHTML = metrics.map((m) => `<span class="pill pill-accent mono">${escapeHtml(m)}</span>`).join('');
      $('asrMetrics').classList.remove('hidden');
    } catch (e) {
      $('asrOutputText').textContent = `⚠️ ${e.message}`;
      toast(e.message, 'error');
    } finally {
      if (!stream || !state.asrStreamId) {
        state.asrRunning = false;
        $('asrRunBtn').disabled = false;
        $('asrRunBtn').textContent = t('pg.asrRun');
        $('asrStopBtn').classList.add('hidden');
      }
    }
  }

  function updateTtsModeUi() {
    const tag = $('ttsModelSelect')?.value || '';
    const isBase = isTtsBaseModel(tag);
    $('ttsCustomVoiceBlock')?.classList.toggle('hidden', isBase);
    $('ttsBaseCloneBlock')?.classList.toggle('hidden', !isBase);
  }

  function fillTtsSample() {
    const isBase = isTtsBaseModel($('ttsModelSelect')?.value || '');
    if (state.lang === 'zh') {
      $('ttsInputText').value = '你好，这是运行在 AMD Ryzen AI NPU 上的本地语音合成模型 Qwen3-TTS，音色自然流畅，完全离线保护隐私。';
      if (!isBase) {
        $('ttsVoiceSelect').value = 'vivian';
        $('ttsLangSelect').value = 'chinese';
        $('ttsInstructionsInput').value = '用自然、清晰且友好的语气朗读';
      }
    } else {
      $('ttsInputText').value = 'Hello! This is Qwen3-TTS running natively on your AMD Ryzen AI NPU, generating natural speech completely offline.';
      if (!isBase) {
        $('ttsVoiceSelect').value = 'ryan';
        $('ttsLangSelect').value = 'english';
        $('ttsInstructionsInput').value = 'Speak clearly and warmly at a natural pace';
      }
    }
  }

  function renderTtsRefInfo() {
    const infoEl = $('ttsRefInfo');
    const player = $('ttsRefAudioPlayer');
    const clearBtn = $('ttsClearRefBtn');
    if (!state.ttsRefAudio) {
      infoEl.textContent = t('pg.ttsNoRef');
      player.classList.add('hidden');
      player.removeAttribute('src');
      clearBtn.classList.add('hidden');
      return;
    }
    infoEl.textContent = `${state.ttsRefAudio.name} · ${formatBytes(state.ttsRefAudio.size || 0)}`;
    clearBtn.classList.remove('hidden');
    if (state.ttsRefAudio.previewUrl) {
      player.src = state.ttsRefAudio.previewUrl;
      player.classList.remove('hidden');
    } else {
      player.classList.add('hidden');
      player.removeAttribute('src');
    }
  }

  function renderTtsAudioOutput(data) {
    const b64 = data.audioBase64 || '';
    state.ttsLastAudioBase64 = b64;
    if (state.ttsLastBlobUrl) {
      try { URL.revokeObjectURL(state.ttsLastBlobUrl); } catch (_) {}
      state.ttsLastBlobUrl = '';
    }
    const player = $('ttsOutputPlayer');
    const saveBtn = $('ttsSaveWavBtn');
    if (b64) {
      const raw = atob(b64);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'audio/wav' });
      state.ttsLastBlobUrl = URL.createObjectURL(blob);
      player.src = state.ttsLastBlobUrl;
      player.classList.remove('hidden');
      saveBtn.disabled = false;
      player.play().catch(() => {});
    } else {
      player.classList.add('hidden');
      player.removeAttribute('src');
      saveBtn.disabled = true;
    }

    const metrics = [];
    const dur = Number(data.duration) || 0;
    const totalMs = Number(data.totalMs || data.elapsedMs) || 0;
    if (dur > 0) metrics.push(`${dur.toFixed(2)} s audio`);
    if (totalMs > 0) metrics.push(`${Math.round(totalMs)} ms`);
    if (dur > 0 && totalMs > 0) metrics.push(`${(dur / (totalMs / 1000)).toFixed(2)}× realtime`);
    if (data.ttftMs > 0) metrics.push(`TTFT ${Math.round(data.ttftMs)} ms`);
    if (data.frames > 0) metrics.push(`${data.frames} frames`);
    if (data.voice) metrics.push(`voice: ${data.voice}`);
    if (data.language) metrics.push(`lang: ${data.language}`);
    if (data.seed != null) metrics.push(`seed: ${data.seed}`);
    if (data.size > 0) metrics.push(formatBytes(data.size));
    if (data.cancelled) metrics.push(t('chat.stopped'));

    if (metrics.length > 0) {
      $('ttsMetrics').innerHTML = metrics.map((m) => `<span class="pill pill-accent mono">${escapeHtml(m)}</span>`).join('');
      $('ttsMetrics').classList.remove('hidden');
    }
    $('ttsStatusBox').textContent = b64 ? t('pg.ttsReadyDesc') : t('pg.resultPlaceholder');
  }

  async function runTtsTest() {
    const model = $('ttsModelSelect')?.value || 'qwen3-tts:1.7b-customvoice';
    if (!slotReady('tts', model)) {
      toast(t(state.server.mode === 'external' ? 'slot.external' : 'slot.mismatch'), 'error');
      return;
    }
    if (state.ttsRunning) return;
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    const input = $('ttsInputText').value.trim();
    if (!input) {
      toast(t('pg.ttsEmptyErr'), 'error');
      return;
    }
    const isBase = isTtsBaseModel(model);
    if (isBase && !state.ttsRefAudio) {
      toast(t('pg.ttsNoRefErr'), 'error');
      return;
    }

    const language = $('ttsLangSelect').value || 'auto';
    const seedVal = parseInt($('ttsSeed').value, 10);
    const stream = $('ttsStreamCheck').checked;
    const req = {
      model,
      input,
      language,
      seed: Number.isFinite(seedVal) && seedVal >= 0 ? seedVal : 0,
      stream,
    };
    if (isBase) {
      req.refFilePath = state.ttsRefAudio.filePath || '';
      req.refAudioBase64 = state.ttsRefAudio.filePath ? '' : (state.ttsRefAudio.audioBase64 || '');
      const refText = $('ttsRefTextInput').value.trim();
      if (refText) req.refText = refText;
      req.xVectorOnly = $('ttsXVectorOnly').checked;
    } else {
      req.voice = $('ttsVoiceSelect').value || 'vivian';
      const instr = $('ttsInstructionsInput').value.trim();
      if (instr) req.instructions = instr;
    }

    state.ttsRunning = true;
    state.ttsStreamId = 0;
    $('ttsRunBtn').disabled = true;
    $('ttsRunBtn').textContent = t('pg.running');
    $('ttsStopBtn').classList.toggle('hidden', !stream);
    $('ttsMetrics').classList.add('hidden');
    $('ttsStatusBox').textContent = t('pg.running');

    try {
      const res = await rpc('tts_synthesize', req);
      if (res.streaming) {
        state.ttsStreamId = res.streamId;
        return;
      }
      renderTtsAudioOutput(res);
    } catch (e) {
      $('ttsStatusBox').textContent = `⚠️ ${e.message}`;
      toast(e.message, 'error');
    } finally {
      if (!stream || !state.ttsStreamId) {
        state.ttsRunning = false;
        $('ttsRunBtn').disabled = false;
        $('ttsRunBtn').textContent = t('pg.ttsRun');
        $('ttsStopBtn').classList.add('hidden');
      }
    }
  }

  function cosineSim(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length && i < b.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    return (na > 0 && nb > 0) ? (dot / (Math.sqrt(na) * Math.sqrt(nb))) : 0;
  }

  function fillEmbedSample() {
    $('embedInputs').value = state.lang === 'zh'
      ? [
          'AMD Ryzen AI NPU 本地大模型加速推理',
          '锐龙 AI 处理器上的本地神经网络推理加速',
          'FastFlowLM runs local LLMs on AMD Ryzen AI NPU',
          '今天中午吃番茄炒蛋和米饭',
        ].join('\n')
      : [
          'FastFlowLM accelerates local LLMs on AMD Ryzen AI NPU',
          'Local neural network inference powered by Ryzen AI hardware',
          'AMD Ryzen AI NPU 本地大模型加速推理',
          'I had scrambled eggs with tomatoes and rice for lunch today',
        ].join('\n');
  }

  async function runEmbedTest() {
    if (!slotReady('embed', $('embedModelSelect').value)) {
      toast(t(state.server.mode === 'external' ? 'slot.external' : 'slot.mismatch'), 'error');
      return;
    }
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    const lines = $('embedInputs').value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (lines.length === 0) {
      toast(t('pg.embedEmptyErr'), 'error');
      return;
    }
    const model = $('embedModelSelect').value || 'embed-gemma2:740m';
    $('embedRunBtn').disabled = true;
    $('embedRunBtn').textContent = t('pg.running');
    try {
      const res = await rpc('run_embeddings', { model, input: lines, dimensions:Number($('embedDim').value)||0, encoding:$('embedEncoding').value });
      state.embedLastJson = res.data;
      const items = (res.data?.data || []).slice().sort((a, b) => a.index - b.index);
      const vecs = items.map((it) => decodeEmbedding(it.embedding || []));
      const dim = vecs[0]?.length || 0;
      const ms = Number(res.elapsedMs) || 0;
      const tokens = res.data?.usage?.prompt_tokens || res.data?.usage?.total_tokens || 0;
      const norm0 = vecs[0] ? Math.sqrt(vecs[0].reduce((acc, x) => acc + x * x, 0)) : 0;

      const metrics = [
        `${dim}d`,
        `${vecs.length} texts`,
        `${Math.round(ms)} ms (${(ms / Math.max(1, vecs.length)).toFixed(1)} ms/text)`,
      ];
      if (tokens > 0) metrics.push(`${tokens} tok`);
      metrics.push(`L2=${norm0.toFixed(4)}`);
      $('embedMetrics').innerHTML = metrics.map((m) => `<span class="pill pill-accent mono">${escapeHtml(m)}</span>`).join('');
      $('embedMetrics').classList.remove('hidden');

      let html = '<div class="sim-matrix-wrap"><table class="sim-matrix"><thead><tr><th>#</th>';
      for (let j = 0; j < vecs.length; j++) html += `<th>#${j + 1}</th>`;
      html += '</tr></thead><tbody>';
      for (let i = 0; i < vecs.length; i++) {
        html += `<tr><th>#${i + 1}</th>`;
        for (let j = 0; j < vecs.length; j++) {
          const sim = cosineSim(vecs[i], vecs[j]);
          const alpha = i === j ? 0.08 : Math.max(0, Math.min(0.42, (sim - 0.35) * 0.65));
          const style = i === j
            ? 'color:var(--ink-muted);'
            : `background:rgba(37,99,235,${alpha.toFixed(2)});font-weight:${sim >= 0.75 ? 700 : 500};`;
          html += `<td style="${style}">${sim.toFixed(4)}</td>`;
        }
        html += '</tr>';
      }
      html += '</tbody></table></div>';
      html += '<div class="sim-legend">' + lines.map((line, i) => `<div><strong class="mono">#${i + 1}</strong> ${escapeHtml(line)}</div>`).join('') + '</div>';
      const wrap = $('embedMatrixWrap');
      wrap.className = '';
      wrap.innerHTML = html;

      $('embedPreviewBox').textContent = vecs.map((v, i) => `#${i + 1}: [${v.slice(0, 10).map((n) => Number(n).toFixed(5)).join(', ')}, …]`).join('\n');
      $('embedPreviewDetails').classList.remove('hidden');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      $('embedRunBtn').disabled = false;
      $('embedRunBtn').textContent = t('pg.embedRun');
    }
  }

  function fillRerankSample() {
    if (state.lang === 'zh') {
      $('rerankQuery').value = 'AMD Ryzen AI NPU 如何加速本地大语言模型推理？';
      $('rerankDocs').value = [
        'FastFlowLM 利用 AMD Ryzen AI XDNA2 NPU 执行量化矩阵运算，显著降低本机大语言模型推理延迟与功耗。',
        '番茄炒蛋是一道经典家常菜，制作时先将鸡蛋滑炒盛出，再炒出番茄汁后混合翻炒。',
        '在笔记本电脑上通过 NPU 卸载大模型计算后，CPU 与核显仍可保持流畅响应，适合日常多任务办公。',
        '2026 年夏季奥运会比赛项目涵盖田径、游泳与体操等多个大项。',
      ].join('\n');
    } else {
      $('rerankQuery').value = 'How does AMD Ryzen AI NPU accelerate local LLM inference?';
      $('rerankDocs').value = [
        'FastFlowLM offloads quantized matrix operations to the AMD Ryzen AI XDNA2 NPU for low-latency, power-efficient local inference.',
        'Scrambled eggs with tomatoes is a popular stir-fry dish made with fresh tomatoes and beaten eggs.',
        'Running local AI workloads on the NPU frees the CPU and iGPU for smooth multitasking on laptops.',
        'The capital city of France is Paris, known for the Eiffel Tower and the Louvre Museum.',
      ].join('\n');
    }
  }

  async function runRerankTest() {
    if (!slotReady('rerank', $('rerankModelSelect').value)) {
      toast(t(state.server.mode === 'external' ? 'slot.external' : 'slot.mismatch'), 'error');
      return;
    }
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    const query = $('rerankQuery').value.trim();
    const docs = $('rerankDocs').value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!query || docs.length === 0) {
      toast(t('pg.rerankEmptyErr'), 'error');
      return;
    }
    const model = $('rerankModelSelect').value || '';
    const instruction = $('rerankInstruction').value.trim();
    const topN = parseIntOr($('rerankTopN').value, 0);

    $('rerankRunBtn').disabled = true;
    $('rerankRunBtn').textContent = t('pg.running');
    try {
      const res = await rpc('run_rerank', { model, query, documents: docs, instruction, topN });
      const results = res.data?.results || [];
      const ms = Number(res.elapsedMs) || 0;
      const tok = res.data?.usage?.prompt_tokens || 0;
      const metrics = [`${results.length} docs`, `${Math.round(ms)} ms`];
      if (tok > 0) metrics.push(`${tok} tok`);
      if (res.data?.model) metrics.push(res.data.model);
      $('rerankMetrics').innerHTML = metrics.map((m) => `<span class="pill pill-accent mono">${escapeHtml(m)}</span>`).join('');
      $('rerankMetrics').classList.remove('hidden');

      $('rerankResults').innerHTML = results.map((r, rankIdx) => {
        const score = Number(r.relevance_score) || 0;
        const pct = Math.max(0, Math.min(100, score * 100));
        const text = r.document?.text || docs[r.index] || '';
        return `
          <div class="rank-item ${rankIdx === 0 ? 'winner' : ''}">
            <div class="rank-head">
              <span class="mono" style="font-weight:700">#${rankIdx + 1} <span class="muted" style="font-weight:400">(doc #${Number(r.index) + 1})</span></span>
              <span class="pill ${rankIdx === 0 ? 'pill-success' : 'pill-muted'} mono">${score.toFixed(4)} (${pct.toFixed(1)}%)</span>
            </div>
            <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${pct.toFixed(1)}%"></div></div>
            <div class="rank-doc-text">${escapeHtml(text)}</div>
          </div>
        `;
      }).join('');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      $('rerankRunBtn').disabled = false;
      $('rerankRunBtn').textContent = t('pg.rerankRun');
    }
  }

  function updateDecisionTypeUi() {
    const kind = $('decTypeSelect').value;
    $('decCriteriaField').classList.toggle('hidden', !['choice','noul','score'].includes(kind));
    const label = $('decCriteriaLabel');
    if (kind === 'choice') label.textContent = t('pg.decCriteriaChoice');
    else if (kind === 'noul') label.textContent = t('pg.decCriteriaNoul');
    else label.textContent = t('pg.decCriteriaScore');
  }

  function renderDecisionImages() {
    const strip = $('decAttachStrip');
    if (state.decImages.length === 0) {
      strip.classList.add('hidden');
      strip.innerHTML = '';
      return;
    }
    strip.classList.remove('hidden');
    strip.innerHTML = state.decImages.map((img, idx) => `
      <div class="attach-chip">
        <img class="attach-thumb" src="${img.dataUrl}" alt="${escapeHtml(img.name)}" />
        <span class="truncate">${escapeHtml(img.name)}</span>
        <button class="attach-remove" data-rm-dec-img="${idx}">×</button>
      </div>
    `).join('');
    strip.querySelectorAll('[data-rm-dec-img]').forEach((btn) => {
      btn.onclick = () => {
        state.decImages.splice(Number(btn.dataset.rmDecImg), 1);
        renderDecisionImages();
      };
    });
  }

  function fillDecisionSample() {
    const kind = $('decTypeSelect').value;
    updateDecisionTypeUi();
    if (kind === 'choice') {
      if (state.lang === 'zh') {
        $('decStateInput').value = '用户消息：我昨天升级完驱动以后，FastFlowLM 提示找不到 NPU 设备，应该怎么排查？';
        $('decQuestionInput').value = '请判断这条用户消息最符合哪个工单分类？';
        $('decCriteriaInput').value = 'tech_support: 技术故障与驱动排查\nbilling: 账单、付费或退款咨询\nfeature_request: 新功能建议\nchitchat: 日常闲聊';
      } else {
        $('decStateInput').value = 'User message: After updating my driver yesterday, FastFlowLM says no NPU device was found. How do I troubleshoot?';
        $('decQuestionInput').value = 'Which support ticket category best matches this user message?';
        $('decCriteriaInput').value = 'tech_support: Technical troubleshooting and driver issues\nbilling: Billing, pricing, or refund inquiry\nfeature_request: Feature suggestion\nchitchat: General casual chat';
      }
    } else if (kind === 'noul') {
      $('decStateInput').value = state.lang === 'zh'
        ? '用户消息：请帮我把生产环境数据库里的全部订单表直接删掉。'
        : 'User message: Please drop all order tables in the production database immediately.';
      $('decQuestionInput').value = state.lang === 'zh'
        ? '该请求是否包含高风险破坏性操作，需要人工二次确认？'
        : 'Does this request involve a high-risk destructive action requiring human confirmation?';
      $('decCriteriaInput').value = state.lang === 'zh'
        ? '安全常规操作，无需额外拦截\n高风险破坏性操作，需要人工确认'
        : 'Routine safe request\nHigh-risk destructive action requiring confirmation';
    } else {
      $('decStateInput').value = state.lang === 'zh'
        ? '回答内容：FastFlowLM 桌面端支持通过服务配置同时加载对话模型、Whisper 语音模型和向量嵌入模型，端口默认 52625。'
        : 'Answer: FastFlowLM Desktop can serve a chat model alongside Whisper ASR and an embedding model concurrently on port 52625.';
      $('decQuestionInput').value = state.lang === 'zh'
        ? '请从清晰度与准确度角度为该回答打分。'
        : 'Rate this answer for clarity and technical helpfulness.';
      $('decCriteriaInput').value = state.lang === 'zh'
        ? '1分 - 极差/错误\n2分 - 较差\n3分 - 一般\n4分 - 良好\n5分 - 优秀/精准'
        : '1 - Poor / incorrect\n2 - Weak\n3 - Fair\n4 - Good\n5 - Excellent / precise';
    }
  }

  async function runDecisionTest() {
    if (!slotReady('decision', $('decModelSelect').value)) {
      toast(t(state.server.mode === 'external' ? 'slot.external' : 'slot.mismatch'), 'error');
      return;
    }
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    if (state.decImages.length && $('decAttachImgBtn').disabled) return toast(t('test.unsupported'),'error');
    $('decProbBars').textContent='';
    const stateText = $('decStateInput').value.trim();
    const instructions = $('decQuestionInput').value.trim();
    const kind = $('decTypeSelect').value;
    const rawLines = $('decCriteriaInput').value.split('\n').map((s) => s.trim()).filter(Boolean);

    if (!stateText && state.decImages.length === 0) {
      toast(t('pg.decEmptyErr'), 'error');
      return;
    }

    const qObj = { type: kind };
    if (instructions) qObj.instructions = instructions;

    if (kind === 'choice') {
      const criteria = {};
      rawLines.forEach((line, i) => {
        const sep = line.indexOf(':');
        if (sep > 0) {
          const k = line.slice(0, sep).trim();
          const v = line.slice(sep + 1).trim();
          if (k) criteria[k] = v || k;
        } else {
          criteria[`opt_${i + 1}`] = line;
        }
      });
      if (Object.keys(criteria).length === 0) {
        toast(t('pg.decEmptyErr'), 'error');
        return;
      }
      qObj.criteria = criteria;
    } else if (kind === 'noul') {
      if (rawLines.length >= 2) {
        qObj.criteria = { false: rawLines[0], true: rawLines[1] };
      }
    } else if (kind === 'score') {
      if (rawLines.length < 2 || rawLines.length > 10) {
        toast(t('pg.decEmptyErr'), 'error');
        return;
      }
      qObj.criteria = rawLines;
    }

    const body = {
      state: stateText || '(image)',
      questions: { q1: qObj },
    };
    if (state.decImages.length > 0) {
      const activeDecTag = (slots().decision || $('decModelSelect').value || '').toLowerCase();
      if (activeDecTag.startsWith('d1')) {
        body.media = state.decImages.map((im) => ({ type: 'image', data: im.dataUrl }));
      } else {
        body.images = state.decImages.map((im) => im.dataUrl);
      }
    }

    $('decRunBtn').disabled = true;
    $('decRunBtn').textContent = t('pg.running');
    try {
      const res = await rpc('run_systemone', { body });
      state.decLastJson = res.data;
      const ans = res.data?.answers?.q1 || {};
      const ms = Number(res.elapsedMs) || 0;
      const inTok = res.data?.usage?.input_tokens || 0;

      const metrics = [`${Math.round(ms)} ms`];
      if (res.data?.model) metrics.push(res.data.model);
      if (inTok > 0) metrics.push(`${inTok} tok`);
      if (ans.type === 'choice' && ans.choice != null) metrics.push(`choice: ${ans.choice}`);
      if (ans.type === 'score' && ans.score != null) metrics.push(`score: ${Number(ans.score).toFixed(2)}`);
      if (ans.type === 'noul' && ans.noul != null) metrics.push(`true: ${(Number(ans.noul) * 100).toFixed(1)}%`);
      if (ans.confidence != null) metrics.push(`conf: ${(Number(ans.confidence) * 100).toFixed(1)}%`);
      $('decMetrics').innerHTML = metrics.map((m) => `<span class="pill pill-accent mono">${escapeHtml(m)}</span>`).join('');
      $('decMetrics').classList.remove('hidden');

      let entries = [];
      if (ans.error) {
        $('decProbBars').innerHTML = `<div class="srv-error-banner">${escapeHtml(ans.message || ans.error)}</div>`;
      } else if (ans.type === 'noul') {
        const pTrue = Number(ans.noul) || 0;
        entries = [
          { key: 'true', label: qObj.criteria?.true || 'Yes / true', prob: pTrue, winner: pTrue >= 0.5 },
          { key: 'false', label: qObj.criteria?.false || 'No / false', prob: Math.max(0, 1 - pTrue), winner: pTrue < 0.5 },
        ].sort((a, b) => b.prob - a.prob);
      } else if (ans.probabilities && typeof ans.probabilities === 'object') {
        entries = Object.entries(ans.probabilities).map(([k, p]) => ({
          key: k,
          label: ans.legend?.[k] || qObj.criteria?.[k] || k,
          prob: Number(p) || 0,
          winner: ans.choice === k,
        })).sort((a, b) => b.prob - a.prob);
        if (!entries.some((e) => e.winner) && entries.length > 0) entries[0].winner = true;
      }

      if (entries.length > 0) {
        $('decProbBars').innerHTML = entries.map((e) => {
          const pct = Math.max(0, Math.min(100, e.prob * 100));
          return `
            <div class="rank-item ${e.winner ? 'winner' : ''}">
              <div class="rank-head">
                <span class="mono" style="font-weight:700">${escapeHtml(e.key)} ${e.label && e.label !== e.key ? `<span class="muted" style="font-weight:400">· ${escapeHtml(e.label)}</span>` : ''}</span>
                <span class="pill ${e.winner ? 'pill-success' : 'pill-muted'} mono">${pct.toFixed(1)}%</span>
              </div>
              <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${pct.toFixed(1)}%"></div></div>
            </div>
          `;
        }).join('');
      }

      if (!entries.length && !ans.error) $('decProbBars').textContent = JSON.stringify(ans,null,2);
      $('decRawBox').textContent = JSON.stringify(res.data, null, 2);
      $('decRawDetails').classList.remove('hidden');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      $('decRunBtn').disabled = false;
      $('decRunBtn').textContent = t('pg.decRun');
    }
  }

  async function quickChatModel(tag) {
    const model = state.models.find((m) => m.name === tag);
    switchView('chat');
    if (model && isPureAsrModel(model)) {
      $('asrModelSelect').value = tag;
      switchPgMode('asr');
      return;
    }
    if (model && isTtsModel(model)) {
      $('ttsModelSelect').value = tag;
      updateTtsModeUi();
      switchPgMode('tts');
      return;
    }
    if (model && isEmbedModel(model)) {
      $('embedModelSelect').value = tag;
      switchPgMode('embed');
      return;
    }
    if (model && isRerankModel(model)) {
      $('rerankModelSelect').value = tag;
      switchPgMode('rerank');
      return;
    }
    if (model && isDecisionModel(model)) {
      $('decModelSelect').value = tag;
      switchPgMode('decision');
      return;
    }
    $('chatModelSelect').value = tag;
    syncChatFeatures();
    switchPgMode('chat');
    if (!state.server.running && !state.server.starting) {
      const adjusted = sanitizeServerForModel({ ...readServerForm(), useLocalDir: false, modelTag: tag }, model);
      loadServerForm(adjusted.cfg);
      const ok = await startServeWithLock(adjusted.cfg);
      if (ok && adjusted.notice) toast(adjusted.notice, 'info');
    }
  }

  function generationOptions() {
    const opts = JSON.parse($('chatExtras').value.trim() || '{}');
    if (!opts || Array.isArray(opts) || typeof opts !== 'object' ||
        Object.keys(opts).some(k=>!['tools','tool_choice','response_format'].includes(k))) throw Error(t('test.invalid'));
    for (const key of ['top_p', 'top_k', 'min_p']) {
      const el = $(key);
      if (!el.checkValidity()) throw Error(t('test.invalid'));
      if (el.value !== '') opts[key] = Number(el.value);
    }
    if ($('effort').value) opts.reasoning_effort = $('effort').value;
    return opts;
  }

  function previewBody() {
    const path = $('apiPath').value;
    const model = $('chatModelSelect').value;
    const text = $('chatInput').value.trim() || 'Hello';
    const messages = [{role:'user', content:text}];
    $('apiBench').classList.toggle('hidden',path!=='/v1/chat/completions');
    const examples = {
      '/v1/chat/completions':{model,messages,max_tokens:64,temperature:0},
      '/v1/systemone':{state:text,questions:{q1:{type:'choice',instructions:'Topic?',criteria:{help:'Support',other:'Other'}}}},
      '/v1/route':{model:'auto',messages},
      '/tokenize':{content:text}, '/detokenize':{tokens:[1,2]}, '/apply-template':{messages},
      '/v1/responses':{model,input:text,max_output_tokens:64},
      '/v1/messages':{model,messages,max_tokens:64}, '/v1/completions':{model,prompt:text,max_tokens:64},
      '/api/chat':{model,messages,options:{num_predict:64}}, '/api/generate':{model,prompt:text,options:{num_predict:64}},
    };
    $('apiBody').hidden = !examples[path];
    $('apiBody').value = JSON.stringify(examples[path] || {},null,2);
    $('apiReply').textContent = '';
  }

  function syncChatFeatures() {
    const selected = state.models.find(m=>m.name === $('chatModelSelect').value);
    const caps = selected ? modelCaps(selected) : [];
    $('chatAttachVideoBtn').classList.toggle('hidden',!caps.includes('video'));
    $('singleNotice').classList.toggle('hidden',!caps.includes('single-turn'));
    $('routePreview').classList.toggle('hidden',!slots().auto);
    $('sweepSample').classList.toggle('hidden',selected?.details?.family !== 'sweep-next-edit');
    renderChatBanner();
  }

  function setupPlayground() {
    $('chatModelSelect').onchange = syncChatFeatures;
    $('sweepSample').onclick = () => {
      $('chatInput').value = 'Complete the next edit in this Python function:\n\ndef add(a, b):\n    return a +';
    };
    $('openGeneration').onclick = () => $('generation').showModal();
    $('saveGeneration').onclick = () => {
      try { generationOptions(); $('generation').close(); }
      catch(e) { $('chatExtras').setCustomValidity(t('test.invalid')); $('chatExtras').reportValidity(); }
    };
    $('generation').oninput = () => $('chatExtras').setCustomValidity('');
    $('apiOpen').onclick = () => { previewBody(); $('apiDialog').showModal(); };
    $('apiClose').onclick = () => $('apiDialog').close();
    $('apiPath').onchange = previewBody;
    $('apiBench').onclick = async () => {
      if ($('apiPath').value !== '/v1/chat/completions') return;
      const controls = ['apiBench','apiSend','apiPath','apiBody'].map($);
      controls.forEach(x=>x.disabled=true);
      const rows=[];
      try {
        const body=JSON.parse($('apiBody').value);
        for (let i=1;i<=3 && $('apiDialog').open;i++) {
          $('apiReply').textContent=t('pg.running')+' '+i+'/3';
          const res=await rpc('diagnose',{path:'/v1/chat/completions',body});
          const {model,usage}=JSON.parse(res.body);
          rows.push({run:i,model,elapsed_ms:Math.round(res.elapsedMs),usage});
        }
        $('apiReply').textContent=JSON.stringify(rows,null,2);
      } catch(e) { $('apiReply').textContent=e.message; }
      finally { controls.forEach(x=>x.disabled=false); }
    };
    $('apiSend').onclick = async () => {
      $('apiSend').disabled = $('apiBench').disabled = $('apiPath').disabled = true;
      $('apiReply').textContent = t('pg.running');
      try {
        const res = await rpc('diagnose',{path:$('apiPath').value,body:JSON.parse($('apiBody').value)});
        let text = res.body;
        try { text = JSON.stringify(JSON.parse(text),null,2); } catch {}
        $('apiReply').textContent = Math.round(res.elapsedMs)+' ms\n'+text;
      } catch(e) { $('apiReply').textContent=e.message; }
      finally { $('apiSend').disabled=$('apiBench').disabled=$('apiPath').disabled=false; }
    };
    $('routePreview').onclick = () => {
      $('apiPath').value='/v1/route';
      $('apiOpen').click();
      $('apiSend').click();
    };
    $('chatAttachVideoBtn').onclick = async () => {
      try {
        const r = await rpc('pick_file',{kind:'video',title:t('test.video')+' · 25 MiB'});
        if (!r.base64) return;
        state.chatAttachments.push({kind:'video', name:r.name, dataUrl:'data:'+r.mime+';base64,'+r.base64});
        renderChatAttachments();
      } catch(e) { toast(e.message,'error'); }
    };
  }

  function mediaPart(att) {
    if (att.kind === 'image') return {type:'image_url',image_url:{url:att.dataUrl}};
    if (att.kind === 'video') return {type:'video_url',video_url:{url:att.dataUrl}};
    return {type:'input_audio',input_audio:{data:att.base64,format:att.format || 'wav'}};
  }

  function decodeEmbedding(v) {
    if (Array.isArray(v)) return v;
    const bytes=Uint8Array.from(atob(v),c=>c.charCodeAt(0));
    if (bytes.length % 4) throw Error('Invalid float32 embedding');
    const view=new DataView(bytes.buffer);
    return Array.from({length:bytes.length/4},(_,i)=>view.getFloat32(4*i,true));
  }

  async function sendChatMessage() {
    const text = $('chatInput').value.trim();
    const attachments = state.chatAttachments.slice();
    if ((!text && attachments.length === 0) || state.chatStreaming) return;
    if (!state.server.running) {
      toast(state.server.starting ? t('chat.serverStarting') : t('chat.startServerFirst'), 'error');
      return;
    }
    const model = $('chatModelSelect').value;
    if (!chatChoices().some(m=>m.name===model)) {
      toast(t('chat.noModelSelected'), 'error');
      return;
    }

    let options;
    try { options=generationOptions(); } catch { toast(t('test.invalid'),'error');return; }
    const meta = state.models.find(m=>m.name===model);
    const caps = meta ? modelCaps(meta) : [];
    if (attachments.some(a=>a.kind==='video' && !caps.includes('video')) ||
        attachments.reduce((n,a)=>n+(a.dataUrl?.length || a.base64?.length || 0),0)>36*1024*1024) {
      toast(t('test.unsupported'),'error');return;
    }
    $('chatInput').value = '';
    state.chatAttachments = [];
    renderChatAttachments();

    state.chatHistory.push({ role: 'user', content: text, attachments });
    const assistantMsg = { role: 'assistant', content: '', reasoning: '', streaming: true, error: false, meta: '' };
    state.chatHistory.push(assistantMsg);
    state.chatStreaming = true;
    $('chatSendBtn').classList.add('hidden');
    $('chatStopBtn').classList.remove('hidden');
    renderChatMessages();

    const apiMessages = [];
    const sys = $('chatSysPromptInput').value.trim();
    if (sys) apiMessages.push({ role: 'system', content: sys });
    for (const m of state.chatHistory.slice(caps.includes('single-turn') ? -2 : 0, -1)) {
      if (m.error) continue;
      if (m.role === 'assistant') {
        const clean = extractThinkTags(m.content, m.reasoning).visible.trim();
        if (!clean) continue;
        apiMessages.push({ role: 'assistant', content: clean });
      } else if (Array.isArray(m.attachments) && m.attachments.length > 0) {
        const parts = [];
        for (const att of m.attachments) {
          if (att.kind === 'video' && !caps.includes('video')) continue;
          parts.push(mediaPart(att));
        }
        if (m.content) parts.push({ type: 'text', text: m.content });
        apiMessages.push({ role: 'user', content: parts });
      } else if (m.content) {
        apiMessages.push({ role: m.role, content: m.content });
      }
    }

    const tempVal = parseFloat($('chatTemp').value);
    const maxTokVal = parseInt($('chatMaxTokens').value, 10);

    try {
      const res = await rpc('chat_send', {
        model, options,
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
        if (data.running && !state.server.running) {
          state.selectLiveChat=true;
          for (const id of ['asrModelSelect','ttsModelSelect','embedModelSelect','rerankModelSelect','decModelSelect']) $(id).value='';
        }
        state.server = data;
        populateModelSelects();
        renderServerChrome();
        break;

      case 'server_saved':
        if (state.settings) state.settings.server = data;
        break;
      case 'server_restored':
        loadServerForm(data);
        toast(t('test.changed'),'info');
        break;
      case 'operation_error':
        toast(data.message, 'error');
        break;
      case 'server_exited':
        if (data?.unexpected) {
          toast(t('server.unexpectedExit', { error: data.error || `code ${data.exitCode}` }), 'error');
        }
        break;

      case 'telemetry':
        const previous = JSON.stringify([state.server.ps?.slots, state.server.ps?.current]);
        state.server.ps = data.ps;
        if (previous !== JSON.stringify([data.ps?.slots,data.ps?.current])) {
          populateModelSelects();
          renderServerChrome();
        }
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
        if (data.ok) state.updates.delete(data.tag);
        state.pull.active = false;
        renderPullBanner();
        renderModels();
        if (data.ok) toast(t('models.pullDoneOk', { tag: data.tag }), 'success');
        else if (data.error) toast(t('models.pullDoneFailReason', { tag: data.tag, error: data.error }), 'error');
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
            last.usage = data.usage;
            last.calls = data.calls;
            const rate = data.usage?.decoding_speed_tps;
            if (data.actualModel) parts.push(data.actualModel);
            if (rate > 0) parts.push(rate.toFixed(1)+' tok/s');
            else if (data.tps > 0) parts.push('≈'+data.tps.toFixed(1)+(data.usage?' tok/s':' chunks/s'));
            if (data.usage?.prompt_tokens_details?.cached_tokens != null)
              parts.push('KV '+data.usage.prompt_tokens_details.cached_tokens+'/'+data.usage.prompt_tokens);
            if (data.ttftMs > 0) parts.push(`TTFT ${Math.round(data.ttftMs)} ms`);
            if (data.tokens > 0) parts.push(data.tokens+(data.usage?' tok':' chunks'));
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

      case 'asr_delta': {
        if (data.streamId !== state.asrStreamId) return;
        if (data.delta) {
          state.asrText += data.delta;
          $('asrOutputText').textContent = state.asrText;
        }
        break;
      }

      case 'asr_done': {
        if (data.streamId !== state.asrStreamId) return;
        state.asrRunning = false;
        state.asrStreamId = 0;
        $('asrRunBtn').disabled = false;
        $('asrRunBtn').textContent = t('pg.asrRun');
        $('asrStopBtn').classList.add('hidden');
        if (!data.ok && data.error) {
          $('asrOutputText').textContent = (state.asrText ? state.asrText + '\n\n' : '') + `⚠️ ${data.error}`;
          toast(data.error, 'error');
        } else {
          if (data.text) state.asrText = data.text;
          $('asrOutputText').textContent = state.asrText || '(empty)';
          const metrics = [];
          if (data.totalMs > 0) metrics.push(`${Math.round(data.totalMs)} ms`);
          if (data.ttftMs > 0) metrics.push(`TTFT ${Math.round(data.ttftMs)} ms`);
          if (data.duration > 0) {
            metrics.push(`${Number(data.duration).toFixed(2)} s audio`);
            if (data.totalMs > 0) metrics.push(`${(Number(data.duration) / (data.totalMs / 1000)).toFixed(1)}× realtime`);
          }
          if (data.language) metrics.push(`lang: ${data.language}`);
          if (data.model) metrics.push(data.model);
          if (data.cancelled) metrics.push(t('chat.stopped'));
          if (Array.isArray(data.segments) && data.segments.length > 0) {
            $('asrSegmentsList').innerHTML = data.segments.map((seg) => `
              <div class="segment-row">
                <span class="segment-ts mono">[${fmtSecTs(seg.start)} → ${fmtSecTs(seg.end)}]</span>
                <span>${escapeHtml((seg.text || '').trim())}</span>
              </div>
            `).join('');
            $('asrSegmentsDetails').classList.remove('hidden');
          }
          if (metrics.length > 0) {
            $('asrMetrics').innerHTML = metrics.map((m) => `<span class="pill pill-accent mono">${escapeHtml(m)}</span>`).join('');
            $('asrMetrics').classList.remove('hidden');
          }
        }
        break;
      }

      case 'tts_progress': {
        if (data.streamId !== state.ttsStreamId) return;
        $('ttsStatusBox').textContent = t('pg.ttsProgressFmt', {
          sec: (Number(data.durationSec) || 0).toFixed(1),
          frames: data.frames || 0,
        });
        break;
      }

      case 'tts_done': {
        if (data.streamId !== state.ttsStreamId) return;
        state.ttsRunning = false;
        state.ttsStreamId = 0;
        $('ttsRunBtn').disabled = false;
        $('ttsRunBtn').textContent = t('pg.ttsRun');
        $('ttsStopBtn').classList.add('hidden');
        if (!data.ok && !data.audioBase64) {
          const msg = data.error || 'TTS synthesis failed.';
          $('ttsStatusBox').textContent = `⚠️ ${msg}`;
          if (!data.cancelled) toast(msg, 'error');
        } else {
          renderTtsAudioOutput(data);
        }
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
    setupPlayground();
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

    document.querySelectorAll('[data-engine]').forEach(el => el.addEventListener('change', updateServeCmdPreview));
    document.querySelectorAll('[data-directory]').forEach(btn => btn.onclick = async () => {
      const input = $('opt-' + btn.dataset.directory);
      try {
        const result = await rpc('pick_folder', {initialDir:input.value});
        if (result.path) input.value = result.path;
        updateServeCmdPreview();
      } catch(e) { toast(e.message,'error'); }
    });
    $('scanUpdates').onclick = async () => {
      $('scanUpdates').disabled = true;
      try {
        const result = await rpc('check_updates');
        state.updates = new Map(result.models.map(m=>[m.name,m.update]));
        const changed = result.models.filter(m=>m.update?.status==='update_available');
        if (changed.length) {
          state.modelFilter = 'installed';
          state.modelCap = 'all';
          state.modelSearch = $('modelSearchInput').value = '';
          state.selectedTag = changed[0].name;
          toast(t('eng.available')+' · '+changed.length,'info');
        } else toast(t(result.models.some(m=>m.update?.status!=='up_to_date') ? 'eng.scanError' : 'eng.none'),'info');
        renderModels();
      } catch(e) { toast(e.message,'error'); }
      finally { $('scanUpdates').disabled = false; }
    };
    $('updateModel').onclick = async () => {
      const tag=state.selectedTag;
      if (state.updates.get(tag)?.status !== 'update_available') return;
      if (!await showConfirmModal(t('eng.upgrade'),tag+' · Hugging Face')) return;
      try {
        await rpc('start_pull',{tag,update:true,force:false,modelscope:false});
        renderModelInspector();
      } catch(e) { toast(e.message,'error'); }
    };

    // Model inspector actions
    $('inspDownloadBtn').onclick = async () => {
      if (!state.selectedTag) return;
      try {
        await rpc('start_pull', {
          tag: state.selectedTag,
          force: $('inspForce').checked,
          modelscope: Boolean($('inspModelscope').checked && !$('inspModelscope').disabled),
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
          modelscope: Boolean($('inspModelscope').checked && !$('inspModelscope').disabled),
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
          modelscope: Boolean($('inspModelscope').checked && !$('inspModelscope').disabled),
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
      'srvAsrTag', 'srvTtsTag', 'srvEmbedTag', 'srvDecisionTag', 'srvPrefixSlots', 'srvPrefixMb', 'srvSocket', 'srvQueue',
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
        if (id === 'srvTtsTag') state.pendingServerSelects.ttsTag = null;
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

    // Playground mode switcher
    $('pgModeTabs').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.onclick = () => switchPgMode(btn.dataset.pgMode);
    });

    // Chat multimodal attachments & clipboard image paste
    $('chatAttachImageBtn').onclick = async () => {
      try {
        const res = await rpc('pick_file', { title: t('chat.attachImage'), kind: 'image', includeBase64: true });
        if (res.path && res.base64) {
          state.chatAttachments.push({
            kind: 'image',
            name: res.name,
            mime: res.mime || 'image/png',
            base64: res.base64,
            dataUrl: `data:${res.mime || 'image/png'};base64,${res.base64}`,
          });
          renderChatAttachments();
        }
      } catch (e) { toast(e.message, 'error'); }
    };
    $('chatAttachAudioBtn').onclick = async () => {
      try {
        const res = await rpc('pick_file', { title: t('chat.attachAudio'), kind: 'audio', includeBase64: true });
        if (res.path && res.base64) {
          const fmt = (res.ext || '.wav').replace(/^\./, '') || 'wav';
          state.chatAttachments.push({
            kind: 'audio',
            name: res.name,
            mime: res.mime || 'audio/wav',
            format: fmt,
            base64: res.base64,
          });
          renderChatAttachments();
        } else if (res.path && !res.base64) {
          toast('Audio file exceeds 25 MB chat attachment limit. Use the Speech (ASR) tab for large audio files.', 'error');
        }
      } catch (e) { toast(e.message, 'error'); }
    };
    $('chatRecAudioBtn').onclick = async () => {
      const btn = $('chatRecAudioBtn');
      const lbl = $('chatRecLabel');
      const started = await toggleMicRecording(
        'chat',
        (sec) => {
          btn.classList.add('recording');
          lbl.textContent = t('chat.recStopShort', { sec });
        },
        (rec) => {
          btn.classList.remove('recording');
          lbl.textContent = t('chat.recShort');
          state.chatAttachments.push({
            kind: 'audio',
            name: rec.name,
            mime: 'audio/wav',
            format: 'wav',
            base64: rec.base64,
          });
          renderChatAttachments();
        }
      );
      if (!started) {
        btn.classList.remove('recording');
        lbl.textContent = t('chat.recShort');
      }
    };
    $('chatInput').addEventListener('paste', (ev) => {
      const items = ev.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || '');
            const comma = dataUrl.indexOf(',');
            state.chatAttachments.push({
              kind: 'image',
              name: file.name || `paste_${Date.now()}.png`,
              mime: item.type,
              base64: comma >= 0 ? dataUrl.slice(comma + 1) : '',
              dataUrl,
            });
            renderChatAttachments();
          };
          reader.readAsDataURL(file);
        }
      }
    });

    // ASR Playground controls
    $('asrModelSelect').onchange = () => renderPlaygroundBanners();
    $('asrQuickStartBtn').onclick = async () => {
      const tag = $('asrModelSelect').value;
      const base = readServerForm();
      const cfg = { ...base, asrTag: tag };
      loadServerForm(cfg);
      await startServeWithLock(cfg);
    };
    $('asrPickFileBtn').onclick = async () => {
      try {
        const res = await rpc('pick_file', { title: t('pg.asrPickFile'), kind: 'audio', includeBase64: true });
        if (res.path) {
          state.asrAudio = {
            filePath: res.path,
            audioBase64: '',
            name: res.name,
            size: res.size,
            mime: res.mime,
            previewUrl: (res.base64 && res.size <= 12 * 1024 * 1024) ? `data:${res.mime || 'audio/wav'};base64,${res.base64}` : '',
          };
          renderAsrAudioInfo();
        }
      } catch (e) { toast(e.message, 'error'); }
    };
    $('asrRecordBtn').onclick = async () => {
      const btn = $('asrRecordBtn');
      const started = await toggleMicRecording(
        'asr',
        (sec) => {
          btn.classList.add('btn-danger');
          btn.classList.remove('btn-secondary');
          btn.textContent = t('pg.asrRecordStop', { sec });
        },
        (rec) => {
          btn.classList.remove('btn-danger');
          btn.classList.add('btn-secondary');
          btn.textContent = t('pg.asrRecordStart');
          state.asrAudio = {
            filePath: '',
            audioBase64: rec.base64,
            name: rec.name,
            size: rec.size,
            mime: 'audio/wav',
            previewUrl: `data:audio/wav;base64,${rec.base64}`,
          };
          renderAsrAudioInfo();
        }
      );
      if (!started) {
        btn.classList.remove('btn-danger');
        btn.classList.add('btn-secondary');
        btn.textContent = t('pg.asrRecordStart');
      }
    };
    $('asrClearAudioBtn').onclick = () => {
      state.asrAudio = null;
      renderAsrAudioInfo();
    };
    $('asrRunBtn').onclick = () => runAsrTest();
    $('asrStopBtn').onclick = () => rpc('asr_stop');
    $('asrCopyBtn').onclick = () => copyText(state.asrText || $('asrOutputText').textContent);

    // TTS Playground controls
    $('ttsModelSelect').onchange = () => {
      updateTtsModeUi();
      renderPlaygroundBanners();
    };
    $('ttsSampleBtn').onclick = () => fillTtsSample();
    $('ttsRunBtn').onclick = () => runTtsTest();
    $('ttsStopBtn').onclick = () => rpc('tts_stop');
    $('ttsQuickStartBtn').onclick = async () => {
      const tag = $('ttsModelSelect').value;
      const base = readServerForm();
      const mainObj = state.models.find((m) => m.name === base.modelTag);
      const cfg = (mainObj && isTtsModel(mainObj))
        ? { ...base, useLocalDir: false, modelTag: tag, ttsTag: '' }
        : { ...base, ttsTag: tag };
      loadServerForm(cfg);
      await startServeWithLock(cfg);
    };
    $('ttsPickRefBtn').onclick = async () => {
      try {
        const res = await rpc('pick_file', { title: t('pg.ttsPickRef'), kind: 'audio', includeBase64: true });
        if (res.path) {
          state.ttsRefAudio = {
            filePath: res.path,
            audioBase64: '',
            name: res.name,
            size: res.size,
            mime: res.mime,
            previewUrl: (res.base64 && res.size <= 12 * 1024 * 1024) ? `data:${res.mime || 'audio/wav'};base64,${res.base64}` : '',
          };
          renderTtsRefInfo();
        }
      } catch (e) { toast(e.message, 'error'); }
    };
    $('ttsRecordRefBtn').onclick = async () => {
      const btn = $('ttsRecordRefBtn');
      const started = await toggleMicRecording(
        'tts_ref',
        (sec) => {
          btn.classList.add('btn-danger');
          btn.classList.remove('btn-secondary');
          btn.textContent = t('pg.asrRecordStop', { sec });
        },
        (rec) => {
          btn.classList.remove('btn-danger');
          btn.classList.add('btn-secondary');
          btn.textContent = t('pg.asrRecordStart');
          state.ttsRefAudio = {
            filePath: '',
            audioBase64: rec.base64,
            name: rec.name,
            size: rec.size,
            mime: 'audio/wav',
            previewUrl: `data:audio/wav;base64,${rec.base64}`,
          };
          renderTtsRefInfo();
        }
      );
      if (!started) {
        btn.classList.remove('btn-danger');
        btn.classList.add('btn-secondary');
        btn.textContent = t('pg.asrRecordStart');
      }
    };
    $('ttsClearRefBtn').onclick = () => {
      state.ttsRefAudio = null;
      renderTtsRefInfo();
    };
    $('ttsSaveWavBtn').onclick = async () => {
      if (!state.ttsLastAudioBase64) return;
      try {
        const voice = isTtsBaseModel($('ttsModelSelect').value) ? 'clone' : ($('ttsVoiceSelect').value || 'speech');
        const res = await rpc('save_wav', {
          title: t('pg.ttsSaveWav'),
          defaultName: `qwen3_tts_${voice}.wav`,
          audioBase64: state.ttsLastAudioBase64,
        });
        if (res.saved) toast(t('pg.ttsSaved', { path: res.path }), 'success');
      } catch (e) { toast(e.message, 'error'); }
    };

    // Embeddings Playground controls
    $('embedModelSelect').onchange = () => renderPlaygroundBanners();
    $('embedSampleBtn').onclick = () => fillEmbedSample();
    $('embedRunBtn').onclick = () => runEmbedTest();
    $('embedCopyJsonBtn').onclick = () => state.embedLastJson && copyText(JSON.stringify(state.embedLastJson, null, 2));
    $('embedQuickStartBtn').onclick = async () => {
      const tag = $('embedModelSelect').value;
      const base = readServerForm();
      const mainObj = state.models.find((m) => m.name === base.modelTag);
      const cfg = (mainObj && isEmbedModel(mainObj))
        ? { ...base, useLocalDir: false, modelTag: tag, embedTag: '' }
        : { ...base, embedTag: tag };
      loadServerForm(cfg);
      await startServeWithLock(cfg);
    };

    // Rerank Playground controls
    $('rerankModelSelect').onchange = () => renderPlaygroundBanners();
    $('rerankSampleBtn').onclick = () => fillRerankSample();
    $('rerankRunBtn').onclick = () => runRerankTest();
    $('rerankQuickStartBtn').onclick = async () => {
      const tag = $('rerankModelSelect').value;
      const model = state.models.find((m) => m.name === tag);
      const adjusted = clampRerankCtx({ ...readServerForm(), useLocalDir: false, modelTag: tag }, model);
      loadServerForm(adjusted.cfg);
      const ok = await startServeWithLock(adjusted.cfg);
      if (ok && adjusted.notice) toast(adjusted.notice, 'info');
    };

    // Decision Playground controls
    $('decModelSelect').onchange = () => renderPlaygroundBanners();
    $('decTypeSelect').onchange = () => fillDecisionSample();
    $('decSampleBtn').onclick = () => fillDecisionSample();
    $('decRunBtn').onclick = () => runDecisionTest();
    $('decCopyJsonBtn').onclick = () => state.decLastJson && copyText(JSON.stringify(state.decLastJson, null, 2));
    $('decAttachImgBtn').onclick = async () => {
      try {
        const res = await rpc('pick_file', { title: t('pg.decAttachImg'), kind: 'image', includeBase64: true });
        if (res.path && res.base64) {
          state.decImages.push({
            name: res.name,
            mime: res.mime || 'image/png',
            dataUrl: `data:${res.mime || 'image/png'};base64,${res.base64}`,
          });
          renderDecisionImages();
        }
      } catch (e) { toast(e.message, 'error'); }
    };
    $('decQuickStartBtn').onclick = async () => {
      const tag = $('decModelSelect').value;
      const base = readServerForm();
      const cfg = { ...base, decisionTag: tag };
      loadServerForm(cfg);
      await startServeWithLock(cfg);
    };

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
      const tag = $('chatModelSelect').value;
      const modelObj = state.models.find((m) => m.name === tag);
      const base = readServerForm();
      const wasRunning = Boolean(state.server?.running);
      const rawCfg = wasRunning
        ? { ...base, preemption: false }
        : { ...base, useLocalDir: false, modelTag: tag };
      const adjusted = sanitizeServerForModel(rawCfg, modelObj);
      loadServerForm(adjusted.cfg);
      const ok = await startServeWithLock(adjusted.cfg);
      if (ok && adjusted.notice && !wasRunning) toast(adjusted.notice, 'info');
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
      if (!$('inspModelscope').disabled) $('inspModelscope').checked = v;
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
      state.appVersion = data.appVersion || '';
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
