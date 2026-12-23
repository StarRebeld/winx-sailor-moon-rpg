import type { GridPoint, Unit } from './types';

export type DifficultyMode = 'story' | 'normal' | 'veteran';
export type EnemyAiClass = 'tank' | 'mage_flyer' | 'boss';

export interface EnemyTurnContext {
  difficulty?: DifficultyMode;
  /** Number of enemy actions already committed to each ally ID during the current enemy turn. */
  targetFocusCounts?: Record<string, number>;
  turnNumber?: number;
}

export const DEFAULT_DIFFICULTY: DifficultyMode = 'normal';
export const ENEMY_MP_REGEN_PER_TURN = 10;
export const MAX_ENEMY_FOCUS_PER_ALLY = 2;

export const LEADER_RUN_SPEED_PX = 225;

export const DIFFICULTY_META: Readonly<
  Record<
    DifficultyMode,
    {
      label: string;
      shortDesc: string;
      damageMultiplier: number;
      maxFocusPerAlly: number;
      targetSpreadPenalty: number;
      debuffBonus: number;
    }
  >
> = {
  story: {
    label: 'História',
    shortDesc: 'Inimigos causam -20% de dano e variam mais os alvos',
    damageMultiplier: 0.8,
    maxFocusPerAlly: 2,
    targetSpreadPenalty: 28,
    debuffBonus: 6,
  },
  normal: {
    label: 'Normal',
    shortDesc: 'IA tática equilibrada com trava anti-foco (padrão)',
    damageMultiplier: 1.0,
    maxFocusPerAlly: 2,
    targetSpreadPenalty: 10,
    debuffBonus: 14,
  },
  veteran: {
    label: 'Veterano',
    shortDesc: 'IA agressiva que otimiza debuffs e foco tático',
    damageMultiplier: 1.0,
    maxFocusPerAlly: 2,
    targetSpreadPenalty: 2,
    debuffBonus: 26,
  },
};

export function normalizeDifficulty(raw: unknown): DifficultyMode {
  if (raw === 'story' || raw === 'normal' || raw === 'veteran') return raw;
  return DEFAULT_DIFFICULTY;
}

export function getDifficultyDamageMultiplier(
  difficulty: DifficultyMode = DEFAULT_DIFFICULTY
): number {
  return DIFFICULTY_META[normalizeDifficulty(difficulty)].damageMultiplier;
}

export function scaleEnemyDamageByDifficulty(
  damage: number,
  difficulty: DifficultyMode = DEFAULT_DIFFICULTY,
  minFloor = 2
): number {
  const mult = getDifficultyDamageMultiplier(difficulty);
  if (mult === 1) return damage;
  return Math.max(minFloor, Math.round(damage * mult));
}

const TANK_TEMPLATE_IDS = new Set([
  'troll_pantano',
  'minotauro_magix',
  'knut',
  'brandon',
  'sky',
]);

const MAGE_FLYER_TEMPLATE_IDS = new Set([
  'jadeite',
  'nephrite',
  'zoisite',
  'kunzite',
  'gargula_torre',
  'dark_specter',
  'shadow_fiend',
  'morga',
]);

const BOSS_TEMPLATE_IDS = new Set([
  'icy',
  'darcy',
  'stormy',
  'mega_trix',
  'beryl',
  'galaxia',
  'guardiao_pantano',
  'jadeite',
  'nephrite',
  'zoisite',
  'kunzite',
]);

/**
 * Primary movement/targeting archetype for an enemy unit.
 * Note: Named mage-generals (jadeite, nephrite, zoisite, kunzite) use
 * 'mage_flyer' positioning/targeting while also obeying boss spell rules via isBossAiUnit().
 */
export function classifyEnemyAiClass(
  unit: Pick<Unit, 'templateId' | 'isBoss' | 'aiProfile'>
): EnemyAiClass {
  if (TANK_TEMPLATE_IDS.has(unit.templateId)) {
    return 'tank';
  }
  if (MAGE_FLYER_TEMPLATE_IDS.has(unit.templateId)) {
    return 'mage_flyer';
  }
  if (unit.aiProfile === 'melee_rusher') {
    return 'tank';
  }
  if (unit.isBoss || BOSS_TEMPLATE_IDS.has(unit.templateId)) {
    return 'boss';
  }
  return 'mage_flyer';
}

/**
 * True for bosses and named generals who obey strategic AoE (>= 2 allies)
 * and Supreme (HP < 60% or full MP) gates.
 */
export function isBossAiUnit(unit: Pick<Unit, 'templateId' | 'isBoss'>): boolean {
  return Boolean(unit.isBoss || BOSS_TEMPLATE_IDS.has(unit.templateId));
}

/**
 * Checks whether an AoE spell (3x3 square / Cross +) hits at least 2 heroines.
 */
export function isSquareOrCrossAoe(skill: { aoeShape?: string; aoeRadius?: number }): boolean {
  return (
    skill.aoeShape === 'square' ||
    skill.aoeShape === 'cross' ||
    (skill.aoeRadius ?? 0) >= 1
  );
}

export function shouldBossCastAoe(hitCount: number): boolean {
  return hitCount >= 2;
}

/**
 * Bosses reserve Supreme skills strategically for when HP < 60% OR MP is full (>= 95%).
 */
export function shouldBossUseSupreme(
  enemy: Pick<Unit, 'hp' | 'maxHp' | 'mp' | 'maxMp'>
): boolean {
  const hpRatio = enemy.hp / Math.max(1, enemy.maxHp);
  const mpRatio = enemy.mp / Math.max(1, enemy.maxMp);
  return hpRatio < 0.6 || mpRatio >= 0.95;
}

/**
 * Anti-Focus (No Gang-Up):
 * Returns true if the target is allowed under the max-2-attackers-per-ally-per-turn cap,
 * unless no alternative living ally exists.
 */
export function isTargetAllowedUnderAntiFocus(
  targetId: string,
  allies: ReadonlyArray<{ id: string }>,
  focusCounts: Record<string, number> | undefined,
  difficulty: DifficultyMode = DEFAULT_DIFFICULTY
): boolean {
  if (!focusCounts) return true;
  const maxCap = DIFFICULTY_META[normalizeDifficulty(difficulty)].maxFocusPerAlly;
  const current = focusCounts[targetId] ?? 0;
  if (current < maxCap) return true;
  // Allow exceeding cap only if every living ally has already hit the cap
  return !allies.some((a) => (focusCounts[a.id] ?? 0) < maxCap);
}

/**
 * Soft target-spreading penalty so Story varies targets strongly, Normal stays balanced,
 * and Veteran presses tactical focus within the fair cap.
 */
export function getTargetFocusPenalty(
  targetId: string,
  focusCounts: Record<string, number> | undefined,
  difficulty: DifficultyMode = DEFAULT_DIFFICULTY
): number {
  if (!focusCounts) return 0;
  const count = focusCounts[targetId] ?? 0;
  if (count <= 0) return 0;
  const meta = DIFFICULTY_META[normalizeDifficulty(difficulty)];
  return count * meta.targetSpreadPenalty;
}

/**
 * Computes positioning bonus for a tank trying to intercept allies
 * AND stay between nearby allies and friendly ranged/mage enemies.
 */
export function computeTankInterceptBonus(
  pos: GridPoint,
  allies: ReadonlyArray<Pick<Unit, 'x' | 'y'>>,
  friendlyRanged: ReadonlyArray<Pick<Unit, 'x' | 'y'>>,
  minAllyDist: number
): number {
  let score = minAllyDist === 1 ? 28 : Math.max(0, 18 - minAllyDist * 3.5);
  // Reward standing closer to allies than the fragile ranged allies behind us
  for (const backliner of friendlyRanged) {
    const backDistToNearestAlly = allies.reduce(
      (best, a) => Math.min(best, Math.abs(backliner.x - a.x) + Math.abs(backliner.y - a.y)),
      Infinity
    );
    const distToBackliner = Math.abs(pos.x - backliner.x) + Math.abs(pos.y - backliner.y);
    if (distToBackliner <= 3 && minAllyDist < backDistToNearestAlly) {
      score += 10;
      break;
    }
  }
  return score;
}

/**
 * Computes ideal positioning bonus for mages & flyers:
 * prefer range 3-4, strongly discourage being surrounded in melee (dist <= 1).
 */
export function computeMageFlyerSpacingBonus(
  pos: GridPoint,
  allies: ReadonlyArray<Pick<Unit, 'x' | 'y'>>,
  minAllyDist: number
): number {
  const adjacentAllies = allies.filter(
    (a) => Math.abs(pos.x - a.x) + Math.abs(pos.y - a.y) <= 1
  ).length;
  if (adjacentAllies >= 2) {
    return -24 - (adjacentAllies - 2) * 10;
  }
  if (minAllyDist === 1) {
    return -14;
  }
  if (minAllyDist === 3 || minAllyDist === 4) {
    return 18;
  }
  if (minAllyDist === 2) {
    return 8;
  }
  return Math.max(-10, 6 - (minAllyDist - 4) * 3);
}

/**
 * Target priority bonus for mages & flyers: lower RES and HP < 50% are prime targets.
 */
export function computeMageTargetPriorityBonus(
  target: Pick<Unit, 'hp' | 'maxHp' | 'res'>
): number {
  const hpRatio = target.hp / Math.max(1, target.maxHp);
  const lowResBonus = Math.max(0, 22 - target.res) * 1.1;
  const lowHpBonus = hpRatio < 0.5 ? 24 + (0.5 - hpRatio) * 28 : (1 - hpRatio) * 8;
  return lowResBonus + lowHpBonus;
}

/**
 * Increment anti-focus count after an enemy commits an offensive action against a target.
 */
export function recordEnemyTargetFocus(
  focusCounts: Record<string, number>,
  targetId: string | null | undefined
): void {
  if (!targetId) return;
  focusCounts[targetId] = (focusCounts[targetId] ?? 0) + 1;
}

/**
 * Regenerate +10 MP for living enemies at the start/end of their turn.
 */
export function applyEnemyMpRegen(units: Unit[], amount = ENEMY_MP_REGEN_PER_TURN): Unit[] {
  return units.map((u) =>
    u.faction === 'enemy' && u.hp > 0
      ? { ...u, mp: Math.min(u.maxMp, u.mp + amount) }
      : u
  );
}

/**
 * Balanced Season 1 enemy stat curve (Levels 5 to 14).
 * Ensures early chapters (Lv.5-6) remain approachable and finale bosses (Lv.12-14)
 * feel rewarding without unfair one-shots.
 */
export interface BalancedEnemyCurveTarget {
  level: number;
  commonHp: number;
  commonAtk: number;
  commonMag: number;
  commonDef: number;
  commonRes: number;
  bossHp: number;
  bossAtk: number;
  bossMag: number;
  bossDef: number;
  bossRes: number;
}

export function getBalancedEnemyCurveForLevel(level: number): BalancedEnemyCurveTarget {
  const lv = Math.max(5, Math.min(14, Math.floor(level)));
  const step = lv - 5; // 0..9
  return {
    level: lv,
    commonHp: Math.round(78 + step * 10),
    commonAtk: Math.round(16 + step * 1.6),
    commonMag: Math.round(15 + step * 1.7),
    commonDef: Math.round(9 + step * 0.9),
    commonRes: Math.round(9 + step * 0.9),
    bossHp: Math.round(136 + step * 16),
    bossAtk: Math.round(20 + step * 1.7),
    bossMag: Math.round(22 + step * 1.8),
    bossDef: Math.round(11 + step * 0.9),
    bossRes: Math.round(12 + step * 1.0),
  };
}
