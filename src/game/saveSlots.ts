import {
  RED_FOUNTAIN_STAGE_KEY,
  SPECIALISTS_UNLOCKED_KEY,
} from './alfeaSpecialists';
import { SAVE_STORAGE_KEY, SETTINGS_STORAGE_KEY } from './appHelpers';
import { ACHIEVEMENTS_STORAGE_KEY, COMBAT_GUIDE_DONE_KEY } from './achievements';
import { ARTIFACTS_EQUIPPED_KEY, ARTIFACTS_OWNED_KEY } from './artifacts';
import { CH4_S1_DONE_KEY, CH4_S1_SAVE_KEY } from './ch4BattleState';
import { CHAPTER5_COMPLETED_KEY, CHAPTER5_STAGE_KEY } from './chapter5';
import {
  CLOUD_TOWER_GATE_OPENED_KEY,
  CHAPTER6_COMPLETED_KEY,
  CHAPTER6_STAGE_KEY,
  FARAGONDA_KEY_STORAGE_KEY,
  OVERWORLD_DEFEATED_BOSSES_KEY,
  TUXEDO_UNLOCKED_KEY,
} from './chapter6';
import {
  CHAPTER7_COMPLETED_KEY,
  CHAPTER7_STAGE_KEY,
  MIRTA_UNLOCKED_KEY,
} from './chapter7';
import { CHAPTER8_COMPLETED_KEY, CHAPTER8_STAGE_KEY } from './chapter8';
import { CH4_BASEMENT_DONE_KEY } from './crownBasement';
import { COINS_STORAGE_KEY, INVENTORY_STORAGE_KEY } from './economy';
import { CH4_HIKAWA_DONE_KEY, OVERWORLD_UNLOCKED_KEY } from './hikawaTemple';
import {
  OVERWORLD_CHEST_STORAGE_KEY,
  OVERWORLD_LAST_MAP_STORAGE_KEY,
  OVERWORLD_LEADER_STORAGE_KEY,
  OVERWORLD_MAPS,
  type OverworldLeaderId,
  type OverworldMapId,
} from './overworldData';
import {
  OVERWORLD_PROGRESS_STORAGE_KEY,
  OVERWORLD_SQUAD_STORAGE_KEY,
  type OverworldProgressMap,
} from './overworldTacticalSystem';

export const SAVE_SLOTS_STORAGE_KEY = 'winx_sailor_save_slots_v1';

export type SaveSlotId = 'auto' | 'slot_1' | 'slot_2' | 'slot_3';

export const ALL_SAVE_SLOT_IDS: readonly SaveSlotId[] = [
  'auto',
  'slot_1',
  'slot_2',
  'slot_3',
] as const;

export const MANUAL_SAVE_SLOT_IDS: readonly Exclude<SaveSlotId, 'auto'>[] = [
  'slot_1',
  'slot_2',
  'slot_3',
] as const;

export const ALL_GAME_STORAGE_KEYS: readonly string[] = [
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  COINS_STORAGE_KEY,
  INVENTORY_STORAGE_KEY,
  OVERWORLD_CHEST_STORAGE_KEY,
  OVERWORLD_LEADER_STORAGE_KEY,
  OVERWORLD_LAST_MAP_STORAGE_KEY,
  OVERWORLD_PROGRESS_STORAGE_KEY,
  OVERWORLD_SQUAD_STORAGE_KEY,
  SPECIALISTS_UNLOCKED_KEY,
  RED_FOUNTAIN_STAGE_KEY,
  CHAPTER5_STAGE_KEY,
  CHAPTER5_COMPLETED_KEY,
  CHAPTER6_STAGE_KEY,
  CHAPTER6_COMPLETED_KEY,
  TUXEDO_UNLOCKED_KEY,
  FARAGONDA_KEY_STORAGE_KEY,
  CLOUD_TOWER_GATE_OPENED_KEY,
  OVERWORLD_DEFEATED_BOSSES_KEY,
  CHAPTER7_STAGE_KEY,
  CHAPTER7_COMPLETED_KEY,
  CHAPTER8_STAGE_KEY,
  CHAPTER8_COMPLETED_KEY,
  MIRTA_UNLOCKED_KEY,
  CH4_HIKAWA_DONE_KEY,
  OVERWORLD_UNLOCKED_KEY,
  CH4_S1_DONE_KEY,
  CH4_S1_SAVE_KEY,
  CH4_BASEMENT_DONE_KEY,
  ARTIFACTS_OWNED_KEY,
  ARTIFACTS_EQUIPPED_KEY,
  ACHIEVEMENTS_STORAGE_KEY,
  COMBAT_GUIDE_DONE_KEY,
] as const;

export interface SaveSlotData {
  id: SaveSlotId;
  label: string;
  isAuto: boolean;
  savedAt: number;
  leaderId: OverworldLeaderId;
  mapId: OverworldMapId;
  mapName: string;
  chapterLabel: string;
  avgLevel: number;
  coins: number;
  lightKeysCount: number;
  triggerReason?: string;
  payload: Record<string, string | null>;
}

export type SaveSlotsRecord = Partial<Record<SaveSlotId, SaveSlotData>>;

export interface WriteSaveSlotInput {
  leaderId: OverworldLeaderId;
  mapId: OverworldMapId;
  progress: OverworldProgressMap;
  coins: number;
  lightKeysCount: number;
  chapter5Completed: boolean;
  chapter6Completed: boolean;
  chapter7Completed: boolean;
  triggerReason?: string;
}

const SLOT_LABELS: Record<SaveSlotId, string> = {
  auto: 'Auto-Save',
  slot_1: 'Slot 1',
  slot_2: 'Slot 2',
  slot_3: 'Slot 3',
};

export function resolveLeaderPortraitTemplateId(leaderId: OverworldLeaderId | string): string {
  switch (leaderId) {
    case 'bunny':
      return 'sailor_moon';
    case 'ami':
      return 'sailor_mercury';
    case 'rei':
      return 'sailor_mars';
    case 'makoto':
      return 'sailor_jupiter';
    case 'minako':
      return 'sailor_v';
    case 'bloom':
      return 'bloom_winx';
    case 'stella':
      return 'fairy_stella';
    case 'flora':
      return 'flora_winx';
    case 'tecna':
      return 'tecna_winx';
    case 'musa':
      return 'musa_winx';
    case 'sky':
    case 'brandon':
    case 'timmy':
    case 'riven':
    case 'tuxedo_mask':
    case 'mirta':
      return leaderId;
    default:
      return 'sailor_moon';
  }
}

export function resolveChapterLabelForSave(input: {
  chapter5Completed: boolean;
  chapter6Completed: boolean;
  chapter7Completed: boolean;
  chapter8Completed?: boolean;
}): string {
  if (input.chapter8Completed) return 'Cap. 8 Concluído';
  if (input.chapter7Completed) return 'Cap. 8 · Ofensiva de Kunzite';
  if (input.chapter6Completed) return 'Cap. 7 · Torre Nebulosa';
  if (input.chapter5Completed) return 'Cap. 6 · Parque de Tóquio';
  return 'Cap. 5 · Dimensão Mágica';
}

export function computeAverageTeamLevel(progress: OverworldProgressMap): number {
  const levels = Object.values(progress)
    .map((entry) => entry?.level)
    .filter((lvl): lvl is number => typeof lvl === 'number' && Number.isFinite(lvl) && lvl > 0);
  if (levels.length === 0) return 5;
  const sum = levels.reduce((acc, lvl) => acc + lvl, 0);
  return Math.max(1, Math.round((sum / levels.length) * 10) / 10);
}

export function captureAllGameStorage(
  storage: Pick<Storage, 'getItem'> = localStorage
): Record<string, string | null> {
  const snapshot: Record<string, string | null> = {};
  for (const key of ALL_GAME_STORAGE_KEYS) {
    try {
      snapshot[key] = storage.getItem(key);
    } catch {
      snapshot[key] = null;
    }
  }
  return snapshot;
}

export function restoreAllGameStorage(
  payload: Record<string, string | null>,
  storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage
): void {
  for (const key of ALL_GAME_STORAGE_KEYS) {
    if (!(key in payload)) continue;
    const val = payload[key];
    try {
      if (val === null || val === undefined) {
        storage.removeItem(key);
      } else {
        storage.setItem(key, val);
      }
    } catch {
      // ignore storage errors
    }
  }
}

export function loadSaveSlots(
  storage: Pick<Storage, 'getItem'> = localStorage
): SaveSlotsRecord {
  try {
    const raw = storage.getItem(SAVE_SLOTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const rec = parsed as Record<string, unknown>;
    const out: SaveSlotsRecord = {};
    for (const id of ALL_SAVE_SLOT_IDS) {
      const candidate = rec[id];
      if (
        candidate &&
        typeof candidate === 'object' &&
        'payload' in candidate &&
        typeof (candidate as SaveSlotData).savedAt === 'number'
      ) {
        out[id] = candidate as SaveSlotData;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function persistSaveSlots(
  slots: SaveSlotsRecord,
  storage: Pick<Storage, 'setItem'> = localStorage
): void {
  try {
    storage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(slots));
  } catch {
    // ignore quota errors
  }
}

export function writeSaveSlot(
  slotId: SaveSlotId,
  input: WriteSaveSlotInput,
  storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage
): SaveSlotData {
  const payload = captureAllGameStorage(storage);
  const mapDef = OVERWORLD_MAPS[input.mapId];
  const entry: SaveSlotData = {
    id: slotId,
    label: SLOT_LABELS[slotId],
    isAuto: slotId === 'auto',
    savedAt: Date.now(),
    leaderId: input.leaderId,
    mapId: input.mapId,
    mapName: mapDef?.name ?? input.mapId,
    chapterLabel: resolveChapterLabelForSave(input),
    avgLevel: computeAverageTeamLevel(input.progress),
    coins: Math.max(0, Math.floor(input.coins)),
    lightKeysCount: Math.max(0, Math.min(3, Math.floor(input.lightKeysCount))),
    triggerReason: input.triggerReason,
    payload,
  };
  const existing = loadSaveSlots(storage);
  persistSaveSlots({ ...existing, [slotId]: entry }, storage);
  return entry;
}

export function deleteSaveSlot(
  slotId: SaveSlotId,
  storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage
): SaveSlotsRecord {
  const existing = loadSaveSlots(storage);
  const next: SaveSlotsRecord = { ...existing };
  delete next[slotId];
  persistSaveSlots(next, storage);
  return next;
}

export function loadFromSaveSlot(
  slotId: SaveSlotId,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage
): SaveSlotData | null {
  const slots = loadSaveSlots(storage);
  const slot = slots[slotId];
  if (!slot) return null;
  restoreAllGameStorage(slot.payload, storage);
  return slot;
}

export function formatSaveTimestamp(ts: number): string {
  try {
    return new Date(ts).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
