import { LM, SIDE_CHAINS } from '../landmarks';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromVertical,
  angleFromVertical3D,
  distance2D,
  pickBetterSide,
  pointToSegmentHorizontalGap,
  PoseSmoother,
  toPixelLandmarks,
} from '../math';
import type {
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
import { buildRdlPose, repWave } from './syntheticPoses';

export class RdlAnalyzer implements ExerciseAnalyzer {
  readonly id = 'rdl' as const;
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedBottom = false;
  private minHipAngle = 180;
  private minKneeAngle = 180;
  private maxDriftPct = 0;
  private latchedFaults = new Map<string, FormFault>();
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
    this.reachedBottom = false;
    this.minHipAngle = 180;
    this.minKneeAngle = 180;
    this.maxDriftPct = 0;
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
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'HIP',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const best = pickBetterSide(
      rawLandmarks,
      [LM.LEFT_SHOULDER, LM.LEFT_WRIST, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
      [LM.RIGHT_SHOULDER, LM.RIGHT_WRIST, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    );
    const isVisible = best.minVis >= 0.45 && best.allInBounds;

    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      this.attemptStarted = false;
      this.reachedBottom = false;
      this.latchedFaults.clear();
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'HIP',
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
        primaryAngleLabel: 'HIP',
        primaryAngleDeg: this.minHipAngle,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'HOLD STANDING',
        subCue: 'Checking side-view landmarks',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const shoulder = pts[c.shoulder]!;
    const wrist = pts[c.wrist]!;
    const hip = pts[c.hip]!;
    const knee = pts[c.knee]!;
    const ankle = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const hipAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.knee]!)
      : angleBetweenPoints(shoulder, hip, knee);
    const kneeAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(hip, knee, ankle);
    const trunkLean = hasWorld
      ? angleFromVertical3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!)
      : angleFromVertical(shoulder, hip);
    const torsoLen = Math.max(distance2D(shoulder, hip), 1);
    const tibiaLen = Math.max(distance2D(knee, ankle), 1);

    // Check forward horizontal drift of wrist relative to knee-ankle shin/midfoot line
    const wristGapPx = pointToSegmentHorizontalGap(wrist, knee, ankle);
    const driftNorm = wristGapPx / torsoLen;

    // Detect backward hyperextension past vertical at top lockout
    // Determine facing direction using foot vs heel x if available
    const footIdx = pts[c.footIndex]!;
    const facingDir = footIdx.x >= ankle.x ? 1 : -1;
    const backwardLeanDeg =
      (shoulder.x - hip.x) * facingDir < 0 ? trunkLean : 0;

    const standingLockout = hipAngle >= 164 && kneeAngle >= 152;
    const bottomReachedNow =
      (hipAngle <= 112 || trunkLean >= 54) && wrist.y >= knee.y - 0.1 * tibiaLen;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'READY';
    let subCue = 'Hinge hips back, dumbbells close to legs';

    if (this.phase === 'SETUP') {
      if (standingLockout && backwardLeanDeg <= 14) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 450) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — HINGE HIPS BACK';
          subCue = 'Keep soft knee bend (140-168 deg)';
          voiceCue = {
            key: 'ready',
            priority: 'setup',
            text: 'Ready. Begin Romanian deadlifts.',
          };
        } else {
          cueBanner = 'STAND TALL — CALIBRATING';
          subCue = `Hip ${Math.round(hipAngle)} deg`;
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'STAND TALL TO START';
        subCue = `Hip ${Math.round(hipAngle)} deg, knee ${Math.round(kneeAngle)} deg`;
      }
    } else {
      if (this.attemptStarted || hipAngle < 146) {
        if (kneeAngle < 130) {
          const fault: FormFault = {
            code: 'SQUATTING_HINGE',
            severity: 'major',
            shortBanner: 'NOT COUNTED — STOP SQUATTING',
            voiceCue: 'Not counted. Push hips back instead of bending knees like a squat.',
            detail: `Knee bent to ${Math.round(kneeAngle)} deg (keep >= 130 deg)`,
            joints: [c.hip, c.knee, c.ankle],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }

        if (driftNorm > 0.34 && trunkLean > 25) {
          const fault: FormFault = {
            code: 'WEIGHT_DRIFT',
            severity: 'major',
            shortBanner: 'NOT COUNTED — KEEP CLOSE',
            voiceCue: 'Not counted. Slide the dumbbells closer to your legs.',
            detail: `Wrist drift ${Math.round(driftNorm * 100)}% of torso length`,
            joints: [c.shoulder, c.wrist],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }
      }

      if (this.phase === 'LOCKOUT') {
        cueBanner = 'HINGE BACK SLOWLY';
        subCue = 'Keep chest proud and bells close';
        if (hipAngle < 152) {
          this.phase = 'ECCENTRIC';
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedBottom = false;
          this.minHipAngle = hipAngle;
          this.minKneeAngle = kneeAngle;
          this.maxDriftPct = driftNorm * 100;
          this.latchedFaults.clear();
        }
      } else if (this.phase === 'ECCENTRIC') {
        this.minHipAngle = Math.min(this.minHipAngle, hipAngle);
        this.minKneeAngle = Math.min(this.minKneeAngle, kneeAngle);
        this.maxDriftPct = Math.max(this.maxDriftPct, driftNorm * 100);
        if (hipAngle < 145) this.attemptStarted = true;

        if (bottomReachedNow) {
          this.reachedBottom = true;
          this.phase = 'BOTTOM';
          cueBanner = 'STRETCH HIT — DRIVE HIPS';
          subCue = `Hip ${Math.round(hipAngle)} deg`;
        } else if (hipAngle > this.minHipAngle + 10 && this.attemptStarted) {
          this.phase = 'CONCENTRIC';
          cueBanner = 'SHALLOW — HINGE DEEPER';
          subCue = `Lowest hip ${Math.round(this.minHipAngle)} deg`;
        } else if (standingLockout) {
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.latchedFaults.clear();
        } else {
          cueBanner = 'PUSH HIPS BACK';
          subCue = `Hip ${Math.round(hipAngle)} deg`;
        }
      } else if (this.phase === 'BOTTOM') {
        this.minHipAngle = Math.min(this.minHipAngle, hipAngle);
        this.minKneeAngle = Math.min(this.minKneeAngle, kneeAngle);
        cueBanner = 'SQUEEZE GLUTES UP';
        subCue = 'Stand tall without leaning back';
        if (hipAngle > this.minHipAngle + 12) {
          this.phase = 'CONCENTRIC';
        }
      } else if (this.phase === 'CONCENTRIC') {
        if (backwardLeanDeg > 14 && hipAngle >= 160) {
          const fault: FormFault = {
            code: 'TOP_HYPEREXTENSION',
            severity: 'major',
            shortBanner: 'NOT COUNTED — OVER-LEAN',
            voiceCue: 'Not counted. Finish tall without leaning backward.',
            detail: `Backward lean ${Math.round(backwardLeanDeg)} deg at lockout`,
            joints: [c.shoulder, c.hip],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }

        if (standingLockout) {
          const durationMs = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          const majorFault = firstMajorFault(this.latchedFaults);

          if (this.attemptStarted && !this.reachedBottom) {
            this.rejectedReps += 1;
            const fault: FormFault = {
              code: 'SHALLOW_HINGE',
              severity: 'major',
              shortBanner: 'NOT COUNTED — HINGE DEEPER',
              voiceCue: 'Not counted. Hinge deeper until hands reach below knee level.',
              detail: `Min hip ${Math.round(this.minHipAngle)} deg (need <= 112 deg)`,
              joints: [c.shoulder, c.hip, c.knee],
            };
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault,
              romSummary: `min hip ${Math.round(this.minHipAngle)} deg`,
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
              romSummary: `hip ${Math.round(this.minHipAngle)}, knee ${Math.round(this.minKneeAngle)}`,
            };
            cueBanner = majorFault.shortBanner;
            subCue = majorFault.detail;
            majorFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_${majorFault.code}_${this.rejectedReps}`,
              priority: 'correction',
              text: majorFault.voiceCue,
            };
          } else if (this.reachedBottom && durationMs >= 700) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `hip ${Math.round(this.minHipAngle)} deg, knee ${Math.round(this.minKneeAngle)} deg`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            subCue = `Clean hinge (${Math.round(this.minHipAngle)} deg hip)`;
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
          this.minHipAngle = 180;
          this.minKneeAngle = 180;
          this.maxDriftPct = 0;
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
      primaryAngleLabel: 'HIP',
      primaryAngleDeg: hipAngle,
      angles: {
        hip: round1(hipAngle),
        knee: round1(kneeAngle),
        trunkLean: round1(trunkLean),
      },
      metrics: {
        driftPct: round1(driftNorm * 100),
        backLeanDeg: round1(backwardLeanDeg),
        minVisibility: round2(best.minVis),
      },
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

function rdlPresets(): SimulationPreset[] {
  return [
    {
      id: 'good',
      label: 'Sim Good Hinge',
      description: 'Soft knees, full hip hinge, bells grazing shins, tall lockout.',
      durationMs: 3000,
      frameAt: (t) => buildRdlPose({ progress: repWave(t), depth: 1, kneeBendDeg: 18 }),
    },
    {
      id: 'squat_hinge',
      label: 'Sim Squatting Hinge',
      description: 'Bends knees excessively (< 130 deg) — must be rejected.',
      durationMs: 2900,
      frameAt: (t) => buildRdlPose({ progress: repWave(t), depth: 1, kneeBendDeg: 70 }),
    },
    {
      id: 'drift',
      label: 'Sim Weight Drift',
      description: 'Hands drift far forward away from legs — must be rejected.',
      durationMs: 2900,
      frameAt: (t) => buildRdlPose({ progress: repWave(t), depth: 1, kneeBendDeg: 18, weightDrift: 0.22 }),
    },
    {
      id: 'shallow',
      label: 'Sim Shallow Hinge',
      description: 'Stops halfway down above knees — must be rejected.',
      durationMs: 2500,
      frameAt: (t) => buildRdlPose({ progress: repWave(t), depth: 0.4, kneeBendDeg: 18 }),
    },
  ];
}

export const RDL_SPEC: CameraExerciseSpec = {
  id: 'rdl',
  name: 'Romanian Deadlift',
  stageLabel: 'Stage 2',
  cameraAngle: 'Pure side view',
  cameraHeight: 'Hip height',
  cameraDistance: '2.0 - 2.5 m',
  orientationHint: 'Stand sideways so wrist path relative to your legs is clearly visible.',
  leadByExampleSteps: [
    'Start tall with a slight soft bend in the knees.',
    'Push hips straight backward while keeping dumbbells close against thighs/shins.',
    'Stop below knee height at full hamstring stretch (hip <= 112 deg, knee >= 130 deg).',
    'Drive hips forward to stand straight up without leaning backward.',
  ],
  countedRules: [
    'Hip hinge depth reached (hip <= 112 deg or torso >= 54 deg)',
    'Knees stay softly locked (>= 130 deg, not squatting)',
    'Dumbbells track closely down thighs and shins',
    'Vertical standing lockout without arching backward',
  ],
  rejectedRules: [
    'Bending knees into a squat (< 130 deg)',
    'Letting dumbbells swing away from legs',
    'Leaning backward past vertical at top lockout',
    'Shallow bend above knee level',
  ],
  unjudgedDisclosure:
    'A 2-point shoulder-to-hip line cannot reliably detect lumbar spinal rounding. Brace your lats and stop descending if your lower back starts to curl.',
  recommendedFacing: 'user',
  demoCycleMs: 3400,
  demoViewBoxNote: 'Pure side view hip-hinge guide',
  createAnalyzer: () => new RdlAnalyzer(),
  getSimulationPresets: rdlPresets,
};
