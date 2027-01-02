+++
title = "Multi-User Browser: an Electron desktop browser for concurrent users"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "multi-user-browser-v2"
summary = "An Electron multi-user desktop browser with isolated sessions, bookmarks, history, file management, aria2 downloads, UserScript injection, and path-safety checks."
tags = ["Electron", "React", "aria2", "UserScript"]
categories = ["Desktop"]
+++

Multi-User Browser is an Electron-based desktop browser for managing multiple users concurrently. Each user gets an isolated session, and the app bundles bookmarks, history, a file manager, download management, script management, and settings.

## Feature overview

- Browser core: multiple tabs, address bar, back/forward/refresh, and a home page.
- User management: CRUD, activate/deactivate, and `partition` session isolation.
- Bookmarks: create, delete, search, and per-user association. History is recorded automatically, capped at 100 entries, clearable, and isolated per user.
- File manager: directory browsing, create/delete/rename, and path safety validation.
- Download manager: aria2 multi-threaded downloads with pause/resume/cancel and automatic categorization.
- Script manager: UserScript injection, GM_* APIs, enable/disable, and URL matching.
- Settings and notifications: home page, search engine, dark mode, download path, plus a live notification bell with unread count.

## Tech stack and layout

The desktop framework is Electron ^28; the frontend uses React 18 + Ant Design 5 + Redux Toolkit; builds use Vite ^5 and electron-builder ^24; persistence uses electron-store ^8 (JSON); downloads use aria2c over JSON-RPC; tests use Jest and Playwright.

The code is split into `src/main` (Electron main process, IPC handlers, preload, and aria2/file classification/path validation utilities), `src/preload` (contextBridge exposing `electronAPI`), `src/renderer` (React pages, layouts, components, Redux slices, and styles), and `src/shared` (shared constants and JSDoc types). Tests live in `tests/unit/main` and `tests/integration`.

## Architecture and security

The renderer calls `window.electronAPI.*`, which goes through the preload's `safeInvoke` and `ipcMain.handle` into the IPC handlers, then reads or writes electron-store or calls aria2 RPC. The main process pushes download progress, download completion, and notification events back to the renderer.

Security measures include `contextIsolation: true` + `contextBridge`; `pathValidator.js` checks that every file operation stays inside `homedir` to prevent path traversal; `session.fromPartition("persist:user-<name>")` isolates each user's cookies, LocalStorage, and cache; `sandbox: true` limits preload's Node.js access; and `safeCall` adds a 5-second IPC timeout fallback.

## Quick start

Node.js >= 18 is required. After `npm install`, use `npm run dev` for Vite + Electron hot reload, and `npm run lint` / `npm run test` for checks. Build with `npm run build`, or use `build:win` (Windows NSIS), `build:mac` (macOS DMG), and `build:linux` (Linux AppImage + deb). Test commands also include `test:watch` and `test:coverage`.

Licensed under MIT. Repository: [mmmmh2o/multi-user-browser](https://github.com/mmmmh2o/multi-user-browser)
