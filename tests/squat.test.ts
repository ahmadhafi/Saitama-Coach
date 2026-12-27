import { describe, expect, it } from 'vitest';
import { SquatAnalyzer } from '../src/cv/exercises/squat';
import { buildSquatPose, repWave } from '../src/cv/exercises/syntheticPoses';
import type { FrameAnalysis, NormalizedLandmark } from '../src/cv/types';

function runSequence(
  analyzer: SquatAnalyzer,
  frameFn: (t: number) => NormalizedLandmark[] | null,
  durationMs = 2800,
  stepMs = 40,
  startTs = 1000,
): { last: FrameAnalysis; frames: FrameAnalysis[]; endTs: number } {
  const frames: FrameAnalysis[] = [];
  let ts = startTs;
  for (let elapsed = 0; elapsed <= durationMs; elapsed += stepMs) {
    ts = startTs + elapsed;
    frames.push(analyzer.update(frameFn(elapsed / durationMs), ts, 640, 640));
  }
  return { last: frames[frames.length - 1]!, frames, endTs: ts };
}

function calibrateStanding(analyzer: SquatAnalyzer): number {
  const res = runSequence(
    analyzer,
    () => buildSquatPose({ progress: 0 }),
    700,
    50,
    0,
  );
  expect(res.last.phase).toBe('LOCKOUT');
  return res.endTs + 40;
}

describe('SquatAnalyzer strict counting rules', () => {
  it('counts a clean full-depth bodyweight squat', () => {
    const analyzer = new SquatAnalyzer();
    const start = calibrateStanding(analyzer);
    const { last, frames } = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 1.0, torsoLeanDeg: 22 }),
      2800,
      40,
      start,
    );
    expect(last.validReps).toBe(1);
    expect(last.rejectedReps).toBe(0);
    expect(frames.some((f) => f.voiceCue?.priority === 'rep' && f.voiceCue.text === '1')).toBe(true);
  });

  it('rejects a shallow squat without incrementing valid reps', () => {
    const analyzer = new SquatAnalyzer();
    const start = calibrateStanding(analyzer);
    const { last, frames } = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 0.45, torsoLeanDeg: 18 }),
      2600,
      40,
      start,
    );
    expect(last.validReps).toBe(0);
    expect(last.rejectedReps).toBe(1);
    expect(last.lastRepEvent?.fault?.code).toBe('SHALLOW_DEPTH');
    expect(frames.some((f) => f.voiceCue?.priority === 'correction')).toBe(true);
  });

  it('rejects forward torso collapse (> 45 deg)', () => {
    const analyzer = new SquatAnalyzer();
    const start = calibrateStanding(analyzer);
    const { last } = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 1.0, torsoLeanDeg: 58 }),
      2800,
      40,
      start,
    );
    expect(last.validReps).toBe(0);
    expect(last.rejectedReps).toBe(1);
    expect(last.lastRepEvent?.fault?.code).toBe('TORSO_COLLAPSE');
  });

  it('rejects heel lift during squat', () => {
    const analyzer = new SquatAnalyzer();
    const start = calibrateStanding(analyzer);
    const { last } = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 1.0, heelLift: 0.08 }),
      2800,
      40,
      start,
    );
    expect(last.validReps).toBe(0);
    expect(last.rejectedReps).toBe(1);
    expect(last.lastRepEvent?.fault?.code).toBe('HEEL_LIFT');
  });

  it('rejects knee valgus in oblique/front view', () => {
    const analyzer = new SquatAnalyzer();
    const start = calibrateStanding(analyzer);
    const { last } = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 1.0, obliqueValgus: true }),
      2800,
      40,
      start,
    );
    expect(last.validReps).toBe(0);
    expect(last.rejectedReps).toBe(1);
    expect(last.lastRepEvent?.fault?.code).toBe('KNEE_VALGUS');
  });

  it('pauses on landmark occlusion without losing prior valid reps', () => {
    const analyzer = new SquatAnalyzer();
    let ts = calibrateStanding(analyzer);
    // Complete 1 valid rep
    ts = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 1.0 }),
      2800,
      40,
      ts,
    ).endTs;
    expect(analyzer.update(buildSquatPose({ progress: 0 }), ts + 40, 640, 640).validReps).toBe(1);

    // Hide landmarks for 400ms (> 180ms pause gate)
    const occ = runSequence(
      analyzer,
      () => buildSquatPose({ progress: 0.5, visibility: 0.2 }),
      400,
      50,
      ts + 80,
    );
    expect(occ.last.phase).toBe('PAUSED_OCCLUDED');
    expect(occ.last.validReps).toBe(1);

    // Resume and complete a second valid rep
    const recal = runSequence(analyzer, () => buildSquatPose({ progress: 0 }), 700, 50, occ.endTs + 50);
    expect(recal.last.phase).toBe('LOCKOUT');
    const second = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: repWave(t), depth: 1.0 }),
      2800,
      40,
      recal.endTs + 40,
    );
    expect(second.last.validReps).toBe(2);
  });

  it('does not double-count micro-jitter around lockout', () => {
    const analyzer = new SquatAnalyzer();
    const start = calibrateStanding(analyzer);
    const { last } = runSequence(
      analyzer,
      (t) => buildSquatPose({ progress: (Math.sin(t * 25) * 0.03) + 0.03, depth: 1.0 }),
      1800,
      33,
      start,
    );
    expect(last.validReps).toBe(0);
    expect(last.rejectedReps).toBe(0);
  });
});
