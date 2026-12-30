/**
 * Client-side Portfolio AI orchestration service backed by `/api/portfolio-ai` (Gemini 2.5 Flash + Function Calling).
 * Manages session conversation history (last 8 turns), client-side rate limiting (15 queries/session),
 * and executes returned 3D scene tools directly on the constellation store.
 */
import { GALLERY_ITEMS, getNodeById } from '../data/portfolio';

export interface ConversationTurn {
  role: 'user' | 'model';
  text: string;
}

export interface PortfolioToolCall {
  name: 'focus_node' | 'pull_back' | 'open_gallery_artifact' | 'start_guided_tour';
  args: Record<string, string>;
}

export interface PortfolioAIResult {
  text: string;
  toolCalls: PortfolioToolCall[];
  jumpNodeId: string | null;
  jumpLabel: string | null;
  rateLimited?: boolean;
  error?: string;
}

export interface GuidedTourStop {
  hubId: string;
  label: string;
  narration: string;
}

export interface PortfolioSceneController {
  focusNode: (nodeId: string) => void;
  pullBack: () => void;
  openGalleryArtifact: (artifactId: string) => void;
  startGuidedTour: () => void;
}

export const SESSION_QUERY_LIMIT = 15;
export const MAX_CONVERSATION_TURNS = 8;

/** 4-stop spoken guided tour across the primary story hubs ("Show me around") */
export const GUIDED_TOUR_STOPS: readonly GuidedTourStop[] = [
  {
    hubId: 'projects',
    label: 'Projects',
    narration:
      'First up, Projects — six shipped builds spanning MalbaZero GovTech compliance, a self-hosted Local AI-OS, computer vision pipelines, and SOC security interfaces.',
  },
  {
    hubId: 'skills',
    label: 'Skills & Tooling',
    narration:
      'Next is Skills and Tooling — covering core languages, modern web interfaces, MLSecOps with Wazuh and RAG security, and agentic AI workflows.',
  },
  {
    hubId: 'achievements',
    label: 'Achievements',
    narration:
      'Here are Utkarsh’s Achievements — five national and college podium finishes, a Top 30 spot out of six thousand at Corporate Glitch, and national-level SGFI cricket.',
  },
  {
    hubId: 'gallery',
    label: 'Visual Archive',
    narration:
      'Finally, the Visual Archive — dark-mode engineering blueprints, SOC telemetry studies, automation graphs, and CAD drafting ready to inspect in full screen.',
  },
];

export function trimConversationHistory(
  history: ConversationTurn[],
  maxTurns = MAX_CONVERSATION_TURNS
): ConversationTurn[] {
  const maxEntries = Math.max(2, maxTurns * 2);
  if (history.length <= maxEntries) return history.slice();
  return history.slice(history.length - maxEntries);
}

export function createSessionRateLimiter(maxQueries = SESSION_QUERY_LIMIT) {
  let count = 0;
  return {
    consume(): boolean {
      if (count >= maxQueries) return false;
      count += 1;
      return true;
    },
    getRemaining(): number {
      return Math.max(0, maxQueries - count);
    },
    getCount(): number {
      return count;
    },
    reset(): void {
      count = 0;
    },
  };
}

export function buildContextualNodePrompt(nodeId: string): string {
  const node = getNodeById(nodeId);
  if (!node) return "Give me an overview of Utkarsh Srivastava's work.";
  if (node.id === 'utkarsh') {
    return "Tell me about Utkarsh Srivastava — his focus in AI security, MLSecOps, local AI infrastructure, and what he's built.";
  }
  return (
    node.aiPrompt ||
    `Explain ${node.label} in depth — what Utkarsh built, the engineering choices behind it, and why it matters.`
  );
}

export function resolveJumpTargetFromToolCalls(toolCalls: PortfolioToolCall[]): {
  jumpNodeId: string | null;
  jumpLabel: string | null;
} {
  for (let i = toolCalls.length - 1; i >= 0; i--) {
    const call = toolCalls[i];
    if (call.name === 'focus_node' && call.args?.nodeId) {
      const node = getNodeById(call.args.nodeId);
      if (node) return { jumpNodeId: node.id, jumpLabel: node.label };
    }
    if (call.name === 'open_gallery_artifact' && call.args?.artifactId) {
      const art = GALLERY_ITEMS.find((g) => g.id === call.args.artifactId);
      if (art) return { jumpNodeId: art.id, jumpLabel: art.title || art.label };
    }
    if (call.name === 'start_guided_tour') {
      return { jumpNodeId: 'projects', jumpLabel: 'Projects' };
    }
  }
  return { jumpNodeId: null, jumpLabel: null };
}

export function executeToolCallsOnScene(
  toolCalls: PortfolioToolCall[],
  controller: PortfolioSceneController
): void {
  for (const call of toolCalls) {
    if (call.name === 'focus_node' && call.args?.nodeId) {
      controller.focusNode(call.args.nodeId);
    } else if (call.name === 'pull_back') {
      controller.pullBack();
    } else if (call.name === 'open_gallery_artifact' && call.args?.artifactId) {
      controller.openGalleryArtifact(call.args.artifactId);
    } else if (call.name === 'start_guided_tour') {
      controller.startGuidedTour();
    }
  }
}

const sessionRateLimiter = createSessionRateLimiter(SESSION_QUERY_LIMIT);
let sessionHistory: ConversationTurn[] = [];

export function resetAISession(): void {
  sessionHistory = [];
  sessionRateLimiter.reset();
}

export function getRemainingSessionQueries(): number {
  return sessionRateLimiter.getRemaining();
}

export async function queryPortfolioAI(
  prompt: string,
  options: {
    activeNodeId?: string | null;
    controller?: PortfolioSceneController;
    fetchImpl?: typeof fetch;
  } = {}
): Promise<PortfolioAIResult> {
  const cleaned = String(prompt || '').trim();
  if (!cleaned) {
    return {
      text: '',
      toolCalls: [],
      jumpNodeId: null,
      jumpLabel: null,
    };
  }

  if (!sessionRateLimiter.consume()) {
    const limitMessage =
      "We've hit the 15-question session limit for Utkarsh's live AI. Jump straight to the Contact hub to email Utkarsh directly or explore his GitHub and LinkedIn.";
    options.controller?.focusNode('contact');
    return {
      text: limitMessage,
      toolCalls: [{ name: 'focus_node', args: { nodeId: 'contact' } }],
      jumpNodeId: 'contact',
      jumpLabel: 'Contact',
      rateLimited: true,
    };
  }

  const doFetch = options.fetchImpl || fetch;

  try {
    const response = await doFetch('/api/portfolio-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: cleaned,
        history: trimConversationHistory(sessionHistory),
        activeNodeId: options.activeNodeId || null,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      reply?: string;
      toolCalls?: PortfolioToolCall[];
      error?: string;
    };

    if (!response.ok) {
      return {
        text: '',
        toolCalls: [],
        jumpNodeId: null,
        jumpLabel: null,
        error:
          payload.error ||
          'Could not reach Utkarsh’s AI right now. Please try again in a moment.',
      };
    }

    const replyText = String(payload.reply || '').trim();
    const toolCalls = Array.isArray(payload.toolCalls) ? payload.toolCalls : [];

    sessionHistory = trimConversationHistory([
      ...sessionHistory,
      { role: 'user', text: cleaned },
      { role: 'model', text: replyText },
    ]);

    if (options.controller && toolCalls.length > 0) {
      executeToolCallsOnScene(toolCalls, options.controller);
    }

    const { jumpNodeId, jumpLabel } = resolveJumpTargetFromToolCalls(toolCalls);

    return {
      text: replyText,
      toolCalls,
      jumpNodeId,
      jumpLabel,
    };
  } catch {
    return {
      text: '',
      toolCalls: [],
      jumpNodeId: null,
      jumpLabel: null,
      error: 'Network connection interrupted while reaching Utkarsh’s AI. Please try again.',
    };
  }
}
