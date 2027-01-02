/**
 * Phase 09 — Step 3 (User Data Isolation) & Step 7 (Feature Control)
 *
 * - Minimal wearable feature flag that can disable the wearable integration cleanly
 *   with automatic fallback to stable pre-wearable behavior.
 * - Per-user local preference isolation (keyed strictly by userId, NEVER shared across accounts).
 * - Explicit per-account Health Connect link confirmation so switching Coach Saitama accounts
 *   on the same Android phone NEVER automatically imports the device owner's health history
 *   into a different account.
 * - Public diagnostics sanitizer stripping device IDs, MACs, tokens, and raw health values.
 */

export interface WearableFeatureConfig {
  /** Global master switch for wearable integration (can be disabled without breaking workouts) */
  wearableIntegrationEnabled: boolean;
  /** Cloud upload of raw Health Connect data stays strictly OFF unless user explicitly opts in */
  cloudHealthUploadEnabled: boolean;
}

export interface UserWearablePrivacyState {
  userId: string;
  /** Must be explicitly confirmed per Coach Saitama account on shared Android devices */
  healthConnectLinkedConfirmed: boolean;
  healthConnectLinkedAtISO: string | null;
  /** Independent toggle (Privacy Action #2): disabling stops automatic syncs while keeping manual sync & perms */
  autoHealthSyncEnabled: boolean;
  /** Optional remembered BLE device metadata (only device label + brand; cleared on Forget Device or logout) */
  rememberedDeviceId: string | null;
  rememberedDeviceName: string | null;
}

const FEATURE_FLAG_STORAGE_KEY = 'saitama_wearable_feature_enabled';
const USER_PRIVACY_PREFIX = 'saitama_wearable_user_v1:';
let memoryFeatureOverride: boolean | null = null;

function safeGetStorage(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // Ignore restricted/private browsing storage errors
  }
}

function safeRemoveStorage(key: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

/**
 * Resolves the wearable integration feature flag.
 * - Test/local dev defaults to `true` so automated test paths exercise the new integration.
 * - Can be disabled at build time (`VITE_WEARABLE_ENABLED=false`) or runtime (`localStorage` / in-memory override)
 *   without altering production state automatically.
 */
export function getWearableFeatureConfig(): WearableFeatureConfig {
  if (memoryFeatureOverride !== null) {
    return { wearableIntegrationEnabled: memoryFeatureOverride, cloudHealthUploadEnabled: false };
  }

  const override = safeGetStorage(FEATURE_FLAG_STORAGE_KEY);
  if (override === 'false' || override === '0') {
    return { wearableIntegrationEnabled: false, cloudHealthUploadEnabled: false };
  }
  if (override === 'true' || override === '1') {
    return { wearableIntegrationEnabled: true, cloudHealthUploadEnabled: false };
  }

  const envFlag =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_WEARABLE_ENABLED'];
  if (envFlag === 'false' || envFlag === '0') {
    return { wearableIntegrationEnabled: false, cloudHealthUploadEnabled: false };
  }

  return {
    wearableIntegrationEnabled: true,
    cloudHealthUploadEnabled: false,
  };
}

export function setWearableFeatureOverride(enabled: boolean | null): void {
  memoryFeatureOverride = enabled;
  if (enabled === null) {
    safeRemoveStorage(FEATURE_FLAG_STORAGE_KEY);
  } else {
    safeSetStorage(FEATURE_FLAG_STORAGE_KEY, enabled ? 'true' : 'false');
  }
}

/**
 * Manages per-user privacy/consent state without ever storing vendor passwords,
 * OAuth secrets, Garmin/Huawei/Samsung/Zepp/COROS credentials, or raw health values.
 */
export class WearableUserPrivacyStore {
  private readonly memory = new Map<string, UserWearablePrivacyState>();

  getState(userId: string): UserWearablePrivacyState {
    const cleanId = userId.trim() || 'local_user';
    const mem = this.memory.get(cleanId);
    if (mem) return { ...mem };

    const raw = safeGetStorage(USER_PRIVACY_PREFIX + cleanId);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<UserWearablePrivacyState>;
        const state: UserWearablePrivacyState = {
          userId: cleanId,
          healthConnectLinkedConfirmed: Boolean(parsed.healthConnectLinkedConfirmed),
          healthConnectLinkedAtISO:
            typeof parsed.healthConnectLinkedAtISO === 'string'
              ? parsed.healthConnectLinkedAtISO
              : null,
          autoHealthSyncEnabled:
            typeof parsed.autoHealthSyncEnabled === 'boolean'
              ? parsed.autoHealthSyncEnabled
              : true,
          rememberedDeviceId:
            typeof parsed.rememberedDeviceId === 'string' ? parsed.rememberedDeviceId : null,
          rememberedDeviceName:
            typeof parsed.rememberedDeviceName === 'string' ? parsed.rememberedDeviceName : null,
        };
        this.memory.set(cleanId, state);
        return { ...state };
      } catch {
        // Fall through to clean default
      }
    }

    const fallback: UserWearablePrivacyState = {
      userId: cleanId,
      healthConnectLinkedConfirmed: false,
      healthConnectLinkedAtISO: null,
      autoHealthSyncEnabled: true,
      rememberedDeviceId: null,
      rememberedDeviceName: null,
    };
    this.memory.set(cleanId, fallback);
    return { ...fallback };
  }

  private saveState(state: UserWearablePrivacyState): UserWearablePrivacyState {
    const copy = { ...state };
    this.memory.set(copy.userId, copy);
    safeSetStorage(USER_PRIVACY_PREFIX + copy.userId, JSON.stringify(copy));
    return { ...copy };
  }

  confirmHealthConnectLink(userId: string): UserWearablePrivacyState {
    const cur = this.getState(userId);
    return this.saveState({
      ...cur,
      healthConnectLinkedConfirmed: true,
      healthConnectLinkedAtISO: new Date().toISOString(),
    });
  }

  unlinkHealthConnect(userId: string): UserWearablePrivacyState {
    const cur = this.getState(userId);
    return this.saveState({
      ...cur,
      healthConnectLinkedConfirmed: false,
      healthConnectLinkedAtISO: null,
    });
  }

  setAutoHealthSyncEnabled(userId: string, enabled: boolean): UserWearablePrivacyState {
    const cur = this.getState(userId);
    return this.saveState({
      ...cur,
      autoHealthSyncEnabled: enabled,
    });
  }

  setRememberedDevice(
    userId: string,
    device: { id: string; name: string } | null
  ): UserWearablePrivacyState {
    const cur = this.getState(userId);
    return this.saveState({
      ...cur,
      rememberedDeviceId: device?.id ?? null,
      rememberedDeviceName: device?.name ?? null,
    });
  }

  clearRememberedDevice(userId: string): UserWearablePrivacyState {
    return this.setRememberedDevice(userId, null);
  }

  /**
   * Clears in-memory cache for a user on logout without erasing another user's isolated record.
   */
  evictMemoryForUser(userId?: string): void {
    if (userId) {
      this.memory.delete(userId.trim() || 'local_user');
    } else {
      this.memory.clear();
    }
  }

  /**
   * Permanently removes locally stored wearable preferences for a specific user (explicit deletion).
   */
  deleteUserState(userId: string): void {
    const cleanId = userId.trim() || 'local_user';
    this.memory.delete(cleanId);
    safeRemoveStorage(USER_PRIVACY_PREFIX + cleanId);
  }
}

export interface SanitizedPublicDebugReport {
  generatedAtISO: string;
  wearableFeatureEnabled: boolean;
  healthConnectStatus: string;
  autoSyncEnabled: boolean;
  accountLinkConfirmed: boolean;
  dataFreshness: string;
  lastSuccessfulSyncAt: string | null;
  lastSanitizedErrorCode: string | null;
  detectedSourceCount: number;
  bleConnectionStatus: string;
  bleHasRememberedDevice: boolean;
}

/**
 * Produces a public-safe debugging summary containing ZERO tokens, ZERO device IDs/MACs,
 * ZERO user IDs/emails, and ZERO sensitive health values.
 */
export function buildSanitizedPublicDebugReport(input: {
  wearableFeatureEnabled: boolean;
  healthConnectStatus: string;
  autoSyncEnabled: boolean;
  accountLinkConfirmed: boolean;
  dataFreshness: string;
  lastSuccessfulSyncAt: string | null;
  lastSanitizedErrorCode: string | null;
  detectedSources: readonly string[];
  bleConnectionStatus: string;
  hasRememberedDevice: boolean;
}): SanitizedPublicDebugReport {
  return {
    generatedAtISO: new Date().toISOString(),
    wearableFeatureEnabled: input.wearableFeatureEnabled,
    healthConnectStatus: input.healthConnectStatus,
    autoSyncEnabled: input.autoSyncEnabled,
    accountLinkConfirmed: input.accountLinkConfirmed,
    dataFreshness: input.dataFreshness,
    lastSuccessfulSyncAt: input.lastSuccessfulSyncAt,
    lastSanitizedErrorCode: input.lastSanitizedErrorCode,
    detectedSourceCount: input.detectedSources.length,
    bleConnectionStatus: input.bleConnectionStatus,
    bleHasRememberedDevice: input.hasRememberedDevice,
  };
}
