import { renderDemoCanvas } from '../../cv/exercises/formDemoAnimator';
import type { WorkoutProgram, WorkoutStep } from '../../domain/workouts';
import type { DayLog, WorkoutHistoryEntry } from '../../domain/types';
import { CameraCoachPanel } from '../components/CameraCoachPanel';
import type { AppContext } from '../context';

/**
 * Replicates Home Workout UI.mp4's Day Detail -> Exercise Detail Sheet (with editable REPS,
 * animated skeletal demo, INSTRUCTIONS, FOCUS AREA) -> Guided AI Camera / Timer Workout Player.
 */
export class ProgramDetailController {
  private cameraPanel: CameraCoachPanel | null = null;
  private modalRaf: number | null = null;
  private timerInterval: number | null = null;
  private viewMode: 'list' | 'playing' | 'summary' = 'list';
  private inspectIdx: number | null = null;
  private playIdx = 0;
  private customTargets = new Map<number, number>();
  private startedAtMs = 0;
  private totalCameraValid = 0;
  private totalCameraRejected = 0;
  private completedCount = 0;
  private timerLeft = 0;

  dispose(): void {
    this.cameraPanel?.dispose();
    this.cameraPanel = null;
    if (this.modalRaf !== null) {
      cancelAnimationFrame(this.modalRaf);
      this.modalRaf = null;
    }
    if (this.timerInterval !== null) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  resetForProgram(): void {
    this.dispose();
    this.viewMode = 'list';
    this.inspectIdx = null;
    this.playIdx = 0;
    this.customTargets.clear();
    this.totalCameraValid = 0;
    this.totalCameraRejected = 0;
    this.completedCount = 0;
  }

  private targetFor(step: WorkoutStep, idx: number): number {
    return this.customTargets.get(idx) ?? step.targetValue;
  }

  render(container: HTMLElement, program: WorkoutProgram, ctx: AppContext): void {
    this.dispose();
    const dayNum = ctx.profile.challengeProgress?.[program.id] ?? 1;

    if (this.viewMode === 'summary') {
      this.renderSummary(container, program, dayNum, ctx);
      return;
    }

    if (this.viewMode === 'playing') {
      this.renderPlayer(container, program, dayNum, ctx);
      return;
    }

    const rowsHtml = program.exercises
      .map((ex, i) => {
        const val = this.targetFor(ex, i);
        const valLabel =
          ex.mode === 'time'
            ? `00:${String(val).padStart(2, '0')}`
            : `x${val}${ex.sets && ex.sets > 1 ? ` (${ex.sets} sets)` : ''}`;
        const aiTag = ex.cameraId ? 'AI Camera Form' : ex.mode === 'time' ? 'Timer' : 'Manual';
        return `
          <button class="ex-list-row" data-inspect-idx="${i}">
            <div class="ex-thumb">${ex.cameraId ? 'AI' : ex.mode === 'time' ? 'TM' : 'DB'}</div>
            <div class="ex-row-body">
              <div class="ex-row-title">${ex.name}</div>
              <div class="small muted tabular">${valLabel} &nbsp;|&nbsp; ${aiTag}</div>
            </div>
            <span class="small accent-text" style="font-weight:600">Details</span>
          </button>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="stack">
        <div class="hw-hero tone-${program.cardTone}">
          <img class="hw-card-bg" src="${program.image}" alt="${program.title}" />
          <div class="hw-card-scrim"></div>
          <div class="hw-card-content">
            <div class="row-between">
              <button id="btn-prog-back" class="btn btn-sm btn-pill hw-ghost-btn">&larr; Back</button>
              <span class="small" style="color:rgba(255,255,255,0.9)">${program.equipment}</span>
            </div>
            <div style="margin-top:12px">
              <div class="hw-hero-kicker">${program.isChallenge ? `DAY ${dayNum} OF ${program.daysTotal}` : program.bodyFocus ?? program.category}</div>
              <h1 style="margin:3px 0 4px;color:#fff">${program.title}</h1>
              <div class="small tabular" style="color:rgba(255,255,255,0.9)">${program.durationMins} mins &nbsp;&bull;&nbsp; ${program.exercises.length} Exercises</div>
            </div>
            <button id="btn-prog-start-top" class="btn btn-primary btn-full" style="margin-top:10px">Start Workout</button>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2>Exercises</h2>
            <span class="small muted">Tap any exercise to view demo & edit reps</span>
          </div>
          <div class="ex-list">
            ${rowsHtml}
          </div>
        </div>

        <button id="btn-prog-start-bottom" class="btn btn-primary btn-full">Start</button>

        <div id="ex-detail-modal-host"></div>
      </div>
    `;

    container.querySelector('#btn-prog-back')?.addEventListener('click', () => {
      ctx.navigate('today');
    });

    const startWorkout = () => {
      this.viewMode = 'playing';
      this.playIdx = 0;
      this.startedAtMs = Date.now();
      this.totalCameraValid = 0;
      this.totalCameraRejected = 0;
      this.completedCount = 0;
      this.render(container, program, ctx);
    };
    container.querySelector('#btn-prog-start-top')?.addEventListener('click', startWorkout);
    container.querySelector('#btn-prog-start-bottom')?.addEventListener('click', startWorkout);

    for (const rowBtn of container.querySelectorAll<HTMLButtonElement>('[data-inspect-idx]')) {
      rowBtn.addEventListener('click', () => {
        this.inspectIdx = Number(rowBtn.dataset['inspectIdx']);
        this.renderInspectModal(container, program, ctx);
      });
    }

    if (this.inspectIdx !== null) {
      this.renderInspectModal(container, program, ctx);
    }
  }

  private renderInspectModal(
    container: HTMLElement,
    program: WorkoutProgram,
    ctx: AppContext,
  ): void {
    const host = container.querySelector<HTMLElement>('#ex-detail-modal-host');
    if (!host || this.inspectIdx === null) return;
    if (this.modalRaf !== null) {
      cancelAnimationFrame(this.modalRaf);
      this.modalRaf = null;
    }

    const idx = this.inspectIdx;
    const step = program.exercises[idx];
    if (!step) return;
    const val = this.targetFor(step, idx);

    host.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-sheet stack-sm" role="dialog" aria-label="${step.name}">
          <div class="row-between">
            <h2 style="margin:0;text-transform:uppercase">${step.name}</h2>
            <span class="small muted tabular">${idx + 1}/${program.exercises.length}</span>
          </div>

          ${
            step.cameraId
              ? `<div class="demo-canvas-wrap"><canvas id="inspect-demo-canvas" class="demo-canvas" width="480" height="220" style="height:200px"></canvas></div>`
              : `<div class="panel-alt small muted">Manual / timed movement — follow the form instructions below.</div>`
          }

          <div class="row-between panel-alt">
            <strong class="small">${step.mode === 'time' ? 'SECONDS' : 'REPS'}</strong>
            <div class="row">
              <button id="btn-rep-minus" class="btn btn-sm">-</button>
              <strong id="val-rep-num" class="tabular" style="min-width:44px;text-align:center;font-size:18px">${val}</strong>
              <button id="btn-rep-plus" class="btn btn-sm">+</button>
            </div>
          </div>

          <div>
            <div class="kicker">Instructions</div>
            <ul class="clean-list">
              ${step.instructions.map((line) => `<li>${line}</li>`).join('')}
            </ul>
          </div>

          <div>
            <div class="kicker">Focus Area</div>
            <div class="small">${step.focusAreas.join('  •  ')}</div>
          </div>

          <div class="row-between" style="margin-top:6px">
            <div class="row">
              <button id="btn-mod-prev" class="btn btn-sm" ${idx === 0 ? 'disabled' : ''}>Prev</button>
              <button id="btn-mod-next" class="btn btn-sm" ${idx >= program.exercises.length - 1 ? 'disabled' : ''}>Next</button>
            </div>
            <button id="btn-mod-close" class="btn btn-primary btn-sm" style="min-width:110px">Close</button>
          </div>
        </div>
      </div>
    `;

    if (step.cameraId) {
      const canvas = host.querySelector<HTMLCanvasElement>('#inspect-demo-canvas');
      const ctx2d = canvas?.getContext('2d');
      const startTs = performance.now();
      const camId = step.cameraId;
      const tick = (now: number) => {
        if (!canvas || !ctx2d || this.inspectIdx !== idx) return;
        const cycleT = ((now - startTs) % 3000) / 3000;
        renderDemoCanvas(
          ctx2d,
          canvas.width,
          canvas.height,
          camId,
          cycleT,
          {
            bg: '#f0f2f5',
            floor: '#adb4be',
            bone: '#111316',
            accent: '#1d4ed8',
            muted: '#8c95a2',
            text: '#374151',
            guide: '#1d4ed8',
          },
          false,
        );
        this.modalRaf = requestAnimationFrame(tick);
      };
      this.modalRaf = requestAnimationFrame(tick);
    }

    host.querySelector('#btn-rep-minus')?.addEventListener('click', () => {
      const next = Math.max(1, this.targetFor(step, idx) - (step.mode === 'time' ? 5 : 1));
      this.customTargets.set(idx, next);
      const el = host.querySelector('#val-rep-num');
      if (el) el.textContent = String(next);
    });
    host.querySelector('#btn-rep-plus')?.addEventListener('click', () => {
      const next = Math.min(200, this.targetFor(step, idx) + (step.mode === 'time' ? 5 : 1));
      this.customTargets.set(idx, next);
      const el = host.querySelector('#val-rep-num');
      if (el) el.textContent = String(next);
    });
    host.querySelector('#btn-mod-prev')?.addEventListener('click', () => {
      this.inspectIdx = Math.max(0, idx - 1);
      this.renderInspectModal(container, program, ctx);
    });
    host.querySelector('#btn-mod-next')?.addEventListener('click', () => {
      this.inspectIdx = Math.min(program.exercises.length - 1, idx + 1);
      this.renderInspectModal(container, program, ctx);
    });
    const close = () => {
      this.inspectIdx = null;
      this.render(container, program, ctx);
    };
    host.querySelector('#btn-mod-close')?.addEventListener('click', close);
    host.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) close();
    });
  }

  private renderPlayer(
    container: HTMLElement,
    program: WorkoutProgram,
    dayNum: number,
    ctx: AppContext,
  ): void {
    const step = program.exercises[this.playIdx];
    if (!step) {
      void this.finishWorkout(container, program, dayNum, ctx);
      return;
    }

    const val = this.targetFor(step, this.playIdx);
    const header = `
      <div class="panel row-between">
        <div>
          <div class="kicker">${program.title} &nbsp;|&nbsp; Exercise ${this.playIdx + 1} of ${program.exercises.length}</div>
          <h2 style="margin:0">${step.name}</h2>
        </div>
        <button id="btn-quit-player" class="btn btn-sm">Exit</button>
      </div>
    `;

    if (step.cameraId) {
      container.innerHTML = `<div class="stack">${header}<div id="player-cam-host"></div></div>`;
      container.querySelector('#btn-quit-player')?.addEventListener('click', () => {
        this.viewMode = 'list';
        this.render(container, program, ctx);
      });
      const host = container.querySelector<HTMLElement>('#player-cam-host')!;
      this.cameraPanel = new CameraCoachPanel({
        container: host,
        exerciseId: step.cameraId,
        targetRepsLabel: `${val} reps${step.sets && step.sets > 1 ? ` x ${step.sets} sets` : ''}`,
        voiceCoach: ctx.voiceCoach,
        debugDefault: ctx.profile.debugOverlayDefault,
        guideDefault: ctx.profile.targetGuideDefault,
        onCompleteSet: (res) => {
          this.totalCameraValid += res.validReps;
          this.totalCameraRejected += res.rejectedReps;
          this.completedCount += 1;
          this.playIdx += 1;
          this.render(container, program, ctx);
        },
        onCancel: () => {
          this.viewMode = 'list';
          this.render(container, program, ctx);
        },
      });
      return;
    }

    this.timerLeft = val;
    container.innerHTML = `
      <div class="stack">
        ${header}
        <div class="panel stack-sm">
          <div class="kicker">${step.mode === 'time' ? 'Timed Hold / Interval' : 'Manual Strength Exercise'}</div>
          <div id="player-big-val" class="rep-big-number" style="text-align:center">${step.mode === 'time' ? `${this.timerLeft}s` : `x${val}`}</div>
          <ul class="clean-list">
            ${step.instructions.map((l) => `<li>${l}</li>`).join('')}
          </ul>
          <div class="row" style="margin-top:8px">
            ${step.mode === 'time' ? '<button id="btn-start-timer" class="btn btn-primary" style="flex:1">Start Timer</button>' : ''}
            <button id="btn-next-ex" class="btn ${step.mode === 'time' ? '' : 'btn-primary'}" style="flex:1">Complete & Next</button>
            <button id="btn-skip-ex" class="btn">Skip</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btn-quit-player')?.addEventListener('click', () => {
      this.viewMode = 'list';
      this.render(container, program, ctx);
    });
    container.querySelector('#btn-next-ex')?.addEventListener('click', () => {
      this.completedCount += 1;
      this.playIdx += 1;
      this.render(container, program, ctx);
    });
    container.querySelector('#btn-skip-ex')?.addEventListener('click', () => {
      this.playIdx += 1;
      this.render(container, program, ctx);
    });
    container.querySelector('#btn-start-timer')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      if (this.timerInterval !== null) {
        window.clearInterval(this.timerInterval);
        this.timerInterval = null;
        btn.textContent = 'Resume Timer';
        return;
      }
      btn.textContent = 'Pause Timer';
      this.timerInterval = window.setInterval(() => {
        this.timerLeft -= 1;
        const el = container.querySelector('#player-big-val');
        if (el) el.textContent = `${Math.max(0, this.timerLeft)}s`;
        if (this.timerLeft <= 0) {
          if (this.timerInterval !== null) window.clearInterval(this.timerInterval);
          this.timerInterval = null;
          ctx.voiceCoach.speakImmediate('Exercise complete.');
          this.completedCount += 1;
          this.playIdx += 1;
          this.render(container, program, ctx);
        }
      }, 1000);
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
      program.exercises.reduce((sum, ex) => sum + ex.kcalEstimate, 0) *
        Math.max(0.3, this.completedCount / Math.max(1, program.exercises.length)),
    );

    const historyEntry: WorkoutHistoryEntry = {
      id: `wk_${Date.now()}`,
      dateISO: ctx.todayISO,
      title: program.isChallenge ? `Day ${dayNum} — ${program.title}` : program.title,
      programId: program.id,
      dayNumber: dayNum,
      durationSec,
      kcal,
      completedExercises: this.completedCount,
      totalExercises: program.exercises.length,
      cameraValidReps: this.totalCameraValid,
      cameraRejectedReps: this.totalCameraRejected,
      createdAtISO: new Date().toISOString(),
    };
    await ctx.store.saveHistory(historyEntry);

    // Advance challenge day progress
    const nextProfile = structuredClone(ctx.profile);
    if (program.isChallenge) {
      nextProfile.challengeProgress = {
        ...(nextProfile.challengeProgress ?? {}),
        [program.id]: Math.min(program.daysTotal, dayNum + 1),
      };
      await ctx.store.saveProfile(nextProfile);
    }

    // Mark today's adherence log as completed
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
    container.innerHTML = `
      <div class="panel stack-sm">
        <div class="kicker">Workout Saved & Synced</div>
        <h1>${program.title} Complete</h1>
        <p class="muted">Saved to your History and synced with your cPanel account when signed in.</p>
        <div class="home-metrics">
          <div class="metric-item">
            <span class="metric-label">Completed</span>
            <span class="metric-value tabular">${this.completedCount}/${program.exercises.length}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">Duration</span>
            <span class="metric-value tabular">${durationMin} min</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">AI Clean / Fault</span>
            <span class="metric-value tabular">${this.totalCameraValid} / ${this.totalCameraRejected}</span>
          </div>
        </div>
        ${program.isChallenge ? `<p class="small muted">Next session unlocked: Day ${dayNum}.</p>` : ''}
        <div class="row">
          <button id="btn-sum-report" class="btn btn-primary" style="flex:1">View Report</button>
          <button id="btn-sum-home" class="btn">Back to Training</button>
        </div>
      </div>
    `;
    container.querySelector('#btn-sum-report')?.addEventListener('click', () => ctx.navigate('report'));
    container.querySelector('#btn-sum-home')?.addEventListener('click', () => ctx.navigate('today'));
  }
}
