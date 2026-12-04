import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { ElementTheme } from '../utils/buoyancy';
import { LAGOON_WAYPOINTS, type LagoonWaypoint } from '../data/sanctuaryData';
import { FloatingObject } from './FloatingObject';
import { SanctuaryLagoonMapSvg } from './ExoticSvgs';
import { soundEngine } from '../utils/soundEngine';
import { emitSurfaceRipple } from './FluidSurfaceCanvas';

export function LagoonMapSection({ theme }: { theme: ElementTheme }) {
  const [selectedId, setSelectedId] = useState<string>(LAGOON_WAYPOINTS[0].id);
  const dossierRef = useRef<HTMLDivElement | null>(null);
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';

  const activeWaypoint =
    LAGOON_WAYPOINTS.find((wp) => wp.id === selectedId) ?? LAGOON_WAYPOINTS[0];

  const handleSelectWaypoint = (
    wp: LagoonWaypoint,
    clientX: number,
    clientY: number,
  ) => {
    setSelectedId(wp.id);
    soundEngine.playClick(theme, 0.9 + Number(wp.label) * 0.08);
    emitSurfaceRipple(clientX, clientY, 'click');
  };

  useEffect(() => {
    const el = dossierRef.current;
    if (!el) return;
    gsap.fromTo(
      el,
      { opacity: 0.45, y: 10 },
      { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out' },
    );
  }, [selectedId, theme]);

  return (
    <section
      id="routes"
      className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="mb-10 max-w-2xl">
        <p className="mb-2 text-xs font-medium tracking-[0.14em] text-[var(--accent-main)]">
          02. Карта стихий и маршруты
        </p>
        <h2 className="font-display text-balance text-3xl font-semibold leading-tight text-[var(--ink-primary)] sm:text-5xl">
          {isFire
            ? 'Четыре точки термального кольца кальдеры'
            : isAir
              ? 'Четыре высоты небесного маршрута ветров'
              : isEarth
                ? 'Четыре стоянки древнего лесного каньона'
                : isFifth
                  ? 'Четыре узла маршрута Пятого элемента'
                  : 'Четыре остановки на глади экзотической лагуны'}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
          Выберите любую точку на интерактивной топографической карте, чтобы изучить температурный режим, длительность ритуала и впечатления гостей.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Interactive SVG Topographic Map */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          <FloatingObject
            theme={theme}
            idleMotion={false}
            maxTilt={1.8}
            className="p-3 sm:p-4"
          >
            <SanctuaryLagoonMapSvg
              theme={theme}
              waypoints={LAGOON_WAYPOINTS}
              selectedId={selectedId}
              onSelectWaypoint={handleSelectWaypoint}
            />
          </FloatingObject>

          {/* Accessible quick-select waypoint buttons */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {LAGOON_WAYPOINTS.map((wp) => {
              const isSelected = wp.id === selectedId;
              const name = isFire
                ? wp.fireName
                : isAir
                  ? wp.airName
                  : isEarth
                    ? wp.earthName
                    : isFifth
                      ? wp.fifthName
                      : wp.waterName;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={(e) => handleSelectWaypoint(wp, e.clientX, e.clientY)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition-all duration-200 ${
                    isSelected
                      ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-ink)] font-semibold'
                      : 'border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-secondary)] hover:border-[var(--surface-border-hover)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="font-mono-tabular block text-[11px] opacity-80">
                    {wp.label}
                  </span>
                  <span className="block truncate">{name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Floating Architectural Dossier + Adjacent Guest Proof */}
        <div className="lg:col-span-5">
          <FloatingObject
            theme={theme}
            phaseOffset={2.2}
            amplitude={5}
            maxTilt={3.8}
            className="h-full p-6 sm:p-7"
          >
            <div ref={dossierRef} className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
                  <span className="font-mono-tabular text-[var(--accent-main)]">
                    Точка {activeWaypoint.label}
                  </span>
                  <span className="font-mono-tabular">{activeWaypoint.coordinates}</span>
                </div>

                <h3
                  data-testid="active-waypoint-title"
                  className="font-display mt-2 text-3xl font-semibold text-[var(--ink-primary)]"
                >
                  {isFire
                    ? activeWaypoint.fireName
                    : isAir
                      ? activeWaypoint.airName
                      : isEarth
                        ? activeWaypoint.earthName
                        : isFifth
                          ? activeWaypoint.fifthName
                          : activeWaypoint.waterName}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {isFire
                    ? activeWaypoint.fireSummary
                    : isAir
                      ? activeWaypoint.airSummary
                      : isEarth
                        ? activeWaypoint.earthSummary
                        : isFifth
                          ? activeWaypoint.fifthSummary
                          : activeWaypoint.waterSummary}
                </p>

                {/* Quantitative metrics grid */}
                <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[var(--surface-border)] py-4">
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Температура среды</dt>
                    <dd className="font-mono-tabular mt-1 text-lg font-medium text-[var(--accent-main)]">
                      {isFire
                        ? activeWaypoint.fireTemp
                        : isAir
                          ? activeWaypoint.airTemp
                          : isEarth
                            ? activeWaypoint.earthTemp
                            : isFifth
                              ? activeWaypoint.fifthTemp
                              : activeWaypoint.waterTemp}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Длительность сеанса</dt>
                    <dd className="font-mono-tabular mt-1 text-lg font-medium text-[var(--ink-primary)]">
                      {activeWaypoint.duration}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[var(--ink-muted)]">Параметры точки</dt>
                    <dd className="font-mono-tabular mt-1 text-xs text-[var(--ink-secondary)]">
                      {isFire
                        ? activeWaypoint.fireDepthOrHeat
                        : isAir
                          ? activeWaypoint.airDepthOrHeat
                          : isEarth
                            ? activeWaypoint.earthDepthOrHeat
                            : isFifth
                              ? activeWaypoint.fifthDepthOrHeat
                              : activeWaypoint.depthOrHeat}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Attributable Testimonial adjacent to proof */}
              <blockquote className="rounded-xl border border-[var(--surface-border)] bg-black/15 p-4">
                <p className="text-sm italic leading-relaxed text-[var(--ink-primary)]">
                  «{activeWaypoint.testimonialQuote}»
                </p>
                <footer className="mt-3 text-xs text-[var(--ink-muted)]">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {activeWaypoint.testimonialAuthor}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeWaypoint.testimonialRole}</span>
                </footer>
              </blockquote>
            </div>
          </FloatingObject>
        </div>
      </div>
    </section>
  );
}
