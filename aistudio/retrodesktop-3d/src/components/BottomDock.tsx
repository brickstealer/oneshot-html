import {
  ChevronDown,
  ChevronUp,
  Disc3,
  Hand,
  LampDesk,
  Monitor,
  Move3d,
  Phone,
  Power,
  RotateCcw,
  RotateCw,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import type { CameraPreset, DiscId, InteractionMode, PcSystemState, PropId } from '../types';
import { PROP_MAP } from '../sim/deskCatalog';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  interactionMode: InteractionMode;
  onSetInteractionMode: (mode: InteractionMode) => void;
  activeCamera: CameraPreset;
  onSelectCamera: (preset: CameraPreset) => void;
  selectedProp: PropId | null;
  pcState: PcSystemState;
  lampOn: boolean;
  speakersOn: boolean;
  onOpenMonitorFocus: () => void;
  onToggleLamp: () => void;
  onToggleSpeakers: () => void;
  onThrowProp: (id: PropId) => void;
  onTossTrash: (id: PropId) => void;
  onSpinProp: (id: PropId) => void;
  onResetProp: (id: PropId) => void;
  onResetAll: () => void;
  onSweepDesk: () => void;
  onInsertDisc: (discId: DiscId) => void;
  onHardwareAction: (action: 'pc_power' | 'pc_reset' | 'pc_eject' | 'monitor_power' | 'lamp' | 'nokia') => void;
  onShowXpKeyNote: () => void;
}

export function BottomDock({
  collapsed,
  onToggleCollapse,
  interactionMode,
  onSetInteractionMode,
  activeCamera,
  onSelectCamera,
  selectedProp,
  pcState,
  lampOn,
  speakersOn,
  onOpenMonitorFocus,
  onToggleLamp,
  onToggleSpeakers,
  onThrowProp,
  onTossTrash,
  onSpinProp,
  onResetProp,
  onResetAll,
  onSweepDesk,
  onInsertDisc,
  onHardwareAction,
  onShowXpKeyNote,
}: BottomDockProps) {
  const spec = selectedProp ? PROP_MAP[selectedProp] : null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(940px,96vw)] flex flex-col items-center pointer-events-none">
      {/* Collapse / Expand Handle (Zen Mode toggle) */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1 px-3 py-1 rounded-t-lg bg-[#1c1714]/95 border border-b-0 border-[#4a3e35] text-[#e7dccb] hover:text-white text-[11px] font-medium flex items-center gap-1 transition-colors"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            Показать панель (H)
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            Скрыть панель
          </>
        )}
      </button>

      {/* Unified Solid-Translucent Dock (NO backdrop-filter over WebGL!) */}
      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-xl bg-[#1b1613]/95 border border-[#4a3e35] shadow-2xl p-2 sm:p-2.5 space-y-2 text-[#f5efe6]">
          {/* Contextual Selected Prop Action Bar */}
          {spec && selectedProp && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#3a312a]">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#fbbf24] truncate">{spec.name}</div>
                <div className="text-[11px] text-[#c7b9a5] truncate hidden sm:block">
                  {spec.description}
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                {/* Item-specific primary action */}
                {selectedProp === 'monitor' && (
                  <button
                    type="button"
                    onClick={onOpenMonitorFocus}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Сесть за Windows XP
                  </button>
                )}

                {spec.discId && (
                  <button
                    type="button"
                    onClick={() => onInsertDisc(spec.discId!)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1"
                  >
                    <Disc3 className="w-3.5 h-3.5" />
                    Вставить в CD-ROM
                  </button>
                )}

                {selectedProp === 'tower' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onHardwareAction('pc_power')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2c251f] hover:bg-[#3d332a] border border-[#5a4c40] text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1"
                    >
                      <Power className="w-3.5 h-3.5 text-[#4ade80]" />
                      {pcState.phase === 'off' ? 'Включить' : 'Выключить'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onHardwareAction('pc_reset')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2c251f] hover:bg-[#3d332a] border border-[#5a4c40] text-xs font-medium whitespace-nowrap shrink-0"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => onHardwareAction('pc_eject')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2c251f] hover:bg-[#3d332a] border border-[#5a4c40] text-xs font-medium whitespace-nowrap shrink-0"
                    >
                      {pcState.cdTrayOpen ? 'Закрыть CD' : 'Открыть CD'}
                    </button>
                  </>
                )}

                {selectedProp === 'lamp' && (
                  <button
                    type="button"
                    onClick={onToggleLamp}
                    className="px-2.5 py-1.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {lampOn ? 'Выключить лампу' : 'Включить лампу'}
                  </button>
                )}

                {selectedProp === 'nokia' && (
                  <button
                    type="button"
                    onClick={() => onHardwareAction('nokia')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#15803d] hover:bg-[#16a34a] text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Позвонить (Рингтон)
                  </button>
                )}

                {selectedProp === 'notepad' && (
                  <button
                    type="button"
                    onClick={onShowXpKeyNote}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Посмотреть ключ XP
                  </button>
                )}

                {selectedProp === 'modem' && (
                  <button
                    type="button"
                    onClick={onOpenMonitorFocus}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Подключить 56k
                  </button>
                )}

                {/* Universal physics manipulation buttons for EVERY prop */}
                <button
                  type="button"
                  onClick={() => onThrowProp(selectedProp)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#7f1d1d] hover:bg-[#991b1b] text-white text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  <Wind className="w-3.5 h-3.5" />
                  Скинуть со стола
                </button>
                <button
                  type="button"
                  onClick={() => onTossTrash(selectedProp)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#332b24] hover:bg-[#463b31] border border-[#5a4c40] text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  В корзину
                </button>
                <button
                  type="button"
                  onClick={() => onSpinProp(selectedProp)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#332b24] hover:bg-[#463b31] border border-[#5a4c40] text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Крутануть
                </button>
                <button
                  type="button"
                  onClick={() => onResetProp(selectedProp)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#332b24] hover:bg-[#463b31] border border-[#5a4c40] text-xs font-medium whitespace-nowrap shrink-0"
                >
                  Вернуть
                </button>
              </div>
            </div>
          )}

          {/* Main Controls Row (compact single row on desktop, 2 tidy compact rows on mobile) */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 sm:overflow-x-auto no-scrollbar">
            {/* Primary CTA: Sit at Windows XP PC */}
            <button
              type="button"
              onClick={onOpenMonitorFocus}
              className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Monitor className="w-4 h-4" />
              Windows XP
            </button>

            {/* Interaction Mode Segmented Switch (Grab vs Orbit — great for mobile & desktop) */}
            <div className="flex items-center bg-[#120f0d] p-0.5 rounded-lg border border-[#3a312a] shrink-0">
              <button
                type="button"
                onClick={() => onSetInteractionMode('grab')}
                className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                  interactionMode === 'grab'
                    ? 'bg-[#382f27] text-[#fbbf24]'
                    : 'text-[#bfb2a0] hover:text-white'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                Таскать
              </button>
              <button
                type="button"
                onClick={() => onSetInteractionMode('orbit')}
                className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                  interactionMode === 'orbit'
                    ? 'bg-[#382f27] text-[#fbbf24]'
                    : 'text-[#bfb2a0] hover:text-white'
                }`}
              >
                <Move3d className="w-3.5 h-3.5" />
                Камера
              </button>
            </div>

            {/* Camera Views */}
            <div className="hidden sm:flex items-center gap-1 shrink-0">
              {(
                [
                  ['overview', 'Обзор'],
                  ['tower', 'Системник'],
                  ['side', 'Сбоку'],
                ] as [CameraPreset, string][]
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSelectCamera(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap min-h-[34px] border ${
                    activeCamera === preset
                      ? 'bg-[#352c24] border-[#d97706] text-[#fde68a]'
                      : 'bg-[#241e19] border-[#3d332a] text-[#d6c9b8] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Room Environment & Chaos/Tidy Tools */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onToggleLamp}
                aria-label="Переключить настольную лампу"
                title={lampOn ? 'Выключить лампу' : 'Включить лампу'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                  lampOn
                    ? 'bg-[#422b12] border-[#d97706] text-[#fde68a]'
                    : 'bg-[#241e19] border-[#3d332a] text-[#a89b8a]'
                }`}
              >
                <LampDesk className="w-3.5 h-3.5" />
                Лампа
              </button>
              <button
                type="button"
                onClick={onToggleSpeakers}
                aria-label={speakersOn ? 'Выключить звук колонок' : 'Включить звук колонок'}
                className="p-1.5 sm:p-2 rounded-lg bg-[#241e19] hover:bg-[#352c24] border border-[#3d332a] text-[#e7dccb] min-h-[34px]"
              >
                {speakersOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#f87171]" />}
              </button>
              <button
                type="button"
                onClick={onSweepDesk}
                title="Смести все предметы со стола!"
                className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#5b1d1d] hover:bg-[#7f1d1d] text-white text-xs font-medium whitespace-nowrap min-h-[34px]"
              >
                Смести всё
              </button>
              <button
                type="button"
                onClick={onResetAll}
                title="Вернуть все предметы на свои места"
                className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#241e19] hover:bg-[#352c24] border border-[#3d332a] text-[#e7dccb] text-xs font-medium flex items-center gap-1 whitespace-nowrap min-h-[34px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Порядок
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
