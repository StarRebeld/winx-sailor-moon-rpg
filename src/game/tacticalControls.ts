import type { BattlePhase, Direction, Unit } from './types';

/**
 * Shared undo-move snapshot used across all tactical battle engines
 * (App, Chapter4Scene1View, HikawaTempleSceneView, OverworldExplorerView).
 */
export interface UnifiedUndoMove {
  unitId: string;
  fromX: number;
  fromY: number;
  fromDirection?: Direction;
}

export function createUndoMoveSnapshot(
  unit: Pick<Unit, 'id' | 'x' | 'y' | 'direction'>
): UnifiedUndoMove {
  return {
    unitId: unit.id,
    fromX: unit.x,
    fromY: unit.y,
    fromDirection: unit.direction,
  };
}

/**
 * Returns true only when it is the ally turn and the currently selected unit
 * owns the pending move snapshot without having committed an action yet.
 */
export function canUndoSelectedUnitMove(
  snapshot: UnifiedUndoMove | null,
  selectedUnit: Pick<Unit, 'id' | 'faction' | 'hasActed'> | null | undefined,
  phase: BattlePhase
): boolean {
  if (!snapshot || !selectedUnit) return false;
  if (phase !== 'player') return false;
  if (selectedUnit.faction !== 'ally') return false;
  if (selectedUnit.hasActed) return false;
  return snapshot.unitId === selectedUnit.id;
}

/**
 * Purely restores a unit to its pre-move tile, facing direction, and unmoved state.
 */
export function applyUndoMove<T extends Unit>(
  units: readonly T[],
  snapshot: UnifiedUndoMove
): T[] {
  return units.map((unit) => {
    if (unit.id !== snapshot.unitId) return unit;
    return {
      ...unit,
      x: snapshot.fromX,
      y: snapshot.fromY,
      renderX: snapshot.fromX,
      renderY: snapshot.fromY,
      direction: snapshot.fromDirection ?? unit.direction,
      hasMoved: false,
    };
  });
}

/**
 * Finds the next living ally that can still act in the current player phase.
 */
export function findNextReadyAlly<T extends Unit>(
  units: readonly T[],
  excludeUnitId?: string
): T | null {
  return (
    units.find(
      (u) =>
        u.faction === 'ally' &&
        u.hp > 0 &&
        u.id !== excludeUnitId &&
        !u.hasActed
    ) ?? null
  );
}

/**
 * Clones a starting battle roster into a clean Turn-1 retry state (full HP/MP,
 * cleared turn flags, synced visual coordinates, cleared status effects & barriers).
 */
export function cloneRetryUnits<T extends Unit>(templateUnits: readonly T[]): T[] {
  return templateUnits.map((unit) => ({
    ...unit,
    renderX: unit.x,
    renderY: unit.y,
    hp: unit.maxHp,
    mp: unit.maxMp,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    hitFlashTimer: 0,
    barrierHp: 0,
    stunned: false,
    statusEffects: [],
    skills: unit.skills.map((s) => ({ ...s })),
  }));
}
