import { useEffect, useRef, useState } from 'react';
import { retroAudio } from '../../utils/retroAudio';

interface SnakeAppProps {
  bestScore: number;
  onHighScore: (score: number) => void;
}

const GRID = 18;
const CELL = 16;

export function SnakeApp({ bestScore, onHighScore }: SnakeAppProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('playing');

  const dirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const nextDirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const snakeRef = useRef<{ x: number; y: number }[]>([
    { x: 7, y: 9 },
    { x: 6, y: 9 },
    { x: 5, y: 9 },
  ]);
  const foodRef = useRef<{ x: number; y: number }>({ x: 13, y: 9 });
  const scoreRef = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;

  const spawnFood = () => {
    let fx = Math.floor(Math.random() * GRID);
    let fy = Math.floor(Math.random() * GRID);
    while (snakeRef.current.some((s) => s.x === fx && s.y === fy)) {
      fx = Math.floor(Math.random() * GRID);
      fy = Math.floor(Math.random() * GRID);
    }
    foodRef.current = { x: fx, y: fy };
  };

  const restart = () => {
    snakeRef.current = [
      { x: 7, y: 9 },
      { x: 6, y: 9 },
      { x: 5, y: 9 },
    ];
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    scoreRef.current = 0;
    setScore(0);
    spawnFood();
    setStatus('playing');
    retroAudio.playClick();
  };

  const turn = (dx: number, dy: number) => {
    if (dirRef.current.x === -dx && dirRef.current.y === -dy) return;
    nextDirRef.current = { x: dx, y: dy };
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        turn(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        turn(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        turn(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        turn(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const draw = () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#0f2012';
      ctx.fillRect(0, 0, GRID * CELL, GRID * CELL);

      // Subtle retro LCD grid
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.08)';
      for (let i = 0; i <= GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, GRID * CELL);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(GRID * CELL, i * CELL);
        ctx.stroke();
      }

      // Food apple
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(foodRef.current.x * CELL + 2, foodRef.current.y * CELL + 2, CELL - 4, CELL - 4);

      // Snake segments
      snakeRef.current.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#a3e635' : '#4ade80';
        ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
      });
    };

    draw();
    const id = window.setInterval(() => {
      if (statusRef.current !== 'playing') {
        draw();
        return;
      }
      dirRef.current = nextDirRef.current;
      const head = snakeRef.current[0];
      const next = {
        x: (head.x + dirRef.current.x + GRID) % GRID,
        y: (head.y + dirRef.current.y + GRID) % GRID,
      };
      if (snakeRef.current.some((s) => s.x === next.x && s.y === next.y)) {
        setStatus('over');
        retroAudio.playXpError();
        onHighScore(scoreRef.current);
        draw();
        return;
      }
      const nextSnake = [next, ...snakeRef.current];
      if (next.x === foodRef.current.x && next.y === foodRef.current.y) {
        scoreRef.current += 10;
        setScore(scoreRef.current);
        onHighScore(scoreRef.current);
        retroAudio.playClick();
        spawnFood();
      } else {
        nextSnake.pop();
      }
      snakeRef.current = nextSnake;
      draw();
    }, 145);

    return () => window.clearInterval(id);
  }, [onHighScore]);

  return (
    <div className="bg-[#ece9d8] p-2.5 h-full flex flex-col items-center justify-between xp-font text-black">
      <div className="w-full flex items-center justify-between text-xs font-semibold mb-1.5">
        <span className="tabular-nums">Счёт: {score}</span>
        <span className="tabular-nums text-[#003c9d]">Рекорд: {Math.max(bestScore, score)}</span>
        <button type="button" onClick={restart} className="xp-btn px-2 py-0.5 text-xs">
          Заново
        </button>
      </div>

      <div className="relative border-2 border-[#404040] bg-[#0f2012]">
        <canvas
          ref={canvasRef}
          width={GRID * CELL}
          height={GRID * CELL}
          className="block max-w-full h-auto"
        />
        {status === 'over' && (
          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-white gap-2">
            <div className="text-base font-bold">ИГРА ОКОНЧЕНА</div>
            <div className="text-xs tabular-nums">Очки: {score}</div>
            <button type="button" onClick={restart} className="xp-btn px-3 py-1 text-xs font-bold">
              Играть ещё
            </button>
          </div>
        )}
      </div>

      {/* Touch-friendly D-pad for mobile + keyboard hint */}
      <div className="mt-2 flex items-center justify-between w-full gap-2">
        <span className="text-[11px] text-[#444]">Стрелки / WASD</span>
        <div className="grid grid-cols-3 gap-1">
          <div />
          <button type="button" onClick={() => turn(0, -1)} className="xp-btn w-8 h-7 text-xs font-bold" aria-label="Вверх">▲</button>
          <div />
          <button type="button" onClick={() => turn(-1, 0)} className="xp-btn w-8 h-7 text-xs font-bold" aria-label="Влево">◀</button>
          <button type="button" onClick={() => turn(0, 1)} className="xp-btn w-8 h-7 text-xs font-bold" aria-label="Вниз">▼</button>
          <button type="button" onClick={() => turn(1, 0)} className="xp-btn w-8 h-7 text-xs font-bold" aria-label="Вправо">▶</button>
        </div>
      </div>
    </div>
  );
}
