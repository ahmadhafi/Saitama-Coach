import { BRAND_SOURCE_PACKAGES, WearableCapabilitiesHelper } from '../WearableCapabilities';
import type {
  CapabilityDetail,
  ConnectionMethod,
  LiveHeartRateSample,
  LiveHeartRateStartResult,
  PermissionCheckResult,
  SetupInstructionSet,
  WearableBrand,
  WearOSCompanionExtensionPoint,
  WearOSDataLayerBridge,
  WearOSHealthServicesBridge,
} from '../WearableTypes';
import { BaseWearableProvider, type ProviderDependencies } from './BaseWearableProvider';

export const SAMSUNG_OFFICIAL_DOCS = [
  'https://developer.samsung.com/health/health-connect-faq.html',
] as const;

/**
 * PROVIDER 03 — SAMSUNG GALAXY WATCH
 * - Display Name: Samsung Galaxy Watch
 * - Companion App: Samsung Health (com.sec.android.app.shealth)
 * - Primary History: Galaxy Watch -> Samsung Health -> Android Health Connect -> Coach Saitama
 *   (Steps, Exercise history, Sleep sessions, Sleep stages, Heart rate history, Active calories,
 *    Distance, and Body composition Weight / Body Fat when available)
 * - Live Heart Rate:
 *   * NEVER assumes Samsung Health provides real-time BPM over Health Connect.
 *   * Uses BLE ONLY if a standard Heart Rate Service (0x180D) is actually discovered.
 *   * Provides typed interfaces for future Wear OS Health Services & Wearable Data Layer
 *     companion integration without creating a Wear OS Android project in current scope.
 */
export class SamsungProvider extends BaseWearableProvider {
  public readonly brand: WearableBrand = 'samsung';
  public readonly displayName = 'Samsung Galaxy Watch';
  public readonly companionAppName = 'Samsung Health';
  public readonly supportedMethods: readonly ConnectionMethod[] = ['health_connect', 'wear_os', 'bluetooth_le'];

  private wearOsCompanion: WearOSCompanionExtensionPoint | null = null;
  private bleHeartRateServiceDiscovered = false;

  constructor(deps: ProviderDependencies, wearOsCompanion?: WearOSCompanionExtensionPoint) {
    super(deps);
    if (wearOsCompanion) {
      this.wearOsCompanion = wearOsCompanion;
    }
  }

  public registerWearOSCompanion(extension: WearOSCompanionExtensionPoint | null): void {
    this.wearOsCompanion = extension;
  }

  public getWearOSCompanion(): WearOSCompanionExtensionPoint | null {
    return this.wearOsCompanion;
  }

  public getWearOSHealthServicesBridge(): WearOSHealthServicesBridge | null {
    return this.wearOsCompanion?.healthServices ?? null;
  }

  public getWearOSDataLayerBridge(): WearOSDataLayerBridge | null {
    return this.wearOsCompanion?.dataLayer ?? null;
  }

  public markBleHeartRateServiceDiscovered(discovered: boolean): void {
    this.bleHeartRateServiceDiscovered = discovered;
  }

  protected override getExpectedHealthConnectPackages(): readonly string[] {
    return BRAND_SOURCE_PACKAGES.samsung;
  }

  protected override resolveLiveHeartRateCapability(perm: PermissionCheckResult): CapabilityDetail {
    if (this.wearOsCompanion) {
      return {
        status: 'supported',
        via: 'wear_os',
        reason: `Wear OS companion extension "${this.wearOsCompanion.id}" is registered.`,
      };
    }

    if (this.bleHeartRateServiceDiscovered) {
      return super.resolveLiveHeartRateCapability(perm);
    }

    // Samsung Health does NOT deliver real-time BPM via Health Connect, and Galaxy Watch
    // does not natively advertise BLE Heart Rate Service (0x180D).
    return {
      status: 'requires_setup',
      via: 'wear_os',
      reason:
        'Samsung Health does not provide real-time BPM via Health Connect, and Galaxy Watch does not natively broadcast BLE 0x180D. Live BPM requires an additional method such as a Wear OS Health Services / Data Layer companion app or an explicit BLE HR broadcast utility.',
    };
  }

  public override async startLiveHeartRate(
    onSample: (sample: LiveHeartRateSample) => void,
    options?: { deviceId?: string }
  ): Promise<LiveHeartRateStartResult> {
    if (this.wearOsCompanion) {
      const installed = await this.wearOsCompanion.isCompanionInstalled();
      if (installed) {
        return this.wearOsCompanion.startLiveHeartRateStream(onSample);
      }
      return {
        ok: false,
        status: 'unavailable',
        streamingState: 'unavailable',
        reason: 'Registered Wear OS companion app is not installed on the paired Galaxy Watch.',
        errorCode: 'WEAR_OS_COMPANION_REQUIRED',
      };
    }

    if (!this.bleHeartRateServiceDiscovered) {
      return {
        ok: false,
        status: 'unavailable',
        streamingState: 'unsupported',
        reason:
          'Samsung Health does not stream real-time BPM via Health Connect, no BLE Heart Rate Service (0x180D) was discovered, and no Wear OS companion is installed.',
        errorCode: 'WEAR_OS_COMPANION_REQUIRED',
      };
    }

    return super.startLiveHeartRate(onSample, options);
  }

  public override async stopLiveHeartRate(): Promise<void> {
    if (this.wearOsCompanion) {
      await this.wearOsCompanion.stopLiveHeartRateStream();
    }
    await super.stopLiveHeartRate();
  }

  public override getSetupInstructions(lang: 'id' | 'en' = 'id'): SetupInstructionSet {
    if (lang === 'en') {
      const syncSteps = [
        { order: 1, title: 'Pair Galaxy Watch with your phone', detail: 'Ensure your Galaxy Watch is paired via Galaxy Wearable.' },
        { order: 2, title: 'Open Samsung Health', detail: 'Launch the latest Samsung Health app on your Android phone.' },
        { order: 3, title: 'Go to Settings', detail: 'Open the Settings menu inside Samsung Health.' },
        { order: 4, title: 'Select Health Connect', detail: 'Tap Health Connect under Samsung Health Settings.' },
        { order: 5, title: 'Enable data sharing permissions', detail: 'Allow Samsung Health to share Steps, Exercise, Sleep, Heart Rate, Active Calories, Distance, and Body Composition.' },
        { order: 6, title: 'Sync Samsung Health', detail: 'Pull down on the Samsung Health home screen so latest Galaxy Watch records sync to Health Connect.' },
        { order: 7, title: 'Open Coach Saitama', detail: 'Return to Coach Saitama Connected Devices.' },
        { order: 8, title: 'Grant health permissions', detail: 'Allow Coach Saitama read-only access to the Health Connect categories you want to sync.' },
        { order: 9, title: 'Tap Sync Now', detail: 'Tap Sync Now in Coach Saitama to import verified Samsung Health records.' },
      ];
      const liveHeartRateSteps = [
        { order: 1, title: 'Understand Health Connect vs Live BPM', detail: 'Samsung Health provides historical heart rate via Health Connect, NOT real-time per-second BPM.' },
        { order: 2, title: 'Use BLE HR Broadcast (if available) or Wear OS companion', detail: 'For live BPM during workouts, enable a Wear OS BLE HR broadcast utility (0x180D) or pair an external BLE chest strap; Wear OS Health Services & Data Layer interfaces are ready for future companion integration.' },
      ];
      return {
        brand: 'samsung',
        displayName: this.displayName,
        companionAppName: this.companionAppName,
        companionAppPackage: BRAND_SOURCE_PACKAGES.samsung[0],
        historyPath: 'Galaxy Watch → Samsung Health → Android Health Connect → Coach Saitama',
        liveHeartRatePath: 'BLE Heart Rate Service (only if 0x180D discovered) or Wear OS companion (interface ready)',
        caveats: [
          'Samsung Health does NOT stream real-time BPM through Health Connect — only synced historical records.',
          'Galaxy Watch does not natively broadcast BLE Heart Rate Service (0x180D); live per-second BPM requires a Wear OS companion (Health Services / Wearable Data Layer) or an external BLE HR sensor.',
          'Synced data categories depend on your Samsung Health app version on both phone and watch.',
        ],
        steps: syncSteps,
        syncSteps,
        liveHeartRateSteps,
        officialDocs: SAMSUNG_OFFICIAL_DOCS,
        vendorApprovalStatus: 'NOT_REQUIRED',
      };
    }

    const syncSteps = [
      { order: 1, title: 'Hubungkan Galaxy Watch dengan HP', detail: 'Pastikan Galaxy Watch sudah terpasang melalui aplikasi Galaxy Wearable.' },
      { order: 2, title: 'Buka Samsung Health', detail: 'Buka aplikasi Samsung Health versi terbaru di HP Android Anda.' },
      { order: 3, title: 'Masuk ke Settings', detail: 'Buka menu Pengaturan (Settings) di Samsung Health.' },
      { order: 4, title: 'Pilih Health Connect', detail: 'Pilih menu Health Connect di dalam pengaturan Samsung Health.' },
      { order: 5, title: 'Aktifkan izin berbagi data', detail: 'Aktifkan berbagi data untuk Langkah, Latihan, Tidur, Detak Jantung, Kalori Aktif, Jarak, dan Komposisi Tubuh.' },
      { order: 6, title: 'Sinkronkan Samsung Health', detail: 'Tarik layar beranda Samsung Health ke bawah agar data terbaru dari Galaxy Watch tersinkron ke Health Connect.' },
      { order: 7, title: 'Buka Coach Saitama', detail: 'Kembali ke menu Perangkat Terhubung di Coach Saitama.' },
      { order: 8, title: 'Berikan izin kesehatan', detail: 'Berikan izin baca Health Connect untuk Coach Saitama.' },
      { order: 9, title: 'Tekan Sync Now', detail: 'Tekan Sync Now di Coach Saitama untuk menarik data terverifikasi dari Samsung Health.' },
    ];
    const liveHeartRateSteps = [
      { order: 1, title: 'Pahami batas Health Connect', detail: 'Samsung Health tidak mengirim BPM real-time melalui Health Connect (hanya riwayat yang sudah disinkronkan).' },
      { order: 2, title: 'Gunakan metode tambahan untuk Live BPM', detail: 'Untuk BPM real-time saat latihan kamera AI, gunakan aplikasi Wear OS HR Broadcast (BLE 0x180D), sensor BLE eksternal, atau integrasi aplikasi pendamping Wear OS (interface Health Services & Data Layer sudah siap).' },
    ];

    return {
      brand: 'samsung',
      displayName: this.displayName,
      companionAppName: this.companionAppName,
      companionAppPackage: BRAND_SOURCE_PACKAGES.samsung[0],
      historyPath: 'Galaxy Watch → Samsung Health → Android Health Connect → Coach Saitama',
      liveHeartRatePath: 'BLE 0x180D (hanya jika ditemukan) atau aplikasi pendamping Wear OS (interface siap)',
      caveats: [
        'Samsung Health tidak memberikan data BPM real-time melalui Health Connect.',
        'Galaxy Watch tidak menyiarkan BLE Heart Rate Service (0x180D) secara bawaan; live BPM memerlukan metode tambahan seperti aplikasi pendamping Wear OS (Health Services / Wearable Data Layer) atau sensor BLE eksternal.',
        'Jenis data yang disinkronkan mengikuti versi aplikasi Samsung Health di HP dan jam.',
      ],
      steps: syncSteps,
      syncSteps,
      liveHeartRateSteps,
      officialDocs: SAMSUNG_OFFICIAL_DOCS,
      vendorApprovalStatus: 'NOT_REQUIRED',
    };
  }
}

export { WearableCapabilitiesHelper };
