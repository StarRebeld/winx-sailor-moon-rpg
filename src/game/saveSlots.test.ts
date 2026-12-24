import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTIFACTS_EQUIPPED_KEY, ARTIFACTS_OWNED_KEY } from './artifacts';
import { CHAPTER6_COMPLETED_KEY, OVERWORLD_DEFEATED_BOSSES_KEY } from './chapter6';
import { COINS_STORAGE_KEY, INVENTORY_STORAGE_KEY } from './economy';
import { OVERWORLD_CHEST_STORAGE_KEY, OVERWORLD_LAST_MAP_STORAGE_KEY } from './overworldData';
import { OVERWORLD_PROGRESS_STORAGE_KEY, OVERWORLD_SQUAD_STORAGE_KEY } from './overworldTacticalSystem';
import {
  ALL_SAVE_SLOT_IDS,
  computeAverageTeamLevel,
  deleteSaveSlot,
  loadFromSaveSlot,
  loadSaveSlots,
  resolveChapterLabelForSave,
  resolveLeaderPortraitTemplateId,
  writeSaveSlot,
} from './saveSlots';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('auto-save and 3 manual slots persist metadata and restore full state', () => {
  const store = createMemoryStorage();
  store.setItem(COINS_STORAGE_KEY, '420');
  store.setItem(INVENTORY_STORAGE_KEY, JSON.stringify([{ id: 'pocao_vida', quantity: 3 }]));
  store.setItem(ARTIFACTS_OWNED_KEY, JSON.stringify({ cristal_mana: 1, anel_solar_solaria: 1 }));
  store.setItem(ARTIFACTS_EQUIPPED_KEY, JSON.stringify({ bunny: 'cristal_mana' }));
  store.setItem(OVERWORLD_CHEST_STORAGE_KEY, JSON.stringify(['dormitorio_winx_chest']));
  store.setItem(OVERWORLD_DEFEATED_BOSSES_KEY, JSON.stringify(['ch5_boss_nephrite']));
  store.setItem(CHAPTER6_COMPLETED_KEY, 'true');
  store.setItem(OVERWORLD_LAST_MAP_STORAGE_KEY, 'patio_alfea');
  store.setItem(OVERWORLD_SQUAD_STORAGE_KEY, JSON.stringify(['bunny', 'bloom', 'stella', 'ami']));
  const progress = {
    bunny: { level: 7, xp: 40, bonusMaxHp: 20, bonusMaxMp: 10, bonusPower: 4, bonusDef: 2, bonusRes: 2, bonusSpd: 1 },
    bloom: { level: 9, xp: 10, bonusMaxHp: 40, bonusMaxMp: 20, bonusPower: 8, bonusDef: 4, bonusRes: 4, bonusSpd: 2 },
  } as Parameters<typeof computeAverageTeamLevel>[0];
  store.setItem(OVERWORLD_PROGRESS_STORAGE_KEY, JSON.stringify(progress));

  const auto = writeSaveSlot(
    'auto',
    {
      leaderId: 'bloom',
      mapId: 'patio_alfea',
      progress,
      coins: 420,
      lightKeysCount: 2,
      chapter5Completed: true,
      chapter6Completed: true,
      chapter7Completed: false,
      triggerReason: 'Troca de Mapa',
    },
    store
  );
  assert.equal(auto.isAuto, true);
  assert.equal(auto.avgLevel, 8);
  assert.equal(auto.coins, 420);
  assert.equal(auto.chapterLabel, 'Cap. 7 · Torre Nebulosa');

  for (const id of ['slot_1', 'slot_2', 'slot_3'] as const) {
    writeSaveSlot(
      id,
      {
        leaderId: 'bunny',
        mapId: 'loja_magix',
        progress,
        coins: 420,
        lightKeysCount: 2,
        chapter5Completed: true,
        chapter6Completed: true,
        chapter7Completed: false,
        triggerReason: 'Manual',
      },
      store
    );
  }

  const allSlots = loadSaveSlots(store);
  for (const id of ALL_SAVE_SLOT_IDS) {
    assert.ok(allSlots[id], `Slot ${id} should exist`);
  }

  // Mutate state completely after saving
  store.setItem(COINS_STORAGE_KEY, '0');
  store.setItem(ARTIFACTS_EQUIPPED_KEY, JSON.stringify({}));
  store.removeItem(OVERWORLD_CHEST_STORAGE_KEY);
  store.removeItem(CHAPTER6_COMPLETED_KEY);

  // Restore from Auto-Save
  const loaded = loadFromSaveSlot('auto', store);
  assert.ok(loaded);
  assert.equal(store.getItem(COINS_STORAGE_KEY), '420');
  assert.equal(store.getItem(ARTIFACTS_EQUIPPED_KEY), JSON.stringify({ bunny: 'cristal_mana' }));
  assert.equal(store.getItem(OVERWORLD_CHEST_STORAGE_KEY), JSON.stringify(['dormitorio_winx_chest']));
  assert.equal(store.getItem(CHAPTER6_COMPLETED_KEY), 'true');

  // Delete a manual slot
  const afterDel = deleteSaveSlot('slot_2', store);
  assert.equal(afterDel.slot_2, undefined);
  assert.ok(afterDel.slot_1);
  assert.ok(afterDel.slot_3);
});

test('portrait and chapter helpers resolve correctly', () => {
  assert.equal(resolveLeaderPortraitTemplateId('bunny'), 'sailor_moon');
  assert.equal(resolveLeaderPortraitTemplateId('stella'), 'fairy_stella');
  assert.equal(resolveLeaderPortraitTemplateId('mirta'), 'mirta');
  assert.equal(
    resolveChapterLabelForSave({
      chapter5Completed: true,
      chapter6Completed: true,
      chapter7Completed: true,
    }),
    'Cap. 8 · Ofensiva de Kunzite'
  );
  assert.equal(
    resolveChapterLabelForSave({
      chapter5Completed: true,
      chapter6Completed: true,
      chapter7Completed: true,
      chapter8Completed: true,
    }),
    'Cap. 8 Concluído'
  );
});
