import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { ElementTheme } from '../utils/buoyancy';
import type { LagoonWaypoint } from '../data/sanctuaryData';

/**
 * Global hidden SVG definitions providing authentic optical filters:
 * - #kairoa-heat-haze: animated turbulence displacement for volcanic heat distortion
 * - #kairoa-soft-glint: delicate luminous specular bloom for exotic SVG sculptures
 */
export function ElementalFilterDefs({ theme }: { theme: ElementTheme }) {
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);

  useEffect(() => {
    const turb = turbRef.current;
    const disp = dispRef.current;
    if (!turb || !disp) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      disp.setAttribute('scale', '0');
      return;
    }

    // Smoothly ramp heat distortion scale via GSAP when entering Fire mode
    const scaleProxy = { value: theme === 'fire' ? 0 : 7 };
    const rampTween = gsap.to(scaleProxy, {
      value: theme === 'fire' ? 7 : 0,
      duration: 1.0,
      ease: 'power2.inOut',
      onUpdate: () => {
        disp.setAttribute('scale', scaleProxy.value.toFixed(2));
      },
    });

    const freqProxy = { y: 0.022 };
    let loopTween: gsap.core.Tween | null = null;
    if (theme === 'fire') {
      loopTween = gsap.to(freqProxy, {
        y: 0.046,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        onUpdate: () => {
          turb.setAttribute('baseFrequency', `0.014 ${freqProxy.y.toFixed(4)}`);
        },
      });
    }

    return () => {
      rampTween.kill();
      loopTween?.kill();
    };
  }, [theme]);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      focusable="false"
    >
      <defs>
        <filter id="kairoa-heat-haze" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            ref={turbRef}
            type="fractalNoise"
            baseFrequency="0.014 0.028"
            numOctaves={2}
            seed={4}
            result="noise"
          />
          <feDisplacementMap
            ref={dispRef}
            in="SourceGraphic"
            in2="noise"
            scale={0}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        <filter id="kairoa-soft-glint" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Architectural brand mark that morphs between a twin lagoon ripple and a rising caldera flame.
 */
export function BrandSigilSvg({ theme, className = 'h-7 w-7' }: { theme: ElementTheme; className?: string }) {
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="20"
        cy="20"
        r="17"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <circle
        cx="20"
        cy="20"
        r="11.5"
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeDasharray={isFire ? '4 3' : isAir ? '10 4' : isEarth ? '6 2' : isFifth ? '3 3' : '18 4'}
      />
      {isFire ? (
        <path
          d="M20 7.5C23.6 13 27 16.5 27 21.5C27 25.8 23.9 29.2 20 29.2C16.1 29.2 13 25.8 13 21.5C13 18.2 14.9 15.6 16.7 13.7C16.9 16.1 18.1 17.3 19.3 17.8C18.6 14.5 19.1 10.6 20 7.5Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
      ) : isAir ? (
        <>
          <path
            d="M10 18.5C14.5 14.5 22 14 26.2 16.5C29 18.2 28.5 22.2 24.8 22.2C22.4 22.2 21.2 20.4 22.6 18.8"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M11.5 24.5C16.2 21.8 23 22 28.5 24.5"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeOpacity="0.78"
          />
          <circle cx="15.5" cy="13.2" r="1.6" fill="currentColor" fillOpacity="0.85" />
        </>
      ) : isEarth ? (
        <>
          <polygon
            points="20,9.5 27.5,19 23.8,28 16.2,28 12.5,19"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M20 9.5 L20 28 M12.5 19 L27.5 19"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="1.1"
          />
          <circle cx="20" cy="19" r="2.2" fill="currentColor" />
        </>
      ) : isFifth ? (
        <>
          <path
            d="M20 7.5 L23 17 L32.5 20 L23 23 L20 32.5 L17 23 L7.5 20 L17 17 Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="2.4" fill="currentColor" />
        </>
      ) : (
        <>
          <path
            d="M10.5 21.5C13.5 17.8 16.8 17.8 20 21.5C23.2 25.2 26.5 25.2 29.5 21.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M12.5 15.8C15 13 17.5 13 20 15.8C22.5 18.6 25 18.6 27.5 15.8"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeOpacity="0.72"
          />
          <circle cx="20" cy="26.5" r="2.1" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/**
 * Multi-layered exotic botanical lotus (Water) / incandescent basalt bloom (Fire)
 * with GSAP breathing petal rotation and luminous core.
 */
export function ExoticLotusSvg({
  theme,
  className = 'h-64 w-64',
}: {
  theme: ElementTheme;
  className?: string;
}) {
  const outerRingRef = useRef<SVGGElement | null>(null);
  const innerRingRef = useRef<SVGGElement | null>(null);
  const isFire = theme === 'fire';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (outerRingRef.current) {
        gsap.to(outerRingRef.current, {
          rotation: 360,
          transformOrigin: '160px 160px',
          duration: isFire ? 42 : 64,
          repeat: -1,
          ease: 'none',
        });
      }
      if (innerRingRef.current) {
        gsap.to(innerRingRef.current, {
          rotation: -360,
          transformOrigin: '160px 160px',
          duration: isFire ? 30 : 48,
          repeat: -1,
          ease: 'none',
        });
      }
    });

    return () => ctx.revert();
  }, [isFire]);

  const outerPetals = Array.from({ length: 12 }, (_, idx) => idx * 30);
  const innerPetals = Array.from({ length: 8 }, (_, idx) => idx * 45 + 22.5);

  const primaryStroke = isFire ? '#FFB469' : '#8EF7EE';
  const secondaryStroke = isFire ? '#FF6B1A' : '#32BEB4';
  const coreFill = isFire ? '#FFE3A3' : '#DFFDFB';

  return (
    <svg
      viewBox="0 0 320 320"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="kairoa-lotus-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isFire ? '#FF7824' : '#49DBD0'} stopOpacity="0.38" />
          <stop offset="55%" stopColor={isFire ? '#B83308' : '#0E6B78'} stopOpacity="0.12" />
          <stop offset="100%" stopColor={isFire ? '#1A0703' : '#041922'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="kairoa-petal-grad" x1="160" y1="36" x2="160" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isFire ? '#FFD599' : '#C9FCF7'} stopOpacity="0.78" />
          <stop offset="60%" stopColor={isFire ? '#FF6A1A' : '#27ABA5'} stopOpacity="0.24" />
          <stop offset="100%" stopColor={isFire ? '#360F06' : '#062835'} stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Luminous pond/caldera aura beneath sculpture */}
      <circle cx="160" cy="160" r="148" fill="url(#kairoa-lotus-halo)" />

      {/* Concentric surface ripple / astrolabe rings */}
      <circle cx="160" cy="160" r="142" stroke={primaryStroke} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 7" />
      <circle cx="160" cy="160" r="118" stroke={secondaryStroke} strokeOpacity="0.34" strokeWidth="1" />
      <circle cx="160" cy="160" r="88" stroke={primaryStroke} strokeOpacity="0.25" strokeWidth="0.9" strokeDasharray="10 6" />

      {/* Outer rotating petal crown */}
      <g ref={outerRingRef}>
        {outerPetals.map((angle) => (
          <g key={`outer-${angle}`} transform={`rotate(${angle} 160 160)`}>
            <path
              d="M160 32 C176 72 182 112 160 154 C138 112 144 72 160 32 Z"
              fill="url(#kairoa-petal-grad)"
              stroke={primaryStroke}
              strokeOpacity="0.52"
              strokeWidth="1.1"
            />
            <line
              x1="160"
              y1="52"
              x2="160"
              y2="142"
              stroke={primaryStroke}
              strokeOpacity="0.35"
              strokeWidth="0.8"
            />
            <circle cx="160" cy="24" r="2.2" fill={primaryStroke} fillOpacity="0.7" />
          </g>
        ))}
      </g>

      {/* Counter-rotating inner botanical / crystalline crown */}
      <g ref={innerRingRef}>
        {innerPetals.map((angle) => (
          <g key={`inner-${angle}`} transform={`rotate(${angle} 160 160)`}>
            <path
              d="M160 70 C174 96 174 128 160 156 C146 128 146 96 160 70 Z"
              fill={secondaryStroke}
              fillOpacity="0.18"
              stroke={coreFill}
              strokeOpacity="0.65"
              strokeWidth="1.15"
            />
          </g>
        ))}
      </g>

      {/* Specular jewel heart */}
      <circle
        cx="160"
        cy="160"
        r="24"
        fill={isFire ? '#2A0B04' : '#062632'}
        stroke={primaryStroke}
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      <circle
        cx="160"
        cy="160"
        r="12"
        fill={coreFill}
        fillOpacity="0.9"
        filter="url(#kairoa-soft-glint)"
      />
      <circle cx="160" cy="160" r="5" fill={isFire ? '#FF5E0E' : '#107E86'} />
    </svg>
  );
}

/**
 * Bespoke architectural SVG line-art illustrations for each floating pavilion card.
 */
export function PavilionBlueprintSvg({
  kind,
  theme,
}: {
  kind: 'pavilion' | 'grotto' | 'rotunda' | 'pier';
  theme: ElementTheme;
}) {
  const strokeMain = theme === 'fire' ? '#FFB978' : '#8CF5EC';
  const strokeSoft = theme === 'fire' ? 'rgba(255,130,55,0.36)' : 'rgba(98,229,221,0.34)';
  const accentFill = theme === 'fire' ? 'rgba(255,107,26,0.18)' : 'rgba(74,217,206,0.16)';

  return (
    <svg
      viewBox="0 0 280 120"
      fill="none"
      aria-hidden="true"
      className="h-28 w-full"
    >
      {/* Horizon fluid line */}
      <path
        d="M10 92 Q70 84 140 92 T270 92"
        stroke={strokeSoft}
        strokeWidth="1.1"
      />
      <path
        d="M28 103 Q95 97 160 103 T252 103"
        stroke={strokeSoft}
        strokeWidth="0.8"
        strokeDasharray="4 6"
      />

      {kind === 'pavilion' && (
        <g>
          {/* Floating cedar pontoon + glass dome */}
          <path
            d="M52 86 L228 86 L216 94 L64 94 Z"
            fill={accentFill}
            stroke={strokeMain}
            strokeWidth="1.2"
          />
          <path
            d="M78 86 C78 44 108 24 140 24 C172 24 202 44 202 86"
            fill={accentFill}
            stroke={strokeMain}
            strokeWidth="1.4"
          />
          <path
            d="M102 86 C102 52 120 34 140 34 C160 34 178 52 178 86"
            stroke={strokeSoft}
            strokeWidth="1"
          />
          <line x1="140" y1="24" x2="140" y2="86" stroke={strokeSoft} strokeWidth="1" />
          <circle cx="140" cy="24" r="3" fill={strokeMain} />
          {/* Reflected light arc below pontoon */}
          <ellipse cx="140" cy="99" rx="52" ry="6" stroke={strokeMain} strokeOpacity="0.32" strokeWidth="1" />
        </g>
      )}

      {kind === 'grotto' && (
        <g>
          {/* Sculpted basalt/slate arch + submerged spring basin */}
          <path
            d="M44 92 C48 40 90 18 140 18 C190 18 232 40 236 92"
            stroke={strokeMain}
            strokeWidth="1.4"
            fill={accentFill}
          />
          <path
            d="M76 92 C82 54 108 38 140 38 C172 38 198 54 204 92"
            stroke={strokeMain}
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />
          {/* Rising mineral stream / vapor rings */}
          <ellipse cx="140" cy="84" rx="44" ry="8" stroke={strokeMain} strokeWidth="1.1" fill={accentFill} />
          <ellipse cx="140" cy="84" rx="22" ry="4" stroke={strokeMain} strokeOpacity="0.7" strokeWidth="1" />
          <path d="M132 76 C128 62 136 52 132 40" stroke={strokeMain} strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M148 76 C152 60 144 50 148 36" stroke={strokeMain} strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      )}

      {kind === 'rotunda' && (
        <g>
          {/* Acoustic parabolic chamber + concentric harmonic arcs */}
          <path
            d="M84 88 L84 48 C84 28 110 20 140 20 C170 20 196 28 196 48 L196 88"
            stroke={strokeMain}
            strokeWidth="1.4"
            fill={accentFill}
          />
          <line x1="70" y1="88" x2="210" y2="88" stroke={strokeMain} strokeWidth="1.4" />
          {[16, 28, 42].map((r) => (
            <circle
              key={r}
              cx="140"
              cy="56"
              r={r}
              stroke={strokeMain}
              strokeOpacity={0.7 - r * 0.01}
              strokeWidth="1"
              strokeDasharray={r === 28 ? '3 4' : undefined}
            />
          ))}
          <circle cx="140" cy="56" r="3.2" fill={strokeMain} />
        </g>
      )}

      {kind === 'pier' && (
        <g>
          {/* Floating lotus deck + central hearth/reflection pool */}
          <path
            d="M34 80 L246 80 L232 90 L48 90 Z"
            fill={accentFill}
            stroke={strokeMain}
            strokeWidth="1.3"
          />
          {/* Canopy pillars */}
          <line x1="88" y1="36" x2="88" y2="80" stroke={strokeMain} strokeWidth="1.2" />
          <line x1="192" y1="36" x2="192" y2="80" stroke={strokeMain} strokeWidth="1.2" />
          <path
            d="M66 40 Q140 22 214 40"
            stroke={strokeMain}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Lotus / flame centerpiece */}
          <path
            d="M140 50 C148 62 150 70 140 78 C130 70 132 62 140 50 Z"
            fill={strokeMain}
            fillOpacity="0.65"
          />
          <circle cx="140" cy="85" r="2.5" fill={strokeMain} />
        </g>
      )}
    </svg>
  );
}

/**
 * Interactive SVG topographic bathymetry / caldera contour map with clickable waypoints.
 */
export function SanctuaryLagoonMapSvg({
  theme,
  waypoints,
  selectedId,
  onSelectWaypoint,
}: {
  theme: ElementTheme;
  waypoints: LagoonWaypoint[];
  selectedId: string;
  onSelectWaypoint: (wp: LagoonWaypoint, clientX: number, clientY: number) => void;
}) {
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';
  const strokeMain = isFire
    ? '#FFB36B'
    : isAir
      ? '#9AD8FF'
      : isEarth
        ? '#CBE078'
        : isFifth
          ? '#FFD170'
          : '#7AF2E8';
  const contourStroke = isFire
    ? 'rgba(255,124,48,0.28)'
    : isAir
      ? 'rgba(154,216,255,0.28)'
      : isEarth
        ? 'rgba(168,214,120,0.3)'
        : isFifth
          ? 'rgba(255,198,118,0.32)'
          : 'rgba(92,226,216,0.26)';
  const deepFill = isFire
    ? 'rgba(130,36,8,0.24)'
    : isAir
      ? 'rgba(24,78,136,0.24)'
      : isEarth
        ? 'rgba(34,76,38,0.28)'
        : isFifth
          ? 'rgba(116,58,18,0.28)'
          : 'rgba(12,96,112,0.26)';

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-bg-strong)] p-3 sm:p-5">
      <svg
        viewBox="0 0 560 340"
        className={`h-auto w-full ${isFire ? 'fire-heat-haze' : ''}`}
        role="img"
        aria-label={
          isFire
            ? 'Интерактивная карта вулканической кальдеры KAIROA'
            : isAir
              ? 'Интерактивная карта воздушных течений и высот KAIROA'
              : isEarth
                ? 'Интерактивная геологическая карта лесного каньона KAIROA'
                : isFifth
                  ? 'Интерактивная карта Храма Пятого Элемента KAIROA'
                  : 'Интерактивная карта акватории и лагуны KAIROA'
        }
      >
        <defs>
          <radialGradient id="kairoa-map-depth" cx="50%" cy="50%" r="54%">
            <stop offset="0%" stopColor={isFire ? '#FF6B1A' : isAir ? '#67B8FF' : isEarth ? '#7CC452' : isFifth ? '#FFB84D' : '#35C8BE'} stopOpacity="0.28" />
            <stop offset="62%" stopColor={isFire ? '#6B1C06' : isAir ? '#143D73' : isEarth ? '#1F4A24' : isFifth ? '#6A2E0E' : '#0B4657'} stopOpacity="0.16" />
            <stop offset="100%" stopColor={isFire ? '#140603' : isAir ? '#061124' : isEarth ? '#071008' : isFifth ? '#140A06' : '#04141C'} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle bathymetric / thermal grid */}
        {[70, 140, 210, 280].map((y) => (
          <line
            key={`h-${y}`}
            x1="16"
            y1={y}
            x2="544"
            y2={y}
            stroke={contourStroke}
            strokeOpacity="0.35"
            strokeWidth="0.7"
          />
        ))}
        {[112, 224, 336, 448].map((x) => (
          <line
            key={`v-${x}`}
            x1={x}
            y1="16"
            x2={x}
            y2="324"
            stroke={contourStroke}
            strokeOpacity="0.35"
            strokeWidth="0.7"
          />
        ))}

        {/* Deep lagoon / caldera glow */}
        <ellipse cx="285" cy="175" rx="235" ry="135" fill="url(#kairoa-map-depth)" />

        {/* Organic bathymetric contour loops */}
        <path
          d="M72 172 C74 88 164 42 288 46 C418 50 498 106 492 184 C486 266 392 308 268 302 C142 296 70 248 72 172 Z"
          fill={deepFill}
          stroke={contourStroke}
          strokeWidth="1.2"
        />
        <path
          d="M118 172 C122 108 192 74 290 78 C388 82 448 124 442 184 C436 244 366 274 272 270 C176 266 114 230 118 172 Z"
          fill="none"
          stroke={contourStroke}
          strokeWidth="1.1"
          strokeDasharray="6 6"
        />
        <path
          d="M174 172 C180 130 226 108 292 112 C356 116 392 144 388 182 C384 222 338 242 276 238 C214 234 168 208 174 172 Z"
          fill="none"
          stroke={strokeMain}
          strokeOpacity="0.32"
          strokeWidth="1"
        />

        {/* Connecting floating pathway curve between waypoints */}
        <path
          d="M155 120 C215 84 282 78 345 95 C404 112 436 172 425 235 C412 292 285 288 205 255 C154 232 126 168 155 120"
          fill="none"
          stroke={strokeMain}
          strokeOpacity="0.48"
          strokeWidth="1.4"
          strokeDasharray="4 5"
        />

        {/* Compass rose miniature in bottom-right */}
        <g transform="translate(505, 290)" opacity="0.65">
          <circle cx="0" cy="0" r="18" stroke={strokeMain} strokeWidth="0.9" strokeOpacity="0.5" />
          <path d="M0 -14 L3 0 L0 14 L-3 0 Z" fill={strokeMain} fillOpacity="0.7" />
          <path d="M-14 0 L0 -3 L14 0 L0 3 Z" fill={strokeMain} fillOpacity="0.35" />
        </g>

        {/* Interactive Waypoints */}
        {waypoints.map((wp) => {
          const isSelected = wp.id === selectedId;
          const displayName = isFire
            ? wp.fireName
            : isAir
              ? wp.airName
              : isEarth
                ? wp.earthName
                : isFifth
                  ? wp.fifthName
                  : wp.waterName;
          return (
            <g
              key={wp.id}
              transform={`translate(${wp.x}, ${wp.y})`}
              role="button"
              tabIndex={0}
              aria-label={`Точка маршрута: ${displayName}`}
              aria-pressed={isSelected}
              className="cursor-pointer outline-none"
              onClick={(e) => onSelectWaypoint(wp, e.clientX, e.clientY)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  const rect = (e.currentTarget as SVGGElement).getBoundingClientRect();
                  onSelectWaypoint(wp, rect.left + rect.width / 2, rect.top + rect.height / 2);
                }
              }}
            >
              {/* Concentric selection ripple */}
              {isSelected && (
                <>
                  <circle
                    r="28"
                    fill={strokeMain}
                    fillOpacity="0.12"
                    stroke={strokeMain}
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  <circle
                    r="19"
                    fill="none"
                    stroke={strokeMain}
                    strokeOpacity="0.82"
                    strokeWidth="1.4"
                  />
                </>
              )}
              <circle
                r="13"
                fill={
                  isSelected
                    ? strokeMain
                    : isFire
                      ? '#2A0D06'
                      : isAir
                        ? '#0C2344'
                        : isEarth
                          ? '#112615'
                          : isFifth
                            ? '#2B160B'
                            : '#082E3C'
                }
                stroke={strokeMain}
                strokeWidth="1.5"
              />
              <text
                y="4"
                textAnchor="middle"
                fill={
                  isSelected
                    ? isFire
                      ? '#1E0803'
                      : isAir
                        ? '#061529'
                        : isEarth
                          ? '#0A170B'
                          : isFifth
                            ? '#1A0903'
                            : '#031C23'
                    : strokeMain
                }
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                {wp.label}
              </text>
              <text
                y="31"
                textAnchor="middle"
                fill={isFire ? '#FFF0E3' : isAir ? '#F2F9FF' : isEarth ? '#F4FAF0' : isFifth ? '#FFF8ED' : '#EBFBF9'}
                fontSize="11"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight={isSelected ? '600' : '500'}
              >
                {displayName}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Refined exotic horizon ornament divider between landing sections.
 */
export function ElementalHorizonDividerSvg({ theme }: { theme: ElementTheme }) {
  const stroke =
    theme === 'fire'
      ? '#FF9C4D'
      : theme === 'air'
        ? '#8FD3FF'
        : theme === 'earth'
          ? '#C6DC72'
          : theme === 'fifth'
            ? '#FFD170'
            : '#65E8DE';
  return (
    <div className="mx-auto my-6 flex max-w-5xl items-center justify-center px-6" aria-hidden="true">
      <svg viewBox="0 0 600 28" fill="none" className="h-7 w-full max-w-2xl">
        <line x1="0" y1="14" x2="256" y2="14" stroke={stroke} strokeOpacity="0.22" strokeWidth="1" />
        <line x1="344" y1="14" x2="600" y2="14" stroke={stroke} strokeOpacity="0.22" strokeWidth="1" />
        <path
          d="M266 14 C276 6 286 6 296 14 C306 22 316 22 334 14"
          stroke={stroke}
          strokeOpacity="0.72"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="300" cy="14" r="3" fill={stroke} fillOpacity="0.9" />
      </svg>
    </div>
  );
}

/**
 * Ambient full-screen peripheral SVG artistry:
 * - Water mode: delicate floating exotic lily pad silhouettes & concentric light ripples.
 * - Fire mode: rising volcanic smoke ribbons & incandescent ember arcs with subtle heat-haze.
 */
export function AmbientElementalDecorSvg({ theme }: { theme: ElementTheme }) {
  const isFire = theme === 'fire';
  const stroke = isFire ? '#FF8B36' : '#58DFD5';
  const softFill = isFire ? 'rgba(255, 102, 24, 0.08)' : 'rgba(72, 217, 206, 0.07)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden opacity-75"
    >
      {/* Top-left floating lily pad / volcanic plume */}
      <svg
        viewBox="0 0 260 260"
        fill="none"
        className={`absolute -left-12 top-24 h-64 w-64 ${isFire ? 'fire-heat-haze' : ''}`}
      >
        {isFire ? (
          <g>
            <path
              d="M70 250 C52 195 110 156 96 102 C86 64 128 38 144 12"
              stroke={stroke}
              strokeOpacity="0.34"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M115 250 C145 190 95 140 132 82 C152 50 185 38 192 18"
              stroke={stroke}
              strokeOpacity="0.22"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="122" cy="96" r="3" fill="#FFD28A" fillOpacity="0.7" />
            <circle cx="88" cy="154" r="2.2" fill="#FF8C3B" fillOpacity="0.6" />
          </g>
        ) : (
          <g>
            <circle cx="120" cy="128" r="88" stroke={stroke} strokeOpacity="0.16" strokeWidth="1" strokeDasharray="4 8" />
            <path
              d="M120 128 L176 92 A66 66 0 1 1 158 72 Z"
              fill={softFill}
              stroke={stroke}
              strokeOpacity="0.3"
              strokeWidth="1.2"
            />
            <line x1="120" y1="128" x2="72" y2="96" stroke={stroke} strokeOpacity="0.22" strokeWidth="0.9" />
            <line x1="120" y1="128" x2="74" y2="162" stroke={stroke} strokeOpacity="0.22" strokeWidth="0.9" />
            <line x1="120" y1="128" x2="146" y2="182" stroke={stroke} strokeOpacity="0.22" strokeWidth="0.9" />
          </g>
        )}
      </svg>

      {/* Bottom-right floating caustic ring / rising flame veil */}
      <svg
        viewBox="0 0 280 280"
        fill="none"
        className={`absolute -right-10 bottom-16 h-72 w-72 ${isFire ? 'fire-heat-haze' : ''}`}
      >
        {isFire ? (
          <g>
            <path
              d="M170 272 C192 214 134 176 156 118 C170 78 214 54 224 22"
              stroke={stroke}
              strokeOpacity="0.34"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M128 272 C108 220 162 184 134 134 C116 102 138 66 164 42"
              stroke={stroke}
              strokeOpacity="0.22"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="152" cy="116" r="3.2" fill="#FFE0A3" fillOpacity="0.72" />
            <circle cx="186" cy="184" r="2.4" fill="#FF7324" fillOpacity="0.65" />
          </g>
        ) : (
          <g>
            <circle cx="154" cy="150" r="102" stroke={stroke} strokeOpacity="0.14" strokeWidth="1" />
            <circle cx="154" cy="150" r="68" stroke={stroke} strokeOpacity="0.24" strokeWidth="1" strokeDasharray="8 6" />
            <path
              d="M154 150 L204 176 A54 54 0 1 1 206 134 Z"
              fill={softFill}
              stroke={stroke}
              strokeOpacity="0.28"
              strokeWidth="1.1"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
