# 听障沟通与办事支持平台

面向听障人士的轻量、移动端优先的无障碍网站。提供语音转文字字幕、可朗读与复制的分类短语、场景准备清单、支持资源查询和沟通偏好卡。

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
