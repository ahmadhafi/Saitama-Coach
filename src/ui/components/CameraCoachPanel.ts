import { VoiceCoach } from '../../audio/voiceCoach';
import { getLang, translateBanner } from '../../i18n/translations';
import { renderPoseOverlay } from '../../cv/debugOverlay';
import { renderExerciseVisual, resolveMovementVisualId } from '../../cv/exercises/movementVisuals';
import { getCameraExerciseSpec } from '../../cv/exercises';
import { LocalPoseEngine } from '../../cv/poseEngine';
import type { WearableManager } from '../../services/wearable';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { computeHeartRateZone } from './LiveHeartRateUiHelpers';
import type {
  CameraExerciseId,
  ExerciseAnalyzer,
  FrameAnalysis,
  NormalizedLandmark,
} from '../../cv/types';

export interface CameraSetCompletion {
  validReps: number;
  rejectedReps: number;
  setsCompleted?: number;
  loggedVia: 'camera' | 'manual';
  goodForm: boolean;
  lastFaultCode?: string;
}

export interface CameraCoachPanelOptions {
  container: HTMLElement;
  exerciseId: CameraExerciseId;
  exerciseTitle?: string;
  targetRepsLabel: string;
  totalSets?: number;
  targetRepsPerSet?: number;
  targetMode?: 'reps' | 'time';
  restBetweenSetsSec?: number;
  voiceCoach: VoiceCoach;
  debugDefault: boolean;
  guideDefault: boolean;
  /** Optional BLE wearable manager for non-blocking live BPM/zone HUD (never counts reps!) */
  wearable?: WearableManager;
  userAgeYears?: number;
  onCompleteSet(result: CameraSetCompletion): void;
  onCancel?(): void;
}

interface ResolvedGuidance {
  stageLabel: string;
  countedRules: string[];
  rejectedRules: string[];
  cameraAngle: string;
  cameraHeight: string;
  cameraDistance: string;
  orientationHint: string;
  disclosure: string;
}

function resolveExerciseGuidance(
  displayName: string,
  spec: ReturnType<typeof getCameraExerciseSpec>,
  lang: 'id' | 'en',
): ResolvedGuidance {
  const visId = resolveMovementVisualId(displayName, spec.id);
  const isId = lang === 'id';

  if (visId === 'jumping_jacks') {
    return {
      stageLabel: isId ? 'Kardio Aerobik' : 'Aerobic Cardio',
      countedRules: isId
        ? ['Lompat buka kedua kaki lebar sambil angkat kedua tangan tinggi di atas kepala', 'Mendarat kembali kaki rapat & tangan turun untuk menghitung 1 rep']
        : ['Jump feet wide while raising BOTH arms high overhead', 'Jump feet back together & lower arms to complete 1 rep'],
      rejectedRules: isId
        ? ['Hanya mengangkat tangan tanpa melompat buka kaki', 'Melompat tanpa mengangkat kedua tangan ke atas kepala', 'Kaki terpotong keluar dari bingkai kamera']
        : ['Raising arms WITHOUT jumping/opening feet', 'Jumping feet WITHOUT raising both arms overhead', 'Feet cut off from camera frame'],
      cameraAngle: isId ? 'Menghadap depan penuh (kepala sampai kaki)' : 'Full front view (head to toe)',
      cameraHeight: isId ? 'Setinggi pinggang / dada' : 'Waist to chest height',
      cameraDistance: '2.4–3.2 m',
      orientationHint: isId ? 'Mundur secukupnya agar tangan di atas kepala DAN kedua kaki terlihat penuh.' : 'Step back so both overhead hands AND both feet stay fully inside frame.',
      disclosure: isId ? 'AI memverifikasi KEDUA lengan di atas kepala sekaligus bukaan lompatan kaki.' : 'AI strictly verifies BOTH overhead arm lift and wide leg jump simultaneously.',
    };
  }
  if (visId === 'high_knees' || visId === 'butt_kicks' || visId === 'skater_hop' || visId === 'burpee' || visId === 'mountain_climber') {
    return {
      stageLabel: isId ? 'Kardio & Pembakaran Lemak' : 'Cardio & Fat Burn',
      countedRules: isId
        ? ['Angkat lutut bergantian kiri-kanan sampai setinggi pinggul', 'Pertahankan postur tegak / plank rapi dengan ritme stabil']
        : ['Alternate driving left & right knees cleanly to hip height', 'Maintain upright or crisp plank posture with steady cadence'],
      rejectedRules: isId
        ? ['Langkah dangkal / lutut tidak naik setinggi pinggul', 'Bahu merosot atau melompat tanpa bergantian kaki']
        : ['Shallow low steps that never reach hip height', 'Collapsing posture or hopping without alternating'],
      cameraAngle: visId === 'mountain_climber' || visId === 'burpee' ? (isId ? 'Tampak samping sejajar matras' : 'Side profile at mat level') : (isId ? 'Tampak depan atau 45°' : 'Front or 45° angle'),
      cameraHeight: visId === 'mountain_climber' ? (isId ? 'Rendah sejajar lantai' : 'Low near floor') : (isId ? 'Setinggi pinggang' : 'Waist height'),
      cameraDistance: '2.2–2.8 m',
      orientationHint: isId ? 'Posisikan seluruh tubuh di tengah layar kamera.' : 'Keep your entire body centered inside the camera frame.',
      disclosure: isId ? 'AI memantau ritme, ketinggian lutut kiri/kanan, dan kestabilan postur secara lokal.' : 'AI tracks alternating left/right knee drive and posture alignment locally.',
    };
  }
  if (visId === 'wrist_curl') {
    return {
      stageLabel: isId ? 'Lengan Bawah (Forearm)' : 'Forearms',
      countedRules: isId
        ? ['Tumpukan lengan bawah rapat di atas paha / bangku', 'Tekuk & angkat hanya pergelangan tangan dengan kontrol penuh']
        : ['Keep forearms anchored flat on thighs or bench', 'Curl strictly through the wrists with full control'],
      rejectedRules: isId
        ? ['Mengayunkan siku atau bahu untuk mengangkat beban', 'Gerakan terlalu cepat tanpa kontrol turun']
        : ['Swinging elbows or shoulders to heave weight', 'Dropping weight rapidly without eccentric control'],
      cameraAngle: isId ? 'Tampak samping / 45°' : 'Side or 45° angle',
      cameraHeight: isId ? 'Setinggi lutut / paha' : 'Knee / thigh height',
      cameraDistance: '1.5–2.2 m',
      orientationHint: isId ? 'Pastikan lengan bawah dan pergelangan tangan terlihat jelas di layar.' : 'Keep forearms and wrists clearly visible in frame.',
      disclosure: isId ? 'Gunakan beban dumbbell ringan agar tendon pergelangan tetap aman.' : 'Use light dumbbell load to protect wrist tendons.',
    };
  }
  if (
    visId === 'cobra_stretch' ||
    visId === 'child_pose' ||
    visId === 'side_lying_stretch' ||
    visId === 'quad_stretch' ||
    visId === 'hamstring_stretch' ||
    visId === 'chest_stretch'
  ) {
    return {
      stageLabel: isId ? 'Peregangan & Mobilitas' : 'Mobility & Stretch',
      countedRules: isId
        ? ['Tahan posisi peregangan secara tenang tanpa memantul', 'Tarik napas dalam melalui hidung dan hembuskan perlahan']
        : ['Hold the stretch smoothly without bouncing', 'Breathe deeply through the nose and relax into the stretch'],
      rejectedRules: isId
        ? ['Memaksa peregangan hingga terasa nyeri tajam', 'Menahan napas atau postur tidak stabil']
        : ['Forcing into sharp joint pain', 'Holding breath or collapsing alignment'],
      cameraAngle: isId ? 'Tampak samping penuh' : 'Full side profile',
      cameraHeight: isId ? 'Sejajar matras / pinggang' : 'Mat or waist height',
      cameraDistance: '2.0–2.5 m',
      orientationHint: isId ? 'Masuk seluruh tubuh ke kamera agar timer tahan berjalan otomatis.' : 'Stay fully visible in frame so the hold timer runs smoothly.',
      disclosure: isId ? 'Timer AI hanya berjalan saat tubuh berada di posisi peregangan dengan stabil.' : 'AI hold timer counts only while your body stays aligned in frame.',
    };
  }

  return {
    stageLabel: spec.stageLabel,
    countedRules: spec.countedRules,
    rejectedRules: spec.rejectedRules,
    cameraAngle: spec.cameraAngle,
    cameraHeight: spec.cameraHeight,
    cameraDistance: spec.cameraDistance,
    orientationHint: spec.orientationHint,
    disclosure: spec.unjudgedDisclosure,
  };
}

interface CompletedSetRecord {
  setNumber: number;
  validReps: number;
  rejectedReps: number;
  lastFaultCode?: string;
}

/**
 * Two-step live AI Camera Coach with Pro Multi-Set Tracking & Auto-Reset:
 * 1) Photorealistic animated demonstration + strict form checkpoints first.
 * 2) Live on-device camera tracking with automatic per-set completion, inter-set rest countdown,
 *    automatic analyzer reset back to 0 for the next set, and Indonesian/English voice correction.
 */
export class CameraCoachPanel {
  private readonly opts: CameraCoachPanelOptions;
  private readonly spec;
  private analyzer: ExerciseAnalyzer;
  private readonly engine = new LocalPoseEngine();
  private mode: 'demo' | 'active' | 'manual' = 'demo';
  private guideEnabled: boolean;
  private demoRaf: number | null = null;
  private latestLandmarks: NormalizedLandmark[] | null = null;
  private latestAnalysis: FrameAnalysis | null = null;
  private cameraError: string | null = null;
  private cameraStatusText = getLang() === 'id' ? 'Siap' : 'Ready';
  private videoWidth = 640;
  private videoHeight = 480;
  private disposed = false;

  // Multi-set state & auto-reset engine
  private readonly totalSets: number;
  private readonly targetRepsPerSet: number;
  private readonly targetMode: 'reps' | 'time';
  private readonly restBetweenSetsSec: number;
  private currentSet = 1;
  private completedSets: CompletedSetRecord[] = [];
  private inSetRest = false;
  private setRestRemainingSec = 0;
  private setRestTimer: number | null = null;
  private finishingExercise = false;
  private bleHudUnsub: (() => void) | null = null;
  private lastBleHudUpdateMs = 0;

  constructor(opts: CameraCoachPanelOptions) {
    this.opts = opts;
    this.spec = getCameraExerciseSpec(opts.exerciseId);
    this.analyzer = this.spec.createAnalyzer();
    this.guideEnabled = opts.guideDefault;
    this.totalSets = Math.max(1, Math.round(opts.totalSets ?? 1));
    this.targetRepsPerSet = Math.max(0, Math.round(opts.targetRepsPerSet ?? 0));
    this.targetMode = opts.targetMode ?? 'reps';
    this.restBetweenSetsSec = Math.max(10, Math.round(opts.restBetweenSetsSec ?? 35));
    this.render();
  }

  private stopLoops(): void {
    if (this.demoRaf !== null) {
      cancelAnimationFrame(this.demoRaf);
      this.demoRaf = null;
    }
    this.clearSetRestTimer();
    if (this.elapsedTimer !== null) {
      window.clearInterval(this.elapsedTimer);
      this.elapsedTimer = null;
    }
    if (this.bleHudUnsub) {
      this.bleHudUnsub();
      this.bleHudUnsub = null;
    }
  }

  private clearSetRestTimer(): void {
    if (this.setRestTimer !== null) {
      window.clearInterval(this.setRestTimer);
      this.setRestTimer = null;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.stopLoops();
    this.engine.dispose();
  }

  private render(): void {
    if (this.disposed) return;
    this.stopLoops();
    this.engine.stop();

    if (this.mode === 'demo') {
      this.renderDemoPhase();
    } else if (this.mode === 'manual') {
      this.renderManualPhase();
    } else {
      this.renderActivePhase();
    }
  }

  private renderDemoPhase(): void {
    const s = this.spec;
    const lang = getLang();
    const isId = lang === 'id';
    const displayName = this.opts.exerciseTitle ?? s.name;
    const g = resolveExerciseGuidance(displayName, s, lang);

    this.opts.container.innerHTML = `
      <div class="stack">
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Panduan Gerakan' : 'Form Guide'} &bull; ${escapeHtml(g.stageLabel)}</div>
              <h2>${escapeHtml(displayName)}</h2>
            </div>
            <div class="muted small tabular">${
              this.totalSets > 1
                ? `${this.totalSets} Set × ${this.targetRepsPerSet} ${this.targetMode === 'time' ? (isId ? 'dtk' : 's') : 'rep'}`
                : `Target: ${escapeHtml(this.opts.targetRepsLabel)}`
            }</div>
          </div>
          <p class="small muted">${
            isId
              ? 'Perhatikan contoh gerakan sebelum mulai. AI menghitung repetisi per set secara otomatis, lalu mereset hitungan ke 0 untuk set berikutnya.'
              : 'Watch one clean rep first. AI automatically tracks each set and resets the counter to 0 for your next set.'
          }</p>

          <div class="demo-canvas-wrap">
            <canvas id="lead-demo-canvas" class="demo-canvas" width="640" height="320"></canvas>
          </div>

          <div class="row">
            <button id="btn-start-camera-set" class="btn btn-primary" style="flex:1">${isId ? 'Mulai Kamera AI' : 'Start AI Camera'}</button>
            <button id="btn-demo-manual" class="btn">${isId ? 'Catat Manual' : 'Log Manually'}</button>
            ${this.opts.onCancel ? `<button id="btn-demo-cancel" class="btn">${isId ? 'Kembali' : 'Back'}</button>` : ''}
          </div>

          <div class="grid-2">
            <div class="panel-alt stack-sm">
              <h3>${isId ? 'Dihitung Benar' : 'Counted Form Rules'}</h3>
              <ul class="clean-list">
                ${g.countedRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>
            <div class="panel-alt stack-sm">
              <h3>${isId ? 'Tidak Dihitung' : 'Not Counted (Faults)'}</h3>
              <ul class="clean-list">
                ${g.rejectedRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div class="panel-alt">
            <h3>${isId ? 'Posisi Kamera' : 'Camera Placement'}</h3>
            <div class="small muted">
              <strong>${isId ? 'Sudut' : 'Angle'}:</strong> ${escapeHtml(g.cameraAngle)} &nbsp;|&nbsp;
              <strong>${isId ? 'Tinggi' : 'Height'}:</strong> ${escapeHtml(g.cameraHeight)} &nbsp;|&nbsp;
              <strong>${isId ? 'Jarak' : 'Distance'}:</strong> ${escapeHtml(g.cameraDistance)}
            </div>
            <p class="small muted" style="margin-top:6px;margin-bottom:0">${escapeHtml(g.orientationHint)}</p>
          </div>
        </div>
      </div>
    `;

    const canvas = this.opts.container.querySelector<HTMLCanvasElement>('#lead-demo-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const startTs = performance.now();
      const tick = (now: number) => {
        if (this.disposed || this.mode !== 'demo' || !ctx) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(320, Math.round(rect.width * dpr));
        const targetH = Math.max(240, Math.round(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.save();
        ctx.scale(dpr, dpr);
        const cycleT = ((now - startTs) % s.demoCycleMs) / s.demoCycleMs;
        renderExerciseVisual(ctx, targetW / dpr, targetH / dpr, displayName, s.id, cycleT, false);
        ctx.restore();
        this.demoRaf = requestAnimationFrame(tick);
      };
      this.demoRaf = requestAnimationFrame(tick);
    }

    this.opts.container.querySelector('#btn-start-camera-set')?.addEventListener('click', () => {
      this.analyzer.reset();
      this.latestAnalysis = null;
      this.latestLandmarks = null;
      this.cameraError = null;
      this.currentSet = 1;
      this.completedSets = [];
      this.inSetRest = false;
      this.finishingExercise = false;
      this.mode = 'active';
      this.opts.voiceCoach.unlock();
      this.opts.voiceCoach.resetCooldowns();
      this.render();
      window.scrollTo({ top: 0 });
    });

    this.opts.container.querySelector('#btn-demo-manual')?.addEventListener('click', () => {
      this.mode = 'manual';
      this.render();
    });

    this.opts.container.querySelector('#btn-demo-cancel')?.addEventListener('click', () => {
      this.opts.onCancel?.();
    });
  }

  private renderManualPhase(): void {
    const s = this.spec;
    const isId = getLang() === 'id';
    const displayName = this.opts.exerciseTitle ?? s.name;
    const defaultTotal = this.targetRepsPerSet > 0 ? this.targetRepsPerSet * this.totalSets : 12;
    this.opts.container.innerHTML = `
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Catat Manual' : 'Manual Fallback'} &bull; ${escapeHtml(displayName)}</div>
        <h2>${isId ? 'Catat Set Secara Manual' : 'Log Set Manually'}</h2>
        <p class="small muted">${
          isId
            ? 'Gunakan pencatatan manual bila pencahayaan ruangan atau jarak kamera belum memungkinkan.'
            : 'Use manual logging when room lighting or framing distance prevents camera tracking.'
        }</p>
        <div class="grid-2">
          <div class="field">
            <label for="manual-reps">${isId ? 'Total repetisi / detik benar' : 'Total completed clean reps'} (${escapeHtml(this.opts.targetRepsLabel)})</label>
            <input id="manual-reps" class="input tabular" type="number" min="0" max="400" value="${defaultTotal}" />
          </div>
          <div class="field">
            <label for="manual-form">${isId ? 'Kualitas postur' : 'Self-checked form quality'}</label>
            <select id="manual-form" class="select">
              <option value="yes">${isId ? 'Semua repetisi penuh & form rapi' : 'All reps met full range and clean form'}</option>
              <option value="no">${isId ? 'Ada repetisi yang kurang rapi / dangkal' : 'Form broke down / incomplete depth on any rep'}</option>
            </select>
          </div>
        </div>
        <div class="row">
          <button id="btn-manual-save" class="btn btn-primary">${isId ? 'Simpan Set' : 'Save Set'}</button>
          <button id="btn-manual-back" class="btn">${isId ? 'Kembali ke Demo' : 'Back to Demo'}</button>
        </div>
      </div>
    `;

    this.opts.container.querySelector('#btn-manual-save')?.addEventListener('click', () => {
      const repsVal = Number(
        this.opts.container.querySelector<HTMLInputElement>('#manual-reps')?.value ?? '0',
      );
      const goodForm =
        this.opts.container.querySelector<HTMLSelectElement>('#manual-form')?.value === 'yes';
      this.opts.onCompleteSet({
        validReps: Math.max(0, Math.round(repsVal)),
        rejectedReps: 0,
        setsCompleted: this.totalSets,
        loggedVia: 'manual',
        goodForm,
      });
    });

    this.opts.container.querySelector('#btn-manual-back')?.addEventListener('click', () => {
      this.mode = 'demo';
      this.render();
    });
  }

  private renderSetTrackerHtml(): string {
    const isId = getLang() === 'id';
    const dots = Array.from({ length: this.totalSets }, (_, idx) => {
      const setNo = idx + 1;
      const done = this.completedSets.some((s) => s.setNumber === setNo);
      const active = !done && setNo === this.currentSet;
      return `<span class="set-seg ${done ? 'is-done' : active ? 'is-active' : ''}" aria-label="Set ${setNo}"></span>`;
    }).join('');

    const historyChips =
      this.completedSets.length > 0
        ? `<div class="set-history-chips">${this.completedSets
            .map(
              (s) =>
                `<span class="set-chip tabular">Set ${s.setNumber}: ${s.validReps} ${this.targetMode === 'time' ? (isId ? 'dtk' : 's') : 'rep'}</span>`,
            )
            .join('')}</div>`
        : '';

    return `
      <div class="set-tracker-bar">
        <div class="row-between">
          <span class="set-tracker-title tabular">${isId ? `SET ${this.currentSet} DARI ${this.totalSets}` : `SET ${this.currentSet} OF ${this.totalSets}`}</span>
          <span class="small muted tabular">${
            this.targetRepsPerSet > 0
              ? `${isId ? 'Target' : 'Target'}: ${this.targetRepsPerSet} ${this.targetMode === 'time' ? (isId ? 'dtk' : 's') : 'rep'}`
              : escapeHtml(this.opts.targetRepsLabel)
          }</span>
        </div>
        <div class="set-segs-row">${dots}</div>
        ${historyChips}
      </div>
    `;
  }

  private updateSetTrackerUI(): void {
    const isId = getLang() === 'id';
    const host = this.opts.container.querySelector<HTMLElement>('#set-tracker-host');
    if (host) host.innerHTML = this.renderSetTrackerHtml();

    const btn = this.opts.container.querySelector<HTMLButtonElement>('#btn-finish-set');
    if (btn) {
      btn.textContent =
        this.currentSet < this.totalSets
          ? isId
            ? `Selesai Set ${this.currentSet} → Istirahat`
            : `Finish Set ${this.currentSet} → Rest`
          : isId
            ? 'Simpan & Selesai'
            : 'Save & Finish';
    }
  }

  private completeCurrentSet(autoTriggered: boolean): void {
    if (this.inSetRest || this.finishingExercise) return;
    const isId = getLang() === 'id';
    const valid = this.latestAnalysis?.validReps ?? 0;
    const rejected = this.latestAnalysis?.rejectedReps ?? 0;
    const lastFault = this.latestAnalysis?.lastRepEvent?.fault?.code;

    this.completedSets.push({
      setNumber: this.currentSet,
      validReps: valid,
      rejectedReps: rejected,
      ...(lastFault ? { lastFaultCode: lastFault } : {}),
    });

    // If more sets remain, launch inline inter-set rest & auto-reset analyzer to 0!
    if (this.currentSet < this.totalSets) {
      this.inSetRest = true;
      this.setRestRemainingSec = this.restBetweenSetsSec;
      this.updateSetTrackerUI();

      this.opts.voiceCoach.speakImmediate(
        isId
          ? `Set ${this.currentSet} selesai! Istirahat ${this.restBetweenSetsSec} detik sebelum set ${this.currentSet + 1}.`
          : `Set ${this.currentSet} complete! Rest ${this.restBetweenSetsSec} seconds before set ${this.currentSet + 1}.`,
      );
      this.showSetRestOverlay();
      return;
    }

    // All sets complete — finalize exercise cleanly!
    this.finishingExercise = true;
    this.updateSetTrackerUI();
    const totalValid = this.completedSets.reduce((sum, s) => sum + s.validReps, 0);
    const totalRejected = this.completedSets.reduce((sum, s) => sum + s.rejectedReps, 0);
    const finalFault = [...this.completedSets].reverse().find((s) => s.lastFaultCode)?.lastFaultCode;

    if (autoTriggered) {
      this.opts.voiceCoach.speakImmediate(
        isId ? 'Semua set selesai! Kerja bagus.' : 'All sets complete! Great work.',
      );
      window.setTimeout(() => {
        if (this.disposed) return;
        this.opts.onCompleteSet({
          validReps: totalValid,
          rejectedReps: totalRejected,
          setsCompleted: this.completedSets.length,
          loggedVia: 'camera',
          goodForm: totalRejected === 0 && totalValid > 0,
          ...(finalFault ? { lastFaultCode: finalFault } : {}),
        });
      }, 1100);
    } else {
      this.opts.onCompleteSet({
        validReps: totalValid,
        rejectedReps: totalRejected,
        setsCompleted: this.completedSets.length,
        loggedVia: 'camera',
        goodForm: totalRejected === 0 && totalValid > 0,
        ...(finalFault ? { lastFaultCode: finalFault } : {}),
      });
    }
  }

  private showSetRestOverlay(): void {
    const isId = getLang() === 'id';
    const overlay = this.opts.container.querySelector<HTMLElement>('#set-rest-overlay');
    const nextSetNum = this.currentSet + 1;
    const lastRec = this.completedSets[this.completedSets.length - 1];
    if (!overlay) {
      this.advanceToNextSet();
      return;
    }

    const paintRest = () => {
      overlay.style.display = 'flex';
      overlay.innerHTML = `
        <div class="set-rest-card stack-sm">
          <div class="kicker">${isId ? `SET ${this.currentSet} SELESAI` : `SET ${this.currentSet} COMPLETE`}</div>
          <div class="set-rest-num tabular">${this.setRestRemainingSec}s</div>
          <div class="small muted">${
            isId
              ? `Tercatat ${lastRec?.validReps ?? 0} ${this.targetMode === 'time' ? 'detik' : 'rep'} benar. Hitungan otomatis direset ke 0 untuk Set ${nextSetNum}.`
              : `Logged ${lastRec?.validReps ?? 0} clean ${this.targetMode === 'time' ? 'sec' : 'reps'}. Counter auto-resets to 0 for Set ${nextSetNum}.`
          }</div>
          <div class="row" style="justify-content:center;margin-top:4px">
            <button id="btn-set-rest-plus" type="button" class="btn btn-sm btn-pill">+15s</button>
            <button id="btn-set-rest-skip" type="button" class="btn btn-primary btn-sm btn-pill">${isId ? `Mulai Set ${nextSetNum}` : `Start Set ${nextSetNum}`}</button>
          </div>
        </div>
      `;
      overlay.querySelector('#btn-set-rest-plus')?.addEventListener('click', () => {
        this.setRestRemainingSec += 15;
        paintRest();
      });
      overlay.querySelector('#btn-set-rest-skip')?.addEventListener('click', () => {
        this.advanceToNextSet();
      });
    };

    paintRest();
    this.clearSetRestTimer();
    this.setRestTimer = window.setInterval(() => {
      if (this.disposed || !this.inSetRest) {
        this.clearSetRestTimer();
        return;
      }
      this.setRestRemainingSec -= 1;
      if (this.setRestRemainingSec === 3 || this.setRestRemainingSec === 2 || this.setRestRemainingSec === 1) {
        this.opts.voiceCoach.speakImmediate(String(this.setRestRemainingSec));
      }
      if (this.setRestRemainingSec <= 0) {
        this.advanceToNextSet();
      } else {
        const numEl = overlay.querySelector<HTMLElement>('.set-rest-num');
        if (numEl) numEl.textContent = `${this.setRestRemainingSec}s`;
      }
    }, 1000);
  }

  private advanceToNextSet(): void {
    const isId = getLang() === 'id';
    this.clearSetRestTimer();
    this.inSetRest = false;
    this.currentSet = Math.min(this.totalSets, this.currentSet + 1);

    // AUTOMATICALLY RESET ANALYZER & REP COUNTER TO 0 FOR THE NEW SET!
    this.analyzer.reset();
    this.latestAnalysis = null;
    this.opts.voiceCoach.resetCooldowns();

    const overlay = this.opts.container.querySelector<HTMLElement>('#set-rest-overlay');
    if (overlay) overlay.style.display = 'none';

    this.updateSetTrackerUI();
    this.updateReadoutDOM(null);
    this.opts.voiceCoach.speakImmediate(
      isId ? `Mulai set ${this.currentSet}!` : `Begin set ${this.currentSet}!`,
    );
  }

  // Real-time velocity waveform ring buffer (Image 4 Bottom-Left: Knee, Hip, Back)
  private velocityHistory: Array<{ primary: number; secondary: number; back: number }> = [];
  private prevPrimaryAngle: number | null = null;
  private prevSecondaryAngle: number | null = null;
  private prevBackAngle: number | null = null;
  private prevAngleTsMs: number | null = null;
  private elapsedPausedSec = 0;
  private elapsedTimer: number | null = null;
  private isPaused = false;

  private renderActivePhase(): void {
    const s = this.spec;
    const lang = getLang();
    const isId = lang === 'id';
    const displayName = this.opts.exerciseTitle ?? s.name;
    const g = resolveExerciseGuidance(displayName, s, lang);
    this.velocityHistory = [];
    this.prevPrimaryAngle = null;
    this.prevSecondaryAngle = null;
    this.prevBackAngle = null;
    this.prevAngleTsMs = null;
    this.elapsedPausedSec = 0;
    this.isPaused = false;
    if (this.elapsedTimer !== null) window.clearInterval(this.elapsedTimer);

    this.opts.container.innerHTML = `
      <div class="stack">
        <!-- Exact Screen 2 Header: AI Form Analysis + Neon LIVE Pill -->
        <div class="fm-cam-topbar">
          <div>
            <div class="fm-cam-title">${isId ? 'AI Form Analysis' : 'AI Form Analysis'}</div>
            <div id="cam-status-line" class="small muted">${escapeHtml(displayName)} &bull; ${escapeHtml(this.cameraStatusText)}</div>
          </div>
          <span class="fm-live-pill is-solid"><span class="fm-live-dot-dark"></span>LIVE</span>
        </div>

        <div class="row" style="gap:6px">
          <button id="btn-flip-cam" class="btn btn-sm">${isId ? 'Balik Kamera' : 'Flip Cam'}</button>
          <button id="btn-toggle-guide" class="btn btn-sm ${this.guideEnabled ? 'btn-active' : ''}">${isId ? 'Panduan' : 'Guide'}: ${this.guideEnabled ? 'ON' : 'OFF'}</button>
          <button id="btn-toggle-voice" class="btn btn-sm ${this.opts.voiceCoach.isEnabled() ? 'btn-active' : ''}">${isId ? 'Suara AI' : 'Voice'}: ${this.opts.voiceCoach.isEnabled() ? 'ON' : 'OFF'}</button>
          <button id="btn-toggle-demo" class="btn btn-sm">${isId ? 'Contoh' : 'Demo'}</button>
        </div>

        ${
          this.opts.wearable
            ? `
              <div class="panel-alt row-between" style="gap:8px;flex-wrap:wrap;padding:8px 12px" aria-label="${isId ? 'Monitor Detak Jantung BLE' : 'BLE Heart Rate HUD'}">
                <div class="row" style="gap:8px">
                  <span class="fm-heart-red">${icon('heart', 14)}</span>
                  <strong id="cam-ble-bpm" class="tabular">-- BPM</strong>
                  <span id="cam-ble-zone" class="small muted">—</span>
                </div>
                <span id="cam-ble-status" class="fm-chip-cyan">${isId ? 'Sensor belum aktif' : 'Sensor off'}</span>
              </div>
            `
            : ''
        }

        <div id="set-tracker-host">${this.renderSetTrackerHtml()}</div>
        <div id="cam-error-box" class="panel-alt small" style="display:none"></div>

        <div class="coach-stage">
          <div class="stack-sm">
            <!-- Exact Screen 2 Full-Bleed Camera Stage -->
            <div class="camera-viewport fm-cam-viewport fm-s2-viewport">
              <video id="coach-video" class="camera-video mirrored" playsinline muted autoplay></video>
              <canvas id="coach-overlay" class="camera-overlay" width="480" height="640"></canvas>

              <!-- Top-Left Dual Smart Feedback Badges (Exact Image 1 Right) -->
              <div id="fm-hud-badges" class="fm-hud-badges">
                <span id="fm-badge-posture" class="fm-s2-badge is-ok">
                  <span class="fm-s2-chk">&#10003;</span>
                  <span id="fm-badge-posture-txt">${isId ? 'Good Posture' : 'Good Posture'}</span>
                </span>
                <span id="fm-badge-back" class="fm-s2-badge is-ok">
                  <span class="fm-s2-chk">&#10003;</span>
                  <span id="fm-badge-back-txt">${isId ? 'Back Straight' : 'Back Straight'}</span>
                </span>
              </div>

              <!-- Top-Right Joint Angles HUD Card (Exact Image 1 Right) -->
              <div class="fm-hud-angles">
                <div class="fm-hud-angles-title">${isId ? 'Joint Angles' : 'Joint Angles'}</div>
                <div id="fm-angles-rows" class="fm-hud-angles-rows tabular">
                  <div><span>Knee</span><strong>92°</strong></div>
                  <div><span>Hip</span><strong>98°</strong></div>
                </div>
              </div>

              <div id="guide-pip-wrap" class="guide-pip" style="${this.guideEnabled ? '' : 'display:none'}">
                <canvas id="guide-pip-canvas" width="110" height="124"></canvas>
              </div>

              <!-- Bottom Overlaid Dynamic Alert Banner (Exact Image 1 Right) -->
              <div id="rep-readout-card" class="fm-s2-alert-banner">
                <span class="fm-s2-alert-ico" id="fm-s2-alert-ico">&#10003;</span>
                <div class="fm-s2-alert-copy">
                  <div id="cue-banner" class="fm-s2-alert-title">${isId ? 'Optimal Depth Ready' : 'Optimal Depth Ready'}</div>
                  <div id="cue-sub" class="fm-s2-alert-sub">${isId ? 'Posisikan tubuh di kamera untuk analisis postur AI.' : 'Position your body in frame for real-time AI form feedback.'}</div>
                </div>
                <span class="fm-s2-alert-chev">›</span>
              </div>

              <div id="set-rest-overlay" class="set-rest-overlay" style="display:none"></div>
            </div>

            <!-- Exact Screen 2 Bottom Controls: Analysis Time | Giant Neon Lime Pause Button | Reps -->
            <div class="fm-s2-controls">
              <div class="fm-s2-time">
                <div class="fm-s2-time-row tabular"><span class="fm-live-dot"></span><span id="fm-elapsed-txt">00:00</span></div>
                <div class="fm-s2-ctrl-lbl">${isId ? 'Analysis Time' : 'Analysis Time'}</div>
              </div>

              <button id="btn-pause-analysis" class="fm-s2-pause-btn" type="button" aria-label="Pause or resume analysis">
                <span id="fm-pause-ico">${icon('pause', 22)}</span>
              </button>

              <div class="fm-s2-reps-col tabular">
                <div class="fm-s2-reps-big"><strong id="rep-count-num">0</strong><span>${this.targetRepsPerSet > 0 ? `/${this.targetRepsPerSet}` : ''}</span></div>
                <div class="fm-s2-ctrl-lbl" id="rep-target-line">Reps &bull; Set ${this.currentSet}/${this.totalSets}</div>
              </div>
            </div>

            <div class="row" style="gap:8px">
              <button id="btn-finish-set" class="fm-lime-btn" type="button" style="flex:1">${
                this.currentSet < this.totalSets
                  ? isId
                    ? `Selesai Set ${this.currentSet} → Reset Set ${this.currentSet + 1}`
                    : `Finish Set ${this.currentSet} → Set ${this.currentSet + 1}`
                  : isId
                    ? 'Simpan & Selesai'
                    : 'Save & Finish'
              }</button>
            </div>

            <div class="row" style="justify-content:space-between">
              <span id="rejected-count-txt" class="small muted">${isId ? 'Kesalahan tidak dihitung' : 'Uncounted faults'}: 0</span>
              <span id="phase-label-txt" class="small muted">${isId ? 'FASE: PERSIAPAN' : 'PHASE: SETUP'}</span>
            </div>

            <div class="row">
              <button id="btn-reset-current-set" class="btn btn-sm" style="flex:1">${isId ? 'Reset Set ke 0' : 'Reset Set to 0'}</button>
              <button id="btn-switch-manual" class="btn btn-sm" style="flex:1">${isId ? 'Catat Manual' : 'Manual Log'}</button>
            </div>
          </div>

          <!-- Image 4 Panel 1: Joint Velocity Multi-Line Waveform (Knee / Hip / Back) -->
          <div class="stack-sm coach-readout-col">
            <div class="fm-glass-card stack-sm" style="padding:14px">
              <div class="row-between">
                <div>
                  <div class="kicker" style="margin:0">${isId ? 'Joint Velocity (Real-Time)' : 'Joint Velocity'}</div>
                  <div class="small muted" id="rep-leg-line">${isId ? 'Tempo eksentrik vs konsentrik' : 'Eccentric vs concentric tempo'}</div>
                </div>
                <span class="fm-chip-cyan tabular" id="primary-angle-txt">--°</span>
              </div>
              <canvas id="fm-velocity-canvas" width="320" height="92" style="width:100%;height:92px;border-radius:10px;background:rgba(10,15,20,0.85)"></canvas>
              <div class="row-between small muted">
                <div class="row" style="gap:10px">
                  <span class="fm-vel-leg"><i class="fm-dot is-lime"></i>Knee</span>
                  <span class="fm-vel-leg"><i class="fm-dot is-cyan"></i>Hip</span>
                  <span class="fm-vel-leg"><i class="fm-dot is-amber"></i>Back</span>
                </div>
                <span>${isId ? 'Sisi' : 'Side'}: <strong id="detected-side-txt">--</strong></span>
              </div>
              <div class="small muted">${escapeHtml(g.disclosure)}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.elapsedTimer = window.setInterval(() => {
      if (this.disposed || this.mode !== 'active') {
        if (this.elapsedTimer !== null) window.clearInterval(this.elapsedTimer);
        return;
      }
      if (this.isPaused || this.inSetRest) return;
      this.elapsedPausedSec += 1;
      const mm = String(Math.floor(this.elapsedPausedSec / 60)).padStart(2, '0');
      const ss = String(this.elapsedPausedSec % 60).padStart(2, '0');
      const el = this.opts.container.querySelector('#fm-elapsed-txt');
      if (el) el.textContent = `${mm}:${ss}`;
    }, 1000);

    if (this.opts.wearable) {
      const updateBleHud = (force = false) => {
        if (this.disposed || this.mode !== 'active' || !this.opts.wearable) return;
        const now = Date.now();
        if (!force && now - this.lastBleHudUpdateMs < 500) return;
        this.lastBleHudUpdateMs = now;
        const snap = this.opts.wearable.liveHeartRate.getSnapshot();
        const isLive = snap.isLiveIndicatorVisible && snap.currentBpm !== null;
        const zone = isLive ? computeHeartRateZone(snap.currentBpm, this.opts.userAgeYears, isId) : null;
        const bpmEl = this.opts.container.querySelector('#cam-ble-bpm');
        const zoneEl = this.opts.container.querySelector('#cam-ble-zone');
        const statusEl = this.opts.container.querySelector('#cam-ble-status');
        if (bpmEl) bpmEl.textContent = isLive ? `${snap.currentBpm} BPM` : '-- BPM';
        if (zoneEl) zoneEl.textContent = zone ? zone.label : '—';
        if (statusEl) {
          statusEl.textContent = isLive
            ? `${snap.deviceName || 'BLE'} • LIVE`
            : snap.signalFreshness === 'signal_lost'
              ? isId ? 'Sinyal terputus' : 'Signal lost'
              : snap.signalFreshness === 'waiting_for_data'
                ? isId ? 'Menunggu data' : 'Waiting'
                : isId ? 'Sensor belum aktif' : 'Sensor off';
          statusEl.classList.toggle('cd-is-live', isLive);
        }
      };
      updateBleHud(true);
      this.bleHudUnsub = this.opts.wearable.liveHeartRate.subscribe(() => updateBleHud(false));
    }

    this.opts.container.querySelector('#btn-pause-analysis')?.addEventListener('click', () => {
      this.isPaused = !this.isPaused;
      const ico = this.opts.container.querySelector('#fm-pause-ico');
      if (ico) ico.innerHTML = this.isPaused ? icon('play', 22) : icon('pause', 22);
      const statusEl = this.opts.container.querySelector('#cam-status-line');
      if (statusEl) {
        statusEl.textContent = this.isPaused
          ? isId ? `${displayName} • Dijeda` : `${displayName} • Paused`
          : `${displayName} • ${this.cameraStatusText}`;
      }
    });

    this.opts.container.querySelector('#btn-toggle-demo')?.addEventListener('click', () => {
      this.mode = 'demo';
      this.render();
    });

    this.opts.container.querySelector('#btn-toggle-guide')?.addEventListener('click', (e) => {
      this.guideEnabled = !this.guideEnabled;
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = `${isId ? 'Panduan' : 'Guide'}: ${this.guideEnabled ? 'ON' : 'OFF'}`;
      btn.classList.toggle('btn-active', this.guideEnabled);
      const wrap = this.opts.container.querySelector<HTMLElement>('#guide-pip-wrap');
      if (wrap) wrap.style.display = this.guideEnabled ? '' : 'none';
    });

    this.opts.container.querySelector('#btn-toggle-voice')?.addEventListener('click', (e) => {
      const next = !this.opts.voiceCoach.isEnabled();
      this.opts.voiceCoach.setEnabled(next);
      if (next) {
        this.opts.voiceCoach.unlock();
        this.opts.voiceCoach.announce(
          { key: `voice_on_${Date.now()}`, priority: 'setup', text: 'Voice guide on.' },
          Date.now(),
        );
      }
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = `${isId ? 'Suara AI' : 'Voice'}: ${next ? 'ON' : 'OFF'}`;
      btn.classList.toggle('btn-active', next);
    });

    this.opts.container.querySelector('#btn-flip-cam')?.addEventListener('click', () => {
      void this.engine.flipCamera().then(() => {
        const video = this.opts.container.querySelector<HTMLVideoElement>('#coach-video');
        if (video) video.classList.toggle('mirrored', this.engine.getFacingMode() === 'user');
      });
    });

    this.opts.container.querySelector('#btn-switch-manual')?.addEventListener('click', () => {
      this.mode = 'manual';
      this.render();
    });

    this.opts.container.querySelector('#btn-reset-current-set')?.addEventListener('click', () => {
      if (this.inSetRest) return;
      this.analyzer.reset();
      this.latestAnalysis = null;
      this.velocityHistory = [];
      this.updateReadoutDOM(null);
    });

    this.opts.container.querySelector('#btn-finish-set')?.addEventListener('click', () => {
      this.completeCurrentSet(false);
    });

    this.startGuidePipLoop();

    const videoEl = this.opts.container.querySelector<HTMLVideoElement>('#coach-video');
    if (videoEl) {
      videoEl.classList.toggle('mirrored', this.spec.recommendedFacing === 'user');
      void this.engine.start({
        videoEl,
        facingMode: this.spec.recommendedFacing,
        onState: (state) => {
          if (this.disposed || this.mode !== 'active') return;
          const statusEl = this.opts.container.querySelector('#cam-status-line');
          const errEl = this.opts.container.querySelector<HTMLElement>('#cam-error-box');
          if (state.status === 'loading_model') {
            this.cameraStatusText = isId ? 'Memuat AI Postur 3D...' : 'Loading AI Pose 3D...';
          } else if (state.status === 'starting_camera') {
            this.cameraStatusText = isId ? 'Membuka kamera...' : 'Starting camera...';
          } else if (state.status === 'running') {
            this.cameraStatusText = isId ? 'AI Postur Aktif' : 'AI Posture Live';
            this.cameraError = null;
          } else if (state.status === 'error') {
            this.cameraStatusText = isId ? 'Kamera tidak tersedia — gunakan Manual' : 'Camera unavailable — use Manual';
            this.cameraError = state.errorMessage;
          }
          if (statusEl) statusEl.textContent = `${displayName} • ${this.cameraStatusText}`;
          if (errEl) {
            if (this.cameraError) {
              errEl.style.display = 'block';
              errEl.textContent = this.cameraError;
            } else {
              errEl.style.display = 'none';
            }
          }
        },
        onLandmarks: (landmarks, worldLandmarks, timestampMs, width, height) => {
          if (
            this.disposed ||
            this.mode !== 'active' ||
            this.inSetRest ||
            this.finishingExercise ||
            this.isPaused
          ) {
            return;
          }
          this.videoWidth = width;
          this.videoHeight = height;
          this.latestLandmarks = landmarks;
          const analysis = this.analyzer.update(
            landmarks,
            timestampMs,
            width,
            height,
            worldLandmarks,
          );
          this.latestAnalysis = analysis;
          this.recordVelocity(analysis, timestampMs);
          this.updateReadoutDOM(analysis);
          this.paintOverlay();
          this.paintVelocityWave();
          if (analysis.voiceCue) {
            this.opts.voiceCoach.announce(analysis.voiceCue, Date.now());
          } else if (analysis.activeFaults.length > 0) {
            const fault = analysis.activeFaults[0]!;
            this.opts.voiceCoach.announce(
              {
                key: `live_fault_${fault.code}`,
                priority: 'correction',
                text: fault.voiceCue,
              },
              Date.now(),
            );
          }

          if (this.targetRepsPerSet > 0 && analysis.validReps >= this.targetRepsPerSet) {
            this.completeCurrentSet(true);
          }
        },
      });
    }
  }

  private recordVelocity(a: FrameAnalysis, tsMs: number): void {
    const vals = Object.values(a.angles);
    const pAng = a.primaryAngleDeg;
    const sAng = vals[1] ?? pAng * 0.92;
    const bAng = vals[2] ?? Math.abs(pAng - sAng);
    if (this.prevPrimaryAngle !== null && this.prevAngleTsMs !== null) {
      const dtSec = Math.max(0.016, (tsMs - this.prevAngleTsMs) / 1000);
      const clamp = (v: number) => Math.max(-220, Math.min(220, v));
      this.velocityHistory.push({
        primary: clamp((pAng - this.prevPrimaryAngle) / dtSec),
        secondary: clamp((sAng - (this.prevSecondaryAngle ?? sAng)) / dtSec),
        back: clamp((bAng - (this.prevBackAngle ?? bAng)) / dtSec),
      });
      if (this.velocityHistory.length > 56) this.velocityHistory.shift();
    }
    this.prevPrimaryAngle = pAng;
    this.prevSecondaryAngle = sAng;
    this.prevBackAngle = bAng;
    this.prevAngleTsMs = tsMs;
  }

  private paintVelocityWave(): void {
    const canvas = this.opts.container.querySelector<HTMLCanvasElement>('#fm-velocity-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (const ratio of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(0, h * ratio);
      ctx.lineTo(w, h * ratio);
      ctx.stroke();
    }

    if (this.velocityHistory.length < 2) return;
    const drawSeries = (key: 'primary' | 'secondary' | 'back', color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      this.velocityHistory.forEach((pt, idx) => {
        const x = (idx / Math.max(1, this.velocityHistory.length - 1)) * w;
        const y = h * 0.5 - (pt[key] / 220) * (h * 0.42);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    drawSeries('back', '#F59E0B');
    drawSeries('secondary', '#00E5FF');
    drawSeries('primary', '#39FF14');
  }

  private startGuidePipLoop(): void {
    const startTs = performance.now();
    const displayName = this.opts.exerciseTitle ?? this.spec.name;
    const tick = (now: number) => {
      if (this.disposed || this.mode !== 'active') return;
      if (this.guideEnabled) {
        const pip = this.opts.container.querySelector<HTMLCanvasElement>('#guide-pip-canvas');
        const ctx = pip?.getContext('2d');
        if (pip && ctx) {
          const cycleT = ((now - startTs) % this.spec.demoCycleMs) / this.spec.demoCycleMs;
          renderExerciseVisual(ctx, pip.width, pip.height, displayName, this.spec.id, cycleT, true);
        }
      }
      this.demoRaf = requestAnimationFrame(tick);
    };
    this.demoRaf = requestAnimationFrame(tick);
  }

  private updateReadoutDOM(a: FrameAnalysis | null): void {
    const isId = getLang() === 'id';
    const numEl = this.opts.container.querySelector('#rep-count-num');
    const cardEl = this.opts.container.querySelector('#rep-readout-card');
    const targetEl = this.opts.container.querySelector('#rep-target-line');
    const cueEl = this.opts.container.querySelector('#cue-banner');
    const subEl = this.opts.container.querySelector('#cue-sub');
    const rejEl = this.opts.container.querySelector('#rejected-count-txt');
    const phaseEl = this.opts.container.querySelector('#phase-label-txt');
    const angEl = this.opts.container.querySelector('#primary-angle-txt');
    const sideEl = this.opts.container.querySelector('#detected-side-txt');
    const legEl = this.opts.container.querySelector('#rep-leg-line');
    const anglesBox = this.opts.container.querySelector('#fm-angles-rows');
    const badgeEl = this.opts.container.querySelector('#fm-badge-posture');
    const badgeTxtEl = this.opts.container.querySelector('#fm-badge-posture-txt');
    const backEl = this.opts.container.querySelector('#fm-badge-back');
    const backTxtEl = this.opts.container.querySelector('#fm-badge-back-txt');
    const alertIcoEl = this.opts.container.querySelector('#fm-s2-alert-ico');

    if (targetEl) {
      targetEl.textContent = `Reps • Set ${this.currentSet}/${this.totalSets}`;
    }

    if (!a) {
      if (numEl) numEl.textContent = '0';
      if (cueEl) cueEl.textContent = isId ? `SET ${this.currentSet} SIAP` : `SET ${this.currentSet} READY`;
      if (subEl) subEl.textContent = isId ? 'Masuk seluruh tubuh ke kamera' : 'Step fully into camera view';
      if (rejEl) rejEl.textContent = isId ? 'Kesalahan tidak dihitung: 0' : 'Uncounted faults: 0';
      if (phaseEl) phaseEl.textContent = isId ? 'FASE: PERSIAPAN' : 'PHASE: SETUP';
      if (cardEl) cardEl.classList.remove('state-fault');
      return;
    }

    if (numEl) numEl.textContent = String(a.validReps);
    if (legEl && a.leftReps !== undefined && a.rightReps !== undefined) {
      legEl.textContent = `${isId ? 'Kiri' : 'Left'}: ${a.leftReps} | ${isId ? 'Kanan' : 'Right'}: ${a.rightReps}`;
    }
    if (cueEl) cueEl.textContent = translateBanner(a.cueBanner);
    if (subEl) subEl.textContent = a.subCue;
    if (rejEl) {
      rejEl.textContent = isId
        ? `Kesalahan tidak dihitung: ${a.rejectedReps}`
        : `Uncounted faults: ${a.rejectedReps}`;
    }
    if (phaseEl) phaseEl.textContent = `${isId ? 'FASE' : 'PHASE'}: ${a.phase}`;
    if (angEl) angEl.textContent = `${a.primaryAngleLabel} ${Math.round(a.primaryAngleDeg)}°`;
    if (sideEl) sideEl.textContent = a.detectedSide.toUpperCase();

    if (anglesBox) {
      const entries = Object.entries(a.angles).slice(0, 2);
      anglesBox.innerHTML =
        entries.length > 0
          ? entries
              .map(([k, v]) => `<div><span>${escapeHtml(k)}</span><strong>${Math.round(v)}°</strong></div>`)
              .join('')
          : `<div><span>${escapeHtml(a.primaryAngleLabel)}</span><strong>${Math.round(a.primaryAngleDeg)}°</strong></div>`;
    }

    const isFault =
      a.activeFaults.length > 0 || a.cueBanner.startsWith('NOT COUNTED');
    if (cardEl) cardEl.classList.toggle('state-fault', isFault);
    if (alertIcoEl) alertIcoEl.innerHTML = isFault ? '!' : '&#10003;';
    if (badgeEl) {
      badgeEl.classList.toggle('is-fault', isFault);
      badgeEl.classList.toggle('is-ok', !isFault);
    }
    if (badgeTxtEl) {
      badgeTxtEl.textContent = isFault
        ? isId ? 'Perbaiki Postur' : 'Fix Posture'
        : isId ? 'Good Posture' : 'Good Posture';
    }
    if (backEl) {
      const spineFault = a.activeFaults.some((f) => /BACK|TRUNK|HIP|LEAN|LUMBAR/i.test(f.code));
      backEl.classList.toggle('is-fault', spineFault);
      backEl.classList.toggle('is-ok', !spineFault);
      if (backTxtEl) {
        backTxtEl.textContent = spineFault
          ? isId ? 'Luruskan Punggung' : 'Straighten Back'
          : isId ? 'Back Straight' : 'Back Straight';
      }
    }
  }

  private paintOverlay(): void {
    const canvas = this.opts.container.querySelector<HTMLCanvasElement>('#coach-overlay');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(360, Math.round(rect.height));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    renderPoseOverlay({
      ctx,
      width: w,
      height: h,
      videoWidth: this.videoWidth,
      videoHeight: this.videoHeight,
      landmarks: this.latestLandmarks,
      analysis: this.latestAnalysis,
      mirrorX: this.engine.getFacingMode() === 'user',
    });
  }
}
