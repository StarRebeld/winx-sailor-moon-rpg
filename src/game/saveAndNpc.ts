import type { SolidFootBox, FootHitbox } from './explorationPhysics';
import { isFootBlocked25D, type Scene25DConfig, type Vec2 } from './house25d';
import { INITIAL_COINS, getDefaultInventory } from './economy';
import { normalizeContinuityFlagsFromSave } from './continuityGuards';
import { deriveJuubanTeacherCutsceneDoneFromSave } from './schoolTransitions';
import { normalizeHeroProgress } from './progression';
import {
  createDarcyShadowSkills,
  createGalaxiaCosmicSkills,
  createIcyGlacialSkills,
  createSailorMoonClassicSkills,
  createStellaSolarSkills,
  createStormyTempestSkills,
} from './scenarios';
import type {
  InventoryItem,
  SavedGameState,
  TokyoNpcId,
  Unit,
} from './types';

export const UNIFIED_SAVE_VERSION = 2;

export interface BattleVitalsSnapshot {
  hp: number;
  mp: number;
}

/**
 * Transfers real surviving HP and MP from Battle 2B heroines to their Scene 2C civil forms.
 * Keeps at least 1 HP so characters returning from a victorious battle never spawn dead.
 */
export function transferBattleVitalsToCivil(
  civilUnit: Unit,
  battleUnit?: Pick<Unit, 'hp' | 'mp' | 'maxHp' | 'maxMp'> | null
): Unit {
  if (!battleUnit) return civilUnit;
  const clampedHp = Math.max(1, Math.min(civilUnit.maxHp, Math.round(battleUnit.hp)));
  const clampedMp = Math.max(0, Math.min(civilUnit.maxMp, Math.round(battleUnit.mp)));
  return {
    ...civilUnit,
    hp: clampedHp,
    mp: clampedMp,
  };
}

/**
 * Restores the coin balance snapshot recorded at the start of a battle attempt
 * when the player loses or restarts, preventing infinite coin farming via retries.
 */
export function restoreCoinsAfterRetry(
  snapshotCoins: number | null | undefined,
  currentCoins: number
): number {
  if (typeof snapshotCoins === 'number' && Number.isFinite(snapshotCoins) && snapshotCoins >= 0) {
    return Math.floor(snapshotCoins);
  }
  return Math.max(0, Math.floor(currentCoins));
}

const LEGACY_STELLA_SKILL_IDS = new Set([
  'stella_raio_solar',
  'stella_escudo_solaria',
  'stella_explosao_estelar',
  'stella_sol_reluzente',
]);

/**
 * Migra automaticamente habilidades antigas da Stella (Magic Winx) para o novo
 * kit solar (Flash Solar, Raio de Solária, Chuva de Estrelas e Explosão Solar),
 * preservando HP, MP, nível, XP, posição, barreiras e status da unidade.
 */
export function migrateLegacyStellaSkills(unit: Unit): Unit {
  if (!unit || unit.templateId !== 'stella_winx') return unit;
  const hasLegacy =
    Array.isArray(unit.skills) &&
    unit.skills.some((sk) => sk && LEGACY_STELLA_SKILL_IDS.has(sk.id));
  if (!hasLegacy) return unit;
  return {
    ...unit,
    skills: createStellaSolarSkills(),
  };
}

const LEGACY_SAILOR_MOON_SKILL_IDS = new Set([
  'moon_brilho_estelar',
  'moon_choro_supersonico',
  'moon_tempestade_luas',
  'moon_tiara_acao',
]);

/**
 * Migra automaticamente habilidades antigas da Sailor Moon para o novo
 * kit clássico (Tiara Lunar: Ação!, Onda Sônica de Choro, Luz Restauradora da Lua
 * e Pelo Poder do Prisma Lunar!), preservando HP, MP, nível, XP, posição e status.
 */
export function migrateLegacySailorMoonSkills(unit: Unit): Unit {
  if (!unit || unit.templateId !== 'sailor_moon') return unit;
  const hasLegacy =
    Array.isArray(unit.skills) &&
    unit.skills.some((sk) => sk && LEGACY_SAILOR_MOON_SKILL_IDS.has(sk.id));
  if (!hasLegacy) return unit;
  return {
    ...unit,
    skills: createSailorMoonClassicSkills(),
  };
}

const LEGACY_GALAXIA_SKILL_IDS = new Set([
  'galaxia_feixe_estelar',
  'galaxia_esfera_cosmica',
  'galaxia_chuva_meteoros',
  'galaxia_supernova',
]);

/**
 * Migra automaticamente habilidades antigas da Galática para o novo kit cósmico
 * (Orbe Estelar, Corrente de Nébulas, Égide da Galáxia e Colapso da Esfera Galáctica),
 * preservando HP, MP, nível, XP, posição, barreiras e status.
 */
export function migrateLegacyGalaxiaSkills(unit: Unit): Unit {
  if (!unit || unit.templateId !== 'galaxia') return unit;
  const hasLegacy =
    Array.isArray(unit.skills) &&
    unit.skills.some((sk) => sk && LEGACY_GALAXIA_SKILL_IDS.has(sk.id));
  if (!hasLegacy) return unit;
  return {
    ...unit,
    skills: createGalaxiaCosmicSkills(),
  };
}

const LEGACY_ICY_SKILL_IDS = new Set([
  'icy_estilhaco_glacial',
  'icy_lancas_gelo',
  'icy_nevasca_cortante',
  'icy_zero_absoluto',
]);

const LEGACY_DARCY_SKILL_IDS = new Set([
  'darcy_vortice_sombrio',
  'darcy_laminas_ilusao',
  'darcy_nevoa_pesadelos',
]);

const LEGACY_STORMY_SKILL_IDS = new Set([
  'stormy_descarga_eletrica',
  'stormy_tornado_raios',
  'stormy_nuvem_trovejante',
  'stormy_furia_tempestade',
]);

/**
 * Migra automaticamente habilidades antigas das Trix (Icy, Darcy e Stormy)
 * para os novos kits 3x2 da 1ª Temporada (curva 15 / 20 / 25 / 35 MP),
 * preservando HP, MP, nível, XP, posição, barreiras e status da unidade.
 */
export function migrateLegacyTrixSkills(unit: Unit): Unit {
  if (!unit || !Array.isArray(unit.skills)) return unit;

  if (unit.templateId === 'icy') {
    const needsMigration =
      unit.skills.some((sk) => sk && LEGACY_ICY_SKILL_IDS.has(sk.id)) ||
      unit.skills.some((sk) => sk?.id === 'icy_nevasca_absoluta' && sk.mpCost !== 35);
    if (!needsMigration) return unit;
    return { ...unit, skills: createIcyGlacialSkills() };
  }

  if (unit.templateId === 'darcy') {
    const needsMigration =
      unit.skills.some((sk) => sk && LEGACY_DARCY_SKILL_IDS.has(sk.id)) ||
      unit.skills.some((sk) => sk?.id === 'darcy_eclipse_trevas' && (sk.mpCost !== 35 || sk.type !== 'aoe'));
    if (!needsMigration) return unit;
    return { ...unit, skills: createDarcyShadowSkills() };
  }

  if (unit.templateId === 'stormy') {
    const needsMigration =
      unit.skills.some((sk) => sk && LEGACY_STORMY_SKILL_IDS.has(sk.id)) ||
      unit.skills.some((sk) => sk?.id === 'stormy_furia_furacao' && sk.mpCost !== 35);
    if (!needsMigration) return unit;
    return { ...unit, skills: createStormyTempestSkills() };
  }

  return unit;
}

/**
 * Safely hydrates either legacy v1 saves or unified v2 saves from localStorage.
 */
export function normalizeSavedGameState(raw: unknown): SavedGameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawUnits = Array.isArray(obj.units) ? (obj.units as Unit[]) : null;
  if (!rawUnits || rawUnits.length === 0) return null;
  const units = rawUnits.map((u) =>
    migrateLegacyTrixSkills(
      migrateLegacyGalaxiaSkills(migrateLegacySailorMoonSkills(migrateLegacyStellaSkills(u)))
    )
  );

  const isPrologueBattle = Boolean(
    obj.isPrologueBattle ?? (obj.prologueCompleted === false)
  );
  const isRooftopBattle = Boolean(
    obj.isRooftopBattle || obj.mapId === 'escola_telhado_battle'
  );
  const isZenithBattle = Boolean(
    !isRooftopBattle && (obj.isZenithBattle || obj.mapId === 'plataforma_zenite_battle')
  );
  const isPlazaBattle = Boolean(
    !isRooftopBattle &&
      !isZenithBattle &&
      (obj.isPlazaBattle || obj.mapId === 'praca_comercial_battle')
  );
  const isTokyoBattle = Boolean(
    !isRooftopBattle &&
      !isZenithBattle &&
      !isPlazaBattle &&
      (obj.isTokyoBattle || obj.mapId === 'rua_toquio_battle')
  );
  const mapId:
    | 'salao_dourado'
    | 'rua_toquio_battle'
    | 'praca_comercial_battle'
    | 'plataforma_zenite_battle'
    | 'escola_telhado_battle' = isRooftopBattle
    ? 'escola_telhado_battle'
    : isZenithBattle
    ? 'plataforma_zenite_battle'
    : isPlazaBattle
    ? 'praca_comercial_battle'
    : isTokyoBattle
    ? 'rua_toquio_battle'
    : 'salao_dourado';

  const coins =
    typeof obj.coins === 'number' && Number.isFinite(obj.coins) && obj.coins >= 0
      ? Math.floor(obj.coins)
      : INITIAL_COINS;

  const inventory = Array.isArray(obj.inventory)
    ? (obj.inventory as InventoryItem[]).filter(
        (it) => it && typeof it.id === 'string' && typeof it.quantity === 'number' && it.quantity > 0
      )
    : getDefaultInventory();

  const metricsRaw = (obj.metrics ?? {}) as Record<string, unknown>;
  const turnNumber =
    typeof obj.turnNumber === 'number' && Number.isFinite(obj.turnNumber) && obj.turnNumber >= 1
      ? Math.floor(obj.turnNumber)
      : 1;

  const isCh4Scene1Battle = Boolean(
    obj.isCh4Scene1Battle || obj.mapId === 'telhado_noturno_ch4'
  );
  const ch4Scene1Completed = Boolean(obj.ch4Scene1Completed);
  const ch4Scene2Completed = Boolean(obj.ch4Scene2Completed);
  const sailorVenusAwakened = Boolean(obj.sailorVenusAwakened || ch4Scene2Completed);
  const hikawaCompleted = Boolean(obj.hikawaCompleted);
  const overworldUnlocked = Boolean(obj.overworldUnlocked || hikawaCompleted);
  const specialistsUnlocked = Boolean(obj.specialistsUnlocked);
  const chapter5Completed = Boolean(obj.chapter5Completed);
  const chapter6Completed = Boolean(obj.chapter6Completed);
  const chapter7Completed = Boolean(obj.chapter7Completed);
  const tuxedoUnlocked = Boolean(obj.tuxedoUnlocked || chapter6Completed);
  const mirtaUnlocked = Boolean(obj.mirtaUnlocked);
  const faragondaKeyCollected = Boolean(obj.faragondaKeyCollected);
  const rawLightKeys = obj.lightKeysCount;
  const lightKeysCount =
    typeof rawLightKeys === 'number' && Number.isFinite(rawLightKeys)
      ? Math.min(3, Math.max(0, Math.floor(rawLightKeys)))
      : undefined;
  const overworldMapId =
    typeof obj.overworldMapId === 'string' && obj.overworldMapId.length > 0
      ? obj.overworldMapId
      : undefined;
  const defeatedBossIds = Array.isArray(obj.defeatedBossIds)
    ? Array.from(
        new Set(
          obj.defeatedBossIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
        )
      )
    : undefined;
  const rawExpInput =
    obj.exploration && typeof obj.exploration === 'object'
      ? (obj.exploration as SavedGameState['exploration'])
      : null;
  const juubanTeacherCutsceneDone = deriveJuubanTeacherCutsceneDoneFromSave(
    {
      juubanTeacherCutsceneDone: Boolean(obj.juubanTeacherCutsceneDone),
      isZenithBattle,
      isRooftopBattle,
      isCh4Scene1Battle,
      ch4Scene1Completed,
      mapId,
    },
    rawExpInput
  );

  return {
    version: UNIFIED_SAVE_VERSION,
    savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : Date.now(),
    turnNumber,
    phase: obj.phase === 'enemy' ? 'enemy' : 'player',
    prologueCompleted: Boolean(obj.prologueCompleted ?? !isPrologueBattle),
    isPrologueBattle,
    isTokyoBattle,
    isPlazaBattle,
    isZenithBattle,
    isRooftopBattle,
    isCh4Scene1Battle,
    ch4Scene1Completed,
    ch4Scene2Completed,
    sailorVenusAwakened,
    hikawaCompleted,
    overworldUnlocked,
    specialistsUnlocked,
    chapter5Completed,
    chapter6Completed,
    chapter7Completed,
    tuxedoUnlocked,
    mirtaUnlocked,
    faragondaKeyCollected,
    lightKeysCount,
    overworldMapId,
    defeatedBossIds,
    juubanTeacherCutsceneDone,
    mapId,
    coins,
    inventory,
    heroProgress: normalizeHeroProgress(obj.heroProgress),
    exploration: (() => {
      const rawExp = rawExpInput;
      if (!rawExp || typeof rawExp !== 'object') return null;
      const validRoomIds = new Set([
        '3a_principal',
        '1f_left',
        '1f_right',
        '2f_left',
        '2f_right',
      ]);
      const rawSnacks = (rawExp as { collectedClassroomSnacks?: unknown }).collectedClassroomSnacks;
      const collectedClassroomSnacks = Array.isArray(rawSnacks)
        ? Array.from(new Set(rawSnacks.filter((s): s is string => typeof s === 'string' && s.length > 0)))
        : [];
      const rawRoom = (rawExp as { classroomRoomId?: unknown }).classroomRoomId;
      const classroomRoomId =
        typeof rawRoom === 'string' && validRoomIds.has(rawRoom)
          ? (rawRoom as NonNullable<SavedGameState['exploration']>['classroomRoomId'])
          : undefined;
      const continuity = normalizeContinuityFlagsFromSave(rawExp);
      return {
        ...rawExp,
        ...(classroomRoomId ? { classroomRoomId } : {}),
        collectedClassroomSnacks,
        classroomCompleted: continuity.classroomCompleted,
        courtyardBentoDone: continuity.courtyardBentoDone,
        darkPortalActive: continuity.darkPortalActive,
        rooftopCompleted: continuity.rooftopCompleted,
        postRooftopActive: continuity.rooftopCompleted,
        juubanTeacherCutsceneDone,
      };
    })(),
    units,
    metrics: {
      turns: typeof metricsRaw.turns === 'number' ? metricsRaw.turns : turnNumber,
      damageDealt: typeof metricsRaw.damageDealt === 'number' ? metricsRaw.damageDealt : 0,
      skillsCast: typeof metricsRaw.skillsCast === 'number' ? metricsRaw.skillsCast : 0,
      enemiesDefeated:
        typeof metricsRaw.enemiesDefeated === 'number' ? metricsRaw.enemiesDefeated : 0,
      coinsEarned: typeof metricsRaw.coinsEarned === 'number' ? metricsRaw.coinsEarned : 0,
    },
  };
}

export interface NpcDistanceCandidate {
  id: TokyoNpcId;
  dist: number;
  radius: number;
}

/**
 * Picks the closest Tokyo 2C NPC within its interact radius so the vendor
 * never unconditionally shadows the patrolling student walking past the stall.
 */
export function pickTokyo2CNpcByDistance(candidates: NpcDistanceCandidate[]): TokyoNpcId | null {
  let best: NpcDistanceCandidate | null = null;
  for (const c of candidates) {
    if (c.dist >= c.radius) continue;
    if (!best || c.dist < best.dist) {
      best = c;
    }
  }
  return best ? best.id : null;
}

/**
 * Finds the nearest unblocked walkable pixel position around a desired stand spot,
 * avoiding both scene solid polygons and NPC/stall solid foot boxes.
 */
export function findNearestWalkableSpot25D(
  desired: Vec2,
  hitbox: FootHitbox,
  scene: Scene25DConfig,
  solidNpcBoxes: SolidFootBox[] = [],
  maxRadiusPx = 72
): Vec2 {
  if (!isFootBlocked25D(desired.x, desired.y, hitbox, scene, solidNpcBoxes)) {
    return desired;
  }
  const step = 8;
  for (let r = step; r <= maxRadiusPx; r += step) {
    let best: Vec2 | null = null;
    let bestDist = Infinity;
    const samples = 16;
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      const cx = desired.x + Math.cos(ang) * r;
      const cy = desired.y + Math.sin(ang) * r;
      if (!isFootBlocked25D(cx, cy, hitbox, scene, solidNpcBoxes)) {
        const d = Math.hypot(cx - desired.x, cy - desired.y);
        if (d < bestDist) {
          best = { x: cx, y: cy };
          bestDist = d;
        }
      }
    }
    if (best) return best;
  }
  return desired;
}

export const PLAZA_EXIT_COOLDOWN_MS = 800;

export interface ExitTriggerGuard {
  blockedUntilMs: number;
  mustLeaveZone: boolean;
}

/**
 * Prevents instant re-triggering of an exit zone immediately after spawning:
 * requires BOTH that the cooldown has elapsed AND that the player has stood
 * outside the exit rectangle at least once.
 */
export function updateExitTriggerGuard(
  guard: ExitTriggerGuard,
  inExitZone: boolean,
  nowMs: number
): { guard: ExitTriggerGuard; canTrigger: boolean } {
  const nextMustLeave = guard.mustLeaveZone && inExitZone;
  const nextGuard: ExitTriggerGuard = {
    blockedUntilMs: guard.blockedUntilMs,
    mustLeaveZone: nextMustLeave,
  };
  const canTrigger = inExitZone && !nextMustLeave && nowMs >= guard.blockedUntilMs;
  return { guard: nextGuard, canTrigger };
}

export interface OpenModalFlags {
  showTutorial: boolean;
  showShop: boolean;
  showInventory: boolean;
  showSettings: boolean;
  showGallery: boolean;
}

/**
 * Strict Escape key precedence: closes the topmost open modal before toggling pause.
 */
export function resolveTopModalEscape(
  flags: OpenModalFlags
): 'close_settings' | 'close_gallery' | 'close_shop' | 'close_inventory' | 'close_tutorial' | 'pause' {
  if (flags.showSettings) return 'close_settings';
  if (flags.showGallery) return 'close_gallery';
  if (flags.showShop) return 'close_shop';
  if (flags.showInventory) return 'close_inventory';
  if (flags.showTutorial) return 'close_tutorial';
  return 'pause';
}

/**
 * Moves a patrolling NPC toward a waypoint while stopping cleanly if the next
 * step would overlap the player or any solid obstacle box.
 */
export function stepPatrolWithCollision(
  current: Vec2,
  target: Vec2,
  speedPxPerSec: number,
  dt: number,
  playerFoot: Vec2,
  hitbox: FootHitbox,
  scene: Scene25DConfig,
  staticObstacles: SolidFootBox[],
  playerClearancePx = 38
): { pos: Vec2; reached: boolean; blocked: boolean; dx: number; dy: number } {
  const sdx = target.x - current.x;
  const sdy = target.y - current.y;
  const sdist = Math.hypot(sdx, sdy);
  if (sdist < 6) {
    return { pos: current, reached: true, blocked: false, dx: 0, dy: 0 };
  }
  const distToPlayer = Math.hypot(playerFoot.x - current.x, playerFoot.y - current.y);
  if (distToPlayer <= playerClearancePx) {
    return { pos: current, reached: false, blocked: true, dx: 0, dy: 0 };
  }

  const step = Math.min(sdist, speedPxPerSec * dt);
  const nx = current.x + (sdx / sdist) * step;
  const ny = current.y + (sdy / sdist) * step;

  const nextDistToPlayer = Math.hypot(playerFoot.x - nx, playerFoot.y - ny);
  if (nextDistToPlayer < distToPlayer && nextDistToPlayer <= playerClearancePx) {
    return { pos: current, reached: false, blocked: true, dx: 0, dy: 0 };
  }

  if (isFootBlocked25D(nx, ny, hitbox, scene, staticObstacles)) {
    // Try axis-separated slide before stopping
    if (!isFootBlocked25D(nx, current.y, hitbox, scene, staticObstacles)) {
      return { pos: { x: nx, y: current.y }, reached: false, blocked: false, dx: nx - current.x, dy: 0 };
    }
    if (!isFootBlocked25D(current.x, ny, hitbox, scene, staticObstacles)) {
      return { pos: { x: current.x, y: ny }, reached: false, blocked: false, dx: 0, dy: ny - current.y };
    }
    return { pos: current, reached: false, blocked: true, dx: 0, dy: 0 };
  }

  return {
    pos: { x: nx, y: ny },
    reached: false,
    blocked: false,
    dx: nx - current.x,
    dy: ny - current.y,
  };
}
