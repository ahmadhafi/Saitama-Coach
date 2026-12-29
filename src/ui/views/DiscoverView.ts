import { buildStructuredProgramSteps, estimateProgramMins } from '../../domain/programStructure';
import {
  WORKOUT_PROGRAMS,
  type ChallengeCategory,
} from '../../domain/workouts';
import { getLang, t, tFocus } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { renderPlanView } from './PlanView';
import { PracticeViewController } from './PracticeView';
import { renderRunsView } from './RunsView';

const CATEGORIES: ReadonlyArray<ChallengeCategory> = [
  'All',
  'Build Muscle',
  'Lose Weight',
  'Full Body',
];

function translateCategory(cat: ChallengeCategory, isId: boolean): string {
  if (!isId) return cat;
  if (cat === 'All') return 'Semua';
  if (cat === 'Build Muscle') return 'Bangun Otot';
  if (cat === 'Lose Weight') return 'Bakar Lemak';
  return 'Seluruh Tubuh';
}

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
    const isId = getLang() === 'id';

    const subNavHtml = `
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Jelajah Program & Fitur AI' : 'Discover Programs & Tools'}</div>
        <div class="scroll-strip">
          <button class="pill-tab ${this.subTab === 'challenges' ? 'is-active' : ''}" data-disc-tab="challenges">${isId ? 'Program' : 'Challenges'}</button>
          <button class="pill-tab ${this.subTab === 'plan' ? 'is-active' : ''}" data-disc-tab="plan">${isId ? 'Rencana 52 Minggu' : 'No-Gym Plan'}</button>
          <button class="pill-tab ${this.subTab === 'ai_coach' ? 'is-active' : ''}" data-disc-tab="ai_coach">${isId ? 'AI Kamera Postur' : 'AI Form Coach'}</button>
          <button class="pill-tab ${this.subTab === 'runs' ? 'is-active' : ''}" data-disc-tab="runs">${isId ? 'Lari & GPX' : 'Runs & GPX'}</button>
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
              `<button class="pill-tab ${cat === this.category ? 'is-active' : ''}" data-cat="${cat}">${translateCategory(cat, isId)}</button>`,
          ).join('')}
        </div>

        <div class="grid-2">
          ${filtered
            .map((p) => {
              const day = ctx.profile.challengeProgress?.[p.id] ?? 1;
              const structuredSteps = buildStructuredProgramSteps(p);
              const estMins = estimateProgramMins(structuredSteps);
              const focusLabel = p.isChallenge
                ? `${p.daysTotal} ${isId ? 'HARI' : 'DAYS'}`
                : tFocus(p.bodyFocus ?? p.category);
              return `
                <div class="hw-challenge-card tone-${p.cardTone}" style="min-width:0;max-width:none;width:100%">
                  <img class="hw-card-bg" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                  <div class="hw-card-scrim"></div>
                  <div class="hw-card-content">
                    <div>
                      <div class="hw-hero-kicker">${escapeHtml(focusLabel)} &nbsp;|&nbsp; ${escapeHtml(p.equipment)}</div>
                      <div class="hw-card-title">${escapeHtml(p.title)}</div>
                      <p class="hw-card-sub">${escapeHtml(p.subtitle)}</p>
                      <div class="small tabular" style="margin-top:8px;color:rgba(255,255,255,0.88)">${estMins} ${t('mins')} &nbsp;&bull;&nbsp; ${structuredSteps.length} ${t('exercises')}</div>
                    </div>
                    <button class="hw-card-cta hw-card-cta-full" data-open-prog="${escapeHtml(p.id)}">${p.isChallenge ? `${t('start_day')} ${day}` : (isId ? 'MULAI LATIHAN' : 'START WORKOUT')} &rarr;</button>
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
