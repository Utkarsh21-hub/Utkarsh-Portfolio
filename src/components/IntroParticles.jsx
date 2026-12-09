import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { SCATTER_HUB_CENTERS } from '../data/introScript';
import { createSeededRandom } from '../utils/constellationMath';

// Vite build-time glob check so optional drop-in `/assets/portrait-points.json` loads with ZERO 404 console errors when absent.

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uStage1;
  uniform float uStage2;
  uniform float uStage3;
  uniform float uPixelRatio;
  uniform float uEntryBreath;

  attribute vec3 aPosSpark;
  attribute vec3 aPosPortrait;
  attribute vec3 aPosBrain;
  attribute vec3 aPosScatter;
  attribute vec3 aMeta;
  attribute vec3 aShading; // x: portrait depth shade, y: portrait silhouette rim, z: brain gyri crest / neural core

  varying float vBlueMix;
  varying float vBrightness;
  varying float vAlpha;
  varying float vSynapse;

  void main() {
    float seed = aMeta.x;
    float sizeMul = aMeta.y;
    float neuralWeight = aMeta.z;

    float portraitShade = aShading.x;
    float portraitRim = aShading.y;
    float brainCrest = aShading.z;

    // Smoothly morph: Spark -> Sculpted Portrait -> Anatomical Neural Brain -> Constellation Scatter
    vec3 p01 = mix(aPosSpark, aPosPortrait, uStage1);
    vec3 p12 = mix(p01, aPosBrain, uStage2);
    vec3 pos = mix(p12, aPosScatter, uStage3);

    // Subtle organic swirl impulse mid-transition so particles stream cinematically
    float trans1 = sin(uStage1 * 3.14159265);
    float trans2 = sin(uStage2 * 3.14159265);
    float trans3 = sin(uStage3 * 3.14159265);
    float swirlAmt = (trans1 * 0.36 + trans2 * 0.44 + trans3 * 0.85) * (0.4 + 0.6 * fract(seed * 7.13));

    float angle = swirlAmt * (0.85 + sin(seed * 6.2831 + uTime * 0.6) * 0.3);
    float ca = cos(angle);
    float sa = sin(angle);
    pos.xz = mat2(ca, -sa, sa, ca) * pos.xz;

    // Entry breathing singularity motion + very subtle living drift (kept tight on Portrait & Brain for crisp anatomy)
    float breath = 1.0 + uEntryBreath * sin(uTime * 1.15 + seed * 6.2831) * 0.08;
    pos *= breath;

    float portraitWeight = uStage1 * (1.0 - uStage2);
    float brainWeight = uStage2 * (1.0 - uStage3);

    float driftScale = mix(0.022, 0.016, portraitWeight) + brainWeight * 0.012 + uStage3 * 0.14;
    vec3 curl = vec3(
      sin(uTime * 0.8 + pos.y * 1.9 + seed * 6.2831),
      cos(uTime * 0.7 + pos.x * 1.7 + seed * 12.566),
      sin(uTime * 0.6 + pos.z * 1.8 + seed * 9.424)
    ) * driftScale;
    pos += curl;

    // Gentle sculptural 3/4 presentation rotation during Portrait & Brain stages
    float portraitRot = portraitWeight * sin(uTime * 0.32) * 0.24;
    float brainRot = brainWeight * (0.42 + sin(uTime * 0.26) * 0.28);
    float sculptRot = portraitRot + brainRot;
    float rc = cos(sculptRot);
    float rs = sin(sculptRot);
    pos.xz = mat2(rc, -rs, rs, rc) * pos.xz;

    // Travelling electric-blue synaptic pulse waves rippling through the 3D brain volume
    float radialWave = sin(length(aPosBrain) * 3.8 - uTime * 3.2);
    float cortexWave = sin(aPosBrain.z * 2.9 - uTime * 2.5 + aPosBrain.x * 1.1);
    float helixWave = sin(aPosBrain.x * 4.4 + aPosBrain.y * 3.2 - uTime * 3.9 + seed * 2.2);
    float pulse1 = pow(max(0.0, radialWave), 4.0);
    float pulse2 = pow(max(0.0, cortexWave), 5.0);
    float pulse3 = pow(max(0.0, helixWave), 6.0);
    float synapse = clamp((pulse1 * 0.72 + pulse2 * 0.75 + pulse3 * 0.65) * (0.45 + 0.55 * neuralWeight), 0.0, 1.0);
    vSynapse = synapse * brainWeight;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depth = max(1.8, -mvPosition.z);
    float baseSize = mix(10.8, 12.4, portraitWeight + brainWeight);
    float scatterScale = mix(1.0, 0.82, uStage3);
    float synapseBoost = 1.0 + vSynapse * 0.34;
    gl_PointSize = clamp((baseSize * sizeMul * scatterScale * synapseBoost * uPixelRatio) / depth, 1.15, 15.5);

    // Stage-aware lighting & electric-blue accent blending:
    // - Portrait: anatomical depth brightness shading + faint electric-blue silhouette rim glow
    // - Brain: cortical gyri/sulci relief + travelling electric-blue synaptic waves
    float portraitBright = mix(0.36, 1.08, portraitShade);
    float brainBright = mix(0.46, 1.04, brainCrest) + vSynapse * 0.38;
    float baseBright = 1.0;
    baseBright = mix(baseBright, portraitBright, portraitWeight);
    baseBright = mix(baseBright, brainBright, brainWeight);
    vBrightness = baseBright;

    float portraitBlue = portraitRim * 0.72;
    float brainBlue = clamp(neuralWeight * 0.24 + vSynapse * 0.95, 0.0, 1.0);
    vBlueMix = clamp(portraitWeight * portraitBlue + brainWeight * brainBlue, 0.0, 1.0);

    // Subtle twinkle & stage opacity balance
    float twinkle = 0.82 + 0.18 * sin(uTime * 1.6 + seed * 31.415);
    vAlpha = twinkle * clamp(1.12 - uStage3 * 0.22, 0.38, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying float vBlueMix;
  varying float vBrightness;
  varying float vAlpha;
  varying float vSynapse;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp precision star bokeh with tight hot core
    float softHalo = smoothstep(0.5, 0.09, d);
    float hotCore = smoothstep(0.22, 0.0, d);

    vec3 warmWhite = vec3(0.96, 0.98, 1.0);
    vec3 electricBlue = vec3(0.231, 0.510, 0.965);   // #3b82f6
    vec3 skyBlue = vec3(0.376, 0.647, 0.980);        // #60a5fa

    vec3 blueAccent = mix(electricBlue, skyBlue, clamp(hotCore * 0.6 + vSynapse * 0.5, 0.0, 1.0));
    vec3 color = mix(warmWhite, blueAccent, vBlueMix);
    color = mix(color, vec3(1.0), hotCore * (0.48 + vSynapse * 0.28));
    color *= vBrightness;

    float alpha = (softHalo * 0.62 + hotCore * 0.56) * vAlpha * uOpacity;
    gl_FragColor = vec4(color, alpha);
  }
`;

/**
 * Computes anatomical 3D portrait bust coordinates + depth/rim shading for a single particle.
 * Features sculpted cranium proportions, tapered jawline & chin, subtle brow ridge,
 * recessed eye sockets, defined nose bridge, cheekbones, and soft organic neck-to-trapezius slope.
 */
function sampleAnatomicalPortrait(rand) {
  const bucket = rand();

  // 1. Sculpted Head & Facial Planes (52%)
  if (bucket < 0.52) {
    // Bias theta slightly toward front hemisphere (+Z, theta near PI/2) for crisp facial relief
    let theta;
    if (rand() < 0.64) {
      // Front face arc (-0.25 PI to 1.25 PI centered on PI/2)
      theta = Math.PI * 0.5 + (rand() - 0.5) * Math.PI * 1.15;
    } else {
      theta = rand() * Math.PI * 2;
    }

    const u = rand();
    const cosPhi = 1 - 2 * u; // +1 crown, -1 chin/jaw base
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));

    const nx = sinPhi * Math.cos(theta);
    const ny = cosPhi;
    const nz = sinPhi * Math.sin(theta);

    // Base realistic human cranium dimensions (taller than wide, deeper front-to-back)
    let rx = 0.82;
    let ry = 1.06;
    let rz = 0.94;

    // Wider parietal cranium toward upper-rear, narrower temples
    if (ny > 0.15) {
      const upper = (ny - 0.15) / 0.85;
      rx *= 1.0 + upper * 0.09 * (nz < 0 ? 1.15 : 0.65);
      rz *= 1.0 + upper * 0.06;
    }

    // Tapered jawline & sculpted chin below cheekbones (ny < -0.1)
    if (ny < -0.1) {
      const lower = Math.min(1, (-0.1 - ny) / 0.9);
      const jawTaper = 1.0 - lower * 0.42;
      rx *= jawTaper;
      // Keep chin subtly projecting forward (+Z) while under-jaw tucks cleanly at rear
      rz *= nz > 0 ? 1.0 - lower * 0.18 : 1.0 - lower * 0.38;
    }

    // Facial feature coordinates (front hemisphere only, nz > 0)
    const frontMask = Math.max(0, nz);
    const angFromCenter = Math.atan2(nx, Math.max(0.001, nz)); // 0 at center nose line

    // Pronounced brow ridge (supraorbital arch)
    const brow =
      frontMask *
      Math.exp(-Math.pow((ny - 0.23) / 0.1, 2)) *
      Math.exp(-Math.pow(angFromCenter / 0.64, 2)) *
      0.105;

    // Deeply sculpted bilateral eye sockets (orbital cavities)
    const leftEye =
      Math.exp(-Math.pow((angFromCenter - 0.34) / 0.16, 2)) *
      Math.exp(-Math.pow((ny - 0.09) / 0.11, 2));
    const rightEye =
      Math.exp(-Math.pow((angFromCenter + 0.34) / 0.16, 2)) *
      Math.exp(-Math.pow((ny - 0.09) / 0.11, 2));
    const eyeRecess = frontMask * (leftEye + rightEye) * 0.195;

    // Defined nose bridge & sculpted nasal tip
    const noseBridge =
      frontMask *
      Math.exp(-Math.pow(angFromCenter / 0.105, 2)) *
      Math.exp(-Math.pow((ny - 0.01) / 0.18, 2)) *
      0.195;
    const noseTip =
      frontMask *
      Math.exp(-Math.pow(angFromCenter / 0.135, 2)) *
      Math.exp(-Math.pow((ny + 0.12) / 0.085, 2)) *
      0.235;

    // Cheekbones (zygomatic arches) + subtle sub-malar hollow
    const cheeks =
      frontMask *
      (Math.exp(-Math.pow((Math.abs(angFromCenter) - 0.5) / 0.2, 2)) *
        Math.exp(-Math.pow((ny + 0.05) / 0.15, 2))) *
      0.115;
    const cheekHollow =
      frontMask *
      (Math.exp(-Math.pow((Math.abs(angFromCenter) - 0.43) / 0.17, 2)) *
        Math.exp(-Math.pow((ny + 0.29) / 0.14, 2))) *
      0.065;

    // Sculpted lips + defined chin prominence
    const lips =
      frontMask *
      Math.exp(-Math.pow(angFromCenter / 0.24, 2)) *
      Math.exp(-Math.pow((ny + 0.35) / 0.06, 2)) *
      0.095;
    const chin =
      frontMask *
      Math.exp(-Math.pow(angFromCenter / 0.23, 2)) *
      Math.exp(-Math.pow((ny + 0.66) / 0.14, 2)) *
      0.12;

    // Subtle organic hair/crown texture on upper head so silhouette feels human
    const crownHair =
      ny > 0.34
        ? (0.032 + 0.036 * Math.sin(angFromCenter * 5.0 + ny * 9.0)) * ((ny - 0.34) / 0.66)
        : 0;

    const shell = 0.968 + rand() * 0.04 + crownHair;
    const zRelief = brow + noseBridge + noseTip + cheeks + lips + chin - eyeRecess - cheekHollow;

    const px = nx * (rx + cheeks * 0.48) * shell;
    const py = 0.98 + ny * ry * shell;
    const pz = nz * rz * shell + zRelief;

    // High-contrast sculptural studio lighting: key-lit brow, nose, cheeks, lips, chin; shadowed eye sockets
    const keyDot = Math.max(0, nx * 0.24 + ny * 0.36 + nz * 0.9);
    const featureLift = (brow + noseBridge + noseTip + cheeks + lips + chin) * 1.95;
    const socketShadow = eyeRecess * 3.1 + cheekHollow * 1.4;
    const shade = Math.max(
      0.14,
      Math.min(1.22, 0.26 + keyDot * 0.72 + featureLift - socketShadow)
    );
    // Faint electric-blue rim glow tracing head contour silhouette
    const rim = Math.pow(1.0 - Math.min(1.0, Math.abs(nz)), 2.4) * (ny > -0.8 ? 0.95 : 0.35);

    return { x: px, y: py, z: pz, shade, rim };
  }

  // 2. Continuous Organic Neck Column (12%) — smoothly meets trapezius with zero step/lip
  if (bucket < 0.64) {
    const theta = rand() * Math.PI * 2;
    const h = rand(); // 0 bottom (merges inside trapezius at y = -0.52) -> 1 top (under jaw at y = +0.16)
    const gentleBaseFlare = Math.pow(1.0 - h, 2.8) * 0.09;
    const rx = 0.35 + gentleBaseFlare + (rand() - 0.5) * 0.022;
    const rz = 0.34 + gentleBaseFlare * 0.7 + (rand() - 0.5) * 0.022;
    const px = Math.cos(theta) * rx;
    const py = -0.52 + h * 0.68;
    const pz = Math.sin(theta) * rz - 0.14 + h * 0.08;

    const nz = Math.sin(theta);
    // Subtle sternocleidomastoid shadow under jaw
    const jawShadow = h > 0.72 ? (h - 0.72) * 0.45 : 0;
    const shade = Math.max(0.2, Math.min(0.88, 0.26 + Math.max(0, nz) * 0.54 - jawShadow));
    const rim = Math.pow(1.0 - Math.abs(nz), 2.5) * 0.78;
    return { x: px, y: py, z: pz, shade, rim };
  }

  // 3. Seamless Trapezius Slope, Clavicles & Upper Torso Silhouette (36%)
  {
    const t = rand(); // 0 seamlessly attached at neck base -> 1 lower chest feathering
    const theta = rand() * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Smooth continuous S-curve from neck radius (0.38) out to broad rounded shoulders (~2.15)
    const shoulderSpread = 1.0 - Math.exp(-t * 3.8);
    const smoothT = t * t * (3 - 2 * t);
    const deltoidRound = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.55);
    const widthX = (0.38 + shoulderSpread * 1.72 + deltoidRound * 0.12) * (0.96 + rand() * 0.05);
    const depthZ = (0.35 + shoulderSpread * 0.52) * (0.96 + rand() * 0.05);

    // Trapezius drops smoothly ONLY as width expands (zero vertical disconnect at neck base)
    const trapDrop = Math.pow(Math.abs(cosT), 1.35) * (0.42 * shoulderSpread);
    const clavicleLift =
      sinT > 0.25 ? Math.exp(-Math.pow((t - 0.24) / 0.12, 2)) * Math.abs(cosT) * 0.09 : 0;

    const px = cosT * widthX;
    const py = -0.44 - smoothT * 1.92 - trapDrop + clavicleLift;
    const pz = sinT * depthZ - 0.15 + (sinT > 0 ? (1 - Math.abs(cosT)) * 0.14 : 0);

    // Softly feather torso brightness near the bottom edge so the bust floats cleanly in space
    const bottomFade = 1.0 - Math.max(0, (t - 0.6) / 0.4) * 0.76;
    const frontLight = 0.28 + Math.max(0, sinT) * 0.58 + clavicleLift * 2.2;
    const shade = Math.max(0.12, Math.min(0.98, frontLight * bottomFade));
    const rim = Math.pow(1.0 - Math.abs(sinT), 2.3) * bottomFade * 0.88;

    return { x: px, y: py, z: pz, shade, rim };
  }
}

/**
 * Computes anatomical 3D cerebral cortex + cerebellum + neural core coordinates.
 * Features narrow realistic longitudinal fissure, asymmetrical rounded ovoid cerebral lobes
 * (frontal, parietal, temporal, occipital + cerebellum underneath), and multi-frequency
 * 3D gyri/sulci folding relief.
 */
function sampleAnatomicalBrain(rand) {
  const zone = rand();

  // 1. Dual Cerebral Hemispheres with narrow longitudinal fissure & multi-frequency gyri/sulci (76%)
  if (zone < 0.76) {
    const side = rand() > 0.5 ? 1 : -1;
    const theta = rand() * Math.PI * 2;
    const cosPhi = 1 - 2 * rand();
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));

    // Start on unit sphere for one hemisphere, then sculpt anatomical lobes
    const ux = sinPhi * Math.cos(theta);
    const uy = cosPhi;
    const uz = sinPhi * Math.sin(theta);

    // Subtle organic left/right asymmetry (±3.5%)
    const asym = side > 0 ? 1.02 : 0.985;

    // Rounded ovoid cerebral profile: wider parietal/occipital rear, gently tapered frontal pole
    const frontTaper = uz > 0 ? 1.0 - uz * 0.18 : 1.0 + (-uz) * 0.08;
    const topDome = uy > 0 ? 1.0 - Math.pow(uy, 2) * 0.08 : 1.0;

    let lx = ux * 0.96 * frontTaper * asym;
    let ly = uy * 1.04 * topDome;
    let lz = uz * 1.48 * asym;

    // Flatten medial wall cleanly so left & right hemispheres sit close with a NARROW realistic longitudinal fissure
    const isMedial = lx * side < 0;
    if (isMedial) {
      lx *= 0.18;
    }

    // Sculpt distinct temporal lobe bulge on lower lateral sides + Sylvian lateral fissure tuck
    const lateralMask = Math.max(0, ux * side);
    const temporalBulge =
      lateralMask *
      Math.exp(-Math.pow((uy + 0.34) / 0.34, 2)) *
      Math.exp(-Math.pow((uz - 0.08) / 0.65, 2)) *
      0.24;
    const sylvianGroove =
      lateralMask *
      Math.exp(-Math.pow((uy + 0.08 - uz * 0.22) / 0.11, 2)) *
      Math.exp(-Math.pow((uz - 0.12) / 0.72, 2)) *
      0.13;

    // Slight ventral base flattening above cerebellum
    if (ly < -0.28) {
      ly = -0.28 + (ly + 0.28) * 0.68;
    }

    // Multi-frequency 3D gyri/sulci cortical folding waves (domain-warped ridges)
    const wx = lx * 4.6 + Math.sin(lz * 3.1 + ly * 2.4) * 0.55;
    const wy = ly * 4.8 + Math.cos(lx * 3.4 - lz * 2.7) * 0.55;
    const wz = lz * 4.2 + Math.sin(ly * 3.3 + lx * 2.9) * 0.55;

    const fold1 = Math.sin(wx * 1.45 + wz * 1.15) * Math.cos(wy * 1.35 - wz * 0.95);
    const fold2 = Math.sin(wx * 2.65 - wy * 2.15 + wz * 1.75) * 0.55;
    const fold3 = Math.cos(wz * 3.6 + wx * 2.2 - wy * 2.8) * 0.28;
    const combinedFold = (fold1 + fold2 + fold3) / 1.83; // ~ -1..1

    // Damp folding slightly inside the tight medial fissure so hemispheres don't collide noisily
    const foldAmp = isMedial ? 0.04 : 0.135;
    const radialDisp = 1.0 + combinedFold * foldAmp + temporalBulge - sylvianGroove;

    // Subtle curved midline offset -> narrow ~0.08–0.12 longitudinal fissure instead of a wide gap
    const fissureCurve = Math.sin(lz * 1.2) * 0.025;
    const shell = (0.93 + rand() * 0.08) * radialDisp;

    const px = lx * shell + side * 0.105 + fissureCurve;
    const py = ly * shell + 0.24;
    const pz = lz * shell;

    const rawCrest = Math.max(0.18, Math.min(1.0, 0.56 + combinedFold * 0.42 - sylvianGroove * 2.2));
    const crest = isMedial ? rawCrest * 0.28 : rawCrest;
    return { x: px, y: py, z: pz, crest, neuralWeight: 0.42 + Math.max(0, combinedFold) * 0.45 };
  }

  // 2. Striated Cerebellum tucked neatly underneath occipital lobes + brainstem taper (14%)
  if (zone < 0.9) {
    if (rand() < 0.8) {
      const side = rand() > 0.5 ? 1 : -1;
      const theta = rand() * Math.PI * 2;
      const cosPhi = 1 - 2 * rand();
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));

      // Characteristic fine horizontal cerebellar folia ridges
      const folia = Math.sin(cosPhi * 24.0) * 0.032;
      const r = 0.46 + rand() * 0.06 + folia;

      const px = side * 0.36 + sinPhi * Math.cos(theta) * r * 1.06;
      const py = -0.68 + cosPhi * r * 0.68;
      const pz = -0.78 + sinPhi * Math.sin(theta) * r * 0.84;

      const crest = Math.max(0.28, Math.min(0.92, 0.58 + folia * 7.5));
      return { x: px, y: py, z: pz, crest, neuralWeight: 0.5 };
    } else {
      // Subtle tapered brainstem descending beneath cerebellum
      const theta = rand() * Math.PI * 2;
      const h = rand();
      const rad = 0.16 + h * 0.11;
      const px = Math.cos(theta) * rad;
      const py = -1.22 + h * 0.58;
      const pz = -0.34 - h * 0.14 + Math.sin(theta) * rad;
      return { x: px, y: py, z: pz, crest: 0.52 + h * 0.22, neuralWeight: 0.72 };
    }
  }

  // 3. Internal Corpus Callosum & Synaptic Neural Core Pathways (10%)
  {
    const branch = Math.floor(rand() * 16);
    const t = rand();
    const bAngle = (branch / 16) * Math.PI * 2;
    const spread = 0.1 + t * 1.05;
    const archY = Math.sin(t * Math.PI) * 0.54 + 0.02;
    const px = Math.cos(bAngle) * spread * 0.72 + (rand() - 0.5) * 0.1;
    const py = archY + (rand() - 0.5) * 0.12;
    const pz = Math.sin(bAngle) * spread * 1.15 + (rand() - 0.5) * 0.1;
    return { x: px, y: py, z: pz, crest: 0.85, neuralWeight: 1.0 };
  }
}

/**
 * Generates the 4 deterministic Float32Array morph attribute buffers + per-particle shading metadata:
 * 1. aPosSpark    - dense glowing singularity sphere + wispy micro-halo
 * 2. aPosPortrait - sculpted 3D anatomical bust profile with facial features & organic trapezius slope
 * 3. aPosBrain    - asymmetrical ovoid 3D cerebral hemispheres with narrow fissure, gyri/sulci & cerebellum
 * 4. aPosScatter  - cosmic expansion toward the Phase 1 constellation hub positions
 */
function buildIntroParticleBuffers(count) {
  const rand = createSeededRandom(202604);
  const aPosSpark = new Float32Array(count * 3);
  const aPosPortrait = new Float32Array(count * 3);
  const aPosBrain = new Float32Array(count * 3);
  const aPosScatter = new Float32Array(count * 3);
  const aMeta = new Float32Array(count * 3);
  const aShading = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const seed = rand();
    const sizeMul = 0.52 + Math.pow(rand(), 1.65) * 1.28;

    // 1. SPARK SINGULARITY
    {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const isHalo = rand() > 0.72;
      const r = isHalo ? 0.55 + Math.pow(rand(), 1.4) * 2.15 : Math.pow(rand(), 2.2) * 0.58;
      aPosSpark[i3] = r * Math.sin(phi) * Math.cos(theta);
      aPosSpark[i3 + 1] = r * Math.sin(phi) * Math.sin(theta) * (isHalo ? 0.88 : 1.0);
      aPosSpark[i3 + 2] = r * Math.cos(phi) * (isHalo ? 0.85 : 1.0);
    }

    // 2. SCULPTED ANATOMICAL PORTRAIT BUST
    const portrait = sampleAnatomicalPortrait(rand);
    aPosPortrait[i3] = portrait.x;
    aPosPortrait[i3 + 1] = portrait.y;
    aPosPortrait[i3 + 2] = portrait.z;

    // 3. ANATOMICAL 3D BRAIN WITH GYRI/SULCI & SYNAPTIC CORE
    const brain = sampleAnatomicalBrain(rand);
    aPosBrain[i3] = brain.x;
    aPosBrain[i3 + 1] = brain.y;
    aPosBrain[i3 + 2] = brain.z;

    // 4. CONSTELLATION SCATTER
    {
      if (rand() < 0.68 && SCATTER_HUB_CENTERS.length > 0) {
        const hub = SCATTER_HUB_CENTERS[i % SCATTER_HUB_CENTERS.length];
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 0.3 + Math.pow(rand(), 1.2) * 3.1;
        aPosScatter[i3] = hub[0] + r * Math.sin(phi) * Math.cos(theta);
        aPosScatter[i3 + 1] = hub[1] + r * Math.sin(phi) * Math.sin(theta);
        aPosScatter[i3 + 2] = hub[2] + r * Math.cos(phi) * 0.9;
      } else {
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 6.0 + rand() * 15.0;
        aPosScatter[i3] = r * Math.sin(phi) * Math.cos(theta) * 1.2;
        aPosScatter[i3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.85;
        aPosScatter[i3 + 2] = r * Math.cos(phi) * 0.7 - 2.0;
      }
    }

    aMeta[i3] = seed;
    aMeta[i3 + 1] = sizeMul;
    aMeta[i3 + 2] = brain.neuralWeight;

    aShading[i3] = portrait.shade;
    aShading[i3 + 1] = portrait.rim;
    aShading[i3 + 2] = brain.crest;
  }

  return { aPosSpark, aPosPortrait, aPosBrain, aPosScatter, aMeta, aShading };
}

/**
 * Optionally parses a dropped-in `/assets/portrait-points.json` file (either flat `[x,y,z,...]`
 * or array of `[x,y,z]` / `{x,y,z}` entries) and resamples it to fit `count` particles.
 */
function resamplePortraitPoints(raw, count) {
  let triplets = null;

  if (Array.isArray(raw) && raw.length >= 3) {
    if (typeof raw[0] === 'number') {
      triplets = raw;
    } else if (Array.isArray(raw[0])) {
      triplets = [];
      for (let i = 0; i < raw.length; i++) {
        const p = raw[i];
        if (p && p.length >= 3) {
          triplets.push(Number(p[0]) || 0, Number(p[1]) || 0, Number(p[2]) || 0);
        }
      }
    } else if (typeof raw[0] === 'object' && raw[0] !== null) {
      triplets = [];
      for (let i = 0; i < raw.length; i++) {
        const p = raw[i];
        triplets.push(Number(p.x) || 0, Number(p.y) || 0, Number(p.z) || 0);
      }
    }
  } else if (raw && typeof raw === 'object' && Array.isArray(raw.points)) {
    return resamplePortraitPoints(raw.points, count);
  }

  if (!triplets || triplets.length < 3) return null;

  const sourceCount = Math.floor(triplets.length / 3);
  if (sourceCount === 0) return null;

  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const srcIdx = (i % sourceCount) * 3;
    out[i * 3] = triplets[srcIdx];
    out[i * 3 + 1] = triplets[srcIdx + 1];
    out[i * 3 + 2] = triplets[srcIdx + 2];
  }
  return out;
}

export default function IntroParticles({ appPhase, introTimelineRef }) {
  const { gl } = useThree();
  const pointsRef = useRef(null);
  const materialRef = useRef(null);
  const geometryRef = useRef(null);

  const particleCount = useMemo(() => {
    if (typeof window === 'undefined') return 16000;
    return window.innerWidth < 768 ? 7000 : 16000;
  }, []);

  const buffers = useMemo(() => buildIntroParticleBuffers(particleCount), [particleCount]);

  // Optional async `/assets/portrait-points.json` override loader (zero 404 console errors when absent)
// Load `/assets/portrait-points.json` directly from public/assets/
  useEffect(() => {
    let cancelled = false;

    const loadOptionalPortrait = async () => {
      try {
        const response = await fetch('/assets/portrait-points.json');
        if (!response.ok || cancelled) return;
        const json = await response.json();
        const resampled = resamplePortraitPoints(json, particleCount);

        if (resampled && !cancelled && geometryRef.current) {
          const posAttr = geometryRef.current.getAttribute('aPosPortrait');
          const shadeAttr = geometryRef.current.getAttribute('aShading');

          if (posAttr) {
            posAttr.array.set(resampled);
            posAttr.needsUpdate = true;
          }

          // Map real Z-depth into portrait brightness so nose, brow, and cheekbones pop
          if (shadeAttr) {
            let minZ = Infinity;
            let maxZ = -Infinity;
            for (let i = 0; i < particleCount; i++) {
              const z = resampled[i * 3 + 2];
              if (z < minZ) minZ = z;
              if (z > maxZ) maxZ = z;
            }
            const spanZ = Math.max(0.001, maxZ - minZ);
            for (let i = 0; i < particleCount; i++) {
              const zNorm = (resampled[i * 3 + 2] - minZ) / spanZ;
              shadeAttr.array[i * 3] = 0.28 + zNorm * 0.92;
              shadeAttr.array[i * 3 + 1] = (1.0 - zNorm) * 0.45;
            }
            shadeAttr.needsUpdate = true;
          }

          console.log('[IntroParticles] Loaded custom 3D portrait:', resampled.length / 3, 'points');
        }
      } catch (err) {
        console.warn('[IntroParticles] Using procedural bust:', err);
      }
    };

    void loadOptionalPortrait();
    return () => {
      cancelled = true;
    };
  }, [particleCount]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStage1: { value: 0 },
      uStage2: { value: 0 },
      uStage3: { value: 0 },
      uOpacity: { value: 0.62 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uEntryBreath: { value: 1.0 },
    }),
    [gl]
  );

  useFrame((state) => {
    const mat = materialRef.current;
    const pts = pointsRef.current;
    if (!mat || !pts) return;

    const elapsed = state.clock.elapsedTime;
    mat.uniforms.uTime.value = elapsed;
    mat.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);

    if (appPhase === 'entry') {
      pts.visible = true;
      mat.uniforms.uStage1.value = 0;
      mat.uniforms.uStage2.value = 0;
      mat.uniforms.uStage3.value = 0;
      mat.uniforms.uEntryBreath.value = 1.0;
      mat.uniforms.uOpacity.value = 0.54 + Math.sin(elapsed * 0.9) * 0.08;
      return;
    }

    if (appPhase === 'intro') {
      const timeline = introTimelineRef.current;
      const op = timeline ? timeline.particleOpacity : 0;
      pts.visible = op > 0.004;
      if (!pts.visible) return;

      mat.uniforms.uStage1.value = timeline.stage1;
      mat.uniforms.uStage2.value = timeline.stage2;
      mat.uniforms.uStage3.value = timeline.stage3;
      mat.uniforms.uEntryBreath.value = 0.12;
      mat.uniforms.uOpacity.value = op * 0.96;
      return;
    }

    // Hidden cleanly once in interactive constellation mode
    pts.visible = false;
  });

  if (appPhase === 'interactive') return null;

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        {/* position mirrors aPosSpark so Three.js bounding/draw count is initialized properly */}
        <bufferAttribute attach="attributes-position" args={[buffers.aPosSpark, 3]} />
        <bufferAttribute attach="attributes-aPosSpark" args={[buffers.aPosSpark, 3]} />
        <bufferAttribute attach="attributes-aPosPortrait" args={[buffers.aPosPortrait, 3]} />
        <bufferAttribute attach="attributes-aPosBrain" args={[buffers.aPosBrain, 3]} />
        <bufferAttribute attach="attributes-aPosScatter" args={[buffers.aPosScatter, 3]} />
        <bufferAttribute attach="attributes-aMeta" args={[buffers.aMeta, 3]} />
        <bufferAttribute attach="attributes-aShading" args={[buffers.aShading, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
