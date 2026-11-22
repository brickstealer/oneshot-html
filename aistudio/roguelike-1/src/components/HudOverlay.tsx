import React, { useEffect, useRef, useState } from 'react';
import { BIOMES, DIFFICULTIES, FLOOR_CURSES, SKILL_TREE } from '../game/data';
import { chebyshev } from '../game/dungeon';
import { computePlayerStats } from '../game/loot';
import { GameState, SkillId, TurnOrderEntry } from '../game/types';
import {
  AnvilIcon,
  AutoplayIcon,
  BagIcon,
  EyeSecretIcon,
  FlameIcon,
  PauseIcon,
  PotionIcon,
  ShieldIcon,
  SkillTreeIcon,
  SoundIcon,
  SwordIcon,
} from './Icons';

export type DrawerTab = 'inventory' | 'skills' | 'craft' | 'secrets';

interface HudOverlayProps {
  state: GameState;
  turnOrder: TurnOrderEntry[];
  muted: boolean;
  autoplay: boolean;
  nearInteractLabel: string | null;
  onSelectSkill: (id: SkillId) => void;
  onDrinkPotion: () => void;
  onDefend: () => void;
  onInteract: () => void;
  onStep: (dx: number, dz: number) => void;
  onOpenDrawer: (tab: DrawerTab) => void;
  onToggleMute: () => void;
  onToggleAutoplay: () => void;
  onPause: () => void;
}

const MinimapCanvas: React.FC<{ state: GameState }> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { floor, player } = state;
    const size = 112;
    const cell = size / floor.width;

    ctx.fillStyle = '#0c0b10';
    ctx.fillRect(0, 0, size, size);

    for (let z = 0; z < floor.height; z++) {
      for (let x = 0; x < floor.width; x++) {
        if (!floor.explored[z][x]) continue;
        const t = floor.tiles[z][x];
        if (t === 'void') continue;
        if (t === 'wall' || t === 'secret_wall') {
          ctx.fillStyle = '#2d2d38';
        } else if (t === 'secret_floor') {
          ctx.fillStyle = '#9c7b38';
        } else if (t === 'portal') {
          ctx.fillStyle = '#4ad4c4';
        } else if (t === 'forge') {
          ctx.fillStyle = '#e87838';
        } else {
          ctx.fillStyle = '#575361';
        }
        ctx.fillRect(x * cell, z * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }

    // Discovered clues
    for (const c of floor.clues) {
      if (floor.explored[c.z]?.[c.x]) {
        ctx.fillStyle = c.discovered ? '#8c7e62' : '#f2c35c';
        ctx.fillRect(c.x * cell, c.z * cell, Math.ceil(cell) + 1, Math.ceil(cell) + 1);
      }
    }

    // Unopened chests in explored area
    for (const l of floor.loot) {
      if (!l.opened && floor.explored[l.z]?.[l.x]) {
        ctx.fillStyle = '#e8b954';
        ctx.fillRect(l.x * cell, l.z * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }

    // Living enemies in explored area
    for (const e of floor.enemies) {
      if (e.alive && floor.explored[e.z]?.[e.x]) {
        ctx.fillStyle = e.isBoss ? '#ff3838' : '#d95b4e';
        ctx.fillRect(e.x * cell - 0.5, e.z * cell - 0.5, Math.ceil(cell) + 1.5, Math.ceil(cell) + 1.5);
      }
    }

    // Hero dot
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(player.x * cell - 1, player.z * cell - 1, Math.ceil(cell) + 2, Math.ceil(cell) + 2);
  }, [state]);

  return (
    <canvas
      ref={canvasRef}
      width={112}
      height={112}
      className="w-[88px] h-[88px] sm:w-[112px] sm:h-[112px] rounded border border-[#c49b5c]/30 block"
      aria-label="Карта подземелья"
    />
  );
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  state,
  turnOrder,
  muted,
  autoplay,
  nearInteractLabel,
  onSelectSkill,
  onDrinkPotion,
  onDefend,
  onInteract,
  onStep,
  onOpenDrawer,
  onToggleMute,
  onToggleAutoplay,
  onPause,
}) => {
  const { player, floor, inCombat, activeActorId, selectedSkill, log } = state;
  const stats = computePlayerStats(player);
  const biomeDef = BIOMES[floor.biome];
  const diffDef = DIFFICULTIES[state.difficulty ?? 'normal'];
  const curseDef = floor.curse ? FLOOR_CURSES[floor.curse] : null;
  const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (player.mp / Math.max(1, player.maxMp)) * 100));

  // Delayed trailing damage ghost bar for tactile hit feedback
  const [ghostHpPct, setGhostHpPct] = useState(hpPct);
  const [showMobilePad, setShowMobilePad] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setGhostHpPct(hpPct), 320);
    return () => window.clearTimeout(t);
  }, [hpPct]);

  const unlockedActiveSkills = SKILL_TREE.filter(
    (s) => s.isActive && (player.skills[s.id] ?? 0) > 0
  );

  const isPlayerTurn = !inCombat || activeActorId === 'player';
  const discoveredClues = floor.clues.filter((c) => c.discovered).length;
  const revealedSecrets = floor.secrets.filter((s) => s.revealed).length;

  // Low HP peripheral danger vignette
  const lowHp = hpPct <= 30;

  // Closest alerted enemy HP bar (subtle top indicator in combat)
  const focusEnemy = inCombat
    ? floor.enemies
        .filter((e) => e.alive && e.alerted)
        .sort(
          (a, b) =>
            chebyshev(player.x, player.z, a.x, a.z) -
            chebyshev(player.x, player.z, b.x, b.z)
        )[0]
    : null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {lowHp && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(185, 32, 24, 0.55)',
          }}
          aria-hidden="true"
        />
      )}

      {/* TOP ROW: Vitality (Left) | Initiative Timeline (Center) | Minimap & Controls (Right) */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Compact Hero Vitality & Biome Readout */}
        <div className="panel-iron-subtle rounded px-3 py-2 pointer-events-none min-w-[180px] sm:min-w-[230px] max-w-[68vw]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-base sm:text-lg font-bold text-[#f2e8d5] leading-none truncate">
              Этаж {floor.floorNumber} · {biomeDef.name}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] leading-none truncate" data-testid="hud-difficulty-line">
            <span className="font-semibold" style={{ color: diffDef.color }}>
              {diffDef.name}
            </span>
            {curseDef && (
              <>
                <span className="text-[#787066]" aria-hidden="true">·</span>
                <span className="truncate" style={{ color: curseDef.color }} title={curseDef.shortDesc}>
                  {curseDef.name}
                </span>
              </>
            )}
          </div>

          {/* HP Bar with trailing damage ghost */}
          <div className="mt-2">
            <div className="flex justify-between text-[11px] font-mono-num text-[#d7cebe] mb-0.5">
              <span>ОЗ {Math.round(player.hp)}/{Math.round(player.maxHp)}</span>
              {player.ward > 0 && <span className="text-[#78c9ff]">Щит {Math.round(player.ward)}</span>}
            </div>
            <div className="relative h-2.5 w-full bg-[#1b1518] rounded-sm overflow-hidden border border-[#ffffff]/10">
              <div
                className="absolute inset-y-0 left-0 bg-[#f0a854] transition-all duration-300"
                style={{ width: `${ghostHpPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-[#c9382e] transition-all duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* MP Bar */}
          <div className="mt-1.5">
            <div className="flex justify-between text-[11px] font-mono-num text-[#b5b9c9] mb-0.5">
              <span>Мана {Math.round(player.mp)}/{Math.round(player.maxMp)}</span>
              <span className="text-[#e3b562]">Золото {Math.round(player.gold)}</span>
            </div>
            <div className="relative h-1.5 w-full bg-[#131724] rounded-sm overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#4882cc] transition-all duration-150"
                style={{ width: `${mpPct}%` }}
              />
            </div>
          </div>

          {/* Clean unboxed inline stats */}
          <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-mono-num text-[#b5aa98] whitespace-nowrap">
            <span>Ур.{player.level}</span>
            <span aria-hidden="true">·</span>
            <span>Урон {stats.damage}</span>
            <span aria-hidden="true">·</span>
            <span>Бр.{stats.armor}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#d4a259]">Скор.{stats.speed}</span>
          </div>
        </div>

        {/* Top-Center: Slim Speed-based Initiative Timeline (desktop only, click-through) */}
        {inCombat && (
          <div
            data-testid="combat-turn-timeline"
            className="hidden md:flex flex-col items-center panel-iron-subtle rounded px-3 py-1.5 pointer-events-none max-w-[420px]"
          >
            <div className="flex items-center gap-2.5 text-[11px] text-[#d9c8ab] mb-1">
              <span className="font-semibold text-[#f0c06c]">
                {isPlayerTurn ? `Ваш ход · ОД ${player.ap}/${player.maxAp}` : 'Ход противника...'}
              </span>
              {focusEnemy && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#e68a7e]">
                    {focusEnemy.name} {Math.round(focusEnemy.hp)}/{Math.round(focusEnemy.maxHp)}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1">
              {turnOrder.slice(0, 5).map((entry, idx) => (
                <div
                  key={`${entry.id}_${idx}`}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num whitespace-nowrap border ${
                    idx === 0
                      ? entry.isPlayer
                        ? 'bg-[#c99242]/25 border-[#e8b554] text-[#fff1d4] font-semibold'
                        : 'bg-[#b5332a]/30 border-[#e85d4f] text-[#ffd7d2] font-semibold'
                      : entry.isPlayer
                      ? 'bg-[#1c1a24] border-[#c49b5c]/30 text-[#d8c7a8]'
                      : 'bg-[#18151d] border-[#ffffff]/10 text-[#a89e92]'
                  }`}
                >
                  {entry.isPlayer ? 'Герой' : entry.name.split(' ')[0]} ({entry.speed})
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top-Right: Minimap + Compact Utility Square Buttons + Autoplay Toggle */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className="flex items-start gap-2">
            <div className="hidden sm:block panel-iron-subtle p-1 rounded">
              <MinimapCanvas state={state} />
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                aria-label={muted ? 'Включить звук' : 'Выключить звук'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-10 h-10 sm:w-9 sm:h-9 panel-iron-subtle hover:border-[#d4a259] rounded flex items-center justify-center text-[#dcd2c0] cursor-pointer transition-colors"
              >
                <SoundIcon muted={muted} />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Пауза"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-10 h-10 sm:w-9 sm:h-9 panel-iron-subtle hover:border-[#d4a259] rounded flex items-center justify-center text-[#dcd2c0] cursor-pointer transition-colors"
              >
                <PauseIcon />
              </button>
            </div>
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="autoplay-toggle"
            aria-pressed={autoplay}
            aria-label={autoplay ? 'Выключить автоигру' : 'Включить автоигру'}
            title="Автоигра: ИИ сам сражается, собирает и разбирает лут, решает тайники и крафтит [R]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAutoplay();
            }}
            className={`h-10 sm:h-9 sm:w-full px-2.5 rounded border flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              autoplay
                ? 'bg-[#3a2a12] border-[#f0be67] text-[#ffe9b5] shadow-[0_0_12px_rgba(240,190,103,0.28)]'
                : 'panel-iron-subtle hover:border-[#d4a259] text-[#dcd2c0]'
            }`}
          >
            {autoplay ? (
              <span className="w-2 h-2 rounded-full bg-[#f5c768] animate-pulse shrink-0" aria-hidden="true" />
            ) : (
              <AutoplayIcon active={false} className="w-4 h-4 shrink-0 text-[#d4a259]" />
            )}
            <span className="sm:hidden">Авто</span>
            <span className="hidden sm:inline">Автоигра</span>
            <span className="hidden sm:inline font-mono-num text-[10px] opacity-75">[R]</span>
          </button>
        </div>
      </div>

      {/* BOTTOM REGION: Compact Combat / Log Strip + Contextual Prompt + Unified Bottom Dock */}
      <div className="flex flex-col items-center gap-1.5">
        {/* Mobile Combat Status Strip tucked cleanly at bottom edge (never overlaps center playfield) */}
        {inCombat && (
          <div
            data-testid="mobile-combat-bar"
            className="md:hidden panel-iron-subtle rounded px-2.5 py-1 pointer-events-none flex items-center gap-2 text-[11px] max-w-[96vw] truncate"
          >
            <span className="font-semibold text-[#f0c06c] shrink-0">
              {isPlayerTurn ? `Ваш ход · ОД ${player.ap}/${player.maxAp}` : 'Ход врага...'}
            </span>
            {focusEnemy && (
              <span className="font-mono-num text-[#eb877c] truncate">
                · {focusEnemy.name.split(' ')[0]} {Math.round(focusEnemy.hp)}/{Math.round(focusEnemy.maxHp)}
              </span>
            )}
          </div>
        )}

        {/* Latest log line (unobtrusive, 1 line, hidden on mobile during combat to keep bottom compact) */}
        {log[0] && (
          <div
            className={`${
              inCombat ? 'hidden md:block' : 'block'
            } pointer-events-none text-xs px-3 py-1 rounded max-w-[92vw] sm:max-w-lg truncate text-center ${
              log[0].tone === 'secret'
                ? 'bg-[#2a2114]/90 text-[#f5ca71] border border-[#d4a259]/40'
                : log[0].tone === 'boss'
                ? 'bg-[#2b1414]/90 text-[#ff8e82] border border-[#d94b38]/40'
                : 'bg-[#100f15]/85 text-[#cfc5b4] border border-[#ffffff]/10'
            }`}
          >
            {log[0].text}
          </div>
        )}

        {/* Contextual Interact CTA when standing next to Stele / Secret Wall / Forge / Portal / Chest */}
        {nearInteractLabel && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="pointer-events-auto px-3 sm:px-4 py-1.5 sm:py-2 min-h-[36px] sm:min-h-[40px] max-w-[calc(100vw-16px)] truncate bg-[#c99242] hover:bg-[#dca24e] text-[#140f0a] font-semibold text-xs sm:text-sm rounded shadow-lg cursor-pointer transition-colors"
          >
            {nearInteractLabel} [E]
          </button>
        )}

        {/* Optional Mobile D-pad (only if user toggles it on small screens) */}
        {showMobilePad && (
          <div className="sm:hidden pointer-events-auto panel-iron rounded p-2 grid grid-cols-3 gap-1.5">
            <div />
            <button
              type="button"
              aria-label="Шаг на север"
              onClick={() => onStep(-1, -1)}
              className="w-11 h-11 rounded bg-[#22202b] active:bg-[#3a3548] text-[#ece5d8] text-base font-bold"
            >
              ↑
            </button>
            <div />
            <button
              type="button"
              aria-label="Шаг на запад"
              onClick={() => onStep(-1, 1)}
              className="w-11 h-11 rounded bg-[#22202b] active:bg-[#3a3548] text-[#ece5d8] text-base font-bold"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Защита"
              onClick={onDefend}
              className="w-11 h-11 rounded bg-[#2b241c] active:bg-[#423526] text-[#e8b554] flex items-center justify-center"
            >
              <ShieldIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Шаг на восток"
              onClick={() => onStep(1, -1)}
              className="w-11 h-11 rounded bg-[#22202b] active:bg-[#3a3548] text-[#ece5d8] text-base font-bold"
            >
              →
            </button>
            <div />
            <button
              type="button"
              aria-label="Шаг на юг"
              onClick={() => onStep(1, 1)}
              className="w-11 h-11 rounded bg-[#22202b] active:bg-[#3a3548] text-[#ece5d8] text-base font-bold"
            >
              ↓
            </button>
            <div />
          </div>
        )}

        {/* Unified Bottom Action Dock: 2 clean grouped rows on mobile/tablet (<lg), 1 sleek row on desktop (lg+) */}
        <div
          data-testid="bottom-action-dock"
          className="pointer-events-auto panel-iron rounded-md p-1.5 sm:px-2.5 sm:py-2 flex flex-col lg:flex-row items-center justify-center gap-1.5 w-full sm:w-auto max-w-[calc(100vw-16px)] lg:max-w-[calc(100vw-32px)]"
        >
          {/* Row 1 (Combat): Active Skills + Potion + Defend */}
          <div className="flex items-center justify-center gap-1 sm:gap-1.5 w-full sm:w-auto">
            {unlockedActiveSkills.map((sk, idx) => {
              const cd = player.cooldowns[sk.id] ?? 0;
              const active = selectedSkill === sk.id;
              const disabled = !isPlayerTurn || cd > 0 || player.mp < (sk.mpCost ?? 0);
              const renderSkillIcon = () => {
                if (sk.id === 'void_ward') {
                  return <ShieldIcon className="w-4 h-4 shrink-0 text-[#78c9ff]" />;
                }
                if (sk.branch === 'ash') {
                  return <FlameIcon className="w-4 h-4 shrink-0 text-[#eb7e44]" />;
                }
                if (sk.branch === 'shadow') {
                  return <SwordIcon className="w-4 h-4 shrink-0 text-[#b985f7]" />;
                }
                if (sk.id === 'steel_whirl') {
                  return <SwordIcon className="w-4 h-4 shrink-0 text-[#e85d4f]" />;
                }
                return <SwordIcon className="w-4 h-4 shrink-0 text-[#e0b25c]" />;
              };
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={disabled}
                  aria-label={`${sk.name} (${sk.mpCost} маны)`}
                  title={`${sk.name} · ${sk.mpCost} маны · ${sk.shortDesc}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectSkill(sk.id);
                  }}
                  className={`relative flex-1 sm:flex-none min-w-0 max-w-[60px] sm:max-w-none flex items-center justify-center gap-1.5 px-1 sm:px-2.5 h-10 sm:h-11 rounded border text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#c99242]/30 border-[#f0be67] text-[#fff2d6]'
                      : disabled
                      ? 'bg-[#17161d] border-[#ffffff]/8 text-[#6e675d] cursor-not-allowed'
                      : 'bg-[#1f1d27] hover:bg-[#2a2736] border-[#c49b5c]/25 text-[#ece5d8]'
                  }`}
                >
                  {renderSkillIcon()}
                  <span className="hidden xl:inline">{sk.name}</span>
                  <span className="hidden sm:inline font-mono-num text-[10px] text-[#9b9387]">
                    {cd > 0 ? `КД ${cd}` : `[${idx + 1}]`}
                  </span>
                  <span
                    className={`sm:hidden absolute bottom-0.5 right-1 font-mono-num text-[9px] leading-none ${
                      cd > 0 ? 'text-[#f0a854] font-semibold' : 'text-[#8e8579]'
                    }`}
                  >
                    {cd > 0 ? cd : idx + 1}
                  </span>
                </button>
              );
            })}

            {/* Potion */}
            <button
              type="button"
              disabled={!isPlayerTurn || player.potions <= 0}
              aria-label={`Флакон крови (${player.potions})`}
              title="Выпить флакон крови (+45% ОЗ) [Q]"
              onClick={(e) => {
                e.currentTarget.blur();
                onDrinkPotion();
              }}
              className="flex-1 sm:flex-none min-w-0 max-w-[60px] sm:max-w-none flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-2.5 h-10 sm:h-11 rounded border bg-[#22171a] hover:bg-[#301e23] border-[#c4554d]/35 text-[#f2d6d3] disabled:opacity-40 text-xs whitespace-nowrap cursor-pointer transition-colors"
            >
              <PotionIcon className="w-4 h-4 shrink-0" />
              <span className="font-mono-num text-[10px] sm:text-[11px]">{player.potions}</span>
            </button>

            {/* Defend / Wait */}
            <button
              type="button"
              disabled={!isPlayerTurn}
              aria-label="Защита и завершение хода"
              title="Стойка защиты (+35% блок, ускоряет ход) [Пробел]"
              onClick={(e) => {
                e.currentTarget.blur();
                onDefend();
              }}
              className="flex-1 sm:flex-none min-w-0 max-w-[60px] sm:max-w-none flex items-center justify-center gap-1 px-1 sm:px-2.5 h-10 sm:h-11 rounded border bg-[#1d1c24] hover:bg-[#292734] border-[#c49b5c]/25 text-[#dfd6c5] disabled:opacity-40 text-xs whitespace-nowrap cursor-pointer transition-colors"
            >
              <ShieldIcon className="w-4 h-4 shrink-0 text-[#8eaed4]" />
              <span className="hidden xl:inline">Защита</span>
            </button>
          </div>

          <div
            className="w-full h-px lg:w-px lg:h-6 bg-[#c49b5c]/20 shrink-0"
            aria-hidden="true"
          />

          {/* Row 2 (Drawers & Mobile D-Pad): Inventory, Skills, Craft, Secrets, D-Pad */}
          <div className="flex items-center justify-center gap-1 sm:gap-1.5 w-full sm:w-auto">
            <button
              type="button"
              aria-label="Инвентарь"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDrawer('inventory');
              }}
              className="flex-1 sm:flex-none min-w-0 flex items-center justify-center gap-1 px-1.5 sm:px-2.5 h-10 sm:h-11 rounded border bg-[#1d1c24] hover:bg-[#2a2735] border-[#c49b5c]/25 text-[#ece5d8] text-xs whitespace-nowrap cursor-pointer transition-colors"
            >
              <BagIcon className="w-4 h-4 shrink-0 text-[#d4a259]" />
              <span className="hidden sm:inline">Сумка</span>
              {player.inventory.length > 0 && (
                <span className="font-mono-num text-[11px] text-[#c7b99e]">
                  {player.inventory.length}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label="Навыки"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDrawer('skills');
              }}
              className={`flex-1 sm:flex-none min-w-0 flex items-center justify-center gap-1 px-1.5 sm:px-2.5 h-10 sm:h-11 rounded border text-xs whitespace-nowrap cursor-pointer transition-colors ${
                player.skillPoints > 0
                  ? 'bg-[#332714] hover:bg-[#45341b] border-[#e8b554] text-[#ffe5b0]'
                  : 'bg-[#1d1c24] hover:bg-[#2a2735] border-[#c49b5c]/25 text-[#ece5d8]'
              }`}
            >
              <SkillTreeIcon className="w-4 h-4 shrink-0 text-[#d4a259]" />
              <span className="hidden sm:inline">Навыки</span>
              {player.skillPoints > 0 && (
                <span className="font-mono-num text-[11px] font-bold">+{player.skillPoints}</span>
              )}
            </button>

            <button
              type="button"
              aria-label="Крафт оружия и артефактов"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDrawer('craft');
              }}
              className="flex-1 sm:flex-none min-w-0 flex items-center justify-center gap-1 px-1.5 sm:px-2.5 h-10 sm:h-11 rounded border bg-[#1d1c24] hover:bg-[#2a2735] border-[#c49b5c]/25 text-[#ece5d8] text-xs whitespace-nowrap cursor-pointer transition-colors"
            >
              <AnvilIcon className="w-4 h-4 shrink-0 text-[#e08952]" />
              <span className="hidden sm:inline">Горн</span>
            </button>

            <button
              type="button"
              aria-label="Тайны этажа"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDrawer('secrets');
              }}
              className="flex-1 sm:flex-none min-w-0 flex items-center justify-center gap-1 px-1.5 sm:px-2.5 h-10 sm:h-11 rounded border bg-[#1d1c24] hover:bg-[#2a2735] border-[#c49b5c]/25 text-[#ece5d8] text-xs whitespace-nowrap cursor-pointer transition-colors"
            >
              <EyeSecretIcon className="w-4 h-4 shrink-0 text-[#78c9a8]" />
              <span className="hidden sm:inline">Тайны</span>
              <span className="font-mono-num text-[10px] sm:text-[11px] text-[#9ec7b3]">
                {revealedSecrets}/{floor.secrets.length}
                <span className="hidden sm:inline">
                  {discoveredClues > 0 ? ` (${discoveredClues})` : ''}
                </span>
              </span>
            </button>

            {/* Mobile D-Pad Toggle */}
            <button
              type="button"
              aria-label="Крестовина управления"
              onClick={() => setShowMobilePad((v) => !v)}
              className={`sm:hidden flex-1 min-w-0 max-w-[56px] flex items-center justify-center px-1.5 h-10 rounded border text-xs font-mono-num transition-colors cursor-pointer ${
                showMobilePad
                  ? 'bg-[#332714] border-[#e8b554] text-[#ffe5b0]'
                  : 'bg-[#1d1c24] border-[#c49b5c]/25 text-[#d4a259]'
              }`}
            >
              ✚
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
