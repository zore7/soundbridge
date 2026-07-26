# soundbridge

**听障沟通与办事支持平台** — 一个帮助听障人士日常沟通与办事的纯前端工具网站。

快速表达沟通需求，完成重要事务，找到可信支持。

## 技术栈

- 纯 HTML5 + CSS3 + JavaScript
- 零框架、零外部依赖（无 CDN、无外部字体、无追踪脚本）
- 所有数据使用 localStorage 保存在用户浏览器本地
- 部署到 GitHub Pages

## 功能概览

- **沟通帮助** — 面对面交流、电话沟通、视频通话辅助
- **办事指南** — 就医、政务、就业、学习场景的常用表达与流程指导
- **资源查找** — 附近听障服务资源、手语翻译、社区支持
- **设置定制** — 字体大小、行距、高对比度模式、沟通偏好
- **沟通偏好卡** — 生成个人沟通卡片，方便展示给他人
- **给家人和服务人员** — 沟通建议和基础手语教学

## 无障碍声明

本网站遵循 **WCAG 2.1 AA** 标准，高对比度模式符合 **AAA** 级标准。

- 所有功能支持键盘操作
- 提供跳转到主要内容链接
- 支持屏幕阅读器
- 高对比度主题可选
- 尊重 `prefers-reduced-motion` 系统偏好
- 不依赖声音传达信息
- 不依赖颜色传达状态

## 隐私声明

**本网站不收集任何个人信息。**

- 无需注册账号
- 不追踪用户行为
- 不使用 Cookie
- 所有设置和数据仅保存在你的浏览器本地（localStorage）
- 你可以随时在设置页面一键删除所有本地数据

## 本地运行

用浏览器打开 `index.html` 即可使用。

```bash
# 或使用任意静态服务器
npx serve .
# 访问 http://localhost:3000
```

## 项目结构

```
soundbridge/
├── index.html                  # 首页
├── README.md                   # 项目说明
├── css/
│   ├── variables.css           # CSS 变量（默认 + 高对比度主题）
│   └── style.css               # 全局样式系统
├── js/
│   ├── settings.js             # 设置持久化管理
│   ├── app.js                  # 全局交互逻辑
│   └── resources.js            # 资源数据（占位）
└── pages/
    ├── settings.html           # 我的设置
    ├── communicate.html        # 我需要沟通帮助
    ├── tasks.html             # 我需要办事
    ├── support.html           # 找到支持
    ├── for-others.html        # 给家人、同事和服务人员
    ├── policy.html            # 政策与权益说明
    ├── preference-card.html   # 沟通偏好卡
    ├── expressions.html       # 常用表达
    ├── scenarios.html         # 场景模板
    ├── medical.html           # 就医指南
    ├── government.html        # 政务指南
    ├── employment.html        # 就业指南
    └── education.html         # 学习指南
```

## 许可证

MIT
