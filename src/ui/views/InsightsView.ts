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
import { icon, type IconName } from '../utils/icons';

function renderBiometricsRadarSvg(
  axes: Array<{ label: string; score: number }>,
): string {
  const cx = 163;
  const cy = 118;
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

  const dataPts = axes.map((a, idx) => pointAt(idx, (Math.max(12, Math.min(100, a.score)) / 100) * maxR));
  const dataPoly = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const dots = dataPts
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#a3e635" stroke="#080c12" stroke-width="1.5" />`,
    )
    .join('');

  const labels = axes
    .map((a, idx) => {
      const p = pointAt(idx, maxR + 18);
      const anchor =
        Math.abs(p.x - cx) < 10 ? 'middle' : p.x > cx ? 'start' : 'end';
      return `
        <text x="${p.x.toFixed(1)}" y="${(p.y + 3).toFixed(1)}" text-anchor="${anchor}" class="fm-radar-lbl">
          ${escapeHtml(a.label)}
        </text>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 326 236" class="fm-radar-svg" aria-label="Biometrics 5-axis radar chart">
      <defs>
        <linearGradient id="fm-radar-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.42" />
          <stop offset="100%" stop-color="#a3e635" stop-opacity="0.28" />
        </linearGradient>
      </defs>
      ${rings}
      ${spokes}
      <polygon points="${dataPoly}" fill="url(#fm-radar-fill)" stroke="#22d3ee" stroke-width="2.2" stroke-linejoin="round" />
      ${dots}
      ${labels}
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
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${isId ? 'Latihan Bersama — Tantangan Pasangan' : 'Together — Couple Challenge'}</div>
          <h2 style="margin:2px 0 0">${isId ? 'Progres Tim' : 'Team Progress'} (${board.team.memberCount} ${isId ? 'Anggota' : (board.team.memberCount === 1 ? 'Member' : 'Members')})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${isId ? 'Muat Ulang' : 'Refresh'}</button>
      </div>

      <!-- Shared Weekly Couple Challenge Bar -->
      <div class="panel-alt stack-sm">
        <div class="row-between small">
          <strong class="row" style="gap:6px">${icon('users', 14)} ${isId ? 'Target Mingguan Berdua' : 'Shared Weekly Goal'}</strong>
          <span class="tabular"><strong>${board.team.combinedWorkoutsThisWeek} / ${coupleGoal}</strong> ${isId ? 'sesi' : 'sessions'} (${couplePct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${couplePct}%;background:linear-gradient(90deg,#84cc16,#22d3ee)"></div></div>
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
              <div class="small row" style="font-weight:700;gap:6px">${icon('send', 13)} ${isId ? `Kirim Semangat ke ${escapeHtml(partner.displayName)}` : `Send Nudge to ${escapeHtml(partner.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-tag="FIRE" data-nudge-msg="${isId ? 'Ayo latihan hari ini, semangat!' : "Let's crush today's workout!"}">${icon('flame', 13)} ${isId ? 'Ayo Latihan' : "Let's Go"}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-tag="PRO" data-nudge-msg="${isId ? 'Keren banget progresmu minggu ini!' : 'Proud of your progress this week!'}">${icon('trophy', 13)} ${isId ? 'Keren Banget' : 'Great Job'}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${escapeHtml(partner.id)}" data-nudge-tag="H2O" data-nudge-msg="${isId ? 'Jangan lupa minum air & cukup protein ya!' : 'Remember hydration & protein today!'}">${icon('droplet', 13)} ${isId ? 'Minum & Protein' : 'Hydrate'}</button>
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
  let subTab: 'dashboard' | 'report' = initialSubTab;
  let showWeightForm = false;
  let showBmiForm = false;
  let showAllHistory = false;
  let leaderboard: LeaderboardResponse | null = null;
  let loadingBoard = false;
  let nudgeFeedback = '';

  // Wearable Companion / Live HR state (Screen 6)
  let hrBpm = 72;
  let hrConnected = false;
  let hrDeviceName = '';
  let hrStatusMsg = '';
  let hrZoneMode: 'rest' | 'active' = 'rest';

  const getHrZoneInfo = (bpm: number, isId: boolean) => {
    const maxHr = Math.max(165, 220 - (ctx.profile.ageYears ?? 25));
    const pct = Math.round((bpm / maxHr) * 100);
    if (pct >= 85) return { zone: 'Z4–Z5', label: isId ? 'Puncak Anaerobik' : 'Peak Power', color: '#ef4444' };
    if (pct >= 70) return { zone: 'Z3', label: isId ? 'Aerobik / Bakar Lemak' : 'Aerobic Zone', color: '#a3e635' };
    if (pct >= 55) return { zone: 'Z2', label: isId ? 'Ketahanan Ringan' : 'Fat Burn Light', color: '#22d3ee' };
    return { zone: 'Z1', label: isId ? 'Pemulihan / Istirahat' : 'Recovery / Rest', color: '#38bdf8' };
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

    // Biometrics & Recovery Matrix calculations (Screen 5)
    const todayWellness = ctx.wellnessLogs[ctx.todayISO] ?? null;
    const readiness = computeDailyReadiness(todayWellness, ctx.profile);
    const muscleMap = computeMuscleRecoveryMap(ctx.workoutHistory);
    const avgMuscleRec = Math.round(
      muscleMap.reduce((sum, m) => sum + m.recoveryPct, 0) / Math.max(1, muscleMap.length),
    );
    const sleepHrs = todayWellness?.sleepHours ?? 7.5;
    const sleepScore = Math.max(25, Math.min(100, Math.round((sleepHrs / 8) * 100)));
    const nutTargets = computeNutritionTargets(ctx.profile, latestWeight, totalWorkouts > 0);
    const intake = summarizeDailyIntake(todayWellness);
    const hydrationScore = Math.min(100, Math.round((intake.waterMl / Math.max(1, nutTargets.waterMl)) * 100));
    const energyScore = Math.round(readiness.score * 0.65 + Math.max(45, hydrationScore) * 0.35);
    const stressControlScore = Math.max(20, 100 - ((todayWellness?.soreness ?? 2) - 1) * 18);

    const radarAxes = [
      { label: isId ? 'Tidur' : 'Sleep', score: sleepScore },
      { label: isId ? 'Pemulihan' : 'Recovery', score: avgMuscleRec },
      { label: isId ? 'Energi' : 'Energy', score: energyScore },
      { label: isId ? 'Kesiapan' : 'Readiness', score: readiness.score },
      { label: isId ? 'Stres' : 'Stress', score: stressControlScore },
    ];

    const sleepH = Math.floor(sleepHrs);
    const sleepM = Math.round((sleepHrs - sleepH) * 60);
    const sleepPct = Math.min(100, Math.round((sleepHrs / 8) * 100));

    // 7-day history strip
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

    const hrZone = getHrZoneInfo(hrBpm, isId);
    const hrPct = Math.min(100, Math.max(20, Math.round((hrBpm / 190) * 100)));
    const hrCircumference = 2 * Math.PI * 34;
    const hrOffset = hrCircumference * (1 - hrPct / 100);
    const avgCadence = totalWorkouts > 0 ? Math.min(34, Math.max(14, 18 + (totalCameraValidReps % 12))) : 20;

    const headerHtml = `
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${isId ? 'Biometrik & Analitik Progres' : 'Biometrics & Progress Analytics'}</div>
            <h1 style="margin:2px 0 0;font-size:21px">${isId ? 'Progres & Biometrik' : 'Progress & Biometrics'}</h1>
          </div>
          <div class="row" style="gap:6px">
            <button id="tab-dashboard" class="btn btn-sm btn-pill ${subTab === 'dashboard' ? 'btn-active' : ''}">${isId ? 'Biometrik' : 'Biometrics'}</button>
            <button id="tab-report" class="btn btn-sm btn-pill ${subTab === 'report' ? 'btn-active' : ''}">${isId ? 'Laporan' : 'Report'}</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>${isId ? 'Akun' : 'Account'}: <strong>${sync.available ? (sync.signedIn && sync.user ? `${escapeHtml(sync.user.displayName)} (@${escapeHtml(sync.user.username)})` : (isId ? 'Belum masuk' : 'Not signed in')) : (isId ? 'Lokal Perangkat' : 'Local Device')}</strong></span>
          ${sync.available && sync.signedIn ? `<button id="btn-sync-now" class="btn btn-sm btn-pill">${isId ? 'Sinkron' : 'Sync'}</button>` : `<button id="btn-open-sync-settings" class="btn btn-sm btn-pill">${isId ? 'Akun' : 'Account'}</button>`}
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

        <!-- SCREEN 5: Biometrics & Recovery Matrix (5-Axis Cyan Pentagon Radar + Sleep Bar) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Matriks Biometrik & Pemulihan' : 'Biometrics & Recovery Matrix'}</div>
              <h2 style="margin:2px 0 0">${isId ? 'Kesiapan Tubuh' : 'Recovery Readiness'} <span style="color:var(--accent)">${readiness.score}%</span></h2>
            </div>
            <button id="btn-edit-biometrics" class="btn btn-sm btn-pill" type="button">${isId ? 'Check-in' : 'Check-in'}</button>
          </div>

          <div class="fm-radar-wrap">
            ${renderBiometricsRadarSvg(radarAxes)}
          </div>

          <div class="fm-bio-sleep-card">
            <div class="row-between small">
              <span class="row" style="gap:6px;font-weight:700">${icon('moon', 14)} ${isId ? 'Pelacakan Tidur' : 'Sleep Tracking'}</span>
              <span class="tabular" style="font-weight:800;color:var(--cyan)">${sleepH}j ${sleepM}m <span class="muted">/ 8j</span></span>
            </div>
            <div class="progress-track" style="margin-top:6px"><div class="progress-fill" style="width:${sleepPct}%;background:linear-gradient(90deg,#22d3ee,#a3e635)"></div></div>
            <div class="small muted" style="margin-top:6px">${escapeHtml(isId ? readiness.adviceId : readiness.adviceEn)}</div>
          </div>
        </div>

        <!-- BOARD 2 BOTTOM: 3D Muscle Activation & Fatigue Heatmap -->
        ${renderRecoveryHeatmapHtml(ctx)}

        <!-- SCREEN 6: Wearable Integration & Live Companion HUD -->
        <div class="fm-glass-card fm-companion-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Pendamping Wearable & Telemetri' : 'Wearable Companion & Telemetry'}</div>
              <h2 style="margin:2px 0 0">${isId ? 'Detak Jantung & Sinkronisasi' : 'Heart Rate & Live Sync'}</h2>
            </div>
            <span class="fm-live-pill" style="${hrConnected ? '' : 'border-color:rgba(34,211,238,0.4);color:var(--cyan)'}">
              <span class="fm-live-dot" style="${hrConnected ? '' : 'background:var(--cyan)'}"></span>
              ${hrConnected ? escapeHtml(hrDeviceName || 'BLE HR') : (isId ? 'Siap Sync' : 'Sync Ready')}
            </span>
          </div>

          <div class="fm-companion-grid">
            <div class="fm-watch-face">
              <svg viewBox="0 0 88 88" class="fm-watch-svg" aria-label="Heart rate zone">
                <circle cx="44" cy="44" r="34" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="7" />
                <circle cx="44" cy="44" r="34" fill="none" stroke="${hrZone.color}" stroke-width="7" stroke-linecap="round"
                  transform="rotate(-90 44 44)"
                  stroke-dasharray="${hrCircumference.toFixed(1)}" stroke-dashoffset="${hrOffset.toFixed(1)}" />
              </svg>
              <div class="fm-watch-center">
                <div class="fm-watch-bpm tabular">${hrBpm}</div>
                <div class="fm-watch-unit">BPM</div>
              </div>
            </div>

            <div class="stack-sm" style="flex:1">
              <div class="row-between small">
                <span class="muted">${isId ? 'Zona Jantung' : 'HR Zone'}</span>
                <strong style="color:${hrZone.color}">${hrZone.zone} &bull; ${escapeHtml(hrZone.label)}</strong>
              </div>
              <div class="row-between small">
                <span class="muted">${isId ? 'Irama Repetisi' : 'Rep Cadence'}</span>
                <strong class="tabular">${avgCadence} ${isId ? 'rep/mnt' : 'reps/min'}</strong>
              </div>
              <div class="row-between small">
                <span class="muted">${isId ? 'Status Cloud' : 'Cloud Telemetry'}</span>
                <strong style="color:var(--accent)">${sync.signedIn ? (isId ? 'Tersinkron' : 'Synced') : (isId ? 'Lokal Aktif' : 'Local Active')}</strong>
              </div>
              <div class="row" style="gap:6px;margin-top:2px">
                <button id="btn-ble-hr" class="btn btn-primary btn-sm btn-pill" type="button">${icon('heartPulse', 13)} ${hrConnected ? (isId ? 'Putus BLE' : 'Disconnect') : (isId ? 'Hubungkan HR' : 'Pair HR Sensor')}</button>
                <button id="btn-hr-sim" class="btn btn-sm btn-pill" type="button">${hrZoneMode === 'rest' ? (isId ? 'Mode Latihan' : 'Workout HR') : (isId ? 'Mode Istirahat' : 'Rest HR')}</button>
              </div>
            </div>
          </div>
          ${hrStatusMsg ? `<div class="small muted">${escapeHtml(hrStatusMsg)}</div>` : ''}
        </div>

        <!-- Couple Challenge & Partner Nudge -->
        ${renderTogetherSection(leaderboard, sync.signedIn, sync.available, loadingBoard, isId, coupleGoal, nudgeFeedback)}

        <!-- Top 3 Summary KPIs -->
        <div class="fm-glass-card report-top-3" style="padding:14px 8px">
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

        <!-- History & Streak Freeze -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${isId ? 'Riwayat & Streak' : 'History & Streak'}</h2>
            <div class="row" style="gap:6px">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${freezeUsedThisWeek ? 'disabled' : ''}>
                ${icon('snowflake', 13)} ${freezeUsedThisWeek ? (isId ? 'Freeze Terpakai' : 'Freeze Used') : (isId ? 'Streak Freeze' : 'Streak Freeze')}
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${showAllHistory ? (isId ? 'Tutup' : 'Hide') : (isId ? 'Semua' : 'All')}</button>
            </div>
          </div>
          <div class="goal-strip">${historyStrip}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${isId ? 'Streak Hari' : 'Day Streak'}: <strong class="tabular">${ins.currentStreakDays}</strong></span>
            <span>${isId ? 'Konsistensi' : 'Adherence'}: <strong class="tabular">${ins.adherencePct}%</strong></span>
            <span>${isId ? 'Form AI' : 'AI Form'}: <strong class="tabular">${ins.formAccuracyPct !== null ? `${ins.formAccuracyPct}%` : '--'}</strong></span>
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

        <!-- Healthy Achievement Badges (Crisp SVG Icons) -->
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

        <!-- Personal Records & Est 1RM + Spinlock Plate Calculator -->
        ${renderPrAnd1RmHtml(ctx)}
        <div id="spinlock-calc-host"></div>

        <!-- Weight History -->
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

        <!-- BMI -->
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
          <div class="row-between small muted">
            <span>${isId ? 'Tinggi Badan' : 'Height'}</span>
            <strong class="tabular">${ctx.profile.heightCm} cm</strong>
          </div>
        </div>

        <!-- December 2027 Saitama Goal -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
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

        <!-- 8-Week Adherence & Running Charts -->
        <div class="grid-2">
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${isId ? 'Sesi Mingguan (8 Mg)' : 'Weekly Sessions (8 Wks)'}</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'adherence')}
          </div>
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${isId ? 'Jarak Lari (km)' : 'Weekly Run (km)'}</h3>
            ${renderWeeklySvgChart(ins.weeklySeries, 'running')}
          </div>
        </div>

        <!-- Dumbbell Strength Progression -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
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

    container.querySelector('#btn-edit-biometrics')?.addEventListener('click', () => {
      ctx.navigate('nutrition');
    });

    // Wearable Bluetooth HR pairing + Zone preview toggle
    container.querySelector('#btn-hr-sim')?.addEventListener('click', () => {
      if (hrZoneMode === 'rest') {
        hrZoneMode = 'active';
        hrBpm = 142;
      } else {
        hrZoneMode = 'rest';
        hrBpm = 72;
      }
      hrStatusMsg = isId
        ? `Pratinjau zona detak jantung: ${hrBpm} BPM.`
        : `Heart rate zone preview: ${hrBpm} BPM.`;
      paint();
    });

    container.querySelector('#btn-ble-hr')?.addEventListener('click', async () => {
      if (hrConnected) {
        hrConnected = false;
        hrDeviceName = '';
        hrBpm = 72;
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
          ? 'Web Bluetooth hanya tersedia di Chrome Android/Desktop. Gunakan tombol Mode Latihan untuk simulasi zona.'
          : 'Web Bluetooth requires Chrome on Android/Desktop. Use Workout HR to preview heart-rate zones.';
        paint();
        return;
      }
      try {
        const device = await nav.bluetooth.requestDevice({
          filters: [{ services: ['heart_rate'] }],
        });
        const server = await device.gatt?.connect();
        const service = await server?.getPrimaryService('heart_rate');
        const char = await service?.getCharacteristic('heart_rate_measurement');
        if (char) {
          await char.startNotifications();
          char.addEventListener('characteristicvaluechanged', (ev) => {
            const val = ev.target.value;
            const flags = val.getUint8(0);
            const is16Bit = (flags & 0x1) !== 0;
            hrBpm = is16Bit ? val.getUint16(1, true) : val.getUint8(1);
            paint();
          });
        }
        hrConnected = true;
        hrDeviceName = device.name ?? 'HR Sensor';
        hrStatusMsg = isId ? `Terhubung ke ${hrDeviceName}.` : `Connected to ${hrDeviceName}.`;
        paint();
      } catch {
        hrStatusMsg = isId ? 'Pairing Bluetooth dibatalkan atau tidak ada sensor aktif.' : 'Bluetooth pairing cancelled or no sensor found.';
        paint();
      }
    });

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
      await ctx.syncClient.pushNow(ctx.store);
      await ctx.refreshState(false);
      await loadLeaderboard();
      paint();
    });
  }

  paint();
  void loadLeaderboard();
}
