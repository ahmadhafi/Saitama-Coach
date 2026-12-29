import { resolveAppBaseUrl } from '../utils/baseUrl';
import type {
  BodyMeasurementEntry,
  DailyWellnessLog,
  DayLog,
  PartnerNudge,
  RunLog,
  UserProfile,
  WeightEntry,
  WorkoutHistoryEntry,
} from '../domain/types';
import type { CoachStore } from './db';

const TOKEN_STORAGE_KEY = 'saitama_auth_token_v2';
const USER_STORAGE_KEY = 'saitama_auth_user_v2';
const LOCAL_OWNER_KEY = 'saitama_local_owner_v2';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  isAdmin?: boolean;
}

export interface AdminUserRow extends AuthUser {
  pending: boolean;
  createdAtISO?: string;
}

export interface PartnerProgressSummary {
  id: string;
  username: string;
  displayName: string;
  isCurrentUser: boolean;
  totalWorkouts: number;
  workoutsThisWeek: number;
  weeklyGoalDays: number;
  currentStreakDays: number;
  totalKcal: number;
  totalMinutes: number;
  totalRunKm: number;
  longestRunKm: number;
  bestPushups: number;
  bestSquats: number;
  bestSitups: number;
  goalReadinessPct: number;
  lastWorkoutTitle: string | null;
  lastActiveDateISO: string | null;
  updatedAtISO: string | null;
}

export interface TeamProgressSummary {
  memberCount: number;
  combinedWorkouts: number;
  combinedWorkoutsThisWeek: number;
  combinedRunKm: number;
  combinedKcal: number;
  combinedMinutes: number;
}

export interface LeaderboardResponse {
  todayISO: string;
  team: TeamProgressSummary;
  members: PartnerProgressSummary[];
  nudges?: PartnerNudge[];
}

export interface SyncServerStatus {
  available: boolean;
  hasUsers: boolean;
  userCount: number;
  signedIn: boolean;
  user: AuthUser | null;
  lastSyncedISO: string | null;
  lastError: string | null;
}

export interface SyncedStatePayload {
  profile: UserProfile | null;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  weightLogs?: WeightEntry[];
  workoutHistory?: WorkoutHistoryEntry[];
  wellnessLogs?: Record<string, DailyWellnessLog>;
  measurements?: BodyMeasurementEntry[];
  updatedAtISO?: string;
}

/**
 * Pure merge helper ensuring phone + laptop never overwrite each other's newer records
 * for the same signed-in user.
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

  const wellnessLogs: Record<string, DailyWellnessLog> = { ...(local.wellnessLogs ?? {}) };
  for (const [dateISO, rW] of Object.entries(remote.wellnessLogs ?? {})) {
    const lW = wellnessLogs[dateISO];
    if (!lW || (rW.updatedAtISO || '') >= (lW.updatedAtISO || '')) {
      wellnessLogs[dateISO] = rW;
    }
  }

  const measMap = new Map<string, BodyMeasurementEntry>();
  for (const m of local.measurements ?? []) measMap.set(m.dateISO, m);
  for (const m of remote.measurements ?? []) {
    const prev = measMap.get(m.dateISO);
    if (!prev || (m.updatedAtISO || '') >= (prev.updatedAtISO || '')) {
      measMap.set(m.dateISO, m);
    }
  }

  const localTs = local.profile?.updatedAtISO || '';
  const remoteTs = remote.profile?.updatedAtISO || '';
  const baseProfile =
    remote.profile && (!local.profile || remoteTs >= localTs)
      ? remote.profile
      : local.profile ?? remote.profile;

  let mergedProfile = baseProfile;
  if (local.profile && remote.profile && mergedProfile) {
    const challengeProgress: Record<string, number> = {
      ...(local.profile.challengeProgress ?? {}),
    };
    for (const [cid, day] of Object.entries(remote.profile.challengeProgress ?? {})) {
      challengeProgress[cid] = Math.max(challengeProgress[cid] ?? 1, day);
    }
    const customMap = new Map<string, NonNullable<UserProfile['customPrograms']>[number]>();
    for (const cp of local.profile.customPrograms ?? []) customMap.set(cp.id, cp);
    for (const cp of remote.profile.customPrograms ?? []) {
      const prev = customMap.get(cp.id);
      if (!prev || (cp.updatedAtISO || cp.createdAtISO || '') >= (prev.updatedAtISO || prev.createdAtISO || '')) {
        customMap.set(cp.id, cp);
      }
    }
    mergedProfile = {
      ...mergedProfile,
      challengeProgress,
      customPrograms: Array.from(customMap.values()),
    };
  }

  return {
    profile: mergedProfile,
    dayLogs,
    runs: Array.from(runMap.values()).sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    weightLogs: Array.from(weightMap.values()).sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
    workoutHistory: Array.from(historyMap.values()).sort((a, b) =>
      b.createdAtISO.localeCompare(a.createdAtISO),
    ),
    wellnessLogs,
    measurements: Array.from(measMap.values()).sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    ...(remote.updatedAtISO ? { updatedAtISO: remote.updatedAtISO } : {}),
  };
}

const API_MODE_STORAGE_KEY = 'saitama_api_mode_v1';

export class SyncClient {
  private status: SyncServerStatus = {
    available: false,
    hasUsers: false,
    userCount: 0,
    signedIn: false,
    user: null,
    lastSyncedISO: null,
    lastError: null,
  };
  private deletedRunIds: string[] = [];
  private apiMode: 'node' | 'php' = this.readSavedApiMode();

  constructor() {
    this.status.user = this.getStoredUser();
    this.status.signedIn = Boolean(this.getToken() && this.status.user);
  }

  private readSavedApiMode(): 'node' | 'php' {
    try {
      const saved = localStorage.getItem(API_MODE_STORAGE_KEY);
      if (saved === 'php' || saved === 'node') return saved;
    } catch {
      // Ignore
    }
    return 'php';
  }

  private saveApiMode(mode: 'node' | 'php'): void {
    this.apiMode = mode;
    try {
      localStorage.setItem(API_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore
    }
  }

  private apiUrl(pathSuffix: string, mode: 'node' | 'php' = this.apiMode): string {
    const base = resolveAppBaseUrl();
    const clean = pathSuffix.replace(/^\/+/, '');
    if (mode === 'php') {
      const qIdx = clean.indexOf('?');
      if (qIdx !== -1) {
        const route = clean.slice(0, qIdx);
        const query = clean.slice(qIdx + 1);
        return `${base}api/index.php?route=${encodeURIComponent(route)}&${query}`;
      }
      return `${base}api/index.php?route=${encodeURIComponent(clean)}`;
    }
    return `${base}api/${clean}`;
  }

  private async probeHealth(mode: 'node' | 'php'): Promise<{
    ok: boolean;
    hasUsers: boolean;
    userCount: number;
  } | null> {
    try {
      const res = await fetch(this.apiUrl('health', mode), { cache: 'no-store' });
      if (!res.ok) return null;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return null;
      const data = (await res.json()) as {
        ok?: boolean;
        hasUsers?: boolean;
        userCount?: number;
      };
      if (!data.ok) return null;
      return {
        ok: true,
        hasUsers: Boolean(data.hasUsers),
        userCount: Number(data.userCount ?? 0),
      };
    } catch {
      return null;
    }
  }

  private getToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private getStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthUser;
      return parsed && parsed.id && parsed.username ? parsed : null;
    } catch {
      return null;
    }
  }

  private getLocalOwnerId(): string | null {
    try {
      return localStorage.getItem(LOCAL_OWNER_KEY);
    } catch {
      return null;
    }
  }

  private setLocalOwnerId(userId: string | null): void {
    try {
      if (userId) localStorage.setItem(LOCAL_OWNER_KEY, userId);
      else localStorage.removeItem(LOCAL_OWNER_KEY);
    } catch {
      // Ignore
    }
  }

  private setSession(token: string | null, user: AuthUser | null): void {
    try {
      if (token && user) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore private browsing restrictions
    }
    this.status.user = user;
    this.status.signedIn = Boolean(token && user);
  }

  getStatus(): SyncServerStatus {
    return { ...this.status, user: this.status.user ? { ...this.status.user } : null };
  }

  markRunDeleted(id: string): void {
    if (!this.deletedRunIds.includes(id)) {
      this.deletedRunIds.push(id);
    }
  }

  async checkHealth(): Promise<SyncServerStatus> {
    const primary: 'node' | 'php' = this.apiMode;
    const secondary: 'node' | 'php' = primary === 'php' ? 'node' : 'php';

    let health = await this.probeHealth(primary);
    if (health) {
      this.saveApiMode(primary);
    } else {
      health = await this.probeHealth(secondary);
      if (health) this.saveApiMode(secondary);
    }

    if (!health) {
      this.status.available = false;
      return this.getStatus();
    }

    this.status.available = true;
    this.status.hasUsers = health.hasUsers;
    this.status.userCount = health.userCount;

    try {
      // Verify existing session token if present
      const token = this.getToken();
      if (token) {
        const meRes = await fetch(this.apiUrl('auth/me'), {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (meRes.ok) {
          const meData = (await meRes.json()) as { ok?: boolean; user?: AuthUser };
          if (meData.user) {
            this.setSession(token, meData.user);
            this.status.lastError = null;
          }
        } else if (meRes.status === 401) {
          this.setSession(null, null);
        }
      }
      return this.getStatus();
    } catch {
      return this.getStatus();
    }
  }

  async register(
    username: string,
    displayName: string,
    email: string,
    password: string,
    store: CoachStore,
  ): Promise<{ ok: boolean; error?: string; pending?: boolean }> {
    try {
      const res = await fetch(this.apiUrl('auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, displayName, email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        user?: AuthUser;
        error?: string;
        pending?: boolean;
      };
      if (res.ok && data.pending) return { ok: true, pending: true };
      if (!res.ok || !data.token || !data.user) {
        return { ok: false, error: data.error ?? 'Could not create account.' };
      }
      const prevOwner = this.getLocalOwnerId();
      if (prevOwner && prevOwner !== data.user.id) {
        await store.clearAllState();
      }
      this.setSession(data.token, data.user);
      this.setLocalOwnerId(data.user.id);
      this.status.available = true;
      this.status.hasUsers = true;
      this.status.userCount = Math.max(1, this.status.userCount + 1);
      this.status.lastError = null;
      await this.pullAndMerge(store);
      await this.pushNow(store);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  }

  async updateEmail(email: string): Promise<{ ok: boolean; error?: string }> {
    const token = this.getToken();
    if (!token) return { ok: false, error: 'Not signed in.' };
    try {
      const res = await fetch(this.apiUrl('auth/email'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error ?? 'Failed to save email.' };
      }
      this.setSession(token, data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  }

  async requestPasswordReset(identifier: string): Promise<{ ok: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(this.apiUrl('auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Failed to send recovery code.' };
      }
      return { ok: true, ...(data.message ? { message: data.message } : {}) };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  }

  async confirmPasswordReset(
    identifier: string,
    code: string,
    newPassword: string,
  ): Promise<{ ok: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(this.apiUrl('auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, code, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Invalid code or expired.' };
      }
      return { ok: true, ...(data.message ? { message: data.message } : {}) };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  }

  async login(
    username: string,
    password: string,
    store: CoachStore,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(this.apiUrl('auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        return { ok: false, error: data.error ?? 'Invalid username or password.' };
      }

      // If switching to a different account on this device, clear previous user's local IndexedDB first
      const prevOwner = this.getLocalOwnerId();
      const switchedAccount = prevOwner !== data.user.id;
      if (switchedAccount) {
        await store.clearAllState();
      }

      this.setSession(data.token, data.user);
      this.setLocalOwnerId(data.user.id);
      this.status.available = true;
      this.status.lastError = null;

      await this.pullAndMerge(store);
      if (!switchedAccount) {
        await this.pushNow(store);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  }

  async signOut(store?: CoachStore): Promise<void> {
    this.setSession(null, null);
    this.setLocalOwnerId(null);
    this.status.lastSyncedISO = null;
    if (store) {
      await store.clearAllState();
    }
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
        this.setSession(null, null);
        this.status.lastError = 'Session expired — sign in again to sync.';
        return false;
      }
      if (!res.ok) return false;
      const data = (await res.json()) as { ok?: boolean; state?: SyncedStatePayload | null };
      if (!data.state) return true;

      const [
        localProfile,
        localDayLogs,
        localRuns,
        localWeights,
        localHistory,
        localWellness,
        localMeasurements,
      ] = await Promise.all([
        store.getProfile(),
        store.getAllDayLogs(),
        store.getAllRuns(),
        store.getAllWeights(),
        store.getAllHistory(),
        store.getAllWellness(),
        store.getAllMeasurements(),
      ]);
      const merged = mergeClientState(
        {
          profile: localProfile,
          dayLogs: localDayLogs,
          runs: localRuns,
          weightLogs: localWeights,
          workoutHistory: localHistory,
          wellnessLogs: localWellness,
          measurements: localMeasurements,
        },
        data.state,
      );
      await store.importAllState(merged);
      if (this.status.user) this.setLocalOwnerId(this.status.user.id);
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
      const [profile, dayLogs, runs, weightLogs, workoutHistory, wellnessLogs, measurements] =
        await Promise.all([
          store.getProfile(),
          store.getAllDayLogs(),
          store.getAllRuns(),
          store.getAllWeights(),
          store.getAllHistory(),
          store.getAllWellness(),
          store.getAllMeasurements(),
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
          wellnessLogs,
          measurements,
          deletedRunIds: this.deletedRunIds,
        }),
      });
      if (res.status === 401) {
        this.setSession(null, null);
        this.status.lastError = 'Session expired — sign in again to sync.';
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

  private authHeaders(): Record<string, string> {
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${this.getToken() ?? ''}` };
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<{ ok: boolean; error?: string }> {
    return this.postJson('auth/password', { oldPassword, newPassword });
  }

  async sendPartnerNudge(
    toUserId: string,
    message: string,
    emoji = 'GO',
  ): Promise<{ ok: boolean; error?: string }> {
    return this.postJson('nudge', { toUserId, message, emoji });
  }

  async fetchAiVisionStatus(): Promise<{
    ok: boolean;
    configured: boolean;
    model?: string;
    isAdmin?: boolean;
  }> {
    if (!this.status.available || !this.getToken()) {
      return { ok: false, configured: false };
    }
    try {
      const res = await fetch(this.apiUrl('ai/status'), {
        headers: this.authHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) return { ok: false, configured: false };
      return (await res.json()) as {
        ok: boolean;
        configured: boolean;
        model?: string;
        isAdmin?: boolean;
      };
    } catch {
      return { ok: false, configured: false };
    }
  }

  async adminSaveAiConfig(
    geminiApiKey: string,
    model = 'gemini-2.5-flash',
  ): Promise<{ ok: boolean; configured?: boolean; error?: string }> {
    return this.postJson('admin/ai-config', { geminiApiKey, model });
  }

  async analyzeFoodPhoto(
    imageBase64: string,
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
    lang: 'id' | 'en' = 'id',
  ): Promise<FoodVisionAnalysisResponse> {
    if (!this.status.available || !this.getToken()) {
      return {
        ok: false,
        code: 'OFFLINE_OR_GUEST',
        error: lang === 'id'
          ? 'Masuk akun online agar foto makanan dapat dianalisis langsung oleh AI Vision.'
          : 'Sign in online so live food photos can be analyzed by AI Vision.',
      };
    }
    try {
      const res = await fetch(this.apiUrl('food/analyze'), {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({ imageBase64, mimeType, lang }),
      });
      const data = (await res.json()) as FoodVisionAnalysisResponse;
      return data;
    } catch {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        error: lang === 'id'
          ? 'Tidak dapat terhubung ke server AI Vision. Cek koneksi internet.'
          : 'Could not reach AI Vision server. Check your connection.',
      };
    }
  }

  async adminListUsers(): Promise<AdminUserRow[] | null> {
    try {
      const res = await fetch(this.apiUrl('admin/users'), {
        headers: this.authHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { users?: AdminUserRow[] };
      return data.users ?? null;
    } catch {
      return null;
    }
  }

  async adminAction(
    action: 'approve' | 'reject' | 'update',
    body: { id: string; username?: string; displayName?: string; newPassword?: string },
  ): Promise<{ ok: boolean; error?: string }> {
    return this.postJson(`admin/${action}`, body);
  }

  private async postJson(path: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(this.apiUrl(path), {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string; token?: string };
      if (res.ok && data.token && this.status.user) {
        this.setSession(data.token, this.status.user);
      }
      return res.ok ? { ok: true } : { ok: false, error: data.error ?? 'Request failed.' };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  }

  async fetchLeaderboard(todayISO: string): Promise<LeaderboardResponse | null> {
    const token = this.getToken();
    if (!this.status.available || !token) return null;
    try {
      const res = await fetch(
        this.apiUrl(`leaderboard?today=${encodeURIComponent(todayISO)}`),
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as LeaderboardResponse & { ok?: boolean };
      if (!data.ok || !Array.isArray(data.members)) return null;
      return {
        todayISO: data.todayISO,
        team: data.team,
        members: data.members,
        nudges: Array.isArray(data.nudges) ? data.nudges : [],
      };
    } catch {
      return null;
    }
  }
}

export interface FoodVisionDetectedItem {
  name: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  box_2d: [number, number, number, number] | null;
}

export interface FoodVisionAnalysisResponse {
  ok: boolean;
  code?: string;
  error?: string;
  provider?: 'gemini_vision' | 'local_vision';
  model?: string;
  isFood?: boolean;
  dishName?: string;
  confidencePct?: number;
  totalKcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  notes?: string;
  items?: FoodVisionDetectedItem[];
}
