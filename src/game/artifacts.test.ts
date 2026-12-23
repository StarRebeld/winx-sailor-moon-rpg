import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ARTIFACTS_CATALOG,
  applyArtifactStatBonuses,
  buyArtifactPure,
  equipArtifactPure,
  getArtifactAccuracyBonusPct,
  getArtifactCritBonusPct,
  getArtifactEvasionBonusPct,
  getArtifactHealMultiplier,
  getArtifactMagDmgMultiplier,
  getArtifactMpRegenBonus,
  getAvailableArtifactCopies,
  resolveEquippableHeroId,
} from './artifacts';
import { OVERWORLD_MAP_LIST } from './overworldData';
import { computeCritChancePct, getHitChancePct } from './tacticalCombat';
import { startFactionTurn } from './tacticalLogic';
import type { Unit } from './types';

function makeDummyUnit(overrides: Partial<Unit> = {}): Unit {
  return {
    id: 'u1',
    templateId: 'sailor_moon',
    name: 'Sailor Moon',
    title: 'Guardiã',
    series: 'Sailor Moon',
    faction: 'ally',
    x: 1,
    y: 1,
    renderX: 1,
    renderY: 1,
    hp: 100,
    maxHp: 100,
    mp: 40,
    maxMp: 80,
    atk: 20,
    mag: 20,
    def: 10,
    res: 10,
    mov: 3,
    spd: 10,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    skills: [],
    hitFlashTimer: 0,
    lore: '',
    ...overrides,
  };
}

test('catalog registers exactly 6 distinct equippable artifacts', () => {
  assert.equal(ARTIFACTS_CATALOG.length, 6);
  const ids = new Set(ARTIFACTS_CATALOG.map((a) => a.id));
  assert.deepEqual(ids, new Set([
    'cristal_mana',
    'botas_aladas_magix',
    'amuleto_guardiao',
    'anel_solar_solaria',
    'manopla_fonte_rubra',
    'broche_lua_crescente',
  ]));
});

test('artifacts are distributed across world chests', () => {
  const chestArtifacts = OVERWORLD_MAP_LIST.flatMap((m) =>
    m.interactables.filter((i) => i.kind === 'chest' && i.chestArtifactId).map((i) => i.chestArtifactId)
  );
  assert.ok(chestArtifacts.includes('cristal_mana'));
  assert.ok(chestArtifacts.includes('amuleto_guardiao'));
  assert.ok(chestArtifacts.includes('manopla_fonte_rubra'));
  assert.ok(chestArtifacts.includes('botas_aladas_magix'));
});

test('stat bonuses match spec for all 6 artifacts', () => {
  const base = { maxHp: 100, maxMp: 60, atk: 20, def: 20, res: 20, mov: 3 };

  const mana = applyArtifactStatBonuses(base, 'cristal_mana');
  assert.equal(mana.maxMp, 70);
  assert.equal(getArtifactMpRegenBonus('cristal_mana'), 3);

  const boots = applyArtifactStatBonuses(base, 'botas_aladas_magix');
  assert.equal(boots.mov, 4);
  assert.equal(getArtifactEvasionBonusPct('botas_aladas_magix'), 10);

  const amulet = applyArtifactStatBonuses(base, 'amuleto_guardiao');
  assert.equal(amulet.def, 23);
  assert.equal(amulet.res, 23);

  assert.equal(getArtifactCritBonusPct('anel_solar_solaria'), 15);
  assert.equal(getArtifactMagDmgMultiplier('anel_solar_solaria'), 1.1);

  const gauntlet = applyArtifactStatBonuses(base, 'manopla_fonte_rubra');
  assert.equal(gauntlet.atk, 23);
  assert.equal(getArtifactAccuracyBonusPct('manopla_fonte_rubra'), 10);

  const brooch = applyArtifactStatBonuses(base, 'broche_lua_crescente');
  assert.equal(brooch.maxHp, 125);
  assert.equal(getArtifactHealMultiplier('broche_lua_crescente'), 1.15);
});

test('equip/unequip respects owned copy count and swaps cleanly', () => {
  const owned = { cristal_mana: 1 };
  const eq1 = equipArtifactPure(owned, {}, 'bunny', 'cristal_mana');
  assert.equal(eq1.equipped.bunny, 'cristal_mana');
  assert.equal(getAvailableArtifactCopies(owned, eq1.equipped, 'cristal_mana', 'ami'), 0);

  // Moving single copy to Ami unequips Bunny
  const eq2 = equipArtifactPure(owned, eq1.equipped, 'ami', 'cristal_mana');
  assert.equal(eq2.equipped.ami, 'cristal_mana');
  assert.equal(eq2.equipped.bunny, undefined);
  assert.equal(eq2.swappedFromHeroId, 'bunny');

  // With 2 copies, both can equip simultaneously
  const owned2 = { cristal_mana: 2 };
  const eq3 = equipArtifactPure(owned2, eq2.equipped, 'bunny', 'cristal_mana');
  assert.equal(eq3.equipped.ami, 'cristal_mana');
  assert.equal(eq3.equipped.bunny, 'cristal_mana');
  assert.equal(eq3.swappedFromHeroId, undefined);
});

test('buyArtifactPure checks coins and increments owned quantity', () => {
  const fail = buyArtifactPure(100, {}, 'anel_solar_solaria');
  assert.equal(fail.ok, false);
  assert.equal(fail.coins, 100);

  const ok = buyArtifactPure(300, {}, 'anel_solar_solaria');
  assert.equal(ok.ok, true);
  assert.equal(ok.coins, 60);
  assert.equal(ok.owned.anel_solar_solaria, 1);
});

test('combat helpers apply evasion, accuracy, crit, and turn MP regen', () => {
  const blindAttacker = makeDummyUnit({
    statusEffects: [{ id: 'blind', label: 'Cegueira', kind: 'debuff', turnsRemaining: 1 }],
  });
  const gauntletAttacker = makeDummyUnit({
    statusEffects: [{ id: 'blind', label: 'Cegueira', kind: 'debuff', turnsRemaining: 1 }],
    equippedArtifactId: 'manopla_fonte_rubra',
  });
  const evasiveTarget = makeDummyUnit({ id: 'e1', faction: 'enemy', equippedArtifactId: 'botas_aladas_magix' });

  assert.equal(getHitChancePct(blindAttacker, 'melee', undefined, evasiveTarget), 60);
  assert.equal(getHitChancePct(gauntletAttacker, 'melee', undefined, evasiveTarget), 70);

  const normalCrit = computeCritChancePct(makeDummyUnit(), evasiveTarget, 'melee');
  const ringCrit = computeCritChancePct(
    makeDummyUnit({ equippedArtifactId: 'anel_solar_solaria' }),
    evasiveTarget,
    'melee'
  );
  assert.equal(ringCrit, normalCrit + 15);

  const manaAlly = makeDummyUnit({ id: 'm1', mp: 20, maxMp: 80, equippedArtifactId: 'cristal_mana' });
  const plainAlly = makeDummyUnit({ id: 'm2', mp: 20, maxMp: 80 });
  const turnRes = startFactionTurn([manaAlly, plainAlly], 'ally');
  const m1Next = turnRes.units.find((u) => u.id === 'm1')!;
  const m2Next = turnRes.units.find((u) => u.id === 'm2')!;
  assert.equal(m1Next.mp, m2Next.mp + 3);
});

test('resolveEquippableHeroId maps journal templates to playable ids', () => {
  assert.equal(resolveEquippableHeroId('sailor_moon'), 'bunny');
  assert.equal(resolveEquippableHeroId('fairy_stella'), 'stella');
  assert.equal(resolveEquippableHeroId('tuxedo_mask'), 'tuxedo_mask');
  assert.equal(resolveEquippableHeroId('darcy'), null);
});
