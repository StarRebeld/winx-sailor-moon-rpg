import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  applyGreenScreenChromaKeyRgba,
  applyGreenScreenTransformChromaKeyRgba,
  computeFaceCenteredPortraitRect,
  computeStrictGridCellRect,
  CROWN_BASEMENT_ACTOR_ORDER,
  CROWN_BASEMENT_ACTORS,
  CROWN_BASEMENT_ASSETS,
  CROWN_BASEMENT_SCRIPT,
  DETAILED_TRANSFORM_ASSETS,
  DETAILED_TRANSFORM_SEQUENCES,
  FIXED_GREEN_SHEET_SPLITS,
  getDetailedTransformSteps,
  HERO_EXTENDED_STATE_REGISTRIES,
  isChromaGreenBackgroundPixel,
  isChromaGreenTransformBackgroundPixel,
  isChromaGreenTransformPocketPixel,
  resolveActorFacingFlip,
  type ExtendedHeroAnimState,
} from './crownBasement';

test('Crown Basement background and both green-screen (#00FF00) civilian sheets exist on disk', () => {
  for (const url of [
    CROWN_BASEMENT_ASSETS.bgUrl,
    CROWN_BASEMENT_ASSETS.sheet1Url,
    CROWN_BASEMENT_ASSETS.sheet2Url,
  ]) {
    const diskPath = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(diskPath), `Missing Crown Basement asset: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `Asset unexpectedly small: ${diskPath}`);
  }
});

test('Green-screen chroma key removes pure/JPEG #00FF00 while preserving Makoto skirt, Stella top, Flora eyes, and Tecna band', () => {
  // Pure and JPEG-drifted chroma green background
  assert.equal(isChromaGreenBackgroundPixel(0, 255, 0), true);
  assert.equal(isChromaGreenBackgroundPixel(18, 245, 22), true);
  assert.equal(isChromaGreenBackgroundPixel(40, 220, 35), true);

  // Protected character greens & whites must NEVER be flagged as background
  const protectedPixels: Array<[string, number, number, number]> = [
    ['Makoto forest skirt', 74, 128, 72],
    ['Makoto dark skirt fold', 46, 94, 48],
    ['Makoto hair tie', 82, 146, 74],
    ['Flora green eye', 64, 134, 72],
    ['Stella lime halter top', 148, 198, 66],
    ['Stella top highlight', 176, 214, 84],
    ['Tecna lime armband', 132, 198, 96],
    ['Artemis white fur', 250, 250, 252],
    ['Luna dark purple fur', 54, 44, 78],
  ];
  for (const [label, r, g, b] of protectedPixels) {
    assert.equal(
      isChromaGreenBackgroundPixel(r, g, b),
      false,
      `${label} (${r},${g},${b}) must NOT be keyed out`
    );
  }

  // Test full RGBA pass: 5x5 image with neon green border, dark outline, protected Makoto green center,
  // and an isolated enclosed neon green pocket
  const w = 5;
  const h = 5;
  const data = new Uint8ClampedArray(w * h * 4);
  const setPx = (x: number, y: number, r: number, g: number, b: number) => {
    const p = (y * w + x) * 4;
    data[p] = r;
    data[p + 1] = g;
    data[p + 2] = b;
    data[p + 3] = 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) setPx(x, y, 0, 255, 0);
  }
  // Character silhouette with dark outline and Makoto skirt pixel inside
  setPx(1, 1, 20, 20, 20);
  setPx(2, 1, 20, 20, 20);
  setPx(3, 1, 20, 20, 20);
  setPx(1, 2, 20, 20, 20);
  setPx(2, 2, 74, 128, 72); // Makoto forest green skirt
  setPx(3, 2, 20, 20, 20);
  setPx(1, 3, 20, 20, 20);
  setPx(2, 3, 0, 252, 6); // enclosed neon green gap between legs
  setPx(3, 3, 20, 20, 20);

  applyGreenScreenChromaKeyRgba(data, w, h);

  assert.equal(data[(0 * w + 0) * 4 + 3], 0, 'Outer corner green must be transparent');
  assert.equal(data[(2 * w + 2) * 4 + 3], 255, 'Makoto skirt pixel must stay opaque');
  assert.equal(data[(3 * w + 2) * 4 + 3], 0, 'Enclosed neon green pocket must be transparent');
  assert.equal(data[(1 * w + 2) * 4 + 3], 255, 'Dark outline must stay opaque');
});

test('Crown Basement cast has ONLY the 8 civil girls + Luna & Artemis (no Tuxedo Mask) with valid 4x4 cell indices', () => {
  assert.equal(CROWN_BASEMENT_ACTOR_ORDER.length, 10);
  assert.deepEqual(
    CROWN_BASEMENT_ACTOR_ORDER,
    ['bunny', 'ami', 'makoto', 'minako', 'bloom', 'stella', 'flora', 'tecna', 'luna', 'artemis']
  );

  for (const id of CROWN_BASEMENT_ACTOR_ORDER) {
    const actor = CROWN_BASEMENT_ACTORS[id];
    assert.ok(actor);
    assert.notEqual(actor.templateId, 'tuxedo_mask');
    assert.notEqual(actor.templateId, 'mamoru_civil');
    for (const spec of Object.values(actor.frames)) {
      assert.ok(spec.sheet === 1 || spec.sheet === 2);
      assert.ok(spec.row >= 0 && spec.row < 4);
      assert.ok(spec.col >= 0 && spec.col < 4);
    }
  }
});

test('Crown Basement 3-act script preserves exact choreography, speakers, reaction icons, and Musa-only Stella line', () => {
  assert.equal(CROWN_BASEMENT_SCRIPT.length, 10);

  const act1 = CROWN_BASEMENT_SCRIPT.filter((b) => b.act === 1);
  const act2 = CROWN_BASEMENT_SCRIPT.filter((b) => b.act === 2);
  const act3 = CROWN_BASEMENT_SCRIPT.filter((b) => b.act === 3);
  assert.equal(act1.length, 4);
  assert.equal(act2.length, 5);
  assert.equal(act3.length, 1);

  assert.equal(act1[0].speaker, 'bunny');
  assert.equal(act1[0].reactionIcon, 'heart');
  assert.equal(act1[0].effect, 'arrival_walk');

  assert.equal(act1[2].speaker, 'minako');
  assert.equal(act1[2].reactionIcon, 'star');

  // Stella mentions ONLY Musa
  const stellaBeat = act1[3];
  assert.equal(stellaBeat.speaker, 'stella');
  assert.match(stellaBeat.text, /Musa/);
  assert.equal(/Layla|Aisha|Roxy/i.test(stellaBeat.text), false);

  assert.equal(act2[0].speaker, 'tecna');
  assert.equal(act2[0].reactionIcon, '!');
  assert.equal(act2[0].effect, 'red_alert_run');

  assert.equal(act2[1].speaker, 'ami');
  assert.equal(act2[1].pose, 'computer');

  assert.equal(act2[2].speaker, 'bunny');
  assert.equal(act2[2].pose, 'think');
  assert.equal(act2[2].reactionIcon, '?');

  assert.equal(act2[3].speaker, 'luna');
  assert.equal(act2[3].pose, 'jump');
  assert.equal(act2[3].reactionIcon, '!');
  assert.equal(act2[3].effect, 'luna_jump_console');

  assert.equal(act2[4].speaker, 'bloom');
  assert.equal(act2[4].pose, 'fist');

  assert.equal(act3[0].speaker, 'makoto');
  assert.equal(act3[0].pose, 'fist');
  assert.equal(act3[0].effect, 'group_exit_run');
});

test('resolveActorFacingFlip flips sprites horizontally so speakers turn toward conversation partners', () => {
  assert.equal(resolveActorFacingFlip(400, 700, 'right'), false);
  assert.equal(resolveActorFacingFlip(700, 400, 'right'), true);
  assert.equal(resolveActorFacingFlip(400, 700, 'left'), true);
  assert.equal(resolveActorFacingFlip(500, 502, 'right'), false);
});

test('Detailed 6-frame transformation sheets exist on disk and wing-safe chroma key protects Flora green wings & leaves', () => {
  for (const url of [
    DETAILED_TRANSFORM_ASSETS.venusTransformUrl,
    DETAILED_TRANSFORM_ASSETS.winxTransformUrl,
  ]) {
    const diskPath = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(diskPath), `Missing transform sheet: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `Transform sheet too small: ${diskPath}`);
  }

  // Pure/JPEG neon #00FF00 background removed
  assert.equal(isChromaGreenTransformBackgroundPixel(0, 255, 0), true);
  assert.equal(isChromaGreenTransformBackgroundPixel(24, 240, 28), true);
  assert.equal(isChromaGreenTransformPocketPixel(0, 252, 8), true);

  // Flora's pastel mint/lime fairy wings, leaves, bodice gem, eyes, and Bloom's cyan wings must stay protected!
  const protectedTransformPixels: Array<[string, number, number, number]> = [
    ['Flora translucent wing mint', 184, 242, 176],
    ['Flora translucent wing lime highlight', 214, 250, 166],
    ['Flora green leaf', 96, 178, 102],
    ['Flora emerald gem', 56, 162, 110],
    ['Flora green eye', 64, 134, 72],
    ['Bloom cyan-white wing', 164, 238, 250],
    ['Minako golden ribbon glow', 250, 212, 92],
  ];
  for (const [label, r, g, b] of protectedTransformPixels) {
    assert.equal(
      isChromaGreenTransformBackgroundPixel(r, g, b),
      false,
      `${label} (${r},${g},${b}) must NOT be treated as transform background`
    );
    assert.equal(
      isChromaGreenTransformPocketPixel(r, g, b),
      false,
      `${label} (${r},${g},${b}) must NOT be punched out as pocket`
    );
  }

  // Full RGBA pass verifying edge chroma removal + Flora green wing pixel preservation
  const w = 5;
  const h = 5;
  const data = new Uint8ClampedArray(w * h * 4);
  const setPx = (x: number, y: number, r: number, g: number, b: number) => {
    const p = (y * w + x) * 4;
    data[p] = r;
    data[p + 1] = g;
    data[p + 2] = b;
    data[p + 3] = 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) setPx(x, y, 0, 255, 0);
  }
  setPx(2, 2, 184, 242, 176); // Flora pastel green wing pixel surrounded by neon green
  setPx(1, 2, 96, 178, 102);  // Flora green leaf pixel
  setPx(3, 2, 64, 134, 72);   // Flora green eye pixel

  applyGreenScreenTransformChromaKeyRgba(data, w, h);

  assert.equal(data[(0 * w + 0) * 4 + 3], 0, 'Outer corner green must be transparent');
  assert.equal(data[(2 * w + 2) * 4 + 3], 255, 'Flora wing pixel must remain opaque');
  assert.equal(data[(2 * w + 1) * 4 + 3], 255, 'Flora green leaf pixel must remain opaque');
  assert.equal(data[(2 * w + 3) * 4 + 3], 255, 'Flora green eye pixel must remain opaque');
});

test('All 3 heroines register 6-frame transformation steps and all 7 extended animation states', () => {
  const requiredStates: ExtendedHeroAnimState[] = [
    'idle',
    'walk',
    'run',
    'combat_idle',
    'combat_dash',
    'skill_cast',
    'attack',
  ];

  for (const id of ['sailor_venus', 'bloom_winx', 'flora_winx'] as const) {
    const seq = DETAILED_TRANSFORM_SEQUENCES[id];
    assert.equal(seq.frameCount, 6);
    assert.equal(seq.cols, 6);
    assert.ok(seq.rowIndex >= 0 && seq.rowIndex < seq.rows);

    const steps = getDetailedTransformSteps(id);
    assert.equal(steps.length, 6);
    assert.deepEqual(
      steps.map((s) => s.frameIndex),
      [0, 1, 2, 3, 4, 5]
    );
    assert.ok(steps[5].durationMs >= 600, `${id} should hold final pose briefly`);

    const reg = HERO_EXTENDED_STATE_REGISTRIES[id];
    for (const st of requiredStates) {
      const ref = reg[st];
      assert.ok(ref, `Missing state ${st} for ${id}`);
      assert.ok(ref.row >= 0 && ref.row < ref.rows);
      assert.ok(ref.col >= 0 && ref.col < ref.cols);
    }
  }
});

test('computeStrictGridCellRect preserves 100% of bottom edges and insets only internal horizontal seams', () => {
  const c0 = computeStrictGridCellRect(1000, 1000, 4, 4, 0, 0, 1.5);
  const c1 = computeStrictGridCellRect(1000, 1000, 4, 4, 0, 1, 1.5);
  const c3 = computeStrictGridCellRect(1000, 1000, 4, 4, 3, 3, 1.5);

  assert.equal(c0.sx, 0, 'Outer left edge must not be inset');
  assert.equal(c0.sx + c0.sw, 249, 'Internal right seam must inset cleanly');
  assert.equal(c1.sx, 252, 'Internal left seam must inset cleanly');
  assert.equal(c0.sy, 0);
  assert.equal(c0.sy + c0.sh, 250, 'Bottom edge of row 0 must stay 100% intact');
  assert.equal(c3.sx + c3.sw, 1000, 'Outer right edge must not be inset');
  assert.equal(c3.sy + c3.sh, 1000, 'Bottom edge of final row must stay 100% intact');
});

test('FIXED_GREEN_SHEET_SPLITS isolates all cb_sheet1, cb_sheet2, hikawa_heroes, and hikawa_bosses cells without clipping feet or leaking neighbors', () => {
  for (const key of ['cb_sheet1', 'cb_sheet2'] as const) {
    const ov = FIXED_GREEN_SHEET_SPLITS[key];
    assert.ok(ov);
    // Minako row 0 col 0..3 must never be split at x=288 or x=864
    const col0 = computeStrictGridCellRect(1152, 864, 4, 4, 0, 0, 1.5, ov);
    const col3 = computeStrictGridCellRect(1152, 864, 4, 4, 0, 3, 1.5, ov);
    assert.ok(col0.sx <= 180 && col0.sx + col0.sw >= 323, `${key} col0 must cover full Minako/Stella/Bunny`);
    assert.ok(col3.sx <= 833 && col3.sx + col3.sw >= 962, `${key} col3 must cover full Minako/Artemis`);

    // Makoto (cb_sheet1 row 2) and Bloom (cb_sheet2 row 2) feet reach y=645..647
    const makotoRow = computeStrictGridCellRect(1152, 864, 4, 4, 2, 0, 1.5, ov);
    assert.ok(makotoRow.sy <= 440, `${key} row2 top must clear hair`);
    assert.ok(makotoRow.sy + makotoRow.sh >= 648, `${key} row2 bottom must keep 100% of feet/shoes intact`);
  }

  // Hikawa heroes row 0 col 3 must keep full attack swing isolated
  const hhOv = FIXED_GREEN_SHEET_SPLITS.hikawa_heroes;
  const marsAtk = computeStrictGridCellRect(1000, 1000, 4, 4, 1, 3, 1.5, hhOv);
  assert.ok(marsAtk.sx <= 722 && marsAtk.sx + marsAtk.sw >= 940);
});

test('computeFaceCenteredPortraitRect centers a 1:1 bust-up crop squarely on Minako head/face', () => {
  // Typical Minako bounds inside a fixed 220x216 cb_sheet1 cell (head at y=17, shoes at y=212)
  const crop = computeFaceCenteredPortraitRect(
    { minX: 56, minY: 17, maxX: 170, maxY: 212 },
    220,
    216
  );
  assert.equal(crop.sw, crop.sh, 'Portrait crop must be 1:1 square');
  assert.ok(crop.sy <= 17, 'Top of hair/bow must not be clipped');
  assert.ok(crop.sy + crop.sh >= 100, 'Full face and eyes must be inside the portrait crop');
  const faceCenterX = (56 + 170) / 2;
  const cropCenterX = crop.sx + crop.sw / 2;
  assert.ok(Math.abs(cropCenterX - faceCenterX) <= 2, 'Portrait crop must be centered on the face');
});
