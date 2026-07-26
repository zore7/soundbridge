# CLAUDE.md

## 核心工作原则

**如果信息不够完善，请继续问我。** 在开始编码前，确保充分理解需求，不要猜测或假设用户意图。遇到不确定的地方，主动提问澄清。

## 项目概述

soundbridge（听障沟通与办事支持平台）是一个面向听障人士的 AI 无障碍平台。纯 HTML5 + CSS3 + JavaScript，零框架、零外部依赖，部署到 GitHub Pages。

## 技术约束

- 纯前端，无后端
- 不引入任何 CDN、外部字体、追踪脚本
- 所有用户数据用 localStorage 保存（前缀 `hearingAid_`）
- 不强制注册，不收集个人信息
- 符合 WCAG 2.1 AA 标准

## 路径规则

- 根目录文件引用 CSS/JS：`css/xxx.css`、`js/xxx.js`
- pages/ 下文件引用 CSS/JS：`../css/xxx.css`、`../js/xxx.js`
- 导航链接：根目录 → `pages/xxx.html`，pages/ 下 → `../index.html`

## 无障碍要求

- 所有交互元素支持键盘操作
- 焦点样式明显
- 不依赖声音或颜色传达信息
- 尊重 prefers-reduced-motion
- 按钮最小点击区域 48×48px
