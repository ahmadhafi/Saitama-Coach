import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { resolveAppBaseUrl } from '../utils/baseUrl';
import { PoseSmoother } from './math';
import { initRustBiomechanics, isRustWasmReady, rustSmoothLandmarks } from './rustWasm';
import type { NormalizedLandmark } from './types';

export { resolveAppBaseUrl };

export interface PoseEngineState {
  status: 'idle' | 'loading_model' | 'starting_camera' | 'running' | 'error';
  delegate: 'GPU' | 'CPU' | null;
  rustWasm: boolean;
  errorMessage: string | null;
  inferenceMs: number;
  fps: number;
  facingMode: 'user' | 'environment';
}

// Module-level singleton PoseLandmarker so a 16-exercise workout never reloads 9MB model / creates 16 WebGL contexts
let sharedLandmarker: PoseLandmarker | null = null;
let sharedDelegate: 'GPU' | 'CPU' | null = null;
let sharedLoadPromise: Promise<void> | null = null;
let sharedLastDetectTs = 0;

export class LocalPoseEngine {
  private landmarker: PoseLandmarker | null = sharedLandmarker;
  private delegate: 'GPU' | 'CPU' | null = sharedDelegate;
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private rafId: number | null = null;
  private lastVideoTime = -1;
  private lastFrameTs = 0;
  private fpsSmoothed = 0;
  private running = false;
  private facingMode: 'user' | 'environment' = 'user';
  private wakeLock: WakeLockSentinel | null = null;
  private worldSmoother = new PoseSmoother(1.2, 0.04, 1.0);

  private onLandmarks:
    | ((
        landmarks: NormalizedLandmark[] | null,
        worldLandmarks: NormalizedLandmark[] | null,
        timestampMs: number,
        width: number,
        height: number,
        stats: {
          fps: number;
          inferenceMs: number;
          delegate: 'GPU' | 'CPU' | null;
          rustWasm: boolean;
        },
      ) => void)
    | null = null;
  private onState: ((state: PoseEngineState) => void) | null = null;

  getFacingMode(): 'user' | 'environment' {
    return this.facingMode;
  }

  getDelegate(): 'GPU' | 'CPU' | null {
    return this.delegate;
  }

  private emitState(
    status: PoseEngineState['status'],
    errorMessage: string | null = null,
    inferenceMs = 0,
  ): void {
    this.onState?.({
      status,
      delegate: this.delegate,
      rustWasm: isRustWasmReady(),
      errorMessage,
      inferenceMs,
      fps: this.fpsSmoothed,
      facingMode: this.facingMode,
    });
  }

  async ensureModelLoaded(): Promise<void> {
    const baseUrl = resolveAppBaseUrl();
    // Initialize zero-dependency Rust 3D biomechanics WASM in parallel
    await initRustBiomechanics(baseUrl);

    if (sharedLandmarker) {
      this.landmarker = sharedLandmarker;
      this.delegate = sharedDelegate;
      return;
    }

    this.emitState('loading_model');

    if (!sharedLoadPromise) {
      sharedLoadPromise = (async () => {
        const wasmRoot = `${baseUrl}mediapipe/wasm`;
        const modelUrl = `${baseUrl}mediapipe/models/pose_landmarker_full.task`;
        const vision = await FilesetResolver.forVisionTasks(wasmRoot);

        const commonOpts = {
          runningMode: 'VIDEO' as const,
          numPoses: 1,
          minPoseDetectionConfidence: 0.55,
          minPosePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        };

        try {
          sharedLandmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelUrl,
              delegate: 'GPU',
            },
            ...commonOpts,
          });
          sharedDelegate = 'GPU';
        } catch {
          sharedLandmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelUrl,
              delegate: 'CPU',
            },
            ...commonOpts,
          });
          sharedDelegate = 'CPU';
        }
      })().catch((err) => {
        sharedLoadPromise = null;
        throw err;
      });
    }

    await sharedLoadPromise;
    this.landmarker = sharedLandmarker;
    this.delegate = sharedDelegate;
  }

  private async requestWakeLock(): Promise<void> {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinel> };
      };
      if (nav.wakeLock && !this.wakeLock) {
        this.wakeLock = await nav.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      }
    } catch {
      // Optional API
    }
  }

  private async releaseWakeLock(): Promise<void> {
    try {
      if (this.wakeLock) {
        await this.wakeLock.release();
        this.wakeLock = null;
      }
    } catch {
      this.wakeLock = null;
    }
  }

  async start(opts: {
    videoEl: HTMLVideoElement;
    facingMode: 'user' | 'environment';
    onLandmarks: NonNullable<LocalPoseEngine['onLandmarks']>;
    onState: NonNullable<LocalPoseEngine['onState']>;
  }): Promise<void> {
    this.stop();
    this.videoEl = opts.videoEl;
    this.facingMode = opts.facingMode;
    this.onLandmarks = opts.onLandmarks;
    this.onState = opts.onState;

    try {
      await this.ensureModelLoaded();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof Event !== 'undefined' && err instanceof Event
            ? `Failed to load MediaPipe runtime script (${(err.target as HTMLScriptElement | null)?.src ?? 'mediapipe/wasm/vision_wasm_internal.js'}). Confirm MIME types and HTTPS on your host.`
            : String(err);
      this.emitState(
        'error',
        `Local Pose Landmarker failed to load (${msg}). You can still run Debug Simulations or log sets manually.`,
      );
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.emitState(
        'error',
        'Camera API unavailable. On Android Chrome, open over HTTPS (cPanel SSL) or localhost. You can use Debug Simulation or Manual Log below.',
      );
      return;
    }

    this.emitState('starting_camera');
    try {
      // 640x480 ideal gives faster mobile inference (MediaPipe resizes internally to 256x256)
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: this.facingMode },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emitState(
        'error',
        `Camera access unavailable (${msg}). Allow camera permission over HTTPS, or use Debug Simulation / Manual Log below.`,
      );
      return;
    }

    if (!this.videoEl) return;
    this.videoEl.srcObject = this.stream;
    this.videoEl.playsInline = true;
    this.videoEl.muted = true;
    try {
      await this.videoEl.play();
    } catch {
      // Some browsers resolve play after metadata arrives
    }

    await this.requestWakeLock();
    this.running = true;
    this.lastVideoTime = -1;
    this.lastFrameTs = performance.now();
    this.emitState('running');
    this.loop();
  }

  async flipCamera(): Promise<void> {
    if (!this.videoEl || !this.onLandmarks || !this.onState) return;
    const nextFacing = this.facingMode === 'user' ? 'environment' : 'user';
    await this.start({
      videoEl: this.videoEl,
      facingMode: nextFacing,
      onLandmarks: this.onLandmarks,
      onState: this.onState,
    });
  }

  private loop = (): void => {
    if (!this.running || !this.videoEl || !this.landmarker) return;

    const video = this.videoEl;
    if (video.readyState >= 2 && video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = video.currentTime;
      const t0 = performance.now();
      const detectTs = Math.max(t0, sharedLastDetectTs + 1);
      sharedLastDetectTs = detectTs;
      const result = this.landmarker.detectForVideo(video, detectTs);
      const t1 = performance.now();
      const inferenceMs = t1 - t0;

      const dt = t1 - this.lastFrameTs;
      if (dt > 0 && dt < 2000) {
        const instFps = 1000 / dt;
        this.fpsSmoothed =
          this.fpsSmoothed === 0 ? instFps : this.fpsSmoothed * 0.8 + instFps * 0.2;
      }
      this.lastFrameTs = t1;

      const firstPose = result.landmarks?.[0] ?? null;
      const rawLandmarks: NormalizedLandmark[] | null = firstPose
        ? firstPose.map((lm) => ({
            x: lm.x,
            y: lm.y,
            z: lm.z,
            visibility: lm.visibility ?? 1,
          }))
        : null;

      // Smooth 2D image landmarks via Rust WASM One-Euro filter when active
      const landmarks = rawLandmarks
        ? rustSmoothLandmarks(rawLandmarks, t0, 1.4, 0.05, 1.0) ?? rawLandmarks
        : null;

      const firstWorld = result.worldLandmarks?.[0] ?? null;
      const rawWorldLandmarks: NormalizedLandmark[] | null = firstWorld
        ? firstWorld.map((lm) => ({
            x: lm.x,
            y: lm.y,
            z: lm.z,
            visibility: lm.visibility ?? 1,
          }))
        : null;
      const worldLandmarks = rawWorldLandmarks
        ? this.worldSmoother.smooth(rawWorldLandmarks, t0)
        : null;

      this.onLandmarks?.(
        landmarks,
        worldLandmarks,
        t0,
        video.videoWidth || 640,
        video.videoHeight || 480,
        {
          fps: this.fpsSmoothed,
          inferenceMs,
          delegate: this.delegate,
          rustWasm: isRustWasmReady(),
        },
      );
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  stop(): void {
    this.running = false;
    this.worldSmoother.reset();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    void this.releaseWakeLock();
  }

  dispose(): void {
    // Stop camera & wake lock, but keep sharedLandmarker warm in memory for instant next exercise
    this.stop();
    this.onLandmarks = null;
    this.onState = null;
  }
}
