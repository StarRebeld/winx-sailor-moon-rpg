import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CHAPTER7_ASSETS, CHARACTER_ASSETS } from '../config/assetRegistry';
import {
  CHAPTER7_ACT1_SCRIPT,
  CHAPTER7_ACT2_SCRIPT,
  CHAPTER7_ACT3_SCRIPT,
  CHAPTER7_GENERALS_RECTS,
  KUNZITE_SKILLS,
  MIRTA_SKILLS,
  ZOISITE_SKILLS,
  createChapter7BattleUnits,
  createKunziteUnit,
  createMirtaUnit,
  createZoisiteUnit,
} from './chapter7';
import { applyGreenScreenTransformChromaKeyRgba } from './crownBasement';
import {
  JOURNAL_BESTIARY,
  JOURNAL_CHARACTERS,
  computeJournalMissions,
  getUnlockedBestiaryIds,
  getUnlockedCharacterIds,
} from './journalData';
import { OVERWORLD_MAPS, findNearbyInteractable } from './overworldData';
import {
  buildOverworldHeroUnit,
  createDefaultOverworldProgress,
  isSkillUnlockedForLevel,
} from './overworldTacticalSystem';
import {
  getInteractableMarkerKind,
  resolveCurrentOverworldObjective,
} from './overworldWayfinder';
import { getEffectiveStats } from './tacticalLogic';
import type { Unit } from './types';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('Chapter 7 green-screen sprite sheets exist, rects stay inside 1536x1024, and chroma-key preserves emerald/stem', () => {
  assert.match(CHAPTER7_ASSETS.mirtaSheetUrl, /^\.\/assets\/aistudio\//);
  assert.match(CHAPTER7_ASSETS.generalsSheetUrl, /^\.\/assets\/aistudio\//);

  const mirtaPath = toPublicPath(CHAPTER7_ASSETS.mirtaSheetUrl);
  const generalsPath = toPublicPath(CHAPTER7_ASSETS.generalsSheetUrl);
  assert.equal(fs.existsSync(mirtaPath), true, `Missing Mirta sheet: ${mirtaPath}`);
  assert.equal(fs.existsSync(generalsPath), true, `Missing Generals sheet: ${generalsPath}`);
  assert.ok(fs.statSync(mirtaPath).size > 100_000);
  assert.ok(fs.statSync(generalsPath).size > 100_000);

  assert.equal(CHAPTER7_GENERALS_RECTS.length, 8);
  for (const [idx, rect] of CHAPTER7_GENERALS_RECTS.entries()) {
    assert.ok(rect.x >= 0 && rect.y >= 0, `Rect ${idx} negative origin`);
    assert.ok(rect.w > 250 && rect.h > 400, `Rect ${idx} unexpectedly small`);
    assert.ok(rect.x + rect.w <= 1536, `Rect ${idx} exceeds width 1536`);
    assert.ok(rect.y + rect.h <= 1024, `Rect ${idx} exceeds height 1024`);
  }

  // Row 0 (Zoisite) and Row 1 (Kunzite) must not overlap vertically
  for (let i = 0; i < 4; i++) {
    const z = CHAPTER7_GENERALS_RECTS[i];
    const k = CHAPTER7_GENERALS_RECTS[i + 4];
    assert.ok(z.y + z.h <= k.y + 4, `Vertical overlap between Zoisite[${i}] and Kunzite[${i}]`);
  }

  // Verify neon #00FF00 background clears while Zoisite emerald coat & Mirta pumpkin stem stay opaque
  const rgba = new Uint8ClampedArray([
    0, 255, 0, 255,     5, 250, 3, 255,    0, 252, 1, 255,    4, 254, 2, 255,
    0, 255, 0, 255,    24, 54, 42, 255,   34, 73, 56, 255,    5, 250, 3, 255,
    0, 255, 0, 255,    52, 108, 29, 255,  42, 92, 18, 255,    2, 253, 1, 255,
    0, 255, 0, 255,     5, 250, 3, 255,    0, 252, 1, 255,    4, 254, 2, 255,
  ]);
  applyGreenScreenTransformChromaKeyRgba(rgba, 4, 4);
  assert.equal(rgba[3], 0, 'Pure #00FF00 corner must become transparent');
  assert.equal(rgba[(3 * 4 + 3) * 4 + 3], 0, 'Bottom corner #00FF00 must become transparent');
  assert.equal(rgba[(1 * 4 + 1) * 4 + 3], 255, 'Zoisite dark emerald uniform must remain opaque');
  assert.equal(rgba[(1 * 4 + 2) * 4 + 3], 255, 'Zoisite mid emerald uniform must remain opaque');
  assert.equal(rgba[(2 * 4 + 1) * 4 + 3], 255, 'Mirta pumpkin stem must remain opaque');
  assert.equal(rgba[(2 * 4 + 2) * 4 + 3], 255, 'Mirta pumpkin stem shadow must remain opaque');
});

test('Mirta, Zoisite, and Kunzite register assets, skills, Lv.5 secret ally build, and status math', () => {
  assert.ok(CHARACTER_ASSETS.mirta);
  assert.ok(CHARACTER_ASSETS.zoisite);
  assert.ok(CHARACTER_ASSETS.kunzite);
  assert.ok(JOURNAL_CHARACTERS.some((c) => c.templateId === 'mirta'));
  assert.ok(JOURNAL_BESTIARY.some((b) => b.templateId === 'zoisite'));
  assert.ok(JOURNAL_BESTIARY.some((b) => b.templateId === 'kunzite'));

  const mirta = createMirtaUnit();
  const zoisite = createZoisiteUnit();
  const kunzite = createKunziteUnit();
  assert.equal(mirta.faction, 'ally');
  assert.equal(mirta.level, 5);
  assert.equal(zoisite.faction, 'enemy');
  assert.equal(zoisite.isBoss, true);
  assert.equal(kunzite.faction, 'enemy');
  assert.equal(kunzite.isBoss, true);

  assert.deepEqual(
    MIRTA_SKILLS.map((s) => s.name),
    [
      'Espelho de Ilusão',
      'Névoa dos Sentimentos',
      'Véu das Sombras Amigas',
      'Transmutação de Abóbora',
    ]
  );
  assert.equal(MIRTA_SKILLS[0].statusEffect?.id, 'illusion_blind');
  assert.equal(MIRTA_SKILLS[1].statusEffect?.id, 'confusion');
  assert.equal(MIRTA_SKILLS[2].statusEffect?.id, 'stealth');
  assert.equal(MIRTA_SKILLS[3].statusEffect?.id, 'pumpkin_curse');
  assert.equal(MIRTA_SKILLS[3].isSupreme, true);

  // Overworld Lv. 5 secret ally build unlocks exactly the 1st skill
  const prog = createDefaultOverworldProgress();
  const mirtaBuilt = buildOverworldHeroUnit('mirta', 0, 0, prog);
  assert.equal(mirtaBuilt.level, 5);
  assert.equal(isSkillUnlockedForLevel(mirtaBuilt.skills[0], 5), true);
  assert.equal(isSkillUnlockedForLevel(mirtaBuilt.skills[1], 5), false);

  assert.deepEqual(
    ZOISITE_SKILLS.map((s) => s.name),
    ['Estilhaços de Pétalas Negras', 'Furacão de Sombra', 'Juízo das Trevas']
  );
  assert.equal(ZOISITE_SKILLS[1].statusEffect?.id, 'def_res_down_20');
  assert.equal(ZOISITE_SKILLS[1].knockbackTiles, 1);
  assert.equal(ZOISITE_SKILLS[2].aoeShape, 'cross');
  assert.equal(ZOISITE_SKILLS[2].isSupreme, true);

  assert.deepEqual(
    KUNZITE_SKILLS.map((s) => s.name),
    [
      'Lâmina de Luz Sombria',
      'Esfera do Reino das Trevas',
      'Prisão de Cristal Negro',
      'Tempestade de Lâminas Celestiais',
    ]
  );
  assert.equal(KUNZITE_SKILLS[0].aoeShape, 'line');
  assert.equal(KUNZITE_SKILLS[3].aoeShape, 'cross');
  assert.equal(KUNZITE_SKILLS[3].isSupreme, true);

  // Verify pumpkin_curse (-50% ATK/MAG/DEF) and def_res_down_20 (-20% DEF/RES)
  const baseUnit: Unit = {
    ...mirta,
    atk: 20,
    mag: 30,
    def: 20,
    res: 20,
    statusEffects: [],
  };
  const pumpkinUnit: Unit = {
    ...baseUnit,
    statusEffects: [
      { id: 'pumpkin_curse', label: 'Forma de Abóbora', kind: 'debuff', turnsRemaining: 2 },
    ],
  };
  const effBase = getEffectiveStats(baseUnit);
  const effPumpkin = getEffectiveStats(pumpkinUnit);
  assert.equal(effPumpkin.atk, Math.round(effBase.atk * 0.5));
  assert.equal(effPumpkin.mag, Math.round(effBase.mag * 0.5));
  assert.equal(effPumpkin.def, Math.round(effBase.def * 0.5));

  const debuffedUnit: Unit = {
    ...baseUnit,
    statusEffects: [
      { id: 'def_res_down_20', label: 'Guarda Sombria', kind: 'debuff', turnsRemaining: 2 },
    ],
  };
  const effDebuff = getEffectiveStats(debuffedUnit);
  assert.equal(effDebuff.def, Math.round(effBase.def * 0.8));
  assert.equal(effDebuff.res, Math.round(effBase.res * 0.8));
});

test('Chapter 7 battle supports 4-5 allies, unique 10x6 coords, scripts, wayfinder, and Journal Ch. 8 hook', () => {
  const sampleAllies = [0, 1, 2, 3, 4].map((i) => ({
    ...createMirtaUnit(`ally_${i}`, 0, i, 6),
    templateId: i === 0 ? 'bloom_winx' : i === 1 ? 'flora_winx' : 'sailor_moon',
  }));

  const battle4 = createChapter7BattleUnits(sampleAllies.slice(0, 4));
  assert.equal(battle4.filter((u) => u.faction === 'ally').length, 4);
  assert.equal(battle4.filter((u) => u.faction === 'enemy').length, 4);

  const battle5 = createChapter7BattleUnits(sampleAllies);
  const allies = battle5.filter((u) => u.faction === 'ally');
  const enemies = battle5.filter((u) => u.faction === 'enemy');
  assert.equal(allies.length, 5);
  assert.equal(enemies.length, 4);
  assert.equal(enemies.filter((u) => u.templateId === 'zoisite' && u.isBoss).length, 1);
  assert.equal(enemies.filter((u) => u.templateId === 'icy').length, 1);
  assert.equal(enemies.filter((u) => u.templateId === 'gargula_torre').length, 1);
  assert.equal(enemies.filter((u) => u.templateId === 'dark_specter').length, 1);

  const seen = new Set<string>();
  for (const u of battle5) {
    assert.ok(u.x >= 0 && u.x < 10 && u.y >= 0 && u.y < 6);
    const key = `${u.x},${u.y}`;
    assert.equal(seen.has(key), false, `Overlap at ${key}`);
    seen.add(key);
  }

  // Scripts contain key Chapter 7 beats
  assert.ok(CHAPTER7_ACT1_SCRIPT.some((l) => /Mirta/.test(l.speaker) && /Zoisite/.test(l.text)));
  assert.ok(CHAPTER7_ACT1_SCRIPT.some((l) => l.effect === 'ice_blast'));
  assert.ok(CHAPTER7_ACT1_SCRIPT.some((l) => l.effect === 'pumpkin_transform'));
  assert.ok(CHAPTER7_ACT1_SCRIPT.some((l) => l.effect === 'flora_pickup'));
  assert.ok(CHAPTER7_ACT2_SCRIPT.some((l) => l.effect === 'zoisite_reveal'));
  assert.ok(CHAPTER7_ACT3_SCRIPT.some((l) => l.effect === 'seed_shatter'));
  assert.ok(CHAPTER7_ACT3_SCRIPT.some((l) => l.effect === 'kunzite_shadow'));
  assert.ok(CHAPTER7_ACT3_SCRIPT.some((l) => l.effect === 'crystals_tokyo'));

  // Overworld interactables & NPC placement
  const lab = OVERWORLD_MAPS.laboratorio_torre_nebulosa;
  const heart = OVERWORLD_MAPS.coracao_torre_nebulosa;
  const labSpot = lab.interactables.find((it) => it.kind === 'ch7_act1_mirta');
  const heartSpot = heart.interactables.find((it) => it.kind === 'ch7_act2_zoisite');
  assert.ok(labSpot);
  assert.ok(heartSpot);
  assert.equal(findNearbyInteractable(lab, labSpot.x, labSpot.y)?.id, labSpot.id);
  assert.equal(findNearbyInteractable(heart, heartSpot.x, heartSpot.y)?.id, heartSpot.id);
  assert.ok(lab.npcs?.some((n) => n.id === 'npc_mirta_lab' && n.sheet === 'ch7_mirta'));

  // Wayfinder routing across Chapter 7 stages
  const baseObj = {
    specialistsUnlocked: true,
    defeatedBossIds: ['floresta_boss_guardiao', 'ch5_boss_nephrite', 'ch6_boss_jadeite'],
    faragondaKeyCollected: true,
    cloudTowerGateOpened: true,
    ch5Stage: 3,
    chapter6Completed: true,
  };
  assert.equal(
    resolveCurrentOverworldObjective({ ...baseObj, ch7Stage: 0, chapter7Completed: false }).targetMap,
    'laboratorio_torre_nebulosa'
  );
  assert.equal(
    resolveCurrentOverworldObjective({ ...baseObj, ch7Stage: 1, chapter7Completed: false }).targetMap,
    'coracao_torre_nebulosa'
  );
  assert.equal(
    resolveCurrentOverworldObjective({ ...baseObj, ch7Stage: 3, chapter7Completed: true }).targetMap,
    'ruas_juuban'
  );

  // Markers for interactables
  const mCtx0 = {
    specialistsUnlocked: true,
    faragondaKeyCollected: true,
    cloudTowerUnsealed: true,
    cloudTowerGateOpened: true,
    ch5Stage: 3,
    chapter6Completed: true,
    ch7Stage: 0,
    chapter7Completed: false,
  };
  assert.equal(getInteractableMarkerKind(labSpot, mCtx0), 'gold_excl');
  assert.equal(getInteractableMarkerKind(heartSpot, { ...mCtx0, ch7Stage: 1 }), 'red_swords');

  // Journal unlock state & Ch. 8 Tokyo hook
  const jAfter = {
    mode: 'exploration' as const,
    scene: '4_2_base_secreta' as const,
    overworldUnlocked: true,
    specialistsUnlocked: true,
    faragondaKeyCollected: true,
    defeatedBossIds: ['floresta_boss_guardiao', 'ch5_boss_nephrite', 'ch6_boss_jadeite', 'ch7_boss_zoisite'],
    lightKeysCount: 3,
    chapter5Completed: true,
    chapter6Completed: true,
    chapter7Completed: true,
    mirtaUnlocked: false,
    battleTemplateIds: [],
  };
  assert.equal(getUnlockedBestiaryIds(jAfter).has('zoisite'), true);
  assert.equal(getUnlockedCharacterIds({ ...jAfter, chapter7Completed: false, mirtaUnlocked: false }).has('mirta'), false, 'Mirta dossier hidden before meeting her in Ch. 7');
  assert.equal(getUnlockedCharacterIds(jAfter).has('mirta'), true, 'Mirta dossier unlocked after Ch. 7');
  assert.equal(getUnlockedCharacterIds({ ...jAfter, chapter7Completed: false, mirtaUnlocked: true }).has('mirta'), true);
  const missions = computeJournalMissions(jAfter);
  assert.equal(missions.primary.id, 'ch8_tokyo_hook');
  const mirtaSecret = missions.secondary.find((m) => m.id === 'side_mirta_secret');
  assert.ok(mirtaSecret);
  assert.equal(mirtaSecret.done, false, 'Mirta playable side quest remains pending until mirtaUnlocked is true');
  const missionsUnlocked = computeJournalMissions({ ...jAfter, mirtaUnlocked: true });
  assert.equal(missionsUnlocked.secondary.find((m) => m.id === 'side_mirta_secret')?.done, true);
});
