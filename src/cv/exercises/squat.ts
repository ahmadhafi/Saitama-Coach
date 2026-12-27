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
import { buildSquatPose, repWave } from './syntheticPoses';

interface SquatOptions {
  isGoblet?: boolean;
}

export class SquatAnalyzer implements ExerciseAnalyzer {
  readonly id: CameraExerciseId;
  private readonly isGoblet: boolean;
  private readonly maxTrunkLean: number;
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedBottom = false;
  private minKneeAngleInRep = 180;
  private maxTrunkLeanInRep = 0;
  private baselineHeelY: number | null = null;
  private legLengthPx: number | null = null;
  private latchedFaults = new Map<string, FormFault>();
  private lastRepEvent: RepEvent | null = null;

  constructor(options: SquatOptions = {}) {
    this.isGoblet = options.isGoblet ?? false;
    this.id = this.isGoblet ? 'goblet_squat' : 'squat';
    this.maxTrunkLean = this.isGoblet ? 36 : 45;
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
    this.reachedBottom = false;
    this.minKneeAngleInRep = 180;
    this.maxTrunkLeanInRep = 0;
    this.baselineHeelY = null;
    this.legLengthPx = null;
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
    const label = 'KNEE';
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: label,
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    // Heel is excluded from occlusion gate so dark shoes near the floor don't trigger false pauses
    const leftIdx = this.isGoblet
      ? [LM.LEFT_SHOULDER, LM.LEFT_WRIST, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE]
      : [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE];
    const rightIdx = this.isGoblet
      ? [LM.RIGHT_SHOULDER, LM.RIGHT_WRIST, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE]
      : [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE];

    const best = pickBetterSide(rawLandmarks, leftIdx, rightIdx);
    const isVisible = best.minVis >= 0.45 && best.allInBounds;

    if (this.occlusion.update(isVisible, timestampMs)) {
      // Discard corrupted partial rep but keep valid/rejected rep totals
      this.attemptStarted = false;
      this.reachedBottom = false;
      this.attemptStartMs = null;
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
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: label,
        primaryAngleDeg: this.minKneeAngleInRep,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'HOLD POSITION',
        subCue: 'Checking landmark visibility',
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
    const heel = pts[c.heel]!;
    const wrist = pts[c.wrist]!;

    // Use true 3D metric worldLandmarks (via Rust WASM) when available to eliminate perspective distortion
    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const kneeAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(hip, knee, ankle);
    const hipAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.knee]!)
      : angleBetweenPoints(shoulder, hip, knee);
    const trunkLean = hasWorld
      ? angleFromVertical3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!)
      : angleFromVertical(shoulder, hip);

    const femurLen = Math.max(distance2D(hip, knee), 1);
    const tibiaLen = Math.max(distance2D(knee, ankle), 1);
    const torsoLen = Math.max(distance2D(shoulder, hip), 1);
    const currentLegLen = femurLen + tibiaLen;

    // Detect 30-45 deg oblique view to optionally evaluate bilateral knee valgus
    const lHip = pts[LM.LEFT_HIP]!;
    const rHip = pts[LM.RIGHT_HIP]!;
    const lKnee = pts[LM.LEFT_KNEE]!;
    const rKnee = pts[LM.RIGHT_KNEE]!;
    const lAnkle = pts[LM.LEFT_ANKLE]!;
    const rAnkle = pts[LM.RIGHT_ANKLE]!;
    const bothLegsVis =
      lKnee.visibility >= 0.65 &&
      rKnee.visibility >= 0.65 &&
      lAnkle.visibility >= 0.65 &&
      rAnkle.visibility >= 0.65;
    const hipSpan = Math.abs(lHip.x - rHip.x);
    const isObliqueOrFront = bothLegsVis && hipSpan / torsoLen >= 0.28;
    const ankleSpan = Math.abs(lAnkle.x - rAnkle.x);
    const kneeSpan = Math.abs(lKnee.x - rKnee.x);

    const hipDepthMargin = hip.y - (knee.y - 0.02 * femurLen);
    const depthReachedNow = kneeAngle <= 100 || hipDepthMargin >= 0;

    const heelReliable = heel.visibility >= 0.55;
    const heelLiftNorm =
      heelReliable && this.baselineHeelY !== null && this.legLengthPx
        ? (this.baselineHeelY - heel.y) / this.legLengthPx
        : 0;
    const bellDistNorm = distance2D(wrist, shoulder) / torsoLen;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let voiceCue: VoiceCueRequest | null = null;
    let repEvent: RepEvent | null = null;
    let cueBanner = 'READY';
    let subCue = this.isGoblet
      ? 'Keep dumbbell locked at chest'
      : 'Stand tall, then squat to knee level';

    const standingNow = kneeAngle >= 155 && hipAngle >= 150 && trunkLean <= 28;

    if (this.phase === 'SETUP' || this.phase === 'PAUSED_OCCLUDED') {
      if (standingNow) {
        if (this.setupStableSinceMs === null) {
          this.setupStableSinceMs = timestampMs;
        }
        // Calibrate heel baseline & leg length while standing still
        if (heelReliable) {
          this.baselineHeelY =
            this.baselineHeelY === null ? heel.y : this.baselineHeelY * 0.7 + heel.y * 0.3;
        }
        this.legLengthPx =
          this.legLengthPx === null
            ? currentLegLen
            : this.legLengthPx * 0.7 + currentLegLen * 0.3;

        if (timestampMs - this.setupStableSinceMs >= 350) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — BEGIN SQUAT';
          subCue = this.isGoblet ? 'Elbows in, chest upright' : 'Full depth required to count';
          voiceCue = {
            key: 'ready',
            priority: 'setup',
            text: this.isGoblet ? 'Ready. Goblet squat.' : 'Ready. Begin squats.',
          };
        } else {
          cueBanner = 'HOLD STILL — CALIBRATING';
          subCue = 'Locking floor baseline';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'STAND TALL TO START';
        subCue = `Knee ${Math.round(kneeAngle)} deg (need 155+)`;
      }
    } else {
      // Check form faults whenever descending/deep/ascending
      if (this.attemptStarted || kneeAngle < 146) {
        if (trunkLean > this.maxTrunkLean) {
          const fault: FormFault = {
            code: 'TORSO_COLLAPSE',
            severity: 'major',
            shortBanner: 'NOT COUNTED — CHEST TALL',
            voiceCue: "Not counted. Keep chest tall, don't fold forward.",
            detail: `Torso lean ${Math.round(trunkLean)} deg (max ${this.maxTrunkLean} deg)`,
            joints: [c.shoulder, c.hip],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }

        if (heelLiftNorm > 0.038) {
          const fault: FormFault = {
            code: 'HEEL_LIFT',
            severity: 'major',
            shortBanner: 'NOT COUNTED — HEELS FLAT',
            voiceCue: 'Not counted. Keep your heels flat on the floor.',
            detail: `Heel lift ${(heelLiftNorm * 100).toFixed(1)}% leg length`,
            joints: [c.ankle, c.heel],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }

        if (isObliqueOrFront && ankleSpan > 1 && kneeAngle < 145 && kneeSpan / ankleSpan < 0.76) {
          const fault: FormFault = {
            code: 'KNEE_VALGUS',
            severity: 'major',
            shortBanner: 'NOT COUNTED — KNEES OUT',
            voiceCue: 'Not counted. Push knees out over your toes.',
            detail: `Knee span ${Math.round((kneeSpan / ankleSpan) * 100)}% of ankle width`,
            joints: [LM.LEFT_KNEE, LM.RIGHT_KNEE],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }

        if (this.isGoblet && bellDistNorm > 0.48) {
          const fault: FormFault = {
            code: 'BELL_DRIFT',
            severity: 'major',
            shortBanner: 'NOT COUNTED — BELL AT CHEST',
            voiceCue: 'Not counted. Keep the dumbbell tight against your chest.',
            detail: `Wrist distance ${(bellDistNorm * 100).toFixed(0)}% torso height`,
            joints: [c.shoulder, c.wrist],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }
      }

      if (this.phase === 'LOCKOUT') {
        cueBanner = 'READY — DESCEND';
        subCue = 'Hips back and down smoothly';
        if (kneeAngle < 150) {
          this.phase = 'ECCENTRIC';
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedBottom = false;
          this.minKneeAngleInRep = kneeAngle;
          this.maxTrunkLeanInRep = trunkLean;
          this.latchedFaults.clear();
        }
      } else if (this.phase === 'ECCENTRIC') {
        this.minKneeAngleInRep = Math.min(this.minKneeAngleInRep, kneeAngle);
        this.maxTrunkLeanInRep = Math.max(this.maxTrunkLeanInRep, trunkLean);
        if (kneeAngle < 140) this.attemptStarted = true;

        if (depthReachedNow) {
          this.reachedBottom = true;
          this.phase = 'BOTTOM';
          cueBanner = 'DEPTH HIT — DRIVE UP';
          subCue = `Knee ${Math.round(kneeAngle)} deg`;
        } else if (kneeAngle > this.minKneeAngleInRep + 10 && this.attemptStarted) {
          // Reversed upward before hitting depth
          this.phase = 'CONCENTRIC';
          cueBanner = 'SHALLOW — GO LOWER';
          subCue = `Lowest knee ${Math.round(this.minKneeAngleInRep)} deg (need <= 98 deg)`;
        } else if (standingNow) {
          // Tiny shift back to standing without latching an attempt
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.latchedFaults.clear();
        } else {
          cueBanner = 'LOWER DOWN';
          subCue = `Knee ${Math.round(kneeAngle)} deg — target <= 98 deg`;
        }
      } else if (this.phase === 'BOTTOM') {
        this.minKneeAngleInRep = Math.min(this.minKneeAngleInRep, kneeAngle);
        this.maxTrunkLeanInRep = Math.max(this.maxTrunkLeanInRep, trunkLean);
        cueBanner = 'DRIVE UP';
        subCue = 'Stand to full knee lockout';
        if (kneeAngle > this.minKneeAngleInRep + 12) {
          this.phase = 'CONCENTRIC';
        }
      } else if (this.phase === 'CONCENTRIC') {
        this.maxTrunkLeanInRep = Math.max(this.maxTrunkLeanInRep, trunkLean);
        if (depthReachedNow && !this.reachedBottom) {
          this.reachedBottom = true;
          this.phase = 'BOTTOM';
        }
        cueBanner = this.reachedBottom ? 'STAND TALL' : 'NOT COUNTED — TOO SHALLOW';
        subCue = this.reachedBottom
          ? 'Finish at full hip lockout'
          : 'Hit hip crease to knee height next rep';

        if (standingNow) {
          const durationMs = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          const majorFault = firstMajorFault(this.latchedFaults);

          if (this.attemptStarted && !this.reachedBottom) {
            this.rejectedReps += 1;
            const shallowFault: FormFault = {
              code: 'SHALLOW_DEPTH',
              severity: 'major',
              shortBanner: 'NOT COUNTED — SIT LOWER',
              voiceCue: 'Not counted. Sit hips lower to knee level.',
              detail: `Lowest knee ${Math.round(this.minKneeAngleInRep)} deg (need <= 98 deg or hip crease to knee)`,
              joints: [c.hip, c.knee],
            };
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault: shallowFault,
              romSummary: `min knee ${Math.round(this.minKneeAngleInRep)} deg`,
            };
            cueBanner = shallowFault.shortBanner;
            subCue = shallowFault.detail;
            shallowFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_shallow_${this.rejectedReps}`,
              priority: 'correction',
              text: shallowFault.voiceCue,
            };
          } else if (majorFault) {
            this.rejectedReps += 1;
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault: majorFault,
              romSummary: `min knee ${Math.round(this.minKneeAngleInRep)} deg, lean ${Math.round(this.maxTrunkLeanInRep)} deg`,
            };
            cueBanner = majorFault.shortBanner;
            subCue = majorFault.detail;
            majorFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_${majorFault.code}_${this.rejectedReps}`,
              priority: 'correction',
              text: majorFault.voiceCue,
            };
          } else if (this.reachedBottom && durationMs >= 650) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `min knee ${Math.round(this.minKneeAngleInRep)} deg, lean ${Math.round(this.maxTrunkLeanInRep)} deg`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            subCue = `Good depth (${Math.round(this.minKneeAngleInRep)} deg knee)`;
            voiceCue = {
              key: `rep_${this.validReps}`,
              priority: 'rep',
              text: `${this.validReps}`,
            };
          }

          if (repEvent) this.lastRepEvent = repEvent;
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.reachedBottom = false;
          this.attemptStartMs = null;
          this.latchedFaults.clear();
          this.minKneeAngleInRep = 180;
          this.maxTrunkLeanInRep = 0;
        }
      }

      if (liveFaults.length > 0 && !repEvent) {
        const first = liveFaults[0]!;
        cueBanner = first.shortBanner;
        subCue = first.detail;
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.validReps,
      rejectedReps: this.rejectedReps,
      primaryAngleLabel: label,
      primaryAngleDeg: kneeAngle,
      angles: {
        knee: round1(kneeAngle),
        hip: round1(hipAngle),
        trunkLean: round1(trunkLean),
      },
      metrics: {
        heelLiftPct: round1(heelLiftNorm * 100),
        hipDepthPx: round1(hipDepthMargin),
        minVisibility: round2(best.minVis),
        obliqueMode: isObliqueOrFront ? 1 : 0,
        ...(this.isGoblet ? { bellDistPct: round1(bellDistNorm * 100) } : {}),
      },
      cueBanner,
      subCue,
      activeFaults: liveFaults,
      highlightedJoints: Array.from(highlighted),
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: isObliqueOrFront ? 'bilateral' : best.side,
    });
  }
}

function squatPresets(isGoblet: boolean): SimulationPreset[] {
  return [
    {
      id: 'good',
      label: 'Sim Good Rep',
      description: 'Full hip crease below knee depth, flat heels, upright torso.',
      durationMs: 2800,
      frameAt: (t) =>
        buildSquatPose({
          progress: repWave(t),
          depth: 1.0,
          torsoLeanDeg: isGoblet ? 18 : 24,
          heelLift: 0,
          gobletHold: isGoblet,
        }),
    },
    {
      id: 'shallow',
      label: 'Sim Shallow Rep',
      description: 'Stops above parallel (~120 deg knee) — must be rejected.',
      durationMs: 2400,
      frameAt: (t) =>
        buildSquatPose({
          progress: repWave(t),
          depth: 0.45,
          torsoLeanDeg: 18,
          heelLift: 0,
          gobletHold: isGoblet,
        }),
    },
    {
      id: 'bad_posture',
      label: isGoblet ? 'Sim Bell Drift' : 'Sim Torso Collapse',
      description: isGoblet
        ? 'Dumbbell drifts away from chest — must be rejected.'
        : 'Excessive forward chest fold (> 45 deg) — must be rejected.',
      durationMs: 2800,
      frameAt: (t) =>
        buildSquatPose({
          progress: repWave(t),
          depth: 1.0,
          torsoLeanDeg: isGoblet ? 22 : 56,
          heelLift: 0,
          gobletHold: isGoblet,
          bellDrift: isGoblet,
        }),
    },
    {
      id: 'heel_lift',
      label: 'Sim Heel Lift',
      description: 'Heels peel off floor at bottom — must be rejected.',
      durationMs: 2800,
      frameAt: (t) =>
        buildSquatPose({
          progress: repWave(t),
          depth: 1.0,
          torsoLeanDeg: isGoblet ? 18 : 24,
          heelLift: 0.08,
          gobletHold: isGoblet,
        }),
    },
  ];
}

export const SQUAT_SPEC: CameraExerciseSpec = {
  id: 'squat',
  name: 'Bodyweight Squat',
  stageLabel: 'Stage 1',
  cameraAngle: 'Side view or 30-45 deg front-oblique',
  cameraHeight: 'Waist to hip height',
  cameraDistance: '2.0 - 2.5 m (head to heels visible)',
  orientationHint: 'Stand sideways or 30-45 deg angled to the phone. Keep full feet inside the bottom edge.',
  leadByExampleSteps: [
    'Start tall: knees straight, hips open, heels planted flat.',
    'Sit hips back and down until hip crease reaches knee height (knee <= 98 deg).',
    'Keep chest tall (trunk lean <= 45 deg) and weight centered across midfoot.',
    'Stand smoothly back to full lockout to count the rep.',
  ],
  countedRules: [
    'Hip crease reaches knee level (or knee <= 98 deg)',
    'Heels remain flat on the floor',
    'Chest stays tall (forward lean <= 45 deg)',
    'Full standing lockout at the top',
  ],
  rejectedRules: [
    'Shallow quarter/half squat above knee level',
    'Torso folding forward over knees (> 45 deg)',
    'Heels peeling upward during descent or drive',
    'Knees caving inward (checked in 30-45 deg view)',
  ],
  unjudgedDisclosure:
    'A pure side view cannot measure inward knee cave (valgus). Angle the phone 30-45 deg if you want knee tracking checked. Lower-back rounding under loose clothing cannot be judged reliably and must be self-checked.',
  recommendedFacing: 'user',
  demoCycleMs: 3200,
  demoViewBoxNote: 'Side view target guide (3-1-1 tempo)',
  createAnalyzer: () => new SquatAnalyzer({ isGoblet: false }),
  getSimulationPresets: () => squatPresets(false),
};

export const GOBLET_SQUAT_SPEC: CameraExerciseSpec = {
  id: 'goblet_squat',
  name: 'Goblet Squat',
  stageLabel: 'Stage 2',
  cameraAngle: '30-45 deg front-oblique (preferred) or side view',
  cameraHeight: 'Waist height',
  cameraDistance: '2.0 - 2.5 m',
  orientationHint: 'Hold one dumbbell vertically against your sternum with elbows tucked down.',
  leadByExampleSteps: [
    'Lock dumbbell tight against upper chest before calibrating.',
    'Descend between knees while staying more upright than a bodyweight squat (<= 36 deg lean).',
    'Reach hip crease to knee height with heels glued to the floor.',
    'Drive vertically back to full lockout with dumbbell still tight at chest.',
  ],
  countedRules: [
    'Full squat depth (hip crease to knee or knee <= 98 deg)',
    'Upright torso (lean <= 36 deg)',
    'Dumbbell stays close to chest throughout rep',
    'Flat heels and full standing lockout',
  ],
  rejectedRules: [
    'Dumbbell drifting/dropping away from chest',
    'Forward torso dump (> 36 deg)',
    'Shallow depth or lifting heels',
  ],
  unjudgedDisclosure:
    'Dumbbell load cannot be read visually — confirm your weight in the set tracker. Lower-back neutrality is self-checked.',
  recommendedFacing: 'user',
  demoCycleMs: 3400,
  demoViewBoxNote: 'Goblet hold upright squat guide',
  createAnalyzer: () => new SquatAnalyzer({ isGoblet: true }),
  getSimulationPresets: () => squatPresets(true),
};
