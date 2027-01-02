import type { HealthSourceClassification } from './HealthConnectSourceRegistry';
import { AmazfitProvider } from './providers/AmazfitProvider';
import { CorosProvider } from './providers/CorosProvider';
import { GarminProvider } from './providers/GarminProvider';
import { HuaweiProvider } from './providers/HuaweiProvider';
import { SamsungProvider } from './providers/SamsungProvider';
import type { WearableManager } from './WearableManager';
import type {
  CompatibilityBadgeStatus,
  DetailedWearableCapabilities,
  HuaweiHealthKitRequirements,
  SetupInstructionSet,
  WearableBrand,
  WearableStatusDimensions,
} from './WearableTypes';

export interface BrandSetupWizardState {
  brand: WearableBrand;
  displayName: string;
  companionAppName: string;
  instructions: SetupInstructionSet;
  dimensions: WearableStatusDimensions;
  capabilities: DetailedWearableCapabilities;
  historyBadge: CompatibilityBadgeStatus;
  liveHeartRateBadge: CompatibilityBadgeStatus;
  physicalTestingBadge: CompatibilityBadgeStatus;
  detectedBrandSources: HealthSourceClassification[];
  detectedExternalBridgeSources: HealthSourceClassification[];
  androidSdkInt: number | null;
  meetsMinAndroidVersion: boolean;
  huaweiHealthKitRequirements?: HuaweiHealthKitRequirements;
  wearOsExtensionRegistered?: boolean;
  corosAutoUnpairAllowed?: boolean;
}

/**
 * Reusable multi-brand setup wizard evaluator layered cleanly over WearableManager.
 * Reuses the shared HealthConnectService and BluetoothService without duplicating
 * any BLE or Health Connect engine per brand.
 */
export class BrandSetupWizard {
  private readonly manager: WearableManager;

  constructor(manager: WearableManager) {
    this.manager = manager;
  }

  async inspectBrand(brand: WearableBrand, lang: 'id' | 'en' = 'id'): Promise<BrandSetupWizardState> {
    const provider = this.manager.getProvider(brand);
    if (!provider) {
      throw new Error(`No registered wearable provider for brand "${brand}".`);
    }

    const instructions = provider.getSetupInstructions(lang);
    const { detailed } = await provider.getCapabilities();
    const connStatus = provider.getConnectionStatus();
    const hcAvail = this.manager.healthConnect.checkAvailability();
    const allSources = await this.manager.healthConnect.detectAndClassifySources();

    const detectedBrandSources = allSources.filter((s) => s.brand === brand);
    const detectedExternalBridgeSources = allSources.filter(
      (s) => s.category === 'third_party_sync_provider'
    );

    const minAndroid = instructions.minAndroidVersionForHistory;
    const minSdk = minAndroid === 14 ? 34 : null;
    const meetsMinAndroidVersion =
      minSdk === null
        ? true
        : hcAvail.androidSdkInt !== null
          ? hcAvail.androidSdkInt >= minSdk
          : false;

    let historyBadge: CompatibilityBadgeStatus = 'IMPLEMENTED';
    let liveHeartRateBadge: CompatibilityBadgeStatus = 'MODEL DEPENDENT';
    let huaweiHealthKitRequirements: HuaweiHealthKitRequirements | undefined;
    let wearOsExtensionRegistered: boolean | undefined;
    let corosAutoUnpairAllowed: boolean | undefined;

    if (provider instanceof GarminProvider) {
      historyBadge =
        hcAvail.androidSdkInt !== null && hcAvail.androidSdkInt < 34
          ? 'UNSUPPORTED'
          : 'IMPLEMENTED';
      liveHeartRateBadge = 'MODEL DEPENDENT';
    } else if (provider instanceof HuaweiProvider) {
      huaweiHealthKitRequirements = provider.getHealthKitRequirements();
      historyBadge =
        detectedBrandSources.length > 0
          ? 'IMPLEMENTED'
          : huaweiHealthKitRequirements.approvalStatus === 'REQUIRES_VENDOR_APPROVAL'
            ? 'REQUIRES VENDOR APPROVAL'
            : 'IMPLEMENTED';
      liveHeartRateBadge = 'MODEL DEPENDENT';
    } else if (provider instanceof SamsungProvider) {
      wearOsExtensionRegistered = provider.getWearOSCompanion() !== null;
      historyBadge = 'IMPLEMENTED';
      liveHeartRateBadge = wearOsExtensionRegistered ? 'IMPLEMENTED' : 'MODEL DEPENDENT';
    } else if (provider instanceof AmazfitProvider) {
      historyBadge = 'MODEL DEPENDENT';
      liveHeartRateBadge = 'MODEL DEPENDENT';
    } else if (provider instanceof CorosProvider) {
      corosAutoUnpairAllowed = provider.autoUnpairAllowed;
      historyBadge = 'IMPLEMENTED';
      liveHeartRateBadge = 'MODEL DEPENDENT';
    } else {
      historyBadge = 'UNSUPPORTED';
      liveHeartRateBadge = 'IMPLEMENTED';
    }

    return {
      brand,
      displayName: provider.displayName,
      companionAppName: instructions.companionAppName ?? provider.displayName,
      instructions,
      dimensions: connStatus.dimensions,
      capabilities: detailed,
      historyBadge,
      liveHeartRateBadge,
      // Never claim VERIFIED ON DEVICE until validated on real physical hardware
      physicalTestingBadge: 'REQUIRES DEVICE TEST',
      detectedBrandSources,
      detectedExternalBridgeSources,
      androidSdkInt: hcAvail.androidSdkInt,
      meetsMinAndroidVersion,
      huaweiHealthKitRequirements,
      wearOsExtensionRegistered,
      corosAutoUnpairAllowed,
    };
  }

  async inspectAllTargetBrands(lang: 'id' | 'en' = 'id'): Promise<BrandSetupWizardState[]> {
    const brands: WearableBrand[] = ['garmin', 'huawei', 'samsung', 'amazfit', 'coros', 'generic'];
    const states: BrandSetupWizardState[] = [];
    for (const brand of brands) {
      if (this.manager.getProvider(brand)) {
        states.push(await this.inspectBrand(brand, lang));
      }
    }
    return states;
  }
}
