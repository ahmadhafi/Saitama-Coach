import { describe, expect, it, vi } from 'vitest';
import {
  type BleGattConnectionHandle,
  type BleTransport,
  ConnectionStateMachine,
  DataDeduplicator,
  DataNormalizer,
  GenericBleProvider,
  HEALTH_CONNECT_PERMISSION_MAP,
  HeartRateParser,
  type HealthConnectTransport,
  HuaweiProvider,
  type LiveHeartRateSample,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
  type RawHealthRecord,
  SamsungProvider,
  TimezoneHandler,
  WearableCapabilitiesHelper,
  WearableError,
  WearableManager,
  type WearOSCompanionExtensionPoint,
} from '../src/services/wearable';

function makeNativeBridge(caps: NativeAndroidWearableCapabilities): NativeAndroidBridge {
  return {
    getWearableCapabilities: () => JSON.stringify(caps),
    requestBlePermissions: vi.fn(),
    requestHealthConnectPermissions: vi.fn(),
    openHealthConnectSettings: vi.fn(),
    openHealthPrivacyPolicy: vi.fn(),
  };
}

function makeFullNativeCaps(overrides?: Partial<NativeAndroidWearableCapabilities>): NativeAndroidWearableCapabilities {
  const allHcPerms = Array.from(new Set(Object.values(HEALTH_CONNECT_PERMISSION_MAP)));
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
      declaredPermissions: allHcPerms,
      missingPermissions: [],
      grantedCount: allHcPerms.length,
      totalCount: allHcPerms.length,
    },
    ...overrides,
  };
}

function makeMockHcTransport(
  origins: string[],
  records: RawHealthRecord[] = []
): HealthConnectTransport {
  return {
    listDetectedDataOrigins: async () => origins,
    readRecords: async () => records,
  };
}

function makeMockBleTransport(options: {
  supported?: boolean;
  device?: {
    id: string;
    name?: string;
    hasHeartRateService: boolean;
    manufacturerCompanyId?: number;
    manufacturerName?: string;
  } | null;
  onEmitRef?: { emit?: (payload: Uint8Array) => void; drop?: () => void };
}): BleTransport {
  return {
    isSupported: () => options.supported ?? true,
    scanAndSelectHeartRateDevice: async () => options.device ?? null,
    connect: async (device): Promise<BleGattConnectionHandle> => ({
      device,
      async subscribeHeartRate(onPayload, onDisconnect) {
        if (options.onEmitRef) {
          options.onEmitRef.emit = (payload) => onPayload(payload);
          options.onEmitRef.drop = () => onDisconnect();
        }
        return async () => {
          if (options.onEmitRef) {
            options.onEmitRef.emit = undefined;
            options.onEmitRef.drop = undefined;
          }
        };
      },
      async disconnect() {
        // Clean disconnect
      },
    }),
  };
}

describe('Phase 03 — Multi-Brand Wearable Architecture', () => {
  describe('1. Brand Detection & Metadata Verification', () => {
    it('detects all 5 target brands from verified Health Connect package origins', () => {
      const manager = new WearableManager({ bridgeProvider: () => null });
      expect(manager.detectBrandFromPackageOrigin('com.garmin.android.apps.connectmobile')).toMatchObject({
        brand: 'garmin',
        verification: 'verified_package_origin',
        validMetadata: true,
      });
      expect(manager.detectBrandFromPackageOrigin('com.huawei.health')).toMatchObject({
        brand: 'huawei',
        verification: 'verified_package_origin',
        validMetadata: true,
      });
      expect(manager.detectBrandFromPackageOrigin('com.sec.android.app.shealth')).toMatchObject({
        brand: 'samsung',
        verification: 'verified_package_origin',
        validMetadata: true,
      });
      expect(manager.detectBrandFromPackageOrigin('com.huami.watch.hmwatchmanager')).toMatchObject({
        brand: 'amazfit',
        verification: 'verified_package_origin',
        validMetadata: true,
      });
      expect(manager.detectBrandFromPackageOrigin('com.coros.coros')).toMatchObject({
        brand: 'coros',
        verification: 'verified_package_origin',
        validMetadata: true,
      });
    });

    it('detects verified BLE brands from Bluetooth SIG Company IDs or GATT Manufacturer Name', () => {
      expect(
        WearableCapabilitiesHelper.detectBrandFromBleDescriptor({
          id: 'AA:BB:CC:01',
          name: 'Forerunner 265',
          hasHeartRateService: true,
          manufacturerCompanyId: 0x0087,
        })
      ).toMatchObject({ brand: 'garmin', verification: 'verified_ble_manufacturer', validMetadata: true });

      expect(
        WearableCapabilitiesHelper.detectBrandFromBleDescriptor({
          id: 'AA:BB:CC:02',
          name: 'PACE 3',
          hasHeartRateService: true,
          manufacturerName: 'COROS Wearables Inc.',
        })
      ).toMatchObject({ brand: 'coros', verification: 'verified_ble_manufacturer', validMetadata: true });
    });

    it('NEVER trusts unverified Bluetooth advertised names alone and falls back to generic', () => {
      const detected = WearableCapabilitiesHelper.detectBrandFromBleDescriptor({
        id: 'AA:BB:CC:99',
        name: 'Garmin Fenix Clone',
        hasHeartRateService: true,
      });
      expect(detected.brand).toBe('generic');
      expect(detected.verification).toBe('unverified_name_only');
      expect(detected.validMetadata).toBe(true);
    });
  });

  describe('2. Provider Registration', () => {
    it('registers all 6 default providers (Garmin, Huawei, Samsung, Amazfit, COROS, Generic BLE)', () => {
      const manager = new WearableManager({ bridgeProvider: () => null });
      expect(manager.getRegisteredBrands()).toEqual([
        'garmin',
        'huawei',
        'samsung',
        'amazfit',
        'coros',
        'generic',
      ]);
      expect(manager.getAllProviders()).toHaveLength(6);
    });

    it('prevents accidental duplicate registration unless replace=true is passed', () => {
      const manager = new WearableManager({ bridgeProvider: () => null });
      const existingGeneric = manager.getProvider<GenericBleProvider>('generic')!;
      expect(() => manager.registerProvider(existingGeneric)).toThrow(WearableError);
      expect(() => manager.registerProvider(existingGeneric, { replace: true })).not.toThrow();
      expect(manager.unregisterProvider('generic')).toBe(true);
      expect(manager.getProvider('generic')).toBeUndefined();
    });
  });

  describe('3. Capability Detection & Unsupported Capabilities', () => {
    it('distinguishes authorized Health Connect without brand data source as requires_setup (not connected)', async () => {
      const bridge = makeNativeBridge(makeFullNativeCaps());
      const hcTransport = makeMockHcTransport(['com.sec.android.app.shealth'], []);
      const bleTransport = makeMockBleTransport({ supported: true, device: null });
      const manager = new WearableManager({
        bridgeProvider: () => bridge,
        healthConnectTransport: hcTransport,
        bleTransport,
      });

      // Amazfit/Zepp has NO detected source in Health Connect (only Samsung Health exists)
      const amazfit = manager.getProvider('amazfit')!;
      const amazfitCaps = await amazfit.getCapabilities();
      expect(amazfitCaps.detailed.steps.status).toBe('requires_setup');
      expect(amazfitCaps.detailed.heartRateHistory.status).toBe('requires_setup');
      expect(amazfitCaps.summary.steps).toBe(false);

      const amazfitConnect = await amazfit.connect({ preferredMethod: 'health_connect' });
      expect(amazfitConnect.ok).toBe(false);
      expect(amazfitConnect.errorCode).toBe('HEALTH_SOURCE_NOT_DETECTED');
      expect(amazfitConnect.dimensions.healthConnectAuthorization).toBe('authorized');
      expect(amazfitConnect.dimensions.healthDataSourceAvailability).toBe('source_not_detected');

      // Meanwhile Samsung DOES have verified source data
      const samsung = manager.getProvider<SamsungProvider>('samsung')!;
      const samsungCaps = await samsung.getCapabilities();
      expect(samsungCaps.detailed.steps.status).toBe('supported');
      expect(samsungCaps.detailed.sleep.status).toBe('supported');
      // Samsung live HR without Wear OS companion or discovered BLE 0x180D is honestly requires_setup
      expect(samsungCaps.detailed.liveHeartRate.status).toBe('requires_setup');
      expect(samsungCaps.summary.liveHeartRate).toBe(false);
    });

    it('reports Huawei Health Kit as requires_setup when official approval is not configured and HC source is absent', async () => {
      const bridge = makeNativeBridge(makeFullNativeCaps());
      const hcTransport = makeMockHcTransport([], []);
      const manager = new WearableManager({
        bridgeProvider: () => bridge,
        healthConnectTransport: hcTransport,
        bleTransport: makeMockBleTransport({ supported: true }),
      });

      const huawei = manager.getProvider<HuaweiProvider>('huawei')!;
      const caps = await huawei.getCapabilities();
      expect(caps.detailed.steps.status).toBe('requires_setup');
      expect(caps.detailed.sleep.status).toBe('requires_setup');
      expect(huawei.getConnectionStatus().dimensions.vendorAccountAuthorization).toBe('requires_setup');
    });

    it('supports Samsung WearOSCompanionExtensionPoint without requiring a Wear OS module now', async () => {
      const bridge = makeNativeBridge(makeFullNativeCaps());
      const manager = new WearableManager({
        bridgeProvider: () => bridge,
        healthConnectTransport: makeMockHcTransport(['com.sec.android.app.shealth']),
        bleTransport: makeMockBleTransport({ supported: true }),
      });

      const samsung = manager.getProvider<SamsungProvider>('samsung')!;
      const noCompRes = await samsung.startLiveHeartRate(() => {});
      expect(noCompRes.ok).toBe(false);
      expect(noCompRes.errorCode).toBe('WEAR_OS_COMPANION_REQUIRED');

      const mockExtension: WearOSCompanionExtensionPoint = {
        id: 'coach-saitama-wearos-stub',
        supportedBrands: ['samsung'],
        isCompanionInstalled: async () => true,
        startLiveHeartRateStream: async (onSample) => {
          onSample({
            bpm: 136,
            timestampISO: new Date().toISOString(),
            deviceId: 'wearos-galaxy-watch-7',
            deviceName: 'Galaxy Watch 7',
            brand: 'samsung',
            dataQuality: 'verified',
          });
          return { ok: true, status: 'live', streamingState: 'live' };
        },
        stopLiveHeartRateStream: async () => {},
      };

      samsung.registerWearOSCompanion(mockExtension);
      const caps = await samsung.getCapabilities();
      expect(caps.detailed.liveHeartRate.status).toBe('supported');
      expect(caps.detailed.liveHeartRate.via).toBe('wear_os');

      const samples: LiveHeartRateSample[] = [];
      const started = await samsung.startLiveHeartRate((s) => samples.push(s));
      expect(started.ok).toBe(true);
      expect(samples[0]?.bpm).toBe(136);
    });

    it('honestly marks historical metrics as unsupported on GenericBleProvider', async () => {
      const manager = new WearableManager({
        bridgeProvider: () => null,
        bleTransport: makeMockBleTransport({ supported: true }),
      });

      const generic = manager.getProvider('generic')!;
      const caps = await generic.getCapabilities();
      expect(caps.detailed.liveHeartRate.status).toBe('supported');
      expect(caps.detailed.steps.status).toBe('unsupported');
      expect(caps.detailed.sleep.status).toBe('unsupported');
      expect(caps.detailed.weight.status).toBe('unsupported');
      expect(caps.summary.liveHeartRate).toBe(true);
      expect(caps.summary.steps).toBe(false);

      const syncRes = await generic.sync({
        userId: 'user_hafi',
        startTime: '2026-12-28T00:00:00Z',
        endTime: '2026-12-29T00:00:00Z',
      });
      expect(syncRes.ok).toBe(false);
      expect(syncRes.status).toBe('unsupported');
    });
  });

  describe('4. Partial Permissions', () => {
    it('accurately separates granted vs missing_permission capabilities when only a subset of HC permissions is granted', async () => {
      const allHcPerms = Array.from(new Set(Object.values(HEALTH_CONNECT_PERMISSION_MAP)));
      const missing = allHcPerms.filter((p) => p !== HEALTH_CONNECT_PERMISSION_MAP.heartRateHistory);
      const partialCaps = makeFullNativeCaps({
        healthConnect: {
          status: 'available_platform_api34',
          providerAvailable: true,
          platformApiSupported: true,
          declaredPermissions: allHcPerms,
          missingPermissions: missing,
          grantedCount: 1,
          totalCount: allHcPerms.length,
        },
      });

      const manager = new WearableManager({
        bridgeProvider: () => makeNativeBridge(partialCaps),
        healthConnectTransport: makeMockHcTransport(['com.garmin.android.apps.connectmobile']),
        bleTransport: makeMockBleTransport({ supported: true }),
      });

      const garmin = manager.getProvider('garmin')!;
      const perm = await garmin.checkPermissions();
      expect(perm.healthConnect.state).toBe('partial');

      const caps = await garmin.getCapabilities();
      expect(caps.detailed.heartRateHistory.status).toBe('supported');
      expect(caps.detailed.sleep.status).toBe('missing_permission');
      expect(caps.detailed.steps.status).toBe('missing_permission');
      expect(caps.detailed.weight.status).toBe('missing_permission');
      expect(caps.summary.heartRateHistory).toBe(true);
      expect(caps.summary.sleep).toBe(false);
    });
  });

  describe('5. State Transitions & HeartRateParser (0x2A37)', () => {
    it('validates legal state machine transitions and rejects illegal transitions', () => {
      const sm = new ConnectionStateMachine('disconnected');
      expect(sm.canTransition('live')).toBe(false);
      expect(() => sm.transition('live')).toThrow(WearableError);

      sm.transition('scanning');
      sm.transition('connecting');
      sm.transition('connected');
      sm.transition('waiting_for_data');
      sm.transition('live');
      sm.transition('connection_lost');
      sm.transition('reconnecting');
      sm.transition('live');
      sm.transition('disconnected');
      expect(sm.getState()).toBe('disconnected');
      expect(sm.getHistory().length).toBe(9);
    });

    it('decodes 8-bit, 16-bit, sensor contact, energy expended, and RR intervals from GATT 0x2A37', () => {
      // Flags = 0x16 (8-bit BPM, contact supported + detected, RR present): BPM=148, RR=512 (500ms)
      const buf8 = new Uint8Array([0x16, 148, 0x00, 0x02]);
      const p8 = HeartRateParser.parse(buf8);
      expect(p8.bpm).toBe(148);
      expect(p8.sensorContactSupported).toBe(true);
      expect(p8.sensorContactDetected).toBe(true);
      expect(p8.rrIntervalsMs).toEqual([500]);
      expect(p8.dataQuality).toBe('verified');

      // Flags = 0x0D (16-bit BPM, contact supported but NOT detected, energy expended=120kJ): BPM=185
      const buf16 = new Uint8Array([0x0d, 185, 0, 120, 0]);
      const p16 = HeartRateParser.parse(buf16);
      expect(p16.bpm).toBe(185);
      expect(p16.energyExpendedKj).toBe(120);
      expect(p16.dataQuality).toBe('low_confidence');

      // Out-of-bounds BPM rejected
      expect(() => HeartRateParser.parse(new Uint8Array([0x00, 12]))).toThrow(WearableError);
      expect(() => HeartRateParser.parse(new Uint8Array([0x00]))).toThrow(WearableError);
    });
  });

  describe('6. Multiple Providers, No Available Device, & Per-User Isolation', () => {
    it('handles no available device honestly with zero fabricated data', async () => {
      const manager = new WearableManager({
        bridgeProvider: () => null,
        healthConnectTransport: makeMockHcTransport([]),
        bleTransport: makeMockBleTransport({ supported: true, device: null }),
      });

      const generic = manager.getProvider('generic')!;
      const conn = await generic.connect({ preferredMethod: 'bluetooth_le' });
      expect(conn.ok).toBe(false);
      expect(conn.errorCode).toBe('BLE_DEVICE_NOT_FOUND');

      // Device without standard 0x180D Heart Rate Service is rejected
      const managerNoHrm = new WearableManager({
        bridgeProvider: () => null,
        bleTransport: makeMockBleTransport({
          supported: true,
          device: { id: 'non-hrm-1', name: 'Random Speaker', hasHeartRateService: false },
        }),
      });
      const resNoHrm = await managerNoHrm.getProvider('generic')!.connect({ preferredMethod: 'bluetooth_le' });
      expect(resNoHrm.ok).toBe(false);
      expect(resNoHrm.errorCode).toBe('BLE_HEART_RATE_SERVICE_MISSING');
    });

    it('syncs multiple providers independently, streams real BLE HR, deduplicates, and isolates users', async () => {
      const emitRef: { emit?: (p: Uint8Array) => void; drop?: () => void } = {};
      const records: RawHealthRecord[] = [
        {
          metricType: 'steps',
          value: 8420,
          unit: 'count',
          startTime: '2026-12-29T00:00:00Z',
          endTime: '2026-12-29T08:00:00Z',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'garmin-steps-1',
          connectionMethod: 'health_connect',
          dataQuality: 'verified',
        },
        // Duplicate externalRecordId with lower quality should be deduplicated out
        {
          metricType: 'steps',
          value: 8400,
          unit: 'count',
          startTime: '2026-12-29T00:00:00Z',
          endTime: '2026-12-29T08:00:00Z',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          externalRecordId: 'garmin-steps-1',
          connectionMethod: 'health_connect',
          dataQuality: 'estimated',
        },
        {
          metricType: 'sleep_duration',
          value: 28800, // seconds -> normalized to 480 min
          unit: 's',
          startTime: '2026-12-28T22:30:00+07:00',
          endTime: '2026-12-29T06:30:00+07:00',
          sourceApplication: 'com.coros.coros',
          externalRecordId: 'coros-sleep-1',
          connectionMethod: 'health_connect',
          dataQuality: 'verified',
        },
      ];

      const manager = new WearableManager({
        bridgeProvider: () => makeNativeBridge(makeFullNativeCaps()),
        healthConnectTransport: makeMockHcTransport(
          ['com.garmin.android.apps.connectmobile', 'com.coros.coros'],
          records
        ),
        bleTransport: makeMockBleTransport({
          supported: true,
          device: {
            id: 'polar-h10-01',
            name: 'Polar H10',
            hasHeartRateService: true,
          },
          onEmitRef: emitRef,
        }),
      });

      const summary = await manager.syncAll(
        {
          userId: 'user_hafi',
          startTime: '2026-12-28T00:00:00Z',
          endTime: '2026-12-29T23:59:59Z',
        },
        ['garmin', 'coros', 'amazfit']
      );

      expect(summary.succeededBrands).toEqual(['garmin', 'coros']);
      expect(summary.failedBrands).toEqual(['amazfit']);
      expect(summary.mergedMetrics).toHaveLength(2);

      const sleepMetric = summary.mergedMetrics.find((m) => m.metricType === 'sleep_duration');
      expect(sleepMetric?.value).toBe(480);
      expect(sleepMetric?.unit).toBe('min');
      expect(sleepMetric?.userId).toBe('user_hafi');

      // Live BLE stream on generic chest strap
      const liveSamples: LiveHeartRateSample[] = [];
      const generic = manager.getProvider('generic')!;
      const started = await generic.startLiveHeartRate((s) => liveSamples.push(s));
      expect(started.ok).toBe(true);
      expect(started.streamingState).toBe('waiting_for_data');

      emitRef.emit?.(new Uint8Array([0x06, 152]));
      expect(liveSamples).toHaveLength(1);
      expect(liveSamples[0]?.bpm).toBe(152);
      expect(manager.bluetooth.getStreamingState()).toBe('live');

      // Drop link transitions cleanly through connection_lost into bounded reconnecting (Phase 05)
      emitRef.drop?.();
      expect(manager.bluetooth.getConnectionStatus()).toBe('reconnecting');

      // Per-user isolation: Lila sees none of Hafi's cached metrics
      expect(manager.syncManager.getCachedMetricsForUser('user_hafi')).toHaveLength(2);
      expect(manager.syncManager.getCachedMetricsForUser('user_lila')).toHaveLength(0);

      await manager.resetForUser('user_hafi');
      expect(manager.syncManager.getCachedMetricsForUser('user_hafi')).toHaveLength(0);
    });
  });

  describe('7. Invalid Source Metadata & Timezone/Deduplication Integrity', () => {
    it('rejects empty, malformed, and out-of-range source metadata cleanly', () => {
      expect(WearableCapabilitiesHelper.detectBrandFromPackageOrigin('')).toMatchObject({
        brand: 'generic',
        validMetadata: false,
      });
      expect(WearableCapabilitiesHelper.detectBrandFromPackageOrigin('bad source with spaces!!')).toMatchObject({
        brand: 'generic',
        validMetadata: false,
      });

      const batch = DataNormalizer.normalizeBatch(
        [
          {
            metricType: 'heart_rate',
            value: 140,
            unit: 'bpm',
            startTime: '2026-12-29T07:00:00Z',
            endTime: '2026-12-29T07:01:00Z',
            sourceApplication: '', // invalid empty source
            connectionMethod: 'health_connect',
          },
          {
            metricType: 'heart_rate',
            value: 999, // impossible physiological BPM
            unit: 'bpm',
            startTime: '2026-12-29T07:00:00Z',
            endTime: '2026-12-29T07:01:00Z',
            sourceApplication: 'com.garmin.android.apps.connectmobile',
            connectionMethod: 'health_connect',
          },
          {
            metricType: 'steps',
            value: 500,
            unit: 'count',
            startTime: '2026-12-29T09:00:00Z',
            endTime: '2026-12-29T08:00:00Z', // reversed range
            sourceApplication: 'com.garmin.android.apps.connectmobile',
            connectionMethod: 'health_connect',
          },
        ],
        'user_hafi',
        '2026-12-29T10:00:00Z'
      );

      expect(batch.metrics).toHaveLength(0);
      expect(batch.rejectedCount).toBe(3);

      // Timezone projection preserves WIB day boundary accurately
      expect(TimezoneHandler.toLocalDateKey('2026-12-28T18:30:00Z', 'Asia/Jakarta')).toBe('2026-12-29');

      // Deduplicator keeps verified record over low_confidence record for identical window
      const deduped = DataDeduplicator.deduplicate([
        {
          metricType: 'heart_rate',
          value: 130,
          unit: 'bpm',
          startTime: '2026-12-29T07:00:00.000Z',
          endTime: '2026-12-29T07:01:00.000Z',
          measurementTimestamp: '2026-12-29T07:01:00.000Z',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          connectionMethod: 'health_connect',
          lastSyncTimestamp: '2026-12-29T07:05:00.000Z',
          userId: 'user_hafi',
          dataQuality: 'low_confidence',
        },
        {
          metricType: 'heart_rate',
          value: 132,
          unit: 'bpm',
          startTime: '2026-12-29T07:00:00.000Z',
          endTime: '2026-12-29T07:01:00.000Z',
          measurementTimestamp: '2026-12-29T07:01:00.000Z',
          sourceApplication: 'com.garmin.android.apps.connectmobile',
          connectionMethod: 'health_connect',
          lastSyncTimestamp: '2026-12-29T07:02:00.000Z',
          userId: 'user_hafi',
          dataQuality: 'verified',
        },
      ]);
      expect(deduped).toHaveLength(1);
      expect(deduped[0]?.value).toBe(132);
      expect(deduped[0]?.dataQuality).toBe('verified');
    });
  });
});
