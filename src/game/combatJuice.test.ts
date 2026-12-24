import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCombatJuiceState,
  shouldAutoEndPlayerTurn,
  stepCombatJuice,
  triggerHitJuice,
} from './combatJuice';

test('triggerHitJuice scales trauma and hit-stop by impact severity', () => {
  const light = createCombatJuiceState();
  triggerHitJuice(light, 'light', false);
  const crit = createCombatJuiceState();
  triggerHitJuice(crit, 'crit', false);
  const supreme = createCombatJuiceState();
  triggerHitJuice(supreme, 'supreme', false);

  assert.ok(crit.trauma > light.trauma);
  assert.ok(supreme.trauma > crit.trauma);
  assert.ok(crit.hitStopTimer > light.hitStopTimer);
  assert.ok(supreme.hitStopTimer > crit.hitStopTimer);
});

test('reducedMotion suppresses both hit-stop and camera trauma shake', () => {
  const state = createCombatJuiceState();
  triggerHitJuice(state, 'supreme', true);
  assert.equal(state.trauma, 0);
  assert.equal(state.hitStopTimer, 0);

  triggerHitJuice(state, 'crit', false);
  const stepped = stepCombatJuice(state, 0.016, true, 12);
  assert.equal(stepped.freezeFrame, false);
  assert.equal(stepped.shakeX, 0);
  assert.equal(stepped.shakeY, 0);
  assert.equal(state.trauma, 0);
});

test('stepCombatJuice holds trauma during freeze frames and decays smoothly afterward', () => {
  const state = createCombatJuiceState();
  triggerHitJuice(state, 'crit', false);
  const initialTrauma = state.trauma;

  const frozen = stepCombatJuice(state, 0.02, false, 10);
  assert.equal(frozen.freezeFrame, true);
  assert.equal(state.trauma, initialTrauma);

  // Advance past hit-stop so trauma starts decaying
  stepCombatJuice(state, 0.1, false, 10);
  const after = stepCombatJuice(state, 0.1, false, 10);
  assert.equal(after.freezeFrame, false);
  assert.ok(state.trauma < initialTrauma);
});

test('shouldAutoEndPlayerTurn triggers only when all living allies acted and toggle is enabled', () => {
  const allActed = [
    { faction: 'ally' as const, hp: 20, hasActed: true },
    { faction: 'ally' as const, hp: 0, hasActed: false },
    { faction: 'enemy' as const, hp: 30, hasActed: false },
  ];
  const oneReady = [
    { faction: 'ally' as const, hp: 20, hasActed: true },
    { faction: 'ally' as const, hp: 15, hasActed: false },
  ];

  assert.equal(shouldAutoEndPlayerTurn(allActed, 'player', true), true);
  assert.equal(shouldAutoEndPlayerTurn(allActed, 'player', false), false);
  assert.equal(shouldAutoEndPlayerTurn(allActed, 'enemy', true), false);
  assert.equal(shouldAutoEndPlayerTurn(oneReady, 'player', true), false);
  assert.equal(shouldAutoEndPlayerTurn([], 'player', true), false);
});
