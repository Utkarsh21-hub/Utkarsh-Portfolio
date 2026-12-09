import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import ConstellationScene from './components/ConstellationScene';
import EntryOverlay from './components/EntryOverlay';
import IntroSubtitles from './components/IntroSubtitles';
import TopHUD from './components/TopHUD';
import DetailDrawer from './components/DetailDrawer';
import CommandBar from './components/CommandBar';
import DevTuner from './components/DevTuner';
import ArchivePreview from './components/ArchivePreview';
import { GALLERY_ITEMS, PORTFOLIO_COPYRIGHT } from './data/portfolio';
import { usePortfolioStore } from './store/usePortfolioStore';

export default function App() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const visitedStories = usePortfolioStore((s) => s.visitedStories);
  const tourActive = usePortfolioStore((s) => s.tourActive);
  const lightboxItemId = usePortfolioStore((s) => s.lightboxItemId);
  const skipIntro = usePortfolioStore((s) => s.skipIntro);
  const setExploreOpen = usePortfolioStore((s) => s.setExploreOpen);
  const pullBack = usePortfolioStore((s) => s.pullBack);
  const stepTour = usePortfolioStore((s) => s.stepTour);
  const closeLightbox = usePortfolioStore((s) => s.closeLightbox);
  const stepLightbox = usePortfolioStore((s) => s.stepLightbox);

  const lightboxIndex = lightboxItemId
    ? GALLERY_ITEMS.findIndex((item) => item.id === lightboxItemId)
    : -1;
  const lightboxItem = lightboxIndex >= 0 ? GALLERY_ITEMS[lightboxIndex] : null;
  const isInteractive = appPhase === 'interactive';

  // Automated camera tour stepping (~5s per stop across the 4 primary story hubs)
  useEffect(() => {
    if (!tourActive || !isInteractive) return undefined;
    const timer = window.setInterval(() => {
      stepTour();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [tourActive, isInteractive, stepTour]);

  // Keyboard shortcuts: Escape skips Intro -> closes Lightbox -> Pulls back Drawer -> closes Explore
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (appPhase === 'intro') {
        if (event.key === 'Escape') {
          skipIntro();
        }
        return;
      }

      if (lightboxItemId) {
        if (event.key === 'Escape') {
          closeLightbox();
          return;
        }
        if (event.key === 'ArrowRight') {
          stepLightbox(1);
          return;
        }
        if (event.key === 'ArrowLeft') {
          stepLightbox(-1);
          return;
        }
      }

      if (event.key !== 'Escape') return;
      if (activeNodeId) {
        pullBack();
      } else {
        setExploreOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    appPhase,
    skipIntro,
    lightboxItemId,
    closeLightbox,
    stepLightbox,
    activeNodeId,
    pullBack,
    setExploreOpen,
  ]);

  return (
    <main
      className="relative w-screen h-screen overflow-hidden bg-black text-white select-none"
      data-app-phase={appPhase}
      data-active-node={activeNodeId || 'overview'}
      data-visited-stories={visitedStories.length}
    >
      {/* Full-screen 3D Obsidian Constellation & Particle Morphing Canvas */}
      <ConstellationScene />

      {/* Phase 2 Audio-Gated Entry Screen */}
      <EntryOverlay />

      {/* Phase 2 Minimal Bottom Subtitles & Skip Intro Control */}
      <IntroSubtitles />

      {/* Top HUD Overlay (fades in smoothly over 800ms in interactive mode) */}
      <TopHUD />

      {/* Seamless Right-Side Split View Drawer */}
      <DetailDrawer />

      {/* Bottom Command Bar & Prompt (fades in smoothly over 800ms in interactive mode) */}
      <CommandBar />

      {/* Subtle Bottom-Left Copyright Margin */}
      <footer
        className={`fixed bottom-4 left-6 z-20 hidden xl:block text-[11px] text-slate-600 pointer-events-none transition-opacity duration-[800ms] ${
          isInteractive && !activeNodeId ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {PORTFOLIO_COPYRIGHT}
      </footer>

      {/* Collapsible Corner Dev Tuner */}
      <DevTuner />

      {/* Visual Archive Full-Screen Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visual Archive: ${lightboxItem.title || lightboxItem.label}`}
          data-testid="archive-lightbox"
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 px-4 sm:px-8 py-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl rounded-2xl bg-[#070a12] border border-white/14 overflow-hidden shadow-2xl"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10">
              <div className="min-w-0">
                <div className="text-[11px] font-mono-data text-blue-400">
                  {lightboxItem.category} · {lightboxIndex + 1} / {GALLERY_ITEMS.length}
                </div>
                <h2 className="text-[15px] sm:text-[17px] font-semibold text-white truncate">
                  {lightboxItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close lightbox"
                className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Artifact Blueprint / Screenshot Stage */}
            <ArchivePreview item={lightboxItem} expanded />

            {/* Caption & Next/Prev Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 border-t border-white/10">
              <p className="text-[13px] leading-relaxed text-slate-300 max-w-2xl">
                {lightboxItem.caption}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous archive artifact"
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next archive artifact"
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
