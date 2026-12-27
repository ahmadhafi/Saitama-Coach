import { LM, SIDE_CHAINS } from '../landmarks';
import {
  angleBetween3D,
  angleBetweenPoints,
  angleFromVertical,
  angleFromVertical3D,
  chainVisibility,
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
import { buildLungePose, repWave } from './syntheticPoses';

export class ReverseLungeAnalyzer implements ExerciseAnalyzer {
  readonly id = 'reverse_lunge' as const;
  private readonly smoother = new PoseSmoother(1.3, 0.04, 1.0);
  private readonly occlusion = new OcclusionGate(220);

  private phase: RepPhase = 'SETUP';
  private leftReps = 0;
  private rightReps = 0;
  private setupStableSinceMs: number | null = null;
  private attemptStartMs: number | null = null;
  private attemptStarted = false;
  private reachedBottom = false;
  private frontLeg: 'left' | 'right' = 'right';
  private minFrontKnee = 180;
  private minRearKnee = 180;
  private baselineLeftAnkleX: number | null = null;
  private baselineRightAnkleX: number | null = null;
  private baselineFrontHeelY: number | null = null;
  private legLengthPx: number | null = null;
  private latchedFaults = new Map<string, FormFault>();
  private lastRepEvent: RepEvent | null = null;

  reset(): void {
    this.smoother.reset();
    this.occlusion.reset();
    this.phase = 'SETUP';
    this.leftReps = 0;
    this.rightReps = 0;
    this._rejectedCount = 0;
    this.setupStableSinceMs = null;
    this.attemptStartMs = null;
    this.attemptStarted = false;
    this.reachedBottom = false;
    this.frontLeg = 'right';
    this.minFrontKnee = 180;
    this.minRearKnee = 180;
    this.baselineLeftAnkleX = null;
    this.baselineRightAnkleX = null;
    this.baselineFrontHeelY = null;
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
    const validTotal = this.leftReps + this.rightReps;
    const rejectedTotal = this._rejectedCount;
    if (!rawLandmarks || rawLandmarks.length < 33) {
      this.occlusion.update(false, timestampMs);
      return createPausedFrame({
        validReps: validTotal,
        rejectedReps: rejectedTotal,
        leftReps: this.leftReps,
        rightReps: this.rightReps,
        primaryAngleLabel: 'FRONT KNEE',
        minVis: 0,
        allInBounds: false,
        detectedSide: 'bilateral',
      });
    }

    const req = [
      LM.LEFT_HIP,
      LM.RIGHT_HIP,
      LM.LEFT_KNEE,
      LM.RIGHT_KNEE,
      LM.LEFT_ANKLE,
      LM.RIGHT_ANKLE,
    ];
    const vis = chainVisibility(rawLandmarks, req);
    const shBest = pickBetterSide(rawLandmarks, [LM.LEFT_SHOULDER], [LM.RIGHT_SHOULDER]);
    const isVisible = vis.minVis >= 0.45 && vis.allInBounds && shBest.minVis >= 0.45;

    if (this.occlusion.update(isVisible, timestampMs)) {
      this.phase = 'SETUP';
      this.setupStableSinceMs = null;
      this.attemptStarted = false;
      this.reachedBottom = false;
      this.latchedFaults.clear();
      return createPausedFrame({
        validReps: validTotal,
        rejectedReps: this._rejectedCount,
        leftReps: this.leftReps,
        rightReps: this.rightReps,
        primaryAngleLabel: 'FRONT KNEE',
        minVis: Math.min(vis.minVis, shBest.minVis),
        allInBounds: vis.allInBounds,
        detectedSide: 'bilateral',
      });
    }

    if (!isVisible) {
      return makeFrame({
        phase: this.phase,
        validReps: validTotal,
        rejectedReps: this._rejectedCount,
        leftReps: this.leftReps,
        rightReps: this.rightReps,
        primaryAngleLabel: 'FRONT KNEE',
        primaryAngleDeg: this.minFrontKnee,
        angles: {},
        metrics: { minVisibility: round2(vis.minVis) },
        cueBanner: 'HOLD STANCE',
        subCue: 'Checking both legs in frame',
        detectedSide: 'bilateral',
      });
    }

    const smoothed = this.smoother.smooth(rawLandmarks, timestampMs);
    const pts = toPixelLandmarks(smoothed, frameWidth, frameHeight);

    const shoulder = pts[SIDE_CHAINS[shBest.side].shoulder]!;
    const hipMid = pts[SIDE_CHAINS[shBest.side].hip]!;
    const lHip = pts[LM.LEFT_HIP]!;
    const lKnee = pts[LM.LEFT_KNEE]!;
    const lAnkle = pts[LM.LEFT_ANKLE]!;
    const lHeel = pts[LM.LEFT_HEEL]!;
    const rHip = pts[LM.RIGHT_HIP]!;
    const rKnee = pts[LM.RIGHT_KNEE]!;
    const rAnkle = pts[LM.RIGHT_ANKLE]!;
    const rHeel = pts[LM.RIGHT_HEEL]!;

    const hasWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
    const lKneeAngle = hasWorld
      ? angleBetween3D(worldLandmarks![LM.LEFT_HIP]!, worldLandmarks![LM.LEFT_KNEE]!, worldLandmarks![LM.LEFT_ANKLE]!)
      : angleBetweenPoints(lHip, lKnee, lAnkle);
    const rKneeAngle = hasWorld
      ? angleBetween3D(worldLandmarks![LM.RIGHT_HIP]!, worldLandmarks![LM.RIGHT_KNEE]!, worldLandmarks![LM.RIGHT_ANKLE]!)
      : angleBetweenPoints(rHip, rKnee, rAnkle);
    const trunkLean = hasWorld
      ? angleFromVertical3D(
          worldLandmarks![SIDE_CHAINS[shBest.side].shoulder]!,
          worldLandmarks![SIDE_CHAINS[shBest.side].hip]!,
        )
      : angleFromVertical(shoulder, hipMid);
    const currentLegLen = Math.max(distance2D(lHip, lKnee) + distance2D(lKnee, lAnkle), 1);
    const ankleSplit = Math.abs(lAnkle.x - rAnkle.x);
    const splitRatio = this.legLengthPx ? ankleSplit / this.legLengthPx : 0;

    const standingBilateral =
      lKneeAngle >= 158 && rKneeAngle >= 158 && splitRatio <= 0.30;

    const liveFaults: FormFault[] = [];
    const highlighted = new Set<number>();
    let repEvent: RepEvent | null = null;
    let voiceCue: VoiceCueRequest | null = null;
    let cueBanner = 'READY';
    let subCue = `L: ${this.leftReps}  R: ${this.rightReps}`;

    let frontKneeAngle = Math.min(lKneeAngle, rKneeAngle);
    let rearKneeAngle = Math.max(lKneeAngle, rKneeAngle);

    if (this.phase === 'SETUP') {
      if (lKneeAngle >= 158 && rKneeAngle >= 158 && ankleSplit / currentLegLen <= 0.32) {
        if (this.setupStableSinceMs === null) this.setupStableSinceMs = timestampMs;
        this.baselineLeftAnkleX =
          this.baselineLeftAnkleX === null
            ? lAnkle.x
            : this.baselineLeftAnkleX * 0.7 + lAnkle.x * 0.3;
        this.baselineRightAnkleX =
          this.baselineRightAnkleX === null
            ? rAnkle.x
            : this.baselineRightAnkleX * 0.7 + rAnkle.x * 0.3;
        this.legLengthPx =
          this.legLengthPx === null
            ? currentLegLen
            : this.legLengthPx * 0.7 + currentLegLen * 0.3;

        if (timestampMs - this.setupStableSinceMs >= 450) {
          this.phase = 'LOCKOUT';
          cueBanner = 'READY — STEP BACK';
          subCue = `L: ${this.leftReps}  R: ${this.rightReps}`;
          voiceCue = {
            key: 'ready',
            priority: 'setup',
            text: 'Ready. Begin reverse lunges.',
          };
        } else {
          cueBanner = 'STAND STILL — CALIBRATING';
          subCue = 'Feet together side-by-side';
        }
      } else {
        this.setupStableSinceMs = null;
        cueBanner = 'STAND TOGETHER TO START';
        subCue = 'Lock both knees upright';
      }
    } else {
      // Determine front leg by which ankle drifted LESS from baseline
      const lMove = Math.abs(lAnkle.x - (this.baselineLeftAnkleX ?? lAnkle.x));
      const rMove = Math.abs(rAnkle.x - (this.baselineRightAnkleX ?? rAnkle.x));
      if (this.phase === 'LOCKOUT') {
        if (splitRatio > 0.25 || lKneeAngle < 150 || rKneeAngle < 150) {
          this.frontLeg = lMove <= rMove ? 'left' : 'right';
          this.baselineFrontHeelY = this.frontLeg === 'left' ? lHeel.y : rHeel.y;
          this.phase = 'ECCENTRIC';
          this.attemptStartMs = timestampMs;
          this.attemptStarted = false;
          this.reachedBottom = false;
          this.minFrontKnee = 180;
          this.minRearKnee = 180;
          this.latchedFaults.clear();
        } else {
          cueBanner = 'STEP BACK INTO LUNGE';
          subCue = `L: ${this.leftReps}  R: ${this.rightReps}`;
        }
      } else {
        if (splitRatio > 0.32) {
          this.frontLeg = lMove <= rMove ? 'left' : 'right';
        }
        frontKneeAngle = this.frontLeg === 'left' ? lKneeAngle : rKneeAngle;
        rearKneeAngle = this.frontLeg === 'left' ? rKneeAngle : lKneeAngle;
        const frontHeel = this.frontLeg === 'left' ? lHeel : rHeel;
        const heelLiftNorm =
          this.baselineFrontHeelY !== null && this.legLengthPx
            ? (this.baselineFrontHeelY - frontHeel.y) / this.legLengthPx
            : 0;

        if (this.attemptStarted || frontKneeAngle < 146) {
          if (trunkLean > 32) {
            const fault: FormFault = {
              code: 'TORSO_COLLAPSE',
              severity: 'major',
              shortBanner: 'NOT COUNTED — STAY UPRIGHT',
              voiceCue: 'Not counted. Keep your torso tall during the lunge.',
              detail: `Torso lean ${Math.round(trunkLean)} deg (max 32 deg)`,
              joints: [SIDE_CHAINS[shBest.side].shoulder, SIDE_CHAINS[shBest.side].hip],
            };
            recordFault(this.latchedFaults, fault);
            liveFaults.push(fault);
            fault.joints.forEach((j) => highlighted.add(j));
          }
          if (heelLiftNorm > 0.04) {
            const fault: FormFault = {
              code: 'FRONT_HEEL_LIFT',
              severity: 'major',
              shortBanner: 'NOT COUNTED — FRONT HEEL FLAT',
              voiceCue: 'Not counted. Press through your flat front heel.',
              detail: `Front heel lift ${(heelLiftNorm * 100).toFixed(1)}% leg length`,
              joints: [this.frontLeg === 'left' ? LM.LEFT_HEEL : LM.RIGHT_HEEL],
            };
            recordFault(this.latchedFaults, fault);
            liveFaults.push(fault);
            fault.joints.forEach((j) => highlighted.add(j));
          }
        }

        if (this.phase === 'ECCENTRIC') {
          this.minFrontKnee = Math.min(this.minFrontKnee, frontKneeAngle);
          this.minRearKnee = Math.min(this.minRearKnee, rearKneeAngle);
          if (frontKneeAngle < 142 && splitRatio > 0.35) this.attemptStarted = true;

          if (frontKneeAngle <= 102 && rearKneeAngle <= 108) {
            this.reachedBottom = true;
            this.phase = 'BOTTOM';
            cueBanner = 'DEPTH HIT — DRIVE UP';
            subCue = `${this.frontLeg.toUpperCase()} leg (${Math.round(frontKneeAngle)}/${Math.round(rearKneeAngle)} deg)`;
          } else if (
            frontKneeAngle > this.minFrontKnee + 12 &&
            this.attemptStarted
          ) {
            this.phase = 'CONCENTRIC';
            cueBanner = 'SHALLOW — DROP BACK KNEE';
            subCue = `Front ${Math.round(this.minFrontKnee)} / Rear ${Math.round(this.minRearKnee)} deg`;
          } else if (standingBilateral) {
            this.phase = 'LOCKOUT';
            this.attemptStarted = false;
            this.latchedFaults.clear();
          } else {
            cueBanner = 'LOWER BACK KNEE';
            subCue = `Front ${Math.round(frontKneeAngle)} deg, rear ${Math.round(rearKneeAngle)} deg`;
          }
        } else if (this.phase === 'BOTTOM') {
          this.minFrontKnee = Math.min(this.minFrontKnee, frontKneeAngle);
          this.minRearKnee = Math.min(this.minRearKnee, rearKneeAngle);
          cueBanner = 'STEP FORWARD TO STAND';
          subCue = `Working ${this.frontLeg.toUpperCase()} leg`;
          if (frontKneeAngle > this.minFrontKnee + 14) {
            this.phase = 'CONCENTRIC';
          }
        } else if (this.phase === 'CONCENTRIC') {
          cueBanner = this.reachedBottom ? 'RETURN TO STANCE' : 'NOT COUNTED — SHALLOW';
          subCue = `L: ${this.leftReps}  R: ${this.rightReps}`;

          if (standingBilateral) {
            const durationMs =
              this.attemptStartMs !== null ? timestampMs - this.attemptStartMs : 0;
            const majorFault = firstMajorFault(this.latchedFaults);

            if (this.attemptStarted && !this.reachedBottom) {
              this._rejectedCount += 1;
              const fault: FormFault = {
                code: 'SHALLOW_LUNGE',
                severity: 'major',
                shortBanner: 'NOT COUNTED — DROP DEEPER',
                voiceCue: 'Not counted. Drop your back knee closer to the floor.',
                detail: `Min front ${Math.round(this.minFrontKnee)} / rear ${Math.round(this.minRearKnee)} deg`,
                joints: [LM.LEFT_KNEE, LM.RIGHT_KNEE],
              };
              repEvent = {
                timestampMs,
                counted: false,
                repNumber: validTotal,
                leg: this.frontLeg,
                fault,
                romSummary: `front ${Math.round(this.minFrontKnee)}, rear ${Math.round(this.minRearKnee)}`,
              };
              cueBanner = fault.shortBanner;
              subCue = fault.detail;
              voiceCue = {
                key: `reject_shallow_${this._rejectedCount}`,
                priority: 'correction',
                text: fault.voiceCue,
              };
            } else if (majorFault) {
              this._rejectedCount += 1;
              repEvent = {
                timestampMs,
                counted: false,
                repNumber: validTotal,
                leg: this.frontLeg,
                fault: majorFault,
                romSummary: `${this.frontLeg} fault ${majorFault.code}`,
              };
              cueBanner = majorFault.shortBanner;
              subCue = majorFault.detail;
              voiceCue = {
                key: `reject_${majorFault.code}_${this._rejectedCount}`,
                priority: 'correction',
                text: majorFault.voiceCue,
              };
            } else if (this.reachedBottom && durationMs >= 700) {
              if (this.frontLeg === 'left') this.leftReps += 1;
              else this.rightReps += 1;
              const newTotal = this.leftReps + this.rightReps;
              repEvent = {
                timestampMs,
                counted: true,
                repNumber: newTotal,
                leg: this.frontLeg,
                romSummary: `${this.frontLeg} knee ${Math.round(this.minFrontKnee)} deg`,
              };
              cueBanner = `COUNTED — ${this.frontLeg.toUpperCase()} (${this.frontLeg === 'left' ? this.leftReps : this.rightReps})`;
              subCue = `L: ${this.leftReps}  R: ${this.rightReps}`;
              voiceCue = {
                key: `rep_${newTotal}`,
                priority: 'rep',
                text: `${this.frontLeg === 'left' ? 'Left' : 'Right'} ${this.frontLeg === 'left' ? this.leftReps : this.rightReps}`,
              };
            }

            if (repEvent) this.lastRepEvent = repEvent;
            this.phase = 'LOCKOUT';
            this.attemptStarted = false;
            this.reachedBottom = false;
            this.attemptStartMs = null;
            this.latchedFaults.clear();
            this.minFrontKnee = 180;
            this.minRearKnee = 180;
          }
        }
      }

      if (liveFaults.length > 0 && !repEvent) {
        cueBanner = liveFaults[0]!.shortBanner;
        subCue = liveFaults[0]!.detail;
      }
    }

    return makeFrame({
      phase: this.phase,
      validReps: this.leftReps + this.rightReps,
      rejectedReps: this._rejectedCount,
      leftReps: this.leftReps,
      rightReps: this.rightReps,
      primaryAngleLabel: 'FRONT KNEE',
      primaryAngleDeg: frontKneeAngle,
      angles: {
        frontKnee: round1(frontKneeAngle),
        rearKnee: round1(rearKneeAngle),
        trunkLean: round1(trunkLean),
      },
      metrics: {
        splitRatio: round2(splitRatio),
        minVisibility: round2(vis.minVis),
      },
      cueBanner,
      subCue,
      activeFaults: liveFaults,
      highlightedJoints: Array.from(highlighted),
      lastRepEvent: repEvent ?? this.lastRepEvent,
      voiceCue,
      detectedSide: 'bilateral',
    });
  }

  private _rejectedCount = 0;
}

function lungePresets(): SimulationPreset[] {
  return [
    {
      id: 'good_right',
      label: 'Sim Right Front',
      description: 'Clean reverse lunge stepping left leg back (front right counted).',
      durationMs: 2900,
      frameAt: (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'left', depth: 1 }),
    },
    {
      id: 'good_left',
      label: 'Sim Left Front',
      description: 'Clean reverse lunge stepping right leg back (front left counted).',
      durationMs: 2900,
      frameAt: (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'right', depth: 1 }),
    },
    {
      id: 'shallow',
      label: 'Sim Shallow Lunge',
      description: 'Back knee stays high — must be rejected.',
      durationMs: 2600,
      frameAt: (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'left', depth: 0.4 }),
    },
    {
      id: 'torso_lean',
      label: 'Sim Torso Lean',
      description: 'Excessive forward torso lean (> 32 deg) — must be rejected.',
      durationMs: 2900,
      frameAt: (t) => buildLungePose({ progress: repWave(t), steppingLeg: 'left', depth: 1, torsoLeanDeg: 42 }),
    },
  ];
}

export const LUNGE_SPEC: CameraExerciseSpec = {
  id: 'reverse_lunge',
  name: 'Reverse Lunge',
  stageLabel: 'Stage 2',
  cameraAngle: 'Pure side view',
  cameraHeight: 'Hip height',
  cameraDistance: '2.2 - 2.6 m (step back space behind you)',
  orientationHint: 'Stand sideways with clear floor space behind you so both legs remain inside frame at the bottom.',
  leadByExampleSteps: [
    'Start standing upright with feet side-by-side.',
    'Step one foot smoothly backward and lower straight down.',
    'Reach <= 102 deg front knee and <= 108 deg rear knee with upright torso (<= 32 deg).',
    'Drive through your flat front heel back to standing side-by-side.',
  ],
  countedRules: [
    'Front knee <= 102 deg and rear knee <= 108 deg',
    'Upright torso (lean <= 32 deg)',
    'Front heel stays planted on floor',
    'Counts separately per front leg (target 8 per leg)',
  ],
  rejectedRules: [
    'Shallow split squat without dropping rear knee',
    'Forward torso fold (> 32 deg)',
    'Front heel peeling up off the floor',
  ],
  unjudgedDisclosure:
    'If legs overlap visually in pure side view, wear contrasting socks/shoes or keep the camera perpendicular to your path. Front knee inward cave is self-checked.',
  recommendedFacing: 'user',
  demoCycleMs: 3200,
  demoViewBoxNote: 'Side view reverse lunge (counts L / R)',
  perLeg: true,
  createAnalyzer: () => new ReverseLungeAnalyzer(),
  getSimulationPresets: lungePresets,
};
