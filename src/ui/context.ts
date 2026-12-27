import type { VoiceCoach } from '../audio/voiceCoach';
import type {
  DayLog,
  PrescribedDay,
  RunLog,
  UserProfile,
  WeekReconcileState,
} from '../domain/types';
import type { CoachStore } from '../storage/db';

export type RouteId = 'today' | 'session' | 'practice' | 'plan' | 'runs' | 'report' | 'settings';

export interface AppContext {
  store: CoachStore;
  voiceCoach: VoiceCoach;
  profile: UserProfile;
  todayISO: string;
  prescribedToday: PrescribedDay;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  weekStates: Map<string, WeekReconcileState>;
  activeMinimumMode: boolean;
  navigate(route: RouteId): void;
  refreshState(): Promise<void>;
  setActiveMinimumMode(enabled: boolean): void;
}
