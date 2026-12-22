import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canEnterCrownArcade,
  normalizeContinuityFlagsFromSave,
  shouldShowCourtyardMakoto,
  shouldShowSchoolDarkPortal,
  shouldTriggerRooftopBattle,
} from './continuityGuards';
import { normalizeSavedGameState } from './saveAndNpc';
import { createBunnyCivilUnit } from './scenarios';

test('Crown Arcade stays locked until Rooftop arc is completed', () => {
  assert.equal(canEnterCrownArcade({ rooftopCompleted: false }), false);
  assert.equal(canEnterCrownArcade({ rooftopCompleted: true }), true);
});

test('Rooftop battle only triggers when classroom, Makoto, and dark portal are ready and rooftop is unfinished', () => {
  assert.equal(
    shouldTriggerRooftopBattle({
      classroomCompleted: false,
      courtyardBentoDone: false,
      darkPortalActive: false,
      rooftopCompleted: false,
    }),
    false
  );
  // Immediately after Zenith battle (classroom done, Makoto NOT talked to yet): calm rooftop visit
  assert.equal(
    shouldTriggerRooftopBattle({
      classroomCompleted: true,
      courtyardBentoDone: false,
      darkPortalActive: true,
      rooftopCompleted: false,
    }),
    false
  );
  // After talking to Makoto (portal active, classroom done, rooftop not done): triggers battle 5C
  assert.equal(
    shouldTriggerRooftopBattle({
      classroomCompleted: true,
      courtyardBentoDone: true,
      darkPortalActive: true,
      rooftopCompleted: false,
    }),
    true
  );
  // After rooftop completion: never retriggers
  assert.equal(
    shouldTriggerRooftopBattle({
      classroomCompleted: true,
      courtyardBentoDone: true,
      darkPortalActive: true,
      rooftopCompleted: true,
    }),
    false
  );
});

test('Makoto is hidden in the courtyard and school dark portal disappears after rooftop completion', () => {
  assert.equal(shouldShowCourtyardMakoto({ rooftopCompleted: false }), true);
  assert.equal(shouldShowCourtyardMakoto({ rooftopCompleted: true }), false);

  assert.equal(
    shouldShowSchoolDarkPortal({
      classroomCompleted: true,
      courtyardBentoDone: true,
      darkPortalActive: true,
      rooftopCompleted: false,
    }),
    true
  );
  assert.equal(
    shouldShowSchoolDarkPortal({
      classroomCompleted: true,
      courtyardBentoDone: true,
      darkPortalActive: true,
      rooftopCompleted: true,
    }),
    false
  );
});

test('normalizeContinuityFlagsFromSave preserves backwards compatibility for legacy saves', () => {
  // Legacy save inside school courtyard with bento done but no classroomCompleted field
  const courtyardSave = normalizeContinuityFlagsFromSave({
    scene: '3c_patio',
    courtyardBentoDone: true,
    darkPortalActive: true,
  });
  assert.equal(courtyardSave.classroomCompleted, true);
  assert.equal(courtyardSave.courtyardBentoDone, true);
  assert.equal(courtyardSave.darkPortalActive, true);
  assert.equal(courtyardSave.rooftopCompleted, false);

  // Legacy save with postRooftopActive = true automatically derives rooftopCompleted = true and clears portal
  const postRoofSave = normalizeContinuityFlagsFromSave({
    scene: '3c_patio',
    courtyardBentoDone: true,
    darkPortalActive: true,
    postRooftopActive: true,
  });
  assert.equal(postRoofSave.rooftopCompleted, true);
  assert.equal(postRoofSave.darkPortalActive, false);
  assert.equal(shouldShowCourtyardMakoto(postRoofSave), false);
  assert.equal(canEnterCrownArcade(postRoofSave), true);

  // Early Tokyo 2C save leaves Crown locked and classroom unfinished
  const tokyoSave = normalizeContinuityFlagsFromSave({
    scene: '2a_tokyo',
    scene2CMode: true,
  });
  assert.equal(tokyoSave.classroomCompleted, false);
  assert.equal(tokyoSave.rooftopCompleted, false);
  assert.equal(canEnterCrownArcade(tokyoSave), false);
});

test('normalizeSavedGameState keeps rooftopCompleted and postRooftopActive synchronized', () => {
  const normalized = normalizeSavedGameState({
    version: 2,
    savedAt: Date.now(),
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    units: [createBunnyCivilUnit(0, 0)],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0 },
    exploration: {
      scene: '5a_centro',
      bunnyOutfit: 'uniform',
      bunnyPos: { x: 300, y: 416, dir: 'down' },
      toastPickedUp: true,
      talkedToMom: true,
      postRooftopActive: true,
    },
  });
  assert.ok(normalized?.exploration);
  assert.equal(normalized.exploration.classroomCompleted, true);
  assert.equal(normalized.exploration.rooftopCompleted, true);
  assert.equal(normalized.exploration.postRooftopActive, true);
  assert.equal(normalized.exploration.darkPortalActive, false);
});
