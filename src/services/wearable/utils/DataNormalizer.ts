import { WearableError } from '../WearableErrorHandler';
import type { HealthMetric, HealthMetricType, RawHealthRecord } from '../WearableTypes';
import { TimezoneHandler } from './TimezoneHandler';

const PACKAGE_OR_SOURCE_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,127}$/;

const METRIC_LIMITS: Record<HealthMetricType, { min: number; max: number; defaultUnit: string }> = {
  steps: { min: 0, max: 250000, defaultUnit: 'count' },
  heart_rate: { min: 25, max: 250, defaultUnit: 'bpm' },
  resting_heart_rate: { min: 25, max: 160, defaultUnit: 'bpm' },
  hrv_rmssd: { min: 1, max: 400, defaultUnit: 'ms' },
  sleep_duration: { min: 1, max: 1440, defaultUnit: 'min' },
  sleep_stage: { min: 0, max: 1440, defaultUnit: 'min' },
  active_calories: { min: 0, max: 15000, defaultUnit: 'kcal' },
  total_calories: { min: 0, max: 20000, defaultUnit: 'kcal' },
  distance: { min: 0, max: 500000, defaultUnit: 'm' },
  weight: { min: 20, max: 350, defaultUnit: 'kg' },
  body_fat: { min: 2, max: 75, defaultUnit: '%' },
  oxygen_saturation: { min: 50, max: 100, defaultUnit: '%' },
  exercise_session: { min: 1, max: 1440, defaultUnit: 'min' },
};

export interface NormalizationBatchResult {
  metrics: HealthMetric[];
  rejectedCount: number;
  rejectionReasons: string[];
}

export class DataNormalizer {
  static isValidSourceApplication(sourceApp: unknown): sourceApp is string {
    if (typeof sourceApp !== 'string') return false;
    const trimmed = sourceApp.trim();
    if (!trimmed) return false;
    return PACKAGE_OR_SOURCE_PATTERN.test(trimmed);
  }

  static normalizeRecord(
    raw: RawHealthRecord,
    userId: string,
    lastSyncTimestamp: string
  ): HealthMetric {
    if (!userId || !userId.trim()) {
      throw new WearableError('INVALID_SOURCE_METADATA', 'userId is required to normalize a health metric.');
    }
    if (!DataNormalizer.isValidSourceApplication(raw.sourceApplication)) {
      throw new WearableError(
        'INVALID_SOURCE_METADATA',
        `Invalid sourceApplication metadata: "${String(raw.sourceApplication)}".`
      );
    }

    const limits = METRIC_LIMITS[raw.metricType];
    if (!limits) {
      throw new WearableError('INVALID_SOURCE_METADATA', `Unsupported metricType: "${String(raw.metricType)}".`);
    }

    if (typeof raw.value !== 'number' || !Number.isFinite(raw.value)) {
      throw new WearableError('INVALID_SOURCE_METADATA', `Non-numeric value for ${raw.metricType}.`);
    }

    const normalizedValue = DataNormalizer.normalizeUnitValue(raw.metricType, raw.value, raw.unit);
    if (normalizedValue.value < limits.min || normalizedValue.value > limits.max) {
      throw new WearableError(
        'INVALID_SOURCE_METADATA',
        `Metric ${raw.metricType} value ${normalizedValue.value} ${normalizedValue.unit} is outside valid bounds (${limits.min}-${limits.max}).`
      );
    }

    const { startUtc, endUtc } = TimezoneHandler.validateRange(raw.startTime, raw.endTime);
    const measurementTimestamp = TimezoneHandler.toUtcISO(raw.measurementTimestamp ?? raw.endTime);
    const syncedUtc = TimezoneHandler.toUtcISO(lastSyncTimestamp);

    return {
      metricType: raw.metricType,
      value: Math.round(normalizedValue.value * 100) / 100,
      unit: normalizedValue.unit,
      startTime: startUtc,
      endTime: endUtc,
      measurementTimestamp,
      sourceApplication: raw.sourceApplication.trim(),
      sourceDevice: raw.sourceDevice?.trim() || undefined,
      externalRecordId: raw.externalRecordId?.trim() || undefined,
      connectionMethod: raw.connectionMethod,
      lastSyncTimestamp: syncedUtc,
      userId: userId.trim(),
      dataQuality: raw.dataQuality ?? 'unknown',
      metadata: raw.metadata,
    };
  }

  static normalizeBatch(
    rawRecords: readonly RawHealthRecord[],
    userId: string,
    lastSyncTimestamp: string
  ): NormalizationBatchResult {
    const metrics: HealthMetric[] = [];
    const rejectionReasons: string[] = [];

    for (const raw of rawRecords) {
      try {
        metrics.push(DataNormalizer.normalizeRecord(raw, userId, lastSyncTimestamp));
      } catch (err) {
        rejectionReasons.push(err instanceof Error ? err.message : String(err));
      }
    }

    return {
      metrics,
      rejectedCount: rejectionReasons.length,
      rejectionReasons,
    };
  }

  private static normalizeUnitValue(
    metricType: HealthMetricType,
    value: number,
    unit: string
  ): { value: number; unit: string } {
    const cleanUnit = (unit || '').trim().toLowerCase();
    if (metricType === 'distance' && cleanUnit === 'km') {
      return { value: value * 1000, unit: 'm' };
    }
    if (metricType === 'weight' && (cleanUnit === 'lb' || cleanUnit === 'lbs')) {
      return { value: value * 0.45359237, unit: 'kg' };
    }
    if ((metricType === 'sleep_duration' || metricType === 'sleep_stage' || metricType === 'exercise_session') && cleanUnit === 's') {
      return { value: value / 60, unit: 'min' };
    }
    if ((metricType === 'active_calories' || metricType === 'total_calories') && cleanUnit === 'cal') {
      return { value: value / 1000, unit: 'kcal' };
    }
    return {
      value,
      unit: cleanUnit || METRIC_LIMITS[metricType].defaultUnit,
    };
  }
}
