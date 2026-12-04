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

export default function App() {
  const [theme, setTheme] = useState<ElementTheme>('water');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedPavilionId, setSelectedPavilionId] = useState<string>(
    SANCTUARY_PAVILIONS[0].id,
  );
  const shockwaveRef = useRef<HTMLDivElement | null>(null);
  const themeTlRef = useRef<gsap.core.Timeline | null>(null);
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

      // Cancel any in-flight transition cleanly so rapid taps never stack or flicker
      themeTlRef.current?.kill();
      const tl = gsap.timeline();
      themeTlRef.current = tl;

      // 1. Subtle, non-blinding elemental ripple pulse (avoids bright strobe flash on mobile)
      if (shockwaveRef.current) {
        const sw = shockwaveRef.current;
        sw.style.left = `${cx}px`;
        sw.style.top = `${cy}px`;
        sw.style.background =
          nextTheme === 'fire'
            ? 'radial-gradient(circle, rgba(255,156,56,0.34) 0%, rgba(224,62,12,0.16) 44%, transparent 72%)'
            : nextTheme === 'air'
              ? 'radial-gradient(circle, rgba(214,242,255,0.32) 0%, rgba(114,194,255,0.14) 44%, transparent 72%)'
              : nextTheme === 'earth'
                ? 'radial-gradient(circle, rgba(214,228,132,0.3) 0%, rgba(86,154,68,0.16) 44%, transparent 72%)'
                : nextTheme === 'fifth'
                  ? 'radial-gradient(circle, rgba(255,232,172,0.36) 0%, rgba(255,118,34,0.18) 44%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(132,252,244,0.32) 0%, rgba(16,142,158,0.14) 44%, transparent 72%)';

        tl.fromTo(
          sw,
          { scale: 0.14, opacity: 0.85 },
          { scale: 2.2, opacity: 0, duration: 0.72, ease: 'power2.out' },
          0,
        );
      }

      // 2. Smooth GPU-only opacity/scale cross-morph of photorealistic backdrops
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
            scale: nextTheme === 'water' ? 1.02 : 1.06,
            duration: 0.85,
            ease: 'power2.inOut',
            overwrite: 'auto',
          },
          0,
        );
        tl.to(
          fireBgRef.current,
          {
            opacity: nextTheme === 'fire' ? 0.82 : 0,
            scale: nextTheme === 'fire' ? 1.02 : 1.06,
            duration: 0.85,
            ease: 'power2.inOut',
            overwrite: 'auto',
          },
          0,
        );
        tl.to(
          airBgRef.current,
          {
            opacity: nextTheme === 'air' ? 0.86 : 0,
            scale: nextTheme === 'air' ? 1.02 : 1.06,
            duration: 0.85,
            ease: 'power2.inOut',
            overwrite: 'auto',
          },
          0,
        );
        tl.to(
          earthBgRef.current,
          {
            opacity: nextTheme === 'earth' ? 0.84 : 0,
            scale: nextTheme === 'earth' ? 1.02 : 1.06,
            duration: 0.85,
            ease: 'power2.inOut',
            overwrite: 'auto',
          },
          0,
        );
        tl.to(
          fifthBgRef.current,
          {
            opacity: nextTheme === 'fifth' ? 0.86 : 0,
            scale: nextTheme === 'fifth' ? 1.02 : 1.06,
            duration: 0.85,
            ease: 'power2.inOut',
            overwrite: 'auto',
          },
          0,
        );
      }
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
            className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0"
          />
          <img
            ref={airBgRef}
            src={GENERATED_MEDIA.airBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0"
          />
          <img
            ref={earthBgRef}
            src={GENERATED_MEDIA.earthBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0"
          />
          <img
            ref={fifthBgRef}
            src={GENERATED_MEDIA.fifthBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0"
          />
        </div>
        {/* Stable neutral-warm readability scrim (never snaps brightness on theme switch) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(115% 82% at 50% 34%, rgba(6,10,14,0.36) 0%, rgba(6,9,13,0.60) 64%, rgba(4,6,10,0.80) 100%)',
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

      {/* GSAP Elemental Transition Ripple Overlay */}
      <div
        ref={shockwaveRef}
        aria-hidden="true"
        className="pointer-events-none fixed z-[25] h-[68vmax] w-[68vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 will-change-transform"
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
      <footer className="relative z-10 border-t border-[var(--surface-border)] bg-[var(--surface-bg-strong)] pb-20 backdrop-blur-xl sm:pb-0">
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

      {/* Compact Floating 5-Element Switcher Dock (centered on mobile, bottom-right on desktop) */}
      <div
        data-elemental-surface="true"
        className="floating-raft fixed bottom-3 left-1/2 z-40 inline-flex w-fit -translate-x-1/2 items-center gap-1 rounded-xl p-1 sm:bottom-4 sm:left-auto sm:right-4 sm:translate-x-0"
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
              className={`relative inline-flex h-10 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors active:scale-95 ${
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
