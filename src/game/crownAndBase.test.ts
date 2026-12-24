import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_ASSETS, MAP_ASSETS } from '../config/assetRegistry';
import { getSpeakerVoiceProfile } from '../audio/audioProfiles';
import { getCutInAccentColor } from './appHelpers';
import {
  BASE_5C_TRIGGERS,
  CENTRO_5A_TRIGGERS,
  CROWN_5B_TRIGGERS,
  SCENE_2A_25D,
  SCENE_5A_CENTRO_25D,
  SCENE_5B_CROWN_25D,
  SCENE_5C_BASE_25D,
  SCHOOL_CH3_TRIGGERS,
  TOKYO_2C_EXITS,
  findPath25D,
  getFootHitbox25D,
  getScene25DConfig,
  isPointWalkable25D,
  resolveAxisSeparatedMove25D,
} from './house25d';
import {
  BASE_SECRETA_MAP,
  CENTRO_TOQUIO_MAP,
  SALAO_CROWN_MAP,
  createMamoruCivilUnit,
} from './scenarios';

test('new maps and Mamoru Chiba asset entries are registered properly', () => {
  assert.ok(MAP_ASSETS.centro_toquio.backgroundUrl?.includes('bbadb63a'));
  assert.ok(MAP_ASSETS.salao_crown.backgroundUrl?.includes('519a05e5'));
  assert.ok(MAP_ASSETS.base_secreta.backgroundUrl?.includes('373cd31e'));
  assert.equal(CHARACTER_ASSETS.mamoru_civil.spriteBundle?.layout, 'mamoru_3x2_magenta');
  assert.ok(CHARACTER_ASSETS.mamoru_civil.portraitGridUrl?.includes('01a904f4'));
});

test('Mamoru Chiba unit, voice profile, accent color, and maps instantiate cleanly', () => {
  const mamoru = createMamoruCivilUnit(3, 4);
  assert.equal(mamoru.templateId, 'mamoru_civil');
  assert.equal(mamoru.name, 'Mamoru Chiba');
  assert.equal(mamoru.x, 3);
  assert.equal(mamoru.y, 4);
  assert.ok(mamoru.lore.length > 10);

  const voice = getSpeakerVoiceProfile('mamoru_civil');
  assert.equal(voice.baseFreqHz, 215);
  assert.equal(getCutInAccentColor('mamoru_civil'), '#38BDF8');

  assert.equal(CENTRO_TOQUIO_MAP.id, 'centro_toquio');
  assert.equal(SALAO_CROWN_MAP.id, 'salao_crown');
  assert.equal(BASE_SECRETA_MAP.id, 'base_secreta');
});

test('getScene25DConfig resolves 5a_centro, 5b_crown, and 5c_base', () => {
  assert.equal(getScene25DConfig('5a_centro'), SCENE_5A_CENTRO_25D);
  assert.equal(getScene25DConfig('5b_crown'), SCENE_5B_CROWN_25D);
  assert.equal(getScene25DConfig('5c_base'), SCENE_5C_BASE_25D);
  assert.equal(getFootHitbox25D('5b_crown').halfW, 8);
});

test('Tokyo South exit and school exit are walkable and reachable', () => {
  assert.ok(
    isPointWalkable25D(
      TOKYO_2C_EXITS.southCenter.returnPos.x,
      TOKYO_2C_EXITS.southCenter.returnPos.y,
      SCENE_2A_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      TOKYO_2C_EXITS.southCenter.signPos.x,
      TOKYO_2C_EXITS.southCenter.signPos.y,
      SCENE_2A_25D
    )
  );
  assert.ok(SCHOOL_CH3_TRIGGERS.hall.frontExit.minY < SCHOOL_CH3_TRIGGERS.hall.frontExit.maxY);
});

test('Centro de Tóquio pathfinding connects Tokyo exit to Salão Crown entrance', () => {
  const hb = getFootHitbox25D('5a_centro');
  assert.ok(
    isPointWalkable25D(
      CENTRO_5A_TRIGGERS.fromTokyoSpawn.x,
      CENTRO_5A_TRIGGERS.fromTokyoSpawn.y,
      SCENE_5A_CENTRO_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      CENTRO_5A_TRIGGERS.fromCrownSpawn.x,
      CENTRO_5A_TRIGGERS.fromCrownSpawn.y,
      SCENE_5A_CENTRO_25D
    )
  );
  const path = findPath25D(
    CENTRO_5A_TRIGGERS.fromTokyoSpawn.x,
    CENTRO_5A_TRIGGERS.fromTokyoSpawn.y,
    890,
    438,
    hb,
    SCENE_5A_CENTRO_25D
  );
  assert.ok(path.length > 0);
});

test('Salão Crown pathfinding connects entrance, Mamoru counter zone, Sailor V, and secret door', () => {
  const hb = getFootHitbox25D('5b_crown');
  assert.ok(
    isPointWalkable25D(
      CROWN_5B_TRIGGERS.fromCentroSpawn.x,
      CROWN_5B_TRIGGERS.fromCentroSpawn.y,
      SCENE_5B_CROWN_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      CROWN_5B_TRIGGERS.mamoruTriggerZone.standSpot.x,
      CROWN_5B_TRIGGERS.mamoruTriggerZone.standSpot.y,
      SCENE_5B_CROWN_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      CROWN_5B_TRIGGERS.sailorVPos.standSpot.x,
      CROWN_5B_TRIGGERS.sailorVPos.standSpot.y,
      SCENE_5B_CROWN_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      CROWN_5B_TRIGGERS.fromBaseSpawn.x,
      CROWN_5B_TRIGGERS.fromBaseSpawn.y,
      SCENE_5B_CROWN_25D
    )
  );
  // Mamoru himself stands behind the solid golden counter
  assert.equal(
    isPointWalkable25D(
      CROWN_5B_TRIGGERS.mamoruPos.x,
      CROWN_5B_TRIGGERS.mamoruPos.y,
      SCENE_5B_CROWN_25D
    ),
    false
  );
  const pathToSailorV = findPath25D(
    CROWN_5B_TRIGGERS.fromCentroSpawn.x,
    CROWN_5B_TRIGGERS.fromCentroSpawn.y,
    CROWN_5B_TRIGGERS.sailorVPos.standSpot.x,
    CROWN_5B_TRIGGERS.sailorVPos.standSpot.y,
    hb,
    SCENE_5B_CROWN_25D
  );
  assert.ok(pathToSailorV.length > 0);
});

test('Base Secreta spawn and followers are safely separated from the exit hitbox', () => {
  const spawn = BASE_5C_TRIGGERS.fromCrownSpawn;
  const exit = BASE_5C_TRIGGERS.toCrownExit;
  const stella = { x: spawn.x - 44, y: spawn.y + 10 };
  const luna = { x: spawn.x + 42, y: spawn.y + 10 };

  const inExit = (p: { x: number; y: number }) =>
    p.x >= exit.minX && p.x <= exit.maxX && p.y >= exit.minY && p.y <= exit.maxY;

  assert.equal(inExit(spawn), false);
  assert.equal(inExit(stella), false);
  assert.equal(inExit(luna), false);
  assert.ok(spawn.x - exit.maxX >= 100);
  assert.ok(isPointWalkable25D(spawn.x, spawn.y, SCENE_5C_BASE_25D));
  assert.ok(isPointWalkable25D(stella.x, stella.y, SCENE_5C_BASE_25D));
  assert.ok(isPointWalkable25D(luna.x, luna.y, SCENE_5C_BASE_25D));
});

test('Base Secreta pathfinding connects door spawn to central computer terminals', () => {
  const hb = getFootHitbox25D('5c_base');
  assert.ok(
    isPointWalkable25D(
      BASE_5C_TRIGGERS.fromCrownSpawn.x,
      BASE_5C_TRIGGERS.fromCrownSpawn.y,
      SCENE_5C_BASE_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      BASE_5C_TRIGGERS.terminalZone.standSpot.x,
      BASE_5C_TRIGGERS.terminalZone.standSpot.y,
      SCENE_5C_BASE_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      BASE_5C_TRIGGERS.tecnaPos.x,
      BASE_5C_TRIGGERS.tecnaPos.y,
      SCENE_5C_BASE_25D
    )
  );
  assert.ok(
    isPointWalkable25D(
      BASE_5C_TRIGGERS.amiPos.x,
      BASE_5C_TRIGGERS.amiPos.y,
      SCENE_5C_BASE_25D
    )
  );
  const path = findPath25D(
    BASE_5C_TRIGGERS.fromCrownSpawn.x,
    BASE_5C_TRIGGERS.fromCrownSpawn.y,
    BASE_5C_TRIGGERS.terminalZone.standSpot.x,
    BASE_5C_TRIGGERS.terminalZone.standSpot.y,
    hb,
    SCENE_5C_BASE_25D
  );
  assert.ok(path.length > 0);
});

test('Base Secreta diagonal polygon edges glide smoothly when holding down/right', () => {
  const hb = getFootHitbox25D('5c_base');
  // Near lower-left angled edge (172,488) -> (590,695): holding pure Down should slide smoothly down-right
  let pos = { x: 260, y: 515 };
  let totalMoved = 0;
  for (let i = 0; i < 12; i++) {
    const res = resolveAxisSeparatedMove25D(pos.x, pos.y, 0, 5, hb, SCENE_5C_BASE_25D);
    totalMoved += Math.hypot(res.x - pos.x, res.y - pos.y);
    pos = { x: res.x, y: res.y };
    assert.ok(isPointWalkable25D(pos.x, pos.y, SCENE_5C_BASE_25D));
  }
  assert.ok(totalMoved > 30, `expected smooth sliding along angled edge, moved=${totalMoved}`);
  assert.ok(pos.y > 525, 'should continue moving downward along the angled deck edge');
  assert.ok(pos.x > 260, 'should slide smoothly rightward along the angled deck edge');
});

