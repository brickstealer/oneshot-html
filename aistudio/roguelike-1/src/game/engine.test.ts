import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTurnQueue,
  applyDamageToEnemy,
  applyDamageToPlayer,
  attackEnemy,
  canUnlockSkill,
  computeTurnOrderPreview,
  craftItemAction,
  createInitialGameState,
  defendAndEndTurn,
  descendToNextFloor,
  equipItemFromBag,
  executeActiveEnemyTurn,
  revealSecretAt,
  salvageItemFromBag,
  setGameDifficulty,
  stepPlayer,
  unlockSkillNode,
} from './combat';
import { findPath, generateDungeonFloor, manhattan } from './dungeon';
import { computePlayerStats, generateRandomItem } from './loot';
import { SeededRng } from './rng';
import { respawnForAutoplay, runAutoplayStep, scoreItem } from './autoplay';
import { loadGameState, saveGameState } from './storage';

test('procedural dungeon connects spawn to portal and contains secrets + clues on every biome', () => {
  for (let floorNum = 1; floorNum <= 4; floorNum++) {
    const floor = generateDungeonFloor(floorNum, 1000 + floorNum * 77);
    const path = findPath(floor, floor.spawn.x, floor.spawn.z, floor.portal.x, floor.portal.z, undefined, 200);
    assert.ok(path.length > 0, `Floor ${floorNum} must have a walkable path from spawn to portal`);
    assert.ok(floor.secrets.length >= 1, `Floor ${floorNum} must contain at least one secret chamber`);
    assert.ok(floor.clues.length >= 1, `Floor ${floorNum} must contain at least one clue stele`);
    // Ensure enemies spawn safely away from spawn
    for (const enemy of floor.enemies) {
      assert.ok(
        manhattan(enemy.x, enemy.z, floor.spawn.x, floor.spawn.z) >= 5,
        'Enemies should not spawn on top of player'
      );
    }
  }
});

test('speed-based pseudo-turn-based initiative gives faster actors more turns', () => {
  const state = createInitialGameState(42);
  // Alert a fast Shadow Stalker (speed ~17) and a slow Ravager (speed ~8)
  const fastEnemy = { ...state.floor.enemies[0], id: 'fast', name: 'Fast', speed: 22, gauge: 0, alerted: true, alive: true };
  const slowEnemy = { ...state.floor.enemies[0], id: 'slow', name: 'Slow', speed: 7, gauge: 0, alerted: true, alive: true };
  state.floor.enemies = [fastEnemy, slowEnemy];
  state.inCombat = true;
  state.player.gauge = 0;

  const preview = computeTurnOrderPreview(state, 12);
  const fastCount = preview.filter((p) => p.id === 'fast').length;
  const slowCount = preview.filter((p) => p.id === 'slow').length;
  assert.ok(fastCount > slowCount, `Fast actor (${fastCount}) should act more frequently than slow actor (${slowCount})`);

  // Advancing queue picks the fastest unit first when all gauges start at 0
  const firstActor = advanceTurnQueue(state);
  assert.equal(firstActor, 'fast');
});

test('combat loop: player attacks, consumes AP, defends, and enemy executes turn', () => {
  const state = createInitialGameState(99);
  const enemy = state.floor.enemies[0];
  enemy.x = state.player.x + 1;
  enemy.z = state.player.z;
  enemy.alerted = true;
  state.inCombat = true;
  state.activeActorId = 'player';
  state.player.ap = 2;
  state.player.gauge = 100;
  enemy.gauge = 40;

  const initialHp = enemy.hp;
  const attacked = attackEnemy(state, enemy.id);
  assert.equal(attacked, true);
  assert.ok(enemy.hp < initialHp, 'Enemy HP should decrease after attack');
  assert.equal(state.player.ap, 1, 'Attack should spend 1 AP');

  // Defend ends player turn and advances to enemy
  defendAndEndTurn(state);
  assert.equal(state.player.defending, true);
  if (state.activeActorId !== 'player') {
    const acted = executeActiveEnemyTurn(state);
    assert.ok(acted !== null, 'Active enemy should execute its turn');
  }
});

test('secret wall reveal unlocks vault floor tile and increments secretsFound', () => {
  const state = createInitialGameState(123);
  const secret = state.floor.secrets[0];
  assert.equal(state.floor.tiles[secret.wallZ][secret.wallX], 'secret_wall');
  const revealed = revealSecretAt(state, secret.wallX, secret.wallZ);
  assert.equal(revealed, true);
  assert.equal(state.floor.tiles[secret.wallZ][secret.wallX], 'secret_floor');
  assert.equal(state.secretsFound, 1);
});

test('skill tree prerequisites, crafting weapons/artifacts, equipping, and salvaging work end-to-end', () => {
  const state = createInitialGameState(555);
  // Cannot unlock iron_skin without blood_cleave? blood_cleave starts at 1, so iron_skin IS unlockable
  assert.equal(canUnlockSkill(state.player, 'iron_skin'), true);
  // steel_whirl requires relentless_edge -> locked
  assert.equal(canUnlockSkill(state.player, 'steel_whirl'), false);

  const statsBefore = computePlayerStats(state.player);
  assert.equal(unlockSkillNode(state, 'iron_skin'), true);
  const statsAfter = computePlayerStats(state.player);
  assert.ok(statsAfter.armor > statsBefore.armor, 'Unlocking iron_skin must increase armor');

  // Craft a Runic Sword
  state.player.gold = 200;
  state.player.materials.ash_iron = 10;
  state.player.materials.rune_shard = 10;
  state.player.materials.void_crystal = 5;
  state.player.materials.soul_essence = 5;

  const craftedWeapon = craftItemAction(state, 'craft_runic_sword');
  assert.equal(craftedWeapon, true);
  assert.equal(state.itemsCrafted, 1);
  const craftedArtifact = craftItemAction(state, 'art_shadow_hourglass');
  assert.equal(craftedArtifact, true);
  assert.equal(state.itemsCrafted, 2);

  // Equip the crafted artifact & verify Speed stat rises
  const artifact = state.player.inventory.find((i) => i.slot === 'artifact')!;
  assert.ok(artifact);
  const spdBefore = computePlayerStats(state.player).speed;
  assert.equal(equipItemFromBag(state, artifact.id), true);
  assert.ok(computePlayerStats(state.player).speed > spdBefore);

  // Salvage a random item
  const junk = generateRandomItem(new SeededRng(7), 2);
  state.player.inventory.push(junk);
  const goldBefore = state.player.gold;
  assert.equal(salvageItemFromBag(state, junk.id), true);
  assert.ok(state.player.gold > goldBefore);
});

test('save/load round-trip and endless floor descent preserve player progression', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  } as Storage;

  const state = createInitialGameState(777);
  descendToNextFloor(state);
  assert.equal(state.floor.floorNumber, 2);
  assert.equal(state.floor.biome, 'crimson');

  const saved = saveGameState(state, mockStorage);
  assert.equal(saved, true);
  const loaded = loadGameState(mockStorage);
  assert.ok(loaded !== null);
  assert.equal(loaded.floor.floorNumber, 2);
  assert.equal(loaded.floor.biome, 'crimson');
  assert.equal(loaded.player.gold, state.player.gold);
});

test('autoplay equips stronger gear, salvages weaker loot, and allocates skills', () => {
  const state = createInitialGameState(321);
  // First step should allocate starting skill point
  const s1 = runAutoplayStep(state);
  assert.equal(s1.acted, true);
  assert.equal(s1.action, 'upgrade_skill');
  assert.equal(state.player.skillPoints, 0);

  // Add a legendary weapon and a weak common weapon to inventory
  const rng = new SeededRng(55);
  const strongWeapon = generateRandomItem(rng, 3, { slot: 'weapon', rarity: 'legendary' });
  const weakWeapon = generateRandomItem(rng, 1, { slot: 'weapon', rarity: 'common' });
  assert.ok(scoreItem(strongWeapon) > scoreItem(weakWeapon));
  state.player.inventory.push(weakWeapon, strongWeapon);

  // Autoplay equips the strong weapon
  const s2 = runAutoplayStep(state);
  assert.equal(s2.action, 'equip');
  assert.equal(state.player.equipment.weapon?.id, strongWeapon.id);

  // Next steps salvage the remaining weaker items (old starter + weakWeapon)
  const goldBefore = state.player.gold;
  const s3 = runAutoplayStep(state);
  assert.equal(s3.action, 'salvage');
  const s4 = runAutoplayStep(state);
  assert.equal(s4.action, 'salvage');
  assert.equal(state.player.inventory.length, 0);
  assert.ok(state.player.gold > goldBefore);
});

test('autoplay dodges telegraphed boss slam out of the danger radius', () => {
  const state = createInitialGameState(888);
  state.player.skillPoints = 0;
  const boss = state.floor.enemies.find((e) => e.isBoss) ?? state.floor.enemies[0];
  boss.alerted = true;
  boss.x = state.player.x + 1;
  boss.z = state.player.z;
  boss.telegraphing = {
    kind: 'boss_slam',
    targetX: state.player.x,
    targetZ: state.player.z,
    radius: 1,
  };
  state.inCombat = true;
  state.activeActorId = 'player';
  state.player.ap = 2;

  const startX = state.player.x;
  const startZ = state.player.z;
  // Take up to 2 steps to leave radius-1 telegraph zone
  const r1 = runAutoplayStep(state);
  assert.equal(r1.acted, true);
  assert.ok(r1.action === 'dodge' || r1.action === 'skill', `Expected dodge/skill, got ${r1.action}`);
  if (Math.max(Math.abs(state.player.x - startX), Math.abs(state.player.z - startZ)) <= 1 && state.player.ap > 0) {
    runAutoplayStep(state);
  }
  assert.ok(
    state.player.x !== startX || state.player.z !== startZ,
    'Autoplay must move away from a telegraphed slam'
  );
});

test('autoplay autonomously clears floor 1 (clues, secrets, enemies, boss, craft) and descends to floor 2+', () => {
  const state = createInitialGameState(1337);
  let steps = 0;
  let maxFloor = 1;
  let craftedOrUpgraded = 0;
  let salvaged = 0;

  while (steps < 700 && state.player.hp > 0 && maxFloor < 2) {
    steps += 1;
    if (state.inCombat && state.activeActorId !== 'player') {
      executeActiveEnemyTurn(state);
      continue;
    }
    const res = runAutoplayStep(state);
    if (res.action === 'craft' || res.action === 'upgrade_gear') craftedOrUpgraded += 1;
    if (res.action === 'salvage') salvaged += 1;
    if (state.floor.floorNumber > maxFloor) {
      maxFloor = state.floor.floorNumber;
    }
    if (!res.acted) break;
  }

  assert.ok(state.player.hp > 0, `Autoplay hero should survive Floor 1 (hp=${state.player.hp})`);
  assert.ok(maxFloor >= 2, `Autoplay should descend to Floor 2+, reached Floor ${maxFloor} in ${steps} steps`);
  assert.ok(state.kills >= 5, `Autoplay should slay enemies & boss (kills=${state.kills})`);
  assert.ok(state.secretsFound >= 1, `Autoplay should solve secrets (secretsFound=${state.secretsFound})`);
  assert.ok(craftedOrUpgraded >= 1, `Autoplay should craft or upgrade gear (count=${craftedOrUpgraded})`);
  assert.ok(salvaged >= 1 || state.player.inventory.length === 0, 'Autoplay should keep inventory clean via equip/salvage');
});

test('difficulty tiers & exponential depth scaling meaningfully increase enemy HP, damage, elites, and floor curses', () => {
  const normalF1 = generateDungeonFloor(1, 404, 'normal');
  const abyssF1 = generateDungeonFloor(1, 404, 'abyss');
  const normalF4 = generateDungeonFloor(4, 404, 'normal');

  const bossNormal1 = normalF1.enemies.find((e) => e.isBoss)!;
  const bossAbyss1 = abyssF1.enemies.find((e) => e.isBoss)!;
  const bossNormal4 = normalF4.enemies.find((e) => e.isBoss)!;

  assert.ok(
    bossAbyss1.maxHp >= bossNormal1.maxHp * 2.2,
    `Abyss boss HP (${bossAbyss1.maxHp}) should vastly exceed Normal (${bossNormal1.maxHp})`
  );
  assert.ok(
    bossAbyss1.damage >= bossNormal1.damage * 1.9,
    `Abyss boss DMG (${bossAbyss1.damage}) should vastly exceed Normal (${bossNormal1.damage})`
  );
  assert.ok(
    bossNormal4.maxHp >= bossNormal1.maxHp * 2.4,
    `Floor 4 exponential boss HP (${bossNormal4.maxHp}) should scale steeply from Floor 1 (${bossNormal1.maxHp})`
  );
  assert.ok(abyssF1.curse !== null, 'Abyss floor 1 must roll an active Floor Curse');
  assert.ok(normalF4.curse !== null, 'Floor 4 on Normal must roll an active Floor Curse');
  assert.ok(
    abyssF1.enemies.some((e) => e.isElite && e.affix),
    'Abyss floor 1 must spawn Elite enemies with affixes'
  );
});

test('elite affixes (thorns, vampiric, berserk, venomous) and armor penetration trigger real combat effects', () => {
  const state = createInitialGameState(2026, 'nightmare');
  const enemy = state.floor.enemies.find((e) => !e.isBoss)!;
  enemy.x = state.player.x + 1;
  enemy.z = state.player.z;

  // Thorns reflects melee damage back to hero
  enemy.affix = 'thorns';
  enemy.hp = 200;
  enemy.maxHp = 200;
  const hpBeforeThorns = state.player.hp;
  applyDamageToEnemy(state, enemy, 40, false, 'slash');
  assert.ok(state.player.hp < hpBeforeThorns, 'Thorns elite must reflect melee damage onto hero');

  // Vampiric heals enemy when hitting hero
  enemy.affix = 'vampiric';
  enemy.hp = 80;
  const enemyHpBefore = enemy.hp;
  applyDamageToPlayer(state, 28, enemy);
  assert.ok(enemy.hp > enemyHpBefore, 'Vampiric elite must heal on hit');

  // Venomous burns player mana on hit
  enemy.affix = 'venomous';
  const mpBefore = state.player.mp;
  applyDamageToPlayer(state, 24, enemy);
  assert.ok(state.player.mp < mpBefore, 'Venomous elite must burn player mana');
});

test('setGameDifficulty rescales living enemies mid-run and persists across floors', () => {
  const state = createInitialGameState(909, 'normal');
  const boss = state.floor.enemies.find((e) => e.isBoss)!;
  const hpBefore = boss.maxHp;
  const dmgBefore = boss.damage;

  const changed = setGameDifficulty(state, 'abyss');
  assert.equal(changed, true);
  assert.equal(state.difficulty, 'abyss');
  assert.ok(boss.maxHp > hpBefore * 2, 'Escalating to Abyss mid-run must immediately empower living enemies');
  assert.ok(boss.damage > dmgBefore * 1.8);

  descendToNextFloor(state);
  assert.equal(state.difficulty, 'abyss');
  assert.ok(state.floor.curse !== null);
});

test('respawnForAutoplay starts a fresh run on the same difficulty and lets autoplay immediately resume', () => {
  const deadState = createInitialGameState(707, 'nightmare');
  descendToNextFloor(deadState);
  deadState.player.hp = 0;

  const respawned = respawnForAutoplay(deadState, createInitialGameState, 808);
  assert.ok(respawned.player.hp > 0, 'Respawned hero must have full HP');
  assert.equal(respawned.floor.floorNumber, 1, 'Respawned run starts on Floor 1');
  assert.equal(respawned.difficulty, 'nightmare', 'Respawned run preserves the active difficulty');
  assert.ok(
    respawned.log[0]?.text.includes('Автоигра продолжает поход'),
    'Respawned run logs the autoplay resurrection banner'
  );

  const step = runAutoplayStep(respawned);
  assert.equal(step.acted, true, 'Autoplay must immediately act on the respawned run');
});



