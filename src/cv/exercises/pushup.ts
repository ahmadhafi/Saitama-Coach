import { LM, SIDE_CHAINS } from '../landmarks';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromHorizontal,
  angleFromHorizontal3D,
  pickBetterSide,
  PoseSmoother,
  signedVerticalDeviationFromLine,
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
import { buildPushupPose, repWave } from './syntheticPoses';

export class PushupAnalyzer implements ExerciseAnalyzer {
  readonly id = 'pushup' as const;
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedBottom = false;
  private minElbowAngle = 180;
  private minPlankAngle = 180;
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
    this.minElbowAngle = 180;
    this.minPlankAngle = 180;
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
        primaryAngleLabel: 'ELBOW',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'right',
      });
    }

    const best = pickBetterSide(
      rawLandmarks,
      [LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST, LM.LEFT_HIP, LM.LEFT_ANKLE],
      [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.RIGHT_HIP, LM.RIGHT_ANKLE],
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
        primaryAngleLabel: 'ELBOW',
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
        primaryAngleLabel: 'ELBOW',
        primaryAngleDeg: this.minElbowAngle,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'HOLD PLANK',
        subCue: 'Checking side-view landmarks',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];
    const shoulder = pts[c.shoulder]!;
    const elbow = pts[c.elbow]!;
    const wrist = pts[c.wrist]!;
    const hip = pts[c.hip]!;
    const ankle = pts[c.ankle]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const elbowAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.elbow]!, worldLandmarks![c.wrist]!)
      : angleBetweenPoints(shoulder, elbow, wrist);
    const plankAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.ankle]!)
      : angleBetweenPoints(shoulder, hip, ankle);
    const bodyTilt = hasWorld
      ? angleFromHorizontal3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.ankle]!)
      : angleFromHorizontal(shoulder, ankle);
    // Positive = hip hangs BELOW shoulder-ankle line (sag); negative = pike above line
    const hipOffsetPx = signedVerticalDeviationFromLine(hip, shoulder, ankle);
    const inHorizontalPlane = bodyTilt <= 45;
    const isLockout = elbowAngle >= 156 && inHorizontalPlane;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'READY';
    let subCue = 'Hold rigid plank line';

    if (this.phase === 'SETUP') {
      if (inHorizontalPlane && elbowAngle >= 155 && plankAngle >= 155) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 450) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — LOWER CHEST';
          subCue = 'Keep glutes tight and hips level';
          voiceCue = { key: 'ready', priority: 'setup', text: 'Ready. Begin push-ups.' };
        } else {
          cueBanner = 'HOLD PLANK — CALIBRATING';
          subCue = `Plank ${Math.round(plankAngle)} deg`;
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = inHorizontalPlane ? 'LOCK OUT IN PLANK' : 'PLACE PHONE AT FLOOR LEVEL';
        subCue = `Elbow ${Math.round(elbowAngle)} deg, plank ${Math.round(plankAngle)} deg`;
      }
    } else {
      if (this.attemptStarted || elbowAngle < 146) {
        if (plankAngle < 155 && hipOffsetPx > 0) {
          const fault: FormFault = {
            code: 'HIP_SAG',
            severity: 'major',
            shortBanner: 'NOT COUNTED — HIPS SAGGING',
            voiceCue: 'Not counted. Brace your core and stop your hips from sagging.',
            detail: `Plank line ${Math.round(plankAngle)} deg (need >= 155 deg)`,
            joints: [c.shoulder, c.hip, c.ankle],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        } else if (plankAngle < 150 && hipOffsetPx < 0) {
          const fault: FormFault = {
            code: 'HIP_PIKE',
            severity: 'major',
            shortBanner: 'NOT COUNTED — HIPS TOO HIGH',
            voiceCue: 'Not counted. Lower your hips into a straight plank line.',
            detail: `Plank line ${Math.round(plankAngle)} deg (piked)`,
            joints: [c.shoulder, c.hip, c.ankle],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }
      }

      if (this.phase === 'LOCKOUT') {
        cueBanner = 'LOWER CHEST';
        subCue = `Elbow ${Math.round(elbowAngle)} deg — target <= 92 deg`;
        if (elbowAngle < 148) {
          this.phase = 'ECCENTRIC';
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedBottom = false;
          this.minElbowAngle = elbowAngle;
          this.minPlankAngle = plankAngle;
          this.latchedFaults.clear();
        }
      } else if (this.phase === 'ECCENTRIC') {
        this.minElbowAngle = Math.min(this.minElbowAngle, elbowAngle);
        this.minPlankAngle = Math.min(this.minPlankAngle, plankAngle);
        if (elbowAngle < 138) this.attemptStarted = true;

        if (elbowAngle <= 92) {
          this.reachedBottom = true;
          this.phase = 'BOTTOM';
          cueBanner = 'DEPTH HIT — PRESS UP';
          subCue = `Elbow ${Math.round(elbowAngle)} deg`;
        } else if (elbowAngle > this.minElbowAngle + 10 && this.attemptStarted) {
          this.phase = 'CONCENTRIC';
          cueBanner = 'SHALLOW — LOWER CHEST';
          subCue = `Lowest elbow ${Math.round(this.minElbowAngle)} deg (need <= 92 deg)`;
        } else if (isLockout) {
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.latchedFaults.clear();
        } else {
          cueBanner = 'LOWER TO 90 DEG';
          subCue = `Elbow ${Math.round(elbowAngle)} deg`;
        }
      } else if (this.phase === 'BOTTOM') {
        this.minElbowAngle = Math.min(this.minElbowAngle, elbowAngle);
        this.minPlankAngle = Math.min(this.minPlankAngle, plankAngle);
        cueBanner = 'PRESS UP';
        subCue = 'Keep hips aligned with shoulders';
        if (elbowAngle > this.minElbowAngle + 12) {
          this.phase = 'CONCENTRIC';
        }
      } else if (this.phase === 'CONCENTRIC') {
        this.minPlankAngle = Math.min(this.minPlankAngle, plankAngle);
        cueBanner = this.reachedBottom ? 'FINISH LOCKOUT' : 'NOT COUNTED — TOO SHALLOW';
        subCue = this.reachedBottom ? 'Straighten elbows at top' : 'Bring elbows to 90 deg next rep';

        if (isLockout) {
          const durationMs = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          const majorFault = firstMajorFault(this.latchedFaults);

          if (this.attemptStarted && !this.reachedBottom) {
            this.rejectedReps += 1;
            const fault: FormFault = {
              code: 'SHALLOW_DEPTH',
              severity: 'major',
              shortBanner: 'NOT COUNTED — GO LOWER',
              voiceCue: 'Not counted. Lower chest further until elbows hit ninety degrees.',
              detail: `Lowest elbow ${Math.round(this.minElbowAngle)} deg (need <= 92 deg)`,
              joints: [c.shoulder, c.elbow, c.wrist],
            };
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault,
              romSummary: `min elbow ${Math.round(this.minElbowAngle)} deg`,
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
              romSummary: `min elbow ${Math.round(this.minElbowAngle)} deg, plank ${Math.round(this.minPlankAngle)} deg`,
            };
            cueBanner = majorFault.shortBanner;
            subCue = majorFault.detail;
            majorFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_${majorFault.code}_${this.rejectedReps}`,
              priority: 'correction',
              text: majorFault.voiceCue,
            };
          } else if (this.reachedBottom && durationMs >= 600) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `min elbow ${Math.round(this.minElbowAngle)} deg, plank ${Math.round(this.minPlankAngle)} deg`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            subCue = `Clean rep (${Math.round(this.minElbowAngle)} deg elbow)`;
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
          this.minElbowAngle = 180;
          this.minPlankAngle = 180;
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
      primaryAngleLabel: 'ELBOW',
      primaryAngleDeg: elbowAngle,
      angles: {
        elbow: round1(elbowAngle),
        plank: round1(plankAngle),
        bodyTilt: round1(bodyTilt),
      },
      metrics: {
        hipOffsetPx: round1(hipOffsetPx),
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

function pushupPresets(): SimulationPreset[] {
  return [
    {
      id: 'good',
      label: 'Sim Good Rep',
      description: 'Rigid plank line and full 90-degree elbow bend.',
      durationMs: 2600,
      frameAt: (t) => buildPushupPose({ progress: repWave(t), depth: 1 }),
    },
    {
      id: 'shallow',
      label: 'Sim Shallow Rep',
      description: 'Stops around 125 deg elbow — must be rejected.',
      durationMs: 2400,
      frameAt: (t) => buildPushupPose({ progress: repWave(t), depth: 0.4 }),
    },
    {
      id: 'hip_sag',
      label: 'Sim Hip Sag',
      description: 'Hips sag below shoulder-ankle line — must be rejected.',
      durationMs: 2600,
      frameAt: (t) => buildPushupPose({ progress: repWave(t), depth: 1, hipSag: 1 }),
    },
    {
      id: 'hip_pike',
      label: 'Sim Hip Pike',
      description: 'Hips pike high above line — must be rejected.',
      durationMs: 2600,
      frameAt: (t) => buildPushupPose({ progress: repWave(t), depth: 1, hipPike: 1 }),
    },
  ];
}

export const PUSHUP_SPEC: CameraExerciseSpec = {
  id: 'pushup',
  name: 'Push-up',
  stageLabel: 'Stage 2',
  cameraAngle: 'Pure side view',
  cameraHeight: 'Floor level (prop phone upright against wall/water bottle)',
  cameraDistance: '1.5 - 2.0 m (hands to ankles visible)',
  orientationHint: 'Place phone beside your mat at floor height so wrist, shoulder, hip, and ankle stay visible.',
  leadByExampleSteps: [
    'Start in a rigid high plank: shoulders over wrists, elbows locked straight.',
    'Lower your body as one straight board until elbows reach <= 92 deg.',
    'Prevent hips from sagging down or piking upward (keep body line >= 155 deg).',
    'Press back to straight elbows to count the rep.',
  ],
  countedRules: [
    'Elbows reach <= 92 deg at the bottom',
    'Straight plank line (shoulder-hip-ankle >= 155 deg)',
    'Full elbow lockout at top (>= 156 deg)',
  ],
  rejectedRules: [
    'Hip sag or lower-back drop during rep',
    'Hip pike (butt lifted high above line)',
    'Shallow chest dip without hitting 90-degree elbows',
  ],
  unjudgedDisclosure:
    'A side-view camera cannot measure 45-degree elbow tuck vs flare. Keep elbows tucked roughly 45 degrees from your ribs (self-checked).',
  recommendedFacing: 'user',
  demoCycleMs: 2900,
  demoViewBoxNote: 'Floor-level side view plank guide',
  createAnalyzer: () => new PushupAnalyzer(),
  getSimulationPresets: pushupPresets,
};
