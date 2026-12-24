import {
  HERO_VFX_4X4_GREEN_ASSETS,
  SPECIALIST_VFX_4X4_GREEN_ASSETS,
} from '../config/assetRegistry';
import {
  SPECIALIST_HERO_IDS,
  createSpecialistUnitById,
  isSpecialistId,
  type SpecialistId,
} from './alfeaSpecialists';
import {
  applyArtifactStatBonuses,
  loadEquippedArtifacts,
  type EquippedArtifactsMap,
} from './artifacts';
import {
  createBloomWinxUnit,
  createFloraWinxUnit,
  createSailorVUnit,
} from './ch4Scene1';
import { createTuxedoMaskUnit } from './chapter5';
import { createMirtaUnit } from './chapter7';
import { createMusaWinxUnit, createSailorMarsUnit } from './hikawaTemple';
import type { OverworldHeroId } from './overworldData';
import {
  MAX_LEVEL,
  XP_COMMON_ENEMY,
  XP_ELITE_OR_BOSS_ENEMY,
  XP_PER_LEVEL,
  rollLevelUpGains,
  type RngFn,
} from './progression';
import {
  createFairyStellaUnit,
  createSailorJupiterUnit,
  createSailorMercuryUnit,
  createSailorMoonUnit,
  createTecnaWinxUnit,
} from './scenarios';
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTY_META,
  classifyEnemyAiClass,
  computeMageFlyerSpacingBonus,
  computeMageTargetPriorityBonus,
  computeTankInterceptBonus,
  getTargetFocusPenalty,
  isBossAiUnit,
  isSquareOrCrossAoe,
  isTargetAllowedUnderAntiFocus,
  normalizeDifficulty,
  shouldBossCastAoe,
  shouldBossUseSupreme,
  type EnemyTurnContext,
} from './enemyAi';
import {
  isUnitRooted,
  isUnitSilenced,
  isUnitStunnedOrFrozen,
} from './statusExecution';
import { getEffectiveStats } from './tacticalLogic';
import type { Skill, Unit } from './types';

export const OVERWORLD_PROGRESS_STORAGE_KEY = 'winx_sm_overworld_progress_v1';
export const OVERWORLD_SQUAD_STORAGE_KEY = 'winx_sm_overworld_squad_v1';
export const OVERWORLD_START_LEVEL = 5;
export const OVERWORLD_MAX_SQUAD = 5;

/** Desbloqueio gradual das 4 habilidades mágicas de TODAS as 10 heroínas. */
export const SKILL_UNLOCK_LEVELS: readonly [number, number, number, number] = [5, 7, 10, 13];

export interface HeroVfx4x4Meta {
  cacheKey: string;
  url: string;
  row: 0 | 1 | 2 | 3;
  mode: 'projectile' | 'target_aoe' | 'self_aura' | 'beam_line';
  duration: number;
  glowColor: string;
  size: number;
  /** Uses strict pure-green chroma key to preserve glowing emerald sword & cyan hologram pixels */
  emeraldSafe?: boolean;
}

/**
 * Mapeamento direto das 8 folhas/linhas 4×4 (fundo verde #00FF00) de Sailor Mars e Musa Magic Winx.
 */
export const HERO_VFX_4X4_MAP: Readonly<Record<string, HeroVfx4x4Meta>> = {
  mars_akuryo_taisan: {
    cacheKey: 'hero_vfx_mars_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl,
    row: 0,
    mode: 'projectile',
    duration: 0.62,
    glowColor: '#FB923C',
    size: 108,
  },
  mars_mandalas_ardentes: {
    cacheKey: 'hero_vfx_mars_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl,
    row: 1,
    mode: 'target_aoe',
    duration: 0.72,
    glowColor: '#F97316',
    size: 156,
  },
  mars_chama_da_paixao: {
    cacheKey: 'hero_vfx_mars_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl,
    row: 2,
    mode: 'self_aura',
    duration: 0.7,
    glowColor: '#EF4444',
    size: 124,
  },
  mars_serpente_de_fogo: {
    cacheKey: 'hero_vfx_mars_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl,
    row: 3,
    mode: 'beam_line',
    duration: 0.85,
    glowColor: '#FACC15',
    size: 168,
  },
  musa_onda_sonora: {
    cacheKey: 'hero_vfx_musa_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl,
    row: 0,
    mode: 'beam_line',
    duration: 0.65,
    glowColor: '#E879F9',
    size: 146,
  },
  musa_harmonia_melody: {
    cacheKey: 'hero_vfx_musa_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl,
    row: 1,
    mode: 'self_aura',
    duration: 0.72,
    glowColor: '#34D399',
    size: 138,
  },
  musa_dissonancia_ensurdecedora: {
    cacheKey: 'hero_vfx_musa_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl,
    row: 2,
    mode: 'target_aoe',
    duration: 0.68,
    glowColor: '#C084FC',
    size: 124,
  },
  musa_crescendo_sinfonico: {
    cacheKey: 'hero_vfx_musa_4x4',
    url: HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl,
    row: 3,
    mode: 'target_aoe',
    duration: 0.88,
    glowColor: '#22D3EE',
    size: 192,
  },
  // ===== SKY (Fonte Rubra — Nv. 5, 7, 10, 13) =====
  sky_lamina_eraklyon: {
    cacheKey: 'specialist_vfx_sky_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl,
    row: 0,
    mode: 'target_aoe',
    duration: 0.62,
    glowColor: '#38BDF8',
    size: 136,
    emeraldSafe: true,
  },
  sky_juramento_radiante: {
    cacheKey: 'specialist_vfx_sky_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl,
    row: 1,
    mode: 'self_aura',
    duration: 0.74,
    glowColor: '#FACC15',
    size: 138,
    emeraldSafe: true,
  },
  sky_corte_solar: {
    cacheKey: 'specialist_vfx_sky_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl,
    row: 2,
    mode: 'beam_line',
    duration: 0.7,
    glowColor: '#7DD3FC',
    size: 162,
    emeraldSafe: true,
  },
  sky_julgamento_rei: {
    cacheKey: 'specialist_vfx_sky_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl,
    row: 3,
    mode: 'target_aoe',
    duration: 0.92,
    glowColor: '#FDE047',
    size: 204,
    emeraldSafe: true,
  },
  // ===== BRANDON (Fonte Rubra — Nv. 5, 7, 10, 13) =====
  brandon_impacto_espada: {
    cacheKey: 'specialist_vfx_brandon_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl,
    row: 0,
    mode: 'target_aoe',
    duration: 0.64,
    glowColor: '#34D399',
    size: 142,
    emeraldSafe: true,
  },
  brandon_postura_aegis: {
    cacheKey: 'specialist_vfx_brandon_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl,
    row: 1,
    mode: 'self_aura',
    duration: 0.74,
    glowColor: '#6EE7B7',
    size: 144,
    emeraldSafe: true,
  },
  brandon_varredura_esmeralda: {
    cacheKey: 'specialist_vfx_brandon_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl,
    row: 2,
    mode: 'target_aoe',
    duration: 0.76,
    glowColor: '#10B981',
    size: 186,
    emeraldSafe: true,
  },
  brandon_bastilha_fonte: {
    cacheKey: 'specialist_vfx_brandon_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl,
    row: 3,
    mode: 'target_aoe',
    duration: 0.92,
    glowColor: '#34D399',
    size: 210,
    emeraldSafe: true,
  },
  // ===== TIMMY (Fonte Rubra — Nv. 5, 7, 10, 13) =====
  timmy_tiro_plasma: {
    cacheKey: 'specialist_vfx_timmy_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl,
    row: 0,
    mode: 'projectile',
    duration: 0.6,
    glowColor: '#22D3EE',
    size: 122,
    emeraldSafe: true,
  },
  timmy_scanner_tatico: {
    cacheKey: 'specialist_vfx_timmy_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl,
    row: 1,
    mode: 'target_aoe',
    duration: 0.78,
    glowColor: '#67E8F9',
    size: 184,
    emeraldSafe: true,
  },
  timmy_pulso_pem: {
    cacheKey: 'specialist_vfx_timmy_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl,
    row: 2,
    mode: 'target_aoe',
    duration: 0.74,
    glowColor: '#38BDF8',
    size: 174,
    emeraldSafe: true,
  },
  timmy_artilharia_zenite: {
    cacheKey: 'specialist_vfx_timmy_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl,
    row: 3,
    mode: 'target_aoe',
    duration: 0.94,
    glowColor: '#0EA5E9',
    size: 216,
    emeraldSafe: true,
  },
  // ===== RIVEN (Fonte Rubra — Nv. 5, 7, 10, 13) =====
  riven_laminas_violeta: {
    cacheKey: 'specialist_vfx_riven_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl,
    row: 0,
    mode: 'projectile',
    duration: 0.62,
    glowColor: '#C084FC',
    size: 118,
    emeraldSafe: true,
  },
  riven_passo_sombrio: {
    cacheKey: 'specialist_vfx_riven_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl,
    row: 1,
    mode: 'projectile',
    duration: 0.68,
    glowColor: '#A855F7',
    size: 136,
    emeraldSafe: true,
  },
  riven_corte_fantasma: {
    cacheKey: 'specialist_vfx_riven_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl,
    row: 2,
    mode: 'target_aoe',
    duration: 0.7,
    glowColor: '#E11D48',
    size: 162,
    emeraldSafe: true,
  },
  riven_tempestade_carmesim: {
    cacheKey: 'specialist_vfx_riven_4x4',
    url: SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl,
    row: 3,
    mode: 'target_aoe',
    duration: 0.92,
    glowColor: '#E879F9',
    size: 204,
    emeraldSafe: true,
  },
};

export function getHeroVfx4x4Meta(skillId: string | undefined | null): HeroVfx4x4Meta | null {
  if (!skillId) return null;
  return HERO_VFX_4X4_MAP[skillId] ?? null;
}

export interface OverworldHeroProgressEntry {
  level: number;
  xp: number;
  bonusMaxHp: number;
  bonusMaxMp: number;
  bonusPower: number;
  bonusDef: number;
  bonusRes: number;
  bonusSpd: number;
}

export type PlayableSquadId = OverworldHeroId | SpecialistId | 'tuxedo_mask' | 'mirta';
export type OverworldProgressMap = Record<PlayableSquadId, OverworldHeroProgressEntry>;

export const ALL_OVERWORLD_HERO_IDS: readonly OverworldHeroId[] = [
  'bunny',
  'ami',
  'rei',
  'makoto',
  'minako',
  'bloom',
  'stella',
  'flora',
  'tecna',
  'musa',
];

export const ALL_SQUAD_UNIT_IDS: readonly PlayableSquadId[] = [
  ...ALL_OVERWORLD_HERO_IDS,
  ...SPECIALIST_HERO_IDS,
  'tuxedo_mask',
  'mirta',
];

export function createBaseOverworldProgressEntry(): OverworldHeroProgressEntry {
  return {
    level: OVERWORLD_START_LEVEL,
    xp: 0,
    bonusMaxHp: 0,
    bonusMaxMp: 0,
    bonusPower: 0,
    bonusDef: 0,
    bonusRes: 0,
    bonusSpd: 0,
  };
}

export function createDefaultOverworldProgress(): OverworldProgressMap {
  return {
    bunny: createBaseOverworldProgressEntry(),
    ami: createBaseOverworldProgressEntry(),
    rei: createBaseOverworldProgressEntry(),
    makoto: createBaseOverworldProgressEntry(),
    minako: createBaseOverworldProgressEntry(),
    bloom: createBaseOverworldProgressEntry(),
    stella: createBaseOverworldProgressEntry(),
    flora: createBaseOverworldProgressEntry(),
    tecna: createBaseOverworldProgressEntry(),
    musa: createBaseOverworldProgressEntry(),
    sky: createBaseOverworldProgressEntry(),
    brandon: createBaseOverworldProgressEntry(),
    timmy: createBaseOverworldProgressEntry(),
    riven: createBaseOverworldProgressEntry(),
    tuxedo_mask: createBaseOverworldProgressEntry(),
    mirta: createBaseOverworldProgressEntry(),
  };
}

export function loadOverworldProgress(): OverworldProgressMap {
  const base = createDefaultOverworldProgress();
  try {
    const raw = localStorage.getItem(OVERWORLD_PROGRESS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, Partial<OverworldHeroProgressEntry>>;
    for (const id of ALL_SQUAD_UNIT_IDS) {
      const e = parsed?.[id];
      if (!e || typeof e !== 'object') continue;
      const lvl =
        typeof e.level === 'number' && Number.isFinite(e.level)
          ? Math.min(MAX_LEVEL, Math.max(OVERWORLD_START_LEVEL, Math.floor(e.level)))
          : OVERWORLD_START_LEVEL;
      base[id] = {
        level: lvl,
        xp:
          lvl >= MAX_LEVEL
            ? 0
            : typeof e.xp === 'number' && Number.isFinite(e.xp)
            ? Math.max(0, Math.floor(e.xp) % XP_PER_LEVEL)
            : 0,
        bonusMaxHp: Math.max(0, Math.floor(e.bonusMaxHp ?? 0)),
        bonusMaxMp: Math.max(0, Math.floor(e.bonusMaxMp ?? 0)),
        bonusPower: Math.max(0, Math.floor(e.bonusPower ?? 0)),
        bonusDef: Math.max(0, Math.floor(e.bonusDef ?? 0)),
        bonusRes: Math.max(0, Math.floor(e.bonusRes ?? 0)),
        bonusSpd: Math.max(0, Math.floor(e.bonusSpd ?? 0)),
      };
    }
  } catch {
    // ignore storage errors
  }
  return base;
}

export function saveOverworldProgress(progress: OverworldProgressMap): void {
  try {
    localStorage.setItem(OVERWORLD_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function applySkillUnlockLevels(skills: Skill[]): Skill[] {
  return skills.map((s, idx) => ({
    ...s,
    unlockLevel: SKILL_UNLOCK_LEVELS[Math.min(idx, 3)],
  }));
}

export function isSkillUnlockedForLevel(skill: Skill, level: number): boolean {
  if (typeof skill.unlockLevel !== 'number') return true;
  return level >= skill.unlockLevel;
}

export function overworldTemplateToHeroId(templateId: string): PlayableSquadId | null {
  switch (templateId) {
    case 'sailor_moon':
    case 'bunny_civil':
      return 'bunny';
    case 'sailor_mercury':
    case 'ami_civil':
      return 'ami';
    case 'sailor_mars':
    case 'rei_civil':
      return 'rei';
    case 'sailor_jupiter':
    case 'makoto_civil':
      return 'makoto';
    case 'sailor_venus':
    case 'sailor_v':
    case 'minako_civil':
      return 'minako';
    case 'bloom_winx':
    case 'bloom_civil':
      return 'bloom';
    case 'stella_winx':
    case 'stella_civil':
      return 'stella';
    case 'flora_winx':
    case 'flora_civil':
      return 'flora';
    case 'tecna_winx':
    case 'tecna_civil':
      return 'tecna';
    case 'musa_winx':
    case 'musa_civil':
      return 'musa';
    case 'sky':
      return 'sky';
    case 'brandon':
      return 'brandon';
    case 'timmy':
      return 'timmy';
    case 'riven':
      return 'riven';
    case 'tuxedo_mask':
      return 'tuxedo_mask';
    case 'mirta':
      return 'mirta';
    default:
      return null;
  }
}

/**
 * Instancia qualquer uma das 10 heroínas ou 4 Especialistas em forma de batalha para o grid 10×6,
 * preservando integralmente os nomes e efeitos das 4 magias e aplicando
 * o nível padronizado (Nv. 5 inicial) com desbloqueio em 5 / 7 / 10 / 13.
 */
export function buildOverworldHeroUnit(
  heroId: PlayableSquadId,
  x: number,
  y: number,
  progress: OverworldProgressMap,
  idPrefix = 'ow',
  equippedOverride?: EquippedArtifactsMap
): Unit {
  let raw: Unit;
  if (heroId === 'tuxedo_mask') {
    raw = createTuxedoMaskUnit(`${idPrefix}_tuxedo_mask`, x, y, progress.tuxedo_mask?.level ?? OVERWORLD_START_LEVEL, false);
  } else if (heroId === 'mirta') {
    raw = createMirtaUnit(`${idPrefix}_mirta`, x, y, progress.mirta?.level ?? OVERWORLD_START_LEVEL);
  } else if (isSpecialistId(heroId)) {
    raw = createSpecialistUnitById(heroId, x, y);
  } else {
    switch (heroId) {
      case 'bunny':
        raw = createSailorMoonUnit(x, y);
        break;
      case 'ami':
        raw = createSailorMercuryUnit(x, y);
        break;
      case 'rei':
        raw = createSailorMarsUnit(x, y);
        break;
      case 'makoto':
        raw = createSailorJupiterUnit(x, y);
        break;
      case 'minako':
        raw = createSailorVUnit(x, y, true);
        break;
      case 'bloom':
        raw = createBloomWinxUnit(x, y);
        break;
      case 'stella':
        raw = createFairyStellaUnit(x, y);
        break;
      case 'flora':
        raw = createFloraWinxUnit(x, y);
        break;
      case 'tecna':
        raw = createTecnaWinxUnit(x, y);
        break;
      case 'musa':
        raw = createMusaWinxUnit(x, y);
        break;
    }
  }

  const entry = progress[heroId] ?? createBaseOverworldProgressEntry();
  const baseMaxHp = Math.max(82, raw.maxHp + entry.bonusMaxHp);
  const baseMaxMp = Math.max(66, raw.maxMp + entry.bonusMaxMp);
  const equippedMap = equippedOverride ?? loadEquippedArtifacts();
  const equippedArtifactId = equippedMap[heroId] ?? null;
  const boosted = applyArtifactStatBonuses(
    {
      maxHp: baseMaxHp,
      maxMp: baseMaxMp,
      atk: raw.atk + entry.bonusPower,
      def: raw.def + entry.bonusDef,
      res: raw.res + entry.bonusRes,
      mov: raw.mov,
    },
    equippedArtifactId
  );

  return {
    ...raw,
    id: `${idPrefix}_${heroId}`,
    x,
    y,
    renderX: x,
    renderY: y,
    direction: 'right',
    hasMoved: false,
    hasActed: false,
    level: entry.level,
    xp: entry.xp,
    hp: boosted.maxHp,
    maxHp: boosted.maxHp,
    mp: boosted.maxMp,
    maxMp: boosted.maxMp,
    atk: boosted.atk,
    mag: raw.mag + entry.bonusPower,
    def: boosted.def,
    res: boosted.res,
    mov: boosted.mov,
    spd: raw.spd + entry.bonusSpd,
    equippedArtifactId,
    skills: applySkillUnlockLevels(raw.skills.slice(0, 4)),
  };
}

export interface OverworldXpRewardResult {
  progress: OverworldProgressMap;
  xpPerHero: number;
  levelUps: Array<{
    heroId: PlayableSquadId;
    newLevel: number;
    unlockedSkills: string[];
  }>;
}

export function computeBattleXpTotal(enemies: Unit[]): number {
  let total = 0;
  for (const e of enemies) {
    const isBoss =
      e.isBoss ||
      e.templateId === 'jadeite' ||
      e.templateId === 'minotauro_magix' ||
      e.templateId === 'knut' ||
      e.templateId === 'guardiao_pantano';
    total += isBoss ? XP_ELITE_OR_BOSS_ENEMY : XP_COMMON_ENEMY;
  }
  return Math.max(XP_COMMON_ENEMY, total);
}

export function grantOverworldSquadXp(
  progress: OverworldProgressMap,
  squadIds: PlayableSquadId[],
  enemiesDefeated: Unit[],
  rng: RngFn = Math.random
): OverworldXpRewardResult {
  const xpGain = computeBattleXpTotal(enemiesDefeated);
  const next: OverworldProgressMap = { ...progress };
  const levelUps: OverworldXpRewardResult['levelUps'] = [];

  for (const heroId of squadIds) {
    const prev = next[heroId] ?? createBaseOverworldProgressEntry();
    if (prev.level >= MAX_LEVEL) continue;
    let level = prev.level;
    let xp = prev.xp + xpGain;
    let bHp = prev.bonusMaxHp;
    let bMp = prev.bonusMaxMp;
    let bPow = prev.bonusPower;
    let bDef = prev.bonusDef;
    let bRes = prev.bonusRes;
    let bSpd = prev.bonusSpd;
    const prevLevel = level;
    while (xp >= XP_PER_LEVEL && level < MAX_LEVEL) {
      xp -= XP_PER_LEVEL;
      level += 1;
      const g = rollLevelUpGains(rng);
      bHp += Math.round(g.maxHp * 0.7);
      bMp += Math.round(g.maxMp * 0.7);
      bPow += Math.max(1, Math.round(g.power * 0.7));
      bDef += Math.max(0, Math.round(g.def * 0.55));
      bRes += Math.max(0, Math.round(g.res * 0.55));
      bSpd += Math.max(0, Math.round(g.spd * 0.5));
    }
    if (level >= MAX_LEVEL) xp = 0;
    next[heroId] = {
      level,
      xp,
      bonusMaxHp: bHp,
      bonusMaxMp: bMp,
      bonusPower: bPow,
      bonusDef: bDef,
      bonusRes: bRes,
      bonusSpd: bSpd,
    };
    if (level > prevLevel) {
      const dummy = buildOverworldHeroUnit(heroId, 0, 0, next, 'chk');
      const unlockedSkills = dummy.skills
        .filter(
          (s) =>
            typeof s.unlockLevel === 'number' &&
            s.unlockLevel > prevLevel &&
            s.unlockLevel <= level
        )
        .map((s) => s.name);
      levelUps.push({ heroId, newLevel: level, unlockedSkills });
    }
  }

  return { progress: next, xpPerHero: xpGain, levelUps };
}

const SPIRIT_OR_POSSESSED_IDS = new Set([
  'dark_specter',
  'shadow_fiend',
  'jadeite',
  'morga',
  'mayumi_osaka',
]);

export function isSpiritOrPossessed(unit: Pick<Unit, 'templateId' | 'series'>): boolean {
  return unit.series === 'Sombra' || SPIRIT_OR_POSSESSED_IDS.has(unit.templateId);
}

/**
 * Calcula as casas afetadas por uma habilidade no grid 10×6, incluindo os formatos:
 * - 'ring': anel de 8 casas ao redor do alvo (Mandalas Ardentes)
 * - 'cone': cone frontal de 3 casas a partir da conjuradora (Onda Sonora Cortante)
 * - 'line': linha reta perfurante de aoeLength casas (Serpente de Fogo de Marte)
 * - 'cross': cruz de 5 casas
 * - 'square': quadrado (2r+1)×(2r+1)
 */
export function getOverworldAoeTiles(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  skill: Skill,
  cols = 10,
  rows = 6
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const seen = new Set<string>();
  const push = (x: number, y: number) => {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    const key = `${x},${y}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ x, y });
  };

  if (skill.aoeShape === 'ring') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        push(targetX + dx, targetY + dy);
      }
    }
    return out;
  }

  if (skill.aoeShape === 'cone') {
    const dxRaw = targetX - originX;
    const dyRaw = targetY - originY;
    const horiz = Math.abs(dxRaw) >= Math.abs(dyRaw);
    const sx = horiz ? Math.sign(dxRaw || 1) : 0;
    const sy = horiz ? 0 : Math.sign(dyRaw || 1);
    const len = skill.aoeLength ?? 3;
    // Narrow base (step 1) flaring into a crisp 3-tile frontal wedge
    push(originX + sx, originY + sy);
    if (len >= 2) {
      push(originX + sx * 2, originY + sy * 2);
      if (horiz) {
        push(originX + sx * 2, originY - 1);
        push(originX + sx * 2, originY + 1);
      } else {
        push(originX - 1, originY + sy * 2);
        push(originX + 1, originY + sy * 2);
      }
    }
    return out;
  }

  if (skill.aoeShape === 'line') {
    const len = skill.aoeLength ?? 5;
    const dxRaw = targetX - originX;
    const dyRaw = targetY - originY;
    const stepX = Math.abs(dxRaw) >= Math.abs(dyRaw) ? Math.sign(dxRaw || 1) : 0;
    const stepY = stepX === 0 ? Math.sign(dyRaw || 1) : 0;
    for (let i = 1; i <= len; i++) {
      push(originX + stepX * i, originY + stepY * i);
    }
    return out;
  }

  if (skill.aoeShape === 'cross') {
    push(targetX, targetY);
    push(targetX - 1, targetY);
    push(targetX + 1, targetY);
    push(targetX, targetY - 1);
    push(targetX, targetY + 1);
    return out;
  }

  if (skill.aoeShape === 'square') {
    const r = skill.aoeRadius ?? 1;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        push(targetX + dx, targetY + dy);
      }
    }
    return out;
  }

  push(targetX, targetY);
  return out;
}

export type EnemyAiRole = 'tank' | 'mage_flanker' | 'boss_aoe';

export function classifyEnemyRole(unit: Pick<Unit, 'templateId' | 'isBoss'>): EnemyAiRole {
  if (
    unit.templateId === 'jadeite' ||
    unit.templateId === 'morga' ||
    unit.templateId === 'guardiao_pantano' ||
    unit.templateId === 'nephrite'
  ) {
    return 'boss_aoe';
  }
  if (
    unit.templateId === 'minotauro_magix' ||
    unit.templateId === 'knut' ||
    unit.templateId === 'troll_pantano' ||
    unit.templateId === 'brandon' ||
    unit.templateId === 'sky'
  ) {
    return 'tank';
  }
  return 'mage_flanker';
}

export interface EnemyTurnDecision {
  moveX: number;
  moveY: number;
  targetId: string | null;
  skill: Skill | null;
  role: EnemyAiRole;
}

function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/**
 * IA Tática Inteligente no Grid 10×6 (Overworld & Templo Hikawa):
 * - Tanques (Minotauro / Knut / Troll): avançam bloqueando a linha de frente e protegendo aliados à distância.
 * - Magos / Voadores (Jadeite / Nephrite / Zoisite / Kunzite / Gárgulas / Espectros): mantêm Alc 3–4,
 *   recuam se cercados corpo a corpo e priorizam aliadas com menor RES ou HP < 50%.
 * - Chefes: só disparam magias AoE (3×3 / Cruz +) atingindo 2+ aliadas simultaneamente e reservam Supremas
 *   para HP < 60% ou MP cheio; se silenciados ou sem MP, usam ataque básico.
 * - Anti-Foco (No Gang-Up): no máximo 2 inimigos focam a mesma heroína no mesmo turno.
 */
export function computeOverworldEnemyDecision(
  enemy: Unit,
  allUnits: Unit[],
  cols = 10,
  rows = 6,
  ctx?: EnemyTurnContext
): EnemyTurnDecision {
  const difficulty = normalizeDifficulty(ctx?.difficulty ?? DEFAULT_DIFFICULTY);
  const diffMeta = DIFFICULTY_META[difficulty];
  const focusCounts = ctx?.targetFocusCounts;
  const role = classifyEnemyRole(enemy);
  const aiClass = classifyEnemyAiClass(enemy);
  const isBoss = isBossAiUnit(enemy);

  const allies = allUnits.filter((u) => u.faction === 'ally' && u.hp > 0);
  const friendlyRanged = allUnits.filter(
    (u) =>
      u.faction === 'enemy' &&
      u.hp > 0 &&
      u.id !== enemy.id &&
      classifyEnemyAiClass(u) !== 'tank'
  );
  if (allies.length === 0) {
    return { moveX: enemy.x, moveY: enemy.y, targetId: null, skill: null, role };
  }

  if (isUnitStunnedOrFrozen(enemy)) {
    return { moveX: enemy.x, moveY: enemy.y, targetId: null, skill: null, role };
  }

  const silenced = isUnitSilenced(enemy);
  const usableSkills = silenced
    ? enemy.skills.filter((s) => s.mpCost === 0 && enemy.mp >= s.mpCost)
    : enemy.skills.filter((s) => enemy.mp >= s.mpCost);

  // Target selection priority (respecting anti-focus cap when alternatives exist)
  const allowedAllies = allies.filter((a) =>
    isTargetAllowedUnderAntiFocus(a.id, allies, focusCounts, difficulty)
  );
  const targetPool = allowedAllies.length > 0 ? allowedAllies : allies;

  const sortedTargets = [...targetPool].sort((a, b) => {
    const dA = manhattan(enemy.x, enemy.y, a.x, a.y);
    const dB = manhattan(enemy.x, enemy.y, b.x, b.y);
    if (aiClass === 'tank') {
      const penA = getTargetFocusPenalty(a.id, focusCounts, difficulty) * 0.1;
      const penB = getTargetFocusPenalty(b.id, focusCounts, difficulty) * 0.1;
      return dA + penA - (dB + penB);
    }
    // Mages/flyers/bosses prioritize lower RES and HP < 50%
    const prioA =
      computeMageTargetPriorityBonus(a) - getTargetFocusPenalty(a.id, focusCounts, difficulty);
    const prioB =
      computeMageTargetPriorityBonus(b) - getTargetFocusPenalty(b.id, focusCounts, difficulty);
    return prioB - prioA + (dA - dB) * 0.35;
  });
  const primary = sortedTargets[0];

  const occupiedByOther = (gx: number, gy: number) =>
    allUnits.some((u) => u.hp > 0 && u.id !== enemy.id && u.x === gx && u.y === gy);

  // Real effective MOV (0 when rooted / snared / crystal_prison / love_chain)
  const effectiveMov = isUnitRooted(enemy) ? 0 : getEffectiveStats(enemy).mov;

  // Evaluate candidate tiles reachable within effectiveMov
  let bestTile = { x: enemy.x, y: enemy.y };
  let bestSkill: Skill | null = null;
  let bestTarget: Unit | null = null;
  let bestScore = -Infinity;

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      if (manhattan(enemy.x, enemy.y, gx, gy) > effectiveMov) continue;
      if ((gx !== enemy.x || gy !== enemy.y) && occupiedByOther(gx, gy)) continue;

      const distPrimary = manhattan(gx, gy, primary.x, primary.y);
      const minAllyDist = Math.min(...allies.map((a) => manhattan(gx, gy, a.x, a.y)));

      // Base positioning score by archetype
      let posScore = 0;
      if (aiClass === 'tank') {
        posScore = computeTankInterceptBonus({ x: gx, y: gy }, allies, friendlyRanged, minAllyDist);
        posScore -= distPrimary * 3.2;
      } else if (aiClass === 'mage_flyer') {
        posScore = computeMageFlyerSpacingBonus({ x: gx, y: gy }, allies, minAllyDist);
      } else {
        posScore = distPrimary >= 2 && distPrimary <= 4 ? 14 : -Math.abs(distPrimary - 3) * 4;
      }

      // Check best skill or melee from (gx, gy)
      let tileActionScore = posScore;
      let tileSkill: Skill | null = null;
      let tileTarget: Unit | null = null;

      for (const sk of usableSkills) {
        // Boss Supreme strategic gate (HP < 60% or MP full)
        if (isBoss && sk.isSupreme && !shouldBossUseSupreme(enemy)) {
          continue;
        }

        for (const tgt of allies) {
          const d = manhattan(gx, gy, tgt.x, tgt.y);
          if (d < sk.minRange || d > sk.maxRange) continue;
          const aoeTiles = getOverworldAoeTiles(gx, gy, tgt.x, tgt.y, sk, cols, rows);
          const hitAllies = allies.filter((a) =>
            aoeTiles.some((t) => t.x === a.x && t.y === a.y)
          );
          if (hitAllies.length === 0) continue;

          // Boss AoE gate: only fire 3x3 / Cross (+) when hitting >= 2 heroines
          if (isBoss && isSquareOrCrossAoe(sk) && !shouldBossCastAoe(hitAllies.length)) {
            continue;
          }

          const hasAllowedTarget = hitAllies.some((a) =>
            isTargetAllowedUnderAntiFocus(a.id, allies, focusCounts, difficulty)
          );
          if (!hasAllowedTarget) continue;

          const woundResBonus = hitAllies.reduce(
            (s, a) =>
              s +
              (aiClass === 'mage_flyer'
                ? computeMageTargetPriorityBonus(a)
                : (1 - a.hp / Math.max(1, a.maxHp)) * 22) -
              getTargetFocusPenalty(a.id, focusCounts, difficulty),
            0
          );
          const debuffBonus =
            sk.statusEffect && sk.statusEffect.kind === 'debuff'
              ? sk.statusEffect.chance * diffMeta.debuffBonus
              : 0;
          const aoeMultiBonus =
            isBoss || sk.aoeShape
              ? hitAllies.length * 24 + (hitAllies.length >= 2 ? 28 : 0)
              : hitAllies.length * 14;
          const supremeBonus = isBoss && sk.isSupreme && shouldBossUseSupreme(enemy) ? 24 : 0;
          const candidateScore =
            posScore +
            18 +
            sk.power * 0.4 +
            aoeMultiBonus +
            woundResBonus +
            debuffBonus +
            supremeBonus;
          if (candidateScore > tileActionScore) {
            tileActionScore = candidateScore;
            tileSkill = sk;
            tileTarget = tgt;
          }
        }
      }

      // Basic melee fallback (range 1 for tanks, 1–2 for specters/ranged when out of MP)
      for (const tgt of targetPool) {
        const d = manhattan(gx, gy, tgt.x, tgt.y);
        if (d > (aiClass === 'tank' ? 1 : 2)) continue;
        const prioBonus =
          aiClass === 'mage_flyer'
            ? computeMageTargetPriorityBonus(tgt) * 0.6
            : (1 - tgt.hp / Math.max(1, tgt.maxHp)) * 18;
        const spreadPenalty = getTargetFocusPenalty(tgt.id, focusCounts, difficulty);
        const candidateScore = posScore + 12 + prioBonus - spreadPenalty;
        if (candidateScore > tileActionScore) {
          tileActionScore = candidateScore;
          tileSkill = null;
          tileTarget = tgt;
        }
      }

      if (tileActionScore > bestScore) {
        bestScore = tileActionScore;
        bestTile = { x: gx, y: gy };
        bestSkill = tileSkill;
        bestTarget = tileTarget;
      }
    }
  }

  return {
    moveX: bestTile.x,
    moveY: bestTile.y,
    targetId: bestTarget?.id ?? null,
    skill: bestSkill,
    role,
  };
}
