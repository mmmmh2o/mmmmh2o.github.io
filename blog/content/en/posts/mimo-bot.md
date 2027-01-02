+++
title = "MiMo Bot: orchestrating web AI actions with visual workflows"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "mimo-bot"
summary = "An Electron + Playwright desktop tool for automating web AI: visual flows, variables and pipe filters, scraping, human takeover, scheduled runs, and plugins."
tags = ["Electron", "Playwright", "Vue 3"]
categories = ["AI Automation"]
+++

MiMo Bot is an Electron desktop app with a built-in browser engine that operates web AI sites (MiMo, ChatGPT, DeepSeek, and others) like a human would. It uses a visual flow editor to orchestrate multi-turn conversations and supports variables, web scraping, database storage, GitHub sync, and human takeover at any time.

## Core features

- **Built-in browser**: drives a real browser, so there are no compatibility issues.
- **Visual flow editor**: drag nodes to define conversation logic; the variable system supports template rendering and pipe filters.
- **Scraping and storage**: fetch information from web pages and store it in a database.
- **Human takeover**: pause the bot at any time, operate manually, then resume.
- **Scheduled runs**: cron-based task scheduling.
- **GitHub sync**: automatically back up conversation logs and generated code.
- **Plugin system and UI-only config**: extend nodes, tools, and AI adapters, with every setting managed through the GUI.

## Architecture

The main process lives in `electron/` (`main.js` and `preload.js`). Core logic sits in `core/`: the flow engine `engine.js`, Playwright browser control `browser-controller.js`, the variable engine `variables.js`, SQLite storage, scraping, GitHub sync via simple-git, scheduling via node-cron, settings, plus `adapters/` and `plugins/`. The renderer is Vue 3 with 6 main pages.

The stack is Electron 30+, Playwright, Vue 3 + Vite + Element Plus, vue-flow, better-sqlite3, Pinia, node-cron, and simple-git. Repository docs cover quickstart, architecture, development conventions, all 13 built-in node types, AI adapters, plugins, database schema, variables, and the IPC API.

## Quick start

Install dependencies and Playwright Chromium, then run in dev mode. Configure the MiMo URL under Settings → Browser, click "open browser to log in", sign in manually and save cookies, then drag nodes in the flow editor and run.

The project is MIT licensed: [mmmmh2o/mimo-bot](https://github.com/mmmmh2o/mimo-bot)
