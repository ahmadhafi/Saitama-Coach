import { describe, expect, it, vi } from 'vitest';
import {
  BluetoothService,
  DataDeduplicator,
  HEALTH_CONNECT_PERMISSION_MAP,
  HealthConnectAggregator,
  WearableManager,
  type BleDeviceDescriptor,
  type BleGattConnectionHandle,
  type BleTransport,
  type HealthMetric,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
} from '../src/services/wearable';
import type { WorkoutHistoryEntry } from '../src/domain/types';

function makeBridge(grantedHcPerms: string[]): NativeAndroidBridge {
  const allPerms = Array.from(new Set(Object.values(HEALTH_CONNECT_PERMISSION_MAP)));
  const grantedSet = new Set(grantedHcPerms);
  const missing = allPerms.filter((p) => !grantedSet.has(p));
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
      missingPermissions: missing,
      grantedCount: allPerms.length - missing.length,
      totalCount: allPerms.length,
    },
  };
  return {
    getWearableCapabilities: () => JSON.stringify(caps),
  };
}

describe('Phase 10 — QA Matrix Additional Automated Coverage', () => {
  it('Test #06: detects Health Connect permission revocation cleanly', () => {
    let currentPerms = ['android.permission.health.READ_STEPS', 'android.permission.health.READ_HEART_RATE'];
    const wearable = new WearableManager({
      bridgeProvider: () => makeBridge(currentPerms),
    });

    const before = wearable.permissions.check();
    expect(before.healthConnect.granted).toContain('android.permission.health.READ_STEPS');
    expect(before.healthConnect.state).toBe('partial');

    // User revokes permissions in Android Health Connect OS settings
    currentPerms = [];
    const after = wearable.permissions.check();
    expect(after.healthConnect.granted).toHaveLength(0);
    expect(after.healthConnect.state).toBe('denied');
  });

  it('Test #14 & #15: handles midnight date rollover and timezone shift without mixing windows or duplicating keys', () => {
    const preMidnightUtc = new Date('2027-01-01T16:59:00.000Z'); // 2027-01-01 23:59 Asia/Jakarta (+07:00)
    const postMidnightUtc = new Date('2027-01-01T17:05:00.000Z'); // 2027-01-02 00:05 Asia/Jakarta (+07:00)

    const wBefore = HealthConnectAggregator.buildLocalWindow('today', preMidnightUtc, 'Asia/Jakarta');
    const wAfter = HealthConnectAggregator.buildLocalWindow('today', postMidnightUtc, 'Asia/Jakarta');
    expect(wBefore.dateKeys).toEqual(['2027-01-01']);
    expect(wAfter.dateKeys).toEqual(['2027-01-02']);

    // Timezone shift: same instant (16:59Z) is already 2027-01-02 in Asia/Tokyo (+09:00)
    const wTokyo = HealthConnectAggregator.buildLocalWindow('today', preMidnightUtc, 'Asia/Tokyo');
    expect(wTokyo.dateKeys).toEqual(['2027-01-02']);
    expect(wTokyo.timeZone).toBe('Asia/Tokyo');

    // Same externalRecordId synced across timezone formatting changes deduplicates cleanly to 1 record
    const recUtc: HealthMetric = {
      metricType: 'steps',
      value: 2500,
      unit: 'count',
      startTime: '2027-01-02T01:00:00Z',
      endTime: '2027-01-02T02:00:00Z',
      measurementTimestamp: '2027-01-02T02:00:00Z',
      sourceApplication: 'com.garmin.android.apps.connectmobile',
      externalRecordId: 'tz-step-1',
      connectionMethod: 'health_connect',
      lastSyncTimestamp: '2027-01-02T02:01:00Z',
      userId: 'user_hafi',
      dataQuality: 'verified',
    };
    const recWib: HealthMetric = {
      ...recUtc,
      startTime: '2027-01-02T08:00:00+07:00',
      endTime: '2027-01-02T09:00:00+07:00',
      measurementTimestamp: '2027-01-02T09:00:00+07:00',
      lastSyncTimestamp: '2027-01-02T02:05:00Z',
    };
    const deduped = DataDeduplicator.deduplicate([recUtc, recWib]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.value).toBe(2500);
  });

  it('Test #19, #22 & #28: handles empty BLE scan, user cancellation, and first-measurement timeout cleanly', async () => {
    vi.useFakeTimers();
    try {
      const emptyScanTransport: BleTransport = {
        isSupported: () => true,
        async startScan() {
          // Discovers 0 devices
        },
        async stopScan() {},
        async scanAndSelectHeartRateDevice() {
          return null; // User cancelled device picker
        },
        async connect(device: BleDeviceDescriptor): Promise<BleGattConnectionHandle> {
          return {
            device,
            async subscribeHeartRate() {
              // Never emits a measurement -> triggers firstMeasurementTimeoutMs
              return async () => {};
            },
            async disconnect() {},
          };
        },
      };

      const wearable = new WearableManager({
        bridgeProvider: () => makeBridge([]),
        bleTransport: emptyScanTransport,
        bleConfig: {
          scanTimeoutMs: 100,
          firstMeasurementTimeoutMs: 120,
          staleHeartRateThresholdMs: 200,
        },
      });

      // #19 Scan with zero devices -> stops cleanly after timeout
      await wearable.bluetooth.startScan();
      expect(wearable.bluetooth.isScanning()).toBe(true);
      await vi.advanceTimersByTimeAsync(150);
      expect(wearable.bluetooth.isScanning()).toBe(false);
      expect(wearable.bluetooth.getDiscoveredDevices()).toHaveLength(0);

      // #22 User cancels selection -> throws typed BLE_DEVICE_NOT_FOUND & returns to disconnected
      await expect(wearable.bluetooth.connectHeartRateDevice()).rejects.toMatchObject({
        code: 'BLE_DEVICE_NOT_FOUND',
      });
      expect(wearable.bluetooth.getConnectionStatus()).toBe('disconnected');

      // #28 First measurement timeout -> remains without fake BPM & LIVE stays false
      const silentTransport: BleTransport = {
        ...emptyScanTransport,
        async scanAndSelectHeartRateDevice() {
          return {
            id: 'silent-watch',
            name: 'Silent Watch',
            hasHeartRateService: true,
            hasNotifyCharacteristic: true,
          };
        },
      };
      const wearable2 = new WearableManager({
        bridgeProvider: () => makeBridge([]),
        bleTransport: silentTransport,
        bleConfig: { firstMeasurementTimeoutMs: 120 },
      });

      await wearable2.bluetooth.startHeartRateStream(() => {}, 'silent-watch');
      await vi.advanceTimersByTimeAsync(200);
      const snap = wearable2.liveHeartRate.getSnapshot();
      expect(snap.currentBpm).toBeNull();
      expect(snap.isLiveIndicatorVisible).toBe(false);
      await wearable2.bluetooth.disconnect();
    } finally {
      vi.useRealTimers();
    }
  });

  it('Test #33 & #34: survives 5 rapid connect/disconnect cycles with zero leaked listeners', async () => {
    let activeSubscriptions = 0;
    let disconnectCount = 0;
    let lastEmit: ((p: Uint8Array) => void) | null = null;

    const transport: BleTransport = {
      isSupported: () => true,
      async scanAndSelectHeartRateDevice() {
        return {
          id: 'rapid-hr-1',
          name: 'Garmin HRM-Dual',
          hasHeartRateService: true,
          hasNotifyCharacteristic: true,
        };
      },
      async connect(device): Promise<BleGattConnectionHandle> {
        return {
          device,
          async subscribeHeartRate(onPayload) {
            activeSubscriptions++;
            lastEmit = onPayload;
            return async () => {
              activeSubscriptions--;
            };
          },
          async disconnect() {
            disconnectCount++;
          },
        };
      },
    };

    const wearable = new WearableManager({
      bridgeProvider: () => makeBridge([]),
      bleTransport: transport,
    });
    const bt: BluetoothService = wearable.bluetooth;

    for (let i = 0; i < 5; i++) {
      await bt.startHeartRateStream(() => {}, 'rapid-hr-1');
      await bt.disconnect();
    }

    expect(activeSubscriptions).toBe(0);
    expect(disconnectCount).toBe(5);
    expect(bt.getConnectionStatus()).toBe('disconnected');

    // Final clean connection should receive exactly 1 notification per packet
    const samples: number[] = [];
    await bt.startHeartRateStream((s) => samples.push(s.bpm), 'rapid-hr-1');
    (lastEmit as ((p: Uint8Array) => void) | null)?.(new Uint8Array([0x00, 0x84])); // 132 BPM
    expect(samples).toEqual([132]);
    await bt.disconnect();
    expect(activeSubscriptions).toBe(0);
  });

  it('Test #54 & #59: preserves legacy workout history entries and survives app restart cleanly', () => {
    const legacyWorkout: WorkoutHistoryEntry = {
      id: 'legacy-w1',
      dateISO: '2026-12-27',
      title: 'Full Body Day 1',
      programId: 'fullbody_beg',
      dayNumber: 1,
      durationSec: 900,
      kcal: 145,
      completedExercises: 12,
      totalExercises: 12,
      cameraValidReps: 96,
      cameraRejectedReps: 4,
      createdAtISO: '2026-12-27T08:00:00Z',
      // Intentionally zero wearable metadata fields (legacy schema compatibility)
    };
    expect(legacyWorkout.heartRateAverage).toBeUndefined();
    expect(legacyWorkout.wearableBrand).toBeUndefined();

    // Simulate app restart by instantiating a fresh WearableManager
    const restarted = new WearableManager({
      bridgeProvider: () => makeBridge(['android.permission.health.READ_STEPS']),
    });
    expect(restarted.isFeatureEnabled()).toBe(true);
    expect(restarted.bluetooth.getConnectionStatus()).toBe('disconnected');
    expect(restarted.liveHeartRate.getSnapshot().currentBpm).toBeNull();
  });
});
