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
  XP_COMMON_ENEMY,
  XP_ELITE_OR_BOSS_ENEMY,
  applyXpToEntry,
  createDefaultHeroProgress,
  getEnemyXpReward,
  grantPartyXp,
  hydrateFreshHeroFromProgress,
  normalizeHeroProgress,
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

test('XP carryover, multi-level-up, and permanent bonuses apply accurately', () => {
  const start = { level: 1, xp: 90, bonusMaxHp: 0, bonusMaxMp: 0, bonusPower: 0 };
  const single = applyXpToEntry(start, 35);
  assert.equal(single.levelsGained, 1);
  assert.equal(single.entry.level, 2);
  assert.equal(single.entry.xp, 25);
  assert.equal(single.entry.bonusMaxHp, LEVEL_UP_BONUS.maxHp);
  assert.equal(single.entry.bonusMaxMp, LEVEL_UP_BONUS.maxMp);
  assert.equal(single.entry.bonusPower, LEVEL_UP_BONUS.power);

  const multi = applyXpToEntry({ level: 1, xp: 0, bonusMaxHp: 0, bonusMaxMp: 0, bonusPower: 0 }, 235);
  assert.equal(multi.levelsGained, 2);
  assert.equal(multi.entry.level, 3);
  assert.equal(multi.entry.xp, 35);
  assert.equal(multi.entry.bonusMaxHp, 30);
  assert.equal(multi.entry.bonusMaxMp, 20);
  assert.equal(multi.entry.bonusPower, 6);
});

test('grantPartyXp levels up both heroines equally and excludes Luna', () => {
  const baseProgress = createDefaultHeroProgress();
  const res = grantPartyXp(baseProgress, 105);

  assert.equal(res.progress.bunny.level, 2);
  assert.equal(res.progress.bunny.xp, 5);
  assert.equal(res.progress.stella.level, 2);
  assert.equal(res.progress.stella.xp, 5);
  assert.equal(res.levelUps.length, 2);

  assert.equal(templateToHeroId('bunny_civil'), 'bunny');
  assert.equal(templateToHeroId('sailor_moon'), 'bunny');
  assert.equal(templateToHeroId('stella_civil'), 'stella');
  assert.equal(templateToHeroId('stella_winx'), 'stella');
  assert.equal(templateToHeroId('luna'), null);

  const luna = createLunaUnit();
  const syncedLuna = syncUnitWithHeroProgress(luna, res.progress, { restoreFullOnLevelUp: true });
  assert.deepEqual(syncedLuna, luna);
});

test('syncUnitWithHeroProgress restores HP/MP to 100% on level up and hydrates fresh units', () => {
  const baseSailor = createSailorMoonUnit(1, 3);
  const injured = { ...baseSailor, hp: 12, mp: 4, level: 1, xp: 0 };
  const prog = grantPartyXp(createDefaultHeroProgress(), 100).progress;

  const synced = syncUnitWithHeroProgress(injured, prog, {
    restoreFullOnLevelUp: true,
    previousLevel: 1,
  });
  assert.equal(synced.level, 2);
  assert.equal(synced.maxHp, baseSailor.maxHp + 15);
  assert.equal(synced.maxMp, baseSailor.maxMp + 10);
  assert.equal(synced.hp, synced.maxHp);
  assert.equal(synced.mp, synced.maxMp);
  assert.equal(synced.atk, baseSailor.atk + 3);
  assert.equal(synced.mag, baseSailor.mag + 3);

  const freshStella = createFairyStellaUnit(2, 1);
  const hydrated = hydrateFreshHeroFromProgress(freshStella, prog);
  assert.equal(hydrated.level, 2);
  assert.equal(hydrated.maxHp, freshStella.maxHp + 15);
  assert.equal(hydrated.maxMp, freshStella.maxMp + 10);
  assert.equal(hydrated.atk, freshStella.atk + 3);
  assert.equal(hydrated.mag, freshStella.mag + 3);
});

test('normalizeHeroProgress and normalizeSavedGameState support legacy and plaza saves', () => {
  const fallback = normalizeHeroProgress(undefined);
  assert.equal(fallback.bunny.level, 1);
  assert.equal(fallback.bunny.xp, 0);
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
      bunny: { level: 3, xp: 145 },
      stella: { level: 2, xp: 60 },
    },
    units: [createSailorMoonUnit(1, 3)],
    metrics: { turns: 2, damageDealt: 40, skillsCast: 1, enemiesDefeated: 1, coinsEarned: 15 },
  });

  assert.ok(saved);
  assert.equal(saved.isPlazaBattle, true);
  assert.equal(saved.mapId, 'praca_comercial_battle');
  assert.equal(saved.heroProgress?.bunny.level, 3);
  assert.equal(saved.heroProgress?.bunny.xp, 45);
  assert.equal(saved.heroProgress?.bunny.bonusPower, 6);
  assert.equal(saved.heroProgress?.stella.level, 2);
  assert.equal(saved.heroProgress?.stella.xp, 60);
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
