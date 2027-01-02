import { getLang } from '../../i18n/translations';
import {
  BrandSetupWizard,
  type BrandSetupWizardState,
  type HealthConnectAvailabilityReport,
  type HealthFeaturePermissionGroup,
  HealthConnectSourceRegistry,
  type LiveWorkoutHeartRateSnapshot,
  type ScannedBleDevice,
  type WearableBrand,
} from '../../services/wearable';
import {
  getWearableUiError,
  mapErrorCodeToUiErrorId,
  type WearableErrorActionId,
  type WearableUiErrorId,
} from '../components/WearableErrorCatalog';
import { buildHealthConnectDiagnosticsHtml } from '../components/HealthConnectDiagnosticsPanel';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';

export type ConnectedDevicesScreen = 'home' | 'wizard' | 'live_hr' | 'permissions';
type WizardConnectionMode = 'health_connect' | 'bluetooth_le' | 'both';

interface BrandListItem {
  brand: WearableBrand;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  iconName: 'activity' | 'heartPulse' | 'shield' | 'bolt' | 'target' | 'sliders';
}

const BRAND_LIST: readonly BrandListItem[] = [
  {
    brand: 'garmin',
    titleId: 'Garmin',
    titleEn: 'Garmin',
    subtitleId: 'Garmin Connect (Android 14+) • BLE Broadcast HR',
    subtitleEn: 'Garmin Connect (Android 14+) • BLE Broadcast HR',
    iconName: 'target',
  },
  {
    brand: 'huawei',
    titleId: 'Huawei',
    titleEn: 'Huawei',
    subtitleId: 'HR Data Broadcasts (BLE) • Huawei Health',
    subtitleEn: 'HR Data Broadcasts (BLE) • Huawei Health',
    iconName: 'heartPulse',
  },
  {
    brand: 'samsung',
    titleId: 'Samsung Galaxy Watch',
    titleEn: 'Samsung Galaxy Watch',
    subtitleId: 'Samsung Health → Health Connect',
    subtitleEn: 'Samsung Health → Health Connect',
    iconName: 'activity',
  },
  {
    brand: 'amazfit',
    titleId: 'Amazfit',
    titleEn: 'Amazfit',
    subtitleId: 'Zepp → Health Connect • BLE HR Sharing',
    subtitleEn: 'Zepp → Health Connect • BLE HR Sharing',
    iconName: 'bolt',
  },
  {
    brand: 'coros',
    titleId: 'COROS',
    titleEn: 'COROS',
    subtitleId: 'COROS App → Health Connect • Broadcast HR',
    subtitleEn: 'COROS App → Health Connect • Broadcast HR',
    iconName: 'shield',
  },
  {
    brand: 'generic',
    titleId: 'Other Bluetooth Heart Rate Monitor',
    titleEn: 'Other Bluetooth Heart Rate Monitor',
    subtitleId: 'Chest strap / armband BLE standar (0x180D)',
    subtitleEn: 'Standard BLE chest strap / armband (0x180D)',
    iconName: 'sliders',
  },
];

interface PermissionCategorySpec {
  id: string;
  metricKey: string;
  featureGroup: HealthFeaturePermissionGroup;
  labelId: string;
  labelEn: string;
  optionalNote?: boolean;
}

const PERMISSION_CATEGORIES: readonly PermissionCategorySpec[] = [
  { id: 'steps', metricKey: 'steps', featureGroup: 'activity', labelId: 'Langkah (Steps)', labelEn: 'Steps' },
  { id: 'heart_rate', metricKey: 'heartRateHistory', featureGroup: 'heart_rate', labelId: 'Detak Jantung (Heart Rate)', labelEn: 'Heart Rate' },
  { id: 'sleep', metricKey: 'sleep', featureGroup: 'sleep', labelId: 'Tidur (Sleep)', labelEn: 'Sleep' },
  { id: 'calories', metricKey: 'activeCalories', featureGroup: 'activity', labelId: 'Kalori (Calories)', labelEn: 'Calories' },
  { id: 'distance', metricKey: 'distance', featureGroup: 'activity', labelId: 'Jarak (Distance)', labelEn: 'Distance' },
  { id: 'weight', metricKey: 'weight', featureGroup: 'body', labelId: 'Berat Badan (Weight)', labelEn: 'Weight' },
  { id: 'body_fat', metricKey: 'bodyFat', featureGroup: 'body', labelId: 'Lemak Tubuh (Body Fat)', labelEn: 'Body Fat' },
  { id: 'hrv', metricKey: 'hrv', featureGroup: 'recovery', labelId: 'HRV (jika tersedia)', labelEn: 'HRV (if available)', optionalNote: true },
  { id: 'spo2', metricKey: 'oxygenSaturation', featureGroup: 'oxygen', labelId: 'SpO2 (jika tersedia)', labelEn: 'SpO2 (if available)', optionalNote: true },
];

import {
  computeHeartRateZone,
  formatMeasurementAge,
  renderRealLiveHrGraphSvg,
} from '../components/LiveHeartRateUiHelpers';

export { computeHeartRateZone, formatMeasurementAge, renderRealLiveHrGraphSvg };

export function getPermissionCategoryStatusLabel(
  availability: HealthConnectAvailabilityReport,
  metricKey: string,
  isId: boolean
): { label: string; tone: 'ok' | 'warn' | 'muted' } {
  if (availability.status === 'web_unavailable' || availability.status === 'unsupported_os' || availability.status === 'unsupported_device') {
    return { label: isId ? 'Tidak didukung' : 'Unsupported', tone: 'muted' };
  }
  if (availability.status === 'install_required' || availability.status === 'update_required' || availability.status === 'requires_androidx_bridge') {
    return { label: isId ? 'Memerlukan pengaturan' : 'Requires setup', tone: 'warn' };
  }
  const state = availability.permissionsByMetric[metricKey];
  if (state === 'granted') return { label: isId ? 'Diizinkan' : 'Granted', tone: 'ok' };
  if (state === 'missing') return { label: isId ? 'Belum diizinkan' : 'Not granted', tone: 'warn' };
  return { label: isId ? 'Tidak tersedia' : 'Unavailable', tone: 'muted' };
}

export interface ConnectedDevicesViewController {
  render(container: HTMLElement, ctx: AppContext, initialScreen?: ConnectedDevicesScreen): void;
  dispose(): void;
}

export class ConnectedDevicesController implements ConnectedDevicesViewController {
  private container: HTMLElement | null = null;
  private ctx: AppContext | null = null;
  private screen: ConnectedDevicesScreen = 'home';

  // Wizard state (7 exact steps)
  private selectedBrand: WearableBrand = 'garmin';
  private wizardStep = 1;
  private wizardMode: WizardConnectionMode = 'health_connect';
  private wizardState: BrandSetupWizardState | null = null;
  private wizardVerified = false;
  private wizardVerifySummary = '';

  // Interactive UI states
  private busyAction: string | null = null;
  private busyTimeout: number | null = null;
  private activeErrorId: WearableUiErrorId | null = null;
  private statusNotice = '';
  private showDisconnectConfirm = false;
  private showDeleteLocalDataConfirm = false;
  private scannedDevices: ScannedBleDevice[] = [];
  private fallbackScanEnabled = false;

  // Subscriptions (cleaned up on dispose/re-mount to prevent duplicate listeners!)
  private unsubLive: (() => void) | null = null;
  private unsubScan: (() => void) | null = null;
  private ageTicker: number | null = null;

  render(container: HTMLElement, ctx: AppContext, initialScreen: ConnectedDevicesScreen = 'home'): void {
    this.cleanupSubscriptions();
    this.container = container;
    this.ctx = ctx;
    this.screen = initialScreen;
    this.activeErrorId = null;
    this.showDisconnectConfirm = false;
    this.showDeleteLocalDataConfirm = false;

    this.unsubLive = ctx.wearable.liveHeartRate.subscribe((snap) => {
      if (this.screen === 'live_hr') {
        this.patchLiveHeartRateElements(snap);
      } else if (this.screen === 'wizard' && this.wizardStep === 6 && snap.isLiveIndicatorVisible) {
        this.wizardVerified = true;
        this.wizardVerifySummary = `${snap.deviceName ?? 'BLE HRM'} • ${snap.currentBpm} BPM`;
        this.paint();
      }
    });

    this.unsubScan = ctx.wearable.bluetooth.onScanDevicesChanged((devices) => {
      this.scannedDevices = devices;
      if (this.screen === 'wizard' && this.wizardStep === 5) {
        this.paint();
      }
    });

    this.ageTicker = window.setInterval(() => {
      if (this.screen === 'live_hr' && this.ctx) {
        this.patchLiveHeartRateElements(this.ctx.wearable.liveHeartRate.getSnapshot());
      }
    }, 1000);

    this.paint();
  }

  dispose(): void {
    this.cleanupSubscriptions();
    this.clearBusy();
    this.container = null;
    this.ctx = null;
  }

  private cleanupSubscriptions(): void {
    this.unsubLive?.();
    this.unsubLive = null;
    this.unsubScan?.();
    this.unsubScan = null;
    if (this.ageTicker !== null) {
      window.clearInterval(this.ageTicker);
      this.ageTicker = null;
    }
  }

  private getCurrentUserId(): string {
    const u = this.ctx?.syncClient.getStatus().user;
    return u?.id || u?.username || 'local_user';
  }

  private setBusy(label: string): void {
    this.clearBusy();
    this.busyAction = label;
    // Never allow infinite loading spinners (bounded 15s UI safeguard)
    this.busyTimeout = window.setTimeout(() => {
      if (this.busyAction) {
        this.busyAction = null;
        this.activeErrorId = 'sync_failed';
        this.paint();
      }
    }, 15_000);
    this.paint();
  }

  private clearBusy(): void {
    this.busyAction = null;
    if (this.busyTimeout !== null) {
      window.clearTimeout(this.busyTimeout);
      this.busyTimeout = null;
    }
  }

  private renderErrorBanner(isId: boolean): string {
    if (!this.activeErrorId) return '';
    const err = getWearableUiError(this.activeErrorId, isId ? 'id' : 'en');
    const btns = err.actions
      .map(
        (a) =>
          `<button type="button" class="btn btn-sm btn-pill ${a.primary ? 'btn-primary' : ''} cd-touch-btn" data-err-action="${a.id}">${escapeHtml(a.label)}</button>`
      )
      .join('');
    return `
      <div class="panel stack-sm cd-error-card" role="alert" data-error-id="${err.id}">
        <div class="row-between" style="gap:8px">
          <div class="row" style="gap:8px;align-items:center">
            <span class="cd-warn-ico">${icon('alert', 18)}</span>
            <strong style="font-size:15px">${escapeHtml(err.title)}</strong>
          </div>
          <button type="button" class="btn btn-sm btn-pill" data-action="dismiss-error" aria-label="${isId ? 'Tutup' : 'Dismiss'}">&times;</button>
        </div>
        <p class="small muted" style="margin:0">${escapeHtml(err.description)}</p>
        <div class="row cd-action-wrap">${btns}</div>
      </div>
    `;
  }

  private renderDisconnectDialog(isId: boolean): string {
    if (!this.showDisconnectConfirm) return '';
    return `
      <div class="cd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cd-disc-title">
        <div class="panel stack-sm cd-modal-card">
          <div class="kicker">${isId ? 'Konfirmasi' : 'Confirmation'}</div>
          <h2 id="cd-disc-title" style="margin:0">${isId ? 'Putuskan koneksi perangkat?' : 'Disconnect device?'}</h2>
          <p class="small muted" style="margin:0">${
            isId
              ? 'Koneksi Bluetooth Live Heart Rate akan dihentikan dan auto-reconnect dibatalkan. Riwayat latihan yang sudah tersimpan tidak akan dihapus.'
              : 'Live Bluetooth Heart Rate will stop and auto-reconnect will be disabled. Saved workout history will remain intact.'
          }</p>
          <div class="row cd-action-wrap">
            <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="cancel-disconnect">${isId ? 'Batal' : 'Cancel'}</button>
            <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="confirm-disconnect">${isId ? 'Ya, Putuskan' : 'Yes, Disconnect'}</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderDeleteLocalDataDialog(isId: boolean): string {
    if (!this.showDeleteLocalDataConfirm) return '';
    return `
      <div class="cd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cd-del-title">
        <div class="panel stack-sm cd-modal-card">
          <div class="kicker">${isId ? 'Konfirmasi Privasi' : 'Privacy Confirmation'}</div>
          <h2 id="cd-del-title" style="margin:0">${isId ? 'Hapus data kesehatan impor lokal?' : 'Delete locally stored imported health data?'}</h2>
          <p class="small muted" style="margin:0">${
            isId
              ? 'Tindakan ini hanya menghapus salinan cache data kesehatan impor di Coach Saitama untuk akun ini. Data asli Anda di Android Health Connect dan aplikasi smartwatch (Garmin, Huawei, Samsung, Zepp, COROS) TIDAK akan dihapus.'
              : 'This only removes Coach Saitama local cached health imports for this account. Your original data in Android Health Connect and companion watch apps will NOT be deleted.'
          }</p>
          <div class="row cd-action-wrap">
            <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="cancel-delete-local">${isId ? 'Batal' : 'Cancel'}</button>
            <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="confirm-delete-local">${isId ? 'Ya, Hapus Data Lokal' : 'Yes, Delete Local Data'}</button>
          </div>
        </div>
      </div>
    `;
  }

  private paint(): void {
    if (!this.container || !this.ctx) return;
    const isId = getLang() === 'id';
    const contentHtml =
      this.screen === 'wizard'
        ? this.renderWizardScreen(isId)
        : this.screen === 'live_hr'
          ? this.renderLiveHrScreen(isId)
          : this.screen === 'permissions'
            ? this.renderPermissionsScreen(isId)
            : this.renderHomeScreen(isId);

    this.container.innerHTML = `
      <div class="stack cd-root">
        ${this.renderErrorBanner(isId)}
        ${this.statusNotice ? `<div class="panel small cd-notice" role="status">${escapeHtml(this.statusNotice)}</div>` : ''}
        ${contentHtml}
        ${this.renderDisconnectDialog(isId)}
        ${this.renderDeleteLocalDataDialog(isId)}
      </div>
    `;

    this.bindEvents(isId);
  }

  // ===========================================================================
  // SCREEN 01 — CONNECTED DEVICES
  // ===========================================================================
  private renderHomeScreen(isId: boolean): string {
    const ctx = this.ctx!;
    const avail = ctx.wearable.healthConnect.checkAvailability();
    const syncDiag = ctx.wearable.healthSync.getDiagnostics();
    const liveSnap = ctx.wearable.liveHeartRate.getSnapshot();
    const bleStatus = ctx.wearable.bluetooth.getConnectionStatus();
    const sources = HealthConnectSourceRegistry.classifyAll(syncDiag.detectedSources);

    const hcStatusLabel =
      avail.authorizationState === 'authorized'
        ? isId ? 'Diizinkan' : 'Authorized'
        : avail.authorizationState === 'partial'
          ? isId ? 'Sebagian Diizinkan' : 'Partially Authorized'
          : avail.status === 'install_required'
            ? isId ? 'Perlu Instal Health Connect' : 'Install Health Connect'
            : avail.status === 'update_required'
              ? isId ? 'Perlu Update' : 'Update Required'
              : avail.available
                ? isId ? 'Belum Diizinkan' : 'Not Authorized'
                : isId ? 'Tidak Tersedia' : 'Unavailable';

    const bleStatusLabel =
      liveSnap.isLiveIndicatorVisible
        ? 'LIVE'
        : bleStatus === 'connected' || bleStatus === 'waiting_for_data'
          ? isId ? 'Menunggu Data' : 'Waiting for Data'
          : bleStatus === 'reconnecting'
            ? isId ? 'Menghubungkan Ulang...' : 'Reconnecting...'
            : bleStatus === 'connection_lost'
              ? isId ? 'Sinyal Terputus' : 'Signal Lost'
              : isId ? 'Tidak Terhubung' : 'Disconnected';

    const lastSyncText = syncDiag.lastSuccessfulSyncAt
      ? syncDiag.lastSuccessfulSyncAt.slice(0, 16).replace('T', ' ')
      : isId ? 'Belum pernah disinkronkan' : 'Never synced yet';

    const brandCards = BRAND_LIST.map(
      (b) => `
        <button type="button" class="cd-brand-row cd-touch-btn" data-select-brand="${b.brand}">
          <span class="cd-brand-ico">${icon(b.iconName, 18)}</span>
          <span class="cd-brand-text">
            <strong>${escapeHtml(isId ? b.titleId : b.titleEn)}</strong>
            <span class="small muted">${escapeHtml(isId ? b.subtitleId : b.subtitleEn)}</span>
          </span>
          <span class="cd-brand-arrow">${icon('arrowRight', 16)}</span>
        </button>
      `
    ).join('');

    const devDiagHtml = buildHealthConnectDiagnosticsHtml({
      availability: avail,
      syncState: syncDiag,
    });

    return `
      <!-- 1. Page Title -->
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">${isId ? 'Pengaturan • Wearable' : 'Settings • Wearables'}</div>
            <h1 style="margin:2px 0 0">${isId ? 'Perangkat Terhubung' : 'Connected Devices'}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="back-settings">
            ${isId ? 'Kembali' : 'Back'}
          </button>
        </div>
        <p class="small muted" style="margin:0">${
          isId
            ? 'Opsional — seluruh fitur latihan AI Coach Saitama tetap berjalan penuh tanpa smartwatch.'
            : 'Optional — all Coach Saitama workout & AI coaching features work fully without a smartwatch.'
        }</p>
      </div>

      <!-- 2. Current Connection Status (Separated Dimensions — NO single global isConnected) -->
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Status Koneksi Saat Ini' : 'Current Connection Status'}</div>
        <div class="cd-status-grid">
          <div class="cd-stat-box">
            <span class="small muted">Health Connect</span>
            <strong>${escapeHtml(hcStatusLabel)}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${isId ? 'Sumber Data' : 'Data Sources'}</span>
            <strong>${sources.length > 0 ? escapeHtml(sources.map((s) => s.displayName).join(', ')) : isId ? 'Belum terdeteksi' : 'Not detected'}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">Bluetooth HR</span>
            <strong>${escapeHtml(bleStatusLabel)}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${isId ? 'Sinkronisasi Terakhir' : 'Last Successful Sync'}</span>
            <strong class="tabular">${escapeHtml(lastSyncText)}</strong>
          </div>
        </div>
      </div>

      <!-- 3. Health Connect Card -->
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:8px;align-items:center">
            ${icon('shield', 18)}
            <h2 style="margin:0">Android Health Connect</h2>
          </div>
          <span class="fm-chip-cyan">${escapeHtml(hcStatusLabel)}</span>
        </div>
        <p class="small muted" style="margin:0">${
          avail.available
            ? isId
              ? 'Sinkronisasi riwayat langkah, detak jantung, tidur, kalori, jarak, dan komposisi tubuh dari aplikasi pendamping resmi.'
              : 'Sync historical steps, heart rate, sleep, calories, distance, and body composition from official companion apps.'
            : escapeHtml(avail.reason || (isId ? 'Health Connect hanya tersedia di aplikasi Android.' : 'Health Connect is only available in the Android app.'))
        }</p>
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="sync-now" ${this.busyAction ? 'disabled' : ''}>
            ${this.busyAction === 'sync' ? (isId ? 'Menyinkronkan...' : 'Syncing...') : isId ? 'Sinkronkan Sekarang' : 'Sync Now'}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-permissions">
            ${isId ? 'Kelola Izin' : 'Manage Permissions'}
          </button>
        </div>
      </div>

      <!-- 4. Live Heart Rate Card -->
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:8px;align-items:center">
            ${icon('heartPulse', 18)}
            <h2 style="margin:0">${isId ? 'Detak Jantung Langsung (BLE)' : 'Live Heart Rate (BLE)'}</h2>
          </div>
          <span class="fm-chip-cyan tabular">${liveSnap.currentBpm !== null ? `${liveSnap.currentBpm} BPM` : '-- BPM'}</span>
        </div>
        <p class="small muted" style="margin:0">${
          liveSnap.deviceName
            ? `${escapeHtml(liveSnap.deviceName)} • ${escapeHtml(bleStatusLabel)}`
            : isId
              ? 'Hubungkan smartwatch (mode Broadcast HR) atau chest strap BLE standar (0x180D) untuk BPM real-time.'
              : 'Connect a broadcasting smartwatch or standard BLE chest strap (0x180D) for real-time BPM.'
        }</p>
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="open-live-hr">
            ${icon('heartPulse', 14)} <span>${isId ? 'Buka Live Heart Rate' : 'Open Live Heart Rate'}</span>
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-disconnect" ${bleStatus === 'disconnected' && !liveSnap.deviceId ? 'disabled' : ''}>
            ${isId ? 'Putuskan Koneksi' : 'Disconnect'}
          </button>
        </div>
      </div>

      <!-- 5. Supported Smartwatch Brands -->
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Merek Smartwatch Didukung' : 'Supported Smartwatch Brands'}</div>
        <h2 style="margin:0">${isId ? 'Pilih Merek untuk Setup Wizard' : 'Choose Brand for Setup Wizard'}</h2>
        <div class="stack-sm">${brandCards}</div>
      </div>

      <!-- 9. Troubleshooting -->
      <div class="panel stack-sm">
        <details>
          <summary class="cd-summary-title">${isId ? 'Pemecahan Masalah (Troubleshooting)' : 'Troubleshooting'}</summary>
          <div class="stack-sm small muted" style="margin-top:10px">
            <p style="margin:0"><strong>Garmin:</strong> ${escapeHtml(avail.garminNoticeId)} Body Battery, Stress, dan HRV tidak diasumsikan tersedia di Health Connect.</p>
            <p style="margin:0"><strong>Huawei:</strong> ${isId ? 'Gunakan menu Settings → HR Data Broadcasts untuk live BPM. Huawei Health Kit memerlukan persetujuan vendor.' : 'Use Watch Settings → HR Data Broadcasts for live BPM. Huawei Health Kit requires vendor approval.'}</p>
            <p style="margin:0"><strong>Samsung Galaxy Watch:</strong> ${isId ? 'Riwayat sinkron lewat Samsung Health → Health Connect; Samsung Health tidak mengirim live BPM via Health Connect.' : 'History syncs via Samsung Health → Health Connect; Samsung Health does not stream live BPM over Health Connect.'}</p>
            <p style="margin:0"><strong>Amazfit &amp; COROS:</strong> ${isId ? 'Pastikan sinkronisasi Health Connect diaktifkan di Zepp / COROS App dan perhatikan batas koneksi Bluetooth bersamaan.' : 'Ensure Health Connect sharing is enabled in Zepp / COROS App and mind concurrent Bluetooth limits.'}</p>
            <div class="row cd-action-wrap">
              <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-hc-settings">${isId ? 'Buka Pengaturan Health Connect' : 'Open Health Connect Settings'}</button>
              <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-privacy">${isId ? 'Kebijakan Privasi Kesehatan' : 'Health Privacy Policy'}</button>
            </div>
          </div>
        </details>
      </div>

      <!-- 10. Separated Disconnect & Privacy Controls (Phase 09 Step 3 & Step 5) -->
      ${(() => {
        const uid = this.getCurrentUserId();
        const priv = ctx.wearable.privacyStore.getState(uid);
        const remembered = ctx.wearable.bluetooth.getRememberedDevice();
        const hcAuthed = avail.authorizationState === 'authorized' || avail.authorizationState === 'partial';
        const needsLinkConfirm = hcAuthed && !priv.healthConnectLinkedConfirmed;
        return `
          <div class="panel stack-sm">
            <div class="kicker">${isId ? 'Privasi & Kontrol Data' : 'Privacy & Data Controls'}</div>
            <h2 style="margin:0">${isId ? 'Manajemen Koneksi & Data Kesehatan' : 'Disconnect & Privacy Controls'}</h2>
            ${
              needsLinkConfirm
                ? `<div class="cd-warning-box small">
                    <div class="stack-sm">
                      <strong>${isId ? 'Konfirmasi Tautan Health Connect untuk Akun Ini' : 'Confirm Health Connect Link for This Account'}</strong>
                      <span>${isId ? 'Health Connect bersifat per-ponsel. Konfirmasi secara eksplisit sebelum mengimpor data perangkat ke akun Coach Saitama yang aktif saat ini.' : 'Health Connect is device-wide. Explicitly confirm before linking this phone health data to the currently signed-in account.'}</span>
                      <div><button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="confirm-hc-account-link">${isId ? 'Hubungkan Health Connect ke Akun Ini' : 'Link Health Connect to This Account'}</button></div>
                    </div>
                  </div>`
                : ''
            }
            <p class="small muted" style="margin:0">${
              isId
                ? 'Data mentah Health Connect diproses lokal dan tidak dikirim ke server cloud tanpa persetujuan. Kelima tindakan berikut terpisah dan tidak menghapus data asli di Health Connect atau aplikasi jam tangan.'
                : 'Raw Health Connect data stays on-device and is not uploaded to cloud servers without consent. These 5 controls are separate and never delete original data in Health Connect or watch apps.'
            }</p>
            <div class="stack-sm">
              <div class="row cd-action-wrap">
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-disconnect" ${bleStatus === 'disconnected' && !liveSnap.deviceId ? 'disabled' : ''}>
                  ${isId ? '1. Putuskan Bluetooth Langsung' : '1. Disconnect Live Bluetooth'}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="toggle-auto-sync">
                  ${priv.autoHealthSyncEnabled ? (isId ? '2. Matikan Sinkron Otomatis' : '2. Disable Auto Sync') : isId ? '2. Aktifkan Sinkron Otomatis' : '2. Enable Auto Sync'}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-hc-settings">
                  ${isId ? '3. Cabut Akses Health Connect' : '3. Revoke Health Connect Access'}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="forget-ble-device" ${!remembered && !priv.rememberedDeviceId ? 'disabled' : ''}>
                  ${isId ? '4. Lupakan Perangkat Tersimpan' : '4. Forget Remembered Device'}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-delete-local">
                  ${isId ? '5. Hapus Data Kesehatan Impor Lokal' : '5. Delete Local Imported Health Data'}
                </button>
              </div>
            </div>
          </div>
        `;
      })()}

      ${devDiagHtml}
    `;
  }

  // ===========================================================================
  // SCREEN 02 — DEVICE SETUP WIZARD (7 STEPS)
  // ===========================================================================
  private renderWizardScreen(isId: boolean): string {
    const provider = this.ctx!.wearable.getProvider(this.selectedBrand)!;
    const guide = provider.getSetupInstructions(isId ? 'id' : 'en');
    const supportsHc = provider.supportedMethods.includes('health_connect');
    const supportsBle = provider.supportedMethods.includes('bluetooth_le');
    const hcAvail = this.ctx!.wearable.healthConnect.checkAvailability();

    let stepBody = '';
    if (this.wizardStep === 1) {
      stepBody = `
        <h3>${isId ? 'Langkah 1: Pilih Perangkat' : 'Step 1: Select Device'}</h3>
        <p class="small muted">${escapeHtml(guide.displayName ?? provider.displayName)} — ${escapeHtml(guide.historyPath)}</p>
        <div class="stack-sm">
          ${guide.caveats.map((c) => `<div class="small muted">&bull; ${escapeHtml(c)}</div>`).join('')}
        </div>
        ${
          guide.warnings && guide.warnings.length > 0
            ? `<div class="cd-warning-box small">${guide.warnings.map((w) => escapeHtml(w)).join(' ')}</div>`
            : ''
        }
      `;
    } else if (this.wizardStep === 2) {
      const stepsToList = guide.syncSteps ?? guide.steps;
      stepBody = `
        <h3>${isId ? 'Langkah 2: Periksa Aplikasi Pendamping' : 'Step 2: Check Companion App'}</h3>
        <p class="small muted">${isId ? 'Aplikasi pendamping:' : 'Companion app:'} <strong>${escapeHtml(guide.companionAppName ?? provider.displayName)}</strong></p>
        ${
          guide.minAndroidVersionForHistory
            ? `<div class="small muted">${isId ? `Syarat minimum jalur Health Connect resmi: Android ${guide.minAndroidVersionForHistory}+.` : `Minimum Android version for official Health Connect path: Android ${guide.minAndroidVersionForHistory}+.`}</div>`
            : ''
        }
        ${
          guide.vendorApprovalStatus === 'REQUIRES_VENDOR_APPROVAL'
            ? `<div class="cd-warning-box small">${isId ? 'Integrasi Huawei Health Kit berstatus REQUIRES VENDOR APPROVAL. Gunakan BLE HR Data Broadcasts untuk live BPM.' : 'Huawei Health Kit history integration is REQUIRES VENDOR APPROVAL. Use BLE HR Data Broadcasts for live BPM.'}</div>`
            : ''
        }
        <ol class="cd-step-list small">
          ${stepsToList.map((s) => `<li><strong>${escapeHtml(s.title)}</strong> — <span class="muted">${escapeHtml(s.detail)}</span></li>`).join('')}
        </ol>
      `;
    } else if (this.wizardStep === 3) {
      stepBody = `
        <h3>${isId ? 'Langkah 3: Pilih Jenis Koneksi' : 'Step 3: Choose Connection Type'}</h3>
        <div class="stack-sm">
          <button type="button" class="cd-choice-btn cd-touch-btn ${this.wizardMode === 'health_connect' ? 'is-selected' : ''}" data-wizard-mode="health_connect" ${!supportsHc ? 'disabled' : ''}>
            <strong>${isId ? 'Sinkronkan data kesehatan' : 'Sync health history data'}</strong>
            <span class="small muted">${supportsHc ? escapeHtml(guide.historyPath) : isId ? 'Tidak didukung perangkat BLE polos' : 'Unsupported on generic BLE HRM'}</span>
          </button>
          <button type="button" class="cd-choice-btn cd-touch-btn ${this.wizardMode === 'bluetooth_le' ? 'is-selected' : ''}" data-wizard-mode="bluetooth_le" ${!supportsBle ? 'disabled' : ''}>
            <strong>${isId ? 'Pantau detak jantung langsung' : 'Monitor live heart rate'}</strong>
            <span class="small muted">${escapeHtml(guide.liveHeartRatePath)}</span>
          </button>
          ${
            supportsHc && supportsBle
              ? `<button type="button" class="cd-choice-btn cd-touch-btn ${this.wizardMode === 'both' ? 'is-selected' : ''}" data-wizard-mode="both">
                  <strong>${isId ? 'Keduanya (Riwayat + Live BPM)' : 'Both (History + Live BPM)'}</strong>
                  <span class="small muted">${isId ? 'Sinkronisasi Health Connect + sensor BLE saat latihan' : 'Health Connect history + BLE live heart rate during workouts'}</span>
                </button>`
              : ''
          }
        </div>
      `;
    } else if (this.wizardStep === 4) {
      const wantsHc = this.wizardMode === 'health_connect' || this.wizardMode === 'both';
      const wantsBle = this.wizardMode === 'bluetooth_le' || this.wizardMode === 'both';
      stepBody = `
        <h3>${isId ? 'Langkah 4: Minta Izin yang Dibutuhkan' : 'Step 4: Request Required Permissions'}</h3>
        <p class="small muted">${isId ? 'Coach Saitama hanya meminta izin yang relevan dengan mode pilihan Anda (tidak meminta seluruh izin sekaligus).' : 'Coach Saitama only requests permissions needed for your selected mode.'}</p>
        <div class="row cd-action-wrap">
          ${
            wantsHc
              ? `<button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-req-hc">${isId ? 'Minta Izin Health Connect' : 'Request Health Connect'}</button>`
              : ''
          }
          ${
            wantsBle
              ? `<button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-req-ble">${isId ? 'Minta Izin Bluetooth' : 'Request Bluetooth'}</button>`
              : ''
          }
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-permissions">${isId ? 'Lihat Detail Izin' : 'Permission Details'}</button>
        </div>
        <div class="small muted">Health Connect: <strong>${escapeHtml(hcAvail.authorizationState)}</strong></div>
      `;
    } else if (this.wizardStep === 5) {
      const wantsHc = this.wizardMode === 'health_connect' || this.wizardMode === 'both';
      const wantsBle = this.wizardMode === 'bluetooth_le' || this.wizardMode === 'both';
      const isScanning = this.ctx!.wearable.bluetooth.isScanning();
      const deviceRows =
        this.scannedDevices.length > 0
          ? this.scannedDevices
              .map(
                (d) => `
                <button type="button" class="cd-brand-row cd-touch-btn" data-connect-ble-id="${escapeHtml(d.id)}">
                  <span class="cd-brand-ico">${icon('heartPulse', 16)}</span>
                  <span class="cd-brand-text">
                    <strong>${escapeHtml(d.name)}</strong>
                    <span class="small muted">${escapeHtml(d.id)}${d.rssi !== null ? ` • ${d.rssi} dBm` : ''}</span>
                  </span>
                  <span class="fm-chip-cyan">${isId ? 'Hubungkan' : 'Connect'}</span>
                </button>`
              )
              .join('')
          : `<div class="small muted">${isScanning ? (isId ? 'Memindai perangkat BLE Heart Rate (0x180D)...' : 'Scanning for BLE Heart Rate devices (0x180D)...') : (isId ? 'Belum ada perangkat BLE dipilih.' : 'No BLE device selected yet.')}</div>`;

      stepBody = `
        <h3>${isId ? 'Langkah 5: Hubungkan Sumber Data / Perangkat' : 'Step 5: Connect Data Source or Device'}</h3>
        ${
          wantsHc
            ? `<div class="stack-sm">
                <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-connect-hc" ${this.busyAction ? 'disabled' : ''}>
                  ${this.busyAction === 'wizard_hc' ? (isId ? 'Memeriksa...' : 'Checking...') : isId ? 'Hubungkan Sumber Health Connect' : 'Verify Health Connect Source'}
                </button>
              </div>`
            : ''
        }
        ${
          wantsBle
            ? `<div class="stack-sm" style="margin-top:10px">
                ${
                  guide.liveHeartRateSteps
                    ? `<ol class="cd-step-list small">${guide.liveHeartRateSteps.map((s) => `<li><strong>${escapeHtml(s.title)}</strong> — <span class="muted">${escapeHtml(s.detail)}</span></li>`).join('')}</ol>`
                    : ''
                }
                <div class="row cd-action-wrap">
                  <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-ble-scan" ${isScanning ? 'disabled' : ''}>
                    ${isScanning ? (isId ? 'Memindai...' : 'Scanning...') : isId ? 'Pindai Sensor BLE' : 'Scan BLE Sensors'}
                  </button>
                  ${
                    isScanning
                      ? `<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-ble-cancel">${isId ? 'Batalkan Scan' : 'Cancel Scan'}</button>`
                      : `<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-ble-fallback">${isId ? 'Pindai Alternatif (15 dtk)' : 'Fallback Scan (15s)'}</button>`
                  }
                </div>
                <div class="stack-sm">${deviceRows}</div>
              </div>`
            : ''
        }
        ${
          guide.fallbackOptions && guide.fallbackOptions.length > 0
            ? `<div class="stack-sm" style="margin-top:10px">
                <div class="kicker">${isId ? 'Opsi Jika Tidak Kompatibel' : 'Options If Incompatible'}</div>
                ${guide.fallbackOptions
                  .map(
                    (opt) =>
                      `<button type="button" class="cd-choice-btn cd-touch-btn" data-fallback-opt="${opt.id}"><strong>${escapeHtml(opt.label)}</strong><span class="small muted">${escapeHtml(opt.description)}</span></button>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      `;
    } else if (this.wizardStep === 6) {
      stepBody = `
        <h3>${isId ? 'Langkah 6: Verifikasi Data Pertama' : 'Step 6: Verify First Data'}</h3>
        <p class="small muted">${
          this.wizardVerified
            ? isId
              ? `Terverifikasi: ${this.wizardVerifySummary}`
              : `Verified: ${this.wizardVerifySummary}`
            : isId
              ? 'Menunggu verifikasi data nyata pertama. Status "Koneksi Berhasil" tidak akan ditampilkan sebelum data atau sensor terverifikasi.'
              : 'Waiting for first real data verification. "Connection Successful" is never displayed until verification passes.'
        }</p>
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-verify" ${this.busyAction ? 'disabled' : ''}>
            ${this.busyAction === 'verify' ? (isId ? 'Memverifikasi...' : 'Verifying...') : isId ? 'Verifikasi Sekarang' : 'Verify Now'}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-live-hr">${isId ? 'Buka Monitor Live HR' : 'Open Live HR Monitor'}</button>
        </div>
      `;
    } else {
      // STEP 7: Ringkasan koneksi — NEVER displays Connection Successful unless wizardVerified === true!
      stepBody = `
        <h3>${isId ? 'Langkah 7: Ringkasan Koneksi' : 'Step 7: Connection Summary'}</h3>
        <div class="cd-stat-box">
          <span class="small muted">${escapeHtml(guide.displayName ?? provider.displayName)}</span>
          <strong>${
            this.wizardVerified
              ? isId ? 'Koneksi Berhasil Diverifikasi' : 'Connection Verified Successfully'
              : isId ? 'Menunggu Data / Verifikasi' : 'Pending Verification / Setup'
          }</strong>
          <span class="small muted">${
            this.wizardVerified
              ? escapeHtml(this.wizardVerifySummary)
              : isId
                ? 'Belum ada data terverifikasi dari jam tangan. Anda dapat menekan Sinkronkan Sekarang nanti setelah jam selesai sinkron.'
                : 'No verified watch data received yet. Tap Sync Now after your watch finishes syncing.'
          }</span>
        </div>
        ${
          this.wizardState
            ? `<div class="small muted">History: <code>${escapeHtml(this.wizardState.historyBadge)}</code> • Live HR: <code>${escapeHtml(this.wizardState.liveHeartRateBadge)}</code></div>`
            : ''
        }
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="go-home">${isId ? 'Selesai' : 'Done'}</button>
          ${!this.wizardVerified ? `<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-verify">${isId ? 'Coba Verifikasi Lagi' : 'Retry Verification'}</button>` : ''}
        </div>
      `;
    }

    return `
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">${isId ? 'Setup Wizard' : 'Setup Wizard'} &bull; ${this.wizardStep}/7</div>
            <h1 style="margin:2px 0 0">${escapeHtml(guide.displayName ?? provider.displayName)}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="go-home">${isId ? 'Kembali' : 'Back'}</button>
        </div>

        <div class="cd-step-bar" aria-label="Step ${this.wizardStep} of 7">
          ${[1, 2, 3, 4, 5, 6, 7]
            .map((n) => `<span class="cd-step-dot ${n <= this.wizardStep ? 'is-done' : ''}"></span>`)
            .join('')}
        </div>

        <div class="stack-sm">${stepBody}</div>

        <div class="row-between" style="margin-top:8px;gap:8px">
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-prev" ${this.wizardStep <= 1 ? 'disabled' : ''}>
            ${isId ? 'Sebelumnya' : 'Previous'}
          </button>
          ${
            this.wizardStep < 7
              ? `<button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-next">${isId ? 'Lanjut' : 'Next'}</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  // ===========================================================================
  // SCREEN 03 — LIVE HEART RATE
  // ===========================================================================
  private renderLiveHrScreen(isId: boolean): string {
    const snap = this.ctx!.wearable.liveHeartRate.getSnapshot();
    const zone = computeHeartRateZone(snap.currentBpm, this.ctx!.profile.ageYears, isId);
    const nowMs = Date.now();
    const statusText = snap.isLiveIndicatorVisible
      ? 'LIVE'
      : snap.signalFreshness === 'signal_lost'
        ? isId ? 'Sinyal perangkat terputus' : 'Device signal lost'
        : snap.signalFreshness === 'waiting_for_data'
          ? isId ? 'Menunggu data detak jantung' : 'Waiting for heart rate data'
          : isId ? 'Tidak terhubung' : 'Disconnected';

    return `
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">${isId ? 'Detak Jantung Langsung' : 'Live Heart Rate'}</div>
            <h1 id="cd-live-device-name" style="margin:2px 0 0">${escapeHtml(snap.deviceName ?? (isId ? 'Belum ada perangkat' : 'No device connected'))}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="go-home">${isId ? 'Kembali' : 'Back'}</button>
        </div>

        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <span id="cd-live-indicator" class="fm-chip-cyan ${snap.isLiveIndicatorVisible ? 'cd-is-live' : ''}">
            ${escapeHtml(statusText)}
          </span>
          <span id="cd-live-age" class="small muted tabular">
            ${isId ? 'Pembaruan:' : 'Updated:'} ${escapeHtml(formatMeasurementAge(snap.lastReceivedAtMs, nowMs, isId))}
          </span>
        </div>

        <div class="cd-live-hero">
          <span class="cd-heart-ico">${icon('heartPulse', 28)}</span>
          <div id="cd-live-bpm" class="cd-live-bpm tabular">${snap.currentBpm !== null ? `${snap.currentBpm} BPM` : '-- BPM'}</div>
          <div id="cd-live-status-sub" class="small muted">${
            snap.isLiveIndicatorVisible
              ? zone
                ? `${escapeHtml(zone.label)} • ${escapeHtml(zone.range)}`
                : isId ? 'Menerima sinyal langsung' : 'Receiving live signal'
              : snap.signalFreshness === 'signal_lost'
                ? isId ? 'Sinyal perangkat terputus.' : 'Device signal lost.'
                : isId ? 'Menunggu data detak jantung.' : 'Waiting for heart rate data.'
          }</div>
        </div>

        <div id="cd-live-graph-wrap">
          ${renderRealLiveHrGraphSvg(snap.chartData, isId)}
        </div>

        <div class="cd-status-grid">
          <div class="cd-stat-box">
            <span class="small muted">${isId ? 'Rata-rata BPM' : 'Average BPM'}</span>
            <strong id="cd-live-avg" class="tabular">${snap.averageBpm !== null ? `${snap.averageBpm} BPM` : '--'}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${isId ? 'Maksimum BPM' : 'Maximum BPM'}</span>
            <strong id="cd-live-max" class="tabular">${snap.maxBpm !== null ? `${snap.maxBpm} BPM` : '--'}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${isId ? 'Zona Detak Jantung' : 'Heart Rate Zone'}</span>
            <strong id="cd-live-zone">${zone ? escapeHtml(zone.label) : '--'}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${isId ? 'Baterai Sensor' : 'Sensor Battery'}</span>
            <strong id="cd-live-battery" class="tabular">${snap.batteryPercent !== null ? `${snap.batteryPercent}%` : '--'}</strong>
          </div>
        </div>

        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="live-reconnect" ${this.busyAction ? 'disabled' : ''}>
            ${this.busyAction === 'reconnect' ? (isId ? 'Menghubungkan...' : 'Connecting...') : isId ? 'Hubungkan Ulang' : 'Reconnect'}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="choose-device-wizard">
            ${isId ? 'Pilih Perangkat' : 'Select Device'}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-disconnect" ${snap.connectionStatus === 'disconnected' && !snap.deviceId ? 'disabled' : ''}>
            ${isId ? 'Putuskan Koneksi' : 'Disconnect'}
          </button>
        </div>
      </div>
    `;
  }

  private patchLiveHeartRateElements(snap: LiveWorkoutHeartRateSnapshot): void {
    if (!this.container || !this.ctx || this.screen !== 'live_hr') return;
    const isId = getLang() === 'id';
    const zone = computeHeartRateZone(snap.currentBpm, this.ctx.profile.ageYears, isId);
    const nowMs = Date.now();

    const setText = (sel: string, val: string) => {
      const el = this.container?.querySelector(sel);
      if (el) el.textContent = val;
    };

    const statusText = snap.isLiveIndicatorVisible
      ? 'LIVE'
      : snap.signalFreshness === 'signal_lost'
        ? isId ? 'Sinyal perangkat terputus' : 'Device signal lost'
        : snap.signalFreshness === 'waiting_for_data'
          ? isId ? 'Menunggu data detak jantung' : 'Waiting for heart rate data'
          : isId ? 'Tidak terhubung' : 'Disconnected';

    setText('#cd-live-device-name', snap.deviceName ?? (isId ? 'Belum ada perangkat' : 'No device connected'));
    setText('#cd-live-indicator', statusText);
    setText('#cd-live-age', `${isId ? 'Pembaruan:' : 'Updated:'} ${formatMeasurementAge(snap.lastReceivedAtMs, nowMs, isId)}`);
    setText('#cd-live-bpm', snap.currentBpm !== null ? `${snap.currentBpm} BPM` : '-- BPM');
    setText(
      '#cd-live-status-sub',
      snap.isLiveIndicatorVisible
        ? zone
          ? `${zone.label} • ${zone.range}`
          : isId ? 'Menerima sinyal langsung' : 'Receiving live signal'
        : snap.signalFreshness === 'signal_lost'
          ? isId ? 'Sinyal perangkat terputus.' : 'Device signal lost.'
          : isId ? 'Menunggu data detak jantung.' : 'Waiting for heart rate data.'
    );
    setText('#cd-live-avg', snap.averageBpm !== null ? `${snap.averageBpm} BPM` : '--');
    setText('#cd-live-max', snap.maxBpm !== null ? `${snap.maxBpm} BPM` : '--');
    setText('#cd-live-zone', zone ? zone.label : '--');
    setText('#cd-live-battery', snap.batteryPercent !== null ? `${snap.batteryPercent}%` : '--');

    const graphWrap = this.container.querySelector('#cd-live-graph-wrap');
    if (graphWrap) {
      graphWrap.innerHTML = renderRealLiveHrGraphSvg(snap.chartData, isId);
    }
  }

  // ===========================================================================
  // SCREEN 04 — HEALTH PERMISSIONS
  // ===========================================================================
  private renderPermissionsScreen(isId: boolean): string {
    const avail = this.ctx!.wearable.healthConnect.checkAvailability();

    const rows = PERMISSION_CATEGORIES.map((cat) => {
      const st = getPermissionCategoryStatusLabel(avail, cat.metricKey, isId);
      const canAsk = avail.available && st.tone === 'warn';
      return `
        <div class="cd-perm-row">
          <div class="cd-perm-info">
            <strong>${escapeHtml(isId ? cat.labelId : cat.labelEn)}</strong>
            <span class="small cd-tone-${st.tone}">${escapeHtml(st.label)}</span>
          </div>
          ${
            canAsk
              ? `<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-req-feature="${cat.featureGroup}">${isId ? 'Izinkan' : 'Allow'}</button>`
              : `<span class="small muted">${st.tone === 'ok' ? icon('check', 15) : ''}</span>`
          }
        </div>
      `;
    }).join('');

    return `
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">Health Connect</div>
            <h1 style="margin:2px 0 0">${isId ? 'Izin Data Kesehatan' : 'Health Permissions'}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="go-home">${isId ? 'Kembali' : 'Back'}</button>
        </div>

        <p class="small muted" style="margin:0">${
          isId
            ? 'Coach Saitama hanya meminta izin baca per kategori sesuai kebutuhan fitur. Anda dapat mencabut izin kapan saja di Pengaturan Health Connect.'
            : 'Coach Saitama requests read-only permissions per category as needed. You may revoke permissions anytime in Health Connect settings.'
        }</p>

        <div class="stack-sm">${rows}</div>

        <div class="row cd-action-wrap" style="margin-top:8px">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="open-hc-settings">
            ${isId ? 'Kelola Izin di Health Connect' : 'Manage Permissions'}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-privacy">
            ${isId ? 'Kebijakan Privasi' : 'Privacy Policy'}
          </button>
        </div>
      </div>
    `;
  }

  // ===========================================================================
  // EVENT BINDINGS (ZERO NON-FUNCTIONAL BUTTONS)
  // ===========================================================================
  private bindEvents(isId: boolean): void {
    if (!this.container || !this.ctx) return;
    const c = this.container;

    c.querySelector('[data-action="back-settings"]')?.addEventListener('click', () => {
      this.ctx?.navigate('settings');
    });
    for (const btn of c.querySelectorAll<HTMLElement>('[data-action="go-home"]')) {
      btn.addEventListener('click', () => {
        this.screen = 'home';
        this.activeErrorId = null;
        this.paint();
      });
    }
    for (const btn of c.querySelectorAll<HTMLElement>('[data-action="open-live-hr"]')) {
      btn.addEventListener('click', () => {
        this.screen = 'live_hr';
        this.activeErrorId = null;
        this.paint();
      });
    }
    for (const btn of c.querySelectorAll<HTMLElement>('[data-action="open-permissions"]')) {
      btn.addEventListener('click', () => {
        this.screen = 'permissions';
        this.activeErrorId = null;
        this.paint();
      });
    }
    c.querySelector('[data-action="choose-device-wizard"]')?.addEventListener('click', () => {
      void this.openWizard('generic');
    });
    c.querySelector('[data-action="dismiss-error"]')?.addEventListener('click', () => {
      this.activeErrorId = null;
      this.paint();
    });

    // Disconnect confirmation dialog
    for (const btn of c.querySelectorAll<HTMLElement>('[data-action="request-disconnect"]')) {
      btn.addEventListener('click', () => {
        this.showDisconnectConfirm = true;
        this.paint();
      });
    }
    c.querySelector('[data-action="cancel-disconnect"]')?.addEventListener('click', () => {
      this.showDisconnectConfirm = false;
      this.paint();
    });
    c.querySelector('[data-action="confirm-disconnect"]')?.addEventListener('click', async () => {
      this.showDisconnectConfirm = false;
      await this.ctx?.wearable.disconnectLiveBluetooth();
      this.wizardVerified = false;
      this.statusNotice = isId ? 'Bluetooth langsung berhasil diputuskan.' : 'Live Bluetooth disconnected cleanly.';
      this.paint();
    });

    // Explicit Health Connect account link confirmation (shared phone protection)
    c.querySelector('[data-action="confirm-hc-account-link"]')?.addEventListener('click', () => {
      const uid = this.getCurrentUserId();
      this.ctx?.wearable.privacyStore.confirmHealthConnectLink(uid);
      this.statusNotice = isId
        ? 'Health Connect ditautkan ke akun Coach Saitama ini.'
        : 'Health Connect linked to this Coach Saitama account.';
      this.paint();
    });

    // Privacy Action #2: Toggle automatic Health Connect sync independently
    c.querySelector('[data-action="toggle-auto-sync"]')?.addEventListener('click', () => {
      const uid = this.getCurrentUserId();
      const cur = this.ctx?.wearable.privacyStore.getState(uid);
      const next = !(cur?.autoHealthSyncEnabled ?? true);
      this.ctx?.wearable.setAutoHealthSyncEnabled(uid, next);
      this.statusNotice = next
        ? isId ? 'Sinkronisasi kesehatan otomatis diaktifkan.' : 'Automatic health sync enabled.'
        : isId ? 'Sinkronisasi kesehatan otomatis dimatikan. Data lama tetap aman.' : 'Automatic health sync disabled. Existing data remains safe.';
      this.paint();
    });

    // Privacy Action #4: Forget remembered BLE device
    c.querySelector('[data-action="forget-ble-device"]')?.addEventListener('click', async () => {
      const uid = this.getCurrentUserId();
      await this.ctx?.wearable.forgetRememberedDevice(uid);
      this.statusNotice = isId
        ? 'Perangkat Bluetooth yang diingat berhasil dilupakan.'
        : 'Remembered Bluetooth device forgotten.';
      this.paint();
    });

    // Privacy Action #5: Delete locally stored imported health data (with confirmation modal)
    c.querySelector('[data-action="request-delete-local"]')?.addEventListener('click', () => {
      this.showDeleteLocalDataConfirm = true;
      this.paint();
    });
    c.querySelector('[data-action="cancel-delete-local"]')?.addEventListener('click', () => {
      this.showDeleteLocalDataConfirm = false;
      this.paint();
    });
    c.querySelector('[data-action="confirm-delete-local"]')?.addEventListener('click', () => {
      this.showDeleteLocalDataConfirm = false;
      const uid = this.getCurrentUserId();
      this.ctx?.wearable.deleteLocalImportedHealthData(uid);
      this.statusNotice = isId
        ? 'Data kesehatan impor lokal dihapus. Data asli di Health Connect & jam tangan tetap utuh.'
        : 'Local imported health data deleted. Original data in Health Connect & watch apps is untouched.';
      this.paint();
    });

    // Health Connect Sync Now (explicit user tap confirms Health Connect link for current account)
    for (const btn of c.querySelectorAll<HTMLElement>('[data-action="sync-now"]')) {
      btn.addEventListener('click', async () => {
        this.ctx?.wearable.privacyStore.confirmHealthConnectLink(this.getCurrentUserId());
        await this.runSyncNow(isId);
      });
    }

    // Open Health Connect Settings / Privacy Policy
    for (const btn of c.querySelectorAll<HTMLElement>('[data-action="open-hc-settings"]')) {
      btn.addEventListener('click', () => {
        const opened = this.ctx?.wearable.permissions.openHealthConnectSettings();
        if (!opened) {
          this.activeErrorId = 'health_connect_unavailable';
          this.paint();
        }
      });
    }
    c.querySelector('[data-action="open-privacy"]')?.addEventListener('click', () => {
      const opened = this.ctx?.wearable.permissions.openPrivacyPolicy();
      if (!opened) {
        window.open('./privacy-health.html', '_blank', 'noopener');
      }
    });

    // Brand selection -> Screen 02 Setup Wizard
    for (const btn of c.querySelectorAll<HTMLButtonElement>('[data-select-brand]')) {
      btn.addEventListener('click', () => {
        const brand = btn.dataset['selectBrand'] as WearableBrand;
        void this.openWizard(brand);
      });
    }

    // Wizard navigation & actions
    c.querySelector('[data-action="wizard-prev"]')?.addEventListener('click', () => {
      this.wizardStep = Math.max(1, this.wizardStep - 1);
      this.paint();
    });
    c.querySelector('[data-action="wizard-next"]')?.addEventListener('click', () => {
      this.wizardStep = Math.min(7, this.wizardStep + 1);
      this.paint();
    });

    for (const modeBtn of c.querySelectorAll<HTMLButtonElement>('[data-wizard-mode]')) {
      modeBtn.addEventListener('click', () => {
        this.wizardMode = modeBtn.dataset['wizardMode'] as WizardConnectionMode;
        this.paint();
      });
    }

    c.querySelector('[data-action="wizard-req-hc"]')?.addEventListener('click', async () => {
      await this.ctx?.wearable.healthConnect.requestPermissionsForFeature('activity');
      await this.ctx?.wearable.healthConnect.requestPermissionsForFeature('heart_rate');
      this.statusNotice = isId ? 'Permintaan izin Health Connect dikirim.' : 'Health Connect permission request sent.';
      this.paint();
    });
    c.querySelector('[data-action="wizard-req-ble"]')?.addEventListener('click', async () => {
      await this.ctx?.wearable.permissions.request('bluetooth_le');
      this.statusNotice = isId ? 'Permintaan izin Bluetooth dikirim.' : 'Bluetooth permission request sent.';
      this.paint();
    });

    c.querySelector('[data-action="wizard-connect-hc"]')?.addEventListener('click', async () => {
      await this.runWizardHealthConnectCheck(isId);
    });
    c.querySelector('[data-action="wizard-ble-scan"]')?.addEventListener('click', async () => {
      await this.runBleScan(false, isId);
    });
    c.querySelector('[data-action="wizard-ble-fallback"]')?.addEventListener('click', async () => {
      await this.runBleScan(true, isId);
    });
    c.querySelector('[data-action="wizard-ble-cancel"]')?.addEventListener('click', async () => {
      await this.ctx?.wearable.bluetooth.cancelScan();
      this.paint();
    });

    for (const devBtn of c.querySelectorAll<HTMLButtonElement>('[data-connect-ble-id]')) {
      devBtn.addEventListener('click', async () => {
        const id = devBtn.dataset['connectBleId'];
        if (id) await this.runConnectBle(id, isId);
      });
    }

    for (const fbBtn of c.querySelectorAll<HTMLButtonElement>('[data-fallback-opt]')) {
      fbBtn.addEventListener('click', async () => {
        const opt = fbBtn.dataset['fallbackOpt'];
        if (opt === 'sync_available_health_data') {
          await this.runSyncNow(isId);
        } else if (opt === 'connect_external_hrm') {
          await this.openWizard('generic');
        } else if (opt === 'view_compatible_requirements') {
          const docs = this.ctx?.wearable.getProvider(this.selectedBrand)?.getSetupInstructions().officialDocs?.[0];
          if (docs) window.open(docs, '_blank', 'noopener');
        }
      });
    }

    c.querySelector('[data-action="wizard-verify"]')?.addEventListener('click', async () => {
      await this.runWizardVerification(isId);
    });

    // Live HR Reconnect
    c.querySelector('[data-action="live-reconnect"]')?.addEventListener('click', async () => {
      await this.runLiveReconnect(isId);
    });

    // Per-category Health Connect permission request (feature-scoped)
    for (const pBtn of c.querySelectorAll<HTMLButtonElement>('[data-req-feature]')) {
      pBtn.addEventListener('click', async () => {
        const feat = pBtn.dataset['reqFeature'] as HealthFeaturePermissionGroup;
        await this.ctx?.wearable.healthConnect.requestPermissionsForFeature(feat);
        this.paint();
      });
    }

    // Error card actionable buttons
    for (const errBtn of c.querySelectorAll<HTMLButtonElement>('[data-err-action]')) {
      errBtn.addEventListener('click', async () => {
        const action = errBtn.dataset['errAction'] as WearableErrorActionId;
        await this.handleErrorAction(action, isId);
      });
    }
  }

  private async openWizard(brand: WearableBrand): Promise<void> {
    if (!this.ctx) return;
    this.selectedBrand = brand;
    this.wizardStep = 1;
    this.wizardVerified = false;
    this.wizardVerifySummary = '';
    this.activeErrorId = null;
    this.screen = 'wizard';

    const provider = this.ctx.wearable.getProvider(brand);
    this.wizardMode = provider?.supportedMethods.includes('health_connect') ? 'health_connect' : 'bluetooth_le';

    const wizard = new BrandSetupWizard(this.ctx.wearable);
    this.wizardState = await wizard.inspectBrand(brand, getLang() === 'id' ? 'id' : 'en');
    this.paint();
  }

  private async runSyncNow(isId: boolean): Promise<void> {
    if (!this.ctx) return;
    this.activeErrorId = null;
    this.setBusy('sync');
    try {
      const outcome = await this.ctx.wearable.healthSync.syncNow(this.getCurrentUserId(), 'today');
      this.clearBusy();
      if (!outcome.ok) {
        this.activeErrorId = mapErrorCodeToUiErrorId(outcome.sanitizedErrorCode);
      } else {
        const count = Object.values(outcome.snapshot?.recordCountsByMetric ?? {}).reduce((a, b) => a + (b ?? 0), 0);
        if (count === 0) {
          this.activeErrorId = 'no_new_data';
        } else {
          this.statusNotice = isId
            ? `Sinkronisasi selesai (${count} catatan terverifikasi).`
            : `Sync complete (${count} verified records).`;
        }
      }
      this.paint();
    } catch {
      this.clearBusy();
      this.activeErrorId = 'sync_failed';
      this.paint();
    }
  }

  private async runWizardHealthConnectCheck(_isId: boolean): Promise<void> {
    if (!this.ctx) return;
    const provider = this.ctx.wearable.getProvider(this.selectedBrand);
    if (!provider) return;
    this.activeErrorId = null;
    this.setBusy('wizard_hc');
    try {
      const res = await provider.connect({ preferredMethod: 'health_connect', userId: this.getCurrentUserId() });
      this.clearBusy();
      if (res.ok) {
        this.wizardVerified = true;
        this.wizardVerifySummary = res.device?.name ?? provider.displayName;
        this.wizardStep = 6;
      } else {
        this.activeErrorId = mapErrorCodeToUiErrorId(res.errorCode);
      }
      this.paint();
    } catch {
      this.clearBusy();
      this.activeErrorId = 'sync_failed';
      this.paint();
    }
  }

  private async runBleScan(unfilteredFallback: boolean, isId: boolean): Promise<void> {
    if (!this.ctx) return;
    this.activeErrorId = null;
    this.fallbackScanEnabled = unfilteredFallback;
    try {
      await this.ctx.wearable.bluetooth.startScan({ unfilteredFallback });
      this.statusNotice = unfilteredFallback
        ? isId ? 'Pemindaian alternatif BLE aktif (maks 15 detik).' : 'Fallback BLE scan active (max 15s).'
        : isId ? 'Memindai perangkat BLE Heart Rate (0x180D)...' : 'Scanning for BLE Heart Rate devices (0x180D)...';
      this.paint();
    } catch (err) {
      const code = (err as { code?: import('../../services/wearable').WearableErrorCode })?.code;
      this.activeErrorId = mapErrorCodeToUiErrorId(code);
      this.paint();
    }
  }

  private async runConnectBle(deviceId: string, isId: boolean): Promise<void> {
    if (!this.ctx) return;
    this.activeErrorId = null;
    this.setBusy('ble_connect');
    try {
      await this.ctx.wearable.bluetooth.startHeartRateStream(() => {}, deviceId);
      this.clearBusy();
      this.wizardStep = 6;
      this.statusNotice = isId
        ? 'Perangkat tersambung. Menunggu paket BPM pertama untuk verifikasi.'
        : 'Device linked. Waiting for first BPM packet to complete verification.';
      this.paint();
    } catch (err) {
      this.clearBusy();
      const code = (err as { code?: import('../../services/wearable').WearableErrorCode })?.code;
      this.activeErrorId = mapErrorCodeToUiErrorId(code);
      this.paint();
    }
  }

  private async runWizardVerification(isId: boolean): Promise<void> {
    if (!this.ctx) return;
    this.activeErrorId = null;
    this.setBusy('verify');
    try {
      const liveSnap = this.ctx.wearable.liveHeartRate.getSnapshot();
      if (liveSnap.isLiveIndicatorVisible && liveSnap.currentBpm !== null) {
        this.clearBusy();
        this.wizardVerified = true;
        this.wizardVerifySummary = `${liveSnap.deviceName ?? 'BLE HRM'} • ${liveSnap.currentBpm} BPM`;
        this.wizardStep = 7;
        this.paint();
        return;
      }

      if (this.wizardMode === 'health_connect' || this.wizardMode === 'both') {
        const provider = this.ctx.wearable.getProvider(this.selectedBrand);
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 3600_000);
        const res = await provider?.sync({
          userId: this.getCurrentUserId(),
          startTime: weekAgo.toISOString(),
          endTime: now.toISOString(),
        });
        this.clearBusy();
        if (res?.ok && res.metrics.length > 0) {
          this.wizardVerified = true;
          this.wizardVerifySummary = isId
            ? `${res.metrics.length} catatan terverifikasi dari ${res.sourceApplicationsDetected.join(', ')}`
            : `${res.metrics.length} verified records from ${res.sourceApplicationsDetected.join(', ')}`;
          this.wizardStep = 7;
        } else if (res?.ok) {
          this.activeErrorId = 'no_new_data';
        } else {
          this.activeErrorId = mapErrorCodeToUiErrorId(res?.errorCode);
        }
        this.paint();
        return;
      }

      this.clearBusy();
      this.activeErrorId = 'data_not_synced';
      this.paint();
    } catch {
      this.clearBusy();
      this.activeErrorId = 'sync_failed';
      this.paint();
    }
  }

  private async runLiveReconnect(isId: boolean): Promise<void> {
    if (!this.ctx) return;
    this.activeErrorId = null;
    this.setBusy('reconnect');
    try {
      await this.ctx.wearable.bluetooth.manualReconnect();
      this.clearBusy();
      this.statusNotice = isId ? 'Terhubung ulang. Menunggu data BPM.' : 'Reconnected. Waiting for BPM data.';
      this.paint();
    } catch (err) {
      this.clearBusy();
      const code = (err as { code?: import('../../services/wearable').WearableErrorCode })?.code;
      this.activeErrorId = mapErrorCodeToUiErrorId(code);
      this.paint();
    }
  }

  private async handleErrorAction(action: WearableErrorActionId, isId: boolean): Promise<void> {
    if (!this.ctx) return;
    const prevErr = this.activeErrorId;
    this.activeErrorId = null;

    if (action === 'open_settings') {
      if (prevErr === 'bluetooth_disabled') {
        await this.ctx.wearable.bluetooth.requestEnableBluetooth();
      } else if (prevErr === 'ble_permission_denied') {
        await this.ctx.wearable.permissions.request('bluetooth_le');
      } else {
        const opened = this.ctx.wearable.permissions.openHealthConnectSettings();
        if (!opened) {
          this.screen = 'permissions';
        }
      }
      this.paint();
      return;
    }

    if (action === 'view_guide') {
      await this.openWizard(this.selectedBrand);
      this.wizardStep = 2;
      this.paint();
      return;
    }

    if (action === 'choose_other_device') {
      this.screen = 'home';
      this.paint();
      return;
    }

    if (action === 'sync_now') {
      await this.runSyncNow(isId);
      return;
    }

    if (action === 'reconnect') {
      await this.runLiveReconnect(isId);
      return;
    }

    // retry
    if (this.screen === 'wizard' && this.wizardStep === 5) {
      await this.runBleScan(this.fallbackScanEnabled, isId);
    } else if (this.screen === 'live_hr') {
      await this.runLiveReconnect(isId);
    } else {
      await this.runSyncNow(isId);
    }
  }
}
