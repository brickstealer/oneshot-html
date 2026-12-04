/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flame, Volume2, VolumeX, Waves } from 'lucide-react';
import type { ElementTheme } from './utils/buoyancy';

gsap.registerPlugin(ScrollTrigger);
import { SANCTUARY_PAVILIONS, type SanctuaryPavilion } from './data/sanctuaryData';
import { FluidSurfaceCanvas, emitSurfaceRipple } from './components/FluidSurfaceCanvas';
import { RealisticFireLayer } from './components/RealisticFireLayer';
import {
  BrandSigilSvg,
  ElementalFilterDefs,
  ElementalHorizonDividerSvg,
} from './components/ExoticSvgs';
import { GENERATED_MEDIA, ViewportFloraFrame } from './components/ElementalFloraSvgs';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { PavilionGridSection } from './components/PavilionGridSection';
import { LagoonMapSection } from './components/LagoonMapSection';
import { BookingSection } from './components/BookingSection';
import { soundEngine } from './utils/soundEngine';

const THEME_TOKENS: Record<ElementTheme, Record<string, string>> = {
  water: {
    '--bg-abyss': '#021219',
    '--bg-mid': '#052633',
    '--bg-shallow': '#0a4252',
    '--surface-bg': 'rgba(5, 34, 46, 0.64)',
    '--surface-bg-strong': 'rgba(4, 28, 39, 0.8)',
    '--surface-border': 'rgba(132, 242, 236, 0.34)',
    '--surface-border-hover': 'rgba(180, 255, 250, 0.66)',
    '--ink-primary': '#f2fffd',
    '--ink-secondary': '#bce2e3',
    '--ink-muted': '#84b8bc',
    '--accent-main': '#42e0d4',
    '--accent-deep': '#084d59',
    '--accent-ink': '#021a21',
    '--glint-core': 'rgba(206, 255, 252, 0.42)',
    '--glint-edge': 'rgba(66, 224, 212, 0.22)',
    '--halo-shadow': 'rgba(1, 14, 20, 0.65)',
    '--ambient-glow': 'rgba(66, 224, 212, 0.24)',
    '--btn-grad-top': '#7ef7ee',
    '--btn-grad-bottom': '#18a9a6',
  },
  fire: {
    '--bg-abyss': '#100402',
    '--bg-mid': '#240903',
    '--bg-shallow': '#3d1105',
    '--surface-bg': 'rgba(34, 11, 5, 0.72)',
    '--surface-bg-strong': 'rgba(24, 7, 3, 0.86)',
    '--surface-border': 'rgba(255, 142, 56, 0.42)',
    '--surface-border-hover': 'rgba(255, 206, 128, 0.74)',
    '--ink-primary': '#fff6ec',
    '--ink-secondary': '#e8c7b0',
    '--ink-muted': '#c4967a',
    '--accent-main': '#ff9436',
    '--accent-deep': '#751f06',
    '--accent-ink': '#1c0501',
    '--glint-core': 'rgba(255, 224, 152, 0.44)',
    '--glint-edge': 'rgba(255, 112, 28, 0.26)',
    '--halo-shadow': 'rgba(16, 3, 1, 0.75)',
    '--ambient-glow': 'rgba(255, 102, 22, 0.34)',
    '--btn-grad-top': '#ffd078',
    '--btn-grad-bottom': '#e04e0c',
  },
};

export default function App() {
  const [theme, setTheme] = useState<ElementTheme>('water');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedPavilionId, setSelectedPavilionId] = useState<string>(
    SANCTUARY_PAVILIONS[0].id,
  );
  const shockwaveRef = useRef<HTMLDivElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const waterBgRef = useRef<HTMLImageElement | null>(null);
  const fireBgRef = useRef<HTMLImageElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = 'water';
    const root = mainRef.current;
    if (!root) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.kairoa-morph-pulse', {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'opacity',
      });

      // Subtle deep-plane ScrollTrigger parallax on the photorealistic lagoon / caldera backdrop
      if (bgParallaxRef.current) {
        gsap.fromTo(
          bgParallaxRef.current,
          { yPercent: -4.5, scale: 1.04 },
          {
            yPercent: 4.5,
            scale: 1.1,
            ease: 'none',
            scrollTrigger: {
              trigger: root,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 1.1,
            },
          },
        );
      }
    }, root);

    return () => ctx.revert();
  }, []);

  const handleToggleTheme = useCallback(
    (nextTheme: ElementTheme, origin?: { x: number; y: number }) => {
      if (nextTheme === theme) {
        soundEngine.playClick(theme, 1.04);
        if (origin) emitSurfaceRipple(origin.x, origin.y, 'click');
        return;
      }

      setTheme(nextTheme);
      document.documentElement.dataset.theme = nextTheme;
      soundEngine.playThemeTransition(nextTheme);

      const cx = origin?.x ?? window.innerWidth * 0.5;
      const cy = origin?.y ?? window.innerHeight * 0.35;
      emitSurfaceRipple(cx, cy, 'click');

      const tl = gsap.timeline();

      // 1. Expanding elemental shockwave ring across the viewport
      if (shockwaveRef.current) {
        const sw = shockwaveRef.current;
        sw.style.left = `${cx}px`;
        sw.style.top = `${cy}px`;
        sw.style.background =
          nextTheme === 'fire'
            ? 'radial-gradient(circle, rgba(255,176,56,0.68) 0%, rgba(224,62,12,0.34) 42%, transparent 72%)'
            : 'radial-gradient(circle, rgba(132,252,244,0.62) 0%, rgba(16,142,158,0.3) 42%, transparent 72%)';

        tl.fromTo(
          sw,
          { scale: 0.05, opacity: 0.92 },
          { scale: 3.6, opacity: 0, duration: 1.1, ease: 'power3.out' },
          0,
        );
      }

      // 2. Smooth GSAP cross-morph of photorealistic Lagoon Water <-> Volcanic Lava & Fire backdrops
      if (waterBgRef.current && fireBgRef.current) {
        tl.to(
          waterBgRef.current,
          {
            opacity: nextTheme === 'water' ? 0.78 : 0,
            scale: nextTheme === 'water' ? 1.02 : 1.09,
            duration: 1.15,
            ease: 'power2.inOut',
          },
          0,
        );
        tl.to(
          fireBgRef.current,
          {
            opacity: nextTheme === 'fire' ? 0.82 : 0,
            scale: nextTheme === 'fire' ? 1.02 : 1.09,
            duration: 1.15,
            ease: 'power2.inOut',
          },
          0,
        );
      }

      // 3. Smooth GSAP interpolation of all elemental CSS custom properties
      tl.to(
        document.documentElement,
        {
          ...THEME_TOKENS[nextTheme],
          duration: 0.95,
          ease: 'power2.inOut',
        },
        0,
      );

      // 4. Physical buoyant reaction across all floating islands
      tl.fromTo(
        '.kairoa-morph-pulse',
        { y: nextTheme === 'fire' ? -8 : 8 },
        { y: 0, duration: 0.85, stagger: 0.04, ease: 'elastic.out(1, 0.55)' },
        0.05,
      );
    },
    [theme],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.playClick(theme, 1.15);
      }
      return next;
    });
  }, [theme]);

  const scrollToSection = useCallback((id: string) => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectPavilionForBooking = useCallback(
    (pavilion: SanctuaryPavilion) => {
      setSelectedPavilionId(pavilion.id);
      scrollToSection('booking');
    },
    [scrollToSection],
  );

  const isFire = theme === 'fire';

  return (
    <div
      id="top"
      ref={mainRef}
      data-theme={theme}
      className="relative min-h-screen overflow-x-clip text-[var(--ink-primary)] selection:bg-[var(--accent-main)] selection:text-[var(--accent-ink)]"
    >
      {/* Hidden SVG Optical Filters (volcanic heat-haze & soft luminous glow) */}
      <ElementalFilterDefs theme={theme} />

      {/* Living Photorealistic World Backdrop (Water Lagoon with caustics/lilies <-> Molten Lava & Roaring Fire) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-abyss)]"
      >
        <div
          ref={bgParallaxRef}
          data-parallax-layer="backdrop"
          className="absolute -inset-x-[4%] -inset-y-[9%] will-change-transform"
        >
          <img
            ref={waterBgRef}
            src={GENERATED_MEDIA.waterBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.02] object-cover opacity-[0.78]"
          />
          <img
            ref={fireBgRef}
            src={GENERATED_MEDIA.fireBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.09] object-cover opacity-0"
          />
        </div>
        {/* Measured readability scrim preserving photorealistic caustics & roaring lava while keeping 7:1+ text contrast */}
        <div
          className="absolute inset-0 transition-colors duration-1000"
          style={{
            background: isFire
              ? 'radial-gradient(115% 80% at 50% 35%, rgba(20,6,2,0.34) 0%, rgba(14,4,2,0.58) 65%, rgba(8,2,1,0.78) 100%)'
              : 'radial-gradient(115% 80% at 50% 35%, rgba(3,24,32,0.28) 0%, rgba(2,18,26,0.54) 65%, rgba(2,12,18,0.74) 100%)',
          }}
        />
      </div>

      {/* Swaying Underwater Kelp / Seaweed in Water mode */}
      <ViewportFloraFrame theme={theme} />

      {/* Cinema-Grade Real-Time WebGL Turbulent Fire Shader (replaces flat vector flames in Fire mode) */}
      <RealisticFireLayer theme={theme} />

      {/* Live Fluid Surface Canvas: Water Ripples & Bubbles <-> Convective Spark Streaks & Volumetric Smoke */}
      <FluidSurfaceCanvas theme={theme} />

      {/* GSAP Elemental Transition Shockwave Overlay */}
      <div
        ref={shockwaveRef}
        aria-hidden="true"
        className="pointer-events-none fixed z-50 h-[90vmax] w-[90vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
      />

      {/* Strict 3-Zone Top Bar */}
      <TopBar theme={theme} onReserveClick={() => scrollToSection('booking')} />

      {/* Main Content */}
      <main className="relative z-10">
        <HeroSection
          theme={theme}
          soundEnabled={soundEnabled}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
          onExplorePavilions={() => scrollToSection('pavilions')}
        />

        <ElementalHorizonDividerSvg theme={theme} />

        <PavilionGridSection
          theme={theme}
          onSelectForBooking={handleSelectPavilionForBooking}
        />

        <ElementalHorizonDividerSvg theme={theme} />

        <LagoonMapSection theme={theme} />

        <ElementalHorizonDividerSvg theme={theme} />

        <BookingSection
          theme={theme}
          selectedPavilionId={selectedPavilionId}
          onPavilionChange={setSelectedPavilionId}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-[var(--surface-border)] bg-[var(--surface-bg-strong)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <BrandSigilSvg theme={theme} className="h-6 w-6 text-[var(--accent-main)]" />
            <span className="font-display text-xl font-semibold tracking-[0.14em] text-[var(--ink-primary)]">
              KAIROA
            </span>
          </div>

          <nav
            aria-label="Навигация в подвале"
            className="flex flex-wrap items-center gap-6 text-xs text-[var(--ink-secondary)]"
          >
            <a href="#elements" className="hover:text-[var(--ink-primary)]">
              Стихии
            </a>
            <a href="#pavilions" className="hover:text-[var(--ink-primary)]">
              Павильоны
            </a>
            <a href="#routes" className="hover:text-[var(--ink-primary)]">
              Маршруты
            </a>
            <a href="#booking" className="hover:text-[var(--ink-primary)]">
              Бронирование
            </a>
          </nav>

          <p className="text-xs text-[var(--ink-muted)]">
            © 2026 KAIROA Sanctuary · Все права защищены
          </p>
        </div>
      </footer>

      {/* Compact Floating Elemental Switcher Dock (bottom-right, <= 44px height) */}
      <div
        data-elemental-surface="true"
        className="floating-raft fixed bottom-4 right-4 z-40 inline-flex w-fit items-center gap-1 rounded-xl p-1"
        aria-label="Быстрое переключение стихии и звука"
      >
        <button
          type="button"
          onClick={(e) =>
            handleToggleTheme(isFire ? 'water' : 'fire', {
              x: e.clientX,
              y: e.clientY,
            })
          }
          aria-label={isFire ? 'Переключить тему на Воду' : 'Переключить тему на Огонь'}
          className="elemental-btn-primary inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-transform active:scale-95"
        >
          {isFire ? (
            <>
              <Waves className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>К воде</span>
            </>
          ) : (
            <>
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>К огню</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleSound}
          aria-label={soundEnabled ? 'Отключить звук' : 'Включить звук'}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 text-[var(--accent-main)]" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
