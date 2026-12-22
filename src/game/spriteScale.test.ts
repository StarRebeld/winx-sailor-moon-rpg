import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPLORATION_CHARACTER_SCALE,
  TACTICAL_BATTLE_CHARACTER_SCALE,
  computeNpcSpriteHeight,
  computeOverheadBarY,
  computeOverheadBubbleY,
  computeUnitBaseSpriteScale,
} from './spriteScale.ts';

test('scale constants enforce +35% exploration and +20% tactical battle scaling', () => {
  assert.equal(EXPLORATION_CHARACTER_SCALE, 1.35);
  assert.equal(TACTICAL_BATTLE_CHARACTER_SCALE, 1.2);
});

test('exploration scenes scale all playable characters, companions, and NPCs uniformly by +35%', () => {
  const cases: Array<{
    scene: string;
    templateId: string;
    expectedRaw: number;
    feetY?: number;
  }> = [
    { scene: '1a_quarto', templateId: 'bunny_civil', expectedRaw: 1.32 },
    { scene: '1b_terreo', templateId: 'bunny_civil', expectedRaw: 0.96 },
    { scene: '1b_terreo', templateId: 'ikuko', expectedRaw: 1.12 },
    { scene: '2a_tokyo', templateId: 'bunny_civil', expectedRaw: 1.25 },
    { scene: '2d_praca', templateId: 'shadow_fiend', expectedRaw: 1.32 },
    { scene: '2e_escola', templateId: 'luna_clean', expectedRaw: 1.04 },
    { scene: '3b_hall', templateId: 'bunny_civil', expectedRaw: 1.28 },
    { scene: '3b_corredor_2f', templateId: 'makoto_civil', expectedRaw: 1.38 },
    { scene: '3c_patio', templateId: 'luna_clean', expectedRaw: 1.02 },
    { scene: '3d_telhado', templateId: 'stella_civil', expectedRaw: 1.28 },
    { scene: '4b_zenite', templateId: 'zenith_robot', expectedRaw: 1.52 },
    { scene: '5b_crown', templateId: 'mamoru_civil', expectedRaw: 1.48 },
    { scene: '5c_base', templateId: 'tecna_civil', expectedRaw: 1.3 },
  ];

  for (const c of cases) {
    const actual = computeUnitBaseSpriteScale({
      mapId: 'test_map',
      templateId: c.templateId,
      isExploration: true,
      explorationScene: c.scene,
      feetAnchorY: c.feetY ?? 400,
      depth2A: 1,
    });
    assert.ok(
      Math.abs(actual - c.expectedRaw * 1.35) < 1e-6,
      `${c.scene} (${c.templateId}): expected ${c.expectedRaw * 1.35}, got ${actual}`
    );
  }

  // Classroom 3A also applies the exact +35% factor
  const roomScale = computeUnitBaseSpriteScale({
    mapId: 'sala_3a',
    templateId: 'bunny_civil',
    isExploration: true,
    explorationScene: '3a_sala',
    feetAnchorY: 250,
  });
  assert.ok(Math.abs(roomScale - 3.65 * 0.88 * 1.35) < 1e-6);

  // NPC heights scale by +35%, structural props stay untouched
  assert.ok(Math.abs(computeNpcSpriteHeight(76, true) - 76 * 1.35) < 1e-6);
  assert.equal(computeNpcSpriteHeight(96, false), 96);
});

test('all tactical 10x6 battles (including Juuban rooftop fix) scale uniformly by +20%', () => {
  const arenas = [
    'rua_toquio_battle',
    'praca_comercial_battle',
    'plataforma_zenite_battle',
    'escola_telhado_battle',
  ];
  for (const mapId of arenas) {
    const ally = computeUnitBaseSpriteScale({
      mapId,
      templateId: 'sailor_jupiter',
      isExploration: false,
      feetAnchorY: 420,
    });
    assert.ok(
      Math.abs(ally - 1.42 * 1.2) < 1e-6,
      `${mapId}: expected ${1.42 * 1.2}, got ${ally}`
    );
    const luna = computeUnitBaseSpriteScale({
      mapId,
      templateId: 'luna_clean',
      isExploration: false,
      feetAnchorY: 420,
    });
    assert.ok(Math.abs(luna - 1.08 * 1.2) < 1e-6);
  }

  assert.ok(
    Math.abs(
      computeUnitBaseSpriteScale({
        mapId: 'salao_dourado',
        templateId: 'sailor_moon',
        isExploration: false,
        feetAnchorY: 360,
      }) -
        1.45 * 1.2
    ) < 1e-6
  );
  assert.ok(
    Math.abs(
      computeUnitBaseSpriteScale({
        mapId: 'castelo_beryl',
        templateId: 'queen_beryl',
        isExploration: false,
        feetAnchorY: 360,
      }) -
        1.45 * 1.2
    ) < 1e-6
  );
});

test('overhead HP bars and bubbles always clear rendered sprite tops and clamp inside the viewport', () => {
  const feetY = 480;
  const drawH = Math.round(75 * 1.42 * 1.2); // 128px
  const barY = computeOverheadBarY({
    feetAnchorY: feetY,
    drawH,
    anchorYRatio: 0.93,
    barHeight: 5,
    gap: 10,
    minTopY: 16,
  });
  const spriteTopY = feetY - drawH * 0.93;
  assert.ok(barY + 5 < spriteTopY, `Expected bar bottom (${barY + 5}) above sprite top (${spriteTopY})`);

  // Back-row clamping prevents bars from going off the top edge
  const clampedBarY = computeOverheadBarY({
    feetAnchorY: 100,
    drawH: 140,
    anchorYRatio: 0.93,
    barHeight: 5,
    gap: 10,
    minTopY: 16,
  });
  assert.equal(clampedBarY, 16);

  const bubbleY = computeOverheadBubbleY(432, Math.round(75 * 1.38 * 1.35), 10);
  assert.ok(bubbleY < 432 - Math.round(75 * 1.38 * 1.35));
  assert.equal(computeOverheadBubbleY(80, 140, 10, 24), 24);
});
