import { computeProgressInsights, type WeeklyBarPoint } from '../../domain/analytics';
import { computeAchievementBadges } from '../../domain/gymScience';
import { computeNutritionTargets, summarizeDailyIntake } from '../../domain/nutrition';
import { generateSundayReport } from '../../domain/report';
import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import type { WeightEntry } from '../../domain/types';
import { calculateBmi } from '../../domain/workouts';
import { getLang } from '../../i18n/translations';
import type { LeaderboardResponse } from '../../storage/syncClient';
import {
  mountSpinlockCalculator,
  renderPrAnd1RmHtml,
  renderRecoveryHeatmapHtml,
} from '../components/GymToolsPanel';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';

function renderGoalBar(label: string, current: number, target: number, unit: string): string {
  const pct = Math.min(100, Math.round((current / target) * 100));
  return `
    <div class="progress-item">
      <div class="row-between small">
        <strong>${escapeHtml(label)}</strong>
        <span class="tabular muted">${current} / ${target} ${escapeHtml(unit)} (${pct}%)</span>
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
      : [{ dateISO: getLang() === 'id' ? 'Hari Ini' : 'Today', weightKg: fallbackKg, updatedAtISO: '' }];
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
    return { x, y, label: p.dateISO.length >= 10 ? p.dateISO.slice(5) : p.dateISO, kg: p.weightKg };
  });

  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const dots = coords
    .map(
      (c) => `
      <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${c.x.toFixed(1)}" y="${(c.y - 7).toFixed(1)}" text-anchor="middle" class="chart-val">${c.kg.toFixed(1)}</text>
      <text x="${c.x.toFixed(1)}" y="${height - 5}" text-anchor="middle" class="chart-lbl">${escapeHtml(c.label)}</text>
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
          <text x="${(x + barW / 2).toFixed(1)}" y="${height - 5}" text-anchor="middle" class="chart-lbl">${escapeHtml(pt.label)}</text>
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

function renderTogetherSection(
  board: LeaderboardResponse | null,
  signedIn: boolean,
  available: boolean,
  loading: boolean,
  isId: boolean,
  coupleGoal: number,
  nudgeFeedback: string,
): string {
  if (!available) return '';
  if (!signedIn) {
    return `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${isId ? 'Latihan Bersama — Progres Tim' : 'Together — Overall Progress'}</div>
            <h2 style="margin:0">${isId ? 'Saling Semangati' : 'Push Each Other'}</h2>
          </div>
          <button id="btn-together-signin" class="btn btn-primary btn-sm">${isId ? 'Masuk' : 'Sign In'}</button>
        </div>
        <p class="small muted" style="margin:0">${
          isId
            ? 'Masuk dengan akun masing-masing agar progres mingguan, streak, dan target kalian tampil berdampingan.'
            : "Sign in with your own account so both of you see each other's weekly sessions, streaks, and Saitama goal progress side by side."
        }</p>
      </div>
    `;
  }
  if (loading && !board) {
    return `
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Latihan Bersama' : 'Together — Overall Progress'}</div>
        <p class="small muted" style="margin:0">${isId ? 'Memuat progres pasangan...' : 'Loading partner progress...'}</p>
      </div>
    `;
  }
  if (!board) return '';

  const couplePct = Math.min(100, Math.round((board.team.combinedWorkoutsThisWeek / Math.max(2, coupleGoal)) * 100));
  const partner = board.members.find((m) => !m.isCurrentUser) ?? null;
  const recentNudges = (board.nudges ?? []).slice(0, 3);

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
                  ${escapeHtml(m.displayName)} ${m.isCurrentUser ? `<span class="small accent-text">(${isId ? 'Kamu' : 'You'})</span>` : ''}
                </div>
                <div class="small muted">@${escapeHtml(m.username)}${m.lastActiveDateISO ? ` &bull; ${isId ? 'Aktif' : 'Last active'} ${escapeHtml(m.lastActiveDateISO)}` : ` &bull; ${isId ? 'Siap mulai' : 'Ready to start'}`}</div>
              </div>
            </div>
            <div style="text-align:right">
              <div class="tabular" style="font-weight:800;font-size:16px">${m.workoutsThisWeek}/${m.weeklyGoalDays}</div>
              <div class="small muted">${isId ? 'minggu ini' : 'this week'}</div>
            </div>
          </div>

          <div class="progress-track" style="margin:8px 0">
            <div class="progress-fill" style="width:${weekPct}%"></div>
          </div>

          <div class="together-stats-row tabular small">
            <span>${isId ? 'Latihan' : 'Workouts'}: <strong>${m.totalWorkouts}</strong></span>
            <span>Streak: <strong>${m.currentStreakDays}${isId ? 'h' : 'd'}</strong></span>
            <span>${isId ? 'Lari' : 'Runs'}: <strong>${m.totalRunKm} km</strong></span>
            <span>Kcal: <strong>${m.totalKcal}</strong></span>
            <span>Target: <strong>${m.goalReadinessPct}%</strong></span>
          </div>
          ${
            m.lastWorkoutTitle
              ? `<div class="small muted" style="margin-top:4px">${isId ? 'Terakhir' : 'Latest'}: ${escapeHtml(m.lastWorkoutTitle)}</div>`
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
          <div class="kicker">${isId ? 'Latihan Bersama — Tantangan Pasangan' : 'Together — Couple Challenge'}</div>
          <h2 style="margin:0">${isId ? 'Progres Tim' : 'Team Progress'} (${board.team.memberCount} ${isId ? 'Anggota' : (board.team.memberCount === 1 ? 'Member' : 'Members')})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${isId ? 'Muat Ulang' : 'Refresh'}</button>
      </div>

      <!-- Shared Weekly Couple Challenge Bar -->
      <div class="panel-alt stack-sm">
        <div class="row-between small">
          <strong>🤝 ${isId ? 'Target Mingguan Berdua' : 'Shared Weekly Goal'}</strong>
          <span class="tabular"><strong>${board.team.combinedWorkoutsThisWeek} / ${coupleGoal}</strong> ${isId ? 'sesi' : 'sessions'} (${couplePct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${couplePct}%;background:linear-gradient(90deg,#1d63ff,#10b981)"></div></div>
      </div>

      <div class="report-top-3 panel-alt" style="padding:10px 8px">
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${board.team.combinedWorkouts}</div>
          <div class="small muted">${isId ? 'Total Latihan' : 'Combined Workouts'}</div>
        </div>
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${board.team.combinedRunKm} km</div>
          <div class="small muted">${isId ? 'Total Lari' : 'Combined Runs'}</div>
        </div>
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${board.team.combinedKcal}</div>
          <div class="small muted">${isId ? 'Total Kcal' : 'Combined Kcal'}</div>
        </div>
      </div>

      <div class="stack-sm">
        ${membersHtml}
      </div>

      ${
        partner
          ? `<div class="panel-alt stack-sm">
              <div class="small" style="font-weight:700">💬 ${isId ? `Kirim Semangat ke ${escapeHtml(partner.displayName)}` : `Send Nudge to ${escapeHtml(partner.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-emoji="🔥" data-nudge-msg="${isId ? 'Ayo latihan hari ini, semangat!' : "Let's crush today's workout!"}">🔥 ${isId ? 'Ayo Latihan!' : "Let's Go!"}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-emoji="👏" data-nudge-msg="${isId ? 'Keren banget progresmu minggu ini!' : 'Proud of your progress this week!'}">👏 ${isId ? 'Keren Banget!' : 'High Five!'}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-emoji="💧" data-nudge-msg="${isId ? 'Jangan lupa minum air & cukup protein ya!' : 'Remember hydration & protein today!'}">💧 ${isId ? 'Ingat Minum & Protein' : 'Hydrate!'}</button>
              </div>
              ${nudgeFeedback ? `<div class="small accent-text">${escapeHtml(nudgeFeedback)}</div>` : ''}
            </div>`
          : `<p class="small muted" style="margin:2px 0 0">${
              isId
                ? 'Ajak pasanganmu buka aplikasi dan pilih <strong>Buat Akun</strong> — progresnya & fitur kirim semangat akan tampil otomatis di sini.'
                : 'Invite your partner to open the app and tap <strong>Create Account</strong> — shared progress & nudges will appear here automatically.'
            }</p>`
      }

      ${
        recentNudges.length > 0
          ? `<div class="stack-sm">
              ${recentNudges
                .map(
                  (n) =>
                    `<div class="nudge-pill small"><span>${escapeHtml(n.emoji)} <strong>${escapeHtml(n.fromDisplayName)}:</strong> ${escapeHtml(n.message)}</span></div>`,
                )
                .join('')}
            </div>`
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
  let nudgeFeedback = '';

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
    const isId = getLang() === 'id';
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

    // 7-day history strip (aligned with HomeView localized day letters)
    const mondayISO = getMondayOfWeekISO(ctx.todayISO);
    const freezeUsedThisWeek = ctx.profile.streakFreezesUsedWeekISO === mondayISO;
    const dayLabels = isId ? ['S', 'S', 'R', 'K', 'J', 'S', 'M'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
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

    const todayWellness = ctx.wellnessLogs[ctx.todayISO] ?? null;
    const nutTargets = computeNutritionTargets(ctx.profile, latestWeight, totalWorkouts > 0);
    const intake = summarizeDailyIntake(todayWellness);
    const totalCameraValidReps = ctx.workoutHistory.reduce((s, h) => s + h.cameraValidReps, 0);
    const coupleGoal = ctx.profile.coupleWeeklyGoal ?? 8;
    const badges = computeAchievementBadges({
      totalWorkouts,
      streakDays: ins.currentStreakDays,
      totalCameraValidReps,
      formAccuracyPct: ins.formAccuracyPct,
      customCount: (ctx.profile.customPrograms ?? []).length,
      waterHitToday: intake.waterMl >= nutTargets.waterMl,
      proteinHitToday: intake.proteinG >= nutTargets.proteinG,
      coupleCombinedWeek: leaderboard?.team.combinedWorkoutsThisWeek ?? 0,
      coupleGoal,
    });
    const unlockedCount = badges.filter((b) => b.unlocked).length;

    const headerHtml = `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${isId ? 'Laporan & Wawasan Progres' : 'Report & Progress Insights'}</div>
            <h1 style="margin:0">${isId ? 'Laporan' : 'Report'}</h1>
          </div>
          <div class="row">
            <button id="tab-dashboard" class="btn btn-sm btn-pill ${subTab === 'dashboard' ? 'btn-active' : ''}">${isId ? 'Ringkasan' : 'Dashboard'}</button>
            <button id="tab-report" class="btn btn-sm btn-pill ${subTab === 'report' ? 'btn-active' : ''}">${isId ? 'Laporan Mingguan' : 'Sunday Report'}</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>${isId ? 'Akun' : 'Account'}: <strong>${sync.available ? (sync.signedIn && sync.user ? `${escapeHtml(sync.user.displayName)} (@${escapeHtml(sync.user.username)})` : (isId ? 'Belum masuk — Masuk di Pengaturan' : 'Not signed in — Sign in in Settings')) : (isId ? 'Penyimpanan Lokal Perangkat' : 'Local Device Storage')}</strong></span>
          ${sync.available && sync.signedIn ? `<button id="btn-sync-now" class="btn btn-sm btn-pill">${isId ? 'Sinkron' : 'Sync Now'}</button>` : `<button id="btn-open-sync-settings" class="btn btn-sm btn-pill">${isId ? 'Akun' : 'Account'}</button>`}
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
                <div class="kicker">${isId ? 'Ringkasan Mingguan Siap Bagikan' : 'Shareable Sunday Summary'}</div>
                <h2>${isId ? 'Minggu' : 'Week'} ${report.weekStartISO} — ${report.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${isId ? 'Bagikan' : 'Share Report'}</button>
                <button id="btn-copy-report" class="btn btn-sm">${isId ? 'Salin Teks' : 'Copy Text'}</button>
              </div>
            </div>
            <pre class="pre-report">${escapeHtml(report.text)}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `;

      bindCommon();
      const statusEl = container.querySelector('#report-status');
      container.querySelector('#btn-copy-report')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(report.text);
          if (statusEl) statusEl.textContent = isId ? 'Laporan disalin ke clipboard.' : 'Report copied to clipboard.';
        } catch {
          if (statusEl) statusEl.textContent = isId ? 'Salin teks di atas secara manual.' : 'Select and copy the text above manually.';
        }
      });
      container.querySelector('#btn-share-report')?.addEventListener('click', async () => {
        if (navigator.share) {
          try {
            await navigator.share({
              title: `Saitama Coach Report (${report.weekStartISO})`,
              text: report.text,
            });
            if (statusEl) statusEl.textContent = isId ? 'Laporan dibagikan.' : 'Report shared.';
            return;
          } catch {
            // Fallback
          }
        }
        try {
          await navigator.clipboard.writeText(report.text);
          if (statusEl) statusEl.textContent = isId ? 'Teks laporan disalin.' : 'Copied report text to clipboard.';
        } catch {
          if (statusEl) statusEl.textContent = isId ? 'Salin teks di atas untuk dibagikan.' : 'Select and copy the text above to share.';
        }
      });
      return;
    }

    container.innerHTML = `
      <div class="stack">
        ${headerHtml}

        ${renderTogetherSection(leaderboard, sync.signedIn, sync.available, loadingBoard, isId, coupleGoal, nudgeFeedback)}

        <div class="panel report-top-3">
          <div class="report-top-cell">
            <div class="kpi-value tabular">${totalWorkouts}</div>
            <div class="small muted">${isId ? 'Latihan' : 'Workouts'}</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${totalKcal}</div>
            <div class="small muted">Kcal</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${totalMinutes}</div>
            <div class="small muted">${isId ? 'Menit' : 'Minutes'}</div>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Riwayat & Streak' : 'History & Streak'}</h2>
            <div class="row">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${freezeUsedThisWeek ? 'disabled' : ''}>
                ❄️ ${freezeUsedThisWeek ? (isId ? 'Freeze Terpakai' : 'Freeze Used') : (isId ? 'Streak Freeze (1×/mg)' : 'Streak Freeze')}
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${showAllHistory ? (isId ? 'Tutup' : 'Hide') : (isId ? 'Semua' : 'All')}</button>
            </div>
          </div>
          <div class="goal-strip">${historyStrip}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${isId ? 'Streak Hari' : 'Day Streak'}: <strong class="tabular">${ins.currentStreakDays}</strong></span>
            <span>${isId ? 'Konsistensi' : 'Adherence'}: <strong class="tabular">${ins.adherencePct}%</strong></span>
            <span>${isId ? 'Form AI Benar' : 'AI Form Clean'}: <strong class="tabular">${ins.formAccuracyPct !== null ? `${ins.formAccuracyPct}%` : '--'}</strong></span>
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
                                <div><strong>${escapeHtml(h.title)}</strong><div class="muted tabular">${escapeHtml(h.dateISO)} &nbsp;|&nbsp; ${Math.round(h.durationSec / 60)} ${isId ? 'mnt' : 'min'} &nbsp;|&nbsp; ${h.kcal} kcal</div></div>
                                <span class="tabular muted">${h.cameraValidReps} ${isId ? 'benar' : 'clean'} / ${h.cameraRejectedReps} ${isId ? 'salah' : 'fault'}</span>
                              </div>`,
                          )
                          .join('')
                      : `<p class="small muted" style="margin:0">${isId ? 'Belum ada latihan selesai tercatat.' : 'No completed workouts logged yet.'}</p>`
                  }
                </div>`
              : ''
          }
        </div>

        <!-- 48-72h Muscle Recovery Heatmap -->
        ${renderRecoveryHeatmapHtml(ctx)}

        <!-- Achievement Badges -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Lencana Pencapaian Sehat' : 'Healthy Achievement Badges'}</div>
              <h2 style="margin:0">${unlockedCount}/${badges.length} ${isId ? 'Terbuka' : 'Unlocked'}</h2>
            </div>
          </div>
          <div class="badge-grid">
            ${badges
              .map(
                (b) => `
                  <div class="badge-tile ${b.unlocked ? 'is-unlocked' : 'is-locked'}">
                    <div class="badge-icon">${b.icon}</div>
                    <div class="badge-title">${escapeHtml(isId ? b.titleId : b.titleEn)}</div>
                    <div class="badge-desc">${escapeHtml(isId ? b.descId : b.descEn)}</div>
                  </div>
                `,
              )
              .join('')}
          </div>
        </div>

        <!-- Personal Records & Est 1RM + Spinlock Plate Calculator -->
        ${renderPrAnd1RmHtml(ctx)}
        <div id="spinlock-calc-host"></div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Berat Badan' : 'Weight'}</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">${isId ? 'Catat' : 'Log'}</button>
          </div>
          ${
            showWeightForm
              ? `<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${latestWeight}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">${isId ? 'Simpan kg' : 'Save kg'}</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">${isId ? 'Batal' : 'Cancel'}</button>
                </div>`
              : ''
          }
          <div class="row-between">
            <div>
              <div class="small muted">${isId ? 'Saat Ini' : 'Current'}</div>
              <div class="kpi-value tabular">${latestWeight.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>${isId ? 'Tertinggi' : 'Heaviest'}: <strong>${heaviestKg.toFixed(1)} kg</strong></div>
              <div>${isId ? 'Terendah' : 'Lightest'}: <strong>${lightestKg.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${renderWeightSvg(ctx.weightLogs, latestWeight)}
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">${isId ? 'Ubah' : 'Edit'}</button>
          </div>
          ${
            showBmiForm
              ? `<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">${isId ? 'Tinggi (cm)' : 'Height (cm)'}</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${ctx.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">${isId ? 'Berat (kg)' : 'Weight (kg)'}</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${latestWeight}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">${isId ? 'Simpan' : 'Save'}</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">${isId ? 'Batal' : 'Cancel'}</button>
                  </div>
                </div>`
              : ''
          }
          <div class="row-between">
            <div class="kpi-value tabular">${bmiInfo.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${escapeHtml(bmiInfo.label)}</div>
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
            <span>${isId ? 'Tinggi Badan' : 'Height'}</span>
            <strong class="tabular">${ctx.profile.heightCm} cm</strong>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Target Saitama Des 2027' : 'December 2027 Saitama Goal'} (${ins.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${renderGoalBar(isId ? 'Push-up (terbaik / baseline)' : 'Push-ups (best session / baseline)', ins.bestPushupsSession, 100, isId ? 'rep' : 'reps')}
            ${renderGoalBar(isId ? 'Squat (terbaik / baseline)' : 'Squats (best session / baseline)', ins.bestSquatsSession, 100, isId ? 'rep' : 'reps')}
            ${renderGoalBar(isId ? 'Sit-up (terbaik / baseline)' : 'Sit-ups (best session / baseline)', ins.bestSitupsSession, 100, isId ? 'rep' : 'reps')}
            ${renderGoalBar(isId ? 'Lari 10 km (jarak terjauh)' : '10 km Run (longest logged)', ins.longestRunKm, 10, 'km')}
          </div>
          <hr class="divider" />
          <h3>${isId ? 'Saran Pelatih AI' : 'Actionable Insights'}</h3>
          <ul class="clean-list">
            ${ins.coachingInsights.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>

        <div class="grid-2">
          <div class="panel stack-sm">
            <h3>${isId ? 'Sesi Selesai Mingguan (8 Minggu)' : 'Weekly Completed Sessions (8 Weeks)'}</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'adherence')}
          </div>
          <div class="panel stack-sm">
            <h3>${isId ? 'Jarak Lari Mingguan (km)' : 'Weekly Run Distance (km)'}</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'running')}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Progres Beban Dumbbell' : 'Dumbbell Strength Progression'}</h2>
            <span class="small muted">${isId ? 'Maks' : 'Cap'} ${ctx.profile.maxDumbbellKg} kg | +${ctx.profile.dumbbellIncrementKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>${isId ? 'Gerakan' : 'Lift'}</th><th>${isId ? 'Beban' : 'Weight'}</th><th>${isId ? 'Target' : 'Next'}</th><th>${isId ? 'Maks' : 'Cap'}</th></tr>
              </thead>
              <tbody>
                ${ins.strengthRows
                  .map(
                    (row) => `
                    <tr>
                      <td>${escapeHtml(row.name)}</td>
                      <td class="tabular nowrap"><strong>${row.currentKg} kg</strong></td>
                      <td class="tabular nowrap muted">${row.atCap ? 'Tempo/Pause' : `${row.nextKg} kg`}</td>
                      <td class="tabular nowrap">${row.pctOfCap}%</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const calcHost = container.querySelector<HTMLElement>('#spinlock-calc-host');
    if (calcHost) {
      mountSpinlockCalculator(calcHost, ctx.profile.workingWeightsKg.floor_press || 10);
    }

    bindCommon();

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-nudge-to]')) {
      btn.addEventListener('click', async () => {
        const to = btn.dataset['nudgeTo'] ?? '';
        const msg = btn.dataset['nudgeMsg'] ?? '';
        const emoji = btn.dataset['nudgeEmoji'] ?? '💪';
        if (!to || !msg) return;
        const r = await ctx.syncClient.sendPartnerNudge(to, msg, emoji);
        nudgeFeedback = r.ok
          ? isId ? 'Semangat terkirim ke pasangan!' : 'Nudge sent to partner!'
          : r.error ?? (isId ? 'Gagal mengirim.' : 'Failed to send.');
        await loadLeaderboard();
        paint();
      });
    }

    container.querySelector('#btn-streak-freeze')?.addEventListener('click', async () => {
      if (freezeUsedThisWeek) return;
      const nextProfile = { ...ctx.profile, streakFreezesUsedWeekISO: mondayISO };
      await ctx.store.saveProfile(nextProfile);
      await ctx.store.saveDayLog({
        dateISO: ctx.todayISO,
        planWeek: ctx.prescribedToday.planWeek,
        dayType: ctx.prescribedToday.dayType,
        status: 'completed_minimum',
        reducedModeUsed: true,
        minimumModeUsed: true,
        setLogs: ctx.dayLogs[ctx.todayISO]?.setLogs ?? [],
        progressionMessages: [],
        notes: 'Streak Freeze (Recovery Day)',
        updatedAtISO: new Date().toISOString(),
      });
      await ctx.refreshState(true);
      paint();
    });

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
