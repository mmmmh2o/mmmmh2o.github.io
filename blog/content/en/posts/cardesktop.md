+++
title = "CarDesktop: a universal car launcher built with Kotlin and Jetpack Compose"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "CarDesktop"
summary = "Features, module layout, and tech stack of a universal Android car / tablet launcher, plus its driver-safety design rules for large touch targets and dark colors."
tags = ["Android", "Kotlin", "Jetpack Compose", "Launcher"]
categories = ["Mobile"]
+++

CarDesktop is a universal Android Launcher built with Kotlin + Jetpack Compose. It has a car head-unit style and works on tablets too. It does not depend on automotive hardware, and any Android device can set it as the default home app.

## What is implemented

- Registers as the system HOME launcher, supports boot start (`BootReceiver`), and listens for app installs, uninstalls, and updates.
- Forces landscape + immersive full screen. The home screen provides quick shortcuts, a Dock bar (pinned apps plus an all-apps / settings entry), and a quick action bar (navigation, music, phone, camera).
- The app drawer lists every installed app with search. Widgets include a live clock and date plus a weather placeholder.
- Dark car-style UI with touch targets of at least 64dp.

## Structure and stack

The code is split into `data` (models and installed-app repository), `ui` (theme, home screen, app drawer, settings, widgets, and Dock), and `receiver` (boot and app-change receivers).

The stack is Kotlin 1.9.22, Jetpack Compose (BOM 2024.01), Material 3, ViewModel 2.7.0, Coroutines, and Navigation 2.7.6. Building requires JDK 17 and Android SDK 34, with a minimum of Android 8.0 (API 26). A 10.1-inch tablet emulator (1920×1200, landscape) is recommended for testing.

## Driver-safety design rules

The palette uses tech blue `#00E5FF`, vivid orange `#FF6D00`, deep black-blue `#0A0E14`, and dark cards `#141B26`. Titles are 20sp, body text 16sp (minimum 14sp), and touch targets are at least 64dp × 64dp. The design calls for no complex interaction while driving, large buttons and text, a dark theme, and limited information density per screen.

Planned work includes a weather API, optional OBD vehicle data, music player controls, theme and wallpaper customization, AppWidget support, voice control, and automatic day/night switching.

The project is MIT licensed: [mmmmh2o/CarDesktop](https://github.com/mmmmh2o/CarDesktop)
