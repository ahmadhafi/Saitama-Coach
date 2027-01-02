import type {
  DailyWellnessLog,
  UserProfile,
  WorkoutHistoryEntry,
} from '../../domain/types';
import type { DailyNutritionTargets } from '../../domain/nutrition';
import { computeDailyReadiness, type ReadinessSummary } from '../../domain/gymScience';
import type { HealthMetricsSnapshot } from './HealthConnectAggregator';
import { HealthConnectSourceRegistry } from './HealthConnectSourceRegistry';
import type { LiveChartPoint } from './LiveWorkoutHeartRateStore';
import type { WearableManager } from './WearableManager';

export interface ResolvedLiveHeartRate {
  kind: 'live' | 'none';
  bpm: number | null;
  averageBpm: number | null;
  maxBpm: number | null;
  minBpm: number | null;
  deviceName: string | null;
  lastReceivedAtMs: number | null;
  connectionStatus: string;
  chartData: readonly LiveChartPoint[];
  sourceLabelId: string;
  sourceLabelEn: string;
}

export interface ResolvedDisplayHeartRate {
  /** 'live' ONLY for fresh BLE/live streaming; 'last_recorded' for Health Connect/history; 'none' when absent */
  kind: 'live' | 'last_recorded' | 'none';
  bpm: number | null;
  labelId: string;
  labelEn: string;
  sourceName: string | null;
  timestampISO: string | null;
  chartData: readonly LiveChartPoint[];
}

export interface HomeWearableSummary {
  dailySteps: number | null;
  stepGoal: number;
  dailyActivityProgressPct: number | null;
  activeCaloriesKcal: number | null;
  totalCaloriesKcal: number | null;
  sleepDurationHours: number | null;
  heartRate: ResolvedDisplayHeartRate;
  lastSyncAtISO: string | null;
  connectedDeviceLabelId: string;
  connectedDeviceLabelEn: string;
  isLiveStreaming: boolean;
  hasAnyWearableData: boolean;
}

export interface NutritionEnergyBreakdown {
  caloriesConsumed: number;
  activeCaloriesBurned: number | null;
  totalCaloriesBurned: number | null;
  dailyCalorieTarget: number;
  remainingCalorieBudget: number;
  activityAlreadyInTarget: true;
  lastSyncAtISO: string | null;
}

export interface BiometricsWearableViewModel {
  hasHealthConnectData: boolean;
  isDeviceConnected: boolean;
  connectionLabelId: string;
  connectionLabelEn: string;
  sleepDurationHours: number | null;
  sleepSource: 'health_connect' | 'manual' | 'none';
  sleepStages: {
    deepMinutes: number;
    lightMinutes: number;
    remMinutes: number;
    awakeMinutes: number;
    actualSleepMinutes: number;
  } | null;
  heartRateHistory: {
    latestBpm: number | null;
    averageBpm: number | null;
    minBpm: number | null;
    maxBpm: number | null;
  };
  restingHeartRateBpm: number | null;
  hrvMs: number | null;
  spo2Pct: number | null;
  /** True ONLY when real user wellness check-in or real sleep data exists — prevents fabricated recovery scores */
  hasValidRecoveryInputs: boolean;
  internalReadiness: ReadinessSummary | null;
  weeklySleepAvgHours: number | null;
  weeklyHrvAvgMs: number | null;
  weeklyDayBars: Array<{ dateISO: string; pct: number | null }>;
  lastSyncAtISO: string | null;
}

export interface WorkoutHeartRateMetadata {
  heartRateAverage?: number;
  heartRateMaximum?: number;
  heartRateMinimum?: number;
  heartRateSource?: string;
  heartRateSampleCount?: number;
  wearableBrand?: string;
  wearableModel?: string;
  wearableConnectionMethod?: string;
}

export interface HealthConnectWorkoutCandidate {
  externalId?: string;
  dateISO: string;
  startTimeISO: string;
  endTimeISO: string;
  durationSec: number;
}

const DEFAULT_DAILY_STEP_GOAL = 8000;

function extractActualSleepMinutes(hc: HealthMetricsSnapshot | null): number | null {
  if (!hc) return null;
  if (hc.sleepSessions.length > 0) {
    const latest = hc.sleepSessions[hc.sleepSessions.length - 1]!;
    if (Number.isFinite(latest.actualSleepMinutes) && latest.actualSleepMinutes > 0) {
      return latest.actualSleepMinutes;
    }
  }
  if (hc.sleepStages && Number.isFinite(hc.sleepStages.actualSleepMinutes) && hc.sleepStages.actualSleepMinutes > 0) {
    return hc.sleepStages.actualSleepMinutes;
  }
  return null;
}

/**
 * Priority 1 (Section 07): LIVE HEART RATE
 * 1. Fresh BLE measurement (`isLiveIndicatorVisible && currentBpm !== null`)
 * 2. Other verified live source (reserved extension hook)
 * 3. No live data (NEVER returns stale BPM as live)
 */
export function resolveLiveHeartRate(wearable: WearableManager): ResolvedLiveHeartRate {
  const snap = wearable.liveHeartRate.getSnapshot();
  if (snap.isLiveIndicatorVisible && snap.currentBpm !== null) {
    return {
      kind: 'live',
      bpm: snap.currentBpm,
      averageBpm: snap.averageBpm,
      maxBpm: snap.maxBpm,
      minBpm: snap.minBpm,
      deviceName: snap.deviceName,
      lastReceivedAtMs: snap.lastReceivedAtMs,
      connectionStatus: snap.connectionStatus,
      chartData: snap.chartData,
      sourceLabelId: 'Live heart rate',
      sourceLabelEn: 'Live heart rate',
    };
  }

  return {
    kind: 'none',
    bpm: null,
    averageBpm: snap.averageBpm,
    maxBpm: snap.maxBpm,
    minBpm: snap.minBpm,
    deviceName: snap.deviceName,
    lastReceivedAtMs: snap.lastReceivedAtMs,
    connectionStatus: snap.connectionStatus,
    chartData: snap.chartData,
    sourceLabelId: 'Tidak ada data langsung',
    sourceLabelEn: 'No live data',
  };
}

/**
 * Priority 2 (Section 07): DISPLAY HEART RATE (Live -> Historical)
 * - Live streaming -> strictly labeled "Live heart rate"
 * - Health Connect / local history -> strictly labeled "Last recorded heart rate"
 * - Missing -> strictly `null` (NEVER coerced to 0)
 */
export function resolveDisplayHeartRate(
  wearable: WearableManager,
  userId: string,
  localHistory: readonly WorkoutHistoryEntry[] = []
): ResolvedDisplayHeartRate {
  const live = resolveLiveHeartRate(wearable);
  if (live.kind === 'live' && live.bpm !== null) {
    return {
      kind: 'live',
      bpm: live.bpm,
      labelId: 'Live heart rate',
      labelEn: 'Live heart rate',
      sourceName: live.deviceName ?? 'BLE Heart Rate',
      timestampISO: live.lastReceivedAtMs ? new Date(live.lastReceivedAtMs).toISOString() : null,
      chartData: live.chartData,
    };
  }

  // Historical priority 1 & 2: User-preferred or trusted Health Connect source
  const hcSnap = wearable.healthSync.getLatestSnapshot(userId);
  const preferredPkg = wearable.sourceRegistry.getPrimarySource(userId, 'heart_rate');

  if (hcSnap) {
    // If user chose a preferred source, prefer latest sample from that source when present
    if (preferredPkg && hcSnap.heartRateHistory.length > 0) {
      const preferredRecords = hcSnap.heartRateHistory.filter(
        (m) => m.sourceApplication === preferredPkg
      );
      const latestPref = preferredRecords[preferredRecords.length - 1];
      if (latestPref && Number.isFinite(latestPref.value) && latestPref.value > 0) {
        return {
          kind: 'last_recorded',
          bpm: Math.round(latestPref.value),
          labelId: 'Last recorded heart rate',
          labelEn: 'Last recorded heart rate',
          sourceName: HealthConnectSourceRegistry.classify(preferredPkg).displayName,
          timestampISO: latestPref.measurementTimestamp,
          chartData: [],
        };
      }
    }

    if (hcSnap.latestHeartRate && Number.isFinite(hcSnap.latestHeartRate.bpm) && hcSnap.latestHeartRate.bpm > 0) {
      const srcName = HealthConnectSourceRegistry.classify(
        hcSnap.latestHeartRate.sourceApplication
      ).displayName;
      return {
        kind: 'last_recorded',
        bpm: Math.round(hcSnap.latestHeartRate.bpm),
        labelId: 'Last recorded heart rate',
        labelEn: 'Last recorded heart rate',
        sourceName: srcName,
        timestampISO: hcSnap.latestHeartRate.timestamp,
        chartData: [],
      };
    }
  }

  // Historical priority 3: Legitimate local workout history HR
  const latestWithHr = localHistory.find(
    (h) => typeof h.heartRateAverage === 'number' && Number.isFinite(h.heartRateAverage) && h.heartRateAverage > 0
  );
  if (latestWithHr && latestWithHr.heartRateAverage !== undefined) {
    return {
      kind: 'last_recorded',
      bpm: Math.round(latestWithHr.heartRateAverage),
      labelId: 'Last recorded heart rate',
      labelEn: 'Last recorded heart rate',
      sourceName: latestWithHr.heartRateSource ?? latestWithHr.wearableBrand ?? 'Coach Saitama',
      timestampISO: latestWithHr.createdAtISO,
      chartData: [],
    };
  }

  return {
    kind: 'none',
    bpm: null,
    labelId: 'Last recorded heart rate',
    labelEn: 'Last recorded heart rate',
    sourceName: null,
    timestampISO: null,
    chartData: [],
  };
}

/**
 * Section 01: Home Dashboard Wearable Summary (zero fake defaults; null when unavailable).
 */
export function buildHomeWearableSummary(
  wearable: WearableManager,
  userId: string,
  localHistory: readonly WorkoutHistoryEntry[] = []
): HomeWearableSummary {
  const syncDiag = wearable.healthSync.getDiagnostics();
  const hc = wearable.healthSync.getLatestSnapshot(userId);
  const hcAvail = wearable.healthConnect.checkAvailability();
  const bleSnap = wearable.liveHeartRate.getSnapshot();
  const hr = resolveDisplayHeartRate(wearable, userId, localHistory);

  const dailySteps = hc?.todaySteps ?? null;
  const dailyActivityProgressPct =
    dailySteps !== null
      ? Math.min(100, Math.round((dailySteps / DEFAULT_DAILY_STEP_GOAL) * 100))
      : null;
  const activeCaloriesKcal = hc?.activeCaloriesBurned ?? null;
  const totalCaloriesKcal = hc?.totalCaloriesBurned ?? null;
  const actualSleepMin = extractActualSleepMinutes(hc);
  const sleepDurationHours =
    actualSleepMin !== null ? Number((actualSleepMin / 60).toFixed(2)) : null;

  const isLiveStreaming = hr.kind === 'live';
  const hcAuthorized =
    hcAvail.authorizationState === 'authorized' || hcAvail.authorizationState === 'partial';

  let connectedDeviceLabelId = 'Belum terhubung';
  let connectedDeviceLabelEn = 'Not connected';
  if (isLiveStreaming) {
    connectedDeviceLabelId = `${bleSnap.deviceName || 'BLE HR'} • LIVE`;
    connectedDeviceLabelEn = `${bleSnap.deviceName || 'BLE HR'} • LIVE`;
  } else if (bleSnap.connectionStatus === 'reconnecting' || bleSnap.connectionStatus === 'connection_lost') {
    connectedDeviceLabelId = 'Sinyal BLE terputus';
    connectedDeviceLabelEn = 'BLE signal lost';
  } else if (hcAuthorized && syncDiag.detectedSources.length > 0) {
    const firstName = HealthConnectSourceRegistry.classify(syncDiag.detectedSources[0]!).displayName;
    connectedDeviceLabelId = `Health Connect (${firstName})`;
    connectedDeviceLabelEn = `Health Connect (${firstName})`;
  } else if (hcAuthorized) {
    connectedDeviceLabelId = 'Health Connect Aktif';
    connectedDeviceLabelEn = 'Health Connect Active';
  }

  const hasAnyWearableData =
    dailySteps !== null ||
    activeCaloriesKcal !== null ||
    totalCaloriesKcal !== null ||
    sleepDurationHours !== null ||
    hr.bpm !== null;

  return {
    dailySteps,
    stepGoal: DEFAULT_DAILY_STEP_GOAL,
    dailyActivityProgressPct,
    activeCaloriesKcal,
    totalCaloriesKcal,
    sleepDurationHours,
    heartRate: hr,
    lastSyncAtISO: hc ? syncDiag.lastSuccessfulSyncAt : null,
    connectedDeviceLabelId,
    connectedDeviceLabelEn,
    isLiveStreaming,
    hasAnyWearableData,
  };
}

/**
 * Section 04: Nutrition Energy Breakdown without double-counting smartwatch calories.
 * Existing `computeNutritionTargets()` already includes `ACTIVITY_MULTIPLIER` in TDEE,
 * so dailyCalorieTarget and remainingCalorieBudget are preserved without adding smartwatch burn twice.
 */
export function buildNutritionEnergyBreakdown(
  targets: DailyNutritionTargets,
  caloriesConsumed: number,
  wearable: WearableManager,
  userId: string
): NutritionEnergyBreakdown {
  const syncDiag = wearable.healthSync.getDiagnostics();
  const hc = wearable.healthSync.getLatestSnapshot(userId);

  return {
    caloriesConsumed: Math.max(0, Math.round(caloriesConsumed)),
    activeCaloriesBurned: hc?.activeCaloriesBurned ?? null,
    totalCaloriesBurned: hc?.totalCaloriesBurned ?? null,
    dailyCalorieTarget: targets.calories,
    remainingCalorieBudget: Math.max(0, targets.calories - Math.round(caloriesConsumed)),
    activityAlreadyInTarget: true,
    lastSyncAtISO: hc ? syncDiag.lastSuccessfulSyncAt : null,
  };
}

/**
 * Section 05: Recovery & Biometrics View Model.
 * Strictly avoids fabricating sleep, HRV, SpO2, weekly trends, or readiness scores when real inputs are absent.
 */
export function buildBiometricsWearableViewModel(
  wearable: WearableManager,
  userId: string,
  todayWellness: DailyWellnessLog | null,
  allWellnessLogs: Readonly<Record<string, DailyWellnessLog>>,
  profile: UserProfile,
  recentSevenDateISOs: readonly string[]
): BiometricsWearableViewModel {
  const syncDiag = wearable.healthSync.getDiagnostics();
  const hc = wearable.healthSync.getLatestSnapshot(userId);
  const hcAvail = wearable.healthConnect.checkAvailability();
  const bleSnap = wearable.liveHeartRate.getSnapshot();

  const actualSleepMin = extractActualSleepMinutes(hc);
  const hcSleepHours =
    actualSleepMin !== null ? Number((actualSleepMin / 60).toFixed(2)) : null;
  const manualSleepHours =
    todayWellness?.sleepHours !== undefined && todayWellness.sleepHours > 0
      ? todayWellness.sleepHours
      : null;

  const sleepDurationHours = hcSleepHours ?? manualSleepHours ?? null;
  const sleepSource: 'health_connect' | 'manual' | 'none' =
    hcSleepHours !== null ? 'health_connect' : manualSleepHours !== null ? 'manual' : 'none';

  const stageObj = hc?.sleepStages ?? hc?.sleepSessions[hc.sleepSessions.length - 1]?.stages ?? null;
  const hasStageBreakdown =
    stageObj !== null &&
    stageObj.actualSleepMinutes > 0 &&
    (stageObj.deepMinutes > 0 || stageObj.lightMinutes > 0 || stageObj.remMinutes > 0);

  const sleepStages = hasStageBreakdown && stageObj
    ? {
        deepMinutes: stageObj.deepMinutes,
        lightMinutes: stageObj.lightMinutes,
        remMinutes: stageObj.remMinutes,
        awakeMinutes: stageObj.awakeMinutes,
        actualSleepMinutes: stageObj.actualSleepMinutes,
      }
    : null;

  const hrvMs = hc?.hrvRmssdMs ?? null;
  const spo2Pct = hc?.oxygenSaturationPct ?? null;

  const heartRateHistory = {
    latestBpm: hc?.latestHeartRate?.bpm ?? null,
    averageBpm: hc?.averageHeartRate ?? null,
    minBpm: hc?.minHeartRate ?? null,
    maxBpm: hc?.maxHeartRate ?? null,
  };
  const restingHeartRateBpm = hc?.minHeartRate ?? null;

  // Evaluate whether valid recovery inputs exist before computing Coach Saitama's internal readiness score
  const hasManualCheckIn = Boolean(
    todayWellness &&
      (todayWellness.sleepHours !== undefined ||
        todayWellness.sleepQuality !== undefined ||
        todayWellness.soreness !== undefined ||
        todayWellness.mood !== undefined)
  );
  const hasValidRecoveryInputs = hasManualCheckIn || hcSleepHours !== null;

  const effectiveWellness: DailyWellnessLog | null = hasValidRecoveryInputs
    ? {
        dateISO: todayWellness?.dateISO ?? new Date().toISOString().slice(0, 10),
        waterMl: todayWellness?.waterMl ?? 0,
        meals: todayWellness?.meals ?? [],
        updatedAtISO: todayWellness?.updatedAtISO ?? new Date().toISOString(),
        ...(todayWellness ?? {}),
        ...(sleepDurationHours !== null ? { sleepHours: sleepDurationHours } : {}),
      }
    : null;

  const internalReadiness = hasValidRecoveryInputs
    ? computeDailyReadiness(effectiveWellness, profile)
    : null;

  // Weekly 7-day bars strictly from real daily wellness sleep/recovery entries (null when no data)
  const sleepSamples: number[] = [];
  const weeklyDayBars = recentSevenDateISOs.map((dateISO) => {
    const w = allWellnessLogs[dateISO];
    const hrs =
      w?.sleepHours !== undefined && w.sleepHours > 0
        ? w.sleepHours
        : dateISO === recentSevenDateISOs[recentSevenDateISOs.length - 1]
          ? hcSleepHours
          : null;
    if (hrs !== null) {
      sleepSamples.push(hrs);
      return { dateISO, pct: Math.max(15, Math.min(100, Math.round((hrs / 8.5) * 100))) };
    }
    return { dateISO, pct: null };
  });

  const weeklySleepAvgHours =
    sleepSamples.length > 0
      ? Number((sleepSamples.reduce((a, b) => a + b, 0) / sleepSamples.length).toFixed(2))
      : null;

  const hcAuthorized =
    hcAvail.authorizationState === 'authorized' || hcAvail.authorizationState === 'partial';
  const isDeviceConnected = bleSnap.isLiveIndicatorVisible || hcAuthorized;

  let connectionLabelId = 'Belum terhubung';
  let connectionLabelEn = 'Not connected';
  if (bleSnap.isLiveIndicatorVisible) {
    connectionLabelId = `${bleSnap.deviceName || 'BLE HR'} • LIVE`;
    connectionLabelEn = `${bleSnap.deviceName || 'BLE HR'} • LIVE`;
  } else if (hcAuthorized) {
    connectionLabelId = 'Health Connect Aktif';
    connectionLabelEn = 'Health Connect Active';
  }

  return {
    hasHealthConnectData: Boolean(
      hc &&
        (hc.todaySteps !== null ||
          hc.latestHeartRate !== null ||
          hcSleepHours !== null ||
          hrvMs !== null ||
          spo2Pct !== null)
    ),
    isDeviceConnected,
    connectionLabelId,
    connectionLabelEn,
    sleepDurationHours,
    sleepSource,
    sleepStages,
    heartRateHistory,
    restingHeartRateBpm,
    hrvMs,
    spo2Pct,
    hasValidRecoveryInputs,
    internalReadiness,
    weeklySleepAvgHours,
    weeklyHrvAvgMs: hrvMs,
    weeklyDayBars,
    lastSyncAtISO: hc ? syncDiag.lastSuccessfulSyncAt : null,
  };
}

/**
 * Section 06: Build optional backward-compatible WorkoutHistoryEntry HR metadata.
 * Returns empty object when no real wearable HR samples were captured during the workout.
 */
export function buildWorkoutHeartRateMetadata(wearable: WearableManager): WorkoutHeartRateMetadata {
  const snap = wearable.liveHeartRate.getSnapshot();
  if (snap.sampleCount <= 0 || snap.averageBpm === null) {
    return {};
  }

  const bleDevice = wearable.bluetooth.getActiveDevice();
  const brand = bleDevice?.brand ?? 'generic';
  const meta: WorkoutHeartRateMetadata = {
    heartRateAverage: Math.round(snap.averageBpm),
    heartRateSampleCount: snap.sampleCount,
    heartRateSource: snap.deviceName ?? bleDevice?.name ?? 'BLE Heart Rate Monitor',
    wearableBrand: brand,
    wearableConnectionMethod: bleDevice?.connectionMethod ?? 'bluetooth_le',
  };

  if (snap.maxBpm !== null) meta.heartRateMaximum = Math.round(snap.maxBpm);
  if (snap.minBpm !== null) meta.heartRateMinimum = Math.round(snap.minBpm);
  if (bleDevice?.model) meta.wearableModel = bleDevice.model;

  return meta;
}

/**
 * Section 06: Prevent duplicating workouts already logged by Coach Saitama when reading from Health Connect.
 */
export function isDuplicateHealthConnectWorkout(
  existingHistory: readonly WorkoutHistoryEntry[],
  candidate: HealthConnectWorkoutCandidate
): boolean {
  const candStartMs = Date.parse(candidate.startTimeISO);
  const candEndMs = Date.parse(candidate.endTimeISO);

  for (const entry of existingHistory) {
    if (candidate.externalId && entry.id === candidate.externalId) {
      return true;
    }
    if (entry.dateISO !== candidate.dateISO) {
      continue;
    }

    const entryEndMs = Date.parse(entry.createdAtISO);
    if (!Number.isFinite(entryEndMs) || !Number.isFinite(candStartMs) || !Number.isFinite(candEndMs)) {
      // Fallback: same date and very similar duration (within 3 min)
      if (Math.abs(entry.durationSec - candidate.durationSec) <= 180) {
        return true;
      }
      continue;
    }

    const entryStartMs = entryEndMs - Math.max(60, entry.durationSec) * 1000;
    const toleranceMs = 5 * 60 * 1000; // 5-minute clock/sync tolerance
    const overlaps =
      candStartMs <= entryEndMs + toleranceMs && candEndMs >= entryStartMs - toleranceMs;
    if (overlaps) {
      return true;
    }
  }

  return false;
}
