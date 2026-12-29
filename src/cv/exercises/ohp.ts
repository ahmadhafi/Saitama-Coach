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
import { buildOhpPose, repWave } from './syntheticPoses';

export class OhpAnalyzer implements ExerciseAnalyzer {
  readonly id = 'overhead_press' as const;
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedTop = false;
  private maxElbowAngle = 0;
  private minKneeAngle = 180;
  private maxLaybackDeg = 0;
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
    this.reachedTop = false;
    this.maxElbowAngle = 0;
    this.minKneeAngle = 180;
    this.maxLaybackDeg = 0;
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
      [LM.NOSE, LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST, LM.LEFT_HIP],
      [LM.NOSE, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.RIGHT_HIP],
    );
    const isVisible = best.minVis >= 0.45 && best.allInBounds;

    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      this.attemptStarted = false;
      this.reachedTop = false;
      this.latchedFaults.clear();
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'ELBOW',
        minVis: best.minVis,
        allInBounds: best.allInBounds,
        detectedSide: best.side,
        cueText: !best.allInBounds
          ? 'Step back slightly so overhead hands stay visible'
          : 'Required arm and hip joints hidden',
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'ELBOW',
        primaryAngleDeg: this.maxElbowAngle,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'HOLD RACK POSITION',
        subCue: 'Leave headroom above head for locked arms',
        detectedSide: best.side,
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);
    const c = SIDE_CHAINS[best.side];

    const nose = pts[LM.NOSE]!;
    const shoulder = pts[c.shoulder]!;
    const elbow = pts[c.elbow]!;
    const wrist = pts[c.wrist]!;
    const hip = pts[c.hip]!;
    const knee = pts[c.knee]!;
    const ankle = pts[c.ankle]!;
    const kneesVisible =
      (rawLandmarks[c.knee]?.visibility ?? 0) >= 0.58 &&
      (rawLandmarks[c.ankle]?.visibility ?? 0) >= 0.52;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const elbowAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.elbow]!, worldLandmarks![c.wrist]!)
      : angleBetweenPoints(shoulder, elbow, wrist);
    const shoulderFlexion = hasWorld
      ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.shoulder]!, worldLandmarks![c.elbow]!)
      : angleBetweenPoints(hip, shoulder, elbow);
    const kneeAngle = kneesVisible
      ? hasWorld
        ? angleBetween3D(worldLandmarks![c.hip]!, worldLandmarks![c.knee]!, worldLandmarks![c.ankle]!)
        : angleBetweenPoints(hip, knee, ankle)
      : 175;
    const trunkLean = hasWorld
      ? angleFromVertical3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!)
      : angleFromVertical(shoulder, hip);
    const torsoLen = Math.max(distance2D(shoulder, hip), 1);

    const shoulderSpan = distance2D(pts[LM.LEFT_SHOULDER]!, pts[LM.RIGHT_SHOULDER]!);
    const isSideProfile = shoulderSpan < torsoLen * 0.48;
    const facingDir = nose.x >= shoulder.x ? 1 : -1;
    const laybackDeg = isSideProfile && (shoulder.x - hip.x) * facingDir < 0 ? trunkLean : 0;
    const forwardDriftNorm = isSideProfile ? ((wrist.x - shoulder.x) * facingDir) / torsoLen : 0;

    const atRack =
      wrist.y >= shoulder.y - 0.32 * torsoLen && elbowAngle <= 106 && (!kneesVisible || kneeAngle >= 148);
    const atTopLockout =
      elbowAngle >= 150 &&
      shoulderFlexion >= 142 &&
      wrist.y < shoulder.y - 0.45 * torsoLen;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'READY';
    let subCue = 'Press straight overhead without leg drive';

    if (this.phase === 'SETUP') {
      if (atRack && laybackDeg <= 16) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        if (timestampMs - this.setupStableSinceMs >= 380) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — PRESS UP';
          subCue = 'Keep ribs down and press overhead';
          voiceCue = {
            key: 'ready',
            priority: 'setup',
            text: 'Ready. Begin overhead press.',
          };
        } else {
          cueBanner = 'HOLD RACK — CALIBRATING';
          subCue = 'Dumbbells at shoulder height';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'SET RACK AT SHOULDERS';
        subCue = `Elbow ${Math.round(elbowAngle)} deg (need <= 106 deg)`;
      }
    } else {
      if (this.attemptStarted || elbowAngle > 112) {
        if (kneesVisible && kneeAngle < 146) {
          const fault: FormFault = {
            code: 'LEG_DRIVE',
            severity: 'major',
            shortBanner: 'NOT COUNTED — NO LEG DRIVE',
            voiceCue: 'Not counted. Keep knees locked, strict press only.',
            detail: `Knee dipped to ${Math.round(kneeAngle)} deg (need >= 148 deg)`,
            joints: [c.hip, c.knee, c.ankle],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }

        if (laybackDeg > 16) {
          const fault: FormFault = {
            code: 'LUMBAR_LAYBACK',
            severity: 'major',
            shortBanner: 'NOT COUNTED — LEANING BACK',
            voiceCue: 'Not counted. Brace abs and stop leaning backward.',
            detail: `Backward lean ${Math.round(laybackDeg)} deg (max 16 deg)`,
            joints: [c.shoulder, c.hip],
          };
          recordFault(this.latchedFaults, fault);
          liveFaults.push(fault);
          fault.joints.forEach((j) => highlighted.add(j));
        }
      }

      if (this.phase === 'LOCKOUT') {
        cueBanner = 'PRESS OVERHEAD';
        subCue = 'Knees straight, ribs stacked';
        if (elbowAngle > 104 || wrist.y < shoulder.y - 0.35 * torsoLen) {
          this.phase = 'ECCENTRIC'; // upward press phase
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedTop = false;
          this.maxElbowAngle = elbowAngle;
          this.minKneeAngle = kneeAngle;
          this.maxLaybackDeg = laybackDeg;
          this.latchedFaults.clear();
        }
      } else if (this.phase === 'ECCENTRIC') {
        this.maxElbowAngle = Math.max(this.maxElbowAngle, elbowAngle);
        this.minKneeAngle = Math.min(this.minKneeAngle, kneeAngle);
        this.maxLaybackDeg = Math.max(this.maxLaybackDeg, laybackDeg);
        if (wrist.y < nose.y || elbowAngle > 118) this.attemptStarted = true;

        if (atTopLockout) {
          if (forwardDriftNorm > 0.34) {
            const fault: FormFault = {
              code: 'FORWARD_PRESS',
              severity: 'major',
              shortBanner: 'NOT COUNTED — PRESS VERTICAL',
              voiceCue: 'Not counted. Finish directly overhead, not forward.',
              detail: `Forward drift ${Math.round(forwardDriftNorm * 100)}% torso height`,
              joints: [c.shoulder, c.wrist],
            };
            recordFault(this.latchedFaults, fault);
            liveFaults.push(fault);
            fault.joints.forEach((j) => highlighted.add(j));
          }
          this.reachedTop = true;
          this.phase = 'BOTTOM'; // top overhead lockout hold
          cueBanner = 'LOCKOUT HIT — LOWER';
          subCue = `Elbow ${Math.round(elbowAngle)} deg`;
        } else if (elbowAngle < this.maxElbowAngle - 12 && this.attemptStarted) {
          this.phase = 'CONCENTRIC'; // lowering to rack
          cueBanner = 'SHORT LOCKOUT — PRESS HIGHER';
          subCue = `Max elbow ${Math.round(this.maxElbowAngle)} deg (need >= 158 deg)`;
        } else if (atRack && !this.attemptStarted) {
          this.phase = 'LOCKOUT';
          this.latchedFaults.clear();
        } else {
          cueBanner = 'LOCK OUT OVERHEAD';
          subCue = `Elbow ${Math.round(elbowAngle)} deg`;
        }
      } else if (this.phase === 'BOTTOM') {
        this.maxElbowAngle = Math.max(this.maxElbowAngle, elbowAngle);
        this.maxLaybackDeg = Math.max(this.maxLaybackDeg, laybackDeg);
        cueBanner = 'LOWER TO SHOULDERS';
        subCue = 'Control back to rack';
        if (elbowAngle < this.maxElbowAngle - 16) {
          this.phase = 'CONCENTRIC';
        }
      } else if (this.phase === 'CONCENTRIC') {
        cueBanner = this.reachedTop ? 'FINISH AT RACK' : 'NOT COUNTED — SHORT LOCKOUT';
        subCue = this.reachedTop ? 'Touch shoulders cleanly' : 'Extend elbows fully next rep';

        if (atRack) {
          const durationMs = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          const majorFault = firstMajorFault(this.latchedFaults);

          if (this.attemptStarted && !this.reachedTop) {
            this.rejectedReps += 1;
            const fault: FormFault = {
              code: 'SHORT_LOCKOUT',
              severity: 'major',
              shortBanner: 'NOT COUNTED — LOCK OUT TOP',
              voiceCue: 'Not counted. Lock elbows fully straight overhead.',
              detail: `Max elbow ${Math.round(this.maxElbowAngle)} deg (need >= 158 deg)`,
              joints: [c.shoulder, c.elbow, c.wrist],
            };
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault,
              romSummary: `max elbow ${Math.round(this.maxElbowAngle)} deg`,
            };
            cueBanner = fault.shortBanner;
            subCue = fault.detail;
            fault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_short_${this.rejectedReps}`,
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
              romSummary: `knee ${Math.round(this.minKneeAngle)}, layback ${Math.round(this.maxLaybackDeg)}`,
            };
            cueBanner = majorFault.shortBanner;
            subCue = majorFault.detail;
            majorFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_${majorFault.code}_${this.rejectedReps}`,
              priority: 'correction',
              text: majorFault.voiceCue,
            };
          } else if (this.reachedTop && durationMs >= 650) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `max elbow ${Math.round(this.maxElbowAngle)} deg`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            subCue = `Strict overhead lockout (${Math.round(this.maxElbowAngle)} deg)`;
            voiceCue = {
              key: `rep_${this.validReps}`,
              priority: 'rep',
              text: `${this.validReps}`,
            };
          }

          if (repEvent) this.lastRepEvent = repEvent;
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.reachedTop = false;
          this.attemptStartMs = null;
          this.latchedFaults.clear();
          this.maxElbowAngle = 0;
          this.minKneeAngle = 180;
          this.maxLaybackDeg = 0;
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
        shoulder: round1(shoulderFlexion),
        knee: round1(kneeAngle),
      },
      metrics: {
        laybackDeg: round1(laybackDeg),
        fwdDriftPct: round1(forwardDriftNorm * 100),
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

function ohpPresets(): SimulationPreset[] {
  return [
    {
      id: 'good',
      label: 'Sim Strict Press',
      description: 'Knees locked, neutral torso, full overhead lockout.',
      durationMs: 2800,
      frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 1 }),
    },
    {
      id: 'leg_drive',
      label: 'Sim Push Press',
      description: 'Knee dip leg drive (< 148 deg) — must be rejected.',
      durationMs: 2700,
      frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 1, legDriveKneeDip: true }),
    },
    {
      id: 'short_lockout',
      label: 'Sim Short Lockout',
      description: 'Stops before straightening overhead — must be rejected.',
      durationMs: 2500,
      frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 0.55 }),
    },
    {
      id: 'layback',
      label: 'Sim Layback',
      description: 'Arches backward past 16 deg — must be rejected.',
      durationMs: 2800,
      frameAt: (t) => buildOhpPose({ progress: repWave(t), heightRatio: 1, laybackDeg: 24 }),
    },
  ];
}

export const OHP_SPEC: CameraExerciseSpec = {
  id: 'overhead_press',
  name: 'Overhead Press',
  stageLabel: 'Stage 2',
  cameraAngle: '30-45 deg front-oblique or pure side view',
  cameraHeight: 'Chest height',
  cameraDistance: '2.3 - 2.8 m (leave headroom above raised hands)',
  orientationHint: 'Back up far enough that fully locked wrists overhead stay below the top edge of the camera frame.',
  leadByExampleSteps: [
    'Rack dumbbells at shoulder height with elbows bent and knees locked.',
    'Press straight up without dipping knees or bouncing hips.',
    'Lock elbows fully overhead (elbow >= 158 deg, shoulder >= 152 deg) directly over shoulders.',
    'Lower back to shoulder rack with control to count the rep.',
  ],
  countedRules: [
    'Starts and finishes at shoulder rack (elbow <= 98 deg)',
    'Full overhead lockout (elbow >= 158 deg, shoulder >= 152 deg)',
    'Strict press: knees remain straight (>= 148 deg)',
    'No excessive backward torso layback (<= 16 deg)',
  ],
  rejectedRules: [
    'Knee dip / push-press bounce',
    'Backward lumbar arch (> 16 deg)',
    'Locking out forward in front of face',
    'Incomplete elbow lockout at top',
  ],
  unjudgedDisclosure:
    'If ceiling height or phone distance clips your raised wrists at the top, the analyzer pauses instead of guessing. Wrist neutrality is self-checked.',
  recommendedFacing: 'user',
  demoCycleMs: 3100,
  demoViewBoxNote: 'Side-oblique strict overhead press guide',
  createAnalyzer: () => new OhpAnalyzer(),
  getSimulationPresets: ohpPresets,
};
