/**
 * Pure camera-focus framing and staggered 3D carved-stone typography animation math.
 * Decoupled from Three.js so every window's straight-on front zoom geometry
 * and monolithic stone entrance curve can be unit-tested deterministically.
 */

import { clamp, type Vec3 } from './optics';

export type PortfolioWindowId = 'design' | 'engineering' | 'video' | 'contact';

export const PORTFOLIO_WINDOW_ORDER: readonly PortfolioWindowId[] = [
  'design',
  'engineering',
  'video',
  'contact',
] as const;

export interface WindowFocusConfig {
  id: PortfolioWindowId;
  /** Index inside SanctuaryScene.windowRigs (1..4 are the 4 side allegorical windows) */
  rigIndex: number;
  /** Monumental carved 3D stone title displayed when focused */
  stoneTitle: string;
  /** Center of the stained-glass window in world space */
  windowCenter: Vec3;
  /** Outward-pointing unit normal (toward exterior sunlight) */
  outwardNormal: Vec3;
  /** Inward-pointing unit normal (into the sanctuary hall, facing the viewer) */
  inwardNormal: Vec3;
  /** Y rotation in radians so an object facing +Z faces straight out into the room */
  facingYawRad: number;
  /** Straight-on front camera position */
  cameraPos: Vec3;
  /** Straight-on camera lookAt target */
  cameraLookAt: Vec3;
  /** Camera field of view in degrees */
  cameraFov: number;
  /** World-space anchor for the animated 3D carved stone title in front of the window */
  stoneAnchor: Vec3;
  /** Subtle normalized sun aim bias (nx, ny) so the focused stained-glass window glows richly */
  sunAimBias: { x: number; y: number };
}

const FOCUS_DISTANCE = 7.75;
const STONE_FORWARD_OFFSET = 1.62;

function buildSideWindowConfig(
  id: PortfolioWindowId,
  rigIndex: number,
  stoneTitle: string,
  x: number,
  y: number,
  z: number,
  outwardX: -1 | 1
): WindowFocusConfig {
  const inwardX = -outwardX;
  const facingYawRad = outwardX < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  return {
    id,
    rigIndex,
    stoneTitle,
    windowCenter: { x, y, z },
    outwardNormal: { x: outwardX, y: 0, z: 0 },
    inwardNormal: { x: inwardX, y: 0, z: 0 },
    facingYawRad,
    cameraPos: {
      x: x + inwardX * FOCUS_DISTANCE,
      y: y - 0.12,
      z,
    },
    cameraLookAt: { x, y: y - 0.12, z },
    cameraFov: 56,
    stoneAnchor: {
      x: x + inwardX * STONE_FORWARD_OFFSET,
      y: y - 1.12,
      z,
    },
    // Bias exterior sunlight smoothly toward the focused wall's outer side so its stained glass blazes
    sunAimBias: {
      x: outwardX * 0.86,
      y: -0.05,
    },
  };
}

export const WINDOW_FOCUS_CONFIGS: Record<PortfolioWindowId, WindowFocusConfig> = {
  // Window 1: Left Rear — Graphic Design (Leonardo da Vinci Sacred Geometry)
  design: buildSideWindowConfig('design', 1, 'GRAPHIC DESIGN', -6.45, 4.55, -5.2, -1),
  // Window 2: Left Front — Developing & Programming (Medieval Clockwork Gears)
  engineering: buildSideWindowConfig('engineering', 2, 'DEVELOPING', -6.45, 4.55, 0.35, -1),
  // Window 3: Right Rear — Video Editing & Motion (Magic Lantern Prism & Zoetrope)
  video: buildSideWindowConfig('video', 3, 'VIDEO EDITING', 6.45, 4.55, -5.2, 1),
  // Window 4: Right Front — Contact & Connections (Heraldic Messenger Dove & Scroll)
  contact: buildSideWindowConfig('contact', 4, 'CONNECTIONS', 6.45, 4.55, 0.35, 1),
};

export function windowIdToChamber(
  id: PortfolioWindowId
): 'corridor' | 'library' | 'mirror' | null {
  if (id === 'design') return 'corridor';
  if (id === 'engineering') return 'library';
  if (id === 'video') return 'mirror';
  return null;
}

export function getWindowFocusConfig(id: PortfolioWindowId): WindowFocusConfig {
  return WINDOW_FOCUS_CONFIGS[id];
}

export function rigIndexToWindowId(rigIndex: number): PortfolioWindowId | null {
  for (const id of PORTFOLIO_WINDOW_ORDER) {
    if (WINDOW_FOCUS_CONFIGS[id].rigIndex === rigIndex) {
      return id;
    }
  }
  return null;
}

export interface StoneLetterPose {
  /** Normalized entrance completion 0..1 */
  progress: number;
  /** Local vertical offset in meters (rises from below into architectural rest) */
  offsetY: number;
  /** Local depth offset along +Z (emerges forward from the window glass toward the camera) */
  offsetZ: number;
  /** Local pitch tilt in radians (tilts smoothly upright as the carved stone locks in) */
  rotX: number;
  /** Local uniform scale factor (grows cleanly from 0.001 to 1.0) */
  scale: number;
  /** Whether the mesh should be rendered */
  visible: boolean;
}

/**
 * Computes the staggered, monolithic carved-stone entrance pose for a single 3D letter.
 * Starts shortly after the camera begins zooming onto the window, staggering center-outward
 * or left-to-right so each heavy stone glyph emerges forward and locks into place with weight.
 */
export function computeStoneLetterPose(
  letterIndex: number,
  totalLetters: number,
  focusElapsedSec: number
): StoneLetterPose {
  if (focusElapsedSec <= 0.001 || totalLetters <= 0) {
    return {
      progress: 0,
      offsetY: -0.65,
      offsetZ: -0.85,
      rotX: 0.42,
      scale: 0.001,
      visible: false,
    };
  }

  // Slight delay while the camera swings toward the window, then staggered wave across letters
  const baseDelay = 0.22;
  const stepDelay = Math.min(0.055, 0.48 / Math.max(1, totalLetters));
  const duration = 0.68;

  const rawT = (focusElapsedSec - (baseDelay + letterIndex * stepDelay)) / duration;
  if (rawT <= 0) {
    return {
      progress: 0,
      offsetY: -0.65,
      offsetZ: -0.85,
      rotX: 0.42,
      scale: 0.001,
      visible: false,
    };
  }

  const t = clamp(rawT, 0, 1);
  // Heavy architectural ease-out with subtle carved-stone overshoot settle
  const inv = 1 - t;
  const easeOutCubic = 1 - inv * inv * inv;
  const settleOvershoot = Math.sin(t * Math.PI) * 0.06 * (1 - t);

  const offsetY = -0.62 * (1 - easeOutCubic) + settleOvershoot * 0.35;
  const offsetZ = -0.88 * (1 - easeOutCubic) + settleOvershoot * 0.75;
  const rotX = 0.38 * (1 - easeOutCubic);
  const scale = Math.max(0.001, 0.45 + 0.55 * easeOutCubic);

  return {
    progress: t,
    offsetY,
    offsetZ,
    rotX,
    scale,
    visible: true,
  };
}
