import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  UI_FRAME_DIARY_URL,
  UI_HUD_MEDALLIONS_2X2_URL,
} from '../config/assetRegistry';
import {
  isOuterDiaryMagentaPixel,
  keyMagentaUiMedallionPixel,
} from './combatVfxHelpers';
import {
  computeJournalMissions,
  getUnlockedBestiaryIds,
  getUnlockedCharacterIds,
  JOURNAL_BESTIARY,
  JOURNAL_CHARACTERS,
  JOURNAL_STATUS_GUIDE,
} from './journalData';
import { createSailorVUnit, SAILOR_V_SKILLS } from './ch4Scene1';
import { normalizeSavedGameState } from './saveAndNpc';
import { createGalaxiaUnit, createPrologueBattleEnemies } from './scenarios';
import { computeProjectedTurnOrder } from './tacticalCombat';

test('HD Diary frame and 2x2 HUD medallions assets exist on disk', () => {
  for (const url of [UI_FRAME_DIARY_URL, UI_HUD_MEDALLIONS_2X2_URL]) {
    const diskPath = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(diskPath), `Missing HD UI asset: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `HD UI asset too small: ${diskPath}`);
  }
});

test('keyMagentaUiMedallionPixel strips outer/inner #FF00FF while protecting gold, sapphire, indigo book, and cyan lens', () => {
  // Pure magenta and JPEG drift removed (including interior ring pockets)
  assert.equal(keyMagentaUiMedallionPixel(255, 0, 255, 255).a, 0);
  assert.equal(keyMagentaUiMedallionPixel(246, 14, 244, 255).a, 0);

  const protectedColors: Array<[number, number, number]> = [
    [229, 201, 123], // gold frame #E5C97B
    [164, 114, 58],  // leather strap / bronze
    [72, 118, 198],  // sapphire winged bag
    [102, 74, 152],  // purple-indigo celestial book cover
    [140, 218, 242], // bright cyan crystal magnifying lens
    [255, 255, 255], // white sparkles & pages
    [28, 24, 38],    // dark outline
  ];

  for (const [r, g, b] of protectedColors) {
    assert.deepEqual(
      keyMagentaUiMedallionPixel(r, g, b, 255),
      { r, g, b, a: 255 },
      `Medallion color (${r},${g},${b}) must stay opaque`
    );
  }
});

test('isOuterDiaryMagentaPixel matches outer magenta only and protects #0B0F26 navy and gold border', () => {
  assert.equal(isOuterDiaryMagentaPixel(255, 0, 255), true);
  assert.equal(isOuterDiaryMagentaPixel(247, 10, 246), true);

  // Navy panel #0B0F26 and gold frame #E5C97B must NEVER be flood-filled
  assert.equal(isOuterDiaryMagentaPixel(11, 15, 38), false);
  assert.equal(isOuterDiaryMagentaPixel(229, 201, 123), false);
  assert.equal(isOuterDiaryMagentaPixel(42, 79, 170), false); // sapphire corner gem
});

test('computeProjectedTurnOrder projects 6 real SPD turns, responds to buffs/debuffs, and repeats fast units', () => {
  const galaxia = { ...createGalaxiaUnit(), id: 'g1', name: 'Galática', spd: 12, hasActed: false };
  const enemies = createPrologueBattleEnemies();
  const stormy = { ...enemies.find((e) => e.templateId === 'stormy')!, id: 's1', name: 'Stormy', spd: 11 };
  const icy = { ...enemies.find((e) => e.templateId === 'icy')!, id: 'i1', name: 'Icy', spd: 10 };

  const baseOrder = computeProjectedTurnOrder([galaxia, stormy, icy], 'player', 6);
  assert.equal(baseOrder.length, 6);
  assert.equal(baseOrder[0].unitId, 'g1');
  assert.equal(baseOrder[1].unitId, 's1');
  assert.equal(baseOrder[2].unitId, 'i1');
  assert.equal(baseOrder.some((e) => e.isRepeat), true);

  // Stormy buffed with Carga de Tempestade (+4 SPD -> 15) overtakes Galática (12) in next cycle
  const chargedStormy = {
    ...stormy,
    statusEffects: [{ id: 'storm_charge' as const, label: 'Carga de Tempestade', kind: 'buff' as const, turnsRemaining: 2 }],
  };
  const slowGalaxia = {
    ...galaxia,
    hasActed: true,
    statusEffects: [{ id: 'cosmic_slow' as const, label: 'Lentidão Cósmica', kind: 'debuff' as const, turnsRemaining: 2 }],
  };
  const buffedOrder = computeProjectedTurnOrder([slowGalaxia, chargedStormy, icy], 'player', 6);
  assert.equal(buffedOrder[0].unitId, 's1');
  assert.equal(buffedOrder[0].spd, 15);
  const galaxiaNext = buffedOrder.find((e) => e.unitId === 'g1');
  assert.ok(galaxiaNext);
  assert.equal(galaxiaNext.spd, 8);
  // Stormy (SPD 15) must appear at least twice before slow Galática (SPD 8) acts twice
  const stormyCount = buffedOrder.filter((e) => e.unitId === 's1').length;
  assert.ok(stormyCount >= 2, `Expected fast Stormy to repeat in 6 slots, got ${stormyCount}`);
});

test('Journal codex has all 21 characters with ZERO Queen Beryl spoilers and 9 tactical status guides', () => {
  assert.equal(JOURNAL_CHARACTERS.length, 21);
  const expectedIds = [
    'galaxia',
    'sailor_moon',
    'stella',
    'luna',
    'darcy',
    'icy',
    'stormy',
    'tecna',
    'sailor_mercury',
    'sailor_jupiter',
    'mamoru',
    'sailor_v',
    'sailor_venus',
    'artemis',
    'bloom_winx',
    'flora_winx',
    'tuxedo_mask',
    'mayumi_osaka',
    'sailor_mars',
    'musa_winx',
    'mirta',
  ];
  assert.deepEqual(
    JOURNAL_CHARACTERS.map((c) => c.id),
    expectedIds
  );

  for (const char of JOURNAL_CHARACTERS) {
    assert.equal(
      /beryl/i.test(`${char.name} ${char.role} ${char.strengths} ${char.bio} ${char.unlockHint}`),
      false,
      `Spoiler check failed for ${char.id}: must not mention Queen Beryl`
    );
  }

  const expectedStatuses = [
    'blind',
    'hypnosis',
    'freeze',
    'paralyzed',
    'cosmic_slow',
    'mirror_evasion',
    'crystal_armor',
    'storm_charge',
    'cleanse',
  ];
  assert.deepEqual(
    JOURNAL_STATUS_GUIDE.map((s) => s.id),
    expectedStatuses
  );
});

test('Journal missions and codex unlock progression accurately across Prologue to Chapter 3 Base Secreta', () => {
  const prologueUnlocked = getUnlockedCharacterIds({ mode: 'prologue_battle' });
  assert.equal(prologueUnlocked.has('galaxia'), true);
  assert.equal(prologueUnlocked.has('darcy'), true);
  assert.equal(prologueUnlocked.has('icy'), true);
  assert.equal(prologueUnlocked.has('stormy'), true);
  assert.equal(prologueUnlocked.has('mamoru'), false);
  assert.equal(prologueUnlocked.has('sailor_jupiter'), false);

  const baseUnlocked = getUnlockedCharacterIds({
    mode: 'exploration',
    scene: '5c_base',
    crownMamoruMet: true,
  });
  assert.equal(baseUnlocked.size, 11);

  const street2C = computeJournalMissions({
    mode: 'exploration',
    scene: '2a_tokyo',
    scene2CMode: true,
    collectedClassroomSnacks: ['3a_principal:desk_empty_stella'],
    crownSecretDoorOpen: false,
  });
  assert.match(street2C.primary.hint, /Praça Comercial/i);
  assert.equal(street2C.secondary.length, 4);
  assert.equal(street2C.secondary[0].id, 'side_venus_awakening');
  assert.equal(street2C.secondary[0].done, false);
  assert.equal(street2C.secondary[1].progressText?.startsWith('1/'), true);

  const crownOpen = computeJournalMissions({
    mode: 'exploration',
    scene: '5b_crown',
    crownSecretDoorOpen: true,
  });
  assert.match(crownOpen.primary.title, /Base Secreta/i);
  assert.equal(crownOpen.secondary[2].done, true);

  const ch4Scene2DoneUnlocked = getUnlockedCharacterIds({
    mode: 'exploration',
    scene: '4_2_base_secreta',
    ch4Scene2Completed: true,
    sailorVenusAwakened: true,
  });
  assert.equal(ch4Scene2DoneUnlocked.has('sailor_v'), true);
  assert.equal(ch4Scene2DoneUnlocked.has('sailor_venus'), true);
  assert.equal(ch4Scene2DoneUnlocked.has('artemis'), true);

  const ch4Scene2Missions = computeJournalMissions({
    mode: 'exploration',
    scene: '4_2_base_secreta',
    ch4Scene2Completed: true,
    sailorVenusAwakened: true,
  });
  assert.equal(ch4Scene2Missions.primary.done, true);
  assert.match(ch4Scene2Missions.primary.title, /Templo Hikawa/i);
  assert.equal(ch4Scene2Missions.secondary[0].done, true);
});

test('Bestiary catalogs all dark monsters and bosses with valid stats, skills, and progressive unlocks', () => {
  assert.equal(JOURNAL_BESTIARY.length, 16);
  const expectedIds = [
    'shadow_fiend',
    'zenith_drone',
    'darcy',
    'icy',
    'stormy',
    'zenith_robot',
    'mega_trix',
    'beryl',
    'dark_specter',
    'morga',
    'knut',
    'jadeite',
    'minotauro_magix',
    'nephrite',
    'zoisite',
    'kunzite',
  ];
  assert.deepEqual(
    JOURNAL_BESTIARY.map((e) => e.id),
    expectedIds
  );

  for (const entry of JOURNAL_BESTIARY) {
    assert.ok(entry.stats.hp > 0);
    assert.ok(entry.stats.mov > 0);
    assert.ok(entry.stats.spd > 0);
    assert.ok(entry.rewards.xp > 0);
    assert.ok(entry.rewards.coins > 0);
    assert.ok(entry.skills.length >= 1);
    assert.ok(entry.weakness.length > 0);
    assert.ok(entry.strategy.length > 0);
  }

  const prologueBestiary = getUnlockedBestiaryIds({ mode: 'prologue_battle' });
  assert.equal(prologueBestiary.has('darcy'), true);
  assert.equal(prologueBestiary.has('mega_trix'), true);
  assert.equal(prologueBestiary.has('beryl'), true);
  assert.equal(prologueBestiary.has('shadow_fiend'), false);
  assert.equal(prologueBestiary.has('zenith_drone'), false);

  const streetBestiary = getUnlockedBestiaryIds({ mode: 'exploration', scene: '2a_tokyo' });
  assert.equal(streetBestiary.has('shadow_fiend'), true);
  assert.equal(streetBestiary.has('zenith_robot'), false);

  const zenithBestiary = getUnlockedBestiaryIds({ mode: 'exploration', scene: '4b_zenite' });
  assert.equal(zenithBestiary.size, 8);

  const ch4Bestiary = getUnlockedBestiaryIds({ mode: 'exploration', scene: '4_1_telhado_noturno', ch4Scene1Completed: true });
  assert.equal(ch4Bestiary.size, 11);
});

test('Chapter 4 Scene 2 completion hydrates save flags and evolves Sailor V into Sailor Vênus keeping skills', () => {
  const evolved = createSailorVUnit(2, 2, true);
  assert.equal(evolved.templateId, 'sailor_venus');
  assert.equal(evolved.name, 'Sailor Vênus');
  assert.deepEqual(
    evolved.skills.map((s) => s.id),
    SAILOR_V_SKILLS.map((s) => s.id)
  );

  const hydrated = normalizeSavedGameState({
    version: 2,
    savedAt: 1000,
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    ch4Scene1Completed: true,
    ch4Scene2Completed: true,
    units: [createGalaxiaUnit()],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0, coinsEarned: 0 },
  });
  assert.ok(hydrated);
  assert.equal(hydrated.ch4Scene2Completed, true);
  assert.equal(hydrated.sailorVenusAwakened, true);
});

