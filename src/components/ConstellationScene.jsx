import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import {
  ALL_NODES,
  HUBS,
  HUB_EDGES,
  VISITOR_NODE,
  getNodeById,
  getRelatedNodeIds,
} from '../data/portfolio';
import { usePortfolioStore } from '../store/usePortfolioStore';
import {
  OVERVIEW_CAMERA,
  computeCameraFraming,
  computeParabolicArcPoints,
  createSeededRandom,
  generateBustPointCloudData,
} from '../utils/constellationMath';
import { audioEngine } from '../utils/audioEngine';
import { Sparkles } from 'lucide-react';
import {
  MORPH_CHIME_TIMES,
  YOU_SECONDARY_SPARK_OFFSET,
  evaluateIntroTimeline,
  getActiveSubtitle,
} from '../data/introScript';
import IntroParticles from './IntroParticles';

function getIntroStartOffsetSeconds() {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = new URLSearchParams(window.location.search).get('introStart');
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.min(64.2, parsed) : 0;
  } catch {
    return 0;
  }
}

const COLOR_WHITE = new THREE.Color('#ffffff');
const COLOR_DIM_WIRE = new THREE.Color('#cbd5e1');
const COLOR_BLUE = new THREE.Color('#3b82f6');
const COLOR_BLUE_LIGHT = new THREE.Color('#60a5fa');
const COLOR_EDGE_IDLE = new THREE.Color('#64748b');

function detectSoftwareWebGL() {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createStarGlowTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  gradient.addColorStop(0.14, 'rgba(255, 255, 255, 0.92)');
  gradient.addColorStop(0.32, 'rgba(220, 236, 255, 0.42)');
  gradient.addColorStop(0.62, 'rgba(180, 210, 255, 0.10)');
  gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSharpSatelliteGlowTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  gradient.addColorStop(0.11, 'rgba(255, 255, 255, 0.96)');
  gradient.addColorStop(0.24, 'rgba(218, 236, 255, 0.36)');
  gradient.addColorStop(0.48, 'rgba(175, 210, 255, 0.07)');
  gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSoftBokehTexture() {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.45, 'rgba(210, 224, 245, 0.28)');
  gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Software-WebGL frame pacer: renders on demand and paces gentle animation ticks via WebGL sync fences
 * so headless Chromium / CPU-rendered WebGL stays responsive and never stalls interactions.
 */
function SoftwareFramePacer({ isSoftwareGl }) {
  const { gl, invalidate } = useThree();
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const introRunId = usePortfolioStore((s) => s.introRunId);
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const hoveredNodeId = usePortfolioStore((s) => s.hoveredNodeId);
  const tuner = usePortfolioStore((s) => s.tuner);

  useEffect(() => {
    invalidate();
  }, [appPhase, introRunId, activeNodeId, hoveredNodeId, tuner, invalidate]);

  useEffect(() => {
    if (!isSoftwareGl) return undefined;
    let alive = true;
    let timerId = 0;

    const scheduleNext = () => {
      if (!alive) return;
      const context = gl.getContext();
      if (context && typeof context.fenceSync === 'function') {
        const sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
        context.flush();
        const poll = () => {
          if (!alive) {
            if (sync) context.deleteSync(sync);
            return;
          }
          const status = sync ? context.getSyncParameter(sync, context.SYNC_STATUS) : 1;
          if (status === context.UNSIGNALED) {
            timerId = window.setTimeout(poll, 8);
          } else {
            if (sync) context.deleteSync(sync);
            timerId = window.setTimeout(() => {
              if (!alive) return;
              invalidate();
              scheduleNext();
            }, 90);
          }
        };
        timerId = window.setTimeout(poll, 8);
      } else {
        timerId = window.setTimeout(() => {
          if (!alive) return;
          invalidate();
          scheduleNext();
        }, 120);
      }
    };

    invalidate();
    scheduleNext();

    return () => {
      alive = false;
      window.clearTimeout(timerId);
    };
  }, [isSoftwareGl, gl, invalidate]);

  return null;
}

/**
 * Projects every 3D constellation node anchor into CSS viewport coordinates each frame,
 * mutating sibling DOM refs directly (zero React re-renders, zero React 19 portal errors).
 */
function ScreenSpaceLabelProjector({ labelRefs }) {
  const { camera, size } = useThree();
  const scratchVec = useMemo(() => new THREE.Vector3(), []);

  const { anchors, anchorById } = useMemo(() => {
    const items = [];
    const byId = new Map();
    const visitorAnchor = {
      id: VISITOR_NODE.id,
      base: VISITOR_NODE.position,
      offsetX: 0.42,
      offsetY: 0.0,
      askOffsetY: 0.72,
      phase: 0,
      floats: false,
    };
    items.push(visitorAnchor);
    byId.set(visitorAnchor.id, visitorAnchor);

    for (const hub of HUBS) {
      const offsetX =
        hub.shape === 'concentric-rings'
          ? 1.06
          : hub.shape === 'dual-rings'
            ? 0.86
            : hub.isCenter
              ? 0.56
              : 0.74;
      const askOffsetY =
        hub.shape === 'concentric-rings'
          ? 1.12
          : hub.shape === 'dual-rings'
            ? 0.88
            : 0.84;
      const phase = (hub.position[0] * 0.7 + hub.position[1] * 0.5) * 1.1;
      const hubAnchor = {
        id: hub.id,
        base: hub.position,
        offsetX,
        offsetY: 0.04,
        askOffsetY,
        phase,
        floats: true,
      };
      items.push(hubAnchor);
      byId.set(hubAnchor.id, hubAnchor);

      if (hub.children?.length) {
        for (const child of hub.children) {
          const childAnchor = {
            id: child.id,
            base: child.position,
            offsetX: 0.28,
            offsetY: 0.05,
            askOffsetY: 0.46,
            phase: 0,
            floats: false,
          };
          items.push(childAnchor);
          byId.set(childAnchor.id, childAnchor);
        }
      }
    }
    return { anchors: items, anchorById: byId };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const halfW = size.width * 0.5;
    const halfH = size.height * 0.5;

    for (let i = 0; i < anchors.length; i++) {
      const anchor = anchors[i];
      const el = labelRefs.current[anchor.id];
      if (!el) continue;

      const floatY = anchor.floats ? Math.sin(t * 0.65 + anchor.phase) * 0.065 : 0;
      scratchVec.set(
        anchor.base[0] + anchor.offsetX,
        anchor.base[1] + anchor.offsetY + floatY,
        anchor.base[2]
      );
      scratchVec.project(camera);

      // Hide behind camera or far out of view
      const inFront = scratchVec.z >= -1 && scratchVec.z <= 1;
      if (!inFront) {
        el.style.visibility = 'hidden';
        continue;
      }

      const sx = (scratchVec.x * halfW + halfW).toFixed(1);
      const sy = (-scratchVec.y * halfH + halfH).toFixed(1);
      el.style.visibility = 'visible';
      el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translateY(-50%)`;
    }

    // Project floating electric-blue "Ask Utkarsh" badge directly above any focused non-center node
    const askEl = labelRefs.current['__ask-utkarsh__'];
    if (askEl) {
      const { activeNodeId, appPhase } = usePortfolioStore.getState();
      const activeAnchor =
        appPhase === 'interactive' && activeNodeId && activeNodeId !== 'utkarsh'
          ? anchorById.get(activeNodeId)
          : null;

      if (!activeAnchor) {
        askEl.style.visibility = 'hidden';
      } else {
        const floatY = activeAnchor.floats
          ? Math.sin(t * 0.65 + activeAnchor.phase) * 0.065
          : 0;
        scratchVec.set(
          activeAnchor.base[0],
          activeAnchor.base[1] + activeAnchor.askOffsetY + floatY,
          activeAnchor.base[2]
        );
        scratchVec.project(camera);
        const inFront = scratchVec.z >= -1 && scratchVec.z <= 1;
        if (!inFront) {
          askEl.style.visibility = 'hidden';
        } else {
          const sx = (scratchVec.x * halfW + halfW).toFixed(1);
          const sy = (-scratchVec.y * halfH + halfH).toFixed(1);
          askEl.style.visibility = 'visible';
          askEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        }
      }
    }
  });

  return null;
}

/**
 * Deep-space stardust & faint out-of-focus bokeh stars matching the obsidian cosmos reference.
 */
function DeepSpaceField({ bokehTexture }) {
  const dustRef = useRef(null);
  const bokehRef = useRef(null);

  const { dustPositions, dustColors } = useMemo(() => {
    const count = 950;
    const rand = createSeededRandom(1337);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const r = 14 + rand() * 34;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = -Math.abs(r * Math.cos(phi)) - 2.5 + (rand() - 0.5) * 18;

      const shade = 0.35 + rand() * 0.55;
      const tintBlue = rand() > 0.8 ? 0.12 : 0;
      colors[i * 3] = Math.min(1, shade - tintBlue * 0.3);
      colors[i * 3 + 1] = Math.min(1, shade);
      colors[i * 3 + 2] = Math.min(1, shade + tintBlue);
    }
    return { dustPositions: positions, dustColors: colors };
  }, []);

  const bokehStars = useMemo(() => {
    const count = 34;
    const rand = createSeededRandom(9001);
    const items = [];
    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * 28;
      const y = (rand() - 0.5) * 15;
      const z = -6 - rand() * 14;
      const scale = 0.28 + rand() * 0.62;
      const opacity = 0.1 + rand() * 0.22;
      const tint = rand() > 0.72 ? '#93c5fd' : '#e2e8f0';
      items.push({ id: i, position: [x, y, z], scale, opacity, tint });
    }
    return items;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    if (dustRef.current) {
      dustRef.current.rotation.y += dt * 0.008;
      dustRef.current.rotation.x += dt * 0.0025;
    }
    if (bokehRef.current) {
      bokehRef.current.rotation.y -= dt * 0.004;
    }
  });

  return (
    <group>
      {/* Subtle monochrome radial atmospheric depth behind the center constellation */}
      {bokehTexture && (
        <sprite position={[0, -0.3, -12]} scale={[26, 18, 1]}>
          <spriteMaterial
            map={bokehTexture}
            color="#1e293b"
            transparent
            opacity={0.18}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      )}

      {/* Fine crisp distant stardust */}
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[dustColors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.075}
          vertexColors
          transparent
          opacity={0.72}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Soft distant bokeh stars matching the reference atmosphere */}
      {bokehTexture && (
        <group ref={bokehRef}>
          {bokehStars.map((star) => (
            <sprite key={star.id} position={star.position} scale={[star.scale, star.scale, 1]}>
              <spriteMaterial
                map={bokehTexture}
                color={star.tint}
                transparent
                opacity={star.opacity}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          ))}
        </group>
      )}
    </group>
  );
}

/**
 * Glowing electric-blue 3D point-cloud head/shoulders bust silhouette
 * that smoothly fades in behind the central Utkarsh Srivastava node when selected.
 */
function UtkarshPointCloudBust({ active, bokehTexture }) {
  const groupRef = useRef(null);
  const materialRef = useRef(null);
  const haloMatRef = useRef(null);
  const opacityRef = useRef(0);

  const { positions, colors } = useMemo(() => {
    const pos = generateBustPointCloudData(2200, 2026);
    const cols = new Float32Array(pos.length);
    for (let i = 0; i < pos.length / 3; i++) {
      const y = pos[i * 3 + 1];
      const t = THREE.MathUtils.clamp((y + 1.8) / 3.6, 0, 1);
      cols[i * 3] = THREE.MathUtils.lerp(0.16, 0.45, t);
      cols[i * 3 + 1] = THREE.MathUtils.lerp(0.42, 0.72, t);
      cols[i * 3 + 2] = THREE.MathUtils.lerp(0.88, 1.0, t);
    }
    return { positions: pos, colors: cols };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const targetOpacity = active ? 0.85 : 0;
    opacityRef.current = THREE.MathUtils.damp(opacityRef.current, targetOpacity, 3.6, dt);

    if (materialRef.current) {
      materialRef.current.opacity = opacityRef.current;
    }
    if (haloMatRef.current) {
      haloMatRef.current.opacity = opacityRef.current * 0.24;
    }
    if (groupRef.current) {
      groupRef.current.visible = opacityRef.current > 0.008;
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.22;
      groupRef.current.position.y = -0.35 + Math.sin(state.clock.elapsedTime * 0.6) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.35, -1.65]} scale={[1.15, 1.15, 1.15]} visible={false}>
      {bokehTexture && (
        <sprite position={[0, 0.2, -0.4]} scale={[5.6, 6.2, 1]}>
          <spriteMaterial
            ref={haloMatRef}
            map={bokehTexture}
            color="#2563eb"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      )}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={materialRef}
          size={0.055}
          vertexColors
          transparent
          opacity={0}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

/**
 * Delicate orbiting micro-particle dust halo directly around the center Utkarsh node.
 */
function CenterParticleHalo({ isFocused, visibilityRef }) {
  const pointsRef = useRef(null);
  const matRef = useRef(null);
  const scratchColor = useMemo(() => new THREE.Color('#ffffff'), []);

  const positions = useMemo(() => {
    const count = 110;
    const rand = createSeededRandom(5512);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 0.25 + Math.pow(rand(), 1.35) * 1.45;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.82;
      arr[i * 3 + 2] = r * Math.cos(phi) * 0.7;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    const vis = visibilityRef ? visibilityRef.current : 1;
    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * 0.09;
      pointsRef.current.rotation.z += dt * 0.025;
    }
    if (matRef.current) {
      scratchColor.copy(isFocused ? COLOR_BLUE_LIGHT : COLOR_WHITE);
      matRef.current.color.lerp(scratchColor, 1 - Math.exp(-5 * dt));
      matRef.current.opacity = 0.72 * vis;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        size={0.035}
        color="#ffffff"
        transparent
        opacity={0.72}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * Ultra-thin curved dotted/dashed constellation arc between two 3D points.
 */
function CurvedConstellationArc({
  start,
  end,
  arcHeight = 0.65,
  active = false,
  subtle = false,
  visibilityRef,
}) {
  const lineMatRef = useRef(null);
  const beadMatRef = useRef(null);
  const targetColor = useMemo(() => new THREE.Color(), []);

  const { lineGeometry, beadGeometry } = useMemo(() => {
    const pts = computeParabolicArcPoints(start, end, arcHeight, 44);
    const flat = new Float32Array(pts.length * 3);
    pts.forEach((p, idx) => {
      flat[idx * 3] = p[0];
      flat[idx * 3 + 1] = p[1];
      flat[idx * 3 + 2] = p[2];
    });
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(flat, 3));

    const beadPts = computeParabolicArcPoints(start, end, arcHeight, 26);
    const beadFlat = new Float32Array(beadPts.length * 3);
    beadPts.forEach((p, idx) => {
      beadFlat[idx * 3] = p[0];
      beadFlat[idx * 3 + 1] = p[1];
      beadFlat[idx * 3 + 2] = p[2];
    });
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(beadFlat, 3));

    return { lineGeometry: lGeo, beadGeometry: bGeo };
  }, [start, end, arcHeight]);

  useEffect(() => {
    return () => {
      lineGeometry.dispose();
      beadGeometry.dispose();
    };
  }, [lineGeometry, beadGeometry]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    const vis = visibilityRef ? visibilityRef.current : 1;
    const lerpFactor = 1 - Math.exp(-5.5 * dt);
    targetColor.copy(active ? COLOR_BLUE_LIGHT : COLOR_EDGE_IDLE);

    if (lineMatRef.current) {
      lineMatRef.current.color.lerp(targetColor, lerpFactor);
      const targetOp = (active ? 0.62 : subtle ? 0.14 : 0.24) * vis;
      lineMatRef.current.opacity = THREE.MathUtils.damp(lineMatRef.current.opacity, targetOp, 6, dt);
    }
    if (beadMatRef.current) {
      beadMatRef.current.color.lerp(active ? COLOR_BLUE_LIGHT : COLOR_DIM_WIRE, lerpFactor);
      const targetOp = (active ? 0.85 : subtle ? 0.2 : 0.35) * vis;
      beadMatRef.current.opacity = THREE.MathUtils.damp(beadMatRef.current.opacity, targetOp, 6, dt);
    }
  });

  return (
    <group>
      <line geometry={lineGeometry}>
        <lineBasicMaterial
          ref={lineMatRef}
          color="#64748b"
          transparent
          opacity={subtle ? 0.14 : 0.24}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </line>
      <points geometry={beadGeometry}>
        <pointsMaterial
          ref={beadMatRef}
          color="#cbd5e1"
          size={0.036}
          transparent
          opacity={subtle ? 0.2 : 0.35}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

/**
 * Animated glowing electric-blue dotted parabolic curve connecting Visitor ("You") -> Center ("Utkarsh Srivastava").
 */
function VisitorConnectionArc({ glowTexture, appPhase, introTimelineRef }) {
  const rootGroupRef = useRef(null);
  const pulseRef = useRef(null);
  const pulse2Ref = useRef(null);
  const starHaloRef = useRef(null);
  const ignitionRingRef = useRef(null);
  const ignitionRingMatRef = useRef(null);
  const lineMatRef = useRef(null);
  const dotsMatRef = useRef(null);
  const haloMatRef = useRef(null);
  const starCoreRef = useRef(null);
  const secondaryGroupRef = useRef(null);
  const secondaryNodeRef = useRef(null);
  const secondaryCoreMatRef = useRef(null);
  const secondaryHaloMatRef = useRef(null);
  const tetherMatRef = useRef(null);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const starScale = usePortfolioStore((s) => s.tuner.starScale);

  const arcPoints = useMemo(
    () => computeParabolicArcPoints(VISITOR_NODE.position, HUBS[0].position, 2.05, 48),
    []
  );

  const { lineGeo, dotsGeo, dotCount, tetherGeo } = useMemo(() => {
    const flat = new Float32Array(arcPoints.length * 3);
    arcPoints.forEach((p, idx) => {
      flat[idx * 3] = p[0];
      flat[idx * 3 + 1] = p[1];
      flat[idx * 3 + 2] = p[2];
    });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(flat, 3));

    const dotPts = computeParabolicArcPoints(VISITOR_NODE.position, HUBS[0].position, 2.05, 34);
    const dotFlat = new Float32Array(dotPts.length * 3);
    dotPts.forEach((p, idx) => {
      dotFlat[idx * 3] = p[0];
      dotFlat[idx * 3 + 1] = p[1];
      dotFlat[idx * 3 + 2] = p[2];
    });
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dotFlat, 3));

    // Delicate luminous tether between "You" and its secondary satellite spark (Step 3: 57.5s - 59.5s)
    const tetherArr = new Float32Array([0, 0, 0, ...YOU_SECONDARY_SPARK_OFFSET]);
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(tetherArr, 3));

    return { lineGeo: lg, dotsGeo: dg, dotCount: dotPts.length, tetherGeo: tg };
  }, [arcPoints]);

  useEffect(() => {
    return () => {
      lineGeo.dispose();
      dotsGeo.dispose();
      tetherGeo.dispose();
    };
  }, [lineGeo, dotsGeo, tetherGeo]);

  useFrame((state) => {
    const timeline = introTimelineRef?.current;
    const isEntry = appPhase === 'entry';
    const isIntro = appPhase === 'intro';

    const ignition = isEntry ? 0 : isIntro ? (timeline?.youIgnition ?? 0) : 1;
    const arcProg = isEntry ? 0 : isIntro ? (timeline?.youArcProgress ?? 0) : 1;
    const secondaryProg = isIntro ? (timeline?.youSecondarySpark ?? 0) : 0;

    if (rootGroupRef.current) {
      rootGroupRef.current.visible = ignition > 0.004;
    }
    if (ignition <= 0.004) return;

    // Progressively draw the parabolic arc from "You" -> "Utkarsh Srivastava" during 59.5s - 62.0s
    if (arcProg >= 0.999) {
      lineGeo.setDrawRange(0, arcPoints.length);
      dotsGeo.setDrawRange(0, dotCount);
    } else {
      lineGeo.setDrawRange(0, Math.max(0, Math.floor(arcProg * arcPoints.length)));
      dotsGeo.setDrawRange(0, Math.max(0, Math.floor(arcProg * dotCount)));
    }

    if (lineMatRef.current) {
      lineMatRef.current.opacity = 0.58 * Math.min(1, arcProg * 1.4);
    }
    if (dotsMatRef.current) {
      dotsMatRef.current.opacity = 0.95 * Math.min(1, arcProg * 1.4);
    }
    if (haloMatRef.current) {
      haloMatRef.current.opacity = 0.94 * ignition;
    }
    if (starCoreRef.current) {
      const sCore = 0.4 + 0.6 * ignition;
      starCoreRef.current.scale.setScalar(sCore);
    }

    // Step 1 (53.0s - 55.5s): Expanding radial ignition pulse ring as "You" awakens
    if (ignitionRingRef.current && ignitionRingMatRef.current) {
      const burst = isIntro && ignition > 0.02 && ignition < 0.99 ? Math.sin(ignition * Math.PI) : 0;
      ignitionRingRef.current.visible = burst > 0.01;
      if (burst > 0.01) {
        const ringScale = (1.6 + ignition * 3.4) * starScale;
        ignitionRingRef.current.scale.set(ringScale, ringScale, 1);
        ignitionRingMatRef.current.opacity = burst * 0.72;
      }
    }

    // Step 3 (56.5s - 58.8s): Secondary electric-blue satellite spark + tether emerging up-right from "You"
    // Smoothly fades out via timeline.youSecondaryFade as camera pulls back to full overview (58.8s - 60.6s)
    if (secondaryGroupRef.current) {
      const fadeOut = timeline?.youSecondaryFade ?? 1;
      const vis = secondaryProg * fadeOut;
      secondaryGroupRef.current.visible = isIntro && vis > 0.008;
      if (secondaryGroupRef.current.visible) {
        const ox = YOU_SECONDARY_SPARK_OFFSET[0] * secondaryProg;
        const oy = YOU_SECONDARY_SPARK_OFFSET[1] * secondaryProg;
        const oz = YOU_SECONDARY_SPARK_OFFSET[2] * secondaryProg;
        const posAttr = tetherGeo.getAttribute('position');
        posAttr.setXYZ(1, ox, oy, oz);
        posAttr.needsUpdate = true;
        if (secondaryNodeRef.current) {
          secondaryNodeRef.current.position.set(ox, oy, oz);
          const s = (0.35 + 0.65 * secondaryProg) * starScale;
          secondaryNodeRef.current.scale.setScalar(s);
        }
        if (tetherMatRef.current) {
          tetherMatRef.current.opacity = 0.62 * vis;
        }
        if (secondaryCoreMatRef.current) {
          secondaryCoreMatRef.current.opacity = vis;
        }
        if (secondaryHaloMatRef.current) {
          secondaryHaloMatRef.current.opacity = 0.88 * vis;
        }
      }
    }

    const placeOnArc = (ref, progress) => {
      if (!ref.current) return;
      const clamped = Math.max(0, Math.min(1, progress));
      const fIdx = clamped * (arcPoints.length - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(arcPoints.length - 1, i0 + 1);
      const frac = fIdx - i0;
      const p0 = arcPoints[i0];
      const p1 = arcPoints[i1];
      ref.current.position.set(
        p0[0] + (p1[0] - p0[0]) * frac,
        p0[1] + (p1[1] - p0[1]) * frac,
        p0[2] + (p1[2] - p0[2]) * frac
      );
    };

    if (isIntro && arcProg < 0.995) {
      // Lead energy comet rides the drawing tip of the parabolic arc
      if (pulseRef.current) pulseRef.current.visible = arcProg > 0.02;
      if (pulse2Ref.current) pulse2Ref.current.visible = arcProg > 0.12;
      placeOnArc(pulseRef, arcProg);
      placeOnArc(pulse2Ref, Math.max(0, arcProg - 0.1));
    } else {
      if (pulseRef.current) pulseRef.current.visible = true;
      if (pulse2Ref.current) pulse2Ref.current.visible = true;
      const t = (state.clock.elapsedTime * 0.22) % 1;
      const t2 = (t + 0.5) % 1;
      placeOnArc(pulseRef, t);
      placeOnArc(pulse2Ref, t2);
    }

    if (starHaloRef.current) {
      const breathe = 1 + Math.sin(state.clock.elapsedTime * 2.1) * 0.08;
      const ignitionBoost = isIntro && ignition < 1 ? 1 + Math.sin(ignition * Math.PI) * 0.65 : 1;
      const s = 1.95 * starScale * breathe * ignitionBoost * Math.max(0.2, ignition);
      starHaloRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group ref={rootGroupRef}>
      <line geometry={lineGeo}>
        <lineBasicMaterial
          ref={lineMatRef}
          color="#3b82f6"
          transparent
          opacity={0.58}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </line>

      <points geometry={dotsGeo}>
        <pointsMaterial
          ref={dotsMatRef}
          color="#60a5fa"
          size={0.072}
          transparent
          opacity={0.95}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {glowTexture && (
        <>
          <sprite ref={pulseRef} scale={[0.48, 0.48, 1]}>
            <spriteMaterial
              map={glowTexture}
              color="#93c5fd"
              transparent
              opacity={0.95}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          <sprite ref={pulse2Ref} scale={[0.36, 0.36, 1]}>
            <spriteMaterial
              map={glowTexture}
              color="#60a5fa"
              transparent
              opacity={0.8}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </>
      )}

      {/* Visitor "You" glowing electric-blue star in bottom-left foreground */}
      <group
        position={VISITOR_NODE.position}
        onClick={(e) => {
          if (appPhase !== 'interactive') return;
          e.stopPropagation();
          audioEngine.playChime(587.33, 0.06);
          selectNode('utkarsh');
        }}
      >
        <mesh ref={starCoreRef}>
          <sphereGeometry args={[0.115 * starScale, 16, 16]} />
          <meshBasicMaterial color={[1.1, 1.5, 2.8]} toneMapped={false} />
        </mesh>
        {glowTexture && (
          <>
            <sprite ref={starHaloRef} scale={[1.95 * starScale, 1.95 * starScale, 1]}>
              <spriteMaterial
                ref={haloMatRef}
                map={glowTexture}
                color="#3b82f6"
                transparent
                opacity={0.94}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
            <sprite ref={ignitionRingRef} scale={[2.4, 2.4, 1]} visible={false}>
              <spriteMaterial
                ref={ignitionRingMatRef}
                map={glowTexture}
                color="#60a5fa"
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          </>
        )}

        {/* Step 3 secondary blue satellite spark + luminous tether line */}
        <group ref={secondaryGroupRef} visible={false}>
          <line geometry={tetherGeo}>
            <lineBasicMaterial
              ref={tetherMatRef}
              color="#60a5fa"
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </line>
          <group ref={secondaryNodeRef}>
            <mesh>
              <sphereGeometry args={[0.055, 14, 14]} />
              <meshBasicMaterial
                ref={secondaryCoreMatRef}
                color={[1.0, 1.55, 2.9]}
                transparent
                opacity={0}
                toneMapped={false}
              />
            </mesh>
            {glowTexture && (
              <sprite scale={[0.92, 0.92, 1]}>
                <spriteMaterial
                  ref={secondaryHaloMatRef}
                  map={glowTexture}
                  color="#60a5fa"
                  transparent
                  opacity={0}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}

/**
 * Distinct thin geometric wireframes for each hub archetype matching the reference image.
 */
function HubWireframeShape({ shape, colorRef, scale = 1 }) {
  const groupRef = useRef(null);

  const geometries = useMemo(() => {
    const created = {};
    if (shape === 'icosahedron') {
      const ico = new THREE.IcosahedronGeometry(0.46 * scale, 0);
      created.outer = new THREE.EdgesGeometry(ico);
      const innerIco = new THREE.IcosahedronGeometry(0.28 * scale, 0);
      created.inner = new THREE.EdgesGeometry(innerIco);
      ico.dispose();
      innerIco.dispose();
    } else if (shape === 'octahedron') {
      const oct = new THREE.OctahedronGeometry(0.48 * scale, 0);
      created.outer = new THREE.EdgesGeometry(oct);
      const innerOct = new THREE.OctahedronGeometry(0.28 * scale, 0);
      created.inner = new THREE.EdgesGeometry(innerOct);
      oct.dispose();
      innerOct.dispose();
    } else if (shape === 'starburst') {
      const ico = new THREE.IcosahedronGeometry(0.48 * scale, 0);
      created.outer = new THREE.EdgesGeometry(ico);
      const box = new THREE.BoxGeometry(0.52 * scale, 0.52 * scale, 0.52 * scale);
      created.inner = new THREE.EdgesGeometry(box);
      ico.dispose();
      box.dispose();
    } else if (shape === 'concentric-rings') {
      const makeRing = (radius, segs = 64) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
        }
        return new THREE.BufferGeometry().setFromPoints(pts);
      };
      created.r1 = makeRing(0.26 * scale);
      created.r2 = makeRing(0.52 * scale);
      created.r3 = makeRing(0.8 * scale);
    } else if (shape === 'dual-rings') {
      const makeEllipse = (rx, ry, segs = 64) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, 0));
        }
        return new THREE.BufferGeometry().setFromPoints(pts);
      };
      created.e1 = makeEllipse(0.62 * scale, 0.25 * scale);
      created.e2 = makeEllipse(0.58 * scale, 0.23 * scale);
    }
    return created;
  }, [shape, scale]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const matsRef = useRef([]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    if (groupRef.current) {
      if (shape === 'concentric-rings') {
        groupRef.current.rotation.z += dt * 0.08;
      } else if (shape === 'dual-rings') {
        groupRef.current.rotation.y += dt * 0.22;
        groupRef.current.rotation.z += dt * 0.05;
      } else {
        groupRef.current.rotation.y += dt * 0.24;
        groupRef.current.rotation.x += dt * 0.11;
      }
    }
    if (colorRef?.current) {
      for (const mat of matsRef.current) {
        if (mat) {
          mat.color.copy(colorRef.current.wire);
          mat.opacity = colorRef.current.wireOpacity;
        }
      }
    }
  });

  if (shape === 'core') return null;

  if (shape === 'concentric-rings') {
    return (
      <group ref={groupRef} rotation={[0.25, 0.12, 0]}>
        {[geometries.r1, geometries.r2, geometries.r3].map((geo, idx) => (
          <line key={idx} geometry={geo}>
            <lineBasicMaterial
              ref={(el) => {
                matsRef.current[idx] = el;
              }}
              color="#cbd5e1"
              transparent
              opacity={0.42 - idx * 0.07}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </line>
        ))}
      </group>
    );
  }

  if (shape === 'dual-rings') {
    return (
      <group ref={groupRef}>
        <line geometry={geometries.e1} rotation={[0.45, 0.25, 0.65]}>
          <lineBasicMaterial
            ref={(el) => {
              matsRef.current[0] = el;
            }}
            color="#cbd5e1"
            transparent
            opacity={0.48}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </line>
        <line geometry={geometries.e2} rotation={[-0.55, 0.35, -0.78]}>
          <lineBasicMaterial
            ref={(el) => {
              matsRef.current[1] = el;
            }}
            color="#cbd5e1"
            transparent
            opacity={0.42}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </line>
      </group>
    );
  }

  return (
    <group ref={groupRef}>
      {geometries.outer && (
        <lineSegments geometry={geometries.outer}>
          <lineBasicMaterial
            ref={(el) => {
              matsRef.current[0] = el;
            }}
            color="#cbd5e1"
            transparent
            opacity={0.46}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </lineSegments>
      )}
      {geometries.inner && (
        <lineSegments geometry={geometries.inner} rotation={[0.5, 0.7, 0.3]}>
          <lineBasicMaterial
            ref={(el) => {
              matsRef.current[1] = el;
            }}
            color="#cbd5e1"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </lineSegments>
      )}
    </group>
  );
}

/**
 * Child satellite star orbiting / radiating from a parent hub (Projects / Achievements).
 */
function SatelliteNode({
  node,
  parentPosition,
  isFocused,
  isParentFocused,
  glowTexture,
  appPhase,
  visibilityRef,
}) {
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const hoveredNodeId = usePortfolioStore((s) => s.hoveredNodeId);
  const setHoveredNode = usePortfolioStore((s) => s.setHoveredNode);
  const starScale = usePortfolioStore((s) => s.tuner.starScale);

  const isHovered = appPhase === 'interactive' && hoveredNodeId === node.id;
  const active = isFocused || isHovered;
  const highlighted = active || isParentFocused;

  const haloMatRef = useRef(null);
  const coreMatRef = useRef(null);
  const scratchColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    const vis = visibilityRef ? visibilityRef.current : 1;
    const k = 1 - Math.exp(-6 * dt);
    scratchColor.copy(highlighted ? COLOR_BLUE_LIGHT : COLOR_WHITE);

    if (haloMatRef.current) {
      haloMatRef.current.color.lerp(highlighted ? COLOR_BLUE : COLOR_WHITE, k);
      const targetOp = (active ? 0.96 : highlighted ? 0.78 : 0.62) * vis;
      haloMatRef.current.opacity = THREE.MathUtils.damp(haloMatRef.current.opacity, targetOp, 6, dt);
    }
    if (coreMatRef.current) {
      coreMatRef.current.color.lerp(scratchColor, k);
      coreMatRef.current.opacity = vis;
    }
  });

  return (
    <group>
      <CurvedConstellationArc
        start={parentPosition}
        end={node.position}
        arcHeight={0.34}
        active={highlighted}
        visibilityRef={visibilityRef}
      />
      <group
        position={node.position}
        onClick={(e) => {
          if (appPhase !== 'interactive') return;
          e.stopPropagation();
          audioEngine.playChime(784, 0.055);
          selectNode(node.id);
        }}
        onPointerOver={(e) => {
          if (appPhase !== 'interactive') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          setHoveredNode(node.id);
        }}
        onPointerOut={() => {
          if (appPhase !== 'interactive') return;
          document.body.style.cursor = 'default';
          setHoveredNode(null);
        }}
      >
        <mesh visible={false}>
          <sphereGeometry args={[0.38, 12, 12]} />
          <meshBasicMaterial />
        </mesh>

        <mesh>
          <sphereGeometry args={[(active ? 0.088 : 0.062) * starScale, 14, 14]} />
          <meshBasicMaterial
            ref={coreMatRef}
            color={highlighted ? [1.2, 1.85, 3.2] : [2.4, 2.4, 2.4]}
            transparent
            opacity={1}
            toneMapped={false}
          />
        </mesh>

        {glowTexture && (
          <sprite
            scale={[
              (active ? 0.78 : highlighted ? 0.58 : 0.42) * starScale,
              (active ? 0.78 : highlighted ? 0.58 : 0.42) * starScale,
              1,
            ]}
          >
            <spriteMaterial
              ref={haloMatRef}
              map={glowTexture}
              color="#ffffff"
              transparent
              opacity={0.68}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        )}
      </group>
    </group>
  );
}

/**
 * Primary Hub Node (Center Utkarsh Hub + 6 surrounding geometric hubs).
 */
function HubNode({
  hub,
  glowTexture,
  satelliteGlowTexture,
  bokehTexture,
  appPhase,
  introHighlightId,
  visibilityRef,
  introTimelineRef,
}) {
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const hoveredNodeId = usePortfolioStore((s) => s.hoveredNodeId);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const setHoveredNode = usePortfolioStore((s) => s.setHoveredNode);
  const starScale = usePortfolioStore((s) => s.tuner.starScale);

  const isIntroHighlighted = appPhase === 'intro' && introHighlightId === hub.id;
  const related = useMemo(() => getRelatedNodeIds(activeNodeId), [activeNodeId]);
  const isDirectlySelected = appPhase === 'interactive' && activeNodeId === hub.id;
  const isChildSelected =
    appPhase === 'interactive' && Boolean(hub.children?.some((c) => c.id === activeNodeId));
  const isHovered = appPhase === 'interactive' && hoveredNodeId === hub.id;
  const isHighlighted = isDirectlySelected || isChildSelected || isHovered || isIntroHighlighted;
  const isDimmed =
    appPhase === 'interactive' && Boolean(activeNodeId) && !isHighlighted && !related.has(hub.id);

  const floatRef = useRef(null);
  const coreMatRef = useRef(null);
  const haloMatRef = useRef(null);
  const haloSpriteRef = useRef(null);
  const impactRingRef = useRef(null);
  const impactRingMatRef = useRef(null);

  const colorStateRef = useRef({
    wire: new THREE.Color('#cbd5e1'),
    wireOpacity: 0.45,
  });

  const phaseOffset = useMemo(
    () => (hub.position[0] * 0.7 + hub.position[1] * 0.5) * 1.1,
    [hub.position]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const vis = visibilityRef ? visibilityRef.current : 1;
    const k = 1 - Math.exp(-5.5 * dt);
    const impactPulse =
      hub.isCenter && appPhase === 'intro' ? (introTimelineRef?.current?.centerImpactPulse ?? 0) : 0;

    if (floatRef.current) {
      floatRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.65 + phaseOffset) * 0.065;
    }

    const targetWire = isHighlighted ? COLOR_BLUE_LIGHT : COLOR_DIM_WIRE;
    colorStateRef.current.wire.lerp(targetWire, k);
    colorStateRef.current.wireOpacity = THREE.MathUtils.damp(
      colorStateRef.current.wireOpacity,
      (isHighlighted ? 0.85 : isDimmed ? 0.2 : 0.48) * vis,
      6,
      dt
    );

    if (coreMatRef.current) {
      coreMatRef.current.color.lerp(
        isHighlighted || impactPulse > 0.15 ? COLOR_BLUE_LIGHT : COLOR_WHITE,
        k
      );
      coreMatRef.current.opacity = vis;
    }

    if (haloMatRef.current) {
      haloMatRef.current.color.lerp(
        isHighlighted || impactPulse > 0.1 ? COLOR_BLUE : COLOR_WHITE,
        k
      );
      const targetOp =
        (isHighlighted ? 0.96 : isDimmed ? 0.42 : hub.isCenter ? 0.95 : 0.82) * vis;
      haloMatRef.current.opacity = THREE.MathUtils.damp(haloMatRef.current.opacity, targetOp, 6, dt);
    }

    if (haloSpriteRef.current) {
      const baseSize = hub.isCenter ? 1.85 : 1.25;
      const boost = (isHighlighted ? 1.32 : 1.0) + impactPulse * 0.55;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.8 + phaseOffset) * 0.04;
      const s = baseSize * boost * starScale * pulse;
      haloSpriteRef.current.scale.set(s, s, 1);
    }

    if (hub.isCenter && impactRingRef.current && impactRingMatRef.current) {
      impactRingRef.current.visible = impactPulse > 0.008;
      if (impactPulse > 0.008) {
        const timelineTime = introTimelineRef?.current?.time ?? 60.9;
        const expand = Math.max(0, Math.min(1, (timelineTime - 60.9) / 1.1));
        const ringScale = (0.85 + expand * 3.8) * starScale;
        impactRingRef.current.scale.set(ringScale, ringScale, 1);
        impactRingMatRef.current.opacity = impactPulse * 0.72;
      }
    }
  });

  const handleSelect = (e) => {
    if (appPhase !== 'interactive') return;
    if (e?.stopPropagation) e.stopPropagation();
    audioEngine.playChime(hub.isCenter ? 523.25 : 659.25, 0.06);
    selectNode(hub.id);
  };

  return (
    <group>
      <group position={hub.position}>
        <group
          ref={floatRef}
          onClick={handleSelect}
          onPointerOver={(e) => {
            if (appPhase !== 'interactive') return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            setHoveredNode(hub.id);
          }}
          onPointerOut={() => {
            if (appPhase !== 'interactive') return;
            document.body.style.cursor = 'default';
            setHoveredNode(null);
          }}
        >
          <mesh visible={false}>
            <sphereGeometry args={[0.72, 14, 14]} />
            <meshBasicMaterial />
          </mesh>

          <HubWireframeShape shape={hub.shape} colorRef={colorStateRef} scale={hub.scale} />

          {hub.isCenter && (
            <>
              <CenterParticleHalo isFocused={isDirectlySelected} visibilityRef={visibilityRef} />
              <UtkarshPointCloudBust active={isDirectlySelected} bokehTexture={bokehTexture} />
              {/* Soft electric-blue impact ring triggered when the "You" arc reaches Utkarsh Srivastava */}
              <mesh ref={impactRingRef} visible={false}>
                <ringGeometry args={[0.38, 0.44, 64]} />
                <meshBasicMaterial
                  ref={impactRingMatRef}
                  color="#60a5fa"
                  transparent
                  opacity={0}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            </>
          )}

          <mesh>
            <sphereGeometry args={[(hub.isCenter ? 0.115 : 0.085) * starScale, 18, 18]} />
            <meshBasicMaterial
              ref={coreMatRef}
              color={isHighlighted ? [1.2, 1.7, 3.0] : [2.2, 2.2, 2.2]}
              transparent
              opacity={1}
              toneMapped={false}
            />
          </mesh>

          {glowTexture && (
            <sprite ref={haloSpriteRef} scale={[1.3 * starScale, 1.3 * starScale, 1]}>
              <spriteMaterial
                ref={haloMatRef}
                map={glowTexture}
                color="#ffffff"
                transparent
                opacity={0.85}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          )}
        </group>
      </group>

      {hub.children?.map((child) => (
        <SatelliteNode
          key={child.id}
          node={child}
          parentPosition={hub.position}
          isFocused={appPhase === 'interactive' && activeNodeId === child.id}
          isParentFocused={isDirectlySelected || isChildSelected || isIntroHighlighted}
          glowTexture={satelliteGlowTexture || glowTexture}
          appPhase={appPhase}
          visibilityRef={visibilityRef}
        />
      ))}
    </group>
  );
}

/**
 * Drives the 50s Phase 2 intro clock (synced to optional MP3 narration when present),
 * triggers harmonic morph chimes at 6s/13s/20s/42s, updates subtitle beats & flyby hub IDs
 * only on state changes (zero 60Hz React re-renders), and fades the Phase 1 constellation group cleanly.
 */
function IntroDirector({
  appPhase,
  introRunId,
  introTimelineRef,
  constellationVisibilityRef,
  constellationGroupRef,
}) {
  const setIntroSubtitle = usePortfolioStore((s) => s.setIntroSubtitle);
  const setIntroHighlightId = usePortfolioStore((s) => s.setIntroHighlightId);
  const setIntroYouLabelVisible = usePortfolioStore((s) => s.setIntroYouLabelVisible);
  const setIntroHandoffActive = usePortfolioStore((s) => s.setIntroHandoffActive);
  const finishIntro = usePortfolioStore((s) => s.finishIntro);

  const startedAtRef = useRef(0);
  const chimesFiredRef = useRef(new Set());
  const lastBeatIdRef = useRef(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (appPhase === 'intro') {
      const offsetSec = introRunId === 0 ? getIntroStartOffsetSeconds() : 0;
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      startedAtRef.current = nowMs - offsetSec * 1000;
      const preFired = new Set();
      for (let i = 0; i < MORPH_CHIME_TIMES.length; i++) {
        if (MORPH_CHIME_TIMES[i] < offsetSec) preFired.add(i);
      }
      chimesFiredRef.current = preFired;
      lastBeatIdRef.current = null;
      finishedRef.current = false;
      const initial = evaluateIntroTimeline(offsetSec);
      introTimelineRef.current = initial;
      constellationVisibilityRef.current = initial.constellationOpacity;
      setIntroHighlightId(initial.introHighlightId);
      setIntroYouLabelVisible(initial.youLabelVisible);
      setIntroHandoffActive(initial.hideSubtitlesForHandoff);
    } else if (appPhase === 'entry') {
      introTimelineRef.current = evaluateIntroTimeline(0);
      constellationVisibilityRef.current = 0;
      lastBeatIdRef.current = null;
      setIntroHighlightId(null);
      setIntroYouLabelVisible(false);
      setIntroHandoffActive(false);
    } else {
      constellationVisibilityRef.current = 1;
      lastBeatIdRef.current = null;
      setIntroHighlightId(null);
      setIntroYouLabelVisible(false);
      setIntroHandoffActive(false);
    }
  }, [
    appPhase,
    introRunId,
    introTimelineRef,
    constellationVisibilityRef,
    setIntroHighlightId,
    setIntroYouLabelVisible,
    setIntroHandoffActive,
  ]);

  useFrame(() => {
    if (appPhase === 'entry') {
      constellationVisibilityRef.current = 0;
      if (constellationGroupRef.current) {
        constellationGroupRef.current.visible = false;
      }
      return;
    }

    if (appPhase === 'interactive') {
      constellationVisibilityRef.current = 1;
      if (constellationGroupRef.current) {
        constellationGroupRef.current.visible = true;
      }
      return;
    }

    // Active 62s intro clock — prefers synced narration MP3 currentTime if available
    const syncedTime = audioEngine.getSyncedIntroTime();
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedSec =
      syncedTime !== null ? syncedTime : Math.max(0, (nowMs - startedAtRef.current) / 1000);

    const timeline = evaluateIntroTimeline(elapsedSec);
    introTimelineRef.current = timeline;
    constellationVisibilityRef.current = timeline.constellationOpacity;

    if (constellationGroupRef.current) {
      constellationGroupRef.current.visible = timeline.constellationOpacity > 0.004;
    }

    // Fire soft harmonic transition chimes at 2.5s, 11s, 20.5s, 52s, 61.1s
    for (let i = 0; i < MORPH_CHIME_TIMES.length; i++) {
      if (elapsedSec >= MORPH_CHIME_TIMES[i] && !chimesFiredRef.current.has(i)) {
        chimesFiredRef.current.add(i);
        audioEngine.triggerMorphChime(i);
      }
    }

    // Sync subtitle beat, natural phonetic speechText narration, introHighlightId, and clean 500ms pre-handoff unmount
    const beat = getActiveSubtitle(elapsedSec);
    const nextBeatId = beat ? beat.id : null;
    const nextVisualText = beat ? beat.text : '';
    const nextSpokenText = beat ? beat.speechText || beat.text : '';
    setIntroSubtitle(nextBeatId, nextVisualText);
    if (nextBeatId !== lastBeatIdRef.current) {
      lastBeatIdRef.current = nextBeatId;
      audioEngine.speakIntroBeat(nextBeatId, nextSpokenText);
    }

    setIntroHighlightId(timeline.introHighlightId);
    setIntroYouLabelVisible(timeline.youLabelVisible);
    setIntroHandoffActive(timeline.hideSubtitlesForHandoff);

    if (timeline.isComplete && !finishedRef.current) {
      finishedRef.current = true;
      finishIntro();
    }
  });

  return null;
}

/**
 * Smooth camera choreography rig that handles:
 * - Entry screen calm framing of the breathing central particle cloud
 * - 64.5s Phase 2 guided flythrough + 4-step "You" transition along introScript keyframes
 * - Phase 1 interactive overview & left-framed split-screen node focus
 */
function CameraChoreographer({ controlsRef, isSoftwareGl, appPhase, introRunId, introTimelineRef }) {
  const { camera, size } = useThree();
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const tuner = usePortfolioStore((s) => s.tuner);

  const desiredPos = useMemo(() => new THREE.Vector3(...OVERVIEW_CAMERA.position), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(...OVERVIEW_CAMERA.target), []);
  const introPosScratch = useMemo(() => new THREE.Vector3(), []);
  const introTargetScratch = useMemo(() => new THREE.Vector3(), []);
  const isTransitioning = useRef(true);
  const prevPhaseRef = useRef(appPhase);

  const aspect = size.height > 0 ? size.width / size.height : 1.6;

  // Reset camera cleanly when entering entry, starting/replaying intro, or jumping to interactive
  useEffect(() => {
    const controls = controlsRef.current;

    if (appPhase === 'entry') {
      camera.position.set(0, 0.25, 11.2);
      if (controls) {
        controls.target.set(0, 0, 0);
        controls.update();
      }
      prevPhaseRef.current = appPhase;
      return;
    }

    if (appPhase === 'intro') {
      const offsetSec = introRunId === 0 ? getIntroStartOffsetSeconds() : 0;
      const startState = evaluateIntroTimeline(offsetSec);
      camera.position.set(...startState.cameraPosition);
      if (controls) {
        controls.target.set(...startState.cameraTarget);
        controls.update();
      }
      prevPhaseRef.current = appPhase;
      return;
    }

    // Transitioning into interactive mode (e.g. Skip Intro / Enter without intro / Intro completed)
    if (prevPhaseRef.current !== 'interactive') {
      const overview = computeCameraFraming(null, tuner, aspect);
      desiredPos.set(...overview.position);
      desiredTarget.set(...overview.target);
      camera.position.set(...overview.position);
      if (controls) {
        controls.target.set(...overview.target);
        controls.update();
      }
      isTransitioning.current = false;
    }
    prevPhaseRef.current = appPhase;
  }, [appPhase, introRunId, aspect, camera, controlsRef, desiredPos, desiredTarget, tuner]);

  useEffect(() => {
    if (appPhase !== 'interactive') return;
    const node = getNodeById(activeNodeId);
    const framing = computeCameraFraming(node, tuner, aspect);
    desiredPos.set(...framing.position);
    desiredTarget.set(...framing.target);
    isTransitioning.current = true;
  }, [appPhase, activeNodeId, tuner.cameraOffsetX, tuner.cameraDistance, aspect, desiredPos, desiredTarget]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return undefined;
    const handleStart = () => {
      isTransitioning.current = false;
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, [controlsRef]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.08);

    if (appPhase === 'entry') {
      const t = state.clock.elapsedTime;
      camera.position.x = Math.sin(t * 0.18) * 0.45;
      camera.position.y = 0.25 + Math.cos(t * 0.14) * 0.14;
      camera.position.z = 11.2;
      controls.target.set(0, 0, 0);
      controls.update();
      return;
    }

    if (appPhase === 'intro') {
      const timeline = introTimelineRef.current;
      if (timeline) {
        introPosScratch.set(...timeline.cameraPosition);
        introTargetScratch.set(...timeline.cameraTarget);
        const lambda = isSoftwareGl ? 10.0 : 4.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, introPosScratch.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, introPosScratch.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, introPosScratch.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, introTargetScratch.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, introTargetScratch.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, introTargetScratch.z, lambda, dt);
      }
      controls.update();
      return;
    }

    if (isTransitioning.current) {
      const lambda = isSoftwareGl ? 8.5 : 4.2;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, lambda, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, lambda, dt);

      if (
        camera.position.distanceTo(desiredPos) < 0.025 &&
        controls.target.distanceTo(desiredTarget) < 0.025
      ) {
        camera.position.copy(desiredPos);
        controls.target.copy(desiredTarget);
        isTransitioning.current = false;
      }
    }

    controls.update();
  });

  return null;
}

function ConstellationContent({ isSoftwareGl, labelRefs }) {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const introRunId = usePortfolioStore((s) => s.introRunId);
  const introHighlightId = usePortfolioStore((s) => s.introHighlightId);
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const hoveredNodeId = usePortfolioStore((s) => s.hoveredNodeId);
  const tuner = usePortfolioStore((s) => s.tuner);
  const controlsRef = useRef(null);
  const constellationGroupRef = useRef(null);
  const introTimelineRef = useRef(evaluateIntroTimeline(0));
  const constellationVisibilityRef = useRef(appPhase === 'interactive' ? 1 : 0);

  const glowTexture = useMemo(() => createStarGlowTexture(), []);
  const satelliteGlowTexture = useMemo(() => createSharpSatelliteGlowTexture(), []);
  const bokehTexture = useMemo(() => createSoftBokehTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture?.dispose();
      satelliteGlowTexture?.dispose();
      bokehTexture?.dispose();
    };
  }, [glowTexture, satelliteGlowTexture, bokehTexture]);

  const relatedIds = useMemo(() => getRelatedNodeIds(activeNodeId), [activeNodeId]);

  return (
    <>
      <color attach="background" args={['#000000']} />

      <SoftwareFramePacer isSoftwareGl={isSoftwareGl} />
      <ScreenSpaceLabelProjector labelRefs={labelRefs} />
      <IntroDirector
        appPhase={appPhase}
        introRunId={introRunId}
        introTimelineRef={introTimelineRef}
        constellationVisibilityRef={constellationVisibilityRef}
        constellationGroupRef={constellationGroupRef}
      />

      <DeepSpaceField bokehTexture={bokehTexture} />

      {/* Phase 2 Custom GLSL 16k/7k Particle Morphing Centerpiece */}
      <IntroParticles appPhase={appPhase} introTimelineRef={introTimelineRef} />

      {/* Phase 1 Constellation Hubs & Curved Dotted Edges (hidden on Entry, fades in at 21s-25.2s) */}
      <group ref={constellationGroupRef} visible={appPhase === 'interactive'}>
        {HUB_EDGES.map((edge) => {
          const fromNode = getNodeById(edge.from);
          const toNode = getNodeById(edge.to);
          if (!fromNode || !toNode) return null;

          const isIntroHighlightEdge =
            appPhase === 'intro' &&
            Boolean(introHighlightId) &&
            (edge.from === introHighlightId || edge.to === introHighlightId);

          const isInteractiveActive =
            appPhase === 'interactive' &&
            ((activeNodeId && relatedIds.has(edge.from) && relatedIds.has(edge.to)) ||
              activeNodeId === edge.from ||
              activeNodeId === edge.to ||
              hoveredNodeId === edge.from ||
              hoveredNodeId === edge.to);

          return (
            <CurvedConstellationArc
              key={edge.id}
              start={fromNode.position}
              end={toNode.position}
              arcHeight={edge.arcHeight}
              active={Boolean(isInteractiveActive || isIntroHighlightEdge)}
              subtle={Boolean(edge.subtle)}
              visibilityRef={constellationVisibilityRef}
            />
          );
        })}

        {HUBS.map((hub) => (
          <HubNode
            key={hub.id}
            hub={hub}
            glowTexture={glowTexture}
            satelliteGlowTexture={satelliteGlowTexture}
            bokehTexture={bokehTexture}
            appPhase={appPhase}
            introHighlightId={introHighlightId}
            visibilityRef={constellationVisibilityRef}
            introTimelineRef={introTimelineRef}
          />
        ))}
      </group>

      {/* Visitor "You" star & electric-blue parabolic arc (ignites & draws at 42.2s-48.6s) */}
      <VisitorConnectionArc
        glowTexture={glowTexture}
        appPhase={appPhase}
        introTimelineRef={introTimelineRef}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={appPhase === 'interactive'}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.05}
        enablePan={false}
        minDistance={3.8}
        maxDistance={26}
        rotateSpeed={0.55}
        zoomSpeed={0.75}
      />

      <CameraChoreographer
        controlsRef={controlsRef}
        isSoftwareGl={isSoftwareGl}
        appPhase={appPhase}
        introRunId={introRunId}
        introTimelineRef={introTimelineRef}
      />

      {!isSoftwareGl && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            intensity={tuner.bloomIntensity}
            luminanceThreshold={tuner.bloomThreshold}
            radius={tuner.bloomRadius}
          />
        </EffectComposer>
      )}
    </>
  );
}

/**
 * Pure React sibling overlay for crisp DOM constellation labels positioned by 3D screen-space projection.
 * Completely unaffected by WebGL bloom and 100% immune to React 19 R3F portal unmount conflicts.
 */
function ConstellationLabelsOverlay({ labelRefs }) {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const introHighlightId = usePortfolioStore((s) => s.introHighlightId);
  const introYouLabelVisible = usePortfolioStore((s) => s.introYouLabelVisible);
  const introHandoffActive = usePortfolioStore((s) => s.introHandoffActive);
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const hoveredNodeId = usePortfolioStore((s) => s.hoveredNodeId);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const setHoveredNode = usePortfolioStore((s) => s.setHoveredNode);
  const askAIAboutNode = usePortfolioStore((s) => s.askAIAboutNode);
  const aiLoading = usePortfolioStore((s) => s.aiLoading);

  const isInteractive = appPhase === 'interactive';
  const isIntroFlyby = appPhase === 'intro' && Boolean(introHighlightId);
  const showYouBadge =
    (isInteractive && !activeNodeId) || (appPhase === 'intro' && introYouLabelVisible);
  const showAskUtkarshBadge =
    isInteractive && Boolean(activeNodeId) && activeNodeId !== 'utkarsh';

  const related = useMemo(() => getRelatedNodeIds(activeNodeId), [activeNodeId]);

  const handleClick = (id, freq = 659.25) => {
    if (!isInteractive) return;
    audioEngine.playChime(freq, 0.055);
    selectNode(id);
  };

  return (
    <div
      aria-hidden={!isInteractive && !introYouLabelVisible}
      className={`fixed inset-0 z-10 pointer-events-none overflow-hidden transition-opacity duration-[800ms] ease-out ${
        isInteractive || isIntroFlyby || introYouLabelVisible || introHandoffActive
          ? 'opacity-100'
          : 'opacity-0'
      }`}
    >
      {/* Visitor "You" glowing electric-blue badge */}
      <div
        ref={(el) => {
          labelRefs.current[VISITOR_NODE.id] = el;
        }}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-500 ${
          showYouBadge
            ? isInteractive
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-100 pointer-events-none'
            : 'opacity-0 pointer-events-none'
        }`}
        style={{ visibility: 'hidden' }}
      >
        <button
          type="button"
          onClick={() => handleClick('utkarsh', 587.33)}
          tabIndex={isInteractive && !activeNodeId ? 0 : -1}
          aria-label="You — jump to Utkarsh Srivastava"
          className="px-2.5 py-0.5 rounded-full bg-blue-950/85 border border-blue-500/35 text-[12px] font-medium text-blue-300 hover:text-white hover:border-blue-400/65 transition-colors whitespace-nowrap cursor-pointer shadow-[0_0_16px_rgba(59,130,246,0.3)]"
        >
          You
        </button>
      </div>

      {/* Floating clickable electric-blue "Ask Utkarsh" 3D pill badge above focused non-center nodes */}
      <div
        ref={(el) => {
          labelRefs.current['__ask-utkarsh__'] = el;
        }}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-300 ${
          showAskUtkarshBadge
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        style={{ visibility: 'hidden' }}
      >
        <button
          type="button"
          data-testid="floating-ask-utkarsh-badge"
          disabled={aiLoading}
          tabIndex={showAskUtkarshBadge ? 0 : -1}
          onClick={() => {
            if (!activeNodeId || activeNodeId === 'utkarsh') return;
            audioEngine.playChime(659.25, 0.05);
            askAIAboutNode(activeNodeId);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 hover:bg-blue-500/32 border border-blue-400/50 backdrop-blur-md px-3 py-1 text-[11px] font-medium tracking-wide text-blue-200 hover:text-white transition-all whitespace-nowrap cursor-pointer shadow-[0_0_24px_rgba(59,130,246,0.35)] disabled:opacity-60"
        >
          <Sparkles className="w-3 h-3 text-blue-300" />
          <span>Ask Utkarsh</span>
        </button>
      </div>

      {/* All Hubs & Child Satellites */}
      {ALL_NODES.map((node) => {
        const isChild = Boolean(node.parentId);
        const isSelected = isInteractive && activeNodeId === node.id;
        const isHovered = isInteractive && hoveredNodeId === node.id;

        if (isChild) {
          const parentActive =
            isInteractive && (activeNodeId === node.parentId || related.has(node.id));
          const visible = isInteractive && (isSelected || parentActive || isHovered);
          return (
            <div
              key={node.id}
              ref={(el) => {
                labelRefs.current[node.id] = el;
              }}
              className={`fixed top-0 left-0 will-change-transform transition-opacity duration-200 ${
                visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
              style={{ visibility: 'hidden' }}
            >
              <button
                type="button"
                tabIndex={visible ? 0 : -1}
                onClick={() => handleClick(node.id, 784)}
                onMouseEnter={() => isInteractive && setHoveredNode(node.id)}
                onMouseLeave={() => isInteractive && setHoveredNode(null)}
                className={`text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors cursor-pointer px-1.5 py-0.5 rounded [text-shadow:0_1px_10px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.92)] ${
                  isSelected
                    ? 'text-blue-300 bg-black/75'
                    : 'text-slate-100/95 hover:text-white bg-black/55'
                }`}
              >
                {node.label}
              </button>
            </div>
          );
        }

        const isFlybyTarget = isIntroFlyby && introHighlightId === node.id;
        const isChildSelected =
          isInteractive && Boolean(node.children?.some((c) => c.id === activeNodeId));
        const isHighlighted = isSelected || isChildSelected || isHovered || isFlybyTarget;
        const isDimmed =
          isInteractive && Boolean(activeNodeId) && !isHighlighted && !related.has(node.id);
        const showDuringIntro = appPhase === 'intro' && (isFlybyTarget || introHandoffActive);
        const visibleHub = isInteractive || showDuringIntro;

        return (
          <div
            key={node.id}
            ref={(el) => {
              labelRefs.current[node.id] = el;
            }}
            className={`fixed top-0 left-0 will-change-transform transition-opacity duration-500 ${
              visibleHub
                ? isInteractive
                  ? 'opacity-100 pointer-events-auto'
                  : 'opacity-100 pointer-events-none'
                : 'opacity-0 pointer-events-none'
            }`}
            style={{ visibility: 'hidden' }}
          >
            <button
              type="button"
              tabIndex={isInteractive ? 0 : -1}
              onClick={() => handleClick(node.id, node.isCenter ? 523.25 : 659.25)}
              onMouseEnter={() => isInteractive && setHoveredNode(node.id)}
              onMouseLeave={() => isInteractive && setHoveredNode(null)}
              aria-label={`Inspect ${node.label}`}
              className={`text-left whitespace-nowrap transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded px-1.5 py-0.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.95),0_0_5px_rgba(0,0,0,0.92)] ${
                node.isCenter
                  ? isHighlighted
                    ? 'text-[16px] font-semibold tracking-tight text-blue-300'
                    : 'text-[16px] font-semibold tracking-tight text-white hover:text-blue-200'
                  : isHighlighted
                    ? 'text-[13px] font-medium text-blue-300'
                    : isDimmed
                      ? 'text-[12px] font-medium text-white/30 hover:text-white/80'
                      : 'text-[13px] font-medium text-white/80 hover:text-white'
              }`}
            >
              {node.label}
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default function ConstellationScene() {
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const labelRefs = useRef({});

  return (
    <div className="fixed inset-0 z-0 bg-black" data-testid="constellation-canvas-container">
      {contextLost ? (
        <div className="flex h-full w-full items-center justify-center bg-black text-center px-6">
          <div className="max-w-md space-y-3">
            <p className="text-base font-medium text-white">3D viewport paused</p>
            <p className="text-sm text-slate-400">
              WebGL context was interrupted. Use the Explore menu above to browse Utkarsh&apos;s
              portfolio or refresh the view.
            </p>
          </div>
        </div>
      ) : (
        <>
          <Canvas
            frameloop={isSoftwareGl ? 'demand' : 'always'}
            dpr={isSoftwareGl ? 1 : [1, 2]}
            camera={{
              position: OVERVIEW_CAMERA.position,
              fov: 44,
              near: 0.1,
              far: 120,
            }}
            gl={{
              antialias: !isSoftwareGl,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const handleLost = (event) => {
                event.preventDefault();
                setContextLost(true);
              };
              const handleRestored = () => {
                setContextLost(false);
              };
              canvas.addEventListener('webglcontextlost', handleLost, false);
              canvas.addEventListener('webglcontextrestored', handleRestored, false);
            }}
          >
            <ConstellationContent isSoftwareGl={isSoftwareGl} labelRefs={labelRefs} />
          </Canvas>

          {/* Crisp screen-space projected node labels (immune to bloom & React 19 portal races) */}
          <ConstellationLabelsOverlay labelRefs={labelRefs} />
        </>
      )}
    </div>
  );
}
