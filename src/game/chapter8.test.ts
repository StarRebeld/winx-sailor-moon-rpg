import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHAPTER8_JUUBAN_CONFRONTATION_SCRIPT,
  CHAPTER8_MAGIX_ALERT_SCRIPT,
  CHAPTER8_TITLE,
  createChapter8BattleUnits,
  loadChapter8Completed,
  loadChapter8Stage,
  saveChapter8Stage,
} from './chapter8';
import { computeJournalMissions } from './journalData';
import { findWayfinderWarpId, resolveCurrentOverworldObjective } from './overworldWayfinder';
import { resolveSquadPolicy } from './squadPolicy';
import type { Unit } from './types';

function makeMockAlly(id: string, templateId: string, name: string): Unit {
  return {
    id,
    templateId,
    name,
    title: 'Heroína',
    series: 'Sailor Moon',
    faction: 'ally',
    level: 8,
    x: 0,
    y: 0,
    renderX: 0,
    renderY: 0,
    hp: 120,
    maxHp: 120,
    mp: 80,
    maxMp: 80,
    atk: 20,
    mag: 22,
    def: 12,
    res: 12,
    mov: 3,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: '',
    skills: [],
  };
}

test('Capítulo 8 — Roteiro de alerta em Magix e confronto em Juuban estão completos', () => {
  assert.match(CHAPTER8_TITLE, /Sete Cristais Arco-Íris/i);
  assert.match(CHAPTER8_TITLE, /Kunzite/i);

  const alertSpeakers = CHAPTER8_MAGIX_ALERT_SCRIPT.map((l) => l.speaker);
  assert.ok(alertSpeakers.includes('Luna'));
  assert.ok(alertSpeakers.includes('Artemis'));
  assert.ok(alertSpeakers.some((s) => /Faragonda/i.test(s)));

  const alertText = CHAPTER8_MAGIX_ALERT_SCRIPT.map((l) => l.text).join(' ');
  assert.match(alertText, /Kunzite/i);
  assert.match(alertText, /Sete Cristais Arco-Íris/i);
  assert.match(alertText, /Praça Central de Magix/i);
  assert.match(alertText, /Parque Dimensional de Tóquio/i);
  assert.match(alertText, /Ruas de Juuban/i);

  const confSpeakers = CHAPTER8_JUUBAN_CONFRONTATION_SCRIPT.map((l) => l.speaker);
  assert.ok(confSpeakers.includes('Kunzite'));
  assert.ok(confSpeakers.includes('Tuxedo Mask'));
  assert.ok(confSpeakers.includes('Sailor Moon'));
  assert.ok(confSpeakers.includes('Bloom'));

  const confText = CHAPTER8_JUUBAN_CONFRONTATION_SCRIPT.map((l) => l.text).join(' ');
  assert.match(confText, /Jadeite/i);
  assert.match(confText, /Nephrite/i);
  assert.match(confText, /Zoisite/i);
  assert.match(confText, /Gárgulas/i);
  assert.match(confText, /Espectros Sombrios/i);
});

test('Capítulo 8 — Formação tática 10×6 tem Kunzite, 2 Gárgulas e 2 Espectros em posições únicas', () => {
  const allies = [
    makeMockAlly('a1', 'sailor_moon', 'Sailor Moon'),
    makeMockAlly('a2', 'bloom_winx', 'Bloom'),
    makeMockAlly('a3', 'tuxedo_mask', 'Tuxedo Mask'),
    makeMockAlly('a4', 'sailor_mars', 'Sailor Mars'),
    makeMockAlly('a5', 'stella_winx', 'Stella'),
  ];
  const battleUnits = createChapter8BattleUnits(allies);
  assert.equal(battleUnits.length, 10);

  const enemies = battleUnits.filter((u) => u.faction === 'enemy');
  assert.equal(enemies.length, 5);
  assert.equal(enemies.filter((u) => u.templateId === 'kunzite' && u.isBoss).length, 1);
  assert.equal(enemies.filter((u) => u.templateId === 'gargula_torre').length, 2);
  assert.equal(enemies.filter((u) => u.templateId === 'dark_specter').length, 2);

  const coords = new Set<string>();
  for (const u of battleUnits) {
    assert.ok(u.x >= 0 && u.x <= 9, `x fora da grade 10×6: ${u.x}`);
    assert.ok(u.y >= 0 && u.y <= 5, `y fora da grade 10×6: ${u.y}`);
    const key = `${u.x},${u.y}`;
    assert.equal(coords.has(key), false, `posição duplicada: ${key}`);
    coords.add(key);
  }
});

test('Capítulo 8 — Wayfinder, Diário, Squad Policy e persistência local funcionam', () => {
  const objAfterCh7 = resolveCurrentOverworldObjective({
    specialistsUnlocked: true,
    defeatedBossIds: ['floresta_boss_guardiao', 'ch5_boss_nephrite', 'ch6_boss_jadeite', 'ch7_boss_zoisite'],
    faragondaKeyCollected: true,
    cloudTowerGateOpened: true,
    ch5Stage: 3,
    chapter6Completed: true,
    ch7Stage: 3,
    chapter7Completed: true,
    ch8Stage: 1,
  });
  assert.equal(objAfterCh7.targetMap, 'ruas_juuban');
  assert.equal(findWayfinderWarpId('praca_magix', 'ruas_juuban'), 'magix_to_park');
  assert.equal(findWayfinderWarpId('parque_portal_tokyo', 'ruas_juuban'), 'park_to_juuban');

  const missions = computeJournalMissions({
    mode: 'exploration',
    scene: '4_2_base_secreta',
    overworldUnlocked: true,
    specialistsUnlocked: true,
    faragondaKeyCollected: true,
    defeatedBossIds: ['floresta_boss_guardiao', 'ch5_boss_nephrite', 'ch6_boss_jadeite', 'ch7_boss_zoisite'],
    lightKeysCount: 3,
    chapter5Completed: true,
    chapter6Completed: true,
    chapter7Completed: true,
    ch8Stage: 1,
  });
  assert.equal(missions.primary.id, 'ch8_tokyo_hook');
  assert.match(missions.primary.hint, /Praça Central de Magix/i);
  assert.match(missions.primary.hint, /Parque Dimensional de Tóquio/i);
  assert.match(missions.primary.hint, /Ruas de Juuban/i);

  const policy = resolveSquadPolicy({ kind: 'ch8' });
  assert.equal(policy.maxSize, 5);
  assert.equal(policy.minSize, 4);
  assert.deepEqual(policy.lockedIds, ['bunny', 'bloom', 'tuxedo_mask']);

  // Node env without localStorage falls back safely
  assert.equal(loadChapter8Stage(), 0);
  assert.equal(loadChapter8Completed(), false);
  saveChapter8Stage(1);
});
