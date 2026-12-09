import { HUBS, VISITOR_NODE, getHubById } from './portfolio';
import { OVERVIEW_CAMERA } from '../utils/constellationMath';

export interface SubtitleBeat {
  id: string;
  start: number;
  end: number;
  /** Exact caption displayed visually on screen */
  text: string;
  /** Optional phonetic spoken text for Web Speech API fallback */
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
  /** 0 -> 1: Spark singularity morphs into 3D Portrait bust (2.5s - 6.2s) */
  stage1: number;
  /** 0 -> 1: Portrait bust morphs into 3D Neural Brain (10.0s - 13.6s) */
  stage2: number;
  /** 0 -> 1: Neural Brain scatters into the Constellation galaxy (18.0s - 21.6s) */
  stage3: number;
  /** 0 -> 1: Particle system global opacity (fades out cleanly 18.4s - 22.0s) */
  particleOpacity: number;
  /** 0 -> 1: Phase 1 hubs & edges visibility (fades in cleanly 18.4s - 21.8s) */
  constellationOpacity: number;
  /** Dedicated intro-only highlight ID (NEVER writes to interactive visitedStories) */
  introHighlightId: string | null;
  /** 0 -> 1: Visitor "You" orb fade-in & radial bloom pulse (46.0s - 47.6s) */
  youIgnition: number;
  /** True once "You" pill label should be visible during the close-up & pullback (t >= 46.4s) */
  youLabelVisible: boolean;
  /** 0 -> 1: Secondary blue satellite spark & tether emerging up-right from "You" (49.6s - 51.2s) */
  youSecondarySpark: number;
  /** 0 -> 1: Smooth fade-out multiplier for the temporary secondary spark during pullback (51.4s - 52.9s) */
  youSecondaryFade: number;
  /** 0 -> 1: Progressive dotted parabolic arc drawing from "You" -> "Utkarsh Srivastava" (51.4s - 53.4s) */
  youArcProgress: number;
  /** 0 -> 1: Soft electric-blue ring pulse on center "Utkarsh Srivastava" hub upon arc impact (53.0s - 54.0s) */
  centerImpactPulse: number;
  /** True >= 500ms before interactive handoff (t >= 53.5s) so IntroSubtitles & Skip Intro unmount cleanly first */
  hideSubtitlesForHandoff: boolean;
  /** Smooth camera position along the 54.0s choreographed flight path */
  cameraPosition: [number, number, number];
  /** Smooth camera lookAt target along the 54.0s choreographed flight path */
  cameraTarget: [number, number, number];
  /** True once the 54.0s intro completes and hands off cleanly to interactive mode */
  isComplete: boolean;
}

export const INTRO_DURATION = 54.0;

/** Subtitles & Skip Intro unmount at 53.5s (500ms before CommandBar fades in at 54.0s) */
export const SUBTITLE_HIDE_TIME = 53.5;

/** Spoken smoothly at the 54.0s interactive handoff while CommandBar's single heading fades in */
export const FINALE_SPEECH_TEXT = 'So tell me... how can I help?';

/** Timestamps (seconds) when soft harmonic transition chimes trigger */
export const MORPH_CHIME_TIMES: readonly number[] = [1.4, 8.4, 16.5, 46.0, 53.2];

/**
 * Timed visual subtitles synced to your recorded 54s voiceover.
 * "So tell me... how can I help?" is omitted here so CommandBar's heading
 * is the single text that fades in at t = 54.0s without duplication.
 */
export const SUBTITLE_BEATS: readonly SubtitleBeat[] = [
  // 2.5s - 10.0s: 3D Portrait Bust
// 1.4s - 7.6s: 3D Portrait Bust
  {
    id: 'intro-1',
    start: 1.4,
    end: 3.3,
    text: "Hi, I'm Utkarsh.",
    speechText: "Hi, I'm Utkarsh.",
  },
  {
    id: 'intro-2',
    start: 3.3,
    end: 5.2,
    text: 'Before you ask me anything...',
    speechText: 'Before you ask me anything...',
  },
  {
    id: 'intro-3',
    start: 5.2,
    end: 7.6,
    text: 'let me show you how I think.',
    speechText: 'let me show you how I think.',
  },

  // 8.4s - 16.3s: 3D Neural Brain with travelling blue synaptic pulses
  {
    id: 'intro-4',
    start: 8.4,
    end: 11.9,
    text: 'I engineer for AI security, not just interfaces.',
    speechText: 'I engineer for A I security, not just interfaces.',
  },
  {
    id: 'intro-5',
    start: 11.9,
    end: 16.3,
    text: 'Every threat vector and pipeline I had to harden... left a spark.',
    speechText: 'Every threat vector and pipeline I had to harden... left a spark.',
  },

  // 18.0s - 23.0s: Explosion -> Constellation (illuminate center Utkarsh Srivastava)
  {
    id: 'intro-6',
    start: 18.0,
    end: 20.8,
    text: 'And slowly, the sparks began to connect.',
    speechText: 'And slowly, the sparks began to connect.',
  },
  {
    id: 'intro-7',
    start: 20.8,
    end: 23.0,
    text: 'This is my mind.',
    speechText: 'This is my mind.',
  },

  // 23.0s - 29.0s: Fly to Projects
  {
    id: 'intro-8',
    start: 23.0,
    end: 26.5,
    text: 'Building agentic AI systems and full-stack platforms...',
    speechText: 'Building agentic A I systems and full-stack platforms...',
  },
  {
    id: 'intro-9',
    start: 26.5,
    end: 29.0,
    text: 'that operate safely at scale.',
    speechText: 'that operate safely at scale.',
  },

  // 29.0s - 35.0s: Fly to Skills & Tooling
  {
    id: 'intro-10',
    start: 29.0,
    end: 32.2,
    text: 'Securing LLMs, RAG pipelines...',
    speechText: 'Securing L L Ms, and rag pipelines...',
  },
  {
    id: 'intro-11',
    start: 32.2,
    end: 35.0,
    text: 'and cloud infrastructure.',
    speechText: 'and cloud infrastructure.',
  },

  // 35.0s - 40.5s: Fly to Visual Archive & Achievements
  {
    id: 'intro-12',
    start: 35.0,
    end: 39.0,
    text: 'This is my MLSecOps and local AI workspace, built from Delhi.',
    speechText: 'This is my M L Sec Ops and local A I workspace, built from Delhi.',
  },

  // 40.5s - 46.0s: Pull back cleanly to wide constellation overview
  {
    id: 'intro-13',
    start: 39.0,
    end: 43.2,
    text: "The voice you're hearing now is my AI.",
    speechText: "The voice you're hearing now is my A I.",
  },
  {
    id: 'intro-14',
    start: 43.2,
    end: 46.0,
    text: 'It knows my work, and it speaks for me.',
    speechText: 'It knows my work, and it speaks for me.',
  },

  // 46.0s - 53.5s: Uninterrupted sweep from wide overview down-left to "You" -> pullback
  {
    id: 'intro-15',
    start: 46.0,
    end: 48.0,
    text: 'And this... is you.',
    speechText: 'And this... is you.',
  },
  {
    id: 'intro-16',
    start: 48.0,
    end: 49.6,
    text: 'A new spark.',
    speechText: 'A new spark.',
  },
  {
    id: 'intro-17',
    start: 49.6,
    end: 51.4,
    text: 'Each of us is a constellation...',
    speechText: 'Each of us is a constellation...',
  },
  {
    id: 'intro-18',
    start: 51.4,
    end: 53.5,
    text: 'and together, we form galaxies.',
    speechText: 'and together, we form galaxies.',
  },
];

export const FLYBY_HUB_WINDOWS: readonly {
  hubId: string;
  start: number;
  end: number;
}[] = [
  { hubId: 'utkarsh', start: 20.5, end: 23.0 },
  { hubId: 'projects', start: 23.0, end: 29.0 },
  { hubId: 'skills', start: 29.0, end: 35.0 },
  { hubId: 'gallery', start: 35.0, end: 37.8 },
  { hubId: 'achievements', start: 37.8, end: 39.0 },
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

/** Offset of the tiny secondary blue satellite spark emerging up-right from "You" at t = 49.6s-51.2s */
export const YOU_SECONDARY_SPARK_OFFSET: [number, number, number] = [0.82, 0.62, -0.18];

/** Pre-computed camera keyframes matching the full 54.0s choreographed flight path */
export const INTRO_CAMERA_KEYFRAMES: readonly CameraKeyframe[] = (() => {
  const proj = hubPos('projects');
  const skills = hubPos('skills');
  const gal = hubPos('gallery');
  const ach = hubPos('achievements');
  const you = VISITOR_NODE.position;

  return [
    // 0s - 1.4s: brief spark breath before Portrait morph begins
    { time: 0.0, position: [0.0, 0.25, 10.6], target: [0.0, 0.0, 0.0] },
    { time: 1.4, position: [0.35, 0.28, 9.2], target: [0.0, 0.05, 0.0] },

    // 1.4s - 8.4s: 3D Portrait Bust framing
    { time: 8.4, position: [-0.45, 0.22, 8.2], target: [0.0, 0.02, 0.0] },

    // 8.4s - 16.5s: 3D Neural Brain slow dramatic orbit
    { time: 12.5, position: [0.65, 0.28, 7.6], target: [0.0, 0.0, 0.0] },
    { time: 16.5, position: [-0.25, 0.2, 7.8], target: [0.0, -0.04, 0.0] },

    // 16.5s - 23.0s: Brain scatters -> Constellation materializes around center Utkarsh Srivastava
    { time: 20.1, position: [0.0, 0.45, 15.6], target: [0.0, -0.25, 0.0] },
    { time: 23.0, position: [0.4, 0.5, 14.8], target: [0.3, 0.0, 0.0] },

    // 23.0s - 29.0s: Glide smoothly to Projects hub
    {
      time: 26.0,
      position: [proj[0] - 0.55, proj[1] + 0.35, proj[2] + 8.6],
      target: [proj[0] * 0.74, proj[1] * 0.74, proj[2] * 0.5],
    },
    {
      time: 29.0,
      position: [proj[0] - 0.1, proj[1] - 0.3, proj[2] + 8.8],
      target: [proj[0] * 0.76, proj[1] * 0.58, proj[2] * 0.5],
    },

    // 29.0s - 35.0s: Glide smoothly to Skills & Tooling hub
    {
      time: 32.0,
      position: [skills[0] + 0.35, skills[1] + 0.3, skills[2] + 8.3],
      target: [skills[0] * 0.75, skills[1] * 0.75, skills[2] * 0.5],
    },
    {
      time: 35.0,
      position: [skills[0] - 0.45, skills[1] - 0.5, skills[2] + 8.6],
      target: [skills[0] * 0.62, skills[1] - 0.45, skills[2] * 0.5],
    },

    // 35.0s - 40.5s: Glide smoothly across Visual Archive -> Achievements
    {
      time: 37.8,
      position: [gal[0] + 0.35, gal[1] + 0.35, gal[2] + 8.5],
      target: [gal[0] * 0.72, gal[1] * 0.72, gal[2] * 0.5],
    },
    {
      time: 39.0,
      position: [ach[0] + 0.25, ach[1] + 0.4, ach[2] + 9.2],
      target: [ach[0] * 0.65, ach[1] * 0.65, ach[2] * 0.5],
    },

    // 40.5s - 46.0s: PULL BACK TO WIDE OVERVIEW ("The voice you're hearing now is my AI...")
    {
      time: 43.0,
      position: [0.0, 0.55, 16.5],
      target: [0.0, -0.35, 0.0],
    },
    {
      time: 46.0,
      position: [-0.85, 0.35, 16.1],
      target: [-1.1, -0.7, 0.2],
    },

    // 46.0s - 48.0s: "And this... is you." -> sweep directly onto glowing blue You orb
    {
      time: 48.0,
      position: [you[0] + 0.55, you[1] + 0.28, you[2] + 4.35],
      target: [you[0] + 0.14, you[1] + 0.02, you[2]],
    },

    // 48.0s - 49.6s: "A new spark." -> intimate close-up framing You orb + label
    {
      time: 49.6,
      position: [you[0] + 0.28, you[1] + 0.14, you[2] + 2.85],
      target: [you[0] + 0.14, you[1] + 0.02, you[2]],
    },

    // 49.6s - 51.4s: "Each of us is a constellation..." -> secondary blue spark splits up-right
    {
      time: 51.4,
      position: [you[0] + 0.72, you[1] + 0.42, you[2] + 3.85],
      target: [you[0] + 0.36, you[1] + 0.24, you[2]],
    },

    // 51.4s - 54.0s: "and together, we form galaxies." -> pull back smoothly to full interactive overview
    {
      time: 53.6,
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

      // Gentle orbital sway during Portrait & Brain stages (0s - 18.0s)
      if (timeSec < 18.5) {
        const swayFade = 1 - smoothstep(16.0, 18.5, timeSec);
        pos[0] += Math.sin(timeSec * 0.42) * 0.34 * swayFade;
        pos[1] += Math.cos(timeSec * 0.31) * 0.12 * swayFade;
      }

      return { position: pos, target: tgt };
    }
  }

  return { position: [...last.position], target: [...last.target] };
}

/**
 * Pure deterministic evaluation of every Phase 2 intro parameter at timestamp `timeSec` (0..54.0s).
 */
export function evaluateIntroTimeline(rawTimeSec: number): IntroTimelineState {
  const time = Math.max(0, Math.min(INTRO_DURATION, Number.isFinite(rawTimeSec) ? rawTimeSec : 0));

  // Particle morphing stages aligned cleanly to the 54s timeline:
  // 2.5s - 10.0s Portrait | 10.0s - 18.0s Brain | 18.0s - 23.0s Scatter -> Constellation
  const stage1 = smootherstep(1.4, 4.8, time);
  const stage2 = smootherstep(8.4, 11.8, time);
  const stage3 = smootherstep(18.0, 21.6, time);

  // Intro particle cloud fades in smoothly over 0.7s, fades out cleanly 18.4s -> 22.0s
  const fadeIn = smoothstep(0.0, 0.7, time);
  const fadeOut = 1 - smoothstep(18.4, 22.0, time);
  const particleOpacity = clamp01(fadeIn * fadeOut);

  // Phase 1 hubs & edges materialize as brain scatters (18.4s -> 21.8s)
  const constellationOpacity = smootherstep(18.4, 21.8, time);

  // Guided flythrough hub highlight (20.5s -> 40.5s; null during 40.5s-46.0s wide overview pullback)
  let introHighlightId: string | null = null;
  for (let i = 0; i < FLYBY_HUB_WINDOWS.length; i++) {
    const win = FLYBY_HUB_WINDOWS[i];
    if (time >= win.start && time < win.end) {
      introHighlightId = win.hubId;
      break;
    }
  }

  // 4-step "You" transition — hidden until t = 46.0s, ignites in-frame from wide overview
  const youIgnition = time < 46.0 ? 0 : smootherstep(46.0, 47.6, time);
  const youLabelVisible = time >= 46.4;
  const youSecondarySpark = time < 49.6 ? 0 : smootherstep(49.6, 51.2, time);
  const youSecondaryFade = time < 51.4 ? 1 : 1 - smoothstep(51.4, 52.9, time);
  const youArcProgress = time < 51.4 ? 0 : smootherstep(51.4, 53.4, time);

  // Soft electric-blue impact ring pulse on center "Utkarsh Srivastava" hub upon arc arrival
  const impactIn = smoothstep(53.0, 53.5, time);
  const impactOut = 1 - smoothstep(53.5, 54.0, time);
  const centerImpactPulse = time < 53.0 ? 0 : clamp01(impactIn * (0.35 + 0.65 * impactOut));

  // Unmount IntroSubtitles & Skip Intro 500ms before interactive handoff at t = 54.0s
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