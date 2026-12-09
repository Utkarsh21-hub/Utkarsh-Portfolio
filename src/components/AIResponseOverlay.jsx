import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, VolumeX, X } from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { audioEngine } from '../utils/audioEngine';

/**
 * Minimal glassmorphic floating AI response panel positioned directly above the bottom CommandBar.
 * Displays pulsing electric-blue voice equalizer while speaking, smooth typed text reveal,
 * optional node-jump chip when a Gemini 3D tool fired, and stop-audio / close controls.
 */
export default function AIResponseOverlay() {
  const aiLoading = usePortfolioStore((s) => s.aiLoading);
  const aiSpeaking = usePortfolioStore((s) => s.aiSpeaking);
  const aiReply = usePortfolioStore((s) => s.aiReply);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const clearAiReply = usePortfolioStore((s) => s.clearAiReply);
  const stopAISpeech = usePortfolioStore((s) => s.stopAISpeech);

  const [revealedCount, setRevealedCount] = useState(0);
  const fullText = aiReply?.text || '';

  useEffect(() => {
    if (!fullText) {
      setRevealedCount(0);
      return undefined;
    }

    setRevealedCount(0);
    let index = 0;
    const step = Math.max(2, Math.ceil(fullText.length / 42));

    const timer = window.setInterval(() => {
      index += step;
      if (index >= fullText.length) {
        setRevealedCount(fullText.length);
        window.clearInterval(timer);
      } else {
        setRevealedCount(index);
      }
    }, 18);

    return () => window.clearInterval(timer);
  }, [fullText]);

  if (!aiLoading && !aiReply) return null;

  const displayedText = fullText.slice(0, revealedCount);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="ai-response-overlay"
      className="w-full mb-3 rounded-2xl bg-black/80 backdrop-blur-xl border border-white/10 px-4 py-3.5 text-left shadow-[0_16px_48px_rgba(0,0,0,0.85)] transition-all duration-300"
    >
      {/* Header row: status equalizer + stop audio / close */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {aiSpeaking ? (
            <span className="inline-flex items-center gap-0.5 h-3" aria-label="AI speaking">
              <span className="w-1 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="w-1 h-3 rounded-full bg-blue-500 animate-pulse [animation-delay:120ms]" />
              <span className="w-1 h-1.5 rounded-full bg-blue-300 animate-pulse [animation-delay:240ms]" />
            </span>
          ) : aiLoading ? (
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" aria-hidden="true" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" aria-hidden="true" />
          )}

          <span className="text-[11px] font-medium tracking-wide text-blue-300/95 truncate">
            {aiLoading
              ? "Utkarsh's AI is thinking..."
              : aiSpeaking
                ? "Utkarsh's AI · Speaking"
                : aiReply?.isError
                  ? "Utkarsh's AI · Notice"
                  : "Utkarsh's AI"}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {aiSpeaking && (
            <button
              type="button"
              onClick={stopAISpeech}
              aria-label="Stop AI voice"
              title="Stop voice"
              className="p-1 rounded-full text-blue-300/80 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={clearAiReply}
            aria-label="Close AI response"
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body text */}
      {aiLoading ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-[13px] text-slate-400">
          <span>Mapping constellation context</span>
          <span className="animate-pulse">...</span>
        </div>
      ) : (
        <p
          onClick={() => setRevealedCount(fullText.length)}
          className={`mt-2 text-[13px] sm:text-[14px] leading-relaxed ${
            aiReply?.isError ? 'text-slate-300' : 'text-slate-100'
          }`}
        >
          {displayedText}
        </p>
      )}

      {/* Optional clickable node-jump chip when Gemini fired a 3D tool */}
      {!aiLoading && aiReply?.jumpNodeId && aiReply?.jumpLabel && (
        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.playChime(740, 0.055);
              selectNode(aiReply.jumpNodeId, { clearAi: false });
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/35 px-3 py-1 text-[11px] font-medium text-blue-200 hover:text-white transition-colors cursor-pointer"
          >
            <span>Focused: {aiReply.jumpLabel}</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
