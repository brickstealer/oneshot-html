/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flame, Mountain, Sparkles, Volume2, VolumeX, Waves, Wind } from 'lucide-react';
import type { ElementTheme } from './utils/buoyancy';

gsap.registerPlugin(ScrollTrigger);
import { SANCTUARY_PAVILIONS, type SanctuaryPavilion } from './data/sanctuaryData';
import { FluidSurfaceCanvas, emitSurfaceRipple } from './components/FluidSurfaceCanvas';
import { RealisticFireLayer } from './components/RealisticFireLayer';
import { RealisticAirLayer } from './components/RealisticAirLayer';
import { RealisticEarthLayer } from './components/RealisticEarthLayer';
import { RealisticFifthLayer } from './components/RealisticFifthLayer';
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
  air: {
    '--bg-abyss': '#050f1f',
    '--bg-mid': '#0a1b36',
    '--bg-shallow': '#14325c',
    '--surface-bg': 'rgba(9, 24, 48, 0.72)',
    '--surface-bg-strong': 'rgba(6, 18, 38, 0.86)',
    '--surface-border': 'rgba(154, 218, 255, 0.4)',
    '--surface-border-hover': 'rgba(214, 242, 255, 0.78)',
    '--ink-primary': '#f5fbff',
    '--ink-secondary': '#cbe2f4',
    '--ink-muted': '#93b8d6',
    '--accent-main': '#8fd3ff',
    '--accent-deep': '#15457a',
    '--accent-ink': '#041326',
    '--glint-core': 'rgba(232, 248, 255, 0.44)',
    '--glint-edge': 'rgba(132, 206, 255, 0.24)',
    '--halo-shadow': 'rgba(3, 10, 24, 0.72)',
    '--ambient-glow': 'rgba(132, 206, 255, 0.28)',
    '--btn-grad-top': '#daf2ff',
    '--btn-grad-bottom': '#58b0ed',
  },
  earth: {
    '--bg-abyss': '#070e08',
    '--bg-mid': '#101f13',
    '--bg-shallow': '#1a331e',
    '--surface-bg': 'rgba(11, 24, 14, 0.76)',
    '--surface-bg-strong': 'rgba(8, 18, 10, 0.88)',
    '--surface-border': 'rgba(176, 214, 120, 0.38)',
    '--surface-border-hover': 'rgba(226, 236, 152, 0.76)',
    '--ink-primary': '#f6faf2',
    '--ink-secondary': '#cfe0c8',
    '--ink-muted': '#96b08f',
    '--accent-main': '#cce076',
    '--accent-deep': '#264d24',
    '--accent-ink': '#081409',
    '--glint-core': 'rgba(246, 244, 178, 0.38)',
    '--glint-edge': 'rgba(148, 206, 102, 0.22)',
    '--halo-shadow': 'rgba(4, 12, 6, 0.76)',
    '--ambient-glow': 'rgba(156, 204, 96, 0.28)',
    '--btn-grad-top': '#edf09e',
    '--btn-grad-bottom': '#67a348',
  },
  fifth: {
    '--bg-abyss': '#110906',
    '--bg-mid': '#22130b',
    '--bg-shallow': '#382012',
    '--surface-bg': 'rgba(24, 14, 9, 0.78)',
    '--surface-bg-strong': 'rgba(16, 9, 6, 0.9)',
    '--surface-border': 'rgba(255, 198, 118, 0.42)',
    '--surface-border-hover': 'rgba(255, 232, 176, 0.8)',
    '--ink-primary': '#fffaf2',
    '--ink-secondary': '#f0d9bf',
    '--ink-muted': '#c7a482',
    '--accent-main': '#ffd170',
    '--accent-deep': '#6e3210',
    '--accent-ink': '#1a0903',
    '--glint-core': 'rgba(255, 244, 206, 0.44)',
    '--glint-edge': 'rgba(255, 134, 48, 0.28)',
    '--halo-shadow': 'rgba(14, 7, 4, 0.78)',
    '--ambient-glow': 'rgba(255, 170, 74, 0.34)',
    '--btn-grad-top': '#fff2c6',
    '--btn-grad-bottom': '#ff6e1e',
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
  const airBgRef = useRef<HTMLImageElement | null>(null);
  const earthBgRef = useRef<HTMLImageElement | null>(null);
  const fifthBgRef = useRef<HTMLImageElement | null>(null);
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
            : nextTheme === 'air'
              ? 'radial-gradient(circle, rgba(226,246,255,0.64) 0%, rgba(114,194,255,0.32) 42%, transparent 72%)'
              : nextTheme === 'earth'
                ? 'radial-gradient(circle, rgba(228,236,140,0.58) 0%, rgba(86,154,68,0.34) 42%, transparent 72%)'
                : nextTheme === 'fifth'
                  ? 'radial-gradient(circle, rgba(255,244,206,0.72) 0%, rgba(255,118,34,0.38) 42%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(132,252,244,0.62) 0%, rgba(16,142,158,0.3) 42%, transparent 72%)';

        tl.fromTo(
          sw,
          { scale: 0.05, opacity: 0.92 },
          { scale: 3.6, opacity: 0, duration: 1.1, ease: 'power3.out' },
          0,
        );
      }

      // 2. Smooth GSAP cross-morph of photorealistic Water <-> Fire <-> Air <-> Earth <-> Fifth Element backdrops
      if (
        waterBgRef.current &&
        fireBgRef.current &&
        airBgRef.current &&
        earthBgRef.current &&
        fifthBgRef.current
      ) {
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
        tl.to(
          airBgRef.current,
          {
            opacity: nextTheme === 'air' ? 0.86 : 0,
            scale: nextTheme === 'air' ? 1.02 : 1.09,
            duration: 1.15,
            ease: 'power2.inOut',
          },
          0,
        );
        tl.to(
          earthBgRef.current,
          {
            opacity: nextTheme === 'earth' ? 0.84 : 0,
            scale: nextTheme === 'earth' ? 1.02 : 1.09,
            duration: 1.15,
            ease: 'power2.inOut',
          },
          0,
        );
        tl.to(
          fifthBgRef.current,
          {
            opacity: nextTheme === 'fifth' ? 0.86 : 0,
            scale: nextTheme === 'fifth' ? 1.02 : 1.09,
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
        {
          y:
            nextTheme === 'fire'
              ? -8
              : nextTheme === 'air'
                ? -12
                : nextTheme === 'earth'
                  ? 5
                  : nextTheme === 'fifth'
                    ? -10
                    : 8,
        },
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
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';

  return (
    <div
      id="top"
      ref={mainRef}
      data-theme={theme}
      className="relative min-h-screen overflow-x-clip text-[var(--ink-primary)] selection:bg-[var(--accent-main)] selection:text-[var(--accent-ink)]"
    >
      {/* Hidden SVG Optical Filters (volcanic heat-haze & soft luminous glow) */}
      <ElementalFilterDefs theme={theme} />

      {/* Living Photorealistic World Backdrop (Water <-> Fire <-> Air <-> Earth <-> Fifth Element) */}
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
          <img
            ref={airBgRef}
            src={GENERATED_MEDIA.airBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.09] object-cover opacity-0"
          />
          <img
            ref={earthBgRef}
            src={GENERATED_MEDIA.earthBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.09] object-cover opacity-0"
          />
          <img
            ref={fifthBgRef}
            src={GENERATED_MEDIA.fifthBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.09] object-cover opacity-0"
          />
        </div>
        {/* Measured readability scrim preserving photorealistic scenery while keeping 7:1+ text contrast */}
        <div
          className="absolute inset-0 transition-colors duration-1000"
          style={{
            background: isFire
              ? 'radial-gradient(115% 80% at 50% 35%, rgba(20,6,2,0.34) 0%, rgba(14,4,2,0.58) 65%, rgba(8,2,1,0.78) 100%)'
              : isAir
                ? 'radial-gradient(115% 80% at 50% 35%, rgba(7,19,38,0.42) 0%, rgba(5,15,32,0.62) 65%, rgba(4,11,24,0.78) 100%)'
                : isEarth
                  ? 'radial-gradient(115% 80% at 50% 35%, rgba(7,16,10,0.44) 0%, rgba(5,13,8,0.64) 65%, rgba(4,10,6,0.82) 100%)'
                  : isFifth
                    ? 'radial-gradient(115% 80% at 50% 35%, rgba(18,10,6,0.46) 0%, rgba(14,8,5,0.66) 65%, rgba(10,5,3,0.84) 100%)'
                    : 'radial-gradient(115% 80% at 50% 35%, rgba(3,24,32,0.28) 0%, rgba(2,18,26,0.54) 65%, rgba(2,12,18,0.74) 100%)',
          }}
        />
      </div>

      {/* Swaying Underwater Kelp / Seaweed in Water mode */}
      <ViewportFloraFrame theme={theme} />

      {/* Cinema-Grade Real-Time WebGL Shaders: Turbulent Fire, Stratospheric Wind, Forest Sunbeams & Fifth Element Temple Beam */}
      <RealisticFireLayer theme={theme} />
      <RealisticAirLayer theme={theme} />
      <RealisticEarthLayer theme={theme} />
      <RealisticFifthLayer theme={theme} />

      {/* Live Fluid Surface Canvas: Ripples & Bubbles <-> Spark Streaks <-> Wind Motes <-> Forest Spores <-> Celestial Light Motes */}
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

      {/* Compact Floating 4-Element Switcher Dock (bottom-right, <= 44px height) */}
      <div
        data-elemental-surface="true"
        className="floating-raft fixed bottom-4 right-4 z-40 inline-flex w-fit items-center gap-1 rounded-xl p-1"
        aria-label="Быстрое переключение стихии и звука"
      >
        {(
          [
            { id: 'water', label: 'Вода', aria: 'Переключить тему на Воду', Icon: Waves },
            { id: 'fire', label: 'Огонь', aria: 'Переключить тему на Огонь', Icon: Flame },
            { id: 'air', label: 'Воздух', aria: 'Переключить тему на Воздух', Icon: Wind },
            { id: 'earth', label: 'Земля', aria: 'Переключить тему на Землю', Icon: Mountain },
            { id: 'fifth', label: 'Лилу', aria: 'Переключить тему на Пятый элемент (Лилу)', Icon: Sparkles },
          ] as const
        ).map(({ id, label, aria, Icon }) => {
          const active = theme === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              aria-label={aria}
              onClick={(e) =>
                handleToggleTheme(id, {
                  x: e.clientX,
                  y: e.clientY,
                })
              }
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-all active:scale-95 ${
                active
                  ? 'elemental-btn-primary shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}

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
