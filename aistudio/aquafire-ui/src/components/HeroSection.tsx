import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDown, Flame, Mountain, Sparkles, Volume2, VolumeX, Waves, Wind } from 'lucide-react';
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
  const isWater = theme === 'water';
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';

  useEffect(() => {
    const el = headlineRef.current;
    if (!el) return;
    gsap.fromTo(
      el,
      { opacity: 0.84, y: 4 },
      { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
    );
  }, [theme]);

  useEffect(() => {
    const ring = haloRingRef.current;
    if (!ring) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const tween = gsap.to(ring, {
      rotation: 360,
      duration: isFire ? 36 : isAir ? 48 : isEarth ? 72 : isFifth ? 40 : 56,
      repeat: -1,
      ease: 'none',
    });
    return () => {
      tween.kill();
    };
  }, [isFire, isAir, isEarth, isFifth]);

  const metrics = isFire
    ? [
        { value: '92,0 °C', label: 'Жар расплавленной кальдеры' },
        { value: '14', label: 'Базальтовых очагов в огне' },
        { value: '4,8 га', label: 'Огненного вулканического поля' },
        { value: '360°', label: 'Завеса дыма и живых искр' },
      ]
    : isAir
      ? [
          { value: '2 890 м', label: 'Высота над морем облаков' },
          { value: '4,6 м/с', label: 'Шёлковый альпийский бриз' },
          { value: '98%', label: 'Чистота горного озона' },
          { value: '360°', label: 'Стратосферная панорама неба' },
        ]
      : isEarth
        ? [
            { value: '18,6 °C', label: 'Прохлада мшистого каньона' },
            { value: '420 млн', label: 'Лет древней породе сланца' },
            { value: '88%', label: 'Влажность реликтовых мхов' },
            { value: '360°', label: 'Кедровый лес и лучи рассвета' },
          ]
        : isFifth
          ? [
              { value: '5 000 лет', label: 'Цикл пробуждения Храма' },
              { value: '4 камня', label: 'Вода, Огонь, Воздух, Земля' },
              { value: '2263 г.', label: 'Космопорт и Флостон Парадайз' },
              { value: '100%', label: 'Мультипаспорт подтверждён' },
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
              Архипелаг KAIROA · Вода, Огонь, Воздух, Земля и Пятый Элемент
            </p>

            <h1
              ref={headlineRef}
              className="font-display mt-4 max-w-2xl text-balance text-[clamp(2.45rem,4.6vw,4.35rem)] font-semibold leading-[1.06] tracking-[-0.015em] text-[var(--ink-primary)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
            >
              {isFire
                ? 'Мир, охваченный живым пламенем и обсидиановым жаром'
                : isAir
                  ? 'Мир, парящий в потоках ветра над морем облаков'
                  : isEarth
                    ? 'Мир, высеченный из древнего камня, мха и кварца'
                    : isFifth
                      ? 'Пятый элемент: Лилу, Мультипаспорт и свет четырёх камней'
                      : 'Мир, рождённый из живой воды, кувшинок и каустики'}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-lg">
              {isFire
                ? 'Каждый блок высечен из раскалённого базальта и охвачен языками огня, дыма и искр. Переключите стихию, чтобы вернуться к лагуне, ветру, лесу или Храму.'
                : isAir
                  ? 'Невесомые павильоны скользят в чистых струях высокогорного ветра среди шёлковой дымки и летящих пушинок. Коснитесь пространства, чтобы поднять вихрь и услышать эолову арфу.'
                  : isEarth
                    ? 'Монолитные сланцевые террасы укрыты бархатным изумрудным мхом, папоротниками и прожилками кварца. Коснитесь камня, чтобы пробудить золотую пыльцу и резонанс земли.'
                    : isFifth
                      ? 'Высшее существо, соединяющее Воду, Огонь, Воздух и Землю в едином луче Храма. Коснитесь медальона, чтобы активировать Мультипаспорт и пробудить сияние четырёх камней.'
                      : 'Плавающие острова среди водяных лилий, мшистых кувшинов и колышущихся водорослей. Коснитесь любого элемента, чтобы пустить рябь и услышать плеск воды.'}
            </p>
          </div>

          {/* Primary CTA + Interactive 4-Element Switcher Toolbar */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <FloatingButton
                theme={theme}
                variant="primary"
                onClick={onExplorePavilions}
                className="px-5 py-3 text-sm"
              >
                Выбрать павильон
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </FloatingButton>

              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Выключить звуки стихий' : 'Включить звуки стихий'}
                className="floating-raft inline-flex min-h-[44px] w-fit cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap hover:text-[var(--ink-primary)]"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[var(--accent-main)]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
                )}
                <span>{soundEnabled ? 'Звук вкл' : 'Без звука'}</span>
              </button>
            </div>

            {/* Sculpted Floating 5-Element Switcher (single symmetrical row on mobile & desktop) */}
            <div
              role="group"
              aria-label="Переключение стихии сайта"
              data-elemental-surface="true"
              className="floating-raft grid w-full grid-cols-5 items-center gap-1 rounded-xl p-1 sm:inline-flex sm:w-fit"
            >
              <button
                type="button"
                aria-pressed={isWater}
                onClick={(e) =>
                  onToggleTheme('water', { x: e.clientX, y: e.clientY })
                }
                className={`relative inline-flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-200 sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
                  isWater
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Waves className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Вода</span>
              </button>

              <button
                type="button"
                aria-pressed={isFire}
                onClick={(e) =>
                  onToggleTheme('fire', { x: e.clientX, y: e.clientY })
                }
                className={`relative inline-flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-200 sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
                  isFire
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Огонь</span>
              </button>

              <button
                type="button"
                aria-pressed={isAir}
                onClick={(e) =>
                  onToggleTheme('air', { x: e.clientX, y: e.clientY })
                }
                className={`relative inline-flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-200 sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
                  isAir
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Wind className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Воздух</span>
              </button>

              <button
                type="button"
                aria-pressed={isEarth}
                onClick={(e) =>
                  onToggleTheme('earth', { x: e.clientX, y: e.clientY })
                }
                className={`relative inline-flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-200 sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
                  isEarth
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Mountain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Земля</span>
              </button>

              <button
                type="button"
                aria-pressed={isFifth}
                onClick={(e) =>
                  onToggleTheme('fifth', { x: e.clientX, y: e.clientY })
                }
                className={`relative inline-flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-200 sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
                  isFifth
                    ? 'elemental-btn-primary shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Лилу</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Dominant Photorealistic Water Lily / Burning Obsidian Rose / Levitating Swan Feather Medallion */}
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
                {isFire
                  ? 'Пламенная роза кальдеры'
                  : isAir
                    ? 'Парящее перо стратосферы'
                    : isEarth
                      ? 'Кристалл нефрита и кварца'
                      : isFifth
                        ? 'Лилу · Мультипаспорт'
                        : 'Живая кувшинка лагуны'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSculptureClick}
              aria-label={
                isFire
                  ? 'Вызвать всплеск пламени и искр от огненной розы'
                  : isAir
                    ? 'Поднять порыв ветра и пушинок от парящего пера'
                    : isEarth
                      ? 'Пробудить золотую пыльцу и резонанс нефритового кристалла'
                      : isFifth
                        ? 'Активировать Мультипаспорт Лилу и луч четырёх камней'
                        : 'Вызвать круги по воде от живой кувшинки'
              }
              className="group relative my-3 flex h-60 w-60 cursor-pointer items-center justify-center rounded-full p-2 transition-transform duration-300 hover:scale-[1.03] active:scale-95 sm:h-64 sm:w-64"
            >
              {/* Delicate rotating orbital meniscus / ember / airflow / mineral / temple prism ring */}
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
                  stroke={isFire ? '#FF9A3C' : isAir ? '#BBE4FF' : isEarth ? '#DCE88E' : isFifth ? '#FFD170' : '#7EF7EE'}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                  strokeDasharray="6 8"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="116"
                  stroke={isFire ? '#FF5E14' : isAir ? '#6DBEFF' : isEarth ? '#8BC95E' : isFifth ? '#FF6E1E' : '#40D6CA'}
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
              </svg>

              {/* Cross-morphing photorealistic Water Lily <-> Fire Rose <-> Swan Feather <-> Emerald Quartz <-> Leeloo Multipass */}
              <div className="relative h-full w-full overflow-hidden rounded-full border border-[var(--surface-border-hover)] shadow-[0_0_45px_-6px_var(--ambient-glow)]">
                <img
                  src={GENERATED_MEDIA.waterLilyHero}
                  alt={isWater ? 'Цветущая белая кувшинка с каплями росы на изумрудном листе в воде' : ''}
                  aria-hidden={!isWater}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
                    isWater ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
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
                <img
                  src={GENERATED_MEDIA.airFeatherHero}
                  alt={isAir ? 'Парящее белоснежное лебединое перо и шёлковые пушинки в воздушном вихре' : ''}
                  aria-hidden={!isAir}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
                    isAir ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
                  }`}
                />
                <img
                  src={GENERATED_MEDIA.earthCrystalHero}
                  alt={isEarth ? 'Друза природного изумрудного нефрита и янтарного кварца в бархатном мху' : ''}
                  aria-hidden={!isEarth}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
                    isEarth ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
                  }`}
                />
                <img
                  src={GENERATED_MEDIA.fifthLeelooMultipass}
                  alt={isFifth ? 'Лилу с огненно-рыжими волосами показывает Мультипаспорт' : ''}
                  aria-hidden={!isFifth}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover object-[74%_24%] transition-all duration-1000 ${
                    isFifth ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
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
                  : isAir
                    ? 'Коснитесь парящего пера, чтобы запустить вихрь пушинок и услышать звон ветра'
                    : isEarth
                      ? 'Коснитесь кристалла, чтобы рассыпать золотую пыльцу и услышать отклик камня'
                      : isFifth
                        ? 'Коснитесь Лилу, чтобы активировать Мультипаспорт и луч четырёх камней'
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
