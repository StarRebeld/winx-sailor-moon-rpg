import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALFEA_SPECIALISTS_ASSETS, CHAPTER5_ASSETS, CHARACTER_ASSETS } from '../config/assetRegistry';
import { resolveSpecialistCombatFrameIndex } from './alfeaSpecialists';
import {
  CHAPTER5_ACT1_SCRIPT,
  CHAPTER5_ACT2_SCRIPT,
  CHAPTER5_ACT4_SCRIPT,
  CHAPTER5_SPRITE_RECTS,
  NEPHRITE_SKILLS,
  TUXEDO_MASK_SKILLS,
  createChapter5BattleUnits,
  createNephriteUnit,
  createTuxedoMaskUnit,
} from './chapter5';
import {
  applyGreenScreenTransformChromaKeyRgba,
  applySpecialistEmeraldSafeChromaKeyRgba,
} from './crownBasement';
import {
  JOURNAL_BESTIARY,
  computeJournalMissions,
  getUnlockedBestiaryIds,
  getUnlockedCharacterIds,
} from './journalData';
import { OVERWORLD_MAPS, findNearbyInteractable, isPointWalkable } from './overworldData';
import { getEffectiveStats } from './tacticalLogic';
import type { Unit } from './types';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('Chapter 5 green-screen sprite sheet exists and slices cleanly within 1000x563', () => {
  assert.match(CHAPTER5_ASSETS.sheetUrl, /^\.\/assets\/aistudio\//);
  const filePath = toPublicPath(CHAPTER5_ASSETS.sheetUrl);
  assert.equal(fs.existsSync(filePath), true, `Missing Chapter 5 sheet: ${filePath}`);
  assert.ok(fs.statSync(filePath).size > 100_000, 'Chapter 5 sheet unexpectedly small');

  assert.equal(CHAPTER5_SPRITE_RECTS.length, 8);
  for (const [idx, rect] of CHAPTER5_SPRITE_RECTS.entries()) {
    assert.ok(rect.x >= 0 && rect.y >= 0, `Rect ${idx} must have non-negative origin`);
    assert.ok(rect.w > 100 && rect.h > 200, `Rect ${idx} has invalid size`);
    assert.ok(rect.x + rect.w <= 1000, `Rect ${idx} exceeds width 1000`);
    assert.ok(rect.y + rect.h <= 563, `Rect ${idx} exceeds height 563`);
  }

  // Tuxedo Mask col 2/3 must define complementary masks to separate the rose and cape
  assert.ok((CHAPTER5_SPRITE_RECTS[6].maskRects?.length ?? 0) >= 1);
  assert.ok((CHAPTER5_SPRITE_RECTS[7].maskRects?.length ?? 0) >= 1);

  // Chroma-key must strip neon #00FF00 background while keeping green eye pixels opaque
  const rgba = new Uint8ClampedArray([
    8, 253, 2, 255,   6, 250, 4, 255,   10, 250, 3, 255,  10, 253, 5, 255,
    8, 253, 2, 255,  52, 166, 45, 255,  45, 148, 41, 255,  6, 250, 4, 255,
    8, 253, 2, 255,  25, 117, 16, 255,   0, 72, 0, 255,   10, 250, 3, 255,
    8, 253, 2, 255,   6, 250, 4, 255,   10, 250, 3, 255,  10, 253, 5, 255,
  ]);
  applyGreenScreenTransformChromaKeyRgba(rgba, 4, 4);
  assert.equal(rgba[3], 0);
  assert.equal(rgba[(3 * 4 + 3) * 4 + 3], 0);
  assert.equal(rgba[(1 * 4 + 1) * 4 + 3], 255, 'Nephrite green eye pixel must remain opaque');
  assert.equal(rgba[(1 * 4 + 2) * 4 + 3], 255, 'Secondary green eye pixel must remain opaque');
  assert.equal(rgba[(2 * 4 + 1) * 4 + 3], 255, 'Mid green eye shade must remain opaque');
  assert.equal(rgba[(2 * 4 + 2) * 4 + 3], 255, 'Dark green eye shade must remain opaque');
});

test('Nephrite and Tuxedo Mask register Gallery slots, exclusive skills, and status debuff math', () => {
  assert.ok(CHARACTER_ASSETS.nephrite);
  assert.ok(CHARACTER_ASSETS.tuxedo_mask);
  assert.ok(JOURNAL_BESTIARY.some((b) => b.templateId === 'nephrite'));

  const nephrite = createNephriteUnit();
  const tuxedo = createTuxedoMaskUnit();
  assert.equal(nephrite.isBoss, true);
  assert.equal(nephrite.faction, 'enemy');
  assert.equal(tuxedo.faction, 'ally');

  // Verify required skills
  assert.deepEqual(
    NEPHRITE_SKILLS.map((s) => s.name),
    ['Estrela das Trevas', 'Constelação Maldita', 'Julgamento das Estrelas Negras']
  );
  assert.equal(NEPHRITE_SKILLS[1].aoeShape, 'square');
  assert.equal(NEPHRITE_SKILLS[1].statusEffect?.id, 'cursed_constellation');
  assert.equal(NEPHRITE_SKILLS[2].isSupreme, true);
  assert.equal(NEPHRITE_SKILLS[2].aoeShape, 'line');

  assert.deepEqual(
    TUXEDO_MASK_SKILLS.map((s) => s.name),
    ['Rosa Carmesim', 'Golpe da Bengala', 'Tuxedo La Smoking Bomber']
  );
  assert.equal(TUXEDO_MASK_SKILLS[0].critBonusPct, 45);
  assert.equal(TUXEDO_MASK_SKILLS[1].knockbackTiles, 1);
  assert.equal(TUXEDO_MASK_SKILLS[1].statusEffect?.id, 'def_down_20');
  assert.equal(TUXEDO_MASK_SKILLS[2].isSupreme, true);
  assert.equal(TUXEDO_MASK_SKILLS[2].aoeShape, 'cross');

  // Verify getEffectiveStats applies cursed_constellation (-20% RES/SPD) and def_down_20 (-20% DEF)
  const baseUnit: Unit = {
    ...tuxedo,
    res: 20,
    spd: 20,
    def: 20,
    statusEffects: [],
  };
  const cursedUnit: Unit = {
    ...baseUnit,
    statusEffects: [
      { id: 'cursed_constellation', label: 'Constelação Maldita', kind: 'debuff', turnsRemaining: 2 },
      { id: 'def_down_20', label: 'Guarda Quebrada', kind: 'debuff', turnsRemaining: 2 },
    ],
  };
  const effBase = getEffectiveStats(baseUnit);
  const effCursed = getEffectiveStats(cursedUnit);
  assert.equal(effCursed.res, Math.round(effBase.res * 0.8));
  assert.equal(effCursed.spd, Math.round(effBase.spd * 0.8));
  assert.equal(effCursed.def, Math.round(effBase.def * 0.8));
});

test('Chapter 5 Alfea hooks, 10x6 battle layout, scripts, and Journal Ch. 6 transition work', () => {
  const salao = OVERWORLD_MAPS.salao_alfea;
  const patio = OVERWORLD_MAPS.patio_alfea;
  const act1Spot = salao.interactables.find((it) => it.kind === 'ch5_act1_ring');
  const act2Spot = patio.interactables.find((it) => it.kind === 'ch5_ambush');
  assert.ok(act1Spot && isPointWalkable(salao, act1Spot.x, act1Spot.y));
  assert.ok(act2Spot && isPointWalkable(patio, act2Spot.x, act2Spot.y));
  assert.equal(findNearbyInteractable(salao, act1Spot.x, act1Spot.y)?.id, act1Spot.id);
  assert.equal(findNearbyInteractable(patio, act2Spot.x, act2Spot.y)?.id, act2Spot.id);

  // Scripts contain key lore
  assert.ok(CHAPTER5_ACT1_SCRIPT.some((l) => /Anel de Solária/.test(l.text)));
  assert.ok(CHAPTER5_ACT2_SCRIPT.some((l) => /Nephrite/.test(l.text) && /Quatro Reis Celestiais/.test(l.text)));
  assert.ok(CHAPTER5_ACT4_SCRIPT.some((l) => /7 Cristais Arco-Íris/.test(l.text)));

  // Battle formation: up to 4 selected allies + Tuxedo Mask guest + Nephrite + Troll + 2 Specters
  const chosenAllies = [0, 1, 2, 3, 4].map((i) => ({
    ...createTuxedoMaskUnit(`ally_${i}`, 0, i, 5, false),
    templateId: i === 0 ? 'stella_winx' : 'bloom_winx',
    name: `Ally ${i}`,
  }));
  const battleUnits = createChapter5BattleUnits(chosenAllies);
  const allies = battleUnits.filter((u) => u.faction === 'ally');
  const enemies = battleUnits.filter((u) => u.faction === 'enemy');
  assert.equal(allies.length, 5, '4 selected allies + 1 Tuxedo Mask guest');
  assert.equal(allies.filter((u) => u.templateId === 'tuxedo_mask').length, 1);
  assert.equal(enemies.length, 4, 'Nephrite + 1 Troll + 2 Dark Specters');
  assert.equal(enemies.filter((u) => u.templateId === 'nephrite' && u.isBoss).length, 1);
  assert.equal(enemies.filter((u) => u.templateId === 'troll_pantano').length, 1);
  assert.equal(enemies.filter((u) => u.templateId === 'dark_specter').length, 2);

  // All 9 units occupy unique valid coordinates within 10x6
  const coords = new Set<string>();
  for (const u of battleUnits) {
    assert.ok(u.x >= 0 && u.x < 10 && u.y >= 0 && u.y < 6);
    const key = `${u.x},${u.y}`;
    assert.equal(coords.has(key), false, `Overlapping unit at ${key}`);
    coords.add(key);
  }

  // Journal progression unlocks Nephrite and exposes Chapter 6 (7 Cristais Arco-Íris)
  const before = {
    mode: 'exploration' as const,
    scene: '4_2_base_secreta' as const,
    overworldUnlocked: true,
    chapter5Completed: false,
    battleTemplateIds: [],
  };
  const after = { ...before, chapter5Completed: true };
  assert.equal(getUnlockedBestiaryIds(after).has('nephrite'), true);
  assert.equal(getUnlockedCharacterIds(after).has('tuxedo_mask'), true);
  const missionsAfter = computeJournalMissions(after);
  const allMissions = [missionsAfter.primary, ...missionsAfter.secondary];
  assert.ok(allMissions.some((m) => m.id === 'ch6_rainbow_crystals' && /7 Cristais Arco-Íris/.test(m.title)));
});

test('Specialists 4x4 combat sheet exists, maps walk/run/skill_cast/attack, and protects green sword/hologram', () => {
  assert.match(ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url, /^\.\/assets\/aistudio\//);
  const sheetPath = toPublicPath(ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url);
  assert.equal(fs.existsSync(sheetPath), true, `Missing Specialists 4x4 sheet: ${sheetPath}`);
  assert.ok(fs.statSync(sheetPath).size > 100_000, 'Specialists 4x4 sheet unexpectedly small');

  // Verify unique row-major indices across all 4 specialists x 4 combat poses
  const seen = new Set<number>();
  for (const id of ['sky', 'brandon', 'timmy', 'riven'] as const) {
    for (const pose of ['walk', 'run', 'skill_cast', 'attack'] as const) {
      const idx = resolveSpecialistCombatFrameIndex(id, pose);
      assert.ok(idx >= 0 && idx < 16);
      assert.equal(seen.has(idx), false, `Duplicate frame index ${idx} for ${id}:${pose}`);
      seen.add(idx);
    }
  }
  assert.equal(seen.size, 16);

  // Sampled RGB pixels from image_a00477d6-309c-4508-8b8b-87e2614f907e_25db2a48.jpg:
  // Outer border: pure JPEG #00FF00 background (12,251,2), (28,236,19), (13,249,1), (11,247,0)
  // Interior: Brandon green sword glow (46,244,97), (51,237,91), Brandon slash (41,238,86), Timmy hologram (33,197,186)
  const rgba = new Uint8ClampedArray([
    12, 251, 2, 255,   28, 236, 19, 255,  13, 249, 1, 255,   11, 247, 0, 255,
    12, 251, 2, 255,   46, 244, 97, 255,  51, 237, 91, 255,  13, 249, 1, 255,
    12, 251, 2, 255,   41, 238, 86, 255,  33, 197, 186, 255, 11, 247, 0, 255,
    12, 251, 2, 255,   28, 236, 19, 255,  13, 249, 1, 255,   11, 247, 0, 255,
  ]);
  applySpecialistEmeraldSafeChromaKeyRgba(rgba, 4, 4);
  assert.equal(rgba[3], 0, 'Corner pure green must be transparent');
  assert.equal(rgba[(0 * 4 + 1) * 4 + 3], 0, 'JPEG green bg edge must be transparent');
  assert.equal(rgba[(3 * 4 + 3) * 4 + 3], 0, 'Bottom corner pure green must be transparent');
  assert.equal(rgba[(1 * 4 + 1) * 4 + 3], 255, 'Brandon green energy sword glow must stay opaque');
  assert.equal(rgba[(1 * 4 + 2) * 4 + 3], 255, 'Brandon green sword outer aura must stay opaque');
  assert.equal(rgba[(2 * 4 + 1) * 4 + 3], 255, 'Brandon green slash trail must stay opaque');
  assert.equal(rgba[(2 * 4 + 2) * 4 + 3], 255, 'Timmy green-cyan hologram must stay opaque');
});
