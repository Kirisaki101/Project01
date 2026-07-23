/**
 * ============================================================
 * Smarthelper 智能文本助手 - 后台服务工作者（Service Worker）
 * ============================================================
 * 职责：
 *   1. 管理 API Key 与网络请求（避免在 content script 中暴露 Key）
 *   2. 处理来自 content script 的消息：getState / process / chat
 *   3. 管理插件激活状态与工具开关（chrome.storage）
 *   4. 创建右键菜单与图标点击切换
 * ============================================================
 */

// 导入配置文件（Service Worker 中使用 importScripts）
try {
  importScripts('config.js');
} catch (e) {
  console.error('[Smarthelper] 加载 config.js 失败:', e);
}

// ============================================================
// 工具元数据（与 content.js 保持一致）
// ============================================================
const TOOL_META = {
  translate: { label: '翻译' },
  explain:   { label: '解释' },
  summarize: { label: '总结' },
  polish:    { label: '润色' },
  rewrite:   { label: '改写' },
  ask:       { label: '提问' }
};

// 默认启用的工具
const DEFAULT_TOOLS = {
  translate: true,
  explain: true,
  summarize: true,
  polish: true,
  rewrite: true,
  ask: true
};

// ============================================================
// 初始化
// ============================================================

/**
 * 插件安装/启动时初始化
 */
chrome.runtime.onInstalled.addListener(() => {
  // 写入默认状态（key 与 content.js 保持一致）
  chrome.storage.local.get(['smarthelperActive', 'smarthelperTools'], (result) => {
    if (result.smarthelperActive === undefined) {
      chrome.storage.local.set({ smarthelperActive: true });
    }
    if (!result.smarthelperTools) {
      chrome.storage.local.set({ smarthelperTools: DEFAULT_TOOLS });
    }
  });

  // 创建右键菜单
  chrome.contextMenus.create({
    id: 'smarthelper-toggle',
    title: '切换 Smarthelper 启用状态',
    contexts: ['action']
  });
});

// ============================================================
// 图标点击：切换启用状态
// ============================================================
chrome.action.onClicked.addListener((tab) => {
  chrome.storage.local.get(['smarthelperActive'], (result) => {
    const newActive = result.smarthelperActive !== true; // 默认 true，点击后切换
    chrome.storage.local.set({ smarthelperActive: newActive });
    // 更新图标（启用=彩色，禁用=灰色）
    chrome.action.setIcon({
      tabId: tab.id,
      path: newActive
        ? { '16': 'icon16.png', '48': 'icon48.png', '128': 'icon128.png' }
        : { '16': 'icon16_gray.png', '48': 'icon48_gray.png', '128': 'icon128_gray.png' }
    }).catch(() => {
      // 灰色图标可能不存在，忽略错误
    });
    // 通知所有标签页
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((t) => {
        chrome.tabs.sendMessage(t.id, { action: 'stateChanged', active: newActive }).catch(() => {});
      });
    });
  });
});

// ============================================================
// 右键菜单：切换启用状态
// ============================================================
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'smarthelper-toggle') {
    chrome.storage.local.get(['smarthelperActive'], (result) => {
      const newActive = result.smarthelperActive !== true;
      chrome.storage.local.set({ smarthelperActive: newActive });
      chrome.tabs.sendMessage(tab.id, { action: 'stateChanged', active: newActive }).catch(() => {});
    });
  }
});

// ============================================================
// 消息监听
// ============================================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const action = message && message.action;

  if (action === 'getState') {
    handleGetState().then(sendResponse);
    return true; // 异步响应
  }

  if (action === 'process') {
    handleProcess(message).then(sendResponse).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }

  if (action === 'chat') {
    handleChat(message).then(sendResponse).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }

  // 未识别的动作
  sendResponse({ success: false, error: '未知的 action: ' + action });
  return false;
});

// ============================================================
// 处理函数
// ============================================================

/**
 * 获取插件状态
 * @returns {Promise<{success: boolean, active: boolean, tools: Object}>}
 */
async function handleGetState() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['smarthelperActive', 'smarthelperTools'], (result) => {
      resolve({
        success: true,
        active: result.smarthelperActive !== false, // 默认 true
        tools: result.smarthelperTools || DEFAULT_TOOLS
      });
    });
  });
}

/**
 * 处理文本（翻译/解释/总结/润色/改写/提问）
 * @param {Object} message - { tool, text, targetLang }
 * @returns {Promise<{success: boolean, result?: string, error?: string}>}
 */
async function handleProcess(message) {
  const { tool, text, targetLang } = message;

  if (!text || !text.trim()) {
    return { success: false, error: '未选中有效文本' };
  }

  // 获取配置
  const config = getKimiConfigSafe();
  if (!config.apiKey || config.apiKey.indexOf('xxxx') !== -1) {
    return { success: false, error: '请先在 config.js 中配置 Kimi API Key' };
  }

  // 构建 prompt
  const prompt = buildPrompt(tool, text, targetLang);

  // 调用 Kimi API
  const result = await callKimiApi(config, [{ role: 'user', content: prompt }]);

  // 翻译功能：自动校验翻译质量
  if (tool === 'translate' && result.success && config.enableTranslationCheck) {
    const checkLevel = config.translationCheckLevel || 'basic';

    // 1. 基础校验（不消耗 API 额度）
    const basicCheck = validateTranslation(text, result.result, targetLang);
    result.checkWarnings = basicCheck.warnings;

    // 2. 基础校验有警告时，根据级别决定是否进行 AI 深度校验
    if (!basicCheck.passed && checkLevel === 'ai') {
      const aiCheck = await aiValidateTranslation(text, result.result, targetLang, config);
      result.aiValidation = aiCheck;

      // 3. AI 校验判定不准确时，自动重译一次
      if (aiCheck.quality === '不准确' && config.translationRetryOnFail) {
        const retryPrompt = buildPrompt(tool, text, targetLang) +
          '\n\n注意：上一次翻译可能存在问题，请确保翻译准确完整，不要遗漏内容。';
        const retryResult = await callKimiApi(config, [{ role: 'user', content: retryPrompt }]);
        if (retryResult.success) {
          result.result = retryResult.result;
          result.retried = true;  // 标记已重译
          // 重译后重新进行基础校验
          const recheck = validateTranslation(text, result.result, targetLang);
          result.checkWarnings = recheck.warnings;
        }
      }
    }
  }

  return result;
}

/**
 * 处理聊天（继续追问）
 * @param {Object} message - { messages, contextText, contextResult }
 * @returns {Promise<{success: boolean, result?: string, error?: string}>}
 */
async function handleChat(message) {
  const { messages, contextText, contextResult } = message;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return { success: false, error: '消息列表为空' };
  }

  const config = getKimiConfigSafe();
  if (!config.apiKey || config.apiKey.indexOf('xxxx') !== -1) {
    return { success: false, error: '请先在 config.js 中配置 Kimi API Key' };
  }

  // 构建系统消息（包含上下文）
  const systemContent = buildChatSystemPrompt(contextText, contextResult);
  const fullMessages = [
    { role: 'system', content: systemContent },
    ...messages
  ];

  return await callKimiApi(config, fullMessages);
}

// ============================================================
// Prompt 构建
// ============================================================

/**
 * 根据工具类型构建提示词
 * @param {string} tool - 工具类型
 * @param {string} text - 选中文本
 * @param {string} targetLang - 目标语言
 * @returns {string}
 */
function buildPrompt(tool, text, targetLang) {
  switch (tool) {
    case 'translate':
      return `你是一位专业翻译专家，精通多种语言。

请将以下文本翻译成${targetLang || '中文'}。

翻译要求：
1. 准确传达原文含义，不遗漏、不增译
2. 符合目标语言的表达习惯，自然流畅
3. 专业术语使用行业标准译法
4. 保持原文的语气和风格
5. 只输出翻译结果，不要添加任何解释、注释或原文对照

待翻译文本：
${text}`;

    case 'explain':
      return `你是一位知识渊博的学者，擅长用通俗易懂的方式解释各种概念。

请解释以下内容。

解释要求：
1. 先给出简明扼要的核心定义（1-2句话）
2. 再补充必要的背景知识或上下文
3. 如有专业术语，用通俗语言说明
4. 适当举例帮助理解（如适用）
5. 使用中文回复，条理清晰，分段说明

待解释内容：
${text}`;

    case 'summarize':
      return `你是一位信息提炼专家，擅长从大量文本中提取关键信息。

请对以下内容进行总结。

总结要求：
1. 提取核心观点和关键信息，忽略细节和例证
2. 用 3-5 句话概括，每句一个要点
3. 保持客观中立，不添加个人观点
4. 按重要程度排序，最重要的放在前面
5. 使用中文回复，语言精炼

待总结内容：
${text}`;

    case 'polish':
      return `你是一位资深文字编辑，擅长优化中文表达。

请润色以下文本。

润色要求：
1. 修正语法错误、用词不当、逻辑不通之处
2. 提升表达的准确性、流畅性和专业性
3. 保持原文的核心意思和语气风格不变
4. 不大幅改变原文结构和篇幅
5. 只输出润色后的结果，不要标注修改痕迹或添加说明

待润色文本：
${text}`;

    case 'rewrite':
      return `你是一位创意写手，擅长用多种方式表达同一含义。

请改写以下文本，提供 3 个不同版本。

改写要求：
1. 版本一：更加正式、书面化的表达
2. 版本二：更加简洁、直接的表达
3. 版本三：更加生动、形象的表达
4. 每个版本保持原文核心意思不变
5. 每个版本用"【版本X】"标注，单独成段

待改写文本：
${text}`;

    case 'ask':
      return `你是一位智能助手，能够准确理解问题并给出有帮助的回答。

请回答以下问题。

回答要求：
1. 先直接给出核心答案，再展开说明
2. 信息准确可靠，逻辑清晰
3. 如问题模糊，给出最可能的解读并回答
4. 适当补充相关知识或建议（如适用）
5. 使用中文回复，语言简洁明了

问题：
${text}`;

    default:
      return `请处理以下文本：\n\n${text}`;
  }
}

/**
 * 构建聊天的系统提示词
 * @param {string} contextText - 原文上下文
 * @param {string} contextResult - AI 结果上下文
 * @returns {string}
 */
function buildChatSystemPrompt(contextText, contextResult) {
  let prompt = `你是一位智能文本助手，正在与用户就某段选中的文本进行对话。

你的职责：
1. 基于选中的文本和之前的对话上下文，回答用户的追问
2. 回答要准确、简洁、有帮助
3. 如果用户的问题与选中文本无关，可以适当拓展但仍要回到主题
4. 使用中文回复，语言自然流畅`;

  if (contextText) {
    prompt += `\n\n【用户选中的原文】\n${contextText}`;
  }
  if (contextResult) {
    prompt += `\n\n【你之前的回复】\n${contextResult}`;
  }
  prompt += '\n\n请基于以上上下文，回答用户的追问。如果追问不明确，可以请求用户澄清。';
  return prompt;
}

// ============================================================
// Kimi API 调用
// ============================================================

/**
 * 安全获取配置（兼容 globalThis 兜底）
 * @returns {Object}
 */
function getKimiConfigSafe() {
  try {
    if (typeof getKimiConfig === 'function') {
      return getKimiConfig();
    }
  } catch (e) {
    // 忽略
  }
  if (typeof globalThis !== 'undefined' && globalThis.__KIMI_CONFIG__) {
    return globalThis.__KIMI_CONFIG__;
  }
  if (typeof self !== 'undefined' && self.__KIMI_CONFIG__) {
    return self.__KIMI_CONFIG__;
  }
  return { apiUrl: '', apiKey: '', model: 'moonshot-v1-8k', timeout: 30000 };
}

/**
 * 调用 Kimi API
 * @param {Object} config - 配置对象
 * @param {Array} messages - 消息数组
 * @returns {Promise<{success: boolean, result?: string, error?: string}>}
 */
async function callKimiApi(config, messages) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeout || 30000);

  try {
    const response = await fetch(config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.model || 'moonshot-v1-8k',
        messages: messages,
        temperature: 0.3,
        stream: false
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return { success: false, error: `API 请求失败 (${response.status}): ${errText}` };
    }

    const data = await response.json();
    const result = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;

    if (!result) {
      return { success: false, error: 'API 返回数据格式异常' };
    }

    return { success: true, result: result.trim() };

  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      return { success: false, error: '请求超时，请稍后重试' };
    }
    return { success: false, error: '网络请求失败: ' + err.message };
  }
}

// ============================================================
// 翻译质量校验
// ============================================================

/**
 * 翻译质量基础校验（不调用 API，快速检查）
 * 校验项：空内容、长度比例、目标语言字符、译文与原文重复
 * @param {string} sourceText - 原文
 * @param {string} translatedText - 译文
 * @param {string} targetLang - 目标语言
 * @returns {{passed: boolean, warnings: string[]}}
 */
function validateTranslation(sourceText, translatedText, targetLang) {
  const warnings = [];

  // 1. 空内容检查
  if (!translatedText || translatedText.trim().length === 0) {
    return { passed: false, warnings: ['译文为空'] };
  }

  const sourceTrimmed = sourceText.trim();
  const transTrimmed = translatedText.trim();
  const sourceLen = sourceTrimmed.length;
  const transLen = transTrimmed.length;

  // 2. 长度比例检查
  // 译文长度不应小于原文的 1/5（中英翻译字符数差异较大）
  if (transLen < sourceLen * 0.2) {
    warnings.push('译文长度异常偏短，可能存在截断');
  }
  // 译文长度不应超过原文的 5 倍
  if (transLen > sourceLen * 5) {
    warnings.push('译文长度异常偏长，可能包含多余内容');
  }

  // 3. 目标语言字符检查
  const isTargetChinese = targetLang === '中文' || targetLang === 'Chinese';
  const isTargetEnglish = targetLang === '英文' || targetLang === 'English';

  if (isTargetChinese) {
    // 中文译文应包含汉字
    if (!/[\u4e00-\u9fa5]/.test(transTrimmed)) {
      warnings.push('译文未检测到中文字符，可能未正确翻译');
    }
  } else if (isTargetEnglish) {
    // 英文译文应包含英文字母
    if (!/[a-zA-Z]/.test(transTrimmed)) {
      warnings.push('译文未检测到英文字母，可能未正确翻译');
    }
  }

  // 4. 译文与原文完全相同检查
  if (sourceTrimmed === transTrimmed) {
    const isSourceChinese = /[\u4e00-\u9fa5]/.test(sourceTrimmed);
    // 源语言和目标语言不同时，译文不应与原文完全相同
    if (isSourceChinese === isTargetChinese && isTargetChinese !== undefined) {
      // 同语言翻译（如中文润色），允许相同
    } else {
      warnings.push('译文与原文完全相同，可能未进行翻译');
    }
  }

  return {
    passed: warnings.length === 0,
    warnings: warnings
  };
}

/**
 * 翻译质量 AI 深度校验（调用 API）
 * 让 AI 评估译文是否准确传达了原文含义
 * @param {string} sourceText - 原文
 * @param {string} translatedText - 译文
 * @param {string} targetLang - 目标语言
 * @param {Object} config - API 配置
 * @returns {Promise<{quality: string, reason: string}>}
 */
async function aiValidateTranslation(sourceText, translatedText, targetLang, config) {
  const prompt = `请评估以下翻译的质量。

【原文】
${sourceText}

【译文】
${translatedText}

【目标语言】
${targetLang}

评估标准：
1. 译文是否准确传达了原文含义
2. 是否有遗漏或增译
3. 是否符合目标语言的表达习惯

请严格按以下格式回复（不要添加其他内容）：
质量：准确
原因：简要说明一句话`;

  const result = await callKimiApi(config, [{ role: 'user', content: prompt }]);

  if (!result.success) {
    return { quality: '未知', reason: '校验请求失败: ' + result.error };
  }

  // 解析 AI 回复
  const content = result.result;
  const qualityMatch = content.match(/质量[：:]\s*(准确|不准确)/);
  const reasonMatch = content.match(/原因[：:]\s*(.+)/);

  return {
    quality: qualityMatch ? qualityMatch[1] : '未知',
    reason: reasonMatch ? reasonMatch[1].trim() : '无法解析校验结果'
  };
}
