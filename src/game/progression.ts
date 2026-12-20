import type { HeroId, HeroProgressEntry, HeroProgressMap, Unit } from './types';

export const XP_PER_LEVEL = 100;
export const XP_COMMON_ENEMY = 35;
export const XP_ELITE_OR_BOSS_ENEMY = 80;

export const LEVEL_UP_BONUS = {
  maxHp: 15,
  maxMp: 10,
  power: 3,
} as const;

const BOSS_TEMPLATE_IDS = new Set([
  'icy',
  'darcy',
  'stormy',
  'mega_trix',
  'beryl',
  'galaxia',
]);

export function createDefaultHeroEntry(): HeroProgressEntry {
  return {
    level: 1,
    xp: 0,
    bonusMaxHp: 0,
    bonusMaxMp: 0,
    bonusPower: 0,
  };
}

export function createDefaultHeroProgress(): HeroProgressMap {
  return {
    bunny: createDefaultHeroEntry(),
    stella: createDefaultHeroEntry(),
  };
}

export function templateToHeroId(templateId: string): HeroId | null {
  if (templateId === 'bunny_civil' || templateId === 'sailor_moon') return 'bunny';
  if (templateId === 'stella_civil' || templateId === 'stella_winx') return 'stella';
  return null;
}

export function isEliteOrBossEnemy(
  unit: Pick<Unit, 'templateId' | 'title' | 'isBoss'>
): boolean {
  if (unit.isBoss || BOSS_TEMPLATE_IDS.has(unit.templateId)) {
    return true;
  }
  const idLower = unit.templateId.toLowerCase();
  const titleLower = unit.title.toLowerCase();
  return (
    idLower.includes('elite') ||
    idLower.includes('guard') ||
    titleLower.includes('elite') ||
    titleLower.includes('guarda') ||
    titleLower.includes('chefe')
  );
}

/**
 * XP reward for defeating an enemy in any tactical battle:
 * - Common monster: +35 XP
 * - Elite / Boss: +80 XP
 */
export function getEnemyXpReward(
  unit: Pick<Unit, 'templateId' | 'title' | 'isBoss'>
): number {
  return isEliteOrBossEnemy(unit) ? XP_ELITE_OR_BOSS_ENEMY : XP_COMMON_ENEMY;
}

export function applyXpToEntry(
  entry: HeroProgressEntry,
  xpGain: number
): { entry: HeroProgressEntry; levelsGained: number } {
  const safeGain = Math.max(0, Math.floor(xpGain));
  let level = Math.max(1, Math.floor(entry.level));
  let xp = Math.max(0, Math.floor(entry.xp)) + safeGain;
  let levelsGained = 0;

  while (xp >= XP_PER_LEVEL) {
    xp -= XP_PER_LEVEL;
    level += 1;
    levelsGained += 1;
  }

  return {
    entry: {
      level,
      xp,
      bonusMaxHp: entry.bonusMaxHp + levelsGained * LEVEL_UP_BONUS.maxHp,
      bonusMaxMp: entry.bonusMaxMp + levelsGained * LEVEL_UP_BONUS.maxMp,
      bonusPower: entry.bonusPower + levelsGained * LEVEL_UP_BONUS.power,
    },
    levelsGained,
  };
}

export interface PartyLevelUpResult {
  heroId: HeroId;
  displayName: string;
  newLevel: number;
  levelsGained: number;
}

/**
 * Grants XP equally to both playable heroines (Bunny/Sailor Moon and Stella).
 * Luna remains outside the playable party.
 */
export function grantPartyXp(
  progress: HeroProgressMap,
  xpGain: number
): { progress: HeroProgressMap; levelUps: PartyLevelUpResult[] } {
  const safeGain = Math.max(0, Math.floor(xpGain));
  if (safeGain <= 0) {
    return { progress, levelUps: [] };
  }
  const bunnyRes = applyXpToEntry(progress.bunny, safeGain);
  const stellaRes = applyXpToEntry(progress.stella, safeGain);

  const levelUps: PartyLevelUpResult[] = [];
  if (bunnyRes.levelsGained > 0) {
    levelUps.push({
      heroId: 'bunny',
      displayName: 'Bunny / Sailor Moon',
      newLevel: bunnyRes.entry.level,
      levelsGained: bunnyRes.levelsGained,
    });
  }
  if (stellaRes.levelsGained > 0) {
    levelUps.push({
      heroId: 'stella',
      displayName: 'Stella',
      newLevel: stellaRes.entry.level,
      levelsGained: stellaRes.levelsGained,
    });
  }

  return {
    progress: {
      bunny: bunnyRes.entry,
      stella: stellaRes.entry,
    },
    levelUps,
  };
}

/**
 * Applies saved permanent level bonuses (+15 HP Max, +10 MP Max, +3 ATK/MAG per level above 1)
 * onto a freshly spawned or existing Bunny/Sailor Moon or Stella unit without double-counting.
 */
export function syncUnitWithHeroProgress(
  unit: Unit,
  progress: HeroProgressMap,
  options?: { restoreFullOnLevelUp?: boolean; previousLevel?: number }
): Unit {
  const heroId = templateToHeroId(unit.templateId);
  if (!heroId) return unit;

  const entry = progress[heroId];
  const prevLvl = options?.previousLevel ?? unit.level ?? 1;
  const levelDiff = entry.level - prevLvl;

  // Derive delta carefully so repeated calls are 100% idempotent
  const deltaMaxHp = levelDiff * LEVEL_UP_BONUS.maxHp;
  const deltaMaxMp = levelDiff * LEVEL_UP_BONUS.maxMp;
  const deltaPower = levelDiff * LEVEL_UP_BONUS.power;

  const nextMaxHp = Math.max(1, unit.maxHp + deltaMaxHp);
  const nextMaxMp = Math.max(0, unit.maxMp + deltaMaxMp);
  const nextAtk = Math.max(1, unit.atk + deltaPower);
  const nextMag = Math.max(1, unit.mag + deltaPower);

  const shouldRestoreFull = Boolean(options?.restoreFullOnLevelUp && levelDiff > 0);

  return {
    ...unit,
    level: entry.level,
    xp: entry.xp,
    maxHp: nextMaxHp,
    maxMp: nextMaxMp,
    hp: shouldRestoreFull ? nextMaxHp : Math.min(nextMaxHp, Math.max(0, unit.hp)),
    mp: shouldRestoreFull ? nextMaxMp : Math.min(nextMaxMp, Math.max(0, unit.mp)),
    atk: nextAtk,
    mag: nextMag,
  };
}

/**
 * Applies absolute permanent bonuses from level 1 base template stats.
 * Safe when creating new civil or battle heroine units from scratch.
 */
export function hydrateFreshHeroFromProgress(
  baseUnit: Unit,
  progress: HeroProgressMap
): Unit {
  const heroId = templateToHeroId(baseUnit.templateId);
  if (!heroId) return baseUnit;
  const entry = progress[heroId];
  const maxHp = baseUnit.maxHp + entry.bonusMaxHp;
  const maxMp = baseUnit.maxMp + entry.bonusMaxMp;
  return {
    ...baseUnit,
    level: entry.level,
    xp: entry.xp,
    maxHp,
    maxMp,
    hp: maxHp,
    mp: maxMp,
    atk: baseUnit.atk + entry.bonusPower,
    mag: baseUnit.mag + entry.bonusPower,
  };
}

export function normalizeHeroEntry(raw: unknown): HeroProgressEntry {
  if (!raw || typeof raw !== 'object') return createDefaultHeroEntry();
  const obj = raw as Record<string, unknown>;
  const level =
    typeof obj.level === 'number' && Number.isFinite(obj.level) && obj.level >= 1
      ? Math.floor(obj.level)
      : 1;
  const xpRaw =
    typeof obj.xp === 'number' && Number.isFinite(obj.xp) && obj.xp >= 0
      ? Math.floor(obj.xp)
      : 0;
  const clampedXp = xpRaw % XP_PER_LEVEL;
  const levelsAbove1 = Math.max(0, level - 1);
  return {
    level,
    xp: clampedXp,
    bonusMaxHp: levelsAbove1 * LEVEL_UP_BONUS.maxHp,
    bonusMaxMp: levelsAbove1 * LEVEL_UP_BONUS.maxMp,
    bonusPower: levelsAbove1 * LEVEL_UP_BONUS.power,
  };
}

export function normalizeHeroProgress(raw: unknown): HeroProgressMap {
  if (!raw || typeof raw !== 'object') return createDefaultHeroProgress();
  const obj = raw as Record<string, unknown>;
  return {
    bunny: normalizeHeroEntry(obj.bunny),
    stella: normalizeHeroEntry(obj.stella),
  };
}
