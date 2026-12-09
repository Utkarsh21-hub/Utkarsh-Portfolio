import { create } from 'zustand';
import {
  GALLERY_ITEMS,
  STORY_HUB_IDS,
  getNodeById,
  getParentHub,
} from '../data/portfolio';
import {
  GUIDED_TOUR_STOPS,
  buildContextualNodePrompt,
  queryPortfolioAI,
  type PortfolioToolCall,
} from '../services/portfolioAI';
import { FINALE_SPEECH_TEXT } from '../data/introScript';
import { audioEngine } from '../utils/audioEngine';
import { voiceEngine } from '../utils/voiceEngine';

export type AppPhase = 'entry' | 'intro' | 'interactive';

export interface TunerState {
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  cameraOffsetX: number;
  cameraDistance: number;
  starScale: number;
}

export interface AiReply {
  text: string;
  jumpNodeId: string | null;
  jumpLabel: string | null;
  toolCalls?: PortfolioToolCall[];
  rateLimited?: boolean;
  isError?: boolean;
}

export interface SelectNodeOptions {
  keepTour?: boolean;
  clearAi?: boolean;
}

export interface PortfolioState {
  appPhase: AppPhase;
  isMuted: boolean;
  introRunId: number;
  activeSubtitleId: string | null;
  activeSubtitleText: string;
  introHighlightId: string | null;
  introYouLabelVisible: boolean;
  introHandoffActive: boolean;

  activeNodeId: string | null;
  hoveredNodeId: string | null;
  visitedStories: string[];
  tourActive: boolean;
  tourIndex: number;
  exploreOpen: boolean;

  aiLoading: boolean;
  aiSpeaking: boolean;
  aiReply: AiReply | null;

  lightboxItemId: string | null;
  tuner: TunerState;

  startIntro: () => void;
  skipIntro: () => void;
  finishIntro: () => void;
  replayIntro: () => void;
  toggleMute: () => void;
  setIntroSubtitle: (id: string | null, text: string) => void;
  setIntroHighlightId: (hubId: string | null) => void;
  setIntroYouLabelVisible: (visible: boolean) => void;
  setIntroHandoffActive: (active: boolean) => void;

  selectNode: (nodeId: string, options?: SelectNodeOptions) => void;
  pullBack: () => void;
  setHoveredNode: (nodeId: string | null) => void;
  setExploreOpen: (open: boolean) => void;
  toggleExplore: () => void;

  startTour: () => void;
  stepTour: () => void;
  stopTour: () => void;

  askAI: (prompt: string) => Promise<void>;
  askAIAboutNode: (nodeId: string) => Promise<void>;
  setAiReply: (reply: AiReply | null) => void;
  setAiSpeaking: (speaking: boolean) => void;
  clearAiReply: () => void;
  stopAISpeech: () => void;

  openLightbox: (itemId: string) => void;
  closeLightbox: () => void;
  stepLightbox: (direction: number) => void;
  updateTuner: (patch: Partial<TunerState>) => void;
  resetTuner: () => void;
}

export const STORAGE_KEY = 'utkarsh_portfolio_visited_v2';

export const DEFAULT_TUNER: TunerState = {
  bloomIntensity: 1.15,
  bloomThreshold: 0.25,
  bloomRadius: 0.72,
  cameraOffsetX: 3.1,
  cameraDistance: 7.4,
  starScale: 1.0,
};

export function resolveInitialAppPhase(search?: string): AppPhase {
  const query =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!query) return 'entry';
  try {
    const params = new URLSearchParams(query);
    if (params.get('autostart') === '1') return 'interactive';
    if (params.get('phase') === 'intro') return 'intro';
  } catch {
    // Ignore malformed query strings
  }
  return 'entry';
}

export function loadVisitedStories(
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && STORY_HUB_IDS.includes(id));
  } catch {
    return [];
  }
}

export function persistVisitedStories(
  stories: string[],
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stories));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function resolveStoryIdForNode(nodeId: string): string | null {
  const node = getNodeById(nodeId);
  if (!node) return null;
  if (STORY_HUB_IDS.includes(node.id)) return node.id;
  const parent = getParentHub(node.id);
  if (parent && STORY_HUB_IDS.includes(parent.id)) return parent.id;
  return null;
}

let activeAiRequestId = 0;

export const usePortfolioStore = create<PortfolioState>((set, get) => {
  const speakStopHighlight = (stopIndex: number) => {
    const stop = GUIDED_TOUR_STOPS[stopIndex];
    if (!stop) return;
    if (!get().isMuted) {
      voiceEngine.speak(stop.narration, { rate: 0.96, pitch: 0.96, volume: 0.92 });
    }
  };

  return {
    appPhase: resolveInitialAppPhase(),
    isMuted: false,
    introRunId: 0,
    activeSubtitleId: null,
    activeSubtitleText: '',
    introHighlightId: null,
    introYouLabelVisible: false,
    introHandoffActive: false,

    activeNodeId: null,
    hoveredNodeId: null,
    visitedStories: loadVisitedStories(),
    tourActive: false,
    tourIndex: 0,
    exploreOpen: false,

    aiLoading: false,
    aiSpeaking: false,
    aiReply: null,

    lightboxItemId: null,
    tuner: { ...DEFAULT_TUNER },

    startIntro: () => {
      voiceEngine.stopListening();
      audioEngine.setMuted(false);
      audioEngine.startIntro();
      set((s) => ({
        appPhase: 'intro',
        isMuted: false,
        introRunId: s.introRunId + 1,
        activeSubtitleId: null,
        activeSubtitleText: '',
        introHighlightId: null,
        introYouLabelVisible: false,
        introHandoffActive: false,
        activeNodeId: null,
        hoveredNodeId: null,
        tourActive: false,
        tourIndex: 0,
        exploreOpen: false,
        aiLoading: false,
        aiReply: null,
        lightboxItemId: null,
      }));
    },

    skipIntro: () => {
      voiceEngine.stopListening();
      audioEngine.enterInteractive(false, false);
      set({
        appPhase: 'interactive',
        activeSubtitleId: null,
        activeSubtitleText: '',
        introHighlightId: null,
        introYouLabelVisible: false,
        introHandoffActive: false,
        activeNodeId: null,
        hoveredNodeId: null,
        tourActive: false,
        exploreOpen: false,
        aiLoading: false,
        aiReply: null,
        lightboxItemId: null,
      });
    },

    finishIntro: () => {
      // Preserve seamless speech and speak the closing interactive prompt as the single CommandBar heading fades in
      audioEngine.enterInteractive(false, true);
      audioEngine.speakFinaleLine(FINALE_SPEECH_TEXT);
      set({
        appPhase: 'interactive',
        activeSubtitleId: null,
        activeSubtitleText: '',
        introHighlightId: null,
        introYouLabelVisible: false,
        introHandoffActive: false,
      });
    },

    replayIntro: () => {
      const muted = get().isMuted;
      voiceEngine.stopListening();
      audioEngine.setMuted(muted);
      audioEngine.startIntro();
      set((s) => ({
        appPhase: 'intro',
        introRunId: s.introRunId + 1,
        activeSubtitleId: null,
        activeSubtitleText: '',
        introHighlightId: null,
        introYouLabelVisible: false,
        introHandoffActive: false,
        activeNodeId: null,
        hoveredNodeId: null,
        tourActive: false,
        tourIndex: 0,
        exploreOpen: false,
        aiLoading: false,
        aiReply: null,
        lightboxItemId: null,
      }));
    },

    toggleMute: () => {
      const nextMuted = !get().isMuted;
      audioEngine.setMuted(nextMuted);
      set({ isMuted: nextMuted });
    },

    setIntroSubtitle: (id, text) => {
      const state = get();
      if (state.activeSubtitleId === id && state.activeSubtitleText === text) return;
      set({ activeSubtitleId: id, activeSubtitleText: text });
    },

    setIntroHighlightId: (hubId) => {
      if (get().introHighlightId === hubId) return;
      set({ introHighlightId: hubId });
    },

    setIntroYouLabelVisible: (visible) => {
      if (get().introYouLabelVisible === visible) return;
      set({ introYouLabelVisible: visible });
    },

    setIntroHandoffActive: (active) => {
      if (get().introHandoffActive === active) return;
      set({ introHandoffActive: active });
    },

    selectNode: (nodeId, options = {}) => {
      const { keepTour = false, clearAi = true } = options;
      const node = getNodeById(nodeId);
      if (!node) return;

      // Only increment visitedStories when the user (or AI) explicitly opens a hub during interactive mode
      const isInteractive = get().appPhase === 'interactive';
      const storyId = isInteractive ? resolveStoryIdForNode(nodeId) : null;
      const currentVisited = get().visitedStories;
      let nextVisited = currentVisited;

      if (storyId && !currentVisited.includes(storyId)) {
        nextVisited = [...currentVisited, storyId];
        persistVisitedStories(nextVisited);
      }

      if (!keepTour && get().tourActive) {
        voiceEngine.cancelSpeech();
      }

      set({
        activeNodeId: node.id,
        visitedStories: nextVisited,
        exploreOpen: false,
        tourActive: keepTour ? get().tourActive : false,
        aiReply: clearAi ? null : get().aiReply,
      });
    },

    pullBack: () => {
      voiceEngine.cancelSpeech();
      set({
        activeNodeId: null,
        tourActive: false,
        exploreOpen: false,
        aiReply: null,
        lightboxItemId: null,
      });
    },

    setHoveredNode: (nodeId) => set({ hoveredNodeId: nodeId }),

    setExploreOpen: (open) => set({ exploreOpen: open }),
    toggleExplore: () => set((s) => ({ exploreOpen: !s.exploreOpen })),

    startTour: () => {
      const firstStop = GUIDED_TOUR_STOPS[0];
      if (!firstStop) return;
      voiceEngine.stopListening();
      voiceEngine.cancelSpeech();
      set({
        tourActive: true,
        tourIndex: 0,
        exploreOpen: false,
        lightboxItemId: null,
        aiReply: {
          text: firstStop.narration,
          jumpNodeId: firstStop.hubId,
          jumpLabel: firstStop.label,
        },
      });
      get().selectNode(firstStop.hubId, { keepTour: true, clearAi: false });
      speakStopHighlight(0);
    },

    stepTour: () => {
      const { tourActive, tourIndex } = get();
      if (!tourActive) return;
      const nextIndex = tourIndex + 1;
      if (nextIndex >= GUIDED_TOUR_STOPS.length) {
        voiceEngine.cancelSpeech();
        set({
          tourActive: false,
          tourIndex: 0,
          activeNodeId: null,
          aiReply: null,
        });
        return;
      }
      const nextStop = GUIDED_TOUR_STOPS[nextIndex];
      set({
        tourIndex: nextIndex,
        aiReply: {
          text: nextStop.narration,
          jumpNodeId: nextStop.hubId,
          jumpLabel: nextStop.label,
        },
      });
      get().selectNode(nextStop.hubId, { keepTour: true, clearAi: false });
      speakStopHighlight(nextIndex);
    },

    stopTour: () => {
      voiceEngine.cancelSpeech();
      set({ tourActive: false });
    },

    askAI: async (prompt: string) => {
      const trimmed = String(prompt || '').trim();
      if (!trimmed) return;

      const requestId = ++activeAiRequestId;
      voiceEngine.cancelSpeech();
      set({ aiLoading: true, tourActive: false });

      const result = await queryPortfolioAI(trimmed, {
        activeNodeId: get().activeNodeId,
        controller: {
          focusNode: (nodeId) => {
            get().selectNode(nodeId, { clearAi: false });
          },
          pullBack: () => {
            set({
              activeNodeId: null,
              tourActive: false,
              exploreOpen: false,
              lightboxItemId: null,
            });
          },
          openGalleryArtifact: (artifactId) => {
            get().selectNode('gallery', { clearAi: false });
            set({ lightboxItemId: artifactId });
          },
          startGuidedTour: () => {
            get().startTour();
          },
        },
      });

      if (requestId !== activeAiRequestId) return;

      if (result.error) {
        set({
          aiLoading: false,
          aiReply: {
            text: result.error,
            jumpNodeId: null,
            jumpLabel: null,
            isError: true,
          },
        });
        return;
      }

      // If start_guided_tour fired, startTour already set narration + speech
      const launchedTour = result.toolCalls.some((t) => t.name === 'start_guided_tour');
      if (launchedTour) {
        set({ aiLoading: false });
        return;
      }

      set({
        aiLoading: false,
        aiReply: {
          text: result.text,
          jumpNodeId: result.jumpNodeId,
          jumpLabel: result.jumpLabel,
          toolCalls: result.toolCalls,
          rateLimited: result.rateLimited,
        },
      });

      if (!get().isMuted && result.text) {
        voiceEngine.speak(result.text, { rate: 0.96, pitch: 0.96, volume: 0.92 });
      }
    },

    askAIAboutNode: async (nodeId: string) => {
      const prompt = buildContextualNodePrompt(nodeId);
      await get().askAI(prompt);
    },

    setAiReply: (reply) => set({ aiReply: reply }),
    setAiSpeaking: (speaking) => set({ aiSpeaking: speaking }),

    clearAiReply: () => {
      activeAiRequestId += 1;
      voiceEngine.cancelSpeech();
      set({ aiLoading: false, aiReply: null });
    },

    stopAISpeech: () => {
      voiceEngine.cancelSpeech();
    },

    openLightbox: (itemId) => set({ lightboxItemId: itemId }),
    closeLightbox: () => set({ lightboxItemId: null }),
    stepLightbox: (direction) => {
      const currentId = get().lightboxItemId;
      if (!currentId || GALLERY_ITEMS.length === 0) return;
      const idx = GALLERY_ITEMS.findIndex((item) => item.id === currentId);
      if (idx < 0) return;
      const nextIdx = (idx + direction + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
      set({ lightboxItemId: GALLERY_ITEMS[nextIdx].id });
    },

    updateTuner: (patch) =>
      set((s) => ({
        tuner: { ...s.tuner, ...patch },
      })),

    resetTuner: () => set({ tuner: { ...DEFAULT_TUNER } }),
  };
});

// Keep aiSpeaking synced with voiceEngine TTS callbacks after store creation
voiceEngine.subscribeSpeaking((speaking) => {
  if (usePortfolioStore.getState().aiSpeaking !== speaking) {
    usePortfolioStore.setState({ aiSpeaking: speaking });
  }
});
