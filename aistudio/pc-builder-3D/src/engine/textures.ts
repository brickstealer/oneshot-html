import * as THREE from 'three';
import { HardwarePart } from '../game/catalog';
import { PostDiagnosticResult } from '../game/rules';

const textureCache = new Map<string, THREE.CanvasTexture>();

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Anti-static ESD blue-charcoal technician workbench mat with metric grid */
export function createEsdMatTexture(anisotropy: number): THREE.CanvasTexture {
  const key = 'esd_mat';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#182430';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle rubber micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let i = 0; i < 3000; i++) {
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2);
  }

  // Metric calibration grid
  ctx.strokeStyle = 'rgba(125, 195, 235, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 488);
    ctx.stroke();
  }
  for (let y = 32; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(1000, y);
    ctx.stroke();
  }

  // Outer technical border
  ctx.strokeStyle = 'rgba(148, 210, 245, 0.34)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 984, 472);

  // ESD corner markings
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ESD SAFE WORKSTATION · 10^6 OHM', 38, 466);
  ctx.fillText('ANTI-STATIC ASSEMBLY MAT', 710, 466);

  const tex = finalizeTexture(canvas, anisotropy, true);
  textureCache.set(key, tex);
  return tex;
}

/** Realistic wood workbench surface texture */
export function createWoodBenchTexture(anisotropy: number): THREE.CanvasTexture {
  const key = 'wood_bench';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a3626';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const shade = Math.sin(y * 0.08) * 10 + (Math.random() - 0.5) * 12;
    ctx.fillStyle = `rgb(${74 + shade}, ${54 + shade * 0.75}, ${38 + shade * 0.6})`;
    ctx.fillRect(0, y, 512, 2);
  }

  // Plank seams
  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  for (let y = 128; y < 512; y += 128) {
    ctx.fillRect(0, y, 512, 3);
  }

  const tex = finalizeTexture(canvas, anisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  textureCache.set(key, tex);
  return tex;
}

/** Corrugated cardboard texture with bold Russian category label */
export function createBoxLabelTexture(
  title: string,
  accentColor: string,
  anisotropy: number
): THREE.CanvasTexture {
  const key = `box_${title}_${accentColor}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Kraft cardboard base
  ctx.fillStyle = '#9c7850';
  ctx.fillRect(0, 0, 512, 256);

  // Cardboard fiber grain
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70,45,20,0.08)' : 'rgba(220,190,145,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 8, 2);
  }

  // Tape strip across top
  ctx.fillStyle = 'rgba(225, 200, 155, 0.35)';
  ctx.fillRect(0, 0, 512, 24);

  // White industrial shipping sticker
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(36, 56, 440, 144);

  // Accent bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(36, 56, 440, 20);

  // Category title in Cyrillic
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 132);

  // Barcode lines at bottom of sticker
  ctx.fillStyle = '#1e293b';
  for (let x = 70; x < 442; x += 7) {
    const w = (x * 13) % 5 === 0 ? 4 : 2;
    ctx.fillRect(x, 168, w, 20);
  }

  const tex = finalizeTexture(canvas, anisotropy, true);
  textureCache.set(key, tex);
  return tex;
}

/** Realistic PCB circuit board surface with copper traces, solder pads, and model silkscreen */
export function createPcbTexture(
  part: HardwarePart,
  anisotropy: number
): THREE.CanvasTexture {
  const key = `pcb_${part.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = part.visual.pcbColor ?? '#151b22';
  ctx.fillRect(0, 0, 512, 512);

  // Copper routing traces
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const x1 = 24 + ((i * 37) % 460);
    const y1 = 24 + ((i * 53) % 460);
    const len = 60 + ((i * 29) % 140);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + len * 0.6, y1);
    ctx.lineTo(x1 + len * 0.6 + 24, y1 + 24);
    ctx.stroke();

    // Solder via pad
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(x1, y1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Accent diagonal design stripe
  ctx.fillStyle = part.visual.accentColor;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.lineTo(240, 512);
  ctx.lineTo(160, 512);
  ctx.lineTo(0, 425);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Silkscreen brand & model
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(part.brand.toUpperCase(), 32, 435);
  ctx.fillStyle = part.visual.accentColor;
  ctx.font = 'bold 22px monospace';
  ctx.fillText(part.shortLabel, 32, 468);
  if (part.socket) {
    ctx.fillStyle = 'rgba(226,232,240,0.65)';
    ctx.font = '16px monospace';
    ctx.fillText(`${part.socket} / ${part.ramType ?? ''}`, 32, 494);
  }

  const tex = finalizeTexture(canvas, anisotropy, true);
  textureCache.set(key, tex);
  return tex;
}

/** Crisp laser-etched IHS / component label sticker texture */
export function createPartStickerTexture(
  part: HardwarePart,
  anisotropy: number
): THREE.CanvasTexture {
  const key = `sticker_${part.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = part.visual.primaryColor;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = part.visual.accentColor;
  ctx.fillRect(0, 0, 256, 16);

  const isLightBg =
    part.visual.primaryColor.startsWith('#c') ||
    part.visual.primaryColor.startsWith('#d') ||
    part.visual.primaryColor.startsWith('#e') ||
    part.visual.primaryColor.startsWith('#f');

  ctx.fillStyle = isLightBg ? '#0f172a' : '#f8fafc';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(part.brand, 128, 52);

  ctx.font = 'bold 26px monospace';
  ctx.fillText(part.shortLabel, 128, 86);

  ctx.fillStyle = isLightBg ? '#334155' : '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText(part.specSummary.slice(0, 24), 128, 112);

  const tex = finalizeTexture(canvas, anisotropy, true);
  textureCache.set(key, tex);
  return tex;
}

/** Procedural soft radial shadow disc texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.24)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** Dynamic 3D Monitor screen controller rendering real-time BIOS / POST / OS Bench screens */
export class MonitorScreenRenderer {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;

  constructor(anisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 320;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = anisotropy;
    this.renderStandby(1);
  }

  public renderStandby(orderNumber: number) {
    const ctx = this.ctx;
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 284);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('НЕТ СИГНАЛА · HDMI 1', 256, 138);

    ctx.fillStyle = '#334155';
    ctx.font = '15px monospace';
    ctx.fillText(`ЗАКАЗ #${orderNumber} · СОБЕРИТЕ ПК И НАЖМИТЕ ПИТАНИЕ`, 256, 174);
    this.texture.needsUpdate = true;
  }

  public renderPostResult(post: PostDiagnosticResult, orderNumber: number) {
    const ctx = this.ctx;

    if (!post.success) {
      // BIOS / Hardware Error Screen
      ctx.fillStyle = '#18090c';
      ctx.fillRect(0, 0, 512, 320);

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, 0, 512, 46);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`BIOS DIAGNOSTIC · ${post.headline}`, 18, 30);

      ctx.fillStyle = '#fca5a5';
      ctx.font = '15px monospace';
      post.details.slice(0, 6).forEach((line, i) => {
        ctx.fillText(line.slice(0, 52), 20, 84 + i * 28);
      });

      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px monospace';
      ctx.fillText(
        `НАГРУЗКА: ~${post.estimatedDrawW}W   |   БП: ${post.psuWattage}W`,
        20,
        292
      );
      this.texture.needsUpdate = true;
      return;
    }

    if (!post.orderMatched) {
      // Booted but wrong parts for order
      ctx.fillStyle = '#15130a';
      ctx.fillRect(0, 0, 512, 320);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, 512, 46);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 19px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('UEFI POST OK · ПРОВЕРКА ЗАКАЗА', 18, 30);

      ctx.fillStyle = '#fde68a';
      ctx.font = '15px monospace';
      post.details.slice(0, 7).forEach((line, i) => {
        ctx.fillText(line.slice(0, 54), 18, 80 + i * 28);
      });
      this.texture.needsUpdate = true;
      return;
    }

    // Full Success OS + Benchmark Pass!
    ctx.fillStyle = '#07171f';
    ctx.fillRect(0, 0, 512, 320);

    // Header bar
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, 512, 46);
    ctx.fillStyle = '#042f2e';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`BENCHMARK PASS · ЗАКАЗ #${orderNumber}`, 18, 30);

    // Telemetry lines
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '15px monospace';
    post.details.forEach((line, i) => {
      ctx.fillText(line.slice(0, 54), 20, 86 + i * 30);
    });

    // Stability bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 224, 472, 24);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(20, 224, 472, 24);
    ctx.fillStyle = '#022c22';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STRESS TEST 100% — СИСТЕМА СТАБИЛЬНА', 256, 241);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('ГОТОВО К ВЫДАЧЕ КЛИЕНТУ', 256, 286);

    this.texture.needsUpdate = true;
  }
}
