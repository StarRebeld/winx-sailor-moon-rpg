import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Home,
  Images,
  Lock,
  Map as MapIcon,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALFEA_SPECIALISTS_ASSETS,
  CH4_SCENE1_ASSETS,
  CHAPTER5_ASSETS,
  CHARACTER_ASSETS,
  HERO_VFX_4X4_GREEN_ASSETS,
  HIKAWA_TEMPLE_ASSETS,
  MAGIX_MONSTERS_ASSETS,
  MAGIX_NPC_ASSETS,
} from '../config/assetRegistry';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedGreenScreenCustomRectFrames,
  getProcessedGreenScreenGridFrames,
  getProcessedGreenScreenPortraitUrl,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  CHAPTER5_ACT1_SCRIPT,
  CHAPTER5_ACT2_SCRIPT,
  CHAPTER5_ACT4_SCRIPT,
  CHAPTER5_SPRITE_RECTS,
  CHAPTER5_TITLE,
  createChapter5BattleUnits,
  loadChapter5Stage,
  saveChapter5Stage,
  type Chapter5DialogueLine,
  type Chapter5Stage,
} from '../game/chapter5';
import {
  MAGIX_SHOP_CATALOG,
  RED_FOUNTAIN_MISSIONS,
  SPECIALIST_ROSTER,
  buyMagixShopItem,
  createRedFountainArenaUnits,
  isSpecialistId,
  loadRedFountainStage,
  loadSpecialistsUnlocked,
  resolveSpecialistCombatFrameIndex,
  saveRedFountainStage,
  saveSpecialistsUnlocked,
  type RedFountainMissionDef,
} from '../game/alfeaSpecialists';
import {
  CROWN_BASEMENT_ASSETS,
  EXPLORE_4X4_CIVIL_ROSTER,
  getExplore4x4FrameIndex,
  resolveExploreDirection,
} from '../game/crownBasement';
import {
  addItemToInventory,
  applyItemToUnit,
  consumeInventoryItem,
  formatActualHealText,
  formatItemEffectLabel,
} from '../game/economy';
import { HIKAWA_GRID_COLS, HIKAWA_GRID_ROWS } from '../game/hikawaTemple';
import {
  OVERWORLD_CHEST_STORAGE_KEY,
  OVERWORLD_HEROES,
  OVERWORLD_LAST_MAP_STORAGE_KEY,
  OVERWORLD_LEADER_STORAGE_KEY,
  OVERWORLD_LOGICAL_H,
  OVERWORLD_LOGICAL_W,
  OVERWORLD_MAPS,
  OVERWORLD_MAP_LIST,
  clampAndSlideMovement,
  computePatrolPosition,
  createOverworldEncounterUnits,
  findNearbyInteractable,
  findTriggeredWarp,
  type OverworldHeroId,
  type OverworldInteractable,
  type OverworldMapId,
  type OverworldMonsterSpawn,
} from '../game/overworldData';
import {
  OVERWORLD_MAX_SQUAD,
  OVERWORLD_SQUAD_STORAGE_KEY,
  buildOverworldHeroUnit,
  computeOverworldEnemyDecision,
  getHeroVfx4x4Meta,
  getOverworldAoeTiles,
  grantOverworldSquadXp,
  isSkillUnlockedForLevel,
  isSpiritOrPossessed,
  loadOverworldProgress,
  overworldTemplateToHeroId,
  saveOverworldProgress,
  type OverworldProgressMap,
  type PlayableSquadId,
} from '../game/overworldTacticalSystem';
import { computeProjectedTurnOrder } from '../game/tacticalCombat';
import { getEffectiveStats } from '../game/tacticalLogic';
import type {
  ActionMode,
  BattlePhase,
  Direction,
  InventoryItem,
  Skill,
  Unit,
} from '../game/types';
import { synthAudio } from '../audio/synthAudio';
import { EconomyIcon } from './EconomyIcon';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { InventoryModal } from './InventoryModal';
import { PortraitAvatar } from './PortraitAvatar';
import { TacticalHud } from './TacticalHud';

const GRID_OFFSET_X = 190;
const GRID_OFFSET_Y = 236;
const TILE_W = 90;
const TILE_H = 56;

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface SpellBurst {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  color: string;
  life: number;
  maxLife: number;
  vfxSkillId?: string;
}

interface LiveMonsterState {
  x: number;
  y: number;
  dir: 'left' | 'right';
  alerted: boolean;
  alertTimer: number;
}

interface OverworldExplorerViewProps {
  bgmEnabled: boolean;
  coins: number;
  inventory: InventoryItem[];
  initialMapId?: OverworldMapId;
  onAddCoins?: (amount: number) => void;
  onCoinsChange?: (nextCoins: number) => void;
  onInventoryChange?: (nextInventory: InventoryItem[]) => void;
  onToggleAudio: () => void;
  onOpenJournal: () => void;
  onOpenGallery: () => void;
  onEnterCrownArcade?: () => void;
  onChapter5Completed?: () => void;
  onExitToTitle: () => void;
}

function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function gridToScreen(gx: number, gy: number): { x: number; y: number } {
  return {
    x: GRID_OFFSET_X + (gx + 0.5) * TILE_W,
    y: GRID_OFFSET_Y + (gy + 0.72) * TILE_H,
  };
}

function screenToGrid(px: number, py: number): { x: number; y: number } | null {
  const gx = Math.floor((px - GRID_OFFSET_X) / TILE_W);
  const gy = Math.floor((py - GRID_OFFSET_Y) / TILE_H);
  if (gx < 0 || gx >= HIKAWA_GRID_COLS || gy < 0 || gy >= HIKAWA_GRID_ROWS) {
    return null;
  }
  return { x: gx, y: gy };
}

function getAoeTiles(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  skill: Skill
): Array<{ x: number; y: number }> {
  return getOverworldAoeTiles(originX, originY, targetX, targetY, skill, HIKAWA_GRID_COLS, HIKAWA_GRID_ROWS);
}

const MINI_CONNECTIONS: Array<[OverworldMapId, OverworldMapId]> = [
  ['templo_hikawa', 'ruas_juuban'],
  ['ruas_juuban', 'parque_portal_tokyo'],
  ['parque_portal_tokyo', 'praca_magix'],
  ['praca_magix', 'patio_alfea'],
  ['praca_magix', 'loja_magix'],
  ['patio_alfea', 'salao_alfea'],
  ['salao_alfea', 'escritorio_faragonda'],
  ['salao_alfea', 'dormitorio_winx'],
  ['salao_alfea', 'sala_pocoes_alfea'],
  ['praca_magix', 'fonte_rubra'],
  ['fonte_rubra', 'interior_fonte_rubra'],
  ['praca_magix', 'floresta_negra'],
  ['floresta_negra', 'torre_nebulosa'],
];

export const OverworldExplorerView: React.FC<OverworldExplorerViewProps> = ({
  bgmEnabled,
  coins,
  inventory,
  initialMapId,
  onAddCoins,
  onCoinsChange,
  onInventoryChange,
  onToggleAudio,
  onOpenJournal,
  onOpenGallery,
  onEnterCrownArcade,
  onChapter5Completed,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCacheRef = useRef<Map<OverworldMapId, HTMLImageElement>>(new Map());
  const keysRef = useRef<Set<string>>(new Set());
  const floatsRef = useRef<FloatingText[]>([]);
  const burstsRef = useRef<SpellBurst[]>([]);
  const warpCooldownRef = useRef<number>(0);
  const battleGraceRef = useRef<number>(0);
  const enemyTurnRunningRef = useRef(false);

  const [assetTick, setAssetTick] = useState(0);
  const [mapId, setMapId] = useState<OverworldMapId>(() => {
    if (initialMapId) return initialMapId;
    try {
      const saved = localStorage.getItem(OVERWORLD_LAST_MAP_STORAGE_KEY) as OverworldMapId | null;
      if (saved && saved in OVERWORLD_MAPS) return saved;
    } catch {
      // ignore
    }
    return 'ruas_juuban';
  });

  const [leaderId, setLeaderId] = useState<OverworldHeroId>(() => {
    try {
      const saved = localStorage.getItem(OVERWORLD_LEADER_STORAGE_KEY) as OverworldHeroId | null;
      if (saved && OVERWORLD_HEROES.some((h) => h.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'bunny';
  });

  const [openedChests, setOpenedChests] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OVERWORLD_CHEST_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const [localCoins, setLocalCoins] = useState(coins);
  useEffect(() => setLocalCoins(coins), [coins]);
  const [localInventory, setLocalInventory] = useState<InventoryItem[]>(inventory);
  const localInventoryRef = useRef<InventoryItem[]>(inventory);
  useEffect(() => {
    setLocalInventory(inventory);
    localInventoryRef.current = inventory;
  }, [inventory]);

  const [showLeaderPicker, setShowLeaderPicker] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [fadeAlpha, setFadeAlpha] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [activeDialog, setActiveDialog] = useState<OverworldInteractable | null>(null);
  const [nearbyInteract, setNearbyInteract] = useState<OverworldInteractable | null>(null);
  const [defeatedMonsterIds, setDefeatedMonsterIds] = useState<string[]>([]);
  const [partyHpPct, setPartyHpPct] = useState(100);
  const [partyMpPct, setPartyMpPct] = useState(100);
  const [specialistsUnlocked, setSpecialistsUnlocked] = useState<boolean>(() =>
    loadSpecialistsUnlocked()
  );
  const [redFountainStage, setRedFountainStage] = useState<number>(() => loadRedFountainStage());
  const [pendingArenaMission, setPendingArenaMission] = useState<RedFountainMissionDef | null>(null);
  const [activeArenaMission, setActiveArenaMission] = useState<RedFountainMissionDef | null>(null);
  const [ch5Stage, setCh5Stage] = useState<Chapter5Stage>(() => loadChapter5Stage());
  const [ch5Cutscene, setCh5Cutscene] = useState<'act1' | 'act2' | 'act4' | null>(null);
  const [ch5DialogIdx, setCh5DialogIdx] = useState(0);
  const [pendingCh5Battle, setPendingCh5Battle] = useState(false);
  const [activeCh5Battle, setActiveCh5Battle] = useState(false);

  // Active 10×6 tactical battle state
  const [activeEncounter, setActiveEncounter] = useState<OverworldMonsterSpawn | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [turnNumber, setTurnNumber] = useState(1);
  const [phase, setPhase] = useState<BattlePhase>('player');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>('move');
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [undoMove, setUndoMove] = useState<{ unitId: string; x: number; y: number } | null>(null);
  const [enemySpeed, setEnemySpeed] = useState<1 | 2>(1);
  const [showDangerZone, setShowDangerZone] = useState(false);

  // Level-5 standardized progression for ALL 10 heroines + 4 Specialists + Pre-battle Squad Select
  const [owProgress, setOwProgress] = useState<OverworldProgressMap>(() => loadOverworldProgress());
  const [squadIds, setSquadIds] = useState<PlayableSquadId[]>(() => {
    const unlocked = loadSpecialistsUnlocked();
    try {
      const raw = localStorage.getItem(OVERWORLD_SQUAD_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw) as unknown;
        if (Array.isArray(arr)) {
          const valid = arr.filter((x): x is PlayableSquadId => {
            if (typeof x !== 'string') return false;
            if (OVERWORLD_HEROES.some((h) => h.id === x)) return true;
            return unlocked && isSpecialistId(x);
          });
          if (valid.length >= 1) return valid.slice(0, OVERWORLD_MAX_SQUAD);
        }
      }
    } catch {
      // ignore
    }
    return ['bunny', 'bloom', 'rei', 'musa'];
  });
  const [pendingEncounter, setPendingEncounter] = useState<OverworldMonsterSpawn | null>(null);
  const monsterStatesRef = useRef<Map<string, LiveMonsterState>>(new Map());
  const pendingEncounterRef = useRef<OverworldMonsterSpawn | null>(null);
  pendingEncounterRef.current = pendingEncounter;
  const pendingArenaRef = useRef<RedFountainMissionDef | null>(null);
  pendingArenaRef.current = pendingArenaMission;
  const activeArenaRef = useRef<RedFountainMissionDef | null>(null);
  activeArenaRef.current = activeArenaMission;
  const ch5CutsceneRef = useRef<'act1' | 'act2' | 'act4' | null>(null);
  ch5CutsceneRef.current = ch5Cutscene;
  const pendingCh5Ref = useRef(false);
  pendingCh5Ref.current = pendingCh5Battle;
  const activeCh5Ref = useRef(false);
  activeCh5Ref.current = activeCh5Battle;
  const owProgressRef = useRef(owProgress);
  owProgressRef.current = owProgress;
  const squadIdsRef = useRef(squadIds);
  squadIdsRef.current = squadIds;

  const playerRef = useRef<{ x: number; y: number; dir: Direction; moving: boolean }>({
    x: OVERWORLD_MAPS[mapId].defaultSpawn.x,
    y: OVERWORLD_MAPS[mapId].defaultSpawn.y,
    dir: OVERWORLD_MAPS[mapId].defaultSpawn.dir,
    moving: false,
  });

  // Refs for 60fps render loop
  const mapIdRef = useRef(mapId);
  mapIdRef.current = mapId;
  const leaderIdRef = useRef(leaderId);
  leaderIdRef.current = leaderId;
  const openedChestsRef = useRef(openedChests);
  openedChestsRef.current = openedChests;
  const defeatedRef = useRef(defeatedMonsterIds);
  defeatedRef.current = defeatedMonsterIds;
  const activeDialogRef = useRef(activeDialog);
  activeDialogRef.current = activeDialog;
  const showShopModalRef = useRef(showShopModal);
  showShopModalRef.current = showShopModal;
  const encounterRef = useRef(activeEncounter);
  encounterRef.current = activeEncounter;
  const unitsRef = useRef(units);
  unitsRef.current = units;
  const selectedIdRef = useRef(selectedUnitId);
  selectedIdRef.current = selectedUnitId;
  const actionModeRef = useRef(actionMode);
  actionModeRef.current = actionMode;
  const activeSkillRef = useRef(activeSkill);
  activeSkillRef.current = activeSkill;
  const hoverTileRef = useRef(hoverTile);
  hoverTileRef.current = hoverTile;
  const dangerRef = useRef(showDangerZone);
  dangerRef.current = showDangerZone;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const showLeaderRef = useRef(showLeaderPicker);
  showLeaderRef.current = showLeaderPicker;
  const showMiniMapRef = useRef(showMiniMap);
  showMiniMapRef.current = showMiniMap;
  const showShopRef = useRef(showShopModal);
  showShopRef.current = showShopModal;
  const showInventoryRef = useRef(showInventoryModal);
  showInventoryRef.current = showInventoryModal;

  const activeMap = OVERWORLD_MAPS[mapId];
  const activeLeader = OVERWORLD_HEROES.find((h) => h.id === leaderId) ?? OVERWORLD_HEROES[0];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const grantCoins = useCallback(
    (amount: number) => {
      setLocalCoins((c) => c + amount);
      onAddCoins?.(amount);
    },
    [onAddCoins]
  );

  // Preload ALL 8 official 16:9 maps + ALL sprite sheets once
  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));

    for (const def of OVERWORLD_MAP_LIST) {
      const img = new Image();
      img.src = def.bgUrl;
      img.onload = () => {
        bgCacheRef.current.set(def.id, img);
        setAssetTick((t) => t + 1);
      };
    }

    for (const entry of EXPLORE_4X4_CIVIL_ROSTER) {
      getProcessedGreenScreenGridFrames(entry.cacheKey, entry.sheetUrl, 4, 4);
    }
    getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
    getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4);
    getProcessedGreenScreenGridFrames('hikawa_heroes', HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('hikawa_bosses', HIKAWA_TEMPLE_ASSETS.bossesSheetUrl, 2, 4, true);
    getProcessedGreenScreenGridFrames('hero_vfx_mars_4x4', HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('hero_vfx_musa_4x4', HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('alfea_staff', ALFEA_SPECIALISTS_ASSETS.alfeaStaffSheetUrl, 2, 4, true);
    getProcessedGreenScreenGridFrames('specialists', ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl, 4, 3, true);
    getProcessedGreenScreenGridFrames('specialists_combat_4x4', ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url, 4, 4, false, true);
    getProcessedGreenScreenGridFrames('magix_npcs', MAGIX_NPC_ASSETS.magixNpcsSheetUrl, 2, 2, true);
    getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true);
    getProcessedGreenScreenCustomRectFrames('chapter5_sheet', CHAPTER5_ASSETS.sheetUrl, CHAPTER5_SPRITE_RECTS, true);
    getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_flora_winx_battle', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_sailor_v_battle', CH4_SCENE1_ASSETS.sailorVBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);

    for (const tid of ['sailor_moon', 'sailor_mercury', 'sailor_jupiter', 'stella_winx', 'tecna_winx']) {
      const slot = CHARACTER_ASSETS[tid];
      if (slot?.spriteBundle) getProcessedCharacterAssets(tid, slot.spriteBundle);
    }

    synthAudio.setBgmMode('crown_arcade');
    return unsub;
  }, []);

  const warpToMap = useCallback(
    (targetMap: OverworldMapId, spawnX: number, spawnY: number, spawnDir: Direction) => {
      if (warpCooldownRef.current > performance.now()) return;
      warpCooldownRef.current = performance.now() + 550;
      keysRef.current.clear();
      setActiveDialog(null);
      setNearbyInteract(null);
      setFadeAlpha(1);
      synthAudio.playSfx('move');

      window.setTimeout(() => {
        playerRef.current = { x: spawnX, y: spawnY, dir: spawnDir, moving: false };
        // Respawn all patrolling monsters whenever switching maps
        setDefeatedMonsterIds([]);
        monsterStatesRef.current.clear();
        setMapId(targetMap);
        try {
          localStorage.setItem(OVERWORLD_LAST_MAP_STORAGE_KEY, targetMap);
        } catch {
          // ignore
        }
        battleGraceRef.current = performance.now() + 1000;
        const targetDef = OVERWORLD_MAPS[targetMap];
        synthAudio.setBgmMode(
          targetDef.ambient === 'dark_forest' || targetDef.ambient === 'cloud_tower'
            ? 'battle'
            : 'crown_arcade'
        );
        setFadeAlpha(0);
      }, 170);
    },
    []
  );

  const triggerInteractable = useCallback(
    (it: OverworldInteractable) => {
      keysRef.current.clear();
      if (it.kind === 'rest') {
        setPartyHpPct(100);
        setPartyMpPct(100);
        synthAudio.playSfx('heal');
        showToast('HP e MP restaurados em 100%!');
      } else if (it.kind === 'shop') {
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setShowShopModal(true);
        synthAudio.playSfx('select');
        return;
      } else if (it.kind === 'red_fountain_mission') {
        const curStage = loadRedFountainStage();
        setRedFountainStage(curStage);
        synthAudio.playSfx('select');
        if (curStage < 3) {
          const mission = RED_FOUNTAIN_MISSIONS[curStage];
          setActiveDialog({
            ...it,
            speakerName: `${mission.speaker} · ${mission.title}`,
            text: `${mission.briefing} (Recompensa: +${mission.rewardCoins} moedas)`,
          });
        } else {
          setActiveDialog({
            ...it,
            speakerName: 'Sky · Arena da Fonte Rubra',
            text: 'Os 4 Especialistas (Sky, Brandon, Timmy e Riven) já estão desbloqueados e prontos para lutar ao seu lado na Seleção de Equipe! Deseja repetir o treino final na arena?',
          });
        }
        return;
      } else if (it.kind === 'ch5_act1_ring') {
        keysRef.current.clear();
        setActiveDialog(null);
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setCh5DialogIdx(0);
        setCh5Cutscene('act1');
        synthAudio.playSfx('cutin');
        return;
      } else if (it.kind === 'ch5_ambush') {
        keysRef.current.clear();
        setActiveDialog(null);
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setCh5DialogIdx(0);
        setCh5Cutscene('act2');
        synthAudio.playSfx('cutin');
        return;
      } else if (it.kind === 'chest') {
        if (openedChestsRef.current.includes(it.id)) {
          setActiveDialog({
            ...it,
            text: 'Este baú já foi aberto. O brilho mágico das moedas ainda ecoa no ar.',
          });
          synthAudio.playSfx('select');
          return;
        }
        const next = [...openedChestsRef.current, it.id];
        setOpenedChests(next);
        try {
          localStorage.setItem(OVERWORLD_CHEST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        const coinsReward = it.chestCoins ?? 120;
        if (coinsReward > 0) {
          grantCoins(coinsReward);
        }
        const rewardParts: string[] = [];
        if (coinsReward > 0) {
          rewardParts.push(`+${coinsReward} moedas`);
        }
        if (it.chestItems && it.chestItems.length > 0) {
          let nextInv = localInventoryRef.current;
          for (const chestItem of it.chestItems) {
            const { quantity, ...itemDef } = chestItem;
            const qty = Math.max(1, quantity);
            nextInv = addItemToInventory(nextInv, itemDef, qty);
            rewardParts.push(`+${qty}× ${chestItem.name}`);
          }
          localInventoryRef.current = nextInv;
          setLocalInventory(nextInv);
          onInventoryChange?.(nextInv);
        }
        if (rewardParts.length > 0) {
          showToast(`Baú aberto: ${rewardParts.join(' · ')}`);
        }
        synthAudio.playSfx('victory');
      } else if (it.kind === 'training') {
        grantCoins(20);
        synthAudio.playSfx('pair');
      } else if (it.kind === 'seal') {
        synthAudio.playSfx('guard_shield');
      } else {
        synthAudio.playSfx('select');
      }
      setActiveDialog(it);
    },
    [grantCoins, onInventoryChange, showToast]
  );

  const openSquadSelectForEncounter = useCallback((monster: OverworldMonsterSpawn) => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setPendingArenaMission(null);
    synthAudio.playSfx('cutin');
    setPendingEncounter(monster);
  }, []);

  const openSquadSelectForArena = useCallback((mission: RedFountainMissionDef) => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setPendingEncounter(null);
    synthAudio.playSfx('cutin');
    setPendingArenaMission(mission);
  }, []);

  const startEncounter = useCallback(
    (monster: OverworldMonsterSpawn, chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      synthAudio.setBgmMode('battle');

      const prog = owProgressRef.current;
      const allies = chosenSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, idx % 2 === 0 ? 1 : 2, Math.min(5, idx + (chosenSquad.length <= 4 ? 1 : 0)), prog)
      );
      const freshUnits = createOverworldEncounterUnits(monster.encounterTier, allies);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('move');
      setActiveSkill(null);
      setUndoMove(null);
      setActiveEncounter(monster);
      showToast(`Batalha Iniciada! ${monster.label}`);
    },
    [showToast]
  );

  const startArenaMission = useCallback(
    (mission: RedFountainMissionDef, chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(mission);
      synthAudio.setBgmMode('battle');

      const prog = owProgressRef.current;
      const allies = chosenSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, idx % 2 === 0 ? 1 : 2, Math.min(5, idx + (chosenSquad.length <= 4 ? 1 : 0)), prog)
      );
      const freshUnits = createRedFountainArenaUnits(mission, allies);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('move');
      setActiveSkill(null);
      setUndoMove(null);
      setActiveEncounter({
        id: mission.id,
        kind: 'dark_specter',
        label: mission.title,
        encounterTier: 'park',
        baseX: 640,
        baseY: 410,
        patrolRadiusX: 0,
        patrolRadiusY: 0,
        speed: 0,
        phaseOffset: 0,
      });
      showToast(`Arena da Fonte Rubra: ${mission.title}`);
    },
    [showToast]
  );

  const openSquadSelectForCh5 = useCallback(() => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setPendingEncounter(null);
    setPendingArenaMission(null);
    setCh5Cutscene(null);
    saveChapter5Stage(2);
    setCh5Stage((prev) => (prev < 2 ? 2 : prev));
    synthAudio.playSfx('cutin');
    setPendingCh5Battle(true);
  }, []);

  const startChapter5Battle = useCallback(
    (chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      setPendingCh5Battle(false);
      setActiveCh5Battle(true);
      setMapId('patio_alfea');
      synthAudio.setBgmMode('battle');

      const prog = owProgressRef.current;
      const limitedSquad = chosenSquad.slice(0, 4);
      const allies = limitedSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, 1, Math.min(5, idx + 1), prog)
      );
      const freshUnits = createChapter5BattleUnits(allies);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('move');
      setActiveSkill(null);
      setUndoMove(null);
      setActiveEncounter({
        id: 'ch5_battle_nephrite',
        kind: 'dark_specter',
        label: 'Cap. 5 — Nephrite (Semente Implantada)',
        encounterTier: 'cloud_tower',
        baseX: 640,
        baseY: 430,
        patrolRadiusX: 0,
        patrolRadiusY: 0,
        speed: 0,
        phaseOffset: 0,
      });
      showToast('Batalha do Capítulo 5! Tuxedo Mask se juntou como Aliado Convidado!');
    },
    [showToast]
  );

  const handleBuyFromMagixShop = useCallback(
    (itemId: string) => {
      const res = buyMagixShopItem(localCoins, localInventory, itemId);
      if (!res.ok || !res.item) {
        synthAudio.playSfx('hit');
        showToast('Moedas insuficientes!');
        return;
      }
      setLocalCoins(res.coins);
      onCoinsChange?.(res.coins);
      setLocalInventory(res.inventory);
      onInventoryChange?.(res.inventory);
      synthAudio.playSfx('victory');
      showToast(`Comprou ${res.item.name}!`);
    },
    [localCoins, localInventory, onCoinsChange, onInventoryChange, showToast]
  );

  const inventoryAllies = useMemo(() => {
    if (activeEncounter) {
      return units.filter((u) => u.faction === 'ally');
    }
    return squadIds.map((hid) => {
      const base = buildOverworldHeroUnit(hid, 0, 0, owProgress, 'bag');
      return {
        ...base,
        hp: Math.max(1, Math.round((base.maxHp * partyHpPct) / 100)),
        mp: Math.max(0, Math.round((base.maxMp * partyMpPct) / 100)),
      };
    });
  }, [activeEncounter, owProgress, partyHpPct, partyMpPct, squadIds, units]);

  const handleUseOverworldItem = useCallback(
    (itemId: string, allyId: string) => {
      const item = localInventory.find((it) => it.id === itemId && it.quantity > 0);
      if (!item) return;
      const nextInv = consumeInventoryItem(localInventory, itemId);
      setLocalInventory(nextInv);
      onInventoryChange?.(nextInv);
      synthAudio.playSfx('heal');

      if (activeEncounter) {
        const target = unitsRef.current.find((u) => u.id === allyId && u.faction === 'ally' && u.hp > 0);
        if (!target) return;
        const applied = applyItemToUnit(target, item);
        setUnits((prev) => prev.map((u) => (u.id === target.id ? applied.unit : u)));
        const tp = gridToScreen(target.x, target.y);
        const label = formatActualHealText(applied.healedHp, applied.healedMp, applied.purifiedCount);
        floatsRef.current.push({
          x: tp.x,
          y: tp.y - 54,
          text: label,
          color: '#4ADE80',
          life: 0,
          maxLife: 1.05,
        });
        showToast(`${item.name} em ${target.name}: ${label}`);
      } else {
        const nextHpPct = item.healHp > 0 ? Math.min(100, partyHpPct + Math.round((item.healHp / 100) * 55)) : partyHpPct;
        const nextMpPct = (item.healMp ?? 0) > 0 ? Math.min(100, partyMpPct + Math.round(((item.healMp ?? 0) / 80) * 55)) : partyMpPct;
        setPartyHpPct(nextHpPct);
        setPartyMpPct(nextMpPct);
        showToast(`${item.name} usado! HP ${nextHpPct}% · MP ${nextMpPct}%`);
      }
    },
    [activeEncounter, localInventory, onInventoryChange, partyHpPct, partyMpPct, showToast]
  );

  const inventoryBadgeCount = useMemo(
    () => localInventory.reduce((sum, it) => sum + Math.max(0, it.quantity), 0),
    [localInventory]
  );

  // Keyboard controls for exploration + interact
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (showInventoryRef.current) {
          setShowInventoryModal(false);
          return;
        }
        if (showShopRef.current) {
          setShowShopModal(false);
          return;
        }
        if (activeDialogRef.current) {
          setActiveDialog(null);
          return;
        }
        if (showMiniMapRef.current) {
          setShowMiniMap(false);
          return;
        }
        if (showLeaderRef.current) {
          setShowLeaderPicker(false);
          return;
        }
      }
      if (encounterRef.current || showShopRef.current || showInventoryRef.current || ch5CutsceneRef.current) return;
      if (k === 'e' || k === ' ' || k === 'enter') {
        if (activeDialogRef.current) {
          e.preventDefault();
          setActiveDialog(null);
          return;
        }
        const map = OVERWORLD_MAPS[mapIdRef.current];
        const near = findNearbyInteractable(map, playerRef.current.x, playerRef.current.y);
        if (near) {
          e.preventDefault();
          triggerInteractable(near);
        }
        return;
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        keysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerInteractable]);

  // ===== TACTICAL 10×6 BATTLE ACTIONS =====
  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId && u.hp > 0) ?? null,
    [units, selectedUnitId]
  );

  const turnOrderEntries = useMemo(
    () =>
      computeProjectedTurnOrder(
        units.filter((u) => u.hp > 0),
        phase === 'enemy' ? 'enemy' : 'player',
        6
      ),
    [units, phase]
  );

  const pushFloat = useCallback((x: number, y: number, text: string, color: string) => {
    floatsRef.current.push({ x, y, text, color, life: 0, maxLife: 1.05 });
  }, []);

  const checkBattleEnd = useCallback(
    (nextUnits: Unit[]) => {
      const aliveEnemies = nextUnits.filter((u) => u.faction === 'enemy' && u.hp > 0);
      const aliveAllies = nextUnits.filter((u) => u.faction === 'ally' && u.hp > 0);
      if (aliveEnemies.length === 0) {
        const enc = encounterRef.current;
        const arenaMission = activeArenaRef.current;
        const isCh5 = activeCh5Ref.current;
        const reward = isCh5
          ? 180
          : arenaMission
          ? arenaMission.rewardCoins
          : enc?.encounterTier === 'cloud_tower'
          ? 140
          : enc?.encounterTier === 'forest_boss'
          ? 120
          : enc?.encounterTier === 'forest'
          ? 80
          : 50;
        grantCoins(reward);
        if (enc && !arenaMission && !isCh5) {
          setDefeatedMonsterIds((prev) => (prev.includes(enc.id) ? prev : [...prev, enc.id]));
        }
        const defeatedEnemies = nextUnits.filter((u) => u.faction === 'enemy');
        const activeHeroIds = nextUnits
          .filter((u) => u.faction === 'ally' && u.templateId !== 'tuxedo_mask')
          .map((u) => overworldTemplateToHeroId(u.templateId))
          .filter((id): id is PlayableSquadId => id !== null);
        const xpRes = grantOverworldSquadXp(owProgressRef.current, activeHeroIds, defeatedEnemies);
        setOwProgress(xpRes.progress);
        saveOverworldProgress(xpRes.progress);

        const totalHp = aliveAllies.reduce((s, u) => s + u.hp, 0);
        const totalMaxHp = Math.max(1, aliveAllies.reduce((s, u) => s + u.maxHp, 0));
        const totalMp = aliveAllies.reduce((s, u) => s + u.mp, 0);
        const totalMaxMp = Math.max(1, aliveAllies.reduce((s, u) => s + u.maxMp, 0));
        setPartyHpPct(arenaMission || isCh5 ? 100 : Math.round((totalHp / totalMaxHp) * 100));
        setPartyMpPct(arenaMission || isCh5 ? 100 : Math.round((totalMp / totalMaxMp) * 100));
        battleGraceRef.current = performance.now() + 1800;
        synthAudio.playSfx('victory');
        setActiveEncounter(null);
        setActiveArenaMission(null);
        setActiveCh5Battle(false);

        if (isCh5) {
          saveChapter5Stage(3);
          setCh5Stage(3);
          onChapter5Completed?.();
          setCh5DialogIdx(0);
          setCh5Cutscene('act4');
          showToast(`Vitória no Capítulo 5! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
          return true;
        }

        if (arenaMission) {
          const curStage = loadRedFountainStage();
          const nextStage = Math.max(curStage, Math.min(3, arenaMission.stage + 1));
          saveRedFountainStage(nextStage);
          setRedFountainStage(nextStage);
          if (nextStage >= 3 && !specialistsUnlocked) {
            saveSpecialistsUnlocked(true);
            setSpecialistsUnlocked(true);
            showToast(
              `Vitória na Arena! +${reward} 🪙 · Especialistas desbloqueados! Volte a Alfea para o Cap. 5!`
            );
          } else {
            showToast(`Treino concluído! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
          }
          return true;
        }

        if (xpRes.levelUps.length > 0) {
          const unlocked = xpRes.levelUps.flatMap((lu) => lu.unlockedSkills);
          showToast(
            unlocked.length > 0
              ? `Vitória! +${xpRes.xpPerHero} XP · Nova magia: ${unlocked[0]}!`
              : `Vitória! +${xpRes.xpPerHero} XP · Subiu para Nv. ${xpRes.levelUps[0].newLevel}!`
          );
        } else {
          showToast(`Vitória! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
        }
        return true;
      }
      if (aliveAllies.length === 0) {
        const wasArena = Boolean(activeArenaRef.current);
        const wasCh5 = activeCh5Ref.current;
        synthAudio.playSfx('hit');
        setActiveEncounter(null);
        setActiveArenaMission(null);
        setActiveCh5Battle(false);
        setPartyHpPct(100);
        setPartyMpPct(100);
        if (wasArena) {
          showToast('Treino encerrado — sua energia foi restaurada na Fonte Rubra!');
        } else if (wasCh5) {
          playerRef.current = { x: 640, y: 540, dir: 'up', moving: false };
          setMapId('patio_alfea');
          showToast('Nephrite resistiu — recupere suas forças e desafie-o novamente!');
        } else {
          playerRef.current = { x: 640, y: 260, dir: 'down', moving: false };
          setMapId('patio_alfea');
          showToast('Grupo derrotado — retornando a Alfea para descanso!');
        }
        return true;
      }
      return false;
    },
    [grantCoins, onChapter5Completed, showToast, specialistsUnlocked]
  );

  const runEnemyTurn = useCallback(async () => {
    if (enemyTurnRunningRef.current || !encounterRef.current) return;
    enemyTurnRunningRef.current = true;
    setPhase('enemy');
    setUndoMove(null);

    const delayMs = enemySpeed === 2 ? 220 : 420;
    let working = unitsRef.current.map((u) => ({
      ...u,
      statusEffects: u.statusEffects ? u.statusEffects.map((s) => ({ ...s })) : undefined,
    }));

    // Tick Burn DoT on enemies at start of enemy turn
    for (const u of working) {
      if (u.faction === 'enemy' && u.hp > 0 && u.statusEffects?.some((s) => s.id === 'burn')) {
        const burnDmg = Math.max(8, Math.round(u.maxHp * 0.1));
        u.hp = Math.max(0, u.hp - burnDmg);
        const bp = gridToScreen(u.x, u.y);
        pushFloat(bp.x, bp.y - 52, `-${burnDmg} QUEIM`, '#FB923C');
      }
    }
    setUnits(working.map((u) => ({ ...u })));
    if (checkBattleEnd(working)) {
      enemyTurnRunningRef.current = false;
      return;
    }

    const enemyIds = working.filter((u) => u.faction === 'enemy' && u.hp > 0).map((u) => u.id);
    for (const eid of enemyIds) {
      if (!encounterRef.current) break;
      const enemy = working.find((u) => u.id === eid && u.hp > 0);
      if (!enemy) continue;

      const decision = computeOverworldEnemyDecision(enemy, working, HIKAWA_GRID_COLS, HIKAWA_GRID_ROWS);
      if (decision.moveX !== enemy.x || decision.moveY !== enemy.y) {
        enemy.direction = decision.moveX < enemy.x ? 'left' : decision.moveX > enemy.x ? 'right' : enemy.direction;
        enemy.x = decision.moveX;
        enemy.y = decision.moveY;
        enemy.renderX = decision.moveX;
        enemy.renderY = decision.moveY;
        enemy.animState = 'walk';
        enemy.animTimer = 0.45;
        setUnits(working.map((u) => ({ ...u })));
        await new Promise((r) => setTimeout(r, delayMs));
      }

      const tgt = decision.targetId ? working.find((u) => u.id === decision.targetId && u.hp > 0) : null;
      if (tgt) {
        const useSkill = decision.skill;
        const aoeTiles = useSkill
          ? getAoeTiles(enemy.x, enemy.y, tgt.x, tgt.y, useSkill)
          : [{ x: tgt.x, y: tgt.y }];
        const hitAllies = working.filter(
          (u) => u.faction === 'ally' && u.hp > 0 && aoeTiles.some((t) => t.x === u.x && t.y === u.y)
        );
        const effAtk = getEffectiveStats(enemy);
        for (const a of hitAllies) {
          const effDef = getEffectiveStats(a);
          const dmg = Math.max(
            7,
            useSkill
              ? Math.min(24, Math.round(useSkill.power + effAtk.mag * 0.42 - effDef.res * 0.45))
              : Math.round(effAtk.atk * 0.92 - effDef.def * 0.38)
          );
          a.hp = Math.max(0, a.hp - dmg);
          a.hitFlashTimer = 0.24;
          if (useSkill?.statusEffect && a.hp > 0 && useSkill.statusEffect.target === 'target') {
            a.statusEffects = [
              ...(a.statusEffects ?? []).filter((s) => s.id !== useSkill.statusEffect!.id),
              {
                id: useSkill.statusEffect.id,
                label: useSkill.statusEffect.label,
                kind: useSkill.statusEffect.kind,
                turnsRemaining: useSkill.statusEffect.turns,
              },
            ];
            const stp = gridToScreen(a.x, a.y);
            pushFloat(
              stp.x,
              stp.y - 72,
              useSkill.statusEffect.id === 'cursed_constellation' ? '-20% RES/SPD' : useSkill.statusEffect.label,
              '#E879F9'
            );
          }
          const sp = gridToScreen(enemy.x, enemy.y);
          const tp = gridToScreen(a.x, a.y);
          burstsRef.current.push({
            sx: sp.x,
            sy: sp.y - 30,
            tx: tp.x,
            ty: tp.y - 30,
            color: enemy.templateId === 'nephrite' ? '#A855F7' : '#C084FC',
            life: 0,
            maxLife: 0.34,
          });
          pushFloat(tp.x, tp.y - 54, `-${dmg}`, '#FB7185');
        }
        if (useSkill) {
          enemy.mp = Math.max(0, enemy.mp - useSkill.mpCost);
          enemy.animTimer = 0.45;
          enemy.animState = 'cast';
        }
        synthAudio.playSfx('hit');
        setUnits(working.map((u) => ({ ...u })));
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }

    if (!checkBattleEnd(working)) {
      working = working.map((u) => {
        if (u.hp <= 0) return u;
        const tickedStatuses = u.statusEffects
          ?.map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
          .filter((s) => s.turnsRemaining > 0);
        return u.faction === 'ally'
          ? {
              ...u,
              hasMoved: false,
              hasActed: false,
              mp: Math.min(u.maxMp, u.mp + 8),
              statusEffects: tickedStatuses,
            }
          : {
              ...u,
              hasMoved: false,
              hasActed: false,
              statusEffects: tickedStatuses,
            };
      });
      setUnits(working);
      setTurnNumber((n) => n + 1);
      setPhase('player');
      const first = working.find((u) => u.faction === 'ally' && u.hp > 0);
      if (first) setSelectedUnitId(first.id);
      setActionMode('move');
    }
    enemyTurnRunningRef.current = false;
  }, [checkBattleEnd, enemySpeed, pushFloat]);

  const executeSkillOrAttack = useCallback(
    (actor: Unit, targetX: number, targetY: number, skill: Skill | null) => {
      const next = units.map((u) => ({
        ...u,
        statusEffects: u.statusEffects ? u.statusEffects.map((s) => ({ ...s })) : undefined,
      }));
      const liveActor = next.find((u) => u.id === actor.id && u.hp > 0);
      if (!liveActor) return;
      if (skill && (!isSkillUnlockedForLevel(skill, liveActor.level ?? 99) || liveActor.mp < skill.mpCost)) {
        return;
      }

      const sp = gridToScreen(liveActor.x, liveActor.y);
      const aoeTiles = skill
        ? getAoeTiles(liveActor.x, liveActor.y, targetX, targetY, skill)
        : [{ x: targetX, y: targetY }];

      if (skill?.type === 'heal') {
        const tgt = next.find((u) => u.faction === 'ally' && u.hp > 0 && u.x === targetX && u.y === targetY);
        if (!tgt) return;
        if (skill.id === 'musa_harmonia_melody') {
          for (const a of next) {
            if (a.faction === 'ally' && a.hp > 0 && aoeTiles.some((t) => t.x === a.x && t.y === a.y)) {
              a.statusEffects = [
                ...(a.statusEffects ?? []).filter((s) => s.id !== 'melody_harmony'),
                { id: 'melody_harmony', label: 'Harmonia', kind: 'buff', turnsRemaining: 2 },
              ];
              const tp = gridToScreen(a.x, a.y);
              pushFloat(tp.x, tp.y - 54, '+20% ATQ +1 MOV', '#34D399');
            }
          }
          burstsRef.current.push({
            sx: sp.x,
            sy: sp.y - 30,
            tx: sp.x,
            ty: sp.y - 30,
            color: '#34D399',
            life: 0,
            maxLife: getHeroVfx4x4Meta(skill.id)?.duration ?? 0.65,
            vfxSkillId: skill.id,
          });
        } else if (skill.id === 'mars_chama_da_paixao') {
          for (const a of [liveActor, tgt]) {
            a.statusEffects = [
              ...(a.statusEffects ?? []).filter((s) => s.id !== 'passion_crit'),
              { id: 'passion_crit', label: 'Chama da Paixão', kind: 'buff', turnsRemaining: 2 },
            ];
            const tp = gridToScreen(a.x, a.y);
            pushFloat(tp.x, tp.y - 56, '+30% CRÍT +20%', '#FACC15');
          }
          const tp = gridToScreen(tgt.x, tgt.y);
          burstsRef.current.push({
            sx: sp.x,
            sy: sp.y - 30,
            tx: tp.x,
            ty: tp.y - 30,
            color: '#EF4444',
            life: 0,
            maxLife: getHeroVfx4x4Meta(skill.id)?.duration ?? 0.65,
            vfxSkillId: skill.id,
          });
        } else {
          const heal = skill.flatHeal ?? 28;
          tgt.hp = Math.min(tgt.maxHp, tgt.hp + heal);
          const tp = gridToScreen(tgt.x, tgt.y);
          pushFloat(tp.x, tp.y - 52, `+${heal}`, '#4ADE80');
          burstsRef.current.push({
            sx: sp.x,
            sy: sp.y - 30,
            tx: tp.x,
            ty: tp.y - 30,
            color: '#4ADE80',
            life: 0,
            maxLife: 0.36,
          });
        }
        synthAudio.playSfx('heal');
      } else {
        const hitEnemies = next.filter(
          (u) => u.faction === 'enemy' && u.hp > 0 && aoeTiles.some((tile) => tile.x === u.x && tile.y === u.y)
        );
        if (hitEnemies.length === 0) return;

        const vfxMeta = getHeroVfx4x4Meta(skill?.id);
        const effActor = getEffectiveStats(liveActor);
        const hasPassion = Boolean(liveActor.statusEffects?.some((s) => s.id === 'passion_crit'));

        if (vfxMeta && skill) {
          const tCenter = gridToScreen(targetX, targetY);
          burstsRef.current.push({
            sx: sp.x,
            sy: sp.y - 30,
            tx: tCenter.x,
            ty: tCenter.y - 30,
            color: vfxMeta.glowColor,
            life: 0,
            maxLife: vfxMeta.duration,
            vfxSkillId: skill.id,
          });
        }

        for (const tgt of hitEnemies) {
          const effTgt = getEffectiveStats(tgt);
          let resUsed = effTgt.res;
          if (skill?.id === 'mars_mandalas_ardentes') {
            resUsed = Math.round(resUsed * 0.8);
          }
          let dmg = Math.max(
            12,
            skill
              ? Math.round(skill.power + effActor.mag * 0.72 - resUsed * 0.42)
              : Math.round(effActor.atk + 10 - effTgt.def * 0.35)
          );
          if (skill?.bonusVsDarkPct && isSpiritOrPossessed(tgt)) {
            dmg = Math.round(dmg * (1 + skill.bonusVsDarkPct / 100));
          }
          if (hasPassion && (!skill || skill.iconKey === 'flame' || skill.iconKey === 'sun')) {
            dmg = Math.round(dmg * 1.2);
          }
          const baseCrit = hasPassion ? 0.42 : 0.12;
          const isCrit = Math.random() < Math.min(0.95, baseCrit + (skill?.critBonusPct ?? 0) / 100);
          if (isCrit) dmg = Math.round(dmg * 1.35);

          tgt.hp = Math.max(0, tgt.hp - dmg);
          tgt.hitFlashTimer = 0.25;

          const tp = gridToScreen(tgt.x, tgt.y);
          // Tuxedo Mask's Rosa Carmesim interrupts enemy buffs/charging
          if (skill?.id === 'tuxedo_rosa_carmesim' && tgt.hp > 0) {
            const hadBuff = Boolean(tgt.statusEffects?.some((s) => s.kind === 'buff'));
            tgt.statusEffects = (tgt.statusEffects ?? []).filter((s) => s.kind !== 'buff');
            if (hadBuff) {
              pushFloat(tp.x, tp.y - 74, 'INTERROMPIDO!', '#FB7185');
            }
          }
          if (skill?.statusEffect && tgt.hp > 0) {
            tgt.statusEffects = [
              ...(tgt.statusEffects ?? []).filter((s) => s.id !== skill.statusEffect!.id),
              {
                id: skill.statusEffect.id,
                label: skill.statusEffect.label,
                kind: skill.statusEffect.kind,
                turnsRemaining: skill.statusEffect.turns,
              },
            ];
            if (skill.statusEffect.id === 'def_down_20') {
              pushFloat(tp.x, tp.y - 74, '-20% DEF', '#FDBA74');
            }
          }
          // Tuxedo Mask's Golpe da Bengala knocks enemy back 1 tile if free
          if (skill?.knockbackTiles && tgt.hp > 0) {
            const dx = Math.sign(tgt.x - liveActor.x);
            const dy = dx === 0 ? Math.sign(tgt.y - liveActor.y) : 0;
            const nx = tgt.x + (dx || 1) * skill.knockbackTiles;
            const ny = tgt.y + dy * skill.knockbackTiles;
            if (
              nx >= 0 &&
              nx < HIKAWA_GRID_COLS &&
              ny >= 0 &&
              ny < HIKAWA_GRID_ROWS &&
              !next.some((other) => other.hp > 0 && other.x === nx && other.y === ny)
            ) {
              tgt.x = nx;
              tgt.y = ny;
              tgt.renderX = nx;
              tgt.renderY = ny;
              pushFloat(tp.x, tp.y - 90, 'EMPURRÃO!', '#FACC15');
            }
          }
          pushFloat(
            tp.x,
            tp.y - 56,
            isCrit ? `CRÍT -${dmg}!` : `-${dmg}`,
            isCrit || skill?.isSupreme ? '#FACC15' : '#FDE68A'
          );
          if (!vfxMeta) {
            const burstColor =
              skill?.id === 'tuxedo_rosa_carmesim'
                ? '#F43F5E'
                : skill?.id === 'tuxedo_la_smoking_bomber'
                ? '#FACC15'
                : liveActor.templateId === 'sailor_mars'
                ? '#FB923C'
                : '#F472B6';
            burstsRef.current.push({
              sx: sp.x,
              sy: sp.y - 30,
              tx: tp.x,
              ty: tp.y - 30,
              color: burstColor,
              life: 0,
              maxLife: skill?.isSupreme ? 0.55 : 0.38,
            });
          }
        }
        if (skill?.mpRestoreAllies) {
          for (const a of next) {
            if (a.faction === 'ally' && a.hp > 0) {
              a.mp = Math.min(a.maxMp, a.mp + skill.mpRestoreAllies);
              const ap = gridToScreen(a.x, a.y);
              pushFloat(ap.x, ap.y - 44, `+${skill.mpRestoreAllies} MP`, '#22D3EE');
            }
          }
        }
        synthAudio.playSfx(skill?.isSupreme ? 'victory' : 'hit');
      }

      if (skill) liveActor.mp = Math.max(0, liveActor.mp - skill.mpCost);
      liveActor.hasActed = true;
      liveActor.hasMoved = true;
      liveActor.animTimer = 0.45;
      liveActor.animState = skill ? 'cast' : 'melee';
      setUnits(next);
      setUndoMove(null);
      setActiveSkill(null);
      setActionMode('move');

      if (!checkBattleEnd(next)) {
        const nextReady = next.find((u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed);
        if (nextReady) {
          setSelectedUnitId(nextReady.id);
        } else {
          window.setTimeout(() => void runEnemyTurn(), 320);
        }
      }
    },
    [checkBattleEnd, pushFloat, runEnemyTurn, units]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!encounterRef.current || phase !== 'player') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * OVERWORLD_LOGICAL_W;
      const py = ((e.clientY - rect.top) / rect.height) * OVERWORLD_LOGICAL_H;
      const cell = screenToGrid(px, py);
      if (!cell) return;

      const clickedAlly = units.find(
        (u) => u.faction === 'ally' && u.hp > 0 && u.x === cell.x && u.y === cell.y
      );
      if (actionMode === 'skill' && activeSkill?.type === 'heal' && selectedUnit && clickedAlly) {
        if (manhattan(selectedUnit.x, selectedUnit.y, cell.x, cell.y) <= activeSkill.maxRange) {
          executeSkillOrAttack(selectedUnit, cell.x, cell.y, activeSkill);
          return;
        }
      }
      if (clickedAlly && (actionMode === 'move' || !selectedUnit || clickedAlly.id !== selectedUnit.id)) {
        if (actionMode !== 'skill') {
          setSelectedUnitId(clickedAlly.id);
          setActionMode(!clickedAlly.hasMoved ? 'move' : 'melee');
          setActiveSkill(null);
          return;
        }
      }
      if (!selectedUnit || selectedUnit.hasActed) return;
      const dist = manhattan(selectedUnit.x, selectedUnit.y, cell.x, cell.y);
      if (actionMode === 'skill' && activeSkill) {
        if (dist >= activeSkill.minRange && dist <= activeSkill.maxRange) {
          executeSkillOrAttack(selectedUnit, cell.x, cell.y, activeSkill);
        }
        return;
      }
      if (actionMode === 'melee' && dist <= 2) {
        executeSkillOrAttack(selectedUnit, cell.x, cell.y, null);
        return;
      }
      if (
        actionMode === 'move' &&
        !selectedUnit.hasMoved &&
        dist > 0 &&
        dist <= selectedUnit.mov &&
        !units.some((u) => u.hp > 0 && u.x === cell.x && u.y === cell.y)
      ) {
        setUndoMove({ unitId: selectedUnit.id, x: selectedUnit.x, y: selectedUnit.y });
        setUnits((prev) =>
          prev.map((u) =>
            u.id === selectedUnit.id
              ? {
                  ...u,
                  x: cell.x,
                  y: cell.y,
                  renderX: cell.x,
                  renderY: cell.y,
                  hasMoved: true,
                  animState: 'walk',
                  animTimer: 0.45,
                  direction: cell.x < u.x ? 'left' : cell.x > u.x ? 'right' : u.direction,
                }
              : u
          )
        );
        synthAudio.playSfx('move');
        setActionMode('melee');
      }
    },
    [actionMode, activeSkill, executeSkillOrAttack, phase, selectedUnit, units]
  );

  const handleCanvasMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!encounterRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * OVERWORLD_LOGICAL_W;
    const py = ((e.clientY - rect.top) / rect.height) * OVERWORLD_LOGICAL_H;
    setHoverTile(screenToGrid(px, py));
  }, []);

  // ===== MAIN 60FPS CANVAS LOOP =====
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const curMapId = mapIdRef.current;
      const map = OVERWORLD_MAPS[curMapId];
      const bgImg = bgCacheRef.current.get(curMapId);

      ctx.clearRect(0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bgImg, 0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
      } else {
        ctx.fillStyle = '#090D24';
        ctx.fillRect(0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
      }

      const cb1 = getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
      const cb2 = getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4);
      const hikawaHeroes = getProcessedGreenScreenGridFrames('hikawa_heroes', HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, 4, 4, true);
      const hikawaBosses = getProcessedGreenScreenGridFrames('hikawa_bosses', HIKAWA_TEMPLE_ASSETS.bossesSheetUrl, 2, 4, true);
      const alfeaStaffFrames = getProcessedGreenScreenGridFrames('alfea_staff', ALFEA_SPECIALISTS_ASSETS.alfeaStaffSheetUrl, 2, 4, true);
      const specialistsFrames = getProcessedGreenScreenGridFrames('specialists', ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl, 4, 3, true);
      const specialistsCombatFrames = getProcessedGreenScreenGridFrames('specialists_combat_4x4', ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url, 4, 4, false, true);
      const magixNpcFrames = getProcessedGreenScreenGridFrames('magix_npcs', MAGIX_NPC_ASSETS.magixNpcsSheetUrl, 2, 2, true);
      const magixMonsterFrames = getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true);
      const chapter5Frames = getProcessedGreenScreenCustomRectFrames('chapter5_sheet', CHAPTER5_ASSETS.sheetUrl, CHAPTER5_SPRITE_RECTS, true);
      const bloomWinxFrames = getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
      const floraWinxFrames = getProcessedCh4GridFrames('ch4_flora_winx_battle', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3);
      const sailorVFrames = getProcessedCh4GridFrames('ch4_sailor_v_battle', CH4_SCENE1_ASSETS.sailorVBattleUrl, 3, 3);
      const specterFrames = getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);

      const drawSpriteAt = (
        frame: HTMLCanvasElement | null | undefined,
        x: number,
        y: number,
        targetH: number,
        flipX = false,
        glow?: string,
        bobY = 0
      ) => {
        if (!frame) return;
        ctx.save();
        ctx.fillStyle = glow ?? 'rgba(2, 6, 23, 0.48)';
        ctx.beginPath();
        ctx.ellipse(x, y + 1, targetH * 0.27, targetH * 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
        const aspect = frame.width / Math.max(1, frame.height);
        const dh = targetH;
        const dw = dh * aspect;
        ctx.translate(x, y + bobY);
        if (flipX) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        if (glow) {
          ctx.shadowColor = glow;
          ctx.shadowBlur = 14;
        }
        ctx.drawImage(frame, -dw / 2, -dh, dw, dh);
        ctx.restore();
      };

      if (!encounterRef.current) {
        // ===== EXPLORAÇÃO LIVRE =====
        // Ambient fireflies / sparkles
        if (map.ambient === 'dark_forest' || map.ambient === 'park_portal') {
          for (let i = 0; i < 16; i++) {
            const fx = (i * 113 + t * (14 + (i % 4) * 5)) % OVERWORLD_LOGICAL_W;
            const fy = 120 + ((i * 71 + Math.sin(t * 2 + i) * 35) % 480);
            ctx.fillStyle =
              map.ambient === 'dark_forest'
                ? 'rgba(103, 232, 249, 0.55)'
                : 'rgba(196, 181, 253, 0.6)';
            ctx.fillRect(fx, fy, 3, 3);
          }
        }

        // Shimmering purple arcane barrier sealing Cloud Tower main gates
        if (map.sealedBarrier) {
          const sb = map.sealedBarrier;
          const pulse = 0.5 + 0.35 * Math.sin(t * 4.5);
          ctx.save();
          const grad = ctx.createLinearGradient(sb.x, sb.y, sb.x, sb.y + sb.h);
          grad.addColorStop(0, `rgba(192, 132, 252, ${pulse * 0.65})`);
          grad.addColorStop(0.5, `rgba(126, 34, 206, ${pulse * 0.45})`);
          grad.addColorStop(1, `rgba(192, 132, 252, ${pulse * 0.7})`);
          ctx.fillStyle = grad;
          ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
          ctx.strokeStyle = `rgba(233, 213, 255, ${0.7 + pulse * 0.3})`;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sb.x, sb.y, sb.w, sb.h);
          // Rune lattice lines
          for (let rx = sb.x + 22; rx < sb.x + sb.w; rx += 26) {
            ctx.beginPath();
            ctx.moveTo(rx, sb.y);
            ctx.lineTo(rx, sb.y + sb.h);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Subtle glowing exit / warp indicators
        for (const w of map.warps) {
          const cx = w.x + w.w / 2;
          const cy = w.y + w.h / 2;
          const bob = Math.sin(t * 4.5) * 4;
          ctx.save();
          if (w.indicator === 'portal') {
            ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 10, 44 + Math.sin(t * 4) * 5, 16, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 10;
            const arrow =
              w.indicator === 'up'
                ? '▲'
                : w.indicator === 'down'
                ? '▼'
                : w.indicator === 'left'
                ? '◀'
                : '▶';
            ctx.font = 'bold 20px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const ox = w.indicator === 'left' ? -bob : w.indicator === 'right' ? bob : 0;
            const oy = w.indicator === 'up' ? -bob : w.indicator === 'down' ? bob : 0;
            ctx.fillText(arrow, cx + ox, cy + oy);
          }
          ctx.shadowBlur = 0;
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.fillStyle = 'rgba(11, 15, 38, 0.85)';
          const tw = ctx.measureText(w.label).width + 12;
          ctx.fillRect(cx - tw / 2, cy - 34, tw, 17);
          ctx.fillStyle = w.indicator === 'portal' ? '#A5F3FC' : '#FDE68A';
          ctx.fillText(w.label, cx, cy - 25);
          ctx.restore();
        }

        // Subtle sparkle ring on interactable points (chests, rest spots, arena, ship)
        for (const it of map.interactables) {
          if (it.kind === 'chest' && openedChestsRef.current.includes(it.id)) continue;
          const glowColor =
            it.kind === 'chest'
              ? 'rgba(250, 204, 21, 0.85)'
              : it.kind === 'rest'
              ? 'rgba(74, 222, 128, 0.8)'
              : it.kind === 'seal'
              ? 'rgba(192, 132, 252, 0.85)'
              : 'rgba(125, 211, 252, 0.8)';
          ctx.save();
          ctx.strokeStyle = glowColor;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(it.x, it.y, 18 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Update player movement unless modal/dialog open
        const p = playerRef.current;
        const canMove =
          !activeDialogRef.current &&
          !showLeaderRef.current &&
          !showMiniMapRef.current &&
          !showShopRef.current &&
          !showInventoryRef.current &&
          !pendingEncounterRef.current &&
          !pendingArenaRef.current &&
          !pendingCh5Ref.current &&
          !ch5CutsceneRef.current;
        if (canMove) {
          const keys = keysRef.current;
          let vx = 0;
          let vy = 0;
          if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
          if (keys.has('arrowright') || keys.has('d')) vx += 1;
          if (keys.has('arrowup') || keys.has('w')) vy -= 1;
          if (keys.has('arrowdown') || keys.has('s')) vy += 1;
          if (vx !== 0 || vy !== 0) {
            const len = Math.hypot(vx, vy);
            const speed = 225;
            const slid = clampAndSlideMovement(
              map,
              p.x,
              p.y,
              (vx / len) * speed * dt,
              (vy / len) * speed * dt
            );
            p.x = slid.x;
            p.y = slid.y;
            p.dir = resolveExploreDirection(vx, vy, p.dir);
            p.moving = true;
          } else {
            p.moving = false;
          }

          const warp = findTriggeredWarp(map, p.x, p.y);
          if (warp) {
            warpToMap(warp.targetMap, warp.spawnX, warp.spawnY, warp.spawnDir);
          }

          const near = findNearbyInteractable(map, p.x, p.y);
          setNearbyInteract((prev) => (prev?.id === near?.id ? prev : near));
        } else {
          p.moving = false;
        }

        // Build Y-sorted drawables: leader + patrolling monsters
        const drawList: Array<{ y: number; draw: () => void }> = [];

        const hero = OVERWORLD_HEROES.find((h) => h.id === leaderIdRef.current) ?? OVERWORLD_HEROES[0];
        let leaderFrame: HTMLCanvasElement | null | undefined = null;
        let leaderFlip = false;
        const heroSource = hero.source;
        if (heroSource.kind === 'explore4x4') {
          const rosterEntry = EXPLORE_4X4_CIVIL_ROSTER.find((r) => r.cacheKey === heroSource.cacheKey);
          const frames = rosterEntry
            ? getProcessedGreenScreenGridFrames(rosterEntry.cacheKey, rosterEntry.sheetUrl, 4, 4)
            : null;
          const step = p.moving ? 1 + Math.floor(t * 8.5) : 0;
          leaderFrame = frames?.[getExplore4x4FrameIndex(p.dir, step)];
          leaderFlip = false;
        } else {
          const sheet = heroSource.sheet === 1 ? cb1 : cb2;
          const col = p.moving ? heroSource.walkCols[Math.floor(t * 6) % 2] : heroSource.idleCol;
          leaderFrame = sheet?.[heroSource.row * 4 + col];
          leaderFlip = p.dir === 'left';
        }
        const leaderBob = p.moving ? -Math.abs(Math.sin(t * 14)) * 4 : Math.sin(t * 2.5) * 1.2;
        drawList.push({
          y: p.y,
          draw: () => drawSpriteAt(leaderFrame, p.x, p.y, 76, leaderFlip, `${hero.accentColor}88`, leaderBob),
        });

        // NPCs oficiais (Faragonda, Griselda, Especialistas, fadas Winx no dormitório e NPCs de Magix)
        for (const npc of map.npcs ?? []) {
          if (npc.hideWhenLeaderId && npc.hideWhenLeaderId === leaderIdRef.current) {
            continue;
          }
          const isTalking =
            (activeDialogRef.current?.speakerName.toLowerCase().includes(npc.name.toLowerCase()) ?? false) ||
            (showShopModalRef.current && npc.id === 'npc_lojista_magix');
          let npcFrame: HTMLCanvasElement | null | undefined = null;
          let npcFlip = Boolean(npc.flipX);

          if (npc.sheet === 'explore4x4') {
            const rosterEntry = EXPLORE_4X4_CIVIL_ROSTER.find((r) => r.cacheKey === npc.exploreCacheKey);
            const frames = rosterEntry
              ? getProcessedGreenScreenGridFrames(rosterEntry.cacheKey, rosterEntry.sheetUrl, 4, 4)
              : null;
            npcFrame = frames?.[getExplore4x4FrameIndex(npc.facing ?? 'down', 0)];
            npcFlip = false;
          } else if (npc.sheet === 'cb') {
            const sheet = npc.cbSheet === 1 ? cb1 : cb2;
            const col = isTalking ? npc.talkCol : npc.idleCol;
            npcFrame = sheet?.[npc.row * 4 + col];
          } else if (npc.sheet === 'magix_npcs') {
            const col = isTalking ? npc.talkCol : npc.idleCol;
            npcFrame = magixNpcFrames?.[npc.row * 2 + col];
          } else {
            const frames = npc.sheet === 'alfea_staff' ? alfeaStaffFrames : specialistsFrames;
            const cols = npc.sheet === 'alfea_staff' ? 4 : 3;
            const col = isTalking ? npc.talkCol : npc.idleCol;
            npcFrame = frames?.[npc.row * cols + col];
          }

          const npcBob = Math.sin(t * 2.2 + npc.x * 0.01) * 1.4;
          drawList.push({
            y: npc.y,
            draw: () => {
              if (map.id === 'loja_magix' && npc.id === 'npc_lojista_magix') {
                ctx.save();
                ctx.beginPath();
                ctx.rect(npc.x - 100, 0, 200, 218);
                ctx.clip();
                drawSpriteAt(npcFrame, npc.x, npc.y, npc.displayHeight, npcFlip, `${npc.labelColor}66`, npcBob);
                ctx.restore();
              } else {
                drawSpriteAt(npcFrame, npc.x, npc.y, npc.displayHeight, npcFlip, `${npc.labelColor}66`, npcBob);
              }
              ctx.save();
              ctx.font = 'bold 11px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const tw = ctx.measureText(npc.name).width + 12;
              const ny = npc.y - npc.displayHeight - 10;
              ctx.fillStyle = 'rgba(11, 15, 38, 0.86)';
              ctx.fillRect(npc.x - tw / 2, ny - 8, tw, 16);
              ctx.fillStyle = npc.labelColor;
              ctx.fillText(npc.name, npc.x, ny);
              ctx.restore();
            },
          });
        }

        // Patrolling monsters with vision radius, "!" alert badge, active chase AI, and contact Squad Select
        for (const m of map.monsters) {
          if (defeatedRef.current.includes(m.id)) continue;
          const patrolPos = computePatrolPosition(m, t);
          let st = monsterStatesRef.current.get(m.id);
          if (!st) {
            st = { x: patrolPos.x, y: patrolPos.y, dir: patrolPos.dir, alerted: false, alertTimer: 0 };
            monsterStatesRef.current.set(m.id, st);
          }

          const sight = m.sightRadius ?? 195;
          const distToLeader = Math.hypot(p.x - st.x, p.y - st.y);
          if (canMove && now > battleGraceRef.current && distToLeader <= sight) {
            if (!st.alerted) {
              st.alerted = true;
              st.alertTimer = 0.85;
            }
            const dx = p.x - st.x;
            const dy = p.y - st.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            const chaseSpd = m.chaseSpeed ?? 112;
            const slid = clampAndSlideMovement(
              map,
              st.x,
              st.y,
              (dx / d) * chaseSpd * dt,
              (dy / d) * chaseSpd * dt
            );
            st.x = slid.x;
            st.y = slid.y;
            st.dir = dx < 0 ? 'left' : 'right';
          } else {
            st.alerted = false;
            st.x += (patrolPos.x - st.x) * Math.min(1, dt * 4);
            st.y += (patrolPos.y - st.y) * Math.min(1, dt * 4);
            st.dir = patrolPos.dir;
          }
          if (st.alertTimer > 0) st.alertTimer = Math.max(0, st.alertTimer - dt);

          const drawX = st.x;
          const drawY = st.y;
          const drawDir = st.dir;
          const isAlerted = st.alerted;

          let mFrame: HTMLCanvasElement | null | undefined = null;
          let mh = 72;
          if (m.kind === 'dark_specter') {
            mFrame = specterFrames?.[Math.floor(t * 3) % 2];
            mh = 62;
          } else if (m.kind === 'minotauro_magix') {
            mFrame = hikawaBosses?.[1 * 4 + (Math.floor(t * 2.5) % 2)];
            mh = 86;
          } else if (m.kind === 'troll_pantano') {
            mFrame = magixMonsterFrames?.[0 * 4 + (isAlerted ? 2 : Math.floor(t * 2.6) % 2)];
            mh = 86;
          } else if (m.kind === 'gargula_torre') {
            mFrame = magixMonsterFrames?.[1 * 4 + (isAlerted ? 2 : Math.floor(t * 3.0) % 2)];
            mh = 88;
          } else if (m.kind === 'guardiao_pantano') {
            mFrame = magixMonsterFrames?.[2 * 4 + (isAlerted ? 2 : Math.floor(t * 1.8) % 2)];
            mh = 114;
          } else {
            mFrame = hikawaBosses?.[0 * 4 + 0];
            mh = 82;
          }
          const isBossSpawn = m.kind === 'guardiao_pantano';
          drawList.push({
            y: drawY,
            draw: () => {
              // Subtle danger vision ring when leader approaches (or ominous violet ring for boss)
              if (isAlerted || isBossSpawn) {
                ctx.save();
                ctx.strokeStyle = isAlerted
                  ? 'rgba(244, 63, 94, 0.55)'
                  : 'rgba(192, 132, 252, 0.65)';
                ctx.lineWidth = isBossSpawn ? 2.5 : 2;
                ctx.beginPath();
                ctx.ellipse(drawX, drawY, isBossSpawn ? 54 : 44, isBossSpawn ? 18 : 15, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
              drawSpriteAt(
                mFrame,
                drawX,
                drawY,
                mh,
                drawDir === 'left',
                isAlerted
                  ? 'rgba(244, 63, 94, 0.85)'
                  : isBossSpawn
                  ? 'rgba(192, 132, 252, 0.85)'
                  : 'rgba(168, 85, 247, 0.65)',
                Math.sin(t * (isAlerted ? 8 : 4) + m.phaseOffset) * (m.kind === 'gargula_torre' ? 4 : 2)
              );
              if (isBossSpawn && !isAlerted) {
                ctx.save();
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const tag = 'CHEFE · GUARDIÃO';
                const tw = ctx.measureText(tag).width + 12;
                const ty = drawY - mh - 10;
                ctx.fillStyle = 'rgba(29, 10, 54, 0.9)';
                ctx.fillRect(drawX - tw / 2, ty - 8, tw, 16);
                ctx.strokeStyle = '#E879F9';
                ctx.lineWidth = 1;
                ctx.strokeRect(drawX - tw / 2, ty - 8, tw, 16);
                ctx.fillStyle = '#F5D0FE';
                ctx.fillText(tag, drawX, ty);
                ctx.restore();
              }
              if (isAlerted) {
                ctx.save();
                const popY = drawY - mh - 14 - Math.abs(Math.sin(t * 10)) * 5;
                ctx.fillStyle = '#EF4444';
                ctx.beginPath();
                ctx.arc(drawX, popY, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FEF08A';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = '900 16px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('!', drawX, popY + 1);
                ctx.restore();
              }
            },
          });

          // Contact opens pre-battle Squad Select screen!
          if (canMove && now > battleGraceRef.current && Math.hypot(p.x - drawX, p.y - drawY) < 42) {
            openSquadSelectForEncounter(m);
          }
        }

        drawList.sort((a, b) => a.y - b.y);
        for (const item of drawList) item.draw();
      } else {
        // ===== BATALHA TÁTICA 10×6 SOBRE O CENÁRIO ATUAL =====
        if (activeCh5Ref.current) {
          const nightGrad = ctx.createRadialGradient(
            OVERWORLD_LOGICAL_W * 0.5,
            OVERWORLD_LOGICAL_H * 0.22,
            40,
            OVERWORLD_LOGICAL_W * 0.5,
            OVERWORLD_LOGICAL_H * 0.45,
            OVERWORLD_LOGICAL_W * 0.72
          );
          nightGrad.addColorStop(0, 'rgba(139, 92, 246, 0.42)');
          nightGrad.addColorStop(0.45, 'rgba(30, 12, 64, 0.62)');
          nightGrad.addColorStop(1, 'rgba(5, 8, 22, 0.76)');
          ctx.fillStyle = nightGrad;
          ctx.fillRect(0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);

          // Constelação roxa pulsante no céu noturno de Alfea
          const stars: Array<[number, number]> = [
            [180, 92], [320, 62], [470, 118], [590, 74], [720, 122], [865, 58], [1040, 102],
          ];
          ctx.save();
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.42 + Math.sin(t * 2.2) * 0.14})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          stars.forEach(([sx, sy], idx) => (idx === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
          ctx.stroke();
          stars.forEach(([sx, sy], idx) => {
            ctx.fillStyle = idx === 3 ? '#FDE68A' : '#F3E8FF';
            ctx.beginPath();
            ctx.arc(sx, sy, idx === 3 ? 5 : 3.2, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        } else {
          ctx.fillStyle = 'rgba(7, 11, 30, 0.42)';
          ctx.fillRect(0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
        }

        const liveUnits = unitsRef.current;
        const sel = liveUnits.find((u) => u.id === selectedIdRef.current && u.hp > 0) ?? null;
        const mode = actionModeRef.current;
        const sk = activeSkillRef.current;
        const hov = hoverTileRef.current;
        const showDanger = dangerRef.current;

        const aoeSet = new Set<string>();
        if (sel && mode === 'skill' && sk && hov) {
          for (const at of getAoeTiles(sel.x, sel.y, hov.x, hov.y, sk)) aoeSet.add(`${at.x},${at.y}`);
        }

        for (let gy = 0; gy < HIKAWA_GRID_ROWS; gy++) {
          for (let gx = 0; gx < HIKAWA_GRID_COLS; gx++) {
            const tx = GRID_OFFSET_X + gx * TILE_W;
            const ty = GRID_OFFSET_Y + gy * TILE_H;
            ctx.fillStyle = (gx + gy) % 2 === 0 ? 'rgba(226, 232, 240, 0.08)' : 'rgba(15, 23, 42, 0.16)';
            ctx.fillRect(tx, ty, TILE_W, TILE_H);
            ctx.strokeStyle = 'rgba(229, 201, 123, 0.34)';
            ctx.lineWidth = 1;
            ctx.strokeRect(tx + 0.5, ty + 0.5, TILE_W - 1, TILE_H - 1);

            if (
              showDanger &&
              liveUnits.some((u) => u.faction === 'enemy' && u.hp > 0 && manhattan(u.x, u.y, gx, gy) <= u.mov + 1)
            ) {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
              ctx.fillRect(tx + 2, ty + 2, TILE_W - 4, TILE_H - 4);
            }

            if (sel && phaseRef.current === 'player') {
              const dist = manhattan(sel.x, sel.y, gx, gy);
              const occupied = liveUnits.some((u) => u.hp > 0 && u.x === gx && u.y === gy);
              if (mode === 'move' && !sel.hasMoved && dist > 0 && dist <= sel.mov && !occupied) {
                ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
                ctx.fillRect(tx + 3, ty + 3, TILE_W - 6, TILE_H - 6);
                ctx.strokeStyle = '#38BDF8';
                ctx.strokeRect(tx + 3, ty + 3, TILE_W - 6, TILE_H - 6);
              } else if (mode === 'melee' && !sel.hasActed && dist > 0 && dist <= 2) {
                ctx.fillStyle = 'rgba(251, 113, 133, 0.26)';
                ctx.fillRect(tx + 3, ty + 3, TILE_W - 6, TILE_H - 6);
              } else if (mode === 'skill' && sk && dist >= sk.minRange && dist <= sk.maxRange) {
                ctx.fillStyle = sk.type === 'heal' ? 'rgba(74, 222, 128, 0.26)' : 'rgba(249, 115, 22, 0.26)';
                ctx.fillRect(tx + 3, ty + 3, TILE_W - 6, TILE_H - 6);
              }
            }

            if (aoeSet.has(`${gx},${gy}`)) {
              ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
              ctx.fillRect(tx + 2, ty + 2, TILE_W - 4, TILE_H - 4);
            }
            if (hov && hov.x === gx && hov.y === gy) {
              ctx.strokeStyle = '#FACC15';
              ctx.lineWidth = 2.5;
              ctx.strokeRect(tx + 2, ty + 2, TILE_W - 4, TILE_H - 4);
            }
          }
        }

        const alive = liveUnits.filter((u) => u.hp > 0).sort((a, b) => a.y - b.y);
        for (const u of alive) {
          const pos = gridToScreen(u.x, u.y);
          if (u.id === selectedIdRef.current) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y - 1, 30, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          let frame: HTMLCanvasElement | null | undefined = null;
          let flip = false;
          let h = 80;
          if (u.templateId === 'sailor_mars') {
            frame = hikawaHeroes?.[1 * 4 + (u.animTimer > 0 ? 3 : 0)];
            flip = u.direction === 'left';
          } else if (u.templateId === 'musa_winx') {
            frame = hikawaHeroes?.[3 * 4 + (u.animTimer > 0 ? 3 : 0)];
            flip = u.direction === 'left';
          } else if (u.templateId === 'bloom_winx') {
            frame = bloomWinxFrames?.[u.animTimer > 0 ? 5 : 0];
            flip = u.direction === 'left';
          } else if (u.templateId === 'flora_winx') {
            frame = floraWinxFrames?.[u.animTimer > 0 ? 5 : 0];
            flip = u.direction === 'left';
          } else if (u.templateId === 'sailor_v' || u.templateId === 'sailor_venus') {
            frame = sailorVFrames?.[u.animTimer > 0 ? 5 : 0];
            flip = u.direction === 'left';
          } else if (
            u.templateId === 'sailor_moon' ||
            u.templateId === 'sailor_mercury' ||
            u.templateId === 'sailor_jupiter' ||
            u.templateId === 'stella_winx' ||
            u.templateId === 'tecna_winx'
          ) {
            const slot = CHARACTER_ASSETS[u.templateId];
            const proc = slot?.spriteBundle ? getProcessedCharacterAssets(u.templateId, slot.spriteBundle) : null;
            if (proc) {
              const r = resolveCharacterFrame(proc, u.animTimer > 0 ? 'cast' : 'idle', u.direction, t);
              frame = r.canvas;
              flip = r.flipX;
            }
          } else if (u.templateId === 'jadeite') {
            frame = hikawaBosses?.[0 * 4 + (u.animTimer > 0 ? 2 : 0)];
            flip = true;
            h = 94;
          } else if (u.templateId === 'minotauro_magix') {
            frame = hikawaBosses?.[1 * 4 + (u.animTimer > 0 ? 2 : 0)];
            flip = true;
            h = 100;
          } else if (u.templateId === 'troll_pantano') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : Math.floor(t * 2.2) % 2;
            frame = magixMonsterFrames?.[0 * 4 + col];
            flip = u.direction === 'left';
            h = 98;
          } else if (u.templateId === 'gargula_torre') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : Math.floor(t * 2.6) % 2;
            frame = magixMonsterFrames?.[1 * 4 + col];
            flip = u.direction === 'left';
            h = 96;
          } else if (u.templateId === 'guardiao_pantano') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : Math.floor(t * 1.8) % 2;
            frame = magixMonsterFrames?.[2 * 4 + col];
            flip = u.direction === 'left';
            h = 122;
          } else if (u.templateId === 'nephrite') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : Math.floor(t * 2.0) % 2;
            frame = chapter5Frames?.[col];
            flip = u.direction === 'left';
            h = 110;
          } else if (u.templateId === 'tuxedo_mask') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : Math.floor(t * 2.0) % 2;
            frame = chapter5Frames?.[4 + col];
            flip = u.direction === 'left';
            h = 98;
          } else if (u.templateId === 'dark_specter') {
            frame = specterFrames?.[u.animTimer > 0 ? 1 : 0];
            h = 68;
          } else if (isSpecialistId(u.templateId)) {
            const pose =
              u.animTimer > 0
                ? u.animState === 'cast'
                  ? 'skill_cast'
                  : u.animState === 'melee'
                  ? 'attack'
                  : 'run'
                : 'walk';
            const combatIdx = resolveSpecialistCombatFrameIndex(u.templateId, pose);
            const fallbackRow =
              u.templateId === 'sky' ? 0 : u.templateId === 'brandon' ? 1 : u.templateId === 'timmy' ? 2 : 3;
            frame = specialistsCombatFrames?.[combatIdx] ?? specialistsFrames?.[fallbackRow * 3 + (u.animTimer > 0 ? 1 : 0)];
            flip = u.direction === 'left';
            h = pose === 'attack' || pose === 'skill_cast' ? 96 : 90;
          }
          ctx.save();
          if (u.hasActed && u.faction === 'ally') ctx.globalAlpha = 0.65;
          drawSpriteAt(frame, pos.x, pos.y, h, flip, u.hitFlashTimer > 0 ? '#FFFFFF' : undefined, Math.sin(t * 3 + u.x) * 1.5);
          ctx.restore();

          const bw = 58;
          const bx = pos.x - bw / 2;
          const by = pos.y + 3;
          ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
          ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
          ctx.fillStyle = u.faction === 'ally' ? '#4ADE80' : '#F43F5E';
          ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp))), 4);
        }

        // Spell bursts & sliced 4×4 green-screen VFX (Sailor Mars & Musa Magic Winx)
        burstsRef.current = burstsRef.current.filter((b) => {
          b.life += dt;
          if (b.life >= b.maxLife) return false;
          const p = b.life / b.maxLife;
          const vfxMeta = getHeroVfx4x4Meta(b.vfxSkillId);
          if (vfxMeta) {
            const sheet = getProcessedGreenScreenGridFrames(vfxMeta.cacheKey, vfxMeta.url, 4, 4, true);
            const col = Math.min(3, Math.floor(p * 4));
            const frame = sheet?.[vfxMeta.row * 4 + col];
            if (frame) {
              const vx =
                vfxMeta.mode === 'projectile'
                  ? b.sx + (b.tx - b.sx) * p
                  : vfxMeta.mode === 'beam_line'
                  ? (b.sx + b.tx) / 2
                  : b.tx;
              const vy =
                vfxMeta.mode === 'projectile'
                  ? b.sy + (b.ty - b.sy) * p
                  : vfxMeta.mode === 'beam_line'
                  ? (b.sy + b.ty) / 2
                  : b.ty;
              const dw = vfxMeta.size * (vfxMeta.mode === 'beam_line' ? 1.7 : 1);
              const dh = dw * (frame.height / Math.max(1, frame.width));
              ctx.save();
              ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
              ctx.translate(vx, vy);
              if (vfxMeta.mode === 'beam_line') {
                ctx.rotate(Math.atan2(b.ty - b.sy, b.tx - b.sx));
              }
              ctx.drawImage(frame, -dw / 2, -dh / 2, dw, dh);
              ctx.restore();
              return true;
            }
          }
          const cx = b.sx + (b.tx - b.sx) * p;
          const cy = b.sy + (b.ty - b.sy) * p;
          ctx.save();
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 6 * (1 - p);
          ctx.beginPath();
          ctx.moveTo(b.sx, b.sy);
          ctx.lineTo(cx, cy);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx, cy, 10 * (1 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return true;
        });
        floatsRef.current = floatsRef.current.filter((f) => {
          f.life += dt;
          if (f.life >= f.maxLife) return false;
          const p = f.life / f.maxLife;
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.font = 'bold 20px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#020617';
          ctx.fillText(f.text, f.x + 1, f.y - p * 34 + 1);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y - p * 34);
          ctx.restore();
          return true;
        });
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [assetTick, openSquadSelectForEncounter, warpToMap]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050816] select-none">
      <canvas
        ref={canvasRef}
        width={OVERWORLD_LOGICAL_W}
        height={OVERWORLD_LOGICAL_H}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        className={`w-full h-full block object-cover ${activeEncounter ? 'cursor-pointer' : ''}`}
      />

      {/* Smooth map transition fade */}
      <div
        className="pointer-events-none absolute inset-0 z-40 bg-[#050816] transition-opacity duration-200"
        style={{ opacity: fadeAlpha }}
      />

      {/* Top Exploration Bar (hidden during tactical battle so shared TacticalHud owns screen) */}
      {!activeEncounter && (
        <div className="pointer-events-none absolute top-2.5 inset-x-3 z-20 flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto rounded-xl bg-[#0B0F26]/92 border border-[#E5C97B]/55 px-3 py-1.5 shadow-lg">
            <div className="text-[10px] font-black tracking-widest uppercase text-[#FACC15] leading-tight">
              {activeMap.region}
            </div>
            <div className="text-xs sm:text-sm font-black text-white leading-tight">
              {activeMap.name}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] font-bold text-slate-200">
              <span className="text-emerald-300">HP {partyHpPct}%</span>
              <span className="text-sky-300">MP {partyMpPct}%</span>
              <span className="text-amber-300">{localCoins} 🪙</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                synthAudio.playSfx('select');
                setShowInventoryModal(true);
                setShowLeaderPicker(false);
                setShowMiniMap(false);
                setShowShopModal(false);
              }}
              aria-label="Abrir mochila de itens"
              className="relative h-8 px-2.5 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-emerald-300/55 text-emerald-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Backpack className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Mochila</span>
              {inventoryBadgeCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-cyan-400 text-[#0B0F26] text-[10px] font-black leading-tight">
                  {inventoryBadgeCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                synthAudio.playSfx('select');
                setShowMiniMap((v) => !v);
                setShowLeaderPicker(false);
              }}
              className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-cyan-300/50 text-cyan-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mapa</span>
            </button>
            <button
              type="button"
              onClick={onOpenJournal}
              className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-[#E5C97B]/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Diário</span>
            </button>
            <button
              type="button"
              onClick={onOpenGallery}
              className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-purple-300/45 text-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Images className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Galeria</span>
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center cursor-pointer"
            >
              {bgmEnabled ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
            <FullscreenToggleButton
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center cursor-pointer"
              iconClassName="w-4 h-4 text-amber-300 shrink-0"
            />
            <button
              type="button"
              onClick={onExitToTitle}
              aria-label="Voltar ao título"
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/90 hover:bg-[#171E47] border border-slate-500/50 text-slate-100 flex items-center justify-center cursor-pointer"
            >
              <Home className="w-4 h-4 text-slate-200" />
            </button>
          </div>
        </div>
      )}

      {/* Toast notifications */}
      {toast && (
        <div className="pointer-events-none absolute top-18 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-[#0B0F26]/95 border border-[#FACC15] px-4 py-1.5 text-xs sm:text-sm font-black text-amber-200 shadow-2xl">
          {toast}
        </div>
      )}

      {/* Bottom Exploration Controls: Quick 10-Heroine Leader Switcher + Interact + D-pad */}
      {!activeEncounter && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-end justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                synthAudio.playSfx('select');
                setShowLeaderPicker((v) => !v);
                setShowMiniMap(false);
              }}
              className="h-10 px-3.5 rounded-xl bg-[#0B0F26]/94 hover:bg-[#17204A] border-2 border-[#E5C97B] text-amber-100 text-xs sm:text-sm font-black flex items-center gap-2 shadow-xl cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#FACC15]" />
              Líder: {activeLeader.shortName}
            </button>

            {nearbyInteract && !activeDialog && (
              <button
                type="button"
                onClick={() => triggerInteractable(nearbyInteract)}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {nearbyInteract.label} (E)
              </button>
            )}

            {mapId === 'salao_alfea' && ch5Stage === 0 && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  setCh5DialogIdx(0);
                  setCh5Cutscene('act1');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-purple-700 to-amber-500 hover:brightness-110 border border-amber-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                Cap. 5 · Ato 1: Anel de Solária
              </button>
            )}

            {mapId === 'patio_alfea' && ch5Stage < 3 && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  setCh5DialogIdx(0);
                  setCh5Cutscene('act2');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-purple-800 to-rose-600 hover:brightness-110 border border-purple-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
              >
                <Swords className="w-4 h-4 text-rose-200" />
                Cap. 5 · Emboscada de Nephrite
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-[#0B0F26]/90 border border-slate-600/70 px-2.5 py-2 shadow-xl">
            <div className="grid grid-cols-3 gap-1">
              <div />
              <button
                type="button"
                aria-label="Mover para cima"
                onPointerDown={() => keysRef.current.add('arrowup')}
                onPointerUp={() => keysRef.current.delete('arrowup')}
                onPointerLeave={() => keysRef.current.delete('arrowup')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                aria-label="Mover para esquerda"
                onPointerDown={() => keysRef.current.add('arrowleft')}
                onPointerUp={() => keysRef.current.delete('arrowleft')}
                onPointerLeave={() => keysRef.current.delete('arrowleft')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ◀
              </button>
              <button
                type="button"
                aria-label="Mover para baixo"
                onPointerDown={() => keysRef.current.add('arrowdown')}
                onPointerUp={() => keysRef.current.delete('arrowdown')}
                onPointerLeave={() => keysRef.current.delete('arrowdown')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ▼
              </button>
              <button
                type="button"
                aria-label="Mover para direita"
                onPointerDown={() => keysRef.current.add('arrowright')}
                onPointerUp={() => keysRef.current.delete('arrowright')}
                onPointerLeave={() => keysRef.current.delete('arrowright')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ▶
              </button>
            </div>
            <span className="hidden sm:inline text-[11px] text-slate-300 font-semibold pr-1">
              WASD / Setas
            </span>
          </div>
        </div>
      )}

      {/* Quick 10-Heroine Leader Picker Popover */}
      {showLeaderPicker && !activeEncounter && (
        <div className="absolute bottom-16 left-3 z-30 w-[min(420px,92vw)] rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black tracking-wider uppercase text-[#FACC15]">
              Escolher Líder (10 Heroínas)
            </span>
            <button
              type="button"
              onClick={() => setShowLeaderPicker(false)}
              className="text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {OVERWORLD_HEROES.map((h) => {
              const isSelected = h.id === leaderId;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setLeaderId(h.id);
                    try {
                      localStorage.setItem(OVERWORLD_LEADER_STORAGE_KEY, h.id);
                    } catch {
                      // ignore
                    }
                    synthAudio.playSfx('select');
                    setShowLeaderPicker(false);
                    showToast(`Líder: ${h.name}`);
                  }}
                  className={`px-2 py-2 rounded-xl border text-center text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#E5C97B] text-[#0B0F26] border-amber-200'
                      : 'bg-[#17204A] text-slate-100 border-slate-600 hover:border-amber-300/70'
                  }`}
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full mx-auto mb-1"
                    style={{ backgroundColor: h.accentColor }}
                  />
                  {h.shortName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Connected World Mini-Map Overlay */}
      {showMiniMap && !activeEncounter && (
        <div className="absolute inset-0 z-30 bg-[#050816]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[600px] rounded-2xl bg-[#0B0F26]/98 border-2 border-[#E5C97B] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#FACC15] font-black text-sm uppercase tracking-wider">
                <Compass className="w-4 h-4" />
                Mapa Conectado — Tóquio & Magix
              </div>
              <button
                type="button"
                onClick={() => setShowMiniMap(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative h-64 rounded-xl bg-[#070B1E] border border-slate-700 overflow-hidden">
              <svg className="absolute inset-0 w-full h-full">
                {MINI_CONNECTIONS.map(([a, b]) => {
                  const ma = OVERWORLD_MAPS[a].miniPos;
                  const mb = OVERWORLD_MAPS[b].miniPos;
                  return (
                    <line
                      key={`${a}-${b}`}
                      x1={`${ma.x}%`}
                      y1={`${ma.y}%`}
                      x2={`${mb.x}%`}
                      y2={`${mb.y}%`}
                      stroke={a === 'parque_portal_tokyo' ? '#38BDF8' : '#E5C97B'}
                      strokeWidth="2.5"
                      strokeDasharray={a === 'parque_portal_tokyo' ? '5 4' : undefined}
                      opacity="0.7"
                    />
                  );
                })}
              </svg>
              {OVERWORLD_MAP_LIST.map((m) => {
                const isHere = m.id === mapId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setShowMiniMap(false);
                      if (m.id !== mapId) {
                        warpToMap(m.id, m.defaultSpawn.x, m.defaultSpawn.y, m.defaultSpawn.dir);
                      }
                    }}
                    style={{ left: `${m.miniPos.x}%`, top: `${m.miniPos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-[10px] font-black border shadow-lg cursor-pointer whitespace-nowrap ${
                      isHere
                        ? 'bg-[#FACC15] text-[#0B0F26] border-white scale-110'
                        : m.monsters.length > 0
                        ? 'bg-purple-950/95 text-purple-100 border-purple-400 hover:bg-purple-800'
                        : 'bg-[#17204A]/95 text-amber-100 border-[#E5C97B]/60 hover:bg-[#24326E]'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-300 text-center">
              Caminhe pelos portais e saídas ou clique em um local para viagem rápida.
            </p>
          </div>
        </div>
      )}

      {/* Interactable Dialogue Card */}
      {activeDialog && !activeEncounter && (
        <div className="absolute inset-x-4 bottom-20 z-30 flex justify-center">
          <div className="w-full max-w-[600px] rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-4 shadow-2xl space-y-2.5">
            <div className="flex items-start gap-3">
              {activeDialog.id === 'magix_citizen_info' && (() => {
                const portrait = getProcessedGreenScreenPortraitUrl(
                  'magix_npcs',
                  MAGIX_NPC_ASSETS.magixNpcsSheetUrl,
                  2,
                  2,
                  1,
                  1,
                  true
                );
                return portrait ? (
                  <img
                    src={portrait}
                    alt="Cidadã de Magix"
                    className="w-14 h-14 rounded-xl border border-cyan-300/60 bg-[#121A40] object-cover shrink-0 shadow-md"
                  />
                ) : null;
              })()}
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 text-[#FACC15] font-black text-xs uppercase tracking-wider">
                  {activeDialog.kind === 'seal' && <ShieldAlert className="w-4 h-4 text-purple-300" />}
                  {activeDialog.speakerName}
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">{activeDialog.text}</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {activeDialog.kind === 'crown_arcade' && onEnterCrownArcade && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDialog(null);
                    onEnterCrownArcade();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-xs font-black border border-purple-300/60 cursor-pointer"
                >
                  Entrar no Porão Secreto
                </button>
              )}
              {activeDialog.kind === 'crown_arcade' && (
                <button
                  type="button"
                  onClick={() => {
                    setPartyHpPct(100);
                    setPartyMpPct(100);
                    synthAudio.playSfx('heal');
                    setActiveDialog(null);
                    showToast('HP e MP restaurados na base secreta!');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer"
                >
                  Descansar (HP/MP 100%)
                </button>
              )}
              {activeDialog.kind === 'red_fountain_mission' && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = Math.min(2, redFountainStage);
                    openSquadSelectForArena(RED_FOUNTAIN_MISSIONS[idx]);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:brightness-110 text-[#0B0F26] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Swords className="w-3.5 h-3.5" />
                  {redFountainStage < 3
                    ? 'Aceitar Desafio na Arena'
                    : 'Treino Livre (4 Especialistas)'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
                className="px-4 py-1.5 rounded-xl bg-[#E5C97B] hover:brightness-110 text-[#0B0F26] text-xs font-black cursor-pointer"
              >
                {activeDialog.kind === 'red_fountain_mission' ? 'Agora não' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Magix Magic Shop Modal */}
      {showShopModal && !activeEncounter && (
        <div className="absolute inset-0 z-40 bg-[#050816]/82 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-[540px] max-h-[90vh] flex flex-col rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B] p-4 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-700/70">
              <div className="flex items-center gap-2.5">
                {(() => {
                  const shopPortrait = getProcessedGreenScreenPortraitUrl(
                    'magix_npcs',
                    MAGIX_NPC_ASSETS.magixNpcsSheetUrl,
                    2,
                    2,
                    0,
                    1,
                    true
                  );
                  return shopPortrait ? (
                    <img
                      src={shopPortrait}
                      alt="Lojista de Magix"
                      className="w-11 h-11 rounded-xl border border-purple-300/60 bg-[#141A3F] object-cover shrink-0 shadow-md"
                    />
                  ) : (
                    <ShoppingBag className="w-5 h-5 text-[#FACC15]" />
                  );
                })()}
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                    Lojista de Magix · Praça Central
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-amber-100 leading-tight">
                    Loja de Itens Mágicos
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#080C1F] border border-amber-300/60 font-mono-nums text-xs font-extrabold text-amber-200">
                  <EconomyIcon id="coin" className="w-4 h-4" alt="Moedas" />
                  <span>{localCoins}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShopModal(false)}
                  aria-label="Fechar loja"
                  className="w-8 h-8 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-500/50 text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2">
              {MAGIX_SHOP_CATALOG.map((item) => {
                const owned = localInventory.find((it) => it.id === item.id)?.quantity ?? 0;
                const canAfford = localCoins >= item.price;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#111738] border border-purple-400/35 px-3 py-2.5 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#090D24] border border-amber-300/40 flex items-center justify-center shrink-0 p-1">
                      <EconomyIcon id={item.iconKey} className="w-8 h-8" alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0 leading-snug">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-sm font-bold text-amber-100">
                          {item.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-bold text-emerald-200">
                          {formatItemEffectLabel(item)}
                        </span>
                        {owned > 0 && (
                          <span className="text-[11px] font-bold text-cyan-200">
                            (Na mochila: {owned})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-200 mt-0.5">{item.description}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuyFromMagixShop(item.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1 border transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] border-amber-200 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <span>{item.price}</span>
                      <EconomyIcon id="coin" className="w-3.5 h-3.5" alt="Moedas" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-700/70 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowShopModal(false);
                  setShowInventoryModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#1A2250] hover:bg-[#273373] border border-cyan-300/50 text-cyan-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Backpack className="w-3.5 h-3.5" />
                Abrir Mochila ({inventoryBadgeCount})
              </button>
              <button
                type="button"
                onClick={() => setShowShopModal(false)}
                className="px-4 py-1.5 rounded-xl bg-[#1A2250] hover:bg-[#273373] border border-amber-300/45 text-amber-100 text-xs font-bold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Battle Squad Select Modal (10 Heroines + 4 Specialists locked until Red Fountain Arena victory) */}
      {(pendingEncounter || pendingArenaMission || pendingCh5Battle) && !activeEncounter && (
        <div className="absolute inset-0 z-40 bg-[#050816]/85 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-[780px] max-h-[90vh] flex flex-col rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B] p-4 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-700/70">
              <div>
                <div className="text-[11px] font-black uppercase tracking-widest text-rose-300">
                  {pendingCh5Battle
                    ? `${CHAPTER5_TITLE} · Ato 3`
                    : pendingArenaMission
                    ? `Arena da Fonte Rubra · ${pendingArenaMission.title}`
                    : `Encontro: ${pendingEncounter?.label ?? ''}`}
                </div>
                <h3 className="text-base sm:text-lg font-black text-amber-100">
                  Selecione sua Equipe (
                  {pendingCh5Battle
                    ? `${Math.min(squadIds.length, 4)}/4 + Tuxedo Mask`
                    : `${squadIds.length}/${OVERWORLD_MAX_SQUAD}`}
                  )
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  battleGraceRef.current = performance.now() + 1800;
                  setPendingEncounter(null);
                  setPendingArenaMission(null);
                  setPendingCh5Battle(false);
                }}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Recuar
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {pendingCh5Battle && (
                <div className="sm:col-span-2 rounded-xl border-2 border-rose-400/75 bg-gradient-to-r from-[#280D2B]/90 via-[#151236]/95 to-[#2D1A12]/90 p-2.5 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-rose-300 bg-[#090D24] shrink-0">
                    <PortraitAvatar templateId="tuxedo_mask" name="Tuxedo Mask" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-sm font-black text-rose-100">Tuxedo Mask</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/25 border border-rose-300/60 text-rose-100">
                        Aliado Convidado (Cap. 5)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200 mt-0.5">
                      Luta automaticamente ao seu lado contra Nephrite, 1 Troll do Pântano e 2 Espectros Sombrios. Escolha até 4 integrantes (Stella recomendada!).
                    </p>
                  </div>
                </div>
              )}

              {OVERWORLD_HEROES.map((h) => {
                const selected = pendingCh5Battle
                  ? squadIds.slice(0, 4).includes(h.id)
                  : squadIds.includes(h.id);
                const prog = owProgress[h.id];
                const previewUnit = buildOverworldHeroUnit(h.id, 0, 0, owProgress, 'sq');
                const isRecommended = pendingCh5Battle && h.id === 'stella';
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      const maxAllowed = pendingCh5Battle ? 4 : OVERWORLD_MAX_SQUAD;
                      setSquadIds((prev) => {
                        const base = pendingCh5Battle ? prev.slice(0, 4) : prev;
                        let next: PlayableSquadId[];
                        if (base.includes(h.id)) {
                          next = base.length > 1 ? base.filter((id) => id !== h.id) : base;
                        } else if (base.length < maxAllowed) {
                          next = [...base, h.id];
                        } else {
                          showToast(`Máximo de ${maxAllowed} integrantes nesta batalha!`);
                          return prev;
                        }
                        try {
                          localStorage.setItem(OVERWORLD_SQUAD_STORAGE_KEY, JSON.stringify(next));
                        } catch {
                          // ignore
                        }
                        synthAudio.playSfx('select');
                        return next;
                      });
                    }}
                    className={`rounded-xl border-2 p-2.5 text-left transition cursor-pointer ${
                      selected
                        ? 'bg-[#1D2B63] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                        : isRecommended
                        ? 'bg-[#1F1A3F] border-amber-400/70 hover:border-amber-300'
                        : 'bg-[#101634] border-slate-700/70 hover:border-purple-300/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: h.accentColor }}
                        />
                        <span className="text-xs sm:text-sm font-black text-white truncate">
                          {previewUnit.name}
                        </span>
                        {isRecommended && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300/70 text-amber-200 shrink-0">
                            Recomendada
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/50 shrink-0">
                        Nv. {prog.level}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-[11px] font-bold text-slate-200">
                      <span className="text-emerald-300">HP {previewUnit.maxHp}</span>
                      <span className="text-sky-300">MP {previewUnit.maxMp}</span>
                      <span className="text-purple-200">XP {prog.xp}/100</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {previewUnit.skills.slice(0, 4).map((s) => {
                        const ok = isSkillUnlockedForLevel(s, prog.level);
                        return (
                          <span
                            key={s.id}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${
                              ok
                                ? 'bg-purple-900/60 border-purple-400/60 text-purple-100 font-semibold'
                                : 'bg-slate-900/80 border-slate-700 text-slate-400'
                            }`}
                          >
                            {ok ? s.name : `🔒 Nv.${s.unlockLevel}`}
                          </span>
                        );
                      })}
                    </div>
                  </button>
                );
              })}

              {/* Os 4 Especialistas da Fonte Rubra */}
              <div className="sm:col-span-2 pt-2 pb-0.5 flex items-center justify-between border-t border-slate-700/70">
                <span className="text-[11px] font-black uppercase tracking-widest text-sky-300">
                  Especialistas · Fonte Rubra
                </span>
                {!specialistsUnlocked && (
                  <span className="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Em Treino na Fonte Rubra ({redFountainStage}/3)
                  </span>
                )}
              </div>

              {SPECIALIST_ROSTER.map((sp) => {
                const locked = !specialistsUnlocked;
                const selected = !locked && (pendingCh5Battle ? squadIds.slice(0, 4).includes(sp.id) : squadIds.includes(sp.id));
                const prog = owProgress[sp.id];
                const previewUnit = buildOverworldHeroUnit(sp.id, 0, 0, owProgress, 'sq');
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (locked) return;
                      const maxAllowed = pendingCh5Battle ? 4 : OVERWORLD_MAX_SQUAD;
                      setSquadIds((prev) => {
                        const base = pendingCh5Battle ? prev.slice(0, 4) : prev;
                        let next: PlayableSquadId[];
                        if (base.includes(sp.id)) {
                          next = base.length > 1 ? base.filter((id) => id !== sp.id) : base;
                        } else if (base.length < maxAllowed) {
                          next = [...base, sp.id];
                        } else {
                          showToast(`Máximo de ${maxAllowed} integrantes nesta batalha!`);
                          return prev;
                        }
                        try {
                          localStorage.setItem(OVERWORLD_SQUAD_STORAGE_KEY, JSON.stringify(next));
                        } catch {
                          // ignore
                        }
                        synthAudio.playSfx('select');
                        return next;
                      });
                    }}
                    className={`rounded-xl border-2 p-2.5 text-left transition ${
                      locked
                        ? 'bg-[#0C1024]/80 border-slate-700/60 opacity-65 cursor-not-allowed'
                        : selected
                        ? 'bg-[#1D2B63] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.3)] cursor-pointer'
                        : 'bg-[#101634] border-slate-700/70 hover:border-sky-300/60 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: sp.accentColor }}
                        />
                        <span className="text-xs sm:text-sm font-black text-white truncate">
                          {sp.name}
                        </span>
                        <span className="text-[10px] font-semibold text-sky-200/85 truncate hidden sm:inline">
                          {sp.roleTitle}
                        </span>
                      </div>
                      {locked ? (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-amber-300/40 shrink-0 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          Em Treino na Fonte Rubra
                        </span>
                      ) : (
                        <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-200 border border-sky-300/50 shrink-0">
                          Nv. {prog.level}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-[11px] font-bold text-slate-200">
                      <span className="text-emerald-300">HP {previewUnit.maxHp}</span>
                      <span className="text-sky-300">MP {previewUnit.maxMp}</span>
                      <span className="text-purple-200">XP {prog.xp}/100</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {previewUnit.skills.slice(0, 4).map((s) => {
                        const ok = isSkillUnlockedForLevel(s, prog.level);
                        return (
                          <span
                            key={s.id}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${
                              ok
                                ? 'bg-sky-900/55 border-sky-400/55 text-sky-100 font-semibold'
                                : 'bg-slate-900/80 border-slate-700 text-slate-400'
                            }`}
                          >
                            {ok ? s.name : `🔒 Nv.${s.unlockLevel}`}
                          </span>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-700/70 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  if (pendingCh5Battle) {
                    startChapter5Battle(squadIds);
                  } else if (pendingArenaMission) {
                    startArenaMission(pendingArenaMission, squadIds);
                  } else if (pendingEncounter) {
                    startEncounter(pendingEncounter, squadIds);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs sm:text-sm font-black shadow-xl cursor-pointer"
              >
                {pendingCh5Battle
                  ? 'Iniciar Batalha do Cap. 5 ▸'
                  : pendingArenaMission
                  ? 'Iniciar Desafio na Arena ▸'
                  : 'Iniciar Batalha 10×6 ▸'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Capítulo 5 — Cutscenes Dramáticas (Ato 1: Anel de Solária · Ato 2: Emboscada de Nephrite · Ato 4: 7 Cristais Arco-Íris) */}
      {ch5Cutscene && (() => {
        const script: readonly Chapter5DialogueLine[] =
          ch5Cutscene === 'act1'
            ? CHAPTER5_ACT1_SCRIPT
            : ch5Cutscene === 'act2'
            ? CHAPTER5_ACT2_SCRIPT
            : CHAPTER5_ACT4_SCRIPT;
        const line = script[Math.min(ch5DialogIdx, script.length - 1)];
        const isLast = ch5DialogIdx >= script.length - 1;
        const isNightAmbush = ch5Cutscene === 'act2' || ch5Cutscene === 'act4';
        const showNephrite = ch5Cutscene === 'act2' && (line.effect === 'nephrite_appear' || line.speaker === 'Nephrite' || ch5DialogIdx >= 1);
        const showTuxedo = (ch5Cutscene === 'act2' && ch5DialogIdx >= 3) || (ch5Cutscene === 'act4' && ch5DialogIdx >= 2);
        const finishCutscene = () => {
          if (ch5Cutscene === 'act1') {
            saveChapter5Stage(ch5Stage < 1 ? 1 : ch5Stage);
            setCh5Stage((prev) => (prev < 1 ? 1 : prev));
            setCh5Cutscene(null);
            showToast('Ato 1 concluído! Conclua a Arena da Fonte Rubra e volte ao Pátio de Alfea.');
          } else if (ch5Cutscene === 'act2') {
            openSquadSelectForCh5();
          } else {
            setCh5Cutscene(null);
            showToast('Capítulo 5 concluído! Capítulo 6 (7 Cristais Arco-Íris) registrado no Diário!');
          }
        };
        return (
          <div className="absolute inset-0 z-40 overflow-hidden bg-[#060818]/90 backdrop-blur-[2px] flex flex-col justify-between p-4">
            {/* Constelação Roxa Noturna sobre o Pátio de Alfea */}
            {isNightAmbush && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      line.effect === 'rose_block'
                        ? 'radial-gradient(circle at 50% 42%, rgba(244,63,94,0.32), rgba(88,28,135,0.45) 45%, rgba(5,8,22,0.88) 85%)'
                        : line.effect === 'ring_glow'
                        ? 'radial-gradient(circle at 50% 42%, rgba(250,204,21,0.30), rgba(59,7,100,0.45) 50%, rgba(5,8,22,0.88) 85%)'
                        : 'radial-gradient(circle at 50% 24%, rgba(168,85,247,0.38), rgba(30,11,56,0.60) 52%, rgba(5,8,22,0.92) 90%)',
                  }}
                />
                <svg className="absolute inset-x-0 top-0 w-full h-1/2 opacity-75" viewBox="0 0 1000 300" preserveAspectRatio="none">
                  <g stroke="#C084FC" strokeWidth="1.5" strokeOpacity="0.65" fill="none">
                    <path d="M160 80 L280 50 L410 120 L500 65 L610 115 L740 48 L860 95" />
                    <path d="M410 120 L480 210 L610 115" />
                  </g>
                  {[
                    [160, 80], [280, 50], [410, 120], [500, 65], [610, 115], [740, 48], [860, 95], [480, 210],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r={idx === 3 ? 6 : 4} fill="#F3E8FF" />
                  ))}
                </svg>
              </div>
            )}

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="rounded-xl bg-[#0B0F26]/92 border border-purple-400/60 px-3.5 py-1.5 shadow-xl">
                <div className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                  {ch5Cutscene === 'act1'
                    ? 'Ato 1 · Salão Principal de Alfea'
                    : ch5Cutscene === 'act2'
                    ? 'Ato 2 · Emboscada Noturna em Alfea'
                    : 'Ato 4 · Epílogo e Gancho do Capítulo 6'}
                </div>
                <div className="text-sm sm:text-base font-black text-amber-100">{CHAPTER5_TITLE}</div>
              </div>
              <button
                type="button"
                onClick={finishCutscene}
                className="px-3 py-1.5 rounded-lg bg-[#0B0F26]/90 hover:bg-slate-800 border border-slate-500/60 text-xs font-bold text-slate-200 cursor-pointer"
              >
                {ch5Cutscene === 'act2' ? 'Ir para Batalha ▸' : 'Pular'}
              </button>
            </div>

            {/* Palco Visual (Anel de Solária, Nephrite & Tuxedo Mask) */}
            <div className="relative z-10 flex-1 flex items-center justify-center gap-6 sm:gap-12 my-2">
              {line.effect === 'ring_glow' && (
                <div className="absolute w-44 h-44 rounded-full border-4 border-amber-300/80 bg-amber-300/15 shadow-[0_0_60px_rgba(250,204,21,0.55)] animate-pulse" />
              )}
              {line.effect === 'rose_block' && (
                <div className="absolute w-72 h-2 bg-gradient-to-r from-transparent via-rose-500 to-transparent shadow-[0_0_24px_rgba(244,63,94,0.9)] rotate-[-12deg]" />
              )}
              {showTuxedo && (
                <div className="flex flex-col items-center">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-rose-400 bg-[#0D1029]/90 shadow-[0_0_28px_rgba(244,63,94,0.45)]">
                    <PortraitAvatar templateId="tuxedo_mask" name="Tuxedo Mask" />
                  </div>
                  <span className="mt-1.5 text-[11px] font-black text-rose-200 bg-[#0B0F26]/90 px-2 py-0.5 rounded border border-rose-400/50">
                    Tuxedo Mask
                  </span>
                </div>
              )}
              {showNephrite && (
                <div className={`flex flex-col items-center transition-opacity ${line.effect === 'retreat' ? 'opacity-50' : 'opacity-100'}`}>
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-purple-400 bg-[#1A0D2E]/90 shadow-[0_0_32px_rgba(168,85,247,0.6)]">
                    <PortraitAvatar templateId="nephrite" name="Nephrite" />
                  </div>
                  <span className="mt-1.5 text-[11px] font-black text-purple-200 bg-[#0B0F26]/90 px-2 py-0.5 rounded border border-purple-400/50">
                    Nephrite · Semente Implantada
                  </span>
                </div>
              )}
            </div>

            {/* Caixa de Diálogo */}
            <div className="relative z-10 w-full max-w-[820px] mx-auto rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-4 shadow-2xl">
              <div className="flex items-start gap-3">
                {line.speakerTemplateId && (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 border-[#E5C97B]/80 bg-[#141A3A] shrink-0">
                    <PortraitAvatar templateId={line.speakerTemplateId} name={line.speaker} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black uppercase tracking-wider text-[#FACC15]">
                    {line.speaker}
                  </div>
                  <p className="mt-1 text-sm sm:text-base text-slate-100 leading-relaxed">{line.text}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-400">
                  {ch5DialogIdx + 1} / {script.length}
                </span>
                <div className="flex items-center gap-2">
                  {ch5DialogIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => setCh5DialogIdx((i) => Math.max(0, i - 1))}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      ◀ Anterior
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      synthAudio.playSfx('select');
                      if (isLast) {
                        finishCutscene();
                      } else {
                        setCh5DialogIdx((i) => i + 1);
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs font-black cursor-pointer"
                  >
                    {isLast
                      ? ch5Cutscene === 'act2'
                        ? 'Começar Batalha 10×6 ▸'
                        : ch5Cutscene === 'act1'
                        ? 'Concluir Ato 1 ▸'
                        : 'Concluir Capítulo 5 ▸'
                      : 'Próximo ▸'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Standard shared TacticalHud for Park / Forest / Cloud Tower / Arena 10×6 encounters */}
      {activeEncounter && (
        <TacticalHud
          turnNumber={turnNumber}
          phase={phase}
          selectedUnit={selectedUnit}
          actionMode={actionMode}
          activeSkillId={activeSkill?.id ?? null}
          inventory={localInventory}
          coins={localCoins}
          hoveredTerrain="floor"
          bgmEnabled={bgmEnabled}
          canUndoMove={Boolean(undoMove)}
          onUndoMove={() => {
            if (!undoMove) return;
            setUnits((prev) =>
              prev.map((u) =>
                u.id === undoMove.unitId
                  ? { ...u, x: undoMove.x, y: undoMove.y, renderX: undoMove.x, renderY: undoMove.y, hasMoved: false }
                  : u
              )
            );
            setUndoMove(null);
            setActionMode('move');
          }}
          onSelectMode={(mode, skill) => {
            setActionMode(mode);
            setActiveSkill(skill ?? null);
          }}
          onOpenInventory={() => {
            synthAudio.playSfx('select');
            setShowInventoryModal(true);
          }}
          onWaitUnit={() => {
            if (!selectedUnit) return;
            setUnits((prev) =>
              prev.map((u) => (u.id === selectedUnit.id ? { ...u, hasMoved: true, hasActed: true } : u))
            );
            setUndoMove(null);
            setActiveSkill(null);
            const next = units.find((u) => u.faction === 'ally' && u.hp > 0 && u.id !== selectedUnit.id && !u.hasActed);
            if (next) setSelectedUnitId(next.id);
          }}
          onEndTurn={() => void runEnemyTurn()}
          onToggleAudio={onToggleAudio}
          onOpenPause={() => {
            battleGraceRef.current = performance.now() + 1800;
            setActiveEncounter(null);
            setActiveArenaMission(null);
            setActiveCh5Battle(false);
            showToast('Você recuou para o mapa!');
          }}
          turnOrderEntries={turnOrderEntries}
          enemySpeed={enemySpeed}
          onToggleEnemySpeed={() => setEnemySpeed((s) => (s === 1 ? 2 : 1))}
          onSelectUnitFromStrip={(id) => {
            const u = units.find((it) => it.id === id && it.hp > 0);
            if (u?.faction === 'ally') {
              setSelectedUnitId(u.id);
              setActionMode(!u.hasMoved ? 'move' : 'melee');
            }
          }}
          showDangerZone={showDangerZone}
          onToggleDangerZone={() => setShowDangerZone((v) => !v)}
        />
      )}

      {/* Mochila compartilhada com transição de partículas tecnológicas */}
      <InventoryModal
        open={showInventoryModal}
        coins={localCoins}
        inventory={localInventory}
        allies={inventoryAllies}
        mode={activeEncounter ? 'battle' : 'explore'}
        onUseItemOnAlly={handleUseOverworldItem}
        onClose={() => {
          synthAudio.playSfx('select');
          setShowInventoryModal(false);
        }}
      />
    </div>
  );
};
