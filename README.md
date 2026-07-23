# Smarthelper 智能文本助手

基于 Kimi API 的 Chrome/Edge 浏览器扩展，采用 **Selection First（划词优先）** 设计哲学。

## ✨ 核心特性

- **划词优先**：选中文本即弹出工具栏，无需打开任何窗口
- **原地反馈**：AI 结果出现在选中文本附近，不打断阅读节奏
- **6 大 AI 能力**：翻译 / 解释 / 总结 / 润色 / 改写 / 提问
- **辅助对话**：在结果基础上点击"继续追问"唤起多轮聊天
- **Linear 风格 UI**：极简现代，支持亮色/暗色自动切换
- **可拖动面板**：结果面板和聊天窗口均支持拖动，带边界检测
- **激活制**：默认未激活，需手动激活；关闭时弹出确认对话框

## 📐 设计架构

```
选中文本 → 悬浮工具栏 → AI 处理 → 原地返回结果
                                    ↓ 点击"继续追问"
                              聊天辅助窗口
```

| UI 模块 | 角色 | 触发方式 |
|--------|------|---------|
| 悬浮工具栏 | 主入口 | 划词 150ms 后出现 |
| 原地结果面板 | 主反馈 | 点击工具按钮后出现 |
| 聊天辅助窗口 | 辅助 | 结果面板点击"继续追问" |
| Popup | 状态/开关 | 点击扩展图标 |
| 设置页 | 配置 | Popup → 完整设置 |

## 🚀 快速开始

### 1. 配置 API

打开 [config.js](config.js) 文件，填写您的 Kimi API 信息：

```javascript
const KIMI_API_URL = "https://api.moonshot.cn/v1/chat/completions";
const KIMI_API_KEY = "sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";  // 替换为您的 Key
const KIMI_MODEL = "moonshot-v1-8k";
```

API Key 申请地址：https://platform.moonshot.cn/

### 2. 安装扩展（Chrome / Edge）

1. 打开浏览器，访问 `edge://extensions/`（Edge）或 `chrome://extensions/`（Chrome）
2. 开启右上角的「**开发者模式**」
3. 点击「**加载已解压的扩展程序**」
4. **选择 `09_Project_Smarthelper` 文件夹**（必须包含 manifest.json 的目录）

> ⚠️ **注意**：请选择 `09_Project_Smarthelper` 子目录本身，不要选择其父目录 `D:\Trae_Learning`，否则会报"清单文件丢失"错误。

### 3. 使用方法

1. **激活插件**：点击浏览器工具栏的扩展图标 → 点击「激活」按钮（状态指示变绿）
2. **划词处理**：在任意网页选中文本 → 工具栏自动出现 → 点击需要的工具
3. **查看结果**：AI 结果原地显示在面板中，可复制、朗读、重新生成
4. **继续追问**：点击「💬 继续追问」唤起聊天窗口进行多轮对话
5. **关闭插件**：点击 Popup 中的「关闭」按钮，会弹出确认对话框

## 📁 文件结构

```
09_Project_Smarthelper/
├── manifest.json              # 扩展配置（Manifest V3）
├── config.js                  # API 配置文件（用户填写 Key）
├── background.js              # Service Worker（AI 请求与状态管理）
├── content.js                 # 内容脚本（工具栏/结果面板/聊天窗口）
├── popup.html / popup.js      # Popup 弹窗（激活状态/工具开关）
├── options.html / options.js  # 完整设置页
├── style.css                  # 公共样式（Linear 风格 + 暗色模式）
├── icons/                     # SVG 图标（16/32/48/128）
├── 插件需求.md                # 需求文档
├── 2_智能文本助手UI设计图.md  # UI 设计图
└── README.md                  # 本文档
```

## 🛠 6 大 AI 能力

| 工具 | 图标 | 说明 |
|-----|------|------|
| 翻译 | 🔤 | 自动识别源语言，翻译到目标语言 |
| 解释 | 💡 | 简明解释选中内容含义 |
| 总结 | 📋 | 提取核心要点（要点列表） |
| 润色 | ✨ | 优化文本表达，保留原意 |
| 改写 | 🔄 | 提供 3 种风格版本（简洁/正式/口语） |
| 提问 | ❓ | 基于选中文本回答问题 |

## ⌨ 键盘快捷键

- `Esc`：关闭工具栏/结果面板
- `Enter`（聊天输入框）：发送消息
- `Shift + Enter`（聊天输入框）：换行

## 🔒 隐私说明

- API Key 存储在本地 `config.js` 文件中，不会上传
- 选中的文本仅发送至 Kimi API 进行处理
- 不收集任何匿名使用统计
- 所有偏好设置存储在 `chrome.storage.local`

## 🐛 常见问题

**Q: 点击激活后选中文本没有反应？**
- 确认当前页面是普通网页（非 `edge://` 或 `chrome://` 开头的浏览器内部页面）
- 按 F12 打开控制台，查看是否有 `[Smarthelper] 内容脚本已加载` 日志
- 检查 Popup 中的 API 配置状态是否显示"✓ 已配置"

**Q: 报错"清单文件丢失或不可读取"？**
- 加载扩展时必须选择 `09_Project_Smarthelper` 文件夹本身，不要选父目录

**Q: 报错"API Key 无效"？**
- 检查 `config.js` 中的 `KIMI_API_KEY` 是否填写了有效的 Key
- 修改 `config.js` 后需要在扩展管理页点击"刷新"按钮重新加载

**Q: 修改了 config.js 不生效？**
- 在 `edge://extensions/` 或 `chrome://extensions/` 页面找到本扩展，点击刷新图标 ⟳

## 📜 技术栈

- Chrome Extension Manifest V3
- Vanilla JavaScript（无框架依赖）
- CSS Variables（设计令牌）+ 自动暗色模式
- SVG 图标
- Kimi（Moonshot）AI API

## 📄 许可证

MIT License
