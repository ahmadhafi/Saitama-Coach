import { createDefaultProfile } from '../domain/exercises';
import type { DayLog, RunLog, UserProfile } from '../domain/types';

const DB_NAME = 'saitama_coach_db';
const DB_VERSION = 1;

const STORE_PROFILE = 'profile';
const STORE_DAY_LOGS = 'dayLogs';
const STORE_RUNS = 'runs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROFILE)) {
        db.createObjectStore(STORE_PROFILE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DAY_LOGS)) {
        db.createObjectStore(STORE_DAY_LOGS, { keyPath: 'dateISO' });
      }
      if (!db.objectStoreNames.contains(STORE_RUNS)) {
        db.createObjectStore(STORE_RUNS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

export class CoachStore {
  private db: IDBDatabase | null = null;
  private memoryFallback = false;
  private memProfile: UserProfile = createDefaultProfile();
  private memDayLogs = new Map<string, DayLog>();
  private memRuns = new Map<string, RunLog>();

  async init(): Promise<void> {
    if (typeof indexedDB === 'undefined') {
      this.memoryFallback = true;
      return;
    }
    try {
      this.db = await openDb();
    } catch {
      this.memoryFallback = true;
    }
  }

  async getProfile(): Promise<UserProfile> {
    if (this.memoryFallback || !this.db) return structuredClone(this.memProfile);
    const tx = this.db.transaction(STORE_PROFILE, 'readonly');
    const stored = await reqToPromise(tx.objectStore(STORE_PROFILE).get('default') as IDBRequest<UserProfile | undefined>);
    if (!stored) {
      const def = createDefaultProfile();
      await this.saveProfile(def);
      return def;
    }
    // Merge defaults for forward compatibility
    const def = createDefaultProfile();
    return {
      ...def,
      ...stored,
      reducedMode: { ...def.reducedMode, ...(stored.reducedMode ?? {}) },
      workingWeightsKg: { ...def.workingWeightsKg, ...(stored.workingWeightsKg ?? {}) },
    };
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memProfile = structuredClone(profile);
      return;
    }
    const tx = this.db.transaction(STORE_PROFILE, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_PROFILE).put(profile));
  }

  async getAllDayLogs(): Promise<Record<string, DayLog>> {
    if (this.memoryFallback || !this.db) {
      return Object.fromEntries(Array.from(this.memDayLogs.entries()).map(([k, v]) => [k, structuredClone(v)]));
    }
    const tx = this.db.transaction(STORE_DAY_LOGS, 'readonly');
    const rows = await reqToPromise(tx.objectStore(STORE_DAY_LOGS).getAll() as IDBRequest<DayLog[]>);
    const map: Record<string, DayLog> = {};
    for (const row of rows) map[row.dateISO] = row;
    return map;
  }

  async saveDayLog(log: DayLog): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memDayLogs.set(log.dateISO, structuredClone(log));
      return;
    }
    const tx = this.db.transaction(STORE_DAY_LOGS, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_DAY_LOGS).put(log));
  }

  async getAllRuns(): Promise<RunLog[]> {
    if (this.memoryFallback || !this.db) {
      return Array.from(this.memRuns.values())
        .map((r) => structuredClone(r))
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
    }
    const tx = this.db.transaction(STORE_RUNS, 'readonly');
    const rows = await reqToPromise(tx.objectStore(STORE_RUNS).getAll() as IDBRequest<RunLog[]>);
    return rows.sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }

  async saveRun(run: RunLog): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memRuns.set(run.id, structuredClone(run));
      return;
    }
    const tx = this.db.transaction(STORE_RUNS, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_RUNS).put(run));
  }

  async deleteRun(id: string): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memRuns.delete(id);
      return;
    }
    const tx = this.db.transaction(STORE_RUNS, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_RUNS).delete(id));
  }

  async exportAllJson(): Promise<string> {
    const [profile, dayLogs, runs] = await Promise.all([
      this.getProfile(),
      this.getAllDayLogs(),
      this.getAllRuns(),
    ]);
    return JSON.stringify({ exportedAt: new Date().toISOString(), profile, dayLogs, runs }, null, 2);
  }

  async importAllState(payload: {
    profile?: UserProfile | null;
    dayLogs?: Record<string, DayLog> | null;
    runs?: RunLog[] | null;
  }): Promise<void> {
    if (payload.profile) {
      await this.saveProfile(payload.profile);
    }
    if (payload.dayLogs) {
      for (const log of Object.values(payload.dayLogs)) {
        await this.saveDayLog(log);
      }
    }
    if (Array.isArray(payload.runs)) {
      for (const run of payload.runs) {
        await this.saveRun(run);
      }
    }
  }
}
