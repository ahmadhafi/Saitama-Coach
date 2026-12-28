import { VoiceCoach } from '../../audio/voiceCoach';
import { getLang, translateBanner } from '../../i18n/translations';
import { renderPoseOverlay } from '../../cv/debugOverlay';
import { renderDemoCanvas } from '../../cv/exercises/formDemoAnimator';
import { getCameraExerciseSpec } from '../../cv/exercises';
import { LocalPoseEngine } from '../../cv/poseEngine';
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
  targetRepsLabel: string;
  voiceCoach: VoiceCoach;
  debugDefault: boolean;
  guideDefault: boolean;
  onCompleteSet(result: CameraSetCompletion): void;
  onCancel?(): void;
}

function getDemoTheme() {
  const isDark =
    document.documentElement.dataset['theme'] === 'dark' ||
    (!document.documentElement.dataset['theme'] &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  return isDark
    ? {
        bg: '#101214',
        floor: '#2a2f37',
        bone: '#f1f3f5',
        accent: '#3b82f6',
        muted: '#6b7280',
        text: '#d1d5db',
        guide: '#3b82f6',
      }
    : {
        bg: '#f0f2f5',
        floor: '#adb4be',
        bone: '#111316',
        accent: '#1d4ed8',
        muted: '#8c95a2',
        text: '#374151',
        guide: '#1d4ed8',
      };
}

/**
 * Two-step camera coach implementing the user's explicit rule:
 * 1) "Lead by Example" animated skeletal demonstration + form checkpoints first.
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
  private cameraStatusText = 'Ready';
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
    this.opts.container.innerHTML = `
      <div class="stack">
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">Step 1 of 2 — Lead by Example (${s.stageLabel})</div>
              <h2>${s.name} — Target Form Demonstration</h2>
            </div>
            <div class="muted small tabular">Target: ${this.opts.targetRepsLabel}</div>
          </div>
          <p class="small muted">Watch one clean rep before we count yours. Reps with incomplete depth or a major form error will not be counted and will trigger a voice correction.</p>

          <div class="demo-canvas-wrap">
            <canvas id="lead-demo-canvas" class="demo-canvas" width="640" height="320"></canvas>
          </div>
          <div class="small muted">${s.demoViewBoxNote}</div>

          <div class="grid-2">
            <div class="panel-alt stack-sm">
              <h3>Counted Form Rules</h3>
              <ul class="clean-list">
                ${s.countedRules.map((r) => `<li>${r}</li>`).join('')}
              </ul>
            </div>
            <div class="panel-alt stack-sm">
              <h3>Not Counted (Major Faults)</h3>
              <ul class="clean-list">
                ${s.rejectedRules.map((r) => `<li>${r}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div class="panel-alt">
            <h3>Camera Placement</h3>
            <div class="small muted">
              <strong>Angle:</strong> ${s.cameraAngle} &nbsp;|&nbsp;
              <strong>Height:</strong> ${s.cameraHeight} &nbsp;|&nbsp;
              <strong>Distance:</strong> ${s.cameraDistance}
            </div>
            <p class="small muted" style="margin-top:6px;margin-bottom:0">${s.orientationHint}</p>
          </div>

          <p class="disclosure-note" style="margin:0">
            <strong>Camera limitation:</strong> ${s.unjudgedDisclosure}
          </p>

          <div class="row">
            <button id="btn-start-camera-set" class="btn btn-primary">Start Camera Set</button>
            <button id="btn-demo-manual" class="btn">Log Manually Instead</button>
            ${this.opts.onCancel ? '<button id="btn-demo-cancel" class="btn">Back</button>' : ''}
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
        renderDemoCanvas(ctx, targetW / dpr, targetH / dpr, s.id, cycleT, getDemoTheme(), false);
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
    this.opts.container.innerHTML = `
      <div class="panel stack-sm">
        <div class="kicker">Manual Fallback — ${s.name}</div>
        <h2>Log Set Manually</h2>
        <p class="small muted">Use manual logging when room lighting, framing distance, or camera permissions prevent reliable pose tracking.</p>
        <div class="grid-2">
          <div class="field">
            <label for="manual-reps">Completed clean reps (${this.opts.targetRepsLabel})</label>
            <input id="manual-reps" class="input tabular" type="number" min="0" max="200" value="10" />
          </div>
          <div class="field">
            <label for="manual-form">Self-checked form quality</label>
            <select id="manual-form" class="select">
              <option value="yes">All reps met full range and clean form</option>
              <option value="no">Form broke down / incomplete depth on any rep</option>
            </select>
          </div>
        </div>
        <div class="row">
          <button id="btn-manual-save" class="btn btn-primary">Save Set</button>
          <button id="btn-manual-back" class="btn">Back to Demo</button>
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
    const presets = s.getSimulationPresets();

    this.opts.container.innerHTML = `
      <div class="stack">
        <div class="stack-sm">
          <div class="row-between">
            <div class="kicker" style="margin:0">${s.name}</div>
            <div id="cam-status-line" class="small muted">${this.cameraStatusText}</div>
          </div>
          <div class="scroll-strip">
            <button id="btn-flip-cam" class="btn btn-sm">Flip Camera</button>
            <button id="btn-toggle-guide" class="btn btn-sm ${this.guideEnabled ? 'btn-active' : ''}">Guide: ${this.guideEnabled ? 'On' : 'Off'}</button>
            <button id="btn-toggle-voice" class="btn btn-sm ${this.opts.voiceCoach.isEnabled() ? 'btn-active' : ''}">Voice: ${this.opts.voiceCoach.isEnabled() ? 'On' : 'Off'}</button>
            <button id="btn-toggle-debug" class="btn btn-sm ${this.debugEnabled ? 'btn-active' : ''}">Debug: ${this.debugEnabled ? 'On' : 'Off'}</button>
            <button id="btn-toggle-demo" class="btn btn-sm">Watch Demo</button>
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
              <button id="btn-finish-set" class="btn btn-primary" style="flex:1">Save Set</button>
              <button id="btn-switch-manual" class="btn">Log Manually</button>
            </div>

            <div id="debug-sim-panel" class="panel-alt stack-sm" style="${this.debugEnabled ? '' : 'display:none'}">
              <div class="row-between">
                <h3>Debug Form Simulator</h3>
                <span class="small muted">Runs exact analyzer state machine</span>
              </div>
              <div class="sim-row">
                ${presets
                  .map(
                    (p) =>
                      `<button class="btn btn-sm" data-sim-id="${p.id}" title="${p.description}">${p.label}</button>`,
                  )
                  .join('')}
                <button id="btn-sim-reset" class="btn btn-sm">Reset Reps</button>
              </div>
            </div>
          </div>

          <div class="stack-sm coach-readout-col">
            <div id="rep-readout-card" class="rep-readout-card">
              <div class="rep-hud-top">
                <div class="rep-count-box">
                  <div class="kicker" style="margin:0">REPS</div>
                  <div id="rep-count-num" class="rep-big-number">0</div>
                  <div id="rep-leg-line" class="small muted tabular"></div>
                </div>
                <div class="rep-cue-box">
                  <div id="rep-target-line" class="rep-target-line">Target: ${this.opts.targetRepsLabel}</div>
                  <div id="cue-banner" class="cue-banner">STAND BY</div>
                  <div id="cue-sub" class="cue-sub">Initializing Full 3D pose model...</div>
                </div>
              </div>
              <div class="rejected-strip">
                <span id="rejected-count-txt">Uncounted faults: 0</span>
                <span id="phase-label-txt">PHASE: SETUP</span>
              </div>
            </div>

            <div class="panel-alt stack-sm">
              <div class="row-between">
                <span class="small"><strong>Angle:</strong> <span id="primary-angle-txt" class="tabular">--</span></span>
                <span class="small muted">Side: <span id="detected-side-txt">--</span></span>
              </div>
              <p class="small muted" style="margin:0">${s.unjudgedDisclosure}</p>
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
      btn.textContent = `Guide: ${this.guideEnabled ? 'On' : 'Off'}`;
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
      btn.textContent = `Voice: ${next ? 'On' : 'Off'}`;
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
    const tick = (now: number) => {
      if (this.disposed || this.mode !== 'active') return;
      if (this.guideEnabled) {
        const pip = this.opts.container.querySelector<HTMLCanvasElement>('#guide-pip-canvas');
        const ctx = pip?.getContext('2d');
        if (pip && ctx) {
          const cycleT = ((now - startTs) % this.spec.demoCycleMs) / this.spec.demoCycleMs;
          renderDemoCanvas(
            ctx,
            pip.width,
            pip.height,
            this.spec.id,
            cycleT,
            {
              bg: '#101214',
              floor: '#2a2f37',
              bone: '#f1f3f5',
              accent: '#3b82f6',
              muted: '#6b7280',
              text: '#d1d5db',
              guide: '#3b82f6',
            },
            true,
          );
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
