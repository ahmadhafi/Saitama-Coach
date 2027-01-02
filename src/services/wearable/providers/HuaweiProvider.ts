import type { HealthSourceClassification } from '../HealthConnectSourceRegistry';
import { BRAND_SOURCE_PACKAGES, WearableCapabilitiesHelper } from '../WearableCapabilities';
import type {
  CapabilityDetail,
  CapabilityKey,
  ConnectionMethod,
  DetailedWearableCapabilities,
  HuaweiHealthKitRequirements,
  PermissionCheckResult,
  SetupInstructionSet,
  VendorAccountAuthorizationState,
  WearableBrand,
  WearableCapabilities,
} from '../WearableTypes';
import { BaseWearableProvider, type ProviderDependencies } from './BaseWearableProvider';

export const HUAWEI_OFFICIAL_DOCS = [
  'https://consumer.huawei.com/en/support/content/en-us15827504/',
  'https://developer.huawei.com/consumer/en/doc/hmscore-guides/apply-kitservice-0000001050071707',
] as const;

export interface HuaweiHealthKitConfig {
  officialApprovalConfigured: boolean;
  accountAuthorized: boolean;
  appGalleryConnectConfigured?: boolean;
  signingFingerprintRegistered?: boolean;
  approvedOAuthScopes?: readonly string[];
}

export const DEFAULT_HUAWEI_HEALTH_KIT_OAUTH_SCOPES = [
  'https://www.huawei.com/healthkit/step.read',
  'https://www.huawei.com/healthkit/heartrate.read',
  'https://www.huawei.com/healthkit/sleep.read',
  'https://www.huawei.com/healthkit/calories.read',
  'https://www.huawei.com/healthkit/distance.read',
  'https://www.huawei.com/healthkit/bodyweight.read',
] as const;

/**
 * PROVIDER 02 — HUAWEI
 * - Companion app: Huawei Health (com.huawei.health)
 * - Primary Live HR: HR Data Broadcasts via BLE (0x180D) on compatible models
 * - History:
 *   * Huawei Health Kit ONLY when official Huawei Developer approval + AppGallery Connect +
 *     SHA-256 signing certificate fingerprint + OAuth scopes are configured (never fake credentials,
 *     never client secrets inside APK, never breaks Android build when unconfigured -> REQUIRES_VENDOR_APPROVAL).
 *   * Health Connect ONLY when Google Health Connect is actually present AND a verified compatible source is detected
 *     (never assumes every Huawei phone has Google Health Connect!).
 */
export class HuaweiProvider extends BaseWearableProvider {
  public readonly brand: WearableBrand = 'huawei';
  public readonly displayName = 'Huawei';
  public readonly companionAppName = 'Huawei Health';
  public readonly supportedMethods: readonly ConnectionMethod[] = ['bluetooth_le', 'vendor_sdk', 'health_connect'];

  private readonly healthKitConfig: HuaweiHealthKitConfig;

  constructor(deps: ProviderDependencies, healthKitConfig?: Partial<HuaweiHealthKitConfig>) {
    super(deps);
    this.healthKitConfig = {
      officialApprovalConfigured: healthKitConfig?.officialApprovalConfigured ?? false,
      accountAuthorized: healthKitConfig?.accountAuthorized ?? false,
      appGalleryConnectConfigured: healthKitConfig?.appGalleryConnectConfigured ?? false,
      signingFingerprintRegistered: healthKitConfig?.signingFingerprintRegistered ?? false,
      approvedOAuthScopes: healthKitConfig?.approvedOAuthScopes ?? [],
    };
    this.lastDimensions.vendorAccountAuthorization = this.getVendorAccountAuthorizationState().state;
  }

  public getHealthKitRequirements(): HuaweiHealthKitRequirements {
    const fullyApproved = Boolean(
      this.healthKitConfig.officialApprovalConfigured &&
        this.healthKitConfig.appGalleryConnectConfigured &&
        this.healthKitConfig.signingFingerprintRegistered
    );
    return {
      approvalStatus: fullyApproved ? 'APPROVED' : 'REQUIRES_VENDOR_APPROVAL',
      requiresHuaweiDeveloperAccount: true,
      requiresHealthServiceKitApproval: true,
      requiresAppGalleryConnect: true,
      requiresSigningCertificateSha256Fingerprint: true,
      clientSecretAllowedInApk: false,
      requiredOAuthScopes: DEFAULT_HUAWEI_HEALTH_KIT_OAUTH_SCOPES,
      officialDocsUrl: HUAWEI_OFFICIAL_DOCS[1],
    };
  }

  public hasGoogleHealthConnectOnDevice(): boolean {
    const report = this.deps.healthConnect.checkAvailability();
    return report.available;
  }

  public async detectCompatibleHealthConnectSources(): Promise<{
    huaweiDirectDetected: boolean;
    thirdPartyBridgeSources: HealthSourceClassification[];
  }> {
    const allSources = await this.deps.healthConnect.detectAndClassifySources();
    const huaweiDirectDetected = allSources.some((s) => s.brand === 'huawei');
    const thirdPartyBridgeSources = allSources.filter((s) => s.category === 'third_party_sync_provider');
    return { huaweiDirectDetected, thirdPartyBridgeSources };
  }

  protected override getExpectedHealthConnectPackages(): readonly string[] {
    return BRAND_SOURCE_PACKAGES.huawei;
  }

  protected override getVendorAccountAuthorizationState(): {
    state: VendorAccountAuthorizationState;
    reason?: string;
  } {
    const req = this.getHealthKitRequirements();
    if (req.approvalStatus === 'REQUIRES_VENDOR_APPROVAL') {
      return {
        state: 'requires_setup',
        reason:
          'REQUIRES_VENDOR_APPROVAL: Huawei Health Kit requires an approved Huawei Developer account, Health Service Kit review, AppGallery Connect setup, SHA-256 signing fingerprint, and approved OAuth scopes.',
      };
    }
    return this.healthKitConfig?.accountAuthorized
      ? { state: 'authorized' }
      : {
          state: 'not_configured',
          reason: 'Huawei account has not authorized Huawei Health Kit OAuth scopes yet.',
        };
  }

  protected override resolveLiveHeartRateCapability(perm: PermissionCheckResult): CapabilityDetail {
    const base = super.resolveLiveHeartRateCapability(perm);
    if (base.status === 'supported') {
      return {
        ...base,
        reason:
          'Supported via BLE Heart Rate Service (0x180D) on Huawei Watch/GT/Band models with HR Data Broadcasts.',
      };
    }
    return base;
  }

  public override async getCapabilities(): Promise<{
    summary: WearableCapabilities;
    detailed: DetailedWearableCapabilities;
  }> {
    const perm: PermissionCheckResult = await this.checkPermissions();
    const base = WearableCapabilitiesHelper.createUnknownDetailed();
    const hc = await this.resolveHealthCapabilities(perm);
    const liveHr = this.resolveLiveHeartRateCapability(perm);
    const hkReq = this.getHealthKitRequirements();
    const hasGoogleHc = this.hasGoogleHealthConnectOnDevice();

    const overrides = { ...hc.details };
    if (hc.sourceAvailability !== 'available' && hkReq.approvalStatus === 'REQUIRES_VENDOR_APPROVAL') {
      const historyKeys: CapabilityKey[] = [
        'steps',
        'heartRateHistory',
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
      for (const key of historyKeys) {
        const current = overrides[key];
        if (!hasGoogleHc) {
          overrides[key] = {
            status: 'unavailable',
            via: 'vendor_sdk',
            reason:
              'Google Health Connect is not available on this device and Huawei Health Kit is REQUIRES_VENDOR_APPROVAL.',
          };
        } else if (current && current.status !== 'missing_permission') {
          overrides[key] = {
            status: 'requires_setup',
            via: 'vendor_sdk',
            reason:
              'REQUIRES_VENDOR_APPROVAL: No verified Huawei Health Connect source detected and official Huawei Health Kit credentials/approval are not configured.',
          };
        }
      }
    }

    const detailed = WearableCapabilitiesHelper.mergeDetail(base, {
      ...overrides,
      liveHeartRate: liveHr,
    });

    this.lastDimensions = {
      healthConnectAuthorization: perm.healthConnect.state,
      healthDataSourceAvailability: hc.sourceAvailability,
      bluetoothDeviceConnection: this.deps.bluetooth.getConnectionStatus(),
      liveHeartRateStreaming: this.deps.bluetooth.getStreamingState(),
      vendorAccountAuthorization: perm.vendorAccount.state,
    };

    return {
      summary: WearableCapabilitiesHelper.summarize(detailed),
      detailed,
    };
  }

  public override getSetupInstructions(lang: 'id' | 'en' = 'id'): SetupInstructionSet {
    const hkReq = this.getHealthKitRequirements();

    if (lang === 'en') {
      const liveHeartRateSteps = [
        { order: 1, title: 'Open Settings on your Huawei watch', detail: 'On your Huawei smartwatch/band, open the watch Settings menu.' },
        { order: 2, title: 'Find HR Data Broadcasts', detail: 'Locate HR Data Broadcasts (if this menu is missing, your watch model may not support BLE HR broadcast).' },
        { order: 3, title: 'Enable broadcast mode', detail: 'Turn on HR Data Broadcasts so the watch advertises standard BLE Heart Rate Service (0x180D).' },
        { order: 4, title: 'Open Coach Saitama', detail: 'Launch Coach Saitama on your Android phone with Bluetooth enabled.' },
        { order: 5, title: 'Select Connect Live Heart Rate', detail: 'Open Connected Devices / Live Workout and tap Connect Live Heart Rate.' },
        { order: 6, title: 'Select your Huawei device', detail: 'Pick your Huawei wearable from the BLE scan list and wait for the first real BPM packet.' },
      ];
      const syncSteps = [
        { order: 1, title: 'Verify Huawei Health Kit approval status', detail: 'Official Huawei Health Kit history sync requires Huawei Developer approval, AppGallery Connect setup, SHA-256 signing fingerprint, and OAuth scopes (currently REQUIRES_VENDOR_APPROVAL unless configured).' },
        { order: 2, title: 'Check Google Health Connect on device', detail: 'Do not assume all Huawei phones include Google Health Connect; if available and a verified compatible source writes records, grant Coach Saitama read permissions.' },
        { order: 3, title: 'Tap Sync Now', detail: 'Pull any verified Health Connect records if detected on your device.' },
      ];
      return {
        brand: 'huawei',
        displayName: this.displayName,
        companionAppName: this.companionAppName,
        companionAppPackage: BRAND_SOURCE_PACKAGES.huawei[0],
        historyPath: 'Huawei Health Kit (REQUIRES_VENDOR_APPROVAL) or verified compatible Health Connect source',
        liveHeartRatePath: 'Huawei Watch HR Data Broadcasts → Bluetooth LE (0x180D, model-dependent)',
        caveats: [
          'If the HR Data Broadcasts menu is not present on your Huawei watch, that model may not support BLE broadcast.',
          'Official Huawei Health Kit requires a Huawei Developer account, Health Service Kit approval, AppGallery Connect configuration, SHA-256 signing fingerprint, and OAuth scopes (never store client secrets in the APK).',
          'Not all Huawei phones include Google Play Services / Google Health Connect.',
          'Coach Saitama never uses unofficial Huawei APIs or fake credentials.',
        ],
        steps: liveHeartRateSteps,
        syncSteps,
        liveHeartRateSteps,
        officialDocs: HUAWEI_OFFICIAL_DOCS,
        vendorApprovalStatus: hkReq.approvalStatus,
      };
    }

    const liveHeartRateSteps = [
      { order: 1, title: 'Buka Settings pada jam Huawei', detail: 'Masuk ke menu Pengaturan (Settings) langsung pada jam Huawei Anda.' },
      { order: 2, title: 'Cari HR Data Broadcasts', detail: 'Cari menu HR Data Broadcasts (jika menu ini tidak tersedia, model jam tersebut mungkin tidak mendukung broadcast BLE).' },
      { order: 3, title: 'Aktifkan fitur broadcast', detail: 'Nyalakan HR Data Broadcasts agar jam menyiarkan profil BLE Heart Rate Service standar (0x180D).' },
      { order: 4, title: 'Buka Coach Saitama', detail: 'Pastikan Bluetooth HP aktif lalu buka aplikasi Coach Saitama.' },
      { order: 5, title: 'Pilih Connect Live Heart Rate', detail: 'Buka menu Perangkat Terhubung / Live Workout lalu pilih Connect Live Heart Rate.' },
      { order: 6, title: 'Pilih perangkat Huawei', detail: 'Pilih perangkat Huawei dari daftar scan BLE dan tunggu measurement BPM pertama.' },
    ];
    const syncSteps = [
      { order: 1, title: 'Status Huawei Health Kit (REQUIRES_VENDOR_APPROVAL)', detail: 'Integrasi riwayat resmi Huawei Health Kit memerlukan akun Huawei Developer, persetujuan Health Service Kit, konfigurasi AppGallery Connect, SHA-256 signing fingerprint, dan OAuth scopes (tanpa client secret di APK).' },
      { order: 2, title: 'Cek ketersediaan Google Health Connect', detail: 'Tidak semua HP Huawei memiliki Google Health Connect. Jika tersedia dan sumber data kompatibel terdeteksi di Health Connect, izinkan Coach Saitama membaca data tersebut.' },
      { order: 3, title: 'Tekan Sync Now', detail: 'Tarik data terverifikasi yang tersedia di Health Connect.' },
    ];

    return {
      brand: 'huawei',
      displayName: this.displayName,
      companionAppName: this.companionAppName,
      companionAppPackage: BRAND_SOURCE_PACKAGES.huawei[0],
      historyPath: 'Huawei Health Kit (REQUIRES_VENDOR_APPROVAL) atau sumber Health Connect kompatibel terverifikasi',
      liveHeartRatePath: 'HR Data Broadcasts melalui BLE (0x180D, bergantung model)',
      caveats: [
        'Jika menu HR Data Broadcasts tidak tersedia di jam Huawei Anda, model tersebut mungkin tidak mendukung broadcast BLE.',
        'Integrasi resmi Huawei Health Kit memerlukan persetujuan vendor (Huawei Developer, AppGallery Connect, SHA-256 fingerprint, OAuth scopes) — tanpa kredensial palsu dan tanpa menyimpan client secret di dalam APK.',
        'Jangan menganggap seluruh HP Huawei memiliki Google Health Connect.',
        'Coach Saitama tidak menggunakan API Huawei tidak resmi.',
      ],
      steps: liveHeartRateSteps,
      syncSteps,
      liveHeartRateSteps,
      officialDocs: HUAWEI_OFFICIAL_DOCS,
      vendorApprovalStatus: hkReq.approvalStatus,
    };
  }
}
