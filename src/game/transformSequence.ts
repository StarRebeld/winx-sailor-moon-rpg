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
