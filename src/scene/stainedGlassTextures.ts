import * as THREE from 'three';

/**
 * Deterministic PRNG so procedural antique glass bubbles, ripples,
 * and stone tile variations look authentic and repeatable.
 */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Paints hand-blown antique cathedral glass mottling (subtle luminance ripples,
 * streaks, and fine seed bubbles) inside the currently clipped path.
 */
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

  // Subtle translucent organic mottling swirls + hand-blown crown-glass streaks
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 5; i++) {
    const cx = x + rng() * w;
    const cy = y + rng() * h;
    const r = (0.16 + rng() * 0.36) * Math.max(w, h);
    const mGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    if (i % 2 === 0) {
      mGrad.addColorStop(0, 'rgba(255, 250, 228, 0.24)');
      mGrad.addColorStop(1, 'rgba(255, 250, 228, 0.0)');
    } else {
      mGrad.addColorStop(0, 'rgba(8, 10, 24, 0.30)');
      mGrad.addColorStop(1, 'rgba(8, 10, 24, 0.0)');
    }
    ctx.fillStyle = mGrad;
    ctx.fillRect(x, y, w, h);
  }
  // Subtle cathedral glass draw-lines / reamy waves
  ctx.strokeStyle = 'rgba(255, 252, 238, 0.14)';
  ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.045);
  for (let s = 0; s < 2; s++) {
    const sy = y + (0.25 + rng() * 0.5) * h;
    ctx.beginPath();
    ctx.moveTo(x, sy);
    ctx.quadraticCurveTo(x + w * 0.5, sy + (rng() - 0.5) * h * 0.35, x + w, sy + (rng() - 0.5) * h * 0.25);
    ctx.stroke();
  }
  // Authentic aged medieval lead-edge patina shadow inside each glass piece
  ctx.strokeStyle = 'rgba(6, 5, 10, 0.34)';
  ctx.lineWidth = Math.max(2.5, Math.min(w, h) * 0.10);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the pointed Gothic arch outline path matching optics.ts `isInsideWindowArch(..., 'gothic')`.
 */
function traceGothicArchPath(ctx: CanvasRenderingContext2D, w: number, h: number, pad = 0) {
  const springY = h * 0.36; // v = 0.64 from bottom -> y = 0.36 from top
  const left = pad;
  const right = w - pad;
  const bottom = h - pad;
  const span = right - left;

  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, springY);

  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 at left jamb -> 1 at apex
    const dx = 1.0 - t;
    const maxY = Math.sqrt(
      Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx))
    );
    const gothicBound = Math.max(0, 1.0 - Math.pow(dx, 1.55));
    const ny = maxY * 0.35 + gothicBound * 0.65;
    const px = left + t * (span * 0.5);
    const py = springY - ny * (springY - pad);
    ctx.lineTo(px, py);
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps; // 0 at apex -> 1 at right jamb
    const dx = t;
    const maxY = Math.sqrt(
      Math.max(0, 1.0 - Math.pow((dx + 0.35) / 1.35, 2) + Math.pow(0.35 / 1.35, 2) * (1.0 - dx))
    );
    const gothicBound = Math.max(0, 1.0 - Math.pow(dx, 1.55));
    const ny = maxY * 0.35 + gothicBound * 0.65;
    const px = left + (span * 0.5) + t * (span * 0.5);
    const py = springY - ny * (springY - pad);
    ctx.lineTo(px, py);
  }

  ctx.lineTo(right, bottom);
  ctx.closePath();
}

/**
 * Generates the monumental Cathedral Gothic Stained Glass texture (inspired by Ref Image 2):
 * - Pointed Gothic arch crown with a 12-petal sapphire/ruby/gold Rose Medallion
 * - Twin flanking floral quatrefoils
 * - 4 vertical Gothic lancet bays with ogee trefoil heads, diamond quarry lattices,
 *   luminous amber/gold heart, ruby quatrefoil medallions, and emerald/sapphire flanks.
 *
 * Alpha channel encodes glass transmittance (1.0 = luminous stained glass, 0.0 = opaque stone/lead came).
 */
export function createCathedralGlassTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const W = 1024;
  const H = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(1347);

  // Clear to fully opaque black with alpha=0 (stone tracery / lead mask)
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  traceGothicArchPath(ctx, W, H, 18);
  ctx.clip();

  // Deep obsidian backing for stone tracery spaces (alpha 0 so tracery blocks light!)
  // We paint luminous stained-glass regions with alpha = 1, then paint lead cames using destination-out + dark fill.

  // --- 1. FOUR VERTICAL GOTHIC LANCET BAYS (y = 0.345*H to 0.985*H) ---
  const lancetTop = H * 0.355;
  const lancetBottom = H * 0.975;
  const lancetH = lancetBottom - lancetTop;
  const marginX = W * 0.055;
  const innerW = W - marginX * 2;
  const mullionGap = 20;
  const bayW = (innerW - mullionGap * 3) / 4;

  const palettes = [
    // Outer left: Sapphire, turquoise, emerald, crimson quatrefoil
    {
      top: ['#1D4ED8', '#38BDF8', '#1E3A8A'],
      upper: ['#0284C7', '#38BDF8', '#1E3A8A'],
      mid: ['#059669', '#34D399', '#065F46'],
      rosette: ['#DC2626', '#F87171', '#991B1B'],
      mandorla: ['#EAB308', '#FEF08A', '#B45309'],
      lower: ['#1D4ED8', '#60A5FA', '#172554'],
    },
    // Center left: Incandescent solar amber, honey gold, fiery crimson
    {
      top: ['#06B6D4', '#A5F3FC', '#0E7490'],
      upper: ['#F59E0B', '#FEF08A', '#B45309'],
      mid: ['#FBBF24', '#FFFBEB', '#D97706'],
      rosette: ['#DC2626', '#FB7185', '#991B1B'],
      mandorla: ['#F59E0B', '#FEF9C3', '#C2410C'],
      lower: ['#B91C1C', '#F87171', '#7F1D1D'],
    },
    // Center right: Incandescent solar amber, warm gold, garnet crimson
    {
      top: ['#06B6D4', '#A5F3FC', '#0E7490'],
      upper: ['#F59E0B', '#FEF08A', '#B45309'],
      mid: ['#FBBF24', '#FFFBEB', '#D97706'],
      rosette: ['#DC2626', '#FB7185', '#991B1B'],
      mandorla: ['#F59E0B', '#FEF9C3', '#C2410C'],
      lower: ['#B91C1C', '#F87171', '#7F1D1D'],
    },
    // Outer right: Sapphire, cobalt, emerald, ruby quatrefoil
    {
      top: ['#1D4ED8', '#38BDF8', '#1E3A8A'],
      upper: ['#0284C7', '#38BDF8', '#1E3A8A'],
      mid: ['#059669', '#34D399', '#065F46'],
      rosette: ['#DC2626', '#F87171', '#991B1B'],
      mandorla: ['#EAB308', '#FEF08A', '#B45309'],
      lower: ['#1D4ED8', '#60A5FA', '#172554'],
    },
  ];

  for (let b = 0; b < 4; b++) {
    const bx = marginX + b * (bayW + mullionGap);
    const pal = palettes[b];
    const isInner = b === 1 || b === 2;

    // Lancet pointed trefoil arch path
    ctx.save();
    ctx.beginPath();
    const headH = bayW * 0.62;
    ctx.moveTo(bx, lancetBottom);
    ctx.lineTo(bx, lancetTop + headH);
    ctx.quadraticCurveTo(bx, lancetTop + headH * 0.25, bx + bayW * 0.5, lancetTop);
    ctx.quadraticCurveTo(bx + bayW, lancetTop + headH * 0.25, bx + bayW, lancetTop + headH);
    ctx.lineTo(bx + bayW, lancetBottom);
    ctx.closePath();
    ctx.clip();

    // Base vertical luminous glass wash
    const baseGrad = ctx.createLinearGradient(bx, lancetTop, bx, lancetBottom);
    if (isInner) {
      baseGrad.addColorStop(0.0, '#67E8F9');
      baseGrad.addColorStop(0.22, '#FEF08A');
      baseGrad.addColorStop(0.45, '#F59E0B');
      baseGrad.addColorStop(0.72, '#EA580C');
      baseGrad.addColorStop(1.0, '#991B1B');
    } else {
      baseGrad.addColorStop(0.0, '#2563EB');
      baseGrad.addColorStop(0.28, '#0284C7');
      baseGrad.addColorStop(0.55, '#059669');
      baseGrad.addColorStop(0.80, '#1D4ED8');
      baseGrad.addColorStop(1.0, '#1E1B4B');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(bx, lancetTop, bayW, lancetH);

    // Diamond quarry stained-glass panes with varied jewel tones
    const cols = 4;
    const rows = 14;
    const cellW = bayW / cols;
    const cellH = lancetH / rows;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const cx = bx + c * cellW;
        const cy = lancetTop + r * cellH;
        const vNorm = r / rows;

        ctx.beginPath();
        ctx.moveTo(cx, cy - cellH * 0.5);
        ctx.lineTo(cx + cellW * 0.5, cy);
        ctx.lineTo(cx, cy + cellH * 0.5);
        ctx.lineTo(cx - cellW * 0.5, cy);
        ctx.closePath();

        let colorSet = pal.upper;
        if (vNorm < 0.16) {
          colorSet = (r + c) % 3 === 0 ? ['#DC2626', '#FCA5A5', '#991B1B'] : pal.top;
        } else if (vNorm < 0.48) {
          colorSet = isInner
            ? (r + c) % 2 === 0
              ? ['#FBBF24', '#FFFDE7', '#D97706']
              : ['#F59E0B', '#FEF08A', '#B45309']
            : (r + c) % 2 === 0
              ? ['#0EA5E9', '#7DD3FC', '#0369A1']
              : ['#2563EB', '#60A5FA', '#1E3A8A'];
        } else if (vNorm < 0.78) {
          colorSet = (r + c) % 2 === 0 ? pal.mid : pal.mandorla;
        } else {
          colorSet = pal.lower;
        }

        fillAntiqueGlass(
          ctx,
          cx - cellW * 0.5,
          cy - cellH * 0.5,
          cellW,
          cellH,
          colorSet[0],
          colorSet[1],
          colorSet[2],
          rng
        );

        // Dark lead came around every diamond pane
        ctx.strokeStyle = '#050508';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
    }

    // Upper Trefoil Finial Jewel Medallion inside lancet arch head
    const finialY = lancetTop + headH * 0.56;
    ctx.beginPath();
    ctx.arc(bx + bayW * 0.5, finialY, bayW * 0.19, 0, Math.PI * 2);
    fillAntiqueGlass(
      ctx,
      bx + bayW * 0.3,
      finialY - bayW * 0.2,
      bayW * 0.4,
      bayW * 0.4,
      isInner ? '#A21CAF' : '#DC2626',
      isInner ? '#F0ABFC' : '#FCA5A5',
      isInner ? '#581C87' : '#7F1D1D',
      rng
    );
    ctx.strokeStyle = '#040406';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Central Gothic Ruby Quatrefoil Medallion in lower-middle tier (signature motif of Ref 2)
    const medCx = bx + bayW * 0.5;
    const medCy = lancetTop + lancetH * 0.68;
    const medR = bayW * 0.42;

    // Golden pointed mandorla aura around the ruby quatrefoil
    ctx.beginPath();
    ctx.moveTo(medCx, medCy - medR * 1.45);
    ctx.quadraticCurveTo(medCx + medR * 1.15, medCy, medCx, medCy + medR * 1.45);
    ctx.quadraticCurveTo(medCx - medR * 1.15, medCy, medCx, medCy - medR * 1.45);
    ctx.closePath();
    fillAntiqueGlass(
      ctx,
      medCx - medR,
      medCy - medR * 1.4,
      medR * 2,
      medR * 2.8,
      '#F59E0B',
      '#FEF08A',
      '#B45309',
      rng
    );
    ctx.strokeStyle = '#040406';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Four lush crimson ruby petals
    for (let p = 0; p < 4; p++) {
      const ang = (p * Math.PI) / 2;
      ctx.save();
      ctx.translate(medCx, medCy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(medR * 0.45, -medR * 0.35, medR * 0.95, -medR * 0.18, medR * 0.88, 0);
      ctx.bezierCurveTo(medR * 0.95, medR * 0.18, medR * 0.45, medR * 0.35, 0, 0);
      ctx.closePath();
      fillAntiqueGlass(
        ctx,
        0,
        -medR * 0.35,
        medR * 0.95,
        medR * 0.7,
        '#DC2626',
        '#F87171',
        '#7F1D1D',
        rng
      );
      ctx.strokeStyle = '#040406';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }

    // Golden boss center of quatrefoil
    ctx.beginPath();
    ctx.arc(medCx, medCy, medR * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047';
    ctx.fill();
    ctx.strokeStyle = '#040406';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Ornamental sill frieze at very bottom of lancet
    const friezeY = lancetBottom - 44;
    ctx.fillStyle = '#040406';
    ctx.fillRect(bx, friezeY - 5, bayW, 10);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.rect(bx + k * (bayW / 4) + 3, friezeY + 5, bayW / 4 - 6, 32);
      fillAntiqueGlass(
        ctx,
        bx + k * (bayW / 4),
        friezeY,
        bayW / 4,
        36,
        isInner ? '#F59E0B' : '#2563EB',
        isInner ? '#FEF08A' : '#93C5FD',
        isInner ? '#92400E' : '#1E3A8A',
        rng
      );
      ctx.strokeStyle = '#040406';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Horizontal iron saddle bars / transoms (signature cathedral structure)
    const transoms = [0.24, 0.50, 0.77];
    ctx.fillStyle = '#030305';
    for (const tr of transoms) {
      const ty = lancetTop + lancetH * tr;
      ctx.fillRect(bx, ty - 7, bayW, 14);
    }

    // Border lead outline of lancet
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(bx, lancetBottom);
    ctx.lineTo(bx, lancetTop + headH);
    ctx.quadraticCurveTo(bx, lancetTop + headH * 0.25, bx + bayW * 0.5, lancetTop);
    ctx.quadraticCurveTo(bx + bayW, lancetTop + headH * 0.25, bx + bayW, lancetTop + headH);
    ctx.lineTo(bx + bayW, lancetBottom);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  // --- 2. GRAND UPPER GOTHIC ROSE MEDALLION (cx = 0.5*W, cy = 0.175*H) ---
  const roseCx = W * 0.5;
  const roseCy = H * 0.175;
  const roseR = W * 0.185;

  // Outer crimson ring of rose
  ctx.save();
  ctx.beginPath();
  ctx.arc(roseCx, roseCy, roseR, 0, Math.PI * 2);
  fillAntiqueGlass(
    ctx,
    roseCx - roseR,
    roseCy - roseR,
    roseR * 2,
    roseR * 2,
    '#DC2626',
    '#FB7185',
    '#7F1D1D',
    rng
  );
  ctx.strokeStyle = '#030305';
  ctx.lineWidth = 10;
  ctx.stroke();

  // 12 Radiating Sapphire & Cyan Petals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(roseCx, roseCy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(roseR * 0.15, 0);
    ctx.bezierCurveTo(roseR * 0.42, -roseR * 0.21, roseR * 0.85, -roseR * 0.16, roseR * 0.90, 0);
    ctx.bezierCurveTo(roseR * 0.85, roseR * 0.16, roseR * 0.42, roseR * 0.21, roseR * 0.15, 0);
    ctx.closePath();
    const isAlt = i % 2 === 0;
    fillAntiqueGlass(
      ctx,
      roseR * 0.15,
      -roseR * 0.22,
      roseR * 0.78,
      roseR * 0.44,
      isAlt ? '#2563EB' : '#0EA5E9',
      isAlt ? '#93C5FD' : '#BAE6FD',
      isAlt ? '#1E3A8A' : '#0369A1',
      rng
    );
    ctx.strokeStyle = '#040406';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }

  // Inner 12-petal Golden Solar Core
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    ctx.save();
    ctx.translate(roseCx, roseCy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(roseR * 0.18, -roseR * 0.1, roseR * 0.42, -roseR * 0.08, roseR * 0.46, 0);
    ctx.bezierCurveTo(roseR * 0.42, roseR * 0.08, roseR * 0.18, roseR * 0.1, 0, 0);
    ctx.closePath();
    fillAntiqueGlass(
      ctx,
      0,
      -roseR * 0.1,
      roseR * 0.46,
      roseR * 0.2,
      '#F59E0B',
      '#FEF9C3',
      '#B45309',
      rng
    );
    ctx.strokeStyle = '#040406';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Radiant center boss
  ctx.beginPath();
  ctx.arc(roseCx, roseCy, roseR * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();
  ctx.strokeStyle = '#040406';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  // --- 3. TWIN FLANKING QUATREFOIL MEDALLIONS & TRACERY SPANDRELS ---
  const sideQuats = [
    { cx: W * 0.26, cy: H * 0.295, r: W * 0.095 },
    { cx: W * 0.74, cy: H * 0.295, r: W * 0.095 },
  ];
  for (const q of sideQuats) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(q.cx, q.cy, q.r, 0, Math.PI * 2);
    fillAntiqueGlass(
      ctx,
      q.cx - q.r,
      q.cy - q.r,
      q.r * 2,
      q.r * 2,
      '#1E3A8A',
      '#3B82F6',
      '#172554',
      rng
    );
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 8;
    ctx.stroke();

    for (let p = 0; p < 4; p++) {
      const ang = (p * Math.PI) / 2;
      ctx.save();
      ctx.translate(q.cx, q.cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(q.r * 0.35, -q.r * 0.32, q.r * 0.88, -q.r * 0.2, q.r * 0.9, 0);
      ctx.bezierCurveTo(q.r * 0.88, q.r * 0.2, q.r * 0.35, q.r * 0.32, 0, 0);
      ctx.closePath();
      fillAntiqueGlass(
        ctx,
        0,
        -q.r * 0.35,
        q.r * 0.9,
        q.r * 0.7,
        '#0EA5E9',
        '#BAE6FD',
        '#1D4ED8',
        rng
      );
      ctx.strokeStyle = '#030305';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(q.cx, q.cy, q.r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Center & flank gothic spandrel jewel triangles between rose and lancets
  const spandrels: Array<{ pts: [number, number][]; cols: [string, string, string] }> = [
    {
      pts: [
        [W * 0.455, H * 0.295],
        [W * 0.545, H * 0.295],
        [W * 0.50, H * 0.348],
      ],
      cols: ['#DC2626', '#FCA5A5', '#7F1D1D'],
    },
    {
      pts: [
        [W * 0.145, H * 0.24],
        [W * 0.285, H * 0.165],
        [W * 0.265, H * 0.235],
      ],
      cols: ['#06B6D4', '#A5F3FC', '#1D4ED8'],
    },
    {
      pts: [
        [W * 0.855, H * 0.24],
        [W * 0.715, H * 0.165],
        [W * 0.735, H * 0.235],
      ],
      cols: ['#06B6D4', '#A5F3FC', '#1D4ED8'],
    },
    {
      pts: [
        [W * 0.405, H * 0.305],
        [W * 0.432, H * 0.345],
        [W * 0.382, H * 0.345],
      ],
      cols: ['#2563EB', '#93C5FD', '#1E3A8A'],
    },
    {
      pts: [
        [W * 0.595, H * 0.305],
        [W * 0.618, H * 0.345],
        [W * 0.568, H * 0.345],
      ],
      cols: ['#2563EB', '#93C5FD', '#1E3A8A'],
    },
  ];
  for (const sp of spandrels) {
    ctx.beginPath();
    ctx.moveTo(sp.pts[0][0], sp.pts[0][1]);
    ctx.lineTo(sp.pts[1][0], sp.pts[1][1]);
    ctx.lineTo(sp.pts[2][0], sp.pts[2][1]);
    ctx.closePath();
    fillAntiqueGlass(ctx, W * 0.14, H * 0.16, W * 0.72, H * 0.2, sp.cols[0], sp.cols[1], sp.cols[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  // Fine antique glass sparkle seeds across illuminated pixels
  ctx.globalCompositeOperation = 'source-atop';
  for (let s = 0; s < 900; s++) {
    const sx = rng() * W;
    const sy = rng() * H;
    const sr = 0.7 + rng() * 1.9;
    ctx.fillStyle = `rgba(255, 252, 235, ${0.08 + rng() * 0.18})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Convert near-black lead pixels into alpha = 0 transmittance mask so lead bars block refracted light cleanly
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0) {
      const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      if (lum < 22) {
        d[i + 3] = 0;
      } else {
        // Boost jewel saturation subtly for crisp optical transmission
        d[i + 3] = Math.min(255, Math.round(Math.min(1, (lum - 20) / 38) * 255));
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the Geometric Star-Rosette Stained Glass texture (inspired by Ref Image 1):
 * - Arched lunette fanlight crown in cerulean blue, emerald, ruby, ivory, and amber
 * - Twin tall lattice panels filled with alternating 8-pointed golden amber stars,
 *   8-pointed cobalt blue star rosettes, and crimson ruby circular hubs.
 */
export function createRosetteGlassTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const W = 1024;
  const H = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(2029);

  ctx.clearRect(0, 0, W, H);

  const padX = 44;
  const topY = 36;
  const crownBottomY = H * 0.22;
  const panelTopY = H * 0.255;
  const panelBottomY = H * 0.965;

  // --- 1. ARCHED FANLIGHT CROWN (like Ref Image 1 top section) ---
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(padX, crownBottomY);
  ctx.quadraticCurveTo(W * 0.5, topY - 40, W - padX, crownBottomY);
  ctx.closePath();
  ctx.clip();

  // 4 scalloped lunette arches across crown
  const lunetteCount = 4;
  const spanW = W - padX * 2;
  const lunW = spanW / lunetteCount;

  // Upper mosaic triangles above the 4 lunettes
  const upperTints: [string, string, string][] = [
    ['#059669', '#34D399', '#065F46'],
    ['#DC2626', '#F87171', '#991B1B'],
    ['#F59E0B', '#FEF08A', '#B45309'],
    ['#E2E8F0', '#FFFFFF', '#94A3B8'],
  ];
  for (let i = 0; i < lunetteCount; i++) {
    const lx = padX + i * lunW;
    ctx.beginPath();
    ctx.rect(lx, topY, lunW, crownBottomY - topY);
    const col = upperTints[i];
    fillAntiqueGlass(ctx, lx, topY, lunW, crownBottomY - topY, col[0], col[1], col[2], rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 10;
    ctx.stroke();
  }

  // Lower 4 glowing cerulean/sapphire arched lunettes
  for (let i = 0; i < lunetteCount; i++) {
    const lx = padX + i * lunW;
    ctx.beginPath();
    ctx.moveTo(lx, crownBottomY);
    ctx.quadraticCurveTo(lx + lunW * 0.5, crownBottomY - 190, lx + lunW, crownBottomY);
    ctx.closePath();
    const isLighter = i === 2 || i === 3;
    fillAntiqueGlass(
      ctx,
      lx,
      crownBottomY - 170,
      lunW,
      170,
      isLighter ? '#0284C7' : '#1D4ED8',
      isLighter ? '#7DD3FC' : '#60A5FA',
      '#1E3A8A',
      rng
    );
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 11;
    ctx.stroke();
  }
  ctx.restore();

  // --- 2. TWIN GEOMETRIC STAR-ROSETTE PANELS ---
  const centerGap = 36;
  const panelW = (spanW - centerGap) / 2;
  const panelH = panelBottomY - panelTopY;

  for (let p = 0; p < 2; p++) {
    const px = padX + p * (panelW + centerGap);

    ctx.save();
    ctx.beginPath();
    ctx.rect(px, panelTopY, panelW, panelH);
    ctx.clip();

    // Dark lattice backing
    ctx.fillStyle = '#030305';
    ctx.fillRect(px, panelTopY, panelW, panelH);

    const cols = 3;
    const rows = 6;
    const tileW = panelW / cols;
    const tileH = panelH / rows;
    const rOuter = Math.min(tileW, tileH) * 0.47;

    // First pass: crimson ruby bridge hubs at every tile corner
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const cx = px + c * tileW;
        const cy = panelTopY + r * tileH;
        const hubR = rOuter * 0.46;

        ctx.beginPath();
        ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
        fillAntiqueGlass(
          ctx,
          cx - hubR,
          cy - hubR,
          hubR * 2,
          hubR * 2,
          '#DC2626',
          '#F87171',
          '#991B1B',
          rng
        );
        ctx.strokeStyle = '#030305';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Cross spokes inside ruby medallion
        ctx.beginPath();
        ctx.moveTo(cx - hubR, cy);
        ctx.lineTo(cx + hubR, cy);
        ctx.moveTo(cx, cy - hubR);
        ctx.lineTo(cx, cy + hubR);
        ctx.strokeStyle = '#030305';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    // Second pass: alternating 8-pointed Gold Star Rosettes & Cobalt Blue Star Rosettes
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = px + (c + 0.5) * tileW;
        const cy = panelTopY + (r + 0.5) * tileH;
        const isGold = (r + c + p) % 2 === 0;

        // 8 individual jewel petals radiating around the star hub
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a);

          ctx.beginPath();
          ctx.moveTo(rOuter * 0.16, 0);
          ctx.lineTo(rOuter * 0.62, -rOuter * 0.24);
          ctx.lineTo(rOuter * 1.02, 0);
          ctx.lineTo(rOuter * 0.62, rOuter * 0.24);
          ctx.closePath();

          if (isGold) {
            fillAntiqueGlass(
              ctx,
              0,
              -rOuter * 0.25,
              rOuter,
              rOuter * 0.5,
              '#F59E0B',
              '#FEF08A',
              '#D97706',
              rng
            );
          } else {
            fillAntiqueGlass(
              ctx,
              0,
              -rOuter * 0.25,
              rOuter,
              rOuter * 0.5,
              '#1D4ED8',
              '#38BDF8',
              '#1E3A8A',
              rng
            );
          }
          ctx.strokeStyle = '#030305';
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.restore();
        }

        // Small glowing center octagon of each star
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter * 0.22, 0, Math.PI * 2);
        fillAntiqueGlass(
          ctx,
          cx - rOuter * 0.22,
          cy - rOuter * 0.22,
          rOuter * 0.44,
          rOuter * 0.44,
          isGold ? '#FEF08A' : '#38BDF8',
          '#FFFFFF',
          isGold ? '#F59E0B' : '#1D4ED8',
          rng
        );
        ctx.strokeStyle = '#030305';
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }
    }

    // Crisp outer frame
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 12;
    ctx.strokeRect(px, panelTopY, panelW, panelH);
    ctx.restore();
  }

  // Convert black leadwork into alpha = 0 so light cuts cleanly through only colored panes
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tall slender Gothic Lancet stained-glass window texture for the cloister side walls.
 */
export function createSideLancetTexture(
  variant: 'gothic' | 'rosette',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const W = 512;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(variant === 'gothic' ? 4091 : 7713);

  ctx.clearRect(0, 0, W, H);

  ctx.save();
  traceGothicArchPath(ctx, W, H, 16);
  ctx.clip();

  if (variant === 'rosette') {
    // Tall geometric star-rosette lancet (Ref 1 language on dark side walls)
    const padX = 26;
    const innerW = W - padX * 2;
    const cols = 2;
    const rows = 6;
    const tileW = innerW / cols;
    const tileH = (H - 180) / rows;
    const startY = 150;
    const rOuter = Math.min(tileW, tileH) * 0.48;

    // Top pointed arch cerulean-emerald fanlight
    ctx.beginPath();
    ctx.rect(0, 0, W, startY);
    fillAntiqueGlass(ctx, 0, 0, W, startY, '#0284C7', '#7DD3FC', '#1E3A8A', rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Central crown ruby star
    ctx.beginPath();
    ctx.arc(W * 0.5, 95, 42, 0, Math.PI * 2);
    fillAntiqueGlass(ctx, W * 0.5 - 42, 53, 84, 84, '#F59E0B', '#FEF08A', '#DC2626', rng);
    ctx.strokeStyle = '#030305';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Crimson corner hubs
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const cx = padX + c * tileW;
        const cy = startY + r * tileH;
        const hr = rOuter * 0.44;
        ctx.beginPath();
        ctx.arc(cx, cy, hr, 0, Math.PI * 2);
        fillAntiqueGlass(ctx, cx - hr, cy - hr, hr * 2, hr * 2, '#DC2626', '#F87171', '#991B1B', rng);
        ctx.strokeStyle = '#030305';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }

    // Alternating gold & cobalt 8-point star rosettes
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = padX + (c + 0.5) * tileW;
        const cy = startY + (r + 0.5) * tileH;
        const isGold = (r + c) % 2 === 0;
        for (let k = 0; k < 8; k++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((k / 8) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(rOuter * 0.14, 0);
          ctx.lineTo(rOuter * 0.62, -rOuter * 0.25);
          ctx.lineTo(rOuter * 1.0, 0);
          ctx.lineTo(rOuter * 0.62, rOuter * 0.25);
          ctx.closePath();
          fillAntiqueGlass(
            ctx,
            0,
            -rOuter * 0.25,
            rOuter,
            rOuter * 0.5,
            isGold ? '#F59E0B' : '#1D4ED8',
            isGold ? '#FEF08A' : '#38BDF8',
            isGold ? '#B45309' : '#1E3A8A',
            rng
          );
          ctx.strokeStyle = '#030305';
          ctx.lineWidth = 4.5;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  } else {
    // Gothic Cathedral side lancet with rose head & 3 vertical medallions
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
        const isWarm = (r + c) % 3 === 0;
        const isEmerald = (r + c) % 3 === 1;
        fillAntiqueGlass(
          ctx,
          cx - cellW * 0.5,
          cy - cellH * 0.5,
          cellW,
          cellH,
          isWarm ? '#F59E0B' : isEmerald ? '#059669' : '#1D4ED8',
          isWarm ? '#FEF08A' : isEmerald ? '#34D399' : '#60A5FA',
          isWarm ? '#B45309' : isEmerald ? '#065F46' : '#1E3A8A',
          rng
        );
        ctx.strokeStyle = '#030305';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    // 3 stacked Gothic medallions down the center axis
    const medYs = [H * 0.25, H * 0.52, H * 0.78];
    const medCols: [string, string, string][] = [
      ['#DC2626', '#FCA5A5', '#991B1B'],
      ['#F59E0B', '#FEF9C3', '#B45309'],
      ['#2563EB', '#93C5FD', '#1E3A8A'],
    ];
    medYs.forEach((my, idx) => {
      const mr = W * 0.30;
      ctx.beginPath();
      ctx.arc(W * 0.5, my, mr, 0, Math.PI * 2);
      fillAntiqueGlass(
        ctx,
        W * 0.5 - mr,
        my - mr,
        mr * 2,
        mr * 2,
        medCols[idx][0],
        medCols[idx][1],
        medCols[idx][2],
        rng
      );
      ctx.strokeStyle = '#030305';
      ctx.lineWidth = 8;
      ctx.stroke();

      for (let p = 0; p < 6; p++) {
        ctx.save();
        ctx.translate(W * 0.5, my);
        ctx.rotate((p / 6) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(mr * 0.3, -mr * 0.25, mr * 0.75, -mr * 0.16, mr * 0.85, 0);
        ctx.bezierCurveTo(mr * 0.75, mr * 0.16, mr * 0.3, mr * 0.25, 0, 0);
        ctx.closePath();
        const innerC = idx === 1 ? ['#DC2626', '#F87171', '#991B1B'] : ['#FBBF24', '#FEF08A', '#B45309'];
        fillAntiqueGlass(ctx, 0, -mr * 0.25, mr * 0.85, mr * 0.5, innerC[0], innerC[1], innerC[2], rng);
        ctx.strokeStyle = '#030305';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
    });

    // Horizontal iron saddle bars
    ctx.fillStyle = '#030305';
    for (const f of [0.36, 0.65, 0.89]) {
      ctx.fillRect(0, H * f - 6, W, 12);
    }
  }

  ctx.restore();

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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless tileable dark mosaic/cobble stone floor maps (inspired by Ref Image 1's
 * tactile dark tiled stone floor that breaks up projected stained-glass caustics into crisp sparkling tiles).
 */
export function createStoneTileMaps(maxAnisotropy = 4): {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const S = 512;
  const tiles = 8;
  const tileSize = S / tiles;
  const rng = createRng(9123);

  // 1. Albedo & micro-grain canvas
  const albCanvas = document.createElement('canvas');
  albCanvas.width = S;
  albCanvas.height = S;
  const aCtx = albCanvas.getContext('2d')!;

  // 2. Height canvas (converted to tangent-space normal map)
  const hData = new Float32Array(S * S);

  aCtx.fillStyle = '#07070a';
  aCtx.fillRect(0, 0, S, S);

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const shade = 20 + Math.floor(rng() * 14);
      const warmShift = Math.floor((rng() - 0.5) * 4);
      const x0 = tx * tileSize;
      const y0 = ty * tileSize;
      const grout = 3.5;

      // Subtle bevelled stone tile tone
      aCtx.fillStyle = `rgb(${shade + warmShift}, ${shade}, ${shade + 3})`;
      aCtx.fillRect(x0 + grout * 0.5, y0 + grout * 0.5, tileSize - grout, tileSize - grout);

      // Stone surface speckle micro-texture
      for (let k = 0; k < 28; k++) {
        const sx = x0 + grout + rng() * (tileSize - grout * 2);
        const sy = y0 + grout + rng() * (tileSize - grout * 2);
        const delta = rng() > 0.5 ? 10 : -7;
        const v = Math.max(6, Math.min(48, shade + delta));
        aCtx.fillStyle = `rgba(${v}, ${v}, ${v + 2}, 0.45)`;
        aCtx.fillRect(sx, sy, 2 + rng() * 3, 2 + rng() * 3);
      }

      // Write height field for beveled stone tile + subtle crown curvature
      const tileHeightJitter = (rng() - 0.5) * 0.14;
      for (let py = 0; py < tileSize; py++) {
        for (let px = 0; px < tileSize; px++) {
          const gx = Math.floor(x0 + px) % S;
          const gy = Math.floor(y0 + py) % S;
          const edgeX = Math.min(px, tileSize - 1 - px);
          const edgeY = Math.min(py, tileSize - 1 - py);
          const edgeDist = Math.min(edgeX, edgeY);
          const bevel = Math.min(1.0, Math.max(0.0, (edgeDist - 1.5) / 5.5));
          const micro =
            Math.sin((gx * 0.35 + gy * 0.21)) * 0.04 +
            Math.cos((gx * 0.19 - gy * 0.43)) * 0.04;
          hData[gy * S + gx] = bevel * (0.82 + tileHeightJitter + micro);
        }
      }
    }
  }

  // Convert height field to tangent-space normal map
  const normCanvas = document.createElement('canvas');
  normCanvas.width = S;
  normCanvas.height = S;
  const nCtx = normCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(S, S);
  const nd = nImg.data;
  const strength = 2.6;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const xm = (x - 1 + S) % S;
      const xp = (x + 1) % S;
      const ym = (y - 1 + S) % S;
      const yp = (y + 1) % S;

      const dx = (hData[y * S + xp] - hData[y * S + xm]) * strength;
      const dy = (hData[yp * S + x] - hData[ym * S + x]) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * S + x) * 4;
      nd[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAnisotropy;

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = maxAnisotropy;

  return { albedoMap, normalMap };
}

/**
 * Generates an organic hand-blown cathedral glass ripple normal map
 * for physically realistic Snell's Law surface refraction and chromatic sparkle.
 */
export function createAntiqueGlassNormalMap(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  const d = img.data;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      // Layered low- and mid-frequency antique crown glass waves
      const dx =
        Math.cos(u * 3 + Math.sin(v * 2)) * 0.35 +
        Math.cos(u * 7 - v * 5) * 0.2 +
        Math.sin(u * 13 + v * 11) * 0.08;
      const dy =
        Math.sin(v * 3 + Math.cos(u * 2)) * 0.35 +
        Math.sin(v * 7 + u * 4) * 0.2 +
        Math.cos(v * 13 - u * 9) * 0.08;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * S + x) * 4;
      d[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural weathered dark ancient tree bark albedo and bump/roughness maps
 * for the gnarled branches reaching through the ruined cathedral ceiling breach.
 */
export function createBarkTextureMaps(maxAnisotropy = 4): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 512;
  const rng = createRng(5821);

  const albCanvas = document.createElement('canvas');
  albCanvas.width = S;
  albCanvas.height = S;
  const aCtx = albCanvas.getContext('2d')!;

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = S;
  bmpCanvas.height = S;
  const bCtx = bmpCanvas.getContext('2d')!;

  aCtx.fillStyle = '#1d1713';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, S, S);

  // Deep furrowed vertical bark ridges & moss streaks
  for (let i = 0; i < 160; i++) {
    const x = rng() * S;
    const w = 3 + rng() * 14;
    const shade = 20 + Math.floor(rng() * 34);
    const isMoss = rng() > 0.84;

    aCtx.strokeStyle = isMoss
      ? `rgba(${shade}, ${shade + 16}, ${shade - 4}, 0.52)`
      : `rgba(${shade + 8}, ${shade + 2}, ${shade - 3}, 0.72)`;
    aCtx.lineWidth = w;
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    for (let y = 0; y <= S; y += 32) {
      aCtx.lineTo(x + Math.sin(y * 0.025 + i) * 9, y);
    }
    aCtx.stroke();

    const bumpV = Math.floor(80 + rng() * 155);
    bCtx.strokeStyle = `rgba(${bumpV}, ${bumpV}, ${bumpV}, 0.75)`;
    bCtx.lineWidth = Math.max(1.5, w * 0.65);
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    for (let y = 0; y <= S; y += 32) {
      bCtx.lineTo(x + Math.sin(y * 0.025 + i) * 9, y);
    }
    bCtx.stroke();
  }

  // Deep dark bark crevices
  for (let i = 0; i < 95; i++) {
    const x = rng() * S;
    aCtx.strokeStyle = 'rgba(7, 5, 4, 0.82)';
    aCtx.lineWidth = 1.5 + rng() * 3.5;
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    for (let y = 0; y <= S; y += 32) {
      aCtx.lineTo(x + Math.cos(y * 0.03 + i * 1.7) * 7, y);
    }
    aCtx.stroke();

    bCtx.strokeStyle = 'rgba(12, 12, 12, 0.9)';
    bCtx.lineWidth = 2.0;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    for (let y = 0; y <= S; y += 32) {
      bCtx.lineTo(x + Math.cos(y * 0.03 + i * 1.7) * 7, y);
    }
    bCtx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(albCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bmpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { albedoMap, bumpMap };
}

/**
 * Generates a high-detail organic sculpted botanical leaf sprite texture
 * (white-tinted neutral base with central midrib and side veins so per-instance
 * vertex/instance colors tint each leaf cleanly in autumn amber, crimson, bronze, or deep olive).
 */
export function createBotanicalLeafTexture(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, S, S);

  // Leaf silhouette (elegant pointed cathedral ivy/oak-elm hybrid leaf)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(S * 0.5, S * 0.06); // pointed tip
  ctx.bezierCurveTo(S * 0.80, S * 0.24, S * 0.88, S * 0.58, S * 0.66, S * 0.82);
  ctx.quadraticCurveTo(S * 0.56, S * 0.90, S * 0.515, S * 0.92);
  ctx.lineTo(S * 0.515, S * 0.98); // short petiole stem
  ctx.lineTo(S * 0.485, S * 0.98);
  ctx.lineTo(S * 0.485, S * 0.92);
  ctx.quadraticCurveTo(S * 0.44, S * 0.90, S * 0.34, S * 0.82);
  ctx.bezierCurveTo(S * 0.12, S * 0.58, S * 0.20, S * 0.24, S * 0.5, S * 0.06);
  ctx.closePath();

  const grad = ctx.createLinearGradient(S * 0.2, S * 0.1, S * 0.8, S * 0.9);
  grad.addColorStop(0, '#f8f2e8');
  grad.addColorStop(0.55, '#dcd2c2');
  grad.addColorStop(1, '#9c9282');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();

  // Central midrib vein
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.72)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(S * 0.5, S * 0.94);
  ctx.lineTo(S * 0.5, S * 0.12);
  ctx.stroke();

  // Fine branching side veins
  ctx.strokeStyle = 'rgba(255, 248, 236, 0.45)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const y0 = S * (0.24 + i * 0.11);
    const span = S * (0.14 + Math.sin(((i + 1) / 7) * Math.PI) * 0.19);
    ctx.beginPath();
    ctx.moveTo(S * 0.5, y0 + 14);
    ctx.quadraticCurveTo(S * 0.5 + span * 0.55, y0 + 4, S * 0.5 + span, y0 - 10);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(S * 0.5, y0 + 14);
    ctx.quadraticCurveTo(S * 0.5 - span * 0.55, y0 + 4, S * 0.5 - span, y0 - 10);
    ctx.stroke();
  }

  // Subtle dark edge shading for botanical depth
  ctx.strokeStyle = 'rgba(30, 22, 16, 0.35)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-detail weathered dark medieval cathedral ashlar masonry textures
 * (albedo + bump + roughness) with running-bond stone courses, recessed dark mortar,
 * chiseled surface pitting, damp ruin patina, and subtle lichen/moss accents.
 */
export function createCathedralMasonryMaps(maxAnisotropy = 4): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const S = 512;
  const rng = createRng(6417);

  const albCanvas = document.createElement('canvas');
  albCanvas.width = S;
  albCanvas.height = S;
  const aCtx = albCanvas.getContext('2d')!;

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = S;
  bmpCanvas.height = S;
  const bCtx = bmpCanvas.getContext('2d')!;

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = S;
  rghCanvas.height = S;
  const rCtx = rghCanvas.getContext('2d')!;

  // Deep recessed mortar bed
  aCtx.fillStyle = '#090a0e';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#f0f0f0';
  rCtx.fillRect(0, 0, S, S);

  const rows = 8;
  const rowH = S / rows;
  const cols = 4;
  const colW = S / cols;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x0 = c * colW + offsetX;
      const y0 = r * rowH;
      const mortar = 3.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      const base = 30 + Math.floor(rng() * 18);
      const cool = Math.floor((rng() - 0.35) * 6);
      const isWeatheredMoss = rng() > 0.78;

      const grad = aCtx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
      grad.addColorStop(0, `rgb(${base + 5}, ${base + 4 + (isWeatheredMoss ? 5 : 0)}, ${base + 7 + cool})`);
      grad.addColorStop(0.55, `rgb(${base}, ${base + (isWeatheredMoss ? 4 : 0)}, ${base + 4 + cool})`);
      grad.addColorStop(1, `rgb(${Math.max(12, base - 7)}, ${Math.max(12, base - 6)}, ${Math.max(15, base - 3)})`);
      aCtx.fillStyle = grad;
      aCtx.fillRect(x0 + mortar * 0.5, y0 + mortar * 0.5, bw, bh);

      // Chiseled block relief in bump map
      const bVal = 135 + Math.floor(rng() * 48);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(x0 + mortar * 0.5 + 1.5, y0 + mortar * 0.5 + 1.5, bw - 3, bh - 3);

      // Varying matte/damp stone roughness per block
      const rVal = 175 + Math.floor(rng() * 55);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x0 + mortar * 0.5, y0 + mortar * 0.5, bw, bh);

      // Stone pitting, chisel marks, and mineral flecks
      for (let k = 0; k < 42; k++) {
        const px = x0 + mortar + rng() * (bw - mortar);
        const py = y0 + mortar + rng() * (bh - mortar);
        const pw = 2 + rng() * 6;
        const ph = 1.5 + rng() * 4;
        const dark = rng() > 0.45;
        aCtx.fillStyle = dark
          ? `rgba(7, 8, 12, ${0.22 + rng() * 0.32})`
          : `rgba(88, 92, 108, ${0.14 + rng() * 0.22})`;
        aCtx.fillRect(px, py, pw, ph);

        bCtx.fillStyle = dark ? 'rgba(40,40,40,0.45)' : 'rgba(225,225,225,0.35)';
        bCtx.fillRect(px, py, pw, ph);
      }

      // Subtle green-brown ruin dampness along mortar edges
      if (isWeatheredMoss) {
        aCtx.fillStyle = 'rgba(24, 36, 20, 0.38)';
        aCtx.fillRect(x0 + mortar * 0.5, y0 + bh - 8, bw, 9);
      }
    }
  }

  // Subtle vertical rain/age runoff streaks from the broken ruined roof
  for (let i = 0; i < 36; i++) {
    const sx = rng() * S;
    const sw = 4 + rng() * 14;
    const streakGrad = aCtx.createLinearGradient(sx, 0, sx, S);
    streakGrad.addColorStop(0, 'rgba(6, 7, 10, 0.38)');
    streakGrad.addColorStop(0.6, 'rgba(12, 16, 12, 0.14)');
    streakGrad.addColorStop(1, 'rgba(6, 7, 10, 0.0)');
    aCtx.fillStyle = streakGrad;
    aCtx.fillRect(sx, 0, sw, S);

    // Rain runoff makes stone subtly damp/glossier
    rCtx.fillStyle = 'rgba(95, 95, 95, 0.28)';
    rCtx.fillRect(sx, 0, sw, S);
  }

  const albedoMap = new THREE.CanvasTexture(albCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2, 2);
  albedoMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bmpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { albedoMap, bumpMap, roughnessMap };
}


