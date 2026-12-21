import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTILE_ASSETS } from '../config/assetRegistry';
import {
  computeBattlePoseFeedback,
  getTrovaoSupremoCrossOffsets,
  isSixFrameMagentaVfx,
  keyMagentaSelectivePixel,
} from './combatVfxHelpers';
import { createSailorJupiterUnit } from './scenarios';

const EXPECTED_JUPITER_VFX = [
  {
    id: 'jupiter_ciclone_petalas',
    chromaKey: 'magenta_selective',
    renderMode: 'area_impact',
    castPose: 'cast',
  },
  {
    id: 'jupiter_carga_estatica',
    chromaKey: 'magenta',
    renderMode: 'area_impact',
    castPose: 'shield',
  },
  {
    id: 'jupiter_punho_relampago',
    chromaKey: 'magenta',
    renderMode: 'area_impact',
    castPose: 'melee',
  },
  {
    id: 'jupiter_trovao_supremo',
    chromaKey: 'magenta',
    renderMode: 'area_impact',
    castPose: 'cast',
  },
] as const;

test('All 4 Sailor Jupiter 3x2 VFX sheets are registered, unique, ~75ms/frame, and exist on disk', () => {
  const seenUrls = new Set<string>();
  const jupiter = createSailorJupiterUnit(2, 4);

  for (const entry of EXPECTED_JUPITER_VFX) {
    const slot = PROJECTILE_ASSETS[entry.id];
    assert.ok(slot, `Missing PROJECTILE_ASSETS entry for ${entry.id}`);
    assert.ok(slot.processedEffectUrl, `Missing processedEffectUrl for ${entry.id}`);
    assert.equal(seenUrls.has(slot.processedEffectUrl), false, `Duplicate VFX URL on ${entry.id}`);
    seenUrls.add(slot.processedEffectUrl);
    assert.equal(slot.frames, 6, `${entry.id} must have 6 frames`);
    assert.equal(slot.cols, 3, `${entry.id} must have 3 columns`);
    assert.equal(slot.rows, 2, `${entry.id} must have 2 rows`);
    assert.equal(slot.chromaKey, entry.chromaKey, `${entry.id} chromaKey mismatch`);
    assert.equal(slot.renderMode, entry.renderMode, `${entry.id} renderMode mismatch`);
    assert.equal(slot.smooth, true, `${entry.id} must enable smooth HD scaling`);
    assert.equal(isSixFrameMagentaVfx(slot.chromaKey, slot.frames), true);

    const msPerFrame = 1000 / slot.fps;
    assert.ok(
      msPerFrame >= 70 && msPerFrame <= 80,
      `${entry.id} frame timing (${msPerFrame}ms) should be ~75ms`
    );

    const diskPath = path.join(process.cwd(), 'public', slot.processedEffectUrl);
    assert.ok(fs.existsSync(diskPath), `VFX asset missing on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `VFX asset unexpectedly small: ${diskPath}`);

    const skill = jupiter.skills.find((s) => s.id === entry.id);
    assert.ok(skill, `Missing Sailor Jupiter skill ${entry.id}`);
    assert.equal(skill.projectileId, entry.id);
    assert.equal(skill.castPose, entry.castPose);
  }

  // Only Trovão de Júpiter triggers the HD Cut-In first
  assert.equal(jupiter.skills[3].isSupreme, true);
  assert.equal(jupiter.skills[3].aoeShape, 'cross');
  assert.equal(getTrovaoSupremoCrossOffsets().length, 5);
});

test('Selective magenta chroma-key removes #FF00FF while protecting rose petals and green wind', () => {
  // Pure magenta studio background (and slight JPEG compression drift)
  assert.equal(keyMagentaSelectivePixel(255, 0, 255, 255).a, 0);
  assert.equal(keyMagentaSelectivePixel(248, 12, 246, 255).a, 0);
  assert.equal(keyMagentaSelectivePixel(220, 20, 215, 255).a, 0);

  // Rose / pink / crimson petals must remain 100% opaque and untouched
  const roseSamples: Array<[number, number, number]> = [
    [244, 114, 182], // #F472B6 bright pink petal
    [249, 168, 212], // #F9A8D4 soft pink highlight
    [236, 72, 153], // #EC4899 rich rose petal
    [225, 29, 72], // #E11D48 deep crimson rose center
    [248, 141, 168], // coral-pink petal
  ];
  for (const [r, g, b] of roseSamples) {
    const out = keyMagentaSelectivePixel(r, g, b, 255);
    assert.deepEqual(out, { r, g, b, a: 255 }, `Rose pixel (${r},${g},${b}) must be preserved`);
  }

  // Green wind ribbons & bright sparkles must remain intact
  assert.deepEqual(keyMagentaSelectivePixel(74, 222, 128, 255), {
    r: 74,
    g: 222,
    b: 128,
    a: 255,
  });
  assert.deepEqual(keyMagentaSelectivePixel(252, 252, 250, 255), {
    r: 252,
    g: 252,
    b: 250,
    a: 255,
  });

  // Anti-aliased magenta fringe between a green ribbon and #FF00FF must soften alpha & reduce red/blue
  const fringe = keyMagentaSelectivePixel(200, 75, 210, 255);
  assert.ok(fringe.a < 255, 'Magenta-contaminated fringe should have attenuated alpha');
  assert.ok(fringe.a >= 0);
});

test('Battle pose feedback applies brief forward lunge and subtle pulse only during combat actions', () => {
  // Idle and exploration produce no offset or pulse
  const idleFx = computeBattlePoseFeedback('idle', 'right', 0.2, false);
  assert.equal(idleFx.offsetX, 0);
  assert.equal(idleFx.offsetY, 0);
  assert.equal(idleFx.pulseAlpha, 0);

  const exploreFx = computeBattlePoseFeedback('melee', 'right', 0.15, true);
  assert.equal(exploreFx.offsetX, 0);
  assert.equal(exploreFx.pulseAlpha, 0);

  // Melee lunges in facing direction with positive pulse alpha
  const meleeRight = computeBattlePoseFeedback('melee', 'right', 0.12, false);
  const meleeLeft = computeBattlePoseFeedback('melee', 'left', 0.12, false);
  assert.ok(meleeRight.offsetX > 0);
  assert.ok(meleeLeft.offsetX < 0);
  assert.ok(meleeRight.pulseAlpha > 0 && meleeRight.pulseAlpha <= 0.5);

  // Cast and buff (cheer) produce subtle glow pulse in unit color
  const castFx = computeBattlePoseFeedback('cast', 'right', 0.15, false);
  assert.ok(castFx.offsetX > 0);
  assert.ok(castFx.pulseAlpha > 0 && castFx.pulseAlpha <= 0.5);

  const buffFx = computeBattlePoseFeedback('cheer', 'right', 0.18, false);
  assert.ok(buffFx.offsetY < 0);
  assert.ok(buffFx.pulseAlpha > 0 && buffFx.pulseAlpha <= 0.5);
});
