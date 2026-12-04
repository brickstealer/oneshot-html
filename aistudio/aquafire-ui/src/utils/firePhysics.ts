import { clamp } from './buoyancy';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface CardEmitterSegment {
  /** Normalized left X in [0..1] */
  x0: number;
  /** Normalized right X in [0..1] */
  x1: number;
  /** Normalized WebGL bottom-up Y in [0..1] (0 = bottom of viewport, 1 = top) */
  y: number;
  /** Relative intensity [0..1] */
  intensity: number;
}

export interface SparkStreak {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  thickness: number;
  life: number;
  maxLife: number;
  heat: number;
  seed: number;
}

/**
 * Physically-inspired blackbody thermal color ramp for fire rendering.
 * Maps normalized heat [0..1] from transparent soot -> deep crimson -> vivid orange -> gold -> white-hot core.
 */
export function sampleBlackbodyFire(heat: number): RgbColor {
  const h = clamp(heat, 0, 1);
  if (h < 0.25) {
    const t = h / 0.25;
    return {
      r: Math.round(145 * t),
      g: Math.round(16 * t),
      b: Math.round(2 * t),
    };
  }
  if (h < 0.58) {
    const t = (h - 0.25) / 0.33;
    return {
      r: Math.round(145 + 110 * t),
      g: Math.round(16 + 108 * t),
      b: Math.round(2 + 12 * t),
    };
  }
  if (h < 0.84) {
    const t = (h - 0.58) / 0.26;
    return {
      r: 255,
      g: Math.round(124 + 104 * t),
      b: Math.round(14 + 92 * t),
    };
  }
  const t = (h - 0.84) / 0.16;
  return {
    r: 255,
    g: Math.round(228 + 27 * t),
    b: Math.round(106 + 134 * t),
  };
}

/**
 * Converts visible DOM bounding rects of floating cards into normalized WebGL
 * top-edge emitter segments (bottom-up Y) so turbulent flames lick directly off card rims.
 */
export function buildCardEmitterSegments(
  rects: Array<{ left: number; top: number; width: number; height: number }>,
  viewportWidth: number,
  viewportHeight: number,
  maxSegments = 8,
): CardEmitterSegment[] {
  if (viewportWidth <= 0 || viewportHeight <= 0) return [];

  const segments: CardEmitterSegment[] = [];
  for (const r of rects) {
    if (segments.length >= maxSegments) break;
    if (r.width < 120 || r.height < 64) continue;
    // Only emit from cards whose top rim sits cleanly inside the visible viewport
    if (r.top < 56 || r.top > viewportHeight - 24) continue;

    const pad = Math.min(28, r.width * 0.12);
    const x0 = clamp((r.left + pad) / viewportWidth, 0.02, 0.98);
    const x1 = clamp((r.left + r.width - pad) / viewportWidth, x0 + 0.02, 0.99);
    // Flip Y for WebGL UV space (0 = bottom, 1 = top)
    const y = clamp(1 - r.top / viewportHeight, 0.04, 0.94);

    segments.push({
      x0: Number(x0.toFixed(4)),
      x1: Number(x1.toFixed(4)),
      y: Number(y.toFixed(4)),
      intensity: r.width > 340 ? 0.95 : 0.72,
    });
  }

  return segments;
}

/**
 * Advances motion-blurred incandescent fire sparks with convective curl turbulence.
 */
export function stepSparkStreaks(
  sparks: SparkStreak[],
  dtSec: number,
  timeSec: number,
): SparkStreak[] {
  const safeDt = clamp(dtSec, 0, 0.08);
  const next: SparkStreak[] = [];

  for (const s of sparks) {
    const life = s.life + safeDt;
    if (life >= s.maxLife) continue;

    const curlX =
      Math.sin(timeSec * 5.2 + s.seed * 17.3 + s.y * 0.015) * 65 +
      Math.cos(timeSec * 8.4 + s.seed * 9.1) * 28;
    const vx = s.vx * (1 - safeDt * 1.4) + curlX * safeDt;
    const vy = s.vy - 42 * safeDt; // buoyant thermal acceleration upward

    const x = s.x + vx * safeDt;
    const y = s.y + vy * safeDt;
    const progress = life / s.maxLife;
    const heat = clamp(1 - progress * 0.85, 0.08, 1);

    next.push({
      ...s,
      prevX: s.x,
      prevY: s.y,
      x,
      y,
      vx,
      vy,
      life,
      heat: Number(heat.toFixed(4)),
    });
  }

  return next;
}
