import type { WearableErrorCode } from './WearableTypes';

export class WearableError extends Error {
  public readonly code: WearableErrorCode;
  public readonly recoverable: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: WearableErrorCode,
    message: string,
    options?: { recoverable?: boolean; details?: Record<string, unknown>; cause?: unknown }
  ) {
    super(message);
    this.name = 'WearableError';
    this.code = code;
    this.recoverable = options?.recoverable ?? true;
    this.details = options?.details;
    if (options?.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}

const MESSAGES_ID: Record<WearableErrorCode, string> = {
  UNSUPPORTED_PLATFORM: 'Fitur perangkat wearable tidak didukung di platform ini.',
  UNTRUSTED_ORIGIN: 'Akses bridge native ditolak karena origin tidak tepercaya.',
  HEALTH_CONNECT_UNAVAILABLE: 'Android Health Connect tidak tersedia di perangkat ini.',
  HEALTH_CONNECT_PERMISSION_DENIED: 'Izin Android Health Connect belum diberikan.',
  HEALTH_SOURCE_NOT_DETECTED: 'Belum ada data kesehatan yang terdeteksi dari aplikasi pendamping merek ini di Health Connect.',
  BLE_UNSUPPORTED: 'Bluetooth Low Energy tidak didukung pada lingkungan ini.',
  BLE_DISABLED: 'Bluetooth perangkat sedang nonaktif. Aktifkan Bluetooth terlebih dahulu.',
  BLE_PERMISSION_DENIED: 'Izin Bluetooth belum diberikan.',
  BLE_DEVICE_NOT_FOUND: 'Tidak ada perangkat sensor detak jantung BLE yang ditemukan.',
  BLE_HEART_RATE_SERVICE_MISSING: 'Perangkat Bluetooth tidak menyediakan Heart Rate Service (0x180D).',
  BLE_CHARACTERISTIC_UNSUPPORTED: 'Karakteristik notifikasi Heart Rate Measurement (0x2A37) tidak didukung perangkat.',
  BLE_CONNECTION_FAILED: 'Gagal menghubungkan ke perangkat Bluetooth Low Energy.',
  BLE_CONNECTION_TIMEOUT: 'Koneksi Bluetooth habis waktu (timeout 15 detik).',
  BLE_FIRST_MEASUREMENT_TIMEOUT: 'Perangkat terhubung tetapi belum mengirim data detak jantung dalam 15 detik.',
  BLE_SCAN_CANCELLED: 'Pemindaian Bluetooth dibatalkan oleh pengguna.',
  BLE_DISCONNECTED: 'Koneksi perangkat Bluetooth terputus.',
  VENDOR_SDK_NOT_CONFIGURED: 'Integrasi SDK resmi vendor belum dikonfigurasi.',
  WEAR_OS_COMPANION_REQUIRED: 'Live HR real-time memerlukan aplikasi pendamping Wear OS atau siaran BLE Heart Rate Service.',
  INVALID_SOURCE_METADATA: 'Metadata sumber data kesehatan tidak valid atau kosong.',
  INVALID_TIME_RANGE: 'Rentang waktu sinkronisasi data kesehatan tidak valid.',
  INVALID_HEART_RATE_PAYLOAD: 'Paket data Heart Rate Measurement (0x2A37) tidak valid.',
  INVALID_STATE_TRANSITION: 'Transisi status koneksi perangkat tidak valid.',
  SYNC_FAILED: 'Sinkronisasi data kesehatan gagal.',
  UNKNOWN_ERROR: 'Terjadi kesalahan yang tidak diketahui pada layanan wearable.',
};

const MESSAGES_EN: Record<WearableErrorCode, string> = {
  UNSUPPORTED_PLATFORM: 'Wearable integration is not supported on this platform.',
  UNTRUSTED_ORIGIN: 'Native bridge access was blocked for an untrusted origin.',
  HEALTH_CONNECT_UNAVAILABLE: 'Android Health Connect is unavailable on this device.',
  HEALTH_CONNECT_PERMISSION_DENIED: 'Android Health Connect permissions have not been granted.',
  HEALTH_SOURCE_NOT_DETECTED: 'No verified health data source for this brand was detected in Health Connect.',
  BLE_UNSUPPORTED: 'Bluetooth Low Energy is not supported in this environment.',
  BLE_DISABLED: 'Device Bluetooth adapter is turned off.',
  BLE_PERMISSION_DENIED: 'Bluetooth permissions were denied.',
  BLE_DEVICE_NOT_FOUND: 'No compatible BLE Heart Rate device was found.',
  BLE_HEART_RATE_SERVICE_MISSING: 'The Bluetooth device does not expose standard Heart Rate Service (0x180D).',
  BLE_CHARACTERISTIC_UNSUPPORTED: 'Heart Rate Measurement (0x2A37) notification characteristic is unsupported.',
  BLE_CONNECTION_FAILED: 'Failed to connect to the BLE device.',
  BLE_CONNECTION_TIMEOUT: 'BLE device connection timed out after 15 seconds.',
  BLE_FIRST_MEASUREMENT_TIMEOUT: 'Device connected, but no heart rate measurement arrived within 15 seconds.',
  BLE_SCAN_CANCELLED: 'Bluetooth scan was cancelled.',
  BLE_DISCONNECTED: 'Bluetooth device connection was lost.',
  VENDOR_SDK_NOT_CONFIGURED: 'Official vendor SDK integration is not configured.',
  WEAR_OS_COMPANION_REQUIRED: 'Real-time HR requires a Wear OS companion or a device broadcasting BLE Heart Rate Service.',
  INVALID_SOURCE_METADATA: 'Health record source metadata is missing or invalid.',
  INVALID_TIME_RANGE: 'The requested health sync time range is invalid.',
  INVALID_HEART_RATE_PAYLOAD: 'Invalid BLE Heart Rate Measurement (0x2A37) payload.',
  INVALID_STATE_TRANSITION: 'Invalid wearable connection state transition.',
  SYNC_FAILED: 'Health data synchronization failed.',
  UNKNOWN_ERROR: 'An unexpected wearable error occurred.',
};

export class WearableErrorHandler {
  static normalize(err: unknown, fallbackCode: WearableErrorCode = 'UNKNOWN_ERROR'): WearableError {
    if (err instanceof WearableError) {
      return err;
    }
    if (err instanceof Error) {
      const msg = err.message || '';
      if (/NotFoundError|cancelled|canceled/i.test(err.name + ' ' + msg)) {
        return new WearableError('BLE_DEVICE_NOT_FOUND', msg || MESSAGES_EN.BLE_DEVICE_NOT_FOUND, { cause: err });
      }
      if (/NotAllowedError|SecurityError|permission/i.test(err.name + ' ' + msg)) {
        return new WearableError('BLE_PERMISSION_DENIED', msg || MESSAGES_EN.BLE_PERMISSION_DENIED, { cause: err });
      }
      return new WearableError(fallbackCode, msg || MESSAGES_EN[fallbackCode], { cause: err });
    }
    return new WearableError(fallbackCode, String(err ?? MESSAGES_EN[fallbackCode]));
  }

  static toUserMessage(code: WearableErrorCode, lang: 'id' | 'en' = 'id'): string {
    return lang === 'en' ? MESSAGES_EN[code] : MESSAGES_ID[code];
  }
}
