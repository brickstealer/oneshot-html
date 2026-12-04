import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDown, Flame, Volume2, VolumeX, Waves } from 'lucide-react';
import type { ElementTheme } from '../utils/buoyancy';
import { GENERATED_MEDIA } from './ElementalFloraSvgs';
import { FloatingButton, FloatingObject } from './FloatingObject';
import { emitSurfaceRipple } from './FluidSurfaceCanvas';
import { soundEngine } from '../utils/soundEngine';

interface HeroSectionProps {
  theme: ElementTheme;
  soundEnabled: boolean;
  onToggleTheme: (next: ElementTheme, origin?: { x: number; y: number }) => void;
  onToggleSound: () => void;
  onExplorePavilions: () => void;
}

export function HeroSection({
  theme,
  soundEnabled,
  onToggleTheme,
  onToggleSound,
  onExplorePavilions,
}: HeroSectionProps) {
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const haloRingRef = useRef<SVGSVGElement | null>(null);
  const [pulseCount, setPulseCount] = useState(0);
  const isFire = theme === 'fire';

  useEffect(() => {
    const el = headlineRef.current;
    if (!el) return;
    gsap.fromTo(
      el,
      { opacity: 0.4, y: 12 },
      { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out' },
    );
  }, [theme]);

  useEffect(() => {
    const ring = haloRingRef.current;
    if (!ring) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const tween = gsap.to(ring, {
      rotation: 360,
      duration: isFire ? 36 : 56,
      repeat: -1,
      ease: 'none',
    });
    return () => {
      tween.kill();
    };
  }, [isFire]);

  const metrics = isFire
    ? [
        { value: '92,0 °C', label: 'Жар расплавленной кальдеры' },
        { value: '14', label: 'Базальтовых очагов в огне' },
        { value: '4,8 га', label: 'Огненного вулканического поля' },
        { value: '360°', label: 'Завеса дыма и живых искр' },
      ]
    : [
        { value: '28,4 °C', label: 'Прозрачная бирюзовая вода' },
        { value: '14', label: 'Островов среди кувшинок' },
        { value: '4,8 га', label: 'Живой лагуны и водорослей' },
        { value: '360°', label: 'Солнечной водной каустики' },
      ];

  const handleSculptureClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    setPulseCount((c) => c + 1);
    soundEngine.playClick(theme, 0.88 + (pulseCount % 4) * 0.09);
    emitSurfaceRipple(e.clientX, e.clientY, 'click');
  };

  return (
    <section
      id="elements"
      className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-16"
    >
      {/* Main 2-column balanced Hero split */}
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: Editorial Proposition & Elemental Switcher */}
        <div className="flex flex-col justify-between gap-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-main)]">
              Архипелаг KAIROA · Живая стихия воды и пламени
            </p>

            <h1
              ref={headlineRef}
              className="font-display mt-4 max-w-2xl text-balance text-[clamp(2.45rem,4.6vw,4.35rem)] font-semibold leading-[1.06] tracking-[-0.015em] text-[var(--ink-primary)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
            >
              {isFire
                ? 'Мир, охваченный живым пламенем и обсидиановым жаром'
                : 'Мир, рождённый из живой воды, кувшинок и каустики'}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-lg">
              {isFire
                ? 'Каждый блок высечен из раскалённого базальта и охвачен языками огня, дыма и искр. Переключите стихию, чтобы вернуться к прохладной глади водоёма.'
                : 'Плавающие острова среди водяных лилий, мшистых кувшинов и колышущихся водорослей. Коснитесь любого элемента, чтобы пустить рябь и услышать плеск воды.'}
            </p>
          </div>

          {/* Primary CTA + Interactive Elemental Switcher Toolbar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
            <FloatingButton
              theme={theme}
              variant="primary"
              onClick={onExplorePavilions}
              className="px-6 py-3 text-sm"
            >
              Выбрать павильон
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </FloatingButton>

            {/* Sculpted Floating Water <-> Fire Switcher */}
            <div
              role="group"
              aria-label="Переключение стихии сайта"
              data-elemental-surface="true"
              className="floating-raft inline-flex items-center gap-1 rounded-xl p-1"
            >
              <button
                type="button"
                aria-pressed={!isFire}
                onClick={(e) =>
                  onToggleTheme('water', { x: e.clientX, y: e.clientY })
                }
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
                  !isFire
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Waves className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Вода
              </button>

              <button
                type="button"
                aria-pressed={isFire}
                onClick={(e) =>
                  onToggleTheme('fire', { x: e.clientX, y: e.clientY })
                }
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
                  isFire
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Огонь
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Выключить звуки стихий' : 'Включить звуки стихий'}
              className="floating-raft inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap hover:text-[var(--ink-primary)]"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[var(--accent-main)]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Звук вкл' : 'Звук выкл'}</span>
            </button>
          </div>
        </div>

        {/* Right: Dominant Photorealistic Blooming Water Lily / Burning Obsidian Rose Medallion */}
        <div className="lg:col-span-5">
          <FloatingObject
            theme={theme}
            phaseOffset={0.6}
            amplitude={6.5}
            maxTilt={5}
            floraVariant="full"
            className="flex h-full min-h-[360px] flex-col items-center justify-between p-6 text-center sm:p-7"
          >
            <div className="flex w-full items-center justify-between text-xs text-[var(--ink-muted)]">
              <span className="font-mono-tabular">14°22′N · 121°04′E</span>
              <span className="text-[var(--accent-main)]">
                {isFire ? 'Пламенная роза кальдеры' : 'Живая кувшинка лагуны'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSculptureClick}
              aria-label={
                isFire
                  ? 'Вызвать всплеск пламени и искр от огненной розы'
                  : 'Вызвать круги по воде от живой кувшинки'
              }
              className="group relative my-3 flex h-60 w-60 cursor-pointer items-center justify-center rounded-full p-2 transition-transform duration-300 hover:scale-[1.03] active:scale-95 sm:h-64 sm:w-64"
            >
              {/* Delicate rotating orbital meniscus / ember ring around photorealistic bloom */}
              <svg
                ref={haloRingRef}
                viewBox="0 0 260 260"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle
                  cx="130"
                  cy="130"
                  r="125"
                  stroke={isFire ? '#FF9A3C' : '#7EF7EE'}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                  strokeDasharray="6 8"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="116"
                  stroke={isFire ? '#FF5E14' : '#40D6CA'}
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
              </svg>

              {/* Cross-morphing photorealistic Water Lily <-> Volcanic Fire Rose */}
              <div className="relative h-full w-full overflow-hidden rounded-full border border-[var(--surface-border-hover)] shadow-[0_0_45px_-6px_var(--ambient-glow)]">
                <img
                  src={GENERATED_MEDIA.waterLilyHero}
                  alt={isFire ? '' : 'Цветущая белая кувшинка с каплями росы на изумрудном листе в воде'}
                  aria-hidden={isFire}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
                    isFire ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
                  }`}
                />
                <img
                  src={GENERATED_MEDIA.fireRoseHero}
                  alt={isFire ? 'Обсидиановая вулканическая роза, охваченная живыми языками пламени и искрами' : ''}
                  aria-hidden={!isFire}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
                    isFire ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/25"
                />
              </div>
            </button>

            <div className="w-full border-t border-[var(--surface-border)] pt-4">
              <p className="text-xs text-[var(--ink-secondary)]">
                {isFire
                  ? 'Коснитесь пылающей розы, чтобы поднять вихрь искр и услышать треск пламени'
                  : 'Коснитесь кувшинки, чтобы пустить круги по воде и услышать перелив лагуны'}
              </p>
            </div>
          </FloatingObject>
        </div>
      </div>

      {/* Full-width 4-column Floating Metrics Strip below the Hero split */}
      <div className="mt-10 grid grid-cols-2 gap-4 lg:mt-12 lg:grid-cols-4 lg:gap-5">
        {metrics.map((m, idx) => (
          <FloatingObject
            key={m.label}
            theme={theme}
            phaseOffset={1.1 + idx * 0.9}
            amplitude={4}
            maxTilt={3.5}
            floraVariant="subtle"
            className="kairoa-morph-pulse p-5"
          >
            <p className="font-mono-tabular text-2xl font-medium text-[var(--accent-main)] sm:text-3xl">
              {m.value}
            </p>
            <p className="mt-1.5 text-xs leading-snug text-[var(--ink-secondary)]">
              {m.label}
            </p>
          </FloatingObject>
        ))}
      </div>
    </section>
  );
}
