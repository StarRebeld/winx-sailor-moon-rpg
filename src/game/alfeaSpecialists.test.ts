import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALFEA_SPECIALISTS_ASSETS } from '../config/assetRegistry';
import {
  MAGIX_SHOP_CATALOG,
  RED_FOUNTAIN_MISSIONS,
  SPECIALIST_HERO_IDS,
  SPECIALIST_ROSTER,
  buyMagixShopItem,
  createFaragondaUnit,
  createGriseldaUnit,
  createRedFountainArenaUnits,
  createSpecialistUnitById,
} from './alfeaSpecialists';
import { applyItemToUnit, formatActualHealText, formatItemEffectLabel } from './economy';
import { OVERWORLD_MAPS } from './overworldData';
import {
  ALL_SQUAD_UNIT_IDS,
  SKILL_UNLOCK_LEVELS,
  buildOverworldHeroUnit,
  createDefaultOverworldProgress,
  isSkillUnlockedForLevel,
} from './overworldTacticalSystem';
import type { SkillIconKey } from './types';

const VALID_SKILL_ICON_KEYS = new Set<SkillIconKey>([
  'flame',
  'moon',
  'sun',
  'star',
  'shield',
  'ice',
  'shadow',
  'storm',
  'heal',
  'slash',
]);

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('Alfea staff and Specialists green-screen sprite sheets exist on disk', () => {
  for (const [key, url] of Object.entries(ALFEA_SPECIALISTS_ASSETS)) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing asset ${key}: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 100_000, `Asset unexpectedly small: ${filePath}`);
  }
});

test('All 4 Specialists start at Lv.5 with 4 exclusive valid skills unlocked at [5, 7, 10, 13]', () => {
  assert.deepEqual([...SPECIALIST_HERO_IDS], ['sky', 'brandon', 'timmy', 'riven']);
  assert.equal(SPECIALIST_ROSTER.length, 4);
  for (const id of SPECIALIST_HERO_IDS) {
    assert.ok(ALL_SQUAD_UNIT_IDS.includes(id), `${id} should be registered in ALL_SQUAD_UNIT_IDS`);
  }

  const progress = createDefaultOverworldProgress();
  for (const id of SPECIALIST_HERO_IDS) {
    const unit = buildOverworldHeroUnit(id, 1, 2, progress);
    assert.equal(unit.level, 5, `${id} should start at Lv.5`);
    assert.equal(unit.faction, 'ally');
    assert.equal(unit.skills.length, 4, `${id} should have 4 exclusive skills`);
    assert.deepEqual(
      unit.skills.map((s) => s.unlockLevel),
      [...SKILL_UNLOCK_LEVELS]
    );
    assert.equal(isSkillUnlockedForLevel(unit.skills[0], 5), true);
    assert.equal(isSkillUnlockedForLevel(unit.skills[1], 5), false);
    assert.equal(isSkillUnlockedForLevel(unit.skills[2], 5), false);
    assert.equal(isSkillUnlockedForLevel(unit.skills[3], 5), false);

    for (const skill of unit.skills) {
      assert.equal(
        VALID_SKILL_ICON_KEYS.has(skill.iconKey),
        true,
        `Invalid iconKey '${skill.iconKey}' on ${skill.id}`
      );
      assert.ok(skill.quote && skill.quote.trim().length > 5, `Missing quote on ${skill.id}`);
    }
  }
});

test('Alfea, Red Fountain, Magix Shop, and Hikawa Sacred Flame placements exist on overworld maps', () => {
  const alfea = OVERWORLD_MAPS.patio_alfea;
  assert.ok(alfea.interactables.some((i) => i.id === 'alfea_faragonda' && i.kind === 'rest'));
  assert.ok(alfea.interactables.some((i) => i.id === 'alfea_griselda'));
  assert.ok(alfea.npcs?.some((n) => n.name === 'Faragonda' && n.sheet === 'alfea_staff'));
  assert.ok(alfea.npcs?.some((n) => n.name === 'Griselda' && n.sheet === 'alfea_staff'));
  assert.equal(createFaragondaUnit().templateId, 'faragonda');
  assert.equal(createGriseldaUnit().templateId, 'griselda');

  const rf = OVERWORLD_MAPS.fonte_rubra;
  const arenaTrigger = rf.interactables.find((i) => i.kind === 'red_fountain_mission');
  assert.ok(arenaTrigger, 'Missing red_fountain_mission trigger in fonte_rubra');
  assert.ok(rf.warps.some((w) => w.targetMap === 'interior_fonte_rubra'));
  for (const name of ['Sky', 'Brandon']) {
    const npc = rf.npcs?.find((n) => n.name === name && n.sheet === 'specialists');
    assert.ok(npc, `Missing ${name} NPC in fonte_rubra`);
    assert.equal(npc.questMarker, 'red_swords', `${name} should display red crossed-swords marker`);
    const dist = Math.hypot(npc.x - arenaTrigger.x, npc.y - arenaTrigger.y);
    assert.ok(
      dist <= arenaTrigger.radius,
      `${name} (${npc.x},${npc.y}) is outside arena trigger radius ${arenaTrigger.radius} (dist=${dist.toFixed(1)})`
    );
  }

  const rfInterior = OVERWORLD_MAPS.interior_fonte_rubra;
  for (const name of ['Timmy', 'Riven']) {
    assert.ok(rfInterior.npcs?.some((n) => n.name === name && n.sheet === 'specialists'));
  }

  const magix = OVERWORLD_MAPS.praca_magix;
  assert.ok(magix.warps.some((w) => w.targetMap === 'loja_magix'));
  const loja = OVERWORLD_MAPS.loja_magix;
  assert.ok(loja.interactables.some((i) => i.id === 'loja_magic_shop' && i.kind === 'shop'));

  const hikawa = OVERWORLD_MAPS.templo_hikawa;
  assert.ok(hikawa.interactables.some((i) => i.id === 'hikawa_altar_rest' && i.kind === 'rest'));
});

test('Red Fountain 3-stage Arena Challenge builds valid opponent teams', () => {
  assert.equal(RED_FOUNTAIN_MISSIONS.length, 3);
  assert.deepEqual(RED_FOUNTAIN_MISSIONS[0].opponents, ['sky', 'brandon']);
  assert.deepEqual(RED_FOUNTAIN_MISSIONS[1].opponents, ['timmy', 'riven']);
  assert.deepEqual(RED_FOUNTAIN_MISSIONS[2].opponents, ['sky', 'brandon', 'timmy', 'riven']);

  const progress = createDefaultOverworldProgress();
  const allies = [
    buildOverworldHeroUnit('bunny', 0, 0, progress),
    buildOverworldHeroUnit('bloom', 0, 1, progress),
    buildOverworldHeroUnit('rei', 0, 2, progress),
    buildOverworldHeroUnit('musa', 0, 3, progress),
  ];
  const arenaUnits = createRedFountainArenaUnits(RED_FOUNTAIN_MISSIONS[2], allies);
  assert.equal(arenaUnits.filter((u) => u.faction === 'ally').length, 4);
  const opponents = arenaUnits.filter((u) => u.faction === 'enemy');
  assert.equal(opponents.length, 4);
  assert.deepEqual(
    opponents.map((u) => u.templateId),
    ['sky', 'brandon', 'timmy', 'riven']
  );
  assert.ok(opponents.some((u) => u.isBoss && u.templateId === 'sky'));
});

test('Magix Magic Shop purchases items with coins and purifying items cleanse debuffs', () => {
  assert.equal(MAGIX_SHOP_CATALOG.length, 4);

  const fail = buyMagixShopItem(20, [], 'elixir_completo');
  assert.equal(fail.ok, false);
  assert.equal(fail.coins, 20);
  assert.equal(fail.inventory.length, 0);

  const ok = buyMagixShopItem(150, [], 'elixir_completo');
  assert.equal(ok.ok, true);
  assert.equal(ok.coins, 60);
  assert.equal(ok.inventory.length, 1);
  assert.equal(ok.inventory[0].purifies, true);
  assert.ok(formatItemEffectLabel(ok.inventory[0]).includes('Purifica'));

  const woundedSky = {
    ...createSpecialistUnitById('sky', 1, 1),
    hp: 60,
    mp: 30,
    stunned: true,
    statusEffects: [
      { id: 'burn' as const, label: 'Queimadura', kind: 'debuff' as const, turnsRemaining: 2 },
      { id: 'cosmic_shield' as const, label: 'Escudo', kind: 'buff' as const, turnsRemaining: 2 },
    ],
  };
  const applied = applyItemToUnit(woundedSky, ok.inventory[0]);
  assert.equal(applied.unit.hp, woundedSky.maxHp);
  assert.equal(applied.unit.mp, woundedSky.maxMp);
  assert.equal(applied.unit.stunned, false);
  assert.equal(applied.purifiedCount, 2);
  assert.equal(applied.unit.statusEffects?.length, 1);
  assert.equal(applied.unit.statusEffects?.[0].kind, 'buff');
  assert.ok(formatActualHealText(applied.healedHp, applied.healedMp, applied.purifiedCount).includes('Purificado!'));
});
