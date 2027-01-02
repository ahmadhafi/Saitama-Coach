import type { HealthSourceClassification } from '../HealthConnectSourceRegistry';
import { BRAND_SOURCE_PACKAGES } from '../WearableCapabilities';
import type {
  CapabilityDetail,
  ConnectionMethod,
  PermissionCheckResult,
  SetupFallbackOption,
  SetupInstructionSet,
  WearableBrand,
} from '../WearableTypes';
import { BaseWearableProvider } from './BaseWearableProvider';

export const AMAZFIT_OFFICIAL_DOCS = [
  'https://support.amazfit.com/',
] as const;

/**
 * PROVIDER 04 — AMAZFIT
 * - Companion app: Zepp (com.huami.watch.hmwatchmanager)
 * - History:
 *   * Verifies actual Zepp records inside Android Health Connect — NEVER assumes all Zepp
 *     versions support direct Health Connect sync.
 *   * Detects compatible external/intermediary Health Connect sources when present and
 *     explains honestly if an intermediary app is required (NEVER auto-installs 3rd-party apps;
 *     NEVER depends on deprecated Google Fit APIs).
 * - Live HR:
 *   * BLE Heart Rate Service (0x180D) via Heart Rate Sharing / Heart Rate Broadcast ONLY on
 *     verifiably compatible models/firmware (NEVER invents unverified menu paths).
 *   * Exposes clear fallback options when a watch model/firmware is incompatible.
 */
export class AmazfitProvider extends BaseWearableProvider {
  public readonly brand: WearableBrand = 'amazfit';
  public readonly displayName = 'Amazfit';
  public readonly companionAppName = 'Zepp';
  public readonly supportedMethods: readonly ConnectionMethod[] = ['health_connect', 'bluetooth_le'];

  protected override getExpectedHealthConnectPackages(): readonly string[] {
    return BRAND_SOURCE_PACKAGES.amazfit;
  }

  public async detectCompatibleSources(): Promise<{
    directZeppDetected: boolean;
    externalIntermediarySources: HealthSourceClassification[];
  }> {
    const allSources = await this.deps.healthConnect.detectAndClassifySources();
    const directZeppDetected = allSources.some((s) => s.brand === 'amazfit');
    const externalIntermediarySources = allSources.filter(
      (s) => s.category === 'third_party_sync_provider'
    );
    return { directZeppDetected, externalIntermediarySources };
  }

  protected override resolveLiveHeartRateCapability(perm: PermissionCheckResult): CapabilityDetail {
    const base = super.resolveLiveHeartRateCapability(perm);
    if (base.status === 'supported') {
      return {
        ...base,
        reason:
          'Supported via BLE Heart Rate Service (0x180D) ONLY on Amazfit models & firmware that support Heart Rate Sharing / Heart Rate Broadcast (model-dependent).',
      };
    }
    return base;
  }

  public getIncompatibleFallbackOptions(lang: 'id' | 'en' = 'id'): SetupFallbackOption[] {
    if (lang === 'en') {
      return [
        {
          id: 'sync_available_health_data',
          label: 'Sync available health data',
          description: 'Read verified historical steps, heart rate, and sleep from Health Connect if Zepp or a compatible sync bridge writes them.',
        },
        {
          id: 'connect_external_hrm',
          label: 'Connect external heart rate monitor',
          description: 'Pair any standard Bluetooth SIG Heart Rate chest strap or armband (0x180D) for real-time BPM.',
        },
        {
          id: 'view_compatible_requirements',
          label: 'View compatible device requirements',
          description: 'Review official Amazfit / Zepp firmware and Health Connect compatibility requirements.',
        },
      ];
    }

    return [
      {
        id: 'sync_available_health_data',
        label: 'Sinkronkan data kesehatan yang tersedia',
        description: 'Tarik riwayat langkah, detak jantung, dan tidur dari Health Connect jika Zepp atau aplikasi perantara yang kompatibel sudah menulis data.',
      },
      {
        id: 'connect_external_hrm',
        label: 'Hubungkan sensor detak jantung eksternal',
        description: 'Hubungkan chest strap atau armband BLE Heart Rate standar (0x180D) untuk live BPM.',
      },
      {
        id: 'view_compatible_requirements',
        label: 'Lihat syarat perangkat yang kompatibel',
        description: 'Periksa syarat versi aplikasi Zepp, firmware jam Amazfit, dan dukungan Health Connect.',
      },
    ];
  }

  public override getSetupInstructions(lang: 'id' | 'en' = 'id'): SetupInstructionSet {
    const fallbackOptions = this.getIncompatibleFallbackOptions(lang);

    if (lang === 'en') {
      const syncSteps = [
        { order: 1, title: 'Update the Zepp app & sync your watch', detail: 'Make sure Zepp (com.huami.watch.hmwatchmanager) is updated and synced with your Amazfit watch.' },
        { order: 2, title: 'Check Health Connect option in Zepp', detail: 'Open Zepp and check under account / third-party linking whether direct Health Connect sharing is available for your Zepp version.' },
        { order: 3, title: 'If direct Health Connect is absent', detail: 'Do not rely on legacy Google Fit APIs. If your Zepp version does not write directly to Health Connect, a compatible intermediary sync app may be required (Coach Saitama never installs third-party apps automatically).' },
        { order: 4, title: 'Grant read permissions & Sync Now', detail: 'Authorize Coach Saitama in Health Connect and tap Sync Now to check detected sources.' },
      ];
      const liveHeartRateSteps = [
        { order: 1, title: 'Check model/firmware HR broadcast support', detail: 'Verify on support.amazfit.com whether your specific Amazfit model and firmware provide Heart Rate Sharing / Heart Rate Broadcast (menu availability varies by model).' },
        { order: 2, title: 'Enable broadcast if supported', detail: 'Turn on Heart Rate Sharing / Broadcast according to your model’s official Zepp/watch guide.' },
        { order: 3, title: 'Scan in Coach Saitama', detail: 'Tap Connect Live Heart Rate in Coach Saitama and select your device if it exposes BLE Heart Rate Service (0x180D).' },
      ];
      return {
        brand: 'amazfit',
        displayName: this.displayName,
        companionAppName: this.companionAppName,
        companionAppPackage: BRAND_SOURCE_PACKAGES.amazfit[0],
        historyPath: 'Amazfit Watch → Zepp App → Health Connect (only when Zepp or compatible bridge writes verified records)',
        liveHeartRatePath: 'BLE Heart Rate Service (0x180D) via Heart Rate Sharing / Broadcast on supported models only',
        caveats: [
          'Do not assume every Zepp app version writes directly to Android Health Connect; Coach Saitama checks actual detected Health Connect origins.',
          'If your Zepp version requires an intermediary sync app, you must configure it yourself (Coach Saitama never auto-installs third-party apps and does not build on deprecated Google Fit APIs).',
          'Heart Rate Sharing / Broadcast availability and menu names vary by Amazfit model and firmware.',
        ],
        steps: syncSteps,
        syncSteps,
        liveHeartRateSteps,
        fallbackOptions,
        officialDocs: AMAZFIT_OFFICIAL_DOCS,
        vendorApprovalStatus: 'NOT_REQUIRED',
      };
    }

    const syncSteps = [
      { order: 1, title: 'Perbarui aplikasi Zepp & sinkronkan jam', detail: 'Pastikan aplikasi Zepp (com.huami.watch.hmwatchmanager) terbaru sudah terhubung dan sinkron dengan jam Amazfit Anda.' },
      { order: 2, title: 'Cek dukungan Health Connect di Zepp', detail: 'Periksa pengaturan penautan akun pihak ketiga di Zepp apakah versi Zepp Anda menyediakan berbagi langsung ke Health Connect.' },
      { order: 3, title: 'Jika Health Connect langsung belum tersedia', detail: 'Coach Saitama tidak bergantung pada API Google Fit lama dan tidak memasang aplikasi pihak ketiga otomatis. Jika versi Zepp Anda belum menulis langsung ke Health Connect, diperlukan aplikasi perantara yang kompatibel dengan Health Connect.' },
      { order: 4, title: 'Berikan izin baca & tekan Sync Now', detail: 'Izinkan Coach Saitama membaca Health Connect lalu tekan Sync Now untuk mendeteksi sumber data aktual.' },
    ];
    const liveHeartRateSteps = [
      { order: 1, title: 'Verifikasi dukungan model & firmware', detail: 'Periksa dokumentasi resmi support.amazfit.com apakah model dan firmware jam Amazfit Anda mendukung Heart Rate Sharing atau Heart Rate Broadcast (posisi menu berbeda-beda antar model).' },
      { order: 2, title: 'Aktifkan broadcast jika didukung', detail: 'Aktifkan fitur berbagi detak jantung sesuai panduan resmi model jam Anda.' },
      { order: 3, title: 'Pindai dari Coach Saitama', detail: 'Pilih Connect Live Heart Rate di Coach Saitama lalu pilih perangkat jika layanan BLE 0x180D terdeteksi.' },
    ];

    return {
      brand: 'amazfit',
      displayName: this.displayName,
      companionAppName: this.companionAppName,
      companionAppPackage: BRAND_SOURCE_PACKAGES.amazfit[0],
      historyPath: 'Amazfit → Zepp → Health Connect (hanya jika sumber Zepp/perantara kompatibel terdeteksi)',
      liveHeartRatePath: 'Heart Rate Sharing / Heart Rate Broadcast via BLE (0x180D, bergantung model & firmware)',
      caveats: [
        'Tidak semua versi Zepp otomatis mendukung Health Connect secara langsung; Coach Saitama selalu memverifikasi sumber data aktual di perangkat.',
        'Jika data hanya tersedia melalui aplikasi perantara, aplikasi tambahan tersebut perlu dipasang secara manual oleh pengguna (Coach Saitama tidak pernah memasang aplikasi pihak ketiga otomatis dan tidak bergantung pada API Google Fit lama).',
        'Ketersediaan fitur Heart Rate Sharing / Heart Rate Broadcast bergantung pada model dan firmware jam Amazfit.',
      ],
      steps: syncSteps,
      syncSteps,
      liveHeartRateSteps,
      fallbackOptions,
      officialDocs: AMAZFIT_OFFICIAL_DOCS,
      vendorApprovalStatus: 'NOT_REQUIRED',
    };
  }
}
