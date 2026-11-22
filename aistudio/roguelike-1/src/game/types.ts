export type AppPhase = 'title' | 'playing' | 'paused' | 'gameover';

export type DifficultyId = 'normal' | 'hard' | 'nightmare' | 'abyss';

export type EnemyAffixId =
  | 'berserk'
  | 'vampiric'
  | 'thorns'
  | 'armored'
  | 'swift'
  | 'venomous';

export type FloorCurseId =
  | 'blood_moon'
  | 'iron_oath'
  | 'haste_rift'
  | 'cursed_miasma';

export type BiomeId = 'crypt' | 'crimson' | 'blight' | 'obsidian';

export type TileType =
  | 'void'
  | 'wall'
  | 'floor'
  | 'secret_wall'
  | 'secret_floor'
  | 'portal'
  | 'forge'
  | 'pillar'
  | 'hazard';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type EquipSlot = 'weapon' | 'armor' | 'helm' | 'ring' | 'artifact';

export type WeaponKind = 'sword' | 'greatsword' | 'axe' | 'daggers' | 'staff';

export type MaterialId =
  | 'ash_iron'
  | 'rune_shard'
  | 'blood_ember'
  | 'void_crystal'
  | 'soul_essence'
  | 'ancient_bone';

export interface ItemStats {
  damage?: number;
  armor?: number;
  maxHp?: number;
  maxMp?: number;
  speed?: number;
  critChance?: number; // percentage 0..100
  lifesteal?: number; // percentage 0..100
  spellPower?: number;
}

export interface Item {
  id: string;
  name: string;
  slot: EquipSlot;
  weaponKind?: WeaponKind;
  range?: number; // 1 = melee, 2 = polearm/cleave, 4 = staff
  rarity: Rarity;
  level: number;
  upgradeLevel: number;
  stats: ItemStats;
  affixes: string[];
  passiveId?: ArtifactPassiveId;
  passiveDesc?: string;
  value: number; // gold / soul value
}

export type ArtifactPassiveId =
  | 'ember_aura'
  | 'abyss_eye'
  | 'shadow_hourglass'
  | 'fallen_crown'
  | 'runic_aegis';

export interface GroundLoot {
  id: string;
  x: number;
  z: number;
  kind: 'item' | 'chest' | 'relic_chest' | 'material' | 'potion';
  item?: Item;
  materials?: Partial<Record<MaterialId, number>>;
  gold?: number;
  opened: boolean;
}

export interface ClueStele {
  id: string;
  x: number;
  z: number;
  title: string;
  text: string;
  discovered: boolean;
  pointsToSecretId: string;
}

export interface SecretSpot {
  id: string;
  wallX: number;
  wallZ: number;
  vaultX: number;
  vaultZ: number;
  landmarkName: string;
  directionRu: string;
  revealed: boolean;
}

export interface Room {
  id: number;
  x: number;
  z: number;
  w: number;
  h: number;
  cx: number;
  cz: number;
  kind: 'spawn' | 'normal' | 'forge' | 'portal' | 'secret';
}

export interface PropPlacement {
  id: string;
  kind: 'brazier' | 'pillar' | 'urn' | 'tree' | 'crystal' | 'bones' | 'arch';
  x: number;
  z: number;
  rotY: number;
  scale: number;
}

export type EnemyArchetypeId =
  | 'bone_warden'
  | 'shadow_stalker'
  | 'ash_cultist'
  | 'crimson_ravager'
  | 'blight_weaver'
  | 'ashen_sovereign';

export type EnemyPolicy =
  | 'shielded'
  | 'flanker'
  | 'kiter'
  | 'charger'
  | 'weaver'
  | 'boss';

export interface Enemy {
  id: string;
  archetype: EnemyArchetypeId;
  name: string;
  policy: EnemyPolicy;
  x: number;
  z: number;
  facing: number;
  hp: number;
  maxHp: number;
  damage: number;
  armor: number;
  speed: number;
  range: number;
  gauge: number; // 0..100 for speed-based turn order
  alerted: boolean;
  isBoss: boolean;
  isElite?: boolean;
  affix?: EnemyAffixId;
  shielded: boolean;
  bleedTurns: number;
  poisonTurns: number;
  telegraphing?: {
    kind: 'heavy_cleave' | 'arcane_nova' | 'boss_slam';
    targetX: number;
    targetZ: number;
    radius: number;
  };
  alive: boolean;
  xpReward: number;
  goldReward: number;
}

export type SkillBranch = 'blade' | 'shadow' | 'ash';

export type SkillId =
  | 'blood_cleave'
  | 'iron_skin'
  | 'relentless_edge'
  | 'steel_whirl'
  | 'shadow_step'
  | 'swift_pulse'
  | 'venom_blade'
  | 'seeker_sense'
  | 'ash_nova'
  | 'aether_well'
  | 'soul_reap'
  | 'void_ward';

export interface SkillNodeDef {
  id: SkillId;
  name: string;
  branch: SkillBranch;
  maxRank: number;
  requires?: SkillId;
  isActive: boolean;
  mpCost?: number;
  apCost?: number;
  cooldown?: number;
  range?: number;
  shortDesc: string;
  detailDesc: string;
}

export interface PlayerState {
  x: number;
  z: number;
  facing: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  ward: number; // temporary arcane shield
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  gold: number;
  potions: number;
  ap: number;
  maxAp: number;
  gauge: number; // 0..100 initiative gauge
  defending: boolean;
  equipment: Record<EquipSlot, Item | null>;
  inventory: Item[];
  materials: Record<MaterialId, number>;
  skills: Partial<Record<SkillId, number>>;
  cooldowns: Partial<Record<SkillId, number>>;
}

export interface DungeonFloor {
  floorNumber: number;
  seed: number;
  biome: BiomeId;
  curse: FloorCurseId | null;
  width: number;
  height: number;
  tiles: TileType[][];
  explored: boolean[][];
  rooms: Room[];
  spawn: { x: number; z: number };
  portal: { x: number; z: number };
  forge: { x: number; z: number } | null;
  secrets: SecretSpot[];
  clues: ClueStele[];
  props: PropPlacement[];
  enemies: Enemy[];
  loot: GroundLoot[];
}

export interface CombatEvent {
  id: number;
  kind:
    | 'damage'
    | 'crit'
    | 'heal'
    | 'miss'
    | 'block'
    | 'slash'
    | 'fire'
    | 'shadow'
    | 'poison'
    | 'secret'
    | 'levelup'
    | 'loot'
    | 'info';
  x: number;
  z: number;
  text: string;
  fromX?: number;
  fromZ?: number;
  isPlayer?: boolean;
  targetId?: string;
}

export interface TurnOrderEntry {
  id: string;
  name: string;
  isPlayer: boolean;
  speed: number;
  archetype?: EnemyArchetypeId;
  isBoss?: boolean;
  isCurrent: boolean;
}

export interface CombatLogLine {
  id: number;
  text: string;
  tone: 'neutral' | 'damage' | 'loot' | 'secret' | 'heal' | 'boss';
}

export interface GameState {
  difficulty: DifficultyId;
  floor: DungeonFloor;
  player: PlayerState;
  inCombat: boolean;
  activeActorId: string; // 'player' or enemy.id
  turnNumber: number;
  kills: number;
  secretsFound: number;
  itemsCrafted: number;
  log: CombatLogLine[];
  nextEventId: number;
  pendingEvents: CombatEvent[];
  selectedSkill: SkillId | null;
}

export interface MetaProgress {
  bestFloor: number;
  totalKills: number;
  totalSecrets: number;
  totalCrafted: number;
  runsPlayed: number;
}

export interface SavePayload {
  version: number;
  savedAt: number;
  state: Omit<GameState, 'pendingEvents' | 'selectedSkill'>;
}

export interface CraftRecipe {
  id: string;
  name: string;
  category: 'weapon' | 'artifact';
  weaponKind?: WeaponKind;
  artifactPassive?: ArtifactPassiveId;
  guaranteedRarity: Rarity;
  goldCost: number;
  materials: Partial<Record<MaterialId, number>>;
  description: string;
}

export interface ComputedPlayerStats {
  maxHp: number;
  maxMp: number;
  damage: number;
  armor: number;
  speed: number;
  critChance: number;
  lifesteal: number;
  spellPower: number;
  attackRange: number;
  secretSenseRadius: number;
}
