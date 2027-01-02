+++
title = "Game Bill Android: running a Python server inside the phone"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "game-bill-windows"
summary = "An Android app that runs a starlette + uvicorn server through Chaquopy and loads the UI in a WebView; the database lives in app-private storage and computers on the same Wi-Fi can connect."
tags = ["Android", "Chaquopy", "Python", "WebView"]
categories = ["Mobile"]
+++

The Android version of Game Bill actually runs a Python server inside the phone: it embeds a web server (starlette + uvicorn) and a WebView interface, with data stored locally on the device.

## Features

The features match the Windows version: profit/loss amounts (`-60万 ~ +300万` presets plus custom values) × duration (5–30 minutes); live summary of total profit/loss, rounds, duration, average per round, and hourly earnings; adjusted-bookkeeping mode (winnings recorded at a configurable ×80%, losses as-is, remembered via localStorage); delete individual records, export CSV, and clear all data.

## Build

Requirements: JDK 17, Android SDK (compileSdk 34), and `buildPython = python3.12`. Run `./gradlew assembleDebug`; the output is `app/build/outputs/apk/debug/app-debug.apk`.

## Architecture

- `MainActivity` starts Python through Chaquopy 15 (Python 3.8); a background thread runs `server.start_server()`, uvicorn binds `0.0.0.0:8000`, and the WebView loads `http://127.0.0.1:8000`.
- `app/src/main/python/` contains `app.py` (starlette backend), `index.html` (frontend), and `server.py` (launcher that redirects the database into app-private storage).
- Why not FastAPI/pydantic? pydantic-core is a Rust extension with no Android arm64 wheels on PyPI, so Chaquopy cannot install it. The backend therefore uses plain starlette routes with hand-written JSON validation, matching the behavior of the FastAPI version.
- The database lives at `getFilesDir()/game_records.db` in app-private storage and is removed when the app is uninstalled. The server binds `0.0.0.0`, so a computer on the same Wi-Fi can also open `http://<phone-ip>:8000`.

Repository: [mmmmh2o/game-bill-android](https://github.com/mmmmh2o/game-bill-android)
