import { BluetoothService, type BleTransport } from './BluetoothService';
import { HealthConnectService, type HealthConnectTransport } from './HealthConnectService';
import { HealthConnectSourceRegistry } from './HealthConnectSourceRegistry';
import {
  HealthConnectSyncController,
  type HealthSyncControllerOptions,
} from './HealthConnectSyncController';
import { AmazfitProvider } from './providers/AmazfitProvider';
import type { ProviderDependencies } from './providers/BaseWearableProvider';
import { CorosProvider } from './providers/CorosProvider';
import { GarminProvider } from './providers/GarminProvider';
import { GenericBleProvider } from './providers/GenericBleProvider';
import { HuaweiProvider, type HuaweiHealthKitConfig } from './providers/HuaweiProvider';
import { SamsungProvider } from './providers/SamsungProvider';
import { WearableCapabilitiesHelper, type BrandDetectionResult } from './WearableCapabilities';
import { WearableError } from './WearableErrorHandler';
import { getWindowAndroidBridge, WearablePermissions } from './WearablePermissions';
import { WearableSyncManager, type MultiProviderSyncSummary } from './WearableSyncManager';
import type {
  BleDeviceDescriptor,
  ConnectionStatus,
  HealthDataQuery,
  NativeAndroidBridge,
  WearableBrand,
  WearableDevice,
  WearableProvider,
  WearableStatusDimensions,
  WearOSCompanionExtensionPoint,
} from './WearableTypes';

import {
  buildSanitizedPublicDebugReport,
  getWearableFeatureConfig,
  WearableUserPrivacyStore,
  type SanitizedPublicDebugReport,
} from './WearableFeatureConfig';

export interface WearableManagerOptions {
  bridgeProvider?: () => NativeAndroidBridge | null;
  healthConnectTransport?: HealthConnectTransport;
  bleTransport?: BleTransport;
  bleConfig?: Partial<import('./WearableTypes').BleConnectionConfig>;
  huaweiHealthKitConfig?: Partial<HuaweiHealthKitConfig>;
  samsungWearOsCompanion?: WearOSCompanionExtensionPoint;
  healthSyncOptions?: HealthSyncControllerOptions;
  privacyStore?: WearableUserPrivacyStore;
  registerDefaultProviders?: boolean;
}

export interface ProviderStatusEntry {
  brand: WearableBrand;
  displayName: string;
  status: ConnectionStatus;
  dimensions: WearableStatusDimensions;
  activeDevice?: WearableDevice;
  lastSyncAt: string | null;
}

/**
 * Central facade and provider registry for Coach Saitama's Multi-Brand Wearable Architecture.
 *
 * Enforces:
 * - Independent per-provider status dimensions (NO single global `isConnected` boolean)
 * - Strict verified metadata brand detection (never blindly trusts unverified BLE device names)
 * - Per-user sync isolation, explicit Health Connect account-link consent, and clean logout reset
 * - 5 separated disconnect & privacy actions + wearable master feature flag control
 */
export class WearableManager {
  public readonly permissions: WearablePermissions;
  public readonly sourceRegistry: HealthConnectSourceRegistry;
  public readonly privacyStore: WearableUserPrivacyStore;
  public readonly healthConnect: HealthConnectService;
  public readonly healthSync: HealthConnectSyncController;
  public readonly bluetooth: BluetoothService;
  public readonly syncManager: WearableSyncManager;

  private readonly providers = new Map<WearableBrand, WearableProvider>();

  constructor(options: WearableManagerOptions = {}) {
    const bridgeProvider = options.bridgeProvider ?? getWindowAndroidBridge;
    this.permissions = new WearablePermissions(bridgeProvider);
    this.sourceRegistry = new HealthConnectSourceRegistry();
    this.privacyStore = options.privacyStore ?? new WearableUserPrivacyStore();
    this.healthConnect = new HealthConnectService(
      this.permissions,
      options.healthConnectTransport,
      this.sourceRegistry
    );
    this.healthSync = new HealthConnectSyncController(this.healthConnect, {
      privacyStore: this.privacyStore,
      ...options.healthSyncOptions,
    });
    this.bluetooth = new BluetoothService(
      this.permissions,
      options.bleTransport,
      bridgeProvider,
      options.bleConfig
    );
    this.syncManager = new WearableSyncManager();

    if (options.registerDefaultProviders !== false) {
      const deps: ProviderDependencies = {
        permissions: this.permissions,
        healthConnect: this.healthConnect,
        bluetooth: this.bluetooth,
      };
      this.registerProvider(new GarminProvider(deps));
      this.registerProvider(new HuaweiProvider(deps, options.huaweiHealthKitConfig));
      this.registerProvider(new SamsungProvider(deps, options.samsungWearOsCompanion));
      this.registerProvider(new AmazfitProvider(deps));
      this.registerProvider(new CorosProvider(deps));
      this.registerProvider(new GenericBleProvider(deps));
    }
  }

  isFeatureEnabled(): boolean {
    return getWearableFeatureConfig().wearableIntegrationEnabled;
  }

  get liveHeartRate() {
    return this.bluetooth.liveStore;
  }

  registerProvider(provider: WearableProvider, options?: { replace?: boolean }): void {
    if (this.providers.has(provider.brand) && !options?.replace) {
      throw new WearableError(
        'UNKNOWN_ERROR',
        `Wearable provider for brand "${provider.brand}" is already registered. Pass { replace: true } to override.`
      );
    }
    this.providers.set(provider.brand, provider);
  }

  unregisterProvider(brand: WearableBrand): boolean {
    return this.providers.delete(brand);
  }

  getProvider<T extends WearableProvider = WearableProvider>(brand: WearableBrand): T | undefined {
    return this.providers.get(brand) as T | undefined;
  }

  getAllProviders(): WearableProvider[] {
    return Array.from(this.providers.values());
  }

  getRegisteredBrands(): WearableBrand[] {
    return Array.from(this.providers.keys());
  }

  detectBrandFromPackageOrigin(sourcePackage: unknown): BrandDetectionResult {
    return WearableCapabilitiesHelper.detectBrandFromPackageOrigin(sourcePackage);
  }

  detectBrandFromBleDescriptor(descriptor: BleDeviceDescriptor | null | undefined): BrandDetectionResult {
    return WearableCapabilitiesHelper.detectBrandFromBleDescriptor(descriptor);
  }

  getStatusByBrand(): Record<string, ProviderStatusEntry> {
    const map: Record<string, ProviderStatusEntry> = {};
    for (const provider of this.providers.values()) {
      const st = provider.getConnectionStatus();
      map[provider.brand] = {
        brand: provider.brand,
        displayName: provider.displayName,
        status: st.status,
        dimensions: st.dimensions,
        activeDevice: st.activeDevice,
        lastSyncAt: provider.getLastSync(),
      };
    }
    return map;
  }

  async syncAll(query: HealthDataQuery, brands?: readonly WearableBrand[]): Promise<MultiProviderSyncSummary> {
    if (!this.isFeatureEnabled()) {
      return {
        userId: query.userId,
        syncedAt: new Date().toISOString(),
        results: [],
        mergedMetrics: [],
        succeededBrands: [],
        failedBrands: [],
      };
    }
    const targetProviders = brands
      ? brands
          .map((b) => this.providers.get(b))
          .filter((p): p is WearableProvider => Boolean(p))
      : this.getAllProviders();

    return this.syncManager.syncAll(targetProviders, query);
  }

  // =========================================================================
  // PHASE 09 STEP 5 — 5 STRICTLY SEPARATED DISCONNECT & PRIVACY ACTIONS
  // =========================================================================

  /** 1. Disconnect live Bluetooth ONLY (preserves Health Connect permissions & local history). */
  async disconnectLiveBluetooth(): Promise<void> {
    await this.bluetooth.disconnect();
  }

  /** 2. Disable or re-enable automatic Health Connect sync for a specific user. */
  setAutoHealthSyncEnabled(userId: string, enabled: boolean): void {
    this.privacyStore.setAutoHealthSyncEnabled(userId, enabled);
  }

  /** 3. Open native Android Health Connect permission screen so user can revoke OS access. */
  openHealthConnectRevokeSettings(): boolean {
    return this.permissions.openHealthConnectSettings();
  }

  /** 4. Forget remembered BLE device for this user without deleting imported health data. */
  async forgetRememberedDevice(userId: string): Promise<void> {
    await this.bluetooth.disconnect();
    this.bluetooth.forgetRememberedDevice();
    this.privacyStore.clearRememberedDevice(userId);
  }

  /**
   * 5. Delete ONLY locally stored imported health data inside Coach Saitama for `userId`.
   * NEVER deletes records from Android Health Connect or companion apps.
   */
  deleteLocalImportedHealthData(userId: string): void {
    this.healthSync.deleteLocalImportedData(userId);
    this.syncManager.clearUserData(userId);
    this.sourceRegistry.clearUserPreferences(userId);
    this.privacyStore.unlinkHealthConnect(userId);
  }

  /**
   * Public-safe diagnostics summary with zero tokens, zero device MAC/IDs, and zero sensitive health values.
   */
  getSanitizedDebugReport(userId: string): SanitizedPublicDebugReport {
    const avail = this.healthConnect.checkAvailability();
    const diag = this.healthSync.getDiagnostics();
    const privacy = this.privacyStore.getState(userId);
    return buildSanitizedPublicDebugReport({
      wearableFeatureEnabled: this.isFeatureEnabled(),
      healthConnectStatus: avail.status,
      autoSyncEnabled: privacy.autoHealthSyncEnabled,
      accountLinkConfirmed: privacy.healthConnectLinkedConfirmed,
      dataFreshness: diag.dataFreshness,
      lastSuccessfulSyncAt: diag.lastSuccessfulSyncAt,
      lastSanitizedErrorCode: diag.lastSanitizedErrorCode,
      detectedSources: diag.detectedSources,
      bleConnectionStatus: this.bluetooth.getConnectionStatus(),
      hasRememberedDevice: Boolean(this.bluetooth.getRememberedDevice() || privacy.rememberedDeviceId),
    });
  }

  /**
   * Clean logout / account switch isolation:
   * - Stops BLE & suppresses reconnect
   * - Clears active user's in-memory health cache & sync state
   * - Evicts privacyStore memory cache so next account starts isolated
   */
  async resetForUser(previousUserId?: string): Promise<void> {
    await this.bluetooth.resetForLogout();
    for (const provider of this.providers.values()) {
      await provider.disconnect();
    }
    this.healthSync.resetForUser();
    if (previousUserId) {
      this.syncManager.clearUserData(previousUserId);
      this.sourceRegistry.clearUserPreferences(previousUserId);
      this.privacyStore.evictMemoryForUser(previousUserId);
    }
  }

  async dispose(): Promise<void> {
    await this.bluetooth.disconnect();
    this.bluetooth.liveStore.dispose();
    for (const provider of this.providers.values()) {
      await provider.disconnect();
    }
  }
}
