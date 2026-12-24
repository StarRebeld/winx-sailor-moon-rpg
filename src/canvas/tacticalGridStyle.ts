import {
  type TacticalGridProjection,
  getRegionQuad,
  getTileQuad,
  gridToWorld,
  traceQuadPath,
} from '../game/gridProjection';
import { drawUnitDepthShadow } from './hd25dLighting';

export interface GridTileOverlayStyle {
  tiles: ReadonlyArray<{ x: number; y: number }>;
  fill: string;
  stroke: string;
  highlightTop?: boolean;
}

/**
 * Desenha a grade tática 10x6 em perspectiva 2.5D exatamente no padrão do Telhado da Escola Juuban:
 * fundo translúcido sutil, linhas finas creme-douradas e moldura externa dourada.
 */
export function drawSchoolStandardGridFrame(
  ctx: CanvasRenderingContext2D,
  proj: TacticalGridProjection,
  options?: { isZenith?: boolean }
): void {
  const isZenith = Boolean(options?.isZenith);
  const arenaQuad = getRegionQuad(0, 0, proj.cols, proj.rows, proj);

  ctx.save();
  traceQuadPath(ctx, arenaQuad);
  ctx.fillStyle = isZenith ? 'rgba(14, 116, 144, 0.09)' : 'rgba(30, 27, 46, 0.11)';
  ctx.fill();

  ctx.strokeStyle = isZenith ? 'rgba(103, 232, 249, 0.45)' : 'rgba(254, 249, 195, 0.48)';
  ctx.lineWidth = isZenith ? 1.35 : 1.25;

  for (let gy = 0; gy <= proj.rows; gy++) {
    const p0 = gridToWorld(0, gy, proj);
    const p1 = gridToWorld(proj.cols, gy, proj);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  for (let gx = 0; gx <= proj.cols; gx++) {
    const p0 = gridToWorld(gx, 0, proj);
    const p1 = gridToWorld(gx, proj.rows, proj);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  traceQuadPath(ctx, arenaQuad);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Desenha destaques de casas (alcance, ameaça, ataque, cura, AoE) no padrão 2.5D da Escola Juuban.
 */
export function drawSchoolStandardTileOverlay(
  ctx: CanvasRenderingContext2D,
  proj: TacticalGridProjection,
  style: GridTileOverlayStyle
): void {
  if (style.tiles.length === 0) return;
  const highlightTop = style.highlightTop ?? true;

  ctx.save();
  for (const t of style.tiles) {
    if (t.x < 0 || t.y < 0 || t.x >= proj.cols || t.y >= proj.rows) continue;
    const outerQuad = getTileQuad(t.x, t.y, proj, 0.035);
    const innerQuad = getTileQuad(t.x, t.y, proj, 0.06);

    traceQuadPath(ctx, outerQuad);
    ctx.fillStyle = style.fill;
    ctx.fill();

    traceQuadPath(ctx, innerQuad);
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (highlightTop) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(innerQuad[0].x, innerQuad[0].y + 1);
      ctx.lineTo(innerQuad[1].x, innerQuad[1].y + 1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Desenha o cursor de hover dourado sobre a casa sob o ponteiro (padrão Escola Juuban).
 */
export function drawSchoolStandardHoverCursor(
  ctx: CanvasRenderingContext2D,
  proj: TacticalGridProjection,
  hoveredTile: { x: number; y: number } | null
): void {
  if (!hoveredTile) return;
  if (
    hoveredTile.x < 0 ||
    hoveredTile.y < 0 ||
    hoveredTile.x >= proj.cols ||
    hoveredTile.y >= proj.rows
  ) {
    return;
  }
  const hovQuad = getTileQuad(hoveredTile.x, hoveredTile.y, proj, 0.03);
  ctx.save();
  traceQuadPath(ctx, hovQuad);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Desenha a sombra de profundidade e os anéis de facção/seleção sob os pés da unidade
 * exatamente no padrão visual do Telhado da Escola Juuban.
 */
export function drawSchoolStandardUnitFeet(
  ctx: CanvasRenderingContext2D,
  worldX: number,
  feetY: number,
  options: {
    faction: 'ally' | 'enemy';
    isSelected: boolean;
    hasActed: boolean;
    timeSec: number;
    depthScale?: number;
  }
): void {
  const s = options.depthScale ?? 1;
  const rx = 25 * s;
  const ry = 9 * s;
  const ringY = feetY;

  drawUnitDepthShadow(ctx, 'escola_telhado_battle', worldX, ringY, rx, ry, false);

  ctx.save();
  if (options.isSelected) {
    const pulse = 1 + 0.09 * Math.sin(options.timeSec * 6.5);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.ellipse(worldX, ringY, rx * 1.18 * pulse, ry * 1.24 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.ellipse(worldX, ringY, rx * 1.05, ry * 1.08, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (options.faction === 'ally') {
    if (options.hasActed) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.6 * s;
    } else {
      const pulse = 0.65 + 0.35 * Math.sin(options.timeSec * 4);
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + pulse * 0.35).toFixed(3)})`;
      ctx.lineWidth = 2 * s;
    }
    ctx.beginPath();
    ctx.ellipse(worldX, ringY, rx * 0.94, ry * 0.96, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(worldX, ringY, rx * 0.96, ry * 0.98, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
