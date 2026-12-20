import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIFIED_SAVE_VERSION,
  findNearestWalkableSpot25D,
  normalizeSavedGameState,
  pickTokyo2CNpcByDistance,
  resolveTopModalEscape,
  restoreCoinsAfterRetry,
  stepPatrolWithCollision,
  transferBattleVitalsToCivil,
} from './saveAndNpc';
import { INITIAL_COINS } from './economy';
import type { Scene25DConfig } from './house25d';
import type { Unit } from './types';

function makeUnit(overrides: Partial<Unit> = {}): Unit {
  return {
    id: 'test_unit',
    templateId: 'bunny_civil',
    name: 'Bunny',
    title: 'Estudante',
    series: 'Sailor Moon',
    faction: 'ally',
    x: 0,
    y: 0,
    renderX: 0,
    renderY: 0,
    hp: 100,
    maxHp: 100,
    mp: 60,
    maxMp: 60,
    atk: 15,
    mag: 14,
    def: 10,
    res: 10,
    mov: 3,
    spd: 12,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    skills: [],
    hitFlashTimer: 0,
    lore: '',
    ...overrides,
  };
}

const FLAT_SCENE: Scene25DConfig = {
  id: '2a_tokyo',
  walkablePolygons: [
    {
      id: 'all',
      points: [
        { x: 0, y: 0 },
        { x: 960, y: 0 },
        { x: 960, y: 540 },
        { x: 0, y: 540 },
      ],
    },
  ],
  solidPolygons: [],
  cameraBounds: { minX: 0, maxX: 960, minY: 0, maxY: 540 },
  cameraZoom: 1,
  navCellPx: 16,
};

test('transferBattleVitalsToCivil preserves real HP/MP and clamps min 1 HP', () => {
  const civil = makeUnit({ hp: 120, maxHp: 120, mp: 80, maxMp: 80 });
  const surviving = transferBattleVitalsToCivil(civil, { hp: 37.4, mp: 18.8, maxHp: 120, maxMp: 80 });
  assert.equal(surviving.hp, 37);
  assert.equal(surviving.mp, 19);

  const koRecovered = transferBattleVitalsToCivil(civil, { hp: 0, mp: -5, maxHp: 120, maxMp: 80 });
  assert.equal(koRecovered.hp, 1);
  assert.equal(koRecovered.mp, 0);

  const overhealed = transferBattleVitalsToCivil(civil, { hp: 999, mp: 999, maxHp: 120, maxMp: 80 });
  assert.equal(overhealed.hp, 120);
  assert.equal(overhealed.mp, 80);

  const unchanged = transferBattleVitalsToCivil(civil, null);
  assert.equal(unchanged.hp, 120);
  assert.equal(unchanged.mp, 80);
});

test('restoreCoinsAfterRetry rolls back to snapshot when valid', () => {
  assert.equal(restoreCoinsAfterRetry(100, 145), 100);
  assert.equal(restoreCoinsAfterRetry(0, 30), 0);
  assert.equal(restoreCoinsAfterRetry(null, 145), 145);
  assert.equal(restoreCoinsAfterRetry(undefined, -10), 0);
  assert.equal(restoreCoinsAfterRetry(Number.NaN, 75), 75);
});

test('normalizeSavedGameState migrates legacy v1 saves and preserves v2 Tokyo state', () => {
  assert.equal(normalizeSavedGameState(null), null);
  assert.equal(normalizeSavedGameState({ units: [] }), null);

  const legacyV1 = normalizeSavedGameState({
    turnNumber: 3,
    phase: 'player',
    prologueCompleted: false,
    units: [makeUnit({ id: 'galatica' })],
    metrics: { turns: 3, damageDealt: 120, skillsCast: 2, enemiesDefeated: 1 },
  });
  assert.ok(legacyV1);
  assert.equal(legacyV1.version, UNIFIED_SAVE_VERSION);
  assert.equal(legacyV1.isPrologueBattle, true);
  assert.equal(legacyV1.isTokyoBattle, false);
  assert.equal(legacyV1.mapId, 'salao_dourado');
  assert.equal(legacyV1.coins, INITIAL_COINS);
  assert.ok(Array.isArray(legacyV1.inventory));

  const v2Tokyo = normalizeSavedGameState({
    version: 2,
    turnNumber: 2,
    phase: 'enemy',
    prologueCompleted: true,
    isPrologueBattle: false,
    isTokyoBattle: true,
    mapId: 'rua_toquio_battle',
    coins: 215,
    inventory: [
      { id: 'melonpan', quantity: 2 },
      { id: 'cereal_bowl', quantity: 0 },
    ],
    units: [makeUnit({ id: 'sailor_moon', hp: 55, mp: 20 })],
    metrics: { turns: 2, damageDealt: 88, skillsCast: 1, enemiesDefeated: 2, coinsEarned: 30 },
  });
  assert.ok(v2Tokyo);
  assert.equal(v2Tokyo.isTokyoBattle, true);
  assert.equal(v2Tokyo.mapId, 'rua_toquio_battle');
  assert.equal(v2Tokyo.phase, 'enemy');
  assert.equal(v2Tokyo.coins, 215);
  assert.deepEqual(v2Tokyo.inventory, [{ id: 'melonpan', quantity: 2 }]);
  assert.equal(v2Tokyo.metrics.coinsEarned, 30);
});

test('pickTokyo2CNpcByDistance picks closest candidate inside interact radius', () => {
  assert.equal(
    pickTokyo2CNpcByDistance([
      { id: 'vendor', dist: 65, radius: 95 },
      { id: 'student', dist: 28, radius: 75 },
      { id: 'naru', dist: 140, radius: 85 },
    ]),
    'student'
  );
  assert.equal(
    pickTokyo2CNpcByDistance([
      { id: 'vendor', dist: 120, radius: 95 },
      { id: 'student', dist: 80, radius: 75 },
    ]),
    null
  );
});

test('findNearestWalkableSpot25D escapes solid obstacle boxes cleanly', () => {
  const stallBox = { minX: 180, maxX: 260, minY: 200, maxY: 260 };
  const hitbox = { halfW: 12, height: 16 };
  const open = findNearestWalkableSpot25D({ x: 100, y: 100 }, hitbox, FLAT_SCENE, [stallBox]);
  assert.deepEqual(open, { x: 100, y: 100 });

  const inside = findNearestWalkableSpot25D({ x: 220, y: 250 }, hitbox, FLAT_SCENE, [stallBox]);
  assert.ok(inside.y > 260 || inside.y < 200 || inside.x < 180 || inside.x > 260);
});

test('resolveTopModalEscape enforces strict topmost modal precedence', () => {
  assert.equal(
    resolveTopModalEscape({
      showSettings: true,
      showGallery: true,
      showShop: true,
      showInventory: true,
      showTutorial: true,
    }),
    'close_settings'
  );
  assert.equal(
    resolveTopModalEscape({
      showSettings: false,
      showGallery: false,
      showShop: true,
      showInventory: true,
      showTutorial: true,
    }),
    'close_shop'
  );
  assert.equal(
    resolveTopModalEscape({
      showSettings: false,
      showGallery: false,
      showShop: false,
      showInventory: true,
      showTutorial: false,
    }),
    'close_inventory'
  );
  assert.equal(
    resolveTopModalEscape({
      showSettings: false,
      showGallery: false,
      showShop: false,
      showInventory: false,
      showTutorial: true,
    }),
    'close_tutorial'
  );
  assert.equal(
    resolveTopModalEscape({
      showSettings: false,
      showGallery: false,
      showShop: false,
      showInventory: false,
      showTutorial: false,
    }),
    'pause'
  );
});

test('stepPatrolWithCollision advances, stops for player, and slides around obstacles', () => {
  const hitbox = { halfW: 12, height: 16 };

  const advance = stepPatrolWithCollision(
    { x: 100, y: 300 },
    { x: 200, y: 300 },
    60,
    0.5,
    { x: 500, y: 300 },
    hitbox,
    FLAT_SCENE,
    []
  );
  assert.equal(advance.blocked, false);
  assert.equal(advance.reached, false);
  assert.equal(advance.pos.x, 130);

  const playerStop = stepPatrolWithCollision(
    { x: 100, y: 300 },
    { x: 200, y: 300 },
    60,
    0.5,
    { x: 132, y: 300 },
    hitbox,
    FLAT_SCENE,
    [],
    38
  );
  assert.equal(playerStop.blocked, true);
  assert.deepEqual(playerStop.pos, { x: 100, y: 300 });

  const reached = stepPatrolWithCollision(
    { x: 197, y: 300 },
    { x: 200, y: 300 },
    60,
    0.5,
    { x: 500, y: 300 },
    hitbox,
    FLAT_SCENE,
    []
  );
  assert.equal(reached.reached, true);
  assert.equal(reached.blocked, false);
});
