import type { DataQuality, HealthMetric, HealthMetricType } from '../WearableTypes';

const QUALITY_RANK: Record<DataQuality, number> = {
  verified: 4,
  estimated: 3,
  unknown: 2,
  low_confidence: 1,
};

const CUMULATIVE_OVERLAP_METRICS = new Set<HealthMetricType>([
  'steps',
  'active_calories',
  'total_calories',
  'distance',
  'sleep_duration',
]);

export interface ReconcileWindowOptions {
  userId: string;
  windowStartISO: string;
  windowEndISO: string;
  /** Optional list of currently active/trusted source packages; records from revoked sources inside the window are purged */
  activeSources?: readonly string[];
  /** Optional user-selected primary source per metric to avoid cross-device double counting */
  primarySources?: Partial<Record<HealthMetricType, string>>;
}

export interface ReconcileWindowResult {
  metrics: HealthMetric[];
  insertedCount: number;
  updatedCount: number;
  removedCount: number;
  crossDeviceOverlapsCollapsed: number;
}

export class DataDeduplicator {
  /**
   * Deterministic deduplication key considering userId, sourceApplication,
   * externalRecordId (when available), metricType, startTime, endTime,
   * measurementTimestamp, and timezone offset if encoded.
   */
  static buildKey(metric: HealthMetric): string {
    const tzTag = DataDeduplicator.extractTimezoneTag(metric.startTime || metric.measurementTimestamp);
    if (metric.externalRecordId) {
      return `ext:${metric.userId}:${metric.sourceApplication}:${metric.metricType}:${metric.externalRecordId}`;
    }
    return `win:${metric.userId}:${metric.sourceApplication}:${metric.metricType}:${metric.startTime}:${metric.endTime}:${metric.measurementTimestamp}:${tzTag}`;
  }

  private static extractTimezoneTag(iso: string): string {
    if (!iso) return 'utc';
    const match = iso.match(/(Z|[+-]\d{2}:\d{2})$/);
    return match?.[1] ?? 'local';
  }

  /**
   * Deduplicates records and applies updates cleanly:
   * - Newer lastSyncTimestamp for an existing externalRecordId replaces the stale version
   *   (even if value changed because the watch updated a record).
   * - Otherwise prefers higher DataQuality, breaking ties by newer lastSyncTimestamp.
   */
  static deduplicate(metrics: readonly HealthMetric[]): HealthMetric[] {
    const byKey = new Map<string, HealthMetric>();

    for (const metric of metrics) {
      const key = DataDeduplicator.buildKey(metric);
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, metric);
        continue;
      }

      const incomingSyncMs = Date.parse(metric.lastSyncTimestamp) || 0;
      const existingSyncMs = Date.parse(existing.lastSyncTimestamp) || 0;

      // Record update with explicit externalRecordId: newer sync always wins so edits propagate!
      if (metric.externalRecordId && incomingSyncMs > existingSyncMs) {
        byKey.set(key, metric);
        continue;
      }

      const existingRank = QUALITY_RANK[existing.dataQuality ?? 'unknown'];
      const incomingRank = QUALITY_RANK[metric.dataQuality ?? 'unknown'];

      if (incomingRank > existingRank) {
        byKey.set(key, metric);
      } else if (incomingRank === existingRank && incomingSyncMs >= existingSyncMs) {
        byKey.set(key, metric);
      }
    }

    return Array.from(byKey.values()).sort(
      (a, b) => Date.parse(a.measurementTimestamp) - Date.parse(b.measurementTimestamp)
    );
  }

  /**
   * Prevents double-counting when two different devices/sources record overlapping
   * cumulative activity (e.g., Garmin + Samsung Health both logging steps/calories/sleep
   * for the same user in overlapping time windows).
   */
  static deduplicateCrossDeviceOverlaps(
    metrics: readonly HealthMetric[],
    primarySources?: Partial<Record<HealthMetricType, string>>
  ): { metrics: HealthMetric[]; collapsedCount: number } {
    const deduped = DataDeduplicator.deduplicate(metrics);
    const kept: HealthMetric[] = [];
    let collapsedCount = 0;

    for (const candidate of deduped) {
      if (!CUMULATIVE_OVERLAP_METRICS.has(candidate.metricType)) {
        kept.push(candidate);
        continue;
      }

      const candStart = Date.parse(candidate.startTime);
      const candEnd = Date.parse(candidate.endTime);
      if (!Number.isFinite(candStart) || !Number.isFinite(candEnd)) {
        kept.push(candidate);
        continue;
      }

      const overlapIdx = kept.findIndex((existing) => {
        if (existing.userId !== candidate.userId) return false;
        if (existing.metricType !== candidate.metricType) return false;
        if (existing.sourceApplication === candidate.sourceApplication) return false;
        const exStart = Date.parse(existing.startTime);
        const exEnd = Date.parse(existing.endTime);
        if (!Number.isFinite(exStart) || !Number.isFinite(exEnd)) return false;
        // Strict time-window overlap check (two distinct sources covering the same period)
        return candStart < exEnd && candEnd > exStart;
      });

      if (overlapIdx < 0) {
        kept.push(candidate);
        continue;
      }

      collapsedCount += 1;
      const existing = kept[overlapIdx]!;
      const preferredPkg = primarySources?.[candidate.metricType];

      // Pick winner: user's primary source > higher dataQuality > newer lastSyncTimestamp
      const candPreferred = Boolean(preferredPkg && candidate.sourceApplication === preferredPkg);
      const exPreferred = Boolean(preferredPkg && existing.sourceApplication === preferredPkg);

      if (candPreferred && !exPreferred) {
        kept[overlapIdx] = candidate;
      } else if (!exPreferred) {
        const candRank = QUALITY_RANK[candidate.dataQuality ?? 'unknown'];
        const exRank = QUALITY_RANK[existing.dataQuality ?? 'unknown'];
        const candSync = Date.parse(candidate.lastSyncTimestamp) || 0;
        const exSync = Date.parse(existing.lastSyncTimestamp) || 0;
        if (candRank > exRank || (candRank === exRank && candSync > exSync)) {
          kept[overlapIdx] = candidate;
        }
      }
    }

    return {
      metrics: kept.sort(
        (a, b) => Date.parse(a.measurementTimestamp) - Date.parse(b.measurementTimestamp)
      ),
      collapsedCount,
    };
  }

  /**
   * Reconciles locally cached metrics for a user against a newly synced time window:
   * - Preserves records belonging to other users OR outside [windowStartISO, windowEndISO]
   * - Applies record updates (same key, changed value / newer sync)
   * - Removes records inside the window that were deleted in Health Connect or whose source was revoked
   * - Collapses cross-device overlapping cumulative records to prevent double counting
   */
  static reconcileWindow(
    cachedMetrics: readonly HealthMetric[],
    incomingWindowMetrics: readonly HealthMetric[],
    opts: ReconcileWindowOptions
  ): ReconcileWindowResult {
    const winStartMs = Date.parse(opts.windowStartISO);
    const winEndMs = Date.parse(opts.windowEndISO);
    const activeSourceSet = opts.activeSources ? new Set(opts.activeSources) : null;

    const preservedOutsideWindow: HealthMetric[] = [];
    const previousInWindowByKey = new Map<string, HealthMetric>();

    for (const m of cachedMetrics) {
      if (m.userId !== opts.userId) {
        preservedOutsideWindow.push(m);
        continue;
      }
      const ts = Date.parse(m.measurementTimestamp);
      const insideWindow =
        Number.isFinite(ts) &&
        Number.isFinite(winStartMs) &&
        Number.isFinite(winEndMs) &&
        ts >= winStartMs &&
        ts <= winEndMs;

      if (!insideWindow) {
        preservedOutsideWindow.push(m);
      } else {
        previousInWindowByKey.set(DataDeduplicator.buildKey(m), m);
      }
    }

    const filteredIncoming = incomingWindowMetrics.filter((m) => {
      if (m.userId !== opts.userId) return false;
      if (activeSourceSet && !activeSourceSet.has(m.sourceApplication)) return false;
      return true;
    });

    const { metrics: cleanIncoming, collapsedCount } =
      DataDeduplicator.deduplicateCrossDeviceOverlaps(filteredIncoming, opts.primarySources);

    const incomingKeys = new Set<string>();
    let insertedCount = 0;
    let updatedCount = 0;

    for (const m of cleanIncoming) {
      const k = DataDeduplicator.buildKey(m);
      incomingKeys.add(k);
      const prev = previousInWindowByKey.get(k);
      if (!prev) {
        insertedCount += 1;
      } else if (
        prev.value !== m.value ||
        prev.startTime !== m.startTime ||
        prev.endTime !== m.endTime ||
        prev.lastSyncTimestamp !== m.lastSyncTimestamp
      ) {
        updatedCount += 1;
      }
    }

    let removedCount = 0;
    for (const prevKey of previousInWindowByKey.keys()) {
      if (!incomingKeys.has(prevKey)) {
        removedCount += 1;
      }
    }

    const merged = DataDeduplicator.deduplicate([...preservedOutsideWindow, ...cleanIncoming]);
    return {
      metrics: merged,
      insertedCount,
      updatedCount,
      removedCount,
      crossDeviceOverlapsCollapsed: collapsedCount,
    };
  }
}
