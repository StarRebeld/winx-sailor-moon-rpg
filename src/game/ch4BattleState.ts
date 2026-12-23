import type { InventoryItem, Unit } from './types';

export const CH4_S1_SAVE_KEY = 'winx_sm_ch4_s1_save';
export const CH4_S1_DONE_KEY = 'winx_sm_ch4_s1_done';
export const CH4_S1_SAVE_VERSION = 1;
export const CH4_S1_VICTORY_COINS = 100;

export interface Ch4BattleSnapshot {
  version: number;
  savedAt: number;
  turnNumber: number;
  units: Unit[];
  initialInventory: InventoryItem[];
  selectedUnitId: string | null;
  showDangerZone: boolean;
  enemySpeed: 1 | 2;
}

export interface Ch4VictoryReward {
  coinsEarned: number;
  isFirstClear: boolean;
}

export function cloneInventory(items: InventoryItem[]): InventoryItem[] {
  return items.map((item) => ({ ...item }));
}

export function computeCh4VictoryReward(alreadyCompleted: boolean): Ch4VictoryReward {
  if (alreadyCompleted) {
    return { coinsEarned: 0, isFirstClear: false };
  }
  return { coinsEarned: CH4_S1_VICTORY_COINS, isFirstClear: true };
}

function isValidUnit(value: unknown): value is Unit {
  if (!value || typeof value !== 'object') return false;
  const u = value as Partial<Unit>;
  return (
    typeof u.id === 'string' &&
    typeof u.templateId === 'string' &&
    typeof u.name === 'string' &&
    (u.faction === 'ally' || u.faction === 'enemy') &&
    typeof u.hp === 'number' &&
    Number.isFinite(u.hp) &&
    typeof u.maxHp === 'number' &&
    u.maxHp > 0 &&
    typeof u.mp === 'number' &&
    Number.isFinite(u.mp) &&
    typeof u.maxMp === 'number' &&
    u.maxMp >= 0 &&
    typeof u.x === 'number' &&
    typeof u.y === 'number' &&
    Array.isArray(u.skills)
  );
}

function isValidInventoryItem(value: unknown): value is InventoryItem {
  if (!value || typeof value !== 'object') return false;
  const it = value as Partial<InventoryItem>;
  return (
    typeof it.id === 'string' &&
    typeof it.name === 'string' &&
    typeof it.quantity === 'number' &&
    Number.isFinite(it.quantity) &&
    it.quantity >= 0
  );
}

export function parseCh4BattleSnapshot(raw: string | null): Ch4BattleSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Ch4BattleSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== CH4_S1_SAVE_VERSION) return null;
    if (
      typeof parsed.turnNumber !== 'number' ||
      !Number.isInteger(parsed.turnNumber) ||
      parsed.turnNumber < 1
    ) {
      return null;
    }
    if (!Array.isArray(parsed.units) || parsed.units.length === 0) return null;
    if (!parsed.units.every(isValidUnit)) return null;

    const hasAliveAlly = parsed.units.some((u) => u.faction === 'ally' && u.hp > 0);
    const hasAliveEnemy = parsed.units.some((u) => u.faction === 'enemy' && u.hp > 0);
    if (!hasAliveAlly || !hasAliveEnemy) return null;

    const initialInventory = Array.isArray(parsed.initialInventory)
      ? parsed.initialInventory.filter(isValidInventoryItem).map((it) => ({ ...it }))
      : [];

    return {
      version: CH4_S1_SAVE_VERSION,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      turnNumber: parsed.turnNumber,
      units: parsed.units.map((u) => ({
        ...u,
        hasMoved: Boolean(u.hasMoved),
        hasActed: Boolean(u.hasActed),
        skills: u.skills.map((sk) => ({ ...sk })),
        statusEffects: u.statusEffects ? u.statusEffects.map((st) => ({ ...st })) : undefined,
      })),
      initialInventory,
      selectedUnitId: typeof parsed.selectedUnitId === 'string' ? parsed.selectedUnitId : null,
      showDangerZone: Boolean(parsed.showDangerZone),
      enemySpeed: parsed.enemySpeed === 2 ? 2 : 1,
    };
  } catch {
    return null;
  }
}

export function loadCh4BattleSnapshot(
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null
): Ch4BattleSnapshot | null {
  if (!storage) return null;
  try {
    return parseCh4BattleSnapshot(storage.getItem(CH4_S1_SAVE_KEY));
  } catch {
    return null;
  }
}

export function saveCh4BattleSnapshot(
  snapshot: Omit<Ch4BattleSnapshot, 'version' | 'savedAt'>,
  storage: Pick<Storage, 'setItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null
): boolean {
  if (!storage) return false;
  try {
    const payload: Ch4BattleSnapshot = {
      version: CH4_S1_SAVE_VERSION,
      savedAt: Date.now(),
      turnNumber: snapshot.turnNumber,
      units: snapshot.units,
      initialInventory: cloneInventory(snapshot.initialInventory),
      selectedUnitId: snapshot.selectedUnitId,
      showDangerZone: snapshot.showDangerZone,
      enemySpeed: snapshot.enemySpeed,
    };
    storage.setItem(CH4_S1_SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearCh4BattleSnapshot(
  storage: Pick<Storage, 'removeItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null
): void {
  if (!storage) return;
  try {
    storage.removeItem(CH4_S1_SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}
