import { describe, expect, it } from 'vitest';
import {
  WearableManager,
  type HealthConnectAvailabilityReport,
} from '../src/services/wearable';
import {
  ALL_WEARABLE_UI_ERROR_IDS,
  getWearableUiError,
  mapErrorCodeToUiErrorId,
  type WearableErrorActionId,
} from '../src/ui/components/WearableErrorCatalog';
import {
  computeHeartRateZone,
  formatMeasurementAge,
  getPermissionCategoryStatusLabel,
  renderRealLiveHrGraphSvg,
} from '../src/ui/views/ConnectedDevicesView';

const VALID_ACTIONS = new Set<WearableErrorActionId>([
  'retry',
  'open_settings',
  'view_guide',
  'reconnect',
  'sync_now',
  'choose_other_device',
]);

function makeAvailability(
  overrides: Partial<HealthConnectAvailabilityReport> = {}
): HealthConnectAvailabilityReport {
  return {
    available: true,
    status: 'available',
    androidSdkInt: 35,
    googleServicesAvailable: true,
    providerInstalled: true,
    providerVersionCode: 1000,
    garminRequiresAndroid14: true,
    garminHealthConnectSupported: true,
    garminNoticeId: 'Garmin memerlukan Android 14+',
    garminNoticeEn: 'Garmin requires Android 14+',
    authorizationState: 'unknown',
    permissionsByMetric: {},
    missingPermissions: [],
    workoutsUnaffected: true,
    requiresPhysicalDevice: false,
    ...overrides,
  };
}

describe('Phase 07 — Connected Devices UI & Regression Tests', () => {
  it('provides all 14 required error states with localized copy and valid actions', () => {
    expect(ALL_WEARABLE_UI_ERROR_IDS).toHaveLength(14);
    for (const id of ALL_WEARABLE_UI_ERROR_IDS) {
      for (const lang of ['id', 'en'] as const) {
        const spec = getWearableUiError(id, lang);
        expect(spec.id).toBe(id);
        expect(spec.title.trim().length).toBeGreaterThan(3);
        expect(spec.description.trim().length).toBeGreaterThan(10);
        expect(spec.actions.length).toBeGreaterThanOrEqual(1);
        for (const action of spec.actions) {
          expect(VALID_ACTIONS.has(action.id)).toBe(true);
          expect(action.label.trim().length).toBeGreaterThan(2);
        }
      }
    }
  });

  it('maps WearableErrorCode values cleanly onto Phase 07 UI error IDs', () => {
    expect(mapErrorCodeToUiErrorId('BLE_DISABLED')).toBe('bluetooth_disabled');
    expect(mapErrorCodeToUiErrorId('BLE_PERMISSION_DENIED')).toBe('ble_permission_denied');
    expect(mapErrorCodeToUiErrorId('HEALTH_CONNECT_PERMISSION_DENIED')).toBe(
      'health_permission_denied'
    );
    expect(mapErrorCodeToUiErrorId('BLE_DEVICE_NOT_FOUND')).toBe('device_not_found');
    expect(mapErrorCodeToUiErrorId('BLE_HEART_RATE_SERVICE_MISSING')).toBe(
      'broadcast_unsupported'
    );
    expect(mapErrorCodeToUiErrorId('HEALTH_CONNECT_UNAVAILABLE')).toBe(
      'health_connect_unavailable'
    );
    expect(mapErrorCodeToUiErrorId('BLE_DISCONNECTED')).toBe('connection_lost');
    expect(mapErrorCodeToUiErrorId('BLE_CONNECTION_FAILED')).toBe('device_busy');
    expect(mapErrorCodeToUiErrorId('HEALTH_SOURCE_NOT_DETECTED')).toBe('source_unavailable');
    expect(mapErrorCodeToUiErrorId('VENDOR_SDK_NOT_CONFIGURED')).toBe('vendor_approval_required');
    expect(mapErrorCodeToUiErrorId('SYNC_FAILED')).toBe('sync_failed');
  });

  it('renders an honest empty graph when fewer than 2 real BPM samples exist and real SVG polyline when >= 2', () => {
    const empty0 = renderRealLiveHrGraphSvg([], true);
    expect(empty0).toContain('cd-empty-graph');
    expect(empty0).not.toContain('<polyline');

    const empty1 = renderRealLiveHrGraphSvg([{ tMs: 1000, bpm: 120 }], false);
    expect(empty1).toContain('cd-empty-graph');
    expect(empty1).not.toContain('<polyline');

    const realGraph = renderRealLiveHrGraphSvg(
      [
        { tMs: 1000, bpm: 112 },
        { tMs: 2000, bpm: 128 },
        { tMs: 3000, bpm: 136 },
      ],
      true
    );
    expect(realGraph).toContain('<svg');
    expect(realGraph).toContain('<polyline');
    expect(realGraph).not.toContain('cd-empty-graph');
  });

  it('computes heart rate zones only for real positive BPM readings', () => {
    expect(computeHeartRateZone(null, 28, true)).toBeNull();
    expect(computeHeartRateZone(0, 28, false)).toBeNull();
    expect(computeHeartRateZone(-10, 28, true)).toBeNull();

    const z2 = computeHeartRateZone(125, 28, true);
    expect(z2?.label).toContain('Zona 2');
    const z3 = computeHeartRateZone(146, 28, false);
    expect(z3?.label).toContain('Zone 3');
  });

  it('formats measurement age accurately in ID and EN', () => {
    expect(formatMeasurementAge(null, 10_000, true)).toBe('—');
    expect(formatMeasurementAge(9_500, 10_000, true)).toBe('Baru saja');
    expect(formatMeasurementAge(9_500, 10_000, false)).toBe('Just now');
    expect(formatMeasurementAge(5_000, 10_000, true)).toBe('5 dtk lalu');
    expect(formatMeasurementAge(5_000, 10_000, false)).toBe('5s ago');
    expect(formatMeasurementAge(0, 125_000, true)).toBe('2 mnt lalu');
    expect(formatMeasurementAge(0, 125_000, false)).toBe('2m ago');
  });

  it('maps all 5 required Health Connect permission category statuses honestly', () => {
    const granted = getPermissionCategoryStatusLabel(
      makeAvailability({ permissionsByMetric: { steps: 'granted' } }),
      'steps',
      true
    );
    expect(granted.label).toBe('Diizinkan');

    const missing = getPermissionCategoryStatusLabel(
      makeAvailability({ permissionsByMetric: { heartRateHistory: 'missing' } }),
      'heartRateHistory',
      true
    );
    expect(missing.label).toBe('Belum diizinkan');

    const unavailable = getPermissionCategoryStatusLabel(
      makeAvailability({ permissionsByMetric: {} }),
      'hrv',
      true
    );
    expect(unavailable.label).toBe('Tidak tersedia');

    const unsupported = getPermissionCategoryStatusLabel(
      makeAvailability({ available: false, status: 'web_unavailable' }),
      'steps',
      true
    );
    expect(unsupported.label).toBe('Tidak didukung');

    const setupReq = getPermissionCategoryStatusLabel(
      makeAvailability({ available: false, status: 'install_required' }),
      'steps',
      true
    );
    expect(setupReq.label).toBe('Memerlukan pengaturan');
  });

  it('initializes WearableManager live heart rate snapshot honestly with null BPM and zero fake samples', () => {
    const manager = new WearableManager({ bridgeProvider: () => null });
    const snap = manager.liveHeartRate.getSnapshot();
    expect(snap.currentBpm).toBeNull();
    expect(snap.averageBpm).toBeNull();
    expect(snap.maxBpm).toBeNull();
    expect(snap.isLiveIndicatorVisible).toBe(false);
    expect(snap.chartData).toHaveLength(0);
    expect(manager.getRegisteredBrands()).toEqual([
      'garmin',
      'huawei',
      'samsung',
      'amazfit',
      'coros',
      'generic',
    ]);
  });
});
