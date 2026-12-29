import { describe, expect, it } from 'vitest';
import { getCameraExerciseSpec } from '../src/cv/exercises';
import { resolveCameraExerciseId } from '../src/cv/exercises/universal';
import { LM } from '../src/cv/landmarks';
import type { NormalizedLandmark } from '../src/cv/types';

function makeStandingFrontPose(opts: {
  armRaise: number; // 0 = arms down at sides, 1 = arms overhead
  legSpread: number; // 0 = feet together, 1 = feet wide apart
}): NormalizedLandmark[] {
  const lms: NormalizedLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.98,
  }));

  const shY = 0.30;
  const hipY = 0.55;
  const kneeY = 0.72;
  const ankleY = 0.88;
  const shHalf = 0.08;
  const hipHalf = 0.055;

  // Shoulders & hips
  lms[LM.LEFT_SHOULDER] = { x: 0.5 - shHalf, y: shY, z: 0, visibility: 0.98 };
  lms[LM.RIGHT_SHOULDER] = { x: 0.5 + shHalf, y: shY, z: 0, visibility: 0.98 };
  lms[LM.LEFT_HIP] = { x: 0.5 - hipHalf, y: hipY, z: 0, visibility: 0.98 };
  lms[LM.RIGHT_HIP] = { x: 0.5 + hipHalf, y: hipY, z: 0, visibility: 0.98 };

  // Arms swing from down (angle 10 deg from torso) to overhead (angle 165 deg)
  const rad = ((12 + opts.armRaise * 150) * Math.PI) / 180;
  const upperLen = 0.12;
  const foreLen = 0.12;
  const dx = Math.sin(rad);
  const dy = Math.cos(rad); // +y is down

  lms[LM.LEFT_ELBOW] = { x: 0.5 - shHalf - dx * upperLen, y: shY + dy * upperLen, z: 0, visibility: 0.98 };
  lms[LM.RIGHT_ELBOW] = { x: 0.5 + shHalf + dx * upperLen, y: shY + dy * upperLen, z: 0, visibility: 0.98 };
  lms[LM.LEFT_WRIST] = { x: 0.5 - shHalf - dx * (upperLen + foreLen), y: shY + dy * (upperLen + foreLen), z: 0, visibility: 0.98 };
  lms[LM.RIGHT_WRIST] = { x: 0.5 + shHalf + dx * (upperLen + foreLen), y: shY + dy * (upperLen + foreLen), z: 0, visibility: 0.98 };

  // Legs spread from hip-narrow (0.045 half-width) to wide jump (0.14 half-width)
  const ankleHalf = 0.04 + opts.legSpread * 0.11;
  const kneeHalf = 0.045 + opts.legSpread * 0.06;
  lms[LM.LEFT_KNEE] = { x: 0.5 - kneeHalf, y: kneeY, z: 0, visibility: 0.98 };
  lms[LM.RIGHT_KNEE] = { x: 0.5 + kneeHalf, y: kneeY, z: 0, visibility: 0.98 };
  lms[LM.LEFT_ANKLE] = { x: 0.5 - ankleHalf, y: ankleY, z: 0, visibility: 0.98 };
  lms[LM.RIGHT_ANKLE] = { x: 0.5 + ankleHalf, y: ankleY, z: 0, visibility: 0.98 };

  return lms;
}

describe('Strict AI Posture Analyzers', () => {
  it('routes specialized exercises to dedicated strict analyzers even with legacy cameraId', () => {
    expect(resolveCameraExerciseId({ id: 'jj_fb', name: 'Jumping Jacks', mode: 'time', cameraId: 'lateral_raise' })).toBe('jumping_jacks');
    expect(resolveCameraExerciseId({ id: 'gb_1', name: 'Glute Bridge', mode: 'reps', cameraId: 'leg_raise' })).toBe('glute_bridge');
    expect(resolveCameraExerciseId({ id: 'hk_1', name: 'High Knees', mode: 'time', cameraId: 'leg_raise' })).toBe('high_knees');
    expect(resolveCameraExerciseId({ id: 'mc_1', name: 'Mountain Climber', mode: 'reps', cameraId: 'leg_raise' })).toBe('high_knees');
    expect(resolveCameraExerciseId({ id: 'bp_1', name: 'Burpee', mode: 'reps' })).toBe('burpee');
    expect(resolveCameraExerciseId({ id: 'cr_1', name: 'Standing Calf Raise', mode: 'reps', cameraId: 'leg_raise' })).toBe('calf_raise');
    expect(resolveCameraExerciseId({ id: 'ws_1', name: 'Wall Sit', mode: 'time', cameraId: 'core_hold' })).toBe('wall_sit');
  });

  it('Jumping Jacks REJECTS arm-only raises when feet do not jump wide', () => {
    const analyzer = getCameraExerciseSpec('jumping_jacks').createAnalyzer();
    let t = 0;

    // Calibrate closed standing stance
    for (let i = 0; i < 12; i++) {
      analyzer.update(makeStandingFrontPose({ armRaise: 0, legSpread: 0 }), (t += 40), 640, 640);
    }

    // Raise BOTH arms fully overhead while keeping legs closed (cheating!)
    for (let i = 0; i <= 10; i++) {
      analyzer.update(makeStandingFrontPose({ armRaise: i / 10, legSpread: 0 }), (t += 40), 640, 640);
    }
    let last = analyzer.update(makeStandingFrontPose({ armRaise: 1, legSpread: 0 }), (t += 40), 640, 640);
    // Lower arms back down
    for (let i = 10; i >= 0; i--) {
      last = analyzer.update(makeStandingFrontPose({ armRaise: i / 10, legSpread: 0 }), (t += 40), 640, 640);
    }

    expect(last.validReps).toBe(0);
    expect(last.rejectedReps).toBe(1);
    expect(last.lastRepEvent?.fault?.code).toBe('LEGS_NOT_OPEN');
  });

  it('Jumping Jacks COUNTS valid full-body rep when BOTH arms go overhead AND feet jump wide', () => {
    const analyzer = getCameraExerciseSpec('jumping_jacks').createAnalyzer();
    let t = 0;

    for (let i = 0; i < 12; i++) {
      analyzer.update(makeStandingFrontPose({ armRaise: 0, legSpread: 0 }), (t += 40), 640, 640);
    }
    // Open BOTH arms & legs simultaneously
    for (let i = 0; i <= 10; i++) {
      const p = i / 10;
      analyzer.update(makeStandingFrontPose({ armRaise: p, legSpread: p }), (t += 40), 640, 640);
    }
    let last = analyzer.update(makeStandingFrontPose({ armRaise: 1, legSpread: 1 }), (t += 40), 640, 640);
    // Return cleanly to closed stance
    for (let i = 10; i >= 0; i--) {
      const p = i / 10;
      last = analyzer.update(makeStandingFrontPose({ armRaise: p, legSpread: p }), (t += 40), 640, 640);
    }

    expect(last.validReps).toBe(1);
    expect(last.rejectedReps).toBe(0);
  });

  it('Core Hold (Plank) does NOT tick timer while standing upright', () => {
    const analyzer = getCameraExerciseSpec('core_hold').createAnalyzer();
    let t = 0;
    let last = analyzer.update(makeStandingFrontPose({ armRaise: 0, legSpread: 0 }), t, 640, 640);
    for (let i = 0; i < 30; i++) {
      last = analyzer.update(makeStandingFrontPose({ armRaise: 0, legSpread: 0 }), (t += 100), 640, 640);
    }
    expect(last.validReps).toBe(0);
    expect(last.activeFaults[0]?.code).toBe('GET_ON_FLOOR');
  });
});
