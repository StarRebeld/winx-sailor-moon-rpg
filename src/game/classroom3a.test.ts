import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSROOM_3A_COORDS,
  CLASSROOM_3A_DESKS,
  CLASSROOM_3A_EMPTY_DESK_HEIGHT,
  CLASSROOM_3A_NPCS,
  CLASSROOM_3A_SEATED_DESK_IDS,
  CLASSROOM_3A_SEATED_STUDENT_HEIGHT,
  SCENE_3A_25D,
  computeClassroom3ASeatPlacement,
  findPath25D,
  getClassroom3ASolidBoxes,
  getFootHitbox25D,
  isFootBlocked25D,
  isPointWalkable25D,
  pickClassroom3ANpcByDistance,
} from './house25d';

test('Scene 3A has 3 isometric rows of desks with 2 side-by-side empty desks for Bunny and Stella', () => {
  assert.equal(CLASSROOM_3A_DESKS.length, 9);

  for (const row of [1, 2, 3] as const) {
    assert.equal(
      CLASSROOM_3A_DESKS.filter((d) => d.row === row).length,
      3,
      `Row ${row} should have 3 desks`
    );
  }

  const emptyDesks = CLASSROOM_3A_DESKS.filter((d) => d.occupant === 'empty');
  assert.equal(emptyDesks.length, 2, 'Classroom must have exactly 2 empty desks (Bunny + Stella)');
  assert.ok(emptyDesks.every((d) => d.row === 2), 'Both empty desks must sit side-by-side in row 2');

  const [bunnyDesk, stellaDesk] = emptyDesks;
  const distBunnyToDesk = Math.hypot(
    bunnyDesk.x - CLASSROOM_3A_COORDS.bunnyWindowSpot.x,
    bunnyDesk.y - CLASSROOM_3A_COORDS.bunnyWindowSpot.y
  );
  assert.ok(distBunnyToDesk > 45 && distBunnyToDesk < 110, `Unexpected distance to Bunny desk: ${distBunnyToDesk}`);

  const distStellaToDesk = Math.hypot(
    stellaDesk.x - CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.x,
    stellaDesk.y - CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.y
  );
  assert.ok(distStellaToDesk > 45 && distStellaToDesk < 110, `Unexpected distance to Stella desk: ${distStellaToDesk}`);

  const distBunnyToStella = Math.hypot(
    CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.x - CLASSROOM_3A_COORDS.bunnyWindowSpot.x,
    CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.y - CLASSROOM_3A_COORDS.bunnyWindowSpot.y
  );
  assert.ok(
    distBunnyToStella > 160 && distBunnyToStella < 270,
    `Bunny and Stella must sit at two separate side-by-side desks (dist=${distBunnyToStella})`
  );

  // Naru and Umino must be seated in the classroom
  assert.equal(CLASSROOM_3A_DESKS.filter((d) => d.occupant === 'naru').length, 1);
  assert.equal(CLASSROOM_3A_DESKS.filter((d) => d.occupant === 'umino').length, 1);
});

test('Scene 3A desks block walking through them while door, window spot, and NPC stand spots remain free', () => {
  const hb = getFootHitbox25D('3a_sala');
  const solidBoxes = getClassroom3ASolidBoxes();

  // Every desk must block movement over its center footprint
  for (const desk of CLASSROOM_3A_DESKS) {
    assert.equal(
      isFootBlocked25D(desk.x, desk.y - 12, hb, SCENE_3A_25D, solidBoxes),
      true,
      `Desk ${desk.id} must be solid`
    );
  }

  // Haruna and the overlaid podium sit on the raised stage (blocked from main floor)
  assert.equal(
    isPointWalkable25D(CLASSROOM_3A_NPCS.haruna.x, CLASSROOM_3A_NPCS.haruna.y, SCENE_3A_25D),
    false
  );
  assert.equal(
    isPointWalkable25D(CLASSROOM_3A_COORDS.podium.x, CLASSROOM_3A_COORDS.podium.y, SCENE_3A_25D),
    false
  );

  // Entry door, Stella cutscene spots, Bunny's window spot, and every NPC standSpot must be free and walkable
  const freeSpots = [
    CLASSROOM_3A_COORDS.doorEntry,
    CLASSROOM_3A_COORDS.stellaDoorEntry,
    CLASSROOM_3A_COORDS.stellaFrontSpot,
    CLASSROOM_3A_COORDS.bunnyWindowSpot,
    CLASSROOM_3A_COORDS.stellaEmptyDeskSpot,
    CLASSROOM_3A_NPCS.haruna.standSpot,
    CLASSROOM_3A_NPCS.naru.standSpot,
    CLASSROOM_3A_NPCS.umino.standSpot,
    CLASSROOM_3A_NPCS.stella.standSpot,
  ];
  for (const spot of freeSpots) {
    assert.equal(
      isFootBlocked25D(spot.x, spot.y, hb, SCENE_3A_25D, solidBoxes),
      false,
      `Spot (${spot.x}, ${spot.y}) must be walkable and unblocked`
    );
  }
});

test('Scene 3A allows pathfinding from sliding door through aisles to Haruna, Naru, Umino, and window desk', () => {
  const hb = getFootHitbox25D('3a_sala');
  const solidBoxes = getClassroom3ASolidBoxes();
  const start = CLASSROOM_3A_COORDS.doorEntry;

  const destinations = [
    { name: 'haruna', pt: CLASSROOM_3A_NPCS.haruna.standSpot },
    { name: 'naru', pt: CLASSROOM_3A_NPCS.naru.standSpot },
    { name: 'umino', pt: CLASSROOM_3A_NPCS.umino.standSpot },
    { name: 'stella', pt: CLASSROOM_3A_NPCS.stella.standSpot },
    { name: 'windowSpot', pt: CLASSROOM_3A_COORDS.bunnyWindowSpot },
    { name: 'stellaFrontSpot', pt: CLASSROOM_3A_COORDS.stellaFrontSpot },
  ];

  for (const dest of destinations) {
    const path = findPath25D(
      start.x,
      start.y,
      dest.pt.x,
      dest.pt.y,
      hb,
      SCENE_3A_25D,
      solidBoxes
    );
    assert.ok(path.length > 0, `Expected walkable path from door to ${dest.name}`);
  }

  // Stella walks from her front introduction spot straight to the single empty desk beside Bunny
  const stellaPath = findPath25D(
    CLASSROOM_3A_COORDS.stellaFrontSpot.x,
    CLASSROOM_3A_COORDS.stellaFrontSpot.y,
    CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.x,
    CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.y,
    hb,
    SCENE_3A_25D,
    solidBoxes
  );
  assert.ok(stellaPath.length > 0, 'Expected walkable path for Stella to the empty desk');
});

test('pickClassroom3ANpcByDistance picks nearest in-range NPC and ignores out-of-range ones', () => {
  assert.equal(
    pickClassroom3ANpcByDistance([
      { id: 'haruna', dist: 140, radius: 112 },
      { id: 'naru', dist: 80, radius: 96 },
      { id: 'umino', dist: 65, radius: 96 },
      { id: 'stella', dist: 42, radius: 88 },
    ]),
    'stella'
  );
  assert.equal(
    pickClassroom3ANpcByDistance([
      { id: 'haruna', dist: 200, radius: 112 },
      { id: 'naru', dist: 180, radius: 96 },
      { id: 'umino', dist: 160, radius: 96 },
      { id: 'stella', dist: 130, radius: 88 },
    ]),
    null
  );
});

test('Scene 3A seated placements anchor Bunny (window) and Stella (beside) behind their empty desks facing right', () => {
  const bunnyDesk = CLASSROOM_3A_DESKS.find((d) => d.id === CLASSROOM_3A_SEATED_DESK_IDS.bunny);
  const stellaDesk = CLASSROOM_3A_DESKS.find((d) => d.id === CLASSROOM_3A_SEATED_DESK_IDS.stella);
  assert.ok(bunnyDesk && bunnyDesk.occupant === 'empty' && bunnyDesk.row === 2 && bunnyDesk.col === 1);
  assert.ok(stellaDesk && stellaDesk.occupant === 'empty' && stellaDesk.row === 2 && stellaDesk.col === 2);

  const bunnySeat = computeClassroom3ASeatPlacement(bunnyDesk);
  const stellaSeat = computeClassroom3ASeatPlacement(stellaDesk);

  for (const [label, desk, seat] of [
    ['bunny', bunnyDesk, bunnySeat],
    ['stella', stellaDesk, stellaSeat],
  ] as const) {
    assert.equal(seat.direction, 'right', `${label} must face the blackboard on the right`);
    // Chair seat lies slightly left of flipped desk center (much closer than the aisle stand spot)
    assert.ok(seat.seatX < desk.x && desk.x - seat.seatX < 30, `${label} seatX must rest over the chair`);
    // Head top matches seated classmates (baseH = 180 * scale)
    const expectedHeadTop = desk.y - CLASSROOM_3A_SEATED_STUDENT_HEIGHT * seat.scale;
    assert.ok(Math.abs(seat.headTopY - expectedHeadTop) < 0.01, `${label} head must align with classmates`);
    // Bottom clip sits tucked strictly behind the desk top & front apron (never poking below floor/legs)
    assert.ok(
      seat.clipBottomY < desk.y && seat.clipBottomY > desk.y - CLASSROOM_3A_EMPTY_DESK_HEIGHT * seat.scale,
      `${label} clipBottomY must fall inside the desk height band`
    );
    // Seated feet anchor lies above desk.y so legs never drop past the desk front feet
    assert.ok(seat.seatFeetY < desk.y && seat.seatFeetY > seat.clipBottomY);
    // Visible height from head top down to clipBottomY preserves head, face, torso, and arms
    const visibleHeight = seat.clipBottomY - seat.headTopY;
    assert.ok(
      visibleHeight >= 120 * seat.scale,
      `${label} visible seated height must preserve torso and arms above the desk`
    );
  }

  // Row 2 col 2 is slightly closer to the camera, so Stella scales slightly larger than Bunny
  assert.ok(stellaSeat.scale > bunnySeat.scale);
  assert.ok(stellaSeat.seatX > bunnySeat.seatX);
});
