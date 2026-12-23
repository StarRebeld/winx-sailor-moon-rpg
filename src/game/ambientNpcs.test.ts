import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMBIENT_NPC_CELLS,
  AMBIENT_NPCS,
  computeAmbientNpcState,
  getAmbientNpcsForMap,
  type AmbientNpcCharacterId,
} from './ambientNpcs';
import { OVERWORLD_MAPS, isPointWalkable } from './overworldData';

test('all 8 ambient NPC characters map to unique 4x4 grid cells', () => {
  const keys = Object.keys(AMBIENT_NPC_CELLS) as AmbientNpcCharacterId[];
  assert.equal(keys.length, 8);
  const usedCells = new Set<string>();
  for (const id of keys) {
    const c = AMBIENT_NPC_CELLS[id];
    assert.ok(c.row >= 0 && c.row < 4, `Row out of range for ${id}`);
    assert.ok(c.idleCol >= 0 && c.idleCol < 4, `Idle col out of range for ${id}`);
    assert.ok(c.walkCol >= 0 && c.walkCol < 4, `Walk col out of range for ${id}`);
    assert.notEqual(c.idleCol, c.walkCol, `Idle and walk col must differ for ${id}`);
    const kIdle = `${c.row},${c.idleCol}`;
    const kWalk = `${c.row},${c.walkCol}`;
    assert.ok(!usedCells.has(kIdle), `Duplicate cell ${kIdle}`);
    assert.ok(!usedCells.has(kWalk), `Duplicate cell ${kWalk}`);
    usedCells.add(kIdle);
    usedCells.add(kWalk);
  }
});

test('all ambient NPC patrol waypoints are walkable and strictly clear of warps', () => {
  for (const npc of AMBIENT_NPCS) {
    const map = OVERWORLD_MAPS[npc.mapId];
    assert.ok(map, `Unknown mapId ${npc.mapId} for ambient NPC ${npc.id}`);
    assert.ok(npc.waypoints.length >= 2, `NPC ${npc.id} should patrol at least 2 waypoints`);
    assert.ok(npc.lines.length >= 1, `NPC ${npc.id} should have at least 1 dialogue line`);

    for (const wp of npc.waypoints) {
      assert.ok(
        isPointWalkable(map, wp.x, wp.y, 12, 8, { cloudTowerUnsealed: true }),
        `Waypoint (${wp.x}, ${wp.y}) for ${npc.id} on ${map.id} is not walkable`
      );
      for (const warp of map.warps) {
        const margin = 36;
        const overlapsWarp =
          wp.x >= warp.x - margin &&
          wp.x <= warp.x + warp.w + margin &&
          wp.y >= warp.y - margin &&
          wp.y <= warp.y + warp.h + margin;
        assert.ok(
          !overlapsWarp,
          `Ambient NPC ${npc.id} waypoint (${wp.x}, ${wp.y}) is too close to warp ${warp.id} on ${map.id}`
        );
      }
    }
  }
});

test('ambient NPCs populate Alfea, Magix, and Tokyo maps and animate idle/walk cleanly', () => {
  assert.ok(getAmbientNpcsForMap('patio_alfea').length >= 2);
  assert.ok(getAmbientNpcsForMap('salao_alfea').length >= 2);
  assert.ok(getAmbientNpcsForMap('praca_magix').length >= 2);
  assert.ok(getAmbientNpcsForMap('ruas_juuban').length >= 2);
  assert.ok(getAmbientNpcsForMap('parque_portal_tokyo').length >= 2);

  const sample = AMBIENT_NPCS[0];
  const cell = AMBIENT_NPC_CELLS[sample.character];
  let sawMoving = false;
  let sawIdle = false;
  let sawWalkFrame = false;
  for (let i = 0; i < 80; i++) {
    const st = computeAmbientNpcState(sample, i * 0.15);
    if (st.moving) sawMoving = true;
    else sawIdle = true;
    if (st.frameCol === cell.walkCol) sawWalkFrame = true;
  }
  assert.ok(sawMoving, 'Ambient NPC must walk along its route');
  assert.ok(sawIdle, 'Ambient NPC must pause gently between patrol legs');
  assert.ok(sawWalkFrame, 'Ambient NPC must switch to its walk step sprite frame');
});
