import test from 'node:test';
import assert from 'node:assert/strict';
import { getJupiterTransformSteps, sliceTransformGridRects } from './transformSequence.ts';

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
