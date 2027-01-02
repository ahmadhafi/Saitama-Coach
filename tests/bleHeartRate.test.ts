import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BLE_BATTERY_LEVEL_UUID,
  BLE_BATTERY_SERVICE_UUID,
  BLE_BODY_SENSOR_LOCATION_UUID,
  BLE_HEART_RATE_MEASUREMENT_UUID,
  BLE_HEART_RATE_SERVICE_UUID,
  type BleDeviceDescriptor,
  type BleGattConnectionHandle,
  type BleTransport,
  BluetoothService,
  DEFAULT_BLE_CONNECTION_CONFIG,
  LiveWorkoutHeartRateStore,
  type LiveHeartRateSample,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
  parseBatteryLevel,
  parseBodySensorLocation,
  parseHeartRate,
  parseHeartRatePacket,
  WearableError,
  WearablePermissions,
} from '../src/services/wearable';

function makeNativeCaps(overrides?: Partial<NativeAndroidWearableCapabilities>): NativeAndroidWearableCapabilities {
  return {
    platform: 'android-native-webview',
    sdkInt: 35,
    trustedOrigin: true,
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
      platformApiSupported: true,
      declaredPermissions: [],
      missingPermissions: [],
      grantedCount: 0,
      totalCount: 0,
    },
    ...overrides,
  };
}

function makeNativeBridge(caps: NativeAndroidWearableCapabilities): NativeAndroidBridge {
  return {
    getWearableCapabilities: () => JSON.stringify(caps),
    bleStartScan: vi.fn(),
    bleStopScan: vi.fn(),
    bleConnect: vi.fn(),
    bleStopNotifications: vi.fn(),
    bleDisconnect: vi.fn(),
  };
}

interface MockBleController {
  transport: BleTransport;
  emitDevice: (d: BleDeviceDescriptor) => void;
  emitScanStopped: (reason: string) => void;
  emitPacket: (bytes: Uint8Array, tsMs?: number) => void;
  emitDisconnect: () => void;
  emitMetadata: (meta: { batteryPercent?: number | null; bodySensorLocation?: 'chest' | 'wrist' | null }) => void;
  connectCalls: number;
  disconnectCalls: number;
  stopNotificationsCalls: number;
  stopScanCalls: number;
}

function createMockBleTransport(options?: {
  device?: BleDeviceDescriptor | null;
  connectDelayMs?: number;
  failConnectTimes?: number;
  failAllConnects?: boolean;
}): MockBleController {
  let onFound: ((d: BleDeviceDescriptor) => void) | null = null;
  let onStopped: ((reason: string) => void) | null = null;
  let onPayload: ((payload: Uint8Array, tsMs?: number) => void) | null = null;
  let onDrop: (() => void) | null = null;
  let onMeta:
    | ((meta: { batteryPercent?: number | null; bodySensorLocation?: 'chest' | 'wrist' | null }) => void)
    | null = null;

  let remainingConnectFailures = options?.failConnectTimes ?? 0;

  const ctrl: MockBleController = {
    connectCalls: 0,
    disconnectCalls: 0,
    stopNotificationsCalls: 0,
    stopScanCalls: 0,
    emitDevice: (d) => onFound?.(d),
    emitScanStopped: (r) => onStopped?.(r),
    emitPacket: (bytes, tsMs) => onPayload?.(bytes, tsMs),
    emitDisconnect: () => onDrop?.(),
    emitMetadata: (m) => onMeta?.(m),
    transport: {
      isSupported: () => true,
      async startScan(scanOpts) {
        onFound = scanOpts.onDeviceFound;
        onStopped = scanOpts.onScanStopped;
      },
      async stopScan() {
        ctrl.stopScanCalls += 1;
        onFound = null;
        onStopped = null;
      },
      async scanAndSelectHeartRateDevice() {
        return options?.device ?? null;
      },
      async connect(device): Promise<BleGattConnectionHandle> {
        ctrl.connectCalls += 1;
        if (options?.connectDelayMs) {
          await new Promise((r) => setTimeout(r, options.connectDelayMs));
        }
        if (options?.failAllConnects || remainingConnectFailures > 0) {
          if (remainingConnectFailures > 0) remainingConnectFailures -= 1;
          throw new WearableError('BLE_CONNECTION_FAILED', 'Simulated GATT failure');
        }
        return {
          device,
          async subscribeHeartRate(cb, dropCb, metaCb) {
            onPayload = (buf, ts) => cb(buf, ts);
            onDrop = dropCb;
            onMeta = metaCb ? (m) => metaCb(m) : null;
            return async () => {
              ctrl.stopNotificationsCalls += 1;
              onPayload = null;
              onDrop = null;
              onMeta = null;
            };
          },
          async disconnect() {
            ctrl.disconnectCalls += 1;
            onPayload = null;
            onDrop = null;
          },
        };
      },
    },
  };

  return ctrl;
}

describe('Phase 05 — Real-Time Bluetooth Heart Rate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Step 1 & Step 2 — Standard UUIDs & Heart Rate Packet Parser', () => {
    it('exports standard Bluetooth SIG UUIDs for HR, Body Sensor Location, and Battery services', () => {
      expect(BLE_HEART_RATE_SERVICE_UUID).toBe('0000180d-0000-1000-8000-00805f9b34fb');
      expect(BLE_HEART_RATE_MEASUREMENT_UUID).toBe('00002a37-0000-1000-8000-00805f9b34fb');
      expect(BLE_BODY_SENSOR_LOCATION_UUID).toBe('00002a38-0000-1000-8000-00805f9b34fb');
      expect(BLE_BATTERY_SERVICE_UUID).toBe('0000180f-0000-1000-8000-00805f9b34fb');
      expect(BLE_BATTERY_LEVEL_UUID).toBe('00002a19-0000-1000-8000-00805f9b34fb');
    });

    it('passes all mandatory Phase 05 Step 8 test vectors for parseHeartRate()', () => {
      expect(parseHeartRate(new Uint8Array([0x00, 0x48]))).toBe(72);
      expect(parseHeartRate(new Uint8Array([0x00, 0x8e]))).toBe(142);
      // Verifies little-endian UINT16 decoding (0x012C = 300)
      expect(parseHeartRate(new Uint8Array([0x01, 0x2c, 0x01]))).toBe(300);
      expect(parseHeartRate(new Uint8Array([]))).toBeNull();
      expect(parseHeartRate(new Uint8Array([0x01, 0x20]))).toBeNull();
      expect(parseHeartRate(new Uint8Array([0x00, 0x00]))).toBeNull();
    });

    it('decodes sensor contact, optional energy expended, optional RR intervals, battery & body location without assuming HRV', () => {
      // No RR intervals present -> hasValidRrIntervals MUST be false
      const noRr = parseHeartRatePacket(new Uint8Array([0x06, 0x8e]));
      expect(noRr?.bpm).toBe(142);
      expect(noRr?.sensorContactSupported).toBe(true);
      expect(noRr?.sensorContactDetected).toBe(true);
      expect(noRr?.rrIntervalsMs).toEqual([]);
      expect(noRr?.hasValidRrIntervals).toBe(false);

      // 2 RR intervals present (800/1024s = 781ms, 820/1024s = 801ms) + energy expended = 55 kJ
      const withRr = parseHeartRatePacket(new Uint8Array([0x1e, 76, 55, 0, 0x20, 0x03, 0x34, 0x03]));
      expect(withRr?.bpm).toBe(76);
      expect(withRr?.energyExpendedKj).toBe(55);
      expect(withRr?.rrIntervalsMs).toEqual([781, 801]);
      expect(withRr?.hasValidRrIntervals).toBe(true);

      // Optional Body Sensor Location & Battery Level parsers
      expect(parseBodySensorLocation(1)).toBe('chest');
      expect(parseBodySensorLocation(2)).toBe('wrist');
      expect(parseBatteryLevel(new Uint8Array([87]))).toBe(87);
      expect(parseBatteryLevel(new Uint8Array([150]))).toBeNull();
    });
  });

  describe('Step 4 & Step 8 — Bluetooth Disabled, Permission Denied, Scan Dedup & Cancel, Unsupported Characteristic', () => {
    it('rejects cleanly when Bluetooth is disabled or runtime permissions are denied', async () => {
      const disabledCaps = makeNativeCaps({
        ble: {
          hardwareSupported: true,
          adapterEnabled: false,
          permissionsGranted: true,
          requiredPermissions: ['android.permission.BLUETOOTH_SCAN'],
          missingPermissions: [],
        },
      });
      const disabledBridge = makeNativeBridge(disabledCaps);
      const disabledSvc = new BluetoothService(
        new WearablePermissions(() => disabledBridge),
        createMockBleTransport().transport,
        () => disabledBridge
      );
      await expect(disabledSvc.startScan()).rejects.toMatchObject({ code: 'BLE_DISABLED' });

      const deniedCaps = makeNativeCaps({
        ble: {
          hardwareSupported: true,
          adapterEnabled: true,
          permissionsGranted: false,
          requiredPermissions: ['android.permission.BLUETOOTH_SCAN', 'android.permission.BLUETOOTH_CONNECT'],
          missingPermissions: ['android.permission.BLUETOOTH_SCAN'],
        },
      });
      const deniedBridge = makeNativeBridge(deniedCaps);
      const deniedSvc = new BluetoothService(
        new WearablePermissions(() => deniedBridge),
        createMockBleTransport().transport,
        () => deniedBridge
      );
      await expect(deniedSvc.startScan()).rejects.toMatchObject({ code: 'BLE_PERMISSION_DENIED' });
    });

    it('deduplicates scanned devices, sorts by RSSI, cancels scan cleanly, and rejects unsupported characteristic', async () => {
      const bridge = makeNativeBridge(makeNativeCaps());
      const mock = createMockBleTransport();
      const svc = new BluetoothService(
        new WearablePermissions(() => bridge),
        mock.transport,
        () => bridge
      );

      await svc.startScan();
      expect(svc.isScanning()).toBe(true);

      mock.emitDevice({ id: 'AA:01', name: 'Garmin HRM-Pro', rssi: -75, hasHeartRateService: true, manufacturerCompanyId: 0x0087 });
      mock.emitDevice({ id: 'AA:02', name: 'Polar H10', rssi: -55, hasHeartRateService: true });
      // Duplicate AA:01 with stronger RSSI updates instead of duplicating
      mock.emitDevice({ id: 'AA:01', name: 'Garmin HRM-Pro', rssi: -50, hasHeartRateService: true, manufacturerCompanyId: 0x0087 });

      const list = svc.getDiscoveredDevices();
      expect(list).toHaveLength(2);
      expect(list[0]?.id).toBe('AA:01');
      expect(list[0]?.rssi).toBe(-50);
      expect(list[0]?.brand).toBe('garmin');

      await svc.cancelScan();
      expect(svc.isScanning()).toBe(false);
      expect(mock.stopScanCalls).toBeGreaterThanOrEqual(1);
      expect(svc.getConnectionStatus()).toBe('disconnected');

      // Rejects device whose 0x2A37 characteristic does not support NOTIFY
      const unsupportedCtrl = createMockBleTransport({
        device: { id: 'BB:01', name: 'Bad HRM', hasHeartRateService: true, hasNotifyCharacteristic: false },
      });
      const unsupportedSvc = new BluetoothService(
        new WearablePermissions(() => bridge),
        unsupportedCtrl.transport,
        () => bridge
      );
      await expect(unsupportedSvc.connectHeartRateDevice()).rejects.toMatchObject({
        code: 'BLE_CHARACTERISTIC_UNSUPPORTED',
      });
    });
  });

  describe('Step 5, Step 6, Step 7 & Step 8 — Timeouts, Stale Data, Duplicates, Rapid Connect/Disconnect & Bounded Reconnect', () => {
    it('enforces connection timeout and default connection quality config values', async () => {
      expect(DEFAULT_BLE_CONNECTION_CONFIG.scanTimeoutMs).toBe(15_000);
      expect(DEFAULT_BLE_CONNECTION_CONFIG.connectionTimeoutMs).toBe(15_000);
      expect(DEFAULT_BLE_CONNECTION_CONFIG.firstMeasurementTimeoutMs).toBe(15_000);
      expect(DEFAULT_BLE_CONNECTION_CONFIG.staleHeartRateThresholdMs).toBe(10_000);
      expect(DEFAULT_BLE_CONNECTION_CONFIG.reconnectDelaysMs).toEqual([2_000, 5_000, 10_000, 20_000]);

      const bridge = makeNativeBridge(makeNativeCaps());
      const slowMock = createMockBleTransport({
        device: { id: 'CC:01', name: 'Slow Watch', hasHeartRateService: true },
        connectDelayMs: 80,
      });
      const svc = new BluetoothService(
        new WearablePermissions(() => bridge),
        slowMock.transport,
        () => bridge,
        { connectionTimeoutMs: 15 }
      );

      await expect(svc.connectHeartRateDevice()).rejects.toMatchObject({ code: 'BLE_CONNECTION_TIMEOUT' });
    });

    it('suppresses duplicate notifications, enforces ring buffer & batched flush, and clears currentBpm/LIVE when stale', async () => {
      const flushedBatches: LiveHeartRateSample[][] = [];
      const store = new LiveWorkoutHeartRateStore({
        maxHistorySize: 10,
        maxChartPoints: 10,
        staleThresholdMs: 10_000,
        batchFlushSize: 5,
        onBatchFlush: (batch) => {
          flushedBatches.push(batch);
        },
      });

      // Before real measurement arrives -> LIVE is FALSE and currentBpm is null
      store.setConnectionState('waiting_for_data', { id: 'DD:01', name: 'COROS PACE 3' });
      expect(store.getSnapshot(1_000).isLiveIndicatorVisible).toBe(false);
      expect(store.getSnapshot(1_000).currentBpm).toBeNull();

      for (let i = 0; i < 12; i++) {
        store.recordMeasurement(
          {
            bpm: 120 + i,
            timestampISO: new Date(10_000 + i * 1_000).toISOString(),
            deviceId: 'DD:01',
            deviceName: 'COROS PACE 3',
            brand: 'coros',
            dataQuality: 'verified',
          },
          10_000 + i * 1_000
        );
      }

      // Ring buffer capped at 10 (no memory leak), batched flush triggered twice (at 5 and 10, not 12 times!)
      const freshSnap = store.getSnapshot(21_500);
      expect(freshSnap.sessionHistory).toHaveLength(10);
      expect(freshSnap.chartData).toHaveLength(10);
      expect(flushedBatches).toHaveLength(2);
      expect(freshSnap.isLiveIndicatorVisible).toBe(true);
      expect(freshSnap.currentBpm).toBe(131);
      expect(freshSnap.minBpm).toBe(120);
      expect(freshSnap.maxBpm).toBe(131);

      // After >10s with no new packet -> LIVE removed, signal_lost, currentBpm cleared to null (NEVER keeps stale 131!)
      const wentStale = store.evaluateFreshness(32_000);
      expect(wentStale).toBe(true);
      const staleSnap = store.getSnapshot(32_000);
      expect(staleSnap.isLiveIndicatorVisible).toBe(false);
      expect(staleSnap.signalFreshness).toBe('signal_lost');
      expect(staleSnap.currentBpm).toBeNull();
      store.dispose();

      // Duplicate notifications within duplicatePacketWindowMs are dropped by BluetoothService
      const bridge = makeNativeBridge(makeNativeCaps());
      const mock = createMockBleTransport({
        device: { id: 'DD:02', name: 'Polar H10', hasHeartRateService: true },
      });
      const svc = new BluetoothService(
        new WearablePermissions(() => bridge),
        mock.transport,
        () => bridge,
        { duplicatePacketWindowMs: 200 }
      );
      const received: LiveHeartRateSample[] = [];
      await svc.startHeartRateStream((s) => received.push(s));
      mock.emitPacket(new Uint8Array([0x00, 142]), 50_000);
      mock.emitPacket(new Uint8Array([0x00, 142]), 50_050); // duplicate within 200ms -> ignored
      mock.emitPacket(new Uint8Array([0x00, 142]), 51_000); // 1s later -> accepted
      expect(received).toHaveLength(2);
      await svc.disconnect();
    });

    it('runs bounded reconnect (4 attempts) on unexpected drop, requires manual reconnect after limit, and suppresses reconnect on manual disconnect or cancellation', async () => {
      vi.useFakeTimers();
      const bridge = makeNativeBridge(makeNativeCaps());
      const mock = createMockBleTransport({
        device: { id: 'EE:01', name: 'Garmin Fenix', hasHeartRateService: true },
      });
      const svc = new BluetoothService(
        new WearablePermissions(() => bridge),
        mock.transport,
        () => bridge,
        { reconnectDelaysMs: [200, 500, 1000, 2000], connectionTimeoutMs: 5000 }
      );

      await svc.startHeartRateStream(() => {});
      expect(svc.getConnectionStatus()).toBe('waiting_for_data');

      // Manual disconnect MUST NOT schedule reconnect
      await svc.disconnect();
      await svc.disconnect(); // Safe to call repeatedly (idempotent)
      expect(svc.getConnectionStatus()).toBe('disconnected');
      await vi.advanceTimersByTimeAsync(10_000);
      expect(svc.getReconnectAttemptCount()).toBe(0);
      expect(mock.connectCalls).toBe(1);

      // Reconnect cancellation test
      await svc.startHeartRateStream(() => {});
      mock.emitDisconnect();
      expect(svc.getConnectionStatus()).toBe('reconnecting');
      svc.cancelReconnect();
      expect(svc.getConnectionStatus()).toBe('disconnected');
      const callsAfterCancel = mock.connectCalls;
      await vi.advanceTimersByTimeAsync(10_000);
      expect(mock.connectCalls).toBe(callsAfterCancel);

      // Bounded reconnect limit (4 attempts then manualReconnectRequired = true)
      const failingMock = createMockBleTransport({
        device: { id: 'EE:02', name: 'COROS Apex', hasHeartRateService: true },
        failConnectTimes: 0,
      });
      let dropFailuresActive = false;
      const origConnect = failingMock.transport.connect.bind(failingMock.transport);
      failingMock.transport.connect = async (dev) => {
        if (dropFailuresActive) {
          throw new WearableError('BLE_CONNECTION_FAILED', 'Still out of range');
        }
        return origConnect(dev);
      };

      const boundedSvc = new BluetoothService(
        new WearablePermissions(() => bridge),
        failingMock.transport,
        () => bridge,
        { reconnectDelaysMs: [200, 500, 1000, 2000], connectionTimeoutMs: 5000 }
      );

      await boundedSvc.startHeartRateStream(() => {});
      dropFailuresActive = true;
      failingMock.emitDisconnect();

      // Advance past all 4 bounded backoff attempts (200 + 500 + 1000 + 2000 = 3700ms)
      await vi.advanceTimersByTimeAsync(5000);
      expect(boundedSvc.getReconnectAttemptCount()).toBe(4);
      expect(boundedSvc.isManualReconnectRequired()).toBe(true);
      expect(boundedSvc.getConnectionStatus()).toBe('connection_lost');

      // Rapid connect / disconnect stress check (no leaks or errors)
      dropFailuresActive = false;
      await boundedSvc.manualReconnect();
      await boundedSvc.disconnect();
      await boundedSvc.connectHeartRateDevice('EE:02');
      await boundedSvc.disconnect();
      expect(boundedSvc.getConnectionStatus()).toBe('disconnected');
      boundedSvc.liveStore.dispose();
    });
  });
});
