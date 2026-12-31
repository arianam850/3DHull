/**
 * Pure 3D medieval hanging cloth banner physics simulation.
 * Decoupled from Three.js for fast deterministic unit testing.
 *
 * Models a vertically hanging tapestry pinned along its top wrought-iron rod (v = 1),
 * billowing smoothly under the ambient cathedral draft and swelling/deflecting
 * physically whenever the mouse-cursor 3D wind force-field sweeps nearby.
 */

import { computePointToRay, sampleAmbientWind, type CursorWindField } from './windPhysics';

export interface BannerClothState {
  cols: number;
  rows: number;
  width: number;
  height: number;
  /** World-space center of the top hanging rod */
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  /** Per-vertex local dynamic displacement (dx, dy, dz) in meters */
  dispX: Float32Array;
  dispY: Float32Array;
  dispZ: Float32Array;
  /** Per-vertex velocity for damped elastic cloth inertia */
  velX: Float32Array;
  velY: Float32Array;
  velZ: Float32Array;
  /** Decaying ripple impulse triggered when user clicks the banner to switch flags */
  clickRipple: number;
}

export function createBannerClothState(
  cols: number,
  rows: number,
  width: number,
  height: number,
  anchor: { x: number; y: number; z: number }
): BannerClothState {
  const count = (cols + 1) * (rows + 1);
  return {
    cols,
    rows,
    width,
    height,
    anchorX: anchor.x,
    anchorY: anchor.y,
    anchorZ: anchor.z,
    dispX: new Float32Array(count),
    dispY: new Float32Array(count),
    dispZ: new Float32Array(count),
    velX: new Float32Array(count),
    velY: new Float32Array(count),
    velZ: new Float32Array(count),
    clickRipple: 0,
  };
}

/**
 * Triggers a lively medieval cloth snap/flutter wave across the banner
 * (e.g. when the user clicks the banner to switch its nation/language).
 */
export function triggerBannerClickWave(cloth: BannerClothState): void {
  cloth.clickRipple = 1.0;
}

/**
 * Steps the 3D banner cloth vertices by `dt` seconds and writes the deformed local
 * vertex coordinates into `outPositions` (standard PlaneGeometry vertex order:
 * row 0 = top pinned rod at y = 0, row `rows` = bottom tattered hem at y = -height).
 *
 * Returns `{ maxWindDisplacement, cursorAffected }` for telemetry & testing.
 */
export function stepBannerCloth(
  cloth: BannerClothState,
  outPositions: Float32Array,
  dt: number,
  time: number,
  cursorField: CursorWindField
): { maxWindDisplacement: number; cursorAffected: boolean } {
  const { cols, rows, width, height, anchorX, anchorY, anchorZ } = cloth;
  const gustSpeed = cursorField.active
    ? Math.hypot(cursorField.gustVel.x, cursorField.gustVel.y, cursorField.gustVel.z)
    : 0;

  cloth.clickRipple *= Math.exp(-3.2 * dt);

  let maxWindDisplacement = 0;
  let cursorAffected = false;

  const springK = 22.0;
  const damping = 5.4;

  for (let r = 0; r <= rows; r++) {
    // hangFactor = 0 at top iron rod (strictly pinned), 1 at bottom tattered hem
    const hangFactor = r / rows;
    const flexibility = Math.pow(hangFactor, 1.45);
    const baseY = r === 0 ? 0 : -hangFactor * height;

    for (let c = 0; c <= cols; c++) {
      const idx = r * (cols + 1) + c;
      const u = c / cols; // 0..1 across banner width
      const baseX = (u - 0.5) * width;

      // Top row pinned solidly to the wrought-iron rod rings
      if (r === 0) {
        cloth.dispX[idx] = 0;
        cloth.dispY[idx] = 0;
        cloth.dispZ[idx] = 0;
        outPositions[idx * 3] = baseX;
        outPositions[idx * 3 + 1] = baseY;
        outPositions[idx * 3 + 2] = 0;
        continue;
      }

      const wx = anchorX + baseX + cloth.dispX[idx];
      const wy = anchorY + baseY + cloth.dispY[idx];
      const wz = anchorZ + cloth.dispZ[idx];

      // 1. Gentle ambient medieval chamber draft creating traveling silk/linen folds
      const w = sampleAmbientWind(wx, wy, wz, time);
      const wavePrimary = Math.sin(time * 2.2 - hangFactor * 4.4 + u * 2.6);
      const waveSecondary = Math.cos(time * 3.4 - hangFactor * 6.8 - u * 4.2);
      const edgeCurl = (Math.abs(u - 0.5) * 2.0) * 0.028 * hangFactor;

      // Click-switch tactile cloth ripple sweeping down from the rod
      const rippleWave =
        cloth.clickRipple *
        Math.sin(hangFactor * 9.5 - time * 16.0) *
        0.16 *
        flexibility;

      // Target resting billowing displacement from ambient breeze
      let targetX = (w.x * 0.14 + waveSecondary * 0.022) * flexibility;
      let targetZ =
        (0.055 + w.z * 0.24 + wavePrimary * 0.068 + waveSecondary * 0.022) * flexibility +
        edgeCurl +
        rippleWave;

      // 2. Localized Mouse Cursor 3D Wind Force-Field interaction!
      if (cursorField.active && gustSpeed > 0.025 && cursorField.strength > 0.001) {
        const hit = computePointToRay(wx, wy, wz, cursorField.rayOrigin, cursorField.rayDir);
        const effRadius = cursorField.radius * 1.15;
        if (hit.alongRay > 0.4 && hit.dist < effRadius) {
          cursorAffected = true;
          const t = 1.0 - hit.dist / effRadius;
          const falloff = t * t * (3.0 - 2.0 * t);
          const windScale = falloff * cursorField.strength * flexibility;

          // Push banner cloth laterally along mouse swipe + billow outward (+Z away from stone wall)
          targetX += Math.max(-0.55, Math.min(0.55, cursorField.gustVel.x * 0.18 * windScale));
          const billowOut =
            (Math.abs(cursorField.gustVel.x) * 0.14 +
              Math.abs(cursorField.gustVel.y) * 0.10 +
              Math.max(0, cursorField.gustVel.z) * 0.22 +
              0.24 * gustSpeed * 0.12) *
            windScale;
          targetZ += Math.max(-0.08, Math.min(0.68, billowOut));
        }
      }

      // Clamp targetZ so cloth never penetrates backward into the solid back stone wall (z >= -0.02)
      targetZ = Math.max(-0.015, targetZ);

      // Foreshortening lift (when cloth billows outward in X/Z, bottom hem lifts realistically in +Y)
      const lateralSq = targetX * targetX + targetZ * targetZ;
      const targetY = Math.min(0.32, lateralSq * 0.28 * hangFactor);

      // Damped harmonic cloth integration
      const ax = (targetX - cloth.dispX[idx]) * springK - cloth.velX[idx] * damping;
      const ay = (targetY - cloth.dispY[idx]) * springK - cloth.velY[idx] * damping;
      const az = (targetZ - cloth.dispZ[idx]) * springK - cloth.velZ[idx] * damping;

      cloth.velX[idx] += ax * dt;
      cloth.velY[idx] += ay * dt;
      cloth.velZ[idx] += az * dt;

      cloth.dispX[idx] += cloth.velX[idx] * dt;
      cloth.dispY[idx] += cloth.velY[idx] * dt;
      cloth.dispZ[idx] = Math.max(-0.015, cloth.dispZ[idx] + cloth.velZ[idx] * dt);

      const mag = Math.hypot(cloth.dispX[idx], cloth.dispY[idx], cloth.dispZ[idx]);
      if (mag > maxWindDisplacement) {
        maxWindDisplacement = mag;
      }

      outPositions[idx * 3] = baseX + cloth.dispX[idx];
      outPositions[idx * 3 + 1] = baseY + cloth.dispY[idx];
      outPositions[idx * 3 + 2] = cloth.dispZ[idx];
    }
  }

  return { maxWindDisplacement, cursorAffected };
}
