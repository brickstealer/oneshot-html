import {
  ARTIFACT_PASSIVES,
  CRAFT_RECIPES,
  RARITY_META,
  WEAPON_ARCHETYPES,
} from './data';
import { SeededRng } from './rng';
import {
  ArtifactPassiveId,
  ComputedPlayerStats,
  CraftRecipe,
  EquipSlot,
  Item,
  ItemStats,
  MaterialId,
  PlayerState,
  Rarity,
  WeaponKind,
} from './types';

let uidCounter = 1;
export function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

const PREFIXES: Record<Rarity, string[]> = {
  common: ['Потёртый', 'Железный', 'Костяной', 'Старый', 'Угрюмый'],
  uncommon: ['Закалённый', 'Пепельный', 'Сумрачный', 'Резной', 'Багровый'],
  rare: ['Рунический', 'Кровавый', 'Призрачный', 'Проклятый', 'Лунный'],
  epic: ['Инфернальный', 'Бездонный', 'Сумеречный', 'Чумной', 'Обсидиановый'],
  legendary: ['Древний', 'Королевский', 'Вечный', 'Пожирающий', 'Первородный'],
};

const SLOT_NOUNS: Record<EquipSlot, string[]> = {
  weapon: ['Клинок', 'Резак', 'Страж', 'Палач', 'Скипетр'],
  armor: ['Панцирь', 'Кираса', 'Латы', 'Кольчуга', 'Броня'],
  helm: ['Шлем', 'Личина', 'Корона', 'Капюшон', 'Бацинет'],
  ring: ['Перстень', 'Кольцо', 'Печать', 'Обод'],
  artifact: ['Реликвия', 'Талисман', 'Сосуд', 'Амулет'],
};

const WEAPON_NOUNS: Record<WeaponKind, string[]> = {
  sword: ['Меч', 'Клинок', 'Фальшион', 'Рапира'],
  greatsword: ['Двуручник', 'Клеймор', 'Меч-бастард'],
  axe: ['Секира', 'Бердыш', 'Топор палача'],
  daggers: ['Парные кинжалы', 'Когти тени', 'Стилеты'],
  staff: ['Посох', 'Жезл пепла', 'Скипетр рун'],
};

const AFFIX_POOL: {
  label: string;
  apply: (stats: ItemStats, scale: number) => void;
}[] = [
  {
    label: 'Ярости',
    apply: (s, sc) => {
      s.damage = (s.damage ?? 0) + Math.max(2, Math.round(3 * sc));
    },
  },
  {
    label: 'Твёрдости',
    apply: (s, sc) => {
      s.armor = (s.armor ?? 0) + Math.max(1, Math.round(2.2 * sc));
    },
  },
  {
    label: 'Живучести',
    apply: (s, sc) => {
      s.maxHp = (s.maxHp ?? 0) + Math.round(14 * sc);
    },
  },
  {
    label: 'Стремительности',
    apply: (s, sc) => {
      s.speed = (s.speed ?? 0) + Math.max(1, Math.round(1.6 * sc));
    },
  },
  {
    label: 'Точности',
    apply: (s, sc) => {
      s.critChance = (s.critChance ?? 0) + Math.round(4 + 2.5 * sc);
    },
  },
  {
    label: 'Вампиризма',
    apply: (s, sc) => {
      s.lifesteal = (s.lifesteal ?? 0) + Math.round(3 + 1.8 * sc);
    },
  },
  {
    label: 'Эфира',
    apply: (s, sc) => {
      s.maxMp = (s.maxMp ?? 0) + Math.round(10 * sc);
      s.spellPower = (s.spellPower ?? 0) + Math.round(3 * sc);
    },
  },
];

export function rollRarity(rng: SeededRng, floorNumber: number, bonusLuck = 0): Rarity {
  const f = Math.min(floorNumber, 12);
  return rng.weightedPick<Rarity>([
    { item: 'common', weight: Math.max(8, 42 - f * 3 - bonusLuck * 10) },
    { item: 'uncommon', weight: Math.max(18, 34 - f * 1.2) },
    { item: 'rare', weight: 16 + f * 1.8 + bonusLuck * 5 },
    { item: 'epic', weight: 6 + f * 1.4 + bonusLuck * 4 },
    { item: 'legendary', weight: 2 + f * 0.7 + bonusLuck * 2.5 },
  ]);
}

export function generateRandomItem(
  rng: SeededRng,
  floorNumber: number,
  options?: {
    slot?: EquipSlot;
    weaponKind?: WeaponKind;
    rarity?: Rarity;
    bonusLuck?: number;
    artifactPassive?: ArtifactPassiveId;
  }
): Item {
  const rarity = options?.rarity ?? rollRarity(rng, floorNumber, options?.bonusLuck ?? 0);
  const slot: EquipSlot =
    options?.slot ??
    rng.weightedPick<EquipSlot>([
      { item: 'weapon', weight: 32 },
      { item: 'armor', weight: 22 },
      { item: 'helm', weight: 18 },
      { item: 'ring', weight: 18 },
      { item: 'artifact', weight: 10 },
    ]);

  const rarityMult = RARITY_META[rarity].mult;
  const floorScale = 1 + (floorNumber - 1) * 0.24;
  const totalScale = rarityMult * floorScale;

  const stats: ItemStats = {};
  const affixes: string[] = [];
  let weaponKind: WeaponKind | undefined;
  let range: number | undefined;
  let passiveId: ArtifactPassiveId | undefined;
  let passiveDesc: string | undefined;
  let name = '';

  const prefix = rng.pick(PREFIXES[rarity]);

  if (slot === 'weapon') {
    weaponKind =
      options?.weaponKind ??
      rng.pick<WeaponKind>(['sword', 'greatsword', 'axe', 'daggers', 'staff']);
    const arch = WEAPON_ARCHETYPES[weaponKind];
    range = arch.range;
    stats.damage = Math.max(5, Math.round(9 * arch.dmgMult * totalScale));
    if (arch.speedMod !== 0) stats.speed = arch.speedMod;
    stats.critChance = arch.critMod;
    if (weaponKind === 'staff') {
      stats.spellPower = Math.round(7 * totalScale);
      stats.maxMp = Math.round(12 * totalScale);
    }
    name = `${prefix} ${rng.pick(WEAPON_NOUNS[weaponKind]).toLowerCase()}`;
  } else if (slot === 'armor') {
    stats.armor = Math.max(2, Math.round(4.5 * totalScale));
    stats.maxHp = Math.round(18 * totalScale);
    name = `${prefix} ${rng.pick(SLOT_NOUNS.armor).toLowerCase()}`;
  } else if (slot === 'helm') {
    stats.armor = Math.max(1, Math.round(2.5 * totalScale));
    stats.maxHp = Math.round(10 * totalScale);
    stats.maxMp = Math.round(8 * totalScale);
    name = `${prefix} ${rng.pick(SLOT_NOUNS.helm).toLowerCase()}`;
  } else if (slot === 'ring') {
    stats.critChance = Math.round(5 + 3 * rarityMult);
    stats.speed = Math.max(1, Math.round(1.5 * rarityMult));
    stats.damage = Math.round(2.5 * totalScale);
    name = `${prefix} ${rng.pick(SLOT_NOUNS.ring).toLowerCase()}`;
  } else {
    const passives: ArtifactPassiveId[] = [
      'ember_aura',
      'abyss_eye',
      'shadow_hourglass',
      'fallen_crown',
      'runic_aegis',
    ];
    passiveId = options?.artifactPassive ?? rng.pick(passives);
    const pInfo = ARTIFACT_PASSIVES[passiveId];
    passiveDesc = pInfo.desc;
    stats.spellPower = Math.round(5 * totalScale);
    stats.maxHp = Math.round(12 * totalScale);
    if (passiveId === 'shadow_hourglass') stats.speed = 5;
    if (passiveId === 'abyss_eye') stats.critChance = 12;
    if (passiveId === 'fallen_crown') stats.lifesteal = 12;
    if (passiveId === 'runic_aegis') stats.armor = Math.round(3 * rarityMult);
    if (passiveId === 'ember_aura') stats.damage = Math.round(4 * totalScale);
    name = pInfo.name;
  }

  const affixCount =
    rarity === 'common'
      ? 0
      : rarity === 'uncommon'
      ? 1
      : rarity === 'rare'
      ? 2
      : rarity === 'epic'
      ? 3
      : 4;

  const poolCopy = rng.shuffle([...AFFIX_POOL]);
  for (let i = 0; i < Math.min(affixCount, poolCopy.length); i++) {
    const af = poolCopy[i];
    af.apply(stats, floorScale * (0.75 + rarityMult * 0.25));
    affixes.push(af.label);
  }
  if (affixes.length > 0 && slot !== 'artifact') {
    name = `${name} ${affixes[0].toLowerCase()}`;
  }

  return {
    id: nextUid('item'),
    name,
    slot,
    weaponKind,
    range,
    rarity,
    level: floorNumber,
    upgradeLevel: 0,
    stats,
    affixes,
    passiveId,
    passiveDesc,
    value: Math.round(15 * totalScale),
  };
}

export function createStarterWeapon(): Item {
  return {
    id: 'starter_sword',
    name: 'Потёртый рыцарский меч',
    slot: 'weapon',
    weaponKind: 'sword',
    range: 1,
    rarity: 'common',
    level: 1,
    upgradeLevel: 0,
    stats: { damage: 11, critChance: 6, speed: 1 },
    affixes: [],
    value: 10,
  };
}

export function computePlayerStats(player: PlayerState): ComputedPlayerStats {
  const baseHp = 95 + (player.level - 1) * 16;
  const baseMp = 45 + (player.level - 1) * 8;
  const baseDmg = 6 + (player.level - 1) * 2;
  const baseArmor = 2 + Math.floor((player.level - 1) * 0.6);
  const baseSpeed = 12;
  const baseCrit = 8;

  let maxHp = baseHp;
  let maxMp = baseMp;
  let damage = baseDmg;
  let armor = baseArmor;
  let speed = baseSpeed;
  let critChance = baseCrit;
  let lifesteal = 0;
  let spellPower = 6 + (player.level - 1) * 2;
  let attackRange = 1;
  let secretSenseRadius = 3;

  // Equipment bonuses
  const slots: EquipSlot[] = ['weapon', 'armor', 'helm', 'ring', 'artifact'];
  for (const slot of slots) {
    const item = player.equipment[slot];
    if (!item) continue;
    const upgMult = 1 + item.upgradeLevel * 0.18;
    maxHp += Math.round((item.stats.maxHp ?? 0) * upgMult);
    maxMp += Math.round((item.stats.maxMp ?? 0) * upgMult);
    damage += Math.round((item.stats.damage ?? 0) * upgMult);
    armor += Math.round((item.stats.armor ?? 0) * upgMult);
    speed += item.stats.speed ?? 0;
    critChance += item.stats.critChance ?? 0;
    lifesteal += item.stats.lifesteal ?? 0;
    spellPower += Math.round((item.stats.spellPower ?? 0) * upgMult);
    if (slot === 'weapon' && item.range) {
      attackRange = item.range;
    }
    if (item.passiveId === 'abyss_eye') {
      secretSenseRadius += 4;
    }
  }

  // Skill passive bonuses
  const ironSkin = player.skills.iron_skin ?? 0;
  armor += ironSkin * 3;
  maxHp += ironSkin * 18;

  const relentless = player.skills.relentless_edge ?? 0;
  damage = Math.round(damage * (1 + relentless * 0.12));
  critChance += relentless * 5;

  const swift = player.skills.swift_pulse ?? 0;
  speed += swift * 3;

  const seeker = player.skills.seeker_sense ?? 0;
  secretSenseRadius += seeker * 3;

  const aether = player.skills.aether_well ?? 0;
  maxMp += aether * 18;
  spellPower += aether * 6;

  const reap = player.skills.soul_reap ?? 0;
  lifesteal += reap * 6;

  return {
    maxHp,
    maxMp,
    damage: Math.max(4, damage),
    armor: Math.max(0, armor),
    speed: Math.max(5, speed),
    critChance: Math.min(85, Math.max(0, critChance)),
    lifesteal: Math.min(60, lifesteal),
    spellPower,
    attackRange,
    secretSenseRadius,
  };
}

export function getSalvageYield(item: Item): {
  gold: number;
  materials: Partial<Record<MaterialId, number>>;
} {
  const mats: Partial<Record<MaterialId, number>> = { ash_iron: 1 };
  if (item.rarity === 'uncommon') {
    mats.ash_iron = 2;
    mats.rune_shard = 1;
  } else if (item.rarity === 'rare') {
    mats.ash_iron = 2;
    mats.rune_shard = 2;
    mats.ancient_bone = 1;
  } else if (item.rarity === 'epic') {
    mats.rune_shard = 2;
    mats.blood_ember = 2;
    mats.soul_essence = 1;
  } else if (item.rarity === 'legendary') {
    mats.void_crystal = 2;
    mats.soul_essence = 2;
    mats.blood_ember = 2;
  }
  return {
    gold: Math.max(5, Math.round(item.value * 0.45)),
    materials: mats,
  };
}

export function canCraftRecipe(player: PlayerState, recipe: CraftRecipe): boolean {
  if (player.gold < recipe.goldCost) return false;
  for (const [mat, qty] of Object.entries(recipe.materials) as [MaterialId, number][]) {
    if ((player.materials[mat] ?? 0) < qty) return false;
  }
  return true;
}

export function craftFromRecipe(
  player: PlayerState,
  recipeId: string,
  floorNumber: number,
  seed: number,
  atRunicForge: boolean
): Item | null {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraftRecipe(player, recipe)) return null;

  player.gold -= recipe.goldCost;
  for (const [mat, qty] of Object.entries(recipe.materials) as [MaterialId, number][]) {
    player.materials[mat] = (player.materials[mat] ?? 0) - qty;
  }

  const rng = new SeededRng(seed);
  let rarity = recipe.guaranteedRarity;
  // Crafting next to an in-world Runic Forge grants a bonus rarity bump!
  if (atRunicForge && rarity !== 'legendary' && rng.next() < 0.35) {
    const ladder: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
    rarity = ladder[Math.min(ladder.length - 1, ladder.indexOf(rarity) + 1)];
  }

  const crafted = generateRandomItem(rng, Math.max(floorNumber, player.level), {
    slot: recipe.category === 'artifact' ? 'artifact' : 'weapon',
    weaponKind: recipe.weaponKind,
    artifactPassive: recipe.artifactPassive,
    rarity,
  });

  if (recipe.category === 'weapon') {
    crafted.name = recipe.name;
  }
  if (atRunicForge) {
    crafted.upgradeLevel = 1;
  }

  player.inventory.unshift(crafted);
  return crafted;
}

export function getUpgradeCost(item: Item): {
  gold: number;
  ash_iron: number;
  rune_shard: number;
} {
  const nextLv = item.upgradeLevel + 1;
  return {
    gold: 20 * nextLv,
    ash_iron: 1 + nextLv,
    rune_shard: nextLv,
  };
}

export function upgradeEquippedItem(player: PlayerState, slot: EquipSlot): boolean {
  const item = player.equipment[slot];
  if (!item || item.upgradeLevel >= 5) return false;
  const cost = getUpgradeCost(item);
  if (
    player.gold < cost.gold ||
    (player.materials.ash_iron ?? 0) < cost.ash_iron ||
    (player.materials.rune_shard ?? 0) < cost.rune_shard
  ) {
    return false;
  }
  player.gold -= cost.gold;
  player.materials.ash_iron -= cost.ash_iron;
  player.materials.rune_shard -= cost.rune_shard;
  item.upgradeLevel += 1;
  return true;
}
