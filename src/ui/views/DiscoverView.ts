import {
  WORKOUT_PROGRAMS,
  type ChallengeCategory,
} from '../../domain/workouts';
import type { AppContext } from '../context';
import { renderPlanView } from './PlanView';
import { PracticeViewController } from './PracticeView';
import { renderRunsView } from './RunsView';

const CATEGORIES: ReadonlyArray<ChallengeCategory> = [
  'All',
  'Build Muscle',
  'Lose Weight',
  'Full Body',
];

export type DiscoverSubTab = 'challenges' | 'ai_coach' | 'plan' | 'runs';

export class DiscoverViewController {
  private subTab: DiscoverSubTab = 'challenges';
  private category: ChallengeCategory = 'All';
  private practiceCtrl = new PracticeViewController();

  dispose(): void {
    this.practiceCtrl.dispose();
  }

  render(container: HTMLElement, ctx: AppContext, initialTab?: DiscoverSubTab): void {
    if (initialTab) this.subTab = initialTab;
    this.dispose();

    const subNavHtml = `
      <div class="panel stack-sm">
        <div class="kicker">Discover Programs & Tools</div>
        <div class="scroll-strip">
          <button class="pill-tab ${this.subTab === 'challenges' ? 'is-active' : ''}" data-disc-tab="challenges">Challenges</button>
          <button class="pill-tab ${this.subTab === 'ai_coach' ? 'is-active' : ''}" data-disc-tab="ai_coach">AI Form Coach</button>
          <button class="pill-tab ${this.subTab === 'plan' ? 'is-active' : ''}" data-disc-tab="plan">2027 Plan (.ics)</button>
          <button class="pill-tab ${this.subTab === 'runs' ? 'is-active' : ''}" data-disc-tab="runs">Runs & GPX</button>
        </div>
      </div>
    `;

    container.innerHTML = `<div class="stack">${subNavHtml}<div id="discover-body"></div></div>`;

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-disc-tab]')) {
      btn.addEventListener('click', () => {
        const next = btn.dataset['discTab'] as DiscoverSubTab;
        this.subTab = next;
        this.render(container, ctx);
      });
    }

    const body = container.querySelector<HTMLElement>('#discover-body')!;

    if (this.subTab === 'ai_coach') {
      this.practiceCtrl.render(body, ctx);
      return;
    }
    if (this.subTab === 'plan') {
      renderPlanView(body, ctx);
      return;
    }
    if (this.subTab === 'runs') {
      renderRunsView(body, ctx);
      return;
    }

    const filtered = WORKOUT_PROGRAMS.filter(
      (p) => this.category === 'All' || p.category === this.category,
    );

    body.innerHTML = `
      <div class="stack">
        <div class="scroll-strip">
          ${CATEGORIES.map(
            (cat) =>
              `<button class="pill-tab ${cat === this.category ? 'is-active' : ''}" data-cat="${cat}">${cat}</button>`,
          ).join('')}
        </div>

        <div class="grid-2">
          ${filtered
            .map((p) => {
              const day = ctx.profile.challengeProgress?.[p.id] ?? 1;
              return `
                <div class="hw-challenge-card tone-${p.cardTone}" style="min-width:0;max-width:none;width:100%">
                  <img class="hw-card-bg" src="${p.image}" alt="${p.title}" loading="lazy" />
                  <div class="hw-card-scrim"></div>
                  <div class="hw-card-content">
                    <div>
                      <div class="hw-hero-kicker">${p.isChallenge ? `${p.daysTotal} DAYS` : p.bodyFocus ?? p.category} &nbsp;|&nbsp; ${p.equipment}</div>
                      <div class="hw-card-title">${p.title}</div>
                      <p class="hw-card-sub">${p.subtitle}</p>
                      <div class="small tabular" style="margin-top:8px;color:rgba(255,255,255,0.88)">${p.durationMins} mins &nbsp;&bull;&nbsp; ${p.exercises.length} Exercises</div>
                    </div>
                    <button class="hw-card-cta hw-card-cta-full" data-open-prog="${p.id}">${p.isChallenge ? `START DAY ${day}` : 'START WORKOUT'} &rarr;</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    for (const btn of body.querySelectorAll<HTMLButtonElement>('[data-cat]')) {
      btn.addEventListener('click', () => {
        this.category = btn.dataset['cat'] as ChallengeCategory;
        this.render(container, ctx);
      });
    }

    for (const btn of body.querySelectorAll<HTMLButtonElement>('[data-open-prog]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['openProg'];
        if (id) ctx.openProgram(id);
      });
    }
  }
}
