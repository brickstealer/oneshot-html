import { useEffect, useState } from 'react';
import {
  createEmptyMineBoard,
  revealMineCell,
  toggleMineFlag,
  type MineBoardState,
} from '../games/minesweeperLogic';
import { retroAudio } from '../../utils/retroAudio';

interface MinesweeperAppProps {
  onWinTime: (seconds: number) => void;
}

const NUMBER_COLORS: Record<number, string> = {
  1: '#0000ff',
  2: '#008000',
  3: '#ff0000',
  4: '#000080',
  5: '#800000',
  6: '#008080',
  7: '#000000',
  8: '#666666',
};

export function MinesweeperApp({ onWinTime }: MinesweeperAppProps) {
  const [difficulty, setDifficulty] = useState<'beginner' | 'medium'>('beginner');
  const [board, setBoard] = useState<MineBoardState>(() => createEmptyMineBoard(9, 9, 10));
  const [seconds, setSeconds] = useState(0);
  const [flagMode, setFlagMode] = useState(false);

  useEffect(() => {
    if (board.status !== 'playing') return;
    const id = window.setInterval(() => setSeconds((s) => Math.min(999, s + 1)), 1000);
    return () => window.clearInterval(id);
  }, [board.status]);

  useEffect(() => {
    if (board.status === 'won') {
      onWinTime(seconds);
    }
  }, [board.status, onWinTime, seconds]);

  const resetGame = (diff: 'beginner' | 'medium' = difficulty) => {
    setDifficulty(diff);
    setBoard(diff === 'beginner' ? createEmptyMineBoard(9, 9, 10) : createEmptyMineBoard(11, 11, 18));
    setSeconds(0);
    retroAudio.playClick();
  };

  const handleCellClick = (r: number, c: number) => {
    if (flagMode) {
      setBoard((prev) => toggleMineFlag(prev, r, c));
      retroAudio.playClick();
      return;
    }
    setBoard((prev) => {
      const next = revealMineCell(prev, r, c);
      if (next.status === 'lost' && prev.status !== 'lost') {
        retroAudio.playXpError();
      } else {
        retroAudio.playClick();
      }
      return next;
    });
  };

  const handleRightClick = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    setBoard((prev) => toggleMineFlag(prev, r, c));
    retroAudio.playClick();
  };

  const face =
    board.status === 'won' ? '😎' : board.status === 'lost' ? '😵' : '🙂';

  return (
    <div className="bg-[#c0c0c0] p-2.5 h-full flex flex-col items-center justify-between xp-font select-none text-black">
      <div className="w-full flex items-center justify-between gap-2 text-xs mb-2">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => resetGame('beginner')}
            className={`px-2 py-0.5 border text-xs ${
              difficulty === 'beginner'
                ? 'bg-[#0055e5] text-white border-[#003c9d]'
                : 'xp-btn'
            }`}
          >
            9×9
          </button>
          <button
            type="button"
            onClick={() => resetGame('medium')}
            className={`px-2 py-0.5 border text-xs ${
              difficulty === 'medium'
                ? 'bg-[#0055e5] text-white border-[#003c9d]'
                : 'xp-btn'
            }`}
          >
            11×11
          </button>
        </div>
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`px-2 py-0.5 border text-xs ${
            flagMode ? 'bg-[#b91c1c] text-white border-[#7f1d1d]' : 'xp-btn'
          }`}
          aria-pressed={flagMode}
        >
          {flagMode ? 'Флажок: ВКЛ' : 'Флажок: ВЫКЛ'}
        </button>
      </div>

      {/* Classic 3D sunken status header */}
      <div className="w-full flex items-center justify-between bg-[#c0c0c0] border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white px-2.5 py-1.5 mb-2">
        <div className="bg-black text-[#ff2222] xp-mono font-bold text-lg px-2 py-0.5 tabular-nums tracking-wider">
          {String(Math.max(0, board.flagsLeft)).padStart(3, '0')}
        </div>
        <button
          type="button"
          onClick={() => resetGame()}
          aria-label="Новая игра в Сапёр"
          className="w-9 h-9 flex items-center justify-center text-lg bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] active:border-t-[#808080] active:border-l-[#808080]"
        >
          {face}
        </button>
        <div className="bg-black text-[#ff2222] xp-mono font-bold text-lg px-2 py-0.5 tabular-nums tracking-wider">
          {String(seconds).padStart(3, '0')}
        </div>
      </div>

      {/* Board grid */}
      <div className="border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white p-0.5 overflow-auto max-w-full">
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${board.cols}, minmax(24px, 26px))` }}
        >
          {board.cells.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Клетка ${r + 1},${c + 1}`}
                onClick={() => handleCellClick(r, c)}
                onContextMenu={(e) => handleRightClick(e, r, c)}
                className={`w-[26px] h-[26px] flex items-center justify-center text-xs font-bold leading-none ${
                  cell.isRevealed
                    ? cell.isMine
                      ? 'bg-[#ef4444] border border-[#808080]'
                      : 'bg-[#d4d0c8] border border-[#9b9b9b]'
                    : 'bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-[#7a7a7a] border-b-[#7a7a7a] hover:bg-[#cfcfcf]'
                }`}
                style={{
                  color: cell.isRevealed && cell.adjacent > 0 ? NUMBER_COLORS[cell.adjacent] : '#111',
                }}
              >
                {cell.isRevealed
                  ? cell.isMine
                    ? '💣'
                    : cell.adjacent > 0
                      ? cell.adjacent
                      : ''
                  : cell.isFlagged
                    ? '🚩'
                    : ''}
              </button>
            )),
          )}
        </div>
      </div>

      <div className="text-[11px] text-[#333] mt-1.5 text-center">
        {board.status === 'won'
          ? `Победа! Время: ${seconds} сек.`
          : board.status === 'lost'
            ? 'Бум! Нажмите на смайлик, чтобы начать заново.'
            : 'ЛКМ — открыть, ПКМ или кнопка «Флажок» — отметить мину.'}
      </div>
    </div>
  );
}
