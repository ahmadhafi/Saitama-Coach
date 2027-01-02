import type {
  HealthConnectAuthorizationState,
  HealthMetricType,
  NativeAndroidBridge,
  NativeAndroidWearableCapabilities,
  PermissionCheckResult,
  VendorAccountAuthorizationState,
} from './WearableTypes';

export const HEALTH_CONNECT_PERMISSION_MAP = {
  steps: 'android.permission.health.READ_STEPS',
  heartRateHistory: 'android.permission.health.READ_HEART_RATE',
  hrv: 'android.permission.health.READ_HEART_RATE_VARIABILITY',
  restingHeartRate: 'android.permission.health.READ_RESTING_HEART_RATE',
  sleep: 'android.permission.health.READ_SLEEP',
  sleepStages: 'android.permission.health.READ_SLEEP',
  exercise: 'android.permission.health.READ_EXERCISE',
  activeCalories: 'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
  totalCalories: 'android.permission.health.READ_TOTAL_CALORIES_BURNED',
  distance: 'android.permission.health.READ_DISTANCE',
  weight: 'android.permission.health.READ_WEIGHT',
  bodyFat: 'android.permission.health.READ_BODY_FAT',
  oxygenSaturation: 'android.permission.health.READ_OXYGEN_SATURATION',
} as const;

export function getWindowAndroidBridge(): NativeAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { SaitamaAndroid?: NativeAndroidBridge }).SaitamaAndroid;
  return candidate && typeof candidate === 'object' ? candidate : null;
}

export class WearablePermissions {
  private readonly bridgeProvider: () => NativeAndroidBridge | null;

  constructor(bridgeProvider: () => NativeAndroidBridge | null = getWindowAndroidBridge) {
    this.bridgeProvider = bridgeProvider;
  }

  getNativeCapabilities(): NativeAndroidWearableCapabilities | null {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.getWearableCapabilities !== 'function') {
      return null;
    }
    try {
      const raw = bridge.getWearableCapabilities();
      if (!raw || typeof raw !== 'string') return null;
      const parsed = JSON.parse(raw) as NativeAndroidWearableCapabilities;
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  check(
    vendorState: VendorAccountAuthorizationState = 'not_applicable',
    vendorReason?: string
  ): PermissionCheckResult {
    const nativeCaps = this.getNativeCapabilities();

    if (!nativeCaps) {
      return {
        healthConnect: {
          state: 'unsupported',
          granted: [],
          missing: Object.values(HEALTH_CONNECT_PERMISSION_MAP),
        },
        bluetooth: {
          granted: false,
          required: [],
          missing: [],
        },
        vendorAccount: {
          state: vendorState,
          reason: vendorReason,
        },
      };
    }

    if (!nativeCaps.trustedOrigin) {
      return {
        healthConnect: {
          state: 'denied',
          granted: [],
          missing: [],
        },
        bluetooth: {
          granted: false,
          required: [],
          missing: ['UNTRUSTED_ORIGIN'],
        },
        vendorAccount: {
          state: vendorState,
          reason: 'Untrusted origin blocked by Android native bridge.',
        },
      };
    }

    const hc = nativeCaps.healthConnect;
    const declared = hc?.declaredPermissions ?? [];
    const missingHc = hc?.missingPermissions ?? [];
    const missingSet = new Set(missingHc);
    const grantedHc = declared.filter((p) => !missingSet.has(p));

    let hcState: HealthConnectAuthorizationState;
    if (!hc || hc.status === 'unsupported_android_version') {
      hcState = 'unsupported';
    } else if (!hc.providerAvailable || hc.status === 'provider_not_installed' || hc.status === 'unavailable_platform_service') {
      hcState = 'unavailable';
    } else if (declared.length === 0) {
      hcState = 'unknown';
    } else if (missingHc.length === 0) {
      hcState = 'authorized';
    } else if (grantedHc.length > 0) {
      hcState = 'partial';
    } else {
      hcState = 'denied';
    }

    const ble = nativeCaps.ble;
    const bleMissing = ble?.missingPermissions ?? [];
    const bleRequired = ble?.requiredPermissions ?? [];
    const bleGranted = Boolean(ble?.hardwareSupported && ble?.permissionsGranted && bleMissing.length === 0);

    return {
      healthConnect: {
        state: hcState,
        granted: grantedHc,
        missing: missingHc,
      },
      bluetooth: {
        granted: bleGranted,
        required: bleRequired,
        missing: bleMissing,
      },
      vendorAccount: {
        state: vendorState,
        reason: vendorReason,
      },
    };
  }

  hasHealthPermission(checkResult: PermissionCheckResult, permission: string): boolean {
    return checkResult.healthConnect.granted.includes(permission);
  }

  async request(
    scope: 'health_connect' | 'bluetooth_le' | 'all' = 'all',
    vendorState: VendorAccountAuthorizationState = 'not_applicable',
    vendorReason?: string
  ): Promise<PermissionCheckResult> {
    const bridge = this.bridgeProvider();
    if (!bridge) {
      return this.check(vendorState, vendorReason);
    }

    if ((scope === 'bluetooth_le' || scope === 'all') && typeof bridge.requestBlePermissions === 'function') {
      bridge.requestBlePermissions();
    }
    if ((scope === 'health_connect' || scope === 'all') && typeof bridge.requestHealthConnectPermissions === 'function') {
      bridge.requestHealthConnectPermissions();
    }

    return this.check(vendorState, vendorReason);
  }

  /**
   * Feature-scoped on-demand Health Connect permission request.
   * Requests ONLY the exact permissions required by the feature being accessed,
   * never requesting every health permission on initial app launch.
   */
  async requestForMetrics(
    metrics: readonly HealthMetricType[],
    vendorState: VendorAccountAuthorizationState = 'not_applicable',
    vendorReason?: string
  ): Promise<PermissionCheckResult> {
    const bridge = this.bridgeProvider();
    const csv = Array.from(new Set(metrics)).join(',');
    if (bridge && csv) {
      if (typeof bridge.requestHealthConnectPermissionsForMetrics === 'function') {
        bridge.requestHealthConnectPermissionsForMetrics(csv);
      } else if (typeof bridge.requestHealthConnectPermissions === 'function') {
        bridge.requestHealthConnectPermissions();
      }
    }
    return this.check(vendorState, vendorReason);
  }

  openHealthConnectSettings(): boolean {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.openHealthConnectSettings !== 'function') {
      return false;
    }
    bridge.openHealthConnectSettings();
    return true;
  }

  openPrivacyPolicy(): boolean {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.openHealthPrivacyPolicy !== 'function') {
      return false;
    }
    bridge.openHealthPrivacyPolicy();
    return true;
  }
}
