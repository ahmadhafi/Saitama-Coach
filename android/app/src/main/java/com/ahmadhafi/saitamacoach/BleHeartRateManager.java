package com.ahmadhafi.saitamacoach;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.util.Base64;
import android.util.SparseArray;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Coach Saitama — Native Android Bluetooth Low Energy Heart Rate Manager (Phase 05).
 *
 * Implements standard Bluetooth SIG GATT Heart Rate Service on Android 8-15 (API 26-35)
 * without relying on navigator.bluetooth inside WebView:
 * - Heart Rate Service:        0000180d-0000-1000-8000-00805f9b34fb
 * - Heart Rate Measurement:    00002a37-0000-1000-8000-00805f9b34fb
 * - Body Sensor Location:      00002a38-0000-1000-8000-00805f9b34fb (optional)
 * - Battery Service:           0000180f-0000-1000-8000-00805f9b34fb (optional)
 * - Battery Level:             00002a19-0000-1000-8000-00805f9b34fb (optional)
 * - CCCD Notification Enable:  00002902-0000-1000-8000-00805f9b34fb
 *
 * Supports Garmin, Huawei, Samsung (when BLE 0x180D broadcast is available), Amazfit,
 * COROS, and generic BLE chest straps/HRM sensors.
 */
public final class BleHeartRateManager {

    public static final UUID HR_SERVICE_UUID = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb");
    public static final UUID HR_MEASUREMENT_UUID = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb");
    public static final UUID BODY_SENSOR_LOCATION_UUID = UUID.fromString("00002a38-0000-1000-8000-00805f9b34fb");
    public static final UUID BATTERY_SERVICE_UUID = UUID.fromString("0000180f-0000-1000-8000-00805f9b34fb");
    public static final UUID BATTERY_LEVEL_UUID = UUID.fromString("00002a19-0000-1000-8000-00805f9b34fb");
    public static final UUID DEVICE_INFO_SERVICE_UUID = UUID.fromString("0000180a-0000-1000-8000-00805f9b34fb");
    public static final UUID MANUFACTURER_NAME_UUID = UUID.fromString("00002a29-0000-1000-8000-00805f9b34fb");
    public static final UUID CCCD_UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");

    private static final int DEFAULT_SCAN_TIMEOUT_MS = 15000;
    private static final int MAX_FALLBACK_SCAN_TIMEOUT_MS = 15000;
    private static final int CONNECTION_TIMEOUT_MS = 15000;

    public interface EventSink {
        void onBleEvent(String jsonPayload);
    }

    private final Context appContext;
    private final EventSink eventSink;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Map<String, BluetoothDevice> discoveredDevices = new ConcurrentHashMap<>();

    private BluetoothLeScanner activeScanner;
    private ScanCallback activeScanCallback;
    private Runnable scanTimeoutRunnable;
    private Runnable connectTimeoutRunnable;

    private BluetoothGatt activeGatt;
    private BluetoothGattCharacteristic activeHrChar;
    private String activeDeviceAddress;
    private String activeDeviceName;
    private volatile boolean isScanning = false;
    private volatile boolean deliberateDisconnect = false;
    private final List<BluetoothGattCharacteristic> optionalReadQueue = new ArrayList<>();

    public BleHeartRateManager(Context context, EventSink sink) {
        this.appContext = context.getApplicationContext();
        this.eventSink = sink;
    }

    private BluetoothAdapter getAdapter() {
        try {
            BluetoothManager bm = (BluetoothManager) appContext.getSystemService(Context.BLUETOOTH_SERVICE);
            return bm != null ? bm.getAdapter() : BluetoothAdapter.getDefaultAdapter();
        } catch (Throwable ignored) {
            return null;
        }
    }

    private boolean hasBlePermissions() {
        String[] req = WearableNativePreparation.getRequiredBlePermissions();
        return WearableNativePreparation.getMissingPermissions(appContext, req).length == 0;
    }

    @SuppressLint("MissingPermission")
    public synchronized void startScan(boolean unfilteredFallback, int requestedTimeoutMs) {
        if (!WearableNativePreparation.isBleSupported(appContext)) {
            emitError("BLE_UNSUPPORTED", "Bluetooth Low Energy is not supported on this device.");
            return;
        }
        if (!hasBlePermissions()) {
            emitError("BLE_PERMISSION_DENIED", "Bluetooth permissions are required before scanning.");
            return;
        }
        BluetoothAdapter adapter = getAdapter();
        if (adapter == null || !adapter.isEnabled()) {
            emitError("BLE_DISABLED", "Bluetooth is turned off.");
            return;
        }

        stopScanInternal("restarted");
        discoveredDevices.clear();

        BluetoothLeScanner scanner = adapter.getBluetoothLeScanner();
        if (scanner == null) {
            emitError("BLE_UNSUPPORTED", "BluetoothLeScanner is unavailable.");
            return;
        }

        int timeoutMs = requestedTimeoutMs > 0 ? requestedTimeoutMs : DEFAULT_SCAN_TIMEOUT_MS;
        if (unfilteredFallback && timeoutMs > MAX_FALLBACK_SCAN_TIMEOUT_MS) {
            timeoutMs = MAX_FALLBACK_SCAN_TIMEOUT_MS;
        }

        List<ScanFilter> filters = new ArrayList<>();
        if (!unfilteredFallback) {
            filters.add(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(HR_SERVICE_UUID)).build());
        }

        ScanSettings settings = new ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build();

        activeScanner = scanner;
        activeScanCallback = new ScanCallback() {
            @Override
            public void onScanResult(int callbackType, ScanResult result) {
                handleScanResult(result);
            }

            @Override
            public void onBatchScanResults(List<ScanResult> results) {
                if (results == null) return;
                for (ScanResult r : results) {
                    handleScanResult(r);
                }
            }

            @Override
            public void onScanFailed(int errorCode) {
                isScanning = false;
                cancelScanTimeout();
                emitError("BLE_SCAN_FAILED", "BLE scan failed with Android error code " + errorCode);
            }
        };

        try {
            if (filters.isEmpty()) {
                scanner.startScan(Collections.<ScanFilter>emptyList(), settings, activeScanCallback);
            } else {
                scanner.startScan(filters, settings, activeScanCallback);
            }
            isScanning = true;
            JSONObject ev = new JSONObject();
            ev.put("type", "scan_started");
            ev.put("unfilteredFallback", unfilteredFallback);
            ev.put("timeoutMs", timeoutMs);
            emit(ev);

            final int appliedTimeout = timeoutMs;
            scanTimeoutRunnable = new Runnable() {
                @Override
                public void run() {
                    stopScanInternal("timeout");
                }
            };
            mainHandler.postDelayed(scanTimeoutRunnable, appliedTimeout);
        } catch (Throwable t) {
            isScanning = false;
            emitError("BLE_SCAN_FAILED", "Unable to start BLE scan.");
        }
    }

    @SuppressLint("MissingPermission")
    private void handleScanResult(ScanResult result) {
        if (result == null || result.getDevice() == null) return;
        BluetoothDevice device = result.getDevice();
        String address = device.getAddress();
        if (address == null || address.trim().isEmpty()) return;

        discoveredDevices.put(address, device);

        ScanRecord record = result.getScanRecord();
        String name = null;
        try {
            name = device.getName();
        } catch (Throwable ignored) {
            // Safe fallback
        }
        if ((name == null || name.trim().isEmpty()) && record != null) {
            name = record.getDeviceName();
        }

        boolean hasHrUuid = false;
        Integer manufacturerCompanyId = null;
        if (record != null) {
            List<ParcelUuid> uuids = record.getServiceUuids();
            if (uuids != null) {
                for (ParcelUuid u : uuids) {
                    if (u != null && HR_SERVICE_UUID.equals(u.getUuid())) {
                        hasHrUuid = true;
                        break;
                    }
                }
            }
            SparseArray<byte[]> mfg = record.getManufacturerSpecificData();
            if (mfg != null && mfg.size() > 0) {
                manufacturerCompanyId = mfg.keyAt(0);
            }
        }

        try {
            JSONObject ev = new JSONObject();
            ev.put("type", "device_found");
            ev.put("id", address);
            ev.put("name", name != null ? name.trim() : "");
            ev.put("rssi", result.getRssi());
            ev.put("hasHeartRateService", hasHrUuid);
            if (manufacturerCompanyId != null) {
                ev.put("manufacturerCompanyId", manufacturerCompanyId.intValue());
            }
            emit(ev);
        } catch (Throwable ignored) {
            // Safe fallback
        }
    }

    public synchronized void stopScan() {
        stopScanInternal("cancelled");
    }

    @SuppressLint("MissingPermission")
    private void stopScanInternal(String reason) {
        cancelScanTimeout();
        if (isScanning && activeScanner != null && activeScanCallback != null) {
            try {
                activeScanner.stopScan(activeScanCallback);
            } catch (Throwable ignored) {
                // Safe cleanup
            }
        }
        boolean wasScanning = isScanning;
        isScanning = false;
        activeScanCallback = null;
        activeScanner = null;

        if (wasScanning) {
            try {
                JSONObject ev = new JSONObject();
                ev.put("type", "scan_stopped");
                ev.put("reason", reason);
                emit(ev);
            } catch (Throwable ignored) {
                // Ignore
            }
        }
    }

    @SuppressLint("MissingPermission")
    public synchronized void connect(String deviceAddress) {
        if (deviceAddress == null || deviceAddress.trim().isEmpty()) {
            emitError("BLE_DEVICE_NOT_FOUND", "Device address is required.");
            return;
        }
        if (!WearableNativePreparation.isBleSupported(appContext)) {
            emitError("BLE_UNSUPPORTED", "Bluetooth Low Energy is not supported.");
            return;
        }
        if (!hasBlePermissions()) {
            emitError("BLE_PERMISSION_DENIED", "Bluetooth permissions are required to connect.");
            return;
        }
        BluetoothAdapter adapter = getAdapter();
        if (adapter == null || !adapter.isEnabled()) {
            emitError("BLE_DISABLED", "Bluetooth is disabled.");
            return;
        }

        // Stop active scan before initiating GATT connection for reliable Android BLE radio stability
        stopScanInternal("connecting");
        cleanupGattInternal(false);

        BluetoothDevice target = discoveredDevices.get(deviceAddress.trim());
        if (target == null) {
            try {
                target = adapter.getRemoteDevice(deviceAddress.trim());
            } catch (Throwable ignored) {
                target = null;
            }
        }
        if (target == null) {
            emitError("BLE_DEVICE_NOT_FOUND", "Bluetooth device not found.");
            return;
        }

        deliberateDisconnect = false;
        activeDeviceAddress = target.getAddress();
        try {
            String devName = target.getName();
            activeDeviceName = (devName != null && !devName.trim().isEmpty()) ? devName.trim() : "BLE Heart Rate Monitor";
        } catch (Throwable ignored) {
            activeDeviceName = "BLE Heart Rate Monitor";
        }

        try {
            JSONObject ev = new JSONObject();
            ev.put("type", "connecting");
            ev.put("id", activeDeviceAddress);
            ev.put("name", activeDeviceName);
            emit(ev);
        } catch (Throwable ignored) {
            // Ignore
        }

        cancelConnectTimeout();
        connectTimeoutRunnable = new Runnable() {
            @Override
            public void run() {
                cleanupGattInternal(false);
                emitError("BLE_CONNECTION_TIMEOUT", "BLE connection timed out after 15 seconds.");
            }
        };
        mainHandler.postDelayed(connectTimeoutRunnable, CONNECTION_TIMEOUT_MS);

        try {
            activeGatt = target.connectGatt(appContext, false, gattCallback, BluetoothDevice.TRANSPORT_LE);
            if (activeGatt == null) {
                cancelConnectTimeout();
                emitError("BLE_CONNECTION_FAILED", "connectGatt returned null.");
            }
        } catch (Throwable t) {
            cancelConnectTimeout();
            emitError("BLE_CONNECTION_FAILED", "Failed to open GATT connection.");
        }
    }

    @SuppressLint("MissingPermission")
    public synchronized void stopNotifications() {
        if (activeGatt != null && activeHrChar != null) {
            try {
                activeGatt.setCharacteristicNotification(activeHrChar, false);
                BluetoothGattDescriptor cccd = activeHrChar.getDescriptor(CCCD_UUID);
                if (cccd != null) {
                    writeDescriptorCompat(activeGatt, cccd, BluetoothGattDescriptor.DISABLE_NOTIFICATION_VALUE);
                }
            } catch (Throwable ignored) {
                // Safe cleanup
            }
        }
    }

    public synchronized void disconnect() {
        deliberateDisconnect = true;
        stopScanInternal("disconnected");
        cleanupGattInternal(true);
    }

    public synchronized void destroy() {
        deliberateDisconnect = true;
        stopScanInternal("destroyed");
        cleanupGattInternal(false);
        discoveredDevices.clear();
    }

    @SuppressLint("MissingPermission")
    private void cleanupGattInternal(boolean emitDisconnectedEvent) {
        cancelConnectTimeout();
        optionalReadQueue.clear();
        BluetoothGatt gatt = activeGatt;
        BluetoothGattCharacteristic hrChar = activeHrChar;
        String prevId = activeDeviceAddress;

        activeGatt = null;
        activeHrChar = null;

        if (gatt != null) {
            try {
                if (hrChar != null) {
                    gatt.setCharacteristicNotification(hrChar, false);
                }
            } catch (Throwable ignored) {
                // Ignore
            }
            try {
                gatt.disconnect();
            } catch (Throwable ignored) {
                // Ignore
            }
            try {
                gatt.close();
            } catch (Throwable ignored) {
                // Ignore
            }
        }

        if (emitDisconnectedEvent) {
            try {
                JSONObject ev = new JSONObject();
                ev.put("type", "disconnected");
                ev.put("id", prevId != null ? prevId : "");
                ev.put("deliberate", true);
                emit(ev);
            } catch (Throwable ignored) {
                // Ignore
            }
        }
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @SuppressLint("MissingPermission")
        @Override
        public void onConnectionStateChange(BluetoothGatt gatt, int status, int newState) {
            if (gatt != activeGatt) return;

            if (status != BluetoothGatt.GATT_SUCCESS && newState != BluetoothProfile.STATE_CONNECTED) {
                boolean wasDeliberate = deliberateDisconnect;
                cleanupGattInternal(false);
                try {
                    JSONObject ev = new JSONObject();
                    ev.put("type", "disconnected");
                    ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                    ev.put("deliberate", wasDeliberate);
                    ev.put("gattStatus", status);
                    emit(ev);
                } catch (Throwable ignored) {
                    // Ignore
                }
                return;
            }

            if (newState == BluetoothProfile.STATE_CONNECTED) {
                try {
                    JSONObject ev = new JSONObject();
                    ev.put("type", "connected");
                    ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                    ev.put("name", activeDeviceName != null ? activeDeviceName : "");
                    emit(ev);
                } catch (Throwable ignored) {
                    // Ignore
                }
                try {
                    if (!gatt.discoverServices()) {
                        cleanupGattInternal(false);
                        emitError("BLE_CONNECTION_FAILED", "discoverServices() failed.");
                    }
                } catch (Throwable t) {
                    cleanupGattInternal(false);
                    emitError("BLE_CONNECTION_FAILED", "Failed while discovering GATT services.");
                }
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                boolean wasDeliberate = deliberateDisconnect;
                cleanupGattInternal(false);
                try {
                    JSONObject ev = new JSONObject();
                    ev.put("type", "disconnected");
                    ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                    ev.put("deliberate", wasDeliberate);
                    ev.put("gattStatus", status);
                    emit(ev);
                } catch (Throwable ignored) {
                    // Ignore
                }
            }
        }

        @SuppressLint("MissingPermission")
        @Override
        public void onServicesDiscovered(BluetoothGatt gatt, int status) {
            if (gatt != activeGatt) return;
            cancelConnectTimeout();

            if (status != BluetoothGatt.GATT_SUCCESS) {
                cleanupGattInternal(false);
                emitError("BLE_CONNECTION_FAILED", "GATT service discovery failed (" + status + ").");
                return;
            }

            BluetoothGattService hrService = gatt.getService(HR_SERVICE_UUID);
            if (hrService == null) {
                cleanupGattInternal(false);
                emitError("BLE_HEART_RATE_SERVICE_MISSING", "Heart Rate Service (0x180D) was not found on device.");
                return;
            }

            BluetoothGattCharacteristic hrChar = hrService.getCharacteristic(HR_MEASUREMENT_UUID);
            if (hrChar == null) {
                cleanupGattInternal(false);
                emitError("BLE_CHARACTERISTIC_UNSUPPORTED", "Heart Rate Measurement characteristic (0x2A37) not found.");
                return;
            }

            int props = hrChar.getProperties();
            if ((props & BluetoothGattCharacteristic.PROPERTY_NOTIFY) == 0) {
                cleanupGattInternal(false);
                emitError("BLE_CHARACTERISTIC_UNSUPPORTED", "Heart Rate Measurement characteristic does not support NOTIFY.");
                return;
            }

            BluetoothGattDescriptor cccd = hrChar.getDescriptor(CCCD_UUID);
            if (cccd == null) {
                cleanupGattInternal(false);
                emitError("BLE_CHARACTERISTIC_UNSUPPORTED", "CCCD descriptor (0x2902) missing on Heart Rate Measurement.");
                return;
            }

            activeHrChar = hrChar;

            // Queue OPTIONAL characteristics (NEVER fail connection if missing)
            optionalReadQueue.clear();
            BluetoothGattCharacteristic sensorLoc = hrService.getCharacteristic(BODY_SENSOR_LOCATION_UUID);
            if (sensorLoc != null) {
                optionalReadQueue.add(sensorLoc);
            }
            BluetoothGattService batteryService = gatt.getService(BATTERY_SERVICE_UUID);
            if (batteryService != null) {
                BluetoothGattCharacteristic batteryChar = batteryService.getCharacteristic(BATTERY_LEVEL_UUID);
                if (batteryChar != null) {
                    optionalReadQueue.add(batteryChar);
                }
            }
            BluetoothGattService devInfoService = gatt.getService(DEVICE_INFO_SERVICE_UUID);
            if (devInfoService != null) {
                BluetoothGattCharacteristic mfgChar = devInfoService.getCharacteristic(MANUFACTURER_NAME_UUID);
                if (mfgChar != null) {
                    optionalReadQueue.add(mfgChar);
                }
            }

            try {
                boolean notifOk = gatt.setCharacteristicNotification(hrChar, true);
                boolean writeOk = writeDescriptorCompat(gatt, cccd, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                if (!notifOk || !writeOk) {
                    cleanupGattInternal(false);
                    emitError("BLE_CHARACTERISTIC_UNSUPPORTED", "Failed to enable Heart Rate Measurement notifications.");
                    return;
                }

                JSONObject ev = new JSONObject();
                ev.put("type", "services_verified");
                ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                ev.put("name", activeDeviceName != null ? activeDeviceName : "");
                ev.put("hasBatteryService", batteryService != null);
                ev.put("hasBodySensorLocation", sensorLoc != null);
                emit(ev);
            } catch (Throwable t) {
                cleanupGattInternal(false);
                emitError("BLE_CONNECTION_FAILED", "Error subscribing to Heart Rate notifications.");
            }
        }

        @Override
        public void onDescriptorWrite(BluetoothGatt gatt, BluetoothGattDescriptor descriptor, int status) {
            if (gatt != activeGatt) return;
            // Start reading optional characteristics only after HR notification CCCD write completes
            readNextOptionalCharacteristic(gatt);
        }

        @SuppressWarnings("deprecation")
        @Override
        public void onCharacteristicChanged(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic) {
            if (Build.VERSION.SDK_INT >= 33) return;
            if (gatt != activeGatt || characteristic == null) return;
            handleCharacteristicValueChanged(characteristic.getUuid(), characteristic.getValue());
        }

        @Override
        public void onCharacteristicChanged(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic, byte[] value) {
            if (gatt != activeGatt || characteristic == null) return;
            handleCharacteristicValueChanged(characteristic.getUuid(), value);
        }

        @SuppressWarnings("deprecation")
        @Override
        public void onCharacteristicRead(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic, int status) {
            if (Build.VERSION.SDK_INT >= 33) return;
            if (gatt != activeGatt || characteristic == null) return;
            if (status == BluetoothGatt.GATT_SUCCESS) {
                handleOptionalCharacteristicRead(characteristic.getUuid(), characteristic.getValue());
            }
            readNextOptionalCharacteristic(gatt);
        }

        @Override
        public void onCharacteristicRead(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic, byte[] value, int status) {
            if (gatt != activeGatt || characteristic == null) return;
            if (status == BluetoothGatt.GATT_SUCCESS) {
                handleOptionalCharacteristicRead(characteristic.getUuid(), value);
            }
            readNextOptionalCharacteristic(gatt);
        }
    };

    private void handleCharacteristicValueChanged(UUID uuid, byte[] value) {
        if (!HR_MEASUREMENT_UUID.equals(uuid) || value == null || value.length == 0) {
            return;
        }
        try {
            JSONObject ev = new JSONObject();
            ev.put("type", "hr_packet");
            ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
            ev.put("name", activeDeviceName != null ? activeDeviceName : "");
            ev.put("payloadBase64", Base64.encodeToString(value, Base64.NO_WRAP));
            ev.put("timestampMs", System.currentTimeMillis());
            emit(ev);
        } catch (Throwable ignored) {
            // Ignore
        }
    }

    private void handleOptionalCharacteristicRead(UUID uuid, byte[] value) {
        if (uuid == null || value == null || value.length == 0) return;
        try {
            if (BATTERY_LEVEL_UUID.equals(uuid)) {
                int batteryPct = value[0] & 0xFF;
                if (batteryPct <= 100) {
                    JSONObject ev = new JSONObject();
                    ev.put("type", "battery_level");
                    ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                    ev.put("batteryPercent", batteryPct);
                    emit(ev);
                }
            } else if (BODY_SENSOR_LOCATION_UUID.equals(uuid)) {
                int code = value[0] & 0xFF;
                JSONObject ev = new JSONObject();
                ev.put("type", "body_sensor_location");
                ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                ev.put("locationCode", code);
                emit(ev);
            } else if (MANUFACTURER_NAME_UUID.equals(uuid)) {
                String mfg = new String(value, java.nio.charset.StandardCharsets.UTF_8).trim();
                if (!mfg.isEmpty()) {
                    JSONObject ev = new JSONObject();
                    ev.put("type", "manufacturer_name");
                    ev.put("id", activeDeviceAddress != null ? activeDeviceAddress : "");
                    ev.put("manufacturerName", mfg);
                    emit(ev);
                }
            }
        } catch (Throwable ignored) {
            // Optional reads must never disrupt HR streaming
        }
    }

    @SuppressLint("MissingPermission")
    private void readNextOptionalCharacteristic(BluetoothGatt gatt) {
        if (gatt == null || gatt != activeGatt || optionalReadQueue.isEmpty()) return;
        BluetoothGattCharacteristic next = optionalReadQueue.remove(0);
        try {
            if (!gatt.readCharacteristic(next)) {
                readNextOptionalCharacteristic(gatt);
            }
        } catch (Throwable ignored) {
            readNextOptionalCharacteristic(gatt);
        }
    }

    @SuppressLint("MissingPermission")
    @SuppressWarnings("deprecation")
    private boolean writeDescriptorCompat(BluetoothGatt gatt, BluetoothGattDescriptor desc, byte[] value) {
        if (Build.VERSION.SDK_INT >= 33) {
            return Api33BleHelper.writeDescriptor(gatt, desc, value);
        }
        desc.setValue(value);
        return gatt.writeDescriptor(desc);
    }

    private void cancelScanTimeout() {
        if (scanTimeoutRunnable != null) {
            mainHandler.removeCallbacks(scanTimeoutRunnable);
            scanTimeoutRunnable = null;
        }
    }

    private void cancelConnectTimeout() {
        if (connectTimeoutRunnable != null) {
            mainHandler.removeCallbacks(connectTimeoutRunnable);
            connectTimeoutRunnable = null;
        }
    }

    private void emitError(String code, String message) {
        try {
            JSONObject ev = new JSONObject();
            ev.put("type", "error");
            ev.put("errorCode", code);
            ev.put("message", message);
            emit(ev);
        } catch (Throwable ignored) {
            // Ignore
        }
    }

    private void emit(JSONObject ev) {
        if (eventSink != null && ev != null) {
            eventSink.onBleEvent(ev.toString());
        }
    }

    @TargetApi(33)
    private static final class Api33BleHelper {
        @SuppressLint("MissingPermission")
        static boolean writeDescriptor(BluetoothGatt gatt, BluetoothGattDescriptor desc, byte[] value) {
            try {
                return gatt.writeDescriptor(desc, value) == android.bluetooth.BluetoothStatusCodes.SUCCESS;
            } catch (Throwable ignored) {
                return false;
            }
        }
    }
}
