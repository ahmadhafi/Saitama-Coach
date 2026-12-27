import { LM } from '../landmarks';
import type { NormalizedLandmark } from '../types';

/**
 * Creates a blank 33-landmark BlazePose array centered safely in frame.
 */
export function blankPose(visibility = 0.96): NormalizedLandmark[] {
  return Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility,
  }));
}

function setPair(
  pose: NormalizedLandmark[],
  leftIdx: number,
  rightIdx: number,
  x: number,
  y: number,
  xOffset = 0,
  visibility = 0.96,
): void {
  pose[leftIdx] = { x: x - xOffset, y, z: 0, visibility };
  pose[rightIdx] = { x: x + xOffset, y, z: 0, visibility };
}

/**
 * Smooth triangle wave: 0 -> 1 -> 0 over t in [0..1], with short lockout holds
 * at start and end so state machines see realistic standing/bottom dwell.
 */
export function repWave(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.22) return 0; // initial lockout hold (allows calibration)
  if (clamped > 0.85) return 0; // end lockout hold
  const active = (clamped - 0.22) / (0.85 - 0.22);
  if (active < 0.45) {
    const p = active / 0.45;
    return 0.5 - 0.5 * Math.cos(Math.PI * p);
  }
  if (active < 0.58) {
    return 1; // bottom dwell
  }
  const p = (active - 0.58) / 0.42;
  return 0.5 + 0.5 * Math.cos(Math.PI * p);
}

/**
 * Side-profile squat landmark builder (facing right).
 * Uses pixel-like coordinates normalized to a 1:1 square frame (or caller frameWidth=frameHeight)
 * for predictable exact biomechanical angles in tests and simulations.
 */
export function buildSquatPose(opts: {
  progress: number; // 0 = standing, 1 = bottom
  depth?: number; // 1 = full depth (~85 deg knee), 0.5 = shallow (~120 deg)
  torsoLeanDeg?: number; // forward lean at bottom
  heelLift?: number; // fraction of leg height
  obliqueValgus?: boolean;
  gobletHold?: boolean;
  bellDrift?: boolean;
  visibility?: number;
}): NormalizedLandmark[] {
  const vis = opts.visibility ?? 0.96;
  const pose = blankPose(vis);
  const p = opts.progress * (opts.depth ?? 1);

  const legHeight = 0.44;
  const thighLen = 0.22;
  const shinLen = 0.22;
  const torsoLen = 0.25;

  const ankleX = 0.48;
  const ankleY = 0.84;
  const heelY = ankleY + 0.025 - (opts.heelLift ?? 0) * legHeight * opts.progress;

  // At bottom (p=1), shin angles forward (+30 deg) and thigh drops near horizontal (-8 deg below horizontal)
  const shinAngleFromVertDeg = 32 * p;
  const shinRad = (shinAngleFromVertDeg * Math.PI) / 180;
  const kneeX = ankleX + Math.sin(shinRad) * shinLen;
  const kneeY = ankleY - Math.cos(shinRad) * shinLen;

  // Thigh angle relative to vertical pointing UP from knee to hip:
  // standing: 0 deg (straight up). full bottom: ~98 deg back (hip slightly below knee).
  const thighAngleFromVertDeg = 98 * p;
  const thighRad = (thighAngleFromVertDeg * Math.PI) / 180;
  const hipX = kneeX - Math.sin(thighRad) * thighLen;
  const hipY = kneeY - Math.cos(thighRad) * thighLen;

  const leanDeg = (opts.torsoLeanDeg ?? 24) * p + 4;
  const leanRad = (leanDeg * Math.PI) / 180;
  const shoulderX = hipX + Math.sin(leanRad) * torsoLen;
  const shoulderY = hipY - Math.cos(leanRad) * torsoLen;

  const noseX = shoulderX + Math.sin(leanRad) * 0.06;
  const noseY = shoulderY - Math.cos(leanRad) * 0.06;

  const hipOffset = opts.obliqueValgus ? 0.08 : 0.008;
  const ankleOffset = opts.obliqueValgus ? 0.095 : 0.008;
  const kneeOffset = opts.obliqueValgus ? 0.095 - 0.04 * p : 0.008;

  pose[LM.NOSE] = { x: noseX, y: noseY, z: 0, visibility: vis };
  setPair(pose, LM.LEFT_EAR, LM.RIGHT_EAR, noseX - 0.015, noseY - 0.005, 0.01, vis);
  setPair(pose, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, hipOffset, vis);
  setPair(pose, LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, hipOffset, vis);
  setPair(pose, LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, kneeOffset, vis);
  setPair(pose, LM.LEFT_ANKLE, LM.RIGHT_ANKLE, ankleX, ankleY, ankleOffset, vis);
  setPair(pose, LM.LEFT_HEEL, LM.RIGHT_HEEL, ankleX - 0.025, heelY, ankleOffset, vis);
  setPair(pose, LM.LEFT_FOOT_INDEX, LM.RIGHT_FOOT_INDEX, ankleX + 0.055, ankleY + 0.025, ankleOffset, vis);

  if (opts.gobletHold) {
    const drift = opts.bellDrift ? 0.18 * opts.progress : 0;
    const wristX = shoulderX + 0.05 + drift;
    const wristY = shoulderY + 0.04 + drift * 0.8;
    setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, shoulderX + 0.02, shoulderY + 0.09, 0.02, vis);
    setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, wristX, wristY, 0.015, vis);
  } else {
    // Counterbalance arms reaching slightly forward during squat
    const elbowX = shoulderX + 0.06 + 0.08 * p;
    const elbowY = shoulderY + 0.08 - 0.06 * p;
    const wristX = elbowX + 0.04 + 0.10 * p;
    const wristY = elbowY + 0.06 - 0.06 * p;
    setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, elbowX, elbowY, 0.01, vis);
    setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, wristX, wristY, 0.01, vis);
  }

  return pose;
}

/**
 * Side-profile push-up landmark builder (head to the right, hands planted).
 */
export function buildPushupPose(opts: {
  progress: number; // 0 = top plank, 1 = chest down
  depth?: number; // 1 = full (~80 deg elbow), 0.45 = shallow (~130 deg)
  hipSag?: number; // positive drops hip down (sag)
  hipPike?: number; // positive raises hip up (pike)
  visibility?: number;
}): NormalizedLandmark[] {
  const vis = opts.visibility ?? 0.96;
  const pose = blankPose(vis);
  const p = opts.progress * (opts.depth ?? 1);

  const wristX = 0.72;
  const wristY = 0.72;
  const ankleX = 0.18;
  const ankleY = 0.70;

  // Shoulder drops vertically toward wrist as elbow bends
  const shoulderX = 0.70;
  const shoulderY = 0.42 + 0.21 * p;

  // Elbow pushes back horizontally & slightly up as chest lowers
  const elbowX = 0.71 - 0.14 * p;
  const elbowY = (wristY + shoulderY) * 0.5 - 0.02 * p;

  // Linear body line between shoulder and ankle
  const hipT = 0.5;
  const hipX = shoulderX + (ankleX - shoulderX) * hipT;
  const baseHipY = shoulderY + (ankleY - shoulderY) * hipT;
  const hipY =
    baseHipY + (opts.hipSag ?? 0) * 0.14 - (opts.hipPike ?? 0) * 0.16;

  const kneeX = shoulderX + (ankleX - shoulderX) * 0.76;
  const baseKneeY = shoulderY + (ankleY - shoulderY) * 0.76;
  const kneeY = baseKneeY + (opts.hipSag ?? 0) * 0.06;

  pose[LM.NOSE] = { x: shoulderX + 0.08, y: shoulderY - 0.03, z: 0, visibility: vis };
  setPair(pose, LM.LEFT_EAR, LM.RIGHT_EAR, shoulderX + 0.06, shoulderY - 0.04, 0.006, vis);
  setPair(pose, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.008, vis);
  setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, elbowX, elbowY, 0.008, vis);
  setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, wristX, wristY, 0.008, vis);
  setPair(pose, LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, 0.008, vis);
  setPair(pose, LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, 0.008, vis);
  setPair(pose, LM.LEFT_ANKLE, LM.RIGHT_ANKLE, ankleX, ankleY, 0.008, vis);
  setPair(pose, LM.LEFT_HEEL, LM.RIGHT_HEEL, ankleX - 0.02, ankleY - 0.03, 0.008, vis);
  setPair(pose, LM.LEFT_FOOT_INDEX, LM.RIGHT_FOOT_INDEX, ankleX, ankleY + 0.03, 0.008, vis);
  return pose;
}

/**
 * Side-profile sit-up landmark builder (feet to right, lying flat left).
 */
export function buildSitupPose(opts: {
  progress: number; // 0 = flat supine, 1 = seated upright
  topAngleDeg?: number; // torso angle from horizontal at progress=1
  baseAngleDeg?: number; // torso angle from horizontal at progress=0
  footLift?: number; // fraction of leg height
  visibility?: number;
}): NormalizedLandmark[] {
  const vis = opts.visibility ?? 0.96;
  const pose = blankPose(vis);
  const p = opts.progress;

  const hipX = 0.44;
  const hipY = 0.78;
  const torsoLen = 0.25;

  const baseDeg = opts.baseAngleDeg ?? 6;
  const topDeg = opts.topAngleDeg ?? 78;
  const torsoAngleDeg = baseDeg + (topDeg - baseDeg) * p;
  const rad = (torsoAngleDeg * Math.PI) / 180;

  const shoulderX = hipX - Math.cos(rad) * torsoLen;
  const shoulderY = hipY - Math.sin(rad) * torsoLen;

  const kneeX = 0.62;
  const kneeY = 0.58;
  const ankleX = 0.76;
  const ankleY = 0.78 - (opts.footLift ?? 0) * 0.34 * p;

  pose[LM.NOSE] = {
    x: shoulderX - Math.cos(rad) * 0.055 + 0.015,
    y: shoulderY - Math.sin(rad) * 0.055 - 0.01,
    z: 0,
    visibility: vis,
  };
  setPair(pose, LM.LEFT_EAR, LM.RIGHT_EAR, shoulderX - Math.cos(rad) * 0.045, shoulderY - Math.sin(rad) * 0.045, 0.006, vis);
  setPair(pose, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.008, vis);
  setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, shoulderX + 0.03, shoulderY - 0.04, 0.008, vis);
  setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, shoulderX - 0.02, shoulderY - 0.055, 0.008, vis);
  setPair(pose, LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, 0.008, vis);
  setPair(pose, LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, 0.008, vis);
  setPair(pose, LM.LEFT_ANKLE, LM.RIGHT_ANKLE, ankleX, ankleY, 0.008, vis);
  setPair(pose, LM.LEFT_HEEL, LM.RIGHT_HEEL, ankleX - 0.02, ankleY + 0.02, 0.008, vis);
  setPair(pose, LM.LEFT_FOOT_INDEX, LM.RIGHT_FOOT_INDEX, ankleX + 0.045, ankleY + 0.015, 0.008, vis);
  return pose;
}

/**
 * Side-profile reverse lunge builder (facing right).
 */
export function buildLungePose(opts: {
  progress: number; // 0 = standing bilateral, 1 = bottom split lunge
  steppingLeg: 'left' | 'right';
  depth?: number; // 1 = full depth (~90/90), 0.45 = shallow
  torsoLeanDeg?: number;
  frontHeelLift?: number;
  visibility?: number;
}): NormalizedLandmark[] {
  const vis = opts.visibility ?? 0.96;
  const pose = blankPose(vis);
  const p = opts.progress * (opts.depth ?? 1);

  const legHeight = 0.44;
  const frontAnkleX = 0.56;
  const ankleY = 0.85;
  const frontHeelY = ankleY + 0.022 - (opts.frontHeelLift ?? 0) * legHeight * opts.progress;

  const stepP = opts.progress;
  const frontKneeX = frontAnkleX + 0.03 * p;
  const frontKneeY = ankleY - 0.22 + 0.02 * p;

  // Hip drops vertically from 0.41 down to ~0.62
  const hipX = frontAnkleX - 0.14 * stepP;
  const hipY = 0.41 + 0.21 * p;

  // Rear leg steps backward behind hip
  const rearAnkleX = frontAnkleX - 0.34 * stepP;
  const rearAnkleY = ankleY - 0.02 * stepP;
  const rearKneeX = hipX - 0.02 * stepP;
  const rearKneeY = 0.63 + 0.19 * p;

  const leanDeg = (opts.torsoLeanDeg ?? 8) * p;
  const leanRad = (leanDeg * Math.PI) / 180;
  const shoulderX = hipX + Math.sin(leanRad) * 0.24;
  const shoulderY = hipY - Math.cos(leanRad) * 0.24;

  pose[LM.NOSE] = { x: shoulderX + 0.015, y: shoulderY - 0.06, z: 0, visibility: vis };
  setPair(pose, LM.LEFT_EAR, LM.RIGHT_EAR, shoulderX, shoulderY - 0.06, 0.008, vis);
  setPair(pose, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.008, vis);
  setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, shoulderX, shoulderY + 0.10, 0.008, vis);
  setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, shoulderX + 0.01, shoulderY + 0.19, 0.008, vis);

  const isRightFront = opts.steppingLeg === 'left';
  if (isRightFront) {
    pose[LM.RIGHT_HIP] = { x: hipX, y: hipY, z: 0, visibility: vis };
    pose[LM.RIGHT_KNEE] = { x: frontKneeX, y: frontKneeY, z: 0, visibility: vis };
    pose[LM.RIGHT_ANKLE] = { x: frontAnkleX, y: ankleY, z: 0, visibility: vis };
    pose[LM.RIGHT_HEEL] = { x: frontAnkleX - 0.02, y: frontHeelY, z: 0, visibility: vis };
    pose[LM.RIGHT_FOOT_INDEX] = { x: frontAnkleX + 0.05, y: ankleY + 0.02, z: 0, visibility: vis };

    pose[LM.LEFT_HIP] = { x: hipX, y: hipY, z: 0, visibility: vis };
    pose[LM.LEFT_KNEE] = { x: rearKneeX, y: rearKneeY, z: 0, visibility: vis };
    pose[LM.LEFT_ANKLE] = { x: rearAnkleX, y: rearAnkleY, z: 0, visibility: vis };
    pose[LM.LEFT_HEEL] = { x: rearAnkleX - 0.02, y: rearAnkleY - 0.02, z: 0, visibility: vis };
    pose[LM.LEFT_FOOT_INDEX] = { x: rearAnkleX + 0.03, y: rearAnkleY + 0.02, z: 0, visibility: vis };
  } else {
    pose[LM.LEFT_HIP] = { x: hipX, y: hipY, z: 0, visibility: vis };
    pose[LM.LEFT_KNEE] = { x: frontKneeX, y: frontKneeY, z: 0, visibility: vis };
    pose[LM.LEFT_ANKLE] = { x: frontAnkleX, y: ankleY, z: 0, visibility: vis };
    pose[LM.LEFT_HEEL] = { x: frontAnkleX - 0.02, y: frontHeelY, z: 0, visibility: vis };
    pose[LM.LEFT_FOOT_INDEX] = { x: frontAnkleX + 0.05, y: ankleY + 0.02, z: 0, visibility: vis };

    pose[LM.RIGHT_HIP] = { x: hipX, y: hipY, z: 0, visibility: vis };
    pose[LM.RIGHT_KNEE] = { x: rearKneeX, y: rearKneeY, z: 0, visibility: vis };
    pose[LM.RIGHT_ANKLE] = { x: rearAnkleX, y: rearAnkleY, z: 0, visibility: vis };
    pose[LM.RIGHT_HEEL] = { x: rearAnkleX - 0.02, y: rearAnkleY - 0.02, z: 0, visibility: vis };
    pose[LM.RIGHT_FOOT_INDEX] = { x: rearAnkleX + 0.03, y: rearAnkleY + 0.02, z: 0, visibility: vis };
  }
  return pose;
}

/**
 * Side-profile Romanian Deadlift builder (facing right).
 */
export function buildRdlPose(opts: {
  progress: number; // 0 = standing, 1 = bottom hinge
  depth?: number; // 1 = full hinge (torso ~68 deg from vertical), 0.45 = shallow
  kneeBendDeg?: number; // soft knee ~18 deg; squatting hinge ~62 deg
  weightDrift?: number; // horizontal drift away from legs
  topHyperextend?: boolean;
  visibility?: number;
}): NormalizedLandmark[] {
  const vis = opts.visibility ?? 0.96;
  const pose = blankPose(vis);
  const p = opts.progress * (opts.depth ?? 1);

  const ankleX = 0.48;
  const ankleY = 0.86;
  const shinLen = 0.22;
  const thighLen = 0.22;
  const torsoLen = 0.25;

  const extraKnee = opts.kneeBendDeg ?? 18;
  const shinForwardDeg = Math.max(0, (extraKnee - 10) * 0.45) * p;
  const shinRad = (shinForwardDeg * Math.PI) / 180;
  const kneeX = ankleX + Math.sin(shinRad) * shinLen;
  const kneeY = ankleY - Math.cos(shinRad) * shinLen;

  const thighBackDeg = extraKnee * 0.65 * p + 10 * p;
  const thighRad = (thighBackDeg * Math.PI) / 180;
  const hipX = kneeX - Math.sin(thighRad) * thighLen;
  const hipY = kneeY - Math.cos(thighRad) * thighLen;

  let trunkDeg = 72 * p;
  if (opts.topHyperextend && opts.progress < 0.05) {
    trunkDeg = -20; // leaning back past vertical at top
  }
  const trunkRad = (trunkDeg * Math.PI) / 180;
  const shoulderX = hipX + Math.sin(trunkRad) * torsoLen;
  const shoulderY = hipY - Math.cos(trunkRad) * torsoLen;

  // Arms pull close to thighs/shins (lats braced) over midfoot unless drifted forward
  const driftX = (opts.weightDrift ?? 0) * p;
  const wristX = (1 - p) * (hipX + 0.04) + p * (kneeX + 0.025) + driftX;
  const wristY = (1 - p) * (hipY + 0.06) + p * (kneeY + 0.045);
  const elbowX = (shoulderX + wristX) * 0.5;
  const elbowY = (shoulderY + wristY) * 0.5;

  pose[LM.NOSE] = {
    x: shoulderX + Math.sin(trunkRad) * 0.06,
    y: shoulderY - Math.cos(trunkRad) * 0.06,
    z: 0,
    visibility: vis,
  };
  setPair(pose, LM.LEFT_EAR, LM.RIGHT_EAR, shoulderX + Math.sin(trunkRad) * 0.045, shoulderY - Math.cos(trunkRad) * 0.045, 0.006, vis);
  setPair(pose, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.008, vis);
  setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, elbowX, elbowY, 0.008, vis);
  setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, wristX, wristY, 0.008, vis);
  setPair(pose, LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, 0.008, vis);
  setPair(pose, LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, 0.008, vis);
  setPair(pose, LM.LEFT_ANKLE, LM.RIGHT_ANKLE, ankleX, ankleY, 0.008, vis);
  setPair(pose, LM.LEFT_HEEL, LM.RIGHT_HEEL, ankleX - 0.02, ankleY + 0.02, 0.008, vis);
  setPair(pose, LM.LEFT_FOOT_INDEX, LM.RIGHT_FOOT_INDEX, ankleX + 0.05, ankleY + 0.02, 0.008, vis);
  return pose;
}

/**
 * Side-oblique Overhead Press builder (facing right, standing with headroom).
 */
export function buildOhpPose(opts: {
  progress: number; // 0 = shoulder rack, 1 = full overhead lockout
  heightRatio?: number; // 1 = full lockout, 0.55 = short lockout
  legDriveKneeDip?: boolean;
  laybackDeg?: number;
  forwardDrift?: number;
  visibility?: number;
}): NormalizedLandmark[] {
  const vis = opts.visibility ?? 0.96;
  const pose = blankPose(vis);
  const p = opts.progress * (opts.heightRatio ?? 1);

  const ankleX = 0.48;
  const ankleY = 0.90;
  const kneeDip = opts.legDriveKneeDip ? Math.sin(opts.progress * Math.PI) : 0;

  const kneeX = ankleX + 0.06 * kneeDip;
  const kneeY = ankleY - 0.19 + 0.02 * kneeDip;
  const hipX = ankleX - 0.04 * kneeDip;
  const hipY = kneeY - 0.19 + 0.03 * kneeDip;

  const leanBackDeg = (opts.laybackDeg ?? 0) * opts.progress;
  const leanRad = (-leanBackDeg * Math.PI) / 180;
  const shoulderX = hipX + Math.sin(leanRad) * 0.21;
  const shoulderY = hipY - Math.cos(leanRad) * 0.21;

  // At rack (p=0): wrist right above shoulder, elbow bent down/forward (~65 deg)
  // At top (p=1): arm vertical overhead (elbow ~178 deg, shoulder flexion ~175 deg)
  const elbowX = shoulderX + 0.05 * (1 - p) + (opts.forwardDrift ?? 0) * 0.5 * p;
  const elbowY = shoulderY + 0.09 * (1 - p) - 0.11 * p;

  const wristX =
    shoulderX + 0.03 * (1 - p) + (opts.forwardDrift ?? 0) * p;
  const wristY = shoulderY - 0.02 * (1 - p) - 0.23 * p;

  pose[LM.NOSE] = { x: shoulderX + 0.025, y: shoulderY - 0.065, z: 0, visibility: vis };
  setPair(pose, LM.LEFT_EAR, LM.RIGHT_EAR, shoulderX, shoulderY - 0.065, 0.008, vis);
  setPair(pose, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.008, vis);
  setPair(pose, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, elbowX, elbowY, 0.008, vis);
  setPair(pose, LM.LEFT_WRIST, LM.RIGHT_WRIST, wristX, wristY, 0.008, vis);
  setPair(pose, LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, 0.008, vis);
  setPair(pose, LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, 0.008, vis);
  setPair(pose, LM.LEFT_ANKLE, LM.RIGHT_ANKLE, ankleX, ankleY, 0.008, vis);
  setPair(pose, LM.LEFT_HEEL, LM.RIGHT_HEEL, ankleX - 0.02, ankleY + 0.02, 0.008, vis);
  setPair(pose, LM.LEFT_FOOT_INDEX, LM.RIGHT_FOOT_INDEX, ankleX + 0.05, ankleY + 0.02, 0.008, vis);
  return pose;
}
