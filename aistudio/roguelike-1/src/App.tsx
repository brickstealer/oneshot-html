import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CharacterModal } from './components/CharacterModal';
import { DrawerTab, HudOverlay } from './components/HudOverlay';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { soundFx } from './game/audio';
import { respawnForAutoplay, runAutoplayStep } from './game/autoplay';
import {
  attackEnemy,
  castPlayerSkill,
  computeTurnOrderPreview,
  craftItemAction,
  createInitialGameState,
  defendAndEndTurn,
  drinkPotion,
  equipItemFromBag,
  executeActiveEnemyTurn,
  getEnemyAt,
  interactNearby,
  isNearRunicForge,
  revealSecretAt,
  salvageItemFromBag,
  setGameDifficulty,
  stepPlayer,
  unlockSkillNode,
  upgradeSlotAction,
} from './game/combat';
import { BIOMES, DIFFICULTIES, SKILL_TREE } from './game/data';
import { chebyshev, findPath, isTileWalkable } from './game/dungeon';
import { computePlayerStats } from './game/loot';
import {
  clearSavedGame,
  loadGameState,
  loadMetaProgress,
  saveGameState,
  updateMetaProgress,
} from './game/storage';
import { AppPhase, DifficultyId, EquipSlot, GameState, MetaProgress, SkillId } from './game/types';
import { WorldScene } from './three/WorldScene';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const initialSave = useMemo(() => loadGameState(), []);
  const autoStart = useMemo(() => shouldAutostart(), []);

  const gameStateRef = useRef<GameState>(
    initialSave ? initialSave : createInitialGameState()
  );

  const [phase, setPhase] = useState<AppPhase>(autoStart ? 'playing' : 'title');
  const phaseRef = useRef<AppPhase>(phase);
  phaseRef.current = phase;

  const [hudTick, setHudTick] = useState(0);
  const [floorVersion, setFloorVersion] = useState(1);
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab | null>(null);
  const [muted, setMuted] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const autoplayRef = useRef(autoplay);
  autoplayRef.current = autoplay;
  const [autoRestartSeconds, setAutoRestartSeconds] = useState<number | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>(
    initialSave?.difficulty ?? 'normal'
  );
  const [hasSave, setHasSave] = useState(Boolean(initialSave));
  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [gameOverSnapshot, setGameOverSnapshot] = useState<{
    floorNumber: number;
    biomeName: string;
    difficultyName: string;
    level: number;
    kills: number;
    secretsFound: number;
    itemsCrafted: number;
  } | null>(null);

  // Path-following queue for smooth click/tap-to-move
  const walkQueueRef = useRef<{ x: number; z: number }[]>([]);
  const enemyTurnTimerRef = useRef<number | null>(null);
  const walkTimerRef = useRef<number | null>(null);

  // Mirror state machine to document.body.dataset.state immediately
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const flushHud = useCallback((persist = false) => {
    setHudTick((t) => t + 1);
    const st = gameStateRef.current;
    if (persist && st.player.hp > 0) {
      saveGameState(st);
      setHasSave(true);
      setMeta(
        updateMetaProgress((prev) => ({
          ...prev,
          bestFloor: Math.max(prev.bestFloor, st.floor.floorNumber),
        }))
      );
    }
  }, []);

  const checkDefeat = useCallback(() => {
    const st = gameStateRef.current;
    if (st.player.hp <= 0 && phaseRef.current === 'playing') {
      walkQueueRef.current = [];
      soundFx.play('gameover');
      const snap = {
        floorNumber: st.floor.floorNumber,
        biomeName: BIOMES[st.floor.biome].name,
        difficultyName: DIFFICULTIES[st.difficulty ?? 'normal'].name,
        level: st.player.level,
        kills: st.kills,
        secretsFound: st.secretsFound,
        itemsCrafted: st.itemsCrafted,
      };
      clearSavedGame();
      setHasSave(false);
      setMeta(
        updateMetaProgress((prev) => ({
          bestFloor: Math.max(prev.bestFloor, st.floor.floorNumber),
          totalKills: prev.totalKills + st.kills,
          totalSecrets: prev.totalSecrets + st.secretsFound,
          totalCrafted: prev.totalCrafted + st.itemsCrafted,
          runsPlayed: prev.runsPlayed + 1,
        }))
      );

      // If autoplay was already active, immediately respawn and keep autoplay running seamlessly!
      if (autoplayRef.current) {
        gameStateRef.current = respawnForAutoplay(st, createInitialGameState);
        saveGameState(gameStateRef.current);
        setHasSave(true);
        setActiveDrawer(null);
        setFloorVersion((v) => v + 1);
        autoplayRef.current = true;
        setAutoplay(true);
        flushHud(true);
        return;
      }

      // If the player died manually, show the defeat summary and auto-start an Autoplay run after 2 seconds
      window.setTimeout(() => {
        setGameOverSnapshot(snap);
        setActiveDrawer(null);
        setAutoRestartSeconds(2);
        phaseRef.current = 'gameover';
        document.body.dataset.state = 'gameover';
        setPhase('gameover');
      }, 420);
    }
  }, [flushHud]);

  // Process enemy turns sequentially in speed-based initiative order
  const scheduleEnemyTurnIfNeeded = useCallback(() => {
    if (enemyTurnTimerRef.current) {
      window.clearTimeout(enemyTurnTimerRef.current);
      enemyTurnTimerRef.current = null;
    }
    const st = gameStateRef.current;
    if (phaseRef.current !== 'playing' || st.player.hp <= 0) return;
    if (!st.inCombat || st.activeActorId === 'player') return;

    enemyTurnTimerRef.current = window.setTimeout(() => {
      enemyTurnTimerRef.current = null;
      if (phaseRef.current !== 'playing') return;
      const cur = gameStateRef.current;
      const hpBefore = cur.player.hp;
      executeActiveEnemyTurn(cur);
      if (cur.player.hp < hpBefore) {
        soundFx.play('hurt');
      } else {
        soundFx.play('step');
      }
      flushHud(false);
      checkDefeat();
      if (cur.player.hp > 0 && cur.inCombat && cur.activeActorId !== 'player') {
        scheduleEnemyTurnIfNeeded();
      } else if (cur.player.hp > 0) {
        saveGameState(cur);
      }
    }, 310);
  }, [checkDefeat, flushHud]);

  const clearTimers = useCallback(() => {
    walkQueueRef.current = [];
    if (enemyTurnTimerRef.current) {
      window.clearTimeout(enemyTurnTimerRef.current);
      enemyTurnTimerRef.current = null;
    }
    if (walkTimerRef.current) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Autonomous Autoplay Loop: plays optimally step-by-step while active and unpaused
  useEffect(() => {
    if (!autoplay || phase !== 'playing' || activeDrawer) return;
    walkQueueRef.current = [];
    if (walkTimerRef.current) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }

    let cancelled = false;
    let timerId: number | null = null;

    const tickAutoplay = () => {
      if (cancelled || phaseRef.current !== 'playing') return;
      const st = gameStateRef.current;
      if (st.player.hp <= 0) {
        checkDefeat();
        return;
      }

      // Wait cleanly while enemy initiative turns resolve
      if (st.inCombat && st.activeActorId !== 'player') {
        if (!enemyTurnTimerRef.current) {
          scheduleEnemyTurnIfNeeded();
        }
        timerId = window.setTimeout(tickAutoplay, 160);
        return;
      }

      const res = runAutoplayStep(st);
      if (res.acted) {
        if (res.sound) {
          soundFx.play(res.sound);
        }
        if (res.descended) {
          setFloorVersion((v) => v + 1);
        }
        const shouldPersist =
          res.action !== 'move' || st.turnNumber % 4 === 0 || !st.inCombat;
        flushHud(shouldPersist);
        checkDefeat();
        if (st.player.hp > 0 && st.inCombat && st.activeActorId !== 'player') {
          scheduleEnemyTurnIfNeeded();
        }
      }

      const delay =
        res.action === 'move'
          ? 165
          : res.action === 'equip' || res.action === 'salvage' || res.action === 'upgrade_skill'
          ? 210
          : res.action === 'descend'
          ? 420
          : 255;

      if (!cancelled && st.player.hp > 0) {
        timerId = window.setTimeout(tickAutoplay, delay);
      }
    };

    timerId = window.setTimeout(tickAutoplay, 120);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [autoplay, phase, activeDrawer, checkDefeat, flushHud, scheduleEnemyTurnIfNeeded]);

  // Screen-aligned isometric step helper with wall-sliding fallback
  const performDirectionalStep = useCallback(
    (dx: number, dz: number) => {
      const st = gameStateRef.current;
      if (phaseRef.current !== 'playing' || activeDrawer) return;
      if (st.inCombat && st.activeActorId !== 'player') return;
      walkQueueRef.current = [];

      const tryMove = (mx: number, mz: number): boolean => {
        const nx = st.player.x + mx;
        const nz = st.player.z + mz;
        if (nx < 0 || nx >= st.floor.width || nz < 0 || nz >= st.floor.height) return false;
        // Prevent squeezing diagonally between two solid walls
        if (mx !== 0 && mz !== 0) {
          const w1 = isTileWalkable(st.floor.tiles[st.player.z][nx]);
          const w2 = isTileWalkable(st.floor.tiles[nz][st.player.x]);
          if (!w1 && !w2 && !getEnemyAt(st, nx, nz) && st.floor.tiles[nz][nx] !== 'secret_wall') {
            return false;
          }
        }
        const enemyBefore = getEnemyAt(st, nx, nz);
        const secretBefore = st.floor.tiles[nz][nx] === 'secret_wall';
        const moved = stepPlayer(st, mx, mz);
        if (moved) {
          if (enemyBefore) soundFx.play('slash');
          else if (secretBefore) soundFx.play('secret');
          else soundFx.play('step');
        }
        return moved;
      };

      let acted = tryMove(dx, dz);
      // Graceful wall-slide fallback for diagonal isometric presses
      if (!acted && dx !== 0 && dz !== 0) {
        acted = tryMove(dx, 0) || tryMove(0, dz);
      }

      if (acted) {
        flushHud(!st.inCombat);
        scheduleEnemyTurnIfNeeded();
      }
    },
    [activeDrawer, flushHud, scheduleEnemyTurnIfNeeded]
  );

  // Step through click-to-move A* path smoothly
  const pumpWalkQueue = useCallback(() => {
    if (walkTimerRef.current) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
    const st = gameStateRef.current;
    if (phaseRef.current !== 'playing' || st.player.hp <= 0) {
      walkQueueRef.current = [];
      return;
    }
    if (st.inCombat && st.activeActorId !== 'player') {
      walkQueueRef.current = [];
      return;
    }

    const next = walkQueueRef.current.shift();
    if (!next) return;

    const dx = next.x - st.player.x;
    const dz = next.z - st.player.z;
    if (Math.abs(dx) > 1 || Math.abs(dz) > 1) {
      walkQueueRef.current = [];
      return;
    }

    const wasInCombat = st.inCombat;
    const moved = stepPlayer(st, dx, dz);
    if (!moved) {
      walkQueueRef.current = [];
      return;
    }
    soundFx.play('step');
    flushHud(!st.inCombat);

    // Stop auto-walk if newly engaged in combat or turn ended
    if ((!wasInCombat && st.inCombat) || (st.inCombat && st.activeActorId !== 'player')) {
      walkQueueRef.current = [];
      scheduleEnemyTurnIfNeeded();
      return;
    }

    if (walkQueueRef.current.length > 0) {
      walkTimerRef.current = window.setTimeout(pumpWalkQueue, 150);
    }
  }, [flushHud, scheduleEnemyTurnIfNeeded]);

  // Handle click/tap directly on a 3D isometric dungeon tile
  const handleTileClick = useCallback(
    (tx: number, tz: number) => {
      if (phaseRef.current !== 'playing' || activeDrawer) return;
      const st = gameStateRef.current;
      if (st.player.hp <= 0) return;
      if (st.inCombat && st.activeActorId !== 'player') return;

      setAutoplay(false);
      walkQueueRef.current = [];

      // 1. If an active targeted skill is selected, cast it at clicked tile
      if (st.selectedSkill) {
        const castOk = castPlayerSkill(st, st.selectedSkill, tx, tz);
        if (castOk) {
          soundFx.play(st.selectedSkill === 'ash_nova' ? 'fire' : st.selectedSkill === 'shadow_step' ? 'shadow' : 'heavy');
          flushHud(true);
          scheduleEnemyTurnIfNeeded();
        } else {
          st.selectedSkill = null;
          flushHud(false);
        }
        return;
      }

      // 2. Clicking an enemy: attack if in range, otherwise walk toward it
      const clickedEnemy = getEnemyAt(st, tx, tz);
      if (clickedEnemy) {
        const stats = computePlayerStats(st.player);
        const dist = chebyshev(st.player.x, st.player.z, tx, tz);
        if (dist <= stats.attackRange) {
          if (attackEnemy(st, clickedEnemy.id)) {
            soundFx.play(st.player.equipment.weapon?.weaponKind === 'staff' ? 'fire' : 'slash');
            flushHud(true);
            scheduleEnemyTurnIfNeeded();
          }
          return;
        }
      }

      // 3. Clicking an adjacent secret wall -> reveal it!
      if (
        st.floor.tiles[tz]?.[tx] === 'secret_wall' &&
        chebyshev(st.player.x, st.player.z, tx, tz) <= 1
      ) {
        if (revealSecretAt(st, tx, tz)) {
          soundFx.play('secret');
          flushHud(true);
        }
        return;
      }

      // 4. Clicking portal when standing next to/on it -> descend!
      if (
        tx === st.floor.portal.x &&
        tz === st.floor.portal.z &&
        chebyshev(st.player.x, st.player.z, tx, tz) <= 1
      ) {
        const res = interactNearby(st);
        if (res === 'portal') {
          soundFx.play('portal');
          setFloorVersion((v) => v + 1);
          flushHud(true);
        } else {
          flushHud(false);
        }
        return;
      }

      // 5. Clicking Runic Forge when nearby -> open crafting tab
      if (
        st.floor.forge &&
        tx === st.floor.forge.x &&
        tz === st.floor.forge.z &&
        chebyshev(st.player.x, st.player.z, tx, tz) <= 2
      ) {
        setActiveDrawer('craft');
        return;
      }

      // 6. Otherwise A* pathfind and walk smoothly (max 2 steps during combat, full path in exploration)
      const blocked = new Set<string>();
      for (const e of st.floor.enemies) {
        if (e.alive && (e.x !== tx || e.z !== tz)) blocked.add(`${e.x},${e.z}`);
      }
      const path = findPath(
        st.floor,
        st.player.x,
        st.player.z,
        tx,
        tz,
        blocked,
        st.inCombat ? st.player.ap : 24
      );
      if (path.length > 0) {
        // Stop 1 tile short if final tile has an enemy
        if (clickedEnemy) path.pop();
        if (path.length > 0) {
          walkQueueRef.current = path;
          pumpWalkQueue();
        }
      }
    },
    [activeDrawer, flushHud, pumpWalkQueue, scheduleEnemyTurnIfNeeded]
  );

  // Start / Continue / Restart handlers
  const startNewRunWithMode = useCallback(
    (enableAutoplay: boolean) => {
      clearTimers();
      setAutoRestartSeconds(null);
      autoplayRef.current = enableAutoplay;
      setAutoplay(enableAutoplay);
      gameStateRef.current = enableAutoplay
        ? respawnForAutoplay(gameStateRef.current, createInitialGameState)
        : createInitialGameState(
            (Date.now() ^ (Math.random() * 1e9)) >>> 0,
            selectedDifficulty
          );
      saveGameState(gameStateRef.current);
      setHasSave(true);
      setActiveDrawer(null);
      setGameOverSnapshot(null);
      setFloorVersion((v) => v + 1);
      phaseRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setPhase('playing');
      flushHud(true);
      soundFx.play('portal');
    },
    [clearTimers, flushHud, selectedDifficulty]
  );

  const startNewRun = useCallback(() => {
    startNewRunWithMode(false);
  }, [startNewRunWithMode]);

  const startAutoplayAfterDeath = useCallback(() => {
    startNewRunWithMode(true);
  }, [startNewRunWithMode]);

  // Countdown in GameOverModal that automatically launches an Autoplay run if the player died
  useEffect(() => {
    if (phase !== 'gameover' || autoRestartSeconds === null) return;
    if (autoRestartSeconds <= 0) {
      startAutoplayAfterDeath();
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoRestartSeconds((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, autoRestartSeconds, startAutoplayAfterDeath]);

  const continueSavedRun = useCallback(() => {
    clearTimers();
    const loaded = loadGameState();
    if (loaded) {
      gameStateRef.current = loaded;
      setSelectedDifficulty(loaded.difficulty ?? 'normal');
      setFloorVersion((v) => v + 1);
    }
    setActiveDrawer(null);
    setGameOverSnapshot(null);
    phaseRef.current = 'playing';
    document.body.dataset.state = 'playing';
    setPhase('playing');
    flushHud(false);
    scheduleEnemyTurnIfNeeded();
  }, [clearTimers, flushHud, scheduleEnemyTurnIfNeeded]);

  const handleChangeDifficultyMidRun = useCallback(
    (nextDiff: DifficultyId) => {
      setSelectedDifficulty(nextDiff);
      const st = gameStateRef.current;
      if (setGameDifficulty(st, nextDiff)) {
        soundFx.play('secret');
        setFloorVersion((v) => v + 1);
        flushHud(true);
      }
    },
    [flushHud]
  );

  // Action Bar Handlers
  const handleSelectSkill = useCallback(
    (skillId: SkillId) => {
      const st = gameStateRef.current;
      const def = SKILL_TREE.find((s) => s.id === skillId);
      if (!def) return;
      // Instant-cast skills (self / AoE around self / auto-target) fire right away if convenient
      if (skillId === 'void_ward' || skillId === 'steel_whirl' || skillId === 'blood_cleave') {
        if (castPlayerSkill(st, skillId)) {
          soundFx.play(skillId === 'void_ward' ? 'potion' : 'heavy');
          flushHud(true);
          scheduleEnemyTurnIfNeeded();
        } else {
          flushHud(false);
        }
        return;
      }
      if (skillId === 'ash_nova' && st.selectedSkill === 'ash_nova') {
        // Second press auto-casts at closest enemy in range
        if (castPlayerSkill(st, 'ash_nova')) {
          soundFx.play('fire');
          flushHud(true);
          scheduleEnemyTurnIfNeeded();
        } else {
          st.selectedSkill = null;
          flushHud(false);
        }
        return;
      }
      st.selectedSkill = st.selectedSkill === skillId ? null : skillId;
      flushHud(false);
    },
    [flushHud, scheduleEnemyTurnIfNeeded]
  );

  const handleDrinkPotion = useCallback(() => {
    const st = gameStateRef.current;
    if (drinkPotion(st)) {
      soundFx.play('potion');
      flushHud(true);
      scheduleEnemyTurnIfNeeded();
    } else {
      flushHud(false);
    }
  }, [flushHud, scheduleEnemyTurnIfNeeded]);

  const handleDefend = useCallback(() => {
    const st = gameStateRef.current;
    if (defendAndEndTurn(st)) {
      soundFx.play('block');
      flushHud(true);
      scheduleEnemyTurnIfNeeded();
    }
  }, [flushHud, scheduleEnemyTurnIfNeeded]);

  const handleInteract = useCallback(() => {
    const st = gameStateRef.current;
    const res = interactNearby(st);
    if (res === 'portal') {
      soundFx.play('portal');
      setFloorVersion((v) => v + 1);
      flushHud(true);
    } else if (res === 'forge') {
      setActiveDrawer('craft');
    } else if (res === 'secret') {
      soundFx.play('secret');
      flushHud(true);
    } else if (res === 'clue') {
      soundFx.play('loot');
      flushHud(true);
      setActiveDrawer('secrets');
    } else if (res === 'loot') {
      soundFx.play('loot');
      flushHud(true);
    } else {
      flushHud(false);
    }
  }, [flushHud]);

  // Global keyboard bindings on window
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          if (hasSave) continueSavedRun();
          else startNewRun();
        }
        return;
      }

      if (phaseRef.current === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setPhase('playing');
        }
        return;
      }

      if (phaseRef.current !== 'playing') return;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (activeDrawer) {
          setActiveDrawer(null);
        } else if (gameStateRef.current.selectedSkill) {
          gameStateRef.current.selectedSkill = null;
          flushHud(false);
        } else {
          saveGameState(gameStateRef.current);
          setPhase('paused');
        }
        return;
      }

      if (e.code === 'KeyP') {
        e.preventDefault();
        setActiveDrawer(null);
        saveGameState(gameStateRef.current);
        setPhase('paused');
        return;
      }

      if (e.code === 'KeyM') {
        const m = soundFx.toggleMute();
        setMuted(m);
        return;
      }

      if (e.code === 'KeyR') {
        e.preventDefault();
        setAutoplay((v) => !v);
        return;
      }

      // Toggle character drawers
      if (e.code === 'KeyI') {
        setActiveDrawer((d) => (d === 'inventory' ? null : 'inventory'));
        return;
      }
      if (e.code === 'KeyK') {
        setActiveDrawer((d) => (d === 'skills' ? null : 'skills'));
        return;
      }
      if (e.code === 'KeyC') {
        setActiveDrawer((d) => (d === 'craft' ? null : 'craft'));
        return;
      }
      if (e.code === 'KeyJ') {
        setActiveDrawer((d) => (d === 'secrets' ? null : 'secrets'));
        return;
      }

      if (activeDrawer) return;

      // Isometric screen-aligned WASD / Arrow movement
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        e.preventDefault();
        performDirectionalStep(-1, -1);
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        e.preventDefault();
        performDirectionalStep(1, 1);
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        e.preventDefault();
        performDirectionalStep(-1, 1);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        e.preventDefault();
        performDirectionalStep(1, -1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleDefend();
      } else if (e.code === 'KeyQ') {
        handleDrinkPotion();
      } else if (e.code === 'KeyE') {
        handleInteract();
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const unlocked = SKILL_TREE.filter(
          (s) => s.isActive && (gameStateRef.current.player.skills[s.id] ?? 0) > 0
        );
        if (unlocked[idx]) {
          handleSelectSkill(unlocked[idx].id);
        }
      }
    };

    const onBlur = () => {
      walkQueueRef.current = [];
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    activeDrawer,
    continueSavedRun,
    flushHud,
    handleDefend,
    handleDrinkPotion,
    handleInteract,
    handleSelectSkill,
    hasSave,
    performDirectionalStep,
    startNewRun,
  ]);

  // Derived HUD snapshot (recomputed cleanly on discrete state ticks)
  const st = gameStateRef.current;
  const turnOrder = useMemo(
    () => (st.inCombat ? computeTurnOrderPreview(st, 6) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hudTick]
  );

  // Compute contextual nearby interaction label
  const nearInteractLabel = useMemo(() => {
    const { player, floor } = st;
    if (floor.secrets.some((s) => !s.revealed && chebyshev(player.x, player.z, s.wallX, s.wallZ) <= 1)) {
      return 'Коснуться рунной трещины';
    }
    if (floor.loot.some((l) => !l.opened && chebyshev(player.x, player.z, l.x, l.z) <= 1)) {
      return 'Открыть сундук';
    }
    if (floor.clues.some((c) => chebyshev(player.x, player.z, c.x, c.z) <= 1)) {
      return 'Прочесть руническую стелу';
    }
    if (chebyshev(player.x, player.z, floor.portal.x, floor.portal.z) <= 1) {
      const bossAlive = floor.enemies.some((e) => e.alive && e.isBoss);
      return bossAlive ? 'Портал запечатан (Владыка Праха жив)' : `Спуститься на этаж ${floor.floorNumber + 1}`;
    }
    if (isNearRunicForge(st)) {
      return 'Открыть Рунный Горн (+бонус ковки)';
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hudTick]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#09090d]">
      {/* Persistent Isolated Three.js Isometric 3D Viewport */}
      <WorldScene
        gameStateRef={gameStateRef}
        phaseRef={phaseRef}
        floorVersion={floorVersion}
        onTileClick={handleTileClick}
      />

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          savedFloor={st.floor.floorNumber}
          difficulty={selectedDifficulty}
          onSelectDifficulty={setSelectedDifficulty}
          meta={meta}
          onNewRun={startNewRun}
          onContinueRun={continueSavedRun}
        />
      )}

      {/* Active Gameplay HUD */}
      {phase === 'playing' && (
        <HudOverlay
          state={st}
          turnOrder={turnOrder}
          muted={muted}
          autoplay={autoplay}
          nearInteractLabel={nearInteractLabel}
          onSelectSkill={handleSelectSkill}
          onDrinkPotion={handleDrinkPotion}
          onDefend={handleDefend}
          onInteract={handleInteract}
          onStep={(dx, dz) => {
            setAutoplay(false);
            performDirectionalStep(dx, dz);
          }}
          onOpenDrawer={(tab) => setActiveDrawer(tab)}
          onToggleMute={() => setMuted(soundFx.toggleMute())}
          onToggleAutoplay={() => setAutoplay((v) => !v)}
          onPause={() => {
            saveGameState(st);
            setPhase('paused');
          }}
        />
      )}

      {/* Character / Skills / Crafting / Secrets Modal */}
      {phase === 'playing' && activeDrawer && (
        <CharacterModal
          tab={activeDrawer}
          state={st}
          onChangeTab={setActiveDrawer}
          onClose={() => setActiveDrawer(null)}
          onEquip={(id) => {
            if (equipItemFromBag(st, id)) {
              soundFx.play('loot');
              flushHud(true);
            }
          }}
          onSalvage={(id) => {
            if (salvageItemFromBag(st, id)) {
              soundFx.play('craft');
              flushHud(true);
            }
          }}
          onUnlockSkill={(skillId) => {
            if (unlockSkillNode(st, skillId)) {
              soundFx.play('levelup');
              flushHud(true);
            }
          }}
          onCraft={(recipeId) => {
            if (craftItemAction(st, recipeId)) {
              soundFx.play('craft');
              flushHud(true);
            }
          }}
          onUpgradeSlot={(slot: EquipSlot) => {
            if (upgradeSlotAction(st, slot)) {
              soundFx.play('craft');
              flushHud(true);
            }
          }}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <PauseModal
          floorNumber={st.floor.floorNumber}
          biomeName={BIOMES[st.floor.biome].name}
          difficulty={st.difficulty ?? 'normal'}
          onChangeDifficulty={handleChangeDifficultyMidRun}
          onResume={() => setPhase('playing')}
          onRestart={startNewRun}
          onReturnTitle={() => {
            saveGameState(st);
            setPhase('title');
          }}
        />
      )}

      {/* Game Over Modal */}
      {phase === 'gameover' && gameOverSnapshot && (
        <GameOverModal
          snapshot={gameOverSnapshot}
          meta={meta}
          autoRestartSeconds={autoRestartSeconds}
          onStartAutoplayRun={startAutoplayAfterDeath}
          onCancelAutoRestart={() => setAutoRestartSeconds(null)}
          onRestart={startNewRun}
          onReturnTitle={() => {
            setAutoRestartSeconds(null);
            setAutoplay(false);
            gameStateRef.current = createInitialGameState(
              (Date.now() ^ (Math.random() * 1e9)) >>> 0,
              selectedDifficulty
            );
            setFloorVersion((v) => v + 1);
            setPhase('title');
          }}
        />
      )}
    </main>
  );
}
