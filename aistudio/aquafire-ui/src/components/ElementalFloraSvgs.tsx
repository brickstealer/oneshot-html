import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ElementTheme } from '../utils/buoyancy';

gsap.registerPlugin(ScrollTrigger);

const BASE_URL = import.meta.env.BASE_URL ?? '/';

export const GENERATED_MEDIA = {
  waterBackdrop: `${BASE_URL}src/assets/images/water_lagoon_surface_1796308848162.jpg`,
  fireBackdrop: `${BASE_URL}src/assets/images/fire_magma_caldera_1796308864973.jpg`,
  airBackdrop: `${BASE_URL}src/assets/images/air_sky_clouds_backdrop_1796376137368.jpg`,
  earthBackdrop: `${BASE_URL}src/assets/images/earth_forest_canyon_1796380881171.jpg`,
  fifthBackdrop: `${BASE_URL}src/assets/images/fifth_temple_sanctuary_1796388068627.jpg`,
  waterLilyHero: `${BASE_URL}src/assets/images/water_sculpture_lily_1796308846899.jpg`,
  fireRoseHero: `${BASE_URL}src/assets/images/fire_sculpture_rose_1796308840606.jpg`,
  airFeatherHero: `${BASE_URL}src/assets/images/air_sculpture_feather_1796376139094.jpg`,
  earthCrystalHero: `${BASE_URL}src/assets/images/earth_sculpture_crystal_1796380881012.jpg`,
  fifthSacredStones: `${BASE_URL}src/assets/images/fifth_sacred_stones_1796388067548.jpg`,
  fifthLeelooMultipass: `${BASE_URL}assets/aistudio/image_ffa1dc85.png`,
  fifthLeelooTemple: `${BASE_URL}assets/aistudio/image_3d4ca341.png`,
  fifthLeelooCrew: `${BASE_URL}assets/aistudio/image_989381e5.png`,
  waterAmphora: `${BASE_URL}src/assets/images/water_amphora_flora_1796308865002.jpg`,
  fireBrazier: `${BASE_URL}src/assets/images/fire_brazier_obsidian_1796308893560.jpg`,
  airAeolianVessel: `${BASE_URL}src/assets/images/air_aeolian_vessel_1796376138851.jpg`,
  earthMonolithVessel: `${BASE_URL}src/assets/images/earth_terracotta_monolith_1796380882381.jpg`,
} as const;

/**
 * Per-card organic elemental frame:
 * - Water: realistic glistening water droplets, floating emerald lily pad corner, and gently swaying underwater seaweed fronds.
 * - Fire: glowing molten rim aura and ember glint (WebGL flames lick directly off card rims).
 * - Air: pearlescent aerodynamic slipstream rim glow & shimmering ice-crystal highlights.
 */
export function CardFloraFrame({
  theme,
  variant = 'full',
}: {
  theme: ElementTheme;
  variant?: 'full' | 'subtle' | 'none';
}) {
  const swayRef = useRef<SVGSVGElement | null>(null);
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';

  useEffect(() => {
    const el = swayRef.current;
    if (!el || variant !== 'full' || isFire || isAir || isEarth || isFifth) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.to(el, {
        rotation: 4.5,
        skewX: 2.0,
        transformOrigin: 'bottom left',
        duration: 3.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, el);

    return () => ctx.revert();
  }, [isFire, isAir, isEarth, isFifth, variant]);

  if (variant === 'none') return null;

  return (
    <>
      {isFire ? (
        <>
          {/* Glowing molten fissure rim — actual curling flames lick off this rim via RealisticFireLayer WebGL shader */}
          <span className="fire-rim-ember" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-2.5 z-20 h-1.5 w-1.5 rounded-full bg-[#ffe6a8] shadow-[0_0_10px_#ff781c]"
          />
        </>
      ) : isAir ? (
        <>
          {/* Silvery pearlescent levitation rim — laminar airflow slips smoothly over cards via RealisticAirLayer */}
          <span className="air-rim-breeze" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-2.5 z-20 h-1.5 w-1.5 rounded-full bg-[#eef8ff] shadow-[0_0_12px_#8fd3ff]"
          />
          {variant === 'full' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-6 bottom-2.5 z-20 h-1 w-1 rounded-full bg-[#cdeaff] shadow-[0_0_10px_#8fd3ff]"
            />
          )}
        </>
      ) : isEarth ? (
        <>
          {/* Sunlit emerald-moss & amber mineral rim — golden quartz glints shimmer along edges via RealisticEarthLayer */}
          <span className="earth-rim-moss" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-2.5 z-20 h-1.5 w-1.5 rounded-full bg-[#f4f2a8] shadow-[0_0_10px_#c8d96f]"
          />
          {variant === 'full' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-6 bottom-2.5 z-20 h-1.5 w-1.5 rounded-full bg-[#9ce072] shadow-[0_0_10px_#68b84e]"
            />
          )}
        </>
      ) : isFifth ? (
        <>
          {/* Radiant temple sandstone-gold & Leeloo tangerine prism rim */}
          <span className="fifth-rim-prism" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-2.5 z-20 h-1.5 w-1.5 rounded-full bg-[#fff5d4] shadow-[0_0_12px_#ffd170]"
          />
          {variant === 'full' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-6 bottom-2.5 z-20 h-1.5 w-1.5 rounded-full bg-[#ff8830] shadow-[0_0_12px_#ff6e1e]"
            />
          )}
        </>
      ) : (
        <>
          {/* Realistic glistening water droplets beaded on the wet glass rim */}
          <span
            aria-hidden="true"
            className="water-droplet-bead absolute right-6 top-2.5 z-20 h-2.5 w-2.5"
          />
          <span
            aria-hidden="true"
            className="water-droplet-bead absolute right-11 top-4 z-20 h-1.5 w-1.5"
          />
          {variant === 'full' && (
            <span
              aria-hidden="true"
              className="water-droplet-bead absolute left-8 bottom-3 z-20 h-2 w-2"
            />
          )}

          {/* Organic floating emerald lily pad & swaying underwater kelp only on full cards */}
          {variant === 'full' && (
            <>
              <svg
                viewBox="0 0 76 76"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -top-3 z-20 h-13 w-13 drop-shadow-[0_6px_12px_rgba(2,20,26,0.55)]"
              >
                <defs>
                  <radialGradient id="kairoa-lilypad" cx="42%" cy="38%" r="58%">
                    <stop offset="0%" stopColor="#65D6A8" stopOpacity="0.92" />
                    <stop offset="55%" stopColor="#1C7A68" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#093836" stopOpacity="0.92" />
                  </radialGradient>
                </defs>
                <path
                  d="M38 38 L66 24 A30 30 0 1 1 56 14 Z"
                  fill="url(#kairoa-lilypad)"
                  stroke="#9BF5DC"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                <path
                  d="M38 38 L16 26 M38 38 L14 48 M38 38 L34 64 M38 38 L56 56"
                  stroke="#9BF5DC"
                  strokeOpacity="0.34"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
                <circle cx="28" cy="34" r="2.8" fill="#E8FFF9" fillOpacity="0.88" />
              </svg>

              <svg
                ref={swayRef}
                viewBox="0 0 74 88"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -left-3 z-20 h-14 w-12 opacity-80"
              >
                <path
                  d="M14 86 C8 66 26 52 18 32 C14 22 22 12 28 6"
                  stroke="#3ED4B6"
                  strokeOpacity="0.72"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M16 62 C28 56 34 46 32 36 C24 44 18 52 16 62 Z"
                  fill="#22A88E"
                  fillOpacity="0.62"
                />
                <path
                  d="M18 40 C6 34 4 22 10 14 C16 24 18 32 18 40 Z"
                  fill="#46DEC0"
                  fillOpacity="0.56"
                />
              </svg>
            </>
          )}
        </>
      )}
    </>
  );
}

/**
 * Full-viewport peripheral aquatic vegetation (swaying seaweed stems) in Water mode.
 * Fire and Air modes use dedicated real-time WebGL atmospheric shaders (`RealisticFireLayer` / `RealisticAirLayer`)
 * instead of flat vector overlays.
 */
export function ViewportFloraFrame({ theme }: { theme: ElementTheme }) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const leftRef = useRef<SVGSVGElement | null>(null);
  const rightRef = useRef<SVGSVGElement | null>(null);
  const isWater = theme === 'water';

  useEffect(() => {
    if (!isWater) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (leftRef.current) {
        gsap.to(leftRef.current, {
          rotation: 4.2,
          transformOrigin: 'bottom left',
          duration: 4.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
      if (rightRef.current) {
        gsap.to(rightRef.current, {
          rotation: -4.5,
          transformOrigin: 'bottom right',
          duration: 5.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
      // Subtle foreground counter-parallax drift relative to deep background
      if (frameRef.current) {
        gsap.fromTo(
          frameRef.current,
          { y: 18 },
          {
            y: -38,
            ease: 'none',
            scrollTrigger: {
              trigger: document.documentElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 1.35,
            },
          },
        );
      }
    });

    return () => ctx.revert();
  }, [isWater]);

  if (!isWater) return null;

  return (
    <div
      ref={frameRef}
      data-parallax-layer="foreground-flora"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] overflow-hidden will-change-transform"
    >
      {/* Left foreground swaying translucent underwater kelp / seaweed */}
      <svg
        ref={leftRef}
        viewBox="0 0 220 420"
        fill="none"
        className="absolute -left-6 bottom-0 h-[56vh] max-h-[440px] w-auto opacity-80"
      >
        <g>
          <path
            d="M36 420 C18 335 76 268 42 178 C24 126 52 72 78 34"
            stroke="#28BA9F"
            strokeOpacity="0.72"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M44 316 C92 292 118 250 108 212 C78 238 54 274 44 316 Z"
            fill="#178B78"
            fillOpacity="0.56"
          />
          <path
            d="M46 216 C10 190 4 142 26 108 C48 142 54 182 46 216 Z"
            fill="#35CBAF"
            fillOpacity="0.5"
          />
          <path
            d="M78 420 C94 352 142 302 118 228 C104 184 126 142 150 116"
            stroke="#5CE6CF"
            strokeOpacity="0.52"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M114 300 C154 282 178 248 166 216 C138 238 122 266 114 300 Z"
            fill="#26A690"
            fillOpacity="0.48"
          />
        </g>
      </svg>

      {/* Right foreground swaying translucent underwater kelp / seaweed */}
      <svg
        ref={rightRef}
        viewBox="0 0 220 420"
        fill="none"
        className="absolute -right-6 bottom-0 h-[56vh] max-h-[440px] w-auto opacity-80"
      >
        <g>
          <path
            d="M182 420 C200 330 144 266 176 172 C194 120 166 68 140 36"
            stroke="#28BA9F"
            strokeOpacity="0.7"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M174 306 C126 284 102 244 114 206 C144 232 166 266 174 306 Z"
            fill="#178B78"
            fillOpacity="0.54"
          />
          <path
            d="M174 206 C208 180 214 136 192 102 C170 136 164 172 174 206 Z"
            fill="#42D9BE"
            fillOpacity="0.48"
          />
          <path
            d="M138 420 C122 356 84 308 104 236 C116 192 98 154 74 128"
            stroke="#64EDE0"
            strokeOpacity="0.48"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Rich elemental visual panel for each of the 4 sanctuary cards:
 * Crossfades smoothly across Water, Fire, and Air photorealistic photography
 * with delicate optical accents tailored to each element.
 */
export function ElementalCardVisual({
  kind,
  theme,
}: {
  kind: 'pavilion' | 'grotto' | 'rotunda' | 'pier';
  theme: ElementTheme;
}) {
  const isWater = theme === 'water';
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';

  const mediaMap: Record<
    'pavilion' | 'grotto' | 'rotunda' | 'pier',
    {
      waterSrc: string;
      fireSrc: string;
      airSrc: string;
      earthSrc: string;
      fifthSrc: string;
      waterAlt: string;
      fireAlt: string;
      airAlt: string;
      earthAlt: string;
      fifthAlt: string;
      objectPosition: string;
      fifthObjectPosition: string;
      extraScale?: string;
    }
  > = {
    pavilion: {
      waterSrc: GENERATED_MEDIA.waterAmphora,
      fireSrc: GENERATED_MEDIA.fireBrazier,
      airSrc: GENERATED_MEDIA.airAeolianVessel,
      earthSrc: GENERATED_MEDIA.earthMonolithVessel,
      fifthSrc: GENERATED_MEDIA.fifthLeelooTemple,
      waterAlt: 'Мшистый глиняный кувшин в прозрачном водоёме среди водорослей и бликов воды',
      fireAlt: 'Вулканическая обсидиановая амфора с переливающейся лавой и живым пламенем',
      airAlt: 'Резная алебастровая амфора ветра с парящими стеклянными эоловыми кольцами над облаками',
      earthAlt: 'Резная терракотово-базальтовая амфора на мшистых сланцевых монолитах в лучах лесного солнца',
      fifthAlt: 'Лилу в белом термальном костюме внутри золотой камеры возрождения древнего храма',
      objectPosition: 'object-center',
      fifthObjectPosition: 'object-[50%_24%]',
    },
    grotto: {
      waterSrc: GENERATED_MEDIA.waterBackdrop,
      fireSrc: GENERATED_MEDIA.fireBrazier,
      airSrc: GENERATED_MEDIA.airBackdrop,
      earthSrc: GENERATED_MEDIA.earthBackdrop,
      fifthSrc: GENERATED_MEDIA.fifthLeelooMultipass,
      waterAlt: 'Подводные нефритовые водоросли, речные камни и солнечная каустика на дне лагуны',
      fireAlt: 'Раскалённый базальтовый очаг с потоками магмы и искрами',
      airAlt: 'Высокогорное море серебристых кучевых облаков в прохладных лучах рассветного солнца',
      earthAlt: 'Древние изумрудные мхи, папоротники и базальтовые террасы в утреннем тумане каньона',
      fifthAlt: 'Лилу и Корбен Даллас предъявляют легендарный Мультипаспорт на терминале космопорта',
      objectPosition: isFire
        ? 'object-bottom'
        : isAir
          ? 'object-center'
          : isEarth
            ? 'object-bottom'
            : 'object-left-bottom',
      fifthObjectPosition: 'object-[52%_20%]',
      extraScale: 'scale-110',
    },
    rotunda: {
      waterSrc: GENERATED_MEDIA.waterLilyHero,
      fireSrc: GENERATED_MEDIA.fireRoseHero,
      airSrc: GENERATED_MEDIA.airFeatherHero,
      earthSrc: GENERATED_MEDIA.earthCrystalHero,
      fifthSrc: GENERATED_MEDIA.fifthSacredStones,
      waterAlt: 'Цветущая белая кувшинка с каплями росы и тихой рябью по воде',
      fireAlt: 'Пылающая вулканическая роза из раскалённого обсидиана в живом огне',
      airAlt: 'Парящее белоснежное перо и шёлковые пушинки одуванчика внутри прозрачного вихря воздуха',
      earthAlt: 'Друза природного изумрудного нефрита и золотого кварца на влажном бархатном мху',
      fifthAlt: 'Четыре священных камня стихий, сводящие лучи Воды, Огня, Воздуха и Земли в единую сферу света',
      objectPosition: 'object-center',
      fifthObjectPosition: 'object-center',
    },
    pier: {
      waterSrc: GENERATED_MEDIA.waterBackdrop,
      fireSrc: GENERATED_MEDIA.fireBackdrop,
      airSrc: GENERATED_MEDIA.airBackdrop,
      earthSrc: GENERATED_MEDIA.earthBackdrop,
      fifthSrc: GENERATED_MEDIA.fifthLeelooCrew,
      waterAlt: 'Кристальная лагуна с солнечной каустикой, кувшинками и подводными водорослями',
      fireAlt: 'Раскалённая вулканическая кальдера с реками лавы, пламенем и дымом',
      airAlt: 'Бескрайняя стратосферная панорама над облачным морем и сияющими вершинами',
      earthAlt: 'Величественный лесной каньон с вековыми кедрами, мшистыми ступенями и золотыми лучами рассвета',
      fifthAlt: 'Лилу, Корбен Даллас и священник Вито Корнелиус в каюте космического лайнера',
      objectPosition: isAir || isEarth ? 'object-top' : 'object-center',
      fifthObjectPosition: 'object-[46%_18%]',
    },
  };

  const config = mediaMap[kind];
  const showOpticalOverlay =
    kind === 'rotunda' || (kind === 'grotto' && !isFifth);

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[var(--surface-border)] bg-black/35">
      <div
        data-parallax-media="true"
        className="absolute -inset-y-3 inset-x-0 will-change-transform"
      >
        <img
          src={config.waterSrc}
          alt={isWater ? config.waterAlt : ''}
          aria-hidden={!isWater}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.objectPosition} transition-all duration-1000 ${
            isWater ? `${config.extraScale ?? 'scale-100'} opacity-100` : 'scale-110 opacity-0'
          }`}
        />
        <img
          src={config.fireSrc}
          alt={isFire ? config.fireAlt : ''}
          aria-hidden={!isFire}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.objectPosition} transition-all duration-1000 ${
            isFire ? `${config.extraScale ?? 'scale-100'} opacity-100` : 'scale-110 opacity-0'
          }`}
        />
        <img
          src={config.airSrc}
          alt={isAir ? config.airAlt : ''}
          aria-hidden={!isAir}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.objectPosition} transition-all duration-1000 ${
            isAir ? `${config.extraScale ?? 'scale-100'} opacity-100` : 'scale-110 opacity-0'
          }`}
        />
        <img
          src={config.earthSrc}
          alt={isEarth ? config.earthAlt : ''}
          aria-hidden={!isEarth}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.objectPosition} transition-all duration-1000 ${
            isEarth ? `${config.extraScale ?? 'scale-100'} opacity-100` : 'scale-110 opacity-0'
          }`}
        />
        <img
          src={config.fifthSrc}
          alt={isFifth ? config.fifthAlt : ''}
          aria-hidden={!isFifth}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.fifthObjectPosition} transition-all duration-1000 ${
            isFifth ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
          }`}
        />
      </div>

      {/* Delicate optical caustic/ripple/airflow/mineral/prism accents */}
      {showOpticalOverlay && (
        <svg
          viewBox="0 0 360 176"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        >
          {isFire ? (
            <>
              <circle cx="180" cy="88" r="64" stroke="#FF9B42" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="6 6" />
              <circle cx="180" cy="88" r="42" stroke="#FFE09C" strokeOpacity="0.4" strokeWidth="0.9" />
            </>
          ) : isAir ? (
            <>
              <path
                d="M20 112 C110 74 220 132 340 62"
                stroke="#D8F2FF"
                strokeOpacity="0.42"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <path
                d="M42 138 C145 104 236 144 332 94"
                stroke="#8FD3FF"
                strokeOpacity="0.32"
                strokeWidth="0.9"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
            </>
          ) : isEarth ? (
            <>
              <polygon
                points="180,32 230,66 218,128 142,128 130,66"
                stroke="#E2E58E"
                strokeOpacity="0.36"
                strokeWidth="1"
              />
              <polygon
                points="180,48 212,72 204,114 156,114 148,72"
                stroke="#9ED678"
                strokeOpacity="0.34"
                strokeWidth="0.9"
                strokeDasharray="5 5"
              />
            </>
          ) : isFifth ? (
            <>
              <circle cx="180" cy="88" r="58" stroke="#FFD170" strokeOpacity="0.36" strokeWidth="1" strokeDasharray="4 6" />
              <polygon
                points="180,26 226,88 180,150 134,88"
                stroke="#FFF0C4"
                strokeOpacity="0.4"
                strokeWidth="0.95"
              />
            </>
          ) : (
            <>
              <ellipse cx="180" cy="96" rx="104" ry="38" stroke="#A6FFF6" strokeOpacity="0.34" strokeWidth="1" />
              <ellipse cx="180" cy="96" rx="68" ry="24" stroke="#E0FFFC" strokeOpacity="0.42" strokeWidth="0.9" />
            </>
          )}
        </svg>
      )}

      {/* Measured scrim for seamless edge integration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
      />
    </div>
  );
}
