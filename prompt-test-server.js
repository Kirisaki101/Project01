/**
 * ============================================================
 * Smarthelper Prompt A/B 测试服务器
 * ============================================================
 * 用途：
 *   - 读取 config.js 中的 Kimi API 配置
 *   - 提供静态文件服务（prompt-test.html）
 *   - 代理调用 Kimi API，避免浏览器 CORS 限制
 *   - 批量对比新旧 Prompt 的翻译结果
 *
 * 使用方法：
 *   1. 确保已安装 Node.js
 *   2. 在终端运行：node prompt-test-server.js
 *   3. 浏览器访问：http://localhost:3456/prompt-test.html
 * ============================================================
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DEFAULT_PORT = 3456;
const MAX_PORT_RETRY = 10;
const CONFIG_PATH = path.join(__dirname, 'config.js');

/**
 * 读取 config.js 并返回配置对象
 * @returns {Object} Kimi 配置
 */
function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error('找不到 config.js，请确保该文件位于项目根目录');
  }

  const code = fs.readFileSync(CONFIG_PATH, 'utf8');
  const sandbox = {
    globalThis: {},
    self: {},
    window: {},
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  if (typeof sandbox.getKimiConfig === 'function') {
    return sandbox.getKimiConfig();
  }
  if (sandbox.globalThis.__KIMI_CONFIG__) {
    return sandbox.globalThis.__KIMI_CONFIG__;
  }
  if (sandbox.self.__KIMI_CONFIG__) {
    return sandbox.self.__KIMI_CONFIG__;
  }
  if (sandbox.window.__KIMI_CONFIG__) {
    return sandbox.window.__KIMI_CONFIG__;
  }
  throw new Error('无法从 config.js 中解析配置');
}

/**
 * 调用 Kimi API
 * @param {Object} config - 配置对象
 * @param {string} prompt - 完整 prompt
 * @returns {Promise<{success: boolean, result?: string, error?: string}>}
 */
async function callKimiApi(config, prompt) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeout || 30000);

  try {
    const response = await fetch(config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model || 'moonshot-v1-8k',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        stream: false,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return { success: false, error: `API 请求失败 (${response.status}): ${errText}` };
    }

    const data = await response.json();
    const result = data?.choices?.[0]?.message?.content;
    if (!result) {
      return { success: false, error: 'API 返回数据格式异常' };
    }
    return { success: true, result: result.trim() };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      return { success: false, error: '请求超时' };
    }
    return { success: false, error: `网络请求失败: ${err.message}` };
  }
}

/**
 * 构建测试用 prompt
 * @param {string} template - prompt 模板
 * @param {string} text - 待翻译文本
 * @param {string} targetLang - 目标语言
 * @returns {string}
 */
function buildTestPrompt(template, text, targetLang) {
  return template
    .replace(/\$\{text\}/g, text)
    .replace(/\$\{targetLang\}/g, targetLang || '中文');
}

/**
 * 批量对比测试
 * @param {Object} body - 请求体
 * @returns {Promise<Array>}
 */
async function runComparison(body) {
  const { samples, oldPrompt, newPrompt, targetLang } = body;
  const config = loadConfig();

  if (!config.apiKey || config.apiKey.indexOf('xxxx') !== -1) {
    throw new Error('请先在 config.js 中配置有效的 Kimi API Key');
  }

  const results = [];
  for (let i = 0; i < samples.length; i++) {
    const text = samples[i].trim();
    if (!text) continue;

    const oldResult = await callKimiApi(config, buildTestPrompt(oldPrompt, text, targetLang));
    // 短暂延迟，避免触发速率限制
    await new Promise((resolve) => setTimeout(resolve, 300));
    const newResult = await callKimiApi(config, buildTestPrompt(newPrompt, text, targetLang));

    results.push({
      id: i + 1,
      source: text,
      old: oldResult,
      new: newResult,
    });
  }

  return results;
}

/**
 * 获取文件 MIME 类型
 * @param {string} filePath
 * @returns {string}
 */
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
  };
  return map[ext] || 'application/octet-stream';
}

/**
 * 处理静态文件请求
 * @param {string} urlPath
 * @param {http.ServerResponse} res
 */
function serveStatic(urlPath, res) {
  const safePath = path.normalize(urlPath).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(__dirname, safePath === '/' ? '/prompt-test.html' : safePath);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('文件未找到');
      return;
    }
    res.writeHead(200, { 'Content-Type': getMimeType(filePath) });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  // API 接口
  if (url.pathname === '/api/test' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body);
        const results = await runComparison(parsed);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: true, results }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // 静态文件
  serveStatic(url.pathname, res);
});

/**
 * 启动服务器，若默认端口被占用则自动递增尝试
 * @param {number} port - 起始端口
 * @param {number} retries - 剩余重试次数
 */
function startServer(port, retries) {
  server.listen(port, () => {
    console.log(`[Smarthelper Prompt Test] 服务器已启动`);
    console.log(`- 测试页面: http://localhost:${port}/prompt-test.html`);
    console.log(`- 按 Ctrl+C 停止服务器`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      if (retries > 0) {
        console.warn(`[Smarthelper Prompt Test] 端口 ${port} 已被占用，尝试端口 ${port + 1}…`);
        startServer(port + 1, retries - 1);
      } else {
        console.error(`[Smarthelper Prompt Test] 无法找到可用端口（已尝试 ${DEFAULT_PORT} ~ ${DEFAULT_PORT + MAX_PORT_RETRY - 1}），请关闭占用端口的程序后重试。`);
        process.exit(1);
      }
    } else {
      console.error('[Smarthelper Prompt Test] 服务器启动失败:', err.message);
      process.exit(1);
    }
  });
}

startServer(DEFAULT_PORT, MAX_PORT_RETRY);
