+++
title = "CarDesktop：用 Kotlin + Jetpack Compose 写一个通用车机桌面"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "CarDesktop"
summary = "通用 Android 车机 / 平板 Launcher 的功能清单、模块结构、技术栈，以及面向驾驶安全的大触摸目标和深色配色规范。"
tags = ["Android", "Kotlin", "Jetpack Compose", "Launcher"]
categories = ["移动端"]
+++

CarDesktop 是一个使用 Kotlin + Jetpack Compose 构建的通用 Android Launcher，车机风格设计，平板也能用。它不依赖汽车硬件，任何 Android 设备都可以设置为默认桌面。

## 已实现的功能

- 注册为系统 HOME 桌面，支持开机自启（`BootReceiver`）与应用安装 / 卸载 / 更新监听。
- 强制横屏 + 沉浸式全屏，主屏提供常用应用快捷入口、Dock 栏（底部固定应用 + 全部应用 / 设置入口）与快捷操作栏（导航、音乐、电话、相机）。
- 应用抽屉显示所有已安装应用并支持搜索；桌面包含实时时钟与日期 Widget、天气 Widget（目前为占位）。
- 深色车机风格 UI，触摸目标最小 64dp。

## 项目结构与技术栈

代码按 `data`（模型与已安装应用数据源）、`ui`（主题、主屏、应用抽屉、设置、Widget 与 Dock 栏）、`receiver`（开机广播与应用变更监听）拆分。

技术栈为 Kotlin 1.9.22、Jetpack Compose（BOM 2024.01）、Material 3、ViewModel 2.7.0、Coroutines 与 Navigation 2.7.6；构建环境需要 JDK 17、Android SDK 34，最低支持 Android 8.0（API 26）。模拟器建议使用 10.1 寸平板（1920×1200，横屏）。

## 面向驾驶安全的设计规范

配色采用科技蓝 `#00E5FF`、活力橙 `#FF6D00`、深黑蓝背景 `#0A0E14` 与深色卡片 `#141B26`；字号标题 20sp、正文 16sp（最小 14sp），触摸目标不小于 64dp × 64dp。设计上强调行驶中禁止复杂交互、大按钮大字、深色主题以及限制每屏信息密度。

后续计划包括天气 API 接入、OBD 车辆数据读取、音乐播放器控件、主题与壁纸自定义、AppWidget、语音控制以及日夜模式自动切换。

项目采用 MIT License，仓库地址：[mmmmh2o/CarDesktop](https://github.com/mmmmh2o/CarDesktop)
