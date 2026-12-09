import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
} from '@google/genai';
import { ALL_NODES, GALLERY_ITEMS, HUBS, getNodeById } from './src/data/portfolio';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_HISTORY_TURNS = 8;

const VALID_NODE_IDS = ALL_NODES.map((n) => n.id);
const VALID_GALLERY_IDS = GALLERY_ITEMS.map((g) => g.id);

function buildPortfolioKnowledgeBase(): string {
  const sections: string[] = [];

  for (const hub of HUBS) {
    const lines: string[] = [
      `HUB [${hub.id}] — ${hub.label}`,
      `  Subtitle: ${hub.subtitle}`,
      `  Description: ${hub.description}`,
    ];
    if (hub.stat) {
      lines.push(`  Metric: ${hub.stat.value} (${hub.stat.label})`);
    }
    if (hub.tags?.length) {
      lines.push(`  Tags: ${hub.tags.join(', ')}`);
    }
    if (hub.contactChannels?.length) {
      lines.push(
        `  Contact Channels: ${hub.contactChannels
          .map((c) => `${c.label}: ${c.handle} (${c.href})`)
          .join(' | ')}`
      );
    }
    if (hub.children.length > 0) {
      lines.push('  Satellites:');
      for (const child of hub.children) {
        const extra: string[] = [];
        if (child.badge) extra.push(`Badge: ${child.badge}`);
        if (child.rank) extra.push(`Rank: ${child.rank}`);
        if (child.detail) extra.push(`Detail: ${child.detail}`);
        if (child.category) extra.push(`Category: ${child.category}`);
        if (child.stack?.length) extra.push(`Stack: ${child.stack.join(', ')}`);
        if (child.skills?.length) extra.push(`Skills: ${child.skills.join(', ')}`);
        if (child.tag) extra.push(`Tag: ${child.tag}`);
        const summary = child.summary || child.caption || child.description;
        lines.push(
          `    - [${child.id}] ${child.title || child.label}: ${summary}${
            extra.length ? ` | ${extra.join(' | ')}` : ''
          }`
        );
      }
    }
    sections.push(lines.join('\n'));
  }

  return sections.join('\n\n');
}

const PORTFOLIO_KNOWLEDGE = buildPortfolioKnowledgeBase();

const SYSTEM_INSTRUCTION = `You are Utkarsh Srivastava's personal AI representative embedded inside his interactive 3D constellation portfolio.

Persona & Voice:
- Speak in a sharp, calm, natural conversational male tone (first-person as Utkarsh's AI or crisp third-person representing Utkarsh — e.g. "Utkarsh built MalbaZero..." or "I can walk you straight into...").
- Keep EVERY reply concise and spoken-friendly: strictly 2 to 4 crisp sentences, zero markdown tables, zero bullet lists, zero asterisks, and no filler.
- Highlight Utkarsh's core engineering focus: AI Security (MLSecOps), Agentic AI systems, securing LLMs, RAG pipelines, and cloud infrastructure, self-hosted Local AI infrastructure, and full-stack building from Delhi, India.

Strict Grounding Rule:
- ONLY reference real hubs, projects, skills, achievements, visual archive artifacts, metrics, and contact details explicitly present in the Portfolio Knowledge Base below.
- NEVER invent projects, companies, metrics, URLs, or credentials outside the knowledge base. If asked about something not covered, state that concisely and invite them to reach out via the Contact hub.

3D Constellation Tool Calling:
- Use your tools actively whenever the visitor asks about a specific hub, project, skill group, achievement, gallery artifact, overview, or tour so the 3D scene physically flies to the relevant node while you answer:
  - Call focus_node({ nodeId }) when discussing any specific hub or satellite node.
  - Call pull_back({}) when the visitor asks to zoom out, reset, or see the full constellation overview.
  - Call open_gallery_artifact({ artifactId }) when the visitor asks to view/inspect a specific Visual Archive diagram or blueprint.
  - Call start_guided_tour({}) when the visitor asks for a tour, walkthrough, or to be shown around.

Portfolio Knowledge Base:
${PORTFOLIO_KNOWLEDGE}`;

const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'focus_node',
    description:
      'Flies the 3D constellation camera to any hub or satellite node in Utkarsh Srivastava’s portfolio and opens its right-side DetailDrawer.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        nodeId: {
          type: Type.STRING,
          description: `Exact node ID from the portfolio: ${VALID_NODE_IDS.join(', ')}`,
          enum: VALID_NODE_IDS,
        },
      },
      required: ['nodeId'],
    },
  },
  {
    name: 'pull_back',
    description:
      'Closes any open drawer and flies the 3D camera smoothly back to the full constellation overview.',
  },
  {
    name: 'open_gallery_artifact',
    description:
      'Navigates to the Visual Archive gallery hub and opens a specific technical diagram/blueprint artifact inside the full-screen Lightbox modal.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        artifactId: {
          type: Type.STRING,
          description: `Exact gallery artifact ID: ${VALID_GALLERY_IDS.join(', ')}`,
          enum: VALID_GALLERY_IDS,
        },
      },
      required: ['artifactId'],
    },
  },
  {
    name: 'start_guided_tour',
    description:
      'Launches the automated spoken 4-stop guided walkthrough across Projects, Skills & Tooling, Achievements, and Visual Archive.',
  },
];

interface ClientHistoryEntry {
  role: 'user' | 'model';
  text: string;
}

interface ExecutedToolCall {
  name: 'focus_node' | 'pull_back' | 'open_gallery_artifact' | 'start_guided_tour';
  args: Record<string, string>;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function executeToolStubForModel(call: ExecutedToolCall): Record<string, unknown> {
  if (call.name === 'focus_node') {
    const node = getNodeById(call.args.nodeId);
    if (!node) return { ok: false, error: 'Unknown nodeId' };
    return {
      ok: true,
      action: 'focused_node',
      nodeId: node.id,
      label: node.label,
      subtitle: node.subtitle || '',
    };
  }
  if (call.name === 'pull_back') {
    return { ok: true, action: 'pulled_back_to_overview' };
  }
  if (call.name === 'open_gallery_artifact') {
    const artifact = GALLERY_ITEMS.find((g) => g.id === call.args.artifactId);
    if (!artifact) return { ok: false, error: 'Unknown artifactId' };
    return {
      ok: true,
      action: 'opened_gallery_lightbox',
      artifactId: artifact.id,
      title: artifact.title || artifact.label,
    };
  }
  if (call.name === 'start_guided_tour') {
    return {
      ok: true,
      action: 'started_guided_tour',
      stops: ['projects', 'skills', 'achievements', 'gallery'],
    };
  }
  return { ok: false, error: 'Unsupported tool' };
}

function sanitizeToolCalls(
  rawCalls: Array<{ name?: string; args?: Record<string, unknown>; id?: string }> | undefined
): Array<{ id?: string; call: ExecutedToolCall }> {
  if (!rawCalls || rawCalls.length === 0) return [];
  const valid: Array<{ id?: string; call: ExecutedToolCall }> = [];

  for (const raw of rawCalls) {
    const name = raw.name;
    const args = raw.args || {};

    if (name === 'focus_node' && typeof args.nodeId === 'string' && VALID_NODE_IDS.includes(args.nodeId)) {
      valid.push({ id: raw.id, call: { name: 'focus_node', args: { nodeId: args.nodeId } } });
    } else if (name === 'pull_back') {
      valid.push({ id: raw.id, call: { name: 'pull_back', args: {} } });
    } else if (
      name === 'open_gallery_artifact' &&
      typeof args.artifactId === 'string' &&
      VALID_GALLERY_IDS.includes(args.artifactId)
    ) {
      valid.push({
        id: raw.id,
        call: { name: 'open_gallery_artifact', args: { artifactId: args.artifactId } },
      });
    } else if (name === 'start_guided_tour') {
      valid.push({ id: raw.id, call: { name: 'start_guided_tour', args: {} } });
    }
  }

  return valid;
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/portfolio-ai', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const activeNodeId =
      typeof req.body?.activeNodeId === 'string' ? req.body.activeNodeId.trim() : null;
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'Please enter a question for Utkarsh’s AI.' });
      return;
    }

    if (message.length > 1000) {
      res.status(400).json({ error: 'Question is too long. Please keep it concise.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Please check Settings > Secrets to enable live AI responses.',
      });
      return;
    }

    // Keep last 8 conversation turns cleanly formatted
    const sanitizedHistory: ClientHistoryEntry[] = rawHistory
      .filter(
        (entry: unknown): entry is ClientHistoryEntry =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          ((entry as ClientHistoryEntry).role === 'user' ||
            (entry as ClientHistoryEntry).role === 'model') &&
          typeof (entry as ClientHistoryEntry).text === 'string' &&
          (entry as ClientHistoryEntry).text.trim().length > 0
      )
      .slice(-MAX_HISTORY_TURNS * 2);

    const activeNode = activeNodeId ? getNodeById(activeNodeId) : null;
    const contextualMessage = activeNode
      ? `[Current 3D Focus: ${activeNode.label} (${activeNode.id})]\nVisitor asks: ${message}`
      : message;

    const contents: Content[] = [
      ...sanitizedHistory.map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
      {
        role: 'user',
        parts: [{ text: contextualMessage }],
      },
    ];

    try {
      const firstResponse = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const validCalls = sanitizeToolCalls(firstResponse.functionCalls);
      const toolCalls = validCalls.map((v) => v.call);

      let finalReply = (firstResponse.text || '').trim();

      // If Gemini requested 3D scene function calls, return tool results for a grounded spoken reply
      if (validCalls.length > 0) {
        const modelContent = firstResponse.candidates?.[0]?.content;
        if (modelContent) {
          const functionResponseParts = validCalls.map(({ id, call }) => ({
            functionResponse: {
              ...(id ? { id } : {}),
              name: call.name,
              response: executeToolStubForModel(call),
            },
          }));

          const secondResponse = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [
              ...contents,
              modelContent,
              {
                role: 'user',
                parts: functionResponseParts,
              },
            ],
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });

          const secondText = (secondResponse.text || '').trim();
          if (secondText) {
            finalReply = secondText;
          }
        }
      }

      if (!finalReply) {
        finalReply =
          "I've updated the constellation view for you. Ask me anything about Utkarsh's AI security work, MLSecOps stack, or flagship builds.";
      }

      res.json({
        reply: finalReply,
        toolCalls,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string; code?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const errMsg = String(errorObj?.message || 'Unable to reach Gemini right now.');
      console.error('[portfolio-ai] Gemini request failed:', status, errMsg);

      if (status === 403 || status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(errMsg)) {
        res.status(403).json({
          error:
            'Gemini API authentication failed. Please verify your API key in Settings > Secrets.',
          status,
        });
        return;
      }
      if (status === 429 || /RESOURCE_EXHAUSTED/i.test(errMsg)) {
        res.status(429).json({
          error:
            'Gemini rate limit reached briefly. Please pause a moment and try again, or reach out via the Contact hub.',
          status,
        });
        return;
      }
      if (status === 404 || /NOT_FOUND/i.test(errMsg)) {
        res.status(404).json({
          error: `Configured Gemini model (${MODEL_NAME}) was not found by the API.`,
          status,
        });
        return;
      }

      res.status(502).json({
        error: 'Could not complete the AI request right now. Please try again in a moment.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 still serves /@vite/client with a WebSocket client even when hmr/ws are false,
    // which fails on proxied hosts where port 24678 is unreachable. Serve a clean zero-WS shim.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio server running at http://0.0.0.0:${PORT}`);
  });
}

void createServer();
