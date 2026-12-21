import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHOOL_CH3_TRIGGERS,
  SCENE_2A_25D,
  SCENE_3B_HALL_25D,
  SCENE_3B_CORRIDOR_25D,
  SCENE_3C_COURTYARD_25D,
  SCENE_3D_ROOFTOP_25D,
  TOKYO_2C_EXITS,
  findPath25D,
  getFootHitbox25D,
  isPointWalkable25D,
  pointInRect,
} from './house25d.ts';

test('Juuban School transition spawns are walkable and strictly outside their trigger boxes', () => {
  // Hall Térreo
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.hall.startSpot.x,
      SCHOOL_CH3_TRIGGERS.hall.startSpot.y,
      SCENE_3B_HALL_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.hall.startSpot.x,
      SCHOOL_CH3_TRIGGERS.hall.startSpot.y,
      SCHOOL_CH3_TRIGGERS.hall.frontExit
    ),
    false,
    'Hall startSpot must not overlap frontExit'
  );
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.y,
      SCENE_3B_HALL_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.y,
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor
    ),
    false
  );
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn.x,
      SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn.y,
      SCENE_3B_HALL_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn.x,
      SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn.y,
      SCHOOL_CH3_TRIGGERS.hall.stairsUp1F
    ),
    false
  );

  // Corredores 1F / 2F
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn.x,
      SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn.y,
      SCENE_3B_CORRIDOR_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn.x,
      SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn.y,
      SCHOOL_CH3_TRIGGERS.corridor.stairsDown
    ),
    false
  );
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn.x,
      SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn.y,
      SCENE_3B_CORRIDOR_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn.x,
      SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn.y,
      SCHOOL_CH3_TRIGGERS.corridor.stairsUp
    ),
    false
  );

  // Pátio Interno
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn.y,
      SCENE_3C_COURTYARD_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn.y,
      SCHOOL_CH3_TRIGGERS.courtyard.hallDoor
    ),
    false
  );

  // Telhado
  assert.equal(
    isPointWalkable25D(
      SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn.y,
      SCENE_3D_ROOFTOP_25D
    ),
    true
  );
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn.y,
      SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor
    ),
    false
  );
});

test('Player can pathfind from Rooftop down through Corridors and Hall Térreo to every exit', () => {
  const hitbox = getFootHitbox25D('3b_hall');

  const roofPath = findPath25D(465, 405, 304, 205, hitbox, SCENE_3D_ROOFTOP_25D);
  assert.ok(roofPath.length > 0, 'Rooftop path to door should exist');
  assert.equal(pointInRect(304, 205, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor), true);

  const corrLeft = findPath25D(640, 420, 145, 242, hitbox, SCENE_3B_CORRIDOR_25D);
  assert.ok(corrLeft.length > 0, 'Corridor path to left stairs should exist');
  assert.equal(pointInRect(145, 242, SCHOOL_CH3_TRIGGERS.corridor.stairsDown), true);

  const corrRight = findPath25D(640, 420, 1138, 242, hitbox, SCENE_3B_CORRIDOR_25D);
  assert.ok(corrRight.length > 0, 'Corridor path to right stairs should exist');
  assert.equal(pointInRect(1138, 242, SCHOOL_CH3_TRIGGERS.corridor.stairsUp), true);

  const hallCourtyard = findPath25D(
    SCHOOL_CH3_TRIGGERS.hall.startSpot.x,
    SCHOOL_CH3_TRIGGERS.hall.startSpot.y,
    198,
    230,
    hitbox,
    SCENE_3B_HALL_25D
  );
  assert.ok(hallCourtyard.length > 0, 'Hall path to courtyard should exist');
  assert.equal(pointInRect(198, 230, SCHOOL_CH3_TRIGGERS.hall.courtyardDoor), true);

  const hallStairs = findPath25D(
    SCHOOL_CH3_TRIGGERS.hall.startSpot.x,
    SCHOOL_CH3_TRIGGERS.hall.startSpot.y,
    1125,
    295,
    hitbox,
    SCENE_3B_HALL_25D
  );
  assert.ok(hallStairs.length > 0, 'Hall path to right stairs should exist');
  assert.equal(pointInRect(1125, 295, SCHOOL_CH3_TRIGGERS.hall.stairsUp1F), true);

  const hallExit = findPath25D(
    SCHOOL_CH3_TRIGGERS.hall.startSpot.x,
    SCHOOL_CH3_TRIGGERS.hall.startSpot.y,
    194,
    676,
    hitbox,
    SCENE_3B_HALL_25D
  );
  assert.ok(hallExit.length > 0, 'Hall path to bottom frontExit should exist');
  assert.equal(pointInRect(194, 676, SCHOOL_CH3_TRIGGERS.hall.frontExit), true);
});

test('Rua das Cerejeiras return spawn from Hall Térreo is walkable and outside schoolBridge', () => {
  const returnSpot = { x: 390, y: 412 };
  assert.equal(isPointWalkable25D(returnSpot.x, returnSpot.y, SCENE_2A_25D), true);
  assert.equal(
    pointInRect(returnSpot.x, returnSpot.y, TOKYO_2C_EXITS.schoolBridge),
    false,
    'Return spot must be strictly outside schoolBridge to avoid re-entering school'
  );
});
