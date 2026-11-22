import React from 'react';
import {
  CRAFT_RECIPES,
  MATERIALS_META,
  RARITY_META,
  SKILL_TREE,
  SLOT_LABELS,
} from '../game/data';
import { canUnlockSkill, isNearRunicForge } from '../game/combat';
import { canCraftRecipe, computePlayerStats, getUpgradeCost } from '../game/loot';
import { EquipSlot, GameState, Item, MaterialId, SkillBranch, SkillId } from '../game/types';
import { DrawerTab } from './HudOverlay';

interface CharacterModalProps {
  tab: DrawerTab;
  state: GameState;
  onChangeTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onEquip: (itemId: string) => void;
  onSalvage: (itemId: string) => void;
  onUnlockSkill: (skillId: SkillId) => void;
  onCraft: (recipeId: string) => void;
  onUpgradeSlot: (slot: EquipSlot) => void;
}

function formatItemStats(item: Item): string {
  const upg = 1 + item.upgradeLevel * 0.18;
  const parts: string[] = [];
  if (item.stats.damage) parts.push(`Урон +${Math.round(item.stats.damage * upg)}`);
  if (item.stats.armor) parts.push(`Броня +${Math.round(item.stats.armor * upg)}`);
  if (item.stats.maxHp) parts.push(`ОЗ +${Math.round(item.stats.maxHp * upg)}`);
  if (item.stats.maxMp) parts.push(`Мана +${Math.round(item.stats.maxMp * upg)}`);
  if (item.stats.speed) parts.push(`Скор. ${item.stats.speed > 0 ? '+' : ''}${item.stats.speed}`);
  if (item.stats.critChance) parts.push(`Крит +${item.stats.critChance}%`);
  if (item.stats.lifesteal) parts.push(`Вампиризм +${item.stats.lifesteal}%`);
  if (item.stats.spellPower) parts.push(`Чары +${Math.round(item.stats.spellPower * upg)}`);
  return parts.join(' · ');
}

const BRANCH_TITLES: Record<SkillBranch, { title: string; subtitle: string; accent: string }> = {
  blade: {
    title: 'Путь Клинка',
    subtitle: 'Мощь, стойкость и пробитие брони',
    accent: '#e08452',
  },
  shadow: {
    title: 'Путь Тени',
    subtitle: 'Скорость хода, яд и поиск тайников',
    accent: '#b47bf5',
  },
  ash: {
    title: 'Путь Пепла',
    subtitle: 'Огненная магия, вампиризм и барьеры',
    accent: '#5ca7f2',
  },
};

export const CharacterModal: React.FC<CharacterModalProps> = ({
  tab,
  state,
  onChangeTab,
  onClose,
  onEquip,
  onSalvage,
  onUnlockSkill,
  onCraft,
  onUpgradeSlot,
}) => {
  const { player, floor } = state;
  const stats = computePlayerStats(player);
  const atForge = isNearRunicForge(state);
  const slots: EquipSlot[] = ['weapon', 'armor', 'helm', 'ring', 'artifact'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Меню персонажа"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#07070b]/75"
    >
      <div className="panel-iron rounded-md w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header Tabs */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#c49b5c]/20">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                ['inventory', 'Снаряжение'],
                ['skills', `Навыки${player.skillPoints > 0 ? ` (+${player.skillPoints})` : ''}`],
                ['craft', 'Горн Рун'],
                ['secrets', 'Тайны этажа'],
              ] as [DrawerTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`px-3.5 py-2 min-h-[40px] rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === id
                    ? 'bg-[#c99242] text-[#120e0a] font-semibold'
                    : 'text-[#c9bfa9] hover:text-[#f2e8d5] hover:bg-[#1f1d28]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="px-3 py-1.5 min-h-[38px] rounded border border-[#c49b5c]/25 text-xs text-[#cfc5b4] hover:text-white hover:border-[#d4a259] cursor-pointer whitespace-nowrap shrink-0"
          >
            Закрыть
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto iron-scroll flex-1">
          {/* TAB 1: INVENTORY & EQUIPMENT */}
          {tab === 'inventory' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Equipped & Summary Stats */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#f2e8d5] mb-2">
                    Экипировка героя
                  </h2>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-num text-[#bdb3a0] pb-3 border-b border-[#c49b5c]/15">
                    <span>Урон {stats.damage}</span>
                    <span>·</span>
                    <span>Броня {stats.armor}</span>
                    <span>·</span>
                    <span>Скорость {stats.speed}</span>
                    <span>·</span>
                    <span>Крит {stats.critChance}%</span>
                    <span>·</span>
                    <span>Дальность {stats.attackRange}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {slots.map((slot) => {
                    const item = player.equipment[slot];
                    const rMeta = item ? RARITY_META[item.rarity] : null;
                    return (
                      <div
                        key={slot}
                        className="p-2.5 rounded border bg-[#131219]"
                        style={{ borderColor: rMeta ? rMeta.border : 'rgba(255,255,255,0.08)' }}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#948b7c]">{SLOT_LABELS[slot]}</span>
                          {item && rMeta && (
                            <span style={{ color: rMeta.color }}>{rMeta.label}</span>
                          )}
                        </div>
                        {item ? (
                          <>
                            <div
                              className="text-sm font-semibold mt-0.5"
                              style={{ color: rMeta?.color }}
                            >
                              {item.name}
                              {item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}
                            </div>
                            <div className="text-[11px] font-mono-num text-[#bdb3a0] mt-0.5">
                              {formatItemStats(item)}
                            </div>
                            {item.passiveDesc && (
                              <div className="text-[11px] text-[#e5be75] mt-1">
                                {item.passiveDesc}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-xs text-[#6e675d] mt-1">Пусто</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Backpack Items */}
              <div className="lg:col-span-7">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-xl font-bold text-[#f2e8d5]">
                    Сумка ({player.inventory.length})
                  </h2>
                  <span className="text-xs font-mono-num text-[#e3b562]">
                    Золото: {player.gold}
                  </span>
                </div>

                {player.inventory.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#8a8275] border border-dashed border-[#c49b5c]/20 rounded">
                    Сумка пуста. Открывайте сундуки, побеждайте врагов или куйте оружие в Горне Рун.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {player.inventory.map((item) => {
                      const rMeta = RARITY_META[item.rarity];
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#14131a]"
                          style={{ borderColor: rMeta.border }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-[#9c9282]">
                              <span>{SLOT_LABELS[item.slot]}</span>
                              <span>·</span>
                              <span style={{ color: rMeta.color }}>{rMeta.label}</span>
                              <span>·</span>
                              <span className="font-mono-num">Ур.{item.level}</span>
                            </div>
                            <div
                              className="text-sm font-semibold truncate mt-0.5"
                              style={{ color: rMeta.color }}
                            >
                              {item.name}
                              {item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}
                            </div>
                            <div className="text-xs font-mono-num text-[#c4baaa] mt-0.5">
                              {formatItemStats(item)}
                            </div>
                            {item.passiveDesc && (
                              <div className="text-xs text-[#e5be75] mt-1">{item.passiveDesc}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEquip(item.id)}
                              className="px-3.5 py-2 min-h-[38px] rounded bg-[#c99242] hover:bg-[#dba24e] text-[#120e0a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Надеть
                            </button>
                            <button
                              type="button"
                              onClick={() => onSalvage(item.id)}
                              className="px-3 py-2 min-h-[38px] rounded border border-[#c49b5c]/25 hover:border-[#d96959] text-[#cfc5b4] hover:text-[#ff9c8f] text-xs cursor-pointer whitespace-nowrap"
                            >
                              Разобрать
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PROGRESSIVE SKILL TREE */}
          {tab === 'skills' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#c49b5c]/20">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#f2e8d5]">
                    Древо навыков
                  </h2>
                  <p className="text-xs text-[#a89f8e] mt-0.5">
                    Опыт: {player.xp}/{player.xpToNext} · Уровень {player.level}
                  </p>
                </div>
                <div className="text-sm font-mono-num text-[#f0be67] font-semibold">
                  Свободных очков: {player.skillPoints}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['blade', 'shadow', 'ash'] as SkillBranch[]).map((branch) => {
                  const meta = BRANCH_TITLES[branch];
                  const nodes = SKILL_TREE.filter((s) => s.branch === branch);
                  return (
                    <div key={branch} className="space-y-2.5">
                      <div className="pb-1.5 border-b border-[#ffffff]/10">
                        <h3 className="font-display text-lg font-bold" style={{ color: meta.accent }}>
                          {meta.title}
                        </h3>
                        <p className="text-xs text-[#9b9283]">{meta.subtitle}</p>
                      </div>

                      {nodes.map((node) => {
                        const rank = player.skills[node.id] ?? 0;
                        const unlocked = canUnlockSkill(player, node.id);
                        const maxed = rank >= node.maxRank;
                        return (
                          <div
                            key={node.id}
                            className={`p-3 rounded border bg-[#14131a] ${
                              rank > 0 ? 'border-[#c49b5c]/45' : 'border-[#ffffff]/10'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#f2e8d5]">
                                {node.name}
                              </span>
                              <span className="font-mono-num text-xs text-[#d4a259]">
                                {rank}/{node.maxRank}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#9b9283] mt-0.5">
                              {node.isActive
                                ? `Активный · ${node.mpCost} маны · КД ${node.cooldown} ход.`
                                : 'Пассивный эффект'}
                            </div>
                            <p className="text-xs text-[#cfc5b4] mt-1.5 leading-relaxed">
                              {node.detailDesc}
                            </p>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              {maxed ? (
                                <span className="text-xs text-[#69c793]">Макс. ранг</span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => onUnlockSkill(node.id)}
                                  className="px-3 py-1.5 min-h-[34px] rounded text-xs font-semibold bg-[#c99242] hover:bg-[#dba24e] text-[#120e0a] disabled:bg-[#22202b] disabled:text-[#6e675d] cursor-pointer disabled:cursor-not-allowed transition-colors"
                                >
                                  Изучить
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: WEAPON & RARE ARTIFACT CRAFTING */}
          {tab === 'craft' && (
            <div className="space-y-5">
              {/* Materials Stock & Forge Bonus */}
              <div className="pb-3 border-b border-[#c49b5c]/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#f2e8d5]">
                      Горн Рун — Крафт оружия и артефактов
                    </h2>
                    <p className="text-xs text-[#a89f8e] mt-0.5">
                      {atForge
                        ? 'Вы у Рунного Горна: выкованные предметы получают +1 заточку и шанс повышения редкости.'
                        : 'Походная наковальня активна. Подойдите к Рунному Горну в подземелье для бонуса качества.'}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm text-[#e3b562]">
                    Золото: {player.gold}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-mono-num">
                  {(Object.keys(MATERIALS_META) as MaterialId[]).map((mat) => (
                    <span key={mat} style={{ color: MATERIALS_META[mat].color }}>
                      {MATERIALS_META[mat].name}: {player.materials[mat] ?? 0}
                    </span>
                  ))}
                </div>
              </div>

              {/* Upgrade Equipped Gear */}
              <div>
                <h3 className="font-display text-lg font-bold text-[#e6d7bd] mb-2">
                  Заточка экипировки
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {slots.map((slot) => {
                    const item = player.equipment[slot];
                    if (!item) return null;
                    const cost = getUpgradeCost(item);
                    const canUpg =
                      item.upgradeLevel < 5 &&
                      player.gold >= cost.gold &&
                      (player.materials.ash_iron ?? 0) >= cost.ash_iron &&
                      (player.materials.rune_shard ?? 0) >= cost.rune_shard;
                    return (
                      <div
                        key={slot}
                        className="p-2.5 rounded border border-[#c49b5c]/20 bg-[#14131a] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div
                            className="text-xs font-semibold truncate"
                            style={{ color: RARITY_META[item.rarity].color }}
                          >
                            {item.name} +{item.upgradeLevel}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#9b9283] mt-0.5">
                            {cost.gold} зол · {cost.ash_iron} стал · {cost.rune_shard} рун
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canUpg}
                          onClick={() => onUpgradeSlot(slot)}
                          className="px-2.5 py-1.5 min-h-[34px] rounded text-xs font-semibold bg-[#c99242] hover:bg-[#dba24e] text-[#120e0a] disabled:bg-[#22202b] disabled:text-[#6e675d] cursor-pointer disabled:cursor-not-allowed shrink-0"
                        >
                          Усилить
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Craft Weapons & Rare Artifacts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CRAFT_RECIPES.map((rec) => {
                  const rMeta = RARITY_META[rec.guaranteedRarity];
                  const craftable = canCraftRecipe(player, rec);
                  return (
                    <div
                      key={rec.id}
                      className="p-3 rounded border bg-[#14131a] flex flex-col justify-between gap-2.5"
                      style={{ borderColor: rMeta.border }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#9e9485]">
                            {rec.category === 'artifact' ? 'Редкий артефакт' : 'Ковка оружия'}
                          </span>
                          <span style={{ color: rMeta.color }}>{rMeta.label}</span>
                        </div>
                        <div className="text-sm font-semibold mt-0.5" style={{ color: rMeta.color }}>
                          {rec.name}
                        </div>
                        <p className="text-xs text-[#c7bdb0] mt-1 leading-relaxed">
                          {rec.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ffffff]/8">
                        <div className="text-[11px] font-mono-num text-[#b5aa98] flex flex-wrap gap-x-2">
                          <span className="text-[#e3b562]">{rec.goldCost} зол.</span>
                          {(Object.entries(rec.materials) as [MaterialId, number][]).map(
                            ([m, q]) => (
                              <span
                                key={m}
                                className={
                                  (player.materials[m] ?? 0) >= q ? 'text-[#c9c0b1]' : 'text-[#c45b52]'
                                }
                              >
                                {MATERIALS_META[m].name.split(' ')[0]} {player.materials[m] ?? 0}/{q}
                              </span>
                            )
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!craftable}
                          onClick={() => onCraft(rec.id)}
                          className="px-3.5 py-1.5 min-h-[36px] rounded text-xs font-semibold bg-[#c99242] hover:bg-[#dba24e] text-[#120e0a] disabled:bg-[#22202b] disabled:text-[#6e675d] cursor-pointer disabled:cursor-not-allowed shrink-0"
                        >
                          Выковать
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: FLOOR SECRETS & CLUES JOURNAL */}
          {tab === 'secrets' && (
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#c49b5c]/20">
                <h2 className="font-display text-xl font-bold text-[#f2e8d5]">
                  Тайны этажа {floor.floorNumber}
                </h2>
                <p className="text-xs text-[#a89f8e] mt-0.5">
                  На каждом уровне спрятан потайной склеп за стеной с золотой рунной трещиной. Подходите к светящимся стелам, чтобы собрать подсказки.
                </p>
              </div>

              <div className="space-y-2.5">
                {floor.clues.map((clue) => (
                  <div
                    key={clue.id}
                    className={`p-3.5 rounded border ${
                      clue.discovered
                        ? 'bg-[#17151f] border-[#d4a259]/35'
                        : 'bg-[#121117] border-[#ffffff]/8'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#e6c47e]">{clue.title}</span>
                      <span className="text-[#8e8577]">
                        {clue.discovered ? 'Прочитано' : 'Не найдено на этаже'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#e0d7c7] leading-relaxed">
                      {clue.discovered
                        ? clue.text
                        : 'Исследуйте комнаты и коснитесь рунной стелы, чтобы расшифровать надпись.'}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <h3 className="font-display text-lg font-bold text-[#e6d7bd] mb-2">
                  Состояние тайников
                </h3>
                {floor.secrets.map((s, idx) => (
                  <div
                    key={s.id}
                    className="p-3 rounded border border-[#c49b5c]/20 bg-[#14131a] flex items-center justify-between text-sm"
                  >
                    <span>Потайной склеп #{idx + 1}</span>
                    <span className={s.revealed ? 'text-[#67d49a] font-semibold' : 'text-[#b5aa98]'}>
                      {s.revealed ? 'Тайник открыт' : 'Скрыт за стеной с трещиной'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
