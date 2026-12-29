import { computeProgressInsights } from '../../domain/analytics';
import { computeDailyReadiness, shouldRecommendDeload } from '../../domain/gymScience';
import { buildStructuredProgramSteps } from '../../domain/programStructure';
import {
  customProgramToWorkoutProgram,
  WORKOUT_PROGRAMS,
  type BodyFocusArea,
  type WorkoutProgram,
} from '../../domain/workouts';
import { getLang, t, tFocus } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';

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

function renderHrZoneWaveformSvg(): string {
  // Smooth glowing Cyan -> Electric Lime real-time HR curve matching Image 1 Screen 1
  const pts = [
    [32, 74], [48, 69], [64, 62], [80, 56], [96, 51],
    [112, 49], [128, 48], [144, 46], [160, 41], [176, 44],
    [192, 51], [208, 54], [224, 47], [240, 42], [256, 39],
    [272, 43], [288, 46], [302, 44],
  ];
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  const area = `${line} L302 92 L32 92 Z`;
  return `
    <svg viewBox="0 0 320 112" class="fm-hr-svg" aria-label="Heart rate zone waveform">
      <defs>
        <linearGradient id="fmHrStroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#00E5FF" />
          <stop offset="55%" stop-color="#39FF14" />
          <stop offset="100%" stop-color="#84FF1E" />
        </linearGradient>
        <linearGradient id="fmHrFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#39FF14" stop-opacity="0.32" />
          <stop offset="55%" stop-color="#00E5FF" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#0A0F14" stop-opacity="0" />
        </linearGradient>
      </defs>
      <!-- Horizontal gridlines -->
      <line x1="30" y1="22" x2="310" y2="22" stroke="rgba(255,255,255,0.06)" stroke-width="1" />
      <line x1="30" y1="46" x2="310" y2="46" stroke="rgba(255,255,255,0.06)" stroke-width="1" />
      <line x1="30" y1="70" x2="310" y2="70" stroke="rgba(255,255,255,0.06)" stroke-width="1" />
      <line x1="30" y1="92" x2="310" y2="92" stroke="rgba(255,255,255,0.08)" stroke-width="1" />
      <!-- Y-axis BPM ticks -->
      <text x="24" y="25" text-anchor="end" class="fm-chart-lbl">180</text>
      <text x="24" y="49" text-anchor="end" class="fm-chart-lbl">140</text>
      <text x="24" y="73" text-anchor="end" class="fm-chart-lbl">100</text>
      <text x="24" y="95" text-anchor="end" class="fm-chart-lbl">60</text>
      <!-- Area & Glowing Line -->
      <path d="${area}" fill="url(#fmHrFill)" />
      <path d="${line}" fill="none" stroke="url(#fmHrStroke)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="302" cy="44" r="4.5" fill="#ffffff" stroke="#39FF14" stroke-width="2" />
      <!-- X-axis Time ticks -->
      <text x="34" y="108" text-anchor="start" class="fm-chart-lbl">0:00</text>
      <text x="102" y="108" text-anchor="middle" class="fm-chart-lbl">5:00</text>
      <text x="172" y="108" text-anchor="middle" class="fm-chart-lbl">10:00</text>
      <text x="242" y="108" text-anchor="middle" class="fm-chart-lbl">15:00</text>
      <text x="308" y="108" text-anchor="end" class="fm-chart-lbl">20:00</text>
    </svg>
  `;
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
  const todayWellness = ctx.wellnessLogs[todayISO] ?? null;
  const readiness = computeDailyReadiness(todayWellness, profile);
  const deloadDue = shouldRecommendDeload(dayLogs, profile);
  const customList = (profile.customPrograms ?? []).map(customProgramToWorkoutProgram);

  const paintAll = () => {
    const preset = EXEC_EXERCISES[execIdx] ?? EXEC_EXERCISES[0]!;
    const activeSet = setRows.find((s) => s.status === 'active') ?? setRows[setRows.length - 1]!;
    const targetReps = activeSet.reps;
    const tempoLabel = TEMPO_MODES[tempoIdx] ?? '3-1-1';
    const currentHr = activeSet.status === 'active' ? 142 : 118;

    let advisoryHtml = '';
    if (profile.recoveryMode === 'low_impact_cycle') {
      advisoryHtml = `<div class="fm-advisory">${icon('heartPulse', 15)}<span>${isId ? 'Mode Pemulihan aktif — prioritaskan Aerobik ringan atau Mobilitas.' : 'Low-Impact Recovery active — prioritize gentle Aerobic or Mobility.'}</span></div>`;
    } else if (deloadDue) {
      advisoryHtml = `<div class="fm-advisory">${icon('shield', 15)}<span>${isId ? 'Rekomendasi Deload: turunkan beban 25% minggu ini agar otot pulih penuh.' : 'Deload tip: drop load 25% this week for full supercompensation.'}</span></div>`;
    }

    container.innerHTML = `
      <div class="fm-home">
        <!-- SCREEN 1: EXECUTIVE WORKOUT TRACKING HEADER (Exact Image 1 Left) -->
        <header class="fm-s1-topbar">
          <div>
            <h1 class="fm-s1-title">${isId ? 'Workout Tracking' : 'Workout Tracking'}</h1>
          </div>
          <span class="fm-live-pill is-solid"><span class="fm-live-dot-dark"></span>LIVE</span>
        </header>

        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <span class="fm-exec-pill">${icon('dumbbell', 14)}<span>${isId ? 'Sesi Eksekutif' : 'Executive Session'}</span></span>
          <div class="row" style="gap:6px">
            <button id="btn-cycle-exec" class="fm-chip-cyan" type="button" style="cursor:pointer">
              ${icon('sliders', 12)} <span>${isId ? 'Ganti Gerakan' : 'Switch Lift'}</span>
            </button>
            <span class="fm-chip-cyan tabular">${icon('flame', 12)} ${ins.currentStreakDays}${isId ? 'h' : 'd'} &bull; ${readiness.score}%</span>
          </div>
        </div>

        ${advisoryHtml}

        <!-- 1. Active Exercise + Reps + Glowing Tempo Control Dial (Exact Image 1 Top Card) -->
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
                <linearGradient id="fmTempoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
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

        <!-- 2. Heart Rate Zone Real-Time Telemetry Card (Exact Image 1 Middle Card) -->
        <section class="fm-glass-card fm-s1-card">
          <div class="fm-s1-card-head">
            <span class="fm-s1-hr-title"><span class="fm-heart-red">${icon('heart', 15)}</span> Heart Rate Zone</span>
            <button id="btn-open-live-companion" class="fm-link-btn" type="button">${isId ? 'Live Watch' : 'Live Watch'} ›</button>
          </div>
          <div class="fm-s1-hr-top">
            <div>
              <div class="fm-s1-bpm tabular"><strong>${currentHr}</strong><span> bpm</span></div>
              <div class="small muted">${isId ? 'Saat Ini' : 'Current'}</div>
            </div>
            <div class="fm-zone-badge">
              <span class="fm-zone-heart">${icon('heart', 13)}</span>
              <div>
                <div class="fm-zone-title">Zone 3</div>
                <div class="fm-zone-sub">${isId ? 'Moderat' : 'Moderate'}</div>
              </div>
            </div>
          </div>
          ${renderHrZoneWaveformSvg()}
        </section>

        <!-- 3. Upcoming Sets Interactive Checklist Table (Exact Image 1 Bottom Card) -->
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
    container.querySelector('#qa-live-watch')?.addEventListener('click', openLiveWatch);
    container.querySelector('#btn-open-live-companion')?.addEventListener('click', openLiveWatch);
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
}
