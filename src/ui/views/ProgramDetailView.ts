import {
  paintCartoonThumbnails,
  renderExerciseThumbHtml,
  renderExerciseVisual,
} from '../../cv/exercises/movementVisuals';
import { resolveCameraExerciseId } from '../../cv/exercises/universal';
import {
  buildStructuredProgramSteps,
  estimateProgramMins,
  type ExerciseSection,
  type StructuredStep,
} from '../../domain/programStructure';
import { WORKOUT_PROGRAMS, type WorkoutProgram, type WorkoutStep } from '../../domain/workouts';
import type { DayLog, WorkoutHistoryEntry } from '../../domain/types';
import {
  buildLocalizedBreathing,
  buildLocalizedInstructions,
  buildLocalizedMistakes,
  getLang,
  t,
  translateFocusArea,
} from '../../i18n/translations';
import { TempoMetronome } from '../../audio/tempoMetronome';
import { getProgressiveOverloadAdvice } from '../../domain/gymScience';
import {
  buildWorkoutHeartRateMetadata,
  type WorkoutHeartRateMetadata,
} from '../../services/wearable';
import { CameraCoachPanel } from '../components/CameraCoachPanel';
import { renderMuscleAnatomySvg } from '../components/MuscleAnatomySvg';
import type { AppContext } from '../context';
import { escapeHtml, registerBackHandler, setBodyScrollLocked } from '../utils/html';
import { computeHeartRateZone, renderRealLiveHrGraphSvg } from '../components/LiveHeartRateUiHelpers';

interface ProgramCustomization {
  steps: StructuredStep[];
  restTimerSec: number;
  forceMode: 'auto' | 'reps' | 'time';
}

const STORAGE_PREFIX = 'saitama_prog_custom_v2_';

const SVG_BACK = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`;
const SVG_SETTINGS = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="17" x2="11" y2="17"/><circle cx="17.5" cy="15.5" r="2.5"/><path d="M17.5 11.5V13M17.5 18v1.5M13.5 15.5H15M20 15.5h1.5"/></svg>`;
const SVG_DRAG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="9" x2="19" y2="9"/><line x1="5" y1="15" x2="19" y2="15"/></svg>`;
const SVG_REPLACE = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;
const SVG_CLOCK = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`;
const SVG_LIST = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`;
const SVG_PREV = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="5" x2="6" y2="19"/><polygon points="18 5 9 12 18 19 18 5" fill="currentColor"/></svg>`;
const SVG_NEXT = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="5" x2="18" y2="19"/><polygon points="6 5 15 12 6 19 6 5" fill="currentColor"/></svg>`;
const SVG_CLOSE = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

function formatDuration(sec: number): string {
  const s = Math.max(5, Math.round(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function formatStepTarget(step: WorkoutStep, forceMode: 'auto' | 'reps' | 'time'): string {
  const mode = forceMode === 'auto' ? step.mode : forceMode;
  if (mode === 'time') return formatDuration(step.targetValue);
  return `x${step.targetValue}${step.sets && step.sets > 1 ? ` × ${step.sets}` : ''}`;
}

function sectionTitle(sec: ExerciseSection): string {
  if (sec === 'Warm Up') return t('sec_warm_up');
  if (sec === 'Cool Down') return t('sec_cool_down');
  return t('sec_training');
}

function getAllAlternativeSteps(currentName: string): WorkoutStep[] {
  const seen = new Set<string>([currentName.toLowerCase()]);
  const out: WorkoutStep[] = [];
  for (const prog of WORKOUT_PROGRAMS) {
    for (const ex of prog.exercises) {
      const k = ex.name.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ ...ex });
      }
    }
  }
  return out;
}

export class ProgramDetailController {
  private cameraPanel: CameraCoachPanel | null = null;
  private modalRaf: number | null = null;
  private timerInterval: number | null = null;
  private viewMode: 'list' | 'edit' | 'playing' | 'rest' | 'summary' = 'list';
  private inspectIdx: number | null = null;
  private inspectTab: 'demo' | 'muscle' | 'howto' = 'demo';
  private settingsOpen = false;
  private replaceIdx: number | null = null;

  private playIdx = 0;
  private restTimerLeft = 0;
  private startedAtMs = 0;
  private totalCameraValid = 0;
  private totalCameraRejected = 0;
  private completedCount = 0;

  private loadedProgramId: string | null = null;
  private steps: StructuredStep[] = [];
  private restTimerSec = 15;
  private forceMode: 'auto' | 'reps' | 'time' = 'auto';
  private cleanupBack: (() => void) | null = null;
  private cleanupEsc: (() => void) | null = null;
  private metronome = new TempoMetronome();
  private selectedRpe = 8;
  private hrMonitorExpanded = false;
  private hrUnsub: (() => void) | null = null;
  private lastHrUiUpdateMs = 0;
  private lastSessionHrMeta: WorkoutHeartRateMetadata = {};

  isWorkoutActive(): boolean {
    return this.viewMode === 'playing' || this.viewMode === 'rest';
  }

  dispose(): void {
    this.cameraPanel?.dispose();
    this.cameraPanel = null;
    this.metronome.stop();
    if (this.hrUnsub) {
      this.hrUnsub();
      this.hrUnsub = null;
    }
    if (this.modalRaf !== null) {
      cancelAnimationFrame(this.modalRaf);
      this.modalRaf = null;
    }
    if (this.timerInterval !== null) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.cleanupBack?.();
    this.cleanupBack = null;
    this.cleanupEsc?.();
    this.cleanupEsc = null;
    setBodyScrollLocked(false);
  }

  resetForProgram(): void {
    this.dispose();
    this.viewMode = 'list';
    this.inspectIdx = null;
    this.inspectTab = 'demo';
    this.settingsOpen = false;
    this.replaceIdx = null;
    this.playIdx = 0;
    this.loadedProgramId = null;
    this.totalCameraValid = 0;
    this.totalCameraRejected = 0;
    this.completedCount = 0;
    this.hrMonitorExpanded = false;
    this.lastSessionHrMeta = {};
  }

  private ensureProgramLoaded(program: WorkoutProgram): void {
    if (this.loadedProgramId === program.id && this.steps.length > 0) return;
    this.loadedProgramId = program.id;
    if (!program.isCustom) {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + program.id);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ProgramCustomization>;
          if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
            this.steps = parsed.steps;
            this.restTimerSec = typeof parsed.restTimerSec === 'number' ? parsed.restTimerSec : 15;
            this.forceMode = parsed.forceMode ?? 'auto';
            return;
          }
        }
      } catch {
        // Fallback
      }
    }
    this.steps = buildStructuredProgramSteps(program);
    this.restTimerSec = program.defaultRestSec ?? 15;
    this.forceMode = 'auto';
  }

  private persistCustomization(program: WorkoutProgram): void {
    if (program.isCustom) return;
    try {
      const payload: ProgramCustomization = {
        steps: this.steps,
        restTimerSec: this.restTimerSec,
        forceMode: this.forceMode,
      };
      localStorage.setItem(STORAGE_PREFIX + program.id, JSON.stringify(payload));
    } catch {
      // Ignore
    }
  }

  private resetCustomization(program: WorkoutProgram): void {
    this.steps = buildStructuredProgramSteps(program);
    this.restTimerSec = program.defaultRestSec ?? 15;
    this.forceMode = 'auto';
    try {
      localStorage.removeItem(STORAGE_PREFIX + program.id);
    } catch {
      // Ignore
    }
  }

  private effectiveMode(step: WorkoutStep): 'reps' | 'time' {
    return this.forceMode === 'auto' ? step.mode : this.forceMode;
  }

  private adjustStepValue(idx: number, deltaSign: 1 | -1, program: WorkoutProgram): number {
    const step = this.steps[idx];
    if (!step) return 0;
    const mode = this.effectiveMode(step);
    const delta = mode === 'time' ? 5 * deltaSign : deltaSign;
    const minVal = mode === 'time' ? 10 : 1;
    const maxVal = mode === 'time' ? 300 : 200;
    step.targetValue = Math.min(maxVal, Math.max(minVal, step.targetValue + delta));
    this.persistCustomization(program);
    return step.targetValue;
  }

  render(container: HTMLElement, program: WorkoutProgram, ctx: AppContext): void {
    this.dispose();
    this.ensureProgramLoaded(program);
    const dayNum = ctx.profile.challengeProgress?.[program.id] ?? 1;

    const handleOverlayOrWorkoutBack = (): boolean => {
      if (this.settingsOpen || this.replaceIdx !== null || this.inspectIdx !== null) {
        this.settingsOpen = false;
        this.replaceIdx = null;
        this.inspectIdx = null;
        this.renderModals(container, program, ctx);
        return true;
      }
      if (this.viewMode === 'edit') {
        this.viewMode = 'list';
        this.render(container, program, ctx);
        return true;
      }
      if (this.viewMode === 'playing' || this.viewMode === 'rest') {
        const msg =
          getLang() === 'id'
            ? 'Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.'
            : 'Exit this workout now? Current session progress will not be saved.';
        if (window.confirm(msg)) {
          this.viewMode = 'list';
          this.render(container, program, ctx);
        }
        return true;
      }
      return false;
    };

    this.cleanupBack = registerBackHandler(handleOverlayOrWorkoutBack);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (this.settingsOpen || this.replaceIdx !== null || this.inspectIdx !== null)) {
        e.preventDefault();
        handleOverlayOrWorkoutBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    this.cleanupEsc = () => window.removeEventListener('keydown', onKeyDown);

    if (this.viewMode === 'summary') {
      window.scrollTo({ top: 0 });
      this.renderSummary(container, program, dayNum, ctx);
      return;
    }
    if (this.viewMode === 'rest') {
      window.scrollTo({ top: 0 });
      this.renderRest(container, program, ctx);
      return;
    }
    if (this.viewMode === 'playing') {
      window.scrollTo({ top: 0 });
      this.renderPlayer(container, program, dayNum, ctx);
      return;
    }
    if (this.viewMode === 'edit') {
      window.scrollTo({ top: 0 });
      this.renderEditMode(container, program, ctx);
      return;
    }

    const lang = getLang();
    const sections: ExerciseSection[] = ['Warm Up', 'Training', 'Cool Down'];
    const totalMins = estimateProgramMins(this.steps);
    const rowsHtml = sections
      .map((sec) => {
        const items = this.steps
          .map((ex, i) => ({ ex, i }))
          .filter((item) => (item.ex.section ?? 'Training') === sec);
        if (items.length === 0) return '';
        const list = items
          .map(({ ex, i }) => {
            const valLabel = formatStepTarget(ex, this.forceMode);
            const camId = resolveCameraExerciseId(ex);
            return `
              <div class="hw-ex-row">
                <div class="hw-ex-drag" aria-hidden="true">${SVG_DRAG}</div>
                <button class="hw-ex-thumb-btn" data-inspect-idx="${i}" aria-label="View ${escapeHtml(ex.name)}">
                  ${renderExerciseThumbHtml(ex.name, camId)}
                </button>
                <button class="hw-ex-main" data-inspect-idx="${i}">
                  <span class="hw-ex-name">${escapeHtml(ex.name)}</span>
                  <span class="hw-ex-sub tabular">${escapeHtml(valLabel)}</span>
                </button>
                <button class="hw-ex-replace" data-replace-idx="${i}" aria-label="${t('replace')}" title="${t('replace')}">${SVG_REPLACE}</button>
              </div>
            `;
          })
          .join('');
        return `<div class="hw-ex-sec-title">${sectionTitle(sec)}</div>${list}`;
      })
      .join('');

    container.innerHTML = `
      <div class="hw-detail-wrap">
        <div class="hw-detail-hero">
          <img src="${escapeHtml(program.image)}" alt="${escapeHtml(program.title)}" />
          <div class="hw-detail-hero-scrim"></div>
          <div class="hw-detail-hero-top">
            <button id="btn-prog-back" class="hw-icon-btn" aria-label="Back">${SVG_BACK}</button>
            ${program.isCustom ? `<button id="btn-prog-custom-edit" class="btn btn-sm btn-pill hw-ghost-btn">${lang === 'id' ? 'Edit Program' : 'Edit Custom'}</button>` : ''}
          </div>
        </div>

        <div class="hw-detail-sheet">
          <div class="hw-detail-title-row">
            <h1 class="hw-detail-title">${program.isChallenge ? `${lang === 'id' ? 'HARI' : 'DAY'} ${dayNum}` : escapeHtml(program.title)}</h1>
            <button id="btn-open-settings" class="hw-icon-btn-plain" aria-label="${t('workout_settings')}" title="${t('workout_settings')}">${SVG_SETTINGS}</button>
          </div>

          <div class="hw-detail-meta tabular">
            <span class="hw-meta-item">${SVG_CLOCK} ${totalMins} ${t('mins')}</span>
            <span class="hw-meta-item">${SVG_LIST} ${this.steps.length} ${t('exercises')}</span>
          </div>

          <div class="hw-ex-header">
            <h2>${t('exercises')}</h2>
            <button id="btn-open-edit" class="hw-link-btn">${t('edit_link')}</button>
          </div>

          <div class="hw-ex-list">${rowsHtml}</div>
        </div>

        <div class="hw-sticky-start">
          <button id="btn-prog-start-bottom" class="hw-pill-cta">${t('start')}</button>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `;
    paintCartoonThumbnails(container);

    container.querySelector('#btn-prog-back')?.addEventListener('click', () => ctx.navigate('today'));
    container.querySelector('#btn-prog-custom-edit')?.addEventListener('click', () => ctx.openBuilder(program.id));
    container.querySelector('#btn-open-settings')?.addEventListener('click', () => {
      this.settingsOpen = true;
      this.renderModals(container, program, ctx);
    });
    container.querySelector('#btn-open-edit')?.addEventListener('click', () => {
      this.viewMode = 'edit';
      this.render(container, program, ctx);
    });

    const startWorkout = () => {
      ctx.voiceCoach.unlock();
      this.viewMode = 'playing';
      this.playIdx = 0;
      this.startedAtMs = Date.now();
      this.totalCameraValid = 0;
      this.totalCameraRejected = 0;
      this.completedCount = 0;
      this.render(container, program, ctx);
    };
    container.querySelector('#btn-prog-start-bottom')?.addEventListener('click', startWorkout);

    for (const el of container.querySelectorAll<HTMLButtonElement>('[data-inspect-idx]')) {
      el.addEventListener('click', () => {
        this.inspectIdx = Number(el.dataset['inspectIdx']);
        this.inspectTab = 'demo';
        this.renderModals(container, program, ctx);
      });
    }
    for (const el of container.querySelectorAll<HTMLButtonElement>('[data-replace-idx]')) {
      el.addEventListener('click', () => {
        this.replaceIdx = Number(el.dataset['replaceIdx']);
        this.renderModals(container, program, ctx);
      });
    }

    this.renderModals(container, program, ctx);
  }

  private renderEditMode(container: HTMLElement, program: WorkoutProgram, ctx: AppContext): void {
    const rowsHtml = this.steps
      .map((ex, i) => {
        const valLabel = formatStepTarget(ex, this.forceMode);
        const camId = resolveCameraExerciseId(ex);
        return `
          <div class="hw-ex-row">
            <div class="hw-ex-drag">
              <button class="hw-ex-move-btn" data-move-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Up">&#9650;</button>
              <button class="hw-ex-move-btn" data-move-dn="${i}" ${i === this.steps.length - 1 ? 'disabled' : ''} aria-label="Down">&#9660;</button>
            </div>
            ${renderExerciseThumbHtml(ex.name, camId)}
            <div class="hw-ex-main" style="cursor:default">
              <span class="hw-ex-name">${ex.name}</span>
              <div class="hw-stepper">
                <button class="hw-step-btn" data-edit-minus="${i}" aria-label="Decrease">&minus;</button>
                <span class="hw-step-val tabular" id="edit-val-${i}">${valLabel}</span>
                <button class="hw-step-btn" data-edit-plus="${i}" aria-label="Increase">+</button>
              </div>
            </div>
            <button class="hw-ex-replace" data-replace-idx="${i}" aria-label="${t('replace')}" title="${t('replace')}">${SVG_REPLACE}</button>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="stack-sm" style="padding-bottom:84px">
        <div class="hw-edit-header">
          <div class="row">
            <button id="btn-edit-back" class="hw-icon-btn-plain" aria-label="Back">${SVG_BACK}</button>
            <h2 style="margin:0;font-size:18px;font-weight:800">${t('edit_plan')}</h2>
          </div>
          <div class="row">
            <button id="btn-edit-reset" class="btn btn-sm btn-pill">${t('reset')}</button>
            <button id="btn-edit-done" class="btn btn-primary btn-sm btn-pill">${t('done')}</button>
          </div>
        </div>

        <div class="panel" style="padding:4px 16px">
          <div class="hw-ex-list">${rowsHtml}</div>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `;
    paintCartoonThumbnails(container);

    const exitEdit = () => {
      this.viewMode = 'list';
      this.render(container, program, ctx);
    };
    container.querySelector('#btn-edit-back')?.addEventListener('click', exitEdit);
    container.querySelector('#btn-edit-done')?.addEventListener('click', exitEdit);
    container.querySelector('#btn-edit-reset')?.addEventListener('click', () => {
      this.resetCustomization(program);
      this.renderEditMode(container, program, ctx);
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-move-up]')) {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset['moveUp']);
        if (i <= 0) return;
        const tmp = this.steps[i - 1]!;
        this.steps[i - 1] = this.steps[i]!;
        this.steps[i] = tmp;
        this.persistCustomization(program);
        this.renderEditMode(container, program, ctx);
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-move-dn]')) {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset['moveDn']);
        if (i >= this.steps.length - 1) return;
        const tmp = this.steps[i + 1]!;
        this.steps[i + 1] = this.steps[i]!;
        this.steps[i] = tmp;
        this.persistCustomization(program);
        this.renderEditMode(container, program, ctx);
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-edit-minus]')) {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset['editMinus']);
        this.adjustStepValue(i, -1, program);
        const el = container.querySelector(`#edit-val-${i}`);
        const step = this.steps[i];
        if (el && step) el.textContent = formatStepTarget(step, this.forceMode);
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-edit-plus]')) {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset['editPlus']);
        this.adjustStepValue(i, 1, program);
        const el = container.querySelector(`#edit-val-${i}`);
        const step = this.steps[i];
        if (el && step) el.textContent = formatStepTarget(step, this.forceMode);
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-replace-idx]')) {
      btn.addEventListener('click', () => {
        this.replaceIdx = Number(btn.dataset['replaceIdx']);
        this.renderModals(container, program, ctx);
      });
    }

    this.renderModals(container, program, ctx);
  }

  private renderModals(container: HTMLElement, program: WorkoutProgram, ctx: AppContext): void {
    const host = container.querySelector<HTMLElement>('#hw-modal-host');
    if (!host) return;
    if (this.modalRaf !== null) {
      cancelAnimationFrame(this.modalRaf);
      this.modalRaf = null;
    }

    if (this.settingsOpen) {
      setBodyScrollLocked(true);
      this.renderSettingsSheet(host, container, program, ctx);
      return;
    }
    if (this.replaceIdx !== null) {
      setBodyScrollLocked(true);
      this.renderReplaceSheet(host, container, program, ctx);
      return;
    }
    if (this.inspectIdx !== null) {
      setBodyScrollLocked(true);
      this.renderHowToModal(host, container, program, ctx);
      return;
    }
    setBodyScrollLocked(false);
    host.innerHTML = '';
  }

  private renderSettingsSheet(
    host: HTMLElement,
    container: HTMLElement,
    program: WorkoutProgram,
    ctx: AppContext,
  ): void {
    const restOptions = [10, 15, 30, 45, 60];
    const lang = getLang();
    host.innerHTML = `
      <div class="hw-sheet-backdrop" id="hw-settings-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${t('workout_settings')}">
          <div class="row-between">
            <h2 style="margin:0;font-size:20px;font-weight:800">${t('workout_settings')}</h2>
            <button id="btn-set-close" class="hw-icon-btn-plain" aria-label="Close">${SVG_CLOSE}</button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${t('sound_options')}</span>
            <button id="btn-set-voice" class="btn btn-sm btn-pill ${ctx.voiceCoach.isEnabled() ? 'btn-primary' : ''}">
              ${ctx.voiceCoach.isEnabled() ? (lang === 'id' ? 'Aktif' : 'On') : (lang === 'id' ? 'Mati' : 'Off')}
            </button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${t('reps_time_mode')}</span>
            <div class="hw-seg-tabs">
              <button class="hw-seg-tab ${this.forceMode === 'auto' ? 'is-active' : ''}" data-fmode="auto">Auto</button>
              <button class="hw-seg-tab ${this.forceMode === 'reps' ? 'is-active' : ''}" data-fmode="reps">${lang === 'id' ? 'Rep' : 'Reps'}</button>
              <button class="hw-seg-tab ${this.forceMode === 'time' ? 'is-active' : ''}" data-fmode="time">${lang === 'id' ? 'Waktu' : 'Time'}</button>
            </div>
          </div>

          <div class="hw-sheet-row" style="flex-direction:column;align-items:stretch;gap:10px">
            <div class="row-between">
              <span style="font-weight:600">${t('rest_timer')}</span>
              <span class="accent-text tabular" style="font-weight:700">${this.restTimerSec} ${lang === 'id' ? 'detik' : 'secs'}</span>
            </div>
            <div class="row">
              ${restOptions
                .map(
                  (s) =>
                    `<button class="btn btn-sm btn-pill ${this.restTimerSec === s ? 'btn-primary' : ''}" data-rest-opt="${s}">${s}s</button>`,
                )
                .join('')}
            </div>
          </div>

          <button id="btn-set-done" class="hw-pill-cta" style="margin-top:6px">${t('done').toUpperCase()}</button>
        </div>
      </div>
    `;

    const close = () => {
      this.settingsOpen = false;
      this.persistCustomization(program);
      this.render(container, program, ctx);
    };
    host.querySelector('#btn-set-close')?.addEventListener('click', close);
    host.querySelector('#btn-set-done')?.addEventListener('click', close);
    host.querySelector('#hw-settings-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) close();
    });

    host.querySelector('#btn-set-voice')?.addEventListener('click', () => {
      const next = !ctx.voiceCoach.isEnabled();
      ctx.voiceCoach.setEnabled(next);
      if (next) ctx.voiceCoach.speakImmediate('Voice guide on.');
      this.renderSettingsSheet(host, container, program, ctx);
    });
    for (const btn of host.querySelectorAll<HTMLButtonElement>('[data-fmode]')) {
      btn.addEventListener('click', () => {
        this.forceMode = btn.dataset['fmode'] as 'auto' | 'reps' | 'time';
        this.persistCustomization(program);
        this.renderSettingsSheet(host, container, program, ctx);
      });
    }
    for (const btn of host.querySelectorAll<HTMLButtonElement>('[data-rest-opt]')) {
      btn.addEventListener('click', () => {
        this.restTimerSec = Number(btn.dataset['restOpt']);
        this.persistCustomization(program);
        this.renderSettingsSheet(host, container, program, ctx);
      });
    }
  }

  private renderReplaceSheet(
    host: HTMLElement,
    container: HTMLElement,
    program: WorkoutProgram,
    ctx: AppContext,
  ): void {
    const idx = this.replaceIdx;
    if (idx === null) return;
    const current = this.steps[idx];
    if (!current) return;
    const alternatives = getAllAlternativeSteps(current.name);

    host.innerHTML = `
      <div class="hw-sheet-backdrop" id="hw-replace-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${t('replace')}">
          <div class="row-between">
            <h2 style="margin:0;font-size:18px;font-weight:800">${t('replace')} "${current.name}"</h2>
            <button id="btn-rep-close" class="hw-icon-btn-plain" aria-label="Close">${SVG_CLOSE}</button>
          </div>
          <div class="hw-ex-list" style="max-height:58dvh;overflow-y:auto">
            ${alternatives
              .map((alt, ai) => {
                const camId = resolveCameraExerciseId(alt);
                return `
                  <button class="hw-ex-row" data-pick-alt="${ai}" style="border-left:none;border-right:none;border-top:none;cursor:pointer">
                    ${renderExerciseThumbHtml(alt.name, camId)}
                    <div class="hw-ex-main">
                      <span class="hw-ex-name">${alt.name}</span>
                      <span class="hw-ex-sub">${alt.focusAreas.map((f) => translateFocusArea(f)).join(' • ')}</span>
                    </div>
                    <span class="accent-text small" style="font-weight:700">${t('use_ex')}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
    paintCartoonThumbnails(host);

    const close = () => {
      this.replaceIdx = null;
      this.renderModals(container, program, ctx);
    };
    host.querySelector('#btn-rep-close')?.addEventListener('click', close);
    host.querySelector('#hw-replace-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) close();
    });
    for (const btn of host.querySelectorAll<HTMLButtonElement>('[data-pick-alt]')) {
      btn.addEventListener('click', () => {
        const picked = alternatives[Number(btn.dataset['pickAlt'])];
        if (picked) {
          this.steps[idx] = {
            ...picked,
            instructions: [...picked.instructions],
            focusAreas: [...picked.focusAreas],
            section: current.section ?? 'Training',
          };
          this.persistCustomization(program);
        }
        this.replaceIdx = null;
        this.render(container, program, ctx);
      });
    }
  }

  private renderHowToModal(
    host: HTMLElement,
    container: HTMLElement,
    program: WorkoutProgram,
    ctx: AppContext,
  ): void {
    const idx = this.inspectIdx;
    if (idx === null) return;
    const step = this.steps[idx];
    if (!step) return;
    const lang = getLang();
    const mode = this.effectiveMode(step);
    const valLabel = formatStepTarget(step, this.forceMode);
    const instructions = buildLocalizedInstructions(step.name, step.instructions);
    const mistakes = buildLocalizedMistakes(step.name);
    const breathing = buildLocalizedBreathing(mode);
    const camId = resolveCameraExerciseId(step);
    const anatomyHtml = renderMuscleAnatomySvg(step.name, step.focusAreas);

    host.innerHTML = `
      <div class="hw-howto-backdrop" id="hw-howto-backdrop">
        <div class="hw-howto-sheet" role="dialog" aria-label="${step.name}">
          <div class="hw-howto-header">
            <h2 class="hw-howto-title">${step.name}</h2>
            <button id="btn-howto-replace" class="hw-link-btn">${SVG_REPLACE} ${t('replace')}</button>
          </div>

          <div class="hw-howto-body">
            ${
              this.inspectTab === 'demo'
                ? `<div class="hw-preview-box hw-preview-wide">
                    <canvas id="inspect-demo-canvas" width="640" height="360" class="hw-preview-canvas"></canvas>
                  </div>`
                : this.inspectTab === 'muscle'
                  ? anatomyHtml
                  : `<div class="hw-preview-box" style="padding:18px;align-items:flex-start;flex-direction:column;gap:8px;justify-content:center">
                      <div class="hw-section-kicker" style="margin:0">${t('instructions')}</div>
                      ${instructions.map((line) => `<div class="small" style="color:var(--ink)">&bull; ${line}</div>`).join('')}
                    </div>`
            }

            <div class="hw-seg-tabs">
              <button id="tab-howto-demo" class="hw-seg-tab ${this.inspectTab === 'demo' ? 'is-active' : ''}">${t('tab_animation')}</button>
              <button id="tab-howto-muscle" class="hw-seg-tab ${this.inspectTab === 'muscle' ? 'is-active' : ''}">${t('tab_muscle')}</button>
              <button id="tab-howto-guide" class="hw-seg-tab ${this.inspectTab === 'howto' ? 'is-active' : ''}">${t('tab_howto')}</button>
            </div>

            <div class="row-between" style="padding:4px 0">
              <span class="hw-section-kicker" style="margin:0">${mode === 'time' ? t('duration_lbl') : t('reps_lbl')}</span>
              <div class="hw-stepper">
                <button id="btn-rep-minus" class="hw-step-btn" aria-label="Decrease">&minus;</button>
                <span id="val-rep-num" class="hw-step-val tabular">${valLabel}</span>
                <button id="btn-rep-plus" class="hw-step-btn" aria-label="Increase">+</button>
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${t('instructions')}</div>
              <div class="stack-sm">
                ${instructions.map((line) => `<p class="small" style="margin:0;color:var(--ink)">${line}</p>`).join('')}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${lang === 'id' ? 'OTOT TERDAMPAK' : 'AFFECTED MUSCLES'}</div>
              <div class="hw-focus-pills" style="margin-bottom:10px">
                ${step.focusAreas.map((f) => `<span class="hw-focus-pill"><span class="hw-focus-dot"></span>${translateFocusArea(f)}</span>`).join('')}
              </div>
              ${this.inspectTab !== 'muscle' ? renderMuscleAnatomySvg(step.name, step.focusAreas) : ''}
            </div>

            <div>
              <div class="hw-section-kicker">${t('common_mistakes')}</div>
              <div class="hw-mistake-list">
                ${mistakes
                  .map(
                    (m, mi) => `
                  <div class="hw-mistake-row">
                    <span class="hw-mistake-num">${mi + 1}</span>
                    <div>
                      <div class="hw-mistake-title">${m.title}</div>
                      <div class="hw-mistake-desc">${m.desc}</div>
                    </div>
                  </div>`,
                  )
                  .join('')}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${t('breathing_tips')}</div>
              <ul class="clean-list">
                ${breathing.map((b) => `<li class="small">${b}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div class="hw-howto-footer">
            <div class="hw-nav-pair">
              <button id="btn-mod-prev" class="hw-circle-nav" ${idx === 0 ? 'disabled' : ''} aria-label="Previous">${SVG_PREV}</button>
              <span class="small muted tabular" style="font-weight:700;min-width:34px;text-align:center">${idx + 1}/${this.steps.length}</span>
              <button id="btn-mod-next" class="hw-circle-nav" ${idx >= this.steps.length - 1 ? 'disabled' : ''} aria-label="Next">${SVG_NEXT}</button>
            </div>
            <button id="btn-mod-close" class="hw-pill-cta" style="height:44px;font-size:14.5px">${t('close')}</button>
          </div>
        </div>
      </div>
    `;

    if (this.inspectTab === 'demo') {
      const canvas = host.querySelector<HTMLCanvasElement>('#inspect-demo-canvas');
      const ctx2d = canvas?.getContext('2d');
      const startTs = performance.now();
      const tick = (now: number) => {
        if (!canvas || !ctx2d || this.inspectIdx !== idx || this.inspectTab !== 'demo') return;
        const cycleT = ((now - startTs) % 2800) / 2800;
        renderExerciseVisual(ctx2d, canvas.width, canvas.height, step.name, camId, cycleT, false);
        this.modalRaf = requestAnimationFrame(tick);
      };
      this.modalRaf = requestAnimationFrame(tick);
    }

    host.querySelector('#tab-howto-demo')?.addEventListener('click', () => {
      this.inspectTab = 'demo';
      this.renderHowToModal(host, container, program, ctx);
    });
    host.querySelector('#tab-howto-muscle')?.addEventListener('click', () => {
      this.inspectTab = 'muscle';
      this.renderHowToModal(host, container, program, ctx);
    });
    host.querySelector('#tab-howto-guide')?.addEventListener('click', () => {
      this.inspectTab = 'howto';
      this.renderHowToModal(host, container, program, ctx);
    });
    host.querySelector('#btn-howto-replace')?.addEventListener('click', () => {
      this.replaceIdx = idx;
      this.renderModals(container, program, ctx);
    });
    host.querySelector('#btn-rep-minus')?.addEventListener('click', () => {
      this.adjustStepValue(idx, -1, program);
      const el = host.querySelector('#val-rep-num');
      if (el) el.textContent = formatStepTarget(step, this.forceMode);
    });
    host.querySelector('#btn-rep-plus')?.addEventListener('click', () => {
      this.adjustStepValue(idx, 1, program);
      const el = host.querySelector('#val-rep-num');
      if (el) el.textContent = formatStepTarget(step, this.forceMode);
    });
    host.querySelector('#btn-mod-prev')?.addEventListener('click', () => {
      this.inspectIdx = Math.max(0, idx - 1);
      this.renderHowToModal(host, container, program, ctx);
    });
    host.querySelector('#btn-mod-next')?.addEventListener('click', () => {
      this.inspectIdx = Math.min(this.steps.length - 1, idx + 1);
      this.renderHowToModal(host, container, program, ctx);
    });
    const close = () => {
      this.inspectIdx = null;
      this.render(container, program, ctx);
    };
    host.querySelector('#btn-mod-close')?.addEventListener('click', close);
    host.querySelector('#hw-howto-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) close();
    });
  }

  private advanceOrRest(container: HTMLElement, program: WorkoutProgram, ctx: AppContext): void {
    this.completedCount += 1;
    this.playIdx += 1;
    if (this.playIdx < this.steps.length && this.restTimerSec > 0) {
      this.viewMode = 'rest';
      this.restTimerLeft = this.restTimerSec;
    } else {
      this.viewMode = 'playing';
    }
    this.render(container, program, ctx);
  }

  private renderRest(container: HTMLElement, program: WorkoutProgram, ctx: AppContext): void {
    const nextStep = this.steps[this.playIdx];
    const nextCamId = nextStep ? resolveCameraExerciseId(nextStep) : null;
    const isId = getLang() === 'id';

    if (nextStep) {
      ctx.voiceCoach.announce(
        {
          key: `rest_next_${this.playIdx}`,
          priority: 'setup',
          text: isId
            ? `Istirahat. Siapkan ${nextStep.name}.`
            : `Rest. Next up: ${nextStep.name}.`,
        },
        Date.now(),
      );
    }

    container.innerHTML = `
      <div class="panel hw-rest-overlay">
        <div class="kicker">${t('rest_heading')}</div>
        <div id="rest-countdown" class="hw-rest-timer tabular">${formatDuration(this.restTimerLeft)}</div>
        ${
          nextStep && nextCamId
            ? `<div class="stack-sm" style="align-items:center">
                ${renderExerciseThumbHtml(nextStep.name, nextCamId, 'width:128px;height:86px')}
                <div class="small muted">${t('next_up')} <strong style="color:var(--ink)">${escapeHtml(nextStep.name)}</strong> (${escapeHtml(formatStepTarget(nextStep, this.forceMode))})</div>
              </div>`
            : ''
        }
        <div class="row" style="margin-top:8px">
          <button id="btn-rest-add" class="btn btn-pill">+15s</button>
          <button id="btn-rest-skip" class="btn btn-primary btn-pill">${t('skip_rest')}</button>
        </div>
      </div>
    `;
    paintCartoonThumbnails(container);

    this.timerInterval = window.setInterval(() => {
      this.restTimerLeft -= 1;
      const el = container.querySelector('#rest-countdown');
      if (el) el.textContent = formatDuration(Math.max(0, this.restTimerLeft));
      if (this.restTimerLeft > 0 && this.restTimerLeft <= 3) {
        this.metronome.playCountdownBeep(this.restTimerLeft);
        ctx.voiceCoach.announce(
          { key: `cd_${this.playIdx}_${this.restTimerLeft}`, priority: 'rep', text: String(this.restTimerLeft) },
          Date.now(),
        );
      }
      if (this.restTimerLeft <= 0) {
        if (this.timerInterval !== null) window.clearInterval(this.timerInterval);
        this.timerInterval = null;
        this.metronome.playCountdownBeep(0);
        ctx.voiceCoach.announce({ key: `go_${this.playIdx}`, priority: 'setup', text: 'Next exercise.' }, Date.now());
        this.viewMode = 'playing';
        this.render(container, program, ctx);
      }
    }, 1000);

    container.querySelector('#btn-rest-add')?.addEventListener('click', () => {
      this.restTimerLeft += 15;
      const el = container.querySelector('#rest-countdown');
      if (el) el.textContent = formatDuration(this.restTimerLeft);
    });
    container.querySelector('#btn-rest-skip')?.addEventListener('click', () => {
      this.viewMode = 'playing';
      this.render(container, program, ctx);
    });
  }

  private renderPlayer(
    container: HTMLElement,
    program: WorkoutProgram,
    dayNum: number,
    ctx: AppContext,
  ): void {
    const step = this.steps[this.playIdx];
    if (!step) {
      void this.finishWorkout(container, program, dayNum, ctx);
      return;
    }

    const lang = getLang();
    const isId = lang === 'id';
    const mode = this.effectiveMode(step);
    const val = step.targetValue;
    const hrSnapInit = ctx.wearable.liveHeartRate.getSnapshot();
    const hrActiveInit = hrSnapInit.isLiveIndicatorVisible && hrSnapInit.currentBpm !== null;
    const showHrPanel = this.hrMonitorExpanded || hrActiveInit;
    const hrZoneInit = hrActiveInit
      ? computeHeartRateZone(hrSnapInit.currentBpm, ctx.profile.ageYears, isId)
      : null;
    const hrConnTextInit = hrActiveInit
      ? `${hrSnapInit.deviceName || 'BLE HR'} • LIVE`
      : hrSnapInit.signalFreshness === 'signal_lost'
        ? isId ? 'Sinyal perangkat terputus' : 'Signal lost'
        : hrSnapInit.signalFreshness === 'waiting_for_data'
          ? isId ? 'Menunggu data' : 'Waiting'
          : isId ? 'Belum aktif' : 'Not active';

    const header = `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${escapeHtml(program.title)} &nbsp;|&nbsp; ${this.playIdx + 1}/${this.steps.length}</div>
            <h2 style="margin:0">${escapeHtml(step.name)}</h2>
          </div>
          <button id="btn-quit-player" class="btn btn-sm btn-pill">${t('exit')}</button>
        </div>
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <button id="btn-tempo-toggle" class="btn btn-sm btn-pill">Tempo 3-1-1: ${isId ? 'Mati' : 'Off'}</button>
          <button id="btn-workout-hr-toggle" class="btn btn-sm btn-pill ${showHrPanel ? 'btn-active' : ''}" type="button">
            ${showHrPanel ? (isId ? 'Monitor HR: Aktif' : 'HR Monitor: On') : isId ? 'Aktifkan Monitor HR' : 'Enable HR Monitor'}
          </button>
          <span id="tempo-phase-pill" class="small muted tabular">${isId ? 'Ritme kontrol otot' : 'Controlled tempo'}</span>
        </div>
        ${
          showHrPanel
            ? `
              <div id="wk-hr-card" class="panel-alt stack-sm">
                <div class="row-between" style="gap:8px;flex-wrap:wrap">
                  <strong class="small">${isId ? 'Monitor Detak Jantung (BLE)' : 'Heart Rate Monitor (BLE)'}</strong>
                  <span id="wk-hr-conn" class="fm-chip-cyan ${hrActiveInit ? 'cd-is-live' : ''}">${escapeHtml(hrConnTextInit)}</span>
                </div>
                <div class="cd-status-grid">
                  <div class="cd-stat-box">
                    <span class="small muted">${isId ? 'Saat Ini' : 'Current'}</span>
                    <strong id="wk-hr-cur" class="tabular">${hrActiveInit ? `${hrSnapInit.currentBpm} BPM` : '-- BPM'}</strong>
                  </div>
                  <div class="cd-stat-box">
                    <span class="small muted">${isId ? 'Rata-rata / Maks' : 'Avg / Max'}</span>
                    <strong id="wk-hr-avgmax" class="tabular">${hrSnapInit.averageBpm !== null ? hrSnapInit.averageBpm : '--'} / ${hrSnapInit.maxBpm !== null ? hrSnapInit.maxBpm : '--'} BPM</strong>
                  </div>
                  <div class="cd-stat-box">
                    <span class="small muted">${isId ? 'Zona HR' : 'HR Zone'}</span>
                    <strong id="wk-hr-zone">${escapeHtml(hrZoneInit ? hrZoneInit.label : '—')}</strong>
                  </div>
                  <div class="cd-stat-box">
                    <span class="small muted">${isId ? 'Durasi Sesi' : 'Workout Duration'}</span>
                    <strong id="wk-hr-dur" class="tabular">${formatDuration(Math.max(0, Math.round((Date.now() - this.startedAtMs) / 1000)))}</strong>
                  </div>
                </div>
                <div id="wk-hr-graph">${renderRealLiveHrGraphSvg(hrSnapInit.chartData, isId)}</div>
                <div class="cd-action-wrap">
                  <button id="btn-wk-hr-devices" type="button" class="btn btn-sm btn-pill">
                    ${isId ? 'Hubungkan / Kelola Sensor BLE' : 'Connect / Manage BLE Sensor'}
                  </button>
                </div>
              </div>
            `
            : ''
        }
      </div>
    `;

    const camId = resolveCameraExerciseId(step);
    const totalSets = step.sets ?? (step.section === 'Training' && mode === 'reps' ? 3 : 1);
    container.innerHTML = `<div class="stack">${header}<div id="player-cam-host"></div></div>`;

    container.querySelector('#btn-workout-hr-toggle')?.addEventListener('click', () => {
      this.hrMonitorExpanded = !showHrPanel;
      this.renderPlayer(container, program, dayNum, ctx);
    });
    container.querySelector('#btn-wk-hr-devices')?.addEventListener('click', () => {
      ctx.navigate('devices');
    });

    if (this.hrUnsub) {
      this.hrUnsub();
      this.hrUnsub = null;
    }
    if (showHrPanel) {
      const updateWorkoutHrDom = (force = false) => {
        const now = Date.now();
        if (!force && now - this.lastHrUiUpdateMs < 500) return;
        this.lastHrUiUpdateMs = now;
        const snap = ctx.wearable.liveHeartRate.getSnapshot();
        const isLive = snap.isLiveIndicatorVisible && snap.currentBpm !== null;
        const zone = isLive ? computeHeartRateZone(snap.currentBpm, ctx.profile.ageYears, isId) : null;
        const curEl = container.querySelector('#wk-hr-cur');
        const avgMaxEl = container.querySelector('#wk-hr-avgmax');
        const zoneEl = container.querySelector('#wk-hr-zone');
        const durEl = container.querySelector('#wk-hr-dur');
        const connEl = container.querySelector('#wk-hr-conn');
        const graphEl = container.querySelector('#wk-hr-graph');
        if (curEl) curEl.textContent = isLive ? `${snap.currentBpm} BPM` : '-- BPM';
        if (avgMaxEl) {
          avgMaxEl.textContent = `${snap.averageBpm !== null ? snap.averageBpm : '--'} / ${snap.maxBpm !== null ? snap.maxBpm : '--'} BPM`;
        }
        if (zoneEl) zoneEl.textContent = zone ? zone.label : '—';
        if (durEl) durEl.textContent = formatDuration(Math.max(0, Math.round((now - this.startedAtMs) / 1000)));
        if (connEl) {
          connEl.textContent = isLive
            ? `${snap.deviceName || 'BLE HR'} • LIVE`
            : snap.signalFreshness === 'signal_lost'
              ? isId ? 'Sinyal perangkat terputus' : 'Signal lost'
              : snap.signalFreshness === 'waiting_for_data'
                ? isId ? 'Menunggu data' : 'Waiting'
                : isId ? 'Belum aktif' : 'Not active';
          connEl.classList.toggle('cd-is-live', isLive);
        }
        if (graphEl) graphEl.innerHTML = renderRealLiveHrGraphSvg(snap.chartData, isId);
      };
      this.hrUnsub = ctx.wearable.liveHeartRate.subscribe(() => updateWorkoutHrDom(false));
    }

    const tempoBtn = container.querySelector<HTMLButtonElement>('#btn-tempo-toggle');
    const tempoPhaseEl = container.querySelector<HTMLElement>('#tempo-phase-pill');
    tempoBtn?.addEventListener('click', () => {
      if (this.metronome.isRunning()) {
        this.metronome.stop();
        tempoBtn.textContent = `Tempo 3-1-1: ${isId ? 'Mati' : 'Off'}`;
        tempoBtn.classList.remove('btn-active');
        if (tempoPhaseEl) tempoPhaseEl.textContent = isId ? 'Ritme kontrol otot' : 'Controlled tempo';
      } else {
        this.metronome.setPattern('3-1-1');
        tempoBtn.textContent = `Tempo 3-1-1: ${isId ? 'Aktif' : 'On'}`;
        tempoBtn.classList.add('btn-active');
        this.metronome.start((phase) => {
          if (!tempoPhaseEl) return;
          tempoPhaseEl.textContent =
            phase === 'lower'
              ? isId ? 'TURUN PERLAHAN (3s)' : 'LOWER SLOWLY (3s)'
              : phase === 'pause'
                ? isId ? 'TAHAN (1s)' : 'PAUSE (1s)'
                : isId ? 'ANGKAT / DORONG (1s)' : 'DRIVE UP (1s)';
        });
      }
    });

    container.querySelector('#btn-quit-player')?.addEventListener('click', () => {
      const msg =
        lang === 'id'
          ? 'Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.'
          : 'Exit this workout now? Current session progress will not be saved.';
      if (!window.confirm(msg)) return;
      this.viewMode = 'list';
      this.render(container, program, ctx);
    });
    const host = container.querySelector<HTMLElement>('#player-cam-host')!;
    this.cameraPanel = new CameraCoachPanel({
      container: host,
      exerciseId: camId,
      exerciseTitle: step.name,
      totalSets,
      targetRepsPerSet: val,
      targetMode: mode,
      restBetweenSetsSec: 35,
      targetRepsLabel:
        mode === 'time'
          ? `${val}s ${lang === 'id' ? 'tahan benar' : 'clean hold'}`
          : `${val} ${lang === 'id' ? 'rep' : 'reps'}${totalSets > 1 ? ` × ${totalSets} set` : ''}`,
      voiceCoach: ctx.voiceCoach,
      debugDefault: ctx.profile.debugOverlayDefault,
      guideDefault: ctx.profile.targetGuideDefault,
      wearable: ctx.wearable,
      userAgeYears: ctx.profile.ageYears,
      onCompleteSet: (res) => {
        this.metronome.stop();
        this.totalCameraValid += res.validReps;
        this.totalCameraRejected += res.rejectedReps;
        this.advanceOrRest(container, program, ctx);
      },
      onCancel: () => {
        const msg =
          lang === 'id'
            ? 'Keluar dari sesi latihan sekarang?'
            : 'Exit this workout now?';
        if (!window.confirm(msg)) return;
        this.viewMode = 'list';
        this.render(container, program, ctx);
      },
    });
  }

  private async finishWorkout(
    container: HTMLElement,
    program: WorkoutProgram,
    dayNum: number,
    ctx: AppContext,
  ): Promise<void> {
    const durationSec = Math.max(60, Math.round((Date.now() - this.startedAtMs) / 1000));
    const kcal = Math.round(
      this.steps.reduce((sum, ex) => sum + ex.kcalEstimate, 0) *
        Math.max(0.3, this.completedCount / Math.max(1, this.steps.length)),
    );

    this.lastSessionHrMeta = buildWorkoutHeartRateMetadata(ctx.wearable);

    const historyEntry: WorkoutHistoryEntry = {
      id: `wk_${Date.now()}`,
      dateISO: ctx.todayISO,
      title: program.isChallenge ? `Day ${dayNum} — ${program.title}` : program.title,
      programId: program.id,
      dayNumber: dayNum,
      durationSec,
      kcal,
      completedExercises: this.completedCount,
      totalExercises: this.steps.length,
      cameraValidReps: this.totalCameraValid,
      cameraRejectedReps: this.totalCameraRejected,
      createdAtISO: new Date().toISOString(),
      ...this.lastSessionHrMeta,
    };
    await ctx.store.saveHistory(historyEntry);

    // Polite post-workout Health Connect refresh ONLY if already authorized by the user
    const hcAvail = ctx.wearable.healthConnect.checkAvailability();
    if (hcAvail.authorizationState === 'authorized' || hcAvail.authorizationState === 'partial') {
      const uid = ctx.syncClient.getStatus().user?.id ?? 'local_user';
      void ctx.wearable.healthSync.onWorkoutCompleted(uid);
    }

    const nextProfile = structuredClone(ctx.profile);
    if (program.isChallenge) {
      nextProfile.challengeProgress = {
        ...(nextProfile.challengeProgress ?? {}),
        [program.id]: Math.min(program.daysTotal, dayNum + 1),
      };
      await ctx.store.saveProfile(nextProfile);
    }

    const existingLog = ctx.dayLogs[ctx.todayISO];
    const dayLog: DayLog = {
      dateISO: ctx.todayISO,
      planWeek: ctx.prescribedToday.planWeek,
      dayType: ctx.prescribedToday.dayType,
      status: ctx.activeMinimumMode ? 'completed_minimum' : 'completed',
      reducedModeUsed: ctx.profile.reducedMode.active,
      minimumModeUsed: ctx.activeMinimumMode,
      setLogs: existingLog?.setLogs ?? [],
      progressionMessages: existingLog?.progressionMessages ?? [],
      notes: historyEntry.title,
      updatedAtISO: new Date().toISOString(),
    };
    await ctx.store.saveDayLog(dayLog);
    await ctx.refreshState(true);

    this.viewMode = 'summary';
    this.render(container, program, ctx);
  }

  private renderSummary(
    container: HTMLElement,
    program: WorkoutProgram,
    dayNum: number,
    ctx: AppContext,
  ): void {
    const durationMin = Math.max(1, Math.round((Date.now() - this.startedAtMs) / 60000));
    const kcal = Math.round(
      this.steps.reduce((sum, ex) => sum + ex.kcalEstimate, 0) *
        Math.max(0.3, this.completedCount / Math.max(1, this.steps.length)),
    );
    const lang = getLang();
    const isId = lang === 'id';
    const advice = getProgressiveOverloadAdvice(this.selectedRpe, ctx.profile.dumbbellIncrementKg, lang);
    const hrMeta = this.lastSessionHrMeta;
    const hrSummaryHtml =
      hrMeta.heartRateAverage !== undefined
        ? `
          <div class="panel-alt stack-sm">
            <div class="row-between">
              <strong class="small">${isId ? 'Ringkasan Detak Jantung Sesi' : 'Session Heart Rate Summary'}</strong>
              <span class="small muted">${escapeHtml(hrMeta.heartRateSource ?? 'BLE HR')}</span>
            </div>
            <div class="cd-status-grid">
              <div class="cd-stat-box">
                <span class="small muted">${isId ? 'Rata-rata BPM' : 'Average BPM'}</span>
                <strong class="tabular">${hrMeta.heartRateAverage} BPM</strong>
              </div>
              <div class="cd-stat-box">
                <span class="small muted">${isId ? 'Maks / Min BPM' : 'Max / Min BPM'}</span>
                <strong class="tabular">${hrMeta.heartRateMaximum ?? '--'} / ${hrMeta.heartRateMinimum ?? '--'} BPM</strong>
              </div>
            </div>
          </div>
        `
        : '';
    const challengeFooter = program.isChallenge
      ? dayNum >= program.daysTotal
        ? `<p class="small muted">${isId ? 'Luar biasa! Seluruh tantangan 28 hari telah tuntas.' : 'Awesome! Full 28-day challenge completed.'}</p>`
        : `<p class="small muted">${isId ? 'Berikutnya: Hari' : 'Next: Day'} ${dayNum}.</p>`
      : '';
    container.innerHTML = `
      <div class="panel stack-sm">
        <div class="kicker">${t('workout_saved')}</div>
        <h1>${escapeHtml(program.title)} — ${t('workout_complete')}</h1>
        <div class="home-metrics">
          <div class="metric-item">
            <span class="metric-label">${isId ? 'Selesai' : 'Completed'}</span>
            <span class="metric-value tabular">${this.completedCount}/${this.steps.length}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${isId ? 'Durasi' : 'Duration'}</span>
            <span class="metric-value tabular">${durationMin} ${t('mins')}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${isId ? 'AI Benar / Salah' : 'AI Clean / Faults'}</span>
            <span class="metric-value tabular">${this.totalCameraValid} / ${this.totalCameraRejected}</span>
          </div>
        </div>

        ${hrSummaryHtml}

        <div class="panel-alt stack-sm">
          <div class="row-between">
            <strong class="small">${isId ? 'Seberapa berat sesi ini? (RPE 6–10)' : 'Session Effort Rating (RPE 6–10)'}</strong>
            <span class="pro-badge-soft tabular">RPE ${this.selectedRpe}</span>
          </div>
          <div class="row">
            ${[6, 7, 8, 9, 10]
              .map(
                (r) =>
                  `<button class="pill-tab ${this.selectedRpe === r ? 'is-active' : ''}" data-rpe-pick="${r}">${r}</button>`,
              )
              .join('')}
          </div>
          <p id="rpe-advice-txt" class="small muted" style="margin:0">${escapeHtml(advice.message)}</p>
        </div>

        ${challengeFooter}
        <button id="btn-share-card" class="btn btn-full">${isId ? 'Buat & Bagikan Kartu Latihan (PNG)' : 'Create & Share Workout Card (PNG)'}</button>
        <div id="share-card-status" class="small muted" style="text-align:center"></div>
        <div class="row">
          <button id="btn-sum-report" class="hw-pill-cta" style="flex:1;height:46px">${t('view_report')}</button>
          <button id="btn-sum-home" class="btn btn-pill">${t('done')}</button>
        </div>
      </div>
    `;

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-rpe-pick]')) {
      btn.addEventListener('click', () => {
        this.selectedRpe = Number(btn.dataset['rpePick']);
        this.renderSummary(container, program, dayNum, ctx);
      });
    }

    container.querySelector('#btn-share-card')?.addEventListener('click', async () => {
      const statusEl = container.querySelector('#share-card-status');
      if (statusEl) statusEl.textContent = isId ? 'Membuat kartu latihan...' : 'Generating share card...';
      const { generateAndShareWorkoutCard } = await import('../components/ShareCardGenerator');
      const user = ctx.syncClient.getStatus().user;
      const mode = await generateAndShareWorkoutCard({
        userName: user?.displayName ?? 'Saitama Athlete',
        workoutTitle: program.title,
        dateISO: ctx.todayISO,
        durationMin,
        kcal,
        completedExercises: this.completedCount,
        totalExercises: this.steps.length,
        aiCleanReps: this.totalCameraValid,
        aiFaultReps: this.totalCameraRejected,
        rpe: this.selectedRpe,
      });
      if (statusEl) {
        statusEl.textContent =
          mode === 'shared'
            ? isId ? 'Kartu latihan berhasil dibagikan!' : 'Workout card shared!'
            : isId ? 'Kartu latihan PNG berhasil diunduh!' : 'Workout card PNG downloaded!';
      }
    });

    container.querySelector('#btn-sum-report')?.addEventListener('click', () => ctx.navigate('report'));
    container.querySelector('#btn-sum-home')?.addEventListener('click', () => ctx.navigate('today'));
  }
}
