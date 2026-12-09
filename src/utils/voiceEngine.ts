/**
 * Browser Web Speech API wrapper (STT + TTS) with calm male/neutral voice selection,
 * mute awareness, speaking/listening state callbacks, and graceful browser fallbacks.
 */

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface ListenOptions {
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal?: (transcript: string) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const PREFERRED_VOICE_PATTERNS: readonly RegExp[] = [
  /Google UK English Male/i,
  /Microsoft Ryan|Microsoft Guy|Microsoft Christopher|Microsoft Andrew|Microsoft Eric/i,
  /Daniel|Alex|Oliver|Arthur|Liam/i,
  /Google US English/i,
  /Microsoft David|Microsoft Mark/i,
];

type SpeakingListener = (speaking: boolean) => void;

class VoiceEngine {
  private muted = false;
  private speaking = false;
  private listening = false;
  private recognition: SpeechRecognitionLike | null = null;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private speakingListeners = new Set<SpeakingListener>();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refreshVoices = () => {
        this.cachedVoice = this.pickBestVoice();
      };
      refreshVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      } catch {
        // Ignore older browsers without EventTarget on speechSynthesis
      }
    }
  }

  private emitSpeaking(next: boolean): void {
    if (this.speaking === next) return;
    this.speaking = next;
    this.speakingListeners.forEach((cb) => {
      try {
        cb(next);
      } catch {
        // Ignore listener errors
      }
    });
  }

  subscribeSpeaking(listener: SpeakingListener): () => void {
    this.speakingListeners.add(listener);
    listener(this.speaking);
    return () => {
      this.speakingListeners.delete(listener);
    };
  }

  isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  isListening(): boolean {
    return this.listening;
  }

  setMuted(muted: boolean): void {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.cancelSpeech();
    }
  }

  getMuted(): boolean {
    return this.muted;
  }

  private pickBestVoice(): SpeechSynthesisVoice | null {
    if (!this.isTtsSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const englishVoices = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
    const pool = englishVoices.length > 0 ? englishVoices : voices;

    for (const pattern of PREFERRED_VOICE_PATTERNS) {
      const match = pool.find((v) => pattern.test(v.name));
      if (match) return match;
    }

    const maleHint = pool.find((v) => /\bmale\b/i.test(v.name));
    if (maleHint) return maleHint;

    return pool.find((v) => v.default) || pool[0] || null;
  }

  speak(text: string, options: SpeakOptions = {}): boolean {
    const cleaned = String(text || '').trim();
    if (!cleaned || this.muted || !this.isTtsSupported()) {
      options.onEnd?.();
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'en-US';
      utterance.rate = options.rate ?? 0.96;
      utterance.pitch = options.pitch ?? 0.96;
      utterance.volume = options.volume ?? 0.92;

      const voice = this.cachedVoice || this.pickBestVoice();
      if (voice) {
        this.cachedVoice = voice;
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        this.emitSpeaking(true);
        options.onStart?.();
      };
      utterance.onend = () => {
        this.emitSpeaking(false);
        options.onEnd?.();
      };
      utterance.onerror = () => {
        this.emitSpeaking(false);
        options.onEnd?.();
      };

      synth.speak(utterance);
      return true;
    } catch {
      this.emitSpeaking(false);
      options.onEnd?.();
      return false;
    }
  }

  cancelSpeech(): void {
    if (this.isTtsSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
    this.emitSpeaking(false);
  }

  startListening(options: ListenOptions): boolean {
    if (!this.isSttSupported()) {
      options.onError?.('Voice input requires Chrome/Edge — type your question instead');
      return false;
    }

    this.cancelSpeech();
    this.stopListening();

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecognitionCtor) return false;

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let finalTranscript = '';

      recognition.onstart = () => {
        this.listening = true;
        options.onStart?.();
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res?.[0]?.transcript || '';
          if (res.isFinal) {
            finalTranscript += text;
          } else {
            interim += text;
          }
        }

        const combined = (finalTranscript + interim).trim();
        if (combined) {
          options.onInterim?.(combined);
        }

        if (finalTranscript.trim()) {
          const completed = finalTranscript.trim();
          finalTranscript = '';
          this.listening = false;
          options.onFinal?.(completed);
        }
      };

      recognition.onerror = (event) => {
        this.listening = false;
        const err = event?.error || '';
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          options.onError?.('Microphone permission denied — type your question instead');
        } else if (err !== 'aborted' && err !== 'no-speech') {
          options.onError?.('Could not capture voice — type your question instead');
        }
      };

      recognition.onend = () => {
        this.listening = false;
        if (finalTranscript.trim()) {
          const completed = finalTranscript.trim();
          finalTranscript = '';
          options.onFinal?.(completed);
        }
        options.onEnd?.();
      };

      this.recognition = recognition;
      recognition.start();
      return true;
    } catch {
      this.listening = false;
      options.onError?.('Voice input requires Chrome/Edge — type your question instead');
      return false;
    }
  }

  stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop errors
      }
      this.recognition = null;
    }
    this.listening = false;
  }
}

export const voiceEngine = new VoiceEngine();
