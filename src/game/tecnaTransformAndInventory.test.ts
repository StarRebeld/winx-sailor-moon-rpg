import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getTecnaTransformSteps,
  isOuterMagentaKeyPixel,
  sliceTransformGridRects,
  stripOuterMagentaFloodFillRgba,
} from './transformSequence';
import { TRANSFORM_ASSETS } from '../config/assetRegistry';
import { SHOP_CATALOG, applyItemToUnit, consumeInventoryItem } from './economy';
import { createTecnaWinxUnit } from './scenarios';

test('Tecna 2x3 transformation sheet is registered with relative path, exists on disk, and slices 3 rows x 2 cols', () => {
  assert.ok(TRANSFORM_ASSETS.tecna_winx_transform.includes('image_04ea3cf7.png'));
  assert.ok(
    !TRANSFORM_ASSETS.tecna_winx_transform.startsWith('/assets/'),
    'Asset URL must stay relative for GitHub Pages subpath hosting'
  );
  assert.ok(fs.existsSync('public/assets/aistudio/image_04ea3cf7.png'));

  const rects = sliceTransformGridRects(667, 1000, 3, 2, 0.008);
  assert.equal(rects.length, 6);
  // Left->right, top->bottom reading order
  assert.deepEqual(
    rects.map((r) => [r.row, r.col]),
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 0],
      [2, 1],
    ]
  );
  for (let i = 0; i < rects.length; i++) {
    assert.equal(rects[i].frameIndex, i);
    assert.ok(rects[i].sw > 300 && rects[i].sh > 300);
  }
});

test('getTecnaTransformSteps plays 6 sequential frames at ~220ms with final pose hold', () => {
  const steps = getTecnaTransformSteps();
  assert.equal(steps.length, 6);
  assert.deepEqual(
    steps.map((s) => s.frameIndex),
    [0, 1, 2, 3, 4, 5]
  );
  for (let i = 0; i < 5; i++) {
    assert.equal(steps[i].duration, 220);
  }
  assert.ok(steps[5].duration >= 220);
  assert.equal(steps[5].flash, true);
  assert.equal(steps[5].wave, true);
});

test('stripOuterMagentaFloodFillRgba removes outer #FF00FF while protecting internal magenta-pink hair and lilac suit', () => {
  // 7x7 synthetic cell: outer #FF00FF frame around a solid lilac shield containing
  // magenta-pink hair pixels and an enclosed #FF00FF pixel
  const w = 7;
  const h = 7;
  const data = new Uint8ClampedArray(w * h * 4);
  const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
    const p = (y * w + x) * 4;
    data[p] = r;
    data[p + 1] = g;
    data[p + 2] = b;
    data[p + 3] = a;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      setPx(x, y, 254, 6, 252); // Outer #FF00FF background
    }
  }
  // Inner solid contour (dark slate outline) from x=1..5, y=1..5
  for (let y = 1; y <= 5; y++) {
    for (let x = 1; x <= 5; x++) {
      setPx(x, y, 42, 40, 72);
    }
  }
  // Tecna magenta-pink hair inside
  setPx(2, 2, 215, 107, 156);
  // Tecna lilac uniform inside
  setPx(3, 3, 195, 155, 220);
  // Enclosed pure magenta island inside (must remain untouched by outer-border flood fill!)
  setPx(4, 4, 255, 0, 255);

  assert.equal(isOuterMagentaKeyPixel(254, 6, 252), true);
  assert.equal(isOuterMagentaKeyPixel(215, 107, 156), false);
  assert.equal(isOuterMagentaKeyPixel(195, 155, 220), false);

  stripOuterMagentaFloodFillRgba(data, w, h);

  // Outer corner cleared
  assert.equal(data[(0 * w + 0) * 4 + 3], 0);
  assert.equal(data[(6 * w + 6) * 4 + 3], 0);
  // Outline, hair, lilac suit, and enclosed inner magenta pixel preserved 100%
  assert.equal(data[(1 * w + 1) * 4 + 3], 255);
  assert.equal(data[(2 * w + 2) * 4 + 3], 255);
  assert.equal(data[(3 * w + 3) * 4 + 3], 255);
  assert.equal(data[(4 * w + 4) * 4 + 3], 255);
});

test('Juuban classroom snacks restore HP/MP cleanly on allies and decrement inventory', () => {
  const melonpan = { ...SHOP_CATALOG.find((i) => i.id === 'melonpan')!, quantity: 2 };
  const cereais = { ...SHOP_CATALOG.find((i) => i.id === 'cereais')!, quantity: 1 };
  const chocolate = { ...SHOP_CATALOG.find((i) => i.id === 'chocolate')!, quantity: 1 };

  const woundedTecna = {
    ...createTecnaWinxUnit(1, 1),
    hp: 20,
    mp: 10,
  };

  const r1 = applyItemToUnit(woundedTecna, melonpan);
  assert.equal(r1.healedHp, Math.min(50, woundedTecna.maxHp - 20));
  assert.equal(r1.healedMp, 0);

  const r2 = applyItemToUnit(woundedTecna, cereais);
  assert.equal(r2.healedHp, Math.min(30, woundedTecna.maxHp - 20));
  assert.equal(r2.healedMp, Math.min(15, woundedTecna.maxMp - 10));

  const r3 = applyItemToUnit(woundedTecna, chocolate);
  assert.equal(r3.healedHp, 0);
  assert.equal(r3.healedMp, Math.min(40, woundedTecna.maxMp - 10));

  const afterUse = consumeInventoryItem([melonpan, cereais], 'cereais');
  assert.equal(afterUse.length, 1);
  assert.equal(afterUse[0].id, 'melonpan');
  assert.equal(afterUse[0].quantity, 2);
});
