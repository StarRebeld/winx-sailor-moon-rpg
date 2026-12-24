import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTER_ASSETS, TRANSFORM_ASSETS } from '../config/assetRegistry';
import {
  createSailorJupiterUnit,
  createShadowFiendUnit,
  JUUBAN_TELHADO_MAP,
} from './scenarios';
import {
  computeSkillAoeTiles,
  getEffectiveStats,
  calculateSkillDamage,
} from './tacticalLogic';
import {
  buildCombatForecast,
  computeCritChancePct,
  getHitChancePct,
  resolveHealAction,
  resolveSingleTargetStrike,
} from './tacticalCombat';
import {
  createDefaultHeroProgress,
  HERO_DISPLAY_NAMES,
  templateToHeroId,
} from './progression';
import { normalizeSavedGameState } from './saveAndNpc';
import { getCutInAccentColor } from './appHelpers';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');

test('All 3 attached Sailor Jupiter assets exist on disk and are registered', () => {
  const urls = [
    CHARACTER_ASSETS.sailor_jupiter.spriteBundle?.sheet1Url,
    CHARACTER_ASSETS.sailor_jupiter.portraitGridUrl,
    TRANSFORM_ASSETS.sailor_jupiter_transform,
  ];
  for (const url of urls) {
    assert.ok(url, 'Asset URL must be defined');
    const diskPath = path.join(PUBLIC_ROOT, url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing asset on disk: ${diskPath}`);
  }
  assert.equal(templateToHeroId('sailor_jupiter'), 'makoto');
  assert.equal(templateToHeroId('makoto_civil'), 'makoto');
  assert.equal(HERO_DISPLAY_NAMES.makoto, 'Makoto / Sailor Júpiter');
  assert.equal(getCutInAccentColor('sailor_jupiter'), '#4ADE80');
  assert.ok('makoto' in createDefaultHeroProgress());
});

test('Sailor Jupiter has exact Lv. 1 stats, Golpe de Judô +15% crit, and 4 barrier-free skills', () => {
  const jup = createSailorJupiterUnit(2, 4);
  assert.equal(jup.hp, 120);
  assert.equal(jup.maxHp, 120);
  assert.equal(jup.mp, 60);
  assert.equal(jup.maxMp, 60);
  assert.equal(jup.atk, 20);
  assert.equal(jup.mag, 18);
  assert.equal(jup.def, 14);
  assert.equal(jup.res, 11);
  assert.equal(jup.spd, 14);
  assert.equal(jup.mov, 4);
  assert.equal(jup.basicAttackName, 'Golpe de Judô');
  assert.equal(jup.basicAttackCritBonusPct, 15);
  assert.equal(jup.skills.length, 4);

  // Only the 4th supreme skill may trigger Cut-In
  assert.equal(jup.skills[0].isSupreme, false);
  assert.equal(jup.skills[1].isSupreme, false);
  assert.equal(jup.skills[2].isSupreme, false);
  assert.equal(jup.skills[3].isSupreme, true);

  // Zero generic barriers in her kit
  for (const sk of jup.skills) {
    assert.equal(sk.barrierAmount ?? 0, 0, `${sk.name} must not grant a barrier`);
  }

  const enemy = createShadowFiendUnit(1, 3, 4);
  const critWithJup = computeCritChancePct(jup, enemy, 'melee');
  const critBaseline = computeCritChancePct(
    { ...jup, basicAttackCritBonusPct: 0 },
    enemy,
    'melee'
  );
  assert.equal(critWithJup - critBaseline, 15);
});

test('Ciclone de Pétalas cone AoE (3 tiles), Carga Estática overcharged, Punho Relâmpago, and Trovão Supremo cross AoE', () => {
  const jup = createSailorJupiterUnit(2, 4);
  const coneSkill = jup.skills[0];
  assert.equal(coneSkill.mpCost, 15);
  assert.equal(coneSkill.aoeShape, 'cone');
  const coneTiles = computeSkillAoeTiles({ x: 2, y: 4 }, { x: 3, y: 4 }, coneSkill, JUUBAN_TELHADO_MAP);
  assert.equal(coneTiles.length, 3);
  assert.deepEqual(
    coneTiles.map((t) => `${t.x},${t.y}`).sort(),
    ['3,3', '3,4', '3,5']
  );

  // Blind miss chance check
  const blinded = {
    ...jup,
    statusEffects: [{ id: 'blind' as const, label: 'Cegueira', kind: 'debuff' as const, turnsRemaining: 2 }],
  };
  assert.equal(getHitChancePct(blinded, 'melee'), 40);
  const enemy = createShadowFiendUnit(1, 3, 4);
  const missRes = resolveSingleTargetStrike(
    [blinded, enemy],
    blinded,
    enemy,
    'melee',
    JUUBAN_TELHADO_MAP,
    undefined,
    () => 0.85
  );
  assert.equal(missRes.totalDamage, 0);
  assert.ok(missRes.popups.some((p) => p.text === 'ERROU!'));

  // Carga Estática self-buff (+35% ATK/MAG & +1 MOV, 0 barrier, consumed after attack)
  const chargeSkill = jup.skills[1];
  assert.equal(chargeSkill.mpCost, 20);
  assert.equal(chargeSkill.isSelfBuff, true);
  const buffRes = resolveHealAction([jup, enemy], jup, jup, chargeSkill, JUUBAN_TELHADO_MAP, () => 0);
  const chargedJup = buffRes.nextUnits.find((u) => u.id === jup.id)!;
  assert.equal(chargedJup.barrierHp ?? 0, 0);
  assert.ok(chargedJup.statusEffects?.some((s) => s.id === 'overcharged'));
  const effCharged = getEffectiveStats(chargedJup);
  assert.equal(effCharged.mov, jup.mov + 1);
  assert.equal(effCharged.atk, Math.round(jup.atk * 1.35));
  assert.equal(effCharged.mag, Math.round(jup.mag * 1.35));

  // Punho Relâmpago hybrid damage + knockback 2 + paralysis -> stunned
  const punchSkill = jup.skills[2];
  assert.equal(punchSkill.mpCost, 25);
  assert.equal(punchSkill.hybridScale, true);
  assert.equal(punchSkill.knockbackTiles, 2);
  assert.equal(punchSkill.statusEffect?.chance, 0.7);
  const dmgBefore = calculateSkillDamage(jup, enemy, punchSkill, JUUBAN_TELHADO_MAP);
  const dmgCharged = calculateSkillDamage(chargedJup, enemy, punchSkill, JUUBAN_TELHADO_MAP);
  assert.ok(dmgCharged.amount > dmgBefore.amount);

  const strikeRes = resolveSingleTargetStrike(
    [chargedJup, { ...enemy, hp: 200, maxHp: 200 }],
    chargedJup,
    { ...enemy, hp: 200, maxHp: 200 },
    'skill',
    JUUBAN_TELHADO_MAP,
    punchSkill,
    () => 0.1
  );
  const afterJup = strikeRes.nextUnits.find((u) => u.id === jup.id)!;
  const afterEnemy = strikeRes.nextUnits.find((u) => u.id === enemy.id)!;
  assert.equal(
    afterJup.statusEffects?.some((s) => s.id === 'overcharged'),
    false,
    'Overcharged must be consumed after the boosted offensive hit'
  );
  assert.equal(afterEnemy.x, 5, 'Enemy should be knocked back 2 tiles from x=3 to x=5');
  assert.equal(afterEnemy.stunned, true, 'Paralyzed must mark target stunned so it skips next turn');
  assert.ok(afterEnemy.statusEffects?.some((s) => s.id === 'paralyzed'));

  // Forecast melee name uses Golpe de Judô
  const forecast = buildCombatForecast(
    { attackerId: jup.id, targetId: enemy.id, kind: 'melee' },
    [jup, enemy],
    JUUBAN_TELHADO_MAP
  );
  assert.equal(forecast?.actionName, 'Golpe de Judô');

  // Trovão Supremo 5-tile cross AoE
  const supSkill = jup.skills[3];
  assert.equal(supSkill.mpCost, 35);
  assert.equal(supSkill.aoeShape, 'cross');
  assert.equal(supSkill.isSupreme, true);
  assert.equal(supSkill.statusEffect?.chance, 0.5);
  const crossTiles = computeSkillAoeTiles({ x: 2, y: 4 }, { x: 7, y: 2 }, supSkill, JUUBAN_TELHADO_MAP);
  assert.equal(crossTiles.length, 5);
});

test('Saved game normalization preserves rooftop battle mode without breaking legacy saves', () => {
  const jup = createSailorJupiterUnit(2, 4);
  const normalized = normalizeSavedGameState({
    version: 3,
    savedAt: Date.now(),
    turnNumber: 3,
    phase: 'player',
    prologueCompleted: true,
    isRooftopBattle: true,
    mapId: 'escola_telhado_battle',
    units: [jup],
    metrics: { turns: 3, damageDealt: 100, skillsCast: 2, enemiesDefeated: 1 },
  });
  assert.ok(normalized);
  assert.equal(normalized.isRooftopBattle, true);
  assert.equal(normalized.mapId, 'escola_telhado_battle');
});
