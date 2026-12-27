import { describe, expect, it } from 'vitest';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromHorizontal,
  angleFromVertical,
  angleFromVertical3D,
  OneEuroFilter,
  pointToSegmentHorizontalGap,
  toPixelLandmarks,
} from '../src/cv/math';

describe('CV geometry math', () => {
  it('computes 90, 180, and 60 degree joint angles accurately', () => {
    expect(
      angleBetweenPoints(
        { x: 0, y: 1, visibility: 1 },
        { x: 0, y: 0, visibility: 1 },
        { x: 1, y: 0, visibility: 1 },
      ),
    ).toBeCloseTo(90, 3);

    expect(
      angleBetweenPoints(
        { x: -1, y: 0, visibility: 1 },
        { x: 0, y: 0, visibility: 1 },
        { x: 1, y: 0, visibility: 1 },
      ),
    ).toBeCloseTo(180, 3);

    expect(
      angleBetweenPoints(
        { x: 1, y: 0, visibility: 1 },
        { x: 0, y: 0, visibility: 1 },
        { x: 0.5, y: Math.sqrt(3) / 2, visibility: 1 },
      ),
    ).toBeCloseTo(60, 3);
  });

  it('prevents portrait aspect-ratio distortion via pixel scaling', () => {
    const raw = [
      { x: 0.5, y: 0.25 },
      { x: 0.5, y: 0.5 },
      { x: 0.75, y: 0.5 },
    ];
    // On a 720x1280 portrait frame, dx=0.25*720=180, dy=0.25*1280=320
    const pts = toPixelLandmarks(raw, 720, 1280);
    expect(pts[0]!.y - pts[1]!.y).toBe(-320);
    expect(pts[2]!.x - pts[1]!.x).toBe(180);
    expect(angleBetweenPoints(pts[0]!, pts[1]!, pts[2]!)).toBeCloseTo(90, 3);
  });

  it('computes angle from vertical and horizontal cleanly', () => {
    // Upright trunk (shoulder above hip)
    expect(
      angleFromVertical({ x: 100, y: 50, visibility: 1 }, { x: 100, y: 150, visibility: 1 }),
    ).toBeCloseTo(0, 3);
    // 45 deg forward trunk lean
    expect(
      angleFromVertical({ x: 200, y: 50, visibility: 1 }, { x: 100, y: 150, visibility: 1 }),
    ).toBeCloseTo(45, 3);
    // Horizontal plank
    expect(
      angleFromHorizontal({ x: 100, y: 100, visibility: 1 }, { x: 300, y: 100, visibility: 1 }),
    ).toBeCloseTo(0, 3);
    // Nearly upright sit-up torso
    expect(
      angleFromHorizontal({ x: 100, y: 200, visibility: 1 }, { x: 100, y: 50, visibility: 1 }),
    ).toBeCloseTo(90, 3);
  });

  it('handles horizontal segment gap correctly', () => {
    const gap = pointToSegmentHorizontalGap(
      { x: 140, y: 200, visibility: 1 },
      { x: 100, y: 100, visibility: 1 },
      { x: 100, y: 300, visibility: 1 },
    );
    expect(gap).toBeCloseTo(40, 3);
  });

  it('OneEuroFilter dampens static jitter and tracks fast motion without blowing up', () => {
    const filter = new OneEuroFilter(1.2, 0.04, 1.0);
    const outputs: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const jitter = i % 2 === 0 ? 0.502 : 0.498;
      outputs.push(filter.filter(jitter, i * 33));
    }
    const maxDev = Math.max(...outputs.slice(10).map((v) => Math.abs(v - 0.5)));
    expect(maxDev).toBeLessThan(0.002);

    // Big rapid movement resets cleanly after gap > 350ms
    const jumped = filter.filter(0.85, 5000);
    expect(jumped).toBeCloseTo(0.85, 5);
  });

  it('computes perspective-invariant 3D joint angles and 3D trunk lean', () => {
    const a = { x: 0, y: 1, z: 0 };
    const b = { x: 0, y: 0, z: 0 };
    const c = { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 };
    expect(angleBetween3D(a, b, c)).toBeCloseTo(90, 2);
    expect(
      angleFromVertical3D({ x: 0.35355, y: -0.5, z: 0.35355 }, { x: 0, y: 0, z: 0 }),
    ).toBeCloseTo(45, 1);
  });
});
