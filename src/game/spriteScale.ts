/**
 * Central visual scale constants and pure anchor helpers for 2.5D exploration
 * and 10x6 tactical battle character rendering.
 *
 * Visual scaling never alters collision hitboxes, walkable polygons, or grid tiles.
 */

export const EXPLORATION_CHARACTER_SCALE = 1.35;
export const TACTICAL_BATTLE_CHARACTER_SCALE = 1.2;

export interface UnitBaseSpriteScaleInput {
  mapId: string;
  templateId: string;
  isExploration: boolean;
  explorationScene?: string;
  feetAnchorY: number;
  depth2A?: number;
}

const TACTICAL_ARENA_MAP_IDS = new Set([
  'rua_toquio_battle',
  'praca_comercial_battle',
  'plataforma_zenite_battle',
  'escola_telhado_battle',
]);

/**
 * Computes the base sprite scale (before perspective grid depth scale) for a unit
 * in either 2.5D exploration (+35%) or 10x6 tactical battle (+20%).
 */
export function computeUnitBaseSpriteScale({
  mapId,
  templateId,
  isExploration,
  explorationScene,
  feetAnchorY,
  depth2A = 1,
}: UnitBaseSpriteScaleInput): number {
  if (!isExploration) {
    if (TACTICAL_ARENA_MAP_IDS.has(mapId)) {
      const raw =
        templateId === 'shadow_fiend'
          ? 1.48
          : templateId === 'zenith_robot'
          ? 1.56
          : templateId === 'zenith_drone'
          ? 1.28
          : templateId === 'luna' || templateId === 'luna_clean'
          ? 1.08
          : 1.42;
      return raw * TACTICAL_BATTLE_CHARACTER_SCALE;
    }
    if (mapId === 'salao_dourado' || mapId === 'castelo_beryl') {
      return 1.45 * TACTICAL_BATTLE_CHARACTER_SCALE;
    }
    return 1 * TACTICAL_BATTLE_CHARACTER_SCALE;
  }

  let raw = 1;
  if (explorationScene === '4a_zenite' || explorationScene === '4b_zenite') {
    raw =
      templateId === 'zenith_robot'
        ? 1.52
        : templateId === 'zenith_drone'
        ? 1.26
        : templateId === 'luna' || templateId === 'luna_clean'
        ? 1.04
        : 1.42;
  } else if (
    explorationScene === '3b_hall' ||
    explorationScene === '3b_corredor_1f' ||
    explorationScene === '3b_corredor_2f' ||
    explorationScene === '3c_patio' ||
    explorationScene === '3d_telhado'
  ) {
    raw =
      templateId === 'makoto_civil'
        ? 1.38
        : templateId === 'luna' || templateId === 'luna_clean'
        ? 1.02
        : 1.28;
  } else if (
    explorationScene === '5a_centro' ||
    explorationScene === '5b_crown' ||
    explorationScene === '5c_base'
  ) {
    raw =
      templateId === 'mamoru_civil'
        ? 1.48
        : templateId === 'luna' || templateId === 'luna_clean'
        ? 1.04
        : 1.3;
  } else if (
    explorationScene === '2a_tokyo' ||
    explorationScene === '2d_praca' ||
    explorationScene === '2e_escola'
  ) {
    raw =
      (templateId === 'shadow_fiend'
        ? 1.32
        : templateId === 'luna' || templateId === 'luna_clean'
        ? 1.04
        : 1.25) * depth2A;
  } else if (explorationScene === '3a_sala') {
    raw = 3.65 * (0.88 + Math.max(0, Math.min(1, (feetAnchorY - 250) / 410)) * 0.24);
  } else if (templateId === 'bunny_civil' || templateId === 'ikuko') {
    raw =
      explorationScene === '1b_terreo'
        ? templateId === 'ikuko'
          ? 1.12
          : 0.96
        : 1.32;
  }

  return raw * EXPLORATION_CHARACTER_SCALE;
}

/**
 * Scales an exploration NPC sprite height while leaving structural props untouched.
 */
export function computeNpcSpriteHeight(baseHeight: number, isCharacter = true): number {
  return isCharacter ? baseHeight * EXPLORATION_CHARACTER_SCALE : baseHeight;
}

export interface OverheadBarYInput {
  feetAnchorY: number;
  drawH: number;
  anchorYRatio?: number;
  barHeight?: number;
  gap?: number;
  minTopY?: number;
}

/**
 * Anchors a tactical battle HP/shield bar cleanly above the rendered sprite's top edge
 * (head, hair, and wings), clamped inside the top viewport margin.
 */
export function computeOverheadBarY({
  feetAnchorY,
  drawH,
  anchorYRatio = 0.93,
  barHeight = 5,
  gap = 8,
  minTopY = 12,
}: OverheadBarYInput): number {
  const spriteTopY = feetAnchorY - drawH * anchorYRatio;
  return Math.max(minTopY, Math.round(spriteTopY - barHeight - gap));
}

export function computeOverheadBubbleY(
  feetAnchorY: number,
  visualHeight: number,
  gap = 10,
  minTopY = 24
): number {
  return Math.max(minTopY, Math.round(feetAnchorY - visualHeight - gap));
}
