import assert from 'node:assert/strict';
import test from 'node:test';
import { RIVEN_SKILLS } from './alfeaSpecialists';
import { createBloomWinxUnit, createFloraWinxUnit, createSailorVUnit } from './ch4Scene1';
import { createKunziteUnit } from './chapter7';
import { createMusaWinxUnit, createSailorMarsUnit } from './hikawaTemple';
import {
  GUARDIAO_PANTANO_SKILLS,
  TROLL_PANTANO_SKILLS,
} from './magixMonsters';
import { computeOverworldEnemyDecision } from './overworldTacticalSystem';
import {
  createFairyStellaUnit,
  createIcyGlacialSkills,
  createSailorJupiterUnit,
  createSailorMercuryUnit,
  createSailorMoonUnit,
  createTecnaWinxUnit,
  JUUBAN_TELHADO_MAP,
} from './scenarios';
import {
  applyMpDrainTransfer,
  applySkillKnockback,
  applyStatusToUnit,
  canUnitUseSkill,
  cleanseUnitDebuffs,
  computeUnitHitChancePct,
  getStunSkipLabel,
  getUnitTrappedVisualKind,
  isUnitRooted,
  isUnitSilenced,
  isUnitStunnedOrFrozen,
  resolveTurnStartStatusEffects,
  rollAttackHits,
} from './statusExecution';
import { getHitChancePct } from './tacticalCombat';
import {
  chooseEnemyAction,
  computeReachableTiles,
  getEffectiveStats,
} from './tacticalLogic';
import type { MapConfig, Unit } from './types';

const OPEN_10X6: MapConfig = {
  id: 'test_open_10x6',
  name: 'Arena Teste 10x6',
  subtitle: '',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, (_, y) =>
    Array.from({ length: 10 }, (_, x) => (x === 7 && y === 2 ? 'wall' : 'floor'))
  ),
};

function makeUnit(overrides: Partial<Unit> = {}): Unit {
  return {
    id: 'u_test',
    templateId: 'sailor_moon',
    name: 'Teste',
    title: '',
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
    atk: 20,
    mag: 20,
    def: 10,
    res: 10,
    mov: 4,
    spd: 12,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    skills: [
      {
        id: 'sk_mag_test',
        name: 'Raio Teste',
        description: 'Teste',
        mpCost: 12,
        minRange: 1,
        maxRange: 3,
        type: 'damage',
        power: 24,
        isSupreme: false,
        projectileId: 'star',
        quote: '',
        iconKey: 'star',
      },
    ],
    hitFlashTimer: 0,
    lore: '',
    ...overrides,
  };
}

test('Root/Snare/Crystal Prison/Love Chain enforce real MOV = 0 for player and AI', () => {
  const rootIds = ['root', 'rooted', 'snared', 'crystal_prison', 'love_chain'] as const;
  for (const id of rootIds) {
    const ally = makeUnit({
      id: `a_${id}`,
      statusEffects: [{ id, label: 'Preso', kind: 'debuff', turnsRemaining: 1 }],
    });
    assert.equal(isUnitRooted(ally), true, `${id} must be rooted`);
    assert.equal(getEffectiveStats(ally).mov, 0, `${id} must give MOV = 0`);
    assert.deepEqual(
      computeReachableTiles(ally, [ally], OPEN_10X6),
      [],
      `${id} must return no reachable tiles`
    );

    const enemy = makeUnit({
      id: `e_${id}`,
      faction: 'enemy',
      x: 5,
      y: 2,
      statusEffects: [{ id, label: 'Preso', kind: 'debuff', turnsRemaining: 1 }],
    });
    const farAlly = makeUnit({ id: 'far', x: 1, y: 2 });
    const decision = computeOverworldEnemyDecision(enemy, [enemy, farAlly], 10, 6);
    assert.equal(decision.moveX, 5, `${id} must block enemy AI X movement`);
    assert.equal(decision.moveY, 2, `${id} must block enemy AI Y movement`);
  }
});

test('getUnitTrappedVisualKind maps vines, crystals and golden chains accurately', () => {
  assert.equal(
    getUnitTrappedVisualKind(
      makeUnit({ statusEffects: [{ id: 'root', label: 'Enraizado', kind: 'debuff', turnsRemaining: 1 }] })
    ),
    'vines'
  );
  assert.equal(
    getUnitTrappedVisualKind(
      makeUnit({
        statusEffects: [
          { id: 'crystal_prison', label: 'Prisão de Cristal (MOV=0)', kind: 'debuff', turnsRemaining: 1 },
        ],
      })
    ),
    'crystals'
  );
  assert.equal(
    getUnitTrappedVisualKind(
      makeUnit({
        statusEffects: [
          { id: 'root', label: 'Acorrentado (MOV 0)', kind: 'debuff', turnsRemaining: 1 },
        ],
      })
    ),
    'chains'
  );
  assert.equal(
    getUnitTrappedVisualKind(
      makeUnit({
        statusEffects: [
          { id: 'love_chain', label: 'Correntes', kind: 'debuff', turnsRemaining: 1 },
        ],
      })
    ),
    'chains'
  );
  assert.equal(getUnitTrappedVisualKind(makeUnit()), null);
});

test('Silence/Magic Seal blocks all MP skills while keeping basic attack (0 MP) usable', () => {
  for (const id of ['magic_silence', 'silenced', 'seal_mag'] as const) {
    const unit = makeUnit({
      id: `sil_${id}`,
      faction: 'enemy',
      x: 3,
      y: 2,
      statusEffects: [{ id, label: 'Silêncio', kind: 'debuff', turnsRemaining: 2 }],
    });
    assert.equal(isUnitSilenced(unit), true);
    assert.equal(canUnitUseSkill(unit, null).allowed, true, '0 MP basic attack must stay usable');
    const skillCheck = canUnitUseSkill(unit, unit.skills[0]);
    assert.equal(skillCheck.allowed, false);
    assert.equal(skillCheck.reason, 'silenced');

    const ally = makeUnit({ id: 'ally_adj', x: 2, y: 2 });
    const ai = chooseEnemyAction(unit, [unit, ally], OPEN_10X6);
    assert.notEqual(ai.action, 'skill', `${id} must block chooseEnemyAction from casting skills`);

    const owDecision = computeOverworldEnemyDecision(unit, [unit, ally], 10, 6);
    assert.equal(owDecision.skill, null, `${id} must block computeOverworldEnemyDecision from casting skills`);
  }
});

test('Blind reduces hit chance by 60% (40% hit chance) with deterministic roll', () => {
  const blinded = makeUnit({
    statusEffects: [{ id: 'blinded', label: 'Cegueira', kind: 'debuff', turnsRemaining: 1 }],
  });
  const target = makeUnit({ id: 't', faction: 'enemy', x: 3, y: 2 });
  assert.equal(computeUnitHitChancePct(blinded, 'melee', undefined, target), 40);
  assert.equal(getHitChancePct(blinded, 'melee', undefined, target), 40);
  assert.equal(rollAttackHits(blinded, 'melee', undefined, target, () => 0.39).hit, true);
  assert.equal(rollAttackHits(blinded, 'melee', undefined, target, () => 0.41).hit, false);
});

test('Stun and Freeze skip movement and action completely for both player and AI', () => {
  for (const id of ['stunned', 'frozen', 'paralyzed', 'freeze'] as const) {
    const unit = makeUnit({
      id: `st_${id}`,
      faction: 'enemy',
      x: 3,
      y: 2,
      statusEffects: [{ id, label: 'CC', kind: 'debuff', turnsRemaining: 1 }],
    });
    assert.equal(isUnitStunnedOrFrozen(unit), true);
    assert.deepEqual(computeReachableTiles(unit, [unit], OPEN_10X6), []);

    const ally = makeUnit({ id: 'a1', x: 2, y: 2 });
    assert.equal(chooseEnemyAction(unit, [unit, ally], OPEN_10X6).action, 'wait');
    const ow = computeOverworldEnemyDecision(unit, [unit, ally], 10, 6);
    assert.equal(ow.moveX, 3);
    assert.equal(ow.moveY, 2);
    assert.equal(ow.targetId, null);
    assert.equal(ow.skill, null);
  }
  assert.equal(
    getStunSkipLabel(
      makeUnit({ statusEffects: [{ id: 'frozen', label: 'Congelado', kind: 'debuff', turnsRemaining: 1 }] })
    ),
    'CONGELADO!'
  );
  assert.equal(
    getStunSkipLabel(
      makeUnit({ statusEffects: [{ id: 'stunned', label: 'Atordoado', kind: 'debuff', turnsRemaining: 1 }] })
    ),
    'ATORDOADO!'
  );
});

test('applySkillKnockback displaces target and respects obstacles/bounds', () => {
  const attacker = makeUnit({ id: 'atk', x: 4, y: 2 });
  const target = makeUnit({ id: 'tgt', faction: 'enemy', x: 5, y: 2 });
  const dest = applySkillKnockback(attacker, target, 1, [attacker, target], OPEN_10X6);
  assert.deepEqual(dest, { x: 6, y: 2 });
  assert.equal(target.x, 6);

  // Blocked tile at (7, 2) must prevent knockback
  const blockedDest = applySkillKnockback(attacker, target, 1, [attacker, target], OPEN_10X6);
  assert.equal(blockedDest, null);
  assert.equal(target.x, 6);
});

test('Burn, Poison, MP Drain, Regen ticks, Cleanse, and MP Transfer execute accurately', () => {
  const afflicted = makeUnit({
    hp: 60,
    maxHp: 100,
    mp: 30,
    maxMp: 100,
    statusEffects: [
      { id: 'burn', label: 'Queimadura', kind: 'debuff', turnsRemaining: 2 },
      { id: 'poison', label: 'Veneno', kind: 'debuff', turnsRemaining: 2 },
      { id: 'mp_drain', label: 'Dreno MP', kind: 'debuff', turnsRemaining: 1 },
      { id: 'regen', label: 'Regeneração', kind: 'buff', turnsRemaining: 2 },
    ],
  });
  const tick = resolveTurnStartStatusEffects(afflicted);
  assert.equal(tick.hpDamage, 18); // 10 burn + 8 poison
  assert.equal(tick.mpDrain, 12); // 12% of 100
  assert.equal(tick.hpHeal, 12);

  const transfer = applyMpDrainTransfer({ mp: 10, maxMp: 50 }, { mp: 20 }, 15);
  assert.equal(transfer.targetLoss, 15);
  assert.equal(transfer.nextTargetMp, 5);
  assert.equal(transfer.nextCasterMp, 25);

  const appliedStun = applyStatusToUnit(afflicted, {
    id: 'frozen',
    label: 'Congelado',
    kind: 'debuff',
    turns: 1,
  });
  assert.equal(appliedStun.stunned, true);

  const cleansed = cleanseUnitDebuffs({
    ...afflicted,
    statusEffects: appliedStun.statusEffects,
    stunned: true,
  });
  assert.equal(cleansed.stunned, false);
  assert.ok(cleansed.statusEffects.every((s) => s.kind === 'buff'));
});

test('All audited heroines and bosses have coherent real CC effects wired', () => {
  const moon = createSailorMoonUnit();
  assert.equal(moon.skills.find((s) => s.id === 'sailormoon_supersonic')?.aoeShape, 'ring');

  const stella = createFairyStellaUnit();
  const flash = stella.skills.find((s) => s.id === 'stella_flash_solar')!;
  assert.equal(flash.statusEffect?.id, 'blind');
  assert.match(flash.description, /60%/);

  const bloom = createBloomWinxUnit();
  assert.equal(bloom.skills.find((s) => s.id === 'bloom_fire_sphere')?.statusEffect?.id, 'burn');
  assert.equal(bloom.skills.find((s) => s.id === 'bloom_flame_wave')?.statusEffect?.id, 'burn');

  const flora = createFloraWinxUnit();
  assert.ok(flora.skills.some((s) => s.statusEffect?.id === 'root'));

  const mars = createSailorMarsUnit();
  const akuryo = mars.skills.find((s) => s.id === 'mars_akuryo_taisan')!;
  assert.equal(akuryo.statusEffect?.id, 'seal_mag');
  assert.match(akuryo.description, /bloqueia magias/i);

  const musa = createMusaWinxUnit();
  assert.equal(musa.skills.find((s) => s.id === 'musa_onda_sonora')?.knockbackTiles, 1);

  const riven = RIVEN_SKILLS.find((s) => s.id === 'riven_corte_fantasma')!;
  assert.equal(riven.statusEffect?.id, 'seal_mag');
  assert.equal(riven.statusEffect?.label, 'Selamento Mágico');

  const sv = createSailorVUnit();
  assert.equal(sv.skills.find((s) => s.id === 'sv_venus_love_me_chain')?.statusEffect?.id, 'root');
  assert.match(sv.skills.find((s) => s.id === 'sv_mirror_crescent')!.description, /60%/);

  const mercury = createSailorMercuryUnit();
  assert.ok(mercury.skills.length === 4);

  const jupiter = createSailorJupiterUnit();
  assert.match(jupiter.skills.find((s) => s.id === 'jupiter_ciclone_petalas')!.description, /60%/);
  assert.equal(jupiter.skills.find((s) => s.id === 'jupiter_punho_relampago')?.knockbackTiles, 2);

  const tecna = createTecnaWinxUnit();
  assert.ok(tecna.skills.length === 4);

  const icy = createIcyGlacialSkills();
  assert.equal(icy.find((s) => s.id === 'icy_nevasca_absoluta')?.statusEffect?.id, 'freeze');

  const troll = TROLL_PANTANO_SKILLS.find((s) => s.id === 'troll_rugido_toxico')!;
  assert.equal(troll.statusEffect?.id, 'poison');

  const guardiao = GUARDIAO_PANTANO_SKILLS.find((s) => s.id === 'guardiao_erupcao_raizes')!;
  assert.equal(guardiao.statusEffect?.id, 'root');

  const kunzite = createKunziteUnit();
  assert.equal(kunzite.skills.find((s) => s.id === 'kunzite_lamina_luz_sombria')?.knockbackTiles, 1);
  assert.equal(kunzite.skills.find((s) => s.id === 'kunzite_prisao_cristal_negro')?.statusEffect?.id, 'crystal_prison');
  assert.ok(JUUBAN_TELHADO_MAP.cols === 10 && JUUBAN_TELHADO_MAP.rows === 6);
});
