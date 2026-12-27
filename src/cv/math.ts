import {
  rustAngle2D,
  rustAngle3D,
  rustAngleFromHorizontal3D,
  rustAngleFromVertical3D,
} from './rustWasm';
import type { NormalizedLandmark, Point2D } from './types';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Converts normalized [0..1] landmarks into pixel-aspect-corrected 2D space.
 * Required before computing any 2D angle or distance so portrait phone video
 * (e.g. 720x1280) does not distort geometry.
 */
export function toPixelLandmarks(
  landmarks: ReadonlyArray<NormalizedLandmark>,
  frameWidth: number,
  frameHeight: number,
): Point2D[] {
  const w = frameWidth > 0 ? frameWidth : 1;
  const h = frameHeight > 0 ? frameHeight : 1;
  return landmarks.map((lm) => ({
    x: lm.x * w,
    y: lm.y * h,
    visibility: lm.visibility ?? 1,
  }));
}

export function distance2D(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Returns interior angle at vertex b in degrees [0, 180].
 * Accelerated by Rust WASM when loaded; falls back to identical TS math.
 */
export function angleBetweenPoints(a: Point2D, b: Point2D, c: Point2D): number {
  const wasm = rustAngle2D(a.x, a.y, b.x, b.y, c.x, c.y);
  if (wasm !== null) return wasm;
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 180;
  const cos = clamp((v1x * v2x + v1y * v2y) / (mag1 * mag2), -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * True 3D interior joint angle at vertex b in degrees [0, 180] using MediaPipe worldLandmarks (meters).
 * Eliminates perspective foreshortening when standing at 30-45 deg angles to the phone.
 */
export function angleBetween3D(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark,
): number {
  const az = a.z ?? 0;
  const bz = b.z ?? 0;
  const cz = c.z ?? 0;
  const wasm = rustAngle3D(a.x, a.y, az, b.x, b.y, bz, c.x, c.y, cz);
  if (wasm !== null) return wasm;
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v1z = az - bz;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const v2z = cz - bz;
  const mag1 = Math.hypot(v1x, v1y, v1z);
  const mag2 = Math.hypot(v2x, v2y, v2z);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 180;
  const cos = clamp((v1x * v2x + v1y * v2y + v1z * v2z) / (mag1 * mag2), -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Returns unsigned degrees [0, 180] between segment (lower -> upper) and
 * screen upward vertical vector (0, -1).
 */
export function angleFromVertical(upper: Point2D, lower: Point2D): number {
  const dx = upper.x - lower.x;
  const dy = upper.y - lower.y;
  const mag = Math.hypot(dx, dy);
  if (mag < 1e-6) return 0;
  const cos = clamp(-dy / mag, -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * True 3D unsigned inclination from vertical (0, -1, 0) in degrees [0, 180].
 */
export function angleFromVertical3D(
  upper: NormalizedLandmark,
  lower: NormalizedLandmark,
): number {
  const uz = upper.z ?? 0;
  const lz = lower.z ?? 0;
  const wasm = rustAngleFromVertical3D(upper.x, upper.y, uz, lower.x, lower.y, lz);
  if (wasm !== null) return wasm;
  const dx = upper.x - lower.x;
  const dy = upper.y - lower.y;
  const dz = uz - lz;
  const mag = Math.hypot(dx, dy, dz);
  if (mag < 1e-6) return 0;
  const cos = clamp(-dy / mag, -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Returns acute inclination in degrees [0, 90] between segment (a -> b) and horizontal axis.
 */
export function angleFromHorizontal(a: Point2D, b: Point2D): number {
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  if (dx < 1e-6 && dy < 1e-6) return 0;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * True 3D acute inclination relative to horizontal XZ plane in degrees [0, 90].
 */
export function angleFromHorizontal3D(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
): number {
  const az = a.z ?? 0;
  const bz = b.z ?? 0;
  const wasm = rustAngleFromHorizontal3D(a.x, a.y, az, b.x, b.y, bz);
  if (wasm !== null) return wasm;
  const horiz = Math.hypot(b.x - a.x, bz - az);
  const dy = Math.abs(b.y - a.y);
  if (horiz < 1e-6 && dy < 1e-6) return 0;
  return (Math.atan2(dy, horiz) * 180) / Math.PI;
}

/**
 * Signed vertical offset of point p relative to line through a -> b at p.x.
 * Positive means p is LOWER on screen (larger y) than the line (e.g. hip sag).
 * Negative means p is HIGHER on screen (smaller y) than the line (e.g. hip pike).
 */
export function signedVerticalDeviationFromLine(
  p: Point2D,
  a: Point2D,
  b: Point2D,
): number {
  const dx = b.x - a.x;
  if (Math.abs(dx) < 1e-6) return 0;
  const t = clamp((p.x - a.x) / dx, 0, 1);
  const lineY = a.y + t * (b.y - a.y);
  return p.y - lineY;
}

/**
 * Horizontal gap between point p and the closest x-coordinate interpolated along segment segA-segB.
 */
export function pointToSegmentHorizontalGap(
  p: Point2D,
  segA: Point2D,
  segB: Point2D,
): number {
  const dy = segB.y - segA.y;
  if (Math.abs(dy) < 1e-6) {
    return Math.min(Math.abs(p.x - segA.x), Math.abs(p.x - segB.x));
  }
  const t = clamp((p.y - segA.y) / dy, 0, 1);
  const segX = segA.x + t * (segB.x - segA.x);
  return Math.abs(p.x - segX);
}

/**
 * Minimum horizontal distance between a point and segment using Euclidean closest point.
 */
export function pointToSegmentDistance(
  p: Point2D,
  segA: Point2D,
  segB: Point2D,
): number {
  const dx = segB.x - segA.x;
  const dy = segB.y - segA.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return distance2D(p, segA);
  const t = clamp(((p.x - segA.x) * dx + (p.y - segA.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (segA.x + t * dx), p.y - (segA.y + t * dy));
}

function alphaFromCutoff(cutoffHz: number, dtSec: number): number {
  const tau = 1.0 / (2.0 * Math.PI * cutoffHz);
  return 1.0 / (1.0 + tau / Math.max(dtSec, 1e-5));
}

/**
 * Casiez et al. One-Euro filter for low-latency adaptive landmark smoothing.
 */
export class OneEuroFilter {
  private prevValue: number | null = null;
  private prevDeriv = 0;
  private prevTimeSec: number | null = null;

  constructor(
    private readonly minCutoff = 1.3,
    private readonly beta = 0.04,
    private readonly dCutoff = 1.0,
  ) {}

  reset(): void {
    this.prevValue = null;
    this.prevDeriv = 0;
    this.prevTimeSec = null;
  }

  filter(value: number, timestampMs: number): number {
    const tSec = timestampMs / 1000;
    if (this.prevValue === null || this.prevTimeSec === null) {
      this.prevValue = value;
      this.prevTimeSec = tSec;
      this.prevDeriv = 0;
      return value;
    }

    const dt = tSec - this.prevTimeSec;
    if (dt <= 0) {
      return this.prevValue;
    }
    if (dt > 0.35) {
      // Gap > 350ms: reset filter state so we don't smear stale coordinates
      this.prevValue = value;
      this.prevTimeSec = tSec;
      this.prevDeriv = 0;
      return value;
    }

    const rawDeriv = (value - this.prevValue) / dt;
    const dAlpha = alphaFromCutoff(this.dCutoff, dt);
    const smoothedDeriv = dAlpha * rawDeriv + (1 - dAlpha) * this.prevDeriv;
    const cutoff = this.minCutoff + this.beta * Math.abs(smoothedDeriv);
    const alpha = alphaFromCutoff(cutoff, dt);
    const filtered = alpha * value + (1 - alpha) * this.prevValue;

    this.prevValue = filtered;
    this.prevDeriv = smoothedDeriv;
    this.prevTimeSec = tSec;
    return filtered;
  }
}

export class PoseSmoother {
  private filtersX: OneEuroFilter[] = [];
  private filtersY: OneEuroFilter[] = [];

  constructor(
    private readonly minCutoff = 1.3,
    private readonly beta = 0.04,
    private readonly dCutoff = 1.0,
  ) {}

  reset(): void {
    for (const f of this.filtersX) f.reset();
    for (const f of this.filtersY) f.reset();
  }

  smooth(
    landmarks: ReadonlyArray<NormalizedLandmark>,
    timestampMs: number,
  ): NormalizedLandmark[] {
    while (this.filtersX.length < landmarks.length) {
      this.filtersX.push(new OneEuroFilter(this.minCutoff, this.beta, this.dCutoff));
      this.filtersY.push(new OneEuroFilter(this.minCutoff, this.beta, this.dCutoff));
    }

    return landmarks.map((lm, i) => {
      const fx = this.filtersX[i]!;
      const fy = this.filtersY[i]!;
      const vis = lm.visibility ?? 1;
      if (vis < 0.4) {
        fx.reset();
        fy.reset();
        return { x: lm.x, y: lm.y, z: lm.z ?? 0, visibility: vis };
      }
      return {
        x: fx.filter(lm.x, timestampMs),
        y: fy.filter(lm.y, timestampMs),
        z: lm.z ?? 0,
        visibility: vis,
      };
    });
  }
}

export function isInsideFrame(lm: NormalizedLandmark, margin = -0.02): boolean {
  return (
    lm.x >= margin &&
    lm.x <= 1 - margin &&
    lm.y >= margin &&
    lm.y <= 1 - margin
  );
}

export function chainVisibility(
  landmarks: ReadonlyArray<NormalizedLandmark>,
  indices: ReadonlyArray<number>,
): { minVis: number; allInBounds: boolean } {
  let minVis = 1;
  let allInBounds = true;
  for (const idx of indices) {
    const lm = landmarks[idx];
    if (!lm) {
      return { minVis: 0, allInBounds: false };
    }
    const vis = lm.visibility ?? 1;
    if (vis < minVis) minVis = vis;
    if (!isInsideFrame(lm)) allInBounds = false;
  }
  return { minVis, allInBounds };
}

export function pickBetterSide(
  landmarks: ReadonlyArray<NormalizedLandmark>,
  leftIndices: ReadonlyArray<number>,
  rightIndices: ReadonlyArray<number>,
): { side: 'left' | 'right'; minVis: number; allInBounds: boolean } {
  const l = chainVisibility(landmarks, leftIndices);
  const r = chainVisibility(landmarks, rightIndices);
  if (l.allInBounds !== r.allInBounds) {
    return l.allInBounds ? { side: 'left', ...l } : { side: 'right', ...r };
  }
  return l.minVis >= r.minVis ? { side: 'left', ...l } : { side: 'right', ...r };
}

export function averagePoint(points: ReadonlyArray<Point2D>): Point2D {
  if (points.length === 0) return { x: 0, y: 0, visibility: 0 };
  let sx = 0;
  let sy = 0;
  let sv = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
    sv += p.visibility;
  }
  const n = points.length;
  return { x: sx / n, y: sy / n, visibility: sv / n };
}
