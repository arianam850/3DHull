import * as THREE from 'three';
import type {
  DevelopingWorkItem,
  GraphicWorkItem,
  VideoWorkItem,
} from '../data/portfolioTypes';
import {
  CHAMBER_ORIGINS,
  CORRIDOR_BAY_LENGTH,
  CORRIDOR_WIDTH,
  computeCorridorLayout,
  computePageCurlVertex,
} from './undergroundMath';
import type { UndergroundSurfaceTexturePack } from './chamberTextures';

export interface SharedChamberTextures {
  masonryAlbedo: THREE.CanvasTexture;
  masonryBump: THREE.CanvasTexture;
  masonryRoughness: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  surface: UndergroundSurfaceTexturePack;
}

/**
 * Generates an organic parchment paper grain texture (diffuse + tactile fiber bump)
 * so the 3D turning book pages look and feel like real thick hand-laid medieval paper.
 */
function createParchmentBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  let seed = 9187;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    const fiber = Math.sin(px * 0.35 + rand() * 0.5) * 14 + Math.cos(py * 0.22) * 10;
    const speck = (rand() - 0.5) * 34;
    const v = Math.max(0, Math.min(255, Math.round(132 + fiber + speck)));
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Renders a bespoke high-craft Graphic Design portfolio artwork canvas for built-in works
 * (or draws a loaded HTMLImageElement cleanly framed inside a museum plate).
 */
export function renderGraphicArtworkCanvas(
  item: GraphicWorkItem,
  loadedImage?: HTMLImageElement | null
): HTMLCanvasElement {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich obsidian gallery matte background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0f0e14');
  bg.addColorStop(1, '#1a171f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (loadedImage && loadedImage.naturalWidth > 0) {
    // Cover-fit uploaded image inside the gilded frame canvas
    const imgRatio = loadedImage.naturalWidth / loadedImage.naturalHeight;
    const boxRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (imgRatio > boxRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = (w - dw) * 0.5;
    } else {
      dw = w;
      dh = w / imgRatio;
      dy = (h - dh) * 0.5;
    }
    ctx.drawImage(loadedImage, dx, dy, dw, dh);
    // Subtle museum vignette around edges
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, h * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,5,10,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Bespoke procedural medieval-editorial graphic art plate
    const accent = item.accentColor || '#e6b85c';
    const preset = item.artPreset || 'celestial';

    // Atmospheric radial studio glow
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.42, 280);
    glow.addColorStop(0, `${accent}55`);
    glow.addColorStop(0.55, `${accent}18`);
    glow.addColorStop(1, 'rgba(10,9,15,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Ornate double hairline border
    ctx.strokeStyle = `${accent}99`;
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(245,241,232,0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, w - 68, h - 68);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.43);

    if (preset === 'celestial' || preset === 'monolith') {
      // Da Vinci Astrolabe & Golden Ratio concentric rings
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      for (const r of [145, 118, 76, 38]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(245,241,232,0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-102, -102, 204, 204);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-102, -102, 204, 204);
      ctx.rotate(-Math.PI / 4);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
        ctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
        ctx.strokeStyle = i % 3 === 0 ? accent : 'rgba(245,241,232,0.22)';
        ctx.stroke();
      }
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (preset === 'cathedral') {
      // Gothic pointed arch architectural elevation engraving
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-115, 130);
      ctx.lineTo(-115, -25);
      ctx.quadraticCurveTo(-115, -135, 0, -172);
      ctx.quadraticCurveTo(115, -135, 115, -25);
      ctx.lineTo(115, 130);
      ctx.closePath();
      ctx.stroke();
      // Rose wheel inside arch
      ctx.beginPath();
      ctx.arc(0, -56, 56, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.lineTo(Math.cos(a) * 56, -56 + Math.sin(a) * 56);
        ctx.strokeStyle = 'rgba(245,241,232,0.55)';
        ctx.stroke();
      }
      // Lancet mullions
      for (const lx of [-55, 0, 55]) {
        ctx.beginPath();
        ctx.moveTo(lx, 12);
        ctx.lineTo(lx, 130);
        ctx.strokeStyle = accent;
        ctx.stroke();
      }
    } else if (preset === 'alchemist') {
      // Heraldic crimson & gold alchemical diamond crest
      ctx.fillStyle = 'rgba(217, 72, 59, 0.24)';
      ctx.beginPath();
      ctx.moveTo(0, -155);
      ctx.lineTo(120, 0);
      ctx.lineTo(0, 155);
      ctx.lineTo(-120, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.strokeStyle = '#f5f1e8';
      ctx.stroke();
      // Starburst
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 96 : 42;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.strokeStyle = '#e6b85c';
        ctx.stroke();
      }
    } else {
      // Botanical illuminated herbarium plate
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 140);
      ctx.quadraticCurveTo(-18, 20, 0, -140);
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const y = i * 34;
        const dir = i % 2 === 0 ? 1 : -1;
        ctx.fillStyle = `${accent}55`;
        ctx.beginPath();
        ctx.ellipse(dir * 52, y - 10, 48, 18, dir * -0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f5f1e8aa';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Bottom museum title band on the canvas plate
  const bandGrad = ctx.createLinearGradient(0, h - 140, 0, h);
  bandGrad.addColorStop(0, 'rgba(8,8,12,0)');
  bandGrad.addColorStop(0.45, 'rgba(8,8,12,0.86)');
  bandGrad.addColorStop(1, 'rgba(8,8,12,0.96)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, h - 140, w, 140);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6b85c';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText(`${item.category.toUpperCase()}  ·  ${item.year}`, w * 0.5, h - 76);

  ctx.fillStyle = '#f5f1e8';
  ctx.font = '600 28px Georgia, serif';
  const shortTitle = item.title.length > 26 ? `${item.title.slice(0, 25)}…` : item.title;
  ctx.fillText(shortTitle, w * 0.5, h - 40);

  return canvas;
}

/**
 * Renders the aged medieval parchment canvas texture for either the LEFT page (text & story)
 * or RIGHT page (illuminated visual plate / media preview) of a Developing portfolio spread.
 */
function renderCodexPageCanvas(
  item: DevelopingWorkItem | undefined,
  side: 'left' | 'right',
  spreadIndex: number,
  totalSpreads: number,
  loadedImage?: HTMLImageElement | null
): HTMLCanvasElement {
  const w = 512;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm antique vellum parchment gradient
  const baseGrad = ctx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, '#eadbc0');
  baseGrad.addColorStop(0.55, '#dfd0b0');
  baseGrad.addColorStop(1, '#cbb791');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Spine gutter shadow (right edge of left page, left edge of right page)
  const gutterGrad =
    side === 'left'
      ? ctx.createLinearGradient(w - 72, 0, w, 0)
      : ctx.createLinearGradient(0, 0, 72, 0);
  if (side === 'left') {
    gutterGrad.addColorStop(0, 'rgba(38,24,12,0)');
    gutterGrad.addColorStop(1, 'rgba(28,16,8,0.44)');
    ctx.fillStyle = gutterGrad;
    ctx.fillRect(w - 72, 0, 72, h);
  } else {
    gutterGrad.addColorStop(0, 'rgba(28,16,8,0.44)');
    gutterGrad.addColorStop(1, 'rgba(38,24,12,0)');
    ctx.fillStyle = gutterGrad;
    ctx.fillRect(0, 0, 72, h);
  }

  // Aged parchment speckle & subtle coffee-stain edge toning
  ctx.strokeStyle = 'rgba(110, 78, 38, 0.36)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  ctx.strokeStyle = 'rgba(154, 114, 52, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  if (!item) {
    ctx.fillStyle = '#4a3824';
    ctx.textAlign = 'center';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('Awaiting New Chronicle…', w * 0.5, h * 0.5);
    return canvas;
  }

  const pageNum = side === 'left' ? spreadIndex * 2 + 1 : spreadIndex * 2 + 2;

  if (side === 'left') {
    // Folio running header
    ctx.fillStyle = '#7d5928';
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`CODEX FOLIO ${spreadIndex + 1} OF ${Math.max(1, totalSpreads)}`, 54, 72);
    ctx.textAlign = 'right';
    ctx.fillText(item.year, w - 54, 72);

    // Ornamental divider
    ctx.strokeStyle = '#9a7135';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(54, 86);
    ctx.lineTo(w - 54, 86);
    ctx.stroke();

    // Bold dark-ink serif project title (wrapped)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e1610';
    ctx.font = '700 32px Georgia, serif';
    const titleWords = item.title.split(' ');
    let line = '';
    let ty = 136;
    for (const word of titleWords) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 110 && line) {
        ctx.fillText(line, 54, ty);
        line = word;
        ty += 38;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, 54, ty);
      ty += 34;
    }

    // Role subtitle
    ctx.fillStyle = '#6c4921';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText(item.role, 54, ty + 4);
    ty += 42;

    // Tech stack ink stamps
    let sx = 54;
    ctx.font = '600 14px monospace';
    for (const tech of item.stack.slice(0, 6)) {
      const tw = ctx.measureText(tech).width + 18;
      if (sx + tw > w - 54) {
        sx = 54;
        ty += 32;
      }
      ctx.fillStyle = 'rgba(78, 52, 24, 0.12)';
      ctx.fillRect(sx, ty - 17, tw, 24);
      ctx.strokeStyle = 'rgba(110, 76, 36, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, ty - 17, tw, 24);
      ctx.fillStyle = '#332316';
      ctx.fillText(tech, sx + 9, ty);
      sx += tw + 8;
    }
    ty += 46;

    // Illuminated drop-cap + readable description text
    ctx.fillStyle = '#2a1e15';
    ctx.font = '20px Georgia, serif';
    const descWords = item.description.split(' ');
    let dLine = '';
    for (const word of descWords) {
      const test = dLine ? `${dLine} ${word}` : word;
      if (ctx.measureText(test).width > w - 112 && dLine) {
        ctx.fillText(dLine, 54, ty);
        dLine = word;
        ty += 29;
        if (ty > h - 92) break;
      } else {
        dLine = test;
      }
    }
    if (dLine && ty <= h - 92) {
      ctx.fillText(dLine, 54, ty);
    }

    // Bottom hint & page number
    ctx.fillStyle = '#6c4f2b';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`— ${pageNum} —`, w * 0.5, h - 48);
  } else {
    // RIGHT PAGE: Illuminated Schematic Plate OR Owner's Uploaded Image / Video Preview
    ctx.fillStyle = '#7d5928';
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ILLUMINATED PLATE & MEDIA', w * 0.5, 72);

    const plateX = 56;
    const plateY = 98;
    const plateW = w - 112;
    const plateH = 385;

    ctx.fillStyle = '#15131a';
    ctx.fillRect(plateX, plateY, plateW, plateH);

    if (loadedImage && loadedImage.naturalWidth > 0) {
      const imgRatio = loadedImage.naturalWidth / loadedImage.naturalHeight;
      const boxRatio = plateW / plateH;
      let dw = plateW;
      let dh = plateH;
      let dx = plateX;
      let dy = plateY;
      if (imgRatio > boxRatio) {
        dh = plateH;
        dw = plateH * imgRatio;
        dx = plateX + (plateW - dw) * 0.5;
      } else {
        dw = plateW;
        dh = plateW / imgRatio;
        dy = plateY + (plateH - dh) * 0.5;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(plateX, plateY, plateW, plateH);
      ctx.clip();
      ctx.drawImage(loadedImage, dx, dy, dw, dh);
      ctx.restore();
    } else {
      // Engraved technical Da Vinci-style blueprint & gilded gears inside dark obsidian plate
      const cx = plateX + plateW * 0.5;
      const cy = plateY + plateH * 0.5;
      const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 200);
      g.addColorStop(0, 'rgba(230, 184, 92, 0.34)');
      g.addColorStop(0.6, 'rgba(78, 128, 224, 0.14)');
      g.addColorStop(1, 'rgba(14, 14, 22, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(plateX, plateY, plateW, plateH);

      // Fine blueprint grid
      ctx.strokeStyle = 'rgba(230, 184, 92, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = plateX + 24; gx < plateX + plateW; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, plateY);
        ctx.lineTo(gx, plateY + plateH);
        ctx.stroke();
      }
      for (let gy = plateY + 24; gy < plateY + plateH; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(plateX, gy);
        ctx.lineTo(plateX + plateW, gy);
        ctx.stroke();
      }

      // Clockwork rings & nodes
      ctx.strokeStyle = '#e6b85c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108);
        ctx.lineTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124);
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.fillStyle = '#5da0ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gilded ink frame border around the visual plate
    ctx.strokeStyle = '#8b632c';
    ctx.lineWidth = 3;
    ctx.strokeRect(plateX, plateY, plateW, plateH);

    // Media indicator badge if video is attached
    if (item.videoUrl) {
      ctx.fillStyle = 'rgba(12, 10, 16, 0.78)';
      ctx.beginPath();
      ctx.arc(plateX + plateW * 0.5, plateY + plateH * 0.5, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e6b85c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#f5f1e8';
      ctx.beginPath();
      ctx.moveTo(plateX + plateW * 0.5 - 10, plateY + plateH * 0.5 - 14);
      ctx.lineTo(plateX + plateW * 0.5 + 16, plateY + plateH * 0.5);
      ctx.lineTo(plateX + plateW * 0.5 - 10, plateY + plateH * 0.5 + 14);
      ctx.closePath();
      ctx.fill();
    }

    // Caption beneath plate
    ctx.fillStyle = '#3c2a19';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      item.videoUrl ? 'Interactive Video & Blueprint Plate' : 'Architectural Code & Craft Plate',
      w * 0.5,
      522
    );
    ctx.fillStyle = '#6f5129';
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Click page edge to turn · Inspect below for full media', w * 0.5, 558);

    ctx.fillStyle = '#6c4f2b';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText(`— ${pageNum} —`, w * 0.5, h - 48);
  }

  return canvas;
}

// ============================================================================
// CHAMBER 1: ANCIENT MEDIEVAL PICTURE CORRIDOR (GRAPHIC DESIGN)
// ============================================================================
export interface GraphicCorridorRig {
  group: THREE.Group;
  clickableFrames: THREE.Mesh[];
  rebuild: (items: GraphicWorkItem[], resolvedImageUrls: Record<string, string>) => void;
  update: (elapsedSec: number) => void;
}

export function buildGraphicCorridorRig(
  textures: SharedChamberTextures,
  initialItems: GraphicWorkItem[]
): GraphicCorridorRig {
  const origin = CHAMBER_ORIGINS.corridor;
  const group = new THREE.Group();
  group.position.set(origin.x, origin.y, origin.z);
  group.visible = false;

  const dynamicRoot = new THREE.Group();
  group.add(dynamicRoot);

  const surf = textures.surface;

  const stoneWallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.cryptStoneAlbedo,
    bumpMap: surf.cryptStoneBump,
    bumpScale: 0.11,
    roughnessMap: surf.cryptStoneRoughness,
    roughness: 0.88,
    metalness: 0.08,
  });

  const flagstoneFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.flagstoneAlbedo,
    bumpMap: surf.flagstoneBump,
    bumpScale: 0.09,
    roughness: 0.72,
    metalness: 0.12,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2b4,
    map: surf.cryptStoneAlbedo,
    bumpMap: surf.cryptStoneBump,
    bumpScale: 0.075,
    roughness: 0.56,
    metalness: 0.22,
  });

  const gildedFrameMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad57,
    bumpMap: surf.hammeredGoldBump,
    bumpScale: 0.024,
    roughness: 0.28,
    metalness: 0.86,
    emissive: new THREE.Color(0x46300c),
    emissiveIntensity: 0.22,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3a2416,
    map: surf.agedOakAlbedo,
    bumpMap: surf.agedOakBump,
    bumpScale: 0.055,
    roughnessMap: surf.agedOakRoughness,
    roughness: 0.66,
    metalness: 0.1,
  });

  const wroughtIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    roughness: 0.48,
    metalness: 0.82,
  });

  const velvetCarpetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.damaskVelvetAlbedo,
    bumpMap: surf.damaskVelvetBump,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.06,
  });

  const carpetGoldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc99c47,
    bumpMap: surf.hammeredGoldBump,
    bumpScale: 0.015,
    roughness: 0.45,
    metalness: 0.62,
  });

  // 3-layer volumetric swirling BLACK OBSIDIAN MIST ("مه مشکی") at corridor terminus
  const createBlackMistMaterial = (layerIndex: number) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uLayer: { value: layerIndex },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLayer;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = p * 2.03 + vec2(3.1, -1.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float speed = 0.14 + uLayer * 0.07;
          vec2 drift1 = vec2(uTime * speed * (uLayer > 0.5 ? -1.0 : 1.0), -uTime * 0.09);
          vec2 drift2 = vec2(-uTime * speed * 0.65, uTime * 0.06);

          float n1 = fbm(vUv * vec2(3.2, 2.4) + drift1 + uLayer * 4.3);
          float n2 = fbm(vUv * vec2(6.4, 4.8) + drift2 + vec2(n1 * 1.4, -n1 * 0.9));
          float billow = smoothstep(0.18, 0.84, n1 * 0.55 + n2 * 0.45);

          // Swirling obsidian-black smoke core with cool charcoal/ash-silver wisps catching faint torchlight
          vec3 abyssBlack = vec3(0.012, 0.013, 0.018);
          vec3 darkSmoke = vec3(0.055, 0.060, 0.078);
          vec3 silverWisp = vec3(0.175, 0.185, 0.225);

          float wisp = pow(max(0.0, n2 - 0.48) * 2.1, 1.6);
          vec3 col = mix(abyssBlack, darkSmoke, billow);
          col = mix(col, silverWisp, wisp * (0.45 + uLayer * 0.18));

          // Ground-hugging denser black mist + soft radial fade on foreground smoke veils
          float edgeMask = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
                         * smoothstep(1.0, 0.72, vUv.y);
          float baseAlpha = uLayer < 0.5
            ? 0.99
            : (0.28 + billow * 0.44) * edgeMask * (1.15 - vUv.y * 0.35);

          gl_FragColor = vec4(col, clamp(baseAlpha, 0.0, 1.0));
        }
      `,
    });

  const mistMaterials = [
    createBlackMistMaterial(0),
    createBlackMistMaterial(1),
    createBlackMistMaterial(2),
  ];

  // Warm atmospheric torch lights positioned dynamically along the corridor
  const corridorLights: THREE.PointLight[] = [];
  for (let i = 0; i < 4; i++) {
    const l = new THREE.PointLight(0xffcb82, 4.1, 15.0, 1.42);
    group.add(l);
    corridorLights.push(l);
  }

  const clickableFrames: THREE.Mesh[] = [];
  const ownedTextures: THREE.Texture[] = [];
  const torchFlames: THREE.Mesh[] = [];

  const clearDynamic = () => {
    clickableFrames.length = 0;
    torchFlames.length = 0;
    while (dynamicRoot.children.length > 0) {
      const child = dynamicRoot.children[0];
      dynamicRoot.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (obj.userData.disposeMaterial && obj.material instanceof THREE.Material) {
            obj.material.dispose();
          }
        }
      });
    }
    while (ownedTextures.length > 0) {
      ownedTextures.pop()?.dispose();
    }
  };

  // Shared Lathe profile for forged brass wall torch sconces
  const sconceCupProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.02),
    new THREE.Vector2(0.032, 0.14),
    new THREE.Vector2(0.095, 0.24),
    new THREE.Vector2(0.115, 0.28),
    new THREE.Vector2(0.088, 0.28),
  ];

  const rebuild = (items: GraphicWorkItem[], resolvedImageUrls: Record<string, string>) => {
    clearDynamic();
    const layout = computeCorridorLayout(items.length);
    const totalLen = layout.totalLength + 4.0;
    const centerZ = layout.terminusZ * 0.5 + 1.5;

    // 1. Chiseled stone flagstone floor + royal crimson-gold Gothic damask runner (+0.022 Y offset)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(CORRIDOR_WIDTH + 0.4, totalLen),
      flagstoneFloorMat
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, 0, centerZ);
    dynamicRoot.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(2.22, totalLen - 1.0),
      velvetCarpetMat
    );
    carpet.rotation.x = -Math.PI * 0.5;
    carpet.position.set(0, 0.022, centerZ);
    dynamicRoot.add(carpet);

    for (const side of [-1, 1]) {
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.016, totalLen - 1.0),
        carpetGoldTrimMat
      );
      border.position.set(side * 1.04, 0.028, centerZ);
      dynamicRoot.add(border);
    }

    // 2. Left, Right & Vaulted Ceiling walls + carved oak wainscoting dado panels
    const wallHeight = 5.45;
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(totalLen, wallHeight), stoneWallMat);
      wall.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      wall.position.set(side * (CORRIDOR_WIDTH * 0.5), wallHeight * 0.5, centerZ);
      dynamicRoot.add(wall);

      // Molded stone floor plinth + dark carved oak lower wainscoting + top dado rail
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, totalLen),
        darkTrimMat
      );
      plinth.position.set(side * (CORRIDOR_WIDTH * 0.5 - 0.14), 0.17, centerZ);
      dynamicRoot.add(plinth);

      const wainscot = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.72, totalLen),
        darkWoodMat
      );
      wainscot.position.set(side * (CORRIDOR_WIDTH * 0.5 - 0.06), 0.70, centerZ);
      dynamicRoot.add(wainscot);

      const dadoRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.08, totalLen),
        gildedFrameMat
      );
      dadoRail.position.set(side * (CORRIDOR_WIDTH * 0.5 - 0.09), 1.08, centerZ);
      dynamicRoot.add(dadoRail);
    }

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(CORRIDOR_WIDTH + 0.6, totalLen),
      darkTrimMat
    );
    ceiling.rotation.x = Math.PI * 0.5;
    ceiling.position.set(0, wallHeight, centerZ);
    dynamicRoot.add(ceiling);

    // Back entrance wall behind visitor
    const entryWall = new THREE.Mesh(
      new THREE.PlaneGeometry(CORRIDOR_WIDTH + 0.4, wallHeight),
      stoneWallMat
    );
    entryWall.rotation.y = Math.PI;
    entryWall.position.set(0, wallHeight * 0.5, 4.4);
    dynamicRoot.add(entryWall);

    // 3. Sculpted Gothic Clustered Wall Pilasters + Pointed Transverse Vault Arches + Forged Torches
    const numArches = layout.bayCount + 2;
    for (let b = 0; b <= numArches; b++) {
      const z = 1.6 - b * CORRIDOR_BAY_LENGTH;
      if (z < layout.terminusZ - 0.4) break;

      for (const side of [-1, 1]) {
        const px = side * (CORRIDOR_WIDTH * 0.5 - 0.16);
        const pilaster = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, wallHeight, 0.44),
          darkTrimMat
        );
        pilaster.position.set(px, wallHeight * 0.5, z);
        dynamicRoot.add(pilaster);

        // Molded stone capital & base on every pilaster
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.56), darkTrimMat);
        cap.position.set(px - side * 0.04, 3.85, z);
        dynamicRoot.add(cap);

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.58), darkTrimMat);
        base.position.set(px - side * 0.04, 0.16, z);
        dynamicRoot.add(base);

        // Forged wrought-iron curved wall sconce bracket + LatheGeometry brass cup + tapered flickering flame
        const sconceX = side * (CORRIDOR_WIDTH * 0.5 - 0.44);
        const bracketCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * (CORRIDOR_WIDTH * 0.5 - 0.26), 3.16, z),
          new THREE.Vector3(sconceX + side * 0.10, 3.24, z),
          new THREE.Vector3(sconceX, 3.38, z),
        ]);
        const bracket = new THREE.Mesh(
          new THREE.TubeGeometry(bracketCurve, 8, 0.022, 6, false),
          wroughtIronMat
        );
        dynamicRoot.add(bracket);

        const cup = new THREE.Mesh(
          new THREE.LatheGeometry(sconceCupProfile, 12),
          gildedFrameMat
        );
        cup.position.set(sconceX, 3.34, z);
        dynamicRoot.add(cup);

        const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd578 });
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 10), flameMat);
        flame.userData.disposeMaterial = true;
        flame.position.set(sconceX, 3.71, z);
        dynamicRoot.add(flame);
        torchFlames.push(flame);

        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xffa838,
          transparent: true,
          opacity: 0.26,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), haloMat);
        halo.userData.disposeMaterial = true;
        halo.position.set(sconceX, 3.69, z);
        dynamicRoot.add(halo);
      }

      // Pointed Gothic overhead transverse rib arch + carved central keystone
      const ribPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 14; s++) {
        const t = s / 14;
        const x = (-0.5 + t) * (CORRIDOR_WIDTH - 0.34);
        const dx = Math.abs(t - 0.5) * 2.0;
        const y = 3.85 + (1.0 - Math.pow(dx, 1.48)) * 1.54;
        ribPts.push(new THREE.Vector3(x, y, z));
      }
      const ribCurve = new THREE.CatmullRomCurve3(ribPts);
      const ribMesh = new THREE.Mesh(
        new THREE.TubeGeometry(ribCurve, 18, 0.15, 8, false),
        darkTrimMat
      );
      dynamicRoot.add(ribMesh);

      const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), gildedFrameMat);
      keystone.scale.set(0.85, 1.1, 0.95);
      keystone.position.set(0, 5.36, z);
      dynamicRoot.add(keystone);
    }

    // 4. Layered Volumetric Swirling BLACK MIST Terminus ("مه مشکی") at corridor end
    const mistOffsets = [0.0, 0.58, 1.22];
    for (let m = 0; m < mistOffsets.length; m++) {
      const mistPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(CORRIDOR_WIDTH + 0.3, wallHeight + 0.2),
        mistMaterials[m]
      );
      mistPlane.position.set(0, wallHeight * 0.5, layout.terminusZ + mistOffsets[m]);
      mistPlane.renderOrder = 4 + m;
      dynamicRoot.add(mistPlane);
    }

    // 5. Museum-Grade Multi-Tier Baroque Gilded Picture Frames for every Graphic Design portfolio item
    for (let i = 0; i < layout.slots.length; i++) {
      const slot = layout.slots[i];
      const item = items[i];
      const frameGroup = new THREE.Group();
      frameGroup.position.set(slot.position.x, slot.position.y, slot.position.z);
      frameGroup.rotation.y = slot.rotationY;

      const artW = 1.92;
      const artH = 2.40;

      // Tier 1: Deep beveled dark walnut outer shadow box
      const outerBox = new THREE.Mesh(
        new THREE.BoxGeometry(artW + 0.52, artH + 0.52, 0.11),
        darkWoodMat
      );
      outerBox.position.z = 0.03;
      frameGroup.add(outerBox);

      // Tier 2: Hammered antique gold sculpted cove molding (top, bottom, left, right)
      const topGold = new THREE.Mesh(
        new THREE.BoxGeometry(artW + 0.38, 0.14, 0.18),
        gildedFrameMat
      );
      topGold.position.set(0, artH * 0.5 + 0.11, 0.075);
      frameGroup.add(topGold);

      const botGold = new THREE.Mesh(
        new THREE.BoxGeometry(artW + 0.38, 0.14, 0.18),
        gildedFrameMat
      );
      botGold.position.set(0, -artH * 0.5 - 0.11, 0.075);
      frameGroup.add(botGold);

      for (const sx of [-1, 1]) {
        const sideGold = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, artH + 0.36, 0.18),
          gildedFrameMat
        );
        sideGold.position.set(sx * (artW * 0.5 + 0.11), 0, 0.075);
        frameGroup.add(sideGold);
      }

      // Tier 3: Fine inner gilt fillet lip framing the canvas edge
      const innerTop = new THREE.Mesh(
        new THREE.BoxGeometry(artW + 0.08, 0.045, 0.15),
        gildedFrameMat
      );
      innerTop.position.set(0, artH * 0.5 + 0.02, 0.095);
      frameGroup.add(innerTop);

      const innerBot = new THREE.Mesh(
        new THREE.BoxGeometry(artW + 0.08, 0.045, 0.15),
        gildedFrameMat
      );
      innerBot.position.set(0, -artH * 0.5 - 0.02, 0.095);
      frameGroup.add(innerBot);

      // Tier 4: 4 Sculpted Baroque Corner Acanthus Rosette Medallions
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const cx = sx * (artW * 0.5 + 0.15);
          const cy = sy * (artH * 0.5 + 0.15);
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.085, 0.024, 6, 12),
            gildedFrameMat
          );
          ring.position.set(cx, cy, 0.165);
          frameGroup.add(ring);

          const jewel = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.055, 0),
            gildedFrameMat
          );
          jewel.position.set(cx, cy, 0.18);
          frameGroup.add(jewel);
        }
      }

      // Tier 5: Overhead Brass Museum Picture-Lamp Hood mounted above frame crest
      const lampArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, artH * 0.5 + 0.22, 0.06),
        new THREE.Vector3(0, artH * 0.5 + 0.42, 0.24),
        new THREE.Vector3(0, artH * 0.5 + 0.36, 0.42),
      ]);
      frameGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(lampArmCurve, 10, 0.02, 6, false),
          gildedFrameMat
        )
      );
      const lampHood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.058, 0.86, 10, 1, false, 0, Math.PI),
        gildedFrameMat
      );
      lampHood.rotation.z = Math.PI * 0.5;
      lampHood.rotation.x = 0.65;
      lampHood.position.set(0, artH * 0.5 + 0.35, 0.44);
      frameGroup.add(lampHood);

      const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe6aa });
      const lampStrip = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.022, 0.03), lampGlowMat);
      lampStrip.userData.disposeMaterial = true;
      lampStrip.position.set(0, artH * 0.5 + 0.32, 0.43);
      frameGroup.add(lampStrip);

      // Engraved gilded brass gallery plaque + mounting collar beneath the frame
      const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.24, 0.05), darkWoodMat);
      plaqueBack.position.set(0, -artH * 0.5 - 0.39, 0.04);
      frameGroup.add(plaqueBack);

      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.065), gildedFrameMat);
      plaque.position.set(0, -artH * 0.5 - 0.39, 0.06);
      frameGroup.add(plaque);

      // Artwork Canvas Texture
      const artCanvas = renderGraphicArtworkCanvas(item, null);
      const artTex = new THREE.CanvasTexture(artCanvas);
      artTex.colorSpace = THREE.SRGBColorSpace;
      ownedTextures.push(artTex);

      const resolvedUrl =
        resolvedImageUrls[item.id] ||
        (item.imageUrl && !item.imageUrl.startsWith('idb:') ? item.imageUrl : undefined);
      if (resolvedUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const upgraded = renderGraphicArtworkCanvas(item, img);
          artTex.image = upgraded;
          artTex.needsUpdate = true;
        };
        img.src = resolvedUrl;
      }

      const artMat = new THREE.MeshStandardMaterial({
        map: artTex,
        emissiveMap: artTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.44,
        roughness: 0.42,
        metalness: 0.06,
      });

      const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat);
      artMesh.position.z = 0.135;
      artMesh.userData.frameIndex = i;
      artMesh.userData.disposeMaterial = true;
      frameGroup.add(artMesh);
      clickableFrames.push(artMesh);

      dynamicRoot.add(frameGroup);
    }

    // Reposition our 4 corridor PointLights evenly along the active corridor length
    for (let li = 0; li < corridorLights.length; li++) {
      const frac = (li + 0.35) / corridorLights.length;
      const lz = 0.8 + frac * (layout.terminusZ - 0.6);
      corridorLights[li].position.set(0, 3.65, lz);
    }
  };

  rebuild(initialItems, {});

  const update = (elapsedSec: number) => {
    for (const m of mistMaterials) {
      m.uniforms.uTime.value = elapsedSec;
    }
    for (let i = 0; i < corridorLights.length; i++) {
      corridorLights[i].intensity = 3.9 + Math.sin(elapsedSec * 4.2 + i * 1.9) * 0.32;
    }
    for (let i = 0; i < torchFlames.length; i++) {
      const flick = 0.92 + Math.sin(elapsedSec * 8.5 + i * 2.1) * 0.14;
      torchFlames[i].scale.set(1, flick, 1);
    }
  };

  return { group, clickableFrames, rebuild, update };
}

// ============================================================================
// CHAMBER 2: MEDIEVAL UNDERGROUND LIBRARY & 3D PAGE-TURNING BOOK (DEVELOPING)
// ============================================================================
export interface LibraryBookRig {
  group: THREE.Group;
  leftClickMesh: THREE.Mesh;
  rightClickMesh: THREE.Mesh;
  setSpreads: (items: DevelopingWorkItem[], resolvedImages: Record<string, string>) => void;
  setPageIndex: (index: number, animateDirection?: -1 | 0 | 1) => void;
  update: (dt: number, elapsedSec: number) => void;
  isTurning: () => boolean;
}

export function buildLibraryBookRig(
  textures: SharedChamberTextures,
  initialItems: DevelopingWorkItem[]
): LibraryBookRig {
  const origin = CHAMBER_ORIGINS.library;
  const group = new THREE.Group();
  group.position.set(origin.x, origin.y, origin.z);
  group.visible = false;

  const surf = textures.surface;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.cryptStoneAlbedo,
    bumpMap: surf.cryptStoneBump,
    bumpScale: 0.10,
    roughnessMap: surf.cryptStoneRoughness,
    roughness: 0.9,
    metalness: 0.06,
  });

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0x7e5434,
    map: surf.agedOakAlbedo,
    bumpMap: surf.agedOakBump,
    bumpScale: 0.055,
    roughnessMap: surf.agedOakRoughness,
    roughness: 0.68,
    metalness: 0.08,
  });

  const darkOakMat = new THREE.MeshStandardMaterial({
    color: 0x4b311e,
    map: surf.agedOakAlbedo,
    bumpMap: surf.agedOakBump,
    bumpScale: 0.05,
    roughnessMap: surf.agedOakRoughness,
    roughness: 0.62,
    metalness: 0.1,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.tooledLeatherAlbedo,
    bumpMap: surf.tooledLeatherBump,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.16,
  });

  const velvetRugMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.damaskVelvetAlbedo,
    bumpMap: surf.damaskVelvetBump,
    bumpScale: 0.032,
    roughness: 0.9,
    metalness: 0.05,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xdfb15a,
    bumpMap: surf.hammeredGoldBump,
    bumpScale: 0.02,
    roughness: 0.28,
    metalness: 0.86,
    emissive: new THREE.Color(0x422b08),
    emissiveIntensity: 0.18,
  });

  const parchmentBump = createParchmentBumpTexture();

  // 1. Subterranean Library Vault Enclosure + Aged Oak Floor + Damask Reading Rug
  const roomW = 10.6;
  const roomD = 10.0;
  const roomH = 5.6;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), darkOakMat);
  floor.rotation.x = -Math.PI * 0.5;
  group.add(floor);

  const studyRug = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.2), velvetRugMat);
  studyRug.rotation.x = -Math.PI * 0.5;
  studyRug.position.set(0, 0.022, 0.1);
  group.add(studyRug);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), stoneMat);
  backWall.position.set(0, roomH * 0.5, -roomD * 0.5);
  group.add(backWall);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), stoneMat);
    sideWall.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sideWall.position.set(side * (roomW * 0.5), roomH * 0.5, 0);
    group.add(sideWall);
  }

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), stoneMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, roomH, 0);
  group.add(ceiling);

  // Heavy overhead carved timber beams spanning library ceiling
  for (const bz of [-3.4, -1.1, 1.3]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.34, 0.36), darkOakMat);
    beam.position.set(0, roomH - 0.17, bz);
    group.add(beam);
  }

  // 2. Sculpted Multi-Bay Gothic Oak Bookshelves (Back + Side Wings) + 260 Varied Leather Tomes + Rolling Ladder
  const backCaseBack = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.85, 0.24), darkOakMat);
  backCaseBack.position.set(0, 2.42, -4.82);
  group.add(backCaseBack);

  // Crown cornice & base plinth on back bookcase
  const crown = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.24, 0.78), oakMat);
  crown.position.set(0, 4.88, -4.52);
  group.add(crown);
  const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 0.80), brassMat);
  crownTrim.position.set(0, 4.74, -4.50);
  group.add(crownTrim);

  // Vertical carved oak dividers creating 4 grand Gothic shelf bays
  for (const dx of [-4.22, -2.1, 0, 2.1, 4.22]) {
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.82, 0.72), oakMat);
    divider.position.set(dx, 2.41, -4.55);
    group.add(divider);
  }

  // Brass rolling ladder rail + leaning carved oak library ladder on right bay
  const rail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 8.6, 8),
    brassMat
  );
  rail.rotation.z = Math.PI * 0.5;
  rail.position.set(0, 4.46, -4.16);
  group.add(rail);

  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(2.85, 0, -3.72);
  ladderGroup.rotation.x = -0.14;
  for (const lx of [-0.26, 0.26]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.065, 4.6, 0.09), oakMat);
    stile.position.set(lx, 2.3, 0);
    ladderGroup.add(stile);
  }
  for (let r = 0; r < 9; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, 0.075), oakMat);
    rung.position.set(0, 0.48 + r * 0.44, 0);
    ladderGroup.add(rung);
  }
  group.add(ladderGroup);

  // Instanced Leather-Bound Tomes + Gilded Spine Bands (including tilted leaning volumes!)
  const bookGeom = new THREE.BoxGeometry(0.135, 0.44, 0.34);
  const bookMat = new THREE.MeshStandardMaterial({
    bumpMap: surf.tooledLeatherBump,
    bumpScale: 0.02,
    roughness: 0.68,
    metalness: 0.14,
  });
  const spineBandGeom = new THREE.BoxGeometry(0.138, 0.04, 0.355);
  const totalTomes = 260;
  const instancedTomes = new THREE.InstancedMesh(bookGeom, bookMat, totalTomes);
  const instancedBands = new THREE.InstancedMesh(spineBandGeom, brassMat, totalTomes);

  const bookColors = [
    new THREE.Color(0x6b1d20), // burgundy morocco
    new THREE.Color(0x1f4230), // forest emerald leather
    new THREE.Color(0x1e3157), // midnight cobalt
    new THREE.Color(0x6e4a22), // cognac calfskin
    new THREE.Color(0x4a2f1e), // aged chestnut
    new THREE.Color(0x55224b), // imperial plum
    new THREE.Color(0x885c26), // antique ochre vellum
  ];

  const dummy = new THREE.Object3D();
  let bi = 0;
  let bSeed = 4049;
  const bRand = () => {
    bSeed = (bSeed * 1664525 + 1013904223) >>> 0;
    return bSeed / 4294967296;
  };

  for (let shelf = 0; shelf < 5; shelf++) {
    const sy = 0.62 + shelf * 0.84;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.09, 0.68), oakMat);
    plank.position.set(0, sy - 0.25, -4.52);
    group.add(plank);

    for (let bay = 0; bay < 4; bay++) {
      const bayStart = -4.02 + bay * 2.11;
      const bayEnd = bayStart + 1.82;
      for (let x = bayStart; x <= bayEnd && bi < totalTomes; x += 0.175 + bRand() * 0.05) {
        // Occasional small open gap with a gently leaning tome for authentic scholar's library life
        if (bRand() > 0.91) {
          x += 0.12;
          continue;
        }
        const hScale = 0.78 + bRand() * 0.44;
        const wScale = 0.75 + bRand() * 0.45;
        const tilt = bRand() > 0.86 ? (bRand() - 0.5) * 0.26 : (bRand() - 0.5) * 0.06;
        const py = sy - 0.20 + hScale * 0.22;
        const pz = -4.46 + (bRand() - 0.5) * 0.08;

        dummy.position.set(x, py, pz);
        dummy.rotation.set(0, 0, tilt);
        dummy.scale.set(wScale, hScale, 0.88 + bRand() * 0.22);
        dummy.updateMatrix();
        instancedTomes.setMatrixAt(bi, dummy.matrix);
        instancedTomes.setColorAt(bi, bookColors[Math.floor(bRand() * bookColors.length)]);

        // Matching gilded horizontal band on book spine
        dummy.position.set(x, py + hScale * 0.10, pz + 0.004);
        dummy.scale.set(wScale, 1, 0.9);
        dummy.updateMatrix();
        instancedBands.setMatrixAt(bi, dummy.matrix);
        bi++;
      }
    }
  }
  instancedTomes.count = bi;
  instancedBands.count = bi;
  instancedTomes.instanceMatrix.needsUpdate = true;
  instancedBands.instanceMatrix.needsUpdate = true;
  if (instancedTomes.instanceColor) instancedTomes.instanceColor.needsUpdate = true;
  group.add(instancedTomes);
  group.add(instancedBands);

  // 3. Heavy Carved Medieval Scholar's Desk (LatheGeometry Baluster Legs + 3-Branch Brass Candelabra + Inkwell & Quill)
  const tableGroup = new THREE.Group();
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 2.25), darkOakMat);
  tableTop.position.set(0, 1.08, 0);
  tableGroup.add(tableTop);

  const tableApron = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.22, 1.92), oakMat);
  tableApron.position.set(0, 0.92, 0);
  tableGroup.add(tableApron);

  // Inlaid embossed leather writing blotter pad on tabletop (+0.012 Y offset)
  const deskBlotter = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.02, 1.72), leatherMat);
  deskBlotter.position.set(0, 1.158, 0);
  tableGroup.add(deskBlotter);

  // 4 Turned LatheGeometry Baluster Desk Legs
  const legProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.11, 0.10),
    new THREE.Vector2(0.075, 0.22),
    new THREE.Vector2(0.115, 0.44),
    new THREE.Vector2(0.068, 0.68),
    new THREE.Vector2(0.10, 0.88),
    new THREE.Vector2(0.11, 1.02),
    new THREE.Vector2(0.0, 1.02),
  ];
  const turnedLegGeom = new THREE.LatheGeometry(legProfile, 14);
  for (const lx of [-1.48, 1.48]) {
    for (const lz of [-0.84, 0.84]) {
      const leg = new THREE.Mesh(turnedLegGeom, darkOakMat);
      leg.position.set(lx, 0, lz);
      tableGroup.add(leg);
    }
  }

  // Ornate 3-Branch Antique Brass Candelabra (left side of scholar's desk)
  const candGroup = new THREE.Group();
  candGroup.position.set(-1.42, 1.15, -0.46);

  const candStemProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.19, 0.05),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.068, 0.38),
    new THREE.Vector2(0.036, 0.56),
    new THREE.Vector2(0.095, 0.64),
    new THREE.Vector2(0.042, 0.67),
  ];
  candGroup.add(new THREE.Mesh(new THREE.LatheGeometry(candStemProfile, 16), brassMat));

  // Two graceful S-scroll side branches holding auxiliary wax tapers
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.68 });
  const libraryFlames: THREE.Mesh[] = [];
  const candleSpecs = [
    { x: 0, y: 0.66, z: 0, h: 0.28 },
    { x: -0.22, y: 0.56, z: 0.06, h: 0.22 },
    { x: 0.20, y: 0.58, z: -0.06, h: 0.24 },
  ];

  for (let ci = 0; ci < candleSpecs.length; ci++) {
    const cs = candleSpecs[ci];
    if (ci > 0) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.42, 0),
        new THREE.Vector3(cs.x * 0.55, 0.36, cs.z * 0.5),
        new THREE.Vector3(cs.x, cs.y - 0.04, cs.z),
      ]);
      candGroup.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.016, 8, false), brassMat));
      const bobeche = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.04, 0.035, 12), brassMat);
      bobeche.position.set(cs.x, cs.y - 0.015, cs.z);
      candGroup.add(bobeche);
    }

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, cs.h, 10), waxMat);
    wax.position.set(cs.x, cs.y + cs.h * 0.5, cs.z);
    candGroup.add(wax);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.125, 10),
      new THREE.MeshBasicMaterial({ color: 0xffce6b })
    );
    flame.position.set(cs.x, cs.y + cs.h + 0.065, cs.z);
    candGroup.add(flame);
    libraryFlames.push(flame);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.074, 10, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(cs.x, cs.y + cs.h + 0.06, cs.z);
    candGroup.add(halo);
  }
  tableGroup.add(candGroup);

  // Brass Inkwell + Curved White Goose-Quill Feather + Rolled Parchment Scroll (Right Side of Desk)
  const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.085, 0.11, 12), brassMat);
  inkwell.position.set(1.44, 1.21, -0.36);
  tableGroup.add(inkwell);

  const quillShaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.44, 1.24, -0.36),
    new THREE.Vector3(1.50, 1.48, -0.42),
    new THREE.Vector3(1.62, 1.72, -0.48),
  ]);
  const quillMat = new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 0.6 });
  tableGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(quillShaftCurve, 10, 0.008, 6, false), quillMat)
  );
  const quillPlume = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 6), quillMat);
  quillPlume.scale.set(0.32, 1, 1);
  quillPlume.position.set(1.56, 1.62, -0.45);
  quillPlume.rotation.set(-0.24, 0.3, -0.46);
  tableGroup.add(quillPlume);

  // Rolled parchment scroll tied with crimson silk band
  const scrollMat = new THREE.MeshStandardMaterial({ color: 0xe6d6b5, roughness: 0.82 });
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 12), scrollMat);
  scroll.rotation.z = Math.PI * 0.5;
  scroll.rotation.y = 0.28;
  scroll.position.set(1.36, 1.20, 0.45);
  tableGroup.add(scroll);
  const scrollTie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.055, 12),
    new THREE.MeshStandardMaterial({ color: 0x861822, roughness: 0.7 })
  );
  scrollTie.rotation.z = Math.PI * 0.5;
  scrollTie.rotation.y = 0.28;
  scrollTie.position.set(1.36, 1.20, 0.45);
  tableGroup.add(scrollTie);

  group.add(tableGroup);

  // Warm library reading lights illuminating the tactile parchment paper folds
  const candleLight = new THREE.PointLight(0xffcb80, 6.5, 11.5, 1.28);
  candleLight.position.set(-1.25, 2.45, -0.25);
  group.add(candleLight);

  const overheadReadingLight = new THREE.PointLight(0xfff1d6, 4.6, 10.0, 1.32);
  overheadReadingLight.position.set(0.35, 3.25, 0.85);
  group.add(overheadReadingLight);

  // 4. HERO ORNATE 3D OPEN LEATHER-BOUND GRIMOIRE / PORTFOLIO CODEX
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, 1.36, -0.05);
  bookGroup.rotation.x = 0.42;
  group.add(bookGroup);

  const pageW = 1.12;
  const pageH = 1.48;

  // Embossed Moroccan leather cover boards + gilded spine ribs + 4 hammered brass corner protectors
  const coverBoardL = new THREE.Mesh(
    new THREE.BoxGeometry(pageW + 0.11, 0.048, pageH + 0.13),
    leatherMat
  );
  coverBoardL.position.set(-pageW * 0.5 - 0.035, -0.075, 0);
  bookGroup.add(coverBoardL);

  const coverBoardR = new THREE.Mesh(
    new THREE.BoxGeometry(pageW + 0.11, 0.048, pageH + 0.13),
    leatherMat
  );
  coverBoardR.position.set(pageW * 0.5 + 0.035, -0.075, 0);
  bookGroup.add(coverBoardR);

  // Hammered antique brass corner protectors on all 4 outer corners of the open Codex!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.056, 0.14), brassMat);
      corner.position.set(sx * (pageW + 0.025), -0.074, sz * (pageH * 0.5 + 0.005));
      bookGroup.add(corner);
    }
  }

  const spineBlock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, pageH + 0.14, 14),
    leatherMat
  );
  spineBlock.rotation.x = Math.PI * 0.5;
  spineBlock.position.set(0, -0.07, 0);
  bookGroup.add(spineBlock);

  // Raised gilded brass spine bands
  for (const rz of [-0.56, -0.20, 0.20, 0.56]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 14), brassMat);
    band.position.set(0, -0.07, rz);
    bookGroup.add(band);
  }

  // Stacked cream page block bases (gives physical book thickness!)
  const pageBlockMat = new THREE.MeshStandardMaterial({
    color: 0xdccaa5,
    bumpMap: parchmentBump,
    bumpScale: 0.02,
    roughness: 0.86,
    metalness: 0.04,
  });
  const blockL = new THREE.Mesh(new THREE.BoxGeometry(pageW - 0.01, 0.064, pageH - 0.01), pageBlockMat);
  blockL.position.set(-pageW * 0.5 - 0.005, -0.026, 0);
  bookGroup.add(blockL);

  const blockR = new THREE.Mesh(new THREE.BoxGeometry(pageW - 0.01, 0.064, pageH - 0.01), pageBlockMat);
  blockR.position.set(pageW * 0.5 + 0.005, -0.026, 0);
  bookGroup.add(blockR);

  // Crimson silk bookmark ribbon draped down from spine with antique brass tassel tip
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x861822,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.44), ribbonMat);
  ribbon.rotation.x = -Math.PI * 0.5;
  ribbon.position.set(0.04, 0.014, pageH * 0.5 + 0.16);
  bookGroup.add(ribbon);

  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 8), brassMat);
  tassel.rotation.x = Math.PI * 0.5;
  tassel.position.set(0.04, 0.014, pageH * 0.5 + 0.40);
  bookGroup.add(tassel);

  // Subdivided parchment sheet geometry deformed by `computePageCurlVertex`
  const segU = 22;
  const segV = 12;
  const createParchmentSheetGeometry = (initialFlip: number, mirrorUvX: boolean) => {
    const geom = new THREE.PlaneGeometry(1, 1, segU, segV);
    const uvAttr = geom.attributes.uv;
    if (mirrorUvX) {
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setX(i, 1 - uvAttr.getX(i));
      }
      uvAttr.needsUpdate = true;
    }
    applyPageCurlToGeometry(geom, pageW, pageH, initialFlip);
    return geom;
  };

  function applyPageCurlToGeometry(
    geom: THREE.PlaneGeometry,
    w: number,
    h: number,
    flipProgress: number
  ) {
    const posAttr = geom.attributes.position;
    let idx = 0;
    for (let iv = 0; iv <= segV; iv++) {
      const v = 1 - iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const p = computePageCurlVertex(u, v, w, h, flipProgress);
        posAttr.setXYZ(idx, p.x, p.y, p.z);
        idx++;
      }
    }
    posAttr.needsUpdate = true;
    geom.computeVertexNormals();
  }

  const leftPageTex = new THREE.CanvasTexture(
    renderCodexPageCanvas(initialItems[0], 'left', 0, initialItems.length)
  );
  leftPageTex.colorSpace = THREE.SRGBColorSpace;
  const rightPageTex = new THREE.CanvasTexture(
    renderCodexPageCanvas(initialItems[0], 'right', 0, initialItems.length)
  );
  rightPageTex.colorSpace = THREE.SRGBColorSpace;

  const turnFrontTex = new THREE.CanvasTexture(
    renderCodexPageCanvas(initialItems[0], 'right', 0, initialItems.length)
  );
  turnFrontTex.colorSpace = THREE.SRGBColorSpace;
  const turnBackTex = new THREE.CanvasTexture(
    renderCodexPageCanvas(initialItems[1] ?? initialItems[0], 'left', 1, initialItems.length)
  );
  turnBackTex.colorSpace = THREE.SRGBColorSpace;

  const makePageMaterial = (tex: THREE.CanvasTexture, side: THREE.Side) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: parchmentBump,
      bumpScale: 0.026,
      roughness: 0.85,
      metalness: 0.02,
      emissiveMap: tex,
      emissive: new THREE.Color(0xfff2dc),
      emissiveIntensity: 0.28,
      side,
    });

  const leftPageGeom = createParchmentSheetGeometry(1, true);
  const leftClickMesh = new THREE.Mesh(leftPageGeom, makePageMaterial(leftPageTex, THREE.DoubleSide));
  leftClickMesh.position.y = 0.014;
  leftClickMesh.userData.bookSide = 'left';
  bookGroup.add(leftClickMesh);

  const rightPageGeom = createParchmentSheetGeometry(0, false);
  const rightClickMesh = new THREE.Mesh(rightPageGeom, makePageMaterial(rightPageTex, THREE.DoubleSide));
  rightClickMesh.position.y = 0.014;
  rightClickMesh.userData.bookSide = 'right';
  bookGroup.add(rightClickMesh);

  const turningLeafGroup = new THREE.Group();
  turningLeafGroup.position.y = 0.022;
  turningLeafGroup.visible = false;
  const turnFrontGeom = createParchmentSheetGeometry(0, false);
  const turnBackGeom = createParchmentSheetGeometry(0, true);
  const turnFrontMesh = new THREE.Mesh(turnFrontGeom, makePageMaterial(turnFrontTex, THREE.FrontSide));
  const turnBackMesh = new THREE.Mesh(turnBackGeom, makePageMaterial(turnBackTex, THREE.BackSide));
  turningLeafGroup.add(turnFrontMesh);
  turningLeafGroup.add(turnBackMesh);
  bookGroup.add(turningLeafGroup);

  let spreads: DevelopingWorkItem[] = initialItems;
  let resolvedMap: Record<string, string> = {};
  let currentIndex = 0;
  let turningActive = false;
  let turnDir: 1 | -1 = 1;
  let turnProgress = 0;
  let pendingIndex = 0;

  const paintTexture = (
    targetTex: THREE.CanvasTexture,
    spreadIdx: number,
    side: 'left' | 'right'
  ) => {
    const item = spreads[spreadIdx];
    const baseCanvas = renderCodexPageCanvas(item, side, spreadIdx, spreads.length, null);
    targetTex.image = baseCanvas;
    targetTex.needsUpdate = true;

    if (side === 'right' && item) {
      const imgSrc =
        resolvedMap[item.id] ||
        (item.imageUrl && !item.imageUrl.startsWith('idb:') ? item.imageUrl : undefined);
      if (imgSrc) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          targetTex.image = renderCodexPageCanvas(item, 'right', spreadIdx, spreads.length, img);
          targetTex.needsUpdate = true;
        };
        img.src = imgSrc;
      }
    }
  };

  const syncRestingPages = (idx: number) => {
    paintTexture(leftPageTex, idx, 'left');
    paintTexture(rightPageTex, idx, 'right');
  };

  const setSpreads = (items: DevelopingWorkItem[], resolvedImages: Record<string, string>) => {
    spreads = items;
    resolvedMap = resolvedImages;
    currentIndex = Math.max(0, Math.min(currentIndex, Math.max(0, spreads.length - 1)));
    turningActive = false;
    turningLeafGroup.visible = false;
    syncRestingPages(currentIndex);
  };

  const setPageIndex = (nextIdx: number, animateDirection: -1 | 0 | 1 = 0) => {
    const clamped = Math.max(0, Math.min(nextIdx, Math.max(0, spreads.length - 1)));
    if (animateDirection === 0 || clamped === currentIndex) {
      currentIndex = clamped;
      turningActive = false;
      turningLeafGroup.visible = false;
      syncRestingPages(currentIndex);
      return;
    }

    pendingIndex = clamped;
    turnDir = animateDirection > 0 ? 1 : -1;
    turningActive = true;
    turnProgress = turnDir === 1 ? 0 : 1;

    if (turnDir === 1) {
      paintTexture(leftPageTex, currentIndex, 'left');
      paintTexture(rightPageTex, pendingIndex, 'right');
      paintTexture(turnFrontTex, currentIndex, 'right');
      paintTexture(turnBackTex, pendingIndex, 'left');
    } else {
      paintTexture(leftPageTex, pendingIndex, 'left');
      paintTexture(rightPageTex, currentIndex, 'right');
      paintTexture(turnFrontTex, pendingIndex, 'right');
      paintTexture(turnBackTex, currentIndex, 'left');
    }

    applyPageCurlToGeometry(turnFrontGeom, pageW, pageH, turnProgress);
    applyPageCurlToGeometry(turnBackGeom, pageW, pageH, turnProgress);
    turningLeafGroup.visible = true;
  };

  const update = (dt: number, elapsedSec: number) => {
    candleLight.intensity =
      6.2 + Math.sin(elapsedSec * 7.2) * 0.45 + Math.cos(elapsedSec * 11.4) * 0.22;
    for (let i = 0; i < libraryFlames.length; i++) {
      const f = 0.9 + Math.sin(elapsedSec * 9.5 + i * 2.4) * 0.14;
      libraryFlames[i].scale.set(1, f, 1);
    }

    if (turningActive) {
      const turnSpeed = 1.65;
      turnProgress += turnDir * dt * turnSpeed;
      const done = turnDir === 1 ? turnProgress >= 1 : turnProgress <= 0;
      const clampedProg = Math.max(0, Math.min(1, turnProgress));
      const eased = clampedProg * clampedProg * (3 - 2 * clampedProg);

      applyPageCurlToGeometry(turnFrontGeom, pageW, pageH, eased);
      applyPageCurlToGeometry(turnBackGeom, pageW, pageH, eased);

      if (done) {
        turningActive = false;
        currentIndex = pendingIndex;
        turningLeafGroup.visible = false;
        syncRestingPages(currentIndex);
      }
    }
  };

  syncRestingPages(0);

  return {
    group,
    leftClickMesh,
    rightClickMesh,
    setSpreads,
    setPageIndex,
    update,
    isTurning: () => turningActive,
  };
}

// ============================================================================
// CHAMBER 3: MEDIEVAL BEDCHAMBER & ORNATE GOTHIC MAGIC MIRROR (VIDEO EDITING)
// ============================================================================
export interface MirrorScreenBounds {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: boolean;
}

export interface BedchamberMirrorRig {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
  getMirrorScreenBounds: (
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number
  ) => MirrorScreenBounds;
}

export function buildBedchamberMirrorRig(
  textures: SharedChamberTextures,
  _initialVideos: VideoWorkItem[]
): BedchamberMirrorRig {
  const origin = CHAMBER_ORIGINS.mirror;
  const group = new THREE.Group();
  group.position.set(origin.x, origin.y, origin.z);
  group.visible = false;

  const surf = textures.surface;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.cryptStoneAlbedo,
    bumpMap: surf.cryptStoneBump,
    bumpScale: 0.105,
    roughnessMap: surf.cryptStoneRoughness,
    roughness: 0.88,
    metalness: 0.08,
  });

  const oakFloorMat = new THREE.MeshStandardMaterial({
    color: 0x563925,
    map: surf.agedOakAlbedo,
    bumpMap: surf.agedOakBump,
    bumpScale: 0.055,
    roughnessMap: surf.agedOakRoughness,
    roughness: 0.68,
    metalness: 0.08,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x452819,
    map: surf.agedOakAlbedo,
    bumpMap: surf.agedOakBump,
    bumpScale: 0.045,
    roughnessMap: surf.agedOakRoughness,
    roughness: 0.56,
    metalness: 0.12,
  });

  const crimsonDamaskMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surf.damaskVelvetAlbedo,
    bumpMap: surf.damaskVelvetBump,
    bumpScale: 0.036,
    roughness: 0.88,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const ivoryLinenMat = new THREE.MeshStandardMaterial({
    color: 0xe2d8c8,
    roughness: 0.86,
    metalness: 0.02,
  });

  const antiqueGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe0b25a,
    bumpMap: surf.hammeredGoldBump,
    bumpScale: 0.022,
    roughness: 0.25,
    metalness: 0.88,
    emissive: new THREE.Color(0x4b320d),
    emissiveIntensity: 0.24,
  });

  const wroughtIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    roughness: 0.48,
    metalness: 0.82,
  });

  const arcaneGemMat = new THREE.MeshStandardMaterial({
    color: 0x6ea8ff,
    emissive: new THREE.Color(0x4d82e8),
    emissiveIntensity: 0.9,
    roughness: 0.14,
    metalness: 0.35,
  });

  // 1. Cozy Medieval Stone & Timber Bedchamber Enclosure
  const roomW = 11.4;
  const roomD = 11.0;
  const roomH = 5.6;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), oakFloorMat);
  floor.rotation.x = -Math.PI * 0.5;
  group.add(floor);

  // Woven Crimson & Gold Gothic Damask Bedroom Rug (+0.022 Y offset) with golden trim border
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 4.5), crimsonDamaskMat);
  rug.rotation.x = -Math.PI * 0.5;
  rug.position.set(-0.5, 0.022, 0.4);
  group.add(rug);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), stoneMat);
  backWall.position.set(0, roomH * 0.5, -4.4);
  group.add(backWall);

  // Molded stone pilasters framing the Magic Mirror bay on back wall
  for (const px of [-2.45, 2.45]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, roomH, 0.34), stoneMat);
    pil.position.set(px, roomH * 0.5, -4.24);
    group.add(pil);
  }

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), stoneMat);
    sideWall.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sideWall.position.set(side * (roomW * 0.5), roomH * 0.5, 0.4);
    group.add(sideWall);
  }

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), stoneMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, roomH, 0.4);
  group.add(ceiling);

  // 2. Sculpted Four-Poster Medieval Canopy Bed with Turned Posts, Arched Headboard & Tied Velvet Drapes
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-3.75, 0, -1.55);
  bedGroup.rotation.y = Math.PI * 0.5;

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.46, 3.12), walnutMat);
  bedFrame.position.set(0, 0.44, 0);
  bedGroup.add(bedFrame);

  // Gold filigree trim rail around bed base
  const bedTrim = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.06, 3.16), antiqueGoldMat);
  bedTrim.position.set(0, 0.64, 0);
  bedGroup.add(bedTrim);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.34, 2.86), ivoryLinenMat);
  mattress.position.set(0, 0.80, 0);
  bedGroup.add(mattress);

  const quilt = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.25, 2.18), crimsonDamaskMat);
  quilt.position.set(0, 0.90, 0.34);
  bedGroup.add(quilt);

  // Plump rounded bolster pillows
  for (const px of [-0.54, 0.54]) {
    const pillow = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.78, 12), ivoryLinenMat);
    pillow.rotation.z = Math.PI * 0.5;
    pillow.scale.set(1, 1, 0.78);
    pillow.position.set(px, 1.04, -1.04);
    bedGroup.add(pillow);
  }

  // Carved Gothic arched walnut headboard with brass crest
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.72, 0.15), walnutMat);
  headboard.position.set(0, 1.18, -1.48);
  bedGroup.add(headboard);
  const headArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.055, 8, 20, Math.PI),
    antiqueGoldMat
  );
  headArch.position.set(0, 1.76, -1.41);
  bedGroup.add(headArch);

  // 4 Turned LatheGeometry Walnut Canopy Posts + Gilded Finials + Gathered Crimson Velvet Corner Drapes
  const postProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.10, 0.0),
    new THREE.Vector2(0.10, 0.22),
    new THREE.Vector2(0.068, 0.45),
    new THREE.Vector2(0.095, 0.75),
    new THREE.Vector2(0.062, 1.45),
    new THREE.Vector2(0.082, 2.15),
    new THREE.Vector2(0.060, 2.95),
    new THREE.Vector2(0.095, 3.24),
    new THREE.Vector2(0.0, 3.28),
  ];
  const postGeom = new THREE.LatheGeometry(postProfile, 12);
  const drapeProfile = [
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.85),
    new THREE.Vector2(0.10, 1.48), // gathered waist tie-back
    new THREE.Vector2(0.18, 2.25),
    new THREE.Vector2(0.23, 2.75),
  ];
  const drapeGeom = new THREE.LatheGeometry(drapeProfile, 10, 0, Math.PI * 1.15);

  for (const sx of [-1.14, 1.14]) {
    for (const sz of [-1.48, 1.48]) {
      const post = new THREE.Mesh(postGeom, walnutMat);
      post.position.set(sx, 0, sz);
      bedGroup.add(post);

      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), antiqueGoldMat);
      finial.position.set(sx, 3.42, sz);
      bedGroup.add(finial);

      // Gathered velvet corner curtain tied back with a gold ring
      const drape = new THREE.Mesh(drapeGeom, crimsonDamaskMat);
      drape.position.set(sx * 0.96, 0.44, sz * 0.96);
      drape.rotation.y = Math.atan2(-sx, -sz);
      bedGroup.add(drape);

      const tieRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.016, 6, 14),
        antiqueGoldMat
      );
      tieRing.rotation.x = Math.PI * 0.5;
      tieRing.position.set(sx * 0.96, 1.92, sz * 0.96);
      bedGroup.add(tieRing);
    }
  }

  // Carved canopy cornice & crimson damask tester valance
  const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.18, 3.18), walnutMat);
  canopyTop.position.set(0, 3.24, 0);
  bedGroup.add(canopyTop);
  const canopyValance = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.22, 3.24), crimsonDamaskMat);
  canopyValance.position.set(0, 3.06, 0);
  bedGroup.add(canopyValance);
  const canopyGoldBand = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.045, 3.26), antiqueGoldMat);
  canopyGoldBand.position.set(0, 2.95, 0);
  bedGroup.add(canopyGoldBand);
  group.add(bedGroup);

  // 3. Multi-Candle Wrought-Iron & Brass Floor Candelabrum (Right Side of Bedchamber)
  const floorCand = new THREE.Group();
  floorCand.position.set(3.48, 0, -2.55);

  const standProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.10),
    new THREE.Vector2(0.11, 0.28),
    new THREE.Vector2(0.055, 0.72),
    new THREE.Vector2(0.09, 1.04),
    new THREE.Vector2(0.048, 1.48),
    new THREE.Vector2(0.14, 1.56),
  ];
  floorCand.add(new THREE.Mesh(new THREE.LatheGeometry(standProfile, 14), wroughtIronMat));

  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.68 });
  const bedFlames: THREE.Mesh[] = [];
  const floorCandlePos: Array<[number, number, number]> = [
    [0, 1.56, 0],
    [-0.22, 1.46, 0.10],
    [0.22, 1.46, -0.10],
  ];
  for (let i = 0; i < floorCandlePos.length; i++) {
    const [cx, cy, cz] = floorCandlePos[i];
    if (i > 0) {
      const arm = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.24, 0),
        new THREE.Vector3(cx * 0.6, 1.20, cz * 0.6),
        new THREE.Vector3(cx, cy - 0.02, cz),
      ]);
      floorCand.add(new THREE.Mesh(new THREE.TubeGeometry(arm, 10, 0.018, 6, false), antiqueGoldMat));
    }
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.04, 10), antiqueGoldMat);
    cup.position.set(cx, cy, cz);
    floorCand.add(cup);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.26, 10), waxMat);
    wax.position.set(cx, cy + 0.14, cz);
    floorCand.add(wax);

    const fl = new THREE.Mesh(
      new THREE.ConeGeometry(0.038, 0.14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd578 })
    );
    fl.position.set(cx, cy + 0.34, cz);
    floorCand.add(fl);
    bedFlames.push(fl);
  }
  group.add(floorCand);

  const fireLight = new THREE.PointLight(0xffb86b, 6.2, 14.5, 1.32);
  fireLight.position.set(2.9, 2.35, -1.8);
  group.add(fireLight);

  const arcaneMirrorLight = new THREE.PointLight(0x88b4ff, 4.6, 10.0, 1.38);
  arcaneMirrorLight.position.set(0, 2.45, -1.7);
  group.add(arcaneMirrorLight);

  // 4. HERO MUSEUM-GRADE ORNATE GOTHIC MAGIC MIRROR (Centered on Back Wall at z = -3.65)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0, -3.65);
  group.add(mirrorGroup);

  const glassW = 2.92;
  const glassH = 1.94;
  const glassCenterY = 2.36;

  // Carved Walnut & Stone Altar Console Pedestal with Gilded Molding & Flanking Mini-Tapers
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(glassW + 1.05, 0.16, 0.78), stoneMat);
  pedBase.position.set(0, 0.08, 0.04);
  mirrorGroup.add(pedBase);

  const pedBody = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.88, 0.62, 0.64), walnutMat);
  pedBody.position.set(0, 0.47, 0.02);
  mirrorGroup.add(pedBody);

  const pedTop = new THREE.Mesh(new THREE.BoxGeometry(glassW + 1.02, 0.12, 0.74), stoneMat);
  pedTop.position.set(0, 0.84, 0.04);
  mirrorGroup.add(pedTop);

  const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.94, 0.045, 0.68), antiqueGoldMat);
  pedTrim.position.set(0, 0.76, 0.04);
  mirrorGroup.add(pedTrim);

  // Dark carved backing frame behind mirror glass
  const frameBack = new THREE.Mesh(
    new THREE.BoxGeometry(glassW + 0.56, glassH + 0.54, 0.18),
    walnutMat
  );
  frameBack.position.set(0, glassCenterY, -0.06);
  mirrorGroup.add(frameBack);

  // Sculpted Fluted Antique-Gold Columns with LatheGeometry Bases & Capitals
  const colCapProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.07),
    new THREE.Vector2(0.12, 0.14),
    new THREE.Vector2(0.15, 0.22),
    new THREE.Vector2(0.11, 0.28),
  ];
  const colCapGeom = new THREE.LatheGeometry(colCapProfile, 14);
  for (const sx of [-1, 1]) {
    const cx = sx * (glassW * 0.5 + 0.17);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.118, glassH + 0.46, 14),
      antiqueGoldMat
    );
    col.position.set(cx, glassCenterY, 0.06);
    mirrorGroup.add(col);

    const base = new THREE.Mesh(colCapGeom, antiqueGoldMat);
    base.position.set(cx, glassCenterY - glassH * 0.5 - 0.28, 0.06);
    mirrorGroup.add(base);

    const cap = new THREE.Mesh(colCapGeom, antiqueGoldMat);
    cap.rotation.x = Math.PI;
    cap.position.set(cx, glassCenterY + glassH * 0.5 + 0.28, 0.06);
    mirrorGroup.add(cap);

    // Sculpted gilded corner rosettes at all 4 mirror corners
    for (const sy of [-1, 1]) {
      const ros = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.025, 6, 14),
        antiqueGoldMat
      );
      ros.position.set(cx, glassCenterY + sy * (glassH * 0.5 + 0.16), 0.16);
      mirrorGroup.add(ros);
    }
  }

  // Double-tiered sculpted baroque top & bottom cornices
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.72, 0.18, 0.24), antiqueGoldMat);
  topBar.position.set(0, glassCenterY + glassH * 0.5 + 0.16, 0.06);
  mirrorGroup.add(topBar);

  const topLip = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.86, 0.08, 0.28), antiqueGoldMat);
  topLip.position.set(0, glassCenterY + glassH * 0.5 + 0.28, 0.07);
  mirrorGroup.add(topLip);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.72, 0.20, 0.26), antiqueGoldMat);
  botBar.position.set(0, glassCenterY - glassH * 0.5 - 0.16, 0.06);
  mirrorGroup.add(botBar);

  // Ornate Pointed Gothic Filigree Crown Arch + Symmetrical Gold S-Scroll Tendrils + Glowing Arcane Sapphire Gem!
  const crownY = glassCenterY + glassH * 0.5 + 0.28;
  const gothicCrownPts: THREE.Vector3[] = [];
  for (let s = 0; s <= 16; s++) {
    const t = s / 16;
    const x = -0.78 + t * 1.56;
    const dx = Math.abs(t - 0.5) * 2.0;
    const y = crownY + (1.0 - Math.pow(dx, 1.4)) * 0.68;
    gothicCrownPts.push(new THREE.Vector3(x, y, 0.07));
  }
  mirrorGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gothicCrownPts), 22, 0.056, 10, false),
      antiqueGoldMat
    )
  );

  // Inner filigree trefoil arch + flanking symmetrical baroque S-scroll filigree wings
  const innerArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.032, 8, 18, Math.PI),
    antiqueGoldMat
  );
  innerArch.position.set(0, crownY + 0.02, 0.08);
  mirrorGroup.add(innerArch);

  for (const sx of [-1, 1]) {
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.58, crownY + 0.36, 0.08),
      new THREE.Vector3(sx * 0.96, crownY + 0.34, 0.09),
      new THREE.Vector3(sx * 1.24, crownY + 0.12, 0.08),
      new THREE.Vector3(sx * 1.44, crownY + 0.20, 0.08),
    ]);
    mirrorGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 14, 0.032, 8, false), antiqueGoldMat)
    );
  }

  // Luminous Faceted Arcane Crystal Gem + Gold Crown Halo at Apex
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), arcaneGemMat);
  crownGem.scale.set(0.85, 1.25, 0.72);
  crownGem.position.set(0, crownY + 0.72, 0.09);
  mirrorGroup.add(crownGem);

  const gemSetting = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.024, 6, 14),
    antiqueGoldMat
  );
  gemSetting.position.set(0, crownY + 0.72, 0.08);
  mirrorGroup.add(gemSetting);

  // Enchanted Liquid-Mercury Magic Mirror Glass Surface Shader
  const mirrorShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ripple = sin(r * 11.0 - uTime * 2.1 + sin(p.x * 4.0 + uTime * 0.9)) * 0.5 + 0.5;
        float edgeGlow = smoothstep(0.55, 1.02, r);
        vec3 baseCol = vec3(0.05, 0.065, 0.11);
        vec3 silverSwirl = vec3(0.24, 0.34, 0.52);
        vec3 goldRim = vec3(0.86, 0.68, 0.34);
        vec3 col = mix(baseCol, silverSwirl, ripple * 0.26);
        col = mix(col, goldRim, edgeGlow * 0.36);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(glassW, glassH), mirrorShaderMat);
  mirrorGlass.position.set(0, glassCenterY, 0.08);
  mirrorGroup.add(mirrorGlass);

  // Corner anchors in world space for projecting the exact Magic Mirror viewport rect
  const cornerTL = new THREE.Vector3();
  const cornerBR = new THREE.Vector3();

  const getMirrorScreenBounds = (
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number
  ): MirrorScreenBounds => {
    cornerTL
      .set(origin.x - glassW * 0.5, origin.y + glassCenterY + glassH * 0.5, origin.z - 3.57)
      .project(camera);
    cornerBR
      .set(origin.x + glassW * 0.5, origin.y + glassCenterY - glassH * 0.5, origin.z - 3.57)
      .project(camera);

    if (cornerTL.z > 1 || cornerBR.z > 1) {
      return { left: 0, top: 0, width: 0, height: 0, visible: false };
    }

    const left = ((cornerTL.x + 1) * 0.5) * viewportW;
    const right = ((cornerBR.x + 1) * 0.5) * viewportW;
    const top = ((1 - cornerTL.y) * 0.5) * viewportH;
    const bottom = ((1 - cornerBR.y) * 0.5) * viewportH;

    return {
      left: Math.round(left),
      top: Math.round(top),
      width: Math.max(0, Math.round(right - left)),
      height: Math.max(0, Math.round(bottom - top)),
      visible: right > left + 80 && bottom > top + 60,
    };
  };

  const update = (elapsedSec: number) => {
    mirrorShaderMat.uniforms.uTime.value = elapsedSec;
    fireLight.intensity =
      5.8 + Math.sin(elapsedSec * 5.8) * 0.45 + Math.cos(elapsedSec * 9.3) * 0.25;
    arcaneMirrorLight.intensity = 4.4 + Math.sin(elapsedSec * 2.4) * 0.35;
    crownGem.rotation.y = elapsedSec * 0.65;
    for (let i = 0; i < bedFlames.length; i++) {
      const f = 0.9 + Math.sin(elapsedSec * 8.8 + i * 2.3) * 0.14;
      bedFlames[i].scale.set(1, f, 1);
    }
  };

  return { group, update, getMirrorScreenBounds };
}
