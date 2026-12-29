import { computeDailyReadiness, shouldRecommendDeload } from '../../domain/gymScience';
import { computeNutritionTargets, summarizeDailyIntake } from '../../domain/nutrition';
import { buildStructuredProgramSteps, estimateProgramMins } from '../../domain/programStructure';
import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import {
  customProgramToWorkoutProgram,
  WORKOUT_PROGRAMS,
  type BodyFocusArea,
} from '../../domain/workouts';
import { getLang, t, tFocus } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';

const FOCUS_TABS: ReadonlyArray<BodyFocusArea> = [
  'Aerobic',
  'Abs',
  'Arm',
  'Forearm',
  'Chest',
  'Leg',
  'Glutes',
  'Back',
  'Shoulder',
  'Full Body',
  'Fat Burn',
  'Mobility',
];
const DAY_LETTERS_ID = ['S', 'S', 'R', 'K', 'J', 'S', 'M'] as const;
const DAY_LETTERS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

function renderLevelBars(level: 1 | 2 | 3): string {
  return `
    <span class="level-bars" aria-label="Level ${level} of 3">
      <span class="level-bar b1 ${level >= 1 ? 'is-on' : ''}"></span>
      <span class="level-bar b2 ${level >= 2 ? 'is-on' : ''}"></span>
      <span class="level-bar b3 ${level >= 3 ? 'is-on' : ''}"></span>
    </span>
  `;
}

export function renderHomeView(container: HTMLElement, ctx: AppContext): void {
  let selectedFocus: BodyFocusArea = 'Abs';
  let searchQuery = '';

  const lang = getLang();
  const isId = lang === 'id';
  const dayLetters = isId ? DAY_LETTERS_ID : DAY_LETTERS_EN;
  const { prescribedToday: d, dayLogs, profile, todayISO } = ctx;
  const mondayISO = getMondayOfWeekISO(todayISO);
  const goalTarget = profile.weeklyGoalDays ?? 5;

  let completedThisWeek = 0;
  const dayPills = Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysISO(mondayISO, i);
    const dayNum = Number(iso.slice(8, 10));
    const log = dayLogs[iso];
    const done = log?.status === 'completed' || log?.status === 'completed_minimum';
    if (done) completedThisWeek += 1;
    const isToday = iso === todayISO;
    return `
      <div class="goal-day-cell">
        <span class="goal-day-letter">${dayLetters[i]}</span>
        <div class="goal-day-circle ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''}">${dayNum}</div>
      </div>
    `;
  }).join('');

  const todayWellness = ctx.wellnessLogs[todayISO] ?? null;
  const latestWeight =
    ctx.weightLogs.length > 0
      ? ctx.weightLogs[ctx.weightLogs.length - 1]!.weightKg
      : profile.weightKg ?? 65;
  const workedOutToday =
    dayLogs[todayISO]?.status === 'completed' ||
    dayLogs[todayISO]?.status === 'completed_minimum' ||
    ctx.workoutHistory.some((h) => h.dateISO === todayISO);
  const nutTargets = computeNutritionTargets(profile, latestWeight, workedOutToday);
  const intake = summarizeDailyIntake(todayWellness);
  const readiness = computeDailyReadiness(todayWellness, profile);
  const deloadDue = shouldRecommendDeload(dayLogs, profile);

  let coachBannerHtml = '';
  if (profile.recoveryMode === 'low_impact_cycle') {
    coachBannerHtml = `<div class="pro-advisory-banner is-soft"><strong>🌸 ${isId ? 'Mode Pemulihan Ramah Siklus Aktif' : 'Low-Impact Recovery Mode Active'}</strong> — ${isId ? 'Prioritaskan Aerobik ringan, Peregangan, atau Core lembut hari ini.' : 'Prioritize gentle Aerobic, Mobility, or light Core today.'}</div>`;
  } else if (deloadDue) {
    coachBannerHtml = `<div class="pro-advisory-banner is-warn"><strong>🛡️ ${isId ? 'Saran Konsultan Gym: Minggu Deload' : 'Gym Coach Tip: Deload Week'}</strong> — ${isId ? 'Kamu sudah sangat konsisten! Pertimbangkan turun beban 25% minggu ini agar otot pulih & makin kuat.' : 'Great consistency! Consider dropping load 25% this week for full supercompensation.'}</div>`;
  } else if ((profile.fastingMode ?? 'none') !== 'none') {
    coachBannerHtml = `<div class="pro-advisory-banner is-soft"><strong>🌙 ${isId ? 'Mode Puasa Aktif' : 'Fasting Mode Active'}</strong> — ${isId ? 'Jaga hidrasi saat berbuka & latih teknik terkontrol.' : 'Stay hydrated at meal window & train with controlled tempo.'}</div>`;
  }

  const customList = (profile.customPrograms ?? []).map(customProgramToWorkoutProgram);
  const customCardsHtml = customList
    .map(
      (cp) => `
        <div class="focus-list-card" style="cursor:default">
          <img class="focus-thumb-img" src="${escapeHtml(cp.image)}" alt="${escapeHtml(cp.title)}" loading="lazy" />
          <div class="ex-row-body" style="cursor:pointer" data-open-prog="${escapeHtml(cp.id)}">
            <div class="ex-row-title">${escapeHtml(cp.title)}</div>
            <div class="ex-row-meta small muted tabular">
              <span>${cp.durationMins} ${t('mins')}</span>
              <span>&bull;</span>
              <span>${cp.exercises.length} ${t('exercises')}</span>
            </div>
          </div>
          <div class="row">
            <button class="btn btn-sm btn-pill" data-edit-custom="${escapeHtml(cp.id)}">${isId ? 'Ubah' : 'Edit'}</button>
            <button class="btn btn-sm btn-pill btn-primary" data-open-prog="${escapeHtml(cp.id)}">${t('start')}</button>
          </div>
        </div>
      `,
    )
    .join('');

  container.innerHTML = `
    <div class="stack">
      <div class="hw-search-bar">
        <span class="hw-search-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </span>
        <input id="hw-search-input" class="hw-search-input" type="search" placeholder="${escapeHtml(t('search_placeholder'))}" value="" />
      </div>

      ${coachBannerHtml}

      <!-- Pro Daily Wellness & Readiness Quick-Glance Strip -->
      <div class="pro-glance-grid">
        <button id="glance-readiness" class="pro-glance-card">
          <div class="pro-glance-top">
            <span class="pro-glance-kicker">${isId ? 'KESIAPAN' : 'READINESS'}</span>
            <span class="readiness-dot is-${readiness.level}"></span>
          </div>
          <div class="pro-glance-val tabular">${readiness.score}<span class="pro-glance-unit">/100</span></div>
          <div class="pro-glance-sub">${escapeHtml(isId ? readiness.labelId.split(' ')[0] : readiness.labelEn.split(' ')[0])}</div>
        </button>

        <div class="pro-glance-card">
          <div class="pro-glance-top">
            <span class="pro-glance-kicker">${isId ? 'AIR MINUM' : 'WATER'}</span>
            <button id="home-quick-water" class="pro-mini-add" type="button" aria-label="Add 250ml water">+250</button>
          </div>
          <div id="home-water-val" class="pro-glance-val tabular">${(intake.waterMl / 1000).toFixed(2)}<span class="pro-glance-unit">L</span></div>
          <div class="pro-glance-sub tabular">${isId ? 'Target' : 'Goal'} ${(nutTargets.waterMl / 1000).toFixed(1)}L</div>
        </div>

        <button id="glance-protein" class="pro-glance-card">
          <div class="pro-glance-top">
            <span class="pro-glance-kicker">PROTEIN</span>
            <span class="pro-glance-arrow">›</span>
          </div>
          <div class="pro-glance-val tabular">${intake.proteinG}<span class="pro-glance-unit">g</span></div>
          <div class="pro-glance-sub tabular">/ ${nutTargets.proteinG}g ${isId ? 'hari ini' : 'today'}</div>
        </button>
      </div>

      <div class="panel stack-sm">
        <div class="row-between">
          <h2 style="margin:0">${t('weekly_goal')}</h2>
          <span class="tabular" style="font-weight:800;font-size:15px"><span class="accent-text">${completedThisWeek}</span> / ${goalTarget}</span>
        </div>
        <div class="goal-strip">${dayPills}</div>
      </div>

      <div class="hw-hero hw-hero-today tone-cobalt">
        <img class="hw-card-bg" src="./images/hero-saitama.jpg" alt="${isId ? 'Latihan Hari Ini' : "Today's Saitama Training"}" />
        <div class="hw-card-scrim"></div>
        <div class="hw-card-content">
          <div class="row-between">
            <div class="hw-hero-kicker">SAITAMA 2027 &nbsp;|&nbsp; ${escapeHtml(d.phaseName)}${d.planWeek > 0 ? ` &nbsp;|&nbsp; W${d.planWeek}` : ''}</div>
            <button id="home-ai-coach-btn" class="btn btn-sm btn-pill hw-ghost-btn">${t('ai_posture')}</button>
          </div>
          <div>
            <h1 style="margin:0;color:#fff">${escapeHtml(d.title)}</h1>
            <p class="hw-card-sub">${escapeHtml(d.summary)}</p>
          </div>
          <div class="stack-sm">
            <button id="home-start-btn" class="btn btn-primary btn-full">${d.dayType === 'rest' ? t('open_report') : t('start_today')}</button>
            ${
              d.dayType !== 'rest'
                ? `<div class="row-between" style="color:rgba(255,255,255,0.92)">
                    <label class="small" style="display:flex;align-items:center;gap:6px;cursor:pointer">
                      <input id="home-min-toggle" type="checkbox" ${ctx.activeMinimumMode ? 'checked' : ''} />
                      ${t('min_mode')}
                    </label>
                    <button id="home-runs-btn" class="btn btn-sm btn-pill hw-ghost-btn">${t('log_run')}</button>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="row-between">
          <h2 style="margin:0">${t('my_custom_heading')}</h2>
          <button id="btn-create-custom" class="btn btn-sm btn-pill btn-primary">${t('create_custom_btn')}</button>
        </div>
        ${
          customCardsHtml
            ? `<div class="hw-focus-grid">${customCardsHtml}</div>`
            : `<p class="small muted" style="margin:0">${
                isId
                  ? 'Buat jadwal dumbbell / rumah sesuai kebutuhanmu & pasangan. Tersinkron otomatis ke akun.'
                  : 'Build your own dumbbell or home workout tailored to your needs. Auto-synced to your account.'
              }</p>`
        }
      </div>

      <div class="stack-sm">
        <div class="row-between">
          <h2 style="margin:0">${t('challenge_heading')}</h2>
          <button id="btn-more-challenges" class="btn btn-sm btn-pill">${t('more_btn')}</button>
        </div>
        <div id="hw-challenges-list" class="challenge-carousel"></div>
      </div>

      <div class="stack-sm">
        <h2 style="margin:0">${t('body_focus_heading')}</h2>
        <div id="hw-focus-strip" class="scroll-strip">
          ${FOCUS_TABS.map(
            (tab) =>
              `<button class="pill-tab ${tab === selectedFocus ? 'is-active' : ''}" data-focus-tab="${tab}">${tFocus(tab)}</button>`,
          ).join('')}
        </div>
        <div id="hw-focus-list" class="hw-focus-grid"></div>
      </div>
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

    const challenges = WORKOUT_PROGRAMS.filter(
      (p) =>
        p.isChallenge &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.exercises.some((e) => e.name.toLowerCase().includes(q))),
    );

    const focusPrograms = WORKOUT_PROGRAMS.filter(
      (p) =>
        !p.isChallenge &&
        (q
          ? p.title.toLowerCase().includes(q) ||
            (p.bodyFocus ?? '').toLowerCase().includes(q) ||
            p.exercises.some((e) => e.name.toLowerCase().includes(q))
          : p.bodyFocus === selectedFocus ||
            (selectedFocus === 'Back' && p.bodyFocus === 'Shoulder & Back') ||
            (selectedFocus === 'Shoulder' && p.bodyFocus === 'Shoulder & Back')),
    );

    const chHost = container.querySelector<HTMLElement>('#hw-challenges-list');
    if (chHost) {
      chHost.innerHTML =
        challenges.length > 0
          ? challenges
              .map((ch) => {
                const currentDay = profile.challengeProgress?.[ch.id] ?? 1;
                const count = buildStructuredProgramSteps(ch).length;
                return `
                  <div class="hw-challenge-card tone-${ch.cardTone}">
                    <img class="hw-card-bg" src="${escapeHtml(ch.image)}" alt="${escapeHtml(ch.title)}" loading="lazy" />
                    <div class="hw-card-scrim"></div>
                    <div class="hw-card-content">
                      <div>
                        <div class="hw-hero-kicker">${ch.daysTotal} ${isId ? 'HARI' : 'DAYS'} &nbsp;|&nbsp; ${count} ${t('exercises').toUpperCase()}</div>
                        <div class="hw-card-title">${escapeHtml(ch.title)}</div>
                        <div class="hw-card-day">${isId ? 'HARI' : 'DAY'} ${currentDay} <span class="small" style="font-weight:500;opacity:0.85">${currentDay}/${ch.daysTotal}</span></div>
                        <p class="hw-card-sub">${escapeHtml(ch.subtitle)}</p>
                      </div>
                      <button class="hw-card-cta hw-card-cta-full" data-open-prog="${escapeHtml(ch.id)}">${t('start_day')} ${currentDay} &rarr;</button>
                    </div>
                  </div>
                `;
              })
              .join('')
          : `<p class="small muted">${t('no_matches')}</p>`;
      bindProgramLinks(chHost);
    }

    const focusHost = container.querySelector<HTMLElement>('#hw-focus-list');
    if (focusHost) {
      focusHost.innerHTML =
        focusPrograms.length > 0
          ? focusPrograms
              .map((fp) => {
                const steps = buildStructuredProgramSteps(fp);
                const mins = estimateProgramMins(steps);
                return `
                  <button class="focus-list-card" data-open-prog="${escapeHtml(fp.id)}">
                    <img class="focus-thumb-img" src="${escapeHtml(fp.image)}" alt="${escapeHtml(fp.title)}" loading="lazy" />
                    <div class="ex-row-body">
                      <div class="ex-row-title">${escapeHtml(fp.title)}</div>
                      <div class="ex-row-meta small muted tabular">
                        <span>${mins} ${t('mins')}</span>
                        <span>&bull;</span>
                        <span>${steps.length} ${t('exercises')}</span>
                        ${renderLevelBars(fp.level)}
                      </div>
                    </div>
                    <span class="row-chevron" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </span>
                  </button>
                `;
              })
              .join('')
          : `<p class="small muted">${t('no_matches')}</p>`;
      bindProgramLinks(focusHost);
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-focus-tab]')) {
      const active = btn.dataset['focusTab'] === selectedFocus && !q;
      btn.classList.toggle('is-active', active);
    }
  };

  // Glance bar quick actions
  container.querySelector('#glance-readiness')?.addEventListener('click', () => ctx.navigate('nutrition'));
  container.querySelector('#glance-protein')?.addEventListener('click', () => ctx.navigate('nutrition'));
  container.querySelector('#home-quick-water')?.addEventListener('click', async () => {
    const cur = ctx.wellnessLogs[todayISO] ?? {
      dateISO: todayISO,
      waterMl: 0,
      meals: [],
      updatedAtISO: new Date().toISOString(),
    };
    const nextWater = Math.min(8000, (cur.waterMl ?? 0) + 250);
    await ctx.store.saveWellness({ ...cur, waterMl: nextWater, updatedAtISO: new Date().toISOString() });
    await ctx.refreshState(true);
    const valEl = container.querySelector('#home-water-val');
    if (valEl) valEl.innerHTML = `${(nextWater / 1000).toFixed(2)}<span class="pro-glance-unit">L</span>`;
  });

  bindProgramLinks(container);
  for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-edit-custom]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset['editCustom'];
      if (id) ctx.openBuilder(id);
    });
  }

  const searchInput = container.querySelector<HTMLInputElement>('#hw-search-input');
  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderDynamicLists();
  });

  container.querySelector('#home-start-btn')?.addEventListener('click', () => {
    if (d.dayType === 'rest') ctx.navigate('report');
    else if (d.run) ctx.navigate('runs');
    else ctx.navigate('session');
  });
  container.querySelector('#home-ai-coach-btn')?.addEventListener('click', () => ctx.navigate('practice'));
  container.querySelector('#home-runs-btn')?.addEventListener('click', () => ctx.navigate('runs'));
  container.querySelector('#btn-more-challenges')?.addEventListener('click', () => ctx.navigate('discover'));
  container.querySelector('#btn-create-custom')?.addEventListener('click', () => ctx.openBuilder());

  container.querySelector('#home-min-toggle')?.addEventListener('change', (e) => {
    ctx.setActiveMinimumMode((e.currentTarget as HTMLInputElement).checked);
  });

  for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-focus-tab]')) {
    btn.addEventListener('click', () => {
      selectedFocus = btn.dataset['focusTab'] as BodyFocusArea;
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      renderDynamicLists();
    });
  }

  renderDynamicLists();
}
