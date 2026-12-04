import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { computeHoverTilt, type ElementTheme } from '../utils/buoyancy';
import { emitSurfaceRipple } from './FluidSurfaceCanvas';
import { CardFloraFrame } from './ElementalFloraSvgs';
import { soundEngine } from '../utils/soundEngine';

interface FloatingObjectProps {
  children: React.ReactNode;
  theme: ElementTheme;
  phaseOffset?: number;
  amplitude?: number;
  maxTilt?: number;
  idleMotion?: boolean;
  floraVariant?: 'full' | 'subtle' | 'none';
  className?: string;
  as?: 'div' | 'article' | 'section';
  surface?: boolean;
  onInteractClick?: () => void;
}

/**
 * Wraps any layout block or card so it floats organically on the water/lava surface,
 * displays realistic water droplets, floating lily pads & swaying seaweed (Water)
 * or glowing molten fissures, obsidian crystals & licking flames (Fire),
 * emits real canvas flames/bubbles along its edges (`data-elemental-surface="true"`),
 * and rebounds softly with sound on interaction.
 */
export function FloatingObject({
  children,
  theme,
  phaseOffset = 0,
  amplitude = 5.5,
  maxTilt = 4.5,
  idleMotion = true,
  floraVariant = 'full',
  className = '',
  as = 'div',
  surface = true,
  onInteractClick,
}: FloatingObjectProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const idleTweensRef = useRef<gsap.core.Tween[]>([]);
  const quickRotX = useRef<gsap.QuickToFunc | null>(null);
  const quickRotY = useRef<gsap.QuickToFunc | null>(null);
  const quickShiftX = useRef<gsap.QuickToFunc | null>(null);
  const quickShiftY = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    quickRotX.current = gsap.quickTo(inner, 'rotationX', {
      duration: 0.45,
      ease: 'power3.out',
    });
    quickRotY.current = gsap.quickTo(inner, 'rotationY', {
      duration: 0.45,
      ease: 'power3.out',
    });
    quickShiftX.current = gsap.quickTo(inner, 'x', {
      duration: 0.55,
      ease: 'power2.out',
    });
    quickShiftY.current = gsap.quickTo(inner, 'y', {
      duration: 0.55,
      ease: 'power2.out',
    });

    if (prefersReduced || !idleMotion) {
      idleTweensRef.current = [];
      return;
    }

    const durationY =
      (theme === 'water'
        ? 3.8
        : theme === 'fire'
          ? 2.9
          : theme === 'air'
            ? 4.6
            : theme === 'earth'
              ? 5.8
              : 4.2) +
      (phaseOffset % 1.4);
    const durationRot =
      (theme === 'water'
        ? 4.8
        : theme === 'fire'
          ? 3.6
          : theme === 'air'
            ? 5.4
            : theme === 'earth'
              ? 7.2
              : 5.8) +
      (phaseOffset % 1.2);
    const ampY =
      theme === 'earth'
        ? amplitude * 0.52
        : theme === 'fifth'
          ? amplitude * 0.85
          : amplitude;
    const rotDeg =
      theme === 'water'
        ? 0.9
        : theme === 'fire'
          ? 0.65
          : theme === 'air'
            ? 1.15
            : theme === 'earth'
              ? 0.4
              : 0.6;
    const driftX = theme === 'air' ? amplitude * 0.55 : 0;

    const ctx = gsap.context(() => {
      const t1 = gsap.fromTo(
        outer,
        { y: -ampY * 0.5, x: -driftX },
        {
          y: ampY,
          x: driftX,
          duration: durationY,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: -(phaseOffset % durationY),
        },
      );
      const t2 = gsap.fromTo(
        outer,
        { rotation: -rotDeg },
        {
          rotation: rotDeg,
          duration: durationRot,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: -((phaseOffset * 1.3) % durationRot),
        },
      );
      idleTweensRef.current = [t1, t2];
    }, outer);

    return () => {
      idleTweensRef.current = [];
      ctx.revert();
    };
  }, [amplitude, idleMotion, phaseOffset, theme]);

  const handlePointerEnter = (e: React.PointerEvent) => {
    idleTweensRef.current.forEach((tw) => tw.pause());
    soundEngine.playHover(theme);
    emitSurfaceRipple(e.clientX, e.clientY, 'hover');
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const inner = innerRef.current;
    if (!inner) return;
    const rect = inner.getBoundingClientRect();
    const tilt = computeHoverTilt(e.clientX, e.clientY, rect, maxTilt, 5);

    inner.style.setProperty('--glint-x', `${tilt.glintX}%`);
    inner.style.setProperty('--glint-y', `${tilt.glintY}%`);

    quickRotX.current?.(tilt.rotateX);
    quickRotY.current?.(tilt.rotateY);
    quickShiftX.current?.(tilt.shiftX);
    quickShiftY.current?.(tilt.shiftY);
  };

  const handlePointerLeave = () => {
    idleTweensRef.current.forEach((tw) => tw.resume());
    const inner = innerRef.current;
    if (inner) {
      inner.style.setProperty('--glint-x', '30%');
      inner.style.setProperty('--glint-y', '20%');
    }
    quickRotX.current?.(0);
    quickRotY.current?.(0);
    quickShiftX.current?.(0);
    quickShiftY.current?.(0);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const inner = innerRef.current;
    if (inner) {
      gsap.killTweensOf(inner, 'scale');
      gsap
        .timeline()
        .to(inner, { scale: 0.985, duration: 0.11, ease: 'power2.out' })
        .to(inner, { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.45)' });
    }
    soundEngine.playClick(theme, 0.96 + (phaseOffset % 0.16));
    emitSurfaceRipple(e.clientX, e.clientY, 'click');
    onInteractClick?.();
  };

  const Tag = as;

  return (
    <div ref={outerRef} className="will-change-transform [perspective:1100px]">
      <Tag
        ref={innerRef as React.RefObject<HTMLDivElement>}
        data-elemental-surface={surface ? 'true' : undefined}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        className={`${surface ? 'floating-raft rounded-2xl' : 'relative'} ${className}`}
      >
        {surface && (
          <>
            <span className="floating-glint" aria-hidden="true" />
            <span className="floating-rim-sheen" aria-hidden="true" />
            <CardFloraFrame theme={theme} variant={floraVariant} />
          </>
        )}
        <div className="relative z-10 h-full">{children}</div>
      </Tag>
    </div>
  );
}

interface FloatingButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  theme: ElementTheme;
  variant?: 'primary' | 'secondary' | 'ghost';
  children: React.ReactNode;
}

/**
 * Tactile elemental button sculpted as a glistening liquid water meniscus (Water)
 * or incandescent molten lava slab (Fire), with buoyancy hover, specular glint,
 * ripple/spark burst, and water/fire audio.
 */
export function FloatingButton({
  theme,
  variant = 'primary',
  className = '',
  children,
  onClick,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}: FloatingButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const handleEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    soundEngine.playHover(theme);
    emitSurfaceRipple(e.clientX, e.clientY, 'hover');
    if (btnRef.current) {
      gsap.to(btnRef.current, { y: -2.5, duration: 0.25, ease: 'power2.out' });
    }
    onPointerEnter?.(e);
  };

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const tilt = computeHoverTilt(e.clientX, e.clientY, rect, 3, 2);
      el.style.setProperty('--glint-x', `${tilt.glintX}%`);
      el.style.setProperty('--glint-y', `${tilt.glintY}%`);
    }
    onPointerMove?.(e);
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (btnRef.current) {
      gsap.to(btnRef.current, { y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
    }
    onPointerLeave?.(e);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (btnRef.current) {
      gsap
        .timeline()
        .to(btnRef.current, { scale: 0.95, y: 1.5, duration: 0.09, ease: 'power2.out' })
        .to(btnRef.current, { scale: 1, y: 0, duration: 0.48, ease: 'elastic.out(1, 0.42)' });
    }
    soundEngine.playClick(theme, 1.08);
    emitSurfaceRipple(e.clientX, e.clientY, 'click');
    onClick?.(e);
  };

  const variantClasses =
    variant === 'primary'
      ? 'elemental-btn-primary font-semibold hover:brightness-105'
      : variant === 'secondary'
        ? 'floating-raft text-[var(--ink-primary)] font-medium hover:border-[var(--surface-border-hover)]'
        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]';

  return (
    <button
      ref={btnRef}
      type={rest.type ?? 'button'}
      data-elemental-surface={variant !== 'ghost' ? 'true' : undefined}
      onPointerEnter={handleEnter}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={handleClick}
      className={`relative inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl px-5 py-2.5 text-sm whitespace-nowrap shrink-0 transition-colors duration-200 ${variantClasses} ${className}`}
      {...rest}
    >
      {variant !== 'ghost' && <span className="floating-glint opacity-65" aria-hidden="true" />}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
