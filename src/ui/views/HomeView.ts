import { computeDailyReadiness, shouldRecommendDeload } from '../../domain/gymScience';
import { computeNutritionTargets, summarizeDailyIntake } from '../../domain/nutrition';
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

const CHALLENGE_THEMES = [
  'hw-ch-teal',
  'hw-ch-flame',
  'hw-ch-cobalt',
  'hw-ch-emerald',
] as const;

type QuickFilterKey = 'all' | 'short' | 'muscle' | 'fatburn' | 'no_equip' | 'dumbbell' | 'aerobic';
type PopularGoalTab = 'muscle' | 'fatburn' | 'keepfit';

const BOLT_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>`;

function renderLightningLevel(level: 1 | 2 | 3): string {
  return `
    <span class="hw-bolts" aria-label="Level ${level} of 3">
      <span class="hw-bolt ${level >= 1 ? 'is-on' : ''}">${BOLT_SVG}</span>
      <span class="hw-bolt ${level >= 2 ? 'is-on' : ''}">${BOLT_SVG}</span>
      <span class="hw-bolt ${level >= 3 ? 'is-on' : ''}">${BOLT_SVG}</span>
    </span>
  `;
}

function formatLevel(level: 1 | 2 | 3, isId: boolean): string {
  if (level === 1) return isId ? 'Pemula' : 'Beginner';
  if (level === 2) return isId ? 'Menengah' : 'Intermediate';
  return isId ? 'Lanjutan' : 'Advanced';
}

function isDumbbellProgram(p: WorkoutProgram): boolean {
  const txt = `${p.title} ${p.subtitle} ${p.exercises.map((e) => e.name).join(' ')}`.toLowerCase();
  return txt.includes('dumbbell') || txt.includes('goblet') || txt.includes('rdl') || txt.includes('curl');
}

export function renderHomeView(container: HTMLElement, ctx: AppContext): void {
  let selectedFocus: BodyFocusArea = 'Abs';
  let activeQuickFilter: QuickFilterKey = 'all';
  let activeGoalTab: PopularGoalTab = 'muscle';
  let searchQuery = '';

  const lang = getLang();
  const isId = lang === 'id';
  const { dayLogs, profile, todayISO } = ctx;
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
      <div class="hw2-day-item">
        <div class="hw2-day-circle ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''}">${done ? '✓' : dayNum}</div>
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

  let advisoryText = '';
  if (profile.recoveryMode === 'low_impact_cycle') {
    advisoryText = isId ? '🌸 Mode Ramah Siklus aktif — pilih Aerobik ringan atau Peregangan' : '🌸 Low-Impact Cycle mode active — gentle Aerobic or Mobility';
  } else if (deloadDue) {
    advisoryText = isId ? '🛡️ Saran Deload: turunkan beban 25% minggu ini agar otot pulih optimal' : '🛡️ Deload Tip: drop load 25% this week for full recovery';
  } else if ((profile.fastingMode ?? 'none') !== 'none') {
    advisoryText = isId ? '🌙 Mode Puasa aktif — jaga hidrasi saat jendela makan' : '🌙 Fasting mode active — prioritize hydration in eating window';
  }

  const customList = (profile.customPrograms ?? []).map(customProgramToWorkoutProgram);
  const justForYouProgs = WORKOUT_PROGRAMS.filter(
    (p) => !p.isChallenge && ['arm_beginner', 'aerobic_beginner', 'glutes_beginner', 'chest_beginner'].includes(p.id),
  );
  const stretchProgs = WORKOUT_PROGRAMS.filter(
    (p) => !p.isChallenge && (p.bodyFocus === 'Mobility' || p.id.includes('mobility') || p.id.includes('stretch') || p.bodyFocus === 'Aerobic'),
  ).slice(0, 4);

  const quickTags: Array<{ id: QuickFilterKey; icon: string; label: string }> = [
    { id: 'short', icon: '⏱', label: isId ? '4-12 mnt' : '4-12 min' },
    { id: 'muscle', icon: '💪', label: isId ? 'Bangun Otot' : 'Build Muscle' },
    { id: 'fatburn', icon: '🔥', label: isId ? 'Bakar Lemak' : 'Fat Burn' },
    { id: 'no_equip', icon: '🏠', label: isId ? 'Tanpa Alat' : 'No Equip' },
    { id: 'dumbbell', icon: '🏋️', label: 'Dumbbell' },
    { id: 'aerobic', icon: '💃', label: isId ? 'Aerobik' : 'Aerobic' },
  ];

  container.innerHTML = `
    <div class="hw2-home">
      <!-- 1. Clean Pill Search Bar -->
      <div class="hw2-search-wrap">
        <span class="hw2-search-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </span>
        <input id="hw-search-input" class="hw2-search-input" type="search" placeholder="${escapeHtml(isId ? 'Cari latihan, otot, dumbbell, aerobik...' : 'Search workouts, muscles, dumbbell...')}" value="" />
      </div>

      ${advisoryText ? `<div class="hw2-advisory-pill">${advisoryText}</div>` : ''}

      <!-- 2. Weekly Goal Card -->
      <section class="hw2-card hw2-goal-card">
        <div class="hw2-card-head">
          <h2 class="hw2-card-title">${t('weekly_goal')}</h2>
          <button id="btn-edit-weekly-goal" class="hw2-goal-edit tabular" type="button" title="${isId ? 'Ubah target hari per minggu' : 'Edit weekly target'}">
            <span class="hw2-goal-num">${completedThisWeek}</span><span class="muted">/${goalTarget}</span>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin-left:3px;opacity:0.65"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
        </div>
        <div class="hw2-day-row">${dayPills}</div>
      </section>

      <!-- 3. Challenge Horizontal Carousel -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${t('challenge_heading')}</h2>
          <button id="btn-more-challenges" class="hw2-more-link" type="button">${isId ? 'Lainnya' : 'More'} ›</button>
        </div>
        <div id="hw-challenges-list" class="hw2-ch-carousel"></div>
      </section>

      <!-- 4. Body Focus Section (Tabs + 3-Level List + 2-Row Quick Filter Tags) -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${t('body_focus_heading')}</h2>
        </div>
        <div id="hw-focus-strip" class="hw2-pill-strip">
          ${FOCUS_TABS.map(
            (tab) =>
              `<button class="hw2-focus-pill ${tab === selectedFocus ? 'is-active' : ''}" type="button" data-focus-tab="${tab}">${tFocus(tab)}</button>`,
          ).join('')}
        </div>
        <div id="hw-focus-list" class="hw2-focus-stack"></div>

        <div id="hw-quick-tags" class="hw2-quick-tags">
          ${quickTags
            .map(
              (tag) =>
                `<button class="hw2-qtag" type="button" data-qtag="${tag.id}"><span>${tag.icon}</span> ${escapeHtml(tag.label)}</button>`,
            )
            .join('')}
        </div>
      </section>

      <!-- 5. Custom Workout Gradient Banner -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${isId ? 'Latihan Kustom' : 'Custom Workout'}</h2>
        </div>
        <div class="hw2-custom-banner" id="btn-create-custom" role="button" tabindex="0">
          <div class="hw2-custom-copy">
            <div class="hw2-custom-title">${isId ? 'BUAT LATIHAN\nSENDIRI' : 'CREATE\nYOUR OWN'}</div>
            <span class="hw2-white-pill">${isId ? 'MULAI' : 'GO'}</span>
          </div>
          <div class="hw2-custom-art" aria-hidden="true">
            <div class="hw2-glass-badge">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </div>
          </div>
        </div>
        ${
          customList.length > 0
            ? `<div class="hw2-card hw2-list-card" style="margin-top:10px">
                ${customList
                  .map(
                    (cp) => `
                  <div class="hw2-prog-row">
                    <img class="hw2-prog-thumb" src="${escapeHtml(cp.image)}" alt="${escapeHtml(cp.title)}" loading="lazy" data-open-prog="${escapeHtml(cp.id)}" />
                    <div class="hw2-prog-info" data-open-prog="${escapeHtml(cp.id)}">
                      <div class="hw2-prog-title">${escapeHtml(cp.title)}</div>
                      <div class="hw2-prog-meta tabular">${cp.durationMins} ${t('mins')} • ${cp.exercises.length} ${t('exercises')}</div>
                    </div>
                    <button class="hw2-circle-go" type="button" data-edit-custom="${escapeHtml(cp.id)}" aria-label="Edit">✎</button>
                  </div>`,
                  )
                  .join('')}
              </div>`
            : ''
        }
      </section>

      <!-- 6. Saitama Signature Recommended Daily Fuel & Readiness Banner -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${isId ? 'Rekomendasi Hari Ini' : 'Recommended'}</h2>
          <button id="btn-open-nutrition" class="hw2-more-link" type="button">${isId ? 'Nutrisi' : 'Nutrition'} ›</button>
        </div>
        <div class="hw2-fuel-banner">
          <div class="hw2-fuel-top">
            <div>
              <div class="hw2-fuel-title">${isId ? 'KESIAPAN & NUTRISI' : 'DAILY READINESS'}</div>
              <div class="hw2-fuel-sub tabular">
                ${isId ? 'Skor' : 'Score'} <strong>${readiness.score}/100</strong> •
                <span id="home-water-val">${(intake.waterMl / 1000).toFixed(2)}L</span>/${(nutTargets.waterMl / 1000).toFixed(1)}L •
                Protein <strong>${intake.proteinG}g</strong>/${nutTargets.proteinG}g
              </div>
            </div>
          </div>
          <div class="hw2-fuel-actions">
            <button id="home-quick-water" class="hw2-white-pill" type="button">+250 ml 💧</button>
            <button id="glance-protein" class="hw2-translucent-pill" type="button">${isId ? 'Catat Makan ›' : 'Log Meal ›'}</button>
          </div>
        </div>
      </section>

      <!-- 7. Just For You (2-Row Horizontal Cards) -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${isId ? 'Khusus Untukmu' : 'Just For You'}</h2>
          <button class="hw2-more-link" type="button" data-go-discover="1">${isId ? 'Lainnya' : 'More'} ›</button>
        </div>
        <div class="hw2-jfy-scroll">
          ${justForYouProgs
            .map((p) => {
              const steps = buildStructuredProgramSteps(p);
              const mins = estimateProgramMins(steps);
              return `
                <button class="hw2-jfy-card" type="button" data-open-prog="${escapeHtml(p.id)}">
                  <img class="hw2-jfy-thumb" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                  <div class="hw2-jfy-body">
                    <div class="hw2-prog-title">${escapeHtml(p.title)}</div>
                    <div class="hw2-prog-meta tabular">${mins} ${t('mins')} • ${escapeHtml(formatLevel(p.level, isId))}</div>
                  </div>
                </button>`;
            })
            .join('')}
        </div>
      </section>

      <!-- 8. Stretch & Warm Up (Horizontal Photo Overlay Cards) -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${isId ? 'Peregangan & Pemanasan' : 'Stretch & Warm Up'}</h2>
          <button class="hw2-more-link" type="button" data-go-discover="1">${isId ? 'Lainnya' : 'More'} ›</button>
        </div>
        <div class="hw2-stretch-scroll">
          ${stretchProgs
            .map(
              (p) => `
              <button class="hw2-stretch-card" type="button" data-open-prog="${escapeHtml(p.id)}">
                <img class="hw2-stretch-img" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                <div class="hw2-stretch-scrim"></div>
                <span class="hw2-stretch-title">${escapeHtml(p.title)}</span>
              </button>`,
            )
            .join('')}
        </div>
      </section>

      <!-- 9. Popular Goals (Tabbed White Card Stack with Circular Arrow Buttons) -->
      <section class="hw2-section">
        <div class="hw2-sec-head">
          <h2 class="hw2-sec-title">${isId ? 'Tujuan Populer' : 'Popular Goals'}</h2>
        </div>
        <div id="hw-goal-tabs" class="hw2-pill-strip">
          <button class="hw2-focus-pill is-active" type="button" data-gtab="muscle">${isId ? 'Bangun Otot' : 'Build Muscle'}</button>
          <button class="hw2-focus-pill" type="button" data-gtab="fatburn">${isId ? 'Bakar Lemak' : 'Burn Fat'}</button>
          <button class="hw2-focus-pill" type="button" data-gtab="keepfit">${isId ? 'Tetap Bugar' : 'Keep Fit'}</button>
        </div>
        <div id="hw-goal-list" class="hw2-card hw2-list-card"></div>
      </section>

      <!-- 10. Explore More Dark Photographic Banner -->
      <section class="hw2-explore-banner" data-go-discover="1" role="button" tabindex="0">
        <img class="hw2-explore-bg" src="./images/hero-saitama.jpg" alt="" loading="lazy" />
        <div class="hw2-explore-scrim"></div>
        <div class="hw2-explore-inner">
          <div class="hw2-explore-title">${isId ? 'Jelajahi lebih banyak\nlatihan rumahan' : 'Explore more\nworkouts'}</div>
          <span class="hw2-white-pill">${isId ? 'Buka' : 'Go'}</span>
        </div>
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

    // 1) Challenges Carousel
    const challenges = WORKOUT_PROGRAMS.filter(
      (p) =>
        p.isChallenge &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.exercises.some((e) => e.name.toLowerCase().includes(q))),
    );
    const chEl = container.querySelector<HTMLElement>('#hw-challenges-list');
    if (chEl) {
      chEl.innerHTML =
        challenges.length === 0
          ? `<div class="hw2-card small muted" style="padding:16px">${isId ? 'Tidak ada tantangan yang cocok.' : 'No matching challenges.'}</div>`
          : challenges
              .map((p, idx) => {
                const dayNum = Math.min(p.daysTotal, Math.max(1, profile.challengeProgress?.[p.id] ?? 1));
                const doneDays = Math.max(0, dayNum - 1);
                const pct = Math.min(100, Math.round((doneDays / Math.max(1, p.daysTotal)) * 100));
                const themeCls = CHALLENGE_THEMES[idx % CHALLENGE_THEMES.length];
                return `
                  <article class="hw2-ch-card ${themeCls}">
                    <img class="hw2-ch-photo" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                    <div class="hw2-ch-grad"></div>
                    <div class="hw2-ch-content">
                      <div class="hw2-ch-kicker">${p.daysTotal} ${isId ? 'HARI' : 'DAYS'} • ${escapeHtml(p.title)}</div>
                      <div class="hw2-ch-day">${isId ? 'HARI' : 'DAY'} ${dayNum}</div>
                      <div class="hw2-ch-prog-row">
                        <span class="tabular">${doneDays}/${p.daysTotal}</span>
                        <span class="hw2-ch-bar"><span class="hw2-ch-bar-fill" style="width:${Math.max(4, pct)}%"></span></span>
                      </div>
                      <button class="hw2-ch-cta" type="button" data-open-prog="${escapeHtml(p.id)}">
                        <span>${isId ? `MULAI HARI ${dayNum}` : `START DAY ${dayNum}`}</span>
                        <span class="hw2-ch-play">▸</span>
                      </button>
                    </div>
                  </article>
                `;
              })
              .join('');
      bindProgramLinks(chEl);
    }

    // 2) Body Focus List (respecting search query + quick filter tags + selected focus tab)
    const nonChallenges = WORKOUT_PROGRAMS.filter((p) => !p.isChallenge);
    let focusPrograms: WorkoutProgram[];
    if (q) {
      focusPrograms = nonChallenges.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.bodyFocus ?? '').toLowerCase().includes(q) ||
          p.exercises.some((e) => e.name.toLowerCase().includes(q)),
      );
    } else if (activeQuickFilter !== 'all') {
      focusPrograms = nonChallenges.filter((p) => {
        if (activeQuickFilter === 'short') return estimateProgramMins(buildStructuredProgramSteps(p)) <= 14;
        if (activeQuickFilter === 'muscle') return ['Arm', 'Chest', 'Back', 'Shoulder', 'Shoulder & Back', 'Forearm', 'Leg'].includes(p.bodyFocus ?? '');
        if (activeQuickFilter === 'fatburn') return p.bodyFocus === 'Fat Burn' || p.bodyFocus === 'Aerobic' || p.bodyFocus === 'Full Body';
        if (activeQuickFilter === 'no_equip') return !isDumbbellProgram(p);
        if (activeQuickFilter === 'dumbbell') return isDumbbellProgram(p);
        if (activeQuickFilter === 'aerobic') return p.bodyFocus === 'Aerobic';
        return true;
      }).slice(0, 6);
    } else {
      focusPrograms = nonChallenges.filter(
        (p) =>
          p.bodyFocus === selectedFocus ||
          (selectedFocus === 'Back' && p.bodyFocus === 'Shoulder & Back') ||
          (selectedFocus === 'Shoulder' && p.bodyFocus === 'Shoulder & Back'),
      );
    }

    const focusEl = container.querySelector<HTMLElement>('#hw-focus-list');
    if (focusEl) {
      focusEl.innerHTML =
        focusPrograms.length === 0
          ? `<div class="hw2-card small muted" style="padding:16px">${isId ? 'Tidak ada latihan yang cocok.' : 'No matching workouts.'}</div>`
          : `<div class="hw2-card hw2-list-card">${focusPrograms
              .map((p) => {
                const steps = buildStructuredProgramSteps(p);
                const mins = estimateProgramMins(steps);
                return `
                  <button class="hw2-prog-row" type="button" data-open-prog="${escapeHtml(p.id)}">
                    <img class="hw2-prog-thumb" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                    <div class="hw2-prog-info">
                      <div class="hw2-prog-title">${escapeHtml(p.title)}</div>
                      <div class="hw2-prog-meta tabular">${mins} ${t('mins')} • ${steps.length} ${t('exercises')}</div>
                      ${renderLightningLevel(p.level)}
                    </div>
                  </button>
                `;
              })
              .join('')}</div>`;
      bindProgramLinks(focusEl);
    }
  };

  const renderPopularGoals = () => {
    const listEl = container.querySelector<HTMLElement>('#hw-goal-list');
    if (!listEl) return;
    const nonCh = WORKOUT_PROGRAMS.filter((p) => !p.isChallenge);
    const items =
      activeGoalTab === 'muscle'
        ? nonCh.filter((p) => ['leg_advanced', 'abs_intermediate', 'arm_intermediate', 'chest_intermediate'].includes(p.id)).slice(0, 3)
        : activeGoalTab === 'fatburn'
          ? nonCh.filter((p) => p.bodyFocus === 'Fat Burn' || p.bodyFocus === 'Aerobic').slice(0, 3)
          : nonCh.filter((p) => p.bodyFocus === 'Full Body' || p.bodyFocus === 'Mobility' || p.bodyFocus === 'Glutes').slice(0, 3);

    listEl.innerHTML =
      items
        .map((p) => {
          const steps = buildStructuredProgramSteps(p);
          const mins = estimateProgramMins(steps);
          return `
            <button class="hw2-prog-row" type="button" data-open-prog="${escapeHtml(p.id)}">
              <img class="hw2-prog-thumb" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
              <div class="hw2-prog-info">
                <div class="hw2-prog-title">${escapeHtml(p.title)}</div>
                <div class="hw2-prog-meta tabular">${mins} ${t('mins')} • ${escapeHtml(formatLevel(p.level, isId))}</div>
              </div>
              <span class="hw2-circle-go" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span>
            </button>
          `;
        })
        .join('') +
      `<button class="hw2-card-foot-more" type="button" data-go-discover="1">${isId ? 'Selengkapnya' : 'More'} ›</button>`;
    bindProgramLinks(listEl);
    for (const b of listEl.querySelectorAll('[data-go-discover]')) {
      b.addEventListener('click', () => ctx.navigate('discover'));
    }
  };

  renderDynamicLists();
  renderPopularGoals();
  bindProgramLinks(container);

  // Interactive bindings
  container.querySelector<HTMLInputElement>('#hw-search-input')?.addEventListener('input', (ev) => {
    searchQuery = (ev.target as HTMLInputElement).value;
    renderDynamicLists();
  });

  container.querySelector('#btn-edit-weekly-goal')?.addEventListener('click', async () => {
    const nextGoal = goalTarget >= 7 ? 3 : goalTarget + 1;
    const nextProfile = { ...ctx.profile, weeklyGoalDays: nextGoal };
    await ctx.store.saveProfile(nextProfile);
    await ctx.refreshState(true);
    renderHomeView(container, ctx);
  });

  container.querySelector('#btn-create-custom')?.addEventListener('click', () => {
    ctx.openBuilder();
  });
  for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-edit-custom]')) {
    btn.addEventListener('click', () => {
      const cid = btn.dataset['editCustom'];
      if (cid) ctx.openBuilder(cid);
    });
  }

  container.querySelector('#btn-more-challenges')?.addEventListener('click', () => ctx.navigate('discover'));
  container.querySelector('#btn-open-nutrition')?.addEventListener('click', () => ctx.navigate('nutrition'));
  container.querySelector('#glance-protein')?.addEventListener('click', () => ctx.navigate('nutrition'));
  for (const el of container.querySelectorAll<HTMLElement>('[data-go-discover]')) {
    el.addEventListener('click', () => ctx.navigate('discover'));
  }

  container.querySelector('#home-quick-water')?.addEventListener('click', async () => {
    const existing = ctx.wellnessLogs[todayISO] ?? {
      dateISO: todayISO,
      waterMl: 0,
      meals: [],
      updatedAtISO: new Date().toISOString(),
    };
    const next = {
      ...existing,
      waterMl: Math.min(8000, existing.waterMl + 250),
      updatedAtISO: new Date().toISOString(),
    };
    await ctx.store.saveWellness(next);
    ctx.wellnessLogs[todayISO] = next;
    const waterEl = container.querySelector('#home-water-val');
    if (waterEl) waterEl.textContent = `${(next.waterMl / 1000).toFixed(2)}L`;
    void ctx.refreshState(true);
  });

  for (const tabBtn of container.querySelectorAll<HTMLButtonElement>('[data-focus-tab]')) {
    tabBtn.addEventListener('click', () => {
      const next = tabBtn.dataset['focusTab'] as BodyFocusArea | undefined;
      if (!next) return;
      selectedFocus = next;
      activeQuickFilter = 'all';
      for (const b of container.querySelectorAll('[data-focus-tab]')) {
        b.classList.toggle('is-active', b === tabBtn);
      }
      for (const qbtn of container.querySelectorAll('[data-qtag]')) {
        qbtn.classList.remove('is-active');
      }
      renderDynamicLists();
    });
  }

  for (const qBtn of container.querySelectorAll<HTMLButtonElement>('[data-qtag]')) {
    qBtn.addEventListener('click', () => {
      const key = qBtn.dataset['qtag'] as QuickFilterKey | undefined;
      if (!key) return;
      activeQuickFilter = activeQuickFilter === key ? 'all' : key;
      for (const b of container.querySelectorAll('[data-qtag]')) {
        b.classList.toggle('is-active', b.getAttribute('data-qtag') === activeQuickFilter);
      }
      renderDynamicLists();
    });
  }

  for (const gBtn of container.querySelectorAll<HTMLButtonElement>('[data-gtab]')) {
    gBtn.addEventListener('click', () => {
      const tab = gBtn.dataset['gtab'] as PopularGoalTab | undefined;
      if (!tab) return;
      activeGoalTab = tab;
      for (const b of container.querySelectorAll('[data-gtab]')) {
        b.classList.toggle('is-active', b === gBtn);
      }
      renderPopularGoals();
    });
  }
}
