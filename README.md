# Saitama Project

Local-first PWA home coach built with Vite, TypeScript, Vanilla CSS, IndexedDB, Web Speech API, a zero-dependency **Rust → WebAssembly** 3D biomechanics engine, and locally bundled **MediaPipe Pose Landmarker Full** (`@mediapipe/tasks-vision@1.5.0`). Zero backend and zero runtime CDN requests.

## Commands

```bash
npm install               # Installs dependencies
npm test                  # Runs Vitest unit tests (geometry, CV analyzers, progression, GPX, ICS)
npm run typecheck         # Runs strict tsc --noEmit
npm run build             # Copies MediaPipe Full model/WASM + builds dist/ for cPanel
```

To rebuild the Rust WASM biomechanics module:
```bash
cargo test --manifest-path rust/pose-biomechanics/Cargo.toml
cargo build --release --target wasm32-unknown-unknown --manifest-path rust/pose-biomechanics/Cargo.toml
cp rust/pose-biomechanics/target/wasm32-unknown-unknown/release/pose_biomechanics.wasm public/wasm/pose_biomechanics.wasm
```

## Deploy to cPanel Directly from `main`

Prebuilt production files live in `dist/` on `main`, and `.cpanel.yml` deploys `dist/` directly into `/home/coachsai/public_html/` (no Node.js required on cPanel):

1. Open **cPanel → Git Version Control → Manage** (`Saitama-Coach`).
2. Set **Checked-Out Branch** to **`main`** → click **Update**.
3. Open **Pull or Deploy** → click **Update from Remote** → click **Deploy HEAD Commit**.
4. Ensure **SSL/TLS Status** shows a green certificate (Android Chrome requires HTTPS for camera access).
