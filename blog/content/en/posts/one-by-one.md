+++
title = "one_by_one: putting 24 everyday tools into one Flutter app"
date = 2027-01-01T00:00:00+08:00
draft = false
project = "one_by_one"
summary = "A multi-tool collection built with Flutter + Riverpod + GoRouter: 24 first-version tools, a modular layout, PowerShell verification scripts, and GitHub Actions builds."
tags = ["Flutter", "Riverpod", "GoRouter"]
categories = ["Mobile"]
+++

one_by_one is a multi-tool collection built with Flutter + Riverpod + GoRouter. The base skeleton, home page, themes, and UI customization are done, along with first versions of 24 tools.

## The 24 tools

Ruler `ruler`, random number `random_number`, dice `dice`, unit converter `unit_converter`, coin flip `coin`, base converter `base_converter`, date calculator `date_calculator`, calculator `calculator`, BMI `bmi`, JSON formatter `json_formatter`, Morse code `morse`, RMB uppercase `rmb_uppercase`, random string `random_string`, Base64 codec `base64_codec`, URL codec `url_codec`, text stats `text_stats`, text dedup and sort `text_dedup_sort`, decision maker `decision_maker`, Unicode codec `unicode_codec`, text compare `text_compare`, fullscreen clock `fullscreen_clock`, what to eat `eat_what`, regex tester `regex_tester`, and palette generator `palette_generator`.

## Project layout

`lib/` is organized into `app/` (entry, router, theme), `core/` (constants, widgets, providers, services, utilities), `features/` (feature modules), `l10n/` (localization), and `models/`. The repo also includes `DEVELOPMENT_SPEC.md`, `FEATURE_TRACKER.md`, and `analysis_options.yaml`.

Local scripts are Windows PowerShell: `scripts/bootstrap.ps1` sets up dependencies and runs analyze / test, and `-GeneratePlatforms` invokes `flutter create . --platforms=android,web` to generate platform directories. `scripts/verify.ps1` is a pre-commit check, and `-BuildAndroid` runs a debug APK build after checks pass.

## GitHub Actions

`.github/workflows/build.yml` cleans artifacts, runs `flutter analyze` + `flutter test`, builds an Android APK, and builds for web. The workflow detects platform directories: if `android/` or `web/` is missing, that build job is skipped while Analyze & Test still runs.

The README also notes that local development config and Android signing files are in `.gitignore`, and should be checked before making a repository public.

Repository: [mmmmh2o/one_by_one](https://github.com/mmmmh2o/one_by_one)
