import { DataDeduplicator } from './utils/DataDeduplicator';
import { TimezoneHandler } from './utils/TimezoneHandler';
import type { HealthMetric, HealthMetricType } from './WearableTypes';

export type AggregationWindowPreset = 'today' | 'yesterday' | 'last_7_days' | 'last_30_days';

export interface LocalTimeWindow {
  preset: AggregationWindowPreset;
  timeZone: string;
  startTime: string;
  endTime: string;
  dateKeys: string[];
}

export interface NativeAggregatePayload {
  stepsTotal: number | null;
  activeCaloriesKcal: number | null;
  totalCaloriesKcal: number | null;
  distanceMeters: number | null;
  heartRateAvgBpm: number | null;
  heartRateMinBpm: number | null;
  heartRateMaxBpm: number | null;
  sleepDurationMinutes: number | null;
  dataOrigins: string[];
}

export interface DailyStepPoint {
  dateKey: string;
  steps: number | null;
  sourceApplications: string[];
}

export interface SleepStageBreakdown {
  actualSleepMinutes: number;
  awakeMinutes: number;
  lightMinutes: number;
  deepMinutes: number;
  remMinutes: number;
  genericSleepMinutes: number;
  unknownMinutes: number;
}

export interface SleepSessionSummary {
  sessionId?: string;
  wakeDateKey: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  totalWindowMinutes: number;
  actualSleepMinutes: number;
  awakeMinutes: number;
  stages: SleepStageBreakdown | null;
  sourceApplication: string;
}

export interface HealthMetricsSnapshot {
  window: LocalTimeWindow;
  todaySteps: number | null;
  dailyStepHistory: DailyStepPoint[];
  latestHeartRate: {
    bpm: number;
    timestamp: string;
    sourceApplication: string;
  } | null;
  heartRateHistory: HealthMetric[];
  averageHeartRate: number | null;
  minHeartRate: number | null;
  maxHeartRate: number | null;
  sleepSessions: SleepSessionSummary[];
  sleepStages: SleepStageBreakdown | null;
  /** Strictly NEVER added to totalCaloriesBurned */
  activeCaloriesBurned: number | null;
  /** Strictly separate from activeCaloriesBurned */
  totalCaloriesBurned: number | null;
  distanceMeters: number | null;
  weightKg: number | null;
  bodyFatPct: number | null;
  hrvRmssdMs: number | null;
  oxygenSaturationPct: number | null;
  perMetricLastSync: Partial<Record<HealthMetricType, string>>;
  recordCountsByMetric: Partial<Record<HealthMetricType, number>>;
  detectedSources: string[];
}

/**
 * Pure, deterministic Health Connect aggregator enforcing strict clinical & data rules:
 * 1. Local timezone day boundaries (Today / Yesterday / Last 7 Days / Last 30 Days).
 * 2. Uses official Health Connect native aggregation for cumulative metrics when available.
 * 3. NEVER adds activeCalories to totalCalories.
 * 4. NEVER sums sleep sessions and sleep stages together.
 * 5. Handles midnight-crossing sleep sessions cleanly & separates actual sleep vs awake time.
 * 6. NEVER treats missing/empty data as 0 — returns `null`.
 */
export class HealthConnectAggregator {
  static buildLocalWindow(
    preset: AggregationWindowPreset,
    referenceNow: Date = new Date(),
    timeZone: string = TimezoneHandler.getLocalTimeZone()
  ): LocalTimeWindow {
    const todayKey = TimezoneHandler.toLocalDateKey(referenceNow.toISOString(), timeZone);
    const todayStart = HealthConnectAggregator.localMidnightUtc(todayKey, timeZone);
    const tomorrowKey = HealthConnectAggregator.shiftDateKey(todayKey, 1);
    const tomorrowStart = HealthConnectAggregator.localMidnightUtc(tomorrowKey, timeZone);

    if (preset === 'today') {
      return {
        preset,
        timeZone,
        startTime: todayStart.toISOString(),
        endTime: referenceNow.toISOString(),
        dateKeys: [todayKey],
      };
    }

    if (preset === 'yesterday') {
      const yesterdayKey = HealthConnectAggregator.shiftDateKey(todayKey, -1);
      const yesterdayStart = HealthConnectAggregator.localMidnightUtc(yesterdayKey, timeZone);
      return {
        preset,
        timeZone,
        startTime: yesterdayStart.toISOString(),
        endTime: new Date(todayStart.getTime() - 1).toISOString(),
        dateKeys: [yesterdayKey],
      };
    }

    const spanDays = preset === 'last_7_days' ? 7 : 30;
    const dateKeys: string[] = [];
    for (let i = spanDays - 1; i >= 0; i--) {
      dateKeys.push(HealthConnectAggregator.shiftDateKey(todayKey, -i));
    }
    const startKey = dateKeys[0]!;
    const rangeStart = HealthConnectAggregator.localMidnightUtc(startKey, timeZone);

    return {
      preset,
      timeZone,
      startTime: rangeStart.toISOString(),
      endTime: new Date(Math.min(referenceNow.getTime(), tomorrowStart.getTime() - 1)).toISOString(),
      dateKeys,
    };
  }

  static aggregate(
    window: LocalTimeWindow,
    rawMetrics: readonly HealthMetric[],
    nativeAggregate?: NativeAggregatePayload | null
  ): HealthMetricsSnapshot {
    const metrics = DataDeduplicator.deduplicate(rawMetrics);
    const byType = new Map<HealthMetricType, HealthMetric[]>();
    const perMetricLastSync: Partial<Record<HealthMetricType, string>> = {};
    const recordCountsByMetric: Partial<Record<HealthMetricType, number>> = {};
    const detectedSourcesSet = new Set<string>(nativeAggregate?.dataOrigins ?? []);

    for (const m of metrics) {
      const list = byType.get(m.metricType) ?? [];
      list.push(m);
      byType.set(m.metricType, list);
      detectedSourcesSet.add(m.sourceApplication);

      const prevSync = perMetricLastSync[m.metricType];
      if (!prevSync || Date.parse(m.lastSyncTimestamp) > Date.parse(prevSync)) {
        perMetricLastSync[m.metricType] = m.lastSyncTimestamp;
      }
    }

    for (const [type, list] of byType.entries()) {
      recordCountsByMetric[type] = list.length;
    }

    // 1 & 2. Steps: daily history & today steps (null when no data, NEVER fake 0)
    const stepRecords = byType.get('steps') ?? [];
    const dailyStepHistory = HealthConnectAggregator.buildDailyStepHistory(
      window.dateKeys,
      stepRecords,
      window.timeZone
    );
    const todayKey = window.dateKeys[window.dateKeys.length - 1];
    const todayStepEntry = dailyStepHistory.find((d) => d.dateKey === todayKey);
    const todaySteps =
      window.preset === 'today' && nativeAggregate && nativeAggregate.stepsTotal !== null
        ? nativeAggregate.stepsTotal
        : todayStepEntry?.steps ?? null;

    // 3, 4, 5, 6, 7. Heart Rate history, latest, avg, min, max
    const hrRecords = (byType.get('heart_rate') ?? []).sort(
      (a, b) => Date.parse(a.measurementTimestamp) - Date.parse(b.measurementTimestamp)
    );
    const latestHrRec = hrRecords.length > 0 ? hrRecords[hrRecords.length - 1]! : null;
    const latestHeartRate = latestHrRec
      ? {
          bpm: latestHrRec.value,
          timestamp: latestHrRec.measurementTimestamp,
          sourceApplication: latestHrRec.sourceApplication,
        }
      : null;

    const hrValues = hrRecords.map((r) => r.value);
    const averageHeartRate =
      nativeAggregate && nativeAggregate.heartRateAvgBpm !== null
        ? nativeAggregate.heartRateAvgBpm
        : hrValues.length > 0
          ? Math.round((hrValues.reduce((s, v) => s + v, 0) / hrValues.length) * 10) / 10
          : null;
    const minHeartRate =
      nativeAggregate && nativeAggregate.heartRateMinBpm !== null
        ? nativeAggregate.heartRateMinBpm
        : hrValues.length > 0
          ? Math.min(...hrValues)
          : null;
    const maxHeartRate =
      nativeAggregate && nativeAggregate.heartRateMaxBpm !== null
        ? nativeAggregate.heartRateMaxBpm
        : hrValues.length > 0
          ? Math.max(...hrValues)
          : null;

    // 8 & 9. Sleep sessions & stages (NEVER sum session + stages; handle midnight crossing; separate awake vs sleep)
    const sleepSessionRecords = byType.get('sleep_duration') ?? [];
    const sleepStageRecords = byType.get('sleep_stage') ?? [];
    const { sleepSessions, combinedStages } = HealthConnectAggregator.aggregateSleep(
      sleepSessionRecords,
      sleepStageRecords,
      window.timeZone
    );

    // 10 & 11. Active calories vs Total calories (STRICTLY NEVER ADDED TOGETHER)
    const activeCaloriesBurned =
      nativeAggregate && nativeAggregate.activeCaloriesKcal !== null
        ? nativeAggregate.activeCaloriesKcal
        : HealthConnectAggregator.sumSinglePrimarySourceCumulative(byType.get('active_calories') ?? []);

    const totalCaloriesBurned =
      nativeAggregate && nativeAggregate.totalCaloriesKcal !== null
        ? nativeAggregate.totalCaloriesKcal
        : HealthConnectAggregator.sumSinglePrimarySourceCumulative(byType.get('total_calories') ?? []);

    // 12. Distance (meters)
    const distanceMeters =
      nativeAggregate && nativeAggregate.distanceMeters !== null
        ? nativeAggregate.distanceMeters
        : HealthConnectAggregator.sumSinglePrimarySourceCumulative(byType.get('distance') ?? []);

    // 13, 14, 15, 16. Instantaneous biometrics (latest recorded value, null if absent)
    const weightKg = HealthConnectAggregator.latestValue(byType.get('weight') ?? []);
    const bodyFatPct = HealthConnectAggregator.latestValue(byType.get('body_fat') ?? []);
    const hrvRmssdMs = HealthConnectAggregator.latestValue(byType.get('hrv_rmssd') ?? []);
    const oxygenSaturationPct = HealthConnectAggregator.latestValue(byType.get('oxygen_saturation') ?? []);

    return {
      window,
      todaySteps,
      dailyStepHistory,
      latestHeartRate,
      heartRateHistory: hrRecords,
      averageHeartRate,
      minHeartRate,
      maxHeartRate,
      sleepSessions,
      sleepStages: combinedStages,
      activeCaloriesBurned,
      totalCaloriesBurned,
      distanceMeters,
      weightKg,
      bodyFatPct,
      hrvRmssdMs,
      oxygenSaturationPct,
      perMetricLastSync,
      recordCountsByMetric,
      detectedSources: Array.from(detectedSourcesSet),
    };
  }

  /**
   * Builds per-day step totals while preventing multi-source double counting:
   * if multiple sources wrote steps on the same day, takes the highest single-source
   * non-overlapping daily sum instead of blindly summing phone + watch together.
   */
  private static buildDailyStepHistory(
    dateKeys: readonly string[],
    stepRecords: readonly HealthMetric[],
    timeZone: string
  ): DailyStepPoint[] {
    const byDaySource = new Map<string, Map<string, HealthMetric[]>>();

    for (const rec of stepRecords) {
      const dayKey = TimezoneHandler.toLocalDateKey(rec.endTime, timeZone);
      const sourceMap = byDaySource.get(dayKey) ?? new Map<string, HealthMetric[]>();
      const list = sourceMap.get(rec.sourceApplication) ?? [];
      list.push(rec);
      sourceMap.set(rec.sourceApplication, list);
      byDaySource.set(dayKey, sourceMap);
    }

    return dateKeys.map((dateKey) => {
      const sourceMap = byDaySource.get(dateKey);
      if (!sourceMap || sourceMap.size === 0) {
        return { dateKey, steps: null, sourceApplications: [] };
      }

      let bestTotal: number | null = null;
      const sources = Array.from(sourceMap.keys());
      for (const records of sourceMap.values()) {
        const total = HealthConnectAggregator.sumNonOverlappingIntervals(records);
        if (bestTotal === null || total > bestTotal) {
          bestTotal = total;
        }
      }

      return {
        dateKey,
        steps: bestTotal !== null ? Math.round(bestTotal) : null,
        sourceApplications: sources,
      };
    });
  }

  /**
   * Aggregates cumulative records safely without summing across competing sources.
   * Returns null when no records exist (never treats empty as 0).
   */
  private static sumSinglePrimarySourceCumulative(records: readonly HealthMetric[]): number | null {
    if (records.length === 0) return null;
    const bySource = new Map<string, HealthMetric[]>();
    for (const r of records) {
      const list = bySource.get(r.sourceApplication) ?? [];
      list.push(r);
      bySource.set(r.sourceApplication, list);
    }

    let best: number | null = null;
    for (const list of bySource.values()) {
      const sum = HealthConnectAggregator.sumNonOverlappingIntervals(list);
      if (best === null || sum > best) {
        best = sum;
      }
    }
    return best !== null ? Math.round(best * 100) / 100 : null;
  }

  private static sumNonOverlappingIntervals(records: readonly HealthMetric[]): number {
    const sorted = [...records].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
    let total = 0;
    let lastEndMs = -Infinity;

    for (const r of sorted) {
      const startMs = Date.parse(r.startTime);
      const endMs = Date.parse(r.endTime);
      if (startMs >= lastEndMs) {
        total += r.value;
        lastEndMs = endMs;
      } else if (endMs > lastEndMs && endMs > startMs) {
        // Proportionally add only the non-overlapping tail to avoid double-counting
        const nonOverlapRatio = (endMs - lastEndMs) / (endMs - startMs);
        total += r.value * nonOverlapRatio;
        lastEndMs = endMs;
      }
    }
    return total;
  }

  /**
   * Aggregates sleep sessions and stages strictly:
   * - Midnight-crossing sessions (e.g., 23:15 -> 06:45) are assigned to wakeDateKey (endTime local date).
   * - When stages are present, actualSleepMinutes = light + deep + rem + genericSleep (EXCLUDING awake).
   * - NEVER adds session duration + stage durations together.
   */
  private static aggregateSleep(
    sessionRecords: readonly HealthMetric[],
    stageRecords: readonly HealthMetric[],
    timeZone: string
  ): {
    sleepSessions: SleepSessionSummary[];
    combinedStages: SleepStageBreakdown | null;
  } {
    if (sessionRecords.length === 0 && stageRecords.length === 0) {
      return { sleepSessions: [], combinedStages: null };
    }

    const stagesBySessionId = new Map<string, HealthMetric[]>();
    const orphanStages: HealthMetric[] = [];
    for (const st of stageRecords) {
      const sid = typeof st.metadata?.sessionId === 'string' ? st.metadata.sessionId : undefined;
      if (sid) {
        const list = stagesBySessionId.get(sid) ?? [];
        list.push(st);
        stagesBySessionId.set(sid, list);
      } else {
        orphanStages.push(st);
      }
    }

    const sleepSessions: SleepSessionSummary[] = [];
    let totalActual = 0;
    let totalAwake = 0;
    let totalLight = 0;
    let totalDeep = 0;
    let totalRem = 0;
    let totalGeneric = 0;
    let totalUnknown = 0;
    let anyStages = false;

    for (const sess of sessionRecords) {
      const startDay = TimezoneHandler.toLocalDateKey(sess.startTime, timeZone);
      const wakeDay = TimezoneHandler.toLocalDateKey(sess.endTime, timeZone);
      const crossesMidnight = startDay !== wakeDay;
      const startMs = Date.parse(sess.startTime);
      const endMs = Date.parse(sess.endTime);
      const totalWindowMinutes = Math.round(Math.max(sess.value, (endMs - startMs) / 60000) * 10) / 10;

      const matchedStages =
        (sess.externalRecordId ? stagesBySessionId.get(sess.externalRecordId) : undefined) ??
        orphanStages.filter(
          (st) =>
            st.sourceApplication === sess.sourceApplication &&
            Date.parse(st.startTime) >= startMs - 60000 &&
            Date.parse(st.endTime) <= endMs + 60000
        );

      let stageBreakdown: SleepStageBreakdown | null = null;
      let actualSleepMinutes = totalWindowMinutes;
      let awakeMinutes = 0;

      if (matchedStages.length > 0) {
        anyStages = true;
        stageBreakdown = HealthConnectAggregator.computeStageBreakdown(matchedStages);
        actualSleepMinutes = stageBreakdown.actualSleepMinutes;
        awakeMinutes = stageBreakdown.awakeMinutes;

        totalActual += stageBreakdown.actualSleepMinutes;
        totalAwake += stageBreakdown.awakeMinutes;
        totalLight += stageBreakdown.lightMinutes;
        totalDeep += stageBreakdown.deepMinutes;
        totalRem += stageBreakdown.remMinutes;
        totalGeneric += stageBreakdown.genericSleepMinutes;
        totalUnknown += stageBreakdown.unknownMinutes;
      }

      sleepSessions.push({
        sessionId: sess.externalRecordId,
        wakeDateKey: wakeDay,
        startTime: sess.startTime,
        endTime: sess.endTime,
        crossesMidnight,
        totalWindowMinutes,
        actualSleepMinutes,
        awakeMinutes,
        stages: stageBreakdown,
        sourceApplication: sess.sourceApplication,
      });
    }

    // Handle rare case where stages exist without a parent sleep_duration record
    if (sessionRecords.length === 0 && stageRecords.length > 0) {
      anyStages = true;
      const breakdown = HealthConnectAggregator.computeStageBreakdown(stageRecords);
      return { sleepSessions: [], combinedStages: breakdown };
    }

    const combinedStages: SleepStageBreakdown | null = anyStages
      ? {
          actualSleepMinutes: Math.round(totalActual * 10) / 10,
          awakeMinutes: Math.round(totalAwake * 10) / 10,
          lightMinutes: Math.round(totalLight * 10) / 10,
          deepMinutes: Math.round(totalDeep * 10) / 10,
          remMinutes: Math.round(totalRem * 10) / 10,
          genericSleepMinutes: Math.round(totalGeneric * 10) / 10,
          unknownMinutes: Math.round(totalUnknown * 10) / 10,
        }
      : null;

    return { sleepSessions, combinedStages };
  }

  private static computeStageBreakdown(stages: readonly HealthMetric[]): SleepStageBreakdown {
    let awake = 0;
    let light = 0;
    let deep = 0;
    let rem = 0;
    let genericSleep = 0;
    let unknown = 0;

    for (const st of stages) {
      const stageType = String(st.metadata?.stageType ?? 'unknown').toLowerCase();
      const isAwake = Boolean(st.metadata?.isAwake) || stageType === 'awake' || stageType === 'awake_in_bed' || stageType === 'out_of_bed';
      const mins = Math.max(0, st.value);

      if (isAwake) {
        awake += mins;
      } else if (stageType === 'light') {
        light += mins;
      } else if (stageType === 'deep') {
        deep += mins;
      } else if (stageType === 'rem') {
        rem += mins;
      } else if (stageType === 'sleeping') {
        genericSleep += mins;
      } else {
        unknown += mins;
      }
    }

    const actualSleep = light + deep + rem + genericSleep;
    return {
      actualSleepMinutes: Math.round(actualSleep * 10) / 10,
      awakeMinutes: Math.round(awake * 10) / 10,
      lightMinutes: Math.round(light * 10) / 10,
      deepMinutes: Math.round(deep * 10) / 10,
      remMinutes: Math.round(rem * 10) / 10,
      genericSleepMinutes: Math.round(genericSleep * 10) / 10,
      unknownMinutes: Math.round(unknown * 10) / 10,
    };
  }

  private static latestValue(records: readonly HealthMetric[]): number | null {
    if (records.length === 0) return null;
    const sorted = [...records].sort(
      (a, b) => Date.parse(a.measurementTimestamp) - Date.parse(b.measurementTimestamp)
    );
    return sorted[sorted.length - 1]!.value;
  }

  private static shiftDateKey(dateKey: string, deltaDays: number): string {
    const [y, m, d] = dateKey.split('-').map(Number);
    const utc = new Date(Date.UTC(y!, (m! - 1), d! + deltaDays));
    const yy = String(utc.getUTCFullYear()).padStart(4, '0');
    const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(utc.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  /**
   * Resolves the exact UTC instant corresponding to 00:00:00 in the target IANA timezone.
   */
  private static localMidnightUtc(dateKey: string, timeZone: string): Date {
    const [y, m, d] = dateKey.split('-').map(Number);
    const guessUtc = Date.UTC(y!, m! - 1, d!, 0, 0, 0);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(new Date(guessUtc));

    const getNum = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const localAsUtc = Date.UTC(
      getNum('year'),
      getNum('month') - 1,
      getNum('day'),
      getNum('hour') % 24,
      getNum('minute'),
      getNum('second')
    );
    const offsetMs = localAsUtc - guessUtc;
    return new Date(guessUtc - offsetMs);
  }
}
