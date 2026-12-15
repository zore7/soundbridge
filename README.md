# 声桥 SoundBridge

面向聋人用户的轻量、移动端优先的无障碍网站。提供语音转文字字幕、可朗读与复制的分类短语、场景准备清单、官方求助渠道和沟通偏好卡。

## 直接使用

- `index.html`：首页与快捷入口
- `pages/video-call.html`：听对方说（语音识别字幕，能力取决于浏览器）
- `pages/phrases.html`：常用话（分类短语、自定义短语、朗读与收藏）
- `pages/emergency.html`：紧急求助句子与大屏显示
- `pages/tasks.html`：就医、政务、就业、学习场景指南
- `pages/support.html#rights`：支持资源与政策权益核实方法
- `pages/for-others.html`：面向家属、同事和服务人员的沟通建议
- `pages/settings.html#preference-card`：设置与沟通偏好卡

## 技术与隐私

- 纯 HTML5、CSS3、原生 JavaScript；无框架、构建步骤、CDN 或追踪脚本
- 字体自托管；语音识别等系统能力按浏览器支持情况启用
- 设置、自定义短语和最近 50 条字幕记录保存在当前浏览器的 `localStorage`，键前缀为 `hearingAid_`
- 语音识别与朗读由浏览器提供（Web Speech API），部分浏览器会联网处理音频和文本；本站本身无账号、无追踪脚本
- 页面没有建立真实视频通话或电话系统，不伪造实时转写能力
- 具体医疗、政策、学校或单位安排，以相应机构最新公布为准

## 本地预览

```bash
python -m http.server 8000
# 打开 http://localhost:8000/
```

## 项目结构

```text
index.html
404.html
css/                 视觉变量、主样式、对话页、短语页与场景卡片样式
js/app.js            导航、提示、通用增强
js/settings.js       跨页面显示设置与沟通偏好卡
js/phrases.js        分类短语库
js/phrase-board.js   常用话页面的便签卡片逻辑
js/emergency-page.js 紧急求助页面逻辑
js/video-call.js     字幕与打字回话交互
js/speech-recognition.js  Web Speech API 适配
js/guides.js         场景指南数据与渲染
js/ui-v7.js          底部导航、反馈组件与弹窗焦点陷阱
css/ui-v7.css        UI v7 统一视觉层
pages/               功能页面与旧地址兼容跳转
```

旧地址 `expressions.html` 已跳转到 `phrases.html`；`scenarios.html` 已跳转到办事页；`policy.html` 合并到求助；`preference-card.html` 合并到设置。保留跳转以兼容已有链接。

## 设计规范

- **一套色**：纸白 `#FAF8F4`、墨黑 `#16191C`、单一强调色深青 `#0E5A52`，语义色只保留危险红。
- **一套字**：中文走系统字体栈，拉丁字符用自托管 Jakarta；全站字号跟随用户设置（16–24px）。
- **一套间距**：4/8/12/16/24/32/48/64，容器 1040px，正文列宽 62–68ch。
- **一套动效**：统一 `cubic-bezier(0.4, 0, 0.2, 1)`，只用 120/180/240ms 三档；尊重 `prefers-reduced-motion`。
- **卡片与留白**：白卡片分组，大小粗细分主次，一页一个重点；深青只用于按钮与关键可点击处。
- **文案**：简洁、专业、严谨；称呼用「您」，状态直接说状态，不加解释性括号。
- **反馈成体系**：Toast、Snackbar（带撤销）、Notice Bar、Modal、Bottom Sheet、Inline Error、Tooltip、Coach Mark、Badge 按真实场景使用。
- **底部导航**：移动端首页/沟通/办事/求助/我的，当前态明确；触控目标 ≥48px。
- **一屏一个主按钮**：主操作用实心青色，次要操作描边，危险操作单独红色。
