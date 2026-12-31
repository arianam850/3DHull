import * as THREE from 'three';
import type { UndergroundSurfaceTexturePack } from './chamberTextures';
import {
  evaluateMusicNotePose,
  stepMusicNotePool,
  type MusicNoteParticle,
} from './gramophonePhysics';

export interface GramophoneRig {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  worldCenter: THREE.Vector3;
  setPlaying: (playing: boolean) => void;
  setHovered: (hovered: boolean) => void;
  update: (dt: number, elapsedSec: number, camera: THREE.Camera) => void;
  dispose: () => void;
}

/**
 * Generates crisp transparent musical note canvas textures (eighth note, beamed notes, treble clef)
 * with luminous jewel-toned glow so notes drifting out of the antique brass horn look magical.
 */
function createMusicNoteTexture(glyph: 'single' | 'beamed' | 'clef'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.92)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (glyph === 'single') {
    // Classic eighth note (♪) drawn crisply with vector paths (zero system font fallback issues)
    ctx.beginPath();
    ctx.ellipse(46, 92, 16, 12, -0.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(59, 88);
    ctx.lineTo(59, 26);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(59, 26);
    ctx.bezierCurveTo(88, 30, 96, 54, 80, 70);
    ctx.stroke();
  } else if (glyph === 'beamed') {
    // Beamed pair of eighth notes (♫)
    ctx.beginPath();
    ctx.ellipse(34, 94, 14, 10, -0.35, 0, Math.PI * 2);
    ctx.ellipse(84, 86, 14, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(45, 90);
    ctx.lineTo(45, 32);
    ctx.moveTo(95, 82);
    ctx.lineTo(95, 24);
    ctx.stroke();

    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(44, 34);
    ctx.lineTo(96, 25);
    ctx.stroke();
  } else {
    // Stylized calligraphic treble spiral motif
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(64, 108);
    ctx.lineTo(64, 24);
    ctx.bezierCurveTo(84, 22, 86, 48, 64, 58);
    ctx.bezierCurveTo(40, 68, 42, 96, 68, 94);
    ctx.bezierCurveTo(86, 92, 86, 70, 68, 68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(56, 106, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic grooved shellac 78rpm vinyl record texture with crimson/gold vintage label.
 */
function createVinylRecordTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#0c0c10';
  ctx.fillRect(0, 0, size, size);

  // Concentric micro-grooves catching subtle satin sheen
  for (let r = 46; r < 124; r += 3) {
    ctx.strokeStyle = r % 9 === 0 ? 'rgba(210, 210, 230, 0.14)' : 'rgba(120, 120, 140, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Vintage crimson & gold center record label
  ctx.fillStyle = '#7c1824';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#e6b85c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 224, 170, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.stroke();

  // Center spindle hole
  ctx.fillStyle = '#141215';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a high-craft composite 3D Vintage Antique Gramophone seated on a carved medieval oak pedestal
 * inside the cathedral sanctuary, complete with spinning 78rpm vinyl record, flared morning-glory brass horn,
 * curved gooseneck elbow, side winding crank, and rising/fading colorful 3D musical notes.
 */
export function buildAntiqueGramophoneRig(
  surfaceTextures: UndergroundSurfaceTexturePack,
  position: THREE.Vector3,
  rotationY: number
): GramophoneRig {
  const group = new THREE.Group();
  group.position.copy(position);
  group.rotation.y = rotationY;

  const ownedGeoms: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeoms.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  // Materials (rich mahogany, hammered antique brass, dark iron, grooved vinyl)
  const mahoganyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b3a24,
      map: surfaceTextures.agedOakAlbedo,
      bumpMap: surfaceTextures.agedOakBump,
      bumpScale: 0.032,
      roughnessMap: surfaceTextures.agedOakRoughness,
      roughness: 0.42,
      metalness: 0.08,
    })
  );

  const darkOakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x452b1b,
      map: surfaceTextures.agedOakAlbedo,
      bumpMap: surfaceTextures.agedOakBump,
      bumpScale: 0.04,
      roughness: 0.68,
      metalness: 0.06,
    })
  );

  const antiqueBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3b85d,
      bumpMap: surfaceTextures.hammeredGoldBump,
      bumpScale: 0.018,
      roughness: 0.24,
      metalness: 0.88,
      emissive: new THREE.Color(0x52370c),
      emissiveIntensity: 0.24,
      side: THREE.DoubleSide,
    })
  );

  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x24262e,
      roughness: 0.46,
      metalness: 0.82,
    })
  );

  const vinylTex = createVinylRecordTexture();
  ownedTexs.push(vinylTex);
  const vinylMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: vinylTex,
      roughness: 0.26,
      metalness: 0.18,
    })
  );

  // Soft floor contact shadow disc (+0.015 Y offset to prevent Z-fighting)
  const contactShadow = new THREE.Mesh(
    trackGeom(new THREE.CircleGeometry(0.86, 20)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x010103,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.016;
  group.add(contactShadow);

  // =========================================================================
  // 1. CARVED MEDIEVAL PEDESTAL TABLE (LatheGeometry baluster + molded top/base)
  // =========================================================================
  const pedProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.14, 0.34),
    new THREE.Vector2(0.19, 0.52),
    new THREE.Vector2(0.12, 0.72),
    new THREE.Vector2(0.16, 0.88),
    new THREE.Vector2(0.26, 0.96),
    new THREE.Vector2(0.48, 1.02),
    new THREE.Vector2(0.48, 1.10),
    new THREE.Vector2(0.0, 1.10),
  ];
  const pedestal = new THREE.Mesh(trackGeom(new THREE.LatheGeometry(pedProfile, 18)), darkOakMat);
  group.add(pedestal);

  // Brass decorative ring inlaid on pedestal waist
  const waistRing = new THREE.Mesh(
    trackGeom(new THREE.TorusGeometry(0.195, 0.018, 8, 20)),
    antiqueBrassMat
  );
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = 0.52;
  group.add(waistRing);

  // =========================================================================
  // 2. ANTIQUE MAHOGANY GRAMOPHONE CABINET (Seated flush at y = 1.10)
  // =========================================================================
  const cabY = 1.10;
  const basePlinth = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.76, 0.07, 0.76)), mahoganyMat);
  basePlinth.position.set(0, cabY + 0.035, 0);
  group.add(basePlinth);

  const cabBody = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.66, 0.32, 0.66)), mahoganyMat);
  cabBody.position.set(0, cabY + 0.23, 0);
  group.add(cabBody);

  const cabTopRim = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.72, 0.055, 0.72)), mahoganyMat);
  cabTopRim.position.set(0, cabY + 0.415, 0);
  group.add(cabTopRim);

  // Four ornate brass corner filigree pillars on cabinet
  const cornerGeom = trackGeom(new THREE.CylinderGeometry(0.024, 0.028, 0.34, 8));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const col = new THREE.Mesh(cornerGeom, antiqueBrassMat);
      col.position.set(sx * 0.33, cabY + 0.23, sz * 0.33);
      group.add(col);
    }
  }

  // Front decorative brass medallion crest on cabinet
  const frontCrest = new THREE.Mesh(
    trackGeom(new THREE.TorusGeometry(0.09, 0.014, 8, 18)),
    antiqueBrassMat
  );
  frontCrest.position.set(0, cabY + 0.23, 0.338);
  group.add(frontCrest);

  // Side winding crank handle (right face of cabinet)
  const crankCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.33, cabY + 0.22, 0.05),
    new THREE.Vector3(0.45, cabY + 0.22, 0.05),
    new THREE.Vector3(0.47, cabY + 0.14, 0.14),
    new THREE.Vector3(0.55, cabY + 0.14, 0.14),
  ]);
  const crankMesh = new THREE.Mesh(
    trackGeom(new THREE.TubeGeometry(crankCurve, 14, 0.014, 8, false)),
    antiqueBrassMat
  );
  group.add(crankMesh);
  const crankGrip = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.024, 0.022, 0.09, 10)),
    mahoganyMat
  );
  crankGrip.rotation.z = Math.PI * 0.5;
  crankGrip.position.set(0.58, cabY + 0.14, 0.14);
  group.add(crankGrip);

  // =========================================================================
  // 3. SPINNING TURNTABLE PLATTER, VINYL RECORD & TONEARM REPRODUCER
  // =========================================================================
  const platterY = cabY + 0.455;
  const platterRim = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.295, 0.305, 0.032, 26)),
    antiqueBrassMat
  );
  platterRim.position.set(0, platterY, 0.02);
  group.add(platterRim);

  const recordGroup = new THREE.Group();
  recordGroup.position.set(0, platterY + 0.02, 0.02);
  const vinylDisc = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.278, 0.278, 0.012, 28)),
    vinylMat
  );
  recordGroup.add(vinylDisc);
  const spindle = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.012, 0.014, 0.055, 10)),
    antiqueBrassMat
  );
  spindle.position.y = 0.025;
  recordGroup.add(spindle);
  group.add(recordGroup);

  // Tonearm pivot + reproducer riding record grooves
  const armBase = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.045, 0.058, 0.18, 12)),
    darkIronMat
  );
  armBase.position.set(-0.24, platterY + 0.07, -0.22);
  group.add(armBase);

  const tonearmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, platterY + 0.15, -0.22),
    new THREE.Vector3(-0.20, platterY + 0.14, -0.02),
    new THREE.Vector3(-0.12, platterY + 0.09, 0.11),
  ]);
  const tonearm = new THREE.Mesh(
    trackGeom(new THREE.TubeGeometry(tonearmCurve, 14, 0.014, 8, false)),
    antiqueBrassMat
  );
  group.add(tonearm);

  const soundbox = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 14)),
    antiqueBrassMat
  );
  soundbox.rotation.x = Math.PI * 0.42;
  soundbox.rotation.z = -0.35;
  soundbox.position.set(-0.11, platterY + 0.068, 0.12);
  group.add(soundbox);

  // =========================================================================
  // 4. ICONIC FLARED MORNING-GLORY ANTIQUE BRASS HORN (LatheGeometry + Elbow)
  // =========================================================================
  // Curved gooseneck elbow rising from rear bracket up to horn throat
  const elbowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, platterY + 0.14, -0.24),
    new THREE.Vector3(-0.26, platterY + 0.44, -0.32),
    new THREE.Vector3(-0.12, platterY + 0.62, -0.20),
    new THREE.Vector3(0.02, platterY + 0.72, -0.04),
  ]);
  const elbowMesh = new THREE.Mesh(
    trackGeom(new THREE.TubeGeometry(elbowCurve, 20, 0.042, 12, false)),
    antiqueBrassMat
  );
  group.add(elbowMesh);

  // Ornate wrought-iron support strut holding horn neck cleanly
  const strutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, platterY + 0.02, -0.26),
    new THREE.Vector3(-0.12, platterY + 0.34, -0.22),
    new THREE.Vector3(-0.02, platterY + 0.64, -0.08),
  ]);
  const strutMesh = new THREE.Mesh(
    trackGeom(new THREE.TubeGeometry(strutCurve, 12, 0.018, 8, false)),
    darkIronMat
  );
  group.add(strutMesh);

  // Morning-glory trumpet horn bell via LatheGeometry (gracefully exponential flare!)
  const hornProfile: THREE.Vector2[] = [];
  const hornSteps = 18;
  for (let i = 0; i <= hornSteps; i++) {
    const t = i / hornSteps;
    const radius = 0.044 + Math.pow(t, 2.35) * 0.44;
    const y = t * 0.78;
    hornProfile.push(new THREE.Vector2(radius, y));
  }
  // Rolled antique brass rim lip
  hornProfile.push(new THREE.Vector2(0.505, 0.79));
  hornProfile.push(new THREE.Vector2(0.495, 0.815));
  hornProfile.push(new THREE.Vector2(0.465, 0.80));

  const hornGeom = trackGeom(new THREE.LatheGeometry(hornProfile, 24));
  // Subtle scalloped morning-glory petal ribs along outer rim
  const hPos = hornGeom.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    const r = Math.hypot(x, z);
    if (y > 0.25 && r > 0.06) {
      const theta = Math.atan2(z, x);
      const flute = 1 + Math.sin(theta * 10) * 0.038 * ((y - 0.25) / 0.56);
      hPos.setX(i, x * flute);
      hPos.setZ(i, z * flute);
    }
  }
  hornGeom.computeVertexNormals();

  const hornMesh = new THREE.Mesh(hornGeom, antiqueBrassMat);
  hornMesh.position.set(0.02, platterY + 0.70, -0.04);
  // Tilt forward & slightly upward toward the sanctuary visitor
  hornMesh.rotation.set(0.92, 0.14, -0.16);
  group.add(hornMesh);

  // Warm intimate spotlight accent on the antique brass horn so it gleams richly in the dark nave
  const gramLight = new THREE.PointLight(0xffcf7a, 2.6, 5.8, 1.5);
  gramLight.position.set(0.45, platterY + 1.05, 0.85);
  group.add(gramLight);

  // =========================================================================
  // 5. RISING & FADING COLORFUL 3D MUSICAL NOTES EMERGING FROM HORN MOUTH
  // =========================================================================
  const noteOrigin = new THREE.Vector3(0.18, platterY + 1.18, 0.46);
  const noteTextures = [
    createMusicNoteTexture('single'),
    createMusicNoteTexture('beamed'),
    createMusicNoteTexture('clef'),
  ];
  ownedTexs.push(...noteTextures);

  // Luminous stained-glass jewel note palette (gold, sky cyan, ruby rose, emerald, amethyst, warm amber)
  const notePalette = [
    new THREE.Color(0xffdc6b),
    new THREE.Color(0x5ae2ff),
    new THREE.Color(0xff6da8),
    new THREE.Color(0x54f5b8),
    new THREE.Color(0xc98bff),
    new THREE.Color(0xff9f45),
  ];

  const noteCount = 20;
  const noteGeom = trackGeom(new THREE.PlaneGeometry(0.56, 0.56));
  const notesGroup = new THREE.Group();
  notesGroup.position.copy(noteOrigin);
  group.add(notesGroup);

  const noteParticles: MusicNoteParticle[] = [];
  const noteMeshes: THREE.Mesh[] = [];
  const noteMaterials: THREE.MeshBasicMaterial[] = [];

  let nSeed = 6173;
  const nRand = () => {
    nSeed = (nSeed * 1664525 + 1013904223) >>> 0;
    return nSeed / 4294967296;
  };

  for (let i = 0; i < noteCount; i++) {
    const glyphIndex = i % 3;
    const colorIndex = i % notePalette.length;
    const lifetime = 3.6 + nRand() * 2.0;
    const particle: MusicNoteParticle = {
      age: (i / noteCount) * lifetime,
      lifetime,
      phase: nRand() * Math.PI * 2,
      swayRadius: 0.2 + nRand() * 0.26,
      riseSpeed: 0.52 + nRand() * 0.3,
      driftX: (nRand() - 0.52) * 0.65,
      driftZ: 0.14 + (nRand() - 0.35) * 0.45,
      glyphIndex,
      colorIndex,
      active: true,
    };
    noteParticles.push(particle);

    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: noteTextures[glyphIndex],
        color: notePalette[colorIndex],
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      })
    );
    noteMaterials.push(mat);

    const mesh = new THREE.Mesh(noteGeom, mat);
    mesh.renderOrder = 6;
    notesGroup.add(mesh);
    noteMeshes.push(mesh);
  }

  // Generous invisible raycast hitbox covering pedestal + mahogany box + flared brass horn
  const hitMesh = new THREE.Mesh(
    trackGeom(new THREE.BoxGeometry(1.38, 2.65, 1.38)),
    trackMat(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    )
  );
  hitMesh.position.set(0.05, 1.35, 0.08);
  hitMesh.name = 'antique-gramophone-hit';
  group.add(hitMesh);

  let isPlaying = false;
  let isHovered = false;
  let hoverGlow = 0;
  let visualPlayFade = 1.0;
  let initializedPlay = false;
  const _invParentQuat = new THREE.Quaternion();

  // World-space focal point for tooltip projection
  const worldCenter = new THREE.Vector3(position.x, position.y + 1.85, position.z);

  const setPlaying = (playing: boolean) => {
    isPlaying = playing;
    if (!initializedPlay) {
      initializedPlay = true;
      visualPlayFade = playing ? 1.0 : 0.0;
    }
    if (playing) {
      // Stagger any inactive notes cleanly so music notes bloom right away on unmute
      for (let i = 0; i < noteParticles.length; i++) {
        if (!noteParticles[i].active) {
          noteParticles[i].active = true;
          noteParticles[i].age = (i / noteParticles.length) * noteParticles[i].lifetime * 0.45;
        }
      }
    }
  };

  const setHovered = (hovered: boolean) => {
    isHovered = hovered;
  };

  const update = (dt: number, elapsedSec: number, camera: THREE.Camera) => {
    const hoverTarget = isHovered ? 1 : 0;
    hoverGlow += (hoverTarget - hoverGlow) * Math.min(1, dt * 8.0);
    antiqueBrassMat.emissiveIntensity = 0.24 + hoverGlow * 0.26 + (isPlaying ? 0.12 : 0);
    gramLight.intensity = 2.4 + hoverGlow * 1.1 + (isPlaying ? Math.sin(elapsedSec * 3.1) * 0.32 + 0.4 : 0);

    // Smoothly spin 78rpm shellac vinyl record while playing
    if (isPlaying) {
      recordGroup.rotation.y -= dt * 2.4;
      // Subtle acoustic breath on brass horn when music plays
      const pulse = 1 + Math.sin(elapsedSec * 4.5) * 0.012;
      hornMesh.scale.set(pulse, 1, pulse);
    } else {
      hornMesh.scale.set(1, 1, 1);
    }

    // Fade note emission smoothly when toggling mute/unmute
    const playTarget = isPlaying ? 1 : 0;
    visualPlayFade += (playTarget - visualPlayFade) * Math.min(1, dt * 3.5);
    stepMusicNotePool(noteParticles, dt, isPlaying);

    _invParentQuat.copy(group.quaternion).invert().multiply(camera.quaternion);

    for (let i = 0; i < noteParticles.length; i++) {
      const p = noteParticles[i];
      const mesh = noteMeshes[i];
      const mat = noteMaterials[i];

      if (!p.active || visualPlayFade < 0.01) {
        mesh.visible = false;
        continue;
      }

      const pose = evaluateMusicNotePose(p, elapsedSec, visualPlayFade);
      if (pose.opacity <= 0.01) {
        mesh.visible = false;
        continue;
      }

      mesh.visible = true;
      mesh.position.set(pose.x, pose.y, pose.z);
      mesh.scale.setScalar(pose.scale);
      // True world-space billboarding compensating for parent group rotation
      mesh.quaternion.copy(_invParentQuat);
      mesh.rotateZ(pose.rotationZ);
      mat.opacity = Math.min(1, pose.opacity * 1.0);
    }
  };

  const dispose = () => {
    for (const g of ownedGeoms) g.dispose();
    for (const m of ownedMats) m.dispose();
    for (const t of ownedTexs) t.dispose();
  };

  return {
    group,
    hitMesh,
    worldCenter,
    setPlaying,
    setHovered,
    update,
    dispose,
  };
}
