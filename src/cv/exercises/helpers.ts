import type {
  FormFault,
  FrameAnalysis,
  RepEvent,
  RepPhase,
  VoiceCueRequest,
} from '../types';

export class OcclusionGate {
  private occludedSinceMs: number | null = null;
  private paused = false;

  constructor(private readonly pauseAfterMs = 180) {}

  reset(): void {
    this.occludedSinceMs = null;
    this.paused = false;
  }

  /**
   * Returns true if the analyzer should pause due to hidden/out-of-bounds landmarks.
   * Brief single-frame flickers (< pauseAfterMs) do not interrupt counting.
   */
  update(isVisible: boolean, timestampMs: number): boolean {
    if (isVisible) {
      this.occludedSinceMs = null;
      this.paused = false;
      return false;
    }
    if (this.occludedSinceMs === null) {
      this.occludedSinceMs = timestampMs;
    }
    if (timestampMs - this.occludedSinceMs >= this.pauseAfterMs) {
      this.paused = true;
    }
    return this.paused;
  }

  isPaused(): boolean {
    return this.paused;
  }
}

export function createPausedFrame(params: {
  validReps: number;
  rejectedReps: number;
  leftReps?: number;
  rightReps?: number;
  primaryAngleLabel: string;
  minVis: number;
  allInBounds: boolean;
  detectedSide: 'left' | 'right' | 'bilateral';
  cueText?: string;
}): FrameAnalysis {
  const detail = !params.allInBounds
    ? 'Step back so full body stays inside frame'
    : 'Required joints hidden — adjust camera position';
  return {
    phase: 'PAUSED_OCCLUDED',
    validReps: params.validReps,
    rejectedReps: params.rejectedReps,
    ...(params.leftReps !== undefined ? { leftReps: params.leftReps } : {}),
    ...(params.rightReps !== undefined ? { rightReps: params.rightReps } : {}),
    primaryAngleLabel: params.primaryAngleLabel,
    primaryAngleDeg: 0,
    angles: {},
    metrics: { minVisibility: Number(params.minVis.toFixed(2)) },
    cueBanner: 'PAUSED — STEP IN FRAME',
    subCue: params.cueText ?? detail,
    activeFaults: [],
    highlightedJoints: [],
    lastRepEvent: null,
    voiceCue: {
      key: 'occluded',
      priority: 'setup',
      text: 'Paused. Step fully into frame.',
    },
    detectedSide: params.detectedSide,
  };
}

export function recordFault(map: Map<string, FormFault>, fault: FormFault): void {
  if (!map.has(fault.code)) {
    map.set(fault.code, fault);
  }
}

export function firstMajorFault(
  map: Map<string, FormFault>,
): FormFault | undefined {
  for (const fault of map.values()) {
    if (fault.severity === 'major') return fault;
  }
  return undefined;
}

export function makeFrame(params: {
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
  activeFaults?: FormFault[];
  highlightedJoints?: number[];
  lastRepEvent?: RepEvent | null;
  voiceCue?: VoiceCueRequest | null;
  detectedSide: 'left' | 'right' | 'bilateral';
}): FrameAnalysis {
  return {
    phase: params.phase,
    validReps: params.validReps,
    rejectedReps: params.rejectedReps,
    ...(params.leftReps !== undefined ? { leftReps: params.leftReps } : {}),
    ...(params.rightReps !== undefined ? { rightReps: params.rightReps } : {}),
    primaryAngleLabel: params.primaryAngleLabel,
    primaryAngleDeg: Math.round(params.primaryAngleDeg),
    angles: params.angles,
    metrics: params.metrics,
    cueBanner: params.cueBanner,
    subCue: params.subCue,
    activeFaults: params.activeFaults ?? [],
    highlightedJoints: params.highlightedJoints ?? [],
    lastRepEvent: params.lastRepEvent ?? null,
    voiceCue: params.voiceCue ?? null,
    detectedSide: params.detectedSide,
  };
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}
