import {
  ArtifactPassiveId,
  BiomeId,
  CraftRecipe,
  DifficultyId,
  EnemyAffixId,
  EnemyArchetypeId,
  EnemyPolicy,
  FloorCurseId,
  MaterialId,
  Rarity,
  SkillNodeDef,
  WeaponKind,
} from './types';

export interface BiomeDef {
  id: BiomeId;
  name: string;
  subtitle: string;
  fogColor: number;
  fogDensity: number;
  bgColor: number;
  keyLightColor: number;
  keyLightIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  accentColor: number;
  torchColor: number;
  floorTint: string;
  wallTint: string;
  accentHex: string;
  enemyPool: EnemyArchetypeId[];
}

export const BIOMES: Record<BiomeId, BiomeDef> = {
  crypt: {
    id: 'crypt',
    name: 'Склепы Пепла',
    subtitle: 'Древние усыпальницы забытых стражей',
    fogColor: 0x0d0f15,
    fogDensity: 0.028,
    bgColor: 0x0b0d13,
    keyLightColor: 0xffd2a1,
    keyLightIntensity: 1.55,
    hemiSky: 0x6c82a8,
    hemiGround: 0x26211e,
    hemiIntensity: 0.78,
    accentColor: 0xd99b4e,
    torchColor: 0xff8b3d,
    floorTint: '#3b3c44',
    wallTint: '#2b2d36',
    accentHex: '#d99b4e',
    enemyPool: ['bone_warden', 'shadow_stalker', 'ash_cultist'],
  },
  crimson: {
    id: 'crimson',
    name: 'Багровые Катакомбы',
    subtitle: 'Базальтовые залы, дышащие жаром глубин',
    fogColor: 0x160b0d,
    fogDensity: 0.029,
    bgColor: 0x12080a,
    keyLightColor: 0xffb38a,
    keyLightIntensity: 1.6,
    hemiSky: 0x7c4856,
    hemiGround: 0x331614,
    hemiIntensity: 0.76,
    accentColor: 0xd94b38,
    torchColor: 0xff5226,
    floorTint: '#3e292b',
    wallTint: '#2d1c1e',
    accentHex: '#d94b38',
    enemyPool: ['crimson_ravager', 'ash_cultist', 'bone_warden', 'shadow_stalker'],
  },
  blight: {
    id: 'blight',
    name: 'Проклятая Роща',
    subtitle: 'Заросшие святилища под ядовитым лунным светом',
    fogColor: 0x091412,
    fogDensity: 0.03,
    bgColor: 0x07100e,
    keyLightColor: 0xcbe8d4,
    keyLightIntensity: 1.45,
    hemiSky: 0x4f8479,
    hemiGround: 0x1a261d,
    hemiIntensity: 0.82,
    accentColor: 0x45b884,
    torchColor: 0x4de69c,
    floorTint: '#2c3a34',
    wallTint: '#1f2b26',
    accentHex: '#45b884',
    enemyPool: ['blight_weaver', 'shadow_stalker', 'bone_warden', 'crimson_ravager'],
  },
  obsidian: {
    id: 'obsidian',
    name: 'Обсидиановая Цитадель',
    subtitle: 'Чертоги из чёрного стекла и рунического золота',
    fogColor: 0x0e0b18,
    fogDensity: 0.026,
    bgColor: 0x0a0812,
    keyLightColor: 0xe6d3ff,
    keyLightIntensity: 1.65,
    hemiSky: 0x7168a8,
    hemiGround: 0x241c30,
    hemiIntensity: 0.82,
    accentColor: 0x9b72f2,
    torchColor: 0xb282ff,
    floorTint: '#2e2b3d',
    wallTint: '#1e1b2a',
    accentHex: '#a985f5',
    enemyPool: ['ash_cultist', 'blight_weaver', 'crimson_ravager', 'bone_warden'],
  },
};

export const BIOME_ORDER: BiomeId[] = ['crypt', 'crimson', 'blight', 'obsidian'];

export function getBiomeForFloor(floorNumber: number): BiomeId {
  return BIOME_ORDER[(floorNumber - 1) % BIOME_ORDER.length];
}

export interface EnemyTemplate {
  archetype: EnemyArchetypeId;
  name: string;
  policy: EnemyPolicy;
  baseHp: number;
  baseDamage: number;
  baseArmor: number;
  baseSpeed: number;
  range: number;
  xp: number;
  gold: number;
  isBoss?: boolean;
  description: string;
}

export const ENEMY_TEMPLATES: Record<EnemyArchetypeId, EnemyTemplate> = {
  bone_warden: {
    archetype: 'bone_warden',
    name: 'Костяной Страж',
    policy: 'shielded',
    baseHp: 46,
    baseDamage: 10,
    baseArmor: 5,
    baseSpeed: 10,
    range: 1,
    xp: 28,
    gold: 16,
    description: 'Прикрывается башенным щитом и теснит в ближнем бою.',
  },
  shadow_stalker: {
    archetype: 'shadow_stalker',
    name: 'Теневой Ловчий',
    policy: 'flanker',
    baseHp: 32,
    baseDamage: 9,
    baseArmor: 2,
    baseSpeed: 17,
    range: 1,
    xp: 30,
    gold: 18,
    description: 'Стремительный убийца: ходит часто и накладывает кровотечение.',
  },
  ash_cultist: {
    archetype: 'ash_cultist',
    name: 'Пепельный Культист',
    policy: 'kiter',
    baseHp: 34,
    baseDamage: 11,
    baseArmor: 2,
    baseSpeed: 12,
    range: 4,
    xp: 32,
    gold: 20,
    description: 'Держит дистанцию и бьёт сгустками пепельного пламени.',
  },
  crimson_ravager: {
    archetype: 'crimson_ravager',
    name: 'Багровый Берсерк',
    policy: 'charger',
    baseHp: 64,
    baseDamage: 17,
    baseArmor: 4,
    baseSpeed: 8,
    range: 1,
    xp: 42,
    gold: 26,
    description: 'Медлителен, но замахивается сокрушительным ударом по области.',
  },
  blight_weaver: {
    archetype: 'blight_weaver',
    name: 'Чумной Ткач',
    policy: 'weaver',
    baseHp: 44,
    baseDamage: 12,
    baseArmor: 3,
    baseSpeed: 13,
    range: 3,
    xp: 38,
    gold: 24,
    description: 'Травит скверной и вытягивает жизненную силу издалека.',
  },
  ashen_sovereign: {
    archetype: 'ashen_sovereign',
    name: 'Владыка Праха',
    policy: 'boss',
    baseHp: 115,
    baseDamage: 19,
    baseArmor: 7,
    baseSpeed: 11,
    range: 2,
    xp: 110,
    gold: 75,
    isBoss: true,
    description: 'Хранитель портала. Чередует мощный разлом земли и рунические залпы.',
  },
};

export const RARITY_META: Record<
  Rarity,
  { label: string; color: string; border: string; bg: string; mult: number; hex: number }
> = {
  common: {
    label: 'Обычный',
    color: '#c7c2b8',
    border: 'rgba(199, 194, 184, 0.35)',
    bg: 'rgba(199, 194, 184, 0.08)',
    mult: 1.0,
    hex: 0xc7c2b8,
  },
  uncommon: {
    label: 'Необычный',
    color: '#5ec78c',
    border: 'rgba(94, 199, 140, 0.42)',
    bg: 'rgba(94, 199, 140, 0.1)',
    mult: 1.25,
    hex: 0x5ec78c,
  },
  rare: {
    label: 'Редкий',
    color: '#5ca7f2',
    border: 'rgba(92, 167, 242, 0.46)',
    bg: 'rgba(92, 167, 242, 0.11)',
    mult: 1.55,
    hex: 0x5ca7f2,
  },
  epic: {
    label: 'Эпический',
    color: '#b47bf5',
    border: 'rgba(180, 123, 245, 0.5)',
    bg: 'rgba(180, 123, 245, 0.12)',
    mult: 1.9,
    hex: 0xb47bf5,
  },
  legendary: {
    label: 'Легендарный',
    color: '#f0b254',
    border: 'rgba(240, 178, 84, 0.6)',
    bg: 'rgba(240, 178, 84, 0.14)',
    mult: 2.35,
    hex: 0xf0b254,
  },
};

export const MATERIALS_META: Record<
  MaterialId,
  { name: string; color: string; desc: string }
> = {
  ash_iron: {
    name: 'Пепельная сталь',
    color: '#b8bec7',
    desc: 'Закалённый сплав из древних оружейных.',
  },
  rune_shard: {
    name: 'Осколок руны',
    color: '#6bb7f5',
    desc: 'Хранит искру забытых заклинаний.',
  },
  blood_ember: {
    name: 'Кровавый уголь',
    color: '#e86854',
    desc: 'Неугасимый жар из багровых глубин.',
  },
  void_crystal: {
    name: 'Кристалл Бездны',
    color: '#b985f7',
    desc: 'Редкий катализатор для артефактов.',
  },
  soul_essence: {
    name: 'Эссенция душ',
    color: '#5be0a4',
    desc: 'Выпадает из элитных врагов и тайников.',
  },
  ancient_bone: {
    name: 'Древняя кость',
    color: '#dfd2b5',
    desc: 'Прочный материал для рукоятей и амулетов.',
  },
};

export const WEAPON_ARCHETYPES: Record<
  WeaponKind,
  { name: string; range: number; dmgMult: number; speedMod: number; critMod: number }
> = {
  sword: {
    name: 'Меч',
    range: 1,
    dmgMult: 1.0,
    speedMod: 1,
    critMod: 5,
  },
  greatsword: {
    name: 'Двуручник',
    range: 1,
    dmgMult: 1.35,
    speedMod: -2,
    critMod: 8,
  },
  axe: {
    name: 'Секира',
    range: 1,
    dmgMult: 1.28,
    speedMod: -1,
    critMod: 12,
  },
  daggers: {
    name: 'Парные клинки',
    range: 1,
    dmgMult: 0.85,
    speedMod: 5,
    critMod: 18,
  },
  staff: {
    name: 'Посох',
    range: 4,
    dmgMult: 0.95,
    speedMod: 0,
    critMod: 10,
  },
};

export const ARTIFACT_PASSIVES: Record<
  ArtifactPassiveId,
  { name: string; desc: string }
> = {
  ember_aura: {
    name: 'Сердце Пепла',
    desc: 'Обжигает всех врагов в радиусе 1 клетки в начале вашего хода (+6 урона).',
  },
  abyss_eye: {
    name: 'Око Бездны',
    desc: 'Обнаруживает скрытые стены на +4 клетки дальше и даёт +12% шанса крита.',
  },
  shadow_hourglass: {
    name: 'Часы Теней',
    desc: '+5 к Скорости и +20% стартовой инициативы в каждом бою.',
  },
  fallen_crown: {
    name: 'Корона Падших',
    desc: '+12% вампиризма и восстановление +10 ОЗ за каждого поверженного врага.',
  },
  runic_aegis: {
    name: 'Рунический Эгид',
    desc: 'В начале боя даёт магический барьер прочностью 22 ОЗ.',
  },
};

export const SKILL_TREE: SkillNodeDef[] = [
  // Путь Клинка (Blade)
  {
    id: 'blood_cleave',
    name: 'Рассечение',
    branch: 'blade',
    maxRank: 3,
    isActive: true,
    mpCost: 14,
    apCost: 1,
    cooldown: 2,
    range: 1,
    shortDesc: 'Мощный удар с пробитием брони',
    detailDesc: 'Наносит 150% / 180% / 215% урона цели и соседним врагам, игнорируя 50% брони.',
  },
  {
    id: 'iron_skin',
    name: 'Стальная кожа',
    branch: 'blade',
    maxRank: 3,
    requires: 'blood_cleave',
    isActive: false,
    shortDesc: '+3 брони и +18 макс. ОЗ за ранг',
    detailDesc: 'Укрепляет стойкость героя, повышая броню и максимальный запас здоровья.',
  },
  {
    id: 'relentless_edge',
    name: 'Неудержимый натиск',
    branch: 'blade',
    maxRank: 3,
    requires: 'iron_skin',
    isActive: false,
    shortDesc: '+12% урона и +5% крита за ранг',
    detailDesc: 'Увеличивает физический урон и шанс критического попадания.',
  },
  {
    id: 'steel_whirl',
    name: 'Вихрь стали',
    branch: 'blade',
    maxRank: 1,
    requires: 'relentless_edge',
    isActive: true,
    mpCost: 22,
    apCost: 1,
    cooldown: 3,
    range: 1,
    shortDesc: 'Круговой удар по всем вокруг',
    detailDesc: 'Поражает всех противников вокруг героя на 190% урона и сбивает их щит.',
  },

  // Путь Тени (Shadow)
  {
    id: 'shadow_step',
    name: 'Теневой шаг',
    branch: 'shadow',
    maxRank: 3,
    isActive: true,
    mpCost: 12,
    apCost: 1,
    cooldown: 2,
    range: 4,
    shortDesc: 'Рывок сквозь тень с крит. ударом',
    detailDesc: 'Мгновенно переносит к врагу или на клетку (до 4 кл.). Если рядом враг — удар на 135%/160%/190% урона.',
  },
  {
    id: 'swift_pulse',
    name: 'Стремительность',
    branch: 'shadow',
    maxRank: 3,
    requires: 'shadow_step',
    isActive: false,
    shortDesc: '+3 к Скорости за ранг',
    detailDesc: 'Значительно ускоряет шкалу инициативы, позволяя ходить чаще врагов.',
  },
  {
    id: 'venom_blade',
    name: 'Отравленное лезвие',
    branch: 'shadow',
    maxRank: 3,
    requires: 'swift_pulse',
    isActive: false,
    shortDesc: 'Атаки накладывают яд/кровотечение',
    detailDesc: 'Каждый удар отравляет цель на 2/3/4 хода, нанося периодический урон.',
  },
  {
    id: 'seeker_sense',
    name: 'Чутьё Искателя',
    branch: 'shadow',
    maxRank: 2,
    requires: 'venom_blade',
    isActive: false,
    shortDesc: 'Подсвечивает тайники и усиливает лут',
    detailDesc: 'Скрытые стены начинают светиться с большего расстояния, а шанс редкого лута растёт.',
  },

  // Путь Пепла (Ash / Arcane)
  {
    id: 'ash_nova',
    name: 'Вспышка Пепла',
    branch: 'ash',
    maxRank: 3,
    isActive: true,
    mpCost: 16,
    apCost: 1,
    cooldown: 2,
    range: 5,
    shortDesc: 'Дальнобойный огненный взрыв',
    detailDesc: 'Запускает пепельную сферу на дистанцию до 5 клеток, поражая цель и врагов рядом.',
  },
  {
    id: 'aether_well',
    name: 'Источник эфира',
    branch: 'ash',
    maxRank: 3,
    requires: 'ash_nova',
    isActive: false,
    shortDesc: '+18 маны и +6 силы чар за ранг',
    detailDesc: 'Увеличивает запас маны, её регенерацию в ход и урон заклинаний.',
  },
  {
    id: 'soul_reap',
    name: 'Кровавая жатва',
    branch: 'ash',
    maxRank: 3,
    requires: 'aether_well',
    isActive: false,
    shortDesc: '+6% вампиризма и мана за убийство',
    detailDesc: 'Восстанавливает здоровье от нанесённого урона и возвращает 8 маны за убийство.',
  },
  {
    id: 'void_ward',
    name: 'Щит Бездны',
    branch: 'ash',
    maxRank: 1,
    requires: 'soul_reap',
    isActive: true,
    mpCost: 20,
    apCost: 1,
    cooldown: 3,
    range: 0,
    shortDesc: 'Мощный барьер и исцеление',
    detailDesc: 'Окутывает героя барьером на 38 ОЗ и восстанавливает 22 ОЗ.',
  },
];

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'craft_runic_sword',
    name: 'Рунический клинок Пепла',
    category: 'weapon',
    weaponKind: 'sword',
    guaranteedRarity: 'rare',
    goldCost: 35,
    materials: { ash_iron: 3, rune_shard: 2 },
    description: 'Сбалансированный длинный меч с выгравированными рунами огня.',
  },
  {
    id: 'craft_crimson_axe',
    name: 'Секира Багрового Заката',
    category: 'weapon',
    weaponKind: 'axe',
    guaranteedRarity: 'epic',
    goldCost: 60,
    materials: { ash_iron: 4, blood_ember: 3, ancient_bone: 2 },
    description: 'Тяжёлая двулезвийная секира с высоким критическим уроном.',
  },
  {
    id: 'craft_shadow_daggers',
    name: 'Клинки Ночного Шёпота',
    category: 'weapon',
    weaponKind: 'daggers',
    guaranteedRarity: 'epic',
    goldCost: 55,
    materials: { ash_iron: 3, soul_essence: 2, rune_shard: 2 },
    description: 'Сверхбыстрые парные кинжалы, резко повышающие скорость хода.',
  },
  {
    id: 'craft_abyss_greatsword',
    name: 'Двуручник Забытого Короля',
    category: 'weapon',
    weaponKind: 'greatsword',
    guaranteedRarity: 'legendary',
    goldCost: 95,
    materials: { ash_iron: 5, blood_ember: 3, void_crystal: 2, soul_essence: 2 },
    description: 'Колоссальный легендарный меч из чёрной стали и кристаллов Бездны.',
  },
  {
    id: 'craft_ember_staff',
    name: 'Посох Тлеющей Бездны',
    category: 'weapon',
    weaponKind: 'staff',
    guaranteedRarity: 'epic',
    goldCost: 60,
    materials: { ancient_bone: 3, rune_shard: 3, void_crystal: 1 },
    description: 'Дальнобойный магический посох, усиливающий силу чар и ману.',
  },
  // Rare Magical Artifacts
  {
    id: 'art_ember_aura',
    name: 'Артефакт: Сердце Пепла',
    category: 'artifact',
    artifactPassive: 'ember_aura',
    guaranteedRarity: 'epic',
    goldCost: 70,
    materials: { blood_ember: 3, rune_shard: 2, soul_essence: 1 },
    description: ARTIFACT_PASSIVES.ember_aura.desc,
  },
  {
    id: 'art_abyss_eye',
    name: 'Артефакт: Око Бездны',
    category: 'artifact',
    artifactPassive: 'abyss_eye',
    guaranteedRarity: 'rare',
    goldCost: 55,
    materials: { rune_shard: 3, void_crystal: 1, ancient_bone: 2 },
    description: ARTIFACT_PASSIVES.abyss_eye.desc,
  },
  {
    id: 'art_shadow_hourglass',
    name: 'Артефакт: Часы Теней',
    category: 'artifact',
    artifactPassive: 'shadow_hourglass',
    guaranteedRarity: 'legendary',
    goldCost: 90,
    materials: { void_crystal: 2, soul_essence: 3, rune_shard: 2 },
    description: ARTIFACT_PASSIVES.shadow_hourglass.desc,
  },
  {
    id: 'art_fallen_crown',
    name: 'Артефакт: Корона Падших',
    category: 'artifact',
    artifactPassive: 'fallen_crown',
    guaranteedRarity: 'legendary',
    goldCost: 95,
    materials: { blood_ember: 3, soul_essence: 3, ancient_bone: 3 },
    description: ARTIFACT_PASSIVES.fallen_crown.desc,
  },
  {
    id: 'art_runic_aegis',
    name: 'Артефакт: Рунический Эгид',
    category: 'artifact',
    artifactPassive: 'runic_aegis',
    guaranteedRarity: 'epic',
    goldCost: 65,
    materials: { ash_iron: 4, rune_shard: 3, void_crystal: 1 },
    description: ARTIFACT_PASSIVES.runic_aegis.desc,
  },
];

export const SLOT_LABELS: Record<string, string> = {
  weapon: 'Оружие',
  armor: 'Доспех',
  helm: 'Шлем',
  ring: 'Кольцо',
  artifact: 'Артефакт',
};

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  shortDesc: string;
  color: string;
  hpMult: number;
  dmgMult: number;
  armorMult: number;
  speedBonus: number;
  armorPen: number; // fraction of hero armor ignored by enemies (0..0.5)
  eliteChance: number;
  eliteStartFloor: number;
  extraEnemies: number;
  curseStartFloor: number;
  descentHealRatio: number;
  rewardMult: number;
  lootLuck: number;
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['normal', 'hard', 'nightmare', 'abyss'];

export const DIFFICULTIES: Record<DifficultyId, DifficultyDef> = {
  normal: {
    id: 'normal',
    name: 'Путник',
    shortDesc: 'Классический баланс с нарастающей глубиной и элитами со 2-го этажа.',
    color: '#c7c2b8',
    hpMult: 1.0,
    dmgMult: 1.0,
    armorMult: 1.0,
    speedBonus: 0,
    armorPen: 0,
    eliteChance: 0.18,
    eliteStartFloor: 2,
    extraEnemies: 0,
    curseStartFloor: 2,
    descentHealRatio: 0.24,
    rewardMult: 1.0,
    lootLuck: 0,
  },
  hard: {
    id: 'hard',
    name: 'Ветеран',
    shortDesc: 'Враги на 35% прочнее и сильнее, быстрее ходят, элиты с 1-го этажа. +25% наград.',
    color: '#e6b15c',
    hpMult: 1.35,
    dmgMult: 1.3,
    armorMult: 1.25,
    speedBonus: 2,
    armorPen: 0.12,
    eliteChance: 0.34,
    eliteStartFloor: 1,
    extraEnemies: 1,
    curseStartFloor: 2,
    descentHealRatio: 0.16,
    rewardMult: 1.25,
    lootLuck: 0.35,
  },
  nightmare: {
    id: 'nightmare',
    name: 'Кошмар',
    shortDesc: 'Жёсткие враги (+85% ОЗ, +65% урона), пробитие 22% брони, проклятия с 1-го этажа. +55% наград.',
    color: '#e36754',
    hpMult: 1.85,
    dmgMult: 1.65,
    armorMult: 1.55,
    speedBonus: 4,
    armorPen: 0.22,
    eliteChance: 0.5,
    eliteStartFloor: 1,
    extraEnemies: 2,
    curseStartFloor: 1,
    descentHealRatio: 0.1,
    rewardMult: 1.55,
    lootLuck: 0.75,
  },
  abyss: {
    id: 'abyss',
    name: 'Бездна',
    shortDesc: 'Экстремальное испытание (+155% ОЗ, +110% урона, +6 скорости, 35% пробития). ×2 наград и редкий лут.',
    color: '#c084fc',
    hpMult: 2.55,
    dmgMult: 2.1,
    armorMult: 1.9,
    speedBonus: 6,
    armorPen: 0.35,
    eliteChance: 0.7,
    eliteStartFloor: 1,
    extraEnemies: 3,
    curseStartFloor: 1,
    descentHealRatio: 0.06,
    rewardMult: 2.0,
    lootLuck: 1.25,
  },
};

export interface EnemyAffixDef {
  id: EnemyAffixId;
  prefix: string;
  desc: string;
  hex: number;
  color: string;
}

export const ENEMY_AFFIXES: Record<EnemyAffixId, EnemyAffixDef> = {
  berserk: {
    id: 'berserk',
    prefix: 'Яростный',
    desc: 'При ОЗ ниже 50% наносит +45% урона и ускоряется.',
    hex: 0xe84838,
    color: '#f26d5b',
  },
  vampiric: {
    id: 'vampiric',
    prefix: 'Кровожадный',
    desc: 'Исцеляется на 50% от нанесённого урона.',
    hex: 0xd9366a,
    color: '#f06595',
  },
  thorns: {
    id: 'thorns',
    prefix: 'Шипастый',
    desc: 'Отражает 22% урона ближнего боя обратно в героя.',
    hex: 0xd49c38,
    color: '#f0be67',
  },
  armored: {
    id: 'armored',
    prefix: 'Панцирный',
    desc: 'Повышенная броня и регулярное поднятие щита.',
    hex: 0x6ea6db,
    color: '#88bef2',
  },
  swift: {
    id: 'swift',
    prefix: 'Стремительный',
    desc: '+5 к Скорости и стремительный первый ход.',
    hex: 0x4ad4c4,
    color: '#6ce3d5',
  },
  venomous: {
    id: 'venomous',
    prefix: 'Ядовитый',
    desc: 'Пробивает 35% брони и выжигает ману при ударе.',
    hex: 0x52cc7a,
    color: '#6ee095',
  },
};

export const ENEMY_AFFIX_LIST: EnemyAffixId[] = [
  'berserk',
  'vampiric',
  'thorns',
  'armored',
  'swift',
  'venomous',
];

export interface FloorCurseDef {
  id: FloorCurseId;
  name: string;
  shortDesc: string;
  color: string;
}

export const FLOOR_CURSES: Record<FloorCurseId, FloorCurseDef> = {
  blood_moon: {
    id: 'blood_moon',
    name: 'Кровавая луна',
    shortDesc: 'Враги наносят +20% урона, но дают +25% золота и опыта.',
    color: '#e8685a',
  },
  iron_oath: {
    id: 'iron_oath',
    name: 'Железная клятва',
    shortDesc: 'Враги на этаже получают +30% брони и +15% ОЗ.',
    color: '#8ab4e0',
  },
  haste_rift: {
    id: 'haste_rift',
    name: 'Разлом ускорения',
    shortDesc: 'Все враги на этаже получают +3 к Скорости.',
    color: '#6ad9cc',
  },
  cursed_miasma: {
    id: 'cursed_miasma',
    name: 'Проклятые миазмы',
    shortDesc: 'Исцеление слабее на 25%, но сундуки чаще содержат редкий лут.',
    color: '#b685f7',
  },
};

export const FLOOR_CURSE_LIST: FloorCurseId[] = [
  'blood_moon',
  'iron_oath',
  'haste_rift',
  'cursed_miasma',
];

