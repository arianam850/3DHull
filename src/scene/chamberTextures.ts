import * as THREE from 'three';

export interface UndergroundSurfaceTexturePack {
  cryptStoneAlbedo: THREE.CanvasTexture;
  cryptStoneBump: THREE.CanvasTexture;
  cryptStoneRoughness: THREE.CanvasTexture;
  flagstoneAlbedo: THREE.CanvasTexture;
  flagstoneBump: THREE.CanvasTexture;
  agedOakAlbedo: THREE.CanvasTexture;
  agedOakBump: THREE.CanvasTexture;
  agedOakRoughness: THREE.CanvasTexture;
  damaskVelvetAlbedo: THREE.CanvasTexture;
  damaskVelvetBump: THREE.CanvasTexture;
  hammeredGoldBump: THREE.CanvasTexture;
  tooledLeatherAlbedo: THREE.CanvasTexture;
  tooledLeatherBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeSeededRand(initial: number) {
  let s = initial >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates bespoke high-craft medieval PBR textures for the subterranean rooms:
 * - Warm-patina dressed crypt ashlar stone (with mortar depth, mineral speckles & soot variation)
 * - Chiseled dark flagstone floor slabs
 * - Hand-planed aged walnut & oak planks with wood knots, grain grooves & satin sheen variation
 * - Royal crimson & gold Gothic damask brocade fabric (for gallery carpet & bedchamber canopy/rug)
 * - Hammered antique gold micro-relief bump map
 * - Embossed Moroccan crimson leather with gold-tooled grain for the Codex & shelves
 */
export function createUndergroundSurfaceTextures(
  maxAnisotropy: number
): UndergroundSurfaceTexturePack {
  const rand = makeSeededRand(55109);
  const owned: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    owned.push(t);
    return t;
  };

  // =========================================================================
  // 1. DRESSED MEDIEVAL CRYPT STONE WALLS (Albedo + Bump + Roughness)
  // =========================================================================
  const sw = 512;
  const sh = 512;
  const stoneAlbC = document.createElement('canvas');
  const stoneBmpC = document.createElement('canvas');
  const stoneRghC = document.createElement('canvas');
  stoneAlbC.width = stoneBmpC.width = stoneRghC.width = sw;
  stoneAlbC.height = stoneBmpC.height = stoneRghC.height = sh;

  const sAlb = stoneAlbC.getContext('2d')!;
  const sBmp = stoneBmpC.getContext('2d')!;
  const sRgh = stoneRghC.getContext('2d')!;

  // Deep dark recessed mortar joints
  sAlb.fillStyle = '#151419';
  sAlb.fillRect(0, 0, sw, sh);
  sBmp.fillStyle = '#1e1e1e';
  sBmp.fillRect(0, 0, sw, sh);
  sRgh.fillStyle = '#f2f2f2';
  sRgh.fillRect(0, 0, sw, sh);

  const rows = 8;
  const rowH = sh / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = sw / cols;
    const stagger = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + stagger;
      const y = r * rowH;
      const pad = 4;
      const bw = colW - pad * 2;
      const bh = rowH - pad * 2;

      // Rich subtle warm-limestone & cool-basalt mineral tone variation
      const baseL = 44 + Math.floor(rand() * 24);
      const warmTint = Math.floor((rand() - 0.35) * 14);
      const rCol = Math.min(255, Math.max(20, baseL + warmTint + 4));
      const gCol = Math.min(255, Math.max(20, baseL + Math.floor(warmTint * 0.5) + 1));
      const bCol = Math.min(255, Math.max(24, baseL - Math.floor(warmTint * 0.3) + 5));

      const grad = sAlb.createLinearGradient(x + pad, y + pad, x + pad, y + pad + bh);
      grad.addColorStop(0, `rgb(${rCol + 10}, ${gCol + 8}, ${bCol + 7})`);
      grad.addColorStop(0.55, `rgb(${rCol}, ${gCol}, ${bCol})`);
      grad.addColorStop(1, `rgb(${Math.max(12, rCol - 12)}, ${Math.max(12, gCol - 11)}, ${Math.max(14, bCol - 9)})`);
      sAlb.fillStyle = grad;
      sAlb.fillRect(x + pad, y + pad, bw, bh);

      // Subtle chiseled top bevel highlight
      sAlb.strokeStyle = 'rgba(210, 198, 178, 0.14)';
      sAlb.lineWidth = 2;
      sAlb.strokeRect(x + pad + 1, y + pad + 1, bw - 2, bh - 2);

      // Stone surface pitting & moss/soot veins
      for (let p = 0; p < 18; p++) {
        const px = x + pad + rand() * bw;
        const py = y + pad + rand() * bh;
        const pr = 1.5 + rand() * 5.5;
        sAlb.fillStyle = rand() > 0.5 ? 'rgba(14, 13, 18, 0.22)' : 'rgba(182, 168, 146, 0.08)';
        sAlb.beginPath();
        sAlb.arc(px, py, pr, 0, Math.PI * 2);
        sAlb.fill();
      }

      // Bump height per stone block + chiseled ridges
      const hVal = 165 + Math.floor(rand() * 55);
      sBmp.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      sBmp.fillRect(x + pad, y + pad, bw, bh);
      sBmp.strokeStyle = 'rgba(90,90,90,0.6)';
      sBmp.lineWidth = 3;
      sBmp.strokeRect(x + pad + 1, y + pad + 1, bw - 2, bh - 2);

      // Roughness variation (some stones slightly polished by age, others matte)
      const rghVal = 160 + Math.floor(rand() * 68);
      sRgh.fillStyle = `rgb(${rghVal},${rghVal},${rghVal})`;
      sRgh.fillRect(x + pad, y + pad, bw, bh);
    }
  }

  // Fine mineral grain pass across stone bump
  for (let i = 0; i < 4200; i++) {
    const gx = rand() * sw;
    const gy = rand() * sh;
    const v = rand() > 0.5 ? 230 : 80;
    sBmp.fillStyle = `rgba(${v},${v},${v},0.16)`;
    sBmp.fillRect(gx, gy, 2, 2);
  }

  const cryptStoneAlbedo = track(configureTexture(stoneAlbC, true, 3, 2, maxAnisotropy));
  const cryptStoneBump = track(configureTexture(stoneBmpC, false, 3, 2, maxAnisotropy));
  const cryptStoneRoughness = track(configureTexture(stoneRghC, false, 3, 2, maxAnisotropy));

  // =========================================================================
  // 2. LARGE CHISELED FLAGSTONE FLOOR SLABS (Albedo + Bump)
  // =========================================================================
  const flAlbC = document.createElement('canvas');
  const flBmpC = document.createElement('canvas');
  flAlbC.width = flBmpC.width = 512;
  flAlbC.height = flBmpC.height = 512;
  const fAlb = flAlbC.getContext('2d')!;
  const fBmp = flBmpC.getContext('2d')!;

  fAlb.fillStyle = '#111116';
  fAlb.fillRect(0, 0, 512, 512);
  fBmp.fillStyle = '#181818';
  fBmp.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const tSize = 512 / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const tx = c * tSize + 5;
      const ty = r * tSize + 5;
      const tw = tSize - 10;
      const tone = 36 + Math.floor(rand() * 20);
      const grad = fAlb.createRadialGradient(
        tx + tw * 0.5,
        ty + tw * 0.5,
        8,
        tx + tw * 0.5,
        ty + tw * 0.5,
        tw * 0.85
      );
      grad.addColorStop(0, `rgb(${tone + 14}, ${tone + 12}, ${tone + 15})`);
      grad.addColorStop(1, `rgb(${tone - 4}, ${tone - 5}, ${tone - 2})`);
      fAlb.fillStyle = grad;
      fAlb.fillRect(tx, ty, tw, tw);

      // Faint diagonal stone veins
      fAlb.strokeStyle = 'rgba(205, 195, 178, 0.08)';
      fAlb.lineWidth = 1.5;
      fAlb.beginPath();
      fAlb.moveTo(tx + rand() * tw, ty);
      fAlb.lineTo(tx + rand() * tw, ty + tw);
      fAlb.stroke();

      const bh = 180 + Math.floor(rand() * 45);
      fBmp.fillStyle = `rgb(${bh},${bh},${bh})`;
      fBmp.fillRect(tx, ty, tw, tw);
    }
  }
  const flagstoneAlbedo = track(configureTexture(flAlbC, true, 3, 5, maxAnisotropy));
  const flagstoneBump = track(configureTexture(flBmpC, false, 3, 5, maxAnisotropy));

  // =========================================================================
  // 3. HAND-PLANED AGED OAK & DARK WALNUT WOOD GRAIN (Albedo + Bump + Roughness)
  // =========================================================================
  const wAlbC = document.createElement('canvas');
  const wBmpC = document.createElement('canvas');
  const wRghC = document.createElement('canvas');
  wAlbC.width = wBmpC.width = wRghC.width = 512;
  wAlbC.height = wBmpC.height = wRghC.height = 512;
  const wAlb = wAlbC.getContext('2d')!;
  const wBmp = wBmpC.getContext('2d')!;
  const wRgh = wRghC.getContext('2d')!;

  const plankCount = 6;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const baseR = 68 + Math.floor(rand() * 24);
    const baseG = 42 + Math.floor(rand() * 14);
    const baseB = 24 + Math.floor(rand() * 10);

    wAlb.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    wAlb.fillRect(0, py, 512, plankH);

    const bBase = 168 + Math.floor(rand() * 26);
    wBmp.fillStyle = `rgb(${bBase},${bBase},${bBase})`;
    wBmp.fillRect(0, py, 512, plankH);

    const rBase = 140 + Math.floor(rand() * 44);
    wRgh.fillStyle = `rgb(${rBase},${rBase},${rBase})`;
    wRgh.fillRect(0, py, 512, plankH);

    // Rich organic wavy wood-grain fibers
    for (let g = 0; g < 36; g++) {
      const gy = py + (g / 36) * plankH;
      const dark = rand() > 0.45;
      wAlb.strokeStyle = dark ? 'rgba(26, 14, 7, 0.34)' : 'rgba(138, 92, 50, 0.22)';
      wAlb.lineWidth = 1 + rand() * 2.2;
      wAlb.beginPath();
      wAlb.moveTo(0, gy);
      const amp = 2 + rand() * 4.5;
      const freq = 0.012 + rand() * 0.018;
      const phase = rand() * Math.PI * 2;
      for (let x = 0; x <= 512; x += 24) {
        wAlb.lineTo(x, gy + Math.sin(x * freq + phase) * amp);
      }
      wAlb.stroke();

      wBmp.strokeStyle = dark ? 'rgba(70,70,70,0.35)' : 'rgba(225,225,225,0.22)';
      wBmp.lineWidth = 1.4;
      wBmp.beginPath();
      wBmp.moveTo(0, gy);
      for (let x = 0; x <= 512; x += 32) {
        wBmp.lineTo(x, gy + Math.sin(x * freq + phase) * amp);
      }
      wBmp.stroke();
    }

    // Occasional dark oval timber knot
    if (rand() > 0.4) {
      const kx = 60 + rand() * 390;
      const ky = py + 16 + rand() * (plankH - 32);
      wAlb.fillStyle = 'rgba(24, 12, 6, 0.55)';
      wAlb.beginPath();
      wAlb.ellipse(kx, ky, 14 + rand() * 10, 6 + rand() * 4, 0, 0, Math.PI * 2);
      wAlb.fill();
      wAlb.strokeStyle = 'rgba(120, 76, 38, 0.35)';
      wAlb.lineWidth = 2;
      wAlb.stroke();
    }

    // Deep bevel seam between oak planks
    wAlb.fillStyle = '#140b06';
    wAlb.fillRect(0, py, 512, 3);
    wBmp.fillStyle = '#1c1c1c';
    wBmp.fillRect(0, py, 512, 4);
    wRgh.fillStyle = '#f0f0f0';
    wRgh.fillRect(0, py, 512, 4);
  }

  const agedOakAlbedo = track(configureTexture(wAlbC, true, 2, 2, maxAnisotropy));
  const agedOakBump = track(configureTexture(wBmpC, false, 2, 2, maxAnisotropy));
  const agedOakRoughness = track(configureTexture(wRghC, false, 2, 2, maxAnisotropy));

  // =========================================================================
  // 4. ROYAL CRIMSON & GOLD GOTHIC DAMASK VELVET (Carpet, Rugs & Bed Drapes)
  // =========================================================================
  const dmAlbC = document.createElement('canvas');
  const dmBmpC = document.createElement('canvas');
  dmAlbC.width = dmBmpC.width = 512;
  dmAlbC.height = dmBmpC.height = 512;
  const dAlb = dmAlbC.getContext('2d')!;
  const dBmp = dmBmpC.getContext('2d')!;

  const velGrad = dAlb.createLinearGradient(0, 0, 512, 512);
  velGrad.addColorStop(0, '#5a131e');
  velGrad.addColorStop(0.5, '#6e1926');
  velGrad.addColorStop(1, '#470e17');
  dAlb.fillStyle = velGrad;
  dAlb.fillRect(0, 0, 512, 512);

  dBmp.fillStyle = '#787878';
  dBmp.fillRect(0, 0, 512, 512);

  // Subtle woven linen/velvet pile hatching
  dAlb.strokeStyle = 'rgba(255, 210, 170, 0.04)';
  dAlb.lineWidth = 1;
  for (let i = 0; i < 512; i += 4) {
    dAlb.beginPath();
    dAlb.moveTo(0, i);
    dAlb.lineTo(512, i);
    dAlb.stroke();
    dBmp.fillStyle = i % 8 === 0 ? 'rgba(160,160,160,0.18)' : 'rgba(90,90,90,0.18)';
    dBmp.fillRect(0, i, 512, 2);
  }

  // Repeating medieval gold-thread damask diamond medallions
  const cell = 128;
  for (let cy = cell / 2; cy < 512; cy += cell) {
    for (let cx = cell / 2; cx < 512; cx += cell) {
      dAlb.save();
      dAlb.translate(cx, cy);
      dAlb.strokeStyle = 'rgba(218, 174, 86, 0.42)';
      dAlb.lineWidth = 2.2;
      dAlb.beginPath();
      dAlb.moveTo(0, -44);
      dAlb.quadraticCurveTo(22, -22, 44, 0);
      dAlb.quadraticCurveTo(22, 22, 0, 44);
      dAlb.quadraticCurveTo(-22, 22, -44, 0);
      dAlb.quadraticCurveTo(-22, -22, 0, -44);
      dAlb.closePath();
      dAlb.stroke();

      // Inner quatrefoil gold embroidery
      dAlb.fillStyle = 'rgba(208, 158, 72, 0.25)';
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        dAlb.beginPath();
        dAlb.ellipse(Math.cos(a) * 14, Math.sin(a) * 14, 11, 6, a, 0, Math.PI * 2);
        dAlb.fill();
      }
      dAlb.fillStyle = 'rgba(236, 194, 108, 0.55)';
      dAlb.beginPath();
      dAlb.arc(0, 0, 5.5, 0, Math.PI * 2);
      dAlb.fill();
      dAlb.restore();

      // Embossed damask height in bump map
      dBmp.save();
      dBmp.translate(cx, cy);
      dBmp.strokeStyle = '#d8d8d8';
      dBmp.lineWidth = 3;
      dBmp.beginPath();
      dBmp.arc(0, 0, 26, 0, Math.PI * 2);
      dBmp.stroke();
      dBmp.restore();
    }
  }

  const damaskVelvetAlbedo = track(configureTexture(dmAlbC, true, 2, 4, maxAnisotropy));
  const damaskVelvetBump = track(configureTexture(dmBmpC, false, 2, 4, maxAnisotropy));

  // =========================================================================
  // 5. HAMMERED ANTIQUE GOLD / BRASS MICRO-RELIEF BUMP MAP
  // =========================================================================
  const gBmpC = document.createElement('canvas');
  gBmpC.width = gBmpC.height = 256;
  const gBmp = gBmpC.getContext('2d')!;
  gBmp.fillStyle = '#909090';
  gBmp.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 480; i++) {
    const gx = rand() * 256;
    const gy = rand() * 256;
    const r = 3 + rand() * 9;
    const grd = gBmp.createRadialGradient(gx, gy, 0.5, gx, gy, r);
    grd.addColorStop(0, 'rgba(210,210,210,0.34)');
    grd.addColorStop(0.7, 'rgba(130,130,130,0.12)');
    grd.addColorStop(1, 'rgba(65,65,65,0)');
    gBmp.fillStyle = grd;
    gBmp.beginPath();
    gBmp.arc(gx, gy, r, 0, Math.PI * 2);
    gBmp.fill();
  }
  const hammeredGoldBump = track(configureTexture(gBmpC, false, 3, 3, maxAnisotropy));

  // =========================================================================
  // 6. TOOLED MOROCCAN BOOKBINDING LEATHER (Albedo + Bump)
  // =========================================================================
  const lAlbC = document.createElement('canvas');
  const lBmpC = document.createElement('canvas');
  lAlbC.width = lBmpC.width = 256;
  lAlbC.height = lBmpC.height = 256;
  const lAlb = lAlbC.getContext('2d')!;
  const lBmp = lBmpC.getContext('2d')!;

  lAlb.fillStyle = '#471819';
  lAlb.fillRect(0, 0, 256, 256);
  lBmp.fillStyle = '#888888';
  lBmp.fillRect(0, 0, 256, 256);

  // Pebble-grain leather micro-cells
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.2 + rand() * 2.4;
    lAlb.fillStyle = rand() > 0.5 ? 'rgba(98, 38, 32, 0.28)' : 'rgba(28, 8, 8, 0.34)';
    lAlb.beginPath();
    lAlb.arc(x, y, r, 0, Math.PI * 2);
    lAlb.fill();

    lBmp.fillStyle = rand() > 0.5 ? 'rgba(215,215,215,0.45)' : 'rgba(40,40,40,0.45)';
    lBmp.beginPath();
    lBmp.arc(x, y, r, 0, Math.PI * 2);
    lBmp.fill();
  }
  // Delicate gilded embossed border line
  lAlb.strokeStyle = 'rgba(216, 172, 84, 0.52)';
  lAlb.lineWidth = 3;
  lAlb.strokeRect(14, 14, 228, 228);

  const tooledLeatherAlbedo = track(configureTexture(lAlbC, true, 1, 1, maxAnisotropy));
  const tooledLeatherBump = track(configureTexture(lBmpC, false, 1, 1, maxAnisotropy));

  return {
    cryptStoneAlbedo,
    cryptStoneBump,
    cryptStoneRoughness,
    flagstoneAlbedo,
    flagstoneBump,
    agedOakAlbedo,
    agedOakBump,
    agedOakRoughness,
    damaskVelvetAlbedo,
    damaskVelvetBump,
    hammeredGoldBump,
    tooledLeatherAlbedo,
    tooledLeatherBump,
    dispose: () => {
      for (const tex of owned) tex.dispose();
    },
  };
}
