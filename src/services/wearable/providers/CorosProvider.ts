import { BRAND_SOURCE_PACKAGES } from '../WearableCapabilities';
import type {
  CapabilityDetail,
  ConnectionMethod,
  PermissionCheckResult,
  SetupInstructionSet,
  WearableBrand,
} from '../WearableTypes';
import { BaseWearableProvider } from './BaseWearableProvider';

export const COROS_OFFICIAL_DOCS = [
  'https://support.coros.com/hc/en-us/articles/360040256531-Supported-3rd-Party-Apps',
  'https://support.coros.com/hc/en-us/articles/360040256991-Broadcasting-Heart-Rate',
] as const;

/**
 * PROVIDER 05 — COROS
 * - Companion app: COROS App (com.coros.coros)
 * - History: COROS App -> Android Health Connect -> Coach Saitama
 * - Live HR: COROS Broadcast HR (Watch Toolbox) -> Bluetooth LE (0x180D)
 * - Safety rule:
 *   * Some COROS models/configs have concurrent Bluetooth connection limits.
 *   * NEVER automatically unpairs or removes the watch from the user's COROS account!
 */
export class CorosProvider extends BaseWearableProvider {
  public readonly brand: WearableBrand = 'coros';
  public readonly displayName = 'COROS';
  public readonly companionAppName = 'COROS App';
  public readonly supportedMethods: readonly ConnectionMethod[] = ['health_connect', 'bluetooth_le'];

  /** Explicit safety guarantee: Coach Saitama never automatically unpairs COROS watches. */
  public readonly autoUnpairAllowed = false;

  protected override getExpectedHealthConnectPackages(): readonly string[] {
    return BRAND_SOURCE_PACKAGES.coros;
  }

  protected override resolveLiveHeartRateCapability(perm: PermissionCheckResult): CapabilityDetail {
    const base = super.resolveLiveHeartRateCapability(perm);
    if (base.status === 'supported') {
      return {
        ...base,
        reason:
          'Supported via BLE Heart Rate Service (0x180D) using COROS Watch Toolbox → Broadcast HR (note concurrent Bluetooth limits on some models).',
      };
    }
    return base;
  }

  public override getSetupInstructions(lang: 'id' | 'en' = 'id'): SetupInstructionSet {
    if (lang === 'en') {
      const syncSteps = [
        { order: 1, title: 'Open COROS App', detail: 'Launch the COROS App on your Android phone.' },
        { order: 2, title: 'Select Profile', detail: 'Tap the Profile tab in the COROS App.' },
        { order: 3, title: 'Select Settings', detail: 'Open Settings from your Profile screen.' },
        { order: 4, title: 'Select 3rd Party Apps', detail: 'Choose 3rd Party Apps inside Settings.' },
        { order: 5, title: 'Select Data Sync', detail: 'Open Data Sync.' },
        { order: 6, title: 'Select Health Connect (if available)', detail: 'Choose Health Connect to link your COROS data.' },
        { order: 7, title: 'Grant data permissions', detail: 'Authorize COROS App to share activity, heart rate, and sleep records to Health Connect.' },
        { order: 8, title: 'Open Coach Saitama', detail: 'Return to Coach Saitama and grant read-only Health Connect access.' },
        { order: 9, title: 'Tap Sync Now', detail: 'Tap Sync Now in Coach Saitama to import verified COROS records.' },
      ];
      const liveHeartRateSteps = [
        { order: 1, title: 'Open Toolbox on your COROS watch', detail: 'Hold the Back/Lap button on your COROS watch to open the Toolbox menu.' },
        { order: 2, title: 'Find Broadcast HR', detail: 'Scroll to Broadcast HR in the Toolbox.' },
        { order: 3, title: 'Enable broadcast for your model', detail: 'Start Broadcast HR according to your COROS watch model.' },
        { order: 4, title: 'Scan from Coach Saitama', detail: 'Tap Connect Live Heart Rate in Coach Saitama to scan for BLE 0x180D devices.' },
        { order: 5, title: 'Select your COROS device', detail: 'Pick your COROS watch from the scan list.' },
        { order: 6, title: 'Wait for BPM measurement', detail: 'Wait until the first real BPM packet arrives and LIVE turns active.' },
      ];
      return {
        brand: 'coros',
        displayName: this.displayName,
        companionAppName: this.companionAppName,
        companionAppPackage: BRAND_SOURCE_PACKAGES.coros[0],
        historyPath: 'COROS App → Android Health Connect → Coach Saitama',
        liveHeartRatePath: 'COROS Watch Toolbox → Broadcast HR → Bluetooth LE (0x180D)',
        caveats: [
          'COROS App must be connected to Health Connect and synced before activity, heart rate, or sleep history appears.',
          'Some COROS models and configurations limit simultaneous Bluetooth connections.',
        ],
        warnings: [
          'Do NOT remove your watch from your COROS account unnecessarily. Coach Saitama will NEVER automatically unpair or delete your watch from the COROS App; if your watch model requires adjusting Bluetooth connections for Broadcast HR, follow the official COROS guide for your model.',
        ],
        steps: syncSteps,
        syncSteps,
        liveHeartRateSteps,
        officialDocs: COROS_OFFICIAL_DOCS,
        vendorApprovalStatus: 'NOT_REQUIRED',
      };
    }

    const syncSteps = [
      { order: 1, title: 'Buka COROS App', detail: 'Buka aplikasi COROS di HP Android Anda.' },
      { order: 2, title: 'Pilih Profile', detail: 'Masuk ke tab Profile pada COROS App.' },
      { order: 3, title: 'Pilih Settings', detail: 'Buka menu Settings di halaman Profile.' },
      { order: 4, title: 'Pilih 3rd Party Apps', detail: 'Pilih menu 3rd Party Apps.' },
      { order: 5, title: 'Pilih Data Sync', detail: 'Buka menu Data Sync.' },
      { order: 6, title: 'Pilih Health Connect jika tersedia', detail: 'Pilih Health Connect untuk menautkan data COROS.' },
      { order: 7, title: 'Berikan izin data', detail: 'Izinkan COROS App menulis riwayat aktivitas, detak jantung, dan tidur ke Health Connect.' },
      { order: 8, title: 'Buka Coach Saitama', detail: 'Buka Coach Saitama dan berikan izin baca Health Connect.' },
      { order: 9, title: 'Tekan Sync Now', detail: 'Tekan Sync Now di Coach Saitama untuk menarik data terverifikasi COROS.' },
    ];
    const liveHeartRateSteps = [
      { order: 1, title: 'Buka Toolbox pada jam COROS', detail: 'Tekan & tahan tombol Back pada jam COROS untuk membuka Toolbox.' },
      { order: 2, title: 'Cari Broadcast HR', detail: 'Pilih menu Broadcast HR di dalam Toolbox.' },
      { order: 3, title: 'Aktifkan broadcast sesuai model', detail: 'Nyalakan Broadcast HR sesuai panduan model jam COROS Anda.' },
      { order: 4, title: 'Lakukan scan dari Coach Saitama', detail: 'Buka Connect Live Heart Rate di Coach Saitama untuk memindai sensor BLE 0x180D.' },
      { order: 5, title: 'Pilih perangkat', detail: 'Pilih jam COROS Anda dari daftar perangkat yang ditemukan.' },
      { order: 6, title: 'Tunggu measurement BPM', detail: 'Tunggu paket BPM nyata pertama masuk hingga status berubah menjadi LIVE.' },
    ];

    return {
      brand: 'coros',
      displayName: this.displayName,
      companionAppName: this.companionAppName,
      companionAppPackage: BRAND_SOURCE_PACKAGES.coros[0],
      historyPath: 'COROS App → Android Health Connect → Coach Saitama',
      liveHeartRatePath: 'Toolbox Jam COROS → Broadcast HR → Bluetooth LE (0x180D)',
      caveats: [
        'COROS App harus terhubung ke Health Connect dan sudah sinkron agar riwayat aktivitas, detak jantung, dan tidur tersedia.',
        'Beberapa model dan konfigurasi COROS memiliki keterbatasan jumlah koneksi Bluetooth bersamaan.',
      ],
      warnings: [
        'Coach Saitama TIDAK akan pernah memutuskan pairing atau menghapus jam dari akun COROS Anda secara otomatis. Jika model jam Anda memerlukan penyesuaian koneksi Bluetooth untuk Broadcast HR, ikuti petunjuk resmi COROS sesuai model yang digunakan.',
      ],
      steps: syncSteps,
      syncSteps,
      liveHeartRateSteps,
      officialDocs: COROS_OFFICIAL_DOCS,
      vendorApprovalStatus: 'NOT_REQUIRED',
    };
  }
}
