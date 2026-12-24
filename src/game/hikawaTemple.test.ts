import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CHARACTER_ASSETS, HIKAWA_TEMPLE_ASSETS } from '../config/assetRegistry';
import {
  DETAILED_TRANSFORM_SEQUENCES,
  HERO_EXTENDED_STATE_REGISTRIES,
  applyGreenScreenTransformChromaKeyRgba,
  getDetailedTransformSteps,
} from './crownBasement';
import {
  HIKAWA_GRID_BOUNDS,
  HIKAWA_GRID_COLS,
  HIKAWA_GRID_ROWS,
  HIKAWA_INTRO_SCRIPT,
  HIKAWA_POST_SCRIPT,
  MUSA_WINX_SKILLS,
  SAILOR_MARS_SKILLS,
  createHikawaBattleUnits,
} from './hikawaTemple';
import { getUnlockedBestiaryIds, getUnlockedCharacterIds } from './journalData';
import { normalizeSavedGameState } from './saveAndNpc';
import { createGalaxiaUnit } from './scenarios';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('Hikawa Temple green-screen sprite sheets exist on disk and match asset registry', () => {
  for (const url of [
    HIKAWA_TEMPLE_ASSETS.bgUrl,
    HIKAWA_TEMPLE_ASSETS.heroesSheetUrl,
    HIKAWA_TEMPLE_ASSETS.transformSheetUrl,
    HIKAWA_TEMPLE_ASSETS.bossesSheetUrl,
  ]) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing Hikawa asset: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 100_000, `Hikawa asset unexpectedly small: ${filePath}`);
  }
  assert.equal(HIKAWA_TEMPLE_ASSETS.bgUrl, './assets/aistudio/image_7a722b04.png');
  assert.equal(HIKAWA_GRID_BOUNDS.offsetX, 240);
  assert.equal(HIKAWA_GRID_BOUNDS.offsetY, 306);
  assert.equal(HIKAWA_GRID_BOUNDS.offsetX + HIKAWA_GRID_COLS * HIKAWA_GRID_BOUNDS.tileW, 1040);
  assert.equal(HIKAWA_GRID_BOUNDS.offsetY + HIKAWA_GRID_ROWS * HIKAWA_GRID_BOUNDS.tileH, 570);

  for (const id of [
    'rei_civil',
    'sailor_mars',
    'musa_civil',
    'musa_winx',
    'jadeite',
    'minotauro_magix',
  ]) {
    assert.ok(CHARACTER_ASSETS[id], `Missing CHARACTER_ASSETS entry: ${id}`);
  }
});

test('wing-safe green-screen chroma key preserves Musa translucent green wings, eyes, and Dark Seed violet glow', () => {
  // 5x1 strip: [pure #00FF00, dark outline, Musa mint wing, teal eye, Dark Seed purple lightning]
  const rgba = new Uint8ClampedArray([
    0, 255, 0, 255,      // #00FF00 bg
    18, 22, 24, 255,     // dark outline
    170, 242, 214, 255,  // Musa Magic Winx translucent mint-green wing
    36, 152, 168, 255,   // Rei/Musa eye highlight
    168, 85, 247, 255,   // Jadeite/Minotauro Dark Seed violet lightning
  ]);
  applyGreenScreenTransformChromaKeyRgba(rgba, 5, 1);

  assert.equal(rgba[3], 0, 'Neon green background must be transparent');
  assert.equal(rgba[7], 255, 'Outline must stay opaque');
  assert.equal(rgba[11], 255, 'Musa green wing must stay 100% opaque');
  assert.equal(rgba[15], 255, 'Character eyes must stay opaque');
  assert.equal(rgba[19], 255, 'Dark Seed violet aura must stay opaque');
});

test('Sailor Mars and Musa Magic Winx have full 7-state registries and 6-frame transformation sequences', () => {
  for (const id of ['sailor_mars', 'musa_winx'] as const) {
    const reg = HERO_EXTENDED_STATE_REGISTRIES[id];
    assert.deepEqual(Object.keys(reg), [
      'idle',
      'walk',
      'run',
      'combat_idle',
      'combat_dash',
      'skill_cast',
      'attack',
    ]);
    const seq = DETAILED_TRANSFORM_SEQUENCES[id];
    assert.equal(seq.frameCount, 6);
    assert.equal(seq.rows, 2);
    assert.equal(seq.cols, 6);
    const steps = getDetailedTransformSteps(id);
    assert.equal(steps.length, 6);
  }
  assert.equal(DETAILED_TRANSFORM_SEQUENCES.sailor_mars.particleKind, 'flame');
  assert.equal(DETAILED_TRANSFORM_SEQUENCES.musa_winx.particleKind, 'note');
});

test('Hikawa Temple script covers Atos 1, 2 e 4 faithfully without Tuxedo Mask or Trix', () => {
  const allBeats = [...HIKAWA_INTRO_SCRIPT, ...HIKAWA_POST_SCRIPT];
  assert.equal(HIKAWA_INTRO_SCRIPT.length, 9);
  assert.equal(HIKAWA_POST_SCRIPT.length, 6);

  for (const b of allBeats) {
    assert.equal(/tuxedo|icy|darcy|stormy/i.test(b.speakerName), false);
  }

  assert.equal(HIKAWA_INTRO_SCRIPT[0].reactionIcon, '!');
  assert.equal(HIKAWA_INTRO_SCRIPT[1].reactionIcon, 'note');
  assert.match(HIKAWA_INTRO_SCRIPT[5].text, /Jadeite/i);
  assert.match(HIKAWA_INTRO_SCRIPT[7].text, /Mars Power, Make Up!/i);
  assert.match(HIKAWA_INTRO_SCRIPT[8].text, /Magic Winx!/i);
  assert.equal(HIKAWA_POST_SCRIPT[1].reactionIcon, 'note');
  assert.equal(HIKAWA_POST_SCRIPT[2].reactionIcon, 'heart');
});

test('Hikawa 10x6 battle spawns exact 4 allies and 4 enemies with required Mars and Musa kits', () => {
  assert.equal(HIKAWA_GRID_COLS, 10);
  assert.equal(HIKAWA_GRID_ROWS, 6);

  const units = createHikawaBattleUnits();
  const allies = units.filter((u) => u.faction === 'ally');
  const enemies = units.filter((u) => u.faction === 'enemy');
  assert.equal(allies.length, 4);
  assert.equal(enemies.length, 4);

  assert.deepEqual(
    allies.map((u) => u.templateId),
    ['sailor_moon', 'bloom_winx', 'sailor_mars', 'musa_winx']
  );
  assert.deepEqual(
    enemies.map((u) => u.templateId),
    ['jadeite', 'minotauro_magix', 'dark_specter', 'dark_specter']
  );

  assert.deepEqual(
    SAILOR_MARS_SKILLS.map((s) => s.name),
    ['Akuryo Taisan', 'Mandalas Ardentes', 'Chama da Paixão', 'Serpente de Fogo de Marte']
  );
  assert.deepEqual(
    MUSA_WINX_SKILLS.map((s) => s.name),
    ['Onda Sonora Cortante', 'Harmonia de Melody', 'Dissonância Ensurdecedora', 'Crescendo Sinfônico']
  );
});

test('Hikawa completion hydrates overworld hook and unlocks Journal & Bestiary entries', () => {
  const hydrated = normalizeSavedGameState({
    version: 2,
    savedAt: 2000,
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    hikawaCompleted: true,
    units: [createGalaxiaUnit()],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0, coinsEarned: 0 },
  });
  assert.ok(hydrated);
  assert.equal(hydrated.hikawaCompleted, true);
  assert.equal(hydrated.overworldUnlocked, true);

  const chars = getUnlockedCharacterIds({ mode: 'exploration', hikawaCompleted: true });
  assert.equal(chars.has('sailor_mars'), true);
  assert.equal(chars.has('musa_winx'), true);

  const bestiary = getUnlockedBestiaryIds({ mode: 'exploration', hikawaCompleted: true });
  assert.equal(bestiary.has('jadeite'), true);
  assert.equal(bestiary.has('minotauro_magix'), true);
});
