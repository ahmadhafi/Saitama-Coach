# Saitama Project

Local-first PWA home coach built with Vite, TypeScript, Vanilla CSS, IndexedDB, Web Speech API, and locally bundled MediaPipe Pose Landmarker (`@mediapipe/tasks-vision@1.5.0`). Zero backend and zero runtime CDN requests.

## Commands

```bash
npm install               # Installs approved dependencies
npm run setup:mediapipe   # Copies WASM runtime & downloads pose_landmarker_lite.task locally
npm test                  # Runs Vitest unit tests (geometry, CV analyzers, progression, GPX, ICS)
npm run typecheck         # Runs strict tsc --noEmit
npm run build             # Builds portable relative-path bundle into dist/
npm run package:cpanel    # Creates saitama-cpanel-deploy.zip (includes .htaccess at root)
```

## Deploy to cPanel

1. Open **cPanel -> File Manager**.
2. Upload `saitama-cpanel-deploy.zip` into `public_html/` (or any subdomain / subfolder, e.g. `public_html/coach/`).
3. Right-click `saitama-cpanel-deploy.zip` -> **Extract**.
4. Ensure **Show Hidden Files (dotfiles)** is enabled in File Manager Settings and confirm `.htaccess` is extracted alongside `index.html`, `manifest.webmanifest`, `sw.js`, `assets/`, `icons/`, and `mediapipe/`.
5. Confirm **AutoSSL / HTTPS** is active on the domain (Android Chrome requires HTTPS for camera access). `.htaccess` automatically redirects HTTP to HTTPS on non-localhost hosts and sets `application/wasm`, `application/octet-stream` (`.task`), `application/manifest+json`, and `text/calendar` MIME headers.
6. Delete the uploaded `.zip` file from the server after extraction.

## Features Included

- **Lead by Example Form Coach:** Before counting reps on any camera exercise, displays an animated skeletal demonstration, counted vs. rejected rules, camera setup placement, and honest camera limitation disclosures. Toggleable target guide (`Guide: On/Off`) runs alongside active camera sets.
- **Strict 7-Exercise Camera Analysis:** Bodyweight Squat, Push-up, Sit-up, Goblet Squat, Reverse Lunge (per-leg L/R counting), Romanian Deadlift, and Overhead Press. Incomplete ROM or major form errors are never counted and trigger red joint highlights + spoken corrective cues via Web Speech API.
- **Debug Overlay & Simulator:** Shows skeleton, live angles, phase, FPS/inference latency, delegate (`GPU`/`CPU`), and deterministic simulation triggers (`Sim Good Rep`, `Sim Shallow Rep`, `Sim Torso Collapse`, etc.) for bench testing.
- **Explicit Manual / Timer Fallbacks:** Floor Press, One-Arm Row, Weighted Glute Bridge, Plank (countdown timer), and Dead Bug state clearly why monocular camera analysis is omitted.
- **2027 Training Engine:** Starts Mon 4 Jan 2027 after baseline test. Mon Strength A, Tue Easy Run, Wed Strength B, Thu Quality Run (Strides -> Intervals -> Tempo), Sat Long Run (`3-6 -> 6-10 -> 8-12 -> 10-14 km`, Week 52 `10 km` goal test), Fri/Sun Rest. Double progression (`1.25 kg` default jump, `20 kg` DB cap), 4th-week `-33%` deload, Saitama finisher ramp (`50% -> 40 -> 60 -> 80 -> 100`), GPX import + manual running log, 10-min minimum mode, fasting/illness reduced mode, 2-miss week repeat rule, `.ics` calendar export with `VALARM`, and plain-text Sunday shareable report.
