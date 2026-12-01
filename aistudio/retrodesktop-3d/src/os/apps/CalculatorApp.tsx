import { useEffect, useState } from 'react';
import { retroAudio } from '../../utils/retroAudio';

export function CalculatorApp() {
  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const inputDigit = (d: string) => {
    retroAudio.playClick();
    if (resetNext) {
      setDisplay(d === '.' ? '0.' : d);
      setResetNext(false);
      return;
    }
    if (d === '.' && display.includes('.')) return;
    setDisplay((prev) => (prev === '0' && d !== '.' ? d : (prev + d).slice(0, 14)));
  };

  const runOp = (nextOp: string) => {
    retroAudio.playClick();
    const cur = parseFloat(display);
    if (stored === null) {
      setStored(cur);
    } else if (op && !resetNext) {
      const res = compute(stored, cur, op);
      setStored(res);
      setDisplay(String(Number(res.toFixed(8))));
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const compute = (a: number, b: number, operator: string) => {
    if (operator === '+') return a + b;
    if (operator === '-') return a - b;
    if (operator === '*') return a * b;
    if (operator === '/') return b === 0 ? 0 : a / b;
    return b;
  };

  const equals = () => {
    retroAudio.playClick();
    if (stored === null || !op) return;
    const cur = parseFloat(display);
    const res = compute(stored, cur, op);
    setDisplay(String(Number(res.toFixed(8))));
    setStored(null);
    setOp(null);
    setResetNext(true);
  };

  const clearAll = () => {
    retroAudio.playClick();
    setDisplay('0');
    setStored(null);
    setOp(null);
    setResetNext(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^[0-9.]$/.test(e.key)) inputDigit(e.key);
      else if (['+', '-', '*', '/'].includes(e.key)) runOp(e.key);
      else if (e.key === 'Enter' || e.key === '=') equals();
      else if (e.key === 'Backspace') {
        setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const buttons = [
    ['7', '8', '9', '/'],
    ['4', '5', '6', '*'],
    ['1', '2', '3', '-'],
    ['0', '.', '=', '+'],
  ];

  return (
    <div className="bg-[#ece9d8] p-3 h-full flex flex-col justify-between xp-font text-black select-none">
      <div
        data-testid="calc-display"
        className="bg-white border-2 border-t-[#7f9db9] border-l-[#7f9db9] border-r-white border-b-white px-2.5 py-2 text-right xp-mono text-xl font-bold tabular-nums mb-2 overflow-hidden"
      >
        {display}
      </div>

      <div className="flex gap-1.5 mb-2">
        <button
          type="button"
          onClick={() => setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'))}
          className="xp-btn flex-1 py-1 text-xs font-bold text-[#991b1b]"
        >
          Backspace
        </button>
        <button
          type="button"
          onClick={() => setDisplay('0')}
          className="xp-btn px-3 py-1 text-xs font-bold text-[#991b1b]"
        >
          CE
        </button>
        <button
          type="button"
          onClick={clearAll}
          className="xp-btn px-3 py-1 text-xs font-bold text-[#991b1b]"
        >
          C
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5 flex-1">
        {buttons.flat().map((b) => {
          const isOp = ['/', '*', '-', '+', '='].includes(b);
          return (
            <button
              key={b}
              type="button"
              onClick={() => {
                if (b === '=') equals();
                else if (isOp) runOp(b);
                else inputDigit(b);
              }}
              className={`xp-btn text-sm font-bold py-2 ${isOp ? 'text-[#b91c1c]' : 'text-[#003c9d]'}`}
            >
              {b}
            </button>
          );
        })}
      </div>
    </div>
  );
}
