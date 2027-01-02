import { BRAND_SOURCE_PACKAGES } from '../WearableCapabilities';
import type {
  CapabilityDetail,
  CapabilityKey,
  ConnectionMethod,
  ConnectionStatus,
  ConnectOptions,
  PermissionCheckResult,
  SetupInstructionSet,
  WearableBrand,
  WearableDevice,
  WearableErrorCode,
  WearableStatusDimensions,
} from '../WearableTypes';
import { BaseWearableProvider } from './BaseWearableProvider';

export const GARMIN_OFFICIAL_DOCS = [
  'https://support.garmin.com/en-US/?faq=JToBEy0jfe6pIygark2Ui5',
  'https://support.garmin.com/en-US/?faq=Zj1947s6pqAHzBCAhLhrC9',
] as const;

/**
 * PROVIDER 01 — GARMIN
 * - Companion app: Garmin Connect (com.garmin.android.apps.connectmobile)
 * - History: Garmin Connect -> Android Health Connect (Android 14+ required) -> Coach Saitama
 * - Live HR: Garmin Broadcast Heart Rate -> Bluetooth LE (0x180D, model-dependent)
 * - Honest limitations:
 *   * Does NOT assume all Garmin models support BLE Heart Rate Broadcast.
 *   * Does NOT assume Body Battery, Stress, Training Readiness, or HRV are exposed via Health Connect.
 *   * NEVER uses unofficial Garmin scraping APIs.
 */
export class GarminProvider extends BaseWearableProvider {
  public readonly brand: WearableBrand = 'garmin';
  public readonly displayName = 'Garmin';
  public readonly companionAppName = 'Garmin Connect';
  public readonly supportedMethods: readonly ConnectionMethod[] = ['health_connect', 'bluetooth_le'];

  protected override getExpectedHealthConnectPackages(): readonly string[] {
    return BRAND_SOURCE_PACKAGES.garmin;
  }

  public isAndroid14OrNewerForOfficialHistory(): boolean {
    const nativeCaps = this.deps.permissions.getNativeCapabilities();
    if (!nativeCaps || typeof nativeCaps.sdkInt !== 'number') {
      return false;
    }
    return nativeCaps.sdkInt >= 34;
  }

  protected override async resolveHealthCapabilities(
    perm: PermissionCheckResult
  ): Promise<{
    details: Partial<Record<CapabilityKey, CapabilityDetail>>;
    sourceAvailability: WearableStatusDimensions['healthDataSourceAvailability'];
  }> {
    const nativeCaps = this.deps.permissions.getNativeCapabilities();
    const res = await super.resolveHealthCapabilities(perm);

    // Enforce official Garmin Connect -> Health Connect Android 14+ requirement
    if (nativeCaps && typeof nativeCaps.sdkInt === 'number' && nativeCaps.sdkInt < 34) {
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
        'oxygenSaturation',
      ];
      for (const key of historyKeys) {
        res.details[key] = {
          status: 'unsupported',
          via: 'health_connect',
          reason: `Official Garmin Connect to Android Health Connect sync requires Android 14 (API 34) or newer; detected API ${nativeCaps.sdkInt}.`,
        };
      }
      res.sourceAvailability = 'unavailable';
    }

    // Never assume Garmin Body Battery, Stress, Training Readiness, or HRV are exposed via Health Connect
    res.details.hrv = {
      status: 'unsupported',
      via: 'health_connect',
      reason:
        'Garmin Body Battery, Stress, Training Readiness, and HRV are not assumed available through official Garmin Connect → Health Connect sharing.',
    };

    return res;
  }

  protected override resolveLiveHeartRateCapability(perm: PermissionCheckResult): CapabilityDetail {
    const base = super.resolveLiveHeartRateCapability(perm);
    if (base.status === 'supported') {
      return {
        ...base,
        reason:
          'Supported via BLE Heart Rate Service (0x180D) on Garmin models that support Bluetooth Heart Rate Broadcast (model-dependent).',
      };
    }
    return base;
  }

  public override async connect(options?: ConnectOptions): Promise<{
    ok: boolean;
    status: ConnectionStatus;
    device?: WearableDevice;
    dimensions: WearableStatusDimensions;
    reason?: string;
    errorCode?: WearableErrorCode;
  }> {
    const method = options?.preferredMethod ?? this.supportedMethods[0];
    const nativeCaps = this.deps.permissions.getNativeCapabilities();
    if (method === 'health_connect' && nativeCaps && typeof nativeCaps.sdkInt === 'number' && nativeCaps.sdkInt < 34) {
      this.transitionSafe('unsupported', 'Garmin Connect → Health Connect requires Android 14+');
      return {
        ok: false,
        status: 'unsupported',
        dimensions: {
          ...this.lastDimensions,
          healthConnectAuthorization: 'unsupported',
          healthDataSourceAvailability: 'unavailable',
        },
        reason: 'Integrasi resmi Garmin Connect ke Health Connect membutuhkan Android 14 (API 34) atau lebih baru.',
        errorCode: 'HEALTH_CONNECT_UNAVAILABLE',
      };
    }
    return super.connect(options);
  }

  public override getSetupInstructions(lang: 'id' | 'en' = 'id'): SetupInstructionSet {
    if (lang === 'en') {
      const syncSteps = [
        { order: 1, title: 'Install Garmin Connect', detail: 'Install and update Garmin Connect from Google Play on Android 14 or newer.' },
        { order: 2, title: 'Pair your watch with Garmin Connect', detail: 'Connect your Garmin watch inside the Garmin Connect app.' },
        { order: 3, title: 'Sync your watch', detail: 'Trigger a manual sync in Garmin Connect so recent activity, sleep, and heart rate data are recorded.' },
        { order: 4, title: 'Enable sharing to Health Connect', detail: 'In Garmin Connect → Settings → Connected Apps → Health Connect, allow data sharing.' },
        { order: 5, title: 'Grant read permissions to Coach Saitama', detail: 'Authorize Coach Saitama to read Steps, Heart Rate, Sleep, Calories, Distance, Weight, and Body Fat in Health Connect.' },
        { order: 6, title: 'Tap Sync Now', detail: 'Return to Coach Saitama and tap Sync Now to pull verified Garmin Connect records.' },
      ];
      const liveHeartRateSteps = [
        { order: 1, title: 'Enable Broadcast Heart Rate on watch', detail: 'On compatible Garmin watches, turn on Broadcast Heart Rate (or Broadcast During Activity).' },
        { order: 2, title: 'Select Connect Live Heart Rate', detail: 'Open Live Workout / Connected Devices in Coach Saitama and tap Connect Live Heart Rate.' },
        { order: 3, title: 'Select your Garmin device', detail: 'Pick your broadcasting Garmin watch from the BLE Heart Rate scan list.' },
        { order: 4, title: 'Wait for the first measurement', detail: 'LIVE appears only after the first real BPM packet is received.' },
      ];
      return {
        brand: 'garmin',
        displayName: this.displayName,
        companionAppName: this.companionAppName,
        companionAppPackage: BRAND_SOURCE_PACKAGES.garmin[0],
        minAndroidVersionForHistory: 14,
        historyPath: 'Garmin Connect → Android Health Connect (Android 14+) → Coach Saitama',
        liveHeartRatePath: 'Garmin Broadcast Heart Rate → Bluetooth LE (0x180D, model-dependent)',
        caveats: [
          'Official Garmin Connect → Health Connect integration requires Android 14 (API 34) or newer.',
          'Not all Garmin watch models support Bluetooth Heart Rate Broadcast (older models may broadcast ANT+ only).',
          'Do not assume Garmin Body Battery, Stress, Training Readiness, or HRV are available via Health Connect.',
          'Coach Saitama uses official Health Connect & BLE standards only — never unofficial Garmin scraping APIs.',
        ],
        steps: syncSteps,
        syncSteps,
        liveHeartRateSteps,
        officialDocs: GARMIN_OFFICIAL_DOCS,
        vendorApprovalStatus: 'NOT_REQUIRED',
      };
    }

    const syncSteps = [
      { order: 1, title: 'Instal Garmin Connect', detail: 'Pastikan aplikasi Garmin Connect terbaru terpasang pada HP Android 14 atau lebih baru.' },
      { order: 2, title: 'Hubungkan jam dengan Garmin Connect', detail: 'Pasangkan jam Garmin Anda di dalam aplikasi Garmin Connect.' },
      { order: 3, title: 'Sinkronkan jam', detail: 'Lakukan sinkronisasi jam di Garmin Connect agar aktivitas, tidur, dan detak jantung terbaru tercatat.' },
      { order: 4, title: 'Aktifkan sharing ke Health Connect', detail: 'Di Garmin Connect → Pengaturan → Aplikasi Terhubung → Health Connect, aktifkan berbagi data.' },
      { order: 5, title: 'Berikan izin baca kepada Coach Saitama', detail: 'Izinkan Coach Saitama membaca Langkah, Detak Jantung, Tidur, Kalori, Jarak, Berat Badan, dan Lemak Tubuh di Health Connect.' },
      { order: 6, title: 'Tekan Sync Now', detail: 'Kembali ke Coach Saitama lalu tekan Sync Now untuk menarik data terverifikasi dari Garmin Connect.' },
    ];
    const liveHeartRateSteps = [
      { order: 1, title: 'Aktifkan Broadcast Heart Rate pada jam', detail: 'Pada model Garmin yang mendukung, aktifkan fitur Broadcast Heart Rate di pengaturan sensor jam.' },
      { order: 2, title: 'Pilih Connect Live Heart Rate', detail: 'Buka menu Perangkat Terhubung / Live Workout di Coach Saitama lalu pilih Connect Live Heart Rate.' },
      { order: 3, title: 'Pilih perangkat Garmin', detail: 'Pilih jam Garmin Anda dari daftar pemindaian BLE Heart Rate.' },
      { order: 4, title: 'Tunggu measurement pertama', detail: 'Indikator LIVE akan aktif setelah paket BPM nyata pertama diterima.' },
    ];

    return {
      brand: 'garmin',
      displayName: this.displayName,
      companionAppName: this.companionAppName,
      companionAppPackage: BRAND_SOURCE_PACKAGES.garmin[0],
      minAndroidVersionForHistory: 14,
      historyPath: 'Garmin Connect → Android Health Connect (Android 14+) → Coach Saitama',
      liveHeartRatePath: 'Garmin Broadcast Heart Rate → Bluetooth LE (0x180D, bergantung model)',
      caveats: [
        'Integrasi resmi Garmin Connect ke Android Health Connect membutuhkan Android 14 (API 34) atau lebih baru.',
        'Tidak semua model jam Garmin mendukung Bluetooth Heart Rate Broadcast (sebagian model lama hanya ANT+).',
        'Jangan menganggap Garmin Body Battery, Stress, Training Readiness, atau HRV tersedia melalui Health Connect.',
        'Coach Saitama hanya memakai standar resmi Health Connect & BLE — tidak memakai unofficial Garmin scraping API.',
      ],
      steps: syncSteps,
      syncSteps,
      liveHeartRateSteps,
      officialDocs: GARMIN_OFFICIAL_DOCS,
      vendorApprovalStatus: 'NOT_REQUIRED',
    };
  }
}
