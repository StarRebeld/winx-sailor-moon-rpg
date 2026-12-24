import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOLDEN_HALL_MAP,
  TOKYO_BATTLE_MAP,
  createFairyStellaUnit,
  createGalaxiaUnit,
  createPrologueBattleEnemies,
  createSailorMercuryUnit,
  createSailorMoonUnit,
  createShadowFiendUnit,
} from './scenarios';
import {
  buildCombatForecast,
  computeTurnOrderEntries,
  findComboAlly,
  formatSkillRangeHint,
  resolveAoeStrike,
  resolveHealAction,
  resolveSingleTargetStrike,
  scaleEnemyDelay,
} from './tacticalCombat';

test('findComboAlly stays disabled globally under the no-combo rule', () => {
  const sailor = createSailorMoonUnit(3, 3);
  const stellaNextToSailor = createFairyStellaUnit(2, 3);
  const stellaFlanking = createFairyStellaUnit(5, 3);
  const fiend = createShadowFiendUnit(1, 4, 3);

  assert.equal(findComboAlly(sailor, fiend, [sailor, stellaNextToSailor, fiend]), null);
  assert.equal(findComboAlly(sailor, fiend, [sailor, stellaFlanking, fiend]), null);
});

test('buildCombatForecast previews melee combo damage, AoE targets, and heal barrier amounts', () => {
  const sailor = createSailorMoonUnit(3, 3);
  const stella = createFairyStellaUnit(3, 2); // adjacent to Sailor Moon
  const fiend1 = createShadowFiendUnit(1, 4, 3);
  const fiend2 = createShadowFiendUnit(2, 4, 4);
  const units = [sailor, stella, fiend1, fiend2];

  const meleeForecast = buildCombatForecast(
    { attackerId: sailor.id, targetId: fiend1.id, kind: 'melee' },
    units,
    TOKYO_BATTLE_MAP
  );
  assert.ok(meleeForecast);
  assert.equal(meleeForecast.actionKind, 'melee');
  assert.equal(meleeForecast.targets.length, 1);
  assert.equal(meleeForecast.comboAlly, null);
  assert.ok(meleeForecast.targets[0].maxDamage >= meleeForecast.targets[0].minDamage);
  assert.ok(meleeForecast.targets[0].critChancePct > 0);

  // AoE skill (Pelo Poder do Prisma Lunar!) hits both fiends centered at (4, 3)
  const aoeSkill = sailor.skills[3];
  const aoeForecast = buildCombatForecast(
    {
      attackerId: sailor.id,
      targetId: '',
      kind: 'skill',
      skill: aoeSkill,
      targetTileOverride: { x: 4, y: 3 },
    },
    units,
    TOKYO_BATTLE_MAP
  );
  assert.ok(aoeForecast);
  assert.equal(aoeForecast.actionKind, 'aoe');
  assert.equal(aoeForecast.targets.length, 2);
  assert.equal(aoeForecast.comboAlly, null);

  // Heal + barrier forecast (using synthetic heal skill so Stella's new solar kit stays independent)
  const healSkill = {
    id: 'test_heal_barrier',
    name: 'Escudo de Luz Teste',
    iconKey: 'shield' as const,
    mpCost: 20,
    minRange: 0,
    maxRange: 3,
    power: 28,
    type: 'heal' as const,
    isSupreme: false,
    projectileId: 'stella_flash_solar',
    description: 'Cura e barreira de teste.',
    quote: 'Proteção!',
    barrierAmount: 20,
  };
  const woundedSailor = { ...sailor, hp: 50 };
  const healForecast = buildCombatForecast(
    { attackerId: stella.id, targetId: sailor.id, kind: 'skill', skill: healSkill },
    [woundedSailor, stella, fiend1],
    TOKYO_BATTLE_MAP
  );
  assert.ok(healForecast);
  assert.equal(healForecast.actionKind, 'heal');
  assert.ok(healForecast.healPreview);
  assert.ok(healForecast.healPreview.healAmount > 0);
  assert.ok(healForecast.healPreview.barrierAmount > 0);
  assert.ok(healForecast.healPreview.projectedHp > 50);
});

test('computeTurnOrderEntries sorts ready active units, then opposing units, then acted units by SPD', () => {
  const sailor = { ...createSailorMoonUnit(2, 3), spd: 14, hasActed: false };
  const stella = { ...createFairyStellaUnit(2, 1), spd: 18, hasActed: true };
  const fiendFast = { ...createShadowFiendUnit(1, 7, 1), spd: 16 };
  const fiendSlow = { ...createShadowFiendUnit(2, 8, 3), spd: 9 };
  const order = computeTurnOrderEntries(
    [sailor, stella, fiendSlow, fiendFast],
    'player'
  );
  assert.deepEqual(
    order.map((e) => e.unitId),
    [sailor.id, fiendFast.id, fiendSlow.id, stella.id]
  );
});

test('scaleEnemyDelay accelerates enemy turn pauses when speed is 2x', () => {
  assert.equal(scaleEnemyDelay(550, 1), 550);
  assert.ok(scaleEnemyDelay(550, 2) < 300);
  assert.ok(scaleEnemyDelay(100, 2) >= 80);
});

test('resolveSingleTargetStrike disables combo bonus, handles barrier absorption, and awards coins cleanly', () => {
  const sailor = createSailorMoonUnit(3, 3);
  const stella = createFairyStellaUnit(2, 3); // adjacent to Sailor Moon (must NOT trigger combo)
  const fiend = { ...createShadowFiendUnit(1, 4, 3), hp: 5, barrierHp: 4 };
  const units = [sailor, stella, fiend];

  const result = resolveSingleTargetStrike(
    units,
    sailor,
    fiend,
    'melee',
    TOKYO_BATTLE_MAP,
    undefined,
    () => 0.99
  );
  assert.equal(result.comboAllyUsed, null);
  assert.equal(result.defeatedCount, 1);
  assert.equal(result.coinsGained, 15);
  assert.ok(!result.popups.some((p) => p.text.startsWith('COMBO +')));
  assert.equal(result.nextUnits.find((u) => u.id === sailor.id)?.hasActed, true);
  assert.equal(result.nextUnits.find((u) => u.id === fiend.id)?.hp, 0);
});

test('resolveAoeStrike and resolveHealAction handle multi-target damage and barrier healing', () => {
  const galaxia = createGalaxiaUnit();
  const enemies = createPrologueBattleEnemies();
  const aoeSkill = galaxia.skills[3]; // Colapso da Esfera Galáctica
  const aoeRes = resolveAoeStrike(
    [galaxia, ...enemies],
    galaxia,
    { x: 9, y: 7 },
    aoeSkill,
    GOLDEN_HALL_MAP,
    '#FACC15',
    () => 0.99
  );
  assert.ok(aoeRes.totalDamage > 0);
  assert.equal(
    aoeRes.nextUnits.find((u) => u.id === galaxia.id)?.mp,
    galaxia.mp - aoeSkill.mpCost
  );

  const stella = createFairyStellaUnit(2, 1);
  const mercury = createSailorMercuryUnit(2, 0);
  const sailor = { ...createSailorMoonUnit(2, 2), hp: 40 };
  const healRes = resolveHealAction(
    [mercury, sailor],
    mercury,
    sailor,
    { ...mercury.skills[2], barrierAmount: 20 },
    TOKYO_BATTLE_MAP,
    () => 0.5
  );
  const healedSailor = healRes.nextUnits.find((u) => u.id === sailor.id)!;
  assert.ok(healedSailor.hp > 40);
  assert.ok((healedSailor.barrierHp ?? 0) > 0);
  assert.ok(healedSailor.statusEffects?.some((s) => s.id === 'water_barrier'));

  const fiend = createShadowFiendUnit(1, 3, 1);
  const flashRes = resolveSingleTargetStrike(
    [stella, fiend],
    stella,
    fiend,
    'skill',
    TOKYO_BATTLE_MAP,
    stella.skills[0],
    () => 0.1
  );
  const blindedFiend = flashRes.nextUnits.find((u) => u.id === fiend.id)!;
  assert.ok(blindedFiend.statusEffects?.some((s) => s.id === 'blind'));
});

test('disableRewards suppresses coins, XP, and reward popups for tutorial single-target and AoE strikes', () => {
  const galaxia = createGalaxiaUnit();
  const [icy, ...rest] = createPrologueBattleEnemies();
  const weakenedIcy = { ...icy, x: galaxia.x + 1, y: galaxia.y, hp: 1, barrierHp: 0 };

  const singleRes = resolveSingleTargetStrike(
    [galaxia, weakenedIcy, ...rest],
    galaxia,
    weakenedIcy,
    'melee',
    GOLDEN_HALL_MAP,
    undefined,
    () => 0.99,
    { disableRewards: true }
  );
  assert.equal(singleRes.defeatedCount, 1);
  assert.equal(singleRes.coinsGained, 0);
  assert.equal(singleRes.xpGained, 0);
  assert.ok(!singleRes.popups.some((p) => p.text.includes('XP') || p.text.includes('Moedas')));

  const aoeSkill = galaxia.skills[3];
  const weakenedCluster = createPrologueBattleEnemies().map((enemy) => ({
    ...enemy,
    hp: 1,
    barrierHp: 0,
  }));
  const aoeRes = resolveAoeStrike(
    [galaxia, ...weakenedCluster],
    galaxia,
    { x: weakenedCluster[0].x, y: weakenedCluster[0].y },
    aoeSkill,
    GOLDEN_HALL_MAP,
    '#FACC15',
    () => 0.99,
    { disableRewards: true }
  );
  assert.ok(aoeRes.defeatedCount >= 1);
  assert.equal(aoeRes.coinsGained, 0);
  assert.equal(aoeRes.xpGained, 0);
  assert.ok(!aoeRes.popups.some((p) => p.text.includes('XP') || p.text.includes('Moedas')));
});

test('formatSkillRangeHint accurately labels melee, single-target, self-buff, and every AoE shape', () => {
  assert.equal(
    formatSkillRangeHint({ minRange: 1, maxRange: 1 }),
    'Alc 1 · Corpo a corpo'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 1, maxRange: 3 }),
    'Alc 1–3 · Alvo único'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 0, maxRange: 0, isSelfBuff: true }),
    'Alvo: Própria'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 1, maxRange: 3, aoeShape: 'cross', aoeRadius: 1 }),
    'Alc 1–3 · Cruz'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 1, maxRange: 3, aoeShape: 'line', aoeLength: 3 }),
    'Alc 1–3 · Linha 3'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 1, maxRange: 3, aoeShape: 'ring', aoeRadius: 1 }),
    'Alc 1–3 · Anel'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 1, maxRange: 2, aoeShape: 'cone' }),
    'Alc 1–2 · Cone'
  );
  assert.equal(
    formatSkillRangeHint({ minRange: 2, maxRange: 4, aoeRadius: 1 }),
    'Alc 2–4 · Área 3×3'
  );
});

