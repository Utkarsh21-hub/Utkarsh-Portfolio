import React, { useState } from 'react';
import { Check, Copy, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { serializeTunerConfig } from '../utils/constellationMath';

export default function DevTuner() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const tuner = usePortfolioStore((s) => s.tuner);
  const updateTuner = usePortfolioStore((s) => s.updateTuner);
  const resetTuner = usePortfolioStore((s) => s.resetTuner);

  const isInteractive = appPhase === 'interactive';
  if (!isInteractive) return null;

  const handleCopyJson = async () => {
    const json = serializeTunerConfig(tuner);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 transition-opacity duration-[800ms] ease-out opacity-100 pointer-events-auto">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open visual tuner"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0b0d14]/90 border border-white/12 hover:border-white/25 text-[11px] font-medium text-slate-400 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tune</span>
        </button>
      ) : (
        <section
          aria-label="Constellation Dev Tuner"
          data-testid="dev-tuner-panel"
          className="w-72 rounded-2xl bg-[#090b10]/96 border border-white/14 p-4 shadow-2xl text-white"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-[12px] font-semibold tracking-tight text-white">Scene Tuner</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetTuner}
                aria-label="Reset scene tuner"
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer rounded"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close scene tuner"
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 space-y-3.5 text-[12px]">
            <label className="block">
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Bloom Intensity</span>
                <span className="font-mono-data text-slate-200">{tuner.bloomIntensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="2.5"
                step="0.05"
                value={tuner.bloomIntensity}
                onChange={(e) => updateTuner({ bloomIntensity: parseFloat(e.target.value) })}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Bloom Threshold</span>
                <span className="font-mono-data text-slate-200">{tuner.bloomThreshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={tuner.bloomThreshold}
                onChange={(e) => updateTuner({ bloomThreshold: parseFloat(e.target.value) })}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Camera Offset X</span>
                <span className="font-mono-data text-slate-200">{tuner.cameraOffsetX.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="1.5"
                max="5.0"
                step="0.1"
                value={tuner.cameraOffsetX}
                onChange={(e) => updateTuner({ cameraOffsetX: parseFloat(e.target.value) })}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Camera Distance</span>
                <span className="font-mono-data text-slate-200">{tuner.cameraDistance.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="4.5"
                max="11.5"
                step="0.1"
                value={tuner.cameraDistance}
                onChange={(e) => updateTuner({ cameraDistance: parseFloat(e.target.value) })}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Star Scale</span>
                <span className="font-mono-data text-slate-200">{tuner.starScale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.8"
                step="0.05"
                value={tuner.starScale}
                onChange={(e) => updateTuner({ starScale: parseFloat(e.target.value) })}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleCopyJson}
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 py-2 text-[12px] font-medium text-white transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-blue-400" />
                <span>Copied JSON</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
        </section>
      )}
    </div>
  );
}
