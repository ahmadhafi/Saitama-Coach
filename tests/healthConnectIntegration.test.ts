import { describe, expect, it, vi } from 'vitest';
import {
  HealthConnectAggregator,
  HealthConnectSourceRegistry,
  HEALTH_CONNECT_PERMISSION_MAP,
  type HealthConnectTransport,
  type NativeAggregatePayload,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
  type RawHealthRecord,
  WearableError,
  WearableManager,
} from '../src/services/wearable';
import { buildHealthConnectDiagnosticsHtml } from '../src/ui/components/HealthConnectDiagnosticsPanel';

function makeBridge(
  caps: NativeAndroidWearableCapabilities,
  spies?: { requestForMetrics?: (metricsCsv: string) => void }
): NativeAndroidBridge {
  return {
    getWearableCapabilities: () => JSON.stringify(caps),
    requestHealthConnectPermissionsForMetrics: spies?.requestForMetrics ?? vi.fn<(metricsCsv: string) => void>(),
    requestHealthConnectPermissions: vi.fn(),
    openHealthConnectSettings: vi.fn(),
  };
}

function makeAndroid14Caps(
  overrides?: Partial<NativeAndroidWearableCapabilities>
): NativeAndroidWearableCapabilities {
  const allPerms = Array.from(new Set(Object.values(HEALTH_CONNECT_PERMISSION_MAP)));
  return {
    platform: 'android-native-webview',
    sdkInt: 34,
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
    ...overrides,
  };
}

describe('Phase 04 — Real Health Connect Data Integration', () => {
  describe('Step 1 — Availability & Garmin Android 14+ Requirement', () => {
    it('detects web_unavailable with REQUIRES PHYSICAL DEVICE and keeps workouts unaffected', () => {
      const manager = new WearableManager({ bridgeProvider: () => null });
      const report = manager.healthConnect.checkAvailability();
      expect(report.available).toBe(false);
      expect(report.status).toBe('web_unavailable');
      expect(report.requiresPhysicalDevice).toBe(true);
      expect(report.workoutsUnaffected).toBe(true);
      expect(report.garminRequiresAndroid14).toBe(true);
      expect(report.garminNoticeId).toContain('Android 14');
    });

    it('distinguishes install_required, update_required, unsupported_os, and Android 14+ available', () => {
      const installReqMgr = new WearableManager({
        bridgeProvider: () =>
          makeBridge(
            makeAndroid14Caps({
              sdkInt: 33,
              healthConnect: {
                status: 'provider_not_installed',
                providerAvailable: false,
                providerVersionCode: -1,
                platformApiSupported: false,
                garminHealthConnectSupported: false,
                declaredPermissions: [],
                missingPermissions: [],
                grantedCount: 0,
                totalCount: 0,
              },
            })
          ),
      });
      const rInstall = installReqMgr.healthConnect.checkAvailability();
      expect(rInstall.status).toBe('install_required');
      expect(rInstall.garminHealthConnectSupported).toBe(false);

      const updateReqMgr = new WearableManager({
        bridgeProvider: () =>
          makeBridge(
            makeAndroid14Caps({
              sdkInt: 33,
              healthConnect: {
                status: 'provider_update_required',
                providerAvailable: true,
                providerVersionCode: 500,
                platformApiSupported: false,
                garminHealthConnectSupported: false,
                declaredPermissions: [],
                missingPermissions: [],
                grantedCount: 0,
                totalCount: 0,
              },
            })
          ),
      });
      expect(updateReqMgr.healthConnect.checkAvailability().status).toBe('update_required');

      const okMgr = new WearableManager({
        bridgeProvider: () => makeBridge(makeAndroid14Caps({ sdkInt: 35 })),
      });
      const rOk = okMgr.healthConnect.checkAvailability();
      expect(rOk.available).toBe(true);
      expect(rOk.status).toBe('available');
      expect(rOk.garminHealthConnectSupported).toBe(true);
      expect(rOk.googleServicesAvailable).toBe(true);
    });
  });

  describe('Step 3 — Feature-Scoped On-Demand Permissions & All 16 Health Metrics', () => {
    it('requests ONLY feature-scoped permissions instead of asking for every permission at startup', async () => {
      const reqSpy = vi.fn();
      const manager = new WearableManager({
        bridgeProvider: () => makeBridge(makeAndroid14Caps(), { requestForMetrics: reqSpy }),
      });

      await manager.healthConnect.requestPermissionsForFeature('sleep');
      expect(reqSpy).toHaveBeenCalledWith('sleep_duration,sleep_stage');

      await manager.healthConnect.requestPermissionsForFeature('body');
      expect(reqSpy).toHaveBeenCalledWith('weight,body_fat');
    });

    it('reads and aggregates all 16 real health metrics cleanly without mixing active/total calories or fake zeros', async () => {
      const refNow = new Date('2026-12-29T10:00:00+07:00'); // 10:00 WIB
      const records: RawHealthRecord[] = [
        // Steps today (Garmin)
        {
          metricType: 'steps',
          value: 4120,
          unit: 'count',
          startTime: '2026-12-29T06:00:00+07:00',
          endTime: '2026-12-29T09:30:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'st-1',
          connectionMethod: 'health_connect',
          dataQuality: 'verified',
        },
        // Heart rate samples today
        {
          metricType: 'heart_rate',
          value: 62,
          unit: 'bpm',
          startTime: '2026-12-29T06:30:00+07:00',
          endTime: '2026-12-29T06:30:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'hr-1',
          connectionMethod: 'health_connect',
          dataQuality: 'verified',
        },
        {
          metricType: 'heart_rate',
          value: 148,
          unit: 'bpm',
          startTime: '2026-12-29T08:15:00+07:00',
          endTime: '2026-12-29T08:15:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'hr-2',
          connectionMethod: 'health_connect',
          dataQuality: 'verified',
        },
        // Midnight-crossing sleep session: 23:15 yesterday -> 06:45 today (450 min window)
        {
          metricType: 'sleep_duration',
          value: 450,
          unit: 'min',
          startTime: '2026-12-28T23:15:00+07:00',
          endTime: '2026-12-29T06:45:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'sleep-sess-1',
          connectionMethod: 'health_connect',
          dataQuality: 'verified',
        },
        // Sleep stages belonging to sleep-sess-1 (410 min actual sleep + 40 min awake = 450 min)
        {
          metricType: 'sleep_stage',
          value: 200,
          unit: 'min',
          startTime: '2026-12-28T23:15:00+07:00',
          endTime: '2026-12-29T02:35:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'sleep-sess-1:st0',
          connectionMethod: 'health_connect',
          metadata: { sessionId: 'sleep-sess-1', stageType: 'light', isAwake: false },
        },
        {
          metricType: 'sleep_stage',
          value: 110,
          unit: 'min',
          startTime: '2026-12-29T02:35:00+07:00',
          endTime: '2026-12-29T04:25:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'sleep-sess-1:st1',
          connectionMethod: 'health_connect',
          metadata: { sessionId: 'sleep-sess-1', stageType: 'deep', isAwake: false },
        },
        {
          metricType: 'sleep_stage',
          value: 100,
          unit: 'min',
          startTime: '2026-12-29T04:25:00+07:00',
          endTime: '2026-12-29T06:05:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'sleep-sess-1:st2',
          connectionMethod: 'health_connect',
          metadata: { sessionId: 'sleep-sess-1', stageType: 'rem', isAwake: false },
        },
        {
          metricType: 'sleep_stage',
          value: 40,
          unit: 'min',
          startTime: '2026-12-29T06:05:00+07:00',
          endTime: '2026-12-29T06:45:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'sleep-sess-1:st3',
          connectionMethod: 'health_connect',
          metadata: { sessionId: 'sleep-sess-1', stageType: 'awake', isAwake: true },
        },
        // Active calories & Total calories (strictly separate!)
        {
          metricType: 'active_calories',
          value: 380,
          unit: 'kcal',
          startTime: '2026-12-29T07:00:00+07:00',
          endTime: '2026-12-29T08:30:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'ac-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'total_calories',
          value: 1450,
          unit: 'kcal',
          startTime: '2026-12-29T00:00:00+07:00',
          endTime: '2026-12-29T09:30:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'tc-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'distance',
          value: 5200,
          unit: 'm',
          startTime: '2026-12-29T07:00:00+07:00',
          endTime: '2026-12-29T08:00:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'dist-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'weight',
          value: 71.4,
          unit: 'kg',
          startTime: '2026-12-29T06:50:00+07:00',
          endTime: '2026-12-29T06:50:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'wt-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'body_fat',
          value: 16.2,
          unit: '%',
          startTime: '2026-12-29T06:50:00+07:00',
          endTime: '2026-12-29T06:50:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'bf-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'hrv_rmssd',
          value: 68,
          unit: 'ms',
          startTime: '2026-12-29T06:40:00+07:00',
          endTime: '2026-12-29T06:40:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'hrv-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'oxygen_saturation',
          value: 98,
          unit: '%',
          startTime: '2026-12-29T06:40:00+07:00',
          endTime: '2026-12-29T06:40:00+07:00',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'spo2-1',
          connectionMethod: 'health_connect',
        },
      ];

      const nativeAgg: NativeAggregatePayload = {
        stepsTotal: 4250, // Native deduplicated HC aggregate takes precedence over raw sum
        activeCaloriesKcal: 380,
        totalCaloriesKcal: 1450,
        distanceMeters: 5200,
        heartRateAvgBpm: 105,
        heartRateMinBpm: 62,
        heartRateMaxBpm: 148,
        sleepDurationMinutes: 410,
        dataOrigins: ['com.garmin.android.apps.connectmobile'],
      };

      const transport: HealthConnectTransport = {
        listDetectedDataOrigins: async () => ['com.garmin.android.apps.connectmobile'],
        readRecords: async () => records,
        aggregate: async () => nativeAgg,
      };

      const manager = new WearableManager({
        bridgeProvider: () => makeBridge(makeAndroid14Caps()),
        healthConnectTransport: transport,
      });

      const snap = await manager.healthConnect.readHealthMetricsSnapshot({
        userId: 'user_hafi',
        preset: 'today',
        timeZone: 'Asia/Jakarta',
        referenceNow: refNow,
      });

      // Verify all 16 metrics
      expect(snap.todaySteps).toBe(4250);
      expect(snap.dailyStepHistory).toHaveLength(1);
      expect(snap.latestHeartRate?.bpm).toBe(148);
      expect(snap.heartRateHistory).toHaveLength(2);
      expect(snap.averageHeartRate).toBe(105);
      expect(snap.minHeartRate).toBe(62);
      expect(snap.maxHeartRate).toBe(148);

      // Midnight-crossing sleep handled accurately & awake separated from actual sleep (NEVER summed twice!)
      expect(snap.sleepSessions).toHaveLength(1);
      expect(snap.sleepSessions[0]?.crossesMidnight).toBe(true);
      expect(snap.sleepSessions[0]?.wakeDateKey).toBe('2026-12-29');
      expect(snap.sleepSessions[0]?.totalWindowMinutes).toBe(450);
      expect(snap.sleepSessions[0]?.actualSleepMinutes).toBe(410);
      expect(snap.sleepSessions[0]?.awakeMinutes).toBe(40);
      expect(snap.sleepStages?.deepMinutes).toBe(110);
      expect(snap.sleepStages?.remMinutes).toBe(100);
      expect(snap.sleepStages?.awakeMinutes).toBe(40);

      // Active calories NEVER added to total calories
      expect(snap.activeCaloriesBurned).toBe(380);
      expect(snap.totalCaloriesBurned).toBe(1450);

      expect(snap.distanceMeters).toBe(5200);
      expect(snap.weightKg).toBe(71.4);
      expect(snap.bodyFatPct).toBe(16.2);
      expect(snap.hrvRmssdMs).toBe(68);
      expect(snap.oxygenSaturationPct).toBe(98);
    });
  });

  describe('Step 4 — Empty Data Returns Null & Multi-Day Local Timezone Windows', () => {
    it('returns null (never 0) when Health Connect has no records, and builds Yesterday / 7d / 30d windows cleanly', () => {
      const refNow = new Date('2026-12-29T10:00:00+07:00');
      const wYesterday = HealthConnectAggregator.buildLocalWindow('yesterday', refNow, 'Asia/Jakarta');
      expect(wYesterday.dateKeys).toEqual(['2026-12-28']);

      const w7 = HealthConnectAggregator.buildLocalWindow('last_7_days', refNow, 'Asia/Jakarta');
      expect(w7.dateKeys).toHaveLength(7);
      expect(w7.dateKeys[0]).toBe('2026-12-23');
      expect(w7.dateKeys[6]).toBe('2026-12-29');

      const w30 = HealthConnectAggregator.buildLocalWindow('last_30_days', refNow, 'Asia/Jakarta');
      expect(w30.dateKeys).toHaveLength(30);

      const emptySnap = HealthConnectAggregator.aggregate(w7, []);
      expect(emptySnap.todaySteps).toBeNull();
      expect(emptySnap.averageHeartRate).toBeNull();
      expect(emptySnap.activeCaloriesBurned).toBeNull();
      expect(emptySnap.totalCaloriesBurned).toBeNull();
      expect(emptySnap.weightKg).toBeNull();
      expect(emptySnap.sleepStages).toBeNull();
      expect(emptySnap.dailyStepHistory.every((d) => d.steps === null)).toBe(true);
    });
  });

  describe('Step 5 — Source Classification & Primary Source Preference', () => {
    it('classifies third-party sync providers without falsely claiming underlying watch hardware, and respects primary source selection', async () => {
      const classified = HealthConnectSourceRegistry.classifyAll([
        'com.garmin.android.apps.connectmobile',
        'nl.appyhapps.healthsync',
        'com.unknown.fitness.app',
      ]);
      expect(classified[0]).toMatchObject({ brand: 'garmin', category: 'first_party_brand', claimsUnderlyingHardware: true });
      expect(classified[1]).toMatchObject({
        brand: 'generic',
        category: 'third_party_sync_provider',
        claimsUnderlyingHardware: false,
      });
      expect(classified[2]).toMatchObject({ brand: 'generic', category: 'unknown', claimsUnderlyingHardware: false });

      // Two competing sources writing steps on the same day -> user selects Samsung Health as primary
      const records: RawHealthRecord[] = [
        {
          metricType: 'steps',
          value: 5100,
          unit: 'count',
          startTime: '2026-12-29T06:00:00+07:00',
          endTime: '2026-12-29T09:00:00+07:00',
          sourceApplication: 'com.sec.android.app.shealth',
          externalRecordId: 'sh-1',
          connectionMethod: 'health_connect',
        },
        {
          metricType: 'steps',
          value: 6900,
          unit: 'count',
          startTime: '2026-12-29T06:00:00+07:00',
          endTime: '2026-12-29T09:00:00+07:00',
          sourceApplication: 'com.google.android.apps.fitness',
          externalRecordId: 'gf-1',
          connectionMethod: 'health_connect',
        },
      ];

      const manager = new WearableManager({
        bridgeProvider: () => makeBridge(makeAndroid14Caps()),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['com.sec.android.app.shealth', 'com.google.android.apps.fitness'],
          readRecords: async () => records,
        },
      });

      manager.sourceRegistry.setPrimarySource('user_hafi', 'steps', 'com.sec.android.app.shealth');
      const snap = await manager.healthConnect.readHealthMetricsSnapshot({
        userId: 'user_hafi',
        preset: 'today',
        timeZone: 'Asia/Jakarta',
        referenceNow: new Date('2026-12-29T10:00:00+07:00'),
      });
      expect(snap.todaySteps).toBe(5100);
    });
  });

  describe('Step 6 & Step 7 — Sync Controller (Debounce, Concurrency, Bounded Retry) & Dev Diagnostics', () => {
    it('prevents concurrent syncs, enforces min auto interval cooldown, retries transient errors, and never falls back to mock data', async () => {
      let readCalls = 0;
      const transport: HealthConnectTransport = {
        listDetectedDataOrigins: async () => ['com.coros.coros'],
        readRecords: async () => {
          readCalls++;
          if (readCalls === 1) {
            throw new WearableError('SYNC_FAILED', 'Transient IPC hiccup');
          }
          await new Promise((r) => setTimeout(r, 15));
          return [
            {
              metricType: 'steps',
              value: 3000,
              unit: 'count',
              startTime: '2026-12-29T06:00:00+07:00',
              endTime: '2026-12-29T08:00:00+07:00',
              sourceApplication: 'com.coros.coros',
              externalRecordId: 'c-1',
              connectionMethod: 'health_connect',
            },
          ];
        },
      };

      const manager = new WearableManager({
        bridgeProvider: () => makeBridge(makeAndroid14Caps()),
        healthConnectTransport: transport,
        healthSyncOptions: {
          minAutoSyncIntervalMs: 60_000,
          maxTransientRetries: 2,
          retryDelayMs: 5,
        },
      });

      // 1. Auto app_open retries transient failure once and succeeds on attempt 2
      const first = await manager.healthSync.onAppOpen('user_hafi', 'today', 'Asia/Jakarta');
      expect(first.ok).toBe(true);
      expect(first.attempts).toBe(2);
      expect(manager.healthSync.getDiagnostics().dataFreshness).toBe('fresh');

      // 2. Immediate app_resume is skipped by min_interval_cooldown (no excessive polling!)
      const cooled = await manager.healthSync.onAppResume('user_hafi', 'today', 'Asia/Jakarta');
      expect(cooled.skipped).toBe(true);
      expect(cooled.skipReason).toBe('min_interval_cooldown');

      // 3. Concurrent syncNow calls prevent overlap
      const p1 = manager.healthSync.syncNow('user_hafi', 'today', 'Asia/Jakarta');
      const p2 = manager.healthSync.syncNow('user_hafi', 'today', 'Asia/Jakarta');
      const [r1, r2] = await Promise.all([p1, p2]);
      expect(r1.ok).toBe(true);
      expect(r2.skipped).toBe(true);
      expect(r2.skipReason).toBe('concurrent_sync_in_flight');

      // 4. Non-retryable permission denied fails immediately with snapshot=null (no mock fallback)
      const deniedMgr = new WearableManager({ bridgeProvider: () => null });
      const deniedRes = await deniedMgr.healthSync.syncNow('user_hafi');
      expect(deniedRes.ok).toBe(false);
      expect(deniedRes.attempts).toBe(1);
      expect(deniedRes.snapshot).toBeNull();
      expect(deniedRes.sanitizedErrorCode).toBe('HEALTH_CONNECT_UNAVAILABLE');

      // 5. Dev diagnostics panel renders REQUIRES PHYSICAL DEVICE on web & hides in prod mode
      const devHtml = buildHealthConnectDiagnosticsHtml({
        availability: deniedMgr.healthConnect.checkAvailability(),
        syncState: deniedMgr.healthSync.getDiagnostics(),
        isDevMode: true,
      });
      expect(devHtml).toContain('REQUIRES PHYSICAL DEVICE');
      expect(devHtml).toContain('HEALTH_CONNECT_UNAVAILABLE');

      const prodHtml = buildHealthConnectDiagnosticsHtml({
        availability: deniedMgr.healthConnect.checkAvailability(),
        syncState: deniedMgr.healthSync.getDiagnostics(),
        isDevMode: false,
      });
      expect(prodHtml).toBe('');
    });
  });
});
