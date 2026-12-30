import { ALL_NODES, HUBS, getNodeById } from '../data/portfolio';

/**
 * Deterministic, zero-latency portfolio knowledge navigator for Utkarsh's AI command bar.
 * Scores all nodes against natural-language questions and returns a grounded answer + best target node.
 */
export function answerPortfolioQuery(rawQuery, activeNodeId = null) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    return null;
  }

  const normalized = query.toLowerCase();
  const tokens = normalized
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);

  const keywordBoosts = {
    utkarsh: ['who', 'utkarsh', 'about', 'bio', 'delhi', 'podium', 'summary', 'yourself', 'forensics'],
    projects: ['project', 'projects', 'work', 'built', 'portfolio', 'builds', 'apps'],
    malbazero: ['malbazero', 'malba', 'waste', 'epr', 'construction', 'demolition', 'govtech', 'sustainability'],
    'local-ai-os': ['local', 'ai-os', 'ollama', 'qwen', 'docker', 'n8n', 'obsidian', 'zero-api', 'self-hosted'],
    verifymetro: ['verifymetro', 'metrology', 'sih', '26036', 'postgresql', 'inspection'],
    'digital-sahayak': ['sahayak', 'citizen', 'vedathon', 'government', 'portal', 'privacy'],
    'cyberguard-soc': ['cyberguard', 'soc', 'figma', 'triage', 'telemetry', 'alert'],
    'green-wall-ai': ['green', 'wall', 'visualizer', 'sam', 'diffusion', 'inpainting', 'ip-adapter', 'vision'],
    skills: ['skill', 'skills', 'tooling', 'stack', 'tech', 'tools', 'languages'],
    'skills-core': ['python', 'java', 'sql', 'javascript', 'languages'],
    'skills-web': ['html', 'css', 'bootstrap', 'xml', 'supabase', 'google', 'cloud', 'firebase', 'vercel', 'figma'],
    'skills-ai-security': ['mlsecops', 'security', 'pytorch', 'langchain', 'git', 'github', 'ollama', 'docker', 'n8n', 'obsidian', 'wazuh', 'artex', 'decepticon'],
    'skills-ai-stack': ['antigravitycli', 'antigravity', 'claude', 'comfyui', 'notebooklm', 'flow', 'studio'],
    achievements: ['achievement', 'achievements', 'award', 'awards', 'win', 'won', 'hackathon', 'prize', 'podium'],
    'ach-bplan': ['b-plan', 'bplan', 'business plan'],
    'ach-glitch': ['glitch', 'paytm', '6000', '6,000', 'builders', 'finalist'],
    'ach-tekqbe': ['tekqbe', 'pattern', 'coding'],
    'ach-pitchignite': ['ignite', 'pitch'],
    'ach-sih': ['internal', 'sih'],
    'ach-sgfi': ['sgfi', 'cricket', 'cricketer', 'athlete', 'u-19'],
    'ach-research': ['research', 'paper', 'conference'],
    gallery: ['gallery', 'visual', 'archive', 'screenshots', 'blueprints', 'diagrams', 'autocad'],
    'gal-cyberguard': ['telemetry', 'dark telemetry'],
    'gal-malbazero': ['compliance architecture'],
    'gal-local-ai': ['automation graph'],
    'gal-autocad': ['autocad', 'cad', 'landscape', 'drafting', 'architectural'],
    'gal-greenwall': ['inpainting pipeline'],
    'gal-mlsecops': ['lab notes', 'tryhackme'],
    contact: ['contact', 'connect', 'email', 'github', 'linkedin', 'resume', 'hire', 'internship', 'reach'],
  };

  let bestNode = null;
  let bestScore = -1;
  const scored = [];

  for (const node of ALL_NODES) {
    let score = 0;
    const haystack = [
      node.label,
      node.subtitle || '',
      node.description || '',
      'badge' in node && node.badge ? node.badge : '',
      'summary' in node && node.summary ? node.summary : '',
      'tag' in node && node.tag ? node.tag : '',
      'rank' in node && node.rank ? node.rank : '',
      'detail' in node && node.detail ? node.detail : '',
      'title' in node && node.title ? node.title : '',
      'category' in node && node.category ? node.category : '',
      'caption' in node && node.caption ? node.caption : '',
      ...('skills' in node && node.skills ? node.skills : []),
      ...('stack' in node && node.stack ? node.stack : []),
      ...(node.tags || []),
    ]
      .join(' ')
      .toLowerCase();

    if (normalized.includes(node.label.toLowerCase())) {
      score += 18;
    }

    const boosts = keywordBoosts[node.id] || [];
    for (const kw of boosts) {
      if (normalized.includes(kw)) {
        score += kw.length >= 6 ? 7 : 5;
      }
    }

    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += 2.5;
      }
    }

    if (
      activeNodeId === node.id &&
      /\b(this|it|more|details|explain|here)\b/.test(normalized)
    ) {
      score += 10;
    }

    scored.push({ node, score });
    if (score > bestScore) {
      bestScore = score;
      bestNode = node;
    }
  }

  const matchedNode = bestScore > 2 ? bestNode : getNodeById(activeNodeId) || HUBS[0];

  const relatedNodes = scored
    .filter((entry) => entry.node.id !== matchedNode.id && entry.score > 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => ({ id: entry.node.id, label: entry.node.label }));

  if (relatedNodes.length === 0 && 'children' in matchedNode && matchedNode.children?.length) {
    for (const child of matchedNode.children.slice(0, 3)) {
      relatedNodes.push({ id: child.id, label: child.label });
    }
  }

  const statSnippet = matchedNode.stat
    ? ` Key highlight: ${matchedNode.stat.value} — ${matchedNode.stat.label}.`
    : '';

  const skillsSnippet =
    'skills' in matchedNode && matchedNode.skills?.length
      ? ` Stack: ${matchedNode.skills.join(', ')}.`
      : '';

  const answer = `${matchedNode.description}${skillsSnippet}${statSnippet}`.trim();

  return {
    query,
    matchedNodeId: matchedNode.id,
    matchedLabel: matchedNode.label,
    answer,
    relatedNodes,
  };
}
