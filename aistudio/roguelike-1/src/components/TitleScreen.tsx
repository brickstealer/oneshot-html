import React from 'react';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../game/data';
import { DifficultyId, MetaProgress } from '../game/types';
import { TitleEmblemSvg } from './Icons';

interface TitleScreenProps {
  hasSave: boolean;
  savedFloor?: number;
  difficulty: DifficultyId;
  onSelectDifficulty: (d: DifficultyId) => void;
  meta: MetaProgress;
  onNewRun: () => void;
  onContinueRun: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  savedFloor,
  difficulty,
  onSelectDifficulty,
  meta,
  onNewRun,
  onContinueRun,
}) => {
  const activeDiff = DIFFICULTIES[difficulty];

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-10 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(8,8,12,0.9) 0%, rgba(8,8,12,0.56) 48%, rgba(8,8,12,0.18) 100%)',
      }}
    >
      {/* Top quiet meta record strip */}
      <div className="flex items-center justify-between text-xs text-[#b5aa98] tracking-wide">
        <span className="font-mono-num">
          Рекорд глубины: Этаж {meta.bestFloor}
          {meta.totalKills > 0 ? ` · Повержено врагов: ${meta.totalKills}` : ''}
          {meta.totalSecrets > 0 ? ` · Тайн раскрыто: ${meta.totalSecrets}` : ''}
        </span>
      </div>

      {/* Left-third negative space Title Lockup & Actions */}
      <div className="max-w-md my-auto pointer-events-auto">
        <TitleEmblemSvg className="w-56 sm:w-72 h-auto -ml-2 mb-2" />
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-wide text-[#f2e8d5] text-shadow-iron leading-none">
          Пепел Бездны
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#c5bba8] leading-relaxed max-w-sm">
          Бесконечный 3D roguelike в тёмных подземельях с процедурными биомами, тактическим боем по скорости, крафтом артефактов и тайниками на каждом этаже.
        </p>

        {/* Difficulty Tier Selector */}
        <div className="mt-5" data-testid="difficulty-selector">
          <div className="text-[11px] uppercase tracking-wider text-[#9c9282] mb-1.5">
            Сложность похода
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {DIFFICULTY_ORDER.map((id) => {
              const def = DIFFICULTIES[id];
              const selected = difficulty === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectDifficulty(id)}
                  className={`py-2 px-1.5 min-h-[40px] rounded border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#2a2118] border-[#e8b554] text-[#fff2d6]'
                      : 'panel-iron-subtle hover:border-[#c49b5c]/50 text-[#b5aa98]'
                  }`}
                  style={selected ? { borderColor: def.color, color: def.color } : undefined}
                >
                  {def.name}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs leading-snug text-[#bfb4a2] min-h-[32px]">
            {activeDiff.shortDesc}
          </p>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {hasSave ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinueRun}
                className="px-7 py-3.5 min-h-[48px] bg-[#c99242] hover:bg-[#dba24e] active:translate-y-px text-[#120e0a] font-semibold text-sm tracking-wide rounded transition-colors cursor-pointer whitespace-nowrap shadow-lg"
              >
                Продолжить (Этаж {savedFloor ?? 1})
              </button>
              <button
                type="button"
                onClick={onNewRun}
                className="px-6 py-3.5 min-h-[48px] panel-iron hover:border-[#d4a259] text-[#ece5d8] font-medium text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Новый поход
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onNewRun}
              className="px-8 py-3.5 min-h-[48px] bg-[#c99242] hover:bg-[#dba24e] active:translate-y-px text-[#120e0a] font-semibold text-sm tracking-wide rounded transition-colors cursor-pointer whitespace-nowrap shadow-lg"
            >
              Начать поход
            </button>
          )}
        </div>
      </div>

      {/* Bottom flat inline control hint */}
      <div className="text-xs text-[#9c9282] tracking-wide flex flex-wrap gap-x-3 gap-y-1">
        <span>Клик / Тап по полу — движение и атака</span>
        <span aria-hidden="true">·</span>
        <span>WASD — шаг</span>
        <span aria-hidden="true">·</span>
        <span>1–4 Навыки</span>
        <span aria-hidden="true">·</span>
        <span>R — автоигра</span>
        <span aria-hidden="true">·</span>
        <span>I / K / C — инвентарь, навыки, крафт</span>
      </div>
    </div>
  );
};
