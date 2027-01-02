import type { CameraExerciseId } from '../cv/types';

export type StrengthExerciseId =
  | 'goblet_squat'
  | 'floor_press'
  | 'one_arm_row'
  | 'rdl'
  | 'plank'
  | 'reverse_lunge'
  | 'overhead_press'
  | 'glute_bridge'
  | 'dead_bug';

export type FinisherExerciseId = 'pushup' | 'squat' | 'situp';

export type ExerciseId = StrengthExerciseId | FinisherExerciseId;

export type ThemePreference = 'system' | 'light' | 'dark';

export type DayType = 'strength_a' | 'strength_b' | 'easy_run' | 'quality_run' | 'long_run' | 'rest';

export type DayStatus = 'upcoming' | 'completed' | 'completed_minimum' | 'missed' | 'rest';

export type ReducedReason = 'fasting' | 'illness';

export interface BaselineTest {
  completedDateISO: string;
  maxPushups: number;
  maxSquats: number;
  maxSitups: number;
}

export interface CustomProgramData {
  id: string;
  title: string;
  subtitle: string;
  category: 'Build Muscle' | 'Lose Weight' | 'Full Body';
  bodyFocus: string;
  level: 1 | 2 | 3;
  equipment: 'Dumbbells (<=20 kg)' | 'No Equipment' | 'Mixed';
  restTimerSec: number;
  exercises: Array<{
    id: string;
    name: string;
    mode: 'reps' | 'time';
    targetValue: number;
    sets?: number;
    cameraId?: CameraExerciseId;
    focusAreas: string[];
    instructions: string[];
    kcalEstimate: number;
    section?: 'Warm Up' | 'Training' | 'Cool Down';
  }>;
  createdAtISO: string;
  updatedAtISO?: string;
}

export type BiologicalSex = 'male' | 'female';
export type NutritionGoal = 'cut' | 'maintain' | 'lean_bulk';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type FastingMode = 'none' | 'if_16_8' | 'ramadan';
export type RecoveryMode = 'normal' | 'deload' | 'low_impact_cycle';

export interface UserProfile {
  id: 'default';
  heightCm: number;
  weightKg?: number;
  sex?: BiologicalSex;
  ageYears?: number;
  nutritionGoal?: NutritionGoal;
  activityLevel?: ActivityLevel;
  fastingMode?: FastingMode;
  recoveryMode?: RecoveryMode;
  weeklyGoalDays?: number;
  coupleWeeklyGoal?: number;
  streakFreezesUsedWeekISO?: string;
  challengeProgress?: Record<string, number>;
  customPrograms?: CustomProgramData[];
  language?: 'id' | 'en';
  maxDumbbellKg: number;
  dumbbellIncrementKg: number;
  theme: ThemePreference;
  voiceEnabled: boolean;
  debugOverlayDefault: boolean;
  targetGuideDefault: boolean;
  reminderTimeHHMM: string; // e.g. '06:30'
  reminderMinutesBefore: number;
  reducedMode: {
    active: boolean;
    reason: ReducedReason;
  };
  baseline: BaselineTest | null;
  workingWeightsKg: Record<StrengthExerciseId, number>;
  updatedAtISO?: string;
}

export interface MealLogEntry {
  id: string;
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedAtISO: string;
}

export interface DailyWellnessLog {
  dateISO: string;
  waterMl: number;
  sleepHours?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  soreness?: 1 | 2 | 3 | 4 | 5; // 1 = fresh, 5 = very sore
  mood?: 1 | 2 | 3 | 4 | 5;
  jointPainAreas?: Array<'knee' | 'shoulder' | 'lower_back' | 'wrist'>;
  meals: MealLogEntry[];
  fastingStartISO?: string;
  updatedAtISO: string;
}

export interface BodyMeasurementEntry {
  dateISO: string;
  waistCm: number;
  neckCm: number;
  hipCm?: number;
  armCm?: number;
  chestCm?: number;
  bodyFatPct?: number;
  leanMassKg?: number;
  updatedAtISO: string;
}

export interface PartnerNudge {
  id: string;
  fromUserId: string;
  fromDisplayName: string;
  toUserId: string;
  message: string;
  emoji: string;
  createdAtISO: string;
}

export interface ExerciseCatalogItem {
  id: ExerciseId;
  name: string;
  cameraSupported: boolean;
  cameraId?: CameraExerciseId;
  isIsometric?: boolean;
  perLeg?: boolean;
  weighted?: boolean;
  repRangeMin: number;
  repRangeMax: number;
  defaultSets: number;
  unit: 'reps' | 'seconds' | 'reps/leg';
  manualReason?: string;
  cues: string[];
}

export interface PrescribedExercise {
  exerciseId: ExerciseId;
  name: string;
  sets: number;
  minReps: number;
  maxReps: number;
  unit: 'reps' | 'seconds' | 'reps/leg';
  targetWeightKg: number | null;
  cameraSupported: boolean;
  cameraId?: CameraExerciseId;
  manualReason?: string;
  tempoNote?: string;
  isAtWeightCap?: boolean;
}

export interface PrescribedFinisher {
  exerciseId: FinisherExerciseId;
  name: string;
  totalTargetReps: number;
  suggestedSets: number[];
  cameraId: CameraExerciseId;
}

export interface PrescribedRun {
  runType: 'easy' | 'easy_strides' | 'intervals' | 'tempo' | 'long' | 'goal_test';
  title: string;
  distanceKm: number;
  effortNotes: string;
}

export interface PrescribedDay {
  dateISO: string;
  weekdayIndex: number; // 0=Sun..6=Sat
  planWeek: number; // 1..52 (0 if pre-start)
  calendarWeekIndex: number; // 0-based from 2027-01-04
  phaseName: string;
  isPreStart: boolean;
  isDeload: boolean;
  isReducedMode: boolean;
  reducedReason?: ReducedReason;
  isRepeatedWeek: boolean;
  dayType: DayType;
  title: string;
  summary: string;
  strength: PrescribedExercise[];
  finishers: PrescribedFinisher[];
  run: PrescribedRun | null;
  minimumSessionNote: string;
}

export interface SetLogEntry {
  exerciseId: ExerciseId;
  setIndex: number; // 1-based
  weightKg: number | null;
  targetReps: number;
  actualReps: number;
  goodForm: boolean;
  rejectedReps: number;
  loggedVia: 'camera' | 'manual' | 'timer';
  timestampISO: string;
}

export interface GpxSplit {
  km: number;
  durationSec: number;
  paceSecPerKm: number;
}

export interface RunLog {
  id: string;
  dateISO: string;
  runType: PrescribedRun['runType'];
  prescribedKm: number;
  actualKm: number;
  durationSec: number;
  paceSecPerKm: number;
  elevationGainM: number;
  source: 'manual' | 'gpx';
  splits: GpxSplit[];
  notes: string;
  createdAtISO: string;
}

export interface DayLog {
  dateISO: string;
  planWeek: number;
  dayType: DayType;
  status: Exclude<DayStatus, 'upcoming'>;
  reducedModeUsed: boolean;
  reducedReason?: ReducedReason;
  minimumModeUsed: boolean;
  setLogs: SetLogEntry[];
  runId?: string;
  progressionMessages: string[];
  notes: string;
  updatedAtISO: string;
}

export interface WeekReconcileState {
  mondayISO: string;
  planWeek: number;
  missedTrainingDays: number;
  completedTrainingDays: number;
  minimumDays: number;
  repeatedNextWeek: boolean;
}

export interface WeightEntry {
  dateISO: string;
  weightKg: number;
  updatedAtISO: string;
}

export interface WorkoutHistoryEntry {
  id: string;
  dateISO: string;
  title: string;
  programId: string;
  dayNumber: number;
  durationSec: number;
  kcal: number;
  completedExercises: number;
  totalExercises: number;
  cameraValidReps: number;
  cameraRejectedReps: number;
  createdAtISO: string;
  /** Optional backward-compatible wearable telemetry metadata (Phase 08) */
  heartRateAverage?: number;
  heartRateMaximum?: number;
  heartRateMinimum?: number;
  heartRateSource?: string;
  heartRateSampleCount?: number;
  wearableBrand?: string;
  wearableModel?: string;
  wearableConnectionMethod?: string;
}
