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
