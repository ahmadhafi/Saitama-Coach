import { computeProgressInsights } from '../../domain/analytics';
import { shouldRecommendDeload } from '../../domain/gymScience';
import { buildStructuredProgramSteps } from '../../domain/programStructure';
import {
  customProgramToWorkoutProgram,
  WORKOUT_PROGRAMS,
  type BodyFocusArea,
  type WorkoutProgram,
} from '../../domain/workouts';
import { getLang, t, tFocus } from '../../i18n/translations';
import { buildHomeWearableSummary } from '../../services/wearable';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { computeHeartRateZone, renderRealLiveHrGraphSvg } from '../components/LiveHeartRateUiHelpers';

const FOCUS_TABS: BodyFocusArea[] = [
  'Abs',
  'Arm',
  'Forearm',
  'Chest',
  'Leg',
  'Glutes',
  'Back',
  'Shoulder',
  'Shoulder & Back',
  'Aerobic',
  'Full Body',
  'Fat Burn',
  'Mobility',
];

interface ExecutiveSetRow {
  setNum: number;
  reps: number;
  weightKg: number;
  status: 'completed' | 'active' | 'pending';
}

interface ExecutiveExercisePreset {
  id: string;
  name: string;
  categoryId: string;
  categoryEn: string;
  image: string;
  defaultWeightKg: number;
  cameraProgramId: string;
}

const EXEC_EXERCISES: ExecutiveExercisePreset[] = [
  {
    id: 'squat',
    name: 'Barbell Squat',
    categoryId: 'Kaki • Compound',
    categoryEn: 'Legs • Compound',
    image: './images/cards/glutes_int.jpg',
    defaultWeightKg: 60,
    cameraProgramId: 'leg_int',
  },
  {
    id: 'floor_press',
    name: 'Dumbbell Floor Press',
    categoryId: 'Dada • Compound',
    categoryEn: 'Chest • Compound',
    image: './images/cards/chest_int.jpg',
    defaultWeightKg: 24,
    cameraProgramId: 'chest_int',
  },
  {
    id: 'ohp',
    name: 'Overhead Press',
    categoryId: 'Bahu • Compound',
    categoryEn: 'Shoulders • Compound',
    image: './images/cards/shoulder_beg.jpg',
    defaultWeightKg: 20,
    cameraProgramId: 'shoulder_beg',
  },
  {
    id: 'row',
    name: 'Dumbbell Row',
    categoryId: 'Punggung • Compound',
    categoryEn: 'Back • Compound',
    image: './images/cards/back_int.jpg',
    defaultWeightKg: 24,
    cameraProgramId: 'back_int',
  },
];

const TEMPO_MODES = ['3-1-1', '2-1-2', '4-1-1'] as const;

function renderLightningLevel(level: WorkoutProgram['level']): string {
  const filled = Number(level) || 1;
  const bolts = [1, 2, 3]
    .map(
      (i) =>
        `<span class="hw2-bolt ${i <= filled ? 'is-on' : ''}">${icon('bolt', 12)}</span>`,
    )
    .join('');
  return `<div class="hw2-bolts" aria-label="${level}">${bolts}</div>`;
}

function formatSleepHoursLabel(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours) || hours <= 0) return '—';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
}

export function renderHomeView(container: HTMLElement, ctx: AppContext): void {
  const { profile, dayLogs, runs, todayISO } = ctx;
  const isId = getLang() === 'id';

  let selectedFocus: BodyFocusArea = 'Abs';
  let searchQuery = '';
  let execIdx = 0;
  let tempoIdx = 0;
  let activeRepCount = 8;

  const userSquatKg = Math.max(
    10,
    Math.round((profile.workingWeightsKg.goblet_squat || 20) * 2),
  );
  const buildSetsForPreset = (preset: ExecutiveExercisePreset): ExecutiveSetRow[] => {
    const kg = preset.id === 'squat' ? Math.max(preset.defaultWeightKg, userSquatKg) : preset.defaultWeightKg;
    return [
      { setNum: 1, reps: 12, weightKg: kg, status: 'completed' },
      { setNum: 2, reps: 12, weightKg: kg, status: 'active' },
      { setNum: 3, reps: 10, weightKg: kg, status: 'pending' },
      { setNum: 4, reps: 10, weightKg: kg, status: 'pending' },
    ];
  };

  let setRows: ExecutiveSetRow[] = buildSetsForPreset(EXEC_EXERCISES[0]!);

  const ins = computeProgressInsights({ profile, dayLogs, runs, todayISO });
  const deloadDue = shouldRecommendDeload(dayLogs, profile);
  const customList = (profile.customPrograms ?? []).map(customProgramToWorkoutProgram);
  const userId = ctx.syncClient.getStatus().user?.id ?? 'local_user';

  let liveUnsub: (() => void) | null = null;
  let lastHomeLivePaintMs = 0;

  const stopHomeLiveSub = () => {
    if (liveUnsub) {
      liveUnsub();
      liveUnsub = null;
    }
  };

  const onHomeHashLeave = () => {
    const h = window.location.hash;
    if (h && h !== '#' && h !== '#/' && !h.startsWith('#/today')) {
      stopHomeLiveSub();
      window.removeEventListener('hashchange', onHomeHashLeave);
    }
  };
  window.addEventListener('hashchange', onHomeHashLeave);

  const paintAll = () => {
    const preset = EXEC_EXERCISES[execIdx] ?? EXEC_EXERCISES[0]!;
    const activeSet = setRows.find((s) => s.status === 'active') ?? setRows[setRows.length - 1]!;
    const targetReps = activeSet.reps;
    const tempoLabel = TEMPO_MODES[tempoIdx] ?? '3-1-1';

    const homeWearable = buildHomeWearableSummary(ctx.wearable, userId, ctx.workoutHistory);
    const hrInfo = homeWearable.heartRate;
    const hrBpmDisplay = hrInfo.bpm !== null ? String(hrInfo.bpm) : '--';
    const hrZone = computeHeartRateZone(hrInfo.bpm, profile.ageYears, isId);
    const hrSubtitle =
      hrInfo.kind === 'live'
        ? isId ? hrInfo.labelId : hrInfo.labelEn
        : hrInfo.kind === 'last_recorded'
          ? `${isId ? hrInfo.labelId : hrInfo.labelEn}${hrInfo.sourceName ? ` • ${hrInfo.sourceName}` : ''}`
          : isId ? 'Belum ada data detak jantung' : 'No heart rate data yet';
    const lastSyncText = homeWearable.lastSyncAtISO
      ? homeWearable.lastSyncAtISO.slice(11, 16)
      : '—';
    const stepsText = homeWearable.dailySteps !== null ? homeWearable.dailySteps.toLocaleString() : '—';
    const activeKcalText =
      homeWearable.activeCaloriesKcal !== null ? `${Math.round(homeWearable.activeCaloriesKcal)} kcal` : '—';
    const totalKcalText =
      homeWearable.totalCaloriesKcal !== null ? `${Math.round(homeWearable.totalCaloriesKcal)} kcal` : '—';
    const sleepText = formatSleepHoursLabel(homeWearable.sleepDurationHours);
    const deviceStatusLabel = isId
      ? homeWearable.connectedDeviceLabelId
      : homeWearable.connectedDeviceLabelEn;

    let advisoryHtml = '';
    if (profile.recoveryMode === 'low_impact_cycle') {
      advisoryHtml = `<div class="fm-advisory">${icon('heartPulse', 15)}<span>${isId ? 'Mode Pemulihan aktif — prioritaskan Aerobik ringan atau Mobilitas.' : 'Low-Impact Recovery active — prioritize gentle Aerobic or Mobility.'}</span></div>`;
    } else if (deloadDue) {
      advisoryHtml = `<div class="fm-advisory">${icon('shield', 15)}<span>${isId ? 'Rekomendasi Deload: turunkan beban 25% minggu ini agar otot pulih penuh.' : 'Deload tip: drop load 25% this week for full supercompensation.'}</span></div>`;
    }

    container.innerHTML = `
      <div class="fm-home">
        <!-- SCREEN 1: EXECUTIVE WORKOUT TRACKING HEADER -->
        <header class="fm-s1-topbar">
          <div>
            <h1 class="fm-s1-title">${isId ? 'Workout Tracking' : 'Workout Tracking'}</h1>
          </div>
          <button id="btn-home-device-status" type="button" class="${homeWearable.isLiveStreaming ? 'fm-live-pill is-solid' : 'fm-chip-cyan'}" style="cursor:pointer">
            ${homeWearable.isLiveStreaming ? '<span class="fm-live-dot-dark"></span>LIVE' : escapeHtml(deviceStatusLabel)}
          </button>
        </header>

        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <span class="fm-exec-pill">${icon('dumbbell', 14)}<span>${isId ? 'Sesi Eksekutif' : 'Executive Session'}</span></span>
          <div class="row" style="gap:6px">
            <button id="btn-cycle-exec" class="fm-chip-cyan" type="button" style="cursor:pointer">
              ${icon('sliders', 12)} <span>${isId ? 'Ganti Gerakan' : 'Switch Lift'}</span>
            </button>
            <span class="fm-chip-cyan tabular">${icon('flame', 12)} ${ins.currentStreakDays}${isId ? 'h' : 'd'}</span>
          </div>
        </div>

        ${advisoryHtml}

        <!-- 1. Active Exercise + Reps + Glowing Tempo Control Dial -->
        <section class="fm-glass-card fm-s1-hero">
          <img class="fm-s1-thumb" src="${escapeHtml(preset.image)}" alt="${escapeHtml(preset.name)}" />
          <div class="fm-s1-meta">
            <div class="fm-s1-ex-name">${escapeHtml(preset.name)}</div>
            <div class="fm-s1-ex-cat">${escapeHtml(isId ? preset.categoryId : preset.categoryEn)}</div>
            <div class="fm-s1-reps-row">
              <div class="fm-s1-reps tabular"><strong>${activeRepCount}</strong><span>/${targetReps}</span></div>
              <button id="btn-inc-rep" class="fm-rep-plus-btn" type="button" title="+1 Rep">+1</button>
            </div>
            <div class="fm-s1-reps-lbl">Reps</div>
          </div>
          <button id="btn-cycle-tempo" class="fm-tempo-dial" type="button" aria-label="Change tempo">
            <svg viewBox="0 0 88 88" class="fm-tempo-svg">
              <defs>
                <linearGradient id="fmTempoGrad" x1="0" y1="0" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#39FF14" />
                  <stop offset="55%" stop-color="#00E5FF" />
                  <stop offset="100%" stop-color="#06B6D4" />
                </linearGradient>
              </defs>
              <circle cx="44" cy="44" r="37" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="4" />
              <circle cx="44" cy="44" r="37" fill="none" stroke="url(#fmTempoGrad)" stroke-width="4.5" stroke-linecap="round"
                stroke-dasharray="178 235" transform="rotate(-110 44 44)" />
            </svg>
            <div class="fm-tempo-inner">
              <span class="fm-tempo-val tabular">${tempoLabel}</span>
              <span class="fm-tempo-lbl">Tempo</span>
              <span class="fm-tempo-ico">${icon('clock', 12)}</span>
            </div>
          </button>
        </section>

        <!-- 2. Real Wearable Heart Rate & Daily Activity Telemetry Card -->
        <section class="fm-glass-card fm-s1-card">
          <div class="fm-s1-card-head">
            <span class="fm-s1-hr-title"><span class="fm-heart-red">${icon('heart', 15)}</span> ${hrInfo.kind === 'live' ? 'Live Heart Rate' : isId ? 'Detak Jantung & Aktivitas' : 'Heart Rate & Activity'}</span>
            <button id="btn-open-live-companion" class="fm-link-btn" type="button">${isId ? 'Perangkat' : 'Devices'} ›</button>
          </div>
          <div class="fm-s1-hr-top">
            <div style="min-width:0">
              <div class="fm-s1-bpm tabular"><strong>${escapeHtml(hrBpmDisplay)}</strong><span> bpm</span></div>
              <div class="small muted" style="overflow-wrap:anywhere">${escapeHtml(hrSubtitle)}</div>
            </div>
            <div class="fm-zone-badge">
              <span class="fm-zone-heart">${icon('heart', 13)}</span>
              <div>
                <div class="fm-zone-title">${escapeHtml(hrZone ? hrZone.label : '—')}</div>
                <div class="fm-zone-sub">${escapeHtml(hrZone ? hrZone.range : (isId ? 'Menunggu sensor' : 'Awaiting sensor'))}</div>
              </div>
            </div>
          </div>
          ${
            hrInfo.kind === 'live'
              ? renderRealLiveHrGraphSvg(hrInfo.chartData, isId)
              : ''
          }
          <div class="cd-status-grid" style="margin-top:8px">
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Langkah Hari Ini' : 'Daily Steps'}</span>
              <strong class="tabular">${escapeHtml(stepsText)}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Kalori Aktif' : 'Active Calories'}</span>
              <strong class="tabular">${escapeHtml(activeKcalText)}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Kalori Total' : 'Total Calories'}</span>
              <strong class="tabular">${escapeHtml(totalKcalText)}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Durasi Tidur' : 'Sleep Duration'}</span>
              <strong class="tabular">${escapeHtml(sleepText)}</strong>
            </div>
          </div>
          ${
            homeWearable.dailyActivityProgressPct !== null
              ? `
                <div style="margin-top:8px">
                  <div class="row-between small muted">
                    <span>${isId ? 'Progres Aktivitas Harian' : 'Daily Activity Progress'}</span>
                    <span class="tabular">${homeWearable.dailyActivityProgressPct}% (${escapeHtml(stepsText)} / ${homeWearable.stepGoal.toLocaleString()})</span>
                  </div>
                  <div class="progress-track" style="margin-top:4px"><div class="progress-fill" style="width:${homeWearable.dailyActivityProgressPct}%"></div></div>
                </div>
              `
              : ''
          }
          <div class="row-between small muted" style="margin-top:8px;gap:8px;flex-wrap:wrap">
            <span>${escapeHtml(deviceStatusLabel)}</span>
            <span class="tabular">${isId ? 'Sinkron terakhir:' : 'Last sync:'} ${escapeHtml(lastSyncText)}</span>
          </div>
        </section>

        <!-- 3. Upcoming Sets Interactive Checklist Table -->
        <section class="fm-glass-card fm-s1-card">
          <div class="fm-s1-card-head">
            <span class="fm-s1-sets-title"><span style="color:var(--cyan)">${icon('target', 15)}</span> ${isId ? 'Upcoming Sets' : 'Upcoming Sets'}</span>
            <button id="btn-launch-ai-form" class="fm-link-btn" type="button">${isId ? 'Kamera AI' : 'AI Camera'} ›</button>
          </div>
          <div class="fm-sets-table">
            ${setRows
              .map((row) => {
                const isDone = row.status === 'completed';
                const isAct = row.status === 'active';
                return `
                  <button class="fm-set-row ${isAct ? 'is-active' : isDone ? 'is-done' : ''}" type="button" data-toggle-set="${row.setNum}">
                    <span class="fm-set-idx tabular">${row.setNum}</span>
                    <span class="fm-set-ico ${isAct ? 'is-active' : isDone ? 'is-done' : ''}">
                      ${isDone ? icon('check', 12) : isAct ? icon('play', 10) : ''}
                    </span>
                    <span class="fm-set-reps tabular">${row.reps} reps</span>
                    <span class="fm-set-kg tabular">${row.weightKg} kg</span>
                    <span class="fm-set-status ${isAct ? 'is-active' : isDone ? 'is-done' : ''}">
                      ${
                        isDone
                          ? `${icon('check', 11)} ${isId ? 'Selesai' : 'Completed'}`
                          : isAct
                            ? isId ? 'Aktif' : 'Active'
                            : isId ? 'Menunggu' : 'Pending'
                      }
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>
          <button id="btn-start-ai-form-cta" class="fm-lime-btn" type="button" style="width:100%;margin-top:6px">
            ${icon('camera', 16)}
            <span>${isId ? 'Mulai AI Form Analysis (Kamera Live)' : 'Start AI Form Analysis (Live Camera)'}</span>
          </button>
        </section>

        <!-- 4. Quick Access to All 6 Core Screens -->
        <section class="fm-qa-grid">
          <button id="qa-ai-pose" class="fm-qa-tile is-primary" type="button">
            <span class="fm-qa-ico is-lime">${icon('activity', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'AI Form' : 'AI Form'}</span>
          </button>
          <button id="qa-scan-food" class="fm-qa-tile" type="button">
            <span class="fm-qa-ico is-cyan">${icon('camera', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'Food Scan' : 'Food Scan'}</span>
          </button>
          <button id="qa-analytics" class="fm-qa-tile" type="button">
            <span class="fm-qa-ico is-emerald">${icon('sliders', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'Biometrik' : 'Biometrics'}</span>
          </button>
          <button id="qa-live-watch" class="fm-qa-tile" type="button">
            <span class="fm-qa-ico is-amber">${icon('heartPulse', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'Live Watch' : 'Live Watch'}</span>
          </button>
        </section>

        <!-- 5. Body Focus (Dumbbell & Home) Catalog -->
        <section class="fm-section">
          <div class="fm-sec-head">
            <h2 class="fm-sec-title">${t('body_focus_heading')}</h2>
            <button id="btn-create-custom" class="fm-link-btn" type="button">+ ${isId ? 'Kustom' : 'Custom'}</button>
          </div>
          <div class="fm-search-wrap">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.65;flex-shrink:0"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input id="hw-search-input" class="fm-search-input" type="search" placeholder="${escapeHtml(isId ? 'Cari latihan, dumbbell, aerobik...' : 'Search workouts, dumbbell, aerobic...')}" value="${escapeHtml(searchQuery)}" />
          </div>
          <div id="hw-focus-strip" class="hw2-pill-strip">
            ${FOCUS_TABS.map(
              (tab) =>
                `<button class="fm-pill-tab ${tab === selectedFocus ? 'is-active' : ''}" type="button" data-focus-tab="${tab}">${tFocus(tab)}</button>`,
            ).join('')}
          </div>
          <div id="hw-focus-list" class="fm-list-wrap"></div>
        </section>

        ${
          customList.length > 0
            ? `<section class="fm-section">
                <div class="fm-sec-head">
                  <h2 class="fm-sec-title">${isId ? 'Program Kustom Kamu' : 'Your Custom Plans'}</h2>
                </div>
                <div class="fm-glass-card fm-list-card">
                  ${customList
                    .map(
                      (cp) => `
                    <div class="fm-prog-row">
                      <img class="fm-prog-thumb" src="${escapeHtml(cp.image)}" alt="${escapeHtml(cp.title)}" loading="lazy" data-open-prog="${escapeHtml(cp.id)}" />
                      <div class="fm-prog-info" data-open-prog="${escapeHtml(cp.id)}">
                        <div class="fm-prog-title">${escapeHtml(cp.title)}</div>
                        <div class="fm-prog-meta tabular">${cp.durationMins} ${t('mins')} &bull; ${cp.exercises.length} ${t('exercises')}</div>
                      </div>
                      <button class="fm-row-btn" type="button" data-edit-custom="${escapeHtml(cp.id)}" aria-label="Edit">${icon('edit', 14)}</button>
                    </div>`,
                    )
                    .join('')}
                </div>
              </section>`
            : ''
        }

        <!-- 6. 30-Day Challenges Carousel -->
        <section class="fm-section">
          <div class="fm-sec-head">
            <h2 class="fm-sec-title">${t('challenge_heading')}</h2>
            <button id="btn-more-challenges" class="fm-link-btn" type="button">${isId ? 'Lainnya' : 'More'} ›</button>
          </div>
          <div id="hw-challenges-list" class="fm-ch-carousel"></div>
        </section>
      </div>
    `;

    renderDynamicLists();
    bindAllEvents();
  };

  const bindProgramLinks = (root: ParentNode) => {
    for (const btn of root.querySelectorAll<HTMLElement>('[data-open-prog]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['openProg'];
        if (id) ctx.openProgram(id);
      });
    }
  };

  const renderDynamicLists = () => {
    const q = searchQuery.trim().toLowerCase();

    const chList = WORKOUT_PROGRAMS.filter(
      (p) =>
        p.isChallenge &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.exercises.some((e) => e.name.toLowerCase().includes(q))),
    );
    const chEl = container.querySelector<HTMLElement>('#hw-challenges-list');
    if (chEl) {
      chEl.innerHTML = chList
        .map((p) => {
          const dayNum = Math.min(p.daysTotal, Math.max(1, profile.challengeProgress?.[p.id] ?? 1));
          const pct = Math.max(5, Math.round(((dayNum - 1) / Math.max(1, p.daysTotal)) * 100));
          return `
            <article class="fm-ch-card" data-open-prog="${escapeHtml(p.id)}">
              <img class="fm-ch-img" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
              <div class="fm-ch-scrim"></div>
              <div class="fm-ch-inner">
                <span class="fm-ch-badge">${p.daysTotal} ${isId ? 'HARI' : 'DAYS'}</span>
                <div class="fm-ch-title">${escapeHtml(p.title)}</div>
                <div class="fm-ch-day">${isId ? 'HARI' : 'DAY'} ${dayNum}</div>
                <div class="fm-prog-track"><div class="fm-prog-fill" style="width:${pct}%"></div></div>
                <button class="fm-lime-btn" type="button" data-open-prog="${escapeHtml(p.id)}">
                  <span>${isId ? `Mulai Hari ${dayNum}` : `Start Day ${dayNum}`}</span>
                  ${icon('arrowRight', 15)}
                </button>
              </div>
            </article>
          `;
        })
        .join('');
      bindProgramLinks(chEl);
    }

    const nonChallenges = WORKOUT_PROGRAMS.filter((p) => !p.isChallenge);
    const focusPrograms: WorkoutProgram[] = q
      ? nonChallenges.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q) ||
            (p.bodyFocus ?? '').toLowerCase().includes(q) ||
            p.exercises.some((e) => e.name.toLowerCase().includes(q)),
        )
      : nonChallenges.filter((p) => p.bodyFocus === selectedFocus);

    const focusEl = container.querySelector<HTMLElement>('#hw-focus-list');
    if (focusEl) {
      focusEl.innerHTML =
        focusPrograms.length === 0
          ? `<div class="fm-glass-card" style="padding:18px;text-align:center"><p class="small muted" style="margin:0">${t('no_matches')}</p></div>`
          : `<div class="fm-glass-card fm-list-card">${focusPrograms
              .map((p) => {
                const steps = buildStructuredProgramSteps(p);
                const mins = Math.max(p.durationMins, Math.round(steps.length * 1.15));
                return `
                  <button class="fm-prog-row" type="button" data-open-prog="${escapeHtml(p.id)}">
                    <img class="fm-prog-thumb" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                    <div class="fm-prog-info">
                      <div class="fm-prog-title">${escapeHtml(p.title)}</div>
                      <div class="fm-prog-meta tabular">${mins} ${t('mins')} &bull; ${steps.length} ${t('exercises')}</div>
                      ${renderLightningLevel(p.level)}
                    </div>
                    <span class="fm-row-arrow">${icon('arrowRight', 14)}</span>
                  </button>
                `;
              })
              .join('')}</div>`;
      bindProgramLinks(focusEl);
    }
  };

  const bindAllEvents = () => {
    bindProgramLinks(container);

    container.querySelector('#btn-cycle-exec')?.addEventListener('click', () => {
      execIdx = (execIdx + 1) % EXEC_EXERCISES.length;
      setRows = buildSetsForPreset(EXEC_EXERCISES[execIdx]!);
      activeRepCount = 8;
      paintAll();
    });

    container.querySelector('#btn-cycle-tempo')?.addEventListener('click', () => {
      tempoIdx = (tempoIdx + 1) % TEMPO_MODES.length;
      paintAll();
    });

    container.querySelector('#btn-inc-rep')?.addEventListener('click', () => {
      const actIdx = setRows.findIndex((s) => s.status === 'active');
      const target = actIdx >= 0 ? setRows[actIdx]!.reps : 12;
      if (activeRepCount + 1 >= target && actIdx >= 0) {
        // Complete current active set & auto-reset rep counter to 0 for next set!
        setRows[actIdx]!.status = 'completed';
        if (actIdx + 1 < setRows.length) {
          setRows[actIdx + 1]!.status = 'active';
          activeRepCount = 0;
        } else {
          activeRepCount = target;
        }
      } else {
        activeRepCount += 1;
      }
      paintAll();
    });

    for (const rowBtn of container.querySelectorAll<HTMLButtonElement>('[data-toggle-set]')) {
      rowBtn.addEventListener('click', () => {
        const setNum = Number(rowBtn.dataset['toggleSet'] ?? 1);
        const idx = setRows.findIndex((r) => r.setNum === setNum);
        if (idx < 0) return;
        const cur = setRows[idx]!;
        if (cur.status === 'active') {
          cur.status = 'completed';
          const nextPending = setRows.find((r) => r.status === 'pending');
          if (nextPending) {
            nextPending.status = 'active';
            activeRepCount = 0;
          }
        } else if (cur.status === 'pending') {
          setRows.forEach((r) => {
            if (r.status === 'active') r.status = 'pending';
          });
          cur.status = 'active';
          activeRepCount = 0;
        } else {
          cur.status = 'active';
          activeRepCount = 0;
        }
        paintAll();
      });
    }

    container.querySelector('#btn-launch-ai-form')?.addEventListener('click', () => ctx.navigate('practice'));
    container.querySelector('#btn-start-ai-form-cta')?.addEventListener('click', () => ctx.navigate('practice'));
    container.querySelector('#qa-ai-pose')?.addEventListener('click', () => ctx.navigate('practice'));
    container.querySelector('#qa-scan-food')?.addEventListener('click', () => {
      try {
        sessionStorage.setItem('saitama_nut_tab', 'scanner');
      } catch {
        // Ignore storage errors
      }
      ctx.navigate('nutrition');
    });
    container.querySelector('#qa-analytics')?.addEventListener('click', () => ctx.navigate('report'));
    const openLiveWatch = () => {
      try {
        sessionStorage.setItem('saitama_report_tab', 'companion');
      } catch {
        // Ignore
      }
      ctx.navigate('report');
    };
    container.querySelector('#btn-home-device-status')?.addEventListener('click', () => {
      stopHomeLiveSub();
      ctx.navigate('devices');
    });
    container.querySelector('#qa-live-watch')?.addEventListener('click', openLiveWatch);
    container.querySelector('#btn-open-live-companion')?.addEventListener('click', () => {
      stopHomeLiveSub();
      ctx.navigate('devices');
    });
    container.querySelector('#btn-more-challenges')?.addEventListener('click', () => ctx.navigate('discover'));
    container.querySelector('#btn-create-custom')?.addEventListener('click', () => ctx.openBuilder());

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-edit-custom]')) {
      btn.addEventListener('click', () => {
        const cid = btn.dataset['editCustom'];
        if (cid) ctx.openBuilder(cid);
      });
    }

    container.querySelector<HTMLInputElement>('#hw-search-input')?.addEventListener('input', (ev) => {
      searchQuery = (ev.target as HTMLInputElement).value;
      renderDynamicLists();
    });

    for (const tabBtn of container.querySelectorAll<HTMLButtonElement>('[data-focus-tab]')) {
      tabBtn.addEventListener('click', () => {
        const next = tabBtn.dataset['focusTab'] as BodyFocusArea | undefined;
        if (!next) return;
        selectedFocus = next;
        for (const b of container.querySelectorAll('[data-focus-tab]')) {
          b.classList.toggle('is-active', b === tabBtn);
        }
        renderDynamicLists();
      });
    }
  };

  paintAll();
  liveUnsub = ctx.wearable.liveHeartRate.subscribe(() => {
    if (!container.isConnected) {
      stopHomeLiveSub();
      return;
    }
    const now = Date.now();
    if (now - lastHomeLivePaintMs < 750) return;
    lastHomeLivePaintMs = now;
    paintAll();
  });
}
