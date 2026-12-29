import { LM, SIDE_CHAINS } from '../landmarks';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromVertical,
  angleFromVertical3D,
  distance2D,
  pickBetterSide,
  PoseSmoother,
  toPixelLandmarks,
} from '../math';
import type {
  CameraExerciseId,
  CameraExerciseSpec,
  ExerciseAnalyzer,
  FormFault,
  FrameAnalysis,
  NormalizedLandmark,
  Point2D,
  RepEvent,
  RepPhase,
  VoiceCueRequest,
} from '../types';
import {
  createPausedFrame,
  makeFrame,
  OcclusionGate,
  round1,
  round2,
} from './helpers';

function minVisibilityOf(
  landmarks: ReadonlyArray<NormalizedLandmark>,
  indices: ReadonlyArray<number>,
): { minVis: number; allInBounds: boolean } {
  let minVis = 1;
  let allInBounds = true;
  for (const idx of indices) {
    const lm = landmarks[idx];
    if (!lm) return { minVis: 0, allInBounds: false };
    const v = lm.visibility ?? 1;
    if (v < minVis) minVis = v;
    if (lm.x < 0.01 || lm.x > 0.99 || lm.y < 0.01 || lm.y > 0.99) {
      allInBounds = false;
    }
  }
  return { minVis, allInBounds };
}

function horizontalDeg(a: Point2D, b: Point2D): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return (Math.atan2(dy, Math.max(1e-4, dx)) * 180) / Math.PI;
}

// ============================================================================
// 1. STRICT JUMPING JACKS ANALYZER (Requires BOTH arms overhead AND legs wide!)
// ============================================================================
const JJ_JOINTS = [
  LM.LEFT_SHOULDER,
  LM.RIGHT_SHOULDER,
  LM.LEFT_ELBOW,
  LM.RIGHT_ELBOW,
  LM.LEFT_WRIST,
  LM.RIGHT_WRIST,
  LM.LEFT_HIP,
  LM.RIGHT_HIP,
  LM.LEFT_ANKLE,
  LM.RIGHT_ANKLE,
];

class JumpingJacksAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId = 'jumping_jacks';
  private readonly smoother = new PoseSmoother(1.6, 0.05, 1.0);
  private readonly occlusion = new OcclusionGate(260);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private baseAnkleSpreadRatio = 0.85;
  private baseSamples = 0;

  private attemptStartMs: number | null = null;
  private armsRaisedThisAttempt = false;
  private bothArmsRaisedThisAttempt = false;
  private legsOpenedThisAttempt = false;
  private peakArmDeg = 0;
  private peakSpreadRatio = 0;
  private lastRepEvent: RepEvent | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.setupStableSinceMs = null;
    this.baseAnkleSpreadRatio = 0.85;
    this.baseSamples = 0;
    this.attemptStartMs = null;
    this.armsRaisedThisAttempt = false;
    this.bothArmsRaisedThisAttempt = false;
    this.legsOpenedThisAttempt = false;
    this.peakArmDeg = 0;
    this.peakSpreadRatio = 0;
    this.lastRepEvent = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'JACK',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'bilateral',
      });
    }

    const vis = minVisibilityOf(rawLandmarks, JJ_JOINTS);
    const isVisible = vis.minVis >= 0.42 && vis.allInBounds;

    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      this.attemptStartMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'JACK',
        minVis: vis.minVis,
        allInBounds: vis.allInBounds,
        detectedSide: 'bilateral',
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'JACK',
        primaryAngleDeg: this.peakArmDeg,
        angles: {},
        metrics: { minVisibility: round2(vis.minVis) },
        cueBanner: 'STEP BACK — SHOW FULL BODY',
        subCue: 'Both arms and both feet must stay visible in frame',
        detectedSide: 'bilateral',
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);

    const ls = pts[LM.LEFT_SHOULDER]!;
    const rs = pts[LM.RIGHT_SHOULDER]!;
    const le = pts[LM.LEFT_ELBOW]!;
    const re = pts[LM.RIGHT_ELBOW]!;
    const lw = pts[LM.LEFT_WRIST]!;
    const rw = pts[LM.RIGHT_WRIST]!;
    const lh = pts[LM.LEFT_HIP]!;
    const rh = pts[LM.RIGHT_HIP]!;
    const la = pts[LM.LEFT_ANKLE]!;
    const ra = pts[LM.RIGHT_ANKLE]!;

    const leftArmLift = hasWorld
      ? angleBetween3D(worldLandmarks![LM.LEFT_HIP]!, worldLandmarks![LM.LEFT_SHOULDER]!, worldLandmarks![LM.LEFT_ELBOW]!)
      : angleBetweenPoints(lh, ls, le);
    const rightArmLift = hasWorld
      ? angleBetween3D(worldLandmarks![LM.RIGHT_HIP]!, worldLandmarks![LM.RIGHT_SHOULDER]!, worldLandmarks![LM.RIGHT_ELBOW]!)
      : angleBetweenPoints(rh, rs, re);
    const avgArmLift = (leftArmLift + rightArmLift) * 0.5;
    const minArmLift = Math.min(leftArmLift, rightArmLift);
    const maxArmLift = Math.max(leftArmLift, rightArmLift);

    const torsoH = Math.max(20, (distance2D(ls, lh) + distance2D(rs, rh)) * 0.5);
    const hipW = Math.max(14, distance2D(lh, rh));
    const shoulderW = Math.max(18, distance2D(ls, rs));
    const refWidth = Math.max(hipW, shoulderW * 0.62);
    const ankleSpread = Math.abs(la.x - ra.x);
    const spreadRatio = ankleSpread / refWidth;

    const wristsAboveShoulders =
      lw.y < ls.y - torsoH * 0.04 && rw.y < rs.y - torsoH * 0.04;

    const armsClosed = maxArmLift <= 55 && lw.y > ls.y && rw.y > rs.y;
    const feetClosed = spreadRatio <= Math.max(1.22, this.baseAnkleSpreadRatio * 1.24);
    const armsOpenFull = minArmLift >= 118 && wristsAboveShoulders;
    const anyArmHigh = maxArmLift >= 92;
    const feetOpenWide =
      spreadRatio >= Math.max(1.52, this.baseAnkleSpreadRatio * 1.48) &&
      ankleSpread >= shoulderW * 0.88;

    let cueBanner = 'READY';
    let subCue = 'Jump feet wide + raise both arms overhead';
    const activeFaults: FormFault[] = [];
    const highlighted: number[] = [];
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;

    if (this.phase === 'SETUP') {
      if (armsClosed && spreadRatio <= 1.38) {
        this.baseSamples += 1;
        this.baseAnkleSpreadRatio =
          this.baseSamples === 1
            ? Math.min(1.15, Math.max(0.45, spreadRatio))
            : this.baseAnkleSpreadRatio * 0.8 + Math.min(1.15, Math.max(0.45, spreadRatio)) * 0.2;
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 320) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — JUMP & OPEN';
          subCue = 'Jump feet wide while raising both arms overhead';
          voiceCue = { key: 'ready_jj', priority: 'setup', text: 'Ready. Begin jumping jacks.' };
        } else {
          cueBanner = 'HOLD STILL — CALIBRATING';
          subCue = 'Stand tall with feet together and arms down';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'STAND TALL TO START';
        subCue = 'Bring feet together and lower both arms';
      }
    } else if (this.phase === 'LOCKOUT') {
      cueBanner = 'JUMP WIDE + ARMS UP';
      subCue = `Spread ${round2(spreadRatio)}x • Arms ${Math.round(minArmLift)}°`;
      if (anyArmHigh || feetOpenWide) {
        this.phase = 'ECCENTRIC';
        this.attemptStartMs = timestampMs;
        this.armsRaisedThisAttempt = anyArmHigh;
        this.bothArmsRaisedThisAttempt = armsOpenFull;
        this.legsOpenedThisAttempt = feetOpenWide;
        this.peakArmDeg = avgArmLift;
        this.peakSpreadRatio = spreadRatio;
      }
    } else if (this.phase === 'ECCENTRIC' || this.phase === 'BOTTOM') {
      this.peakArmDeg = Math.max(this.peakArmDeg, avgArmLift);
      this.peakSpreadRatio = Math.max(this.peakSpreadRatio, spreadRatio);
      if (anyArmHigh) this.armsRaisedThisAttempt = true;
      if (armsOpenFull) this.bothArmsRaisedThisAttempt = true;
      if (feetOpenWide) this.legsOpenedThisAttempt = true;

      if (this.bothArmsRaisedThisAttempt && this.legsOpenedThisAttempt) {
        this.phase = 'BOTTOM';
        cueBanner = 'FULL JACK — JUMP BACK IN';
        subCue = 'Land feet together with arms down';
      } else if (this.bothArmsRaisedThisAttempt && !this.legsOpenedThisAttempt) {
        cueBanner = 'JUMP FEET WIDE!';
        subCue = `Feet too narrow (${round2(spreadRatio)}x) — must jump legs open`;
        highlighted.push(LM.LEFT_ANKLE, LM.RIGHT_ANKLE, LM.LEFT_KNEE, LM.RIGHT_KNEE);
      } else if (this.legsOpenedThisAttempt && !this.bothArmsRaisedThisAttempt) {
        cueBanner = 'RAISE BOTH ARMS OVERHEAD!';
        subCue = `Arms ${Math.round(minArmLift)}° — raise both wrists above head`;
        highlighted.push(LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_ELBOW, LM.RIGHT_ELBOW);
      } else {
        cueBanner = 'OPEN ARMS & JUMP FEET';
        subCue = `Arms ${Math.round(minArmLift)}° • Feet ${round2(spreadRatio)}x`;
      }

      if (armsClosed && feetClosed) {
        const dur = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
        if (this.bothArmsRaisedThisAttempt && this.legsOpenedThisAttempt && dur >= 240) {
          this.validReps += 1;
          repEvent = {
            timestampMs,
            counted: true,
            repNumber: this.validReps,
            romSummary: `arms ${Math.round(this.peakArmDeg)}°, feet ${round2(this.peakSpreadRatio)}x`,
          };
          cueBanner = `COUNTED — REP ${this.validReps}`;
          subCue = 'Clean full-body jumping jack!';
          voiceCue = { key: `jj_rep_${this.validReps}`, priority: 'rep', text: `${this.validReps}` };
        } else if (dur >= 180 && (this.armsRaisedThisAttempt || this.legsOpenedThisAttempt)) {
          this.rejectedReps += 1;
          let fault: FormFault;
          if (!this.legsOpenedThisAttempt) {
            fault = {
              code: 'LEGS_NOT_OPEN',
              severity: 'major',
              shortBanner: 'NOT COUNTED — JUMP FEET WIDE',
              voiceCue: 'Not counted. Jump and open your feet wide while raising your arms.',
              detail: `Feet spread only ${round2(this.peakSpreadRatio)}x — arms-only does not count`,
              joints: [LM.LEFT_ANKLE, LM.RIGHT_ANKLE, LM.LEFT_HIP, LM.RIGHT_HIP],
            };
          } else if (!this.bothArmsRaisedThisAttempt) {
            fault = {
              code: 'ARMS_TOO_LOW',
              severity: 'major',
              shortBanner: 'NOT COUNTED — RAISE BOTH ARMS',
              voiceCue: 'Not counted. Raise both arms all the way overhead.',
              detail: `Peak arms ${Math.round(this.peakArmDeg)}° — bring both hands overhead`,
              joints: [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_WRIST, LM.RIGHT_WRIST],
            };
          } else {
            fault = {
              code: 'TOO_FAST',
              severity: 'major',
              shortBanner: 'NOT COUNTED — FULL MOTION',
              voiceCue: 'Not counted. Complete the full jump with control.',
              detail: 'Jump motion too short',
              joints: [LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
            };
          }
          repEvent = {
            timestampMs,
            counted: false,
            repNumber: this.validReps,
            fault,
            romSummary: fault.detail,
          };
          activeFaults.push(fault);
          highlighted.push(...fault.joints);
          cueBanner = fault.shortBanner;
          subCue = fault.detail;
          voiceCue = {
            key: `jj_rej_${fault.code}_${this.rejectedReps}`,
            priority: 'correction',
            text: fault.voiceCue,
          };
        }

        if (repEvent) this.lastRepEvent = repEvent;
        this.phase = 'LOCKOUT';
        this.attemptStartMs = null;
        this.armsRaisedThisAttempt = false;
        this.bothArmsRaisedThisAttempt = false;
        this.legsOpenedThisAttempt = false;
        this.peakArmDeg = 0;
        this.peakSpreadRatio = 0;
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: 'JACK',
      primaryAngleDeg: avgArmLift,
      angles: { arm: round1(avgArmLift), minArm: round1(minArmLift) },
      metrics: { feetSpread: round2(spreadRatio), minVisibility: round2(vis.minVis) },
      cueBanner,
      subCue,
      activeFaults,
      highlightedJoints: highlighted,
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: 'bilateral',
    });
  }
}

export const JUMPING_JACKS_SPEC: CameraExerciseSpec = {
  id: 'jumping_jacks',
  name: 'Jumping Jacks',
  stageLabel: 'Full-Body Cardio',
  cameraAngle: 'Full front view',
  cameraHeight: 'Waist / chest height',
  cameraDistance: '2.4 - 3.2 m',
  orientationHint: 'Stand facing camera so BOTH head, raised hands, and both feet are completely inside frame.',
  leadByExampleSteps: [
    'Start standing upright with feet together and arms resting at your sides.',
    'Jump both feet out wider than shoulder width while simultaneously swinging BOTH arms overhead.',
    'Jump feet back together and lower both arms to complete 1 valid rep.',
  ],
  countedRules: [
    'BOTH arms raised overhead (>= 118° and wrists above shoulders)',
    'BOTH feet jump wide apart (>= 1.5x hip width)',
    'Clean return to closed standing stance',
  ],
  rejectedRules: [
    'Raising arms WITHOUT jumping/opening legs',
    'Jumping legs WITHOUT raising both arms overhead',
    'Feet cut off from bottom of camera frame',
  ],
  unjudgedDisclosure: 'AI strictly checks BOTH full overhead arm lift AND wide foot jump spread simultaneously.',
  recommendedFacing: 'user',
  demoCycleMs: 1800,
  demoViewBoxNote: 'Front full-body jumping jack guide',
  createAnalyzer: () => new JumpingJacksAnalyzer(),
  getSimulationPresets: () => [],
};

// ============================================================================
// 2. STRICT HIGH KNEES / MOUNTAIN CLIMBER / ALTERNATING KNEE DRIVE ANALYZER
// ============================================================================
class HighKneesAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId = 'high_knees';
  private readonly smoother = new PoseSmoother(1.6, 0.05, 1.0);
  private readonly occlusion = new OcclusionGate(260);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private leftReps = 0;
  private rightReps = 0;
  private setupStableSinceMs: number | null = null;
  private leftHigh = false;
  private rightHigh = false;
  private lastLeg: 'left' | 'right' | null = null;
  private lastRepMs = 0;
  private lastRepEvent: RepEvent | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.leftReps = 0;
    this.rightReps = 0;
    this.setupStableSinceMs = null;
    this.leftHigh = false;
    this.rightHigh = false;
    this.lastLeg = null;
    this.lastRepMs = 0;
    this.lastRepEvent = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'KNEE DRIVE',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'bilateral',
      });
    }

    const req = [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE];
    const vis = minVisibilityOf(rawLandmarks, req);
    const isVisible = vis.minVis >= 0.42 && vis.allInBounds;

    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'KNEE DRIVE',
        minVis: vis.minVis,
        allInBounds: vis.allInBounds,
        detectedSide: 'bilateral',
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        leftReps: this.leftReps,
        rightReps: this.rightReps,
        primaryAngleLabel: 'KNEE DRIVE',
        primaryAngleDeg: 180,
        angles: {},
        metrics: { minVisibility: round2(vis.minVis) },
        cueBanner: 'STEP BACK — SHOW HIPS & KNEES',
        subCue: 'Keep shoulders, hips, and both knees visible',
        detectedSide: 'bilateral',
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);

    const ls = pts[LM.LEFT_SHOULDER]!;
    const rs = pts[LM.RIGHT_SHOULDER]!;
    const lh = pts[LM.LEFT_HIP]!;
    const rh = pts[LM.RIGHT_HIP]!;
    const lk = pts[LM.LEFT_KNEE]!;
    const rk = pts[LM.RIGHT_KNEE]!;

    const leftHipDeg = hasWorld
      ? angleBetween3D(worldLandmarks![LM.LEFT_SHOULDER]!, worldLandmarks![LM.LEFT_HIP]!, worldLandmarks![LM.LEFT_KNEE]!)
      : angleBetweenPoints(ls, lh, lk);
    const rightHipDeg = hasWorld
      ? angleBetween3D(worldLandmarks![LM.RIGHT_SHOULDER]!, worldLandmarks![LM.RIGHT_HIP]!, worldLandmarks![LM.RIGHT_KNEE]!)
      : angleBetweenPoints(rs, rh, rk);
    const minHipDeg = Math.min(leftHipDeg, rightHipDeg);

    const torsoH = Math.max(20, (distance2D(ls, lh) + distance2D(rs, rh)) * 0.5);
    const leftDriveHit = leftHipDeg <= 108 || lk.y <= lh.y + torsoH * 0.12;
    const rightDriveHit = rightHipDeg <= 108 || rk.y <= rh.y + torsoH * 0.12;
    const leftDown = leftHipDeg >= 138;
    const rightDown = rightHipDeg >= 138;

    let cueBanner = 'DRIVE KNEES HIGH';
    let subCue = `L:${Math.round(leftHipDeg)}° R:${Math.round(rightHipDeg)}°`;
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;

    if (this.phase === 'SETUP') {
      if (leftDown && rightDown) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 260) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — DRIVE KNEES';
          subCue = 'Alternate driving left & right knees to hip height';
          voiceCue = { key: 'ready_hk', priority: 'setup', text: 'Ready. Begin high knees.' };
        } else {
          cueBanner = 'HOLD — CALIBRATING';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'STAND TALL OR PLANK TO START';
      }
    } else {
      if (leftDown) this.leftHigh = false;
      if (rightDown) this.rightHigh = false;

      if (leftDriveHit && !this.leftHigh && rightDown && timestampMs - this.lastRepMs >= 180) {
        this.leftHigh = true;
        this.phase = 'BOTTOM';
        if (this.lastLeg !== 'left' || this.validReps === 0) {
          this.leftReps += 1;
          this.validReps += 1;
          this.lastLeg = 'left';
          this.lastRepMs = timestampMs;
          repEvent = {
            timestampMs,
            counted: true,
            repNumber: this.validReps,
            leg: 'left',
            romSummary: `left knee drive ${Math.round(leftHipDeg)}°`,
          };
          cueBanner = `COUNTED — REP ${this.validReps}`;
          subCue = 'Left knee high — switch to right!';
          voiceCue = { key: `hk_${this.validReps}`, priority: 'rep', text: `${this.validReps}` };
        }
      } else if (rightDriveHit && !this.rightHigh && leftDown && timestampMs - this.lastRepMs >= 180) {
        this.rightHigh = true;
        this.phase = 'BOTTOM';
        if (this.lastLeg !== 'right' || this.validReps === 0) {
          this.rightReps += 1;
          this.validReps += 1;
          this.lastLeg = 'right';
          this.lastRepMs = timestampMs;
          repEvent = {
            timestampMs,
            counted: true,
            repNumber: this.validReps,
            leg: 'right',
            romSummary: `right knee drive ${Math.round(rightHipDeg)}°`,
          };
          cueBanner = `COUNTED — REP ${this.validReps}`;
          subCue = 'Right knee high — switch to left!';
          voiceCue = { key: `hk_${this.validReps}`, priority: 'rep', text: `${this.validReps}` };
        }
      } else if (leftDown && rightDown) {
        this.phase = 'LOCKOUT';
      }

      if (repEvent) this.lastRepEvent = repEvent;
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      leftReps: this.leftReps,
      rightReps: this.rightReps,
      primaryAngleLabel: 'HIP DRIVE',
      primaryAngleDeg: minHipDeg,
      angles: { leftHip: round1(leftHipDeg), rightHip: round1(rightHipDeg) },
      metrics: { minVisibility: round2(vis.minVis) },
      cueBanner,
      subCue,
      activeFaults: [],
      highlightedJoints: [],
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: 'bilateral',
    });
  }
}

export const HIGH_KNEES_SPEC: CameraExerciseSpec = {
  id: 'high_knees',
  name: 'High Knees / Climbers',
  stageLabel: 'Cardio & Core Drive',
  cameraAngle: '45° front or side view',
  cameraHeight: 'Waist height',
  cameraDistance: '2.0 - 2.8 m',
  orientationHint: 'Show shoulders, hips, and both knees clearly so alternating knee drives count accurately.',
  leadByExampleSteps: [
    'Start tall (or in high plank for mountain climbers) with legs extended.',
    'Drive one knee cleanly up to hip level (<= 108° hip angle) while the opposite leg stays anchored.',
    'Alternate left and right briskly to count each full knee drive.',
  ],
  countedRules: ['Alternating left & right knee drives to hip height (<= 108°)', 'Full return between drives'],
  rejectedRules: ['Tiny low bounces that never reach hip height', 'Hopping both feet together without alternating'],
  unjudgedDisclosure: 'AI tracks alternating left and right hip-knee elevation in real time.',
  recommendedFacing: 'user',
  demoCycleMs: 1600,
  demoViewBoxNote: 'Alternating knee drive guide',
  perLeg: true,
  createAnalyzer: () => new HighKneesAnalyzer(),
  getSimulationPresets: () => [],
};

// ============================================================================
// 3. STRICT GLUTE BRIDGE ANALYZER (Lying on mat, hips lift UP to >= 162°)
// ============================================================================
class GluteBridgeAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId = 'glute_bridge';
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedTop = false;
  private peakHipDeg = 100;
  private lastRepEvent: RepEvent | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.setupStableSinceMs = null;
    this.attemptStartMs = null;
    this.attemptStarted = false;
    this.reachedTop = false;
    this.peakHipDeg = 100;
    this.lastRepEvent = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'HIP BRIDGE',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const best = pickBetterSide(
      rawLandmarks,
      [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
      [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    );
    const isVisible = best.minVis >= 0.45 && best.allInBounds;
    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'HIP BRIDGE',
        minVis: best.minVis,
        allInBounds: best.allInBounds,
        detectedSide: best.side,
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'HIP BRIDGE',
        primaryAngleDeg: this.peakHipDeg,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'STEP IN FRAME',
        subCue: 'Show full side view on mat',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const s = pts[c.shoulder]!;
    const h = pts[c.hip]!;
    const k = pts[c.knee]!;
    const a = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const hipDeg = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.knee]!)
      : angleBetweenPoints(s, h, k);
    const kneeDeg = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(h, k, a);
    const bodyHorizDeg = horizontalDeg(s, a);
    const lyingOnMat = bodyHorizDeg <= 40 && kneeDeg <= 135;

    let cueBanner = 'DRIVE HIPS UP';
    let subCue = `Hip ${Math.round(hipDeg)}° (target >= 162°)`;
    const activeFaults: FormFault[] = [];
    const highlighted: number[] = [];
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;

    if (!lyingOnMat) {
      cueBanner = 'LIE ON MAT — BEND KNEES';
      subCue = 'Lie flat on your back with knees bent before bridging';
      highlighted.push(c.shoulder, c.hip, c.knee);
    } else if (this.phase === 'SETUP') {
      if (hipDeg <= 140) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 300) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — LIFT HIPS';
          voiceCue = { key: 'ready_gb', priority: 'setup', text: 'Ready. Begin glute bridges.' };
        } else {
          cueBanner = 'HOLD FLAT — CALIBRATING';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'LOWER HIPS TO MAT TO START';
      }
    } else if (this.phase === 'LOCKOUT') {
      cueBanner = 'DRIVE HIPS UP';
      if (hipDeg >= 145) {
        this.phase = 'CONCENTRIC';
        this.attemptStartMs = timestampMs;
        this.attemptStarted = true;
        this.reachedTop = hipDeg >= 162;
        this.peakHipDeg = hipDeg;
      }
    } else if (this.phase === 'CONCENTRIC' || this.phase === 'BOTTOM') {
      this.peakHipDeg = Math.max(this.peakHipDeg, hipDeg);
      if (hipDeg >= 162) {
        this.reachedTop = true;
        this.phase = 'BOTTOM';
        cueBanner = 'TOP HIT — SQUEEZE & LOWER';
      } else {
        cueBanner = 'LIFT HIPS HIGHER';
      }

      if (hipDeg <= 138) {
        const dur = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
        if (this.reachedTop && dur >= 500) {
          this.validReps += 1;
          repEvent = {
            timestampMs,
            counted: true,
            repNumber: this.validReps,
            romSummary: `bridge lockout ${Math.round(this.peakHipDeg)}°`,
          };
          cueBanner = `COUNTED — REP ${this.validReps}`;
          subCue = 'Full glute lockout!';
          voiceCue = { key: `gb_${this.validReps}`, priority: 'rep', text: `${this.validReps}` };
        } else if (this.attemptStarted && !this.reachedTop && dur >= 300) {
          this.rejectedReps += 1;
          const fault: FormFault = {
            code: 'SHALLOW_BRIDGE',
            severity: 'major',
            shortBanner: 'NOT COUNTED — LIFT HIPS HIGHER',
            voiceCue: 'Not counted. Push your hips all the way up until torso and thighs form a straight line.',
            detail: `Best hip extension ${Math.round(this.peakHipDeg)}° (need >= 162°)`,
            joints: [c.shoulder, c.hip, c.knee],
          };
          repEvent = { timestampMs, counted: false, repNumber: this.validReps, fault, romSummary: fault.detail };
          activeFaults.push(fault);
          highlighted.push(...fault.joints);
          cueBanner = fault.shortBanner;
          subCue = fault.detail;
          voiceCue = { key: `gb_rej_${this.rejectedReps}`, priority: 'correction', text: fault.voiceCue };
        }

        if (repEvent) this.lastRepEvent = repEvent;
        this.phase = 'LOCKOUT';
        this.attemptStartMs = null;
        this.attemptStarted = false;
        this.reachedTop = false;
        this.peakHipDeg = 100;
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: 'HIP BRIDGE',
      primaryAngleDeg: hipDeg,
      angles: { hip: round1(hipDeg), knee: round1(kneeDeg) },
      metrics: { bodyTilt: round1(bodyHorizDeg), minVisibility: round2(best.minVis) },
      cueBanner,
      subCue,
      activeFaults,
      highlightedJoints: highlighted,
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: best.side,
    });
  }
}

export const GLUTE_BRIDGE_SPEC: CameraExerciseSpec = {
  id: 'glute_bridge',
  name: 'Glute Bridge / Hip Thrust',
  stageLabel: 'Glutes & Posterior Chain',
  cameraAngle: 'Pure side view on mat',
  cameraHeight: 'Floor level',
  cameraDistance: '1.8 - 2.4 m',
  orientationHint: 'Lie sideways on the mat with knees bent so shoulder, hip, knee, and ankle are clear.',
  leadByExampleSteps: [
    'Lie on your back with knees bent (~90°) and feet flat on the floor.',
    'Drive through your heels to lift hips up until shoulders, hips, and knees form a straight line (>= 162°).',
    'Lower hips back to the mat with control to complete 1 rep.',
  ],
  countedRules: ['Lying flat on mat with knees bent', 'Full top hip lockout >= 162°', 'Controlled descent back to mat'],
  rejectedRules: ['Half-bridges stopping below 162°', 'Performing while standing instead of on mat'],
  unjudgedDisclosure: 'Squeeze glutes hard at the top without hyperextending your lower back.',
  recommendedFacing: 'user',
  demoCycleMs: 2600,
  demoViewBoxNote: 'Side view glute bridge guide',
  createAnalyzer: () => new GluteBridgeAnalyzer(),
  getSimulationPresets: () => [],
};

// ============================================================================
// 4. STRICT BURPEE ANALYZER (Stand -> Drop to Squat/Plank -> Jump/Stand Up)
// ============================================================================
class BurpeeAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId = 'burpee';
  private readonly smoother = new PoseSmoother(1.4, 0.05, 1.0);
  private readonly occlusion = new OcclusionGate(280);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private hitFloorDrop = false;
  private lastRepEvent: RepEvent | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.setupStableSinceMs = null;
    this.attemptStartMs = null;
    this.hitFloorDrop = false;
    this.lastRepEvent = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'BURPEE',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const best = pickBetterSide(
      rawLandmarks,
      [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
      [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    );
    const isVisible = best.minVis >= 0.42 && best.allInBounds;
    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'BURPEE',
        minVis: best.minVis,
        allInBounds: best.allInBounds,
        detectedSide: best.side,
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'BURPEE',
        primaryAngleDeg: 180,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'STEP BACK — SHOW FULL BODY',
        subCue: 'Keep standing & floor positions inside camera',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const s = pts[c.shoulder]!;
    const h = pts[c.hip]!;
    const k = pts[c.knee]!;
    const a = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const hipDeg = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.knee]!)
      : angleBetweenPoints(s, h, k);
    const kneeDeg = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(h, k, a);
    const trunkLean = hasWorld
      ? angleFromVertical3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!)
      : angleFromVertical(s, h);

    const standingTall = trunkLean <= 24 && hipDeg >= 148 && kneeDeg >= 148;
    const droppedToFloor = trunkLean >= 55 || (kneeDeg <= 102 && hipDeg <= 105);

    let cueBanner = 'DROP TO PLANK, JUMP UP';
    let subCue = `Torso ${Math.round(trunkLean)}° • Knee ${Math.round(kneeDeg)}°`;
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;

    if (this.phase === 'SETUP') {
      if (standingTall) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 300) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — BEGIN BURPEES';
          voiceCue = { key: 'ready_burpee', priority: 'setup', text: 'Ready. Begin burpees.' };
        } else {
          cueBanner = 'HOLD STILL — CALIBRATING';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'STAND TALL TO START';
      }
    } else if (this.phase === 'LOCKOUT') {
      if (trunkLean >= 30 || kneeDeg <= 130) {
        this.phase = 'ECCENTRIC';
        this.attemptStartMs = timestampMs;
        this.hitFloorDrop = droppedToFloor;
      }
    } else if (this.phase === 'ECCENTRIC' || this.phase === 'BOTTOM') {
      if (droppedToFloor) {
        this.hitFloorDrop = true;
        this.phase = 'BOTTOM';
        cueBanner = 'FLOOR HIT — JUMP BACK UP!';
      } else {
        cueBanner = 'DROP ALL THE WAY DOWN';
      }

      if (standingTall) {
        const dur = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
        if (this.hitFloorDrop && dur >= 700) {
          this.validReps += 1;
          repEvent = {
            timestampMs,
            counted: true,
            repNumber: this.validReps,
            romSummary: `full burpee (${Math.round(dur)}ms)`,
          };
          cueBanner = `COUNTED — REP ${this.validReps}`;
          subCue = 'Full burpee completed!';
          voiceCue = { key: `burp_${this.validReps}`, priority: 'rep', text: `${this.validReps}` };
        } else if (dur >= 400 && !this.hitFloorDrop) {
          this.rejectedReps += 1;
          const fault: FormFault = {
            code: 'NO_FLOOR_DROP',
            severity: 'major',
            shortBanner: 'NOT COUNTED — DROP TO FLOOR',
            voiceCue: 'Not counted. Drop all the way down into squat and plank before jumping up.',
            detail: 'Did not reach squat/plank floor position',
            joints: [c.shoulder, c.hip, c.knee],
          };
          repEvent = { timestampMs, counted: false, repNumber: this.validReps, fault, romSummary: fault.detail };
          cueBanner = fault.shortBanner;
          subCue = fault.detail;
          voiceCue = { key: `burp_rej_${this.rejectedReps}`, priority: 'correction', text: fault.voiceCue };
        }

        if (repEvent) this.lastRepEvent = repEvent;
        this.phase = 'LOCKOUT';
        this.attemptStartMs = null;
        this.hitFloorDrop = false;
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: 'TORSO',
      primaryAngleDeg: trunkLean,
      angles: { trunkLean: round1(trunkLean), knee: round1(kneeDeg), hip: round1(hipDeg) },
      metrics: { minVisibility: round2(best.minVis) },
      cueBanner,
      subCue,
      activeFaults: repEvent?.fault ? [repEvent.fault] : [],
      highlightedJoints: repEvent?.fault?.joints ?? [],
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: best.side,
    });
  }
}

export const BURPEE_SPEC: CameraExerciseSpec = {
  id: 'burpee',
  name: 'Burpee',
  stageLabel: 'Full-Body Conditioning',
  cameraAngle: 'Side view',
  cameraHeight: 'Waist height',
  cameraDistance: '2.4 - 3.0 m',
  orientationHint: 'Position sideways so both standing height and floor plank are fully inside the frame.',
  leadByExampleSteps: [
    'Start standing upright.',
    'Drop down into a deep squat, kick back into plank, and jump feet back under hips.',
    'Explode back up to full standing height to count 1 burpee.',
  ],
  countedRules: ['Full drop down into squat/plank', 'Return to full tall standing/jump'],
  rejectedRules: ['Half-bending without dropping down to the floor'],
  unjudgedDisclosure: 'AI verifies both the full floor drop and full standing return.',
  recommendedFacing: 'user',
  demoCycleMs: 3200,
  demoViewBoxNote: 'Side view burpee guide',
  createAnalyzer: () => new BurpeeAnalyzer(),
  getSimulationPresets: () => [],
};

// ============================================================================
// 5. STRICT CALF RAISE ANALYZER (Knees straight, vertical heel/body rise)
// ============================================================================
class CalfRaiseAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId = 'calf_raise';
  private readonly smoother = new PoseSmoother(1.2, 0.03, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private baseHipY = 0;
  private baseSamples = 0;
  private attemptStartMs: number | null = null;
  private reachedPeak = false;
  private kneeBentFault = false;
  private peakLiftRatio = 0;
  private lastRepEvent: RepEvent | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.setupStableSinceMs = null;
    this.baseHipY = 0;
    this.baseSamples = 0;
    this.attemptStartMs = null;
    this.reachedPeak = false;
    this.kneeBentFault = false;
    this.peakLiftRatio = 0;
    this.lastRepEvent = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'CALF LIFT',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const best = pickBetterSide(
      rawLandmarks,
      [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
      [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    );
    const isVisible = best.minVis >= 0.45 && best.allInBounds;
    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      this.baseSamples = 0;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'CALF LIFT',
        minVis: best.minVis,
        allInBounds: best.allInBounds,
        detectedSide: best.side,
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'CALF LIFT',
        primaryAngleDeg: 0,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'STEP IN FRAME',
        subCue: 'Show full standing body including ankles',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const s = pts[c.shoulder]!;
    const h = pts[c.hip]!;
    const k = pts[c.knee]!;
    const a = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const kneeDeg = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(h, k, a);
    const bodyH = Math.max(40, Math.abs(a.y - s.y));
    const standingStraight = kneeDeg >= 152;

    let cueBanner = 'RISE ONTO TOES';
    let subCue = 'Keep knees straight and pause at the top';
    const activeFaults: FormFault[] = [];
    const highlighted: number[] = [];
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;

    if (this.phase === 'SETUP') {
      if (standingStraight) {
        this.baseSamples += 1;
        this.baseHipY = this.baseSamples === 1 ? h.y : this.baseHipY * 0.8 + h.y * 0.2;
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 350) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — RISE ON TOES';
          voiceCue = { key: 'ready_calf', priority: 'setup', text: 'Ready. Begin calf raises.' };
        } else {
          cueBanner = 'STAND FLAT — CALIBRATING';
        }
      } else {
        this.setupStableSinceMs = null;
        this.baseSamples = 0;
        cueBanner = 'STRAIGHTEN KNEES TO START';
      }
    } else {
      const liftRatio = (this.baseHipY - h.y) / bodyH;
      if (!standingStraight) {
        this.kneeBentFault = true;
        highlighted.push(c.knee);
      }

      if (this.phase === 'LOCKOUT') {
        if (liftRatio >= 0.02) {
          this.phase = 'CONCENTRIC';
          this.attemptStartMs = timestampMs;
          this.reachedPeak = liftRatio >= 0.042;
          this.kneeBentFault = !standingStraight;
          this.peakLiftRatio = liftRatio;
        }
      } else {
        this.peakLiftRatio = Math.max(this.peakLiftRatio, liftRatio);
        if (liftRatio >= 0.042 && standingStraight) {
          this.reachedPeak = true;
          this.phase = 'BOTTOM';
          cueBanner = 'TOP HIT — LOWER SLOWLY';
        }
        if (liftRatio <= 0.014) {
          const dur = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          if (this.reachedPeak && !this.kneeBentFault && dur >= 450) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `calf lift ${Math.round(this.peakLiftRatio * 100)}%`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            voiceCue = { key: `calf_${this.validReps}`, priority: 'rep', text: `${this.validReps}` };
          } else if (this.kneeBentFault && dur >= 300) {
            this.rejectedReps += 1;
            const fault: FormFault = {
              code: 'KNEE_BEND',
              severity: 'major',
              shortBanner: 'NOT COUNTED — KEEP KNEES STRAIGHT',
              voiceCue: 'Not counted. Keep your knees straight instead of bouncing.',
              detail: `Knee angle ${Math.round(kneeDeg)}° (keep >= 152°)`,
              joints: [c.hip, c.knee, c.ankle],
            };
            repEvent = { timestampMs, counted: false, repNumber: this.validReps, fault, romSummary: fault.detail };
            activeFaults.push(fault);
            highlighted.push(...fault.joints);
            cueBanner = fault.shortBanner;
            subCue = fault.detail;
            voiceCue = { key: `calf_rej_${this.rejectedReps}`, priority: 'correction', text: fault.voiceCue };
          }
          if (repEvent) this.lastRepEvent = repEvent;
          this.phase = 'LOCKOUT';
          this.attemptStartMs = null;
          this.reachedPeak = false;
          this.kneeBentFault = false;
          this.peakLiftRatio = 0;
        }
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: 'KNEE',
      primaryAngleDeg: kneeDeg,
      angles: { knee: round1(kneeDeg) },
      metrics: { liftPct: round1(this.peakLiftRatio * 100), minVisibility: round2(best.minVis) },
      cueBanner,
      subCue,
      activeFaults,
      highlightedJoints: highlighted,
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: best.side,
    });
  }
}

export const CALF_RAISE_SPEC: CameraExerciseSpec = {
  id: 'calf_raise',
  name: 'Standing Calf Raise',
  stageLabel: 'Calves & Ankles',
  cameraAngle: 'Side view',
  cameraHeight: 'Waist height',
  cameraDistance: '2.0 - 2.6 m',
  orientationHint: 'Stand tall sideways with full body from shoulders to ankles visible.',
  leadByExampleSteps: [
    'Stand flat on heels with knees straight (>= 152°).',
    'Rise smoothly as high as possible onto the balls of your feet.',
    'Lower heels slowly back down to count 1 rep.',
  ],
  countedRules: ['Knees stay straight (>= 152°)', 'Full heel rise & controlled lower'],
  rejectedRules: ['Bouncing knees / squatting instead of lifting heels'],
  unjudgedDisclosure: 'Hold a wall lightly for balance if needed.',
  recommendedFacing: 'user',
  demoCycleMs: 2200,
  demoViewBoxNote: 'Side view calf raise guide',
  createAnalyzer: () => new CalfRaiseAnalyzer(),
  getSimulationPresets: () => [],
};

// ============================================================================
// 6. STRICT WALL SIT ANALYZER (90° knees + upright torso ONLY!)
// ============================================================================
class WallSitAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId = 'wall_sit';
  private readonly smoother = new PoseSmoother(1.2, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(240);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private holdAccumMs = 0;
  private lastTickMs: number | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.holdAccumMs = 0;
    this.lastTickMs = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      this.lastTickMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'WALL SIT',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const best = pickBetterSide(
      rawLandmarks,
      [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
      [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    );
    const isVisible = best.minVis >= 0.45 && best.allInBounds;
    if (this.occlusion.update(isVisible, timestampMs) || !isVisible) {
      this.lastTickMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'WALL SIT',
        minVis: best.minVis,
        allInBounds: best.allInBounds,
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const s = pts[c.shoulder]!;
    const h = pts[c.hip]!;
    const k = pts[c.knee]!;
    const a = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const kneeDeg = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(h, k, a);
    const trunkLean = hasWorld
      ? angleFromVertical3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!)
      : angleFromVertical(s, h);

    const dt = this.lastTickMs === null ? 0 : Math.min(250, Math.max(0, timestampMs - this.lastTickMs));
    this.lastTickMs = timestampMs;

    const validWallSit = kneeDeg >= 68 && kneeDeg <= 116 && trunkLean <= 24;
    const activeFaults: FormFault[] = [];
    const highlighted: number[] = [];
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'HOLD 90° — TIMER RUNNING';
    let subCue = `Knee ${Math.round(kneeDeg)}° • Back flat (${Math.round(trunkLean)}°)`;

    if (validWallSit) {
      this.phase = 'LOCKOUT';
      this.holdAccumMs += dt;
      const sec = Math.floor(this.holdAccumMs / 1000);
      if (sec > this.validReps) {
        this.validReps = sec;
        if (sec % 10 === 0) {
          voiceCue = { key: `ws_${sec}`, priority: 'rep', text: `${sec} seconds` };
        }
      }
    } else {
      this.phase = 'ECCENTRIC';
      const fault: FormFault = {
        code: 'WALL_SIT_DEPTH',
        severity: 'major',
        shortBanner: 'PAUSED — SIT AT 90 DEGREES',
        voiceCue: 'Lower your hips to ninety degrees with your back flat against the wall.',
        detail: `Knee ${Math.round(kneeDeg)}° (need 70–115°), Torso ${Math.round(trunkLean)}°`,
        joints: [c.shoulder, c.hip, c.knee],
      };
      activeFaults.push(fault);
      highlighted.push(...fault.joints);
      cueBanner = fault.shortBanner;
      subCue = fault.detail;
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: 'KNEE',
      primaryAngleDeg: kneeDeg,
      angles: { knee: round1(kneeDeg), trunkLean: round1(trunkLean) },
      metrics: { minVisibility: round2(best.minVis) },
      cueBanner,
      subCue,
      activeFaults,
      highlightedJoints: highlighted,
      lastRepEvent: null,
      voiceCue,
      detectedSide: best.side,
    });
  }
}

export const WALL_SIT_SPEC: CameraExerciseSpec = {
  id: 'wall_sit',
  name: '90-Degree Wall Sit',
  stageLabel: 'Isometric Quads',
  cameraAngle: 'Pure side view',
  cameraHeight: 'Knee / hip height',
  cameraDistance: '1.8 - 2.4 m',
  orientationHint: 'Place camera sideways showing your back on the wall, hips, knees at 90°, and ankles.',
  leadByExampleSteps: [
    'Slide your back flat against the wall until thighs are parallel to the floor (~90° knee bend).',
    'Keep torso upright (<= 24° lean) and hands off your knees.',
    'Timer ticks ONLY while holding true 90-degree depth.',
  ],
  countedRules: ['Knees bent between 70° and 115°', 'Back flat & upright (<= 24°)'],
  rejectedRules: ['Standing up above 115° pauses timer immediately'],
  unjudgedDisclosure: 'Timer pauses automatically if you rise out of the 90° wall sit.',
  recommendedFacing: 'user',
  demoCycleMs: 3000,
  demoViewBoxNote: 'Side view 90-degree wall sit guide',
  createAnalyzer: () => new WallSitAnalyzer(),
  getSimulationPresets: () => [],
};
