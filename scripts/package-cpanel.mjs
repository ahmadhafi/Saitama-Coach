import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outZip = path.join(rootDir, 'saitama-cpanel-deploy.zip');

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ does not exist. Run npm run build first.');
}

const requiredFiles = [
  'index.html',
  '.htaccess',
  'manifest.webmanifest',
  'sw.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'wasm/pose_biomechanics.wasm',
  'mediapipe/models/pose_landmarker_full.task',
  'mediapipe/wasm/vision_wasm_internal.wasm',
];

for (const rel of requiredFiles) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required build artifact in dist/: ${rel}`);
  }
}

if (fs.existsSync(outZip)) {
  fs.unlinkSync(outZip);
}

const pyCode = `
import os, sys, zipfile
dist_dir = sys.argv[1]
out_zip = sys.argv[2]
count = 0
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, dirs, files in os.walk(dist_dir):
        dirs.sort()
        files.sort()
        for fname in files:
            full_path = os.path.join(root, fname)
            arcname = os.path.relpath(full_path, dist_dir)
            zf.write(full_path, arcname)
            count += 1
print(f"[package-cpanel] Archived {count} files into {out_zip}")
`;

execFileSync('python3', ['-c', pyCode, distDir, outZip], { stdio: 'inherit' });
const sizeMb = (fs.statSync(outZip).size / 1_048_576).toFixed(2);
console.log(`[package-cpanel] Package size: ${sizeMb} MB`);
