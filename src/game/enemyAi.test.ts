import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ENEMY_MP_REGEN_PER_TURN,
  LEADER_RUN_SPEED_PX,
  MAX_ENEMY_FOCUS_PER_ALLY,
  applyEnemyMpRegen,
  classifyEnemyAiClass,
  getBalancedEnemyCurveForLevel,
  getDifficultyDamageMultiplier,
  isBossAiUnit,
  recordEnemyTargetFocus,
  scaleEnemyDamageByDifficulty,
  shouldBossCastAoe,
  shouldBossUseSupreme,
} from './enemyAi';
import { createKnutUnit, createDarkSpecterUnit, TELHADO_NOTURNO_CH4_MAP } from './ch4Scene1';
import { createJadeiteBossUnit, createMinotauroBossUnit } from './hikawaTemple';
import { createGargulaTorreUnit, createGuardiaoPantanoUnit, createTrollPantanoUnit } from './magixMonsters';
import { OVERWORLD_MAPS } from './overworldData';
import { computeOverworldEnemyDecision } from './overworldTacticalSystem';
import { resolveSingleTargetStrike } from './tacticalCombat';
import { chooseEnemyAction } from './tacticalLogic';
import {
  createFairyStellaUnit,
  createSailorMercuryUnit,
  createSailorMoonUnit,
  createShadowFiendUnit,
} from './scenarios';
import type { Unit } from './types';

test('Enemy AI classification assigns Tanks, Mages/Flyers, and Bosses properly', () => {
  assert.equal(classifyEnemyAiClass(createTrollPantanoUnit('t1', 5, 2, 5)), 'tank');
  assert.equal(classifyEnemyAiClass(createMinotauroBossUnit(5, 2)), 'tank');
  assert.equal(classifyEnemyAiClass(createKnutUnit(5, 2)), 'tank');

  assert.equal(classifyEnemyAiClass(createJadeiteBossUnit(5, 2)), 'mage_flyer');
  assert.equal(classifyEnemyAiClass(createGargulaTorreUnit('g1', 5, 2, 7)), 'mage_flyer');
  assert.equal(classifyEnemyAiClass(createDarkSpecterUnit('s1', 5, 2)), 'mage_flyer');

  assert.equal(isBossAiUnit(createJadeiteBossUnit(5, 2)), true);
  assert.equal(isBossAiUnit(createGuardiaoPantanoUnit('gb1', 5, 2, 6)), true);
  assert.equal(isBossAiUnit({ templateId: 'beryl', isBoss: true }), true);
  assert.equal(isBossAiUnit({ templateId: 'galaxia', isBoss: true }), true);
  assert.equal(isBossAiUnit({ templateId: 'mega_trix', isBoss: true }), true);
});

test('Boss AoE gate requires >= 2 heroines and Supreme gate requires HP < 60% or full MP', () => {
  assert.equal(shouldBossCastAoe(0), false);
  assert.equal(shouldBossCastAoe(1), false);
  assert.equal(shouldBossCastAoe(2), true);
  assert.equal(shouldBossCastAoe(3), true);

  assert.equal(shouldBossUseSupreme({ hp: 100, maxHp: 100, mp: 40, maxMp: 80 }), false);
  assert.equal(shouldBossUseSupreme({ hp: 65, maxHp: 100, mp: 60, maxMp: 80 }), false);
  assert.equal(shouldBossUseSupreme({ hp: 59, maxHp: 100, mp: 30, maxMp: 80 }), true);
  assert.equal(shouldBossUseSupreme({ hp: 100, maxHp: 100, mp: 80, maxMp: 80 }), true);

  // Jadeite at 80% HP and 50% MP must NOT cast 3x3/cross AoE at a lone heroine
  const boss: Unit = {
    ...createJadeiteBossUnit(6, 2),
    hp: 100,
    maxHp: 120,
    mp: 35,
    maxMp: 70,
    skills: [
      {
        id: 'boss_sq_aoe',
        name: 'Explosão Sombria',
        iconKey: 'shadow',
        mpCost: 20,
        minRange: 1,
        maxRange: 4,
        aoeRadius: 1,
        aoeShape: 'square',
        power: 35,
        type: 'aoe',
        isSupreme: false,
        projectileId: 'dark_orb',
        description: '3x3',
        quote: '',
      },
      {
        id: 'boss_sup',
        name: 'Suprema',
        iconKey: 'shadow',
        mpCost: 25,
        minRange: 1,
        maxRange: 4,
        power: 50,
        type: 'damage',
        isSupreme: true,
        projectileId: 'dark_orb',
        description: 'Suprema',
        quote: '',
      },
      {
        id: 'boss_single',
        name: 'Lança Sombria',
        iconKey: 'shadow',
        mpCost: 12,
        minRange: 1,
        maxRange: 4,
        power: 18,
        type: 'damage',
        isSupreme: false,
        projectileId: 'dark_orb',
        description: 'Single target',
        quote: '',
      },
    ],
  };
  const loneHero = { ...createSailorMoonUnit(3, 2), id: 'h1', hp: 100, maxHp: 100 };
  const decisionSolo = chooseEnemyAction(boss, [boss, loneHero], TELHADO_NOTURNO_CH4_MAP);
  assert.equal(decisionSolo.action, 'skill');
  assert.equal(decisionSolo.skill?.id, 'boss_single');

  // With 2 heroines clustered together, boss fires 3x3 AoE
  const hero2 = { ...createFairyStellaUnit(3, 3), id: 'h2', hp: 100, maxHp: 100 };
  const decisionCluster = chooseEnemyAction(boss, [boss, loneHero, hero2], TELHADO_NOTURNO_CH4_MAP);
  assert.equal(decisionCluster.action, 'skill');
  assert.equal(decisionCluster.skill?.id, 'boss_sq_aoe');

  // Overworld AI enforces the same AoE >= 2 gate
  const owDecisionSolo = computeOverworldEnemyDecision(boss, [boss, loneHero], 10, 6);
  assert.equal(owDecisionSolo.skill?.id, 'boss_single');
  const owDecisionCluster = computeOverworldEnemyDecision(boss, [boss, loneHero, hero2], 10, 6);
  assert.equal(owDecisionCluster.skill?.id, 'boss_sq_aoe');
});

test('Anti-Focus (No Gang-Up) caps targeting at 2 attackers per heroine per turn', () => {
  const focusCounts: Record<string, number> = {};
  const attacker = createShadowFiendUnit(1, 5, 2);
  const weakHero = { ...createSailorMoonUnit(3, 2), id: 'weak', hp: 30, maxHp: 100, res: 5 };
  const healthyHero = { ...createSailorMercuryUnit(3, 4), id: 'healthy', hp: 100, maxHp: 100, res: 12 };

  // Mark weakHero already focused by MAX_ENEMY_FOCUS_PER_ALLY (2) enemies
  recordEnemyTargetFocus(focusCounts, 'weak');
  recordEnemyTargetFocus(focusCounts, 'weak');
  assert.equal(focusCounts.weak, MAX_ENEMY_FOCUS_PER_ALLY);

  const dNormal = chooseEnemyAction(
    attacker,
    [attacker, weakHero, healthyHero],
    TELHADO_NOTURNO_CH4_MAP,
    { difficulty: 'normal', targetFocusCounts: focusCounts }
  );
  assert.equal(dNormal.targetId, 'healthy');

  const dOw = computeOverworldEnemyDecision(
    attacker,
    [attacker, weakHero, healthyHero],
    10,
    6,
    { difficulty: 'normal', targetFocusCounts: focusCounts }
  );
  assert.equal(dOw.targetId, 'healthy');
});

test('Mages & flyers prioritize lower RES or HP < 50% and retreat from melee surround', () => {
  const mage: Unit = {
    ...createGargulaTorreUnit('g_mage', 4, 2, 7),
    mp: 60,
    maxMp: 60,
    mov: 3,
    skills: [
      {
        id: 'dark_bolt',
        name: 'Raio Sombrio',
        iconKey: 'shadow',
        mpCost: 10,
        minRange: 1,
        maxRange: 4,
        power: 16,
        type: 'damage',
        isSupreme: false,
        projectileId: 'dark_orb',
        description: 'Ranged magic',
        quote: '',
      },
    ],
  };
  const highRes = { ...createSailorMercuryUnit(1, 2), id: 'high_res', hp: 90, maxHp: 100, res: 20 };
  const lowRes = { ...createSailorMoonUnit(1, 3), id: 'low_res', hp: 90, maxHp: 100, res: 6 };

  const targetPick = chooseEnemyAction(mage, [mage, highRes, lowRes], TELHADO_NOTURNO_CH4_MAP);
  assert.equal(targetPick.targetId, 'low_res');

  // If surrounded in melee, mage moves away toward ideal range 3-4 while still attacking
  const surroundedMage = { ...mage, x: 2, y: 2 };
  const surroundA = { ...createSailorMoonUnit(2, 1), id: 'sa', hp: 90, maxHp: 100 };
  const surroundB = { ...createFairyStellaUnit(1, 2), id: 'sb', hp: 90, maxHp: 100 };
  const kiteDecision = chooseEnemyAction(
    surroundedMage,
    [surroundedMage, surroundA, surroundB],
    TELHADO_NOTURNO_CH4_MAP
  );
  const minDistAfter = Math.min(
    Math.abs(kiteDecision.moveTo.x - surroundA.x) + Math.abs(kiteDecision.moveTo.y - surroundA.y),
    Math.abs(kiteDecision.moveTo.x - surroundB.x) + Math.abs(kiteDecision.moveTo.y - surroundB.y)
  );
  assert.ok(minDistAfter >= 2, `Expected mage to kite out of melee surround, got dist ${minDistAfter}`);
});

test('Enemy MP economy regenerates +10 MP/turn and falls back to basic melee at 0 MP', () => {
  const dryEnemy = { ...createDarkSpecterUnit('dry', 3, 2), mp: 0, maxMp: 30 };
  const hero = { ...createSailorMoonUnit(2, 2), id: 'h1', hp: 90, maxHp: 100 };

  const fallback = chooseEnemyAction(dryEnemy, [dryEnemy, hero], TELHADO_NOTURNO_CH4_MAP);
  assert.equal(fallback.action, 'melee');
  assert.equal(fallback.skill, undefined);

  const regen = applyEnemyMpRegen([dryEnemy, hero]);
  const nextEnemy = regen.find((u) => u.id === 'dry')!;
  assert.equal(nextEnemy.mp, ENEMY_MP_REGEN_PER_TURN);
});

test('Difficulty selector applies -20% enemy damage on Story and full damage on Normal/Veteran', () => {
  assert.equal(getDifficultyDamageMultiplier('story'), 0.8);
  assert.equal(getDifficultyDamageMultiplier('normal'), 1.0);
  assert.equal(getDifficultyDamageMultiplier('veteran'), 1.0);
  assert.equal(scaleEnemyDamageByDifficulty(20, 'story'), 16);
  assert.equal(scaleEnemyDamageByDifficulty(20, 'normal'), 20);
  assert.equal(scaleEnemyDamageByDifficulty(20, 'veteran'), 20);

  const enemy = { ...createKnutUnit(3, 2), atk: 28 };
  const hero = { ...createSailorMoonUnit(2, 2), id: 'hero', hp: 100, maxHp: 100, def: 8 };
  const normalStrike = resolveSingleTargetStrike(
    [enemy, hero],
    enemy,
    hero,
    'melee',
    TELHADO_NOTURNO_CH4_MAP,
    undefined,
    () => 0.5,
    { disableRewards: true, enemyDamageMultiplier: getDifficultyDamageMultiplier('normal') }
  );
  const storyStrike = resolveSingleTargetStrike(
    [enemy, hero],
    enemy,
    hero,
    'melee',
    TELHADO_NOTURNO_CH4_MAP,
    undefined,
    () => 0.5,
    { disableRewards: true, enemyDamageMultiplier: getDifficultyDamageMultiplier('story') }
  );
  assert.ok(
    storyStrike.totalDamage < normalStrike.totalDamage,
    `Expected Story dmg (${storyStrike.totalDamage}) < Normal dmg (${normalStrike.totalDamage})`
  );
});

test('Overworld monster patrols stay strictly slower than leader run speed and define leashRadius', () => {
  for (const mapId of ['parque_portal_tokyo', 'floresta_negra', 'torre_nebulosa'] as const) {
    const map = OVERWORLD_MAPS[mapId];
    assert.ok(map.monsters.length > 0, `Expected patrolling monsters on ${mapId}`);
    for (const m of map.monsters) {
      assert.ok((m.sightRadius ?? 0) >= 150 && (m.sightRadius ?? 0) <= 210);
      assert.ok(
        (m.chaseSpeed ?? 0) > 0 && (m.chaseSpeed ?? 0) < LEADER_RUN_SPEED_PX - 30,
        `Monster ${m.id} chaseSpeed (${m.chaseSpeed}) must stay dodgeable below leader speed (${LEADER_RUN_SPEED_PX})`
      );
      assert.ok(
        (m.leashRadius ?? 0) > (m.sightRadius ?? 0),
        `Monster ${m.id} must define leashRadius > sightRadius`
      );
    }
  }
});

test('Season 1 enemy stat curve scales monotonically from Level 5 to Level 14', () => {
  const lv5 = getBalancedEnemyCurveForLevel(5);
  const lv10 = getBalancedEnemyCurveForLevel(10);
  const lv14 = getBalancedEnemyCurveForLevel(14);
  assert.ok(lv5.commonHp < lv10.commonHp && lv10.commonHp < lv14.commonHp);
  assert.ok(lv5.bossHp < lv10.bossHp && lv10.bossHp < lv14.bossHp);
  assert.ok(lv5.bossMag < lv10.bossMag && lv10.bossMag < lv14.bossMag);
});
