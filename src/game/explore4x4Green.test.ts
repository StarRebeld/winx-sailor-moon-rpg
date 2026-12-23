import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHARACTER_ASSETS,
  EXPLORE_4X4_GREEN_ASSETS,
} from '../config/assetRegistry';
import {
  EXPLORE_4X4_CIVIL_ROSTER,
  EXPLORE_4X4_DIRECTION_ROWS,
  HERO_EXTENDED_STATE_REGISTRIES,
  applyGreenScreenChromaKeyRgba,
  getExplore4x4FrameIndex,
  resolveExploreDirection,
} from './crownBasement';
import {
  resolveCharacterFrame,
  type ProcessedCharacterAssets,
} from '../canvas/spriteProcessor';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('explore 4x4 green-screen PNG assets exist on disk and match asset registry', () => {
  const urls = [
    EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl,
    EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl,
    EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl,
    EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl,
    EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl,
  ];
  for (const url of urls) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing asset: ${filePath}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 10_000, `Asset unexpectedly small: ${filePath}`);
  }

  assert.equal(CHARACTER_ASSETS.minako_civil.spriteBundle?.layout, 'explore_4x4_green');
  assert.equal(
    CHARACTER_ASSETS.minako_civil.spriteBundle?.sheet1Url,
    EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl
  );
  assert.equal(CHARACTER_ASSETS.bloom_civil.spriteBundle?.layout, 'explore_4x4_green');
  assert.equal(
    CHARACTER_ASSETS.bloom_civil.spriteBundle?.sheet1Url,
    EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl
  );
  assert.equal(CHARACTER_ASSETS.flora_civil.spriteBundle?.layout, 'explore_4x4_green');
  assert.equal(
    CHARACTER_ASSETS.flora_civil.spriteBundle?.sheet1Url,
    EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl
  );
  assert.equal(CHARACTER_ASSETS.rei_civil.spriteBundle?.layout, 'explore_4x4_green');
  assert.equal(
    CHARACTER_ASSETS.rei_civil.spriteBundle?.sheet1Url,
    EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl
  );
  assert.equal(CHARACTER_ASSETS.musa_civil.spriteBundle?.layout, 'explore_4x4_green');
  assert.equal(
    CHARACTER_ASSETS.musa_civil.spriteBundle?.sheet1Url,
    EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl
  );
  assert.deepEqual(
    EXPLORE_4X4_CIVIL_ROSTER.map((r) => r.templateId),
    ['minako_civil', 'bloom_civil', 'flora_civil', 'rei_civil', 'musa_civil']
  );
});

test('4x4 row mapping strictly matches down/left/right/up and idle/walk indices', () => {
  assert.deepEqual(EXPLORE_4X4_DIRECTION_ROWS, {
    down: 0,
    left: 1,
    right: 2,
    up: 3,
  });

  // Idle (col 0)
  assert.equal(getExplore4x4FrameIndex('down', 0), 0);
  assert.equal(getExplore4x4FrameIndex('left', 0), 4);
  assert.equal(getExplore4x4FrameIndex('right', 0), 8);
  assert.equal(getExplore4x4FrameIndex('up', 0), 12);

  // Smooth walk cycle (cols 1, 2, 3)
  assert.deepEqual(
    [1, 2, 3, 4].map((s) => getExplore4x4FrameIndex('down', s)),
    [2, 3, 1, 2]
  );
  assert.deepEqual(
    [1, 2, 3].map((s) => getExplore4x4FrameIndex('left', s)),
    [6, 7, 5]
  );
  assert.deepEqual(
    [1, 2, 3].map((s) => getExplore4x4FrameIndex('right', s)),
    [10, 11, 9]
  );
  assert.deepEqual(
    [1, 2, 3].map((s) => getExplore4x4FrameIndex('up', s)),
    [14, 15, 13]
  );
});

test('resolveExploreDirection computes accurate 4-way facing from movement deltas', () => {
  assert.equal(resolveExploreDirection(-12, 3, 'down'), 'left');
  assert.equal(resolveExploreDirection(15, -2, 'down'), 'right');
  assert.equal(resolveExploreDirection(2, -18, 'down'), 'up');
  assert.equal(resolveExploreDirection(-1, 20, 'right'), 'down');
  assert.equal(resolveExploreDirection(0, 0, 'up'), 'up');
});

test('green-screen chroma key strips #00FF00 while preserving green eyes and strawberry leaf details', () => {
  // 4x1 strip: [pure #00FF00, dark outline, Flora green-teal eye, Flora strawberry leaf]
  const rgba = new Uint8ClampedArray([
    0, 255, 0, 255,      // pure neon green bg
    20, 25, 22, 255,     // dark outline
    28, 164, 146, 255,   // Flora teal-green eye
    68, 142, 74, 255,    // Flora strawberry green leaf
  ]);
  applyGreenScreenChromaKeyRgba(rgba, 4, 1);

  assert.equal(rgba[3], 0, 'Pure #00FF00 background must be transparent');
  assert.equal(rgba[7], 255, 'Dark outline must remain opaque');
  assert.equal(rgba[11], 255, 'Flora eye must remain opaque');
  assert.equal(rgba[15], 255, 'Flora strawberry leaf must remain opaque');
});

test('resolveCharacterFrame prefers native walk.left without mirroring and falls back cleanly', () => {
  const mk = (tag: string) => ({ tag } as unknown as HTMLCanvasElement);
  const withLeft: ProcessedCharacterAssets = {
    idle: { down: mk('id'), left: mk('il'), right: mk('ir'), up: mk('iu') },
    walk: {
      down: [mk('wd0'), mk('wd1'), mk('wd2')],
      left: [mk('wl0'), mk('wl1'), mk('wl2')],
      right: [mk('wr0'), mk('wr1'), mk('wr2')],
      up: [mk('wu0'), mk('wu1'), mk('wu2')],
    },
    melee: [mk('m0')],
    cast: [mk('c0')],
    damage: [mk('d0')],
    guard: [mk('g0')],
    defeat: [mk('f0')],
    frameWidth: 128,
    frameHeight: 120,
    anchorX: 64,
    anchorY: 112,
    walkFps: 8,
  };

  const nativeLeft = resolveCharacterFrame(withLeft, 'walk', 'left', 0);
  assert.equal((nativeLeft.canvas as unknown as { tag: string }).tag, 'wl0');
  assert.equal(nativeLeft.flipX, false);

  const withoutLeft: ProcessedCharacterAssets = {
    ...withLeft,
    walk: {
      down: withLeft.walk.down,
      right: withLeft.walk.right,
      up: withLeft.walk.up,
    },
  };
  const fallbackLeft = resolveCharacterFrame(withoutLeft, 'walk', 'left', 0);
  assert.equal((fallbackLeft.canvas as unknown as { tag: string }).tag, 'wr0');
  assert.equal(fallbackLeft.flipX, true);
});

test('extended hero state registries point idle and walk to the new 4x4 exploration sheets', () => {
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.sailor_venus.idle.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl
  );
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.bloom_winx.walk.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl
  );
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.flora_winx.walk.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl
  );
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.sailor_mars.idle.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl
  );
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.sailor_mars.walk.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl
  );
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.musa_winx.idle.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl
  );
  assert.equal(
    HERO_EXTENDED_STATE_REGISTRIES.musa_winx.walk.sheetUrl,
    EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl
  );
});
