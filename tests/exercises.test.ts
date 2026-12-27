import { describe, expect, it } from 'vitest';
import { ReverseLungeAnalyzer } from '../src/cv/exercises/lunge';
import { OhpAnalyzer } from '../src/cv/exercises/ohp';
import { PushupAnalyzer } from '../src/cv/exercises/pushup';
import { RdlAnalyzer } from '../src/cv/exercises/rdl';
import { SitupAnalyzer } from '../src/cv/exercises/situp';
import { SquatAnalyzer } from '../src/cv/exercises/squat';
import {
  buildLungePose,
  buildOhpPose,
  buildPushupPose,
  buildRdlPose,
  buildSitupPose,
  buildSquatPose,
  repWave,
} from '../src/cv/exercises/syntheticPoses';
import type { ExerciseAnalyzer, FrameAnalysis, NormalizedLandmark } from '../src/cv/types';

function run(
  analyzer: ExerciseAnalyzer,
  fn: (t: number) => NormalizedLandmark[],
  durationMs: number,
  stepMs = 40,
  startTs = 0,
): { last: FrameAnalysis; endTs: number } {
  let last!: FrameAnalysis;
  let ts = startTs;
  for (let e = 0; e <= durationMs; e += stepMs) {
    ts = startTs + e;
    last = analyzer.update(fn(e / durationMs), ts, 640, 640);
  }
  return { last, endTs: ts };
}

describe('All Stage 2 camera exercise analyzers', () => {
  it('Push-up counts clean rep and rejects hip sag & shallow depth', () => {
    const a = new PushupAnalyzer();
    let ts = run(a, () => buildPushupPose({ progress: 0 }), 700, 50, 0).endTs;
    expect(run(a, (t) => buildPushupPose({ progress: repWave(t), depth: 1 }), 2600, 40, ts + 40).last.validReps).toBe(1);

    const b = new PushupAnalyzer();
    ts = run(b, () => buildPushupPose({ progress: 0 }), 700, 50, 0).endTs;
    const sag = run(b, (t) => buildPushupPose({ progress: repWave(t), depth: 1, hipSag: 1 }), 2600, 40, ts + 40).last;
    expect(sag.validReps).toBe(0);
    expect(sag.rejectedReps).toBe(1);
    expect(sag.lastRepEvent?.fault?.code).toBe('HIP_SAG');

    const c = new PushupAnalyzer();
    ts = run(c, () => buildPushupPose({ progress: 0 }), 700, 50, 0).endTs;
    const shallow = run(c, (t) => buildPushupPose({ progress: repWave(t), depth: 0.4 }), 2400, 40, ts + 40).last;
    expect(shallow.validReps).toBe(0);
    expect(shallow.lastRepEvent?.fault?.code).toBe('SHALLOW_DEPTH');
  });

  it('Sit-up counts clean rep and rejects short crunch & foot lift', () => {
    const a = new SitupAnalyzer();
    let ts = run(a, () => buildSitupPose({ progress: 0 }), 700, 50, 0).endTs;
    expect(run(a, (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 78 }), 2600, 40, ts + 40).last.validReps).toBe(1);

    const b = new SitupAnalyzer();
    ts = run(b, () => buildSitupPose({ progress: 0 }), 700, 50, 0).endTs;
    const short = run(b, (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 48 }), 2400, 40, ts + 40).last;
    expect(short.validReps).toBe(0);
    expect(short.lastRepEvent?.fault?.code).toBe('SHORT_TOP');

    const c = new SitupAnalyzer();
    ts = run(c, () => buildSitupPose({ progress: 0 }), 700, 50, 0).endTs;
    const foot = run(c, (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 78, footLift: 0.25 }), 2600, 40, ts + 40).last;
    expect(foot.validReps).toBe(0);
    expect(foot.lastRepEvent?.fault?.code).toBe('FOOT_LIFT');
  });

  it('Goblet Squat counts upright goblet rep and rejects dumbbell drift', () => {
    const a = new SquatAnalyzer({ isGoblet: true });
    let ts = run(a, () => buildSquatPose({ progress: 0, gobletHold: true }), 700, 50, 0).endTs;
    expect(run(a, (t) => buildSquatPose({ progress: repWave(t), depth: 1, torsoLeanDeg: 18, gobletHold: true }), 2800, 40, ts + 40).last.validReps).toBe(1);

    const b = new SquatAnalyzer({ isGoblet: true });
    ts = run(b, () => buildSquatPose({ progress: 0, gobletHold: true }), 700, 50, 0).endTs;
    const drift = run(b, (t) => buildSquatPose({ progress: repWave(t), depth: 1, torsoLeanDeg: 18, gobletHold: true, bellDrift: true }), 2800, 40, ts + 40).last;
    expect(drift.validReps).toBe(0);
    expect(drift.lastRepEvent?.fault?.code).toBe('BELL_DRIFT');
  });

  it('Reverse Lunge tracks left and right front legs separately and rejects shallow lunge', () => {
    const a = new ReverseLungeAnalyzer();
    let ts = run(a, () => buildLungePose({ progress: 0, steppingLeg: 'left' }), 700, 50, 0).endTs;
    const r1 = run(a, (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'left', depth: 1 }), 2900, 40, ts + 40);
    expect(r1.last.rightReps).toBe(1);
    expect(r1.last.leftReps).toBe(0);
    const r2 = run(a, (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'right', depth: 1 }), 2900, 40, r1.endTs + 40);
    expect(r2.last.rightReps).toBe(1);
    expect(r2.last.leftReps).toBe(1);
    expect(r2.last.validReps).toBe(2);

    const b = new ReverseLungeAnalyzer();
    ts = run(b, () => buildLungePose({ progress: 0, steppingLeg: 'left' }), 700, 50, 0).endTs;
    const shallow = run(b, (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'left', depth: 0.4 }), 2600, 40, ts + 40).last;
    expect(shallow.validReps).toBe(0);
    expect(shallow.lastRepEvent?.fault?.code).toBe('SHALLOW_LUNGE');
  });

  it('RDL counts clean hinge and rejects squatting hinge & weight drift', () => {
    const a = new RdlAnalyzer();
    let ts = run(a, () => buildRdlPose({ progress: 0 }), 700, 50, 0).endTs;
    expect(run(a, (t) => buildRdlPose({ progress: repWave(t), depth: 1, kneeBendDeg: 18 }), 3000, 40, ts + 40).last.validReps).toBe(1);

    const b = new RdlAnalyzer();
    ts = run(b, () => buildRdlPose({ progress: 0 }), 700, 50, 0).endTs;
    const sq = run(b, (t) => buildRdlPose({ progress: repWave(t), depth: 1, kneeBendDeg: 70 }), 2900, 40, ts + 40).last;
    expect(sq.validReps).toBe(0);
    expect(sq.lastRepEvent?.fault?.code).toBe('SQUATTING_HINGE');

    const c = new RdlAnalyzer();
    ts = run(c, () => buildRdlPose({ progress: 0 }), 700, 50, 0).endTs;
    const dr = run(c, (t) => buildRdlPose({ progress: repWave(t), depth: 1, kneeBendDeg: 18, weightDrift: 0.22 }), 2900, 40, ts + 40).last;
    expect(dr.validReps).toBe(0);
    expect(dr.lastRepEvent?.fault?.code).toBe('WEIGHT_DRIFT');
  });

  it('Overhead Press counts strict lockout and rejects leg drive & short lockout', () => {
    const a = new OhpAnalyzer();
    let ts = run(a, () => buildOhpPose({ progress: 0 }), 700, 50, 0).endTs;
    expect(run(a, (t) => buildOhpPose({ progress: repWave(t), heightRatio: 1 }), 2800, 40, ts + 40).last.validReps).toBe(1);

    const b = new OhpAnalyzer();
    ts = run(b, () => buildOhpPose({ progress: 0 }), 700, 50, 0).endTs;
    const push = run(b, (t) => buildOhpPose({ progress: repWave(t), heightRatio: 1, legDriveKneeDip: true }), 2700, 40, ts + 40).last;
    expect(push.validReps).toBe(0);
    expect(push.lastRepEvent?.fault?.code).toBe('LEG_DRIVE');

    const c = new OhpAnalyzer();
    ts = run(c, () => buildOhpPose({ progress: 0 }), 700, 50, 0).endTs;
    const short = run(c, (t) => buildOhpPose({ progress: repWave(t), heightRatio: 0.55 }), 2500, 40, ts + 40).last;
    expect(short.validReps).toBe(0);
    expect(short.lastRepEvent?.fault?.code).toBe('SHORT_LOCKOUT');
  });
});
