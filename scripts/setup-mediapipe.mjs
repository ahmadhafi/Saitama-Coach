import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const wasmSrcDir = path.join(rootDir, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const wasmDestDir = path.join(rootDir, 'public', 'mediapipe', 'wasm');
const modelDestDir = path.join(rootDir, 'public', 'mediapipe', 'models');
const modelFile = path.join(modelDestDir, 'pose_landmarker_full.task');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const MIN_MODEL_BYTES = 8_500_000;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyWasmFiles() {
  if (!fs.existsSync(wasmSrcDir)) {
    throw new Error(`MediaPipe WASM source directory not found: ${wasmSrcDir}`);
  }
  ensureDir(wasmDestDir);
  // Remove stale/unused files (e.g. mask_tracker_wasm_*) so cPanel zip stays lean
  for (const existing of fs.readdirSync(wasmDestDir)) {
    if (!existing.startsWith('vision_wasm_')) {
      fs.unlinkSync(path.join(wasmDestDir, existing));
    }
  }
  const entries = fs.readdirSync(wasmSrcDir, { withFileTypes: true });
  let copied = 0;
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.startsWith('vision_wasm_')) continue;
    const src = path.join(wasmSrcDir, entry.name);
    const dest = path.join(wasmDestDir, entry.name);
    fs.copyFileSync(src, dest);
    copied += 1;
  }
  console.log(`[setup-mediapipe] Copied ${copied} vision WASM runtime files to public/mediapipe/wasm/`);
}

async function downloadModelIfMissing() {
  ensureDir(modelDestDir);
  // Remove older lite model if present so dist/ only ships full
  const oldLite = path.join(modelDestDir, 'pose_landmarker_lite.task');
  if (fs.existsSync(oldLite)) {
    fs.unlinkSync(oldLite);
  }
  if (fs.existsSync(modelFile)) {
    const stat = fs.statSync(modelFile);
    if (stat.size >= MIN_MODEL_BYTES) {
      console.log(
        `[setup-mediapipe] Pose Full model already cached (${(stat.size / 1_048_576).toFixed(2)} MB)`,
      );
      return;
    }
    fs.unlinkSync(modelFile);
  }

  console.log(`[setup-mediapipe] Downloading pose_landmarker_full.task ...`);
  const response = await fetch(MODEL_URL);
  if (!response.ok) {
    throw new Error(`Failed to download pose model: HTTP ${response.status} ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.byteLength < MIN_MODEL_BYTES) {
    throw new Error(`Downloaded pose model is unexpectedly small (${buffer.byteLength} bytes)`);
  }
  const tmpFile = `${modelFile}.tmp`;
  fs.writeFileSync(tmpFile, buffer);
  fs.renameSync(tmpFile, modelFile);
  console.log(
    `[setup-mediapipe] Saved pose_landmarker_full.task (${(buffer.byteLength / 1_048_576).toFixed(2)} MB)`,
  );
}

async function main() {
  copyWasmFiles();
  await downloadModelIfMissing();
}

main().catch((err) => {
  console.error('[setup-mediapipe] Error:', err);
  process.exit(1);
});
