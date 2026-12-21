import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTER_ASSETS, MAP_ASSETS } from '../config/assetRegistry';
import { createMakotoCivilUnit, JUUBAN_TELHADO_MAP } from './scenarios';
import { getSpeakerVoiceProfile } from '../audio/audioProfiles';
import {
  SCHOOL_CH3_STUDENT_DEFS,
  SCHOOL_CH3_TRIGGERS,
  getFootHitbox25D,
  getScene25DConfig,
  isPointWalkable25D,
  pointInRect,
} from './house25d';
import { getTacticalGridProjection } from './gridProjection';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');

test('All 6 Chapter 3 Juuban School and Makoto Civil image assets exist on disk', () => {
  const urls = [
    MAP_ASSETS.escola_hall_terreo.backgroundUrl,
    MAP_ASSETS.escola_corredor_superior.backgroundUrl,
    MAP_ASSETS.escola_patio_interno.backgroundUrl,
    MAP_ASSETS.escola_telhado_battle.backgroundUrl,
    CHARACTER_ASSETS.makoto_civil.spriteBundle?.sheet1Url,
    CHARACTER_ASSETS.makoto_civil.portraitGridUrl,
  ];
  for (const url of urls) {
    assert.ok(url, 'Asset URL must be defined');
    const diskPath = path.join(PUBLIC_ROOT, url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing asset on disk: ${diskPath}`);
  }
});

test('Makoto Kino (Civil) asset registry, unit factory, and voice profile are configured', () => {
  const slot = CHARACTER_ASSETS.makoto_civil;
  assert.ok(slot, 'CHARACTER_ASSETS.makoto_civil must exist');
  assert.equal(slot.spriteBundle?.layout, 'makoto_3x2_magenta');
  assert.ok(slot.portraitGridUrl?.endsWith('image__5__33df37ec.jpg'));

  const unit = createMakotoCivilUnit(4, 3);
  assert.equal(unit.templateId, 'makoto_civil');
  assert.equal(unit.name, 'Makoto Kino (Civil)');
  assert.equal(unit.series, 'Sailor Moon');

  const voice = getSpeakerVoiceProfile('makoto_civil');
  assert.equal(voice.pitchClass, 'mid');
  assert.equal(voice.baseFreqHz, 420);
});

test('Juuban School maps, floor connections, obstacles, and 10x6 rooftop tactical grid are valid', () => {
  assert.equal(MAP_ASSETS.escola_telhado_battle.gridCols, 10);
  assert.equal(MAP_ASSETS.escola_telhado_battle.gridRows, 6);
  assert.equal(JUUBAN_TELHADO_MAP.cols, 10);
  assert.equal(JUUBAN_TELHADO_MAP.rows, 6);

  const roofProj = getTacticalGridProjection('escola_telhado_battle');
  assert.equal(roofProj.mode, 'perspective');
  assert.equal(roofProj.cols, 10);
  assert.equal(roofProj.rows, 6);

  // Hall Térreo walkable spawns & solid lockers
  const hall = getScene25DConfig('3b_hall');
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.hall.startSpot.x, SCHOOL_CH3_TRIGGERS.hall.startSpot.y, hall));
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.x, SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.y, hall));
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn.x, SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn.y, hall));
  assert.equal(isPointWalkable25D(680, 240, hall), false, 'Lockers should block walking');
  assert.equal(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.x,
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.y,
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor
    ),
    false,
    'Hall courtyardDoor spawn must sit outside the trigger box'
  );
  assert.ok(
    pointInRect(
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn.x,
      240,
      SCHOOL_CH3_TRIGGERS.hall.courtyardDoor
    )
  );

  // Corredor Superior reused for 1F and 2F
  const cor1 = getScene25DConfig('3b_corredor_1f');
  const cor2 = getScene25DConfig('3b_corredor_2f');
  assert.equal(cor1, cor2);
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn.x, SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn.y, cor1));
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn.x, SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn.y, cor1));

  // Pátio Interno walkable areas & solid fountain/tables
  const yard = getScene25DConfig('3c_patio');
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn.x, SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn.y, yard));
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.courtyard.bunnyCutsceneSpot.x, SCHOOL_CH3_TRIGGERS.courtyard.bunnyCutsceneSpot.y, yard));
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.x, SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.y, yard));
  assert.equal(isPointWalkable25D(850, 390, yard), false, 'Fountain should block walking');
  assert.equal(isPointWalkable25D(410, 340, yard), false, 'NW picnic table should block walking');

  // Telhado walkable spawn & hitbox
  const roof = getScene25DConfig('3d_telhado');
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn.x, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn.y, roof));
  assert.ok(isPointWalkable25D(SCHOOL_CH3_TRIGGERS.rooftop.centerSpot.x, SCHOOL_CH3_TRIGGERS.rooftop.centerSpot.y, roof));
  assert.equal(getFootHitbox25D('3d_telhado').halfW, 9);

  // Student NPCs populated for Hall, Corridor, and Courtyard
  assert.ok(SCHOOL_CH3_STUDENT_DEFS.hall.length >= 3);
  assert.ok(SCHOOL_CH3_STUDENT_DEFS.corridor.length >= 3);
  assert.ok(SCHOOL_CH3_STUDENT_DEFS.courtyard.length >= 3);
});
