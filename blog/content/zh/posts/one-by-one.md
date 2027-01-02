+++
title = "one_by_one：用 Flutter 把 24 个日常小工具装进一个应用"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "one_by_one"
summary = "基于 Flutter + Riverpod + GoRouter 的多工具集合应用：24 个首版工具、模块化目录结构、PowerShell 校验脚本与 GitHub Actions 构建。"
tags = ["Flutter", "Riverpod", "GoRouter"]
categories = ["移动端"]
+++

one_by_one 是一个基于 Flutter + Riverpod + GoRouter 的多工具集合应用。目前已完成项目基础骨架、首页、主题与 UI 自定义能力，并完成 24 个工具的首版。

## 24 个首版工具

尺子 `ruler`、随机数 `random_number`、骰子 `dice`、单位换算 `unit_converter`、抛硬币 `coin`、进制转换 `base_converter`、日期计算 `date_calculator`、计算器 `calculator`、BMI `bmi`、JSON 格式化 `json_formatter`、摩斯电码 `morse`、人民币大写 `rmb_uppercase`、随机字符串 `random_string`、Base64 编解码 `base64_codec`、URL 编解码 `url_codec`、文本统计 `text_stats`、文本去重排序 `text_dedup_sort`、决策助手 `decision_maker`、Unicode 编解码 `unicode_codec`、文本对比 `text_compare`、全屏时钟 `fullscreen_clock`、吃什么 `eat_what`、正则测试 `regex_tester`、调色板生成 `palette_generator`。

## 工程结构

`lib/` 按 `app/`（入口、路由、主题）、`core/`（常量、组件、Provider、服务、工具函数）、`features/`（业务模块）、`l10n/`（国际化文案）与 `models/` 组织；仓库还包含开发规范 `DEVELOPMENT_SPEC.md`、功能追踪 `FEATURE_TRACKER.md` 与 `analysis_options.yaml`。

本地脚本使用 Windows PowerShell：`scripts/bootstrap.ps1` 负责初始化依赖并执行 analyze / test，`-GeneratePlatforms` 会调用 `flutter create . --platforms=android,web` 补齐平台目录；`scripts/verify.ps1` 用于提交前校验，`-BuildAndroid` 会在校验通过后执行 debug APK 构建。

## GitHub Actions

`.github/workflows/build.yml` 包含 Artifact 清理、`flutter analyze` + `flutter test`、Android APK 构建与 Web 构建。工作流会检测平台目录：缺少 `android/` 或 `web/` 时跳过对应构建任务，但 Analyze & Test 仍会执行。

README 也提醒：本地开发配置、Android 签名文件等敏感内容已加入 `.gitignore`，公开仓库前需要确认不会误传。

仓库地址：[mmmmh2o/one_by_one](https://github.com/mmmmh2o/one_by_one)
