import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square } from 'lucide-react';
import { GUIDED_TOUR_STOPS } from '../services/portfolioAI';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { audioEngine } from '../utils/audioEngine';
import { voiceEngine } from '../utils/voiceEngine';
import AIResponseOverlay from './AIResponseOverlay';

export default function CommandBar() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const tourActive = usePortfolioStore((s) => s.tourActive);
  const tourIndex = usePortfolioStore((s) => s.tourIndex);
  const aiLoading = usePortfolioStore((s) => s.aiLoading);
  const aiSpeaking = usePortfolioStore((s) => s.aiSpeaking);
  const startTour = usePortfolioStore((s) => s.startTour);
  const stepTour = usePortfolioStore((s) => s.stepTour);
  const stopTour = usePortfolioStore((s) => s.stopTour);
  const askAI = usePortfolioStore((s) => s.askAI);
  const stopAISpeech = usePortfolioStore((s) => s.stopAISpeech);

  const [inputValue, setInputValue] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [entered, setEntered] = useState(appPhase === 'interactive');
  const inputRef = useRef(null);

  useEffect(() => {
    if (appPhase !== 'interactive') {
      setEntered(false);
      return undefined;
    }
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, [appPhase]);

  useEffect(() => {
    return () => {
      voiceEngine.stopListening();
    };
  }, []);

  const submitQuery = (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed || aiLoading) return;

    audioEngine.playChime(659.25, 0.055);
    setInputValue('');
    setVoiceNote('');
    void askAI(trimmed);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitQuery(inputValue);
  };

  const handleMicToggle = () => {
    // Clicking mic while AI is speaking cleanly interrupts TTS
    if (aiSpeaking && !listening) {
      stopAISpeech();
      return;
    }

    if (listening) {
      voiceEngine.stopListening();
      setListening(false);
      setVoiceNote('');
      return;
    }

    if (!voiceEngine.isSttSupported()) {
      setVoiceNote('Voice input requires Chrome/Edge — type your question instead');
      inputRef.current?.focus();
      return;
    }

    voiceEngine.startListening({
      onStart: () => {
        setListening(true);
        setVoiceNote('Listening...');
      },
      onInterim: (transcript) => {
        setInputValue(transcript);
      },
      onFinal: (finalTranscript) => {
        setListening(false);
        setVoiceNote('');
        setInputValue(finalTranscript);
        submitQuery(finalTranscript);
      },
      onError: (msg) => {
        setListening(false);
        setVoiceNote(msg);
      },
      onEnd: () => {
        setListening(false);
      },
    });
  };

  const isInteractive = appPhase === 'interactive';
  if (!isInteractive) return null;

  const isFocused = Boolean(activeNodeId);
  const currentTourStop = tourActive ? GUIDED_TOUR_STOPS[tourIndex] : null;
  const sttSupported = voiceEngine.isSttSupported();

  return (
    <div
      data-testid="command-bar"
      data-focused={isFocused ? 'true' : 'false'}
      className={`fixed bottom-12 sm:bottom-7 z-30 transition-all duration-[800ms] ease-out pointer-events-none ${
        entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      } ${
        isFocused
          ? 'left-1/2 -translate-x-1/2 w-[min(460px,90vw)] md:left-[28%] md:-translate-x-1/2 md:w-[min(440px,46vw)]'
          : 'left-1/2 -translate-x-1/2 w-[min(560px,92vw)]'
      }`}
    >
      <div className="flex flex-col items-center pointer-events-auto">
        {/* Minimal Floating Glassmorphic AI Response Panel */}
        <AIResponseOverlay />

        {/* Active 4-Stop Guided Tour Strip */}
        {tourActive && (
          <div
            data-testid="guided-tour-strip"
            className="mb-3 flex items-center gap-3 rounded-full bg-[#0a0d16]/95 border border-blue-500/35 px-4 py-1.5 text-[12px] shadow-[0_0_24px_rgba(59,130,246,0.2)]"
          >
            <span className="text-blue-300 font-medium whitespace-nowrap">
              Tour · {currentTourStop?.label} ({tourIndex + 1}/{GUIDED_TOUR_STOPS.length})
            </span>
            <button
              type="button"
              onClick={stepTour}
              className="text-white/80 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Next
            </button>
            <button
              type="button"
              onClick={stopTour}
              aria-label="Stop tour"
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-0.5 text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
              <span>Stop tour</span>
            </button>
          </div>
        )}

        {/* Idle Overview Prompt Heading + Show me around */}
        {!isFocused && (
          <div className="flex flex-col items-center mb-5 text-center">
            <h1
              className="text-[26px] sm:text-[34px] font-medium tracking-tight text-white leading-tight"
              style={{ textWrap: 'balance' }}
            >
              So tell me... how can I help?
            </h1>

            <button
              type="button"
              tabIndex={isInteractive ? 0 : -1}
              onClick={() => {
                audioEngine.playChime(523.25, 0.06);
                startTour();
              }}
              className="mt-4 px-5 py-2 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/15 hover:border-white/30 text-[13px] font-medium text-white/85 hover:text-white transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
            >
              Show me around
            </button>
          </div>
        )}

        {/* Translucent Dark Pill Input + Circular Mic Button */}
        <form
          onSubmit={handleSubmit}
          className={`w-full relative flex items-center rounded-full bg-[#0b0d14]/92 border pl-5 pr-2 py-1.5 transition-colors shadow-[0_12px_40px_rgba(0,0,0,0.75)] ${
            listening
              ? 'border-blue-400/75 shadow-[0_0_28px_rgba(59,130,246,0.28)]'
              : 'border-white/14 focus-within:border-blue-500/55'
          }`}
        >
          <label htmlFor="portfolio-command-input" className="sr-only">
            Ask about MLSecOps, agentic AI, RAG security, or projects
          </label>
          <input
            id="portfolio-command-input"
            ref={inputRef}
            type="text"
            tabIndex={isInteractive ? 0 : -1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about MLSecOps, agentic AI, RAG security, or projects..."
            className="w-full bg-transparent text-[14px] text-white placeholder:text-slate-500 focus:outline-none pr-3 py-2"
          />

          {inputValue.trim().length > 0 && !listening ? (
            <button
              type="submit"
              disabled={aiLoading}
              aria-label="Send question"
              className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <div className="relative shrink-0 flex items-center justify-center">
              {/* Pulsing electric-blue halo ring while listening or speaking */}
              <span
                aria-hidden="true"
                className={`absolute -inset-1.5 rounded-full border pointer-events-none transition-colors ${
                  listening
                    ? 'border-blue-400/80 animate-pulse shadow-[0_0_16px_rgba(59,130,246,0.65)]'
                    : aiSpeaking
                      ? 'border-blue-400/55 animate-pulse'
                      : 'border-white/10'
                }`}
              />
              <button
                type="button"
                tabIndex={isInteractive ? 0 : -1}
                onClick={handleMicToggle}
                title={
                  !sttSupported
                    ? 'Voice input requires Chrome/Edge — type your question instead'
                    : listening
                      ? 'Stop voice input'
                      : aiSpeaking
                        ? 'Interrupt AI voice'
                        : 'Tap mic to talk'
                }
                aria-label={
                  listening
                    ? 'Stop voice input'
                    : aiSpeaking
                      ? 'Interrupt AI voice'
                      : 'Tap mic to talk'
                }
                className={`relative w-10 h-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  listening
                    ? 'bg-blue-600/35 border-blue-400 text-blue-200'
                    : aiSpeaking
                      ? 'bg-blue-600/20 border-blue-400/70 text-blue-300'
                      : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/20 text-white/80 hover:text-white'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
          )}
        </form>

        {/* Helper caption below pill */}
        <p className="mt-2.5 text-[11px] text-slate-500 text-center min-h-[16px]">
          {voiceNote || (!isFocused ? 'Type, or tap the mic to talk' : '')}
        </p>
      </div>
    </div>
  );
}
