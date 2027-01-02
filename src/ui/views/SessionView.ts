import type { CameraExerciseId } from '../../cv/types';
import { EXERCISE_CATALOG } from '../../domain/exercises';
import { evaluateNextWeight } from '../../domain/progression';
import type {
  DayLog,
  ExerciseId,
  SetLogEntry,
  StrengthExerciseId,
} from '../../domain/types';
import { CameraCoachPanel } from '../components/CameraCoachPanel';
import type { AppContext } from '../context';

interface SessionTask {
  exerciseId: ExerciseId;
  name: string;
  targetSets: number;
  minReps: number;
  maxReps: number;
  unit: 'reps' | 'seconds' | 'reps/leg';
  weightKg: number | null;
  cameraSupported: boolean;
  cameraId?: CameraExerciseId;
  manualReason?: string;
  isFinisher: boolean;
  isIsometric: boolean;
}

export class SessionViewController {
  private cameraPanel: CameraCoachPanel | null = null;
  private activeCameraTaskIdx: number | null = null;
  private activeTimerTaskIdx: number | null = null;
  private timerInterval: number | null = null;
  private timerSecLeft = 0;
  private sessionLogs: SetLogEntry[] = [];
  private currentDateISO = '';
  private completionMessages: string[] = [];

  dispose(): void {
    this.cameraPanel?.dispose();
    this.cameraPanel = null;
    if (this.timerInterval !== null) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private buildTasks(ctx: AppContext): SessionTask[] {
    const d = ctx.prescribedToday;
    const minMode = ctx.activeMinimumMode;

    if (d.isPreStart) {
      // Pre-start quick launch puts Bodyweight Squat first so phone testing is immediate
      const squatTask: SessionTask = {
        exerciseId: 'squat',
        name: 'Bodyweight Squat (Form Test)',
        targetSets: minMode ? 2 : 3,
        minReps: 8,
        maxReps: 12,
        unit: 'reps',
        weightKg: null,
        cameraSupported: true,
        cameraId: 'squat',
        isFinisher: true,
        isIsometric: false,
      };
      const firstStrength = d.strength[0];
      const extras: SessionTask[] = firstStrength
        ? [
            {
              exerciseId: firstStrength.exerciseId,
              name: firstStrength.name,
              targetSets: 2,
              minReps: firstStrength.minReps,
              maxReps: firstStrength.maxReps,
              unit: firstStrength.unit,
              weightKg: firstStrength.targetWeightKg,
              cameraSupported: firstStrength.cameraSupported,
              ...(firstStrength.cameraId ? { cameraId: firstStrength.cameraId } : {}),
              isFinisher: false,
              isIsometric: false,
            },
          ]
        : [];
      return [squatTask, ...extras];
    }

    const strengthTasks: SessionTask[] = (minMode ? d.strength.slice(0, 1) : d.strength).map(
      (ex) => ({
        exerciseId: ex.exerciseId,
        name: ex.name,
        targetSets: minMode ? 2 : ex.sets,
        minReps: ex.minReps,
        maxReps: ex.maxReps,
        unit: ex.unit,
        weightKg: ex.targetWeightKg,
        cameraSupported: ex.cameraSupported,
        ...(ex.cameraId ? { cameraId: ex.cameraId } : {}),
        ...(ex.manualReason ? { manualReason: ex.manualReason } : {}),
        isFinisher: false,
        isIsometric: Boolean(EXERCISE_CATALOG[ex.exerciseId].isIsometric),
      }),
    );

    const finisherTasks: SessionTask[] = d.finishers.map((f) => ({
      exerciseId: f.exerciseId,
      name: `${f.name} (Saitama Finisher)`,
      targetSets: minMode ? 1 : f.suggestedSets.length,
      minReps: minMode
        ? Math.max(4, Math.round(f.totalTargetReps * 0.35))
        : (f.suggestedSets[f.suggestedSets.length - 1] ?? 10),
      maxReps: minMode
        ? Math.max(6, Math.round(f.totalTargetReps * 0.45))
        : (f.suggestedSets[0] ?? 10),
      unit: 'reps',
      weightKg: null,
      cameraSupported: true,
      cameraId: f.cameraId,
      isFinisher: true,
      isIsometric: false,
    }));

    return [...strengthTasks, ...finisherTasks];
  }

  render(container: HTMLElement, ctx: AppContext): void {
    this.dispose();
    if (this.currentDateISO !== ctx.todayISO) {
      this.currentDateISO = ctx.todayISO;
      this.sessionLogs = [...(ctx.dayLogs[ctx.todayISO]?.setLogs ?? [])];
      this.completionMessages = [...(ctx.dayLogs[ctx.todayISO]?.progressionMessages ?? [])];
      this.activeCameraTaskIdx = null;
      this.activeTimerTaskIdx = null;
    }

    const d = ctx.prescribedToday;
    const tasks = this.buildTasks(ctx);

    if (this.activeCameraTaskIdx !== null && tasks[this.activeCameraTaskIdx]) {
      const task = tasks[this.activeCameraTaskIdx]!;
      const doneSets = this.sessionLogs.filter((l) => l.exerciseId === task.exerciseId).length;
      const targetStr =
        task.minReps === task.maxReps
          ? `${task.maxReps} ${task.unit}`
          : `${task.minReps}-${task.maxReps} ${task.unit}`;
      container.innerHTML = `<div id="session-camera-host"></div>`;
      const host = container.querySelector<HTMLElement>('#session-camera-host')!;
      this.cameraPanel = new CameraCoachPanel({
        container: host,
        exerciseId: task.cameraId!,
        targetRepsLabel: `Set ${doneSets + 1}/${task.targetSets}: ${targetStr}${task.weightKg ? ` @ ${task.weightKg} kg` : ''}`,
        voiceCoach: ctx.voiceCoach,
        debugDefault: ctx.profile.debugOverlayDefault,
        guideDefault: ctx.profile.targetGuideDefault,
        wearable: ctx.wearable,
        userAgeYears: ctx.profile.ageYears,
        onCompleteSet: (res) => {
          this.sessionLogs.push({
            exerciseId: task.exerciseId,
            setIndex: doneSets + 1,
            weightKg: task.weightKg,
            targetReps: task.maxReps,
            actualReps: res.validReps,
            goodForm: res.goodForm,
            rejectedReps: res.rejectedReps,
            loggedVia: res.loggedVia,
            timestampISO: new Date().toISOString(),
          });
          this.activeCameraTaskIdx = null;
          this.render(container, ctx);
        },
        onCancel: () => {
          this.activeCameraTaskIdx = null;
          this.render(container, ctx);
        },
      });
      return;
    }

    const cardsHtml = tasks
      .map((t, idx) => {
        const logged = this.sessionLogs.filter((l) => l.exerciseId === t.exerciseId);
        const targetText =
          t.minReps === t.maxReps
            ? `${t.targetSets} x ${t.maxReps} ${t.unit}`
            : `${t.targetSets} x ${t.minReps}-${t.maxReps} ${t.unit}`;
        const wtText = t.weightKg && t.weightKg > 0 ? ` @ ${t.weightKg} kg DB` : '';
        const logRows = logged
          .map(
            (l) =>
              `<div class="small tabular muted">Set ${l.setIndex}: ${l.actualReps} ${t.unit}${l.weightKg ? ` @ ${l.weightKg} kg` : ''} | ${l.goodForm ? 'Clean' : 'Fault'}${l.rejectedReps > 0 ? ` (${l.rejectedReps} rejected)` : ''} | ${l.loggedVia}</div>`,
          )
          .join('');

        return `
          <div class="panel stack-sm">
            <div class="row-between">
              <div>
                <h3>${t.name}</h3>
                <div class="small muted tabular">${targetText}${wtText} &nbsp;|&nbsp; Logged: ${logged.length}/${t.targetSets} sets</div>
              </div>
              <div class="row">
                ${
                  t.cameraSupported && t.cameraId
                    ? `<button class="btn btn-sm btn-primary" data-cam-idx="${idx}">Start Camera Set</button>`
                    : ''
                }
                ${
                  t.isIsometric
                    ? `<button class="btn btn-sm" data-timer-idx="${idx}">${this.activeTimerTaskIdx === idx ? 'Stop Timer' : `Start ${t.maxReps}s Timer`}</button>`
                    : ''
                }
                <button class="btn btn-sm" data-manual-idx="${idx}">+ Log Set Manually</button>
              </div>
            </div>
            ${!t.cameraSupported && t.manualReason ? `<p class="disclosure-note" style="margin:0">${t.manualReason}</p>` : ''}
            ${this.activeTimerTaskIdx === idx ? `<div id="iso-timer-display" class="rep-big-number" style="font-size:3.5rem;text-align:left">${this.timerSecLeft}s</div>` : ''}
            ${logRows ? `<div class="stack-sm" style="gap:3px">${logRows}</div>` : ''}
            <div id="manual-form-${idx}" style="display:none" class="panel-alt stack-sm">
              <div class="grid-2">
                <div class="field">
                  <label>Actual ${t.unit}</label>
                  <input id="mf-reps-${idx}" class="input tabular" type="number" min="0" max="300" value="${t.maxReps}" />
                </div>
                ${
                  t.weightKg !== null && t.weightKg > 0
                    ? `<div class="field"><label>Weight per DB (kg)</label><input id="mf-wt-${idx}" class="input tabular" type="number" step="0.25" max="${ctx.profile.maxDumbbellKg}" value="${t.weightKg}" /></div>`
                    : `<div class="field"><label>Form Quality</label><select id="mf-form-${idx}" class="select"><option value="yes">Clean full range</option><option value="no">Fault / short range</option></select></div>`
                }
              </div>
              ${
                t.weightKg !== null && t.weightKg > 0
                  ? `<label class="small" style="display:flex;align-items:center;gap:6px"><input id="mf-good-${idx}" type="checkbox" checked /> All reps reached full range with clean form</label>`
                  : ''
              }
              <div class="row">
                <button class="btn btn-sm btn-primary" data-mf-save="${idx}">Save Manual Set</button>
                <button class="btn btn-sm" data-mf-cancel="${idx}">Cancel</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="stack">
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${ctx.todayISO} &nbsp;|&nbsp; ${ctx.activeMinimumMode ? '10-Minute Minimum Mode' : 'Full Session'}</div>
              <h1>${d.title}</h1>
            </div>
            <button id="btn-back-home" class="btn btn-sm">Back to Today</button>
          </div>
          <p class="small muted" style="margin:0">Camera sets show the target form demonstration first and count only clean full-range reps. Exercises where the camera cannot reliably see joint depth are explicitly labeled for manual/timer logging.</p>
        </div>

        ${cardsHtml}

        ${
          this.completionMessages.length > 0
            ? `<div class="panel stack-sm"><h3>Progression Evaluation</h3><ul class="clean-list">${this.completionMessages.map((m) => `<li>${m}</li>`).join('')}</ul></div>`
            : ''
        }

        <div class="panel row-between">
          <div class="small muted">Finish to save today's adherence log and evaluate double progression (+${ctx.profile.dumbbellIncrementKg} kg only when all sets hit top reps cleanly).</div>
          <button id="btn-complete-session" class="btn btn-primary">Complete Session</button>
        </div>
      </div>
    `;

    container.querySelector('#btn-back-home')?.addEventListener('click', () => ctx.navigate('today'));

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-cam-idx]')) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset['camIdx']);
        this.activeCameraTaskIdx = idx;
        this.render(container, ctx);
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-manual-idx]')) {
      btn.addEventListener('click', () => {
        const idx = btn.dataset['manualIdx'];
        const form = container.querySelector<HTMLElement>(`#manual-form-${idx}`);
        if (form) form.style.display = form.style.display === 'none' ? 'flex' : 'none';
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-mf-cancel]')) {
      btn.addEventListener('click', () => {
        const idx = btn.dataset['mfCancel'];
        const form = container.querySelector<HTMLElement>(`#manual-form-${idx}`);
        if (form) form.style.display = 'none';
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-mf-save]')) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset['mfSave']);
        const t = tasks[idx];
        if (!t) return;
        const reps = Math.max(
          0,
          Math.round(Number(container.querySelector<HTMLInputElement>(`#mf-reps-${idx}`)?.value ?? t.maxReps)),
        );
        const wtInput = container.querySelector<HTMLInputElement>(`#mf-wt-${idx}`);
        const wt = wtInput ? Math.min(ctx.profile.maxDumbbellKg, Number(wtInput.value) || 0) : t.weightKg;
        const goodChk = container.querySelector<HTMLInputElement>(`#mf-good-${idx}`);
        const goodSel = container.querySelector<HTMLSelectElement>(`#mf-form-${idx}`);
        const goodForm = goodChk ? goodChk.checked : goodSel ? goodSel.value === 'yes' : true;
        const doneCount = this.sessionLogs.filter((l) => l.exerciseId === t.exerciseId).length;
        this.sessionLogs.push({
          exerciseId: t.exerciseId,
          setIndex: doneCount + 1,
          weightKg: wt,
          targetReps: t.maxReps,
          actualReps: reps,
          goodForm,
          rejectedReps: 0,
          loggedVia: 'manual',
          timestampISO: new Date().toISOString(),
        });
        this.render(container, ctx);
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-timer-idx]')) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset['timerIdx']);
        const t = tasks[idx];
        if (!t) return;
        if (this.activeTimerTaskIdx === idx) {
          this.dispose();
          this.activeTimerTaskIdx = null;
          this.render(container, ctx);
          return;
        }
        this.dispose();
        this.activeTimerTaskIdx = idx;
        this.timerSecLeft = t.maxReps;
        this.render(container, ctx);
        this.timerInterval = window.setInterval(() => {
          this.timerSecLeft -= 1;
          const el = container.querySelector('#iso-timer-display');
          if (el) el.textContent = `${Math.max(0, this.timerSecLeft)}s`;
          if (this.timerSecLeft <= 0) {
            const doneCount = this.sessionLogs.filter((l) => l.exerciseId === t.exerciseId).length;
            this.sessionLogs.push({
              exerciseId: t.exerciseId,
              setIndex: doneCount + 1,
              weightKg: null,
              targetReps: t.maxReps,
              actualReps: t.maxReps,
              goodForm: true,
              rejectedReps: 0,
              loggedVia: 'timer',
              timestampISO: new Date().toISOString(),
            });
            ctx.voiceCoach.speakImmediate('Hold complete. Set logged.');
            this.activeTimerTaskIdx = null;
            this.render(container, ctx);
          }
        }, 1000);
      });
    }

    container.querySelector('#btn-complete-session')?.addEventListener('click', async () => {
      const messages: string[] = [];
      const nextProfile = structuredClone(ctx.profile);

      if (!d.isPreStart) {
        for (const t of tasks) {
          if (t.isFinisher || !t.weightKg || t.weightKg <= 0) continue;
          const sets = this.sessionLogs.filter((l) => l.exerciseId === t.exerciseId);
          if (sets.length === 0) continue;
          const evalRes = evaluateNextWeight({
            exerciseName: t.name,
            currentWeightKg: t.weightKg,
            sets,
            prescribedSets: t.targetSets,
            topReps: t.maxReps,
            incrementKg: nextProfile.dumbbellIncrementKg,
            maxWeightKg: nextProfile.maxDumbbellKg,
            isDeload: d.isDeload,
            isReducedMode: d.isReducedMode || ctx.activeMinimumMode,
          });
          messages.push(evalRes.message);
          if (evalRes.increased) {
            nextProfile.workingWeightsKg[t.exerciseId as StrengthExerciseId] = evalRes.nextWeightKg;
          }
        }
      } else {
        messages.push('Pre-start practice session saved. Plan progression begins Monday 4 January 2027.');
      }

      const dayLog: DayLog = {
        dateISO: ctx.todayISO,
        planWeek: d.planWeek,
        dayType: d.dayType,
        status: ctx.activeMinimumMode ? 'completed_minimum' : 'completed',
        reducedModeUsed: d.isReducedMode,
        ...(d.isReducedMode && d.reducedReason ? { reducedReason: d.reducedReason } : {}),
        minimumModeUsed: ctx.activeMinimumMode,
        setLogs: this.sessionLogs,
        progressionMessages: messages,
        notes: '',
        updatedAtISO: new Date().toISOString(),
      };

      this.completionMessages = messages;
      await ctx.store.saveProfile(nextProfile);
      await ctx.store.saveDayLog(dayLog);
      await ctx.refreshState(true);
      this.render(container, ctx);
    });
  }
}
