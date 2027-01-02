+++
title = "Sonorelay：局域网双向音频流转"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "sonorelay"
summary = "基于 SonoBus 二次开发的局域网音频流转软件：Flutter 重写 iOS 风格手机端 UI，支持设备间双向音频、局域网自动发现与 Web 控制面板。"
tags = ["Flutter", "SonoBus", "Audio"]
categories = ["移动端"]
+++

Sonorelay 是基于 SonoBus 二次开发的局域网音频流转软件，目标是让手机与电脑之间双向互传音频；手机端界面用 Flutter 重写为 iOS 风格。

## 主要特性

- iOS 风格手机端：毛玻璃卡片、底部 TabBar、大标题导航。
- 双向音频流转：设备 A 播放，设备 B 音箱输出。
- 同一 Wi-Fi 下局域网自动发现，设备一键连接。
- 输出音量滑块，以及发送 / 接收静音控制。
- 设置项覆盖设备名、主题、语言、字体、自动连接、后台播放、网络信息与数据管理。
- 浏览器可访问 `:8080` 的 Web 控制面板进行远程控制。

## 安装与开发

Android 版可下载 Releases 中的 APK；Linux 安装说明在 README 中仍为待补充。开发时执行 `flutter pub get`，再运行 `flutter run`。

## 版本与许可

README 当前记录的版本为 1.0.0，是首个版本，主要是 Flutter 手机端 UI 壳子（iOS 风格）。项目基于 [SonoBus](https://github.com/sonosaurus/sonobus)（GPL-3.0）二次开发：UI 层为全新编写的 Flutter 代码，音频引擎沿用 SonoBus 的 AOO 协议（GPL-3.0）。

仓库地址：[mmmmh2o/sonorelay](https://github.com/mmmmh2o/sonorelay)
