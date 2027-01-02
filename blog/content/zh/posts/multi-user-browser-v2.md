+++
title = "Multi-User Browser v2：从 webview 迁到 BrowserView"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "multi-user-browser-v2"
summary = "基于 Electron BrowserView 重写的多用户并发桌面浏览器，以及 v1 到 v2 在渲染、销毁、新窗口拦截和容器隔离上的变化。"
tags = ["Electron", "BrowserView"]
categories = ["桌面端"]
+++

Multi-User Browser v2 是基于 Electron BrowserView 的多用户并发管理桌面浏览器，v2 做了全面重写，每个容器通过 session partition 隔离。

## v1 到 v2 的变化

- 渲染方式从 `<webview>` 标签换成独立进程的 BrowserView，性能更接近原生，销毁也更彻底。
- 新窗口拦截从多层 fallback 改为 `setWindowOpenHandler` 统一处理。
- 容器隔离改用 `session.fromPartition()`。

## 功能与架构

功能上包含书签、历史、脚本管理、下载、文件管理与网络代理。渲染层 `Browser.jsx` 只负责 UI，通过 IPC 调用主进程的 BrowserView 管理器。

仓库地址：[mmmmh2o/multi-user-browser-v2](https://github.com/mmmmh2o/multi-user-browser-v2)
