import { computeProgressInsights, type WeeklyBarPoint } from '../../domain/analytics';
import {
  computeAchievementBadges,
  computeMuscleRecoveryMap,
} from '../../domain/gymScience';
import { computeNutritionTargets, summarizeDailyIntake } from '../../domain/nutrition';
import { generateSundayReport } from '../../domain/report';
import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import type { WeightEntry } from '../../domain/types';
import { calculateBmi, WORKOUT_PROGRAMS } from '../../domain/workouts';
import { getLang } from '../../i18n/translations';
import { buildBiometricsWearableViewModel } from '../../services/wearable';
import type { LeaderboardResponse } from '../../storage/syncClient';
import {
  mountSpinlockCalculator,
  renderPrAnd1RmHtml,
  renderRecoveryHeatmapHtml,
} from '../components/GymToolsPanel';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon, type IconName } from '../utils/icons';
import {
  computeHeartRateZone,
  formatMeasurementAge,
  renderRealLiveHrGraphSvg,
} from '../components/LiveHeartRateUiHelpers';

function formatHoursHM(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours) || hours <= 0) return '—';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
}

function renderRealSleepStagesHtml(
  stages: {
    deepMinutes: number;
    lightMinutes: number;
    remMinutes: number;
    awakeMinutes: number;
    actualSleepMinutes: number;
  } | null,
  isId: boolean,
): string {
  if (!stages || stages.actualSleepMinutes <= 0) {
    return `<div class="small muted">${
      isId
        ? 'Tahapan tidur (Deep/Light/REM) belum tersedia dari Health Connect.'
        : 'Sleep stages (Deep/Light/REM) not yet available from Health Connect.'
    }</div>`;
  }
  const total = Math.max(1, stages.deepMinutes + stages.lightMinutes + stages.remMinutes + stages.awakeMinutes);
  const pct = (m: number) => Math.max(0, Math.round((m / total) * 100));
  return `
    <div class="stack-sm">
      <div style="display:flex;height:10px;border-radius:999px;overflow:hidden;gap:2px;background:var(--surface-alt)">
        <div style="width:${pct(stages.deepMinutes)}%;background:#6366f1" title="Deep"></div>
        <div style="width:${pct(stages.remMinutes)}%;background:#00e5ff" title="REM"></div>
        <div style="width:${pct(stages.lightMinutes)}%;background:#38bdf8" title="Light"></div>
        <div style="width:${pct(stages.awakeMinutes)}%;background:#f59e0b" title="Awake"></div>
      </div>
      <div class="small muted tabular" style="display:flex;flex-wrap:wrap;gap:8px">
        <span>Deep ${Math.round(stages.deepMinutes)}m</span>
        <span>REM ${Math.round(stages.remMinutes)}m</span>
        <span>Light ${Math.round(stages.lightMinutes)}m</span>
        <span>${isId ? 'Terjaga' : 'Awake'} ${Math.round(stages.awakeMinutes)}m</span>
      </div>
    </div>
  `;
}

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
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="5" class="chart-bar" />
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
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${isId ? 'Latihan Bersama — Progres Tim' : 'Together — Overall Progress'}</div>
            <h2 style="margin:2px 0 0">${isId ? 'Saling Semangati' : 'Push Each Other'}</h2>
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
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="kicker" style="margin:0">${isId ? 'Latihan Bersama' : 'Together — Overall Progress'}</div>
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
        </div>
      `;
    })
    .join('');

  return `
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${isId ? 'Latihan Bersama — Tantangan Pasangan' : 'Together — Couple Challenge'}</div>
          <h2 style="margin:2px 0 0">${isId ? 'Progres Tim' : 'Team Progress'} (${board.team.memberCount})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${isId ? 'Muat Ulang' : 'Refresh'}</button>
      </div>

      <div class="panel-alt stack-sm">
        <div class="row-between small">
          <strong class="row" style="gap:6px">${icon('users', 14)} ${isId ? 'Target Mingguan Berdua' : 'Shared Weekly Goal'}</strong>
          <span class="tabular"><strong>${board.team.combinedWorkoutsThisWeek} / ${coupleGoal}</strong> ${isId ? 'sesi' : 'sessions'} (${couplePct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${couplePct}%;background:linear-gradient(90deg,#39FF14,#00E5FF)"></div></div>
      </div>

      <div class="stack-sm">${membersHtml}</div>

      ${
        partner
          ? `<div class="panel-alt stack-sm">
              <div class="small row" style="font-weight:700;gap:6px">${icon('send', 13)} ${isId ? `Kirim Semangat ke ${escapeHtml(partner.displayName)}` : `Send Nudge to ${escapeHtml(partner.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-tag="FIRE" data-nudge-msg="${isId ? 'Ayo latihan hari ini, semangat!' : "Let's crush today's workout!"}">${icon('flame', 13)} ${isId ? 'Ayo Latihan' : "Let's Go"}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-tag="PRO" data-nudge-msg="${isId ? 'Keren banget progresmu minggu ini!' : 'Proud of your progress this week!'}">${icon('trophy', 13)} ${isId ? 'Keren Banget' : 'Great Job'}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-tag="H2O" data-nudge-msg="${isId ? 'Jangan lupa minum air & cukup protein ya!' : 'Remember hydration & protein today!'}">${icon('droplet', 13)} ${isId ? 'Minum & Protein' : 'Hydrate'}</button>
              </div>
              ${nudgeFeedback ? `<div class="small accent-text">${escapeHtml(nudgeFeedback)}</div>` : ''}
            </div>`
          : ''
      }

      ${
        recentNudges.length > 0
          ? `<div class="stack-sm">
              ${recentNudges
                .map(
                  (n) =>
                    `<div class="nudge-pill small"><span>${icon('send', 12)} <strong>${escapeHtml(n.fromDisplayName)}:</strong> ${escapeHtml(n.message)}</span></div>`,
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
  let subTab: 'dashboard' | 'companion' | 'report' = initialSubTab;
  let bioTab: 'readiness' | 'sleep' | 'hrv' = 'readiness';

  try {
    const saved = sessionStorage.getItem('saitama_report_tab');
    if (saved === 'companion') {
      subTab = 'companion';
      sessionStorage.removeItem('saitama_report_tab');
    }
  } catch {
    // Ignore
  }

  let showWeightForm = false;
  let showBmiForm = false;
  let showAllHistory = false;
  let leaderboard: LeaderboardResponse | null = null;
  let loadingBoard = false;
  let nudgeFeedback = '';

  // Screen 6: Live Workout / Smartwatch Companion (wired to real WearableManager BLE state — zero mock BPM)
  let hrStatusMsg = '';
  let showCompanionDisconnectConfirm = false;
  let companionSec = 0;
  let companionRunning = false;
  let companionTimer: number | null = null;
  let liveHrUnsub: (() => void) | null = null;
  let liveAgeTimer: number | null = null;

  const stopCompanionTimer = () => {
    if (companionTimer !== null) {
      window.clearInterval(companionTimer);
      companionTimer = null;
    }
  };

  const stopLiveHrTracking = () => {
    if (liveHrUnsub) {
      liveHrUnsub();
      liveHrUnsub = null;
    }
    if (liveAgeTimer !== null) {
      window.clearInterval(liveAgeTimer);
      liveAgeTimer = null;
    }
  };

  const onHashLeave = () => {
    if (!window.location.hash.startsWith('#/report') && !window.location.hash.startsWith('#/insights')) {
      stopCompanionTimer();
      stopLiveHrTracking();
      window.removeEventListener('hashchange', onHashLeave);
    }
  };
  window.addEventListener('hashchange', onHashLeave);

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

    // Real Biometrics & Recovery data (Health Connect + user wellness logs; null when missing)
    const todayWellness = ctx.wellnessLogs[ctx.todayISO] ?? null;
    const muscleMap = computeMuscleRecoveryMap(ctx.workoutHistory);
    const avgMuscleRec =
      ctx.workoutHistory.length > 0
        ? Math.round(
            muscleMap.reduce((sum, m) => sum + m.recoveryPct, 0) / Math.max(1, muscleMap.length),
          )
        : null;
    const nutTargets = computeNutritionTargets(ctx.profile, latestWeight, totalWorkouts > 0);
    const intake = summarizeDailyIntake(todayWellness);
    const userId = ctx.syncClient.getStatus().user?.id ?? 'local_user';
    const recentSevenISOs = Array.from({ length: 7 }, (_, i) =>
      addDaysISO(getMondayOfWeekISO(ctx.todayISO), i),
    );
    const bioModel = buildBiometricsWearableViewModel(
      ctx.wearable,
      userId,
      todayWellness,
      ctx.wellnessLogs,
      ctx.profile,
      recentSevenISOs,
    );
    const readiness = bioModel.internalReadiness;
    const readinessR = 32;
    const readinessCirc = 2 * Math.PI * readinessR;
    const readinessOff = readiness ? readinessCirc * (1 - readiness.score / 100) : readinessCirc;

    // Top 3-mode switcher (Biometrics Screen 5 | Live Workout Screen 6 | Sunday Report)
    const topNavHtml = `
      <div class="fm-mode-switch-3" role="tablist">
        <button id="tab-dashboard" class="fm-mode-btn ${subTab === 'dashboard' ? 'is-active' : ''}" type="button">
          <span>Biometrics</span>
        </button>
        <button id="tab-companion" class="fm-mode-btn ${subTab === 'companion' ? 'is-active' : ''}" type="button">
          <span>Live Watch</span>
        </button>
        <button id="tab-report" class="fm-mode-btn ${subTab === 'report' ? 'is-active' : ''}" type="button">
          <span>${isId ? 'Laporan' : 'Report'}</span>
        </button>
      </div>
    `;

    // =========================================================================
    // SCREEN 6: LIVE WORKOUT / SMARTWATCH COMPANION (Real BLE Telemetry Only)
    // =========================================================================
    if (subTab === 'companion') {
      const liveSnap = ctx.wearable.liveHeartRate.getSnapshot();
      const isLive = liveSnap.connectionStatus === 'live' && liveSnap.currentBpm !== null;
      const isLost =
        liveSnap.connectionStatus === 'connection_lost' ||
        liveSnap.connectionStatus === 'reconnecting';
      const isWaiting =
        liveSnap.connectionStatus === 'connected' ||
        liveSnap.connectionStatus === 'waiting_for_data' ||
        liveSnap.connectionStatus === 'connecting';
      const isActiveLink = isLive || isWaiting || isLost;

      const hrZone = computeHeartRateZone(liveSnap.currentBpm, ctx.profile.ageYears, isId);
      const bpmDisplay = liveSnap.currentBpm !== null ? String(liveSnap.currentBpm) : '--';
      const avgDisplay = liveSnap.averageBpm !== null ? `${liveSnap.averageBpm}` : '--';
      const maxDisplay = liveSnap.maxBpm !== null ? `${liveSnap.maxBpm}` : '--';
      const ageText = formatMeasurementAge(liveSnap.lastReceivedAtMs, Date.now(), isId);
      const deviceLabel =
        liveSnap.deviceName || (isId ? 'Belum ada perangkat' : 'No device connected');

      const pillLabel = isLive
        ? 'LIVE'
        : isLost
          ? isId
            ? 'Sinyal terputus'
            : 'Signal lost'
          : isWaiting
            ? isId
              ? 'Menunggu data'
              : 'Waiting'
            : isId
              ? 'Belum terhubung'
              : 'Not connected';

      const statusBannerText = isLive
        ? `${deviceLabel} • ${isId ? 'Data aktif' : 'Live stream active'}`
        : isLost
          ? isId
            ? 'Sinyal perangkat terputus.'
            : 'Device signal lost.'
          : isWaiting
            ? isId
              ? 'Menunggu data detak jantung.'
              : 'Waiting for heart rate data.'
            : isId
              ? 'Menunggu data detak jantung. Hubungkan smartwatch BLE melalui Perangkat Terhubung.'
              : 'Waiting for heart rate data. Connect a BLE smartwatch in Connected Devices.';

      const mm = String(Math.floor(companionSec / 60)).padStart(2, '0');
      const ss = String(companionSec % 60).padStart(2, '0');
      const activeChallenge = WORKOUT_PROGRAMS.find((p) => p.isChallenge) ?? WORKOUT_PROGRAMS[0]!;
      const ringDash = isLive && liveSnap.currentBpm !== null
        ? `${Math.min(340, Math.max(40, Math.round((liveSnap.currentBpm / 200) * 340)))} 340`
        : '0 340';

      container.innerHTML = `
        <div class="stack">
          ${topNavHtml}

          <!-- Screen 6 Header -->
          <div class="fm-s1-topbar">
            <div style="min-width:0">
              <h1 class="fm-s1-title" style="margin:0">${isId ? 'Detak Jantung Langsung' : 'Live Heart Rate'}</h1>
              <div class="small muted" style="overflow-wrap:anywhere">${escapeHtml(deviceLabel)}</div>
            </div>
            <span class="fm-conn-pill ${isLive ? 'cd-is-live' : ''}">
              ${isLive ? '<span class="fm-live-dot"></span>' : ''}
              <span>${escapeHtml(pillLabel)}</span>
            </span>
          </div>

          <!-- 1. Primary Real HR Dial + Zone / Avg / Max Stats -->
          <div class="fm-glass-card fm-s6-hero">
            <div class="fm-s6-ring-wrap">
              <svg viewBox="0 0 140 140" class="fm-s6-ring-svg" aria-label="${bpmDisplay} BPM">
                <defs>
                  <linearGradient id="fmS6Ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#FF6B35" />
                    <stop offset="35%" stop-color="#F59E0B" />
                    <stop offset="68%" stop-color="#39FF14" />
                    <stop offset="100%" stop-color="#00E5FF" />
                  </linearGradient>
                </defs>
                <circle cx="70" cy="70" r="54" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="11" />
                <circle cx="70" cy="70" r="54" fill="none" stroke="url(#fmS6Ring)" stroke-width="11"
                  stroke-linecap="round" transform="rotate(-120 70 70)" stroke-dasharray="${ringDash}" />
              </svg>
              <div class="fm-s6-ring-center">
                <span class="fm-heart-red">${icon('heart', 17)}</span>
                <div class="fm-s6-bpm tabular">${escapeHtml(bpmDisplay)}</div>
                <div class="fm-s6-bpm-unit">BPM</div>
              </div>
            </div>

            <div class="fm-s6-right-stats">
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${icon('heart', 17)}</span>
                <div style="min-width:0">
                  <div class="fm-s6-stat-title">${escapeHtml(hrZone ? hrZone.label : '—')}</div>
                  <div class="small muted tabular">${escapeHtml(hrZone ? hrZone.range : (isId ? 'Zona belum tersedia' : 'Zone unavailable'))}</div>
                </div>
              </div>
              <hr class="divider" style="margin:2px 0" />
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${icon('flame', 17)}</span>
                <div>
                  <div class="fm-s6-stat-title tabular">${totalKcal}</div>
                  <div class="small muted">${isId ? 'kcal tercatat' : 'logged kcal'}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="small muted" style="padding:0 4px">${escapeHtml(statusBannerText)}</div>

          <!-- 2. Real Live Line Graph (Zero fake curves) -->
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <div class="row-between">
              <span class="small muted" style="font-weight:700">${isId ? 'Grafik Detak Jantung Langsung' : 'Live Heart Rate Graph'}</span>
              <span id="fm-s6-age" class="small muted tabular">${escapeHtml(ageText)}</span>
            </div>
            ${renderRealLiveHrGraphSvg(liveSnap.chartData, isId)}
            <div class="cd-status-grid">
              <div class="cd-stat-box">
                <div class="small muted">${isId ? 'Rata-rata' : 'Average'}</div>
                <div class="tabular" style="font-weight:800;font-size:18px">${avgDisplay} <span class="small muted">BPM</span></div>
              </div>
              <div class="cd-stat-box">
                <div class="small muted">${isId ? 'Maksimum' : 'Maximum'}</div>
                <div class="tabular" style="font-weight:800;font-size:18px">${maxDisplay} <span class="small muted">BPM</span></div>
              </div>
            </div>
          </div>

          <!-- 3. Session Timer Card -->
          <div class="fm-glass-card fm-s6-mini">
            <div class="row-between" style="gap:10px;flex-wrap:wrap">
              <div>
                <div class="small muted" style="font-weight:600">${isId ? 'Durasi Sesi' : 'Session Timer'}</div>
                <div class="fm-s6-mini-row" style="margin-top:4px">
                  <span style="color:#818cf8">${icon('clock', 18)}</span>
                  <div class="fm-s6-mini-val tabular" id="fm-s6-timer-1">${mm}:${ss}</div>
                </div>
              </div>
              <button id="btn-toggle-s6-timer" class="btn btn-sm btn-pill cd-touch-btn" type="button">
                ${companionRunning ? icon('pause', 12) : icon('play', 12)}
                <span>${companionRunning ? (isId ? 'Jeda' : 'Pause') : (isId ? 'Mulai Timer' : 'Start Timer')}</span>
              </button>
            </div>
          </div>

          <!-- 4. Real BLE Controls (Reconnect / Disconnect with Confirm / Manage Connected Devices) -->
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <div class="cd-action-wrap">
              <button id="btn-s6-manage-devices" class="btn btn-primary btn-sm btn-pill cd-touch-btn" type="button">
                ${icon('heartPulse', 14)}
                <span>${isId ? 'Kelola Perangkat Terhubung' : 'Manage Connected Devices'}</span>
              </button>
              ${
                isLost
                  ? `<button id="btn-s6-reconnect" class="btn btn-sm btn-pill cd-touch-btn" type="button">${isId ? 'Hubungkan Ulang' : 'Reconnect'}</button>`
                  : ''
              }
              ${
                isActiveLink
                  ? `<button id="btn-s6-disconnect" class="btn btn-sm btn-pill cd-touch-btn" type="button">${isId ? 'Putuskan' : 'Disconnect'}</button>`
                  : ''
              }
            </div>
            ${hrStatusMsg ? `<div class="small muted">${escapeHtml(hrStatusMsg)}</div>` : ''}
          </div>

          <!-- 5. Primary Workout CTA -->
          <button id="btn-s6-view-workout" class="fm-s6-cta" type="button">
            <span>${isId ? 'Lihat Latihan Penuh' : 'View Full Workout'}</span>
            ${icon('arrowRight', 18)}
          </button>

          ${
            showCompanionDisconnectConfirm
              ? `
                <div class="cd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="s6-disc-title">
                  <div class="panel cd-modal-card stack-sm">
                    <h3 id="s6-disc-title" style="margin:0">${isId ? 'Putuskan sensor detak jantung?' : 'Disconnect heart rate sensor?'}</h3>
                    <p class="small muted" style="margin:0">${
                      isId
                        ? 'Pemantauan detak jantung langsung akan dihentikan dan aplikasi tidak akan menyambungkan ulang secara otomatis.'
                        : 'Live heart rate monitoring will stop and the app will not auto-reconnect.'
                    }</p>
                    <div class="cd-action-wrap">
                      <button id="btn-s6-disc-cancel" class="btn btn-sm cd-touch-btn" type="button">${isId ? 'Batal' : 'Cancel'}</button>
                      <button id="btn-s6-disc-confirm" class="btn btn-primary btn-sm cd-touch-btn" type="button">${isId ? 'Ya, Putuskan' : 'Yes, Disconnect'}</button>
                    </div>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      `;

      // Subscribe cleanly to real live heart rate updates (deduplicated)
      if (!liveHrUnsub) {
        liveHrUnsub = ctx.wearable.liveHeartRate.subscribe(() => {
          if (subTab === 'companion' && container.isConnected) {
            paint();
          } else {
            stopLiveHrTracking();
          }
        });
      }
      if (liveAgeTimer === null) {
        liveAgeTimer = window.setInterval(() => {
          if (subTab !== 'companion' || !container.isConnected) {
            stopLiveHrTracking();
            return;
          }
          const ageEl = container.querySelector('#fm-s6-age');
          if (ageEl) {
            const snapNow = ctx.wearable.liveHeartRate.getSnapshot();
            ageEl.textContent = formatMeasurementAge(snapNow.lastReceivedAtMs, Date.now(), isId);
          }
        }, 1000);
      }

      bindCommon();
      container.querySelector('#btn-s6-view-workout')?.addEventListener('click', () => {
        ctx.openProgram(activeChallenge.id);
      });
      container.querySelector('#btn-toggle-s6-timer')?.addEventListener('click', () => {
        companionRunning = !companionRunning;
        if (companionRunning) {
          stopCompanionTimer();
          companionTimer = window.setInterval(() => {
            companionSec += 1;
            const mStr = String(Math.floor(companionSec / 60)).padStart(2, '0');
            const sStr = String(companionSec % 60).padStart(2, '0');
            const t1 = container.querySelector('#fm-s6-timer-1');
            if (t1) t1.textContent = `${mStr}:${sStr}`;
          }, 1000);
        } else {
          stopCompanionTimer();
        }
        paint();
      });
      bindHrEvents(isId);
      return;
    }

    // =========================================================================
    // SUNDAY REPORT SUB-TAB
    // =========================================================================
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
          ${topNavHtml}
          <div class="fm-glass-card stack-sm" style="padding:16px">
            <div class="row-between">
              <div>
                <div class="kicker" style="margin:0">${isId ? 'Ringkasan Mingguan Siap Bagikan' : 'Shareable Sunday Summary'}</div>
                <h2 style="margin:2px 0 0">${isId ? 'Minggu' : 'Week'} ${report.weekStartISO} — ${report.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${icon('share', 14)} ${isId ? 'Bagikan' : 'Share'}</button>
                <button id="btn-copy-report" class="btn btn-sm">${isId ? 'Salin' : 'Copy'}</button>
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
          if (statusEl) statusEl.textContent = isId ? 'Salin teks di atas secara manual.' : 'Select and copy manually.';
        }
      });
      container.querySelector('#btn-share-report')?.addEventListener('click', async () => {
        if (navigator.share) {
          try {
            await navigator.share({ title: `Saitama Coach Report (${report.weekStartISO})`, text: report.text });
            if (statusEl) statusEl.textContent = isId ? 'Laporan dibagikan.' : 'Report shared.';
            return;
          } catch {
            // Fallback
          }
        }
        try {
          await navigator.clipboard.writeText(report.text);
          if (statusEl) statusEl.textContent = isId ? 'Teks laporan disalin.' : 'Copied to clipboard.';
        } catch {
          if (statusEl) statusEl.textContent = isId ? 'Salin teks di atas secara manual.' : 'Copy manually.';
        }
      });
      return;
    }

    // =========================================================================
    // SCREEN 5: BIOMETRICS & RECOVERY MATRIX (Exact Image 3 Left Phone)
    // =========================================================================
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

    const weekPillDays = isId
      ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const bioConnLabel = isId ? bioModel.connectionLabelId : bioModel.connectionLabelEn;

    container.innerHTML = `
      <div class="stack">
        ${topNavHtml}

        <!-- Screen 5 Header: Biometrics & Recovery + Honest Wearable Status -->
        <div class="fm-s1-topbar">
          <h1 class="fm-s1-title" style="margin:0">Biometrics &amp; Recovery</h1>
          <button id="btn-bio-devices" type="button" class="fm-conn-pill ${bioModel.isDeviceConnected ? 'cd-is-live' : ''}" style="cursor:pointer">
            ${bioModel.isDeviceConnected ? '<span class="fm-live-dot"></span>' : ''}
            <span>${escapeHtml(bioConnLabel)}</span>
          </button>
        </div>

        <!-- Segmented Tabs: Readiness | Sleep | HRV -->
        <div class="fm-bio-seg-bar">
          <button class="fm-bio-seg ${bioTab === 'readiness' ? 'is-active' : ''}" type="button" data-bio-tab="readiness">Readiness</button>
          <button class="fm-bio-seg ${bioTab === 'sleep' ? 'is-active' : ''}" type="button" data-bio-tab="sleep">Sleep</button>
          <button class="fm-bio-seg ${bioTab === 'hrv' ? 'is-active' : ''}" type="button" data-bio-tab="hrv">HRV &amp; SpO2</button>
        </div>

        <!-- 1. Real Wearable Biometrics Grid (HR History, Resting HR, HRV, SpO2) -->
        <div class="fm-glass-card stack-sm" style="padding:14px">
          <div class="row-between" style="gap:8px;flex-wrap:wrap">
            <strong class="small">${isId ? 'Metrik Biometrik Nyata (Health Connect)' : 'Real Wearable Biometrics (Health Connect)'}</strong>
            <span class="small muted tabular">${bioModel.lastSyncAtISO ? `${isId ? 'Sinkron' : 'Synced'} ${escapeHtml(bioModel.lastSyncAtISO.slice(11, 16))}` : isId ? 'Belum disinkronkan' : 'Not synced'}</span>
          </div>
          <div class="cd-status-grid">
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Riwayat Detak Jantung' : 'Heart Rate History'}</span>
              <strong class="tabular">${
                bioModel.heartRateHistory.averageBpm !== null
                  ? `${Math.round(bioModel.heartRateHistory.averageBpm)} BPM (${bioModel.heartRateHistory.minBpm ?? '--'}–${bioModel.heartRateHistory.maxBpm ?? '--'})`
                  : bioModel.heartRateHistory.latestBpm !== null
                    ? `${Math.round(bioModel.heartRateHistory.latestBpm)} BPM`
                    : '—'
              }</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Detak Jantung Istirahat' : 'Resting Heart Rate'}</span>
              <strong class="tabular">${bioModel.restingHeartRateBpm !== null ? `${Math.round(bioModel.restingHeartRateBpm)} BPM` : '—'}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">HRV (RMSSD)</span>
              <strong class="tabular">${bioModel.hrvMs !== null ? `${Math.round(bioModel.hrvMs)} ms` : '—'}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">SpO2</span>
              <strong class="tabular">${bioModel.spo2Pct !== null ? `${bioModel.spo2Pct}%` : '—'}</strong>
            </div>
          </div>
        </div>

        <!-- 2. Internal Coach Saitama Readiness Card (ONLY computed when valid recovery inputs exist) -->
        <div class="fm-glass-card fm-s5-readiness">
          <div class="fm-s5-ready-ring">
            <svg viewBox="0 0 80 80" width="76" height="76">
              <defs>
                <linearGradient id="fmReadyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#39FF14" />
                  <stop offset="100%" stop-color="#00E5FF" />
                </linearGradient>
              </defs>
              <circle cx="40" cy="40" r="${readinessR}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="7" />
              <circle cx="40" cy="40" r="${readinessR}" fill="none" stroke="url(#fmReadyGrad)" stroke-width="7"
                stroke-linecap="round" transform="rotate(-90 40 40)"
                stroke-dasharray="${readinessCirc.toFixed(1)}" stroke-dashoffset="${readinessOff.toFixed(1)}" />
            </svg>
            <div class="fm-s5-ready-center">
              <strong class="tabular">${readiness ? `${readiness.score}%` : '--'}</strong>
              <span>${readiness ? (readiness.score >= 75 ? 'High' : 'Steady') : isId ? 'Kosong' : 'No data'}</span>
            </div>
          </div>

          <div class="fm-s5-ready-copy">
            <div class="small muted" style="font-weight:700">${isId ? 'Kesiapan Internal Coach Saitama' : 'Coach Saitama Wellness Readiness'}</div>
            ${
              readiness
                ? `
                  <div style="color:var(--accent);font-weight:800;font-size:15px">${escapeHtml(isId ? readiness.labelId : readiness.labelEn)}</div>
                  <div class="small muted">${escapeHtml(isId ? readiness.adviceId : readiness.adviceEn)}</div>
                `
                : `
                  <div style="font-weight:700;font-size:14px">${isId ? 'Belum cukup data pemulihan' : 'Not enough recovery data yet'}</div>
                  <div class="small muted">${isId ? 'Catat tidur/kondisi harian atau sinkronkan Health Connect untuk melihat kesiapan latihan.' : 'Log your daily sleep/check-in or sync Health Connect to compute readiness.'}</div>
                `
            }
          </div>
        </div>

        <!-- 3. Real Sleep Tracking & Sleep Stages Card -->
        <div class="fm-glass-card stack-sm" style="padding:14px">
          <div class="row-between" style="gap:8px;flex-wrap:wrap">
            <div>
              <div class="small muted" style="font-weight:700">${isId ? 'Durasi & Tahap Tidur' : 'Sleep Duration & Stages'}</div>
              <div class="fm-s5-sleep-val tabular">
                <span style="color:#00E5FF">${icon('moon', 18)}</span>
                <strong>${escapeHtml(formatHoursHM(bioModel.sleepDurationHours))}</strong>
              </div>
            </div>
            <span class="small muted">${
              bioModel.sleepSource === 'health_connect'
                ? 'Health Connect'
                : bioModel.sleepSource === 'manual'
                  ? isId ? 'Catatan Manual' : 'Manual Log'
                  : isId ? 'Belum ada data tidur' : 'No sleep data'
            }</span>
          </div>
          ${renderRealSleepStagesHtml(bioModel.sleepStages, isId)}
        </div>

        <!-- 4. Weekly Trend 2-Column Card (Strictly from real logs; '—' when missing) -->
        <div class="fm-s5-week-grid">
          <div class="fm-glass-card fm-s5-week-bars">
            <div class="small" style="font-weight:700;margin-bottom:10px">${isId ? 'Tren Tidur 7 Hari' : 'Weekly Sleep Trend'}</div>
            <div class="fm-s5-pills-row">
              ${weekPillDays
                .map((d, idx) => {
                  const pct = bioModel.weeklyDayBars[idx]?.pct ?? null;
                  return `
                    <div class="fm-s5-pill-col">
                      <div class="fm-s5-pill-track"><div class="fm-s5-pill-fill" style="height:${pct ?? 0}%"></div></div>
                      <span>${d}</span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
          <div class="fm-glass-card fm-s5-week-avg">
            <div class="row-between small" style="font-weight:700;margin-bottom:6px">
              <span>${isId ? '7 Hari' : '7 Days'}</span><span>›</span>
            </div>
            <div class="fm-s5-avg-line"><span>${isId ? 'Rata-rata Tidur' : 'Avg. Sleep'}</span><strong class="tabular">${escapeHtml(formatHoursHM(bioModel.weeklySleepAvgHours))}</strong></div>
            <div class="fm-s5-avg-line"><span>HRV</span><strong class="tabular">${bioModel.weeklyHrvAvgMs !== null ? `${Math.round(bioModel.weeklyHrvAvgMs)} ms` : '—'}</strong></div>
            <div class="fm-s5-avg-line"><span>${isId ? 'Pemulihan Otot' : 'Muscle Rec.'}</span><strong class="tabular">${avgMuscleRec !== null ? `${avgMuscleRec}%` : '—'}</strong></div>
          </div>
        </div>

        <!-- 5. 3D Muscle Activation & Fatigue Heatmap -->
        ${renderRecoveryHeatmapHtml(ctx)}

        <!-- 6. Couple Challenge & Partner Nudge -->
        ${renderTogetherSection(leaderboard, sync.signedIn, sync.available, loadingBoard, isId, coupleGoal, nudgeFeedback)}

        <!-- 7. History & Streak Freeze -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Riwayat & Streak' : 'History & Streak'}</h2>
            <div class="row" style="gap:6px">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${freezeUsedThisWeek ? 'disabled' : ''}>
                ${icon('snowflake', 13)} <span>${freezeUsedThisWeek ? (isId ? 'Freeze Terpakai' : 'Freeze Used') : 'Streak Freeze'}</span>
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${showAllHistory ? (isId ? 'Tutup' : 'Hide') : (isId ? 'Semua' : 'All')}</button>
            </div>
          </div>
          <div class="goal-strip">${historyStrip}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${isId ? 'Latihan' : 'Workouts'}: <strong class="tabular">${totalWorkouts}</strong></span>
            <span>Kcal: <strong class="tabular">${totalKcal}</strong></span>
            <span>${isId ? 'Menit' : 'Mins'}: <strong class="tabular">${totalMinutes}</strong></span>
            <span>AI Form: <strong class="tabular">${ins.formAccuracyPct !== null ? `${ins.formAccuracyPct}%` : '--'}</strong></span>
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
                              `<div class="panel-alt row-between small" style="gap:8px;flex-wrap:wrap">
                                <div>
                                  <strong>${escapeHtml(h.title)}</strong>
                                  <div class="muted tabular">${escapeHtml(h.dateISO)} &bull; ${Math.round(h.durationSec / 60)} ${isId ? 'mnt' : 'min'} &bull; ${h.kcal} kcal${h.heartRateAverage ? ` &bull; Avg ${h.heartRateAverage} BPM${h.heartRateMaximum ? ` (Max ${h.heartRateMaximum})` : ''}` : ''}</div>
                                </div>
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

        <!-- 8. Healthy Achievement Badges -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Lencana Pencapaian Sehat' : 'Healthy Achievement Badges'}</div>
              <h2 style="margin:2px 0 0">${unlockedCount}/${badges.length} ${isId ? 'Terbuka' : 'Unlocked'}</h2>
            </div>
          </div>
          <div class="badge-grid">
            ${badges
              .map(
                (b) => `
                  <div class="badge-tile ${b.unlocked ? 'is-unlocked' : 'is-locked'}">
                    <div class="badge-icon">${icon((b.icon as IconName) || 'trophy', 20)}</div>
                    <div class="badge-title">${escapeHtml(isId ? b.titleId : b.titleEn)}</div>
                    <div class="badge-desc">${escapeHtml(isId ? b.descId : b.descEn)}</div>
                  </div>
                `,
              )
              .join('')}
          </div>
        </div>

        <!-- 9. PRs, Spinlock Calculator, Weight, BMI, Saitama 2027 Goal & Charts -->
        ${renderPrAnd1RmHtml(ctx)}
        <div id="spinlock-calc-host"></div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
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

        <div class="fm-glass-card stack-sm" style="padding:16px">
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
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Target Saitama Des 2027' : 'December 2027 Saitama Goal'} (${ins.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${renderGoalBar(isId ? 'Push-up' : 'Push-ups', ins.bestPushupsSession, 100, 'reps')}
            ${renderGoalBar(isId ? 'Squat' : 'Squats', ins.bestSquatsSession, 100, 'reps')}
            ${renderGoalBar(isId ? 'Sit-up' : 'Sit-ups', ins.bestSitupsSession, 100, 'reps')}
            ${renderGoalBar(isId ? 'Lari 10 km' : '10 km Run', ins.longestRunKm, 10, 'km')}
          </div>
          <hr class="divider" />
          <h3>${isId ? 'Saran Pelatih AI' : 'Actionable Insights'}</h3>
          <ul class="clean-list">
            ${ins.coachingInsights.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>

        <div class="grid-2">
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${isId ? 'Sesi Mingguan' : 'Weekly Sessions'}</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'adherence')}
          </div>
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${isId ? 'Jarak Lari (km)' : 'Weekly Run (km)'}</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'running')}
          </div>
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Progres Beban Dumbbell' : 'Dumbbell Strength Progression'}</h2>
            <span class="small muted">${isId ? 'Maks' : 'Cap'} ${ctx.profile.maxDumbbellKg} kg</span>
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

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-bio-tab]')) {
      btn.addEventListener('click', () => {
        bioTab = btn.dataset['bioTab'] as typeof bioTab;
        paint();
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-nudge-to]')) {
      btn.addEventListener('click', async () => {
        const to = btn.dataset['nudgeTo'] ?? '';
        const msg = btn.dataset['nudgeMsg'] ?? '';
        const tag = btn.dataset['nudgeTag'] ?? 'GO';
        if (!to || !msg) return;
        const r = await ctx.syncClient.sendPartnerNudge(to, msg, tag);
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
        await ctx.store.saveProfile({ ...ctx.profile, heightCm: Math.round(h), weightKg: roundedW });
        await ctx.refreshState(true);
        showBmiForm = false;
        paint();
      }
    });
  };

  function bindHrEvents(isId: boolean): void {
    container.querySelector('#btn-s6-manage-devices')?.addEventListener('click', () => {
      stopCompanionTimer();
      stopLiveHrTracking();
      ctx.navigate('devices');
    });

    container.querySelector('#btn-s6-reconnect')?.addEventListener('click', async () => {
      hrStatusMsg = isId ? 'Menghubungkan ulang...' : 'Reconnecting...';
      paint();
      try {
        await ctx.wearable.bluetooth.manualReconnect();
        hrStatusMsg = '';
      } catch {
        hrStatusMsg = isId
          ? 'Gagal menyambung ulang. Buka Perangkat Terhubung untuk memindai ulang.'
          : 'Reconnect failed. Open Connected Devices to scan again.';
      }
      paint();
    });

    container.querySelector('#btn-s6-disconnect')?.addEventListener('click', () => {
      showCompanionDisconnectConfirm = true;
      paint();
    });

    container.querySelector('#btn-s6-disc-cancel')?.addEventListener('click', () => {
      showCompanionDisconnectConfirm = false;
      paint();
    });

    container.querySelector('#btn-s6-disc-confirm')?.addEventListener('click', async () => {
      showCompanionDisconnectConfirm = false;
      await ctx.wearable.bluetooth.disconnect();
      hrStatusMsg = isId ? 'Sensor detak jantung diputuskan.' : 'Heart rate sensor disconnected.';
      paint();
    });
  }

  function bindCommon(): void {
    container.querySelector('#tab-dashboard')?.addEventListener('click', () => {
      stopCompanionTimer();
      stopLiveHrTracking();
      companionRunning = false;
      subTab = 'dashboard';
      paint();
    });
    container.querySelector('#tab-companion')?.addEventListener('click', () => {
      subTab = 'companion';
      paint();
    });
    container.querySelector('#tab-report')?.addEventListener('click', () => {
      stopCompanionTimer();
      stopLiveHrTracking();
      companionRunning = false;
      subTab = 'report';
      paint();
    });
    container.querySelector('#btn-bio-devices')?.addEventListener('click', () => {
      stopCompanionTimer();
      stopLiveHrTracking();
      ctx.navigate('devices');
    });
    container.querySelector('#btn-together-signin')?.addEventListener('click', () => ctx.navigate('settings'));
    container.querySelector('#btn-refresh-together')?.addEventListener('click', () => {
      void loadLeaderboard();
    });
  }

  paint();
  void loadLeaderboard();
}
