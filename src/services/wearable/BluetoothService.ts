import {
  BLE_BATTERY_LEVEL_UUID,
  BLE_BATTERY_SERVICE_UUID,
  BLE_BODY_SENSOR_LOCATION_UUID,
  BLE_HEART_RATE_MEASUREMENT_UUID,
  BLE_HEART_RATE_SERVICE_UUID,
  type BodySensorLocationLabel,
  parseBatteryLevel,
  parseBodySensorLocation,
  parseHeartRatePacket,
} from './HeartRateParser';
import { LiveWorkoutHeartRateStore } from './LiveWorkoutHeartRateStore';
import { ConnectionStateMachine } from './utils/ConnectionStateMachine';
import { WearableCapabilitiesHelper } from './WearableCapabilities';
import { WearableError, WearableErrorHandler } from './WearableErrorHandler';
import { getWindowAndroidBridge, WearablePermissions } from './WearablePermissions';
import {
  type BleConnectionConfig,
  type BleDeviceDescriptor,
  type ConnectionStatus,
  DEFAULT_BLE_CONNECTION_CONFIG,
  type LiveHeartRateSample,
  type LiveHeartRateStreamingState,
  type NativeAndroidBridge,
  type ScannedBleDevice,
  type WearableDevice,
} from './WearableTypes';

export interface BleGattConnectionHandle {
  readonly device: BleDeviceDescriptor;
  subscribeHeartRate(
    onPayload: (payload: DataView | Uint8Array | ArrayBuffer, timestampMs?: number) => void,
    onDisconnect: () => void,
    onMetadata?: (meta: {
      batteryPercent?: number | null;
      bodySensorLocation?: BodySensorLocationLabel | null;
      manufacturerName?: string;
    }) => void
  ): Promise<() => Promise<void>>;
  disconnect(): Promise<void>;
}

export interface BleTransport {
  isSupported(): boolean;
  requestEnable?(): Promise<boolean>;
  startScan?(options: {
    unfilteredFallback: boolean;
    timeoutMs: number;
    onDeviceFound: (device: BleDeviceDescriptor) => void;
    onScanStopped: (reason: string) => void;
    onScanError: (err: WearableError) => void;
  }): Promise<void>;
  stopScan?(): Promise<void>;
  scanAndSelectHeartRateDevice(deviceId?: string): Promise<BleDeviceDescriptor | null>;
  connect(device: BleDeviceDescriptor): Promise<BleGattConnectionHandle>;
}

interface NativeBleEventPayload {
  type: string;
  id?: string;
  name?: string;
  rssi?: number;
  hasHeartRateService?: boolean;
  manufacturerCompanyId?: number;
  manufacturerName?: string;
  payloadBase64?: string;
  timestampMs?: number;
  batteryPercent?: number;
  locationCode?: number;
  enabled?: boolean;
  deliberate?: boolean;
  reason?: string;
  errorCode?: string;
  message?: string;
}

function decodeBase64ToUint8Array(b64: string): Uint8Array {
  const bin = globalThis.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Primary BLE Transport for Android APK WebView using MainActivity's native
 * Java BleHeartRateManager (NEVER relies on navigator.bluetooth in Android WebView).
 */
export class NativeAndroidBleTransport implements BleTransport {
  private readonly bridgeProvider: () => NativeAndroidBridge | null;
  private readonly discovered = new Map<string, BleDeviceDescriptor>();
  private activeScanListener: EventListener | null = null;

  constructor(bridgeProvider: () => NativeAndroidBridge | null = getWindowAndroidBridge) {
    this.bridgeProvider = bridgeProvider;
  }

  isSupported(): boolean {
    const bridge = this.bridgeProvider();
    return Boolean(
      bridge &&
        typeof bridge.bleStartScan === 'function' &&
        typeof bridge.bleConnect === 'function' &&
        typeof bridge.bleDisconnect === 'function'
    );
  }

  async requestEnable(): Promise<boolean> {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.bleRequestEnable !== 'function' || typeof window === 'undefined') {
      return false;
    }
    return new Promise((resolve) => {
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          window.removeEventListener('saitama:ble-event', handler as EventListener);
          resolve(false);
        }
      }, 15_000);

      const handler = (ev: CustomEvent<NativeBleEventPayload>) => {
        if (done || ev.detail?.type !== 'bluetooth_enable_result') return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener('saitama:ble-event', handler as EventListener);
        resolve(Boolean(ev.detail.enabled));
      };

      window.addEventListener('saitama:ble-event', handler as EventListener);
      bridge.bleRequestEnable?.();
    });
  }

  async startScan(options: {
    unfilteredFallback: boolean;
    timeoutMs: number;
    onDeviceFound: (device: BleDeviceDescriptor) => void;
    onScanStopped: (reason: string) => void;
    onScanError: (err: WearableError) => void;
  }): Promise<void> {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.bleStartScan !== 'function' || typeof window === 'undefined') {
      throw new WearableError('BLE_UNSUPPORTED', 'Native Android BLE bridge is unavailable.');
    }

    await this.stopScan();
    this.discovered.clear();

    const listener: EventListener = (ev) => {
      const detail = (ev as CustomEvent<NativeBleEventPayload>).detail;
      if (!detail) return;
      if (detail.type === 'device_found' && detail.id) {
        const desc: BleDeviceDescriptor = {
          id: detail.id,
          name: detail.name || undefined,
          rssi: typeof detail.rssi === 'number' ? detail.rssi : null,
          hasHeartRateService: Boolean(detail.hasHeartRateService),
          manufacturerCompanyId:
            typeof detail.manufacturerCompanyId === 'number' ? detail.manufacturerCompanyId : undefined,
        };
        this.discovered.set(desc.id, desc);
        options.onDeviceFound(desc);
      } else if (detail.type === 'scan_stopped') {
        this.detachScanListener();
        options.onScanStopped(detail.reason ?? 'stopped');
      } else if (detail.type === 'error') {
        this.detachScanListener();
        const code = (detail.errorCode as WearableError['code']) || 'BLE_CONNECTION_FAILED';
        options.onScanError(new WearableError(code, detail.message || 'BLE scan failed.'));
      }
    };

    this.activeScanListener = listener;
    window.addEventListener('saitama:ble-event', listener);
    bridge.bleStartScan(options.unfilteredFallback, options.timeoutMs);
  }

  async stopScan(): Promise<void> {
    this.detachScanListener();
    const bridge = this.bridgeProvider();
    bridge?.bleStopScan?.();
  }

  async scanAndSelectHeartRateDevice(deviceId?: string): Promise<BleDeviceDescriptor | null> {
    if (deviceId) {
      const existing = this.discovered.get(deviceId);
      if (existing) return existing;
      return {
        id: deviceId,
        hasHeartRateService: true,
      };
    }
    const first = Array.from(this.discovered.values())[0];
    return first ?? null;
  }

  async connect(device: BleDeviceDescriptor): Promise<BleGattConnectionHandle> {
    const bridge = this.bridgeProvider();
    if (!bridge || typeof bridge.bleConnect !== 'function' || typeof window === 'undefined') {
      throw new WearableError('BLE_UNSUPPORTED', 'Native Android BLE connect bridge is unavailable.');
    }

    return new Promise<BleGattConnectionHandle>((resolve, reject) => {
      let settled = false;
      let payloadCb: ((payload: Uint8Array, ts?: number) => void) | null = null;
      let disconnectCb: (() => void) | null = null;
      let metadataCb:
        | ((meta: {
            batteryPercent?: number | null;
            bodySensorLocation?: BodySensorLocationLabel | null;
            manufacturerName?: string;
          }) => void)
        | null = null;

      let activeListener: EventListener | null = null;

      const detach = () => {
        if (activeListener) {
          window.removeEventListener('saitama:ble-event', activeListener);
          activeListener = null;
        }
      };

      const onEvent: EventListener = (ev) => {
        const d = (ev as CustomEvent<NativeBleEventPayload>).detail;
        if (!d) return;

        if (!settled) {
          if (d.type === 'services_verified') {
            settled = true;
            const verifiedDevice: BleDeviceDescriptor = {
              ...device,
              name: d.name || device.name,
              hasHeartRateService: true,
              hasNotifyCharacteristic: true,
            };
            resolve({
              device: verifiedDevice,
              async subscribeHeartRate(onPayload, onDisconnect, onMetadata) {
                payloadCb = (buf, ts) => onPayload(buf, ts);
                disconnectCb = onDisconnect;
                metadataCb = onMetadata ?? null;
                return async () => {
                  payloadCb = null;
                  disconnectCb = null;
                  metadataCb = null;
                  bridge.bleStopNotifications?.();
                };
              },
              async disconnect() {
                try {
                  bridge.bleStopNotifications?.();
                  bridge.bleDisconnect?.();
                } finally {
                  payloadCb = null;
                  disconnectCb = null;
                  metadataCb = null;
                  detach();
                }
              },
            });
            return;
          }
          if (d.type === 'error') {
            settled = true;
            detach();
            const code =
              d.errorCode === 'BLE_HEART_RATE_SERVICE_MISSING'
                ? 'BLE_HEART_RATE_SERVICE_MISSING'
                : d.errorCode === 'BLE_CHARACTERISTIC_UNSUPPORTED'
                  ? 'BLE_CHARACTERISTIC_UNSUPPORTED'
                  : d.errorCode === 'BLE_CONNECTION_TIMEOUT'
                    ? 'BLE_CONNECTION_TIMEOUT'
                    : d.errorCode === 'BLE_PERMISSION_DENIED'
                      ? 'BLE_PERMISSION_DENIED'
                      : d.errorCode === 'BLE_DISABLED'
                        ? 'BLE_DISABLED'
                        : 'BLE_CONNECTION_FAILED';
            reject(new WearableError(code, d.message || 'BLE GATT connection failed.'));
            return;
          }
          if (d.type === 'disconnected') {
            settled = true;
            detach();
            reject(new WearableError('BLE_CONNECTION_FAILED', 'Device disconnected before services were verified.'));
            return;
          }
          return;
        }

        // Post-connection live events
        if (d.type === 'hr_packet' && d.payloadBase64 && payloadCb) {
          try {
            const bytes = decodeBase64ToUint8Array(d.payloadBase64);
            payloadCb(bytes, d.timestampMs);
          } catch {
            // Ignore malformed base64
          }
        } else if (d.type === 'battery_level' && typeof d.batteryPercent === 'number' && metadataCb) {
          metadataCb({ batteryPercent: parseBatteryLevel(d.batteryPercent) });
        } else if (d.type === 'body_sensor_location' && typeof d.locationCode === 'number' && metadataCb) {
          metadataCb({ bodySensorLocation: parseBodySensorLocation(d.locationCode) });
        } else if (d.type === 'manufacturer_name' && d.manufacturerName && metadataCb) {
          metadataCb({ manufacturerName: d.manufacturerName });
        } else if (d.type === 'disconnected') {
          detach();
          if (!d.deliberate && disconnectCb) {
            disconnectCb();
          }
        }
      };

      activeListener = onEvent;
      window.addEventListener('saitama:ble-event', onEvent);
      bridge.bleConnect?.(device.id);
    });
  }

  private detachScanListener(): void {
    if (this.activeScanListener && typeof window !== 'undefined') {
      window.removeEventListener('saitama:ble-event', this.activeScanListener);
      this.activeScanListener = null;
    }
  }
}

interface WebBluetoothCharacteristicLike {
  value?: DataView | null;
  properties?: { notify?: boolean };
  readValue?(): Promise<DataView>;
  startNotifications(): Promise<unknown>;
  stopNotifications(): Promise<unknown>;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

interface WebBluetoothDeviceLike {
  id: string;
  name?: string;
  gatt?: {
    connected?: boolean;
    connect(): Promise<{
      getPrimaryService(uuid: string): Promise<{
        getCharacteristic(uuid: string): Promise<WebBluetoothCharacteristicLike>;
      }>;
    }>;
    disconnect(): void;
  };
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

/**
 * Desktop/Chrome browser Web Bluetooth fallback ONLY (never used as primary in Android APK WebView).
 */
export class WebBluetoothTransport implements BleTransport {
  private readonly devicesById = new Map<string, WebBluetoothDeviceLike>();

  isSupported(): boolean {
    if (typeof navigator === 'undefined') return false;
    const nav = navigator as Navigator & { bluetooth?: { requestDevice?: unknown } };
    return Boolean(nav.bluetooth && typeof nav.bluetooth.requestDevice === 'function');
  }

  async scanAndSelectHeartRateDevice(): Promise<BleDeviceDescriptor | null> {
    if (!this.isSupported()) {
      throw new WearableError('BLE_UNSUPPORTED', 'Web Bluetooth API is not supported in this environment.');
    }
    const nav = navigator as Navigator & {
      bluetooth: {
        requestDevice(opts: {
          filters: Array<{ services: string[] }>;
          optionalServices?: string[];
        }): Promise<WebBluetoothDeviceLike>;
      };
    };
    const dev = await nav.bluetooth.requestDevice({
      filters: [{ services: [BLE_HEART_RATE_SERVICE_UUID] }],
      optionalServices: [BLE_BATTERY_SERVICE_UUID],
    });
    if (!dev || !dev.id) return null;
    this.devicesById.set(dev.id, dev);
    return {
      id: dev.id,
      name: dev.name || undefined,
      hasHeartRateService: true,
      hasNotifyCharacteristic: true,
    };
  }

  async connect(device: BleDeviceDescriptor): Promise<BleGattConnectionHandle> {
    const raw = this.devicesById.get(device.id);
    if (!raw || !raw.gatt) {
      throw new WearableError('BLE_DEVICE_NOT_FOUND', `BLE device "${device.id}" is not available.`);
    }
    const server = await raw.gatt.connect();
    const service = await server.getPrimaryService(BLE_HEART_RATE_SERVICE_UUID);
    const char = await service.getCharacteristic(BLE_HEART_RATE_MEASUREMENT_UUID);
    if (char.properties && char.properties.notify === false) {
      throw new WearableError(
        'BLE_CHARACTERISTIC_UNSUPPORTED',
        'Heart Rate Measurement characteristic does not support notifications.'
      );
    }

    // Optional characteristics (NEVER fail connection if missing)
    let batteryPercent: number | null = null;
    let bodySensorLocation: BodySensorLocationLabel | null = null;
    try {
      const locChar = await service.getCharacteristic(BLE_BODY_SENSOR_LOCATION_UUID);
      if (locChar.readValue) {
        bodySensorLocation = parseBodySensorLocation(await locChar.readValue());
      }
    } catch {
      // Optional
    }
    try {
      const batSvc = await server.getPrimaryService(BLE_BATTERY_SERVICE_UUID);
      const batChar = await batSvc.getCharacteristic(BLE_BATTERY_LEVEL_UUID);
      if (batChar.readValue) {
        batteryPercent = parseBatteryLevel(await batChar.readValue());
      }
    } catch {
      // Optional
    }

    return {
      device,
      async subscribeHeartRate(onPayload, onDisconnect, onMetadata) {
        if (onMetadata && (batteryPercent !== null || bodySensorLocation !== null)) {
          onMetadata({ batteryPercent, bodySensorLocation });
        }
        const handleValue: EventListener = (ev) => {
          const target = ev.target as unknown as WebBluetoothCharacteristicLike | null;
          if (target?.value) {
            onPayload(target.value, Date.now());
          }
        };
        const handleDisconnect: EventListener = () => {
          onDisconnect();
        };

        char.addEventListener('characteristicvaluechanged', handleValue);
        raw.addEventListener('gattserverdisconnected', handleDisconnect);
        await char.startNotifications();

        return async () => {
          char.removeEventListener('characteristicvaluechanged', handleValue);
          raw.removeEventListener('gattserverdisconnected', handleDisconnect);
          try {
            await char.stopNotifications();
          } catch {
            // Safe cleanup if already disconnected
          }
        };
      },
      async disconnect() {
        try {
          if (raw.gatt?.connected) {
            raw.gatt.disconnect();
          }
        } catch {
          // Safe cleanup
        }
      },
    };
  }
}

/**
 * Real-Time Bluetooth Low Energy Heart Rate Service (Phase 05).
 *
 * Features:
 * - Automatically prioritizes NativeAndroidBleTransport on Android APK (never relies on navigator.bluetooth in WebView)
 * - Deduplicated scan list with RSSI, HR service filtering, optional user-enabled fallback scan, cancel & retry
 * - Explicit user-selected device connection (never auto-connects random nearby devices)
 * - Configurable timeouts (15s scan / 15s connect / 15s first measurement / 10s stale)
 * - Bounded auto-reconnect (2s -> 5s -> 10s -> 20s), suppressed after manual disconnect or logout
 * - Duplicate notification suppression & bounded ring buffer LiveWorkoutHeartRateStore
 * - Safe idempotent try/finally disconnect preventing duplicate listeners across page changes
 */
export class BluetoothService {
  public readonly liveStore: LiveWorkoutHeartRateStore;

  private readonly permissions: WearablePermissions;
  private readonly transport: BleTransport;
  private readonly bridgeProvider: () => NativeAndroidBridge | null;
  private readonly config: BleConnectionConfig;
  private readonly stateMachine = new ConnectionStateMachine('disconnected');

  private streamingState: LiveHeartRateStreamingState = 'idle';
  private activeHandle: BleGattConnectionHandle | null = null;
  private unsubscribeHr: (() => Promise<void>) | null = null;
  private activeDevice: WearableDevice | null = null;
  private lastConnectedDescriptor: BleDeviceDescriptor | null = null;

  private readonly discoveredDevices = new Map<string, ScannedBleDevice>();
  private readonly scanListeners = new Set<(devices: ScannedBleDevice[]) => void>();
  private readonly sampleListeners = new Set<(sample: LiveHeartRateSample) => void>();

  private scanTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private firstMeasurementTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private isScanningFlag = false;
  private lastScanFallback = false;
  private manualDisconnectRequested = false;
  private loggedOut = false;
  private reconnectAttemptCount = 0;
  private manualReconnectRequired = false;
  private connectionGeneration = 0;

  private lastPacketSignature = '';
  private lastPacketReceivedMs = 0;

  constructor(
    permissions: WearablePermissions,
    transport?: BleTransport,
    bridgeProvider: () => NativeAndroidBridge | null = getWindowAndroidBridge,
    config?: Partial<BleConnectionConfig>
  ) {
    this.permissions = permissions;
    this.bridgeProvider = bridgeProvider;
    this.config = { ...DEFAULT_BLE_CONNECTION_CONFIG, ...config };
    this.liveStore = new LiveWorkoutHeartRateStore({
      staleThresholdMs: this.config.staleHeartRateThresholdMs,
    });

    if (transport) {
      this.transport = transport;
    } else {
      const nativeTransport = new NativeAndroidBleTransport(bridgeProvider);
      this.transport = nativeTransport.isSupported() ? nativeTransport : new WebBluetoothTransport();
    }
  }

  getConfig(): BleConnectionConfig {
    return { ...this.config };
  }

  isScanning(): boolean {
    return this.isScanningFlag;
  }

  isManualReconnectRequired(): boolean {
    return this.manualReconnectRequired;
  }

  getReconnectAttemptCount(): number {
    return this.reconnectAttemptCount;
  }

  getDiscoveredDevices(): ScannedBleDevice[] {
    return Array.from(this.discoveredDevices.values()).sort((a, b) => (b.rssi ?? -999) - (a.rssi ?? -999));
  }

  onScanDevicesChanged(listener: (devices: ScannedBleDevice[]) => void): () => void {
    this.scanListeners.add(listener);
    return () => {
      this.scanListeners.delete(listener);
    };
  }

  isBleCapable(): { supported: boolean; enabled: boolean; reason?: string } {
    const nativeCaps = this.permissions.getNativeCapabilities();
    if (nativeCaps) {
      if (!nativeCaps.trustedOrigin) {
        return { supported: false, enabled: false, reason: 'Native bridge rejected untrusted origin.' };
      }
      const ble = nativeCaps.ble;
      if (!ble?.hardwareSupported) {
        return { supported: false, enabled: false, reason: 'Device hardware does not support Bluetooth LE.' };
      }
      const bridge = this.bridgeProvider();
      const hasNativeBle = Boolean(
        bridge &&
          (typeof bridge.bleStartScan === 'function' || typeof bridge.startBleHeartRateScan === 'function')
      );
      if (!hasNativeBle && !this.transport.isSupported()) {
        return {
          supported: false,
          enabled: Boolean(ble.adapterEnabled),
          reason: 'Native Android BLE bridge is unavailable in this WebView build.',
        };
      }
      return {
        supported: true,
        enabled: Boolean(ble.adapterEnabled),
        reason: ble.adapterEnabled ? undefined : 'Bluetooth adapter is turned off.',
      };
    }

    if (this.transport.isSupported()) {
      return { supported: true, enabled: true };
    }

    return {
      supported: false,
      enabled: false,
      reason: 'Bluetooth Low Energy is not supported in this environment.',
    };
  }

  async requestEnableBluetooth(): Promise<boolean> {
    if (typeof this.transport.requestEnable === 'function') {
      return this.transport.requestEnable();
    }
    return this.isBleCapable().enabled;
  }

  getConnectionStatus(): ConnectionStatus {
    return this.stateMachine.getState();
  }

  getStreamingState(): LiveHeartRateStreamingState {
    return this.streamingState;
  }

  getActiveDevice(): WearableDevice | null {
    return this.activeDevice ? { ...this.activeDevice } : null;
  }

  /**
   * Step 4 — Explicit Scan & Deduplicated Device Discovery.
   * Starts with Heart Rate Service (0x180D) filter; supports bounded user-enabled unfiltered fallback.
   * NEVER auto-connects nearby devices.
   */
  async startScan(options?: {
    unfilteredFallback?: boolean;
    timeoutMs?: number;
  }): Promise<void> {
    this.ensureBleReadyForOperation();
    await this.cancelScan();

    const unfilteredFallback = Boolean(options?.unfilteredFallback);
    const timeoutMs = Math.min(
      options?.timeoutMs ?? this.config.scanTimeoutMs,
      unfilteredFallback ? this.config.scanTimeoutMs : Math.max(this.config.scanTimeoutMs, options?.timeoutMs ?? this.config.scanTimeoutMs)
    );
    this.lastScanFallback = unfilteredFallback;
    this.discoveredDevices.clear();
    this.notifyScanListeners();

    this.isScanningFlag = true;
    this.transitionSafe('scanning', unfilteredFallback ? 'Fallback BLE scan started' : 'HR Service BLE scan started');

    if (typeof this.transport.startScan === 'function') {
      this.scanTimeoutTimer = setTimeout(() => {
        void this.stopScanInternal('timeout');
      }, timeoutMs);

      try {
        await this.transport.startScan({
          unfilteredFallback,
          timeoutMs,
          onDeviceFound: (desc) => this.upsertDiscoveredDevice(desc),
          onScanStopped: (reason) => {
            this.clearScanTimer();
            this.isScanningFlag = false;
            if (this.stateMachine.getState() === 'scanning') {
              this.transitionSafe('disconnected', `Scan stopped (${reason})`);
            }
          },
          onScanError: (err) => {
            this.clearScanTimer();
            this.isScanningFlag = false;
            this.transitionSafe(err.code === 'BLE_PERMISSION_DENIED' ? 'permission_denied' : 'error', err.message);
          },
        });
      } catch (err) {
        this.clearScanTimer();
        this.isScanningFlag = false;
        const norm = WearableErrorHandler.normalize(err, 'BLE_CONNECTION_FAILED');
        this.transitionSafe(norm.code === 'BLE_PERMISSION_DENIED' ? 'permission_denied' : 'error', norm.message);
        throw norm;
      }
      return;
    }

    // Fallback for WebBluetoothTransport (single browser picker)
    try {
      const picked = await this.withTimeout(
        this.transport.scanAndSelectHeartRateDevice(),
        timeoutMs,
        'BLE_DEVICE_NOT_FOUND',
        'BLE scan timed out.'
      );
      this.isScanningFlag = false;
      if (picked) {
        this.upsertDiscoveredDevice(picked);
      }
      if (this.stateMachine.getState() === 'scanning') {
        this.transitionSafe('disconnected', 'Scan finished');
      }
    } catch (err) {
      this.isScanningFlag = false;
      const norm = WearableErrorHandler.normalize(err, 'BLE_SCAN_CANCELLED');
      if (this.stateMachine.getState() === 'scanning') {
        this.transitionSafe('disconnected', norm.message);
      }
      throw norm;
    }
  }

  async cancelScan(): Promise<void> {
    await this.stopScanInternal('cancelled');
  }

  async retryScan(): Promise<void> {
    await this.startScan({ unfilteredFallback: this.lastScanFallback });
  }

  /**
   * Connects strictly to a user-selected BLE device, verifies Heart Rate Service (0x180D)
   * and notification capability, and enforces connectionTimeoutMs (15s).
   */
  async connectHeartRateDevice(deviceId?: string): Promise<WearableDevice> {
    this.loggedOut = false;
    this.manualDisconnectRequested = false;
    this.manualReconnectRequired = false;
    this.cancelReconnect();
    this.ensureBleReadyForOperation();

    const gen = ++this.connectionGeneration;
    await this.cancelScan();

    if (this.activeHandle) {
      const isSwitchingDevice = !deviceId || this.activeDevice?.id !== deviceId;
      await this.disconnectInternal(isSwitchingDevice);
    }

    let descriptor: BleDeviceDescriptor | null = null;
    if (deviceId && this.discoveredDevices.has(deviceId)) {
      const scanned = this.discoveredDevices.get(deviceId)!;
      descriptor = {
        id: scanned.id,
        name: scanned.name,
        rssi: scanned.rssi,
        hasHeartRateService: scanned.hasHeartRateService,
        manufacturerCompanyId: scanned.manufacturerCompanyId,
        manufacturerName: scanned.manufacturerName,
      };
    } else {
      this.transitionSafe('scanning', 'Selecting BLE Heart Rate device');
      try {
        descriptor = await this.withTimeout(
          this.transport.scanAndSelectHeartRateDevice(deviceId),
          this.config.scanTimeoutMs,
          'BLE_DEVICE_NOT_FOUND',
          'BLE device selection timed out.'
        );
      } catch (err) {
        const normalized = WearableErrorHandler.normalize(err, 'BLE_DEVICE_NOT_FOUND');
        this.transitionSafe(
          normalized.code === 'BLE_PERMISSION_DENIED' ? 'permission_denied' : 'disconnected',
          normalized.message
        );
        throw normalized;
      }
    }

    if (gen !== this.connectionGeneration) {
      throw new WearableError('BLE_SCAN_CANCELLED', 'Connection superseded by newer operation.');
    }

    if (!descriptor) {
      this.transitionSafe('disconnected', 'No BLE heart rate device selected or found.');
      throw new WearableError('BLE_DEVICE_NOT_FOUND', 'No BLE heart rate device found.');
    }

    if (!descriptor.hasHeartRateService) {
      this.transitionSafe('disconnected', 'Selected device does not expose BLE Heart Rate Service (0x180D).');
      throw new WearableError(
        'BLE_HEART_RATE_SERVICE_MISSING',
        'Device does not provide standard Bluetooth Heart Rate Service (0x180D).'
      );
    }

    if (descriptor.hasNotifyCharacteristic === false) {
      this.transitionSafe('disconnected', 'Heart Rate Measurement characteristic does not support NOTIFY.');
      throw new WearableError(
        'BLE_CHARACTERISTIC_UNSUPPORTED',
        'Heart Rate Measurement characteristic (0x2A37) does not support notifications.'
      );
    }

    this.transitionSafe('connecting', `Connecting to ${descriptor.id}`);
    try {
      const handle = await this.withTimeout(
        this.transport.connect(descriptor),
        this.config.connectionTimeoutMs,
        'BLE_CONNECTION_TIMEOUT',
        `BLE connection timed out after ${this.config.connectionTimeoutMs}ms.`
      );

      if (gen !== this.connectionGeneration) {
        await handle.disconnect();
        throw new WearableError('BLE_DISCONNECTED', 'Connection cancelled before completion.');
      }

      this.activeHandle = handle;
      this.lastConnectedDescriptor = handle.device;
      this.reconnectAttemptCount = 0;
      this.manualReconnectRequired = false;

      const brandInfo = WearableCapabilitiesHelper.detectBrandFromBleDescriptor(handle.device);
      this.transitionSafe('connected', `Connected to ${handle.device.name || handle.device.id}`);
      this.streamingState = 'idle';

      this.activeDevice = {
        id: handle.device.id,
        name: handle.device.name?.trim() || 'BLE Heart Rate Monitor',
        brand: brandInfo.brand,
        model: handle.device.modelNumber,
        connectionMethod: 'bluetooth_le',
        status: 'connected',
        brandVerification: brandInfo.verification,
      };
      this.liveStore.setConnectionState('connected', {
        id: this.activeDevice.id,
        name: this.activeDevice.name,
      });

      return { ...this.activeDevice };
    } catch (err) {
      const normalized = WearableErrorHandler.normalize(err, 'BLE_CONNECTION_FAILED');
      const nextStatus: ConnectionStatus =
        normalized.code === 'BLE_PERMISSION_DENIED'
          ? 'permission_denied'
          : normalized.code === 'BLE_HEART_RATE_SERVICE_MISSING' ||
              normalized.code === 'BLE_CHARACTERISTIC_UNSUPPORTED'
            ? 'disconnected'
            : 'error';
      this.transitionSafe(nextStatus, normalized.message);
      this.liveStore.setConnectionState(nextStatus);
      throw normalized;
    }
  }

  async startHeartRateStream(
    onSample: (sample: LiveHeartRateSample) => void,
    deviceId?: string
  ): Promise<void> {
    if (!this.activeHandle) {
      await this.connectHeartRateDevice(deviceId);
    }
    if (!this.activeHandle || !this.activeDevice) {
      throw new WearableError('BLE_CONNECTION_FAILED', 'No active BLE GATT handle.');
    }

    // Deduplicate identical listener references cleanly
    this.sampleListeners.add(onSample);

    if (!this.unsubscribeHr) {
      await this.attachNotificationsToActiveHandle();
    }
  }

  removeHeartRateListener(onSample: (sample: LiveHeartRateSample) => void): void {
    this.sampleListeners.delete(onSample);
  }

  async stopHeartRateStream(): Promise<void> {
    this.clearFirstMeasurementTimer();
    this.sampleListeners.clear();
    if (this.unsubscribeHr) {
      const cleanup = this.unsubscribeHr;
      this.unsubscribeHr = null;
      try {
        await cleanup();
      } catch {
        // Safe cleanup
      }
    }
    if (this.activeHandle) {
      this.transitionSafe('connected', 'Live HR notifications stopped; device remains connected.');
      this.streamingState = 'idle';
      if (this.activeDevice) {
        this.activeDevice.status = 'connected';
      }
      this.liveStore.setConnectionState('connected');
    } else {
      this.streamingState = 'idle';
    }
  }

  /**
   * Step 7 — Safe, idempotent try/finally disconnect.
   * Marks manualDisconnectRequested=true so auto-reconnect NEVER fires after user Disconnect.
   */
  async disconnect(): Promise<void> {
    this.manualDisconnectRequested = true;
    this.manualReconnectRequired = false;
    this.connectionGeneration++;
    this.cancelReconnect();
    await this.cancelScan();
    await this.disconnectInternal(true);
  }

  /**
   * Called on user logout / account switch — suppresses any reconnect and wipes session data.
   */
  async resetForLogout(): Promise<void> {
    this.loggedOut = true;
    this.manualDisconnectRequested = true;
    this.lastConnectedDescriptor = null;
    await this.disconnect();
    this.liveStore.resetSession();
  }

  cancelReconnect(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.stateMachine.getState() === 'reconnecting') {
      this.transitionSafe('disconnected', 'Reconnect cancelled.');
      this.liveStore.setConnectionState('disconnected');
    }
  }

  /**
   * Privacy Action #4: Forgets the remembered BLE device without deleting Health Connect
   * or workout history. Cancels pending auto-reconnects for the forgotten device.
   */
  forgetRememberedDevice(): void {
    this.lastConnectedDescriptor = null;
    this.manualReconnectRequired = false;
    this.reconnectAttemptCount = 0;
    this.cancelReconnect();
  }

  getRememberedDevice(): { id: string; name: string } | null {
    if (!this.lastConnectedDescriptor) return null;
    return {
      id: this.lastConnectedDescriptor.id,
      name: this.lastConnectedDescriptor.name?.trim() || 'BLE Heart Rate Monitor',
    };
  }

  async manualReconnect(): Promise<WearableDevice> {
    if (!this.lastConnectedDescriptor) {
      throw new WearableError('BLE_DEVICE_NOT_FOUND', 'No previous BLE device available to reconnect.');
    }
    this.manualDisconnectRequested = false;
    this.manualReconnectRequired = false;
    this.reconnectAttemptCount = 0;
    const dev = await this.connectHeartRateDevice(this.lastConnectedDescriptor.id);
    if (this.sampleListeners.size > 0 && !this.unsubscribeHr) {
      await this.attachNotificationsToActiveHandle();
    }
    return dev;
  }

  private async attachNotificationsToActiveHandle(): Promise<void> {
    if (!this.activeHandle || !this.activeDevice) return;

    const sessionGen = this.connectionGeneration;
    this.transitionSafe('waiting_for_data', 'Subscribed to GATT 0x2A37; awaiting first heart rate packet.');
    this.streamingState = 'waiting_for_data';
    this.activeDevice.status = 'waiting_for_data';
    this.liveStore.setConnectionState('waiting_for_data', {
      id: this.activeDevice.id,
      name: this.activeDevice.name,
    });

    this.startFirstMeasurementTimer();

    const unsub = await this.activeHandle.subscribeHeartRate(
      (payload, receivedTs) => {
        // Strict session generation guard: old-session packets can NEVER mutate a newer session!
        if (sessionGen !== this.connectionGeneration || this.loggedOut) return;
        this.handleIncomingPacket(payload, receivedTs ?? Date.now());
      },
      () => {
        if (sessionGen !== this.connectionGeneration || this.loggedOut) return;
        this.handleUnexpectedDisconnect();
      },
      (meta) => {
        if (sessionGen !== this.connectionGeneration || this.loggedOut) return;
        if (meta.batteryPercent !== undefined && this.activeDevice) {
          this.activeDevice.batteryPercent = meta.batteryPercent ?? undefined;
        }
        this.liveStore.setAuxiliaryMetadata({
          batteryPercent: meta.batteryPercent,
          bodySensorLocation: meta.bodySensorLocation,
        });
      }
    );

    if (sessionGen !== this.connectionGeneration) {
      try {
        await unsub();
      } catch {
        // Ignore stale cleanup
      }
      return;
    }
    this.unsubscribeHr = unsub;
  }

  private handleIncomingPacket(payload: DataView | Uint8Array | ArrayBuffer, receivedMs: number): void {
    const parsed = parseHeartRatePacket(payload);
    if (!parsed || !parsed.isPhysiologicalBpm) {
      return;
    }

    // Suppress exact duplicate notifications within duplicatePacketWindowMs
    const sig = `${parsed.bpm}:${parsed.energyExpendedKj ?? ''}:${parsed.rrIntervalsMs.join(',')}`;
    if (
      sig === this.lastPacketSignature &&
      receivedMs - this.lastPacketReceivedMs < this.config.duplicatePacketWindowMs
    ) {
      return;
    }
    this.lastPacketSignature = sig;
    this.lastPacketReceivedMs = receivedMs;

    this.clearFirstMeasurementTimer();

    const nowISO = new Date(receivedMs).toISOString();
    if (this.stateMachine.getState() !== 'live') {
      this.transitionSafe('live', 'Receiving live BLE heart rate telemetry.');
    }
    this.streamingState = 'live';
    if (this.activeDevice) {
      this.activeDevice.status = 'live';
      this.activeDevice.lastMeasurementAt = nowISO;
    }

    const sample: LiveHeartRateSample = {
      bpm: parsed.bpm,
      timestampISO: nowISO,
      deviceId: this.activeDevice?.id ?? 'unknown',
      deviceName: this.activeDevice?.name ?? 'BLE Heart Rate Monitor',
      brand: this.activeDevice?.brand ?? 'generic',
      sensorContactDetected: parsed.sensorContactDetected,
      sensorContactSupported: parsed.sensorContactSupported,
      energyExpendedKj: parsed.energyExpendedKj,
      rrIntervalsMs: parsed.rrIntervalsMs,
      dataQuality: parsed.dataQuality,
    };

    this.liveStore.recordMeasurement(sample, receivedMs);

    for (const listener of this.sampleListeners) {
      try {
        listener(sample);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  private handleUnexpectedDisconnect(): void {
    this.clearFirstMeasurementTimer();
    this.unsubscribeHr = null;
    this.activeHandle = null;
    this.streamingState = 'idle';
    this.transitionSafe('connection_lost', 'BLE GATT link dropped unexpectedly.');
    if (this.activeDevice) {
      this.activeDevice.status = 'connection_lost';
    }
    this.liveStore.setConnectionState('connection_lost');

    // NEVER reconnect after deliberate user disconnect or logout
    if (this.manualDisconnectRequested || this.loggedOut || !this.lastConnectedDescriptor) {
      return;
    }

    this.scheduleNextReconnectAttempt();
  }

  private scheduleNextReconnectAttempt(): void {
    if (this.manualDisconnectRequested || this.loggedOut || !this.lastConnectedDescriptor) {
      return;
    }
    const delays = this.config.reconnectDelaysMs;
    if (this.reconnectAttemptCount >= delays.length) {
      this.manualReconnectRequired = true;
      this.transitionSafe('connection_lost', 'Max reconnect attempts reached; manual reconnect required.');
      this.liveStore.setConnectionState('connection_lost');
      return;
    }

    const delayMs = delays[this.reconnectAttemptCount]!;
    this.reconnectAttemptCount += 1;
    const gen = this.connectionGeneration;
    this.transitionSafe('reconnecting', `Reconnect attempt ${this.reconnectAttemptCount}/${delays.length} in ${delayMs}ms`);
    this.liveStore.setConnectionState('reconnecting');

    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      if (this.manualDisconnectRequested || this.loggedOut || gen !== this.connectionGeneration || !this.lastConnectedDescriptor) {
        return;
      }
      try {
        const handle = await this.withTimeout(
          this.transport.connect(this.lastConnectedDescriptor),
          this.config.connectionTimeoutMs,
          'BLE_CONNECTION_TIMEOUT',
          'Reconnect attempt timed out.'
        );
        if (this.manualDisconnectRequested || this.loggedOut || gen !== this.connectionGeneration) {
          await handle.disconnect();
          return;
        }
        this.activeHandle = handle;
        this.reconnectAttemptCount = 0;
        this.manualReconnectRequired = false;
        this.transitionSafe('connected', 'Reconnected to BLE heart rate monitor.');
        if (this.activeDevice) {
          this.activeDevice.status = 'connected';
        }
        this.liveStore.setConnectionState('connected');
        if (this.sampleListeners.size > 0) {
          await this.attachNotificationsToActiveHandle();
        }
      } catch {
        if (!this.manualDisconnectRequested && !this.loggedOut && gen === this.connectionGeneration) {
          this.scheduleNextReconnectAttempt();
        }
      }
    }, delayMs);
  }

  private async disconnectInternal(clearListeners: boolean): Promise<void> {
    this.clearFirstMeasurementTimer();
    const unsub = this.unsubscribeHr;
    const handle = this.activeHandle;
    this.unsubscribeHr = null;
    this.activeHandle = null;

    if (clearListeners) {
      this.sampleListeners.clear();
    }

    try {
      if (unsub) {
        try {
          await unsub();
        } catch {
          // Safe cleanup
        }
      }
      if (handle) {
        try {
          await handle.disconnect();
        } catch {
          // Safe cleanup
        }
      }
    } finally {
      this.activeDevice = null;
      this.streamingState = 'idle';
      this.lastPacketSignature = '';
      this.lastPacketReceivedMs = 0;
      this.transitionSafe('disconnected', 'BLE device disconnected cleanly.');
      this.liveStore.setConnectionState('disconnected');
    }
  }

  private async stopScanInternal(reason: string): Promise<void> {
    this.clearScanTimer();
    if (!this.isScanningFlag) return;
    this.isScanningFlag = false;
    try {
      await this.transport.stopScan?.();
    } catch {
      // Safe cleanup
    } finally {
      if (this.stateMachine.getState() === 'scanning') {
        this.transitionSafe('disconnected', `Scan stopped (${reason})`);
      }
    }
  }

  private ensureBleReadyForOperation(): void {
    const cap = this.isBleCapable();
    if (!cap.supported) {
      this.transitionSafe('unsupported', cap.reason);
      this.streamingState = 'unsupported';
      this.liveStore.setConnectionState('unsupported');
      throw new WearableError('BLE_UNSUPPORTED', cap.reason ?? 'BLE is not supported.');
    }
    if (!cap.enabled) {
      this.transitionSafe('unavailable', cap.reason);
      this.streamingState = 'unavailable';
      this.liveStore.setConnectionState('unavailable');
      throw new WearableError('BLE_DISABLED', cap.reason ?? 'Bluetooth adapter is disabled.');
    }
    const perm = this.permissions.check();
    const nativeCaps = this.permissions.getNativeCapabilities();
    if (nativeCaps && !perm.bluetooth.granted) {
      this.transitionSafe('permission_denied', 'Missing BLE runtime permissions.');
      this.liveStore.setConnectionState('permission_denied');
      throw new WearableError('BLE_PERMISSION_DENIED', 'Bluetooth runtime permissions are required.');
    }
  }

  private upsertDiscoveredDevice(desc: BleDeviceDescriptor): void {
    if (!desc.id) return;
    const brandInfo = WearableCapabilitiesHelper.detectBrandFromBleDescriptor(desc);
    const existing = this.discoveredDevices.get(desc.id);
    const entry: ScannedBleDevice = {
      id: desc.id,
      name: desc.name?.trim() || existing?.name || 'BLE Heart Rate Monitor',
      rssi: typeof desc.rssi === 'number' ? desc.rssi : (existing?.rssi ?? null),
      hasHeartRateService: desc.hasHeartRateService || Boolean(existing?.hasHeartRateService),
      manufacturerCompanyId: desc.manufacturerCompanyId ?? existing?.manufacturerCompanyId,
      manufacturerName: desc.manufacturerName ?? existing?.manufacturerName,
      brand: brandInfo.brand,
      brandVerification: brandInfo.verification,
      lastSeenMs: Date.now(),
    };
    this.discoveredDevices.set(entry.id, entry);
    this.notifyScanListeners();
  }

  private notifyScanListeners(): void {
    const list = this.getDiscoveredDevices();
    for (const listener of this.scanListeners) {
      try {
        listener(list);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  private startFirstMeasurementTimer(): void {
    this.clearFirstMeasurementTimer();
    this.firstMeasurementTimer = setTimeout(() => {
      if (this.streamingState === 'waiting_for_data') {
        this.liveStore.setConnectionState('waiting_for_data');
      }
    }, this.config.firstMeasurementTimeoutMs);
  }

  private clearFirstMeasurementTimer(): void {
    if (this.firstMeasurementTimer !== null) {
      clearTimeout(this.firstMeasurementTimer);
      this.firstMeasurementTimer = null;
    }
  }

  private clearScanTimer(): void {
    if (this.scanTimeoutTimer !== null) {
      clearTimeout(this.scanTimeoutTimer);
      this.scanTimeoutTimer = null;
    }
  }

  private async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    code: WearableError['code'],
    message: string
  ): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new WearableError(code, message)), timeoutMs);
        }),
      ]);
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  private transitionSafe(next: ConnectionStatus, reason?: string): void {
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
