import {
  calculateMeleeDamage,
  calculateSkillDamage,
  computeKnockbackDestination,
  computeSkillAoeTiles,
  getEffectiveStats,
  hasFirewallHex,
  manhattanDistance,
} from './tacticalLogic';
import {
  getArtifactAccuracyBonusPct,
  getArtifactCritBonusPct,
  getArtifactEvasionBonusPct,
  getArtifactHealMultiplier,
  getArtifactMagDmgMultiplier,
} from './artifacts';
import { getEnemyCoinReward } from './economy';
import { getEnemyXpReward } from './progression';
import type {
  ActiveStatusEffect,
  BattlePhase,
  CombatForecast,
  ComboAllyInfo,
  Direction,
  ForecastTargetPreview,
  GridPoint,
  MapConfig,
  PendingCombatAction,
  Skill,
  SkillStatusEffectConfig,
  TerrainType,
  TurnOrderEntry,
  Unit,
} from './types';

export function upsertStatusEffect(
  existing: ActiveStatusEffect[] | undefined,
  cfg: SkillStatusEffectConfig
): ActiveStatusEffect[] {
  const list = existing ? existing.filter((st) => st.id !== cfg.id) : [];
  return [
    ...list,
    {
      id: cfg.id,
      label: cfg.label,
      kind: cfg.kind,
      turnsRemaining: cfg.turns,
    },
  ];
}

function hasBlindPenaltyStatus(unit: Pick<Unit, 'statusEffects'>): boolean {
  return Boolean(unit.statusEffects?.some((st) => st.id === 'blind' || st.id === 'blinded'));
}

function hasMirrorEvasion(unit?: Pick<Unit, 'statusEffects'>): boolean {
  return Boolean(unit?.statusEffects?.some((st) => st.id === 'mirror_evasion'));
}

export function getHitChancePct(
  attacker: Pick<Unit, 'statusEffects' | 'equippedArtifactId'>,
  kind: 'melee' | 'skill',
  skill?: Skill,
  target?: Pick<Unit, 'statusEffects' | 'equippedArtifactId'>
): number {
  if (kind === 'skill' && skill?.guaranteedHit) return 100;
  let chance = 100;
  if (hasBlindPenaltyStatus(attacker)) chance -= 60;
  else if (attacker.statusEffects?.some((st) => st.id === 'hypnosis')) chance -= 30;
  else if (attacker.statusEffects?.some((st) => st.id === 'illusion_blind')) chance -= 25;
  chance += getArtifactAccuracyBonusPct(attacker.equippedArtifactId);
  if (hasMirrorEvasion(target)) chance -= 25;
  chance -= getArtifactEvasionBonusPct(target?.equippedArtifactId);
  return Math.max(5, Math.min(100, chance));
}

function consumeOvercharged(
  statuses: ActiveStatusEffect[] | undefined
): ActiveStatusEffect[] | undefined {
  if (!statuses || !statuses.some((st) => st.id === 'overcharged')) return statuses;
  return statuses.filter((st) => st.id !== 'overcharged');
}

export function getTerrainDefenseValue(terrain: TerrainType | undefined): number {
  if (terrain === 'galaxy_sphere') return 3;
  if (terrain === 'star_rune') return 2;
  return 0;
}

export function getFaceDirection(
  from: GridPoint,
  to: GridPoint,
  fallback: Direction
): Direction {
  if (to.x < from.x) return 'left';
  if (to.x > from.x) return 'right';
  if (to.y < from.y) return 'up';
  if (to.y > from.y) return 'down';
  return fallback;
}

/**
 * Scales wait durations cleanly when the player activates 2x fast enemy turns.
 */
export function scaleEnemyDelay(ms: number, enemySpeed: 1 | 2 = 1): number {
  return enemySpeed === 2 ? Math.max(80, Math.round(ms * 0.48)) : ms;
}

/**
 * Regra global sem combo: desativa completamente bônus de adjacência entre aliadas.
 */
export function findComboAlly(
  _attacker: Unit,
  _target: Unit,
  _units: Unit[]
): ComboAllyInfo | null {
  return null;
}

export function computeCritChancePct(
  attacker: Unit,
  defender: Unit,
  kind: 'melee' | 'skill',
  skill?: Skill
): number {
  if (kind === 'skill' && skill?.isSupreme) return 100;
  const aStats = getEffectiveStats(attacker);
  const dStats = getEffectiveStats(defender);
  const spdDiff = Math.max(0, aStats.spd - dStats.spd);
  const critBonus =
    kind === 'melee'
      ? Math.max(0, (attacker.basicAttackCritBonusPct ?? 0) / 100)
      : Math.max(0, (skill?.critBonusPct ?? 0) / 100);
  const artCrit = getArtifactCritBonusPct(attacker.equippedArtifactId) / 100;
  const raw =
    kind === 'melee'
      ? Math.min(0.85, 0.12 + spdDiff * 0.035 + critBonus + artCrit)
      : Math.min(0.85, 0.14 + spdDiff * 0.035 + critBonus + artCrit);
  return Math.round(raw * 100);
}

function buildTargetPreview(
  attacker: Unit,
  target: Unit,
  kind: 'melee' | 'skill',
  map: MapConfig,
  skill?: Skill,
  comboBonus = 0
): ForecastTargetPreview {
  const aStats = getEffectiveStats(attacker);
  const dStats = getEffectiveStats(target);
  const terrainBonus = getTerrainDefenseValue(map.terrain[target.y]?.[target.x]);

  const resMultiplier =
    kind === 'skill' && skill?.ignoreResPct
      ? Math.max(0, Math.min(1, 1 - skill.ignoreResPct))
      : 1;
  const effectiveRes = Math.round(dStats.res * resMultiplier);
  const effectiveDef =
    kind === 'skill' && skill?.hybridScale
      ? Math.round((dStats.def + effectiveRes) * 0.5)
      : effectiveRes;
  const offenseStat =
    kind === 'skill' && skill?.hybridScale
      ? Math.round((aStats.atk + aStats.mag) * 0.65)
      : aStats.mag;

  const magMult = kind === 'skill' ? getArtifactMagDmgMultiplier(attacker.equippedArtifactId) : 1;
  const baseRaw =
    kind === 'melee'
      ? Math.max(4, aStats.atk - (dStats.def + terrainBonus))
      : Math.max(6, Math.round((offenseStat + (skill?.power ?? 0) - (effectiveDef + terrainBonus)) * magMult));

  const minMult = kind === 'melee' ? 0.88 : 0.9;
  const maxMult = kind === 'melee' ? 1.14 : 1.14;
  const minFloor = kind === 'melee' ? 4 : 6;
  const rawMin = Math.max(minFloor, Math.round(baseRaw * minMult));
  const rawMax = Math.max(minFloor, Math.round(baseRaw * maxMult));
  const rawAvg = Math.max(minFloor, baseRaw);

  const hasFw = hasFirewallHex(target);
  const applyGuardAndCombo = (val: number) => {
    const guardedCheck =
      kind !== 'skill' || skill?.type !== 'aoe'
        ? map.terrain[target.y]?.[target.x] === 'galaxy_sphere' ||
          map.terrain[target.y]?.[target.x] === 'star_rune' ||
          (target.templateId === 'galaxia' && val <= 12)
        : false;
    const afterGuard = guardedCheck ? Math.max(2, Math.round(val * 0.78)) : val;
    const afterFw = hasFw ? Math.max(2, Math.round(afterGuard * 0.7)) : afterGuard;
    return { total: afterFw + comboBonus, guarded: guardedCheck };
  };

  const minOut = applyGuardAndCombo(rawMin);
  const maxOut = applyGuardAndCombo(rawMax);
  const avgOut = applyGuardAndCombo(rawAvg);

  const curBarrier = target.barrierHp ?? 0;
  const hpDmgMin = Math.max(0, minOut.total - curBarrier);
  const hpDmgMax = Math.max(0, maxOut.total - curBarrier);
  const hpDmgAvg = Math.max(0, avgOut.total - curBarrier);

  const statusCfg =
    kind === 'skill' && skill?.statusEffect?.target === 'target'
      ? skill.statusEffect
      : undefined;

  const damageAxis: 'physical' | 'magic' | 'hybrid' =
    kind === 'melee'
      ? 'physical'
      : skill?.hybridScale
      ? 'hybrid'
      : 'magic';
  const defDiff = dStats.res - dStats.def;
  const defenseAdvantage: 'strong' | 'neutral' | 'weak' =
    damageAxis === 'physical'
      ? defDiff >= 2
        ? 'strong'
        : defDiff <= -2
        ? 'weak'
        : 'neutral'
      : damageAxis === 'magic'
      ? -defDiff >= 2
        ? 'strong'
        : -defDiff <= -2
        ? 'weak'
        : 'neutral'
      : 'neutral';

  return {
    unitId: target.id,
    templateId: target.templateId,
    name: target.name,
    currentHp: target.hp,
    maxHp: target.maxHp,
    currentBarrier: curBarrier,
    minDamage: minOut.total,
    maxDamage: maxOut.total,
    avgDamage: avgOut.total,
    projectedHpMin: Math.max(0, target.hp - hpDmgMax),
    projectedHpMax: Math.max(0, target.hp - hpDmgMin),
    critChancePct: computeCritChancePct(attacker, target, kind, skill),
    terrainBonus,
    guarded: avgOut.guarded,
    willDefeatLikely: hpDmgAvg >= target.hp,
    willDefeatGuaranteed: hpDmgMin >= target.hp,
    stunChancePct:
      kind === 'skill' && skill?.stunChance
        ? Math.round(skill.stunChance * 100)
        : undefined,
    statusLabel: statusCfg?.label,
    statusChancePct: statusCfg ? Math.round(statusCfg.chance * 100) : undefined,
    knockbackTiles: kind === 'skill' ? skill?.knockbackTiles : undefined,
    guaranteedHit: kind === 'skill' ? skill?.guaranteedHit : undefined,
    hitChancePct: getHitChancePct(attacker, kind, skill, target),
    ignoreResPct: kind === 'skill' ? skill?.ignoreResPct : undefined,
    damageReductionPct: hasFw ? 30 : undefined,
    damageAxis,
    defenseAdvantage,
  };
}

/**
 * Builds the player-facing Combat Forecast popup payload before confirming an attack or skill.
 */
export function buildCombatForecast(
  pending: PendingCombatAction,
  units: Unit[],
  map: MapConfig
): CombatForecast | null {
  const attacker = units.find((u) => u.id === pending.attackerId && u.hp > 0);
  if (!attacker) return null;

  const { kind, skill } = pending;

  if (kind === 'skill' && skill && skill.type === 'heal') {
    const target = units.find((u) => u.id === pending.targetId && u.hp > 0);
    if (!target) return null;
    const cStats = getEffectiveStats(attacker);
    const rawHealAmount =
      skill.flatHeal !== undefined
        ? skill.flatHeal
        : Math.round(cStats.mag * 0.8 + skill.power);
    const healAmount = Math.round(rawHealAmount * getArtifactHealMultiplier(attacker.equippedArtifactId));
    return {
      pending,
      attackerName: attacker.name,
      attackerTemplateId: attacker.templateId,
      actionName: skill.name,
      actionKind: 'heal',
      mpCost: skill.mpCost,
      isSupreme: skill.isSupreme,
      targets: [],
      healPreview: {
        unitId: target.id,
        templateId: target.templateId,
        name: skill.aoeTargetAllies ? 'Si mesma + Aliadas ao lado' : target.name,
        currentHp: target.hp,
        maxHp: target.maxHp,
        healAmount,
        barrierAmount: skill.barrierAmount ?? 0,
        projectedHp: Math.min(target.maxHp, target.hp + healAmount),
        statusLabel: skill.statusEffect?.label,
        affectsAdjacentAllies: skill.aoeTargetAllies,
      },
      comboAlly: null,
    };
  }

  if (kind === 'skill' && skill && skill.type === 'aoe') {
    const center = pending.targetTileOverride;
    if (!center) return null;
    const aoeTiles = computeSkillAoeTiles(attacker, center, skill, map);
    const aoeSet = new Set(aoeTiles.map((t) => `${t.x},${t.y}`));
    const targetFaction = attacker.faction === 'ally' ? 'enemy' : 'ally';
    const impacted = units.filter(
      (u) => u.faction === targetFaction && u.hp > 0 && aoeSet.has(`${u.x},${u.y}`)
    );
    if (impacted.length === 0) return null;

    return {
      pending,
      attackerName: attacker.name,
      attackerTemplateId: attacker.templateId,
      actionName: skill.name,
      actionKind: 'aoe',
      mpCost: skill.mpCost,
      isSupreme: skill.isSupreme,
      targets: impacted.map((t) => buildTargetPreview(attacker, t, 'skill', map, skill, 0)),
      comboAlly: null,
    };
  }

  const target = units.find((u) => u.id === pending.targetId && u.hp > 0);
  if (!target) return null;
  const comboAlly = findComboAlly(attacker, target, units);
  const comboBonus = comboAlly?.bonusDamage ?? 0;

  return {
    pending,
    attackerName: attacker.name,
    attackerTemplateId: attacker.templateId,
    actionName:
      kind === 'melee'
        ? attacker.basicAttackName ?? 'Ataque Físico'
        : skill?.name ?? 'Habilidade',
    actionKind: kind === 'melee' ? 'melee' : 'skill',
    mpCost: kind === 'skill' && skill ? skill.mpCost : 0,
    isSupreme: Boolean(kind === 'skill' && skill?.isSupreme),
    targets: [buildTargetPreview(attacker, target, kind, map, skill, comboBonus)],
    comboAlly,
  };
}

/**
 * Produces the ordered turn-order portrait strip:
 * 1) Active faction units ready to act (highest SPD first)
 * 2) Opposing faction living units (highest SPD first)
 * 3) Active faction units that have already finished their action
 */
export function computeTurnOrderEntries(
  units: Unit[],
  phase: BattlePhase
): TurnOrderEntry[] {
  const living = units.filter((u) => u.hp > 0);
  const activeFaction = phase === 'enemy' ? 'enemy' : 'ally';

  const toEntry = (u: Unit): TurnOrderEntry => ({
    unitId: u.id,
    templateId: u.templateId,
    name: u.name,
    faction: u.faction,
    hp: u.hp,
    maxHp: u.maxHp,
    spd: getEffectiveStats(u).spd,
    acted: u.faction === activeFaction ? u.hasActed : false,
    stunned: Boolean(u.stunned),
  });

  const bySpeed = (a: TurnOrderEntry, b: TurnOrderEntry) =>
    b.spd - a.spd || a.name.localeCompare(b.name, 'pt-BR');

  const readyActive = living
    .filter((u) => u.faction === activeFaction && !u.hasActed)
    .map(toEntry)
    .sort(bySpeed);
  const opposing = living
    .filter((u) => u.faction !== activeFaction)
    .map(toEntry)
    .sort(bySpeed);
  const actedActive = living
    .filter((u) => u.faction === activeFaction && u.hasActed)
    .map(toEntry)
    .sort(bySpeed);

  return [...readyActive, ...opposing, ...actedActive];
}

/**
 * Projects the next `maxSlots` (default 6) actual turns based on each living unit's
 * effective SPD (reflecting buffs like Carga de Tempestade and debuffs like Lentidão Cósmica).
 * Units whose effective SPD is high enough may appear more than once in the 6-slot strip.
 */
export function computeProjectedTurnOrder(
  units: Unit[],
  phase: BattlePhase,
  maxSlots = 6
): TurnOrderEntry[] {
  const living = units.filter((u) => u.hp > 0);
  if (living.length === 0 || maxSlots <= 0) return [];

  const activeFaction = phase === 'enemy' ? 'enemy' : 'ally';
  const THRESHOLD = 100;

  const toEntry = (
    u: Unit,
    slotIndex: number,
    acted: boolean,
    isRepeat: boolean
  ): TurnOrderEntry => ({
    unitId: u.id,
    templateId: u.templateId,
    name: u.name,
    faction: u.faction,
    hp: u.hp,
    maxHp: u.maxHp,
    spd: Math.max(1, getEffectiveStats(u).spd),
    acted,
    stunned: Boolean(u.stunned),
    slotIndex,
    isRepeat,
    activeStatusesCount: u.statusEffects?.length ?? 0,
  });

  const bySpeedDesc = (a: Unit, b: Unit) =>
    Math.max(1, getEffectiveStats(b).spd) - Math.max(1, getEffectiveStats(a).spd) ||
    a.name.localeCompare(b.name, 'pt-BR');

  const result: TurnOrderEntry[] = [];
  const seen = new Set<string>();

  // 1. Units of the active faction that are still ready to act right now
  const readyActive = living
    .filter((u) => u.faction === activeFaction && !u.hasActed)
    .sort(bySpeedDesc);

  for (const u of readyActive) {
    if (result.length >= maxSlots) return result;
    result.push(toEntry(u, result.length, false, seen.has(u.id)));
    seen.add(u.id);
  }

  // 2. Priority queue CT (Charge Time) projection for upcoming turns.
  //    Opposing units that have not acted yet in this round start at CT=100 so they act
  //    before the next cycle, while fast units accumulate CT faster and can lap slower units.
  const sim = living.map((u) => {
    const effSpd = Math.max(1, getEffectiveStats(u).spd);
    const isOpposingInitial = u.faction !== activeFaction;
    return {
      unit: u,
      spd: effSpd,
      ct: isOpposingInitial ? THRESHOLD : 0,
    };
  });

  let guard = 0;
  while (result.length < maxSlots && guard < 120) {
    guard++;

    // Find smallest tick fraction needed for at least one unit to hit THRESHOLD
    let minTicks = Infinity;
    for (const s of sim) {
      const remaining = Math.max(0, THRESHOLD - s.ct);
      const ticks = remaining / s.spd;
      if (ticks < minTicks) minTicks = ticks;
    }

    if (minTicks > 0 && Number.isFinite(minTicks)) {
      for (const s of sim) {
        s.ct += s.spd * minTicks;
      }
    }

    // Pick highest CT ready unit (tie-break by SPD desc, then opposing before active, then name)
    sim.sort((a, b) => {
      if (Math.abs(b.ct - a.ct) > 1e-6) return b.ct - a.ct;
      if (b.spd !== a.spd) return b.spd - a.spd;
      const aOpp = a.unit.faction !== activeFaction ? 1 : 0;
      const bOpp = b.unit.faction !== activeFaction ? 1 : 0;
      if (bOpp !== aOpp) return bOpp - aOpp;
      return a.unit.name.localeCompare(b.unit.name, 'pt-BR');
    });

    const next = sim[0];
    next.ct -= THRESHOLD;

    const u = next.unit;
    const isRepeat = seen.has(u.id);
    result.push(toEntry(u, result.length, false, isRepeat));
    seen.add(u.id);
  }

  return result;
}

export interface StrikePopupInstruction {
  x: number;
  y: number;
  text: string;
  kind: 'damage' | 'heal' | 'mp' | 'crit' | 'system';
}

export interface StrikeBurstInstruction {
  x: number;
  y: number;
  color: string;
  count: number;
}

export interface CombatResolutionResult {
  nextUnits: Unit[];
  popups: StrikePopupInstruction[];
  bursts: StrikeBurstInstruction[];
  shakeTrauma: number;
  totalDamage: number;
  defeatedCount: number;
  coinsGained: number;
  xpGained: number;
  comboAllyUsed: ComboAllyInfo | null;
}

export interface CombatResolutionOptions {
  disableRewards?: boolean;
  /** Multiplier applied only when attacker.faction === 'enemy' (e.g. 0.8 on Story difficulty). */
  enemyDamageMultiplier?: number;
}

export function resolveAoeStrike(
  units: Unit[],
  attacker: Unit,
  centerTile: GridPoint,
  skill: Skill,
  map: MapConfig,
  effectColor: string,
  rng: () => number = Math.random,
  options: CombatResolutionOptions = {}
): CombatResolutionResult {
  const aoeTiles = computeSkillAoeTiles(attacker, centerTile, skill, map);
  const aoeKeys = new Set(aoeTiles.map((t) => `${t.x},${t.y}`));
  const targetFaction = attacker.faction === 'ally' ? 'enemy' : 'ally';
  const impactedEnemies = units.filter(
    (u) => u.faction === targetFaction && u.hp > 0 && aoeKeys.has(`${u.x},${u.y}`)
  );

  const popups: StrikePopupInstruction[] = [];
  const bursts: StrikeBurstInstruction[] = [
    { x: centerTile.x, y: centerTile.y, color: effectColor, count: 30 },
  ];

  let totalDamage = 0;
  let defeatedCount = 0;
  let coinsGained = 0;
  let xpGained = 0;

  const damageById = new Map<
    string,
    {
      hpDamage: number;
      nextBarrier: number;
      defeated: boolean;
      stunned: boolean;
      appliedStatus: SkillStatusEffectConfig | null;
    }
  >();

  for (const enemy of impactedEnemies) {
    const enemyHitChance = getHitChancePct(attacker, 'skill', skill, enemy) / 100;
    if (enemyHitChance < 1 && rng() >= enemyHitChance) {
      popups.push({
        x: enemy.x,
        y: enemy.y,
        text:
          hasMirrorEvasion(enemy) || getArtifactEvasionBonusPct(enemy.equippedArtifactId) > 0
            ? 'EVADIU!'
            : 'ERROU!',
        kind: 'system',
      });
      continue;
    }

    const rawSkill = calculateSkillDamage(attacker, enemy, skill, map, { useRng: true, rng });
    const diffMult =
      attacker.faction === 'enemy' && options.enemyDamageMultiplier !== undefined
        ? options.enemyDamageMultiplier
        : 1;
    const s = {
      ...rawSkill,
      amount: diffMult === 1 ? rawSkill.amount : Math.max(2, Math.round(rawSkill.amount * diffMult)),
    };
    const curBarrier = enemy.barrierHp ?? 0;
    const absorbed = Math.min(curBarrier, s.amount);
    const hpDamage = s.amount - absorbed;
    const nextBarrier = curBarrier - absorbed;
    const newHp = Math.max(0, enemy.hp - hpDamage);
    const defeated = newHp <= 0;
    const appliedStatus =
      !defeated &&
      skill.statusEffect &&
      skill.statusEffect.target === 'target' &&
      rng() < skill.statusEffect.chance
        ? skill.statusEffect
        : null;
    const appliedStun =
      !defeated &&
      (Boolean(skill.stunChance && rng() < skill.stunChance) ||
        appliedStatus?.id === 'paralyzed' ||
        appliedStatus?.id === 'freeze');

    totalDamage += s.amount;
    if (defeated) {
      defeatedCount += 1;
      if (attacker.faction === 'ally' && enemy.faction === 'enemy' && !options.disableRewards) {
        const reward = getEnemyCoinReward(enemy);
        const xpReward = getEnemyXpReward(enemy);
        coinsGained += reward;
        xpGained += xpReward;
        popups.push({
          x: enemy.x,
          y: enemy.y - 0.58,
          text: `+${xpReward} XP · +${reward} Moedas`,
          kind: 'crit',
        });
      }
    }

    damageById.set(enemy.id, {
      hpDamage,
      nextBarrier,
      defeated,
      stunned: appliedStun,
      appliedStatus,
    });

    popups.push({
      x: enemy.x,
      y: enemy.y,
      text:
        absorbed > 0 && hpDamage === 0
          ? 'ABSORVIDO!'
          : s.isCrit
          ? `CRÍTICO -${hpDamage}!`
          : `-${hpDamage}`,
      kind: s.isCrit ? 'crit' : 'damage',
    });

    const isNamedDisable =
      appliedStatus?.id === 'paralyzed' || appliedStatus?.id === 'freeze';
    if (appliedStun && !isNamedDisable) {
      popups.push({ x: enemy.x, y: enemy.y - 0.35, text: 'ATORDOADO!', kind: 'system' });
    }
    if (appliedStatus) {
      popups.push({
        x: enemy.x,
        y: enemy.y - (appliedStun && !isNamedDisable ? 0.65 : 0.38),
        text: `${appliedStatus.label.toUpperCase()}!`,
        kind: 'system',
      });
      bursts.push({
        x: enemy.x,
        y: enemy.y,
        color:
          appliedStatus.id === 'frozen_slow' || appliedStatus.id === 'freeze'
            ? '#38BDF8'
            : appliedStatus.id === 'blind'
            ? '#F472B6'
            : appliedStatus.id === 'hypnosis'
            ? '#A855F7'
            : appliedStatus.id === 'paralyzed'
            ? '#FACC15'
            : '#F43F5E',
        count: 14,
      });
    }
  }

  const nextUnits = units.map((u) => {
    if (u.id === attacker.id) {
      return {
        ...u,
        mp: Math.max(0, u.mp - skill.mpCost),
        statusEffects: consumeOvercharged(u.statusEffects),
        hasMoved: true,
        hasMoved: true,
        hasMoved: true,
        hasMoved: true,
        hasActed: true,
        animState: 'idle' as const,
      };
    }
    const hit = damageById.get(u.id);
    if (hit) {
      return {
        ...u,
        hp: Math.max(0, u.hp - hit.hpDamage),
        barrierHp: hit.nextBarrier,
        stunned: hit.stunned ? true : u.stunned,
        statusEffects: hit.appliedStatus
          ? upsertStatusEffect(u.statusEffects, hit.appliedStatus)
          : u.statusEffects,
        hitFlashTimer: 0.18,
        animState: hit.defeated ? ('defeat' as const) : ('damage' as const),
        animTimer: 0,
      };
    }
    return u;
  });

  return {
    nextUnits,
    popups,
    bursts,
    shakeTrauma: 0.62,
    totalDamage,
    defeatedCount,
    coinsGained,
    xpGained,
    comboAllyUsed: null,
  };
}

export function resolveHealAction(
  units: Unit[],
  attacker: Unit,
  target: Unit,
  skill: Skill,
  map: MapConfig,
  rng: () => number = Math.random
): CombatResolutionResult {
  const { amount } = calculateSkillDamage(attacker, target, skill, map, {
    useRng: true,
    rng,
  });
  const barrierGain = skill.barrierAmount ?? 0;
  const selfBuffCfg =
    skill.statusEffect && skill.statusEffect.target === 'self' && rng() < skill.statusEffect.chance
      ? skill.statusEffect
      : null;
  const targetBuffCfg =
    skill.statusEffect &&
    skill.statusEffect.target === 'target' &&
    rng() < skill.statusEffect.chance
      ? skill.statusEffect
      : null;

  const popups: StrikePopupInstruction[] = [];
  const bursts: StrikeBurstInstruction[] = [];

  const cleanseUnit = (u: Unit): { nextEffects: Unit['statusEffects']; nextStunned: boolean; didCleanse: boolean } => {
    const rawEffects = u.statusEffects ?? [];
    if (!skill.cleanseDebuffs) {
      return {
        nextEffects: rawEffects,
        nextStunned: Boolean(u.stunned),
        didCleanse: false,
      };
    }
    const filtered = rawEffects.filter((st) => st.kind !== 'debuff');
    const removedDebuff = filtered.length < rawEffects.length;
    const removedStun = Boolean(u.stunned);
    return {
      nextEffects: filtered,
      nextStunned: false,
      didCleanse: removedDebuff || removedStun,
    };
  };

  if (skill.aoeTargetAllies) {
    const radius = Math.max(1, skill.aoeRadius ?? 1);
    const shieldedIds = new Set<string>();
    for (const ally of units) {
      if (ally.faction !== attacker.faction || ally.hp <= 0) continue;
      if (manhattanDistance(attacker, ally) <= radius) {
        shieldedIds.add(ally.id);
        const cleanseCheck = cleanseUnit(ally);
        bursts.push({
          x: ally.x,
          y: ally.y,
          color: cleanseCheck.didCleanse ? '#FEF08A' : '#4ADE80',
          count: 18,
        });
        popups.push({
          x: ally.x,
          y: ally.y,
          text: targetBuffCfg ? `${targetBuffCfg.label.toUpperCase()}!` : 'ESCUDO!',
          kind: 'heal',
        });
        if (cleanseCheck.didCleanse) {
          popups.push({
            x: ally.x,
            y: ally.y - 0.36,
            text: 'PURIFICADA!',
            kind: 'system',
          });
        }
      }
    }

    const nextUnits = units.map((u) => {
      const isCaster = u.id === attacker.id;
      const isShielded = shieldedIds.has(u.id);
      if (!isCaster && !isShielded) return u;
      const cleansed = isShielded
        ? cleanseUnit(u)
        : { nextEffects: u.statusEffects ?? [], nextStunned: Boolean(u.stunned), didCleanse: false };
      let nextEffects = cleansed.nextEffects;
      if (isShielded && targetBuffCfg) {
        nextEffects = upsertStatusEffect(nextEffects, targetBuffCfg);
      } else if (isCaster && selfBuffCfg) {
        nextEffects = upsertStatusEffect(nextEffects, selfBuffCfg);
      }
      return {
        ...u,
        mp: isCaster ? Math.max(0, u.mp - skill.mpCost) : u.mp,
        hp: isShielded ? Math.min(u.maxHp, u.hp + amount) : u.hp,
        barrierHp: isShielded ? (u.barrierHp ?? 0) + barrierGain : u.barrierHp,
        stunned: cleansed.nextStunned,
        statusEffects: nextEffects,
        hasMoved: isCaster ? true : u.hasMoved,
        hasActed: isCaster ? true : u.hasActed,
        animState: isCaster ? ('idle' as const) : u.animState,
      };
    });

    return {
      nextUnits,
      popups,
      bursts,
      shakeTrauma: 0,
      totalDamage: 0,
      defeatedCount: 0,
      coinsGained: 0,
      xpGained: 0,
      comboAllyUsed: null,
    };
  }

  const targetCleanseCheck = cleanseUnit(target);

  if ((skill.isSelfBuff || amount === 0) && amount === 0 && barrierGain === 0) {
    bursts.push({
      x: target.x,
      y: target.y,
      color:
        skill.id === 'darcy_espelhos_ilusorios'
          ? '#C084FC'
          : skill.id === 'stormy_carga_tempestade'
          ? '#FACC15'
          : '#A3E635',
      count: 26,
    });
    if (selfBuffCfg) {
      popups.push({
        x: attacker.x,
        y: attacker.y - 0.18,
        text: `${selfBuffCfg.label.toUpperCase()}!`,
        kind: 'system',
      });
    } else if (targetBuffCfg) {
      popups.push({
        x: target.x,
        y: target.y - 0.18,
        text: `${targetBuffCfg.label.toUpperCase()}!`,
        kind: 'system',
      });
    }
  } else {
    popups.push({
      x: target.x,
      y: target.y,
      text:
        amount === 0 && barrierGain > 0
          ? `ESCUDO +${barrierGain}`
          : barrierGain > 0
          ? `+${amount} HP · Escudo +${barrierGain}`
          : `+${amount} HP`,
      kind: 'heal',
    });
    bursts.push({
      x: target.x,
      y: target.y,
      color:
        skill.id === 'mercury_barreira_agua' || skill.id === 'icy_armadura_cristal'
          ? '#38BDF8'
          : targetCleanseCheck.didCleanse || skill.id === 'sailormoon_cura_lunar'
          ? '#FEF08A'
          : barrierGain > 0
          ? '#FDE047'
          : '#34D399',
      count: targetCleanseCheck.didCleanse ? 28 : 22,
    });

    if (targetCleanseCheck.didCleanse) {
      popups.push({
        x: target.x,
        y: target.y - 0.42,
        text: 'PURIFICADA!',
        kind: 'system',
      });
    }

    if (selfBuffCfg) {
      popups.push({
        x: attacker.x,
        y: attacker.y - 0.42,
        text: `${selfBuffCfg.label.toUpperCase()}!`,
        kind: 'system',
      });
    } else if (targetBuffCfg) {
      popups.push({
        x: target.x,
        y: target.y - (targetCleanseCheck.didCleanse ? 0.72 : 0.42),
        text: `${targetBuffCfg.label.toUpperCase()}!`,
        kind: 'system',
      });
    }
  }

  const nextUnits = units.map((u) => {
    if (u.id === attacker.id && u.id === target.id) {
      const cleansed = cleanseUnit(u);
      const nextEffects = selfBuffCfg
        ? upsertStatusEffect(cleansed.nextEffects, selfBuffCfg)
        : targetBuffCfg
        ? upsertStatusEffect(cleansed.nextEffects, targetBuffCfg)
        : cleansed.nextEffects;
      return {
        ...u,
        hp: Math.min(u.maxHp, u.hp + amount),
        barrierHp: (u.barrierHp ?? 0) + barrierGain,
        stunned: cleansed.nextStunned,
        statusEffects: nextEffects,
        mp: Math.max(0, u.mp - skill.mpCost),
        hasActed: true,
        animState: 'idle' as const,
      };
    }
    if (u.id === attacker.id) {
      return {
        ...u,
        mp: Math.max(0, u.mp - skill.mpCost),
        statusEffects: selfBuffCfg
          ? upsertStatusEffect(u.statusEffects, selfBuffCfg)
          : u.statusEffects,
        hasActed: true,
        animState: 'idle' as const,
      };
    }
    if (u.id === target.id) {
      const cleansed = cleanseUnit(u);
      return {
        ...u,
        hp: Math.min(u.maxHp, u.hp + amount),
        barrierHp: (u.barrierHp ?? 0) + barrierGain,
        stunned: cleansed.nextStunned,
        statusEffects: targetBuffCfg
          ? upsertStatusEffect(cleansed.nextEffects, targetBuffCfg)
          : cleansed.nextEffects,
      };
    }
    return u;
  });

  return {
    nextUnits,
    popups,
    bursts,
    shakeTrauma: 0,
    totalDamage: 0,
    defeatedCount: 0,
    coinsGained: 0,
    xpGained: 0,
    comboAllyUsed: null,
  };
}

export function resolveSingleTargetStrike(
  units: Unit[],
  attacker: Unit,
  target: Unit,
  kind: 'melee' | 'skill',
  map: MapConfig,
  skill?: Skill,
  rng: () => number = Math.random,
  options: CombatResolutionOptions = {}
): CombatResolutionResult {
  const hitChance = getHitChancePct(attacker, kind, skill, target) / 100;
  if (hitChance < 1 && rng() >= hitChance) {
    const mpSpentMiss = kind === 'skill' && skill ? skill.mpCost : 0;
    return {
      nextUnits: units.map((u) =>
        u.id === attacker.id
          ? {
              ...u,
              mp: Math.max(0, u.mp - mpSpentMiss),
              statusEffects: consumeOvercharged(u.statusEffects),
              hasMoved: true,
              hasActed: true,
              animState: 'idle' as const,
            }
          : u
      ),
      popups: [
        {
          x: target.x,
          y: target.y,
          text:
            hasMirrorEvasion(target) || getArtifactEvasionBonusPct(target.equippedArtifactId) > 0
              ? 'EVADIU!'
              : 'ERROU!',
          kind: 'system',
        },
      ],
      bursts: [],
      shakeTrauma: 0.08,
      totalDamage: 0,
      defeatedCount: 0,
      coinsGained: 0,
      xpGained: 0,
      comboAllyUsed: null,
    };
  }

  const res =
    kind === 'melee'
      ? calculateMeleeDamage(attacker, target, map, { useRng: true, rng })
      : (() => {
          const s = calculateSkillDamage(attacker, target, skill!, map, {
            useRng: true,
            rng,
          });
          return { damage: s.amount, isCrit: s.isCrit };
        })();

  const targetTerrain = map.terrain[target.y]?.[target.x];
  const guarded =
    targetTerrain === 'galaxy_sphere' ||
    targetTerrain === 'star_rune' ||
    (target.templateId === 'galaxia' && res.damage <= 12);

  const comboAlly = findComboAlly(attacker, target, units);
  const comboBonus = comboAlly?.bonusDamage ?? 0;

  const baseDamageRaw = guarded ? Math.max(2, Math.round(res.damage * 0.78)) : res.damage;
  const diffMult =
    attacker.faction === 'enemy' && options.enemyDamageMultiplier !== undefined
      ? options.enemyDamageMultiplier
      : 1;
  const baseDamage =
    diffMult === 1 ? baseDamageRaw : Math.max(2, Math.round(baseDamageRaw * diffMult));
  const finalDamage = baseDamage + comboBonus;
  const curBarrier = target.barrierHp ?? 0;
  const absorbed = Math.min(curBarrier, finalDamage);
  const hpDamage = finalDamage - absorbed;
  const nextBarrier = curBarrier - absorbed;
  const newHp = Math.max(0, target.hp - hpDamage);
  const defeated = newHp <= 0;

  const appliedTargetStatus =
    !defeated &&
    kind === 'skill' &&
    skill?.statusEffect &&
    skill.statusEffect.target === 'target' &&
    rng() < skill.statusEffect.chance
      ? skill.statusEffect
      : null;
  const appliedStun =
    !defeated &&
    (Boolean(kind === 'skill' && skill?.stunChance && rng() < skill.stunChance) ||
      appliedTargetStatus?.id === 'paralyzed' ||
      appliedTargetStatus?.id === 'freeze');
  const appliedSelfStatus =
    kind === 'skill' &&
    skill?.statusEffect &&
    skill.statusEffect.target === 'self' &&
    rng() < skill.statusEffect.chance
      ? skill.statusEffect
      : null;

  const popups: StrikePopupInstruction[] = [
    {
      x: target.x,
      y: target.y,
      text:
        absorbed > 0 && hpDamage === 0
          ? 'ABSORVIDO!'
          : absorbed > 0
          ? `BARREIRA -${hpDamage}`
          : guarded
          ? `ESCUDO -${hpDamage}`
          : res.isCrit
          ? `CRÍTICO -${hpDamage}!`
          : `-${hpDamage}`,
      kind: res.isCrit ? 'crit' : 'damage',
    },
  ];
  const bursts: StrikeBurstInstruction[] = [
    {
      x: target.x,
      y: target.y,
      color: absorbed > 0 || guarded ? '#FDE047' : res.isCrit ? '#FACC15' : '#FB7185',
      count: res.isCrit ? 26 : 16,
    },
  ];

  if (comboAlly) {
    popups.push({
      x: target.x,
      y: target.y - 0.34,
      text: `COMBO +${comboAlly.bonusDamage}!`,
      kind: 'system',
    });
    bursts.push({
      x: target.x,
      y: target.y,
      color: '#FDE047',
      count: 14,
    });
  }

  const isNamedTargetDisable =
    appliedTargetStatus?.id === 'paralyzed' || appliedTargetStatus?.id === 'freeze';
  if (appliedStun && !isNamedTargetDisable) {
    popups.push({ x: target.x, y: target.y - (comboAlly ? 0.62 : 0.35), text: 'ATORDOADO!', kind: 'system' });
  }
  if (appliedTargetStatus) {
    popups.push({
      x: target.x,
      y: target.y - (appliedStun && !isNamedTargetDisable ? 0.85 : comboAlly ? 0.62 : 0.4),
      text: `${appliedTargetStatus.label.toUpperCase()}!`,
      kind: 'system',
    });
    bursts.push({
      x: target.x,
      y: target.y,
      color:
        appliedTargetStatus.id === 'frozen_slow' || appliedTargetStatus.id === 'freeze'
          ? '#38BDF8'
          : appliedTargetStatus.id === 'blind'
          ? '#F472B6'
          : appliedTargetStatus.id === 'hypnosis'
          ? '#A855F7'
          : appliedTargetStatus.id === 'paralyzed'
          ? '#FACC15'
          : '#F43F5E',
      count: 14,
    });
  }
  if (appliedSelfStatus) {
    popups.push({
      x: attacker.x,
      y: attacker.y - 0.4,
      text: `${appliedSelfStatus.label.toUpperCase()}!`,
      kind: 'system',
    });
  }

  let coinsGained = 0;
  let xpGained = 0;
  if (
    attacker.faction === 'ally' &&
    defeated &&
    target.faction === 'enemy' &&
    !options.disableRewards
  ) {
    coinsGained = getEnemyCoinReward(target);
    xpGained = getEnemyXpReward(target);
    popups.push({
      x: target.x,
      y: target.y - 0.58,
      text: `+${xpGained} XP · +${coinsGained} Moedas`,
      kind: 'crit',
    });
  }

  const mpSpent = kind === 'skill' && skill ? skill.mpCost : 0;
  const defenderDir: Direction =
    attacker.x < target.x ? 'left' : attacker.x > target.x ? 'right' : target.direction;

  const selfBarrierGain = kind === 'skill' && skill?.barrierAmount ? skill.barrierAmount : 0;
  if (selfBarrierGain > 0) {
    popups.push({
      x: attacker.x,
      y: attacker.y - 0.62,
      text: `ESCUDO +${selfBarrierGain}`,
      kind: 'heal',
    });
    bursts.push({ x: attacker.x, y: attacker.y, color: '#4ADE80', count: 14 });
  }

  const knockDest =
    !defeated && kind === 'skill' && skill?.knockbackTiles
      ? computeKnockbackDestination(attacker, target, skill.knockbackTiles, units, map)
      : null;
  if (knockDest) {
    popups.push({
      x: knockDest.x,
      y: knockDest.y - 0.5,
      text: 'EMPURRÃO!',
      kind: 'system',
    });
    bursts.push({ x: knockDest.x, y: knockDest.y, color: '#38BDF8', count: 14 });
  }

  const lifestealHeal =
    kind === 'skill' && skill?.lifestealPct && finalDamage > 0
      ? Math.max(1, Math.round((finalDamage * skill.lifestealPct) / 100))
      : 0;
  if (lifestealHeal > 0) {
    popups.push({
      x: attacker.x,
      y: attacker.y - 0.55,
      text: `+${lifestealHeal} HP`,
      kind: 'heal',
    });
    bursts.push({ x: attacker.x, y: attacker.y, color: '#C084FC', count: 10 });
  }

  const nextUnits = units.map((u) => {
    if (u.id === attacker.id) {
      const nextAttackerStatuses = consumeOvercharged(u.statusEffects);
      return {
        ...u,
        hp: lifestealHeal > 0 ? Math.min(u.maxHp, u.hp + lifestealHeal) : u.hp,
        mp: Math.max(0, u.mp - mpSpent),
        barrierHp: (u.barrierHp ?? 0) + selfBarrierGain,
        statusEffects: appliedSelfStatus
          ? upsertStatusEffect(nextAttackerStatuses, appliedSelfStatus)
          : nextAttackerStatuses,
        hasActed: true,
        animState: 'idle' as const,
      };
    }
    if (u.id === target.id) {
      return {
        ...u,
        x: knockDest ? knockDest.x : u.x,
        y: knockDest ? knockDest.y : u.y,
        renderX: knockDest ? knockDest.x : u.renderX,
        renderY: knockDest ? knockDest.y : u.renderY,
        hp: newHp,
        barrierHp: nextBarrier,
        stunned: appliedStun ? true : u.stunned,
        statusEffects: appliedTargetStatus
          ? upsertStatusEffect(u.statusEffects, appliedTargetStatus)
          : u.statusEffects,
        direction: defenderDir,
        hitFlashTimer: 0.16,
        animState: defeated
          ? ('defeat' as const)
          : absorbed > 0 || guarded
          ? ('guard' as const)
          : ('damage' as const),
        animTimer: 0,
      };
    }
    return u;
  });

  return {
    nextUnits,
    popups,
    bursts,
    shakeTrauma: res.isCrit ? 0.65 : comboAlly ? 0.52 : 0.42,
    totalDamage: finalDamage,
    defeatedCount: defeated ? 1 : 0,
    coinsGained,
    xpGained,
    comboAllyUsed: comboAlly,
  };
}

/**
 * Formats a concise Portuguese range + AoE shape hint for tactical skill cards and targeting banners.
 */
export function formatSkillRangeHint(
  skill: Pick<
    Skill,
    'minRange' | 'maxRange' | 'aoeRadius' | 'aoeShape' | 'aoeLength' | 'isSelfBuff'
  >
): string {
  const rangePart =
    skill.isSelfBuff && skill.maxRange === 0
      ? 'Própria'
      : skill.minRange === skill.maxRange
      ? `Alc ${skill.maxRange}`
      : skill.minRange <= 1
      ? `Alc 1–${skill.maxRange}`
      : `Alc ${skill.minRange}–${skill.maxRange}`;

  if (skill.aoeShape === 'cross') {
    const r = skill.aoeRadius ?? 1;
    return `${rangePart} · Cruz${r > 1 ? ` ${r}` : ''}`;
  }
  if (skill.aoeShape === 'line') {
    const len = skill.aoeLength ?? (skill.aoeRadius ? skill.aoeRadius * 2 + 1 : 3);
    return `${rangePart} · Linha ${len}`;
  }
  if (skill.aoeShape === 'ring') {
    return `${rangePart} · Anel`;
  }
  if (skill.aoeShape === 'cone') {
    return `${rangePart} · Cone`;
  }
  if (skill.aoeRadius && skill.aoeRadius > 0) {
    const side = skill.aoeRadius * 2 + 1;
    return `${rangePart} · Área ${side}×${side}`;
  }
  if (skill.isSelfBuff && skill.maxRange === 0) {
    return 'Alvo: Própria';
  }
  if (skill.maxRange === 1) {
    return `${rangePart} · Corpo a corpo`;
  }
  return `${rangePart} · Alvo único`;
}
