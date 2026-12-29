import { VoiceCoach } from '../../audio/voiceCoach';
import { getLang, translateBanner } from '../../i18n/translations';
import { renderPoseOverlay } from '../../cv/debugOverlay';
import { renderExerciseVisual, resolveMovementVisualId } from '../../cv/exercises/movementVisuals';
import { getCameraExerciseSpec } from '../../cv/exercises';
import { LocalPoseEngine } from '../../cv/poseEngine';
import { escapeHtml } from '../utils/html';
import type {
  CameraExerciseId,
  ExerciseAnalyzer,
  FrameAnalysis,
  NormalizedLandmark,
  SimulationPreset,
} from '../../cv/types';

export interface CameraSetCompletion {
  validReps: number;
  rejectedReps: number;
  loggedVia: 'camera' | 'manual';
  goodForm: boolean;
  lastFaultCode?: string;
}

export interface CameraCoachPanelOptions {
  container: HTMLElement;
  exerciseId: CameraExerciseId;
  exerciseTitle?: string;
  targetRepsLabel: string;
  voiceCoach: VoiceCoach;
  debugDefault: boolean;
  guideDefault: boolean;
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

  // Dedicated guidance when a specialized cardio, stretch, or forearm exercise shares an underlying biomechanics analyzer
  if (visId === 'jumping_jacks') {
    return {
      stageLabel: isId ? 'Kardio Aerobik' : 'Aerobic Cardio',
      countedRules: isId
        ? ['Lompat buka kaki selebar bahu sambil angkat kedua tangan di atas kepala', 'Mendarat empuk di ujung kaki dengan ritme stabil']
        : ['Jump feet shoulder-width while raising both arms overhead', 'Land softly on balls of feet with steady rhythm'],
      rejectedRules: isId
        ? ['Tangan tidak naik melewati bahu', 'Postur membungkuk atau keluar dari bingkai kamera']
        : ['Arms fail to lift past shoulder height', 'Slouched posture or stepping out of camera frame'],
      cameraAngle: isId ? 'Menghadap depan penuh' : 'Full front view',
      cameraHeight: isId ? 'Setinggi pinggang / dada' : 'Waist to chest height',
      cameraDistance: '2.2–3.0 m',
      orientationHint: isId ? 'Pastikan ujung kepala hingga kaki terlihat saat tangan diangkat penuh.' : 'Ensure head-to-toe visibility with arms raised overhead.',
      disclosure: isId ? 'AI memantau bukaan lengan & kestabilan badan secara real-time di perangkat.' : 'AI tracks arm elevation & torso stability locally on-device.',
    };
  }
  if (visId === 'high_knees' || visId === 'butt_kicks' || visId === 'skater_hop' || visId === 'burpee' || visId === 'mountain_climber') {
    return {
      stageLabel: isId ? 'Kardio & Pembakaran Lemak' : 'Cardio & Fat Burn',
      countedRules: isId
        ? ['Jaga ritme gerakan penuh dengan kontrol otot inti', 'Pertahankan postur tegak dan pendaratan lembut']
        : ['Maintain full range of motion with braced core', 'Keep steady tempo and soft controlled landings'],
      rejectedRules: isId
        ? ['Gerakan setengah / terlalu pendek', 'Bahu merosot atau pinggul turun tidak terkontrol']
        : ['Half-range shortened reps', 'Dropping hips or collapsing posture'],
      cameraAngle: visId === 'mountain_climber' || visId === 'burpee' ? (isId ? 'Tampak samping sejajar matras' : 'Side profile at mat level') : (isId ? 'Tampak depan atau 45°' : 'Front or 45° angle'),
      cameraHeight: visId === 'mountain_climber' ? (isId ? 'Rendah sejajar lantai' : 'Low near floor') : (isId ? 'Setinggi pinggang' : 'Waist height'),
      cameraDistance: '2.0–2.8 m',
      orientationHint: isId ? 'Posisikan seluruh tubuh di tengah layar kamera.' : 'Keep your entire body centered inside the camera frame.',
      disclosure: isId ? 'AI memantau ritme, rentang gerak, dan kestabilan postur lokal di perangkat.' : 'AI tracks cadence, range of motion, and alignment locally on-device.',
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
      disclosure: isId ? 'Timer AI hanya berjalan saat tubuh berada dalam bingkai dengan postur stabil.' : 'AI hold timer counts only while your body stays aligned in frame.',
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

/**
 * Two-step camera coach implementing the user's explicit rule:
 * 1) "Lead by Example" animated demonstration + form checkpoints first.
 * 2) Active camera tracking (with optional side-by-side target guide, debug overlay,
 *    debug simulation presets, strict fault rejection, voice cues, and manual fallback).
 */
export class CameraCoachPanel {
  private readonly opts: CameraCoachPanelOptions;
  private readonly spec;
  private analyzer: ExerciseAnalyzer;
  private readonly engine = new LocalPoseEngine();
  private mode: 'demo' | 'active' | 'manual' = 'demo';
  private debugEnabled: boolean;
  private guideEnabled: boolean;
  private demoRaf: number | null = null;
  private simRaf: number | null = null;
  private isSimulating = false;
  private latestLandmarks: NormalizedLandmark[] | null = null;
  private latestAnalysis: FrameAnalysis | null = null;
  private cameraError: string | null = null;
  private cameraStatusText = getLang() === 'id' ? 'Siap' : 'Ready';
  private engineDelegate: 'GPU' | 'CPU' | null = null;
  private engineRustWasm = false;
  private latestHas3DWorld = false;
  private videoWidth = 640;
  private videoHeight = 480;
  private engineFps = 0;
  private engineInfMs = 0;
  private disposed = false;

  constructor(opts: CameraCoachPanelOptions) {
    this.opts = opts;
    this.spec = getCameraExerciseSpec(opts.exerciseId);
    this.analyzer = this.spec.createAnalyzer();
    this.debugEnabled = opts.debugDefault;
    this.guideEnabled = opts.guideDefault;
    this.render();
  }

  private stopLoops(): void {
    if (this.demoRaf !== null) {
      cancelAnimationFrame(this.demoRaf);
      this.demoRaf = null;
    }
    if (this.simRaf !== null) {
      cancelAnimationFrame(this.simRaf);
      this.simRaf = null;
    }
    this.isSimulating = false;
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
              <div class="kicker">${isId ? 'Langkah 1 dari 2 — Contoh Gerakan' : 'Step 1 of 2 — Lead by Example'} (${escapeHtml(g.stageLabel)})</div>
              <h2>${escapeHtml(displayName)} — ${isId ? 'Panduan Form Benar' : 'Target Form Demonstration'}</h2>
            </div>
            <div class="muted small tabular">Target: ${escapeHtml(this.opts.targetRepsLabel)}</div>
          </div>
          <p class="small muted">${
            isId
              ? 'Perhatikan contoh gerakan sebelum mulai. Repetisi yang kurang dalam atau salah postur tidak akan dihitung dan akan diberi koreksi suara AI.'
              : 'Watch one clean rep before we count yours. Reps with incomplete depth or a major form error will not be counted and will trigger a voice correction.'
          }</p>

          <div class="demo-canvas-wrap">
            <canvas id="lead-demo-canvas" class="demo-canvas" width="640" height="320"></canvas>
          </div>

          <div class="row">
            <button id="btn-start-camera-set" class="btn btn-primary" style="flex:1">${isId ? 'Mulai Kamera AI' : 'Start Camera Set'}</button>
            <button id="btn-demo-manual" class="btn">${isId ? 'Catat Manual' : 'Log Manually'}</button>
            ${this.opts.onCancel ? `<button id="btn-demo-cancel" class="btn">${isId ? 'Kembali' : 'Back'}</button>` : ''}
          </div>

          <div class="grid-2">
            <div class="panel-alt stack-sm">
              <h3>${isId ? 'Form yang Dihitung' : 'Counted Form Rules'}</h3>
              <ul class="clean-list">
                ${g.countedRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>
            <div class="panel-alt stack-sm">
              <h3>${isId ? 'Tidak Dihitung (Kesalahan)' : 'Not Counted (Major Faults)'}</h3>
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

          <p class="disclosure-note" style="margin:0">
            <strong>${isId ? 'Catatan AI Kamera' : 'Camera Note'}:</strong> ${escapeHtml(g.disclosure)}
          </p>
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
    this.opts.container.innerHTML = `
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Catat Manual' : 'Manual Fallback'} — ${escapeHtml(displayName)}</div>
        <h2>${isId ? 'Catat Set Secara Manual' : 'Log Set Manually'}</h2>
        <p class="small muted">${
          isId
            ? 'Gunakan pencatatan manual bila pencahayaan ruangan, jarak kamera, atau izin kamera belum memungkinkan.'
            : 'Use manual logging when room lighting, framing distance, or camera permissions prevent reliable pose tracking.'
        }</p>
        <div class="grid-2">
          <div class="field">
            <label for="manual-reps">${isId ? 'Repetisi / detik benar' : 'Completed clean reps'} (${escapeHtml(this.opts.targetRepsLabel)})</label>
            <input id="manual-reps" class="input tabular" type="number" min="0" max="200" value="10" />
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
        loggedVia: 'manual',
        goodForm,
      });
    });

    this.opts.container.querySelector('#btn-manual-back')?.addEventListener('click', () => {
      this.mode = 'demo';
      this.render();
    });
  }

  private renderActivePhase(): void {
    const s = this.spec;
    const lang = getLang();
    const isId = lang === 'id';
    const displayName = this.opts.exerciseTitle ?? s.name;
    const g = resolveExerciseGuidance(displayName, s, lang);
    const presets = s.getSimulationPresets();

    this.opts.container.innerHTML = `
      <div class="stack">
        <div class="stack-sm">
          <div class="row-between">
            <div class="kicker" style="margin:0">${escapeHtml(displayName)}</div>
            <div id="cam-status-line" class="small muted">${escapeHtml(this.cameraStatusText)}</div>
          </div>
          <div class="scroll-strip">
            <button id="btn-flip-cam" class="btn btn-sm">${isId ? 'Balik Kamera' : 'Flip Camera'}</button>
            <button id="btn-toggle-guide" class="btn btn-sm ${this.guideEnabled ? 'btn-active' : ''}">${isId ? 'Panduan' : 'Guide'}: ${this.guideEnabled ? (isId ? 'Aktif' : 'On') : (isId ? 'Mati' : 'Off')}</button>
            <button id="btn-toggle-voice" class="btn btn-sm ${this.opts.voiceCoach.isEnabled() ? 'btn-active' : ''}">${isId ? 'Suara AI' : 'Voice'}: ${this.opts.voiceCoach.isEnabled() ? (isId ? 'Aktif' : 'On') : (isId ? 'Mati' : 'Off')}</button>
            <button id="btn-toggle-debug" class="btn btn-sm ${this.debugEnabled ? 'btn-active' : ''}">Debug: ${this.debugEnabled ? 'On' : 'Off'}</button>
            <button id="btn-toggle-demo" class="btn btn-sm">${isId ? 'Lihat Demo' : 'Watch Demo'}</button>
          </div>
        </div>

        <div id="cam-error-box" class="panel-alt small" style="display:none"></div>

        <div class="coach-stage">
          <div class="stack-sm">
            <div class="camera-viewport">
              <video id="coach-video" class="camera-video mirrored" playsinline muted autoplay></video>
              <canvas id="coach-overlay" class="camera-overlay" width="480" height="640"></canvas>
              <div id="guide-pip-wrap" class="guide-pip" style="${this.guideEnabled ? '' : 'display:none'}">
                <canvas id="guide-pip-canvas" width="126" height="142"></canvas>
              </div>
            </div>

            <div class="row">
              <button id="btn-finish-set" class="btn btn-primary" style="flex:1">${isId ? 'Simpan Set' : 'Save Set'}</button>
              <button id="btn-switch-manual" class="btn">${isId ? 'Catat Manual' : 'Log Manually'}</button>
            </div>

            <div id="debug-sim-panel" class="panel-alt stack-sm" style="${this.debugEnabled ? '' : 'display:none'}">
              <div class="row-between">
                <h3>${isId ? 'Simulator Form (Debug)' : 'Debug Form Simulator'}</h3>
                <span class="small muted">${isId ? 'Uji mesin analisis AI' : 'Runs exact analyzer state machine'}</span>
              </div>
              <div class="sim-row">
                ${presets
                  .map(
                    (p) =>
                      `<button class="btn btn-sm" data-sim-id="${escapeHtml(p.id)}" title="${escapeHtml(p.description)}">${escapeHtml(p.label)}</button>`,
                  )
                  .join('')}
                <button id="btn-sim-reset" class="btn btn-sm">${isId ? 'Reset Rep' : 'Reset Reps'}</button>
              </div>
            </div>
          </div>

          <div class="stack-sm coach-readout-col">
            <div id="rep-readout-card" class="rep-readout-card">
              <div class="rep-hud-top">
                <div class="rep-count-box">
                  <div class="kicker" style="margin:0">${isId ? 'REP' : 'REPS'}</div>
                  <div id="rep-count-num" class="rep-big-number">0</div>
                  <div id="rep-leg-line" class="small muted tabular"></div>
                </div>
                <div class="rep-cue-box">
                  <div id="rep-target-line" class="rep-target-line">Target: ${escapeHtml(this.opts.targetRepsLabel)}</div>
                  <div id="cue-banner" class="cue-banner">${isId ? 'SIAP' : 'STAND BY'}</div>
                  <div id="cue-sub" class="cue-sub">${isId ? 'Menyiapkan model AI Pose 3D...' : 'Initializing Full 3D pose model...'}</div>
                </div>
              </div>
              <div class="rejected-strip">
                <span id="rejected-count-txt">${isId ? 'Kesalahan tidak dihitung' : 'Uncounted faults'}: 0</span>
                <span id="phase-label-txt">${isId ? 'FASE: PERSIAPAN' : 'PHASE: SETUP'}</span>
              </div>
            </div>

            <div class="panel-alt stack-sm">
              <div class="row-between">
                <span class="small"><strong>${isId ? 'Sudut' : 'Angle'}:</strong> <span id="primary-angle-txt" class="tabular">--</span></span>
                <span class="small muted">${isId ? 'Sisi' : 'Side'}: <span id="detected-side-txt">--</span></span>
              </div>
              <p class="small muted" style="margin:0">${escapeHtml(g.disclosure)}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    // Bind controls
    this.opts.container.querySelector('#btn-toggle-demo')?.addEventListener('click', () => {
      this.mode = 'demo';
      this.render();
    });

    this.opts.container.querySelector('#btn-toggle-guide')?.addEventListener('click', (e) => {
      this.guideEnabled = !this.guideEnabled;
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = `${isId ? 'Panduan' : 'Guide'}: ${this.guideEnabled ? (isId ? 'Aktif' : 'On') : (isId ? 'Mati' : 'Off')}`;
      btn.classList.toggle('btn-active', this.guideEnabled);
      const wrap = this.opts.container.querySelector<HTMLElement>('#guide-pip-wrap');
      if (wrap) wrap.style.display = this.guideEnabled ? '' : 'none';
    });

    this.opts.container.querySelector('#btn-toggle-debug')?.addEventListener('click', (e) => {
      this.debugEnabled = !this.debugEnabled;
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = `Debug: ${this.debugEnabled ? 'On' : 'Off'}`;
      btn.classList.toggle('btn-active', this.debugEnabled);
      const simPanel = this.opts.container.querySelector<HTMLElement>('#debug-sim-panel');
      if (simPanel) simPanel.style.display = this.debugEnabled ? '' : 'none';
      this.paintOverlay(this.isSimulating);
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
      btn.textContent = `${isId ? 'Suara AI' : 'Voice'}: ${next ? (isId ? 'Aktif' : 'On') : (isId ? 'Mati' : 'Off')}`;
      btn.classList.toggle('btn-active', next);
    });

    this.opts.container.querySelector('#btn-flip-cam')?.addEventListener('click', () => {
      this.stopSimLoop();
      void this.engine.flipCamera().then(() => {
        const video = this.opts.container.querySelector<HTMLVideoElement>('#coach-video');
        if (video) video.classList.toggle('mirrored', this.engine.getFacingMode() === 'user');
      });
    });

    this.opts.container.querySelector('#btn-switch-manual')?.addEventListener('click', () => {
      this.mode = 'manual';
      this.render();
    });

    this.opts.container.querySelector('#btn-finish-set')?.addEventListener('click', () => {
      const valid = this.latestAnalysis?.validReps ?? 0;
      const rejected = this.latestAnalysis?.rejectedReps ?? 0;
      const lastFault = this.latestAnalysis?.lastRepEvent?.fault?.code;
      this.opts.onCompleteSet({
        validReps: valid,
        rejectedReps: rejected,
        loggedVia: 'camera',
        goodForm: rejected === 0 && valid > 0,
        ...(lastFault ? { lastFaultCode: lastFault } : {}),
      });
    });

    this.opts.container.querySelector('#btn-sim-reset')?.addEventListener('click', () => {
      this.stopSimLoop();
      this.analyzer.reset();
      this.latestAnalysis = null;
      this.latestLandmarks = null;
      this.updateReadoutDOM(null);
      this.paintOverlay(true);
    });

    for (const btn of this.opts.container.querySelectorAll<HTMLButtonElement>('[data-sim-id]')) {
      btn.addEventListener('click', () => {
        const presetId = btn.dataset['simId'];
        const preset = presets.find((p) => p.id === presetId);
        if (preset) this.runSimulation(preset);
      });
    }

    // Start side-by-side target form pacer loop
    this.startGuidePipLoop();

    // Start camera pose engine
    const videoEl = this.opts.container.querySelector<HTMLVideoElement>('#coach-video');
    if (videoEl) {
      videoEl.classList.toggle('mirrored', this.spec.recommendedFacing === 'user');
      void this.engine.start({
        videoEl,
        facingMode: this.spec.recommendedFacing,
        onState: (state) => {
          if (this.disposed || this.mode !== 'active') return;
          this.engineDelegate = state.delegate;
          this.engineRustWasm = state.rustWasm;
          this.engineFps = state.fps;
          this.engineInfMs = state.inferenceMs;
          const statusEl = this.opts.container.querySelector('#cam-status-line');
          const errEl = this.opts.container.querySelector<HTMLElement>('#cam-error-box');
          if (state.status === 'loading_model') {
            this.cameraStatusText = 'Loading bundled MediaPipe Full Pose model + Rust WASM...';
          } else if (state.status === 'starting_camera') {
            this.cameraStatusText = 'Requesting camera permission...';
          } else if (state.status === 'running') {
            this.cameraStatusText = `Camera live — Full 3D (${state.delegate ?? 'CPU'} + ${state.rustWasm ? 'Rust WASM' : 'JS'})`;
            this.cameraError = null;
          } else if (state.status === 'error') {
            this.cameraStatusText = 'Camera unavailable — Debug Simulator or Manual Log ready';
            this.cameraError = state.errorMessage;
          }
          if (statusEl) statusEl.textContent = this.cameraStatusText;
          if (errEl) {
            if (this.cameraError) {
              errEl.style.display = 'block';
              errEl.textContent = this.cameraError;
            } else {
              errEl.style.display = 'none';
            }
          }
        },
        onLandmarks: (landmarks, worldLandmarks, timestampMs, width, height, stats) => {
          if (this.disposed || this.mode !== 'active' || this.isSimulating) return;
          this.engineFps = stats.fps;
          this.engineInfMs = stats.inferenceMs;
          this.engineDelegate = stats.delegate;
          this.engineRustWasm = stats.rustWasm;
          this.videoWidth = width;
          this.videoHeight = height;
          this.latestLandmarks = landmarks;
          this.latestHas3DWorld = Boolean(worldLandmarks && worldLandmarks.length >= 33);
          const analysis = this.analyzer.update(
            landmarks,
            timestampMs,
            width,
            height,
            worldLandmarks,
          );
          this.latestAnalysis = analysis;
          this.updateReadoutDOM(analysis);
          this.paintOverlay(false);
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
        },
      });
    }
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

  private stopSimLoop(): void {
    if (this.simRaf !== null) {
      cancelAnimationFrame(this.simRaf);
      this.simRaf = null;
    }
    this.isSimulating = false;
  }

  private runSimulation(preset: SimulationPreset): void {
    this.opts.voiceCoach.unlock();
    this.stopSimLoop();
    this.isSimulating = true;

    // Seed calibration lockout frames first (~650 ms synthetic standing) so the analyzer transitions cleanly to LOCKOUT
    const seedMs = 650;
    const baseTime = performance.now();
    const startFrame = preset.frameAt(0);
    for (let dt = 0; dt <= seedMs; dt += 50) {
      this.latestAnalysis = this.analyzer.update(startFrame, baseTime + dt, 640, 640);
    }
    this.latestLandmarks = startFrame;
    this.updateReadoutDOM(this.latestAnalysis);
    this.paintOverlay(true);

    const animStart = performance.now();
    let simTs = baseTime + seedMs + 33;
    const tick = (now: number) => {
      if (this.disposed || this.mode !== 'active' || !this.isSimulating) return;
      const elapsed = now - animStart;
      const t = Math.min(1, elapsed / preset.durationMs);
      const frame = preset.frameAt(t);
      simTs += 33;
      const analysis = this.analyzer.update(frame, simTs, 640, 640);
      this.latestLandmarks = frame;
      this.latestAnalysis = analysis;
      this.engineFps = 30;
      this.engineInfMs = 1.2;
      this.updateReadoutDOM(analysis);
      this.paintOverlay(true);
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
      if (t < 1) {
        this.simRaf = requestAnimationFrame(tick);
      } else {
        this.simRaf = null;
      }
    };
    this.simRaf = requestAnimationFrame(tick);
  }

  private updateReadoutDOM(a: FrameAnalysis | null): void {
    const numEl = this.opts.container.querySelector('#rep-count-num');
    const cardEl = this.opts.container.querySelector('#rep-readout-card');
    const cueEl = this.opts.container.querySelector('#cue-banner');
    const subEl = this.opts.container.querySelector('#cue-sub');
    const rejEl = this.opts.container.querySelector('#rejected-count-txt');
    const phaseEl = this.opts.container.querySelector('#phase-label-txt');
    const angEl = this.opts.container.querySelector('#primary-angle-txt');
    const sideEl = this.opts.container.querySelector('#detected-side-txt');
    const legEl = this.opts.container.querySelector('#rep-leg-line');

    if (!a) {
      if (numEl) numEl.textContent = '0';
      if (cueEl) cueEl.textContent = 'STAND BY';
      if (subEl) subEl.textContent = 'Waiting for pose frame or simulation';
      if (rejEl) rejEl.textContent = 'Uncounted faults: 0';
      if (phaseEl) phaseEl.textContent = 'PHASE: SETUP';
      if (cardEl) cardEl.classList.remove('state-fault');
      return;
    }

    if (numEl) numEl.textContent = String(a.validReps);
    if (legEl) {
      legEl.textContent =
        a.leftReps !== undefined && a.rightReps !== undefined
          ? `Left: ${a.leftReps}  |  Right: ${a.rightReps}`
          : '';
    }
    if (cueEl) cueEl.textContent = translateBanner(a.cueBanner);
    if (subEl) subEl.textContent = a.subCue;
    if (rejEl) {
      rejEl.textContent =
        getLang() === 'id'
          ? `Kesalahan tidak dihitung: ${a.rejectedReps}`
          : `Uncounted faults: ${a.rejectedReps}`;
    }
    if (phaseEl) phaseEl.textContent = `PHASE: ${a.phase}`;
    if (angEl) angEl.textContent = `${a.primaryAngleLabel} ${a.primaryAngleDeg} deg`;
    if (sideEl) sideEl.textContent = a.detectedSide.toUpperCase();

    const isFault =
      a.activeFaults.length > 0 || a.cueBanner.startsWith('NOT COUNTED');
    if (cardEl) cardEl.classList.toggle('state-fault', isFault);
  }

  private paintOverlay(isSimulation: boolean): void {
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
      videoWidth: isSimulation ? 640 : this.videoWidth,
      videoHeight: isSimulation ? 640 : this.videoHeight,
      landmarks: this.latestLandmarks,
      analysis: this.latestAnalysis,
      mirrorX: !isSimulation && this.engine.getFacingMode() === 'user',
      debugEnabled: this.debugEnabled,
      fps: this.engineFps,
      inferenceMs: this.engineInfMs,
      delegate: this.engineDelegate,
      rustWasm: this.engineRustWasm,
      has3DWorld: !isSimulation && this.latestHas3DWorld,
      isSimulation,
    });
  }
}
