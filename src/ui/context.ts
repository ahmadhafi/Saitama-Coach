import type { VoiceCoach } from '../audio/voiceCoach';
import type {
  DayLog,
  PrescribedDay,
  RunLog,
  UserProfile,
  WeekReconcileState,
} from '../domain/types';
import type { CoachStore } from '../storage/db';
import type { SyncClient } from '../storage/syncClient';

export type RouteId =
  | 'today'
  | 'session'
  | 'practice'
  | 'insights'
  | 'plan'
  | 'runs'
  | 'report'
  | 'settings';

export interface AppContext {
  store: CoachStore;
  syncClient: SyncClient;
  voiceCoach: VoiceCoach;
  profile: UserProfile;
  todayISO: string;
  prescribedToday: PrescribedDay;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  weekStates: Map<string, WeekReconcileState>;
  activeMinimumMode: boolean;
  navigate(route: RouteId): void;
  refreshState(pushToServer?: boolean): Promise<void>;
  setActiveMinimumMode(enabled: boolean): void;
}
