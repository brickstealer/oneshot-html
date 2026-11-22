import * as THREE from 'three';
import { BiomeId } from '../game/types';

export interface BiomeTextureSet {
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  secretWallMap: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
}

function seededNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeat = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawStoneFlagstones(
  colorCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  biome: BiomeId,
  size: number
) {
  const palettes: Record<
    BiomeId,
    { base: [number, number, number]; mortar: string; vein: string; moss?: string }
  > = {
    crypt: {
      base: [66, 68, 76],
      mortar: '#17181d',
      vein: 'rgba(180, 175, 165, 0.12)',
    },
    crimson: {
      base: [62, 42, 44],
      mortar: '#2b0e0c',
      vein: 'rgba(255, 86, 48, 0.32)',
    },
    blight: {
      base: [48, 62, 56],
      mortar: '#121c18',
      vein: 'rgba(84, 212, 146, 0.18)',
      moss: 'rgba(54, 118, 76, 0.34)',
    },
    obsidian: {
      base: [42, 38, 56],
      mortar: '#12101b',
      vein: 'rgba(218, 176, 98, 0.34)',
    },
  };

  const pal = palettes[biome];

  // Fill mortar background
  colorCtx.fillStyle = pal.mortar;
  colorCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#181818';
  bumpCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const rowH = size / rows;

  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 3;
    const colW = size / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.35;

    for (let c = -1; c <= cols; c++) {
      const n = seededNoise(c + r * 11, r * 17, biome.length * 13);
      const x = c * colW + offset;
      const y = r * rowH;
      const pad = 5;
      const w = colW - pad * 2;
      const h = rowH - pad * 2;

      const delta = Math.round((n - 0.5) * 26);
      const cr = Math.max(15, Math.min(230, pal.base[0] + delta));
      const cg = Math.max(15, Math.min(230, pal.base[1] + delta));
      const cb = Math.max(15, Math.min(230, pal.base[2] + delta));

      // Stone slab body
      colorCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
      colorCtx.fillRect(x + pad, y + pad, w, h);

      // Bevel highlight top-left & shadow bottom-right
      colorCtx.fillStyle = 'rgba(255,245,230,0.09)';
      colorCtx.fillRect(x + pad, y + pad, w, 4);
      colorCtx.fillRect(x + pad, y + pad, 4, h);
      colorCtx.fillStyle = 'rgba(0,0,0,0.22)';
      colorCtx.fillRect(x + pad, y + pad + h - 5, w, 5);
      colorCtx.fillRect(x + pad + w - 5, y + pad, 5, h);

      // Bump height
      const bVal = 175 + Math.round((n - 0.5) * 40);
      bumpCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bumpCtx.fillRect(x + pad + 2, y + pad + 2, w - 4, h - 4);

      // Fine chisel speckles & stone grain
      for (let s = 0; s < 35; s++) {
        const sx = x + pad + seededNoise(s, c + r * 7, 1) * w;
        const sy = y + pad + seededNoise(c, s + r * 9, 2) * h;
        const sr = 1 + seededNoise(s, r, 3) * 3.5;
        const dark = seededNoise(s, c, 4) > 0.5;
        colorCtx.fillStyle = dark ? 'rgba(0,0,0,0.14)' : 'rgba(255,250,240,0.07)';
        colorCtx.fillRect(sx, sy, sr, sr);
        bumpCtx.fillStyle = dark ? 'rgba(60,60,60,0.35)' : 'rgba(240,240,240,0.22)';
        bumpCtx.fillRect(sx, sy, sr, sr);
      }

      // Cracks on selected slabs
      if (n > 0.58) {
        colorCtx.strokeStyle = 'rgba(0,0,0,0.38)';
        colorCtx.lineWidth = 1.6;
        colorCtx.beginPath();
        colorCtx.moveTo(x + pad + w * 0.2, y + pad + h * 0.15);
        colorCtx.lineTo(x + pad + w * 0.48, y + pad + h * 0.52);
        colorCtx.lineTo(x + pad + w * 0.78, y + pad + h * 0.72);
        colorCtx.stroke();

        bumpCtx.strokeStyle = '#252525';
        bumpCtx.lineWidth = 2;
        bumpCtx.beginPath();
        bumpCtx.moveTo(x + pad + w * 0.2, y + pad + h * 0.15);
        bumpCtx.lineTo(x + pad + w * 0.48, y + pad + h * 0.52);
        bumpCtx.lineTo(x + pad + w * 0.78, y + pad + h * 0.72);
        bumpCtx.stroke();
      }
    }
  }

  // Biome-specific surface inlays
  if (biome === 'crimson') {
    // Glowing magma fissures in seams
    colorCtx.strokeStyle = pal.vein;
    colorCtx.lineWidth = 3;
    for (let r = 1; r < rows; r++) {
      colorCtx.beginPath();
      colorCtx.moveTo(0, r * rowH);
      colorCtx.lineTo(size, r * rowH);
      colorCtx.stroke();
    }
  } else if (biome === 'obsidian') {
    // Geometric bronze filigree border inlay
    colorCtx.strokeStyle = pal.vein;
    colorCtx.lineWidth = 2.5;
    colorCtx.strokeRect(18, 18, size - 36, size - 36);
    colorCtx.beginPath();
    colorCtx.moveTo(size / 2, 18);
    colorCtx.lineTo(size - 18, size / 2);
    colorCtx.lineTo(size / 2, size - 18);
    colorCtx.lineTo(18, size / 2);
    colorCtx.closePath();
    colorCtx.stroke();
  } else if (biome === 'blight' && pal.moss) {
    for (let i = 0; i < 14; i++) {
      const mx = seededNoise(i, 3, 9) * size;
      const my = seededNoise(5, i, 11) * size;
      const rad = 18 + seededNoise(i, i, 17) * 34;
      const grad = colorCtx.createRadialGradient(mx, my, 2, mx, my, rad);
      grad.addColorStop(0, pal.moss);
      grad.addColorStop(1, 'rgba(30,70,45,0)');
      colorCtx.fillStyle = grad;
      colorCtx.beginPath();
      colorCtx.arc(mx, my, rad, 0, Math.PI * 2);
      colorCtx.fill();
    }
  }
}

function drawWallMasonry(
  colorCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  biome: BiomeId,
  size: number,
  withSecretRunes: boolean
) {
  const baseTone: Record<BiomeId, [number, number, number]> = {
    crypt: [54, 57, 68],
    crimson: [58, 36, 39],
    blight: [40, 52, 47],
    obsidian: [34, 31, 48],
  };
  const rgb = baseTone[biome];

  colorCtx.fillStyle = '#111116';
  colorCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#141414';
  bumpCtx.fillRect(0, 0, size, size);

  const courses = 6;
  const courseH = size / courses;

  for (let r = 0; r < courses; r++) {
    const blocks = 4;
    const bw = size / blocks;
    const shift = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= blocks; c++) {
      const n = seededNoise(c * 7 + r, r * 13, 41);
      const d = Math.round((n - 0.5) * 24);
      const x = c * bw + shift;
      const y = r * courseH;
      const pad = 4;

      colorCtx.fillStyle = `rgb(${rgb[0] + d},${rgb[1] + d},${rgb[2] + d})`;
      colorCtx.fillRect(x + pad, y + pad, bw - pad * 2, courseH - pad * 2);

      // Chiseled upper rim light
      colorCtx.fillStyle = 'rgba(255,240,220,0.08)';
      colorCtx.fillRect(x + pad, y + pad, bw - pad * 2, 4);
      // Grime gradient at lower wall base
      const darkBase = (r / courses) * 0.25;
      colorCtx.fillStyle = `rgba(0,0,0,${darkBase.toFixed(2)})`;
      colorCtx.fillRect(x + pad, y + pad, bw - pad * 2, courseH - pad * 2);

      const bv = 165 + Math.round((n - 0.5) * 45);
      bumpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bumpCtx.fillRect(x + pad + 2, y + pad + 2, bw - pad * 2 - 4, courseH - pad * 2 - 4);
    }
  }

  // Carved horizontal cornice band near top
  colorCtx.fillStyle = 'rgba(220, 195, 155, 0.12)';
  colorCtx.fillRect(0, 44, size, 12);
  bumpCtx.fillStyle = '#efefef';
  bumpCtx.fillRect(0, 44, size, 12);

  if (withSecretRunes) {
    // Delicate golden-amber hairline fissure & hidden runic sigil on cracked secret wall
    colorCtx.strokeStyle = 'rgba(240, 186, 92, 0.72)';
    colorCtx.lineWidth = 3.5;
    colorCtx.beginPath();
    colorCtx.moveTo(size * 0.5, size * 0.15);
    colorCtx.lineTo(size * 0.45, size * 0.42);
    colorCtx.lineTo(size * 0.55, size * 0.64);
    colorCtx.lineTo(size * 0.49, size * 0.88);
    colorCtx.stroke();

    // Carved diamond rune at center
    colorCtx.strokeStyle = 'rgba(255, 212, 128, 0.85)';
    colorCtx.lineWidth = 3;
    colorCtx.beginPath();
    colorCtx.moveTo(size * 0.5, size * 0.34);
    colorCtx.lineTo(size * 0.62, size * 0.5);
    colorCtx.lineTo(size * 0.5, size * 0.66);
    colorCtx.lineTo(size * 0.38, size * 0.5);
    colorCtx.closePath();
    colorCtx.stroke();
  }
}

function createMetalBump(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = seededNoise(i, 1, 7) * 256;
    const y = seededNoise(2, i, 9) * 256;
    const v = 100 + Math.round(seededNoise(i, i, 13) * 60);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, 24, 1.5);
  }
  return finalizeTexture(canvas, false, anisotropy, 2);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createBiomeTextureSet(biome: BiomeId, maxAnisotropy: number): BiomeTextureSet {
  const [flColC, flColCtx] = makeCanvas(512);
  const [flBmpC, flBmpCtx] = makeCanvas(512);
  drawStoneFlagstones(flColCtx, flBmpCtx, biome, 512);

  const [wlColC, wlColCtx] = makeCanvas(512);
  const [wlBmpC, wlBmpCtx] = makeCanvas(512);
  drawWallMasonry(wlColCtx, wlBmpCtx, biome, 512, false);

  const [swColC, swColCtx] = makeCanvas(512);
  const [, swBmpCtx] = makeCanvas(512);
  drawWallMasonry(swColCtx, swBmpCtx, biome, 512, true);

  return {
    floorMap: finalizeTexture(flColC, true, maxAnisotropy, 1),
    floorBump: finalizeTexture(flBmpC, false, maxAnisotropy, 1),
    wallMap: finalizeTexture(wlColC, true, maxAnisotropy, 1),
    wallBump: finalizeTexture(wlBmpC, false, maxAnisotropy, 1),
    secretWallMap: finalizeTexture(swColC, true, maxAnisotropy, 1),
    metalBump: createMetalBump(maxAnisotropy),
    contactShadowMap: createContactShadowTexture(),
  };
}

export function disposeBiomeTextureSet(set: BiomeTextureSet) {
  set.floorMap.dispose();
  set.floorBump.dispose();
  set.wallMap.dispose();
  set.wallBump.dispose();
  set.secretWallMap.dispose();
  set.metalBump.dispose();
  set.contactShadowMap.dispose();
}
