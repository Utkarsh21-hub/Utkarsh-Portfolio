/**
 * Pure 3D constellation geometry, camera framing, and point-cloud silhouette math.
 * Decoupled from React/WebGL so every function is deterministically unit-testable.
 */

export const OVERVIEW_CAMERA = {
  position: [-0.35, 0.25, 15.2],
  target: [0.0, -0.75, 0.0],
};

/**
 * Compute camera position and look-at target so the active node (and its child cluster)
 * frames cleanly on the LEFT half of the viewport, leaving the right ~42% open for the DetailDrawer.
 *
 * Looking at a point to the RIGHT of the node shifts the node cleanly into the left half of screen space.
 */
export function computeCameraFraming(node, tuner = {}, aspect = 1.6) {
  const isPortrait = aspect < 0.9;
  if (!node) {
    return {
      position: [
        OVERVIEW_CAMERA.position[0],
        OVERVIEW_CAMERA.position[1],
        isPortrait ? OVERVIEW_CAMERA.position[2] * 1.48 : OVERVIEW_CAMERA.position[2],
      ],
      target: [...OVERVIEW_CAMERA.target],
    };
  }

  const offsetX = typeof tuner.cameraOffsetX === 'number' ? tuner.cameraOffsetX : 3.1;
  const baseDistance = typeof tuner.cameraDistance === 'number' ? tuner.cameraDistance : 7.4;

  const [nx, ny, nz] = node.position;
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const isChild = Boolean(node.parentId);

  const distance =
    (hasChildren
      ? baseDistance * 1.18
      : isChild
        ? baseDistance * 0.72
        : node.isCenter
          ? baseDistance * 0.96
          : baseDistance * 0.88) * (isPortrait ? 1.3 : 1);

  const horizontalShift = isPortrait
    ? 0
    : isChild
      ? offsetX * 0.72
      : hasChildren
        ? offsetX * 1.1
        : offsetX;

  return {
    target: [nx + horizontalShift, ny - 0.12, nz],
    position: [nx + horizontalShift * 0.88, ny + 0.55, nz + distance],
  };
}

/**
 * Generate smooth quadratic Bezier points connecting two 3D positions with an elegant spatial bow.
 */
export function computeParabolicArcPoints(start, end, arcHeight = 0.8, segments = 40) {
  const [sx, sy, sz] = start;
  const [ex, ey, ez] = end;

  const mx = (sx + ex) * 0.5;
  const my = (sy + ey) * 0.5 + arcHeight;
  const mz = (sz + ez) * 0.5 + arcHeight * 0.22;

  const points = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const inv = 1 - t;
    const x = inv * inv * sx + 2 * inv * t * mx + t * t * ex;
    const y = inv * inv * sy + 2 * inv * t * my + t * t * ey;
    const z = inv * inv * sz + 2 * inv * t * mz + t * t * ez;
    points.push([x, y, z]);
  }
  return points;
}

/**
 * Deterministic PRNG (Mulberry32) for repeatable starfields and point-cloud silhouettes.
 */
export function createSeededRandom(seed = 42) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a stylized 3D point-cloud silhouette of a human head, neck, and shoulders
 * centered cleanly behind the Utkarsh Srivastava center node.
 * Returns a Float32Array of length count * 3.
 */
export function generateBustPointCloudData(pointCount = 2400, seed = 2026) {
  const rand = createSeededRandom(seed);
  const positions = new Float32Array(pointCount * 3);

  let idx = 0;
  const writePoint = (x, y, z) => {
    if (idx >= pointCount) return;
    positions[idx * 3] = x;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = z;
    idx += 1;
  };

  // 1. Cranium / Head ellipsoid (~44% of points)
  const headCount = Math.floor(pointCount * 0.44);
  for (let i = 0; i < headCount; i++) {
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);

    // Subtle organic jaw taper below head center
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const jawTaper = cosPhi < 0 ? 1 + cosPhi * 0.24 : 1 - cosPhi * 0.04;
    const shell = 0.94 + rand() * 0.08;

    const x = 0.72 * sinPhi * Math.cos(theta) * jawTaper * shell;
    const y = 1.02 + 0.92 * cosPhi * shell;
    const z = 0.76 * sinPhi * Math.sin(theta) * jawTaper * shell;
    writePoint(x, y, z);
  }

  // 2. Neck cylinder (~12% of points)
  const neckCount = Math.floor(pointCount * 0.12);
  for (let i = 0; i < neckCount; i++) {
    const theta = rand() * Math.PI * 2;
    const h = rand(); // 0 bottom to 1 top
    const radius = 0.34 + (1 - h) * 0.08 + (rand() - 0.5) * 0.04;
    const x = Math.cos(theta) * radius;
    const y = -0.18 + h * 0.48;
    const z = Math.sin(theta) * radius * 0.92 - 0.04;
    writePoint(x, y, z);
  }

  // 3. Shoulders & upper torso contour (~44% of points)
  const torsoCount = pointCount - idx;
  for (let i = 0; i < torsoCount; i++) {
    const t = rand(); // 0 top of shoulders -> 1 lower chest fade
    const theta = rand() * Math.PI * 2;

    // Broad graceful shoulder curve tapering smoothly
    const shoulderArch = Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5), 0.72);
    const widthX = (0.44 + shoulderArch * 1.62) * (0.94 + rand() * 0.08);
    const depthZ = (0.36 + shoulderArch * 0.48) * (0.94 + rand() * 0.08);

    const x = Math.cos(theta) * widthX;
    const y = -0.16 - t * 1.75 - Math.abs(Math.cos(theta)) * 0.18 * (1 - t);
    const z = Math.sin(theta) * depthZ - 0.08;
    writePoint(x, y, z);
  }

  return positions;
}

/**
 * Formats the DevTuner parameters into a clean JSON string ready for export/copying.
 */
export function serializeTunerConfig(tuner) {
  return JSON.stringify(
    {
      bloom: {
        intensity: Number(tuner.bloomIntensity.toFixed(2)),
        threshold: Number(tuner.bloomThreshold.toFixed(2)),
        radius: Number(tuner.bloomRadius.toFixed(2)),
      },
      camera: {
        offsetX: Number(tuner.cameraOffsetX.toFixed(2)),
        distance: Number(tuner.cameraDistance.toFixed(2)),
      },
      stars: {
        scale: Number(tuner.starScale.toFixed(2)),
      },
    },
    null,
    2
  );
}
