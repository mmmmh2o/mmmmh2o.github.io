+++
title = "Self-building OpenWrt for the AX1800 Pro: cloud builds and three pitfalls"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "ax1800pro-build"
summary = "Two OpenWrt cloud-build presets for the JD Cloud AX1800 Pro, plus three pitfalls: silently dropped kconfig symbols, duplicate packages, and piped exit codes."
tags = ["OpenWrt", "GitHub Actions"]
categories = ["OpenWrt"]
+++

The JD Cloud AX1800 Pro (device ID `jdcloud_re-ss-01`, IPQ6000, 1GB RAM) currently runs iStoreOS / QWRT R24.5.20. iStoreOS's official source has no support for this device and QWRT is a closed-source branch, so this repository builds a firmware tailored to my setup from open-source trees in the cloud with GitHub Actions.

## Two presets

- **Lean LEDE**: opkg + Lua LuCI + base NSS modules, the stable daily driver.
- **VIKINGYFY/immortalwrt**: kernel 6.18 + fuller NSS offload, with apk as the package manager.

Pick one from the dropdown when triggering the workflow manually; no files need to be edited.

## Three pitfalls

1. **kconfig silently drops symbols**: unknown symbols are discarded without an error. A script now verifies every symbol and fails CI if one does not stick.
2. **Duplicate third-party packages**: some third-party packages collide with packages already in Lean's own feed, so only missing ones are copied with a duplicate check.
3. **Pipes swallow exit codes**: piping the build command hides failures, so `pipefail` is enabled.

## Before flashing

A script records partitions, the U-Boot environment, MAC addresses, and wireless calibration data first. The upgrade path is to boot an in-memory system over TFTP and verify it, then write with sysupgrade.

Repository: [mmmmh2o/ax1800pro-build](https://github.com/mmmmh2o/ax1800pro-build)
