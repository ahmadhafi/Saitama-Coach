import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DataDeduplicator,
  HEALTH_CONNECT_PERMISSION_MAP,
  setWearableFeatureOverride,
  WearableManager,
  type BleDeviceDescriptor,
  type BleGattConnectionHandle,
  type BleTransport,
  type HealthConnectTransport,
  type HealthMetric,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
} from '../src/services/wearable';

function makeBridge(spies?: { openSettings?: () => void }): NativeAndroidBridge {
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
    openHealthConnectSettings: spies?.openSettings ?? vi.fn(),
  };
}

function makeSimpleHcTransport(steps = 5200): HealthConnectTransport {
  return {
    async listDetectedDataOrigins() {
      return ['com.garmin.android.apps.connectmobile'];
    },
    async readRecords() {
      return [];
    },
    async aggregate() {
      return {
        stepsTotal: steps,
        activeCaloriesKcal: 310,
        totalCaloriesKcal: 1900,
        distanceMeters: 3500,
        heartRateAvgBpm: 70,
        heartRateMinBpm: 55,
        heartRateMaxBpm: 140,
        sleepDurationMinutes: 430,
        dataOrigins: ['com.garmin.android.apps.connectmobile'],
      };
    },
  };
}

describe('Phase 09 — Production Stability, Isolation, Deduplication, Privacy & Feature Control', () => {
  afterEach(() => {
    setWearableFeatureOverride(null);
  });

  it('Step 1 & 3: blocks silent auto-import on shared Android phone until active account confirms Health Connect link', async () => {
    const wearable = new WearableManager({
      bridgeProvider: () => makeBridge(),
      healthConnectTransport: makeSimpleHcTransport(7100),
      healthSyncOptions: {
        requireExplicitAccountLinkForAutoSync: true,
        minAutoSyncIntervalMs: 0,
        isOffline: () => true,
      },
    });

    // User A explicitly confirms link -> app launch sync works even offline (local HC IPC)
    wearable.privacyStore.confirmHealthConnectLink('user_hafi');
    const hafiRes = await wearable.healthSync.onAppOpen('user_hafi');
    expect(hafiRes.ok).toBe(true);
    expect(hafiRes.skipped).toBeFalsy();
    expect(hafiRes.offlineMode).toBe(true);
    expect(hafiRes.snapshot?.todaySteps).toBe(7100);

    // User A logs out -> User B signs in on the SAME Android phone
    await wearable.resetForUser('user_hafi');

    // Auto sync for User B MUST NOT import device Health Connect history without explicit confirmation!
    const lilaAuto = await wearable.healthSync.onAppOpen('user_lila');
    expect(lilaAuto.skipped).toBe(true);
    expect(lilaAuto.skipReason).toBe('account_link_confirmation_required');
    expect(wearable.healthSync.getLatestSnapshot('user_lila')).toBeNull();

    // Once User B explicitly confirms link, auto-sync proceeds cleanly
    wearable.privacyStore.confirmHealthConnectLink('user_lila');
    const lilaConfirmed = await wearable.healthSync.onAppResume('user_lila');
    expect(lilaConfirmed.ok).toBe(true);
    expect(lilaConfirmed.skipped).toBeFalsy();
  });

  it('Step 2: guarantees old BLE session notifications & disconnects can NEVER mutate a new BLE session', async () => {
    const cbs: {
      oldPacket: ((payload: Uint8Array, ts?: number) => void) | null;
      oldDisconnect: (() => void) | null;
      newPacket: ((payload: Uint8Array, ts?: number) => void) | null;
    } = { oldPacket: null, oldDisconnect: null, newPacket: null };
    const closedDevices: string[] = [];

    const transport: BleTransport = {
      isSupported: () => true,
      async scanAndSelectHeartRateDevice(deviceId?: string): Promise<BleDeviceDescriptor> {
        return {
          id: deviceId ?? 'dev-old',
          name: deviceId === 'dev-new' ? 'COROS Pace' : 'Old Strap',
          hasHeartRateService: true,
          hasNotifyCharacteristic: true,
        };
      },
      async connect(device: BleDeviceDescriptor): Promise<BleGattConnectionHandle> {
        return {
          device,
          async subscribeHeartRate(onPayload, onDisconnect) {
            if (device.id === 'dev-old') {
              cbs.oldPacket = onPayload;
              cbs.oldDisconnect = onDisconnect;
            } else {
              cbs.newPacket = onPayload;
            }
            return async () => {};
          },
          async disconnect() {
            closedDevices.push(device.id);
          },
        };
      },
    };

    const wearable = new WearableManager({
      bridgeProvider: () => makeBridge(),
      bleTransport: transport,
    });

    const received: number[] = [];
    await wearable.bluetooth.startHeartRateStream((s) => received.push(s.bpm), 'dev-old');
    cbs.oldPacket?.(new Uint8Array([0x00, 0x78])); // 120 BPM from old session
    expect(wearable.liveHeartRate.getSnapshot().currentBpm).toBe(120);

    // Switch to a brand new device -> old handle MUST be closed before new handle connects
    await wearable.bluetooth.connectHeartRateDevice('dev-new');
    expect(closedDevices).toContain('dev-old');

    await wearable.bluetooth.startHeartRateStream((s) => received.push(s.bpm), 'dev-new');
    cbs.newPacket?.(new Uint8Array([0x00, 0x96])); // 150 BPM from new session
    expect(wearable.liveHeartRate.getSnapshot().currentBpm).toBe(150);

    // Fire a late rogue packet & disconnect from OLD session -> MUST be completely ignored!
    cbs.oldPacket?.(new Uint8Array([0x00, 0x50])); // 80 BPM stale rogue packet
    cbs.oldDisconnect?.();

    const snap = wearable.liveHeartRate.getSnapshot();
    expect(snap.currentBpm).toBe(150);
    expect(snap.deviceName).toBe('COROS Pace');
    expect(snap.isLiveIndicatorVisible).toBe(true);
    expect(received).toEqual([120, 150]);
  });

  it('Step 4: reconciles record updates, deletions, source changes, and collapses cross-device double counting', () => {
    const baseMetric = (overrides: Partial<HealthMetric>): HealthMetric => ({
      metricType: 'steps',
      value: 1000,
      unit: 'count',
      startTime: '2027-01-02T07:00:00+07:00',
      endTime: '2027-01-02T08:00:00+07:00',
      measurementTimestamp: '2027-01-02T08:00:00+07:00',
      sourceApplication: 'com.garmin.android.apps.connectmobile',
      externalRecordId: 'rec-1',
      connectionMethod: 'health_connect',
      lastSyncTimestamp: '2027-01-02T08:05:00Z',
      userId: 'user_hafi',
      dataQuality: 'verified',
      ...overrides,
    });

    const cached: HealthMetric[] = [
      // Outside window -> MUST be preserved
      baseMetric({
        externalRecordId: 'rec-yesterday',
        startTime: '2027-01-01T07:00:00+07:00',
        endTime: '2027-01-01T08:00:00+07:00',
        measurementTimestamp: '2027-01-01T08:00:00+07:00',
        value: 3000,
      }),
      // Inside window -> will be UPDATED
      baseMetric({ externalRecordId: 'rec-1', value: 1000 }),
      // Inside window -> deleted in Health Connect -> MUST be removed
      baseMetric({
        externalRecordId: 'rec-deleted',
        startTime: '2027-01-02T09:00:00+07:00',
        endTime: '2027-01-02T10:00:00+07:00',
        measurementTimestamp: '2027-01-02T10:00:00+07:00',
        value: 500,
      }),
    ];

    // Incoming window has updated rec-1 from Garmin AND overlapping Samsung Health record for same hour
    const incoming: HealthMetric[] = [
      baseMetric({
        externalRecordId: 'rec-1',
        value: 1450,
        lastSyncTimestamp: '2027-01-02T08:30:00Z',
      }),
      baseMetric({
        externalRecordId: 'sam-1',
        sourceApplication: 'com.sec.android.app.shealth',
        startTime: '2027-01-02T07:15:00+07:00',
        endTime: '2027-01-02T08:00:00+07:00',
        measurementTimestamp: '2027-01-02T08:00:00+07:00',
        value: 1380,
        lastSyncTimestamp: '2027-01-02T08:31:00Z',
      }),
    ];

    const res = DataDeduplicator.reconcileWindow(cached, incoming, {
      userId: 'user_hafi',
      windowStartISO: '2027-01-02T00:00:00+07:00',
      windowEndISO: '2027-01-02T23:59:59+07:00',
      primarySources: { steps: 'com.garmin.android.apps.connectmobile' },
    });

    expect(res.updatedCount).toBe(1);
    expect(res.removedCount).toBe(1);
    expect(res.crossDeviceOverlapsCollapsed).toBe(1);
    // Remaining: yesterday (3000) + updated Garmin rec-1 (1450) — Samsung overlap collapsed, deleted removed!
    expect(res.metrics).toHaveLength(2);
    expect(res.metrics.find((m) => m.externalRecordId === 'rec-1')?.value).toBe(1450);
    expect(res.metrics.find((m) => m.externalRecordId === 'rec-deleted')).toBeUndefined();
    expect(res.metrics.find((m) => m.externalRecordId === 'rec-yesterday')?.value).toBe(3000);
  });

  it('Step 5 & 3: separates all 5 disconnect/privacy actions and sanitizes public debug reports', async () => {
    const openSettingsSpy = vi.fn();
    const wearable = new WearableManager({
      bridgeProvider: () => makeBridge({ openSettings: openSettingsSpy }),
      healthConnectTransport: makeSimpleHcTransport(4400),
      healthSyncOptions: { minAutoSyncIntervalMs: 0 },
    });

    wearable.privacyStore.confirmHealthConnectLink('user_hafi');
    await wearable.healthSync.syncNow('user_hafi');
    expect(wearable.healthSync.getLatestSnapshot('user_hafi')?.todaySteps).toBe(4400);

    // 1. Disconnect live Bluetooth only -> Health Connect snapshot stays intact
    await wearable.disconnectLiveBluetooth();
    expect(wearable.healthSync.getLatestSnapshot('user_hafi')?.todaySteps).toBe(4400);

    // 2. Disable automatic health sync -> auto triggers skipped, manual sync still allowed
    wearable.setAutoHealthSyncEnabled('user_hafi', false);
    const skippedAuto = await wearable.healthSync.onAppResume('user_hafi');
    expect(skippedAuto.skipped).toBe(true);
    expect(skippedAuto.skipReason).toBe('auto_sync_disabled');

    // 3. Revoke Health Connect access -> opens OS settings
    expect(wearable.openHealthConnectRevokeSettings()).toBe(true);
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);

    // 4. Forget remembered BLE device -> clears remembered device without erasing HC cache
    wearable.privacyStore.setRememberedDevice('user_hafi', { id: 'AA:BB:CC:DD', name: 'Garmin' });
    await wearable.forgetRememberedDevice('user_hafi');
    expect(wearable.privacyStore.getState('user_hafi').rememberedDeviceId).toBeNull();
    expect(wearable.healthSync.getLatestSnapshot('user_hafi')?.todaySteps).toBe(4400);

    // Sanitized public debug report contains ZERO device IDs, tokens, or raw health metrics
    const reportJson = JSON.stringify(wearable.getSanitizedDebugReport('user_hafi'));
    expect(reportJson).not.toContain('AA:BB:CC:DD');
    expect(reportJson).not.toContain('4400');
    expect(reportJson).not.toContain('user_hafi');

    // 5. Delete locally stored imported health data -> wipes local snapshot & unlinks account
    wearable.deleteLocalImportedHealthData('user_hafi');
    expect(wearable.healthSync.getLatestSnapshot('user_hafi')).toBeNull();
    expect(wearable.privacyStore.getState('user_hafi').healthConnectLinkedConfirmed).toBe(false);
  });

  it('Step 7: wearable feature flag cleanly disables wearable sync and falls back safely', async () => {
    setWearableFeatureOverride(false);
    const wearable = new WearableManager({
      bridgeProvider: () => makeBridge(),
      healthConnectTransport: makeSimpleHcTransport(9000),
    });

    expect(wearable.isFeatureEnabled()).toBe(false);
    const res = await wearable.healthSync.syncNow('user_hafi');
    expect(res.skipped).toBe(true);
    expect(res.skipReason).toBe('feature_disabled');
    expect(res.snapshot).toBeNull();

    setWearableFeatureOverride(true);
    expect(wearable.isFeatureEnabled()).toBe(true);
  });
});
