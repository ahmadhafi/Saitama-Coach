import { DataNormalizer } from './utils/DataNormalizer';
import type {
  BleDeviceDescriptor,
  BrandVerificationLevel,
  CapabilityDetail,
  CapabilityKey,
  DetailedWearableCapabilities,
  WearableBrand,
  WearableCapabilities,
} from './WearableTypes';

export const BRAND_SOURCE_PACKAGES: Record<Exclude<WearableBrand, 'generic'>, readonly string[]> = {
  garmin: ['com.garmin.android.apps.connectmobile'],
  huawei: ['com.huawei.health'],
  samsung: ['com.sec.android.app.shealth'],
  amazfit: ['com.huami.watch.hmwatchmanager'],
  coros: ['com.coros.coros'],
};

/**
 * Official Bluetooth SIG Company Identifiers (assigned numbers) for verified brand attribution.
 * Note: Unverified advertised BLE names alone are NEVER trusted as verified brand identity.
 */
export const BLE_MANUFACTURER_COMPANY_IDS: Record<number, Exclude<WearableBrand, 'generic'>> = {
  0x0087: 'garmin',
  0x027d: 'huawei',
  0x0075: 'samsung',
  0x0157: 'amazfit', // Anhui Huami Information Technology Co., Ltd.
};

const MANUFACTURER_STRING_MAP: ReadonlyArray<{ pattern: RegExp; brand: Exclude<WearableBrand, 'generic'> }> = [
  { pattern: /^garmin\b/i, brand: 'garmin' },
  { pattern: /^huawei\b/i, brand: 'huawei' },
  { pattern: /^samsung\b/i, brand: 'samsung' },
  { pattern: /^(huami|zepp|amazfit)\b/i, brand: 'amazfit' },
  { pattern: /^coros\b/i, brand: 'coros' },
];

export interface BrandDetectionResult {
  brand: WearableBrand;
  verification: BrandVerificationLevel;
  validMetadata: boolean;
  reason?: string;
}

export class WearableCapabilitiesHelper {
  static createUnknownDetailed(reason = 'Capability has not been verified on this device yet.'): DetailedWearableCapabilities {
    const keys: CapabilityKey[] = [
      'steps',
      'heartRateHistory',
      'liveHeartRate',
      'sleep',
      'sleepStages',
      'activeCalories',
      'totalCalories',
      'distance',
      'weight',
      'bodyFat',
      'hrv',
      'oxygenSaturation',
    ];
    const detailed = {} as DetailedWearableCapabilities;
    for (const key of keys) {
      detailed[key] = { status: 'unknown', reason };
    }
    return detailed;
  }

  static summarize(detailed: DetailedWearableCapabilities): WearableCapabilities {
    return {
      steps: detailed.steps.status === 'supported',
      heartRateHistory: detailed.heartRateHistory.status === 'supported',
      liveHeartRate: detailed.liveHeartRate.status === 'supported',
      sleep: detailed.sleep.status === 'supported',
      sleepStages: detailed.sleepStages.status === 'supported',
      activeCalories: detailed.activeCalories.status === 'supported',
      totalCalories: detailed.totalCalories.status === 'supported',
      distance: detailed.distance.status === 'supported',
      weight: detailed.weight.status === 'supported',
      bodyFat: detailed.bodyFat.status === 'supported',
      hrv: detailed.hrv.status === 'supported',
      oxygenSaturation: detailed.oxygenSaturation.status === 'supported',
    };
  }

  static mergeDetail(
    base: DetailedWearableCapabilities,
    overrides: Partial<Record<CapabilityKey, CapabilityDetail>>
  ): DetailedWearableCapabilities {
    return { ...base, ...overrides };
  }

  /**
   * Detects brand strictly from verified Health Connect package origin metadata.
   * Rejects malformed/invalid metadata instead of guessing.
   */
  static detectBrandFromPackageOrigin(sourcePackage: unknown): BrandDetectionResult {
    if (!DataNormalizer.isValidSourceApplication(sourcePackage)) {
      return {
        brand: 'generic',
        verification: 'unknown',
        validMetadata: false,
        reason: 'Source package metadata is empty or malformed.',
      };
    }

    const normalized = sourcePackage.trim().toLowerCase();
    for (const [brand, packages] of Object.entries(BRAND_SOURCE_PACKAGES) as Array<
      [Exclude<WearableBrand, 'generic'>, readonly string[]]
    >) {
      if (packages.includes(normalized)) {
        return {
          brand,
          verification: 'verified_package_origin',
          validMetadata: true,
        };
      }
    }

    return {
      brand: 'generic',
      verification: 'unknown',
      validMetadata: true,
      reason: `Unrecognized package origin "${normalized}".`,
    };
  }

  /**
   * Detects brand from verified BLE GATT/advertising manufacturer metadata.
   * Explicitly refuses to trust an unverified Bluetooth device name alone.
   */
  static detectBrandFromBleDescriptor(descriptor: BleDeviceDescriptor | null | undefined): BrandDetectionResult {
    if (!descriptor || typeof descriptor.id !== 'string' || !descriptor.id.trim()) {
      return {
        brand: 'generic',
        verification: 'unknown',
        validMetadata: false,
        reason: 'BLE device descriptor is missing a valid device ID.',
      };
    }

    if (
      typeof descriptor.manufacturerCompanyId === 'number' &&
      Object.prototype.hasOwnProperty.call(BLE_MANUFACTURER_COMPANY_IDS, descriptor.manufacturerCompanyId)
    ) {
      return {
        brand: BLE_MANUFACTURER_COMPANY_IDS[descriptor.manufacturerCompanyId]!,
        verification: 'verified_ble_manufacturer',
        validMetadata: true,
      };
    }

    if (typeof descriptor.manufacturerName === 'string' && descriptor.manufacturerName.trim()) {
      const mfg = descriptor.manufacturerName.trim();
      for (const entry of MANUFACTURER_STRING_MAP) {
        if (entry.pattern.test(mfg)) {
          return {
            brand: entry.brand,
            verification: 'verified_ble_manufacturer',
            validMetadata: true,
          };
        }
      }
    }

    // Do NOT identify brand solely from unverified Bluetooth advertised name.
    if (typeof descriptor.name === 'string' && descriptor.name.trim()) {
      return {
        brand: 'generic',
        verification: 'unverified_name_only',
        validMetadata: true,
        reason:
          'Bluetooth advertised name alone cannot verify brand identity; falling back to generic BLE Heart Rate device.',
      };
    }

    return {
      brand: 'generic',
      verification: 'unknown',
      validMetadata: true,
      reason: 'No verifiable manufacturer metadata provided by BLE device.',
    };
  }
}
