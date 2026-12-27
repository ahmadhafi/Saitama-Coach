import { computeProgressInsights, type WeeklyBarPoint } from '../../domain/analytics';
import { generateSundayReport } from '../../domain/report';
import type { AppContext } from '../context';

function renderGoalBar(label: string, current: number, target: number, unit: string): string {
  const pct = Math.min(100, Math.round((current / target) * 100));
  return `
    <div class="progress-item">
      <div class="row-between small">
        <strong>${label}</strong>
        <span class="tabular muted">${current} / ${target} ${unit} (${pct}%)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
    </div>
  `;
}

function renderWeeklySvgChart(
  series: WeeklyBarPoint[],
  mode: 'adherence' | 'running',
): string {
  const width = 480;
  const height = 140;
  const padLeft = 28;
  const padBottom = 24;
  const padTop = 12;
  const plotW = width - padLeft - 10;
  const plotH = height - padTop - padBottom;
  const step = plotW / Math.max(1, series.length);
  const barW = Math.max(14, step * 0.56);

  const maxVal =
    mode === 'adherence'
      ? 5
      : Math.max(5, Math.ceil(Math.max(...series.map((s) => s.runKm), 0) / 5) * 5);

  const bars = series
    .map((pt, idx) => {
      const val = mode === 'adherence' ? pt.completedSessions : pt.runKm;
      const barH = Math.max(val > 0 ? 4 : 0, (val / maxVal) * plotH);
      const x = padLeft + idx * step + (step - barW) * 0.5;
      const y = padTop + plotH - barH;
      const valText = mode === 'adherence' ? String(val) : val > 0 ? val.toFixed(1) : '0';
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" class="chart-bar" />
          <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" class="chart-val">${valText}</text>
          <text x="${(x + barW / 2).toFixed(1)}" y="${height - 6}" text-anchor="middle" class="chart-lbl">${pt.label}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" class="trend-svg" aria-label="${mode === 'adherence' ? 'Weekly completed sessions' : 'Weekly running distance'}">
      <line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - 8}" y2="${padTop + plotH}" class="chart-axis" />
      <text x="${padLeft - 4}" y="${padTop + 6}" text-anchor="end" class="chart-lbl">${maxVal}</text>
      <text x="${padLeft - 4}" y="${padTop + plotH}" text-anchor="end" class="chart-lbl">0</text>
      ${bars}
    </svg>
  `;
}

export function renderInsightsView(
  container: HTMLElement,
  ctx: AppContext,
  initialSubTab: 'dashboard' | 'report' = 'dashboard',
): void {
  let subTab: 'dashboard' | 'report' = initialSubTab;

  const paint = () => {
    const ins = computeProgressInsights({
      profile: ctx.profile,
      dayLogs: ctx.dayLogs,
      runs: ctx.runs,
      todayISO: ctx.todayISO,
    });
    const sync = ctx.syncClient.getStatus();

    const headerHtml = `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">Progress & Insights Dashboard</div>
            <h1>Training Progress</h1>
          </div>
          <div class="row">
            <button id="tab-dashboard" class="btn btn-sm ${subTab === 'dashboard' ? 'btn-active' : ''}">Dashboard</button>
            <button id="tab-report" class="btn btn-sm ${subTab === 'report' ? 'btn-active' : ''}">Sunday Report</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>Sync: <strong>${sync.available ? (sync.signedIn ? 'Connected to cPanel Server' : 'Server Ready — Sign in with PIN in Settings') : 'Local Device Storage (IndexedDB)'}</strong>${sync.lastSyncedISO ? ` (${sync.lastSyncedISO.slice(0, 16).replace('T', ' ')})` : ''}</span>
          ${sync.available && sync.signedIn ? '<button id="btn-sync-now" class="btn btn-sm">Sync Now</button>' : '<button id="btn-open-sync-settings" class="btn btn-sm">Sync Settings</button>'}
        </div>
      </div>
    `;

    if (subTab === 'report') {
      const report = generateSundayReport({
        referenceDateISO: ctx.todayISO,
        profile: ctx.profile,
        dayLogs: ctx.dayLogs,
        runs: ctx.runs,
        weekStates: ctx.weekStates,
      });

      container.innerHTML = `
        <div class="stack">
          ${headerHtml}
          <div class="panel stack-sm">
            <div class="row-between">
              <div>
                <div class="kicker">Sunday Adherence Report</div>
                <h2>Week ${report.weekStartISO} to ${report.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">Share Report</button>
                <button id="btn-copy-report" class="btn btn-sm">Copy Text</button>
              </div>
            </div>
            <pre class="pre-report">${report.text}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `;

      bindCommon(container, ctx, () => {
        subTab = 'dashboard';
        paint();
      }, () => {
        subTab = 'report';
        paint();
      });

      const statusEl = container.querySelector('#report-status');
      container.querySelector('#btn-copy-report')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(report.text);
          if (statusEl) statusEl.textContent = 'Report copied to clipboard.';
        } catch {
          if (statusEl) statusEl.textContent = 'Select and copy the text above manually.';
        }
      });
      container.querySelector('#btn-share-report')?.addEventListener('click', async () => {
        if (navigator.share) {
          try {
            await navigator.share({
              title: `Saitama Project Report (${report.weekStartISO})`,
              text: report.text,
            });
            if (statusEl) statusEl.textContent = 'Report shared.';
            return;
          } catch {
            // Fallback to copy
          }
        }
        try {
          await navigator.clipboard.writeText(report.text);
          if (statusEl) statusEl.textContent = 'Copied report text to clipboard.';
        } catch {
          if (statusEl) statusEl.textContent = 'Select and copy the text above to share.';
        }
      });
      return;
    }

    container.innerHTML = `
      <div class="stack">
        ${headerHtml}

        <div class="kpi-grid">
          <div class="panel kpi-card">
            <span class="metric-label">Dec 2027 Readiness</span>
            <span class="kpi-value tabular">${ins.goalReadinessPct}%</span>
            <span class="small muted">4-pillar benchmark</span>
          </div>
          <div class="panel kpi-card">
            <span class="metric-label">Adherence Rate</span>
            <span class="kpi-value tabular">${ins.adherencePct}%</span>
            <span class="small muted tabular">${ins.totalCompleted} done / ${ins.totalMissed} missed</span>
          </div>
          <div class="panel kpi-card">
            <span class="metric-label">Camera Form Clean</span>
            <span class="kpi-value tabular">${ins.formAccuracyPct !== null ? `${ins.formAccuracyPct}%` : '--'}</span>
            <span class="small muted tabular">${ins.totalCameraValidReps} valid / ${ins.totalCameraRejectedReps} fault</span>
          </div>
          <div class="panel kpi-card">
            <span class="metric-label">Total Running</span>
            <span class="kpi-value tabular">${ins.totalRunKm.toFixed(1)} km</span>
            <span class="small muted tabular">Avg ${ins.avgPaceLabel} | Max ${ins.longestRunKm.toFixed(1)} km</span>
          </div>
        </div>

        <div class="panel stack-sm">
          <h2>Actionable Insights</h2>
          <ul class="clean-list">
            ${ins.coachingInsights.map((line) => `<li>${line}</li>`).join('')}
          </ul>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2>December 2027 Goal Test Progress</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${renderGoalBar('Push-ups (best session / baseline)', ins.bestPushupsSession, 100, 'reps')}
            ${renderGoalBar('Squats (best session / baseline)', ins.bestSquatsSession, 100, 'reps')}
            ${renderGoalBar('Sit-ups (best session / baseline)', ins.bestSitupsSession, 100, 'reps')}
            ${renderGoalBar('10 km Run (longest logged)', ins.longestRunKm, 10, 'km')}
          </div>
        </div>

        <div class="grid-2">
          <div class="panel stack-sm">
            <div class="row-between">
              <h3>Weekly Completed Sessions (8 Weeks)</h3>
              <span class="small muted">Target: 5/wk</span>
            </div>
            ${renderWeeklySvgChart(ins.weeklySeries, 'adherence')}
          </div>
          <div class="panel stack-sm">
            <div class="row-between">
              <h3>Weekly Run Distance (km)</h3>
              <span class="small muted tabular">${ins.totalRuns} total run(s)</span>
            </div>
            ${renderWeeklySvgChart(ins.weeklySeries, 'running')}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2>Dumbbell Strength Progression (Cap: ${ctx.profile.maxDumbbellKg} kg)</h2>
            <span class="small muted">Step: +${ctx.profile.dumbbellIncrementKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lift</th>
                  <th>Working Weight</th>
                  <th>Next Target</th>
                  <th>Cap Progress</th>
                </tr>
              </thead>
              <tbody>
                ${ins.strengthRows
                  .map(
                    (row) => `
                    <tr>
                      <td>${row.name}</td>
                      <td class="tabular"><strong>${row.currentKg} kg</strong></td>
                      <td class="tabular muted">${row.atCap ? 'At cap (tempo/pause)' : `${row.nextKg} kg`}</td>
                      <td class="tabular">${row.pctOfCap}%</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindCommon(container, ctx, () => {
      subTab = 'dashboard';
      paint();
    }, () => {
      subTab = 'report';
      paint();
    });
  };

  paint();
}

function bindCommon(
  container: HTMLElement,
  ctx: AppContext,
  onDash: () => void,
  onReport: () => void,
): void {
  container.querySelector('#tab-dashboard')?.addEventListener('click', onDash);
  container.querySelector('#tab-report')?.addEventListener('click', onReport);
  container.querySelector('#btn-open-sync-settings')?.addEventListener('click', () => {
    ctx.navigate('settings');
  });
  container.querySelector('#btn-sync-now')?.addEventListener('click', async () => {
    await ctx.syncClient.pullAndMerge(ctx.store);
    await ctx.syncClient.pushNow(ctx.store);
    await ctx.refreshState(false);
    renderInsightsView(container, ctx, 'dashboard');
  });
}
