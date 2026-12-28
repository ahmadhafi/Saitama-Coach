import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import {
  WORKOUT_PROGRAMS,
  type BodyFocusArea,
} from '../../domain/workouts';
import type { AppContext } from '../context';

const FOCUS_TABS: ReadonlyArray<BodyFocusArea> = [
  'Abs',
  'Arm',
  'Forearm',
  'Chest',
  'Leg',
  'Shoulder & Back',
  'Full Body',
];
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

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

  const paint = () => {
    const { prescribedToday: d, dayLogs, profile, todayISO } = ctx;
    const mondayISO = getMondayOfWeekISO(todayISO);
    const goalTarget = profile.weeklyGoalDays ?? 5;

    // 7-day circular goal strip (Mon..Sun)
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
          <span class="goal-day-letter">${DAY_LETTERS[i]}</span>
          <div class="goal-day-circle ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''}">${dayNum}</div>
        </div>
      `;
    }).join('');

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
            p.exercises.some((e) => e.name.toLowerCase().includes(q))
          : p.bodyFocus === selectedFocus),
    );

    const challengeCardsHtml = challenges
      .map((ch) => {
        const currentDay = profile.challengeProgress?.[ch.id] ?? 1;
        return `
          <div class="hw-challenge-card tone-${ch.cardTone}">
            <img class="hw-card-bg" src="${ch.image}" alt="${ch.title}" loading="lazy" />
            <div class="hw-card-scrim"></div>
            <div class="hw-card-content">
              <div>
                <div class="hw-hero-kicker">${ch.daysTotal} DAYS &nbsp;|&nbsp; ${ch.equipment}</div>
                <div class="hw-card-title">${ch.title}</div>
                <div class="hw-card-day">DAY ${currentDay} <span class="small" style="font-weight:500;opacity:0.85">${currentDay}/${ch.daysTotal}</span></div>
                <p class="hw-card-sub">${ch.subtitle}</p>
              </div>
              <button class="hw-card-cta hw-card-cta-full" data-open-prog="${ch.id}">START DAY ${currentDay} &rarr;</button>
            </div>
          </div>
        `;
      })
      .join('');

    const focusCardsHtml =
      focusPrograms.length > 0
        ? focusPrograms
            .map(
              (fp) => `
              <button class="focus-list-card" data-open-prog="${fp.id}">
                <img class="focus-thumb-img" src="${fp.image}" alt="${fp.title}" loading="lazy" />
                <div class="ex-row-body">
                  <div class="ex-row-title">${fp.title}</div>
                  <div class="ex-row-meta small muted tabular">
                    <span>${fp.durationMins} mins</span>
                    <span>&bull;</span>
                    <span>${fp.exercises.length} Exercises</span>
                    ${renderLevelBars(fp.level)}
                  </div>
                </div>
                <span class="row-chevron" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </span>
              </button>
            `,
            )
            .join('')
        : `<p class="small muted">No matching workouts found.</p>`;

    container.innerHTML = `
      <div class="stack">
        <div class="hw-search-bar">
          <span class="hw-search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </span>
          <input id="hw-search-input" class="hw-search-input" type="search" placeholder="Search workouts, challenges, exercises" value="${searchQuery.replace(/"/g, '&quot;')}" />
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">Weekly Goal</h2>
            <span class="tabular" style="font-weight:800;font-size:15px"><span class="accent-text">${completedThisWeek}</span> / ${goalTarget}</span>
          </div>
          <div class="goal-strip">${dayPills}</div>
        </div>

        <div class="hw-hero hw-hero-today tone-cobalt">
          <img class="hw-card-bg" src="./images/hero-saitama.jpg" alt="Today's Saitama Training" />
          <div class="hw-card-scrim"></div>
          <div class="hw-card-content">
            <div class="row-between">
              <div class="hw-hero-kicker">SAITAMA 2027 &nbsp;|&nbsp; ${d.phaseName}${d.planWeek > 0 ? ` &nbsp;|&nbsp; W${d.planWeek}` : ''}</div>
              <button id="home-ai-coach-btn" class="btn btn-sm btn-pill hw-ghost-btn">AI Posture</button>
            </div>
            <div>
              <h1 style="margin:0;color:#fff">${d.title}</h1>
              <p class="hw-card-sub">${d.summary}</p>
            </div>
            <div class="stack-sm">
              <button id="home-start-btn" class="btn btn-primary btn-full">${d.dayType === 'rest' ? 'Open Report' : 'Start Today\'s Session'}</button>
              ${
                d.dayType !== 'rest'
                  ? `<div class="row-between" style="color:rgba(255,255,255,0.92)">
                      <label class="small" style="display:flex;align-items:center;gap:6px;cursor:pointer">
                        <input id="home-min-toggle" type="checkbox" ${ctx.activeMinimumMode ? 'checked' : ''} />
                        10-min minimum mode
                      </label>
                      <button id="home-runs-btn" class="btn btn-sm btn-pill hw-ghost-btn">Log Run / GPX</button>
                    </div>`
                  : ''
              }
            </div>
          </div>
        </div>

        <div class="stack-sm">
          <div class="row-between">
            <h2 style="margin:0">Challenge</h2>
            <button id="btn-more-challenges" class="btn btn-sm btn-pill">More &gt;</button>
          </div>
          <div class="challenge-carousel">
            ${challengeCardsHtml || '<p class="small muted">No matching challenges.</p>'}
          </div>
        </div>

        <div class="stack-sm">
          <h2 style="margin:0">Body Focus</h2>
          <div class="scroll-strip">
            ${FOCUS_TABS.map(
              (tab) =>
                `<button class="pill-tab ${tab === selectedFocus && !q ? 'is-active' : ''}" data-focus-tab="${tab}">${tab}</button>`,
            ).join('')}
          </div>
          <div class="stack-sm">
            ${focusCardsHtml}
          </div>
        </div>
      </div>
    `;

    const searchInput = container.querySelector<HTMLInputElement>('#hw-search-input');
    searchInput?.addEventListener('input', () => {
      searchQuery = searchInput.value;
      const pos = searchInput.selectionStart ?? searchQuery.length;
      paint();
      const nextInput = container.querySelector<HTMLInputElement>('#hw-search-input');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });

    container.querySelector('#home-start-btn')?.addEventListener('click', () => {
      if (d.dayType === 'rest') ctx.navigate('report');
      else if (d.run) ctx.navigate('runs');
      else ctx.navigate('session');
    });

    container.querySelector('#home-ai-coach-btn')?.addEventListener('click', () => {
      ctx.navigate('practice');
    });

    container.querySelector('#home-runs-btn')?.addEventListener('click', () => {
      ctx.navigate('runs');
    });

    container.querySelector('#btn-more-challenges')?.addEventListener('click', () => {
      ctx.navigate('discover');
    });

    container.querySelector('#home-min-toggle')?.addEventListener('change', (e) => {
      ctx.setActiveMinimumMode((e.currentTarget as HTMLInputElement).checked);
      paint();
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-focus-tab]')) {
      btn.addEventListener('click', () => {
        selectedFocus = btn.dataset['focusTab'] as BodyFocusArea;
        searchQuery = '';
        paint();
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-open-prog]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['openProg'];
        if (id) ctx.openProgram(id);
      });
    }
  };

  paint();
}
