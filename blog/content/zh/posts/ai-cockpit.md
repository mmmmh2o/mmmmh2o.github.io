+++
title = "AI Cockpit：不转 API，让多个 AI 网页实例协同工作"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "ai-cockpit"
summary = "基于 Camoufox 的多账号网页 AI 协同指挥台：独立 Profile、可视化浏览器墙、四种工作流与适配器热加载。"
tags = ["AI", "Camoufox", "FastAPI"]
categories = ["AI 自动化"]
+++

AI Cockpit 是基于 Camoufox（反检测 Firefox）的多账号网页 AI 管理工具。它的理念不是把网页 AI 转成 API，而是让多个真实浏览器实例互相配合、协同工作。

## 核心能力

- 每个账号使用独立 Profile 并持久化登录态，一个 WebUI 就能看到所有浏览器的实时画面。
- 有头模式配合 WebUI，让人随时可以介入操作。
- 状态监控覆盖在线、掉线、验证码与额度；同一 prompt 可以并发发送到多个平台并排对比。

## 四种工作流

- **Pipeline**：A→B→C 链式执行，适合文章生成、翻译校对。
- **Roundtable**：多 AI 圆桌讨论，适合多角度分析与头脑风暴。
- **Review Loop**：写→审→改→审循环，适合代码审核与质量把关。
- **Debate**：正反方加评委，适合观点碰撞与决策辅助。

## 平台与架构

目前已支持 ChatGPT、DeepSeek、Gemini、豆包和 LMArena。新平台只需实现 `BaseAdapter` 写一个适配器文件即可热加载。

后端是 FastAPI + SQLite，前端是 React，通过 WebSocket 推送截图流与实时对话；每个 Camoufox 实例大约占用 200–400MB 内存。

仓库地址：[mmmmh2o/ai-cockpit](https://github.com/mmmmh2o/ai-cockpit)
