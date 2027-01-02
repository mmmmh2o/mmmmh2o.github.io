+++
title = "Agent King: launching parallel agents from a single sentence"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "agent-king"
summary = "A fully automated AI development scheduler: split an idea into tasks, run parallel agents in tmux sessions, and monitor them through a live WebSocket dashboard with alerts."
tags = ["AI", "TypeScript", "Multi-Agent", "tmux"]
categories = ["AI Automation"]
+++

Agent King is a fully automated AI development scheduling platform built around one idea: describe what you want in a sentence, and multiple agents develop it in parallel. The platform splits the idea into tasks, schedules workers, and shows progress and errors in a web dashboard.

## Quick start

Requirements: Node.js >= 20, tmux >= 3.0, Claude Code or OpenCode available in PATH, and an OpenAI API key for task splitting.

```bash
npm install && npm run build
node dist/index.js run "做一个能自动记账的 Telegram bot"
```

Open `http://localhost:3456` after starting to see the web monitoring dashboard.

## Commands and options

- `run "idea"`: start fully automated development from one sentence; `split "idea"`: split tasks without running them; `serve`: start only the web dashboard; `status`: show current task status; `stop`: stop all workers.
- Options: `--workers N` (default 3), `--dir path` (default current directory), `--model name` (default `claude`), `--port N` (default 3456).
- Environment variables: `OPENAI_API_KEY` for task splitting; `OPENAI_BASE_URL` to customize the API endpoint; `LLM_MODEL` (default `gpt-4o-mini`); `WORKER_MODEL` (default `claude`); `AGENT_KING_PORT` (default 3456).

## Architecture

The idea goes to a Task Splitter (LLM) that writes `tasks.json`. A Scheduler loops every 5 seconds, reads the task file, and assigns work to idle Workers running in tmux sessions. A Monitor polls every 30 seconds for anomaly detection and alerts. The Hooks Receiver writes events to `events.jsonl`, which are pushed over WebSocket to the dashboard.

## Web dashboard

The dashboard shows overall progress (completed / in progress / pending / failed), worker status (idle / busy / error), a live task list, a real-time event stream, and an alert banner.

Licensed under MIT. Repository: [mmmmh2o/agent-king](https://github.com/mmmmh2o/agent-king)
