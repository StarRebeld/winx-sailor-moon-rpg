import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayableSquadId } from './overworldTacticalSystem';
import {
  enforceSquadPolicy,
  fillRecommendedSquad,
  getRecommendationFor,
  resolveSquadPolicy,
  toggleSquadMemberWithPolicy,
} from './squadPolicy';

const BASE_HEROES = new Set<PlayableSquadId>([
  'bunny',
  'ami',
  'rei',
  'makoto',
  'minako',
  'bloom',
  'stella',
  'flora',
  'tecna',
  'musa',
]);

test('Chapter 5 locks Stella and Bloom within 4-unit cap and blocks removing them', () => {
  const policy = resolveSquadPolicy({ kind: 'ch5' });
  assert.equal(policy.maxSize, 4);
  assert.deepEqual(policy.lockedIds, ['stella', 'bloom']);

  const initial = enforceSquadPolicy(['bunny', 'ami', 'rei', 'makoto'], policy, BASE_HEROES);
  assert.equal(initial.length, 4);
  assert.deepEqual(initial.slice(0, 2), ['stella', 'bloom']);

  const attemptUnlockStella = toggleSquadMemberWithPolicy(initial, 'stella', policy, BASE_HEROES);
  assert.equal(attemptUnlockStella.status, 'locked');
  assert.equal(attemptUnlockStella.next.includes('stella'), true);

  const removeFree = toggleSquadMemberWithPolicy(initial, 'ami', policy, BASE_HEROES);
  assert.equal(removeFree.status, 'removed');
  assert.equal(removeFree.next.includes('ami'), false);
  assert.equal(removeFree.next.length, 3);
});

test('Chapter 6 locks Bunny (Sailor Moon) and Chapter 7 locks Bunny, Bloom, and Flora', () => {
  const ch6 = resolveSquadPolicy({ kind: 'ch6' });
  assert.equal(ch6.maxSize, 4);
  assert.deepEqual(ch6.lockedIds, ['bunny']);

  const ch7 = resolveSquadPolicy({ kind: 'ch7' });
  assert.equal(ch7.maxSize, 5);
  assert.equal(ch7.minSize, 4);
  assert.deepEqual(ch7.lockedIds, ['bunny', 'bloom', 'flora']);

  const filledCh7 = fillRecommendedSquad(['tecna'], ch7, BASE_HEROES);
  assert.equal(filledCh7.length, 5);
  assert.deepEqual(filledCh7.slice(0, 3), ['bunny', 'bloom', 'flora']);
  assert.equal(filledCh7.includes('rei'), true);
  assert.equal(filledCh7.includes('stella'), true, 'Skips locked tuxedo_mask and uses Stella fallback');
});

test('Arena and Overworld free encounters have no story locks and fillRecommended respects unlocked pool', () => {
  const arena = resolveSquadPolicy({ kind: 'arena' });
  assert.equal(arena.maxSize, 4);
  assert.deepEqual(arena.lockedIds, []);

  const rec = getRecommendationFor(arena, 'bloom');
  assert.ok(rec && rec.reason.length > 0);

  const filledArena = fillRecommendedSquad(['musa'], arena, BASE_HEROES);
  assert.equal(filledArena.length, 4);
  assert.deepEqual(filledArena, ['bloom', 'makoto', 'ami', 'minako']);

  // Player can freely remove any recommended member in free encounters
  const removed = toggleSquadMemberWithPolicy(filledArena, 'bloom', arena, BASE_HEROES);
  assert.equal(removed.status, 'removed');
  assert.equal(removed.next.includes('bloom'), false);
});
