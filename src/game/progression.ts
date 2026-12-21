import type {
  BattleMetrics,
  HeroId,
  HeroProgressEntry,
  HeroProgressMap,
  LevelUpBannerEntry,
  LevelUpStatGains,
  Unit,
} from './types';

export const MAX_LEVEL = 20;
export const XP_PER_LEVEL = 100;
export const XP_COMMON_ENEMY = 35;
export const XP_ELITE_OR_BOSS_ENEMY = 80;

/**
 * Legacy fixed bonuses preserved ONLY when migrating older saves that have
 * level > 1 without stored RNG bonuses.
 */
export const LEVEL_UP_BONUS = {
  maxHp: 15,
  maxMp: 10,
  power: 3,
} as const;

export const LEVEL_UP_RNG_RANGES = {
  maxHp: { min: 8, max: 18 },
  maxMp: { min: 5, max: 12 },
  power: { min: 1, max: 4 },
  def: { min: 1, max: 3 },
  res: { min: 1, max: 3 },
  spd: { min: 1, max: 3 },
} as const;

export type RngFn = () => number;

function rollIntInclusive(min: number, max: number, rng: RngFn = Math.random): number {
  const sample = rng();
  const safe = Number.isFinite(sample) ? Math.min(0.999999999, Math.max(0, sample)) : 0;
  return min + Math.floor(safe * (max - min + 1));
}

export function createZeroGains(): LevelUpStatGains {
  return { maxHp: 0, maxMp: 0, power: 0, def: 0, res: 0, spd: 0 };
}

export function rollLevelUpGains(rng: RngFn = Math.random): LevelUpStatGains {
  return {
    maxHp: rollIntInclusive(LEVEL_UP_RNG_RANGES.maxHp.min, LEVEL_UP_RNG_RANGES.maxHp.max, rng),
    maxMp: rollIntInclusive(LEVEL_UP_RNG_RANGES.maxMp.min, LEVEL_UP_RNG_RANGES.maxMp.max, rng),
    power: rollIntInclusive(LEVEL_UP_RNG_RANGES.power.min, LEVEL_UP_RNG_RANGES.power.max, rng),
    def: rollIntInclusive(LEVEL_UP_RNG_RANGES.def.min, LEVEL_UP_RNG_RANGES.def.max, rng),
    res: rollIntInclusive(LEVEL_UP_RNG_RANGES.res.min, LEVEL_UP_RNG_RANGES.res.max, rng),
    spd: rollIntInclusive(LEVEL_UP_RNG_RANGES.spd.min, LEVEL_UP_RNG_RANGES.spd.max, rng),
  };
}

export function formatLevelLabel(level: number, compact = false): string {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.floor(level)));
  if (clamped >= MAX_LEVEL) {
    return compact ? `Nv.${MAX_LEVEL} (MÁX)` : `Nv. ${MAX_LEVEL} (MÁX)`;
  }
  return compact ? `Nv.${clamped}` : `Nv. ${clamped}`;
}

export function formatLevelUpGains(gains: LevelUpStatGains): string {
  return [
    `HP +${gains.maxHp}`,
    `MP +${gains.maxMp}`,
    `Poder +${gains.power}`,
    `DEF +${gains.def}`,
    `RES +${gains.res}`,
    `VEL +${gains.spd}`,
  ].join(', ');
}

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
    bonusDef: 0,
    bonusRes: 0,
    bonusSpd: 0,
  };
}

export function createDefaultHeroProgress(): HeroProgressMap {
  return {
    bunny: createDefaultHeroEntry(),
    stella: createDefaultHeroEntry(),
    ami: createDefaultHeroEntry(),
    tecna: createDefaultHeroEntry(),
    makoto: createDefaultHeroEntry(),
  };
}

export function templateToHeroId(templateId: string): HeroId | null {
  if (templateId === 'bunny_civil' || templateId === 'sailor_moon') return 'bunny';
  if (templateId === 'stella_civil' || templateId === 'stella_winx') return 'stella';
  if (templateId === 'ami_civil' || templateId === 'sailor_mercury') return 'ami';
  if (templateId === 'tecna_winx') return 'tecna';
  if (templateId === 'makoto_civil' || templateId === 'sailor_jupiter') return 'makoto';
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
  xpGain: number,
  rng: RngFn = Math.random
): { entry: HeroProgressEntry; levelsGained: number; gains: LevelUpStatGains } {
  const safeBaseLevel = Math.min(MAX_LEVEL, Math.max(1, Math.floor(entry.level)));
  const totalGains = createZeroGains();

  if (safeBaseLevel >= MAX_LEVEL) {
    return {
      entry: {
        ...entry,
        level: MAX_LEVEL,
        xp: 0,
      },
      levelsGained: 0,
      gains: totalGains,
    };
  }

  const safeGain = Math.max(0, Math.floor(xpGain));
  let level = safeBaseLevel;
  let xp = Math.max(0, Math.floor(entry.xp)) + safeGain;
  let levelsGained = 0;

  while (xp >= XP_PER_LEVEL && level < MAX_LEVEL) {
    xp -= XP_PER_LEVEL;
    level += 1;
    levelsGained += 1;
    const roll = rollLevelUpGains(rng);
    totalGains.maxHp += roll.maxHp;
    totalGains.maxMp += roll.maxMp;
    totalGains.power += roll.power;
    totalGains.def += roll.def;
    totalGains.res += roll.res;
    totalGains.spd += roll.spd;
  }

  if (level >= MAX_LEVEL) {
    level = MAX_LEVEL;
    xp = 0;
  }

  return {
    entry: {
      level,
      xp,
      bonusMaxHp: entry.bonusMaxHp + totalGains.maxHp,
      bonusMaxMp: entry.bonusMaxMp + totalGains.maxMp,
      bonusPower: entry.bonusPower + totalGains.power,
      bonusDef: (entry.bonusDef ?? 0) + totalGains.def,
      bonusRes: (entry.bonusRes ?? 0) + totalGains.res,
      bonusSpd: (entry.bonusSpd ?? 0) + totalGains.spd,
    },
    levelsGained,
    gains: totalGains,
  };
}

export type PartyLevelUpResult = LevelUpBannerEntry;

export const HERO_DISPLAY_NAMES: Record<HeroId, string> = {
  bunny: 'Bunny / Sailor Moon',
  stella: 'Stella',
  ami: 'Ami / Sailor Mercury',
  tecna: 'Tecna',
  makoto: 'Makoto / Sailor Júpiter',
};

export const HERO_SHORT_NAMES: Record<HeroId, string> = {
  bunny: 'Sailor Moon',
  stella: 'Stella',
  ami: 'Sailor Mercury',
  tecna: 'Tecna',
  makoto: 'Sailor Júpiter',
};

export const HERO_PORTRAIT_TEMPLATES: Record<HeroId, string> = {
  bunny: 'sailor_moon',
  stella: 'stella_winx',
  ami: 'sailor_mercury',
  tecna: 'tecna_winx',
  makoto: 'sailor_jupiter',
};

export type BattleRankLetter = 'S' | 'A' | 'B' | 'C';

export interface BattleRankInfo {
  rank: BattleRankLetter;
  label: string;
  badgeClass: string;
}

export function computeBattleRank(metrics: Pick<BattleMetrics, 'turns' | 'skillsCast'>): BattleRankInfo {
  const turns = Math.max(1, metrics.turns);
  const skills = Math.max(0, metrics.skillsCast);

  if (turns <= 4 || (turns <= 5 && skills >= 2)) {
    return {
      rank: 'S',
      label: 'Impecável',
      badgeClass:
        'bg-gradient-to-br from-amber-300 via-yellow-200 to-amber-500 text-[#090B1A] border-amber-100 shadow-[0_0_16px_rgba(250,204,21,0.5)]',
    };
  }
  if (turns <= 7) {
    return {
      rank: 'A',
      label: 'Excelente',
      badgeClass:
        'bg-gradient-to-br from-sky-300 via-cyan-200 to-sky-500 text-[#061224] border-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.4)]',
    };
  }
  if (turns <= 10) {
    return {
      rank: 'B',
      label: 'Boa Luta',
      badgeClass:
        'bg-gradient-to-br from-emerald-300 to-emerald-500 text-[#061A14] border-emerald-100',
    };
  }
  return {
    rank: 'C',
    label: 'Concluída',
    badgeClass:
      'bg-slate-700/90 text-slate-100 border-slate-400/70',
  };
}

/**
 * Grants XP equally to the active playable party heroines (defaulting to Bunny & Stella)
 * up to MAX_LEVEL (20). Each heroine rolls RNG stat gains independently.
 * Luna remains outside the playable party.
 */
export function grantPartyXp(
  progress: HeroProgressMap,
  xpGain: number,
  rng: RngFn = Math.random,
  partyHeroIds: HeroId[] = ['bunny', 'stella']
): { progress: HeroProgressMap; levelUps: PartyLevelUpResult[] } {
  const safeGain = Math.max(0, Math.floor(xpGain));
  if (safeGain <= 0) {
    return { progress, levelUps: [] };
  }

  const nextProgress: HeroProgressMap = { ...progress };
  const levelUps: PartyLevelUpResult[] = [];

  for (const heroId of partyHeroIds) {
    const res = applyXpToEntry(nextProgress[heroId] ?? createDefaultHeroEntry(), safeGain, rng);
    nextProgress[heroId] = res.entry;
    if (res.levelsGained > 0) {
      levelUps.push({
        heroId,
        displayName: HERO_DISPLAY_NAMES[heroId],
        newLevel: res.entry.level,
        levelsGained: res.levelsGained,
        gains: res.gains,
      });
    }
  }

  return {
    progress: nextProgress,
    levelUps,
  };
}

/**
 * Applies exact RNG permanent stat deltas onto an existing Bunny/Sailor Moon
 * or Stella unit without double-counting, restoring HP and MP to 100% on level up.
 */
export function syncUnitWithHeroProgress(
  unit: Unit,
  progress: HeroProgressMap,
  options?: {
    restoreFullOnLevelUp?: boolean;
    previousLevel?: number;
    previousEntry?: HeroProgressEntry;
  }
): Unit {
  const heroId = templateToHeroId(unit.templateId);
  if (!heroId) return unit;

  const entry = progress[heroId];
  const prevEntry = options?.previousEntry;
  const prevLvl = prevEntry?.level ?? options?.previousLevel ?? unit.level ?? 1;
  const levelDiff = entry.level - prevLvl;

  let deltaMaxHp = 0;
  let deltaMaxMp = 0;
  let deltaPower = 0;
  let deltaDef = 0;
  let deltaRes = 0;
  let deltaSpd = 0;

  if (prevEntry) {
    deltaMaxHp = entry.bonusMaxHp - prevEntry.bonusMaxHp;
    deltaMaxMp = entry.bonusMaxMp - prevEntry.bonusMaxMp;
    deltaPower = entry.bonusPower - prevEntry.bonusPower;
    deltaDef = (entry.bonusDef ?? 0) - (prevEntry.bonusDef ?? 0);
    deltaRes = (entry.bonusRes ?? 0) - (prevEntry.bonusRes ?? 0);
    deltaSpd = (entry.bonusSpd ?? 0) - (prevEntry.bonusSpd ?? 0);
  } else if (levelDiff !== 0) {
    deltaMaxHp = levelDiff * LEVEL_UP_BONUS.maxHp;
    deltaMaxMp = levelDiff * LEVEL_UP_BONUS.maxMp;
    deltaPower = levelDiff * LEVEL_UP_BONUS.power;
  }

  const nextMaxHp = Math.max(1, unit.maxHp + deltaMaxHp);
  const nextMaxMp = Math.max(0, unit.maxMp + deltaMaxMp);
  const nextAtk = Math.max(1, unit.atk + deltaPower);
  const nextMag = Math.max(1, unit.mag + deltaPower);
  const nextDef = Math.max(0, unit.def + deltaDef);
  const nextRes = Math.max(0, unit.res + deltaRes);
  const nextSpd = Math.max(1, unit.spd + deltaSpd);

  const shouldRestoreFull = Boolean(options?.restoreFullOnLevelUp && levelDiff > 0);

  return {
    ...unit,
    level: entry.level,
    xp: entry.level >= MAX_LEVEL ? 0 : entry.xp,
    maxHp: nextMaxHp,
    maxMp: nextMaxMp,
    hp: shouldRestoreFull ? nextMaxHp : Math.min(nextMaxHp, Math.max(0, unit.hp)),
    mp: shouldRestoreFull ? nextMaxMp : Math.min(nextMaxMp, Math.max(0, unit.mp)),
    atk: nextAtk,
    mag: nextMag,
    def: nextDef,
    res: nextRes,
    spd: nextSpd,
  };
}

/**
 * Applies absolute permanent RNG bonuses from level 1 base template stats.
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
    xp: entry.level >= MAX_LEVEL ? 0 : entry.xp,
    maxHp,
    maxMp,
    hp: maxHp,
    mp: maxMp,
    atk: baseUnit.atk + entry.bonusPower,
    mag: baseUnit.mag + entry.bonusPower,
    def: baseUnit.def + (entry.bonusDef ?? 0),
    res: baseUnit.res + (entry.bonusRes ?? 0),
    spd: baseUnit.spd + (entry.bonusSpd ?? 0),
  };
}

function toFiniteNonNegInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return null;
}

export function normalizeHeroEntry(raw: unknown): HeroProgressEntry {
  if (!raw || typeof raw !== 'object') return createDefaultHeroEntry();
  const obj = raw as Record<string, unknown>;
  const rawLevel =
    typeof obj.level === 'number' && Number.isFinite(obj.level) && obj.level >= 1
      ? Math.floor(obj.level)
      : 1;
  const level = Math.min(MAX_LEVEL, rawLevel);
  const xpRaw = toFiniteNonNegInt(obj.xp) ?? 0;
  const clampedXp = level >= MAX_LEVEL ? 0 : xpRaw % XP_PER_LEVEL;

  const rawLevelsAbove1 = Math.max(0, rawLevel - 1);
  const levelsAbove1 = Math.max(0, level - 1);
  const scaleRatio = rawLevel > MAX_LEVEL && rawLevelsAbove1 > 0 ? levelsAbove1 / rawLevelsAbove1 : 1;

  const savedHp = toFiniteNonNegInt(obj.bonusMaxHp);
  const savedMp = toFiniteNonNegInt(obj.bonusMaxMp);
  const savedPower = toFiniteNonNegInt(obj.bonusPower);
  const savedDef = toFiniteNonNegInt(obj.bonusDef);
  const savedRes = toFiniteNonNegInt(obj.bonusRes);
  const savedSpd = toFiniteNonNegInt(obj.bonusSpd);

  const bonusMaxHp =
    savedHp !== null ? Math.round(savedHp * scaleRatio) : levelsAbove1 * LEVEL_UP_BONUS.maxHp;
  const bonusMaxMp =
    savedMp !== null ? Math.round(savedMp * scaleRatio) : levelsAbove1 * LEVEL_UP_BONUS.maxMp;
  const bonusPower =
    savedPower !== null ? Math.round(savedPower * scaleRatio) : levelsAbove1 * LEVEL_UP_BONUS.power;
  const bonusDef = savedDef !== null ? Math.round(savedDef * scaleRatio) : 0;
  const bonusRes = savedRes !== null ? Math.round(savedRes * scaleRatio) : 0;
  const bonusSpd = savedSpd !== null ? Math.round(savedSpd * scaleRatio) : 0;

  return {
    level,
    xp: clampedXp,
    bonusMaxHp,
    bonusMaxMp,
    bonusPower,
    bonusDef,
    bonusRes,
    bonusSpd,
  };
}

export function normalizeHeroProgress(raw: unknown): HeroProgressMap {
  if (!raw || typeof raw !== 'object') return createDefaultHeroProgress();
  const obj = raw as Record<string, unknown>;
  return {
    bunny: normalizeHeroEntry(obj.bunny),
    stella: normalizeHeroEntry(obj.stella),
    ami: normalizeHeroEntry(obj.ami),
    tecna: normalizeHeroEntry(obj.tecna),
    makoto: normalizeHeroEntry(obj.makoto),
  };
}
