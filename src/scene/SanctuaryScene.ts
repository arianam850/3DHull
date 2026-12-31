import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  clamp,
  cursorToSunDirection,
  dampValue,
  type CameraPresetId,
  type GlassMotif,
  type Vec3,
} from './optics';
import {
  createAntiqueGlassNormalMap,
  createBarkTextureMaps,
  createBotanicalLeafTexture,
  createCathedralGlassTexture,
  createCathedralMasonryMaps,
  createRosetteGlassTexture,
  createSideLancetTexture,
  createStoneTileMaps,
} from './stainedGlassTextures';
import {
  createSanctuarySurfaceMaterial,
  createSkylightShaftMaterial,
  createStainedGlassMaterial,
  createVolumetricBeamMaterial,
  type ProjectedWindowUniformData,
} from './shaders';
import {
  buildAncientTreeRig,
  buildRuinedRoofAndMasonry,
  createCurvedLeafGeometry,
  type CanopyLeafAnchor,
  type HangingVineRig,
} from './ruinedCanopy';
import {
  computePointToRay,
  computeVineWindTarget,
  sampleAmbientWind,
  stepDustMotesWithWind,
  stepLeavesEnsemble,
  type CursorWindField,
  type LeafState,
} from './windPhysics';
import { createAllegoricalSideWindowTextures } from './allegoricalWindows';
import {
  createBannerClothBumpMap,
  createWeatheredBannerTexture,
} from './bannerTextures';
import {
  createBannerClothState,
  stepBannerCloth,
  triggerBannerClickWave,
  type BannerClothState,
} from './bannerPhysics';
import { LANGUAGE_ORDER, type LanguageCode } from '../i18n/languages';
import {
  getWindowFocusConfig,
  PORTFOLIO_WINDOW_ORDER,
  rigIndexToWindowId,
  windowIdToChamber,
  type PortfolioWindowId,
} from './windowFocus';
import {
  buildCarvedStoneTitle,
  type CarvedStoneTitleRig,
} from './stoneTypography';
import type {
  DevelopingWorkItem,
  DisciplineRoomId,
  GraphicWorkItem,
  PortfolioData,
} from '../data/portfolioTypes';
import {
  clampCorridorWalk,
  computeChamberCameraPose,
  computeCorridorLayout,
} from './undergroundMath';
import {
  buildBedchamberMirrorRig,
  buildGraphicCorridorRig,
  buildLibraryBookRig,
  type BedchamberMirrorRig,
  type GraphicCorridorRig,
  type LibraryBookRig,
  type MirrorScreenBounds,
} from './undergroundChambers';
import {
  createUndergroundSurfaceTextures,
  type UndergroundSurfaceTexturePack,
} from './chamberTextures';
import { buildAntiqueGramophoneRig, type GramophoneRig } from './gramophoneRig';

export interface SanctuaryStateSnapshot {
  azimuthDeg: number;
  elevationDeg: number;
  cameraYawDeg: number;
  cameraPitchDeg: number;
  windAffectedLeaves: number;
  bannerWindCm: number;
  bannerCursorAffected: boolean;
  bannerHovered: boolean;
  bannerScreenX: number;
  bannerScreenY: number;
  gramophoneHovered: boolean;
  gramophoneScreenX: number;
  gramophoneScreenY: number;
  mainWindowHovered: boolean;
  mainWindowScreenX: number;
  mainWindowScreenY: number;
  portfolio2DActive: boolean;
  focusedWindow: PortfolioWindowId | 'none';
  hoveredWindow: PortfolioWindowId | 'none';
  stoneRevealPct: number;
  activeChamber: DisciplineRoomId | 'none';
  descentFade: number;
  corridorWalkPct: number;
  corridorAtTerminus: boolean;
  bookPageIndex: number;
  mirrorReady: boolean;
  windowScreenPoints: Record<PortfolioWindowId, { x: number; y: number }>;
  isSoftwareGl: boolean;
}

export interface SanctuarySceneOptions {
  container: HTMLElement;
  initialMotif: GlassMotif;
  initialPreset: CameraPresetId;
  initialDispersion: number;
  initialIntensity: number;
  initialSolarDrift: boolean;
  initialLanguage: LanguageCode;
  initialPortfolio: PortfolioData;
  initialGramophonePlaying?: boolean;
  onTelemetry?: (snapshot: SanctuaryStateSnapshot) => void;
  onBannerClick?: () => void;
  onBannerHoverChange?: (hovered: boolean) => void;
  onGramophoneClick?: () => void;
  onGramophoneHoverChange?: (hovered: boolean) => void;
  onMainWindowHoverChange?: (hovered: boolean) => void;
  onEnterPortfolio2D?: (source: PortfolioWindowId | 'main') => void;
  onExitPortfolio2D?: () => void;
  onWindowFocusChange?: (windowId: PortfolioWindowId | null) => void;
  onWindowHoverChange?: (windowId: PortfolioWindowId | null) => void;
  onChamberChange?: (room: DisciplineRoomId | null) => void;
  onDescentFadeChange?: (opacity: number) => void;
  onCorridorFrameSelect?: (index: number | null) => void;
  onBookPageChange?: (index: number) => void;
  onMirrorBoundsChange?: (bounds: MirrorScreenBounds) => void;
}

interface CameraPresetTarget {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetTarget> = {
  // Dramatic wide architectural framing: grand Gothic window, shattered ceiling breach + overhanging ancient tree, glowing side cloisters, visible god rays, and caustic floor
  sanctuary: {
    position: new THREE.Vector3(0.35, 2.55, 6.75),
    lookAt: new THREE.Vector3(-0.2, 3.25, -4.5),
    fov: 58,
  },
  // Low tactile floor perspective: glowing tiled floor caustics + falling leaves skittering across stained-glass light
  caustics: {
    position: new THREE.Vector3(-1.35, 1.35, 3.85),
    lookAt: new THREE.Vector3(0.35, 1.35, -5.2),
    fov: 54,
  },
  // Hero vertical close-up on the monumental Gothic pointed arch, glossy crown glass & rose medallion
  rose: {
    position: new THREE.Vector3(0, 4.35, -1.35),
    lookAt: new THREE.Vector3(0, 4.85, -9.55),
    fov: 48,
  },
  // Sweeping diagonal cloister vista looking up toward the broken roof, reaching ancient boughs & side stained-glass windows
  cloister: {
    position: new THREE.Vector3(4.35, 2.75, 5.1),
    lookAt: new THREE.Vector3(-3.2, 4.2, -3.6),
    fov: 58,
  },
};

interface WindowRig {
  center: THREE.Vector3;
  outwardNormal: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  width: number;
  height: number;
  archStyle: number; // 0 = gothic pointed, 1 = segmental
  texIndex: number; // 0 = back main, 1 = side lancet
  glassMaterial: THREE.ShaderMaterial;
  beamGroup: THREE.Group;
  beamMaterials: THREE.ShaderMaterial[];
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecD = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _eulerA = new THREE.Euler();
const _scaleA = new THREE.Vector3();
const _mat4A = new THREE.Matrix4();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _negZ = new THREE.Vector3(0, 0, -1);

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

/**
 * Builds a composite multi-part 3D Gothic pointed-arch stone surround (plinth sill,
 * clustered side colonnettes with molded bases & capitals, deep splayed stone jambs,
 * and extruded Gothic pointed archivolt hood-molding).
 */
function buildGothicWindowFrame(
  width: number,
  height: number,
  stoneMat: THREE.Material,
  darkTrimMat: THREE.Material,
  archStyle: 'gothic' | 'segmental'
): THREE.Group {
  const group = new THREE.Group();
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const frameDepth = 0.54;
  const rimWidth = 0.34;

  const outerShape = new THREE.Shape();
  const innerHole = new THREE.Path();

  const buildArchContour = (
    path: THREE.Shape | THREE.Path,
    hw: number,
    hh: number,
    inset: number,
    clockwise: boolean
  ) => {
    const w = hw - inset;
    const bottom = -hh + inset * 0.35;
    const top = hh - inset;
    const springRatio = archStyle === 'gothic' ? 0.64 : 0.78;
    const springY = bottom + (top - bottom) * springRatio;
    const steps = 28;
    const pts: THREE.Vector2[] = [];

    pts.push(new THREE.Vector2(-w, bottom));
    pts.push(new THREE.Vector2(-w, springY));

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const dx = 1.0 - t;
      let ny: number;
      if (archStyle === 'segmental') {
        ny = Math.sqrt(Math.max(0, 1.0 - dx * dx * 0.90));
      } else {
        const maxY = Math.sqrt(
          Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx))
        );
        ny = maxY * 0.35 + Math.max(0, 1.0 - Math.pow(dx, 1.55)) * 0.65;
      }
      pts.push(new THREE.Vector2(-w + t * w, springY + ny * (top - springY)));
    }
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const dx = t;
      let ny: number;
      if (archStyle === 'segmental') {
        ny = Math.sqrt(Math.max(0, 1.0 - dx * dx * 0.90));
      } else {
        const maxY = Math.sqrt(
          Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx))
        );
        ny = maxY * 0.35 + Math.max(0, 1.0 - Math.pow(dx, 1.55)) * 0.65;
      }
      pts.push(new THREE.Vector2(t * w, springY + ny * (top - springY)));
    }
    pts.push(new THREE.Vector2(w, bottom));

    if (clockwise) pts.reverse();
    path.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      path.lineTo(pts[i].x, pts[i].y);
    }
    path.closePath();
  };

  buildArchContour(outerShape, halfW + rimWidth, halfH + rimWidth, 0, false);
  buildArchContour(innerHole, halfW, halfH, 0.01, true);
  outerShape.holes.push(innerHole);

  const archGeom = new THREE.ExtrudeGeometry(outerShape, {
    depth: frameDepth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 16,
  });
  archGeom.translate(0, 0, -0.05);
  group.add(new THREE.Mesh(archGeom, stoneMat));

  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(width + rimWidth * 2.5, 0.24, frameDepth + 0.26),
    darkTrimMat
  );
  sill.position.set(0, -halfH - 0.08, frameDepth * 0.5);
  group.add(sill);

  const subSill = new THREE.Mesh(
    new THREE.BoxGeometry(width + rimWidth * 2.1, 0.14, frameDepth + 0.12),
    stoneMat
  );
  subSill.position.set(0, -halfH - 0.26, frameDepth * 0.42);
  group.add(subSill);

  const shaftH = height * (archStyle === 'gothic' ? 0.64 : 0.78);
  const shaftGeom = new THREE.CylinderGeometry(0.11, 0.12, shaftH, 12);
  const capGeom = new THREE.CylinderGeometry(0.18, 0.12, 0.24, 12);
  const baseGeom = new THREE.CylinderGeometry(0.13, 0.19, 0.26, 12);

  for (const side of [-1, 1]) {
    const xPos = side * (halfW + rimWidth * 0.62);
    const shaftY = -halfH + shaftH * 0.5;

    const shaft = new THREE.Mesh(shaftGeom, darkTrimMat);
    shaft.position.set(xPos, shaftY, frameDepth * 0.72);
    group.add(shaft);

    const cap = new THREE.Mesh(capGeom, stoneMat);
    cap.position.set(xPos, -halfH + shaftH + 0.04, frameDepth * 0.72);
    group.add(cap);

    const base = new THREE.Mesh(baseGeom, stoneMat);
    base.position.set(xPos, -halfH + 0.12, frameDepth * 0.72);
    group.add(base);
  }

  return group;
}

/**
 * Builds a tall composite 3D clustered Gothic wall pier.
 */
function buildGothicPier(height: number, stoneMat: THREE.Material, darkTrimMat: THREE.Material): THREE.Group {
  const pier = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.75, 0.86), darkTrimMat);
  plinth.position.y = 0.375;
  pier.add(plinth);

  const subPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.68), stoneMat);
  subPlinth.position.y = 0.89;
  pier.add(subPlinth);

  const mainShaftH = height - 1.5;
  const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, mainShaftH, 8), stoneMat);
  mainShaft.position.y = 1.03 + mainShaftH * 0.5;
  pier.add(mainShaft);

  const colGeom = new THREE.CylinderGeometry(0.095, 0.105, mainShaftH, 10);
  const offsets: [number, number][] = [
    [0.24, 0],
    [-0.24, 0],
    [0, 0.24],
    [0, -0.24],
  ];
  for (const [ox, oz] of offsets) {
    const col = new THREE.Mesh(colGeom, darkTrimMat);
    col.position.set(ox, 1.03 + mainShaftH * 0.5, oz);
    pier.add(col);
  }

  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.30, 0.48, 8), darkTrimMat);
  capital.position.y = height - 0.24;
  pier.add(capital);

  return pier;
}

/**
 * Builds either an intact Gothic pointed vault rib or a fractured ruined rib
 * snapped open across the collapsed left-center ceiling breach.
 */
function buildVaultRib(
  spanWidth: number,
  springY: number,
  apexY: number,
  ribMat: THREE.Material,
  brokenGap: boolean
): THREE.Group {
  const group = new THREE.Group();
  const halfSpan = spanWidth * 0.5;
  const segs = 22;

  const evalPoint = (u: number): THREE.Vector3 => {
    // u in [0, 1] from left pier (-halfSpan) to right pier (+halfSpan)
    const x = -halfSpan + u * spanWidth;
    const dx = Math.abs(u - 0.5) * 2.0;
    const y = springY + (1.0 - Math.pow(dx, 1.55)) * (apexY - springY);
    return new THREE.Vector3(x, y, 0);
  };

  if (!brokenGap) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segs * 2; i++) {
      pts.push(evalPoint(i / (segs * 2)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.16, 8, false), ribMat));
    return group;
  }

  // Ruined fractured rib: short jagged stub on left pier, longer broken arch cantilevering from right pier
  const leftPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 7; i++) {
    leftPts.push(evalPoint((i / 7) * 0.15));
  }
  const rightPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    rightPts.push(evalPoint(0.58 + (i / 16) * 0.42));
  }

  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 14, 0.16, 8, false), ribMat)
  );
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 24, 0.16, 8, false), ribMat)
  );

  // Chipped stone fracture caps at the broken arch ends
  const endL = leftPts[leftPts.length - 1];
  const endR = rightPts[0];
  for (const p of [endL, endR]) {
    const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), ribMat);
    chip.position.copy(p);
    chip.scale.set(1.2, 0.85, 1.0);
    group.add(chip);
  }

  return group;
}

export class SanctuaryScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private textures: {
    cathedral: THREE.CanvasTexture;
    rosette: THREE.CanvasTexture;
    sideGothic: THREE.CanvasTexture;
    sideRosette: THREE.CanvasTexture;
    allegoricalWindows: [
      THREE.CanvasTexture,
      THREE.CanvasTexture,
      THREE.CanvasTexture,
      THREE.CanvasTexture,
    ];
    allegoricalAtlas: THREE.CanvasTexture;
    bannerFlags: Record<LanguageCode, THREE.CanvasTexture>;
    bannerClothBump: THREE.CanvasTexture;
    tileAlbedo: THREE.CanvasTexture;
    tileNormal: THREE.CanvasTexture;
    masonryAlbedo: THREE.CanvasTexture;
    masonryBump: THREE.CanvasTexture;
    masonryRoughness: THREE.CanvasTexture;
    glassNormal: THREE.CanvasTexture;
    dustSprite: THREE.CanvasTexture;
    barkAlbedo: THREE.CanvasTexture;
    barkBump: THREE.CanvasTexture;
    leafTexture: THREE.CanvasTexture;
  };

  private surfaceMaterials: THREE.ShaderMaterial[] = [];
  private windowRigs: WindowRig[] = [];
  private skylightShaftMats: THREE.ShaderMaterial[] = [];
  private dustPoints: THREE.Points;
  private dustVelocities!: Float32Array;
  private backKeyLight: THREE.PointLight;
  private leftBounceLight: THREE.PointLight;
  private rightBounceLight: THREE.PointLight;

  // Weathered 3D medieval hanging flag banner (language switcher + wind cloth physics)
  private bannerGroup!: THREE.Group;
  private bannerMesh!: THREE.Mesh;
  private bannerGeometry!: THREE.PlaneGeometry;
  private bannerMaterial!: THREE.MeshStandardMaterial;
  private bannerCloth!: BannerClothState;
  private bannerHovered = false;
  private bannerHoverGlow = 0;
  private lastBannerWindCm = 0;
  private lastBannerCursorAffected = false;
  private readonly bannerAnchor = new THREE.Vector3(4.45, 7.35, -9.28);
  private readonly bannerCenterWorld = new THREE.Vector3(4.45, 5.45, -9.28);

  // Interactive 4 side stained-glass windows + Central Main Gothic Window portal
  private clickableWindowMeshes: THREE.Mesh[] = [];
  private mainWindowHitMesh: THREE.Mesh | null = null;
  private mainWindowHovered = false;
  private readonly mainWindowCenterWorld = new THREE.Vector3(0, 4.75, -9.55);
  private focusedWindowId: PortfolioWindowId | null = null;
  private hoveredWindowId: PortfolioWindowId | null = null;
  private focusElapsedMap: Record<PortfolioWindowId, number> = {
    design: 0,
    engineering: 0,
    video: 0,
    contact: 0,
  };
  private stoneTitleRigs: Partial<Record<PortfolioWindowId, CarvedStoneTitleRig>> = {};

  // Ruined tree canopy, wind-reactive hanging ivy vines & falling leaves physics state
  private treeGroup!: THREE.Group;
  private canopyMesh!: THREE.InstancedMesh;
  private canopyAnchors: CanopyLeafAnchor[] = [];
  private hangingVines: HangingVineRig[] = [];
  private leafSpawnAnchors: Vec3[] = [];
  private fallingLeavesMesh!: THREE.InstancedMesh;
  private fallingLeaves: LeafState[] = [];

  // Live optical, wind force-field, and interactive drag-orbit state
  private targetPointer = { x: 0.08, y: -0.06 };
  private smoothPointer = { x: 0.08, y: -0.06 };
  private cursorNdc = { x: 0, y: 0 };
  private prevCursorNdc = { x: 0, y: 0 };
  private cursorSwipeVel = { x: 0, y: 0 };
  private pointerActive = false;

  // Camera drag-to-rotate (left-drag or right-drag) + zoom offsets + banner click detection
  private targetOrbitYaw = 0;
  private smoothOrbitYaw = 0;
  private targetOrbitPitch = 0;
  private smoothOrbitPitch = 0;
  private targetZoomOffset = 0;
  private smoothZoomOffset = 0;
  private isDraggingCamera = false;
  private dragLastX = 0;
  private dragLastY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerDownButton = -1;

  private sunDir = new THREE.Vector3(0, 0.56, -0.83);
  private targetDispersion: number;
  private smoothDispersion: number;
  private targetIntensity: number;
  private smoothIntensity: number;
  private solarDrift: boolean;
  private currentPreset: CameraPresetId;

  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private camFov = 58;

  private lastWindAffectedCount = 0;
  private frameId = 0;
  private isDisposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private lastTelemetryMs = 0;
  private onTelemetry?: (snapshot: SanctuaryStateSnapshot) => void;
  private onBannerClick?: () => void;
  private onBannerHoverChange?: (hovered: boolean) => void;
  private onGramophoneClick?: () => void;
  private onGramophoneHoverChange?: (hovered: boolean) => void;
  private onMainWindowHoverChange?: (hovered: boolean) => void;
  private onEnterPortfolio2D?: (source: PortfolioWindowId | 'main') => void;
  private onExitPortfolio2D?: () => void;
  private onWindowFocusChange?: (windowId: PortfolioWindowId | null) => void;
  private onWindowHoverChange?: (windowId: PortfolioWindowId | null) => void;
  private onChamberChange?: (room: DisciplineRoomId | null) => void;
  private onDescentFadeChange?: (opacity: number) => void;
  private onCorridorFrameSelect?: (index: number | null) => void;
  private onBookPageChange?: (index: number) => void;
  private onMirrorBoundsChange?: (bounds: MirrorScreenBounds) => void;
  private resizeObserver: ResizeObserver;

  // Bespoke underground room surface textures & Antique 3D Gramophone with floating musical notes
  private surfaceTextures!: UndergroundSurfaceTexturePack;
  private gramophoneRig!: GramophoneRig;
  private gramophoneHovered = false;

  // Underground Medieval Chambers (kept hidden while 2D Editorial Portfolio is primary) + Vertical Descent Transition
  private corridorRig!: GraphicCorridorRig;
  private libraryRig!: LibraryBookRig;
  private mirrorRig!: BedchamberMirrorRig;
  private activeChamber: DisciplineRoomId | null = null;
  private pendingChamber: DisciplineRoomId | null = null;
  private portfolio2DActive = false;
  private pendingPortfolio2DSource: PortfolioWindowId | 'main' | null = null;
  private transitionPhase: 'idle' | 'descending' | 'ascending' | 'descending-2d' | 'ascending-2d' = 'idle';
  private transitionElapsed = 0;
  private transitionSwapped = false;
  private descentFade = 0;
  private lastEmittedFade = -1;

  private corridorItemCount = 4;
  private corridorTargetWalk = 0;
  private corridorSmoothWalk = 0;
  private corridorFocusedFrameIndex: number | null = null;

  private bookItemCount = 3;
  private bookPageIndex = 0;

  private mirrorIntroProgress = 0;
  private lastMirrorBoundsKey = '';

  private readonly chamberBounds = {
    minX: -6.05,
    maxX: 6.05,
    minZ: -9.15,
    maxZ: 6.6,
    floorY: 0.035,
  };

  constructor(options: SanctuarySceneOptions) {
    this.container = options.container;
    this.targetDispersion = options.initialDispersion;
    this.smoothDispersion = options.initialDispersion;
    this.targetIntensity = options.initialIntensity;
    this.smoothIntensity = options.initialIntensity;
    this.solarDrift = options.initialSolarDrift;
    this.currentPreset = options.initialPreset;
    this.onTelemetry = options.onTelemetry;
    this.onBannerClick = options.onBannerClick;
    this.onBannerHoverChange = options.onBannerHoverChange;
    this.onGramophoneClick = options.onGramophoneClick;
    this.onGramophoneHoverChange = options.onGramophoneHoverChange;
    this.onMainWindowHoverChange = options.onMainWindowHoverChange;
    this.onEnterPortfolio2D = options.onEnterPortfolio2D;
    this.onExitPortfolio2D = options.onExitPortfolio2D;
    this.onWindowFocusChange = options.onWindowFocusChange;
    this.onWindowHoverChange = options.onWindowHoverChange;
    this.onChamberChange = options.onChamberChange;
    this.onDescentFadeChange = options.onDescentFadeChange;
    this.onCorridorFrameSelect = options.onCorridorFrameSelect;
    this.onBookPageChange = options.onBookPageChange;
    this.onMirrorBoundsChange = options.onMirrorBoundsChange;
    this.corridorItemCount = options.initialPortfolio.graphic.length;
    this.bookItemCount = options.initialPortfolio.developing.length;

    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = false;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = 'grab';
    this.container.appendChild(this.renderer.domElement);

    // WebGL context safety + reliable Left-drag, Right-drag, and Touch-drag camera listeners
    const dom = this.renderer.domElement;
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    dom.addEventListener('contextmenu', this.handleContextMenu, false);
    dom.addEventListener('mousedown', this.handleMouseDown, false);
    window.addEventListener('mousemove', this.handleWindowMouseMove, { passive: true });
    window.addEventListener('mouseup', this.handleWindowMouseUp, false);
    dom.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    window.addEventListener('touchmove', this.handleWindowTouchMove, { passive: true });
    window.addEventListener('touchend', this.handleWindowMouseUp, false);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030306);
    this.scene.fog = new THREE.FogExp2(0x030306, 0.020);

    // Studio environment reflection for obsidian stone, gnarled bark, and metallic lead bevels
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const initPreset = CAMERA_PRESETS[this.currentPreset];
    this.camera = new THREE.PerspectiveCamera(initPreset.fov, width / height, 0.1, 90);
    this.camPos.copy(initPreset.position);
    this.camLook.copy(initPreset.lookAt);
    this.camFov = initPreset.fov;
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Generate all procedural textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const stoneMaps = createStoneTileMaps(maxAniso);
    const masonryMaps = createCathedralMasonryMaps(maxAniso);
    const barkMaps = createBarkTextureMaps(maxAniso);
    const dustSprite = this.createSoftDustSprite();
    const allegoricalSet = createAllegoricalSideWindowTextures(maxAniso);
    const bannerFlags = {} as Record<LanguageCode, THREE.CanvasTexture>;
    for (const lang of LANGUAGE_ORDER) {
      bannerFlags[lang] = createWeatheredBannerTexture(lang, maxAniso);
    }

    this.textures = {
      cathedral: createCathedralGlassTexture(maxAniso),
      rosette: createRosetteGlassTexture(maxAniso),
      sideGothic: createSideLancetTexture('gothic', maxAniso),
      sideRosette: createSideLancetTexture('rosette', maxAniso),
      allegoricalWindows: allegoricalSet.windows,
      allegoricalAtlas: allegoricalSet.atlas,
      bannerFlags,
      bannerClothBump: createBannerClothBumpMap(),
      tileAlbedo: stoneMaps.albedoMap,
      tileNormal: stoneMaps.normalMap,
      masonryAlbedo: masonryMaps.albedoMap,
      masonryBump: masonryMaps.bumpMap,
      masonryRoughness: masonryMaps.roughnessMap,
      glassNormal: createAntiqueGlassNormalMap(),
      dustSprite,
      barkAlbedo: barkMaps.albedoMap,
      barkBump: barkMaps.bumpMap,
      leafTexture: createBotanicalLeafTexture(),
    };

    // Physically balanced warm/cool cathedral ruin lighting rig:
    // Cool twilight skylight pouring through the broken roof + warm/jewel stained-glass interior bounce
    const hemi = new THREE.HemisphereLight(0x4a699e, 0x0b080d, 0.72);
    this.scene.add(hemi);

    // Overhead cool moonlit/twilight directional light streaming down through the ruined ceiling breach onto the tree & masonry
    const breachSkyDir = new THREE.DirectionalLight(0x7fa4dc, 1.35);
    breachSkyDir.position.set(-4.5, 14.0, -3.5);
    breachSkyDir.target.position.set(0.5, 2.5, -4.0);
    this.scene.add(breachSkyDir);
    this.scene.add(breachSkyDir.target);

    // Dynamic interior stained-glass bounce lights illuminating columns, arches, and falling leaves
    this.backKeyLight = new THREE.PointLight(0xf2a74b, 3.6, 24, 1.6);
    this.backKeyLight.position.set(0, 4.4, -7.0);
    this.scene.add(this.backKeyLight);

    this.leftBounceLight = new THREE.PointLight(0x3b82f6, 2.6, 20, 1.7);
    this.leftBounceLight.position.set(-4.6, 4.2, -1.8);
    this.scene.add(this.leftBounceLight);

    this.rightBounceLight = new THREE.PointLight(0xdc2626, 2.6, 20, 1.7);
    this.rightBounceLight.position.set(4.6, 4.2, -1.8);
    this.scene.add(this.rightBounceLight);

    // Assemble the 5 stained-glass windows, weathered medieval language banner, ruined collapsed ceiling, ancient tree & falling leaves
    this.buildSanctuaryArchitecture(options.initialMotif);
    this.buildMedievalLanguageBanner(options.initialLanguage);
    this.buildFallingLeavesSystem();

    // Generate bespoke high-craft PBR surface textures for underground rooms & antique gramophone
    this.surfaceTextures = createUndergroundSurfaceTextures(maxAniso);

    // Mount the interactive antique 3D Gramophone on a carved plinth in the right-midground of the sanctuary
    this.gramophoneRig = buildAntiqueGramophoneRig(
      this.surfaceTextures,
      new THREE.Vector3(4.15, 0, -3.55),
      -0.72
    );
    this.gramophoneRig.setPlaying(options.initialGramophonePlaying ?? true);
    this.scene.add(this.gramophoneRig.group);

    // Build the 3 subterranean medieval chambers directly below the sanctuary floor
    const sharedChamberTextures = {
      masonryAlbedo: this.textures.masonryAlbedo,
      masonryBump: this.textures.masonryBump,
      masonryRoughness: this.textures.masonryRoughness,
      barkAlbedo: this.textures.barkAlbedo,
      barkBump: this.textures.barkBump,
      surface: this.surfaceTextures,
    };
    this.corridorRig = buildGraphicCorridorRig(
      sharedChamberTextures,
      options.initialPortfolio.graphic
    );
    this.libraryRig = buildLibraryBookRig(
      sharedChamberTextures,
      options.initialPortfolio.developing
    );
    this.mirrorRig = buildBedchamberMirrorRig(
      sharedChamberTextures,
      options.initialPortfolio.video
    );
    this.scene.add(this.corridorRig.group);
    this.scene.add(this.libraryRig.group);
    this.scene.add(this.mirrorRig.group);

    // Floating prismatic dust motes in the cathedral air
    this.dustPoints = this.buildDustMotes();
    this.scene.add(this.dustPoints);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    const initialSun = cursorToSunDirection(this.smoothPointer.x, this.smoothPointer.y);
    this.sunDir.set(initialSun.dir.x, initialSun.dir.y, initialSun.dir.z);
    this.syncUniforms(0);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTime = performance.now();
    this.emitTelemetry(initialSun.azimuthDeg, initialSun.elevationDeg);
    this.scheduleNextFrame();
  }

  private buildSanctuaryArchitecture(initialMotif: GlassMotif) {
    const windowDefs = [
      // 0: Monumental Back Cathedral Window
      {
        center: new THREE.Vector3(0, 4.75, -9.55),
        outwardNormal: new THREE.Vector3(0, 0, -1),
        right: new THREE.Vector3(1, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
        width: 5.2,
        height: 7.7,
        archStyle: 0,
        texIndex: 0,
        rotationY: 0,
      },
      // 1: Left Rear Cloister Window — Graphic Design (Leonardo da Vinci Sacred Geometry)
      {
        center: new THREE.Vector3(-6.45, 4.55, -5.2),
        outwardNormal: new THREE.Vector3(-1, 0, 0),
        right: new THREE.Vector3(0, 0, -1),
        up: new THREE.Vector3(0, 1, 0),
        width: 2.55,
        height: 6.5,
        archStyle: 0,
        texIndex: 1,
        rotationY: Math.PI * 0.5,
      },
      // 2: Left Front Cloister Window — Programming & Engineering (Medieval Clockwork Gears)
      {
        center: new THREE.Vector3(-6.45, 4.55, 0.35),
        outwardNormal: new THREE.Vector3(-1, 0, 0),
        right: new THREE.Vector3(0, 0, -1),
        up: new THREE.Vector3(0, 1, 0),
        width: 2.55,
        height: 6.5,
        archStyle: 0,
        texIndex: 2,
        rotationY: Math.PI * 0.5,
      },
      // 3: Right Rear Cloister Window — Video Editing & Motion (Magic Lantern Prism & Zoetrope)
      {
        center: new THREE.Vector3(6.45, 4.55, -5.2),
        outwardNormal: new THREE.Vector3(1, 0, 0),
        right: new THREE.Vector3(0, 0, 1),
        up: new THREE.Vector3(0, 1, 0),
        width: 2.55,
        height: 6.5,
        archStyle: 0,
        texIndex: 3,
        rotationY: -Math.PI * 0.5,
      },
      // 4: Right Front Cloister Window — Contact & Communication (Heraldic Messenger Dove & Scroll)
      {
        center: new THREE.Vector3(6.45, 4.55, 0.35),
        outwardNormal: new THREE.Vector3(1, 0, 0),
        right: new THREE.Vector3(0, 0, 1),
        up: new THREE.Vector3(0, 1, 0),
        width: 2.55,
        height: 6.5,
        archStyle: 0,
        texIndex: 4,
        rotationY: -Math.PI * 0.5,
      },
    ];

    const uniformWindowData: ProjectedWindowUniformData = {
      centers: windowDefs.map((w) => w.center.clone()),
      normals: windowDefs.map((w) => w.outwardNormal.clone()),
      rights: windowDefs.map((w) => w.right.clone()),
      ups: windowDefs.map((w) => w.up.clone()),
      sizes: windowDefs.map((w) => new THREE.Vector2(w.width, w.height)),
      archStyles: windowDefs.map((w) => w.archStyle),
      texIndices: windowDefs.map((w) => w.texIndex),
    };

    const { backTex, sideAtlasTex, sideAtlasMode, sideWindowTexs, backArchStyle } =
      this.resolveMotifTextures(initialMotif);
    uniformWindowData.archStyles[0] = backArchStyle;

    // 1. Dark Beveled Mosaic Stone Floor
    const floorMat = createSanctuarySurfaceMaterial({
      tileAlbedoMap: this.textures.tileAlbedo,
      tileNormalMap: this.textures.tileNormal,
      backGlassMap: backTex,
      sideGlassMap: sideAtlasTex,
      windowData: uniformWindowData,
      uvScale: new THREE.Vector2(14, 20),
      baseDarkness: 0.82,
      specularStrength: 1.0,
      isSoftwareGl: this.isSoftwareGl,
    });
    floorMat.uniforms.uSideAtlasMode.value = sideAtlasMode;
    this.surfaceMaterials.push(floorMat);

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 22.0, 1, 1), floorMat);
    floorMesh.rotation.x = -Math.PI * 0.5;
    floorMesh.position.set(0, 0, -0.5);
    this.scene.add(floorMesh);

    // 2. Dark Isolated Perimeter Stone Walls (back, left, right, rear-enclosure behind viewer)
    const wallMat = createSanctuarySurfaceMaterial({
      tileAlbedoMap: this.textures.tileAlbedo,
      tileNormalMap: this.textures.tileNormal,
      backGlassMap: backTex,
      sideGlassMap: sideAtlasTex,
      windowData: uniformWindowData,
      uvScale: new THREE.Vector2(8, 6),
      baseDarkness: 0.52,
      specularStrength: 0.42,
      isSoftwareGl: this.isSoftwareGl,
    });
    wallMat.uniforms.uSideAtlasMode.value = sideAtlasMode;
    this.surfaceMaterials.push(wallMat);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 10.6), wallMat);
    backWall.position.set(0, 5.2, -9.85);
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(22.0, 10.6), wallMat);
    leftWall.rotation.y = Math.PI * 0.5;
    leftWall.position.set(-6.78, 5.2, -0.5);
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(22.0, 10.6), wallMat);
    rightWall.rotation.y = -Math.PI * 0.5;
    rightWall.position.set(6.78, 5.2, -0.5);
    this.scene.add(rightWall);

    // Rear wall behind viewer so rotating 180° stays inside a cohesive dark medieval chamber!
    const rearWall = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 10.6), wallMat);
    rearWall.rotation.y = Math.PI;
    rearWall.position.set(0, 5.2, 10.2);
    this.scene.add(rearWall);

    // Sculpted weathered dark cathedral ashlar stone & damp honed basalt trim (textured, zero flat plastic grey!)
    const carvedStoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.masonryAlbedo,
      bumpMap: this.textures.masonryBump,
      bumpScale: 0.095,
      roughnessMap: this.textures.masonryRoughness,
      roughness: 0.92,
      metalness: 0.08,
    });
    const honedObsidianMat = new THREE.MeshStandardMaterial({
      color: 0xc2c8da,
      map: this.textures.masonryAlbedo,
      bumpMap: this.textures.masonryBump,
      bumpScale: 0.055,
      roughness: 0.48,
      metalness: 0.22,
    });

    // 3. Collapsed Abandoned Cathedral Ceiling + Grounded Fractured Masonry Courses + Fallen Ashlars
    const ruin = buildRuinedRoofAndMasonry(carvedStoneMat, honedObsidianMat);
    this.scene.add(ruin.group);

    // Skylight Volumetric Crepuscular Shaft pouring down through the collapsed roof & ancient branches
    const skyShaftGroup = new THREE.Group();
    skyShaftGroup.position.copy(ruin.skylightAnchor);
    skyShaftGroup.rotation.set(0.24, 0.14, -0.26);
    const skyShaftGeom = new THREE.PlaneGeometry(5.8, 11.4, 1, 1);
    skyShaftGeom.translate(0, -5.7, 0);
    for (let k = 0; k < 4; k++) {
      const sMat = createSkylightShaftMaterial();
      this.skylightShaftMats.push(sMat);
      const plane = new THREE.Mesh(skyShaftGeom, sMat);
      plane.rotation.y = (k / 4) * Math.PI;
      plane.renderOrder = 2;
      skyShaftGroup.add(plane);
    }
    this.scene.add(skyShaftGroup);

    // 4. Massive Gnarled Ancient Tree with Gripping Roots & Wind-Reactive Hanging Ivy Vines
    const treeBuild = buildAncientTreeRig(
      this.textures.barkAlbedo,
      this.textures.barkBump,
      this.textures.leafTexture
    );
    this.treeGroup = treeBuild.treeGroup;
    this.canopyMesh = treeBuild.canopyMesh;
    this.canopyAnchors = treeBuild.canopyAnchors;
    this.hangingVines = treeBuild.hangingVines;
    this.leafSpawnAnchors = treeBuild.leafSpawnAnchors;
    this.scene.add(this.treeGroup);
    this.scene.add(this.canopyMesh);
    for (const vine of this.hangingVines) {
      this.scene.add(vine.pivot);
    }

    // 5. Construct all 5 Glossy 3D Medieval Stained Glass Windows + Multi-Layered Visible God Rays
    for (let i = 0; i < windowDefs.length; i++) {
      const def = windowDefs[i];
      const tex = def.texIndex === 0 ? backTex : sideWindowTexs[def.texIndex - 1];
      const archStyle = i === 0 ? backArchStyle : def.archStyle;

      const winGroup = new THREE.Group();
      winGroup.position.copy(def.center);
      winGroup.rotation.y = def.rotationY;

      const glassMat = createStainedGlassMaterial({
        glassMap: tex,
        normalMap: this.textures.glassNormal,
        archStyle,
        outwardNormal: def.outwardNormal,
      });
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(def.width, def.height), glassMat);
      const portfolioWinId = rigIndexToWindowId(i);
      if (i === 0) {
        // Generous clickable portal hitbox on the monumental Central Main Gothic Window -> descends to Full 2D Portfolio
        const mainHitMat = new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const mainHitPane = new THREE.Mesh(
          new THREE.PlaneGeometry(def.width + 0.4, def.height + 0.4),
          mainHitMat
        );
        mainHitPane.position.z = 0.08;
        mainHitPane.userData.isMainWindow = true;
        winGroup.add(mainHitPane);
        this.mainWindowHitMesh = mainHitPane;
      } else if (portfolioWinId) {
        // Generous double-sided invisible hit plane covering glass + carved Gothic arch frame for effortless clicking
        const hitMat = new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const hitPane = new THREE.Mesh(
          new THREE.PlaneGeometry(def.width + 0.55, def.height + 0.45),
          hitMat
        );
        hitPane.position.z = 0.08;
        hitPane.userData.windowId = portfolioWinId;
        winGroup.add(hitPane);
        this.clickableWindowMeshes.push(hitPane);
      }
      winGroup.add(glassPane);

      const frameGroup = buildGothicWindowFrame(
        def.width,
        def.height,
        carvedStoneMat,
        honedObsidianMat,
        'gothic'
      );
      winGroup.add(frameGroup);
      this.scene.add(winGroup);

      // Full-height multi-layered 3D volumetric god-ray curtain stack spanning Rose Medallion to lower lancets
      const beamGroup = new THREE.Group();
      beamGroup.position.copy(def.center);
      const beamMaterials: THREE.ShaderMaterial[] = [];

      const beamLen = i === 0 ? 13.8 : 10.6;
      const beamW = def.width * 0.98;

      // 6 fanned & crossed volumetric ray curtains spanning upper rose, mid gold lancets, and lower ruby/cobalt tiers
      const sliceConfigs = [
        { offsetY: 2.25, rotZ: 0.12, sliceV: 0.80, scaleW: 0.72 },
        { offsetY: 1.05, rotZ: -0.16, sliceV: 0.64, scaleW: 0.94 },
        { offsetY: -0.05, rotZ: 0.28, sliceV: 0.50, scaleW: 1.02 },
        { offsetY: -1.15, rotZ: -0.34, sliceV: 0.34, scaleW: 1.00 },
        { offsetY: -2.05, rotZ: 0.18, sliceV: 0.20, scaleW: 0.96 },
        { offsetY: 0.25, rotZ: Math.PI * 0.5, sliceV: 0.54, scaleW: 0.98 },
      ];

      for (const cfg of sliceConfigs) {
        const geom = new THREE.PlaneGeometry(beamW * cfg.scaleW, beamLen, 1, 1);
        const posAttr = geom.attributes.position;
        for (let vi = 0; vi < posAttr.count; vi++) {
          if (posAttr.getY(vi) > 0) {
            posAttr.setX(vi, posAttr.getX(vi) * 1.42);
          }
        }
        geom.translate(0, beamLen * 0.5, 0);
        geom.rotateX(Math.PI * 0.5);

        const bMat = createVolumetricBeamMaterial(tex, cfg.sliceV);
        beamMaterials.push(bMat);
        const plane = new THREE.Mesh(geom, bMat);
        plane.position.y = cfg.offsetY * (i === 0 ? 1.0 : 0.78);
        plane.rotation.z = cfg.rotZ;
        plane.renderOrder = 3;
        beamGroup.add(plane);
      }
      this.scene.add(beamGroup);

      this.windowRigs.push({
        center: def.center.clone(),
        outwardNormal: def.outwardNormal.clone(),
        right: def.right.clone(),
        up: def.up.clone(),
        width: def.width,
        height: def.height,
        archStyle,
        texIndex: def.texIndex,
        glassMaterial: glassMat,
        beamGroup,
        beamMaterials,
      });
    }

    // 6. Sculpted Gothic Clustered Piers & Overhead Vault Ribs (fractured across the roof breach!)
    const bayConfigs = [
      { z: -9.35, broken: false },
      { z: -7.45, broken: true },
      { z: -2.4, broken: true },
      { z: 3.1, broken: false },
      { z: 7.2, broken: false },
    ];
    for (const bay of bayConfigs) {
      for (const side of [-1, 1]) {
        const pier = buildGothicPier(8.2, carvedStoneMat, honedObsidianMat);
        pier.position.set(side * 6.38, 0, bay.z);
        this.scene.add(pier);
      }

      const rib = buildVaultRib(12.76, 8.0, 10.65, honedObsidianMat, bay.broken);
      rib.position.set(0, 0, bay.z);
      this.scene.add(rib);
    }

    // Perimeter stone plinths
    const sidePlinthGeom = new THREE.BoxGeometry(0.32, 0.55, 21.0);
    const leftPlinth = new THREE.Mesh(sidePlinthGeom, honedObsidianMat);
    leftPlinth.position.set(-6.64, 0.275, -0.5);
    this.scene.add(leftPlinth);

    const rightPlinth = new THREE.Mesh(sidePlinthGeom, honedObsidianMat);
    rightPlinth.position.set(6.64, 0.275, -0.5);
    this.scene.add(rightPlinth);

    const backPlinth = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.65, 0.36), honedObsidianMat);
    backPlinth.position.set(0, 0.325, -9.68);
    this.scene.add(backPlinth);

    // 7. Build Monumental 3D Carved Stone Titles mounted in front of each of the 4 interactive windows
    const stoneTitleFaceMat = new THREE.MeshStandardMaterial({
      color: 0xf7f1e6,
      map: this.textures.masonryAlbedo,
      bumpMap: this.textures.masonryBump,
      bumpScale: 0.082,
      roughnessMap: this.textures.masonryRoughness,
      roughness: 0.74,
      metalness: 0.07,
      emissive: new THREE.Color(0x524534),
      emissiveIntensity: 0.62,
    });
    const stoneTitleSideMat = new THREE.MeshStandardMaterial({
      color: 0x3b404c,
      map: this.textures.masonryAlbedo,
      bumpMap: this.textures.masonryBump,
      bumpScale: 0.095,
      roughness: 0.64,
      metalness: 0.2,
      emissive: new THREE.Color(0x11141c),
      emissiveIntensity: 0.24,
    });

    for (const winId of PORTFOLIO_WINDOW_ORDER) {
      const cfg = getWindowFocusConfig(winId);
      const rig = buildCarvedStoneTitle(
        cfg.stoneTitle,
        stoneTitleFaceMat,
        stoneTitleSideMat,
        honedObsidianMat,
        5.35
      );
      rig.group.position.set(cfg.stoneAnchor.x, cfg.stoneAnchor.y, cfg.stoneAnchor.z);
      rig.group.rotation.y = cfg.facingYawRad;
      this.scene.add(rig.group);
      this.stoneTitleRigs[winId] = rig;
    }
  }

  /**
   * Builds a weathered 3D medieval hanging fabric banner beside the central back Gothic window,
   * suspended from forged wrought-iron wall brackets, crossbar, gilded spearhead finials, and iron rings.
   * Clickable to cycle languages and dynamically simulated with 3D cloth wind physics.
   */
  private buildMedievalLanguageBanner(initialLanguage: LanguageCode) {
    const bannerWidth = 1.56;
    const bannerHeight = 3.76;
    const clothCols = 14;
    const clothRows = 22;

    this.bannerGroup = new THREE.Group();
    this.bannerGroup.position.copy(this.bannerAnchor);

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x22242c,
      roughness: 0.56,
      metalness: 0.78,
    });
    const agedBrassMat = new THREE.MeshStandardMaterial({
      color: 0xc29542,
      roughness: 0.36,
      metalness: 0.82,
    });

    // Horizontal wrought-iron hanging rod
    const rodLen = bannerWidth + 0.36;
    const rodGeom = new THREE.CylinderGeometry(0.032, 0.032, rodLen, 12);
    rodGeom.rotateZ(Math.PI * 0.5);
    const rodMesh = new THREE.Mesh(rodGeom, ironMat);
    rodMesh.position.set(0, 0.025, 0);
    this.bannerGroup.add(rodMesh);

    // Gilded antique brass spearhead finials & collars on both ends of the crossbar
    for (const side of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12), agedBrassMat);
      collar.rotation.z = Math.PI * 0.5;
      collar.position.set(side * (rodLen * 0.5 + 0.02), 0.025, 0);
      this.bannerGroup.add(collar);

      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), agedBrassMat);
      sphere.position.set(side * (rodLen * 0.5 + 0.075), 0.025, 0);
      this.bannerGroup.add(sphere);

      const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 10), agedBrassMat);
      spearTip.rotation.z = -side * Math.PI * 0.5;
      spearTip.position.set(side * (rodLen * 0.5 + 0.18), 0.025, 0);
      this.bannerGroup.add(spearTip);

      // Forged iron wall mounting brackets extending from back masonry wall (z = -0.57) out to rod
      const bx = side * (bannerWidth * 0.43);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.58), ironMat);
      arm.position.set(bx, 0.025, -0.29);
      this.bannerGroup.add(arm);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.54), ironMat);
      brace.position.set(bx, -0.15, -0.34);
      brace.rotation.x = 0.58;
      this.bannerGroup.add(brace);

      const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.05), ironMat);
      wallPlate.position.set(bx, -0.08, -0.56);
      this.bannerGroup.add(wallPlate);
    }

    // 5 forged iron suspension rings connecting the banner header cuff to the rod
    const ringGeom = new THREE.TorusGeometry(0.048, 0.011, 8, 16);
    for (let i = 0; i < 5; i++) {
      const rx = -bannerWidth * 0.42 + (i / 4) * (bannerWidth * 0.84);
      const ring = new THREE.Mesh(ringGeom, agedBrassMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(rx, 0.015, 0);
      this.bannerGroup.add(ring);
    }

    // Subdivided weathered 3D cloth plane (row 0 = top pinned at y = 0, bottom tattered hem at y = -bannerHeight)
    this.bannerGeometry = new THREE.PlaneGeometry(bannerWidth, bannerHeight, clothCols, clothRows);
    this.bannerGeometry.translate(0, -bannerHeight * 0.5, 0);

    const initialTex = this.textures.bannerFlags[initialLanguage];
    this.bannerMaterial = new THREE.MeshStandardMaterial({
      map: initialTex,
      emissiveMap: initialTex,
      emissive: new THREE.Color(0xfff4df),
      emissiveIntensity: 0.24,
      bumpMap: this.textures.bannerClothBump,
      bumpScale: 0.045,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.06,
      color: 0xffffff,
    });

    this.bannerMesh = new THREE.Mesh(this.bannerGeometry, this.bannerMaterial);
    this.bannerMesh.name = 'medieval-language-banner';
    this.bannerGroup.add(this.bannerMesh);

    // Subtle warm cathedral wall-sconce glow illuminating the tapestry folds and national colors
    const bannerAccentLight = new THREE.PointLight(0xf8ddb0, 2.7, 7.8, 1.5);
    bannerAccentLight.position.set(0.05, -1.55, 1.65);
    this.bannerGroup.add(bannerAccentLight);

    this.scene.add(this.bannerGroup);

    this.bannerCloth = createBannerClothState(
      clothCols,
      clothRows,
      bannerWidth,
      bannerHeight,
      { x: this.bannerAnchor.x, y: this.bannerAnchor.y, z: this.bannerAnchor.z }
    );
  }

  private buildFallingLeavesSystem() {
    const leafCount = 135;
    const geom = createCurvedLeafGeometry(0.24, 0.35);
    const mat = new THREE.MeshStandardMaterial({
      map: this.textures.leafTexture,
      alphaTest: 0.30,
      side: THREE.DoubleSide,
      roughness: 0.52,
      metalness: 0.06,
      color: 0xffffff,
      emissive: new THREE.Color(0x28170b),
      emissiveIntensity: 0.38,
    });

    this.fallingLeavesMesh = new THREE.InstancedMesh(geom, mat, leafCount);
    this.fallingLeavesMesh.frustumCulled = false;

    const palette = [
      new THREE.Color(0xd98a36), // warm autumn gold
      new THREE.Color(0xb84a32), // russet crimson
      new THREE.Color(0x6e8546), // muted olive green
      new THREE.Color(0xe6b55c), // luminous amber leaf
      new THREE.Color(0x8c5630), // antique bronze
    ];

    let seed = 7009;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const anchors = this.leafSpawnAnchors;
    for (let i = 0; i < leafCount; i++) {
      const spawnIdx = i % anchors.length;
      const anchor = anchors[spawnIdx];
      // Stagger initial falling heights so leaves already drift gracefully across the light rays on load
      const progress = rand();
      const y = 0.25 + (1 - progress) * (anchor.y - 0.35);
      const driftX = (rand() - 0.32) * 3.8 * progress + (rand() - 0.5) * 1.4;
      const driftZ = (rand() - 0.4) * 3.6 * progress + (rand() - 0.5) * 1.4;

      const leaf: LeafState = {
        x: clamp(anchor.x + driftX, this.chamberBounds.minX + 0.4, this.chamberBounds.maxX - 0.4),
        y,
        z: clamp(anchor.z + driftZ, this.chamberBounds.minZ + 0.4, this.chamberBounds.maxZ - 0.8),
        vx: (rand() - 0.5) * 0.25,
        vy: -0.22 - rand() * 0.22,
        vz: (rand() - 0.5) * 0.25,
        rx: rand() * Math.PI * 2,
        ry: rand() * Math.PI * 2,
        rz: rand() * Math.PI * 2,
        vrx: (rand() - 0.5) * 1.4,
        vry: (rand() - 0.5) * 1.6,
        vrz: (rand() - 0.5) * 1.2,
        phase: rand() * Math.PI * 2,
        scale: 0.72 + rand() * 0.65,
        flutterAmp: 0.26 + rand() * 0.28,
        groundTimer: 0,
        settled: false,
        spawnIdx,
      };
      this.fallingLeaves.push(leaf);

      const tint = palette[Math.floor(rand() * palette.length)].clone();
      tint.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
      this.fallingLeavesMesh.setColorAt(i, tint);
    }

    if (this.fallingLeavesMesh.instanceColor) {
      this.fallingLeavesMesh.instanceColor.needsUpdate = true;
    }
    this.updateFallingLeavesMatrices();
    this.scene.add(this.fallingLeavesMesh);
  }

  private updateFallingLeavesMatrices() {
    for (let i = 0; i < this.fallingLeaves.length; i++) {
      const l = this.fallingLeaves[i];
      _vecA.set(l.x, l.y, l.z);
      _eulerA.set(l.rx, l.ry, l.rz);
      _quatA.setFromEuler(_eulerA);
      _scaleA.setScalar(l.scale);
      _mat4A.compose(_vecA, _quatA, _scaleA);
      this.fallingLeavesMesh.setMatrixAt(i, _mat4A);
    }
    this.fallingLeavesMesh.instanceMatrix.needsUpdate = true;
  }

  private updateCanopyWindSway(time: number, cursorField: CursorWindField) {
    const gustSpeed = cursorField.active
      ? Math.hypot(cursorField.gustVel.x, cursorField.gustVel.y, cursorField.gustVel.z)
      : 0;

    for (let i = 0; i < this.canopyAnchors.length; i++) {
      const a = this.canopyAnchors[i];
      const w = sampleAmbientWind(a.basePos.x, a.basePos.y, a.basePos.z, time);
      let extraX = 0;
      let extraY = 0;
      let extraZ = 0;
      let extraRot = 0;

      if (gustSpeed > 0.04) {
        const hit = computePointToRay(
          a.basePos.x,
          a.basePos.y,
          a.basePos.z,
          cursorField.rayOrigin,
          cursorField.rayDir
        );
        if (hit.alongRay > 0.5 && hit.dist < cursorField.radius * 1.15) {
          const f = 1.0 - hit.dist / (cursorField.radius * 1.15);
          const s = f * f * 0.24;
          extraX = clamp(cursorField.gustVel.x * s, -0.35, 0.35);
          extraY = clamp(cursorField.gustVel.y * s, -0.35, 0.35);
          extraZ = clamp(cursorField.gustVel.z * s, -0.35, 0.35);
          extraRot = f * gustSpeed * 0.45;
        }
      }

      const sway = Math.sin(time * 1.8 + a.phase) * a.swayAmp;
      _vecA.set(
        a.basePos.x + w.x * 0.14 + sway * 0.08 + extraX,
        a.basePos.y + Math.cos(time * 1.4 + a.phase) * 0.03 + extraY,
        a.basePos.z + w.z * 0.14 + extraZ
      );
      _eulerA.set(
        a.baseRot.x + sway * 0.8 + extraRot,
        a.baseRot.y + Math.sin(time * 1.2 + a.phase) * 0.15,
        a.baseRot.z + sway * 0.65 - extraRot * 0.7
      );
      _quatA.setFromEuler(_eulerA);
      _scaleA.setScalar(a.scale);
      _mat4A.compose(_vecA, _quatA, _scaleA);
      this.canopyMesh.setMatrixAt(i, _mat4A);
    }
    this.canopyMesh.instanceMatrix.needsUpdate = true;
  }

  private updateHangingVinesWind(dt: number, time: number, cursorField: CursorWindField) {
    for (let i = 0; i < this.hangingVines.length; i++) {
      const v = this.hangingVines[i];
      const tgt = computeVineWindTarget(
        v.anchorPos.x,
        v.anchorPos.y,
        v.anchorPos.z,
        v.length,
        v.phase,
        time,
        cursorField
      );
      // Damped harmonic spring pendulum for realistic organic vine swing & recoil
      const stiffness = 14.0;
      const damping = 3.6;
      const desiredX = v.baseRotX + tgt.targetRotX;
      const desiredZ = v.baseRotZ + tgt.targetRotZ;

      v.velRotX += ((desiredX - v.curRotX) * stiffness - v.velRotX * damping) * dt;
      v.velRotZ += ((desiredZ - v.curRotZ) * stiffness - v.velRotZ * damping) * dt;
      v.curRotX += v.velRotX * dt;
      v.curRotZ += v.velRotZ * dt;

      v.pivot.rotation.set(v.curRotX, 0, v.curRotZ);
    }
  }

  private createSoftDustSprite(): THREE.CanvasTexture {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255, 252, 240, 1.0)');
    g.addColorStop(0.28, 'rgba(255, 246, 224, 0.55)');
    g.addColorStop(0.7, 'rgba(255, 240, 210, 0.12)');
    g.addColorStop(1, 'rgba(255, 240, 210, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildDustMotes(): THREE.Points {
    const count = 240;
    const positions = new Float32Array(count * 3);
    this.dustVelocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0xfbbf24),
      new THREE.Color(0x93c5fd),
      new THREE.Color(0xfca5a5),
      new THREE.Color(0xfef3c7),
    ];

    let seed = 4201;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 11.2;
      positions[i * 3 + 1] = 0.55 + rand() * 8.2;
      positions[i * 3 + 2] = -8.6 + rand() * 13.0;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.11,
      map: this.textures.dustSprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    return new THREE.Points(geom, mat);
  }

  private resolveMotifTextures(motif: GlassMotif): {
    backTex: THREE.CanvasTexture;
    sideAtlasTex: THREE.CanvasTexture;
    sideAtlasMode: number;
    sideWindowTexs: [
      THREE.CanvasTexture,
      THREE.CanvasTexture,
      THREE.CanvasTexture,
      THREE.CanvasTexture,
    ];
    backArchStyle: number;
  } {
    if (motif === 'rosette') {
      return {
        backTex: this.textures.rosette,
        sideAtlasTex: this.textures.sideRosette,
        sideAtlasMode: 0.0,
        sideWindowTexs: [
          this.textures.sideRosette,
          this.textures.sideRosette,
          this.textures.sideRosette,
          this.textures.sideRosette,
        ],
        backArchStyle: 1,
      };
    }
    if (motif === 'cathedral') {
      return {
        backTex: this.textures.cathedral,
        sideAtlasTex: this.textures.sideGothic,
        sideAtlasMode: 0.0,
        sideWindowTexs: [
          this.textures.sideGothic,
          this.textures.sideGothic,
          this.textures.sideGothic,
          this.textures.sideGothic,
        ],
        backArchStyle: 0,
      };
    }
    // Default 'hybrid' Allegory mode: monumental cathedral back window + 4 bespoke medieval side windows
    return {
      backTex: this.textures.cathedral,
      sideAtlasTex: this.textures.allegoricalAtlas,
      sideAtlasMode: 1.0,
      sideWindowTexs: this.textures.allegoricalWindows,
      backArchStyle: 0,
    };
  }

  public setGlassMotif(motif: GlassMotif) {
    const { backTex, sideAtlasTex, sideAtlasMode, sideWindowTexs, backArchStyle } =
      this.resolveMotifTextures(motif);

    for (const mat of this.surfaceMaterials) {
      mat.uniforms.uBackGlassMap.value = backTex;
      mat.uniforms.uSideGlassMap.value = sideAtlasTex;
      mat.uniforms.uSideAtlasMode.value = sideAtlasMode;
      const archArr = mat.uniforms.uWinArchStyle.value as number[];
      archArr[0] = backArchStyle;
    }

    this.windowRigs.forEach((rig, idx) => {
      const tex = idx === 0 ? backTex : sideWindowTexs[idx - 1];
      rig.glassMaterial.uniforms.uGlassMap.value = tex;
      if (idx === 0) {
        rig.glassMaterial.uniforms.uArchStyle.value = backArchStyle;
      }
      for (const bMat of rig.beamMaterials) {
        bMat.uniforms.uGlassMap.value = tex;
      }
    });
  }

  public setLanguage(lang: LanguageCode) {
    const nextTex = this.textures.bannerFlags[lang];
    if (!nextTex || !this.bannerMaterial) return;
    this.bannerMaterial.map = nextTex;
    this.bannerMaterial.emissiveMap = nextTex;
    this.bannerMaterial.needsUpdate = true;
    triggerBannerClickWave(this.bannerCloth);
  }

  public setCameraPreset(preset: CameraPresetId) {
    this.currentPreset = preset;
    this.focusedWindowId = null;
    // Smoothly return manual drag look/zoom back to the curated architectural preset
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.targetZoomOffset = 0;
  }

  public focusWindow(windowId: PortfolioWindowId | null) {
    if (this.activeChamber !== null) {
      this.exitChamber();
    }
    if (windowId === this.focusedWindowId && windowId !== null) return;
    this.focusedWindowId = windowId;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.targetZoomOffset = 0;
    if (windowId !== null) {
      // Trigger staggered 3D carved stone emergence from zero
      this.focusElapsedMap[windowId] = 0;
    }
    const sun = cursorToSunDirection(this.smoothPointer.x, this.smoothPointer.y);
    this.emitTelemetry(sun.azimuthDeg, sun.elevationDeg);
  }

  /**
   * Triggers the cinematic downward camera descent through the ancient cathedral floor
   * into one of the 3 underground medieval chambers (`corridor`, `library`, or `mirror`).
   */
  /**
   * Smoothly plunges the camera downward toward the cathedral floor and transitions into
   * the complete 2D Editorial Portfolio view (hiding the 3D underground rooms for now).
   */
  public descendToPortfolio2D(source: PortfolioWindowId | 'main') {
    if (this.portfolio2DActive && this.transitionPhase === 'idle') {
      this.onEnterPortfolio2D?.(source);
      return;
    }
    this.pendingPortfolio2DSource = source;
    this.transitionPhase = 'descending-2d';
    this.transitionElapsed = 0;
    this.transitionSwapped = false;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.targetZoomOffset = 0;
  }

  /**
   * Smoothly rises back up from the 2D Portfolio into the interactive 3D Cathedral Sanctuary.
   */
  public ascendFromPortfolio2D() {
    if (!this.portfolio2DActive && this.transitionPhase === 'idle') return;
    this.pendingPortfolio2DSource = null;
    this.portfolio2DActive = false;
    const preset = CAMERA_PRESETS[this.currentPreset];
    this.camPos.set(preset.position.x, preset.position.y - 1.6, preset.position.z);
    this.camLook.copy(preset.lookAt);
    this.camFov = preset.fov;
    this.focusedWindowId = null;
    this.transitionPhase = 'ascending-2d';
    this.transitionElapsed = 0.42;
    this.transitionSwapped = true;
    this.onWindowFocusChange?.(null);
    this.onExitPortfolio2D?.();
  }

  public enterChamber(room: DisciplineRoomId) {
    if (this.activeChamber === room && this.transitionPhase === 'idle') return;
    this.pendingChamber = room;
    this.transitionPhase = 'descending';
    this.transitionElapsed = 0;
    this.transitionSwapped = false;
    this.corridorFocusedFrameIndex = null;
    this.onCorridorFrameSelect?.(null);
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.targetZoomOffset = 0;
  }

  /**
   * Smoothly ascends back up from an underground chamber to the Cathedral Sanctuary.
   */
  public exitChamber() {
    if (this.activeChamber === null && this.pendingChamber === null) return;
    this.pendingChamber = null;
    this.transitionPhase = 'ascending';
    this.transitionElapsed = 0;
    this.transitionSwapped = false;
    this.corridorFocusedFrameIndex = null;
    this.onCorridorFrameSelect?.(null);
    this.onMirrorBoundsChange?.({ left: 0, top: 0, width: 0, height: 0, visible: false });
  }

  public walkCorridor(deltaMeters: number) {
    if (this.activeChamber !== 'corridor') return;
    this.corridorFocusedFrameIndex = null;
    this.onCorridorFrameSelect?.(null);
    this.corridorTargetWalk = clampCorridorWalk(
      this.corridorTargetWalk + deltaMeters,
      this.corridorItemCount
    );
  }

  public setCorridorWalkNormalized(norm01: number) {
    const layout = computeCorridorLayout(this.corridorItemCount);
    this.corridorFocusedFrameIndex = null;
    this.onCorridorFrameSelect?.(null);
    this.corridorTargetWalk = clamp(norm01, 0, 1) * layout.maxWalkDistance;
  }

  public focusCorridorFrame(index: number | null) {
    if (this.activeChamber !== 'corridor') return;
    if (index !== null && (index < 0 || index >= this.corridorItemCount)) return;
    this.corridorFocusedFrameIndex = index;
    if (index !== null) {
      const layout = computeCorridorLayout(this.corridorItemCount);
      const slot = layout.slots[index];
      if (slot) {
        this.corridorTargetWalk = clampCorridorWalk(
          Math.abs(slot.position.z) - 2.6,
          this.corridorItemCount
        );
      }
    }
    this.onCorridorFrameSelect?.(index);
  }

  public turnBookPage(direction: -1 | 1) {
    if (this.activeChamber !== 'library') return;
    if (this.libraryRig.isTurning() || this.bookItemCount <= 1) return;
    const next = clamp(this.bookPageIndex + direction, 0, Math.max(0, this.bookItemCount - 1));
    if (next === this.bookPageIndex) return;
    this.bookPageIndex = next;
    this.libraryRig.setPageIndex(next, direction);
    this.onBookPageChange?.(next);
  }

  public jumpBookPage(index: number) {
    const next = clamp(index, 0, Math.max(0, this.bookItemCount - 1));
    const dir: -1 | 0 | 1 = next > this.bookPageIndex ? 1 : next < this.bookPageIndex ? -1 : 0;
    this.bookPageIndex = next;
    this.libraryRig.setPageIndex(next, dir);
    this.onBookPageChange?.(next);
  }

  public updateGraphicPortfolio(
    items: GraphicWorkItem[],
    resolvedImageUrls: Record<string, string>
  ) {
    this.corridorItemCount = items.length;
    this.corridorTargetWalk = clampCorridorWalk(this.corridorTargetWalk, this.corridorItemCount);
    this.corridorRig.rebuild(items, resolvedImageUrls);
  }

  public updateDevelopingPortfolio(
    items: DevelopingWorkItem[],
    resolvedImageUrls: Record<string, string>
  ) {
    this.bookItemCount = items.length;
    this.bookPageIndex = clamp(this.bookPageIndex, 0, Math.max(0, items.length - 1));
    this.libraryRig.setSpreads(items, resolvedImageUrls);
    this.onBookPageChange?.(this.bookPageIndex);
  }

  public setDispersion(val: number) {
    this.targetDispersion = val;
  }

  public setIntensity(val: number) {
    this.targetIntensity = val;
  }

  public setSolarDrift(enabled: boolean) {
    this.solarDrift = enabled;
  }

  public setGramophonePlaying(playing: boolean) {
    this.gramophoneRig.setPlaying(playing);
  }

  public setPointerNormalized(nx: number, ny: number) {
    this.pointerActive = true;
    const dx = nx - this.cursorNdc.x;
    const dy = ny - this.cursorNdc.y;
    this.prevCursorNdc.x = this.cursorNdc.x;
    this.prevCursorNdc.y = this.cursorNdc.y;
    this.cursorNdc.x = nx;
    this.cursorNdc.y = ny;

    // Accumulate cursor gust impulse velocity for the localized 3D wind force-field
    this.cursorSwipeVel.x = clamp(this.cursorSwipeVel.x + dx * 26.0, -9.0, 9.0);
    this.cursorSwipeVel.y = clamp(this.cursorSwipeVel.y + dy * 26.0, -9.0, 9.0);

    // When not actively dragging to orbit the camera, mouse position steers the external sun
    if (!this.isDraggingCamera) {
      this.targetPointer.x = nx;
      this.targetPointer.y = ny;
    }
  }

  // --- Interactive Click-and-Drag / Right-Click-and-Drag / Touch-Drag Inside Sanctuary ---
  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private raycastInteractiveAtClientPos(
    clientX: number,
    clientY: number
  ):
    | { kind: 'banner' }
    | { kind: 'gramophone' }
    | { kind: 'main-window' }
    | { kind: 'window'; windowId: PortfolioWindowId }
    | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1)
    );
    _raycaster.setFromCamera(_ndc, this.camera);

    if (this.bannerMesh && _raycaster.intersectObject(this.bannerMesh, false).length > 0) {
      return { kind: 'banner' };
    }

    if (
      this.gramophoneRig &&
      _raycaster.intersectObject(this.gramophoneRig.hitMesh, false).length > 0
    ) {
      return { kind: 'gramophone' };
    }

    if (this.clickableWindowMeshes.length > 0) {
      const hits = _raycaster.intersectObjects(this.clickableWindowMeshes, false);
      if (hits.length > 0) {
        const winId = hits[0].object.userData.windowId as PortfolioWindowId | undefined;
        if (winId) {
          return { kind: 'window', windowId: winId };
        }
      }
    }

    if (
      this.mainWindowHitMesh &&
      _raycaster.intersectObject(this.mainWindowHitMesh, false).length > 0
    ) {
      return { kind: 'main-window' };
    }

    return null;
  }

  private handleMouseDown = (e: MouseEvent) => {
    // Allow rotating with left-click (button 0) OR right-click (button 2)
    if (e.button === 0 || e.button === 2) {
      this.isDraggingCamera = true;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
      this.pointerDownButton = e.button;
      this.renderer.domElement.style.cursor = 'grabbing';
    }
  };

  private handleWindowMouseMove = (e: MouseEvent) => {
    if (!this.isDraggingCamera) return;
    const dx = e.clientX - this.dragLastX;
    const dy = e.clientY - this.dragLastY;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;

    // Smooth full 360° spherical look/orbit inside the ruined sanctuary
    this.targetOrbitYaw = clamp(this.targetOrbitYaw - dx * 0.0052, -Math.PI, Math.PI);
    this.targetOrbitPitch = clamp(this.targetOrbitPitch + dy * 0.0040, -0.52, 0.88);
  };

  private handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1) {
      this.isDraggingCamera = true;
      this.dragLastX = e.touches[0].clientX;
      this.dragLastY = e.touches[0].clientY;
      this.pointerDownX = e.touches[0].clientX;
      this.pointerDownY = e.touches[0].clientY;
      this.pointerDownButton = 0;
    }
  };

  private handleWindowTouchMove = (e: TouchEvent) => {
    if (!this.isDraggingCamera || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - this.dragLastX;
    const dy = e.touches[0].clientY - this.dragLastY;
    this.dragLastX = e.touches[0].clientX;
    this.dragLastY = e.touches[0].clientY;

    this.targetOrbitYaw = clamp(this.targetOrbitYaw - dx * 0.0056, -Math.PI, Math.PI);
    this.targetOrbitPitch = clamp(this.targetOrbitPitch + dy * 0.0044, -0.52, 0.88);
  };

  private handleWindowMouseUp = (e: MouseEvent | TouchEvent) => {
    if (this.isDraggingCamera) {
      let releaseX = this.dragLastX;
      let releaseY = this.dragLastY;
      if ('clientX' in e) {
        releaseX = e.clientX;
        releaseY = e.clientY;
      } else if (e.changedTouches && e.changedTouches.length > 0) {
        releaseX = e.changedTouches[0].clientX;
        releaseY = e.changedTouches[0].clientY;
      }

      const movedDist = Math.hypot(releaseX - this.pointerDownX, releaseY - this.pointerDownY);
      const wasLeftClick = this.pointerDownButton === 0;

      this.isDraggingCamera = false;
      this.pointerDownButton = -1;
      const isHoveringInteractive =
        this.bannerHovered ||
        this.gramophoneHovered ||
        this.mainWindowHovered ||
        this.hoveredWindowId !== null;
      this.renderer.domElement.style.cursor = isHoveringInteractive ? 'pointer' : 'grab';

      // Short left-click / tap handling (Sanctuary banner, gramophone, central window & 4 discipline windows)
      if (wasLeftClick && movedDist < 8 && !this.portfolio2DActive) {
        if (this.activeChamber === 'corridor') {
          const rect = this.renderer.domElement.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            _ndc.set(
              ((releaseX - rect.left) / rect.width) * 2 - 1,
              -(((releaseY - rect.top) / rect.height) * 2 - 1)
            );
            _raycaster.setFromCamera(_ndc, this.camera);
            const hits = _raycaster.intersectObjects(this.corridorRig.clickableFrames, false);
            if (hits.length > 0) {
              const idx = hits[0].object.userData.frameIndex as number | undefined;
              if (typeof idx === 'number') {
                this.focusCorridorFrame(idx);
              }
            } else if (this.corridorFocusedFrameIndex !== null) {
              this.focusCorridorFrame(null);
            }
          }
        } else if (this.activeChamber === 'library') {
          const rect = this.renderer.domElement.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            _ndc.set(
              ((releaseX - rect.left) / rect.width) * 2 - 1,
              -(((releaseY - rect.top) / rect.height) * 2 - 1)
            );
            _raycaster.setFromCamera(_ndc, this.camera);
            const hits = _raycaster.intersectObjects(
              [this.libraryRig.leftClickMesh, this.libraryRig.rightClickMesh],
              false
            );
            if (hits.length > 0) {
              const side = hits[0].object.userData.bookSide as 'left' | 'right' | undefined;
              if (side === 'right') this.turnBookPage(1);
              else if (side === 'left') this.turnBookPage(-1);
            }
          }
        } else if (this.activeChamber === null && this.transitionPhase === 'idle') {
          const hit = this.raycastInteractiveAtClientPos(releaseX, releaseY);
          if (hit?.kind === 'banner') {
            this.onBannerClick?.();
          } else if (hit?.kind === 'gramophone') {
            this.onGramophoneClick?.();
          } else if (hit?.kind === 'main-window') {
            // Clicking the central main Gothic window plunges camera smoothly downward into the Full 2D Portfolio!
            this.descendToPortfolio2D('main');
          } else if (hit?.kind === 'window') {
            // Clicking a focused side window plunges downward into that section of the 2D Portfolio;
            // first click focuses straight-on with 3D carved stone typography!
            if (this.focusedWindowId === hit.windowId) {
              this.descendToPortfolio2D(hit.windowId);
            } else {
              this.focusWindow(hit.windowId);
              this.onWindowFocusChange?.(hit.windowId);
            }
          }
        }
      }
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.portfolio2DActive) return;
    e.preventDefault();
    if (this.activeChamber === 'corridor') {
      // Smoothly walk forward/backward along the medieval picture corridor (clamped at mysterious terminus!)
      this.walkCorridor(e.deltaY * 0.0065);
      return;
    }
    if (this.activeChamber === 'library') {
      if (Math.abs(e.deltaY) > 22) {
        this.turnBookPage(e.deltaY > 0 ? 1 : -1);
      }
      return;
    }
    if (this.activeChamber === 'mirror') return;
    this.targetZoomOffset = clamp(this.targetZoomOffset + e.deltaY * 0.004, -3.2, 2.4);
  };

  private handleResize = () => {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    if (!this.isDisposed) {
      this.scheduleNextFrame();
    }
  };

  private emitTelemetry(azimuthDeg: number, elevationDeg: number) {
    if (this.onTelemetry) {
      // Project 3D banner, antique gramophone & stained-glass window centers to viewport pixels for accurate inspection
      const rect = this.renderer.domElement.getBoundingClientRect();
      _vecA.copy(this.bannerCenterWorld).project(this.camera);
      const bannerScreenX = Math.round(((1 + _vecA.x) * 0.5) * rect.width + rect.left);
      const bannerScreenY = Math.round(((1 - _vecA.y) * 0.5) * rect.height + rect.top);

      _vecA.copy(this.gramophoneRig.worldCenter).project(this.camera);
      const gramophoneScreenX = Math.round(((1 + _vecA.x) * 0.5) * rect.width + rect.left);
      const gramophoneScreenY = Math.round(((1 - _vecA.y) * 0.5) * rect.height + rect.top);

      _vecA.copy(this.mainWindowCenterWorld).project(this.camera);
      const mainWindowScreenX = Math.round(((1 + _vecA.x) * 0.5) * rect.width + rect.left);
      const mainWindowScreenY = Math.round(((1 - _vecA.y) * 0.5) * rect.height + rect.top);

      const windowScreenPoints = {} as Record<PortfolioWindowId, { x: number; y: number }>;
      for (const winId of PORTFOLIO_WINDOW_ORDER) {
        const cfg = getWindowFocusConfig(winId);
        _vecA.set(cfg.windowCenter.x, cfg.windowCenter.y, cfg.windowCenter.z).project(this.camera);
        windowScreenPoints[winId] = {
          x: Math.round(((1 + _vecA.x) * 0.5) * rect.width + rect.left),
          y: Math.round(((1 - _vecA.y) * 0.5) * rect.height + rect.top),
        };
      }

      const activeFocusElapsed = this.focusedWindowId
        ? this.focusElapsedMap[this.focusedWindowId]
        : 0;
      const stoneRevealPct = this.focusedWindowId
        ? Math.min(100, Math.round((activeFocusElapsed / 1.35) * 100))
        : 0;

      const corridorLayout = computeCorridorLayout(this.corridorItemCount);
      const corridorWalkPct =
        corridorLayout.maxWalkDistance > 0
          ? Math.round((this.corridorSmoothWalk / corridorLayout.maxWalkDistance) * 100)
          : 0;

      this.onTelemetry({
        azimuthDeg,
        elevationDeg,
        cameraYawDeg: Math.round((this.smoothOrbitYaw * 180) / Math.PI),
        cameraPitchDeg: Math.round((this.smoothOrbitPitch * 180) / Math.PI),
        windAffectedLeaves: this.lastWindAffectedCount,
        bannerWindCm: this.lastBannerWindCm,
        bannerCursorAffected: this.lastBannerCursorAffected,
        bannerHovered: this.bannerHovered,
        bannerScreenX,
        bannerScreenY,
        gramophoneHovered: this.gramophoneHovered,
        gramophoneScreenX,
        gramophoneScreenY,
        mainWindowHovered: this.mainWindowHovered,
        mainWindowScreenX,
        mainWindowScreenY,
        portfolio2DActive: this.portfolio2DActive,
        focusedWindow: this.focusedWindowId ?? 'none',
        hoveredWindow: this.hoveredWindowId ?? 'none',
        stoneRevealPct,
        activeChamber: this.activeChamber ?? 'none',
        descentFade: Number(this.descentFade.toFixed(2)),
        corridorWalkPct,
        corridorAtTerminus:
          this.activeChamber === 'corridor' &&
          this.corridorTargetWalk >= corridorLayout.maxWalkDistance - 0.15,
        bookPageIndex: this.bookPageIndex,
        mirrorReady: this.activeChamber === 'mirror' && this.mirrorIntroProgress > 0.72,
        windowScreenPoints,
        isSoftwareGl: this.isSoftwareGl,
      });
    }
  }

  private syncUniforms(elapsedSec: number) {
    for (const mat of this.surfaceMaterials) {
      mat.uniforms.uSunDir.value.copy(this.sunDir);
      mat.uniforms.uDispersion.value = this.smoothDispersion;
      mat.uniforms.uIntensity.value = this.smoothIntensity;
    }

    for (const sMat of this.skylightShaftMats) {
      sMat.uniforms.uTime.value = elapsedSec;
      sMat.uniforms.uIntensity.value = this.smoothIntensity;
    }

    // Update each stained glass pane & orient its multi-layered visible volumetric god rays along -sunDir
    _vecB.copy(this.sunDir).negate().normalize();

    for (let i = 0; i < this.windowRigs.length; i++) {
      const rig = this.windowRigs[i];
      rig.glassMaterial.uniforms.uSunDir.value.copy(this.sunDir);
      rig.glassMaterial.uniforms.uDispersion.value = this.smoothDispersion;
      rig.glassMaterial.uniforms.uIntensity.value = this.smoothIntensity;
      rig.glassMaterial.uniforms.uTime.value = elapsedSec;

      const incidence = Math.max(0, this.sunDir.dot(rig.outwardNormal));
      _quatA.setFromUnitVectors(_negZ, _vecA.copy(_vecB).negate());
      rig.beamGroup.quaternion.copy(_quatA);

      // Clearly visible crepuscular volumetric god rays slicing down from every sunlit window
      const beamOpacity = Math.pow(incidence, 0.85) * (i === 0 ? 0.42 : 0.34);
      for (const bMat of rig.beamMaterials) {
        bMat.uniforms.uIntensity.value = this.smoothIntensity;
        bMat.uniforms.uOpacity.value = beamOpacity;
        bMat.uniforms.uTime.value = elapsedSec;
      }
    }

    const backInc = Math.max(0, this.sunDir.dot(this.windowRigs[0].outwardNormal));
    const leftInc = Math.max(0, this.sunDir.dot(this.windowRigs[1].outwardNormal));
    const rightInc = Math.max(0, this.sunDir.dot(this.windowRigs[3].outwardNormal));

    this.backKeyLight.intensity = (1.3 + backInc * 3.8) * this.smoothIntensity;
    this.leftBounceLight.intensity = (0.55 + leftInc * 4.1) * this.smoothIntensity;
    this.rightBounceLight.intensity = (0.55 + rightInc * 4.1) * this.smoothIntensity;
  }

  private tick = () => {
    if (this.isDisposed) return;

    const now = performance.now();
    // Real wall-clock dt (capped at 0.45s) keeps camera focus & 3D stone typography timing consistent
    // across high-refresh GPUs and slower renderers, while physDt keeps spring/leaf physics rock-solid.
    const rawDt = Math.min(0.45, Math.max(0.001, (now - this.lastTime) / 1000));
    const dt = Math.min(0.05, rawDt);
    this.lastTime = now;
    this.elapsed += rawDt;

    // 1. Update external sun target (live cursor, Solar Drift, or luminous backlight bias when zoomed on a window)
    let aimX = this.targetPointer.x;
    let aimY = this.targetPointer.y;
    if (this.solarDrift) {
      aimX = Math.sin(this.elapsed * 0.32) * 0.85;
      aimY = Math.cos(this.elapsed * 0.21) * 0.45 - 0.08;
    } else if (this.focusedWindowId !== null) {
      const focusCfg = getWindowFocusConfig(this.focusedWindowId);
      aimX = focusCfg.sunAimBias.x * 0.72 + aimX * 0.28;
      aimY = focusCfg.sunAimBias.y * 0.55 + aimY * 0.45;
    }

    this.smoothPointer.x = dampValue(this.smoothPointer.x, aimX, 5.5, rawDt);
    this.smoothPointer.y = dampValue(this.smoothPointer.y, aimY, 5.5, rawDt);
    this.smoothDispersion = dampValue(this.smoothDispersion, this.targetDispersion, 7.0, rawDt);
    this.smoothIntensity = dampValue(this.smoothIntensity, this.targetIntensity, 7.0, rawDt);
    this.smoothOrbitYaw = dampValue(this.smoothOrbitYaw, this.targetOrbitYaw, 8.0, rawDt);
    this.smoothOrbitPitch = dampValue(this.smoothOrbitPitch, this.targetOrbitPitch, 8.0, rawDt);
    this.smoothZoomOffset = dampValue(this.smoothZoomOffset, this.targetZoomOffset, 7.0, rawDt);

    const sunSample = cursorToSunDirection(this.smoothPointer.x, this.smoothPointer.y);
    this.sunDir.set(sunSample.dir.x, sunSample.dir.y, sunSample.dir.z);

    // 1.5 Step Vertical Descent / Ascent Transition (to 2D Portfolio OR hidden 3D underground chambers)
    const transitionHalfSec = 0.42;
    const transitionTotalSec = 0.84;
    if (this.transitionPhase !== 'idle') {
      this.transitionElapsed += rawDt;
      const halfT = clamp(this.transitionElapsed / transitionHalfSec, 0, 1);

      if (!this.transitionSwapped && this.transitionElapsed >= transitionHalfSec) {
        this.transitionSwapped = true;
        if (this.transitionPhase === 'descending-2d' && this.pendingPortfolio2DSource) {
          this.portfolio2DActive = true;
          this.activeChamber = null;
          this.corridorRig.group.visible = false;
          this.libraryRig.group.visible = false;
          this.mirrorRig.group.visible = false;
          this.onEnterPortfolio2D?.(this.pendingPortfolio2DSource);
        } else if (this.transitionPhase === 'ascending-2d') {
          this.portfolio2DActive = false;
          const preset = CAMERA_PRESETS[this.currentPreset];
          this.camPos.set(preset.position.x, preset.position.y - 1.45, preset.position.z);
          this.camLook.copy(preset.lookAt);
          this.camFov = preset.fov;
          this.focusedWindowId = null;
          this.onWindowFocusChange?.(null);
          this.onExitPortfolio2D?.();
        } else if (this.transitionPhase === 'descending' && this.pendingChamber) {
          this.activeChamber = this.pendingChamber;
          this.corridorRig.group.visible = this.activeChamber === 'corridor';
          this.libraryRig.group.visible = this.activeChamber === 'library';
          this.mirrorRig.group.visible = this.activeChamber === 'mirror';

          this.corridorTargetWalk = 0;
          this.corridorSmoothWalk = 0;
          this.corridorFocusedFrameIndex = null;
          this.mirrorIntroProgress = 0;

          const entryPose = computeChamberCameraPose(this.activeChamber, {
            corridorWalkDist: 0,
            corridorFocusedFrameIndex: null,
            corridorItemCount: this.corridorItemCount,
            mirrorIntroProgress: 0,
          });
          this.camPos.set(entryPose.position.x, entryPose.position.y + 1.85, entryPose.position.z + 0.65);
          this.camLook.set(entryPose.lookAt.x, entryPose.lookAt.y, entryPose.lookAt.z);
          this.camFov = entryPose.fov;
          this.onChamberChange?.(this.activeChamber);
        } else if (this.transitionPhase === 'ascending') {
          this.activeChamber = null;
          this.corridorRig.group.visible = false;
          this.libraryRig.group.visible = false;
          this.mirrorRig.group.visible = false;

          const preset = CAMERA_PRESETS[this.currentPreset];
          this.camPos.set(preset.position.x, preset.position.y - 1.2, preset.position.z);
          this.camLook.copy(preset.lookAt);
          this.camFov = preset.fov;
          this.focusedWindowId = null;
          this.onWindowFocusChange?.(null);
          this.onChamberChange?.(null);
        }
      }

      if (this.transitionElapsed < transitionHalfSec) {
        this.descentFade = halfT * halfT;
      } else {
        const liftT = clamp(
          (this.transitionElapsed - transitionHalfSec) / (transitionTotalSec - transitionHalfSec),
          0,
          1
        );
        this.descentFade = 1 - liftT * (2 - liftT);
      }

      if (this.transitionElapsed >= transitionTotalSec) {
        this.transitionPhase = 'idle';
        this.descentFade = 0;
      }
    } else {
      this.descentFade = 0;
    }

    if (Math.abs(this.descentFade - this.lastEmittedFade) > 0.015) {
      this.lastEmittedFade = this.descentFade;
      this.onDescentFadeChange?.(this.descentFade);
    }

    // 2. Smoothly compose camera position + downward plunge OR straight-on window focus OR sanctuary orbit
    let desiredCamX: number;
    let desiredCamY: number;
    let desiredCamZ: number;
    let targetLookX: number;
    let targetLookY: number;
    let targetLookZ: number;
    let targetFov: number;

    if (
      (this.transitionPhase === 'descending' || this.transitionPhase === 'descending-2d') &&
      !this.transitionSwapped
    ) {
      // Camera pitches downward and plunges smoothly toward the dark stone cathedral floor
      const drop = clamp(this.transitionElapsed / transitionHalfSec, 0, 1);
      const easeIn = drop * drop;
      desiredCamX = this.camPos.x;
      desiredCamY = this.camPos.y - easeIn * 4.2;
      desiredCamZ = this.camPos.z;
      targetLookX = this.camLook.x;
      targetLookY = this.camLook.y - easeIn * 8.5;
      targetLookZ = this.camLook.z;
      targetFov = this.camFov + easeIn * 8;
    } else if (this.activeChamber !== null) {
      if (this.activeChamber === 'corridor') {
        this.corridorSmoothWalk = dampValue(
          this.corridorSmoothWalk,
          this.corridorTargetWalk,
          6.8,
          rawDt
        );
        this.corridorRig.update(this.elapsed);
      } else if (this.activeChamber === 'library') {
        this.libraryRig.update(rawDt, this.elapsed);
      } else if (this.activeChamber === 'mirror') {
        this.mirrorIntroProgress = Math.min(1, this.mirrorIntroProgress + rawDt * 0.78);
        this.mirrorRig.update(this.elapsed);
      }

      const chamberPose = computeChamberCameraPose(this.activeChamber, {
        corridorWalkDist: this.corridorSmoothWalk,
        corridorFocusedFrameIndex: this.corridorFocusedFrameIndex,
        corridorItemCount: this.corridorItemCount,
        mirrorIntroProgress: this.mirrorIntroProgress,
      });

      const gentleSwayX =
        this.activeChamber === 'corridor' && this.corridorFocusedFrameIndex === null
          ? this.smoothPointer.x * 0.14
          : this.activeChamber === 'library'
            ? this.smoothPointer.x * 0.08
            : 0;
      const gentleSwayY =
        this.activeChamber === 'corridor' && this.corridorFocusedFrameIndex === null
          ? this.smoothPointer.y * 0.08
          : this.activeChamber === 'library'
            ? this.smoothPointer.y * 0.05
            : 0;

      desiredCamX = chamberPose.position.x + gentleSwayX;
      desiredCamY = chamberPose.position.y + gentleSwayY;
      desiredCamZ = chamberPose.position.z;
      targetLookX = chamberPose.lookAt.x;
      targetLookY = chamberPose.lookAt.y;
      targetLookZ = chamberPose.lookAt.z;
      targetFov = chamberPose.fov;
    } else if (this.focusedWindowId !== null) {
      const focusCfg = getWindowFocusConfig(this.focusedWindowId);
      targetFov = focusCfg.cameraFov;

      // Subtle living parallax in focused straight-on view (zero framing distortion)
      const pLateral = this.isDraggingCamera ? 0 : this.smoothPointer.x * 0.14;
      const pVert = this.isDraggingCamera ? 0 : this.smoothPointer.y * 0.08;

      _vecC.set(
        focusCfg.cameraPos.x - focusCfg.cameraLookAt.x,
        focusCfg.cameraPos.y - focusCfg.cameraLookAt.y,
        focusCfg.cameraPos.z - focusCfg.cameraLookAt.z
      );
      const focusDist = Math.max(3.6, _vecC.length() + this.smoothZoomOffset * 0.55);

      _vecD.set(
        focusCfg.cameraLookAt.x - focusCfg.cameraPos.x,
        focusCfg.cameraLookAt.y - focusCfg.cameraPos.y,
        focusCfg.cameraLookAt.z - focusCfg.cameraPos.z
      ).normalize();
      _vecD.applyAxisAngle(_upAxis, this.smoothOrbitYaw * 0.55);
      _camRight.crossVectors(_vecD, _upAxis).normalize();
      _vecD.applyAxisAngle(_camRight, this.smoothOrbitPitch * 0.55).normalize();

      desiredCamX = clamp(
        focusCfg.cameraPos.x - _vecD.x * (this.smoothZoomOffset * 0.45),
        -5.4,
        5.4
      );
      desiredCamY = clamp(focusCfg.cameraPos.y + pVert, 1.2, 7.2);
      desiredCamZ = clamp(focusCfg.cameraPos.z + pLateral * focusCfg.inwardNormal.x, -7.8, 8.2);

      targetLookX = desiredCamX + _vecD.x * focusDist;
      targetLookY = desiredCamY + _vecD.y * focusDist;
      targetLookZ = desiredCamZ + _vecD.z * focusDist;
    } else {
      const preset = CAMERA_PRESETS[this.currentPreset];
      targetFov = preset.fov;
      const parallaxX = this.isDraggingCamera ? 0 : this.smoothPointer.x * 0.28;
      const parallaxY = this.isDraggingCamera ? 0 : this.smoothPointer.y * 0.14;

      _vecC.copy(preset.position).sub(preset.lookAt);
      const baseDist = Math.max(2.2, _vecC.length() + this.smoothZoomOffset);
      _vecC.normalize();

      _vecD.copy(preset.lookAt).sub(preset.position).normalize();
      _vecD.applyAxisAngle(_upAxis, this.smoothOrbitYaw);
      _camRight.crossVectors(_vecD, _upAxis).normalize();
      _vecD.applyAxisAngle(_camRight, this.smoothOrbitPitch).normalize();

      desiredCamX = clamp(
        preset.position.x + parallaxX - Math.sin(this.smoothOrbitYaw) * 1.4,
        -5.4,
        5.4
      );
      desiredCamY = clamp(
        preset.position.y + parallaxY - Math.sin(this.smoothOrbitPitch) * 0.45,
        0.85,
        7.2
      );
      desiredCamZ = clamp(
        preset.position.z + this.smoothZoomOffset * 0.75,
        -7.5,
        8.6
      );

      targetLookX = this.camPos.x + _vecD.x * baseDist;
      targetLookY = this.camPos.y + _vecD.y * baseDist;
      targetLookZ = this.camPos.z + _vecD.z * baseDist;
    }

    const camLambda =
      this.activeChamber !== null ? 6.8 : this.focusedWindowId !== null ? 7.2 : 6.2;
    const lookLambda =
      this.activeChamber !== null ? 8.2 : this.focusedWindowId !== null ? 9.0 : 9.2;
    this.camPos.x = dampValue(this.camPos.x, desiredCamX, camLambda, rawDt);
    this.camPos.y = dampValue(this.camPos.y, desiredCamY, camLambda, rawDt);
    this.camPos.z = dampValue(this.camPos.z, desiredCamZ, camLambda, rawDt);

    this.camLook.x = dampValue(this.camLook.x, targetLookX, lookLambda, rawDt);
    this.camLook.y = dampValue(this.camLook.y, targetLookY, lookLambda, rawDt);
    this.camLook.z = dampValue(this.camLook.z, targetLookZ, lookLambda, rawDt);

    this.camFov = dampValue(this.camFov, targetFov, 5.5, rawDt);
    if (Math.abs(this.camera.fov - this.camFov) > 0.02) {
      this.camera.fov = this.camFov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPos);
    this.camera.up.copy(_upAxis);
    this.camera.lookAt(this.camLook);
    this.camera.updateMatrixWorld();

    // Project Magic Mirror glass screen bounds so the interactive Video Player locks seamlessly inside the gilded frame
    if (this.activeChamber === 'mirror' && this.onMirrorBoundsChange) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const bounds = this.mirrorRig.getMirrorScreenBounds(this.camera, rect.width, rect.height);
      const visibleAfterIntro = bounds.visible && this.mirrorIntroProgress > 0.55;
      const key = `${bounds.left},${bounds.top},${bounds.width},${bounds.height},${visibleAfterIntro}`;
      if (key !== this.lastMirrorBoundsKey) {
        this.lastMirrorBoundsKey = key;
        this.onMirrorBoundsChange({ ...bounds, visible: visibleAfterIntro });
      }
    }

    // 3. Build 3D Cursor Wind Force-Field from mouse ray & swipe velocity
    _ndc.set(this.cursorNdc.x, this.cursorNdc.y);
    _raycaster.setFromCamera(_ndc, this.camera);

    // Map 2D screen swipe velocity into camera-aligned 3D world gust vector
    this.camera.getWorldDirection(_camForward);
    _camRight.crossVectors(_camForward, _upAxis).normalize();
    _camUp.crossVectors(_camRight, _camForward).normalize();

    const gustWorldX = _camRight.x * this.cursorSwipeVel.x + _camUp.x * this.cursorSwipeVel.y;
    const gustWorldY = _camRight.y * this.cursorSwipeVel.x + _camUp.y * this.cursorSwipeVel.y;
    const gustWorldZ = _camRight.z * this.cursorSwipeVel.x + _camUp.z * this.cursorSwipeVel.y;

    const cursorField: CursorWindField = {
      active: this.pointerActive && !this.isDraggingCamera,
      rayOrigin: {
        x: _raycaster.ray.origin.x,
        y: _raycaster.ray.origin.y,
        z: _raycaster.ray.origin.z,
      },
      rayDir: {
        x: _raycaster.ray.direction.x,
        y: _raycaster.ray.direction.y,
        z: _raycaster.ray.direction.z,
      },
      gustVel: { x: gustWorldX, y: gustWorldY, z: gustWorldZ },
      radius: 2.15,
      strength: 1.65,
    };

    // Exponentially decay cursor gust impulse so leaves coast gracefully after mouse pauses
    const gustDecay = Math.exp(-6.5 * dt);
    this.cursorSwipeVel.x *= gustDecay;
    this.cursorSwipeVel.y *= gustDecay;

    // 4. Step Falling Leaves, Medieval Cloth Banner Physics + Sway Hanging Canopy, Vines & Branches
    const windStep = stepLeavesEnsemble(
      this.fallingLeaves,
      dt,
      this.elapsed,
      cursorField,
      this.leafSpawnAnchors,
      this.chamberBounds
    );
    this.lastWindAffectedCount = windStep.affectedByCursorCount;
    this.updateFallingLeavesMatrices();
    this.updateCanopyWindSway(this.elapsed, cursorField);
    this.updateHangingVinesWind(dt, this.elapsed, cursorField);

    // Step 3D weathered cloth banner under ambient breeze + mouse 3D wind force-field
    const bannerPosAttr = this.bannerGeometry.getAttribute('position') as THREE.BufferAttribute;
    const bannerStep = stepBannerCloth(
      this.bannerCloth,
      bannerPosAttr.array as Float32Array,
      dt,
      this.elapsed,
      cursorField
    );
    bannerPosAttr.needsUpdate = true;
    this.bannerGeometry.computeVertexNormals();
    this.lastBannerWindCm = Math.round(bannerStep.maxWindDisplacement * 100);
    this.lastBannerCursorAffected = bannerStep.cursorAffected;

    // Animate antique 3D gramophone record spin & colorful floating musical notes
    if (this.activeChamber === null && !this.portfolio2DActive) {
      this.gramophoneRig.update(dt, this.elapsed, this.camera);
    }

    // Hover detection on Sanctuary banner, antique gramophone, central window & 4 side windows
    let nowBannerHovered = false;
    let nowGramHovered = false;
    let nowMainWinHovered = false;
    let nowWindowHovered: PortfolioWindowId | null = null;
    let chamberClickableHover = false;

    if (this.pointerActive && !this.isDraggingCamera && !this.portfolio2DActive) {
      if (this.activeChamber === 'corridor') {
        chamberClickableHover =
          _raycaster.intersectObjects(this.corridorRig.clickableFrames, false).length > 0;
      } else if (this.activeChamber === 'library') {
        chamberClickableHover =
          _raycaster.intersectObjects(
            [this.libraryRig.leftClickMesh, this.libraryRig.rightClickMesh],
            false
          ).length > 0;
      } else if (this.activeChamber === null && this.transitionPhase === 'idle') {
        if (_raycaster.intersectObject(this.bannerMesh, false).length > 0) {
          nowBannerHovered = true;
        } else if (
          this.gramophoneRig &&
          _raycaster.intersectObject(this.gramophoneRig.hitMesh, false).length > 0
        ) {
          nowGramHovered = true;
        } else if (this.clickableWindowMeshes.length > 0) {
          const winHits = _raycaster.intersectObjects(this.clickableWindowMeshes, false);
          if (winHits.length > 0) {
            nowWindowHovered = (winHits[0].object.userData.windowId as PortfolioWindowId) ?? null;
          } else if (
            this.mainWindowHitMesh &&
            _raycaster.intersectObject(this.mainWindowHitMesh, false).length > 0
          ) {
            nowMainWinHovered = true;
          }
        }
      }
    }

    if (nowBannerHovered !== this.bannerHovered) {
      this.bannerHovered = nowBannerHovered;
      this.onBannerHoverChange?.(nowBannerHovered);
    }
    if (nowGramHovered !== this.gramophoneHovered) {
      this.gramophoneHovered = nowGramHovered;
      this.gramophoneRig.setHovered(nowGramHovered);
      this.onGramophoneHoverChange?.(nowGramHovered);
    }
    if (nowMainWinHovered !== this.mainWindowHovered) {
      this.mainWindowHovered = nowMainWinHovered;
      this.onMainWindowHoverChange?.(nowMainWinHovered);
    }
    if (nowWindowHovered !== this.hoveredWindowId) {
      this.hoveredWindowId = nowWindowHovered;
      this.onWindowHoverChange?.(nowWindowHovered);
    }
    if (!this.isDraggingCamera) {
      this.renderer.domElement.style.cursor =
        nowBannerHovered ||
        nowGramHovered ||
        nowMainWinHovered ||
        nowWindowHovered !== null ||
        chamberClickableHover
          ? 'pointer'
          : this.activeChamber !== null || this.portfolio2DActive
            ? 'default'
            : 'grab';
    }

    this.bannerHoverGlow = dampValue(this.bannerHoverGlow, nowBannerHovered ? 1 : 0, 8.0, dt);
    this.bannerMaterial.emissiveIntensity = 0.24 + this.bannerHoverGlow * 0.16;

    // Animate 3D carved monumental stone titles for each focused window using real wall-clock rawDt
    for (const winId of PORTFOLIO_WINDOW_ORDER) {
      if (winId === this.focusedWindowId) {
        this.focusElapsedMap[winId] = Math.min(4.0, this.focusElapsedMap[winId] + rawDt);
      } else {
        this.focusElapsedMap[winId] = Math.max(0, this.focusElapsedMap[winId] - rawDt * 4.5);
      }
      this.stoneTitleRigs[winId]?.updateAnimation(this.focusElapsedMap[winId], this.elapsed);
    }

    // Subtle organic creaking sway on the overarching gnarled branches
    this.treeGroup.rotation.z = Math.sin(this.elapsed * 0.48) * 0.006;
    this.treeGroup.rotation.x = Math.cos(this.elapsed * 0.36) * 0.004;

    // 5. Wind-reactive swirling airborne cathedral dust motes inside the volumetric light shafts
    const dustPosAttr = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    stepDustMotesWithWind(
      dustPosAttr.array as Float32Array,
      this.dustVelocities,
      dt,
      this.elapsed,
      cursorField,
      {
        minX: -5.8,
        maxX: 5.8,
        minY: 0.45,
        maxY: 8.8,
        minZ: -8.8,
        maxZ: 5.6,
      }
    );
    dustPosAttr.needsUpdate = true;

    // 6. Push optical uniforms & render
    this.syncUniforms(this.elapsed);
    this.renderer.render(this.scene, this.camera);

    if (now - this.lastTelemetryMs > 130) {
      this.lastTelemetryMs = now;
      this.emitTelemetry(sunSample.azimuthDeg, sunSample.elevationDeg);
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame() {
    if (this.isDisposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 18);
        }
      };
      this.frameId = window.setTimeout(poll, 8);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mousemove', this.handleWindowMouseMove);
    window.removeEventListener('mouseup', this.handleWindowMouseUp);
    dom.removeEventListener('touchstart', this.handleTouchStart);
    window.removeEventListener('touchmove', this.handleWindowTouchMove);
    window.removeEventListener('touchend', this.handleWindowMouseUp);
    dom.removeEventListener('wheel', this.handleWheel);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.textures.cathedral.dispose();
    this.textures.rosette.dispose();
    this.textures.sideGothic.dispose();
    this.textures.sideRosette.dispose();
    this.textures.allegoricalWindows.forEach((t) => t.dispose());
    this.textures.allegoricalAtlas.dispose();
    Object.values(this.textures.bannerFlags).forEach((t) => t.dispose());
    this.textures.bannerClothBump.dispose();
    this.textures.tileAlbedo.dispose();
    this.textures.tileNormal.dispose();
    this.textures.masonryAlbedo.dispose();
    this.textures.masonryBump.dispose();
    this.textures.masonryRoughness.dispose();
    this.textures.glassNormal.dispose();
    this.textures.dustSprite.dispose();
    this.textures.barkAlbedo.dispose();
    this.textures.barkBump.dispose();
    this.textures.leafTexture.dispose();
    this.gramophoneRig.dispose();
    this.surfaceTextures.dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
