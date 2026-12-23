import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { OVERWORLD_MAP_ASSETS } from '../config/assetRegistry';
import {
  OVERWORLD_HEROES,
  OVERWORLD_MAPS,
  OVERWORLD_MAP_LIST,
  clampAndSlideMovement,
  computePatrolPosition,
  createOverworldEncounterUnits,
  findNearbyInteractable,
  findTriggeredWarp,
  isPointWalkable,
} from './overworldData';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('All 8 official 16:9 overworld backdrop assets exist on disk', () => {
  for (const [key, url] of Object.entries(OVERWORLD_MAP_ASSETS)) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing overworld map ${key}: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 50_000, `Unexpectedly small overworld map ${key}`);
  }
});

test('Overworld exposes all 10 playable civil heroines', () => {
  assert.equal(OVERWORLD_HEROES.length, 10);
  assert.deepEqual(
    OVERWORLD_HEROES.map((h) => h.id),
    ['bunny', 'ami', 'rei', 'makoto', 'minako', 'bloom', 'stella', 'flora', 'tecna', 'musa']
  );
  // Ensure the 5 native 4×4 green-screen heroes are wired accurately
  for (const id of ['rei', 'minako', 'bloom', 'flora', 'musa'] as const) {
    const hero = OVERWORLD_HEROES.find((h) => h.id === id);
    assert.equal(hero?.source.kind, 'explore4x4');
  }
});

test('Every warp connects to a real map with a walkable spawn point', () => {
  for (const map of OVERWORLD_MAP_LIST) {
    assert.equal(
      isPointWalkable(map, map.defaultSpawn.x, map.defaultSpawn.y),
      true,
      `Default spawn blocked on ${map.id}`
    );
    for (const warp of map.warps) {
      const target = OVERWORLD_MAPS[warp.targetMap];
      assert.ok(target, `Invalid targetMap ${warp.targetMap} on warp ${warp.id}`);
      assert.equal(
        isPointWalkable(target, warp.spawnX, warp.spawnY),
        true,
        `Warp ${warp.id} arrival (${warp.spawnX},${warp.spawnY}) blocked on ${target.id}`
      );
      // Confirm warp zone itself actually triggers on its center
      const triggered = findTriggeredWarp(map, warp.x + warp.w / 2, warp.y + warp.h / 2);
      assert.equal(triggered?.id, warp.id, `Warp center did not trigger ${warp.id}`);
    }
  }
});

test('Realistic collision keeps water, buildings, and sealed Cloud Tower gate blocked while bridges remain walkable', () => {
  // Tokyo Park pond blocks water, allows wooden bridge
  const park = OVERWORLD_MAPS.parque_portal_tokyo;
  assert.equal(isPointWalkable(park, 480, 220), false, 'North pond must block');
  assert.equal(isPointWalkable(park, 480, 490), false, 'South pond must block');
  assert.equal(isPointWalkable(park, 480, 350), true, 'Wooden bridge must be walkable');

  // Dark Forest swamp & river block water, allow right bridge and northwest chest trail
  const forest = OVERWORLD_MAPS.floresta_negra;
  assert.equal(isPointWalkable(forest, 600, 620), false, 'Swamp water must block');
  assert.equal(isPointWalkable(forest, 1000, 290), true, 'Right wooden bridge must be walkable');
  assert.equal(isPointWalkable(forest, 392, 162), true, 'Treasure chest trail must be reachable');
  const nearChest = findNearbyInteractable(forest, 400, 175);
  assert.equal(nearChest?.kind, 'chest');

  // Cloud Tower main gate is sealed while courtyard & left bridge remain walkable
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  assert.equal(isPointWalkable(tower, 750, 220), false, 'Sealed Cloud Tower gate must block');
  assert.equal(isPointWalkable(tower, 180, 398), true, 'Left cliff bridge must be walkable');
  assert.equal(isPointWalkable(tower, 750, 400), true, 'Arcane courtyard must be walkable');

  // Sliding movement keeps player against barrier instead of sticking/tunneling
  const slid = clampAndSlideMovement(tower, 750, 290, 20, -40);
  assert.ok(slid.y >= 280, 'Player must not clip into Cloud Tower sealed gate');
});

test('Patrolling monsters and 10x6 tactical encounters generate valid Forest & Cloud Tower battles', () => {
  const forest = OVERWORLD_MAPS.floresta_negra;
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  assert.ok(forest.monsters.length >= 2);
  assert.ok(tower.monsters.length >= 2);

  for (const m of [...forest.monsters, ...tower.monsters]) {
    const pos = computePatrolPosition(m, 1.25);
    assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y));
  }

  const forestUnits = createOverworldEncounterUnits('forest');
  assert.equal(forestUnits.filter((u) => u.faction === 'ally').length, 4);
  assert.ok(forestUnits.filter((u) => u.faction === 'enemy').length >= 3);

  const towerUnits = createOverworldEncounterUnits('cloud_tower');
  assert.equal(towerUnits.filter((u) => u.faction === 'ally').length, 4);
  assert.ok(towerUnits.filter((u) => u.faction === 'enemy').length >= 4);
  const ctJadeite = towerUnits.find((u) => u.templateId === 'jadeite');
  const frMino = forestUnits.find((u) => u.templateId === 'minotauro_magix');
  const ctMino = towerUnits.find((u) => u.templateId === 'minotauro_magix');
  assert.ok(ctJadeite && frMino && ctMino);
  assert.ok(ctMino.maxHp > frMino.maxHp, 'Cloud Tower enemies must be higher level than Forest');
});
