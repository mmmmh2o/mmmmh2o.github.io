+++
title = "游戏盈亏记录 Windows 单文件版：双击即用的本地记账工具"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "game-bill-windows"
summary = "把 Web 服务与界面打包进一个 exe 的游戏盈亏记录工具：FastAPI + SQLite + 原生前端，支持假账模式、CSV 导出与便携数据库。"
tags = ["Python", "FastAPI", "SQLite", "PyInstaller"]
categories = ["小工具"]
+++

游戏盈亏记录 Windows 单文件版是一个双击即用的本地工具：一个 exe 内置 Web 服务与界面，数据 100% 保存在本地。

## 下载与运行

exe 由 GitHub Actions 在 Windows 环境自动构建，每次 push 到 `main` 或打 tag 都会触发。打开仓库 Actions 标签页，选择最新一次成功构建，下载工件 `game-bill-windows-exe` 即可得到 `游戏盈亏记录.exe`。

把 exe 放到任意可写目录（推荐桌面或文档，不要放 Program Files），双击运行后浏览器会自动打开 `http://127.0.0.1:8000`；同一 Wi-Fi 下的手机也可以访问 `http://<电脑IP>:8000`，首次弹防火墙时点允许。

## 数据位置

默认保存在 exe 同目录的 `game_records.db`，拷走 exe 和数据库即可便携迁移；如果 exe 所在目录只读，会自动回退到 `%APPDATA%\game-bill\game_records.db`。备份就是复制这个 db 文件，删除它即卸载数据。

## 功能

- 盈亏金额（`-60万 ~ +300万` 预设与自定义）× 时长（5~30 分钟）。
- 实时汇总总盈亏、局数、时长、平均每局与每小时收益。
- 假账模式：盈利按比例折算记账（默认 ×80% 可调），亏损照实记。
- 单条删除、CSV 导出、清空全部（二次确认）。

## 技术栈

Python 3.12 + FastAPI + uvicorn + SQLite + 原生前端，使用 PyInstaller onefile 打包。

仓库地址：[mmmmh2o/game-bill-windows](https://github.com/mmmmh2o/game-bill-windows)
