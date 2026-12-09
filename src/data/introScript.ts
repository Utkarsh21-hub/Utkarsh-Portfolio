import { HUBS, VISITOR_NODE, getHubById } from './portfolio';
import { OVERVIEW_CAMERA } from '../utils/constellationMath';

export interface SubtitleBeat {
  id: string;
  start: number;
  end: number;
  /** Exact caption displayed visually on screen */
  text: string;
  /** Optional phonetic spoken text for Web Speech API so acronyms pronounce naturally */
  speechText?: string;
}

export interface CameraKeyframe {
  time: number;
  position: [number, number, number];
  target: [number, number, number];
}

export interface IntroTimelineState {
  time: number;
  progress: number;
  /** 0 -> 1: Spark singularity morphs into sculpted 3D Portrait bust (2.5s - 6.6s) */
  stage1: number;
  /** 0 -> 1: Portrait bust morphs into sculpted 3D Neural Brain (11.0s - 15.0s) */
  stage2: number;
  /** 0 -> 1: Neural Brain scatters into the Constellation galaxy (20.5s - 24.8s) */
  stage3: number;
  /** 0 -> 1: Particle system global opacity (fades out cleanly 21.0s - 25.5s) */
  particleOpacity: number;
  /** 0 -> 1: Phase 1 hubs & edges visibility (fades in cleanly 21.0s - 25.2s) */
  constellationOpacity: number;
  /** Dedicated intro-only highlight ID (NEVER writes to interactive visitedStories) */
  introHighlightId: string | null;
  /** 0 -> 1: Visitor "You" orb fade-in & radial bloom pulse (hidden until t = 52.0s, ignites 52.0s - 54.0s) */
  youIgnition: number;
  /** True once "You" pill label should be visible during the close-up & pullback (t >= 52.5s) */
  youLabelVisible: boolean;
  /** 0 -> 1: Secondary blue satellite spark & tether emerging up-right from "You" (56.5s - 58.6s) */
  youSecondarySpark: number;
  /** 0 -> 1: Smooth fade-out multiplier for the temporary secondary spark during pullback (58.8s - 60.6s) */
  youSecondaryFade: number;
  /** 0 -> 1: Progressive dotted parabolic arc drawing from "You" -> "Utkarsh Srivastava" (58.8s - 61.3s) */
  youArcProgress: number;
  /** 0 -> 1: Soft electric-blue ring pulse on center "Utkarsh Srivastava" hub upon arc impact (60.9s - 62.0s) */
  centerImpactPulse: number;
  /** True >= 400ms before interactive handoff (t >= 61.5s) so IntroSubtitles & Skip Intro unmount cleanly first */
  hideSubtitlesForHandoff: boolean;
  /** Smooth camera position along the 62s choreographed flight path */
  cameraPosition: [number, number, number];
  /** Smooth camera lookAt target along the 62s choreographed flight path */
  cameraTarget: [number, number, number];
  /** True once the 62.0s intro completes and hands off cleanly to interactive mode */
  isComplete: boolean;
}

export const INTRO_DURATION = 62.0;

/** Subtitles & Skip Intro unmount at 61.5s (500ms before CommandBar fades in at 62.0s) */
export const SUBTITLE_HIDE_TIME = 61.5;

/** Spoken smoothly right at the 62.0s interactive handoff while CommandBar's single heading fades in */
export const FINALE_SPEECH_TEXT = 'So tell me... how can I help?';

/** Timestamps (seconds) when soft harmonic transition chimes trigger */
export const MORPH_CHIME_TIMES: readonly number[] = [2.5, 11.0, 20.5, 52.0, 61.1];

/**
 * Timed visual subtitles + natural phonetic `speechText` overrides.
 * Every beat includes >= 0.8s breathing room at speech rate 1.04 so no sentence is ever cut off.
 * Note: "So tell me... how can I help?" is intentionally omitted from visual intro subtitles
 * so CommandBar's heading is the single text that fades in at t = 62.0s without duplication.
 */
export const SUBTITLE_BEATS: readonly SubtitleBeat[] = [
  // 2.5s - 11.0s: Sculpted 3D Portrait Bust
  {
    id: 'intro-1',
    start: 2.5,
    end: 4.8,
    text: "Hi, I'm Utkarsh.",
    speechText: "Hi, I'm Utkarsh.",
  },
  {
    id: 'intro-2',
    start: 4.8,
    end: 7.7,
    text: 'Before you ask me anything...',
    speechText: 'Before you ask me anything...',
  },
  {
    id: 'intro-3',
    start: 7.7,
    end: 11.0,
    text: 'let me show you how I think.',
    speechText: 'let me show you how I think.',
  },

  // 11.0s - 20.5s: Sculpted 3D Neural Brain with travelling blue synaptic pulses
  {
    id: 'intro-4',
    start: 11.0,
    end: 15.4,
    text: 'I engineer for AI security, not just interfaces.',
    speechText: 'I engineer for A I security, not just interfaces.',
  },
  {
    id: 'intro-5',
    start: 15.4,
    end: 20.5,
    text: 'Every threat vector and pipeline I had to harden... left a spark.',
    speechText: 'Every threat vector and pipeline I had to harden... left a spark.',
  },

  // 20.5s - 27.0s: Explosion -> Constellation (illuminate center Utkarsh Srivastava)
  {
    id: 'intro-6',
    start: 20.5,
    end: 24.2,
    text: 'And slowly, the sparks began to connect.',
    speechText: 'And slowly, the sparks began to connect.',
  },
  {
    id: 'intro-7',
    start: 24.2,
    end: 27.0,
    text: 'This is my mind.',
    speechText: 'This is my mind.',
  },

  // 27.0s - 33.5s: Fly to Projects
  {
    id: 'intro-8',
    start: 27.0,
    end: 30.8,
    text: 'Building agentic AI systems and full-stack platforms...',
    speechText: 'Building agentic A I systems and full-stack platforms...',
  },
  {
    id: 'intro-9',
    start: 30.8,
    end: 33.5,
    text: 'that operate safely at scale.',
    speechText: 'that operate safely at scale.',
  },

  // 33.5s - 40.0s: Fly to Skills & Tooling
  {
    id: 'intro-10',
    start: 33.5,
    end: 37.0,
    text: 'Securing LLMs, RAG pipelines...',
    speechText: 'Securing L L Ms, and rag pipelines...',
  },
  {
    id: 'intro-11',
    start: 37.0,
    end: 40.0,
    text: 'and cloud infrastructure.',
    speechText: 'and cloud infrastructure.',
  },

  // 40.0s - 46.0s: Fly to Visual Archive & Achievements
  {
    id: 'intro-12',
    start: 40.0,
    end: 46.0,
    text: 'This is my MLSecOps and local AI workspace, built from Delhi.',
    speechText: 'This is my M L Sec Ops and local A I workspace, built from Delhi.',
  },

  // 46.0s - 52.0s: Pull back cleanly to wide constellation overview
  {
    id: 'intro-13',
    start: 46.0,
    end: 49.0,
    text: "The voice you're hearing now is my AI.",
    speechText: "The voice you're hearing now is my A I.",
  },
  {
    id: 'intro-14',
    start: 49.0,
    end: 52.0,
    text: 'It knows my work, and it speaks for me.',
    speechText: 'It knows my work, and it speaks for me.',
  },

  // 52.0s - 61.5s: Uninterrupted sweep from wide overview down-left to "You" -> pullback
  {
    id: 'intro-15',
    start: 52.0,
    end: 54.5,
    text: 'And this... is you.',
    speechText: 'And this... is you.',
  },
  {
    id: 'intro-16',
    start: 54.5,
    end: 56.5,
    text: 'A new spark.',
    speechText: 'A new spark.',
  },
  {
    id: 'intro-17',
    start: 56.5,
    end: 58.8,
    text: 'Each of us is a constellation...',
    speechText: 'Each of us is a constellation...',
  },
  {
    id: 'intro-18',
    start: 58.8,
    end: 61.5,
    text: 'and together, we form galaxies.',
    speechText: 'and together, we form galaxies.',
  },
];

export const FLYBY_HUB_WINDOWS: readonly {
  hubId: string;
  start: number;
  end: number;
}[] = [
  { hubId: 'utkarsh', start: 23.8, end: 27.0 },
  { hubId: 'projects', start: 27.0, end: 33.5 },
  { hubId: 'skills', start: 33.5, end: 40.0 },
  { hubId: 'gallery', start: 40.0, end: 43.0 },
  { hubId: 'achievements', start: 43.0, end: 46.0 },
];

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function hubPos(id: string): [number, number, number] {
  const hub = getHubById(id);
  return hub ? hub.position : [0, 0, 0];
}

/** Offset of the tiny secondary blue satellite spark emerging up-right from "You" at t = 56.5s-58.6s */
export const YOU_SECONDARY_SPARK_OFFSET: [number, number, number] = [0.82, 0.62, -0.18];

/** Pre-computed camera keyframes matching the full 62.0s choreographed flight path */
export const INTRO_CAMERA_KEYFRAMES: readonly CameraKeyframe[] = (() => {
  const proj = hubPos('projects');
  const skills = hubPos('skills');
  const gal = hubPos('gallery');
  const ach = hubPos('achievements');
  const you = VISITOR_NODE.position;

  return [
    // 0s - 2.5s: brief spark breath before Portrait morph begins
    { time: 0.0, position: [0.0, 0.25, 10.6], target: [0.0, 0.0, 0.0] },
    { time: 2.5, position: [0.35, 0.28, 9.2], target: [0.0, 0.05, 0.0] },

    // 2.5s - 11.0s: Sculpted 3D Portrait Bust framing
    { time: 11.0, position: [-0.45, 0.22, 8.2], target: [0.0, 0.02, 0.0] },

    // 11.0s - 20.5s: Sculpted 3D Neural Brain slow dramatic orbit
    { time: 16.0, position: [0.65, 0.28, 7.6], target: [0.0, 0.0, 0.0] },
    { time: 20.5, position: [-0.25, 0.2, 7.8], target: [0.0, -0.04, 0.0] },

    // 20.5s - 27.0s: Brain scatters -> Constellation materializes around center Utkarsh Srivastava
    { time: 25.0, position: [0.0, 0.45, 15.6], target: [0.0, -0.25, 0.0] },
    { time: 27.0, position: [0.4, 0.5, 14.8], target: [0.3, 0.0, 0.0] },

    // 27.0s - 33.5s: Glide smoothly to Projects hub
    {
      time: 30.2,
      position: [proj[0] - 0.55, proj[1] + 0.35, proj[2] + 8.6],
      target: [proj[0] * 0.74, proj[1] * 0.74, proj[2] * 0.5],
    },
    {
      time: 33.5,
      position: [proj[0] - 0.1, proj[1] - 0.3, proj[2] + 8.8],
      target: [proj[0] * 0.76, proj[1] * 0.58, proj[2] * 0.5],
    },

    // 33.5s - 40.0s: Glide smoothly to Skills & Tooling hub
    {
      time: 36.8,
      position: [skills[0] + 0.35, skills[1] + 0.3, skills[2] + 8.3],
      target: [skills[0] * 0.75, skills[1] * 0.75, skills[2] * 0.5],
    },
    {
      time: 40.0,
      position: [skills[0] - 0.45, skills[1] - 0.5, skills[2] + 8.6],
      target: [skills[0] * 0.62, skills[1] - 0.45, skills[2] * 0.5],
    },

    // 40.0s - 46.0s: Glide smoothly across Visual Archive -> Achievements
    {
      time: 42.4,
      position: [gal[0] + 0.35, gal[1] + 0.35, gal[2] + 8.5],
      target: [gal[0] * 0.72, gal[1] * 0.72, gal[2] * 0.5],
    },
    {
      time: 45.6,
      position: [ach[0] + 0.25, ach[1] + 0.4, ach[2] + 9.2],
      target: [ach[0] * 0.65, ach[1] * 0.65, ach[2] * 0.5],
    },

    // 46.0s - 52.0s: PULL BACK TO WIDE OVERVIEW ("The voice you're hearing now is my AI...")
    // Keeps the entire constellation visible so "You" ignites in-frame with ZERO empty black gap!
    {
      time: 48.4,
      position: [0.0, 0.55, 16.5],
      target: [0.0, -0.35, 0.0],
    },
    {
      time: 52.0,
      position: [-0.85, 0.35, 16.1],
      target: [-1.1, -0.7, 0.2],
    },

    // 52.0s - 54.5s: "And this... is you." -> uninterrupted sweep directly onto glowing blue You orb
    {
      time: 54.5,
      position: [you[0] + 0.55, you[1] + 0.28, you[2] + 4.35],
      target: [you[0] + 0.14, you[1] + 0.02, you[2]],
    },

    // 54.5s - 56.5s: "A new spark." -> intimate close-up framing You orb + label
    {
      time: 56.5,
      position: [you[0] + 0.28, you[1] + 0.14, you[2] + 2.85],
      target: [you[0] + 0.14, you[1] + 0.02, you[2]],
    },

    // 56.5s - 58.8s: "Each of us is a constellation..." -> secondary blue spark splits up-right
    {
      time: 58.8,
      position: [you[0] + 0.72, you[1] + 0.42, you[2] + 3.85],
      target: [you[0] + 0.36, you[1] + 0.24, you[2]],
    },

    // 58.8s - 62.0s: "and together, we form galaxies." -> pull back smoothly to full interactive overview
    {
      time: 61.6,
      position: [...OVERVIEW_CAMERA.position] as [number, number, number],
      target: [...OVERVIEW_CAMERA.target] as [number, number, number],
    },
    {
      time: INTRO_DURATION,
      position: [...OVERVIEW_CAMERA.position] as [number, number, number],
      target: [...OVERVIEW_CAMERA.target] as [number, number, number],
    },
  ];
})();

export function getActiveSubtitle(timeSec: number): SubtitleBeat | null {
  if (!Number.isFinite(timeSec) || timeSec < 0 || timeSec >= SUBTITLE_HIDE_TIME) return null;
  for (let i = 0; i < SUBTITLE_BEATS.length; i++) {
    const beat = SUBTITLE_BEATS[i];
    if (timeSec >= beat.start && timeSec < beat.end) {
      return beat;
    }
  }
  return null;
}

function sampleCameraKeyframes(timeSec: number): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const frames = INTRO_CAMERA_KEYFRAMES;
  if (timeSec <= frames[0].time) {
    return { position: [...frames[0].position], target: [...frames[0].target] };
  }
  const last = frames[frames.length - 1];
  if (timeSec >= last.time) {
    return { position: [...last.position], target: [...last.target] };
  }

  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (timeSec >= a.time && timeSec <= b.time) {
      const u = smootherstep(a.time, b.time, timeSec);
      const pos = lerpVec3(a.position, b.position, u);
      const tgt = lerpVec3(a.target, b.target, u);

      // Gentle orbital sway during Portrait & Brain stages (0s - 20.5s)
      if (timeSec < 21.0) {
        const swayFade = 1 - smoothstep(18.5, 21.0, timeSec);
        pos[0] += Math.sin(timeSec * 0.42) * 0.34 * swayFade;
        pos[1] += Math.cos(timeSec * 0.31) * 0.12 * swayFade;
      }

      return { position: pos, target: tgt };
    }
  }

  return { position: [...last.position], target: [...last.target] };
}

/**
 * Pure deterministic evaluation of every Phase 2 intro parameter at timestamp `timeSec` (0..62.0s).
 */
export function evaluateIntroTimeline(rawTimeSec: number): IntroTimelineState {
  const time = Math.max(0, Math.min(INTRO_DURATION, Number.isFinite(rawTimeSec) ? rawTimeSec : 0));

  // Particle morphing stages aligned cleanly to the 62s timeline:
  // 2.5s - 11.0s Portrait | 11.0s - 20.5s Brain | 20.5s - 27.0s Scatter -> Constellation
  const stage1 = smootherstep(2.5, 6.6, time);
  const stage2 = smootherstep(11.0, 15.0, time);
  const stage3 = smootherstep(20.5, 24.8, time);

  // Intro particle cloud fades in smoothly over 0.7s, fades out cleanly 21.0s -> 25.5s
  const fadeIn = smoothstep(0.0, 0.7, time);
  const fadeOut = 1 - smoothstep(21.0, 25.5, time);
  const particleOpacity = clamp01(fadeIn * fadeOut);

  // Phase 1 hubs & edges materialize as brain scatters (21.0s -> 25.2s)
  const constellationOpacity = smootherstep(21.0, 25.2, time);

  // Guided flythrough hub highlight (23.8s -> 46.0s; null during 46s-52s wide overview pullback)
  let introHighlightId: string | null = null;
  for (let i = 0; i < FLYBY_HUB_WINDOWS.length; i++) {
    const win = FLYBY_HUB_WINDOWS[i];
    if (time >= win.start && time < win.end) {
      introHighlightId = win.hubId;
      break;
    }
  }

  // 4-step "You" transition — hidden until t = 52.0s, ignites in-frame from wide overview
  const youIgnition = time < 52.0 ? 0 : smootherstep(52.0, 54.0, time);
  const youLabelVisible = time >= 52.5;
  const youSecondarySpark = time < 56.5 ? 0 : smootherstep(56.5, 58.6, time);
  const youSecondaryFade = time < 58.8 ? 1 : 1 - smoothstep(58.8, 60.6, time);
  const youArcProgress = time < 58.8 ? 0 : smootherstep(58.8, 61.3, time);

  // Soft electric-blue impact ring pulse on center "Utkarsh Srivastava" hub upon arc arrival
  const impactIn = smoothstep(60.9, 61.4, time);
  const impactOut = 1 - smoothstep(61.5, 62.0, time);
  const centerImpactPulse = time < 60.9 ? 0 : clamp01(impactIn * (0.35 + 0.65 * impactOut));

  // Unmount IntroSubtitles & Skip Intro 500ms before interactive handoff at t = 62.0s
  const hideSubtitlesForHandoff = time >= SUBTITLE_HIDE_TIME;

  const cam = sampleCameraKeyframes(time);

  return {
    time,
    progress: clamp01(time / INTRO_DURATION),
    stage1,
    stage2,
    stage3,
    particleOpacity,
    constellationOpacity,
    introHighlightId,
    youIgnition,
    youLabelVisible,
    youSecondarySpark,
    youSecondaryFade,
    youArcProgress,
    centerImpactPulse,
    hideSubtitlesForHandoff,
    cameraPosition: cam.position,
    cameraTarget: cam.target,
    isComplete: time >= INTRO_DURATION,
  };
}

/** Hub target centers used when scattering the intro particle brain into the Phase 1 galaxy. */
export const SCATTER_HUB_CENTERS: readonly [number, number, number][] = HUBS.map((h) => h.position);
