+++
title = "Game Bill Windows: a single-exe local profit and loss tracker"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "game-bill-windows"
summary = "A single-exe game profit and loss tracker with an embedded web server and UI: FastAPI + SQLite + native frontend, with an adjusted-bookkeeping mode, CSV export, and a portable database."
tags = ["Python", "FastAPI", "SQLite", "PyInstaller"]
categories = ["Utilities"]
+++

Game Bill for Windows is a local tool that runs from a single executable: the exe contains both a web server and the interface, and all data stays local.

## Download and run

The exe is built automatically on Windows by GitHub Actions on every push to `main` or tag. Open the repository's Actions tab, pick the latest successful build, and download the `game-bill-windows-exe` artifact to get `游戏盈亏记录.exe`.

Put the exe in any writable directory (Desktop or Documents is recommended; avoid Program Files). Double-click it and the browser opens `http://127.0.0.1:8000` automatically. Phones on the same Wi-Fi can also open `http://<computer-ip>:8000`; allow it in the firewall prompt on first run.

## Where data lives

By default the database is `game_records.db` next to the exe, so copying the exe and database together keeps everything portable. If the exe directory is read-only, it falls back to `%APPDATA%\game-bill\game_records.db`. To back up, copy that db file; deleting it removes the data.

## Features

- Profit/loss amounts (`-60万 ~ +300万` presets plus custom values) × duration (5–30 minutes).
- Live summary of total profit/loss, number of rounds, duration, average per round, and hourly earnings.
- Adjusted-bookkeeping mode: winnings are recorded at a configurable ratio (default ×80%), while losses are recorded as-is.
- Delete individual records, export CSV, and clear all data with a second confirmation.

## Tech stack

Python 3.12 + FastAPI + uvicorn + SQLite + a native frontend, packaged as a PyInstaller onefile executable.

Repository: [mmmmh2o/game-bill-windows](https://github.com/mmmmh2o/game-bill-windows)
