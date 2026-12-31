import * as THREE from 'three';
import { computeStoneLetterPose } from './windowFocus';

/**
 * Procedural 3D Carved Monumental Stone Typography (zero external font files / zero 404s).
 *
 * Constructs crisp, bold Roman/Gothic chiseled uppercase letters using THREE.Shape +
 * THREE.ExtrudeGeometry with multi-segment beveled stone edges, paired with a carved
 * cathedral ashlar stone lintel underline and warm raking architectural rim light.
 */

interface GlyphSpec {
  width: number;
  build: () => THREE.Shape[];
}

function rectShape(x: number, y: number, w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(x, y);
  s.lineTo(x + w, y);
  s.lineTo(x + w, y + h);
  s.lineTo(x, y + h);
  s.closePath();
  return s;
}

function polyShape(pts: Array<[number, number]>, holes?: Array<Array<[number, number]>>): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  if (holes) {
    for (const holePts of holes) {
      const p = new THREE.Path();
      p.moveTo(holePts[0][0], holePts[0][1]);
      for (let i = 1; i < holePts.length; i++) {
        p.lineTo(holePts[i][0], holePts[i][1]);
      }
      p.closePath();
      s.holes.push(p);
    }
  }
  return s;
}

/**
 * Generates an octagonal/chamfered medieval chiseled ring (for O, C, G, D, etc.)
 * which reads authentically like hand-carved gothic limestone masonry!
 */
function buildChiseledO(w: number, h: number, st: number): THREE.Shape {
  const c = 0.16; // corner chamfer
  const ic = 0.10;
  return polyShape(
    [
      [c, 0],
      [w - c, 0],
      [w, c],
      [w, h - c],
      [w - c, h],
      [c, h],
      [0, h - c],
      [0, c],
    ],
    [
      [
        [st + ic, st],
        [st, st + ic],
        [st, h - st - ic],
        [st + ic, h - st],
        [w - st - ic, h - st],
        [w - st, h - st - ic],
        [w - st, st + ic],
        [w - st - ic, st],
      ],
    ]
  );
}

const H = 1.0; // normalized glyph height
const ST = 0.175; // bold architectural stone stroke thickness

const GLYPH_MAP: Record<string, GlyphSpec> = {
  A: {
    width: 0.78,
    build: () => [
      polyShape(
        [
          [0, 0],
          [0.19, 0],
          [0.25, 0.24],
          [0.53, 0.24],
          [0.59, 0],
          [0.78, 0],
          [0.49, H],
          [0.29, H],
        ],
        [
          [
            [0.30, 0.40],
            [0.39, 0.76],
            [0.48, 0.40],
          ],
        ]
      ),
    ],
  },
  C: {
    width: 0.72,
    build: () => [
      polyShape([
        [0.16, 0],
        [0.72, 0],
        [0.72, ST],
        [0.22, ST],
        [ST, 0.24],
        [ST, H - 0.24],
        [0.22, H - ST],
        [0.72, H - ST],
        [0.72, H],
        [0.16, H],
        [0, H - 0.16],
        [0, 0.16],
      ]),
    ],
  },
  D: {
    width: 0.74,
    build: () => [
      polyShape(
        [
          [0, 0],
          [0.54, 0],
          [0.74, 0.20],
          [0.74, H - 0.20],
          [0.54, H],
          [0, H],
        ],
        [
          [
            [ST, ST],
            [ST, H - ST],
            [0.47, H - ST],
            [0.74 - ST, H - 0.26],
            [0.74 - ST, 0.26],
            [0.47, ST],
          ],
        ]
      ),
    ],
  },
  E: {
    width: 0.66,
    build: () => [
      polyShape([
        [0, 0],
        [0.66, 0],
        [0.66, ST],
        [ST, ST],
        [ST, 0.42],
        [0.56, 0.42],
        [0.56, 0.58],
        [ST, 0.58],
        [ST, H - ST],
        [0.66, H - ST],
        [0.66, H],
        [0, H],
      ]),
    ],
  },
  G: {
    width: 0.76,
    build: () => [
      polyShape([
        [0.16, 0],
        [0.64, 0],
        [0.76, 0.12],
        [0.76, 0.54],
        [0.40, 0.54],
        [0.40, 0.39],
        [0.58, 0.39],
        [0.58, ST],
        [0.22, ST],
        [ST, 0.24],
        [ST, H - 0.24],
        [0.22, H - ST],
        [0.74, H - ST],
        [0.74, H],
        [0.16, H],
        [0, H - 0.16],
        [0, 0.16],
      ]),
    ],
  },
  H: {
    width: 0.74,
    build: () => [
      polyShape([
        [0, 0],
        [ST, 0],
        [ST, 0.42],
        [0.74 - ST, 0.42],
        [0.74 - ST, 0],
        [0.74, 0],
        [0.74, H],
        [0.74 - ST, H],
        [0.74 - ST, 0.59],
        [ST, 0.59],
        [ST, H],
        [0, H],
      ]),
    ],
  },
  I: {
    width: 0.38,
    build: () => [
      // Chiseled Roman serifed 'I'
      polyShape([
        [0, 0],
        [0.38, 0],
        [0.38, 0.14],
        [0.28, 0.14],
        [0.28, H - 0.14],
        [0.38, H - 0.14],
        [0.38, H],
        [0, H],
        [0, H - 0.14],
        [0.10, H - 0.14],
        [0.10, 0.14],
        [0, 0.14],
      ]),
    ],
  },
  L: {
    width: 0.64,
    build: () => [
      polyShape([
        [0, 0],
        [0.64, 0],
        [0.64, ST],
        [ST, ST],
        [ST, H],
        [0, H],
      ]),
    ],
  },
  M: {
    width: 0.88,
    build: () => [
      polyShape([
        [0, 0],
        [ST, 0],
        [ST, 0.66],
        [0.44, 0.24],
        [0.88 - ST, 0.66],
        [0.88 - ST, 0],
        [0.88, 0],
        [0.88, H],
        [0.71, H],
        [0.44, 0.50],
        [0.17, H],
        [0, H],
      ]),
    ],
  },
  N: {
    width: 0.76,
    build: () => [
      polyShape([
        [0, 0],
        [ST, 0],
        [ST, 0.68],
        [0.76 - ST, 0],
        [0.76, 0],
        [0.76, H],
        [0.76 - ST, H],
        [0.76 - ST, 0.32],
        [ST, H],
        [0, H],
      ]),
    ],
  },
  O: {
    width: 0.78,
    build: () => [buildChiseledO(0.78, H, ST)],
  },
  P: {
    width: 0.70,
    build: () => [
      polyShape(
        [
          [0, 0],
          [ST, 0],
          [ST, 0.42],
          [0.54, 0.42],
          [0.70, 0.56],
          [0.70, 0.86],
          [0.54, H],
          [0, H],
        ],
        [
          [
            [ST, 0.57],
            [ST, H - ST],
            [0.48, H - ST],
            [0.53, 0.78],
            [0.53, 0.62],
            [0.48, 0.57],
          ],
        ]
      ),
    ],
  },
  R: {
    width: 0.74,
    build: () => [
      polyShape(
        [
          [0, 0],
          [ST, 0],
          [ST, 0.42],
          [0.36, 0.42],
          [0.55, 0],
          [0.74, 0],
          [0.54, 0.44],
          [0.70, 0.58],
          [0.70, 0.86],
          [0.54, H],
          [0, H],
        ],
        [
          [
            [ST, 0.57],
            [ST, H - ST],
            [0.48, H - ST],
            [0.53, 0.78],
            [0.53, 0.62],
            [0.48, 0.57],
          ],
        ]
      ),
    ],
  },
  S: {
    width: 0.70,
    build: () => [
      polyShape([
        [0, 0.14],
        [0.14, 0],
        [0.56, 0],
        [0.70, 0.15],
        [0.70, 0.44],
        [0.56, 0.57],
        [0.21, 0.57],
        [0.17, 0.62],
        [0.17, 0.79],
        [0.23, H - ST],
        [0.68, H - ST],
        [0.68, H],
        [0.15, H],
        [0, 0.85],
        [0, 0.56],
        [0.14, 0.42],
        [0.49, 0.42],
        [0.53, 0.37],
        [0.53, 0.21],
        [0.47, ST],
        [0, ST],
      ]),
    ],
  },
  T: {
    width: 0.72,
    build: () => [
      polyShape([
        [0.27, 0],
        [0.45, 0],
        [0.45, H - ST],
        [0.72, H - ST],
        [0.72, H],
        [0, H],
        [0, H - ST],
        [0.27, H - ST],
      ]),
    ],
  },
  U: {
    width: 0.74,
    build: () => [
      polyShape([
        [0.16, 0],
        [0.58, 0],
        [0.74, 0.16],
        [0.74, H],
        [0.74 - ST, H],
        [0.74 - ST, 0.23],
        [0.51, ST],
        [0.23, ST],
        [ST, 0.23],
        [ST, H],
        [0, H],
        [0, 0.16],
      ]),
    ],
  },
  V: {
    width: 0.78,
    build: () => [
      polyShape([
        [0.29, 0],
        [0.49, 0],
        [0.78, H],
        [0.59, H],
        [0.39, 0.25],
        [0.19, H],
        [0, H],
      ]),
    ],
  },
};

export interface CarvedStoneTitleRig {
  group: THREE.Group;
  letterMeshes: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
  }>;
  lintelGroup: THREE.Group;
  rimLight: THREE.PointLight;
  updateAnimation: (focusElapsedSec: number, ambientTimeSec: number) => void;
}

/**
 * Builds a complete 3D carved limestone/basalt architectural title mounted in front of a window,
 * with individually animatable 3D beveled stone letters, a carved stone cornice bar with diamond
 * end-bosses, and a dedicated warm grazing raking light that catches the chiseled bevels.
 */
export function buildCarvedStoneTitle(
  text: string,
  stoneFaceMat: THREE.Material,
  stoneSideMat: THREE.Material,
  darkTrimMat: THREE.Material,
  maxWidth = 5.35
): CarvedStoneTitleRig {
  const group = new THREE.Group();
  const upper = text.toUpperCase();
  const chars = Array.from(upper);

  const letterSpacing = 0.12;
  const spaceWidth = 0.38;

  // Measure raw width in normalized glyph units
  let totalRawWidth = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ') {
      totalRawWidth += spaceWidth;
    } else {
      const spec = GLYPH_MAP[ch] ?? { width: 0.62, build: () => [rectShape(0, 0, 0.62, H)] };
      totalRawWidth += spec.width;
    }
    if (i < chars.length - 1) {
      totalRawWidth += letterSpacing;
    }
  }

  // Fit majestically across the window front with bold sculptural proportions
  const glyphScale = Math.min(0.76, maxWidth / Math.max(1, totalRawWidth));
  const scaledTotalW = totalRawWidth * glyphScale;

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.072,
    bevelSize: 0.044,
    bevelSegments: 3,
    curveSegments: 6,
  };

  const letterMaterials = [stoneFaceMat, stoneSideMat];
  const letterMeshes: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number }> = [];

  let cursorX = -scaledTotalW * 0.5;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ') {
      cursorX += (spaceWidth + letterSpacing) * glyphScale;
      continue;
    }

    const spec = GLYPH_MAP[ch] ?? { width: 0.62, build: () => [rectShape(0, 0, 0.62, H)] };
    const shapes = spec.build();
    const geom = new THREE.ExtrudeGeometry(shapes, extrudeSettings);

    // Center each individual letter locally around its own pivot for clean rotational settling
    const gw = spec.width;
    geom.translate(-gw * 0.5, -H * 0.5, -extrudeSettings.depth! * 0.5);
    geom.scale(glyphScale, glyphScale, glyphScale);

    // Scale UVs so weathered stone masonry grain reads crisply across carved letter faces
    const uvAttr = geom.attributes.uv;
    if (uvAttr) {
      for (let vi = 0; vi < uvAttr.count; vi++) {
        uvAttr.setXY(vi, uvAttr.getX(vi) * 0.6, uvAttr.getY(vi) * 0.6);
      }
      uvAttr.needsUpdate = true;
    }

    const mesh = new THREE.Mesh(geom, letterMaterials);
    const baseX = cursorX + gw * 0.5 * glyphScale;
    const baseY = 0.06;
    mesh.position.set(baseX, baseY, 0);
    mesh.visible = false;
    group.add(mesh);

    letterMeshes.push({ mesh, baseX, baseY });
    cursorX += (gw + letterSpacing) * glyphScale;
  }

  // Carved Medieval Architectural Stone Lintel / Cornice Underline Molding with Diamond Bosses
  const lintelGroup = new THREE.Group();
  const barWidth = scaledTotalW + 0.68;
  const barMesh = new THREE.Mesh(
    new THREE.BoxGeometry(barWidth, 0.095, 0.22),
    darkTrimMat
  );
  barMesh.position.set(0, -glyphScale * 0.68, -0.02);
  lintelGroup.add(barMesh);

  const subBarMesh = new THREE.Mesh(
    new THREE.BoxGeometry(barWidth * 0.82, 0.044, 0.27),
    stoneFaceMat
  );
  subBarMesh.position.set(0, -glyphScale * 0.78, 0.02);
  lintelGroup.add(subBarMesh);

  const bossGeom = new THREE.OctahedronGeometry(0.105, 0);
  for (const side of [-1, 1]) {
    const boss = new THREE.Mesh(bossGeom, stoneFaceMat);
    boss.position.set(side * (barWidth * 0.5 + 0.05), -glyphScale * 0.68, 0.04);
    boss.scale.set(1.28, 0.88, 0.88);
    lintelGroup.add(boss);
  }
  lintelGroup.visible = false;
  group.add(lintelGroup);

  // Dual architectural raking lights (warm golden key + cool twilight stone fill) sculpting the 3D bevels
  const rimLight = new THREE.PointLight(0xffe6bd, 0, 9.5, 1.35);
  rimLight.position.set(-1.35, 1.45, 2.55);
  group.add(rimLight);

  const fillLight = new THREE.PointLight(0x9dc2ff, 0, 8.5, 1.45);
  fillLight.position.set(1.65, -0.85, 2.25);
  group.add(fillLight);

  group.visible = false;

  const updateAnimation = (focusElapsedSec: number, ambientTimeSec: number) => {
    if (focusElapsedSec <= 0.005) {
      group.visible = false;
      rimLight.intensity = 0;
      fillLight.intensity = 0;
      return;
    }

    group.visible = true;
    const total = letterMeshes.length;
    let avgProgress = 0;

    for (let i = 0; i < total; i++) {
      const item = letterMeshes[i];
      const pose = computeStoneLetterPose(i, total, focusElapsedSec);
      avgProgress += pose.progress;
      item.mesh.visible = pose.visible;
      if (!pose.visible) continue;

      // Subtle living monolithic levitation breathing once settled
      const settledFloat =
        pose.progress > 0.92
          ? Math.sin(ambientTimeSec * 1.4 + i * 0.45) * 0.012 * ((pose.progress - 0.92) / 0.08)
          : 0;

      item.mesh.position.set(
        item.baseX,
        item.baseY + pose.offsetY + settledFloat,
        pose.offsetZ
      );
      item.mesh.rotation.set(pose.rotX, 0, 0);
      item.mesh.scale.setScalar(pose.scale);
    }

    avgProgress /= Math.max(1, total);

    // Animate carved stone cornice underline bar gliding smoothly into place beneath the stone letters
    const barT = Math.max(0, Math.min(1, (focusElapsedSec - 0.30) / 0.60));
    const barEase = 1 - Math.pow(1 - barT, 3);
    lintelGroup.visible = barT > 0.01;
    lintelGroup.scale.set(Math.max(0.01, barEase), 1, 1);
    lintelGroup.position.set(0, -0.22 * (1 - barEase), -0.45 * (1 - barEase));

    // Smoothly bring up the dual grazing stone lights so chiseled facets gleam realistically
    rimLight.intensity = avgProgress * 9.6;
    fillLight.intensity = avgProgress * 3.8;
  };

  return {
    group,
    letterMeshes,
    lintelGroup,
    rimLight,
    updateAnimation,
  };
}
