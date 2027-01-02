+++
title = "Multi-User Browser：Electron 多用户并发桌面浏览器"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "multi-user-browser-v2"
summary = "基于 Electron 的多用户并发桌面浏览器：独立会话隔离、书签/历史/文件/下载/脚本管理，aria2 下载、UserScript 注入与路径安全校验。"
tags = ["Electron", "React", "aria2", "UserScript"]
categories = ["桌面端"]
+++

Multi-User Browser 是基于 Electron 的多用户并发管理桌面浏览器，每个用户拥有独立会话，并内置书签、历史、文件管理、下载管理、脚本管理与设置。

## 功能一览

- 浏览器核心：多标签页、地址栏、前进/后退/刷新、主页。
- 用户管理：CRUD、激活/停用与 `partition` 会话隔离。
- 书签管理：增删查、按用户关联与搜索；历史记录自动记录、最多 100 条、可清空、按用户隔离。
- 文件管理器：目录浏览、新建/删除/重命名，并做路径安全验证。
- 下载管理器：aria2 多线程下载，支持暂停/恢复/取消与自动分类。
- 脚本管理：UserScript 注入、GM_* API、启用/禁用与 URL 匹配。
- 设置与通知：主页、搜索引擎、深色模式、下载路径，以及实时通知铃铛与未读计数。

## 技术栈与结构

桌面框架为 Electron ^28，前端 React 18 + Ant Design 5 + Redux Toolkit，构建使用 Vite ^5 与 electron-builder ^24，存储使用 electron-store ^8（JSON 持久化），下载引擎为 aria2c（JSON-RPC），测试使用 Jest 与 Playwright。

代码分为 `src/main`（Electron 主进程、IPC handlers、preload 与 aria2/文件分类/路径校验工具）、`src/preload`（contextBridge 暴露 `electronAPI`）、`src/renderer`（React 页面、布局、组件、Redux slices 与样式）和 `src/shared`（共享常量与 JSDoc 类型）；测试位于 `tests/unit/main` 与 `tests/integration`。

## 架构与安全

渲染进程通过 `window.electronAPI.*` 调用 preload 的 `safeInvoke`，经 `ipcMain.handle` 进入各 IPC handler，再读写 electron-store 或调用 aria2 RPC；主进程还会向渲染进程推送下载进度、下载完成与通知事件。

安全设计包括：`contextIsolation: true` + `contextBridge`；`pathValidator.js` 校验所有文件操作路径位于 `homedir` 内以防路径遍历；`session.fromPartition("persist:user-<name>")` 隔离每个用户的 Cookie / LocalStorage / Cache；`sandbox: true` 限制 preload 的 Node.js 访问；`safeCall` 提供 5 秒 IPC 超时兜底。

## 快速开始

需要 Node.js >= 18。`npm install` 后可用 `npm run dev` 启动 Vite + Electron 热重载，`npm run lint` 与 `npm run test` 做检查；构建可执行 `npm run build`，或分别使用 `build:win`（Windows NSIS）、`build:mac`（macOS DMG）、`build:linux`（Linux AppImage + deb）。测试命令还包括 `test:watch` 与 `test:coverage`。

项目采用 MIT License，仓库地址：[mmmmh2o/multi-user-browser](https://github.com/mmmmh2o/multi-user-browser)
