# 重要决策记录

## 2026-07-26

### 项目初始化
- **决策**：采用纯 HTML5 + CSS3 + JavaScript，零框架、零外部依赖
- **原因**：确保最大兼容性、最小加载开销、完全隐私保护、方便 GitHub Pages 部署

### 设置持久化
- **决策**：所有设置用 localStorage 保存，键名前缀 `hearingAid_`
- **原因**：无需后端，用户数据完全本地化，隐私保护最优

### 视觉方向
- **决策**：参考 motionsites.ai 的简洁信息层级和卡片层次，但不复制其具体内容
- **原因**：建立现代、干净、可信赖的视觉语言

### 响应式设计
- **决策**：Mobile-first CSS，断点设在 768px 和 1024px
- **原因**：优先保证手机端体验，同时适配平板和电脑

### 无障碍
- **决策**：目标 WCAG 2.1 AA 级
- **原因**：面向听障用户群体，需要保证视觉交互的可用性

### 导航实现
- **决策**：导航 HTML 静态编写，JavaScript 仅控制汉堡菜单的显示/隐藏
- **原因**：确保 JS 禁用时导航仍可访问

---

### 温暖治愈系配色方案
- **决策**：从深海军蓝专业风格全面迁移为温暖治愈系配色
- **主色**：`#F98C53` 暖橙（主按钮、高亮、活跃状态）
- **次要色**：`#D2E0AA` 薄荷绿（标签、成功提示）
- **强调色**：`#ABD7FB` 天空蓝（图标背景、装饰）
- **暖色**：`#FCCEB4` 蜜桃色（Hero 渐变、悬停态）
- **背景**：`#F9F2EF` 米白（页面底色）、`#FFFFFF` 纯白（卡片）
- **文字**：`#2D2D2D` 深灰（标题正文）、`#6B6B6B` 中灰（描述）
- **阴影**：统一使用暖橙色调 `rgba(249,140,83,x)` 替代灰色阴影
- **字体**：Inter + PingFang SC + system-ui
- **圆角**：标签 12px、按钮 16px、卡片 20px、导航胶囊 32px

### 移除高对比度模式
- **决策**：完全删除 `[data-theme="high-contrast"]` 主题及所有相关代码
- **涉及**：variables.css（删除整个高对比度块）、style.css（删除 ~50 行覆盖）、settings.js（删除 `setHighContrast()` 函数）、app.js（删除 `toggleQuickContrast()` 和 `updateQuickContrastLabel()`）、index.html（删除高对比度按钮）、settings.html（删除高对比度开关 UI 和 JS 函数）
- **原因**：用户不需要该功能

### 全站统一导航——白色圆角胶囊
- **决策**：以白色圆角胶囊导航作为全站唯一标准，删除橙色实色导航栏
- **实现**：将 `.home-page` 专属的胶囊样式提升到基础 `.site-header`，删除所有 `.home-page` 前缀覆盖规则，删除 `home-page` class
- **关键样式**：`background: #ffffff; border-radius: 32px; box-shadow: 0 8px 24px rgba(23,32,51,0.10); width: min(100% - 32px, 900px); margin: 16px auto 0`

### 导航 flex 布局修复
- **决策**：导航容器默认 `flex-wrap: nowrap`（单行），仅在移动端 `max-width: 767px` 时启用 `flex-wrap: wrap`
- **原因**：之前的方案（base `wrap` + desktop 覆盖 `nowrap`）存在特异性/顺序问题导致桌面端仍折行；反转逻辑后彻底解决

### 导航文字统一为短版
- **决策**：全站 15 个页面的导航链接使用一致短版文字
- **统一文本**：「首页」「沟通帮助」「办事指南」「找到支持」「给身边人」「我的设置」
- **原因**：子页面原来使用长文本（"我需要沟通帮助"、"给家人、同事和服务人员"等），导致导航内容过宽在桌面端溢出折行

### 页面图标圆形背景
- **决策**：功能卡片图标使用 4 色圆形背景（56×56px）
- **配色分配**：沟通帮助=暖橙 `#F98C53`、办事=薄荷绿 `#D2E0AA`、支持=天空蓝 `#ABD7FB`、给身边人=蜜桃色 `#FCCEB4`

---

## 2026-07-28

### 全站配色升级 — Playful Geometric 紫罗兰/热粉/琥珀黄/薄荷绿

- **决策**：从温暖橙色调全面迁移为高饱和度 Playful Geometric 风格配色
- **原因**：统一设计语言为「俏皮几何」风格，硬阴影 + 弹性过渡 + 高对比度撞色

**核心颜色映射**：

| 角色 | 旧值 | 新值 |
|---|---|---|
| 主色 `--color-primary` | `#F98C53` 暖橙 | `#8B5CF6` 紫罗兰 |
| 主色悬停 `--color-primary-hover` | `#e87a42` | `#7C3AED` |
| 次要色 `--color-secondary` | `#D2E0AA` 薄荷绿 | `#34D399` 薄荷绿 |
| 强调色 `--color-accent` | `#ABD7FB` 天空蓝 | `#F472B6` 热粉 |
| 背景 `--color-bg` | `#F9F2EF` 米白 | `#FFFDF5` 暖奶油 |
| 文字 `--color-text` | `#2D2D2D` 深灰 | `#1E293B` 深板岩 |
| 阴影色 | `rgba(45,45,45,x)` | `rgba(30,41,59,x)` |
| body 圆点纹理 | `rgba(249,140,83,0.06)` | `rgba(139,92,246,0.06)` |

- **涉及文件**：`css/variables.css`（18+ CSS 变量值替换）、`css/style.css`（12 处硬编码颜色引用替换）
- **注意**：所有组件使用 `var(--color-*)` 令牌引用，配色升级自动生效，无需逐组件修改

### 自托管字体 — Outfit + Plus Jakarta Sans

- **决策**：从 Google Fonts CDN 切换为自托管 woff2，零外部请求
- **字体文件**：
  - `fonts/outfit-latin.woff2`（32KB）— Outfit 700-800 可变字体，用于标题
  - `fonts/jakarta-400.woff2`（27KB）— Plus Jakarta Sans 400，用于正文
  - `fonts/jakarta-500.woff2`（12KB）— Plus Jakarta Sans 500，用于中等粗细
- **CSS 变量**：
  - `--font-family-heading: "Outfit", system-ui, ...`（带 CJK 回退）
  - `--font-family-body: "Plus Jakarta Sans", system-ui, ...`（带 CJK 回退）
- **实现**：`css/variables.css` 顶部新增 4 个 `@font-face` 声明，`font-display: swap` 确保无闪烁
- **下载方式**：通过 Chrome 120 User-Agent 请求 `fonts.googleapis.com/css2` 获取 woff2 直链，再从 `fonts.gstatic.com` 下载

### 视频通话 + 常用语库 — 沟通帮助模块 v2

- **决策**：在 `pages/video-call.html` 创建独立全屏子页面，双 Tab 架构
- **原因**：模拟微信视频通话界面，为听障用户提供实时字幕 + TTS 语音播报 + 200+ 条常用短语快速调用

**架构**：单页面，Tab 切换用 CSS `.is-active` / `.is-hidden` 控制，字幕条和 Tab Bar 始终可见

**Tab 1 — 📹 通话**：
- 全屏视频背景（深色渐变 + 几何装饰圆/三角）
- 顶部毛玻璃状态条（在线绿点/离线灰点 + 翻转摄像头按钮）
- 底部毛玻璃字幕条（28vh，`clamp(2rem, 8vw, 5rem)` 超大居中文字，`aria-live="polite"`）
- 粉色呼吸灯动画（`@keyframes breathe`）
- 琥珀色隐私贴纸「🔒 端侧 AI · 隐私无忧」
- ⚡ 紧急悬浮按钮（右下角红色调半透明圆形，仅通话 Tab 可见）
- 紧急弹窗（暗色遮罩 + 3 张红色边框卡片：🚑 打120 / ✍️ 纸和笔 / 🆘 紧急求助）

**Tab 2 — 📚 常用语库**：
- 搜索框（250ms 防抖过滤）
- 10 个分类筛选标签（🏥就医 🛒购物 🚨紧急求助 🏛️政务办事 🍽️餐饮 🚌出行交通 💼工作职场 📞电话沟通 👋日常问候 💬常用表达）+「全部」
- CSS Grid 短语卡片网格（`repeat(auto-fill, minmax(160px, 1fr))`）
- 每张卡片硬阴影 + 弹性 hover 抬起 3px（`cubic-bezier(0.34, 1.56, 0.64, 1)`）

**统一交互逻辑**：
- 点击任意短语卡片（语库或紧急弹窗）→ 字幕文字同步更新 + TTS 语音播报
- 在语库 Tab 点击短语 → 自动切回通话 Tab
- TTS 使用 Web Speech API（`window.speechSynthesis`），优先选择 `zh-CN` 语音，语速 0.85
- 播放时显示紫色浮动指示器「🔊 正在播放语音...」（`aria-live="assertive"`）

**短语数据库**：`js/phrases.js`（220 条，10 个分类，每类 22 条，覆盖真实听障沟通场景）

**性能优化**：
- 事件委托（单次 click 监听器绑定在短语网格父元素，覆盖 220+ 张卡片）
- `DocumentFragment` 批量 DOM 插入（避免 layout thrashing）
- 搜索框 250ms 防抖

**无障碍**：
- WAI-ARIA tabs 模式（`role="tablist"`、`role="tab"`、`aria-selected`、`aria-controls`）
- 紧急弹窗 `role="dialog"` + `aria-modal="true"` + 焦点管理 + ESC 关闭 + 点击遮罩关闭
- 所有动画在 `@media (prefers-reduced-motion: reduce)` 中禁用
- `env(safe-area-inset-*)` 适配刘海屏

**新建文件**：
- `css/video-call.css`（~400 行，25+ 组件类 + 4 个关键帧动画）
- `pages/video-call.html`（~140 行，独立全屏页面）
- `js/video-call.js`（~300 行，Tab 切换 / TTS 引擎 / 紧急弹窗 / 搜索过滤 / 在线状态）
- `js/phrases.js`（~250 行，220 条短语 × 10 分类）

### communicate.html 改造 — 沟通方式选择卡片

- **决策**：将 `pages/communicate.html` 占位符替换为 3 张沟通方式选择卡片
- **卡片**：
  - 📹 视频通话 + 实时字幕（主推，紫色强调，`<a>` 链接到 `video-call.html`）
  - 🗣️ 面对面交流（点击显示「即将上线」提示）
  - 📞 电话沟通（点击显示「即将上线」提示）
- **快捷入口**：📋 我的沟通偏好设置 → 链接到 `settings.html`

---

### 语音识别模块重构 — IIFE 私有状态 + 无自动重试

- **决策**：`speech-recognition.js` 采用 IIFE 模式（`var SpeechRec = (function() { ... })();`），所有状态完全私有，通过回调与 UI 层解耦
- **原因**：
  1. 用户连接 VPN 后语音识别正常，自动重试导致反复弹出麦克风权限请求，体验极差
  2. `continuous: true` 模式下 Chrome 自行管理会话生命周期，不需要 JavaScript 层自动重启
  3. 停止时 `abort()` 优先于 `stop()`，避免 Chrome 的 `onend` 回调干扰状态

**关键行为**：
- 移除 `_autoRestart`、`_retryCount`、`_maxRetries` 变量
- `network` 错误从重试改为一次性致命提示
- `onend` 回调仅打日志，不做任何状态变更（不设 `_listening = false`，不自动重启）
- `stop()` 先 abort 再置空实例，发 `_fireState('idle', '')` 触发按钮同步
- Bridge Pattern：桥接层守卫 `state !== 'idle'` 防止字幕被空消息覆盖

### 字幕持久显示（电视剧字幕效果）

- **决策**：语音识别结果持续显示在底部悬浮胶囊中，不清空不消失
- **原因**：听障用户需要持续阅读字幕，之前识别成功 3~5 秒后字幕变空的问题已根除
- **修复**：移除 `onend` 中的自动重启（旧实例 `onstart` 触发 `'🎤 正在聆听...'` 覆盖已识别文字）+ 桥接层 `state !== 'idle'` 守卫 + `stop()` 发空消息仅用于按钮同步

### 连续监听（一次点击持续识别）

- **决策**：`continuous: true`，一次点击麦克风持续识别多句话，中间停顿不影响
- **原因**：用户对话场景中语句间有自然停顿，不需要每句话都重新点麦克风
- **关键变更**：`rec.continuous = true` + 移除 `onend` 中 `_listening = false` 的设置

### 麦克风按钮状态视觉反馈

- **决策**：
  - 关闭态：灰色背景 `rgba(255,255,255,0.18)` + 🎤 图标
  - 开启态：红色背景 `#EF4444` + 🎙️ 图标 + 脉冲呼吸灯动画
  - 停止时按钮恢复灰色 + 动画消失
- **脉冲动画**：`micPulse` 关键帧，1.5s ease-in-out 无限循环，box-shadow 从 12px 扩散到完全透明
- **同步机制**：`_syncMicButton()` 读取 `SpeechRec.isActive()` 状态同步图标和 class
- **修复**：`stop()` 末尾发 `_fireState('idle', '')` 确保按钮同步（之前漏掉导致按钮不恢复）

### 面对面闪卡重构 — Playful Geometric 全展开风格

- **决策**：从翻页闪卡（Flip Card + 翻页按钮 + 单张展示）重构为全部卡片按分类分组展开的网格布局
- **原因**：翻页交互步骤多，听障用户需要快速浏览全部短语；Playful Geometric 风格与全站统一

**新设计要点**：
- 移除翻页机制（`flipCard`、`flipNext`、`flipPrev`、`goToCard`、`_flipTimer` 全部删除）
- 卡片按分类分组渲染，每段带分类标题（图标 + 名称 + 左侧色条）
- 卡片网格 `grid-template-columns: repeat(auto-fill, minmax(140px, 1fr))`
- 11 种分类颜色映射（`CATEGORY_COLORS` 对象）
- 卡片样式：白色背景 + 3px 硬阴影 + 左侧 4px 分类色条
- hover 上浮 -2px 阴影扩大到 5px，active 下沉 2px 阴影缩到 1px
- 点击触发 TTS 朗读 + 150ms 分类色背景高亮
- 事件委托绑定在卡片列表容器，覆盖所有动态渲染卡片

### 字幕字体调大

- **决策**：字幕胶囊字体大小从 16px 增加到 **20px**
- **原因**：听障用户需要清晰阅读字幕，20px 在移动端和桌面端都具备良好可读性
- **移动端适配**：≤480px 屏幕字幕降为 17px 避免溢出

### 闪卡字体调大 + 每行减少

- **决策**：卡片字体 16px，每行自动填充最小 140px 宽度列
- **效果**：移动端通常 2 列，平板 3-4 列，桌面 4-6 列，卡片文字清晰可读

---

### 全站响应式适配审计与修复

- **决策**：覆盖 5 个断点层级的完整响应式体系
- **原因**：发现 7 类问题——缺平板/超大屏/超小屏断点、touch target 不达标、缺 `viewport-fit=cover`、缺 `safe-area-inset`、sidebar 过宽、card-grid 单列

**断点覆盖**：

| 断点 | 目标 | 侧边栏 | 卡片 | 字幕 |
|---|---|---|---|---|
| ≤359px | 超小屏 | 88px | min-height 48px / 13px | — |
| ≤480px | 手机 | 110px | 52px / 14px | 17px |
| 481-767px | 平板 | 120px | 60px / 15px / 2 列 | — |
| 768-1023px | 桌面 | 140px | 64px / 17px | 20px |
| ≥1024px | 大屏 | 140px | minmax(150px, 1fr) | 20px |

**Touch Target 修复**：

| 元素 | 旧值 | 新值 | 要求 |
|---|---|---|---|
| `.btn-sm` | 40×40 | 44×44 | WCAG ≥44px |
| `.quick-settings .btn-sm` | 40×40 | 44×44 | WCAG ≥44px |
| `.vc-face-search` | min-height 40px | min-height 48px | 项目标准 48px |

**iOS 安全区适配**：
- 15 个 HTML 文件全部添加 `viewport-fit=cover`
- header：`padding-top: max(6px, env(safe-area-inset-top, 0px))`
- footer：`padding-bottom: max(var(--space-xl), env(safe-area-inset-bottom, 16px))`
- Tab Bar：`padding-bottom: max(6px, env(safe-area-inset-bottom))`

**其他适配**：
- 平板 `card-grid` 2 列（`@media (min-width: 481px) and (max-width: 767px)`）
- 移动端阴影强度自动缩减（`variables.css` 767px 断点变量级覆盖）
- 小屏手机 header 缩小间距、container 减内边距、标题缩小

### 搜索框 Touch Target 修复

- **决策**：`.vc-face-search` 最小高度从 40px 提升到 48px
- **原因**：项目标准为 48×48px 最小点击区域，确保移动端手指触摸精准
