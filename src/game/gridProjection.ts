import { MAP_ASSETS } from '../config/assetRegistry';
import type { GridPoint } from './types';

export interface WorldPoint {
  x: number;
  y: number;
}

export interface TacticalGridProjection {
  mode: 'flat' | 'perspective';
  cols: number;
  rows: number;
  /** Flat-mode parameters */
  originX: number;
  originY: number;
  tileW: number;
  tileH: number;
  /** Perspective trapezoid parameters (used when mode === 'perspective') */
  centerX: number;
  topY: number;
  bottomY: number;
  topWidth: number;
  bottomWidth: number;
  /** >1 makes front rows progressively taller than back rows (2.5D foreshortening) */
  depthGamma: number;
  /** Subtle sprite/ring scale interpolation from back (ny=0) to front (ny=1) */
  backSpriteScale: number;
  frontSpriteScale: number;
}

export type TileQuad = [WorldPoint, WorldPoint, WorldPoint, WorldPoint];

/**
 * Balanced 2.5D trapezoid perspective specs (Jeanne d'Arc / Final Fantasy Tactics feel)
 * with ~20% taller visual rows for comfortable thumb tapping on mobile landscape.
 */
const PERSPECTIVE_SPECS: Record<
  string,
  Omit<TacticalGridProjection, 'mode' | 'originX' | 'originY' | 'tileW' | 'tileH'>
> = {
  rua_toquio_battle: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Previously y=364..616 (252px, 42px/row). Now 302px total (~50.3px avg, +20% taller).
    topY: 334,
    bottomY: 636,
    topWidth: 880,
    bottomWidth: 1080,
    depthGamma: 1.18,
    backSpriteScale: 0.91,
    frontSpriteScale: 1.07,
  },
  salao_dourado: {
    cols: 19,
    rows: 11,
    centerX: 639,
    // Full hall framed inside 1280x720 with balanced trapezoid narrowing toward the throne.
    topY: 36,
    bottomY: 716,
    topWidth: 1060,
    bottomWidth: 1268,
    depthGamma: 1.16,
    backSpriteScale: 0.92,
    frontSpriteScale: 1.06,
  },
  praca_comercial_battle: {
    cols: 10,
    rows: 6,
    centerX: 615,
    topY: 325,
    bottomY: 608,
    topWidth: 680,
    bottomWidth: 860,
    depthGamma: 1.18,
    backSpriteScale: 0.9,
    frontSpriteScale: 1.06,
  },
  plataforma_zenite_battle: {
    cols: 10,
    rows: 6,
    centerX: 640,
    topY: 318,
    bottomY: 632,
    topWidth: 860,
    bottomWidth: 1120,
    depthGamma: 1.18,
    backSpriteScale: 0.9,
    frontSpriteScale: 1.08,
  },
  escola_telhado_battle: {
    cols: 10,
    rows: 6,
    centerX: 640,
    topY: 205,
    bottomY: 558,
    topWidth: 940,
    bottomWidth: 1120,
    depthGamma: 1.16,
    backSpriteScale: 0.9,
    frontSpriteScale: 1.07,
  },
};

export function getTacticalGridProjection(
  mapId: string,
  options?: { isPrologue?: boolean; isExploration?: boolean }
): TacticalGridProjection {
  const slot = MAP_ASSETS[mapId] ?? MAP_ASSETS.salao_dourado;
  const tileW = slot.tileSize;
  const tileH = slot.tileHeight ?? slot.tileSize;
  const isExploration = Boolean(options?.isExploration);
  const isPrologue = Boolean(options?.isPrologue);

  const spec = PERSPECTIVE_SPECS[mapId];
  const enablePerspective =
    Boolean(spec) &&
    !isExploration &&
    (mapId === 'rua_toquio_battle' ||
      mapId === 'praca_comercial_battle' ||
      mapId === 'plataforma_zenite_battle' ||
      mapId === 'escola_telhado_battle' ||
      !isPrologue);

  if (enablePerspective && spec) {
    return {
      mode: 'perspective',
      cols: slot.gridCols,
      rows: slot.gridRows,
      originX: slot.gridOffsetX,
      originY: slot.gridOffsetY,
      tileW,
      tileH,
      centerX: spec.centerX,
      topY: spec.topY,
      bottomY: spec.bottomY,
      topWidth: spec.topWidth,
      bottomWidth: spec.bottomWidth,
      depthGamma: spec.depthGamma,
      backSpriteScale: spec.backSpriteScale,
      frontSpriteScale: spec.frontSpriteScale,
    };
  }

  return {
    mode: 'flat',
    cols: slot.gridCols,
    rows: slot.gridRows,
    originX: slot.gridOffsetX,
    originY: slot.gridOffsetY,
    tileW,
    tileH,
    centerX: slot.gridOffsetX + (slot.gridCols * tileW) / 2,
    topY: slot.gridOffsetY,
    bottomY: slot.gridOffsetY + slot.gridRows * tileH,
    topWidth: slot.gridCols * tileW,
    bottomWidth: slot.gridCols * tileW,
    depthGamma: 1,
    backSpriteScale: 1,
    frontSpriteScale: 1,
  };
}

/**
 * Forward projection from continuous grid coordinates (u, v) to 1280x720 world pixels.
 * u=0..cols (left→right), v=0..rows (back/top→front/bottom).
 */
export function gridToWorld(
  u: number,
  v: number,
  proj: TacticalGridProjection
): WorldPoint {
  if (proj.mode === 'flat') {
    return {
      x: proj.originX + u * proj.tileW,
      y: proj.originY + v * proj.tileH,
    };
  }

  const ny = v / proj.rows;
  const clampedSign = ny < 0 ? -1 : 1;
  const depthFactor = clampedSign * Math.pow(Math.abs(ny), proj.depthGamma);
  const y = proj.topY + (proj.bottomY - proj.topY) * depthFactor;

  // Row width follows the screen-space depth fraction so side edges are perfectly straight lines!
  const rowWidth = proj.topWidth + (proj.bottomWidth - proj.topWidth) * depthFactor;
  const nx = u / proj.cols - 0.5;
  const x = proj.centerX + nx * rowWidth;
  return { x, y };
}

export function gridCenterToWorld(
  tile: { x: number; y: number },
  proj: TacticalGridProjection
): WorldPoint {
  return gridToWorld(tile.x + 0.5, tile.y + 0.5, proj);
}

/**
 * Exact closed-form inverse of gridToWorld.
 * Maps a world coordinate (wx, wy) back to continuous grid coordinates (u, v).
 * Returns null if outside the trapezoid grid bounds.
 */
export function worldToGrid(
  wx: number,
  wy: number,
  proj: TacticalGridProjection,
  clampToBounds = true
): { gx: number; gy: number; u: number; v: number } | null {
  let u: number;
  let v: number;

  if (proj.mode === 'flat') {
    u = (wx - proj.originX) / proj.tileW;
    v = (wy - proj.originY) / proj.tileH;
  } else {
    const totalH = proj.bottomY - proj.topY;
    if (totalH <= 0) return null;
    const depthFactor = (wy - proj.topY) / totalH;
    if (clampToBounds && (depthFactor < 0 || depthFactor >= 1)) {
      return null;
    }
    const rowWidth = proj.topWidth + (proj.bottomWidth - proj.topWidth) * depthFactor;
    if (rowWidth <= 0) return null;
    const nx = (wx - proj.centerX) / rowWidth;
    u = (nx + 0.5) * proj.cols;
    const absD = Math.abs(depthFactor);
    const signD = depthFactor < 0 ? -1 : 1;
    const ny = signD * Math.pow(absD, 1 / proj.depthGamma);
    v = ny * proj.rows;
  }

  const gx = Math.floor(u);
  const gy = Math.floor(v);

  if (clampToBounds && (gx < 0 || gy < 0 || gx >= proj.cols || gy >= proj.rows)) {
    return null;
  }
  return { gx, gy, u, v };
}

/**
 * Strict feet-only tile picking: ALWAYS returns the exact grid cell beneath the
 * pointer with ZERO upward sprite bounding-box expansion. Clicking a character's
 * head, hair, staff, or HP bar extending into the row above picks that upper tile.
 */
export function pickStrictFeetTile(
  wx: number,
  wy: number,
  proj: TacticalGridProjection
): GridPoint | null {
  const hit = worldToGrid(wx, wy, proj, true);
  if (!hit) return null;
  return { x: hit.gx, y: hit.gy };
}

/**
 * Returns the 4 world-pixel corners of a cell [TL, TR, BR, BL] with optional
 * normalized inset (e.g. 0.04) for crisp padding inside each trapezoid.
 */
export function getTileQuad(
  gx: number,
  gy: number,
  proj: TacticalGridProjection,
  insetNorm = 0
): TileQuad {
  const i = Math.max(0, Math.min(0.4, insetNorm));
  return [
    gridToWorld(gx + i, gy + i, proj),
    gridToWorld(gx + 1 - i, gy + i, proj),
    gridToWorld(gx + 1 - i, gy + 1 - i, proj),
    gridToWorld(gx + i, gy + 1 - i, proj),
  ];
}

/**
 * Returns the 4 world-pixel corners of a rectangular region of tiles [x0..x1, y0..y1].
 */
export function getRegionQuad(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  proj: TacticalGridProjection
): TileQuad {
  return [
    gridToWorld(x0, y0, proj),
    gridToWorld(x1, y0, proj),
    gridToWorld(x1, y1, proj),
    gridToWorld(x0, y1, proj),
  ];
}

export function traceQuadPath(ctx: CanvasRenderingContext2D, quad: TileQuad): void {
  ctx.beginPath();
  ctx.moveTo(quad[0].x, quad[0].y);
  ctx.lineTo(quad[1].x, quad[1].y);
  ctx.lineTo(quad[2].x, quad[2].y);
  ctx.lineTo(quad[3].x, quad[3].y);
  ctx.closePath();
}

export function getGridDepthScale(
  renderY: number,
  proj: TacticalGridProjection
): number {
  if (proj.mode === 'flat') return 1;
  const ny = Math.max(0, Math.min(1, (renderY + 0.5) / proj.rows));
  return proj.backSpriteScale + (proj.frontSpriteScale - proj.backSpriteScale) * ny;
}

export function getTileLocalSize(
  renderY: number,
  proj: TacticalGridProjection
): { width: number; height: number } {
  if (proj.mode === 'flat') {
    return { width: proj.tileW, height: proj.tileH };
  }
  const topEdge = gridToWorld(0, renderY, proj);
  const rightEdge = gridToWorld(1, renderY, proj);
  const bottomEdge = gridToWorld(0, renderY + 1, proj);
  return {
    width: Math.max(12, Math.abs(rightEdge.x - topEdge.x)),
    height: Math.max(12, Math.abs(bottomEdge.y - topEdge.y)),
  };
}
