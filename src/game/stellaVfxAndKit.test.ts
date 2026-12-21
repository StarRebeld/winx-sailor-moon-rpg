import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTILE_ASSETS } from '../config/assetRegistry';
import {
  computeBattlePoseFeedback,
  isSixFrameMagentaVfx,
  keyMagentaSolarPixel,
} from './combatVfxHelpers';
import { migrateLegacyStellaSkills, normalizeSavedGameState } from './saveAndNpc';
import { createFairyStellaUnit } from './scenarios';

const EXPECTED_STELLA_VFX = [
  { id: 'stella_flash_solar', renderMode: 'area_impact', mpCost: 15, isSupreme: false },
  { id: 'stella_raio_solaria', renderMode: 'beam', mpCost: 20, isSupreme: false },
  { id: 'stella_chuva_estrelas', renderMode: 'area_impact', mpCost: 25, isSupreme: false },
  { id: 'stella_explosao_solar', renderMode: 'area_impact', mpCost: 35, isSupreme: true },
] as const;

test('All 4 Stella (Magic Winx) 3x2 VFX sheets are registered, unique, ~75ms/frame, and exist on disk', () => {
  const seenUrls = new Set<string>();
  const stella = createFairyStellaUnit(2, 1);

  for (const entry of EXPECTED_STELLA_VFX) {
    const slot = PROJECTILE_ASSETS[entry.id];
    assert.ok(slot, `Missing PROJECTILE_ASSETS entry for ${entry.id}`);
    assert.ok(slot.processedEffectUrl, `Missing processedEffectUrl for ${entry.id}`);
    assert.equal(seenUrls.has(slot.processedEffectUrl), false, `Duplicate VFX URL on ${entry.id}`);
    seenUrls.add(slot.processedEffectUrl);
    assert.equal(slot.frames, 6);
    assert.equal(slot.cols, 3);
    assert.equal(slot.rows, 2);
    assert.equal(slot.chromaKey, 'magenta_solar');
    assert.equal(slot.renderMode, entry.renderMode);
    assert.equal(slot.smooth, true);
    assert.equal(isSixFrameMagentaVfx(slot.chromaKey, slot.frames), true);

    const msPerFrame = 1000 / slot.fps;
    assert.ok(
      msPerFrame >= 70 && msPerFrame <= 80,
      `${entry.id} frame timing (${msPerFrame}ms) should be ~75ms`
    );

    const diskPath = path.join(process.cwd(), 'public', slot.processedEffectUrl);
    assert.ok(fs.existsSync(diskPath), `VFX asset missing on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 50000, `VFX asset unexpectedly small: ${diskPath}`);

    const skill = stella.skills.find((s) => s.id === entry.id);
    assert.ok(skill, `Missing Stella skill ${entry.id}`);
    assert.equal(skill.mpCost, entry.mpCost);
    assert.equal(skill.isSupreme, entry.isSupreme);
    assert.equal(skill.projectileId, entry.id);
    assert.equal(skill.castPose, 'cast');
  }

  assert.equal(stella.skills[0].statusEffect?.id, 'blind');
  assert.equal(stella.skills[2].aoeShape, 'square');
  assert.equal(stella.skills[3].aoeShape, 'square');
});

test('Solar magenta chroma-key removes #FF00FF & pink edges (r-g>70 && b-g>70) while preserving gold/orange/white', () => {
  // Pure magenta background and JPEG drift
  assert.equal(keyMagentaSolarPixel(255, 0, 255, 255).a, 0);
  assert.equal(keyMagentaSolarPixel(248, 15, 244, 255).a, 0);

  // Pinkish transition pixel matching r-g > 70 && b-g > 70
  const pinkEdge = keyMagentaSolarPixel(250, 75, 195, 255);
  assert.ok(pinkEdge.a < 255, 'Pink transition edge must soften alpha');
  assert.ok(pinkEdge.b <= pinkEdge.g, 'Blue tint must be despilled below green to avoid pink outline');

  // Gold, orange, yellow, and bright solar white must remain 100% opaque and untouched
  const solarColors: Array<[number, number, number]> = [
    [255, 215, 0],   // #FFD700 gold
    [251, 146, 60],  // #FB923C orange
    [253, 224, 71],  // #FDE047 bright yellow
    [255, 248, 220], // #FFF8DC warm white
    [255, 102, 0],   // deep solar flare orange
  ];
  for (const [r, g, b] of solarColors) {
    assert.deepEqual(
      keyMagentaSolarPixel(r, g, b, 255),
      { r, g, b, a: 255 },
      `Solar color (${r},${g},${b}) must remain untouched`
    );
  }
});

test('Legacy localStorage saves automatically migrate Stella skills while preserving stats, HP/MP, and position', () => {
  const baseStella = createFairyStellaUnit(4, 3);
  const legacyStella = {
    ...baseStella,
    hp: 61,
    mp: 42,
    level: 5,
    xp: 77,
    barrierHp: 12,
    skills: [
      { ...baseStella.skills[0], id: 'stella_raio_solar', name: 'Raio Solar', projectileId: 'stella_raio_solar' },
      { ...baseStella.skills[1], id: 'stella_escudo_solaria', name: 'Escudo de Luz de Solaria', projectileId: 'stella_escudo_solaria' },
      { ...baseStella.skills[2], id: 'stella_explosao_estelar', name: 'Explosão Estelar', projectileId: 'stella_explosao_estelar' },
      { ...baseStella.skills[3], id: 'stella_sol_reluzente', name: 'Sol Reluzente!', projectileId: 'stella_sol_reluzente' },
    ],
  };

  const direct = migrateLegacyStellaSkills(legacyStella);
  assert.deepEqual(
    direct.skills.map((s) => s.id),
    ['stella_flash_solar', 'stella_raio_solaria', 'stella_chuva_estrelas', 'stella_explosao_solar']
  );
  assert.equal(direct.hp, 61);
  assert.equal(direct.mp, 42);
  assert.equal(direct.level, 5);
  assert.equal(direct.xp, 77);
  assert.equal(direct.x, 4);
  assert.equal(direct.y, 3);
  assert.equal(direct.barrierHp, 12);

  const normalized = normalizeSavedGameState({
    version: 2,
    savedAt: Date.now(),
    turnNumber: 2,
    phase: 'player',
    prologueCompleted: true,
    isTokyoBattle: true,
    mapId: 'rua_toquio_battle',
    units: [legacyStella],
    metrics: { turns: 2, damageDealt: 30, skillsCast: 1, enemiesDefeated: 0 },
  });
  assert.ok(normalized);
  assert.deepEqual(
    normalized.units[0].skills.map((s) => s.id),
    ['stella_flash_solar', 'stella_raio_solaria', 'stella_chuva_estrelas', 'stella_explosao_solar']
  );
  assert.equal(normalized.units[0].hp, 61);
  assert.equal(normalized.units[0].mp, 42);
});

test('Stella cast pose applies 12px directional lunge and golden pulse', () => {
  const rightFx = computeBattlePoseFeedback('cast', 'right', 0.2, false, 'stella_winx');
  const leftFx = computeBattlePoseFeedback('cast', 'left', 0.2, false, 'stella_winx');
  assert.equal(Math.round(rightFx.offsetX), 12);
  assert.equal(Math.round(leftFx.offsetX), -12);
  assert.ok(rightFx.pulseAlpha > 0.2);

  // Other units keep subtler cast lunge (6px)
  const otherFx = computeBattlePoseFeedback('cast', 'right', 0.2, false, 'sailor_mercury');
  assert.equal(Math.round(otherFx.offsetX), 6);
});
