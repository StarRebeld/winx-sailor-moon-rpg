import test from 'node:test';
import assert from 'node:assert/strict';
import { EXPLORATION_WALK_SPEED_PX } from './explorationPhysics';
import { LEADER_RUN_SPEED_PX } from './enemyAi';
import {
  OVERWORLD_FOOT_HALF_H,
  OVERWORLD_FOOT_HALF_W,
  OVERWORLD_MAPS,
  clampAndSlideMovement,
  isPointWalkable,
} from './overworldData';
import {
  getFootHitbox25D,
  getScene25DConfig,
  isFootBlocked25D,
  resolveAxisSeparatedMove25D,
} from './house25d';

test('Both Juuban and Magix share 300 px/s speed and cross ~1200 px in 4 seconds', () => {
  assert.equal(EXPLORATION_WALK_SPEED_PX, 300);
  assert.equal(LEADER_RUN_SPEED_PX, 300);
  assert.ok(EXPLORATION_WALK_SPEED_PX * 4 >= 1200);
});

test('Leader foot hitbox is compact 16x10 px in both Magix and Juuban scenes', () => {
  assert.equal(OVERWORLD_FOOT_HALF_W * 2, 16);
  assert.equal(OVERWORLD_FOOT_HALF_H * 2, 10);

  const juuban = getFootHitbox25D('2a_tokyo');
  assert.equal(juuban.halfW * 2, 16);
  assert.equal(juuban.height, 10);

  const bedroom = getFootHitbox25D('1a_quarto');
  assert.equal(bedroom.halfW * 2, 16);
  assert.equal(bedroom.height, 10);

  const hall = getFootHitbox25D('3b_hall');
  assert.equal(hall.halfW * 2, 16);
  assert.equal(hall.height, 10);
});

test('Magix clampAndSlideMovement automatically unstucks a leader overlapping a wall edge', () => {
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  // Slightly inside the sealed gate collision box (y=278 bottom edge)
  const stuckX = 750;
  const stuckY = 274;
  assert.equal(isPointWalkable(tower, stuckX, stuckY), false);

  const recovered = clampAndSlideMovement(tower, stuckX, stuckY, 0, 5);
  assert.equal(isPointWalkable(tower, recovered.x, recovered.y), true);
  assert.ok(recovered.y > stuckY, 'Should escape downward to open courtyard');
});

test('Juuban resolveAxisSeparatedMove25D automatically unstucks a leader overlapping a static box edge', () => {
  const scene = getScene25DConfig('2a_tokyo');
  const hb = getFootHitbox25D('2a_tokyo');
  const staticBox = { minX: 480, maxX: 520, minY: 400, maxY: 420 };
  const stuckX = 500;
  const stuckY = 408;
  assert.equal(isFootBlocked25D(stuckX, stuckY, hb, scene, [staticBox]), true);

  const recovered = resolveAxisSeparatedMove25D(stuckX, stuckY, 6, 0, hb, scene, [staticBox]);
  assert.equal(isFootBlocked25D(recovered.x, recovered.y, hb, scene, [staticBox]), false);
});
