import type { VoiceCueRequest } from '../cv/types';
import { getLang, translateVoiceCue, type AppLanguage } from '../i18n/translations';

export class VoiceCoach {
  private enabled = true;
  private lang: AppLanguage = getLang();
  private audioCtx: AudioContext | null = null;
  private lastCueTimes = new Map<string, number>();
  private selectedVoices: Partial<Record<AppLanguage, SpeechSynthesisVoice | null>> = {};
  private speakTimer: number | null = null;
  private unlocked = false;

  constructor() {
    this.initVoices();
  }

  setLanguage(lang: AppLanguage): void {
    this.lang = lang;
    this.initVoices();
  }

  getLanguage(): AppLanguage {
    return this.lang;
  }

  private initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      try {
        const voices = window.speechSynthesis.getVoices();
        if (!voices || voices.length === 0) return;
        this.selectedVoices.id =
          voices.find((v) => v.lang.toLowerCase() === 'id-id') ??
          voices.find((v) => v.lang.toLowerCase().startsWith('id')) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('ms')) ??
          null;
        this.selectedVoices.en =
          voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
          voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
          voices[0] ??
          null;
      } catch {
        // Ignore
      }
    };
    pick();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', pick);
    } catch {
      // Older WebView fallback
    }
  }

  /**
   * Must be called from a user gesture (click / tap) so Android WebView & Chrome
   * unlock Web Audio tones and speech synthesis.
   */
  unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        if (!this.audioCtx) this.audioCtx = new AudioCtor();
        if (this.audioCtx.state === 'suspended') {
          void this.audioCtx.resume();
        }
        if (!this.unlocked) {
          const buf = this.audioCtx.createBuffer(1, 1, 22050);
          const src = this.audioCtx.createBufferSource();
          src.buffer = buf;
          src.connect(this.audioCtx.destination);
          src.start(0);
          this.unlocked = true;
        }
      }
    } catch {
      // Ignore
    }
    this.initVoices();
    try {
      if ('speechSynthesis' in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // Ignore
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      if (this.speakTimer !== null) {
        window.clearTimeout(this.speakTimer);
        this.speakTimer = null;
      }
      if (typeof window !== 'undefined') {
        const bridge = (window as unknown as { SaitamaAndroid?: { stopSpeech?: () => void } })
          .SaitamaAndroid;
        try {
          bridge?.stopSpeech?.();
        } catch {
          // Ignore
        }
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  resetCooldowns(): void {
    this.lastCueTimes.clear();
  }

  private playTone(freqHz: number, durationMs: number, delaySec = 0, peakGain = 0.22): void {
    if (!this.enabled || typeof window === 'undefined') return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtor();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freqHz;
      const start = this.audioCtx.currentTime + delaySec;
      const end = start + durationMs / 1000;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    } catch {
      // Audio playback blocked before user gesture
    }
  }

  private speakText(rawText: string, rate: number, interrupt: boolean): void {
    if (typeof window === 'undefined') return;
    const activeLang = getLang();
    this.lang = activeLang;
    const text = translateVoiceCue(rawText, activeLang);

    // Inside Android APK WebView, window.speechSynthesis is often missing or silent.
    // Route directly to native Android TextToSpeech via SaitamaAndroid bridge when available.
    const bridge = (
      window as unknown as {
        SaitamaAndroid?: {
          speak?: (text: string, lang: string, rate: number, interrupt: boolean) => void;
        };
      }
    ).SaitamaAndroid;
    if (bridge && typeof bridge.speak === 'function') {
      try {
        bridge.speak(text, activeLang, rate, interrupt);
        return;
      } catch {
        // Fall through to Web Speech API
      }
    }

    if (!('speechSynthesis' in window)) return;

    try {
      const synth = window.speechSynthesis;
      if (this.speakTimer !== null) {
        window.clearTimeout(this.speakTimer);
        this.speakTimer = null;
      }
      const doSpeak = () => {
        if (!this.enabled) return;
        try {
          if (synth.paused) synth.resume();
          const utter = new SpeechSynthesisUtterance(text);
          const preferredVoice = this.selectedVoices[activeLang];
          if (preferredVoice) utter.voice = preferredVoice;
          utter.lang = activeLang === 'id' ? (preferredVoice?.lang || 'id-ID') : (preferredVoice?.lang || 'en-US');
          utter.rate = rate;
          utter.pitch = 1.0;
          utter.volume = 1.0;
          synth.speak(utter);
        } catch {
          // Safe fallback
        }
      };

      // Android Chromium silently drops speak() if called synchronously right after cancel()
      if (interrupt && (synth.speaking || synth.pending)) {
        synth.cancel();
        this.speakTimer = window.setTimeout(doSpeak, 45);
      } else {
        doSpeak();
      }
    } catch {
      // Safe fallback when speech synthesis is unavailable
    }
  }

  announce(cue: VoiceCueRequest | null, nowMs = Date.now()): void {
    if (!this.enabled || !cue) return;

    const cooldown =
      cue.priority === 'setup'
        ? 3800
        : cue.key.startsWith('live_fault_')
          ? 2600
          : 120;
    const prev = this.lastCueTimes.get(cue.key);
    if (prev !== undefined && nowMs - prev < cooldown) {
      return;
    }
    this.lastCueTimes.set(cue.key, nowMs);

    if (cue.priority === 'rep') {
      this.playTone(880, 90, 0, 0.24);
      this.playTone(1046, 110, 0.08, 0.2);
    } else if (cue.priority === 'correction') {
      this.playTone(340, 120, 0, 0.26);
      this.playTone(230, 170, 0.14, 0.26);
    } else if (cue.priority === 'setup') {
      this.playTone(523, 90, 0, 0.16);
      this.playTone(659, 110, 0.09, 0.16);
    }

    const interrupt = cue.priority === 'correction' || cue.priority === 'rep';
    const rate = cue.priority === 'correction' ? 1.02 : 1.08;
    this.speakText(cue.text, rate, interrupt);
  }

  speakImmediate(text: string): void {
    if (!this.enabled) return;
    this.unlock();
    this.playTone(523, 90, 0, 0.18);
    this.playTone(659, 90, 0.09, 0.18);
    this.playTone(784, 150, 0.18, 0.2);
    this.speakText(text, 1.04, true);
  }
}
