import type { VoiceCoach } from '../audio/voiceCoach';
import type {
  BodyMeasurementEntry,
  DailyWellnessLog,
  DayLog,
  PrescribedDay,
  RunLog,
  UserProfile,
  WeekReconcileState,
  WeightEntry,
  WorkoutHistoryEntry,
} from '../domain/types';
import type { WearableManager } from '../services/wearable';
import type { CoachStore } from '../storage/db';
import type { SyncClient } from '../storage/syncClient';

export type RouteId =
  | 'today'
  | 'discover'
  | 'nutrition'
  | 'session'
  | 'practice'
  | 'insights'
  | 'plan'
  | 'runs'
  | 'report'
  | 'settings'
  | 'devices'
  | 'program'
  | 'builder';

export interface AppContext {
  store: CoachStore;
  syncClient: SyncClient;
  voiceCoach: VoiceCoach;
  wearable: WearableManager;
  profile: UserProfile;
  todayISO: string;
  prescribedToday: PrescribedDay;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  weightLogs: WeightEntry[];
  workoutHistory: WorkoutHistoryEntry[];
  wellnessLogs: Record<string, DailyWellnessLog>;
  measurements: BodyMeasurementEntry[];
  weekStates: Map<string, WeekReconcileState>;
  activeMinimumMode: boolean;
  activeProgramId: string | null;
  navigate(route: RouteId): void;
  openProgram(programId: string): void;
  openBuilder(editId?: string): void;
  refreshState(pushToServer?: boolean): Promise<void>;
  setActiveMinimumMode(enabled: boolean): void;
}
