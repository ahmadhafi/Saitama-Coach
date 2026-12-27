import { LM, SIDE_CHAINS } from '../landmarks';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromHorizontal,
  angleFromHorizontal3D,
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
import { buildSitupPose, repWave } from './syntheticPoses';

export class SitupAnalyzer implements ExerciseAnalyzer {
  readonly id = 'situp' as const;
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private validReps = 0;
  private rejectedReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedTop = false;
  private maxTorsoTilt = 0;
  private minHipAngle = 180;
  private baselineAnkleY: number | null = null;
  private legLengthPx: number | null = null;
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
    this.maxTorsoTilt = 0;
    this.minHipAngle = 180;
    this.baselineAnkleY = null;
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
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'TORSO',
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
      this.attemptStarted = false;
      this.reachedTop = false;
      this.latchedFaults.clear();
      return createPausedFrame({
        validReps: this.validReps,
        rejectedReps: this.rejectedReps,
        primaryAngleLabel: 'TORSO',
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
        primaryAngleLabel: 'TORSO',
        primaryAngleDeg: this.maxTorsoTilt,
        angles: {},
        metrics: { minVisibility: round2(best.minVis) },
        cueBanner: 'HOLD POSITION',
        subCue: 'Checking side-view torso and feet',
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
    const torsoTilt = hasWorld
      ? angleFromHorizontal3D(worldLandmarks![c.hip]!, worldLandmarks![c.shoulder]!)
      : angleFromHorizontal(hip, shoulder); // 0 = flat supine, 90 = upright
    const hipAngle = hasWorld
      ? angleBetween3D(worldLandmarks![c.shoulder]!, worldLandmarks![c.hip]!, worldLandmarks![c.knee]!)
      : angleBetweenPoints(shoulder, hip, knee);
    const currentLegLen = Math.max(distance2D(hip, knee) + distance2D(knee, ankle), 1);
    const footLiftNorm =
      this.baselineAnkleY !== null && this.legLengthPx
        ? (this.baselineAnkleY - ankle.y) / this.legLengthPx
        : 0;

    const isSupine = torsoTilt <= 25;
    const isTopReached = torsoTilt >= 64 || hipAngle <= 74;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'READY';
    let subCue = 'Lie back flat with feet planted';

    if (this.phase === 'SETUP') {
      if (isSupine) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        this.baselineAnkleY =
          this.baselineAnkleY === null
            ? ankle.y
            : this.baselineAnkleY * 0.7 + ankle.y * 0.3;
        this.legLengthPx =
          this.legLengthPx === null
            ? currentLegLen
            : this.legLengthPx * 0.7 + currentLegLen * 0.3;

        if (timestampMs - this.setupStableSinceMs >= 400) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — SIT UP';
          subCue = 'Rise until torso passes 64 deg';
          voiceCue = { key: 'ready', priority: 'setup', text: 'Ready. Begin sit-ups.' };
        } else {
          cueBanner = 'HOLD FLAT — CALIBRATING';
          subCue = 'Locking foot floor baseline';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'LIE FLAT TO START';
        subCue = `Torso ${Math.round(torsoTilt)} deg (need <= 25 deg)`;
      }
    } else {
      if ((this.attemptStarted || torsoTilt > 34) && footLiftNorm > 0.048) {
        const fault: FormFault = {
          code: 'FOOT_LIFT',
          severity: 'major',
          shortBanner: 'NOT COUNTED — FEET DOWN',
          voiceCue: 'Not counted. Keep your feet flat on the floor.',
          detail: `Foot lift ${(footLiftNorm * 100).toFixed(1)}% leg length`,
          joints: [c.ankle],
        };
        recordFault(this.latchedFaults, fault);
        liveFaults.push(fault);
        highlighted.add(c.ankle);
      }

      if (this.phase === 'LOCKOUT') {
        cueBanner = 'CURL UP';
        subCue = `Torso ${Math.round(torsoTilt)} deg`;
        if (torsoTilt > 32) {
          this.phase = 'ECCENTRIC'; // upward curl phase
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedTop = false;
          this.maxTorsoTilt = torsoTilt;
          this.minHipAngle = hipAngle;
          this.latchedFaults.clear();
        }
      } else if (this.phase === 'ECCENTRIC') {
        this.maxTorsoTilt = Math.max(this.maxTorsoTilt, torsoTilt);
        this.minHipAngle = Math.min(this.minHipAngle, hipAngle);
        if (torsoTilt > 38) this.attemptStarted = true;

        if (isTopReached) {
          this.reachedTop = true;
          this.phase = 'BOTTOM'; // peak seated position
          cueBanner = 'TOP HIT — LOWER BACK';
          subCue = `Torso ${Math.round(torsoTilt)} deg`;
        } else if (torsoTilt < this.maxTorsoTilt - 10 && this.attemptStarted) {
          this.phase = 'CONCENTRIC'; // returning down
          cueBanner = 'SHORT REP — COME HIGHER';
          subCue = `Peak torso ${Math.round(this.maxTorsoTilt)} deg (need >= 64 deg)`;
        } else if (isSupine) {
          this.phase = 'LOCKOUT';
          this.attemptStarted = false;
          this.latchedFaults.clear();
        } else {
          cueBanner = 'COME ALL THE WAY UP';
          subCue = `Torso ${Math.round(torsoTilt)} deg — target >= 64 deg`;
        }
      } else if (this.phase === 'BOTTOM') {
        this.maxTorsoTilt = Math.max(this.maxTorsoTilt, torsoTilt);
        this.minHipAngle = Math.min(this.minHipAngle, hipAngle);
        cueBanner = 'LOWER WITH CONTROL';
        subCue = 'Return shoulders to floor';
        if (torsoTilt < this.maxTorsoTilt - 12) {
          this.phase = 'CONCENTRIC';
        }
      } else if (this.phase === 'CONCENTRIC') {
        cueBanner = this.reachedTop ? 'TOUCH SHOULDERS DOWN' : 'NOT COUNTED — SHORT TOP';
        subCue = this.reachedTop ? 'Return torso <= 25 deg' : 'Come higher next rep';

        if (isSupine) {
          const durationMs = this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
          const majorFault = firstMajorFault(this.latchedFaults);

          if (this.attemptStarted && !this.reachedTop) {
            this.rejectedReps += 1;
            const fault: FormFault = {
              code: 'SHORT_TOP',
              severity: 'major',
              shortBanner: 'NOT COUNTED — SIT HIGHER',
              voiceCue: 'Not counted. Sit all the way up toward your knees.',
              detail: `Peak torso ${Math.round(this.maxTorsoTilt)} deg (need >= 64 deg)`,
              joints: [c.shoulder, c.hip],
            };
            repEvent = {
              timestampMs,
              counted: false,
              repNumber: this.validReps,
              fault,
              romSummary: `peak ${Math.round(this.maxTorsoTilt)} deg`,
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
              romSummary: `peak ${Math.round(this.maxTorsoTilt)} deg`,
            };
            cueBanner = majorFault.shortBanner;
            subCue = majorFault.detail;
            majorFault.joints.forEach((j) => highlighted.add(j));
            voiceCue = {
              key: `reject_${majorFault.code}_${this.rejectedReps}`,
              priority: 'correction',
              text: majorFault.voiceCue,
            };
          } else if (this.reachedTop && durationMs >= 600) {
            this.validReps += 1;
            repEvent = {
              timestampMs,
              counted: true,
              repNumber: this.validReps,
              romSummary: `peak ${Math.round(this.maxTorsoTilt)} deg, hip ${Math.round(this.minHipAngle)} deg`,
            };
            cueBanner = `COUNTED — REP ${this.validReps}`;
            subCue = `Full range (${Math.round(this.maxTorsoTilt)} deg)`;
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
          this.maxTorsoTilt = 0;
          this.minHipAngle = 180;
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
      primaryAngleLabel: 'TORSO',
      primaryAngleDeg: torsoTilt,
      angles: {
        torsoTilt: round1(torsoTilt),
        hip: round1(hipAngle),
      },
      metrics: {
        footLiftPct: round1(footLiftNorm * 100),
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

function situpPresets(): SimulationPreset[] {
  return [
    {
      id: 'good',
      label: 'Sim Good Rep',
      description: 'Flat floor start, full upright torso top, feet grounded.',
      durationMs: 2600,
      frameAt: (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 78 }),
    },
    {
      id: 'short_top',
      label: 'Sim Short Crunch',
      description: 'Stops around 48 deg instead of full sit-up — must be rejected.',
      durationMs: 2400,
      frameAt: (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 48 }),
    },
    {
      id: 'foot_lift',
      label: 'Sim Foot Lift',
      description: 'Ankles kick up off the floor — must be rejected.',
      durationMs: 2600,
      frameAt: (t) => buildSitupPose({ progress: repWave(t), topAngleDeg: 78, footLift: 0.25 }),
    },
  ];
}

export const SITUP_SPEC: CameraExerciseSpec = {
  id: 'situp',
  name: 'Sit-up',
  stageLabel: 'Stage 2',
  cameraAngle: 'Pure side view',
  cameraHeight: 'Floor level',
  cameraDistance: '1.8 - 2.2 m (head, hips, knees, and feet visible)',
  orientationHint: 'Bend knees to ~90 degrees with feet flat on the floor before starting calibration.',
  leadByExampleSteps: [
    'Start with shoulders resting near floor (torso <= 25 deg) and feet flat.',
    'Curl smoothly upright until torso reaches >= 64 deg (or hip angle <= 74 deg).',
    'Keep both feet grounded without kicking them upward.',
    'Lower shoulders back to floor level to finish and count the rep.',
  ],
  countedRules: [
    'Shoulders start flat on floor (torso <= 25 deg)',
    'Top position reaches >= 64 deg (or hip angle <= 74 deg)',
    'Feet stay planted on the mat',
    'Controlled return to floor position',
  ],
  rejectedRules: [
    'Half-crunch that does not reach seated top',
    'Feet lifting or swinging upward off the floor',
    'Starting next rep without lowering shoulders down',
  ],
  unjudgedDisclosure:
    'Do not pull on the back of your neck — rest fingertips lightly by your temples or cross arms on your chest.',
  recommendedFacing: 'user',
  demoCycleMs: 3000,
  demoViewBoxNote: 'Floor-level side view sit-up guide',
  createAnalyzer: () => new SitupAnalyzer(),
  getSimulationPresets: situpPresets,
};
