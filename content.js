/**
 * ============================================================
 * Smarthelper 智能文本助手 - 内容脚本（核心）
 * ============================================================
 * 设计哲学：Selection First（划词优先）
 * 核心流程：选中文本 → 悬浮工具栏 → AI 处理 → 原地返回结果
 *
 * 模块结构：
 *   1. 状态管理（激活状态、当前选区、启用的工具）
 *   2. UI 工厂（工具栏、结果面板、聊天窗口的创建与销毁）
 *   3. 事件监听（划词检测、点击外部、滚动隐藏、状态变更）
 *   4. AI 通信（向 background 发送处理/对话请求）
 *   5. 拖动与边界检测（工具栏/结果面板/聊天窗口）
 * ============================================================
 */
(function () {
  'use strict';

  // 防止重复注入
  if (window.__smarthelperInjected) return;
  window.__smarthelperInjected = true;

  // ============================================================
  // 工具元数据定义
  // ============================================================
  const TOOL_META = {
    translate: { icon: '🔤', label: '翻译', contextLabel: (lang) => `自动检测 → ${lang || '中文'}` },
    explain:   { icon: '💡', label: '解释', contextLabel: () => '概念解释' },
    summarize: { icon: '📋', label: '总结', contextLabel: () => '内容摘要' },
    polish:    { icon: '✨', label: '润色', contextLabel: () => '文本优化' },
    rewrite:   { icon: '🔄', label: '改写', contextLabel: () => '多版本改写' },
    ask:       { icon: '❓', label: '提问', contextLabel: () => '智能问答' }
  };

  // 工具栏按钮显示顺序
  const TOOL_ORDER = ['translate', 'explain', 'summarize', 'polish', 'rewrite', 'ask'];

  // 默认启用的工具（与 background.js 的 DEFAULT_TOOLS 保持一致）
  const DEFAULT_TOOLS = {
    translate: true,
    explain: true,
    summarize: true,
    polish: true,
    rewrite: true,
    ask: true
  };

  // ============================================================
  // 状态变量（模块私有）
  // ============================================================
  let isActive = false;                  // 插件是否激活
  let enabledTools = {};                 // 已启用的工具开关
  let currentSelection = null;           // 当前选区 { text, rect }（最新选区，供工具栏与下一次工具点击使用）
  let panelSelection = null;             // 结果面板捕获的选区（点击工具时定格，供"重新生成""继续追问"使用）
  let currentTool = null;                // 当前正在使用的工具
  let currentResult = '';                // 最近一次 AI 结果（供聊天追问引用）

  let toolbarEl = null;                  // 工具栏 DOM
  let panelEl = null;                    // 结果面板 DOM
  let chatEl = null;                     // 聊天窗口 DOM
  let chatMiniEl = null;                 // 聊天最小化圆点 DOM

  let selectionDebounceTimer = null;     // 选区变化防抖计时器
  let toolbarShowTimer = null;           // 工具栏延迟显示计时器

  // 聊天历史
  let chatMessages = [];                 // [{role, content}]
  let chatContext = { text: '', result: '' };  // 聊天上下文（原文 + AI 结果）

  // ============================================================
  // 工具函数
  // ============================================================

  /**
   * 向 background 发送消息
   * @param {Object} message - 消息对象
   * @returns {Promise<Object>}
   */
  function sendToBackground(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          resolve(response || { success: false, error: '无响应' });
        });
      } catch (e) {
        resolve({ success: false, error: e.message });
      }
    });
  }

  /**
   * HTML 转义，防止 XSS
   * @param {string} text
   * @returns {string}
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
  }

  /**
   * 获取选区的边界矩形（兼容多行选区）
   * @returns {{text: string, rect: DOMRect} | null}
   */
  function getSelectionInfo() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const text = sel.toString().trim();
    if (!text) return null;

    // 排除插件自身 UI 内的选区
    const range = sel.getRangeAt(0);
    if (toolbarEl && toolbarEl.contains(range.commonAncestorContainer)) return null;
    if (panelEl && panelEl.contains(range.commonAncestorContainer)) return null;
    if (chatEl && chatEl.contains(range.commonAncestorContainer)) return null;

    const rect = range.getBoundingClientRect();
    return { text, rect };
  }

  /**
   * 检查元素是否属于插件 UI
   * @param {Node} node
   * @returns {boolean}
   */
  function isPluginUI(node) {
    if (!node) return false;
    return (toolbarEl && toolbarEl.contains(node)) ||
           (panelEl && panelEl.contains(node)) ||
           (chatEl && chatEl.contains(node)) ||
           (chatMiniEl && chatMiniEl.contains(node));
  }

  // ============================================================
  // 悬浮工具栏（Floating Toolbar）
  // ============================================================

  /**
   * 创建工具栏 DOM
   * @returns {HTMLElement}
   */
  function createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.className = 'sh-toolbar';
    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', '智能文本助手工具栏');

    // 根据启用状态生成按钮
    TOOL_ORDER.forEach((tool) => {
      if (!enabledTools[tool]) return;
      const meta = TOOL_META[tool];
      const btn = document.createElement('button');
      btn.className = 'sh-toolbar-btn';
      btn.setAttribute('role', 'button');
      btn.setAttribute('aria-label', `${meta.label}选中文本`);
      btn.dataset.tool = tool;
      btn.innerHTML = `<span class="sh-btn-icon">${meta.icon}</span>${meta.label}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleToolClick(tool);
      });
      toolbar.appendChild(btn);
    });

    return toolbar;
  }

  /**
   * 显示工具栏（带边界检测）
   * @param {{text: string, rect: DOMRect}} selection
   */
  function showToolbar(selection) {
    hideToolbar();

    toolbarEl = createToolbar();
    document.body.appendChild(toolbarEl);

    // 先让元素渲染以获取尺寸
    const tbRect = toolbarEl.getBoundingClientRect();
    const margin = 12;

    // position:fixed 相对于视口定位，不需要加 scrollY/scrollX
    // 默认位置：选区末尾下方
    let top = selection.rect.bottom + margin;
    let left = selection.rect.left;

    // 边界检测：下方超出视口则改为上方
    if (selection.rect.bottom + margin + tbRect.height > window.innerHeight) {
      top = selection.rect.top - margin - tbRect.height;
    }
    // 左侧超出视口则右对齐到选区右边界
    if (left + tbRect.width > window.innerWidth) {
      left = selection.rect.right - tbRect.width;
    }
    // 防止左侧负值
    if (left < 8) left = 8;
    // 防止顶部负值
    if (top < 8) top = 8;

    toolbarEl.style.top = `${top}px`;
    toolbarEl.style.left = `${left}px`;
  }

  /**
   * 隐藏工具栏
   */
  function hideToolbar() {
    if (toolbarEl && toolbarEl.parentNode) {
      toolbarEl.parentNode.removeChild(toolbarEl);
    }
    toolbarEl = null;
    if (toolbarShowTimer) {
      clearTimeout(toolbarShowTimer);
      toolbarShowTimer = null;
    }
  }

  /**
   * 处理工具按钮点击
   * @param {string} tool - 工具名称
   */
  function handleToolClick(tool) {
    if (!currentSelection) return;
    hideToolbar();
    currentTool = tool;
    showResultPanel(tool, currentSelection);
  }

  // ============================================================
  // 原地结果面板（Inline Result Panel）
  // ============================================================

  /**
   * 显示结果面板（先显示加载状态）
   * @param {string} tool
   * @param {{text: string, rect: DOMRect}} selection
   */
  function showResultPanel(tool, selection) {
    hideResultPanel();

    // 定格本次面板使用的选区，避免后续选区变化影响"重新生成""继续追问"
    panelSelection = selection;
    const meta = TOOL_META[tool];
    const panel = document.createElement('div');
    panel.className = 'sh-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'AI 处理结果');

    // 标题栏
    const header = document.createElement('div');
    header.className = 'sh-panel-header';
    header.innerHTML = `
      <div class="sh-panel-title">
        <span class="sh-panel-icon">${meta.icon}</span>
        <span>${meta.label}结果</span>
      </div>
      <span class="sh-panel-context">${meta.contextLabel()}</span>
    `;
    panel.appendChild(header);

    // 内容区（加载骨架屏）
    const body = document.createElement('div');
    body.className = 'sh-panel-body';
    body.innerHTML = `
      <div class="sh-skeleton">
        <div class="sh-skeleton-line"></div>
        <div class="sh-skeleton-line"></div>
        <div class="sh-skeleton-line"></div>
      </div>
      <div class="sh-loading-text">${getLoadingText(tool)}</div>
    `;
    panel.appendChild(body);

    // 操作栏（加载时仅显示关闭）
    const actions = document.createElement('div');
    actions.className = 'sh-panel-actions';
    actions.innerHTML = `
      <button class="sh-action-btn sh-action-close" data-act="close">✕ 关闭</button>
    `;
    panel.appendChild(actions);

    document.body.appendChild(panel);
    panelEl = panel;

    // 定位到选区附近（与工具栏同样的边界检测）
    positionPanelAtSelection(panel, selection);

    // 启用拖动
    enableDrag(header, panel);

    // 绑定操作按钮
    actions.addEventListener('click', (e) => {
      const btn = e.target.closest('.sh-action-btn');
      if (!btn) return;
      handlePanelAction(btn.dataset.act, panel, body);
    });

    // 异步请求 AI
    requestToolResult(tool, selection.text, body, actions, meta);
  }

  /**
   * 获取加载中文案
   * @param {string} tool
   * @returns {string}
   */
  function getLoadingText(tool) {
    const map = {
      translate: '翻译中…',
      explain: '正在解释…',
      summarize: '正在总结…',
      polish: '润色中…',
      rewrite: '改写中…',
      ask: '思考中…'
    };
    return map[tool] || '正在调用 AI';
  }

  /**
   * 将面板定位到选区附近（带边界检测）
   * @param {HTMLElement} panel
   * @param {{text: string, rect: DOMRect}} selection
   */
  function positionPanelAtSelection(panel, selection) {
    const pRect = panel.getBoundingClientRect();
    const margin = 12;

    let top = selection.rect.bottom + window.scrollY + margin;
    let left = selection.rect.left + window.scrollX;

    if (selection.rect.bottom + margin + pRect.height > window.innerHeight) {
      top = selection.rect.top + window.scrollY - margin - pRect.height;
    }
    if (left + pRect.width > window.innerWidth + window.scrollX) {
      left = selection.rect.right + window.scrollX - pRect.width;
    }
    if (left < window.scrollX) left = window.scrollX + 8;
    if (top < window.scrollY) top = window.scrollY + 8;

    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
  }

  /**
   * 请求 AI 处理结果
   * @param {string} tool
   * @param {string} text
   * @param {HTMLElement} bodyEl
   * @param {HTMLElement} actionsEl
   * @param {Object} meta
   */
  async function requestToolResult(tool, text, bodyEl, actionsEl, meta) {
    const response = await sendToBackground({
      action: 'process',
      tool: tool,
      text: text,
      targetLang: DEFAULT_TARGET_LANG
    });

    if (!panelEl) return; // 面板已被关闭

    if (response.success) {
      currentResult = response.result;

      // 构建结果内容（含翻译质量校验提示）
      let resultHtml = escapeHtml(response.result);

      // 翻译质量校验提示
      const warnings = response.checkWarnings || [];
      const aiValidation = response.aiValidation;

      if (response.retried) {
        resultHtml += `<div class="sh-check-info">✅ 检测到翻译异常，已自动重新翻译</div>`;
      }

      if (warnings.length > 0 || aiValidation) {
        resultHtml += `<div class="sh-check-warnings">`;
        if (warnings.length > 0) {
          resultHtml += `<div class="sh-check-title">⚠️ 翻译质量提示：</div>`;
          resultHtml += `<ul class="sh-check-list">`;
          warnings.forEach(w => {
            resultHtml += `<li>${escapeHtml(w)}</li>`;
          });
          resultHtml += `</ul>`;
        }
        if (aiValidation && aiValidation.quality !== '未知') {
          const icon = aiValidation.quality === '准确' ? '✅' : '❌';
          resultHtml += `<div class="sh-check-ai">${icon} AI校验：${escapeHtml(aiValidation.quality)} - ${escapeHtml(aiValidation.reason)}</div>`;
        }
        resultHtml += `</div>`;
      }

      bodyEl.innerHTML = resultHtml;
      // 渲染完整操作栏
      actionsEl.innerHTML = `
        <button class="sh-action-btn" data-act="copy">📋 复制</button>
        <button class="sh-action-btn" data-act="speak">🔊 朗读</button>
        <button class="sh-action-btn" data-act="regenerate">🔄 重新生成</button>
        <button class="sh-action-btn" data-act="chat">💬 继续追问</button>
        <button class="sh-action-btn sh-action-close" data-act="close">✕ 关闭</button>
      `;
    } else {
      bodyEl.innerHTML = `
        <div class="sh-panel-error">
          <div class="sh-panel-error-icon">⚠️</div>
          <div class="sh-panel-error-msg">${escapeHtml(response.error || '处理失败')}</div>
        </div>
      `;
      actionsEl.innerHTML = `
        <button class="sh-action-btn" data-act="regenerate">🔄 重试</button>
        <button class="sh-action-btn sh-action-close" data-act="close">✕ 关闭</button>
      `;
    }
  }

  /**
   * 处理面板操作按钮
   * @param {string} act
   * @param {HTMLElement} panel
   * @param {HTMLElement} bodyEl
   */
  function handlePanelAction(act, panel, bodyEl) {
    switch (act) {
      case 'close':
        hideResultPanel();
        break;
      case 'copy':
        copyToClipboard(currentResult);
        flashButtonState(panel, 'copy', '✓ 已复制', 'sh-success');
        break;
      case 'speak':
        speakText(currentResult);
        break;
      case 'regenerate':
        if (panelSelection && currentTool) {
          showResultPanel(currentTool, panelSelection);
        }
        break;
      case 'chat':
        openChatWindow();
        break;
    }
  }

  /**
   * 复制到剪贴板
   * @param {string} text
   */
  function copyToClipboard(text) {
    if (!text) return;
    try {
      navigator.clipboard.writeText(text).catch(() => {
        // 降级方案
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      });
    } catch (e) {
      console.warn('[Smarthelper] 复制失败:', e);
    }
  }

  /**
   * 语音朗读
   * @param {string} text
   */
  function speakText(text) {
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    // 根据内容判定语言
    if (/[\u4e00-\u9fa5]/.test(text)) {
      utter.lang = 'zh-CN';
    } else {
      utter.lang = 'en-US';
    }
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  }

  /**
   * 按钮短暂状态切换（如复制成功）
   * @param {HTMLElement} panel
   * @param {string} act
   * @param {string} html
   * @param {string} extraClass
   */
  function flashButtonState(panel, act, html, extraClass) {
    const btn = panel.querySelector(`[data-act="${act}"]`);
    if (!btn) return;
    const original = btn.innerHTML;
    btn.innerHTML = html;
    btn.classList.add(extraClass);
    setTimeout(() => {
      btn.innerHTML = original;
      btn.classList.remove(extraClass);
    }, 1500);
  }

  /**
   * 隐藏结果面板
   */
  function hideResultPanel() {
    if (panelEl && panelEl.parentNode) {
      panelEl.parentNode.removeChild(panelEl);
    }
    panelEl = null;
    panelSelection = null;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  // ============================================================
  // 聊天辅助窗口（Chat Panel）
  // ============================================================

  /**
   * 打开聊天窗口（带入当前上下文）
   */
  function openChatWindow() {
    // 设置聊天上下文（使用面板定格的选区，而非可能已变化的 currentSelection）
    chatContext = {
      text: panelSelection ? panelSelection.text : '',
      result: currentResult || ''
    };
    // 重置历史（每次打开新对话）
    chatMessages = [];

    if (chatEl) {
      // 已存在则刷新上下文显示
      renderChatContext();
      renderChatMessages();
      chatEl.style.display = 'flex';
      return;
    }

    chatEl = createChatWindow();
    document.body.appendChild(chatEl);
    renderChatContext();
    renderChatMessages();

    // 聚焦输入框
    const input = chatEl.querySelector('.sh-chat-input');
    if (input) input.focus();
  }

  /**
   * 创建聊天窗口 DOM
   * @returns {HTMLElement}
   */
  function createChatWindow() {
    const chat = document.createElement('div');
    chat.className = 'sh-chat';
    chat.setAttribute('role', 'dialog');
    chat.setAttribute('aria-label', '继续对话');
    chat.innerHTML = `
      <div class="sh-chat-header">
        <div class="sh-chat-title">💬 继续对话</div>
        <div class="sh-chat-controls">
          <button class="sh-chat-control-btn" data-act="minimize" title="最小化">—</button>
          <button class="sh-chat-control-btn" data-act="close" title="关闭">✕</button>
        </div>
      </div>
      <div class="sh-chat-context"></div>
      <div class="sh-chat-messages"></div>
      <div class="sh-chat-input-wrap">
        <textarea class="sh-chat-input" placeholder="输入追问内容…（Enter 发送，Shift+Enter 换行）" rows="2"></textarea>
        <div class="sh-chat-input-actions">
          <span style="font-size:11px;color:var(--sh-text-secondary);">基于当前选区对话</span>
          <button class="sh-chat-send-btn" data-act="send">↵ 发送</button>
        </div>
      </div>
    `;

    // 标题栏拖动
    const header = chat.querySelector('.sh-chat-header');
    enableDrag(header, chat, true);

    // 控制按钮
    chat.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'close') {
        closeChatWindow();
      } else if (act === 'minimize') {
        minimizeChatWindow();
      } else if (act === 'send') {
        sendChatMessage();
      }
    });

    // 上下文卡片展开/折叠
    chat.querySelector('.sh-chat-context').addEventListener('click', (e) => {
      e.currentTarget.classList.toggle('expanded');
    });

    // 输入框键盘事件
    const input = chat.querySelector('.sh-chat-input');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
      }
    });

    return chat;
  }

  /**
   * 渲染上下文卡片
   */
  function renderChatContext() {
    if (!chatEl) return;
    const ctxEl = chatEl.querySelector('.sh-chat-context');
    if (!chatContext.text && !chatContext.result) {
      ctxEl.style.display = 'none';
      return;
    }
    ctxEl.style.display = 'block';
    ctxEl.innerHTML = `
      <div class="sh-chat-context-title">📎 对话上下文（点击展开）</div>
      <div class="sh-chat-context-body">
        ${chatContext.text ? '<strong>原文：</strong>' + escapeHtml(chatContext.text.slice(0, 200)) + (chatContext.text.length > 200 ? '…' : '') : ''}
        ${chatContext.result ? '<br><strong>AI 结果：</strong>' + escapeHtml(chatContext.result.slice(0, 200)) + (chatContext.result.length > 200 ? '…' : '') : ''}
      </div>
    `;
  }

  /**
   * 渲染消息列表
   */
  function renderChatMessages() {
    if (!chatEl) return;
    const msgEl = chatEl.querySelector('.sh-chat-messages');
    msgEl.innerHTML = '';
    if (chatMessages.length === 0) {
      msgEl.innerHTML = `<div style="text-align:center;color:var(--sh-text-secondary);font-size:12px;padding:20px;">输入你的追问，开始对话</div>`;
      return;
    }
    chatMessages.forEach((msg) => {
      const div = document.createElement('div');
      div.className = `sh-msg sh-msg-${msg.role}`;
      div.innerHTML = escapeHtml(msg.content);
      msgEl.appendChild(div);
    });
    // 滚动到底部
    msgEl.scrollTop = msgEl.scrollHeight;
  }

  /**
   * 发送聊天消息
   */
  async function sendChatMessage() {
    if (!chatEl) return;
    const input = chatEl.querySelector('.sh-chat-input');
    const text = input.value.trim();
    if (!text) return;

    // 追加用户消息
    chatMessages.push({ role: 'user', content: text });
    input.value = '';
    renderChatMessages();

    // 显示"正在思考"占位
    const msgEl = chatEl.querySelector('.sh-chat-messages');
    const thinking = document.createElement('div');
    thinking.className = 'sh-msg sh-msg-assistant';
    thinking.innerHTML = `<div class="sh-skeleton" style="padding:0;"><div class="sh-skeleton-line"></div><div class="sh-skeleton-line" style="width:60%;"></div></div>`;
    msgEl.appendChild(thinking);
    msgEl.scrollTop = msgEl.scrollHeight;

    // 请求 AI
    const response = await sendToBackground({
      action: 'chat',
      messages: chatMessages,
      contextText: chatContext.text,
      contextResult: chatContext.result
    });

    // 移除思考占位
    if (thinking.parentNode) thinking.parentNode.removeChild(thinking);

    if (response.success) {
      chatMessages.push({ role: 'assistant', content: response.result });
    } else {
      chatMessages.push({ role: 'assistant', content: '⚠️ ' + (response.error || '请求失败') });
    }
    renderChatMessages();
  }

  /**
   * 最小化聊天窗口
   */
  function minimizeChatWindow() {
    if (!chatEl) return;
    chatEl.style.display = 'none';
    if (!chatMiniEl) {
      chatMiniEl = document.createElement('button');
      chatMiniEl.className = 'sh-chat-mini';
      chatMiniEl.innerHTML = '💬';
      chatMiniEl.title = '恢复对话';
      chatMiniEl.addEventListener('click', () => {
        chatEl.style.display = 'flex';
        if (chatMiniEl.parentNode) chatMiniEl.parentNode.removeChild(chatMiniEl);
        chatMiniEl = null;
      });
      document.body.appendChild(chatMiniEl);
    }
  }

  /**
   * 关闭聊天窗口
   */
  function closeChatWindow() {
    if (chatEl && chatEl.parentNode) {
      chatEl.parentNode.removeChild(chatEl);
    }
    chatEl = null;
    if (chatMiniEl && chatMiniEl.parentNode) {
      chatMiniEl.parentNode.removeChild(chatMiniEl);
    }
    chatMiniEl = null;
    chatMessages = [];
  }

  // ============================================================
  // 拖动支持
  // ============================================================

  /**
   * 为元素启用拖动
   * @param {HTMLElement} handle - 拖动触发区域
   * @param {HTMLElement} target - 拖动目标元素
   * @param {boolean} fixed - 是否 fixed 定位（聊天窗口）
   */
  function enableDrag(handle, target, fixed = false) {
    let startX, startY, origX, origY, dragging = false;

    handle.addEventListener('mousedown', (e) => {
      // 排除按钮点击
      if (e.target.closest('button')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = target.getBoundingClientRect();
      origX = fixed ? rect.left : (rect.left + window.scrollX);
      origY = fixed ? rect.top : (rect.top + window.scrollY);
      target.style.transition = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      let newX = origX + dx;
      let newY = origY + dy;
      // 边界检测
      const w = target.offsetWidth;
      const h = target.offsetHeight;
      if (fixed) {
        newX = Math.max(8, Math.min(window.innerWidth - w - 8, newX));
        newY = Math.max(8, Math.min(window.innerHeight - h - 8, newY));
        target.style.left = `${newX}px`;
        target.style.top = `${newY}px`;
        target.style.right = 'auto';
        target.style.bottom = 'auto';
      } else {
        newX = Math.max(window.scrollX + 8, Math.min(window.innerWidth + window.scrollX - w - 8, newX));
        newY = Math.max(window.scrollY + 8, Math.min(window.innerHeight + window.scrollY - h - 8, newY));
        target.style.left = `${newX}px`;
        target.style.top = `${newY}px`;
      }
    });

    document.addEventListener('mouseup', () => {
      if (dragging) {
        dragging = false;
        target.style.transition = '';
      }
    });
  }

  // ============================================================
  // 选区检测（多事件监听，遵循已验证的方案）
  // ============================================================

  /**
   * 处理选区变化（防抖 + 延迟显示）
   */
  function handleSelectionChange() {
    if (!isActive) {
      console.log('[Smarthelper] 插件未激活，忽略选区');
      return;
    }
    if (selectionDebounceTimer) clearTimeout(selectionDebounceTimer);
    selectionDebounceTimer = setTimeout(() => {
      const sel = getSelectionInfo();
      if (!sel) {
        hideToolbar();
        currentSelection = null;
        return;
      }
      console.log('[Smarthelper] 选中文本:', sel.text.substring(0, 20), '... 长度:', sel.text.length);
      // 文本过短（单字符）不显示
      if (sel.text.length < 2) {
        hideToolbar();
        currentSelection = null;
        return;
      }
      currentSelection = sel;
      // 150ms 延迟显示
      if (toolbarShowTimer) clearTimeout(toolbarShowTimer);
      toolbarShowTimer = setTimeout(() => {
        // 显示前再次校验选区是否仍存在
        const cur = getSelectionInfo();
        if (cur && cur.text === sel.text) {
          console.log('[Smarthelper] 显示工具栏');
          showToolbar(cur);
        }
      }, 150);
    }, 80);
  }

  // ============================================================
  // 状态管理
  // ============================================================

  /**
   * 从 background 拉取初始状态
   */
  async function loadState() {
    const resp = await sendToBackground({ action: 'getState' });
    if (resp.success) {
      isActive = resp.active === true;
      enabledTools = resp.tools || DEFAULT_TOOLS;
    } else {
      // 获取状态失败时，默认启用所有工具
      isActive = true;
      enabledTools = DEFAULT_TOOLS;
    }
    console.log('[Smarthelper] 状态加载完成：active=', isActive, 'tools=', enabledTools);
  }

  /**
   * 监听存储变化（激活状态、工具开关）
   */
  function listenStorageChanges() {
    if (!chrome.storage || !chrome.storage.onChanged) return;
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.smarthelperActive) {
        isActive = changes.smarthelperActive.newValue === true;
        if (!isActive) {
          hideToolbar();
          hideResultPanel();
          closeChatWindow();
        }
      }
      if (changes.smarthelperTools) {
        enabledTools = changes.smarthelperTools.newValue || {};
      }
    });
  }

  // ============================================================
  // 全局事件绑定
  // ============================================================

  function bindEvents() {
    // 鼠标松开（划词主要触发源）
    document.addEventListener('mouseup', () => {
      // 略微延迟，等待选区稳定
      setTimeout(handleSelectionChange, 10);
    });

    // 选区变化（键盘选区、拖动选择）
    document.addEventListener('selectionchange', handleSelectionChange);

    // Ctrl+A 全选
    document.addEventListener('keyup', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        setTimeout(handleSelectionChange, 50);
      }
    });

    // 点击外部关闭工具栏（保留结果面板和聊天窗口）
    document.addEventListener('mousedown', (e) => {
      if (!isPluginUI(e.target)) {
        // 点击页面其他区域时关闭工具栏
        if (toolbarEl && !toolbarEl.contains(e.target)) {
          hideToolbar();
        }
      }
    });

    // 滚动/缩放时隐藏工具栏（结果面板和聊天窗口保留）
    window.addEventListener('scroll', () => {
      hideToolbar();
    }, { passive: true });

    window.addEventListener('resize', () => {
      hideToolbar();
    });

    // 按 ESC 关闭所有
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        hideToolbar();
        hideResultPanel();
      }
    });
  }

  // ============================================================
  // 初始化
  // ============================================================

  async function init() {
    // 给 loadState 加超时保护，避免卡住导致 bindEvents 不执行
    try {
      await Promise.race([
        loadState(),
        new Promise((resolve) => setTimeout(() => resolve(), 2000))
      ]);
    } catch (e) {
      console.warn('[Smarthelper] loadState 异常，使用默认状态:', e);
      isActive = true;
      enabledTools = DEFAULT_TOOLS;
    }
    listenStorageChanges();
    bindEvents();
    console.log('[Smarthelper] 内容脚本已加载，激活状态：', isActive, '工具：', enabledTools);
  }

  // 启动
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
