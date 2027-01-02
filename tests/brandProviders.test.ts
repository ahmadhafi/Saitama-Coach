import { describe, expect, it, vi } from 'vitest';
import {
  AMAZFIT_OFFICIAL_DOCS,
  AmazfitProvider,
  BrandSetupWizard,
  COROS_OFFICIAL_DOCS,
  CorosProvider,
  GARMIN_OFFICIAL_DOCS,
  GarminProvider,
  HEALTH_CONNECT_PERMISSION_MAP,
  HUAWEI_OFFICIAL_DOCS,
  HuaweiProvider,
  type NativeAndroidBridge,
  type NativeAndroidWearableCapabilities,
  SAMSUNG_OFFICIAL_DOCS,
  SamsungProvider,
  WearableManager,
  type WearOSCompanionExtensionPoint,
} from '../src/services/wearable';

function makeBridge(caps: NativeAndroidWearableCapabilities): NativeAndroidBridge {
  return {
    getWearableCapabilities: () => JSON.stringify(caps),
    bleStartScan: vi.fn(),
    bleStopScan: vi.fn(),
    bleConnect: vi.fn(),
    bleDisconnect: vi.fn(),
  };
}

function makeCaps(sdkInt: number, hcAvailable = true): NativeAndroidWearableCapabilities {
  const allPerms = Array.from(new Set(Object.values(HEALTH_CONNECT_PERMISSION_MAP)));
  return {
    platform: 'android-native-webview',
    sdkInt,
    trustedOrigin: true,
    googleServicesAvailable: hcAvailable,
    ble: {
      hardwareSupported: true,
      adapterEnabled: true,
      permissionsGranted: true,
      requiredPermissions: ['android.permission.BLUETOOTH_SCAN', 'android.permission.BLUETOOTH_CONNECT'],
      missingPermissions: [],
    },
    healthConnect: {
      status: hcAvailable ? (sdkInt >= 34 ? 'available_platform_api34' : 'provider_installed_requires_androidx_client') : 'unavailable_platform_service',
      providerAvailable: hcAvailable,
      platformApiSupported: sdkInt >= 34 && hcAvailable,
      garminHealthConnectSupported: sdkInt >= 34 && hcAvailable,
      declaredPermissions: hcAvailable ? allPerms : [],
      missingPermissions: [],
      grantedCount: hcAvailable ? allPerms.length : 0,
      totalCount: hcAvailable ? allPerms.length : 0,
    },
  };
}

describe('Phase 06 — Brand-Specific Smartwatch Integration', () => {
  describe('Provider 01 — Garmin', () => {
    it('enforces Android 14+ for official Garmin Connect -> Health Connect and does NOT assume HRV / Body Battery via HC', async () => {
      // Android 13 (API 33) -> official Garmin Health Connect path MUST be unsupported
      const mgr13 = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(33, true)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['com.garmin.android.apps.connectmobile'],
          readRecords: async () => [],
        },
      });
      const garmin13 = mgr13.getProvider<GarminProvider>('garmin')!;
      expect(garmin13.isAndroid14OrNewerForOfficialHistory()).toBe(false);
      const caps13 = await garmin13.getCapabilities();
      expect(caps13.detailed.steps.status).toBe('unsupported');
      expect(caps13.detailed.hrv.status).toBe('unsupported');

      const conn13 = await garmin13.connect({ preferredMethod: 'health_connect' });
      expect(conn13.ok).toBe(false);
      expect(conn13.status).toBe('unsupported');

      // Android 14+ (API 34) -> steps/sleep/weight supported when Garmin Connect detected, but HRV remains unsupported
      const mgr14 = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(34, true)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['com.garmin.android.apps.connectmobile'],
          readRecords: async () => [],
        },
      });
      const garmin14 = mgr14.getProvider<GarminProvider>('garmin')!;
      expect(garmin14.isAndroid14OrNewerForOfficialHistory()).toBe(true);
      const caps14 = await garmin14.getCapabilities();
      expect(caps14.detailed.steps.status).toBe('supported');
      expect(caps14.detailed.sleep.status).toBe('supported');
      expect(caps14.detailed.weight.status).toBe('supported');
      expect(caps14.detailed.hrv.status).toBe('unsupported');

      const guide = garmin14.getSetupInstructions('id');
      expect(guide.displayName).toBe('Garmin');
      expect(guide.companionAppName).toBe('Garmin Connect');
      expect(guide.minAndroidVersionForHistory).toBe(14);
      expect(guide.syncSteps).toHaveLength(6);
      expect(guide.liveHeartRateSteps).toHaveLength(4);
      expect(guide.officialDocs).toEqual(GARMIN_OFFICIAL_DOCS);
    });
  });

  describe('Provider 02 — Huawei', () => {
    it('marks Huawei Health Kit as REQUIRES_VENDOR_APPROVAL when unconfigured, handles missing Google Health Connect, and provides 6-step HR Data Broadcasts wizard', async () => {
      // Huawei phone WITHOUT Google Health Connect
      const mgrNoGms = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(34, false)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => [],
          readRecords: async () => [],
        },
      });
      const huawei = mgrNoGms.getProvider<HuaweiProvider>('huawei')!;
      const req = huawei.getHealthKitRequirements();
      expect(req.approvalStatus).toBe('REQUIRES_VENDOR_APPROVAL');
      expect(req.requiresHuaweiDeveloperAccount).toBe(true);
      expect(req.requiresHealthServiceKitApproval).toBe(true);
      expect(req.requiresAppGalleryConnect).toBe(true);
      expect(req.requiresSigningCertificateSha256Fingerprint).toBe(true);
      expect(req.clientSecretAllowedInApk).toBe(false);
      expect(req.requiredOAuthScopes.length).toBeGreaterThan(0);

      expect(huawei.hasGoogleHealthConnectOnDevice()).toBe(false);
      const caps = await huawei.getCapabilities();
      expect(caps.detailed.steps.status).toBe('unavailable');
      expect(caps.detailed.liveHeartRate.status).toBe('supported');

      const guide = huawei.getSetupInstructions('id');
      expect(guide.displayName).toBe('Huawei');
      expect(guide.companionAppName).toBe('Huawei Health');
      expect(guide.vendorApprovalStatus).toBe('REQUIRES_VENDOR_APPROVAL');
      expect(guide.liveHeartRateSteps).toHaveLength(6);
      expect(guide.officialDocs).toEqual(HUAWEI_OFFICIAL_DOCS);
    });
  });

  describe('Provider 03 — Samsung Galaxy Watch', () => {
    it('exposes Samsung Galaxy Watch 9-step Samsung Health wizard and Wear OS Health Services / Data Layer bridge interfaces', async () => {
      const wearOsExt: WearOSCompanionExtensionPoint = {
        id: 'coach-saitama-wearos-contract',
        supportedBrands: ['samsung'],
        healthServices: {
          isExerciseHeartRateSupported: async () => true,
          isPassiveMonitoringSupported: async () => true,
        },
        dataLayer: {
          capabilityName: 'coach_saitama_wear_hr',
          heartRateMessagePath: '/saitama/live_hr',
          getConnectedWatchNodes: async () => [],
          sendControlCommand: async () => false,
          subscribeHeartRateMessages: () => () => {},
        },
        isCompanionInstalled: async () => false,
        startLiveHeartRateStream: async () => ({
          ok: false,
          status: 'unavailable',
          streamingState: 'unavailable',
          errorCode: 'WEAR_OS_COMPANION_REQUIRED',
        }),
        stopLiveHeartRateStream: async () => {},
      };

      const mgr = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(35, true)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['com.sec.android.app.shealth'],
          readRecords: async () => [],
        },
        samsungWearOsCompanion: wearOsExt,
      });

      const samsung = mgr.getProvider<SamsungProvider>('samsung')!;
      expect(samsung.displayName).toBe('Samsung Galaxy Watch');
      expect(samsung.getWearOSHealthServicesBridge()).toBeDefined();
      expect(samsung.getWearOSDataLayerBridge()?.heartRateMessagePath).toBe('/saitama/live_hr');

      const guide = samsung.getSetupInstructions('id');
      expect(guide.companionAppName).toBe('Samsung Health');
      expect(guide.syncSteps).toHaveLength(9);
      expect(guide.officialDocs).toEqual(SAMSUNG_OFFICIAL_DOCS);
    });
  });

  describe('Provider 04 — Amazfit', () => {
    it('verifies Zepp and compatible external Health Connect sources and provides 3 incompatible fallback options without legacy Google Fit dependency', async () => {
      const mgr = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(35, true)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['nl.appyhapps.healthsync'],
          readRecords: async () => [],
        },
      });

      const amazfit = mgr.getProvider<AmazfitProvider>('amazfit')!;
      const detected = await amazfit.detectCompatibleSources();
      expect(detected.directZeppDetected).toBe(false);
      expect(detected.externalIntermediarySources).toHaveLength(1);
      expect(detected.externalIntermediarySources[0]?.packageName).toBe('nl.appyhapps.healthsync');

      const guide = amazfit.getSetupInstructions('id');
      expect(guide.displayName).toBe('Amazfit');
      expect(guide.companionAppName).toBe('Zepp');
      expect(guide.companionAppPackage).toBe('com.huami.watch.hmwatchmanager');
      expect(guide.fallbackOptions?.map((f) => f.id)).toEqual([
        'sync_available_health_data',
        'connect_external_hrm',
        'view_compatible_requirements',
      ]);
      expect(guide.officialDocs).toEqual(AMAZFIT_OFFICIAL_DOCS);
    });
  });

  describe('Provider 05 — COROS', () => {
    it('provides 9-step Health Connect sync wizard, 6-step Broadcast HR live wizard, and forbids auto-unpairing', async () => {
      const mgr = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(35, true)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['com.coros.coros'],
          readRecords: async () => [],
        },
      });

      const coros = mgr.getProvider<CorosProvider>('coros')!;
      expect(coros.autoUnpairAllowed).toBe(false);

      const guide = coros.getSetupInstructions('id');
      expect(guide.displayName).toBe('COROS');
      expect(guide.companionAppName).toBe('COROS App');
      expect(guide.syncSteps).toHaveLength(9);
      expect(guide.liveHeartRateSteps).toHaveLength(6);
      expect(guide.warnings?.length).toBeGreaterThan(0);
      expect(guide.officialDocs).toEqual(COROS_OFFICIAL_DOCS);
    });
  });

  describe('BrandSetupWizard Integration', () => {
    it('inspects all 6 providers cleanly and NEVER claims VERIFIED ON DEVICE without physical testing', async () => {
      const mgr = new WearableManager({
        bridgeProvider: () => makeBridge(makeCaps(35, true)),
        healthConnectTransport: {
          listDetectedDataOrigins: async () => ['com.garmin.android.apps.connectmobile', 'com.sec.android.app.shealth'],
          readRecords: async () => [],
        },
      });

      const wizard = new BrandSetupWizard(mgr);
      const states = await wizard.inspectAllTargetBrands('id');
      expect(states).toHaveLength(6);

      for (const st of states) {
        expect(st.physicalTestingBadge).toBe('REQUIRES DEVICE TEST');
        expect(st.historyBadge).not.toBe('VERIFIED ON DEVICE');
        expect(st.liveHeartRateBadge).not.toBe('VERIFIED ON DEVICE');
      }

      const huaweiState = states.find((s) => s.brand === 'huawei');
      expect(huaweiState?.historyBadge).toBe('REQUIRES VENDOR APPROVAL');
    });
  });
});
