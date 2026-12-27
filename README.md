# Saitama Project

Local-first PWA home coach with **Progress & Insights Dashboard**, **cPanel Node.js Cross-Device Sync**, **Rust → WebAssembly** 3D biomechanics engine, and locally bundled **MediaPipe Pose Landmarker Full** (`@mediapipe/tasks-vision@1.5.0`).

## Deploy on cPanel Directly from `main` (Setup Node.js App)

`server.cjs` uses **zero external npm packages** (100% Node.js built-ins) and serves prebuilt `dist/` + the PIN-protected `/api/*` sync database (`data/saitama-state.json`).

1. **cPanel → Git Version Control:**
   - Clone `https://github.com/ahmadhafi/Saitama-Coach.git` into `repositories/Saitama-Coach` on branch **`main`**.
2. **cPanel → Setup Node.js App → Create Application:**
   - **Node.js version:** `20.x` or `22.x` (18+ supported)
   - **Application mode:** `Production`
   - **Application root:** `repositories/Saitama-Coach`
   - **Application URL:** your domain (e.g., `yourdomain.com`)
   - **Application startup file:** `server.cjs`
   - Click **Create** (no `npm install` needed on cPanel — `server.cjs` has zero runtime dependencies and `dist/` is already built on `main`).
3. **cPanel → SSL/TLS Status:** ensure your domain has a green AutoSSL padlock (required by Android Chrome for camera access).
4. **Open `https://yourdomain.com/` → Settings:** create your 4+ character personal **Sync PIN** once, then sign in with the same PIN on both your Android phone and laptop.

To update later: **Git Version Control → Manage → Pull or Deploy → Update from Remote**, then click **Restart** in **Setup Node.js App**.

## Local Development Commands

```bash
npm install         # Dev/build dependencies
npm test            # Vitest unit tests (30 tests)
npm run typecheck   # Strict tsc --noEmit
npm run build       # Bundles MediaPipe Full + builds dist/
npm start           # Runs server.cjs locally on http://localhost:3000
```
