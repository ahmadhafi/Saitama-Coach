export interface NormalizedLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface Point2D {
  x: number;
  y: number;
  visibility: number;
}

export type RepPhase =
  | 'SETUP'
  | 'LOCKOUT'
  | 'ECCENTRIC'
  | 'BOTTOM'
  | 'CONCENTRIC'
  | 'PAUSED_OCCLUDED';

export type CameraExerciseId =
  | 'squat'
  | 'pushup'
  | 'situp'
  | 'goblet_squat'
  | 'reverse_lunge'
  | 'rdl'
  | 'overhead_press'
  | 'floor_press'
  | 'row'
  | 'curl'
  | 'tricep_ext'
  | 'lateral_raise'
  | 'leg_raise'
  | 'core_hold'
  | 'jumping_jacks'
  | 'high_knees'
  | 'glute_bridge'
  | 'burpee'
  | 'calf_raise'
  | 'wall_sit';

export interface FormFault {
  code: string;
  severity: 'major' | 'warning';
  shortBanner: string;
  voiceCue: string;
  detail: string;
  joints: number[];
}

export interface RepEvent {
  timestampMs: number;
  counted: boolean;
  repNumber: number;
  leg?: 'left' | 'right';
  fault?: FormFault;
  romSummary: string;
}

export interface VoiceCueRequest {
  key: string;
  priority: 'rep' | 'correction' | 'setup';
  text: string;
}

export interface FrameAnalysis {
  phase: RepPhase;
  validReps: number;
  rejectedReps: number;
  leftReps?: number;
  rightReps?: number;
  primaryAngleLabel: string;
  primaryAngleDeg: number;
  angles: Record<string, number>;
  metrics: Record<string, number>;
  cueBanner: string;
  subCue: string;
  activeFaults: FormFault[];
  highlightedJoints: number[];
  lastRepEvent: RepEvent | null;
  voiceCue: VoiceCueRequest | null;
  detectedSide: 'left' | 'right' | 'bilateral';
}

export interface ExerciseAnalyzer {
  readonly id: CameraExerciseId;
  reset(): void;
  update(
    rawLandmarks: ReadonlyArray<NormalizedLandmark> | null,
    timestampMs: number,
    frameWidth: number,
    frameHeight: number,
    worldLandmarks?: ReadonlyArray<NormalizedLandmark> | null,
  ): FrameAnalysis;
}

export interface SimulationPreset {
  id: string;
  label: string;
  description: string;
  durationMs: number;
  frameAt(t: number): NormalizedLandmark[];
}

export interface CameraExerciseSpec {
  id: CameraExerciseId;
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
  recommendedFacing: 'user' | 'environment';
  demoCycleMs: number;
  demoViewBoxNote: string;
  perLeg?: boolean;
  createAnalyzer(): ExerciseAnalyzer;
  getSimulationPresets(): SimulationPreset[];
}
