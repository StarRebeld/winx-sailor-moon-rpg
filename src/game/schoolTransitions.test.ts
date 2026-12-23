import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSROOM_REUSABLE_EXIT_DOOR,
  CLASSROOM_ROOMS,
  SCHOOL_CH3_TRIGGERS,
  SCENE_2A_25D,
  SCENE_3A_25D,
  SCENE_3B_HALL_25D,
  SCENE_3B_CORRIDOR_25D,
  SCENE_3C_COURTYARD_25D,
  SCENE_3D_ROOFTOP_25D,
  TOKYO_2C_EXITS,
  findPath25D,
  getClassroom3ASolidBoxes,
  getClassroomRoomSnacks,
  getCorridorDoorRoomId,
  getFootHitbox25D,
  isFootBlocked25D,
  isPointWalkable25D,
  pickNearestAvailableClassroomSnack,
  pointInRect,
} from './house25d.ts';
import { JUUBAN_TELHADO_MAP } from './scenarios.ts';
import { SHOP_CATALOG } from './economy.ts';
import { findNearestWalkableSpot25D, normalizeSavedGameState } from './saveAndNpc.ts';
import {
  resolveJuubanTeacherCutsceneDone,
  resolveSchoolGateDestination,
  shouldPlayJuubanTeacherCutscene,
} from './schoolTransitions.ts';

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
    640,
    676,
    hitbox,
    SCENE_3B_HALL_25D
  );
  assert.ok(hallExit.length > 0, 'Hall path to bottom frontExit should exist');
  assert.equal(pointInRect(640, 676, SCHOOL_CH3_TRIGGERS.hall.frontExit), true);
});

test('Rua das Cerejeiras return spawn from Hall Térreo is walkable and outside schoolBridge', () => {
  const returnSpot = { x: 390, y: 412 };
  assert.equal(isPointWalkable25D(returnSpot.x, returnSpot.y, SCENE_2A_25D), true);
  assert.equal(
    pointInRect(returnSpot.x, returnSpot.y, TOKYO_2C_EXITS.schoolBridge),
    false,
    'Return spot must be strictly outside schoolBridge to avoid re-entering school'
  );
  // Hall frontExit signPos must align with trigger horizontal center
  const frontCenter =
    (SCHOOL_CH3_TRIGGERS.hall.frontExit.minX + SCHOOL_CH3_TRIGGERS.hall.frontExit.maxX) / 2;
  assert.equal(SCHOOL_CH3_TRIGGERS.hall.frontExit.signPos.x, frontCenter);
});

test('1F and 2F corridor left/right doors connect bidirectionally to reusable classrooms without trigger loops', () => {
  const hbCorridor = getFootHitbox25D('3b_corredor_1f');
  const hbClass = getFootHitbox25D('3a_sala');
  const deskBoxes = getClassroom3ASolidBoxes();

  const { leftClassDoor, rightClassDoor, leftClassDoorClick, rightClassDoorClick } =
    SCHOOL_CH3_TRIGGERS.corridor;

  for (const [name, door, clickRect] of [
    ['leftClassDoor', leftClassDoor, leftClassDoorClick],
    ['rightClassDoor', rightClassDoor, rightClassDoorClick],
  ] as const) {
    assert.equal(
      isPointWalkable25D(door.spawn.x, door.spawn.y, SCENE_3B_CORRIDOR_25D),
      true,
      `Corridor ${name} return spawn must be walkable`
    );
    assert.equal(
      pointInRect(door.spawn.x, door.spawn.y, door),
      false,
      `Corridor ${name} return spawn must sit strictly outside trigger box`
    );
    const doorMidX = (door.minX + door.maxX) / 2;
    const doorTargetY = 656;
    assert.equal(pointInRect(doorMidX, doorTargetY, door), true);
    assert.equal(pointInRect(doorMidX, doorTargetY, clickRect), true);
    const pathToDoor = findPath25D(640, 420, doorMidX, doorTargetY, hbCorridor, SCENE_3B_CORRIDOR_25D);
    assert.ok(pathToDoor.length > 0, `Expected path from corridor center to ${name}`);
  }

  // Room ID mappings for 1F and 2F left/right doors
  assert.equal(getCorridorDoorRoomId('3b_corredor_1f', 'left'), '1f_left');
  assert.equal(getCorridorDoorRoomId('3b_corredor_1f', 'right'), '1f_right');
  assert.equal(getCorridorDoorRoomId('3b_corredor_2f', 'left'), '2f_left');
  assert.equal(getCorridorDoorRoomId('3b_corredor_2f', 'right'), '2f_right');

  for (const roomId of ['1f_left', '1f_right', '2f_left', '2f_right'] as const) {
    const def = CLASSROOM_ROOMS[roomId];
    assert.ok(def.returnScene === '3b_corredor_1f' || def.returnScene === '3b_corredor_2f');
    assert.ok(def.returnSide === 'left' || def.returnSide === 'right');
  }

  // Reusable classroom sliding exit door spawn is walkable, clear of desks, and outside exit trigger
  assert.equal(
    isFootBlocked25D(
      CLASSROOM_REUSABLE_EXIT_DOOR.spawn.x,
      CLASSROOM_REUSABLE_EXIT_DOOR.spawn.y,
      hbClass,
      SCENE_3A_25D,
      deskBoxes
    ),
    false
  );
  assert.equal(
    pointInRect(
      CLASSROOM_REUSABLE_EXIT_DOOR.spawn.x,
      CLASSROOM_REUSABLE_EXIT_DOOR.spawn.y,
      CLASSROOM_REUSABLE_EXIT_DOOR
    ),
    false,
    'Reusable classroom spawn must not overlap its exit door trigger'
  );
  assert.equal(pointInRect(668, 232, CLASSROOM_REUSABLE_EXIT_DOOR), true);
  assert.equal(pointInRect(668, 232, CLASSROOM_REUSABLE_EXIT_DOOR.clickRect), true);

  const pathToExit = findPath25D(
    CLASSROOM_REUSABLE_EXIT_DOOR.spawn.x,
    CLASSROOM_REUSABLE_EXIT_DOOR.spawn.y,
    668,
    232,
    hbClass,
    SCENE_3A_25D,
    deskBoxes
  );
  assert.ok(pathToExit.length > 0, 'Expected walkable path back to sliding exit door');
});

test('Each classroom room has 2 unique collectible catalog snacks reachable from the door and tracked per room', () => {
  const catalogIds = new Set(SHOP_CATALOG.map((s) => s.id));
  const hbClass = getFootHitbox25D('3a_sala');
  const deskBoxes = getClassroom3ASolidBoxes();
  const allKeys = new Set<string>();

  for (const roomId of ['3a_principal', '1f_left', '1f_right', '2f_left', '2f_right'] as const) {
    const snacks = getClassroomRoomSnacks(roomId);
    assert.equal(snacks.length, 2, `Room ${roomId} must have exactly 2 desk snacks`);
    for (const entry of snacks) {
      assert.equal(catalogIds.has(entry.itemId), true, `Snack ${entry.itemId} must be in SHOP_CATALOG`);
      assert.equal(allKeys.has(entry.key), false, `Snack key ${entry.key} must be globally unique`);
      allKeys.add(entry.key);
      assert.equal(
        isFootBlocked25D(entry.standSpot.x, entry.standSpot.y, hbClass, SCENE_3A_25D, deskBoxes),
        false,
        `Snack standSpot for ${entry.key} must be walkable`
      );
      const pathToSnack = findPath25D(
        CLASSROOM_REUSABLE_EXIT_DOOR.spawn.x,
        CLASSROOM_REUSABLE_EXIT_DOOR.spawn.y,
        entry.standSpot.x,
        entry.standSpot.y,
        hbClass,
        SCENE_3A_25D,
        deskBoxes
      );
      assert.ok(pathToSnack.length > 0, `Expected path to snack desk ${entry.key}`);
    }
  }

  // Collecting a snack in 1f_left hides it in 1f_left while keeping 2f_left available
  const first1F = getClassroomRoomSnacks('1f_left')[0];
  const pickedBefore = pickNearestAvailableClassroomSnack(
    first1F.standSpot.x,
    first1F.standSpot.y,
    '1f_left',
    []
  );
  assert.equal(pickedBefore?.key, first1F.key);

  const pickedAfter = pickNearestAvailableClassroomSnack(
    first1F.standSpot.x,
    first1F.standSpot.y,
    '1f_left',
    [first1F.key]
  );
  assert.equal(pickedAfter, null);

  const otherRoomStillAvailable = pickNearestAvailableClassroomSnack(
    first1F.standSpot.x,
    first1F.standSpot.y,
    '2f_left',
    [first1F.key]
  );
  assert.ok(otherRoomStillAvailable && otherRoomStillAvailable.roomId === '2f_left');
});

test('normalizeSavedGameState deduplicates collectedClassroomSnacks and preserves valid classroomRoomId', () => {
  const normalized = normalizeSavedGameState({
    units: [{ id: 'u1', templateId: 'bunny_civil' }],
    exploration: {
      scene: '3a_sala',
      bunnyOutfit: 'uniform',
      bunnyPos: { x: 668, y: 306, dir: 'down' },
      toastPickedUp: true,
      talkedToMom: true,
      classroomRoomId: '2f_right',
      collectedClassroomSnacks: ['1f_left:desk_empty_stella', '1f_left:desk_empty_stella', '', 42],
    },
  });
  assert.ok(normalized?.exploration);
  assert.equal(normalized!.exploration!.classroomRoomId, '2f_right');
  assert.deepEqual(normalized!.exploration!.collectedClassroomSnacks, [
    '1f_left:desk_empty_stella',
  ]);
});

test('Rooftop battle grid is 100% open floor (no invisible void_rift obstacles)', () => {
  assert.equal(JUUBAN_TELHADO_MAP.cols, 10);
  assert.equal(JUUBAN_TELHADO_MAP.rows, 6);
  for (let y = 0; y < JUUBAN_TELHADO_MAP.rows; y += 1) {
    for (let x = 0; x < JUUBAN_TELHADO_MAP.cols; x += 1) {
      assert.equal(
        JUUBAN_TELHADO_MAP.terrain[y][x],
        'floor',
        `Expected rooftop battle tile (${x},${y}) to be walkable floor`
      );
    }
  }
});

test('Rooftop exploration blocks fence edges/walls and clamps legacy out-of-bounds positions inside the deck', () => {
  const hb = getFootHitbox25D('3d_telhado');
  const blockedPoints = [
    { x: 640, y: 565, label: 'past bottom green fence' },
    { x: 40, y: 420, label: 'past left angled fence' },
    { x: 1245, y: 420, label: 'past right angled fence' },
    { x: 190, y: 185, label: 'inside stairwell left concrete wall' },
    { x: 120, y: 200, label: 'inside water tank area' },
    { x: 480, y: 180, label: 'beyond top back fence' },
  ];
  for (const pt of blockedPoints) {
    assert.equal(
      isFootBlocked25D(pt.x, pt.y, hb, SCENE_3D_ROOFTOP_25D),
      true,
      `Expected ${pt.label} (${pt.x},${pt.y}) to be blocked`
    );
  }

  // Open stairwell double doors (top-left) stay walkable and clickable
  assert.equal(isFootBlocked25D(304, 205, hb, SCENE_3D_ROOFTOP_25D), false);
  assert.equal(pointInRect(304, 205, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor), true);
  assert.equal(pointInRect(304, 150, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoorClick), true);

  // Post-battle save spot (465, 405) is walkable and legacy out-of-bounds spot recovers inside deck
  assert.equal(isFootBlocked25D(465, 405, hb, SCENE_3D_ROOFTOP_25D), false);
  const clamped = findNearestWalkableSpot25D({ x: 640, y: 580 }, hb, SCENE_3D_ROOFTOP_25D);
  assert.equal(isFootBlocked25D(clamped.x, clamped.y, hb, SCENE_3D_ROOFTOP_25D), false);
  assert.ok(clamped.y <= 556, `Expected clamped legacy point inside fence, got y=${clamped.y}`);
});

test('Exiting Juuban School after Zênite (Scene 4B) and re-entering never replays the teacher cutscene', () => {
  // Fresh Chapter 1 arrival before Zênite plays the teacher cutscene once
  assert.equal(shouldPlayJuubanTeacherCutscene({ scene: '2e_escola' }), true);
  assert.equal(resolveSchoolGateDestination({ scene: '2e_escola' }), '3a_sala');

  // Once the teacher cutscene ran, re-entering routes directly to free-roam hall
  assert.equal(shouldPlayJuubanTeacherCutscene({ juubanTeacherCutsceneDone: true }), false);
  assert.equal(resolveSchoolGateDestination({ juubanTeacherCutsceneDone: true }), '3b_hall');

  // Post-Zênite legacy save without explicit flag auto-migrates juubanTeacherCutsceneDone = true
  const legacyZenithSave = normalizeSavedGameState({
    units: [{ id: 'u1', templateId: 'sailor_mercury' }],
    isZenithBattle: true,
    mapId: 'plataforma_zenite_battle',
    exploration: {
      scene: '4b_zenite',
      bunnyOutfit: 'uniform',
      bunnyPos: { x: 400, y: 360, dir: 'right' },
      toastPickedUp: true,
      talkedToMom: true,
    },
  });
  assert.equal(legacyZenithSave?.juubanTeacherCutsceneDone, true);
  assert.equal(legacyZenithSave?.exploration?.juubanTeacherCutsceneDone, true);

  // Post-Zênite Chapter 3 school save (exiting from 3b_hall to 2e_escola and re-entering)
  const schoolReentryState = normalizeSavedGameState({
    units: [{ id: 'u1', templateId: 'bunny_civil' }],
    exploration: {
      scene: '3b_hall',
      bunnyOutfit: 'uniform',
      bunnyPos: { x: 225, y: 582, dir: 'up' },
      toastPickedUp: true,
      talkedToMom: true,
      classroomCompleted: false,
      rooftopCompleted: false,
    },
  });
  assert.equal(schoolReentryState?.juubanTeacherCutsceneDone, true);
  assert.equal(
    shouldPlayJuubanTeacherCutscene({
      juubanTeacherCutsceneDone: schoolReentryState?.juubanTeacherCutsceneDone,
      scene: '2e_escola',
    }),
    false
  );
  assert.equal(
    resolveSchoolGateDestination({
      juubanTeacherCutsceneDone: schoolReentryState?.juubanTeacherCutsceneDone,
      scene: '2e_escola',
    }),
    '3b_hall'
  );

  // Chapter 4+ saves also auto-migrate juubanTeacherCutsceneDone = true
  assert.equal(resolveJuubanTeacherCutsceneDone({ scene: '4_1_telhado_noturno' }), true);
  assert.equal(resolveJuubanTeacherCutsceneDone({ ch4Scene1Completed: true }), true);
});


