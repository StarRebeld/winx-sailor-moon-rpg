import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getJupiterTransformSteps, sliceTransformGridRects } from './transformSequence.ts';
import {
  ALL_TRANSFORM_HERO_IDS,
  extractBattleTransformQueue,
  filterTransformQueueBySetting,
  getUniversalTransformSteps,
  mapTemplateIdToTransformHeroId,
  UNIVERSAL_TRANSFORM_SEQUENCES,
} from './crownBasement.ts';
import { DEFAULT_SETTINGS, normalizeBattleTransformsMode } from './appHelpers.ts';
import { createHikawaBattleUnits } from './hikawaTemple.ts';
import { buildCh4Scene1Units } from './ch4Scene1.ts';

test('sliceTransformGridRects cuts 3x3 Sailor Jupiter sheet into 9 non-overlapping row-major cells', () => {
  const rects = sliceTransformGridRects(1254, 1254, 3, 3, 0.015);
  assert.equal(rects.length, 9);

  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    assert.equal(r.frameIndex, i);
    assert.equal(r.frameNumber, i + 1);
    assert.equal(r.row, Math.floor(i / 3));
    assert.equal(r.col, i % 3);
    assert.ok(r.sx > 0 || r.col === 0);
    assert.ok(r.sx >= r.col * 418 + 2, 'must trim left seam of each cell');
    assert.ok(r.sx + r.sw <= (r.col + 1) * 418 - 2, 'must trim right seam of each cell');
    assert.ok(r.sy >= r.row * 418 + 2, 'must trim top seam of each cell');
    assert.ok(r.sy + r.sh <= (r.row + 1) * 418 - 2, 'must trim bottom seam of each cell');
    assert.ok(r.sw > 390 && r.sh > 390, 'must preserve full character artwork inside each cell');
  }

  // Ensure strictly zero overlap between any two cells
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const overlapX = a.sx < b.sx + b.sw && a.sx + a.sw > b.sx;
      const overlapY = a.sy < b.sy + b.sh && a.sy + a.sh > b.sy;
      assert.equal(overlapX && overlapY, false, `cells ${i + 1} and ${j + 1} must not overlap`);
    }
  }
});

test('getJupiterTransformSteps plays 9 sequential frames at ~200ms with Mercury SFX rhythm and final pose hold', () => {
  const steps = getJupiterTransformSteps();
  assert.equal(steps.length, 9);
  assert.deepEqual(
    steps.map((s) => s.frameIndex),
    [0, 1, 2, 3, 4, 5, 6, 7, 8]
  );

  for (let i = 0; i < 8; i++) {
    assert.ok(
      steps[i].duration >= 180 && steps[i].duration <= 220,
      `Frame ${i + 1} duration ${steps[i].duration}ms must be within 180-220ms`
    );
  }
  assert.ok(steps[8].duration >= 500, 'Final Frame 9 should hold as closing hero pose');

  // Exact same SFX beat indices as Sailor Mercury (0: flash, 3: cutin, 6: heal, 8: flash)
  assert.equal(steps[0].sfx, 'flash');
  assert.equal(steps[3].sfx, 'cutin');
  assert.equal(steps[6].sfx, 'heal');
  assert.equal(steps[8].sfx, 'flash');
});

test('all 10 heroines are registered in UNIVERSAL_TRANSFORM_SEQUENCES with existing sheet assets and valid steps', () => {
  assert.equal(ALL_TRANSFORM_HERO_IDS.length, 10);
  for (const id of ALL_TRANSFORM_HERO_IDS) {
    const seq = UNIVERSAL_TRANSFORM_SEQUENCES[id];
    assert.ok(seq, `missing sequence for ${id}`);
    const rel = seq.sheetUrl.replace(/^\.\//, '');
    const fullPath = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(fullPath), `sheet missing on disk for ${id}: ${fullPath}`);

    const steps = getUniversalTransformSteps(id);
    assert.equal(steps.length, seq.frameCount, `step count mismatch for ${id}`);
    assert.equal(steps[0].frameIndex, 0, `${id} must start on frame 0 (civil)`);
    assert.equal(steps[steps.length - 1].frameIndex, seq.frameCount - 1, `${id} must end on battle pose`);
    for (const s of steps) {
      assert.ok(s.durationMs > 0, `positive duration required for ${id}`);
    }
  }
});

test('mapTemplateIdToTransformHeroId resolves civil and battle IDs for all 10 heroines', () => {
  const pairs: Array<[string, string]> = [
    ['bunny', 'sailor_moon'],
    ['bunny_civil', 'sailor_moon'],
    ['sailor_moon', 'sailor_moon'],
    ['ami_civil', 'sailor_mercury'],
    ['sailor_mercury', 'sailor_mercury'],
    ['rei_civil', 'sailor_mars'],
    ['sailor_mars', 'sailor_mars'],
    ['makoto_civil', 'sailor_jupiter'],
    ['sailor_jupiter', 'sailor_jupiter'],
    ['minako_civil', 'sailor_venus'],
    ['sailor_v', 'sailor_venus'],
    ['sailor_venus', 'sailor_venus'],
    ['bloom_civil', 'bloom_winx'],
    ['bloom_winx', 'bloom_winx'],
    ['stella_civil', 'stella_winx'],
    ['stella_winx', 'stella_winx'],
    ['flora_civil', 'flora_winx'],
    ['flora_winx', 'flora_winx'],
    ['musa_civil', 'musa_winx'],
    ['musa_winx', 'musa_winx'],
    ['tecna_civil', 'tecna_winx'],
    ['tecna_winx', 'tecna_winx'],
  ];
  for (const [input, expected] of pairs) {
    assert.equal(mapTemplateIdToTransformHeroId(input), expected, `${input} -> ${expected}`);
  }
  assert.equal(mapTemplateIdToTransformHeroId('jadeite'), null);
  assert.equal(mapTemplateIdToTransformHeroId('dark_specter'), null);
  assert.equal(mapTemplateIdToTransformHeroId('tuxedo_mask'), null);
});

test('extractBattleTransformQueue includes ALL deployed heroines in Hikawa Temple and Ch4 Scene 1', () => {
  assert.deepEqual(extractBattleTransformQueue(createHikawaBattleUnits()), [
    'sailor_moon',
    'bloom_winx',
    'sailor_mars',
    'musa_winx',
  ]);
  assert.deepEqual(extractBattleTransformQueue(buildCh4Scene1Units(false)), [
    'sailor_venus',
    'bloom_winx',
    'flora_winx',
  ]);
  assert.deepEqual(
    extractBattleTransformQueue([
      { faction: 'ally', templateId: 'bunny', hp: 10 },
      { faction: 'ally', templateId: 'sailor_moon', hp: 10 }, // duplicate skipped
      { faction: 'ally', templateId: 'stella', hp: 0 }, // defeated skipped
      { faction: 'ally', templateId: 'tuxedo_mask', hp: 50 }, // guest without transform sheet skipped
      { faction: 'enemy', templateId: 'sailor_mars', hp: 10 }, // enemy skipped
      { faction: 'ally', templateId: 'tecna_winx', hp: 20 },
    ]),
    ['sailor_moon', 'tecna_winx']
  );
});

test('filterTransformQueueBySetting handles always, skip_repeat, and off cleanly', () => {
  const queue = ['sailor_moon', 'bloom_winx', 'sailor_mars'] as const;
  assert.equal(DEFAULT_SETTINGS.battleTransforms, 'always');
  assert.equal(normalizeBattleTransformsMode('skip_repeat'), 'skip_repeat');
  assert.equal(normalizeBattleTransformsMode('off'), 'off');
  assert.equal(normalizeBattleTransformsMode('invalid'), 'always');

  assert.deepEqual(filterTransformQueueBySetting(queue, 'always'), [
    'sailor_moon',
    'bloom_winx',
    'sailor_mars',
  ]);
  assert.deepEqual(filterTransformQueueBySetting(queue, 'off'), []);

  const seen = new Set<(typeof ALL_TRANSFORM_HERO_IDS)[number]>();
  assert.deepEqual(filterTransformQueueBySetting(queue, 'skip_repeat', seen), [
    'sailor_moon',
    'bloom_winx',
    'sailor_mars',
  ]);
  assert.deepEqual(
    filterTransformQueueBySetting(['sailor_moon', 'musa_winx', 'bloom_winx'], 'skip_repeat', seen),
    ['musa_winx']
  );
  assert.deepEqual(filterTransformQueueBySetting(queue, 'skip_repeat', seen), []);
});

