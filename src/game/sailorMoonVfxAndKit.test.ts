import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTILE_ASSETS } from '../config/assetRegistry';
import {
  computeBattlePoseFeedback,
  isSixFrameMagentaVfx,
  keyMagentaPastelPixel,
} from './combatVfxHelpers';
import { migrateLegacySailorMoonSkills, normalizeSavedGameState } from './saveAndNpc';
import { createSailorMoonUnit, TOKYO_BATTLE_MAP } from './scenarios';
import { resolveHealAction } from './tacticalCombat';

const EXPECTED_SAILOR_MOON_VFX = [
  { id: 'sailormoon_tiara', renderMode: 'beam', mpCost: 15, isSupreme: false, castPose: 'cast' },
  { id: 'sailormoon_supersonic', renderMode: 'area_impact', mpCost: 20, isSupreme: false, castPose: 'cast' },
  { id: 'sailormoon_cura_lunar', renderMode: 'area_impact', mpCost: 25, isSupreme: false, castPose: 'shield' },
  { id: 'sailormoon_suprema_prisma', renderMode: 'area_impact', mpCost: 35, isSupreme: true, castPose: 'cast' },
] as const;

test('All 4 Sailor Moon (Clássica) 3x2 VFX sheets are registered, unique, ~75ms/frame, and exist on disk', () => {
  const seenUrls = new Set<string>();
  const sailor = createSailorMoonUnit(2, 3);

  for (const entry of EXPECTED_SAILOR_MOON_VFX) {
    const slot = PROJECTILE_ASSETS[entry.id];
    assert.ok(slot, `Missing PROJECTILE_ASSETS entry for ${entry.id}`);
    assert.ok(slot.processedEffectUrl, `Missing processedEffectUrl for ${entry.id}`);
    assert.equal(seenUrls.has(slot.processedEffectUrl), false, `Duplicate VFX URL on ${entry.id}`);
    seenUrls.add(slot.processedEffectUrl);
    assert.equal(slot.frames, 6);
    assert.equal(slot.cols, 3);
    assert.equal(slot.rows, 2);
    assert.equal(slot.chromaKey, 'magenta_pastel');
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

    const skill = sailor.skills.find((s) => s.id === entry.id);
    assert.ok(skill, `Missing Sailor Moon skill ${entry.id}`);
    assert.equal(skill.mpCost, entry.mpCost);
    assert.equal(skill.isSupreme, entry.isSupreme);
    assert.equal(skill.projectileId, entry.id);
    assert.equal(skill.castPose, entry.castPose);
  }

  // Tiara Lunar: knockback 1 tile + stun chance
  assert.equal(sailor.skills[0].knockbackTiles, 1);
  assert.ok((sailor.skills[0].stunChance ?? 0) > 0);
  // Onda Sônica de Choro: centered on Sailor Moon (anel radial ao redor)
  assert.equal(sailor.skills[1].minRange, 0);
  assert.equal(sailor.skills[1].maxRange, 0);
  assert.equal(sailor.skills[1].aoeShape, 'ring');
  assert.equal(sailor.skills[1].aoeRadius, 1);
  assert.ok((sailor.skills[1].stunChance ?? 0) > 0);
  // Luz Restauradora da Lua: single ally heal + cleanseDebuffs
  assert.equal(sailor.skills[2].type, 'heal');
  assert.equal(sailor.skills[2].cleanseDebuffs, true);
  assert.equal(sailor.skills[2].aoeTargetAllies, undefined);
  // Suprema: 3x3 AoE
  assert.equal(sailor.skills[3].type, 'aoe');
  assert.equal(sailor.skills[3].aoeShape, 'square');
  assert.equal(sailor.skills[3].aoeRadius, 1);
});

test('Pastel magenta chroma-key removes #FF00FF while preserving pastel-pink halos, gold, and rainbow hues', () => {
  // Pure magenta background and mild JPEG drift
  assert.equal(keyMagentaPastelPixel(255, 0, 255, 255).a, 0);
  assert.equal(keyMagentaPastelPixel(248, 12, 246, 255).a, 0);

  // Soft translucent pastel-pink halo transitions smoothly instead of hard-clipping
  const pastelHalo = keyMagentaPastelPixel(255, 165, 225, 255);
  assert.ok(pastelHalo.a > 0 && pastelHalo.a <= 255, 'Pastel pink halo must survive with smooth alpha');

  // Gold, pearly white, and rainbow cyan-blue crystal highlights stay crisp and opaque
  const protectedColors: Array<[number, number, number]> = [
    [254, 240, 138], // #FEF08A pale moon gold
    [255, 215, 0],   // #FFD700 gold tiara
    [255, 255, 255], // pearly white core
    [125, 211, 252], // rainbow cyan crystal
    [255, 228, 230], // soft blush pearl
  ];
  for (const [r, g, b] of protectedColors) {
    assert.deepEqual(
      keyMagentaPastelPixel(r, g, b, 255),
      { r, g, b, a: 255 },
      `Protected lunar color (${r},${g},${b}) must stay opaque`
    );
  }
});

test('Legacy localStorage saves automatically migrate Sailor Moon skills while preserving stats, HP/MP, and position', () => {
  const baseSailor = createSailorMoonUnit(3, 4);
  const legacySailor = {
    ...baseSailor,
    hp: 58,
    mp: 39,
    level: 4,
    xp: 63,
    barrierHp: 15,
    skills: [
      { ...baseSailor.skills[0], id: 'moon_brilho_estelar', name: 'Brilho Estelar', projectileId: 'moon_brilho_estelar' },
      { ...baseSailor.skills[1], id: 'moon_choro_supersonico', name: 'Choro Supersônico', projectileId: 'moon_choro_supersonico' },
      { ...baseSailor.skills[2], id: 'moon_tempestade_luas', name: 'Tempestade de Luas Crescentes', projectileId: 'moon_tempestade_luas' },
      { ...baseSailor.skills[3], id: 'moon_tiara_acao', name: 'Tiara Lunar, Ação!', projectileId: 'moon_tiara_acao' },
    ],
  };

  const direct = migrateLegacySailorMoonSkills(legacySailor);
  assert.deepEqual(
    direct.skills.map((s) => s.id),
    [
      'sailormoon_tiara',
      'sailormoon_supersonic',
      'sailormoon_cura_lunar',
      'sailormoon_suprema_prisma',
    ]
  );
  assert.equal(direct.hp, 58);
  assert.equal(direct.mp, 39);
  assert.equal(direct.level, 4);
  assert.equal(direct.xp, 63);
  assert.equal(direct.x, 3);
  assert.equal(direct.y, 4);
  assert.equal(direct.barrierHp, 15);

  const normalized = normalizeSavedGameState({
    version: 2,
    savedAt: Date.now(),
    turnNumber: 3,
    phase: 'player',
    prologueCompleted: true,
    isTokyoBattle: true,
    mapId: 'rua_toquio_battle',
    units: [legacySailor],
    metrics: { turns: 3, damageDealt: 45, skillsCast: 2, enemiesDefeated: 1 },
  });
  assert.ok(normalized);
  assert.deepEqual(
    normalized.units[0].skills.map((s) => s.id),
    [
      'sailormoon_tiara',
      'sailormoon_supersonic',
      'sailormoon_cura_lunar',
      'sailormoon_suprema_prisma',
    ]
  );
  assert.equal(normalized.units[0].hp, 58);
  assert.equal(normalized.units[0].mp, 39);
});

test('Luz Restauradora da Lua cleanses debuffs and stun while preserving buffs and healing HP', () => {
  const sailor = createSailorMoonUnit(2, 2);
  const ally = {
    ...createSailorMoonUnit(3, 2),
    id: 'ally_test',
    hp: 40,
    maxHp: 110,
    stunned: true,
    statusEffects: [
      { id: 'blind' as const, label: 'Cegueira', kind: 'debuff' as const, turnsRemaining: 2 },
      { id: 'paralyzed' as const, label: 'Paralisia', kind: 'debuff' as const, turnsRemaining: 2 },
      { id: 'overcharged' as const, label: 'Carga Estática', kind: 'buff' as const, turnsRemaining: 2 },
    ],
  };

  const healSkill = sailor.skills[2];
  const result = resolveHealAction([sailor, ally], sailor, ally, healSkill, TOKYO_BATTLE_MAP, () => 0.5);
  const healedAlly = result.nextUnits.find((u) => u.id === 'ally_test');
  assert.ok(healedAlly);
  assert.ok(healedAlly.hp > 40);
  assert.equal(healedAlly.stunned, false);
  assert.deepEqual(
    (healedAlly.statusEffects ?? []).map((st) => st.id),
    ['overcharged']
  );
  assert.ok(result.popups.some((p) => p.text === 'PURIFICADA!'));
});

test('Sailor Moon cast pose applies 12px directional lunge and support pose pulses silver-gold', () => {
  const rightFx = computeBattlePoseFeedback('cast', 'right', 0.2, false, 'sailor_moon');
  const leftFx = computeBattlePoseFeedback('cast', 'left', 0.2, false, 'sailor_moon');
  assert.equal(Math.round(rightFx.offsetX), 12);
  assert.equal(Math.round(leftFx.offsetX), -12);
  assert.ok(rightFx.pulseAlpha > 0.2);

  const supportFx = computeBattlePoseFeedback('cheer', 'right', 0.2, false, 'sailor_moon');
  const supportPeakFx = computeBattlePoseFeedback('cheer', 'right', 0.1, false, 'sailor_moon');
  assert.ok(supportFx.pulseAlpha > 0.25);
  assert.ok(supportPeakFx.pulseAlpha >= 0.45);
});
