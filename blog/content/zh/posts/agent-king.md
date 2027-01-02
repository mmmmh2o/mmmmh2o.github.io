+++
title = "Agent King：一句话启动多 Agent 并行开发"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "agent-king"
summary = "全自动 AI 开发调度平台：一句话拆解任务，Scheduler 调度 tmux Worker 并行开发，带 Monitor 异常告警与 WebSocket 实时面板。"
tags = ["AI", "TypeScript", "Multi-Agent", "tmux"]
categories = ["AI 自动化"]
+++

Agent King 是一个全自动化 AI 开发调度平台，目标是“一句话启动，多 Agent 并行开发”：用户只需描述想法，平台负责任务拆分、调度 Worker 执行，并通过 Web 面板展示进度与异常。

## 快速开始

运行需要 Node.js >= 20、tmux >= 3.0，PATH 中可用的 Claude Code 或 OpenCode，以及用于任务拆分的 OpenAI API Key。

```bash
npm install && npm run build
node dist/index.js run "做一个能自动记账的 Telegram bot"
```

启动后访问 `http://localhost:3456` 打开 Web 监控面板。

## 命令与选项

- `run "想法"`：一句话启动全自动开发；`split "想法"`：只拆分任务，不执行；`serve`：仅启动 Web 监控面板；`status`：查看当前任务状态；`stop`：停止所有 Worker。
- 常用选项：`--workers N`（默认 3）、`--dir path`（默认当前目录）、`--model name`（默认 `claude`）、`--port N`（默认 3456）。
- 环境变量：`OPENAI_API_KEY` 用于任务拆分；`OPENAI_BASE_URL` 可自定义 API 端点；`LLM_MODEL` 默认 `gpt-4o-mini`；`WORKER_MODEL` 默认 `claude`；`AGENT_KING_PORT` 默认 3456。

## 架构

想法先交给 Task Splitter（LLM）生成 `tasks.json`；Scheduler 每 5 秒循环读取任务并分配给空闲 Worker（运行在 tmux session 中）；Monitor 每 30 秒轮询做异常检测并告警；Hooks Receiver 将事件写入 `events.jsonl`，再通过 WebSocket 推送到 Dashboard。

## Web 面板

面板展示总体进度（完成 / 进行中 / 待执行 / 失败）、Worker 状态（空闲 / 忙碌 / 错误）、实时任务列表、实时事件流与异常告警横幅。

项目采用 MIT License，仓库地址：[mmmmh2o/agent-king](https://github.com/mmmmh2o/agent-king)
