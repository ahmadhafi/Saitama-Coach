import { computeProgressInsights } from '../../domain/analytics';
import { computeDailyReadiness, shouldRecommendDeload } from '../../domain/gymScience';
import { buildStructuredProgramSteps, estimateProgramMins } from '../../domain/programStructure';
import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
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

const FOCUS_TABS: ReadonlyArray<BodyFocusArea> = [
  'Abs',
  'Arm',
  'Forearm',
  'Chest',
  'Leg',
  'Back',
  'Glutes',
  'Shoulder',
  'Aerobic',
];

const BOLT_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>`;

function renderLightningLevel(level: 1 | 2 | 3): string {
  return `
    <span class="hw-bolts" aria-label="Level ${level} of 3">
      <span class="hw-bolt ${level >= 1 ? 'is-on' : ''}">${BOLT_SVG}</span>
      <span class="hw-bolt ${level >= 2 ? 'is-on' : ''}">${BOLT_SVG}</span>
      <span class="hw-bolt ${level >= 3 ? 'is-on' : ''}">${BOLT_SVG}</span>
    </span>
  `;
}

function getGreeting(isId: boolean): string {
  const hr = new Date().getHours();
  if (hr < 11) return isId ? 'Selamat pagi,' : 'Good morning,';
  if (hr < 15) return isId ? 'Selamat siang,' : 'Good afternoon,';
  if (hr < 19) return isId ? 'Selamat sore,' : 'Good evening,';
  return isId ? 'Selamat malam,' : 'Good evening,';
}

export function renderHomeView(container: HTMLElement, ctx: AppContext): void {
  let selectedFocus: BodyFocusArea = 'Abs';
  let searchQuery = '';

  const lang = getLang();
  const isId = lang === 'id';
  const { dayLogs, profile, todayISO, workoutHistory, runs } = ctx;
  const syncUser = ctx.syncClient.getStatus().user;
  const displayName = syncUser?.displayName || (isId ? 'Atlet Saitama' : 'Saitama Athlete');
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const mondayISO = getMondayOfWeekISO(todayISO);
  const goalTarget = profile.weeklyGoalDays ?? 5;
  let completedThisWeek = 0;
  for (let i = 0; i < 7; i++) {
    const iso = addDaysISO(mondayISO, i);
    const log = dayLogs[iso];
    if (log?.status === 'completed' || log?.status === 'completed_minimum') {
      completedThisWeek += 1;
    }
  }

  const ins = computeProgressInsights({ profile, dayLogs, runs, todayISO });
  const todayWellness = ctx.wellnessLogs[todayISO] ?? null;
  const readiness = computeDailyReadiness(todayWellness, profile);
  const deloadDue = shouldRecommendDeload(dayLogs, profile);

  const totalMins = Math.round(
    workoutHistory.reduce((s, h) => s + (h.durationSec || 0), 0) / 60 +
      runs.reduce((s, r) => s + (r.durationSec || 0), 0) / 60,
  );
  const totalKcal = Math.round(
    workoutHistory.reduce((s, h) => s + (h.kcal || 0), 0) +
      runs.reduce((s, r) => s + (r.actualKm || 0) * 60, 0),
  );

  // Pick the active challenge / routine card (Screen 1)
  const challenges = WORKOUT_PROGRAMS.filter((p) => p.isChallenge);
  const activeChallenge = challenges[0] ?? WORKOUT_PROGRAMS[0]!;
  const activeDayNum = Math.min(
    activeChallenge.daysTotal,
    Math.max(1, profile.challengeProgress?.[activeChallenge.id] ?? 1),
  );
  const activeWeekNum = Math.ceil(activeDayNum / 7);
  const activeDayInWeek = ((activeDayNum - 1) % 7) + 1;
  const activePct = Math.max(8, Math.round(((activeDayNum - 1) / Math.max(1, activeChallenge.daysTotal)) * 100));

  // Recovery SVG Ring math
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - Math.min(100, Math.max(5, readiness.score)) / 100);

  let advisoryHtml = '';
  if (profile.recoveryMode === 'low_impact_cycle') {
    advisoryHtml = `<div class="fm-advisory">${icon('heartPulse', 15)}<span>${isId ? 'Mode Pemulihan Ramah Siklus aktif — pilih Aerobik ringan atau Mobilitas.' : 'Low-Impact Recovery active — prioritize gentle Aerobic or Mobility.'}</span></div>`;
  } else if (deloadDue) {
    advisoryHtml = `<div class="fm-advisory">${icon('shield', 15)}<span>${isId ? 'Rekomendasi Deload: kurangi beban 25% minggu ini agar otot pulih penuh.' : 'Deload tip: drop load 25% this week for full supercompensation.'}</span></div>`;
  }

  const customList = (profile.customPrograms ?? []).map(customProgramToWorkoutProgram);

  container.innerHTML = `
    <div class="fm-home">
      <!-- 1. Executive Greeting Header (Exact Screen 1) -->
      <header class="fm-greet-row">
        <div>
          <div class="fm-greet-sub">${icon('sun', 14)}<span>${getGreeting(isId)}</span></div>
          <h1 class="fm-greet-name">${escapeHtml(displayName)}</h1>
          <div class="fm-greet-motto">${icon('activity', 13)}<span>${isId ? 'Lebih kuat dari kemarin.' : 'Stronger than yesterday.'}</span></div>
        </div>
        <button id="fm-avatar-btn" class="fm-avatar-ring" type="button" aria-label="Profile">
          <span>${escapeHtml(initials || 'SC')}</span>
        </button>
      </header>

      ${advisoryHtml}

      <!-- 2. Dual Executive Telemetry Cards: Recovery Ring + Daily Streak (Exact Screen 1) -->
      <section class="fm-dual-grid">
        <button id="fm-recovery-card" class="fm-glass-card fm-ring-card" type="button">
          <div class="fm-ring-box">
            <svg viewBox="0 0 100 100" class="fm-ring-svg">
              <defs>
                <linearGradient id="fmRecGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#84CC16" />
                  <stop offset="55%" stop-color="#22C55E" />
                  <stop offset="100%" stop-color="#06B6D4" />
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="${r}" class="fm-ring-bg" />
              <circle cx="50" cy="50" r="${r}" class="fm-ring-fg" stroke="url(#fmRecGrad)" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" />
            </svg>
            <div class="fm-ring-inner">
              <span class="fm-ring-kicker">${isId ? 'Pemulihan' : 'Recovery'}</span>
              <span class="fm-ring-num tabular">${readiness.score}%</span>
              <span class="fm-ring-sub">${isId ? 'Siap' : 'Complete'}</span>
            </div>
          </div>
        </button>

        <button id="fm-streak-card" class="fm-glass-card fm-streak-card" type="button">
          <div class="fm-card-label">${isId ? 'Streak Harian' : 'Daily Streak'}</div>
          <div class="fm-streak-mid">
            <span class="fm-flame-badge">${icon('flame', 26)}</span>
            <div class="fm-streak-val tabular">
              <strong>${ins.currentStreakDays}</strong>
              <span>${isId ? 'hari' : 'days'}</span>
            </div>
          </div>
          <div class="fm-streak-foot">${
            ins.currentStreakDays > 0
              ? isId ? 'Pertahankan ritmemu!' : 'Keep it up!'
              : isId ? 'Mulai hari pertamamu!' : 'Start day one!'
          }</div>
        </button>
      </section>

      <!-- 3. 3-Metric Compact Telemetry Strip (Exact Screen 1) -->
      <section class="fm-glass-card fm-kpi-strip">
        <div class="fm-kpi-item">
          <div class="fm-kpi-head"><span class="fm-dot-lime">${icon('clock', 13)}</span><span>${isId ? 'Latihan' : 'Workout'}</span></div>
          <div class="fm-kpi-val tabular"><strong>${totalMins}</strong> <span>${isId ? 'mnt' : 'min'}</span></div>
        </div>
        <div class="fm-kpi-div"></div>
        <div class="fm-kpi-item">
          <div class="fm-kpi-head"><span class="fm-dot-amber">${icon('flame', 13)}</span><span>${isId ? 'Kalori' : 'Calories'}</span></div>
          <div class="fm-kpi-val tabular"><strong>${totalKcal}</strong> <span>kcal</span></div>
        </div>
        <div class="fm-kpi-div"></div>
        <div class="fm-kpi-item">
          <div class="fm-kpi-head"><span class="fm-dot-cyan">${icon('target', 13)}</span><span>${isId ? 'Minggu Ini' : 'Weekly'}</span></div>
          <div class="fm-kpi-val tabular"><strong>${completedThisWeek}/${goalTarget}</strong> <span>${isId ? 'sesi' : 'days'}</span></div>
        </div>
      </section>

      <!-- 4. Active Training Routine Card (Exact Screen 1) -->
      <section class="fm-section">
        <div class="fm-sec-head">
          <h2 class="fm-sec-title">${isId ? 'Rutinitas Latihan Aktif' : 'Active Training Routine'}</h2>
          <button id="fm-all-routines-btn" class="fm-link-btn" type="button">${isId ? 'Semua' : 'All'} ›</button>
        </div>
        <div id="fm-active-routine" class="fm-glass-card fm-routine-card" role="button" tabindex="0" data-open-prog="${escapeHtml(activeChallenge.id)}">
          <img class="fm-routine-thumb" src="${escapeHtml(activeChallenge.image)}" alt="${escapeHtml(activeChallenge.title)}" />
          <div class="fm-routine-body">
            <div class="fm-routine-title">${escapeHtml(activeChallenge.title)}</div>
            <div class="fm-routine-sub">${escapeHtml(activeChallenge.subtitle)}</div>
            <span class="fm-week-pill tabular">${isId ? `Minggu ${activeWeekNum} • Hari ${activeDayInWeek}` : `Week ${activeWeekNum} • Day ${activeDayInWeek}`}</span>
            <div class="fm-routine-prog">
              <div class="fm-prog-track"><div class="fm-prog-fill" style="width:${activePct}%"></div></div>
              <span class="fm-prog-txt tabular">${activeDayNum}/${activeChallenge.daysTotal}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Quick Actions 4-Tile Grid (Exact Screen 1) -->
      <section class="fm-section">
        <div class="fm-sec-head">
          <h2 class="fm-sec-title">${isId ? 'Aksi Cepat' : 'Quick Actions'}</h2>
        </div>
        <div class="fm-qa-grid">
          <button id="qa-start-workout" class="fm-qa-tile is-primary" type="button" data-open-prog="${escapeHtml(activeChallenge.id)}">
            <span class="fm-qa-ico is-lime">${icon('bolt', 20)}</span>
            <span class="fm-qa-lbl">${isId ? 'Mulai Latihan' : 'Start Workout'}</span>
          </button>
          <button id="qa-scan-food" class="fm-qa-tile" type="button">
            <span class="fm-qa-ico is-cyan">${icon('camera', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'Scan Makanan' : 'Scan Food'}</span>
          </button>
          <button id="qa-ai-pose" class="fm-qa-tile" type="button">
            <span class="fm-qa-ico is-emerald">${icon('activity', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'AI Postur' : 'AI Pose'}</span>
          </button>
          <button id="qa-analytics" class="fm-qa-tile" type="button">
            <span class="fm-qa-ico is-amber">${icon('sliders', 19)}</span>
            <span class="fm-qa-lbl">${isId ? 'Biometrik 3D' : '3D Analytics'}</span>
          </button>
        </div>
      </section>

      <!-- 6. Search & Body Focus Programs Catalog -->
      <section class="fm-section">
        <div class="fm-sec-head">
          <h2 class="fm-sec-title">${t('body_focus_heading')}</h2>
          <button id="btn-create-custom" class="fm-link-btn" type="button">+ ${isId ? 'Kustom' : 'Custom'}</button>
        </div>
        <div class="fm-search-wrap">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.65;flex-shrink:0"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input id="hw-search-input" class="fm-search-input" type="search" placeholder="${escapeHtml(isId ? 'Cari latihan, dumbbell, aerobik...' : 'Search workouts, dumbbell, aerobic...')}" value="" />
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

      <!-- 7. 30-Day Challenges Carousel -->
      <section class="fm-section">
        <div class="fm-sec-head">
          <h2 class="fm-sec-title">${t('challenge_heading')}</h2>
          <button id="btn-more-challenges" class="fm-link-btn" type="button">${isId ? 'Lainnya' : 'More'} ›</button>
        </div>
        <div id="hw-challenges-list" class="fm-ch-carousel"></div>
      </section>
    </div>
  `;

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
            (p.bodyFocus ?? '').toLowerCase().includes(q) ||
            p.exercises.some((e) => e.name.toLowerCase().includes(q)),
        )
      : nonChallenges.filter(
          (p) =>
            p.bodyFocus === selectedFocus ||
            (selectedFocus === 'Back' && p.bodyFocus === 'Shoulder & Back') ||
            (selectedFocus === 'Shoulder' && p.bodyFocus === 'Shoulder & Back'),
        );

    const focusEl = container.querySelector<HTMLElement>('#hw-focus-list');
    if (focusEl) {
      focusEl.innerHTML =
        focusPrograms.length === 0
          ? `<div class="fm-glass-card small muted" style="padding:16px">${isId ? 'Tidak ada latihan yang cocok.' : 'No matching workouts.'}</div>`
          : `<div class="fm-glass-card fm-list-card">${focusPrograms
              .map((p) => {
                const steps = buildStructuredProgramSteps(p);
                const mins = estimateProgramMins(steps);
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

  renderDynamicLists();
  bindProgramLinks(container);

  container.querySelector('#fm-avatar-btn')?.addEventListener('click', () => ctx.navigate('settings'));
  container.querySelector('#fm-recovery-card')?.addEventListener('click', () => ctx.navigate('report'));
  container.querySelector('#fm-streak-card')?.addEventListener('click', () => ctx.navigate('report'));
  container.querySelector('#fm-all-routines-btn')?.addEventListener('click', () => ctx.navigate('discover'));
  container.querySelector('#btn-more-challenges')?.addEventListener('click', () => ctx.navigate('discover'));
  container.querySelector('#qa-scan-food')?.addEventListener('click', () => {
    try {
      sessionStorage.setItem('saitama_nut_tab', 'scanner');
    } catch {
      // Ignore storage errors
    }
    ctx.navigate('nutrition');
  });
  container.querySelector('#qa-ai-pose')?.addEventListener('click', () => ctx.navigate('practice'));
  container.querySelector('#qa-analytics')?.addEventListener('click', () => ctx.navigate('report'));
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
}
