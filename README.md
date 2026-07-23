# Project01

基于 [Figma 新手教程 2025 Community](https://www.figma.com/design/mztRVsGsyflQGtwClYLpQp) 设计稿还原的移动端购物 App 界面。

采用 React 18 + TypeScript + Vite + Tailwind CSS 技术栈，还原了设计稿中的视觉风格、布局结构与交互元素，支持多页面路由切换，并打包生成可独立分享的静态 HTML 文件。

## 技术栈

| 技术 | 说明 |
| --- | --- |
| React 18 | UI 框架 |
| TypeScript | 类型安全 |
| Vite 5 | 构建工具 |
| Tailwind CSS 3 | 原子化 CSS |
| React Router 6 | 路由管理（HashRouter） |
| Lucide React | 图标库 |
| clsx + tailwind-merge | className 合并工具 |

## 项目结构

```
src/
├── assets/                 # 图片与 SVG 图标资源
├── components/
│   ├── BottomNav/          # 底部导航栏（页面切换）
│   ├── HomeHeader/         # 首页头部（问候语、搜索框、横幅）
│   ├── Header/             # 产品页头部
│   ├── CategoryCards/      # 分类卡片
│   ├── CategoryTabs/       # 分类标签切换
│   ├── PopularProducts/    # 热门商品列表
│   ├── ProductGrid/        # 产品网格
│   ├── ProductCard/        # 单个商品卡片
│   ├── Canvas/             # 画布组件
│   ├── SidePanel/          # 侧边面板
│   └── Empty.tsx           # 空状态组件
├── pages/
│   ├── Home.tsx            # 首页
│   ├── Products.tsx        # 产品列表页
│   ├── Special.tsx         # 特价页
│   └── More.tsx            # 更多页
├── hooks/
│   └── useTheme.ts         # 主题 Hook
├── lib/
│   └── utils.ts            # 工具函数
├── App.tsx                 # 根组件（路由配置）
├── main.tsx                # 应用入口
└── index.css               # 全局样式与设计令牌
```

## 功能特性

- **多页面路由**：首页、产品列表、特价、更多，通过底部导航栏切换
- **设计还原**：严格还原 Figma 设计稿的颜色、字体、间距与布局
- **移动端优先**：页面宽度限制为 375px，桌面端居中显示
- **响应式布局**：商品网格自适应排列
- **交互元素**：分类切换、加入购物车按钮等交互
- **静态文件部署**：支持 `file://` 协议直接打开，无需服务器

## 设计令牌

项目通过 Tailwind CSS 与 CSS 变量定义了统一的设计令牌：

| 令牌 | 色值 | 用途 |
| --- | --- | --- |
| `surface-default` | `#F4F0EB` | 页面默认背景 |
| `surface-dark` | `#EFE7DC` | 次级背景 |
| `surface-white` | `#FFFFFF` | 卡片背景 |
| `brand-primary` | `#FF820C` | 品牌主色（橙色） |
| `brand-primary-light` | `rgba(255,130,12,0.2)` | 品牌色浅色背景 |
| `primary` | `#212121` | 主文字色 |
| `secondary` | `#757575` | 次要文字色 |

## 快速开始

### 环境要求

- Node.js 18+
- npm 或其他包管理器

### 安装与运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建产物
npm run preview
```

### 代码检查

```bash
npm run lint
```

## 静态文件说明

构建产物位于 `dist/` 目录，包含两种可独立使用的 HTML 文件：

| 文件 | 说明 |
| --- | --- |
| `dist/index.html` | Vite 标准构建产物，需配合 `assets/` 目录使用 |
| `dist/static.html` | 精简静态版本，需配合 `assets/` 目录使用 |
| `dist/standalone.html` | 独立版本，所有图片以 Base64 内嵌，**单文件即可分享** |

### 分享给他人

若需将页面分享给他人，推荐直接发送 `dist/standalone.html`——该文件将所有图片以 Base64 编码内嵌，对方用浏览器打开即可看到完整页面，无需额外文件或网络依赖。

### file:// 协议适配

项目做了以下适配以确保静态文件可直接双击打开：

- `vite.config.ts` 中设置 `base: './'`，资源引用使用相对路径
- 路由使用 `HashRouter` 替代 `BrowserRouter`，兼容 `file://` 协议

## License

MIT
