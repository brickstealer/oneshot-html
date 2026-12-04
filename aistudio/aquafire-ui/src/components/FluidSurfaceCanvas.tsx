import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  stepEarthSpores,
  stepFifthMotes,
  stepFireParticles,
  stepRipples,
  stepWaterBubbles,
  stepWindMotes,
  type EarthSpore,
  type ElementTheme,
  type FifthMote,
  type FireParticle,
  type SurfaceRipple,
  type WaterBubble,
  type WindMote,
} from '../utils/buoyancy';
import {
  sampleBlackbodyFire,
  stepSparkStreaks,
  type SparkStreak,
} from '../utils/firePhysics';

export interface RippleEventDetail {
  x: number;
  y: number;
  kind?: 'click' | 'hover';
}

export function emitSurfaceRipple(x: number, y: number, kind: 'click' | 'hover' = 'click'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<RippleEventDetail>('kairoa:ripple', {
      detail: { x, y, kind },
    }),
  );
}

/**
 * Full-viewport Element-Aware Live Fluid, Volcanic Spark & Stratospheric Wind Canvas.
 * Smoothly blends 3 elemental weights (water / fire / air):
 * - Water: concentric refractive ripples, shimmering caustics, and rising air bubbles.
 * - Fire: billowing dark volcanic smoke plumes and motion-blurred blackbody spark streaks.
 * - Air: silky calligraphic wind-stream currents, levitating dandelion silk seeds / micro-feathers, and crisp acoustic air-pressure rings.
 */
export function FluidSurfaceCanvas({ theme }: { theme: ElementTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const weightsRef = useRef({
    water: theme === 'water' ? 1 : 0,
    fire: theme === 'fire' ? 1 : 0,
    air: theme === 'air' ? 1 : 0,
    earth: theme === 'earth' ? 1 : 0,
    fifth: theme === 'fifth' ? 1 : 0,
  });

  useEffect(() => {
    const tween = gsap.to(weightsRef.current, {
      water: theme === 'water' ? 1 : 0,
      fire: theme === 'fire' ? 1 : 0,
      air: theme === 'air' ? 1 : 0,
      earth: theme === 'earth' ? 1 : 0,
      fifth: theme === 'fifth' ? 1 : 0,
      duration: 1.15,
      ease: 'power2.inOut',
    });
    return () => {
      tween.kill();
    };
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let ripples: SurfaceRipple[] = [];
    let bubbles: WaterBubble[] = [];
    let smokeParticles: FireParticle[] = [];
    let sparks: SparkStreak[] = [];
    let windMotes: WindMote[] = [];
    let earthSpores: EarthSpore[] = [];
    let fifthMotes: FifthMote[] = [];
    let nextRippleId = 1;
    let lastMoveRippleAt = 0;

    let elementRects: { left: number; top: number; width: number; height: number }[] = [];
    let lastRectScanAt = 0;

    const scanElementRects = (now: number) => {
      if (now - lastRectScanAt < 260) return;
      lastRectScanAt = now;
      const nodes = document.querySelectorAll<HTMLElement>('[data-elemental-surface="true"]');
      const visible: { left: number; top: number; width: number; height: number }[] = [];
      for (const el of nodes) {
        const r = el.getBoundingClientRect();
        if (r.width > 40 && r.height > 24 && r.bottom > -40 && r.top < height + 40) {
          visible.push({ left: r.left, top: r.top, width: r.width, height: r.height });
        }
      }
      elementRects = visible;
    };

    const seedInitialParticles = () => {
      for (let i = 0; i < 24; i++) {
        bubbles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vy: -(24 + Math.random() * 44),
          radius: 1.8 + Math.random() * 4.5,
          wobblePhase: Math.random() * Math.PI * 2,
          alpha: 0.45,
          life: Math.random() * 2.2,
          maxLife: 3.4 + Math.random() * 2.4,
        });
      }
    };
    seedInitialParticles();

    const createWindMote = (x: number, y: number, burst = false): WindMote => {
      const roll = Math.random();
      const kind: WindMote['kind'] = roll < 0.48 ? 'seed' : roll < 0.72 ? 'feather' : 'glint';
      return {
        x,
        y,
        vx: burst ? 55 + Math.random() * 140 : 48 + Math.random() * 88,
        vy: burst ? (Math.random() - 0.58) * 95 : -(8 + Math.random() * 22),
        size: kind === 'feather' ? 7 + Math.random() * 6 : kind === 'seed' ? 4.5 + Math.random() * 4 : 1.5 + Math.random() * 2.2,
        angle: (Math.random() - 0.5) * 0.8,
        spin: (Math.random() - 0.5) * 0.9,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: 0.5,
        life: 0,
        maxLife: burst ? 2.1 + Math.random() * 1.6 : 4.5 + Math.random() * 3.8,
        kind,
      };
    };

    const createEarthSpore = (x: number, y: number, burst = false): EarthSpore => {
      const roll = Math.random();
      const kind: EarthSpore['kind'] = roll < 0.54 ? 'pollen' : roll < 0.80 ? 'amber' : 'leaf';
      return {
        x,
        y,
        vx: burst ? (Math.random() - 0.5) * 65 : 6 + Math.random() * 18,
        vy:
          kind === 'leaf'
            ? burst
              ? (Math.random() - 0.4) * 45
              : 10 + Math.random() * 18
            : burst
              ? -(18 + Math.random() * 58)
              : -(6 + Math.random() * 16),
        size: kind === 'leaf' ? 5.5 + Math.random() * 5.0 : kind === 'amber' ? 2.2 + Math.random() * 2.6 : 1.4 + Math.random() * 2.1,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * (kind === 'leaf' ? 0.9 : 0.35),
        driftPhase: Math.random() * Math.PI * 2,
        alpha: 0.5,
        life: 0,
        maxLife: burst ? 2.2 + Math.random() * 1.8 : 5.2 + Math.random() * 4.2,
        kind,
      };
    };

    const createFifthMote = (x: number, y: number, burst = false): FifthMote => {
      const roll = Math.random();
      const spectrum: FifthMote['spectrum'] =
        roll < 0.44
          ? 'gold'
          : roll < 0.74
            ? 'tangerine'
            : roll < 0.83
              ? 'water'
              : roll < 0.92
                ? 'air'
                : 'earth';
      return {
        x,
        y,
        vx: burst ? (Math.random() - 0.5) * 95 : (Math.random() - 0.5) * 16,
        vy: burst ? -(25 + Math.random() * 88) : -(18 + Math.random() * 34),
        size: spectrum === 'gold' || spectrum === 'tangerine' ? 2.0 + Math.random() * 2.6 : 1.6 + Math.random() * 1.8,
        orbitPhase: Math.random() * Math.PI * 2,
        orbitRadius: burst ? 10 + Math.random() * 22 : 16 + Math.random() * 28,
        alpha: 0.7,
        life: 0,
        maxLife: burst ? 1.8 + Math.random() * 1.5 : 4.2 + Math.random() * 3.6,
        spectrum,
      };
    };

    const spawnRipple = (x: number, y: number, kind: 'click' | 'hover' | 'ambient') => {
      if (ripples.length > 34) {
        ripples = ripples.slice(-26);
      }
      ripples.push({
        id: nextRippleId++,
        x,
        y,
        radius: kind === 'click' ? 10 : 6,
        maxRadius: kind === 'click' ? 245 : kind === 'hover' ? 120 : 175,
        alpha: kind === 'click' ? 0.78 : 0.36,
        speed: kind === 'click' ? 185 : 112,
        lineWidth: kind === 'click' ? 2.2 : 1.2,
        kind,
      });

      if (kind === 'click') {
        ripples.push({
          id: nextRippleId++,
          x,
          y,
          radius: 2,
          maxRadius: 175,
          alpha: 0.52,
          speed: 140,
          lineWidth: 1.2,
          kind: 'hover',
        });

        const w = weightsRef.current;
        if (w.fifth >= w.water && w.fifth >= w.fire && w.fifth >= w.air && w.fifth >= w.earth) {
          // Burst of radiant Fifth Element white-gold, Leeloo tangerine & four-element spectral motes
          for (let i = 0; i < 18; i++) {
            fifthMotes.push(
              createFifthMote(
                x + (Math.random() - 0.5) * 34,
                y + (Math.random() - 0.5) * 28,
                true,
              ),
            );
          }
        } else if (w.water >= w.fire && w.water >= w.air && w.water >= w.earth) {
          for (let i = 0; i < 9; i++) {
            bubbles.push({
              x: x + (Math.random() - 0.5) * 44,
              y: y + (Math.random() - 0.5) * 28,
              vy: -(40 + Math.random() * 68),
              radius: 2 + Math.random() * 4.8,
              wobblePhase: Math.random() * Math.PI * 2,
              alpha: 0.75,
              life: 0,
              maxLife: 1.5 + Math.random() * 1.4,
            });
          }
        } else if (w.earth >= w.fire && w.earth >= w.air) {
          // Burst of golden forest pollen fireflies & emerald fern leaflets
          for (let i = 0; i < 15; i++) {
            earthSpores.push(
              createEarthSpore(
                x + (Math.random() - 0.5) * 36,
                y + (Math.random() - 0.5) * 28,
                true,
              ),
            );
          }
        } else if (w.air > w.fire) {
          // Burst of levitating dandelion silk seeds & pearlescent wind glints
          for (let i = 0; i < 14; i++) {
            windMotes.push(
              createWindMote(
                x + (Math.random() - 0.5) * 34,
                y + (Math.random() - 0.5) * 26,
                true,
              ),
            );
          }
        } else {
          for (let i = 0; i < 20; i++) {
            const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
            const speed = 90 + Math.random() * 190;
            const sx = x + (Math.random() - 0.5) * 18;
            const sy = y + (Math.random() - 0.5) * 10;
            sparks.push({
              x: sx,
              y: sy,
              prevX: sx,
              prevY: sy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 45,
              thickness: 1.0 + Math.random() * 1.4,
              life: 0,
              maxLife: 0.75 + Math.random() * 0.95,
              heat: 0.95 + Math.random() * 0.05,
              seed: Math.random(),
            });
          }
          for (let i = 0; i < 3; i++) {
            smokeParticles.push({
              x: x + (Math.random() - 0.5) * 24,
              y: y - 10,
              vx: (Math.random() - 0.5) * 18,
              vy: -(32 + Math.random() * 34),
              radius: 26 + Math.random() * 24,
              alpha: 0.2,
              life: 0,
              maxLife: 2.2 + Math.random() * 1.2,
              kind: 'smoke',
              hueOffset: Math.random(),
            });
          }
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveRippleAt > 125) {
        lastMoveRippleAt = now;
        spawnRipple(e.clientX, e.clientY, 'hover');
        const w = weightsRef.current;
        if (w.fire > 0.5 && sparks.length < 120) {
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            prevX: e.clientX,
            prevY: e.clientY,
            vx: (Math.random() - 0.5) * 48,
            vy: -(75 + Math.random() * 95),
            thickness: 0.9 + Math.random() * 1.1,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.6,
            heat: 0.92,
            seed: Math.random(),
          });
        } else if (w.air > 0.5 && windMotes.length < 75) {
          windMotes.push(createWindMote(e.clientX, e.clientY, true));
        } else if (w.earth > 0.5 && earthSpores.length < 72) {
          earthSpores.push(createEarthSpore(e.clientX, e.clientY, true));
        } else if (w.fifth > 0.5 && fifthMotes.length < 84) {
          fifthMotes.push(createFifthMote(e.clientX, e.clientY, true));
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      spawnRipple(e.clientX, e.clientY, 'click');
    };

    const handleCustomRipple = (e: Event) => {
      const custom = e as CustomEvent<RippleEventDetail>;
      if (custom.detail) {
        spawnRipple(custom.detail.x, custom.detail.y, custom.detail.kind ?? 'click');
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('kairoa:ripple', handleCustomRipple);

    let rafId = 0;
    let lastTime = performance.now();
    let ambientTimer = 0;
    let bubbleSpawnTimer = 0;
    let fireSpawnTimer = 0;
    let airSpawnTimer = 0;
    let earthSpawnTimer = 0;
    let fifthSpawnTimer = 0;

    const spawnVolcanicSparksAndSmoke = () => {
      for (let i = 0; i < 2; i++) {
        const fromSide = Math.random() < 0.48;
        const sx = fromSide
          ? Math.random() < 0.5
            ? Math.random() * width * 0.16
            : width * (0.84 + Math.random() * 0.16)
          : Math.random() * width;
        const sy = fromSide ? height * (0.55 + Math.random() * 0.45) : height + 4;

        sparks.push({
          x: sx,
          y: sy,
          prevX: sx,
          prevY: sy,
          vx: (Math.random() - 0.5) * 44,
          vy: -(95 + Math.random() * 155),
          thickness: 0.9 + Math.random() * 1.4,
          life: 0,
          maxLife: 1.5 + Math.random() * 1.9,
          heat: 0.85 + Math.random() * 0.15,
          seed: Math.random(),
        });
      }

      if (elementRects.length > 0 && Math.random() < 0.72) {
        const rect = elementRects[Math.floor(Math.random() * elementRects.length)];
        const sx = rect.left + 18 + Math.random() * Math.max(12, rect.width - 36);
        const sy = rect.top - 3;

        sparks.push({
          x: sx,
          y: sy,
          prevX: sx,
          prevY: sy,
          vx: (Math.random() - 0.5) * 32,
          vy: -(70 + Math.random() * 110),
          thickness: 0.9 + Math.random() * 1.2,
          life: 0,
          maxLife: 1.2 + Math.random() * 1.3,
          heat: 0.92,
          seed: Math.random(),
        });

        if (Math.random() < 0.35 && smokeParticles.length < 36) {
          smokeParticles.push({
            x: sx,
            y: sy - 10,
            vx: (Math.random() - 0.5) * 14,
            vy: -(24 + Math.random() * 32),
            radius: 26 + Math.random() * 28,
            alpha: 0.2,
            life: 0,
            maxLife: 2.6 + Math.random() * 1.8,
            kind: 'smoke',
            hueOffset: Math.random(),
          });
        }
      }

      if (Math.random() < 0.45 && smokeParticles.length < 36) {
        smokeParticles.push({
          x: Math.random() * width,
          y: height - 8,
          vx: (Math.random() - 0.5) * 18,
          vy: -(28 + Math.random() * 38),
          radius: 46 + Math.random() * 54,
          alpha: 0.22,
          life: 0,
          maxLife: 3.6 + Math.random() * 2.4,
          kind: 'smoke',
          hueOffset: Math.random(),
        });
      }
    };

    const drawWindMote = (m: WindMote) => {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);

      if (m.kind === 'glint') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, m.size * 2.4);
        g.addColorStop(0, `rgba(255, 255, 255, ${(m.alpha * 0.95).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(176, 228, 255, ${(m.alpha * 0.5).toFixed(3)})`);
        g.addColorStop(1, 'rgba(140, 210, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, m.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.kind === 'seed') {
        // Delicate dandelion silk parachute catching high-altitude sunlight
        ctx.strokeStyle = `rgba(235, 248, 255, ${(m.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, m.size * 0.9);
        ctx.lineTo(0, -m.size * 0.25);
        ctx.stroke();

        // Radial silk crown rays
        for (let r = -2; r <= 2; r++) {
          const a = -Math.PI * 0.5 + r * 0.34;
          ctx.beginPath();
          ctx.moveTo(0, -m.size * 0.25);
          ctx.lineTo(Math.cos(a) * m.size * 1.15, -m.size * 0.25 + Math.sin(a) * m.size * 1.15);
          ctx.stroke();
        }
        // Glowing warm-silver seed tip
        ctx.fillStyle = `rgba(255, 248, 232, ${(m.alpha * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, m.size * 0.95, 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Slender translucent white micro-feather barb drifting weightlessly
        ctx.strokeStyle = `rgba(240, 250, 255, ${(m.alpha * 0.78).toFixed(3)})`;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-m.size, 0);
        ctx.quadraticCurveTo(0, -m.size * 0.28, m.size, 0);
        ctx.stroke();

        ctx.fillStyle = `rgba(214, 240, 255, ${(m.alpha * 0.32).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(-m.size * 0.75, 0);
        ctx.quadraticCurveTo(0, -m.size * 0.55, m.size * 0.85, -m.size * 0.04);
        ctx.quadraticCurveTo(0, m.size * 0.25, -m.size * 0.75, 0);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawEarthSpore = (s: EarthSpore) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);

      if (s.kind === 'amber') {
        // Luminous sunlit forest pollen firefly / golden mineral bokeh mote
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s.size * 3.1);
        g.addColorStop(0, `rgba(255, 249, 206, ${(s.alpha * 0.96).toFixed(3)})`);
        g.addColorStop(0.38, `rgba(226, 206, 114, ${(s.alpha * 0.52).toFixed(3)})`);
        g.addColorStop(1, 'rgba(154, 202, 92, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 3.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'pollen') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s.size * 2.2);
        g.addColorStop(0, `rgba(242, 250, 202, ${(s.alpha * 0.92).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(176, 224, 126, ${(s.alpha * 0.42).toFixed(3)})`);
        g.addColorStop(1, 'rgba(120, 180, 90, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Delicate translucent emerald-olive forest fern leaflet drifting gently
        ctx.fillStyle = `rgba(146, 206, 108, ${(s.alpha * 0.62).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(-s.size, 0);
        ctx.quadraticCurveTo(0, -s.size * 0.52, s.size, 0);
        ctx.quadraticCurveTo(0, s.size * 0.44, -s.size, 0);
        ctx.fill();

        ctx.strokeStyle = `rgba(232, 244, 178, ${(s.alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(-s.size * 0.85, 0);
        ctx.lineTo(s.size * 0.85, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawFifthMote = (m: FifthMote) => {
      const palette: Record<FifthMote['spectrum'], [string, string]> = {
        gold: [`rgba(255, 251, 226, ${(m.alpha * 0.98).toFixed(3)})`, `rgba(255, 206, 112, ${(m.alpha * 0.55).toFixed(3)})`],
        tangerine: [`rgba(255, 232, 194, ${(m.alpha * 0.96).toFixed(3)})`, `rgba(255, 118, 34, ${(m.alpha * 0.58).toFixed(3)})`],
        water: [`rgba(220, 255, 252, ${(m.alpha * 0.9).toFixed(3)})`, `rgba(74, 224, 214, ${(m.alpha * 0.45).toFixed(3)})`],
        air: [`rgba(242, 250, 255, ${(m.alpha * 0.9).toFixed(3)})`, `rgba(148, 212, 255, ${(m.alpha * 0.45).toFixed(3)})`],
        earth: [`rgba(238, 250, 204, ${(m.alpha * 0.9).toFixed(3)})`, `rgba(146, 214, 102, ${(m.alpha * 0.45).toFixed(3)})`],
      };
      const [core, halo] = palette[m.spectrum];

      ctx.save();
      ctx.translate(m.x, m.y);
      const r = m.size * 3.0;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, core);
      g.addColorStop(0.38, halo);
      g.addColorStop(1, 'rgba(255, 190, 96, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny crisp 4-point celestial star cross on brighter golden/tangerine motes
      if (m.size > 2.8 && (m.spectrum === 'gold' || m.spectrum === 'tangerine')) {
        ctx.strokeStyle = core;
        ctx.lineWidth = 0.7;
        const arm = m.size * 2.1;
        ctx.beginPath();
        ctx.moveTo(-arm, 0);
        ctx.lineTo(arm, 0);
        ctx.moveTo(0, -arm);
        ctx.lineTo(0, arm);
        ctx.stroke();
      }
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;
      const t = now / 1000;
      const { water: waterW, fire: fireW, air: airW, earth: earthW, fifth: fifthW } = weightsRef.current;

      scanElementRects(now);
      ctx.clearRect(0, 0, width, height);

      // 1. WATER LAYER: realistic shimmering caustics & rising air bubbles
      if (waterW > 0.02) {
        ctx.save();
        ctx.globalAlpha = waterW;

        for (let band = 0; band < 4; band++) {
          ctx.beginPath();
          const baseY = height * (0.16 + band * 0.24);
          for (let x = 0; x <= width; x += 48) {
            const wave =
              Math.sin(x * 0.0048 + t * (0.62 + band * 0.1) + band * 1.5) * 28 +
              Math.cos(x * 0.009 - t * 0.48 + band) * 14;
            if (x === 0) ctx.moveTo(x, baseY + wave);
            else ctx.lineTo(x, baseY + wave);
          }
          ctx.strokeStyle =
            band % 2 === 0 ? 'rgba(130, 248, 240, 0.075)' : 'rgba(66, 214, 208, 0.055)';
          ctx.lineWidth = 18 + band * 5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        if (!prefersReduced) {
          bubbleSpawnTimer += dt;
          if (bubbleSpawnTimer > 0.16 && bubbles.length < 48) {
            bubbleSpawnTimer = 0;
            if (elementRects.length > 0 && Math.random() < 0.65) {
              const rect = elementRects[Math.floor(Math.random() * elementRects.length)];
              bubbles.push({
                x: rect.left + Math.random() * rect.width,
                y: rect.top + rect.height - 4,
                vy: -(26 + Math.random() * 44),
                radius: 1.8 + Math.random() * 4.2,
                wobblePhase: Math.random() * Math.PI * 2,
                alpha: 0.65,
                life: 0,
                maxLife: 2.2 + Math.random() * 1.8,
              });
            } else {
              bubbles.push({
                x: Math.random() * width,
                y: height + 10,
                vy: -(30 + Math.random() * 46),
                radius: 2 + Math.random() * 4.8,
                wobblePhase: Math.random() * Math.PI * 2,
                alpha: 0.6,
                life: 0,
                maxLife: 3.6 + Math.random() * 2.5,
              });
            }
          }
        }

        bubbles = stepWaterBubbles(bubbles, dt, t);
        for (const b of bubbles) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(182, 252, 248, ${(b.alpha * 0.85).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = `rgba(116, 238, 234, ${(b.alpha * 0.22).toFixed(3)})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(
            b.x - b.radius * 0.34,
            b.y - b.radius * 0.34,
            Math.max(0.7, b.radius * 0.28),
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = `rgba(255, 255, 255, ${(b.alpha * 0.95).toFixed(3)})`;
          ctx.fill();
        }

        ctx.restore();
      }

      // 2. VOLCANIC SMOKE PLUMES & MOTION-BLURRED SPARK STREAKS (pairs with RealisticFireLayer WebGL shader)
      if (fireW > 0.02) {
        if (!prefersReduced) {
          fireSpawnTimer += dt;
          if (fireSpawnTimer > 0.065 && sparks.length < 110) {
            fireSpawnTimer = 0;
            spawnVolcanicSparksAndSmoke();
          }
        } else if (sparks.length < 18) {
          for (let i = 0; i < 10; i++) spawnVolcanicSparksAndSmoke();
        }

        smokeParticles = stepFireParticles(smokeParticles, dt, t);
        sparks = stepSparkStreaks(sparks, dt, t);

        ctx.save();
        ctx.globalAlpha = fireW;
        for (const p of smokeParticles) {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          g.addColorStop(0, `rgba(28, 15, 11, ${(p.alpha * 0.72).toFixed(3)})`);
          g.addColorStop(0.55, `rgba(18, 9, 7, ${(p.alpha * 0.34).toFixed(3)})`);
          g.addColorStop(1, 'rgba(10, 4, 3, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = fireW;
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';

        for (const s of sparks) {
          const rgb = sampleBlackbodyFire(s.heat);
          const dx = s.x - s.prevX;
          const dy = s.y - s.prevY;
          const tailX = s.x - dx * 2.4;
          const tailY = s.y - dy * 2.4;

          const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 248, 210, ${(s.heat * 0.96).toFixed(3)})`);
          grad.addColorStop(0.35, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(s.heat * 0.85).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb.r}, ${Math.round(rgb.g * 0.35)}, 0, 0)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = s.thickness;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(s.x, s.y, s.thickness * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 246, 200, ${(s.heat * 0.92).toFixed(3)})`;
          ctx.fill();
        }
        ctx.restore();
      } else if (smokeParticles.length > 0 || sparks.length > 0) {
        smokeParticles = [];
        sparks = [];
      }

      // 3. AIR LAYER: calligraphic laminar wind streamlines & sunlit dandelion silk motes (pairs with RealisticAirLayer)
      if (airW > 0.02) {
        if (windMotes.length < 22) {
          for (let i = windMotes.length; i < 24; i++) {
            const m = createWindMote(Math.random() * width, Math.random() * height, false);
            m.life = Math.random() * m.maxLife * 0.6;
            windMotes.push(m);
          }
        }
        if (!prefersReduced) {
          airSpawnTimer += dt;
          if (airSpawnTimer > 0.18 && windMotes.length < 62) {
            airSpawnTimer = 0;
            if (elementRects.length > 0 && Math.random() < 0.45) {
              const rect = elementRects[Math.floor(Math.random() * elementRects.length)];
              windMotes.push(
                createWindMote(rect.left + Math.random() * rect.width * 0.4, rect.top - 4, false),
              );
            } else {
              windMotes.push(createWindMote(-24, Math.random() * height, false));
            }
          }
        }

        windMotes = stepWindMotes(windMotes, dt, t, width);

        ctx.save();
        ctx.globalAlpha = airW;

        // Delicate silky wind streamline filaments sweeping effortlessly across the viewport
        for (let s = 0; s < 5; s++) {
          const cycle = (t * (0.22 + s * 0.04) + s * 0.37) % 1.4;
          const headX = (cycle - 0.15) * (width + 420);
          const span = 240 + s * 65;
          const startX = headX - span;
          const baseY = height * (0.14 + s * 0.18) - headX * 0.06;

          const grad = ctx.createLinearGradient(startX, baseY, headX, baseY);
          grad.addColorStop(0, 'rgba(186, 232, 255, 0)');
          grad.addColorStop(0.55, 'rgba(218, 244, 255, 0.24)');
          grad.addColorStop(0.85, 'rgba(255, 255, 255, 0.36)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

          ctx.beginPath();
          for (let i = 0; i <= 16; i++) {
            const frac = i / 16;
            const px = startX + frac * span;
            const py =
              baseY +
              Math.sin(px * 0.0085 - t * 1.4 + s * 1.7) * (16 + s * 3) +
              Math.cos(px * 0.017 + t * 0.9) * 6;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = grad;
          ctx.lineWidth = s % 2 === 0 ? 1.3 : 0.9;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Render sunlit dandelion seeds, micro-feathers & pearlescent air glints
        for (const m of windMotes) {
          drawWindMote(m);
        }

        ctx.restore();
      } else if (windMotes.length > 0) {
        windMotes = [];
      }

      // 4. EARTH LAYER: sunlit golden forest pollen motes & drifting emerald fern leaflets
      if (earthW > 0.02) {
        if (earthSpores.length < 26) {
          for (let i = earthSpores.length; i < 28; i++) {
            const sp = createEarthSpore(Math.random() * width, Math.random() * height, false);
            sp.life = Math.random() * sp.maxLife * 0.6;
            earthSpores.push(sp);
          }
        }
        if (!prefersReduced) {
          earthSpawnTimer += dt;
          if (earthSpawnTimer > 0.2 && earthSpores.length < 64) {
            earthSpawnTimer = 0;
            if (elementRects.length > 0 && Math.random() < 0.48) {
              const rect = elementRects[Math.floor(Math.random() * elementRects.length)];
              earthSpores.push(
                createEarthSpore(rect.left + Math.random() * rect.width, rect.top + rect.height * 0.25, false),
              );
            } else {
              earthSpores.push(
                createEarthSpore(Math.random() * width, Math.random() < 0.72 ? height + 14 : -14, false),
              );
            }
          }
        }

        earthSpores = stepEarthSpores(earthSpores, dt, t, width, height);

        ctx.save();
        ctx.globalAlpha = earthW;
        for (const sp of earthSpores) {
          drawEarthSpore(sp);
        }
        ctx.restore();
      } else if (earthSpores.length > 0) {
        earthSpores = [];
      }

      // 5. FIFTH ELEMENT LAYER: radiant temple white-gold, Leeloo tangerine & 4-element spectral motes
      if (fifthW > 0.02) {
        if (fifthMotes.length < 30) {
          for (let i = fifthMotes.length; i < 32; i++) {
            const fm = createFifthMote(Math.random() * width, Math.random() * height, false);
            fm.life = Math.random() * fm.maxLife * 0.6;
            fifthMotes.push(fm);
          }
        }
        if (!prefersReduced) {
          fifthSpawnTimer += dt;
          if (fifthSpawnTimer > 0.16 && fifthMotes.length < 72) {
            fifthSpawnTimer = 0;
            const nearPillar = Math.random() < 0.45;
            const spawnX = nearPillar
              ? width * (0.36 + Math.random() * 0.28)
              : Math.random() * width;
            fifthMotes.push(createFifthMote(spawnX, height + 12, false));
          }
        }

        fifthMotes = stepFifthMotes(fifthMotes, dt, t, width, height);

        ctx.save();
        ctx.globalAlpha = fifthW;
        ctx.globalCompositeOperation = 'lighter';
        for (const fm of fifthMotes) {
          drawFifthMote(fm);
        }
        ctx.restore();
      } else if (fifthMotes.length > 0) {
        fifthMotes = [];
      }

      // 6. Ambient surface ripples in water mode
      if (!prefersReduced && waterW > 0.5) {
        ambientTimer += dt;
        if (ambientTimer > 2.1) {
          ambientTimer = 0;
          spawnRipple(
            width * (0.1 + Math.random() * 0.8),
            height * (0.12 + Math.random() * 0.78),
            'ambient',
          );
        }
      }

      // 7. Interactive concentric ripples across all 5 elements
      ripples = stepRipples(ripples, dt);
      for (const r of ripples) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        const red = Math.round(waterW * 145 + fireW * 255 + airW * 204 + earthW * 218 + fifthW * 255);
        const green = Math.round(waterW * 248 + fireW * 156 + airW * 238 + earthW * 224 + fifthW * 214);
        const blue = Math.round(waterW * 244 + fireW * 49 + airW * 255 + earthW * 126 + fifthW * 138);
        ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = r.lineWidth;
        ctx.stroke();

        if (waterW > 0.4 && r.radius > 4) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius - 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(3, 28, 36, ${(r.alpha * 0.45 * waterW).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else if (airW > 0.4 && r.radius > 8) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 0.76, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(240, 250, 255, ${(r.alpha * 0.38 * airW).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        } else if (earthW > 0.4 && r.radius > 7) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 0.78, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(162, 214, 114, ${(r.alpha * 0.42 * earthW).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        } else if (fifthW > 0.4 && r.radius > 8) {
          // Radiant twin harmonic temple light echo ring (Leeloo tangerine + celestial gold)
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 0.74, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 134, 48, ${(r.alpha * 0.48 * fifthW).toFixed(3)})`;
          ctx.lineWidth = 1.05;
          ctx.stroke();
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReduced) {
      renderFrame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('kairoa:ripple', handleCustomRipple);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="fluid-surface-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
