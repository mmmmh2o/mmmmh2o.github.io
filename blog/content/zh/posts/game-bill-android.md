+++
title = "游戏盈亏记录 Android 版：把 Python 服务跑进手机"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "game-bill-windows"
summary = "用 Chaquopy 在 Android 里运行 starlette + uvicorn 服务，WebView 加载本地界面；数据库放在 App 私有目录，同一 Wi-Fi 下电脑也能访问。"
tags = ["Android", "Chaquopy", "Python", "WebView"]
categories = ["移动端"]
+++

游戏盈亏记录 Android 版把 Python 服务真正跑在手机里：内置 Web 服务（starlette + uvicorn）与 WebView 界面，数据保存在手机本地。

## 功能

与 Windows 版一致：盈亏金额（`-60万 ~ +300万` 预设与自定义）× 时长（5~30 分钟）；实时汇总总盈亏、局数、时长、平均每局与每小时收益；假账模式（盈利 ×80% 记账可调、亏损照实记，并用 localStorage 记忆）；单条删除、CSV 导出与清空全部。

## 构建

需要 JDK 17、Android SDK（compileSdk 34），以及 `buildPython = python3.12`；执行 `./gradlew assembleDebug`，产物在 `app/build/outputs/apk/debug/app-debug.apk`。

## 架构

- `MainActivity` 通过 Chaquopy 15（Python 3.8）启动 Python，后台线程运行 `server.start_server()`，uvicorn 绑定 `0.0.0.0:8000`，WebView 加载 `http://127.0.0.1:8000`。
- `app/src/main/python/` 下包含 `app.py`（starlette 后端）、`index.html`（前端界面）与 `server.py`（启动器，将数据库重定向到 App 私有目录）。
- 没有使用 FastAPI/pydantic 的原因：pydantic-core 是 Rust 扩展，PyPI 上没有 Android arm64 轮子，Chaquopy 无法安装；后端因此改为纯 starlette 路由加手写 JSON 校验，行为与 FastAPI 版一致。
- 数据库位于 App 私有目录 `getFilesDir()/game_records.db`，随应用卸载删除；服务绑定 `0.0.0.0`，同一 Wi-Fi 下电脑也可以访问 `http://<手机IP>:8000`。

仓库地址：[mmmmh2o/game-bill-android](https://github.com/mmmmh2o/game-bill-android)
