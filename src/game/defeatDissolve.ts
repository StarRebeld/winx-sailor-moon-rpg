/**
 * Pure helper for the 400ms SNES-style rapid-blink dissolve when a unit hits HP 0.
 * Zero allocations per frame and fully testable in Node.
 */

export const DEFEAT_DISSOLVE_MS = 400;

export interface DissolvePhase {
  /** 0 at moment of defeat, 1 once completely vanished. */
  progress: number;
  /** Final alpha multiplier (blinks rapidly on/off while fading out). */
  alpha: number;
  /** True once the 400ms dissolve finished and unit must stop rendering. */
  done: boolean;
}

/**
 * Syncs a mutable map of defeat start timestamps with the current live unit list.
 * Records `nowMs` when a unit first reaches `hp <= 0`, and clears it if revived.
 */
export function trackDefeatedUnits(
  defeatStartedAt: Map<string, number>,
  units: readonly { id: string; hp: number }[],
  nowMs: number
): void {
  const seen = new Set<string>();
  for (const u of units) {
    seen.add(u.id);
    if (u.hp <= 0) {
      if (!defeatStartedAt.has(u.id)) {
        defeatStartedAt.set(u.id, nowMs);
      }
    } else if (defeatStartedAt.has(u.id)) {
      defeatStartedAt.delete(u.id);
    }
  }
  for (const id of Array.from(defeatStartedAt.keys())) {
    if (!seen.has(id)) {
      defeatStartedAt.delete(id);
    }
  }
}

/**
 * Computes rapid SNES-style blinking dissolve alpha over 400ms.
 *Alternates sharp on/off flashes (~50ms cadence) while fading downward to 0.
 */
export function getDefeatDissolvePhase(
  startedAtMs: number | undefined,
  nowMs: number
): DissolvePhase {
  if (startedAtMs === undefined) {
    return { progress: 1, alpha: 0, done: true };
  }
  const elapsed = Math.max(0, nowMs - startedAtMs);
  if (elapsed >= DEFEAT_DISSOLVE_MS) {
    return { progress: 1, alpha: 0, done: true };
  }
  const progress = elapsed / DEFEAT_DISSOLVE_MS;
  // 8 crisp rapid blinks across 400ms (50ms per half-cycle -> classic 16-bit SNES vanish)
  const blinkBucket = Math.floor(elapsed / 50);
  const blinkOn = blinkBucket % 2 === 0;
  const fade = Math.max(0, 1 - progress * 0.85);
  const alpha = blinkOn ? fade : fade * 0.14;
  return { progress, alpha, done: false };
}

/**
 * Returns the visual alpha for a defeated unit (0 once completely vanished).
 */
export function getDefeatDissolveAlpha(
  startedAtMs: number | undefined,
  nowMs: number
): number {
  return getDefeatDissolvePhase(startedAtMs, nowMs).alpha;
}

/**
 * Returns true if the unit should still be drawn on the 10×6 tactical grid:
 * either alive (`hp > 0`) OR mid-400ms dissolve animation.
 */
export function isUnitVisibleDuringBattle(
  unit: { id: string; hp: number },
  defeatStartedAt: ReadonlyMap<string, number>,
  nowMs: number
): boolean {
  if (unit.hp > 0) return true;
  const startedAt = defeatStartedAt.get(unit.id);
  if (startedAt === undefined) return false;
  return !getDefeatDissolvePhase(startedAt, nowMs).done;
}
