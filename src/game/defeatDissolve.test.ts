import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFEAT_DISSOLVE_MS,
  getDefeatDissolveAlpha,
  getDefeatDissolvePhase,
  isUnitVisibleDuringBattle,
  trackDefeatedUnits,
} from './defeatDissolve';

test('trackDefeatedUnits records first defeat time, preserves it, and clears on revive', () => {
  const map = new Map<string, number>();
  trackDefeatedUnits(map, [{ id: 'a', hp: 10 }, { id: 'b', hp: 0 }], 1000);
  assert.equal(map.has('a'), false);
  assert.equal(map.get('b'), 1000);

  // Subsequent ticks must NOT overwrite start time
  trackDefeatedUnits(map, [{ id: 'a', hp: 10 }, { id: 'b', hp: 0 }], 1250);
  assert.equal(map.get('b'), 1000);

  // Revive clears entry
  trackDefeatedUnits(map, [{ id: 'a', hp: 10 }, { id: 'b', hp: 25 }], 1400);
  assert.equal(map.has('b'), false);

  // Removed unit clears entry
  trackDefeatedUnits(map, [{ id: 'b', hp: 0 }], 1500);
  assert.equal(map.get('b'), 1500);
  trackDefeatedUnits(map, [], 1600);
  assert.equal(map.size, 0);
});

test('getDefeatDissolvePhase blinks rapidly for 400ms and vanishes completely after', () => {
  assert.equal(DEFEAT_DISSOLVE_MS, 400);
  const start = 2000;

  const p0 = getDefeatDissolvePhase(start, start + 10);
  assert.equal(p0.done, false);
  assert.ok(p0.alpha > 0.7, 'Should start bright on blink bucket 0');

  const p1 = getDefeatDissolvePhase(start, start + 60);
  assert.equal(p1.done, false);
  assert.ok(p1.alpha < 0.25, 'Should dip sharply on blink bucket 1');

  const pMid = getDefeatDissolvePhase(start, start + 210);
  assert.equal(pMid.done, false);
  assert.ok(pMid.alpha > 0.3 && pMid.alpha < 0.7, 'Should fade progressively while blinking');

  const pEnd = getDefeatDissolvePhase(start, start + 400);
  assert.equal(pEnd.done, true);
  assert.equal(pEnd.alpha, 0);

  assert.equal(getDefeatDissolveAlpha(undefined, start), 0);
});

test('isUnitVisibleDuringBattle keeps alive units and dissolving units, hides vanished units', () => {
  const map = new Map<string, number>([['dead', 500]]);
  assert.equal(isUnitVisibleDuringBattle({ id: 'alive', hp: 1 }, map, 5000), true);
  assert.equal(isUnitVisibleDuringBattle({ id: 'dead', hp: 0 }, map, 650), true);
  assert.equal(isUnitVisibleDuringBattle({ id: 'dead', hp: 0 }, map, 900), false);
  assert.equal(isUnitVisibleDuringBattle({ id: 'unknown_dead', hp: 0 }, map, 600), false);
});
