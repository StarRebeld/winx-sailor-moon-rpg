/**
 * Dual-scope item usage rule:
 * - In tactical battle (`mode === 'battle'`): strictly INDIVIDUAL — self or orthogonally adjacent ally (Manhattan <= 1).
 * - In free exploration (`mode === 'explore'`): strictly GROUP — all unlocked heroines & allies simultaneously.
 */

export interface GridCoord {
  x: number;
  y: number;
}

export function isAllyInBattleItemRange(
  activeUnit: GridCoord | null | undefined,
  target: GridCoord & { hp: number }
): boolean {
  if (target.hp <= 0) return false;
  if (!activeUnit) return true;
  const dist = Math.abs(activeUnit.x - target.x) + Math.abs(activeUnit.y - target.y);
  return dist <= 1;
}

export function getBattleItemTargets<
  T extends { id: string; x: number; y: number; hp: number; faction: string }
>(allies: readonly T[], activeUnit: (GridCoord & { id?: string }) | null | undefined): T[] {
  return allies.filter((u) => u.faction === 'ally' && isAllyInBattleItemRange(activeUnit, u));
}

export function getBattleItemRangeTag(
  activeUnit: (GridCoord & { id: string }) | null | undefined,
  target: GridCoord & { id: string }
): 'Você' | 'Adjacente' | 'Fora de alcance' {
  if (!activeUnit) return 'Adjacente';
  if (activeUnit.id === target.id) return 'Você';
  const dist = Math.abs(activeUnit.x - target.x) + Math.abs(activeUnit.y - target.y);
  return dist <= 1 ? 'Adjacente' : 'Fora de alcance';
}

export interface GroupItemTargetResult {
  appliedCount: number;
  totalHealedHp: number;
  totalHealedMp: number;
  totalPurified: number;
}

export function applyItemToPartyResult<T extends { id: string }>(
  members: readonly T[],
  applyFn: (member: T) => { unit: T; healedHp: number; healedMp: number; purifiedCount: number }
): { nextMembers: T[]; summary: GroupItemTargetResult } {
  const nextMembers: T[] = [];
  let appliedCount = 0;
  let totalHealedHp = 0;
  let totalHealedMp = 0;
  let totalPurified = 0;

  for (const m of members) {
    const res = applyFn(m);
    nextMembers.push(res.unit);
    if (res.healedHp > 0 || res.healedMp > 0 || res.purifiedCount > 0) {
      appliedCount += 1;
      totalHealedHp += res.healedHp;
      totalHealedMp += res.healedMp;
      totalPurified += res.purifiedCount;
    }
  }

  return {
    nextMembers,
    summary: { appliedCount, totalHealedHp, totalHealedMp, totalPurified },
  };
}
