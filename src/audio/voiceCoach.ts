import type { VoiceCueRequest } from '../cv/types';

export class VoiceCoach {
  private enabled = true;
  private audioCtx: AudioContext | null = null;
  private lastCueTimes = new Map<string, number>();

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  resetCooldowns(): void {
    this.lastCueTimes.clear();
  }

  private playTone(freqHz: number, durationMs: number, delaySec = 0): void {
    if (!this.enabled || typeof window === 'undefined') return;
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtor();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freqHz;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      const start = this.audioCtx.currentTime + delaySec;
      osc.start(start);
      osc.stop(start + durationMs / 1000);
    } catch {
      // Audio playback blocked before user gesture
    }
  }

  announce(cue: VoiceCueRequest | null, nowMs = Date.now()): void {
    if (!this.enabled || !cue) return;

    const cooldown = cue.priority === 'setup' ? 3800 : 120;
    const prev = this.lastCueTimes.get(cue.key);
    if (prev !== undefined && nowMs - prev < cooldown) {
      return;
    }
    this.lastCueTimes.set(cue.key, nowMs);

    if (cue.priority === 'rep') {
      this.playTone(880, 90, 0);
    } else if (cue.priority === 'correction') {
      this.playTone(320, 110, 0);
      this.playTone(250, 150, 0.13);
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (cue.priority === 'correction' || cue.priority === 'rep') {
        synth.cancel();
      }
      const utter = new SpeechSynthesisUtterance(cue.text);
      utter.lang = 'en-US';
      utter.rate = cue.priority === 'correction' ? 1.04 : 1.1;
      utter.pitch = 1.0;
      synth.speak(utter);
    } catch {
      // Safe fallback when speech synthesis is unavailable
    }
  }

  speakImmediate(text: string): void {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore
    }
  }
}
