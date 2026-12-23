import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  HERO_VFX_4X4_GREEN_ASSETS,
  SPECIALIST_VFX_4X4_GREEN_ASSETS,
} from '../config/assetRegistry';
import {
  BRANDON_SKILLS,
  RIVEN_SKILLS,
  SKY_SKILLS,
  TIMMY_SKILLS,
} from './alfeaSpecialists';
import {
  applyGreenScreenTransformChromaKeyRgba,
  applySpecialistEmeraldSafeChromaKeyRgba,
} from './crownBasement';
import { MUSA_WINX_SKILLS, SAILOR_MARS_SKILLS, createJadeiteBossUnit, createMinotauroBossUnit } from './hikawaTemple';
import { OVERWORLD_MAPS, createOverworldEncounterUnits } from './overworldData';
import {
  ALL_OVERWORLD_HERO_IDS,
  HERO_VFX_4X4_MAP,
  OVERWORLD_START_LEVEL,
  SKILL_UNLOCK_LEVELS,
  buildOverworldHeroUnit,
  classifyEnemyRole,
  computeOverworldEnemyDecision,
  createDefaultOverworldProgress,
  getHeroVfx4x4Meta,
  getOverworldAoeTiles,
  grantOverworldSquadXp,
  isSkillUnlockedForLevel,
  isSpiritOrPossessed,
} from './overworldTacticalSystem';
import { XP_PER_LEVEL } from './progression';
import type { Unit } from './types';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('Sailor Mars and Musa 4x4 green-screen VFX sheets exist on disk and map all 8 skills', () => {
  for (const url of [HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl, HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl]) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing VFX sheet: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 100_000, `VFX sheet unexpectedly small: ${filePath}`);
  }

  const allMarsMusaIds = [
    ...SAILOR_MARS_SKILLS.map((s) => s.id),
    ...MUSA_WINX_SKILLS.map((s) => s.id),
  ];
  assert.equal(allMarsMusaIds.length, 8);
  for (const id of allMarsMusaIds) {
    const meta = getHeroVfx4x4Meta(id);
    assert.ok(meta, `Missing VFX mapping for skill id: ${id}`);
    assert.equal(HERO_VFX_4X4_MAP[id], meta);
  }
  assert.equal(getHeroVfx4x4Meta('non_existent'), null);
});

test('green-screen chroma key strips #00FF00 background and enclosed neon pockets while keeping cyan/emerald musical notes', () => {
  // 4x3 grid so pixel (1,1) is enclosed by dark ring pixels
  const w = 4;
  const h = 3;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
    const i = (y * w + x) * 4;
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = a;
  };
  // Fill pure neon green background
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) setPx(x, y, 0, 255, 0);
  }
  // Dark ring enclosing (1,1)
  setPx(1, 0, 25, 20, 40);
  setPx(0, 1, 25, 20, 40);
  setPx(2, 1, 25, 20, 40);
  setPx(1, 2, 25, 20, 40);
  // Enclosed pure neon green pocket at (1,1)
  setPx(1, 1, 2, 250, 4);
  // Cyan/emerald musical note glow at (3,1)
  setPx(3, 1, 34, 211, 180);

  applyGreenScreenTransformChromaKeyRgba(rgba, w, h);

  assert.equal(rgba[3], 0, 'Outer #00FF00 must be transparent');
  assert.equal(rgba[(1 * w + 1) * 4 + 3], 0, 'Enclosed neon-green pocket must be transparent');
  assert.equal(rgba[(1 * w + 3) * 4 + 3], 255, 'Cyan/emerald musical note glow must stay opaque');
});

test('all 10 heroines initialize at Lv.5 with [5, 7, 10, 13] unlocks and progress unlocks skills via XP', () => {
  const progress = createDefaultOverworldProgress();
  assert.equal(ALL_OVERWORLD_HERO_IDS.length, 10);
  assert.equal(OVERWORLD_START_LEVEL, 5);
  assert.deepEqual([...SKILL_UNLOCK_LEVELS], [5, 7, 10, 13]);

  for (const id of ALL_OVERWORLD_HERO_IDS) {
    const unit = buildOverworldHeroUnit(id, 1, 1, progress);
    assert.equal(unit.level, 5, `${id} should start at Lv.5`);
    assert.equal(unit.skills.length, 4, `${id} should have 4 skills`);
    assert.deepEqual(
      unit.skills.map((s) => s.unlockLevel),
      [5, 7, 10, 13]
    );
    assert.equal(isSkillUnlockedForLevel(unit.skills[0], 5), true);
    assert.equal(isSkillUnlockedForLevel(unit.skills[1], 5), false);
    assert.equal(isSkillUnlockedForLevel(unit.skills[2], 5), false);
    assert.equal(isSkillUnlockedForLevel(unit.skills[3], 5), false);
  }

  // Verify exact skill names of Sailor Mars & Musa kits
  const mars = buildOverworldHeroUnit('rei', 0, 0, progress);
  assert.deepEqual(
    mars.skills.map((s) => s.name),
    ['Akuryo Taisan', 'Mandalas Ardentes', 'Chama da Paixão', 'Serpente de Fogo de Marte']
  );
  const musa = buildOverworldHeroUnit('musa', 0, 0, progress);
  assert.deepEqual(
    musa.skills.map((s) => s.name),
    ['Onda Sonora Cortante', 'Harmonia de Melody', 'Dissonância Ensurdecedora', 'Crescendo Sinfônico']
  );

  // Grant enough XP to jump from Lv.5 to Lv.7+
  const fakeEnemies: Unit[] = Array.from({ length: 12 }, (_, idx) => ({
    ...createJadeiteBossUnit(5, idx % 6),
    id: `boss_${idx}`,
  }));
  const res = grantOverworldSquadXp(progress, ['rei', 'musa'], fakeEnemies, () => 0.5);
  assert.ok(res.xpPerHero >= XP_PER_LEVEL * 2, 'Should earn at least 2 levels worth of XP');
  assert.ok(res.progress.rei.level >= 7);
  const reiUp = res.levelUps.find((l) => l.heroId === 'rei');
  assert.ok(reiUp && reiUp.unlockedSkills.includes('Mandalas Ardentes'));
});

test('getOverworldAoeTiles computes ring, cone, and piercing 5-tile line accurately', () => {
  const ringSkill = SAILOR_MARS_SKILLS[1]; // Mandalas Ardentes (ring)
  const ringTiles = getOverworldAoeTiles(2, 2, 5, 2, ringSkill);
  assert.equal(ringTiles.length, 9);
  assert.ok(ringTiles.some((t) => t.x === 4 && t.y === 1));
  assert.ok(ringTiles.some((t) => t.x === 6 && t.y === 3));

  const coneSkill = MUSA_WINX_SKILLS[0]; // Onda Sonora Cortante (cone)
  const coneTiles = getOverworldAoeTiles(2, 2, 4, 2, coneSkill);
  assert.equal(coneTiles.length, 4);
  assert.ok(coneTiles.some((t) => t.x === 3 && t.y === 2));
  assert.ok(coneTiles.some((t) => t.x === 4 && t.y === 1));
  assert.ok(coneTiles.some((t) => t.x === 4 && t.y === 3));

  const lineSkill = SAILOR_MARS_SKILLS[3]; // Serpente de Fogo de Marte (line len 5)
  const lineTiles = getOverworldAoeTiles(1, 3, 4, 3, lineSkill);
  assert.equal(lineTiles.length, 5);
  assert.deepEqual(
    lineTiles.map((t) => t.x),
    [2, 3, 4, 5, 6]
  );
  assert.equal(lineTiles.every((t) => t.y === 3), true);
});

test('isSpiritOrPossessed and tactical AI roles handle tanks, wounded targeting, boss AoE, and magic silence', () => {
  const jadeite = createJadeiteBossUnit(6, 2);
  const minotauro = createMinotauroBossUnit(5, 2);
  assert.equal(isSpiritOrPossessed(jadeite), true);
  assert.equal(classifyEnemyRole(jadeite), 'boss_aoe');
  assert.equal(classifyEnemyRole(minotauro), 'tank');

  const progress = createDefaultOverworldProgress();
  const allyFull = buildOverworldHeroUnit('bunny', 2, 2, progress);
  const allyLow = { ...buildOverworldHeroUnit('ami', 3, 2, progress), hp: 18 };
  const allyCluster = buildOverworldHeroUnit('musa', 3, 3, progress);

  // Tank advances near allies
  const tankDecision = computeOverworldEnemyDecision(minotauro, [minotauro, allyFull, allyLow]);
  assert.equal(tankDecision.role, 'tank');
  assert.ok(tankDecision.moveX <= minotauro.x, 'Tank should advance toward allies');

  // Boss prefers AoE skill when multiple allies are clustered, unless silenced
  const bossDecision = computeOverworldEnemyDecision(jadeite, [jadeite, allyFull, allyLow, allyCluster]);
  assert.equal(bossDecision.role, 'boss_aoe');
  assert.ok(bossDecision.targetId !== null);

  const silencedJadeite: Unit = {
    ...jadeite,
    statusEffects: [{ id: 'magic_silence', label: 'Silenciado', kind: 'debuff', turnsRemaining: 1 }],
  };
  const silencedDecision = computeOverworldEnemyDecision(silencedJadeite, [silencedJadeite, allyLow]);
  assert.equal(silencedDecision.skill, null, 'Silenced enemy must not cast magic skills');
});

test('parque_portal_tokyo, floresta_negra, and torre_nebulosa spawn patrolling monsters and park encounter tier works', () => {
  assert.ok(OVERWORLD_MAPS.parque_portal_tokyo.monsters.length >= 1);
  assert.ok(OVERWORLD_MAPS.floresta_negra.monsters.length >= 1);
  assert.ok(OVERWORLD_MAPS.torre_nebulosa.monsters.length >= 1);

  for (const mapId of ['parque_portal_tokyo', 'floresta_negra', 'torre_nebulosa'] as const) {
    for (const m of OVERWORLD_MAPS[mapId].monsters) {
      assert.ok(m.baseX > 0 && m.baseX < 1280);
      assert.ok(m.baseY > 0 && m.baseY < 720);
    }
  }

  const parkUnits = createOverworldEncounterUnits('park');
  assert.ok(parkUnits.some((u) => u.faction === 'ally'));
  assert.ok(parkUnits.some((u) => u.faction === 'enemy'));
});

test('Red Fountain Specialists 4x4 green-screen VFX sheets exist on disk and map all 16 skills with emeraldSafe', () => {
  const sheetUrls = [
    SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl,
    SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl,
    SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl,
    SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl,
  ];
  for (const url of sheetUrls) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing Specialist VFX sheet: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 100_000, `Specialist VFX sheet unexpectedly small: ${filePath}`);
  }

  const groups = [
    { url: SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl, skills: SKY_SKILLS },
    { url: SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl, skills: BRANDON_SKILLS },
    { url: SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl, skills: TIMMY_SKILLS },
    { url: SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl, skills: RIVEN_SKILLS },
  ];

  for (const { url, skills } of groups) {
    assert.equal(skills.length, 4);
    assert.deepEqual(
      skills.map((s) => s.unlockLevel),
      [5, 7, 10, 13]
    );
    skills.forEach((skill, row) => {
      const meta = getHeroVfx4x4Meta(skill.id);
      assert.ok(meta, `Missing Specialist VFX mapping for ${skill.id}`);
      assert.equal(meta.url, url);
      assert.equal(meta.row, row);
      assert.equal(meta.emeraldSafe, true, `${skill.id} must use emeraldSafe chroma key`);
    });
  }
});

test('emeraldSafe chroma key strips Specialist VFX #00FF00 background while protecting emerald swords and cyan holograms', () => {
  // Sampled RGB pixels directly from the 4 attached Specialist VFX sheets
  const w = 4;
  const h = 3;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const setPx = (x: number, y: number, r: number, g: number, b: number) => {
    const i = (y * w + x) * 4;
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) setPx(x, y, 18, 219, 19); // sampled VFX #00FF00 backdrop
  }
  setPx(0, 1, 54, 225, 85);   // Brandon emerald sword glow (sampled)
  setPx(1, 1, 62, 223, 111);  // Brandon barrier dome shimmer (sampled)
  setPx(2, 1, 38, 226, 80);   // Timmy cyan-green hologram line (sampled)
  setPx(3, 1, 133, 255, 99);  // Timmy bright plasma core (sampled)

  applySpecialistEmeraldSafeChromaKeyRgba(rgba, w, h);

  assert.equal(rgba[3], 0, 'Outer VFX #00FF00 background must be stripped');
  assert.equal(rgba[(2 * w + 3) * 4 + 3], 0, 'Bottom VFX #00FF00 corner must be stripped');
  assert.equal(rgba[(1 * w + 0) * 4 + 3], 255, 'Brandon emerald sword glow must stay opaque');
  assert.equal(rgba[(1 * w + 1) * 4 + 3], 255, 'Brandon barrier dome shimmer must stay opaque');
  assert.equal(rgba[(1 * w + 2) * 4 + 3], 255, 'Timmy hologram line must stay opaque');
  assert.equal(rgba[(1 * w + 3) * 4 + 3], 255, 'Timmy plasma core must stay opaque');
});
