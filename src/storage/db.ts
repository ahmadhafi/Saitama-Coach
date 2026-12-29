import { createDefaultProfile } from '../domain/exercises';
import type {
  BodyMeasurementEntry,
  DailyWellnessLog,
  DayLog,
  RunLog,
  UserProfile,
  WeightEntry,
  WorkoutHistoryEntry,
} from '../domain/types';

const DB_NAME = 'saitama_coach_db';
const DB_VERSION = 3;

const STORE_PROFILE = 'profile';
const STORE_DAY_LOGS = 'dayLogs';
const STORE_RUNS = 'runs';
const STORE_WEIGHTS = 'weightLogs';
const STORE_HISTORY = 'workoutHistory';
const STORE_WELLNESS = 'wellnessLogs';
const STORE_MEASUREMENTS = 'measurements';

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
      if (!db.objectStoreNames.contains(STORE_WEIGHTS)) {
        db.createObjectStore(STORE_WEIGHTS, { keyPath: 'dateISO' });
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_WELLNESS)) {
        db.createObjectStore(STORE_WELLNESS, { keyPath: 'dateISO' });
      }
      if (!db.objectStoreNames.contains(STORE_MEASUREMENTS)) {
        db.createObjectStore(STORE_MEASUREMENTS, { keyPath: 'dateISO' });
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
  private memWeights = new Map<string, WeightEntry>();
  private memHistory = new Map<string, WorkoutHistoryEntry>();
  private memWellness = new Map<string, DailyWellnessLog>();
  private memMeasurements = new Map<string, BodyMeasurementEntry>();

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
    const stored = await reqToPromise(
      tx.objectStore(STORE_PROFILE).get('default') as IDBRequest<UserProfile | undefined>,
    );
    if (!stored) {
      const def = createDefaultProfile();
      await this.saveProfile(def);
      return def;
    }
    const def = createDefaultProfile();
    return {
      ...def,
      ...stored,
      reducedMode: { ...def.reducedMode, ...(stored.reducedMode ?? {}) },
      workingWeightsKg: { ...def.workingWeightsKg, ...(stored.workingWeightsKg ?? {}) },
      challengeProgress: { ...(def.challengeProgress ?? {}), ...(stored.challengeProgress ?? {}) },
    };
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const stamped: UserProfile = {
      ...profile,
      updatedAtISO: new Date().toISOString(),
    };
    if (this.memoryFallback || !this.db) {
      this.memProfile = structuredClone(stamped);
      return;
    }
    const tx = this.db.transaction(STORE_PROFILE, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_PROFILE).put(stamped));
  }

  async getAllDayLogs(): Promise<Record<string, DayLog>> {
    if (this.memoryFallback || !this.db) {
      return Object.fromEntries(
        Array.from(this.memDayLogs.entries()).map(([k, v]) => [k, structuredClone(v)]),
      );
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

  async getAllWeights(): Promise<WeightEntry[]> {
    if (this.memoryFallback || !this.db) {
      return Array.from(this.memWeights.values())
        .map((w) => structuredClone(w))
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
    }
    const tx = this.db.transaction(STORE_WEIGHTS, 'readonly');
    const rows = await reqToPromise(
      tx.objectStore(STORE_WEIGHTS).getAll() as IDBRequest<WeightEntry[]>,
    );
    return rows.sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }

  async saveWeight(entry: WeightEntry): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memWeights.set(entry.dateISO, structuredClone(entry));
      return;
    }
    const tx = this.db.transaction(STORE_WEIGHTS, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_WEIGHTS).put(entry));
  }

  async getAllHistory(): Promise<WorkoutHistoryEntry[]> {
    if (this.memoryFallback || !this.db) {
      return Array.from(this.memHistory.values())
        .map((h) => structuredClone(h))
        .sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO));
    }
    const tx = this.db.transaction(STORE_HISTORY, 'readonly');
    const rows = await reqToPromise(
      tx.objectStore(STORE_HISTORY).getAll() as IDBRequest<WorkoutHistoryEntry[]>,
    );
    return rows.sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO));
  }

  async saveHistory(entry: WorkoutHistoryEntry): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memHistory.set(entry.id, structuredClone(entry));
      return;
    }
    const tx = this.db.transaction(STORE_HISTORY, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_HISTORY).put(entry));
  }

  async getAllWellness(): Promise<Record<string, DailyWellnessLog>> {
    if (this.memoryFallback || !this.db) {
      return Object.fromEntries(
        Array.from(this.memWellness.entries()).map(([k, v]) => [k, structuredClone(v)]),
      );
    }
    const tx = this.db.transaction(STORE_WELLNESS, 'readonly');
    const rows = await reqToPromise(
      tx.objectStore(STORE_WELLNESS).getAll() as IDBRequest<DailyWellnessLog[]>,
    );
    const map: Record<string, DailyWellnessLog> = {};
    for (const row of rows) map[row.dateISO] = row;
    return map;
  }

  async saveWellness(entry: DailyWellnessLog): Promise<void> {
    const stamped: DailyWellnessLog = {
      ...entry,
      meals: entry.meals ?? [],
      updatedAtISO: new Date().toISOString(),
    };
    if (this.memoryFallback || !this.db) {
      this.memWellness.set(stamped.dateISO, structuredClone(stamped));
      return;
    }
    const tx = this.db.transaction(STORE_WELLNESS, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_WELLNESS).put(stamped));
  }

  async getAllMeasurements(): Promise<BodyMeasurementEntry[]> {
    if (this.memoryFallback || !this.db) {
      return Array.from(this.memMeasurements.values())
        .map((m) => structuredClone(m))
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
    }
    const tx = this.db.transaction(STORE_MEASUREMENTS, 'readonly');
    const rows = await reqToPromise(
      tx.objectStore(STORE_MEASUREMENTS).getAll() as IDBRequest<BodyMeasurementEntry[]>,
    );
    return rows.sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }

  async saveMeasurement(entry: BodyMeasurementEntry): Promise<void> {
    const stamped: BodyMeasurementEntry = {
      ...entry,
      updatedAtISO: new Date().toISOString(),
    };
    if (this.memoryFallback || !this.db) {
      this.memMeasurements.set(stamped.dateISO, structuredClone(stamped));
      return;
    }
    const tx = this.db.transaction(STORE_MEASUREMENTS, 'readwrite');
    await reqToPromise(tx.objectStore(STORE_MEASUREMENTS).put(stamped));
  }

  async exportAllJson(): Promise<string> {
    const [profile, dayLogs, runs, weightLogs, workoutHistory, wellnessLogs, measurements] =
      await Promise.all([
        this.getProfile(),
        this.getAllDayLogs(),
        this.getAllRuns(),
        this.getAllWeights(),
        this.getAllHistory(),
        this.getAllWellness(),
        this.getAllMeasurements(),
      ]);
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile,
        dayLogs,
        runs,
        weightLogs,
        workoutHistory,
        wellnessLogs,
        measurements,
      },
      null,
      2,
    );
  }

  async clearAllState(): Promise<void> {
    if (this.memoryFallback || !this.db) {
      this.memProfile = createDefaultProfile();
      this.memDayLogs.clear();
      this.memRuns.clear();
      this.memWeights.clear();
      this.memHistory.clear();
      this.memWellness.clear();
      this.memMeasurements.clear();
      return;
    }
    const tx = this.db.transaction(
      [
        STORE_PROFILE,
        STORE_DAY_LOGS,
        STORE_RUNS,
        STORE_WEIGHTS,
        STORE_HISTORY,
        STORE_WELLNESS,
        STORE_MEASUREMENTS,
      ],
      'readwrite',
    );
    await Promise.all([
      reqToPromise(tx.objectStore(STORE_PROFILE).clear()),
      reqToPromise(tx.objectStore(STORE_DAY_LOGS).clear()),
      reqToPromise(tx.objectStore(STORE_RUNS).clear()),
      reqToPromise(tx.objectStore(STORE_WEIGHTS).clear()),
      reqToPromise(tx.objectStore(STORE_HISTORY).clear()),
      reqToPromise(tx.objectStore(STORE_WELLNESS).clear()),
      reqToPromise(tx.objectStore(STORE_MEASUREMENTS).clear()),
    ]);
  }

  async importAllState(payload: {
    profile?: UserProfile | null;
    dayLogs?: Record<string, DayLog> | null;
    runs?: RunLog[] | null;
    weightLogs?: WeightEntry[] | null;
    workoutHistory?: WorkoutHistoryEntry[] | null;
    wellnessLogs?: Record<string, DailyWellnessLog> | null;
    measurements?: BodyMeasurementEntry[] | null;
  }): Promise<void> {
    if (payload.profile) await this.saveProfile(payload.profile);
    if (payload.dayLogs) {
      for (const log of Object.values(payload.dayLogs)) await this.saveDayLog(log);
    }
    if (Array.isArray(payload.runs)) {
      for (const run of payload.runs) await this.saveRun(run);
    }
    if (Array.isArray(payload.weightLogs)) {
      for (const w of payload.weightLogs) await this.saveWeight(w);
    }
    if (Array.isArray(payload.workoutHistory)) {
      for (const h of payload.workoutHistory) await this.saveHistory(h);
    }
    if (payload.wellnessLogs) {
      for (const wl of Object.values(payload.wellnessLogs)) await this.saveWellness(wl);
    }
    if (Array.isArray(payload.measurements)) {
      for (const m of payload.measurements) await this.saveMeasurement(m);
    }
  }
}
