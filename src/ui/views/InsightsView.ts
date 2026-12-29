import { computeProgressInsights, type WeeklyBarPoint } from '../../domain/analytics';
import {
  computeAchievementBadges,
  computeDailyReadiness,
  computeMuscleRecoveryMap,
} from '../../domain/gymScience';
import { computeNutritionTargets, summarizeDailyIntake } from '../../domain/nutrition';
import { generateSundayReport } from '../../domain/report';
import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import type { WeightEntry } from '../../domain/types';
import { calculateBmi, WORKOUT_PROGRAMS } from '../../domain/workouts';
import { getLang } from '../../i18n/translations';
import type { LeaderboardResponse } from '../../storage/syncClient';
import {
  mountSpinlockCalculator,
  renderPrAnd1RmHtml,
  renderRecoveryHeatmapHtml,
} from '../components/GymToolsPanel';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon, type IconName } from '../utils/icons';

function renderBiometricsRadarSvg(
  axes: Array<{ label: string; score: number }>,
): string {
  // Exact Image 3 Left: 5-axis Cyan Pentagon Spider Chart with large bold % values under every label
  const cx = 172;
  const cy = 128;
  const maxR = 68;
  const count = axes.length;

  const pointAt = (idx: number, radius: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const pts = axes
        .map((_, idx) => {
          const p = pointAt(idx, maxR * ratio);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      return `<polygon points="${pts}" class="fm-radar-grid" />`;
    })
    .join('');

  const spokes = axes
    .map((_, idx) => {
      const p = pointAt(idx, maxR);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" class="fm-radar-spoke" />`;
    })
    .join('');

  const dataPts = axes.map((a, idx) => pointAt(idx, (Math.max(18, Math.min(100, a.score)) / 100) * maxR));
  const dataPoly = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const outerDots = axes
    .map((_, idx) => {
      const p = pointAt(idx, maxR + 5);
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6" fill="#39FF14" />`;
    })
    .join('');

  const labels = axes
    .map((a, idx) => {
      const p = pointAt(idx, maxR + 24);
      const anchor =
        Math.abs(p.x - cx) < 12 ? 'middle' : p.x > cx ? 'start' : 'end';
      const yShift = idx === 0 ? -12 : idx === 2 || idx === 3 ? 6 : -3;
      return `
        <g>
          <text x="${p.x.toFixed(1)}" y="${(p.y + yShift).toFixed(1)}" text-anchor="${anchor}" class="fm-radar-lbl">
            ${escapeHtml(a.label)}
          </text>
          <text x="${p.x.toFixed(1)}" y="${(p.y + yShift + 15).toFixed(1)}" text-anchor="${anchor}" class="fm-radar-pct">
            ${a.score}%
          </text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 344 256" class="fm-radar-svg" aria-label="Biometrics 5-axis radar chart">
      <defs>
        <radialGradient id="fmRadarGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#00E5FF" stop-opacity="0.46" />
          <stop offset="100%" stop-color="#06B6D4" stop-opacity="0.18" />
        </radialGradient>
      </defs>
      ${rings}
      ${spokes}
      <polygon points="${dataPoly}" fill="url(#fmRadarGlow)" stroke="#00E5FF" stroke-width="2" stroke-linejoin="round" />
      ${outerDots}
      ${labels}
    </svg>
  `;
}

function renderSleepStagesSvg(): string {
  // Exact Image 3 Left: Sleep Phase Bar Graph (10 PM - 2 AM - 4 AM - 7 AM)
  const bars = [
    { x: 6, h: 14, c: '#38bdf8' },
    { x: 18, h: 28, c: '#6366f1' },
    { x: 30, h: 36, c: '#818cf8' },
    { x: 42, h: 22, c: '#22d3ee' },
    { x: 54, h: 42, c: '#6366f1' },
    { x: 66, h: 34, c: '#38bdf8' },
    { x: 78, h: 18, c: '#818cf8' },
    { x: 90, h: 38, c: '#6366f1' },
    { x: 102, h: 44, c: '#22d3ee' },
    { x: 114, h: 32, c: '#818cf8' },
    { x: 126, h: 26, c: '#38bdf8' },
    { x: 138, h: 16, c: '#6366f1' },
  ];
  return `
    <svg viewBox="0 0 156 68" class="fm-sleep-svg" aria-label="Sleep phase quality chart">
      ${bars
        .map(
          (b) =>
            `<rect x="${b.x}" y="${50 - b.h}" width="8" height="${b.h}" rx="3" fill="${b.c}" opacity="0.88" />`,
        )
        .join('')}
      <text x="6" y="64" class="fm-sleep-tick">10 PM</text>
      <text x="58" y="64" text-anchor="middle" class="fm-sleep-tick">2 AM</text>
      <text x="100" y="64" text-anchor="middle" class="fm-sleep-tick">4 AM</text>
      <text x="150" y="64" text-anchor="end" class="fm-sleep-tick">7 AM</text>
    </svg>
  `;
}

function renderMiniSparklineSvg(stroke = '#00E5FF', stroke2 = '#39FF14'): string {
  return `
    <svg viewBox="0 0 92 36" class="fm-mini-spark" aria-hidden="true">
      <polyline fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
        points="2,24 12,18 22,22 34,11 46,20 58,9 70,17 80,12 90,15" />
      <polyline fill="none" stroke="${stroke2}" stroke-width="1.3" stroke-linecap="round" opacity="0.72"
        points="2,28 16,23 28,25 40,17 52,24 64,14 78,21 90,19" />
    </svg>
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

  // Screen 6: Live Workout / Smartwatch Companion state
  let hrBpm = 142;
  let hrConnected = false;
  let hrDeviceName = '';
  let hrStatusMsg = '';
  let hrZoneMode: 'active' | 'rest' = 'active';
  let companionSec = 12 * 60 + 36;
  let companionRunning = false;
  let companionTimer: number | null = null;

  const stopCompanionTimer = () => {
    if (companionTimer !== null) {
      window.clearInterval(companionTimer);
      companionTimer = null;
    }
  };

  const onHashLeave = () => {
    if (!window.location.hash.startsWith('#/report') && !window.location.hash.startsWith('#/insights')) {
      stopCompanionTimer();
      window.removeEventListener('hashchange', onHashLeave);
    }
  };
  window.addEventListener('hashchange', onHashLeave);

  const getHrZoneInfo = (bpm: number, isId: boolean) => {
    const maxHr = Math.max(165, 220 - (ctx.profile.ageYears ?? 25));
    const pct = Math.round((bpm / maxHr) * 100);
    if (pct >= 85) return { zone: 'Zone 4–5', range: '85–100%', label: isId ? 'Puncak' : 'Peak', color: '#EF4444' };
    if (pct >= 68) return { zone: 'Zone 3', range: '70–80%', label: isId ? 'Moderat' : 'Moderate', color: '#F59E0B' };
    if (pct >= 55) return { zone: 'Zone 2', range: '60–70%', label: isId ? 'Bakar Lemak' : 'Fat Burn', color: '#39FF14' };
    return { zone: 'Zone 1', range: '50–60%', label: isId ? 'Pemulihan' : 'Recovery', color: '#00E5FF' };
  };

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

    // Biometrics 5-dimension scores (exact Screen 5 labels: Sleep, Recovery, Energy, HRV, Stress)
    const todayWellness = ctx.wellnessLogs[ctx.todayISO] ?? null;
    const readiness = computeDailyReadiness(todayWellness, ctx.profile);
    const muscleMap = computeMuscleRecoveryMap(ctx.workoutHistory);
    const avgMuscleRec = Math.round(
      muscleMap.reduce((sum, m) => sum + m.recoveryPct, 0) / Math.max(1, muscleMap.length),
    );
    const sleepHrs = todayWellness?.sleepHours ?? 7.8;
    const sleepScore = Math.max(40, Math.min(98, Math.round((sleepHrs / 8.5) * 96)));
    const nutTargets = computeNutritionTargets(ctx.profile, latestWeight, totalWorkouts > 0);
    const intake = summarizeDailyIntake(todayWellness);
    const energyScore = Math.max(52, Math.min(96, Math.round(readiness.score * 0.7 + 26)));
    const hrvScore = Math.max(50, Math.min(96, Math.round(readiness.score * 0.85 + 8)));
    const hrvMs = Math.round(52 + (hrvScore / 100) * 34);
    const stressScore = Math.max(40, Math.min(95, 96 - ((todayWellness?.soreness ?? 2) * 10)));

    const radarAxes = [
      { label: isId ? 'Sleep' : 'Sleep', score: sleepScore },
      { label: isId ? 'Recovery' : 'Recovery', score: avgMuscleRec },
      { label: isId ? 'Energy' : 'Energy', score: energyScore },
      { label: 'HRV', score: hrvScore },
      { label: isId ? 'Stress' : 'Stress', score: stressScore },
    ];

    const sleepH = Math.floor(sleepHrs);
    const sleepM = Math.round((sleepHrs - sleepH) * 60);
    const readinessR = 32;
    const readinessCirc = 2 * Math.PI * readinessR;
    const readinessOff = readinessCirc * (1 - readiness.score / 100);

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
    // SCREEN 6: LIVE WORKOUT / SMARTWATCH COMPANION (Exact Image 3 Right Phone)
    // =========================================================================
    if (subTab === 'companion') {
      const hrZone = getHrZoneInfo(hrBpm, isId);
      const activeBurnKcal = Math.max(312, totalKcal > 0 ? totalKcal : 312);
      const mm = String(Math.floor(companionSec / 60)).padStart(2, '0');
      const ss = String(companionSec % 60).padStart(2, '0');
      const activeChallenge = WORKOUT_PROGRAMS.find((p) => p.isChallenge) ?? WORKOUT_PROGRAMS[0]!;

      container.innerHTML = `
        <div class="stack">
          ${topNavHtml}

          <!-- Screen 6 Header -->
          <div class="fm-s1-topbar">
            <h1 class="fm-s1-title" style="margin:0">Live Workout</h1>
            <span class="fm-conn-pill"><span class="fm-live-dot"></span>${hrConnected ? escapeHtml(hrDeviceName || 'BLE HR') : 'Connected'}</span>
          </div>

          <!-- 1. Primary Multi-Color HR Zone Dial + Zone 3 & Active Burn Rate Card (Exact Image 3 Right) -->
          <div class="fm-glass-card fm-s6-hero">
            <div class="fm-s6-ring-wrap">
              <svg viewBox="0 0 140 140" class="fm-s6-ring-svg" aria-label="${hrBpm} bpm">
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
                  stroke-linecap="round" transform="rotate(-120 70 70)" stroke-dasharray="285 340" />
              </svg>
              <div class="fm-s6-ring-center">
                <span class="fm-heart-red">${icon('heart', 17)}</span>
                <div class="fm-s6-bpm tabular">${hrBpm}</div>
                <div class="fm-s6-bpm-unit">bpm</div>
              </div>
            </div>

            <div class="fm-s6-right-stats">
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${icon('heart', 17)}</span>
                <div>
                  <div class="fm-s6-stat-title">${hrZone.zone}</div>
                  <div class="small muted tabular">${hrZone.range}</div>
                </div>
              </div>
              <hr class="divider" style="margin:2px 0" />
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${icon('flame', 17)}</span>
                <div>
                  <div class="fm-s6-stat-title tabular">${activeBurnKcal}</div>
                  <div class="small muted">kcal</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. 2-Column Rep Cadence & Time Elapsed Cards (Exact Image 3 Right) -->
          <div class="grid-2">
            <div class="fm-glass-card fm-s6-mini">
              <div class="small muted" style="font-weight:600">Rep Cadence</div>
              <div class="fm-s6-mini-row">
                <span style="color:#00E5FF">${icon('activity', 20)}</span>
                <div>
                  <div class="fm-s6-mini-val tabular">2.4</div>
                  <div class="small muted">reps/sec</div>
                </div>
              </div>
              ${renderMiniSparklineSvg('#39FF14', '#00E5FF')}
            </div>

            <div class="fm-glass-card fm-s6-mini">
              <div class="small muted" style="font-weight:600">Time Elapsed</div>
              <div class="fm-s6-mini-row" style="margin-top:8px">
                <span style="color:#818cf8">${icon('clock', 20)}</span>
                <div class="fm-s6-mini-val tabular" id="fm-s6-timer-1">${mm}:${ss}</div>
              </div>
              <button id="btn-toggle-s6-timer" class="btn btn-sm btn-pill" type="button" style="margin-top:8px;width:100%">
                ${companionRunning ? icon('pause', 12) : icon('play', 12)}
                <span>${companionRunning ? (isId ? 'Jeda' : 'Pause') : (isId ? 'Mulai Timer' : 'Start Timer')}</span>
              </button>
            </div>
          </div>

          <!-- 3. Session Pace & Rhythm Waveform Card -->
          <div class="fm-glass-card fm-s6-wave-card">
            <div>
              <div class="small muted" style="font-weight:600">${isId ? 'Ritme Sesi' : 'Session Rhythm'}</div>
              <div class="fm-s6-mini-row" style="margin-top:4px">
                <span style="color:#39FF14">${icon('activity', 18)}</span>
                <div class="fm-s6-mini-val tabular" id="fm-s6-timer-2">${mm}:${ss}</div>
              </div>
            </div>
            <div style="width:140px">${renderMiniSparklineSvg('#00E5FF', '#39FF14')}</div>
          </div>

          <!-- 4. Primary Bright Electric Lime CTA (Exact Image 3 Right Bottom) -->
          <button id="btn-s6-view-workout" class="fm-s6-cta" type="button">
            <span>${isId ? 'View Full Workout' : 'View Full Workout'}</span>
            ${icon('arrowRight', 18)}
          </button>

          <!-- BLE Sensor Pairing & Zone Simulation Controls -->
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <div class="row" style="gap:8px">
              <button id="btn-ble-hr" class="btn btn-primary btn-sm btn-pill" type="button" style="flex:1">
                ${icon('heartPulse', 14)} <span>${hrConnected ? (isId ? 'Putus Sensor BLE' : 'Disconnect BLE') : (isId ? 'Pair Smartwatch / HR' : 'Pair HR Sensor')}</span>
              </button>
              <button id="btn-hr-sim" class="btn btn-sm btn-pill" type="button">
                ${hrZoneMode === 'active' ? (isId ? 'Mode Istirahat' : 'Rest HR') : (isId ? 'Mode Latihan' : 'Workout HR')}
              </button>
            </div>
            ${hrStatusMsg ? `<div class="small muted">${escapeHtml(hrStatusMsg)}</div>` : ''}
          </div>
        </div>
      `;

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
            const t2 = container.querySelector('#fm-s6-timer-2');
            if (t1) t1.textContent = `${mStr}:${sStr}`;
            if (t2) t2.textContent = `${mStr}:${sStr}`;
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
    const weekPillHeights = [78, 72, 68, 74, 80, 86, 82];

    container.innerHTML = `
      <div class="stack">
        ${topNavHtml}

        <!-- Exact Screen 5 Header: Biometrics & Recovery + Connected -->
        <div class="fm-s1-topbar">
          <h1 class="fm-s1-title" style="margin:0">Biometrics &amp; Recovery</h1>
          <span class="fm-conn-pill"><span class="fm-live-dot"></span>Connected</span>
        </div>

        <!-- Exact Screen 5 Segmented Tabs: Readiness | Sleep | HRV -->
        <div class="fm-bio-seg-bar">
          <button class="fm-bio-seg ${bioTab === 'readiness' ? 'is-active' : ''}" type="button" data-bio-tab="readiness">Readiness</button>
          <button class="fm-bio-seg ${bioTab === 'sleep' ? 'is-active' : ''}" type="button" data-bio-tab="sleep">Sleep</button>
          <button class="fm-bio-seg ${bioTab === 'hrv' ? 'is-active' : ''}" type="button" data-bio-tab="hrv">HRV</button>
        </div>

        <!-- 1. 5-Axis Glowing Cyan Spider/Radar Chart with % Under Each Axis (Exact Image 3 Left) -->
        <div class="fm-glass-card fm-radar-wrap" style="padding:10px 6px">
          ${renderBiometricsRadarSvg(radarAxes)}
        </div>

        <!-- 2. Recovery Readiness Score Card (Exact Image 3 Left) -->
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
              <strong class="tabular">${readiness.score}%</strong>
              <span>${readiness.score >= 75 ? 'High' : 'Steady'}</span>
            </div>
          </div>

          <div class="fm-s5-ready-copy">
            <div class="small muted" style="font-weight:700">Recovery Readiness</div>
            <div style="color:var(--accent);font-weight:800;font-size:15px">${readiness.score >= 75 ? 'High' : escapeHtml(isId ? readiness.labelId : readiness.labelEn)}</div>
            <div class="small muted">${escapeHtml(isId ? readiness.adviceId : "You're ready for a great workout today!")}</div>
          </div>

          <div class="fm-s5-ready-spark">${renderMiniSparklineSvg('#00E5FF', '#39FF14')}</div>
        </div>

        <!-- 3. Sleep Tracking Card with Phase Bars 10 PM - 7 AM (Exact Image 3 Left) -->
        <div class="fm-glass-card fm-s5-sleep">
          <div>
            <div class="small muted" style="font-weight:700">Sleep Tracking</div>
            <div class="fm-s5-sleep-val tabular">
              <span style="color:#00E5FF">${icon('moon', 18)}</span>
              <strong>${sleepH}h ${sleepM}m</strong>
            </div>
            <div class="small muted">Quality / ${sleepHrs >= 7 ? 'Good' : 'Fair'}</div>
          </div>
          <div style="flex:1;max-width:170px">${renderSleepStagesSvg()}</div>
        </div>

        <!-- 4. Weekly Trend 2-Column Card (Exact Image 3 Left Bottom) -->
        <div class="fm-s5-week-grid">
          <div class="fm-glass-card fm-s5-week-bars">
            <div class="small" style="font-weight:700;margin-bottom:10px">Weekly Trend</div>
            <div class="fm-s5-pills-row">
              ${weekPillDays
                .map(
                  (d, idx) => `
                    <div class="fm-s5-pill-col">
                      <div class="fm-s5-pill-track"><div class="fm-s5-pill-fill" style="height:${weekPillHeights[idx]}%"></div></div>
                      <span>${d}</span>
                    </div>
                  `,
                )
                .join('')}
            </div>
          </div>
          <div class="fm-glass-card fm-s5-week-avg">
            <div class="row-between small" style="font-weight:700;margin-bottom:6px">
              <span>7 Days</span><span>›</span>
            </div>
            <div class="fm-s5-avg-line"><span>Avg. Sleep</span><strong class="tabular">7h 32m</strong></div>
            <div class="fm-s5-avg-line"><span>Avg. HRV</span><strong class="tabular">${hrvMs}ms</strong></div>
            <div class="fm-s5-avg-line"><span>Avg. Recovery</span><strong class="tabular">${avgMuscleRec}%</strong></div>
          </div>
        </div>

        <!-- 5. Image 4 Panel 2: 3D Muscle Activation & Fatigue Heatmap -->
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
                              `<div class="panel-alt row-between small">
                                <div><strong>${escapeHtml(h.title)}</strong><div class="muted tabular">${escapeHtml(h.dateISO)} &bull; ${Math.round(h.durationSec / 60)} ${isId ? 'mnt' : 'min'} &bull; ${h.kcal} kcal</div></div>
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
    container.querySelector('#btn-hr-sim')?.addEventListener('click', () => {
      if (hrZoneMode === 'active') {
        hrZoneMode = 'rest';
        hrBpm = 72;
      } else {
        hrZoneMode = 'active';
        hrBpm = 142;
      }
      hrStatusMsg = isId ? `Zona detak jantung: ${hrBpm} BPM.` : `Heart rate preview: ${hrBpm} BPM.`;
      paint();
    });

    container.querySelector('#btn-ble-hr')?.addEventListener('click', async () => {
      if (hrConnected) {
        hrConnected = false;
        hrDeviceName = '';
        hrBpm = 142;
        hrStatusMsg = isId ? 'Sensor HR diputuskan.' : 'HR sensor disconnected.';
        paint();
        return;
      }
      const nav = navigator as unknown as {
        bluetooth?: {
          requestDevice: (opts: { filters: Array<{ services: string[] }> }) => Promise<{
            name?: string;
            gatt?: {
              connect: () => Promise<{
                getPrimaryService: (svc: string) => Promise<{
                  getCharacteristic: (chr: string) => Promise<{
                    startNotifications: () => Promise<void>;
                    addEventListener: (ev: string, cb: (e: { target: { value: DataView } }) => void) => void;
                  }>;
                }>;
              }>;
            };
          }>;
        };
      };
      if (!nav.bluetooth) {
        hrStatusMsg = isId
          ? 'Web Bluetooth hanya tersedia di Chrome Android/Desktop.'
          : 'Web Bluetooth requires Chrome on Android/Desktop.';
        paint();
        return;
      }
      try {
        const device = await nav.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
        const server = await device.gatt?.connect();
        const service = await server?.getPrimaryService('heart_rate');
        const char = await service?.getCharacteristic('heart_rate_measurement');
        if (char) {
          await char.startNotifications();
          char.addEventListener('characteristicvaluechanged', (ev) => {
            const val = ev.target.value;
            const flags = val.getUint8(0);
            hrBpm = (flags & 0x1) !== 0 ? val.getUint16(1, true) : val.getUint8(1);
            paint();
          });
        }
        hrConnected = true;
        hrDeviceName = device.name ?? 'HR Sensor';
        hrStatusMsg = isId ? `Terhubung ke ${hrDeviceName}.` : `Connected to ${hrDeviceName}.`;
        paint();
      } catch {
        hrStatusMsg = isId ? 'Pairing dibatalkan atau sensor tidak ditemukan.' : 'Pairing cancelled or no sensor found.';
        paint();
      }
    });
  }

  function bindCommon(): void {
    container.querySelector('#tab-dashboard')?.addEventListener('click', () => {
      stopCompanionTimer();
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
      companionRunning = false;
      subTab = 'report';
      paint();
    });
    container.querySelector('#btn-together-signin')?.addEventListener('click', () => ctx.navigate('settings'));
    container.querySelector('#btn-refresh-together')?.addEventListener('click', () => {
      void loadLeaderboard();
    });
  }

  paint();
  void loadLeaderboard();
}
