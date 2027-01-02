import { describe, expect, it } from 'vitest';
import { computeNutritionTargets } from '../src/domain/nutrition';
import type { UserProfile, WorkoutHistoryEntry } from '../src/domain/types';
import {
  buildBiometricsWearableViewModel,
  buildHomeWearableSummary,
  buildNutritionEnergyBreakdown,
  buildWorkoutHeartRateMetadata,
  HEALTH_CONNECT_PERMISSION_MAP,
  isDuplicateHealthConnectWorkout,
  resolveDisplayHeartRate,
  resolveLiveHeartRate,
  WearableManager,
  type HealthConnectTransport,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
  type RawHealthRecord,
} from '../src/services/wearable';

function makeTestProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'default',
    heightCm: 172,
    weightKg: 70,
    sex: 'male',
    ageYears: 28,
    nutritionGoal: 'maintain',
    activityLevel: 'moderate',
    maxDumbbellKg: 20,
    dumbbellIncrementKg: 1.25,
    theme: 'dark',
    voiceEnabled: true,
    debugOverlayDefault: false,
    targetGuideDefault: true,
    reminderTimeHHMM: '06:30',
    reminderMinutesBefore: 15,
    reducedMode: { active: false, reason: 'fasting' },
    baseline: null,
    workingWeightsKg: {
      goblet_squat: 12,
      floor_press: 10,
      one_arm_row: 10,
      rdl: 12,
      plank: 0,
      reverse_lunge: 8,
      overhead_press: 8,
      glute_bridge: 12,
      dead_bug: 0,
    },
    ...overrides,
  };
}

function makeAuthorizedAndroidBridge(): NativeAndroidBridge {
  const allPerms = Array.from(new Set(Object.values(HEALTH_CONNECT_PERMISSION_MAP)));
  const caps: NativeAndroidWearableCapabilities = {
    platform: 'android-native-webview',
    sdkInt: 35,
    trustedOrigin: true,
    googleServicesAvailable: true,
    ble: {
      hardwareSupported: true,
      adapterEnabled: true,
      permissionsGranted: true,
      requiredPermissions: ['android.permission.BLUETOOTH_SCAN', 'android.permission.BLUETOOTH_CONNECT'],
      missingPermissions: [],
    },
    healthConnect: {
      status: 'available_platform_api34',
      providerAvailable: true,
      providerVersionCode: -1,
      platformApiSupported: true,
      garminHealthConnectSupported: true,
      declaredPermissions: allPerms,
      missingPermissions: [],
      grantedCount: allPerms.length,
      totalCount: allPerms.length,
    },
  };
  return {
    getWearableCapabilities: () => JSON.stringify(caps),
  };
}

function makeMultiDeviceTransport(records: RawHealthRecord[], origins: string[]): HealthConnectTransport {
  return {
    async listDetectedDataOrigins() {
      return origins;
    },
    async readRecords() {
      return records;
    },
    async aggregate() {
      return {
        stepsTotal: 6400,
        activeCaloriesKcal: 420,
        totalCaloriesKcal: 2150,
        distanceMeters: 4800,
        heartRateAvgBpm: 74,
        heartRateMinBpm: 56,
        heartRateMaxBpm: 148,
        sleepDurationMinutes: 450,
        dataOrigins: origins,
      };
    },
  };
}

describe('Phase 08 — Real Wearable Data Integration & Edge Cases', () => {
  it('handles workout & dashboard cleanly without a smartwatch (null for missing data, zero fake values)', () => {
    const wearable = new WearableManager({ bridgeProvider: () => null });
    const home = buildHomeWearableSummary(wearable, 'user_offline', []);
    expect(home.dailySteps).toBeNull();
    expect(home.dailyActivityProgressPct).toBeNull();
    expect(home.activeCaloriesKcal).toBeNull();
    expect(home.totalCaloriesKcal).toBeNull();
    expect(home.sleepDurationHours).toBeNull();
    expect(home.heartRate.kind).toBe('none');
    expect(home.heartRate.bpm).toBeNull();
    expect(home.isLiveStreaming).toBe(false);

    const workoutMeta = buildWorkoutHeartRateMetadata(wearable);
    expect(workoutMeta).toEqual({});
  });

  it('prioritizes fresh BLE live heart rate over Health Connect and labels each honestly', async () => {
    const nowIso = new Date().toISOString();
    const origins = ['com.garmin.android.apps.connectmobile', 'com.sec.android.app.shealth'];
    const records: RawHealthRecord[] = [
      {
        metricType: 'heart_rate',
        value: 68,
        unit: 'bpm',
        startTime: nowIso,
        endTime: nowIso,
        measurementTimestamp: nowIso,
        sourceApplication: 'com.garmin.android.apps.connectmobile',
        connectionMethod: 'health_connect',
      },
      {
        metricType: 'heart_rate',
        value: 76,
        unit: 'bpm',
        startTime: nowIso,
        endTime: nowIso,
        measurementTimestamp: nowIso,
        sourceApplication: 'com.sec.android.app.shealth',
        connectionMethod: 'health_connect',
      },
    ];

    const wearable = new WearableManager({
      bridgeProvider: () => makeAuthorizedAndroidBridge(),
      healthConnectTransport: makeMultiDeviceTransport(records, origins),
    });

    await wearable.healthSync.syncNow('user_a', 'today');

    // Multi-device primary source preference (Samsung Health chosen by user)
    wearable.sourceRegistry.setPrimarySource('user_a', 'heart_rate', 'com.sec.android.app.shealth');
    const hcHr = resolveDisplayHeartRate(wearable, 'user_a');
    expect(hcHr.kind).toBe('last_recorded');
    expect(hcHr.bpm).toBe(76);
    expect(hcHr.labelEn).toBe('Last recorded heart rate');
    expect(hcHr.sourceName).toBe('Samsung Health');

    // Fresh BLE stream immediately takes priority and switches label to "Live heart rate"
    wearable.liveHeartRate.setConnectionState('connected', {
      id: 'dev-1',
      name: 'Garmin HRM-Dual',
    });
    const t0 = Date.now();
    wearable.liveHeartRate.recordMeasurement(
      {
        bpm: 138,
        timestampISO: nowIso,
        deviceId: 'dev-1',
        deviceName: 'Garmin HRM-Dual',
        brand: 'garmin',
        dataQuality: 'verified',
      },
      t0
    );
    wearable.liveHeartRate.recordMeasurement(
      {
        bpm: 146,
        timestampISO: nowIso,
        deviceId: 'dev-1',
        deviceName: 'Garmin HRM-Dual',
        brand: 'garmin',
        dataQuality: 'verified',
      },
      t0 + 1000
    );

    const liveHr = resolveDisplayHeartRate(wearable, 'user_a');
    expect(liveHr.kind).toBe('live');
    expect(liveHr.bpm).toBe(146);
    expect(liveHr.labelEn).toBe('Live heart rate');

    // Workout metadata captures real average/max/min/sampleCount
    const meta = buildWorkoutHeartRateMetadata(wearable);
    expect(meta.heartRateAverage).toBe(142);
    expect(meta.heartRateMaximum).toBe(146);
    expect(meta.heartRateMinimum).toBe(138);
    expect(meta.heartRateSampleCount).toBe(2);
    expect(meta.heartRateSource).toBe('Garmin HRM-Dual');

    // Mid-workout BLE disconnect / stale check: NEVER shows stale data as live
    wearable.liveHeartRate.evaluateFreshness(t0 + 25_000);
    const afterStale = resolveLiveHeartRate(wearable);
    expect(afterStale.kind).toBe('none');
    expect(afterStale.bpm).toBeNull();
  });

  it('keeps Nutrition daily calorie target untouched and never double-counts smartwatch active calories', async () => {
    const origins = ['com.garmin.android.apps.connectmobile'];
    const wearable = new WearableManager({
      bridgeProvider: () => makeAuthorizedAndroidBridge(),
      healthConnectTransport: makeMultiDeviceTransport([], origins),
    });
    await wearable.healthSync.syncNow('user_a', 'today');

    const profile = makeTestProfile();
    const targets = computeNutritionTargets(profile, 70, true);
    const breakdown = buildNutritionEnergyBreakdown(targets, 1200, wearable, 'user_a');

    expect(breakdown.caloriesConsumed).toBe(1200);
    expect(breakdown.activeCaloriesBurned).toBe(420);
    expect(breakdown.totalCaloriesBurned).toBe(2150);
    expect(breakdown.dailyCalorieTarget).toBe(targets.calories);
    // Remaining budget MUST NOT add 420 active kcal on top of activity-adjusted TDEE target
    expect(breakdown.remainingCalorieBudget).toBe(Math.max(0, targets.calories - 1200));
    expect(breakdown.activityAlreadyInTarget).toBe(true);
  });

  it('does not fabricate Biometrics recovery score, sleep, HRV, or SpO2 when real data is absent', () => {
    const wearable = new WearableManager({ bridgeProvider: () => null });
    const profile = makeTestProfile();
    const weekDates = [
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
    ];
    const bio = buildBiometricsWearableViewModel(wearable, 'user_a', null, {}, profile, weekDates);

    expect(bio.hasValidRecoveryInputs).toBe(false);
    expect(bio.internalReadiness).toBeNull();
    expect(bio.sleepDurationHours).toBeNull();
    expect(bio.sleepStages).toBeNull();
    expect(bio.hrvMs).toBeNull();
    expect(bio.spo2Pct).toBeNull();
    expect(bio.restingHeartRateBpm).toBeNull();
    expect(bio.weeklySleepAvgHours).toBeNull();
    expect(bio.weeklyDayBars.every((b) => b.pct === null)).toBe(true);
  });

  it('prevents duplicating Coach Saitama workouts when inspecting Health Connect workout candidates', () => {
    const existing: WorkoutHistoryEntry[] = [
      {
        id: 'wk_1001',
        dateISO: '2026-12-29',
        title: 'Full Body Strength',
        programId: 'full_body_beg',
        dayNumber: 1,
        durationSec: 1800,
        kcal: 240,
        completedExercises: 12,
        totalExercises: 12,
        cameraValidReps: 96,
        cameraRejectedReps: 4,
        createdAtISO: '2026-12-29T08:30:00.000Z',
      },
    ];

    // Overlapping HC workout within ±5 min -> duplicate
    expect(
      isDuplicateHealthConnectWorkout(existing, {
        dateISO: '2026-12-29',
        startTimeISO: '2026-12-29T08:02:00.000Z',
        endTimeISO: '2026-12-29T08:31:00.000Z',
        durationSec: 1740,
      })
    ).toBe(true);

    // Distinct evening session same day -> NOT duplicate
    expect(
      isDuplicateHealthConnectWorkout(existing, {
        dateISO: '2026-12-29',
        startTimeISO: '2026-12-29T18:00:00.000Z',
        endTimeISO: '2026-12-29T18:30:00.000Z',
        durationSec: 1800,
      })
    ).toBe(false);
  });

  it('isolates wearable state on logout and account switch so user B never sees user A metrics', async () => {
    const nowIso = new Date().toISOString();
    const origins = ['com.garmin.android.apps.connectmobile'];
    const wearable = new WearableManager({
      bridgeProvider: () => makeAuthorizedAndroidBridge(),
      healthConnectTransport: makeMultiDeviceTransport(
        [
          {
            metricType: 'heart_rate',
            value: 71,
            unit: 'bpm',
            startTime: nowIso,
            endTime: nowIso,
            measurementTimestamp: nowIso,
            sourceApplication: origins[0]!,
            connectionMethod: 'health_connect',
          },
        ],
        origins
      ),
    });

    await wearable.healthSync.syncNow('user_hafi', 'today');
    wearable.liveHeartRate.setConnectionState('connected', {
      id: 'dev-hafi',
      name: 'Garmin Watch',
    });
    wearable.liveHeartRate.recordMeasurement(
      {
        bpm: 132,
        timestampISO: nowIso,
        deviceId: 'dev-hafi',
        deviceName: 'Garmin Watch',
        brand: 'garmin',
        dataQuality: 'verified',
      },
      Date.now()
    );

    expect(buildHomeWearableSummary(wearable, 'user_hafi').dailySteps).toBe(6400);

    // Logout & switch to user_lila
    await wearable.resetForUser('user_hafi');

    const lilaHome = buildHomeWearableSummary(wearable, 'user_lila');
    expect(lilaHome.dailySteps).toBeNull();
    expect(lilaHome.heartRate.bpm).toBeNull();
    expect(lilaHome.isLiveStreaming).toBe(false);
    expect(buildWorkoutHeartRateMetadata(wearable)).toEqual({});
  });
});
