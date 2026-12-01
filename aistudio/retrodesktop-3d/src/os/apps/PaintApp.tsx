import { useEffect, useRef, useState } from 'react';
import { retroAudio } from '../../utils/retroAudio';

interface PaintAppProps {
  onSaveDrawing: (name: string, dataUrl: string) => void;
}

const PALETTE = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080',
  '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff',
];

export function PaintApp({ onSaveDrawing }: PaintAppProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState('#000000');
  const [tool, setTool] = useState<'brush' | 'eraser' | 'fill'>('brush');
  const [size, setSize] = useState(4);
  const [savedNotice, setSavedNotice] = useState('');
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 420, 260);
  }, []);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 420,
      y: ((e.clientY - rect.top) / rect.height) * 260,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);
    if (tool === 'fill') {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 420, 260);
      retroAudio.playClick();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPosRef.current = pt;
    ctx.fillStyle = tool === 'eraser' ? '#ffffff' : color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, size / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    ctx.lineWidth = tool === 'eraser' ? size * 2.4 : size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPosRef.current = pt;
  };

  const handleUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const handleClear = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 420, 260);
    retroAudio.playClick();
  };

  const handleSave = () => {
    const dataUrl = canvasRef.current?.toDataURL('image/png') ?? '';
    const fileName = `рисунок_${String(Date.now()).slice(-4)}.bmp`;
    onSaveDrawing(fileName, dataUrl);
    setSavedNotice(`Сохранено: C:\\Мои документы\\${fileName}`);
    retroAudio.playClick();
    window.setTimeout(() => setSavedNotice(''), 2800);
  };

  return (
    <div className="bg-[#ece9d8] h-full flex flex-col xp-font text-black text-xs">
      <div className="flex flex-wrap items-center gap-1.5 px-2 py-1.5 border-b border-[#aca899] bg-[#f4f2e8]">
        <button
          type="button"
          onClick={() => setTool('brush')}
          className={`px-2 py-0.5 border ${tool === 'brush' ? 'bg-[#0055e5] text-white border-[#003c9d]' : 'xp-btn'}`}
        >
          Кисть
        </button>
        <button
          type="button"
          onClick={() => setTool('eraser')}
          className={`px-2 py-0.5 border ${tool === 'eraser' ? 'bg-[#0055e5] text-white border-[#003c9d]' : 'xp-btn'}`}
        >
          Ластик
        </button>
        <button
          type="button"
          onClick={() => setTool('fill')}
          className={`px-2 py-0.5 border ${tool === 'fill' ? 'bg-[#0055e5] text-white border-[#003c9d]' : 'xp-btn'}`}
        >
          Заливка
        </button>
        <label className="flex items-center gap-1 ml-1">
          <span>Размер:</span>
          <input
            type="range"
            min={2}
            max={18}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-16"
          />
        </label>
        <button type="button" onClick={handleClear} className="xp-btn px-2 py-0.5 ml-auto">
          Очистить
        </button>
        <button type="button" onClick={handleSave} className="xp-btn px-2 py-0.5 font-semibold">
          Сохранить
        </button>
      </div>

      <div className="flex-1 bg-[#808080] p-2 overflow-auto flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={420}
          height={260}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          className="bg-white shadow cursor-crosshair max-w-full h-auto touch-none"
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-2 py-1.5 border-t border-[#aca899] bg-[#ece9d8]">
        <div className="flex items-center gap-1.5">
          <div
            className="w-6 h-6 border-2 border-[#404040] shrink-0"
            style={{ backgroundColor: color }}
            title="Текущий цвет"
          />
          <div className="grid grid-cols-8 gap-0.5">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Цвет ${c}`}
                onClick={() => {
                  setColor(c);
                  if (tool === 'eraser') setTool('brush');
                }}
                className={`w-4 h-4 border ${color === c ? 'border-[#0055e5] ring-1 ring-[#0055e5]' : 'border-[#666]'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
        {savedNotice && <span className="text-[11px] text-[#15803d] font-medium truncate">{savedNotice}</span>}
      </div>
    </div>
  );
}
