import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Gamepad2,
  Home,
  Images,
  Lock,
  Map as MapIcon,
  Save,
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
  AMBIENT_NPC_ASSETS,
  CH4_SCENE1_ASSETS,
  CHAPTER5_ASSETS,
  CHAPTER7_ASSETS,
  KUNZITE_ASSETS,
  CHARACTER_ASSETS,
  HERO_VFX_4X4_GREEN_ASSETS,
  HIKAWA_TEMPLE_ASSETS,
  MAGIX_MONSTERS_ASSETS,
  MAGIX_NPC_ASSETS,
  SPECIALIST_VFX_4X4_GREEN_ASSETS,
} from '../config/assetRegistry';
import {
  AMBIENT_NPC_CELLS,
  computeAmbientNpcState,
  drawAmbientSpeechBubble,
  getAmbientNpcsForMap,
  type AmbientNpcDef,
} from '../game/ambientNpcs';
import {
  drawAmbientVfxBack,
  drawAmbientVfxFront,
} from '../game/ambientVfx';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedGreenScreenCustomRectFrames,
  getProcessedGreenScreenGridFrames,
  getProcessedGreenScreenPortraitUrl,
  getProcessedMagentaGridFrames,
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
  CHAPTER6_ACT1_SCRIPT,
  CHAPTER6_ACT2_SCRIPT,
  CHAPTER6_TITLE,
  createChapter6BattleUnits,
  getCollectedLightKeys,
  isPersistentBossId,
  loadChapter6Completed,
  loadChapter6Stage,
  loadCloudTowerGateOpened,
  loadDefeatedBossIds,
  loadFaragondaKeyCollected,
  loadTuxedoUnlocked,
  markBossDefeated,
  saveChapter6Stage,
  saveCloudTowerGateOpened,
  saveFaragondaKeyCollected,
  saveTuxedoUnlocked,
  type Chapter6Stage,
} from '../game/chapter6';
import {
  CHAPTER7_ACT1_SCRIPT,
  CHAPTER7_ACT2_SCRIPT,
  CHAPTER7_ACT3_SCRIPT,
  CHAPTER7_GENERALS_RECTS,
  CHAPTER7_TITLE,
  createChapter7BattleUnits,
  loadChapter7Completed,
  loadChapter7Stage,
  loadMirtaUnlocked,
  saveChapter7Stage,
  type Chapter7DialogueLine,
  type Chapter7Stage,
} from '../game/chapter7';
import {
  CHAPTER8_JUUBAN_CONFRONTATION_SCRIPT,
  CHAPTER8_MAGIX_ALERT_SCRIPT,
  CHAPTER8_TITLE,
  createChapter8BattleUnits,
  loadChapter8Stage,
  saveChapter8Stage,
  type Chapter8DialogueLine,
  type Chapter8Stage,
} from '../game/chapter8';
import {
  KUNZITE_GRID_COLS,
  KUNZITE_GRID_ROWS,
  KUNZITE_SHEET_CACHE_KEY,
  KUNZITE_VFX_CACHE_KEY,
  resolveKunziteCombatFrameIndex,
  resolveKunzitePoseSequenceForSkill,
  resolveKunziteVfxMeta,
  type KunziteCombatPose,
} from '../game/kunziteAssets';
import {
  findWayfinderWarpId,
  getInteractableMarkerKind,
  getNpcMarkerKind,
  resolveCurrentOverworldObjective,
  type OverworldMarkerKind,
} from '../game/overworldWayfinder';
import {
  getDefeatDissolveAlpha,
  isUnitVisibleDuringBattle,
  trackDefeatedUnits,
} from '../game/defeatDissolve';
import { isAllyInBattleItemRange } from '../game/itemScope';
import {
  enforceSquadPolicy,
  fillRecommendedSquad,
  getRecommendationFor,
  resolveSquadPolicy,
  toggleSquadMemberWithPolicy,
  type SquadPolicy,
} from '../game/squadPolicy';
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
  ALL_EXPLORE_4X4_ROSTER,
  CROWN_BASEMENT_ASSETS,
  extractBattleTransformQueue,
  filterTransformQueueBySetting,
  getExplore4x4FrameIndex,
  resolveExploreDirection,
  type UniversalTransformHeroId,
} from '../game/crownBasement';
import { Ch4TransformSequenceOverlay } from './Ch4TransformSequenceOverlay';
import {
  addItemToInventory,
  applyItemToUnit,
  consumeInventoryItem,
  formatActualHealText,
  formatItemEffectLabel,
} from '../game/economy';
import {
  ARTIFACTS_CATALOG,
  addOwnedArtifact,
  buyArtifactPure,
  equipArtifactPure,
  getArtifactById,
  getArtifactCritBonusPct,
  getArtifactEvasionBonusPct,
  getArtifactHealMultiplier,
  getArtifactMagDmgMultiplier,
  getArtifactMpRegenBonus,
  isArtifactId,
  loadEquippedArtifacts,
  loadOwnedArtifacts,
  saveEquippedArtifacts,
  saveOwnedArtifacts,
  type ArtifactId,
  type EquippedArtifactsMap,
  type OwnedArtifactsMap,
} from '../game/artifacts';
import {
  computeAverageTeamLevel,
  deleteSaveSlot,
  loadFromSaveSlot,
  loadSaveSlots,
  writeSaveSlot,
  type SaveSlotId,
  type SaveSlotsRecord,
} from '../game/saveSlots';
import {
  countDistinctHeroesWithArtifact,
  evaluateBattleVictoryAchievements,
  isLevel13SupremeSkill,
  loadCombatGuideDone,
  saveCombatGuideDone,
  unlockAchievement,
  type AchievementDef,
  type AchievementId,
} from '../game/achievements';
import { HIKAWA_GRID_COLS, HIKAWA_GRID_ROWS } from '../game/hikawaTemple';
import {
  getGridDepthScale,
  getTacticalGridProjection,
  gridToWorld,
  pickStrictFeetTile,
} from '../game/gridProjection';
import {
  drawSchoolStandardGridFrame,
  drawSchoolStandardHoverCursor,
  drawSchoolStandardTileOverlay,
  drawSchoolStandardUnitFeet,
} from '../canvas/tacticalGridStyle';
import {
  ALL_OVERWORLD_LEADERS,
  OVERWORLD_CHEST_STORAGE_KEY,
  OVERWORLD_HEROES,
  OVERWORLD_LAST_MAP_STORAGE_KEY,
  OVERWORLD_LEADER_STORAGE_KEY,
  OVERWORLD_LOGICAL_H,
  OVERWORLD_LOGICAL_W,
  OVERWORLD_MAPS,
  OVERWORLD_MAP_LIST,
  OVERWORLD_SPECIALIST_LEADERS,
  clampAndSlideMovement,
  computePatrolPosition,
  createOverworldEncounterUnits,
  findNearbyInteractable,
  findTriggeredWarp,
  getAvailableOverworldLeaders,
  resolveDynamicWarpDestination,
  type OverworldInteractable,
  type OverworldLeaderId,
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
import { loadSavedCoins, loadSavedInventory, loadSavedSettings } from '../game/appHelpers';
import {
  ENEMY_MP_REGEN_PER_TURN,
  LEADER_RUN_SPEED_PX,
  recordEnemyTargetFocus,
  scaleEnemyDamageByDifficulty,
} from '../game/enemyAi';
import {
  buildCombatForecast,
  computeProjectedTurnOrder,
} from '../game/tacticalCombat';
import { drawUnitStatusBadgesCanvas } from '../game/statusBadgeMeta';
import {
  applySkillKnockback,
  applyStatusToUnit,
  canUnitUseSkill,
  cleanseUnitDebuffs,
  drawTrappedFeetOverlay,
  getStunSkipLabel,
  getUnitTrappedVisualKind,
  isUnitRooted,
  isUnitSilenced,
  isUnitStunnedOrFrozen,
  resolveTurnStartStatusEffects,
  rollAttackHits,
} from '../game/statusExecution';
import { getEffectiveStats } from '../game/tacticalLogic';
import type {
  ActionMode,
  BattlePhase,
  Direction,
  InventoryItem,
  MapConfig,
  PendingCombatAction,
  Skill,
  Unit,
} from '../game/types';
import {
  applyUndoMove,
  canUndoSelectedUnitMove,
  cloneRetryUnits,
  createUndoMoveSnapshot,
  findNextReadyAlly,
  type UnifiedUndoMove,
} from '../game/tacticalControls';
import {
  createCombatJuiceState,
  shouldAutoEndPlayerTurn,
  stepCombatJuice,
  triggerHitJuice,
} from '../game/combatJuice';
import { resolveOverworldBgmMode } from '../audio/audioProfiles';
import { synthAudio } from '../audio/synthAudio';
import { AchievementToast } from './AchievementToast';
import { ArtifactSlotPicker } from './ArtifactSlotPicker';
import { Chapter5CutsceneOverlay } from './Chapter5CutsceneOverlay';
import { Chapter7CutsceneOverlay } from './Chapter7CutsceneOverlay';
import { Chapter8CutsceneOverlay } from './Chapter8CutsceneOverlay';
import { CombatForecastModal } from './CombatForecastModal';
import { EconomyIcon } from './EconomyIcon';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PauseModal } from './GameStatusModals';
import { InventoryModal } from './InventoryModal';
import { PocketMinimap, type MinimapEntityPos } from './PocketMinimap';
import { PortraitAvatar } from './PortraitAvatar';
import { QuickCombatGuide } from './QuickCombatGuide';
import { SaveLoadModal } from './SaveLoadModal';
import { TacticalHud } from './TacticalHud';

const OVERWORLD_BATTLE_MAP_CONFIG: MapConfig = {
  id: 'overworld_10x6',
  name: 'Arena Tática',
  subtitle: 'Grade 10×6',
  cols: HIKAWA_GRID_COLS,
  rows: HIKAWA_GRID_ROWS,
  terrain: Array.from({ length: HIKAWA_GRID_ROWS }, () =>
    Array.from({ length: HIKAWA_GRID_COLS }, () => 'floor' as const)
  ),
};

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
  onChapter6Completed?: () => void;
  onChapter7Completed?: () => void;
  onMapChange?: (mapId: OverworldMapId) => void;
  onProgressSync?: (snapshot: {
    mapId: OverworldMapId;
    specialistsUnlocked: boolean;
    chapter5Completed: boolean;
    chapter6Completed: boolean;
    chapter7Completed: boolean;
    mirtaUnlocked: boolean;
    tuxedoUnlocked: boolean;
    faragondaKeyCollected: boolean;
    lightKeysCount: number;
    defeatedBossIds: string[];
  }) => void;
  onExitToTitle: () => void;
}

function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function getOverworldBattleProj(targetMapId: string) {
  return getTacticalGridProjection(targetMapId);
}

let activeBattleMapIdForProj: string = 'praca_magix';

function gridToScreen(gx: number, gy: number, targetMapId?: string): { x: number; y: number } {
  const proj = getOverworldBattleProj(targetMapId ?? activeBattleMapIdForProj);
  return gridToWorld(gx + 0.5, gy + 0.74, proj);
}

function screenToGrid(px: number, py: number, targetMapId?: string): { x: number; y: number } | null {
  const proj = getOverworldBattleProj(targetMapId ?? activeBattleMapIdForProj);
  return pickStrictFeetTile(px, py, proj);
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
  ['patio_alfea', 'floresta_negra'],
  ['patio_alfea', 'fonte_rubra'],
  ['salao_alfea', 'escritorio_faragonda'],
  ['salao_alfea', 'dormitorio_winx'],
  ['salao_alfea', 'sala_pocoes_alfea'],
  ['praca_magix', 'fonte_rubra'],
  ['fonte_rubra', 'interior_fonte_rubra'],
  ['praca_magix', 'floresta_negra'],
  ['floresta_negra', 'torre_nebulosa'],
  ['torre_nebulosa', 'corredor_torre_nebulosa'],
  ['corredor_torre_nebulosa', 'laboratorio_torre_nebulosa'],
  ['corredor_torre_nebulosa', 'coracao_torre_nebulosa'],
];

function triggerLightHaptic(ms = 10): void {
  try {
    if (loadSavedSettings().reducedMotion) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported haptic errors
  }
}

interface TapRipple {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

interface WalkDustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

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
  onChapter6Completed,
  onChapter7Completed,
  onMapChange,
  onProgressSync,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCacheRef = useRef<Map<OverworldMapId, HTMLImageElement>>(new Map());
  const keysRef = useRef<Set<string>>(new Set());
  const tapGoalRef = useRef<{ x: number; y: number; stuckTimer: number } | null>(null);
  const tapRipplesRef = useRef<TapRipple[]>([]);
  const dustParticlesRef = useRef<WalkDustPuff[]>([]);
  const dustSpawnTimerRef = useRef(0);
  const floatsRef = useRef<FloatingText[]>([]);
  const burstsRef = useRef<SpellBurst[]>([]);
  const shakeRef = useRef<number>(0);
  const combatJuiceRef = useRef(createCombatJuiceState());
  const warpCooldownRef = useRef<number>(0);
  const battleGraceRef = useRef<number>(0);
  const enemyTurnRunningRef = useRef(false);
  const [pendingAction, setPendingAction] = useState<PendingCombatAction | null>(null);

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

  const [leaderId, setLeaderId] = useState<OverworldLeaderId>(() => {
    try {
      const saved = localStorage.getItem(OVERWORLD_LEADER_STORAGE_KEY) as OverworldLeaderId | null;
      const available = getAvailableOverworldLeaders(loadSpecialistsUnlocked());
      if (saved && available.some((h) => h.id === saved)) return saved;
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
  const [showPocketRadar, setShowPocketRadar] = useState(false);
  const [showDpad, setShowDpad] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveSlots, setSaveSlots] = useState<SaveSlotsRecord>(() => loadSaveSlots());
  const [combatGuideDone, setCombatGuideDone] = useState<boolean>(() => loadCombatGuideDone());
  const [combatGuideStep, setCombatGuideStep] = useState<number>(0);
  const [unlockedToastQueue, setUnlockedToastQueue] = useState<AchievementDef[]>([]);
  const activeAchToast = unlockedToastQueue[0] ?? null;
  useEffect(() => {
    if (unlockedToastQueue.length === 0) return;
    const t = window.setTimeout(() => {
      setUnlockedToastQueue((q) => q.slice(1));
    }, 3600);
    return () => window.clearTimeout(t);
  }, [unlockedToastQueue]);
  const [ownedArtifacts, setOwnedArtifacts] = useState<OwnedArtifactsMap>(() => loadOwnedArtifacts());
  const [equippedArtifacts, setEquippedArtifacts] = useState<EquippedArtifactsMap>(() =>
    loadEquippedArtifacts()
  );
  const ownedArtifactsRef = useRef(ownedArtifacts);
  ownedArtifactsRef.current = ownedArtifacts;
  const equippedArtifactsRef = useRef(equippedArtifacts);
  equippedArtifactsRef.current = equippedArtifacts;
  const localCoinsRef = useRef(localCoins);
  localCoinsRef.current = localCoins;
  const [fadeAlpha, setFadeAlpha] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [activeDialog, setActiveDialog] = useState<OverworldInteractable | null>(null);
  const [nearbyInteract, setNearbyInteract] = useState<OverworldInteractable | null>(null);
  const nearbyInteractRef = useRef<OverworldInteractable | null>(null);
  const [defeatedBossIds, setDefeatedBossIds] = useState<string[]>(() => loadDefeatedBossIds());
  const [defeatedMonsterIds, setDefeatedMonsterIds] = useState<string[]>(() => loadDefeatedBossIds());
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
  const [ch6Stage, setCh6Stage] = useState<Chapter6Stage>(() => loadChapter6Stage());
  const [chapter6Completed, setChapter6Completed] = useState<boolean>(() => loadChapter6Completed());
  const [tuxedoUnlocked, setTuxedoUnlocked] = useState<boolean>(() => loadTuxedoUnlocked());
  const [faragondaKeyCollected, setFaragondaKeyCollected] = useState<boolean>(() =>
    loadFaragondaKeyCollected()
  );
  const [cloudTowerGateOpened, setCloudTowerGateOpened] = useState<boolean>(() =>
    loadCloudTowerGateOpened()
  );
  const [ch6Cutscene, setCh6Cutscene] = useState<'act1' | 'act2' | null>(null);
  const [ch6DialogIdx, setCh6DialogIdx] = useState(0);
  const [pendingCh6Battle, setPendingCh6Battle] = useState(false);
  const [activeCh6Battle, setActiveCh6Battle] = useState(false);
  const [ch7Stage, setCh7Stage] = useState<Chapter7Stage>(() => loadChapter7Stage());
  const [chapter7Completed, setChapter7Completed] = useState<boolean>(() => loadChapter7Completed());
  const [mirtaUnlocked, setMirtaUnlocked] = useState<boolean>(() => loadMirtaUnlocked());
  const [ch7Cutscene, setCh7Cutscene] = useState<'act1' | 'act2' | 'act3' | null>(null);
  const [ch7DialogIdx, setCh7DialogIdx] = useState(0);
  const [pendingCh7Battle, setPendingCh7Battle] = useState(false);
  const [activeCh7Battle, setActiveCh7Battle] = useState(false);
  const [ch8Stage, setCh8Stage] = useState<Chapter8Stage>(() => loadChapter8Stage());
  const [ch8Cutscene, setCh8Cutscene] = useState<'magix_alert' | 'juuban_confrontation' | null>(null);
  const [ch8DialogIdx, setCh8DialogIdx] = useState(0);
  const [pendingCh8Battle, setPendingCh8Battle] = useState(false);
  const [activeCh8Battle, setActiveCh8Battle] = useState(false);

  const lightKeysSummary = useMemo(
    () =>
      getCollectedLightKeys({
        specialistsUnlocked,
        defeatedBossIds,
        faragondaKeyCollected,
        chapter6Completed,
      }),
    [specialistsUnlocked, defeatedBossIds, faragondaKeyCollected, chapter6Completed]
  );
  const cloudTowerUnsealed = lightKeysSummary.allCollected;

  const currentObjective = useMemo(
    () =>
      resolveCurrentOverworldObjective({
        specialistsUnlocked,
        defeatedBossIds,
        faragondaKeyCollected,
        cloudTowerGateOpened,
        ch5Stage,
        chapter6Completed,
        ch7Stage,
        chapter7Completed,
        ch8Stage,
      }),
    [
      specialistsUnlocked,
      defeatedBossIds,
      faragondaKeyCollected,
      cloudTowerGateOpened,
      ch5Stage,
      chapter6Completed,
      ch7Stage,
      chapter7Completed,
      ch8Stage,
    ]
  );
  const wayfinderWarpId = useMemo(
    () => findWayfinderWarpId(mapId, currentObjective.targetMap),
    [mapId, currentObjective.targetMap]
  );

  // Active 10×6 tactical battle state
  const [activeEncounter, setActiveEncounter] = useState<OverworldMonsterSpawn | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [turnNumber, setTurnNumber] = useState(1);
  const [phase, setPhase] = useState<BattlePhase>('player');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>('move');
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [undoMove, setUndoMove] = useState<UnifiedUndoMove | null>(null);
  const [inspectedUnitId, setInspectedUnitId] = useState<string | null>(null);
  const [showBattlePauseModal, setShowBattlePauseModal] = useState(false);
  const [enemySpeed, setEnemySpeed] = useState<1 | 2>(1);
  const [showDangerZone, setShowDangerZone] = useState(false);
  const battleStartUnitsRef = useRef<Unit[]>([]);
  const [battleTransformQueue, setBattleTransformQueue] = useState<
    UniversalTransformHeroId[] | null
  >(null);
  const seenBattleTransformsRef = useRef<Set<UniversalTransformHeroId>>(new Set());
  const triggerBattleTransformations = useCallback((battleUnits: Unit[]) => {
    const raw = extractBattleTransformQueue(battleUnits);
    const mode = loadSavedSettings().battleTransforms ?? 'always';
    const q = filterTransformQueueBySetting(raw, mode, seenBattleTransformsRef.current);
    triggerLightHaptic(18);
    setBattleTransformQueue(q.length > 0 ? q : null);
  }, []);

  // Level-5 standardized progression for ALL 10 heroines + 4 Specialists + Pre-battle Squad Select
  const [owProgress, setOwProgress] = useState<OverworldProgressMap>(() => loadOverworldProgress());
  const [squadIds, setSquadIds] = useState<PlayableSquadId[]>(() => {
    const unlocked = loadSpecialistsUnlocked();
    const tuxUnlocked = loadTuxedoUnlocked();
    const mirtaInitUnlocked = loadMirtaUnlocked();
    try {
      const raw = localStorage.getItem(OVERWORLD_SQUAD_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw) as unknown;
        if (Array.isArray(arr)) {
          const valid = arr.filter((x): x is PlayableSquadId => {
            if (typeof x !== 'string') return false;
            if (OVERWORLD_HEROES.some((h) => h.id === x)) return true;
            if (x === 'tuxedo_mask') return tuxUnlocked;
            if (x === 'mirta') return mirtaInitUnlocked;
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
  const ch6CutsceneRef = useRef<'act1' | 'act2' | null>(null);
  ch6CutsceneRef.current = ch6Cutscene;
  const pendingCh6Ref = useRef(false);
  pendingCh6Ref.current = pendingCh6Battle;
  const activeCh6Ref = useRef(false);
  activeCh6Ref.current = activeCh6Battle;
  const ch7CutsceneRef = useRef<'act1' | 'act2' | 'act3' | null>(null);
  ch7CutsceneRef.current = ch7Cutscene;
  const pendingCh7Ref = useRef(false);
  pendingCh7Ref.current = pendingCh7Battle;
  const activeCh7Ref = useRef(false);
  activeCh7Ref.current = activeCh7Battle;
  const ch7StageRef = useRef(ch7Stage);
  ch7StageRef.current = ch7Stage;
  const chapter7CompletedRef = useRef(chapter7Completed);
  chapter7CompletedRef.current = chapter7Completed;
  const ch8StageRef = useRef(ch8Stage);
  ch8StageRef.current = ch8Stage;
  const ch8CutsceneRef = useRef<'magix_alert' | 'juuban_confrontation' | null>(null);
  ch8CutsceneRef.current = ch8Cutscene;
  const pendingCh8Ref = useRef(false);
  pendingCh8Ref.current = pendingCh8Battle;
  const activeCh8Ref = useRef(false);
  activeCh8Ref.current = activeCh8Battle;
  const cloudTowerUnsealedRef = useRef(cloudTowerUnsealed);
  cloudTowerUnsealedRef.current = cloudTowerUnsealed;
  const cloudTowerGateOpenedRef = useRef(cloudTowerGateOpened);
  cloudTowerGateOpenedRef.current = cloudTowerGateOpened;
  const faragondaKeyRef = useRef(faragondaKeyCollected);
  faragondaKeyRef.current = faragondaKeyCollected;
  const wayfinderWarpIdRef = useRef(wayfinderWarpId);
  wayfinderWarpIdRef.current = wayfinderWarpId;
  const returnSourceByMapRef = useRef<Partial<Record<OverworldMapId, OverworldMapId>>>({});
  const ch5StageRef = useRef(ch5Stage);
  ch5StageRef.current = ch5Stage;
  const chapter6CompletedRef = useRef(chapter6Completed);
  chapter6CompletedRef.current = chapter6Completed;
  const defeatedBossIdsRef = useRef(defeatedBossIds);
  defeatedBossIdsRef.current = defeatedBossIds;
  const specialistsUnlockedRef = useRef(specialistsUnlocked);
  specialistsUnlockedRef.current = specialistsUnlocked;
  const owProgressRef = useRef(owProgress);
  owProgressRef.current = owProgress;
  const squadIdsRef = useRef(squadIds);
  squadIdsRef.current = squadIds;

  const onProgressSyncRef = useRef(onProgressSync);
  onProgressSyncRef.current = onProgressSync;
  const lastProgressSyncKeyRef = useRef<string>('');

  useEffect(() => {
    const syncCb = onProgressSyncRef.current;
    if (!syncCb) return;
    const chapter5Completed = ch5Stage >= 3;
    const lightKeysCount = lightKeysSummary.collectedCount;
    const syncKey = JSON.stringify({
      mapId,
      specialistsUnlocked,
      chapter5Completed,
      chapter6Completed,
      chapter7Completed,
      mirtaUnlocked,
      tuxedoUnlocked,
      faragondaKeyCollected,
      lightKeysCount,
      defeatedBossIds,
    });
    if (lastProgressSyncKeyRef.current === syncKey) return;
    lastProgressSyncKeyRef.current = syncKey;
    syncCb({
      mapId,
      specialistsUnlocked,
      chapter5Completed,
      chapter6Completed,
      chapter7Completed,
      mirtaUnlocked,
      tuxedoUnlocked,
      faragondaKeyCollected,
      lightKeysCount,
      defeatedBossIds,
    });
  }, [
    mapId,
    specialistsUnlocked,
    ch5Stage,
    chapter6Completed,
    chapter7Completed,
    mirtaUnlocked,
    tuxedoUnlocked,
    faragondaKeyCollected,
    lightKeysSummary.collectedCount,
    defeatedBossIds,
  ]);

  const playerRef = useRef<{ x: number; y: number; dir: Direction; moving: boolean }>({
    x: OVERWORLD_MAPS[mapId].defaultSpawn.x,
    y: OVERWORLD_MAPS[mapId].defaultSpawn.y,
    dir: OVERWORLD_MAPS[mapId].defaultSpawn.dir,
    moving: false,
  });
  const [radarSnapshot, setRadarSnapshot] = useState<{
    playerPos: { x: number; y: number; dir: Direction };
    enemies: MinimapEntityPos[];
  }>(() => ({
    playerPos: {
      x: OVERWORLD_MAPS[mapId].defaultSpawn.x,
      y: OVERWORLD_MAPS[mapId].defaultSpawn.y,
      dir: OVERWORLD_MAPS[mapId].defaultSpawn.dir,
    },
    enemies: [],
  }));
  // Active compact speech bubble for living ambient NPCs (non-blocking, auto-expires)
  const ambientBubbleRef = useRef<{
    npcId: string;
    text: string;
    color: string;
    expiresAt: number;
  } | null>(null);
  const ambientLineIndexRef = useRef<Map<string, number>>(new Map());
  const simTimeRef = useRef<number>(0);

  // Refs for 60fps render loop
  const mapIdRef = useRef(mapId);
  mapIdRef.current = mapId;
  activeBattleMapIdForProj = mapId;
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
  const battleTransformRef = useRef(battleTransformQueue);
  battleTransformRef.current = battleTransformQueue;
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
  const defeatStartedAtRef = useRef<Map<string, number>>(new Map());
  const overworldSheetsRef = useRef<{
    cb1: HTMLCanvasElement[] | null;
    cb2: HTMLCanvasElement[] | null;
    hikawaHeroes: HTMLCanvasElement[] | null;
    hikawaBosses: HTMLCanvasElement[] | null;
    alfeaStaffFrames: HTMLCanvasElement[] | null;
    specialistsFrames: HTMLCanvasElement[] | null;
    specialistsCombatFrames: HTMLCanvasElement[] | null;
    magixNpcFrames: HTMLCanvasElement[] | null;
    ambientNpcFrames: HTMLCanvasElement[] | null;
    magixMonsterFrames: HTMLCanvasElement[] | null;
    chapter5Frames: HTMLCanvasElement[] | null;
    ch7MirtaFrames: HTMLCanvasElement[] | null;
    ch7GeneralsFrames: HTMLCanvasElement[] | null;
    kunziteSheetFrames: HTMLCanvasElement[] | null;
    kunziteVfxFrames: HTMLCanvasElement[] | null;
    bloomWinxFrames: HTMLCanvasElement[] | null;
    floraWinxFrames: HTMLCanvasElement[] | null;
    sailorVFrames: HTMLCanvasElement[] | null;
    specterFrames: HTMLCanvasElement[] | null;
    exploreRosterMap: Map<string, HTMLCanvasElement[] | null>;
  }>({
    cb1: null,
    cb2: null,
    hikawaHeroes: null,
    hikawaBosses: null,
    alfeaStaffFrames: null,
    specialistsFrames: null,
    specialistsCombatFrames: null,
    magixNpcFrames: null,
    ambientNpcFrames: null,
    magixMonsterFrames: null,
    chapter5Frames: null,
    ch7MirtaFrames: null,
    ch7GeneralsFrames: null,
    kunziteSheetFrames: null,
    kunziteVfxFrames: null,
    bloomWinxFrames: null,
    floraWinxFrames: null,
    sailorVFrames: null,
    specterFrames: null,
    exploreRosterMap: new Map(),
  });
  const kunzitePoseRef = useRef<Map<string, { pose: KunziteCombatPose; untilMs: number }>>(new Map());

  const activeMap = OVERWORLD_MAPS[mapId];
  const activeLeader = ALL_OVERWORLD_LEADERS.find((h) => h.id === leaderId) ?? OVERWORLD_HEROES[0];

  const activeSquadPolicy = useMemo<SquadPolicy | null>(() => {
    if (pendingCh8Battle) return resolveSquadPolicy({ kind: 'ch8' });
    if (pendingCh7Battle) return resolveSquadPolicy({ kind: 'ch7' });
    if (pendingCh6Battle) return resolveSquadPolicy({ kind: 'ch6' });
    if (pendingCh5Battle) return resolveSquadPolicy({ kind: 'ch5' });
    if (pendingArenaMission) return resolveSquadPolicy({ kind: 'arena' });
    if (pendingEncounter) {
      return resolveSquadPolicy({
        kind: 'overworld',
        encounterTier: pendingEncounter.encounterTier,
      });
    }
    return null;
  }, [pendingArenaMission, pendingCh5Battle, pendingCh6Battle, pendingCh7Battle, pendingCh8Battle, pendingEncounter]);

  const allowedSquadPool = useMemo<Set<PlayableSquadId>>(() => {
    const pool = new Set<PlayableSquadId>();
    for (const h of OVERWORLD_HEROES) pool.add(h.id);
    if (!pendingArenaMission) {
      if (specialistsUnlocked) {
        for (const sp of SPECIALIST_ROSTER) pool.add(sp.id);
      }
      if (tuxedoUnlocked) pool.add('tuxedo_mask');
      if (mirtaUnlocked) pool.add('mirta');
    }
    return pool;
  }, [mirtaUnlocked, pendingArenaMission, specialistsUnlocked, tuxedoUnlocked]);

  const effectiveSquadIds = useMemo<PlayableSquadId[]>(() => {
    if (!activeSquadPolicy) return squadIds;
    return enforceSquadPolicy(squadIds, activeSquadPolicy, allowedSquadPool);
  }, [activeSquadPolicy, allowedSquadPool, squadIds]);

  const showToast = useCallback((msg: string, durationMs = 2000) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, durationMs);
  }, []);

  const grantCoins = useCallback(
    (amount: number) => {
      setLocalCoins((c) => {
        const next = c + amount;
        localCoinsRef.current = next;
        return next;
      });
      onAddCoins?.(amount);
    },
    [onAddCoins]
  );

  const tryUnlockAchievement = useCallback(
    (id: AchievementId): number => {
      const res = unlockAchievement(id);
      if (!res.unlocked) return 0;
      grantCoins(res.def.rewardCoins);
      synthAudio.playSfx('level_up');
      setUnlockedToastQueue((q) => [...q, res.def]);
      return res.def.rewardCoins;
    },
    [grantCoins]
  );

  const handleEquipArtifact = useCallback(
    (heroId: string, artifactId: ArtifactId | null) => {
      const res = equipArtifactPure(
        ownedArtifactsRef.current,
        equippedArtifactsRef.current,
        heroId,
        artifactId
      );
      equippedArtifactsRef.current = res.equipped;
      setEquippedArtifacts(res.equipped);
      saveEquippedArtifacts(res.equipped);
      if (artifactId) {
        const art = getArtifactById(artifactId);
        if (art) {
          showToast(
            res.swappedFromHeroId
              ? `${art.name} movido para a ficha selecionada!`
              : `${art.name} equipado!`
          );
        }
      }
      if (countDistinctHeroesWithArtifact(res.equipped) >= 4) {
        tryUnlockAchievement('colecionador_arcano');
      }
    },
    [showToast, tryUnlockAchievement]
  );

  const triggerAutoSave = useCallback(
    (
      reason: string,
      overrides?: {
        mapId?: OverworldMapId;
        coins?: number;
        progress?: OverworldProgressMap;
        lightKeysCount?: number;
        chapter5Completed?: boolean;
        chapter6Completed?: boolean;
        chapter7Completed?: boolean;
      }
    ) => {
      const ch5Done = overrides?.chapter5Completed ?? ch5StageRef.current >= 3;
      const ch6Done = overrides?.chapter6Completed ?? chapter6CompletedRef.current;
      const ch7Done = overrides?.chapter7Completed ?? chapter7CompletedRef.current;
      const keysCount =
        overrides?.lightKeysCount ??
        getCollectedLightKeys({
          specialistsUnlocked: specialistsUnlockedRef.current,
          defeatedBossIds: defeatedBossIdsRef.current,
          faragondaKeyCollected: faragondaKeyRef.current,
          chapter6Completed: ch6Done,
        }).collectedCount;
      writeSaveSlot('auto', {
        leaderId: leaderIdRef.current,
        mapId: overrides?.mapId ?? mapIdRef.current,
        progress: overrides?.progress ?? owProgressRef.current,
        coins: overrides?.coins ?? localCoinsRef.current,
        lightKeysCount: keysCount,
        chapter5Completed: ch5Done,
        chapter6Completed: ch6Done,
        chapter7Completed: ch7Done,
        triggerReason: reason,
      });
      setSaveSlots(loadSaveSlots());
    },
    []
  );

  const handleSaveManual = useCallback(
    (slotId: Exclude<SaveSlotId, 'auto'>) => {
      const saved = writeSaveSlot(slotId, {
        leaderId: leaderIdRef.current,
        mapId: mapIdRef.current,
        progress: owProgressRef.current,
        coins: localCoinsRef.current,
        lightKeysCount: lightKeysSummary.collectedCount,
        chapter5Completed: ch5StageRef.current >= 3,
        chapter6Completed: chapter6CompletedRef.current,
        chapter7Completed: chapter7CompletedRef.current,
        triggerReason: 'Manual',
      });
      setSaveSlots(loadSaveSlots());
      synthAudio.playSfx('victory');
      showToast(`Jogo salvo em ${saved.label}!`);
    },
    [lightKeysSummary.collectedCount, showToast]
  );

  const handleDeleteSaveSlot = useCallback(
    (slotId: SaveSlotId) => {
      const next = deleteSaveSlot(slotId);
      setSaveSlots(next);
      synthAudio.playSfx('select');
      showToast(slotId === 'auto' ? 'Auto-Save removido.' : 'Slot de salvamento limpo.');
    },
    [showToast]
  );

  const handleLoadSaveSlot = useCallback(
    (slotId: SaveSlotId) => {
      const loaded = loadFromSaveSlot(slotId);
      if (!loaded) {
        showToast('Nenhum jogo salvo neste slot.');
        return;
      }

      const nextCoins = loadSavedCoins();
      const nextInv = loadSavedInventory();
      const nextOwnedArt = loadOwnedArtifacts();
      const nextEqArt = loadEquippedArtifacts();
      const nextProg = loadOverworldProgress();
      const nextBosses = loadDefeatedBossIds();
      const nextSpecialists = loadSpecialistsUnlocked();
      const nextRfStage = loadRedFountainStage();
      const nextCh5Stage = loadChapter5Stage();
      const nextCh6Stage = loadChapter6Stage();
      const nextCh6Done = loadChapter6Completed();
      const nextTux = loadTuxedoUnlocked();
      const nextFaraKey = loadFaragondaKeyCollected();
      const nextGateOpen = loadCloudTowerGateOpened();
      const nextCh7Stage = loadChapter7Stage();
      const nextCh7Done = loadChapter7Completed();
      const nextCh8Stage = loadChapter8Stage();
      const nextMirta = loadMirtaUnlocked();

      let nextChests: string[] = [];
      try {
        const raw = localStorage.getItem(OVERWORLD_CHEST_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        if (Array.isArray(parsed)) {
          nextChests = parsed.filter((x): x is string => typeof x === 'string');
        }
      } catch {
        nextChests = [];
      }

      let nextSquad: PlayableSquadId[] = ['bunny', 'bloom', 'rei', 'musa'];
      try {
        const raw = localStorage.getItem(OVERWORLD_SQUAD_STORAGE_KEY);
        const arr = raw ? (JSON.parse(raw) as unknown) : null;
        if (Array.isArray(arr)) {
          const valid = arr.filter((x): x is PlayableSquadId => {
            if (typeof x !== 'string') return false;
            if (OVERWORLD_HEROES.some((h) => h.id === x)) return true;
            if (x === 'tuxedo_mask') return nextTux;
            if (x === 'mirta') return nextMirta;
            return nextSpecialists && isSpecialistId(x);
          });
          if (valid.length >= 1) nextSquad = valid.slice(0, OVERWORLD_MAX_SQUAD);
        }
      } catch {
        // keep default
      }

      const targetMap: OverworldMapId =
        loaded.mapId in OVERWORLD_MAPS ? loaded.mapId : 'ruas_juuban';
      const availableLeaders = getAvailableOverworldLeaders(nextSpecialists);
      const nextLeader: OverworldLeaderId = availableLeaders.some((h) => h.id === loaded.leaderId)
        ? loaded.leaderId
        : 'bunny';

      setLocalCoins(nextCoins);
      localCoinsRef.current = nextCoins;
      onCoinsChange?.(nextCoins);

      setLocalInventory(nextInv);
      localInventoryRef.current = nextInv;
      onInventoryChange?.(nextInv);

      setOwnedArtifacts(nextOwnedArt);
      ownedArtifactsRef.current = nextOwnedArt;
      setEquippedArtifacts(nextEqArt);
      equippedArtifactsRef.current = nextEqArt;

      setOwProgress(nextProg);
      owProgressRef.current = nextProg;
      setSquadIds(nextSquad);
      squadIdsRef.current = nextSquad;

      setOpenedChests(nextChests);
      openedChestsRef.current = nextChests;
      setDefeatedBossIds(nextBosses);
      defeatedBossIdsRef.current = nextBosses;
      setDefeatedMonsterIds(nextBosses);
      setCombatGuideDone(loadCombatGuideDone());

      setSpecialistsUnlocked(nextSpecialists);
      specialistsUnlockedRef.current = nextSpecialists;
      setRedFountainStage(nextRfStage);
      setCh5Stage(nextCh5Stage);
      ch5StageRef.current = nextCh5Stage;
      setCh6Stage(nextCh6Stage);
      setChapter6Completed(nextCh6Done);
      chapter6CompletedRef.current = nextCh6Done;
      setTuxedoUnlocked(nextTux);
      setFaragondaKeyCollected(nextFaraKey);
      faragondaKeyRef.current = nextFaraKey;
      setCloudTowerGateOpened(nextGateOpen);
      cloudTowerGateOpenedRef.current = nextGateOpen;
      setCh7Stage(nextCh7Stage);
      ch7StageRef.current = nextCh7Stage;
      setChapter7Completed(nextCh7Done);
      chapter7CompletedRef.current = nextCh7Done;
      setCh8Stage(nextCh8Stage);
      ch8StageRef.current = nextCh8Stage;
      setCh8Cutscene(null);
      setMirtaUnlocked(nextMirta);

      setLeaderId(nextLeader);
      leaderIdRef.current = nextLeader;
      const sp = OVERWORLD_MAPS[targetMap].defaultSpawn;
      playerRef.current = { x: sp.x, y: sp.y, dir: sp.dir, moving: false };
      monsterStatesRef.current.clear();
      setMapId(targetMap);
      mapIdRef.current = targetMap;
      onMapChange?.(targetMap);

      setActiveEncounter(null);
      setActiveArenaMission(null);
      setActiveCh5Battle(false);
      setActiveCh6Battle(false);
      setActiveCh7Battle(false);
      setActiveCh8Battle(false);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setPendingCh5Battle(false);
      setPendingCh6Battle(false);
      setPendingCh7Battle(false);
      setPendingCh8Battle(false);
      setActiveDialog(null);
      setShowSaveModal(false);
      setPartyHpPct(100);
      setPartyMpPct(100);

      synthAudio.setBgmMode(resolveOverworldBgmMode(targetMap, false));
      synthAudio.playSfx('victory');
      showToast(`Jogo carregado: ${loaded.label} (${OVERWORLD_MAPS[targetMap].name})!`);
    },
    [onCoinsChange, onInventoryChange, onMapChange, showToast]
  );

  // Throttled PocketMinimap position sampling (keeps 60fps canvas untouched)
  useEffect(() => {
    if (activeEncounter || !showPocketRadar) return;
    const syncRadar = () => {
      const mDef = OVERWORLD_MAPS[mapIdRef.current];
      const defIds = defeatedRef.current;
      const enemies: MinimapEntityPos[] = [];
      for (const mon of mDef.monsters) {
        if (defIds.includes(mon.id)) continue;
        const st = monsterStatesRef.current.get(mon.id);
        enemies.push({
          id: mon.id,
          x: st ? st.x : mon.baseX,
          y: st ? st.y : mon.baseY,
          alerted: st?.alerted ?? false,
        });
      }
      setRadarSnapshot({
        playerPos: {
          x: playerRef.current.x,
          y: playerRef.current.y,
          dir: playerRef.current.dir,
        },
        enemies,
      });
    };
    syncRadar();
    const id = window.setInterval(syncRadar, 140);
    return () => window.clearInterval(id);
  }, [activeEncounter, mapId, showPocketRadar, defeatedMonsterIds]);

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

    for (const entry of ALL_EXPLORE_4X4_ROSTER) {
      getProcessedGreenScreenGridFrames(entry.cacheKey, entry.sheetUrl, 4, 4);
    }
    getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
    getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4);
    getProcessedGreenScreenGridFrames('hikawa_heroes', HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('hikawa_bosses', HIKAWA_TEMPLE_ASSETS.bossesSheetUrl, 2, 4, true);
    getProcessedGreenScreenGridFrames('hero_vfx_mars_4x4', HERO_VFX_4X4_GREEN_ASSETS.marsVfxUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('hero_vfx_musa_4x4', HERO_VFX_4X4_GREEN_ASSETS.musaVfxUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('specialist_vfx_sky_4x4', SPECIALIST_VFX_4X4_GREEN_ASSETS.skyVfxUrl, 4, 4, false, true);
    getProcessedGreenScreenGridFrames('specialist_vfx_brandon_4x4', SPECIALIST_VFX_4X4_GREEN_ASSETS.brandonVfxUrl, 4, 4, false, true);
    getProcessedGreenScreenGridFrames('specialist_vfx_timmy_4x4', SPECIALIST_VFX_4X4_GREEN_ASSETS.timmyVfxUrl, 4, 4, false, true);
    getProcessedGreenScreenGridFrames('specialist_vfx_riven_4x4', SPECIALIST_VFX_4X4_GREEN_ASSETS.rivenVfxUrl, 4, 4, false, true);
    getProcessedGreenScreenGridFrames('alfea_staff', ALFEA_SPECIALISTS_ASSETS.alfeaStaffSheetUrl, 2, 4, true);
    getProcessedGreenScreenGridFrames('specialists', ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl, 4, 3, true);
    getProcessedGreenScreenGridFrames('specialists_combat_4x4', ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url, 4, 4, false, true);
    getProcessedGreenScreenGridFrames('magix_npcs', MAGIX_NPC_ASSETS.magixNpcsSheetUrl, 2, 2, true);
    getProcessedGreenScreenGridFrames('ambient_npcs_4x4', AMBIENT_NPC_ASSETS.sheetUrl, AMBIENT_NPC_ASSETS.rows, AMBIENT_NPC_ASSETS.cols, true);
    getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true);
    getProcessedGreenScreenCustomRectFrames('chapter5_sheet', CHAPTER5_ASSETS.sheetUrl, CHAPTER5_SPRITE_RECTS, true);
    getProcessedGreenScreenGridFrames('ch7_mirta', CHAPTER7_ASSETS.mirtaSheetUrl, 3, 4, true);
    getProcessedGreenScreenCustomRectFrames('ch7_generals', CHAPTER7_ASSETS.generalsSheetUrl, CHAPTER7_GENERALS_RECTS, true);
    getProcessedMagentaGridFrames(KUNZITE_SHEET_CACHE_KEY, KUNZITE_ASSETS.spriteSheetUrl, KUNZITE_GRID_ROWS, KUNZITE_GRID_COLS, 'character');
    getProcessedMagentaGridFrames(KUNZITE_VFX_CACHE_KEY, KUNZITE_ASSETS.vfxSheetUrl, KUNZITE_GRID_ROWS, KUNZITE_GRID_COLS, 'vfx');
    getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_flora_winx_battle', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_sailor_v_battle', CH4_SCENE1_ASSETS.sailorVBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);

    for (const tid of [
      'sailor_moon',
      'sailor_mercury',
      'sailor_jupiter',
      'stella_winx',
      'tecna_winx',
      'icy',
      'brandon',
      'sky',
      'timmy',
      'riven',
    ]) {
      const slot = CHARACTER_ASSETS[tid];
      if (slot?.spriteBundle) getProcessedCharacterAssets(tid, slot.spriteBundle);
    }

    synthAudio.setBgmMode(resolveOverworldBgmMode(mapIdRef.current, false));
    return unsub;
  }, []);

  // Memoize all Overworld sprite sheets outside the 60 FPS requestAnimationFrame loop
  useEffect(() => {
    const exploreRosterMap = new Map<string, HTMLCanvasElement[] | null>();
    for (const entry of ALL_EXPLORE_4X4_ROSTER) {
      exploreRosterMap.set(
        entry.cacheKey,
        getProcessedGreenScreenGridFrames(entry.cacheKey, entry.sheetUrl, 4, 4)
      );
    }
    overworldSheetsRef.current = {
      cb1: getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4),
      cb2: getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4),
      hikawaHeroes: getProcessedGreenScreenGridFrames('hikawa_heroes', HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, 4, 4, true),
      hikawaBosses: getProcessedGreenScreenGridFrames('hikawa_bosses', HIKAWA_TEMPLE_ASSETS.bossesSheetUrl, 2, 4, true),
      alfeaStaffFrames: getProcessedGreenScreenGridFrames('alfea_staff', ALFEA_SPECIALISTS_ASSETS.alfeaStaffSheetUrl, 2, 4, true),
      specialistsFrames: getProcessedGreenScreenGridFrames('specialists', ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl, 4, 3, true),
      specialistsCombatFrames: getProcessedGreenScreenGridFrames('specialists_combat_4x4', ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url, 4, 4, false, true),
      magixNpcFrames: getProcessedGreenScreenGridFrames('magix_npcs', MAGIX_NPC_ASSETS.magixNpcsSheetUrl, 2, 2, true),
      ambientNpcFrames: getProcessedGreenScreenGridFrames(
        'ambient_npcs_4x4',
        AMBIENT_NPC_ASSETS.sheetUrl,
        AMBIENT_NPC_ASSETS.rows,
        AMBIENT_NPC_ASSETS.cols,
        true
      ),
      magixMonsterFrames: getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true),
      chapter5Frames: getProcessedGreenScreenCustomRectFrames('chapter5_sheet', CHAPTER5_ASSETS.sheetUrl, CHAPTER5_SPRITE_RECTS, true),
      ch7MirtaFrames: getProcessedGreenScreenGridFrames('ch7_mirta', CHAPTER7_ASSETS.mirtaSheetUrl, 3, 4, true),
      ch7GeneralsFrames: getProcessedGreenScreenCustomRectFrames('ch7_generals', CHAPTER7_ASSETS.generalsSheetUrl, CHAPTER7_GENERALS_RECTS, true),
      kunziteSheetFrames: getProcessedMagentaGridFrames(KUNZITE_SHEET_CACHE_KEY, KUNZITE_ASSETS.spriteSheetUrl, KUNZITE_GRID_ROWS, KUNZITE_GRID_COLS, 'character'),
      kunziteVfxFrames: getProcessedMagentaGridFrames(KUNZITE_VFX_CACHE_KEY, KUNZITE_ASSETS.vfxSheetUrl, KUNZITE_GRID_ROWS, KUNZITE_GRID_COLS, 'vfx'),
      bloomWinxFrames: getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3),
      floraWinxFrames: getProcessedCh4GridFrames('ch4_flora_winx_battle', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3),
      sailorVFrames: getProcessedCh4GridFrames('ch4_sailor_v_battle', CH4_SCENE1_ASSETS.sailorVBattleUrl, 3, 3),
      specterFrames: getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2),
      exploreRosterMap,
    };
  }, [assetTick]);

  const warpToMap = useCallback(
    (targetMap: OverworldMapId, spawnX: number, spawnY: number, spawnDir: Direction) => {
      if (warpCooldownRef.current > performance.now()) return;
      warpCooldownRef.current = performance.now() + 550;
      keysRef.current.clear();
      tapGoalRef.current = null;
      tapRipplesRef.current = [];
      dustParticlesRef.current = [];
      nearbyInteractRef.current = null;
      setActiveDialog(null);
      setNearbyInteract(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setShowSaveModal(false);
      ambientBubbleRef.current = null;
      setFadeAlpha(1);
      triggerLightHaptic(14);
      synthAudio.playSfx('move');

      const fromMap = mapIdRef.current;
      window.setTimeout(() => {
        if (
          (targetMap === 'floresta_negra' || targetMap === 'fonte_rubra') &&
          (fromMap === 'praca_magix' || fromMap === 'patio_alfea')
        ) {
          returnSourceByMapRef.current[targetMap] = fromMap;
        }
        playerRef.current = { x: spawnX, y: spawnY, dir: spawnDir, moving: false };
        // Respawn common patrols on map switch while keeping defeated bosses permanently cleared
        setDefeatedMonsterIds([...defeatedBossIdsRef.current]);
        monsterStatesRef.current.clear();
        setMapId(targetMap);
        onMapChange?.(targetMap);
        try {
          localStorage.setItem(OVERWORLD_LAST_MAP_STORAGE_KEY, targetMap);
        } catch {
          // ignore
        }
        battleGraceRef.current = performance.now() + 1000;
        synthAudio.setBgmMode(resolveOverworldBgmMode(targetMap, false));
        triggerAutoSave('Troca de Mapa', { mapId: targetMap });
        setFadeAlpha(0);

        // Gatilho exclusivo do Cap. 8: SOMENTE quando o jogador caminha até as Ruas de Juuban
        if (
          targetMap === 'ruas_juuban' &&
          chapter7CompletedRef.current &&
          ch8StageRef.current < 2
        ) {
          setCh8DialogIdx(0);
          setCh8Cutscene('juuban_confrontation');
          synthAudio.playSfx('cutin');
        }
      }, 170);
    },
    [onMapChange, triggerAutoSave]
  );

  const triggerInteractable = useCallback(
    (it: OverworldInteractable) => {
      keysRef.current.clear();
      tapGoalRef.current = null;
      triggerLightHaptic(10);
      if (it.kind === 'rest') {
        setPartyHpPct(100);
        setPartyMpPct(100);
        if (it.id === 'escritorio_faragonda_npc' && !faragondaKeyRef.current) {
          saveFaragondaKeyCollected(true);
          setFaragondaKeyCollected(true);
          faragondaKeyRef.current = true;
          const keysNow = getCollectedLightKeys({
            specialistsUnlocked,
            defeatedBossIds: defeatedBossIdsRef.current,
            faragondaKeyCollected: true,
            chapter6Completed,
          });
          synthAudio.playSfx('victory');
          showToast(`Chave de Luz 3 obtida! (${keysNow.collectedCount}/3 Chaves) · HP/MP 100%!`);
          setActiveDialog({
            ...it,
            speakerName: `Diretora Faragonda · Chave de Luz 3 Obtida (${keysNow.collectedCount}/3)`,
            text: keysNow.allCollected
              ? 'HP e MP restaurados em 100%! Você recebeu a Chave de Luz 3 — agora vocês têm as 3/3 Chaves de Luz! Siga para os Portões da Torre Nebulosa para quebrar a barreira roxa!'
              : 'HP e MP restaurados em 100%! Como prova da confiança de Alfea, entrego a você a Chave de Luz 3! Reúna as chaves restantes na Floresta Negra e na Fonte Rubra para abrir a Torre Nebulosa.',
          });
          return;
        }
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
        synthAudio.playSfx('select');
        if (!specialistsUnlocked) {
          setActiveDialog({
            ...it,
            speakerName: 'Sky & Brandon · Arena da Fonte Rubra',
            text: 'Bem-vindas à Arena da Fonte Rubra! Escolha 4 heroínas para um treino tático amistoso 10×6 contra Sky, Brandon, Timmy e Riven. Ao vencer, vocês recebem a Chave de Luz 2 e desbloqueiam todos os 4 Especialistas permanentemente!',
          });
        } else {
          setActiveDialog({
            ...it,
            speakerName: 'Sky & Brandon · Arena da Fonte Rubra',
            text: 'Os 4 Especialistas (Sky, Brandon, Timmy e Riven) já estão desbloqueados na Seleção de Equipe e na exploração livre (Nv. 5+). Quer repetir o treino tático amistoso na arena?',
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
        if (ch5Stage < 1 && !specialistsUnlocked) {
          setActiveDialog({
            ...it,
            speakerName: 'Alerta · Preparação em Alfea',
            text: 'Antes da emboscada de Nephrite, fale com Stella no Salão Principal de Alfea ou conclua o Desafio da Arena na Fonte Rubra para liberar os 4 Especialistas!',
          });
          synthAudio.playSfx('select');
          return;
        }
        keysRef.current.clear();
        setActiveDialog(null);
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setCh5DialogIdx(0);
        setCh5Cutscene('act2');
        synthAudio.playSfx('cutin');
        return;
      } else if (it.kind === 'ch6_rainbow_crystals') {
        if (ch5Stage < 3) {
          setActiveDialog({
            ...it,
            speakerName: 'Os Sete Cristais Arco-Íris',
            text: 'Os cristais estão adormecidos aguardando a derrota de Nephrite! Conclua primeiro o Capítulo 5 no Pátio de Alfea.',
          });
          synthAudio.playSfx('select');
          return;
        }
        keysRef.current.clear();
        setActiveDialog(null);
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setCh6DialogIdx(0);
        setCh6Cutscene('act1');
        synthAudio.playSfx('cutin');
        return;
      } else if (it.kind === 'ch7_act1_mirta') {
        if (!chapter6Completed) {
          setActiveDialog({
            ...it,
            speakerName: 'Mirta',
            text: 'Shh! Ainda não está na hora — conclua primeiro o Capítulo 6 em Tóquio para que a invasão à Torre Nebulosa comece!',
          });
          synthAudio.playSfx('select');
          return;
        }
        if (ch7Stage >= 1) {
          setActiveDialog({
            ...it,
            speakerName: 'Mesa de Alquimia de Mirta',
            text: 'Os livros de feitiços de Mirta ainda estão abertos aqui. Flora já a levou em segurança para Alfea — siga até a Câmara do Coração pelo portal roxo!',
          });
          synthAudio.playSfx('select');
          return;
        }
        keysRef.current.clear();
        setActiveDialog(null);
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setCh7DialogIdx(0);
        setCh7Cutscene('act1');
        synthAudio.playSfx('cutin');
        return;
      } else if (it.kind === 'ch7_act2_zoisite') {
        if (!chapter6Completed) {
          setActiveDialog({
            ...it,
            speakerName: 'Selo da Câmara do Coração',
            text: 'Uma aura sombria pulsa no selo central, mas ainda adormecida. Conclua o Capítulo 6 em Tóquio primeiro!',
          });
          synthAudio.playSfx('select');
          return;
        }
        if (chapter7Completed) {
          setActiveDialog({
            ...it,
            speakerName: 'Câmara do Coração (Purificada)',
            text: 'A Semente das Trevas de Zoisite já foi estilhaçada aqui! Os Cristais Arco-Íris ressoam apontando para Tóquio — o caminho para o Capítulo 8 está aberto!',
          });
          synthAudio.playSfx('select');
          return;
        }
        keysRef.current.clear();
        setActiveDialog(null);
        setShowLeaderPicker(false);
        setShowMiniMap(false);
        setShowInventoryModal(false);
        setCh7DialogIdx(0);
        setCh7Cutscene('act2');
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
        if (it.chestArtifactId && isArtifactId(it.chestArtifactId)) {
          const nextOwned = addOwnedArtifact(it.chestArtifactId, 1);
          ownedArtifactsRef.current = nextOwned;
          setOwnedArtifacts(nextOwned);
          const artDef = getArtifactById(it.chestArtifactId);
          if (artDef) {
            rewardParts.push(`${artDef.iconGlyph} ${artDef.name}`);
          }
        }
        if (next.length >= 5) {
          tryUnlockAchievement('cacador_tesouros');
        }
        if (rewardParts.length > 0) {
          showToast(`Baú aberto: ${rewardParts.join(' · ')}`);
        }
        synthAudio.playSfx('chest_open');
      } else if (it.kind === 'training') {
        grantCoins(20);
        synthAudio.playSfx('pair');
      } else if (it.kind === 'seal') {
        if (cloudTowerUnsealedRef.current) {
          if (!cloudTowerGateOpenedRef.current) {
            saveCloudTowerGateOpened(true);
            setCloudTowerGateOpened(true);
            cloudTowerGateOpenedRef.current = true;
            showToast('Barreira roxa da Torre Nebulosa quebrada! Caminho liberado!');
          }
          synthAudio.playSfx('victory');
          setActiveDialog({
            ...it,
            speakerName: 'Portões da Torre Nebulosa (Desbloqueados!)',
            text: 'As 3 Chaves de Luz (Floresta Negra, Fonte Rubra e Escritório de Alfea) ressoaram em uníssono e dissolveram a barreira roxa! O caminho para dentro da Torre Nebulosa está aberto!',
          });
        } else {
          const curKeys = getCollectedLightKeys({
            specialistsUnlocked,
            defeatedBossIds: defeatedBossIdsRef.current,
            faragondaKeyCollected: faragondaKeyRef.current,
            chapter6Completed,
          });
          const missing = curKeys.keys
            .filter((k) => !k.collected)
            .map((k) => `• ${k.label}: ${k.sourceHint}`)
            .join(' ');
          synthAudio.playSfx('guard_shield');
          setActiveDialog({
            ...it,
            speakerName: `Barreira da Torre Nebulosa (${curKeys.collectedCount}/3 Chaves)`,
            text: `Uma barreira mágica roxa sela os portões principais. Falta reunir: ${missing}`,
          });
        }
        return;
      } else {
        synthAudio.playSfx('select');
      }
      setActiveDialog(it);
    },
    [ch5Stage, ch7Stage, chapter6Completed, chapter7Completed, grantCoins, onInventoryChange, showToast, specialistsUnlocked]
  );

  const openSquadSelectForEncounter = useCallback((monster: OverworldMonsterSpawn) => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setShowSaveModal(false);
    setCh5Cutscene(null);
    setCh6Cutscene(null);
    setCh7Cutscene(null);
    setPendingAction(null);
    setPendingArenaMission(null);
    setPendingCh5Battle(false);
    setPendingCh6Battle(false);
    setPendingCh7Battle(false);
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
    setShowSaveModal(false);
    setCh5Cutscene(null);
    setCh6Cutscene(null);
    setCh7Cutscene(null);
    setPendingAction(null);
    setPendingEncounter(null);
    setPendingCh5Battle(false);
    setPendingCh6Battle(false);
    setPendingCh7Battle(false);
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
      setShowInventoryModal(false);
      setShowSaveModal(false);
      setPendingAction(null);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      setActiveCh5Battle(false);
      setActiveCh6Battle(false);
      setActiveCh7Battle(false);
      const isBossEncounter =
        monster.encounterTier === 'forest_boss' || monster.encounterTier === 'cloud_tower';
      synthAudio.setBgmMode(resolveOverworldBgmMode(mapIdRef.current, true, isBossEncounter));

      const prog = owProgressRef.current;
      const allies = chosenSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, idx % 2 === 0 ? 1 : 2, Math.min(5, idx + (chosenSquad.length <= 4 ? 1 : 0)), prog)
      );
      const freshUnits = createOverworldEncounterUnits(monster.encounterTier, allies);
      battleStartUnitsRef.current = cloneRetryUnits(freshUnits);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setUndoMove(null);
      setInspectedUnitId(null);
      setShowBattlePauseModal(false);
      setActiveEncounter(monster);
      triggerBattleTransformations(freshUnits);
      showToast(`Batalha Iniciada! ${monster.label}`);
    },
    [showToast, triggerBattleTransformations]
  );

  const startArenaMission = useCallback(
    (mission: RedFountainMissionDef, chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setShowSaveModal(false);
      setPendingAction(null);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveCh5Battle(false);
      setActiveCh6Battle(false);
      setActiveCh7Battle(false);
      setActiveArenaMission(mission);
      synthAudio.setBgmMode('battle');

      const prog = owProgressRef.current;
      const arenaSquad = chosenSquad
        .filter((hid) => OVERWORLD_HEROES.some((h) => h.id === hid))
        .slice(0, 4);
      const effectiveSquad: PlayableSquadId[] =
        arenaSquad.length > 0 ? arenaSquad : ['bunny', 'bloom', 'rei', 'musa'];
      const allies = effectiveSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, idx % 2 === 0 ? 1 : 2, Math.min(5, idx + 1), prog)
      );
      const freshUnits = createRedFountainArenaUnits(mission, allies);
      battleStartUnitsRef.current = cloneRetryUnits(freshUnits);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setUndoMove(null);
      setInspectedUnitId(null);
      setShowBattlePauseModal(false);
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
      triggerBattleTransformations(freshUnits);
      showToast(`Arena da Fonte Rubra: ${mission.title}`);
    },
    [showToast, triggerBattleTransformations]
  );

  const openSquadSelectForCh5 = useCallback(() => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setShowSaveModal(false);
    setPendingAction(null);
    setPendingEncounter(null);
    setPendingArenaMission(null);
    setPendingCh6Battle(false);
    setPendingCh7Battle(false);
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
      setShowInventoryModal(false);
      setShowSaveModal(false);
      setPendingAction(null);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      setPendingCh5Battle(false);
      setActiveCh5Battle(true);
      setActiveCh6Battle(false);
      setActiveCh7Battle(false);
      setMapId('patio_alfea');
      synthAudio.setBgmMode('tactical_boss');

      const prog = owProgressRef.current;
      const limitedSquad = chosenSquad.slice(0, 4);
      const allies = limitedSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, 1, Math.min(5, idx + 1), prog)
      );
      const freshUnits = createChapter5BattleUnits(allies);
      battleStartUnitsRef.current = cloneRetryUnits(freshUnits);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setUndoMove(null);
      setInspectedUnitId(null);
      setShowBattlePauseModal(false);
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
      triggerBattleTransformations(freshUnits);
      showToast('Batalha do Capítulo 5! Tuxedo Mask se juntou como Aliado Convidado!');
    },
    [showToast, triggerBattleTransformations]
  );

  const openSquadSelectForCh6 = useCallback(() => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setShowSaveModal(false);
    setPendingAction(null);
    setPendingEncounter(null);
    setPendingArenaMission(null);
    setPendingCh5Battle(false);
    setPendingCh7Battle(false);
    setCh6Cutscene(null);
    saveChapter6Stage(ch6Stage < 1 ? 1 : ch6Stage);
    setCh6Stage((prev) => (prev < 1 ? 1 : prev));
    synthAudio.playSfx('cutin');
    setPendingCh6Battle(true);
  }, [ch6Stage]);

  const startChapter6Battle = useCallback(
    (chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setShowSaveModal(false);
      setPendingAction(null);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      setPendingCh5Battle(false);
      setActiveCh5Battle(false);
      setPendingCh6Battle(false);
      setActiveCh6Battle(true);
      setActiveCh7Battle(false);
      setMapId('parque_portal_tokyo');
      synthAudio.setBgmMode('tactical_boss');

      const prog = owProgressRef.current;
      const limitedSquad = chosenSquad.slice(0, 4);
      const allies = limitedSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, 1, Math.min(5, idx + 1), prog)
      );
      const freshUnits = createChapter6BattleUnits(allies);
      battleStartUnitsRef.current = cloneRetryUnits(freshUnits);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setUndoMove(null);
      setInspectedUnitId(null);
      setShowBattlePauseModal(false);
      setActiveEncounter({
        id: 'ch6_battle_rainbow',
        kind: 'jadeite',
        label: 'Cap. 6 — Os 7 Cristais Arco-Íris',
        encounterTier: 'cloud_tower',
        baseX: 760,
        baseY: 292,
        patrolRadiusX: 0,
        patrolRadiusY: 0,
        speed: 0,
        phaseOffset: 0,
      });
      triggerBattleTransformations(freshUnits);
      showToast('Batalha do Capítulo 6! Tuxedo Mask luta ao seu lado!');
    },
    [showToast, triggerBattleTransformations]
  );

  const openSquadSelectForCh8 = useCallback(() => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setShowSaveModal(false);
    setPendingAction(null);
    setPendingEncounter(null);
    setPendingArenaMission(null);
    setPendingCh5Battle(false);
    setPendingCh6Battle(false);
    setPendingCh7Battle(false);
    setCh8Cutscene(null);
    if (ch8StageRef.current < 2) {
      saveChapter8Stage(2);
      setCh8Stage(2);
      ch8StageRef.current = 2;
    }
    synthAudio.playSfx('cutin');
    setPendingCh8Battle(true);
  }, []);

  const startChapter8Battle = useCallback(
    (chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setShowSaveModal(false);
      setPendingAction(null);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      setPendingCh5Battle(false);
      setActiveCh5Battle(false);
      setPendingCh6Battle(false);
      setActiveCh6Battle(false);
      setPendingCh7Battle(false);
      setActiveCh7Battle(false);
      setPendingCh8Battle(false);
      setActiveCh8Battle(true);
      setMapId('ruas_juuban');
      synthAudio.setBgmMode('tactical_boss');

      const prog = owProgressRef.current;
      const limitedSquad = chosenSquad.slice(0, 5);
      const allies = limitedSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, 1, Math.min(5, idx), prog)
      );
      const freshUnits = createChapter8BattleUnits(allies);
      battleStartUnitsRef.current = cloneRetryUnits(freshUnits);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setUndoMove(null);
      setInspectedUnitId(null);
      setShowBattlePauseModal(false);
      setActiveEncounter({
        id: 'ch8_battle_kunzite',
        kind: 'dark_specter',
        label: 'Cap. 8 — Kunzite nas Ruas de Juuban',
        encounterTier: 'cloud_tower',
        baseX: 640,
        baseY: 416,
        patrolRadiusX: 0,
        patrolRadiusY: 0,
        speed: 0,
        phaseOffset: 0,
      });
      triggerBattleTransformations(freshUnits);
      showToast('Batalha do Capítulo 8! Detenham Kunzite nas Ruas de Juuban!');
    },
    [showToast, triggerBattleTransformations]
  );

  const openSquadSelectForCh7 = useCallback(() => {
    keysRef.current.clear();
    setActiveDialog(null);
    setShowLeaderPicker(false);
    setShowMiniMap(false);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setShowSaveModal(false);
    setPendingAction(null);
    setPendingEncounter(null);
    setPendingArenaMission(null);
    setPendingCh5Battle(false);
    setPendingCh6Battle(false);
    setCh7Cutscene(null);
    saveChapter7Stage(ch7Stage < 2 ? 2 : ch7Stage);
    setCh7Stage((prev) => (prev < 2 ? 2 : prev));
    synthAudio.playSfx('cutin');
    setPendingCh7Battle(true);
  }, [ch7Stage]);

  const startChapter7Battle = useCallback(
    (chosenSquad: PlayableSquadId[]) => {
      keysRef.current.clear();
      setActiveDialog(null);
      setShowLeaderPicker(false);
      setShowMiniMap(false);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setShowSaveModal(false);
      setPendingAction(null);
      setPendingEncounter(null);
      setPendingArenaMission(null);
      setActiveArenaMission(null);
      setPendingCh5Battle(false);
      setActiveCh5Battle(false);
      setPendingCh6Battle(false);
      setActiveCh6Battle(false);
      setPendingCh7Battle(false);
      setActiveCh7Battle(true);
      setMapId('coracao_torre_nebulosa');
      synthAudio.setBgmMode('tactical_boss');

      const prog = owProgressRef.current;
      const limitedSquad = chosenSquad.slice(0, 5);
      const allies = limitedSquad.map((hid, idx) =>
        buildOverworldHeroUnit(hid, 1, Math.min(5, idx), prog)
      );
      const freshUnits = createChapter7BattleUnits(allies);
      battleStartUnitsRef.current = cloneRetryUnits(freshUnits);
      setUnits(freshUnits);
      setTurnNumber(1);
      setPhase('player');
      setSelectedUnitId(freshUnits[0]?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setUndoMove(null);
      setInspectedUnitId(null);
      setShowBattlePauseModal(false);
      setActiveEncounter({
        id: 'ch7_battle_zoisite',
        kind: 'dark_specter',
        label: 'Cap. 7 — Zoisite & Icy na Câmara do Coração',
        encounterTier: 'cloud_tower',
        baseX: 640,
        baseY: 416,
        patrolRadiusX: 0,
        patrolRadiusY: 0,
        speed: 0,
        phaseOffset: 0,
      });
      triggerBattleTransformations(freshUnits);
      showToast('Batalha do Capítulo 7! Derrote Zoisite, Icy e suas sentinelas!');
    },
    [showToast, triggerBattleTransformations]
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
      localCoinsRef.current = res.coins;
      onCoinsChange?.(res.coins);
      setLocalInventory(res.inventory);
      onInventoryChange?.(res.inventory);
      synthAudio.playSfx('coin');
      showToast(`Comprou ${res.item.name}!`);
    },
    [localCoins, localInventory, onCoinsChange, onInventoryChange, showToast]
  );

  const handleBuyArtifactFromMagixShop = useCallback(
    (artifactId: ArtifactId) => {
      const res = buyArtifactPure(localCoins, ownedArtifactsRef.current, artifactId);
      if (!res.ok || !res.artifact) {
        synthAudio.playSfx('hit');
        showToast('Moedas insuficientes!');
        return;
      }
      setLocalCoins(res.coins);
      localCoinsRef.current = res.coins;
      onCoinsChange?.(res.coins);
      ownedArtifactsRef.current = res.owned;
      setOwnedArtifacts(res.owned);
      saveOwnedArtifacts(res.owned);
      synthAudio.playSfx('coin');
      showToast(`Adquiriu o artefato ${res.artifact.name}!`);
    },
    [localCoins, onCoinsChange, showToast]
  );

  const inventoryAllies = useMemo(() => {
    if (activeEncounter) {
      return units.filter((u) => u.faction === 'ally');
    }
    return squadIds.map((hid) => {
      const base = buildOverworldHeroUnit(hid, 0, 0, owProgress, 'bag', equippedArtifacts);
      return {
        ...base,
        hp: Math.max(1, Math.round((base.maxHp * partyHpPct) / 100)),
        mp: Math.max(0, Math.round((base.maxMp * partyMpPct) / 100)),
      };
    });
  }, [activeEncounter, equippedArtifacts, owProgress, partyHpPct, partyMpPct, squadIds, units]);

  const handleUseOverworldItem = useCallback(
    (itemId: string, allyId: string) => {
      const item = localInventory.find((it) => it.id === itemId && it.quantity > 0);
      if (!item) return;

      if (activeEncounter) {
        const actor = unitsRef.current.find(
          (u) => u.id === selectedIdRef.current && u.faction === 'ally' && u.hp > 0
        );
        const target = unitsRef.current.find(
          (u) => u.id === allyId && u.faction === 'ally' && u.hp > 0
        );
        if (!target || (actor && actor.hasActed)) return;
        if (actor && !isAllyInBattleItemRange(actor, target)) {
          showToast('Fora de alcance! Use na própria unidade ou aliada adjacente (alcance 1).');
          return;
        }
        const nextInv = consumeInventoryItem(localInventory, itemId);
        setLocalInventory(nextInv);
        onInventoryChange?.(nextInv);
        synthAudio.playSfx('heal');

        const applied = applyItemToUnit(target, item);
        setUnits((prev) =>
          prev.map((u) => {
            if (u.id === target.id) {
              return actor && actor.id === u.id
                ? { ...applied.unit, hasMoved: true, hasActed: true }
                : applied.unit;
            }
            if (actor && u.id === actor.id) {
              return { ...u, hasMoved: true, hasActed: true };
            }
            return u;
          })
        );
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
        const hpGain = item.healHp > 0 ? Math.max(12, Math.round((item.healHp / 100) * 55)) : 0;
        const mpGain = (item.healMp ?? 0) > 0 ? Math.max(12, Math.round(((item.healMp ?? 0) / 80) * 55)) : 0;
        if (hpGain === 0 && mpGain === 0 && !item.purifies) {
          return;
        }
        if (
          (hpGain === 0 || partyHpPct >= 100) &&
          (mpGain === 0 || partyMpPct >= 100) &&
          !item.purifies
        ) {
          showToast('Toda a equipe já está com HP/MP cheios!');
          return;
        }
        const nextInv = consumeInventoryItem(localInventory, itemId);
        setLocalInventory(nextInv);
        onInventoryChange?.(nextInv);
        synthAudio.playSfx('heal');

        const nextHpPct = Math.min(100, partyHpPct + hpGain);
        const nextMpPct = Math.min(100, partyMpPct + mpGain);
        setPartyHpPct(nextHpPct);
        setPartyMpPct(nextMpPct);
        const parts: string[] = [];
        if (hpGain > 0) parts.push(`HP ${nextHpPct}%`);
        if (mpGain > 0) parts.push(`MP ${nextMpPct}%`);
        if (item.purifies) parts.push('Purificado');
        showToast(`${item.name} em toda a equipe! ${parts.join(' · ')}`);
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
      if (
        encounterRef.current ||
        showShopRef.current ||
        showInventoryRef.current ||
        ch5CutsceneRef.current ||
        ch6CutsceneRef.current ||
        ch7CutsceneRef.current ||
        ch8CutsceneRef.current
      )
        return;
      if (k === 'e' || k === ' ' || k === 'enter') {
        if (activeDialogRef.current) {
          e.preventDefault();
          setActiveDialog(null);
          return;
        }
        const map = OVERWORLD_MAPS[mapIdRef.current];
        const p = playerRef.current;
        const near = findNearbyInteractable(map, p.x, p.y);
        if (near) {
          e.preventDefault();
          triggerInteractable(near);
          return;
        }
        // Fallback: open short ambient speech bubble for the closest strolling NPC
        const ambList = getAmbientNpcsForMap(map.id);
        let closestAmb: AmbientNpcDef | null = null;
        let closestDist = 92;
        for (const amb of ambList) {
          const st = computeAmbientNpcState(amb, simTimeRef.current);
          const d = Math.hypot(p.x - st.x, p.y - st.y);
          if (d <= closestDist) {
            closestAmb = amb;
            closestDist = d;
          }
        }
        if (closestAmb) {
          e.preventDefault();
          const idx = ambientLineIndexRef.current.get(closestAmb.id) ?? 0;
          const line = closestAmb.lines[idx % closestAmb.lines.length];
          ambientLineIndexRef.current.set(closestAmb.id, idx + 1);
          ambientBubbleRef.current = {
            npcId: closestAmb.id,
            text: line,
            color: closestAmb.labelColor,
            expiresAt: performance.now() + 5200,
          };
          synthAudio.playSfx('select');
        }
        return;
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        tapGoalRef.current = null;
        keysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const clearAllKeys = () => {
      keysRef.current.clear();
    };
    const onVisibility = () => {
      if (document.hidden) keysRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAllKeys);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAllKeys);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [triggerInteractable]);

  // ===== TACTICAL 10×6 BATTLE ACTIONS =====
  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId && u.hp > 0) ?? null,
    [units, selectedUnitId]
  );

  const inspectedUnit = useMemo(
    () => units.find((u) => u.id === inspectedUnitId && u.hp > 0) ?? null,
    [units, inspectedUnitId]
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

  const combatForecast = useMemo(
    () =>
      pendingAction
        ? buildCombatForecast(pendingAction, units, OVERWORLD_BATTLE_MAP_CONFIG)
        : null,
    [pendingAction, units]
  );

  useEffect(() => {
    if (!activeEncounter || phase !== 'player') {
      setPendingAction(null);
    }
  }, [activeEncounter, phase]);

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
        const isCh6 = activeCh6Ref.current;
        const isCh7 = activeCh7Ref.current;
        const isCh8 = activeCh8Ref.current;
        const reward = isCh8
          ? 340
          : isCh7
          ? 280
          : isCh6
          ? 220
          : isCh5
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
        const totalAlliesCount = nextUnits.filter((u) => u.faction === 'ally').length;
        const allAlliesAlive = totalAlliesCount > 0 && aliveAllies.length === totalAlliesCount;
        for (const achId of evaluateBattleVictoryAchievements({
          isArenaMission: Boolean(arenaMission),
          allAlliesAlive,
        })) {
          tryUnlockAchievement(achId);
        }
        if (enc && !arenaMission && !isCh5 && !isCh6 && !isCh7 && !isCh8) {
          setDefeatedMonsterIds((prev) => (prev.includes(enc.id) ? prev : [...prev, enc.id]));
          if (isPersistentBossId(enc.id) || enc.encounterTier === 'forest_boss') {
            const nextBosses = markBossDefeated(enc.id, defeatedBossIdsRef.current);
            setDefeatedBossIds(nextBosses);
            defeatedBossIdsRef.current = nextBosses;
          }
        }
        const defeatedEnemies = nextUnits.filter((u) => u.faction === 'enemy');
        const activeHeroIds = nextUnits
          .filter(
            (u) =>
              u.faction === 'ally' &&
              (u.templateId !== 'tuxedo_mask' || isCh6 || tuxedoUnlocked) &&
              (u.templateId !== 'mirta' || mirtaUnlocked)
          )
          .map((u) => overworldTemplateToHeroId(u.templateId))
          .filter((id): id is PlayableSquadId => id !== null);
        const xpRes = grantOverworldSquadXp(owProgressRef.current, activeHeroIds, defeatedEnemies);
        setOwProgress(xpRes.progress);
        saveOverworldProgress(xpRes.progress);

        const totalHp = aliveAllies.reduce((s, u) => s + u.hp, 0);
        const totalMaxHp = Math.max(1, aliveAllies.reduce((s, u) => s + u.maxHp, 0));
        const totalMp = aliveAllies.reduce((s, u) => s + u.mp, 0);
        const totalMaxMp = Math.max(1, aliveAllies.reduce((s, u) => s + u.maxMp, 0));
        setPartyHpPct(arenaMission || isCh5 || isCh6 || isCh7 || isCh8 ? 100 : Math.round((totalHp / totalMaxHp) * 100));
        setPartyMpPct(arenaMission || isCh5 || isCh6 || isCh7 || isCh8 ? 100 : Math.round((totalMp / totalMaxMp) * 100));
        battleGraceRef.current = performance.now() + 1800;
        synthAudio.playSfx('victory');
        if (xpRes.levelUps.length > 0) {
          window.setTimeout(() => synthAudio.playSfx('level_up'), 680);
        }
        synthAudio.setBgmMode(resolveOverworldBgmMode(mapIdRef.current, false));
        setActiveEncounter(null);
        setActiveArenaMission(null);
        setActiveCh5Battle(false);
        setActiveCh6Battle(false);
        setActiveCh7Battle(false);
        setActiveCh8Battle(false);

        if (isCh8) {
          triggerAutoSave('Vitória Parcial (Cap. 8)', {
            coins: localCoinsRef.current + reward,
            progress: xpRes.progress,
            chapter7Completed: true,
          });
          showToast(`Ofensiva de Kunzite contida em Juuban! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
          return true;
        }

        if (isCh7) {
          saveChapter7Stage(3);
          setCh7Stage(3);
          ch7StageRef.current = 3;
          setChapter7Completed(true);
          chapter7CompletedRef.current = true;
          const nextBosses = markBossDefeated('ch7_boss_zoisite', defeatedBossIdsRef.current);
          setDefeatedBossIds(nextBosses);
          defeatedBossIdsRef.current = nextBosses;
          onChapter7Completed?.();
          setCh7DialogIdx(0);
          setCh7Cutscene('act3');
          triggerAutoSave('Vitória (Cap. 7)', {
            coins: localCoinsRef.current + reward,
            progress: xpRes.progress,
            chapter7Completed: true,
          });
          showToast(`Vitória no Capítulo 7! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
          return true;
        }

        if (isCh6) {
          saveChapter6Stage(2);
          saveTuxedoUnlocked(true);
          setCh6Stage(2);
          setChapter6Completed(true);
          chapter6CompletedRef.current = true;
          setTuxedoUnlocked(true);
          const nextBosses = markBossDefeated('ch6_boss_jadeite', defeatedBossIdsRef.current);
          setDefeatedBossIds(nextBosses);
          defeatedBossIdsRef.current = nextBosses;
          onChapter6Completed?.();
          setCh6DialogIdx(0);
          setCh6Cutscene('act2');
          const keysNow = getCollectedLightKeys({
            specialistsUnlocked,
            defeatedBossIds: nextBosses,
            faragondaKeyCollected: faragondaKeyRef.current,
            chapter6Completed: true,
          });
          triggerAutoSave('Vitória (Cap. 6)', {
            coins: localCoinsRef.current + reward,
            progress: xpRes.progress,
            lightKeysCount: keysNow.collectedCount,
            chapter6Completed: true,
          });
          showToast(
            keysNow.allCollected
              ? `Vitória no Cap. 6! Tuxedo Mask desbloqueado + 3/3 Chaves! Torre Nebulosa aberta!`
              : `Vitória no Cap. 6! Tuxedo Mask desbloqueado! (${keysNow.collectedCount}/3 Chaves de Luz)`
          );
          return true;
        }

        if (isCh5) {
          saveChapter5Stage(3);
          setCh5Stage(3);
          ch5StageRef.current = 3;
          const nextBosses = markBossDefeated('ch5_boss_nephrite', defeatedBossIdsRef.current);
          setDefeatedBossIds(nextBosses);
          defeatedBossIdsRef.current = nextBosses;
          onChapter5Completed?.();
          setCh5DialogIdx(0);
          setCh5Cutscene('act4');
          triggerAutoSave('Vitória (Cap. 5)', {
            coins: localCoinsRef.current + reward,
            progress: xpRes.progress,
            chapter5Completed: true,
          });
          showToast(`Vitória no Capítulo 5! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
          return true;
        }

        if (arenaMission) {
          saveRedFountainStage(3);
          setRedFountainStage(3);
          if (!specialistsUnlocked) {
            saveSpecialistsUnlocked(true);
            setSpecialistsUnlocked(true);
            specialistsUnlockedRef.current = true;
            const keysNow = getCollectedLightKeys({
              specialistsUnlocked: true,
              defeatedBossIds: defeatedBossIdsRef.current,
              faragondaKeyCollected: faragondaKeyRef.current,
              chapter6Completed,
            });
            setActiveDialog({
              id: 'rf_unlock_celebration',
              label: 'Especialistas Desbloqueados',
              x: 640,
              y: 410,
              radius: 0,
              kind: 'dialogue',
              speakerName: 'Especialistas Desbloqueados! · Chave de Luz 2 Obtida',
              text: `Vitória incrível no treino tático! Vocês receberam a Chave de Luz 2 (Fonte Rubra — ${keysNow.collectedCount}/3 Chaves) e desbloqueou permanentemente Sky, Brandon, Timmy e Riven na Seleção de Equipe e como líderes de exploração livre (Nível 5 com a 1ª habilidade liberada)!`,
            });
            triggerAutoSave('Vitória (Fonte Rubra)', {
              coins: localCoinsRef.current + reward,
              progress: xpRes.progress,
              lightKeysCount: keysNow.collectedCount,
            });
            showToast(
              `Sky, Brandon, Timmy e Riven desbloqueados! Chave de Luz 2 obtida! +${reward} 🪙`
            );
          } else {
            triggerAutoSave('Vitória (Arena)', {
              coins: localCoinsRef.current + reward,
              progress: xpRes.progress,
            });
            showToast(`Treino amistoso concluído! +${reward} 🪙 · +${xpRes.xpPerHero} XP`);
          }
          return true;
        }

        triggerAutoSave('Vitória em Batalha', {
          coins: localCoinsRef.current + reward,
          progress: xpRes.progress,
        });

        if (enc?.encounterTier === 'forest_boss') {
          showToast(`Guardião Corrompido derrotado! Chave de Luz da Floresta Negra obtida! +${reward} 🪙`);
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
        const wasCh6 = activeCh6Ref.current;
        const wasCh7 = activeCh7Ref.current;
        const wasCh8 = activeCh8Ref.current;
        synthAudio.playSfx('hit');
        setActiveEncounter(null);
        setActiveArenaMission(null);
        setActiveCh5Battle(false);
        setActiveCh6Battle(false);
        setActiveCh7Battle(false);
        setActiveCh8Battle(false);
        setPartyHpPct(100);
        setPartyMpPct(100);
        if (wasArena) {
          synthAudio.setBgmMode(resolveOverworldBgmMode(mapIdRef.current, false));
          setActiveDialog({
            id: 'rf_friendly_retry',
            label: 'Tentar Novamente',
            x: 640,
            y: 410,
            radius: 0,
            kind: 'dialogue',
            speakerName: 'Sky & Brandon · Treino Amistoso',
            text: 'Ótimo treino! Não desanimem — isso foi apenas um amistoso e toda a energia das heroínas foi restaurada. Ajustem sua equipe de 4 heroínas e tentem novamente quando quiserem!',
          });
          showToast('Bom treino! Energia restaurada — tentem novamente!');
        } else if (wasCh8) {
          playerRef.current = { x: 640, y: 380, dir: 'right', moving: false };
          setMapId('ruas_juuban');
          synthAudio.setBgmMode(resolveOverworldBgmMode('ruas_juuban', false));
          showToast('Kunzite resistiu — recupere suas forças nas Ruas de Juuban e tente novamente!');
        } else if (wasCh7) {
          playerRef.current = { x: 240, y: 400, dir: 'right', moving: false };
          setMapId('coracao_torre_nebulosa');
          synthAudio.setBgmMode(resolveOverworldBgmMode('coracao_torre_nebulosa', false));
          showToast('Zoisite resistiu — recupere suas forças e desafie-o novamente!');
        } else if (wasCh6) {
          playerRef.current = { x: 760, y: 340, dir: 'up', moving: false };
          setMapId('parque_portal_tokyo');
          synthAudio.setBgmMode(resolveOverworldBgmMode('parque_portal_tokyo', false));
          showToast('Recupere suas forças e proteja os Cristais Arco-Íris novamente!');
        } else if (wasCh5) {
          playerRef.current = { x: 640, y: 540, dir: 'up', moving: false };
          setMapId('patio_alfea');
          synthAudio.setBgmMode(resolveOverworldBgmMode('patio_alfea', false));
          showToast('Nephrite resistiu — recupere suas forças e desafie-o novamente!');
        } else {
          playerRef.current = { x: 640, y: 260, dir: 'down', moving: false };
          setMapId('patio_alfea');
          synthAudio.setBgmMode(resolveOverworldBgmMode('patio_alfea', false));
          showToast('Grupo derrotado — retornando a Alfea para descanso!');
        }
        return true;
      }
      return false;
    },
    [
      grantCoins,
      mirtaUnlocked,
      onChapter5Completed,
      onChapter6Completed,
      onChapter7Completed,
      showToast,
      specialistsUnlocked,
      triggerAutoSave,
      tryUnlockAchievement,
      tuxedoUnlocked,
    ]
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

    // Tick Burn, Poison, MP Drain and Regen at start of enemy turn
    for (const u of working) {
      if (u.faction !== 'enemy' || u.hp <= 0) continue;
      const tick = resolveTurnStartStatusEffects(u);
      if (tick.hpDamage > 0) u.hp = Math.max(0, u.hp - tick.hpDamage);
      if (tick.hpHeal > 0 && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + tick.hpHeal);
      if (tick.mpDrain > 0) u.mp = Math.max(0, u.mp - tick.mpDrain);
      if (tick.events.length > 0) {
        const bp = gridToScreen(u.x, u.y);
        tick.events.forEach((ev, idx) => {
          pushFloat(bp.x, bp.y - 52 - idx * 18, ev.label, ev.color);
        });
      }
    }
    setUnits(working.map((u) => ({ ...u })));
    if (checkBattleEnd(working)) {
      enemyTurnRunningRef.current = false;
      return;
    }

    const difficulty = loadSavedSettings().difficulty ?? 'normal';
    const targetFocusCounts: Record<string, number> = {};
    const freshlyAppliedAllyStatuses = new Set<string>();

    const enemyIds = working.filter((u) => u.faction === 'enemy' && u.hp > 0).map((u) => u.id);
    for (const eid of enemyIds) {
      if (!encounterRef.current) break;
      const enemy = working.find((u) => u.id === eid && u.hp > 0);
      if (!enemy) continue;

      // Real stun / freeze / paralysis skips BOTH move and action
      if (isUnitStunnedOrFrozen(enemy)) {
        const sp = gridToScreen(enemy.x, enemy.y);
        pushFloat(sp.x, sp.y - 60, getStunSkipLabel(enemy), '#FACC15');
        enemy.hasMoved = true;
        enemy.hasActed = true;
        setUnits(working.map((u) => ({ ...u })));
        await new Promise((r) => setTimeout(r, Math.max(220, Math.round(delayMs * 0.8))));
        continue;
      }

      const decision = computeOverworldEnemyDecision(
        enemy,
        working,
        HIKAWA_GRID_COLS,
        HIKAWA_GRID_ROWS,
        { difficulty, targetFocusCounts }
      );
      if (
        !isUnitRooted(enemy) &&
        (decision.moveX !== enemy.x || decision.moveY !== enemy.y)
      ) {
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
        const useSkill =
          decision.skill && canUnitUseSkill(enemy, decision.skill).allowed
            ? decision.skill
            : null;
        if (decision.skill && !useSkill && manhattan(enemy.x, enemy.y, tgt.x, tgt.y) > 1) {
          continue;
        }
        recordEnemyTargetFocus(targetFocusCounts, tgt.id);
        const aoeTiles = useSkill
          ? getAoeTiles(enemy.x, enemy.y, tgt.x, tgt.y, useSkill)
          : [{ x: tgt.x, y: tgt.y }];
        const hitAllies = working.filter(
          (u) => u.faction === 'ally' && u.hp > 0 && aoeTiles.some((t) => t.x === u.x && t.y === u.y)
        );
        const effAtk = getEffectiveStats(enemy);
        const isKunzite = enemy.templateId === 'kunzite';
        const kunziteVfx = isKunzite ? resolveKunziteVfxMeta(useSkill?.id) : null;
        if (isKunzite) {
          enemy.direction = tgt.x < enemy.x ? 'left' : tgt.x > enemy.x ? 'right' : enemy.direction;
          const poses = resolveKunzitePoseSequenceForSkill(
            useSkill?.id ?? 'kunzite_corte_prateado'
          );
          if (poses.length > 1) {
            // Tempestade de Lâminas Celestiais: Linha 3 Frame 0 (cast_orb) -> Frame 3 (shot)
            kunzitePoseRef.current.set(enemy.id, {
              pose: poses[0],
              untilMs: performance.now() + 260,
            });
            enemy.animTimer = 0.72;
            enemy.animState = 'cast';
            setUnits(working.map((u) => ({ ...u })));
            await new Promise((r) => setTimeout(r, 240));
            kunzitePoseRef.current.set(enemy.id, {
              pose: poses[1],
              untilMs: performance.now() + 520,
            });
          } else {
            kunzitePoseRef.current.set(enemy.id, {
              pose: poses[0],
              untilMs: performance.now() + 480,
            });
          }
        }
        const reducedMotionPref = Boolean(loadSavedSettings().reducedMotion);
        for (const a of hitAllies) {
          const tp = gridToScreen(a.x, a.y);
          // Real accuracy check: blind (-60%), hypnosis (-30%), illusion_blind (-25%), evasion
          const accRoll = rollAttackHits(enemy, useSkill ? 'skill' : 'melee', useSkill ?? undefined, a);
          if (!accRoll.hit) {
            pushFloat(tp.x, tp.y - 54, 'MISS / ERROU!', '#CBD5E1');
            continue;
          }
          const effDef = getEffectiveStats(a);
          const isPhysical = useSkill?.damageKind === 'physical' || !useSkill;
          const rawDmg = isKunzite
            ? Math.max(
                8,
                isPhysical
                  ? Math.round((useSkill ? useSkill.power * 0.45 : 0) + effAtk.atk * 0.85 - effDef.def * 0.45)
                  : Math.round((useSkill?.power ?? 20) + effAtk.mag * 0.52 - effDef.res * 0.48)
              )
            : Math.max(
                7,
                useSkill
                  ? Math.min(24, Math.round(useSkill.power + effAtk.mag * 0.42 - effDef.res * 0.45))
                  : Math.round(effAtk.atk * 0.92 - effDef.def * 0.38)
              );
          const dmg = scaleEnemyDamageByDifficulty(rawDmg, difficulty, 4);
          a.hp = Math.max(0, a.hp - dmg);
          a.hitFlashTimer = 0.24;

          if (useSkill?.lifestealPct && dmg > 0) {
            const healAmt = Math.max(1, Math.round((dmg * useSkill.lifestealPct) / 100));
            enemy.hp = Math.min(enemy.maxHp, enemy.hp + healAmt);
            const ep = gridToScreen(enemy.x, enemy.y);
            pushFloat(ep.x, ep.y - 62, `+${healAmt}`, '#4ADE80');
          }

          if (useSkill?.statusEffect && a.hp > 0 && useSkill.statusEffect.target === 'target') {
            const chance = useSkill.statusEffect.chance ?? 1;
            if (Math.random() <= chance) {
              const applied = applyStatusToUnit(a, useSkill.statusEffect);
              a.statusEffects = applied.statusEffects;
              a.stunned = applied.stunned;
              freshlyAppliedAllyStatuses.add(`${a.id}:${useSkill.statusEffect.id}`);
              pushFloat(
                tp.x,
                tp.y - 72,
                useSkill.statusEffect.id === 'cursed_constellation' ? '-20% RES/SPD' : useSkill.statusEffect.label,
                '#E879F9'
              );
            }
          } else if (useSkill?.statusEffect && useSkill.statusEffect.target === 'self') {
            const chance = useSkill.statusEffect.chance ?? 1;
            if (Math.random() <= chance) {
              const applied = applyStatusToUnit(enemy, useSkill.statusEffect);
              enemy.statusEffects = applied.statusEffects;
              enemy.stunned = applied.stunned;
            }
          }

          if (useSkill?.stunChance && a.hp > 0 && Math.random() < useSkill.stunChance) {
            const applied = applyStatusToUnit(a, {
              id: 'stunned',
              label: 'Atordoado',
              kind: 'debuff',
              turns: 1,
            });
            a.statusEffects = applied.statusEffects;
            a.stunned = true;
            freshlyAppliedAllyStatuses.add(`${a.id}:stunned`);
            pushFloat(tp.x, tp.y - 88, 'ATORDOADO!', '#FACC15');
          }

          if (useSkill?.knockbackTiles && a.hp > 0) {
            const movedTo = applySkillKnockback(
              enemy,
              a,
              useSkill.knockbackTiles,
              working,
              OVERWORLD_BATTLE_MAP_CONFIG
            );
            if (movedTo) {
              pushFloat(tp.x, tp.y - 90, 'EMPURRÃO!', '#FACC15');
            }
          }

          const sp = gridToScreen(enemy.x, enemy.y);
          burstsRef.current.push({
            sx: sp.x,
            sy: sp.y - 34,
            tx: tp.x,
            ty: tp.y - 30,
            color: isKunzite ? '#E2E8F0' : enemy.templateId === 'nephrite' ? '#A855F7' : '#C084FC',
            life: 0,
            maxLife: kunziteVfx?.durationSec ?? 0.34,
            vfxSkillId: kunziteVfx ? useSkill?.id : undefined,
          });
          pushFloat(tp.x, tp.y - 54, `-${dmg}`, '#FB7185');
        }
        if (isKunzite) {
          triggerHitJuice(
            combatJuiceRef.current,
            kunziteVfx?.hitJuice ?? 'light',
            reducedMotionPref
          );
        }
        if (useSkill) {
          enemy.mp = Math.max(0, enemy.mp - useSkill.mpCost);
          enemy.animTimer = Math.max(enemy.animTimer, 0.45);
          enemy.animState = 'cast';
        }
        synthAudio.playElementalSkillSfx(useSkill, enemy.templateId);
        setUnits(working.map((u) => ({ ...u })));
        await new Promise((r) => setTimeout(r, kunziteVfx?.hitJuice === 'supreme' ? Math.max(delayMs, 560) : delayMs));
      }
    }

    if (!checkBattleEnd(working)) {
      working = working.map((u) => {
        if (u.hp <= 0) return u;
        const tickedStatuses = u.statusEffects
          ?.map((s) =>
            u.faction === 'ally' && freshlyAppliedAllyStatuses.has(`${u.id}:${s.id}`)
              ? { ...s }
              : { ...s, turnsRemaining: s.turnsRemaining - 1 }
          )
          .filter((s) => s.turnsRemaining > 0);
        if (u.faction === 'ally') {
          let nextHp = u.hp;
          let nextMp = Math.min(
            u.maxMp,
            u.mp + ENEMY_MP_REGEN_PER_TURN + getArtifactMpRegenBonus(u.equippedArtifactId)
          );
          const tick = resolveTurnStartStatusEffects({
            hp: nextHp,
            maxHp: u.maxHp,
            mp: nextMp,
            maxMp: u.maxMp,
            statusEffects: tickedStatuses,
          });
          if (tick.hpDamage > 0) nextHp = Math.max(0, nextHp - tick.hpDamage);
          if (tick.hpHeal > 0 && nextHp > 0) nextHp = Math.min(u.maxHp, nextHp + tick.hpHeal);
          if (tick.mpDrain > 0) nextMp = Math.max(0, nextMp - tick.mpDrain);
          if (tick.events.length > 0) {
            const ap = gridToScreen(u.x, u.y);
            tick.events.forEach((ev, idx) => {
              pushFloat(ap.x, ap.y - 52 - idx * 18, ev.label, ev.color);
            });
          }
          const stillStunned = isUnitStunnedOrFrozen({
            statusEffects: tickedStatuses,
            stunned: false,
          });
          if (stillStunned && nextHp > 0) {
            const ap = gridToScreen(u.x, u.y);
            pushFloat(
              ap.x,
              ap.y - 72,
              getStunSkipLabel({ statusEffects: tickedStatuses, stunned: stillStunned }),
              '#FACC15'
            );
          }
          return {
            ...u,
            hp: nextHp,
            mp: nextMp,
            stunned: stillStunned,
            hasMoved: stillStunned,
            hasActed: stillStunned,
            statusEffects: tickedStatuses,
          };
        }
        const enemyStillStunned = isUnitStunnedOrFrozen({
          statusEffects: tickedStatuses,
          stunned: false,
        });
        return {
          ...u,
          stunned: enemyStillStunned,
          hasMoved: false,
          hasActed: false,
          mp: Math.min(u.maxMp, u.mp + ENEMY_MP_REGEN_PER_TURN),
          statusEffects: tickedStatuses,
        };
      });
      setUnits(working);
      if (checkBattleEnd(working)) {
        enemyTurnRunningRef.current = false;
        return;
      }
      setTurnNumber((n) => n + 1);
      setPhase('player');
      const first = working.find((u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed);
      if (first) {
        setSelectedUnitId(first.id);
        setActionMode('select');
      } else {
        // All surviving allies are stunned/frozen: continue cleanly into next enemy turn
        enemyTurnRunningRef.current = false;
        window.setTimeout(() => void runEnemyTurn(), 650);
        return;
      }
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
      if (!canUnitUseSkill(liveActor, skill).allowed) {
        return;
      }

      const sp = gridToScreen(liveActor.x, liveActor.y);
      const aoeTiles = skill
        ? getAoeTiles(liveActor.x, liveActor.y, targetX, targetY, skill)
        : [{ x: targetX, y: targetY }];

      if (skill?.type === 'heal') {
        const isSelfOnly = skill.maxRange === 0 || Boolean(skill.isSelfBuff);
        const tgt = isSelfOnly
          ? liveActor
          : next.find((u) => u.faction === 'ally' && u.hp > 0 && u.x === targetX && u.y === targetY);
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
          const healTargets = skill.aoeTargetAllies
            ? next.filter((a) => a.faction === 'ally' && a.hp > 0 && aoeTiles.some((t) => t.x === a.x && t.y === a.y))
            : [tgt];
          const healVfx = getHeroVfx4x4Meta(skill.id);
          for (const ht of healTargets) {
            const tp = gridToScreen(ht.x, ht.y);
            if ((skill.flatHeal ?? 0) > 0) {
              const heal = Math.round(
                (skill.flatHeal ?? 0) * getArtifactHealMultiplier(liveActor.equippedArtifactId)
              );
              ht.hp = Math.min(ht.maxHp, ht.hp + heal);
              pushFloat(tp.x, tp.y - 52, `+${heal}`, '#4ADE80');
            }
            if (skill.barrierAmount && skill.barrierAmount > 0) {
              ht.barrierHp = (ht.barrierHp ?? 0) + skill.barrierAmount;
              pushFloat(tp.x, tp.y - 68, `+${skill.barrierAmount} ESC`, '#67E8F9');
            }
            if (skill.cleanseDebuffs) {
              const cleansed = cleanseUnitDebuffs(ht);
              ht.statusEffects = cleansed.statusEffects;
              ht.stunned = cleansed.stunned;
              if (cleansed.removedCount > 0) {
                pushFloat(tp.x, tp.y - 82, 'PURIFICADO!', '#FEF08A');
              }
            }
            if (skill.statusEffect && skill.statusEffect.target === 'target') {
              const chance = skill.statusEffect.chance ?? 1;
              if (Math.random() <= chance) {
                const applied = applyStatusToUnit(ht, skill.statusEffect);
                ht.statusEffects = applied.statusEffects;
                ht.stunned = applied.stunned;
                pushFloat(tp.x, tp.y - 66, skill.statusEffect.label, '#67E8F9');
              }
            }
          }
          if (skill.statusEffect && skill.statusEffect.target === 'self') {
            const chance = skill.statusEffect.chance ?? 1;
            if (Math.random() <= chance) {
              const applied = applyStatusToUnit(liveActor, skill.statusEffect);
              liveActor.statusEffects = applied.statusEffects;
              liveActor.stunned = applied.stunned;
              pushFloat(sp.x, sp.y - 66, skill.statusEffect.label, '#FACC15');
            }
          }
          const tp = gridToScreen(tgt.x, tgt.y);
          burstsRef.current.push({
            sx: healVfx ? tp.x : sp.x,
            sy: healVfx ? tp.y - 30 : sp.y - 30,
            tx: tp.x,
            ty: tp.y - 30,
            color: healVfx?.glowColor ?? '#4ADE80',
            life: 0,
            maxLife: healVfx?.duration ?? 0.36,
            vfxSkillId: healVfx ? skill.id : undefined,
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
          const tp = gridToScreen(tgt.x, tgt.y);
          // Real accuracy check: blind (-60%), hypnosis (-30%), illusion_blind (-25%), mirror_evasion (-25%)
          const accRoll = rollAttackHits(liveActor, skill ? 'skill' : 'melee', skill ?? undefined, tgt);
          if (!accRoll.hit) {
            pushFloat(tp.x, tp.y - 56, 'MISS / ERROU!', '#CBD5E1');
            continue;
          }

          const effTgt = getEffectiveStats(tgt);
          let resUsed = effTgt.res;
          if (skill?.id === 'mars_mandalas_ardentes') {
            resUsed = Math.round(resUsed * 0.8);
          }
          const magArtMult = skill ? getArtifactMagDmgMultiplier(liveActor.equippedArtifactId) : 1;
          let dmg = Math.max(
            12,
            skill
              ? Math.round((skill.power + effActor.mag * 0.72 - resUsed * 0.42) * magArtMult)
              : Math.round(effActor.atk + 10 - effTgt.def * 0.35)
          );
          if (skill?.bonusVsDarkPct && isSpiritOrPossessed(tgt)) {
            dmg = Math.round(dmg * (1 + skill.bonusVsDarkPct / 100));
          }
          if (hasPassion && (!skill || skill.iconKey === 'flame' || skill.iconKey === 'sun')) {
            dmg = Math.round(dmg * 1.2);
          }
          const baseCrit = hasPassion ? 0.42 : 0.12;
          const artCritBonus = getArtifactCritBonusPct(liveActor.equippedArtifactId) / 100;
          const isCrit =
            Math.random() < Math.min(0.95, baseCrit + (skill?.critBonusPct ?? 0) / 100 + artCritBonus);
          if (isCrit) dmg = Math.round(dmg * 1.35);

          tgt.hp = Math.max(0, tgt.hp - dmg);
          tgt.hitFlashTimer = 0.25;

          if (skill?.lifestealPct && dmg > 0) {
            const healAmt = Math.max(1, Math.round((dmg * skill.lifestealPct) / 100));
            liveActor.hp = Math.min(liveActor.maxHp, liveActor.hp + healAmt);
            pushFloat(sp.x, sp.y - 62, `+${healAmt}`, '#4ADE80');
          }

          // Tuxedo Mask's Rosa Carmesim interrupts enemy buffs/charging
          if (skill?.id === 'tuxedo_rosa_carmesim' && tgt.hp > 0) {
            const hadBuff = Boolean(tgt.statusEffects?.some((s) => s.kind === 'buff'));
            tgt.statusEffects = (tgt.statusEffects ?? []).filter((s) => s.kind !== 'buff');
            if (hadBuff) {
              pushFloat(tp.x, tp.y - 74, 'INTERROMPIDO!', '#FB7185');
            }
          }
          if (skill?.statusEffect && tgt.hp > 0) {
            const chance = skill.statusEffect.chance ?? 1;
            if (skill.statusEffect.target === 'self') {
              if (Math.random() <= chance) {
                const applied = applyStatusToUnit(liveActor, skill.statusEffect);
                liveActor.statusEffects = applied.statusEffects;
                liveActor.stunned = applied.stunned;
              }
            } else if (Math.random() <= chance) {
              const applied = applyStatusToUnit(tgt, skill.statusEffect);
              tgt.statusEffects = applied.statusEffects;
              tgt.stunned = applied.stunned;
              pushFloat(
                tp.x,
                tp.y - 74,
                skill.statusEffect.id === 'def_down_20' ? '-20% DEF' : skill.statusEffect.label,
                skill.statusEffect.id === 'def_down_20' ? '#FDBA74' : '#E879F9'
              );
            }
          }
          if (skill?.stunChance && tgt.hp > 0 && Math.random() < skill.stunChance) {
            const applied = applyStatusToUnit(tgt, {
              id: 'stunned',
              label: 'Atordoado',
              kind: 'debuff',
              turns: 1,
            });
            tgt.statusEffects = applied.statusEffects;
            tgt.stunned = true;
            pushFloat(tp.x, tp.y - 88, 'ATORDOADO!', '#FACC15');
          }
          if (skill?.knockbackTiles && tgt.hp > 0) {
            const movedTo = applySkillKnockback(
              liveActor,
              tgt,
              skill.knockbackTiles,
              next,
              OVERWORLD_BATTLE_MAP_CONFIG
            );
            if (movedTo) {
              pushFloat(tp.x, tp.y - 90, 'EMPURRÃO!', '#FACC15');
            }
          }
          const hasBigImpact = isCrit || Boolean(skill?.isSupreme);
          const reducedMotion = Boolean(loadSavedSettings().reducedMotion);
          const juiceKind =
            tgt.hp === 0
              ? 'ko'
              : skill?.isSupreme
              ? 'supreme'
              : isCrit
              ? 'crit'
              : 'light';
          triggerHitJuice(combatJuiceRef.current, juiceKind, reducedMotion);
          pushFloat(
            tp.x,
            tp.y - 56,
            isCrit ? `CRÍTICO -${dmg}!` : `-${dmg}`,
            hasBigImpact ? '#FACC15' : '#F87171'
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
        synthAudio.playElementalSkillSfx(skill, liveActor.templateId);
        if (skill?.isSupreme) {
          window.setTimeout(() => synthAudio.playSfx('flash'), 120);
        }
      }

      if (skill) liveActor.mp = Math.max(0, liveActor.mp - skill.mpCost);
      liveActor.hasActed = true;
      liveActor.hasMoved = true;
      liveActor.animTimer = 0.45;
      liveActor.animState = skill ? 'cast' : 'melee';
      setUnits(next);
      setUndoMove(null);
      setActiveSkill(null);
      setActionMode('select');

      if (isLevel13SupremeSkill(skill)) {
        tryUnlockAchievement('poder_supremo');
      }

      if (!checkBattleEnd(next)) {
        const nextReady = next.find((u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed);
        if (nextReady) {
          setSelectedUnitId(nextReady.id);
        } else {
          window.setTimeout(() => void runEnemyTurn(), 320);
        }
      }
    },
    [checkBattleEnd, pushFloat, runEnemyTurn, tryUnlockAchievement, units]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * OVERWORLD_LOGICAL_W;
      const py = ((e.clientY - rect.top) / rect.height) * OVERWORLD_LOGICAL_H;

      // In free exploration, tapping/clicking an interactable (chest/NPC), warp (door/portal), or ambient NPC triggers directly
      if (!encounterRef.current) {
        if (
          !activeDialogRef.current &&
          !showShopRef.current &&
          !showInventoryRef.current &&
          !showLeaderRef.current &&
          !showMiniMapRef.current &&
          !showSaveModal &&
          !ch5CutsceneRef.current &&
          !ch6CutsceneRef.current &&
          !ch7CutsceneRef.current &&
          !ch8CutsceneRef.current
        ) {
          const curMap = OVERWORLD_MAPS[mapIdRef.current];

          // 1) Check real interactables (chests, NPCs, heal points, Magix shop, seals)
          let hitInteract: OverworldInteractable | null = null;
          let hitInteractDist = 66;
          for (const it of curMap.interactables) {
            const d = Math.hypot(px - it.x, py - it.y);
            if (d <= Math.max(it.radius + 14, 52) && d < hitInteractDist) {
              hitInteract = it;
              hitInteractDist = d;
            }
          }
          if (hitInteract) {
            triggerInteractable(hitInteract);
            return;
          }

          // 2) Check doors / portals / warps when player taps directly on them
          for (const w of curMap.warps) {
            const pad = 16;
            if (
              px >= w.x - pad &&
              px <= w.x + w.w + pad &&
              py >= w.y - pad &&
              py <= w.y + w.h + pad
            ) {
              if (w.requiresCloudTowerUnsealed && !cloudTowerUnsealedRef.current) {
                showToast('A barreira da Torre Nebulosa exige as 3 Chaves de Luz!');
                return;
              }
              const dest = resolveDynamicWarpDestination(curMap.id, w, returnSourceByMapRef.current);
              warpToMap(dest.targetMap, dest.spawnX, dest.spawnY, dest.spawnDir);
              return;
            }
          }

          // 3) Check ambient NPCs for short speech bubble
          const ambList = getAmbientNpcsForMap(mapIdRef.current);
          let hitNpc: AmbientNpcDef | null = null;
          let hitDist = 60;
          for (const amb of ambList) {
            const st = computeAmbientNpcState(amb, simTimeRef.current);
            const d = Math.hypot(px - st.x, py - (st.y - amb.displayHeight * 0.45));
            if (d <= hitDist) {
              hitNpc = amb;
              hitDist = d;
            }
          }
          if (hitNpc) {
            const idx = ambientLineIndexRef.current.get(hitNpc.id) ?? 0;
            const line = hitNpc.lines[idx % hitNpc.lines.length];
            ambientLineIndexRef.current.set(hitNpc.id, idx + 1);
            ambientBubbleRef.current = {
              npcId: hitNpc.id,
              text: line,
              color: hitNpc.labelColor,
              expiresAt: performance.now() + 5200,
            };
            synthAudio.playSfx('select');
          } else {
            ambientBubbleRef.current = null;
            // Tap-to-move on open walkable ground (clamped/slid by obstacles inside the 60 FPS loop)
            const gx = Math.max(24, Math.min(OVERWORLD_LOGICAL_W - 24, px));
            const gy = Math.max(24, Math.min(OVERWORLD_LOGICAL_H - 24, py));
            tapGoalRef.current = { x: gx, y: gy, stuckTimer: 0 };
            if (!loadSavedSettings().reducedMotion) {
              tapRipplesRef.current.push({
                x: gx,
                y: gy,
                life: 0.45,
                maxLife: 0.45,
                color: '#FACC15',
              });
              if (tapRipplesRef.current.length > 6) tapRipplesRef.current.shift();
            }
          }
        }
        return;
      }

      if (phase !== 'player' || battleTransformRef.current) return;
      const cell = screenToGrid(px, py);
      if (!cell) return;

      if (actionMode === 'inspect') {
        const clickedUnit = units.find((u) => u.hp > 0 && u.x === cell.x && u.y === cell.y);
        if (clickedUnit) {
          synthAudio.playSfx('select');
          setInspectedUnitId(clickedUnit.id);
        } else {
          setInspectedUnitId(null);
        }
        return;
      }

      const clickedAlly = units.find(
        (u) => u.faction === 'ally' && u.hp > 0 && u.x === cell.x && u.y === cell.y
      );
      if (actionMode === 'skill' && activeSkill?.type === 'heal' && selectedUnit && clickedAlly) {
        if (manhattan(selectedUnit.x, selectedUnit.y, cell.x, cell.y) <= activeSkill.maxRange) {
          const nextPending: PendingCombatAction = {
            attackerId: selectedUnit.id,
            targetId: clickedAlly.id,
            kind: 'skill',
            skill: activeSkill,
          };
          if (buildCombatForecast(nextPending, units, OVERWORLD_BATTLE_MAP_CONFIG)) {
            synthAudio.playSfx('select');
            setPendingAction(nextPending);
          } else {
            executeSkillOrAttack(selectedUnit, cell.x, cell.y, activeSkill);
          }
          return;
        }
      }
      if (clickedAlly && (actionMode === 'move' || !selectedUnit || clickedAlly.id !== selectedUnit.id)) {
        if (actionMode !== 'skill') {
          setPendingAction(null);
          setInspectedUnitId(null);
          setSelectedUnitId(clickedAlly.id);
          setActionMode('select');
          setActiveSkill(null);
          return;
        }
      }
      if (!selectedUnit || selectedUnit.hasActed) return;
      const dist = manhattan(selectedUnit.x, selectedUnit.y, cell.x, cell.y);
      if (actionMode === 'skill' && activeSkill) {
        if (dist >= activeSkill.minRange && dist <= activeSkill.maxRange) {
          const clickedEnemy = units.find(
            (u) => u.faction === 'enemy' && u.hp > 0 && u.x === cell.x && u.y === cell.y
          );
          const nextPending: PendingCombatAction = {
            attackerId: selectedUnit.id,
            targetId: clickedEnemy?.id ?? '',
            kind: 'skill',
            skill: activeSkill,
            targetTileOverride: activeSkill.type === 'aoe' ? { x: cell.x, y: cell.y } : undefined,
          };
          if (buildCombatForecast(nextPending, units, OVERWORLD_BATTLE_MAP_CONFIG)) {
            synthAudio.playSfx('select');
            setPendingAction(nextPending);
          } else if (clickedEnemy || activeSkill.type === 'aoe') {
            executeSkillOrAttack(selectedUnit, cell.x, cell.y, activeSkill);
          }
        }
        return;
      }
      if (actionMode === 'melee' && dist <= 2) {
        const clickedEnemy = units.find(
          (u) => u.faction === 'enemy' && u.hp > 0 && u.x === cell.x && u.y === cell.y
        );
        if (clickedEnemy) {
          const nextPending: PendingCombatAction = {
            attackerId: selectedUnit.id,
            targetId: clickedEnemy.id,
            kind: 'melee',
          };
          if (buildCombatForecast(nextPending, units, OVERWORLD_BATTLE_MAP_CONFIG)) {
            synthAudio.playSfx('select');
            setPendingAction(nextPending);
          } else {
            executeSkillOrAttack(selectedUnit, cell.x, cell.y, null);
          }
        }
        return;
      }
      const selectedEffMov =
        isUnitRooted(selectedUnit) || isUnitStunnedOrFrozen(selectedUnit)
          ? 0
          : getEffectiveStats(selectedUnit).mov;
      if (
        (actionMode === 'move' || actionMode === 'select') &&
        !selectedUnit.hasMoved &&
        !isUnitStunnedOrFrozen(selectedUnit) &&
        dist > 0 &&
        dist <= selectedEffMov &&
        !units.some((u) => u.hp > 0 && u.x === cell.x && u.y === cell.y)
      ) {
        setUndoMove(createUndoMoveSnapshot(selectedUnit));
        setUnits((prev) =>
          prev.map((u) =>
            u.id === selectedUnit.id
              ? {
                  ...u,
                  x: cell.x,
                  y: cell.y,
                  hasMoved: true,
                  animState: 'walk',
                  animTimer: 0.45,
                  direction: cell.x < u.x ? 'left' : cell.x > u.x ? 'right' : u.direction,
                }
              : u
          )
        );
        synthAudio.playSfx('move');
        setActionMode('select');
      }
    },
    [actionMode, activeSkill, executeSkillOrAttack, phase, selectedUnit, showSaveModal, showToast, triggerInteractable, units, warpToMap]
  );

  const handleCanvasMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!encounterRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * OVERWORLD_LOGICAL_W;
    const py = ((e.clientY - rect.top) / rect.height) * OVERWORLD_LOGICAL_H;
    setHoverTile(screenToGrid(px, py, mapIdRef.current));
  }, []);

  const handleCanvasLeave = useCallback(() => {
    setHoverTile(null);
  }, []);

  const handleCanvasContextMenu = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!encounterRef.current) return;
      e.preventDefault();
      if (pendingAction) {
        setPendingAction(null);
      } else if (inspectedUnitId) {
        setInspectedUnitId(null);
      } else if (actionMode !== 'select') {
        setActiveSkill(null);
        setActionMode('select');
      }
    },
    [actionMode, inspectedUnitId, pendingAction]
  );

  useEffect(() => {
    if (!activeEncounter) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showBattlePauseModal) {
          setShowBattlePauseModal(false);
        } else if (pendingAction) {
          setPendingAction(null);
        } else if (inspectedUnitId) {
          setInspectedUnitId(null);
        } else if (actionMode !== 'select') {
          setActiveSkill(null);
          setActionMode('select');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actionMode, activeEncounter, inspectedUnitId, pendingAction, showBattlePauseModal]);

  // Auto-advance to enemy turn once every living ally has acted (if enabled in Settings)
  useEffect(() => {
    if (
      !activeEncounter ||
      battleTransformQueue ||
      showBattlePauseModal ||
      pendingAction ||
      enemyTurnRunningRef.current
    ) {
      return;
    }
    if (!shouldAutoEndPlayerTurn(units, phase, loadSavedSettings().autoEndTurn !== false)) return;
    const timer = window.setTimeout(() => {
      if (enemyTurnRunningRef.current || battleTransformRef.current) return;
      void runEnemyTurn();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [activeEncounter, battleTransformQueue, pendingAction, phase, runEnemyTurn, showBattlePauseModal, units]);

  const overworldLoopCallbacksRef = useRef({
    openSquadSelectForEncounter,
    showToast,
    warpToMap,
  });
  overworldLoopCallbacksRef.current = {
    openSquadSelectForEncounter,
    showToast,
    warpToMap,
  };

  // ===== MAIN 60FPS CANVAS LOOP (mount-once so lastTs never resets during exploration) =====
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

      const reducedMotion = Boolean(loadSavedSettings().reducedMotion);
      if (shakeRef.current > 0) {
        combatJuiceRef.current.trauma = Math.max(combatJuiceRef.current.trauma, shakeRef.current);
        shakeRef.current = 0;
      }
      const { shakeX, shakeY } = stepCombatJuice(combatJuiceRef.current, dt, reducedMotion, 11);

      ctx.clearRect(0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
      ctx.save();
      if (shakeX !== 0 || shakeY !== 0) ctx.translate(shakeX, shakeY);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bgImg, 0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
      } else {
        ctx.fillStyle = '#090D24';
        ctx.fillRect(0, 0, OVERWORLD_LOGICAL_W, OVERWORLD_LOGICAL_H);
      }

      const {
        cb1,
        cb2,
        hikawaHeroes,
        hikawaBosses,
        alfeaStaffFrames,
        specialistsFrames,
        specialistsCombatFrames,
        magixNpcFrames,
        ambientNpcFrames,
        magixMonsterFrames,
        chapter5Frames,
        ch7MirtaFrames,
        ch7GeneralsFrames,
        kunziteSheetFrames,
        kunziteVfxFrames,
        bloomWinxFrames,
        floraWinxFrames,
        sailorVFrames,
        specterFrames,
        exploreRosterMap,
      } = overworldSheetsRef.current;
      simTimeRef.current = t;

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
        // Back Ambient VFX Layer: flame halos, arcane floor rings, holotable/console glow, Crown Arcade neon aura, distant lightning
        drawAmbientVfxBack(ctx, map.id, t);

        // Shimmering purple arcane barrier sealing Cloud Tower main gates (removed when 3/3 Light Keys collected)
        if (map.sealedBarrier && !cloudTowerUnsealedRef.current) {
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
        } else if (map.sealedBarrier && cloudTowerUnsealedRef.current) {
          const sb = map.sealedBarrier;
          ctx.save();
          ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 + 0.25 * Math.sin(t * 3.5)})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.strokeRect(sb.x, sb.y, sb.w, sb.h);
          ctx.restore();
        }

        // Helper: high-contrast mobile-readable icon markers ('!', '⚔', '+', '$')
        const drawMarkerBadge = (
          kind: OverworldMarkerKind,
          mx: number,
          my: number,
          phaseSeed = 0
        ) => {
          const pulse = Math.sin(t * 5.2 + phaseSeed);
          const yBob = my + pulse * 3.5;
          const r = kind === 'gold_excl' || kind === 'red_swords' ? 12.5 + pulse * 1.1 : 11;
          ctx.save();
          if (kind === 'gold_excl') {
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.arc(mx, yBob, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFBEB';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#0B0F26';
            ctx.font = '900 15px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', mx, yBob + 0.5);
          } else if (kind === 'red_swords') {
            ctx.shadowColor = '#EF4444';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#DC2626';
            ctx.beginPath();
            ctx.arc(mx, yBob, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.shadowBlur = 0;
            // Vector crossed swords (consistent across all OS/mobile fonts)
            ctx.translate(mx, yBob);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-5.5, 5.5);
            ctx.lineTo(5.5, -5.5);
            ctx.moveTo(5.5, 5.5);
            ctx.lineTo(-5.5, -5.5);
            ctx.stroke();
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-5.2, 1.8);
            ctx.lineTo(-1.8, 5.2);
            ctx.moveTo(5.2, 1.8);
            ctx.lineTo(1.8, 5.2);
            ctx.stroke();
          } else if (kind === 'green_plus') {
            ctx.shadowColor = '#22C55E';
            ctx.shadowBlur = 10;
            ctx.fillStyle = '#16A34A';
            ctx.beginPath();
            ctx.arc(mx, yBob, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#DCFCE7';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(mx - 5.2, yBob);
            ctx.lineTo(mx + 5.2, yBob);
            ctx.moveTo(mx, yBob - 5.2);
            ctx.lineTo(mx, yBob + 5.2);
            ctx.stroke();
          } else if (kind === 'blue_dollar') {
            ctx.shadowColor = '#38BDF8';
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#0284C7';
            ctx.beginPath();
            ctx.arc(mx, yBob, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '900 14px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', mx, yBob + 0.5);
          }
          ctx.restore();
        };

        const markerCtx = {
          specialistsUnlocked: specialistsUnlockedRef.current,
          faragondaKeyCollected: faragondaKeyRef.current,
          cloudTowerUnsealed: cloudTowerUnsealedRef.current,
          cloudTowerGateOpened: cloudTowerGateOpenedRef.current,
          ch5Stage: ch5StageRef.current,
          chapter6Completed: chapter6CompletedRef.current,
          ch7Stage: ch7StageRef.current,
          chapter7Completed: chapter7CompletedRef.current,
        };

        // Subtle glowing exit / warp indicators + PULSING GOLDEN WAYFINDER ARROW on active route!
        for (const w of map.warps) {
          if (w.requiresCloudTowerUnsealed && !cloudTowerUnsealedRef.current) continue;
          const cx = w.x + w.w / 2;
          const cy = w.y + w.h / 2;
          const isWayfinder = wayfinderWarpIdRef.current === w.id;
          const bob = Math.sin(t * (isWayfinder ? 6.2 : 4.5)) * (isWayfinder ? 7 : 4);
          ctx.save();
          if (isWayfinder) {
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.55 + 0.35 * Math.sin(t * 6)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, 34 + Math.sin(t * 6) * 6, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (w.indicator === 'portal') {
            ctx.strokeStyle = isWayfinder
              ? 'rgba(250, 204, 21, 0.95)'
              : 'rgba(103, 232, 249, 0.75)';
            ctx.lineWidth = isWayfinder ? 3.5 : 2.5;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 10, 44 + Math.sin(t * 4) * 5, 16, 0, 0, Math.PI * 2);
            ctx.stroke();
            if (isWayfinder) {
              ctx.fillStyle = '#FACC15';
              ctx.shadowColor = '#FACC15';
              ctx.shadowBlur = 16;
              ctx.font = 'bold 28px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('▼', cx, cy - 54 + bob);
            }
          } else {
            ctx.fillStyle = isWayfinder ? '#FACC15' : 'rgba(250, 204, 21, 0.85)';
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = isWayfinder ? 18 : 10;
            const arrow =
              w.indicator === 'up'
                ? '▲'
                : w.indicator === 'down'
                ? '▼'
                : w.indicator === 'left'
                ? '◀'
                : '▶';
            ctx.font = `bold ${isWayfinder ? 30 : 20}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const ox = w.indicator === 'left' ? -bob : w.indicator === 'right' ? bob : 0;
            const oy = w.indicator === 'up' ? -bob : w.indicator === 'down' ? bob : 0;
            ctx.fillText(arrow, cx + ox, cy + oy);
          }
          ctx.shadowBlur = 0;
          ctx.font = isWayfinder ? '900 11px system-ui, sans-serif' : 'bold 11px system-ui, sans-serif';
          const dynamicLabel = resolveDynamicWarpDestination(
            map.id,
            w,
            returnSourceByMapRef.current
          ).label;
          const tagLabel = isWayfinder ? `★ ${dynamicLabel}` : dynamicLabel;
          const tw = ctx.measureText(tagLabel).width + 14;
          const ly = cy - (isWayfinder ? 42 : 34);
          ctx.fillStyle = isWayfinder ? 'rgba(42, 28, 6, 0.94)' : 'rgba(11, 15, 38, 0.85)';
          ctx.fillRect(cx - tw / 2, ly - 9, tw, 18);
          if (isWayfinder) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(cx - tw / 2, ly - 9, tw, 18);
          }
          ctx.fillStyle = isWayfinder
            ? '#FEF08A'
            : w.indicator === 'portal'
            ? '#A5F3FC'
            : '#FDE68A';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagLabel, cx, ly);
          ctx.restore();
        }

        // Subtle sparkle ring + clear icon badges on interactable points
        for (const it of map.interactables) {
          if (it.kind === 'chest' && openedChestsRef.current.includes(it.id)) continue;
          const glowColor =
            it.kind === 'chest'
              ? 'rgba(250, 204, 21, 0.85)'
              : it.kind === 'rest'
              ? 'rgba(74, 222, 128, 0.8)'
              : it.kind === 'shop'
              ? 'rgba(56, 189, 248, 0.85)'
              : it.kind === 'red_fountain_mission'
              ? 'rgba(248, 113, 113, 0.85)'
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

          // Avoid duplicating badges drawn directly above an NPC standing on the exact same spot
          const coveredByNpc =
            it.id === 'alfea_faragonda' ||
            it.id === 'escritorio_faragonda_npc' ||
            it.id === 'loja_magic_shop' ||
            it.id === 'fonte_arena_mission';
          if (!coveredByNpc) {
            const mk = getInteractableMarkerKind(it, markerCtx);
            if (mk) {
              drawMarkerBadge(mk, it.x, it.y - 42, it.x * 0.03);
            }
          }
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
          !pendingCh6Ref.current &&
          !pendingCh7Ref.current &&
          !pendingCh8Ref.current &&
          !ch5CutsceneRef.current &&
          !ch6CutsceneRef.current &&
          !ch7CutsceneRef.current &&
          !ch8CutsceneRef.current;
        if (canMove) {
          const keys = keysRef.current;
          let vx = 0;
          let vy = 0;
          if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
          if (keys.has('arrowright') || keys.has('d')) vx += 1;
          if (keys.has('arrowup') || keys.has('w')) vy -= 1;
          if (keys.has('arrowdown') || keys.has('s')) vy += 1;
          const speed = LEADER_RUN_SPEED_PX;
          if (vx !== 0 || vy !== 0) {
            tapGoalRef.current = null;
            const len = Math.hypot(vx, vy);
            const slid = clampAndSlideMovement(
              map,
              p.x,
              p.y,
              (vx / len) * speed * dt,
              (vy / len) * speed * dt,
              { cloudTowerUnsealed: cloudTowerUnsealedRef.current }
            );
            p.x = slid.x;
            p.y = slid.y;
            p.dir = resolveExploreDirection(vx, vy, p.dir);
            p.moving = true;
          } else if (tapGoalRef.current) {
            const goal = tapGoalRef.current;
            const dx = goal.x - p.x;
            const dy = goal.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 8) {
              tapGoalRef.current = null;
              p.moving = false;
            } else {
              const stepLen = Math.min(dist, speed * dt);
              const slid = clampAndSlideMovement(
                map,
                p.x,
                p.y,
                (dx / dist) * stepLen,
                (dy / dist) * stepLen,
                { cloudTowerUnsealed: cloudTowerUnsealedRef.current }
              );
              const moved = Math.hypot(slid.x - p.x, slid.y - p.y);
              p.x = slid.x;
              p.y = slid.y;
              p.dir = resolveExploreDirection(dx, dy, p.dir);
              p.moving = moved > 0.2;
              if (moved < 0.4 && stepLen > 0.4) {
                goal.stuckTimer += dt;
                if (goal.stuckTimer >= 0.22) {
                  tapGoalRef.current = null;
                  p.moving = false;
                }
              } else {
                goal.stuckTimer = 0;
              }
            }
          } else {
            p.moving = false;
          }

          // Tactile footstep dust puffs beneath moving leader (skipped on reducedMotion)
          if (p.moving && !reducedMotion) {
            dustSpawnTimerRef.current -= dt;
            if (dustSpawnTimerRef.current <= 0 && dustParticlesRef.current.length < 28) {
              dustSpawnTimerRef.current = 0.13;
              dustParticlesRef.current.push({
                x: p.x + (Math.random() - 0.5) * 14,
                y: p.y + 1,
                vx: (Math.random() - 0.5) * 18,
                vy: -8 - Math.random() * 14,
                r: 3 + Math.random() * 2.5,
                life: 0.42,
                maxLife: 0.42,
              });
            }
          } else {
            dustSpawnTimerRef.current = 0.04;
          }

          // Render fading footstep dust puffs
          for (let i = dustParticlesRef.current.length - 1; i >= 0; i--) {
            const d = dustParticlesRef.current[i];
            d.life -= dt;
            if (d.life <= 0) {
              dustParticlesRef.current.splice(i, 1);
              continue;
            }
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            const alpha = (d.life / d.maxLife) * 0.45;
            ctx.save();
            ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
            ctx.beginPath();
            ctx.ellipse(d.x, d.y, d.r * (1.2 - alpha * 0.4), d.r * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Render expanding floor tap ripples
          for (let i = tapRipplesRef.current.length - 1; i >= 0; i--) {
            const r = tapRipplesRef.current[i];
            r.life -= dt;
            if (r.life <= 0) {
              tapRipplesRef.current.splice(i, 1);
              continue;
            }
            const prog = 1 - r.life / r.maxLife;
            const rx = 8 + prog * 28;
            const ry = 4 + prog * 13;
            ctx.save();
            ctx.globalAlpha = (1 - prog) * 0.85;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 2.4 * (1 - prog * 0.5);
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Subtle glowing floor marker + dotted route hint while navigating via tap-to-move
          if (tapGoalRef.current) {
            const g = tapGoalRef.current;
            const pulse = 0.5 + 0.5 * Math.sin(t * 7);
            const gdx = g.x - p.x;
            const gdy = g.y - p.y;
            const gdist = Math.hypot(gdx, gdy);
            ctx.save();
            if (gdist > 72) {
              ctx.strokeStyle = `rgba(250, 204, 21, ${0.26 + pulse * 0.16})`;
              ctx.lineWidth = 2;
              ctx.setLineDash([6, 8]);
              ctx.lineDashOffset = -t * 28;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y - 4);
              ctx.lineTo(g.x, g.y);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.46 + pulse * 0.36})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(g.x, g.y, 13 + pulse * 5, 6 + pulse * 2.2, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = `rgba(165, 243, 252, ${0.52 + pulse * 0.32})`;
            ctx.beginPath();
            ctx.ellipse(g.x, g.y, 4.2, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          const warp = findTriggeredWarp(map, p.x, p.y);
          if (warp && (!warp.requiresCloudTowerUnsealed || cloudTowerUnsealedRef.current)) {
            const dest = resolveDynamicWarpDestination(map.id, warp, returnSourceByMapRef.current);
            overworldLoopCallbacksRef.current.warpToMap(
              dest.targetMap,
              dest.spawnX,
              dest.spawnY,
              dest.spawnDir
            );
          }

          const near = findNearbyInteractable(map, p.x, p.y);
          if (nearbyInteractRef.current?.id !== near?.id) {
            nearbyInteractRef.current = near;
            setNearbyInteract(near);
          }
          // Pulsing floor highlight ring under the active nearby interactable
          if (near && !(near.kind === 'chest' && openedChestsRef.current.includes(near.id))) {
            const np = 0.5 + 0.5 * Math.sin(t * 6.5);
            ctx.save();
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.55 + np * 0.4})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(near.x, near.y + 4, 24 + np * 8, 10 + np * 3.5, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Auto-break Cloud Tower purple barrier when player approaches/touches the gates with 3/3 Keys!
          if (
            map.id === 'torre_nebulosa' &&
            cloudTowerUnsealedRef.current &&
            !cloudTowerGateOpenedRef.current &&
            Math.hypot(p.x - 750, p.y - 292) <= 95
          ) {
            saveCloudTowerGateOpened(true);
            setCloudTowerGateOpened(true);
            cloudTowerGateOpenedRef.current = true;
            synthAudio.playSfx('victory');
            overworldLoopCallbacksRef.current.showToast('3/3 Chaves ressoaram! Barreira roxa da Torre Nebulosa quebrada!');
            const gateIt = map.interactables.find((i) => i.id === 'torre_sealed_gate');
            if (gateIt) {
              setActiveDialog({
                ...gateIt,
                speakerName: 'Portões da Torre Nebulosa (Desbloqueados!)',
                text: 'As 3 Chaves de Luz (Floresta Negra, Fonte Rubra e Escritório de Alfea) ressoaram em uníssono e dissolveram a barreira roxa automaticamente! O caminho está aberto!',
              });
            }
          }
        } else {
          p.moving = false;
        }

        // Build Y-sorted drawables: leader + patrolling monsters
        const drawList: Array<{ y: number; draw: () => void }> = [];

        const hero = ALL_OVERWORLD_LEADERS.find((h) => h.id === leaderIdRef.current) ?? OVERWORLD_HEROES[0];
        let leaderFrame: HTMLCanvasElement | null | undefined = null;
        let leaderFlip = false;
        const heroSource = hero.source;
        if (heroSource.kind === 'explore4x4') {
          const frames = exploreRosterMap.get(heroSource.cacheKey) ?? null;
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
          if (npc.id === 'npc_mirta_lab' && ch7StageRef.current >= 1) {
            continue;
          }
          const isTalking =
            (activeDialogRef.current?.speakerName.toLowerCase().includes(npc.name.toLowerCase()) ?? false) ||
            (showShopModalRef.current && npc.id === 'npc_lojista_magix');
          let npcFrame: HTMLCanvasElement | null | undefined = null;
          let npcFlip = Boolean(npc.flipX);

          if (npc.sheet === 'explore4x4') {
            const frames = npc.exploreCacheKey ? exploreRosterMap.get(npc.exploreCacheKey) ?? null : null;
            npcFrame = frames?.[getExplore4x4FrameIndex(npc.facing ?? 'down', 0)];
            npcFlip = false;
          } else if (npc.sheet === 'cb') {
            const sheet = npc.cbSheet === 1 ? cb1 : cb2;
            const col = isTalking ? npc.talkCol : npc.idleCol;
            npcFrame = sheet?.[npc.row * 4 + col];
          } else if (npc.sheet === 'magix_npcs') {
            const col = isTalking ? npc.talkCol : npc.idleCol;
            npcFrame = magixNpcFrames?.[npc.row * 2 + col];
          } else if (npc.sheet === 'ch7_mirta') {
            const col = isTalking ? npc.talkCol : npc.idleCol;
            npcFrame = ch7MirtaFrames?.[npc.row * 4 + col];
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
              // Clear mobile-readable markers above key NPCs (⚔️ Sky/Brandon, !/+ Faragonda, $ Lojista)
              const npcMarker = getNpcMarkerKind(npc, markerCtx);
              if (npcMarker) {
                drawMarkerBadge(npcMarker, npc.x, ny - 24, npc.x * 0.05);
              }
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

          const sight = m.sightRadius ?? 180;
          const leash = m.leashRadius ?? Math.max(275, Math.round(sight * 1.55));
          const distToLeader = Math.hypot(p.x - st.x, p.y - st.y);
          const distFromHome = Math.hypot(st.x - m.baseX, st.y - m.baseY);
          const leaderDistFromHome = Math.hypot(p.x - m.baseX, p.y - m.baseY);
          const shouldChase =
            canMove &&
            now > battleGraceRef.current &&
            distFromHome <= leash &&
            leaderDistFromHome <= leash + 40 &&
            (st.alerted ? distToLeader <= sight * 1.2 : distToLeader <= sight);
          if (shouldChase) {
            if (!st.alerted) {
              st.alerted = true;
              st.alertTimer = 0.85;
              synthAudio.playSfx('monster_alert');
            }
            const dx = p.x - st.x;
            const dy = p.y - st.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            // Always strictly slower than leader run speed (225 px/s) so agile players can dodge
            const chaseSpd = Math.min(LEADER_RUN_SPEED_PX - 35, m.chaseSpeed ?? 128);
            const slid = clampAndSlideMovement(
              map,
              st.x,
              st.y,
              (dx / d) * chaseSpd * dt,
              (dy / d) * chaseSpd * dt,
              { cloudTowerUnsealed: cloudTowerUnsealedRef.current }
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
                // Red crossed-swords boss badge above Forest Guardian
                drawMarkerBadge('red_swords', drawX, ty - 24, drawX * 0.04);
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
            overworldLoopCallbacksRef.current.openSquadSelectForEncounter(m);
          }
        }

        // Living Ambient NPCs (soft non-blocking patrol routes, clear of doors/warps & Wayfinder)
        const activeAmbNpcs = getAmbientNpcsForMap(map.id);
        let bubbleToRender: { x: number; yTop: number; text: string; color: string; alpha: number } | null = null;
        if (ambientBubbleRef.current && now > ambientBubbleRef.current.expiresAt) {
          ambientBubbleRef.current = null;
        }
        for (const amb of activeAmbNpcs) {
          const st = computeAmbientNpcState(amb, t);
          const cell = AMBIENT_NPC_CELLS[amb.character];
          const ambFrame = ambientNpcFrames?.[cell.row * 4 + st.frameCol];
          const ambFlip = st.facing !== cell.naturalFacing;
          const distToPlayer = Math.hypot(p.x - st.x, p.y - st.y);
          const isPlayerClose = distToPlayer <= 84 && !activeDialogRef.current;

          drawList.push({
            y: st.y,
            draw: () => {
              drawSpriteAt(
                ambFrame,
                st.x,
                st.y,
                amb.displayHeight,
                ambFlip,
                isPlayerClose ? `${amb.labelColor}88` : undefined,
                st.bobY
              );
              if (isPlayerClose && ambientBubbleRef.current?.npcId !== amb.id) {
                ctx.save();
                const py = st.y - amb.displayHeight - 10 + Math.sin(t * 5 + amb.phaseOffset) * 2.5;
                ctx.fillStyle = 'rgba(11, 15, 38, 0.9)';
                ctx.strokeStyle = amb.labelColor;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(st.x, py, 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#F8FAFC';
                ctx.font = 'bold 11px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('···', st.x, py + 0.5);
                ctx.restore();
              }
            },
          });

          if (ambientBubbleRef.current?.npcId === amb.id) {
            const remain = ambientBubbleRef.current.expiresAt - now;
            if (distToPlayer > 260) {
              ambientBubbleRef.current = null;
            } else {
              bubbleToRender = {
                x: st.x,
                yTop: st.y - amb.displayHeight - 8,
                text: ambientBubbleRef.current.text,
                color: ambientBubbleRef.current.color,
                alpha: remain < 600 ? Math.max(0, remain / 600) : 1,
              };
            }
          }
        }

        drawList.sort((a, b) => a.y - b.y);
        for (const item of drawList) item.draw();

        // Foreground Ambient VFX Layer: swamp mist, rising sparks/bubbles, fairy dust, sakura petals, pastel lights & spores
        drawAmbientVfxFront(ctx, map.id, t);

        // Render active ambient NPC speech bubble on top of particles for crisp readability
        if (bubbleToRender) {
          drawAmbientSpeechBubble(
            ctx,
            bubbleToRender.x,
            bubbleToRender.yTop,
            bubbleToRender.text,
            bubbleToRender.color,
            bubbleToRender.alpha
          );
        }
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

        const battleProj = getOverworldBattleProj(curMapId);
        const pulseAlpha = 0.08 * Math.sin(now * 0.005);
        drawSchoolStandardGridFrame(ctx, battleProj);

        const dangerTiles: Array<{ x: number; y: number }> = [];
        const moveTiles: Array<{ x: number; y: number }> = [];
        const meleeTiles: Array<{ x: number; y: number }> = [];
        const skillTiles: Array<{ x: number; y: number }> = [];
        const healTiles: Array<{ x: number; y: number }> = [];
        const aoeList: Array<{ x: number; y: number }> = [];

        const selEffMov = sel
          ? isUnitRooted(sel) || isUnitStunnedOrFrozen(sel)
            ? 0
            : getEffectiveStats(sel).mov
          : 0;
        const selStunned = sel ? isUnitStunnedOrFrozen(sel) : false;
        const selSilenced = sel ? isUnitSilenced(sel) : false;

        for (let gy = 0; gy < HIKAWA_GRID_ROWS; gy++) {
          for (let gx = 0; gx < HIKAWA_GRID_COLS; gx++) {
            if (
              showDanger &&
              liveUnits.some((u) => {
                if (u.faction !== 'enemy' || u.hp <= 0 || isUnitStunnedOrFrozen(u)) return false;
                const eMov = isUnitRooted(u) ? 0 : getEffectiveStats(u).mov;
                return manhattan(u.x, u.y, gx, gy) <= eMov + 1;
              })
            ) {
              dangerTiles.push({ x: gx, y: gy });
            }
            if (sel && phaseRef.current === 'player' && !selStunned) {
              const dist = manhattan(sel.x, sel.y, gx, gy);
              const occupied = liveUnits.some((u) => u.hp > 0 && u.x === gx && u.y === gy);
              if ((mode === 'move' || mode === 'select') && !sel.hasMoved && dist > 0 && dist <= selEffMov && !occupied) {
                moveTiles.push({ x: gx, y: gy });
              } else if (mode === 'melee' && !sel.hasActed && dist > 0 && dist <= 2) {
                meleeTiles.push({ x: gx, y: gy });
              } else if (
                mode === 'skill' &&
                sk &&
                !(selSilenced && sk.mpCost > 0) &&
                dist >= sk.minRange &&
                dist <= sk.maxRange
              ) {
                if (sk.type === 'heal') healTiles.push({ x: gx, y: gy });
                else skillTiles.push({ x: gx, y: gy });
              }
            }
            if (aoeSet.has(`${gx},${gy}`)) {
              aoeList.push({ x: gx, y: gy });
            }
          }
        }

        drawSchoolStandardTileOverlay(ctx, battleProj, {
          tiles: dangerTiles,
          fill: `rgba(244, 63, 94, ${0.18 + pulseAlpha * 0.4})`,
          stroke: 'rgba(251, 113, 133, 0.55)',
        });
        drawSchoolStandardTileOverlay(ctx, battleProj, {
          tiles: moveTiles,
          fill: `rgba(56, 189, 248, ${0.32 + pulseAlpha})`,
          stroke: 'rgba(125, 211, 252, 0.92)',
        });
        drawSchoolStandardTileOverlay(ctx, battleProj, {
          tiles: meleeTiles,
          fill: `rgba(239, 68, 68, ${0.38 + pulseAlpha})`,
          stroke: 'rgba(252, 165, 165, 0.95)',
        });
        drawSchoolStandardTileOverlay(ctx, battleProj, {
          tiles: skillTiles,
          fill: `rgba(168, 85, 247, ${0.38 + pulseAlpha})`,
          stroke: 'rgba(253, 224, 71, 0.96)',
        });
        drawSchoolStandardTileOverlay(ctx, battleProj, {
          tiles: healTiles,
          fill: `rgba(16, 185, 129, ${0.36 + pulseAlpha})`,
          stroke: 'rgba(110, 231, 183, 0.95)',
        });
        drawSchoolStandardTileOverlay(ctx, battleProj, {
          tiles: aoeList,
          fill: `rgba(245, 158, 11, ${0.48 + pulseAlpha})`,
          stroke: 'rgba(254, 240, 138, 0.98)',
        });
        drawSchoolStandardHoverCursor(ctx, battleProj, hov);

        // Smooth visual gliding toward logical (x, y)
        const lerpF = Math.min(1, dt * 11);
        for (const u of liveUnits) {
          const dx = u.x - u.renderX;
          const dy = u.y - u.renderY;
          if (Math.hypot(dx, dy) < 0.015) {
            u.renderX = u.x;
            u.renderY = u.y;
          } else {
            u.renderX += dx * lerpF;
            u.renderY += dy * lerpF;
          }
        }

        trackDefeatedUnits(defeatStartedAtRef.current, liveUnits, now);
        const visibleUnits = liveUnits
          .filter((u) => isUnitVisibleDuringBattle(u, defeatStartedAtRef.current, now))
          .sort((a, b) => a.renderY - b.renderY);
        for (const u of visibleUnits) {
          const pos = gridToScreen(u.renderX, u.renderY, curMapId);
          const depthScale = getGridDepthScale(u.renderY, battleProj);
          if (u.hp > 0) {
            drawSchoolStandardUnitFeet(ctx, pos.x, pos.y, {
              faction: u.faction,
              isSelected: u.id === selectedIdRef.current,
              hasActed: u.hasActed,
              timeSec: t,
              depthScale,
            });
            const trapKind = getUnitTrappedVisualKind(u);
            if (trapKind) {
              drawTrappedFeetOverlay(ctx, pos.x, pos.y, trapKind, t, depthScale);
            }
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
            u.templateId === 'tecna_winx' ||
            u.templateId === 'icy'
          ) {
            const slot = CHARACTER_ASSETS[u.templateId];
            const proc = slot?.spriteBundle ? getProcessedCharacterAssets(u.templateId, slot.spriteBundle) : null;
            if (proc) {
              const r = resolveCharacterFrame(proc, u.animTimer > 0 ? 'cast' : 'idle', u.direction, t);
              frame = r.canvas;
              flip = r.flipX;
            }
            if (u.templateId === 'icy') h = 92;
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
          } else if (u.templateId === 'mirta') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : 0;
            frame = ch7MirtaFrames?.[2 * 4 + col];
            flip = u.direction === 'left';
            h = 92;
          } else if (u.templateId === 'zoisite') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : Math.floor(t * 2.0) % 2;
            frame = ch7GeneralsFrames?.[col];
            flip = u.direction === 'left';
            h = 110;
          } else if (u.templateId === 'kunzite') {
            const poseEntry = kunzitePoseRef.current.get(u.id);
            const activePose: KunziteCombatPose =
              u.hp <= 0
                ? 'defeat'
                : u.hitFlashTimer > 0 || u.animState === 'damage'
                ? 'damage'
                : poseEntry && poseEntry.untilMs > now
                ? poseEntry.pose
                : u.animState === 'guard'
                ? 'guard'
                : u.animTimer > 0 && u.animState === 'walk'
                ? 'walk'
                : u.animTimer > 0 && u.animState === 'cast'
                ? 'cast_orb'
                : u.animTimer > 0 && u.animState === 'melee'
                ? 'slash'
                : 'idle';
            const kIdx = resolveKunziteCombatFrameIndex(activePose, t);
            frame = kunziteSheetFrames?.[kIdx] ?? ch7GeneralsFrames?.[4 + (kIdx % 2)];
            flip = u.direction === 'left';
            h = activePose === 'defeat' ? 104 : 114;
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
          if (u.hp <= 0) {
            ctx.globalAlpha = getDefeatDissolveAlpha(defeatStartedAtRef.current.get(u.id), now);
          } else if (u.hasActed && u.faction === 'ally') {
            ctx.globalAlpha = 0.65;
          }
          drawSpriteAt(
            frame,
            pos.x,
            pos.y,
            h,
            flip,
            u.hitFlashTimer > 0 ? '#FFFFFF' : undefined,
            u.hp > 0 ? Math.sin(t * 3 + u.x) * 1.5 : 0
          );
          ctx.restore();

          if (u.hp > 0) {
            const bw = 58;
            const bx = pos.x - bw / 2;
            const by = pos.y + 3;
            ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
            ctx.fillStyle = u.faction === 'ally' ? '#4ADE80' : '#F43F5E';
            ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp))), 4);
            drawUnitStatusBadgesCanvas(ctx, pos.x, pos.y - h - 16, u.statusEffects, u.stunned);
          }
        }

        // Spell bursts & sliced 4×4 green-screen VFX (Sailor Mars & Musa Magic Winx)
        burstsRef.current = burstsRef.current.filter((b) => {
          b.life += dt;
          if (b.life >= b.maxLife) return false;
          const p = b.life / b.maxLife;
          const kVfxMeta = resolveKunziteVfxMeta(b.vfxSkillId);
          if (kVfxMeta && kunziteVfxFrames) {
            const col = Math.min(3, Math.floor(p * 4));
            const frame = kunziteVfxFrames[kVfxMeta.row * 4 + col];
            if (frame) {
              const vx = kVfxMeta.mode === 'beam_line' ? (b.sx + b.tx) / 2 : b.tx;
              const vy = kVfxMeta.mode === 'beam_line' ? (b.sy + b.ty) / 2 : b.ty;
              const dw = kVfxMeta.size * (kVfxMeta.mode === 'beam_line' ? 1.65 : 1);
              const dh = dw * (frame.height / Math.max(1, frame.width));
              ctx.save();
              ctx.globalAlpha = p > 0.86 ? (1 - p) / 0.14 : 1;
              ctx.translate(vx, vy);
              if (kVfxMeta.mode === 'beam_line') {
                ctx.rotate(Math.atan2(b.ty - b.sy, b.tx - b.sx));
              }
              ctx.drawImage(frame, -dw / 2, -dh / 2, dw, dh);
              ctx.restore();
              return true;
            }
          }
          const vfxMeta = getHeroVfx4x4Meta(b.vfxSkillId);
          if (vfxMeta) {
            const sheet = getProcessedGreenScreenGridFrames(
              vfxMeta.cacheKey,
              vfxMeta.url,
              4,
              4,
              !vfxMeta.emeraldSafe,
              Boolean(vfxMeta.emeraldSafe)
            );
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
              } else if (vfxMeta.mode === 'projectile' && b.tx < b.sx) {
                ctx.scale(-1, 1);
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
          const isBig = f.color === '#FACC15' || f.text.includes('CRÍT');
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.font = isBig ? '900 24px system-ui, sans-serif' : '800 20px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = isBig ? 5 : 4;
          ctx.strokeText(f.text, f.x, f.y - p * 38);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y - p * 38);
          ctx.restore();
          return true;
        });
      }
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050816] select-none">
      <canvas
        ref={canvasRef}
        width={OVERWORLD_LOGICAL_W}
        height={OVERWORLD_LOGICAL_H}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onMouseLeave={handleCanvasLeave}
        onContextMenu={handleCanvasContextMenu}
        className={`w-full h-full block object-cover touch-manipulation ${activeEncounter ? 'cursor-pointer' : ''}`}
      />

      {/* Smooth map transition fade */}
      <div
        className="pointer-events-none absolute inset-0 z-40 bg-[#050816] transition-opacity duration-200"
        style={{ opacity: fadeAlpha }}
      />

      {/* Top Exploration Bar (hidden during tactical battle so shared TacticalHud owns screen) */}
      {!activeEncounter && (
        <div className="pointer-events-none absolute top-2 inset-x-2.5 z-20 flex flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <div className="pointer-events-auto rounded-lg bg-[#0B0F26]/86 border border-[#E5C97B]/50 px-2.5 py-1 shadow-lg backdrop-blur-sm max-w-[46%] sm:max-w-xs">
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="text-[9.5px] font-black tracking-widest uppercase text-[#FACC15] shrink-0">
                  {activeMap.region}
                </span>
                <span className="text-[11px] sm:text-xs font-black text-white truncate">
                  {activeMap.name}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold text-slate-200 leading-none">
                <span className="text-emerald-300">HP {partyHpPct}%</span>
                <span className="text-sky-300">MP {partyMpPct}%</span>
                <span className="text-amber-300">{localCoins} 🪙</span>
                <span className={cloudTowerUnsealed ? 'text-cyan-300' : 'text-purple-200'}>
                  {lightKeysSummary.collectedCount}/3
                </span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  synthAudio.playSfx('select');
                  setShowInventoryModal(true);
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowSaveModal(false);
                }}
                aria-label="Mochila"
                title="Mochila"
                className="relative w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-emerald-300/50 text-emerald-100 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                <Backpack className="w-4 h-4 text-cyan-300" />
                {inventoryBadgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-cyan-400 text-[#0B0F26] text-[9px] font-black leading-none flex items-center justify-center">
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
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                }}
                aria-label="Mapa"
                title="Mapa"
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-cyan-300/45 text-cyan-200 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                <MapIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenJournal}
                aria-label="Diário"
                title="Diário"
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-[#E5C97B]/45 text-amber-200 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenGallery}
                aria-label="Galeria"
                title="Galeria"
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-purple-300/45 text-purple-200 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                <Images className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  synthAudio.playSfx('select');
                  setSaveSlots(loadSaveSlots());
                  setShowSaveModal(true);
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                }}
                aria-label="Salvar"
                title="Salvar"
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-amber-300/50 text-[#FACC15] flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                <Save className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleAudio}
                aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
                title={bgmEnabled ? 'Som ligado' : 'Som desligado'}
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                {bgmEnabled ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              </button>
              <FullscreenToggleButton
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
                iconClassName="w-4 h-4 text-amber-300 shrink-0"
              />
              <button
                type="button"
                onClick={onExitToTitle}
                aria-label="Início"
                title="Início"
                className="w-8 h-8 rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-slate-500/50 text-slate-100 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm"
              >
                <Home className="w-4 h-4 text-slate-200" />
              </button>
            </div>
          </div>

          {/* Pocket Minimap / Radar recolhível no canto superior direito */}
          <div className="flex justify-end pr-0.5">
            <PocketMinimap
              map={activeMap}
              playerPos={radarSnapshot.playerPos}
              openedChests={openedChests}
              enemies={radarSnapshot.enemies}
              visible={showPocketRadar}
              onToggleVisible={() => {
                synthAudio.playSfx('select');
                setShowPocketRadar((v) => !v);
              }}
              onOpenWorldMap={() => {
                synthAudio.playSfx('select');
                setShowMiniMap(true);
                setShowLeaderPicker(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Toast notifications */}
      {toast && (
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-[#0B0F26]/95 border border-[#FACC15] px-4 py-1.5 text-xs sm:text-sm font-black text-amber-200 shadow-2xl">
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
              className="h-10 px-3.5 rounded-xl bg-[#0B0F26]/94 hover:bg-[#17204A] border-2 border-[#E5C97B] text-amber-100 text-xs sm:text-sm font-black flex items-center gap-2 shadow-xl cursor-pointer touch-manipulation"
            >
              <Users className="w-4 h-4 text-[#FACC15]" />
              Líder: {activeLeader.shortName}
            </button>

            {nearbyInteract && !activeDialog && (
              <button
                type="button"
                onClick={() => triggerInteractable(nearbyInteract)}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Sparkles className="w-4 h-4" />
                {nearbyInteract.label} (E)
              </button>
            )}

            {mapId === 'salao_alfea' && ch5Stage === 0 && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  keysRef.current.clear();
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                  setPendingAction(null);
                  setCh5DialogIdx(0);
                  setCh5Cutscene('act1');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-purple-700 to-amber-500 hover:brightness-110 border border-amber-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                Cap. 5 · Ato 1: Anel de Solária
              </button>
            )}

            {mapId === 'patio_alfea' && ch5Stage < 3 && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  if (ch5Stage < 1 && !specialistsUnlocked) {
                    showToast('Converse com Stella no Salão de Alfea ou conclua a Fonte Rubra primeiro!');
                    return;
                  }
                  keysRef.current.clear();
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                  setPendingAction(null);
                  setCh5DialogIdx(0);
                  setCh5Cutscene('act2');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-purple-800 to-rose-600 hover:brightness-110 border border-purple-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Swords className="w-4 h-4 text-rose-200" />
                Cap. 5 · Emboscada de Nephrite
              </button>
            )}

            {mapId === 'parque_portal_tokyo' && ch5Stage >= 3 && !chapter6Completed && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  keysRef.current.clear();
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                  setPendingAction(null);
                  setCh6DialogIdx(0);
                  setCh6Cutscene('act1');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-cyan-700 via-purple-700 to-rose-600 hover:brightness-110 border border-cyan-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Sparkles className="w-4 h-4 text-cyan-200" />
                Cap. 6 · Cristais Arco-Íris
              </button>
            )}

            {mapId === 'laboratorio_torre_nebulosa' && chapter6Completed && ch7Stage === 0 && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  keysRef.current.clear();
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                  setPendingAction(null);
                  setCh7DialogIdx(0);
                  setCh7Cutscene('act1');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-emerald-700 via-purple-700 to-orange-500 hover:brightness-110 border border-amber-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                Cap. 7 · Ato 1: Segredo de Mirta
              </button>
            )}

            {mapId === 'coracao_torre_nebulosa' && chapter6Completed && !chapter7Completed && !activeDialog && (
              <button
                type="button"
                onClick={() => {
                  keysRef.current.clear();
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                  setPendingAction(null);
                  setCh7DialogIdx(0);
                  setCh7Cutscene('act2');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-purple-800 via-fuchsia-700 to-rose-600 hover:brightness-110 border border-purple-300 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Swords className="w-4 h-4 text-purple-200" />
                Cap. 7 · Enfrentar Zoisite & Icy
              </button>
            )}

            {mapId === 'ruas_juuban' && chapter7Completed && ch8Stage < 3 && !activeDialog && !ch8Cutscene && (
              <button
                type="button"
                onClick={() => {
                  keysRef.current.clear();
                  setShowLeaderPicker(false);
                  setShowMiniMap(false);
                  setShowShopModal(false);
                  setShowInventoryModal(false);
                  setShowSaveModal(false);
                  setPendingAction(null);
                  setCh8DialogIdx(0);
                  setCh8Cutscene('juuban_confrontation');
                  synthAudio.playSfx('cutin');
                }}
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-slate-700 via-indigo-700 to-purple-700 hover:brightness-110 border border-slate-200 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer touch-manipulation"
              >
                <Swords className="w-4 h-4 text-slate-100" />
                Cap. 8 · Confrontar Kunzite
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-end gap-1.5">
            {showDpad && (
              <div
                onContextMenu={(e) => e.preventDefault()}
                className="touch-none select-none flex items-center rounded-xl bg-[#0B0F26]/88 border border-slate-600/70 p-1.5 shadow-xl backdrop-blur-sm"
              >
                <div className="grid grid-cols-3 gap-1">
                  <div />
                  <button
                    type="button"
                    aria-label="Mover para cima"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                      tapGoalRef.current = null;
                      triggerLightHaptic(6);
                      keysRef.current.add('arrowup');
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                      keysRef.current.delete('arrowup');
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      keysRef.current.delete('arrowup');
                    }}
                    onLostPointerCapture={() => keysRef.current.delete('arrowup')}
                    onContextMenu={(e) => e.preventDefault()}
                    className="touch-none select-none w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] active:bg-amber-400 active:text-[#090B1A] active:scale-95 transition-transform text-white text-sm sm:text-xs font-black border border-slate-500 cursor-pointer flex items-center justify-center"
                  >
                    ▲
                  </button>
                  <div />
                  <button
                    type="button"
                    aria-label="Mover para esquerda"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                      tapGoalRef.current = null;
                      triggerLightHaptic(6);
                      keysRef.current.add('arrowleft');
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                      keysRef.current.delete('arrowleft');
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      keysRef.current.delete('arrowleft');
                    }}
                    onLostPointerCapture={() => keysRef.current.delete('arrowleft')}
                    onContextMenu={(e) => e.preventDefault()}
                    className="touch-none select-none w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] active:bg-amber-400 active:text-[#090B1A] active:scale-95 transition-transform text-white text-sm sm:text-xs font-black border border-slate-500 cursor-pointer flex items-center justify-center"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    aria-label="Mover para baixo"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                      tapGoalRef.current = null;
                      triggerLightHaptic(6);
                      keysRef.current.add('arrowdown');
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                      keysRef.current.delete('arrowdown');
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      keysRef.current.delete('arrowdown');
                    }}
                    onLostPointerCapture={() => keysRef.current.delete('arrowdown')}
                    onContextMenu={(e) => e.preventDefault()}
                    className="touch-none select-none w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] active:bg-amber-400 active:text-[#090B1A] active:scale-95 transition-transform text-white text-sm sm:text-xs font-black border border-slate-500 cursor-pointer flex items-center justify-center"
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    aria-label="Mover para direita"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                      tapGoalRef.current = null;
                      triggerLightHaptic(6);
                      keysRef.current.add('arrowright');
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                      keysRef.current.delete('arrowright');
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      keysRef.current.delete('arrowright');
                    }}
                    onLostPointerCapture={() => keysRef.current.delete('arrowright')}
                    onContextMenu={(e) => e.preventDefault()}
                    className="touch-none select-none w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] active:bg-amber-400 active:text-[#090B1A] active:scale-95 transition-transform text-white text-sm sm:text-xs font-black border border-slate-500 cursor-pointer flex items-center justify-center"
                  >
                    ▶
                  </button>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowDpad((v) => !v)}
              aria-pressed={showDpad}
              aria-label={showDpad ? 'Ocultar direcional' : 'Mostrar direcional'}
              title={showDpad ? 'Ocultar direcional' : 'Mostrar direcional'}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shadow-md cursor-pointer transition-colors touch-manipulation ${
                showDpad
                  ? 'bg-amber-400/90 border-amber-200 text-[#090B1A]'
                  : 'bg-[#0B0F26]/74 hover:bg-[#17204A]/90 border-slate-500/45 text-amber-200/80'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Quick Leader Picker Popover (10 Heroínas + 4 Especialistas da Fonte Rubra) */}
      {showLeaderPicker && !activeEncounter && (
        <div className="absolute bottom-14 sm:bottom-16 left-2 sm:left-3 z-30 w-[min(420px,94vw)] max-h-[62vh] overflow-y-auto rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-2.5 sm:p-3 shadow-2xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black tracking-wider uppercase text-[#FACC15]">
              Escolher Líder ({specialistsUnlocked ? '14 Personagens' : '10 Heroínas'})
            </span>
            <button
              type="button"
              onClick={() => setShowLeaderPicker(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white cursor-pointer touch-manipulation"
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
          <div className="pt-2 border-t border-slate-700/70 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-sky-300">
                Especialistas · Fonte Rubra
              </span>
              {!specialistsUnlocked && (
                <span className="text-[10px] font-bold text-amber-200 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Desbloqueie na Arena ({redFountainStage}/3)
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {OVERWORLD_SPECIALIST_LEADERS.map((sp) => {
                const locked = !specialistsUnlocked;
                const isSelected = !locked && sp.id === leaderId;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (locked) return;
                      setLeaderId(sp.id);
                      try {
                        localStorage.setItem(OVERWORLD_LEADER_STORAGE_KEY, sp.id);
                      } catch {
                        // ignore
                      }
                      synthAudio.playSfx('select');
                      setShowLeaderPicker(false);
                      showToast(`Líder: ${sp.name}`);
                    }}
                    className={`px-2 py-2 rounded-xl border text-center text-xs font-bold transition ${
                      locked
                        ? 'bg-[#0C1024]/80 text-slate-400 border-slate-700/60 opacity-60 cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#E5C97B] text-[#0B0F26] border-amber-200 cursor-pointer'
                        : 'bg-[#13224A] text-slate-100 border-sky-500/50 hover:border-sky-300 cursor-pointer'
                    }`}
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-full mx-auto mb-1"
                      style={{ backgroundColor: locked ? '#475569' : sp.accentColor }}
                    />
                    {sp.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Connected World Mini-Map Overlay */}
      {showMiniMap && !activeEncounter && (
        <div className="absolute inset-0 z-30 bg-[#050816]/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-[600px] max-h-[94vh] overflow-y-auto rounded-2xl bg-[#0B0F26]/98 border-2 border-[#E5C97B] p-3 sm:p-4 shadow-2xl space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#FACC15] font-black text-xs sm:text-sm uppercase tracking-wider">
                <Compass className="w-4 h-4 shrink-0" />
                Mapa Conectado — Tóquio & Magix
              </div>
              <button
                type="button"
                onClick={() => setShowMiniMap(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white cursor-pointer touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative h-48 sm:h-64 rounded-xl bg-[#070B1E] border border-slate-700 overflow-hidden">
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
                    openSquadSelectForArena(RED_FOUNTAIN_MISSIONS[2]);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:brightness-110 text-[#0B0F26] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Iniciar Treino Tático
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
        <div className="absolute inset-0 z-40 bg-[#050816]/82 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3">
          <div className="w-full max-w-[560px] max-h-[94vh] flex flex-col rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B] p-3 sm:p-4 shadow-2xl overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-slate-700/70">
              <div className="flex items-center gap-2.5 min-w-0">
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
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-purple-300/60 bg-[#141A3F] object-cover shrink-0 shadow-md"
                    />
                  ) : (
                    <ShoppingBag className="w-5 h-5 text-[#FACC15] shrink-0" />
                  );
                })()}
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-widest text-purple-300 truncate">
                    Lojista de Magix · Praça Central
                  </div>
                  <h3 className="text-sm sm:text-lg font-black text-amber-100 leading-tight truncate">
                    Loja de Itens Mágicos
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#080C1F] border border-amber-300/60 font-mono-nums text-xs font-extrabold text-amber-200">
                  <EconomyIcon id="coin" className="w-4 h-4" alt="Moedas" />
                  <span>{localCoins}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShopModal(false)}
                  aria-label="Fechar loja"
                  className="w-8 h-8 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-500/50 text-slate-200 flex items-center justify-center cursor-pointer touch-manipulation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto py-2.5 sm:py-3 space-y-2">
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

              {/* Artefatos Mágicos Equipáveis */}
              <div className="pt-3 pb-1 border-t border-slate-700/70 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                  Artefatos Mágicos (Equipáveis)
                </span>
                <span className="text-[10px] font-semibold text-slate-300">
                  Equipe no Diário ou antes da batalha
                </span>
              </div>
              {ARTIFACTS_CATALOG.map((art) => {
                const ownedQty = ownedArtifacts[art.id] ?? 0;
                const canAfford = localCoins >= art.price;
                return (
                  <div
                    key={art.id}
                    className={`rounded-xl border px-3 py-2.5 flex items-center gap-3 ${art.bgColor} ${art.borderColor}`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#070B1E]/90 border border-amber-300/50 flex items-center justify-center shrink-0 text-xl">
                      {art.iconGlyph}
                    </div>
                    <div className="flex-1 min-w-0 leading-snug">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-sm font-bold text-amber-100">
                          {art.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#070B1E]/75 border border-amber-300/45 text-[10.5px] font-bold text-amber-200">
                          {art.bonusSummary}
                        </span>
                        {ownedQty > 0 && (
                          <span className="text-[11px] font-bold text-cyan-200">
                            (Possui: {ownedQty})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-200 mt-0.5">{art.description}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuyArtifactFromMagixShop(art.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1 border transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] border-amber-200 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <span>{art.price}</span>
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

      {/* Pre-Battle Squad Select Modal (10 Heroines + 4 Specialists + Tuxedo Mask + Mirta secret ally) */}
      {activeSquadPolicy && !activeEncounter && (() => {
        const policy = activeSquadPolicy;
        const lockedCount = policy.lockedIds.length;
        const freeSlots = Math.max(0, policy.maxSize - lockedCount);
        const persistSquad = (next: PlayableSquadId[]) => {
          setSquadIds(next);
          try {
            localStorage.setItem(OVERWORLD_SQUAD_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
        };
        const handleToggleSquad = (id: PlayableSquadId) => {
          const res = toggleSquadMemberWithPolicy(effectiveSquadIds, id, policy, allowedSquadPool);
          if (res.status === 'locked') {
            showToast('Personagem obrigatória nesta cena da história (LOCK).');
            synthAudio.playSfx('select');
            return;
          }
          if (res.status === 'full') {
            showToast(`Máximo de ${policy.maxSize} integrantes nesta batalha!`);
            return;
          }
          if (res.status === 'min') {
            showToast('A equipe precisa ter pelo menos 1 integrante!');
            return;
          }
          if (res.status === 'unavailable') return;
          persistSquad(res.next);
          synthAudio.playSfx('select');
        };
        const handleApplyRecommended = () => {
          const next = fillRecommendedSquad(effectiveSquadIds, policy, allowedSquadPool);
          persistSquad(next);
          synthAudio.playSfx('heal');
          showToast('Vagas livres preenchidas com a equipe recomendada!');
        };

        return (
        <div className="absolute inset-0 z-40 bg-[#050816]/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3">
          <div className="w-full max-w-[780px] max-h-[94vh] flex flex-col rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B] p-3 sm:p-4 shadow-2xl overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-slate-700/70">
              <div className="min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-black uppercase tracking-widest text-rose-300 truncate">
                  {pendingCh8Battle
                    ? `${CHAPTER8_TITLE} · Ruas de Juuban`
                    : pendingCh7Battle
                    ? `${CHAPTER7_TITLE} · Câmara do Coração`
                    : pendingCh6Battle
                    ? `${CHAPTER6_TITLE} · Parque de Tóquio`
                    : pendingCh5Battle
                    ? `${CHAPTER5_TITLE} · Ato 3`
                    : pendingArenaMission
                    ? `Arena da Fonte Rubra · ${pendingArenaMission.title}`
                    : `Encontro: ${pendingEncounter?.label ?? ''}`}
                </div>
                <h3 className="text-sm sm:text-lg font-black text-amber-100 truncate">
                  Selecione sua Equipe ({effectiveSquadIds.length}/{policy.maxSize}
                  {pendingCh5Battle || pendingCh6Battle ? ' + Tuxedo Mask' : ''})
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10.5px] font-bold">
                  {lockedCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-300/70 text-amber-200">
                      🔒 {lockedCount} travada{lockedCount > 1 ? 's' : ''} (LOCK)
                    </span>
                  )}
                  <span className="text-sky-200">
                    {freeSlots} vaga{freeSlots !== 1 ? 's' : ''} livre{freeSlots !== 1 ? 's' : ''}
                    {pendingCh7Battle || pendingCh8Battle ? ' · mín. 4' : ''}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  keysRef.current.clear();
                  battleGraceRef.current = performance.now() + 1800;
                  setPendingAction(null);
                  setPendingEncounter(null);
                  setPendingArenaMission(null);
                  setPendingCh5Battle(false);
                  setPendingCh6Battle(false);
                  setPendingCh7Battle(false);
                  setPendingCh8Battle(false);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer shrink-0 touch-manipulation"
              >
                Recuar
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto py-2.5 sm:py-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {policy.storyLockLabel && (
                <div className="sm:col-span-2 rounded-xl border border-amber-300/65 bg-amber-950/35 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-amber-100">
                  <span className="font-bold">🔒 {policy.storyLockLabel}</span>
                  <span className="text-amber-200/90 shrink-0">Obrigatórias da cena</span>
                </div>
              )}

              {pendingArenaMission && (
                <div className="sm:col-span-2 rounded-xl border-2 border-amber-400/75 bg-gradient-to-r from-[#1A264F]/90 via-[#151D42]/95 to-[#2D1A12]/90 p-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-black text-amber-100">
                      Treino Tático Amistoso 10×6 — Fonte Rubra
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-amber-100">
                      Sem Game Over
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-200 mt-0.5">
                    Escolha até 4 heroínas para enfrentar Sky, Brandon, Timmy e Riven. Ao vencer, você recebe a Chave de Luz 2 e desbloqueia os 4 Especialistas permanentemente (Nv. 5)!
                  </p>
                </div>
              )}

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
                      Luta automaticamente ao seu lado contra Nephrite, 1 Troll do Pântano e 2 Espectros Sombrios. Stella e Bloom estão travadas pela história; as 2 vagas extras são livres!
                    </p>
                  </div>
                </div>
              )}

              {OVERWORLD_HEROES.map((h) => {
                const isStoryLocked = policy.lockedIds.includes(h.id);
                const selected = effectiveSquadIds.includes(h.id);
                const prog = owProgress[h.id];
                const previewUnit = buildOverworldHeroUnit(h.id, 0, 0, owProgress, 'sq', equippedArtifacts);
                const rec = getRecommendationFor(policy, h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleSquad(h.id)}
                    className={`rounded-xl border-2 p-2.5 text-left transition cursor-pointer ${
                      isStoryLocked
                        ? 'bg-[#241D3D] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                        : selected
                        ? 'bg-[#1D2B63] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                        : rec
                        ? 'bg-[#181B40] border-amber-300/65 hover:border-amber-200'
                        : 'bg-[#101634] border-slate-700/70 hover:border-purple-300/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: h.accentColor }}
                        />
                        <span className="text-xs sm:text-sm font-black text-white truncate">
                          {previewUnit.name}
                        </span>
                        {isStoryLocked && (
                          <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300 text-amber-200 shrink-0">
                            🔒 LOCK
                          </span>
                        )}
                        {rec && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/18 border border-amber-300/65 text-amber-100 shrink-0">
                            ★ Recomendada
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/50 shrink-0">
                        Nv. {prog.level}
                      </span>
                    </div>
                    {rec && (
                      <div className="mt-0.5 text-[10px] font-semibold text-amber-200/90">
                        Dica: {rec.reason}
                      </div>
                    )}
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
                    <ArtifactSlotPicker
                      heroId={h.id}
                      owned={ownedArtifacts}
                      equipped={equippedArtifacts}
                      onChange={handleEquipArtifact}
                      compact
                    />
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
                const locked = !specialistsUnlocked || Boolean(pendingArenaMission);
                const isStoryLocked = policy.lockedIds.includes(sp.id);
                const selected = !locked && effectiveSquadIds.includes(sp.id);
                const prog = owProgress[sp.id];
                const previewUnit = buildOverworldHeroUnit(sp.id, 0, 0, owProgress, 'sq', equippedArtifacts);
                const rec = getRecommendationFor(policy, sp.id);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={locked}
                    aria-pressed={selected}
                    onClick={() => handleToggleSquad(sp.id)}
                    className={`rounded-xl border-2 p-2.5 text-left transition ${
                      locked
                        ? 'bg-[#0C1024]/80 border-slate-700/60 opacity-65 cursor-not-allowed'
                        : isStoryLocked
                        ? 'bg-[#241D3D] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.35)] cursor-pointer'
                        : selected
                        ? 'bg-[#1D2B63] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.3)] cursor-pointer'
                        : rec
                        ? 'bg-[#142046] border-amber-300/65 hover:border-amber-200 cursor-pointer'
                        : 'bg-[#101634] border-slate-700/70 hover:border-sky-300/60 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: sp.accentColor }}
                        />
                        <span className="text-xs sm:text-sm font-black text-white truncate">
                          {sp.name}
                        </span>
                        {isStoryLocked && (
                          <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300 text-amber-200 shrink-0">
                            🔒 LOCK
                          </span>
                        )}
                        {rec && !locked && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/18 border border-amber-300/65 text-amber-100 shrink-0">
                            ★ Recomendada
                          </span>
                        )}
                        <span className="text-[10px] font-semibold text-sky-200/85 truncate hidden sm:inline">
                          {sp.roleTitle}
                        </span>
                      </div>
                      {locked ? (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-amber-300/40 shrink-0 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          Em Treino
                        </span>
                      ) : (
                        <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-200 border border-sky-300/50 shrink-0">
                          Nv. {prog.level}
                        </span>
                      )}
                    </div>
                    {rec && !locked && (
                      <div className="mt-0.5 text-[10px] font-semibold text-amber-200/90">
                        Dica: {rec.reason}
                      </div>
                    )}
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
                    {!locked && (
                      <ArtifactSlotPicker
                        heroId={sp.id}
                        owned={ownedArtifacts}
                        equipped={equippedArtifacts}
                        onChange={handleEquipArtifact}
                        compact
                      />
                    )}
                  </button>
                );
              })}

              {/* Tuxedo Mask (Jogável permanente após vencer o Capítulo 6) */}
              <div className="sm:col-span-2 pt-2 pb-0.5 flex items-center justify-between border-t border-slate-700/70">
                <span className="text-[11px] font-black uppercase tracking-widest text-rose-300">
                  Aliado Especial · Tóquio
                </span>
                {!tuxedoUnlocked ? (
                  <span className="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Desbloqueie no Cap. 6 (Parque de Tóquio)
                  </span>
                ) : pendingArenaMission ? (
                  <span className="text-[11px] font-bold text-cyan-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Treino exclusivo para 4 heroínas
                  </span>
                ) : null}
              </div>
              {(() => {
                const locked = !tuxedoUnlocked || Boolean(pendingArenaMission);
                const isStoryLocked = policy.lockedIds.includes('tuxedo_mask');
                const selected = !locked && effectiveSquadIds.includes('tuxedo_mask');
                const prog = owProgress.tuxedo_mask;
                const previewUnit = buildOverworldHeroUnit('tuxedo_mask', 0, 0, owProgress, 'sq', equippedArtifacts);
                const rec = getRecommendationFor(policy, 'tuxedo_mask');
                return (
                  <button
                    key="tuxedo_mask"
                    type="button"
                    disabled={locked}
                    aria-pressed={selected}
                    onClick={() => handleToggleSquad('tuxedo_mask')}
                    className={`sm:col-span-2 rounded-xl border-2 p-2.5 text-left transition ${
                      locked
                        ? 'bg-[#0C1024]/80 border-slate-700/60 opacity-65 cursor-not-allowed'
                        : isStoryLocked
                        ? 'bg-[#241D3D] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.35)] cursor-pointer'
                        : selected
                        ? 'bg-[#2B1230] border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)] cursor-pointer'
                        : rec
                        ? 'bg-[#211534] border-amber-300/65 hover:border-amber-200 cursor-pointer'
                        : 'bg-[#17112B] border-slate-700/70 hover:border-rose-300/60 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="w-3 h-3 rounded-full shrink-0 bg-rose-400" />
                        <span className="text-xs sm:text-sm font-black text-rose-100 truncate">
                          Tuxedo Mask
                        </span>
                        {isStoryLocked && (
                          <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300 text-amber-200 shrink-0">
                            🔒 LOCK
                          </span>
                        )}
                        {rec && !locked && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/18 border border-amber-300/65 text-amber-100 shrink-0">
                            ★ Recomendada
                          </span>
                        )}
                        <span className="text-[10px] font-semibold text-rose-200/80 truncate hidden sm:inline">
                          Cavalheiro Duelista · Rosa Carmesim
                        </span>
                      </div>
                      {locked ? (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-amber-300/40 shrink-0 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          Cap. 6
                        </span>
                      ) : (
                        <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-300/50 shrink-0">
                          Nv. {prog.level}
                        </span>
                      )}
                    </div>
                    {rec && !locked && (
                      <div className="mt-0.5 text-[10px] font-semibold text-amber-200/90">
                        Dica: {rec.reason}
                      </div>
                    )}
                    <div className="mt-1 flex items-center gap-3 text-[11px] font-bold text-slate-200">
                      <span className="text-emerald-300">HP {previewUnit.maxHp}</span>
                      <span className="text-sky-300">MP {previewUnit.maxMp}</span>
                      <span className="text-purple-200">XP {prog.xp}/100</span>
                    </div>
                    {!locked && (
                      <ArtifactSlotPicker
                        heroId="tuxedo_mask"
                        owned={ownedArtifacts}
                        equipped={equippedArtifacts}
                        onChange={handleEquipArtifact}
                        compact
                      />
                    )}
                  </button>
                );
              })()}

              {/* Mirta (Aliada Secreta desbloqueável por missão secundária futura — Nv. 5) */}
              <div className="sm:col-span-2 pt-2 pb-0.5 flex items-center justify-between border-t border-slate-700/70">
                <span className="text-[11px] font-black uppercase tracking-widest text-orange-300">
                  Aliada Secreta · Torre Nebulosa
                </span>
                {!mirtaUnlocked ? (
                  <span className="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Missão Secundária Secreta (Em breve)
                  </span>
                ) : pendingArenaMission ? (
                  <span className="text-[11px] font-bold text-cyan-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Treino exclusivo para 4 heroínas
                  </span>
                ) : null}
              </div>
              {(() => {
                const locked = !mirtaUnlocked || Boolean(pendingArenaMission);
                const isStoryLocked = policy.lockedIds.includes('mirta');
                const selected = !locked && effectiveSquadIds.includes('mirta');
                const prog = owProgress.mirta ?? { level: 5, xp: 0 };
                const previewUnit = buildOverworldHeroUnit('mirta', 0, 0, owProgress, 'sq', equippedArtifacts);
                const rec = getRecommendationFor(policy, 'mirta');
                return (
                  <button
                    key="mirta"
                    type="button"
                    disabled={locked}
                    aria-pressed={selected}
                    onClick={() => handleToggleSquad('mirta')}
                    className={`sm:col-span-2 rounded-xl border-2 p-2.5 text-left transition ${
                      locked
                        ? 'bg-[#0C1024]/80 border-slate-700/60 opacity-65 cursor-not-allowed'
                        : isStoryLocked
                        ? 'bg-[#241D3D] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.35)] cursor-pointer'
                        : selected
                        ? 'bg-[#2B1B12] border-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.3)] cursor-pointer'
                        : rec
                        ? 'bg-[#22182C] border-amber-300/65 hover:border-amber-200 cursor-pointer'
                        : 'bg-[#17112B] border-slate-700/70 hover:border-orange-300/60 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="w-3 h-3 rounded-full shrink-0 bg-orange-400" />
                        <span className="text-xs sm:text-sm font-black text-orange-100 truncate">
                          Mirta
                        </span>
                        {isStoryLocked && (
                          <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300 text-amber-200 shrink-0">
                            🔒 LOCK
                          </span>
                        )}
                        {rec && !locked && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/18 border border-amber-300/65 text-amber-100 shrink-0">
                            ★ Recomendada
                          </span>
                        )}
                        <span className="text-[10px] font-semibold text-orange-200/80 truncate hidden sm:inline">
                          Ilusionista · Bruxa-Fada de Controle
                        </span>
                      </div>
                      {locked ? (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-amber-300/40 shrink-0 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          Secreta
                        </span>
                      ) : (
                        <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-200 border border-orange-300/50 shrink-0">
                          Nv. {prog.level}
                        </span>
                      )}
                    </div>
                    {rec && !locked && (
                      <div className="mt-0.5 text-[10px] font-semibold text-amber-200/90">
                        Dica: {rec.reason}
                      </div>
                    )}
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
                                ? 'bg-orange-900/55 border-orange-400/55 text-orange-100 font-semibold'
                                : 'bg-slate-900/80 border-slate-700 text-slate-400'
                            }`}
                          >
                            {ok ? s.name : `🔒 Nv.${s.unlockLevel}`}
                          </span>
                        );
                      })}
                    </div>
                    {!locked && (
                      <ArtifactSlotPicker
                        heroId="mirta"
                        owned={ownedArtifacts}
                        equipped={equippedArtifacts}
                        onChange={handleEquipArtifact}
                        compact
                      />
                    )}
                  </button>
                );
              })()}
            </div>

            <div className="shrink-0 pt-2 border-t border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleApplyRecommended}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#1A2454] hover:bg-[#253374] border border-amber-300/70 text-amber-100 text-xs font-black cursor-pointer touch-manipulation"
              >
                ★ Usar Recomendadas
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingCh8Battle) {
                    if (effectiveSquadIds.length < policy.minSize) {
                      showToast('Escolha 4 ou 5 integrantes para enfrentar Kunzite nas Ruas de Juuban!');
                      return;
                    }
                    startChapter8Battle(effectiveSquadIds);
                  } else if (pendingCh7Battle) {
                    if (effectiveSquadIds.length < policy.minSize) {
                      showToast('Escolha 4 ou 5 integrantes para enfrentar Zoisite e Icy!');
                      return;
                    }
                    startChapter7Battle(effectiveSquadIds);
                  } else if (pendingCh6Battle) {
                    startChapter6Battle(effectiveSquadIds);
                  } else if (pendingCh5Battle) {
                    startChapter5Battle(effectiveSquadIds);
                  } else if (pendingArenaMission) {
                    startArenaMission(pendingArenaMission, effectiveSquadIds);
                  } else if (pendingEncounter) {
                    startEncounter(pendingEncounter, effectiveSquadIds);
                  }
                }}
                className="min-h-[38px] px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs sm:text-sm font-black shadow-xl cursor-pointer touch-manipulation"
              >
                {pendingCh8Battle
                  ? 'Iniciar Batalha do Cap. 8 ▸'
                  : pendingCh7Battle
                  ? 'Iniciar Batalha do Cap. 7 ▸'
                  : pendingCh6Battle
                  ? 'Iniciar Batalha do Cap. 6 ▸'
                  : pendingCh5Battle
                  ? 'Iniciar Batalha do Cap. 5 ▸'
                  : pendingArenaMission
                  ? 'Iniciar Desafio na Arena ▸'
                  : 'Iniciar Batalha 10×6 ▸'}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Capítulo 5 — Cutscenes Animadas em Canvas 16:9 (Ato 1: Anel de Solária · Ato 2: Emboscada de Nephrite · Ato 4: 7 Cristais Arco-Íris) */}
      {ch5Cutscene && (() => {
        const script: readonly Chapter5DialogueLine[] =
          ch5Cutscene === 'act1'
            ? CHAPTER5_ACT1_SCRIPT
            : ch5Cutscene === 'act2'
            ? CHAPTER5_ACT2_SCRIPT
            : CHAPTER5_ACT4_SCRIPT;
        const finishCutscene = () => {
          if (ch5Cutscene === 'act1') {
            saveChapter5Stage(1);
            setCh5Stage((prev) => (prev < 1 ? 1 : prev));
            setCh5Cutscene(null);
            triggerAutoSave('Capítulo 5 (Ato 1)');
            showToast('Jogo Salvo', 2000);
          } else if (ch5Cutscene === 'act2') {
            openSquadSelectForCh5();
          } else {
            setCh5Cutscene(null);
            triggerAutoSave('Capítulo 5 Concluído', { chapter5Completed: true });
            showToast('Jogo Salvo', 2000);
          }
        };
        return (
          <Chapter5CutsceneOverlay
            act={ch5Cutscene}
            script={script}
            dialogIdx={ch5DialogIdx}
            onPrev={() => setCh5DialogIdx((i) => Math.max(0, i - 1))}
            onNext={() => setCh5DialogIdx((i) => Math.min(script.length - 1, i + 1))}
            onSkipOrFinish={finishCutscene}
          />
        );
      })()}

      {/* Capítulo 6 — Cutscenes Animadas dos Sete Cristais Arco-Íris (Tóquio) */}
      {ch6Cutscene && (() => {
        const script: readonly Chapter5DialogueLine[] =
          ch6Cutscene === 'act1' ? CHAPTER6_ACT1_SCRIPT : CHAPTER6_ACT2_SCRIPT;
        const finishCh6Cutscene = () => {
          if (ch6Cutscene === 'act1') {
            openSquadSelectForCh6();
          } else {
            setCh6Cutscene(null);
            triggerAutoSave('Capítulo 6 Concluído', { chapter6Completed: true });
            showToast('Jogo Salvo', 2000);
          }
        };
        return (
          <Chapter5CutsceneOverlay
            act={ch6Cutscene === 'act1' ? 'act2' : 'act4'}
            script={script}
            dialogIdx={ch6DialogIdx}
            onPrev={() => setCh6DialogIdx((i) => Math.max(0, i - 1))}
            onNext={() => setCh6DialogIdx((i) => Math.min(script.length - 1, i + 1))}
            onSkipOrFinish={finishCh6Cutscene}
          />
        );
      })()}

      {/* Capítulo 7 — Cutscenes Animadas (Ato 1: Segredo de Mirta · Ato 2: Emboscada de Zoisite · Ato 3: Desfecho e Gancho Cap. 8) */}
      {ch7Cutscene && (() => {
        const script: readonly Chapter7DialogueLine[] =
          ch7Cutscene === 'act1'
            ? CHAPTER7_ACT1_SCRIPT
            : ch7Cutscene === 'act2'
            ? CHAPTER7_ACT2_SCRIPT
            : CHAPTER7_ACT3_SCRIPT;
        const finishCh7Cutscene = () => {
          if (ch7Cutscene === 'act1') {
            saveChapter7Stage(1);
            setCh7Stage((prev) => (prev < 1 ? 1 : prev));
            setCh7Cutscene(null);
            triggerAutoSave('Capítulo 7 (Ato 1)');
            showToast('Jogo Salvo', 2000);
          } else if (ch7Cutscene === 'act2') {
            openSquadSelectForCh7();
          } else {
            // Retorna controle livre em Magix (SEM teleporte direto para Tóquio e SEM popup de continuação)
            setCh7Cutscene(null);
            playerRef.current = { x: 640, y: 475, dir: 'up', moving: false };
            setMapId('praca_magix');
            mapIdRef.current = 'praca_magix';
            onMapChange?.('praca_magix');
            try {
              localStorage.setItem(OVERWORLD_LAST_MAP_STORAGE_KEY, 'praca_magix');
            } catch {
              // ignore
            }
            synthAudio.setBgmMode(resolveOverworldBgmMode('praca_magix', false));
            if (ch8StageRef.current < 1) {
              saveChapter8Stage(1);
              setCh8Stage(1);
              ch8StageRef.current = 1;
            }
            // Auto-Save silencioso em Magix
            triggerAutoSave('Capítulo 8 Iniciado (Magix)', {
              mapId: 'praca_magix',
              chapter7Completed: true,
            });
            // Exibe alerta curto de Luna, Artemis e Faragonda
            setCh8DialogIdx(0);
            setCh8Cutscene('magix_alert');
          }
        };
        return (
          <Chapter7CutsceneOverlay
            act={ch7Cutscene}
            script={script}
            dialogIdx={ch7DialogIdx}
            onPrev={() => setCh7DialogIdx((i) => Math.max(0, i - 1))}
            onNext={() => setCh7DialogIdx((i) => Math.min(script.length - 1, i + 1))}
            onSkipOrFinish={finishCh7Cutscene}
          />
        );
      })()}

      {/* Capítulo 8 — Parte 1: Alerta em Magix (Luna, Artemis e Faragonda) & Confronto com Kunzite nas Ruas de Juuban */}
      {ch8Cutscene && (() => {
        const script: readonly Chapter8DialogueLine[] =
          ch8Cutscene === 'magix_alert'
            ? CHAPTER8_MAGIX_ALERT_SCRIPT
            : CHAPTER8_JUUBAN_CONFRONTATION_SCRIPT;
        const finishCh8Cutscene = () => {
          if (ch8Cutscene === 'magix_alert') {
            setCh8Cutscene(null);
            battleGraceRef.current = performance.now() + 800;
            triggerAutoSave('Capítulo 8 (Magix)', {
              mapId: 'praca_magix',
              chapter7Completed: true,
            });
            showToast('Jogo Salvo', 2000);
          } else {
            openSquadSelectForCh8();
          }
        };
        return (
          <Chapter8CutsceneOverlay
            mode={ch8Cutscene}
            script={script}
            dialogIdx={ch8DialogIdx}
            onPrev={() => setCh8DialogIdx((i) => Math.max(0, i - 1))}
            onNext={() => setCh8DialogIdx((i) => Math.min(script.length - 1, i + 1))}
            onSkipOrFinish={finishCh8Cutscene}
          />
        );
      })()}

      {/* Standard shared TacticalHud for Park / Forest / Cloud Tower / Arena 10×6 encounters */}
      {activeEncounter && !battleTransformQueue && (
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
          canUndoMove={canUndoSelectedUnitMove(undoMove, selectedUnit, phase)}
          onUndoMove={() => {
            if (!canUndoSelectedUnitMove(undoMove, selectedUnit, phase) || !undoMove) return;
            synthAudio.playSfx('select');
            setPendingAction(null);
            setUnits((prev) => applyUndoMove(prev, undoMove));
            setUndoMove(null);
            setActionMode('select');
          }}
          inspectedUnit={inspectedUnit}
          onCloseInspect={() => {
            synthAudio.playSfx('select');
            setInspectedUnitId(null);
          }}
          onSelectMode={(mode, skill) => {
            if (mode !== 'inspect') setInspectedUnitId(null);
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
            setPendingAction(null);
            const next = findNextReadyAlly(units, selectedUnit.id);
            if (next) setSelectedUnitId(next.id);
          }}
          onEndTurn={() => void runEnemyTurn()}
          onToggleAudio={onToggleAudio}
          onOpenPause={() => {
            synthAudio.playSfx('select');
            setShowBattlePauseModal(true);
          }}
          turnOrderEntries={turnOrderEntries}
          enemySpeed={enemySpeed}
          onToggleEnemySpeed={() => setEnemySpeed((s) => (s === 1 ? 2 : 1))}
          onSelectUnitFromStrip={(id) => {
            const u = units.find((it) => it.id === id && it.hp > 0);
            if (u?.faction === 'ally') {
              setSelectedUnitId(u.id);
              setActionMode('select');
            }
          }}
          showDangerZone={showDangerZone}
          onToggleDangerZone={() => setShowDangerZone((v) => !v)}
        />
      )}

      {activeEncounter && showBattlePauseModal && (
        <PauseModal
          restartLabel="Reiniciar Batalha"
          subtitle="Use Reiniciar para voltar ao turno 1 com HP e MP restaurados, ou recue para o mapa."
          showDangerZone={showDangerZone}
          onToggleDangerZone={() => setShowDangerZone((v) => !v)}
          enemySpeed={enemySpeed}
          onToggleEnemySpeed={() => setEnemySpeed((s) => (s === 1 ? 2 : 1))}
          onResume={() => {
            synthAudio.playSfx('select');
            setShowBattlePauseModal(false);
          }}
          onRestart={() => {
            const fresh = cloneRetryUnits(battleStartUnitsRef.current);
            if (fresh.length === 0) return;
            synthAudio.playSfx('flash');
            setUnits(fresh);
            setTurnNumber(1);
            setPhase('player');
            setSelectedUnitId(fresh[0]?.id ?? null);
            setActionMode('select');
            setActiveSkill(null);
            setUndoMove(null);
            setInspectedUnitId(null);
            setPendingAction(null);
            setShowBattlePauseModal(false);
            defeatStartedAtRef.current.clear();
          }}
          onOpenSettings={() => {
            synthAudio.playSfx('select');
            onToggleAudio();
          }}
          onReturnTitle={() => {
            keysRef.current.clear();
            battleGraceRef.current = performance.now() + 1800;
            setPendingAction(null);
            setActiveSkill(null);
            setUndoMove(null);
            setInspectedUnitId(null);
            setShowBattlePauseModal(false);
            setShowInventoryModal(false);
            setActiveEncounter(null);
            setActiveArenaMission(null);
            setActiveCh5Battle(false);
            setActiveCh6Battle(false);
            setActiveCh7Battle(false);
            setBattleTransformQueue(null);
            synthAudio.setBgmMode(resolveOverworldBgmMode(mapIdRef.current, false));
            showToast('Você recuou para o mapa!');
          }}
        />
      )}

      {/* Painel compacto de Previsão de Combate (Dano, Acerto %, Crítico %, Físico vs. Mágico) */}
      {activeEncounter && combatForecast && phase === 'player' && (
        <CombatForecastModal
          forecast={combatForecast}
          onConfirm={() => {
            const act = pendingAction;
            setPendingAction(null);
            if (!act) return;
            const attacker = units.find((u) => u.id === act.attackerId && u.hp > 0);
            if (!attacker) return;
            if (act.targetTileOverride) {
              executeSkillOrAttack(
                attacker,
                act.targetTileOverride.x,
                act.targetTileOverride.y,
                act.skill ?? null
              );
              return;
            }
            const tgt = units.find((u) => u.id === act.targetId && u.hp > 0);
            if (!tgt) return;
            executeSkillOrAttack(attacker, tgt.x, tgt.y, act.skill ?? null);
          }}
          onCancel={() => {
            synthAudio.playSfx('select');
            setPendingAction(null);
          }}
        />
      )}

      {/* Mochila compartilhada com transição de partículas tecnológicas */}
      <InventoryModal
        open={showInventoryModal}
        coins={localCoins}
        inventory={localInventory}
        allies={inventoryAllies}
        activeUnit={activeEncounter ? selectedUnit : null}
        mode={activeEncounter ? 'battle' : 'explore'}
        onUseItemOnAlly={handleUseOverworldItem}
        onUseItemOnParty={(itemId) => handleUseOverworldItem(itemId, 'PARTY_ALL')}
        onClose={() => {
          synthAudio.playSfx('select');
          setShowInventoryModal(false);
        }}
      />

      {/* Guia Rápido de Combate (Pulável na 1ª Batalha 10×6) */}
      {activeEncounter && !battleTransformQueue && !combatGuideDone && phase === 'player' && !pendingAction && (
        <QuickCombatGuide
          stepIndex={combatGuideStep}
          onNext={() => {
            if (combatGuideStep >= 2) {
              saveCombatGuideDone(true);
              setCombatGuideDone(true);
            } else {
              setCombatGuideStep((s) => s + 1);
            }
          }}
          onSkip={() => {
            saveCombatGuideDone(true);
            setCombatGuideDone(true);
          }}
        />
      )}

      {/* Notificação dourada discreta ao desbloquear conquista */}
      <AchievementToast achievement={activeAchToast} />

      {/* Salvar / Carregar Jogo (Auto-Save + 3 Slots Manuais) */}
      <SaveLoadModal
        open={showSaveModal && !activeEncounter}
        slots={saveSlots}
        currentMapName={activeMap.name}
        currentAvgLevel={computeAverageTeamLevel(owProgress)}
        currentCoins={localCoins}
        onSaveManual={handleSaveManual}
        onLoadSlot={handleLoadSaveSlot}
        onDeleteSlot={handleDeleteSaveSlot}
        onClose={() => {
          synthAudio.playSfx('select');
          setShowSaveModal(false);
        }}
      />

      {/* Transformação automática limpa (sem textos) de TODAS as heroínas escaladas ao entrar em qualquer batalha */}
      {activeEncounter && battleTransformQueue && battleTransformQueue.length > 0 && (
        <Ch4TransformSequenceOverlay
          queue={battleTransformQueue}
          onComplete={() => setBattleTransformQueue(null)}
        />
      )}
    </div>
  );
};
