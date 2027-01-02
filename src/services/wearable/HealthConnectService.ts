import {
  type AggregationWindowPreset,
  HealthConnectAggregator,
  type HealthMetricsSnapshot,
  type NativeAggregatePayload,
} from './HealthConnectAggregator';
import {
  HealthConnectSourceRegistry,
  type HealthSourceClassification,
} from './HealthConnectSourceRegistry';
import { DataNormalizer } from './utils/DataNormalizer';
import { TimezoneHandler } from './utils/TimezoneHandler';
import { WearableError } from './WearableErrorHandler';
import {
  getWindowAndroidBridge,
  HEALTH_CONNECT_PERMISSION_MAP,
  type WearablePermissions,
} from './WearablePermissions';
import type {
  HealthConnectAuthorizationState,
  HealthDataQuery,
  HealthDataSourceAvailabilityState,
  HealthMetric,
  HealthMetricType,
  NativeAndroidBridge,
  RawHealthRecord,
} from './WearableTypes';

export type HealthFeaturePermissionGroup =
  | 'activity'
  | 'heart_rate'
  | 'sleep'
  | 'body'
  | 'recovery'
  | 'oxygen';

export const FEATURE_PERMISSION_METRICS: Record<HealthFeaturePermissionGroup, readonly HealthMetricType[]> = {
  activity: ['steps', 'active_calories', 'total_calories', 'distance', 'exercise_session'],
  heart_rate: ['heart_rate', 'resting_heart_rate'],
  sleep: ['sleep_duration', 'sleep_stage'],
  body: ['weight', 'body_fat'],
  recovery: ['hrv_rmssd', 'resting_heart_rate', 'sleep_duration'],
  oxygen: ['oxygen_saturation'],
};

export type HealthConnectAvailabilityStatus =
  | 'available'
  | 'install_required'
  | 'update_required'
  | 'requires_androidx_bridge'
  | 'unsupported_os'
  | 'unsupported_device'
  | 'web_unavailable';

export interface HealthConnectAvailabilityReport {
  available: boolean;
  status: HealthConnectAvailabilityStatus;
  androidSdkInt: number | null;
  googleServicesAvailable: boolean | null;
  providerInstalled: boolean;
  providerVersionCode: number | null;
  garminRequiresAndroid14: true;
  garminHealthConnectSupported: boolean;
  garminNoticeId: string;
  garminNoticeEn: string;
  authorizationState: HealthConnectAuthorizationState;
  permissionsByMetric: Record<string, 'granted' | 'missing' | 'unavailable'>;
  missingPermissions: string[];
  workoutsUnaffected: true;
  requiresPhysicalDevice: boolean;
  reason?: string;
}

export interface HealthConnectTransport {
  listDetectedDataOrigins(): Promise<string[]>;
  readRecords(query: {
    startTime: string;
    endTime: string;
    metricTypes?: HealthDataQuery['metricTypes'];
    sourcePackages?: readonly string[];
  }): Promise<RawHealthRecord[]>;
  aggregate?(query: {
    startTime: string;
    endTime: string;
    sourcePackages?: readonly string[];
  }): Promise<NativeAggregatePayload | null>;
}

interface HcAsyncResponseEventDetail {
  requestId: string;
  payload: Record<string, unknown>;
}

export class NativeBridgeHealthConnectTransport implements HealthConnectTransport {
  private readonly bridgeProvider: () => NativeAndroidBridge | null;
  private readonly timeoutMs: number;
  private seq = 0;

  constructor(
    bridgeProvider: () => NativeAndroidBridge | null = getWindowAndroidBridge,
    timeoutMs = 15_000
  ) {
    this.bridgeProvider = bridgeProvider;
    this.timeoutMs = timeoutMs;
  }

  async listDetectedDataOrigins(): Promise<string[]> {
    const bridge = this.bridgeProvider();
    if (!bridge) return [];

    if (typeof bridge.hcInvokeAsync === 'function' && typeof window !== 'undefined') {
      const resp = await this.invokeAsync(bridge, 'list_origins', {});
      const origins = resp?.origins;
      if (!Array.isArray(origins)) return [];
      return origins.filter((item): item is string => DataNormalizer.isValidSourceApplication(item));
    }

    if (typeof bridge.listHealthConnectDataOrigins === 'function') {
      try {
        const parsed = JSON.parse(bridge.listHealthConnectDataOrigins()) as unknown;
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((item): item is string => DataNormalizer.isValidSourceApplication(item));
      } catch {
        return [];
      }
    }

    return [];
  }

  async readRecords(query: {
    startTime: string;
    endTime: string;
    metricTypes?: HealthDataQuery['metricTypes'];
    sourcePackages?: readonly string[];
  }): Promise<RawHealthRecord[]> {
    const bridge = this.bridgeProvider();
    if (!bridge) return [];

    if (typeof bridge.hcInvokeAsync === 'function' && typeof window !== 'undefined') {
      const resp = await this.invokeAsync(bridge, 'read_records', query);
      if (resp && resp.ok === false) {
        const errCode = typeof resp.errorCode === 'string' ? resp.errorCode : 'SYNC_FAILED';
        throw new WearableError(
          errCode === 'HEALTH_CONNECT_UNAVAILABLE' ? 'HEALTH_CONNECT_UNAVAILABLE' : 'SYNC_FAILED',
          `Native Health Connect read failed (${errCode}).`
        );
      }
      const records = resp?.records;
      return Array.isArray(records) ? (records as RawHealthRecord[]) : [];
    }

    if (typeof bridge.readHealthConnectRecords === 'function') {
      try {
        const parsed = JSON.parse(bridge.readHealthConnectRecords(JSON.stringify(query))) as unknown;
        return Array.isArray(parsed) ? (parsed as RawHealthRecord[]) : [];
      } catch {
        return [];
      }
    }

    return [];
  }

  async aggregate(query: {
    startTime: string;
    endTime: string;
    sourcePackages?: readonly string[];
  }): Promise<NativeAggregatePayload | null> {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.hcInvokeAsync !== 'function' || typeof window === 'undefined') {
      return null;
    }
    const resp = await this.invokeAsync(bridge, 'aggregate', query);
    if (!resp || resp.ok !== true || !resp.metrics || typeof resp.metrics !== 'object') {
      return null;
    }
    const m = resp.metrics as Record<string, unknown>;
    const toNumOrNull = (v: unknown): number | null =>
      typeof v === 'number' && Number.isFinite(v) ? v : null;
    const origins = Array.isArray(resp.dataOrigins)
      ? resp.dataOrigins.filter((p): p is string => DataNormalizer.isValidSourceApplication(p))
      : [];

    return {
      stepsTotal: toNumOrNull(m.stepsTotal),
      activeCaloriesKcal: toNumOrNull(m.activeCaloriesKcal),
      totalCaloriesKcal: toNumOrNull(m.totalCaloriesKcal),
      distanceMeters: toNumOrNull(m.distanceMeters),
      heartRateAvgBpm: toNumOrNull(m.heartRateAvgBpm),
      heartRateMinBpm: toNumOrNull(m.heartRateMinBpm),
      heartRateMaxBpm: toNumOrNull(m.heartRateMaxBpm),
      sleepDurationMinutes: toNumOrNull(m.sleepDurationMinutes),
      dataOrigins: origins,
    };
  }

  private invokeAsync(
    bridge: NativeAndroidBridge,
    action: string,
    payload: unknown
  ): Promise<Record<string, unknown> | null> {
    return new Promise((resolve, reject) => {
      const requestId = `hc_${Date.now()}_${++this.seq}`;
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('saitama:hc-response', handler as EventListener);
        reject(new WearableError('SYNC_FAILED', `Health Connect native call "${action}" timed out.`));
      }, this.timeoutMs);

      const handler = (ev: CustomEvent<HcAsyncResponseEventDetail>) => {
        if (settled || !ev.detail || ev.detail.requestId !== requestId) return;
        settled = true;
        clearTimeout(timer);
        window.removeEventListener('saitama:hc-response', handler as EventListener);
        resolve(ev.detail.payload ?? null);
      };

      window.addEventListener('saitama:hc-response', handler as EventListener);
      try {
        bridge.hcInvokeAsync?.(requestId, action, JSON.stringify(payload ?? {}));
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          window.removeEventListener('saitama:hc-response', handler as EventListener);
          reject(err);
        }
      }
    });
  }
}

export interface HealthConnectSourceCheck {
  authorization: HealthConnectAuthorizationState;
  sourceAvailability: HealthDataSourceAvailabilityState;
  detectedPackages: string[];
  matchedPackages: string[];
  reason?: string;
}

export class HealthConnectService {
  private readonly permissions: WearablePermissions;
  private readonly transport: HealthConnectTransport;
  public readonly sourceRegistry: HealthConnectSourceRegistry;

  constructor(
    permissions: WearablePermissions,
    transport?: HealthConnectTransport,
    sourceRegistry?: HealthConnectSourceRegistry
  ) {
    this.permissions = permissions;
    this.transport = transport ?? new NativeBridgeHealthConnectTransport();
    this.sourceRegistry = sourceRegistry ?? new HealthConnectSourceRegistry();
  }

  /**
   * Step 1 — Comprehensive Health Connect Availability Check.
   * Explicitly distinguishes Android version, install requirement, provider update requirement,
   * unsupported device, Google Play Services availability, Garmin Android 14+ requirement,
   * and missing per-metric permissions. Workouts remain 100% functional if unavailable.
   */
  checkAvailability(): HealthConnectAvailabilityReport {
    const nativeCaps = this.permissions.getNativeCapabilities();
    const perm = this.permissions.check();
    const metricPermEntries = Object.entries(HEALTH_CONNECT_PERMISSION_MAP);

    const garminNoticeId = 'Integrasi Garmin Connect ke Health Connect membutuhkan Android 14 atau lebih baru.';
    const garminNoticeEn = 'Garmin Connect to Health Connect integration requires Android 14 (API 34) or newer.';

    if (!nativeCaps) {
      const permissionsByMetric: Record<string, 'granted' | 'missing' | 'unavailable'> = {};
      for (const [k] of metricPermEntries) {
        permissionsByMetric[k] = 'unavailable';
      }
      return {
        available: false,
        status: 'web_unavailable',
        androidSdkInt: null,
        googleServicesAvailable: null,
        providerInstalled: false,
        providerVersionCode: null,
        garminRequiresAndroid14: true,
        garminHealthConnectSupported: false,
        garminNoticeId,
        garminNoticeEn,
        authorizationState: 'unsupported',
        permissionsByMetric,
        missingPermissions: perm.healthConnect.missing,
        workoutsUnaffected: true,
        requiresPhysicalDevice: true,
        reason: 'Android Health Connect is only available inside the Android APK on physical Android devices.',
      };
    }

    const sdkInt = typeof nativeCaps.sdkInt === 'number' ? nativeCaps.sdkInt : null;
    const hc = nativeCaps.healthConnect;
    const rawStatus = hc?.status ?? 'unavailable_platform_service';

    let status: HealthConnectAvailabilityStatus;
    let reason: string | undefined;

    if (rawStatus === 'available_platform_api34') {
      status = 'available';
    } else if (rawStatus === 'provider_not_installed') {
      status = 'install_required';
      reason = 'Health Connect app (com.google.android.apps.healthdata) needs to be installed from Google Play.';
    } else if (rawStatus === 'provider_update_required') {
      status = 'update_required';
      reason = 'Health Connect provider is outdated and must be updated before syncing.';
    } else if (rawStatus === 'provider_installed_requires_androidx_client') {
      status = 'requires_androidx_bridge';
      reason = 'Android 9–13 detected: Health Connect APK is installed, but direct platform reads require Android 14+ or an AndroidX client build.';
    } else if (rawStatus === 'unsupported_android_version' || (sdkInt !== null && sdkInt < 28)) {
      status = 'unsupported_os';
      reason = 'Android Health Connect requires Android 9 (API 28) or higher (Android 14+ recommended).';
    } else {
      status = 'unsupported_device';
      reason = 'Health Connect system service is unavailable on this device.';
    }

    const permissionsByMetric: Record<string, 'granted' | 'missing' | 'unavailable'> = {};
    for (const [metricKey, permName] of metricPermEntries) {
      if (status !== 'available') {
        permissionsByMetric[metricKey] = 'unavailable';
      } else {
        permissionsByMetric[metricKey] = perm.healthConnect.granted.includes(permName)
          ? 'granted'
          : 'missing';
      }
    }

    return {
      available: status === 'available',
      status,
      androidSdkInt: sdkInt,
      googleServicesAvailable:
        typeof nativeCaps.googleServicesAvailable === 'boolean'
          ? nativeCaps.googleServicesAvailable
          : null,
      providerInstalled: Boolean(hc?.providerAvailable),
      providerVersionCode:
        typeof hc?.providerVersionCode === 'number' && hc.providerVersionCode >= 0
          ? hc.providerVersionCode
          : null,
      garminRequiresAndroid14: true,
      garminHealthConnectSupported: sdkInt !== null ? sdkInt >= 34 : false,
      garminNoticeId,
      garminNoticeEn,
      authorizationState: perm.healthConnect.state,
      permissionsByMetric,
      missingPermissions: perm.healthConnect.missing,
      workoutsUnaffected: true,
      requiresPhysicalDevice: false,
      reason,
    };
  }

  getAuthorizationState(): {
    state: HealthConnectAuthorizationState;
    granted: string[];
    missing: string[];
  } {
    return this.permissions.check().healthConnect;
  }

  /**
   * Feature-scoped on-demand Health Connect permission request.
   * Requests ONLY the exact permissions required by the feature being used.
   */
  async requestPermissionsForFeature(feature: HealthFeaturePermissionGroup) {
    const metrics = FEATURE_PERMISSION_METRICS[feature];
    return this.permissions.requestForMetrics(metrics);
  }

  async detectAndClassifySources(): Promise<HealthSourceClassification[]> {
    const auth = this.getAuthorizationState();
    if (auth.state !== 'authorized' && auth.state !== 'partial') {
      return [];
    }
    const rawOrigins = await this.transport.listDetectedDataOrigins();
    return HealthConnectSourceRegistry.classifyAll(rawOrigins);
  }

  /**
   * Checks whether ANY verified data origin matching the brand's packages
   * actually exists in Health Connect.
   */
  async inspectBrandSourceAvailability(
    expectedPackages: readonly string[]
  ): Promise<HealthConnectSourceCheck> {
    const auth = this.getAuthorizationState();
    if (auth.state === 'unsupported' || auth.state === 'unavailable') {
      return {
        authorization: auth.state,
        sourceAvailability: 'unavailable',
        detectedPackages: [],
        matchedPackages: [],
        reason: 'Android Health Connect is unavailable on this device or OS version.',
      };
    }

    if (auth.state === 'denied' || auth.state === 'unknown') {
      return {
        authorization: auth.state,
        sourceAvailability: 'unknown',
        detectedPackages: [],
        matchedPackages: [],
        reason: 'Health Connect permissions must be granted before source origins can be verified.',
      };
    }

    const rawOrigins = await this.transport.listDetectedDataOrigins();
    const validOrigins = rawOrigins
      .filter((pkg) => DataNormalizer.isValidSourceApplication(pkg))
      .map((pkg) => pkg.trim().toLowerCase());

    const expectedLower = new Set(expectedPackages.map((p) => p.toLowerCase()));
    const matchedPackages = validOrigins.filter((pkg) => expectedLower.has(pkg));

    if (validOrigins.length === 0) {
      return {
        authorization: auth.state,
        sourceAvailability: 'no_data_yet',
        detectedPackages: [],
        matchedPackages: [],
        reason: 'Health Connect is authorized, but no data origins have written records yet.',
      };
    }

    if (matchedPackages.length === 0) {
      return {
        authorization: auth.state,
        sourceAvailability: 'source_not_detected',
        detectedPackages: validOrigins,
        matchedPackages: [],
        reason: 'Health Connect contains data from other apps, but none from this brand yet.',
      };
    }

    return {
      authorization: auth.state,
      sourceAvailability: 'available',
      detectedPackages: validOrigins,
      matchedPackages,
    };
  }

  async readBrandMetrics(
    query: HealthDataQuery,
    expectedPackages: readonly string[]
  ): Promise<{
    metrics: HealthMetric[];
    detectedSources: string[];
    rejectedCount: number;
  }> {
    const { startUtc, endUtc } = TimezoneHandler.validateRange(query.startTime, query.endTime);
    const auth = this.getAuthorizationState();

    if (auth.state === 'unsupported' || auth.state === 'unavailable') {
      throw new WearableError(
        'HEALTH_CONNECT_UNAVAILABLE',
        'Android Health Connect is not available on this device.'
      );
    }

    if (auth.state === 'denied' || auth.state === 'unknown') {
      throw new WearableError(
        'HEALTH_CONNECT_PERMISSION_DENIED',
        'Android Health Connect permissions have not been granted.'
      );
    }

    const rawRecords = await this.transport.readRecords({
      startTime: startUtc,
      endTime: endUtc,
      metricTypes: query.metricTypes,
      sourcePackages: expectedPackages,
    });

    const expectedSet = new Set(expectedPackages.map((p) => p.toLowerCase()));
    const filteredRaw = rawRecords.filter((rec) => {
      if (!DataNormalizer.isValidSourceApplication(rec.sourceApplication)) {
        return false;
      }
      return expectedSet.has(rec.sourceApplication.trim().toLowerCase());
    });

    const syncTimestamp = new Date().toISOString();
    const batch = DataNormalizer.normalizeBatch(filteredRaw, query.userId, syncTimestamp);
    const detectedSources = Array.from(new Set(batch.metrics.map((m) => m.sourceApplication)));

    return {
      metrics: batch.metrics,
      detectedSources,
      rejectedCount: rawRecords.length - filteredRaw.length + batch.rejectedCount,
    };
  }

  /**
   * Step 3 & Step 4 — Reads & aggregates all 16 real Health Connect metrics for
   * Today / Yesterday / Last 7 Days / Last 30 Days in local timezone, applying
   * primary source preferences and official Health Connect aggregation where available.
   * NEVER falls back to mock values on error or empty records.
   */
  async readHealthMetricsSnapshot(options: {
    userId: string;
    preset: AggregationWindowPreset;
    timeZone?: string;
    referenceNow?: Date;
    metricTypes?: HealthMetricType[];
  }): Promise<HealthMetricsSnapshot> {
    const auth = this.getAuthorizationState();
    if (auth.state === 'unsupported' || auth.state === 'unavailable') {
      throw new WearableError(
        'HEALTH_CONNECT_UNAVAILABLE',
        'Android Health Connect is unavailable on this device.'
      );
    }
    if (auth.state === 'denied' || auth.state === 'unknown') {
      throw new WearableError(
        'HEALTH_CONNECT_PERMISSION_DENIED',
        'Android Health Connect permissions have not been granted.'
      );
    }

    const window = HealthConnectAggregator.buildLocalWindow(
      options.preset,
      options.referenceNow ?? new Date(),
      options.timeZone ?? TimezoneHandler.getLocalTimeZone()
    );

    // For sleep crossing midnight on `today`, extend record lookback 12 hours earlier
    // so a session starting at e.g. 22:30 yesterday and ending 06:30 today is captured cleanly.
    const readStartISO = new Date(Date.parse(window.startTime) - 12 * 3600_000).toISOString();

    const rawRecords = await this.transport.readRecords({
      startTime: readStartISO,
      endTime: window.endTime,
      metricTypes: options.metricTypes,
    });

    const syncTimestamp = new Date().toISOString();
    const batch = DataNormalizer.normalizeBatch(rawRecords, options.userId, syncTimestamp);

    // Keep records whose endTime falls inside the requested local window (allows midnight-crossing sleep ending today)
    const windowStartMs = Date.parse(window.startTime);
    const windowEndMs = Date.parse(window.endTime);
    const inWindow = batch.metrics.filter((m) => {
      const endMs = Date.parse(m.endTime);
      return endMs >= windowStartMs && endMs <= windowEndMs;
    });

    const preferredFiltered = this.sourceRegistry.filterMetricsByPrimarySource(options.userId, inWindow);

    // Use native Health Connect aggregate for cumulative metrics when user hasn't pinned competing per-metric sources
    const userPrimaryPrefs = this.sourceRegistry.getAllPrimarySourcesForUser(options.userId);
    const uniquePreferredPkgs = Array.from(new Set(Object.values(userPrimaryPrefs).filter(Boolean) as string[]));
    let nativeAgg: NativeAggregatePayload | null = null;
    if (typeof this.transport.aggregate === 'function' && uniquePreferredPkgs.length <= 1) {
      nativeAgg = await this.transport.aggregate({
        startTime: window.startTime,
        endTime: window.endTime,
        sourcePackages: uniquePreferredPkgs.length === 1 ? uniquePreferredPkgs : undefined,
      });
    }

    return HealthConnectAggregator.aggregate(window, preferredFiltered, nativeAgg);
  }
}
