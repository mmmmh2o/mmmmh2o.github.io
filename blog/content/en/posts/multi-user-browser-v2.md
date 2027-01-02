+++
title = "Multi-User Browser v2: moving from webview to BrowserView"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "multi-user-browser-v2"
summary = "A multi-user desktop browser rewritten on Electron BrowserView, and what changed from v1 in rendering, teardown, new-window interception, and container isolation."
tags = ["Electron", "BrowserView"]
categories = ["Desktop"]
+++

Multi-User Browser v2 is a multi-user concurrent desktop browser built on Electron BrowserView. v2 is a full rewrite, with each container isolated through a session partition.

## What changed from v1 to v2

- Rendering moved from the `<webview>` tag to BrowserView in its own process, bringing performance closer to native and making teardown complete.
- New-window interception moved from multiple fallbacks to a single `setWindowOpenHandler`.
- Container isolation uses `session.fromPartition()`.

## Features and architecture

Features include bookmarks, history, script management, downloads, a file manager, and a network proxy. The renderer's `Browser.jsx` is UI only and calls the main-process BrowserView manager over IPC.

Repository: [mmmmh2o/multi-user-browser-v2](https://github.com/mmmmh2o/multi-user-browser-v2)
