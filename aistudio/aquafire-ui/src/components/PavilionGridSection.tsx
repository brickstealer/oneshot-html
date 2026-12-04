import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { computeParallaxRange, type ElementTheme } from '../utils/buoyancy';
import {
  PAVILION_FILTERS,
  SANCTUARY_PAVILIONS,
  type PavilionCategory,
  type SanctuaryPavilion,
} from '../data/sanctuaryData';
import { FloatingButton, FloatingObject } from './FloatingObject';
import { ElementalCardVisual } from './ElementalFloraSvgs';
import { soundEngine } from '../utils/soundEngine';
import { emitSurfaceRipple } from './FluidSurfaceCanvas';

gsap.registerPlugin(ScrollTrigger);

interface PavilionGridSectionProps {
  theme: ElementTheme;
  onSelectForBooking: (pavilion: SanctuaryPavilion) => void;
}

export function PavilionGridSection({
  theme,
  onSelectForBooking,
}: PavilionGridSectionProps) {
  const [activeFilter, setActiveFilter] = useState<PavilionCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';

  const visiblePavilions =
    activeFilter === 'all'
      ? SANCTUARY_PAVILIONS
      : SANCTUARY_PAVILIONS.filter((p) => p.category === activeFilter);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const isDesktop = window.innerWidth >= 768;
      const cards = gsap.utils.toArray<HTMLElement>('[data-parallax-layer="pavilion-card"]');

      cards.forEach((cardEl) => {
        const rawDepth = Number(cardEl.dataset.parallaxDepth ?? '0.5');
        const travel = isDesktop ? 36 : 14;
        const { fromY, toY } = computeParallaxRange(rawDepth, travel);

        gsap.fromTo(
          cardEl,
          { y: fromY },
          {
            y: toY,
            ease: 'none',
            scrollTrigger: {
              trigger: cardEl,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.9,
              invalidateOnRefresh: true,
            },
          },
        );

        const mediaEl = cardEl.querySelector<HTMLElement>('[data-parallax-media="true"]');
        if (mediaEl) {
          gsap.fromTo(
            mediaEl,
            { yPercent: -6 },
            {
              yPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: cardEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.85,
                invalidateOnRefresh: true,
              },
            },
          );
        }
      });
    }, section);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [activeFilter]);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [expandedId]);

  const handleFilterClick = (
    id: PavilionCategory,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    setActiveFilter(id);
    soundEngine.playClick(theme, 1.12);
    emitSurfaceRipple(e.clientX, e.clientY, 'click');
  };

  return (
    <section
      id="pavilions"
      ref={sectionRef}
      className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <p className="mb-2 text-xs font-medium tracking-[0.14em] text-[var(--accent-main)]">
            01. Архитектура поверхности
          </p>
          <h2 className="font-display text-balance text-3xl font-semibold leading-tight text-[var(--ink-primary)] sm:text-5xl">
            {isFire
              ? 'Объекты, парящие над жаром кальдеры'
              : isAir
                ? 'Террасы, левитирующие в потоках ветра'
                : isEarth
                  ? 'Монолиты, вросшие в древний лесной каньон'
                  : isFifth
                    ? 'Чертоги Храма и путь Пятого элемента'
                    : 'Павильоны, свободно дрейфующие на воде'}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            {isFire
              ? 'Каждый остров спроектирован из тёмного вулканического камня и реагирует на восходящие потоки тёплого воздуха.'
              : isAir
                ? 'Каждый павильон обтекаем чистыми воздушными струями над морем облаков и мягко отзывается невесомым креном на прикосновение.'
                : isEarth
                  ? 'Каждая терраса высечена из тёмного сланца и базальта, укрыта живым бархатным мхом и отзывается глубоким каменным резонансом.'
                  : isFifth
                    ? 'От камеры возрождения и терминала Мультипаспорта до алтаря четырёх камней — каждый чертог парит в золотом луче гармонии стихий.'
                    : 'Наведите курсор или коснитесь любого объекта — каждый павильон отзывается мягким покачиванием, световыми бликами и кругами по воде.'}
          </p>
        </div>

        {/* Interactive client-side category filter segmented bar */}
        <div
          role="tablist"
          aria-label="Фильтр павильонов по типу"
          className="floating-raft inline-flex flex-wrap items-center gap-1 rounded-xl p-1.5"
        >
          {PAVILION_FILTERS.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={(e) => handleFilterClick(tab.id, e)}
                className={`min-h-[38px] cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-200 ${
                  isActive
                    ? 'bg-[var(--accent-main)] text-[var(--accent-ink)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Asymmetric Bento Grid */}
      <div
        data-testid="pavilion-grid"
        className="grid grid-cols-1 gap-6 md:grid-cols-12"
      >
        {visiblePavilions.map((item, idx) => {
          const spanClass =
            visiblePavilions.length === 1
              ? 'md:col-span-12'
              : item.featured && activeFilter === 'all'
                ? 'md:col-span-7'
                : activeFilter === 'all'
                  ? 'md:col-span-5'
                  : 'md:col-span-6';

          const isExpanded = expandedId === item.id;
          const title = isFire
            ? item.fireTitle
            : isAir
              ? item.airTitle
              : isEarth
                ? item.earthTitle
                : isFifth
                  ? item.fifthTitle
                  : item.waterTitle;
          const subtitle = isFire
            ? item.fireSubtitle
            : isAir
              ? item.airSubtitle
              : isEarth
                ? item.earthSubtitle
                : isFifth
                  ? item.fifthSubtitle
                  : item.waterSubtitle;
          const description = isFire
            ? item.fireDescription
            : isAir
              ? item.airDescription
              : isEarth
                ? item.earthDescription
                : isFifth
                  ? item.fifthDescription
                  : item.waterDescription;
          const metric = isFire
            ? item.fireMetric
            : isAir
              ? item.airMetric
              : isEarth
                ? item.earthMetric
                : isFifth
                  ? item.fifthMetric
                  : item.waterMetric;

          // Alternating depth planes so adjacent cards glide at subtly different parallax speeds
          const parallaxDepth = idx % 2 === 0 ? 0.42 : 0.92;

          return (
            <div
              key={item.id}
              data-parallax-layer="pavilion-card"
              data-parallax-depth={parallaxDepth}
              className={`${spanClass} will-change-transform`}
            >
              <FloatingObject
                theme={theme}
                as="article"
                phaseOffset={item.phaseOffset + idx * 0.45}
                amplitude={5.5}
                maxTilt={4.2}
                className="h-full p-6 sm:p-7"
              >
                <div className="flex h-full flex-col justify-between gap-5">
                  <div>
                    {/* Clean unboxed metadata row with typographic separators */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                      <span className="font-mono-tabular text-[var(--accent-main)]">
                        {item.index}.
                      </span>
                      <span>{item.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{item.area}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.capacity}</span>
                    </div>

                    <h3 className="font-display mt-3 text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                      {title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--accent-main)]">{subtitle}</p>

                    {/* Photorealistic / painterly elemental showcase (amphora, flora, lagoon, volcanic brazier & fire) */}
                    <div className="my-5">
                      <ElementalCardVisual kind={item.svgKind} theme={theme} />
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {description}
                    </p>

                    {isExpanded && (
                      <div className="mt-4 border-t border-[var(--surface-border)] pt-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        <p>
                          <strong className="font-medium text-[var(--ink-primary)]">
                            Инженерная спецификация:{' '}
                          </strong>
                          {isFire
                            ? 'Термостойкий базальтовый каркас, естественная конвекционная вытяжка дыма, мягкая подсветка пола и индивидуальный температурный контур.'
                            : isAir
                              ? 'Аэродинамическая титаново-стеклянная консоль, эоловые акустические мембраны и система естественной озоновой циркуляции воздуха.'
                              : isEarth
                                ? 'Монолитные плиты тёсаного сланца, геотермальный прогрев основания, природный капиллярный полив живых мхов и кварцевая акустика.'
                                : isFifth
                                  ? 'Резной песчаник с гравировкой четырёх стихий, антигравитационная стабилизация контура, оптический сканер Мультипаспорта и гармонический излучатель света.'
                                  : 'Стабилизированные кедровые понтоны с гашением резкой волны, подводные оптические отражатели каустики и бесшумная фильтрация родниковой воды.'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-4">
                    <span className="font-mono-tabular text-xs text-[var(--ink-primary)]">
                      {metric}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playClick(theme, 1.05);
                          emitSurfaceRipple(e.clientX, e.clientY, 'hover');
                          setExpandedId(isExpanded ? null : item.id);
                        }}
                        className="min-h-[38px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap transition-colors hover:text-[var(--ink-primary)]"
                      >
                        {isExpanded ? 'Свернуть' : 'Детали'}
                      </button>

                      <FloatingButton
                        theme={theme}
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectForBooking(item);
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 text-xs"
                      >
                        Выбрать
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </FloatingButton>
                    </div>
                  </div>
                </div>
              </FloatingObject>
            </div>
          );
        })}
      </div>
    </section>
  );
}
