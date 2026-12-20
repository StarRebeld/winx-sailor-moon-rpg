import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAZA_EXIT_COOLDOWN_MS,
  UNIFIED_SAVE_VERSION,
  findNearestWalkableSpot25D,
  normalizeSavedGameState,
  pickTokyo2CNpcByDistance,
  resolveTopModalEscape,
  restoreCoinsAfterRetry,
  stepPatrolWithCollision,
  transferBattleVitalsToCivil,
  updateExitTriggerGuard,
} from './saveAndNpc';
import { INITIAL_COINS } from './economy';
import {
  SCENE_2A_25D,
  TOKYO_2C_EXITS,
  getFootHitbox25D,
  getTokyo2CSolidBoxes,
  isFootBlocked25D,
  pointInRect,
  type Scene25DConfig,
} from './house25d';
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

test('Scene 2D -> 2C return spawn for Bunny, Stella, and Luna is fully walkable and clear of exit/NPCs', () => {
  const hb = getFootHitbox25D('2a_tokyo');
  const solidBoxes = getTokyo2CSolidBoxes(null);
  const ret = TOKYO_2C_EXITS.plazaRight.returnPos;
  const stella = {
    x: ret.x + TOKYO_2C_EXITS.plazaRight.returnOffsets.stella.x,
    y: ret.y + TOKYO_2C_EXITS.plazaRight.returnOffsets.stella.y,
  };
  const luna = {
    x: ret.x + TOKYO_2C_EXITS.plazaRight.returnOffsets.luna.x,
    y: ret.y + TOKYO_2C_EXITS.plazaRight.returnOffsets.luna.y,
  };

  for (const [label, pos] of [
    ['Bunny', ret],
    ['Stella', stella],
    ['Luna', luna],
  ] as const) {
    assert.equal(
      isFootBlocked25D(pos.x, pos.y, hb, SCENE_2A_25D, solidBoxes),
      false,
      `${label} return spawn must not overlap walls or NPC hitboxes`
    );
    assert.equal(
      pointInRect(pos.x, pos.y, TOKYO_2C_EXITS.plazaRight),
      false,
      `${label} return spawn must sit outside plazaRight trigger`
    );
  }

  // Legacy stuck coordinate {960, 425} is escaped cleanly to a free walkable spot
  const escaped = findNearestWalkableSpot25D({ x: 960, y: 425 }, hb, SCENE_2A_25D, solidBoxes, 120);
  assert.equal(isFootBlocked25D(escaped.x, escaped.y, hb, SCENE_2A_25D, solidBoxes), false);
});

test('updateExitTriggerGuard blocks re-entry until player leaves zone and 0.8s cooldown elapses', () => {
  const initial = { blockedUntilMs: 1000 + PLAZA_EXIT_COOLDOWN_MS, mustLeaveZone: true };

  // Still inside zone before cooldown
  const s1 = updateExitTriggerGuard(initial, true, 1200);
  assert.equal(s1.canTrigger, false);
  assert.equal(s1.guard.mustLeaveZone, true);

  // Still inside zone AFTER cooldown -> still blocked because player never left
  const s2 = updateExitTriggerGuard(s1.guard, true, 2500);
  assert.equal(s2.canTrigger, false);
  assert.equal(s2.guard.mustLeaveZone, true);

  // Player leaves zone before cooldown expires -> mustLeaveZone clears, cooldown still blocks
  const s3 = updateExitTriggerGuard(initial, false, 1100);
  assert.equal(s3.canTrigger, false);
  assert.equal(s3.guard.mustLeaveZone, false);

  const s4 = updateExitTriggerGuard(s3.guard, true, 1500);
  assert.equal(s4.canTrigger, false);

  // After leaving zone AND after 0.8s cooldown -> allowed!
  const s5 = updateExitTriggerGuard(s3.guard, true, 1000 + PLAZA_EXIT_COOLDOWN_MS);
  assert.equal(s5.canTrigger, true);
});
