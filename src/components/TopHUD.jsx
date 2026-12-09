import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Lock, Unlock, Volume2, VolumeX } from 'lucide-react';
import { HUBS, STORY_HUB_IDS, getNodeById } from '../data/portfolio';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { audioEngine } from '../utils/audioEngine';

export default function TopHUD() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const visitedStories = usePortfolioStore((s) => s.visitedStories);
  const exploreOpen = usePortfolioStore((s) => s.exploreOpen);
  const isMuted = usePortfolioStore((s) => s.isMuted);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const pullBack = usePortfolioStore((s) => s.pullBack);
  const toggleExplore = usePortfolioStore((s) => s.toggleExplore);
  const setExploreOpen = usePortfolioStore((s) => s.setExploreOpen);
  const replayIntro = usePortfolioStore((s) => s.replayIntro);
  const toggleMute = usePortfolioStore((s) => s.toggleMute);

  const isInteractive = appPhase === 'interactive';
  const [entered, setEntered] = useState(isInteractive);

  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isInteractive) {
      setEntered(false);
      return undefined;
    }
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, [isInteractive]);

  useEffect(() => {
    if (!exploreOpen) return undefined;
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setExploreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [exploreOpen, setExploreOpen]);

  if (!isInteractive) return null;

  const handleAudioToggle = () => {
    toggleMute();
  };

  const handleJump = (id) => {
    audioEngine.playChime(659.25, 0.055);
    selectNode(id);
  };

  const storiesComplete = visitedStories.length >= STORY_HUB_IDS.length;
  const interactivePointer = 'pointer-events-auto';

  return (
    <header
      data-testid="top-hud"
      className={`fixed top-0 inset-x-0 z-30 pointer-events-none px-5 sm:px-8 pt-5 sm:pt-6 transition-opacity duration-[800ms] ease-out ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Wordmark + Explore + Pull back */}
        <div className={`${interactivePointer} relative`} ref={dropdownRef}>
          <div className="flex items-center gap-6">
            <button
              type="button"
              tabIndex={isInteractive ? 0 : -1}
              onClick={() => {
                audioEngine.playChime(440, 0.05);
                pullBack();
              }}
              className="text-[22px] font-bold italic tracking-tight text-white hover:text-blue-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded"
              aria-label="utkarsh — return to overview"
            >
              utkarsh
            </button>

            <button
              type="button"
              tabIndex={isInteractive ? 0 : -1}
              onClick={toggleExplore}
              aria-expanded={exploreOpen}
              aria-controls="constellation-explore-menu"
              className="flex items-center gap-1.5 text-[13px] font-medium text-white/65 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded"
            >
              <span>Explore</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  exploreOpen ? 'rotate-180 text-blue-400' : ''
                }`}
              />
            </button>
          </div>

          {/* Pull back button revealed directly beneath wordmark when inspecting any node */}
          <div
            className={`mt-2.5 transition-all duration-300 ${
              activeNodeId && isInteractive
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 -translate-y-1 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                audioEngine.playChime(440, 0.05);
                pullBack();
              }}
              tabIndex={activeNodeId && isInteractive ? 0 : -1}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Pull back</span>
            </button>
          </div>

          {/* Explore Node Index Dropdown */}
          {exploreOpen && (
            <nav
              id="constellation-explore-menu"
              aria-label="Explore constellation nodes"
              className="mt-2 w-72 sm:w-80 max-h-[70vh] overflow-y-auto constellation-scroll rounded-2xl bg-[#090b10]/95 border border-white/10 p-2 shadow-2xl"
            >
              <div className="px-3 py-2 flex items-center justify-between border-b border-white/8 mb-1">
                <span className="text-[12px] font-medium text-slate-400">Constellation Index</span>
                <span className="text-[11px] font-mono-data text-slate-500">
                  {HUBS.length} hubs
                </span>
              </div>

              <ul className="space-y-0.5">
                {HUBS.map((hub) => {
                  const isActive = activeNodeId === hub.id;
                  const isStoryVisited = visitedStories.includes(hub.id);
                  return (
                    <li key={hub.id}>
                      <button
                        type="button"
                        onClick={() => handleJump(hub.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-[13px] transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-blue-500/15 text-blue-300 font-medium'
                            : 'text-slate-200 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span className="truncate">{hub.label}</span>
                        {hub.story && (
                          <span
                            className={`text-[11px] shrink-0 ${
                              isStoryVisited ? 'text-blue-400' : 'text-slate-500'
                            }`}
                          >
                            {isStoryVisited ? 'Visited' : 'Story'}
                          </span>
                        )}
                      </button>

                      {hub.children?.length > 0 && (
                        <ul className="pl-4 mt-0.5 mb-1.5 space-y-0.5 border-l border-white/10 ml-3">
                          {hub.children.map((child) => {
                            const childActive = activeNodeId === child.id;
                            return (
                              <li key={child.id}>
                                <button
                                  type="button"
                                  onClick={() => handleJump(child.id)}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-[12px] transition-colors cursor-pointer truncate ${
                                    childActive
                                      ? 'text-blue-300 bg-blue-500/10 font-medium'
                                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                                  }`}
                                >
                                  {child.label}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>

        {/* Top-Center: 4 Story Progress Dots + Lock + Counter */}
        <div
          className={`${interactivePointer} hidden sm:flex items-center gap-3 pt-1`}
          data-testid="story-progress-tracker"
        >
          <div className="flex items-center gap-2" role="group" aria-label="Primary portfolio stories">
            {STORY_HUB_IDS.map((storyId) => {
              const visited = visitedStories.includes(storyId);
              const storyNode = getNodeById(storyId);
              const isCurrent = activeNodeId === storyId;
              return (
                <button
                  key={storyId}
                  type="button"
                  tabIndex={isInteractive ? 0 : -1}
                  onClick={() => handleJump(storyId)}
                  title={storyNode?.label || storyId}
                  aria-label={`Jump to story: ${storyNode?.label || storyId}${visited ? ' (visited)' : ''}`}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    visited
                      ? 'bg-blue-500 border border-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.85)]'
                      : isCurrent
                        ? 'bg-white border border-white'
                        : 'bg-transparent border border-white/40 hover:border-white/80'
                  }`}
                />
              );
            })}
          </div>

          {storiesComplete ? (
            <Unlock className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-white/45" aria-hidden="true" />
          )}

          <span className="text-[12px] font-medium text-white/60 font-mono-data whitespace-nowrap">
            {visitedStories.length} of {STORY_HUB_IDS.length} stories
          </span>
        </div>

        {/* Top-Right: Intro replay trigger + Audio mute/unmute */}
        <div className={`${interactivePointer} flex items-center gap-5 pt-0.5`}>
          <button
            type="button"
            tabIndex={isInteractive ? 0 : -1}
            onClick={() => {
              audioEngine.playChime(523.25, 0.05);
              replayIntro();
            }}
            className="text-[13px] font-medium text-white/65 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded"
          >
            Intro
          </button>

          <button
            type="button"
            tabIndex={isInteractive ? 0 : -1}
            onClick={handleAudioToggle}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={!isMuted}
            className={`p-1.5 rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 ${
              !isMuted
                ? 'text-blue-400 hover:text-blue-300'
                : 'text-white/55 hover:text-white'
            }`}
          >
            {!isMuted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact mobile story progress readout */}
      <div className={`sm:hidden mt-2 flex items-center gap-2 ${interactivePointer}`}>
        <div className="flex items-center gap-1.5">
          {STORY_HUB_IDS.map((storyId) => {
            const visited = visitedStories.includes(storyId);
            return (
              <span
                key={storyId}
                className={`w-2 h-2 rounded-full ${
                  visited ? 'bg-blue-500' : 'border border-white/40'
                }`}
              />
            );
          })}
        </div>
        <span className="text-[11px] text-white/55 font-mono-data">
          {visitedStories.length} of {STORY_HUB_IDS.length} stories
        </span>
      </div>
    </header>
  );
}
