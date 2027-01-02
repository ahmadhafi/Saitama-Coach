import type { WearableErrorCode } from '../../services/wearable';

export type WearableUiErrorId =
  | 'bluetooth_disabled'
  | 'ble_permission_denied'
  | 'device_not_found'
  | 'broadcast_unsupported'
  | 'health_connect_unavailable'
  | 'health_permission_denied'
  | 'data_not_synced'
  | 'companion_not_configured'
  | 'connection_lost'
  | 'source_unavailable'
  | 'device_busy'
  | 'vendor_approval_required'
  | 'sync_failed'
  | 'no_new_data';

export type WearableErrorActionId =
  | 'retry'
  | 'open_settings'
  | 'view_guide'
  | 'reconnect'
  | 'sync_now'
  | 'choose_other_device';

export interface WearableErrorAction {
  id: WearableErrorActionId;
  label: string;
  primary?: boolean;
}

export interface WearableUiErrorSpec {
  id: WearableUiErrorId;
  title: string;
  description: string;
  actions: WearableErrorAction[];
}

export const ALL_WEARABLE_UI_ERROR_IDS: readonly WearableUiErrorId[] = [
  'bluetooth_disabled',
  'ble_permission_denied',
  'device_not_found',
  'broadcast_unsupported',
  'health_connect_unavailable',
  'health_permission_denied',
  'data_not_synced',
  'companion_not_configured',
  'connection_lost',
  'source_unavailable',
  'device_busy',
  'vendor_approval_required',
  'sync_failed',
  'no_new_data',
];

function actionLabel(id: WearableErrorActionId, isId: boolean): string {
  switch (id) {
    case 'retry':
      return isId ? 'Coba Lagi' : 'Try Again';
    case 'open_settings':
      return isId ? 'Buka Pengaturan' : 'Open Settings';
    case 'view_guide':
      return isId ? 'Lihat Panduan' : 'View Guide';
    case 'reconnect':
      return isId ? 'Hubungkan Ulang' : 'Reconnect';
    case 'sync_now':
      return isId ? 'Sinkronkan Sekarang' : 'Sync Now';
    case 'choose_other_device':
      return isId ? 'Pilih Perangkat Lain' : 'Choose Another Device';
  }
}

function act(id: WearableErrorActionId, isId: boolean, primary = false): WearableErrorAction {
  return { id, label: actionLabel(id, isId), primary };
}

export function getWearableUiError(id: WearableUiErrorId, lang: 'id' | 'en' = 'id'): WearableUiErrorSpec {
  const isId = lang === 'id';
  switch (id) {
    case 'bluetooth_disabled':
      return {
        id,
        title: isId ? 'Bluetooth belum aktif' : 'Bluetooth is turned off',
        description: isId
          ? 'Aktifkan Bluetooth pada ponsel Anda untuk memindai smartwatch atau sensor detak jantung BLE.'
          : 'Turn on Bluetooth on your phone to scan for smartwatches or BLE heart rate monitors.',
        actions: [act('open_settings', isId, true), act('retry', isId)],
      };
    case 'ble_permission_denied':
      return {
        id,
        title: isId ? 'Izin perangkat sekitar ditolak' : 'Nearby devices permission denied',
        description: isId
          ? 'Coach Saitama memerlukan izin Perangkat Sekitar (Bluetooth) untuk menemukan sensor detak jantung. Tidak digunakan untuk melacak lokasi.'
          : 'Coach Saitama needs Nearby Devices (Bluetooth) permission to find heart rate sensors. It is never used for location tracking.',
        actions: [act('open_settings', isId, true), act('retry', isId)],
      };
    case 'device_not_found':
      return {
        id,
        title: isId ? 'Perangkat tidak ditemukan' : 'Device not found',
        description: isId
          ? 'Pastikan fitur Broadcast Heart Rate aktif pada jam tangan atau elektroda chest strap sudah terpasang dengan baik, lalu coba pindai ulang.'
          : 'Ensure Broadcast Heart Rate is active on your watch or your chest strap is awake, then scan again.',
        actions: [act('retry', isId, true), act('view_guide', isId), act('choose_other_device', isId)],
      };
    case 'broadcast_unsupported':
      return {
        id,
        title: isId ? 'Smartwatch tidak mendukung broadcast' : 'Smartwatch does not support HR broadcast',
        description: isId
          ? 'Model jam atau firmware ini tidak menyiarkan BLE Heart Rate Service (0x180D). Anda tetap dapat menyinkronkan riwayat kesehatan atau memakai chest strap BLE.'
          : 'This watch model or firmware does not advertise standard BLE Heart Rate Service (0x180D). You can still sync health history or use an external BLE chest strap.',
        actions: [act('choose_other_device', isId, true), act('sync_now', isId), act('view_guide', isId)],
      };
    case 'health_connect_unavailable':
      return {
        id,
        title: isId ? 'Health Connect belum tersedia' : 'Health Connect is unavailable',
        description: isId
          ? 'Android Health Connect belum terpasang, perlu diperbarui, atau perangkat tidak mendukungnya. Semua fitur latihan Coach Saitama tetap berfungsi normal tanpa jam.'
          : 'Android Health Connect is not installed, needs an update, or is unsupported on this device. All Coach Saitama workout features remain fully usable.',
        actions: [act('open_settings', isId, true), act('view_guide', isId)],
      };
    case 'health_permission_denied':
      return {
        id,
        title: isId ? 'Izin kesehatan belum diberikan' : 'Health permissions not granted',
        description: isId
          ? 'Berikan izin baca pada kategori kesehatan yang ingin Anda sinkronkan melalui Android Health Connect.'
          : 'Grant read permissions for the health categories you want to sync in Android Health Connect.',
        actions: [act('open_settings', isId, true), act('retry', isId)],
      };
    case 'data_not_synced':
      return {
        id,
        title: isId ? 'Data belum disinkronkan' : 'Data has not been synced yet',
        description: isId
          ? 'Buka aplikasi pendamping jam Anda (Garmin Connect, Samsung Health, Zepp, COROS, atau Huawei Health), lakukan sinkronisasi, lalu tekan Sinkronkan Sekarang.'
          : 'Open your watch companion app, sync your watch first, then tap Sync Now here.',
        actions: [act('sync_now', isId, true), act('view_guide', isId)],
      };
    case 'companion_not_configured':
      return {
        id,
        title: isId ? 'Aplikasi pendamping belum dikonfigurasi' : 'Companion app not configured',
        description: isId
          ? 'Aktifkan berbagi data ke Health Connect di dalam pengaturan aplikasi pendamping smartwatch Anda terlebih dahulu.'
          : 'Enable sharing to Health Connect inside your smartwatch companion app settings first.',
        actions: [act('view_guide', isId, true), act('open_settings', isId)],
      };
    case 'connection_lost':
      return {
        id,
        title: isId ? 'Koneksi terputus' : 'Connection lost',
        description: isId
          ? 'Sinyal Bluetooth perangkat terputus. Pastikan jam berada dekat dengan ponsel dan mode broadcast tetap menyala.'
          : 'Bluetooth link to your device was lost. Keep your watch nearby with broadcast mode enabled.',
        actions: [act('reconnect', isId, true), act('choose_other_device', isId)],
      };
    case 'source_unavailable':
      return {
        id,
        title: isId ? 'Sumber data tidak tersedia' : 'Data source unavailable',
        description: isId
          ? 'Izin Health Connect sudah aktif, tetapi belum ada catatan terverifikasi dari aplikasi pendamping merek ini.'
          : 'Health Connect is authorized, but no verified records from this brand companion app were detected yet.',
        actions: [act('sync_now', isId, true), act('view_guide', isId), act('choose_other_device', isId)],
      };
    case 'device_busy':
      return {
        id,
        title: isId ? 'Perangkat sedang digunakan aplikasi lain' : 'Device is busy with another app',
        description: isId
          ? 'Beberapa smartwatch membatasi koneksi Bluetooth bersamaan. Tutup aplikasi latihan lain yang sedang memakai sensor HR lalu coba lagi.'
          : 'Some watches limit simultaneous Bluetooth connections. Close other fitness apps connected to the HR sensor and try again.',
        actions: [act('retry', isId, true), act('view_guide', isId), act('choose_other_device', isId)],
      };
    case 'vendor_approval_required':
      return {
        id,
        title: isId ? 'Vendor integration memerlukan persetujuan' : 'Vendor integration requires approval',
        description: isId
          ? 'Integrasi resmi Huawei Health Kit memerlukan persetujuan akun Huawei Developer & AppGallery Connect. Anda tetap dapat memakai BLE HR Data Broadcasts.'
          : 'Official Huawei Health Kit history integration requires Huawei Developer approval & AppGallery Connect setup. Live BLE HR Data Broadcasts remain available on compatible models.',
        actions: [act('view_guide', isId, true), act('choose_other_device', isId)],
      };
    case 'sync_failed':
      return {
        id,
        title: isId ? 'Sinkronisasi gagal' : 'Synchronization failed',
        description: isId
          ? 'Pembacaan data kesehatan gagal atau habis waktu. Data tidak diganti dengan angka palsu — silakan coba sinkronisasi ulang.'
          : 'Health data sync failed or timed out. No placeholder data was inserted — please try syncing again.',
        actions: [act('sync_now', isId, true), act('open_settings', isId)],
      };
    case 'no_new_data':
      return {
        id,
        title: isId ? 'Tidak ada data baru' : 'No new data found',
        description: isId
          ? 'Sinkronisasi berhasil dijalankan, namun belum ada catatan baru dari smartwatch pada rentang waktu ini.'
          : 'Sync completed cleanly, but no new records were found from your smartwatch in this period.',
        actions: [act('sync_now', isId, true), act('view_guide', isId)],
      };
  }
}

export function mapErrorCodeToUiErrorId(code?: WearableErrorCode | null): WearableUiErrorId {
  switch (code) {
    case 'BLE_DISABLED':
      return 'bluetooth_disabled';
    case 'BLE_PERMISSION_DENIED':
      return 'ble_permission_denied';
    case 'BLE_DEVICE_NOT_FOUND':
    case 'BLE_SCAN_CANCELLED':
      return 'device_not_found';
    case 'BLE_HEART_RATE_SERVICE_MISSING':
    case 'BLE_CHARACTERISTIC_UNSUPPORTED':
    case 'WEAR_OS_COMPANION_REQUIRED':
      return 'broadcast_unsupported';
    case 'HEALTH_CONNECT_UNAVAILABLE':
    case 'UNSUPPORTED_PLATFORM':
      return 'health_connect_unavailable';
    case 'HEALTH_CONNECT_PERMISSION_DENIED':
      return 'health_permission_denied';
    case 'HEALTH_SOURCE_NOT_DETECTED':
      return 'source_unavailable';
    case 'BLE_DISCONNECTED':
    case 'BLE_CONNECTION_TIMEOUT':
    case 'BLE_FIRST_MEASUREMENT_TIMEOUT':
      return 'connection_lost';
    case 'BLE_CONNECTION_FAILED':
      return 'device_busy';
    case 'VENDOR_SDK_NOT_CONFIGURED':
      return 'vendor_approval_required';
    case 'SYNC_FAILED':
    default:
      return 'sync_failed';
  }
}
