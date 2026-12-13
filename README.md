# 声桥 SoundBridge

面向听障人士的轻量、移动端优先的无障碍网站（原名「听障沟通与办事支持平台」）。提供语音转文字字幕、可朗读与复制的分类短语、场景准备清单、支持资源查询和沟通偏好卡。

## 直接使用

- `index.html`：首页与快速沟通入口
- `pages/video-call.html#speech`：语音识别字幕（能力取决于浏览器）
- `pages/video-call.html#face`：分类短语、自定义短语、朗读与复制
- `pages/tasks.html`：就医、政务、就业、学习场景指南
- `pages/support.html#rights`：支持资源与政策权益核实方法
- `pages/for-others.html`：面向家属、同事和服务人员的沟通建议
- `pages/settings.html#preference-card`：设置与沟通偏好卡

## 技术与隐私

- 纯 HTML5、CSS3、原生 JavaScript；无框架、构建步骤、CDN 或追踪脚本
- 字体自托管；语音识别等系统能力按浏览器支持情况启用
- 设置与自定义短语保存在当前浏览器的 `localStorage`，键前缀为 `hearingAid_`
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
css/                 视觉变量、主样式与沟通页样式
js/app.js            导航、提示、通用增强
js/settings.js       跨页面显示设置与沟通偏好卡
js/phrases.js        分类短语库
js/video-call.js     字幕、短语与自定义短语交互
js/speech-recognition.js  Web Speech API 适配
js/guides.js         场景指南数据与渲染
pages/               功能页面与旧地址兼容跳转
```

旧地址 `expressions.html`、`scenarios.html` 已合并到短语库；`policy.html` 合并到支持与权益；`preference-card.html` 合并到设置。保留跳转以兼容已有链接。

## 设计规范

- **一套色**：纸白 `#FAF8F4`、墨黑 `#16191C`、单一强调色深青 `#0E5A52`，语义色只保留危险红。
- **一套字**：中文走系统字体栈，拉丁字符用自托管 Jakarta；全站字号跟随用户设置（16–24px）。
- **一套间距**：4/8/12/16/24/32/48/64，容器 1040px，正文列宽 62–68ch。
- **一套动效**：统一 `cubic-bezier(0.4, 0, 0.2, 1)`，只用 120/180/240ms 三档；尊重 `prefers-reduced-motion`。
- **模块即行**：首页、沟通、办事都用同一种「编号 + 标题 + 一句话 + 箭头」的列表行，不再混用卡片和网格。
- **一屏一个主按钮**：主操作用实心青色，次要操作描边，危险操作单独红色。
