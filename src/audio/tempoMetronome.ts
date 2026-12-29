/**
 * Zero-dependency Web Audio Smart Tempo Metronome (3-1-1 Eccentric-Pause-Concentric)
 * & crisp 3-2-1 countdown tones — works cleanly on both Web browsers and Android APK WebView.
 */

export type TempoPattern = '3-1-1' | '2-1-2' | '1-0-1';

export class TempoMetronome {
  private audioCtx: AudioContext | null = null;
  private timerId: number | null = null;
  private running = false;
  private pattern: TempoPattern = '3-1-1';
  private tickIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      if (!this.audioCtx) this.audioCtx = new Ctor();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private click(freq: number, durationMs: number, volume = 0.2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationMs / 1000 + 0.02);
    } catch {
      // Ignore audio restrictions
    }
  }

  playCountdownBeep(secLeft: number): void {
    if (secLeft === 0) {
      this.click(1046, 180, 0.28);
    } else {
      this.click(660, 90, 0.2);
    }
  }

  isRunning(): boolean {
    return this.running;
  }

  getPattern(): TempoPattern {
    return this.pattern;
  }

  setPattern(pattern: TempoPattern): void {
    this.pattern = pattern;
    this.tickIdx = 0;
  }

  start(onPhase?: (phase: 'lower' | 'pause' | 'lift') => void): void {
    this.stop();
    this.running = true;
    this.tickIdx = 0;

    const getCycle = (): Array<'lower' | 'pause' | 'lift'> => {
      if (this.pattern === '2-1-2') return ['lower', 'lower', 'pause', 'lift', 'lift'];
      if (this.pattern === '1-0-1') return ['lower', 'lift'];
      return ['lower', 'lower', 'lower', 'pause', 'lift']; // 3-1-1 Hypertrophy Tempo
    };

    const step = () => {
      if (!this.running) return;
      const cycle = getCycle();
      const phase = cycle[this.tickIdx % cycle.length]!;
      this.tickIdx += 1;
      if (phase === 'lower') this.click(440, 65, 0.16);
      else if (phase === 'pause') this.click(587, 75, 0.2);
      else this.click(880, 95, 0.24);
      onPhase?.(phase);
    };

    step();
    this.timerId = window.setInterval(step, 1000);
  }

  stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
