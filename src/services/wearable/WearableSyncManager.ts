import { DataDeduplicator } from './utils/DataDeduplicator';
import { TimezoneHandler } from './utils/TimezoneHandler';
import { WearableErrorHandler } from './WearableErrorHandler';
import type {
  HealthDataQuery,
  HealthMetric,
  WearableBrand,
  WearableProvider,
  WearableSyncResult,
} from './WearableTypes';

export interface MultiProviderSyncSummary {
  userId: string;
  syncedAt: string;
  results: WearableSyncResult[];
  mergedMetrics: HealthMetric[];
  succeededBrands: WearableBrand[];
  failedBrands: WearableBrand[];
}

/**
 * Coordinates historical health synchronization across registered wearable providers
 * with strict per-user isolation and deterministic deduplication.
 */
export class WearableSyncManager {
  private readonly metricsByUser = new Map<string, HealthMetric[]>();
  private readonly lastSyncByUserBrand = new Map<string, string>();

  async syncProvider(provider: WearableProvider, query: HealthDataQuery): Promise<WearableSyncResult> {
    TimezoneHandler.validateRange(query.startTime, query.endTime);
    try {
      const result = await provider.sync(query);
      if (result.ok && result.metrics.length > 0) {
        this.storeMetrics(query.userId, result.metrics);
      }
      if (result.ok && result.syncedAt) {
        this.lastSyncByUserBrand.set(`${query.userId}:${provider.brand}`, result.syncedAt);
      }
      return result;
    } catch (err) {
      const normalized = WearableErrorHandler.normalize(err, 'SYNC_FAILED');
      return {
        ok: false,
        brand: provider.brand,
        connectionMethod: provider.supportedMethods[0] ?? 'health_connect',
        status: 'error',
        metrics: [],
        sourceApplicationsDetected: [],
        reason: normalized.message,
        errorCode: normalized.code,
      };
    }
  }

  async syncAll(providers: readonly WearableProvider[], query: HealthDataQuery): Promise<MultiProviderSyncSummary> {
    TimezoneHandler.validateRange(query.startTime, query.endTime);
    const results: WearableSyncResult[] = [];
    const succeededBrands: WearableBrand[] = [];
    const failedBrands: WearableBrand[] = [];
    const allMetrics: HealthMetric[] = [];

    for (const provider of providers) {
      const res = await this.syncProvider(provider, query);
      results.push(res);
      if (res.ok) {
        succeededBrands.push(provider.brand);
        allMetrics.push(...res.metrics);
      } else {
        failedBrands.push(provider.brand);
      }
    }

    const mergedMetrics = DataDeduplicator.deduplicate(allMetrics);
    return {
      userId: query.userId,
      syncedAt: new Date().toISOString(),
      results,
      mergedMetrics,
      succeededBrands,
      failedBrands,
    };
  }

  getCachedMetricsForUser(userId: string): HealthMetric[] {
    return [...(this.metricsByUser.get(userId) ?? [])];
  }

  getLastSyncForUserBrand(userId: string, brand: WearableBrand): string | null {
    return this.lastSyncByUserBrand.get(`${userId}:${brand}`) ?? null;
  }

  clearUserData(userId: string): void {
    this.metricsByUser.delete(userId);
    for (const key of Array.from(this.lastSyncByUserBrand.keys())) {
      if (key.startsWith(`${userId}:`)) {
        this.lastSyncByUserBrand.delete(key);
      }
    }
  }

  private storeMetrics(userId: string, incoming: readonly HealthMetric[]): void {
    const existing = this.metricsByUser.get(userId) ?? [];
    const ownedIncoming = incoming.filter((m) => m.userId === userId);
    const merged = DataDeduplicator.deduplicate([...existing, ...ownedIncoming]);
    this.metricsByUser.set(userId, merged);
  }
}
