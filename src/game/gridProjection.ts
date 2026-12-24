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
 * Per-arena 2.5D trapezoid perspective specs calibrated to each 1280x720 artwork's
 * actual floor vanishing lines, curbs, tile geometry, and camera elevation.
 */
const PERSPECTIVE_SPECS: Record<
  string,
  Omit<TacticalGridProjection, 'mode' | 'originX' | 'originY' | 'tileW' | 'tileH'>
> = {
  rua_toquio_battle: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Nearly orthogonal side-view street paving: subtle taper & foreshortening (300px = 50px avg row).
    topY: 348,
    bottomY: 648,
    topWidth: 1040,
    bottomWidth: 1160,
    depthGamma: 1.07,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.05,
  },
  salao_dourado: {
    cols: 19,
    rows: 11,
    centerX: 639,
    // Orthographic palace floor tiles: very gentle 2.5D depth cue aligned to the square marble grid.
    topY: 40,
    bottomY: 716,
    topWidth: 1188,
    bottomWidth: 1228,
    depthGamma: 1.04,
    backSpriteScale: 0.96,
    frontSpriteScale: 1.03,
  },
  praca_comercial_battle: {
    cols: 10,
    rows: 6,
    centerX: 650,
    // Open plaza pavers clear of vending machine, bench, lower-left curb wall, and lower-right roof eave.
    topY: 322,
    bottomY: 572,
    topWidth: 610,
    bottomWidth: 676,
    depthGamma: 1.08,
    backSpriteScale: 0.93,
    frontSpriteScale: 1.05,
  },
  plataforma_zenite_battle: {
    cols: 10,
    rows: 6,
    centerX: 626,
    // Wide-angle 1-point perspective tech deck fanning sharply around the central compass ring.
    topY: 282,
    bottomY: 632,
    topWidth: 850,
    bottomWidth: 1180,
    depthGamma: 1.24,
    backSpriteScale: 0.88,
    frontSpriteScale: 1.1,
  },
  escola_telhado_battle: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Matches the rooftop concrete curb angle inside the stairwell door steps (y~212) and bottom railing (y~566).
    topY: 224,
    bottomY: 540,
    topWidth: 968,
    bottomWidth: 1104,
    depthGamma: 1.12,
    backSpriteScale: 0.91,
    frontSpriteScale: 1.07,
  },
  telhado_noturno_ch4: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Same nocturnal rooftop slab and curb perspective as Juuban School rooftop.
    topY: 224,
    bottomY: 540,
    topWidth: 968,
    bottomWidth: 1104,
    depthGamma: 1.12,
    backSpriteScale: 0.91,
    frontSpriteScale: 1.07,
  },
  templo_hikawa: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Crisp gentle 3/4 stone courtyard between shrine steps (y~288) and torii gate (y~590).
    topY: 292,
    bottomY: 582,
    topWidth: 848,
    bottomWidth: 912,
    depthGamma: 1.06,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  ruas_juuban: {
    cols: 10,
    rows: 6,
    centerX: 620,
    // Horizontal street lanes & crosswalk intersection with very subtle 3/4 taper.
    topY: 310,
    bottomY: 514,
    topWidth: 900,
    bottomWidth: 940,
    depthGamma: 1.04,
    backSpriteScale: 0.95,
    frontSpriteScale: 1.03,
  },
  parque_portal_tokyo: {
    cols: 10,
    rows: 6,
    centerX: 675,
    // Gentle 3/4 park bridge, winding central paths, and portal stone terrace.
    topY: 238,
    bottomY: 562,
    topWidth: 890,
    bottomWidth: 942,
    depthGamma: 1.05,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  praca_magix: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Top-down cobblestone plaza surrounding the crystal fountain, clear of buildings and HUD.
    topY: 268,
    bottomY: 562,
    topWidth: 876,
    bottomWidth: 948,
    depthGamma: 1.07,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  patio_alfea: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Gentle 3/4 stone terrace & cross walkways below castle stairs and above lower hedges.
    topY: 306,
    bottomY: 576,
    topWidth: 864,
    bottomWidth: 924,
    depthGamma: 1.06,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  fonte_rubra: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Sunken rectangular stone training yard framed by straight cyan trim lines.
    topY: 250,
    bottomY: 578,
    topWidth: 816,
    bottomWidth: 880,
    depthGamma: 1.06,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  floresta_negra: {
    cols: 10,
    rows: 6,
    centerX: 620,
    // Top-down dirt clearing bounded by stone ruins, northern cliff, and southern boardwalk.
    topY: 234,
    bottomY: 496,
    topWidth: 764,
    bottomWidth: 814,
    depthGamma: 1.05,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  torre_nebulosa: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Dark stone outer courtyard with magic seal below gargoyle stairs and above parapet.
    topY: 274,
    bottomY: 560,
    topWidth: 780,
    bottomWidth: 840,
    depthGamma: 1.06,
    backSpriteScale: 0.93,
    frontSpriteScale: 1.05,
  },
  coracao_torre_nebulosa: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Near-orthogonal dark tile arena with glowing horizontal stripes below crystal dais.
    topY: 274,
    bottomY: 582,
    topWidth: 936,
    bottomWidth: 992,
    depthGamma: 1.05,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
  laboratorio_torre_nebulosa: {
    cols: 10,
    rows: 6,
    centerX: 640,
    // Near-orthogonal stone alchemy floor tiles below cauldron dais and above southern arch.
    topY: 256,
    bottomY: 568,
    topWidth: 888,
    bottomWidth: 940,
    depthGamma: 1.05,
    backSpriteScale: 0.94,
    frontSpriteScale: 1.04,
  },
};

export function getTacticalGridProjection(
  mapId: string,
  options?: { isPrologue?: boolean; isExploration?: boolean }
): TacticalGridProjection {
  const slot = MAP_ASSETS[mapId];
  const fallbackSlot = MAP_ASSETS.salao_dourado;
  const spec = PERSPECTIVE_SPECS[mapId];
  const tileW = slot?.tileSize ?? 96;
  const tileH = slot?.tileHeight ?? (slot?.tileSize ?? 52);
  const isExploration = Boolean(options?.isExploration);
  const isPrologue = Boolean(options?.isPrologue);

  const enablePerspective =
    Boolean(spec) &&
    !isExploration &&
    (mapId !== 'salao_dourado' || !isPrologue);

  if (enablePerspective && spec) {
    return {
      mode: 'perspective',
      cols: slot?.gridCols ?? spec.cols,
      rows: slot?.gridRows ?? spec.rows,
      originX: slot?.gridOffsetX ?? Math.round(spec.centerX - spec.bottomWidth / 2),
      originY: slot?.gridOffsetY ?? spec.topY,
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

  const resolvedSlot = slot ?? fallbackSlot;
  return {
    mode: 'flat',
    cols: resolvedSlot.gridCols,
    rows: resolvedSlot.gridRows,
    originX: resolvedSlot.gridOffsetX,
    originY: resolvedSlot.gridOffsetY,
    tileW: resolvedSlot.tileSize,
    tileH: resolvedSlot.tileHeight ?? resolvedSlot.tileSize,
    centerX: resolvedSlot.gridOffsetX + (resolvedSlot.gridCols * resolvedSlot.tileSize) / 2,
    topY: resolvedSlot.gridOffsetY,
    bottomY: resolvedSlot.gridOffsetY + resolvedSlot.gridRows * (resolvedSlot.tileHeight ?? resolvedSlot.tileSize),
    topWidth: resolvedSlot.gridCols * resolvedSlot.tileSize,
    bottomWidth: resolvedSlot.gridCols * resolvedSlot.tileSize,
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
