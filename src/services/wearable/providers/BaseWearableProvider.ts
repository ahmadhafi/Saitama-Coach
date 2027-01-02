import type { BluetoothService } from '../BluetoothService';
import type { HealthConnectService } from '../HealthConnectService';
import { ConnectionStateMachine } from '../utils/ConnectionStateMachine';
import { WearableCapabilitiesHelper } from '../WearableCapabilities';
import { WearableErrorHandler } from '../WearableErrorHandler';
import { HEALTH_CONNECT_PERMISSION_MAP, type WearablePermissions } from '../WearablePermissions';
import type {
  CapabilityDetail,
  CapabilityKey,
  ConnectionMethod,
  ConnectionStatus,
  ConnectOptions,
  DetailedWearableCapabilities,
  HealthDataQuery,
  HealthMetric,
  LiveHeartRateSample,
  LiveHeartRateStartResult,
  PermissionCheckResult,
  SetupInstructionSet,
  VendorAccountAuthorizationState,
  WearableBrand,
  WearableCapabilities,
  WearableDevice,
  WearableProvider,
  WearableStatusDimensions,
  WearableSyncResult,
} from '../WearableTypes';

export interface ProviderDependencies {
  permissions: WearablePermissions;
  healthConnect: HealthConnectService;
  bluetooth: BluetoothService;
}

const HC_CAPABILITY_PERMISSIONS: ReadonlyArray<{ key: CapabilityKey; permission: string }> = [
  { key: 'steps', permission: HEALTH_CONNECT_PERMISSION_MAP.steps },
  { key: 'heartRateHistory', permission: HEALTH_CONNECT_PERMISSION_MAP.heartRateHistory },
  { key: 'sleep', permission: HEALTH_CONNECT_PERMISSION_MAP.sleep },
  { key: 'sleepStages', permission: HEALTH_CONNECT_PERMISSION_MAP.sleepStages },
  { key: 'activeCalories', permission: HEALTH_CONNECT_PERMISSION_MAP.activeCalories },
  { key: 'totalCalories', permission: HEALTH_CONNECT_PERMISSION_MAP.totalCalories },
  { key: 'distance', permission: HEALTH_CONNECT_PERMISSION_MAP.distance },
  { key: 'weight', permission: HEALTH_CONNECT_PERMISSION_MAP.weight },
  { key: 'bodyFat', permission: HEALTH_CONNECT_PERMISSION_MAP.bodyFat },
  { key: 'hrv', permission: HEALTH_CONNECT_PERMISSION_MAP.hrv },
  { key: 'oxygenSaturation', permission: HEALTH_CONNECT_PERMISSION_MAP.oxygenSaturation },
];

export abstract class BaseWearableProvider implements WearableProvider {
  public abstract readonly brand: WearableBrand;
  public abstract readonly displayName: string;
  public abstract readonly supportedMethods: readonly ConnectionMethod[];

  protected readonly deps: ProviderDependencies;
  protected readonly stateMachine = new ConnectionStateMachine('disconnected');
  protected lastSyncAt: string | null = null;
  protected activeDevice: WearableDevice | undefined;
  protected lastDimensions: WearableStatusDimensions;

  constructor(deps: ProviderDependencies) {
    this.deps = deps;
    this.lastDimensions = {
      healthConnectAuthorization: 'unknown',
      healthDataSourceAvailability: 'unknown',
      bluetoothDeviceConnection: 'disconnected',
      liveHeartRateStreaming: 'idle',
      vendorAccountAuthorization: 'not_applicable',
    };
  }

  protected abstract getExpectedHealthConnectPackages(): readonly string[];

  protected getVendorAccountAuthorizationState(): {
    state: VendorAccountAuthorizationState;
    reason?: string;
  } {
    return { state: 'not_applicable' };
  }

  protected supportsHealthConnectHistory(): boolean {
    return this.supportedMethods.includes('health_connect');
  }

  protected supportsBleLiveHeartRate(): boolean {
    return this.supportedMethods.includes('bluetooth_le');
  }

  protected async resolveHealthCapabilities(
    perm: PermissionCheckResult
  ): Promise<{
    details: Partial<Record<CapabilityKey, CapabilityDetail>>;
    sourceAvailability: WearableStatusDimensions['healthDataSourceAvailability'];
  }> {
    const details: Partial<Record<CapabilityKey, CapabilityDetail>> = {};

    if (!this.supportsHealthConnectHistory()) {
      for (const item of HC_CAPABILITY_PERMISSIONS) {
        details[item.key] = {
          status: 'unsupported',
          reason: `${this.displayName} does not provide historical metrics through Health Connect.`,
        };
      }
      details.oxygenSaturation = {
        status: 'unsupported',
        reason: 'SpO2 is not declared or read by Coach Saitama.',
      };
      return { details, sourceAvailability: 'unavailable' };
    }

    const sourceCheck = await this.deps.healthConnect.inspectBrandSourceAvailability(
      this.getExpectedHealthConnectPackages()
    );

    for (const item of HC_CAPABILITY_PERMISSIONS) {
      if (perm.healthConnect.state === 'unsupported') {
        details[item.key] = {
          status: 'unsupported',
          reason: 'Android Health Connect is unsupported on this platform/OS.',
          requiredPermission: item.permission,
          via: 'health_connect',
        };
      } else if (perm.healthConnect.state === 'unavailable') {
        details[item.key] = {
          status: 'unavailable',
          reason: 'Android Health Connect provider is not installed or unavailable.',
          requiredPermission: item.permission,
          via: 'health_connect',
        };
      } else if (!this.deps.permissions.hasHealthPermission(perm, item.permission)) {
        details[item.key] = {
          status: 'missing_permission',
          reason: `Health Connect permission ${item.permission} has not been granted.`,
          requiredPermission: item.permission,
          via: 'health_connect',
        };
      } else if (sourceCheck.sourceAvailability === 'available') {
        details[item.key] = {
          status: 'supported',
          via: 'health_connect',
        };
      } else if (
        sourceCheck.sourceAvailability === 'no_data_yet' ||
        sourceCheck.sourceAvailability === 'source_not_detected'
      ) {
        details[item.key] = {
          status: 'requires_setup',
          reason:
            sourceCheck.reason ??
            `Enable Health Connect sync inside ${this.displayName}'s companion app and record at least one sample.`,
          via: 'health_connect',
        };
      } else {
        details[item.key] = {
          status: 'unknown',
          reason: sourceCheck.reason ?? 'Health Connect data origin could not be verified.',
          via: 'health_connect',
        };
      }
    }

    return { details, sourceAvailability: sourceCheck.sourceAvailability };
  }

  protected resolveLiveHeartRateCapability(perm: PermissionCheckResult): CapabilityDetail {
    if (!this.supportsBleLiveHeartRate()) {
      return {
        status: 'unsupported',
        reason: `${this.displayName} does not support live BLE Heart Rate Service.`,
      };
    }

    const bleCap = this.deps.bluetooth.isBleCapable();
    if (!bleCap.supported) {
      return {
        status: 'unsupported',
        reason: bleCap.reason ?? 'Bluetooth Low Energy is unsupported in this runtime.',
        via: 'bluetooth_le',
      };
    }
    if (!bleCap.enabled) {
      return {
        status: 'unavailable',
        reason: bleCap.reason ?? 'Bluetooth adapter is disabled.',
        via: 'bluetooth_le',
      };
    }
    const nativeCaps = this.deps.permissions.getNativeCapabilities();
    if (nativeCaps && !perm.bluetooth.granted) {
      return {
        status: 'missing_permission',
        reason: 'Bluetooth runtime permissions are required for live heart rate streaming.',
        requiredPermission: perm.bluetooth.missing[0] ?? 'android.permission.BLUETOOTH_SCAN',
        via: 'bluetooth_le',
      };
    }
    return {
      status: 'supported',
      via: 'bluetooth_le',
    };
  }

  async checkPermissions(): Promise<PermissionCheckResult> {
    const vendor = this.getVendorAccountAuthorizationState();
    return this.deps.permissions.check(vendor.state, vendor.reason);
  }

  async requestPermissions(scope: 'health_connect' | 'bluetooth_le' | 'all' = 'all'): Promise<PermissionCheckResult> {
    const vendor = this.getVendorAccountAuthorizationState();
    return this.deps.permissions.request(scope, vendor.state, vendor.reason);
  }

  async getCapabilities(): Promise<{
    summary: WearableCapabilities;
    detailed: DetailedWearableCapabilities;
  }> {
    const perm = await this.checkPermissions();
    const base = WearableCapabilitiesHelper.createUnknownDetailed();
    const hc = await this.resolveHealthCapabilities(perm);
    const liveHr = this.resolveLiveHeartRateCapability(perm);
    const detailed = WearableCapabilitiesHelper.mergeDetail(base, {
      ...hc.details,
      liveHeartRate: liveHr,
    });

    this.lastDimensions = {
      healthConnectAuthorization: perm.healthConnect.state,
      healthDataSourceAvailability: hc.sourceAvailability,
      bluetoothDeviceConnection: this.deps.bluetooth.getConnectionStatus(),
      liveHeartRateStreaming: this.deps.bluetooth.getStreamingState(),
      vendorAccountAuthorization: perm.vendorAccount.state,
    };

    return {
      summary: WearableCapabilitiesHelper.summarize(detailed),
      detailed,
    };
  }

  async isAvailable(): Promise<{
    available: boolean;
    status: ConnectionStatus;
    dimensions: WearableStatusDimensions;
    reason?: string;
  }> {
    const { detailed } = await this.getCapabilities();
    const anySupported = Object.values(detailed).some((d) => d.status === 'supported');
    const anyMissingPerm = Object.values(detailed).some((d) => d.status === 'missing_permission');
    const anyRequiresSetup = Object.values(detailed).some((d) => d.status === 'requires_setup');

    if (anySupported) {
      return {
        available: true,
        status: this.stateMachine.getState(),
        dimensions: { ...this.lastDimensions },
      };
    }
    if (anyMissingPerm) {
      return {
        available: false,
        status: 'permission_denied',
        dimensions: { ...this.lastDimensions },
        reason: 'Required Health Connect or Bluetooth permissions have not been granted.',
      };
    }
    if (anyRequiresSetup) {
      return {
        available: false,
        status: 'unavailable',
        dimensions: { ...this.lastDimensions },
        reason: `${this.displayName} companion setup or data sync is required before data becomes available.`,
      };
    }

    return {
      available: false,
      status: 'unsupported',
      dimensions: { ...this.lastDimensions },
      reason: `Neither Health Connect nor BLE Heart Rate is currently available for ${this.displayName}.`,
    };
  }

  async connect(options?: ConnectOptions): Promise<{
    ok: boolean;
    status: ConnectionStatus;
    device?: WearableDevice;
    dimensions: WearableStatusDimensions;
    reason?: string;
    errorCode?: import('../WearableTypes').WearableErrorCode;
  }> {
    const method = options?.preferredMethod ?? this.supportedMethods[0] ?? 'bluetooth_le';

    if (method === 'bluetooth_le') {
      if (!this.supportsBleLiveHeartRate()) {
        return {
          ok: false,
          status: 'unsupported',
          dimensions: { ...this.lastDimensions },
          reason: `${this.displayName} does not support direct BLE Heart Rate connection.`,
          errorCode: 'BLE_UNSUPPORTED',
        };
      }
      try {
        const device = await this.deps.bluetooth.connectHeartRateDevice(options?.deviceId);
        this.activeDevice = device;
        this.transitionSafe('connected', `BLE connected (${device.name})`);
        this.refreshDimensionsFromServices();
        return {
          ok: true,
          status: this.stateMachine.getState(),
          device,
          dimensions: { ...this.lastDimensions },
        };
      } catch (err) {
        const norm = WearableErrorHandler.normalize(err, 'BLE_CONNECTION_FAILED');
        const nextStatus: ConnectionStatus =
          norm.code === 'BLE_PERMISSION_DENIED'
            ? 'permission_denied'
            : norm.code === 'BLE_UNSUPPORTED'
              ? 'unsupported'
              : norm.code === 'BLE_DISABLED' || norm.code === 'BLE_DEVICE_NOT_FOUND'
                ? 'unavailable'
                : 'error';
        this.transitionSafe(nextStatus, norm.message);
        this.refreshDimensionsFromServices();
        return {
          ok: false,
          status: nextStatus,
          dimensions: { ...this.lastDimensions },
          reason: norm.message,
          errorCode: norm.code,
        };
      }
    }

    if (method === 'health_connect') {
      const sourceCheck = await this.deps.healthConnect.inspectBrandSourceAvailability(
        this.getExpectedHealthConnectPackages()
      );
      this.lastDimensions.healthConnectAuthorization = sourceCheck.authorization;
      this.lastDimensions.healthDataSourceAvailability = sourceCheck.sourceAvailability;

      if (sourceCheck.authorization === 'unsupported') {
        this.transitionSafe('unsupported', sourceCheck.reason);
        return {
          ok: false,
          status: 'unsupported',
          dimensions: { ...this.lastDimensions },
          reason: sourceCheck.reason,
          errorCode: 'HEALTH_CONNECT_UNAVAILABLE',
        };
      }
      if (sourceCheck.authorization === 'unavailable') {
        this.transitionSafe('unavailable', sourceCheck.reason);
        return {
          ok: false,
          status: 'unavailable',
          dimensions: { ...this.lastDimensions },
          reason: sourceCheck.reason,
          errorCode: 'HEALTH_CONNECT_UNAVAILABLE',
        };
      }
      if (sourceCheck.authorization === 'denied' || sourceCheck.authorization === 'unknown') {
        this.transitionSafe('permission_denied', sourceCheck.reason);
        return {
          ok: false,
          status: 'permission_denied',
          dimensions: { ...this.lastDimensions },
          reason: sourceCheck.reason,
          errorCode: 'HEALTH_CONNECT_PERMISSION_DENIED',
        };
      }
      if (sourceCheck.sourceAvailability !== 'available') {
        this.transitionSafe('unavailable', sourceCheck.reason);
        return {
          ok: false,
          status: 'unavailable',
          dimensions: { ...this.lastDimensions },
          reason:
            sourceCheck.reason ??
            `Health Connect is authorized, but no verified ${this.displayName} data source was detected yet.`,
          errorCode: 'HEALTH_SOURCE_NOT_DETECTED',
        };
      }

      const primaryPkg = sourceCheck.matchedPackages[0];
      const device: WearableDevice = {
        id: `hc:${this.brand}:${primaryPkg}`,
        name: `${this.displayName} (Health Connect)`,
        brand: this.brand,
        connectionMethod: 'health_connect',
        status: 'connected',
        lastSyncAt: this.lastSyncAt ?? undefined,
        brandVerification: 'verified_package_origin',
        sourcePackage: primaryPkg,
      };
      this.activeDevice = device;
      this.transitionSafe('connected', `Verified Health Connect source: ${primaryPkg}`);
      return {
        ok: true,
        status: 'connected',
        device,
        dimensions: { ...this.lastDimensions },
      };
    }

    return {
      ok: false,
      status: 'unsupported',
      dimensions: { ...this.lastDimensions },
      reason: `Connection method "${method}" is not implemented for ${this.displayName}.`,
      errorCode: 'UNSUPPORTED_PLATFORM',
    };
  }

  async disconnect(): Promise<{
    ok: boolean;
    status: ConnectionStatus;
    dimensions: WearableStatusDimensions;
  }> {
    if (this.activeDevice?.connectionMethod === 'bluetooth_le') {
      await this.deps.bluetooth.disconnect();
    }
    this.activeDevice = undefined;
    this.transitionSafe('disconnected', `Disconnected ${this.displayName}`);
    this.refreshDimensionsFromServices();
    return {
      ok: true,
      status: 'disconnected',
      dimensions: { ...this.lastDimensions },
    };
  }

  async sync(query: HealthDataQuery): Promise<WearableSyncResult> {
    if (!this.supportsHealthConnectHistory()) {
      return {
        ok: false,
        brand: this.brand,
        connectionMethod: this.supportedMethods[0] ?? 'bluetooth_le',
        status: 'unsupported',
        metrics: [],
        sourceApplicationsDetected: [],
        reason: `${this.displayName} does not support historical Health Connect synchronization.`,
        errorCode: 'UNSUPPORTED_PLATFORM',
      };
    }

    this.transitionSafe('syncing', `Syncing ${this.displayName} via Health Connect`);
    try {
      const sourceCheck = await this.deps.healthConnect.inspectBrandSourceAvailability(
        this.getExpectedHealthConnectPackages()
      );
      this.lastDimensions.healthConnectAuthorization = sourceCheck.authorization;
      this.lastDimensions.healthDataSourceAvailability = sourceCheck.sourceAvailability;

      if (sourceCheck.sourceAvailability !== 'available') {
        const failStatus: ConnectionStatus =
          sourceCheck.authorization === 'denied' || sourceCheck.authorization === 'unknown'
            ? 'permission_denied'
            : sourceCheck.authorization === 'unsupported'
              ? 'unsupported'
              : 'unavailable';
        this.transitionSafe(failStatus, sourceCheck.reason);
        return {
          ok: false,
          brand: this.brand,
          connectionMethod: 'health_connect',
          status: failStatus,
          metrics: [],
          sourceApplicationsDetected: sourceCheck.detectedPackages,
          reason: sourceCheck.reason,
          errorCode:
            failStatus === 'permission_denied'
              ? 'HEALTH_CONNECT_PERMISSION_DENIED'
              : sourceCheck.authorization === 'unavailable' || sourceCheck.authorization === 'unsupported'
                ? 'HEALTH_CONNECT_UNAVAILABLE'
                : 'HEALTH_SOURCE_NOT_DETECTED',
        };
      }

      const readRes = await this.deps.healthConnect.readBrandMetrics(
        query,
        this.getExpectedHealthConnectPackages()
      );
      const syncedAt = new Date().toISOString();
      this.lastSyncAt = syncedAt;
      this.transitionSafe('connected', `Synced ${readRes.metrics.length} metrics`);
      if (this.activeDevice) {
        this.activeDevice.lastSyncAt = syncedAt;
      }

      return {
        ok: true,
        brand: this.brand,
        connectionMethod: 'health_connect',
        status: 'connected',
        metrics: readRes.metrics,
        syncedAt,
        sourceApplicationsDetected: readRes.detectedSources,
      };
    } catch (err) {
      const norm = WearableErrorHandler.normalize(err, 'SYNC_FAILED');
      const status: ConnectionStatus =
        norm.code === 'HEALTH_CONNECT_PERMISSION_DENIED'
          ? 'permission_denied'
          : norm.code === 'HEALTH_CONNECT_UNAVAILABLE'
            ? 'unavailable'
            : 'error';
      this.transitionSafe(status, norm.message);
      return {
        ok: false,
        brand: this.brand,
        connectionMethod: 'health_connect',
        status,
        metrics: [],
        sourceApplicationsDetected: [],
        reason: norm.message,
        errorCode: norm.code,
      };
    }
  }

  getConnectionStatus(): {
    status: ConnectionStatus;
    dimensions: WearableStatusDimensions;
    activeDevice?: WearableDevice;
  } {
    this.refreshDimensionsFromServices();
    return {
      status: this.stateMachine.getState(),
      dimensions: { ...this.lastDimensions },
      activeDevice: this.activeDevice ? { ...this.activeDevice } : undefined,
    };
  }

  getLastSync(): string | null {
    return this.lastSyncAt;
  }

  async getHealthData(query: HealthDataQuery): Promise<HealthMetric[]> {
    const res = await this.sync(query);
    return res.metrics;
  }

  async startLiveHeartRate(
    onSample: (sample: LiveHeartRateSample) => void,
    options?: { deviceId?: string }
  ): Promise<LiveHeartRateStartResult> {
    if (!this.supportsBleLiveHeartRate()) {
      return {
        ok: false,
        status: 'unsupported',
        streamingState: 'unsupported',
        reason: `${this.displayName} does not support direct BLE live heart rate streaming.`,
        errorCode: 'BLE_UNSUPPORTED',
      };
    }
    try {
      await this.deps.bluetooth.startHeartRateStream(onSample, options?.deviceId);
      const active = this.deps.bluetooth.getActiveDevice();
      if (active) {
        this.activeDevice = active;
      }
      this.transitionSafe('waiting_for_data', 'BLE HR stream subscribed');
      this.refreshDimensionsFromServices();
      return {
        ok: true,
        status: this.deps.bluetooth.getConnectionStatus(),
        streamingState: this.deps.bluetooth.getStreamingState(),
      };
    } catch (err) {
      const norm = WearableErrorHandler.normalize(err, 'BLE_CONNECTION_FAILED');
      const status: ConnectionStatus =
        norm.code === 'BLE_PERMISSION_DENIED'
          ? 'permission_denied'
          : norm.code === 'BLE_UNSUPPORTED'
            ? 'unsupported'
            : norm.code === 'BLE_DISABLED' || norm.code === 'BLE_DEVICE_NOT_FOUND'
              ? 'unavailable'
              : 'error';
      this.transitionSafe(status, norm.message);
      this.refreshDimensionsFromServices();
      return {
        ok: false,
        status,
        streamingState: norm.code === 'BLE_UNSUPPORTED' ? 'unsupported' : 'error',
        reason: norm.message,
        errorCode: norm.code,
      };
    }
  }

  async stopLiveHeartRate(): Promise<void> {
    await this.deps.bluetooth.stopHeartRateStream();
    this.refreshDimensionsFromServices();
  }

  public abstract getSetupInstructions(lang?: 'id' | 'en'): SetupInstructionSet;

  protected refreshDimensionsFromServices(): void {
    const vendor = this.getVendorAccountAuthorizationState();
    this.lastDimensions = {
      ...this.lastDimensions,
      bluetoothDeviceConnection: this.deps.bluetooth.getConnectionStatus(),
      liveHeartRateStreaming: this.deps.bluetooth.getStreamingState(),
      vendorAccountAuthorization: vendor.state,
    };
  }

  protected transitionSafe(next: ConnectionStatus, reason?: string): void {
    if (this.stateMachine.canTransition(next)) {
      this.stateMachine.transition(next, reason);
    } else {
      this.stateMachine.reset(reason);
      if (next !== 'disconnected' && this.stateMachine.canTransition(next)) {
        this.stateMachine.transition(next, reason);
      }
    }
  }
}
