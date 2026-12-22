import type { Direction } from './types';
import type { Vec2 } from './house25d';

export type Tecna4BMode = 'idle_front' | 'run_to_portal' | 'entering_portal';

export interface Tecna4BState {
  x: number;
  y: number;
  dir: Direction;
  animState: 'idle' | 'walk';
  mode: Tecna4BMode;
  animTimer: number;
}

export const TECNA_4B_CONFIG = {
  idlePos: { x: 645, y: 455 } as const,
  portalPos: { x: 205, y: 445 } as const,
  /** Ami moving left of this X triggers Tecna to sprint behind her toward the portal */
  triggerPortalStartX: 430,
  /** Ami moving back right past this X lets Tecna settle down calmly */
  resetFollowX: 550,
  /** Agile running speed (px/s) while following Ami toward the portal */
  runSpeedPxPerSec: 265,
  /** Multiplies walk-cycle frame speed so Tecna reads as an agile run */
  runAnimMultiplier: 1.85,
  /** Trailing offset behind Ami so neither sprite overlaps the other */
  followOffsetX: 68,
  followOffsetY: 14,
  /** Safe bounds inside SCENE_4B_25D walkable platform floor */
  minX: 255,
  maxX: 1110,
  minY: 365,
  maxY: 595,
  /** Synchronized portal entry animation duration */
  portalEntryDurationMs: 1350,
} as const;

export function createInitialTecna4BState(
  x: number = TECNA_4B_CONFIG.idlePos.x,
  y: number = TECNA_4B_CONFIG.idlePos.y
): Tecna4BState {
  return {
    x,
    y,
    dir: 'down',
    animState: 'idle',
    mode: 'idle_front',
    animTimer: 0,
  };
}

function getRunDirection(dx: number, dy: number): Direction {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

/**
 * Pure per-frame controller for Tecna (civil) in Scene 4B free roam.
 * - Starts facing forward ('down') with continuous idle breathing.
 * - Activates agile running behind Ami once Ami heads toward the left portal
 *   or explicitly interacts with it (`forceFollowPortal`).
 * - Smoothly settles back into frontal idle ('down') upon reaching the target.
 */
export function stepTecna4BState(
  prev: Tecna4BState,
  input: {
    amiX: number;
    amiY: number;
    forceFollowPortal?: boolean;
  },
  dt: number
): Tecna4BState {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  if (prev.mode === 'entering_portal') {
    return {
      ...prev,
      animTimer: prev.animTimer + safeDt * TECNA_4B_CONFIG.runAnimMultiplier,
    };
  }

  let mode: Tecna4BMode = prev.mode;
  if (input.forceFollowPortal || input.amiX <= TECNA_4B_CONFIG.triggerPortalStartX) {
    mode = 'run_to_portal';
  } else if (
    mode === 'run_to_portal' &&
    input.amiX >= TECNA_4B_CONFIG.resetFollowX &&
    Math.hypot(
      prev.x - TECNA_4B_CONFIG.idlePos.x,
      prev.y - TECNA_4B_CONFIG.idlePos.y
    ) <= 10
  ) {
    mode = 'idle_front';
  }

  if (mode === 'idle_front') {
    return {
      ...prev,
      dir: 'down',
      animState: 'idle',
      mode: 'idle_front',
      animTimer: prev.animTimer + safeDt,
    };
  }

  const targetX = Math.max(
    TECNA_4B_CONFIG.minX,
    Math.min(TECNA_4B_CONFIG.maxX, input.amiX + TECNA_4B_CONFIG.followOffsetX)
  );
  const targetY = Math.max(
    TECNA_4B_CONFIG.minY,
    Math.min(TECNA_4B_CONFIG.maxY, input.amiY + TECNA_4B_CONFIG.followOffsetY)
  );

  const dx = targetX - prev.x;
  const dy = targetY - prev.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= 6) {
    return {
      x: targetX,
      y: targetY,
      dir: 'down',
      animState: 'idle',
      mode,
      animTimer: prev.animTimer + safeDt,
    };
  }

  const step = Math.min(dist, TECNA_4B_CONFIG.runSpeedPxPerSec * safeDt);
  const nx = prev.x + (dx / dist) * step;
  const ny = prev.y + (dy / dist) * step;

  return {
    x: nx,
    y: ny,
    dir: getRunDirection(dx, dy),
    animState: 'walk',
    mode,
    animTimer: prev.animTimer + safeDt * TECNA_4B_CONFIG.runAnimMultiplier,
  };
}

export interface PortalEntryActorFrame {
  x: number;
  y: number;
  dir: Direction;
  scale: number;
  alpha: number;
}

/**
 * Computes eased position, direction, shrink scale, and alpha fade for an actor
 * entering the glowing Zenith dimensional portal (`progress` in [0, 1]).
 */
export function computePortalEntryActorFrame(
  start: Vec2,
  portal: Vec2,
  rawProgress: number,
  delay = 0
): PortalEntryActorFrame {
  const span = Math.max(0.2, 1 - delay);
  const p = Math.max(0, Math.min(1, (rawProgress - delay) / span));
  const easeMove = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const x = start.x + (portal.x - start.x) * easeMove;
  const y = start.y + (portal.y - start.y) * easeMove;
  const fadeStart = 0.62;
  const fadeT = p > fadeStart ? (p - fadeStart) / (1 - fadeStart) : 0;
  return {
    x,
    y,
    dir: start.x >= portal.x ? 'left' : 'right',
    scale: Math.max(0.14, 1 - fadeT * 0.86),
    alpha: Math.max(0, 1 - fadeT),
  };
}
