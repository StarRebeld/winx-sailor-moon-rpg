import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CENTRO_5A_TRIGGERS,
  SCHOOL_2E_COORDS,
  TOKYO_2C_EXITS,
  TOKYO_2C_NPCS,
  getFootHitbox25D,
  getScene25DConfig,
  isFootBlocked25D,
  pointInPolygon,
} from './house25d';
import {
  TOKYO_PROP_CELLS,
  TOKYO_PROP_DIALOGUES,
  TOKYO_STREET_PROPS,
  applyVendingMachineHeal,
  findClickedTokyoProp,
  findNearestInteractiveTokyoProp,
  getTokyoPropsForScene,
} from './tokyoStreetProps';
import type { Unit } from './types';

function makeUnit(overrides: Partial<Unit>): Unit {
  return {
    id: overrides.id ?? 'u1',
    templateId: overrides.templateId ?? 'bunny_civil',
    name: overrides.name ?? 'Bunny',
    title: '',
    faction: overrides.faction ?? 'ally',
    hp: overrides.hp ?? 50,
    maxHp: overrides.maxHp ?? 100,
    mp: overrides.mp ?? 20,
    maxMp: overrides.maxMp ?? 40,
    atk: 10,
    mag: 10,
    def: 10,
    res: 10,
    spd: 10,
    moveRange: 4,
    x: 0,
    y: 0,
    renderX: 0,
    renderY: 0,
    facing: 'down',
    animState: 'idle',
    animFrame: 0,
    animTime: 0,
    hasMoved: false,
    hasActed: false,
    level: 1,
    xp: 0,
    skills: [],
    basicAttack: {
      id: 'basic',
      name: 'Golpe',
      description: '',
      mpCost: 0,
      power: 1,
      range: 1,
      areaRadius: 0,
      kind: 'physical',
      targetType: 'enemy',
      projectileId: 'none',
    },
    statuses: [],
    ...overrides,
  } as Unit;
}

test('all 6 sprite sheet cells map uniquely across 3x2 grid', () => {
  const seen = new Set<string>();
  for (const spec of Object.values(TOKYO_PROP_CELLS)) {
    assert.ok(spec.col >= 0 && spec.col < 3);
    assert.ok(spec.row >= 0 && spec.row < 2);
    const key = `${spec.col},${spec.row}`;
    assert.equal(seen.has(key), false, `duplicate cell ${key}`);
    seen.add(key);
  }
  assert.equal(seen.size, 6);
});

test('prop dialogue strings match required Portuguese copy', () => {
  assert.equal(
    TOKYO_PROP_DIALOGUES.signpost,
    'Placa de Juuban: ← Escola Municipal Juuban | → Centro Comercial & Fliperama Crown'
  );
  assert.equal(
    TOKYO_PROP_DIALOGUES.school_pillar,
    "Escola Municipal Juuban — Mural: 'Bem-vindos ao novo semestre! Respeitem o horário das aulas.'"
  );
  assert.equal(
    TOKYO_PROP_DIALOGUES.crown_easel,
    'Fliperama Crown → Divirta-se com o novo fliperama da Sailor V! (Aberto)'
  );
  assert.equal(
    TOKYO_PROP_DIALOGUES.mailbox_sakura,
    'Caixa Postal de Tóquio — Correspondências da família Tsukino.'
  );
  assert.ok(TOKYO_PROP_DIALOGUES.vending_heal.includes('+15 HP'));
});

test('all props sit inside walkable areas and leave spawns/exits unobstructed', () => {
  for (const scene of ['2a_tokyo', '2e_escola', '5a_centro'] as const) {
    const cfg = getScene25DConfig(scene);
    const hb = getFootHitbox25D(scene);
    const props = getTokyoPropsForScene(scene);
    assert.ok(props.length >= 3, `expected props in ${scene}`);

    for (const p of props) {
      const inAnyWalkable = cfg.walkablePolygons.some((poly) =>
        pointInPolygon(p.x, p.y, poly.points)
      );
      assert.equal(inAnyWalkable, true, `prop ${p.id} (${p.x},${p.y}) not in walkable polygon`);
      if (p.interactive) {
        assert.equal(
          isFootBlocked25D(p.standSpot.x, p.standSpot.y, hb, cfg, [p.solidBox]),
          false,
          `prop ${p.id} standSpot (${p.standSpot.x},${p.standSpot.y}) is blocked`
        );
      }
    }
  }

  // Check spawns & key exits do not collide with prop footboxes
  const boxes2C = getTokyoPropsForScene('2a_tokyo').map((p) => p.solidBox);
  assert.equal(
    isFootBlocked25D(
      TOKYO_2C_EXITS.plazaRight.returnPos.x,
      TOKYO_2C_EXITS.plazaRight.returnPos.y,
      getFootHitbox25D('2a_tokyo'),
      getScene25DConfig('2a_tokyo'),
      boxes2C
    ),
    false
  );
  assert.equal(
    isFootBlocked25D(
      TOKYO_2C_EXITS.southCenter.returnPos.x,
      TOKYO_2C_EXITS.southCenter.returnPos.y,
      getFootHitbox25D('2a_tokyo'),
      getScene25DConfig('2a_tokyo'),
      boxes2C
    ),
    false
  );
  assert.equal(
    isFootBlocked25D(
      TOKYO_2C_EXITS.homeBlocked.pushBack.x,
      TOKYO_2C_EXITS.homeBlocked.pushBack.y,
      getFootHitbox25D('2a_tokyo'),
      getScene25DConfig('2a_tokyo'),
      boxes2C
    ),
    false
  );
  for (const npc of [TOKYO_2C_NPCS.vendor, TOKYO_2C_NPCS.naru, TOKYO_2C_NPCS.citizen]) {
    assert.ok(
      boxes2C.every(
        (b) =>
          b.maxX < npc.solidBox.minX ||
          b.minX > npc.solidBox.maxX ||
          b.maxY < npc.solidBox.minY ||
          b.minY > npc.solidBox.maxY
      ),
      `prop overlaps NPC ${npc.id}`
    );
  }

  const boxes2E = getTokyoPropsForScene('2e_escola').map((p) => p.solidBox);
  assert.equal(
    isFootBlocked25D(
      SCHOOL_2E_COORDS.entryPos.x,
      SCHOOL_2E_COORDS.entryPos.y,
      getFootHitbox25D('2e_escola'),
      getScene25DConfig('2e_escola'),
      boxes2E
    ),
    false
  );
  assert.equal(
    isFootBlocked25D(
      SCHOOL_2E_COORDS.doorPos.x,
      SCHOOL_2E_COORDS.doorPos.y,
      getFootHitbox25D('2e_escola'),
      getScene25DConfig('2e_escola'),
      boxes2E
    ),
    false
  );

  const boxes5A = getTokyoPropsForScene('5a_centro').map((p) => p.solidBox);
  for (const spawn of [CENTRO_5A_TRIGGERS.fromTokyoSpawn, CENTRO_5A_TRIGGERS.fromCrownSpawn]) {
    assert.equal(
      isFootBlocked25D(
        spawn.x,
        spawn.y,
        getFootHitbox25D('5a_centro'),
        getScene25DConfig('5a_centro'),
        boxes5A
      ),
      false
    );
  }
});

test('interactive detection ignores decorative bench and resolves nearest/clicked prop', () => {
  const bench = TOKYO_STREET_PROPS.find((p) => p.kind === 'bench_hydrant' && p.scene === '5a_centro')!;
  assert.equal(findNearestInteractiveTokyoProp('5a_centro', bench.x, bench.y), null);
  assert.equal(findClickedTokyoProp('5a_centro', bench.x, bench.y - 30), null);

  const easel = TOKYO_STREET_PROPS.find((p) => p.id === '5a_crown_easel')!;
  assert.equal(findNearestInteractiveTokyoProp('5a_centro', easel.x, easel.y + 24)?.id, easel.id);
  assert.equal(findClickedTokyoProp('5a_centro', easel.x, easel.y - 38)?.id, easel.id);
});

test('vending machine heal restores +15 HP to living allies clamped to maxHp', () => {
  const res = applyVendingMachineHeal([
    makeUnit({ id: 'a1', faction: 'ally', hp: 50, maxHp: 100 }),
    makeUnit({ id: 'a2', faction: 'ally', hp: 92, maxHp: 100 }),
    makeUnit({ id: 'a3', faction: 'ally', hp: 0, maxHp: 100 }),
    makeUnit({ id: 'e1', faction: 'enemy', hp: 40, maxHp: 100 }),
  ]);
  assert.equal(res.healedCount, 2);
  assert.equal(res.totalRestored, 23);
  assert.equal(res.units[0].hp, 65);
  assert.equal(res.units[1].hp, 100);
  assert.equal(res.units[2].hp, 0);
  assert.equal(res.units[3].hp, 40);
});
