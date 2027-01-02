+++
title = "MiMo Bot：用可视化流程编排 AI 网页操作"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "mimo-bot"
summary = "基于 Electron + Playwright 的网页 AI 自动化工具：可视化流程、变量与管道过滤器、网页抓取、人工接管、定时运行与插件系统。"
tags = ["Electron", "Playwright", "Vue 3"]
categories = ["AI 自动化"]
+++

MiMo Bot 是一个基于 Electron 的桌面应用，内置浏览器引擎，能像人类一样操作 AI 网页（MiMo、ChatGPT、DeepSeek 等）。它通过可视化流程编辑器编排多轮对话，支持变量系统、网页抓取、数据库存储、GitHub 同步以及人工随时接管。

## 核心特性

- **内置浏览器**：直接驱动真实浏览器，零兼容问题。
- **可视化流程编排**：拖拽节点定义对话逻辑；变量系统支持模板渲染与管道过滤器。
- **网页抓取与存储**：自动从网页获取信息存入数据库。
- **人工接管**：随时暂停 bot，自己操作，再恢复。
- **定时运行**：基于 cron 调度自动执行任务。
- **GitHub 同步**：对话记录与代码产出自动备份。
- **插件系统与全 UI 配置**：可扩展节点、工具、AI 适配器，所有设置都走图形界面。

## 架构与项目结构

主进程位于 `electron/`（`main.js` 与 `preload.js`），核心逻辑在 `core/`：流程执行引擎 `engine.js`、Playwright 浏览器控制 `browser-controller.js`、变量引擎 `variables.js`、SQLite 数据库、网页抓取、GitHub 同步（simple-git）、定时任务（node-cron）、配置管理，以及 `adapters/` 与 `plugins/`。渲染层使用 Vue 3，包含 6 个核心页面。

技术栈为 Electron 30+、Playwright、Vue 3 + Vite + Element Plus、vue-flow、better-sqlite3、Pinia、node-cron 与 simple-git。仓库文档覆盖快速开始、架构设计、开发规范、13 种内置节点、AI 适配器开发、插件开发、数据库 Schema、变量系统与 IPC API。

## 快速开始

安装依赖并安装 Playwright Chromium 后启动开发模式：在设置 → 浏览器中配置 MiMo URL，点击「打开浏览器登录」手动登录并保存 Cookie，再到流程编辑器拖拽节点编排流程并运行。

项目采用 MIT License，仓库地址：[mmmmh2o/mimo-bot](https://github.com/mmmmh2o/mimo-bot)
