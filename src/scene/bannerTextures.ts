import * as THREE from 'three';
import type { LanguageCode } from '../i18n/languages';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * Paints the national flag design onto the heraldic field region (fx, fy, fw, fh)
 * using slightly weathered, rich tapestry pigments rather than harsh digital neon.
 */
function paintFlagEmblem(
  ctx: CanvasRenderingContext2D,
  lang: LanguageCode,
  fx: number,
  fy: number,
  fw: number,
  fh: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();

  const cx = fx + fw * 0.5;
  const cy = fy + fh * 0.45;

  if (lang === 'en') {
    // United Kingdom — Union Jack draped cleanly across the medieval tapestry field
    ctx.fillStyle = '#0c234d';
    ctx.fillRect(fx, fy, fw, fh);

    // White St Andrew diagonal saltire
    ctx.strokeStyle = '#dfd8c8';
    ctx.lineWidth = fw * 0.24;
    ctx.beginPath();
    ctx.moveTo(fx - 20, fy - 20);
    ctx.lineTo(fx + fw + 20, fy + fh * 0.92);
    ctx.moveTo(fx + fw + 20, fy - 20);
    ctx.lineTo(fx - 20, fy + fh * 0.92);
    ctx.stroke();

    // Red St Patrick inner diagonal saltire
    ctx.strokeStyle = '#9e1c24';
    ctx.lineWidth = fw * 0.105;
    ctx.beginPath();
    ctx.moveTo(fx - 20, fy - 20);
    ctx.lineTo(fx + fw + 20, fy + fh * 0.92);
    ctx.moveTo(fx + fw + 20, fy - 20);
    ctx.lineTo(fx - 20, fy + fh * 0.92);
    ctx.stroke();

    // White fimbriation of St George's Cross
    ctx.fillStyle = '#e4ddd0';
    ctx.fillRect(cx - fw * 0.17, fy, fw * 0.34, fh);
    ctx.fillRect(fx, cy - fw * 0.17, fw, fw * 0.34);

    // Crimson St George's Cross
    ctx.fillStyle = '#a61c24';
    ctx.fillRect(cx - fw * 0.105, fy, fw * 0.21, fh);
    ctx.fillRect(fx, cy - fw * 0.105, fw, fw * 0.21);
  } else if (lang === 'es') {
    // Spain — Red / Gold / Red heraldic fess with golden-crimson royal shield emblem
    ctx.fillStyle = '#9a1b22';
    ctx.fillRect(fx, fy, fw, fh);

    const bandTop = fy + fh * 0.24;
    const bandH = fh * 0.44;
    ctx.fillStyle = '#d49d27';
    ctx.fillRect(fx, bandTop, fw, bandH);

    // Heraldic Castile-León inspired medieval coat-of-arms medallion
    const scx = cx;
    const scy = bandTop + bandH * 0.48;
    const sw = fw * 0.26;
    const sh = sw * 1.18;

    // Crown above shield
    ctx.fillStyle = '#8b1a1f';
    ctx.beginPath();
    ctx.moveTo(scx - sw * 0.48, scy - sh * 0.56);
    ctx.lineTo(scx - sw * 0.34, scy - sh * 0.82);
    ctx.lineTo(scx, scy - sh * 0.68);
    ctx.lineTo(scx + sw * 0.34, scy - sh * 0.82);
    ctx.lineTo(scx + sw * 0.48, scy - sh * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c89a32';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Quartered heraldic shield
    ctx.beginPath();
    ctx.moveTo(scx - sw * 0.5, scy - sh * 0.5);
    ctx.lineTo(scx + sw * 0.5, scy - sh * 0.5);
    ctx.lineTo(scx + sw * 0.5, scy + sh * 0.12);
    ctx.quadraticCurveTo(scx + sw * 0.45, scy + sh * 0.5, scx, scy + sh * 0.62);
    ctx.quadraticCurveTo(scx - sw * 0.45, scy + sh * 0.5, scx - sw * 0.5, scy + sh * 0.12);
    ctx.closePath();
    ctx.fillStyle = '#9a1b22';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e0d6c2';
    ctx.fillRect(scx, scy - sh * 0.5, sw * 0.5, sh * 0.52);
    ctx.fillStyle = '#c99324';
    ctx.fillRect(scx - sw * 0.5, scy + sh * 0.02, sw * 0.5, sh * 0.65);
    ctx.fillStyle = '#1b3d7a';
    ctx.beginPath();
    ctx.arc(scx, scy + sh * 0.02, sw * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#5c4116';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Pillars of Hercules flanking shield
    ctx.fillStyle = '#cfc6b6';
    ctx.fillRect(scx - sw * 0.78, scy - sh * 0.44, sw * 0.14, sh * 0.96);
    ctx.fillRect(scx + sw * 0.64, scy - sh * 0.44, sw * 0.14, sh * 0.96);
  } else if (lang === 'fr') {
    // France — Vertical Tricolore (Royal Blue / Aged Ivory / Crimson)
    const third = fw / 3;
    ctx.fillStyle = '#162c63';
    ctx.fillRect(fx, fy, third + 1, fh);
    ctx.fillStyle = '#dfd8ca';
    ctx.fillRect(fx + third, fy, third + 1, fh);
    ctx.fillStyle = '#9e1f27';
    ctx.fillRect(fx + third * 2, fy, third + 2, fh);
  } else if (lang === 'fa') {
    // Iran — Deep Emerald Green / Aged Ivory White / Deep Crimson Red + Kufic edge band + Emblem
    const bandH = fh * 0.30;
    ctx.fillStyle = '#1c6d3c';
    ctx.fillRect(fx, fy, fw, bandH);
    ctx.fillStyle = '#e0d9cb';
    ctx.fillRect(fx, fy + bandH, fw, bandH);
    ctx.fillStyle = '#a41e26';
    ctx.fillRect(fx, fy + bandH * 2, fw, fh - bandH * 2);

    // Subtle geometric kufic-inspired decorative frieze along green/white and white/red seams
    ctx.fillStyle = '#e0d9cb';
    const step = fw / 12;
    for (let i = 0; i < 12; i++) {
      const bx = fx + i * step;
      ctx.fillRect(bx + 3, fy + bandH - 14, step - 6, 6);
      ctx.fillRect(bx + 7, fy + bandH - 22, step - 14, 5);
      ctx.fillRect(bx + 3, fy + bandH * 2 + 8, step - 6, 6);
      ctx.fillRect(bx + 7, fy + bandH * 2 + 17, step - 14, 5);
    }

    // Stylized crimson central emblem (crescent tulip geometry)
    const ecy = fy + bandH * 1.5;
    const er = fw * 0.145;
    ctx.strokeStyle = '#a41e26';
    ctx.fillStyle = '#a41e26';
    ctx.lineWidth = fw * 0.028;
    ctx.lineCap = 'round';
    // Central vertical sword/stem
    ctx.beginPath();
    ctx.moveTo(cx, ecy - er * 1.05);
    ctx.lineTo(cx, ecy + er * 1.05);
    ctx.stroke();
    // Outer symmetric crescents
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dir * er * 0.22, ecy, er * 0.85, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.15 : Math.PI + 1.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + dir * er * 0.08, ecy + er * 0.05, er * 0.52, dir > 0 ? -1.0 : Math.PI - 1.0, dir > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    }
  } else if (lang === 'tr') {
    // Turkey — Rich Ottoman Crimson with Aged Ivory Crescent & Five-Pointed Star
    ctx.fillStyle = '#a61922';
    ctx.fillRect(fx, fy, fw, fh);

    const cresX = cx - fw * 0.06;
    const cresY = cy;
    const rOut = fw * 0.24;
    const rIn = rOut * 0.80;

    // Outer white circle
    ctx.fillStyle = '#e5dfd2';
    ctx.beginPath();
    ctx.arc(cresX, cresY, rOut, 0, Math.PI * 2);
    ctx.fill();

    // Inner crimson cut to carve crisp crescent
    ctx.fillStyle = '#a61922';
    ctx.beginPath();
    ctx.arc(cresX + rOut * 0.28, cresY, rIn, 0, Math.PI * 2);
    ctx.fill();

    // Five-point star rotated toward crescent opening
    ctx.fillStyle = '#e5dfd2';
    drawFivePointStar(ctx, cresX + rOut * 0.96, cresY, rOut * 0.42, rOut * 0.17, Math.PI);
    ctx.fill();
  } else if (lang === 'ja') {
    // Japan — Weathered Silk Ivory with Deep Crimson Sun Disc (Hinomaru)
    ctx.fillStyle = '#e2dbcd';
    ctx.fillRect(fx, fy, fw, fh);

    ctx.fillStyle = '#9f1a24';
    ctx.beginPath();
    ctx.arc(cx, cy, fw * 0.27, 0, Math.PI * 2);
    ctx.fill();
  } else if (lang === 'ru') {
    // Russia — Aged Ivory White / Deep Sapphire Blue / Deep Crimson Red horizontal tricolor
    const bandH = fh * 0.30;
    ctx.fillStyle = '#e1dacb';
    ctx.fillRect(fx, fy, fw, bandH);
    ctx.fillStyle = '#18367a';
    ctx.fillRect(fx, fy + bandH, fw, bandH);
    ctx.fillStyle = '#a31d24';
    ctx.fillRect(fx, fy + bandH * 2, fw, fh - bandH * 2);
  } else if (lang === 'zh') {
    // China — Deep Imperial Crimson with Large Gold Star & 4 Arcing Companion Stars
    ctx.fillStyle = '#a81c20';
    ctx.fillRect(fx, fy, fw, fh);

    ctx.fillStyle = '#e3b838';
    const bigX = cx;
    const bigY = fy + fh * 0.32;
    drawFivePointStar(ctx, bigX, bigY, fw * 0.16, fw * 0.065);
    ctx.fill();

    // 4 smaller companion stars curving beneath/around the primary star in heraldic symmetry
    const miniOffsets: Array<[number, number, number]> = [
      [-fw * 0.25, fh * 0.14, 0.35],
      [-fw * 0.10, fh * 0.20, 0.15],
      [fw * 0.10, fh * 0.20, -0.15],
      [fw * 0.25, fh * 0.14, -0.35],
    ];
    for (const [ox, oy, rot] of miniOffsets) {
      drawFivePointStar(ctx, bigX + ox, bigY + oy, fw * 0.062, fw * 0.025, -Math.PI / 2 + rot);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Generates a weathered, woven medieval hanging flag banner CanvasTexture
 * with gilded side trim, linen cross-hatch texture, age patina, soot wear,
 * and a jagged frayed/tattered swallowtail bottom edge (alpha cutout).
 */
export function createWeatheredBannerTexture(
  lang: LanguageCode,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(9901);

  ctx.clearRect(0, 0, W, H);

  // 1. Construct the weathered medieval banner silhouette with tattered swallowtail hem & small edge tears
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(16, 10);
  ctx.lineTo(W - 16, 10);

  // Right weathered edge with tiny subtle fray notches
  for (let y = 10; y < H * 0.77; y += 28) {
    const notch = rng() > 0.84 ? 6 + rng() * 11 : rng() * 2.5;
    ctx.lineTo(W - 16 - notch, y);
  }

  // Jagged, frayed, tattered swallowtail bottom hem (ancient abandoned cathedral banner look!)
  const bottomSteps = 40;
  for (let i = 0; i <= bottomSteps; i++) {
    const t = i / bottomSteps; // 0 (right) -> 1 (left)
    const x = (W - 16) * (1 - t) + 16 * t;
    // Classic swallowtail V-notch + asymmetrical ruin decay & frayed cloth strips
    const centerDist = Math.abs(t - 0.5) * 2.0; // 0 at center, 1 at sides
    const swallowtailY = H * (0.76 + centerDist * 0.17);
    const tearJagged = (rng() - 0.5) * 58 + (i % 4 === 0 ? -36 * rng() : 22 * rng());
    const y = Math.min(H - 10, Math.max(H * 0.71, swallowtailY + tearJagged));
    ctx.lineTo(x, y);
  }

  // Left weathered edge going back up
  for (let y = H * 0.77; y > 10; y -= 28) {
    const notch = rng() > 0.84 ? 6 + rng() * 11 : rng() * 2.5;
    ctx.lineTo(16 + notch, y);
  }
  ctx.closePath();
  ctx.clip();

  // 2. Dark aged header cuff & medieval velvet border framing the flag field
  ctx.fillStyle = '#1b1714';
  ctx.fillRect(0, 0, W, H);

  const borderX = 44;
  const headerH = 74;
  paintFlagEmblem(ctx, lang, borderX, headerH, W - borderX * 2, H - headerH);

  // 3. Antique gold heraldic braided embroidery along left, right, and top header seams
  ctx.strokeStyle = '#9e7c3a';
  ctx.lineWidth = 7;
  ctx.strokeRect(borderX, headerH, W - borderX * 2, H);

  ctx.strokeStyle = '#5c461e';
  ctx.lineWidth = 3;
  ctx.strokeRect(borderX - 9, headerH - 9, W - (borderX - 9) * 2, H);

  // Ornate stitched header cuff at the top where iron rings loop over the crossbar
  const headerGrad = ctx.createLinearGradient(0, 0, 0, headerH);
  headerGrad.addColorStop(0, '#2c241b');
  headerGrad.addColorStop(0.5, '#191410');
  headerGrad.addColorStop(1, '#0f0c0a');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, headerH);

  // Subtle gold stitching dashes along header cuff
  ctx.strokeStyle = 'rgba(184, 146, 72, 0.65)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(26, headerH - 12);
  ctx.lineTo(W - 26, headerH - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Woven coarse medieval tapestry linen cross-hatch overlay
  ctx.strokeStyle = 'rgba(12, 10, 8, 0.14)';
  ctx.lineWidth = 1.2;
  for (let x = 0; x < W; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // 5. Realistic decay, damp grime, age mottling, and darkened bottom hem patina
  const decayGrad = ctx.createLinearGradient(0, 0, 0, H);
  decayGrad.addColorStop(0.0, 'rgba(10, 8, 6, 0.25)');
  decayGrad.addColorStop(0.45, 'rgba(20, 15, 10, 0.08)');
  decayGrad.addColorStop(0.75, 'rgba(14, 11, 8, 0.34)');
  decayGrad.addColorStop(1.0, 'rgba(6, 5, 4, 0.72)');
  ctx.fillStyle = decayGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle organic water/age stains & fabric wear blotches
  for (let i = 0; i < 42; i++) {
    const sx = rng() * W;
    const sy = headerH + rng() * (H - headerH);
    const sr = 24 + rng() * 78;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, `rgba(18, 13, 9, ${0.08 + rng() * 0.16})`);
    g.addColorStop(1, 'rgba(18, 13, 9, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  // Vertical soft fabric drape fold shading
  for (let f = 0; f < 5; f++) {
    const fx = (f + 0.5) * (W / 5);
    const fg = ctx.createLinearGradient(fx - 34, 0, fx + 34, 0);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.5, f % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,244,220,0.06)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fx - 34, headerH, 68, H - headerH);
  }

  // Small authentic weathered cloth holes near the lower tattered hem
  ctx.globalCompositeOperation = 'destination-out';
  for (let h = 0; h < 7; h++) {
    const hx = 60 + rng() * (W - 120);
    const hy = H * 0.62 + rng() * (H * 0.22);
    const rx = 4 + rng() * 9;
    const ry = 6 + rng() * 14;
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tileable woven medieval linen bump map for the 3D banner cloth.
 */
export function createBannerClothBumpMap(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 4) {
    for (let x = 0; x < S; x += 4) {
      const over = ((x / 4 + y / 4) % 2) === 0;
      ctx.fillStyle = over ? '#c2c2c2' : '#4a4a4a';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 8);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
