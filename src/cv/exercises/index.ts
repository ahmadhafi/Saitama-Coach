import type { CameraExerciseId, CameraExerciseSpec } from '../types';
import { LUNGE_SPEC } from './lunge';
import { OHP_SPEC } from './ohp';
import { PUSHUP_SPEC } from './pushup';
import { RDL_SPEC } from './rdl';
import { SITUP_SPEC } from './situp';
import { GOBLET_SQUAT_SPEC, SQUAT_SPEC } from './squat';

export const CAMERA_EXERCISE_SPECS: Record<CameraExerciseId, CameraExerciseSpec> = {
  squat: SQUAT_SPEC,
  pushup: PUSHUP_SPEC,
  situp: SITUP_SPEC,
  goblet_squat: GOBLET_SQUAT_SPEC,
  reverse_lunge: LUNGE_SPEC,
  rdl: RDL_SPEC,
  overhead_press: OHP_SPEC,
};

export const CAMERA_EXERCISE_ORDER: ReadonlyArray<CameraExerciseId> = [
  'squat',
  'pushup',
  'situp',
  'goblet_squat',
  'reverse_lunge',
  'rdl',
  'overhead_press',
];

export function getCameraExerciseSpec(id: CameraExerciseId): CameraExerciseSpec {
  return CAMERA_EXERCISE_SPECS[id];
}
