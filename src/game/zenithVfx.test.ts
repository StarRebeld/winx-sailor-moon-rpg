import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTILE_ASSETS } from '../config/assetRegistry';
import { createSailorMercuryUnit, createTecnaWinxUnit } from './scenarios';

const EXPECTED_ZENITH_VFX = [
  { id: 'mercury_bolhas_sabao', renderMode: 'area_impact' },
  { id: 'mercury_ilusao_aquatica', renderMode: 'beam' },
  { id: 'mercury_barreira_agua', renderMode: 'area_impact' },
  { id: 'mercury_fulgor_aquatico', renderMode: 'beam' },
  { id: 'tecna_raio_tecnologico', renderMode: 'beam' },
  { id: 'tecna_firewall_digital', renderMode: 'area_impact' },
  { id: 'tecna_sobrecarga_sistema', renderMode: 'area_impact' },
  { id: 'tecna_tempestade_dados', renderMode: 'area_impact' },
] as const;

test('All 8 Zenith 3x2 magenta-key VFX sheets are registered and exist on disk', () => {
  const seenUrls = new Set<string>();
  for (const entry of EXPECTED_ZENITH_VFX) {
    const slot = PROJECTILE_ASSETS[entry.id];
    assert.ok(slot, `Missing PROJECTILE_ASSETS entry for ${entry.id}`);
    assert.ok(slot.processedEffectUrl, `Missing processedEffectUrl for ${entry.id}`);
    assert.equal(seenUrls.has(slot.processedEffectUrl), false, `Duplicate VFX URL on ${entry.id}`);
    seenUrls.add(slot.processedEffectUrl);
    assert.equal(slot.frames, 6, `${entry.id} must have 6 frames`);
    assert.equal(slot.cols, 3, `${entry.id} must have 3 columns`);
    assert.equal(slot.rows, 2, `${entry.id} must have 2 rows`);
    assert.equal(slot.chromaKey, 'magenta', `${entry.id} must use magenta chromaKey`);
    assert.equal(slot.renderMode, entry.renderMode, `${entry.id} renderMode mismatch`);
    assert.equal(slot.smooth, true, `${entry.id} must enable smooth HD scaling`);
    const msPerFrame = 1000 / slot.fps;
    assert.ok(
      msPerFrame >= 70 && msPerFrame <= 90,
      `${entry.id} frame timing (${msPerFrame}ms) should be between 70ms and 90ms`
    );

    const diskPath = path.join(process.cwd(), 'public', slot.processedEffectUrl);
    assert.ok(fs.existsSync(diskPath), `VFX asset missing on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 50000, `VFX asset unexpectedly small: ${diskPath}`);
  }
});

test('Sailor Mercury and Tecna stats, MP costs, and integer coordinates remain preserved', () => {
  const mercury = createSailorMercuryUnit(2, 3);
  const tecna = createTecnaWinxUnit(2, 1);

  assert.equal(mercury.x, 2);
  assert.equal(mercury.y, 3);
  assert.equal(mercury.maxHp, 90);
  assert.equal(mercury.maxMp, 70);
  assert.deepEqual(
    mercury.skills.map((s) => [s.id, s.mpCost]),
    [
      ['mercury_bolhas_sabao', 15],
      ['mercury_ilusao_aquatica', 20],
      ['mercury_barreira_agua', 20],
      ['mercury_fulgor_aquatico', 35],
    ]
  );

  assert.equal(tecna.x, 2);
  assert.equal(tecna.y, 1);
  assert.equal(tecna.maxHp, 95);
  assert.equal(tecna.maxMp, 65);
  assert.deepEqual(
    tecna.skills.map((s) => [s.id, s.mpCost]),
    [
      ['tecna_raio_tecnologico', 15],
      ['tecna_firewall_digital', 20],
      ['tecna_sobrecarga_sistema', 25],
      ['tecna_tempestade_dados', 35],
    ]
  );
});
