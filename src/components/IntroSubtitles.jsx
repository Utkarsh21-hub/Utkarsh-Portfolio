import React from 'react';
import { FastForward } from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';

export default function IntroSubtitles() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const activeSubtitleText = usePortfolioStore((s) => s.activeSubtitleText);
  const introHandoffActive = usePortfolioStore((s) => s.introHandoffActive);
  const skipIntro = usePortfolioStore((s) => s.skipIntro);

  // Unmount cleanly >= 500ms before interactive CommandBar fades in (zero overlap or stray containers)
  if (appPhase !== 'intro' || introHandoffActive) return null;

  return (
    <div
      data-testid="intro-subtitles"
      className="fixed inset-x-0 bottom-0 z-40 pointer-events-none px-6 pb-8 sm:pb-10"
    >
      {/* Centered minimal high-contrast subtitle — rendered only when text is active */}
      {activeSubtitleText ? (
        <div className="mx-auto max-w-2xl text-center">
          <p
            aria-live="polite"
            className="inline-block px-4 py-1.5 text-[15px] sm:text-[18px] font-medium tracking-tight text-white/95 leading-relaxed [text-shadow:0_2px_14px_rgba(0,0,0,0.95)]"
            style={{ textWrap: 'balance' }}
          >
            {activeSubtitleText}
          </p>
        </div>
      ) : null}

      {/* Subtle Skip intro pill in bottom-right corner */}
      <div className="fixed bottom-6 right-6 pointer-events-auto">
        <button
          type="button"
          onClick={skipIntro}
          className="inline-flex items-center gap-2 rounded-full bg-[#0b0e17]/85 hover:bg-[#141a2b]/95 border border-white/15 hover:border-white/35 px-4 py-2 text-[12px] font-medium text-slate-300 hover:text-white transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
        >
          <span>Skip intro</span>
          <FastForward className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
