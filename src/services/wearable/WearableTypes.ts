/**
 * COACH SAITAMA — Unified Multi-Brand Wearable Architecture Types (Phase 03)
 *
 * Supports: Garmin, Huawei, Samsung, Amazfit, COROS, and Generic BLE HRM.
 * Strict separation of authorization, source availability, BLE connection,
 * live streaming, and vendor account authorization (NO single global isConnected).
 */

export type WearableBrand =
  | 'garmin'
  | 'huawei'
  | 'samsung'
  | 'amazfit'
  | 'coros'
  | 'generic';

export type ConnectionMethod =
  | 'health_connect'
  | 'bluetooth_le'
  | 'vendor_sdk'
  | 'wear_os'
  | 'vendor_cloud';

export type ConnectionStatus =
  | 'disconnected'
  | 'scanning'
  | 'connecting'
  | 'connected'
  | 'waiting_for_data'
  | 'live'
  | 'syncing'
  | 'permission_denied'
  | 'unsupported'
  | 'unavailable'
  | 'connection_lost'
  | 'reconnecting'
  | 'error';

export type CapabilityStatus =
  | 'unknown'
  | 'supported'
  | 'unsupported'
  | 'missing_permission'
  | 'unavailable'
  | 'requires_setup';

export interface WearableCapabilities {
  steps: boolean;
  heartRateHistory: boolean;
  liveHeartRate: boolean;
  sleep: boolean;
  sleepStages: boolean;
  activeCalories: boolean;
  totalCalories: boolean;
  distance: boolean;
  weight: boolean;
  bodyFat: boolean;
  hrv: boolean;
  oxygenSaturation: boolean;
}

export type CapabilityKey = keyof WearableCapabilities;

export interface CapabilityDetail {
  status: CapabilityStatus;
  reason?: string;
  requiredPermission?: string;
  via?: ConnectionMethod;
}

export type DetailedWearableCapabilities = Record<CapabilityKey, CapabilityDetail>;

export type BrandVerificationLevel =
  | 'verified_package_origin'
  | 'verified_ble_manufacturer'
  | 'unverified_name_only'
  | 'unknown';

export interface WearableDevice {
  id: string;
  name: string;
  brand: WearableBrand;
  model?: string;
  connectionMethod: ConnectionMethod;
  status: ConnectionStatus;
  lastSyncAt?: string;
  lastMeasurementAt?: string;
  brandVerification?: BrandVerificationLevel;
  sourcePackage?: string;
  batteryPercent?: number;
}

export type HealthMetricType =
  | 'steps'
  | 'heart_rate'
  | 'resting_heart_rate'
  | 'hrv_rmssd'
  | 'sleep_duration'
  | 'sleep_stage'
  | 'active_calories'
  | 'total_calories'
  | 'distance'
  | 'weight'
  | 'body_fat'
  | 'oxygen_saturation'
  | 'exercise_session';

export type DataQuality = 'verified' | 'estimated' | 'low_confidence' | 'unknown';

export interface HealthMetric {
  metricType: HealthMetricType;
  value: number;
  unit: string;
  startTime: string;
  endTime: string;
  measurementTimestamp: string;
  sourceApplication: string;
  sourceDevice?: string;
  externalRecordId?: string;
  connectionMethod: ConnectionMethod;
  lastSyncTimestamp: string;
  userId: string;
  dataQuality?: DataQuality;
  metadata?: Record<string, string | number | boolean>;
}

export interface LiveHeartRateSample {
  bpm: number;
  timestampISO: string;
  deviceId: string;
  deviceName: string;
  brand: WearableBrand;
  sensorContactDetected?: boolean;
  sensorContactSupported?: boolean;
  energyExpendedKj?: number;
  rrIntervalsMs?: number[];
  dataQuality: DataQuality;
}

export type HealthConnectAuthorizationState =
  | 'unknown'
  | 'authorized'
  | 'partial'
  | 'denied'
  | 'unavailable'
  | 'unsupported';

export type HealthDataSourceAvailabilityState =
  | 'unknown'
  | 'available'
  | 'no_data_yet'
  | 'source_not_detected'
  | 'unavailable';

export type LiveHeartRateStreamingState =
  | 'idle'
  | 'waiting_for_data'
  | 'live'
  | 'unsupported'
  | 'unavailable'
  | 'error';

export type VendorAccountAuthorizationState =
  | 'not_applicable'
  | 'not_configured'
  | 'requires_setup'
  | 'authorized'
  | 'denied'
  | 'expired';

/**
 * Separated 5-dimension connection status snapshot.
 * Deliberately avoids a single global `isConnected` boolean.
 */
export interface WearableStatusDimensions {
  healthConnectAuthorization: HealthConnectAuthorizationState;
  healthDataSourceAvailability: HealthDataSourceAvailabilityState;
  bluetoothDeviceConnection: ConnectionStatus;
  liveHeartRateStreaming: LiveHeartRateStreamingState;
  vendorAccountAuthorization: VendorAccountAuthorizationState;
}

export interface PermissionCheckResult {
  healthConnect: {
    state: HealthConnectAuthorizationState;
    granted: string[];
    missing: string[];
  };
  bluetooth: {
    granted: boolean;
    required: string[];
    missing: string[];
  };
  vendorAccount: {
    state: VendorAccountAuthorizationState;
    reason?: string;
  };
}

export interface HealthDataQuery {
  userId: string;
  startTime: string;
  endTime: string;
  metricTypes?: HealthMetricType[];
}

export interface WearableSyncResult {
  ok: boolean;
  brand: WearableBrand;
  connectionMethod: ConnectionMethod;
  status: ConnectionStatus;
  metrics: HealthMetric[];
  syncedAt?: string;
  sourceApplicationsDetected: string[];
  reason?: string;
  errorCode?: WearableErrorCode;
}

export interface LiveHeartRateStartResult {
  ok: boolean;
  status: ConnectionStatus;
  streamingState: LiveHeartRateStreamingState;
  reason?: string;
  errorCode?: WearableErrorCode;
}

export type CompatibilityBadgeStatus =
  | 'IMPLEMENTED'
  | 'VERIFIED ON DEVICE'
  | 'REQUIRES DEVICE TEST'
  | 'REQUIRES VENDOR APPROVAL'
  | 'MODEL DEPENDENT'
  | 'UNSUPPORTED'
  | 'BLOCKED';

export interface SetupInstructionStep {
  order: number;
  title: string;
  detail: string;
}

export interface SetupFallbackOption {
  id: string;
  label: string;
  description: string;
}

export interface SetupInstructionSet {
  brand: WearableBrand;
  displayName?: string;
  companionAppName?: string;
  companionAppPackage?: string;
  minAndroidVersionForHistory?: number;
  historyPath: string;
  liveHeartRatePath: string;
  caveats: string[];
  warnings?: string[];
  /** Combined primary steps (kept for backward compatibility) */
  steps: SetupInstructionStep[];
  /** Structured history sync wizard steps */
  syncSteps?: SetupInstructionStep[];
  /** Structured live BLE / companion heart rate wizard steps */
  liveHeartRateSteps?: SetupInstructionStep[];
  /** Actionable fallback options when a watch model/version is incompatible */
  fallbackOptions?: SetupFallbackOption[];
  /** Verified official vendor documentation URLs */
  officialDocs?: readonly string[];
  vendorApprovalStatus?: 'NOT_REQUIRED' | 'REQUIRES_VENDOR_APPROVAL' | 'APPROVED';
}

export interface ConnectOptions {
  userId?: string;
  preferredMethod?: ConnectionMethod;
  deviceId?: string;
}

export interface WearableProvider {
  readonly brand: WearableBrand;
  readonly displayName: string;
  readonly supportedMethods: readonly ConnectionMethod[];

  isAvailable(): Promise<{
    available: boolean;
    status: ConnectionStatus;
    dimensions: WearableStatusDimensions;
    reason?: string;
  }>;

  getCapabilities(): Promise<{
    summary: WearableCapabilities;
    detailed: DetailedWearableCapabilities;
  }>;

  checkPermissions(): Promise<PermissionCheckResult>;
  requestPermissions(scope?: 'health_connect' | 'bluetooth_le' | 'all'): Promise<PermissionCheckResult>;

  connect(options?: ConnectOptions): Promise<{
    ok: boolean;
    status: ConnectionStatus;
    device?: WearableDevice;
    dimensions: WearableStatusDimensions;
    reason?: string;
    errorCode?: WearableErrorCode;
  }>;

  disconnect(): Promise<{
    ok: boolean;
    status: ConnectionStatus;
    dimensions: WearableStatusDimensions;
  }>;

  sync(query: HealthDataQuery): Promise<WearableSyncResult>;

  getConnectionStatus(): {
    status: ConnectionStatus;
    dimensions: WearableStatusDimensions;
    activeDevice?: WearableDevice;
  };

  getLastSync(): string | null;

  getHealthData(query: HealthDataQuery): Promise<HealthMetric[]>;

  startLiveHeartRate(
    onSample: (sample: LiveHeartRateSample) => void,
    options?: { deviceId?: string }
  ): Promise<LiveHeartRateStartResult>;

  stopLiveHeartRate(): Promise<void>;

  getSetupInstructions(lang?: 'id' | 'en'): SetupInstructionSet;
}

/**
 * Contract describing official Huawei Health Kit governance & build requirements.
 * Never embeds fake credentials or client secrets inside the APK.
 */
export interface HuaweiHealthKitRequirements {
  readonly approvalStatus: 'REQUIRES_VENDOR_APPROVAL' | 'APPROVED';
  readonly requiresHuaweiDeveloperAccount: true;
  readonly requiresHealthServiceKitApproval: true;
  readonly requiresAppGalleryConnect: true;
  readonly requiresSigningCertificateSha256Fingerprint: true;
  readonly clientSecretAllowedInApk: false;
  readonly requiredOAuthScopes: readonly string[];
  readonly officialDocsUrl: string;
}

/**
 * Future Wear OS Health Services capability descriptor (interface only — no Wear OS module created now).
 */
export interface WearOSHealthServicesBridge {
  isExerciseHeartRateSupported(): Promise<boolean>;
  isPassiveMonitoringSupported(): Promise<boolean>;
  getHealthServicesVersion?(): Promise<string | null>;
}

/**
 * Future Wear OS Wearable Data Layer message/channel contract (interface only — no Wear OS module created now).
 */
export interface WearOSDataLayerBridge {
  readonly capabilityName: string;
  readonly heartRateMessagePath: string;
  getConnectedWatchNodes(): Promise<Array<{ nodeId: string; displayName: string; isNearby: boolean }>>;
  sendControlCommand(nodeId: string, command: 'start_hr' | 'stop_hr'): Promise<boolean>;
  subscribeHeartRateMessages(onMessage: (nodeId: string, bpm: number, timestampMs: number) => void): () => void;
}

/**
 * Extension point for a future Wear OS companion app (e.g., Samsung Galaxy Watch
 * real-time HR streaming over Wear OS Health Services + Wearable Data Layer)
 * without creating a Wear OS Android module in the current scope.
 */
export interface WearOSCompanionExtensionPoint {
  readonly id: string;
  readonly supportedBrands: readonly WearableBrand[];
  readonly healthServices?: WearOSHealthServicesBridge;
  readonly dataLayer?: WearOSDataLayerBridge;
  isCompanionInstalled(): Promise<boolean>;
  startLiveHeartRateStream(
    onSample: (sample: LiveHeartRateSample) => void
  ): Promise<LiveHeartRateStartResult>;
  stopLiveHeartRateStream(): Promise<void>;
}

export type WearableErrorCode =
  | 'UNSUPPORTED_PLATFORM'
  | 'UNTRUSTED_ORIGIN'
  | 'HEALTH_CONNECT_UNAVAILABLE'
  | 'HEALTH_CONNECT_PERMISSION_DENIED'
  | 'HEALTH_SOURCE_NOT_DETECTED'
  | 'BLE_UNSUPPORTED'
  | 'BLE_DISABLED'
  | 'BLE_PERMISSION_DENIED'
  | 'BLE_DEVICE_NOT_FOUND'
  | 'BLE_HEART_RATE_SERVICE_MISSING'
  | 'BLE_CHARACTERISTIC_UNSUPPORTED'
  | 'BLE_CONNECTION_FAILED'
  | 'BLE_CONNECTION_TIMEOUT'
  | 'BLE_FIRST_MEASUREMENT_TIMEOUT'
  | 'BLE_SCAN_CANCELLED'
  | 'BLE_DISCONNECTED'
  | 'VENDOR_SDK_NOT_CONFIGURED'
  | 'WEAR_OS_COMPANION_REQUIRED'
  | 'INVALID_SOURCE_METADATA'
  | 'INVALID_TIME_RANGE'
  | 'INVALID_HEART_RATE_PAYLOAD'
  | 'INVALID_STATE_TRANSITION'
  | 'SYNC_FAILED'
  | 'UNKNOWN_ERROR';

export interface ScannedBleDevice {
  id: string;
  name: string;
  rssi: number | null;
  hasHeartRateService: boolean;
  manufacturerCompanyId?: number;
  manufacturerName?: string;
  brand: WearableBrand;
  brandVerification: BrandVerificationLevel;
  lastSeenMs: number;
}

export interface BleConnectionConfig {
  scanTimeoutMs: number;
  connectionTimeoutMs: number;
  firstMeasurementTimeoutMs: number;
  staleHeartRateThresholdMs: number;
  reconnectDelaysMs: readonly number[];
  duplicatePacketWindowMs: number;
}

export const DEFAULT_BLE_CONNECTION_CONFIG: BleConnectionConfig = {
  scanTimeoutMs: 15_000,
  connectionTimeoutMs: 15_000,
  firstMeasurementTimeoutMs: 15_000,
  staleHeartRateThresholdMs: 10_000,
  reconnectDelaysMs: [2_000, 5_000, 10_000, 20_000],
  duplicatePacketWindowMs: 150,
};

/**
 * Typed snapshot returned by Android MainActivity.AndroidBridge.getWearableCapabilities().
 */
export interface NativeAndroidWearableCapabilities {
  platform?: string;
  sdkInt?: number;
  trustedOrigin: boolean;
  googleServicesAvailable?: boolean;
  error?: string;
  ble?: {
    hardwareSupported: boolean;
    adapterEnabled: boolean;
    permissionsGranted: boolean;
    requiredPermissions: string[];
    missingPermissions: string[];
  };
  healthConnect?: {
    status: string;
    providerAvailable: boolean;
    providerVersionCode?: number;
    platformApiSupported: boolean;
    garminHealthConnectSupported?: boolean;
    privacyPolicyUrl?: string;
    declaredPermissions: string[];
    missingPermissions: string[];
    grantedCount: number;
    totalCount: number;
  };
}

export interface NativeAndroidBridge {
  getWearableCapabilities?: () => string;
  requestBlePermissions?: () => void;
  requestHealthConnectPermissions?: () => void;
  requestHealthConnectPermissionsForMetrics?: (metricsCsv: string) => void;
  hcInvokeAsync?: (requestId: string, action: string, payloadJson: string) => void;
  openHealthConnectSettings?: () => void;
  openHealthPrivacyPolicy?: () => void;
  // Phase 05 native Android BLE GATT bridge (replaces navigator.bluetooth in Android WebView)
  bleRequestEnable?: () => void;
  bleStartScan?: (unfilteredFallback: boolean, timeoutMs: number) => void;
  bleStopScan?: () => void;
  bleConnect?: (deviceAddress: string) => void;
  bleStopNotifications?: () => void;
  bleDisconnect?: () => void;
  // Legacy optional hooks
  startBleHeartRateScan?: () => void;
  stopBleHeartRateScan?: () => void;
  connectBleHeartRateDevice?: (deviceId: string) => void;
  disconnectBleHeartRateDevice?: () => void;
  readHealthConnectRecords?: (requestJson: string) => string;
  listHealthConnectDataOrigins?: () => string;
}

export interface BleDeviceDescriptor {
  id: string;
  name?: string;
  rssi?: number | null;
  hasHeartRateService: boolean;
  hasNotifyCharacteristic?: boolean;
  manufacturerCompanyId?: number;
  manufacturerName?: string;
  modelNumber?: string;
}

export interface RawHealthRecord {
  metricType: HealthMetricType;
  value: number;
  unit: string;
  startTime: string;
  endTime: string;
  measurementTimestamp?: string;
  sourceApplication: string;
  sourceDevice?: string;
  externalRecordId?: string;
  connectionMethod: ConnectionMethod;
  dataQuality?: DataQuality;
  metadata?: Record<string, string | number | boolean>;
}
