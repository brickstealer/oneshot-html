import React from 'react';
import { ArrowRight, Play, RotateCcw, Home, CheckCircle2 } from 'lucide-react';
import { OrderCompletionSummary } from '../game/rules';

interface PauseModalProps {
  score: number;
  completedOrders: number;
  brokenCount: number;
  onResume: () => void;
  onResetOrder: () => void;
  onExitTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  score,
  completedOrders,
  brokenCount,
  onResume,
  onResetOrder,
  onExitTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 11, 16, 0.78)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Пауза"
        className="w-full max-w-sm rounded-xl border border-slate-700 p-6 shadow-2xl"
        style={{ backgroundColor: '#121721' }}
      >
        <h2 className="text-xl font-display font-bold text-slate-50 mb-1">
          Мастерская на паузе
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Сборка приостановлена. Продолжите работу или сбросьте текущий заказ.
        </p>

        <div className="grid grid-cols-3 gap-2 mb-6 text-center">
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 py-2.5 px-2">
            <div className="text-[10px] font-mono-tech text-slate-400">БАЛЛЫ</div>
            <div className="text-lg font-mono-tech font-bold text-sky-400">
              {score}
            </div>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 py-2.5 px-2">
            <div className="text-[10px] font-mono-tech text-slate-400">ЗАКАЗЫ</div>
            <div className="text-lg font-mono-tech font-bold text-emerald-400">
              {completedOrders}
            </div>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 py-2.5 px-2">
            <div className="text-[10px] font-mono-tech text-slate-400">ПОЛОМКИ</div>
            <div className="text-lg font-mono-tech font-bold text-rose-400">
              {brokenCount}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 min-h-[46px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            Продолжить
          </button>

          <button
            type="button"
            onClick={onResetOrder}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Сбросить текущий заказ
          </button>

          <button
            type="button"
            onClick={onExitTitle}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 font-medium text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            В главное меню
          </button>
        </div>
      </div>
    </div>
  );
};

interface OrderCompleteModalProps {
  summary: OrderCompletionSummary;
  autoplay: boolean;
  onNextOrder: () => void;
}

export const OrderCompleteModal: React.FC<OrderCompleteModalProps> = ({
  summary,
  autoplay,
  onNextOrder,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-4 pointer-events-none"
    >
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Заказ выполнен"
        className="pointer-events-auto w-full max-w-md rounded-xl border border-emerald-500/60 p-5 shadow-2xl"
        style={{ backgroundColor: 'rgba(13, 21, 28, 0.96)' }}
      >
        <div className="flex items-center gap-2.5 mb-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-display font-bold text-slate-50 leading-tight">
              Заказ #{summary.orderNumber} выполнен!
            </h2>
            <div className="text-xs text-slate-400">{summary.orderTitle}</div>
          </div>
        </div>

        <div className="space-y-1.5 text-xs font-mono-tech border-y border-slate-800 py-3 mb-4">
          <div className="flex justify-between text-slate-300">
            <span>Оплата за заказ</span>
            <span className="text-emerald-400">+{summary.baseReward}</span>
          </div>
          {summary.zeroDamageBonus > 0 && (
            <div className="flex justify-between text-slate-300">
              <span>Бонус без поломок</span>
              <span className="text-sky-400">+{summary.zeroDamageBonus}</span>
            </div>
          )}
          {summary.streakBonus > 0 && (
            <div className="flex justify-between text-slate-300">
              <span>Серия сборок (×{summary.streak})</span>
              <span className="text-amber-400">+{summary.streakBonus}</span>
            </div>
          )}
          {summary.orderPenalties > 0 && (
            <div className="flex justify-between text-rose-300">
              <span>Штрафы за поломки</span>
              <span>-{summary.orderPenalties}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-slate-50 pt-1.5 border-t border-slate-800/80">
            <span>Общий счёт</span>
            <span>{summary.totalScore}</span>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onNextOrder}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 min-h-[46px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
        >
          <span>
            {autoplay
              ? 'Следующий заказ (Автопереход...)'
              : 'Принять следующий заказ'}
          </span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
