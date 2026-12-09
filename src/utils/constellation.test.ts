import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_NODES,
  GALLERY_ITEMS,
  HUBS,
  PORTFOLIO_COPYRIGHT,
  STORY_HUB_IDS,
  VISITOR_NODE,
  getHubById,
  getNodeById,
  getParentHub,
  getRelatedNodeIds,
} from '../data/portfolio';
import {
  OVERVIEW_CAMERA,
  computeCameraFraming,
  computeParabolicArcPoints,
  generateBustPointCloudData,
  serializeTunerConfig,
} from './constellationMath';
import { answerPortfolioQuery } from './portfolioAssistant';
import {
  DEFAULT_TUNER,
  STORAGE_KEY,
  loadVisitedStories,
  persistVisitedStories,
  resolveInitialAppPhase,
  resolveStoryIdForNode,
  usePortfolioStore,
} from '../store/usePortfolioStore';
import {
  FINALE_SPEECH_TEXT,
  INTRO_DURATION,
  MORPH_CHIME_TIMES,
  SUBTITLE_BEATS,
  SUBTITLE_HIDE_TIME,
  evaluateIntroTimeline,
  getActiveSubtitle,
} from '../data/introScript';
import {
  GUIDED_TOUR_STOPS,
  SESSION_QUERY_LIMIT,
  buildContextualNodePrompt,
  createSessionRateLimiter,
  executeToolCallsOnScene,
  resolveJumpTargetFromToolCalls,
  trimConversationHistory,
  type ConversationTurn,
  type PortfolioToolCall,
} from '../services/portfolioAI';

test('portfolio.ts defines Center Hub + 5 outer hubs and exact 4 primary story hubs', () => {
  assert.equal(HUBS.length, 6);
  assert.deepEqual(STORY_HUB_IDS, ['projects', 'skills', 'achievements', 'gallery']);
  assert.equal(getHubById('projects')?.children.length, 6);
  assert.equal(getHubById('skills')?.children.length, 4);
  assert.equal(getHubById('achievements')?.children.length, 7);
  assert.equal(getHubById('gallery')?.children.length, 6);
  assert.equal(GALLERY_ITEMS.length, 6);
  assert.equal(getHubById('contact')?.contactChannels?.length, 4);
  assert.equal(ALL_NODES.length, 6 + 6 + 4 + 7 + 6);
  assert.equal(
    PORTFOLIO_COPYRIGHT,
    '© 2026 Utkarsh Srivastava — Built with precision in Delhi.'
  );
});

test('story tracker starts fresh at 0 of 4 and maps satellites to their parent story hub', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  } as unknown as Storage;

  assert.deepEqual(loadVisitedStories(mockStorage), []);
  assert.equal(resolveStoryIdForNode('utkarsh'), null);
  assert.equal(resolveStoryIdForNode('contact'), null);
  assert.equal(resolveStoryIdForNode('malbazero'), 'projects');
  assert.equal(resolveStoryIdForNode('skills-ai-security'), 'skills');
  assert.equal(resolveStoryIdForNode('ach-sgfi'), 'achievements');
  assert.equal(resolveStoryIdForNode('gal-autocad'), 'gallery');

  persistVisitedStories(['projects', 'gallery'], mockStorage);
  assert.deepEqual(loadVisitedStories(mockStorage), ['projects', 'gallery']);
});

test('outer hubs remain spatially clear of the electric-blue You parabolic arc', () => {
  const center = getHubById('utkarsh')!;
  const arcPts = computeParabolicArcPoints(VISITOR_NODE.position, center.position, 2.05, 48);
  const outerHubs = HUBS.filter((h) => !h.isCenter);

  for (const hub of outerHubs) {
    let minDist = Infinity;
    for (const pt of arcPts) {
      const dx = hub.position[0] - pt[0];
      const dy = hub.position[1] - pt[1];
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) minDist = dist;
    }
    assert.ok(
      minDist > 1.5,
      `Expected hub "${hub.id}" to stay clear of You arc (min 2D distance was ${minDist.toFixed(2)})`
    );
  }
});

test('getParentHub and getRelatedNodeIds link hubs and child satellites cleanly', () => {
  assert.equal(getParentHub('local-ai-os')?.id, 'projects');
  assert.equal(getParentHub('gal-cyberguard')?.id, 'gallery');
  const related = getRelatedNodeIds('skills');
  assert.equal(related.has('skills-core'), true);
  assert.equal(related.has('skills-ai-stack'), true);
});

test('computeCameraFraming frames selected node on left half of screen by shifting target right', () => {
  const overview = computeCameraFraming(null);
  assert.deepEqual(overview.position, OVERVIEW_CAMERA.position);

  const utkarsh = getNodeById('utkarsh');
  assert.ok(utkarsh);
  const framed = computeCameraFraming(utkarsh, DEFAULT_TUNER);
  assert.ok(framed.target[0] > utkarsh.position[0]);
  assert.ok(framed.position[2] > utkarsh.position[2]);
});

test('generateBustPointCloudData returns deterministic finite 3D coordinates', () => {
  const a = generateBustPointCloudData(600, 2026);
  const b = generateBustPointCloudData(600, 2026);
  assert.equal(a.length, 1800);
  assert.deepEqual(Array.from(a), Array.from(b));
  for (let i = 0; i < a.length; i++) {
    assert.ok(Number.isFinite(a[i]));
  }
});

test('answerPortfolioQuery routes questions accurately across new hubs and subnodes', () => {
  const q1 = answerPortfolioQuery('Tell me about MalbaZero Delhi-NCR compliance');
  assert.equal(q1?.matchedNodeId, 'malbazero');

  const q2 = answerPortfolioQuery('How does Local AI-OS use Ollama, Docker, and n8n?');
  assert.equal(q2?.matchedNodeId, 'local-ai-os');

  const q3 = answerPortfolioQuery('Show me the 2D AutoCAD landscape site drafting');
  assert.equal(q3?.matchedNodeId, 'gal-autocad');

  const q4 = answerPortfolioQuery('What is Utkarsh email and GitHub contact?');
  assert.equal(q4?.matchedNodeId, 'contact');
});

test('serializeTunerConfig outputs valid structured JSON', () => {
  const raw = serializeTunerConfig(DEFAULT_TUNER);
  const parsed = JSON.parse(raw);
  assert.equal(parsed.bloom.intensity, DEFAULT_TUNER.bloomIntensity);
  assert.equal(parsed.camera.offsetX, DEFAULT_TUNER.cameraOffsetX);
  assert.equal(parsed.stars.scale, DEFAULT_TUNER.starScale);
});

test('Intro timeline enforces 62s pacing, phonetic speechText, synced hub flythrough, wide overview pullback, and clean 500ms subtitle handoff', () => {
  assert.equal(INTRO_DURATION, 62.0);
  assert.equal(SUBTITLE_HIDE_TIME, 61.5);
  assert.equal(FINALE_SPEECH_TEXT, 'So tell me... how can I help?');
  assert.deepEqual(MORPH_CHIME_TIMES, [2.5, 11.0, 20.5, 52.0, 61.1]);
  assert.equal(SUBTITLE_BEATS.length, 18);
  assert.equal(SUBTITLE_BEATS[0].start, 2.5);
  assert.equal(SUBTITLE_BEATS[0].text, "Hi, I'm Utkarsh.");

  // Acronyms display crisply while speaking naturally via speechText
  const ragBeat = SUBTITLE_BEATS.find((b) => b.text.includes('LLMs, RAG'));
  assert.equal(ragBeat?.speechText, 'Securing L L Ms, and rag pipelines...');
  const mlsecBeat = SUBTITLE_BEATS.find((b) => b.text.includes('MLSecOps'));
  assert.equal(
    mlsecBeat?.speechText,
    'This is my M L Sec Ops and local A I workspace, built from Delhi.'
  );

  // Finale prompt is NOT duplicated in visual intro subtitles
  assert.equal(
    SUBTITLE_BEATS.some((b) => b.text.includes('So tell me... how can I help?')),
    false
  );

  // t = 1.2s: Brief spark breath before Portrait morph starts at 2.5s
  const t1 = evaluateIntroTimeline(1.2);
  assert.equal(t1.stage1, 0);
  assert.equal(t1.stage2, 0);
  assert.equal(t1.stage3, 0);
  assert.equal(t1.particleOpacity, 1);
  assert.equal(t1.constellationOpacity, 0);
  assert.equal(t1.youIgnition, 0);
  assert.equal(t1.youLabelVisible, false);
  assert.equal(getActiveSubtitle(1.2), null);

  // t = 4.6s: Mid-morph into sculpted 3D Portrait bust
  const t4 = evaluateIntroTimeline(4.6);
  assert.ok(t4.stage1 > 0.3 && t4.stage1 < 0.75);
  assert.equal(t4.stage2, 0);
  assert.equal(getActiveSubtitle(3.2)?.text, "Hi, I'm Utkarsh.");

  // t = 13.0s: Mid-morph into sculpted 3D Neural Brain
  const t13 = evaluateIntroTimeline(13.0);
  assert.equal(t13.stage1, 1);
  assert.ok(t13.stage2 > 0.3 && t13.stage2 < 0.75);
  assert.equal(
    getActiveSubtitle(13.0)?.text,
    'I engineer for AI security, not just interfaces.'
  );

  // t = 22.8s: Brain scatters into constellation + hubs materializing
  const t22 = evaluateIntroTimeline(22.8);
  assert.ok(t22.stage3 > 0.3 && t22.stage3 < 0.75);
  assert.ok(t22.particleOpacity > 0.1 && t22.particleOpacity < 0.9);
  assert.ok(t22.constellationOpacity > 0.1 && t22.constellationOpacity < 0.9);
  assert.equal(t22.youIgnition, 0);

  // Synced hub flythrough windows (utkarsh -> projects -> skills -> gallery -> achievements)
  assert.equal(evaluateIntroTimeline(25.0).introHighlightId, 'utkarsh');
  assert.equal(evaluateIntroTimeline(30.0).introHighlightId, 'projects');
  assert.equal(evaluateIntroTimeline(36.0).introHighlightId, 'skills');
  assert.equal(evaluateIntroTimeline(41.5).introHighlightId, 'gallery');
  assert.equal(evaluateIntroTimeline(44.5).introHighlightId, 'achievements');

  // 46s - 52s: Wide overview pullback (no hub focused, high Z >= 15.5, You still hidden)
  const t49 = evaluateIntroTimeline(49.0);
  assert.equal(t49.introHighlightId, null);
  assert.ok(
    t49.cameraPosition[2] >= 15.5,
    `Expected wide overview pullback Z >= 15.5 at t=49s, got ${t49.cameraPosition[2]}`
  );
  assert.equal(t49.youIgnition, 0);
  assert.equal(t49.youLabelVisible, false);

  // 52.0s - 54.5s: "And this... is you." -> orb ignites in-frame from wide overview
  const t53 = evaluateIntroTimeline(53.0);
  assert.ok(t53.youIgnition > 0.25 && t53.youIgnition < 0.75);
  assert.equal(t53.youLabelVisible, true);
  assert.equal(t53.youSecondarySpark, 0);
  assert.equal(t53.youArcProgress, 0);
  assert.equal(getActiveSubtitle(53.0)?.text, 'And this... is you.');

  // 54.5s - 56.5s: "A new spark." -> intimate close-up on You orb + label
  const t55 = evaluateIntroTimeline(55.5);
  assert.equal(t55.youIgnition, 1);
  assert.equal(t55.youLabelVisible, true);
  assert.equal(t55.youSecondarySpark, 0);
  assert.equal(getActiveSubtitle(55.5)?.text, 'A new spark.');

  // 56.5s - 58.8s: "Each of us is a constellation..." -> secondary spark emerges
  const t57 = evaluateIntroTimeline(57.5);
  assert.ok(t57.youSecondarySpark > 0.25 && t57.youSecondarySpark < 0.75);
  assert.equal(t57.youSecondaryFade, 1);
  assert.equal(t57.youArcProgress, 0);
  assert.equal(getActiveSubtitle(57.5)?.text, 'Each of us is a constellation...');

  // 58.8s - 61.5s: "and together, we form galaxies." -> arc draws + secondary spark fades cleanly
  const t60 = evaluateIntroTimeline(60.0);
  assert.equal(t60.youSecondarySpark, 1);
  assert.ok(t60.youSecondaryFade < 0.6 && t60.youSecondaryFade > 0);
  assert.ok(t60.youArcProgress > 0.25 && t60.youArcProgress < 0.75);
  assert.equal(getActiveSubtitle(60.0)?.text, 'and together, we form galaxies.');

  // t = 61.5s: Subtitles & Skip Intro unmount 500ms BEFORE interactive handoff at 62.0s
  const t615 = evaluateIntroTimeline(61.5);
  assert.equal(t615.youArcProgress, 1);
  assert.ok(t615.centerImpactPulse > 0.5);
  assert.equal(t615.hideSubtitlesForHandoff, true);
  assert.equal(getActiveSubtitle(61.5), null);
  assert.equal(t615.isComplete, false);

  // t = 62.0s: Intro completes cleanly at overview framing
  const t62 = evaluateIntroTimeline(62.0);
  assert.equal(t62.isComplete, true);
  assert.equal(t62.youArcProgress, 1);
  assert.equal(t62.hideSubtitlesForHandoff, true);
  assert.deepEqual(t62.cameraPosition, OVERVIEW_CAMERA.position);
  assert.deepEqual(t62.cameraTarget, OVERVIEW_CAMERA.target);
});

test('Store uses v2 storage key, isolates introHighlightId from visitedStories, and manages interactive tour cleanly', () => {
  assert.equal(STORAGE_KEY, 'utkarsh_portfolio_visited_v2');
  assert.equal(resolveInitialAppPhase(''), 'entry');
  assert.equal(resolveInitialAppPhase('?autostart=1'), 'interactive');
  assert.equal(resolveInitialAppPhase('?phase=intro'), 'intro');

  // Reset visitedStories cleanly for test determinism
  usePortfolioStore.setState({ visitedStories: [], activeNodeId: null, introHighlightId: null });

  const store = usePortfolioStore.getState();
  assert.equal(store.appPhase, 'entry');
  assert.equal(store.isMuted, false);
  assert.deepEqual(store.visitedStories, []);

  store.startIntro();
  assert.equal(usePortfolioStore.getState().appPhase, 'intro');
  assert.equal(usePortfolioStore.getState().isMuted, false);
  const runAfterStart = usePortfolioStore.getState().introRunId;

  // Intro flythrough highlights and non-interactive selectNode MUST NEVER increment visitedStories
  usePortfolioStore.getState().setIntroHighlightId('projects');
  usePortfolioStore.getState().setIntroHighlightId('skills');
  usePortfolioStore.getState().setIntroHighlightId('achievements');
  usePortfolioStore.getState().setIntroHighlightId('gallery');
  usePortfolioStore.getState().selectNode('projects');
  assert.deepEqual(
    usePortfolioStore.getState().visitedStories,
    [],
    'visitedStories must remain 0 of 4 during intro flythrough'
  );

  // Finish intro -> enters interactive cleanly with 0 of 4 stories
  usePortfolioStore.getState().finishIntro();
  assert.equal(usePortfolioStore.getState().appPhase, 'interactive');
  assert.equal(usePortfolioStore.getState().introHighlightId, null);
  assert.deepEqual(usePortfolioStore.getState().visitedStories, []);

  // Open a drawer & lightbox interactively -> visitedStories increments for story hub
  usePortfolioStore.getState().selectNode('projects');
  usePortfolioStore.getState().openLightbox('gal-cyberguard');
  assert.equal(usePortfolioStore.getState().activeNodeId, 'projects');
  assert.equal(usePortfolioStore.getState().lightboxItemId, 'gal-cyberguard');
  assert.deepEqual(usePortfolioStore.getState().visitedStories, ['projects']);

  // replayIntro resets activeNodeId, lightboxItemId, and introHighlightId cleanly
  usePortfolioStore.getState().replayIntro();
  const afterReplay = usePortfolioStore.getState();
  assert.equal(afterReplay.appPhase, 'intro');
  assert.equal(afterReplay.activeNodeId, null);
  assert.equal(afterReplay.lightboxItemId, null);
  assert.equal(afterReplay.introHighlightId, null);
  assert.equal(afterReplay.introRunId, runAfterStart + 1);

  // Guided tour cycles cleanly through all 4 primary story hubs
  usePortfolioStore.getState().skipIntro();
  usePortfolioStore.getState().startTour();
  assert.equal(usePortfolioStore.getState().tourActive, true);
  assert.equal(usePortfolioStore.getState().activeNodeId, 'projects');
  usePortfolioStore.getState().stepTour();
  assert.equal(usePortfolioStore.getState().activeNodeId, 'skills');
  usePortfolioStore.getState().stepTour();
  assert.equal(usePortfolioStore.getState().activeNodeId, 'achievements');
  usePortfolioStore.getState().stepTour();
  assert.equal(usePortfolioStore.getState().activeNodeId, 'gallery');
  usePortfolioStore.getState().stopTour();
  assert.equal(usePortfolioStore.getState().tourActive, false);

  usePortfolioStore.getState().toggleMute();
  assert.equal(usePortfolioStore.getState().isMuted, true);
  usePortfolioStore.getState().toggleMute();
  assert.equal(usePortfolioStore.getState().isMuted, false);
});

test('Phase 3 portfolioAI enforces 15-query session limit, 8-turn history trimming, and 3D scene tool dispatch', () => {
  assert.equal(GUIDED_TOUR_STOPS.length, 4);
  assert.deepEqual(
    GUIDED_TOUR_STOPS.map((s) => s.hubId),
    ['projects', 'skills', 'achievements', 'gallery']
  );

  // History trimming keeps max 8 turns (16 messages)
  const longHistory: ConversationTurn[] = [];
  for (let i = 0; i < 12; i++) {
    longHistory.push({ role: 'user', text: `q${i}` });
    longHistory.push({ role: 'model', text: `a${i}` });
  }
  const trimmed = trimConversationHistory(longHistory);
  assert.equal(trimmed.length, 16);
  assert.equal(trimmed[0].text, 'q4');

  // Session rate limiter allows exactly 15 queries then blocks
  const limiter = createSessionRateLimiter(SESSION_QUERY_LIMIT);
  for (let i = 0; i < SESSION_QUERY_LIMIT; i++) {
    assert.equal(limiter.consume(), true);
  }
  assert.equal(limiter.getRemaining(), 0);
  assert.equal(limiter.consume(), false);

  // Tool execution dispatches all 4 3D scene actions accurately
  const log: string[] = [];
  const calls: PortfolioToolCall[] = [
    { name: 'focus_node', args: { nodeId: 'malbazero' } },
    { name: 'open_gallery_artifact', args: { artifactId: 'gal-cyberguard' } },
    { name: 'pull_back', args: {} },
    { name: 'start_guided_tour', args: {} },
  ];
  executeToolCallsOnScene(calls, {
    focusNode: (id) => log.push(`focus:${id}`),
    pullBack: () => log.push('pull_back'),
    openGalleryArtifact: (id) => log.push(`gallery:${id}`),
    startGuidedTour: () => log.push('tour'),
  });
  assert.deepEqual(log, ['focus:malbazero', 'gallery:gal-cyberguard', 'pull_back', 'tour']);

  // Jump target resolution picks node label cleanly
  const jump = resolveJumpTargetFromToolCalls([{ name: 'focus_node', args: { nodeId: 'malbazero' } }]);
  assert.equal(jump.jumpNodeId, 'malbazero');
  assert.equal(jump.jumpLabel, 'MalbaZero');

  // Contextual prompts adapt to center vs outer nodes
  assert.match(buildContextualNodePrompt('utkarsh'), /Utkarsh Srivastava/i);
  assert.match(buildContextualNodePrompt('malbazero'), /MalbaZero/i);
});
