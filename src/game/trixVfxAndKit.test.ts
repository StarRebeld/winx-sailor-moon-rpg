import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTILE_ASSETS } from '../config/assetRegistry';
import {
  computeBattlePoseFeedback,
  isSixFrameMagentaVfx,
  keyMagentaTrixPixel,
} from './combatVfxHelpers';
import { migrateLegacyTrixSkills, normalizeSavedGameState } from './saveAndNpc';
import {
  createGalaxiaUnit,
  createPrologueBattleEnemies,
  GOLDEN_HALL_MAP,
} from './scenarios';
import {
  getHitChancePct,
  resolveHealAction,
  resolveSingleTargetStrike,
} from './tacticalCombat';
import { getEffectiveStats } from './tacticalLogic';

const EXPECTED_TRIX_VFX = [
  // Darcy
  { templateId: 'darcy', id: 'darcy_olhar_hipnotico', renderMode: 'area_impact', mpCost: 15, isSupreme: false, castPose: 'cast' },
  { templateId: 'darcy', id: 'darcy_estilhacos_escuridao', renderMode: 'beam', mpCost: 20, isSupreme: false, castPose: 'cast' },
  { templateId: 'darcy', id: 'darcy_espelhos_ilusorios', renderMode: 'area_impact', mpCost: 25, isSupreme: false, castPose: 'shield' },
  { templateId: 'darcy', id: 'darcy_eclipse_trevas', renderMode: 'area_impact', mpCost: 35, isSupreme: true, castPose: 'cast' },
  // Icy
  { templateId: 'icy', id: 'icy_lanca_gelo', renderMode: 'beam', mpCost: 15, isSupreme: false, castPose: 'cast' },
  { templateId: 'icy', id: 'icy_prisao_glacial', renderMode: 'area_impact', mpCost: 20, isSupreme: false, castPose: 'cast' },
  { templateId: 'icy', id: 'icy_armadura_cristal', renderMode: 'area_impact', mpCost: 25, isSupreme: false, castPose: 'shield' },
  { templateId: 'icy', id: 'icy_nevasca_absoluta', renderMode: 'area_impact', mpCost: 35, isSupreme: true, castPose: 'cast' },
  // Stormy
  { templateId: 'stormy', id: 'stormy_raio_tempestuoso', renderMode: 'beam', mpCost: 15, isSupreme: false, castPose: 'cast', insetPx: 4 },
  { templateId: 'stormy', id: 'stormy_ciclone_eletrico', renderMode: 'area_impact', mpCost: 20, isSupreme: false, castPose: 'cast' },
  { templateId: 'stormy', id: 'stormy_carga_tempestade', renderMode: 'area_impact', mpCost: 25, isSupreme: false, castPose: 'shield' },
  { templateId: 'stormy', id: 'stormy_furia_furacao', renderMode: 'area_impact', mpCost: 35, isSupreme: true, castPose: 'cast' },
] as const;

test('All 12 Trix 3x2 VFX sheets are registered, unique, ~75ms/frame, exist on disk, and match skill curves', () => {
  const seenUrls = new Set<string>();
  const enemies = createPrologueBattleEnemies();
  const byTemplate = new Map(enemies.map((e) => [e.templateId, e]));

  for (const entry of EXPECTED_TRIX_VFX) {
    const slot = PROJECTILE_ASSETS[entry.id];
    assert.ok(slot, `Missing PROJECTILE_ASSETS entry for ${entry.id}`);
    assert.ok(slot.processedEffectUrl, `Missing processedEffectUrl for ${entry.id}`);
    assert.equal(seenUrls.has(slot.processedEffectUrl), false, `Duplicate VFX URL on ${entry.id}`);
    seenUrls.add(slot.processedEffectUrl);
    assert.equal(slot.frames, 6);
    assert.equal(slot.cols, 3);
    assert.equal(slot.rows, 2);
    assert.equal(slot.chromaKey, 'magenta_trix');
    assert.equal(slot.renderMode, entry.renderMode);
    assert.equal(slot.smooth, true);
    assert.equal(isSixFrameMagentaVfx(slot.chromaKey, slot.frames), true);

    if ('insetPx' in entry) {
      assert.equal(slot.insetPx, entry.insetPx, `${entry.id} should crop cell divider lines via insetPx`);
    }

    const msPerFrame = 1000 / slot.fps;
    assert.ok(
      msPerFrame >= 70 && msPerFrame <= 80,
      `${entry.id} frame timing (${msPerFrame}ms) should be ~75ms`
    );

    const diskPath = path.join(process.cwd(), 'public', slot.processedEffectUrl);
    assert.ok(fs.existsSync(diskPath), `VFX asset missing on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `VFX asset unexpectedly small: ${diskPath}`);

    const unit = byTemplate.get(entry.templateId);
    assert.ok(unit, `Missing Trix unit ${entry.templateId}`);
    const skill = unit.skills.find((s) => s.id === entry.id);
    assert.ok(skill, `Missing ${entry.templateId} skill ${entry.id}`);
    assert.equal(skill.mpCost, entry.mpCost);
    assert.equal(skill.isSupreme, entry.isSupreme);
    assert.equal(skill.projectileId, entry.id);
    assert.equal(skill.castPose, entry.castPose);

    if (entry.castPose === 'shield') {
      assert.equal(skill.minRange, 0, `${entry.id} support minRange should be 0`);
      assert.equal(skill.maxRange, 2, `${entry.id} support maxRange should be 2`);
      assert.equal(skill.type, 'heal');
    }
    if (entry.isSupreme) {
      assert.equal(skill.type, 'aoe');
      assert.equal(skill.aoeShape, 'square');
      assert.equal(skill.aoeRadius, 1);
    }
  }
});

test('keyMagentaTrixPixel removes #FF00FF chroma background while preserving shadows, ice, indigo, gold, and white cores', () => {
  // Pure magenta and slight compression drift
  assert.equal(keyMagentaTrixPixel(255, 0, 255, 255).a, 0);
  assert.equal(keyMagentaTrixPixel(248, 12, 245, 255).a, 0);

  const protectedColors: Array<[number, number, number]> = [
    [15, 18, 28],    // obsidian shadow
    [52, 54, 60],    // dark charcoal
    [30, 27, 75],    // deep indigo
    [49, 46, 129],   // eclipse indigo
    [56, 189, 248],  // glacial cyan
    [147, 197, 253], // ice mist
    [253, 224, 71],  // lightning gold
    [255, 255, 255], // white lightning core
  ];

  for (const [r, g, b] of protectedColors) {
    assert.deepEqual(
      keyMagentaTrixPixel(r, g, b, 255),
      { r, g, b, a: 255 },
      `Trix color (${r},${g},${b}) must stay opaque`
    );
  }
});

test('migrateLegacyTrixSkills and normalizeSavedGameState upgrade legacy Icy, Darcy, and Stormy kits preserving stats', () => {
  const enemies = createPrologueBattleEnemies();
  const baseIcy = enemies.find((e) => e.templateId === 'icy')!;
  const baseDarcy = enemies.find((e) => e.templateId === 'darcy')!;
  const baseStormy = enemies.find((e) => e.templateId === 'stormy')!;

  const legacyIcy = {
    ...baseIcy,
    hp: 61,
    mp: 33,
    level: 3,
    xp: 45,
    barrierHp: 12,
    x: 4,
    y: 2,
    skills: [
      { ...baseIcy.skills[0], id: 'icy_estilhaco_glacial', projectileId: 'icy_estilhaco_glacial' },
    ],
  };

  const legacyDarcy = {
    ...baseDarcy,
    hp: 58,
    mp: 27,
    level: 4,
    xp: 12,
    barrierHp: 8,
    x: 5,
    y: 3,
    skills: [
      { ...baseDarcy.skills[3], id: 'darcy_eclipse_trevas', mpCost: 50, type: 'damage' as const },
    ],
  };

  const legacyStormy = {
    ...baseStormy,
    hp: 64,
    mp: 40,
    level: 3,
    xp: 77,
    x: 6,
    y: 2,
    skills: [
      { ...baseStormy.skills[0], id: 'stormy_descarga_eletrica', projectileId: 'stormy_descarga_eletrica' },
    ],
  };

  const migIcy = migrateLegacyTrixSkills(legacyIcy);
  const migDarcy = migrateLegacyTrixSkills(legacyDarcy);
  const migStormy = migrateLegacyTrixSkills(legacyStormy);

  assert.deepEqual(migIcy.skills.map((s) => s.id), [
    'icy_lanca_gelo',
    'icy_prisao_glacial',
    'icy_armadura_cristal',
    'icy_nevasca_absoluta',
  ]);
  assert.deepEqual(migDarcy.skills.map((s) => s.id), [
    'darcy_olhar_hipnotico',
    'darcy_estilhacos_escuridao',
    'darcy_espelhos_ilusorios',
    'darcy_eclipse_trevas',
  ]);
  assert.equal(migDarcy.skills[3].mpCost, 35);
  assert.equal(migDarcy.skills[3].type, 'aoe');
  assert.deepEqual(migStormy.skills.map((s) => s.id), [
    'stormy_raio_tempestuoso',
    'stormy_ciclone_eletrico',
    'stormy_carga_tempestade',
    'stormy_furia_furacao',
  ]);

  assert.equal(migIcy.hp, 61);
  assert.equal(migIcy.mp, 33);
  assert.equal(migIcy.level, 3);
  assert.equal(migIcy.xp, 45);
  assert.equal(migIcy.barrierHp, 12);
  assert.equal(migIcy.x, 4);
  assert.equal(migIcy.y, 2);

  const normalized = normalizeSavedGameState({
    version: 2,
    savedAt: Date.now(),
    turnNumber: 3,
    phase: 'enemy',
    prologueCompleted: false,
    isPrologueBattle: true,
    mapId: 'salao_dourado',
    units: [legacyIcy, legacyDarcy, legacyStormy],
    metrics: { turns: 3, damageDealt: 20, skillsCast: 2, enemiesDefeated: 0 },
  });

  assert.ok(normalized);
  assert.equal(normalized.units[0].skills[0].id, 'icy_lanca_gelo');
  assert.equal(normalized.units[1].skills[3].mpCost, 35);
  assert.equal(normalized.units[2].skills[0].id, 'stormy_raio_tempestuoso');
  assert.equal(normalized.units[1].hp, 58);
  assert.equal(normalized.units[2].xp, 77);
});

test('Darcy hypnosis and mirror_evasion adjust hit chance, MAG, RES, and EVADIU popup', () => {
  const enemies = createPrologueBattleEnemies();
  const darcy = { ...enemies.find((e) => e.templateId === 'darcy')!, x: 5, y: 4 };
  const target = { ...createGalaxiaUnit(), x: 6, y: 4, hp: 120, maxHp: 120 };

  const baseHit = getHitChancePct(darcy, 'skill', darcy.skills[0], target);

  // Olhar Hipnótico applies hypnosis
  const hypnoRes = resolveSingleTargetStrike(
    [darcy, target],
    darcy,
    target,
    'skill',
    GOLDEN_HALL_MAP,
    darcy.skills[0],
    () => 0.1
  );
  const hypnotized = hypnoRes.nextUnits.find((u) => u.id === target.id)!;
  assert.ok(hypnotized.statusEffects?.some((s) => s.id === 'hypnosis' && s.turnsRemaining === 2));
  assert.equal(getEffectiveStats(hypnotized).mag, Math.round(target.mag * 0.75));
  assert.equal(
    getHitChancePct(hypnotized, 'skill', target.skills[0], darcy),
    Math.max(5, getHitChancePct(target, 'skill', target.skills[0], darcy) - 30)
  );

  // Espelhos Ilusórios applies mirror_evasion (+25% evasion, +6 RES)
  const mirrorRes = resolveHealAction(
    [darcy, target],
    darcy,
    darcy,
    darcy.skills[2],
    GOLDEN_HALL_MAP,
    () => 0.5
  );
  const mirroredDarcy = mirrorRes.nextUnits.find((u) => u.id === darcy.id)!;
  assert.ok(mirroredDarcy.statusEffects?.some((s) => s.id === 'mirror_evasion' && s.turnsRemaining === 2));
  assert.equal(getEffectiveStats(mirroredDarcy).res, darcy.res + 6);
  assert.equal(
    getHitChancePct(target, 'skill', target.skills[0], mirroredDarcy),
    Math.max(5, getHitChancePct(target, 'skill', target.skills[0], darcy) - 25)
  );
  assert.equal(baseHit >= 5 && baseHit <= 100, true);

  // Roll of 0.99 guarantees a miss against mirror_evasion target and emits EVADIU!
  const missRes = resolveSingleTargetStrike(
    [mirroredDarcy, target],
    target,
    mirroredDarcy,
    'skill',
    GOLDEN_HALL_MAP,
    target.skills[0],
    () => 0.99
  );
  assert.equal(missRes.totalDamage, 0);
  assert.ok(missRes.popups.some((p) => p.text === 'EVADIU!'));
});

test('Icy Prisão Glacial freezes target and Armadura de Cristal grants barrier + DEF/RES', () => {
  const enemies = createPrologueBattleEnemies();
  const icy = { ...enemies.find((e) => e.templateId === 'icy')!, x: 5, y: 4 };
  const target = { ...createGalaxiaUnit(), x: 6, y: 4, hp: 120, maxHp: 120 };

  const freezeRes = resolveSingleTargetStrike(
    [icy, target],
    icy,
    target,
    'skill',
    GOLDEN_HALL_MAP,
    icy.skills[1],
    () => 0.1
  );
  const frozen = freezeRes.nextUnits.find((u) => u.id === target.id)!;
  assert.equal(frozen.stunned, true);
  assert.ok(frozen.statusEffects?.some((s) => s.id === 'freeze' && s.turnsRemaining === 1));

  const armorRes = resolveHealAction(
    [icy, target],
    icy,
    icy,
    icy.skills[2],
    GOLDEN_HALL_MAP,
    () => 0.5
  );
  const armored = armorRes.nextUnits.find((u) => u.id === icy.id)!;
  assert.equal(armored.barrierHp, 20);
  assert.equal(getEffectiveStats(armored).def, icy.def + 5);
  assert.equal(getEffectiveStats(armored).res, icy.res + 5);
  assert.ok(armorRes.popups.some((p) => p.text === 'ESCUDO +20'));
});

test('Stormy skills apply paralysis, 1-tile knockback, and storm_charge SPD/MAG buff', () => {
  const enemies = createPrologueBattleEnemies();
  const stormy = { ...enemies.find((e) => e.templateId === 'stormy')!, x: 4, y: 4 };
  const target = { ...createGalaxiaUnit(), x: 5, y: 4, hp: 120, maxHp: 120 };

  // Raio Tempestuoso -> paralyzed
  const boltRes = resolveSingleTargetStrike(
    [stormy, target],
    stormy,
    target,
    'skill',
    GOLDEN_HALL_MAP,
    stormy.skills[0],
    () => 0.1
  );
  const shocked = boltRes.nextUnits.find((u) => u.id === target.id)!;
  assert.equal(shocked.stunned, true);
  assert.ok(shocked.statusEffects?.some((s) => s.id === 'paralyzed' && s.turnsRemaining === 1));

  // Ciclone Elétrico -> knockbackTiles: 1
  const cycloneSkill = stormy.skills[1];
  assert.equal(cycloneSkill.knockbackTiles, 1);
  const cycloneRes = resolveSingleTargetStrike(
    [stormy, target],
    stormy,
    target,
    'skill',
    GOLDEN_HALL_MAP,
    cycloneSkill,
    () => 0.1
  );
  const knocked = cycloneRes.nextUnits.find((u) => u.id === target.id)!;
  assert.equal(knocked.x, target.x + 1);
  assert.equal(knocked.y, target.y);

  // Carga de Tempestade -> +4 SPD, +25% MAG
  const chargeRes = resolveHealAction(
    [stormy, target],
    stormy,
    stormy,
    stormy.skills[2],
    GOLDEN_HALL_MAP,
    () => 0.5
  );
  const charged = chargeRes.nextUnits.find((u) => u.id === stormy.id)!;
  assert.ok(charged.statusEffects?.some((s) => s.id === 'storm_charge' && s.turnsRemaining === 2));
  assert.equal(getEffectiveStats(charged).spd, stormy.spd + 4);
  assert.equal(getEffectiveStats(charged).mag, Math.round(stormy.mag * 1.25));
});

test('Darcy, Icy, and Stormy cast pose triggers 12px lunge and strong cheer support pulse', () => {
  for (const id of ['darcy', 'icy', 'stormy'] as const) {
    const rightFx = computeBattlePoseFeedback('cast', 'right', 0.2, false, id);
    const leftFx = computeBattlePoseFeedback('cast', 'left', 0.2, false, id);
    assert.equal(Math.round(rightFx.offsetX), 12, `${id} right lunge should be 12px`);
    assert.equal(Math.round(leftFx.offsetX), -12, `${id} left lunge should be -12px`);
    assert.ok(rightFx.pulseAlpha > 0.2, `${id} cast should pulse aura`);

    const supportPeakFx = computeBattlePoseFeedback('cheer', 'right', 0.1, false, id);
    assert.ok(supportPeakFx.pulseAlpha >= 0.45, `${id} cheer support pose should pulse strongly`);
  }
});
