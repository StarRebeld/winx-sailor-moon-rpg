import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER6_ACT1_SCRIPT,
  CHAPTER6_ACT2_SCRIPT,
  createChapter6BattleUnits,
  getCollectedLightKeys,
  isCloudTowerUnlocked,
  isPersistentBossId,
} from './chapter6';
import { computeJournalMissions } from './journalData';
import {
  OVERWORLD_MAPS,
  OVERWORLD_MAP_LIST,
  findTriggeredWarp,
  isPointWalkable,
  resolveDynamicWarpDestination,
} from './overworldData';
import {
  OVERWORLD_START_LEVEL,
  buildOverworldHeroUnit,
  createDefaultOverworldProgress,
  overworldTemplateToHeroId,
} from './overworldTacticalSystem';
import {
  findWayfinderWarpId,
  getInteractableMarkerKind,
  getNpcMarkerKind,
  resolveCurrentOverworldObjective,
} from './overworldWayfinder';
import { normalizeSavedGameState } from './saveAndNpc';
import { createSailorMoonUnit } from './scenarios';

test('all 17 overworld maps have bidirectional warps, walkable spawns, and reachable interactables', () => {
  assert.equal(OVERWORLD_MAP_LIST.length, 17);

  for (const map of OVERWORLD_MAP_LIST) {
    assert.equal(
      isPointWalkable(map, map.defaultSpawn.x, map.defaultSpawn.y),
      true,
      `${map.id} defaultSpawn must be walkable`
    );
    assert.equal(
      findTriggeredWarp(map, map.defaultSpawn.x, map.defaultSpawn.y),
      null,
      `${map.id} defaultSpawn must not sit inside a warp zone`
    );

    for (const warp of map.warps) {
      const target = OVERWORLD_MAPS[warp.targetMap];
      assert.ok(target, `${map.id}.${warp.id} must target an existing map`);
      assert.equal(
        isPointWalkable(target, warp.spawnX, warp.spawnY),
        true,
        `${map.id}.${warp.id} arrival (${warp.spawnX},${warp.spawnY}) in ${target.id} must be walkable`
      );
      assert.equal(
        findTriggeredWarp(target, warp.spawnX, warp.spawnY),
        null,
        `${map.id}.${warp.id} must not spawn inside a warp in ${target.id}`
      );
      assert.ok(
        target.warps.some(
          (bw) =>
            bw.targetMap === map.id ||
            resolveDynamicWarpDestination(target.id, bw, { [target.id]: map.id }).targetMap ===
              map.id
        ),
        `${map.id}.${warp.id} -> ${target.id} must have a return warp`
      );
    }

    for (const it of map.interactables) {
      let reachable = false;
      for (let x = it.x - it.radius; x <= it.x + it.radius; x += 8) {
        for (let y = it.y - it.radius; y <= it.y + it.radius; y += 8) {
          if (Math.hypot(x - it.x, y - it.y) <= it.radius && isPointWalkable(map, x, y)) {
            reachable = true;
            break;
          }
        }
        if (reachable) break;
      }
      assert.equal(reachable, true, `${map.id}.${it.id} interactable must be reachable`);
    }
  }
});

test('3 Keys of Light unlock Cloud Tower purple barrier dynamically', () => {
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  assert.equal(isPointWalkable(tower, 750, 260), false, 'sealed gate must block entry');
  assert.equal(
    isPointWalkable(tower, 750, 260, 14, 10, { cloudTowerUnsealed: false }),
    false
  );

  const partial = getCollectedLightKeys({
    specialistsUnlocked: true,
    defeatedBossIds: ['floresta_boss_guardiao'],
    faragondaKeyCollected: false,
  });
  assert.equal(partial.collectedCount, 2);
  assert.equal(partial.allCollected, false);
  assert.equal(
    isCloudTowerUnlocked({
      specialistsUnlocked: true,
      defeatedBossIds: ['floresta_boss_guardiao'],
      faragondaKeyCollected: false,
    }),
    false
  );

  const full = getCollectedLightKeys({
    specialistsUnlocked: true,
    defeatedBossIds: ['floresta_boss_guardiao'],
    faragondaKeyCollected: true,
  });
  assert.equal(full.collectedCount, 3);
  assert.equal(full.allCollected, true);
  assert.equal(
    isPointWalkable(tower, 750, 260, 14, 10, { cloudTowerUnsealed: true }),
    true,
    'unsealed gate must allow walking through'
  );
  assert.equal(isPersistentBossId('floresta_boss_guardiao'), true);
  assert.equal(isPersistentBossId('park_patrol_1'), false);
});

test('Objective line, BFS wayfinder arrow, and icon markers cover all key routes cleanly', () => {
  const objForest = resolveCurrentOverworldObjective({
    specialistsUnlocked: false,
    defeatedBossIds: [],
    faragondaKeyCollected: false,
    cloudTowerGateOpened: false,
    ch5Stage: 0,
    chapter6Completed: false,
  });
  assert.equal(objForest.targetMap, 'floresta_negra');
  assert.ok(objForest.text.includes('0/3'));
  assert.equal(findWayfinderWarpId('ruas_juuban', objForest.targetMap), 'juuban_to_park');
  assert.equal(findWayfinderWarpId('parque_portal_tokyo', objForest.targetMap), 'park_to_magix');
  assert.equal(findWayfinderWarpId('praca_magix', objForest.targetMap), 'magix_to_floresta');
  assert.equal(findWayfinderWarpId('floresta_negra', objForest.targetMap), null);

  const objRf = resolveCurrentOverworldObjective({
    specialistsUnlocked: false,
    defeatedBossIds: ['floresta_boss_guardiao'],
    faragondaKeyCollected: false,
    cloudTowerGateOpened: false,
    ch5Stage: 0,
    chapter6Completed: false,
  });
  assert.equal(objRf.targetMap, 'fonte_rubra');
  assert.ok(objRf.text.includes('1/3'));
  assert.equal(findWayfinderWarpId('praca_magix', objRf.targetMap), 'magix_to_fonte');
  assert.equal(findWayfinderWarpId('patio_alfea', objRf.targetMap), 'alfea_to_fonte');

  const objAlfea = resolveCurrentOverworldObjective({
    specialistsUnlocked: true,
    defeatedBossIds: ['floresta_boss_guardiao'],
    faragondaKeyCollected: false,
    cloudTowerGateOpened: false,
    ch5Stage: 0,
    chapter6Completed: false,
  });
  assert.equal(objAlfea.targetMap, 'escritorio_faragonda');
  assert.ok(objAlfea.text.includes('2/3'));
  assert.equal(findWayfinderWarpId('praca_magix', objAlfea.targetMap), 'magix_to_alfea');
  assert.equal(findWayfinderWarpId('patio_alfea', objAlfea.targetMap), 'alfea_to_salao');
  assert.equal(findWayfinderWarpId('salao_alfea', objAlfea.targetMap), 'salao_to_escritorio');

  const objTower = resolveCurrentOverworldObjective({
    specialistsUnlocked: true,
    defeatedBossIds: ['floresta_boss_guardiao'],
    faragondaKeyCollected: true,
    cloudTowerGateOpened: false,
    ch5Stage: 0,
    chapter6Completed: false,
  });
  assert.equal(objTower.targetMap, 'torre_nebulosa');
  assert.ok(objTower.text.includes('3/3'));
  assert.equal(findWayfinderWarpId('escritorio_faragonda', objTower.targetMap), 'escritorio_to_salao');
  assert.equal(findWayfinderWarpId('patio_alfea', objTower.targetMap), 'alfea_to_floresta');
  assert.equal(findWayfinderWarpId('floresta_negra', objTower.targetMap), 'floresta_to_torre');

  // Verify no direct shortcut exists between Tokyo streets and Dark Forest
  assert.equal(
    OVERWORLD_MAPS.ruas_juuban.warps.some((w) => w.targetMap === 'floresta_negra'),
    false
  );
  assert.equal(
    OVERWORLD_MAPS.floresta_negra.warps.some((w) => w.targetMap === 'ruas_juuban'),
    false
  );

  const ctxBefore = {
    specialistsUnlocked: false,
    faragondaKeyCollected: false,
    cloudTowerUnsealed: false,
    cloudTowerGateOpened: false,
    ch5Stage: 0,
    chapter6Completed: false,
  };
  const hikawaAltar = OVERWORLD_MAPS.templo_hikawa.interactables.find((i) => i.id === 'hikawa_altar_rest')!;
  const shopCounter = OVERWORLD_MAPS.loja_magix.interactables.find((i) => i.id === 'loja_magic_shop')!;
  const faragondaOffice = OVERWORLD_MAPS.escritorio_faragonda.interactables.find(
    (i) => i.id === 'escritorio_faragonda_npc'
  )!;
  const skyNpc = OVERWORLD_MAPS.fonte_rubra.npcs!.find((n) => n.id === 'npc_sky_rf')!;
  const towerGate = OVERWORLD_MAPS.torre_nebulosa.interactables.find((i) => i.id === 'torre_sealed_gate')!;

  assert.equal(getInteractableMarkerKind(hikawaAltar, ctxBefore), 'green_plus');
  assert.equal(getInteractableMarkerKind(shopCounter, ctxBefore), 'blue_dollar');
  assert.equal(getInteractableMarkerKind(faragondaOffice, ctxBefore), 'gold_excl');
  assert.equal(getNpcMarkerKind(skyNpc, ctxBefore), 'red_swords');
  assert.equal(getInteractableMarkerKind(towerGate, ctxBefore), null);

  const ctxAfter = {
    specialistsUnlocked: true,
    faragondaKeyCollected: true,
    cloudTowerUnsealed: true,
    cloudTowerGateOpened: false,
    ch5Stage: 3,
    chapter6Completed: true,
  };
  assert.equal(getInteractableMarkerKind(faragondaOffice, ctxAfter), 'green_plus');
  assert.equal(getNpcMarkerKind(skyNpc, ctxAfter), null);
  assert.equal(getInteractableMarkerKind(towerGate, ctxAfter), 'gold_excl');
});

test('Chapter 6 battle units and permanent playable Tuxedo Mask are valid', () => {
  assert.ok(CHAPTER6_ACT1_SCRIPT.length >= 3);
  assert.ok(CHAPTER6_ACT2_SCRIPT.length >= 2);
  assert.equal(overworldTemplateToHeroId('tuxedo_mask'), 'tuxedo_mask');

  const progress = createDefaultOverworldProgress();
  const tuxedo = buildOverworldHeroUnit('tuxedo_mask', 1, 1, progress);
  assert.equal(tuxedo.templateId, 'tuxedo_mask');
  assert.equal(tuxedo.faction, 'ally');
  assert.equal(tuxedo.level, OVERWORLD_START_LEVEL);

  const battle = createChapter6BattleUnits([
    buildOverworldHeroUnit('bunny', 0, 0, progress),
    buildOverworldHeroUnit('stella', 0, 1, progress),
    buildOverworldHeroUnit('bloom', 0, 2, progress),
    buildOverworldHeroUnit('sky', 0, 3, progress),
  ]);
  const allies = battle.filter((u) => u.faction === 'ally');
  const enemies = battle.filter((u) => u.faction === 'enemy');
  assert.equal(allies.length, 5);
  assert.ok(allies.some((u) => u.templateId === 'tuxedo_mask'));
  assert.ok(enemies.some((u) => u.id === 'ch6_boss_jadeite' && u.isBoss));
  assert.equal(enemies.length, 4);
});

test('Journal missions follow exact Ch4 -> Red Fountain -> Ch5 -> Ch6 -> 3/3 Keys chain', () => {
  const stepRf = computeJournalMissions({
    mode: 'exploration',
    overworldUnlocked: true,
    specialistsUnlocked: false,
    chapter5Completed: false,
    chapter6Completed: false,
  });
  assert.equal(stepRf.primary.id, 'rf_arena_unlock');

  const stepCh5 = computeJournalMissions({
    mode: 'exploration',
    overworldUnlocked: true,
    specialistsUnlocked: true,
    chapter5Completed: false,
    chapter6Completed: false,
  });
  assert.equal(stepCh5.primary.id, 'ch5_nephrite_ring');

  const stepCh6 = computeJournalMissions({
    mode: 'exploration',
    overworldUnlocked: true,
    specialistsUnlocked: true,
    chapter5Completed: true,
    chapter6Completed: false,
  });
  assert.equal(stepCh6.primary.id, 'ch6_rainbow_crystals');

  const stepForest = computeJournalMissions({
    mode: 'exploration',
    overworldUnlocked: true,
    specialistsUnlocked: true,
    chapter5Completed: true,
    chapter6Completed: true,
    defeatedBossIds: [],
  });
  assert.equal(stepForest.primary.id, 'light_key_forest');

  const stepDone = computeJournalMissions({
    mode: 'exploration',
    overworldUnlocked: true,
    specialistsUnlocked: true,
    chapter5Completed: true,
    chapter6Completed: true,
    faragondaKeyCollected: true,
    defeatedBossIds: ['floresta_boss_guardiao'],
  });
  assert.equal(stepDone.primary.id, 'cloud_tower_unsealed');
  assert.equal(stepDone.primary.done, true);
});

test('normalizeSavedGameState preserves all overworld Ch5/Ch6, unlocks, map, coins, and boss flags', () => {
  const normalized = normalizeSavedGameState({
    version: 2,
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    hikawaCompleted: true,
    overworldUnlocked: true,
    specialistsUnlocked: true,
    chapter5Completed: true,
    chapter6Completed: true,
    tuxedoUnlocked: true,
    faragondaKeyCollected: true,
    lightKeysCount: 3,
    overworldMapId: 'torre_nebulosa',
    defeatedBossIds: ['floresta_boss_guardiao', 'ch5_boss_nephrite', 'ch6_boss_jadeite'],
    coins: 540,
    inventory: [{ id: 'pocao_vida', name: 'Poção de Vida', quantity: 3, healHp: 50, iconKey: 'melonpan', description: '' }],
    units: [createSailorMoonUnit(1, 1)],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0 },
  });

  assert.ok(normalized);
  assert.equal(normalized.overworldUnlocked, true);
  assert.equal(normalized.specialistsUnlocked, true);
  assert.equal(normalized.chapter5Completed, true);
  assert.equal(normalized.chapter6Completed, true);
  assert.equal(normalized.tuxedoUnlocked, true);
  assert.equal(normalized.faragondaKeyCollected, true);
  assert.equal(normalized.lightKeysCount, 3);
  assert.equal(normalized.overworldMapId, 'torre_nebulosa');
  assert.deepEqual(normalized.defeatedBossIds, [
    'floresta_boss_guardiao',
    'ch5_boss_nephrite',
    'ch6_boss_jadeite',
  ]);
  assert.equal(normalized.coins, 540);
  assert.equal(normalized.inventory?.[0]?.quantity, 3);
});

test('Overworld remains strictly locked before Hikawa Temple completion and unlocks with Lv. 5 baseline after', () => {
  const prematureSave = normalizeSavedGameState({
    version: 2,
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    ch4Scene1Completed: true,
    ch4Scene2Completed: true,
    hikawaCompleted: false,
    overworldUnlocked: true,
    units: [createSailorMoonUnit(1, 1)],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0 },
  });
  assert.ok(prematureSave);
  assert.equal(prematureSave.hikawaCompleted, false);
  assert.equal(prematureSave.overworldUnlocked, false);

  const prematureMissions = computeJournalMissions({
    mode: 'exploration',
    scene: '4_2_base_secreta',
    ch4Scene1Completed: true,
    ch4Scene2Completed: true,
    hikawaCompleted: false,
    overworldUnlocked: true,
  });
  assert.equal(prematureMissions.primary.id, 'ch4_scene2_secret_base');
  assert.equal(
    prematureMissions.secondary.some((m) => m.id === 'side_rf_specialists'),
    false
  );

  const postHikawaSave = normalizeSavedGameState({
    version: 2,
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    ch4Scene1Completed: true,
    ch4Scene2Completed: true,
    hikawaCompleted: true,
    units: [createSailorMoonUnit(1, 1)],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0 },
  });
  assert.ok(postHikawaSave);
  assert.equal(postHikawaSave.hikawaCompleted, true);
  assert.equal(postHikawaSave.overworldUnlocked, true);
  assert.equal(OVERWORLD_START_LEVEL, 5);
});
