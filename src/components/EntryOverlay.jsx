import React from 'react';
import { Volume2 } from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';

export default function EntryOverlay() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const startIntro = usePortfolioStore((s) => s.startIntro);
  const skipIntro = usePortfolioStore((s) => s.skipIntro);

  const isVisible = appPhase === 'entry';

  return (
    <section
      aria-label="Portfolio Entry"
      aria-hidden={!isVisible}
      data-testid="entry-overlay"
      className={`fixed inset-0 z-40 flex items-center justify-center px-6 transition-opacity duration-700 ease-out ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="relative flex flex-col items-center text-center max-w-xl">
        {/* Eyebrow matching reference hierarchy */}
        <p className="text-[12px] sm:text-[13px] font-medium tracking-wide text-slate-300/80">
          Utkarsh Srivastava, AI Security &amp; MLSecOps Builder
        </p>

        {/* Clean minimal headline */}
        <h1
          className="mt-3.5 text-[34px] sm:text-[52px] font-medium tracking-tight text-white leading-[1.08]"
          style={{ textWrap: 'balance' }}
        >
          Step inside my mind.
        </h1>

        {/* Concise subcopy */}
        <p
          className="mt-4 max-w-md text-[14px] sm:text-[15px] leading-relaxed text-slate-300/85"
          style={{ textWrap: 'balance' }}
        >
          A short story in my voice, just over a minute. Then ask my AI how I can help you.
        </p>

        {/* Primary glassmorphic pill CTA unlocking Web Audio & starting Phase 2 intro */}
        <button
          type="button"
          tabIndex={isVisible ? 0 : -1}
          onClick={startIntro}
          className="mt-8 group inline-flex items-center gap-3 rounded-full bg-[#0c1220]/85 hover:bg-[#131c33]/92 border border-white/20 hover:border-blue-400/55 px-7 py-3.5 text-[14px] sm:text-[15px] font-medium text-white transition-all duration-300 cursor-pointer shadow-[0_0_36px_rgba(59,130,246,0.18)] hover:shadow-[0_0_44px_rgba(59,130,246,0.32)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          <Volume2
            className="w-4 h-4 text-blue-400 group-hover:text-blue-300 transition-colors"
            aria-hidden="true"
          />
          <span>Step inside, sound on</span>
        </button>

        {/* Small privacy line below CTA */}
        <p className="mt-4 max-w-sm text-[11px] leading-relaxed text-slate-500">
          Your visit helps me learn, and it&apos;ll remember you on this device. Conversations are
          kept private.
        </p>

        {/* Subtle recruiter bypass link */}
        <button
          type="button"
          tabIndex={isVisible ? 0 : -1}
          onClick={skipIntro}
          className="mt-6 text-[12px] sm:text-[13px] font-medium text-slate-400 hover:text-white transition-colors duration-200 cursor-pointer py-1 px-2 rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
        >
          Enter without intro
        </button>
      </div>
    </section>
  );
}
