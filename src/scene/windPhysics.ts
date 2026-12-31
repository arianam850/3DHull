/**
 * Pure 3D wind field, mouse-cursor aerodynamic force-field, and falling-leaf
 * flutter simulation. Decoupled from Three.js for fast deterministic unit testing.
 */

import type { Vec3 } from './optics';

export interface LeafState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  phase: number;
  scale: number;
  flutterAmp: number;
  groundTimer: number;
  settled: boolean;
  /** Spawn anchor index on one of the overhanging tree branches */
  spawnIdx: number;
}

export interface CursorWindField {
  active: boolean;
  rayOrigin: Vec3;
  rayDir: Vec3;
  /** World-space gust velocity vector induced by mouse movement */
  gustVel: Vec3;
  /** Effective interaction radius in meters around the 3D cursor ray */
  radius: number;
  /** Scalar strength multiplier */
  strength: number;
}

export interface WindStepResult {
  affectedByCursorCount: number;
}

/**
 * Evaluates a gentle, organic 3D ambient breeze circulating inside the ruined sanctuary.
 */
export function sampleAmbientWind(x: number, y: number, z: number, time: number): Vec3 {
  const wave1 = Math.sin(time * 0.55 + y * 0.42 + z * 0.25);
  const wave2 = Math.cos(time * 0.38 + x * 0.35 - y * 0.28);
  const gustEnvelope = 0.65 + 0.35 * Math.sin(time * 0.23 + x * 0.12);

  return {
    x: (0.28 + 0.24 * wave1) * gustEnvelope,
    y: 0.05 * Math.sin(time * 0.9 + x * 0.6 + z * 0.5),
    z: (0.14 + 0.18 * wave2) * gustEnvelope,
  };
}

/**
 * Computes the shortest perpendicular distance and offset vector from a 3D point
 * to a ray defined by (rayOrigin, unit rayDir).
 */
export function computePointToRay(
  px: number,
  py: number,
  pz: number,
  rayOrigin: Vec3,
  rayDir: Vec3
): { dist: number; alongRay: number; offsetX: number; offsetY: number; offsetZ: number } {
  const dx = px - rayOrigin.x;
  const dy = py - rayOrigin.y;
  const dz = pz - rayOrigin.z;
  const alongRay = dx * rayDir.x + dy * rayDir.y + dz * rayDir.z;

  if (alongRay <= 0) {
    return { dist: Math.hypot(dx, dy, dz), alongRay, offsetX: dx, offsetY: dy, offsetZ: dz };
  }

  const cx = rayOrigin.x + rayDir.x * alongRay;
  const cy = rayOrigin.y + rayDir.y * alongRay;
  const cz = rayOrigin.z + rayDir.z * alongRay;

  const ox = px - cx;
  const oy = py - cy;
  const oz = pz - cz;
  return {
    dist: Math.hypot(ox, oy, oz),
    alongRay,
    offsetX: ox,
    offsetY: oy,
    offsetZ: oz,
  };
}

/**
 * Respawns a leaf gracefully onto one of the overhanging tree branch spawn anchors.
 */
export function respawnLeaf(leaf: LeafState, anchors: ReadonlyArray<Vec3>, seed: number): void {
  const anchor = anchors[leaf.spawnIdx % anchors.length];
  const jx = Math.sin(seed * 12.9898) * 0.85;
  const jy = Math.cos(seed * 78.233) * 0.32;
  const jz = Math.sin(seed * 37.719) * 0.85;

  leaf.x = anchor.x + jx;
  leaf.y = anchor.y + jy;
  leaf.z = anchor.z + jz;
  leaf.vx = 0.08 * Math.sin(seed * 3.1);
  leaf.vy = -0.18 - Math.abs(Math.cos(seed * 5.7)) * 0.14;
  leaf.vz = 0.08 * Math.cos(seed * 2.3);
  leaf.vrx = Math.sin(seed * 1.9) * 1.1;
  leaf.vry = Math.cos(seed * 2.7) * 1.3;
  leaf.vrz = Math.sin(seed * 4.3) * 0.9;
  leaf.groundTimer = 0;
  leaf.settled = false;
}

/**
 * Advances a single leaf particle by `dt` seconds under gravity, aerodynamic
 * glide/flutter, ambient sanctuary breeze, and the localized mouse wind force-field.
 * Returns true if the cursor force-field actively influenced this leaf.
 */
export function stepLeafParticle(
  leaf: LeafState,
  dt: number,
  time: number,
  cursorField: CursorWindField,
  anchors: ReadonlyArray<Vec3>,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; floorY: number }
): boolean {
  let cursorAffected = false;

  // Check localized cursor wind force-field
  let fxCursor = 0;
  let fyCursor = 0;
  let fzCursor = 0;

  if (cursorField.active && cursorField.strength > 0.001) {
    const gustSpeed = Math.hypot(
      cursorField.gustVel.x,
      cursorField.gustVel.y,
      cursorField.gustVel.z
    );

    if (gustSpeed > 0.02) {
      const hit = computePointToRay(
        leaf.x,
        leaf.y,
        leaf.z,
        cursorField.rayOrigin,
        cursorField.rayDir
      );

      if (hit.alongRay > 0.5 && hit.dist < cursorField.radius) {
        cursorAffected = true;
        const t = 1.0 - hit.dist / cursorField.radius;
        const falloff = t * t * (3.0 - 2.0 * t); // smoothstep falloff

        // Directional push along cursor swipe + subtle swirling cross-vortex & updraft
        const invDist = 1.0 / Math.max(0.18, hit.dist);
        const swirlX = (cursorField.rayDir.y * hit.offsetZ - cursorField.rayDir.z * hit.offsetY) * invDist;
        const swirlY = (cursorField.rayDir.z * hit.offsetX - cursorField.rayDir.x * hit.offsetZ) * invDist;
        const swirlZ = (cursorField.rayDir.x * hit.offsetY - cursorField.rayDir.y * hit.offsetX) * invDist;

        const forceScale = falloff * cursorField.strength;
        fxCursor = (cursorField.gustVel.x * 2.4 + swirlX * gustSpeed * 0.45 + hit.offsetX * invDist * 0.6) * forceScale;
        fyCursor = (cursorField.gustVel.y * 1.9 + swirlY * gustSpeed * 0.35 + 0.85 * gustSpeed * 0.25) * forceScale;
        fzCursor = (cursorField.gustVel.z * 2.4 + swirlZ * gustSpeed * 0.45 + hit.offsetZ * invDist * 0.6) * forceScale;

        // If a leaf was resting on the floor, a nearby cursor gust lifts it right back into the air!
        if (leaf.settled && falloff * gustSpeed > 0.12) {
          leaf.settled = false;
          leaf.y = bounds.floorY + 0.05;
          leaf.vy += 0.45 + falloff * 0.9;
        }

        // Impart lively tumbling spin from the gust shear
        leaf.vrx += (cursorField.gustVel.y - cursorField.gustVel.z) * forceScale * 1.6 * dt;
        leaf.vry += (cursorField.gustVel.x + swirlY) * forceScale * 2.1 * dt;
        leaf.vrz += (cursorField.gustVel.x - cursorField.gustVel.y) * forceScale * 1.8 * dt;
      }
    }
  }

  if (leaf.settled) {
    leaf.groundTimer += dt;
    // Gentle floor rustle from ambient breeze
    leaf.ry += Math.sin(time * 1.4 + leaf.phase) * 0.04 * dt;
    if (leaf.groundTimer > 7.5 + (leaf.phase % 4.5)) {
      respawnLeaf(leaf, anchors, time * 13.7 + leaf.phase);
    }
    return cursorAffected;
  }

  const wind = sampleAmbientWind(leaf.x, leaf.y, leaf.z, time);

  // Organic side-to-side gliding flutter typical of falling dry autumn/oak leaves
  const flutterFreq = 2.1 + (leaf.phase % 0.9);
  const flutterX = Math.sin(time * flutterFreq + leaf.phase) * leaf.flutterAmp;
  const flutterZ = Math.cos(time * (flutterFreq * 0.82) + leaf.phase * 1.7) * leaf.flutterAmp;
  const liftY = Math.abs(Math.sin(time * flutterFreq + leaf.phase)) * 0.22;

  // Target aerodynamic forces: gentle gravity (-0.52 m/s^2) balanced by air drag & leaf lift
  const drag = 1.65;
  const ax = (wind.x + flutterX - leaf.vx) * drag + fxCursor;
  const ay = -0.54 + liftY + (wind.y - leaf.vy) * 1.9 + fyCursor;
  const az = (wind.z + flutterZ - leaf.vz) * drag + fzCursor;

  leaf.vx += ax * dt;
  leaf.vy += ay * dt;
  leaf.vz += az * dt;

  // Soft speed cap for numerical stability on large swipes
  const maxSpeed = 6.5;
  const speed = Math.hypot(leaf.vx, leaf.vy, leaf.vz);
  if (speed > maxSpeed) {
    const s = maxSpeed / speed;
    leaf.vx *= s;
    leaf.vy *= s;
    leaf.vz *= s;
  }

  leaf.x += leaf.vx * dt;
  leaf.y += leaf.vy * dt;
  leaf.z += leaf.vz * dt;

  // Softly damp angular spin toward gentle rhythmic rock & flutter
  const targetVrx = Math.cos(time * flutterFreq + leaf.phase) * 0.85;
  const targetVry = 0.45 + Math.sin(time * 0.9 + leaf.phase) * 0.4;
  const targetVrz = Math.sin(time * flutterFreq + leaf.phase) * 1.05;
  leaf.vrx += (targetVrx - leaf.vrx) * Math.min(1, 2.2 * dt);
  leaf.vry += (targetVry - leaf.vry) * Math.min(1, 1.8 * dt);
  leaf.vrz += (targetVrz - leaf.vrz) * Math.min(1, 2.2 * dt);

  leaf.rx += leaf.vrx * dt;
  leaf.ry += leaf.vry * dt;
  leaf.rz += leaf.vrz * dt;

  // Contain softly inside the dark chamber walls
  if (leaf.x < bounds.minX) {
    leaf.x = bounds.minX;
    leaf.vx = Math.abs(leaf.vx) * 0.35;
  } else if (leaf.x > bounds.maxX) {
    leaf.x = bounds.maxX;
    leaf.vx = -Math.abs(leaf.vx) * 0.35;
  }
  if (leaf.z < bounds.minZ) {
    leaf.z = bounds.minZ;
    leaf.vz = Math.abs(leaf.vz) * 0.35;
  } else if (leaf.z > bounds.maxZ) {
    leaf.z = bounds.maxZ;
    leaf.vz = -Math.abs(leaf.vz) * 0.35;
  }

  // Floor landing
  if (leaf.y <= bounds.floorY) {
    leaf.y = bounds.floorY;
    leaf.vx = 0;
    leaf.vy = 0;
    leaf.vz = 0;
    leaf.rx = Math.PI * 0.5 + Math.sin(leaf.phase) * 0.08;
    leaf.rz = Math.cos(leaf.phase) * 0.08;
    leaf.settled = true;
    leaf.groundTimer = 0;
  }

  return cursorAffected;
}

/**
 * Steps the entire falling-leaf ensemble and returns how many leaves felt the mouse gust.
 */
export function stepLeavesEnsemble(
  leaves: LeafState[],
  dt: number,
  time: number,
  cursorField: CursorWindField,
  anchors: ReadonlyArray<Vec3>,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; floorY: number }
): WindStepResult {
  let affected = 0;
  for (let i = 0; i < leaves.length; i++) {
    if (stepLeafParticle(leaves[i], dt, time, cursorField, anchors, bounds)) {
      affected++;
    }
  }
  return { affectedByCursorCount: affected };
}

/**
 * Computes target pendulum sway angles (rotX, rotZ) for a hanging vine strand
 * under ambient sanctuary breeze plus localized cursor wind force-field deflection.
 */
export function computeVineWindTarget(
  anchorX: number,
  anchorY: number,
  anchorZ: number,
  length: number,
  phase: number,
  time: number,
  cursorField: CursorWindField
): { targetRotX: number; targetRotZ: number; cursorHit: boolean } {
  const midY = anchorY - length * 0.55;
  const w = sampleAmbientWind(anchorX, midY, anchorZ, time);

  // Gentle organic pendulum sway from ambient draft
  let targetRotZ = -w.x * 0.24 + Math.sin(time * 1.15 + phase) * 0.06;
  let targetRotX = w.z * 0.24 + Math.cos(time * 0.92 + phase * 1.3) * 0.05;
  let cursorHit = false;

  if (cursorField.active && cursorField.strength > 0.001) {
    const gustSpeed = Math.hypot(
      cursorField.gustVel.x,
      cursorField.gustVel.y,
      cursorField.gustVel.z
    );
    if (gustSpeed > 0.03) {
      const hit = computePointToRay(
        anchorX,
        midY,
        anchorZ,
        cursorField.rayOrigin,
        cursorField.rayDir
      );
      const effRadius = cursorField.radius * 1.2;
      if (hit.alongRay > 0.4 && hit.dist < effRadius) {
        cursorHit = true;
        const t = 1.0 - hit.dist / effRadius;
        const falloff = t * t * (3.0 - 2.0 * t);
        targetRotZ += Math.max(-0.55, Math.min(0.55, -cursorField.gustVel.x * falloff * 0.16 * cursorField.strength));
        targetRotX += Math.max(-0.55, Math.min(0.55, cursorField.gustVel.z * falloff * 0.16 * cursorField.strength));
      }
    }
  }

  return { targetRotX, targetRotZ, cursorHit };
}

/**
 * Advances airborne cathedral dust motes in gentle light-shaft thermals,
 * swirling them cleanly in a vortex whenever the cursor wind force-field sweeps past.
 */
export function stepDustMotesWithWind(
  positions: Float32Array,
  velocities: Float32Array,
  dt: number,
  time: number,
  cursorField: CursorWindField,
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
): number {
  const count = Math.floor(positions.length / 3);
  const gustSpeed = cursorField.active
    ? Math.hypot(cursorField.gustVel.x, cursorField.gustVel.y, cursorField.gustVel.z)
    : 0;
  let affected = 0;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    let x = positions[i3];
    let y = positions[i3 + 1];
    let z = positions[i3 + 2];
    let vx = velocities[i3];
    let vy = velocities[i3 + 1];
    let vz = velocities[i3 + 2];

    const w = sampleAmbientWind(x, y, z, time + i * 0.03);
    let fx = (w.x * 0.35 - vx) * 1.4;
    let fy = (0.04 * Math.sin(time * 0.7 + i) + w.y * 0.5 - vy) * 1.4;
    let fz = (w.z * 0.35 - vz) * 1.4;

    if (cursorField.active && gustSpeed > 0.03) {
      const hit = computePointToRay(x, y, z, cursorField.rayOrigin, cursorField.rayDir);
      if (hit.alongRay > 0.5 && hit.dist < cursorField.radius * 1.1) {
        affected++;
        const t = 1.0 - hit.dist / (cursorField.radius * 1.1);
        const f = t * t * cursorField.strength;
        const invDist = 1.0 / Math.max(0.2, hit.dist);
        const swirlX = (cursorField.rayDir.y * hit.offsetZ - cursorField.rayDir.z * hit.offsetY) * invDist;
        const swirlY = (cursorField.rayDir.z * hit.offsetX - cursorField.rayDir.x * hit.offsetZ) * invDist;
        const swirlZ = (cursorField.rayDir.x * hit.offsetY - cursorField.rayDir.y * hit.offsetX) * invDist;

        fx += (cursorField.gustVel.x * 2.1 + swirlX * gustSpeed * 0.75) * f;
        fy += (cursorField.gustVel.y * 1.8 + swirlY * gustSpeed * 0.65) * f;
        fz += (cursorField.gustVel.z * 2.1 + swirlZ * gustSpeed * 0.75) * f;
      }
    }

    vx += fx * dt;
    vy += fy * dt;
    vz += fz * dt;

    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    // Soft periodic wrap inside the nave air volume
    if (x < bounds.minX) x = bounds.maxX;
    else if (x > bounds.maxX) x = bounds.minX;
    if (y < bounds.minY) y = bounds.maxY;
    else if (y > bounds.maxY) y = bounds.minY;
    if (z < bounds.minZ) z = bounds.maxZ;
    else if (z > bounds.maxZ) z = bounds.minZ;

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
    velocities[i3] = vx;
    velocities[i3 + 1] = vy;
    velocities[i3 + 2] = vz;
  }

  return affected;
}

