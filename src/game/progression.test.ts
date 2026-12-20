import assert from 'node:assert/strict';
import test from 'node:test';
import { getEnemyCoinReward } from './economy';
import {
  getTacticalGridProjection,
  gridToWorld,
  worldToGrid,
} from './gridProjection';
import {
  PLAZA_2D_COORDS,
  PLAZA_2D_MONSTER_DEFS,
  SCENE_2A_25D,
  SCENE_2D_25D,
  SCENE_2E_25D,
  SCHOOL_2E_COORDS,
  SCHOOL_2E_STUDENT_DEFS,
  TOKYO_2C_EXITS,
  isPointWalkable25D,
} from './house25d';
import {
  LEVEL_UP_BONUS,
  MAX_LEVEL,
  XP_COMMON_ENEMY,
  XP_ELITE_OR_BOSS_ENEMY,
  applyXpToEntry,
  createDefaultHeroEntry,
  createDefaultHeroProgress,
  formatLevelLabel,
  formatLevelUpGains,
  getEnemyXpReward,
  grantPartyXp,
  hydrateFreshHeroFromProgress,
  normalizeHeroProgress,
  rollLevelUpGains,
  syncUnitWithHeroProgress,
  templateToHeroId,
} from './progression';
import { normalizeSavedGameState } from './saveAndNpc';
import {
  createFairyStellaUnit,
  createLunaUnit,
  createMegaTrixBoss,
  createSailorMoonUnit,
  createShadowFiendUnit,
} from './scenarios';

function createSequenceRng(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

test('common and elite/boss enemies award exact XP and Coin amounts', () => {
  const common = createShadowFiendUnit(1, 5, 2);
  const boss = createMegaTrixBoss();

  assert.equal(getEnemyXpReward(common), XP_COMMON_ENEMY);
  assert.equal(getEnemyXpReward(common), 35);
  assert.equal(getEnemyCoinReward(common), 15);

  assert.equal(getEnemyXpReward(boss), XP_ELITE_OR_BOSS_ENEMY);
  assert.equal(getEnemyXpReward(boss), 80);
  assert.equal(getEnemyCoinReward(boss), 100);
});

test('rollLevelUpGains respects exact inclusive min and max RNG ranges', () => {
  const minRoll = rollLevelUpGains(() => 0);
  assert.deepEqual(minRoll, { maxHp: 8, maxMp: 5, power: 1, def: 1, res: 1, spd: 1 });

  const maxRoll = rollLevelUpGains(() => 0.999999);
  assert.deepEqual(maxRoll, { maxHp: 18, maxMp: 12, power: 4, def: 3, res: 3, spd: 3 });

  assert.equal(
    formatLevelUpGains({ maxHp: 14, maxMp: 8, power: 3, def: 2, res: 1, spd: 3 }),
    'HP +14, MP +8, Poder +3, DEF +2, RES +1, VEL +3'
  );
  assert.equal(formatLevelLabel(5), 'Nv. 5');
  assert.equal(formatLevelLabel(20), 'Nv. 20 (MÁX)');
  assert.equal(formatLevelLabel(25), 'Nv. 20 (MÁX)');
});

test('XP carryover, multi-level-up, and RNG permanent bonuses accumulate accurately', () => {
  const start = createDefaultHeroEntry();
  const single = applyXpToEntry({ ...start, xp: 90 }, 35, () => 0.5);
  assert.equal(single.levelsGained, 1);
  assert.equal(single.entry.level, 2);
  assert.equal(single.entry.xp, 25);
  assert.equal(single.entry.bonusMaxHp, single.gains.maxHp);
  assert.equal(single.entry.bonusMaxMp, single.gains.maxMp);
  assert.equal(single.entry.bonusPower, single.gains.power);
  assert.equal(single.entry.bonusDef, single.gains.def);
  assert.equal(single.entry.bonusRes, single.gains.res);
  assert.equal(single.entry.bonusSpd, single.gains.spd);

  // First level gets min roll (0), second level gets max roll (0.9999)
  const multiRng = createSequenceRng([0, 0, 0, 0, 0, 0, 0.9999, 0.9999, 0.9999, 0.9999, 0.9999, 0.9999]);
  const multi = applyXpToEntry(start, 235, multiRng);
  assert.equal(multi.levelsGained, 2);
  assert.equal(multi.entry.level, 3);
  assert.equal(multi.entry.xp, 35);
  assert.equal(multi.entry.bonusMaxHp, 8 + 18);
  assert.equal(multi.entry.bonusMaxMp, 5 + 12);
  assert.equal(multi.entry.bonusPower, 1 + 4);
  assert.equal(multi.entry.bonusDef, 1 + 3);
  assert.equal(multi.entry.bonusRes, 1 + 3);
  assert.equal(multi.entry.bonusSpd, 1 + 3);
});

test('MAX_LEVEL 20 locks evolution, discards excess XP, and stops further XP gain', () => {
  const nearMax = { ...createDefaultHeroEntry(), level: 19, xp: 80 };
  const hitMax = applyXpToEntry(nearMax, 250, () => 0.5);
  assert.equal(hitMax.levelsGained, 1);
  assert.equal(hitMax.entry.level, MAX_LEVEL);
  assert.equal(hitMax.entry.xp, 0);

  const afterMax = applyXpToEntry(hitMax.entry, 500, () => 0.9);
  assert.equal(afterMax.levelsGained, 0);
  assert.equal(afterMax.entry.level, MAX_LEVEL);
  assert.equal(afterMax.entry.xp, 0);
  assert.deepEqual(afterMax.gains, { maxHp: 0, maxMp: 0, power: 0, def: 0, res: 0, spd: 0 });
  assert.equal(afterMax.entry.bonusMaxHp, hitMax.entry.bonusMaxHp);
});

test('grantPartyXp rolls RNG independently for Bunny and Stella and excludes Luna', () => {
  const baseProgress = createDefaultHeroProgress();
  // First 6 calls -> Bunny (min), next 6 calls -> Stella (max)
  const rng = createSequenceRng([
    0, 0, 0, 0, 0, 0,
    0.9999, 0.9999, 0.9999, 0.9999, 0.9999, 0.9999,
  ]);
  const res = grantPartyXp(baseProgress, 105, rng);

  assert.equal(res.progress.bunny.level, 2);
  assert.equal(res.progress.bunny.xp, 5);
  assert.equal(res.progress.stella.level, 2);
  assert.equal(res.progress.stella.xp, 5);
  assert.equal(res.levelUps.length, 2);

  assert.deepEqual(res.levelUps[0].gains, { maxHp: 8, maxMp: 5, power: 1, def: 1, res: 1, spd: 1 });
  assert.deepEqual(res.levelUps[1].gains, { maxHp: 18, maxMp: 12, power: 4, def: 3, res: 3, spd: 3 });

  assert.equal(templateToHeroId('bunny_civil'), 'bunny');
  assert.equal(templateToHeroId('sailor_moon'), 'bunny');
  assert.equal(templateToHeroId('stella_civil'), 'stella');
  assert.equal(templateToHeroId('stella_winx'), 'stella');
  assert.equal(templateToHeroId('luna'), null);

  const luna = createLunaUnit();
  const syncedLuna = syncUnitWithHeroProgress(luna, res.progress, { restoreFullOnLevelUp: true });
  assert.deepEqual(syncedLuna, luna);
});

test('syncUnitWithHeroProgress applies exact RNG deltas, restores HP/MP to 100%, and hydrates fresh units', () => {
  const baseSailor = createSailorMoonUnit(1, 3);
  const injured = { ...baseSailor, hp: 12, mp: 4, level: 1, xp: 0 };
  const prevProgress = createDefaultHeroProgress();
  const rng = createSequenceRng([0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
  const res = grantPartyXp(prevProgress, 100, rng);
  const prog = res.progress;
  const bunnyGains = res.levelUps[0].gains;

  const synced = syncUnitWithHeroProgress(injured, prog, {
    restoreFullOnLevelUp: true,
    previousEntry: prevProgress.bunny,
  });
  assert.equal(synced.level, 2);
  assert.equal(synced.maxHp, baseSailor.maxHp + bunnyGains.maxHp);
  assert.equal(synced.maxMp, baseSailor.maxMp + bunnyGains.maxMp);
  assert.equal(synced.hp, synced.maxHp);
  assert.equal(synced.mp, synced.maxMp);
  assert.equal(synced.atk, baseSailor.atk + bunnyGains.power);
  assert.equal(synced.mag, baseSailor.mag + bunnyGains.power);
  assert.equal(synced.def, baseSailor.def + bunnyGains.def);
  assert.equal(synced.res, baseSailor.res + bunnyGains.res);
  assert.equal(synced.spd, baseSailor.spd + bunnyGains.spd);

  const stellaGains = res.levelUps[1].gains;
  const freshStella = createFairyStellaUnit(2, 1);
  const hydrated = hydrateFreshHeroFromProgress(freshStella, prog);
  assert.equal(hydrated.level, 2);
  assert.equal(hydrated.maxHp, freshStella.maxHp + stellaGains.maxHp);
  assert.equal(hydrated.maxMp, freshStella.maxMp + stellaGains.maxMp);
  assert.equal(hydrated.atk, freshStella.atk + stellaGains.power);
  assert.equal(hydrated.mag, freshStella.mag + stellaGains.power);
  assert.equal(hydrated.def, freshStella.def + stellaGains.def);
  assert.equal(hydrated.res, freshStella.res + stellaGains.res);
  assert.equal(hydrated.spd, freshStella.spd + stellaGains.spd);
});

test('normalizeHeroProgress migrates legacy saves, clamps to MAX_LEVEL 20, and preserves saved RNG bonuses', () => {
  const fallback = normalizeHeroProgress(undefined);
  assert.equal(fallback.bunny.level, 1);
  assert.equal(fallback.bunny.xp, 0);
  assert.equal(fallback.bunny.bonusDef, 0);
  assert.equal(fallback.stella.level, 1);
  assert.equal(fallback.stella.xp, 0);

  const saved = normalizeSavedGameState({
    version: 2,
    savedAt: 1234,
    turnNumber: 2,
    phase: 'player',
    prologueCompleted: true,
    isPlazaBattle: true,
    mapId: 'praca_comercial_battle',
    heroProgress: {
      // Legacy save above cap without explicit bonuses -> clamped to 20, proportional legacy bonuses
      bunny: { level: 25, xp: 88 },
      // Modern save with explicit RNG bonuses -> preserved verbatim
      stella: {
        level: 4,
        xp: 60,
        bonusMaxHp: 41,
        bonusMaxMp: 27,
        bonusPower: 9,
        bonusDef: 5,
        bonusRes: 6,
        bonusSpd: 7,
      },
    },
    units: [createSailorMoonUnit(1, 3)],
    metrics: { turns: 2, damageDealt: 40, skillsCast: 1, enemiesDefeated: 1, coinsEarned: 15 },
  });

  assert.ok(saved);
  assert.equal(saved.isPlazaBattle, true);
  assert.equal(saved.mapId, 'praca_comercial_battle');

  assert.equal(saved.heroProgress?.bunny.level, MAX_LEVEL);
  assert.equal(saved.heroProgress?.bunny.xp, 0);
  assert.equal(saved.heroProgress?.bunny.bonusMaxHp, 19 * LEVEL_UP_BONUS.maxHp);
  assert.equal(saved.heroProgress?.bunny.bonusMaxMp, 19 * LEVEL_UP_BONUS.maxMp);
  assert.equal(saved.heroProgress?.bunny.bonusPower, 19 * LEVEL_UP_BONUS.power);
  assert.equal(saved.heroProgress?.bunny.bonusDef, 0);
  assert.equal(saved.heroProgress?.bunny.bonusRes, 0);
  assert.equal(saved.heroProgress?.bunny.bonusSpd, 0);

  assert.equal(saved.heroProgress?.stella.level, 4);
  assert.equal(saved.heroProgress?.stella.xp, 60);
  assert.equal(saved.heroProgress?.stella.bonusMaxHp, 41);
  assert.equal(saved.heroProgress?.stella.bonusMaxMp, 27);
  assert.equal(saved.heroProgress?.stella.bonusPower, 9);
  assert.equal(saved.heroProgress?.stella.bonusDef, 5);
  assert.equal(saved.heroProgress?.stella.bonusRes, 6);
  assert.equal(saved.heroProgress?.stella.bonusSpd, 7);
});

test('praca_comercial_battle trapezoid grid projection round-trips cleanly', () => {
  const proj = getTacticalGridProjection('praca_comercial_battle');
  assert.equal(proj.mode, 'perspective');
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 10; x++) {
      const world = gridToWorld(x + 0.5, y + 0.5, proj);
      const roundTrip = worldToGrid(world.x, world.y, proj);
      assert.ok(roundTrip);
      assert.equal(roundTrip.gx, x);
      assert.equal(roundTrip.gy, y);
    }
  }
});

test('key coordinates for Scenes 2C exits, 2D plaza, and 2E school gate are valid and walkable', () => {
  assert.equal(
    isPointWalkable25D(
      TOKYO_2C_EXITS.homeBlocked.pushBack.x,
      TOKYO_2C_EXITS.homeBlocked.pushBack.y,
      SCENE_2A_25D
    ),
    true
  );
  assert.equal(
    isPointWalkable25D(PLAZA_2D_COORDS.entryFrom2C.x, PLAZA_2D_COORDS.entryFrom2C.y, SCENE_2D_25D),
    true
  );
  for (const mob of PLAZA_2D_MONSTER_DEFS) {
    assert.equal(
      isPointWalkable25D(mob.waypoints[0].x, mob.waypoints[0].y, SCENE_2D_25D),
      true,
      `Plaza mob ${mob.id} start must be walkable`
    );
  }
  assert.equal(
    isPointWalkable25D(SCHOOL_2E_COORDS.entryPos.x, SCHOOL_2E_COORDS.entryPos.y, SCENE_2E_25D),
    true
  );
  for (const st of SCHOOL_2E_STUDENT_DEFS) {
    assert.equal(
      isPointWalkable25D(st.waypoints[0].x, st.waypoints[0].y, SCENE_2E_25D),
      true,
      `Student ${st.id} start must be walkable`
    );
  }
});
