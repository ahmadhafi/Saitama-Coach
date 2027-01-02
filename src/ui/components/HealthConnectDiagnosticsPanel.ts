import {
  HealthConnectSourceRegistry,
  type HealthConnectAvailabilityReport,
  type HealthSyncDiagnosticsState,
  type WearableManager,
} from '../../services/wearable';
import { escapeHtml as esc } from '../utils/html';

export interface DiagnosticsRenderInput {
  availability: HealthConnectAvailabilityReport;
  syncState: HealthSyncDiagnosticsState;
  isDevMode?: boolean;
}

/**
 * Pure HTML builder for the development-only Health Connect Diagnostics Panel.
 * Never logs or exposes sensitive health metric values; shows only availability,
 * per-metric permission states, detected source apps, record counts, sync timestamps,
 * and sanitized error codes.
 */
export function buildHealthConnectDiagnosticsHtml(input: DiagnosticsRenderInput): string {
  const isDev = input.isDevMode ?? Boolean(import.meta.env?.DEV);
  if (!isDev) {
    return '';
  }

  const { availability, syncState } = input;
  const classifiedSources = HealthConnectSourceRegistry.classifyAll(syncState.detectedSources);

  const permRows = Object.entries(availability.permissionsByMetric)
    .map(
      ([metric, state]) =>
        `<tr><td><code>${esc(metric)}</code></td><td>${esc(state)}</td><td>${esc(
          String(syncState.recordCountsByMetric[metric as keyof typeof syncState.recordCountsByMetric] ?? 0)
        )}</td></tr>`
    )
    .join('');

  const sourceList =
    classifiedSources.length > 0
      ? classifiedSources
          .map(
            (s) =>
              `<li><strong>${esc(s.displayName)}</strong> (<code>${esc(s.packageName)}</code>) &bull; ${esc(s.category)}</li>`
          )
          .join('')
      : '<li class="muted">No detected Health Connect sources yet.</li>';

  return `
    <section class="panel stack-sm" data-dev-diagnostics="health-connect">
      <div class="row-between">
        <div class="kicker">DEV DIAGNOSTICS &bull; HEALTH CONNECT</div>
        ${
          availability.requiresPhysicalDevice
            ? '<span class="fm-chip-cyan">REQUIRES PHYSICAL DEVICE</span>'
            : `<span class="fm-chip-cyan">${esc(availability.status)}</span>`
        }
      </div>
      <div class="small muted">
        Android SDK: <strong>${esc(String(availability.androidSdkInt ?? 'N/A'))}</strong> &bull;
        Google Services: <strong>${esc(String(availability.googleServicesAvailable ?? 'N/A'))}</strong> &bull;
        Auth: <strong>${esc(availability.authorizationState)}</strong> &bull;
        Freshness: <strong>${esc(syncState.dataFreshness)}</strong>
      </div>
      <div class="small muted">
        Garmin Note: ${esc(availability.garminNoticeId)} (Supported on this device: <strong>${availability.garminHealthConnectSupported ? 'Yes' : 'No'}</strong>)
      </div>
      <div class="small muted">
        Last Successful Sync: <strong>${esc(syncState.lastSuccessfulSyncAt ?? 'Never')}</strong> &bull;
        Last Failed Sync: <strong>${esc(syncState.lastFailedSyncAt ?? 'None')}</strong> &bull;
        Sanitized Error: <code>${esc(syncState.lastSanitizedErrorCode ?? 'NONE')}</code>
      </div>
      <div>
        <div class="small" style="font-weight:600;margin-bottom:4px">Detected Source Applications</div>
        <ul class="small" style="margin:0;padding-left:18px">${sourceList}</ul>
      </div>
      <div style="overflow-x:auto">
        <table class="small" style="width:100%;border-collapse:collapse">
          <thead>
            <tr><th align="left">Metric</th><th align="left">Permission</th><th align="left">Records</th></tr>
          </thead>
          <tbody>${permRows}</tbody>
        </table>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" data-hc-diag-action="sync-now">Sync Now</button>
        <button type="button" class="btn btn-sm" data-hc-diag-action="perm-activity">Ask Activity Perms</button>
        <button type="button" class="btn btn-sm" data-hc-diag-action="perm-sleep">Ask Sleep Perms</button>
        <button type="button" class="btn btn-sm" data-hc-diag-action="open-settings">HC Settings</button>
      </div>
    </section>
  `;
}

export function mountHealthConnectDiagnosticsPanel(
  container: HTMLElement,
  manager: WearableManager,
  userId: string,
  isDevMode: boolean = Boolean(import.meta.env?.DEV)
): void {
  if (!isDevMode) {
    container.innerHTML = '';
    return;
  }

  const paint = () => {
    const availability = manager.healthConnect.checkAvailability();
    const syncState = manager.healthSync.getDiagnostics();
    container.innerHTML = buildHealthConnectDiagnosticsHtml({ availability, syncState, isDevMode });

    container.querySelector('[data-hc-diag-action="sync-now"]')?.addEventListener('click', async () => {
      await manager.healthSync.syncNow(userId, 'today');
      paint();
    });
    container.querySelector('[data-hc-diag-action="perm-activity"]')?.addEventListener('click', async () => {
      await manager.healthConnect.requestPermissionsForFeature('activity');
      paint();
    });
    container.querySelector('[data-hc-diag-action="perm-sleep"]')?.addEventListener('click', async () => {
      await manager.healthConnect.requestPermissionsForFeature('sleep');
      paint();
    });
    container.querySelector('[data-hc-diag-action="open-settings"]')?.addEventListener('click', () => {
      manager.permissions.openHealthConnectSettings();
    });
  };

  paint();
}
