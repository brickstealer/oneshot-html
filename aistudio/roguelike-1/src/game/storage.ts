import { GameState, MetaProgress, SavePayload } from './types';

const RUN_STORAGE_KEY = 'pepel_bezdny_save_v1';
const META_STORAGE_KEY = 'pepel_bezdny_meta_v1';
const SAVE_VERSION = 1;

export const DEFAULT_META: MetaProgress = {
  bestFloor: 1,
  totalKills: 0,
  totalSecrets: 0,
  totalCrafted: 0,
  runsPlayed: 0,
};

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveGameState(state: GameState, storageOverride?: Storage): boolean {
  const store = storageOverride ?? getStorage();
  if (!store) return false;
  try {
    const { pendingEvents: _pe, selectedSkill: _sk, ...rest } = state;
    const payload: SavePayload = {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      state: rest,
    };
    store.setItem(RUN_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(storageOverride?: Storage): GameState | null {
  const store = storageOverride ?? getStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavePayload;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.state?.player || !parsed.state?.floor) {
      return null;
    }
    return {
      ...parsed.state,
      difficulty: parsed.state.difficulty ?? 'normal',
      floor: {
        ...parsed.state.floor,
        curse: parsed.state.floor.curse ?? null,
      },
      pendingEvents: [],
      selectedSkill: null,
    };
  } catch {
    return null;
  }
}

export function hasSavedGame(storageOverride?: Storage): boolean {
  return loadGameState(storageOverride) !== null;
}

export function clearSavedGame(storageOverride?: Storage): void {
  const store = storageOverride ?? getStorage();
  if (!store) return;
  try {
    store.removeItem(RUN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadMetaProgress(storageOverride?: Storage): MetaProgress {
  const store = storageOverride ?? getStorage();
  if (!store) return { ...DEFAULT_META };
  try {
    const raw = store.getItem(META_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    return {
      bestFloor: parsed.bestFloor ?? 1,
      totalKills: parsed.totalKills ?? 0,
      totalSecrets: parsed.totalSecrets ?? 0,
      totalCrafted: parsed.totalCrafted ?? 0,
      runsPlayed: parsed.runsPlayed ?? 0,
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

export function updateMetaProgress(
  updater: (prev: MetaProgress) => MetaProgress,
  storageOverride?: Storage
): MetaProgress {
  const prev = loadMetaProgress(storageOverride);
  const next = updater(prev);
  const store = storageOverride ?? getStorage();
  if (store) {
    try {
      store.setItem(META_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
