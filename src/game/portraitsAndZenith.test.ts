import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CHARACTER_ASSETS } from '../config/assetRegistry';
import {
  ZENITH_BATTLE_MAP,
  createSailorMercuryUnit,
  createTecnaWinxUnit,
  createZenithDroneUnit,
  createZenithRobotUnit,
} from './scenarios';
import { computeTurnOrderEntries } from './tacticalCombat';
import { computeReachableTiles, getUnitAt } from './tacticalLogic';

const HD_PORTRAIT_TARGETS = [
  'ami_civil',
  'sailor_mercury',
  'tecna_winx',
  'classroom_haruna',
] as const;

test('All 4 new HD 2x2 portrait sheets are registered and exist on disk', () => {
  for (const id of HD_PORTRAIT_TARGETS) {
    const slot = CHARACTER_ASSETS[id];
    assert.ok(slot, `Missing CHARACTER_ASSETS entry for ${id}`);
    assert.ok(slot.portraitGridUrl, `Missing portraitGridUrl for ${id}`);
    assert.notEqual(slot, CHARACTER_ASSETS.galaxia, `${id} must not alias galaxia`);

    const diskPath = path.join(process.cwd(), 'public', slot.portraitGridUrl);
    assert.ok(fs.existsSync(diskPath), `Asset file missing on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 10000, `Asset file looks unexpectedly small: ${diskPath}`);
  }
});

test('Tecna spawns on integer tile (2, 1) in Zenith battle and is selectable in grid and turn order', () => {
  const mercury = createSailorMercuryUnit(2, 3);
  const tecna = createTecnaWinxUnit(2, 1);
  const drone1 = createZenithDroneUnit(1, 7, 1);
  const drone2 = createZenithDroneUnit(2, 8, 3);
  const robot = createZenithRobotUnit(1, 8, 2);
  const roster = [mercury, tecna, drone1, drone2, robot];

  assert.equal(Number.isInteger(tecna.x), true);
  assert.equal(Number.isInteger(tecna.y), true);
  assert.equal(tecna.x, 2);
  assert.equal(tecna.y, 1);
  assert.notEqual(ZENITH_BATTLE_MAP.terrain[tecna.y]?.[tecna.x], 'wall');

  const pickedTecna = getUnitAt(roster, 2, 1);
  assert.ok(pickedTecna, 'Tecna must be clickable at (2, 1)');
  assert.equal(pickedTecna.templateId, 'tecna_winx');

  const pickedMercury = getUnitAt(roster, 2, 3);
  assert.ok(pickedMercury, 'Sailor Mercury must be clickable at (2, 3)');
  assert.equal(pickedMercury.templateId, 'sailor_mercury');

  const order = computeTurnOrderEntries(roster, 'player');
  const tecnaEntry = order.find((e) => e.templateId === 'tecna_winx');
  assert.ok(tecnaEntry, 'Tecna must appear in turn order strip');

  const reachable = computeReachableTiles(tecna, roster, ZENITH_BATTLE_MAP);
  assert.ok(reachable.length > 0, 'Tecna must have reachable movement tiles');
  assert.ok(
    reachable.some((t) => t.x === 2 && t.y === 2),
    'Tecna must be able to step to (2, 2) right beside Sailor Mercury'
  );

  assert.equal(tecna.skills.length, 4, 'Tecna must have all 4 skills');
  assert.deepEqual(
    tecna.skills.map((s) => s.id),
    [
      'tecna_raio_tecnologico',
      'tecna_firewall_digital',
      'tecna_sobrecarga_sistema',
      'tecna_tempestade_dados',
    ]
  );
});
