import { addDaysISO, getMondayOfWeekISO } from '../../domain/schedule';
import {
  WORKOUT_PROGRAMS,
  type BodyFocusArea,
} from '../../domain/workouts';
import type { AppContext } from '../context';

const FOCUS_TABS: ReadonlyArray<BodyFocusArea> = ['Abs', 'Arm', 'Chest', 'Leg', 'Full Body'];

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
            <div>
              <div class="hw-hero-kicker">${ch.daysTotal} DAYS &nbsp;|&nbsp; ${ch.equipment}</div>
              <div class="hw-card-title">${ch.title}</div>
              <div class="hw-card-day">DAY ${currentDay} <span class="small" style="font-weight:500;opacity:0.85">${currentDay}/${ch.daysTotal}</span></div>
              <p class="small" style="margin:6px 0 0;opacity:0.9">${ch.subtitle}</p>
            </div>
            <button class="hw-card-cta" data-open-prog="${ch.id}">START DAY ${currentDay} &rarr;</button>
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
                <div class="focus-thumb tone-${fp.cardTone}">${fp.bodyFocus?.slice(0, 3).toUpperCase() ?? 'FIT'}</div>
                <div class="ex-row-body">
                  <div class="ex-row-title">${fp.title}</div>
                  <div class="small muted tabular">${fp.durationMins} mins &nbsp;&bull;&nbsp; ${fp.exercises.length} Exercises &nbsp;&bull;&nbsp; Level ${fp.level}/3</div>
                </div>
                <span class="small accent-text" style="font-weight:700">Open</span>
              </button>
            `,
            )
            .join('')
        : `<p class="small muted">No matching workouts found.</p>`;

    container.innerHTML = `
      <div class="stack">
        <div class="search-wrap">
          <input id="hw-search-input" class="input" type="search" placeholder="Search workouts, challenges, exercises..." value="${searchQuery.replace(/"/g, '&quot;')}" />
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">Weekly Goal</h2>
            <span class="tabular" style="font-weight:700"><span class="accent-text">${completedThisWeek}</span> / ${goalTarget}</span>
          </div>
          <div class="goal-strip">${dayPills}</div>
        </div>

        <div class="panel home-primary-card">
          <div class="row-between">
            <div class="kicker" style="margin:0">SAITAMA 2027 &nbsp;|&nbsp; ${d.phaseName}${d.planWeek > 0 ? ` &nbsp;|&nbsp; W${d.planWeek}` : ''}</div>
            <button id="home-ai-coach-btn" class="btn btn-sm">AI Form Coach</button>
          </div>
          <h1 style="margin-top:6px">${d.title}</h1>
          <p class="small muted" style="margin-bottom:12px">${d.summary}</p>
          <button id="home-start-btn" class="btn btn-primary btn-full">${d.dayType === 'rest' ? 'Open Report' : 'Start Today\'s Session'}</button>
          ${
            d.dayType !== 'rest'
              ? `<div class="row-between" style="margin-top:10px">
                  <label class="small" style="display:flex;align-items:center;gap:6px;cursor:pointer">
                    <input id="home-min-toggle" type="checkbox" ${ctx.activeMinimumMode ? 'checked' : ''} />
                    10-minute minimum session
                  </label>
                  <button id="home-runs-btn" class="btn btn-sm">Log Run / GPX</button>
                </div>`
              : ''
          }
        </div>

        <div class="stack-sm">
          <div class="row-between">
            <h2 style="margin:0">Challenge</h2>
            <button id="btn-more-challenges" class="btn btn-sm">More &gt;</button>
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
                `<button class="btn btn-sm ${tab === selectedFocus && !q ? 'btn-active' : ''}" data-focus-tab="${tab}">${tab}</button>`,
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
