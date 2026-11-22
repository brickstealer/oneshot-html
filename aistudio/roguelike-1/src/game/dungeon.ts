import {
  BIOMES,
  DIFFICULTIES,
  ENEMY_AFFIX_LIST,
  ENEMY_AFFIXES,
  ENEMY_TEMPLATES,
  FLOOR_CURSE_LIST,
  getBiomeForFloor,
} from './data';
import { generateRandomItem, nextUid } from './loot';
import { SeededRng } from './rng';
import {
  ClueStele,
  DifficultyId,
  DungeonFloor,
  Enemy,
  EnemyAffixId,
  EnemyArchetypeId,
  FloorCurseId,
  GroundLoot,
  MaterialId,
  PropPlacement,
  Room,
  SecretSpot,
  TileType,
} from './types';

export const FLOOR_W = 28;
export const FLOOR_H = 28;

export function isTileWalkable(tile: TileType): boolean {
  return (
    tile === 'floor' ||
    tile === 'secret_floor' ||
    tile === 'portal' ||
    tile === 'forge' ||
    tile === 'hazard'
  );
}

export function manhattan(ax: number, az: number, bx: number, bz: number): number {
  return Math.abs(ax - bx) + Math.abs(az - bz);
}

export function chebyshev(ax: number, az: number, bx: number, bz: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(az - bz));
}

function getCardinalRu(dx: number, dz: number): string {
  if (Math.abs(dx) > Math.abs(dz)) {
    return dx > 0 ? 'на востоке' : 'на западе';
  }
  return dz > 0 ? 'на юге' : 'на севере';
}

function getQuadrantRu(x: number, z: number, w: number, h: number): string {
  const ns = z < h * 0.45 ? 'северной' : z > h * 0.55 ? 'южной' : 'центральной';
  const ew = x < w * 0.45 ? 'западной' : x > w * 0.55 ? 'восточной' : '';
  if (ew && ns !== 'центральной') return `${ns}-${ew} части`;
  if (ew) return `${ew} части`;
  return `${ns} части`;
}

function carveRect(tiles: TileType[][], x: number, z: number, w: number, h: number, type: TileType = 'floor') {
  for (let rz = z; rz < z + h; rz++) {
    for (let rx = x; rx < x + w; rx++) {
      if (rx >= 1 && rx < FLOOR_W - 1 && rz >= 1 && rz < FLOOR_H - 1) {
        tiles[rz][rx] = type;
      }
    }
  }
}

function carveWideCorridor(tiles: TileType[][], ax: number, az: number, bx: number, bz: number) {
  let x = ax;
  let z = az;
  while (x !== bx) {
    carveRect(tiles, x, z, 2, 2, 'floor');
    x += x < bx ? 1 : -1;
  }
  while (z !== bz) {
    carveRect(tiles, x, z, 2, 2, 'floor');
    z += z < bz ? 1 : -1;
  }
  carveRect(tiles, bx, bz, 2, 2, 'floor');
}

export function hasLineOfSight(
  tiles: TileType[][],
  x0: number,
  z0: number,
  x1: number,
  z1: number
): boolean {
  let cx = x0;
  let cz = z0;
  const dx = Math.abs(x1 - x0);
  const dz = Math.abs(z1 - z0);
  const sx = x0 < x1 ? 1 : -1;
  const sz = z0 < z1 ? 1 : -1;
  let err = dx - dz;

  while (cx !== x1 || cz !== z1) {
    const e2 = err * 2;
    if (e2 > -dz) {
      err -= dz;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cz += sz;
    }
    if (cx === x1 && cz === z1) return true;
    if (cz < 0 || cz >= tiles.length || cx < 0 || cx >= tiles[0].length) return false;
    const t = tiles[cz][cx];
    if (t === 'wall' || t === 'void' || t === 'secret_wall' || t === 'pillar') {
      return false;
    }
  }
  return true;
}

export function findPath(
  floor: DungeonFloor,
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  blockedSet?: Set<string>,
  maxSteps = 48
): { x: number; z: number }[] {
  if (startX === goalX && startZ === goalZ) return [];
  if (goalX < 0 || goalX >= floor.width || goalZ < 0 || goalZ >= floor.height) return [];

  const key = (x: number, z: number) => `${x},${z}`;
  const open: { x: number; z: number; g: number; f: number }[] = [
    { x: startX, z: startZ, g: 0, f: manhattan(startX, startZ, goalX, goalZ) },
  ];
  const cameFrom = new Map<string, { x: number; z: number }>();
  const gScore = new Map<string, number>([[key(startX, startZ), 0]]);
  const closed = new Set<string>();

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let iterations = 0;
  while (open.length > 0 && iterations < 500) {
    iterations += 1;
    open.sort((a, b) => a.f - b.f);
    const current = open.shift()!;
    const ck = key(current.x, current.z);
    if (current.x === goalX && current.z === goalZ) {
      const path: { x: number; z: number }[] = [];
      let cur = { x: goalX, z: goalZ };
      while (cur.x !== startX || cur.z !== startZ) {
        path.push(cur);
        const prev = cameFrom.get(key(cur.x, cur.z));
        if (!prev) break;
        cur = prev;
      }
      path.reverse();
      return path.slice(0, maxSteps);
    }
    closed.add(ck);

    for (const [dx, dz] of dirs) {
      const nx = current.x + dx;
      const nz = current.z + dz;
      if (nx < 0 || nx >= floor.width || nz < 0 || nz >= floor.height) continue;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;
      const isGoal = nx === goalX && nz === goalZ;
      if (!isTileWalkable(floor.tiles[nz][nx])) continue;
      if (!isGoal && blockedSet?.has(nk)) continue;

      const tentativeG = current.g + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { x: current.x, z: current.z });
        gScore.set(nk, tentativeG);
        const f = tentativeG + manhattan(nx, nz, goalX, goalZ);
        const existing = open.find((o) => o.x === nx && o.z === nz);
        if (existing) {
          existing.g = tentativeG;
          existing.f = f;
        } else {
          open.push({ x: nx, z: nz, g: tentativeG, f });
        }
      }
    }
  }
  return [];
}

function createEnemy(
  rng: SeededRng,
  archetype: EnemyArchetypeId,
  x: number,
  z: number,
  floorNumber: number,
  difficulty: DifficultyId,
  curse: FloorCurseId | null,
  forceElite = false
): Enemy {
  const tpl = ENEMY_TEMPLATES[archetype];
  const diff = DIFFICULTIES[difficulty];
  const depth = Math.max(0, floorNumber - 1);

  // Exponential depth curve so deeper floors stay dangerous against upgraded/legendary gear
  const hpDepthScale = Math.pow(1.34, depth);
  const dmgDepthScale = Math.pow(1.26, depth);

  const isBoss = Boolean(tpl.isBoss);
  const eliteChance = Math.min(0.85, diff.eliteChance + depth * 0.05);
  const isElite =
    forceElite ||
    (!isBoss && floorNumber >= diff.eliteStartFloor && rng.next() < eliteChance);

  let affix: EnemyAffixId | undefined;
  if (isElite || (isBoss && (floorNumber >= 2 || difficulty === 'nightmare' || difficulty === 'abyss'))) {
    affix = rng.pick(ENEMY_AFFIX_LIST);
  }

  const eliteHpMult = isElite ? 1.52 : isBoss && depth > 0 ? 1.2 : 1.0;
  const eliteDmgMult = isElite ? 1.25 : 1.0;
  const curseHpMult = curse === 'iron_oath' ? 1.15 : 1.0;
  const curseDmgMult = curse === 'blood_moon' ? 1.2 : 1.0;
  const curseArmorMult = curse === 'iron_oath' ? 1.3 : 1.0;
  const curseSpeedBonus = curse === 'haste_rift' ? 3 : 0;

  let maxHp = Math.round(tpl.baseHp * hpDepthScale * diff.hpMult * eliteHpMult * curseHpMult);
  let damage = Math.round(tpl.baseDamage * dmgDepthScale * diff.dmgMult * eliteDmgMult * curseDmgMult);
  let armor = Math.round(
    (tpl.baseArmor + depth * 1.45 + Math.pow(depth, 1.35) * 0.55 + (isElite ? 2 : 0)) *
      diff.armorMult *
      curseArmorMult
  );
  let speed =
    tpl.baseSpeed +
    Math.floor(depth * 0.85) +
    diff.speedBonus +
    (isElite ? 2 : 0) +
    curseSpeedBonus;
  let startGauge = rng.int(8, 34);

  if (affix === 'armored') {
    armor = Math.round(armor * 1.45) + 2;
  } else if (affix === 'swift') {
    speed += 5;
    startGauge = Math.min(88, startGauge + 42);
  } else if (affix === 'berserk') {
    maxHp = Math.round(maxHp * 1.1);
  }

  const rewardMult =
    diff.rewardMult * (isElite ? 1.65 : 1.0) * (curse === 'blood_moon' ? 1.25 : 1.0);
  const namePrefix = affix ? `${ENEMY_AFFIXES[affix].prefix} ` : '';

  return {
    id: nextUid('enemy'),
    archetype,
    name: `${namePrefix}${tpl.name}`,
    policy: tpl.policy,
    x,
    z,
    facing: rng.float(0, Math.PI * 2),
    hp: maxHp,
    maxHp,
    damage,
    armor,
    speed,
    range: tpl.range,
    gauge: startGauge,
    alerted: false,
    isBoss,
    isElite,
    affix,
    shielded: affix === 'armored',
    bleedTurns: 0,
    poisonTurns: 0,
    alive: true,
    xpReward: Math.round(tpl.xp * (1 + depth * 0.3) * rewardMult),
    goldReward: Math.round(tpl.gold * (1 + depth * 0.3) * rewardMult),
  };
}

export function generateDungeonFloor(
  floorNumber: number,
  seed: number,
  difficulty: DifficultyId = 'normal'
): DungeonFloor {
  const rng = new SeededRng(seed);
  const biome = getBiomeForFloor(floorNumber);
  const biomeDef = BIOMES[biome];
  const diff = DIFFICULTIES[difficulty];
  const curse: FloorCurseId | null =
    floorNumber >= diff.curseStartFloor ? rng.pick(FLOOR_CURSE_LIST) : null;

  const tiles: TileType[][] = Array.from({ length: FLOOR_H }, () =>
    Array.from({ length: FLOOR_W }, () => 'void' as TileType)
  );
  const explored: boolean[][] = Array.from({ length: FLOOR_H }, () =>
    Array.from({ length: FLOOR_W }, () => false)
  );

  // 1. Place 6-7 non-overlapping rooms in a crisp spatial grid so rooms have distinct landmarks
  const rooms: Room[] = [];
  const slots = [
    { xMin: 2, zMin: 2, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 11, zMin: 2, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 19, zMin: 2, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 2, zMin: 11, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 11, zMin: 11, wRange: [6, 7], hRange: [6, 7] },
    { xMin: 19, zMin: 11, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 3, zMin: 19, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 11, zMin: 19, wRange: [5, 6], hRange: [5, 6] },
    { xMin: 19, zMin: 19, wRange: [5, 6], hRange: [5, 6] },
  ];

  // Pick 7 rooms, always including top-left (spawn) and bottom-right (portal)
  const chosenIndices = [0, 8];
  const midPool = rng.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, 5);
  chosenIndices.push(...midPool);

  chosenIndices.forEach((slotIdx, idx) => {
    const s = slots[slotIdx];
    const w = rng.int(s.wRange[0], s.wRange[1]);
    const h = rng.int(s.hRange[0], s.hRange[1]);
    const x = Math.min(FLOOR_W - w - 2, s.xMin + rng.int(0, 1));
    const z = Math.min(FLOOR_H - h - 2, s.zMin + rng.int(0, 1));
    const kind =
      slotIdx === 0 ? 'spawn' : slotIdx === 8 ? 'portal' : idx === 2 ? 'forge' : 'normal';
    const room: Room = {
      id: idx,
      x,
      z,
      w,
      h,
      cx: x + Math.floor(w / 2),
      cz: z + Math.floor(h / 2),
      kind,
    };
    rooms.push(room);
    carveRect(tiles, x, z, w, h, 'floor');
  });

  // 2. Connect rooms via MST + 2 extra loops with 2-wide corridors (guaranteed open paths)
  const connected = [rooms[0]];
  const remaining = rooms.slice(1);
  while (remaining.length > 0) {
    let bestDist = Infinity;
    let bestA = connected[0];
    let bestBIdx = 0;
    for (const a of connected) {
      remaining.forEach((b, i) => {
        const d = manhattan(a.cx, a.cz, b.cx, b.cz);
        if (d < bestDist) {
          bestDist = d;
          bestA = a;
          bestBIdx = i;
        }
      });
    }
    const nextRoom = remaining.splice(bestBIdx, 1)[0];
    carveWideCorridor(tiles, bestA.cx, bestA.cz, nextRoom.cx, nextRoom.cz);
    connected.push(nextRoom);
  }
  // Extra loop corridors for tactical flanking
  if (rooms.length >= 5) {
    carveWideCorridor(tiles, rooms[1].cx, rooms[1].cz, rooms[3].cx, rooms[3].cz);
    carveWideCorridor(tiles, rooms[2].cx, rooms[2].cz, rooms[4].cx, rooms[4].cz);
  }

  // 3. Surround all floor tiles with stone walls
  for (let z = 1; z < FLOOR_H - 1; z++) {
    for (let x = 1; x < FLOOR_W - 1; x++) {
      if (tiles[z][x] !== 'void') continue;
      let touchesFloor = false;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (tiles[z + dz][x + dx] === 'floor') {
            touchesFloor = true;
            break;
          }
        }
        if (touchesFloor) break;
      }
      if (touchesFloor) tiles[z][x] = 'wall';
    }
  }

  // 4. Carve a guaranteed Secret Chamber behind a disguised 'secret_wall'
  const secrets: SecretSpot[] = [];
  const candidateSecretRooms = rooms.filter((r) => r.kind !== 'spawn' && r.kind !== 'portal');
  const tryDirs = [
    { dx: 1, dz: 0 },
    { dx: -1, dz: 0 },
    { dx: 0, dz: 1 },
    { dx: 0, dz: -1 },
  ];

  let placedSecret = false;
  for (const room of rng.shuffle([...candidateSecretRooms, ...rooms])) {
    if (placedSecret) break;
    for (const dir of rng.shuffle([...tryDirs])) {
      const wallX =
        dir.dx === 1 ? room.x + room.w : dir.dx === -1 ? room.x - 1 : room.cx;
      const wallZ =
        dir.dz === 1 ? room.z + room.h : dir.dz === -1 ? room.z - 1 : room.cz;
      const vaultX = wallX + dir.dx;
      const vaultZ = wallZ + dir.dz;

      if (
        vaultX >= 2 &&
        vaultX <= FLOOR_W - 3 &&
        vaultZ >= 2 &&
        vaultZ <= FLOOR_H - 3 &&
        tiles[wallZ]?.[wallX] === 'wall' &&
        (tiles[vaultZ]?.[vaultX] === 'void' || tiles[vaultZ]?.[vaultX] === 'wall')
      ) {
        // Ensure surrounding tiles of vault become walls
        tiles[wallZ][wallX] = 'secret_wall';
        tiles[vaultZ][vaultX] = 'secret_floor';
        // Carve 1 extra vault tile if void so it feels like an alcove
        const sideX = vaultX + (dir.dz !== 0 ? 1 : 0);
        const sideZ = vaultZ + (dir.dx !== 0 ? 1 : 0);
        if (
          sideX >= 2 &&
          sideX <= FLOOR_W - 3 &&
          sideZ >= 2 &&
          sideZ <= FLOOR_H - 3 &&
          tiles[sideZ][sideX] === 'void'
        ) {
          tiles[sideZ][sideX] = 'secret_floor';
        }
        for (let ez = vaultZ - 1; ez <= vaultZ + 1; ez++) {
          for (let ex = vaultX - 1; ex <= vaultX + 1; ex++) {
            if (tiles[ez]?.[ex] === 'void') tiles[ez][ex] = 'wall';
          }
        }
        if (tiles[sideZ]?.[sideX] === 'secret_floor') {
          for (let ez = sideZ - 1; ez <= sideZ + 1; ez++) {
            for (let ex = sideX - 1; ex <= sideX + 1; ex++) {
              if (tiles[ez]?.[ex] === 'void') tiles[ez][ex] = 'wall';
            }
          }
        }

        secrets.push({
          id: `secret_${floorNumber}_1`,
          wallX,
          wallZ,
          vaultX,
          vaultZ,
          landmarkName: getQuadrantRu(wallX, wallZ, FLOOR_W, FLOOR_H),
          directionRu: getCardinalRu(dir.dx, dir.dz),
          revealed: false,
        });
        placedSecret = true;
        break;
      }
    }
  }

  // Fallback secret wall if perimeter was tight
  if (!placedSecret) {
    const r = rooms[Math.min(2, rooms.length - 1)];
    const wx = r.x;
    const wz = r.z;
    tiles[wz][wx] = 'secret_wall';
    secrets.push({
      id: `secret_${floorNumber}_1`,
      wallX: wx,
      wallZ: wz,
      vaultX: r.cx,
      vaultZ: r.cz,
      landmarkName: getQuadrantRu(wx, wz, FLOOR_W, FLOOR_H),
      directionRu: 'у края залы',
      revealed: false,
    });
  }

  // 5. Key landmarks: Spawn, Portal, Forge
  const spawnRoom = rooms.find((r) => r.kind === 'spawn')!;
  const portalRoom = rooms.find((r) => r.kind === 'portal')!;
  const forgeRoom = rooms.find((r) => r.kind === 'forge') ?? null;

  const spawn = { x: spawnRoom.cx, z: spawnRoom.cz };
  const portal = { x: portalRoom.cx, z: portalRoom.cz };
  tiles[portal.z][portal.x] = 'portal';

  let forge: { x: number; z: number } | null = null;
  if (forgeRoom) {
    forge = { x: forgeRoom.cx, z: forgeRoom.cz };
    tiles[forge.z][forge.x] = 'forge';
  }

  const occupied = new Set<string>([
    `${spawn.x},${spawn.z}`,
    `${portal.x},${portal.z}`,
  ]);
  if (forge) occupied.add(`${forge.x},${forge.z}`);
  secrets.forEach((s) => {
    occupied.add(`${s.wallX},${s.wallZ}`);
    occupied.add(`${s.vaultX},${s.vaultZ}`);
  });

  // 6. Place 2 Inscribed Clue Steles pointing to the floor's secret!
  const clues: ClueStele[] = [];
  const mainSecret = secrets[0];
  const clueTexts = [
    `«Камень в ${mainSecret.landmarkName} хранит трещину ${mainSecret.directionRu}. Коснись рунного шва, и стена уступит».`,
    `«Ищи мерцающую золотую трещину в стене (координаты сектора: ${mainSecret.landmarkName}, стена ${mainSecret.directionRu}). За ней сокрыта реликвия».`,
  ];

  // Clue 1 always near spawn room so player sees a clue early!
  const clue1Pos = { x: spawnRoom.x + 1, z: spawnRoom.z + 1 };
  if (tiles[clue1Pos.z][clue1Pos.x] === 'floor' && !occupied.has(`${clue1Pos.x},${clue1Pos.z}`)) {
    occupied.add(`${clue1Pos.x},${clue1Pos.z}`);
    clues.push({
      id: `clue_${floorNumber}_1`,
      x: clue1Pos.x,
      z: clue1Pos.z,
      title: 'Высеченная стела стража',
      text: clueTexts[0],
      discovered: false,
      pointsToSecretId: mainSecret.id,
    });
  }

  // Clue 2 in another mid room
  const secondClueRoom = rooms.find(
    (r) => r.kind !== 'spawn' && r.kind !== 'portal' && r.id !== forgeRoom?.id
  );
  if (secondClueRoom) {
    const cx = secondClueRoom.x + 1;
    const cz = secondClueRoom.z + secondClueRoom.h - 2;
    if (tiles[cz][cx] === 'floor' && !occupied.has(`${cx},${cz}`)) {
      occupied.add(`${cx},${cz}`);
      clues.push({
        id: `clue_${floorNumber}_2`,
        x: cx,
        z: cz,
        title: 'Скрижаль пепла',
        text: clueTexts[1],
        discovered: false,
        pointsToSecretId: mainSecret.id,
      });
    }
  }

  // 7. Place Secret Relic Chest inside the Secret Vault + regular loot chests & ground items
  const loot: GroundLoot[] = [];
  if (mainSecret) {
    const secretArtifact = generateRandomItem(rng, floorNumber + 1, {
      rarity: rng.next() < 0.45 ? 'legendary' : 'epic',
      slot: rng.next() < 0.5 ? 'artifact' : 'weapon',
    });
    loot.push({
      id: nextUid('relic'),
      x: mainSecret.vaultX,
      z: mainSecret.vaultZ,
      kind: 'relic_chest',
      item: secretArtifact,
      gold: 45 + floorNumber * 20,
      materials: {
        void_crystal: 1 + Math.floor(floorNumber / 2),
        soul_essence: 2,
        rune_shard: 2,
      },
      opened: false,
    });
  }

  // Place 3-4 treasure chests / loot drops across non-spawn rooms
  const lootRooms = rooms.filter((r) => r.kind !== 'spawn');
  for (let i = 0; i < Math.min(4, lootRooms.length); i++) {
    const r = lootRooms[i];
    const lx = r.x + r.w - 2;
    const lz = r.z + 1;
    if (tiles[lz][lx] === 'floor' && !occupied.has(`${lx},${lz}`)) {
      occupied.add(`${lx},${lz}`);
      const isChest = i < 2;
      loot.push({
        id: nextUid('loot'),
        x: lx,
        z: lz,
        kind: isChest ? 'chest' : 'item',
        item: generateRandomItem(rng, floorNumber, { bonusLuck: isChest ? 0.5 : 0 }),
        gold: isChest ? 20 + floorNumber * 8 : 8 + floorNumber * 4,
        materials: isChest
          ? { ash_iron: 2, rune_shard: 1 }
          : { [rng.pick<MaterialId>(['ash_iron', 'rune_shard', 'blood_ember', 'ancient_bone'])]: 2 },
        opened: false,
      });
    }
  }

  // 8. Place architectural props (braziers, fluted pillars, biome flora/crystals) strictly along corners/edges so corridors remain open
  const props: PropPlacement[] = [];
  for (const r of rooms) {
    // Brazier in corner of every room for warm lighting & landmark visibility
    const corners = [
      { x: r.x, z: r.z },
      { x: r.x + r.w - 1, z: r.z },
      { x: r.x, z: r.z + r.h - 1 },
      { x: r.x + r.w - 1, z: r.z + r.h - 1 },
    ];
    corners.forEach((c, ci) => {
      if (occupied.has(`${c.x},${c.z}`)) return;
      if (ci === 0 || ci === 3) {
        props.push({
          id: nextUid('prop'),
          kind: 'brazier',
          x: c.x,
          z: c.z,
          rotY: rng.float(0, Math.PI * 2),
          scale: rng.float(0.92, 1.08),
        });
        occupied.add(`${c.x},${c.z}`);
      } else if (rng.next() < 0.55) {
        const biomeProp: PropPlacement['kind'] =
          biome === 'blight'
            ? 'tree'
            : biome === 'obsidian'
            ? 'crystal'
            : biome === 'crimson'
            ? 'bones'
            : 'urn';
        props.push({
          id: nextUid('prop'),
          kind: biomeProp,
          x: c.x,
          z: c.z,
          rotY: rng.float(0, Math.PI * 2),
          scale: rng.float(0.88, 1.15),
        });
      }
    });
  }

  // Place a subtle golden brazier cue next to the secret wall's walkable side
  if (mainSecret) {
    props.push({
      id: nextUid('prop'),
      kind: 'urn',
      x: mainSecret.wallX,
      z: mainSecret.wallZ,
      rotY: 0,
      scale: 0.01, // marker skipped in render
    });
  }

  // 9. Spawn enemies (guaranteed safe distance from spawn >= 6 tiles, plus Floor Guardian near portal)
  const enemies: Enemy[] = [];
  const enemyTargetCount = Math.min(14, 5 + Math.floor(floorNumber * 1.15) + diff.extraEnemies);

  // Boss / Guardian near portal
  const bossSpots = [
    { x: portal.x - 1, z: portal.z },
    { x: portal.x, z: portal.z - 1 },
    { x: portal.x + 1, z: portal.z },
  ];
  for (const bs of bossSpots) {
    if (tiles[bs.z]?.[bs.x] === 'floor' && !occupied.has(`${bs.x},${bs.z}`)) {
      occupied.add(`${bs.x},${bs.z}`);
      enemies.push(createEnemy(rng, 'ashen_sovereign', bs.x, bs.z, floorNumber, difficulty, curse));
      break;
    }
  }

  // Regular enemies in non-spawn rooms (with guaranteed elites on higher difficulty / deeper floors)
  const combatRooms = rng.shuffle(rooms.filter((r) => r.kind !== 'spawn'));
  let spawned = 0;
  for (let pass = 0; pass < 4 && spawned < enemyTargetCount; pass++) {
    for (const r of combatRooms) {
      if (spawned >= enemyTargetCount) break;
      const ex = rng.int(r.x + 1, r.x + r.w - 2);
      const ez = rng.int(r.z + 1, r.z + r.h - 2);
      if (
        tiles[ez][ex] === 'floor' &&
        !occupied.has(`${ex},${ez}`) &&
        manhattan(ex, ez, spawn.x, spawn.z) >= 6
      ) {
        occupied.add(`${ex},${ez}`);
        const arch = rng.pick(biomeDef.enemyPool);
        const forceElite = spawned === 0 && (difficulty === 'nightmare' || difficulty === 'abyss' || floorNumber >= 2);
        enemies.push(createEnemy(rng, arch, ex, ez, floorNumber, difficulty, curse, forceElite));
        spawned += 1;
      }
    }
  }

  const floor: DungeonFloor = {
    floorNumber,
    seed,
    biome,
    curse,
    width: FLOOR_W,
    height: FLOOR_H,
    tiles,
    explored,
    rooms,
    spawn,
    portal,
    forge,
    secrets,
    clues,
    props: props.filter((p) => p.scale > 0.1),
    enemies,
    loot,
  };

  revealFogAround(floor, spawn.x, spawn.z, 6);
  return floor;
}

export function revealFogAround(floor: DungeonFloor, cx: number, cz: number, radius = 6) {
  for (let z = Math.max(0, cz - radius); z <= Math.min(floor.height - 1, cz + radius); z++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(floor.width - 1, cx + radius); x++) {
      const dist = Math.hypot(x - cx, z - cz);
      if (dist <= radius) {
        floor.explored[z][x] = true;
      }
    }
  }
}
