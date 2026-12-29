import type { CameraExerciseId, CameraExerciseSpec } from '../types';
import { LUNGE_SPEC } from './lunge';
import { OHP_SPEC } from './ohp';
import { PUSHUP_SPEC } from './pushup';
import { RDL_SPEC } from './rdl';
import { SITUP_SPEC } from './situp';
import { GOBLET_SQUAT_SPEC, SQUAT_SPEC } from './squat';
import {
  BURPEE_SPEC,
  CALF_RAISE_SPEC,
  GLUTE_BRIDGE_SPEC,
  HIGH_KNEES_SPEC,
  JUMPING_JACKS_SPEC,
  WALL_SIT_SPEC,
} from './strictAnalyzers';
import {
  CORE_HOLD_SPEC,
  CURL_SPEC,
  FLOOR_PRESS_SPEC,
  LATERAL_RAISE_SPEC,
  LEG_RAISE_SPEC,
  ROW_SPEC,
  TRICEP_EXT_SPEC,
} from './universal';

export const CAMERA_EXERCISE_SPECS: Record<CameraExerciseId, CameraExerciseSpec> = {
  squat: SQUAT_SPEC,
  pushup: PUSHUP_SPEC,
  situp: SITUP_SPEC,
  goblet_squat: GOBLET_SQUAT_SPEC,
  reverse_lunge: LUNGE_SPEC,
  rdl: RDL_SPEC,
  overhead_press: OHP_SPEC,
  floor_press: FLOOR_PRESS_SPEC,
  row: ROW_SPEC,
  curl: CURL_SPEC,
  tricep_ext: TRICEP_EXT_SPEC,
  lateral_raise: LATERAL_RAISE_SPEC,
  leg_raise: LEG_RAISE_SPEC,
  core_hold: CORE_HOLD_SPEC,
  jumping_jacks: JUMPING_JACKS_SPEC,
  high_knees: HIGH_KNEES_SPEC,
  glute_bridge: GLUTE_BRIDGE_SPEC,
  burpee: BURPEE_SPEC,
  calf_raise: CALF_RAISE_SPEC,
  wall_sit: WALL_SIT_SPEC,
};

export const CAMERA_EXERCISE_ORDER: ReadonlyArray<CameraExerciseId> = [
  'squat',
  'pushup',
  'situp',
  'goblet_squat',
  'reverse_lunge',
  'rdl',
  'overhead_press',
  'floor_press',
  'row',
  'curl',
  'tricep_ext',
  'lateral_raise',
  'leg_raise',
  'core_hold',
  'jumping_jacks',
  'high_knees',
  'glute_bridge',
  'burpee',
  'calf_raise',
  'wall_sit',
];

export function getCameraExerciseSpec(id: CameraExerciseId): CameraExerciseSpec {
  return CAMERA_EXERCISE_SPECS[id];
}
