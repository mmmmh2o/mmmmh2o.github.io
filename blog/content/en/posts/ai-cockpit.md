+++
title = "AI Cockpit: orchestrating multiple web AI instances without API calls"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "ai-cockpit"
summary = "A multi-account web AI orchestration cockpit built on Camoufox: isolated profiles, a live browser wall, four workflow modes, and hot-reloaded adapters."
tags = ["AI", "Camoufox", "FastAPI"]
categories = ["AI Automation"]
+++

AI Cockpit is a multi-account web AI manager built on Camoufox (an anti-detection Firefox). Instead of turning web AI into an API, it lets multiple real browser instances cooperate with each other.

## Core capabilities

- Each account gets an isolated profile with a persisted login session, and a single WebUI shows live views of every browser.
- Headed mode plus the WebUI lets a human step in at any time.
- Status monitoring covers online, offline, captcha, and quota states; the same prompt can be sent to multiple platforms and compared side by side.

## Four workflow modes

- **Pipeline**: A→B→C chained execution, useful for article generation and translation review.
- **Roundtable**: multi-AI discussion for analysis and brainstorming.
- **Review Loop**: write, review, revise, review again for code review and quality checks.
- **Debate**: two sides plus a judge for decision support.

## Platforms and architecture

It currently supports ChatGPT, DeepSeek, Gemini, Doubao, and LMArena. Adding a platform only takes one adapter file implementing `BaseAdapter`, which hot-reloads.

The backend uses FastAPI + SQLite and the frontend uses React, streaming screenshots and live chats over WebSocket. Each Camoufox instance takes roughly 200–400MB of RAM.

Repository: [mmmmh2o/ai-cockpit](https://github.com/mmmmh2o/ai-cockpit)
