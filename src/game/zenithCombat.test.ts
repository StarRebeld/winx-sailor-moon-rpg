import assert from 'node:assert/strict';
import test from 'node:test';
import { getSkillSpecificSfx } from '../audio/audioProfiles';
import { MAX_LEVEL, rollLevelUpGains } from './progression';
import {
  ZENITH_BATTLE_MAP,
  createSailorMercuryUnit,
  createTecnaWinxUnit,
  createZenithDroneUnit,
} from './scenarios';
import { findComboAlly, resolveHealAction, resolveSingleTargetStrike } from './tacticalCombat';
import {
  MP_REGEN_PER_TURN,
  calculateSkillDamage,
  computeKnockbackDestination,
  computeSkillAoeTiles,
  hasFirewallHex,
  startFactionTurn,
} from './tacticalLogic';

test('Sailor Mercury and Tecna start at Lv.1 with exact prompt stats and 4 skills each', () => {
  const mercury = createSailorMercuryUnit(2, 3);
  assert.equal(mercury.maxHp, 90);
  assert.equal(mercury.maxMp, 70);
  assert.equal(mercury.atk, 10);
  assert.equal(mercury.mag, 18);
  assert.equal(mercury.def, 9);
  assert.equal(mercury.res, 16);
  assert.equal(mercury.spd, 16);
  assert.equal(mercury.mov, 4);
  assert.equal(mercury.skills.length, 4);
  assert.deepEqual(
    mercury.skills.map((s) => s.id),
    [
      'mercury_bolhas_sabao',
      'mercury_ilusao_aquatica',
      'mercury_barreira_agua',
      'mercury_fulgor_aquatico',
    ]
  );

  const tecna = createTecnaWinxUnit(2, 1);
  assert.equal(tecna.maxHp, 95);
  assert.equal(tecna.maxMp, 65);
  assert.equal(tecna.atk, 12);
  assert.equal(tecna.mag, 20);
  assert.equal(tecna.def, 11);
  assert.equal(tecna.res, 15);
  assert.equal(tecna.spd, 15);
  assert.equal(tecna.mov, 5);
  assert.equal(tecna.skills.length, 4);
  assert.deepEqual(
    tecna.skills.map((s) => s.id),
    [
      'tecna_raio_tecnologico',
      'tecna_firewall_digital',
      'tecna_sobrecarga_sistema',
      'tecna_tempestade_dados',
    ]
  );
});

test('Progression supports Lv.20 cap, RNG gains, and +10 MP turn regen', () => {
  assert.equal(MAX_LEVEL, 20);
  assert.equal(MP_REGEN_PER_TURN, 10);
  const gains = rollLevelUpGains(() => 0.5);
  assert.ok(gains.maxHp >= 8 && gains.maxHp <= 18);
  assert.ok(gains.maxMp >= 5 && gains.maxMp <= 12);

  const mercury = { ...createSailorMercuryUnit(2, 3), mp: 30 };
  const afterTurn = startFactionTurn([mercury], 'ally');
  assert.equal(afterTurn.units[0].mp, 40);
});

test('AoE shapes compute 3x3 square, 3-tile straight line, and 5-tile (+) cross', () => {
  const mercury = createSailorMercuryUnit(2, 3);
  const bolhas = mercury.skills.find((s) => s.id === 'mercury_bolhas_sabao')!;
  const fulgor = mercury.skills.find((s) => s.id === 'mercury_fulgor_aquatico')!;

  const square = computeSkillAoeTiles(mercury, { x: 4, y: 3 }, bolhas, ZENITH_BATTLE_MAP);
  assert.equal(square.length, 9);

  const line = computeSkillAoeTiles(mercury, { x: 4, y: 3 }, fulgor, ZENITH_BATTLE_MAP);
  assert.deepEqual(line, [
    { x: 3, y: 3 },
    { x: 4, y: 3 },
    { x: 5, y: 3 },
  ]);

  const tecna = createTecnaWinxUnit(2, 2);
  const tempestade = tecna.skills.find((s) => s.id === 'tecna_tempestade_dados')!;
  const cross = computeSkillAoeTiles(tecna, { x: 5, y: 2 }, tempestade, ZENITH_BATTLE_MAP);
  assert.equal(cross.length, 5);
  assert.ok(cross.some((t) => t.x === 5 && t.y === 2));
  assert.ok(cross.some((t) => t.x === 6 && t.y === 2));
  assert.ok(cross.some((t) => t.x === 4 && t.y === 2));
  assert.ok(cross.some((t) => t.x === 5 && t.y === 3));
  assert.ok(cross.some((t) => t.x === 5 && t.y === 1));
});

test('Ilusão Aquática knockback pushes 1 tile when free and returns null when blocked', () => {
  const mercury = createSailorMercuryUnit(2, 3);
  const droneFree = createZenithDroneUnit(1, 4, 3);
  const pushed = computeKnockbackDestination(
    mercury,
    droneFree,
    1,
    [mercury, droneFree],
    ZENITH_BATTLE_MAP
  );
  assert.deepEqual(pushed, { x: 5, y: 3 });

  const blocker = createZenithDroneUnit(2, 5, 3);
  const blocked = computeKnockbackDestination(
    mercury,
    droneFree,
    1,
    [mercury, droneFree, blocker],
    ZENITH_BATTLE_MAP
  );
  assert.equal(blocked, null);
});

test('Barreira de Água heals exact +20 HP and Firewall Hexagonal shields Tecna + adjacent allies by -30% damage', () => {
  const mercury = { ...createSailorMercuryUnit(2, 3), hp: 50 };
  const tecna = createTecnaWinxUnit(2, 2);
  const barreira = mercury.skills.find((s) => s.id === 'mercury_barreira_agua')!;

  const healRes = resolveHealAction([mercury, tecna], mercury, mercury, barreira, ZENITH_BATTLE_MAP);
  const healedMercury = healRes.nextUnits.find((u) => u.id === mercury.id)!;
  assert.equal(healedMercury.hp, 70);
  assert.ok(healedMercury.statusEffects?.some((s) => s.id === 'water_barrier'));

  const firewall = tecna.skills.find((s) => s.id === 'tecna_firewall_digital')!;
  const fwRes = resolveHealAction([healedMercury, tecna], tecna, tecna, firewall, ZENITH_BATTLE_MAP);
  const fwTecna = fwRes.nextUnits.find((u) => u.id === tecna.id)!;
  const fwMercury = fwRes.nextUnits.find((u) => u.id === mercury.id)!;
  assert.equal(hasFirewallHex(fwTecna), true);
  assert.equal(hasFirewallHex(fwMercury), true);

  const drone = createZenithDroneUnit(1, 4, 2);
  const laser = drone.skills[0];
  const dmgNormal = calculateSkillDamage(drone, tecna, laser, ZENITH_BATTLE_MAP, { useRng: false }).amount;
  const dmgShielded = calculateSkillDamage(drone, fwTecna, laser, ZENITH_BATTLE_MAP, { useRng: false }).amount;
  assert.ok(dmgShielded < dmgNormal);
  assert.equal(dmgShielded, Math.max(3, Math.round(dmgNormal * 0.7)));
});

test('Tempestade de Dados ignores 50% RES and Combo em Dupla links adjacent Mercury & Tecna', () => {
  const tecna = createTecnaWinxUnit(2, 2);
  const mercury = createSailorMercuryUnit(2, 3);
  const highResDrone = { ...createZenithDroneUnit(1, 4, 2), res: 24 };
  const tempestade = tecna.skills.find((s) => s.id === 'tecna_tempestade_dados')!;
  const normalSkill = { ...tempestade, ignoreResPct: 0 };

  const dmgIgnore = calculateSkillDamage(tecna, highResDrone, tempestade, ZENITH_BATTLE_MAP, { useRng: false }).amount;
  const dmgNormal = calculateSkillDamage(tecna, highResDrone, normalSkill, ZENITH_BATTLE_MAP, { useRng: false }).amount;
  assert.ok(dmgIgnore > dmgNormal);

  const comboPartner = findComboAlly(tecna, highResDrone, [tecna, mercury, highResDrone]);
  assert.equal(comboPartner?.unitId, mercury.id);

  const strike = resolveSingleTargetStrike(
    [tecna, mercury, highResDrone],
    tecna,
    highResDrone,
    'skill',
    ZENITH_BATTLE_MAP,
    tecna.skills.find((s) => s.id === 'tecna_raio_tecnologico'),
    () => 0.5
  );
  assert.equal(strike.comboAllyUsed?.unitId, mercury.id);
});

test('Mercury and Tecna skills map to distinct procedural SFX', () => {
  assert.equal(getSkillSpecificSfx('sailor_mercury', 'mercury_bolhas_sabao'), 'mercury_bubbles');
  assert.equal(getSkillSpecificSfx('sailor_mercury', 'mercury_barreira_agua'), 'mercury_bubbles');
  assert.equal(getSkillSpecificSfx('sailor_mercury', 'mercury_ilusao_aquatica'), 'mercury_wave');
  assert.equal(getSkillSpecificSfx('sailor_mercury', 'mercury_fulgor_aquatico'), 'mercury_wave');

  assert.equal(getSkillSpecificSfx('tecna_winx', 'tecna_raio_tecnologico'), 'tecna_laser');
  assert.equal(getSkillSpecificSfx('tecna_winx', 'tecna_firewall_digital'), 'tecna_pulse');
  assert.equal(getSkillSpecificSfx('tecna_winx', 'tecna_sobrecarga_sistema'), 'tecna_pulse');
  assert.equal(getSkillSpecificSfx('tecna_winx', 'tecna_tempestade_dados'), 'tecna_pulse');
});
