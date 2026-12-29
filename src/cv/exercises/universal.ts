import { LM, SIDE_CHAINS } from '../landmarks';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromVertical,
  angleFromVertical3D,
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
  RepEvent,
  RepPhase,
  SimulationPreset,
  VoiceCueRequest,
} from '../types';
import {
  createPausedFrame,
  firstMajorFault,
  makeFrame,
  OcclusionGate,
  recordFault,
  round1,
  round2,
} from './helpers';
import { buildOhpPose, buildPushupPose, buildRdlPose, buildSitupPose, repWave } from './syntheticPoses';

interface UniversalConfig {
  id: CameraExerciseId;
  angleLabel: string;
  metric: 'elbow' | 'shoulderLift' | 'hip';
  direction: 'flex_to_target' | 'extend_to_target' | 'lift_to_target';
  bilateralMode?: 'active_min' | 'both_avg';
  startDeg: number;
  targetDeg: number;
  minAttemptDelta: number;
  minRepMs: number;
  jointIdx: 'upper' | 'lower';
  readyText: string;
  targetHint: string;
  shallowCode: string;
  shallowBanner: string;
  shallowVoice: string;
  checkFormFault?: (ctx: {
    trunkLean: number;
    upperArmAngle: number;
    plankAngle: number;
    hipAngle: number;
    bodyHorizDeg: number;
    shoulder: number;
    elbow: number;
    hip: number;
    knee: number;
    ankle: number;
  }) => FormFault | null;
}

class UniversalExerciseAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId;
  private readonly smoother = new PoseSmoother(1.4, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(240);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedTarget = false;
  private extremeDeg = 180;
  private holdAccumMs = 0;
  private lastTickMs: number | null = null;
  private lockedSide: 'left' | 'right' | null = null;
  private switchSideSinceMs: number | null = null;
  private latchedFaults = new Map<string, FormFault>();
  private lastRepEvent: RepEvent | null = null;

  constructor(private readonly cfg: UniversalConfig) {
    this.id = cfg.id;
  }

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.validReps = 0;
    this.rejectedReps = 0;
    this.setupStableSinceMs = null;
    this.attemptStartMs = null;
    this.attemptStarted = false;
    this.reachedTarget = false;
    this.extremeDeg = this.cfg.direction === 'flex_to_target' ? 180 : 0;
    this.holdAccumMs = 0;
    this.lastTickMs = null;
    this.lockedSide = null;
    this.switchSideSinceMs = null;
    this.latchedFaults.clear();
    this.lastRepEvent = null;
  }

  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis {
    const label = this.cfg.angleLabel;
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      this.lastTickMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: label,
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const leftIdx =
      this.cfg.jointIdx === 'upper'
        ? [LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST, LM.LEFT_HIP]
        : [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE];
    const rightIdx =
      this.cfg.jointIdx === 'upper'
        ? [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.RIGHT_HIP]
        : [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE];

    const bestRaw = pickBetterSide(rawLandmarks, leftIdx, rightIdx);
    const minVisFor = (idxs: number[]) =>
      idxs.reduce((m, i) => Math.min(m, rawLandmarks[i]?.visibility ?? 0), 1);
    const inBoundsFor = (idxs: number[]) =>
      idxs.every((i) => {
        const lm = rawLandmarks[i];
        return Boolean(lm && lm.x >= 0.01 && lm.x <= 0.99 && lm.y >= 0.01 && lm.y <= 0.99);
      });
    const leftVis = minVisFor(leftIdx);
    const rightVis = minVisFor(rightIdx);
    const bothVisible =
      leftVis >= 0.5 && rightVis >= 0.5 && inBoundsFor(leftIdx) && inBoundsFor(rightIdx);

    // Side-lock hysteresis prevents phantom jumps from left<->right flicker mid-rep
    if (this.lockedSide === null) {
      this.lockedSide = bestRaw.side;
    } else if (bestRaw.side !== this.lockedSide) {
      const lockedVis = this.lockedSide === 'left' ? leftVis : rightVis;
      const otherVis = bestRaw.side === 'left' ? leftVis : rightVis;
      if (otherVis >= lockedVis + 0.16 || lockedVis < 0.42) {
        if (this.switchSideSinceMs === null) this.switchSideSinceMs = timestampMs;
        if (timestampMs - this.switchSideSinceMs >= 380) {
          this.lockedSide = bestRaw.side;
          this.switchSideSinceMs = null;
        }
      } else {
        this.switchSideSinceMs = null;
      }
    } else {
      this.switchSideSinceMs = null;
    }

    const activeSide = this.lockedSide;
    const activeIdx = activeSide === 'left' ? leftIdx : rightIdx;
    const activeMinVis = activeSide === 'left' ? leftVis : rightVis;
    const activeInBounds = inBoundsFor(activeIdx);
    const isVisible = activeMinVis >= 0.44 && activeInBounds;
    const best = { side: activeSide, minVis: activeMinVis, allInBounds: activeInBounds };

    if (this.occlusion.update(isVisible, timestampMs)) {
      this.attemptStarted = false;
      this.reachedTarget = false;
      this.attemptStartMs = null;
      this.lastTickMs = null;
      this.latchedFaults.clear();
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: label,
        minVis: best.minVis,
        allInBounds: best.allInBounds,
        detectedSide: best.side,
      });
    }

    if (!isVisible) {
      this.lastTickMs = null;
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: label,
        primaryAngleDeg: this.extremeDeg,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'STEP IN FRAME',
        subCue: 'Keep working side visible',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const shoulder = pts[c.shoulder]!;
    const hip = pts[c.hip]!;
    const knee = pts[c.knee]!;
    const ankle = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const calcElbow = (side: 'left' | 'right') => {
      const sc = SIDE_CHAINS[side];
      return hasWorld
        ? angleBetween3D(worldLandmarks![sc.shoulder]!, worldLandmarks![sc.elbow]!, worldLandmarks![sc.wrist]!)
        : angleBetweenPoints(pts[sc.shoulder]!, pts[sc.elbow]!, pts[sc.wrist]!);
    };
    const calcUpperArm = (side: 'left' | 'right') => {
      const sc = SIDE_CHAINS[side];
      return hasWorld
        ? angleBetween3D(worldLandmarks![sc.hip]!, worldLandmarks![sc.shoulder]!, worldLandmarks![sc.elbow]!)
        : angleBetweenPoints(pts[sc.hip]!, pts[sc.shoulder]!, pts[sc.elbow]!);
    };

    let elbowAngle = calcElbow(best.side);
    let upperArmAngle = calcUpperArm(best.side);
    if (bothVisible && this.cfg.bilateralMode === 'active_min') {
      // Allows BOTH simultaneous dumbbell curls AND alternating left/right curls in front view!
      elbowAngle = Math.min(calcElbow('left'), calcElbow('right'));
      upperArmAngle = Math.min(calcUpperArm('left'), calcUpperArm('right'));
    } else if (bothVisible && this.cfg.bilateralMode === 'both_avg') {
      // Requires BOTH arms lifting cleanly together in front-view lateral raises!
      elbowAngle = (calcElbow('left') + calcElbow('right')) * 0.5;
      upperArmAngle = (calcUpperArm('left') + calcUpperArm('right')) * 0.5;
    }

    const hipAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.knee]!)
      : angleBetweenPoints(shoulder, hip, knee);
    const plankAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(shoulder, hip, ankle);
    const trunkLean = hasWorld
      ? angleFromVertical3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!)
      : angleFromVertical(shoulder, hip);
    const bodyHorizDeg =
      (Math.atan2(Math.abs(shoulder.y - hip.y), Math.max(1e-4, Math.abs(shoulder.x - hip.x))) *
        180) /
      Math.PI;

    // Special handling for AI Posture-Checked Holds (plank, side plank, superman, cobra, mat stretches)
    if (this.cfg.id === 'core_hold') {
      const bodyHorizDeg =
        (Math.atan2(Math.abs(shoulder.y - ankle.y), Math.max(1e-4, Math.abs(shoulder.x - ankle.x))) *
          180) /
        Math.PI;
      const onFloorHorizontal = bodyHorizDeg <= 42;
      const aligned = onFloorHorizontal && plankAngle >= 148;
      const dt = this.lastTickMs === null ? 0 : Math.min(250, Math.max(0, timestampMs - this.lastTickMs));
      this.lastTickMs = timestampMs;

      let cueBanner = 'HOLD STEADY';
      let subCue = `Aligned ${Math.round(plankAngle)} deg — timer running`;
      const activeFaults: FormFault[] = [];
      const highlighted: number[] = [];
      let voiceCue: VoiceCueRequest | null = null;

      if (aligned) {
        this.phase = 'LOCKOUT';
        this.holdAccumMs += dt;
        const sec = Math.floor(this.holdAccumMs / 1000);
        if (sec > this.validReps) {
          this.validReps = sec;
          if (sec % 10 === 0) {
            voiceCue = { key: `hold_${sec}`, priority: 'rep', text: `${sec} seconds` };
          }
        }
      } else {
        this.phase = 'ECCENTRIC';
        const fault: FormFault = !onFloorHorizontal
          ? {
              code: 'GET_ON_FLOOR',
              severity: 'major',
              shortBanner: 'PAUSED — GET INTO PLANK ON MAT',
              voiceCue: 'Get down into horizontal plank position on the mat.',
              detail: `Body angle ${Math.round(bodyHorizDeg)}° — must be horizontal on mat`,
              joints: [c.shoulder, c.hip, c.ankle],
            }
          : {
              code: 'HOLD_ALIGNMENT',
              severity: 'major',
              shortBanner: 'PAUSED — STRAIGHTEN BODY',
              voiceCue: 'Straighten your body line and brace your core.',
              detail: `Body line ${Math.round(plankAngle)} deg (keep >= 148 deg)`,
              joints: [c.shoulder, c.hip, c.ankle],
            };
        activeFaults.push(fault);
        highlighted.push(c.shoulder, c.hip, c.ankle);
        cueBanner = fault.shortBanner;
        subCue = fault.detail;
      }

      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: label,
        primaryAngleDeg: plankAngle,
        angles: { bodyLine: round1(plankAngle), hip: round1(hipAngle) },
        metrics: { bodyHoriz: round1(bodyHorizDeg), minVisibility: round2(best.minVis) },
        cueBanner,
        subCue,
        activeFaults,
        highlightedJoints: highlighted,
        lastRepEvent: this.lastRepEvent,
        voiceCue,
        detectedSide: best.side,
      });
    }

    const primaryDeg =
      this.cfg.metric === 'elbow'
        ? elbowAngle
        : this.cfg.metric === 'shoulderLift'
          ? upperArmAngle
          : hipAngle;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'READY';
    let subCue = this.cfg.targetHint;

    const isFlexMode = this.cfg.direction === 'flex_to_target';
    const atStartNow = isFlexMode ? primaryDeg >= this.cfg.startDeg : primaryDeg <= this.cfg.startDeg;
    const atTargetNow = isFlexMode ? primaryDeg <= this.cfg.targetDeg : primaryDeg >= this.cfg.targetDeg;

    if (this.phase === 'SETUP') {
      if (atStartNow) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 320) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — BEGIN';
          subCue = this.cfg.targetHint;
          voiceCue = { key: 'ready', priority: 'setup', text: this.cfg.readyText };
        } else {
          cueBanner = 'HOLD — CALIBRATING';
          subCue = `${label} ${Math.round(primaryDeg)} deg`;
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'MOVE TO START POSITION';
        subCue = `${label} ${Math.round(primaryDeg)} deg`;
      }
    } else {
      if (this.attemptStarted && this.cfg.checkFormFault) {
        const fault = this.cfg.checkFormFault({
          trunkLean,
          upperArmAngle,
          plankAngle,
          hipAngle,
          bodyHorizDeg,
          shoulder: c.shoulder,
          elbow: c.elbow,
          hip: c.hip,
          knee: c.knee,
          ankle: c.ankle,
        });
        if (fault) {
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }
      }

      if (this.phase === 'LOCKOUT') {
        cueBanner = 'READY — START REP';
        subCue = this.cfg.targetHint;
        const leftStart = isFlexMode
          ? primaryDeg < this.cfg.startDeg - 8
          : primaryDeg > this.cfg.startDeg + 8;
        if (leftStart) {
          this.phase = 'ECCENTRIC';
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedTarget = false;
          this.extremeDeg = primaryDeg;
          this.latchedFaults.clear();
        }
      } else if (this.phase === 'ECCENTRIC') {
        this.extremeDeg = isFlexMode
          ? Math.min(this.extremeDeg, primaryDeg)
          : Math.max(this.extremeDeg, primaryDeg);
        const movedEnough = isFlexMode
          ? this.cfg.startDeg - primaryDeg >= this.cfg.minAttemptDelta
          : primaryDeg - this.cfg.startDeg >= this.cfg.minAttemptDelta;
        if (movedEnough) this.attemptStarted = true;

        if (atTargetNow) {
          this.reachedTarget = true;
          this.phase = 'BOTTOM';
          cueBanner = 'TARGET HIT — RETURN';
          subCue = `${label} ${Math.round(primaryDeg)} deg`;
        } else if (
          this.attemptStarted &&
          (isFlexMode ? primaryDeg > this.extremeDeg + 12 : primaryDeg < this.extremeDeg - 12)
        ) {
          this.phase = 'CONCENTRIC';
          cueBanner = this.cfg.shallowBanner;
          subCue = `Best ${Math.round(this.extremeDeg)} deg (target ${this.cfg.targetDeg} deg)`;
        } else if (atStartNow) {
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.latchedFaults.clear();
        } else {
          cueBanner = 'CONTROL MOTION';
          subCue = `${label} ${Math.round(primaryDeg)} deg`;
        }
      } else if (this.phase === 'BOTTOM') {
        this.extremeDeg = isFlexMode
          ? Math.min(this.extremeDeg, primaryDeg)
          : Math.max(this.extremeDeg, primaryDeg);
        cueBanner = 'RETURN WITH CONTROL';
        subCue = `Back to ${this.cfg.startDeg} deg`;
        const leaving = isFlexMode
          ? primaryDeg > this.extremeDeg + 12
          : primaryDeg < this.extremeDeg - 12;
        if (leaving) this.phase = 'CONCENTRIC';
      } else if (this.phase === 'CONCENTRIC') {
        cueBanner = this.reachedTarget ? 'FINISH REP' : this.cfg.shallowBanner;
        subCue = this.reachedTarget ? 'Return to start cleanly' : this.cfg.targetHint;

        if (atStartNow) {
          const durationMs = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          const majorFault = firstMajorFault(this.latchedFaults);

          if (this.attemptStarted && !this.reachedTarget) {
            this.rejectedReps += 1;
            const fault: FormFault = {
              code: this.cfg.shallowCode,
              severity: 'major',
              shortBanner: this.cfg.shallowBanner,
              voiceCue: this.cfg.shallowVoice,
              detail: `Best ${Math.round(this.extremeDeg)} deg (need ${isFlexMode ? '<=' : '>='} ${this.cfg.targetDeg} deg)`,
              joints:
                this.cfg.jointIdx === 'upper'
                  ? [c.shoulder, c.elbow, c.wrist]
                  : [c.shoulder, c.hip, c.knee],
            };
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault,
              romSummary: `${label.toLowerCase()} ${Math.round(this.extremeDeg)} deg`,
            };
            cueBanner = fault.shortBanner;
            subCue = fault.detail;
            fault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_shallow_${this.rejectedReps}`,
              priority: 'correction',
              text: fault.voiceCue,
            };
          } else if (majorFault) {
            this.rejectedReps += 1;
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault: majorFault,
              romSummary: `${label.toLowerCase()} ${Math.round(this.extremeDeg)} deg`,
            };
            cueBanner = majorFault.shortBanner;
            subCue = majorFault.detail;
            majorFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_${majorFault.code}_${this.rejectedReps}`,
              priority: 'correction',
              text: majorFault.voiceCue,
            };
          } else if (this.reachedTarget && durationMs >= this.cfg.minRepMs) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `clean ${Math.round(this.extremeDeg)} deg`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            subCue = 'Good form & full range';
            voiceCue = {
              key: `rep_${this.validReps}`,
              priority: 'rep',
              text: `${this.validReps}`,
            };
          }

          if (repEvent) this.lastRepEvent = repEvent;
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.reachedTarget = false;
          this.attemptStartMs = null;
          this.latchedFaults.clear();
          this.extremeDeg = isFlexMode ? 180 : 0;
        }
      }

      if (liveFaults.length > 0 && !repEvent) {
        cueBanner = liveFaults[0]!.shortBanner;
        subCue = liveFaults[0]!.detail;
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: label,
      primaryAngleDeg: primaryDeg,
      angles: {
        primary: round1(primaryDeg),
        trunkLean: round1(trunkLean),
        elbow: round1(elbowAngle),
      },
      metrics: { minVisibility: round2(best.minVis) },
      cueBanner,
      subCue,
      activeFaults: liveFaults,
      highlightedJoints: Array.from(highlighted),
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: best.side,
    });
  }
}

function makeSimpleSpec(
  cfg: UniversalConfig,
  meta: {
    name: string;
    stageLabel: string;
    cameraAngle: string;
    cameraHeight: string;
    cameraDistance: string;
    orientationHint: string;
    leadByExampleSteps: string[];
    countedRules: string[];
    rejectedRules: string[];
    unjudgedDisclosure: string;
    demoNote: string;
    presets: () => SimulationPreset[];
  },
): CameraExerciseSpec {
  return {
    id: cfg.id,
    name: meta.name,
    stageLabel: meta.stageLabel,
    cameraAngle: meta.cameraAngle,
    cameraHeight: meta.cameraHeight,
    cameraDistance: meta.cameraDistance,
    orientationHint: meta.orientationHint,
    leadByExampleSteps: meta.leadByExampleSteps,
    countedRules: meta.countedRules,
    rejectedRules: meta.rejectedRules,
    unjudgedDisclosure: meta.unjudgedDisclosure,
    recommendedFacing: 'user',
    demoCycleMs: 3000,
    demoViewBoxNote: meta.demoNote,
    createAnalyzer: () => new UniversalExerciseAnalyzer(cfg),
    getSimulationPresets: meta.presets,
  };
}

export const FLOOR_PRESS_SPEC = makeSimpleSpec(
  {
    id: 'floor_press',
    angleLabel: 'ELBOW',
    metric: 'elbow',
    direction: 'flex_to_target',
    startDeg: 140,
    targetDeg: 98,
    minAttemptDelta: 18,
    minRepMs: 500,
    jointIdx: 'upper',
    readyText: 'Ready. Begin floor press.',
    targetHint: 'Lower elbows to floor (<= 98 deg), press straight up',
    shallowCode: 'SHALLOW_PRESS',
    shallowBanner: 'NOT COUNTED — LOWER DEEPER',
    shallowVoice: 'Not counted. Lower your elbows until triceps touch the floor.',
    checkFormFault: ({ bodyHorizDeg, shoulder, hip }) => {
      if (bodyHorizDeg > 42) {
        return {
          code: 'NOT_LYING_FLAT',
          severity: 'major',
          shortBanner: 'NOT COUNTED — LIE FLAT ON MAT',
          voiceCue: 'Not counted. Lie flat on your back on the mat.',
          detail: `Torso tilt ${Math.round(bodyHorizDeg)} deg — lie flat`,
          joints: [shoulder, hip],
        };
      }
      return null;
    },
  },
  {
    name: 'Dumbbell Floor Press',
    stageLabel: 'Chest / Press',
    cameraAngle: 'Side view at floor height',
    cameraHeight: 'Floor / mat level',
    cameraDistance: '1.8 - 2.2 m',
    orientationHint: 'Lie flat sideways to the phone with arm, shoulder, and hip visible.',
    leadByExampleSteps: [
      'Lie flat with dumbbells pressed above your chest (elbows >= 140 deg).',
      'Lower slowly until triceps touch the floor (<= 98 deg).',
      'Press smoothly back to full lockout to count 1 rep.',
    ],
    countedRules: ['Lying flat on mat', 'Elbows lower to <= 98 deg', 'Full press lockout >= 140 deg'],
    rejectedRules: ['Half reps that stop above 98 deg', 'Not lying flat on the mat'],
    unjudgedDisclosure: 'Keep elbows angled ~45 deg from ribs to protect shoulders.',
    demoNote: 'Side view floor press guide',
    presets: () => [
      { id: 'good', label: 'Sim Good Rep', description: 'Full depth press.', durationMs: 2600, frameAt: (t) => buildPushupPose({ progress: repWave(t), depth: 1 }) },
    ],
  },
);

export const ROW_SPEC = makeSimpleSpec(
  {
    id: 'row',
    angleLabel: 'ELBOW',
    metric: 'elbow',
    direction: 'flex_to_target',
    bilateralMode: 'active_min',
    startDeg: 134,
    targetDeg: 95,
    minAttemptDelta: 18,
    minRepMs: 450,
    jointIdx: 'upper',
    readyText: 'Ready. Begin rows.',
    targetHint: 'Hinge forward, pull elbow past 95 deg toward hip',
    shallowCode: 'SHORT_PULL',
    shallowBanner: 'NOT COUNTED — PULL HIGHER',
    shallowVoice: 'Not counted. Pull the dumbbell all the way toward your hip.',
    checkFormFault: ({ trunkLean, shoulder, hip }) => {
      if (trunkLean < 16) {
        return {
          code: 'TORSO_STAND',
          severity: 'major',
          shortBanner: 'NOT COUNTED — HINGE FORWARD',
          voiceCue: 'Not counted. Keep your torso hinged forward instead of standing up.',
          detail: `Torso lean ${Math.round(trunkLean)} deg (need >= 16 deg)`,
          joints: [shoulder, hip],
        };
      }
      return null;
    },
  },
  {
    name: 'Dumbbell Row',
    stageLabel: 'Back / Pull',
    cameraAngle: 'Side or 45° angle',
    cameraHeight: 'Waist height',
    cameraDistance: '1.8 - 2.4 m',
    orientationHint: 'Stand sideways or 45° so torso hinge, shoulder, elbow, and wrist are clear.',
    leadByExampleSteps: [
      'Hinge forward 30-55 deg with a flat spine and arm extended down (>= 134 deg).',
      'Pull elbow back toward your hip pocket until elbow bends <= 95 deg.',
      'Lower slowly to full arm extension before next rep.',
    ],
    countedRules: ['Torso stays hinged >= 16 deg', 'Full elbow pull <= 95 deg', 'Full stretch >= 134 deg'],
    rejectedRules: ['Standing up / swinging torso', 'Short half-pulls'],
    unjudgedDisclosure: 'Works for single-arm and two-arm dumbbell rows.',
    demoNote: 'Side view hinged row guide',
    presets: () => [
      { id: 'good', label: 'Sim Good Rep', description: 'Clean hinged row.', durationMs: 2600, frameAt: (t) => buildRdlPose({ progress: repWave(t), depth: 0.9, kneeBendDeg: 20 }) },
    ],
  },
);

export const CURL_SPEC = makeSimpleSpec(
  {
    id: 'curl',
    angleLabel: 'ELBOW',
    metric: 'elbow',
    direction: 'flex_to_target',
    bilateralMode: 'active_min',
    startDeg: 136,
    targetDeg: 72,
    minAttemptDelta: 20,
    minRepMs: 450,
    jointIdx: 'upper',
    readyText: 'Ready. Begin curls.',
    targetHint: 'Pin elbows, curl <= 72 deg, lower fully',
    shallowCode: 'PARTIAL_CURL',
    shallowBanner: 'NOT COUNTED — CURL HIGHER',
    shallowVoice: 'Not counted. Curl all the way up to full contraction.',
    checkFormFault: ({ upperArmAngle, trunkLean, shoulder, elbow, hip }) => {
      if (upperArmAngle > 48) {
        return {
          code: 'ELBOW_SWING',
          severity: 'major',
          shortBanner: 'NOT COUNTED — PIN ELBOWS',
          voiceCue: 'Not counted. Stop swinging your elbows forward.',
          detail: `Upper arm drift ${Math.round(upperArmAngle)} deg (max 48 deg)`,
          joints: [shoulder, elbow],
        };
      }
      if (trunkLean > 24) {
        return {
          code: 'TORSO_SWING',
          severity: 'major',
          shortBanner: 'NOT COUNTED — STAND TALL',
          voiceCue: 'Not counted. Do not lean back to swing the weight.',
          detail: `Torso lean ${Math.round(trunkLean)} deg (max 24 deg)`,
          joints: [shoulder, hip],
        };
      }
      return null;
    },
  },
  {
    name: 'Dumbbell Curl',
    stageLabel: 'Arms / Biceps',
    cameraAngle: 'Front, 45°, or side view',
    cameraHeight: 'Chest / waist height',
    cameraDistance: '1.8 - 2.4 m',
    orientationHint: 'Stand facing camera or at 45° with shoulders, elbows, wrists, and hips visible.',
    leadByExampleSteps: [
      'Stand tall with dumbbells hanging straight down (>= 136 deg) and elbows pinned.',
      'Curl smoothly up until elbow angle hits <= 72 deg without swinging.',
      'Lower with control back to full extension to count the rep.',
    ],
    countedRules: ['Peak curl <= 72 deg', 'Elbows stay pinned (<= 48 deg drift)', 'Tall posture (<= 24 deg lean)'],
    rejectedRules: ['Swinging elbows wildly forward', 'Leaning back with momentum', 'Half reps'],
    unjudgedDisclosure: 'Tracks both simultaneous and alternating dumbbell curls accurately in 3D.',
    demoNote: 'Strict dumbbell curl guide',
    presets: () => [
      { id: 'good', label: 'Sim Good Rep', description: 'Strict bicep curl.', durationMs: 2500, frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 0.7 }) },
    ],
  },
);

export const TRICEP_EXT_SPEC = makeSimpleSpec(
  {
    id: 'tricep_ext',
    angleLabel: 'ELBOW',
    metric: 'elbow',
    direction: 'flex_to_target',
    bilateralMode: 'active_min',
    startDeg: 142,
    targetDeg: 90,
    minAttemptDelta: 20,
    minRepMs: 450,
    jointIdx: 'upper',
    readyText: 'Ready. Begin tricep extensions.',
    targetHint: 'Bend elbows <= 90 deg, press to full lockout',
    shallowCode: 'SHORT_RANGE',
    shallowBanner: 'NOT COUNTED — FULL BEND',
    shallowVoice: 'Not counted. Bend your elbows further before locking out.',
    checkFormFault: ({ trunkLean, shoulder, hip }) => {
      if (trunkLean > 28) {
        return {
          code: 'TORSO_SWAY',
          severity: 'major',
          shortBanner: 'NOT COUNTED — STOP SWAYING',
          voiceCue: 'Not counted. Keep your torso steady.',
          detail: `Torso lean ${Math.round(trunkLean)} deg`,
          joints: [shoulder, hip],
        };
      }
      return null;
    },
  },
  {
    name: 'Tricep Extension / Dip',
    stageLabel: 'Arms / Triceps',
    cameraAngle: 'Side or 45° view',
    cameraHeight: 'Chest height',
    cameraDistance: '1.8 - 2.2 m',
    orientationHint: 'Keep your working arm and torso fully visible.',
    leadByExampleSteps: [
      'Start at straight elbow lockout (>= 142 deg).',
      'Bend elbows with control until <= 90 deg.',
      'Extend fully back to lockout to count the rep.',
    ],
    countedRules: ['Full bend <= 90 deg', 'Full elbow lockout >= 142 deg', 'Steady torso'],
    rejectedRules: ['Incomplete extension', 'Excessive torso lean/sway'],
    unjudgedDisclosure: 'Keep upper arms close to head/ribs.',
    demoNote: 'Side view tricep guide',
    presets: () => [
      { id: 'good', label: 'Sim Good Rep', description: 'Clean extension.', durationMs: 2500, frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 1 }) },
    ],
  },
);

export const LATERAL_RAISE_SPEC = makeSimpleSpec(
  {
    id: 'lateral_raise',
    angleLabel: 'ARM LIFT',
    metric: 'shoulderLift',
    direction: 'lift_to_target',
    bilateralMode: 'both_avg',
    startDeg: 36,
    targetDeg: 72,
    minAttemptDelta: 18,
    minRepMs: 450,
    jointIdx: 'upper',
    readyText: 'Ready. Begin raises.',
    targetHint: 'Lift BOTH arms to shoulder height (72–120 deg)',
    shallowCode: 'LOW_RAISE',
    shallowBanner: 'NOT COUNTED — LIFT HIGHER',
    shallowVoice: 'Not counted. Raise arms up to shoulder height.',
    checkFormFault: ({ trunkLean, upperArmAngle, shoulder, elbow, hip }) => {
      if (upperArmAngle > 135) {
        return {
          code: 'TOO_HIGH_SWING',
          severity: 'major',
          shortBanner: 'NOT COUNTED — STOP AT SHOULDER LEVEL',
          voiceCue: 'Not counted. Stop at shoulder height without swinging overhead.',
          detail: `Arm raised too high (${Math.round(upperArmAngle)} deg)`,
          joints: [shoulder, elbow],
        };
      }
      if (trunkLean > 22) {
        return {
          code: 'BODY_SWING',
          severity: 'major',
          shortBanner: 'NOT COUNTED — NO SWINGING',
          voiceCue: 'Not counted. Stand still and lift with your shoulders.',
          detail: `Torso lean ${Math.round(trunkLean)} deg`,
          joints: [shoulder, hip],
        };
      }
      return null;
    },
  },
  {
    name: 'Lateral / Front Raise',
    stageLabel: 'Shoulders',
    cameraAngle: 'Front view',
    cameraHeight: 'Chest height',
    cameraDistance: '2.0 - 2.6 m',
    orientationHint: 'Face the camera directly with BOTH arms and hips clearly visible.',
    leadByExampleSteps: [
      'Start tall with dumbbells resting at your sides (<= 36 deg).',
      'Raise BOTH arms smoothly to shoulder height (72–120 deg) without shrugging.',
      'Lower slowly for 2 seconds to count the rep.',
    ],
    countedRules: ['Both arms reach shoulder height (>= 72 deg)', 'Stop at shoulder level (<= 135 deg)', 'No torso swing (<= 22 deg)'],
    rejectedRules: ['Partial low lifts', 'Flinging dumbbells overhead with momentum', 'Swinging hips or torso'],
    unjudgedDisclosure: 'Tracks both arms simultaneously from front view.',
    demoNote: 'Front view shoulder raise guide',
    presets: () => [
      { id: 'good', label: 'Sim Good Rep', description: 'Clean raise.', durationMs: 2500, frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 0.9 }) },
    ],
  },
);

export const LEG_RAISE_SPEC = makeSimpleSpec(
  {
    id: 'leg_raise',
    angleLabel: 'HIP',
    metric: 'hip',
    direction: 'flex_to_target',
    startDeg: 145,
    targetDeg: 100,
    minAttemptDelta: 18,
    minRepMs: 550,
    jointIdx: 'lower',
    readyText: 'Ready. Begin leg movement.',
    targetHint: 'Drive legs past 100 deg hip angle, lower cleanly',
    shallowCode: 'SHORT_LIFT',
    shallowBanner: 'NOT COUNTED — LIFT HIGHER',
    shallowVoice: 'Not counted. Bring your legs higher for a full rep.',
  },
  {
    name: 'Leg Raise / Climber / Bridge',
    stageLabel: 'Core & Legs',
    cameraAngle: 'Pure side view',
    cameraHeight: 'Floor level',
    cameraDistance: '1.8 - 2.2 m',
    orientationHint: 'Place phone sideways at floor height showing shoulder, hip, and knee.',
    leadByExampleSteps: [
      'Start extended cleanly (hip angle >= 145 deg).',
      'Lift legs or drive knees until hip angle reaches <= 100 deg.',
      'Return smoothly without bouncing to count the rep.',
    ],
    countedRules: ['Full hip drive <= 100 deg', 'Controlled return >= 145 deg'],
    rejectedRules: ['Tiny partial swings'],
    unjudgedDisclosure: 'Keep lower back pressed against the mat on floor leg raises.',
    demoNote: 'Side view leg/core guide',
    presets: () => [
      { id: 'good', label: 'Sim Good Rep', description: 'Full range rep.', durationMs: 2400, frameAt: (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 75 }) },
    ],
  },
);

export const CORE_HOLD_SPEC = makeSimpleSpec(
  {
    id: 'core_hold',
    angleLabel: 'LINE',
    metric: 'hip',
    direction: 'flex_to_target',
    startDeg: 180,
    targetDeg: 150,
    minAttemptDelta: 0,
    minRepMs: 0,
    jointIdx: 'lower',
    readyText: 'Ready. Hold straight posture.',
    targetHint: 'Hold straight alignment — timer counts clean seconds only',
    shallowCode: 'HOLD_BREAK',
    shallowBanner: 'PAUSED — FIX POSTURE',
    shallowVoice: 'Straighten your body line to continue counting.',
  },
  {
    name: 'AI Posture-Checked Hold',
    stageLabel: 'Hold / Stability',
    cameraAngle: 'Side view',
    cameraHeight: 'Floor / waist height',
    cameraDistance: '1.8 - 2.4 m',
    orientationHint: 'Keep your whole body visible so the timer only counts clean hold seconds.',
    leadByExampleSteps: [
      'Hold a rigid straight line from head through hips to ankles (or 90 deg wall sit).',
      'The AI Coach counts seconds ONLY while your posture stays aligned.',
      'If hips sag or you leave the frame, the timer pauses automatically.',
    ],
    countedRules: ['Body alignment stays straight', 'Joints remain inside frame'],
    rejectedRules: ['Hip sag / broken alignment pauses timer'],
    unjudgedDisclosure: 'Breathe steadily throughout every hold.',
    demoNote: 'Side view posture hold guide',
    presets: () => [
      { id: 'good', label: 'Sim Hold', description: 'Clean rigid hold.', durationMs: 3000, frameAt: () => buildPushupPose({ progress: 0, depth: 1 }) },
    ],
  },
);

/**
 * Automatically maps ANY exercise in ANY training plan or Body Focus program
 * to its exact biomechanically-strict real-time AI Camera Coach analyzer.
 * Dedicated movement names ALWAYS take precedence over legacy generic cameraId tags.
 */
export function resolveCameraExerciseId(step: {
  id: string;
  name: string;
  mode: 'reps' | 'time';
  cameraId?: CameraExerciseId;
}): CameraExerciseId {
  const n = `${step.id} ${step.name}`.toLowerCase();

  // 1. Dedicated strict full-body / specialized analyzers (override legacy generic tags!)
  if (n.includes('jumping jack') || n.includes('step jack') || n.includes('star jump')) return 'jumping_jacks';
  if (n.includes('burpee') || n.includes('squat thrust')) return 'burpee';
  if (n.includes('glute bridge') || n.includes('hip thrust')) return 'glute_bridge';
  if (n.includes('wall sit')) return 'wall_sit';
  if (n.includes('calf raise') || n.includes('calf')) return 'calf_raise';
  if (
    n.includes('high knee') ||
    n.includes('mountain climber') ||
    n.includes('butt kick') ||
    n.includes('heel kick') ||
    n.includes('march') ||
    n.includes('skater') ||
    n.includes('knee-to-elbow') ||
    n.includes('knee to elbow')
  ) {
    return 'high_knees';
  }

  if (step.cameraId) return step.cameraId;

  // 2. Strength & core families
  if (n.includes('goblet') || n.includes('sumo') || n.includes('clean & press')) return 'goblet_squat';
  if (n.includes('lunge') || n.includes('bulgarian') || n.includes('split squat')) return 'reverse_lunge';
  if (n.includes('squat')) return 'squat';
  if (n.includes('rdl') || n.includes('deadlift') || n.includes('good morning')) return 'rdl';
  if (n.includes('floor press') || n.includes('squeeze press') || n.includes('floor fly') || n.includes('skullcrusher')) return 'floor_press';
  if (n.includes('push-up') || n.includes('pushup') || n.includes('push up')) return 'pushup';
  if (n.includes('overhead press') || n.includes('arnold') || n.includes('curl to press')) return 'overhead_press';
  if (n.includes('row') || n.includes('reverse fly') || n.includes('renegade') || n.includes('shrug')) return 'row';
  if (n.includes('kickback') || n.includes('tricep') || n.includes('dip')) return 'tricep_ext';
  if (n.includes('curl') || n.includes('zottman') || n.includes('finger roll')) return 'curl';
  if (n.includes('lateral raise') || n.includes('front raise') || n.includes('arm circle') || n.includes('swing') || n.includes('punches')) return 'lateral_raise';
  if (n.includes('leg raise') || n.includes('flutter') || n.includes('scissor')) return 'leg_raise';
  if (n.includes('plank') || n.includes('hold') || n.includes('superman') || n.includes('stretch') || n.includes('cobra') || n.includes('child') || n.includes('cat-cow') || n.includes('farmer') || n.includes('pinch') || n.includes('fist')) return 'core_hold';
  if (n.includes('sit-up') || n.includes('situp') || n.includes('crunch') || n.includes('twist') || n.includes('v-up') || n.includes('heel touch')) return 'situp';

  return step.mode === 'time' ? 'core_hold' : 'squat';
}
