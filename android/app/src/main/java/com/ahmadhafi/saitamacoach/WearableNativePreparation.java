package com.ahmadhafi.saitamacoach;

import android.Manifest;
import android.annotation.TargetApi;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Phase 02 Native Android Preparation Helper for Coach Saitama.
 *
 * Provides:
 * - Trusted-origin verification for WebView JS bridge calls
 * - BLE hardware, adapter, and API-level runtime permission inspection (API 26-35)
 * - Health Connect provider availability and read-permission inspection (API 34+ platform & API 28-33 probe)
 *
 * Pure Android Platform SDK (zero external Maven dependencies, Java 11 compatible).
 */
public final class WearableNativePreparation {

    public static final String HEALTH_CONNECT_PROVIDER_PACKAGE = "com.google.android.apps.healthdata";
    public static final String GOOGLE_PLAY_SERVICES_PACKAGE = "com.google.android.gms";
    private static final long MIN_HEALTH_CONNECT_APK_VERSION_CODE = 100000L;

    public static final String[] HEALTH_CONNECT_READ_PERMISSIONS = new String[]{
        "android.permission.health.READ_STEPS",
        "android.permission.health.READ_HEART_RATE",
        "android.permission.health.READ_HEART_RATE_VARIABILITY",
        "android.permission.health.READ_RESTING_HEART_RATE",
        "android.permission.health.READ_SLEEP",
        "android.permission.health.READ_EXERCISE",
        "android.permission.health.READ_ACTIVE_CALORIES_BURNED",
        "android.permission.health.READ_TOTAL_CALORIES_BURNED",
        "android.permission.health.READ_DISTANCE",
        "android.permission.health.READ_WEIGHT",
        "android.permission.health.READ_BODY_FAT",
        "android.permission.health.READ_OXYGEN_SATURATION"
    };

    private WearableNativePreparation() {
        // Utility class
    }

    /**
     * Maps requested metric keys (comma-separated) to the exact subset of
     * Health Connect runtime permissions so the app never requests every
     * permission at once on first launch.
     */
    public static String[] resolvePermissionsForMetrics(String metricsCsv) {
        if (metricsCsv == null || metricsCsv.trim().isEmpty()) {
            return new String[0];
        }
        List<String> perms = new ArrayList<>();
        String[] parts = metricsCsv.split(",");
        for (String raw : parts) {
            String key = raw.trim().toLowerCase(Locale.US);
            String perm = null;
            if ("steps".equals(key)) perm = "android.permission.health.READ_STEPS";
            else if ("heart_rate".equals(key) || "heartrate".equals(key)) perm = "android.permission.health.READ_HEART_RATE";
            else if ("hrv_rmssd".equals(key) || "hrv".equals(key)) perm = "android.permission.health.READ_HEART_RATE_VARIABILITY";
            else if ("resting_heart_rate".equals(key)) perm = "android.permission.health.READ_RESTING_HEART_RATE";
            else if ("sleep".equals(key) || "sleep_duration".equals(key) || "sleep_stage".equals(key)) perm = "android.permission.health.READ_SLEEP";
            else if ("exercise".equals(key) || "exercise_session".equals(key)) perm = "android.permission.health.READ_EXERCISE";
            else if ("active_calories".equals(key)) perm = "android.permission.health.READ_ACTIVE_CALORIES_BURNED";
            else if ("total_calories".equals(key)) perm = "android.permission.health.READ_TOTAL_CALORIES_BURNED";
            else if ("distance".equals(key)) perm = "android.permission.health.READ_DISTANCE";
            else if ("weight".equals(key)) perm = "android.permission.health.READ_WEIGHT";
            else if ("body_fat".equals(key)) perm = "android.permission.health.READ_BODY_FAT";
            else if ("oxygen_saturation".equals(key) || "spo2".equals(key)) perm = "android.permission.health.READ_OXYGEN_SATURATION";
            if (perm != null && !perms.contains(perm)) {
                perms.add(perm);
            }
        }
        return perms.toArray(new String[0]);
    }

    public static boolean isGooglePlayServicesAvailable(Context context) {
        if (context == null) return false;
        try {
            context.getPackageManager().getPackageInfo(GOOGLE_PLAY_SERVICES_PACKAGE, 0);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static long getHealthConnectApkVersionCode(Context context) {
        if (context == null) return -1L;
        try {
            android.content.pm.PackageInfo info = context.getPackageManager().getPackageInfo(HEALTH_CONNECT_PROVIDER_PACKAGE, 0);
            if (Build.VERSION.SDK_INT >= 28) {
                return Api28PackageHelper.getLongVersionCode(info);
            }
            @SuppressWarnings("deprecation")
            long legacy = info.versionCode;
            return legacy;
        } catch (Throwable ignored) {
            return -1L;
        }
    }

    /**
     * Restricts sensitive native bridge operations (BLE & Health Connect) strictly
     * to trusted Coach Saitama origins or the user's configured Coach server host.
     */
    public static boolean isTrustedOrigin(String currentUrl, String savedServerUrl) {
        if (currentUrl == null || currentUrl.trim().isEmpty()) {
            return false;
        }
        try {
            Uri uri = Uri.parse(currentUrl.trim());
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null || host == null) {
                return false;
            }
            String lowerScheme = scheme.toLowerCase(Locale.US);
            String lowerHost = host.toLowerCase(Locale.US);

            if ("https".equals(lowerScheme)) {
                if ("www.coachsaitama.my.id".equals(lowerHost) || "coachsaitama.my.id".equals(lowerHost)) {
                    return true;
                }
            }

            if (savedServerUrl != null && !savedServerUrl.trim().isEmpty()) {
                Uri savedUri = Uri.parse(savedServerUrl.trim());
                String savedScheme = savedUri.getScheme();
                String savedHost = savedUri.getHost();
                if (savedScheme != null && savedHost != null
                    && lowerScheme.equalsIgnoreCase(savedScheme)
                    && lowerHost.equalsIgnoreCase(savedHost)) {
                    return true;
                }
            }
        } catch (Throwable ignored) {
            return false;
        }
        return false;
    }

    /**
     * Returns the exact runtime BLE permissions needed for the current Android API level:
     * - Android 12+ (API 31+): BLUETOOTH_SCAN (neverForLocation) + BLUETOOTH_CONNECT
     * - Android 8-11 (API 26-30): ACCESS_FINE_LOCATION (required by Android for BLE scanning)
     */
    public static String[] getRequiredBlePermissions() {
        if (Build.VERSION.SDK_INT >= 31) {
            return new String[]{
                "android.permission.BLUETOOTH_SCAN",
                "android.permission.BLUETOOTH_CONNECT"
            };
        }
        return new String[]{
            Manifest.permission.ACCESS_FINE_LOCATION
        };
    }

    public static String[] getMissingPermissions(Context context, String[] requested) {
        List<String> missing = new ArrayList<>();
        if (context == null || requested == null) {
            return new String[0];
        }
        for (String perm : requested) {
            try {
                if (context.checkSelfPermission(perm) != PackageManager.PERMISSION_GRANTED) {
                    missing.add(perm);
                }
            } catch (Throwable ignored) {
                missing.add(perm);
            }
        }
        return missing.toArray(new String[0]);
    }

    public static boolean isBleSupported(Context context) {
        try {
            return context != null
                && context.getPackageManager() != null
                && context.getPackageManager().hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE);
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static boolean isBluetoothEnabled(Context context) {
        try {
            if (context == null) return false;
            BluetoothManager bm = (BluetoothManager) context.getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = bm != null ? bm.getAdapter() : BluetoothAdapter.getDefaultAdapter();
            return adapter != null && adapter.isEnabled();
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static boolean isHealthConnectProviderInstalled(Context context) {
        if (Build.VERSION.SDK_INT >= 34) {
            return Api34HealthHelper.isPlatformServiceAvailable(context);
        }
        if (Build.VERSION.SDK_INT < 28 || context == null) {
            return false;
        }
        return getHealthConnectApkVersionCode(context) >= 0L;
    }

    public static String getHealthConnectAvailabilityStatus(Context context) {
        if (Build.VERSION.SDK_INT >= 34) {
            return Api34HealthHelper.isPlatformServiceAvailable(context)
                ? "available_platform_api34"
                : "unavailable_platform_service";
        }
        if (Build.VERSION.SDK_INT >= 28) {
            long versionCode = getHealthConnectApkVersionCode(context);
            if (versionCode < 0L) {
                return "provider_not_installed";
            }
            if (versionCode < MIN_HEALTH_CONNECT_APK_VERSION_CODE) {
                return "provider_update_required";
            }
            return "provider_installed_requires_androidx_client";
        }
        return "unsupported_android_version";
    }

    public static Intent createManageHealthPermissionsIntent(Context context) {
        if (Build.VERSION.SDK_INT >= 34) {
            return Api34HealthHelper.createManagePermissionsIntent(context);
        }
        Intent legacy = new Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS");
        legacy.setPackage(HEALTH_CONNECT_PROVIDER_PACKAGE);
        return legacy;
    }

    public static String buildCapabilitiesJson(Context context, boolean trustedOrigin) {
        JSONObject root = new JSONObject();
        try {
            root.put("platform", "android-native-webview");
            root.put("sdkInt", Build.VERSION.SDK_INT);
            root.put("trustedOrigin", trustedOrigin);
            root.put("googleServicesAvailable", isGooglePlayServicesAvailable(context));

            // BLE section
            JSONObject ble = new JSONObject();
            String[] bleReq = getRequiredBlePermissions();
            String[] bleMissing = getMissingPermissions(context, bleReq);
            ble.put("hardwareSupported", isBleSupported(context));
            ble.put("adapterEnabled", isBluetoothEnabled(context));
            ble.put("permissionsGranted", bleMissing.length == 0);
            ble.put("requiredPermissions", toJsonArray(bleReq));
            ble.put("missingPermissions", toJsonArray(bleMissing));
            root.put("ble", ble);

            // Health Connect section
            JSONObject hc = new JSONObject();
            String hcStatus = getHealthConnectAvailabilityStatus(context);
            String[] hcMissing = getMissingPermissions(context, HEALTH_CONNECT_READ_PERMISSIONS);
            long hcApkVersion = getHealthConnectApkVersionCode(context);
            hc.put("status", hcStatus);
            hc.put("providerAvailable", isHealthConnectProviderInstalled(context));
            hc.put("providerVersionCode", hcApkVersion);
            hc.put("platformApiSupported", Build.VERSION.SDK_INT >= 34);
            hc.put("garminHealthConnectSupported", Build.VERSION.SDK_INT >= 34);
            hc.put("privacyPolicyUrl", PermissionsRationaleActivity.PRIVACY_POLICY_URL);
            hc.put("declaredPermissions", toJsonArray(HEALTH_CONNECT_READ_PERMISSIONS));
            hc.put("missingPermissions", toJsonArray(hcMissing));
            hc.put("grantedCount", HEALTH_CONNECT_READ_PERMISSIONS.length - hcMissing.length);
            hc.put("totalCount", HEALTH_CONNECT_READ_PERMISSIONS.length);
            root.put("healthConnect", hc);
        } catch (Throwable ignored) {
            // Return best-effort JSON
        }
        return root.toString();
    }

    private static JSONArray toJsonArray(String[] items) {
        JSONArray arr = new JSONArray();
        if (items != null) {
            for (String item : items) {
                arr.put(item);
            }
        }
        return arr;
    }

    @TargetApi(28)
    private static final class Api28PackageHelper {
        static long getLongVersionCode(android.content.pm.PackageInfo info) {
            return info != null ? info.getLongVersionCode() : -1L;
        }
    }

    @TargetApi(34)
    private static final class Api34HealthHelper {
        static boolean isPlatformServiceAvailable(Context context) {
            if (context == null) return false;
            try {
                Object svc = context.getSystemService(Context.HEALTHCONNECT_SERVICE);
                return svc instanceof android.health.connect.HealthConnectManager;
            } catch (Throwable ignored) {
                return false;
            }
        }

        static Intent createManagePermissionsIntent(Context context) {
            Intent intent = new Intent(android.health.connect.HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS);
            if (context != null) {
                intent.putExtra(Intent.EXTRA_PACKAGE_NAME, context.getPackageName());
            }
            return intent;
        }
    }
}
