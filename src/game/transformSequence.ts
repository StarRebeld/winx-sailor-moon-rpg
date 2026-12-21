export interface TransformGridCellRect {
  frameNumber: number; // 1..rows*cols in row-major order
  frameIndex: number; // 0..rows*cols-1
  row: number;
  col: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface TransformStepConfig {
  frameIndex: number;
  duration: number;
  flash: boolean;
  wave: boolean;
  sfx: 'flash' | 'cutin' | 'heal' | null;
}

/**
 * Computes strictly non-overlapping cell rectangles in row-major order
 * (1-2-3 / 4-5-6 / 7-8-9 for a 3x3 sheet), trimming thin grid borders cleanly.
 */
export function sliceTransformGridRects(
  width: number,
  height: number,
  rows: number,
  cols: number,
  insetRatio = 0.015
): TransformGridCellRect[] {
  const safeRows = Math.max(1, Math.floor(rows));
  const safeCols = Math.max(1, Math.floor(cols));
  const cellW = Math.floor(width / safeCols);
  const cellH = Math.floor(height / safeRows);
  const padX = Math.max(2, Math.floor(cellW * insetRatio));
  const padY = Math.max(2, Math.floor(cellH * insetRatio));
  const rects: TransformGridCellRect[] = [];

  for (let r = 0; r < safeRows; r++) {
    for (let c = 0; c < safeCols; c++) {
      const idx = r * safeCols + c;
      const sx = c * cellW + padX;
      const sy = r * cellH + padY;
      const sw = Math.max(1, cellW - padX * 2);
      const sh = Math.max(1, cellH - padY * 2);
      rects.push({
        frameNumber: idx + 1,
        frameIndex: idx,
        row: r,
        col: c,
        sx,
        sy,
        sw,
        sh,
      });
    }
  }
  return rects;
}

/**
 * Builds the 9-frame transformation playback schedule matching Sailor Mercury's
 * flash/SFX/shockwave rhythm. Sailor Jupiter plays fluently at 200ms per frame
 * (within 180-220ms) and holds briefly on Frame 9 (final pose).
 */
export function getJupiterTransformSteps(): TransformStepConfig[] {
  return [
    { frameIndex: 0, duration: 200, flash: true, wave: true, sfx: 'flash' },
    { frameIndex: 1, duration: 200, flash: false, wave: false, sfx: null },
    { frameIndex: 2, duration: 200, flash: false, wave: true, sfx: null },
    { frameIndex: 3, duration: 200, flash: false, wave: false, sfx: 'cutin' },
    { frameIndex: 4, duration: 200, flash: false, wave: true, sfx: null },
    { frameIndex: 5, duration: 200, flash: false, wave: false, sfx: null },
    { frameIndex: 6, duration: 200, flash: true, wave: true, sfx: 'heal' },
    { frameIndex: 7, duration: 200, flash: false, wave: false, sfx: null },
    { frameIndex: 8, duration: 640, flash: true, wave: true, sfx: 'flash' },
  ];
}

/**
 * Builds Tecna's 6-frame Magic Winx playback schedule (2 columns x 3 rows,
 * reading left->right, top->bottom) at ~220ms per frame with a brief pose hold.
 */
export function getTecnaTransformSteps(): TransformStepConfig[] {
  return [
    { frameIndex: 0, duration: 220, flash: true, wave: true, sfx: 'flash' },
    { frameIndex: 1, duration: 220, flash: false, wave: false, sfx: null },
    { frameIndex: 2, duration: 220, flash: true, wave: true, sfx: 'cutin' },
    { frameIndex: 3, duration: 220, flash: false, wave: false, sfx: null },
    { frameIndex: 4, duration: 220, flash: false, wave: true, sfx: null },
    { frameIndex: 5, duration: 440, flash: true, wave: true, sfx: 'flash' },
  ];
}

/** Matches pure outer #FF00FF chroma-key background pixels with safe compression tolerance. */
export function isOuterMagentaKeyPixel(r: number, g: number, b: number): boolean {
  return r >= 188 && b >= 178 && g <= 98 && r - g >= 112 && b - g >= 102;
}

/**
 * Removes ONLY outer-border-connected #FF00FF background pixels via BFS flood-fill,
 * then applies gentle edge anti-aliasing and magenta despill strictly along pixels
 * touching the removed outer mask. Internal magenta-pink hair, lilac suit pixels,
 * and enclosed accents remain completely untouched.
 */
export function stripOuterMagentaFloodFillRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const total = width * height;
  if (total <= 0) return;

  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (data[p + 3] === 0 || isOuterMagentaKeyPixel(data[p], data[p + 1], data[p + 2])) {
      removed[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    if (height > 1) trySeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(0, y);
    if (width > 1) trySeed(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < width) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < height) trySeed(x, y + 1);
  }

  // Zero alpha strictly on flood-removed outer background pixels
  for (let idx = 0; idx < total; idx++) {
    if (removed[idx]) {
      data[idx * 4 + 3] = 0;
    }
  }

  // Gentle 2-pass edge smoothing & magenta despill ONLY on pixels adjacent to the outer mask
  for (let pass = 0; pass < 2; pass++) {
    const passAdjusted: number[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (removed[idx]) continue;
        const p = idx * 4;
        if (data[p + 3] === 0) continue;

        const touchesOuter =
          (x > 0 && removed[idx - 1]) ||
          (x + 1 < width && removed[idx + 1]) ||
          (y > 0 && removed[idx - width]) ||
          (y + 1 < height && removed[idx + width]);
        if (!touchesOuter) continue;

        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const excessR = r - g;
        const excessB = b - g;
        if (r >= 135 && b >= 130 && excessR >= 45 && excessB >= 40) {
          const strength = Math.max(0, Math.min(1, (Math.min(excessR, excessB) - 35) / 145));
          // Remove very strong halo fringes on outer edge and soften mid-fringes
          if (pass === 0 && excessR >= 100 && excessB >= 95 && g <= 115) {
            data[p + 3] = 0;
            passAdjusted.push(idx);
          } else {
            const targetAlpha = Math.round(data[p + 3] * (1 - strength * 0.65));
            data[p + 3] = Math.min(data[p + 3], Math.max(0, targetAlpha));
            // Suppress neon magenta spill along the contour without mutating interior colors
            const cap = g + 42;
            if (data[p] > cap) data[p] = Math.round(r - (r - cap) * strength * 0.65);
            if (data[p + 2] > cap) data[p + 2] = Math.round(b - (b - cap) * strength * 0.65);
          }
        }
      }
    }
    for (const idx of passAdjusted) {
      removed[idx] = 1;
    }
  }
}
