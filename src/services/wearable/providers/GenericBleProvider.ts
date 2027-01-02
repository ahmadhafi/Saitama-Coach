import type { ConnectionMethod, SetupInstructionSet, WearableBrand } from '../WearableTypes';
import { BaseWearableProvider } from './BaseWearableProvider';

/**
 * GENERIC BLE Heart Rate Monitor Provider
 * Supports any standard Bluetooth SIG Heart Rate Service (UUID 0x180D / 0x2A37) sensor,
 * including chest straps (Polar, Wahoo, Magene, Coospo, Decathlon) and unverified BLE watches.
 * Historical Health Connect capabilities honestly report `unsupported`.
 */
export class GenericBleProvider extends BaseWearableProvider {
  public readonly brand: WearableBrand = 'generic';
  public readonly displayName = 'Standard BLE Heart Rate Monitor';
  public readonly supportedMethods: readonly ConnectionMethod[] = ['bluetooth_le'];

  protected override getExpectedHealthConnectPackages(): readonly string[] {
    return [];
  }

  public override getSetupInstructions(lang: 'id' | 'en' = 'id'): SetupInstructionSet {
    if (lang === 'en') {
      return {
        brand: 'generic',
        historyPath: 'Not supported (standard BLE HRM sensors stream live heart rate only)',
        liveHeartRatePath: 'Standard BLE Heart Rate Service (0x180D / 0x2A37) → Coach Saitama',
        caveats: [
          'Compatible with standard BLE chest straps and watches exposing GATT Heart Rate Service (0x180D).',
          'Historical sleep, step, and body composition metrics are unsupported via raw BLE HRM.',
        ],
        steps: [
          { order: 1, title: 'Wake Your Heart Rate Sensor', detail: 'Moisten chest strap electrodes and wear it snugly, or turn on HR broadcast on your sensor.' },
          { order: 2, title: 'Grant Bluetooth Permission', detail: 'Allow Bluetooth scan and connect permission in Coach Saitama.' },
          { order: 3, title: 'Connect & Stream Live BPM', detail: 'Select your sensor from the BLE device list to view live BPM and heart rate zones.' },
        ],
      };
    }

    return {
      brand: 'generic',
      historyPath: 'Tidak didukung (sensor BLE HRM standar hanya menyiarkan detak jantung live)',
      liveHeartRatePath: 'Bluetooth LE Heart Rate Service standar (0x180D / 0x2A37) → Coach Saitama',
      caveats: [
        'Mendukung seluruh chest strap dan perangkat BLE standar yang menyediakan profil GATT Heart Rate Service (0x180D).',
        'Data riwayat tidur, langkah, dan komposisi tubuh tidak didukung melalui sensor BLE HRM polos.',
      ],
      steps: [
        { order: 1, title: 'Aktifkan Sensor Detak Jantung', detail: 'Basahi elektroda chest strap lalu kenakan di dada, atau nyalakan mode broadcast HR pada perangkat.' },
        { order: 2, title: 'Berikan Izin Bluetooth', detail: 'Izinkan Bluetooth Scan & Connect saat diminta oleh Coach Saitama.' },
        { order: 3, title: 'Hubungkan & Pantau Live BPM', detail: 'Pilih sensor BLE dari daftar untuk memantau BPM dan zona detak jantung secara real-time.' },
      ],
    };
  }
}
