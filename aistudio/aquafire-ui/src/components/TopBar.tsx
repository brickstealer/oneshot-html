import React from 'react';
import type { ElementTheme } from '../utils/buoyancy';
import { BrandSigilSvg } from './ExoticSvgs';
import { FloatingButton } from './FloatingObject';
import { soundEngine } from '../utils/soundEngine';
import { emitSurfaceRipple } from './FluidSurfaceCanvas';

interface TopBarProps {
  theme: ElementTheme;
  onReserveClick: () => void;
}

const NAV_LINKS = [
  { href: '#elements', label: 'Стихии' },
  { href: '#pavilions', label: 'Павильоны' },
  { href: '#routes', label: 'Маршруты' },
  { href: '#booking', label: 'Бронирование' },
];

/**
 * Strict 3-zone Top Bar Contract:
 * [Brand wordmark] — [4 single-line nav links] — [1 primary action]
 */
export function TopBar({ theme, onReserveClick }: TopBarProps) {
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    soundEngine.playClick(theme, 1.15);
    emitSurfaceRipple(e.clientX, e.clientY, 'hover');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--surface-border)] bg-[var(--surface-bg-strong)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={handleNavClick}
          className="inline-flex items-center gap-2.5 text-[var(--ink-primary)] whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
        >
          <BrandSigilSvg theme={theme} className="h-7 w-7 text-[var(--accent-main)]" />
          <span className="font-display text-2xl font-semibold tracking-[0.14em]">KAIROA</span>
        </a>

        {/* Zone 2: Clean single-line typography navigation links */}
        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-7 text-sm font-medium text-[var(--ink-secondary)] md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={handleNavClick}
              className="relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink-primary)] after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[var(--accent-main)] after:transition-all hover:after:w-full"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <FloatingButton
            theme={theme}
            variant="primary"
            onClick={onReserveClick}
            className="px-4 py-2 text-xs sm:px-5 sm:text-sm"
          >
            Забронировать визит
          </FloatingButton>
        </div>
      </div>
    </header>
  );
}
