export type ElementTheme = 'water' | 'fire';

export interface BuoyancySample {
  y: number;
  x: number;
  rotation: number;
}

export interface HoverTiltResult {
  rotateX: number;
  rotateY: number;
  shiftX: number;
  shiftY: number;
  glintX: number;
  glintY: number;
}

export interface SurfaceRipple {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
  lineWidth: number;
  kind: 'click' | 'hover' | 'ambient';
}

export interface FireParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'ember' | 'smoke' | 'flame';
  hueOffset: number;
}

export interface WaterBubble {
  x: number;
  y: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface ParallaxRange {
  fromY: number;
  toY: number;
  depth: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes symmetric vertical ScrollTrigger parallax travel centered around 0
 * so floating cards and background planes pass through their natural layout
 * alignment at mid-viewport while creating smooth depth separation on scroll.
 */
export function computeParallaxRange(depth: number, travelPx = 38): ParallaxRange {
  const clampedDepth = clamp(depth, -1, 1);
  const clampedTravel = clamp(travelPx, 0, 180);
  const half = Number((clampedDepth * clampedTravel).toFixed(2));
  return {
    fromY: half,
    toY: Number((-half).toFixed(2)),
    depth: Number(clampedDepth.toFixed(3)),
  };
}

/**
 * Computes organic multi-harmonic floating displacement for an object resting on fluid.
 * Water uses smooth low-frequency swell; Fire uses slightly crisper thermal updraft wobble.
 */
export function sampleBuoyancy(
  timeSec: number,
  phaseOffset: number,
  amplitude = 6,
  theme: ElementTheme = 'water',
): BuoyancySample {
  const freq = theme === 'water' ? 0.85 : 1.15;
  const t = timeSec * freq + phaseOffset;
  const primaryY = Math.sin(t) * amplitude;
  const harmonicY = Math.sin(t * 2.13 + phaseOffset * 0.7) * (amplitude * 0.24);
  const driftX = Math.cos(t * 0.62 + phaseOffset) * (amplitude * 0.45);
  const rotation =
    Math.sin(t * 0.78 + phaseOffset * 1.2) * (theme === 'water' ? 1.15 : 0.85);

  return {
    y: Number((primaryY + harmonicY).toFixed(3)),
    x: Number(driftX.toFixed(3)),
    rotation: Number(rotation.toFixed(3)),
  };
}

/**
 * Computes realistic buoyancy tilt, wake displacement, and specular light glint
 * coordinates (0..100%) based on cursor position relative to an element's bounding rect.
 */
export function computeHoverTilt(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxTiltDeg = 5.5,
  maxShiftPx = 7,
): HoverTiltResult {
  if (rect.width <= 0 || rect.height <= 0) {
    return {
      rotateX: 0,
      rotateY: 0,
      shiftX: 0,
      shiftY: 0,
      glintX: 50,
      glintY: 50,
    };
  }

  const normX = clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
  const normY = clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1);

  const rotateX = Number((-normY * maxTiltDeg).toFixed(3));
  const rotateY = Number((normX * maxTiltDeg).toFixed(3));
  const shiftX = Number((-normX * maxShiftPx).toFixed(3));
  const shiftY = Number((-normY * maxShiftPx).toFixed(3));

  const glintX = Number(clamp(((normX + 1) / 2) * 100, 0, 100).toFixed(2));
  const glintY = Number(clamp(((normY + 1) / 2) * 100, 0, 100).toFixed(2));

  return { rotateX, rotateY, shiftX, shiftY, glintX, glintY };
}

/**
 * Advances active surface ripples by dt (seconds) and prunes fully faded ripples.
 */
export function stepRipples(ripples: SurfaceRipple[], dtSec: number): SurfaceRipple[] {
  const safeDt = clamp(dtSec, 0, 0.1);
  const next: SurfaceRipple[] = [];

  for (const r of ripples) {
    const nextRadius = r.radius + r.speed * safeDt;
    const progress = clamp(nextRadius / r.maxRadius, 0, 1);
    const alpha = Number(
      ((1 - progress) * (1 - progress) * (r.kind === 'click' ? 0.65 : 0.34)).toFixed(4),
    );

    if (progress < 1 && alpha > 0.008) {
      next.push({
        ...r,
        radius: nextRadius,
        alpha,
      });
    }
  }

  return next;
}

/**
 * Advances rising aquatic bubbles with gentle horizontal buoyancy wobble.
 */
export function stepWaterBubbles(
  bubbles: WaterBubble[],
  dtSec: number,
  timeSec: number,
): WaterBubble[] {
  const safeDt = clamp(dtSec, 0, 0.1);
  const next: WaterBubble[] = [];

  for (const b of bubbles) {
    const life = b.life + safeDt;
    if (life >= b.maxLife) continue;

    const progress = life / b.maxLife;
    const wobble = Math.sin(timeSec * 3.1 + b.wobblePhase) * 16;
    const x = b.x + wobble * safeDt;
    const y = b.y + b.vy * safeDt;
    const fadeIn = clamp(progress * 5, 0, 1);
    const fadeOut = 1 - progress * progress;

    next.push({
      ...b,
      x,
      y,
      life,
      alpha: Number((fadeIn * fadeOut * 0.72).toFixed(4)),
    });
  }

  return next;
}

/**
 * Advances flames, embers, and rising smoke wisps for Fire mode.
 */
export function stepFireParticles(
  particles: FireParticle[],
  dtSec: number,
  timeSec: number,
): FireParticle[] {
  const safeDt = clamp(dtSec, 0, 0.1);
  const next: FireParticle[] = [];

  for (const p of particles) {
    const life = p.life + safeDt;
    if (life >= p.maxLife) continue;

    const progress = life / p.maxLife;
    const swayFreq = p.kind === 'flame' ? 6.5 : p.kind === 'ember' ? 4.2 : 1.4;
    const swayAmp = p.kind === 'flame' ? 22 : p.kind === 'ember' ? 28 : 14;
    const sway = Math.sin(timeSec * swayFreq + p.hueOffset * 10) * swayAmp;
    const x = p.x + (p.vx + sway) * safeDt;
    const y = p.y + p.vy * safeDt;
    const radius =
      p.kind === 'smoke'
        ? p.radius + 16 * safeDt
        : p.kind === 'flame'
          ? Math.max(2, p.radius * (1 - safeDt * 0.65))
          : Math.max(0.6, p.radius * (1 - safeDt * 0.25));
    const fadeIn = clamp(progress * (p.kind === 'flame' ? 6 : 4), 0, 1);
    const fadeOut = 1 - progress;
    const peakAlpha = p.kind === 'ember' ? 0.88 : p.kind === 'flame' ? 0.78 : 0.24;

    next.push({
      ...p,
      x,
      y,
      radius,
      life,
      alpha: Number((fadeIn * fadeOut * peakAlpha).toFixed(4)),
    });
  }

  return next;
}
