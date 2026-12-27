import { computeProgressInsights, type WeeklyBarPoint } from '../../domain/analytics';
import { generateSundayReport } from '../../domain/report';
import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import type { WeightEntry } from '../../domain/types';
import { calculateBmi } from '../../domain/workouts';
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

function renderWeightSvg(entries: WeightEntry[], fallbackKg: number): string {
  const pts =
    entries.length > 0
      ? entries.slice(-10)
      : [{ dateISO: 'Today', weightKg: fallbackKg, updatedAtISO: '' }];
  const width = 460;
  const height = 130;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const weights = pts.map((p) => p.weightKg);
  const minW = Math.floor(Math.min(...weights) - 1);
  const maxW = Math.ceil(Math.max(...weights) + 1);
  const span = Math.max(1, maxW - minW);

  const coords = pts.map((p, i) => {
    const x =
      pts.length === 1 ? padL + plotW * 0.5 : padL + (i / (pts.length - 1)) * plotW;
    const y = padT + plotH - ((p.weightKg - minW) / span) * plotH;
    return { x, y, label: p.dateISO.slice(5) || p.dateISO, kg: p.weightKg };
  });

  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const dots = coords
    .map(
      (c) => `
      <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${c.x.toFixed(1)}" y="${(c.y - 7).toFixed(1)}" text-anchor="middle" class="chart-val">${c.kg.toFixed(1)}</text>
      <text x="${c.x.toFixed(1)}" y="${height - 5}" text-anchor="middle" class="chart-lbl">${c.label}</text>
    `,
    )
    .join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" class="trend-svg" aria-label="Weight history chart">
      <line x1="${padL}" y1="${padT + plotH}" x2="${width - padR}" y2="${padT + plotH}" class="chart-axis" />
      <text x="${padL - 5}" y="${padT + 5}" text-anchor="end" class="chart-lbl">${maxW}</text>
      <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" class="chart-lbl">${minW}</text>
      ${pts.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${poly}" />` : ''}
      ${dots}
    </svg>
  `;
}

function renderWeeklySvgChart(
  series: WeeklyBarPoint[],
  mode: 'adherence' | 'running',
): string {
  const width = 480;
  const height = 136;
  const padLeft = 28;
  const padBottom = 22;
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
          <text x="${(x + barW / 2).toFixed(1)}" y="${height - 5}" text-anchor="middle" class="chart-lbl">${pt.label}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" class="trend-svg">
      <line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - 8}" y2="${padTop + plotH}" class="chart-axis" />
      <text x="${padLeft - 4}" y="${padTop + 6}" text-anchor="end" class="chart-lbl">${maxVal}</text>
      <text x="${padLeft - 4}" y="${padTop + plotH}" text-anchor="end" class="chart-lbl">0</text>
      ${bars}
    </svg>
  `;
}

import type { LeaderboardResponse } from '../../storage/syncClient';

function renderTogetherSection(
  board: LeaderboardResponse | null,
  signedIn: boolean,
  available: boolean,
  loading: boolean,
): string {
  if (!available) return '';
  if (!signedIn) {
    return `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">Together — Overall Progress</div>
            <h2 style="margin:0">Push Each Other</h2>
          </div>
          <button id="btn-together-signin" class="btn btn-primary btn-sm">Sign In</button>
        </div>
        <p class="small muted" style="margin:0">Sign in with your own account so both of you see each other's weekly sessions, streaks, and Saitama goal progress side by side.</p>
      </div>
    `;
  }
  if (loading && !board) {
    return `
      <div class="panel stack-sm">
        <div class="kicker">Together — Overall Progress</div>
        <p class="small muted" style="margin:0">Loading partner progress...</p>
      </div>
    `;
  }
  if (!board) return '';

  const membersHtml = board.members
    .map((m, idx) => {
      const weekPct = Math.min(100, Math.round((m.workoutsThisWeek / Math.max(1, m.weeklyGoalDays)) * 100));
      return `
        <div class="together-member-card ${m.isCurrentUser ? 'is-me' : ''}">
          <div class="row-between">
            <div class="row" style="gap:8px">
              <span class="member-rank-pill tabular">#${idx + 1}</span>
              <div>
                <div style="font-weight:800;font-size:15px">
                  ${m.displayName} ${m.isCurrentUser ? '<span class="small accent-text">(You)</span>' : ''}
                </div>
                <div class="small muted">@${m.username}${m.lastActiveDateISO ? ` &bull; Last active ${m.lastActiveDateISO}` : ' &bull; Ready to start'}</div>
              </div>
            </div>
            <div style="text-align:right">
              <div class="tabular" style="font-weight:800;font-size:16px">${m.workoutsThisWeek}/${m.weeklyGoalDays}</div>
              <div class="small muted">this week</div>
            </div>
          </div>

          <div class="progress-track" style="margin:8px 0">
            <div class="progress-fill" style="width:${weekPct}%"></div>
          </div>

          <div class="together-stats-row tabular small">
            <span>Workouts: <strong>${m.totalWorkouts}</strong></span>
            <span>Streak: <strong>${m.currentStreakDays}d</strong></span>
            <span>Runs: <strong>${m.totalRunKm} km</strong></span>
            <span>Kcal: <strong>${m.totalKcal}</strong></span>
            <span>Goal: <strong>${m.goalReadinessPct}%</strong></span>
          </div>
          ${
            m.lastWorkoutTitle
              ? `<div class="small muted" style="margin-top:4px">Latest: ${m.lastWorkoutTitle}</div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  return `
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">Together — Overall Dashboard</div>
          <h2 style="margin:0">Team Progress (${board.team.memberCount} ${board.team.memberCount === 1 ? 'Member' : 'Members'})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">Refresh</button>
      </div>

      <div class="report-top-3 panel-alt" style="padding:10px 8px">
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${board.team.combinedWorkouts}</div>
          <div class="small muted">Combined Workouts</div>
        </div>
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${board.team.combinedRunKm} km</div>
          <div class="small muted">Combined Runs</div>
        </div>
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${board.team.combinedKcal}</div>
          <div class="small muted">Combined Kcal</div>
        </div>
      </div>

      <div class="stack-sm">
        ${membersHtml}
      </div>

      ${
        board.members.length === 1
          ? `<p class="small muted" style="margin:2px 0 0">Invite your partner to open the app on their phone and tap <strong>Create Account</strong> — their progress will appear right here automatically.</p>`
          : ''
      }
    </div>
  `;
}

export function renderInsightsView(
  container: HTMLElement,
  ctx: AppContext,
  initialSubTab: 'dashboard' | 'report' = 'dashboard',
): void {
  let subTab: 'dashboard' | 'report' = initialSubTab;
  let showWeightForm = false;
  let showBmiForm = false;
  let showAllHistory = false;
  let leaderboard: LeaderboardResponse | null = null;
  let loadingBoard = false;

  const loadLeaderboard = async () => {
    const st = ctx.syncClient.getStatus();
    if (!st.available || !st.signedIn) return;
    loadingBoard = true;
    const data = await ctx.syncClient.fetchLeaderboard(ctx.todayISO);
    loadingBoard = false;
    if (data) {
      leaderboard = data;
      paint();
    }
  };

  const paint = () => {
    const ins = computeProgressInsights({
      profile: ctx.profile,
      dayLogs: ctx.dayLogs,
      runs: ctx.runs,
      todayISO: ctx.todayISO,
    });
    const sync = ctx.syncClient.getStatus();

    const totalWorkouts = Math.max(ins.totalCompleted, ctx.workoutHistory.length);
    const historyKcal = ctx.workoutHistory.reduce((s, h) => s + h.kcal, 0);
    const runKcal = Math.round(ins.totalRunKm * 60);
    const totalKcal = historyKcal + runKcal;
    const historyMins = Math.round(
      ctx.workoutHistory.reduce((s, h) => s + h.durationSec, 0) / 60,
    );
    const runMins = Math.round(ctx.runs.reduce((s, r) => s + r.durationSec, 0) / 60);
    const totalMinutes = historyMins + runMins;

    const latestWeight =
      ctx.weightLogs.length > 0
        ? ctx.weightLogs[ctx.weightLogs.length - 1]!.weightKg
        : ctx.profile.weightKg ?? 68;
    const heaviestKg =
      ctx.weightLogs.length > 0
        ? Math.max(...ctx.weightLogs.map((w) => w.weightKg))
        : latestWeight;
    const lightestKg =
      ctx.weightLogs.length > 0
        ? Math.min(...ctx.weightLogs.map((w) => w.weightKg))
        : latestWeight;
    const bmiInfo = calculateBmi(latestWeight, ctx.profile.heightCm);
    const bmiMarkerPct = Math.max(2, Math.min(98, ((bmiInfo.bmi - 15) / (40 - 15)) * 100));

    // 7-day history strip
    const mondayISO = getMondayOfWeekISO(ctx.todayISO);
    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const historyStrip = Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(mondayISO, i);
      const dayNum = Number(iso.slice(8, 10));
      const log = ctx.dayLogs[iso];
      const done =
        log?.status === 'completed' ||
        log?.status === 'completed_minimum' ||
        ctx.workoutHistory.some((h) => h.dateISO === iso);
      const isToday = iso === ctx.todayISO;
      return `
        <div class="goal-day-cell">
          <span class="small muted">${dayLabels[i]}</span>
          <div class="goal-day-circle ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''}">${dayNum}</div>
        </div>
      `;
    }).join('');

    const headerHtml = `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">Report & Progress Insights</div>
            <h1 style="margin:0">Report</h1>
          </div>
          <div class="row">
            <button id="tab-dashboard" class="btn btn-sm btn-pill ${subTab === 'dashboard' ? 'btn-active' : ''}">Dashboard</button>
            <button id="tab-report" class="btn btn-sm btn-pill ${subTab === 'report' ? 'btn-active' : ''}">Sunday Report</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>Account: <strong>${sync.available ? (sync.signedIn && sync.user ? `${sync.user.displayName} (@${sync.user.username})` : 'Not signed in — Sign in in Settings') : 'Local Device Storage'}</strong></span>
          ${sync.available && sync.signedIn ? '<button id="btn-sync-now" class="btn btn-sm btn-pill">Sync Now</button>' : '<button id="btn-open-sync-settings" class="btn btn-sm btn-pill">Account</button>'}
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
                <div class="kicker">Shareable Sunday Summary</div>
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

      bindCommon();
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
            // Fallback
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

        ${renderTogetherSection(leaderboard, sync.signedIn, sync.available, loadingBoard)}

        <!-- Home Workout Top 3 Counters: Workouts | Kcal | Minutes -->
        <div class="panel report-top-3">
          <div class="report-top-cell">
            <div class="kpi-value tabular">${totalWorkouts}</div>
            <div class="small muted">Workouts</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${totalKcal}</div>
            <div class="small muted">Kcal</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${totalMinutes}</div>
            <div class="small muted">Minutes</div>
          </div>
        </div>

        <!-- History Strip + Streak -->
        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">History</h2>
            <button id="btn-toggle-history" class="btn btn-sm">${showAllHistory ? 'Hide records' : 'All records'}</button>
          </div>
          <div class="goal-strip">${historyStrip}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>Day Streak: <strong class="tabular">${ins.currentStreakDays}</strong></span>
            <span>Adherence: <strong class="tabular">${ins.adherencePct}%</strong></span>
            <span>AI Form Clean: <strong class="tabular">${ins.formAccuracyPct !== null ? `${ins.formAccuracyPct}%` : '--'}</strong></span>
          </div>
          ${
            showAllHistory
              ? `<div class="stack-sm" style="margin-top:6px">
                  ${
                    ctx.workoutHistory.length > 0
                      ? ctx.workoutHistory
                          .slice(0, 15)
                          .map(
                            (h) =>
                              `<div class="panel-alt row-between small">
                                <div><strong>${h.title}</strong><div class="muted tabular">${h.dateISO} &nbsp;|&nbsp; ${Math.round(h.durationSec / 60)} min &nbsp;|&nbsp; ${h.kcal} kcal</div></div>
                                <span class="tabular muted">${h.cameraValidReps} clean / ${h.cameraRejectedReps} fault</span>
                              </div>`,
                          )
                          .join('')
                      : '<p class="small muted" style="margin:0">No completed workouts logged yet.</p>'
                  }
                </div>`
              : ''
          }
        </div>

        <!-- Weight Tracker Card (from Home Workout UI) -->
        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">Weight</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">Log</button>
          </div>
          ${
            showWeightForm
              ? `<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${latestWeight}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">Save kg</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">Cancel</button>
                </div>`
              : ''
          }
          <div class="row-between">
            <div>
              <div class="small muted">Current</div>
              <div class="kpi-value tabular">${latestWeight.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>Heaviest: <strong>${heaviestKg.toFixed(1)} kg</strong></div>
              <div>Lightest: <strong>${lightestKg.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${renderWeightSvg(ctx.weightLogs, latestWeight)}
        </div>

        <!-- BMI Card (from Home Workout UI) -->
        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">Edit</button>
          </div>
          ${
            showBmiForm
              ? `<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">Height (cm)</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${ctx.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">Weight (kg)</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${latestWeight}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">Save</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">Cancel</button>
                  </div>
                </div>`
              : ''
          }
          <div class="row-between">
            <div class="kpi-value tabular">${bmiInfo.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${bmiInfo.label}</div>
          </div>
          <div class="bmi-scale-wrap">
            <div class="bmi-marker" style="left:${bmiMarkerPct.toFixed(1)}%"></div>
            <div class="bmi-bar">
              <span class="bmi-seg seg-under" style="flex:3.5"></span>
              <span class="bmi-seg seg-normal" style="flex:6.5"></span>
              <span class="bmi-seg seg-over" style="flex:5"></span>
              <span class="bmi-seg seg-obese" style="flex:10"></span>
            </div>
            <div class="bmi-ticks tabular">
              <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
            </div>
          </div>
          <div class="row-between small muted">
            <span>Height</span>
            <strong class="tabular">${ctx.profile.heightCm} cm</strong>
          </div>
        </div>

        <!-- Saitama 2027 Goal Test Readiness + Actionable Insights -->
        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">December 2027 Saitama Goal (${ins.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${renderGoalBar('Push-ups (best session / baseline)', ins.bestPushupsSession, 100, 'reps')}
            ${renderGoalBar('Squats (best session / baseline)', ins.bestSquatsSession, 100, 'reps')}
            ${renderGoalBar('Sit-ups (best session / baseline)', ins.bestSitupsSession, 100, 'reps')}
            ${renderGoalBar('10 km Run (longest logged)', ins.longestRunKm, 10, 'km')}
          </div>
          <hr class="divider" />
          <h3>Actionable Insights</h3>
          <ul class="clean-list">
            ${ins.coachingInsights.map((line) => `<li>${line}</li>`).join('')}
          </ul>
        </div>

        <div class="grid-2">
          <div class="panel stack-sm">
            <h3>Weekly Completed Sessions (8 Weeks)</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'adherence')}
          </div>
          <div class="panel stack-sm">
            <h3>Weekly Run Distance (km)</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'running')}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">Dumbbell Strength Progression</h2>
            <span class="small muted">Cap ${ctx.profile.maxDumbbellKg} kg | Step +${ctx.profile.dumbbellIncrementKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Lift</th><th>Weight</th><th>Next</th><th>Cap</th></tr>
              </thead>
              <tbody>
                ${ins.strengthRows
                  .map(
                    (row) => `
                    <tr>
                      <td>${row.name}</td>
                      <td class="tabular"><strong>${row.currentKg} kg</strong></td>
                      <td class="tabular muted">${row.atCap ? 'Tempo/Pause' : `${row.nextKg} kg`}</td>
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

    bindCommon();

    container.querySelector('#btn-toggle-history')?.addEventListener('click', () => {
      showAllHistory = !showAllHistory;
      paint();
    });

    container.querySelector('#btn-toggle-weight')?.addEventListener('click', () => {
      showWeightForm = !showWeightForm;
      paint();
    });
    container.querySelector('#btn-cancel-weight')?.addEventListener('click', () => {
      showWeightForm = false;
      paint();
    });
    container.querySelector('#btn-save-weight')?.addEventListener('click', async () => {
      const kg = Number(container.querySelector<HTMLInputElement>('#input-log-weight')?.value ?? 0);
      if (kg >= 30 && kg <= 250) {
        const rounded = Math.round(kg * 10) / 10;
        await ctx.store.saveWeight({
          dateISO: ctx.todayISO,
          weightKg: rounded,
          updatedAtISO: new Date().toISOString(),
        });
        await ctx.store.saveProfile({ ...ctx.profile, weightKg: rounded });
        await ctx.refreshState(true);
        showWeightForm = false;
        paint();
      }
    });

    container.querySelector('#btn-toggle-bmi')?.addEventListener('click', () => {
      showBmiForm = !showBmiForm;
      paint();
    });
    container.querySelector('#btn-cancel-bmi')?.addEventListener('click', () => {
      showBmiForm = false;
      paint();
    });
    container.querySelector('#btn-save-bmi')?.addEventListener('click', async () => {
      const h = Number(container.querySelector<HTMLInputElement>('#bmi-height')?.value ?? ctx.profile.heightCm);
      const w = Number(container.querySelector<HTMLInputElement>('#bmi-weight')?.value ?? latestWeight);
      if (h >= 100 && h <= 230 && w >= 30 && w <= 250) {
        const roundedW = Math.round(w * 10) / 10;
        await ctx.store.saveWeight({
          dateISO: ctx.todayISO,
          weightKg: roundedW,
          updatedAtISO: new Date().toISOString(),
        });
        await ctx.store.saveProfile({
          ...ctx.profile,
          heightCm: Math.round(h),
          weightKg: roundedW,
        });
        await ctx.refreshState(true);
        showBmiForm = false;
        paint();
      }
    });
  };

  function bindCommon(): void {
    container.querySelector('#tab-dashboard')?.addEventListener('click', () => {
      subTab = 'dashboard';
      paint();
    });
    container.querySelector('#tab-report')?.addEventListener('click', () => {
      subTab = 'report';
      paint();
    });
    container.querySelector('#btn-open-sync-settings')?.addEventListener('click', () => {
      ctx.navigate('settings');
    });
    container.querySelector('#btn-together-signin')?.addEventListener('click', () => {
      ctx.navigate('settings');
    });
    container.querySelector('#btn-refresh-together')?.addEventListener('click', () => {
      void loadLeaderboard();
    });
    container.querySelector('#btn-sync-now')?.addEventListener('click', async () => {
      await ctx.syncClient.pullAndMerge(ctx.store);
      await ctx.syncClient.pushNow(ctx.store);
      await ctx.refreshState(false);
      await loadLeaderboard();
      paint();
    });
  }

  paint();
  void loadLeaderboard();
}
