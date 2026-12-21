import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTILE_ASSETS } from '../config/assetRegistry';
import {
  computeBattlePoseFeedback,
  isSixFrameMagentaVfx,
  keyMagentaCosmicPixel,
} from './combatVfxHelpers';
import { migrateLegacyGalaxiaSkills, normalizeSavedGameState } from './saveAndNpc';
import { createGalaxiaUnit, GOLDEN_HALL_MAP, createPrologueBattleEnemies } from './scenarios';
import { resolveHealAction, resolveSingleTargetStrike } from './tacticalCombat';
import { getEffectiveStats } from './tacticalLogic';

const EXPECTED_GALATICA_VFX = [
  { id: 'galatica_orbe_estelar', renderMode: 'beam', mpCost: 15, isSupreme: false, castPose: 'cast' },
  { id: 'galatica_corrente_nebulas', renderMode: 'area_impact', mpCost: 20, isSupreme: false, castPose: 'cast' },
  { id: 'galatica_egide_galaxia', renderMode: 'area_impact', mpCost: 25, isSupreme: false, castPose: 'shield' },
  { id: 'galatica_suprema_esfera', renderMode: 'area_impact', mpCost: 35, isSupreme: true, castPose: 'cast' },
] as const;

test('All 4 Galática 3x2 cosmic VFX sheets are registered, unique, ~75ms/frame, and exist on disk', () => {
  const seenUrls = new Set<string>();
  const galaxia = createGalaxiaUnit();

  for (const entry of EXPECTED_GALATICA_VFX) {
    const slot = PROJECTILE_ASSETS[entry.id];
    assert.ok(slot, `Missing PROJECTILE_ASSETS entry for ${entry.id}`);
    assert.ok(slot.processedEffectUrl, `Missing processedEffectUrl for ${entry.id}`);
    assert.equal(seenUrls.has(slot.processedEffectUrl), false, `Duplicate VFX URL on ${entry.id}`);
    seenUrls.add(slot.processedEffectUrl);
    assert.equal(slot.frames, 6);
    assert.equal(slot.cols, 3);
    assert.equal(slot.rows, 2);
    assert.equal(slot.chromaKey, 'magenta_cosmic');
    assert.equal(slot.renderMode, entry.renderMode);
    assert.equal(slot.smooth, true);
    assert.equal(isSixFrameMagentaVfx(slot.chromaKey, slot.frames), true);

    const msPerFrame = 1000 / slot.fps;
    assert.ok(
      msPerFrame >= 70 && msPerFrame <= 80,
      `${entry.id} frame timing (${msPerFrame}ms) should be ~75ms`
    );

    const diskPath = path.join(process.cwd(), 'public', slot.processedEffectUrl);
    assert.ok(fs.existsSync(diskPath), `VFX asset missing on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `VFX asset unexpectedly small: ${diskPath}`);

    const skill = galaxia.skills.find((s) => s.id === entry.id);
    assert.ok(skill, `Missing Galática skill ${entry.id}`);
    assert.equal(skill.mpCost, entry.mpCost);
    assert.equal(skill.isSupreme, entry.isSupreme);
    assert.equal(skill.projectileId, entry.id);
    assert.equal(skill.castPose, entry.castPose);
  }

  assert.equal(galaxia.skills[1].statusEffect?.id, 'cosmic_slow');
  assert.equal(galaxia.skills[2].aoeTargetAllies, true);
  assert.equal(galaxia.skills[2].aoeRadius, 1);
  assert.equal(galaxia.skills[2].statusEffect?.id, 'cosmic_aegis');
  assert.equal(galaxia.skills[3].type, 'aoe');
  assert.equal(galaxia.skills[3].aoeShape, 'square');
  assert.equal(galaxia.skills[3].aoeRadius, 1);
});

test('Cosmic magenta chroma-key removes #FF00FF while preserving sapphire/indigo/cyan/gold/white stars', () => {
  // Pure magenta background and mild JPEG drift
  assert.equal(keyMagentaCosmicPixel(255, 0, 255, 255).a, 0);
  assert.equal(keyMagentaCosmicPixel(248, 12, 246, 255).a, 0);

  // Cool cosmic sapphire, deep indigo nebula, cyan, gold, and white stars stay crisp & opaque
  const protectedColors: Array<[number, number, number]> = [
    [30, 27, 75],    // #1E1B4B deep indigo
    [79, 70, 229],   // #4F46E5 nebula indigo-violet
    [96, 165, 250],  // #60A5FA celestial sapphire
    [56, 189, 248],  // #38BDF8 cyan trail
    [255, 215, 0],   // #FFD700 cosmic gold
    [254, 240, 138], // #FEF08A pale star gold
    [255, 255, 255], // white star core
  ];
  for (const [r, g, b] of protectedColors) {
    assert.deepEqual(
      keyMagentaCosmicPixel(r, g, b, 255),
      { r, g, b, a: 255 },
      `Cosmic color (${r},${g},${b}) must stay opaque`
    );
  }
});

test('Legacy localStorage saves automatically migrate Galática skills while preserving stats, HP/MP, and position', () => {
  const baseGalaxia = createGalaxiaUnit();
  const legacyGalaxia = {
    ...baseGalaxia,
    hp: 72,
    mp: 48,
    level: 5,
    xp: 88,
    barrierHp: 10,
    x: 7,
    y: 5,
    skills: [
      { ...baseGalaxia.skills[0], id: 'galaxia_feixe_estelar', name: 'Feixe Estelar', projectileId: 'galaxia_feixe_estelar' },
      { ...baseGalaxia.skills[1], id: 'galaxia_esfera_cosmica', name: 'Esfera Cósmica', projectileId: 'galaxia_esfera_cosmica' },
      { ...baseGalaxia.skills[2], id: 'galaxia_chuva_meteoros', name: 'Chuva de Meteoros', projectileId: 'galaxia_chuva_meteoros' },
      { ...baseGalaxia.skills[3], id: 'galaxia_supernova', name: 'Supernova Galáctica', projectileId: 'galaxia_supernova' },
    ],
  };

  const direct = migrateLegacyGalaxiaSkills(legacyGalaxia);
  assert.deepEqual(
    direct.skills.map((s) => s.id),
    [
      'galatica_orbe_estelar',
      'galatica_corrente_nebulas',
      'galatica_egide_galaxia',
      'galatica_suprema_esfera',
    ]
  );
  assert.equal(direct.hp, 72);
  assert.equal(direct.mp, 48);
  assert.equal(direct.level, 5);
  assert.equal(direct.xp, 88);
  assert.equal(direct.x, 7);
  assert.equal(direct.y, 5);
  assert.equal(direct.barrierHp, 10);

  const normalized = normalizeSavedGameState({
    version: 2,
    savedAt: Date.now(),
    turnNumber: 2,
    phase: 'player',
    prologueCompleted: false,
    isPrologueBattle: true,
    mapId: 'salao_dourado',
    units: [legacyGalaxia],
    metrics: { turns: 2, damageDealt: 30, skillsCast: 1, enemiesDefeated: 0 },
  });
  assert.ok(normalized);
  assert.deepEqual(
    normalized.units[0].skills.map((s) => s.id),
    [
      'galatica_orbe_estelar',
      'galatica_corrente_nebulas',
      'galatica_egide_galaxia',
      'galatica_suprema_esfera',
    ]
  );
  assert.equal(normalized.units[0].hp, 72);
  assert.equal(normalized.units[0].mp, 48);
});

test('Corrente de Nébulas applies Lentidão Cósmica (-MOV/-SPD) and Égide da Galáxia shields Galática + adjacent allies', () => {
  const galaxia = createGalaxiaUnit();
  const adjacentAlly = { ...createGalaxiaUnit(), id: 'ally_adj', x: galaxia.x + 1, y: galaxia.y };
  const farAlly = { ...createGalaxiaUnit(), id: 'ally_far', x: galaxia.x + 3, y: galaxia.y };
  const icy = { ...createPrologueBattleEnemies()[0], hp: 120, maxHp: 120 };

  const nebulaRes = resolveSingleTargetStrike(
    [galaxia, icy],
    galaxia,
    icy,
    'skill',
    GOLDEN_HALL_MAP,
    galaxia.skills[1],
    () => 0.1
  );
  const slowedIcy = nebulaRes.nextUnits.find((u) => u.id === icy.id)!;
  assert.ok(slowedIcy.statusEffects?.some((st) => st.id === 'cosmic_slow' && st.turnsRemaining === 2));
  const slowedStats = getEffectiveStats(slowedIcy);
  assert.equal(slowedStats.mov, Math.max(1, icy.mov - 1));
  assert.equal(slowedStats.spd, Math.max(1, icy.spd - 4));

  const aegisRes = resolveHealAction(
    [galaxia, adjacentAlly, farAlly],
    galaxia,
    galaxia,
    galaxia.skills[2],
    GOLDEN_HALL_MAP,
    () => 0.5
  );
  const shieldedGalaxia = aegisRes.nextUnits.find((u) => u.id === galaxia.id)!;
  const shieldedAdj = aegisRes.nextUnits.find((u) => u.id === adjacentAlly.id)!;
  const untouchedFar = aegisRes.nextUnits.find((u) => u.id === farAlly.id)!;

  assert.equal(shieldedGalaxia.barrierHp, 22);
  assert.equal(shieldedAdj.barrierHp, 22);
  assert.equal(untouchedFar.barrierHp ?? 0, 0);
  assert.equal(getEffectiveStats(shieldedGalaxia).res, galaxia.res + 6);
  assert.equal(getEffectiveStats(shieldedAdj).res, adjacentAlly.res + 6);
  assert.equal(getEffectiveStats(untouchedFar).res, farAlly.res);
});

test('Galática cast pose applies 12px directional lunge and support pose pulses constellation gold', () => {
  const rightFx = computeBattlePoseFeedback('cast', 'right', 0.2, false, 'galaxia');
  const leftFx = computeBattlePoseFeedback('cast', 'left', 0.2, false, 'galaxia');
  assert.equal(Math.round(rightFx.offsetX), 12);
  assert.equal(Math.round(leftFx.offsetX), -12);
  assert.ok(rightFx.pulseAlpha > 0.2);

  const supportPeakFx = computeBattlePoseFeedback('cheer', 'right', 0.1, false, 'galaxia');
  assert.ok(supportPeakFx.pulseAlpha >= 0.45);
});
