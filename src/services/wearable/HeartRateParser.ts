import { WearableError } from './WearableErrorHandler';
import type { DataQuality } from './WearableTypes';

// Standard Bluetooth SIG Heart Rate & Optional Auxiliary Service UUIDs (Phase 05 Step 1)
export const BLE_HEART_RATE_SERVICE_UUID = '0000180d-0000-1000-8000-00805f9b34fb';
export const BLE_HEART_RATE_MEASUREMENT_UUID = '00002a37-0000-1000-8000-00805f9b34fb';
export const BLE_BODY_SENSOR_LOCATION_UUID = '00002a38-0000-1000-8000-00805f9b34fb';
export const BLE_BATTERY_SERVICE_UUID = '0000180f-0000-1000-8000-00805f9b34fb';
export const BLE_BATTERY_LEVEL_UUID = '00002a19-0000-1000-8000-00805f9b34fb';
export const BLE_DEVICE_INFO_SERVICE_UUID = '0000180a-0000-1000-8000-00805f9b34fb';

export type BodySensorLocationLabel =
  | 'other'
  | 'chest'
  | 'wrist'
  | 'finger'
  | 'hand'
  | 'ear_lobe'
  | 'foot'
  | 'unknown';

const BODY_SENSOR_LOCATIONS: Record<number, BodySensorLocationLabel> = {
  0: 'other',
  1: 'chest',
  2: 'wrist',
  3: 'finger',
  4: 'hand',
  5: 'ear_lobe',
  6: 'foot',
};

export interface ParsedHeartRateMeasurement {
  bpm: number;
  isPhysiologicalBpm: boolean;
  sensorContactSupported: boolean;
  sensorContactDetected: boolean;
  energyExpendedKj?: number;
  rrIntervalsMs: number[];
  /** True only when >= 2 valid RR intervals were actually supplied by the sensor. */
  hasValidRrIntervals: boolean;
  dataQuality: DataQuality;
}

const MIN_PHYSIOLOGICAL_BPM = 25;
const MAX_PHYSIOLOGICAL_BPM = 250;

function toDataView(input: DataView | Uint8Array | ArrayBuffer): DataView {
  if (input instanceof DataView) return input;
  if (input instanceof Uint8Array) {
    return new DataView(input.buffer, input.byteOffset, input.byteLength);
  }
  return new DataView(input);
}

/**
 * Pure Bluetooth SIG GATT 0x2A37 Heart Rate BPM decoder (Phase 05 Step 2).
 * Decodes UINT8 and little-endian UINT16 heart rate values cleanly, returning `null`
 * for empty, truncated, or zero/non-finite packets.
 */
export function parseHeartRate(input: DataView | Uint8Array | ArrayBuffer): number | null {
  const data = toDataView(input);
  if (data.byteLength < 2) {
    return null;
  }

  const flags = data.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;

  if (is16Bit && data.byteLength < 3) {
    return null;
  }

  const bpm = is16Bit ? data.getUint16(1, true) : data.getUint8(1);

  if (!Number.isFinite(bpm) || bpm <= 0) {
    return null;
  }

  return bpm;
}

/**
 * Non-throwing full GATT 0x2A37 packet decoder with sensor contact, optional energy expended,
 * optional RR intervals (in ms), and physiological range metadata.
 * Never claims HRV can be calculated unless valid RR intervals are actually present.
 */
export function parseHeartRatePacket(
  input: DataView | Uint8Array | ArrayBuffer
): ParsedHeartRateMeasurement | null {
  const view = toDataView(input);
  const bpm = parseHeartRate(view);
  if (bpm === null) {
    return null;
  }

  const flags = view.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  const sensorContactDetected = (flags & 0x02) !== 0;
  const sensorContactSupported = (flags & 0x04) !== 0;
  const hasEnergyExpended = (flags & 0x08) !== 0;
  const hasRrIntervals = (flags & 0x10) !== 0;

  let offset = is16Bit ? 3 : 2;
  let energyExpendedKj: number | undefined;
  if (hasEnergyExpended) {
    if (view.byteLength < offset + 2) {
      return null;
    }
    energyExpendedKj = view.getUint16(offset, true);
    offset += 2;
  }

  const rrIntervalsMs: number[] = [];
  if (hasRrIntervals) {
    while (offset + 1 < view.byteLength) {
      const rawRr = view.getUint16(offset, true);
      offset += 2;
      if (rawRr > 0) {
        const ms = Math.round((rawRr / 1024) * 1000);
        if (ms >= 200 && ms <= 2500) {
          rrIntervalsMs.push(ms);
        }
      }
    }
  }

  const isPhysiologicalBpm = bpm >= MIN_PHYSIOLOGICAL_BPM && bpm <= MAX_PHYSIOLOGICAL_BPM;
  const dataQuality: DataQuality =
    !isPhysiologicalBpm || (sensorContactSupported && !sensorContactDetected)
      ? 'low_confidence'
      : 'verified';

  return {
    bpm,
    isPhysiologicalBpm,
    sensorContactSupported,
    sensorContactDetected,
    energyExpendedKj,
    rrIntervalsMs,
    hasValidRrIntervals: rrIntervalsMs.length >= 2,
    dataQuality,
  };
}

export function parseBodySensorLocation(input: number | DataView | Uint8Array | ArrayBuffer): BodySensorLocationLabel {
  let code: number;
  if (typeof input === 'number') {
    code = input;
  } else {
    const view = toDataView(input);
    if (view.byteLength < 1) return 'unknown';
    code = view.getUint8(0);
  }
  return BODY_SENSOR_LOCATIONS[code] ?? 'unknown';
}

export function parseBatteryLevel(input: number | DataView | Uint8Array | ArrayBuffer): number | null {
  let pct: number;
  if (typeof input === 'number') {
    pct = input;
  } else {
    const view = toDataView(input);
    if (view.byteLength < 1) return null;
    pct = view.getUint8(0);
  }
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
  return Math.round(pct);
}

/**
 * Class wrapper retained for Phase 03 compatibility — throws WearableError on malformed
 * or non-physiological live heart rate packets.
 */
export class HeartRateParser {
  static parse(input: DataView | Uint8Array | ArrayBuffer): ParsedHeartRateMeasurement {
    const parsed = parseHeartRatePacket(input);
    if (!parsed) {
      throw new WearableError(
        'INVALID_HEART_RATE_PAYLOAD',
        'Invalid or truncated Bluetooth GATT 0x2A37 heart rate measurement packet.'
      );
    }
    if (!parsed.isPhysiologicalBpm) {
      throw new WearableError(
        'INVALID_HEART_RATE_PAYLOAD',
        `Heart rate value ${parsed.bpm} BPM is outside physiological bounds (${MIN_PHYSIOLOGICAL_BPM}-${MAX_PHYSIOLOGICAL_BPM}).`
      );
    }
    return parsed;
  }
}
