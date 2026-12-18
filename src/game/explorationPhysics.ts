import type { Direction, GridPoint, MapConfig } from './types';
import { isPassableTerrain } from './tacticalLogic';

export const HOUSE_GRID_OFFSET_X = 51;
export const HOUSE_GRID_OFFSET_Y = 38;
export const HOUSE_TILE_SIZE = 62;
export const EXPLORATION_FEET_OFFSET_Y = 20;

/** Velocidade ágil e responsiva de caminhada na casa (~155 px/s) */
export const EXPLORATION_WALK_SPEED_PX = 155;

/** Distância mínima (px) para parar suavemente ao chegar no destino de clique/toque */
export const WALK_ARRIVAL_EPSILON_PX = 6;

/** Tempo de recarga (ms) antes da mãe repetir o bloqueio na porta da cozinha */
export const MOM_BLOCK_COOLDOWN_MS = 1500;

export interface FootHitbox {
  /** Metade da largura da caixa de colisão dos pés (px) */
  halfW: number;
  /** Altura da caixa de colisão dos pés acima da âncora (px) */
  height: number;
}

export interface SolidFootBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Hitbox pequena e limpa apenas nos pés da Bunny (~metade da largura do sprite
 * e ~25% inferiores da altura), deixando cabeça e cabelo passarem perto de móveis.
 */
export function getBunnyFootHitbox(scene: '1a_quarto' | '1b_terreo'): FootHitbox {
  if (scene === '1a_quarto') {
    return { halfW: 12, height: 16 };
  }
  return { halfW: 9, height: 12 };
}

export function unitToFootPx(renderX: number, renderY: number): { x: number; y: number } {
  return {
    x: HOUSE_GRID_OFFSET_X + (renderX + 0.5) * HOUSE_TILE_SIZE,
    y: HOUSE_GRID_OFFSET_Y + (renderY + 0.5) * HOUSE_TILE_SIZE + EXPLORATION_FEET_OFFSET_Y,
  };
}

export function footPxToUnit(footX: number, footY: number): { x: number; y: number } {
  return {
    x: (footX - HOUSE_GRID_OFFSET_X) / HOUSE_TILE_SIZE - 0.5,
    y: (footY - EXPLORATION_FEET_OFFSET_Y - HOUSE_GRID_OFFSET_Y) / HOUSE_TILE_SIZE - 0.5,
  };
}

export function tileCenterToFootPx(tile: GridPoint): { x: number; y: number } {
  return unitToFootPx(tile.x, tile.y);
}

export function footPxToTile(footX: number, footY: number): GridPoint {
  const unit = footPxToUnit(footX, footY);
  return {
    x: Math.round(unit.x),
    y: Math.round(unit.y),
  };
}

export function makeFootBox(footX: number, footY: number, hitbox: FootHitbox): SolidFootBox {
  return {
    minX: footX - hitbox.halfW,
    maxX: footX + hitbox.halfW,
    minY: footY - hitbox.height,
    maxY: footY,
  };
}

function boxesOverlap(a: SolidFootBox, b: SolidFootBox): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

export function isPointPassable(px: number, py: number, map: MapConfig): boolean {
  const gx = Math.floor((px - HOUSE_GRID_OFFSET_X) / HOUSE_TILE_SIZE);
  const gy = Math.floor((py - HOUSE_GRID_OFFSET_Y) / HOUSE_TILE_SIZE);
  if (gx < 0 || gy < 0 || gx >= map.cols || gy >= map.rows) {
    return false;
  }
  return isPassableTerrain(map.terrain[gy][gx]);
}

export function isFootHitboxBlocked(
  footX: number,
  footY: number,
  hitbox: FootHitbox,
  map: MapConfig,
  solidNpcBoxes: SolidFootBox[] = []
): boolean {
  const box = makeFootBox(footX, footY, hitbox);

  // Checa os 4 cantos (com pequeno recuo interno para bordas exatas deslizarem sem prender)
  const eps = 0.01;
  const corners = [
    [box.minX + eps, box.minY + eps],
    [box.maxX - eps, box.minY + eps],
    [box.minX + eps, box.maxY - eps],
    [box.maxX - eps, box.maxY - eps],
  ];
  for (const [cx, cy] of corners) {
    if (!isPointPassable(cx, cy, map)) {
      return true;
    }
  }

  for (const npcBox of solidNpcBoxes) {
    if (boxesOverlap(box, npcBox)) {
      return true;
    }
  }

  return false;
}

function resolveSingleAxis(
  from: number,
  delta: number,
  isBlockedAt: (coord: number) => boolean
): { value: number; blocked: boolean } {
  if (delta === 0) return { value: from, blocked: false };

  // Se já estiver sobrepondo (caso raro de spawn), não empurra para trás (evita flick/rebote)
  if (isBlockedAt(from)) {
    return { value: from, blocked: true };
  }

  // Varredura em sub-passos <= 4px evita atravessar hitboxes finas de NPCs em picos de frame
  const maxStepPx = 4;
  const subSteps = Math.max(1, Math.ceil(Math.abs(delta) / maxStepPx));
  let safe = from;
  for (let s = 1; s <= subSteps; s++) {
    const candidate = from + (delta * s) / subSteps;
    if (!isBlockedAt(candidate)) {
      safe = candidate;
      continue;
    }

    // Busca binária entre o último ponto livre e o ponto bloqueado para encostar sem vibrar
    let lo = safe;
    let hi = candidate;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) * 0.5;
      if (isBlockedAt(mid)) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return { value: lo, blocked: true };
  }

  return { value: from + delta, blocked: false };
}

/**
 * Resolve o movimento separando eixo X e eixo Y (moveX primeiro, testa colisão;
 * moveY depois, testa colisão) com deslizamento suave nas quinas (wall sliding).
 */
export function resolveAxisSeparatedMove(
  footX: number,
  footY: number,
  dx: number,
  dy: number,
  hitbox: FootHitbox,
  map: MapConfig,
  solidNpcBoxes: SolidFootBox[] = []
): { x: number; y: number; blockedX: boolean; blockedY: boolean } {
  const stepX = resolveSingleAxis(footX, dx, (testX) =>
    isFootHitboxBlocked(testX, footY, hitbox, map, solidNpcBoxes)
  );
  const stepY = resolveSingleAxis(footY, dy, (testY) =>
    isFootHitboxBlocked(stepX.value, testY, hitbox, map, solidNpcBoxes)
  );
  return {
    x: stepX.value,
    y: stepY.value,
    blockedX: stepX.blocked,
    blockedY: stepY.blocked,
  };
}

export function getDirectionFromVector(dx: number, dy: number, fallback: Direction): Direction {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}
