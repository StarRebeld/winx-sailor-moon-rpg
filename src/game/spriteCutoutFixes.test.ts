import assert from 'node:assert/strict';
import test from 'node:test';
import { removeStellaEnclosedWhiteIslandsRgba } from './combatVfxHelpers';

test('removeStellaEnclosedWhiteIslandsRgba clears large dark-outline-bounded pure-white islands while preserving small eye sparkles and warm highlights', () => {
  const w = 24;
  const h = 24;
  const data = new Uint8ClampedArray(w * h * 4);

  // Fill canvas with dark outline pixels (opaque, luminance < 135)
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = 40;
    data[i * 4 + 1] = 30;
    data[i * 4 + 2] = 50;
    data[i * 4 + 3] = 255;
  }

  // 1) Large 8x8 (= 64 px >= 45) pure-white island enclosed by dark outline (gap between arms/scepter)
  for (let y = 2; y < 10; y++) {
    for (let x = 2; x < 10; x++) {
      const p = (y * w + x) * 4;
      data[p] = 252;
      data[p + 1] = 252;
      data[p + 2] = 252;
      data[p + 3] = 255;
    }
  }

  // 2) Small 3x3 (= 9 px < 45) pure-white dot (eye highlight / sclera glint)
  for (let y = 14; y < 17; y++) {
    for (let x = 3; x < 6; x++) {
      const p = (y * w + x) * 4;
      data[p] = 255;
      data[p + 1] = 255;
      data[p + 2] = 255;
      data[p + 3] = 255;
    }
  }

  // 3) Large 8x8 warm golden scepter highlight (R=255, G=248, B=210 -> B <= 245, chroma > 10)
  for (let y = 13; y < 21; y++) {
    for (let x = 13; x < 21; x++) {
      const p = (y * w + x) * 4;
      data[p] = 255;
      data[p + 1] = 248;
      data[p + 2] = 210;
      data[p + 3] = 255;
    }
  }

  const cleared = removeStellaEnclosedWhiteIslandsRgba(data, w, h, 45);
  assert.equal(cleared, 64, 'Expected only the 8x8 pure-white enclosed gap to be cleared');

  // Island center is transparent
  assert.equal(data[(5 * w + 5) * 4 + 3], 0);
  // Eye sparkle stays opaque
  assert.equal(data[(15 * w + 4) * 4 + 3], 255);
  // Warm scepter glow stays opaque
  assert.equal(data[(16 * w + 16) * 4 + 3], 255);
  // Dark outline stays opaque
  assert.equal(data[(1 * w + 5) * 4 + 3], 255);
});
