+++
title = "Sonorelay: bidirectional audio streaming over the local network"
date = 2027-01-02T00:00:00+08:00
draft = false
project = "sonorelay"
summary = "A LAN audio streaming app forked from SonoBus, with an iOS-style mobile UI rewritten in Flutter, bidirectional audio between devices, automatic LAN discovery, and a web control panel."
tags = ["Flutter", "SonoBus", "Audio"]
categories = ["Mobile"]
+++

Sonorelay is a LAN audio streaming app forked from SonoBus, designed to move audio bidirectionally between phones and computers. Its mobile interface is rewritten in Flutter with an iOS-style look.

## Main features

- iOS-style mobile UI: frosted-glass cards, a bottom TabBar, and large-title navigation.
- Bidirectional audio streaming: play on device A and output through device B's speaker.
- Automatic LAN discovery on the same Wi-Fi, with one-tap connection.
- Output volume slider plus send / receive mute controls.
- Settings for device name, theme, language, font, auto-connect, background playback, network information, and data management.
- A web control panel on `:8080` for remote control from a browser.

## Installation and development

The Android APK is available from Releases; the Linux installation instructions are still marked as to-be-added in the README. For development, run `flutter pub get` and then `flutter run`.

## Version and license

The README lists version 1.0.0, the first release, focused on the Flutter mobile UI shell in iOS style. The project is based on [SonoBus](https://github.com/sonosaurus/sonobus) (GPL-3.0): the UI layer is newly written in Flutter, while the audio engine continues to use SonoBus's AOO protocol (GPL-3.0).

Repository: [mmmmh2o/sonorelay](https://github.com/mmmmh2o/sonorelay)
