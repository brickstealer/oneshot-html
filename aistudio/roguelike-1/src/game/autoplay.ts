import { CRAFT_RECIPES, RARITY_META, SKILL_TREE, WEAPON_ARCHETYPES } from './data';
import {
  chebyshev,
  findPath,
  hasLineOfSight,
  isTileWalkable,
  manhattan,
} from './dungeon';
import { canCraftRecipe, computePlayerStats, getUpgradeCost } from './loot';
import {
  attackEnemy,
  canUnlockSkill,
  castPlayerSkill,
  collectLootAt,
  craftItemAction,
  defendAndEndTurn,
  drinkPotion,
  equipItemFromBag,
  getAlertedEnemies,
  getEnemyAt,
  interactNearby,
  isNearRunicForge,
  revealSecretAt,
  salvageItemFromBag,
  stepPlayer,
  unlockSkillNode,
  upgradeSlotAction,
} from './combat';
import {
  ArtifactPassiveId,
  CraftRecipe,
  DungeonFloor,
  Enemy,
  EquipSlot,
  GameState,
  Item,
  Rarity,
  SkillId,
} from './types';

export interface AutoplayStepResult {
  acted: boolean;
  action:
    | 'wait'
    | 'upgrade_skill'
    | 'equip'
    | 'salvage'
    | 'craft'
    | 'upgrade_gear'
    | 'potion'
    | 'dodge'
    | 'skill'
    | 'attack'
    | 'defend'
    | 'reveal_secret'
    | 'read_clue'
    | 'loot'
    | 'descend'
    | 'move';
  sound?:
    | 'step'
    | 'slash'
    | 'heavy'
    | 'fire'
    | 'shadow'
    | 'potion'
    | 'block'
    | 'loot'
    | 'secret'
    | 'craft'
    | 'levelup'
    | 'portal';
  descended?: boolean;
}

const RARITY_RANK: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

const ARTIFACT_VALUE_BONUS: Record<ArtifactPassiveId, number> = {
  fallen_crown: 46,
  shadow_hourglass: 44,
  runic_aegis: 42,
  ember_aura: 36,
  abyss_eye: 28,
};

/**
 * Optimal skill build order balancing survival, speed initiative dominance,
 * AoE clear, lifesteal sustain, and secret detection.
 */
const SKILL_PRIORITY: { id: SkillId; targetRank: number }[] = [
  { id: 'iron_skin', targetRank: 2 },
  { id: 'shadow_step', targetRank: 1 },
  { id: 'swift_pulse', targetRank: 2 },
  { id: 'relentless_edge', targetRank: 2 },
  { id: 'steel_whirl', targetRank: 1 },
  { id: 'aether_well', targetRank: 1 },
  { id: 'soul_reap', targetRank: 2 },
  { id: 'void_ward', targetRank: 1 },
  { id: 'swift_pulse', targetRank: 3 },
  { id: 'relentless_edge', targetRank: 3 },
  { id: 'venom_blade', targetRank: 2 },
  { id: 'seeker_sense', targetRank: 1 },
  { id: 'iron_skin', targetRank: 3 },
  { id: 'soul_reap', targetRank: 3 },
  { id: 'blood_cleave', targetRank: 3 },
  { id: 'ash_nova', targetRank: 3 },
  { id: 'aether_well', targetRank: 3 },
  { id: 'shadow_step', targetRank: 3 },
  { id: 'venom_blade', targetRank: 3 },
  { id: 'seeker_sense', targetRank: 2 },
];

/**
 * Scores an item's real combat power accounting for upgrade scaling,
 * speed initiative value, lifesteal, range, and artifact passives.
 */
export function scoreItem(item: Item | null): number {
  if (!item) return 0;
  const upg = 1 + item.upgradeLevel * 0.18;
  let score = 0;
  score += (item.stats.damage ?? 0) * upg * 3.5;
  score += (item.stats.armor ?? 0) * upg * 4.2;
  score += (item.stats.maxHp ?? 0) * upg * 0.55;
  score += (item.stats.maxMp ?? 0) * upg * 0.25;
  score += (item.stats.spellPower ?? 0) * upg * 1.45;
  score += (item.stats.speed ?? 0) * 5.4;
  score += (item.stats.critChance ?? 0) * 1.35;
  score += (item.stats.lifesteal ?? 0) * 2.8;
  if (item.slot === 'weapon' && (item.range ?? 1) >= 4) {
    score += 10;
  }
  if (item.passiveId) {
    score += ARTIFACT_VALUE_BONUS[item.passiveId] ?? 25;
  }
  score += RARITY_RANK[item.rarity] * 4;
  return score;
}

/**
 * Estimates expected combat score of a crafting recipe to decide whether
 * crafting it will meaningfully upgrade the hero's current slot.
 */
function estimateRecipeScore(
  recipe: CraftRecipe,
  effectiveLevel: number,
  atForge: boolean
): number {
  const rarityMult = RARITY_META[recipe.guaranteedRarity].mult;
  const floorScale = 1 + (effectiveLevel - 1) * 0.24;
  const totalScale = rarityMult * floorScale;
  const upg = atForge ? 1.18 : 1.0;

  if (recipe.category === 'artifact') {
    let score = 0;
    score += 5 * totalScale * upg * 1.45;
    score += 12 * totalScale * upg * 0.55;
    if (recipe.artifactPassive) {
      score += ARTIFACT_VALUE_BONUS[recipe.artifactPassive] ?? 25;
      if (recipe.artifactPassive === 'shadow_hourglass') score += 5 * 5.4;
      if (recipe.artifactPassive === 'abyss_eye') score += 12 * 1.35;
      if (recipe.artifactPassive === 'fallen_crown') score += 12 * 2.8;
      if (recipe.artifactPassive === 'runic_aegis') score += 3 * rarityMult * upg * 4.2;
      if (recipe.artifactPassive === 'ember_aura') score += 4 * totalScale * upg * 3.5;
    }
    score += RARITY_RANK[recipe.guaranteedRarity] * 14;
    return score;
  }

  const arch = WEAPON_ARCHETYPES[recipe.weaponKind ?? 'sword'];
  let score = 0;
  score += 9 * arch.dmgMult * totalScale * upg * 3.5;
  score += arch.speedMod * 5.4;
  score += arch.critMod * 1.35;
  if (recipe.weaponKind === 'staff') {
    score += 7 * totalScale * upg * 1.45 + 12 * totalScale * upg * 0.25 + 10;
  }
  score += RARITY_RANK[recipe.guaranteedRarity] * 12;
  return score;
}

/**
 * Picks the best affordable crafting recipe that meaningfully upgrades the hero.
 */
export function pickBestCraftRecipe(state: GameState, assumeForge = false): CraftRecipe | null {
  const { player, floor } = state;
  const atForge = assumeForge || isNearRunicForge(state);
  const effLevel = Math.max(floor.floorNumber, player.level);

  let best: { recipe: CraftRecipe; gain: number } | null = null;

  for (const recipe of CRAFT_RECIPES) {
    if (!canCraftRecipe(player, recipe)) continue;

    if (recipe.category === 'artifact') {
      const current = player.equipment.artifact;
      const currentScore = scoreItem(current);
      const expected = estimateRecipeScore(recipe, effLevel, atForge);
      const isBetterTier =
        !current ||
        RARITY_RANK[recipe.guaranteedRarity] > RARITY_RANK[current.rarity] ||
        (recipe.artifactPassive !== current.passiveId && expected > currentScore * 1.18);
      if (isBetterTier) {
        const gain = (current ? expected - currentScore : expected + 60);
        if (!best || gain > best.gain) {
          best = { recipe, gain };
        }
      }
    } else {
      const current = player.equipment.weapon;
      const currentScore = scoreItem(current);
      const expected = estimateRecipeScore(recipe, effLevel, atForge);
      // Avoid crafting sidegrades or re-crafting the same weapon at the same level
      if (
        !current ||
        (expected > currentScore * 1.15 &&
          (current.name !== recipe.name || effLevel >= current.level + 2))
      ) {
        const gain = expected - currentScore;
        if (!best || gain > best.gain) {
          best = { recipe, gain };
        }
      }
    }
  }

  return best ? best.recipe : null;
}

function chooseSkillToUnlock(state: GameState): SkillId | null {
  const { player } = state;
  if (player.skillPoints <= 0) return null;

  for (const pref of SKILL_PRIORITY) {
    const cur = player.skills[pref.id] ?? 0;
    if (cur < pref.targetRank && canUnlockSkill(player, pref.id)) {
      return pref.id;
    }
  }
  for (const node of SKILL_TREE) {
    if (canUnlockSkill(player, node.id)) return node.id;
  }
  return null;
}

function isSkillReady(state: GameState, skillId: SkillId): boolean {
  const rank = state.player.skills[skillId] ?? 0;
  if (rank <= 0) return false;
  const def = SKILL_TREE.find((s) => s.id === skillId);
  if (!def || !def.isActive) return false;
  if ((state.player.cooldowns[skillId] ?? 0) > 0) return false;
  if (state.player.mp < (def.mpCost ?? 12)) return false;
  return true;
}

function isInTelegraphDanger(state: GameState, x: number, z: number): boolean {
  for (const e of state.floor.enemies) {
    if (!e.alive || !e.telegraphing) continue;
    const tg = e.telegraphing;
    if (chebyshev(x, z, tg.targetX, tg.targetZ) <= tg.radius) {
      return true;
    }
  }
  return false;
}

function getBlockedEnemySet(state: GameState, exceptId?: string): Set<string> {
  const s = new Set<string>();
  for (const e of state.floor.enemies) {
    if (e.alive && e.id !== exceptId) {
      s.add(`${e.x},${e.z}`);
    }
  }
  return s;
}

function canStepTo(state: GameState, nx: number, nz: number): boolean {
  const { floor, player } = state;
  if (nx < 0 || nx >= floor.width || nz < 0 || nz >= floor.height) return false;
  if (!isTileWalkable(floor.tiles[nz][nx])) return false;
  if (getEnemyAt(state, nx, nz)) return false;
  const dx = nx - player.x;
  const dz = nz - player.z;
  // Avoid diagonal squeeze between solid walls
  if (dx !== 0 && dz !== 0) {
    if (!isTileWalkable(floor.tiles[player.z][nx]) && !isTileWalkable(floor.tiles[nz][player.x])) {
      return false;
    }
  }
  return true;
}

function findPathToAdjacent(
  floor: DungeonFloor,
  sx: number,
  sz: number,
  tx: number,
  tz: number,
  blocked: Set<string>,
  maxSteps = 48
): { x: number; z: number }[] {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let bestPath: { x: number; z: number }[] = [];
  for (const [dx, dz] of dirs) {
    const ax = tx + dx;
    const az = tz + dz;
    if (ax === sx && az === sz) return [];
    if (
      ax < 0 ||
      ax >= floor.width ||
      az < 0 ||
      az >= floor.height ||
      !isTileWalkable(floor.tiles[az][ax]) ||
      blocked.has(`${ax},${az}`)
    ) {
      continue;
    }
    const path = findPath(floor, sx, sz, ax, az, blocked, maxSteps);
    if (path.length > 0 && (bestPath.length === 0 || path.length < bestPath.length)) {
      bestPath = path;
    }
  }
  return bestPath;
}

function tryEquipOrSalvageInventory(state: GameState): AutoplayStepResult | null {
  const { player } = state;
  if (player.inventory.length === 0) return null;

  // 1. Always equip the highest-gain upgrade item across inventory first
  let bestUpgrade: { item: Item; gain: number } | null = null;
  for (const item of player.inventory) {
    const cur = player.equipment[item.slot];
    const gain = scoreItem(item) - scoreItem(cur);
    if (gain > 0.5 && (!bestUpgrade || gain > bestUpgrade.gain)) {
      bestUpgrade = { item, gain };
    }
  }
  if (bestUpgrade && equipItemFromBag(state, bestUpgrade.item.id)) {
    return { acted: true, action: 'equip', sound: 'loot' };
  }

  // 2. Otherwise salvage the weakest/first non-upgrade item into gold + materials
  const toSalvage = player.inventory[0];
  if (toSalvage && salvageItemFromBag(state, toSalvage.id)) {
    return { acted: true, action: 'salvage', sound: 'craft' };
  }
  return null;
}

function tryUpgradeEquipment(state: GameState): AutoplayStepResult | null {
  const { player } = state;
  // Don't starve materials if a better weapon/artifact recipe is ready to be forged
  if (pickBestCraftRecipe(state, true)) return null;

  const slotOrder: EquipSlot[] = ['weapon', 'armor', 'artifact', 'helm', 'ring'];
  for (const slot of slotOrder) {
    const item = player.equipment[slot];
    if (!item || item.upgradeLevel >= 5) continue;
    // Be selective on low-rarity early gear: only upgrade common weapon/armor to +1, uncommon to +2, rare+ up to +5
    const maxDesired =
      item.rarity === 'common'
        ? 1
        : item.rarity === 'uncommon'
        ? 2
        : item.rarity === 'rare'
        ? 3
        : 5;
    if (item.upgradeLevel >= maxDesired) continue;

    const cost = getUpgradeCost(item);
    if (
      player.gold >= cost.gold + 15 &&
      (player.materials.ash_iron ?? 0) >= cost.ash_iron &&
      (player.materials.rune_shard ?? 0) >= cost.rune_shard
    ) {
      if (upgradeSlotAction(state, slot)) {
        return { acted: true, action: 'upgrade_gear', sound: 'craft' };
      }
    }
  }
  return null;
}

function pickCombatTarget(state: GameState, candidates: Enemy[]): Enemy {
  const stats = computePlayerStats(state.player);
  const scored = candidates.map((e) => {
    const dist = chebyshev(state.player.x, state.player.z, e.x, e.z);
    const estDmg = Math.max(2, stats.damage - e.armor) * (e.shielded ? 0.55 : 1);
    const canKill = e.hp <= estDmg * 1.15 ? 100 : 0;
    const rangedPriority = e.policy === 'weaver' || e.policy === 'kiter' ? 28 : 0;
    const bossPriority = e.isBoss ? 18 : 0;
    const lowHpBonus = (1 - e.hp / Math.max(1, e.maxHp)) * 30;
    const score = canKill + rangedPriority + bossPriority + lowHpBonus - dist * 8;
    return { e, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].e;
}

function runCombatStep(state: GameState): AutoplayStepResult {
  const { player, floor } = state;
  const stats = computePlayerStats(player);
  const alerted = getAlertedEnemies(state);
  const allLiving = floor.enemies.filter((e) => e.alive);
  const threats = alerted.length > 0 ? alerted : allLiving;
  if (threats.length === 0) {
    return { acted: false, action: 'wait' };
  }

  const hpRatio = player.hp / Math.max(1, player.maxHp);
  const bossAlerted = threats.some((e) => e.isBoss);
  const adjacentEnemies = threats.filter((e) => chebyshev(player.x, player.z, e.x, e.z) <= 1);
  const inDanger = isInTelegraphDanger(state, player.x, player.z);

  // 1. Emergency Void Ward or Potion
  if (
    isSkillReady(state, 'void_ward') &&
    (hpRatio <= 0.58 || (player.ward <= 0 && (bossAlerted || adjacentEnemies.length >= 2 || inDanger)))
  ) {
    if (castPlayerSkill(state, 'void_ward')) {
      return { acted: true, action: 'skill', sound: 'potion' };
    }
  }
  if ((hpRatio <= 0.48 || player.hp <= 30) && player.potions > 0 && player.hp < player.maxHp) {
    if (drinkPotion(state)) {
      return { acted: true, action: 'potion', sound: 'potion' };
    }
  }

  // 2. Dodge enemy telegraphed heavy strikes (Boss Slam / Berserker Heavy Cleave)
  // Uses BFS up to player.ap steps so even a radius-1 slam centered on the hero is escaped cleanly!
  if (inDanger) {
    const stepDirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    const maxEscapeSteps = Math.max(1, player.ap);
    interface EscapeNode {
      x: number;
      z: number;
      steps: number;
      firstDx: number;
      firstDz: number;
    }
    const visited = new Set<string>([`${player.x},${player.z}`]);
    const queue: EscapeNode[] = [{ x: player.x, z: player.z, steps: 0, firstDx: 0, firstDz: 0 }];
    let bestEscape: { dx: number; dz: number; steps: number; score: number } | null = null;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.steps >= maxEscapeSteps) continue;
      for (const [dx, dz] of stepDirs) {
        const nx = cur.x + dx;
        const nz = cur.z + dz;
        const k = `${nx},${nz}`;
        if (visited.has(k)) continue;
        if (nx < 0 || nx >= floor.width || nz < 0 || nz >= floor.height) continue;
        if (!isTileWalkable(floor.tiles[nz][nx]) || getEnemyAt(state, nx, nz)) continue;
        if (dx !== 0 && dz !== 0) {
          if (!isTileWalkable(floor.tiles[cur.z][nx]) && !isTileWalkable(floor.tiles[nz][cur.x])) {
            continue;
          }
        }
        visited.add(k);
        const firstDx = cur.steps === 0 ? dx : cur.firstDx;
        const firstDz = cur.steps === 0 ? dz : cur.firstDz;
        const nextSteps = cur.steps + 1;

        if (!isInTelegraphDanger(state, nx, nz)) {
          const nearestDist = Math.min(...threats.map((e) => chebyshev(nx, nz, e.x, e.z)));
          const sc =
            (10 - nextSteps) * 40 +
            (nearestDist <= stats.attackRange ? 30 - nearestDist : 15 - nearestDist);
          if (!bestEscape || sc > bestEscape.score) {
            bestEscape = { dx: firstDx, dz: firstDz, steps: nextSteps, score: sc };
          }
        } else if (nextSteps < maxEscapeSteps) {
          queue.push({ x: nx, z: nz, steps: nextSteps, firstDx, firstDz });
        }
      }
    }

    if (bestEscape && stepPlayer(state, bestEscape.dx, bestEscape.dz)) {
      return { acted: true, action: 'dodge', sound: 'step' };
    }
    // Cornered or only 1 AP left inside a radius-1 blast -> escape via Shadow Step if ready
    if (isSkillReady(state, 'shadow_step')) {
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -4; dx <= 4; dx++) {
          const nx = player.x + dx;
          const nz = player.z + dz;
          if (
            (dx !== 0 || dz !== 0) &&
            nx >= 1 &&
            nx < floor.width - 1 &&
            nz >= 1 &&
            nz < floor.height - 1 &&
            isTileWalkable(floor.tiles[nz][nx]) &&
            !getEnemyAt(state, nx, nz) &&
            !isInTelegraphDanger(state, nx, nz)
          ) {
            if (castPlayerSkill(state, 'shadow_step', nx, nz)) {
              return { acted: true, action: 'dodge', sound: 'shadow' };
            }
          }
        }
      }
    }
    // Completely boxed in -> Defend for 35% mitigation
    if (defendAndEndTurn(state)) {
      return { acted: true, action: 'defend', sound: 'block' };
    }
  }

  // 3. Offensive Active Skills
  // 3a. Steel Whirl: shreds shields and hits all adjacent enemies for 190% crit
  if (
    isSkillReady(state, 'steel_whirl') &&
    adjacentEnemies.length > 0 &&
    (adjacentEnemies.length >= 2 ||
      adjacentEnemies.some((e) => e.shielded || e.isBoss))
  ) {
    if (castPlayerSkill(state, 'steel_whirl')) {
      return { acted: true, action: 'skill', sound: 'heavy' };
    }
  }

  // 3b. Blood Cleave: 50% armor pen + multi-target melee cleave
  if (isSkillReady(state, 'blood_cleave') && adjacentEnemies.length > 0) {
    const primary = pickCombatTarget(state, adjacentEnemies);
    if (castPlayerSkill(state, 'blood_cleave', primary.x, primary.z)) {
      return { acted: true, action: 'skill', sound: 'heavy' };
    }
  }

  // 3c. Ash Nova: ranged AoE burst (range 5, splash radius 1)
  if (isSkillReady(state, 'ash_nova')) {
    const inNovaRange = threats.filter((e) => chebyshev(player.x, player.z, e.x, e.z) <= 5);
    if (inNovaRange.length > 0) {
      let bestTarget = inNovaRange[0];
      let bestHits = 0;
      for (const cand of inNovaRange) {
        const hits = allLiving.filter((o) => chebyshev(cand.x, cand.z, o.x, o.z) <= 1).length;
        if (hits > bestHits || (hits === bestHits && cand.isBoss)) {
          bestHits = hits;
          bestTarget = cand;
        }
      }
      const distToBest = chebyshev(player.x, player.z, bestTarget.x, bestTarget.z);
      if (bestHits >= 2 || distToBest >= 2 || bestTarget.isBoss || bestTarget.armor >= 5) {
        if (castPlayerSkill(state, 'ash_nova', bestTarget.x, bestTarget.z)) {
          return { acted: true, action: 'skill', sound: 'fire' };
        }
      }
    }
  }

  // 3d. Shadow Step: gap-closing critical strike on enemies 2..4 tiles away
  if (isSkillReady(state, 'shadow_step') && adjacentEnemies.length === 0) {
    const dashCandidates = threats.filter((e) => {
      const d = chebyshev(player.x, player.z, e.x, e.z);
      return d >= 2 && d <= 4 && !e.telegraphing;
    });
    if (dashCandidates.length > 0) {
      const target = pickCombatTarget(state, dashCandidates);
      if (castPlayerSkill(state, 'shadow_step', target.x, target.z)) {
        return { acted: true, action: 'skill', sound: 'shadow' };
      }
    }
  }

  // 4. Standard Weapon Attack (melee or staff ranged)
  const attackable = threats.filter((e) => {
    const d = chebyshev(player.x, player.z, e.x, e.z);
    if (d > stats.attackRange) return false;
    if (d > 1 && !hasLineOfSight(floor.tiles, player.x, player.z, e.x, e.z)) return false;
    return true;
  });
  if (attackable.length > 0) {
    const target = pickCombatTarget(state, attackable);
    if (attackEnemy(state, target.id)) {
      const isStaff = player.equipment.weapon?.weaponKind === 'staff';
      return { acted: true, action: 'attack', sound: isStaff ? 'fire' : 'slash' };
    }
  }

  // 5. Advance toward highest-priority threat using A* while avoiding telegraph danger
  const primaryThreat = pickCombatTarget(state, threats);
  const blocked = getBlockedEnemySet(state, primaryThreat.id);
  const path = findPath(floor, player.x, player.z, primaryThreat.x, primaryThreat.z, blocked, 48);
  if (path.length > 0) {
    const next = path[0];
    if (!isInTelegraphDanger(state, next.x, next.z)) {
      if (stepPlayer(state, next.x - player.x, next.z - player.z)) {
        return { acted: true, action: 'move', sound: 'step' };
      }
    }
  }

  // Fallback: take any safe step that reduces distance to primaryThreat
  const fallbackDirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let bestFallback: { dx: number; dz: number; d: number } | null = null;
  const curDist = manhattan(player.x, player.z, primaryThreat.x, primaryThreat.z);
  for (const [dx, dz] of fallbackDirs) {
    const nx = player.x + dx;
    const nz = player.z + dz;
    if (!canStepTo(state, nx, nz) || isInTelegraphDanger(state, nx, nz)) continue;
    const d = manhattan(nx, nz, primaryThreat.x, primaryThreat.z);
    if (d < curDist && (!bestFallback || d < bestFallback.d)) {
      bestFallback = { dx, dz, d };
    }
  }
  if (bestFallback && stepPlayer(state, bestFallback.dx, bestFallback.dz)) {
    return { acted: true, action: 'move', sound: 'step' };
  }

  // Otherwise hold defensive stance and end turn cleanly
  if (defendAndEndTurn(state)) {
    return { acted: true, action: 'defend', sound: 'block' };
  }
  return { acted: false, action: 'wait' };
}

function runExplorationStep(state: GameState): AutoplayStepResult {
  const { player, floor } = state;

  // 1. Heal up before exploring if injured and potions available
  if (player.hp / Math.max(1, player.maxHp) <= 0.6 && player.potions > 0 && player.hp < player.maxHp) {
    if (drinkPotion(state)) {
      return { acted: true, action: 'potion', sound: 'potion' };
    }
  }

  // 2. Immediate adjacent interactions (Secret Wall -> Loot -> Clue Stele)
  const adjSecret = floor.secrets.find(
    (s) => !s.revealed && chebyshev(player.x, player.z, s.wallX, s.wallZ) <= 1
  );
  if (adjSecret && revealSecretAt(state, adjSecret.wallX, adjSecret.wallZ)) {
    return { acted: true, action: 'reveal_secret', sound: 'secret' };
  }

  const adjLoot = floor.loot.find(
    (l) => !l.opened && chebyshev(player.x, player.z, l.x, l.z) <= 1
  );
  if (adjLoot && collectLootAt(state, adjLoot.x, adjLoot.z)) {
    return { acted: true, action: 'loot', sound: 'loot' };
  }

  const adjClue = floor.clues.find(
    (c) => !c.discovered && chebyshev(player.x, player.z, c.x, c.z) <= 1
  );
  if (adjClue) {
    const res = interactNearby(state);
    if (res === 'clue') {
      return { acted: true, action: 'read_clue', sound: 'secret' };
    }
  }

  // 3. Craft immediately if standing at Runic Forge (or if floor has no forge)
  const craftableNow = pickBestCraftRecipe(state, false);
  if (craftableNow && (isNearRunicForge(state) || !floor.forge)) {
    if (craftItemAction(state, craftableNow.id)) {
      return { acted: true, action: 'craft', sound: 'craft' };
    }
  }

  const blocked = getBlockedEnemySet(state);

  // Helper to take the first step of a computed path
  const followPath = (path: { x: number; z: number }[]): AutoplayStepResult | null => {
    if (path.length === 0) return null;
    const next = path[0];
    if (stepPlayer(state, next.x - player.x, next.z - player.z)) {
      return { acted: true, action: 'move', sound: 'step' };
    }
    return null;
  };

  // 4. Priority 1: Reachable unopened loot / chests / vault relics
  const unopenedLoot = floor.loot
    .filter((l) => !l.opened)
    .sort((a, b) => manhattan(player.x, player.z, a.x, a.z) - manhattan(player.x, player.z, b.x, b.z));
  for (const loot of unopenedLoot) {
    const path = findPath(floor, player.x, player.z, loot.x, loot.z, blocked, 64);
    const moved = followPath(path);
    if (moved) return moved;
  }

  // 5. Priority 2: Undiscovered Clue Steles (solve floor riddles!)
  const unreadClues = floor.clues
    .filter((c) => !c.discovered)
    .sort((a, b) => manhattan(player.x, player.z, a.x, a.z) - manhattan(player.x, player.z, b.x, b.z));
  for (const clue of unreadClues) {
    const path = findPath(floor, player.x, player.z, clue.x, clue.z, blocked, 64);
    const moved = followPath(path);
    if (moved) return moved;
  }

  // 6. Priority 3: Unrevealed Secret Walls (after reading clues, go unlock the secret vault!)
  const unrevealedSecrets = floor.secrets.filter((s) => !s.revealed);
  for (const secret of unrevealedSecrets) {
    const path = findPathToAdjacent(floor, player.x, player.z, secret.wallX, secret.wallZ, blocked, 64);
    const moved = followPath(path);
    if (moved) return moved;
  }

  // 7. Priority 4: Walk to the Runic Forge when an upgrade craft is affordable to get the Forge Bonus!
  if (floor.forge && !isNearRunicForge(state) && pickBestCraftRecipe(state, true)) {
    const forgePath = findPath(floor, player.x, player.z, floor.forge.x, floor.forge.z, blocked, 64);
    const moved = followPath(forgePath);
    if (moved) return moved;
  }

  // 8. Priority 5: Hunt all remaining enemies (clear regular skeletons/cultists first, then Boss)
  const livingEnemies = floor.enemies.filter((e) => e.alive);
  if (livingEnemies.length > 0) {
    const regular = livingEnemies.filter((e) => !e.isBoss);
    const pool = regular.length > 0 ? regular : livingEnemies;
    pool.sort((a, b) => manhattan(player.x, player.z, a.x, a.z) - manhattan(player.x, player.z, b.x, b.z));

    for (const enemy of pool) {
      const b = getBlockedEnemySet(state, enemy.id);
      const path = findPath(floor, player.x, player.z, enemy.x, enemy.z, b, 64);
      const moved = followPath(path);
      if (moved) return moved;
    }
  }

  // 9. Priority 6: Descend through the Portal once the floor is 100% cleared!
  if (chebyshev(player.x, player.z, floor.portal.x, floor.portal.z) <= 1) {
    const res = interactNearby(state);
    if (res === 'portal') {
      return { acted: true, action: 'descend', sound: 'portal', descended: true };
    }
  }
  const portalPath = findPath(floor, player.x, player.z, floor.portal.x, floor.portal.z, blocked, 64);
  const movedPortal = followPath(portalPath);
  if (movedPortal) return movedPortal;

  return { acted: false, action: 'wait' };
}

/**
 * Executes a single optimal autonomous decision for the player.
 * Handles skill tree upgrades, loot equipping/salvaging, crafting,
 * tactical combat & telegraph dodging, clue/secret solving, and endless descent.
 */
export function runAutoplayStep(state: GameState): AutoplayStepResult {
  if (state.player.hp <= 0) {
    return { acted: false, action: 'wait' };
  }
  if (state.inCombat && state.activeActorId !== 'player') {
    return { acted: false, action: 'wait' };
  }

  // Clear any manual skill targeting cursor
  state.selectedSkill = null;

  // 1. Spend unallocated skill points immediately
  const nextSkill = chooseSkillToUnlock(state);
  if (nextSkill && unlockSkillNode(state, nextSkill)) {
    return { acted: true, action: 'upgrade_skill', sound: 'levelup' };
  }

  // 2. Equip better loot & salvage weaker gear into crafting materials
  const invResult = tryEquipOrSalvageInventory(state);
  if (invResult) return invResult;

  // 3. Upgrade equipped gear when materials allow (preferring out of combat or when safe)
  if (!state.inCombat) {
    const upgResult = tryUpgradeEquipment(state);
    if (upgResult) return upgResult;
  }

  // 4. Combat vs Exploration brain
  if (state.inCombat) {
    return runCombatStep(state);
  }
  return runExplorationStep(state);
}

/**
 * Handles player defeat by starting a fresh run on the current difficulty
 * and enabling autonomous autoplay so the hero keeps playing after death.
 */
export function respawnForAutoplay(
  prevState: GameState,
  createNewState: (seed: number, difficulty: GameState['difficulty']) => GameState,
  seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
): GameState {
  const diff = prevState.difficulty ?? 'normal';
  const next = createNewState(seed, diff);
  next.log.unshift({
    id: next.nextEventId++,
    text: `Герой пал на этаже ${prevState.floor.floorNumber}, но восстал из пепла — Автоигра продолжает поход!`,
    tone: 'secret',
  });
  return next;
}

