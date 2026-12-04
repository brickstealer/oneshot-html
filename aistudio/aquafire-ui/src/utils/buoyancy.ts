export type ElementTheme = 'water' | 'fire' | 'air' | 'earth' | 'fifth';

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

export interface WindMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  swayPhase: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'seed' | 'feather' | 'glint';
}

export interface EarthSpore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  driftPhase: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'pollen' | 'leaf' | 'amber';
}

export interface FifthMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  orbitPhase: number;
  orbitRadius: number;
  alpha: number;
  life: number;
  maxLife: number;
  spectrum: 'gold' | 'tangerine' | 'water' | 'air' | 'earth';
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
 * Computes organic multi-harmonic floating displacement for an object resting on an element.
 * Water uses smooth swell; Fire uses crisper thermal updraft; Air uses weightless breezy glide;
 * Earth uses slow, heavy, grounded tectonic breathing; Fifth uses poised harmonic levitation.
 */
export function sampleBuoyancy(
  timeSec: number,
  phaseOffset: number,
  amplitude = 6,
  theme: ElementTheme = 'water',
): BuoyancySample {
  const freq =
    theme === 'water'
      ? 0.85
      : theme === 'fire'
        ? 1.15
        : theme === 'air'
          ? 0.72
          : theme === 'earth'
            ? 0.46
            : 0.92;
  const t = timeSec * freq + phaseOffset;
  const ampY = theme === 'earth' ? amplitude * 0.52 : theme === 'fifth' ? amplitude * 0.85 : amplitude;
  const primaryY = Math.sin(t) * ampY;
  const harmonicY =
    Math.sin(
      t * (theme === 'air' ? 1.72 : theme === 'earth' ? 1.35 : theme === 'fifth' ? 1.5 : 2.13) +
        phaseOffset * 0.7,
    ) *
    (ampY * (theme === 'air' ? 0.3 : theme === 'earth' ? 0.14 : theme === 'fifth' ? 0.18 : 0.24));
  const driftX =
    Math.cos(t * (theme === 'air' ? 0.54 : theme === 'earth' ? 0.42 : 0.62) + phaseOffset) *
    (amplitude * (theme === 'air' ? 0.78 : theme === 'earth' ? 0.18 : theme === 'fifth' ? 0.28 : 0.45));
  const rotScale =
    theme === 'water'
      ? 1.15
      : theme === 'fire'
        ? 0.85
        : theme === 'air'
          ? 1.45
          : theme === 'earth'
            ? 0.42
            : 0.62;
  const rotation = Math.sin(t * 0.78 + phaseOffset * 1.2) * rotScale;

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

/**
 * Advances sunlit dandelion silk seeds, micro-feathers, and drifting air glints
 * carried along horizontal stratospheric air currents with gentle vertical eddies.
 */
export function stepWindMotes(
  motes: WindMote[],
  dtSec: number,
  timeSec: number,
  viewportWidth = 1440,
): WindMote[] {
  const safeDt = clamp(dtSec, 0, 0.1);
  const next: WindMote[] = [];

  for (const m of motes) {
    const life = m.life + safeDt;
    if (life >= m.maxLife) continue;

    const progress = life / m.maxLife;
    const gustWave = Math.sin(timeSec * 1.6 + m.swayPhase) * 26;
    const thermalLift = Math.cos(timeSec * 2.1 + m.swayPhase * 1.4) * 18;
    let x = m.x + (m.vx + gustWave) * safeDt;
    const y = m.y + (m.vy + thermalLift) * safeDt;

    if (viewportWidth > 0 && x > viewportWidth + 48) {
      x = -36;
    }

    const angle = m.angle + (m.spin + Math.sin(timeSec * 1.9 + m.swayPhase) * 0.45) * safeDt;
    const fadeIn = clamp(progress * 4.5, 0, 1);
    const fadeOut = 1 - progress * progress;
    const peakAlpha = m.kind === 'glint' ? 0.85 : m.kind === 'seed' ? 0.78 : 0.72;

    next.push({
      ...m,
      x,
      y,
      angle,
      life,
      alpha: Number((fadeIn * fadeOut * peakAlpha).toFixed(4)),
    });
  }

  return next;
}

/**
 * Advances sunlit golden forest pollen spores, tiny drifting emerald fern leaflets,
 * and floating amber mineral motes gently rising and swirling through canyon air.
 */
export function stepEarthSpores(
  spores: EarthSpore[],
  dtSec: number,
  timeSec: number,
  viewportWidth = 1440,
  viewportHeight = 900,
): EarthSpore[] {
  const safeDt = clamp(dtSec, 0, 0.1);
  const next: EarthSpore[] = [];

  for (const s of spores) {
    const life = s.life + safeDt;
    if (life >= s.maxLife) continue;

    const progress = life / s.maxLife;
    const swayX = Math.sin(timeSec * (s.kind === 'leaf' ? 1.25 : 0.92) + s.driftPhase) * (s.kind === 'leaf' ? 24 : 14);
    const bobY = Math.cos(timeSec * 0.8 + s.driftPhase * 1.3) * 8;

    let x = s.x + (s.vx + swayX) * safeDt;
    let y = s.y + (s.vy + bobY) * safeDt;

    if (viewportWidth > 0) {
      if (x > viewportWidth + 32) x = -24;
      else if (x < -32) x = viewportWidth + 24;
    }
    if (viewportHeight > 0) {
      if (y < -36 && s.vy < 0) y = viewportHeight + 24;
      else if (y > viewportHeight + 36 && s.vy > 0) y = -24;
    }

    const angle = s.angle + (s.spin + Math.sin(timeSec * 1.4 + s.driftPhase) * 0.35) * safeDt;
    const fadeIn = clamp(progress * 4.0, 0, 1);
    const fadeOut = 1 - progress * progress;
    const pulse = s.kind === 'amber' ? 0.72 + 0.28 * Math.sin(timeSec * 2.6 + s.driftPhase * 2) : 1;
    const peakAlpha = s.kind === 'amber' ? 0.88 : s.kind === 'pollen' ? 0.76 : 0.68;

    next.push({
      ...s,
      x,
      y,
      angle,
      life,
      alpha: Number((fadeIn * fadeOut * peakAlpha * pulse).toFixed(4)),
    });
  }

  return next;
}

/**
 * Advances radiant Fifth Element celestial motes & four-element spectral prism sparks
 * ascending in gentle helical harmonics inside the temple light beam.
 */
export function stepFifthMotes(
  motes: FifthMote[],
  dtSec: number,
  timeSec: number,
  viewportWidth = 1440,
  viewportHeight = 900,
): FifthMote[] {
  const safeDt = clamp(dtSec, 0, 0.1);
  const next: FifthMote[] = [];

  for (const m of motes) {
    const life = m.life + safeDt;
    if (life >= m.maxLife) continue;

    const progress = life / m.maxLife;
    const spiralX = Math.cos(timeSec * 1.9 + m.orbitPhase) * m.orbitRadius;
    let x = m.x + (m.vx + spiralX) * safeDt;
    let y = m.y + m.vy * safeDt;

    if (viewportWidth > 0) {
      if (x > viewportWidth + 32) x = -24;
      else if (x < -32) x = viewportWidth + 24;
    }
    if (viewportHeight > 0 && y < -36) {
      y = viewportHeight + 20;
    }

    const fadeIn = clamp(progress * 5.0, 0, 1);
    const fadeOut = 1 - progress * progress;
    const twinkle = 0.68 + 0.32 * Math.sin(timeSec * 4.4 + m.orbitPhase * 2.1);
    const peakAlpha = m.spectrum === 'gold' || m.spectrum === 'tangerine' ? 0.92 : 0.78;

    next.push({
      ...m,
      x,
      y,
      life,
      alpha: Number((fadeIn * fadeOut * peakAlpha * twinkle).toFixed(4)),
    });
  }

  return next;
}


