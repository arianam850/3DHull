/**
 * Pure decoupled spatial math for the 3 Underground Medieval Chambers:
 * 1. Graphic Design Ancient Gallery Corridor (dynamic frame bays & mysterious terminus clamp)
 * 2. Developing Underground Library Grimoire (realistic 3D curling parchment paper physics)
 * 3. Video Editing Medieval Bedchamber & Magic Mirror (cinematic entry sweep & focus framing)
 */

import { clamp, type Vec3 } from './optics';
import type { DisciplineRoomId } from '../data/portfolioTypes';

/** Base floor Y coordinate for all underground chambers sitting beneath the Cathedral Sanctuary */
export const BASEMENT_FLOOR_Y = -20.0;

/** Distinct horizontal offsets beneath the sanctuary so each chamber is spatially isolated */
export const CHAMBER_ORIGINS: Record<DisciplineRoomId, Vec3> = {
  corridor: { x: -24, y: BASEMENT_FLOOR_Y, z: 0 },
  library: { x: 0, y: BASEMENT_FLOOR_Y, z: 0 },
  mirror: { x: 24, y: BASEMENT_FLOOR_Y, z: 0 },
};

export interface CorridorFrameSlot {
  index: number;
  side: -1 | 1; // -1 = left wall, +1 = right wall
  bayIndex: number;
  /** Local position inside the corridor group */
  position: Vec3;
  /** Y rotation so frame faces inward toward the corridor aisle */
  rotationY: number;
}

export interface CorridorLayout {
  bayCount: number;
  bayLength: number;
  corridorWidth: number;
  totalLength: number;
  /** Local Z coordinate of the mysterious dark/luminous terminus mist wall */
  terminusZ: number;
  /** Maximum local travel distance along -Z the visitor can walk before hitting the terminus boundary */
  maxWalkDistance: number;
  slots: CorridorFrameSlot[];
}

export const CORRIDOR_BAY_LENGTH = 4.6;
export const CORRIDOR_WIDTH = 6.2;

/**
 * Computes the exact architectural length, frame coordinates, and terminus boundary
 * for the Underground Medieval Picture Corridor based on the number of Graphic Design works.
 * The visitor cannot walk past the last artwork unless the owner adds more works!
 */
export function computeCorridorLayout(itemCount: number): CorridorLayout {
  const safeCount = Math.max(0, Math.floor(itemCount));
  // Minimum 2 architectural bays so even an empty corridor feels like an atmospheric medieval threshold
  const bayCount = Math.max(2, Math.ceil(safeCount / 2));
  const startZ = -3.8;
  const slots: CorridorFrameSlot[] = [];

  for (let i = 0; i < safeCount; i++) {
    const bayIndex = Math.floor(i / 2);
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const z = startZ - bayIndex * CORRIDOR_BAY_LENGTH;
    slots.push({
      index: i,
      side,
      bayIndex,
      position: {
        x: side * (CORRIDOR_WIDTH * 0.5 - 0.14),
        y: 2.55,
        z,
      },
      rotationY: side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
    });
  }

  // Terminus portal sits 1 bay past the final populated bay, veiled in mist & light/shadow
  const lastPopulatedBay = Math.max(0, Math.ceil(safeCount / 2) - 1);
  const terminusZ = startZ - (lastPopulatedBay + 1) * CORRIDOR_BAY_LENGTH - 1.4;
  const totalLength = Math.abs(terminusZ) + 4.5;
  // Clamp camera comfortably before the misty terminus so visitors see the final pair + mysterious end
  const maxWalkDistance = Math.max(1.8, lastPopulatedBay * CORRIDOR_BAY_LENGTH + 1.15);

  return {
    bayCount,
    bayLength: CORRIDOR_BAY_LENGTH,
    corridorWidth: CORRIDOR_WIDTH,
    totalLength,
    terminusZ,
    maxWalkDistance,
    slots,
  };
}

export function clampCorridorWalk(distance: number, itemCount: number): number {
  const layout = computeCorridorLayout(itemCount);
  return clamp(distance, 0, layout.maxWalkDistance);
}

/**
 * Computes the 3D position of a vertex on a turning parchment page mesh!
 * - `u` in [0, 1]: horizontal distance from the book spine (`0` = pinned spine gutter, `1` = outer fore-edge)
 * - `v` in [0, 1]: vertical position along page height (`0` = bottom edge, `1` = top edge)
 * - `flipProgress` in [0, 1]: `0` = resting flat on right page, `1` = flipped flat onto left page
 *
 * Models authentic parchment paper physics:
 * - Spine edge (`u = 0`) stays anchored at the central crease (`x = 0, y = 0`)
 * - Outer edge lags slightly behind the inner arch to create realistic paper flex & corner curl
 * - Gentle book-gutter arch lift gives tangible thick-paper volume!
 */
export function computePageCurlVertex(
  u: number,
  v: number,
  pageWidth: number,
  pageHeight: number,
  flipProgress: number
): Vec3 {
  const t = clamp(flipProgress, 0, 1);
  const uu = clamp(u, 0, 1);
  const vv = clamp(v, 0, 1);

  // Subtle diagonal corner lag (lower-outer corner leads slightly like a real hand turning a heavy parchment page)
  const midCurve = Math.sin(t * Math.PI);
  const cornerLead = (1 - vv) * 0.14 * midCurve;
  const localT = clamp(t + cornerLead * uu - 0.16 * uu * midCurve, 0, 1);

  // Rotation angle around spine: 0 rad = flat right (+X), PI rad = flat left (-X)
  const angle = localT * Math.PI;

  // Natural paper bowing / arch while turning + subtle resting spine-gutter pillow curve
  const turnBow = Math.sin(uu * Math.PI) * 0.19 * midCurve;
  const restGutterArch = Math.sin(uu * Math.PI) * 0.042 * (1 - midCurve * 0.6);

  const radial = uu * pageWidth;
  const x = Math.cos(angle) * radial;
  // Local Y is upward thickness off the book surface; local Z is along the page height
  const y = Math.sin(angle) * radial + turnBow + restGutterArch;
  const z = (0.5 - vv) * pageHeight;

  return { x, y, z };
}

export interface ChamberCameraPose {
  position: Vec3;
  lookAt: Vec3;
  fov: number;
}

/**
 * Returns the curated camera pose inside each underground medieval chamber.
 */
export function computeChamberCameraPose(
  room: DisciplineRoomId,
  options: {
    corridorWalkDist: number;
    corridorFocusedFrameIndex: number | null;
    corridorItemCount: number;
    mirrorIntroProgress: number; // 0 = bedroom entrance, 1 = focused straight-on Magic Mirror
  }
): ChamberCameraPose {
  const origin = CHAMBER_ORIGINS[room];

  if (room === 'corridor') {
    const layout = computeCorridorLayout(options.corridorItemCount);
    if (
      options.corridorFocusedFrameIndex !== null &&
      options.corridorFocusedFrameIndex >= 0 &&
      options.corridorFocusedFrameIndex < layout.slots.length
    ) {
      const slot = layout.slots[options.corridorFocusedFrameIndex];
      const inwardX = -slot.side;
      return {
        position: {
          x: origin.x + slot.position.x + inwardX * 3.55,
          y: origin.y + slot.position.y - 0.04,
          z: origin.z + slot.position.z + slot.side * 0.45,
        },
        lookAt: {
          x: origin.x + slot.position.x,
          y: origin.y + slot.position.y - 0.04,
          z: origin.z + slot.position.z + slot.side * 0.45,
        },
        fov: 50,
      };
    }

    const walk = clamp(options.corridorWalkDist, 0, layout.maxWalkDistance);
    return {
      position: {
        x: origin.x,
        y: origin.y + 2.45,
        z: origin.z + 1.4 - walk,
      },
      lookAt: {
        x: origin.x,
        y: origin.y + 2.38,
        z: origin.z - 6.8 - walk,
      },
      fov: 54,
    };
  }

  if (room === 'library') {
    // Intimate overhead-angled focus straight onto the open 3D parchment grimoire on the carved oak lectern
    return {
      position: {
        x: origin.x,
        y: origin.y + 2.95,
        z: origin.z + 2.08,
      },
      lookAt: {
        x: origin.x,
        y: origin.y + 1.38,
        z: origin.z - 0.12,
      },
      fov: 44,
    };
  }

  // Video Editing Bedchamber: smooth animated glide from cozy medieval bedchamber view to straight-on Magic Mirror focus
  const p = clamp(options.mirrorIntroProgress, 0, 1);
  const ease = 1 - Math.pow(1 - p, 3);
  const startPos = { x: origin.x - 2.8, y: origin.y + 2.85, z: origin.z + 5.1 };
  const endPos = { x: origin.x, y: origin.y + 2.34, z: origin.z + 1.52 };
  const startLook = { x: origin.x + 0.35, y: origin.y + 2.15, z: origin.z - 2.6 };
  const endLook = { x: origin.x, y: origin.y + 2.24, z: origin.z - 3.6 };

  return {
    position: {
      x: startPos.x + (endPos.x - startPos.x) * ease,
      y: startPos.y + (endPos.y - startPos.y) * ease,
      z: startPos.z + (endPos.z - startPos.z) * ease,
    },
    lookAt: {
      x: startLook.x + (endLook.x - startLook.x) * ease,
      y: startLook.y + (endLook.y - startLook.y) * ease,
      z: startLook.z + (endLook.z - startLook.z) * ease,
    },
    fov: 54 - 6 * ease,
  };
}
