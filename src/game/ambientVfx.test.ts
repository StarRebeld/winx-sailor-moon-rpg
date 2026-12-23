import assert from 'node:assert/strict';
import test from 'node:test';
import { OVERWORLD_AMBIENT_VFX } from './ambientVfx';
import { OVERWORLD_LOGICAL_H, OVERWORLD_LOGICAL_W, OVERWORLD_MAP_LIST } from './overworldData';

test('every overworld map has a dedicated ambient VFX spec within logical canvas bounds', () => {
  for (const map of OVERWORLD_MAP_LIST) {
    const spec = OVERWORLD_AMBIENT_VFX[map.id];
    assert.ok(spec, `Missing ambient VFX spec for map ${map.id}`);
    const totalEffects =
      spec.flames.length +
      spec.neonRects.length +
      spec.arcaneRings.length +
      spec.holoPanels.length +
      spec.mistBands.length +
      spec.particles.length;
    assert.ok(totalEffects > 0, `Map ${map.id} must have at least one ambient VFX element`);

    for (const fl of spec.flames) {
      assert.ok(fl.x >= 0 && fl.x <= OVERWORLD_LOGICAL_W, `Flame x out of bounds in ${map.id}: ${fl.x}`);
      assert.ok(fl.y >= 0 && fl.y <= OVERWORLD_LOGICAL_H, `Flame y out of bounds in ${map.id}: ${fl.y}`);
      assert.ok(fl.radius > 0, `Flame radius must be positive in ${map.id}`);
    }
    for (const nr of spec.neonRects) {
      assert.ok(nr.x >= 0 && nr.x + nr.w <= OVERWORLD_LOGICAL_W, `Neon rect out of X bounds in ${map.id}`);
      assert.ok(nr.y >= 0 && nr.y + nr.h <= OVERWORLD_LOGICAL_H, `Neon rect out of Y bounds in ${map.id}`);
    }
    for (const hp of spec.holoPanels) {
      assert.ok(hp.x >= 0 && hp.x <= OVERWORLD_LOGICAL_W, `Holo panel x out of bounds in ${map.id}`);
      assert.ok(hp.y >= 0 && hp.y <= OVERWORLD_LOGICAL_H, `Holo panel y out of bounds in ${map.id}`);
    }
    for (const ar of spec.arcaneRings) {
      assert.ok(ar.x >= 0 && ar.x <= OVERWORLD_LOGICAL_W, `Arcane ring x out of bounds in ${map.id}`);
      assert.ok(ar.y >= 0 && ar.y <= OVERWORLD_LOGICAL_H, `Arcane ring y out of bounds in ${map.id}`);
    }
  }
});

test('key landmark maps include their requested signature atmospheric effects', () => {
  assert.ok(
    OVERWORLD_AMBIENT_VFX.templo_hikawa.flames.some((f) => f.kind === 'flame' && f.x === 796 && f.y === 190),
    'Templo Hikawa must animate the Sacred Flame brazier'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.sala_pocoes_alfea.flames.some((f) => f.kind === 'cauldron_gold'),
    'Sala de Poções de Alfea must animate the golden cauldron'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.laboratorio_torre_nebulosa.flames.some((f) => f.kind === 'cauldron_green'),
    'Laboratório da Torre Nebulosa must animate the bubbling green cauldron'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.torre_nebulosa.flames.filter((f) => f.kind === 'brazier_purple').length >= 6,
    'Torre Nebulosa must animate purple braziers'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.coracao_torre_nebulosa.arcaneRings.length >= 1,
    'Câmara do Coração must render arcane floor energy rings'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.floresta_negra.mistBands.length >= 2 &&
      OVERWORLD_AMBIENT_VFX.floresta_negra.particles.some((p) => p.kind === 'forest_spore'),
    'Floresta Negra must render drifting purple mist and glowing spores'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.interior_fonte_rubra.holoPanels.length >= 3,
    'Centro Tático da Fonte Rubra must pulse holographic table and command panels'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.ruas_juuban.neonRects.some((r) => r.label === 'Crown Arcade') &&
      OVERWORLD_AMBIENT_VFX.ruas_juuban.particles.some((p) => p.kind === 'sakura_petal'),
    'Ruas de Juuban must render Crown Arcade neon pulse and falling sakura petals'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.patio_alfea.particles.some((p) => p.kind === 'fairy_dust') &&
      OVERWORLD_AMBIENT_VFX.salao_alfea.particles.some((p) => p.kind === 'fairy_dust'),
    'Alfea maps must float golden and pink fairy dust'
  );
  assert.ok(
    OVERWORLD_AMBIENT_VFX.praca_magix.particles.some((p) => p.kind === 'pastel_sparkle') &&
      OVERWORLD_AMBIENT_VFX.loja_magix.particles.some((p) => p.kind === 'pastel_sparkle'),
    'Magix maps must float pastel light sparkles'
  );
});
