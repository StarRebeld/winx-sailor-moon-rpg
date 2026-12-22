import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TECNA_4B_CONFIG,
  computePortalEntryActorFrame,
  createInitialTecna4BState,
  stepTecna4BState,
} from './zenith4bTecna.ts';

test('Tecna starts Scene 4B free roam facing forward in idle mode', () => {
  const s = createInitialTecna4BState();
  assert.equal(s.dir, 'down');
  assert.equal(s.animState, 'idle');
  assert.equal(s.mode, 'idle_front');
  assert.equal(s.x, TECNA_4B_CONFIG.idlePos.x);
  assert.equal(s.y, TECNA_4B_CONFIG.idlePos.y);
});

test('Tecna stays in frontal idle while Ami explores the right side of the platform', () => {
  let s = createInitialTecna4BState();
  for (let i = 0; i < 30; i += 1) {
    s = stepTecna4BState(s, { amiX: 820, amiY: 480 }, 0.033);
  }
  assert.equal(s.mode, 'idle_front');
  assert.equal(s.animState, 'idle');
  assert.equal(s.dir, 'down');
  assert.equal(s.x, TECNA_4B_CONFIG.idlePos.x);
  assert.ok(s.animTimer > 0.9, 'idle timer should keep advancing continuously');
});

test('Tecna sprints agilely behind Ami when Ami heads toward the left portal and settles facing forward', () => {
  let s = createInitialTecna4BState();
  // Ami approaches the portal on the left
  s = stepTecna4BState(s, { amiX: 290, amiY: 465 }, 0.04);
  assert.equal(s.mode, 'run_to_portal');
  assert.equal(s.animState, 'walk');
  assert.equal(s.dir, 'left');
  assert.ok(s.x < TECNA_4B_CONFIG.idlePos.x, 'Tecna should immediately start moving left');

  const speedTimerCheck = s.animTimer;
  assert.ok(
    speedTimerCheck > 0.04,
    'Run cycle animTimer should advance faster than wall-clock dt'
  );

  // Advance until Tecna reaches her trailing spot behind Ami
  for (let i = 0; i < 120; i += 1) {
    s = stepTecna4BState(s, { amiX: 290, amiY: 465 }, 0.033);
  }
  assert.equal(s.animState, 'idle');
  assert.equal(s.dir, 'down');
  assert.ok(
    s.x >= 290 + TECNA_4B_CONFIG.followOffsetX - 6,
    `Tecna should trail cleanly behind Ami without overlapping, got x=${s.x}`
  );
});

test('forceFollowPortal triggers agile sprint even before Ami crosses triggerPortalStartX', () => {
  const s0 = createInitialTecna4BState();
  const s1 = stepTecna4BState(
    s0,
    { amiX: 660, amiY: 450, forceFollowPortal: true },
    0.04
  );
  assert.equal(s1.mode, 'run_to_portal');
  assert.equal(s1.animState, 'walk');
  assert.equal(s1.dir, 'right');
});

test('computePortalEntryActorFrame moves actors into portal and fades them cleanly', () => {
  const portal = { x: 205, y: 445 };
  const start = { x: 350, y: 475 };

  const startFrame = computePortalEntryActorFrame(start, portal, 0, 0);
  assert.equal(startFrame.x, start.x);
  assert.equal(startFrame.scale, 1);
  assert.equal(startFrame.alpha, 1);
  assert.equal(startFrame.dir, 'left');

  const delayedFrame = computePortalEntryActorFrame(start, portal, 0.1, 0.2);
  assert.equal(delayedFrame.x, start.x);
  assert.equal(delayedFrame.alpha, 1);

  const endFrame = computePortalEntryActorFrame(start, portal, 1, 0.12);
  assert.ok(Math.abs(endFrame.x - portal.x) < 1e-6);
  assert.ok(Math.abs(endFrame.y - portal.y) < 1e-6);
  assert.equal(endFrame.alpha, 0);
  assert.ok(endFrame.scale <= 0.2);
});
