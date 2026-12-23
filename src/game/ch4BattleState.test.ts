import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CH4_S1_SAVE_KEY,
  CH4_S1_VICTORY_COINS,
  clearCh4BattleSnapshot,
  cloneInventory,
  computeCh4VictoryReward,
  loadCh4BattleSnapshot,
  parseCh4BattleSnapshot,
  saveCh4BattleSnapshot,
} from './ch4BattleState';
import { buildCh4Scene1Units } from './ch4Scene1';
import type { InventoryItem } from './types';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

const sampleInventory: InventoryItem[] = [
  {
    id: 'toast',
    name: 'Pão Torrado',
    description: 'Recupera HP',
    quantity: 2,
    healHp: 40,
    healMp: 0,
    price: 25,
    iconKey: 'melonpan',
  },
];

test('ch4BattleState saves, loads, and clears a valid mid-battle snapshot', () => {
  const storage = makeMemoryStorage();
  const units = buildCh4Scene1Units();
  units[0] = { ...units[0], hp: 82, x: 3, y: 2, hasMoved: true };

  const ok = saveCh4BattleSnapshot(
    {
      turnNumber: 3,
      units,
      initialInventory: sampleInventory,
      selectedUnitId: units[0].id,
      showDangerZone: true,
      enemySpeed: 2,
    },
    storage
  );
  assert.equal(ok, true);

  const loaded = loadCh4BattleSnapshot(storage);
  assert.ok(loaded);
  assert.equal(loaded.turnNumber, 3);
  assert.equal(loaded.units[0].hp, 82);
  assert.equal(loaded.units[0].x, 3);
  assert.equal(loaded.units[0].hasMoved, true);
  assert.equal(loaded.selectedUnitId, units[0].id);
  assert.equal(loaded.showDangerZone, true);
  assert.equal(loaded.enemySpeed, 2);
  assert.equal(loaded.initialInventory[0].quantity, 2);

  clearCh4BattleSnapshot(storage);
  assert.equal(storage.getItem(CH4_S1_SAVE_KEY), null);
  assert.equal(loadCh4BattleSnapshot(storage), null);
});

test('parseCh4BattleSnapshot rejects corrupt JSON, wrong version, and concluded battles', () => {
  assert.equal(parseCh4BattleSnapshot(null), null);
  assert.equal(parseCh4BattleSnapshot('{not-json'), null);
  assert.equal(parseCh4BattleSnapshot(JSON.stringify({ version: 99, turnNumber: 1, units: [] })), null);

  const defeatedEnemies = buildCh4Scene1Units().map((u) =>
    u.faction === 'enemy' ? { ...u, hp: 0 } : u
  );
  assert.equal(
    parseCh4BattleSnapshot(
      JSON.stringify({
        version: 1,
        savedAt: 123,
        turnNumber: 2,
        units: defeatedEnemies,
        initialInventory: [],
        selectedUnitId: null,
        showDangerZone: false,
        enemySpeed: 1,
      })
    ),
    null
  );
});

test('cloneInventory isolates snapshots for safe retry rollback', () => {
  const original = sampleInventory;
  const snap = cloneInventory(original);
  original[0].quantity = 0;
  assert.equal(snap[0].quantity, 2);
});

test('computeCh4VictoryReward grants coins only on first completion', () => {
  assert.deepEqual(computeCh4VictoryReward(false), {
    coinsEarned: CH4_S1_VICTORY_COINS,
    isFirstClear: true,
  });
  assert.deepEqual(computeCh4VictoryReward(true), {
    coinsEarned: 0,
    isFirstClear: false,
  });
});
