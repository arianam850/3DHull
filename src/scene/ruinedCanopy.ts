import * as THREE from 'three';
import type { Vec3 } from './optics';

/**
 * Creates a tapered, organically gnarled 3D tree branch geometry along a CatmullRomCurve3.
 */
function createTaperedBranchGeometry(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  tubularSegments = 22,
  radialSegments = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const V = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // Organic tapering + weathered gnarl knots along the bough
    const baseR = radiusStart * (1 - u) + radiusEnd * u;
    const knot = 1 + 0.11 * Math.sin(u * Math.PI * 5.0) + 0.05 * Math.cos(u * Math.PI * 11.0);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      const ridge = 1 + 0.10 * Math.sin(theta * 3.0 + u * 9.0) + 0.05 * Math.cos(theta * 5.0 - u * 5.0);
      const r = baseR * knot * ridge;

      V.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();

      positions.push(P.x + r * V.x, P.y + r * V.y, P.z + r * V.z);
      normals.push(V.x, V.y, V.z);
      uvs.push(v * 2.0, u * 4.5);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

/**
 * Creates a subtly curved, cupped 3D leaf geometry so falling and canopy leaves
 * catch directional skylight and stained-glass reflections naturally from any angle.
 */
export function createCurvedLeafGeometry(width = 0.24, length = 0.34): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, length, 3, 4);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (length * 0.5);
    const archZ = -0.045 * ny * ny + 0.03 * nx * nx + 0.016 * Math.sin(ny * 2.2);
    pos.setZ(i, archZ);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a realistic collapsed abandoned medieval cathedral ceiling:
 * - Two-tiered jagged stepped ashlar stone slab with a natural ruined sky breach
 * - Fractured rectangular masonry teeth & broken corbels physically embedded INTO the stone rim (zero floating rocks!)
 * - Ruined upper parapet courses framing the breach against a moonlit cloud-streaked twilight sky dome
 * - Grounded fallen carved ashlar blocks & stone debris on the dark floor below with soft contact shadows
 */
export function buildRuinedRoofAndMasonry(
  carvedStoneMat: THREE.Material,
  honedObsidianMat: THREE.Material
): {
  group: THREE.Group;
  skylightAnchor: THREE.Vector3;
} {
  const group = new THREE.Group();

  // Outer ceiling rectangle in X (-7.2..+7.2) and Z (-10.3..+10.6)
  const makeSlabWithHole = (holePts: [number, number][], depth: number, yPos: number, mat: THREE.Material) => {
    const shape = new THREE.Shape();
    shape.moveTo(-7.2, -10.3);
    shape.lineTo(7.2, -10.3);
    shape.lineTo(7.2, 10.6);
    shape.lineTo(-7.2, 10.6);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(holePts[0][0], holePts[0][1]);
    for (let i = 1; i < holePts.length; i++) {
      hole.lineTo(holePts[i][0], holePts[i][1]);
    }
    hole.closePath();
    shape.holes.push(hole);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 1,
    });
    // Scale UVs so ashlar masonry maps tile cleanly across the vault ceiling
    const uvAttr = geom.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * 0.22, uvAttr.getY(i) * 0.22);
    }
    geom.rotateX(Math.PI * 0.5);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(0, yPos, 0);
    return mesh;
  };

  // Primary jagged broken roof opening (more organic 14-point fractured stone profile)
  const breachPts: [number, number][] = [
    [-6.5, -8.2],
    [-4.8, -8.6],
    [-2.7, -8.1],
    [-0.5, -7.8],
    [1.3, -7.0],
    [2.4, -5.4],
    [2.1, -3.3],
    [1.1, -1.7],
    [-0.6, -0.6],
    [-2.6, -0.3],
    [-4.5, -0.9],
    [-6.0, -2.2],
    [-6.6, -4.4],
    [-6.7, -6.5],
  ];

  // Slightly wider upper masonry layer creates authentic stepped crumbling stone thickness!
  const upperBreachPts: [number, number][] = breachPts.map(([x, z], idx) => {
    const cx = -2.2;
    const cz = -4.5;
    const expand = idx % 2 === 0 ? 1.07 : 1.03;
    return [cx + (x - cx) * expand, cz + (z - cz) * expand];
  });

  // Lower vault ceiling layer & upper broken parapet layer (seated seamlessly together)
  group.add(makeSlabWithHole(breachPts, 0.36, 10.02, carvedStoneMat));
  group.add(makeSlabWithHole(upperBreachPts, 0.42, 10.44, honedObsidianMat));

  // 2. Grounded Stepped Ashlar Masonry Teeth physically embedded INTO the jagged roof rim (never floating!)
  let seed = 8821;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const breachCx = -2.2;
  const breachCz = -4.5;

  for (let i = 0; i < breachPts.length; i++) {
    const pA = breachPts[i];
    const pB = breachPts[(i + 1) % breachPts.length];
    const dx = pB[0] - pA[0];
    const dz = pB[1] - pA[1];
    const edgeAngle = Math.atan2(dx, dz);

    // Place 2 stepped cut-stone ashlar blocks embedded back INTO the solid roof edge
    for (let k = 0; k < 2; k++) {
      const f = (k + 0.3 + rand() * 0.4) / 2;
      const ex = pA[0] + dx * f;
      const ez = pA[1] + dz * f;

      // Push outward away from hole center so the stone block is firmly anchored inside the solid roof slab!
      const outX = ex - breachCx;
      const outZ = ez - breachCz;
      const outLen = Math.max(0.01, Math.hypot(outX, outZ));
      const anchorX = ex + (outX / outLen) * 0.24;
      const anchorZ = ez + (outZ / outLen) * 0.24;

      const bw = 0.65 + rand() * 0.65;
      const bh = 0.38 + rand() * 0.34;
      const bd = 0.55 + rand() * 0.55;

      const block = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        (i + k) % 3 === 0 ? honedObsidianMat : carvedStoneMat
      );
      // Seated directly along the slab's thickness (y = 9.72..10.18), zero mid-air floating!
      block.position.set(anchorX, 9.88 + (rand() - 0.35) * 0.24, anchorZ);
      block.rotation.set(
        (rand() - 0.5) * 0.16,
        edgeAngle + (rand() - 0.5) * 0.22,
        (rand() - 0.5) * 0.16
      );
      group.add(block);
    }
  }

  // Ruined stepped parapet wall fragments seated firmly atop the solid upper roof edge
  const parapetCourses: Array<[number, number, number, number, number, number, number]> = [
    [-6.55, 10.65, -7.2, 0.95, 1.15, 1.75, 0.04],
    [-6.55, 11.25, -5.6, 0.85, 0.75, 1.35, -0.05],
    [-6.55, 10.60, -3.5, 0.90, 0.95, 1.55, 0.06],
    [-5.15, 10.58, -8.85, 1.75, 1.05, 0.85, -0.03],
    [-3.10, 10.48, -8.65, 1.55, 0.78, 0.82, 0.04],
    [2.65, 10.42, -5.2, 0.95, 0.68, 1.65, -0.06],
    [1.85, 10.38, -2.1, 1.15, 0.55, 1.25, 0.08],
  ];
  for (const [x, y, z, sx, sy, sz, rotY] of parapetCourses) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), carvedStoneMat);
    m.position.set(x, y, z);
    m.rotation.set(0, rotY, (rand() - 0.5) * 0.06);
    group.add(m);
  }

  // 3. Atmospheric Moonlit Twilight Cloud Sky Canopy visible through the ruined breach
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vLocalPos);
        vec2 skyUv = dir.xz / (dir.y + 0.45);
        float moonDist = length(skyUv - vec2(-0.18, -0.10));

        vec3 deepZenith = vec3(0.022, 0.036, 0.075);
        vec3 duskIndigo = vec3(0.075, 0.13, 0.25);
        vec3 moonSilver = vec3(0.36, 0.48, 0.68);
        vec3 moonCore = vec3(0.88, 0.92, 1.0);

        vec3 col = mix(duskIndigo, deepZenith, smoothstep(0.15, 1.15, moonDist));
        col += moonSilver * exp(-moonDist * 2.4) * 0.68;
        col += moonCore * exp(-moonDist * 14.0) * 0.85;

        // Soft layered evening clouds lit by silver-blue moonlight
        float c1 = fbm(skyUv * 2.4 + vec2(1.3, 0.7));
        float c2 = fbm(skyUv * 5.2 - vec2(0.8, 2.1));
        float cloud = smoothstep(0.38, 0.78, c1 * 0.7 + c2 * 0.3);
        vec3 cloudLit = mix(vec3(0.05, 0.08, 0.15), vec3(0.28, 0.37, 0.54), exp(-moonDist * 1.9));
        col = mix(col, cloudLit, cloud * 0.52);

        // Delicate circular pinprick twilight stars in clear sky patches (never blocky grid cells!)
        vec2 starGrid = skyUv * 48.0;
        vec2 cellId = floor(starGrid);
        vec2 cellUv = fract(starGrid) - 0.5;
        float rnd = hash21(cellId);
        vec2 starOffset = (vec2(hash21(cellId + 7.1), hash21(cellId + 19.3)) - 0.5) * 0.55;
        float starDist = length(cellUv - starOffset);
        float starPinpoint = smoothstep(0.08, 0.012, starDist) * step(0.965, rnd);
        col += vec3(0.78, 0.86, 1.0) * starPinpoint * (1.0 - cloud * 0.88) * 0.72;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(18, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    skyMat
  );
  skyDome.position.set(-2.2, 9.7, -4.5);
  group.add(skyDome);

  // 4. Grounded Fallen Cut-Stone Ashlar Blocks & Stone Rubble on the Floor Below the Collapse
  // Each block rests flush on y = 0 with a soft radial contact shadow disc (y = 0.014)
  const contactShadowMat = new THREE.MeshBasicMaterial({
    color: 0x010103,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const fallenAshlars: Array<[number, number, number, number, number, number]> = [
    [-5.35, -7.85, 0.78, 0.38, 0.52, 0.42],
    [-4.45, -8.35, 0.62, 0.28, 0.48, -0.35],
    [-5.75, -6.75, 0.54, 0.26, 0.44, 0.95],
    [-4.15, -7.45, 0.42, 0.20, 0.38, 0.18],
    [-5.05, -6.30, 0.36, 0.18, 0.30, -0.82],
    [-3.65, -8.55, 0.48, 0.24, 0.40, 0.64],
  ];
  for (const [rx, rz, sx, sy, sz, rotY] of fallenAshlars) {
    const stone = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      rand() > 0.42 ? carvedStoneMat : honedObsidianMat
    );
    stone.position.set(rx, sy * 0.5, rz);
    stone.rotation.set(0, rotY, 0);
    group.add(stone);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(Math.max(sx, sz) * 0.78, 12), contactShadowMat);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.set(rx, 0.014, rz);
    group.add(shadow);
  }

  return {
    group,
    skylightAnchor: new THREE.Vector3(-2.35, 10.15, -4.55),
  };
}

export interface CanopyLeafAnchor {
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  scale: number;
  phase: number;
  swayAmp: number;
}

export interface HangingVineRig {
  pivot: THREE.Group;
  anchorPos: THREE.Vector3;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  length: number;
  curRotX: number;
  curRotZ: number;
  velRotX: number;
  velRotZ: number;
}

export interface AncientTreeBuild {
  treeGroup: THREE.Group;
  canopyMesh: THREE.InstancedMesh;
  canopyAnchors: CanopyLeafAnchor[];
  hangingVines: HangingVineRig[];
  leafSpawnAnchors: Vec3[];
}

/**
 * Builds a massive ancient gnarled tree gripping the broken upper-left masonry wall
 * with clutching roots, twisted reaching boughs, layered fine twigs, lush autumn/moss
 * canopy foliage, and 12 hanging ivy/moss vines that sway in the breeze and bend
 * dynamically away from the mouse wind force-field.
 */
export function buildAncientTreeRig(
  barkAlbedo: THREE.Texture,
  barkBump: THREE.Texture,
  leafTexture: THREE.Texture
): AncientTreeBuild {
  const treeGroup = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkAlbedo,
    bumpMap: barkBump,
    bumpScale: 0.145,
    color: 0xe6ddd2,
    roughness: 0.88,
    metalness: 0.05,
  });

  // Damp cathedral moss-draped bark accent for burls, upper boughs & clutching roots
  const mossyBarkMat = new THREE.MeshStandardMaterial({
    map: barkAlbedo,
    bumpMap: barkBump,
    bumpScale: 0.12,
    color: 0x6f7f5c,
    roughness: 0.92,
    metalness: 0.03,
  });

  // 1. Massive primary gnarled ancient trunk emerging over the shattered upper-left parapet
  const trunkPts = [
    new THREE.Vector3(-7.6, 13.3, -7.4),
    new THREE.Vector3(-6.3, 11.0, -6.1),
    new THREE.Vector3(-4.9, 9.55, -5.25),
    new THREE.Vector3(-3.3, 8.75, -4.5),
  ];
  treeGroup.add(new THREE.Mesh(createTaperedBranchGeometry(trunkPts, 0.96, 0.42, 28, 12), barkMat));

  // Secondary intertwined gnarled trunk bough cascading from left-mid parapet
  const limbB = [
    new THREE.Vector3(-7.2, 12.1, -3.3),
    new THREE.Vector3(-5.7, 10.1, -3.05),
    new THREE.Vector3(-3.9, 8.85, -2.85),
    new THREE.Vector3(-2.0, 7.9, -2.35),
  ];
  treeGroup.add(new THREE.Mesh(createTaperedBranchGeometry(limbB, 0.64, 0.25, 24, 10), barkMat));

  // Twisted woody vine-collar coiling tightly around the primary trunk for extra sculptural relief
  const coilPts: THREE.Vector3[] = [];
  const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
  for (let i = 0; i <= 18; i++) {
    const t = 0.12 + (i / 18) * 0.78;
    const base = trunkCurve.getPointAt(t);
    const angle = t * Math.PI * 4.5;
    const r = (0.76 * (1 - t) + 0.36 * t);
    coilPts.push(
      new THREE.Vector3(
        base.x + Math.cos(angle) * r,
        base.y + Math.sin(angle) * r * 0.7,
        base.z + Math.sin(angle) * r
      )
    );
  }
  treeGroup.add(new THREE.Mesh(createTaperedBranchGeometry(coilPts, 0.13, 0.045, 24, 7), mossyBarkMat));

  // Sculpted organic gnarled burl knots & mossy patches along trunk junctions
  const burlPositions: Array<[number, number, number, number, number, number]> = [
    [-5.3, 9.9, -5.5, 0.42, 0.34, 0.38],
    [-4.3, 9.2, -4.9, 0.34, 0.28, 0.32],
    [-4.7, 9.3, -3.0, 0.32, 0.26, 0.30],
    [-3.1, 8.6, -4.3, 0.26, 0.22, 0.25],
    [-2.4, 8.1, -2.5, 0.24, 0.18, 0.22],
  ];
  const burlGeom = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < burlPositions.length; i++) {
    const [bx, by, bz, sx, sy, sz] = burlPositions[i];
    const burl = new THREE.Mesh(burlGeom, i % 2 === 0 ? mossyBarkMat : barkMat);
    burl.position.set(bx, by, bz);
    burl.scale.set(sx, sy, sz);
    burl.rotation.set(i * 0.7, i * 1.1, i * 0.5);
    treeGroup.add(burl);
  }

  // 2. Five Grasping Ancient Tree Roots wrapping over the broken stone rim & clawing down the dark walls
  const rootCurves: Array<{ pts: THREE.Vector3[]; r0: number; r1: number; mossy?: boolean }> = [
    {
      pts: [
        new THREE.Vector3(-6.1, 10.6, -5.9),
        new THREE.Vector3(-6.35, 9.4, -6.6),
        new THREE.Vector3(-6.45, 7.8, -7.15),
        new THREE.Vector3(-6.54, 5.7, -7.55),
      ],
      r0: 0.29,
      r1: 0.04,
    },
    {
      pts: [
        new THREE.Vector3(-5.7, 10.1, -3.3),
        new THREE.Vector3(-6.32, 9.2, -2.55),
        new THREE.Vector3(-6.50, 7.7, -2.15),
        new THREE.Vector3(-6.56, 5.8, -1.8),
      ],
      r0: 0.24,
      r1: 0.038,
      mossy: true,
    },
    {
      pts: [
        new THREE.Vector3(-5.2, 9.9, -6.4),
        new THREE.Vector3(-4.6, 9.85, -7.9),
        new THREE.Vector3(-3.7, 9.5, -9.1),
        new THREE.Vector3(-3.0, 8.2, -9.55),
      ],
      r0: 0.24,
      r1: 0.04,
    },
    {
      pts: [
        new THREE.Vector3(-6.0, 10.3, -4.7),
        new THREE.Vector3(-6.42, 9.1, -4.85),
        new THREE.Vector3(-6.52, 7.4, -4.55),
        new THREE.Vector3(-6.55, 5.9, -4.2),
      ],
      r0: 0.20,
      r1: 0.032,
      mossy: true,
    },
    {
      pts: [
        new THREE.Vector3(-5.5, 9.95, -2.4),
        new THREE.Vector3(-5.9, 9.45, -1.1),
        new THREE.Vector3(-6.35, 8.5, -0.35),
        new THREE.Vector3(-6.52, 7.2, 0.25),
      ],
      r0: 0.18,
      r1: 0.03,
    },
  ];
  for (const rc of rootCurves) {
    treeGroup.add(
      new THREE.Mesh(
        createTaperedBranchGeometry(rc.pts, rc.r0, rc.r1, 18, 8),
        rc.mossy ? mossyBarkMat : barkMat
      )
    );
  }

  // 3. Seven Dramatic Gnarled Boughs curving down at varied heights into the cathedral twilight
  const majorBranches: Array<{ pts: THREE.Vector3[]; r0: number; r1: number }> = [
    // Bough 1: High sweeping arch curving right across the sky breach
    {
      pts: [
        new THREE.Vector3(-3.5, 8.8, -4.6),
        new THREE.Vector3(-1.7, 8.45, -4.8),
        new THREE.Vector3(0.35, 8.05, -4.4),
        new THREE.Vector3(2.2, 7.35, -3.75),
      ],
      r0: 0.37,
      r1: 0.065,
    },
    // Bough 2: Steep reaching limb descending down-left into the skylight shaft
    {
      pts: [
        new THREE.Vector3(-4.6, 9.3, -5.0),
        new THREE.Vector3(-4.4, 8.0, -4.2),
        new THREE.Vector3(-3.7, 6.8, -3.5),
        new THREE.Vector3(-2.85, 5.75, -2.85),
      ],
      r0: 0.30,
      r1: 0.05,
    },
    // Bough 3: Forward-reaching canopy bough hovering above center nave so leaves fall through the heart of the rays
    {
      pts: [
        new THREE.Vector3(-2.3, 8.0, -2.5),
        new THREE.Vector3(-0.7, 7.55, -2.0),
        new THREE.Vector3(0.85, 7.05, -1.55),
        new THREE.Vector3(2.05, 6.45, -1.2),
      ],
      r0: 0.25,
      r1: 0.045,
    },
    // Bough 4: Deep rear bough framing the upper-left corner of the Gothic Rose arch
    {
      pts: [
        new THREE.Vector3(-4.9, 9.6, -5.5),
        new THREE.Vector3(-3.5, 8.6, -6.4),
        new THREE.Vector3(-1.9, 8.0, -6.8),
        new THREE.Vector3(-0.4, 7.65, -6.45),
      ],
      r0: 0.26,
      r1: 0.05,
    },
    // Bough 5: Foreground upper-left framing limb
    {
      pts: [
        new THREE.Vector3(-4.7, 9.2, -3.0),
        new THREE.Vector3(-4.2, 7.7, -1.8),
        new THREE.Vector3(-3.2, 6.65, -0.8),
        new THREE.Vector3(-1.95, 6.1, -0.15),
      ],
      r0: 0.22,
      r1: 0.042,
    },
    // Bough 6: Upward-reaching silhouette crown branch visible against the moonlit clouds when looking up
    {
      pts: [
        new THREE.Vector3(-4.2, 9.4, -4.9),
        new THREE.Vector3(-2.8, 10.25, -5.4),
        new THREE.Vector3(-1.15, 10.65, -5.1),
        new THREE.Vector3(0.55, 10.4, -4.55),
      ],
      r0: 0.25,
      r1: 0.055,
    },
    // Bough 7: Graceful arching low-canopy limb framing the upper-mid left cloister
    {
      pts: [
        new THREE.Vector3(-3.9, 8.9, -3.8),
        new THREE.Vector3(-2.6, 8.1, -3.3),
        new THREE.Vector3(-1.3, 7.4, -3.1),
        new THREE.Vector3(-0.2, 6.85, -2.75),
      ],
      r0: 0.20,
      r1: 0.036,
    },
  ];

  const leafSpawnAnchors: Vec3[] = [];
  const twigTipPoints: THREE.Vector3[] = [];
  const vineAttachPoints: THREE.Vector3[] = [];

  let seed = 3319;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let bIdx = 0; bIdx < majorBranches.length; bIdx++) {
    const b = majorBranches[bIdx];
    const geom = createTaperedBranchGeometry(b.pts, b.r0, b.r1, 20, 8);
    treeGroup.add(new THREE.Mesh(geom, barkMat));

    const curve = new THREE.CatmullRomCurve3(b.pts);

    // Collect 2 natural vine attachment points per main bough
    if (bIdx < 5) {
      vineAttachPoints.push(curve.getPointAt(0.42));
      vineAttachPoints.push(curve.getPointAt(0.76));
    }

    // Spawn 5 organic forked secondary limbs + delicate tertiary fine twigs off each major bough
    for (let s = 0; s < 5; s++) {
      const t = 0.20 + s * 0.18;
      const origin = curve.getPointAt(t);
      const sideX = (rand() - 0.38) * 1.65;
      const dropY = -0.22 - rand() * 0.92;
      const sideZ = (rand() - 0.5) * 1.5;

      const mid = new THREE.Vector3(
        origin.x + sideX * 0.52,
        origin.y + dropY * 0.38 + 0.22,
        origin.z + sideZ * 0.52
      );
      const tip = new THREE.Vector3(
        origin.x + sideX,
        origin.y + dropY,
        origin.z + sideZ
      );

      const twigGeom = createTaperedBranchGeometry([origin, mid, tip], b.r0 * 0.36, 0.018, 10, 6);
      treeGroup.add(new THREE.Mesh(twigGeom, barkMat));

      // Delicate tertiary forked fine shoot branching from mid-limb for authentic botanical crown silhouette
      const forkDirX = sideX * 0.45 + (rand() - 0.5) * 0.85;
      const forkDirY = 0.12 + (rand() - 0.6) * 0.55;
      const forkDirZ = sideZ * 0.45 + (rand() - 0.5) * 0.85;
      const forkTip = new THREE.Vector3(
        mid.x + forkDirX,
        mid.y + forkDirY,
        mid.z + forkDirZ
      );
      const fineGeom = createTaperedBranchGeometry(
        [
          mid,
          new THREE.Vector3(
            mid.x + forkDirX * 0.5,
            mid.y + forkDirY * 0.55 + 0.1,
            mid.z + forkDirZ * 0.5
          ),
          forkTip,
        ],
        b.r0 * 0.16,
        0.009,
        7,
        5
      );
      treeGroup.add(new THREE.Mesh(fineGeom, barkMat));

      twigTipPoints.push(mid, tip, forkTip);
      leafSpawnAnchors.push({ x: tip.x, y: tip.y, z: tip.z });
      if (s % 2 === 0) {
        leafSpawnAnchors.push({ x: forkTip.x, y: forkTip.y, z: forkTip.z });
      }
    }

    const endPt = b.pts[b.pts.length - 1];
    twigTipPoints.push(endPt);
    leafSpawnAnchors.push({ x: endPt.x, y: endPt.y, z: endPt.z });
  }

  // Add 2 extra stone-rim vine attachment points along the broken breach
  vineAttachPoints.push(new THREE.Vector3(1.5, 9.7, -5.2));
  vineAttachPoints.push(new THREE.Vector3(-4.4, 9.7, -7.8));

  // 4. Lush Layered Botanical Canopy Foliage Clusters (InstancedMesh)
  const leavesPerTip = 7;
  const canopyCount = twigTipPoints.length * leavesPerTip;
  const leafGeom = createCurvedLeafGeometry(0.28, 0.40);
  const canopyMat = new THREE.MeshStandardMaterial({
    map: leafTexture,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.50,
    metalness: 0.05,
    color: 0xffffff,
    emissive: new THREE.Color(0x181c11),
    emissiveIntensity: 0.40,
  });

  const canopyMesh = new THREE.InstancedMesh(leafGeom, canopyMat, canopyCount);
  canopyMesh.frustumCulled = false;

  const foliagePalette = [
    new THREE.Color(0x3a5430), // deep cathedral moss green
    new THREE.Color(0x556e38), // sunlit sage olive
    new THREE.Color(0xc4772c), // warm autumn amber
    new THREE.Color(0x943c2c), // rich russet crimson
    new THREE.Color(0xd69d3c), // luminous golden ochre
    new THREE.Color(0x6d5830), // antique bronze leaf
  ];

  const canopyAnchors: CanopyLeafAnchor[] = [];
  const dummy = new THREE.Object3D();

  let idx = 0;
  for (const tip of twigTipPoints) {
    for (let k = 0; k < leavesPerTip; k++) {
      const ox = (rand() - 0.5) * 0.78;
      const oy = (rand() - 0.48) * 0.48;
      const oz = (rand() - 0.5) * 0.78;
      const basePos = new THREE.Vector3(tip.x + ox, tip.y + oy, tip.z + oz);
      const baseRot = new THREE.Euler(
        (rand() - 0.5) * 1.45,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 1.25
      );
      const scale = 0.62 + rand() * 0.72;

      dummy.position.copy(basePos);
      dummy.rotation.copy(baseRot);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      canopyMesh.setMatrixAt(idx, dummy.matrix);

      const tint = foliagePalette[Math.floor(rand() * foliagePalette.length)].clone();
      tint.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
      canopyMesh.setColorAt(idx, tint);

      canopyAnchors.push({
        basePos,
        baseRot,
        scale,
        phase: rand() * Math.PI * 2,
        swayAmp: 0.14 + rand() * 0.22,
      });
      idx++;
    }
  }
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;

  // 5. Wind-Reactive Hanging Ivy / Moss Vine Strands draping from boughs & ruined ceiling
  const vineStemMat = new THREE.MeshStandardMaterial({
    color: 0x2a3622,
    roughness: 0.85,
    metalness: 0.02,
  });
  const vineLeafGeom = createCurvedLeafGeometry(0.18, 0.26);
  const vineLeafMat = new THREE.MeshStandardMaterial({
    map: leafTexture,
    alphaTest: 0.30,
    side: THREE.DoubleSide,
    roughness: 0.56,
    metalness: 0.04,
    color: 0x587242,
    emissive: new THREE.Color(0x121d0e),
    emissiveIntensity: 0.32,
  });

  const hangingVines: HangingVineRig[] = [];

  for (let v = 0; v < vineAttachPoints.length; v++) {
    const anchor = vineAttachPoints[v];
    const length = 1.35 + rand() * 1.45;
    const pivot = new THREE.Group();
    pivot.position.copy(anchor);

    // Organic slightly undulating drooping vine stem
    const stemPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((rand() - 0.5) * 0.14, -length * 0.35, (rand() - 0.5) * 0.14),
      new THREE.Vector3((rand() - 0.5) * 0.18, -length * 0.72, (rand() - 0.5) * 0.18),
      new THREE.Vector3((rand() - 0.5) * 0.12, -length, (rand() - 0.5) * 0.12),
    ];
    const stemGeom = createTaperedBranchGeometry(stemPts, 0.022, 0.007, 10, 5);
    pivot.add(new THREE.Mesh(stemGeom, vineStemMat));

    // Attach 5-7 staggered ivy leaves along the drooping vine
    const stemCurve = new THREE.CatmullRomCurve3(stemPts);
    const leafNum = 5 + Math.floor(rand() * 3);
    for (let k = 0; k < leafNum; k++) {
      const f = (k + 0.6) / (leafNum + 0.4);
      const pt = stemCurve.getPointAt(f);
      const leafMesh = new THREE.Mesh(vineLeafGeom, vineLeafMat);
      leafMesh.position.copy(pt);
      leafMesh.rotation.set(
        0.3 + (rand() - 0.5) * 0.7,
        (k * 2.1 + v) % (Math.PI * 2),
        (rand() - 0.5) * 0.8
      );
      leafMesh.scale.setScalar(0.65 + (1 - f * 0.4) * 0.45);
      pivot.add(leafMesh);
    }

    const baseRotX = (rand() - 0.5) * 0.08;
    const baseRotZ = (rand() - 0.5) * 0.08;
    pivot.rotation.set(baseRotX, 0, baseRotZ);

    hangingVines.push({
      pivot,
      anchorPos: anchor.clone(),
      baseRotX,
      baseRotZ,
      phase: rand() * Math.PI * 2,
      length,
      curRotX: baseRotX,
      curRotZ: baseRotZ,
      velRotX: 0,
      velRotZ: 0,
    });
  }

  return {
    treeGroup,
    canopyMesh,
    canopyAnchors,
    hangingVines,
    leafSpawnAnchors,
  };
}
