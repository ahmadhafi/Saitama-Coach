import { resolveAppBaseUrl } from '../cv/poseEngine';
import type {
  DayLog,
  RunLog,
  UserProfile,
  WeightEntry,
  WorkoutHistoryEntry,
} from '../domain/types';
import type { CoachStore } from './db';

const TOKEN_STORAGE_KEY = 'saitama_sync_token_v1';

export interface SyncServerStatus {
  available: boolean;
  pinConfigured: boolean;
  signedIn: boolean;
  lastSyncedISO: string | null;
  lastError: string | null;
}

export interface SyncedStatePayload {
  profile: UserProfile | null;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  weightLogs?: WeightEntry[];
  workoutHistory?: WorkoutHistoryEntry[];
  updatedAtISO?: string;
}

/**
 * Pure merge helper ensuring phone + laptop never overwrite each other's newer records.
 */
export function mergeClientState(
  local: SyncedStatePayload,
  remote: SyncedStatePayload,
): SyncedStatePayload {
  const dayLogs: Record<string, DayLog> = { ...local.dayLogs };
  for (const [dateISO, rLog] of Object.entries(remote.dayLogs ?? {})) {
    const lLog = dayLogs[dateISO];
    if (!lLog || (rLog.updatedAtISO || '') >= (lLog.updatedAtISO || '')) {
      dayLogs[dateISO] = rLog;
    }
  }

  const runMap = new Map<string, RunLog>();
  for (const r of local.runs) runMap.set(r.id, r);
  for (const r of remote.runs ?? []) {
    const prev = runMap.get(r.id);
    if (!prev || (r.createdAtISO || '') >= (prev.createdAtISO || '')) {
      runMap.set(r.id, r);
    }
  }

  const weightMap = new Map<string, WeightEntry>();
  for (const w of local.weightLogs ?? []) weightMap.set(w.dateISO, w);
  for (const w of remote.weightLogs ?? []) {
    const prev = weightMap.get(w.dateISO);
    if (!prev || (w.updatedAtISO || '') >= (prev.updatedAtISO || '')) {
      weightMap.set(w.dateISO, w);
    }
  }

  const historyMap = new Map<string, WorkoutHistoryEntry>();
  for (const h of local.workoutHistory ?? []) historyMap.set(h.id, h);
  for (const h of remote.workoutHistory ?? []) historyMap.set(h.id, h);

  return {
    profile: remote.profile ?? local.profile,
    dayLogs,
    runs: Array.from(runMap.values()).sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    weightLogs: Array.from(weightMap.values()).sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
    workoutHistory: Array.from(historyMap.values()).sort((a, b) =>
      b.createdAtISO.localeCompare(a.createdAtISO),
    ),
    ...(remote.updatedAtISO ? { updatedAtISO: remote.updatedAtISO } : {}),
  };
}

export class SyncClient {
  private status: SyncServerStatus = {
    available: false,
    pinConfigured: false,
    signedIn: false,
    lastSyncedISO: null,
    lastError: null,
  };
  private deletedRunIds: string[] = [];

  private apiUrl(pathSuffix: string): string {
    const base = resolveAppBaseUrl();
    return `${base}api/${pathSuffix.replace(/^\/+/, '')}`;
  }

  private getToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private setToken(token: string | null): void {
    try {
      if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
      else localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore private browsing storage restrictions
    }
  }

  getStatus(): SyncServerStatus {
    return { ...this.status };
  }

  markRunDeleted(id: string): void {
    if (!this.deletedRunIds.includes(id)) {
      this.deletedRunIds.push(id);
    }
  }

  async checkHealth(): Promise<SyncServerStatus> {
    try {
      const res = await fetch(this.apiUrl('health'), { cache: 'no-store' });
      if (!res.ok) {
        this.status.available = false;
        return this.getStatus();
      }
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        this.status.available = false;
        return this.getStatus();
      }
      const data = (await res.json()) as {
        ok?: boolean;
        pinConfigured?: boolean;
        updatedAtISO?: string | null;
      };
      this.status.available = Boolean(data.ok);
      this.status.pinConfigured = Boolean(data.pinConfigured);
      this.status.signedIn = Boolean(this.getToken()) && this.status.pinConfigured;
      this.status.lastError = null;
      if (data.updatedAtISO && !this.status.lastSyncedISO) {
        this.status.lastSyncedISO = data.updatedAtISO;
      }
      return this.getStatus();
    } catch {
      this.status.available = false;
      return this.getStatus();
    }
  }

  async setupPin(pin: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(this.apiUrl('auth/setup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error ?? 'Failed to set PIN.' };
      }
      this.setToken(data.token);
      this.status.available = true;
      this.status.pinConfigured = true;
      this.status.signedIn = true;
      this.status.lastError = null;
      return { ok: true };
    } catch {
      return { ok: false, error: 'Sync server unreachable.' };
    }
  }

  async loginPin(pin: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(this.apiUrl('auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error ?? 'Incorrect PIN.' };
      }
      this.setToken(data.token);
      this.status.available = true;
      this.status.pinConfigured = true;
      this.status.signedIn = true;
      this.status.lastError = null;
      return { ok: true };
    } catch {
      return { ok: false, error: 'Sync server unreachable.' };
    }
  }

  signOut(): void {
    this.setToken(null);
    this.status.signedIn = false;
  }

  async pullAndMerge(store: CoachStore): Promise<boolean> {
    const token = this.getToken();
    if (!this.status.available || !token) return false;
    try {
      const res = await fetch(this.apiUrl('state'), {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        this.signOut();
        this.status.lastError = 'PIN session expired — sign in again to sync.';
        return false;
      }
      if (!res.ok) return false;
      const data = (await res.json()) as { ok?: boolean; state?: SyncedStatePayload | null };
      if (!data.state) return true;

      const [localProfile, localDayLogs, localRuns, localWeights, localHistory] =
        await Promise.all([
          store.getProfile(),
          store.getAllDayLogs(),
          store.getAllRuns(),
          store.getAllWeights(),
          store.getAllHistory(),
        ]);
      const merged = mergeClientState(
        {
          profile: localProfile,
          dayLogs: localDayLogs,
          runs: localRuns,
          weightLogs: localWeights,
          workoutHistory: localHistory,
        },
        data.state,
      );
      await store.importAllState(merged);
      this.status.signedIn = true;
      this.status.lastSyncedISO = data.state.updatedAtISO ?? new Date().toISOString();
      this.status.lastError = null;
      return true;
    } catch {
      return false;
    }
  }

  async pushNow(store: CoachStore): Promise<boolean> {
    const token = this.getToken();
    if (!this.status.available || !token) return false;
    try {
      const [profile, dayLogs, runs, weightLogs, workoutHistory] = await Promise.all([
        store.getProfile(),
        store.getAllDayLogs(),
        store.getAllRuns(),
        store.getAllWeights(),
        store.getAllHistory(),
      ]);
      const res = await fetch(this.apiUrl('state'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profile,
          dayLogs,
          runs,
          weightLogs,
          workoutHistory,
          deletedRunIds: this.deletedRunIds,
        }),
      });
      if (res.status === 401) {
        this.signOut();
        this.status.lastError = 'PIN session expired — sign in again to sync.';
        return false;
      }
      if (!res.ok) return false;
      const data = (await res.json()) as {
        ok?: boolean;
        updatedAtISO?: string;
        state?: SyncedStatePayload;
      };
      this.deletedRunIds = [];
      if (data.state) {
        await store.importAllState(data.state);
      }
      this.status.lastSyncedISO = data.updatedAtISO ?? new Date().toISOString();
      this.status.lastError = null;
      return true;
    } catch {
      this.status.lastError = 'Offline — saved locally on this device.';
      return false;
    }
  }
}
