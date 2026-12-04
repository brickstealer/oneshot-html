import React from 'react';
import { Play, Bot } from 'lucide-react';

interface TitleScreenProps {
  onStart: (startAutoplay?: boolean) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Subtle dark vignette scrim on left edge for legibility over the live 3D workshop */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(11,15,22,0.88) 0%, rgba(11,15,22,0.52) 44%, rgba(11,15,22,0.12) 100%)',
        }}
      />

      {/* Top-left bespoke SVG blueprint emblem & title lockup */}
      <div className="relative z-10 max-w-xl pt-4 sm:pt-10 pointer-events-auto">
        <svg
          viewBox="0 0 380 86"
          className="w-full max-w-[360px] h-auto mb-4"
          role="img"
          aria-label="Сборщик ПК 3D"
        >
          {/* Technical blueprint PCB frame emblem */}
          <rect
            x="2"
            y="6"
            width="64"
            height="64"
            rx="6"
            fill="#111827"
            stroke="#38bdf8"
            strokeWidth="2.5"
          />
          <rect
            x="16"
            y="20"
            width="36"
            height="36"
            rx="3"
            fill="#1e293b"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          {/* CPU Gold Pins */}
          <g stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round">
            <line x1="24" y1="12" x2="24" y2="18" />
            <line x1="34" y1="12" x2="34" y2="18" />
            <line x1="44" y1="12" x2="44" y2="18" />
            <line x1="24" y1="58" x2="24" y2="64" />
            <line x1="34" y1="58" x2="34" y2="64" />
            <line x1="44" y1="58" x2="44" y2="64" />
            <line x1="8" y1="28" x2="14" y2="28" />
            <line x1="8" y1="38" x2="14" y2="38" />
            <line x1="8" y1="48" x2="14" y2="48" />
            <line x1="54" y1="28" x2="60" y2="28" />
            <line x1="54" y1="38" x2="60" y2="38" />
            <line x1="54" y1="48" x2="60" y2="48" />
          </g>
          <rect x="26" y="30" width="16" height="16" rx="2" fill="#38bdf8" />

          {/* Title Typography */}
          <text
            x="82"
            y="40"
            fill="#f8fafc"
            fontFamily="'Exo 2', sans-serif"
            fontWeight="800"
            fontSize="31"
            letterSpacing="0.5"
          >
            СБОРЩИК ПК 3D
          </text>
          <text
            x="83"
            y="64"
            fill="#94a3b8"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="500"
            fontSize="13.5"
            letterSpacing="1.6"
          >
            МАСТЕРСКАЯ СБОРКИ И ТЕСТА
          </text>
        </svg>

        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-md mb-7 hud-text-shadow">
          Принимайте заказы, находите нужное железо в коробках, аккуратно
          устанавливайте комплектующие в корпус и проверяйте запуск на стенде.
          Неверный сокет или слабый БП сломают железо и принесут штраф.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(false);
            }}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-lg bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap shadow-lg"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            Начать работу
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-lg bg-[#161d28] hover:bg-[#1e2736] text-amber-300 border border-amber-400/35 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Bot className="w-4 h-4" aria-hidden="true" />
            Смотреть автосборку
          </button>
        </div>
      </div>

      {/* Flat borderless bottom control hint */}
      <div className="relative z-10 text-xs sm:text-sm text-slate-400 font-mono-tech hud-text-shadow">
        Клик / тап — взять и вставить · ПКМ / Q — вернуть в коробку · Драг — осмотр · A — автосборка
      </div>
    </div>
  );
};
