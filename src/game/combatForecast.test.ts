import assert from 'node:assert/strict';
import test from 'node:test';
import { getStatusBadgeCanvasMeta } from './statusBadgeMeta';
import { buildCombatForecast } from './tacticalCombat';
import type { MapConfig, Skill, Unit } from './types';

const TEST_MAP: MapConfig = {
  id: 'test_10x6',
  name: 'Test Grid',
  subtitle: '10x6',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, () => Array.from({ length: 10 }, () => 'floor' as const)),
};

function makeUnit(overrides: Partial<Unit> = {}): Unit {
  return {
    id: 'u1',
    templateId: 'sailor_moon',
    name: 'Sailor Moon',
    title: 'Guardiã Lunar',
    lore: 'Heroína de teste',
    series: 'Sailor Moon',
    faction: 'ally',
    x: 2,
    y: 2,
    renderX: 2,
    renderY: 2,
    hp: 100,
    maxHp: 100,
    mp: 60,
    maxMp: 60,
    atk: 26,
    mag: 30,
    def: 12,
    res: 14,
    spd: 14,
    mov: 3,
    hasMoved: false,
    hasActed: false,
    direction: 'right',
    animState: 'idle',
    animTimer: 0,
    hitFlashTimer: 0,
    skills: [],
    ...overrides,
  };
}

test('buildCombatForecast reports damage range, hit %, crit %, and Physical vs Magic advantage', () => {
  const hero = makeUnit({ id: 'hero', atk: 28, mag: 32, spd: 18 });
  const lowDefEnemy = makeUnit({
    id: 'e_mage',
    templateId: 'darcy',
    name: 'Darcy',
    faction: 'enemy',
    x: 3,
    y: 2,
    def: 6,
    res: 16,
    spd: 10,
  });

  const meleeForecast = buildCombatForecast(
    { attackerId: 'hero', targetId: 'e_mage', kind: 'melee' },
    [hero, lowDefEnemy],
    TEST_MAP
  );
  assert.ok(meleeForecast);
  assert.equal(meleeForecast.targets[0].damageAxis, 'physical');
  assert.equal(meleeForecast.targets[0].defenseAdvantage, 'strong');
  assert.equal(meleeForecast.targets[0].hitChancePct, 100);
  assert.ok(meleeForecast.targets[0].critChancePct > 12);

  const magicSkill: Skill = {
    id: 'test_beam',
    name: 'Raio Lunar',
    iconKey: 'moon',
    mpCost: 12,
    minRange: 1,
    maxRange: 4,
    power: 18,
    type: 'damage',
    isSupreme: false,
    projectileId: 'moon_beam',
    quote: 'Pelo poder da Lua!',
    description: 'Teste mágico',
  };
  const magicForecast = buildCombatForecast(
    { attackerId: 'hero', targetId: 'e_mage', kind: 'skill', skill: magicSkill },
    [hero, lowDefEnemy],
    TEST_MAP
  );
  assert.ok(magicForecast);
  assert.equal(magicForecast.targets[0].damageAxis, 'magic');
  assert.equal(magicForecast.targets[0].defenseAdvantage, 'weak');
});

test('statusBadgeMeta exposes distinct badges for Queimadura, Silêncio, Selamento, Atordoado, and Enraizado', () => {
  const burn = getStatusBadgeCanvasMeta('burn');
  const silence = getStatusBadgeCanvasMeta('magic_silence');
  const seal = getStatusBadgeCanvasMeta('seal_mag');
  const stun = getStatusBadgeCanvasMeta('paralyzed');
  const root = getStatusBadgeCanvasMeta('root');

  assert.equal(burn.label, 'Queimadura');
  assert.equal(silence.label, 'Silêncio');
  assert.equal(seal.label, 'Selamento');
  assert.equal(stun.label, 'Atordoado');
  assert.equal(root.label, 'Enraizado');
  assert.equal(new Set([burn.code, silence.code, seal.code, stun.code, root.code]).size, 5);
});
