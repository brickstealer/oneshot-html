import {
  BIOMES,
  DIFFICULTIES,
  ENEMY_AFFIX_LIST,
  ENEMY_AFFIXES,
  FLOOR_CURSES,
  SKILL_TREE,
} from './data';
import {
  chebyshev,
  findPath,
  generateDungeonFloor,
  hasLineOfSight,
  isTileWalkable,
  manhattan,
  revealFogAround,
} from './dungeon';
import {
  computePlayerStats,
  craftFromRecipe,
  createStarterWeapon,
  generateRandomItem,
  getSalvageYield,
  nextUid,
  upgradeEquippedItem,
} from './loot';
import { SeededRng } from './rng';
import {
  CombatEvent,
  CombatLogLine,
  DifficultyId,
  Enemy,
  EquipSlot,
  GameState,
  MaterialId,
  PlayerState,
  SkillId,
  TurnOrderEntry,
} from './types';

function getEffectiveEnemySpeed(enemy: Enemy): number {
  const berserkBonus =
    enemy.affix === 'berserk' && enemy.hp <= enemy.maxHp * 0.5 ? 4 : 0;
  return Math.max(4, enemy.speed + berserkBonus);
}

export function createInitialGameState(
  seed = Date.now() & 0x7fffffff,
  difficulty: DifficultyId = 'normal'
): GameState {
  const floor = generateDungeonFloor(1, seed, difficulty);
  const starterWeapon = createStarterWeapon();

  const player: PlayerState = {
    x: floor.spawn.x,
    z: floor.spawn.z,
    facing: 0,
    hp: 95,
    maxHp: 95,
    mp: 45,
    maxMp: 45,
    ward: 0,
    level: 1,
    xp: 0,
    xpToNext: 70,
    skillPoints: 1, // 1 starting skill point so player can test progression early
    gold: 40,
    potions: 3,
    ap: 2,
    maxAp: 2,
    gauge: 100,
    defending: false,
    equipment: {
      weapon: starterWeapon,
      armor: null,
      helm: null,
      ring: null,
      artifact: null,
    },
    inventory: [],
    materials: {
      ash_iron: 3,
      rune_shard: 2,
      blood_ember: 1,
      void_crystal: 0,
      soul_essence: 0,
      ancient_bone: 1,
    },
    skills: {
      blood_cleave: 1,
      ash_nova: 1,
    },
    cooldowns: {},
  };

  const stats = computePlayerStats(player);
  player.maxHp = stats.maxHp;
  player.hp = stats.maxHp;
  player.maxMp = stats.maxMp;
  player.mp = stats.maxMp;

  const biomeName = BIOMES[floor.biome].name;
  const diffDef = DIFFICULTIES[difficulty];
  const curseNote = floor.curse
    ? ` Проклятие: ${FLOOR_CURSES[floor.curse].name} (${FLOOR_CURSES[floor.curse].shortDesc})`
    : '';
  return {
    difficulty,
    floor,
    player,
    inCombat: false,
    activeActorId: 'player',
    turnNumber: 1,
    kills: 0,
    secretsFound: 0,
    itemsCrafted: 0,
    log: [
      {
        id: 1,
        text: `Этаж 1 — ${biomeName} (${diffDef.name}).${curseNote || ' Исследуйте залы и читайте рунические стелы, чтобы раскрыть тайник.'}`,
        tone: floor.curse ? 'boss' : 'neutral',
      },
    ],
    nextEventId: 2,
    pendingEvents: [],
    selectedSkill: null,
  };
}

/**
 * Changes run difficulty on the fly (e.g. from the Pause menu), immediately rescaling
 * remaining living enemies on the current floor and applying full rules to future floors.
 */
export function setGameDifficulty(state: GameState, nextDifficulty: DifficultyId): boolean {
  if (state.difficulty === nextDifficulty) return false;
  const prevDiff = DIFFICULTIES[state.difficulty];
  const nextDiff = DIFFICULTIES[nextDifficulty];
  state.difficulty = nextDifficulty;

  const hpRatio = nextDiff.hpMult / prevDiff.hpMult;
  const dmgRatio = nextDiff.dmgMult / prevDiff.dmgMult;
  const armorRatio = nextDiff.armorMult / prevDiff.armorMult;
  const speedDelta = nextDiff.speedBonus - prevDiff.speedBonus;
  const rewardRatio = nextDiff.rewardMult / prevDiff.rewardMult;

  const rng = new SeededRng((state.floor.seed + state.turnNumber * 977 + 17) >>> 0);
  let promoted = 0;

  for (const e of state.floor.enemies) {
    if (!e.alive) continue;
    const hpPct = e.hp / Math.max(1, e.maxHp);
    e.maxHp = Math.max(12, Math.round(e.maxHp * hpRatio));
    e.hp = Math.max(1, Math.round(e.maxHp * hpPct));
    e.damage = Math.max(4, Math.round(e.damage * dmgRatio));
    e.armor = Math.max(0, Math.round(e.armor * armorRatio));
    e.speed = Math.max(5, e.speed + speedDelta);
    e.xpReward = Math.max(10, Math.round(e.xpReward * rewardRatio));
    e.goldReward = Math.max(5, Math.round(e.goldReward * rewardRatio));

    // When escalating to Nightmare/Abyss mid-floor, empower 1-2 remaining foes into Elites
    if (
      !e.isBoss &&
      !e.isElite &&
      (nextDifficulty === 'nightmare' || nextDifficulty === 'abyss') &&
      promoted < 2 &&
      rng.next() < 0.5
    ) {
      const affix = rng.pick(ENEMY_AFFIX_LIST);
      e.isElite = true;
      e.affix = affix;
      e.name = `${ENEMY_AFFIXES[affix].prefix} ${e.name}`;
      e.maxHp = Math.round(e.maxHp * 1.35);
      e.hp = Math.round(e.maxHp * hpPct);
      e.damage = Math.round(e.damage * 1.18);
      if (affix === 'armored') e.shielded = true;
      promoted += 1;
    }
  }

  pushLog(
    state,
    `Сложность изменена: «${nextDiff.name}». ${nextDiff.shortDesc}`,
    nextDiff.hpMult > prevDiff.hpMult ? 'boss' : 'secret'
  );
  return true;
}

export function pushLog(state: GameState, text: string, tone: CombatLogLine['tone'] = 'neutral') {
  state.nextEventId += 1;
  state.log.unshift({ id: state.nextEventId, text, tone });
  if (state.log.length > 30) state.log.length = 30;
}

export function pushEvent(state: GameState, ev: Omit<CombatEvent, 'id'>) {
  state.nextEventId += 1;
  state.pendingEvents.push({ id: state.nextEventId, ...ev });
}

export function syncPlayerCaps(player: PlayerState) {
  const stats = computePlayerStats(player);
  const hpDiff = stats.maxHp - player.maxHp;
  const mpDiff = stats.maxMp - player.maxMp;
  player.maxHp = stats.maxHp;
  player.maxMp = stats.maxMp;
  if (hpDiff > 0) player.hp = Math.min(player.maxHp, player.hp + hpDiff);
  if (mpDiff > 0) player.mp = Math.min(player.maxMp, player.mp + mpDiff);
  player.hp = Math.min(player.maxHp, player.hp);
  player.mp = Math.min(player.maxMp, player.mp);
}

export function getAlertedEnemies(state: GameState): Enemy[] {
  return state.floor.enemies.filter((e) => e.alive && e.alerted);
}

/**
 * Predicts the next N turns in speed-based pseudo-turn-based initiative order.
 */
export function computeTurnOrderPreview(state: GameState, count = 7): TurnOrderEntry[] {
  const activeEnemies = getAlertedEnemies(state);
  const pStats = computePlayerStats(state.player);

  interface SimActor {
    id: string;
    name: string;
    isPlayer: boolean;
    speed: number;
    gauge: number;
    archetype?: Enemy['archetype'];
    isBoss?: boolean;
  }

  const actors: SimActor[] = [
    {
      id: 'player',
      name: 'Герой',
      isPlayer: true,
      speed: pStats.speed,
      gauge: state.player.gauge,
    },
    ...activeEnemies.map((e) => ({
      id: e.id,
      name: e.name,
      isPlayer: false,
      speed: getEffectiveEnemySpeed(e),
      gauge: e.gauge,
      archetype: e.archetype,
      isBoss: e.isBoss,
    })),
  ];

  const entries: TurnOrderEntry[] = [];
  for (let i = 0; i < count; i++) {
    let minTicks = Infinity;
    let winner = actors[0];
    for (const a of actors) {
      const rem = Math.max(0, 100 - a.gauge);
      const ticks = rem / a.speed;
      if (ticks < minTicks || (ticks === minTicks && a.isPlayer)) {
        minTicks = ticks;
        winner = a;
      }
    }
    for (const a of actors) {
      a.gauge += minTicks * a.speed;
    }
    entries.push({
      id: winner.id,
      name: winner.name,
      isPlayer: winner.isPlayer,
      speed: winner.speed,
      archetype: winner.archetype,
      isBoss: winner.isBoss,
      isCurrent: i === 0 && state.activeActorId === winner.id,
    });
    winner.gauge -= 100;
  }
  return entries;
}

/**
 * Checks aggro radius and transitions smoothly between Exploration and Speed-Based Combat.
 */
export function updateCombatEngagement(state: GameState): boolean {
  const { player, floor } = state;
  let newlyAlerted = false;
  const AGGRO_RADIUS = 6;

  for (const e of floor.enemies) {
    if (!e.alive) continue;
    const dist = manhattan(player.x, player.z, e.x, e.z);
    if (!e.alerted && dist <= AGGRO_RADIUS && hasLineOfSight(floor.tiles, player.x, player.z, e.x, e.z)) {
      e.alerted = true;
      newlyAlerted = true;
    }
  }

  const activeEnemies = getAlertedEnemies(state);
  if (activeEnemies.length > 0 && !state.inCombat) {
    state.inCombat = true;
    state.activeActorId = 'player';
    player.ap = player.maxAp;
    const bonusInit = player.equipment.artifact?.passiveId === 'shadow_hourglass' ? 20 : 0;
    player.gauge = 100 + bonusInit;
    if (player.equipment.artifact?.passiveId === 'runic_aegis') {
      player.ward = Math.max(player.ward, 22);
      pushEvent(state, {
        kind: 'heal',
        x: player.x,
        z: player.z,
        text: '+22 Щит',
        isPlayer: true,
      });
    }
    pushLog(state, 'Враги заметили вас! Включается пошаговый бой по скорости.', 'boss');
  } else if (activeEnemies.length === 0 && state.inCombat) {
    state.inCombat = false;
    state.activeActorId = 'player';
    player.ap = player.maxAp;
    player.defending = false;
    player.gauge = 100;
    // Recover a bit of mana out of combat
    player.mp = Math.min(player.maxMp, player.mp + 8);
    pushLog(state, 'Бой завершён. Путь свободен.', 'neutral');
  }
  return newlyAlerted;
}

/**
 * Advances initiative gauges based on Speed until the next living actor hits 100.
 */
export function advanceTurnQueue(state: GameState): string {
  const activeEnemies = getAlertedEnemies(state);
  if (activeEnemies.length === 0) {
    state.inCombat = false;
    state.activeActorId = 'player';
    state.player.ap = state.player.maxAp;
    return 'player';
  }

  const pStats = computePlayerStats(state.player);
  const participants: { id: string; speed: number; getG: () => number; setG: (v: number) => void }[] = [
    {
      id: 'player',
      speed: pStats.speed,
      getG: () => state.player.gauge,
      setG: (v) => {
        state.player.gauge = v;
      },
    },
    ...activeEnemies.map((e) => ({
      id: e.id,
      speed: getEffectiveEnemySpeed(e),
      getG: () => e.gauge,
      setG: (v: number) => {
        e.gauge = v;
      },
    })),
  ];

  let minTicks = Infinity;
  let nextActor = participants[0];
  for (const p of participants) {
    const rem = Math.max(0, 100 - p.getG());
    const ticks = rem / p.speed;
    if (ticks < minTicks || (ticks === minTicks && p.id === 'player')) {
      minTicks = ticks;
      nextActor = p;
    }
  }

  for (const p of participants) {
    p.setG(p.getG() + minTicks * p.speed);
  }

  state.activeActorId = nextActor.id;
  if (nextActor.id === 'player') {
    state.turnNumber += 1;
    state.player.ap = state.player.maxAp;
    state.player.defending = false;
    // Mana regen & cooldown tick on player turn start
    const aetherBonus = (state.player.skills.aether_well ?? 0) * 2;
    state.player.mp = Math.min(state.player.maxMp, state.player.mp + 4 + aetherBonus);
    for (const k of Object.keys(state.player.cooldowns) as SkillId[]) {
      const cd = state.player.cooldowns[k] ?? 0;
      if (cd > 0) state.player.cooldowns[k] = cd - 1;
    }
    // Ember Aura artifact passive
    if (state.player.equipment.artifact?.passiveId === 'ember_aura') {
      for (const e of activeEnemies) {
        if (chebyshev(state.player.x, state.player.z, e.x, e.z) <= 1) {
          applyDamageToEnemy(state, e, 6 + state.floor.floorNumber * 2, false, 'fire');
        }
      }
    }
  }
  return nextActor.id;
}

function endPlayerTurn(state: GameState, defendBonus = false) {
  if (!state.inCombat) return;
  state.player.ap = 0;
  state.player.defending = defendBonus;
  // Waiting/defending retains 25% initiative gauge for faster recovery!
  state.player.gauge = Math.max(0, state.player.gauge - (defendBonus ? 75 : 100));
  advanceTurnQueue(state);
}

function consumePlayerAp(state: GameState, cost: number) {
  if (!state.inCombat) return;
  state.player.ap = Math.max(0, state.player.ap - cost);
  if (state.player.ap <= 0) {
    endPlayerTurn(state, false);
  }
}

export function grantXp(state: GameState, amount: number) {
  const { player } = state;
  player.xp += amount;
  while (player.xp >= player.xpToNext) {
    player.xp -= player.xpToNext;
    player.level += 1;
    player.skillPoints += 1;
    player.xpToNext = Math.round(player.xpToNext * 1.42 + 20);
    syncPlayerCaps(player);
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    pushEvent(state, {
      kind: 'levelup',
      x: player.x,
      z: player.z,
      text: `УРОВЕНЬ ${player.level}!`,
      isPlayer: true,
    });
    pushLog(
      state,
      `Новый уровень (${player.level})! Получено очко навыка, здоровье и мана восстановлены.`,
      'secret'
    );
  }
}

function handleEnemyDeath(state: GameState, enemy: Enemy) {
  enemy.alive = false;
  enemy.hp = 0;
  state.kills += 1;
  state.player.gold += enemy.goldReward;
  grantXp(state, enemy.xpReward);

  // Artifact / Skill kill passives
  if (state.player.equipment.artifact?.passiveId === 'fallen_crown') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
  }
  if ((state.player.skills.soul_reap ?? 0) > 0) {
    state.player.mp = Math.min(state.player.maxMp, state.player.mp + 8);
  }

  // Drop loot or crafting materials (Elites & higher difficulties yield better loot!)
  const rng = new SeededRng((state.floor.seed + state.kills * 7919 + state.turnNumber * 131) >>> 0);
  const diffDef = DIFFICULTIES[state.difficulty ?? 'normal'];
  const curseLuck = state.floor.curse === 'cursed_miasma' ? 0.55 : 0;
  const seekerLuck = (state.player.skills.seeker_sense ?? 0) * 0.45 + diffDef.lootLuck + curseLuck;
  const dropRoll = rng.next();
  if (enemy.isBoss || enemy.isElite || dropRoll < 0.56 + seekerLuck * 0.12) {
    const item = generateRandomItem(rng, state.floor.floorNumber, {
      bonusLuck: enemy.isBoss
        ? 1.6 + seekerLuck
        : enemy.isElite
        ? 0.9 + seekerLuck
        : seekerLuck,
      rarity: enemy.isBoss ? (rng.next() < 0.45 ? 'legendary' : 'epic') : undefined,
    });
    const matDrop: Partial<Record<MaterialId, number>> = enemy.isBoss
      ? { void_crystal: 1, soul_essence: 2, blood_ember: 2 }
      : enemy.isElite
      ? {
          soul_essence: 1,
          [rng.pick<MaterialId>(['ash_iron', 'rune_shard', 'blood_ember', 'void_crystal'])]: 2,
        }
      : {
          [rng.pick<MaterialId>(['ash_iron', 'rune_shard', 'blood_ember', 'ancient_bone', 'soul_essence'])]:
            rng.int(1, 2),
        };
    state.floor.loot.push({
      id: nextUid('drop'),
      x: enemy.x,
      z: enemy.z,
      kind: enemy.isBoss ? 'relic_chest' : 'item',
      item,
      materials: matDrop,
      gold: enemy.isBoss ? 35 : enemy.isElite ? 16 : 0,
      opened: false,
    });
    pushLog(state, `${enemy.name} повержен! Выпал трофей: ${item.name}.`, 'loot');
  } else {
    const mat: MaterialId = rng.pick(['ash_iron', 'rune_shard', 'ancient_bone', 'blood_ember']);
    state.player.materials[mat] = (state.player.materials[mat] ?? 0) + 1;
    pushLog(state, `${enemy.name} повержен (+${enemy.xpReward} опыта, +${enemy.goldReward} золота).`, 'neutral');
  }

  updateCombatEngagement(state);
}

export function applyDamageToEnemy(
  state: GameState,
  enemy: Enemy,
  rawDamage: number,
  isCrit: boolean,
  effectKind: CombatEvent['kind'] = 'slash',
  armorPenRatio = 0
): number {
  const effectiveArmor = Math.round(enemy.armor * (1 - armorPenRatio));
  let dmg = Math.max(2, rawDamage - effectiveArmor);
  if (enemy.shielded) {
    dmg = Math.max(1, Math.round(dmg * 0.55));
  }
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.alerted = true;

  const pStats = computePlayerStats(state.player);
  if (pStats.lifesteal > 0) {
    const healMult = state.floor.curse === 'cursed_miasma' ? 0.75 : 1;
    const heal = Math.max(1, Math.round(((dmg * pStats.lifesteal) / 100) * healMult));
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
  }

  pushEvent(state, {
    kind: isCrit ? 'crit' : effectKind,
    x: enemy.x,
    z: enemy.z,
    fromX: state.player.x,
    fromZ: state.player.z,
    text: isCrit ? `-${dmg}!` : `-${dmg}`,
    targetId: enemy.id,
  });

  // Thorns elite affix reflects 22% melee damage back onto the hero
  if (
    enemy.affix === 'thorns' &&
    effectKind !== 'fire' &&
    chebyshev(state.player.x, state.player.z, enemy.x, enemy.z) <= 1 &&
    dmg > 0
  ) {
    let reflect = Math.max(2, Math.round(dmg * 0.22));
    if (state.player.ward > 0) {
      const abs = Math.min(state.player.ward, reflect);
      state.player.ward -= abs;
      reflect -= abs;
    }
    if (reflect > 0) {
      state.player.hp = Math.max(0, state.player.hp - reflect);
      pushEvent(state, {
        kind: 'damage',
        x: state.player.x,
        z: state.player.z,
        text: `Шипы -${reflect}`,
        isPlayer: true,
      });
    }
  }

  if (enemy.hp <= 0) {
    handleEnemyDeath(state, enemy);
  }
  return dmg;
}

export function applyDamageToPlayer(state: GameState, rawDamage: number, attacker: Enemy): number {
  const pStats = computePlayerStats(state.player);
  const diffDef = DIFFICULTIES[state.difficulty ?? 'normal'];

  // Berserk affix enrages below 50% HP for +45% damage
  const enragedMult =
    attacker.affix === 'berserk' && attacker.hp <= attacker.maxHp * 0.5 ? 1.45 : 1.0;
  const scaledRaw = Math.round(rawDamage * enragedMult);

  // Depth + difficulty + venomous armor penetration prevents late-game armor from reducing hits to 2 dmg
  const depthPen = Math.max(0, state.floor.floorNumber - 2) * 0.05;
  const venomPen = attacker.affix === 'venomous' ? 0.35 : 0;
  const totalPen = Math.min(0.65, diffDef.armorPen + depthPen + venomPen);
  const effectiveArmor = Math.round(pStats.armor * (1 - totalPen));

  // Minimum 22% graze floor so strong enemies and bosses remain dangerous
  let dmg = Math.max(Math.max(2, Math.round(scaledRaw * 0.22)), scaledRaw - effectiveArmor);
  if (state.player.defending) {
    dmg = Math.max(1, Math.round(dmg * 0.65));
  }

  // Absorb with arcane ward first
  if (state.player.ward > 0) {
    const absorbed = Math.min(state.player.ward, dmg);
    state.player.ward -= absorbed;
    dmg -= absorbed;
    if (dmg <= 0) {
      pushEvent(state, {
        kind: 'block',
        x: state.player.x,
        z: state.player.z,
        text: 'Барьер!',
        isPlayer: true,
      });
      pushLog(state, `Барьер поглотил удар (${attacker.name}).`, 'neutral');
      return 0;
    }
  }

  state.player.hp = Math.max(0, state.player.hp - dmg);
  pushEvent(state, {
    kind: 'damage',
    x: state.player.x,
    z: state.player.z,
    fromX: attacker.x,
    fromZ: attacker.z,
    text: `-${dmg}`,
    isPlayer: true,
  });

  // Vampiric affix heals the enemy for 50% of damage dealt
  if (attacker.affix === 'vampiric' && attacker.alive && dmg > 0) {
    const vampHeal = Math.max(3, Math.round(dmg * 0.5));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + vampHeal);
    pushEvent(state, {
      kind: 'heal',
      x: attacker.x,
      z: attacker.z,
      text: `+${vampHeal}`,
      targetId: attacker.id,
    });
  }

  // Venomous affix burns player mana
  if (attacker.affix === 'venomous' && state.player.mp > 0) {
    state.player.mp = Math.max(0, state.player.mp - 6);
  }

  pushLog(state, `${attacker.name} наносит вам ${dmg} урона.`, 'damage');
  return dmg;
}

export function getEnemyAt(state: GameState, x: number, z: number): Enemy | undefined {
  return state.floor.enemies.find((e) => e.alive && e.x === x && e.z === z);
}

export function isNearRunicForge(state: GameState): boolean {
  const f = state.floor.forge;
  if (!f) return false;
  return chebyshev(state.player.x, state.player.z, f.x, f.z) <= 2;
}

/**
 * Move player one step (dx, dz). Handles melee bump attack, secret wall reveal, loot pickup, clue inspection.
 */
export function stepPlayer(state: GameState, dx: number, dz: number): boolean {
  if (state.player.hp <= 0) return false;
  if (state.inCombat && state.activeActorId !== 'player') return false;

  const nx = state.player.x + dx;
  const nz = state.player.z + dz;
  if (nx < 0 || nx >= state.floor.width || nz < 0 || nz >= state.floor.height) return false;

  state.player.facing = Math.atan2(dx, dz);

  // Check if enemy stands on destination -> Melee Attack!
  const targetEnemy = getEnemyAt(state, nx, nz);
  if (targetEnemy) {
    return attackEnemy(state, targetEnemy.id);
  }

  // Check if bumping a disguised secret wall -> reveal secret!
  if (state.floor.tiles[nz][nx] === 'secret_wall') {
    return revealSecretAt(state, nx, nz);
  }

  if (!isTileWalkable(state.floor.tiles[nz][nx])) {
    return false;
  }

  state.player.x = nx;
  state.player.z = nz;
  revealFogAround(state.floor, nx, nz, 6);

  // Auto-discover clue stele when stepping onto or next to it
  for (const clue of state.floor.clues) {
    if (!clue.discovered && chebyshev(nx, nz, clue.x, clue.z) <= 1) {
      clue.discovered = true;
      pushEvent(state, {
        kind: 'secret',
        x: clue.x,
        z: clue.z,
        text: 'Подсказка!',
      });
      pushLog(state, `Прочитана ${clue.title}: ${clue.text}`, 'secret');
    }
  }

  // Auto-collect ground loot when stepping on tile
  collectLootAt(state, nx, nz);

  updateCombatEngagement(state);
  consumePlayerAp(state, 1);
  return true;
}

export function collectLootAt(state: GameState, x: number, z: number): boolean {
  const spot = state.floor.loot.find((l) => !l.opened && l.x === x && l.z === z);
  if (!spot) return false;
  spot.opened = true;

  if (spot.gold) {
    state.player.gold += spot.gold;
  }
  if (spot.materials) {
    for (const [m, q] of Object.entries(spot.materials) as [MaterialId, number][]) {
      state.player.materials[m] = (state.player.materials[m] ?? 0) + q;
    }
  }
  if (spot.item) {
    state.player.inventory.unshift(spot.item);
    pushEvent(state, {
      kind: 'loot',
      x,
      z,
      text: spot.item.name,
    });
    pushLog(state, `Получен предмет: ${spot.item.name}.`, 'loot');
  } else if (spot.gold) {
    pushEvent(state, { kind: 'loot', x, z, text: `+${spot.gold} зол.` });
  }
  if (spot.kind === 'relic_chest') {
    state.player.potions += 1;
    pushLog(state, 'Открыт сундук с реликвией! Найден флакон крови и редкие материалы.', 'secret');
  }
  return true;
}

export function revealSecretAt(state: GameState, x: number, z: number): boolean {
  const secret = state.floor.secrets.find((s) => !s.revealed && s.wallX === x && s.wallZ === z);
  if (!secret) return false;
  secret.revealed = true;
  state.floor.tiles[z][x] = 'secret_floor';
  state.secretsFound += 1;
  revealFogAround(state.floor, secret.vaultX, secret.vaultZ, 4);
  pushEvent(state, {
    kind: 'secret',
    x,
    z,
    text: 'ТАЙНИК ОТКРЫТ!',
  });
  pushLog(state, 'Рунный шов разошёлся! Открыт потайной склеп с древней реликвией.', 'secret');
  return true;
}

export function interactNearby(state: GameState): 'portal' | 'forge' | 'secret' | 'clue' | 'loot' | null {
  const { player, floor } = state;

  // 1. Secret wall within 1 tile
  for (const s of floor.secrets) {
    if (!s.revealed && chebyshev(player.x, player.z, s.wallX, s.wallZ) <= 1) {
      revealSecretAt(state, s.wallX, s.wallZ);
      return 'secret';
    }
  }

  // 2. Unopened loot within 1 tile
  const nearbyLoot = floor.loot.find((l) => !l.opened && chebyshev(player.x, player.z, l.x, l.z) <= 1);
  if (nearbyLoot) {
    collectLootAt(state, nearbyLoot.x, nearbyLoot.z);
    return 'loot';
  }

  // 3. Clue stele within 1 tile
  const nearbyClue = floor.clues.find((c) => chebyshev(player.x, player.z, c.x, c.z) <= 1);
  if (nearbyClue) {
    nearbyClue.discovered = true;
    pushEvent(state, { kind: 'secret', x: nearbyClue.x, z: nearbyClue.z, text: 'Подсказка' });
    pushLog(state, `${nearbyClue.title}: ${nearbyClue.text}`, 'secret');
    return 'clue';
  }

  // 4. Portal descent
  if (chebyshev(player.x, player.z, floor.portal.x, floor.portal.z) <= 1) {
    const bossAlive = floor.enemies.some((e) => e.alive && e.isBoss);
    if (bossAlive) {
      pushLog(state, 'Портал запечатан! Сначала одолейте Владыку Праха.', 'boss');
      pushEvent(state, {
        kind: 'info',
        x: floor.portal.x,
        z: floor.portal.z,
        text: 'Убейте босса!',
      });
      return null;
    }
    descendToNextFloor(state);
    return 'portal';
  }

  // 5. Runic Forge
  if (isNearRunicForge(state)) {
    return 'forge';
  }

  return null;
}

export function descendToNextFloor(state: GameState) {
  const nextFloorNum = state.floor.floorNumber + 1;
  const nextSeed = ((state.floor.seed * 1664525 + 1013904223 + nextFloorNum * 97) >>> 0) || 12345;
  const difficulty = state.difficulty ?? 'normal';
  const diffDef = DIFFICULTIES[difficulty];
  const nextFloor = generateDungeonFloor(nextFloorNum, nextSeed, difficulty);

  state.floor = nextFloor;
  state.player.x = nextFloor.spawn.x;
  state.player.z = nextFloor.spawn.z;
  state.player.ap = state.player.maxAp;
  state.player.gauge = 100;
  state.player.defending = false;
  state.player.hp = Math.min(
    state.player.maxHp,
    state.player.hp + Math.round(state.player.maxHp * diffDef.descentHealRatio)
  );
  state.player.mp = state.player.maxMp;
  state.inCombat = false;
  state.activeActorId = 'player';
  state.selectedSkill = null;

  const bDef = BIOMES[nextFloor.biome];
  const curseInfo = nextFloor.curse
    ? ` · Проклятие: ${FLOOR_CURSES[nextFloor.curse].name}`
    : '';
  pushLog(
    state,
    `Спуск на этаж ${nextFloorNum}: ${bDef.name}${curseInfo}.`,
    nextFloor.curse ? 'boss' : 'secret'
  );
  pushEvent(state, {
    kind: 'secret',
    x: state.player.x,
    z: state.player.z,
    text: `Этаж ${nextFloorNum}`,
    isPlayer: true,
  });
}

export function attackEnemy(state: GameState, enemyId: string): boolean {
  if (state.player.hp <= 0) return false;
  if (state.inCombat && state.activeActorId !== 'player') return false;

  const enemy = state.floor.enemies.find((e) => e.id === enemyId && e.alive);
  if (!enemy) return false;

  const stats = computePlayerStats(state.player);
  const dist = chebyshev(state.player.x, state.player.z, enemy.x, enemy.z);
  if (dist > stats.attackRange) return false;
  if (dist > 1 && !hasLineOfSight(state.floor.tiles, state.player.x, state.player.z, enemy.x, enemy.z)) {
    return false;
  }

  state.player.facing = Math.atan2(enemy.x - state.player.x, enemy.z - state.player.z);

  // Trigger combat if attacking out of combat
  if (!state.inCombat) {
    enemy.alerted = true;
    updateCombatEngagement(state);
  }

  const rng = new SeededRng((state.floor.seed + state.turnNumber * 313 + enemy.hp * 17 + state.nextEventId) >>> 0);
  const isCrit = rng.next() * 100 < stats.critChance;
  const variance = rng.float(0.92, 1.08);
  const rawDmg = Math.round(stats.damage * variance * (isCrit ? 1.65 : 1));

  const weaponKind = state.player.equipment.weapon?.weaponKind ?? 'sword';
  const fx: CombatEvent['kind'] = weaponKind === 'staff' ? 'fire' : 'slash';

  applyDamageToEnemy(state, enemy, rawDmg, isCrit, fx);

  // Venom blade passive
  const venomRank = state.player.skills.venom_blade ?? 0;
  if (venomRank > 0 && enemy.alive) {
    enemy.poisonTurns = Math.max(enemy.poisonTurns, 1 + venomRank);
  }

  consumePlayerAp(state, 1);
  return true;
}

export function castPlayerSkill(
  state: GameState,
  skillId: SkillId,
  targetX?: number,
  targetZ?: number
): boolean {
  if (state.player.hp <= 0) return false;
  if (state.inCombat && state.activeActorId !== 'player') return false;

  const rank = state.player.skills[skillId] ?? 0;
  const def = SKILL_TREE.find((s) => s.id === skillId);
  if (!def || !def.isActive || rank <= 0) return false;

  const cd = state.player.cooldowns[skillId] ?? 0;
  if (cd > 0) {
    pushLog(state, `${def.name} перезаряжается (${cd} ход.).`, 'neutral');
    return false;
  }

  const mpCost = def.mpCost ?? 12;
  if (state.player.mp < mpCost) {
    pushLog(state, `Недостаточно маны для «${def.name}».`, 'neutral');
    return false;
  }

  const stats = computePlayerStats(state.player);

  if (skillId === 'void_ward') {
    state.player.mp -= mpCost;
    state.player.cooldowns[skillId] = def.cooldown ?? 3;
    const healMult = state.floor.curse === 'cursed_miasma' ? 0.75 : 1;
    state.player.ward += 38 + stats.spellPower;
    const heal = Math.round((22 + Math.round(stats.spellPower * 0.5)) * healMult);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    pushEvent(state, {
      kind: 'heal',
      x: state.player.x,
      z: state.player.z,
      text: `+${heal} ОЗ / Щит`,
      isPlayer: true,
    });
    pushLog(state, `Щит Бездны поглощает урон и восстанавливает ${heal} ОЗ.`, 'heal');
    state.selectedSkill = null;
    consumePlayerAp(state, def.apCost ?? 1);
    return true;
  }

  if (skillId === 'steel_whirl') {
    const nearby = state.floor.enemies.filter(
      (e) => e.alive && chebyshev(state.player.x, state.player.z, e.x, e.z) <= 1
    );
    if (nearby.length === 0) {
      pushLog(state, 'Рядом нет врагов для «Вихря стали».', 'neutral');
      return false;
    }
    state.player.mp -= mpCost;
    state.player.cooldowns[skillId] = def.cooldown ?? 3;
    for (const e of nearby) {
      e.shielded = false;
      applyDamageToEnemy(state, e, Math.round(stats.damage * 1.9), true, 'slash', 0.35);
    }
    state.selectedSkill = null;
    consumePlayerAp(state, def.apCost ?? 1);
    return true;
  }

  if (skillId === 'blood_cleave') {
    // Targets adjacent enemy or closest adjacent enemy
    const tx = targetX ?? state.player.x;
    const tz = targetZ ?? state.player.z;
    let primary = getEnemyAt(state, tx, tz);
    if (!primary || chebyshev(state.player.x, state.player.z, primary.x, primary.z) > 1) {
      primary = state.floor.enemies.find(
        (e) => e.alive && chebyshev(state.player.x, state.player.z, e.x, e.z) <= 1
      );
    }
    if (!primary) {
      pushLog(state, 'Подойдите вплотную к врагу для «Рассечения».', 'neutral');
      return false;
    }
    state.player.mp -= mpCost;
    state.player.cooldowns[skillId] = def.cooldown ?? 2;
    state.player.facing = Math.atan2(primary.x - state.player.x, primary.z - state.player.z);
    const mult = rank === 1 ? 1.5 : rank === 2 ? 1.8 : 2.15;
    const targets = state.floor.enemies.filter(
      (e) => e.alive && chebyshev(state.player.x, state.player.z, e.x, e.z) <= 1
    );
    for (const t of targets) {
      applyDamageToEnemy(state, t, Math.round(stats.damage * mult), t.id === primary.id, 'slash', 0.5);
    }
    state.selectedSkill = null;
    consumePlayerAp(state, def.apCost ?? 1);
    return true;
  }

  if (skillId === 'shadow_step') {
    const tx = targetX;
    const tz = targetZ;
    if (tx === undefined || tz === undefined) return false;
    if (chebyshev(state.player.x, state.player.z, tx, tz) > (def.range ?? 4)) {
      pushLog(state, 'Слишком далеко для Теневого шага.', 'neutral');
      return false;
    }
    const targetEnemy = getEnemyAt(state, tx, tz);
    let destX = tx;
    let destZ = tz;
    if (targetEnemy) {
      // Find free adjacent tile next to target enemy
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      let found = false;
      for (const [dx, dz] of dirs) {
        const ax = tx + dx;
        const az = tz + dz;
        if (
          ax >= 0 &&
          ax < state.floor.width &&
          az >= 0 &&
          az < state.floor.height &&
          isTileWalkable(state.floor.tiles[az][ax]) &&
          !getEnemyAt(state, ax, az)
        ) {
          destX = ax;
          destZ = az;
          found = true;
          break;
        }
      }
      if (!found) return false;
    } else if (!isTileWalkable(state.floor.tiles[tz][tx])) {
      return false;
    }

    state.player.mp -= mpCost;
    state.player.cooldowns[skillId] = def.cooldown ?? 2;
    state.player.x = destX;
    state.player.z = destZ;
    revealFogAround(state.floor, destX, destZ, 6);
    pushEvent(state, { kind: 'shadow', x: destX, z: destZ, text: 'Теневой шаг', isPlayer: true });
    if (targetEnemy) {
      const mult = rank === 1 ? 1.35 : rank === 2 ? 1.6 : 1.9;
      applyDamageToEnemy(state, targetEnemy, Math.round(stats.damage * mult), true, 'shadow');
    }
    updateCombatEngagement(state);
    state.selectedSkill = null;
    consumePlayerAp(state, def.apCost ?? 1);
    return true;
  }

  if (skillId === 'ash_nova') {
    let tx = targetX;
    let tz = targetZ;
    if (tx === undefined || tz === undefined) {
      // Auto-pick closest enemy within range 5
      const closest = state.floor.enemies
        .filter((e) => e.alive && chebyshev(state.player.x, state.player.z, e.x, e.z) <= 5)
        .sort(
          (a, b) =>
            manhattan(state.player.x, state.player.z, a.x, a.z) -
            manhattan(state.player.x, state.player.z, b.x, b.z)
        )[0];
      if (!closest) {
        pushLog(state, 'Нет врагов в радиусе «Вспышки Пепла».', 'neutral');
        return false;
      }
      tx = closest.x;
      tz = closest.z;
    }
    if (chebyshev(state.player.x, state.player.z, tx, tz) > (def.range ?? 5)) {
      pushLog(state, 'Цель слишком далеко для «Вспышки Пепла».', 'neutral');
      return false;
    }
    state.player.mp -= mpCost;
    state.player.cooldowns[skillId] = def.cooldown ?? 2;
    state.player.facing = Math.atan2(tx - state.player.x, tz - state.player.z);
    const dmgBase = Math.round(14 + stats.spellPower * (1.2 + rank * 0.35));
    const hitList = state.floor.enemies.filter((e) => e.alive && chebyshev(tx!, tz!, e.x, e.z) <= 1);
    if (hitList.length === 0) {
      pushEvent(state, {
        kind: 'fire',
        x: tx,
        z: tz,
        fromX: state.player.x,
        fromZ: state.player.z,
        text: 'Вспышка',
      });
    } else {
      for (const e of hitList) {
        applyDamageToEnemy(state, e, dmgBase, false, 'fire', 0.3);
      }
    }
    state.selectedSkill = null;
    consumePlayerAp(state, def.apCost ?? 1);
    return true;
  }

  return false;
}

export function drinkPotion(state: GameState): boolean {
  if (state.player.hp <= 0) return false;
  if (state.inCombat && state.activeActorId !== 'player') return false;
  if (state.player.potions <= 0) {
    pushLog(state, 'Флаконы крови закончились.', 'neutral');
    return false;
  }
  if (state.player.hp >= state.player.maxHp) {
    pushLog(state, 'Здоровье уже полное.', 'neutral');
    return false;
  }
  state.player.potions -= 1;
  const healMult = state.floor.curse === 'cursed_miasma' ? 0.75 : 1;
  const heal = Math.round(state.player.maxHp * 0.45 * healMult);
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
  pushEvent(state, {
    kind: 'heal',
    x: state.player.x,
    z: state.player.z,
    text: `+${heal} ОЗ`,
    isPlayer: true,
  });
  pushLog(state, `Выпит флакон крови (+${heal} ОЗ).`, 'heal');
  consumePlayerAp(state, 1);
  return true;
}

export function defendAndEndTurn(state: GameState): boolean {
  if (state.player.hp <= 0) return false;
  if (!state.inCombat) {
    // Out of combat: quick rest / wait
    state.player.mp = Math.min(state.player.maxMp, state.player.mp + 6);
    pushEvent(state, { kind: 'info', x: state.player.x, z: state.player.z, text: 'Ожидание', isPlayer: true });
    return true;
  }
  if (state.activeActorId !== 'player') return false;
  pushEvent(state, { kind: 'block', x: state.player.x, z: state.player.z, text: 'Стойка защиты', isPlayer: true });
  pushLog(state, 'Защитная стойка (+35% блока и ускоренный следующий ход).', 'neutral');
  endPlayerTurn(state, true);
  return true;
}

/**
 * Executes a single enemy's turn according to its distinct tactical archetype policy,
 * then advances the speed-based initiative queue.
 */
export function executeActiveEnemyTurn(state: GameState): Enemy | null {
  if (!state.inCombat || state.activeActorId === 'player' || state.player.hp <= 0) {
    return null;
  }

  const enemy = state.floor.enemies.find((e) => e.id === state.activeActorId && e.alive);
  if (!enemy) {
    advanceTurnQueue(state);
    return null;
  }

  // Clear shield from previous round
  enemy.shielded = false;

  // Apply Poison/Bleed DoT
  if (enemy.poisonTurns > 0) {
    enemy.poisonTurns -= 1;
    const dot = Math.max(3, Math.round(4 + state.floor.floorNumber * 1.5));
    enemy.hp = Math.max(0, enemy.hp - dot);
    pushEvent(state, { kind: 'poison', x: enemy.x, z: enemy.z, text: `-${dot} яд`, targetId: enemy.id });
    if (enemy.hp <= 0) {
      handleEnemyDeath(state, enemy);
      advanceTurnQueue(state);
      return enemy;
    }
  }

  const { player, floor } = state;
  enemy.facing = Math.atan2(player.x - enemy.x, player.z - enemy.z);
  const distCheb = chebyshev(enemy.x, enemy.z, player.x, player.z);

  const blocked = new Set<string>();
  for (const other of floor.enemies) {
    if (other.alive && other.id !== enemy.id) blocked.add(`${other.x},${other.z}`);
  }

  const moveTowardPlayer = (steps = 1) => {
    for (let s = 0; s < steps; s++) {
      const path = findPath(floor, enemy.x, enemy.z, player.x, player.z, blocked, 20);
      if (path.length >= 2) {
        const next = path[0];
        if (!getEnemyAt(state, next.x, next.z) && (next.x !== player.x || next.z !== player.z)) {
          enemy.x = next.x;
          enemy.z = next.z;
          enemy.facing = Math.atan2(player.x - enemy.x, player.z - enemy.z);
        }
      }
    }
  };

  const moveAwayFromPlayer = () => {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let best = { x: enemy.x, z: enemy.z, d: manhattan(enemy.x, enemy.z, player.x, player.z) };
    for (const [dx, dz] of dirs) {
      const nx = enemy.x + dx;
      const nz = enemy.z + dz;
      if (
        nx >= 0 &&
        nx < floor.width &&
        nz >= 0 &&
        nz < floor.height &&
        isTileWalkable(floor.tiles[nz][nx]) &&
        !blocked.has(`${nx},${nz}`) &&
        (nx !== player.x || nz !== player.z)
      ) {
        const d = manhattan(nx, nz, player.x, player.z);
        if (d > best.d) best = { x: nx, z: nz, d };
      }
    }
    enemy.x = best.x;
    enemy.z = best.z;
  };

  // Resolve active telegraph FIRST if enemy was winding up a heavy attack
  if (enemy.telegraphing) {
    const tg = enemy.telegraphing;
    enemy.telegraphing = undefined;
    const hit = chebyshev(player.x, player.z, tg.targetX, tg.targetZ) <= tg.radius;
    pushEvent(state, {
      kind: tg.kind === 'boss_slam' ? 'fire' : 'slash',
      x: tg.targetX,
      z: tg.targetZ,
      fromX: enemy.x,
      fromZ: enemy.z,
      text: tg.kind === 'boss_slam' ? 'РАЗЛОМ!' : 'СОКРУШЕНИЕ!',
    });
    if (hit) {
      applyDamageToPlayer(state, Math.round(enemy.damage * 1.45), enemy);
    } else {
      pushLog(state, `Вы увернулись от тяжёлой атаки (${enemy.name})!`, 'neutral');
    }
  } else {
    // Policy-driven tactical AI
    switch (enemy.policy) {
      case 'shielded': {
        if (distCheb <= 1) {
          applyDamageToPlayer(state, enemy.damage, enemy);
          if (state.turnNumber % 2 === 0) {
            enemy.shielded = true;
            pushEvent(state, { kind: 'block', x: enemy.x, z: enemy.z, text: 'Щит' });
          }
        } else {
          moveTowardPlayer(1);
          enemy.shielded = true;
        }
        break;
      }
      case 'flanker': {
        // Agile assassin: moves 2 tiles if far, strikes sharply if adjacent
        if (distCheb <= 1) {
          applyDamageToPlayer(state, enemy.damage, enemy);
        } else {
          moveTowardPlayer(distCheb > 2 ? 2 : 1);
          if (chebyshev(enemy.x, enemy.z, player.x, player.z) <= 1) {
            applyDamageToPlayer(state, Math.round(enemy.damage * 0.8), enemy);
          }
        }
        break;
      }
      case 'kiter': {
        const hasLos = hasLineOfSight(floor.tiles, enemy.x, enemy.z, player.x, player.z);
        if (distCheb <= 1) {
          moveAwayFromPlayer();
        } else if (distCheb <= enemy.range && hasLos) {
          pushEvent(state, {
            kind: 'fire',
            x: player.x,
            z: player.z,
            fromX: enemy.x,
            fromZ: enemy.z,
            text: 'Огонь',
          });
          applyDamageToPlayer(state, enemy.damage, enemy);
        } else {
          moveTowardPlayer(1);
        }
        break;
      }
      case 'charger': {
        if (distCheb <= 1) {
          // Telegraph heavy cleave so player can dodge or defend!
          enemy.telegraphing = {
            kind: 'heavy_cleave',
            targetX: player.x,
            targetZ: player.z,
            radius: 1,
          };
          pushEvent(state, { kind: 'info', x: enemy.x, z: enemy.z, text: 'Замах!' });
          pushLog(state, `${enemy.name} замахивается сокрушительным ударом — отойдите!`, 'boss');
        } else {
          moveTowardPlayer(1);
        }
        break;
      }
      case 'weaver': {
        const hasLos = hasLineOfSight(floor.tiles, enemy.x, enemy.z, player.x, player.z);
        if (distCheb <= enemy.range && hasLos) {
          const dealt = applyDamageToPlayer(state, enemy.damage, enemy);
          if (dealt > 0) {
            const heal = Math.round(dealt * 0.45);
            enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
            pushEvent(state, { kind: 'poison', x: enemy.x, z: enemy.z, text: `+${heal}` });
          }
        } else {
          moveTowardPlayer(1);
        }
        break;
      }
      case 'boss': {
        if (distCheb <= 2 && state.turnNumber % 2 === 1) {
          enemy.telegraphing = {
            kind: 'boss_slam',
            targetX: player.x,
            targetZ: player.z,
            radius: 1,
          };
          pushEvent(state, { kind: 'fire', x: enemy.x, z: enemy.z, text: 'Готовит разлом!' });
          pushLog(state, `${enemy.name} сотрясает землю — уйдите из зоны удара!`, 'boss');
        } else if (distCheb <= 2) {
          applyDamageToPlayer(state, enemy.damage, enemy);
        } else {
          moveTowardPlayer(1);
        }
        break;
      }
    }
  }

  // Armored elite affix refreshes shield periodically
  if (enemy.affix === 'armored' && state.turnNumber % 2 === 0 && !enemy.shielded) {
    enemy.shielded = true;
    pushEvent(state, { kind: 'block', x: enemy.x, z: enemy.z, text: 'Панцирь' });
  }

  enemy.gauge = Math.max(0, enemy.gauge - 100);
  if (state.player.hp > 0) {
    advanceTurnQueue(state);
  }
  return enemy;
}

// Equipment, Salvage, Skills & Crafting state operations
export function equipItemFromBag(state: GameState, itemId: string): boolean {
  const idx = state.player.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return false;
  const item = state.player.inventory[idx];
  const prev = state.player.equipment[item.slot];
  state.player.inventory.splice(idx, 1);
  if (prev) state.player.inventory.push(prev);
  state.player.equipment[item.slot] = item;
  syncPlayerCaps(state.player);
  pushLog(state, `Экипировано: ${item.name}.`, 'loot');
  return true;
}

export function salvageItemFromBag(state: GameState, itemId: string): boolean {
  const idx = state.player.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return false;
  const item = state.player.inventory[idx];
  const yieldData = getSalvageYield(item);
  state.player.inventory.splice(idx, 1);
  state.player.gold += yieldData.gold;
  for (const [m, q] of Object.entries(yieldData.materials) as [MaterialId, number][]) {
    state.player.materials[m] = (state.player.materials[m] ?? 0) + q;
  }
  pushLog(state, `Разобрано: ${item.name} (+${yieldData.gold} зол. и материалы).`, 'neutral');
  return true;
}

export function canUnlockSkill(player: PlayerState, skillId: SkillId): boolean {
  if (player.skillPoints <= 0) return false;
  const node = SKILL_TREE.find((n) => n.id === skillId);
  if (!node) return false;
  const current = player.skills[skillId] ?? 0;
  if (current >= node.maxRank) return false;
  if (node.requires && (player.skills[node.requires] ?? 0) <= 0) return false;
  return true;
}

export function unlockSkillNode(state: GameState, skillId: SkillId): boolean {
  if (!canUnlockSkill(state.player, skillId)) return false;
  const node = SKILL_TREE.find((n) => n.id === skillId)!;
  state.player.skillPoints -= 1;
  state.player.skills[skillId] = (state.player.skills[skillId] ?? 0) + 1;
  syncPlayerCaps(state.player);
  pushLog(state, `Изучен навык: ${node.name} (ранг ${state.player.skills[skillId]}).`, 'secret');
  return true;
}

export function craftItemAction(state: GameState, recipeId: string): boolean {
  const atForge = isNearRunicForge(state);
  const seed = (state.floor.seed + state.itemsCrafted * 1009 + state.turnNumber * 37 + state.player.gold) >>> 0;
  const crafted = craftFromRecipe(state.player, recipeId, state.floor.floorNumber, seed, atForge);
  if (!crafted) return false;
  state.itemsCrafted += 1;
  pushLog(
    state,
    `Выковано${atForge ? ' в Рунном Горне' : ''}: ${crafted.name}!`,
    'loot'
  );
  return true;
}

export function upgradeSlotAction(state: GameState, slot: EquipSlot): boolean {
  const ok = upgradeEquippedItem(state.player, slot);
  if (!ok) return false;
  syncPlayerCaps(state.player);
  const item = state.player.equipment[slot];
  if (item) {
    pushLog(state, `Улучшено до +${item.upgradeLevel}: ${item.name}.`, 'loot');
  }
  return true;
}
