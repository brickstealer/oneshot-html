import { useEffect, useRef, useState } from 'react';
import { retroAudio } from '../../utils/retroAudio';

interface ArkanoidAppProps {
  bestScore: number;
  onHighScore: (score: number) => void;
}

const W = 340;
const H = 260;

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  color: string;
}

function makeBricks(): Brick[] {
  const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8'];
  const bricks: Brick[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 8; c++) {
      bricks.push({
        x: 12 + c * 40,
        y: 26 + r * 18,
        w: 35,
        h: 12,
        alive: true,
        color: colors[r],
      });
    }
  }
  return bricks;
}

export function ArkanoidApp({ bestScore, onHighScore }: ArkanoidAppProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [state, setState] = useState<'playing' | 'won' | 'over'>('playing');

  const gameRef = useRef({
    paddleX: W / 2 - 34,
    paddleW: 68,
    ballX: W / 2,
    ballY: H - 45,
    vx: 2.3,
    vy: -2.4,
    bricks: makeBricks(),
    score: 0,
    lives: 3,
    left: false,
    right: false,
    status: 'playing' as 'playing' | 'won' | 'over',
  });

  const reset = () => {
    gameRef.current = {
      paddleX: W / 2 - 34,
      paddleW: 68,
      ballX: W / 2,
      ballY: H - 45,
      vx: 2.3,
      vy: -2.4,
      bricks: makeBricks(),
      score: 0,
      lives: 3,
      left: false,
      right: false,
      status: 'playing',
    };
    setScore(0);
    setLives(3);
    setState('playing');
    retroAudio.playClick();
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') gameRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') gameRef.current.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') gameRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') gameRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const g = gameRef.current;
      if (g.status === 'playing') {
        if (g.left) g.paddleX = Math.max(4, g.paddleX - 4.6);
        if (g.right) g.paddleX = Math.min(W - g.paddleW - 4, g.paddleX + 4.6);

        g.ballX += g.vx;
        g.ballY += g.vy;

        if (g.ballX < 6 || g.ballX > W - 6) g.vx *= -1;
        if (g.ballY < 6) g.vy *= -1;

        // Paddle collision
        if (
          g.vy > 0 &&
          g.ballY >= H - 24 &&
          g.ballY <= H - 12 &&
          g.ballX >= g.paddleX - 4 &&
          g.ballX <= g.paddleX + g.paddleW + 4
        ) {
          const hitRatio = (g.ballX - (g.paddleX + g.paddleW / 2)) / (g.paddleW / 2);
          g.vx = hitRatio * 3.4;
          g.vy = -Math.abs(g.vy);
          retroAudio.playClick();
        }

        // Bricks collision
        let aliveCount = 0;
        for (const b of g.bricks) {
          if (!b.alive) continue;
          aliveCount++;
          if (
            g.ballX + 5 > b.x &&
            g.ballX - 5 < b.x + b.w &&
            g.ballY + 5 > b.y &&
            g.ballY - 5 < b.y + b.h
          ) {
            b.alive = false;
            aliveCount--;
            g.vy *= -1;
            g.score += 25;
            setScore(g.score);
            onHighScore(g.score);
            retroAudio.playClick();
            break;
          }
        }

        if (aliveCount === 0) {
          g.status = 'won';
          setState('won');
          onHighScore(g.score);
        }

        if (g.ballY > H + 8) {
          g.lives -= 1;
          setLives(g.lives);
          retroAudio.playXpError();
          if (g.lives <= 0) {
            g.status = 'over';
            setState('over');
          } else {
            g.ballX = W / 2;
            g.ballY = H - 45;
            g.vx = 2.2;
            g.vy = -2.4;
          }
        }
      }

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0c1024';
        ctx.fillRect(0, 0, W, H);
        // Starfield dots
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        for (let i = 0; i < 24; i++) {
          ctx.fillRect((i * 73) % W, (i * 41) % H, 1.5, 1.5);
        }
        // Bricks
        for (const b of g.bricks) {
          if (!b.alive) continue;
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(b.x, b.y, b.w, 3);
        }
        // Paddle
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(g.paddleX, H - 20, g.paddleW, 9);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(g.paddleX + 8, H - 19, g.paddleW - 16, 4);
        // Ball
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(g.ballX, g.ballY, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onHighScore]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    gameRef.current.paddleX = Math.max(
      4,
      Math.min(W - gameRef.current.paddleW - 4, x - gameRef.current.paddleW / 2),
    );
  };

  return (
    <div className="bg-[#ece9d8] p-2.5 h-full flex flex-col items-center justify-between xp-font text-black">
      <div className="w-full flex items-center justify-between text-xs font-semibold mb-1.5">
        <span className="tabular-nums">Счёт: {score}</span>
        <span className="tabular-nums text-[#b91c1c]">Жизни: {'♥'.repeat(Math.max(0, lives))}</span>
        <span className="tabular-nums text-[#003c9d]">Рекорд: {Math.max(bestScore, score)}</span>
        <button type="button" onClick={reset} className="xp-btn px-2 py-0.5 text-xs">
          Новая
        </button>
      </div>

      <div className="relative border-2 border-[#333] w-full flex justify-center bg-[#0c1024]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          className="block max-w-full h-auto cursor-ew-resize touch-none"
        />
        {state !== 'playing' && (
          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-white gap-2">
            <div className="text-base font-bold">
              {state === 'won' ? 'УРОВЕНЬ ПРОЙДЕН!' : 'ИГРА ОКОНЧЕНА'}
            </div>
            <div className="text-xs tabular-nums">Ваш счёт: {score}</div>
            <button type="button" onClick={reset} className="xp-btn px-3 py-1 text-xs font-bold">
              Играть снова
            </button>
          </div>
        )}
      </div>

      <div className="text-[11px] text-[#444] mt-1.5 text-center">
        Двигайте мышью, пальцем по экрану или стрелками ◀ ▶
      </div>
    </div>
  );
}
