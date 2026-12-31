import * as THREE from 'three';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fillAntiqueGlass(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseHex: string,
  highlightHex: string,
  shadowHex: string,
  rng: () => number
) {
  const grad = ctx.createRadialGradient(
    x + w * (0.35 + rng() * 0.3),
    y + h * (0.35 + rng() * 0.3),
    Math.min(w, h) * 0.06,
    x + w * 0.5,
    y + h * 0.5,
    Math.max(w, h) * 0.85
  );
  grad.addColorStop(0, highlightHex);
  grad.addColorStop(0.55, baseHex);
  grad.addColorStop(1, shadowHex);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    const cx = x + rng() * w;
    const cy = y + rng() * h;
    const r = (0.16 + rng() * 0.34) * Math.max(w, h);
    const mGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    if (i % 2 === 0) {
      mGrad.addColorStop(0, 'rgba(255, 250, 228, 0.22)');
      mGrad.addColorStop(1, 'rgba(255, 250, 228, 0.0)');
    } else {
      mGrad.addColorStop(0, 'rgba(8, 10, 24, 0.28)');
      mGrad.addColorStop(1, 'rgba(8, 10, 24, 0.0)');
    }
    ctx.fillStyle = mGrad;
    ctx.fillRect(x, y, w, h);
  }
  ctx.strokeStyle = 'rgba(6, 5, 10, 0.32)';
  ctx.lineWidth = Math.max(2.5, Math.min(w, h) * 0.08);
  ctx.stroke();
  ctx.restore();
}

function traceGothicArchPath(ctx: CanvasRenderingContext2D, w: number, h: number, pad = 16) {
  const springY = h * 0.36;
  const left = pad;
  const right = w - pad;
  const bottom = h - pad;
  const span = right - left;

  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, springY);

  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const dx = 1.0 - t;
    const maxY = Math.sqrt(
      Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx))
    );
    const gothicBound = Math.max(0, 1.0 - Math.pow(dx, 1.55));
    const ny = maxY * 0.35 + gothicBound * 0.65;
    ctx.lineTo(left + t * (span * 0.5), springY - ny * (springY - pad));
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const dx = t;
    const maxY = Math.sqrt(
      Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx))
    );
    const gothicBound = Math.max(0, 1.0 - Math.pow(dx, 1.55));
    const ny = maxY * 0.35 + gothicBound * 0.65;
    ctx.lineTo(left + span * 0.5 + t * (span * 0.5), springY - ny * (springY - pad));
  }

  ctx.lineTo(right, bottom);
  ctx.closePath();
}

function paintDiamondQuarryBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  rng: () => number,
  palette: Array<[string, string, string]>
) {
  const cols = 4;
  const rows = 12;
  const cellW = W / cols;
  const cellH = H / rows;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const cx = c * cellW;
      const cy = r * cellH;
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.5);
      ctx.lineTo(cx + cellW * 0.5, cy);
      ctx.lineTo(cx, cy + cellH * 0.5);
      ctx.lineTo(cx - cellW * 0.5, cy);
      ctx.closePath();
      const col = palette[(r * 2 + c) % palette.length];
      fillAntiqueGlass(ctx, cx - cellW * 0.5, cy - cellH * 0.5, cellW, cellH, col[0], col[1], col[2], rng);
      ctx.strokeStyle = '#030305';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }
  }
}

function paintGothicBorderAndLeadMask(ctx: CanvasRenderingContext2D, W: number, H: number) {
  // Horizontal iron saddle bars
  ctx.fillStyle = '#030305';
  for (const frac of [0.33, 0.67, 0.90]) {
    ctx.fillRect(0, H * frac - 6, W, 12);
  }

  // Heavy outer leaded gothic arch outline
  traceGothicArchPath(ctx, W, H, 16);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 14;
  ctx.stroke();

  // Convert near-black lead came pixels into alpha = 0 transmittance mask
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0) {
      const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      if (lum < 22) {
        d[i + 3] = 0;
      } else {
        d[i + 3] = Math.min(255, Math.round(Math.min(1, (lum - 20) / 36) * 255));
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Draws a medieval stained-glass horological clockwork gear with beveled teeth & spokes.
 */
function drawStainedGlassGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth: number,
  col: [string, string, string],
  hubCol: [string, string, string],
  rng: () => number,
  rotOffset = 0
) {
  const innerR = outerR * 0.80;
  const spokeR = outerR * 0.58;
  const hubR = outerR * 0.28;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotOffset);

  // Outer cogwheel silhouette
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.52;
    const a3 = a0 + step * 0.68;
    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) ctx.moveTo(p0x, p0y);
    else ctx.lineTo(p0x, p0y);
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  fillAntiqueGlass(ctx, -outerR, -outerR, outerR * 2, outerR * 2, col[0], col[1], col[2], rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // Inner gothic clockwork wheel cutouts (dark jewel stained glass between spokes)
  const spokes = Math.min(6, Math.max(4, Math.floor(teeth / 2)));
  for (let s = 0; s < spokes; s++) {
    const aStart = (s / spokes) * Math.PI * 2 + 0.14;
    const aEnd = ((s + 1) / spokes) * Math.PI * 2 - 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, spokeR, aStart, aEnd);
    ctx.arc(0, 0, hubR * 1.18, aEnd, aStart, true);
    ctx.closePath();
    fillAntiqueGlass(ctx, -spokeR, -spokeR, spokeR * 2, spokeR * 2, '#1e3a8a', '#60a5fa', '#172554', rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Luminous central axle boss
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, -hubR, -hubR, hubR * 2, hubR * 2, hubCol[0], hubCol[1], hubCol[2], rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 5.5;
  ctx.stroke();

  ctx.restore();
}

/**
 * WINDOW 1 (Left Rear): Graphic Design — Da Vinci / Renaissance Sacred Geometry,
 * Vitruvian Harmony, Golden Ratio Spiral, Master Draughtsman Dividers & Jewel Palette Rose.
 */
function buildDesignWindowCanvas(): HTMLCanvasElement {
  const W = 512;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(5101);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  traceGothicArchPath(ctx, W, H, 16);
  ctx.clip();

  // Rich Venetian sapphire, teal, and deep amethyst quarry background
  paintDiamondQuarryBackdrop(ctx, W, H, rng, [
    ['#1d4ed8', '#60a5fa', '#1e3a8a'],
    ['#0f766e', '#2dd4bf', '#134e4a'],
    ['#4338ca', '#818cf8', '#1e1b4b'],
  ]);

  // 1. UPPER ARCH CROWN: Golden Ratio Sunburst & Renaissance Proportions Halo
  const crownY = H * 0.21;
  const crownR = W * 0.29;
  ctx.beginPath();
  ctx.arc(W * 0.5, crownY, crownR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, W * 0.5 - crownR, crownY - crownR, crownR * 2, crownR * 2, '#f59e0b', '#fef08a', '#b45309', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Leaded Golden Fibonacci Spiral nested inside crown
  ctx.save();
  ctx.translate(W * 0.5, crownY);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 3.4; a += 0.1) {
    const r = crownR * 0.08 * Math.exp(0.24 * a);
    if (r > crownR * 0.94) break;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Radiating crimson/gold rays around inner spiral
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * crownR * 0.42, Math.sin(ang) * crownR * 0.42);
    ctx.lineTo(Math.cos(ang) * crownR, Math.sin(ang) * crownR);
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
  ctx.restore();

  // 2. CENTERPIECE MEDALLION: Da Vinci Vitruvian Circle & Inscribed Square + Crossed Brush & Compass
  const cx = W * 0.5;
  const cy = H * 0.51;
  const vr = W * 0.37;

  // Outer Vitruvian Circle (glowing warm gold parchment glass)
  ctx.beginPath();
  ctx.arc(cx, cy, vr, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - vr, cy - vr, vr * 2, vr * 2, '#d97706', '#fef3c7', '#92400e', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 9;
  ctx.stroke();

  // Inscribed Vitruvian Square (deep ruby & emerald stained glass)
  const sqHalf = vr * 0.72;
  ctx.beginPath();
  ctx.rect(cx - sqHalf, cy - sqHalf, sqHalf * 2, sqHalf * 2);
  fillAntiqueGlass(ctx, cx - sqHalf, cy - sqHalf, sqHalf * 2, sqHalf * 2, '#b91c1c', '#f87171', '#7f1d1d', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  // Sacred Geometry Diagonal Proportion Axes & Vesica Piscis arcs (Da Vinci study lines)
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx - sqHalf, cy - sqHalf);
  ctx.lineTo(cx + sqHalf, cy + sqHalf);
  ctx.moveTo(cx + sqHalf, cy - sqHalf);
  ctx.lineTo(cx - sqHalf, cy + sqHalf);
  ctx.moveTo(cx, cy - vr);
  ctx.lineTo(cx, cy + vr);
  ctx.moveTo(cx - vr, cy);
  ctx.lineTo(cx + vr, cy);
  ctx.stroke();

  // Inner Vesica Piscis golden diamond aureole
  ctx.beginPath();
  ctx.moveTo(cx, cy - sqHalf * 0.85);
  ctx.quadraticCurveTo(cx + sqHalf * 0.75, cy, cx, cy + sqHalf * 0.85);
  ctx.quadraticCurveTo(cx - sqHalf * 0.75, cy, cx, cy - sqHalf * 0.85);
  ctx.closePath();
  fillAntiqueGlass(ctx, cx - sqHalf * 0.7, cy - sqHalf * 0.85, sqHalf * 1.4, sqHalf * 1.7, '#f59e0b', '#fffbeb', '#b45309', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // Ornate Renaissance Artist's Dividers (Compass) & Gilded Brush Silhouette in stained glass
  ctx.save();
  ctx.translate(cx, cy);
  // Compass hinge ring
  ctx.beginPath();
  ctx.arc(0, -sqHalf * 0.45, 22, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, -22, -sqHalf * 0.45 - 22, 44, 44, '#0284c7', '#7dd3fc', '#1e3a8a', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 5;
  ctx.stroke();
  // Two graceful brass compass legs
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 8, -sqHalf * 0.35);
    ctx.lineTo(dir * sqHalf * 0.46, sqHalf * 0.52);
    ctx.lineTo(dir * sqHalf * 0.34, sqHalf * 0.55);
    ctx.lineTo(0, -sqHalf * 0.25);
    ctx.closePath();
    fillAntiqueGlass(ctx, -sqHalf * 0.5, -sqHalf * 0.4, sqHalf, sqHalf, '#eab308', '#fef9c3', '#a16207', rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // Curved calibrated measuring arc across legs
  ctx.beginPath();
  ctx.arc(0, -sqHalf * 0.35, sqHalf * 0.62, Math.PI * 0.32, Math.PI * 0.68);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  // 3. LOWER REGISTER: Illuminated Guild Painter's Jewel Color Rose (6 chromatic glass medallions)
  const lowY = H * 0.80;
  const lowR = W * 0.29;
  const jewelCols: Array<[string, string, string]> = [
    ['#dc2626', '#fca5a5', '#991b1b'],
    ['#f59e0b', '#fef08a', '#b45309'],
    ['#10b981', '#6ee7b7', '#065f46'],
    ['#0284c7', '#7dd3fc', '#1e3a8a'],
    ['#7c3aed', '#c4b5fd', '#4c1d95'],
    ['#ec4899', '#f9a8d4', '#9d174d'],
  ];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(ang) * lowR * 0.64;
    const py = lowY + Math.sin(ang) * lowR * 0.64;
    const pr = lowR * 0.34;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    const c = jewelCols[i];
    fillAntiqueGlass(ctx, px - pr, py - pr, pr * 2, pr * 2, c[0], c[1], c[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 6.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, lowY, lowR * 0.28, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - lowR * 0.28, lowY - lowR * 0.28, lowR * 0.56, lowR * 0.56, '#fef08a', '#ffffff', '#f59e0b', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  paintGothicBorderAndLeadMask(ctx, W, H);
  ctx.restore();
  return canvas;
}

/**
 * WINDOW 2 (Left Front): Programming & Engineering — Medieval Cathedral Clockwork Gears,
 * Interlocking Cogs, Celestial Astrolabe Rings, and Binary-Inspired Geometric Lattice.
 */
function buildEngineeringWindowCanvas(): HTMLCanvasElement {
  const W = 512;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(5202);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  traceGothicArchPath(ctx, W, H, 16);
  ctx.clip();

  // Deep Prussian blue, dark emerald, and bronze-slate precision quarry backdrop
  paintDiamondQuarryBackdrop(ctx, W, H, rng, [
    ['#1e3a8a', '#3b82f6', '#172554'],
    ['#065f46', '#10b981', '#064e3b'],
    ['#1d4ed8', '#38bdf8', '#1e3a8a'],
  ]);

  // 1. UPPER ARCH CROWN: Medieval Astronomical Astrolabe Ring
  const astX = W * 0.5;
  const astY = H * 0.22;
  const astR = W * 0.27;
  ctx.beginPath();
  ctx.arc(astX, astY, astR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, astX - astR, astY - astR, astR * 2, astR * 2, '#0284c7', '#7dd3fc', '#1e3a8a', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 9;
  ctx.stroke();

  // Off-center ecliptic brass ring inside astrolabe
  ctx.beginPath();
  ctx.arc(astX, astY - astR * 0.16, astR * 0.64, 0, Math.PI * 2);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 7;
  ctx.stroke();
  // Crosshair meridian lines
  ctx.beginPath();
  ctx.moveTo(astX - astR, astY);
  ctx.lineTo(astX + astR, astY);
  ctx.moveTo(astX, astY - astR);
  ctx.lineTo(astX, astY + astR);
  ctx.stroke();

  // Small golden pinion gear seated in astrolabe center
  drawStainedGlassGear(ctx, astX, astY, astR * 0.42, 8, ['#f59e0b', '#fef08a', '#b45309'], ['#dc2626', '#fca5a5', '#7f1d1d'], rng, 0.2);

  // 2. CENTERPIECE: Interlocking Medieval Cathedral Clockwork Gear Train!
  // Large golden master gear (center-left)
  drawStainedGlassGear(
    ctx,
    W * 0.42,
    H * 0.50,
    W * 0.30,
    12,
    ['#f59e0b', '#fef08a', '#b45309'],
    ['#dc2626', '#fca5a5', '#7f1d1d'],
    rng,
    0.15
  );

  // Meshing ruby-crimson upper-right secondary gear
  drawStainedGlassGear(
    ctx,
    W * 0.72,
    H * 0.39,
    W * 0.18,
    9,
    ['#dc2626', '#f87171', '#7f1d1d'],
    ['#f59e0b', '#fef08a', '#b45309'],
    rng,
    0.42
  );

  // Meshing turquoise-cyan lower-right precision gear
  drawStainedGlassGear(
    ctx,
    W * 0.69,
    H * 0.62,
    W * 0.20,
    10,
    ['#0ea5e9', '#bae6fd', '#0369a1'],
    ['#eab308', '#fef9c3', '#a16207'],
    rng,
    0.10
  );

  // Small emerald-gold lower-left idler cog
  drawStainedGlassGear(
    ctx,
    W * 0.26,
    H * 0.66,
    W * 0.15,
    8,
    ['#10b981', '#6ee7b7', '#065f46'],
    ['#f59e0b', '#fef08a', '#b45309'],
    rng,
    0.35
  );

  // 3. LOWER REGISTER: Medieval Algorithmic / Binary Leaded Logic Matrix & Escapement Rod
  const matTop = H * 0.76;
  const matH = H * 0.17;
  const padX = W * 0.14;
  const cols = 6;
  const rows = 3;
  const cw = (W - padX * 2) / cols;
  const ch = matH / rows;
  const bits = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = padX + c * cw;
      const y = matTop + r * ch;
      const isLit = bits[r * cols + c] === 1;
      ctx.beginPath();
      if (isLit) {
        ctx.arc(x + cw * 0.5, y + ch * 0.5, Math.min(cw, ch) * 0.36, 0, Math.PI * 2);
        fillAntiqueGlass(ctx, x, y, cw, ch, '#f59e0b', '#fef9c3', '#b45309', rng);
      } else {
        ctx.moveTo(x + cw * 0.5, y + 6);
        ctx.lineTo(x + cw - 6, y + ch * 0.5);
        ctx.lineTo(x + cw * 0.5, y + ch - 6);
        ctx.lineTo(x + 6, y + ch * 0.5);
        ctx.closePath();
        fillAntiqueGlass(ctx, x, y, cw, ch, '#0284c7', '#7dd3fc', '#1e3a8a', rng);
      }
      ctx.strokeStyle = '#030305';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }

  paintGothicBorderAndLeadMask(ctx, W, H);
  ctx.restore();
  return canvas;
}

/**
 * WINDOW 3 (Right Rear — First Right Window): Video Editing & Cinema Mastery —
 * Illuminated Solar Magic-Lantern Prism Rays, Medieval Zoetrope Motion Wheel,
 * Celestial Hourglass of Time, and Triptych Narrative Chronicle Frames with Artisan Shears.
 */
function buildVideoWindowCanvas(): HTMLCanvasElement {
  const W = 512;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(5303);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  traceGothicArchPath(ctx, W, H, 16);
  ctx.clip();

  // Deep theatrical garnet, midnight indigo, and violet quarry backdrop
  paintDiamondQuarryBackdrop(ctx, W, H, rng, [
    ['#4c1d95', '#a78bfa', '#2e1065'],
    ['#991b1b', '#f87171', '#450a0a'],
    ['#1e3a8a', '#60a5fa', '#172554'],
  ]);

  const cx = W * 0.5;

  // 1. UPPER ARCH CROWN: Solar Magic-Lantern Eye projecting Prismatic Cinema Light Rays!
  const eyeY = H * 0.21;
  const rayCols: Array<[string, string, string]> = [
    ['#dc2626', '#fca5a5', '#7f1d1d'],
    ['#f59e0b', '#fef08a', '#b45309'],
    ['#eab308', '#fffbeb', '#a16207'],
    ['#10b981', '#6ee7b7', '#065f46'],
    ['#0284c7', '#7dd3fc', '#1e3a8a'],
  ];
  for (let i = 0; i < 5; i++) {
    const a0 = Math.PI * (0.16 + i * 0.136);
    const a1 = Math.PI * (0.16 + (i + 1) * 0.136);
    ctx.beginPath();
    ctx.moveTo(cx, eyeY);
    ctx.lineTo(cx + Math.cos(a0) * 320, eyeY + Math.sin(a0) * 320);
    ctx.lineTo(cx + Math.cos(a1) * 320, eyeY + Math.sin(a1) * 320);
    ctx.closePath();
    const rc = rayCols[i];
    fillAntiqueGlass(ctx, cx - 220, eyeY, 440, 260, rc[0], rc[1], rc[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }

  // Radiant Solar Projector Oculus Lens
  const oculusR = W * 0.16;
  ctx.beginPath();
  ctx.arc(cx, eyeY, oculusR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - oculusR, eyeY - oculusR, oculusR * 2, oculusR * 2, '#f59e0b', '#fffbeb', '#b45309', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, eyeY, oculusR * 0.48, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - oculusR * 0.5, eyeY - oculusR * 0.5, oculusR, oculusR, '#fef9c3', '#ffffff', '#f59e0b', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 5;
  ctx.stroke();

  // 2. CENTERPIECE MEDALLION: Medieval Zoetrope Motion Reel & Celestial Hourglass of Time
  const zCy = H * 0.51;
  const zR = W * 0.36;

  // Outer Zoetrope / Film Reel Ring with 8 illuminated frame perforations
  ctx.beginPath();
  ctx.arc(cx, zCy, zR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - zR, zCy - zR, zR * 2, zR * 2, '#d97706', '#fef08a', '#92400e', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 9;
  ctx.stroke();

  // 8 sequential kinetic frame cells around the zoetrope perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fx = cx + Math.cos(a) * zR * 0.74;
    const fy = zCy + Math.sin(a) * zR * 0.74;
    const fr = zR * 0.16;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    const fc = i % 2 === 0 ? ['#dc2626', '#fca5a5', '#7f1d1d'] : ['#0284c7', '#7dd3fc', '#1e3a8a'];
    fillAntiqueGlass(ctx, fx - fr, fy - fr, fr * 2, fr * 2, fc[0], fc[1], fc[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }

  // Deep midnight inner core housing the Golden Hourglass of Time & Motion
  const innerR = zR * 0.52;
  ctx.beginPath();
  ctx.arc(cx, zCy, innerR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - innerR, zCy - innerR, innerR * 2, innerR * 2, '#1e1b4b', '#6366f1', '#0f172a', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  // Celestial Golden Hourglass (symbol of timeline & temporal editing craft)
  const hgW = innerR * 0.62;
  const hgH = innerR * 0.76;
  ctx.beginPath();
  ctx.moveTo(cx - hgW, zCy - hgH);
  ctx.lineTo(cx + hgW, zCy - hgH);
  ctx.lineTo(cx + 8, zCy);
  ctx.lineTo(cx + hgW, zCy + hgH);
  ctx.lineTo(cx - hgW, zCy + hgH);
  ctx.lineTo(cx - 8, zCy);
  ctx.closePath();
  fillAntiqueGlass(ctx, cx - hgW, zCy - hgH, hgW * 2, hgH * 2, '#fbbf24', '#fffbeb', '#d97706', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // 3. LOWER REGISTER: Sequential Medieval Triptych Storyboard Frames (Dawn -> Sun -> Moon)
  const tripY = H * 0.74;
  const tripH = H * 0.17;
  const padX = W * 0.11;
  const gap = 14;
  const frameW = (W - padX * 2 - gap * 2) / 3;

  const frameThemes: Array<[string, string, string]> = [
    ['#0284c7', '#7dd3fc', '#1e3a8a'], // Dawn
    ['#f59e0b', '#fef08a', '#b45309'], // Radiant Sun
    ['#dc2626', '#f87171', '#7f1d1d'], // Dusk / Crimson Drama
  ];

  for (let i = 0; i < 3; i++) {
    const fx = padX + i * (frameW + gap);
    ctx.beginPath();
    ctx.moveTo(fx, tripY + tripH);
    ctx.lineTo(fx, tripY + 34);
    ctx.quadraticCurveTo(fx + frameW * 0.5, tripY - 12, fx + frameW, tripY + 34);
    ctx.lineTo(fx + frameW, tripY + tripH);
    ctx.closePath();
    const t = frameThemes[i];
    fillAntiqueGlass(ctx, fx, tripY, frameW, tripH, t[0], t[1], t[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Small celestial emblem inside each narrative frame showing passage of sequence
    const scx = fx + frameW * 0.5;
    const scy = tripY + tripH * 0.52;
    ctx.beginPath();
    ctx.arc(scx, scy, frameW * 0.23, 0, Math.PI * 2);
    fillAntiqueGlass(ctx, scx - 24, scy - 24, 48, 48, '#fef08a', '#ffffff', '#f59e0b', rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }

  paintGothicBorderAndLeadMask(ctx, W, H);
  ctx.restore();
  return canvas;
}

/**
 * WINDOW 4 (Right Front — Last Window): Contact & Communication —
 * Heraldic Messenger Dove carrying a Crimson Wax-Sealed Scroll,
 * Radiant Cathedral Beacon Star Waves, and 8-Point Mariner's Compass Rose.
 */
function buildContactWindowCanvas(): HTMLCanvasElement {
  const W = 512;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(5404);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  traceGothicArchPath(ctx, W, H, 16);
  ctx.clip();

  // Deep twilight celestial sapphire, turquoise, and indigo quarry backdrop
  paintDiamondQuarryBackdrop(ctx, W, H, rng, [
    ['#1d4ed8', '#60a5fa', '#1e3a8a'],
    ['#0369a1', '#38bdf8', '#0c4a6e'],
    ['#312e81', '#818cf8', '#1e1b4b'],
  ]);

  const cx = W * 0.5;

  // 1. UPPER ARCH CROWN: Cathedral Signal Beacon Star radiating Concentric Signal Wave Rings
  const bY = H * 0.22;
  for (let r = 3; r >= 1; r--) {
    const rad = W * (0.095 * r);
    ctx.beginPath();
    ctx.arc(cx, bY, rad, 0, Math.PI * 2);
    const col =
      r === 3
        ? ['#0284c7', '#7dd3fc', '#1e3a8a']
        : r === 2
          ? ['#f59e0b', '#fef08a', '#b45309']
          : ['#fef9c3', '#ffffff', '#fbbf24'];
    fillAntiqueGlass(ctx, cx - rad, bY - rad, rad * 2, rad * 2, col[0], col[1], col[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 6.5;
    ctx.stroke();
  }

  // 2. CENTERPIECE MEDALLION: Heraldic Messenger Dove Soaring with a Wax-Sealed Royal Scroll!
  const mCy = H * 0.51;
  const mR = W * 0.37;

  // Outer golden-amber aureole ring
  ctx.beginPath();
  ctx.arc(cx, mCy, mR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - mR, mCy - mR, mR * 2, mR * 2, '#f59e0b', '#fef08a', '#b45309', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 9;
  ctx.stroke();

  // Inner midnight sky sky-disc behind the dove
  const skyR = mR * 0.80;
  ctx.beginPath();
  ctx.arc(cx, mCy, skyR, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - skyR, mCy - skyR, skyR * 2, skyR * 2, '#1d4ed8', '#38bdf8', '#172554', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Stylized Medieval Heraldic Ivory-Gold Dove in graceful flight
  ctx.save();
  ctx.translate(cx, mCy - 18);
  // Sweeping upper wings
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(dir * 38, -68, dir * 108, -76, dir * 124, -22);
    ctx.bezierCurveTo(dir * 96, 12, dir * 48, 22, 0, 26);
    ctx.closePath();
    fillAntiqueGlass(ctx, -130, -80, 260, 120, '#fef3c7', '#ffffff', '#d97706', rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  // Dove body & fan tail
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.quadraticCurveTo(24, -18, 18, 28);
  ctx.lineTo(38, 72);
  ctx.lineTo(0, 56);
  ctx.lineTo(-38, 72);
  ctx.lineTo(-18, 28);
  ctx.quadraticCurveTo(-24, -18, 0, -48);
  ctx.closePath();
  fillAntiqueGlass(ctx, -40, -50, 80, 130, '#fffbeb', '#ffffff', '#eab308', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  // Illuminated Parchment Scroll held beneath the dove with glowing Crimson Wax Seal!
  const scY = mCy + skyR * 0.62;
  const scW = skyR * 0.95;
  const scH = 44;
  ctx.beginPath();
  ctx.roundRect(cx - scW * 0.5, scY - scH * 0.5, scW, scH, 16);
  fillAntiqueGlass(ctx, cx - scW * 0.5, scY - scH * 0.5, scW, scH, '#fde68a', '#fffbeb', '#d97706', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // Glowing Crimson Royal Wax Seal in the center of the scroll
  ctx.beginPath();
  ctx.arc(cx, scY, 24, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - 24, scY - 24, 48, 48, '#dc2626', '#fca5a5', '#7f1d1d', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // 3. LOWER REGISTER: 8-Point Medieval Mariner's Compass Rose (connection across every cardinal realm)
  const compY = H * 0.81;
  const compR = W * 0.30;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const isCardinal = i % 2 === 0;
    const tipR = isCardinal ? compR : compR * 0.72;
    ctx.save();
    ctx.translate(cx, compY);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tipR * 0.32, -tipR * 0.16);
    ctx.lineTo(tipR, 0);
    ctx.lineTo(tipR * 0.32, tipR * 0.16);
    ctx.closePath();
    const col = isCardinal ? ['#f59e0b', '#fef08a', '#b45309'] : ['#dc2626', '#f87171', '#7f1d1d'];
    fillAntiqueGlass(ctx, 0, -tipR * 0.2, tipR, tipR * 0.4, col[0], col[1], col[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(cx, compY, compR * 0.20, 0, Math.PI * 2);
  fillAntiqueGlass(ctx, cx - compR * 0.2, compY - compR * 0.2, compR * 0.4, compR * 0.4, '#38bdf8', '#e0f2fe', '#0284c7', rng);
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 5.5;
  ctx.stroke();

  paintGothicBorderAndLeadMask(ctx, W, H);
  ctx.restore();
  return canvas;
}

export interface AllegoricalSideWindowsPack {
  /** Individual high-res textures for the 4 side windows: [0]=Design, [1]=Engineering, [2]=Video, [3]=Contact */
  windows: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
  /** Combined 2x2 texture atlas for analytical floor & wall caustic projection across all 4 side windows */
  atlas: THREE.CanvasTexture;
}

function wrapCanvasTex(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates all 4 bespoke medieval allegorical stained-glass side window textures
 * plus a unified 2x2 atlas so floor & wall caustics match each individual window's exact symbolism:
 *   0 (Left Rear)  : Graphic Design (Da Vinci Vitruvian sacred geometry & golden palette)
 *   1 (Left Front) : Programming & Engineering (Interlocking cathedral clockwork gears & astrolabe)
 *   2 (Right Rear) : Video Editing & Motion (Magic-lantern prism rays, zoetrope wheel & hourglass)
 *   3 (Right Front): Communication & Contact (Heraldic messenger dove, wax-sealed scroll & compass rose)
 */
export function createAllegoricalSideWindowTextures(
  maxAnisotropy = 4
): AllegoricalSideWindowsPack {
  const cDesign = buildDesignWindowCanvas();
  const cEngineering = buildEngineeringWindowCanvas();
  const cVideo = buildVideoWindowCanvas();
  const cContact = buildContactWindowCanvas();

  // Build 2x2 atlas (1024 x 2560 -> scaled cleanly to 1024 x 2048 for fast WebGL mipmaps)
  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = 1024;
  atlasCanvas.height = 2048;
  const aCtx = atlasCanvas.getContext('2d')!;
  aCtx.clearRect(0, 0, 1024, 2048);

  // Canvas 2D Y=0 is top, which maps to WebGL UV v=1 (top half of atlas -> row 0 = v in [0.5..1.0])
  // Quadrant mapping matched directly in shaders.ts:
  // idx 1 (Design):      u in [0.0..0.5], v in [0.5..1.0] -> canvas (0, 0)
  // idx 2 (Engineering): u in [0.5..1.0], v in [0.5..1.0] -> canvas (512, 0)
  // idx 3 (Video):       u in [0.0..0.5], v in [0.0..0.5] -> canvas (0, 1024)
  // idx 4 (Contact):     u in [0.5..1.0], v in [0.0..0.5] -> canvas (512, 1024)
  aCtx.drawImage(cDesign, 0, 0, 512, 1024);
  aCtx.drawImage(cEngineering, 512, 0, 512, 1024);
  aCtx.drawImage(cVideo, 0, 1024, 512, 1024);
  aCtx.drawImage(cContact, 512, 1024, 512, 1024);

  return {
    windows: [
      wrapCanvasTex(cDesign, maxAnisotropy),
      wrapCanvasTex(cEngineering, maxAnisotropy),
      wrapCanvasTex(cVideo, maxAnisotropy),
      wrapCanvasTex(cContact, maxAnisotropy),
    ],
    atlas: wrapCanvasTex(atlasCanvas, maxAnisotropy),
  };
}
