+++
title = "AX1800 Pro 自编译 OpenWrt：云端构建与三个坑"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "ax1800pro-build"
summary = "京东云 AX1800 Pro 的两套 OpenWrt 云端构建预置，以及 kconfig 静默丢符号、第三方包重名、管道吞退出码三个坑。"
tags = ["OpenWrt", "GitHub Actions"]
categories = ["OpenWrt"]
+++

京东云无线宝 AX1800 Pro（设备 ID `jdcloud_re-ss-01`，IPQ6000，1GB 内存）当前运行 iStoreOS / QWRT R24.5.20。iStoreOS 官方源码没有这台机器，QWRT 又是闭源分支，所以这个仓库改为基于开源路线，在 GitHub Actions 上云端编出符合自己使用习惯的固件。

## 两套预置

- **Lean LEDE**：opkg + Lua LuCI + NSS 基础模块，适合作为稳态日常版。
- **VIKINGYFY/immortalwrt**：内核 6.18 + 更完整的 NSS 卸载，包管理换为 apk。

工作流手动触发时用下拉框选择预置，不需要改文件。

## 踩过的三个坑

1. **kconfig 静默丢符号**：不存在的符号不会报错，只会被丢弃。于是加了逐符号校验脚本，任何一项没生效就让 CI 失败。
2. **第三方包重名**：部分第三方包与 Lean 自带 feed 重名，策略是只补缺口并做撞名自检。
3. **管道吞退出码**：编译命令接管道会吞掉失败状态，于是启用 `pipefail`。

## 刷机前的留档

先用留档脚本采集分区、U-Boot 环境、MAC 与无线校准数据，再按「先 TFTP 启动内存系统验证、后 sysupgrade 写入」的顺序推进。

仓库地址：[mmmmh2o/ax1800pro-build](https://github.com/mmmmh2o/ax1800pro-build)
