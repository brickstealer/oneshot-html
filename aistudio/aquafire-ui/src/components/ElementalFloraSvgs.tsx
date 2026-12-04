import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ElementTheme } from '../utils/buoyancy';

gsap.registerPlugin(ScrollTrigger);

const BASE_URL = import.meta.env.BASE_URL ?? '/';

export const GENERATED_MEDIA = {
  waterBackdrop: `${BASE_URL}src/assets/images/water_lagoon_surface_1796308848162.jpg`,
  fireBackdrop: `${BASE_URL}src/assets/images/fire_magma_caldera_1796308864973.jpg`,
  waterLilyHero: `${BASE_URL}src/assets/images/water_sculpture_lily_1796308846899.jpg`,
  fireRoseHero: `${BASE_URL}src/assets/images/fire_sculpture_rose_1796308840606.jpg`,
  waterAmphora: `${BASE_URL}src/assets/images/water_amphora_flora_1796308865002.jpg`,
  fireBrazier: `${BASE_URL}src/assets/images/fire_brazier_obsidian_1796308893560.jpg`,
} as const;

/**
 * Per-card organic elemental frame:
 * - Water: realistic glistening water droplets, floating emerald lily pad corner, and gently swaying underwater seaweed fronds.
 * - Fire: glowing molten rim aura, organic heat-shimmer ember flare, and subtle charred volcanic accent outside text zones.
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

  useEffect(() => {
    const el = swayRef.current;
    if (!el || variant !== 'full') return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.to(el, {
        rotation: isFire ? 2.8 : 4.5,
        skewX: isFire ? -2.2 : 2.0,
        transformOrigin: 'bottom left',
        duration: isFire ? 1.5 : 3.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, el);

    return () => ctx.revert();
  }, [isFire, variant]);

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
 * Full-viewport peripheral aquatic vegetation (swaying seaweed stems & lily clusters)
 * morphing into volcanic charred basalt crags, curling flames, and smoke tendrils in Fire mode.
 */
export function ViewportFloraFrame({ theme }: { theme: ElementTheme }) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const leftRef = useRef<SVGSVGElement | null>(null);
  const rightRef = useRef<SVGSVGElement | null>(null);
  const isFire = theme === 'fire';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (leftRef.current) {
        gsap.to(leftRef.current, {
          rotation: isFire ? 2.5 : 4.2,
          transformOrigin: 'bottom left',
          duration: isFire ? 1.8 : 4.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
      if (rightRef.current) {
        gsap.to(rightRef.current, {
          rotation: isFire ? -2.8 : -4.5,
          transformOrigin: 'bottom right',
          duration: isFire ? 1.6 : 5.1,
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
  }, [isFire]);

  // In Fire mode, RealisticFireLayer WebGL shader renders authentic turbulent flames framing the viewport —
  // never draw flat orange vector triangles.
  if (isFire) return null;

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
 * Combines our photorealistic generated photography (mossy pouring amphora, sunlit lagoon, molten obsidian brazier, lava caldera)
 * with lush custom painterly elemental SVGs so every single card feels physically built from water flora or blazing fire!
 */
export function ElementalCardVisual({
  kind,
  theme,
}: {
  kind: 'pavilion' | 'grotto' | 'rotunda' | 'pier';
  theme: ElementTheme;
}) {
  const isFire = theme === 'fire';

  const mediaMap: Record<
    'pavilion' | 'grotto' | 'rotunda' | 'pier',
    {
      waterSrc: string;
      fireSrc: string;
      waterAlt: string;
      fireAlt: string;
      objectPosition: string;
      extraScale?: string;
    }
  > = {
    pavilion: {
      waterSrc: GENERATED_MEDIA.waterAmphora,
      fireSrc: GENERATED_MEDIA.fireBrazier,
      waterAlt: 'Мшистый глиняный кувшин в прозрачном водоёме среди водорослей и бликов воды',
      fireAlt: 'Вулканическая обсидиановая амфора с переливающейся лавой и живым пламенем',
      objectPosition: 'object-center',
    },
    grotto: {
      waterSrc: GENERATED_MEDIA.waterBackdrop,
      fireSrc: GENERATED_MEDIA.fireBrazier,
      waterAlt: 'Подводные нефритовые водоросли, речные камни и солнечная каустика на дне лагуны',
      fireAlt: 'Раскалённый базальтовый очаг с потоками магмы и искрами',
      objectPosition: isFire ? 'object-bottom' : 'object-left-bottom',
      extraScale: 'scale-110',
    },
    rotunda: {
      waterSrc: GENERATED_MEDIA.waterLilyHero,
      fireSrc: GENERATED_MEDIA.fireRoseHero,
      waterAlt: 'Цветущая белая кувшинка с каплями росы и тихой рябью по воде',
      fireAlt: 'Пылающая вулканическая роза из раскалённого обсидиана в живом огне',
      objectPosition: 'object-center',
    },
    pier: {
      waterSrc: GENERATED_MEDIA.waterBackdrop,
      fireSrc: GENERATED_MEDIA.fireBackdrop,
      waterAlt: 'Кристальная лагуна с солнечной каустикой, кувшинками и подводными водорослями',
      fireAlt: 'Раскалённая вулканическая кальдера с реками лавы, пламенем и дымом',
      objectPosition: 'object-center',
    },
  };

  const config = mediaMap[kind];
  const altText = isFire ? config.fireAlt : config.waterAlt;

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[var(--surface-border)] bg-black/35">
      <div
        data-parallax-media="true"
        className="absolute -inset-y-3 inset-x-0 will-change-transform"
      >
        <img
          src={config.waterSrc}
          alt={isFire ? '' : altText}
          aria-hidden={isFire}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.objectPosition} transition-all duration-1000 ${
            isFire ? 'scale-110 opacity-0' : `${config.extraScale ?? 'scale-100'} opacity-100`
          }`}
        />
        <img
          src={config.fireSrc}
          alt={isFire ? altText : ''}
          aria-hidden={!isFire}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${config.objectPosition} transition-all duration-1000 ${
            isFire ? `${config.extraScale ?? 'scale-100'} opacity-100` : 'scale-110 opacity-0'
          }`}
        />
      </div>

      {/* Delicate optical caustic/ripple rings overlay on grotto & rotunda */}
      {(kind === 'grotto' || kind === 'rotunda') && (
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
