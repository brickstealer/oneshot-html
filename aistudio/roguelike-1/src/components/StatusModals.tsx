import React from 'react';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../game/data';
import { DifficultyId, MetaProgress } from '../game/types';

interface PauseModalProps {
  floorNumber: number;
  biomeName: string;
  difficulty: DifficultyId;
  onChangeDifficulty: (d: DifficultyId) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  floorNumber,
  biomeName,
  difficulty,
  onChangeDifficulty,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  const activeDiff = DIFFICULTIES[difficulty];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Пауза"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07070b]/75"
    >
      <div className="panel-iron rounded-md w-full max-w-sm p-5 sm:p-6 text-center">
        <h2 className="font-display text-3xl font-bold text-[#f2e8d5]">Пауза</h2>
        <p className="mt-1 text-xs text-[#a89f8e]">
          Этаж {floorNumber} · {biomeName} · Прогресс сохранён
        </p>

        {/* Mid-run Difficulty Escalation */}
        <div className="mt-4 pt-3.5 border-t border-[#c49b5c]/20 text-left" data-testid="pause-difficulty-selector">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#9c9282] mb-1.5">
            <span>Сложность</span>
            <span className="font-semibold" style={{ color: activeDiff.color }}>
              {activeDiff.name}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {DIFFICULTY_ORDER.map((id) => {
              const def = DIFFICULTIES[id];
              const selected = difficulty === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeDifficulty(id)}
                  className={`py-2 px-1 min-h-[38px] rounded border text-[11px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#2a2118] text-[#fff2d6]'
                      : 'bg-[#17161e] border-[#ffffff]/10 hover:border-[#c49b5c]/45 text-[#a89f8e]'
                  }`}
                  style={selected ? { borderColor: def.color, color: def.color } : undefined}
                >
                  {def.name}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-[#b5aa98]">
            {activeDiff.shortDesc}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 min-h-[44px] rounded bg-[#c99242] hover:bg-[#dba24e] text-[#120e0a] font-semibold text-sm cursor-pointer transition-colors"
          >
            Продолжить
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 min-h-[44px] rounded border border-[#c49b5c]/30 hover:border-[#d4a259] bg-[#181720] text-[#ece5d8] text-sm cursor-pointer transition-colors"
          >
            Начать заново
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-3 min-h-[44px] rounded border border-[#ffffff]/12 hover:border-[#c49b5c]/40 text-[#b5aa98] hover:text-[#ece5d8] text-sm cursor-pointer transition-colors"
          >
            В главное меню
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  snapshot: {
    floorNumber: number;
    biomeName: string;
    difficultyName: string;
    level: number;
    kills: number;
    secretsFound: number;
    itemsCrafted: number;
  };
  meta: MetaProgress;
  autoRestartSeconds: number | null;
  onStartAutoplayRun: () => void;
  onCancelAutoRestart: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  snapshot,
  meta,
  autoRestartSeconds,
  onStartAutoplayRun,
  onCancelAutoRestart,
  onRestart,
  onReturnTitle,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Герой пал"
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090507]/82"
  >
    <div className="panel-iron rounded-md w-full max-w-md p-6 sm:p-7 text-center">
      <h2 className="font-display text-4xl font-bold text-[#e35d52]">Герой пал</h2>
      <p className="mt-1.5 text-sm text-[#bfb5a4]">
        Путь оборвался в локации «{snapshot.biomeName}» (Этаж {snapshot.floorNumber} · {snapshot.difficultyName}).
      </p>

      {autoRestartSeconds !== null && (
        <div
          data-testid="gameover-autoplay-banner"
          className="mt-3.5 px-3 py-2 rounded border border-[#d8a353]/45 bg-[#241b11] flex items-center justify-between gap-2 text-xs text-[#f6d494]"
        >
          <span>
            Автоигра начнёт новый поход через <strong className="font-mono-num">{autoRestartSeconds}</strong> с...
          </span>
          <button
            type="button"
            onClick={onCancelAutoRestart}
            className="px-2 py-0.5 rounded border border-[#c49b5c]/35 hover:border-[#f0be67] text-[11px] text-[#dcd2c0] hover:text-white cursor-pointer transition-colors"
          >
            Стоп
          </button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2.5 border-y border-[#c49b5c]/20 py-4">
        <div>
          <div className="font-mono-num text-2xl font-bold text-[#f2e8d5]">
            {snapshot.floorNumber}
          </div>
          <div className="text-[11px] text-[#9e9485] mt-0.5">
            Этаж (рек. {meta.bestFloor})
          </div>
        </div>
        <div>
          <div className="font-mono-num text-2xl font-bold text-[#f2e8d5]">
            {snapshot.kills}
          </div>
          <div className="text-[11px] text-[#9e9485] mt-0.5">Повержено врагов</div>
        </div>
        <div>
          <div className="font-mono-num text-2xl font-bold text-[#f0be67]">
            {snapshot.secretsFound}
          </div>
          <div className="text-[11px] text-[#9e9485] mt-0.5">Тайн раскрыто</div>
        </div>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          data-testid="gameover-autoplay-btn"
          onClick={onStartAutoplayRun}
          className="flex-1 py-3 min-h-[46px] rounded bg-[#c99242] hover:bg-[#dba24e] text-[#120e0a] font-semibold text-sm cursor-pointer transition-colors"
        >
          Автоигра сейчас
        </button>
        <button
          type="button"
          data-start="true"
          onClick={onRestart}
          className="flex-1 py-3 min-h-[46px] rounded border border-[#c49b5c]/45 hover:border-[#f0be67] bg-[#1a1822] text-[#f2e8d5] font-semibold text-sm cursor-pointer transition-colors"
        >
          Новый поход (сам)
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="px-4 py-3 min-h-[46px] rounded border border-[#c49b5c]/25 hover:border-[#d4a259] text-[#dcd2c0] text-sm cursor-pointer transition-colors"
        >
          В меню
        </button>
      </div>
    </div>
  </div>
);

