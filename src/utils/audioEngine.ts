/**
 * Web Audio API cinematic ambient space engine + harmonic morph chimes
 * + direct `/assets/intro-narration.mp3` loader with Web Speech API fallback.
 */
import { voiceEngine } from './voiceEngine';

const NARRATION_MP3_PATH = '/assets/intro-narration.mp3';

const MORPH_CHIME_NOTES: readonly number[][] = [
  [261.63, 392.0, 523.25], // 2.5s: Portrait morph (C4 + G4 + C5)
  [293.66, 440.0, 659.25], // 10.0s: Neural brain morph (D4 + A4 + E5)
  [329.63, 493.88, 783.99], // 18.0s: Constellation scatter reveal (E4 + B4 + G5)
  [392.0, 587.33, 880.0], // 46.0s: "You" spark awakening (G4 + D5 + A5)
  [523.25, 659.25, 1046.5], // 53.2s: Arc arrival pulse on Utkarsh Srivastava center hub
];

class PortfolioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padRunning = false;
  private isMuted = false;
  private mode: 'entry' | 'intro' | 'interactive' = 'entry';

  // Narration MP3 playback & clock sync
  private narrationAudio: HTMLAudioElement | null = null;
  private narrationActive = false;
  private narrationFailed = false;
  private lastSpokenBeatId: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0.0001 : 1.0;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAmbientPad(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.padRunning) return;

    try {
      const padGain = ctx.createGain();
      padGain.gain.value = 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      filter.Q.value = 0.85;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.065;
      lfoGain.gain.value = 65;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const freqs: Array<{ hz: number; type: OscillatorType; detune: number; gain: number }> = [
        { hz: 65.41, type: 'sine', detune: -4, gain: 0.4 },
        { hz: 65.41, type: 'triangle', detune: 5, gain: 0.12 },
        { hz: 98.0, type: 'sine', detune: 3, gain: 0.22 },
        { hz: 146.83, type: 'sine', detune: -6, gain: 0.11 },
      ];

      const oscs: OscillatorNode[] = [lfo];
      for (const spec of freqs) {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = spec.type;
        osc.frequency.value = spec.hz;
        osc.detune.value = spec.detune;
        oscGain.gain.value = spec.gain;
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        oscs.push(osc);
      }

      lfo.start();
      filter.connect(padGain);
      padGain.connect(this.masterGain);

      this.padGain = padGain;
      this.padOscs = oscs;
      this.padRunning = true;
    } catch {
      // Ignore Web Audio creation errors in restricted environments
    }
  }

  private rampPadVolume(target: number, durationSec = 1.4): void {
    if (!this.ctx || !this.padGain) return;
    const now = this.ctx.currentTime;
    try {
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.setValueAtTime(Math.max(0.0001, this.padGain.gain.value), now);
      this.padGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + durationSec);
    } catch {
      // Ignore scheduling errors
    }
  }

  /** Unlock Web Audio context on user gesture (called by "Step inside, sound on"). */
  unlock(): void {
    this.ensureContext();
    this.ensureAmbientPad();
  }

  /** Start the intro soundscape: plays `/assets/intro-narration.mp3` synchronously if present, else Web Speech API. */
  startIntro(): void {
    this.mode = 'intro';
    this.lastSpokenBeatId = null;
    this.unlock();
    this.stopNarration(false);

    // Soft dark ambient drone layered cleanly underneath spoken narration
    this.rampPadVolume(0.085, 1.8);

    if (typeof Audio === 'undefined') return;

    try {
      const audio = new Audio(NARRATION_MP3_PATH);
      audio.preload = 'auto';
      audio.muted = this.isMuted;
      audio.volume = 0.95;
      audio.currentTime = 0;

      // Mark active synchronously so robotic TTS does not fire while MP3 buffers
      this.narrationAudio = audio;
      this.narrationActive = true;
      this.narrationFailed = false;
      voiceEngine.cancelSpeech();

      audio.addEventListener('ended', () => {
        this.narrationActive = false;
        this.narrationAudio = null;
      });

      audio.addEventListener('error', () => {
        console.warn('[AudioEngine] Could not load /assets/intro-narration.mp3 — falling back to browser TTS.');
        this.narrationActive = false;
        this.narrationFailed = true;
        this.narrationAudio = null;
      });

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          console.warn('[AudioEngine] MP3 playback blocked or failed:', err);
          this.narrationActive = false;
          this.narrationFailed = true;
          this.narrationAudio = null;
        });
      }
    } catch {
      this.narrationActive = false;
      this.narrationFailed = true;
    }
  }

  /**
   * Speaks each introScript.ts line via Web Speech API ONLY if `/assets/intro-narration.mp3`
   * failed to load or is absent.
   */
  speakIntroBeat(beatId: string | null, spokenText: string): void {
    if (!beatId || !spokenText || this.mode !== 'intro') return;
    if (this.narrationActive || !this.narrationFailed || this.isMuted) return;
    if (this.lastSpokenBeatId === beatId) return;

    this.lastSpokenBeatId = beatId;
    voiceEngine.speak(spokenText, {
      rate: 1.04,
      pitch: 0.96,
      volume: 0.92,
    });
  }

  /**
   * Speaks the closing interactive handoff prompt ("So tell me... how can I help?") via TTS
   * ONLY if the MP3 narration is not already playing that closing line.
   */
  speakFinaleLine(text: string): void {
    if (!text || this.narrationActive || this.isMuted) return;
    voiceEngine.speak(text, {
      rate: 1.02,
      pitch: 0.96,
      volume: 0.92,
    });
  }

  /**
   * Returns synced narration playback time (seconds) once MP3 playback has actually started;
   * otherwise returns `null` so the intro scene uses its smooth internal clock.
   */
  getSyncedIntroTime(): number | null {
    if (
      this.narrationActive &&
      this.narrationAudio &&
      !this.narrationAudio.paused &&
      this.narrationAudio.currentTime > 0 &&
      Number.isFinite(this.narrationAudio.currentTime)
    ) {
      return this.narrationAudio.currentTime;
    }
    return null;
  }

  /** Stop narration immediately on Skip Intro, or allow the final sentence to finish at natural intro end. */
  stopNarration(preserveSpeech = false): void {
    this.lastSpokenBeatId = null;
    if (!preserveSpeech) {
      voiceEngine.cancelSpeech();
    }

    if (this.narrationAudio) {
      // At natural intro completion (54s), let your MP3 finish speaking Line 6 ("So tell me... how can I help?")
      if (preserveSpeech && this.narrationActive && !this.narrationAudio.paused && !this.narrationAudio.ended) {
        return;
      }

      this.narrationActive = false;
      try {
        this.narrationAudio.pause();
        this.narrationAudio.currentTime = 0;
      } catch {
        // Ignore media stop errors
      }
      this.narrationAudio = null;
    } else {
      this.narrationActive = false;
    }
  }

  /** Transition cleanly into interactive constellation mode with a very quiet non-intrusive ambient hum. */
  enterInteractive(unlockIfNeeded = false, preserveSpeech = false): void {
    this.mode = 'interactive';
    this.stopNarration(preserveSpeech);
    if (unlockIfNeeded) {
      this.unlock();
    }
    if (this.padRunning) {
      this.rampPadVolume(0.032, 1.6);
    }
  }

  /** Trigger a soft harmonic chime at morph / ignition milestones (stageIndex: 0..4). */
  triggerMorphChime(stageIndex: number): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const chord = MORPH_CHIME_NOTES[stageIndex] ?? MORPH_CHIME_NOTES[0];
    const now = ctx.currentTime;

    chord.forEach((freq, idx) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);

        const peak = idx === 0 ? 0.036 : 0.02;
        gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(peak, now + idx * 0.06 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.45);

        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 1.5);
      } catch {
        // Ignore scheduling errors
      }
    });
  }

  /** Subtle interactive UI node click chime (respects mute state). */
  playChime(freq = 640, volume = 0.055): void {
    if (this.isMuted || !this.ctx || this.ctx.state !== 'running' || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.14);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {
      // Ignore audio errors
    }
  }

  /** Mutes or unmutes Web Audio drone, MP3 narration, and Web Speech API TTS. */
  setMuted(muted: boolean): void {
    this.isMuted = Boolean(muted);
    voiceEngine.setMuted(this.isMuted);

    if (this.narrationAudio) {
      this.narrationAudio.muted = this.isMuted;
    }

    if (!this.isMuted) {
      this.unlock();
      if (this.mode === 'interactive') {
        this.rampPadVolume(0.032, 0.8);
      } else if (this.mode === 'intro') {
        this.rampPadVolume(0.085, 0.8);
      }
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(this.isMuted ? 0.0001 : 1.0, now + 0.25);
      } catch {
        // Ignore ramp errors
      }
    }
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  dispose(): void {
    this.stopNarration(false);
    this.padOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignore stop errors
      }
    });
    this.padOscs = [];
    this.padRunning = false;
  }
}

export const audioEngine = new PortfolioAudioEngine();