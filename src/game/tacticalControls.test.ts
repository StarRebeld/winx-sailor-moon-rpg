import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyUndoMove,
  canUndoSelectedUnitMove,
  cloneRetryUnits,
  createUndoMoveSnapshot,
  findNextReadyAlly,
} from './tacticalControls';
import {
  CHAPTER_ASSET_PACKS,
  CHAPTER_PACK_ORDER,
  getPreloadedImageCount,
  preloadImageUrls,
  resetPreloadCacheForTest,
} from './chapterPreloader';
import type { Unit } from './types';

function makeUnit(overrides: Partial<Unit>): Unit {
  const x = overrides.x ?? 2;
  const y = overrides.y ?? 3;
  return {
    id: overrides.id ?? 'u1',
    templateId: overrides.templateId ?? 'sailor_moon',
    name: overrides.name ?? 'Sailor Moon',
    title: overrides.title ?? 'Guardian',
    series: overrides.series ?? 'Sailor Moon',
    faction: overrides.faction ?? 'ally',
    x,
    y,
    renderX: overrides.renderX ?? x,
    renderY: overrides.renderY ?? y,
    hp: overrides.hp ?? 30,
    maxHp: overrides.maxHp ?? 40,
    mp: overrides.mp ?? 10,
    maxMp: overrides.maxMp ?? 25,
    atk: 12,
    def: 6,
    mag: 14,
    res: 8,
    spd: 10,
    mov: 4,
    direction: overrides.direction ?? 'right',
    hasMoved: overrides.hasMoved ?? false,
    hasActed: overrides.hasActed ?? false,
    animState: overrides.animState ?? 'idle',
    animTimer: overrides.animTimer ?? 0,
    hitFlashTimer: overrides.hitFlashTimer ?? 0,
    skills: [],
    lore: 'Test guardian',
    ...overrides,
  };
}

test('canUndoSelectedUnitMove only allows undo for the unacted selected ally on player turn', () => {
  const ally = makeUnit({ id: 'a1', x: 3, y: 3, hasMoved: true, hasActed: false });
  const other = makeUnit({ id: 'a2', x: 4, y: 3, hasMoved: false, hasActed: false });
  const acted = makeUnit({ id: 'a1', x: 3, y: 3, hasMoved: true, hasActed: true });
  const enemy = makeUnit({ id: 'a1', faction: 'enemy' });
  const snap = createUndoMoveSnapshot(makeUnit({ id: 'a1', x: 1, y: 2, direction: 'left' }));

  assert.equal(canUndoSelectedUnitMove(snap, ally, 'player'), true);
  assert.equal(canUndoSelectedUnitMove(snap, other, 'player'), false);
  assert.equal(canUndoSelectedUnitMove(snap, acted, 'player'), false);
  assert.equal(canUndoSelectedUnitMove(snap, enemy, 'player'), false);
  assert.equal(canUndoSelectedUnitMove(snap, ally, 'enemy'), false);
  assert.equal(canUndoSelectedUnitMove(null, ally, 'player'), false);
});

test('applyUndoMove restores exact tile, facing direction, unmoved flag, and synced render coordinates', () => {
  const movedUnit = makeUnit({
    id: 'a1',
    x: 5,
    y: 4,
    renderX: 5,
    renderY: 4,
    direction: 'right',
    hasMoved: true,
  });
  const snapshot = createUndoMoveSnapshot(makeUnit({ id: 'a1', x: 2, y: 1, direction: 'left' }));
  const restored = applyUndoMove([movedUnit], snapshot);

  assert.equal(restored[0].x, 2);
  assert.equal(restored[0].y, 1);
  assert.equal(restored[0].direction, 'left');
  assert.equal(restored[0].hasMoved, false);
  assert.equal(restored[0].renderX, 2);
  assert.equal(restored[0].renderY, 1);
});

test('findNextReadyAlly skips defeated, acted, and excluded units', () => {
  const roster = [
    makeUnit({ id: 'a1', hasActed: false }),
    makeUnit({ id: 'a2', hp: 0, hasActed: false }),
    makeUnit({ id: 'a3', hasActed: true }),
    makeUnit({ id: 'e1', faction: 'enemy', hasActed: false }),
    makeUnit({ id: 'a4', hasActed: false }),
  ];
  assert.equal(findNextReadyAlly(roster, 'a1')?.id, 'a4');
  assert.equal(findNextReadyAlly([roster[0], roster[2]], 'a1'), null);
});

test('cloneRetryUnits restores full HP/MP, clears turn flags and statuses without mutating template', () => {
  const original = makeUnit({
    id: 'a1',
    hp: 4,
    maxHp: 50,
    mp: 0,
    maxMp: 30,
    hasMoved: true,
    hasActed: true,
    barrierHp: 12,
    stunned: true,
    hitFlashTimer: 0.4,
    statusEffects: [{ id: 'root', label: 'Root', kind: 'debuff', turnsRemaining: 2 }],
  });
  const retry = cloneRetryUnits([original]);
  assert.equal(retry[0].hp, 50);
  assert.equal(retry[0].mp, 30);
  assert.equal(retry[0].hasMoved, false);
  assert.equal(retry[0].hasActed, false);
  assert.equal(retry[0].barrierHp, 0);
  assert.equal(retry[0].stunned, false);
  assert.equal(retry[0].hitFlashTimer, 0);
  assert.equal(retry[0].statusEffects?.length, 0);
  assert.equal(original.hp, 4, 'original unit template must remain untouched');
});

test('chapterPreloader includes ch4_hikawa pack and safely handles empty/non-browser preloadImageUrls', async () => {
  resetPreloadCacheForTest();
  assert.ok(CHAPTER_PACK_ORDER.includes('ch4_hikawa'));
  assert.ok(CHAPTER_ASSET_PACKS.ch4_hikawa.characters.includes('sailor_mars'));
  assert.ok(CHAPTER_ASSET_PACKS.ch4_hikawa.characters.includes('musa_winx'));
  await preloadImageUrls([]);
  assert.equal(getPreloadedImageCount(), 0);
});
