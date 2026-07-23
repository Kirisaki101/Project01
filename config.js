/**
 * ============================================================
 * Smarthelper 智能文本助手 - API 配置文件
 * ============================================================
 * 说明：
 *   - 本文件为独立的 API 配置文件，用户仅需在此填写 Kimi API 信息
 *   - 文件被三类上下文加载：
 *       1) background.js  通过 importScripts('config.js') 加载
 *       2) content.js     通过 manifest content_scripts.js 数组首位加载
 *       3) popup/options  通过 <script src="config.js"> 加载
 *   - 使用 const 顶层声明，在共享全局作用域中跨脚本可见
 *   - 包含敏感信息，请勿提交至公开仓库
 * ============================================================
 */

// Kimi API 地址（Moonshot 官方接口）
const KIMI_API_URL = "https://api.moonshot.cn/v1/chat/completions";

// Kimi API Key（请在此处填写您的 Key，格式：sk-xxxxxxxxxxxxxxxx）
const KIMI_API_KEY = "sk-HcpzrahEhRn0q24EGmQYO96HedQ6djb4AzSHHiRrlL333qqj";

// 使用的模型名称（moonshot-v1-8k 适合短文本，长文本可改为 moonshot-v1-32k / 64k）
const KIMI_MODEL = "moonshot-v1-8k";

// 默认目标翻译语言
const DEFAULT_TARGET_LANG = "中文";

// 请求超时时间（毫秒）
const REQUEST_TIMEOUT = 30000;

// 单次处理文本最大字符数（超出将截断）
const MAX_TEXT_LENGTH = 2000;

// ============================================================
// 翻译质量校验配置
// ------------------------------------------------------------
// ENABLE_TRANSLATION_CHECK：是否启用翻译自动校验
// TRANSLATION_CHECK_LEVEL：校验级别
//   - 'basic'：仅基础校验（长度、语言、重复，不消耗 API 额度）
//   - 'ai'    ：基础校验 + AI 深度校验（会额外消耗一次 API 调用）
// TRANSLATION_RETRY_ON_FAIL：AI 校验不通过时是否自动重译一次
// ============================================================
const ENABLE_TRANSLATION_CHECK = true;
const TRANSLATION_CHECK_LEVEL = 'basic';
const TRANSLATION_RETRY_ON_FAIL = true;

/**
 * 将配置汇总为对象，便于在其他脚本中引用
 * @returns {Object} 配置对象
 */
function getKimiConfig() {
  return {
    apiUrl: KIMI_API_URL,
    apiKey: KIMI_API_KEY,
    model: KIMI_MODEL,
    defaultTargetLang: DEFAULT_TARGET_LANG,
    timeout: REQUEST_TIMEOUT,
    maxTextLength: MAX_TEXT_LENGTH,
    enableTranslationCheck: ENABLE_TRANSLATION_CHECK,
    translationCheckLevel: TRANSLATION_CHECK_LEVEL,
    translationRetryOnFail: TRANSLATION_RETRY_ON_FAIL
  };
}

// ============================================================
// 全局对象备份（兼容性保险）
// ------------------------------------------------------------
// 在 content script 隔离世界中，多个 js 数组脚本共享同一词法作用域，
// const 声明可跨脚本访问；但为防止极端情况，额外挂载到 globalThis，
// 使 background(popup/options) 与 content 均可通过 globalThis.__KIMI_CONFIG__ 兜底读取。
// ============================================================
(function () {
  const cfg = {
    apiUrl: KIMI_API_URL,
    apiKey: KIMI_API_KEY,
    model: KIMI_MODEL,
    defaultTargetLang: DEFAULT_TARGET_LANG,
    timeout: REQUEST_TIMEOUT,
    maxTextLength: MAX_TEXT_LENGTH,
    enableTranslationCheck: ENABLE_TRANSLATION_CHECK,
    translationCheckLevel: TRANSLATION_CHECK_LEVEL,
    translationRetryOnFail: TRANSLATION_RETRY_ON_FAIL
  };
  try {
    if (typeof globalThis !== 'undefined') {
      globalThis.__KIMI_CONFIG__ = cfg;
    }
    if (typeof self !== 'undefined') {
      self.__KIMI_CONFIG__ = cfg;
    }
    if (typeof window !== 'undefined') {
      window.__KIMI_CONFIG__ = cfg;
    }
  } catch (e) {
    // 静默忽略（某些上下文可能限制全局赋值）
  }
})();
