import type { NormalizedLandmark } from './types';

interface RustBiomechanicsExports {
  memory: WebAssembly.Memory;
  landmark_buffer_ptr(): number;
  reset_smoother(): void;
  smooth_landmarks_inplace(
    timestampMs: number,
    minCutoff: number,
    beta: number,
    dCutoff: number,
  ): void;
  angle_3d(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
  ): number;
  angle_2d(
    ax: number, ay: number,
    bx: number, by: number,
    cx: number, cy: number,
  ): number;
  angle_from_vertical_3d(
    ux: number, uy: number, uz: number,
    lx: number, ly: number, lz: number,
  ): number;
  angle_from_horizontal_3d(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
  ): number;
}

let wasmExports: RustBiomechanicsExports | null = null;
let loadPromise: Promise<boolean> | null = null;

export function isRustWasmReady(): boolean {
  return wasmExports !== null;
}

export async function initRustBiomechanics(baseUrl: string): Promise<boolean> {
  if (wasmExports) return true;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const url = `${baseUrl}wasm/pose_biomechanics.wasm`;
      const res = await fetch(url);
      if (!res.ok) return false;
      const bytes = await res.arrayBuffer();
      const { instance } = await WebAssembly.instantiate(bytes, {});
      wasmExports = instance.exports as unknown as RustBiomechanicsExports;
      return true;
    } catch {
      return false;
    }
  })();

  return loadPromise;
}

export function rustAngle3D(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
): number | null {
  if (!wasmExports) return null;
  return wasmExports.angle_3d(ax, ay, az, bx, by, bz, cx, cy, cz);
}

export function rustAngle2D(
  ax: number, ay: number,
  bx: number, by: number,
  cx: number, cy: number,
): number | null {
  if (!wasmExports) return null;
  return wasmExports.angle_2d(ax, ay, bx, by, cx, cy);
}

export function rustAngleFromVertical3D(
  ux: number, uy: number, uz: number,
  lx: number, ly: number, lz: number,
): number | null {
  if (!wasmExports) return null;
  return wasmExports.angle_from_vertical_3d(ux, uy, uz, lx, ly, lz);
}

export function rustAngleFromHorizontal3D(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
): number | null {
  if (!wasmExports) return null;
  return wasmExports.angle_from_horizontal_3d(ax, ay, az, bx, by, bz);
}

export function rustResetSmoother(): void {
  wasmExports?.reset_smoother();
}

/**
 * Runs zero-copy Rust One-Euro smoothing across all 33 (x, y, z) landmarks.
 * Returns null if Rust WASM is not initialized yet.
 */
export function rustSmoothLandmarks(
  landmarks: ReadonlyArray<NormalizedLandmark>,
  timestampMs: number,
  minCutoff = 1.3,
  beta = 0.04,
  dCutoff = 1.0,
): NormalizedLandmark[] | null {
  if (!wasmExports || landmarks.length < 33) return null;
  const ptr = wasmExports.landmark_buffer_ptr();
  const view = new Float32Array(wasmExports.memory.buffer, ptr, 33 * 4);
  for (let i = 0; i < 33; i += 1) {
    const lm = landmarks[i]!;
    const base = i * 4;
    view[base] = lm.x;
    view[base + 1] = lm.y;
    view[base + 2] = lm.z ?? 0;
    view[base + 3] = lm.visibility ?? 1;
  }

  wasmExports.smooth_landmarks_inplace(timestampMs, minCutoff, beta, dCutoff);

  const out: NormalizedLandmark[] = new Array(33);
  for (let i = 0; i < 33; i += 1) {
    const base = i * 4;
    out[i] = {
      x: view[base]!,
      y: view[base + 1]!,
      z: view[base + 2]!,
      visibility: view[base + 3]!,
    };
  }
  return out;
}
