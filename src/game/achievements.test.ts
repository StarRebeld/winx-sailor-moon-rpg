import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACHIEVEMENTS_CATALOG,
  ACHIEVEMENTS_STORAGE_KEY,
  COMBAT_GUIDE_DONE_KEY,
  QUICK_COMBAT_GUIDE_STEPS,
  countDistinctHeroesWithArtifact,
  countUnlockedAchievements,
  evaluateBattleVictoryAchievements,
  isLevel13SupremeSkill,
  loadCombatGuideDone,
  loadUnlockedAchievements,
  saveCombatGuideDone,
  unlockAchievement,
  unlockAchievementPure,
} from './achievements';
import { ALL_GAME_STORAGE_KEYS } from './saveSlots';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
}

test('catalog defines all 6 required trophies with positive coin rewards', () => {
  assert.equal(ACHIEVEMENTS_CATALOG.length, 6);
  const ids = new Set(ACHIEVEMENTS_CATALOG.map((a) => a.id));
  assert.deepEqual(ids, new Set([
    'primeiro_passo_dimensional',
    'cacador_tesouros',
    'mestre_sincronia',
    'estrategista_impecavel',
    'colecionador_arcano',
    'poder_supremo',
  ]));
  for (const ach of ACHIEVEMENTS_CATALOG) {
    assert.ok(ach.rewardCoins > 0, `${ach.id} should grant coins`);
  }
});

test('quick combat guide contains exactly 3 concise steps covering grid, physical vs magic, and +10 MP', () => {
  assert.equal(QUICK_COMBAT_GUIDE_STEPS.length, 3);
  assert.match(QUICK_COMBAT_GUIDE_STEPS[0].body, /azul/i);
  assert.match(QUICK_COMBAT_GUIDE_STEPS[1].title, /Físico vs\. Mágico/i);
  assert.match(QUICK_COMBAT_GUIDE_STEPS[2].title, /\+10 MP/i);

  const store = createMemoryStorage();
  assert.equal(loadCombatGuideDone(store), false);
  saveCombatGuideDone(true, store);
  assert.equal(loadCombatGuideDone(store), true);
});

test('achievement unlock is idempotent and persists via storage', () => {
  const store = createMemoryStorage();
  const first = unlockAchievement('primeiro_passo_dimensional', store);
  assert.equal(first.unlocked, true);
  assert.equal(countUnlockedAchievements(first.nextMap), 1);

  const second = unlockAchievement('primeiro_passo_dimensional', store);
  assert.equal(second.unlocked, false);

  const loaded = loadUnlockedAchievements(store);
  assert.ok(loaded.primeiro_passo_dimensional);

  const pureRepeat = unlockAchievementPure(loaded, 'primeiro_passo_dimensional');
  assert.equal(pureRepeat.unlocked, false);
});

test('automatic victory, artifact count, and Lv.13 supreme skill evaluators work accurately', () => {
  assert.deepEqual(
    evaluateBattleVictoryAchievements({ isArenaMission: false, allAlliesAlive: false }),
    ['primeiro_passo_dimensional']
  );
  assert.deepEqual(
    evaluateBattleVictoryAchievements({ isArenaMission: true, allAlliesAlive: true }),
    ['primeiro_passo_dimensional', 'mestre_sincronia', 'estrategista_impecavel']
  );

  assert.equal(
    countDistinctHeroesWithArtifact({
      bunny: 'cristal_mana',
      ami: 'botas_aladas_magix',
      stella: 'anel_solar_solaria',
      bloom: 'amuleto_guardiao',
    }),
    4
  );

  assert.equal(isLevel13SupremeSkill({ isSupreme: true, unlockLevel: 13 }), true);
  assert.equal(isLevel13SupremeSkill({ isSupreme: true, unlockLevel: 10 }), false);
  assert.equal(isLevel13SupremeSkill({ isSupreme: false, unlockLevel: 13 }), false);
  assert.equal(isLevel13SupremeSkill(null), false);
});

test('saveSlots snapshot includes achievements and combat guide keys', () => {
  assert.ok(ALL_GAME_STORAGE_KEYS.includes(ACHIEVEMENTS_STORAGE_KEY));
  assert.ok(ALL_GAME_STORAGE_KEYS.includes(COMBAT_GUIDE_DONE_KEY));
});
