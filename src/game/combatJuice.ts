import type { BattlePhase, Unit } from './types';

export type HitJuiceKind = 'light' | 'crit' | 'supreme' | 'ko';

export interface CombatJuiceState {
  hitStopTimer: number;
  trauma: number;
}

export interface CombatJuiceStepResult {
  freezeFrame: boolean;
  shakeX: number;
  shakeY: number;
}

const HIT_JUICE_PRESETS: Record<
  HitJuiceKind,
  { trauma: number; hitStopSec: number }
> = {
  light: { trauma: 0.38, hitStopSec: 0.04 },
  crit: { trauma: 0.78, hitStopSec: 0.085 },
  supreme: { trauma: 1.05, hitStopSec: 0.11 },
  ko: { trauma: 0.95, hitStopSec: 0.1 },
};

export function createCombatJuiceState(): CombatJuiceState {
  return { hitStopTimer: 0, trauma: 0 };
}

/**
 * Triggers punchy hit-stop freeze frames and squared camera trauma shake.
 * Honors the reducedMotion accessibility setting by suppressing both.
 */
export function triggerHitJuice(
  state: CombatJuiceState,
  kind: HitJuiceKind,
  reducedMotion = false
): void {
  if (reducedMotion) {
    state.hitStopTimer = 0;
    state.trauma = 0;
    return;
  }
  const preset = HIT_JUICE_PRESETS[kind];
  state.trauma = Math.min(1.25, Math.max(state.trauma, preset.trauma));
  state.hitStopTimer = Math.max(state.hitStopTimer, preset.hitStopSec);
}

/**
 * Advances hit-stop and quadratic trauma decay for one animation frame.
 * When `freezeFrame` is true, callers should keep the scene frozen briefly
 * while still displaying the camera jolt for crisp GBA/SNES impact feel.
 */
export function stepCombatJuice(
  state: CombatJuiceState,
  dt: number,
  reducedMotion = false,
  maxOffsetPx = 11
): CombatJuiceStepResult {
  if (reducedMotion) {
    state.hitStopTimer = 0;
    state.trauma = 0;
    return { freezeFrame: false, shakeX: 0, shakeY: 0 };
  }

  let freezeFrame = false;
  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    freezeFrame = true;
  }

  if (state.trauma > 0 && !freezeFrame) {
    state.trauma = Math.max(0, state.trauma - dt * 2.9);
  }

  const intensity = state.trauma * state.trauma * maxOffsetPx;
  if (intensity <= 0.15) {
    return { freezeFrame, shakeX: 0, shakeY: 0 };
  }
  return {
    freezeFrame,
    shakeX: (Math.random() * 2 - 1) * intensity,
    shakeY: (Math.random() * 2 - 1) * intensity,
  };
}

/**
 * Returns true when every living ally has committed an action during the player
 * phase and the auto-end-turn preference is enabled.
 */
export function shouldAutoEndPlayerTurn(
  units: readonly Pick<Unit, 'faction' | 'hp' | 'hasActed'>[],
  phase: BattlePhase,
  autoEndTurnEnabled = true
): boolean {
  if (!autoEndTurnEnabled || phase !== 'player') return false;
  const livingAllies = units.filter((u) => u.faction === 'ally' && u.hp > 0);
  if (livingAllies.length === 0) return false;
  return livingAllies.every((u) => u.hasActed);
}
