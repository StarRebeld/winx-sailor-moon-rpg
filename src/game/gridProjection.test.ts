import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getGridDepthScale,
  getTacticalGridProjection,
  getTileLocalSize,
  getTileQuad,
  gridCenterToWorld,
  gridToWorld,
  pickStrictFeetTile,
  worldToGrid,
} from './gridProjection';

test('round-trips every cell center cleanly for both perspective battle arenas', () => {
  for (const mapId of ['rua_toquio_battle', 'salao_dourado'] as const) {
    const proj = getTacticalGridProjection(mapId, {
      isPrologue: false,
      isExploration: false,
    });
    assert.equal(proj.mode, 'perspective');

    for (let gy = 0; gy < proj.rows; gy++) {
      for (let gx = 0; gx < proj.cols; gx++) {
        const world = gridCenterToWorld({ x: gx, y: gy }, proj);
        const inv = worldToGrid(world.x, world.y, proj, true);
        assert.ok(inv, `${mapId} (${gx},${gy}) should invert inside bounds`);
        assert.equal(inv.gx, gx, `${mapId} gx mismatch at (${gx},${gy})`);
        assert.equal(inv.gy, gy, `${mapId} gy mismatch at (${gx},${gy})`);
        assert.ok(Math.abs(inv.u - (gx + 0.5)) < 1e-6);
        assert.ok(Math.abs(inv.v - (gy + 0.5)) < 1e-6);
      }
    }
  }
});

test('trapezoid perspective widens and tallens toward front rows (~20% taller in Tokyo)', () => {
  const tokyo = getTacticalGridProjection('rua_toquio_battle');
  const backRow = getTileLocalSize(0, tokyo);
  const frontRow = getTileLocalSize(tokyo.rows - 1, tokyo);
  assert.ok(frontRow.width > backRow.width, 'front cells must be wider than back cells');
  assert.ok(frontRow.height > backRow.height, 'front cells must be taller than back cells');

  const avgTokyoHeight = (tokyo.bottomY - tokyo.topY) / tokyo.rows;
  assert.ok(
    avgTokyoHeight >= 49.5 && avgTokyoHeight <= 51.5,
    `expected ~50.3px avg row height (+20% vs 42px), got ${avgTokyoHeight}`
  );

  const hall = getTacticalGridProjection('salao_dourado');
  const hallBack = getTileLocalSize(0, hall);
  const hallFront = getTileLocalSize(hall.rows - 1, hall);
  assert.ok(hallFront.width > hallBack.width);
  assert.ok(hallFront.height > hallBack.height);

  assert.ok(getGridDepthScale(tokyo.rows - 1, tokyo) > getGridDepthScale(0, tokyo));
  assert.ok(getGridDepthScale(hall.rows - 1, hall) > getGridDepthScale(0, hall));
});

test('strict feet-only picking always selects the upper tile above a unit', () => {
  for (const mapId of ['rua_toquio_battle', 'salao_dourado'] as const) {
    const proj = getTacticalGridProjection(mapId);
    const feetTile = { x: 4, y: 3 };
    const upperTile = { x: 4, y: 2 };

    // A tall sprite standing on feetTile overlaps upperTile's center and upper area.
    const upperCenter = gridCenterToWorld(upperTile, proj);
    const pickedUpper = pickStrictFeetTile(upperCenter.x, upperCenter.y, proj);
    assert.deepEqual(pickedUpper, upperTile);

    // Clicking inside the unit's own feet cell selects feetTile.
    const feetCenter = gridCenterToWorld(feetTile, proj);
    const pickedFeet = pickStrictFeetTile(feetCenter.x, feetCenter.y, proj);
    assert.deepEqual(pickedFeet, feetTile);

    // Clicking just above the boundary between upperTile and feetTile selects upperTile.
    const seam = gridToWorld(feetTile.x + 0.5, feetTile.y, proj);
    const pickedAboveSeam = pickStrictFeetTile(seam.x, seam.y - 1, proj);
    assert.deepEqual(pickedAboveSeam, upperTile);
    const pickedBelowSeam = pickStrictFeetTile(seam.x, seam.y + 1, proj);
    assert.deepEqual(pickedBelowSeam, feetTile);
  }
});

test('rejects clicks outside the slanted trapezoid side edges and top/bottom bounds', () => {
  const tokyo = getTacticalGridProjection('rua_toquio_battle');
  const topLeftCorner = getTileQuad(0, 0, tokyo)[0];
  const topRightCorner = getTileQuad(tokyo.cols - 1, 0, tokyo)[1];

  // Point horizontally within bottom edge, but outside the narrower top edge.
  assert.equal(pickStrictFeetTile(topLeftCorner.x - 10, topLeftCorner.y + 6, tokyo), null);
  assert.equal(pickStrictFeetTile(topRightCorner.x + 10, topRightCorner.y + 6, tokyo), null);
  assert.equal(pickStrictFeetTile(tokyo.centerX, tokyo.topY - 2, tokyo), null);
  assert.equal(pickStrictFeetTile(tokyo.centerX, tokyo.bottomY + 2, tokyo), null);
});

test('keeps prologue cutscenes and free-roam exploration on flat projection', () => {
  assert.equal(
    getTacticalGridProjection('salao_dourado', { isPrologue: true }).mode,
    'flat'
  );
  assert.equal(
    getTacticalGridProjection('salao_dourado', { isExploration: true }).mode,
    'flat'
  );
  assert.equal(
    getTacticalGridProjection('rua_toquio_battle', { isExploration: true }).mode,
    'flat'
  );
  assert.equal(
    getTacticalGridProjection('quarto_bunny', { isExploration: true }).mode,
    'flat'
  );
});

test('both rooftop 10x6 arenas use perspective strictly inside the concrete floor slab', () => {
  for (const mapId of ['escola_telhado_battle', 'telhado_noturno_ch4'] as const) {
    const proj = getTacticalGridProjection(mapId);
    assert.equal(proj.mode, 'perspective');
    assert.equal(proj.cols, 10);
    assert.equal(proj.rows, 6);
    // Strictly below stairwell door steps (~212) and north parapet (~180)
    assert.ok(proj.topY >= 220, `${mapId} topY ${proj.topY} must clear north wall and door steps`);
    // Strictly above bottom metal railing/parapet (~565)
    assert.ok(proj.bottomY <= 556, `${mapId} bottomY ${proj.bottomY} must clear bottom railing`);

    // Confirm slanted side edges match rooftop walls and widen toward the front
    const topLeft = getTileQuad(0, 0, proj)[0];
    const topRight = getTileQuad(proj.cols - 1, 0, proj)[1];
    const botLeft = getTileQuad(0, proj.rows - 1, proj)[3];
    const botRight = getTileQuad(proj.cols - 1, proj.rows - 1, proj)[2];
    assert.ok(botLeft.x < topLeft.x && botLeft.x >= 70, `${mapId} bottom-left corner inside left curb`);
    assert.ok(botRight.x > topRight.x && botRight.x <= 1210, `${mapId} bottom-right corner inside right curb`);

    // All 60 cell centers round-trip cleanly
    for (let gy = 0; gy < proj.rows; gy++) {
      for (let gx = 0; gx < proj.cols; gx++) {
        const w = gridCenterToWorld({ x: gx, y: gy }, proj);
        const picked = pickStrictFeetTile(w.x, w.y, proj);
        assert.deepEqual(picked, { x: gx, y: gy });
      }
    }
  }
});

test('all calibrated overworld and Hikawa 10x6 arenas use valid 2.5D trapezoid bounds', () => {
  const arenas = [
    'templo_hikawa',
    'ruas_juuban',
    'parque_portal_tokyo',
    'praca_magix',
    'patio_alfea',
    'fonte_rubra',
    'floresta_negra',
    'torre_nebulosa',
    'coracao_torre_nebulosa',
    'laboratorio_torre_nebulosa',
  ] as const;

  for (const mapId of arenas) {
    const proj = getTacticalGridProjection(mapId);
    assert.equal(proj.mode, 'perspective', `${mapId} should use perspective`);
    assert.equal(proj.cols, 10, `${mapId} should have 10 cols`);
    assert.equal(proj.rows, 6, `${mapId} should have 6 rows`);
    assert.ok(proj.topY >= 200 && proj.bottomY <= 600, `${mapId} vertical bounds inside walkable floor`);
    assert.ok(proj.bottomWidth > proj.topWidth, `${mapId} should widen smoothly toward front`);

    for (let gy = 0; gy < proj.rows; gy++) {
      for (let gx = 0; gx < proj.cols; gx++) {
        const w = gridCenterToWorld({ x: gx, y: gy }, proj);
        assert.deepEqual(pickStrictFeetTile(w.x, w.y, proj), { x: gx, y: gy });
      }
    }
  }
});

