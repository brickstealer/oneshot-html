import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  stepFireParticles,
  stepRipples,
  stepWaterBubbles,
  type ElementTheme,
  type FireParticle,
  type SurfaceRipple,
  type WaterBubble,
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
 * Full-viewport Element-Aware Live Fluid & Volumetric Fire Canvas.
 * Scans visible `[data-elemental-surface]` cards & buttons so:
 * - In Water mode: concentric refractive ripples, shimmering caustics, and rising air bubbles wrap directly around every floating element.
 * - In Fire mode: real multi-layered additive flame tongues, billowing smoke clouds, and incandescent embers lick directly off the edges of every floating card, button, and bottom horizon!
 */
export function FluidSurfaceCanvas({ theme }: { theme: ElementTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mixRef = useRef({ value: theme === 'fire' ? 1 : 0 });

  useEffect(() => {
    const tween = gsap.to(mixRef.current, {
      value: theme === 'fire' ? 1 : 0,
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
    let nextRippleId = 1;
    let lastMoveRippleAt = 0;

    // Cache visible bounding rects of floating elements so flames/bubbles originate directly on them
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

    // Pre-seed initial water bubbles or fire flames so first frame is immediately alive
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
        // Double crest wave for realistic water refraction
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

        if (mixRef.current.value < 0.5) {
          // Splash water bubbles on click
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
        } else {
          // Realistic crackling shower of motion-blurred incandescent sparks on click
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
        if (mixRef.current.value > 0.5 && sparks.length < 120) {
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

    const spawnVolcanicSparksAndSmoke = () => {
      // 1. Rising incandescent spark streaks from lower caldera & side volcanic margins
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

      // 2. Sparks & wispy smoke rising cleanly from top rims of visible floating cards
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

      // 3. Soft dark volumetric volcanic smoke plumes rising slowly from the bottom hearth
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

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;
      const t = now / 1000;
      const mix = mixRef.current.value; // 0 = water, 1 = fire

      scanElementRects(now);
      ctx.clearRect(0, 0, width, height);

      // 1. WATER LAYER: realistic shimmering caustics, meniscus shimmer & rising air bubbles
      const waterAlpha = 1 - mix;
      if (waterAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = waterAlpha;

        // Luminous sunlit caustic ribbons gliding over the pond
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

        // Spawn rising water bubbles around floating cards & pond bottom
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
      if (mix > 0.02) {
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

        // Pass A: Soft billowing dark volcanic smoke plumes
        ctx.save();
        ctx.globalAlpha = mix;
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

        // Pass B: Razor-crisp velocity-aligned incandescent spark streaks (additive blackbody glow)
        ctx.save();
        ctx.globalAlpha = mix;
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';

        for (const s of sparks) {
          const rgb = sampleBlackbodyFire(s.heat);
          const dx = s.x - s.prevX;
          const dy = s.y - s.prevY;
          // Stretch tail slightly along velocity vector for authentic camera shutter motion blur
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

          // Tiny white-hot ember tip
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

      // 3. Ambient surface ripples in water mode
      if (!prefersReduced && mix < 0.5) {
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

      // 4. Interactive concentric water ripples (dual crest/trough) or thermal fire shockwaves
      ripples = stepRipples(ripples, dt);
      for (const r of ripples) {
        // Primary bright ring
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        const red = Math.round(145 + mix * 110);
        const green = Math.round(248 - mix * 92);
        const blue = Math.round(244 - mix * 195);
        ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = r.lineWidth;
        ctx.stroke();

        // Secondary dark refraction trough in Water mode for authentic liquid depth
        if (mix < 0.5 && r.radius > 4) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius - 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(3, 28, 36, ${(r.alpha * 0.45 * (1 - mix * 2)).toFixed(3)})`;
          ctx.lineWidth = 1.4;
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
