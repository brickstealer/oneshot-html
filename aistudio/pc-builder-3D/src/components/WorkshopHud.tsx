import React, { useState } from 'react';
import {
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Cpu,
  Eye,
  Monitor,
  Package,
  Pause,
  Power,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  CATEGORY_META,
  getPartById,
  PART_CATEGORIES,
  PartCategory,
  SLOT_SHORT_LABELS,
  SlotId,
} from '../game/catalog';
import {
  findBoxItem,
  getOrderChecklist,
  WorkshopState,
} from '../game/rules';
import {
  CameraStation,
  HoverInfo,
  WorkshopToast,
} from '../engine/workshopScene';

interface WorkshopHudProps {
  state: WorkshopState;
  station: CameraStation;
  hoverInfo: HoverInfo | null;
  toasts: WorkshopToast[];
  autoplay: boolean;
  autoplaySpeed: 1 | 2;
  autoplayStatus: string;
  muted: boolean;
  onSelectStation: (station: CameraStation) => void;
  onToggleAutoplay: () => void;
  onToggleAutoplaySpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onPickItem: (instanceId: string) => void;
  onPutBack: () => void;
  onClickSlot: (slot: SlotId) => void;
  onPowerTest: () => void;
}

export const WorkshopHud: React.FC<WorkshopHudProps> = ({
  state,
  station,
  hoverInfo,
  toasts,
  autoplay,
  autoplaySpeed,
  autoplayStatus,
  muted,
  onSelectStation,
  onToggleAutoplay,
  onToggleAutoplaySpeed,
  onToggleMute,
  onPause,
  onPickItem,
  onPutBack,
  onClickSlot,
  onPowerTest,
}) => {
  // Collapse order sheet by default on narrow mobile screens so 3D view stays dominant
  const [orderOpen, setOrderOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [dockOpen, setDockOpen] = useState<boolean>(true);

  const checklist = getOrderChecklist(state);
  const matchedCount = checklist.filter((c) => c.status === 'matched').length;
  const heldItem = findBoxItem(state, state.heldInstanceId);
  const heldPart = heldItem ? getPartById(heldItem.partId) : null;

  const activeBoxCat: PartCategory | null = station.startsWith('box_')
    ? (station.slice(4) as PartCategory)
    : null;

  const itemsInActiveBox = activeBoxCat
    ? state.boxItems.filter(
        (b) =>
          b.category === activeBoxCat &&
          !b.broken &&
          b.installedSlot === null &&
          b.instanceId !== state.heldInstanceId
      )
    : [];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* ==================== TOP BAR (Score left, Utility controls right) ==================== */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2">
        {/* Top-left Score & Order Readout */}
        <div
          className="pointer-events-auto rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 border border-slate-700/70 min-w-0 shrink"
          style={{ backgroundColor: 'rgba(13, 17, 24, 0.92)' }}
        >
          <div className="flex items-center sm:items-baseline gap-2 sm:gap-3 flex-wrap">
            <div>
              <div className="text-[9px] sm:text-[10px] tracking-wider text-slate-400 font-mono-tech">
                БАЛЛЫ
              </div>
              <div
                data-testid="hud-score"
                className="text-lg sm:text-2xl font-display font-bold text-slate-50 font-mono-tech leading-none"
              >
                {state.score}
              </div>
            </div>

            <div className="h-5 sm:h-6 w-px bg-slate-700/80" aria-hidden="true" />

            <div className="flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-xs font-mono-tech text-slate-300 whitespace-nowrap">
              <span>
                <span className="hidden sm:inline">Заказ </span>
                <strong className="text-sky-400">#{state.order.orderNumber}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                <strong className="text-emerald-400">{matchedCount}/{checklist.length}</strong>
              </span>
              {state.brokenCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-rose-400">
                    !<strong className="ml-0.5">{state.brokenCount}</strong>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Top-right Primary Autoplay + Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            data-testid="autoplay-toggle"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAutoplay();
            }}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] sm:min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              autoplay
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-[#121822] text-amber-300 border-amber-500/40 hover:bg-[#1a2230]'
            }`}
            aria-pressed={autoplay}
            aria-label={autoplay ? 'Остановить автосборку' : 'Включить автосборку'}
          >
            <Bot className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{autoplay ? 'Стоп' : 'Авто'}</span>
            <span className="hidden sm:inline">{autoplay ? 'Стоп Авто' : 'Автосборка'}</span>
          </button>

          {autoplay && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAutoplaySpeed();
              }}
              className="px-2 sm:px-2.5 py-2 min-h-[40px] sm:min-h-[42px] rounded-lg text-xs font-mono-tech font-bold bg-[#121822] text-sky-300 border border-slate-700 hover:bg-[#1a2230] cursor-pointer whitespace-nowrap"
              aria-label="Скорость автосборки"
            >
              {autoplaySpeed}x
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setOrderOpen((v) => !v);
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-2 min-w-[40px] min-h-[40px] sm:min-h-[42px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              orderOpen
                ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                : 'bg-[#121822] text-slate-200 border-slate-700 hover:bg-[#1a2230]'
            }`}
            aria-expanded={orderOpen}
            aria-label="Список заказа"
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Заказ</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="p-2 min-w-[40px] min-h-[40px] sm:min-w-[42px] sm:min-h-[42px] flex items-center justify-center rounded-lg bg-[#121822] text-slate-300 border border-slate-700 hover:bg-[#1a2230] cursor-pointer"
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="p-2 min-w-[40px] min-h-[40px] sm:min-w-[42px] sm:min-h-[42px] flex items-center justify-center rounded-lg bg-[#121822] text-slate-300 border border-slate-700 hover:bg-[#1a2230] cursor-pointer"
            aria-label="Пауза"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ==================== MIDDLE OVERLAYS (Order Sheet + Autoplay Banner + Toasts) ==================== */}
      <div className="flex-1 relative my-2 min-h-0">
        {/* Collapsible Client Order Sheet (top-left under score) */}
        {orderOpen && (
          <aside
            aria-label="Техническое задание заказа"
            className="pointer-events-auto absolute top-0 left-0 w-[min(264px,calc(100vw-20px))] max-h-[54vh] sm:max-h-[60vh] flex flex-col rounded-lg border border-slate-700/80 overflow-hidden shadow-xl"
            style={{ backgroundColor: 'rgba(13, 17, 24, 0.92)' }}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
              <div className="min-w-0">
                <div className="text-xs font-display font-bold text-slate-100 truncate">
                  {state.order.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Клиент: {state.order.clientName} · Награда +{state.order.baseReward}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOrderOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-100 cursor-pointer"
                aria-label="Скрыть заказ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto workshop-scroll p-2 space-y-1">
              {checklist.map((row) => (
                <button
                  key={row.slot}
                  type="button"
                  onClick={() => onSelectStation(`box_${row.category}`)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    row.status === 'matched'
                      ? 'bg-emerald-950/45 border-emerald-700/50 text-emerald-200'
                      : row.status === 'wrong'
                      ? 'bg-amber-950/45 border-amber-600/60 text-amber-200'
                      : 'bg-slate-900/70 border-slate-800 hover:border-sky-500/50 text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 leading-tight">
                      {row.label}
                    </div>
                    <div className="text-xs font-semibold truncate">
                      {row.requiredName}
                    </div>
                    <div className="text-[10px] font-mono-tech text-slate-400 truncate">
                      {row.requiredSpec}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {row.status === 'matched' ? (
                      <Check className="w-4 h-4 text-emerald-400" aria-label="Установлено" />
                    ) : row.status === 'wrong' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400" aria-label="Не та модель" />
                    ) : (
                      <span className="text-[10px] font-mono-tech text-sky-400">
                        Коробка →
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Active Autoplay Live Status Banner (top-center) */}
        {autoplay && autoplayStatus && (
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg border border-amber-400/50 text-xs font-semibold text-amber-200 whitespace-nowrap max-w-[92vw] truncate"
            style={{ backgroundColor: 'rgba(18, 22, 31, 0.92)' }}
          >
            Автосборка: {autoplayStatus}
          </div>
        )}

        {/* Live 3D Hover Inspection Tooltip (bottom-center above dock) */}
        {hoverInfo && !autoplay && (
          <div
            className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3.5 py-2 rounded-lg border border-slate-700 text-center max-w-[90vw]"
            style={{ backgroundColor: 'rgba(11, 15, 22, 0.92)' }}
          >
            <div className="text-xs sm:text-sm font-semibold text-slate-100">
              {hoverInfo.title}
            </div>
            <div className="text-[11px] font-mono-tech text-slate-400">
              {hoverInfo.subtitle}
            </div>
          </div>
        )}

        {/* Floating Event Toasts (upper-right) */}
        {toasts.length > 0 && (
          <div className="absolute top-0 right-0 flex flex-col gap-1.5 max-w-[min(320px,82vw)]">
            {toasts.slice(-3).map((t) => (
              <div
                key={t.id}
                role="status"
                className={`px-3 py-2 rounded-lg border text-xs font-medium shadow-md ${
                  t.kind === 'error'
                    ? 'bg-[#2a1216] border-rose-500/70 text-rose-200'
                    : t.kind === 'success'
                    ? 'bg-[#0f261f] border-emerald-500/70 text-emerald-200'
                    : t.kind === 'warning'
                    ? 'bg-[#291f0e] border-amber-500/70 text-amber-200'
                    : 'bg-[#121824] border-sky-500/50 text-sky-100'
                }`}
              >
                {t.text}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==================== BOTTOM CONTROLS STACK ==================== */}
      <div className="flex flex-col items-center gap-2">
        {/* Held Component Bar (when holding a part in 3D hand) */}
        {heldPart && !autoplay && (
          <div
            className="pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg border border-sky-400/50 w-full max-w-2xl"
            style={{ backgroundColor: 'rgba(13, 20, 30, 0.94)' }}
          >
            <div className="min-w-0">
              <div className="text-[10px] font-mono-tech text-sky-400">
                В РУКЕ · КЛИКНИТЕ ПО СЛОТУ В КОРПУСЕ
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                {heldPart.brand} {heldPart.model}{' '}
                <span className="font-mono-tech font-normal text-slate-400">
                  ({heldPart.specSummary})
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {station !== 'case' && (
                <button
                  type="button"
                  onClick={() => onSelectStation('case')}
                  className="px-3 py-1.5 min-h-[38px] rounded-md bg-sky-500 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  К корпусу
                </button>
              )}
              <button
                type="button"
                onClick={onPutBack}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                aria-label="Вернуть деталь в коробку"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Вернуть
              </button>
            </div>
          </div>
        )}

        {/* Quick Slot Strip when holding a part at the Case (super ergonomic on mobile + accessible) */}
        {heldPart && station === 'case' && !autoplay && (
          <div
            className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto workshop-scroll px-2 py-1.5 rounded-lg border border-slate-700/80 max-w-[96vw]"
            style={{ backgroundColor: 'rgba(13, 17, 24, 0.92)' }}
          >
            <span className="text-[11px] font-mono-tech text-slate-400 px-1 whitespace-nowrap">
              Вставить в:
            </span>
            {(
              [
                'motherboard',
                'cpu',
                'ram1',
                'ram2',
                'ssd',
                'cooler',
                'gpu',
                'psu',
              ] as SlotId[]
            ).map((slot) => {
              const occupied = state.installed[slot] !== null;
              const matchesType =
                (slot === 'ram1' || slot === 'ram2' ? 'ram' : slot) ===
                heldPart.category;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onClickSlot(slot)}
                  className={`px-2.5 py-1.5 min-h-[36px] rounded-md text-xs font-medium border cursor-pointer whitespace-nowrap transition-colors ${
                    occupied
                      ? 'bg-slate-900/60 border-slate-800 text-slate-500'
                      : matchesType
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 hover:bg-sky-500/35'
                      : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-amber-500/60'
                  }`}
                >
                  {SLOT_SHORT_LABELS[slot]}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-Pick Strip when inspecting an open messy parts box */}
        {activeBoxCat && !autoplay && (
          <div
            className="pointer-events-auto w-full max-w-3xl rounded-lg border border-slate-700/80 px-2.5 py-2"
            style={{ backgroundColor: 'rgba(13, 17, 24, 0.93)' }}
          >
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <span className="text-xs font-semibold text-slate-200">
                Коробка: {CATEGORY_META[activeBoxCat].label} (кликните деталь в 3D или выберите ниже)
              </span>
              <span className="text-[11px] font-mono-tech text-slate-400">
                {itemsInActiveBox.length} шт.
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto workshop-scroll pb-0.5">
              {itemsInActiveBox.length === 0 ? (
                <div className="text-xs text-slate-400 py-1">
                  В этой коробке больше нет свободных деталей.
                </div>
              ) : (
                itemsInActiveBox.map((item) => {
                  const part = getPartById(item.partId);
                  return (
                    <button
                      key={item.instanceId}
                      type="button"
                      onClick={() => onPickItem(item.instanceId)}
                      className="shrink-0 text-left px-3 py-1.5 min-h-[44px] rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-400 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-slate-100 whitespace-nowrap">
                        {part.brand} {part.model}
                      </div>
                      <div className="text-[10px] font-mono-tech text-slate-400 whitespace-nowrap">
                        {part.specSummary}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Collapsible Unified Bottom Station & Boxes Dock */}
        <div className="pointer-events-auto flex flex-col items-center max-w-full">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-t-md border border-b-0 border-slate-700/80 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
            style={{ backgroundColor: 'rgba(13, 17, 24, 0.92)' }}
            aria-expanded={dockOpen}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                Скрыть панель
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                Показать панель
              </>
            )}
          </button>

          {dockOpen && (
            <nav
              aria-label="Станции и коробки мастерской"
              className="flex items-center gap-1.5 overflow-x-auto workshop-scroll px-2.5 py-2 rounded-lg border border-slate-700/80 max-w-[96vw] shadow-2xl"
              style={{ backgroundColor: 'rgba(13, 17, 24, 0.94)' }}
            >
              {/* Primary Workstation Camera Stations */}
              <button
                type="button"
                onClick={() => onSelectStation('case')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  station === 'case'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 text-slate-200 hover:bg-slate-800 border border-slate-700/80'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                Корпус
              </button>

              <button
                type="button"
                onClick={() => onSelectStation('overview')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[42px] rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  station === 'overview'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 text-slate-200 hover:bg-slate-800 border border-slate-700/80'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Стол
              </button>

              <button
                type="button"
                onClick={() => onSelectStation('monitor')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[42px] rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  station === 'monitor'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 text-slate-200 hover:bg-slate-800 border border-slate-700/80'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                Монитор
              </button>

              <div className="h-6 w-px bg-slate-700 shrink-0 mx-0.5" aria-hidden="true" />

              {/* 7 Messy Hardware Boxes */}
              {PART_CATEGORIES.map((cat) => {
                const isActive = station === `box_${cat}`;
                const meta = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectStation(`box_${cat}`)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[42px] rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {meta.short}
                  </button>
                );
              })}

              <div className="h-6 w-px bg-slate-700 shrink-0 mx-0.5" aria-hidden="true" />

              {/* Physical Power / Test PC Button */}
              <button
                type="button"
                data-testid="power-test-btn"
                onClick={onPowerTest}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-md text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  state.poweredOn
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                <Power className="w-4 h-4 shrink-0" aria-hidden="true" />
                {state.poweredOn ? 'Выкл ПК' : 'Тест ПК'}
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
};
