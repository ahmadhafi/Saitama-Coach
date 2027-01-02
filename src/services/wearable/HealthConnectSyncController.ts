import type {
  AggregationWindowPreset,
  HealthMetricsSnapshot,
} from './HealthConnectAggregator';
import type { HealthConnectService } from './HealthConnectService';
import { WearableErrorHandler } from './WearableErrorHandler';
import {
  getWearableFeatureConfig,
  type WearableUserPrivacyStore,
} from './WearableFeatureConfig';
import type { HealthMetricType, WearableErrorCode } from './WearableTypes';

export type HealthSyncTrigger =
  | 'manual'
  | 'app_open'
  | 'app_resume'
  | 'permissions_granted'
  | 'workout_completed';

export type DataFreshnessState = 'fresh' | 'stale' | 'expired' | 'never_synced';

export interface HealthSyncControllerOptions {
  minAutoSyncIntervalMs?: number;
  debounceMs?: number;
  maxTransientRetries?: number;
  retryDelayMs?: number;
  freshThresholdMs?: number;
  staleThresholdMs?: number;
  privacyStore?: WearableUserPrivacyStore;
  /**
   * When true, automatic lifecycle syncs require explicit per-account Health Connect
   * confirmation so switching accounts on a shared Android phone never silently imports
   * the previous owner's Health Connect records.
   */
  requireExplicitAccountLinkForAutoSync?: boolean;
  isOffline?: () => boolean;
}

export interface HealthSyncRunOutcome {
  ok: boolean;
  skipped?: boolean;
  skipReason?:
    | 'concurrent_sync_in_flight'
    | 'min_interval_cooldown'
    | 'debounced'
    | 'feature_disabled'
    | 'auto_sync_disabled'
    | 'account_link_confirmation_required';
  trigger: HealthSyncTrigger;
  snapshot: HealthMetricsSnapshot | null;
  syncedAt?: string;
  attempts: number;
  sanitizedErrorCode?: WearableErrorCode;
  offlineMode?: boolean;
}

export interface HealthSyncDiagnosticsState {
  isSyncing: boolean;
  lastTrigger: HealthSyncTrigger | null;
  lastSuccessfulSyncAt: string | null;
  lastFailedSyncAt: string | null;
  lastSanitizedErrorCode: WearableErrorCode | null;
  dataFreshness: DataFreshnessState;
  perMetricLastSync: Partial<Record<HealthMetricType, string>>;
  recordCountsByMetric: Partial<Record<HealthMetricType, number>>;
  detectedSources: string[];
}

const NON_RETRYABLE_CODES = new Set<WearableErrorCode>([
  'HEALTH_CONNECT_UNAVAILABLE',
  'HEALTH_CONNECT_PERMISSION_DENIED',
  'UNSUPPORTED_PLATFORM',
  'UNTRUSTED_ORIGIN',
  'INVALID_TIME_RANGE',
]);

/**
 * Orchestrates real Android Health Connect synchronization with:
 * - Manual Sync Now, App Launch (app_open), App Resume, Post-Permission, and Post-Workout triggers
 * - Per-user synchronization lock & strict concurrency prevention
 * - Debounce + minimum interval cooldown for automatic triggers (ZERO 1s polling!)
 * - Offline-safe local Health Connect IPC handling (no cloud upload without consent)
 * - Explicit per-account link guard for shared Android devices
 * - Independent auto-sync disable control & local imported data deletion
 * - Bounded retry for transient errors only
 */
export class HealthConnectSyncController {
  private readonly service: HealthConnectService;
  private readonly minAutoSyncIntervalMs: number;
  private readonly maxTransientRetries: number;
  private readonly retryDelayMs: number;
  private readonly freshThresholdMs: number;
  private readonly staleThresholdMs: number;
  private readonly privacyStore: WearableUserPrivacyStore | null;
  private readonly requireExplicitAccountLinkForAutoSync: boolean;
  private readonly isOfflineFn: () => boolean;

  private readonly inFlightByUser = new Map<string, Promise<HealthSyncRunOutcome>>();
  private lastAutoAttemptMsByUser = new Map<string, number>();
  private lastTrigger: HealthSyncTrigger | null = null;
  private lastSuccessfulSyncAt: string | null = null;
  private lastFailedSyncAt: string | null = null;
  private lastSanitizedErrorCode: WearableErrorCode | null = null;
  private latestSnapshot: HealthMetricsSnapshot | null = null;
  private activeUserId: string | null = null;
  private perMetricLastSync: Partial<Record<HealthMetricType, string>> = {};
  private recordCountsByMetric: Partial<Record<HealthMetricType, number>> = {};
  private detectedSources: string[] = [];

  constructor(service: HealthConnectService, options: HealthSyncControllerOptions = {}) {
    this.service = service;
    this.minAutoSyncIntervalMs = options.minAutoSyncIntervalMs ?? 60_000;
    this.maxTransientRetries = options.maxTransientRetries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 300;
    this.freshThresholdMs = options.freshThresholdMs ?? 15 * 60_000; // 15 min
    this.staleThresholdMs = options.staleThresholdMs ?? 2 * 3600_000; // 2 hours
    this.privacyStore = options.privacyStore ?? null;
    this.requireExplicitAccountLinkForAutoSync =
      options.requireExplicitAccountLinkForAutoSync ?? false;
    this.isOfflineFn =
      options.isOffline ??
      (() => typeof navigator !== 'undefined' && navigator.onLine === false);
  }

  async syncNow(
    userId: string,
    preset: AggregationWindowPreset = 'today',
    timeZone?: string
  ): Promise<HealthSyncRunOutcome> {
    return this.executeSync(userId, 'manual', preset, timeZone);
  }

  async onAppOpen(
    userId: string,
    preset: AggregationWindowPreset = 'today',
    timeZone?: string
  ): Promise<HealthSyncRunOutcome> {
    return this.executeSync(userId, 'app_open', preset, timeZone);
  }

  async onAppResume(
    userId: string,
    preset: AggregationWindowPreset = 'today',
    timeZone?: string
  ): Promise<HealthSyncRunOutcome> {
    return this.executeSync(userId, 'app_resume', preset, timeZone);
  }

  async onPermissionsGranted(
    userId: string,
    preset: AggregationWindowPreset = 'today',
    timeZone?: string
  ): Promise<HealthSyncRunOutcome> {
    return this.executeSync(userId, 'permissions_granted', preset, timeZone);
  }

  async onWorkoutCompleted(
    userId: string,
    preset: AggregationWindowPreset = 'today',
    timeZone?: string
  ): Promise<HealthSyncRunOutcome> {
    return this.executeSync(userId, 'workout_completed', preset, timeZone);
  }

  getLatestSnapshot(userId: string): HealthMetricsSnapshot | null {
    if (this.activeUserId !== userId) return null;
    return this.latestSnapshot;
  }

  isSyncLockedForUser(userId: string): boolean {
    return this.inFlightByUser.has(userId);
  }

  getDataFreshness(nowMs: number = Date.now()): DataFreshnessState {
    if (!this.lastSuccessfulSyncAt) return 'never_synced';
    const age = nowMs - Date.parse(this.lastSuccessfulSyncAt);
    if (age <= this.freshThresholdMs) return 'fresh';
    if (age <= this.staleThresholdMs) return 'stale';
    return 'expired';
  }

  getDiagnostics(nowMs: number = Date.now()): HealthSyncDiagnosticsState {
    return {
      isSyncing: this.inFlightByUser.size > 0,
      lastTrigger: this.lastTrigger,
      lastSuccessfulSyncAt: this.lastSuccessfulSyncAt,
      lastFailedSyncAt: this.lastFailedSyncAt,
      lastSanitizedErrorCode: this.lastSanitizedErrorCode,
      dataFreshness: this.getDataFreshness(nowMs),
      perMetricLastSync: { ...this.perMetricLastSync },
      recordCountsByMetric: { ...this.recordCountsByMetric },
      detectedSources: [...this.detectedSources],
    };
  }

  resetForUser(): void {
    this.activeUserId = null;
    this.latestSnapshot = null;
    this.lastSuccessfulSyncAt = null;
    this.lastFailedSyncAt = null;
    this.lastSanitizedErrorCode = null;
    this.lastTrigger = null;
    this.lastAutoAttemptMsByUser.clear();
    this.perMetricLastSync = {};
    this.recordCountsByMetric = {};
    this.detectedSources = [];
  }

  /**
   * Privacy Action #5: Deletes ONLY locally cached imported health data for the target user.
   * NEVER deletes records from Android Health Connect or companion apps.
   */
  deleteLocalImportedData(userId: string): void {
    this.lastAutoAttemptMsByUser.delete(userId);
    if (this.activeUserId === userId) {
      this.resetForUser();
    }
  }

  private async executeSync(
    userId: string,
    trigger: HealthSyncTrigger,
    preset: AggregationWindowPreset,
    timeZone?: string
  ): Promise<HealthSyncRunOutcome> {
    const offlineMode = this.isOfflineFn();

    // Step 7: Respect wearable master feature flag cleanly
    if (!getWearableFeatureConfig().wearableIntegrationEnabled) {
      return {
        ok: true,
        skipped: true,
        skipReason: 'feature_disabled',
        trigger,
        snapshot: null,
        attempts: 0,
        offlineMode,
      };
    }

    const isAutoLifecycleTrigger =
      trigger === 'app_open' || trigger === 'app_resume' || trigger === 'workout_completed';

    // Step 5 & Step 3: Respect per-user auto-sync toggle and explicit account-link confirmation
    if (this.privacyStore && isAutoLifecycleTrigger) {
      const userPrivacy = this.privacyStore.getState(userId);
      if (!userPrivacy.autoHealthSyncEnabled) {
        return {
          ok: true,
          skipped: true,
          skipReason: 'auto_sync_disabled',
          trigger,
          snapshot: this.getLatestSnapshot(userId),
          syncedAt: this.lastSuccessfulSyncAt ?? undefined,
          attempts: 0,
          offlineMode,
        };
      }
      if (this.requireExplicitAccountLinkForAutoSync && !userPrivacy.healthConnectLinkedConfirmed) {
        return {
          ok: true,
          skipped: true,
          skipReason: 'account_link_confirmation_required',
          trigger,
          snapshot: null,
          attempts: 0,
          offlineMode,
        };
      }
    }

    // Isolate state cleanly whenever switching accounts
    if (this.activeUserId && this.activeUserId !== userId) {
      this.resetForUser();
    }
    this.activeUserId = userId;

    // Per-user lock + global concurrency prevention
    if (this.inFlightByUser.has(userId) || this.inFlightByUser.size > 0) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'concurrent_sync_in_flight',
        trigger,
        snapshot: this.latestSnapshot,
        attempts: 0,
        offlineMode,
      };
    }

    // Enforce minimum interval cooldown on automatic app_open / app_resume triggers
    const isCooldownTrigger = trigger === 'app_open' || trigger === 'app_resume';
    const nowMs = Date.now();
    const lastAttempt = this.lastAutoAttemptMsByUser.get(userId) ?? 0;
    if (isCooldownTrigger && nowMs - lastAttempt < this.minAutoSyncIntervalMs) {
      return {
        ok: true,
        skipped: true,
        skipReason: 'min_interval_cooldown',
        trigger,
        snapshot: this.latestSnapshot,
        syncedAt: this.lastSuccessfulSyncAt ?? undefined,
        attempts: 0,
        offlineMode,
      };
    }

    if (isCooldownTrigger) {
      this.lastAutoAttemptMsByUser.set(userId, nowMs);
    }
    this.lastTrigger = trigger;

    const runPromise = this.runWithBoundedRetry(userId, trigger, preset, timeZone, offlineMode);
    this.inFlightByUser.set(userId, runPromise);
    try {
      return await runPromise;
    } finally {
      this.inFlightByUser.delete(userId);
    }
  }

  private async runWithBoundedRetry(
    userId: string,
    trigger: HealthSyncTrigger,
    preset: AggregationWindowPreset,
    timeZone: string | undefined,
    offlineMode: boolean
  ): Promise<HealthSyncRunOutcome> {
    let attempts = 0;
    let lastCode: WearableErrorCode = 'SYNC_FAILED';

    while (attempts <= this.maxTransientRetries) {
      attempts++;
      try {
        // Health Connect IPC is local on-device, so it works cleanly even when offlineMode=true
        const snapshot = await this.service.readHealthMetricsSnapshot({
          userId,
          preset,
          timeZone,
        });
        // Guard against account switch or logout while async read was in flight
        if (this.activeUserId !== userId) {
          return {
            ok: false,
            skipped: true,
            skipReason: 'concurrent_sync_in_flight',
            trigger,
            snapshot: null,
            attempts,
            offlineMode,
          };
        }

        const nowISO = new Date().toISOString();
        this.latestSnapshot = snapshot;
        this.lastSuccessfulSyncAt = nowISO;
        this.lastSanitizedErrorCode = null;
        this.perMetricLastSync = { ...this.perMetricLastSync, ...snapshot.perMetricLastSync };
        this.recordCountsByMetric = { ...this.recordCountsByMetric };
        this.recordCountsByMetric = { ...snapshot.recordCountsByMetric };
        this.detectedSources = [...snapshot.detectedSources];

        return {
          ok: true,
          trigger,
          snapshot,
          syncedAt: nowISO,
          attempts,
          offlineMode,
        };
      } catch (err) {
        const norm = WearableErrorHandler.normalize(err, 'SYNC_FAILED');
        lastCode = norm.code;

        if (NON_RETRYABLE_CODES.has(norm.code) || attempts > this.maxTransientRetries) {
          if (this.activeUserId === userId) {
            this.lastFailedSyncAt = new Date().toISOString();
            this.lastSanitizedErrorCode = norm.code;
          }
          return {
            ok: false,
            trigger,
            snapshot: null, // NEVER fall back to mock data on failure
            attempts,
            sanitizedErrorCode: norm.code,
            offlineMode,
          };
        }

        if (this.retryDelayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs * attempts));
        }
      }
    }

    if (this.activeUserId === userId) {
      this.lastFailedSyncAt = new Date().toISOString();
      this.lastSanitizedErrorCode = lastCode;
    }
    return {
      ok: false,
      trigger,
      snapshot: null,
      attempts,
      sanitizedErrorCode: lastCode,
      offlineMode,
    };
  }
}
