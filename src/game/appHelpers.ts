import {
  COINS_STORAGE_KEY,
  INITIAL_COINS,
  INVENTORY_STORAGE_KEY,
  getDefaultInventory,
} from './economy';
import { DEFAULT_DIFFICULTY, normalizeDifficulty } from './enemyAi';
import { getTacticalGridProjection, gridCenterToWorld } from './gridProjection';
import { createDefaultHeroProgress } from './progression';
import { normalizeSavedGameState } from './saveAndNpc';
import type {
  ExplorationRenderState,
  GameSettings,
  GridPoint,
  InventoryItem,
  PrologueVisualState,
  SavedGameState,
  Unit,
} from './types';

export const SAVE_STORAGE_KEY = 'winx_sailor_tactical_save_v1';
export const SETTINGS_STORAGE_KEY = 'winx_sailor_tactical_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  bgmEnabled: true,
  bgmVolume: 0.35,
  sfxEnabled: true,
  sfxVolume: 0.55,
  gridOpacity: 0.38,
  cameraZoomEnabled: true,
  dialogueSpeed: 'normal',
  enemySpeed: 1,
  difficulty: DEFAULT_DIFFICULTY,
  reducedMotion: false,
  autoEndTurn: true,
  battleTransforms: 'always',
};

export const DEFAULT_PROLOGUE_VISUALS: PrologueVisualState = {
  portalTile: null,
  portalStyle: 'dark',
  sphereMode: 'normal',
  cracksVisible: false,
  orbVisionsActive: false,
};

export const INACTIVE_EXPLORATION: ExplorationRenderState = {
  active: false,
  scene: '1a_quarto',
  stage: 'sleeping',
  bunnyOutfit: 'pajama',
  wardrobeShake: false,
  wardrobeOpenProgress: 0,
  bunnySpinAngle: 0,
  outfitSparkleProgress: 0,
  bedMadeAnim: 0,
  bedMade: false,
  tvNewsOpen: false,
  momBlockingKitchen: false,
  leftKitchenAfterToast: false,
  stairFallPhase: null,
  stairFallProgress: 0,
  bunnyInBed: false,
  bunnyHasToast: false,
  toastPickedUp: false,
  talkedToMom: false,
  inventory: [],
  toastNotification: null,
  wardrobeTiles: [],
  stairTiles: [],
  tableTiles: [],
  exitTiles: [],
  bedTiles: [],
  deskTiles: [],
  tvTiles: [],
  portalCrashBeat: null,
  stellaOutfit: 'civil',
  activeLeader: 'bunny',
  scene2CMode: false,
  floatingWardrobe: null,
  stellaSparkleProgress: 0,
  plazaMonsters: null,
  schoolStudents: null,
  heroProgress: createDefaultHeroProgress(),
  levelUpBanner: null,
  nearbyPrompt: null,
};

let cutsceneSpeedMultiplier: 1 | 2 = 1;

export function setCutsceneSpeedMultiplier(mult: 1 | 2): void {
  cutsceneSpeedMultiplier = mult;
}

export function sleep(ms: number): Promise<void> {
  const scaled = Math.max(16, Math.round(ms / cutsceneSpeedMultiplier));
  return new Promise<void>((resolve) => window.setTimeout(resolve, scaled));
}

export function animateDeltaTime(
  durationMs: number,
  onTick: (t: number) => void,
  shouldAbort: () => boolean
): Promise<boolean> {
  return new Promise((resolve) => {
    let last = performance.now();
    let elapsed = 0;
    const step = (now: number) => {
      if (shouldAbort()) {
        resolve(false);
        return;
      }
      const dt = Math.min(50, Math.max(0, now - last));
      last = now;
      elapsed += dt * cutsceneSpeedMultiplier;
      const t = Math.min(1, elapsed / Math.max(1, durationMs));
      onTick(t);
      if (t >= 1) {
        resolve(true);
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });
}

export function tileToWorld(
  tile: GridPoint,
  mapId = 'salao_dourado',
  isPrologue = false
) {
  return gridCenterToWorld(tile, getTacticalGridProjection(mapId, { isPrologue }));
}

export function getTacticalCameraTarget(
  focusUnit: Unit | null | undefined,
  zoom = 1.28,
  mapId = 'salao_dourado',
  isPrologueTutorial = false
) {
  if (mapId === 'rua_toquio_battle') {
    const focusTile = focusUnit ? { x: focusUnit.x, y: focusUnit.y } : { x: 4.5, y: 2.5 };
    const w = tileToWorld(focusTile, mapId);
    return {
      x: 640 + (w.x - 640) * 0.22,
      y: 410 + (w.y - 410) * 0.2,
      zoom: 1.06,
    };
  }
  if (mapId === 'praca_comercial_battle') {
    const focusTile = focusUnit ? { x: focusUnit.x, y: focusUnit.y } : { x: 4.5, y: 2.5 };
    const w = tileToWorld(focusTile, mapId);
    return {
      x: 615 + (w.x - 615) * 0.18,
      y: 465 + (w.y - 465) * 0.16,
      zoom: 1.06,
    };
  }
  if (mapId === 'plataforma_zenite_battle') {
    const focusTile = focusUnit ? { x: focusUnit.x, y: focusUnit.y } : { x: 4.5, y: 2.5 };
    const w = tileToWorld(focusTile, mapId);
    return {
      x: 640 + (w.x - 640) * 0.16,
      y: 425 + (w.y - 425) * 0.14,
      zoom: 1.04,
    };
  }
  if (isPrologueTutorial && mapId === 'salao_dourado') {
    return { x: 639, y: 400, zoom: 1.04 };
  }
  const focusTile = focusUnit ? { x: focusUnit.x, y: focusUnit.y } : { x: 9, y: 6 };
  const w = tileToWorld(focusTile, mapId);
  return { x: w.x, y: w.y, zoom };
}

export function loadSavedInventory(): InventoryItem[] {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as InventoryItem[];
    }
  } catch {
    // ignore storage failure
  }
  return getDefaultInventory();
}

export function loadSavedCoins(): number {
  try {
    const raw = localStorage.getItem(COINS_STORAGE_KEY);
    if (raw !== null) {
      const num = Number(raw);
      if (Number.isFinite(num) && num >= 0) return Math.floor(num);
    }
  } catch {
    // ignore storage failure
  }
  return INITIAL_COINS;
}

export function normalizeBattleTransformsMode(
  value: unknown
): 'always' | 'skip_repeat' | 'off' {
  if (value === 'skip_repeat' || value === 'off' || value === 'always') {
    return value;
  }
  return 'always';
}

export function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      return {
        ...merged,
        difficulty: normalizeDifficulty(merged.difficulty),
        reducedMotion: Boolean(merged.reducedMotion),
        autoEndTurn: merged.autoEndTurn !== false,
        battleTransforms: normalizeBattleTransformsMode(merged.battleTransforms),
      };
    }
  } catch {
    // ignore storage failure
  }
  return DEFAULT_SETTINGS;
}

export function loadSavedGame(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) return normalizeSavedGameState(JSON.parse(raw));
  } catch {
    // ignore
  }
  return null;
}

export function getCutInAccentColor(templateId: string): string {
  switch (templateId) {
    case 'icy':
      return '#38BDF8';
    case 'darcy':
      return '#C084FC';
    case 'stormy':
      return '#EC4899';
    case 'sailor_moon':
      return '#F472B6';
    case 'stella_winx':
      return '#FB923C';
    case 'sailor_mercury':
    case 'ami_civil':
    case 'mamoru_civil':
      return '#38BDF8';
    case 'tecna_winx':
    case 'sailor_jupiter':
    case 'makoto_civil':
      return '#4ADE80';
    case 'zenith_drone':
      return '#FB7185';
    case 'zenith_robot':
      return '#F43F5E';
    default:
      return '#FACC15';
  }
}
