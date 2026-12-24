import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { synthAudio } from './audio/synthAudio';
import { getSkillCastSfx, getSkillSpecificSfx, resolveBgmMode } from './audio/audioProfiles';
import { isSixFrameMagentaVfx } from './game/combatVfxHelpers';
import {
  TacticalBattleCanvas,
  type CanvasRenderState,
} from './canvas/TacticalBattleCanvas';
import {
  ChapterBanner,
  clearChapterBanner,
  mostrarBannerCapitulo,
  skipChapterBanner,
  subscribeChapterBanner,
  type ChapterBannerData,
} from './components/ChapterBanner';
import { CutInBanner } from './components/CutInBanner';
import { DialogueBox } from './components/DialogueBox';
import {
  DialogueLogModal,
  type DialogueLogEntry,
} from './components/DialogueLogModal';
import { ExplorationHud } from './components/ExplorationHud';
import { CharacterGalleryModal } from './components/CharacterGalleryModal';
import {
  Chapter1Part1EndModal,
  OutcomeModal,
  PauseModal,
  PrologueEndModal,
} from './components/GameStatusModals';
import { InventoryModal } from './components/InventoryModal';
import { LunaLetterOverlay } from './components/LunaLetterOverlay';
import { CombatForecastModal } from './components/CombatForecastModal';
import { PrologueTutorialModal } from './components/PrologueTutorialModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TacticalHud } from './components/TacticalHud';
import { TitleScreen } from './components/TitleScreen';
import { FullscreenToggleButton } from './components/FullscreenToggleButton';
import { Chapter4Scene1View } from './components/Chapter4Scene1View';
import { Chapter4Scene2View } from './components/Chapter4Scene2View';
import { CrownBasementSceneView } from './components/CrownBasementSceneView';
import { HikawaTempleSceneView } from './components/HikawaTempleSceneView';
import { OverworldExplorerView } from './components/OverworldExplorerView';
import { CH4_BASEMENT_DONE_KEY } from './game/crownBasement';
import { applyItemToPartyResult, isAllyInBattleItemRange } from './game/itemScope';
import { CH4_HIKAWA_DONE_KEY, OVERWORLD_UNLOCKED_KEY } from './game/hikawaTemple';
import {
  CHAPTER5_COMPLETED_KEY,
  CHAPTER5_STAGE_KEY,
  loadChapter5Completed,
} from './game/chapter5';
import {
  CHAPTER6_COMPLETED_KEY,
  CHAPTER6_STAGE_KEY,
  CLOUD_TOWER_GATE_OPENED_KEY,
  FARAGONDA_KEY_STORAGE_KEY,
  OVERWORLD_DEFEATED_BOSSES_KEY,
  TUXEDO_UNLOCKED_KEY,
  getCollectedLightKeys,
  loadChapter6Completed,
  loadDefeatedBossIds,
  loadFaragondaKeyCollected,
  loadTuxedoUnlocked,
} from './game/chapter6';
import {
  CHAPTER7_COMPLETED_KEY,
  CHAPTER7_STAGE_KEY,
  MIRTA_UNLOCKED_KEY,
  loadChapter7Completed,
  loadMirtaUnlocked,
} from './game/chapter7';
import { loadChapter8Stage } from './game/chapter8';
import {
  RED_FOUNTAIN_STAGE_KEY,
  SPECIALISTS_UNLOCKED_KEY,
  loadSpecialistsUnlocked,
} from './game/alfeaSpecialists';
import {
  OVERWORLD_CHEST_STORAGE_KEY,
  OVERWORLD_LAST_MAP_STORAGE_KEY,
  OVERWORLD_LEADER_STORAGE_KEY,
  type OverworldMapId,
} from './game/overworldData';
import {
  OVERWORLD_PROGRESS_STORAGE_KEY,
  OVERWORLD_SQUAD_STORAGE_KEY,
  loadOverworldProgress,
  saveOverworldProgress,
} from './game/overworldTacticalSystem';
import {
  BERYL_ORB_SHEET_URL,
  BUNNY_SLEEPING_HEAD_URL,
  CHARACTER_ASSETS,
  CLASSROOM_3A_SHEET_URL,
  FLOATING_WARDROBE_SHEET_URL,
  GALAXY_SPHERE_SHEET_URL,
  HANGING_UNIFORM_URL,
  MAP_ASSETS,
  PORTAL_CRASH_SHEET_URL,
  PROJECTILE_ASSETS,
  TITLE_ASSETS,
  TOKYO_NPC_ASSETS,
  TOKYO_STREET_SIGNS_URL,
  TRANSFORM_ASSETS,
} from './config/assetRegistry';
import {
  COINS_STORAGE_KEY,
  INITIAL_COINS,
  INVENTORY_STORAGE_KEY,
  SHOP_CATALOG,
  addItemToInventory,
  applyItemToUnit,
  buyShopItem,
  consumeInventoryItem,
  formatActualHealText,
  getDefaultInventory,
} from './game/economy';
import { CH4_S1_DONE_KEY, clearCh4BattleSnapshot } from './game/ch4BattleState';
import { CLASSROOM_3A_DIALOGUES } from './game/classroomDialogues';
import {
  canEnterCrownArcade,
  normalizeContinuityFlagsFromSave,
  shouldShowCourtyardMakoto,
  shouldShowSchoolDarkPortal,
  shouldTriggerRooftopBattle,
} from './game/continuityGuards';
import {
  deriveJuubanTeacherCutsceneDoneFromSave,
  resolveSchoolGateDestination,
} from './game/schoolTransitions';
import {
  DEFAULT_PROLOGUE_VISUALS,
  INACTIVE_EXPLORATION,
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  animateDeltaTime,
  getCutInAccentColor,
  getTacticalCameraTarget,
  loadSavedCoins,
  loadSavedGame,
  loadSavedInventory,
  loadSavedSettings,
  setCutsceneSpeedMultiplier,
  sleep,
  tileToWorld,
} from './game/appHelpers';
import {
  getDifficultyDamageMultiplier,
  recordEnemyTargetFocus,
} from './game/enemyAi';
import { getTacticalGridProjection, worldToGrid } from './game/gridProjection';
import {
  buildCombatForecast,
  computeProjectedTurnOrder,
  findComboAlly,
  getFaceDirection,
  resolveAoeStrike,
  resolveHealAction,
  resolveSingleTargetStrike,
  scaleEnemyDelay,
} from './game/tacticalCombat';
import type { AchievementDef } from './game/achievements';
import { AchievementToast } from './components/AchievementToast';
import { JournalModal } from './components/JournalModal';
import { SceneLoadingBanner } from './components/SceneLoadingBanner';
import {
  CHAPTER_ASSET_PACKS,
  getChapterPackForPhaseOrScene,
  getPreloadQueueOrder,
  preloadImageUrls,
  resolveInitialChapterPack,
  scheduleIdleTask,
  type ChapterPackId,
} from './game/chapterPreloader';
import {
  PLAZA_EXIT_COOLDOWN_MS,
  findNearestWalkableSpot25D,
  pickTokyo2CNpcByDistance,
  resolveTopModalEscape,
  restoreCoinsAfterRetry,
  stepPatrolWithCollision,
  transferBattleVitalsToCivil,
  updateExitTriggerGuard,
  UNIFIED_SAVE_VERSION,
  type ExitTriggerGuard,
} from './game/saveAndNpc';
import {
  getProcessedCharacterAssets,
  getProcessedClassroom3ASheet,
  getProcessedEffectAssets,
  getProcessedFloatingWardrobeFrames,
  getProcessedMascotsSheet,
  getProcessedPortraitSet,
  getProcessedPortalCrashFrames,
  getProcessedStandaloneIcon,
  getProcessedTitleLogo,
  getProcessedTokyoNpcSheets,
  getProcessedTokyoStreetProps,
  getProcessedTransformFrames,
  getProcessedTransformVfxFrames,
  waitForTransformFrames,
} from './canvas/spriteProcessor';
import {
  getJupiterTransformSteps,
  getTecnaTransformSteps,
} from './game/transformSequence';
import {
  BERYL_CASTLE_MAP,
  BUNNY_BED_TILE,
  BUNNY_WAKE_LAND_TILE,
  GALAXY_SPHERE_TILE,
  GOLDEN_HALL_MAP,
  OPPORTUNITY_PORTAL_TILE,
  PROLOGUE_SCRIPT,
  QUARTO_BED_TILES,
  QUARTO_BUNNY_MAP,
  QUARTO_DESK_TILES,
  QUARTO_STAIR_TILES,
  QUARTO_WARDROBE_TILES,
  TERREO_EXIT_TILES,
  TERREO_TABLE_TILES,
  TERREO_TSUKINO_MAP,
  TERREO_TV_TILES,
  PLAZA_BATTLE_MAP,
  PLAZA_EXPLORE_MAP,
  CLASSROOM_3A_MAP,
  CORREDOR_SUPERIOR_MAP,
  HALL_TERREO_MAP,
  JUUBAN_TELHADO_MAP,
  PATIO_INTERNO_MAP,
  SCHOOL_GATE_MAP,
  BASE_SECRETA_MAP,
  CENTRO_TOQUIO_MAP,
  SALAO_CROWN_MAP,
  TOKYO_BATTLE_MAP,
  TOKYO_STREET_MAP,
  ZENITH_BATTLE_MAP,
  ZENITH_PLATFORM_MAP,
  createAmiCivilUnit,
  createBerylUnit,
  createBunnyCivilUnit,
  createFairyStellaUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createLunaUnit,
  createMakotoCivilUnit,
  createMamoruCivilUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
  createSailorJupiterUnit,
  createSailorMercuryUnit,
  createSailorMoonUnit,
  createShadowFiendUnit,
  createStellaCivilUnit,
  createTecnaCivilUnit,
  createTecnaWinxUnit,
  createZenithDroneUnit,
  createZenithRobotUnit,
} from './game/scenarios';
import {
  createDefaultHeroProgress,
  grantPartyXp,
  hydrateFreshHeroFromProgress,
  normalizeHeroProgress,
  syncUnitWithHeroProgress,
} from './game/progression';
import {
  EXPLORATION_WALK_SPEED_PX,
  MOM_BLOCK_COOLDOWN_MS,
  WALK_ARRIVAL_EPSILON_PX,
  footPxToUnit,
  getDirectionFromVector,
  makeFootBox,
  unitToFootPx,
} from './game/explorationPhysics';
import {
  BASE_5C_TRIGGERS,
  CENTRO_5A_NPC_DEFS,
  CENTRO_5A_TRIGGERS,
  CLASSROOM_3A_COORDS,
  CLASSROOM_3A_NPCS,
  CLASSROOM_REUSABLE_EXIT_DOOR,
  CLASSROOM_ROOMS,
  CROWN_5B_TRIGGERS,
  HOUSE_1A_COORDS,
  HOUSE_1B_COORDS,
  PLAZA_2D_COORDS,
  PLAZA_2D_MONSTER_DEFS,
  SCENE_1A_25D,
  SCENE_1B_25D,
  SCENE_2A_25D,
  SCHOOL_2E_COORDS,
  SCHOOL_2E_STUDENT_DEFS,
  SCHOOL_CH3_STUDENT_DEFS,
  SCHOOL_CH3_TRIGGERS,
  TOKYO_2C_EXITS,
  TOKYO_2C_NPCS,
  TOKYO_STREET_COORDS,
  ZENITH_4B_COORDS,
  findPath25D,
  getClassroom3ASolidBoxes,
  getClassroomRoomSnacks,
  getCorridorDoorRoomId,
  getFootHitbox25D,
  getScene25DConfig,
  getTokyo2CSolidBoxes,
  pickClassroom3ANpcByDistance,
  pickNearestAvailableClassroomSnack,
  pointInRect,
  resolveAxisSeparatedMove25D,
  type ClassroomRoomId,
  type Vec2,
} from './game/house25d';
import {
  TECNA_4B_CONFIG,
  computePortalEntryActorFrame,
  createInitialTecna4BState,
  stepTecna4BState,
  type Tecna4BState,
} from './game/zenith4bTecna';
import {
  TOKYO_PROP_DIALOGUES,
  VENDING_MACHINE_HEAL_HP,
  applyVendingMachineHeal,
  findClickedTokyoProp,
  findNearestInteractiveTokyoProp,
  getTokyoPropById,
  getTokyoPropSolidBoxes,
  isTokyoPropScene,
} from './game/tokyoStreetProps';
import {
  checkBattleOutcome,
  chooseEnemyAction,
  computeAttackThreatTiles,
  computeEnemyDangerZoneTiles,
  computeRangeTiles,
  computeReachableTiles,
  computeSkillAoeTiles,
  findPath,
  getUnitAt,
  startFactionTurn,
} from './game/tacticalLogic';
import type {
  ActionMode,
  ActiveProjectile,
  BattleMetrics,
  BattlePhase,
  ClassroomNpcId,
  CombatForecast,
  CutInData,
  Direction,
  ExplorationDialogue,
  ExplorationRenderState,
  FloatingPopup,
  GameScreenState,
  GameSettings,
  GridPoint,
  HarunaPose,
  HeroId,
  HeroProgressMap,
  InventoryItem,
  LevelUpBannerData,
  LevelUpBannerEntry,
  PendingCombatAction,
  PlazaMonsterPatrol,
  PrologueBeat,
  PrologueVisualState,
  SavedExplorationSnapshot,
  SavedGameState,
  SchoolStudentWalker,
  Skill,
  TokyoNpcId,
  TokyoNpcRenderState,
  UndoMoveSnapshot,
  Unit,
} from './game/types';

type ExplorationInteractKind =
  | 'wardrobe'
  | 'bed'
  | 'desk'
  | 'tv'
  | 'table'
  | 'ikuko'
  | 'mom_block'
  | 'stair'
  | 'exit'
  | 'luna'
  | 'stella'
  | 'ambush'
  | 'school_exit'
  | 'home_blocked'
  | 'plaza_right'
  | 'school_bridge'
  | 'plaza_return'
  | 'npc_naru'
  | 'npc_vendor'
  | 'npc_student'
  | 'npc_citizen'
  | 'classroom_door'
  | 'classroom_exit'
  | 'classroom_snack_desk_1'
  | 'classroom_snack_desk_2'
  | 'corridor_class_left'
  | 'corridor_class_right'
  | 'classroom_haruna'
  | 'classroom_naru'
  | 'classroom_umino'
  | 'classroom_stella'
  | 'zenith_turret'
  | 'zenith_tecna'
  | 'zenith_portal'
  | 'ch3_to_patio'
  | 'ch3_to_hall'
  | 'ch3_to_1f'
  | 'ch3_to_2f'
  | 'ch3_to_rooftop'
  | 'ch3_makoto'
  | 'school_front_exit'
  | 'tokyo_south_center'
  | 'centro_to_tokyo'
  | 'centro_to_crown'
  | 'crown_to_centro'
  | 'crown_mamoru'
  | 'crown_sailor_v'
  | 'crown_secret_door'
  | 'base_to_crown'
  | 'base_terminal'
  | 'base_tecna'
  | 'base_ami'
  | 'tokyo_prop';

interface ExplorationWalkGoal {
  waypoints: Vec2[];
  waypointIndex: number;
  postWalkAction?: ExplorationInteractKind;
  enteringKitchenAfterBlock?: boolean;
  stuckTimer: number;
}

export default function App() {
  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [battlePhase, setBattlePhase] = useState<BattlePhase>('prologue');
  const [battleOutcome, setBattleOutcome] = useState<'victory' | 'defeat'>('victory');
  const [turnNumber, setTurnNumber] = useState(1);
  const [prologueIndex, setPrologueIndex] = useState(0);
  const [whiteFlashKey, setWhiteFlashKey] = useState<number>(0);
  const [finalWhiteFade, setFinalWhiteFade] = useState(false);

  const [units, setUnits] = useState<Unit[]>(() => [
    createGalaxiaUnit(),
  ]);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>('select');
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [hoveredTile, setHoveredTile] = useState<GridPoint | null>(null);
  const [combatForecast, setCombatForecast] = useState<CombatForecast | null>(null);
  const [undoMoveSnapshot, setUndoMoveSnapshot] = useState<UndoMoveSnapshot | null>(null);
  const [battleInventory, setBattleInventory] = useState<InventoryItem[]>(loadSavedInventory);
  const [coins, setCoins] = useState<number>(loadSavedCoins);

  const [cutInData, setCutInData] = useState<CutInData | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [globalAchToast, setGlobalAchToast] = useState<AchievementDef | null>(null);
  useEffect(() => {
    if (!globalAchToast) return;
    const t = window.setTimeout(() => setGlobalAchToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [globalAchToast]);
  const [showCh4Scene1, setShowCh4Scene1] = useState(false);
  const [showCrownBasement, setShowCrownBasement] = useState(false);
  const [showHikawaTemple, setShowHikawaTemple] = useState(false);
  const [showOverworld, setShowOverworld] = useState(false);
  const [showCh4Scene2, setShowCh4Scene2] = useState(false);
  const [crownBasementCompleted, setCrownBasementCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CH4_BASEMENT_DONE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [hikawaCompleted, setHikawaCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CH4_HIKAWA_DONE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [overworldUnlocked, setOverworldUnlocked] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem(CH4_HIKAWA_DONE_KEY) === '1' &&
        localStorage.getItem(OVERWORLD_UNLOCKED_KEY) === '1'
      );
    } catch {
      return false;
    }
  });
  const hikawaCompletedRef = useRef(hikawaCompleted);
  hikawaCompletedRef.current = hikawaCompleted;
  const overworldUnlockedRef = useRef(overworldUnlocked);
  overworldUnlockedRef.current = hikawaCompleted && overworldUnlocked;
  const [chapter5Completed, setChapter5Completed] = useState<boolean>(() =>
    loadChapter5Completed()
  );
  const [chapter6Completed, setChapter6Completed] = useState<boolean>(() =>
    loadChapter6Completed()
  );
  const [chapter7Completed, setChapter7Completed] = useState<boolean>(() =>
    loadChapter7Completed()
  );
  const [mirtaUnlocked, setMirtaUnlocked] = useState<boolean>(() =>
    loadMirtaUnlocked()
  );
  const [tuxedoUnlocked, setTuxedoUnlocked] = useState<boolean>(() =>
    loadTuxedoUnlocked()
  );
  const [specialistsUnlocked, setSpecialistsUnlocked] = useState<boolean>(() =>
    loadSpecialistsUnlocked()
  );
  const [defeatedBossIds, setDefeatedBossIds] = useState<string[]>(() =>
    loadDefeatedBossIds()
  );
  const [faragondaKeyCollected, setFaragondaKeyCollected] = useState<boolean>(() =>
    loadFaragondaKeyCollected()
  );
  const [overworldMapId, setOverworldMapId] = useState<OverworldMapId | undefined>(undefined);
  const [ch4JournalTemplateIds, setCh4JournalTemplateIds] = useState<string[]>([]);
  const [ch4Scene1Completed, setCh4Scene1Completed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('winx_sm_ch4_s1_done') === '1';
    } catch {
      return false;
    }
  });
  const [ch4Scene2Completed, setCh4Scene2Completed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('winx_sm_ch4_s2_done') === '1';
    } catch {
      return false;
    }
  });
  const [sailorVenusAwakened, setSailorVenusAwakened] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem('winx_sm_sailor_venus_awakened') === '1' ||
        localStorage.getItem('winx_sm_ch4_s2_done') === '1'
      );
    } catch {
      return false;
    }
  });
  const [inspectedUnitId, setInspectedUnitId] = useState<string | null>(null);
  const [showDangerZone, setShowDangerZone] = useState(false);
  const [isSceneLoading, setIsSceneLoading] = useState(false);
  const loadedChapterPacksRef = useRef<Set<ChapterPackId>>(new Set());
  const pendingChapterLoadsRef = useRef<Map<ChapterPackId, Promise<void>>>(new Map());
  const [showDialogueLog, setShowDialogueLog] = useState(false);
  const [dialogueAutoPlay, setDialogueAutoPlay] = useState(false);
  const [dialogueLog, setDialogueLog] = useState<DialogueLogEntry[]>([]);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const [metrics, setMetrics] = useState<BattleMetrics>({
    turns: 1,
    damageDealt: 0,
    skillsCast: 0,
    enemiesDefeated: 0,
    coinsEarned: 0,
  });

  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(loadSavedGame);

  const metricsRef = useRef<BattleMetrics>(metrics);
  metricsRef.current = metrics;

  const combatForecastRef = useRef<CombatForecast | null>(combatForecast);
  combatForecastRef.current = combatForecast;

  const unitsRef = useRef<Unit[]>(units);
  unitsRef.current = units;

  const coinsRef = useRef<number>(coins);
  coinsRef.current = coins;

  const battleInventoryRef = useRef<InventoryItem[]>(battleInventory);
  battleInventoryRef.current = battleInventory;

  const battleStartCoinsRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showShopModalRef = useRef<boolean>(showShopModal);
  showShopModalRef.current = showShopModal;

  const showInventoryModalRef = useRef<boolean>(showInventoryModal);
  showInventoryModalRef.current = showInventoryModal;

  const showSettingsRef = useRef<boolean>(showSettings);
  showSettingsRef.current = showSettings;

  const showGalleryRef = useRef<boolean>(showGallery);
  showGalleryRef.current = showGallery;

  const showDialogueLogRef = useRef<boolean>(showDialogueLog);
  showDialogueLogRef.current = showDialogueLog;

  const handleUndoMoveRef = useRef<() => void>(() => {});

  const showTutorialRef = useRef<boolean>(false);

  const battlePhaseRef = useRef<BattlePhase>('prologue');

  useEffect(() => {
    try {
      localStorage.setItem(COINS_STORAGE_KEY, String(coins));
    } catch {
      // ignore storage failure
    }
  }, [coins]);

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(battleInventory));
    } catch {
      // ignore storage failure
    }
  }, [battleInventory]);

  const updateBattlePhase = useCallback((next: BattlePhase) => {
    battlePhaseRef.current = next;
    setBattlePhase(next);
  }, []);

  const getBattlePhase = useCallback((): BattlePhase => battlePhaseRef.current, []);

  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const activeRunIdRef = useRef(0);
  const prologueStageRef = useRef<'pre_battle' | 'post_battle'>('pre_battle');
  const isPrologueBattleRef = useRef(false);
  const [isPrologueBattle, setIsPrologueBattle] = useState(false);
  const [showPrologueTutorial, setShowPrologueTutorial] = useState(false);
  showTutorialRef.current = showPrologueTutorial;
  const cosmicWaveRunningRef = useRef(false);
  const setPrologueBattleMode = useCallback((active: boolean) => {
    isPrologueBattleRef.current = active;
    setIsPrologueBattle(active);
  }, []);
  const isTokyoBattleRef = useRef(false);
  const [isTokyoBattle, setIsTokyoBattle] = useState(false);
  const setTokyoBattleMode = useCallback((active: boolean) => {
    isTokyoBattleRef.current = active;
    setIsTokyoBattle(active);
  }, []);
  const isPlazaBattleRef = useRef(false);
  const [isPlazaBattle, setIsPlazaBattle] = useState(false);
  const setPlazaBattleMode = useCallback((active: boolean) => {
    isPlazaBattleRef.current = active;
    setIsPlazaBattle(active);
  }, []);
  const isZenithBattleRef = useRef(false);
  const [isZenithBattle, setIsZenithBattle] = useState(false);
  const setZenithBattleMode = useCallback((active: boolean) => {
    isZenithBattleRef.current = active;
    setIsZenithBattle(active);
  }, []);
  const isRooftopBattleRef = useRef(false);
  const [isRooftopBattle, setIsRooftopBattle] = useState(false);
  const setRooftopBattleMode = useCallback((active: boolean) => {
    isRooftopBattleRef.current = active;
    setIsRooftopBattle(active);
  }, []);
  const rooftopStageRef = useRef<0 | 1 | 2>(0);
  const startChapter3RooftopBattleRef = useRef<(options?: { forceReplay?: boolean }) => void>(() => {});
  const [heroProgress, setHeroProgress] = useState<HeroProgressMap>(() =>
    normalizeHeroProgress(savedGame?.heroProgress ?? createDefaultHeroProgress())
  );
  const heroProgressRef = useRef<HeroProgressMap>(heroProgress);
  heroProgressRef.current = heroProgress;
  const [levelUpBanner, setLevelUpBanner] = useState<LevelUpBannerData | null>(null);
  const [chapterBanner, setChapterBanner] = useState<ChapterBannerData | null>(null);
  const chapterBannerRef = useRef<ChapterBannerData | null>(null);
  chapterBannerRef.current = chapterBanner;
  const levelUpBannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeChapterBanner((banner) => {
      chapterBannerRef.current = banner;
      setChapterBanner(banner);
    });
  }, []);

  useEffect(() => {
    if (screenState === 'title') {
      clearChapterBanner();
    }
  }, [screenState]);
  const activePlazaMonsterIdRef = useRef<string | null>(null);
  const defeatedPlazaMonsterIdsRef = useRef<string[]>([]);
  const plazaMonstersRef = useRef<PlazaMonsterPatrol[]>([]);
  const schoolStudentsRef = useRef<SchoolStudentWalker[]>([]);
  const ch3ClassroomCompletedRef = useRef(false);
  const ch3CourtyardBentoDoneRef = useRef(false);
  const ch3DarkPortalActiveRef = useRef(false);
  const ch3PostRooftopActiveRef = useRef(false);
  const juubanTeacherCutsceneDoneRef = useRef(false);
  const crownMamoruMetRef = useRef(false);
  const crownSecretDoorOpenRef = useRef(false);
  const baseScannedRef = useRef(false);
  const ch3TransitionCooldownUntilRef = useRef(0);
  const crownTransitionCooldownUntilRef = useRef(0);
  const crownLockedCooldownUntilRef = useRef(0);
  const lastPlazaPosRef = useRef<Vec2>({
    x: PLAZA_2D_COORDS.entryFrom2C.x,
    y: PLAZA_2D_COORDS.entryFrom2C.y,
  });
  const homeBlockCooldownUntilRef = useRef(0);
  const noReturnCooldownUntilRef = useRef(0);
  const plazaExitGuardRef = useRef<ExitTriggerGuard>({
    blockedUntilMs: 0,
    mustLeaveZone: false,
  });
  const [scene2BVictory, setScene2BVictory] = useState(false);
  const enemyPhaseTimerRef = useRef<number | null>(null);
  const projectilesRef = useRef<ActiveProjectile[]>([]);
  const popupsRef = useRef<FloatingPopup[]>([]);
  const burstCounterRef = useRef(1);

  const clearEnemyPhaseTimer = useCallback(() => {
    if (enemyPhaseTimerRef.current !== null) {
      window.clearTimeout(enemyPhaseTimerRef.current);
      enemyPhaseTimerRef.current = null;
    }
  }, []);
  const prologueVisualsRef = useRef<PrologueVisualState>({
    ...DEFAULT_PROLOGUE_VISUALS,
  });

  const [explorationState, setExplorationState] =
    useState<ExplorationRenderState>(INACTIVE_EXPLORATION);
  const explorationRef = useRef<ExplorationRenderState>(INACTIVE_EXPLORATION);
  explorationRef.current = explorationState;

  const [explorationDialogue, setExplorationDialogue] =
    useState<ExplorationDialogue | null>(null);
  const explorationDialogueRef = useRef<ExplorationDialogue | null>(null);
  explorationDialogueRef.current = explorationDialogue;

  const appendDialogueLog = useCallback((entry: Omit<DialogueLogEntry, 'id'>) => {
    const trimmed = entry.text.trim();
    if (!trimmed) return;
    setDialogueLog((prev) => {
      const last = prev[prev.length - 1];
      if (
        last &&
        last.speakerName === entry.speakerName &&
        last.text === trimmed &&
        last.sceneLabel === entry.sceneLabel
      ) {
        return prev;
      }
      const next: DialogueLogEntry = {
        ...entry,
        text: trimmed,
        id: `${Date.now()}_${prev.length}_${Math.random().toString(36).slice(2, 6)}`,
      };
      return prev.length >= 150 ? [...prev.slice(prev.length - 149), next] : [...prev, next];
    });
  }, []);

  useEffect(() => {
    if (screenState !== 'playing' || battlePhase !== 'prologue' || chapterBanner) return;
    const beat = PROLOGUE_SCRIPT[prologueIndex];
    if (!beat || !beat.text.trim()) return;
    appendDialogueLog({
      speakerId: beat.speakerId,
      speakerName: beat.speakerName,
      speakerTitle: beat.speakerTitle,
      sceneLabel:
        beat.sceneId === 'castelo_beryl'
          ? 'Cena 2 · Castelo da Rainha Beryl'
          : 'Cena 1 · Salão Dourado da Galática',
      faction: beat.faction,
      text: beat.text,
    });
  }, [appendDialogueLog, battlePhase, chapterBanner, prologueIndex, screenState]);

  useEffect(() => {
    if (screenState !== 'playing' || !explorationDialogue || !explorationDialogue.text.trim()) {
      return;
    }
    const sceneLabel =
      explorationState.scene === '1a_quarto'
        ? 'Cena 1A · Quarto da Bunny'
        : explorationState.scene === '1b_terreo'
        ? 'Cena 1B · Casa Tsukino'
        : explorationState.scene === '2d_praca'
        ? 'Cena 2D · Praça Comercial'
        : explorationState.scene === '2e_escola'
        ? 'Cena 2E · Escola Juuban'
        : explorationState.scene === '3a_sala'
        ? CLASSROOM_ROOMS[activeClassroomRoomIdRef.current]?.label ?? 'Cena 3A · Sala de Aula'
        : explorationState.scene === '4a_zenite'
        ? 'Cena 4A · Plataforma de Zênite'
        : explorationState.scene === '4b_zenite'
        ? 'Cena 4B · Plataforma de Zênite'
        : explorationState.scene === '3b_hall'
        ? 'Cap. 3 · Hall Térreo da Escola Juuban'
        : explorationState.scene === '3b_corredor_1f'
        ? 'Cap. 3 · Corredor 1º Andar · Juuban'
        : explorationState.scene === '3b_corredor_2f'
        ? 'Cap. 3 · Corredor 2º Andar · Juuban'
        : explorationState.scene === '3c_patio'
        ? 'Cap. 3 · Pátio Interno · Juuban'
        : explorationState.scene === '3d_telhado'
        ? 'Cap. 3 · Telhado da Escola Juuban'
        : explorationState.scene === '5a_centro'
        ? 'Cap. 3 · Centro Comercial de Tóquio'
        : explorationState.scene === '5b_crown'
        ? 'Cap. 3 · Salão de Jogos Crown'
        : explorationState.scene === '5c_base'
        ? 'Cap. 3 · Base Secreta Subterrânea'
        : explorationState.scene2CMode
        ? 'Cena 2C · Rua das Cerejeiras'
        : 'Cena 2A · Rua das Cerejeiras';
    appendDialogueLog({
      speakerId: explorationDialogue.speakerId,
      speakerName:
        explorationDialogue.speakerId === 'tv_news'
          ? 'Jornal de Tóquio'
          : explorationDialogue.speakerName,
      speakerTitle:
        explorationDialogue.speakerId === 'tv_news'
          ? 'Transmissão Ao Vivo'
          : explorationDialogue.speakerTitle,
      sceneLabel,
      faction: 'ally',
      text: explorationDialogue.text,
    });
  }, [
    appendDialogueLog,
    explorationDialogue,
    explorationState.scene,
    explorationState.scene2CMode,
    screenState,
  ]);

  const explorationMovingRef = useRef(false);
  const heldDirsRef = useRef<Set<Direction>>(new Set());
  const walkGoalRef = useRef<ExplorationWalkGoal | null>(null);
  const pendingTokyoPropIdRef = useRef<string | null>(null);
  const vendingUsedThisVisitRef = useRef<Set<string>>(new Set());
  const bunnyPosRef = useRef<{
    x: number;
    y: number;
    dir: Direction;
    animState: 'idle' | 'walk';
  }>({
    x: BUNNY_WAKE_LAND_TILE.x,
    y: BUNNY_WAKE_LAND_TILE.y,
    dir: 'down',
    animState: 'idle',
  });
  const activeLeaderRef = useRef<'bunny' | 'stella'>('bunny');
  const leaderTrailRef = useRef<Vec2[]>([]);
  const followerPosRef = useRef<{
    x: number;
    y: number;
    dir: Direction;
    animState: 'idle' | 'walk';
  }>({
    x: 0,
    y: 0,
    dir: 'right',
    animState: 'idle',
  });
  const lunaFollowPosRef = useRef<{
    x: number;
    y: number;
    dir: Direction;
    animState: 'idle' | 'walk';
  }>({
    x: 0,
    y: 0,
    dir: 'right',
    animState: 'idle',
  });
  const momBlockCooldownUntilRef = useRef(0);
  const stairWarningCooldownUntilRef = useRef(0);
  const momNudgingRef = useRef(false);
  const bunnyInKitchenRef = useRef(false);
  const lastPromptRef = useRef<string | null>(null);
  const dialogueResolverRef = useRef<(() => void) | null>(null);
  const startChapter2Scene4ARef = useRef<() => void>(() => {});
  const startChapter2Scene4BRef = useRef<() => void>(() => {});
  const startChapter3Part1Ref = useRef<() => void>(() => {});
  const startChapter3SchoolSceneRef = useRef<
    (
      scene: '3b_hall' | '3b_corredor_1f' | '3b_corredor_2f' | '3c_patio' | '3d_telhado',
      entryOverride?: Vec2,
      options?: { showIntroToast?: boolean }
    ) => void
  >(() => {});
  const runCourtyardBentoCutsceneRef = useRef<() => void>(() => {});
  const startPostRooftopSceneRef = useRef<() => void>(() => {});
  const startCrownArcSceneRef = useRef<
    (
      scene: '5a_centro' | '5b_crown' | '5c_base',
      entryOverride?: Vec2,
      options?: { showIntroToast?: boolean }
    ) => void
  >(() => {});
  const runCrownMamoruCutsceneRef = useRef<() => void>(() => {});
  const runCrownSailorVCutsceneRef = useRef<() => void>(() => {});
  const runBaseScanCutsceneRef = useRef<() => void>(() => {});
  const zenithInspectedRef = useRef<Set<'turret' | 'tecna' | 'portal'>>(new Set());
  const tecna4BStateRef = useRef<Tecna4BState>(createInitialTecna4BState());
  const tecna4BForceFollowRef = useRef(false);
  const skipCutsceneActionRef = useRef<(() => void) | null>(null);
  const [cutsceneSpeed, setCutsceneSpeed] = useState<1 | 2>(1);
  const [showLunaLetter, setShowLunaLetter] = useState(false);
  const resetCutsceneSpeed = useCallback(() => {
    setCutsceneSpeed(1);
    setCutsceneSpeedMultiplier(1);
  }, []);
  const toggleCutsceneSpeed = useCallback(() => {
    setCutsceneSpeed((prev) => {
      const next: 1 | 2 = prev === 1 ? 2 : 1;
      setCutsceneSpeedMultiplier(next);
      synthAudio.playSfx('select');
      return next;
    });
  }, []);
  const tokyoStudentRef = useRef<{
    x: number;
    y: number;
    wpIdx: number;
    dir: Direction;
    moving: boolean;
    animPhase: number;
  }>({
    x: TOKYO_2C_NPCS.student.patrolLoop[0].x,
    y: TOKYO_2C_NPCS.student.patrolLoop[0].y,
    wpIdx: 1,
    dir: 'right',
    moving: true,
    animPhase: 0,
  });
  const tokyoVendorMoodRef = useRef<'idle' | 'wave' | 'offer' | 'smile'>('idle');
  const activeTokyoNpcRef = useRef<TokyoNpcId | null>(null);
  const nearbyTokyoNpcRef = useRef<TokyoNpcId | null>(null);
  const activeClassroomNpcRef = useRef<ClassroomNpcId | null>(null);
  const nearbyClassroomNpcRef = useRef<ClassroomNpcId | null>(null);
  const harunaPoseRef = useRef<HarunaPose>('idle');
  const harunaDefaultPoseRef = useRef<HarunaPose>('idle');
  const classroomTalkedIdsRef = useRef<Set<ClassroomNpcId>>(new Set());
  const classroomBellRungRef = useRef<boolean>(false);
  const activeClassroomRoomIdRef = useRef<ClassroomRoomId>('3a_principal');
  const collectedClassroomSnacksRef = useRef<Set<string>>(new Set());
  const startReusableClassroomSceneRef = useRef<
    (roomId: ClassroomRoomId, entryOverride?: Vec2) => void
  >(() => {});

  const renderStateRef = useRef<CanvasRenderState>({
    map: GOLDEN_HALL_MAP,
    units,
    selectedUnitId: null,
    hoveredTile: null,
    moveTiles: [],
    attackTiles: [],
    aoePreviewTiles: [],
    threatTiles: [],
    healTiles: [],
    projectiles: [],
    popups: [],
    gridOpacity: settings.gridOpacity,
    cameraTarget: { x: 640, y: 360, zoom: 1 },
    cameraZoomEnabled: settings.cameraZoomEnabled,
    shakeTrauma: 0,
    isPrologue: true,
    prologueVisuals: { ...DEFAULT_PROLOGUE_VISUALS },
    exploration: INACTIVE_EXPLORATION,
    particleBurstSignal: null,
  });

  // Carregador lazy de assets por capítulo (prioriza título + capítulo salvo ou Prólogo; demais em tempo ocioso)
  const ensureChapterPackLoaded = useCallback((packId: ChapterPackId): Promise<void> => {
    if (loadedChapterPacksRef.current.has(packId)) {
      return Promise.resolve();
    }
    const existing = pendingChapterLoadsRef.current.get(packId);
    if (existing) return existing;

    const spec = CHAPTER_ASSET_PACKS[packId];
    const warmUrls: string[] = [];

    if (packId === 'prologue') {
      warmUrls.push(GALAXY_SPHERE_SHEET_URL, BERYL_ORB_SHEET_URL);
      getProcessedEffectAssets('galaxy_sphere_loop', {
        sheetUrl: GALAXY_SPHERE_SHEET_URL,
        frames: 4,
        cellAligned: true,
      });
      getProcessedEffectAssets('beryl_cosmic_orb_loop', {
        sheetUrl: BERYL_ORB_SHEET_URL,
        frames: 4,
        cellAligned: true,
      });
    } else if (packId === 'ch1_part1') {
      warmUrls.push(BUNNY_SLEEPING_HEAD_URL, HANGING_UNIFORM_URL);
      getProcessedStandaloneIcon('bunny_sleeping_head', BUNNY_SLEEPING_HEAD_URL);
      getProcessedStandaloneIcon('hanging_uniform', HANGING_UNIFORM_URL, {
        cleanEnclosedPockets: false,
        edgeInset: 0,
        floodMinWhite: 240,
        floodMaxChroma: 14,
        cleanCoolNeutralPockets: true,
      });
    } else if (packId === 'ch1_part2') {
      warmUrls.push(
        TRANSFORM_ASSETS.sailor_moon_transform,
        TRANSFORM_ASSETS.sailor_moon_vfx,
        TRANSFORM_ASSETS.stella_winx_transform,
        TRANSFORM_ASSETS.stella_winx_vfx,
        PORTAL_CRASH_SHEET_URL,
        FLOATING_WARDROBE_SHEET_URL
      );
      getProcessedTransformFrames('sailor_moon_transform', TRANSFORM_ASSETS.sailor_moon_transform);
      getProcessedTransformVfxFrames('sailor_moon_vfx', TRANSFORM_ASSETS.sailor_moon_vfx);
      getProcessedTransformFrames('stella_winx_transform', TRANSFORM_ASSETS.stella_winx_transform);
      getProcessedTransformVfxFrames('stella_winx_vfx', TRANSFORM_ASSETS.stella_winx_vfx);
      getProcessedPortalCrashFrames('portal_crash_2a', PORTAL_CRASH_SHEET_URL);
      getProcessedFloatingWardrobeFrames('floating_wardrobe_2c', FLOATING_WARDROBE_SHEET_URL);
      getProcessedTokyoNpcSheets(TOKYO_NPC_ASSETS.sheet1Url, TOKYO_NPC_ASSETS.sheet2Url);
    } else if (packId === 'ch2_zenith') {
      warmUrls.push(TRANSFORM_ASSETS.sailor_mercury_transform);
      getProcessedTransformFrames(
        'sailor_mercury_transform',
        TRANSFORM_ASSETS.sailor_mercury_transform,
        3,
        3,
        false
      );
    } else if (packId === 'ch3_school') {
      warmUrls.push(
        TRANSFORM_ASSETS.sailor_jupiter_transform,
        TRANSFORM_ASSETS.tecna_winx_transform,
        CLASSROOM_3A_SHEET_URL
      );
      getProcessedTransformFrames(
        'sailor_jupiter_transform',
        TRANSFORM_ASSETS.sailor_jupiter_transform,
        3,
        3,
        true
      );
      getProcessedTransformFrames(
        'tecna_winx_transform',
        TRANSFORM_ASSETS.tecna_winx_transform,
        3,
        2,
        'magenta_outer_flood'
      );
      getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL);
    }

    for (const templateId of spec.characters) {
      const slot = CHARACTER_ASSETS[templateId];
      if (!slot) continue;
      if (slot.spriteBundle) {
        if (slot.spriteBundle.sheet1Url) warmUrls.push(slot.spriteBundle.sheet1Url);
        if (slot.spriteBundle.sheet2Url) warmUrls.push(slot.spriteBundle.sheet2Url);
        if (slot.spriteBundle.sheet3Url) warmUrls.push(slot.spriteBundle.sheet3Url);
        getProcessedCharacterAssets(templateId, slot.spriteBundle);
      }
      if (slot.portraitGridUrl) {
        warmUrls.push(slot.portraitGridUrl);
        getProcessedPortraitSet(templateId, slot.portraitGridUrl);
      }
    }

    const claimedPrefixes = Object.values(CHAPTER_ASSET_PACKS).flatMap(
      (p) => p.projectilePrefixes
    );
    for (const proj of Object.values(PROJECTILE_ASSETS)) {
      if (!proj.processedEffectUrl) continue;
      const matchesOwn = spec.projectilePrefixes.some((pfx) => proj.id.startsWith(pfx));
      const isUnclaimed =
        Boolean(spec.includeAllRemainingProjectiles) &&
        !claimedPrefixes.some((pfx) => proj.id.startsWith(pfx));
      if (!matchesOwn && !isUnclaimed) continue;
      warmUrls.push(proj.processedEffectUrl);
      getProcessedEffectAssets(proj.id, {
        sheetUrl: proj.processedEffectUrl,
        frames: proj.frames,
        cellAligned: proj.cellAligned,
        cols: proj.cols,
        rows: proj.rows,
        insetPx: proj.insetPx,
        chromaKey: proj.chromaKey,
      });
    }

    const promise = preloadImageUrls(warmUrls).finally(() => {
      loadedChapterPacksRef.current.add(packId);
      pendingChapterLoadsRef.current.delete(packId);
    });
    pendingChapterLoadsRef.current.set(packId, promise);
    return promise;
  }, []);

  // Boot prioritário: apenas Tela de Título + capítulo salvo (ou Prólogo), depois 1 capítulo por vez em tempo ocioso
  useEffect(() => {
    getProcessedTitleLogo(TITLE_ASSETS.logoUrl);
    getProcessedMascotsSheet(TITLE_ASSETS.mascotsSheetUrl);

    const priorityPack = resolveInitialChapterPack(loadSavedGame());
    const queue = getPreloadQueueOrder(priorityPack);
    let cancelled = false;
    let cancelIdle: (() => void) | null = null;

    const loadNext = (index: number) => {
      if (cancelled || index >= queue.length) return;
      const packId = queue[index];
      void ensureChapterPackLoaded(packId).finally(() => {
        if (cancelled || index + 1 >= queue.length) return;
        cancelIdle = scheduleIdleTask(() => loadNext(index + 1), 1100);
      });
    };

    // Dispara o pacote prioritário imediatamente atrás da tela de título
    loadNext(0);

    return () => {
      cancelled = true;
      cancelIdle?.();
    };
  }, [ensureChapterPackLoaded]);

  // Exibe indicador discreto "Carregando cenário..." apenas se o jogador entrar em um mapa ainda não pronto
  useEffect(() => {
    if (screenState === 'title') {
      setIsSceneLoading(false);
      return;
    }
    const targetPack = getChapterPackForPhaseOrScene(battlePhase, explorationState.scene);
    if (loadedChapterPacksRef.current.has(targetPack)) {
      setIsSceneLoading(false);
      return;
    }
    let active = true;
    setIsSceneLoading(true);
    const safetyTimer = setTimeout(() => {
      if (active) setIsSceneLoading(false);
    }, 2600);
    void ensureChapterPackLoaded(targetPack).finally(() => {
      clearTimeout(safetyTimer);
      if (active) setIsSceneLoading(false);
    });
    return () => {
      active = false;
      clearTimeout(safetyTimer);
    };
  }, [battlePhase, ensureChapterPackLoaded, explorationState.scene, screenState]);

  // Sincroniza document.body.dataset.state para acessibilidade e testes
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Verifica orientação móvel retrato (apenas aviso sutil não bloqueante)
  useEffect(() => {
    const checkOrient = () => {
      setIsPortraitMobile(
        window.innerWidth < 768 && window.innerHeight > window.innerWidth
      );
    };
    checkOrient();
    window.addEventListener('resize', checkOrient);
    return () => window.removeEventListener('resize', checkOrient);
  }, []);

  // Atualiza áudio quando configurações mudam
  useEffect(() => {
    synthAudio.updateSettings(settings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Desbloqueia Web Audio no primeiro toque/clique do jogador e inicia a trilha da cena
  useEffect(() => {
    const unlockOnGesture = () => {
      synthAudio.unlock();
      if (settingsRef.current.bgmEnabled) {
        synthAudio.setBgmMode(
          resolveBgmMode({
            screenState,
            battlePhase: battlePhaseRef.current,
            explorationActive: explorationRef.current.active,
            explorationScene: explorationRef.current.scene,
            isRooftopBattle: isRooftopBattleRef.current,
            isBossBattle: unitsRef.current.some(
              (u) => u.faction === 'enemy' && u.hp > 0 && Boolean(u.isBoss)
            ),
            darkPortalActive: ch3DarkPortalActiveRef.current,
          })
        );
      }
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [screenState]);

  // Transição suave (crossfade) entre trilhas conforme a cena ativa do jogo
  const hasActiveBoss = units.some(
    (u) => u.faction === 'enemy' && u.hp > 0 && Boolean(u.isBoss)
  );
  useEffect(() => {
    const mode = resolveBgmMode({
      screenState,
      battlePhase,
      explorationActive: explorationState.active,
      explorationScene: explorationState.scene,
      isRooftopBattle,
      isBossBattle: hasActiveBoss,
      darkPortalActive: explorationState.darkPortalActive,
    });
    synthAudio.setBgmMode(mode);
  }, [
    battlePhase,
    explorationState.active,
    explorationState.darkPortalActive,
    explorationState.scene,
    hasActiveBoss,
    isRooftopBattle,
    screenState,
  ]);

  // Animação contínua de projéteis e popups fora do React render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (projectilesRef.current.length > 0) {
        projectilesRef.current = projectilesRef.current
          .map((p) => ({ ...p, progress: p.progress + dt / p.duration }))
          .filter((p) => p.progress < 1);
        renderStateRef.current.projectiles = projectilesRef.current;
      }

      if (popupsRef.current.length > 0) {
        popupsRef.current = popupsRef.current
          .map((pop) => ({ ...pop, elapsed: pop.elapsed + dt }))
          .filter((pop) => pop.elapsed < pop.duration);
        renderStateRef.current.popups = popupsRef.current;
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const addPopup = useCallback(
    (
      x: number,
      y: number,
      text: string,
      kind: FloatingPopup['kind'] = 'damage'
    ) => {
      popupsRef.current = [
        ...popupsRef.current,
        {
          id: `${Date.now()}_${Math.random()}`,
          x,
          y,
          text,
          kind,
          elapsed: 0,
          duration: 1.15,
        },
      ];
      renderStateRef.current.popups = popupsRef.current;
    },
    []
  );

  const emitBurst = useCallback((x: number, y: number, color: string, count = 18) => {
    burstCounterRef.current += 1;
    renderStateRef.current.particleBurstSignal = {
      id: burstCounterRef.current,
      x,
      y,
      color,
      count,
    };
  }, []);

  const saveProgress = useCallback(
    (
      nextUnits: Unit[],
      nextTurn: number,
      nextMetrics: BattleMetrics,
      options?: {
        isTokyoBattle?: boolean;
        isPlazaBattle?: boolean;
        isZenithBattle?: boolean;
        isRooftopBattle?: boolean;
        exploration?: SavedExplorationSnapshot | null;
      }
    ) => {
      const inPrologue = isPrologueBattleRef.current;
      const inRooftop = options?.isRooftopBattle ?? isRooftopBattleRef.current;
      const inZenith =
        options?.isZenithBattle ?? (inRooftop ? false : isZenithBattleRef.current);
      const inPlaza =
        options?.isPlazaBattle ?? (inRooftop || inZenith ? false : isPlazaBattleRef.current);
      const inTokyo =
        options?.isTokyoBattle ??
        (inRooftop || inZenith || inPlaza ? false : isTokyoBattleRef.current);
      const mapId = inRooftop
        ? 'escola_telhado_battle'
        : inZenith
        ? 'plataforma_zenite_battle'
        : inPlaza
        ? 'praca_comercial_battle'
        : inTokyo
        ? 'rua_toquio_battle'
        : 'salao_dourado';
      const payload: SavedGameState = {
        version: UNIFIED_SAVE_VERSION,
        savedAt: Date.now(),
        turnNumber: nextTurn,
        phase: 'player',
        prologueCompleted: !inPrologue,
        isPrologueBattle: inPrologue,
        isTokyoBattle: inTokyo,
        isPlazaBattle: inPlaza,
        isZenithBattle: inZenith,
        isRooftopBattle: inRooftop,
        isCh4Scene1Battle: false,
        ch4Scene1Completed: ch4Scene1Completed,
        ch4Scene2Completed: ch4Scene2Completed,
        sailorVenusAwakened: sailorVenusAwakened,
        hikawaCompleted: hikawaCompletedRef.current,
        overworldUnlocked: hikawaCompletedRef.current && overworldUnlockedRef.current,
        specialistsUnlocked: specialistsUnlocked,
        chapter5Completed: chapter5Completed,
        chapter6Completed: chapter6Completed,
        chapter7Completed: chapter7Completed,
        mirtaUnlocked: mirtaUnlocked,
        tuxedoUnlocked: tuxedoUnlocked,
        faragondaKeyCollected: faragondaKeyCollected,
        lightKeysCount: getCollectedLightKeys({
          specialistsUnlocked,
          defeatedBossIds,
          faragondaKeyCollected,
          chapter6Completed,
        }).collectedCount,
        overworldMapId: overworldMapId,
        defeatedBossIds: defeatedBossIds,
        juubanTeacherCutsceneDone:
          juubanTeacherCutsceneDoneRef.current ||
          inZenith ||
          inRooftop ||
          Boolean(options?.exploration?.juubanTeacherCutsceneDone),
        mapId,
        units: nextUnits,
        metrics: nextMetrics,
        coins: coinsRef.current,
        inventory: battleInventoryRef.current,
        heroProgress: heroProgressRef.current,
        exploration: options?.exploration ?? null,
      };
      try {
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
        setSavedGame(payload);
      } catch {
        // ignore
      }
    },
    []
  );

  const saveUnifiedExplorationState = useCallback(
    (
      scene: SavedExplorationSnapshot['scene'],
      bunnyFoot: Vec2,
      dir: Direction,
      overrides?: Partial<SavedExplorationSnapshot>
    ) => {
      const exp = explorationRef.current;
      const snapshot: SavedExplorationSnapshot = {
        scene,
        scene2CMode: true,
        bunnyOutfit: overrides?.bunnyOutfit ?? exp.bunnyOutfit,
        stellaOutfit: overrides?.stellaOutfit ?? exp.stellaOutfit ?? 'uniform',
        activeLeader: overrides?.activeLeader ?? activeLeaderRef.current,
        bunnyPos: { x: bunnyFoot.x, y: bunnyFoot.y, dir },
        toastPickedUp: overrides?.toastPickedUp ?? exp.toastPickedUp,
        talkedToMom: overrides?.talkedToMom ?? exp.talkedToMom,
        bedMade: overrides?.bedMade ?? exp.bedMade,
        cutsceneDone2A: overrides?.cutsceneDone2A ?? exp.cutsceneDone2A,
        defeatedPlazaMonsterIds:
          overrides?.defeatedPlazaMonsterIds ?? [...defeatedPlazaMonsterIdsRef.current],
        classroomCompleted: overrides?.classroomCompleted ?? ch3ClassroomCompletedRef.current,
        courtyardBentoDone: overrides?.courtyardBentoDone ?? ch3CourtyardBentoDoneRef.current,
        darkPortalActive: overrides?.darkPortalActive ?? ch3DarkPortalActiveRef.current,
        rooftopCompleted:
          overrides?.rooftopCompleted ??
          overrides?.postRooftopActive ??
          ch3PostRooftopActiveRef.current,
        postRooftopActive:
          overrides?.postRooftopActive ??
          overrides?.rooftopCompleted ??
          ch3PostRooftopActiveRef.current,
        crownMamoruMet: overrides?.crownMamoruMet ?? crownMamoruMetRef.current,
        crownSecretDoorOpen: overrides?.crownSecretDoorOpen ?? crownSecretDoorOpenRef.current,
        baseScanned: overrides?.baseScanned ?? baseScannedRef.current,
        classroomRoomId: overrides?.classroomRoomId ?? activeClassroomRoomIdRef.current,
        collectedClassroomSnacks:
          overrides?.collectedClassroomSnacks ??
          Array.from(collectedClassroomSnacksRef.current),
        juubanTeacherCutsceneDone:
          overrides?.juubanTeacherCutsceneDone ?? juubanTeacherCutsceneDoneRef.current,
      };
      saveProgress(unitsRef.current, 1, metricsRef.current, {
        isTokyoBattle: false,
        isPlazaBattle: false,
        isZenithBattle: false,
        isRooftopBattle: false,
        exploration: snapshot,
      });
    },
    [saveProgress]
  );

  const showExplorationToast = useCallback((message: string, durationMs = 2800) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setExplorationState((prev) => {
      const next = { ...prev, toastNotification: message };
      explorationRef.current = next;
      renderStateRef.current.exploration = next;
      return next;
    });
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setExplorationState((prev) => {
        if (prev.toastNotification !== message) return prev;
        const next = { ...prev, toastNotification: null };
        explorationRef.current = next;
        renderStateRef.current.exploration = next;
        return next;
      });
    }, durationMs);
  }, []);

  const showLevelUpBanner = useCallback((entries: LevelUpBannerEntry[]) => {
    if (levelUpBannerTimerRef.current !== null) {
      window.clearTimeout(levelUpBannerTimerRef.current);
      levelUpBannerTimerRef.current = null;
    }
    const newLevel = Math.max(...entries.map((entry) => entry.newLevel));
    const banner: LevelUpBannerData = { entries, newLevel };
    setLevelUpBanner(banner);
    setExplorationState((prev) => {
      const next = { ...prev, levelUpBanner: banner };
      explorationRef.current = next;
      renderStateRef.current.exploration = next;
      return next;
    });
    levelUpBannerTimerRef.current = window.setTimeout(() => {
      levelUpBannerTimerRef.current = null;
      setLevelUpBanner(null);
      setExplorationState((prev) => {
        const next = { ...prev, levelUpBanner: null };
        explorationRef.current = next;
        renderStateRef.current.exploration = next;
        return next;
      });
    }, 4500);
  }, []);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? null,
    [units, selectedUnitId]
  );

  // Calcula os tiles coloridos (azul/vermelho/laranja AoE/verde) para o Canvas
  const tileHighlights = useMemo(() => {
    if (battlePhase !== 'player' || !selectedUnit || selectedUnit.faction !== 'ally') {
      return {
        moveTiles: [],
        attackTiles: [],
        aoePreviewTiles: [],
        threatTiles: [],
        healTiles: [],
      };
    }

    if (selectedUnit.hasActed && selectedUnit.hasMoved) {
      return {
        moveTiles: [],
        attackTiles: [],
        aoePreviewTiles: [],
        threatTiles: [],
        healTiles: [],
      };
    }

    const activeBattleMap = isRooftopBattle
      ? JUUBAN_TELHADO_MAP
      : isZenithBattle
      ? ZENITH_BATTLE_MAP
      : isPlazaBattle
      ? PLAZA_BATTLE_MAP
      : isTokyoBattle
      ? TOKYO_BATTLE_MAP
      : GOLDEN_HALL_MAP;

    if (actionMode === 'melee' && !selectedUnit.hasActed) {
      return {
        moveTiles: [],
        attackTiles: computeRangeTiles(
          selectedUnit.x,
          selectedUnit.y,
          1,
          1,
          activeBattleMap
        ),
        aoePreviewTiles: [],
        threatTiles: [],
        healTiles: [],
      };
    }

    if (actionMode === 'skill' && activeSkill && !selectedUnit.hasActed) {
      const rangeTiles = computeRangeTiles(
        selectedUnit.x,
        selectedUnit.y,
        activeSkill.minRange,
        activeSkill.maxRange,
        activeBattleMap
      );
      let aoePreviewTiles: GridPoint[] = [];
      if (
        activeSkill.type === 'aoe' &&
        hoveredTile &&
        rangeTiles.some((t) => t.x === hoveredTile.x && t.y === hoveredTile.y)
      ) {
        aoePreviewTiles = computeSkillAoeTiles(
          selectedUnit,
          hoveredTile,
          activeSkill,
          activeBattleMap
        );
      }

      return activeSkill.type === 'heal'
        ? {
            moveTiles: [],
            attackTiles: [],
            aoePreviewTiles: [],
            threatTiles: [],
            healTiles: rangeTiles,
          }
        : {
            moveTiles: [],
            attackTiles: rangeTiles,
            aoePreviewTiles,
            threatTiles: [],
            healTiles: [],
          };
    }

    // Modo 'move' ou 'select': se ainda pode mover, mostra casas azuis alcançáveis
    if (!selectedUnit.hasMoved) {
      const reachable = computeReachableTiles(selectedUnit, units, activeBattleMap);
      const threat = !selectedUnit.hasActed
        ? computeAttackThreatTiles(selectedUnit, reachable, activeBattleMap)
        : [];
      return {
        moveTiles: reachable,
        attackTiles: [],
        aoePreviewTiles: [],
        threatTiles: threat,
        healTiles: [],
      };
    }

    return {
      moveTiles: [],
      attackTiles: [],
      aoePreviewTiles: [],
      threatTiles: [],
      healTiles: [],
    };
  }, [
    actionMode,
    activeSkill,
    battlePhase,
    hoveredTile,
    isPlazaBattle,
    isRooftopBattle,
    isTokyoBattle,
    isZenithBattle,
    selectedUnit,
    units,
  ]);

  const dangerZoneTiles = useMemo(() => {
    if (
      !showDangerZone ||
      (battlePhase !== 'player' && battlePhase !== 'enemy' && battlePhase !== 'animating')
    ) {
      return [];
    }
    const activeBattleMap = isRooftopBattle
      ? JUUBAN_TELHADO_MAP
      : isZenithBattle
      ? ZENITH_BATTLE_MAP
      : isPlazaBattle
      ? PLAZA_BATTLE_MAP
      : isTokyoBattle
      ? TOKYO_BATTLE_MAP
      : GOLDEN_HALL_MAP;
    return computeEnemyDangerZoneTiles(units, activeBattleMap);
  }, [
    battlePhase,
    isPlazaBattle,
    isRooftopBattle,
    isTokyoBattle,
    isZenithBattle,
    showDangerZone,
    units,
  ]);

  useEffect(() => {
    if (battlePhase !== 'player' || screenState !== 'playing') {
      setCombatForecast(null);
      setUndoMoveSnapshot(null);
    }
  }, [battlePhase, screenState]);

  // Mantém renderStateRef sincronizado
  useEffect(() => {
    const currentBeat = PROLOGUE_SCRIPT[prologueIndex];
    const inPrologueFlow =
      battlePhase === 'prologue' || battlePhase === 'prologue_end';
    const nextMap =
      battlePhase === 'chapter1_1a'
        ? QUARTO_BUNNY_MAP
        : battlePhase === 'chapter1_1b'
        ? TERREO_TSUKINO_MAP
        : battlePhase === 'chapter1_2a' ||
          battlePhase === 'chapter1_2b_victory' ||
          battlePhase === 'chapter1_2c'
        ? TOKYO_STREET_MAP
        : battlePhase === 'chapter1_2d'
        ? PLAZA_EXPLORE_MAP
        : battlePhase === 'chapter1_2e'
        ? SCHOOL_GATE_MAP
        : battlePhase === 'chapter1_3a'
        ? CLASSROOM_3A_MAP
        : battlePhase === 'chapter2_4a' || battlePhase === 'chapter2_4b'
        ? ZENITH_PLATFORM_MAP
        : battlePhase === 'chapter3_school'
        ? explorationState.scene === '3b_corredor_1f' || explorationState.scene === '3b_corredor_2f'
          ? CORREDOR_SUPERIOR_MAP
          : explorationState.scene === '3c_patio'
          ? PATIO_INTERNO_MAP
          : explorationState.scene === '3d_telhado'
          ? JUUBAN_TELHADO_MAP
          : HALL_TERREO_MAP
        : battlePhase === 'chapter4_crown'
        ? explorationState.scene === '5b_crown'
          ? SALAO_CROWN_MAP
          : explorationState.scene === '5c_base'
          ? BASE_SECRETA_MAP
          : CENTRO_TOQUIO_MAP
        : isRooftopBattle
        ? JUUBAN_TELHADO_MAP
        : isZenithBattle
        ? ZENITH_BATTLE_MAP
        : isPlazaBattle
        ? PLAZA_BATTLE_MAP
        : battlePhase === 'chapter1_2b_ambush' || isTokyoBattle
        ? TOKYO_BATTLE_MAP
        : battlePhase === 'chapter1_end'
        ? TOKYO_STREET_MAP
        : inPrologueFlow && currentBeat?.sceneId === 'castelo_beryl'
        ? BERYL_CASTLE_MAP
        : GOLDEN_HALL_MAP;

    renderStateRef.current.map = nextMap;
    if (explorationState.active && explorationState.stage === 'free_roam') {
      const leaderTemplate =
        explorationState.scene === '4b_zenite'
          ? 'sailor_mercury'
          : explorationState.scene2CMode && activeLeaderRef.current === 'stella'
          ? 'stella_civil'
          : 'bunny_civil';
      const followerTemplate =
        leaderTemplate === 'stella_civil' ? 'bunny_civil' : 'stella_civil';
      const bp = bunnyPosRef.current;
      const fp = followerPosRef.current;
      const lp = lunaFollowPosRef.current;
      renderStateRef.current.units = units.map((u) => {
        if (u.templateId === leaderTemplate) {
          return {
            ...u,
            x: Math.round(bp.x),
            y: Math.round(bp.y),
            renderX: bp.x,
            renderY: bp.y,
            direction: bp.dir,
            animState: bp.animState,
          };
        }
        if (explorationState.scene2CMode && u.templateId === followerTemplate) {
          return {
            ...u,
            x: Math.round(fp.x),
            y: Math.round(fp.y),
            renderX: fp.x,
            renderY: fp.y,
            direction: fp.dir,
            animState: fp.animState,
          };
        }
        if (explorationState.scene2CMode && u.templateId === 'luna') {
          return {
            ...u,
            x: Math.round(lp.x),
            y: Math.round(lp.y),
            renderX: lp.x,
            renderY: lp.y,
            direction: lp.dir,
            animState: lp.animState,
          };
        }
        return u;
      });
    } else {
      renderStateRef.current.units = units;
    }
    renderStateRef.current.selectedUnitId = selectedUnitId;
    renderStateRef.current.hoveredTile = hoveredTile;
    renderStateRef.current.moveTiles = tileHighlights.moveTiles;
    renderStateRef.current.attackTiles = tileHighlights.attackTiles;
    renderStateRef.current.attackStyle = actionMode === 'skill' ? 'skill' : 'melee';
    renderStateRef.current.aoePreviewTiles = tileHighlights.aoePreviewTiles;
    renderStateRef.current.threatTiles = tileHighlights.threatTiles;
    renderStateRef.current.dangerZoneTiles = dangerZoneTiles;
    renderStateRef.current.healTiles = tileHighlights.healTiles;
    renderStateRef.current.gridOpacity = settings.gridOpacity;
    renderStateRef.current.cameraZoomEnabled = settings.cameraZoomEnabled;
    renderStateRef.current.isPrologue = inPrologueFlow;
    renderStateRef.current.prologueVisuals = prologueVisualsRef.current;
    renderStateRef.current.exploration = {
      ...explorationState,
      heroProgress,
      plazaMonsters: plazaMonstersRef.current,
      schoolStudents: schoolStudentsRef.current,
    };
  }, [
    actionMode,
    battlePhase,
    dangerZoneTiles,
    explorationState,
    heroProgress,
    hoveredTile,
    isPlazaBattle,
    isRooftopBattle,
    isTokyoBattle,
    isZenithBattle,
    prologueIndex,
    settings.cameraZoomEnabled,
    settings.gridOpacity,
    selectedUnitId,
    tileHighlights,
    units,
  ]);

  // Câmera inteligente: visão ampla no Prólogo, zoom acompanhando Bunny na casa (gerido pelo canvas) e foco tático em batalha
  useEffect(() => {
    if (screenState !== 'playing') return;
    if (
      battlePhase === 'prologue' ||
      battlePhase === 'prologue_end' ||
      battlePhase === 'chapter1_end' ||
      battlePhase === 'chapter1_2b_ambush' ||
      battlePhase === 'chapter1_2b_victory' ||
      battlePhase === 'chapter2_4a' ||
      battlePhase === 'chapter2_4b'
    ) {
      renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };
    } else if (battlePhase === 'player') {
      const focus =
        selectedUnit ??
        unitsRef.current.find(
          (u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed
        ) ??
        unitsRef.current.find((u) => u.faction === 'ally' && u.hp > 0) ??
        null;
      const mapId = isRooftopBattle
        ? JUUBAN_TELHADO_MAP.id
        : isZenithBattle
        ? ZENITH_BATTLE_MAP.id
        : isPlazaBattle
        ? PLAZA_BATTLE_MAP.id
        : isTokyoBattle
        ? TOKYO_BATTLE_MAP.id
        : GOLDEN_HALL_MAP.id;
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        focus,
        isRooftopBattle ? 1.06 : 1.28,
        mapId,
        isPrologueBattle
      );
    }
  }, [battlePhase, isPlazaBattle, isPrologueBattle, isRooftopBattle, isTokyoBattle, isZenithBattle, screenState, selectedUnit]);

  useEffect(() => {
    if (battlePhase !== 'chapter1_3a') {
      setShowLunaLetter(false);
    }
  }, [battlePhase]);

  useEffect(() => {
    const inZenithCutscene =
      (battlePhase === 'chapter2_4a' || battlePhase === 'chapter2_4b') &&
      explorationState.stage === 'cutscene';
    if (!inZenithCutscene) {
      setCutsceneSpeedMultiplier(1);
      setCutsceneSpeed(1);
      skipCutsceneActionRef.current = null;
    }
  }, [battlePhase, explorationState.stage]);

  const updatePrologueVisuals = useCallback(
    (patch: Partial<PrologueVisualState>) => {
      const next = { ...prologueVisualsRef.current, ...patch };
      prologueVisualsRef.current = next;
      renderStateRef.current.prologueVisuals = next;
    },
    []
  );

  // Anima movimentação suave passo a passo usando deltaTime (sem saltos/flick)
  const animateWalk = useCallback(async (unitId: string, path: GridPoint[]) => {
    if (path.length === 0) return;
    const runId = activeRunIdRef.current;

    for (const step of path) {
      if (activeRunIdRef.current !== runId) return;
      const current = unitsRef.current.find((u) => u.id === unitId);
      if (!current) break;

      const startX = current.renderX;
      const startY = current.renderY;
      const dx = step.x - startX;
      const dy = step.y - startY;
      const dir: Direction =
        Math.abs(dx) >= Math.abs(dy)
          ? dx < 0
            ? 'left'
            : dx > 0
            ? 'right'
            : current.direction
          : dy < 0
          ? 'up'
          : dy > 0
          ? 'down'
          : current.direction;

      const live = renderStateRef.current.units;
      for (let i = 0; i < live.length; i++) {
        if (live[i].id === unitId) {
          live[i] = { ...live[i], animState: 'walk', direction: dir };
          break;
        }
      }
      unitsRef.current = [...live];
      synthAudio.playSfx('move');

      const distTiles = Math.hypot(dx, dy);
      const durationMs = Math.max(120, Math.round(distTiles * 175));
      const ok = await animateDeltaTime(
        durationMs,
        (t) => {
          const rx = startX + dx * t;
          const ry = startY + dy * t;
          const uArr = renderStateRef.current.units;
          for (let i = 0; i < uArr.length; i++) {
            if (uArr[i].id === unitId) {
              uArr[i] = { ...uArr[i], renderX: rx, renderY: ry, animState: 'walk', direction: dir };
              break;
            }
          }
        },
        () => activeRunIdRef.current !== runId
      );
      if (!ok) return;

      const nextUnits = unitsRef.current.map((u) =>
        u.id === unitId
          ? { ...u, x: step.x, y: step.y, renderX: step.x, renderY: step.y, direction: dir }
          : u
      );
      unitsRef.current = nextUnits;
      setUnits(nextUnits);
    }

    const idleUnits = unitsRef.current.map((u) =>
      u.id === unitId ? { ...u, animState: 'idle' as const, animTimer: 0 } : u
    );
    unitsRef.current = idleUnits;
    setUnits(idleUnits);
  }, []);

  const animateUnitGlide = useCallback(
    async (
      unitId: string,
      toX: number,
      toY: number,
      durationMs = 420,
      endDir?: Direction
    ) => {
      const current = unitsRef.current.find((u) => u.id === unitId);
      if (!current) return;
      const runId = activeRunIdRef.current;
      const startX = current.renderX;
      const startY = current.renderY;
      const dx = toX - startX;
      const dy = toY - startY;
      const moveDir: Direction =
        Math.abs(dx) > Math.abs(dy)
          ? dx < 0
            ? 'left'
            : 'right'
          : dy < 0
          ? 'up'
          : 'down';

      const live = renderStateRef.current.units;
      for (let i = 0; i < live.length; i++) {
        if (live[i].id === unitId) {
          live[i] = { ...live[i], animState: 'walk', direction: moveDir };
          break;
        }
      }
      unitsRef.current = [...live];
      synthAudio.playSfx('move');

      const ok = await animateDeltaTime(
        durationMs,
        (t) => {
          const ease = 1 - Math.pow(1 - t, 2);
          const uArr = renderStateRef.current.units;
          for (let i = 0; i < uArr.length; i++) {
            if (uArr[i].id === unitId) {
              uArr[i] = {
                ...uArr[i],
                renderX: startX + dx * ease,
                renderY: startY + dy * ease,
                animState: 'walk',
                direction: moveDir,
              };
              break;
            }
          }
        },
        () => activeRunIdRef.current !== runId
      );
      if (!ok) return;

      const finalUnits = unitsRef.current.map((u) =>
        u.id === unitId
          ? {
              ...u,
              x: Math.round(toX),
              y: Math.round(toY),
              renderX: toX,
              renderY: toY,
              animState: 'idle' as const,
              animTimer: 0,
              direction: endDir ?? u.direction,
            }
          : u
      );
      unitsRef.current = finalUnits;
      setUnits(finalUnits);
    },
    []
  );

  const triggerPrologueBeatEffects = useCallback(
    (beat: PrologueBeat, runId: number) => {
      const effect = beat.effect ?? 'none';

      if (effect === 't1_megatrix_enter') {
        const galaxia = { ...createGalaxiaUnit(), direction: 'up' as const };
        const boss = createMegaTrixBoss();
        const initialUnits = [galaxia, boss];
        setUnits(initialUnits);
        unitsRef.current = initialUnits;
        updatePrologueVisuals({
          portalTile: { x: 9, y: 9 },
          portalStyle: 'dark',
          sphereMode: 'normal',
          cracksVisible: false,
          orbVisionsActive: false,
        });
        emitBurst(9, 9, '#C084FC', 26);
        synthAudio.playSfx('cutin');

        void (async () => {
          await animateWalk(boss.id, [
            { x: 9, y: 8 },
            { x: 9, y: 7 },
            { x: 9, y: 6 },
            { x: 9, y: 5 },
          ]);
          if (activeRunIdRef.current !== runId) return;
          updatePrologueVisuals({ portalTile: null });
          setUnits((prev) =>
            prev.map((u) =>
              u.templateId === 'galaxia'
                ? { ...u, direction: 'down' }
                : u.id === boss.id
                ? { ...u, direction: 'up' }
                : u
            )
          );
        })();
      } else if (effect === 't1_galaxia_combat') {
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'galaxia'
              ? { ...u, animState: 'melee', animTimer: 0.25, direction: 'down' }
              : u.templateId === 'mega_trix'
              ? { ...u, animState: 'guard', animTimer: 0, direction: 'down' }
              : u
          )
        );
      } else if (effect === 't2_unfusion_charge') {
        synthAudio.playSfx('cutin');
        renderStateRef.current.shakeTrauma = 0.48;
        emitBurst(9, 5, '#A855F7', 28);
        emitBurst(9, 5, '#38BDF8', 18);
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'mega_trix'
              ? { ...u, animState: 'cast', animTimer: 0, direction: 'down' }
              : u
          )
        );
        setCutInData({
          unitTemplateId: 'mega_trix',
          unitName: 'Mega Trix',
          unitTitle: 'Fusão Sombria',
          faction: 'enemy',
          skillName: 'Desfusão Dimensional',
          quote: 'Icy · Darcy · Stormy',
          accentColor: '#C084FC',
        });
        window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          setCutInData(null);
        }, 1020);
      } else if (beat.id === 't1_megatrix_2') {
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'mega_trix'
              ? { ...u, animState: 'idle', animTimer: 0, direction: 'down' }
              : u
          )
        );
      } else if (effect === 't2_unfusion') {
        setCutInData(null);
        setWhiteFlashKey((k) => k + 1);
        synthAudio.playSfx('flash');
        renderStateRef.current.shakeTrauma = 0.72;
        emitBurst(9, 5, '#FFFFFF', 34);

        const enemies = createPrologueBattleEnemies();
        const darcyBase = enemies.find((u) => u.templateId === 'darcy')!;
        const icyBase = enemies.find((u) => u.templateId === 'icy')!;
        const stormyBase = enemies.find((u) => u.templateId === 'stormy')!;

        const darcy: Unit = {
          ...darcyBase,
          x: 8,
          y: 6,
          renderX: 8,
          renderY: 6,
          direction: 'up',
        };
        const icy: Unit = {
          ...icyBase,
          x: 9,
          y: 5,
          renderX: 9,
          renderY: 5,
          direction: 'up',
        };
        const stormy: Unit = {
          ...stormyBase,
          x: 10,
          y: 6,
          renderX: 10,
          renderY: 6,
          direction: 'up',
        };

        const galaxia =
          unitsRef.current.find((u) => u.templateId === 'galaxia') ??
          createGalaxiaUnit();
        const unfused = [galaxia, darcy, icy, stormy];
        setUnits(unfused);
        unitsRef.current = unfused;
      } else if (effect === 't2_galaxia_lower_guard') {
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'galaxia'
              ? { ...u, animState: 'idle', animTimer: 0, direction: 'down' }
              : u
          )
        );
      } else if (effect === 't3_stormy_spell') {
        // Galática volta a trabalhar na esfera e Stormy dispara um pequeno feitiço nela
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'galaxia'
              ? { ...u, animState: 'idle', animTimer: 0, direction: 'up' }
              : u
          )
        );
        window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          setUnits((prev) =>
            prev.map((u) =>
              u.templateId === 'stormy'
                ? { ...u, animState: 'cast', animTimer: 0, direction: 'up' }
                : u
            )
          );
          synthAudio.playSfx('cast');
          const projSpec = PROJECTILE_ASSETS.stormy_raio_tempestuoso;
          projectilesRef.current = [
            ...projectilesRef.current,
            {
              id: `t3_${Date.now()}`,
              projectileId: 'stormy_raio_tempestuoso',
              fromX: 10,
              fromY: 6,
              toX: GALAXY_SPHERE_TILE.x,
              toY: GALAXY_SPHERE_TILE.y,
              progress: 0,
              duration: 0.65,
              color: projSpec.color,
              glowColor: projSpec.glowColor,
            },
          ];
          renderStateRef.current.projectiles = projectilesRef.current;
        }, 200);

        window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          updatePrologueVisuals({
            cracksVisible: true,
            sphereMode: 'elevated_chaos',
            portalTile: { x: 9, y: 9 },
            portalStyle: 'dark',
          });
          emitBurst(GALAXY_SPHERE_TILE.x, GALAXY_SPHERE_TILE.y, '#EC4899', 26);
          emitBurst(9, 9, '#A855F7', 16);
          renderStateRef.current.shakeTrauma = 0.55;
          setUnits((prev) =>
            prev.map((u) =>
              u.templateId === 'stormy' ? { ...u, animState: 'idle' } : u
            )
          );
        }, 880);
      } else if (effect === 't4_sphere_explosion') {
        updatePrologueVisuals({
          sphereMode: 'elevated_chaos',
          cracksVisible: true,
          portalTile: null,
        });
        renderStateRef.current.shakeTrauma = 0.9;
        synthAudio.playSfx('hit');
        setWhiteFlashKey((k) => k + 1);
        emitBurst(GALAXY_SPHERE_TILE.x, GALAXY_SPHERE_TILE.y, '#FACC15', 38);
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'galaxia'
              ? {
                  ...u,
                  animState: 'damage',
                  animTimer: 0,
                  hitFlashTimer: 0.28,
                  direction: 'down',
                }
              : u
          )
        );
        window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          synthAudio.playSfx('hit');
          renderStateRef.current.shakeTrauma = 0.65;
          emitBurst(GALAXY_SPHERE_TILE.x, GALAXY_SPHERE_TILE.y, '#E879F9', 30);
          setUnits((prev) =>
            prev.map((u) =>
              u.templateId === 'galaxia'
                ? { ...u, animState: 'defeat', animTimer: 0 }
                : u
            )
          );
        }, 460);
      } else if (effect === 't5_trix_flee') {
        updatePrologueVisuals({
          portalTile: { x: 9, y: 9 },
          portalStyle: 'dark',
        });
        emitBurst(9, 9, '#A855F7', 22);
        void (async () => {
          await Promise.all([
            animateWalk('enemy_stormy', [
              { x: 9, y: 6 },
              { x: 9, y: 7 },
              { x: 9, y: 8 },
              { x: 9, y: 9 },
            ]),
            animateWalk('enemy_darcy', [
              { x: 9, y: 6 },
              { x: 9, y: 7 },
              { x: 9, y: 8 },
              { x: 9, y: 9 },
            ]),
            animateWalk('enemy_icy', [
              { x: 9, y: 6 },
              { x: 9, y: 7 },
              { x: 9, y: 8 },
              { x: 9, y: 9 },
            ]),
          ]);
          if (activeRunIdRef.current !== runId) return;
          setUnits((prev) => prev.filter((u) => u.templateId === 'galaxia'));
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('flash');
        })();
      } else if (effect === 't6_beryl_arrive') {
        renderStateRef.current.map = BERYL_CASTLE_MAP;
        updatePrologueVisuals({
          portalTile: { x: 9, y: OPPORTUNITY_PORTAL_TILE.y },
          portalStyle: 'dark',
          sphereMode: 'normal',
          cracksVisible: false,
          orbVisionsActive: false,
        });
        const beryl: Unit = {
          ...createBerylUnit(),
          x: 9,
          y: 3,
          renderX: 9,
          renderY: 1.48,
          direction: 'down',
        };
        const enemies = createPrologueBattleEnemies();
        const darcy: Unit = {
          ...enemies.find((u) => u.templateId === 'darcy')!,
          x: 8,
          y: 6,
          renderX: 8.35,
          renderY: 6.45,
          direction: 'up',
        };
        const icy: Unit = {
          ...enemies.find((u) => u.templateId === 'icy')!,
          x: 9,
          y: 6,
          renderX: 9.0,
          renderY: 6.25,
          direction: 'up',
        };
        const stormy: Unit = {
          ...enemies.find((u) => u.templateId === 'stormy')!,
          x: 10,
          y: 6,
          renderX: 9.65,
          renderY: 6.45,
          direction: 'up',
        };
        const scene2Units = [beryl, darcy, icy, stormy];
        setUnits(scene2Units);
        unitsRef.current = scene2Units;
        emitBurst(9, OPPORTUNITY_PORTAL_TILE.y, '#C084FC', 26);

        void (async () => {
          await Promise.all([
            animateUnitGlide(darcy.id, 7.95, 5.45, 520, 'up'),
            animateUnitGlide(icy.id, 9.0, 4.72, 580, 'up'),
            animateUnitGlide(stormy.id, 10.05, 5.45, 520, 'up'),
          ]);
          if (activeRunIdRef.current !== runId) return;
          updatePrologueVisuals({ portalTile: null });
          setUnits((prev) =>
            prev.map((u) => ({
              ...u,
              direction: u.id === beryl.id ? 'down' : 'up',
            }))
          );
        })();
      } else if (effect === 't7_orb_vision') {
        updatePrologueVisuals({ orbVisionsActive: true });
        emitBurst(9, 1.56, '#A855F7', 24);
        synthAudio.playSfx('cast');
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'beryl'
              ? { ...u, animState: 'cast', animTimer: 0, direction: 'down' }
              : u
          )
        );
        void (async () => {
          await animateUnitGlide('enemy_icy', 9.0, 4.46, 360, 'up');
          if (activeRunIdRef.current !== runId) return;
          setUnits((prev) =>
            prev.map((u) =>
              u.templateId === 'icy' ? { ...u, direction: 'up' } : u
            )
          );
        })();
      } else if (effect === 't8_opportunity_portal') {
        updatePrologueVisuals({
          portalTile: OPPORTUNITY_PORTAL_TILE,
          portalStyle: 'opportunity',
        });
        synthAudio.playSfx('heal');
        emitBurst(OPPORTUNITY_PORTAL_TILE.x, OPPORTUNITY_PORTAL_TILE.y, '#FEF08A', 28);
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'beryl'
              ? { ...u, animState: 'cast', animTimer: 0, direction: 'down' }
              : u
          )
        );
      } else if (effect === 't8_beryl_triumphant') {
        emitBurst(9, 1.64, '#C084FC', 20);
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'beryl'
              ? { ...u, animState: 'idle', animTimer: 0, direction: 'down' }
              : u
          )
        );
      } else if (effect === 't9_final_flash') {
        void (async () => {
          await Promise.all([
            animateUnitGlide(
              'npc_beryl',
              OPPORTUNITY_PORTAL_TILE.x,
              OPPORTUNITY_PORTAL_TILE.y,
              920,
              'down'
            ),
            animateUnitGlide(
              'enemy_icy',
              OPPORTUNITY_PORTAL_TILE.x,
              OPPORTUNITY_PORTAL_TILE.y,
              640,
              'down'
            ),
            animateUnitGlide(
              'enemy_darcy',
              OPPORTUNITY_PORTAL_TILE.x,
              OPPORTUNITY_PORTAL_TILE.y,
              580,
              'down'
            ),
            animateUnitGlide(
              'enemy_stormy',
              OPPORTUNITY_PORTAL_TILE.x,
              OPPORTUNITY_PORTAL_TILE.y,
              600,
              'down'
            ),
          ]);
          if (activeRunIdRef.current !== runId) return;
          setUnits([]);
          unitsRef.current = [];
          emitBurst(
            OPPORTUNITY_PORTAL_TILE.x,
            OPPORTUNITY_PORTAL_TILE.y,
            '#FFFFFF',
            36
          );
          synthAudio.playSfx('flash');
          setFinalWhiteFade(true);
        })();
      }
    },
    [animateUnitGlide, animateWalk, emitBurst, updatePrologueVisuals]
  );

  const updateExploration = useCallback(
    (
      updater:
        | Partial<ExplorationRenderState>
        | ((prev: ExplorationRenderState) => ExplorationRenderState)
    ) => {
      setExplorationState((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
        explorationRef.current = next;
        renderStateRef.current.exploration = next;
        return next;
      });
    },
    []
  );

  const computeNearbyPromptPx = useCallback(
    (fx: number, fy: number, exp: ExplorationRenderState): string | null => {
      if (!exp.active || exp.stage !== 'free_roam') return null;
      if (exp.scene === '1a_quarto') {
        if (
          exp.bunnyOutfit === 'pajama' &&
          pointInRect(fx, fy, HOUSE_1A_COORDS.wardrobeZone)
        ) {
          return 'Trocar de Roupa';
        }
        if (pointInRect(fx, fy, HOUSE_1A_COORDS.stairExitZone)) {
          return 'Descer Escada';
        }
        if (pointInRect(fx, fy, HOUSE_1A_COORDS.deskZone)) {
          return 'Ver Mesa';
        }
        if (!exp.bunnyInBed && pointInRect(fx, fy, HOUSE_1A_COORDS.bedZone)) {
          return 'Ver Cama';
        }
        return null;
      }
      if (exp.scene === '2d_praca') {
        if (pointInRect(fx, fy, PLAZA_2D_COORDS.returnExitTo2C)) {
          return '← Voltar à Rua';
        }
        return null;
      }
      if (exp.scene === '2e_escola') {
        if (
          Math.hypot(fx - SCHOOL_2E_COORDS.doorPos.x, fy - SCHOOL_2E_COORDS.doorPos.y) < 88
        ) {
          return '↑ Entrar na Escola';
        }
        const nearProp = findNearestInteractiveTokyoProp('2e_escola', fx, fy);
        if (nearProp) return nearProp.promptLabel ?? 'Examinar';
        return null;
      }
      if (exp.scene === '3a_sala') {
        const roomId = exp.classroomRoomId ?? activeClassroomRoomIdRef.current;
        const isReusable = roomId !== '3a_principal';
        if (
          (isReusable || ch3ClassroomCompletedRef.current) &&
          (pointInRect(fx, fy, CLASSROOM_REUSABLE_EXIT_DOOR) ||
            pointInRect(fx, fy, CLASSROOM_REUSABLE_EXIT_DOOR.clickRect))
        ) {
          return isReusable ? '↑ Voltar ao Corredor' : '↑ Sair da Sala';
        }
        const nearSnack = pickNearestAvailableClassroomSnack(
          fx,
          fy,
          roomId,
          collectedClassroomSnacksRef.current
        );
        if (isReusable) {
          if (nearSnack) {
            const def = SHOP_CATALOG.find((s) => s.id === nearSnack.itemId);
            return `Pegar ${def?.name ?? 'lanche'} na carteira`;
          }
          return null;
        }
        const picked = pickClassroom3ANpcByDistance([
          {
            id: 'haruna',
            dist: Math.hypot(fx - CLASSROOM_3A_NPCS.haruna.x, fy - CLASSROOM_3A_NPCS.haruna.y),
            radius: CLASSROOM_3A_NPCS.haruna.interactRadius,
          },
          {
            id: 'naru',
            dist: Math.hypot(fx - CLASSROOM_3A_NPCS.naru.x, fy - CLASSROOM_3A_NPCS.naru.y),
            radius: CLASSROOM_3A_NPCS.naru.interactRadius,
          },
          {
            id: 'umino',
            dist: Math.hypot(fx - CLASSROOM_3A_NPCS.umino.x, fy - CLASSROOM_3A_NPCS.umino.y),
            radius: CLASSROOM_3A_NPCS.umino.interactRadius,
          },
          {
            id: 'stella',
            dist: Math.hypot(fx - CLASSROOM_3A_NPCS.stella.x, fy - CLASSROOM_3A_NPCS.stella.y),
            radius: CLASSROOM_3A_NPCS.stella.interactRadius,
          },
        ]);
        if (nearSnack) {
          const snackDist = Math.hypot(fx - nearSnack.desk.x, fy - nearSnack.desk.y);
          const npcDist = picked
            ? Math.hypot(fx - CLASSROOM_3A_NPCS[picked].x, fy - CLASSROOM_3A_NPCS[picked].y)
            : Infinity;
          if (snackDist <= npcDist + 16) {
            const def = SHOP_CATALOG.find((s) => s.id === nearSnack.itemId);
            return `Pegar ${def?.name ?? 'lanche'} na carteira`;
          }
        }
        if (picked === 'haruna') {
          return 'Falar com Professora Haruna';
        }
        if (picked === 'naru') return 'Falar com Naru';
        if (picked === 'umino') return 'Falar com Umino';
        if (picked === 'stella') return 'Falar com Stella';
        return null;
      }
      if (exp.scene === '4b_zenite') {
        const dTurret = Math.hypot(
          fx - ZENITH_4B_COORDS.turretPos.x,
          fy - ZENITH_4B_COORDS.turretPos.y
        );
        const liveTecnaPos = tecna4BStateRef.current;
        const dTecna = Math.hypot(fx - liveTecnaPos.x, fy - liveTecnaPos.y);
        const dPortal = Math.hypot(
          fx - ZENITH_4B_COORDS.portalPos.x,
          fy - ZENITH_4B_COORDS.portalPos.y
        );
        if (dTurret < ZENITH_4B_COORDS.turretPos.interactRadius) {
          return zenithInspectedRef.current.has('turret')
            ? 'Rever Torreta Purificada'
            : 'Escanear Torreta de Energia';
        }
        if (dTecna < ZENITH_4B_COORDS.tecnaPos.interactRadius) {
          return 'Falar com Tecna';
        }
        if (dPortal < ZENITH_4B_COORDS.portalPos.interactRadius) {
          return 'Examinar Fenda Dimensional';
        }
        return null;
      }
      if (exp.scene === '3b_hall') {
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.hall.courtyardDoor)) return '◄ Pátio';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.hall.stairsUp1F)) return '▲ 1º Andar';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.hall.frontExit)) {
          return '▼ Saída da Escola (Rua das Cerejeiras)';
        }
        return null;
      }
      if (exp.scene === '3b_corredor_1f') {
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.stairsDown)) return '▼ Descer Andar';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.stairsUp)) return '▲ Subir Andar';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor)) return '▼ Sala 1A';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor)) return '▼ Sala 1B';
        return null;
      }
      if (exp.scene === '3b_corredor_2f') {
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.stairsDown)) return '▼ Descer Andar';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.stairsUp)) return '▲ Subir Andar';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor)) return '▼ Sala 2A';
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor)) return '▼ Sala 2B';
        return null;
      }
      if (exp.scene === '3c_patio') {
        if (pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.courtyard.hallDoor)) return '↑ Voltar ao Hall Térreo';
        if (
          shouldShowCourtyardMakoto({ rooftopCompleted: ch3PostRooftopActiveRef.current }) &&
          Math.hypot(
            fx - SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.x,
            fy - SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.y
          ) < SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.interactRadius
        ) {
          return ch3CourtyardBentoDoneRef.current ? 'Falar com Makoto' : 'Conversar com Makoto Kino';
        }
        return null;
      }
      if (exp.scene === '3d_telhado') {
        if (
          pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor) ||
          pointInRect(fx, fy, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoorClick)
        ) {
          return '▼ Descer (2º Andar)';
        }
        return null;
      }
      if (exp.scene === '5a_centro') {
        if (pointInRect(fx, fy, CENTRO_5A_TRIGGERS.toTokyoExit)) return '↑ Rua das Cerejeiras';
        if (pointInRect(fx, fy, CENTRO_5A_TRIGGERS.crownDoor)) {
          return canEnterCrownArcade({ rooftopCompleted: ch3PostRooftopActiveRef.current })
            ? '↑ Entrar no Salão Crown'
            : '🚪 Salão Crown (Fechado)';
        }
        const nearProp = findNearestInteractiveTokyoProp('5a_centro', fx, fy);
        if (nearProp) return nearProp.promptLabel ?? 'Examinar';
        return null;
      }
      if (exp.scene === '5b_crown') {
        if (pointInRect(fx, fy, CROWN_5B_TRIGGERS.toCentroExit)) return '↓ Centro de Tóquio';
        if (
          crownSecretDoorOpenRef.current &&
          pointInRect(fx, fy, CROWN_5B_TRIGGERS.secretDoor)
        ) {
          return '↑ Entrar na Base Secreta';
        }
        if (
          Math.hypot(fx - CROWN_5B_TRIGGERS.sailorVPos.x, fy - CROWN_5B_TRIGGERS.sailorVPos.y) <
          CROWN_5B_TRIGGERS.sailorVPos.interactRadius
        ) {
          return crownSecretDoorOpenRef.current ? 'Fliperama Sailor V' : 'Examinar Sailor V (Luna)';
        }
        if (
          pointInRect(fx, fy, CROWN_5B_TRIGGERS.mamoruTriggerZone) ||
          Math.hypot(fx - CROWN_5B_TRIGGERS.mamoruPos.x, fy - CROWN_5B_TRIGGERS.mamoruPos.y) < 130
        ) {
          return crownMamoruMetRef.current ? 'Falar com Mamoru Chiba' : 'Aproximar-se do Balcão';
        }
        return null;
      }
      if (exp.scene === '5c_base') {
        if (pointInRect(fx, fy, BASE_5C_TRIGGERS.toCrownExit)) {
          return baseScannedRef.current ? 'Avançar · Cap. 4 Cena 1' : '↓ Salão Crown';
        }
        if (pointInRect(fx, fy, BASE_5C_TRIGGERS.terminalZone)) {
          return baseScannedRef.current ? 'Ver Varredura de Portais' : 'Analisar Computadores';
        }
        if (
          Math.hypot(fx - BASE_5C_TRIGGERS.tecnaPos.x, fy - BASE_5C_TRIGGERS.tecnaPos.y) <
          BASE_5C_TRIGGERS.tecnaPos.interactRadius
        ) {
          return 'Falar com Tecna';
        }
        if (
          Math.hypot(fx - BASE_5C_TRIGGERS.amiPos.x, fy - BASE_5C_TRIGGERS.amiPos.y) <
          BASE_5C_TRIGGERS.amiPos.interactRadius
        ) {
          return 'Falar com Ami';
        }
        return null;
      }
      if (exp.scene === '2a_tokyo') {
        if (exp.scene2CMode) {
          if (pointInRect(fx, fy, TOKYO_2C_EXITS.schoolBridge)) {
            return '↑ Escola Juuban';
          }
          if (pointInRect(fx, fy, TOKYO_2C_EXITS.plazaRight)) {
            return 'Praça Comercial →';
          }
          if (pointInRect(fx, fy, TOKYO_2C_EXITS.southCenter)) {
            return ch3PostRooftopActiveRef.current ? '↓ Centro / Salão Crown' : '↓ Centro de Tóquio';
          }
          if (pointInRect(fx, fy, TOKYO_2C_EXITS.homeBlocked)) {
            return 'Casa (Bloqueado)';
          }
          const nearStall =
            Math.hypot(fx - TOKYO_2C_NPCS.stall.x, fy - TOKYO_2C_NPCS.stall.y) < 88;
          if (
            nearStall ||
            Math.hypot(fx - TOKYO_2C_NPCS.vendor.x, fy - TOKYO_2C_NPCS.vendor.y) <
              TOKYO_2C_NPCS.vendor.interactRadius
          ) {
            return 'Falar com Vendedor';
          }
          if (
            Math.hypot(fx - TOKYO_2C_NPCS.naru.x, fy - TOKYO_2C_NPCS.naru.y) <
            TOKYO_2C_NPCS.naru.interactRadius
          ) {
            return 'Falar com Naru';
          }
          const st = tokyoStudentRef.current;
          if (
            Math.hypot(fx - st.x, fy - st.y) < TOKYO_2C_NPCS.student.interactRadius
          ) {
            return 'Falar com Estudante';
          }
          if (
            Math.hypot(fx - TOKYO_2C_NPCS.citizen.x, fy - TOKYO_2C_NPCS.citizen.y) <
            TOKYO_2C_NPCS.citizen.interactRadius
          ) {
            return 'Falar com Moradora';
          }
          const nearProp = findNearestInteractiveTokyoProp('2a_tokyo', fx, fy);
          if (nearProp) return nearProp.promptLabel ?? 'Examinar';
          return null;
        }
        if (pointInRect(fx, fy, TOKYO_STREET_COORDS.ambushZone)) {
          return 'Encarar as Sombras';
        }
        if (
          Math.hypot(
            fx - TOKYO_STREET_COORDS.lunaWallPerchFoot.x,
            fy - TOKYO_STREET_COORDS.lunaWallPerchFoot.y
          ) < 88
        ) {
          return 'Falar com a Luna';
        }
        if (
          Math.hypot(
            fx - TOKYO_STREET_COORDS.stellaAfterCrash.x,
            fy - TOKYO_STREET_COORDS.stellaAfterCrash.y
          ) < 62
        ) {
          return 'Falar com a Stella';
        }
        return null;
      }
      if (pointInRect(fx, fy, HOUSE_1B_COORDS.genkanExitZone)) {
        return 'Sair de Casa';
      }
      if (!exp.toastPickedUp && pointInRect(fx, fy, HOUSE_1B_COORDS.tableZone)) {
        return 'Pegar Pão Torrado';
      }
      if (pointInRect(fx, fy, HOUSE_1B_COORDS.tvZone)) {
        return 'Assistir TV';
      }
      const momFoot = exp.momBlockingKitchen
        ? HOUSE_1B_COORDS.ikukoBlockFoot
        : HOUSE_1B_COORDS.ikukoStoveFoot;
      if (Math.hypot(fx - momFoot.x, fy - momFoot.y) < 58) {
        return 'Falar com a Mãe';
      }
      return null;
    },
    []
  );

  const startChapter1Scene1A = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    activeRunIdRef.current += 1;
    const runId = activeRunIdRef.current;
    dialogueResolverRef.current = null;
    setExplorationDialogue(null);
    clearEnemyPhaseTimer();
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setScene2BVictory(false);
    setCutInData(null);
    setShowInventoryModal(false);
    if (levelUpBannerTimerRef.current !== null) {
      window.clearTimeout(levelUpBannerTimerRef.current);
      levelUpBannerTimerRef.current = null;
    }
    setLevelUpBanner(null);

    const freshProgress = createDefaultHeroProgress();
    const freshInv = getDefaultInventory();
    battleStartCoinsRef.current = null;
    activeClassroomRoomIdRef.current = '3a_principal';
    collectedClassroomSnacksRef.current.clear();
    ch3ClassroomCompletedRef.current = false;
    ch3CourtyardBentoDoneRef.current = false;
    ch3DarkPortalActiveRef.current = false;
    ch3PostRooftopActiveRef.current = false;
    juubanTeacherCutsceneDoneRef.current = false;
    crownMamoruMetRef.current = false;
    crownSecretDoorOpenRef.current = false;
    baseScannedRef.current = false;
    heroProgressRef.current = freshProgress;
    setHeroProgress(freshProgress);
    coinsRef.current = INITIAL_COINS;
    setCoins(INITIAL_COINS);
    battleInventoryRef.current = freshInv;
    setBattleInventory(freshInv);
    try {
      localStorage.setItem(COINS_STORAGE_KEY, String(INITIAL_COINS));
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(freshInv));
    } catch {
      // ignore storage failure
    }
    setMetrics({
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
      coinsEarned: 0,
    });

    prologueVisualsRef.current = { ...DEFAULT_PROLOGUE_VISUALS };
    renderStateRef.current.prologueVisuals = { ...DEFAULT_PROLOGUE_VISUALS };
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    momBlockCooldownUntilRef.current = 0;
    stairWarningCooldownUntilRef.current = 0;
    momNudgingRef.current = false;
    bunnyInKitchenRef.current = false;
    lastPromptRef.current = null;
    bunnyPosRef.current = {
      x: BUNNY_BED_TILE.x,
      y: BUNNY_BED_TILE.y,
      dir: 'down',
      animState: 'idle',
    };
    setFinalWhiteFade(false);
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);
    setHoveredTile(null);

    const initialUnits = [
      createBunnyCivilUnit(BUNNY_BED_TILE.x, BUNNY_BED_TILE.y),
    ];
    setUnits(initialUnits);
    unitsRef.current = initialUnits;
    renderStateRef.current.map = QUARTO_BUNNY_MAP;
    renderStateRef.current.cameraTarget = {
      x: HOUSE_1A_COORDS.sleepCamera.x,
      y: HOUSE_1A_COORDS.sleepCamera.y,
      zoom: SCENE_1A_25D.cameraZoom,
    };

    const nextExp: ExplorationRenderState = {
      active: true,
      scene: '1a_quarto',
      stage: 'sleeping',
      bunnyOutfit: 'pajama',
      wardrobeShake: false,
      wardrobeOpenProgress: 0,
      bunnySpinAngle: 0,
      outfitSparkleProgress: 0,
      bedMadeAnim: 0,
      bedMade: false,
      tvNewsOpen: false,
      momBlockingKitchen: false,
      leftKitchenAfterToast: false,
      stairFallPhase: null,
      stairFallProgress: 0,
      bunnyInBed: true,
      bunnyHasToast: false,
      toastPickedUp: false,
      talkedToMom: false,
      inventory: [],
      toastNotification: null,
      wardrobeTiles: QUARTO_WARDROBE_TILES,
      stairTiles: QUARTO_STAIR_TILES,
      tableTiles: [],
      exitTiles: [],
      bedTiles: QUARTO_BED_TILES,
      deskTiles: QUARTO_DESK_TILES,
      tvTiles: [],
      portalCrashBeat: null,
      stellaOutfit: 'civil',
      activeLeader: 'bunny',
      scene2CMode: false,
      floatingWardrobe: null,
      stellaSparkleProgress: 0,
      nearbyPrompt: null,
      heroProgress: freshProgress,
      levelUpBanner: null,
    };
    updateExploration(nextExp);
    updateBattlePhase('chapter1_1a');
    setScreenState('playing');
    synthAudio.unlock();
    synthAudio.setBgmMode('exploration');

    void mostrarBannerCapitulo(
      '1ª TEMPORADA',
      'CAPÍTULO 1',
      'Uma Sailor Senshi nasce!'
    ).then(() => {
      if (activeRunIdRef.current !== runId) return;
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('regen');
      setExplorationDialogue({
        speakerId: 'ikuko',
        speakerName: 'Mãe da Bunny',
        speakerTitle: 'Ikuko Tsukino · Andar de baixo',
        portraitMood: 'battle',
        text: 'Bunnyyyyy, acooooorda, que já estás atrasada para a escola!',
        offScreen: true,
      });
    });
  }, [clearEnemyPhaseTimer, setPrologueBattleMode, updateBattlePhase, updateExploration]);

  const startChapter1Scene1B = useCallback(() => {
    clearChapterBanner();
    const runId = activeRunIdRef.current + 1;
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setScene2BVictory(false);
    activeRunIdRef.current = runId;
    clearEnemyPhaseTimer();
    prologueVisualsRef.current = { ...DEFAULT_PROLOGUE_VISUALS };
    renderStateRef.current.prologueVisuals = { ...DEFAULT_PROLOGUE_VISUALS };
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    momBlockCooldownUntilRef.current = 0;
    stairWarningCooldownUntilRef.current = 0;
    momNudgingRef.current = false;
    bunnyInKitchenRef.current = false;
    lastPromptRef.current = null;
    setExplorationDialogue(null);
    setHoveredTile(null);
    synthAudio.playSfx('select');

    const startUnit = footPxToUnit(
      HOUSE_1B_COORDS.stairStartFoot.x,
      HOUSE_1B_COORDS.stairStartFoot.y
    );
    const endUnit = footPxToUnit(
      HOUSE_1B_COORDS.stairLandingFoot.x,
      HOUSE_1B_COORDS.stairLandingFoot.y
    );
    const ikukoUnitPos = footPxToUnit(
      HOUSE_1B_COORDS.ikukoStoveFoot.x,
      HOUSE_1B_COORDS.ikukoStoveFoot.y
    );

    bunnyPosRef.current = {
      x: endUnit.x,
      y: endUnit.y,
      dir: 'down',
      animState: 'idle',
    };

    const bunny = {
      ...createBunnyCivilUnit(Math.round(startUnit.x), Math.round(startUnit.y)),
      renderX: startUnit.x,
      renderY: startUnit.y,
      animState: 'stair_slip' as const,
      direction: 'down' as const,
    };
    const ikuko = {
      ...createIkukoUnit(Math.round(ikukoUnitPos.x), Math.round(ikukoUnitPos.y)),
      renderX: ikukoUnitPos.x,
      renderY: ikukoUnitPos.y,
      direction: 'left' as const,
    };
    const sceneUnits = [bunny, ikuko];
    setUnits(sceneUnits);
    unitsRef.current = sceneUnits;
    renderStateRef.current.map = TERREO_TSUKINO_MAP;
    renderStateRef.current.cameraTarget = {
      x: HOUSE_1B_COORDS.stairLandingFoot.x,
      y: HOUSE_1B_COORDS.stairLandingFoot.y,
      zoom: SCENE_1B_25D.cameraZoom,
    };

    updateExploration((prev) => ({
      active: true,
      scene: '1b_terreo',
      stage: 'stair_fall',
      bunnyOutfit: 'uniform',
      wardrobeShake: false,
      wardrobeOpenProgress: 0,
      bunnySpinAngle: 0,
      outfitSparkleProgress: 0,
      bedMadeAnim: 0,
      bedMade: prev.bedMade,
      tvNewsOpen: false,
      momBlockingKitchen: false,
      leftKitchenAfterToast: false,
      stairFallPhase: 'alert',
      stairFallProgress: 0,
      bunnyInBed: false,
      bunnyHasToast: prev.bunnyHasToast,
      toastPickedUp: false,
      talkedToMom: false,
      inventory: prev.inventory,
      toastNotification: null,
      wardrobeTiles: [],
      stairTiles: [],
      tableTiles: TERREO_TABLE_TILES,
      exitTiles: TERREO_EXIT_TILES,
      bedTiles: [],
      deskTiles: [],
      tvTiles: TERREO_TV_TILES,
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_1b');

    // Sequência suave usando deltaTime:
    // Frame 1 (Escorregão, "!") -> Frame 1→2 (Rolando escada abaixo até 33%,62%)
    // -> Frame 3 (Queda de barriga) -> Frame 4 (Tonta + fala rápida) -> Idle 4D livre
    void (async () => {
      await sleep(240);
      if (activeRunIdRef.current !== runId) return;

      synthAudio.playSfx('melee');
      updateExploration({ stairFallPhase: 'sliding', stairFallProgress: 0 });

      let lastBurstT = 0;
      let lastShakeT = 0;
      const slid = await animateDeltaTime(
        900,
        (t) => {
          const rx = startUnit.x + (endUnit.x - startUnit.x) * t;
          const ry = startUnit.y + (endUnit.y - startUnit.y) * t;
          const tumblePose = t < 0.38 ? 'stair_slip' : 'stair_roll';
          updateExploration({ stairFallProgress: t });
          const live = renderStateRef.current.units;
          for (let i = 0; i < live.length; i++) {
            if (live[i].id === bunny.id) {
              live[i] = {
                ...live[i],
                animState: tumblePose,
                direction: 'down',
                renderX: rx,
                renderY: ry,
              };
              break;
            }
          }
          if (t - lastShakeT >= 0.16 && t >= 0.32) {
            lastShakeT = t;
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.22
            );
          }
          if (t - lastBurstT >= 0.18) {
            lastBurstT = t;
            emitBurst(rx, ry, '#FFFFFF', 5);
          }
        },
        () => activeRunIdRef.current !== runId
      );
      if (!slid) return;

      // Impacto cômico no patamar inferior — Frame 3 (de bruços no chão)
      renderStateRef.current.shakeTrauma = 0.5;
      synthAudio.playSfx('hit');
      emitBurst(endUnit.x, endUnit.y, '#FEF08A', 18);
      emitBurst(endUnit.x, endUnit.y, '#FFFFFF', 10);
      addPopup(endUnit.x, endUnit.y, 'Ai!', 'damage');
      updateExploration({ stairFallPhase: 'landed', stairFallProgress: 1 });
      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id
            ? {
                ...u,
                x: Math.round(endUnit.x),
                y: Math.round(endUnit.y),
                renderX: endUnit.x,
                renderY: endUnit.y,
                animState: 'stair_land',
                direction: 'down',
                animTimer: 0,
              }
            : u
        )
      );

      await sleep(380);
      if (activeRunIdRef.current !== runId) return;

      // Frame 4 (sentada tonta com estrelinhas) + fala rápida antes de liberar o movimento
      updateExploration({ stairFallPhase: 'dizzy', stairFallProgress: 1 });
      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id
            ? {
                ...u,
                x: Math.round(endUnit.x),
                y: Math.round(endUnit.y),
                renderX: endUnit.x,
                renderY: endUnit.y,
                animState: 'dizzy',
                direction: 'down',
                animTimer: 0,
              }
            : u
        )
      );
      setExplorationDialogue({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Estudante Atrasada',
        portraitMood: 'damage',
        text: 'Ai... minha cabeça! Desci a escada rápido demais!',
      });
    })();
  }, [addPopup, clearEnemyPhaseTimer, emitBurst, updateBattlePhase, updateExploration]);

  const openChapter1EndModal = useCallback(() => {
    activeRunIdRef.current += 1;
    dialogueResolverRef.current = null;
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    setExplorationDialogue(null);
    synthAudio.playSfx('victory');
    updateExploration((prev) => ({
      ...prev,
      transformOverlay: null,
      bunnyBrooch: null,
      portalCrashBeat: null,
      stellaOutfit: 'civil',
      activeLeader: 'bunny',
      scene2CMode: false,
      floatingWardrobe: null,
      stellaSparkleProgress: 0,
      nearbyPrompt: null,
      stage: 'free_roam',
    }));
    showExplorationToast('Jogo Salvo', 2000);
  }, [showExplorationToast, updateExploration]);

  const startChapter1Scene2BVictory = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    setCutInData(null);
    setHoveredTile(null);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setWhiteFlashKey((k) => k + 1);
    activeLeaderRef.current = 'bunny';
    leaderTrailRef.current = [];
    heldDirsRef.current.clear();
    walkGoalRef.current = null;

    // Commit earned coins on Battle 2B victory and clear rollback snapshot
    battleStartCoinsRef.current = null;

    // Preserve real surviving HP & MP from Battle 2B heroines so the Tokyo Vendor heal matters
    const prevBattleUnits = unitsRef.current;
    const sailorUnit = prevBattleUnits.find(
      (u) => u.templateId === 'sailor_moon' || u.templateId === 'bunny_civil'
    );
    const fairyStellaUnit = prevBattleUnits.find(
      (u) =>
        u.templateId === 'stella_winx' ||
        u.templateId === 'fairy_stella' ||
        u.templateId === 'stella_civil'
    );

    const bunnySpot = footPxToUnit(
      TOKYO_STREET_COORDS.bunnyAfterCrash.x,
      TOKYO_STREET_COORDS.bunnyAfterCrash.y
    );
    const stellaSpot = footPxToUnit(
      TOKYO_STREET_COORDS.stellaAfterCrash.x,
      TOKYO_STREET_COORDS.stellaAfterCrash.y
    );
    const lunaSpot = footPxToUnit(
      TOKYO_STREET_COORDS.lunaWallPerchFoot.x,
      TOKYO_STREET_COORDS.lunaWallPerchFoot.y
    );

    const bunnyCivil: Unit = transferBattleVitalsToCivil(
      hydrateFreshHeroFromProgress(
        {
          ...createBunnyCivilUnit(Math.round(bunnySpot.x), Math.round(bunnySpot.y)),
          renderX: bunnySpot.x,
          renderY: bunnySpot.y,
          animState: 'idle',
          direction: 'right',
        },
        heroProgressRef.current
      ),
      sailorUnit
    );
    const stellaCivil: Unit = transferBattleVitalsToCivil(
      hydrateFreshHeroFromProgress(
        {
          ...createStellaCivilUnit(Math.round(stellaSpot.x), Math.round(stellaSpot.y)),
          renderX: stellaSpot.x,
          renderY: stellaSpot.y,
          animState: 'idle',
          direction: 'left',
        },
        heroProgressRef.current
      ),
      fairyStellaUnit
    );
    const lunaPerch: Unit = {
      ...createLunaUnit(Math.round(lunaSpot.x), Math.round(lunaSpot.y)),
      renderX: lunaSpot.x,
      renderY: lunaSpot.y,
      direction: 'right',
      animState: 'perch',
    };

    const victoryCast: Unit[] = [bunnyCivil, stellaCivil, lunaPerch];
    setUnits(victoryCast);
    unitsRef.current = victoryCast;
    renderStateRef.current.units = victoryCast;
    renderStateRef.current.map = TOKYO_STREET_MAP;
    renderStateRef.current.cameraTarget = { x: 576, y: 512, zoom: 1.38 };

    tokyoStudentRef.current = {
      x: TOKYO_2C_NPCS.student.patrolLoop[0].x,
      y: TOKYO_2C_NPCS.student.patrolLoop[0].y,
      wpIdx: 1,
      dir: 'right',
      moving: true,
      animPhase: 0,
    };
    tokyoVendorMoodRef.current = 'idle';
    activeTokyoNpcRef.current = null;
    nearbyTokyoNpcRef.current = null;
    const initialNpcState: TokyoNpcRenderState = {
      activeNpcId: null,
      vendorMood: 'idle',
      nearbyNpcId: null,
      student: {
        x: tokyoStudentRef.current.x,
        y: tokyoStudentRef.current.y,
        dir: 'right',
        moving: true,
        animPhase: 0,
      },
    };
    // Pre-warm both 3x3 Tokyo NPC sheets immediately on Scene 2C entry
    getProcessedTokyoNpcSheets(TOKYO_NPC_ASSETS.sheet1Url, TOKYO_NPC_ASSETS.sheet2Url);

    updateExploration((prev) => ({
      ...prev,
      active: true,
      scene: '2a_tokyo',
      stage: 'cutscene',
      bunnyOutfit: 'uniform',
      stellaOutfit: 'civil',
      activeLeader: 'bunny',
      scene2CMode: true,
      tokyoNpcState: initialNpcState,
      floatingWardrobe: null,
      stellaSparkleProgress: 0,
      darkAmbushProgress: 0,
      skyPortal: null,
      rightBattlePortal: null,
      scratchEffect: null,
      alertMark: null,
      portalCrashBeat: null,
      transformOverlay: null,
      bunnyBrooch: null,
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_2c');
    synthAudio.playSfx('victory');

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    void (async () => {
      await sleep(420);
      if (activeRunIdRef.current !== runId) return;

      const v1 = await showLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Aliviada',
        portraitMood: 'neutral',
        text: 'Ufa… vencemos! E olha só, já voltamos pras nossas roupas normais bem a tempo!',
      });
      if (!v1) return;

      const v2 = await showLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Fada de Solária',
        portraitMood: 'neutral',
        text: 'Nada mal para a nossa estreia juntas, garota da lua! Meu poder solar deu um show!',
      });
      if (!v2) return;

      const v3 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Gata Misteriosa',
        portraitMood: 'battle',
        text: 'Excelente trabalho! Mas Bunny… você já olhou para o relógio?! Vocês estão super atrasadas!',
      });
      if (!v3) return;

      const v4 = await showLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Em Pânico',
        portraitMood: 'damage',
        text: 'O RELÓGIO?! Espera aí, Stella! Pra entrar na escola você precisa usar o uniforme igual ao meu! Vamos pedir um reserva lá na secretaria!',
      });
      if (!v4) return;

      // Stella estala os dedos e invoca o Guarda-Roupa Mágico Flutuante!
      const v5 = await showLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Princesa da Moda',
        portraitMood: 'neutral',
        text: 'Pedir um uniforme reserva? Ha! Que ofensa! Uma princesa de Solária nunca fica sem look pronto… *estala os dedos!*',
      });
      if (!v5) return;

      setExplorationDialogue(null);
      synthAudio.playSfx('cast');
      renderStateRef.current.cameraTarget = { x: 604, y: 500, zoom: 1.38 };
      const wp = TOKYO_STREET_COORDS.wardrobeHoverPos;

      // Spawn Frame 0 (closed) with golden sparkle burst
      updateExploration({
        floatingWardrobe: {
          x: wp.x,
          y: wp.y,
          frameIndex: 0,
          alpha: 0,
          scale: 0.3,
          sparkleProgress: 0,
        },
      });
      await animateDeltaTime(
        520,
        (t) => {
          const ease = 1 - Math.pow(1 - t, 3);
          updateExploration({
            floatingWardrobe: {
              x: wp.x,
              y: wp.y,
              frameIndex: 0,
              alpha: ease,
              scale: 0.35 + ease * 0.65,
              sparkleProgress: t,
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (activeRunIdRef.current !== runId) return;

      await sleep(360);
      if (activeRunIdRef.current !== runId) return;

      // Frame 1 (doors opening with golden light burst)
      synthAudio.playSfx('heal');
      updateExploration({
        floatingWardrobe: {
          x: wp.x,
          y: wp.y,
          frameIndex: 1,
          alpha: 1,
          scale: 1,
          sparkleProgress: 0.45,
        },
      });
      await sleep(420);
      if (activeRunIdRef.current !== runId) return;

      // Frame 2 (wide open revealing hanging sailor school uniform!)
      updateExploration({
        floatingWardrobe: {
          x: wp.x,
          y: wp.y,
          frameIndex: 2,
          alpha: 1,
          scale: 1.03,
          sparkleProgress: 0.85,
        },
      });
      await sleep(520);
      if (activeRunIdRef.current !== runId) return;

      // Bunny imediatamente avisa: "Não pode ter brilhantes!"
      const v6 = await showLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Atenção!',
        portraitMood: 'battle',
        text: 'Não pode ter brilhantes!',
      });
      if (!v6) return;

      setExplorationDialogue(null);
      synthAudio.playSfx('flash');
      setWhiteFlashKey((k) => k + 1);

      // Troca instantânea para Stella de uniforme escolar (Image 1) com flash de estrelinhas!
      let swapped = false;
      await animateDeltaTime(
        620,
        (t) => {
          if (!swapped && t >= 0.4) {
            swapped = true;
            updateExploration({ stellaOutfit: 'uniform' });
          }
          updateExploration({
            stellaSparkleProgress: t,
            floatingWardrobe: {
              x: wp.x,
              y: wp.y,
              frameIndex: 2,
              alpha: 1,
              scale: 1,
              sparkleProgress: t,
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (activeRunIdRef.current !== runId) return;
      updateExploration({ stellaOutfit: 'uniform', stellaSparkleProgress: 0 });

      // Fecha o guarda-roupa mágico (Frame 2 -> Frame 1 -> Frame 0) e dissolve em faíscas douradas!
      const v7 = await showLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Indignada com a Moda',
        portraitMood: 'damage',
        text: 'Sem brilhantes?! Aiii, sério isso?! Esse uniforme terráqueo é tão simples e sem glamour! Nem um cristalzinho… que crime contra a moda de Solária!',
      });
      if (!v7) return;

      setExplorationDialogue(null);
      synthAudio.playSfx('select');
      updateExploration({
        floatingWardrobe: {
          x: wp.x,
          y: wp.y,
          frameIndex: 1,
          alpha: 1,
          scale: 1,
          sparkleProgress: 0.35,
        },
      });
      await sleep(280);
      if (activeRunIdRef.current !== runId) return;

      updateExploration({
        floatingWardrobe: {
          x: wp.x,
          y: wp.y,
          frameIndex: 0,
          alpha: 1,
          scale: 0.96,
          sparkleProgress: 0.65,
        },
      });
      await animateDeltaTime(
        520,
        (t) => {
          updateExploration({
            floatingWardrobe: {
              x: wp.x,
              y: wp.y,
              frameIndex: 0,
              alpha: 1 - t,
              scale: 0.96 - t * 0.45,
              sparkleProgress: t,
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (activeRunIdRef.current !== runId) return;
      updateExploration({ floatingWardrobe: null });

      // Luna desce para a rua e acompanha as duas
      const lunaGroundSpot = footPxToUnit(
        TOKYO_STREET_COORDS.lunaGroundFoot.x - 42,
        TOKYO_STREET_COORDS.lunaGroundFoot.y + 32
      );
      setUnits((prev) =>
        prev.map((u) =>
          u.templateId === 'luna'
            ? {
                ...u,
                x: Math.round(lunaGroundSpot.x),
                y: Math.round(lunaGroundSpot.y),
                renderX: lunaGroundSpot.x,
                renderY: lunaGroundSpot.y,
                direction: 'right',
                animState: 'idle',
              }
            : u
        )
      );

      const v8 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Gata Misteriosa',
        portraitMood: 'neutral',
        text: 'Chega de desfile, meninas! A escola fica ali pela direita. Podem alternar quem lidera a corrida quando quiserem!',
      });
      if (!v8) return;

      // Inicializa estado de exploração livre com líder Bunny, seguidora Stella e gata Luna
      bunnyPosRef.current = {
        x: bunnySpot.x,
        y: bunnySpot.y,
        dir: 'right',
        animState: 'idle',
      };
      followerPosRef.current = {
        x: stellaSpot.x,
        y: stellaSpot.y,
        dir: 'left',
        animState: 'idle',
      };
      lunaFollowPosRef.current = {
        x: lunaGroundSpot.x,
        y: lunaGroundSpot.y,
        dir: 'right',
        animState: 'idle',
      };
      leaderTrailRef.current = [
        { x: TOKYO_STREET_COORDS.bunnyAfterCrash.x, y: TOKYO_STREET_COORDS.bunnyAfterCrash.y },
      ];
      activeLeaderRef.current = 'bunny';
      lastPromptRef.current = null;
      setExplorationDialogue(null);
      updateExploration((prev) => ({
        ...prev,
        stage: 'free_roam',
        activeLeader: 'bunny',
        stellaOutfit: 'uniform',
        scene2CMode: true,
        floatingWardrobe: null,
        stellaSparkleProgress: 0,
        nearbyPrompt: null,
      }));
      saveUnifiedExplorationState('2a_tokyo', TOKYO_STREET_COORDS.bunnyAfterCrash, 'right', {
        scene2CMode: true,
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
      });
    })();
  }, [clearEnemyPhaseTimer, saveUnifiedExplorationState, setTokyoBattleMode, updateBattlePhase, updateExploration]);

  const startChapter1Scene2CFromReturn = useCallback(
    (spawnFoot: Vec2 = TOKYO_2C_EXITS.plazaRight.returnPos) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      dialogueResolverRef.current = null;
      clearEnemyPhaseTimer();
      setCutInData(null);
      setHoveredTile(null);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setPrologueBattleMode(false);
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);
      vendingUsedThisVisitRef.current.clear();
      pendingTokyoPropIdRef.current = null;
      // Clear plaza defeat list so monsters respawn on next visit
      defeatedPlazaMonsterIdsRef.current = [];
      plazaMonstersRef.current = [];

      // Validate requested spawn against walkable mesh, walls, NPC boxes, and exit zone
      const hb2A = getFootHitbox25D('2a_tokyo');
      const solidBoxes2C = getTokyo2CSolidBoxes({
        x: tokyoStudentRef.current.x,
        y: tokyoStudentRef.current.y,
      });
      const candidateBunny: Vec2 = pointInRect(
        spawnFoot.x,
        spawnFoot.y,
        TOKYO_2C_EXITS.plazaRight
      )
        ? TOKYO_2C_EXITS.plazaRight.returnPos
        : spawnFoot;
      const safeBunnyFoot = findNearestWalkableSpot25D(
        candidateBunny,
        hb2A,
        SCENE_2A_25D,
        solidBoxes2C,
        120
      );
      const safeStellaFoot = findNearestWalkableSpot25D(
        {
          x: safeBunnyFoot.x + TOKYO_2C_EXITS.plazaRight.returnOffsets.stella.x,
          y: safeBunnyFoot.y + TOKYO_2C_EXITS.plazaRight.returnOffsets.stella.y,
        },
        hb2A,
        SCENE_2A_25D,
        solidBoxes2C,
        120
      );
      const safeLunaFoot = findNearestWalkableSpot25D(
        {
          x: safeBunnyFoot.x + TOKYO_2C_EXITS.plazaRight.returnOffsets.luna.x,
          y: safeBunnyFoot.y + TOKYO_2C_EXITS.plazaRight.returnOffsets.luna.y,
        },
        hb2A,
        SCENE_2A_25D,
        solidBoxes2C,
        120
      );

      // Guard against instant re-triggering of the Plaza exit (0.8s + leave zone)
      plazaExitGuardRef.current = {
        blockedUntilMs: performance.now() + PLAZA_EXIT_COOLDOWN_MS,
        mustLeaveZone: true,
      };

      const prevUnits = unitsRef.current;
      const prevBunny = prevUnits.find(
        (u) => u.templateId === 'bunny_civil' || u.templateId === 'sailor_moon'
      );
      const prevStella = prevUnits.find(
        (u) =>
          u.templateId === 'stella_civil' ||
          u.templateId === 'stella_winx' ||
          u.templateId === 'fairy_stella'
      );
      const bSpot = footPxToUnit(safeBunnyFoot.x, safeBunnyFoot.y);
      const sSpot = footPxToUnit(safeStellaFoot.x, safeStellaFoot.y);
      const lSpot = footPxToUnit(safeLunaFoot.x, safeLunaFoot.y);

      const bunnyUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(
          {
            ...createBunnyCivilUnit(Math.round(bSpot.x), Math.round(bSpot.y)),
            renderX: bSpot.x,
            renderY: bSpot.y,
            animState: 'idle',
            direction: 'left',
          },
          heroProgressRef.current
        ),
        prevBunny
      );
      const stellaUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(
          {
            ...createStellaCivilUnit(Math.round(sSpot.x), Math.round(sSpot.y)),
            renderX: sSpot.x,
            renderY: sSpot.y,
            animState: 'idle',
            direction: 'left',
          },
          heroProgressRef.current
        ),
        prevStella
      );
      const lunaUnit: Unit = {
        ...createLunaUnit(Math.round(lSpot.x), Math.round(lSpot.y)),
        renderX: lSpot.x,
        renderY: lSpot.y,
        animState: 'idle',
        direction: 'left',
      };

      const nextCast = [bunnyUnit, stellaUnit, lunaUnit];
      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = TOKYO_STREET_MAP;
      renderStateRef.current.cameraTarget = {
        x: safeBunnyFoot.x,
        y: safeBunnyFoot.y,
        zoom: 1.38,
      };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: 'left', animState: 'idle' };
      followerPosRef.current = { x: sSpot.x, y: sSpot.y, dir: 'left', animState: 'idle' };
      lunaFollowPosRef.current = { x: lSpot.x, y: lSpot.y, dir: 'left', animState: 'idle' };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [safeBunnyFoot];
      lastPromptRef.current = null;
      getProcessedTokyoNpcSheets(TOKYO_NPC_ASSETS.sheet1Url, TOKYO_NPC_ASSETS.sheet2Url);

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene: '2a_tokyo',
        stage: 'free_roam',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: true,
        plazaMonsters: [],
        schoolStudents: [],
        postRooftopActive: ch3PostRooftopActiveRef.current,
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
        tokyoNpcState: prev.tokyoNpcState ?? {
          activeNpcId: null,
          vendorMood: 'idle',
          nearbyNpcId: null,
          student: {
            x: tokyoStudentRef.current.x,
            y: tokyoStudentRef.current.y,
            dir: tokyoStudentRef.current.dir,
            moving: true,
            animPhase: 0,
          },
        },
      }));
      updateBattlePhase('chapter1_2c');
      setScreenState('playing');
      synthAudio.setBgmMode('exploration');
      saveUnifiedExplorationState('2a_tokyo', safeBunnyFoot, 'left', {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        defeatedPlazaMonsterIds: [],
      });
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      updateBattlePhase,
      updateExploration,
    ]
  );

  const startChapter1Scene2D = useCallback(
    (options?: {
      preserveDefeated?: boolean;
      returnPos?: Vec2;
      defeatedIdsOverride?: string[];
    }) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      dialogueResolverRef.current = null;
      clearEnemyPhaseTimer();
      setCutInData(null);
      setHoveredTile(null);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setPrologueBattleMode(false);
      setScene2BVictory(false);
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);

      if (options?.defeatedIdsOverride) {
        defeatedPlazaMonsterIdsRef.current = [...options.defeatedIdsOverride];
      } else if (!options?.preserveDefeated) {
        defeatedPlazaMonsterIdsRef.current = [];
      }

      const defeatedSet = new Set(defeatedPlazaMonsterIdsRef.current);
      const mobs: PlazaMonsterPatrol[] = PLAZA_2D_MONSTER_DEFS.map((def) => ({
        id: def.id,
        x: def.waypoints[0].x,
        y: def.waypoints[0].y,
        dir: 'right',
        animPhase: 0,
        waypointIdx: 1,
        waypoints: def.waypoints.map((p) => ({ x: p.x, y: p.y })),
        defeated: defeatedSet.has(def.id),
      }));
      plazaMonstersRef.current = mobs;

      const spawnFoot: Vec2 = options?.returnPos ?? {
        x: PLAZA_2D_COORDS.entryFrom2C.x,
        y: PLAZA_2D_COORDS.entryFrom2C.y,
      };
      const bSpot = footPxToUnit(spawnFoot.x, spawnFoot.y);
      const sSpot = footPxToUnit(spawnFoot.x + 28, spawnFoot.y + 18);
      const lSpot = footPxToUnit(spawnFoot.x - 24, spawnFoot.y + 22);

      const prevUnits = unitsRef.current;
      const prevBunny = prevUnits.find(
        (u) => u.templateId === 'bunny_civil' || u.templateId === 'sailor_moon'
      );
      const prevStella = prevUnits.find(
        (u) =>
          u.templateId === 'stella_civil' ||
          u.templateId === 'stella_winx' ||
          u.templateId === 'fairy_stella'
      );

      const bunnyUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(
          {
            ...createBunnyCivilUnit(Math.round(bSpot.x), Math.round(bSpot.y)),
            renderX: bSpot.x,
            renderY: bSpot.y,
            animState: 'idle',
            direction: 'right',
          },
          heroProgressRef.current
        ),
        prevBunny
      );
      const stellaUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(
          {
            ...createStellaCivilUnit(Math.round(sSpot.x), Math.round(sSpot.y)),
            renderX: sSpot.x,
            renderY: sSpot.y,
            animState: 'idle',
            direction: 'right',
          },
          heroProgressRef.current
        ),
        prevStella
      );
      const lunaUnit: Unit = {
        ...createLunaUnit(Math.round(lSpot.x), Math.round(lSpot.y)),
        renderX: lSpot.x,
        renderY: lSpot.y,
        animState: 'idle',
        direction: 'right',
      };

      const nextCast = [bunnyUnit, stellaUnit, lunaUnit];
      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = PLAZA_EXPLORE_MAP;
      renderStateRef.current.cameraTarget = { x: 640, y: 455, zoom: 1.24 };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: 'right', animState: 'idle' };
      followerPosRef.current = { x: sSpot.x, y: sSpot.y, dir: 'right', animState: 'idle' };
      lunaFollowPosRef.current = { x: lSpot.x, y: lSpot.y, dir: 'right', animState: 'idle' };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [spawnFoot];
      lastPromptRef.current = null;
      lastPlazaPosRef.current = { ...spawnFoot };

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene: '2d_praca',
        stage: 'free_roam',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: true,
        tokyoNpcState: null,
        plazaMonsters: mobs,
        schoolStudents: [],
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
      }));
      updateBattlePhase('chapter1_2d');
      setScreenState('playing');
      synthAudio.setBgmMode('exploration');
      saveUnifiedExplorationState('2d_praca', spawnFoot, 'right', {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        defeatedPlazaMonsterIds: [...defeatedPlazaMonsterIdsRef.current],
      });
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      updateBattlePhase,
      updateExploration,
    ]
  );

  const startChapter1Scene2E = useCallback(
    (spawnFoot?: Vec2) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      dialogueResolverRef.current = null;
      clearEnemyPhaseTimer();
      setCutInData(null);
      setHoveredTile(null);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setPrologueBattleMode(false);
      setScene2BVictory(false);
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);
      vendingUsedThisVisitRef.current.clear();
      pendingTokyoPropIdRef.current = null;
      setWhiteFlashKey((k) => k + 1);

      const students: SchoolStudentWalker[] = SCHOOL_2E_STUDENT_DEFS.map((def) => ({
        id: def.id,
        x: def.waypoints[0].x,
        y: def.waypoints[0].y,
        dir: 'right',
        animPhase: 0,
        waypointIdx: 1,
        speedPxPerSec: def.speedPxPerSec,
        variant: def.variant,
      }));
      schoolStudentsRef.current = students;
      plazaMonstersRef.current = [];
      defeatedPlazaMonsterIdsRef.current = [];
      getProcessedTokyoNpcSheets(TOKYO_NPC_ASSETS.sheet1Url, TOKYO_NPC_ASSETS.sheet2Url);

      const startFoot: Vec2 = spawnFoot ?? {
        x: SCHOOL_2E_COORDS.entryPos.x,
        y: SCHOOL_2E_COORDS.entryPos.y,
      };
      const bSpot = footPxToUnit(startFoot.x, startFoot.y);
      const sSpot = footPxToUnit(startFoot.x - 30, startFoot.y + 18);
      const lSpot = footPxToUnit(startFoot.x + 28, startFoot.y + 20);

      const prevUnits = unitsRef.current;
      const prevBunny = prevUnits.find(
        (u) => u.templateId === 'bunny_civil' || u.templateId === 'sailor_moon'
      );
      const prevStella = prevUnits.find(
        (u) =>
          u.templateId === 'stella_civil' ||
          u.templateId === 'stella_winx' ||
          u.templateId === 'fairy_stella'
      );

      const bunnyUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(
          {
            ...createBunnyCivilUnit(Math.round(bSpot.x), Math.round(bSpot.y)),
            renderX: bSpot.x,
            renderY: bSpot.y,
            animState: 'idle',
            direction: 'up',
          },
          heroProgressRef.current
        ),
        prevBunny
      );
      const stellaUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(
          {
            ...createStellaCivilUnit(Math.round(sSpot.x), Math.round(sSpot.y)),
            renderX: sSpot.x,
            renderY: sSpot.y,
            animState: 'idle',
            direction: 'up',
          },
          heroProgressRef.current
        ),
        prevStella
      );
      const lunaUnit: Unit = {
        ...createLunaUnit(Math.round(lSpot.x), Math.round(lSpot.y)),
        renderX: lSpot.x,
        renderY: lSpot.y,
        animState: 'idle',
        direction: 'up',
      };

      const nextCast = [bunnyUnit, stellaUnit, lunaUnit];
      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = SCHOOL_GATE_MAP;
      renderStateRef.current.cameraTarget = { x: 640, y: 445, zoom: 1.24 };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: 'up', animState: 'idle' };
      followerPosRef.current = { x: sSpot.x, y: sSpot.y, dir: 'up', animState: 'idle' };
      lunaFollowPosRef.current = { x: lSpot.x, y: lSpot.y, dir: 'up', animState: 'idle' };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [startFoot];
      lastPromptRef.current = null;

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene: '2e_escola',
        stage: 'free_roam',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: true,
        tokyoNpcState: null,
        plazaMonsters: [],
        schoolStudents: students,
        postRooftopActive: ch3PostRooftopActiveRef.current,
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
      }));
      updateBattlePhase('chapter1_2e');
      setScreenState('playing');
      synthAudio.playSfx('select');
      synthAudio.setBgmMode('exploration');
      showExplorationToast('Chegamos ao Portão da Escola Juuban!', 2800);
      saveUnifiedExplorationState('2e_escola', startFoot, 'up', {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
      });
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      showExplorationToast,
      updateBattlePhase,
      updateExploration,
    ]
  );

  const startChapter1Scene3A = useCallback(
    (entryOverride?: Vec2) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      clearEnemyPhaseTimer();
      dialogueResolverRef.current = null;
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);
      setShowLunaLetter(false);
      setCutInData(null);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setPrologueBattleMode(false);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setScene2BVictory(false);
      setFinalWhiteFade(false);
      activeTokyoNpcRef.current = null;
      nearbyTokyoNpcRef.current = null;
      activeClassroomNpcRef.current = null;
      nearbyClassroomNpcRef.current = null;
      classroomTalkedIdsRef.current.clear();
      classroomBellRungRef.current = false;
      activeClassroomRoomIdRef.current = '3a_principal';

      getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL);

      const isResume = Boolean(entryOverride);
      const skipTeacherCutscene =
        isResume ||
        juubanTeacherCutsceneDoneRef.current ||
        ch3ClassroomCompletedRef.current ||
        ch3PostRooftopActiveRef.current;
      if (!skipTeacherCutscene) {
        // Marca permanentemente assim que a cutscene da bronca da professora inicia pela 1ª vez
        juubanTeacherCutsceneDoneRef.current = true;
      }
      const sceneCfg = getScene25DConfig('3a_sala');
      const hb = getFootHitbox25D('3a_sala');
      const deskBoxes = getClassroom3ASolidBoxes();
      const startFoot = findNearestWalkableSpot25D(
        entryOverride ?? CLASSROOM_3A_COORDS.doorEntry,
        hb,
        sceneCfg,
        deskBoxes
      );
      const stellaStartFoot = findNearestWalkableSpot25D(
        isResume
          ? CLASSROOM_3A_COORDS.stellaEmptyDeskSpot
          : CLASSROOM_3A_COORDS.stellaDoorEntry,
        hb,
        sceneCfg,
        deskBoxes
      );
      const bSpot = footPxToUnit(startFoot.x, startFoot.y);
      const sSpot = footPxToUnit(stellaStartFoot.x, stellaStartFoot.y);

      const bunnyUnit: Unit = {
        ...createBunnyCivilUnit(bSpot.x, bSpot.y),
        renderX: bSpot.x,
        renderY: bSpot.y,
        animState: 'idle',
        direction: 'down',
      };
      const stellaUnit: Unit = {
        ...createStellaCivilUnit(sSpot.x, sSpot.y),
        renderX: sSpot.x,
        renderY: sSpot.y,
        animState: 'idle',
        direction: isResume ? 'right' : 'down',
      };

      const initialHarunaPose: HarunaPose = skipTeacherCutscene ? 'explaining' : 'angry';
      harunaPoseRef.current = initialHarunaPose;
      harunaDefaultPoseRef.current = skipTeacherCutscene ? 'explaining' : 'idle';

      const nextCast = [bunnyUnit, stellaUnit];
      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = CLASSROOM_3A_MAP;
      renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1.0 };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: skipTeacherCutscene ? 'right' : 'down', animState: 'idle' };
      followerPosRef.current = {
        x: sSpot.x,
        y: sSpot.y,
        dir: skipTeacherCutscene ? 'right' : 'down',
        animState: 'idle',
      };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [startFoot];
      lastPromptRef.current = null;

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene: '3a_sala',
        stage: skipTeacherCutscene ? 'free_roam' : 'cutscene',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: false,
        tokyoNpcState: null,
        plazaMonsters: [],
        schoolStudents: [],
        harunaPose: initialHarunaPose,
        nearbyClassroomNpcId: null,
        activeClassroomNpcId: null,
        classroomTalkedIds: [],
        classroomBellRung: false,
        classroomRoomId: '3a_principal',
        collectedClassroomSnacks: Array.from(collectedClassroomSnacksRef.current),
        bunnySeated3A: false,
        stellaSeated3A: false,
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
      }));
      updateBattlePhase('chapter1_3a');
      setScreenState('playing');
      synthAudio.playSfx('select');
      synthAudio.setBgmMode('exploration');
      showExplorationToast('Sala de Aula da Escola Juuban!', 2400);
      saveUnifiedExplorationState('3a_sala', startFoot, 'down', {
        scene2CMode: false,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        classroomRoomId: '3a_principal',
        collectedClassroomSnacks: Array.from(collectedClassroomSnacksRef.current),
        juubanTeacherCutsceneDone: true,
      });

      if (skipTeacherCutscene) return;

      const setHarunaPose = (pose: HarunaPose) => {
        harunaPoseRef.current = pose;
        updateExploration({ harunaPose: pose });
      };

      const syncUnitWalk = (
        templateId: 'bunny_civil' | 'stella_civil',
        footPt: Vec2,
        dir: Direction,
        animState: 'idle' | 'walk'
      ) => {
        const uPt = footPxToUnit(footPt.x, footPt.y);
        if (templateId === 'bunny_civil') {
          bunnyPosRef.current = { x: uPt.x, y: uPt.y, dir, animState };
        } else {
          followerPosRef.current = { x: uPt.x, y: uPt.y, dir, animState };
        }
        const updated = unitsRef.current.map((u) =>
          u.templateId === templateId
            ? {
                ...u,
                x: Math.round(uPt.x),
                y: Math.round(uPt.y),
                renderX: uPt.x,
                renderY: uPt.y,
                direction: dir,
                animState,
              }
            : u
        );
        unitsRef.current = updated;
        renderStateRef.current.units = updated;
        setUnits(updated);
      };

      const walkCharacterAlongPath = (
        templateId: 'bunny_civil' | 'stella_civil',
        fromPt: Vec2,
        toPt: Vec2,
        speedPxPerSec: number,
        finalDir: Direction
      ): Promise<boolean> => {
        if (activeRunIdRef.current !== runId) return Promise.resolve(false);
        const safeGoal = findNearestWalkableSpot25D(toPt, hb, sceneCfg, deskBoxes);
        const path = findPath25D(
          fromPt.x,
          fromPt.y,
          safeGoal.x,
          safeGoal.y,
          hb,
          sceneCfg,
          deskBoxes
        );
        const waypoints = path.length > 0 ? path : [safeGoal];
        let wpIdx = 0;
        let cur = { ...fromPt };
        let lastTs = performance.now();

        return new Promise((resolve) => {
          const stepFrame = (now: number) => {
            if (activeRunIdRef.current !== runId) {
              resolve(false);
              return;
            }
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
            lastTs = now;
            let remaining = speedPxPerSec * dt;
            let dir: Direction = finalDir;

            while (remaining > 0 && wpIdx < waypoints.length) {
              const target = waypoints[wpIdx];
              const dx = target.x - cur.x;
              const dy = target.y - cur.y;
              const dist = Math.hypot(dx, dy);
              if (dist <= 1) {
                cur = { ...target };
                wpIdx += 1;
                continue;
              }
              dir = getDirectionFromVector(dx, dy, dir);
              if (remaining >= dist) {
                cur = { ...target };
                remaining -= dist;
                wpIdx += 1;
              } else {
                cur = {
                  x: cur.x + (dx / dist) * remaining,
                  y: cur.y + (dy / dist) * remaining,
                };
                remaining = 0;
              }
            }

            if (wpIdx >= waypoints.length) {
              syncUnitWalk(templateId, safeGoal, finalDir, 'idle');
              resolve(true);
              return;
            }

            syncUnitWalk(templateId, cur, dir, 'walk');
            requestAnimationFrame(stepFrame);
          };
          requestAnimationFrame(stepFrame);
        });
      };

      const showLine = (line: ExplorationDialogue): Promise<boolean> => {
        if (activeRunIdRef.current !== runId) return Promise.resolve(false);
        return new Promise((resolve) => {
          dialogueResolverRef.current = () => {
            dialogueResolverRef.current = null;
            resolve(activeRunIdRef.current === runId);
          };
          setExplorationDialogue(line);
        });
      };

      void (async () => {
        await sleep(320);
        if (activeRunIdRef.current !== runId) return;

        // 1. Professora Haruna (brava - Topo-Dir da folha HD 2x2)
        setHarunaPose('angry');
        const l1 = await showLine({
          speakerId: 'classroom_haruna',
          speakerName: 'Professora Haruna',
          speakerTitle: 'Sala de Aula · Escola Juuban',
          portraitMood: 'battle',
          text: 'Bunny de novo atrasada? Depois tens as notas que tens! Vai já sentar na sua mesa!',
        });
        if (!l1) return;

        // Bunny caminha automaticamente até sua carteira perto da janela enquanto Stella aguarda na frente perto de Haruna
        const [okBunny] = await Promise.all([
          walkCharacterAlongPath(
            'bunny_civil',
            startFoot,
            CLASSROOM_3A_COORDS.bunnyWindowSpot,
            165,
            'right'
          ),
          walkCharacterAlongPath(
            'stella_civil',
            stellaStartFoot,
            CLASSROOM_3A_COORDS.stellaFrontSpot,
            120,
            'right'
          ),
        ]);
        if (!okBunny || activeRunIdRef.current !== runId) return;

        // Bunny se senta imediatamente na cadeira da sua carteira perto da janela enquanto Stella se apresenta
        updateExploration({ bunnySeated3A: true });

        // 2. Professora Haruna (neutra - Topo-Esq da folha HD 2x2)
        setHarunaPose('idle');
        const l2 = await showLine({
          speakerId: 'classroom_haruna',
          speakerName: 'Professora Haruna',
          speakerTitle: 'Sala de Aula · Escola Juuban',
          portraitMood: 'neutral',
          text: 'Agora Stella não é?',
        });
        if (!l2) return;

        // 3. Stella
        const l3 = await showLine({
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Aluna Nova',
          portraitMood: 'neutral',
          text: 'Sim professora!',
        });
        if (!l3) return;

        // 4. Professora Haruna (explicando - Baixo-Dir da folha HD 2x2)
        const l4 = await showLine({
          speakerId: 'classroom_haruna',
          speakerName: 'Professora Haruna',
          speakerTitle: 'Sala de Aula · Escola Juuban',
          portraitMood: 'cutin',
          text: 'Como é seu primeiro dia eu não vou lhe repreender, deve ser difícil saber onde é as coisas! Mas se apresente brevemente!',
        });
        if (!l4) return;

        // 5. Stella
        const l5 = await showLine({
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Aluna Nova',
          portraitMood: 'damage',
          text: 'Oi, Eu sou Stella a fa.... Uma aluna estrangeira da Dimen.... Ahm de Gardênia isso!',
        });
        if (!l5) return;

        // 6. Professora Haruna (explicando - Baixo-Dir da folha HD 2x2)
        const l6 = await showLine({
          speakerId: 'classroom_haruna',
          speakerName: 'Professora Haruna',
          speakerTitle: 'Sala de Aula · Escola Juuban',
          portraitMood: 'cutin',
          text: 'Pronto menina pode sentar aí lado da menina que você chegou junto!',
        });
        if (!l6) return;

        // Stella caminha até a sua própria carteira vazia logo ao lado da Bunny na fila do meio;
        // Professora Haruna muda para pose explicando / dando aula (Linha 1, Coluna 2)
        setHarunaPose('explaining');
        harunaDefaultPoseRef.current = 'explaining';
        const okStella = await walkCharacterAlongPath(
          'stella_civil',
          CLASSROOM_3A_COORDS.stellaFrontSpot,
          CLASSROOM_3A_COORDS.stellaEmptyDeskSpot,
          155,
          'right'
        );
        if (!okStella || activeRunIdRef.current !== runId) return;

        // Stella se senta na carteira vazia logo ao lado da Bunny
        updateExploration({ stellaSeated3A: true });

        // Pausa breve após sentar -> exibe animação da carta da Luna sobre a ilustração 16:9 (sem HUD/legendas/caixas de diálogo)
        await sleep(360);
        if (activeRunIdRef.current !== runId) return;

        setExplorationDialogue(null);
        updateExploration({
          stage: 'cutscene',
          harunaPose: 'explaining',
          bunnySeated3A: true,
          stellaSeated3A: true,
          toastNotification: null,
          nearbyPrompt: null,
        });
        setShowLunaLetter(true);
      })();
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      showExplorationToast,
      updateBattlePhase,
      updateExploration,
    ]
  );

  const startPlazaQuickBattle = useCallback(
    (monsterId: string) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      clearEnemyPhaseTimer();
      dialogueResolverRef.current = null;
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);
      setCutInData(null);
      setHoveredTile(null);
      setCombatForecast(null);
      setUndoMoveSnapshot(null);

      activePlazaMonsterIdRef.current = monsterId;
      const curFoot = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
      lastPlazaPosRef.current = { x: curFoot.x, y: curFoot.y };
      battleStartCoinsRef.current = coinsRef.current;

      setPrologueBattleMode(false);
      setShowPrologueTutorial(false);
      setTokyoBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setPlazaBattleMode(true);
      setScene2BVictory(false);
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('flash');

      const prevUnits = unitsRef.current;
      const prevBunny = prevUnits.find(
        (u) => u.templateId === 'bunny_civil' || u.templateId === 'sailor_moon'
      );
      const prevStella = prevUnits.find(
        (u) =>
          u.templateId === 'stella_civil' ||
          u.templateId === 'stella_winx' ||
          u.templateId === 'fairy_stella'
      );

      const sailorBattleUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(createSailorMoonUnit(1, 3), heroProgressRef.current),
        prevBunny
      );
      const stellaBattleUnit = transferBattleVitalsToCivil(
        hydrateFreshHeroFromProgress(createFairyStellaUnit(2, 1), heroProgressRef.current),
        prevStella
      );
      const fiend1 = createShadowFiendUnit(1, 7, 1);
      const fiend2 = createShadowFiendUnit(2, 8, 3);

      const battleRoster: Unit[] = [sailorBattleUnit, stellaBattleUnit, fiend1, fiend2];
      const initMetrics: BattleMetrics = {
        turns: 1,
        damageDealt: 0,
        skillsCast: 0,
        enemiesDefeated: 0,
        coinsEarned: 0,
      };
      setUnits(battleRoster);
      unitsRef.current = battleRoster;
      renderStateRef.current.units = battleRoster;
      renderStateRef.current.map = PLAZA_BATTLE_MAP;
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        sailorBattleUnit,
        1.06,
        PLAZA_BATTLE_MAP.id
      );

      updateExploration({
        ...INACTIVE_EXPLORATION,
        active: false,
        heroProgress: heroProgressRef.current,
      });
      setTurnNumber(1);
      setMetrics(initMetrics);
      metricsRef.current = initMetrics;
      setSelectedUnitId(sailorBattleUnit.id);
      setActionMode('select');
      setActiveSkill(null);
      updateBattlePhase('player');
      setScreenState('playing');
      synthAudio.setBgmMode('battle');
      saveProgress(battleRoster, 1, initMetrics, {
        isTokyoBattle: false,
        isPlazaBattle: true,
        exploration: {
          scene: '2d_praca',
          scene2CMode: true,
          bunnyOutfit: 'uniform',
          stellaOutfit: 'uniform',
          activeLeader: activeLeaderRef.current,
          bunnyPos: { x: curFoot.x, y: curFoot.y, dir: bunnyPosRef.current.dir },
          toastPickedUp: explorationRef.current.toastPickedUp,
          talkedToMom: explorationRef.current.talkedToMom,
          defeatedPlazaMonsterIds: [...defeatedPlazaMonsterIdsRef.current],
        },
      });
    },
    [
      clearEnemyPhaseTimer,
      saveProgress,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      updateBattlePhase,
      updateExploration,
    ]
  );

  const startChapter1Scene2BAmbush = useCallback(() => {
    clearChapterBanner();
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    setExplorationDialogue(null);
    setHoveredTile(null);
    setCutInData(null);
    setPrologueBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setTokyoBattleMode(true);
    setScene2BVictory(false);
    // Snapshot coins at start of Battle 2B so defeat/retry rolls back provisional drops
    if (battleStartCoinsRef.current === null) {
      battleStartCoinsRef.current = coinsRef.current;
    } else {
      const restored = restoreCoinsAfterRetry(battleStartCoinsRef.current, coinsRef.current);
      coinsRef.current = restored;
      setCoins(restored);
    }
    setTurnNumber(1);
    setMetrics({
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
      coinsEarned: 0,
    });
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);

    // Posições elevadas na faixa horizontal de pedra à esquerda da Arena 10x6 (Cena 2B: x ~ 22%–32%, y ~ 58%–74%)
    const bunnyTile = { x: 1, y: 3 };
    const stellaTile = { x: 2, y: 1 };
    const lunaTile = { x: 1.45, y: 2.05 };
    const rightPortalPx = { x: 947, y: 446 }; // x = 74%, y = 62%
    const fiendTargets = [
      { x: 7, y: 1 },
      { x: 8, y: 2 },
      { x: 7, y: 3 },
    ];
    const tokyoProj = getTacticalGridProjection('rua_toquio_battle');
    const portalHit = worldToGrid(rightPortalPx.x, rightPortalPx.y, tokyoProj, false);
    const portalSpawnTile = portalHit
      ? { x: portalHit.u - 0.5, y: portalHit.v - 0.5 }
      : { x: 7.5, y: 2.0 };

    const bunnyCivil: Unit = {
      ...createBunnyCivilUnit(bunnyTile.x, bunnyTile.y),
      renderX: bunnyTile.x,
      renderY: bunnyTile.y,
      direction: 'right',
      animState: 'idle',
    };
    const stellaCivil: Unit = {
      ...createStellaCivilUnit(stellaTile.x, stellaTile.y),
      renderX: stellaTile.x,
      renderY: stellaTile.y,
      direction: 'right',
      animState: 'idle',
    };
    const lunaPerch: Unit = {
      ...createLunaUnit(Math.round(lunaTile.x), Math.round(lunaTile.y)),
      renderX: lunaTile.x,
      renderY: lunaTile.y,
      direction: 'right',
      animState: 'idle',
    };

    const initialUnits: Unit[] = [bunnyCivil, stellaCivil, lunaPerch];
    setUnits(initialUnits);
    unitsRef.current = initialUnits;
    renderStateRef.current.units = initialUnits;
    renderStateRef.current.map = TOKYO_BATTLE_MAP;
    renderStateRef.current.cameraTarget = { x: 640, y: 405, zoom: 1.04 };

    updateExploration((prev) => ({
      ...prev,
      active: true,
      scene: '2a_tokyo',
      stage: 'cutscene',
      bunnyOutfit: 'uniform',
      skyPortal: null,
      rightBattlePortal: { x: rightPortalPx.x, y: rightPortalPx.y, progress: 0 },
      scratchEffect: null,
      alertMark: null,
      portalCrashBeat: null,
      stellaOutfit: 'civil',
      activeLeader: 'bunny',
      scene2CMode: false,
      floatingWardrobe: null,
      stellaSparkleProgress: 0,
      darkAmbushProgress: 0,
      transformOverlay: null,
      bunnyBrooch: null,
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_2b_ambush');
    setScreenState('playing');
    synthAudio.unlock();
    synthAudio.startBgm('battle');

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const playTransformSequence = async (opts: {
      targetTemplateId: 'bunny_civil' | 'stella_civil';
      sheetId: 'sailor_moon_transform' | 'stella_winx_transform';
      vfxId: 'sailor_moon_vfx' | 'stella_winx_vfx';
      glowColor: string;
    }): Promise<boolean> => {
      // Transformação 6-frames centralizada na tela com vinheta spotlight, flashes de luz, ondas de choque e tremor suave
      const centerPx = { x: 640, y: 545 };
      renderStateRef.current.cameraTarget = {
        x: 640,
        y: 385,
        zoom: 1.12,
      };
      const frames: Array<{
        frameIndex: number;
        vfxIndex: number;
        duration: number;
        baseAlpha: number;
      }> = [
        { frameIndex: 0, vfxIndex: 1, duration: 480, baseAlpha: 0.45 }, // Brooch / Ring activation
        { frameIndex: 1, vfxIndex: 1, duration: 520, baseAlpha: 0.95 }, // Starburst / Sunburst
        { frameIndex: 2, vfxIndex: 0, duration: 540, baseAlpha: 0.96 }, // Ribbons / Wings
        { frameIndex: 3, vfxIndex: 0, duration: 520, baseAlpha: 0.96 }, // Spiral aura
        { frameIndex: 4, vfxIndex: 1, duration: 480, baseAlpha: 0.78 }, // Tiara / Wings glow
        { frameIndex: 5, vfxIndex: 2, duration: 820, baseAlpha: 0.98 }, // Final pose Halo
      ];

      for (const step of frames) {
        if (activeRunIdRef.current !== runId) return false;
        if (step.frameIndex === 0) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('flash');
          renderStateRef.current.shakeTrauma = 0.24;
        } else if (step.frameIndex === 1) {
          synthAudio.playSfx('cutin');
          emitBurst(4.5, 2.2, opts.glowColor, 26);
          renderStateRef.current.shakeTrauma = 0.32;
        } else if (step.frameIndex === 2) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('heal');
          renderStateRef.current.shakeTrauma = 0.3;
        } else if (step.frameIndex === 5) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('flash');
          renderStateRef.current.shakeTrauma = 0.44;
          emitBurst(4.5, 2.2, '#FFFFFF', 28);
          emitBurst(4.5, 2.2, opts.glowColor, 26);
        }

        const ok = await animateDeltaTime(
          step.duration,
          (t) => {
            const pulse = 0.88 + 0.24 * Math.sin(t * Math.PI);
            const hasWave = step.frameIndex === 0 || step.frameIndex === 2 || step.frameIndex === 5;
            updateExploration({
              transformOverlay: {
                active: true,
                targetTemplateId: opts.targetTemplateId,
                sheetId: opts.sheetId,
                vfxId: opts.vfxId,
                frameIndex: step.frameIndex,
                vfxIndex: step.vfxIndex,
                vfxScale: pulse * (step.frameIndex === 5 ? 1.24 : 1.04),
                vfxRotation:
                  step.vfxIndex === 0
                    ? t * Math.PI * 1.4
                    : step.vfxIndex === 1
                    ? (step.frameIndex + t) * Math.PI * 1.2
                    : t * Math.PI * 0.9,
                vfxAlpha: step.baseAlpha * (step.frameIndex === 1 ? 0.55 + 0.45 * Math.sin(t * Math.PI) : 1),
                x: centerPx.x,
                y: centerPx.y,
                scale: 1.54,
                glowColor: opts.glowColor,
                shockwaveProgress: hasWave ? t : 0,
              },
            });
          },
          () => activeRunIdRef.current !== runId
        );
        if (!ok) return false;
      }
      return true;
    };

    void (async () => {
      // 1. Portal dimensional VERTICAL se abre no lado direito (x ~ 74%, y ~ 62%)
      synthAudio.playSfx('cutin');
      const openedRift = await animateDeltaTime(
        680,
        (t) => {
          updateExploration({
            rightBattlePortal: { x: rightPortalPx.x, y: rightPortalPx.y, progress: t },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!openedRift) return;

      // Três Demônios das Sombras emergem da fenda vertical e avançam para a formação direita da grade 10x6
      const emergingFiends: Unit[] = fiendTargets.map((_, idx) => ({
        ...createShadowFiendUnit(idx + 1, fiendTargets[idx].x, fiendTargets[idx].y),
        renderX: portalSpawnTile.x,
        renderY: portalSpawnTile.y,
        direction: 'left',
      }));
      synthAudio.playSfx('hit');
      renderStateRef.current.shakeTrauma = 0.55;
      emitBurst(portalSpawnTile.x, portalSpawnTile.y, '#A855F7', 30);

      const withFiends = [...initialUnits, ...emergingFiends];
      setUnits(withFiends);
      unitsRef.current = withFiends;
      renderStateRef.current.units = withFiends;

      const emerged = await animateDeltaTime(
        620,
        (t) => {
          const ease = 1 - Math.pow(1 - t, 3);
          const moved = unitsRef.current.map((u) => {
            if (u.faction !== 'enemy') return u;
            const idx = emergingFiends.findIndex((ef) => ef.id === u.id);
            if (idx < 0) return u;
            const dest = fiendTargets[idx];
            return {
              ...u,
              renderX: portalSpawnTile.x + (dest.x - portalSpawnTile.x) * ease,
              renderY: portalSpawnTile.y + (dest.y - portalSpawnTile.y) * ease,
            };
          });
          unitsRef.current = moved;
          renderStateRef.current.units = moved;
        },
        () => activeRunIdRef.current !== runId
      );
      if (!emerged) return;
      setUnits(unitsRef.current.map((u) => ({ ...u })));

      // Fecha suavemente o portal vertical à direita assim que os 3 monstros assumem suas posições
      const portalClosed = await animateDeltaTime(
        480,
        (t) => {
          const ease = t * t;
          updateExploration({
            rightBattlePortal: {
              x: rightPortalPx.x,
              y: rightPortalPx.y,
              progress: Math.max(0, 1 - ease),
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!portalClosed) return;
      updateExploration({ rightBattlePortal: null });

      const l1 = await showLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Assustada',
        portraitMood: 'damage',
        text: 'E-EI! O que são essas criaturas sombrias saindo daquela fenda gigante?!',
      });
      if (!l1) return;

      const l2 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Ao Lado de Bunny',
        portraitMood: 'battle',
        text: 'Bunny, pegue isto rápido! Você precisa despertar seu poder para salvar todos nós!',
      });
      if (!l2) return;

      // 2. Luna arremessa o broche lunar dourado em arco até a Bunny
      const lunaWorld = tileToWorld(lunaTile, TOKYO_BATTLE_MAP.id);
      const bunnyWorld = tileToWorld(bunnyTile, TOKYO_BATTLE_MAP.id);
      synthAudio.playSfx('heal');
      const tossed = await animateDeltaTime(
        620,
        (t) => {
          const arcY = Math.sin(t * Math.PI) * 78;
          updateExploration({
            bunnyBrooch: {
              x: lunaWorld.x + (bunnyWorld.x - lunaWorld.x) * t,
              y: lunaWorld.y - 18 + (bunnyWorld.y - 24 - (lunaWorld.y - 18)) * t - arcY,
              progress: t,
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!tossed) return;
      updateExploration({ bunnyBrooch: null });
      emitBurst(bunnyTile.x, bunnyTile.y, '#FACC15', 22);

      const l3 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Guia Mística',
        portraitMood: 'battle',
        text: 'Grite: Pelo Poder do Prisma Lunar, Make Up!',
      });
      if (!l3) return;

      const l4 = await showLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Segurando o Broche',
        portraitMood: 'battle',
        text: 'Pelo Poder do Prisma Lunar, Make Up!',
      });
      if (!l4) return;

      // 3. Transformação centralizada da Bunny -> Sailor Moon
      const bunnyTransformed = await playTransformSequence({
        targetTemplateId: 'bunny_civil',
        sheetId: 'sailor_moon_transform',
        vfxId: 'sailor_moon_vfx',
        glowColor: '#F472B6',
      });
      if (!bunnyTransformed) return;

      const sailorOnStreet: Unit = hydrateFreshHeroFromProgress(
        {
          ...createSailorMoonUnit(bunnyTile.x, bunnyTile.y),
          renderX: bunnyTile.x,
          renderY: bunnyTile.y,
          direction: 'right',
        },
        heroProgressRef.current
      );
      const afterSailor = unitsRef.current.map((u) =>
        u.templateId === 'bunny_civil' ? sailorOnStreet : u
      );
      setUnits(afterSailor);
      unitsRef.current = afterSailor;
      renderStateRef.current.units = afterSailor;
      renderStateRef.current.cameraTarget = { x: 640, y: 405, zoom: 1.04 };
      updateExploration({ transformOverlay: null });

      const l5 = await showLine({
        speakerId: 'sailor_moon',
        speakerName: 'Sailor Moon',
        speakerTitle: 'Guerreira da Lua',
        portraitMood: 'battle',
        text: 'Em nome da Lua, vou castigar-te!',
      });
      if (!l5) return;

      // 4. Transformação centralizada da Stella -> Magic Winx
      const l6 = await showLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Anel de Solária',
        portraitMood: 'battle',
        text: 'Minha vez de brilhar! Winx!',
      });
      if (!l6) return;

      const stellaTransformed = await playTransformSequence({
        targetTemplateId: 'stella_civil',
        sheetId: 'stella_winx_transform',
        vfxId: 'stella_winx_vfx',
        glowColor: '#FB923C',
      });
      if (!stellaTransformed) return;

      const stellaOnStreet: Unit = hydrateFreshHeroFromProgress(
        {
          ...createFairyStellaUnit(stellaTile.x, stellaTile.y),
          renderX: stellaTile.x,
          renderY: stellaTile.y,
          direction: 'right',
        },
        heroProgressRef.current
      );
      const afterStella = unitsRef.current.map((u) =>
        u.templateId === 'stella_civil' ? stellaOnStreet : u
      );
      setUnits(afterStella);
      unitsRef.current = afterStella;
      renderStateRef.current.units = afterStella;
      renderStateRef.current.cameraTarget = { x: 640, y: 405, zoom: 1.04 };
      updateExploration({ transformOverlay: null });

      const l7 = await showLine({
        speakerId: 'stella_winx',
        speakerName: 'Stella',
        speakerTitle: 'Fada de Solária',
        portraitMood: 'battle',
        text: 'Luz de Solária! Agora é com a gente, Sailor Moon!',
      });
      if (!l7) return;

      // 5. Clarão branco cinematográfico -> inicia imediatamente a Batalha Tática 10x6 na Arena!
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('flash');
      await sleep(320);
      if (activeRunIdRef.current !== runId) return;

      const sailorBattleUnit = hydrateFreshHeroFromProgress(
        createSailorMoonUnit(bunnyTile.x, bunnyTile.y),
        heroProgressRef.current
      );
      const stellaBattleUnit = hydrateFreshHeroFromProgress(
        createFairyStellaUnit(stellaTile.x, stellaTile.y),
        heroProgressRef.current
      );
      const fiend1 = createShadowFiendUnit(1, fiendTargets[0].x, fiendTargets[0].y);
      const fiend2 = createShadowFiendUnit(2, fiendTargets[1].x, fiendTargets[1].y);
      const fiend3 = createShadowFiendUnit(3, fiendTargets[2].x, fiendTargets[2].y);

      const battleRoster: Unit[] = [
        sailorBattleUnit,
        stellaBattleUnit,
        fiend1,
        fiend2,
        fiend3,
      ];
      setUnits(battleRoster);
      unitsRef.current = battleRoster;
      renderStateRef.current.units = battleRoster;
      renderStateRef.current.map = TOKYO_BATTLE_MAP;
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        sailorBattleUnit,
        1.06,
        TOKYO_BATTLE_MAP.id
      );

      updateExploration({
        ...INACTIVE_EXPLORATION,
        active: false,
      });
      setSelectedUnitId(sailorBattleUnit.id);
      setActionMode('select');
      setActiveSkill(null);
      updateBattlePhase('player');
      synthAudio.playSfx('select');
    })();
  }, [
    clearEnemyPhaseTimer,
    emitBurst,
    setPrologueBattleMode,
    setTokyoBattleMode,
    updateBattlePhase,
    updateExploration,
  ]);

  const startChapter1Scene2A = useCallback(() => {
    clearChapterBanner();
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setScene2BVictory(false);
    prologueVisualsRef.current = { ...DEFAULT_PROLOGUE_VISUALS };
    renderStateRef.current.prologueVisuals = { ...DEFAULT_PROLOGUE_VISUALS };
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    momBlockCooldownUntilRef.current = 0;
    stairWarningCooldownUntilRef.current = 0;
    momNudgingRef.current = false;
    bunnyInKitchenRef.current = false;
    lastPromptRef.current = null;
    setExplorationDialogue(null);
    setHoveredTile(null);
    setWhiteFlashKey((k) => k + 1);
    synthAudio.playSfx('regen');

    const bunnyStart = footPxToUnit(
      TOKYO_STREET_COORDS.bunnySpawn.x,
      TOKYO_STREET_COORDS.bunnySpawn.y
    );
    const bunnySpot = footPxToUnit(
      TOKYO_STREET_COORDS.bunnySpotLuna.x,
      TOKYO_STREET_COORDS.bunnySpotLuna.y
    );
    const bunnyApproach = footPxToUnit(
      TOKYO_STREET_COORDS.bunnyApproachLuna.x,
      TOKYO_STREET_COORDS.bunnyApproachLuna.y
    );
    const bunnyShock = footPxToUnit(
      TOKYO_STREET_COORDS.bunnyShockStepBack.x,
      TOKYO_STREET_COORDS.bunnyShockStepBack.y
    );
    const lunaGround = footPxToUnit(
      TOKYO_STREET_COORDS.lunaGroundFoot.x,
      TOKYO_STREET_COORDS.lunaGroundFoot.y
    );
    const lunaPerch = footPxToUnit(
      TOKYO_STREET_COORDS.lunaWallPerchFoot.x,
      TOKYO_STREET_COORDS.lunaWallPerchFoot.y
    );
    const portalUnit = footPxToUnit(
      TOKYO_STREET_COORDS.skyPortal.x,
      TOKYO_STREET_COORDS.skyPortal.y
    );
    const bunnyAfter = footPxToUnit(
      TOKYO_STREET_COORDS.bunnyAfterCrash.x,
      TOKYO_STREET_COORDS.bunnyAfterCrash.y
    );
    const stellaAfter = footPxToUnit(
      TOKYO_STREET_COORDS.stellaAfterCrash.x,
      TOKYO_STREET_COORDS.stellaAfterCrash.y
    );

    bunnyPosRef.current = {
      x: bunnyStart.x,
      y: bunnyStart.y,
      dir: 'right',
      animState: 'idle',
    };

    const bunny: Unit = {
      ...createBunnyCivilUnit(Math.round(bunnyStart.x), Math.round(bunnyStart.y)),
      renderX: bunnyStart.x,
      renderY: bunnyStart.y,
      direction: 'right',
      animState: 'walk',
    };
    const luna: Unit = {
      ...createLunaUnit(Math.round(lunaGround.x), Math.round(lunaGround.y)),
      renderX: lunaGround.x,
      renderY: lunaGround.y,
      direction: 'left',
      animState: 'sit',
    };

    const initialUnits = [bunny, luna];
    setUnits(initialUnits);
    unitsRef.current = initialUnits;
    renderStateRef.current.units = initialUnits;
    renderStateRef.current.map = TOKYO_STREET_MAP;
    renderStateRef.current.cameraTarget = {
      x: TOKYO_STREET_COORDS.bunnySpawn.x + 80,
      y: TOKYO_STREET_COORDS.bunnySpawn.y - 40,
      zoom: SCENE_2A_25D.cameraZoom,
    };

    updateExploration((prev) => ({
      active: true,
      scene: '2a_tokyo',
      stage: 'cutscene',
      bunnyOutfit: 'uniform',
      wardrobeShake: false,
      wardrobeOpenProgress: 0,
      bunnySpinAngle: 0,
      outfitSparkleProgress: 0,
      bedMadeAnim: 0,
      bedMade: prev.bedMade,
      tvNewsOpen: false,
      momBlockingKitchen: false,
      leftKitchenAfterToast: prev.leftKitchenAfterToast,
      stairFallPhase: null,
      stairFallProgress: 0,
      skyPortal: null,
      darkAmbushProgress: 0,
      scratchEffect: null,
      alertMark: null,
      cutsceneDone2A: false,
      bunnyInBed: false,
      bunnyHasToast: prev.bunnyHasToast,
      toastPickedUp: prev.toastPickedUp,
      talkedToMom: prev.talkedToMom,
      inventory: prev.inventory,
      toastNotification: null,
      wardrobeTiles: [],
      stairTiles: [],
      tableTiles: [],
      exitTiles: [],
      bedTiles: [],
      deskTiles: [],
      tvTiles: [],
      portalCrashBeat: null,
      stellaOutfit: 'civil',
      activeLeader: 'bunny',
      scene2CMode: false,
      floatingWardrobe: null,
      stellaSparkleProgress: 0,
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_2a');
    setScreenState('playing');

    const patchLiveUnit = (templateId: string, patch: Partial<Unit>) => {
      const live = renderStateRef.current.units;
      for (let i = 0; i < live.length; i++) {
        if (live[i].templateId === templateId) {
          live[i] = { ...live[i], ...patch };
          break;
        }
      }
      const ref = unitsRef.current;
      for (let i = 0; i < ref.length; i++) {
        if (ref[i].templateId === templateId) {
          ref[i] = { ...ref[i], ...patch };
          break;
        }
      }
    };

    const showCutsceneLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const walkLiveUnit = async (
      templateId: string,
      fromFoot: Vec2,
      toFoot: Vec2,
      durationMs: number,
      dir: Direction
    ) => {
      const fromU = footPxToUnit(fromFoot.x, fromFoot.y);
      const toU = footPxToUnit(toFoot.x, toFoot.y);
      return animateDeltaTime(
        durationMs,
        (t) => {
          const rx = fromU.x + (toU.x - fromU.x) * t;
          const ry = fromU.y + (toU.y - fromU.y) * t;
          patchLiveUnit(templateId, {
            x: Math.round(rx),
            y: Math.round(ry),
            renderX: rx,
            renderY: ry,
            direction: dir,
            animState: 'walk',
          });
          if (templateId === 'bunny_civil') {
            bunnyPosRef.current = { x: rx, y: ry, dir, animState: 'walk' };
            renderStateRef.current.cameraTarget = {
              x: fromFoot.x + (toFoot.x - fromFoot.x) * t + 30,
              y: fromFoot.y + (toFoot.y - fromFoot.y) * t - 36,
              zoom: SCENE_2A_25D.cameraZoom,
            };
          }
        },
        () => activeRunIdRef.current !== runId
      );
    };

    void (async () => {
      // 1. Bunny entra correndo/caminhando pela avenida das cerejeiras até avistar Luna
      const walkedIn = await walkLiveUnit(
        'bunny_civil',
        TOKYO_STREET_COORDS.bunnySpawn,
        TOKYO_STREET_COORDS.bunnySpotLuna,
        1550,
        'right'
      );
      if (!walkedIn) return;
      patchLiveUnit('bunny_civil', { animState: 'idle', direction: 'right' });
      bunnyPosRef.current = {
        x: bunnySpot.x,
        y: bunnySpot.y,
        dir: 'right',
        animState: 'idle',
      };
      renderStateRef.current.cameraTarget = {
        x: 440,
        y: 515,
        zoom: SCENE_2A_25D.cameraZoom,
      };

      const l1 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Estudante Atrasada',
        portraitMood: 'neutral',
        text: 'Ufa, que manhã linda! Ei… uma gatinha preta sentada perto da ponte? Por que ela está com um curativo na testa?!',
      });
      if (!l1) return;

      // 2. Bunny se aproxima para tentar tirar o curativo da testa da Luna
      const approached = await walkLiveUnit(
        'bunny_civil',
        TOKYO_STREET_COORDS.bunnySpotLuna,
        TOKYO_STREET_COORDS.bunnyApproachLuna,
        620,
        'right'
      );
      if (!approached) return;
      patchLiveUnit('bunny_civil', { animState: 'idle', direction: 'right' });

      const l2 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Curiosa',
        portraitMood: 'neutral',
        text: 'Coitadinha, colaram um band-aid bem na sua testa! Deixa eu tirar pra você…',
      });
      if (!l2) return;

      // 3. Luna fica furiosa (Row 2 Col 0) -> arranhão com efeito de garras (Row 2 Col 1)
      patchLiveUnit('luna', { animState: 'angry', direction: 'left' });
      synthAudio.playSfx('select');
      await sleep(380);
      if (activeRunIdRef.current !== runId) return;

      patchLiveUnit('luna', { animState: 'melee', direction: 'left' });
      synthAudio.playSfx('melee');
      renderStateRef.current.shakeTrauma = 0.45;
      const scratchAnim = await animateDeltaTime(
        340,
        (t) => {
          updateExploration({
            scratchEffect: {
              x: TOKYO_STREET_COORDS.bunnyApproachLuna.x + 12,
              y: TOKYO_STREET_COORDS.bunnyApproachLuna.y - 26,
              progress: t,
            },
            alertMark: {
              x: TOKYO_STREET_COORDS.bunnyShockStepBack.x,
              y: TOKYO_STREET_COORDS.bunnyShockStepBack.y - 68,
              text: '!',
              progress: t,
            },
          });
          const jumpT = Math.sin(t * Math.PI);
          const rx = bunnyApproach.x + (bunnyShock.x - bunnyApproach.x) * t;
          const ry =
            bunnyApproach.y + (bunnyShock.y - bunnyApproach.y) * t - jumpT * 0.45;
          patchLiveUnit('bunny_civil', {
            x: Math.round(rx),
            y: Math.round(ry),
            renderX: rx,
            renderY: ry,
            direction: 'right',
            animState: 'damage',
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!scratchAnim) return;
      updateExploration({ scratchEffect: null, alertMark: null });
      patchLiveUnit('bunny_civil', {
        x: Math.round(bunnyShock.x),
        y: Math.round(bunnyShock.y),
        renderX: bunnyShock.x,
        renderY: bunnyShock.y,
        direction: 'right',
        animState: 'damage',
      });
      patchLiveUnit('luna', { animState: 'angry', direction: 'left' });

      const l3 = await showCutsceneLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Gata Misteriosa',
        portraitMood: 'battle',
        text: 'Miau! Nem ouse encostar no meu curativo! Sabe quanto tempo levei pra encontrá-la?!',
      });
      if (!l3) return;

      const l4 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Em Choque',
        portraitMood: 'damage',
        text: 'A-AAAAH! A gata falou comigo?! Isso só pode ser sonho de quem não tomou café!',
      });
      if (!l4) return;

      // 4. Luna salta em arco parabólico até o alto do muro/ponte de pedra (Row 2 Col 2 -> Row 3 Col 0)
      synthAudio.playSfx('select');
      const jumped = await animateDeltaTime(
        460,
        (t) => {
          const arc = Math.sin(t * Math.PI) * 1.1;
          const rx = lunaGround.x + (lunaPerch.x - lunaGround.x) * t;
          const ry = lunaGround.y + (lunaPerch.y - lunaGround.y) * t - arc;
          patchLiveUnit('luna', {
            x: Math.round(rx),
            y: Math.round(ry),
            renderX: rx,
            renderY: ry,
            direction: 'left',
            animState: 'jump',
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!jumped) return;
      patchLiveUnit('luna', {
        x: Math.round(lunaPerch.x),
        y: Math.round(lunaPerch.y),
        renderX: lunaPerch.x,
        renderY: lunaPerch.y,
        direction: 'left',
        animState: 'perch',
      });
      setUnits(renderStateRef.current.units.map((u) => ({ ...u })));
      patchLiveUnit('bunny_civil', { animState: 'idle', direction: 'right' });

      // 5. Portal dimensional dourado-alaranjado se abre no céu acima da avenida
      renderStateRef.current.cameraTarget = {
        x: 400,
        y: 360,
        zoom: 1.22,
      };
      synthAudio.playSfx('cutin');
      const openedPortal = await animateDeltaTime(
        680,
        (t) => {
          updateExploration({
            skyPortal: {
              x: TOKYO_STREET_COORDS.skyPortal.x,
              y: TOKYO_STREET_COORDS.skyPortal.y,
              progress: t,
              style: 'golden',
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!openedPortal) return;
      emitBurst(portalUnit.x, portalUnit.y, '#FDE047', 22);
      emitBurst(portalUnit.x, portalUnit.y, '#FB923C', 18);

      // Frame 1: Stella despenca de cabeça para baixo bem acima da Bunny assustada
      const stellaUnit: Unit = {
        ...createStellaCivilUnit(Math.round(bunnyShock.x), Math.round(bunnyShock.y)),
        renderX: bunnyShock.x,
        renderY: bunnyShock.y,
        direction: 'left',
        animState: 'damage',
      };
      renderStateRef.current.units = [...renderStateRef.current.units, stellaUnit];
      unitsRef.current = [...renderStateRef.current.units];
      setUnits(renderStateRef.current.units.map((u) => ({ ...u })));
      updateExploration({ portalCrashBeat: 'falling' });

      const l5 = await showCutsceneLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'No Muro de Pedra',
        portraitMood: 'damage',
        text: 'Espera… olhe para o céu! Uma fenda dimensional está se abrindo bem acima de nós!',
      });
      if (!l5) return;

      // 6. Queda cômica e impacto na avenida de pedra!
      synthAudio.playSfx('melee');
      const dropped = await animateDeltaTime(
        520,
        (t) => {
          const ease = t * t;
          renderStateRef.current.cameraTarget = {
            x: 400 + (380 - 400) * ease,
            y: 360 + (525 - 360) * ease,
            zoom: 1.22 + (SCENE_2A_25D.cameraZoom - 1.22) * ease,
          };
        },
        () => activeRunIdRef.current !== runId
      );
      if (!dropped) return;

      // Impacto cômico! Frame 2: Bunny esmagada com olhos em espiral e Stella sentada nas costas com estrelinhas
      setWhiteFlashKey((k) => k + 1);
      renderStateRef.current.shakeTrauma = 0.56;
      synthAudio.playSfx('hit');
      emitBurst(bunnyShock.x, bunnyShock.y, '#FEF08A', 24);
      emitBurst(bunnyShock.x, bunnyShock.y, '#FFFFFF', 18);
      addPopup(bunnyShock.x, bunnyShock.y, 'CRASH!', 'damage');
      patchLiveUnit('bunny_civil', {
        x: Math.round(bunnyShock.x),
        y: Math.round(bunnyShock.y),
        renderX: bunnyShock.x,
        renderY: bunnyShock.y,
        direction: 'right',
        animState: 'damage',
      });
      patchLiveUnit('stella_civil', {
        x: Math.round(bunnyShock.x),
        y: Math.round(bunnyShock.y),
        renderX: bunnyShock.x,
        renderY: bunnyShock.y + 0.02,
        direction: 'left',
        animState: 'idle',
      });
      updateExploration({ portalCrashBeat: 'squashed' });

      const closedPortal = await animateDeltaTime(
        520,
        (t) => {
          updateExploration({
            skyPortal: {
              x: TOKYO_STREET_COORDS.skyPortal.x,
              y: TOKYO_STREET_COORDS.skyPortal.y,
              progress: Math.max(0, 1 - t),
              style: 'golden',
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!closedPortal) return;
      updateExploration({ skyPortal: null });
      renderStateRef.current.cameraTarget = {
        x: TOKYO_STREET_COORDS.bunnyShockStepBack.x,
        y: TOKYO_STREET_COORDS.bunnyShockStepBack.y - 35,
        zoom: 1.35,
      };
      setUnits(renderStateRef.current.units.map((u) => ({ ...u })));

      // 7. Diálogo cômico exato — Frame 2 (Stella sentada nas costas da Bunny esmagada)
      const l6 = await showCutsceneLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Fada de Solaria',
        portraitMood: 'neutral',
        text: 'Aiii, não foi tão ruim assim!',
      });
      if (!l6) return;

      const l6b = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Esmagada no Chão',
        portraitMood: 'damage',
        text: 'Urrrgh... ai, as minhas costas...!',
      });
      if (!l6b) return;

      // Frame 3 (Stella de pé / discussão lado a lado com Bunny sentada esfregando as costas)
      patchLiveUnit('bunny_civil', {
        x: Math.round(bunnyAfter.x),
        y: Math.round(bunnyAfter.y),
        renderX: bunnyAfter.x,
        renderY: bunnyAfter.y,
        direction: 'right',
        animState: 'idle',
      });
      patchLiveUnit('stella_civil', {
        x: Math.round(stellaAfter.x),
        y: Math.round(stellaAfter.y),
        renderX: stellaAfter.x,
        renderY: stellaAfter.y,
        direction: 'left',
        animState: 'idle',
      });
      setUnits(renderStateRef.current.units.map((u) => ({ ...u })));
      renderStateRef.current.cameraTarget = {
        x: TOKYO_STREET_COORDS.bunnyShockStepBack.x,
        y: TOKYO_STREET_COORDS.bunnyShockStepBack.y - 30,
        zoom: 1.35,
      };
      updateExploration({ portalCrashBeat: 'arguing' });
      const l7 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Furiosa',
        portraitMood: 'battle',
        text: 'Miúda estúpida, vê por onde cais!',
      });
      if (!l7) return;

      patchLiveUnit('stella_civil', { animState: 'idle', direction: 'left' });
      const l8 = await showCutsceneLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Indignada',
        portraitMood: 'battle',
        text: 'Não é para tanto, até sou levezinha',
      });
      if (!l8) return;

      const l9 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Furiosa',
        portraitMood: 'battle',
        text: 'É, és levezinha, só tens ossos grandes, elefanta!',
      });
      if (!l9) return;

      // 8. Aviso imediato da Luna e transição direta para a arena de batalha (Cena 2B)
      updateExploration({ portalCrashBeat: null });
      synthAudio.playSfx('hit');
      renderStateRef.current.cameraTarget = {
        x: 560,
        y: 515,
        zoom: 1.32,
      };
      const l11 = await showCutsceneLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'No Muro de Pedra',
        portraitMood: 'battle',
        text: 'Meninas, cuidado! Sombras dimensionais estão rasgando a rua bem à nossa frente — preparem-se!',
      });
      if (!l11) return;

      // 9. Inicia imediatamente a Cena 2B (Portal vertical à direita, Transformações & Batalha Tática 10x6)
      startChapter1Scene2BAmbush();
    })();
  }, [
    addPopup,
    clearEnemyPhaseTimer,
    emitBurst,
    setTokyoBattleMode,
    startChapter1Scene2BAmbush,
    updateBattlePhase,
    updateExploration,
  ]);

  const finishChapter1Part1 = useCallback(() => {
    startChapter1Scene2A();
  }, [startChapter1Scene2A]);

  const handleWakeUpBunny = useCallback(() => {
    if (
      battlePhaseRef.current !== 'chapter1_1a' ||
      explorationRef.current.stage !== 'sleeping'
    ) {
      return;
    }
    setExplorationDialogue(null);
    synthAudio.playSfx('select');

    const wakeUnit = footPxToUnit(
      HOUSE_1A_COORDS.wakeStandFoot.x,
      HOUSE_1A_COORDS.wakeStandFoot.y
    );
    bunnyPosRef.current = {
      x: wakeUnit.x,
      y: wakeUnit.y,
      dir: 'down',
      animState: 'idle',
    };
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    lastPromptRef.current = null;

    setUnits((prev) =>
      prev.map((u) =>
        u.templateId === 'bunny_civil'
          ? {
              ...u,
              x: Math.round(wakeUnit.x),
              y: Math.round(wakeUnit.y),
              renderX: wakeUnit.x,
              renderY: wakeUnit.y,
              animState: 'idle',
              direction: 'down',
            }
          : u
      )
    );

    updateExploration((prev) => {
      const next: ExplorationRenderState = {
        ...prev,
        stage: 'free_roam',
        bunnyOutfit: 'pajama',
        bunnyInBed: false,
        wardrobeShake: false,
        outfitSparkleProgress: 0,
      };
      next.nearbyPrompt = computeNearbyPromptPx(
        HOUSE_1A_COORDS.wakeStandFoot.x,
        HOUSE_1A_COORDS.wakeStandFoot.y,
        next
      );
      lastPromptRef.current = next.nearbyPrompt;
      return next;
    });
  }, [computeNearbyPromptPx, updateExploration]);

  const moveIkukoToBlockKitchen = useCallback(
    (runId: number) => {
      const ikuko = unitsRef.current.find((u) => u.templateId === 'ikuko');
      if (!ikuko) return;
      if (explorationRef.current.momBlockingKitchen) return;

      updateExploration({
        leftKitchenAfterToast: true,
        momBlockingKitchen: true,
      });

      const fromX = ikuko.renderX;
      const fromY = ikuko.renderY;
      const blockUnit = footPxToUnit(
        HOUSE_1B_COORDS.ikukoBlockFoot.x,
        HOUSE_1B_COORDS.ikukoBlockFoot.y
      );

      setUnits((prev) =>
        prev.map((u) =>
          u.id === ikuko.id
            ? { ...u, animState: 'walk', direction: 'left' }
            : u
        )
      );

      void (async () => {
        const ok = await animateDeltaTime(
          520,
          (t) => {
            const rx = fromX + (blockUnit.x - fromX) * t;
            const ry = fromY + (blockUnit.y - fromY) * t;
            const live = renderStateRef.current.units;
            for (let i = 0; i < live.length; i++) {
              if (live[i].id === ikuko.id) {
                live[i] = { ...live[i], renderX: rx, renderY: ry, animState: 'walk', direction: 'left' };
                break;
              }
            }
          },
          () => activeRunIdRef.current !== runId
        );
        if (!ok) return;
        setUnits((prev) =>
          prev.map((u) =>
            u.id === ikuko.id
              ? {
                  ...u,
                  x: Math.round(blockUnit.x),
                  y: Math.round(blockUnit.y),
                  renderX: blockUnit.x,
                  renderY: blockUnit.y,
                  animState: 'angry',
                  direction: 'down',
                }
              : u
          )
        );
      })();
    },
    [updateExploration]
  );

  const triggerExplorationInteractionAt = useCallback(
    (kind: ExplorationInteractKind) => {
      const exp = explorationRef.current;
      if (!exp.active || exp.stage !== 'free_roam') return;

      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      bunnyPosRef.current.animState = 'idle';

      if (kind === 'stair') {
        if (exp.bunnyOutfit !== 'uniform') {
          synthAudio.playSfx('select');
          setExplorationDialogue({
            speakerId: 'bunny_civil',
            speakerName: 'Bunny',
            speakerTitle: 'De Pijama Rosa',
            portraitMood: 'damage',
            text: 'Não posso ir para a escola de pijama!',
          });
          return;
        }
        startChapter1Scene1B();
        return;
      }

      if (kind === 'bed') {
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'bunny_civil',
          speakerName: 'Bunny',
          speakerTitle: 'Quarto da Bunny',
          portraitMood: 'damage',
          text: 'Estou atrasada!',
        });
        return;
      }

      if (kind === 'desk') {
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'bunny_civil',
          speakerName: 'Bunny',
          speakerTitle: 'Mesa de Estudos',
          portraitMood: 'damage',
          text: 'Esqueci de fazer o dever de casa de novo!',
        });
        return;
      }

      if (kind === 'tv') {
        synthAudio.playSfx('select');
        updateExploration({ tvNewsOpen: true });
        setExplorationDialogue({
          speakerId: 'tv_news',
          speakerName: 'JORNAL DE TÓQUIO',
          speakerTitle: 'Transmissão Ao Vivo',
          portraitMood: 'neutral',
          text: 'Moradores relatam luzes estranhas e objetos luminosos aparecendo no céu esta manhã, mas especialistas afirmam que não passam de teorias da conspiração.',
          offScreen: true,
        });
        return;
      }

      if (kind === 'mom_block') {
        synthAudio.playSfx('select');
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'ikuko'
              ? { ...u, animState: 'angry', direction: 'down' }
              : u
          )
        );
        setExplorationDialogue({
          speakerId: 'ikuko',
          speakerName: 'Mãe da Bunny',
          speakerTitle: 'Ikuko Tsukino',
          portraitMood: 'battle',
          text: 'Vai já para a escola!',
        });
        return;
      }

      if (kind === 'luna') {
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'luna',
          speakerName: 'Luna',
          speakerTitle: 'Gata Misteriosa',
          portraitMood: 'neutral',
          text: 'Fiquem alertas… aquelas sombras no meio da rua vieram da mesma fenda que trouxe a loira!',
        });
        return;
      }

      if (kind === 'stella') {
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Fada de Solaria',
          portraitMood: 'neutral',
          text: 'Que lugar incrível com essas árvores rosa! Quando estiver pronta, vamos dar um jeito naquelas sombras!',
        });
        return;
      }

      if (kind === 'ambush') {
        startChapter1Scene2BAmbush();
        return;
      }

      if (
        kind === 'npc_vendor' ||
        kind === 'npc_naru' ||
        kind === 'npc_student' ||
        kind === 'npc_citizen'
      ) {
        const sheets = getProcessedTokyoNpcSheets(
          TOKYO_NPC_ASSETS.sheet1Url,
          TOKYO_NPC_ASSETS.sheet2Url
        );
        const npcId: TokyoNpcId =
          kind === 'npc_vendor'
            ? 'vendor'
            : kind === 'npc_naru'
            ? 'naru'
            : kind === 'npc_student'
            ? 'student'
            : 'citizen';
        activeTokyoNpcRef.current = npcId;
        if (npcId === 'vendor') {
          tokyoVendorMoodRef.current = 'offer';
        }
        updateExploration((prev) => ({
          ...prev,
          tokyoNpcState: prev.tokyoNpcState
            ? {
                ...prev.tokyoNpcState,
                activeNpcId: npcId,
                vendorMood:
                  npcId === 'vendor' ? 'offer' : prev.tokyoNpcState.vendorMood,
              }
            : prev.tokyoNpcState,
        }));
        synthAudio.playSfx('select');

        if (npcId === 'vendor') {
          setExplorationDialogue({
            speakerId: 'npc_vendor',
            speakerName: 'Vendedor da Banca',
            speakerTitle: 'Sucos, Lanches & Loja',
            portraitMood: 'neutral',
            portraitDataUrl: sheets?.portraits.vendorOffer,
            text: 'Ei, você parece exausta! Quer descansar com um lanche grátis ou dar uma olhada na minha banca de itens?',
            choices: [
              { id: 'heal_yes', label: 'Descansar / Lanche Rápido (Grátis)', accent: 'primary' },
              { id: 'open_shop', label: 'Comprar Itens', accent: 'primary' },
              { id: 'exit_vendor', label: 'Sair', accent: 'secondary' },
            ],
          });
          return;
        }
        if (npcId === 'naru') {
          setExplorationDialogue({
            speakerId: 'npc_naru',
            speakerName: 'Naru Osaka',
            speakerTitle: 'Melhor Amiga',
            portraitMood: 'damage',
            portraitDataUrl: sheets?.portraits.naru,
            text: 'Bunny! Você está bem? O céu ficou todo iluminado ali atrás e eu senti o chão tremer! Que bom que você não se machucou... vamos logo antes que a gente leve bronca!',
          });
          return;
        }
        if (npcId === 'student') {
          setExplorationDialogue({
            speakerId: 'npc_student',
            speakerName: 'Estudante Apressado',
            speakerTitle: 'Atrasado para a Aula',
            portraitMood: 'battle',
            portraitDataUrl: sheets?.portraits.student,
            text: 'Saia da frente! Com essa confusão toda na rua, vou acabar me atrasando!',
          });
          return;
        }
        setExplorationDialogue({
          speakerId: 'npc_citizen',
          speakerName: 'Moradora Curiosa',
          speakerTitle: 'Moradora de Tóquio',
          portraitMood: 'damage',
          portraitDataUrl: sheets?.portraits.citizen,
          text: 'Que susto... achei que fosse um terremoto, mas vi umas luzes coloridas voando perto dali. O que está acontecendo em Tóquio?',
        });
        return;
      }

      if (kind === 'tokyo_prop') {
        const curScene = exp.scene;
        if (!isTokyoPropScene(curScene)) return;
        const leaderFoot = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
        const propId = pendingTokyoPropIdRef.current;
        pendingTokyoPropIdRef.current = null;
        const prop =
          (propId ? getTokyoPropById(propId) : null) ??
          findNearestInteractiveTokyoProp(curScene, leaderFoot.x, leaderFoot.y);
        if (!prop || prop.scene !== curScene || !prop.interactive) return;

        const propSprites = getProcessedTokyoStreetProps(TOKYO_STREET_SIGNS_URL);
        let propPortraitUrl: string | undefined;
        const propCanvas = propSprites?.[prop.kind];
        if (propCanvas) {
          try {
            propPortraitUrl = propCanvas.toDataURL('image/png');
          } catch {
            propPortraitUrl = undefined;
          }
        }

        if (prop.kind === 'vending_machine') {
          if (vendingUsedThisVisitRef.current.has(prop.id)) {
            synthAudio.playSfx('select');
            setExplorationDialogue({
              speakerId: `prop_${prop.kind}`,
              speakerName: prop.speakerName ?? 'Máquina de Bebidas',
              speakerTitle: prop.speakerTitle ?? 'Sucos Gelados',
              portraitMood: 'neutral',
              portraitDataUrl: propPortraitUrl,
              text: TOKYO_PROP_DIALOGUES.vending_empty,
            });
            return;
          }
          vendingUsedThisVisitRef.current.add(prop.id);
          const healRes = applyVendingMachineHeal(
            renderStateRef.current.units,
            VENDING_MACHINE_HEAL_HP
          );
          if (healRes.healedCount > 0) {
            renderStateRef.current.units = healRes.units;
            setUnits(healRes.units);
          }
          synthAudio.playSfx('heal');
          emitBurst(prop.x, prop.y - 42, '#4ADE80', 14);
          addPopup(leaderFoot.x, leaderFoot.y - 54, `+${VENDING_MACHINE_HEAL_HP} HP`, 'heal');
          setExplorationDialogue({
            speakerId: `prop_${prop.kind}`,
            speakerName: prop.speakerName ?? 'Máquina de Bebidas',
            speakerTitle: prop.speakerTitle ?? 'Sucos Gelados',
            portraitMood: 'neutral',
            portraitDataUrl: propPortraitUrl,
            text: TOKYO_PROP_DIALOGUES.vending_heal,
          });
          return;
        }

        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: `prop_${prop.kind}`,
          speakerName: prop.speakerName ?? 'Placa de Juuban',
          speakerTitle: prop.speakerTitle ?? 'Tóquio',
          portraitMood: 'neutral',
          portraitDataUrl: propPortraitUrl,
          text: prop.dialogueText ?? '',
        });
        return;
      }

      if (kind === 'home_blocked') {
        const now = performance.now();
        if (now < homeBlockCooldownUntilRef.current) return;
        homeBlockCooldownUntilRef.current = now + 1100;
        heldDirsRef.current.clear();
        walkGoalRef.current = null;
        const safeUnit = footPxToUnit(
          TOKYO_2C_EXITS.homeBlocked.pushBack.x,
          TOKYO_2C_EXITS.homeBlocked.pushBack.y
        );
        bunnyPosRef.current = {
          x: safeUnit.x,
          y: safeUnit.y,
          dir: 'right',
          animState: 'idle',
        };
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === (activeLeaderRef.current === 'stella' ? 'stella_civil' : 'bunny_civil')
              ? {
                  ...u,
                  x: Math.round(safeUnit.x),
                  y: Math.round(safeUnit.y),
                  renderX: safeUnit.x,
                  renderY: safeUnit.y,
                  direction: 'right',
                  animState: 'idle',
                }
              : u
          )
        );
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'luna',
          speakerName: 'Luna',
          speakerTitle: 'Gata Conselheira',
          portraitMood: 'battle',
          text: 'Bunnyy! Estás atrasada! Para a escola agora!',
        });
        return;
      }

      if (kind === 'plaza_right') {
        const res = updateExitTriggerGuard(plazaExitGuardRef.current, true, performance.now());
        plazaExitGuardRef.current = res.guard;
        if (!res.canTrigger) return;
        startChapter1Scene2D();
        return;
      }

      if (kind === 'plaza_return') {
        startChapter1Scene2CFromReturn(TOKYO_2C_EXITS.plazaRight.returnPos);
        return;
      }

      if (kind === 'school_bridge' || kind === 'school_exit') {
        startChapter1Scene2E();
        return;
      }

      if (kind === 'classroom_door') {
        const dest = resolveSchoolGateDestination({
          juubanTeacherCutsceneDone: juubanTeacherCutsceneDoneRef.current,
          classroomCompleted: ch3ClassroomCompletedRef.current,
          courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
          darkPortalActive: ch3DarkPortalActiveRef.current,
          rooftopCompleted: ch3PostRooftopActiveRef.current,
          postRooftopActive: ch3PostRooftopActiveRef.current,
          crownMamoruMet: crownMamoruMetRef.current,
          crownSecretDoorOpen: crownSecretDoorOpenRef.current,
          baseScanned: baseScannedRef.current,
        });
        if (dest === '3b_hall') {
          startChapter3SchoolSceneRef.current('3b_hall', { x: 225, y: 582 });
        } else {
          startChapter1Scene3A();
        }
        return;
      }

      if (kind === 'classroom_exit') {
        const roomId = activeClassroomRoomIdRef.current;
        if (roomId === '3a_principal' && ch3ClassroomCompletedRef.current) {
          ch3TransitionCooldownUntilRef.current = performance.now() + 700;
          startChapter2Scene4ARef.current();
          return;
        }
        const roomDef = CLASSROOM_ROOMS[roomId];
        if (roomDef?.returnScene && roomDef.returnSide) {
          const returnSpawn =
            roomDef.returnSide === 'left'
              ? SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor.spawn
              : SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor.spawn;
          ch3TransitionCooldownUntilRef.current = performance.now() + 700;
          startChapter3SchoolSceneRef.current(roomDef.returnScene, returnSpawn);
        }
        return;
      }

      if (kind === 'classroom_snack_desk_1' || kind === 'classroom_snack_desk_2') {
        const roomId = activeClassroomRoomIdRef.current;
        const roomSnacks = getClassroomRoomSnacks(roomId);
        const idx = kind === 'classroom_snack_desk_1' ? 0 : 1;
        const entry = roomSnacks[idx];
        if (!entry || collectedClassroomSnacksRef.current.has(entry.key)) return;
        const itemDef = SHOP_CATALOG.find((s) => s.id === entry.itemId);
        if (!itemDef) return;
        collectedClassroomSnacksRef.current.add(entry.key);
        const collectedSnapshot = Array.from(collectedClassroomSnacksRef.current);
        const nextInv = addItemToInventory(battleInventoryRef.current, {
          id: itemDef.id,
          name: itemDef.name,
          healHp: itemDef.healHp,
          healMp: itemDef.healMp,
          price: itemDef.price,
          iconKey: itemDef.iconKey,
          description: itemDef.description,
        });
        battleInventoryRef.current = nextInv;
        setBattleInventory(nextInv);
        const fxPt = footPxToUnit(entry.desk.x, entry.desk.y - 44);
        synthAudio.playSfx('coin');
        emitBurst(fxPt.x, fxPt.y, '#FACC15', 18);
        addPopup(fxPt.x, fxPt.y, `+${itemDef.name}`, 'heal');
        const toastMsg = `Você encontrou ${itemDef.name} na carteira! Guardado na Mochila.`;
        updateExploration((prev) => {
          const next: ExplorationRenderState = {
            ...prev,
            inventory: nextInv,
            collectedClassroomSnacks: collectedSnapshot,
            toastNotification: toastMsg,
          };
          const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
          if (bunny) {
            const f = unitToFootPx(bunny.renderX, bunny.renderY);
            next.nearbyPrompt = computeNearbyPromptPx(f.x, f.y, next);
          }
          return next;
        });
        showExplorationToast(toastMsg, 2800);
        const leader = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
        const foot = leader
          ? unitToFootPx(leader.renderX, leader.renderY)
          : CLASSROOM_REUSABLE_EXIT_DOOR.spawn;
        saveUnifiedExplorationState('3a_sala', foot, bunnyPosRef.current.dir, {
          scene2CMode: roomId !== '3a_principal',
          classroomRoomId: roomId,
          collectedClassroomSnacks: collectedSnapshot,
        });
        return;
      }

      if (kind === 'corridor_class_left' || kind === 'corridor_class_right') {
        if (exp.scene === '3b_corredor_1f' || exp.scene === '3b_corredor_2f') {
          const side = kind === 'corridor_class_left' ? 'left' : 'right';
          const targetRoom = getCorridorDoorRoomId(exp.scene, side);
          ch3TransitionCooldownUntilRef.current = performance.now() + 700;
          startReusableClassroomSceneRef.current(targetRoom);
        }
        return;
      }

      if (
        kind === 'classroom_haruna' ||
        kind === 'classroom_naru' ||
        kind === 'classroom_umino' ||
        kind === 'classroom_stella'
      ) {
        const sheets = getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL);
        const npcId: ClassroomNpcId =
          kind === 'classroom_haruna'
            ? 'haruna'
            : kind === 'classroom_naru'
            ? 'naru'
            : kind === 'classroom_umino'
            ? 'umino'
            : 'stella';
        const line = CLASSROOM_3A_DIALOGUES[npcId];
        activeClassroomNpcRef.current = npcId;
        classroomTalkedIdsRef.current.add(npcId);
        const talkedSnapshot = Array.from(classroomTalkedIdsRef.current);
        if (npcId === 'haruna') {
          harunaPoseRef.current = classroomBellRungRef.current
            ? 'idle'
            : line.harunaPoseDuring ?? 'explaining';
        }
        updateExploration((prev) => ({
          ...prev,
          activeClassroomNpcId: npcId,
          classroomTalkedIds: talkedSnapshot,
          harunaPose: npcId === 'haruna' ? harunaPoseRef.current : prev.harunaPose ?? 'idle',
        }));
        synthAudio.playSfx('select');
        const portraitDataUrl =
          npcId === 'naru'
            ? sheets?.portraits.naru
            : npcId === 'umino'
            ? sheets?.portraits.umino
            : undefined;
        const isRecessWrap = npcId === 'haruna' && classroomBellRungRef.current;
        const harunaMood =
          harunaPoseRef.current === 'angry'
            ? 'battle'
            : harunaPoseRef.current === 'explaining'
            ? 'cutin'
            : 'neutral';
        if (isRecessWrap && !ch3ClassroomCompletedRef.current) {
          ch3ClassroomCompletedRef.current = true;
          juubanTeacherCutsceneDoneRef.current = true;
          updateExploration({ classroomCompleted: true });
          const leader = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
          const foot = leader
            ? unitToFootPx(leader.renderX, leader.renderY)
            : CLASSROOM_REUSABLE_EXIT_DOOR.spawn;
          saveUnifiedExplorationState('3a_sala', foot, bunnyPosRef.current.dir, {
            classroomRoomId: activeClassroomRoomIdRef.current,
          });
          showExplorationToast('Jogo Salvo', 2000);
        }
        setExplorationDialogue({
          speakerId: npcId === 'stella' ? 'stella_civil' : `classroom_${npcId}`,
          speakerName: line.speakerName,
          speakerTitle: line.speakerTitle,
          portraitMood: npcId === 'haruna' ? harunaMood : line.portraitMood,
          portraitDataUrl,
          text: isRecessWrap
            ? 'Tocou o sinal do intervalo! Todos podem descansar — quando estiverem prontas, podem sair pela porta da sala.'
            : line.text,
        });
        return;
      }

      if (
        kind === 'zenith_turret' ||
        kind === 'zenith_tecna' ||
        kind === 'zenith_portal'
      ) {
        const markInspected = (id: 'turret' | 'tecna' | 'portal') => {
          zenithInspectedRef.current.add(id);
          const list = Array.from(zenithInspectedRef.current);
          updateExploration((prev) => ({ ...prev, zenithInspectedIds: list }));
        };

        if (kind === 'zenith_turret') {
          const already = zenithInspectedRef.current.has('turret');
          markInspected('turret');
          synthAudio.playSfx(already ? 'select' : 'tecna_skill');
          const turretUnitPos = footPxToUnit(
            ZENITH_4B_COORDS.turretPos.x,
            ZENITH_4B_COORDS.turretPos.y
          );
          emitBurst(turretUnitPos.x, turretUnitPos.y, '#38BDF8', already ? 10 : 20);
          setExplorationDialogue({
            speakerId: 'ami_civil',
            speakerName: 'Ami Mizuno',
            speakerTitle: 'Minicomputador · Análise de Energia',
            portraitMood: 'battle',
            text: already
              ? 'A Torreta de Energia já está estabilizada em frequência azul-ciano. Não detecto mais resquícios do vírus mágico.'
              : 'Consegui isolar o sinal da torreta! O código malicioso foi reescrito com uma assinatura dimensional desconhecida — agora ela voltou ao modo defensivo seguro!',
          });
          return;
        }

        if (kind === 'zenith_tecna') {
          markInspected('tecna');
          synthAudio.playSfx('select');
          setExplorationDialogue({
            speakerId: 'tecna_civil',
            speakerName: 'Tecna (Civil)',
            speakerTitle: 'Fada da Tecnologia · Zênite',
            portraitMood: 'battle',
            text: 'Os logs dos robôs mostram um pico de energia idêntico ao da fenda azul que trouxe você e a Luna. Se conectarmos meu scanner à fenda, podemos rastrear para onde as outras dimensões estão se cruzando!',
          });
          return;
        }

        markInspected('portal');
        tecna4BForceFollowRef.current = true;
        synthAudio.playSfx('mercury_skill');
        const portalUnitPos = footPxToUnit(
          ZENITH_4B_COORDS.portalPos.x,
          ZENITH_4B_COORDS.portalPos.y
        );
        emitBurst(portalUnitPos.x, portalUnitPos.y, '#7DD3FC', 22);
        const allReady =
          zenithInspectedRef.current.has('turret') &&
          zenithInspectedRef.current.has('tecna');
        if (!allReady) {
          setExplorationDialogue({
            speakerId: 'luna_clean',
            speakerName: 'Luna',
            speakerTitle: 'Guia Mística',
            portraitMood: 'battle',
            text: 'A fenda azul ainda está vibrando com energia de outra dimensão! Antes de atravessarmos o portal, vamos terminar de checar a torreta e conversar com a Tecna.',
          });
          return;
        }
        // Gatilho físico do portal em Zênite: atravessa diretamente para o próximo capítulo sem choices artificiais
        synthAudio.playSfx('chapter_banner');
        juubanTeacherCutsceneDoneRef.current = true;
        setExplorationDialogue(null);
        heldDirsRef.current.clear();
        walkGoalRef.current = null;
        tecna4BForceFollowRef.current = true;
        tecna4BStateRef.current = {
          ...tecna4BStateRef.current,
          mode: 'entering_portal',
        };
        const runId = activeRunIdRef.current + 1;
        activeRunIdRef.current = runId;
        updateExploration((prev) => ({
          ...prev,
          stage: 'cutscene',
          nearbyPrompt: null,
        }));
        showExplorationToast('Jogo Salvo', 2000);

        const liveNow = renderStateRef.current.units;
        const amiStartUnit = liveNow.find(
          (u) => u.templateId === 'ami_civil' || u.templateId === 'sailor_mercury'
        );
        const tecnaStartUnit = liveNow.find((u) => u.templateId === 'tecna_civil');
        const lunaStartUnit = liveNow.find((u) => u.templateId === 'luna_clean');
        const portalFoot: Vec2 = {
          x: ZENITH_4B_COORDS.portalPos.x,
          y: ZENITH_4B_COORDS.portalPos.y,
        };
        const amiStartFoot = amiStartUnit
          ? unitToFootPx(amiStartUnit.renderX, amiStartUnit.renderY)
          : { x: portalFoot.x + 84, y: portalFoot.y + 22 };
        const tecnaStartFoot = tecnaStartUnit
          ? { x: tecna4BStateRef.current.x, y: tecna4BStateRef.current.y }
          : { x: amiStartFoot.x + 68, y: amiStartFoot.y + 14 };
        const lunaStartFoot = lunaStartUnit
          ? unitToFootPx(lunaStartUnit.renderX, lunaStartUnit.renderY)
          : { x: portalFoot.x + 120, y: portalFoot.y + 42 };

        void (async () => {
          const portalUnitPos = footPxToUnit(portalFoot.x, portalFoot.y);
          synthAudio.playSfx('mercury_skill');
          emitBurst(portalUnitPos.x, portalUnitPos.y, '#38BDF8', 22);

          const finished = await animateDeltaTime(
            TECNA_4B_CONFIG.portalEntryDurationMs,
            (t) => {
              const amiF = computePortalEntryActorFrame(amiStartFoot, portalFoot, t, 0);
              const tecnaF = computePortalEntryActorFrame(tecnaStartFoot, portalFoot, t, 0.12);
              const lunaF = computePortalEntryActorFrame(lunaStartFoot, portalFoot, t, 0.22);
              const aU = footPxToUnit(amiF.x, amiF.y);
              const tU = footPxToUnit(tecnaF.x, tecnaF.y);
              const lU = footPxToUnit(lunaF.x, lunaF.y);
              const frameRoster = renderStateRef.current.units.map((u) => {
                if (u.templateId === 'ami_civil' || u.templateId === 'sailor_mercury') {
                  return {
                    ...u,
                    renderX: aU.x,
                    renderY: aU.y,
                    direction: amiF.dir,
                    animState: 'walk' as const,
                    animTimer: u.animTimer + 0.048,
                    visualScale: amiF.scale,
                    visualAlpha: amiF.alpha,
                  };
                }
                if (u.templateId === 'tecna_civil') {
                  return {
                    ...u,
                    renderX: tU.x,
                    renderY: tU.y,
                    direction: tecnaF.dir,
                    animState: 'walk' as const,
                    animTimer: u.animTimer + 0.056,
                    visualScale: tecnaF.scale,
                    visualAlpha: tecnaF.alpha,
                  };
                }
                if (u.templateId === 'luna_clean') {
                  return {
                    ...u,
                    renderX: lU.x,
                    renderY: lU.y,
                    direction: lunaF.dir,
                    animState: 'walk' as const,
                    animTimer: u.animTimer + 0.052,
                    visualScale: lunaF.scale,
                    visualAlpha: lunaF.alpha,
                  };
                }
                return u;
              });
              unitsRef.current = frameRoster;
              renderStateRef.current.units = frameRoster;
            },
            () => activeRunIdRef.current !== runId
          );
          if (!finished || activeRunIdRef.current !== runId) return;

          synthAudio.playSfx('flash');
          setWhiteFlashKey((k) => k + 1);
          emitBurst(portalUnitPos.x, portalUnitPos.y, '#4ADE80', 26);
          await sleep(240);
          if (activeRunIdRef.current !== runId) return;

          startChapter3Part1Ref.current();
        })();
        return;
      }

      if (
        kind === 'ch3_to_patio' ||
        kind === 'ch3_to_hall' ||
        kind === 'ch3_to_1f' ||
        kind === 'ch3_to_2f' ||
        kind === 'ch3_to_rooftop'
      ) {
        const cur = exp.scene;
        let target: '3b_hall' | '3b_corredor_1f' | '3b_corredor_2f' | '3c_patio' | '3d_telhado' = '3b_hall';
        let entry: Vec2 | undefined;
        if (kind === 'ch3_to_patio') {
          target = '3c_patio';
          entry = SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn;
        } else if (kind === 'ch3_to_hall') {
          target = '3b_hall';
          entry =
            cur === '3c_patio'
              ? SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn
              : SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn;
        } else if (kind === 'ch3_to_1f') {
          target = '3b_corredor_1f';
          entry =
            cur === '3b_corredor_2f'
              ? SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn
              : SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn;
        } else if (kind === 'ch3_to_2f') {
          target = '3b_corredor_2f';
          entry =
            cur === '3d_telhado'
              ? SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn
              : SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn;
        } else if (kind === 'ch3_to_rooftop') {
          target = '3d_telhado';
          entry = SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn;
        }
        startChapter3SchoolSceneRef.current(target, entry);
        return;
      }

      if (kind === 'school_front_exit') {
        const nowExit = performance.now();
        ch3TransitionCooldownUntilRef.current = nowExit + 700;
        crownTransitionCooldownUntilRef.current = nowExit + 700;
        startChapter1Scene2CFromReturn({ x: 390, y: 412 });
        return;
      }
      if (kind === 'tokyo_south_center') {
        startCrownArcSceneRef.current('5a_centro', CENTRO_5A_TRIGGERS.fromTokyoSpawn);
        return;
      }
      if (kind === 'centro_to_tokyo') {
        startChapter1Scene2CFromReturn(TOKYO_2C_EXITS.southCenter.returnPos);
        return;
      }
      if (kind === 'centro_to_crown') {
        if (!canEnterCrownArcade({ rooftopCompleted: ch3PostRooftopActiveRef.current })) {
          const nowWarn = performance.now();
          crownLockedCooldownUntilRef.current = nowWarn + 1800;
          heldDirsRef.current.clear();
          walkGoalRef.current = null;
          synthAudio.playSfx('select');
          setExplorationDialogue({
            speakerId: 'luna_clean',
            speakerName: 'Luna',
            speakerTitle: 'Gata Guardiã',
            portraitMood: 'battle',
            text: 'O Salão Crown abre depois das aulas na Escola Juuban! Siga pela ponte norte para encontrar Stella e a turma.',
          });
          return;
        }
        startCrownArcSceneRef.current('5b_crown', CROWN_5B_TRIGGERS.fromCentroSpawn);
        return;
      }
      if (kind === 'crown_to_centro') {
        startCrownArcSceneRef.current('5a_centro', CENTRO_5A_TRIGGERS.fromCrownSpawn);
        return;
      }
      if (kind === 'crown_mamoru') {
        if (crownMamoruMetRef.current) {
          synthAudio.playSfx('select');
          setExplorationDialogue({
            speakerId: 'mamoru_civil',
            speakerName: 'Mamoru Chiba',
            speakerTitle: 'Atendente · Salão de Jogos Crown',
            portraitMood: 'battle',
            text: 'Ei, cabeça-de-vento! Aproveitem os fliperamas, mas não esquece que tem prova na escola esta semana, viu?',
          });
          return;
        }
        runCrownMamoruCutsceneRef.current();
        return;
      }
      if (kind === 'crown_sailor_v') {
        if (crownSecretDoorOpenRef.current) {
          synthAudio.playSfx('select');
          setExplorationDialogue({
            speakerId: 'luna_clean',
            speakerName: 'Luna',
            speakerTitle: 'Gata Guardiã',
            portraitMood: 'neutral',
            text: 'A porta metálica secreta já está aberta logo ao lado! Entrem quando estiverem prontas para conhecer a base.',
          });
          return;
        }
        runCrownSailorVCutsceneRef.current();
        return;
      }
      if (kind === 'crown_secret_door') {
        if (crownSecretDoorOpenRef.current) {
          startCrownArcSceneRef.current('5c_base', BASE_5C_TRIGGERS.fromCrownSpawn);
        } else {
          showExplorationToast('A porta metálica está trancada. Examine o fliperama da Sailor V!');
        }
        return;
      }
      if (kind === 'base_to_crown') {
        if (baseScannedRef.current) {
          synthAudio.playSfx('cutin');
          setShowCh4Scene1(true);
          return;
        }
        startCrownArcSceneRef.current('5b_crown', CROWN_5B_TRIGGERS.fromBaseSpawn);
        return;
      }
      if (kind === 'base_terminal') {
        if (baseScannedRef.current) {
          synthAudio.playSfx('cutin');
          setShowCh4Scene1(true);
          return;
        }
        runBaseScanCutsceneRef.current();
        return;
      }
      if (kind === 'base_tecna') {
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'tecna_civil',
          speakerName: 'Tecna (Civil)',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: baseScannedRef.current ? 'battle' : 'neutral',
          text: baseScannedRef.current
            ? 'Esses sistemas são impressionantes! Estou cruzando os dados dos portais com os registros da Sailor V — não vou sair daqui até entender o padrão.'
            : 'Os consoles desta base estão anos à frente da tecnologia comum da Terra! Vamos fazer uma varredura nos terminais centrais.',
        });
        return;
      }
      if (kind === 'base_ami') {
        synthAudio.playSfx('select');
        setExplorationDialogue({
          speakerId: 'ami_civil',
          speakerName: 'Ami Mizuno (Civil)',
          speakerTitle: 'Sailor Mercury',
          portraitMood: baseScannedRef.current ? 'battle' : 'neutral',
          text: baseScannedRef.current
            ? 'A precisão da Tecna me ajudou a isolar três pontos com energia semelhante às sementes do mal. Vamos continuar analisando para descobrir onde estão as outras Sailors!'
            : 'Nunca imaginei um laboratório tão avançado escondido atrás do Salão Crown! Vamos analisar os computadores centrais.',
        });
        return;
      }

      if (kind === 'ch3_makoto') {
        if (ch3CourtyardBentoDoneRef.current) {
          synthAudio.playSfx('select');
          setExplorationDialogue({
            speakerId: 'makoto_civil',
            speakerName: 'Makoto Kino (Civil)',
            speakerTitle: 'Estudante Transferida · Escola Juuban',
            portraitMood: ch3DarkPortalActiveRef.current ? 'cutin' : 'battle',
            text: ch3DarkPortalActiveRef.current
              ? 'Essa energia sombria está vindo lá de cima! Não temos tempo a perder — vamos para o Telhado da Escola Juuban agora!'
              : 'Se ainda estiverem com fome, posso preparar mais onigiris depois da aula!',
          });
          return;
        }
        runCourtyardBentoCutsceneRef.current();
        return;
      }

      if (kind === 'wardrobe') {
        if (exp.bunnyOutfit === 'uniform') return;
        const runId = activeRunIdRef.current;
        const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
        if (!bunny) return;

        const bp = bunnyPosRef.current;
        const bx = bp.x;
        const by = bp.y;
        bp.dir = 'up';
        bp.animState = 'idle';

        synthAudio.playSfx('select');
        setUnits((prev) =>
          prev.map((u) =>
            u.id === bunny.id
              ? {
                  ...u,
                  x: Math.round(bx),
                  y: Math.round(by),
                  renderX: bx,
                  renderY: by,
                  animState: 'idle',
                  direction: 'up',
                }
              : u
          )
        );
        updateExploration({
          stage: 'changing_clothes',
          wardrobeOpenProgress: 0,
          bunnySpinAngle: 0,
          outfitSparkleProgress: 0,
          nearbyPrompt: null,
        });

        void (async () => {
          // 1. Portas do guarda-roupa abrem suavemente
          const opened = await animateDeltaTime(
            260,
            (t) => updateExploration({ wardrobeOpenProgress: t }),
            () => activeRunIdRef.current !== runId
          );
          if (!opened) return;

          // 2. Bunny dá 1 giro rápido no próprio eixo (~0.5s) e troca para o uniforme escolar
          synthAudio.playSfx('heal');
          emitBurst(bunny.x, bunny.y, '#FACC15', 22);
          emitBurst(bunny.x, bunny.y, '#F472B6', 22);
          let swapped = false;
          const spun = await animateDeltaTime(
            520,
            (t) => {
              if (!swapped && t >= 0.5) {
                swapped = true;
                synthAudio.playSfx('cutin');
                updateExploration({
                  bunnyOutfit: 'uniform',
                  bunnySpinAngle: t * Math.PI * 2,
                  outfitSparkleProgress: t,
                });
              } else {
                updateExploration({
                  bunnySpinAngle: t * Math.PI * 2,
                  outfitSparkleProgress: t,
                });
              }
            },
            () => activeRunIdRef.current !== runId
          );
          if (!spun) return;

          // 3. Fecha o guarda-roupa e libera a escada
          await animateDeltaTime(
            240,
            (t) =>
              updateExploration({
                wardrobeOpenProgress: 1 - t,
                bunnySpinAngle: 0,
                outfitSparkleProgress: 0,
              }),
            () => activeRunIdRef.current !== runId
          );
          if (activeRunIdRef.current !== runId) return;

          bunnyPosRef.current.dir = 'down';
          bunnyPosRef.current.animState = 'idle';
          setUnits((prev) =>
            prev.map((u) =>
              u.id === bunny.id
                ? {
                    ...u,
                    x: Math.round(bx),
                    y: Math.round(by),
                    renderX: bx,
                    renderY: by,
                    animState: 'idle',
                    direction: 'down',
                  }
                : u
            )
          );
          updateExploration((prev) => {
            const next: ExplorationRenderState = {
              ...prev,
              stage: 'free_roam',
              bunnyOutfit: 'uniform',
              wardrobeOpenProgress: 0,
              bunnySpinAngle: 0,
              outfitSparkleProgress: 0,
            };
            const f = unitToFootPx(bx, by);
            next.nearbyPrompt = computeNearbyPromptPx(f.x, f.y, next);
            lastPromptRef.current = next.nearbyPrompt;
            return next;
          });
        })();
        return;
      }

      if (kind === 'exit') {
        finishChapter1Part1();
        return;
      }
      if (kind === 'table') {
        if (exp.toastPickedUp) return;
        const runId = activeRunIdRef.current;
        const toastMsg = 'Você obteve: Pão Torrado (Recupera +40 HP)!';
        const plateUnit = footPxToUnit(
          HOUSE_1B_COORDS.toastPlate.x,
          HOUSE_1B_COORDS.toastPlate.y
        );
        synthAudio.playSfx('heal');
        emitBurst(plateUnit.x, plateUnit.y, '#FACC15', 16);
        addPopup(plateUnit.x, plateUnit.y, '+Pão Torrado (+40 HP)', 'heal');
        setBattleInventory((prev) =>
          addItemToInventory(prev, {
            id: 'pao_torrado',
            name: 'Pão Torrado',
            healHp: 40,
            healMp: 0,
            iconKey: 'melonpan',
            description: 'Restaura +40 HP de um aliado.',
          })
        );
        updateExploration((prev) => {
          const nextInventory = addItemToInventory(prev.inventory, {
            id: 'pao_torrado',
            name: 'Pão Torrado',
            healHp: 40,
            healMp: 0,
            iconKey: 'melonpan',
            description: 'Restaura +40 HP de um aliado.',
          });
          const next: ExplorationRenderState = {
            ...prev,
            toastPickedUp: true,
            bunnyHasToast: true,
            inventory: nextInventory,
            toastNotification: toastMsg,
          };
          const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
          if (bunny) {
            const f = unitToFootPx(bunny.renderX, bunny.renderY);
            next.nearbyPrompt = computeNearbyPromptPx(f.x, f.y, next);
          }
          return next;
        });
        window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          updateExploration((prev) =>
            prev.toastNotification === toastMsg
              ? { ...prev, toastNotification: null }
              : prev
          );
        }, 3500);
        return;
      }
      if (kind === 'ikuko') {
        synthAudio.playSfx('select');
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'ikuko'
              ? { ...u, animState: 'angry', direction: 'down' }
              : u
          )
        );
        updateExploration({ talkedToMom: true });
        setExplorationDialogue({
          speakerId: 'ikuko',
          speakerName: 'Mãe da Bunny',
          speakerTitle: 'Ikuko Tsukino',
          portraitMood: 'battle',
          text: exp.momBlockingKitchen
            ? 'Vai já para a escola!'
            : 'Vai para a Escola, Bunny!',
        });
      }
    },
    [
      addPopup,
      computeNearbyPromptPx,
      emitBurst,
      finishChapter1Part1,
      openChapter1EndModal,
      startChapter1Scene1B,
      startChapter1Scene2BAmbush,
      startChapter1Scene2CFromReturn,
      startChapter1Scene2D,
      startChapter1Scene2E,
      startChapter1Scene3A,
      updateExploration,
    ]
  );

  const clearExplorationInputs = useCallback(() => {
    heldDirsRef.current.clear();
  }, []);

  const handleDirectionDown = useCallback((dir: Direction) => {
    if (
      !explorationRef.current.active ||
      explorationRef.current.stage !== 'free_roam' ||
      explorationDialogueRef.current ||
      showShopModalRef.current ||
      showInventoryModalRef.current
    ) {
      return;
    }
    walkGoalRef.current = null;
    heldDirsRef.current.add(dir);
  }, []);

  const handleDirectionUp = useCallback((dir: Direction) => {
    heldDirsRef.current.delete(dir);
  }, []);

  const handleExplorationDialogueChoice = useCallback(
    (choiceId: string) => {
      const sheets = getProcessedTokyoNpcSheets(
        TOKYO_NPC_ASSETS.sheet1Url,
        TOKYO_NPC_ASSETS.sheet2Url
      );
      if (choiceId === 'heal_yes') {
        synthAudio.playSfx('heal');
        // Restaura 100% de HP e MP de toda a equipe aliada
        const healedUnits = unitsRef.current.map((u) =>
          u.faction === 'ally' ? { ...u, hp: u.maxHp, mp: u.maxMp } : u
        );
        unitsRef.current = healedUnits;
        setUnits(healedUnits);

        const f = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
        const burstSpot = footPxToUnit(f.x, f.y);
        const vendorUnit = footPxToUnit(
          TOKYO_2C_NPCS.vendor.x,
          TOKYO_2C_NPCS.vendor.y
        );
        emitBurst(burstSpot.x, burstSpot.y, '#34D399', 26);
        emitBurst(vendorUnit.x, vendorUnit.y, '#FDE047', 18);
        addPopup(burstSpot.x, burstSpot.y, 'HP/MP 100%!', 'heal');

        tokyoVendorMoodRef.current = 'smile';
        updateExploration((prev) => ({
          ...prev,
          tokyoNpcState: prev.tokyoNpcState
            ? { ...prev.tokyoNpcState, activeNpcId: 'vendor', vendorMood: 'smile' }
            : prev.tokyoNpcState,
        }));
        showExplorationToast('Energias recuperadas!', 3000);

        setExplorationDialogue({
          speakerId: 'npc_vendor',
          speakerName: 'Vendedor da Banca',
          speakerTitle: 'Sucos & Nikuman',
          portraitMood: 'neutral',
          portraitDataUrl: sheets?.portraits.vendorSmile,
          text: 'Energias recuperadas!',
        });
        return;
      }

      if (choiceId === 'open_shop') {
        synthAudio.playSfx('select');
        heldDirsRef.current.clear();
        walkGoalRef.current = null;
        setExplorationDialogue(null);
        setShowShopModal(true);
        return;
      }

      // Escolhas artificiais de conclusão de etapa removidas — progressão via portais/portas físicos

      // choiceId === 'exit_vendor' or 'heal_no'
      synthAudio.playSfx('select');
      activeTokyoNpcRef.current = null;
      const pf = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
      const distV = Math.min(
        Math.hypot(pf.x - TOKYO_2C_NPCS.vendor.x, pf.y - TOKYO_2C_NPCS.vendor.y),
        Math.hypot(pf.x - TOKYO_2C_NPCS.stall.x, pf.y - TOKYO_2C_NPCS.stall.y)
      );
      const nextMood = distV < TOKYO_2C_NPCS.vendor.waveRadius ? 'wave' : 'idle';
      tokyoVendorMoodRef.current = nextMood;
      setExplorationDialogue(null);
      updateExploration((prev) => ({
        ...prev,
        tokyoNpcState: prev.tokyoNpcState
          ? { ...prev.tokyoNpcState, activeNpcId: null, vendorMood: nextMood }
          : prev.tokyoNpcState,
      }));
    },
    [addPopup, emitBurst, showExplorationToast, updateExploration]
  );

  const dismissExplorationDialogue = useCallback(() => {
    const dlg = explorationDialogueRef.current;
    if (!dlg) return;

    const exp = explorationRef.current;
    const isMomBlockWarning =
      exp.scene === '1b_terreo' &&
      exp.momBlockingKitchen &&
      dlg.speakerName === 'Mãe da Bunny';
    const isPajamaStairWarning =
      exp.scene === '1a_quarto' &&
      dlg.text === 'Não posso ir para a escola de pijama!';

    const isStairDizzyLine =
      exp.scene === '1b_terreo' &&
      exp.stage === 'stair_fall' &&
      exp.stairFallPhase === 'dizzy';

    const closingNpc = activeTokyoNpcRef.current !== null;
    activeTokyoNpcRef.current = null;
    let nextVendorMood = tokyoVendorMoodRef.current;
    if (nextVendorMood === 'offer' || nextVendorMood === 'smile') {
      const pf = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
      const distV = Math.min(
        Math.hypot(pf.x - TOKYO_2C_NPCS.vendor.x, pf.y - TOKYO_2C_NPCS.vendor.y),
        Math.hypot(pf.x - TOKYO_2C_NPCS.stall.x, pf.y - TOKYO_2C_NPCS.stall.y)
      );
      nextVendorMood = distV < TOKYO_2C_NPCS.vendor.waveRadius ? 'wave' : 'idle';
      tokyoVendorMoodRef.current = nextVendorMood;
    }

    const closingClassroomNpc = activeClassroomNpcRef.current !== null;
    activeClassroomNpcRef.current = null;
    if (closingClassroomNpc) {
      harunaPoseRef.current = harunaDefaultPoseRef.current;
    }

    const allClassroomMet =
      closingClassroomNpc &&
      !classroomBellRungRef.current &&
      (['haruna', 'naru', 'umino', 'stella'] as const).every((id) =>
        classroomTalkedIdsRef.current.has(id)
      );
    if (allClassroomMet) {
      classroomBellRungRef.current = true;
      synthAudio.playSfx('school_bell');
      showExplorationToast('♪ Kin-kon-kan-kon! Sinal do intervalo — fale com Haruna!', 4200);
    } else {
      synthAudio.playSfx('select');
    }
    setExplorationDialogue(null);
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    updateExploration((prev) => ({
      ...prev,
      tvNewsOpen: false,
      activeClassroomNpcId: closingClassroomNpc ? null : prev.activeClassroomNpcId,
      classroomBellRung: allClassroomMet ? true : prev.classroomBellRung,
      harunaPose: closingClassroomNpc ? harunaDefaultPoseRef.current : prev.harunaPose,
      tokyoNpcState:
        closingNpc && prev.tokyoNpcState
          ? {
              ...prev.tokyoNpcState,
              activeNpcId: null,
              vendorMood: nextVendorMood,
            }
          : prev.tokyoNpcState,
    }));

    if (dialogueResolverRef.current) {
      const resolveNext = dialogueResolverRef.current;
      dialogueResolverRef.current = null;
      resolveNext();
      return;
    }

    if (isStairDizzyLine) {
      const endUnit = footPxToUnit(
        HOUSE_1B_COORDS.stairLandingFoot.x,
        HOUSE_1B_COORDS.stairLandingFoot.y
      );
      bunnyPosRef.current = {
        x: endUnit.x,
        y: endUnit.y,
        dir: 'down',
        animState: 'idle',
      };
      setUnits((prev) =>
        prev.map((u) =>
          u.templateId === 'bunny_civil'
            ? {
                ...u,
                x: Math.round(endUnit.x),
                y: Math.round(endUnit.y),
                renderX: endUnit.x,
                renderY: endUnit.y,
                animState: 'idle',
                direction: 'down',
                animTimer: 0,
              }
            : u
        )
      );
      updateExploration((prev) => ({
        ...prev,
        stage: 'free_roam',
        stairFallPhase: null,
        stairFallProgress: 0,
        nearbyPrompt: computeNearbyPromptPx(
          HOUSE_1B_COORDS.stairLandingFoot.x,
          HOUSE_1B_COORDS.stairLandingFoot.y,
          { ...prev, stage: 'free_roam' }
        ),
      }));
      return;
    }

    // Mantém Ikuko no papel correto (bloqueando com expressão brava ou cozinhando)
    const blockUnit = footPxToUnit(
      HOUSE_1B_COORDS.ikukoBlockFoot.x,
      HOUSE_1B_COORDS.ikukoBlockFoot.y
    );
    setUnits((prev) =>
      prev.map((u) => {
        if (u.templateId === 'ikuko') {
          return exp.momBlockingKitchen
            ? {
                ...u,
                x: Math.round(blockUnit.x),
                y: Math.round(blockUnit.y),
                renderX: blockUnit.x,
                renderY: blockUnit.y,
                animState: 'angry',
                direction: 'down',
              }
            : { ...u, animState: 'cook', direction: 'left' };
        }
        return u;
      })
    );

    if (isMomBlockWarning) {
      momBlockCooldownUntilRef.current = performance.now() + MOM_BLOCK_COOLDOWN_MS;
      const curFoot = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
      const targetFoot = { x: 468, y: 404 };
      const targetUnit = footPxToUnit(targetFoot.x, targetFoot.y);
      if (Math.hypot(targetFoot.x - curFoot.x, targetFoot.y - curFoot.y) > 8) {
        const fromX = bunnyPosRef.current.x;
        const fromY = bunnyPosRef.current.y;
        const runId = activeRunIdRef.current;
        momNudgingRef.current = true;
        bunnyPosRef.current.dir = 'down';
        bunnyPosRef.current.animState = 'walk';
        void (async () => {
          await animateDeltaTime(
            220,
            (t) => {
              const nx = fromX + (targetUnit.x - fromX) * t;
              const ny = fromY + (targetUnit.y - fromY) * t;
              bunnyPosRef.current.x = nx;
              bunnyPosRef.current.y = ny;
              const live = renderStateRef.current.units;
              for (let i = 0; i < live.length; i++) {
                if (live[i].templateId === 'bunny_civil') {
                  live[i] = {
                    ...live[i],
                    x: Math.round(nx),
                    y: Math.round(ny),
                    renderX: nx,
                    renderY: ny,
                    direction: 'down',
                    animState: 'walk',
                  };
                  break;
                }
              }
            },
            () => activeRunIdRef.current !== runId
          );
          if (activeRunIdRef.current !== runId) {
            momNudgingRef.current = false;
            return;
          }
          bunnyPosRef.current.x = targetUnit.x;
          bunnyPosRef.current.y = targetUnit.y;
          bunnyPosRef.current.animState = 'idle';
          momNudgingRef.current = false;
          setUnits((prev) =>
            prev.map((u) =>
              u.templateId === 'bunny_civil'
                ? {
                    ...u,
                    x: Math.round(targetUnit.x),
                    y: Math.round(targetUnit.y),
                    renderX: targetUnit.x,
                    renderY: targetUnit.y,
                    direction: 'down',
                    animState: 'idle',
                  }
                : u
            )
          );
        })();
      }
      return;
    }

    if (isPajamaStairWarning) {
      stairWarningCooldownUntilRef.current = performance.now() + 1200;
      const curFoot = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
      if (curFoot.y > 540 && curFoot.x > 920) {
        const safeUnit = footPxToUnit(892, 540);
        bunnyPosRef.current.x = safeUnit.x;
        bunnyPosRef.current.y = safeUnit.y;
        bunnyPosRef.current.dir = 'left';
        bunnyPosRef.current.animState = 'idle';
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'bunny_civil'
              ? {
                  ...u,
                  x: Math.round(safeUnit.x),
                  y: Math.round(safeUnit.y),
                  renderX: safeUnit.x,
                  renderY: safeUnit.y,
                  direction: 'left',
                  animState: 'idle',
                }
              : u
          )
        );
      }
    }
  }, [computeNearbyPromptPx, showExplorationToast, updateExploration]);

  const handleExplorationInteract = useCallback(() => {
    const exp = explorationRef.current;
    if (
      !exp.active ||
      exp.stage !== 'free_roam' ||
      explorationDialogueRef.current ||
      showShopModalRef.current ||
      showInventoryModalRef.current
    ) {
      return;
    }
    const f = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);

    if (exp.scene === '1a_quarto') {
      if (
        exp.bunnyOutfit === 'pajama' &&
        pointInRect(f.x, f.y, HOUSE_1A_COORDS.wardrobeZone)
      ) {
        triggerExplorationInteractionAt('wardrobe');
        return;
      }
      if (pointInRect(f.x, f.y, HOUSE_1A_COORDS.stairExitZone)) {
        triggerExplorationInteractionAt('stair');
        return;
      }
      if (pointInRect(f.x, f.y, HOUSE_1A_COORDS.deskZone)) {
        triggerExplorationInteractionAt('desk');
        return;
      }
      if (!exp.bunnyInBed && pointInRect(f.x, f.y, HOUSE_1A_COORDS.bedZone)) {
        triggerExplorationInteractionAt('bed');
      }
      return;
    }

    if (exp.scene === '2d_praca') {
      if (pointInRect(f.x, f.y, PLAZA_2D_COORDS.returnExitTo2C)) {
        triggerExplorationInteractionAt('plaza_return');
      }
      return;
    }

    if (exp.scene === '2e_escola') {
      if (
        Math.hypot(f.x - SCHOOL_2E_COORDS.doorPos.x, f.y - SCHOOL_2E_COORDS.doorPos.y) < 88
      ) {
        triggerExplorationInteractionAt('classroom_door');
        return;
      }
      const nearProp = findNearestInteractiveTokyoProp('2e_escola', f.x, f.y);
      if (nearProp) {
        pendingTokyoPropIdRef.current = nearProp.id;
        triggerExplorationInteractionAt('tokyo_prop');
      }
      return;
    }

    if (exp.scene === '3a_sala') {
      const roomId = exp.classroomRoomId ?? activeClassroomRoomIdRef.current;
      const isReusable = roomId !== '3a_principal';
      if (
        (isReusable || ch3ClassroomCompletedRef.current) &&
        (pointInRect(f.x, f.y, CLASSROOM_REUSABLE_EXIT_DOOR) ||
          pointInRect(f.x, f.y, CLASSROOM_REUSABLE_EXIT_DOOR.clickRect))
      ) {
        triggerExplorationInteractionAt('classroom_exit');
        return;
      }
      const nearSnack = pickNearestAvailableClassroomSnack(
        f.x,
        f.y,
        roomId,
        collectedClassroomSnacksRef.current
      );
      const snackIdx = nearSnack
        ? getClassroomRoomSnacks(roomId).findIndex((s) => s.key === nearSnack.key)
        : -1;
      if (isReusable) {
        if (snackIdx === 0) triggerExplorationInteractionAt('classroom_snack_desk_1');
        else if (snackIdx === 1) triggerExplorationInteractionAt('classroom_snack_desk_2');
        return;
      }
      const picked = pickClassroom3ANpcByDistance([
        {
          id: 'haruna',
          dist: Math.hypot(f.x - CLASSROOM_3A_NPCS.haruna.x, f.y - CLASSROOM_3A_NPCS.haruna.y),
          radius: CLASSROOM_3A_NPCS.haruna.interactRadius,
        },
        {
          id: 'naru',
          dist: Math.hypot(f.x - CLASSROOM_3A_NPCS.naru.x, f.y - CLASSROOM_3A_NPCS.naru.y),
          radius: CLASSROOM_3A_NPCS.naru.interactRadius,
        },
        {
          id: 'umino',
          dist: Math.hypot(f.x - CLASSROOM_3A_NPCS.umino.x, f.y - CLASSROOM_3A_NPCS.umino.y),
          radius: CLASSROOM_3A_NPCS.umino.interactRadius,
        },
        {
          id: 'stella',
          dist: Math.hypot(f.x - CLASSROOM_3A_NPCS.stella.x, f.y - CLASSROOM_3A_NPCS.stella.y),
          radius: CLASSROOM_3A_NPCS.stella.interactRadius,
        },
      ]);
      if (nearSnack && snackIdx >= 0) {
        const snackDist = Math.hypot(f.x - nearSnack.desk.x, f.y - nearSnack.desk.y);
        const npcDist = picked
          ? Math.hypot(f.x - CLASSROOM_3A_NPCS[picked].x, f.y - CLASSROOM_3A_NPCS[picked].y)
          : Infinity;
        if (snackDist <= npcDist + 16) {
          triggerExplorationInteractionAt(
            snackIdx === 0 ? 'classroom_snack_desk_1' : 'classroom_snack_desk_2'
          );
          return;
        }
      }
      if (picked === 'haruna') triggerExplorationInteractionAt('classroom_haruna');
      else if (picked === 'naru') triggerExplorationInteractionAt('classroom_naru');
      else if (picked === 'umino') triggerExplorationInteractionAt('classroom_umino');
      else if (picked === 'stella') triggerExplorationInteractionAt('classroom_stella');
      return;
    }

    if (exp.scene === '4b_zenite') {
      const dTurret = Math.hypot(
        f.x - ZENITH_4B_COORDS.turretPos.x,
        f.y - ZENITH_4B_COORDS.turretPos.y
      );
      const liveTecnaPos = tecna4BStateRef.current;
      const dTecna = Math.hypot(f.x - liveTecnaPos.x, f.y - liveTecnaPos.y);
      const dPortal = Math.hypot(
        f.x - ZENITH_4B_COORDS.portalPos.x,
        f.y - ZENITH_4B_COORDS.portalPos.y
      );
      if (dTurret < ZENITH_4B_COORDS.turretPos.interactRadius) {
        triggerExplorationInteractionAt('zenith_turret');
      } else if (dTecna < ZENITH_4B_COORDS.tecnaPos.interactRadius) {
        triggerExplorationInteractionAt('zenith_tecna');
      } else if (dPortal < ZENITH_4B_COORDS.portalPos.interactRadius) {
        triggerExplorationInteractionAt('zenith_portal');
      }
      return;
    }

    if (exp.scene === '3b_hall') {
      if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.hall.courtyardDoor)) {
        triggerExplorationInteractionAt('ch3_to_patio');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.hall.stairsUp1F)) {
        triggerExplorationInteractionAt('ch3_to_1f');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.hall.frontExit)) {
        triggerExplorationInteractionAt('school_front_exit');
      }
      return;
    }
    if (exp.scene === '3b_corredor_1f') {
      if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.stairsDown)) {
        triggerExplorationInteractionAt('ch3_to_hall');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.stairsUp)) {
        triggerExplorationInteractionAt('ch3_to_2f');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor)) {
        triggerExplorationInteractionAt('corridor_class_left');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor)) {
        triggerExplorationInteractionAt('corridor_class_right');
      }
      return;
    }
    if (exp.scene === '3b_corredor_2f') {
      if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.stairsDown)) {
        triggerExplorationInteractionAt('ch3_to_1f');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.stairsUp)) {
        triggerExplorationInteractionAt('ch3_to_rooftop');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor)) {
        triggerExplorationInteractionAt('corridor_class_left');
      } else if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor)) {
        triggerExplorationInteractionAt('corridor_class_right');
      }
      return;
    }
    if (exp.scene === '3c_patio') {
      if (pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.courtyard.hallDoor)) {
        triggerExplorationInteractionAt('ch3_to_hall');
      } else if (
        shouldShowCourtyardMakoto({ rooftopCompleted: ch3PostRooftopActiveRef.current }) &&
        Math.hypot(
          f.x - SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.x,
          f.y - SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.y
        ) < SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.interactRadius
      ) {
        triggerExplorationInteractionAt('ch3_makoto');
      }
      return;
    }
    if (exp.scene === '3d_telhado') {
      if (
        pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor) ||
        pointInRect(f.x, f.y, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoorClick)
      ) {
        triggerExplorationInteractionAt('ch3_to_2f');
        return;
      }
      if (
        shouldTriggerRooftopBattle({
          classroomCompleted: ch3ClassroomCompletedRef.current,
          courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
          darkPortalActive: ch3DarkPortalActiveRef.current,
          rooftopCompleted: ch3PostRooftopActiveRef.current,
        }) &&
        Math.hypot(
          f.x - SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos.x,
          f.y - SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos.y
        ) < 120
      ) {
        startChapter3RooftopBattleRef.current();
      }
      return;
    }
    if (exp.scene === '5a_centro') {
      if (pointInRect(f.x, f.y, CENTRO_5A_TRIGGERS.toTokyoExit)) {
        triggerExplorationInteractionAt('centro_to_tokyo');
      } else if (pointInRect(f.x, f.y, CENTRO_5A_TRIGGERS.crownDoor)) {
        triggerExplorationInteractionAt('centro_to_crown');
      } else {
        const nearProp = findNearestInteractiveTokyoProp('5a_centro', f.x, f.y);
        if (nearProp) {
          pendingTokyoPropIdRef.current = nearProp.id;
          triggerExplorationInteractionAt('tokyo_prop');
        }
      }
      return;
    }
    if (exp.scene === '5b_crown') {
      if (pointInRect(f.x, f.y, CROWN_5B_TRIGGERS.toCentroExit)) {
        triggerExplorationInteractionAt('crown_to_centro');
      } else if (
        crownSecretDoorOpenRef.current &&
        pointInRect(f.x, f.y, CROWN_5B_TRIGGERS.secretDoor)
      ) {
        triggerExplorationInteractionAt('crown_secret_door');
      } else if (
        Math.hypot(f.x - CROWN_5B_TRIGGERS.sailorVPos.x, f.y - CROWN_5B_TRIGGERS.sailorVPos.y) <
        CROWN_5B_TRIGGERS.sailorVPos.interactRadius
      ) {
        triggerExplorationInteractionAt('crown_sailor_v');
      } else if (
        pointInRect(f.x, f.y, CROWN_5B_TRIGGERS.mamoruTriggerZone) ||
        Math.hypot(f.x - CROWN_5B_TRIGGERS.mamoruPos.x, f.y - CROWN_5B_TRIGGERS.mamoruPos.y) < 130
      ) {
        triggerExplorationInteractionAt('crown_mamoru');
      }
      return;
    }
    if (exp.scene === '5c_base') {
      if (pointInRect(f.x, f.y, BASE_5C_TRIGGERS.toCrownExit)) {
        triggerExplorationInteractionAt('base_to_crown');
      } else if (pointInRect(f.x, f.y, BASE_5C_TRIGGERS.terminalZone)) {
        triggerExplorationInteractionAt('base_terminal');
      } else if (
        Math.hypot(f.x - BASE_5C_TRIGGERS.tecnaPos.x, f.y - BASE_5C_TRIGGERS.tecnaPos.y) <
        BASE_5C_TRIGGERS.tecnaPos.interactRadius
      ) {
        triggerExplorationInteractionAt('base_tecna');
      } else if (
        Math.hypot(f.x - BASE_5C_TRIGGERS.amiPos.x, f.y - BASE_5C_TRIGGERS.amiPos.y) <
        BASE_5C_TRIGGERS.amiPos.interactRadius
      ) {
        triggerExplorationInteractionAt('base_ami');
      }
      return;
    }

    if (exp.scene === '2a_tokyo') {
      if (exp.scene2CMode) {
        if (pointInRect(f.x, f.y, TOKYO_2C_EXITS.schoolBridge)) {
          triggerExplorationInteractionAt('school_bridge');
          return;
        }
        if (pointInRect(f.x, f.y, TOKYO_2C_EXITS.plazaRight)) {
          const res = updateExitTriggerGuard(plazaExitGuardRef.current, true, performance.now());
          plazaExitGuardRef.current = res.guard;
          if (!res.canTrigger) return;
          triggerExplorationInteractionAt('plaza_right');
          return;
        }
        if (pointInRect(f.x, f.y, TOKYO_2C_EXITS.southCenter)) {
          triggerExplorationInteractionAt('tokyo_south_center');
          return;
        }
        if (pointInRect(f.x, f.y, TOKYO_2C_EXITS.homeBlocked)) {
          triggerExplorationInteractionAt('home_blocked');
          return;
        }
        const st = tokyoStudentRef.current;
        const distVendor = Math.min(
          Math.hypot(f.x - TOKYO_2C_NPCS.stall.x, f.y - TOKYO_2C_NPCS.stall.y),
          Math.hypot(f.x - TOKYO_2C_NPCS.vendor.x, f.y - TOKYO_2C_NPCS.vendor.y)
        );
        const picked = pickTokyo2CNpcByDistance([
          { id: 'vendor', dist: distVendor, radius: TOKYO_2C_NPCS.vendor.interactRadius },
          {
            id: 'naru',
            dist: Math.hypot(f.x - TOKYO_2C_NPCS.naru.x, f.y - TOKYO_2C_NPCS.naru.y),
            radius: TOKYO_2C_NPCS.naru.interactRadius,
          },
          {
            id: 'student',
            dist: Math.hypot(f.x - st.x, f.y - st.y),
            radius: TOKYO_2C_NPCS.student.interactRadius,
          },
          {
            id: 'citizen',
            dist: Math.hypot(f.x - TOKYO_2C_NPCS.citizen.x, f.y - TOKYO_2C_NPCS.citizen.y),
            radius: TOKYO_2C_NPCS.citizen.interactRadius,
          },
        ]);
        if (picked === 'vendor') triggerExplorationInteractionAt('npc_vendor');
        else if (picked === 'naru') triggerExplorationInteractionAt('npc_naru');
        else if (picked === 'student') triggerExplorationInteractionAt('npc_student');
        else if (picked === 'citizen') triggerExplorationInteractionAt('npc_citizen');
        else {
          const nearProp = findNearestInteractiveTokyoProp('2a_tokyo', f.x, f.y);
          if (nearProp) {
            pendingTokyoPropIdRef.current = nearProp.id;
            triggerExplorationInteractionAt('tokyo_prop');
          }
        }
        return;
      }
      if (pointInRect(f.x, f.y, TOKYO_STREET_COORDS.ambushZone)) {
        triggerExplorationInteractionAt('ambush');
        return;
      }
      if (
        Math.hypot(
          f.x - TOKYO_STREET_COORDS.lunaWallPerchFoot.x,
          f.y - TOKYO_STREET_COORDS.lunaWallPerchFoot.y
        ) < 88
      ) {
        triggerExplorationInteractionAt('luna');
        return;
      }
      if (
        Math.hypot(
          f.x - TOKYO_STREET_COORDS.stellaAfterCrash.x,
          f.y - TOKYO_STREET_COORDS.stellaAfterCrash.y
        ) < 62
      ) {
        triggerExplorationInteractionAt('stella');
      }
      return;
    }

    if (pointInRect(f.x, f.y, HOUSE_1B_COORDS.genkanExitZone)) {
      triggerExplorationInteractionAt('exit');
      return;
    }
    if (!exp.toastPickedUp && pointInRect(f.x, f.y, HOUSE_1B_COORDS.tableZone)) {
      triggerExplorationInteractionAt('table');
      return;
    }
    if (pointInRect(f.x, f.y, HOUSE_1B_COORDS.tvZone)) {
      triggerExplorationInteractionAt('tv');
      return;
    }
    const momFoot = exp.momBlockingKitchen
      ? HOUSE_1B_COORDS.ikukoBlockFoot
      : HOUSE_1B_COORDS.ikukoStoveFoot;
    if (Math.hypot(f.x - momFoot.x, f.y - momFoot.y) < 58) {
      triggerExplorationInteractionAt(exp.momBlockingKitchen ? 'mom_block' : 'ikuko');
    }
  }, [triggerExplorationInteractionAt]);

  const walkBunnyToWorldPoint = useCallback(
    (goalPt: Vec2, postWalkAction?: ExplorationInteractKind) => {
      const exp = explorationRef.current;
      if (
        !exp.active ||
        exp.stage !== 'free_roam' ||
        explorationDialogueRef.current ||
        showShopModalRef.current ||
        showInventoryModalRef.current ||
        momNudgingRef.current
      ) {
        return;
      }
      const sceneCfg = getScene25DConfig(exp.scene);
      const hitbox = getFootHitbox25D(exp.scene);
      const startFoot = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);

      const solidNpcBoxes =
        exp.scene === '1b_terreo'
          ? renderStateRef.current.units
              .filter((u) => u.templateId === 'ikuko')
              .map((u) => {
                const f = unitToFootPx(u.renderX, u.renderY);
                return makeFootBox(f.x, f.y, { halfW: 10, height: 12 });
              })
          : exp.scene === '2a_tokyo' && exp.scene2CMode
          ? getTokyo2CSolidBoxes(tokyoStudentRef.current)
          : exp.scene === '2e_escola'
          ? getTokyoPropSolidBoxes('2e_escola')
          : exp.scene === '5a_centro'
          ? getTokyoPropSolidBoxes('5a_centro')
          : exp.scene === '3a_sala'
          ? getClassroom3ASolidBoxes()
          : [];

      const waypoints = findPath25D(
        startFoot.x,
        startFoot.y,
        goalPt.x,
        goalPt.y,
        hitbox,
        sceneCfg,
        solidNpcBoxes
      );

      if (waypoints.length === 0) {
        if (postWalkAction) {
          if (
            postWalkAction === 'mom_block' &&
            performance.now() < momBlockCooldownUntilRef.current
          ) {
            return;
          }
          const near = computeNearbyPromptPx(startFoot.x, startFoot.y, exp);
          if (near) triggerExplorationInteractionAt(postWalkAction);
        }
        return;
      }

      heldDirsRef.current.clear();
      walkGoalRef.current = {
        waypoints,
        waypointIndex: 0,
        postWalkAction,
        enteringKitchenAfterBlock: postWalkAction === 'mom_block',
        stuckTimer: 0,
      };
    },
    [computeNearbyPromptPx, triggerExplorationInteractionAt]
  );

  const handleWorldClick = useCallback(
    (worldPt: Vec2) => {
      const exp = explorationRef.current;
      if (
        !exp.active ||
        exp.stage !== 'free_roam' ||
        explorationDialogueRef.current ||
        showShopModalRef.current ||
        showInventoryModalRef.current
      ) {
        return;
      }
      const wx = worldPt.x;
      const wy = worldPt.y;

      if (exp.scene === '1a_quarto') {
        if (
          exp.bunnyOutfit === 'pajama' &&
          wx >= 896 &&
          wx <= 1068 &&
          wy >= 136 &&
          wy <= 368
        ) {
          walkBunnyToWorldPoint({ x: 982, y: 382 }, 'wardrobe');
          return;
        }
        if (wx >= 534 && wx <= 696 && wy >= 176 && wy <= 386) {
          walkBunnyToWorldPoint({ x: 612, y: 406 }, 'desk');
          return;
        }
        if (!exp.bunnyInBed && wx >= 120 && wx <= 326 && wy >= 220 && wy <= 500) {
          walkBunnyToWorldPoint({ x: 342, y: 422 }, 'bed');
          return;
        }
        if (wx >= 948 && wx <= 1138 && wy >= 565 && wy <= 650) {
          walkBunnyToWorldPoint({ x: 1034, y: 614 }, 'stair');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (exp.scene === '2d_praca') {
        if (
          pointInRect(wx, wy, PLAZA_2D_COORDS.returnExitTo2C) ||
          Math.hypot(wx - PLAZA_2D_COORDS.returnExitTo2C.signPos.x, wy - PLAZA_2D_COORDS.returnExitTo2C.signPos.y) < 56
        ) {
          walkBunnyToWorldPoint(
            { x: PLAZA_2D_COORDS.returnExitTo2C.signPos.x, y: PLAZA_2D_COORDS.returnExitTo2C.signPos.y },
            'plaza_return'
          );
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (exp.scene === '2e_escola') {
        if (
          Math.hypot(wx - SCHOOL_2E_COORDS.doorPos.x, wy - (SCHOOL_2E_COORDS.doorPos.y - 26)) < 76
        ) {
          walkBunnyToWorldPoint(SCHOOL_2E_COORDS.doorPos, 'classroom_door');
          return;
        }
        const clickedProp = findClickedTokyoProp('2e_escola', wx, wy);
        if (clickedProp) {
          pendingTokyoPropIdRef.current = clickedProp.id;
          walkBunnyToWorldPoint(clickedProp.standSpot, 'tokyo_prop');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (exp.scene === '3a_sala') {
        const sceneCfg = getScene25DConfig('3a_sala');
        const hb = getFootHitbox25D('3a_sala');
        const deskBoxes = getClassroom3ASolidBoxes();
        const roomId = exp.classroomRoomId ?? activeClassroomRoomIdRef.current;
        const isReusable = roomId !== '3a_principal';

        // Clique na porta deslizante para sair da sala (intervalo) ou voltar ao corredor
        if (
          (isReusable || ch3ClassroomCompletedRef.current) &&
          pointInRect(wx, wy, CLASSROOM_REUSABLE_EXIT_DOOR.clickRect)
        ) {
          walkBunnyToWorldPoint({ x: 668, y: 232 }, 'classroom_exit');
          return;
        }

        // Clique direto em lanchinho disponível sobre a carteira
        const roomSnacks = getClassroomRoomSnacks(roomId);
        for (let i = 0; i < roomSnacks.length; i++) {
          const entry = roomSnacks[i];
          if (collectedClassroomSnacksRef.current.has(entry.key)) continue;
          const distIcon = Math.hypot(wx - entry.desk.x, wy - (entry.desk.y - 86));
          const distDesk = Math.hypot(wx - entry.desk.x, wy - (entry.desk.y - 38));
          if (distIcon < 44 || distDesk < 54) {
            const spot = findNearestWalkableSpot25D(entry.standSpot, hb, sceneCfg, deskBoxes);
            walkBunnyToWorldPoint(
              spot,
              i === 0 ? 'classroom_snack_desk_1' : 'classroom_snack_desk_2'
            );
            return;
          }
        }

        if (isReusable) {
          walkBunnyToWorldPoint({ x: wx, y: wy });
          return;
        }

        if (
          Math.hypot(
            wx - CLASSROOM_3A_NPCS.haruna.x,
            wy - (CLASSROOM_3A_NPCS.haruna.y - 68)
          ) < 62
        ) {
          const spot = findNearestWalkableSpot25D(
            CLASSROOM_3A_NPCS.haruna.standSpot,
            hb,
            sceneCfg,
            deskBoxes
          );
          walkBunnyToWorldPoint(spot, 'classroom_haruna');
          return;
        }
        if (
          Math.hypot(
            wx - CLASSROOM_3A_NPCS.naru.x,
            wy - (CLASSROOM_3A_NPCS.naru.y - 44)
          ) < 52
        ) {
          const spot = findNearestWalkableSpot25D(
            CLASSROOM_3A_NPCS.naru.standSpot,
            hb,
            sceneCfg,
            deskBoxes
          );
          walkBunnyToWorldPoint(spot, 'classroom_naru');
          return;
        }
        if (
          Math.hypot(
            wx - CLASSROOM_3A_NPCS.umino.x,
            wy - (CLASSROOM_3A_NPCS.umino.y - 44)
          ) < 52
        ) {
          const spot = findNearestWalkableSpot25D(
            CLASSROOM_3A_NPCS.umino.standSpot,
            hb,
            sceneCfg,
            deskBoxes
          );
          walkBunnyToWorldPoint(spot, 'classroom_umino');
          return;
        }
        if (
          Math.hypot(
            wx - CLASSROOM_3A_NPCS.stella.x,
            wy - (CLASSROOM_3A_NPCS.stella.y - 46)
          ) < 50
        ) {
          const spot = findNearestWalkableSpot25D(
            CLASSROOM_3A_NPCS.stella.standSpot,
            hb,
            sceneCfg,
            deskBoxes
          );
          walkBunnyToWorldPoint(spot, 'classroom_stella');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (exp.scene === '4b_zenite') {
        if (
          Math.hypot(
            wx - ZENITH_4B_COORDS.turretPos.x,
            wy - (ZENITH_4B_COORDS.turretPos.y - 52)
          ) < 86
        ) {
          walkBunnyToWorldPoint(
            { x: ZENITH_4B_COORDS.turretPos.x - 86, y: ZENITH_4B_COORDS.turretPos.y + 18 },
            'zenith_turret'
          );
          return;
        }
        const liveTecnaPos = tecna4BStateRef.current;
        if (
          Math.hypot(
            wx - liveTecnaPos.x,
            wy - (liveTecnaPos.y - 48)
          ) < 76
        ) {
          walkBunnyToWorldPoint(
            {
              x: Math.max(260, liveTecnaPos.x - 72),
              y: Math.min(595, liveTecnaPos.y + 24),
            },
            'zenith_tecna'
          );
          return;
        }
        if (
          Math.hypot(
            wx - ZENITH_4B_COORDS.portalPos.x,
            wy - (ZENITH_4B_COORDS.portalPos.y - 48)
          ) < 92
        ) {
          tecna4BForceFollowRef.current = true;
          walkBunnyToWorldPoint(
            { x: ZENITH_4B_COORDS.portalPos.x + 84, y: ZENITH_4B_COORDS.portalPos.y + 22 },
            'zenith_portal'
          );
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (exp.scene === '3b_hall') {
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.hall.courtyardDoorClick)) {
          walkBunnyToWorldPoint({ x: 198, y: 230 }, 'ch3_to_patio');
          return;
        }
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.hall.stairsUp1FClick)) {
          walkBunnyToWorldPoint({ x: 1125, y: 295 }, 'ch3_to_1f');
          return;
        }
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.hall.frontExitClick)) {
          walkBunnyToWorldPoint({ x: 194, y: 676 }, 'school_front_exit');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }
      if (exp.scene === '3b_corredor_1f' || exp.scene === '3b_corredor_2f') {
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.corridor.stairsDownClick)) {
          walkBunnyToWorldPoint(
            { x: 145, y: 242 },
            exp.scene === '3b_corredor_1f' ? 'ch3_to_hall' : 'ch3_to_1f'
          );
          return;
        }
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.corridor.stairsUpClick)) {
          walkBunnyToWorldPoint(
            { x: 1138, y: 242 },
            exp.scene === '3b_corredor_1f' ? 'ch3_to_2f' : 'ch3_to_rooftop'
          );
          return;
        }
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoorClick)) {
          walkBunnyToWorldPoint({ x: 242, y: 656 }, 'corridor_class_left');
          return;
        }
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoorClick)) {
          walkBunnyToWorldPoint({ x: 1042, y: 656 }, 'corridor_class_right');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }
      if (exp.scene === '3c_patio') {
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.courtyard.hallDoor)) {
          walkBunnyToWorldPoint({ x: 242, y: 180 }, 'ch3_to_hall');
          return;
        }
        if (
          shouldShowCourtyardMakoto({ rooftopCompleted: ch3PostRooftopActiveRef.current }) &&
          Math.hypot(
            wx - SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.x,
            wy - (SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.y - 44)
          ) < 86
        ) {
          walkBunnyToWorldPoint(
            SCHOOL_CH3_TRIGGERS.courtyard.bunnyCutsceneSpot,
            'ch3_makoto'
          );
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }
      if (exp.scene === '3d_telhado') {
        if (pointInRect(wx, wy, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoorClick)) {
          walkBunnyToWorldPoint({ x: 304, y: 205 }, 'ch3_to_2f');
          return;
        }
        if (
          shouldTriggerRooftopBattle({
            classroomCompleted: ch3ClassroomCompletedRef.current,
            courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
            darkPortalActive: ch3DarkPortalActiveRef.current,
            rooftopCompleted: ch3PostRooftopActiveRef.current,
          }) &&
          Math.hypot(
            wx - SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos.x,
            wy - SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos.y
          ) < 120
        ) {
          startChapter3RooftopBattleRef.current();
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }
      if (exp.scene === '5a_centro') {
        if (pointInRect(wx, wy, CENTRO_5A_TRIGGERS.toTokyoExit)) {
          walkBunnyToWorldPoint(CENTRO_5A_TRIGGERS.toTokyoExit.signPos, 'centro_to_tokyo');
          return;
        }
        if (pointInRect(wx, wy, CENTRO_5A_TRIGGERS.crownDoor)) {
          walkBunnyToWorldPoint({ x: 890, y: 428 }, 'centro_to_crown');
          return;
        }
        const clickedProp = findClickedTokyoProp('5a_centro', wx, wy);
        if (clickedProp) {
          pendingTokyoPropIdRef.current = clickedProp.id;
          walkBunnyToWorldPoint(clickedProp.standSpot, 'tokyo_prop');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }
      if (exp.scene === '5b_crown') {
        if (pointInRect(wx, wy, CROWN_5B_TRIGGERS.toCentroExit)) {
          walkBunnyToWorldPoint(CROWN_5B_TRIGGERS.toCentroExit.signPos, 'crown_to_centro');
          return;
        }
        if (
          Math.hypot(wx - CROWN_5B_TRIGGERS.sailorVPos.x, wy - (CROWN_5B_TRIGGERS.sailorVPos.y - 45)) < 85
        ) {
          walkBunnyToWorldPoint(CROWN_5B_TRIGGERS.sailorVPos.standSpot, 'crown_sailor_v');
          return;
        }
        if (
          crownSecretDoorOpenRef.current &&
          (pointInRect(wx, wy, CROWN_5B_TRIGGERS.secretDoor) ||
            Math.hypot(wx - 929, wy - 160) < 90)
        ) {
          walkBunnyToWorldPoint({ x: 929, y: 238 }, 'crown_secret_door');
          return;
        }
        if (
          Math.hypot(wx - CROWN_5B_TRIGGERS.mamoruPos.x, wy - (CROWN_5B_TRIGGERS.mamoruPos.y - 36)) < 110
        ) {
          walkBunnyToWorldPoint(CROWN_5B_TRIGGERS.mamoruTriggerZone.standSpot, 'crown_mamoru');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }
      if (exp.scene === '5c_base') {
        if (pointInRect(wx, wy, BASE_5C_TRIGGERS.toCrownExit)) {
          walkBunnyToWorldPoint(BASE_5C_TRIGGERS.toCrownExit.signPos, 'base_to_crown');
          return;
        }
        if (Math.hypot(wx - BASE_5C_TRIGGERS.tecnaPos.x, wy - (BASE_5C_TRIGGERS.tecnaPos.y - 34)) < 58) {
          walkBunnyToWorldPoint({ x: 545, y: 365 }, 'base_tecna');
          return;
        }
        if (Math.hypot(wx - BASE_5C_TRIGGERS.amiPos.x, wy - (BASE_5C_TRIGGERS.amiPos.y - 34)) < 58) {
          walkBunnyToWorldPoint({ x: 765, y: 365 }, 'base_ami');
          return;
        }
        if (pointInRect(wx, wy, BASE_5C_TRIGGERS.terminalZone) || (wx > 430 && wx < 880 && wy < 320)) {
          walkBunnyToWorldPoint(BASE_5C_TRIGGERS.terminalZone.standSpot, 'base_terminal');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (exp.scene === '2a_tokyo') {
        if (exp.scene2CMode) {
          const sceneCfg = getScene25DConfig('2a_tokyo');
          const hb = getFootHitbox25D('2a_tokyo');
          const staticBoxes = getTokyo2CSolidBoxes();
          const st = tokyoStudentRef.current;
          const allBoxes = getTokyo2CSolidBoxes(st);
          if (
            pointInRect(wx, wy, TOKYO_2C_EXITS.schoolBridge) ||
            Math.hypot(wx - TOKYO_2C_EXITS.schoolBridge.signPos.x, wy - TOKYO_2C_EXITS.schoolBridge.signPos.y) < 58
          ) {
            walkBunnyToWorldPoint(TOKYO_2C_EXITS.schoolBridge.signPos, 'school_bridge');
            return;
          }
          if (
            pointInRect(wx, wy, TOKYO_2C_EXITS.plazaRight) ||
            Math.hypot(wx - TOKYO_2C_EXITS.plazaRight.signPos.x, wy - TOKYO_2C_EXITS.plazaRight.signPos.y) < 58
          ) {
            walkBunnyToWorldPoint(
              { x: TOKYO_2C_EXITS.plazaRight.signPos.x - 12, y: TOKYO_2C_EXITS.plazaRight.signPos.y + 4 },
              'plaza_right'
            );
            return;
          }
          if (
            pointInRect(wx, wy, TOKYO_2C_EXITS.southCenter) ||
            Math.hypot(wx - TOKYO_2C_EXITS.southCenter.signPos.x, wy - TOKYO_2C_EXITS.southCenter.signPos.y) < 58
          ) {
            walkBunnyToWorldPoint(
              { x: TOKYO_2C_EXITS.southCenter.signPos.x, y: TOKYO_2C_EXITS.southCenter.signPos.y + 18 },
              'tokyo_south_center'
            );
            return;
          }
          if (
            pointInRect(wx, wy, TOKYO_2C_EXITS.homeBlocked) ||
            Math.hypot(wx - TOKYO_2C_EXITS.homeBlocked.signPos.x, wy - TOKYO_2C_EXITS.homeBlocked.signPos.y) < 54
          ) {
            walkBunnyToWorldPoint(
              { x: TOKYO_2C_EXITS.homeBlocked.signPos.x, y: TOKYO_2C_EXITS.homeBlocked.signPos.y },
              'home_blocked'
            );
            return;
          }
          // Check Student first if clicked directly on him so the stall behind never steals the click
          if (Math.hypot(wx - st.x, wy - (st.y - 34)) < 42) {
            const safeSpot = findNearestWalkableSpot25D(
              { x: st.x, y: st.y + 38 },
              hb,
              sceneCfg,
              staticBoxes
            );
            walkBunnyToWorldPoint(safeSpot, 'npc_student');
            return;
          }
          if (
            Math.hypot(wx - TOKYO_2C_NPCS.stall.x, wy - (TOKYO_2C_NPCS.stall.y - 42)) < 58 ||
            Math.hypot(wx - TOKYO_2C_NPCS.vendor.x, wy - (TOKYO_2C_NPCS.vendor.y - 34)) < 44
          ) {
            const safeSpot = findNearestWalkableSpot25D(
              { x: 766, y: 504 },
              hb,
              sceneCfg,
              allBoxes
            );
            walkBunnyToWorldPoint(safeSpot, 'npc_vendor');
            return;
          }
          if (
            Math.hypot(wx - TOKYO_2C_NPCS.naru.x, wy - (TOKYO_2C_NPCS.naru.y - 34)) < 42
          ) {
            const safeSpot = findNearestWalkableSpot25D(
              { x: 358, y: 586 },
              hb,
              sceneCfg,
              allBoxes
            );
            walkBunnyToWorldPoint(safeSpot, 'npc_naru');
            return;
          }
          if (
            Math.hypot(wx - TOKYO_2C_NPCS.citizen.x, wy - (TOKYO_2C_NPCS.citizen.y - 34)) < 42
          ) {
            const safeSpot = findNearestWalkableSpot25D(
              { x: 928, y: 452 },
              hb,
              sceneCfg,
              allBoxes
            );
            walkBunnyToWorldPoint(safeSpot, 'npc_citizen');
            return;
          }
          const clickedProp = findClickedTokyoProp('2a_tokyo', wx, wy);
          if (clickedProp) {
            pendingTokyoPropIdRef.current = clickedProp.id;
            walkBunnyToWorldPoint(clickedProp.standSpot, 'tokyo_prop');
            return;
          }
          walkBunnyToWorldPoint({ x: wx, y: wy });
          return;
        }
        if (pointInRect(wx, wy, TOKYO_STREET_COORDS.ambushZone)) {
          walkBunnyToWorldPoint(
            { x: TOKYO_STREET_COORDS.ambushCenter.x - 42, y: TOKYO_STREET_COORDS.ambushCenter.y + 8 },
            'ambush'
          );
          return;
        }
        if (
          Math.hypot(
            wx - TOKYO_STREET_COORDS.lunaWallPerchFoot.x,
            wy - (TOKYO_STREET_COORDS.lunaWallPerchFoot.y - 22)
          ) < 42
        ) {
          walkBunnyToWorldPoint({ x: 488, y: 492 }, 'luna');
          return;
        }
        if (
          Math.hypot(
            wx - TOKYO_STREET_COORDS.stellaAfterCrash.x,
            wy - (TOKYO_STREET_COORDS.stellaAfterCrash.y - 26)
          ) < 40
        ) {
          walkBunnyToWorldPoint({ x: 376, y: 556 }, 'stella');
          return;
        }
        walkBunnyToWorldPoint({ x: wx, y: wy });
        return;
      }

      if (pointInRect(wx, wy, HOUSE_1B_COORDS.genkanExitZone)) {
        walkBunnyToWorldPoint({ x: 626, y: 556 }, 'exit');
        return;
      }
      if (!exp.toastPickedUp && wx >= 686 && wx <= 864 && wy >= 224 && wy <= 350) {
        walkBunnyToWorldPoint({ x: 716, y: 358 }, 'table');
        return;
      }
      if (wx >= 954 && wx <= 1072 && wy >= 312 && wy <= 454) {
        walkBunnyToWorldPoint({ x: 1018, y: 468 }, 'tv');
        return;
      }
      if (
        exp.momBlockingKitchen &&
        ((wx >= 492 && wx <= 596 && wy >= 280 && wy <= 394) ||
          (wx > 565 && wy < 350))
      ) {
        walkBunnyToWorldPoint({ x: 500, y: 392 }, 'mom_block');
        return;
      }
      if (
        Math.hypot(
          wx - HOUSE_1B_COORDS.ikukoStoveFoot.x,
          wy - (HOUSE_1B_COORDS.ikukoStoveFoot.y - 24)
        ) < 42
      ) {
        walkBunnyToWorldPoint({ x: 562, y: 374 }, 'ikuko');
        return;
      }
      walkBunnyToWorldPoint({ x: wx, y: wy });
    },
    [walkBunnyToWorldPoint]
  );

  // Alterna controle direto entre Bunny e Stella durante a exploração livre da Cena 2C
  const handleSwitchLeader = useCallback(() => {
    const exp = explorationRef.current;
    if (!exp.active || !exp.scene2CMode || exp.stage !== 'free_roam') return;
    synthAudio.playSfx('select');
    walkGoalRef.current = null;
    heldDirsRef.current.clear();

    const prevLeader: 'bunny' | 'stella' = activeLeaderRef.current;
    const nextLeader: 'bunny' | 'stella' = prevLeader === 'bunny' ? 'stella' : 'bunny';
    activeLeaderRef.current = nextLeader;

    const oldLeaderPos = { ...bunnyPosRef.current, animState: 'idle' as const };
    const oldFollowerPos = { ...followerPosRef.current, animState: 'idle' as const };
    bunnyPosRef.current = oldFollowerPos;
    followerPosRef.current = oldLeaderPos;

    const nextFoot = unitToFootPx(oldFollowerPos.x, oldFollowerPos.y);
    leaderTrailRef.current = [nextFoot];
    lastPromptRef.current = computeNearbyPromptPx(nextFoot.x, nextFoot.y, exp);

    updateExploration({
      activeLeader: nextLeader,
      nearbyPrompt: lastPromptRef.current,
      toastNotification:
        nextLeader === 'stella'
          ? 'Controlando: Stella'
          : 'Controlando: Bunny',
    });
    window.setTimeout(() => {
      updateExploration((prev) =>
        prev.toastNotification?.startsWith('Controlando:')
          ? { ...prev, toastNotification: null }
          : prev
      );
    }, 1500);
  }, [computeNearbyPromptPx, updateExploration]);

  const juubanLoopCallbacksRef = useRef({
    computeNearbyPromptPx,
    finishChapter1Part1,
    moveIkukoToBlockKitchen,
    showExplorationToast,
    startChapter1Scene1B,
    startChapter1Scene2CFromReturn,
    startChapter1Scene2D,
    startChapter1Scene2E,
    startChapter1Scene3A,
    startPlazaQuickBattle,
    triggerExplorationInteractionAt,
    updateExploration,
  });
  juubanLoopCallbacksRef.current = {
    computeNearbyPromptPx,
    finishChapter1Part1,
    moveIkukoToBlockKitchen,
    showExplorationToast,
    startChapter1Scene1B,
    startChapter1Scene2CFromReturn,
    startChapter1Scene2D,
    startChapter1Scene2E,
    startChapter1Scene3A,
    startPlazaQuickBattle,
    triggerExplorationInteractionAt,
    updateExploration,
  };

  // Loop contínuo estável a 60 FPS para exploração 2.5D fluida (300 px/s, hitbox 16x10 px nos pés, sem resetar lastTime)
  useEffect(() => {
    if (
      screenState !== 'playing' ||
      (battlePhase !== 'chapter1_1a' &&
        battlePhase !== 'chapter1_1b' &&
        battlePhase !== 'chapter1_2a' &&
        battlePhase !== 'chapter1_2c' &&
        battlePhase !== 'chapter1_2d' &&
        battlePhase !== 'chapter1_2e' &&
        battlePhase !== 'chapter1_3a' &&
        battlePhase !== 'chapter2_4b' &&
        battlePhase !== 'chapter3_school' &&
        battlePhase !== 'chapter4_crown')
    ) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const syncLiveBunnyUnit = (
      x: number,
      y: number,
      dir: Direction,
      animState: 'idle' | 'walk',
      extraAnimTimer = 0,
      stepDt = 1 / 60
    ) => {
      const exp = explorationRef.current;
      const leaderTemplate =
        exp.scene === '4b_zenite'
          ? renderStateRef.current.units.some((u) => u.templateId === 'ami_civil')
            ? 'ami_civil'
            : 'sailor_mercury'
          : exp.scene2CMode && activeLeaderRef.current === 'stella'
          ? 'stella_civil'
          : 'bunny_civil';
      const followerTemplate =
        leaderTemplate === 'stella_civil' ? 'bunny_civil' : 'stella_civil';

      const bp = bunnyPosRef.current;
      bp.x = x;
      bp.y = y;
      bp.dir = dir;
      bp.animState = animState;

      // Atualiza trilha de seguimento suave da segunda garota e da Luna na Cena 2C
      let followerMoving = false;
      let lunaMoving = false;
      if (exp.scene2CMode) {
        const leaderFoot = unitToFootPx(x, y);
        const trail = leaderTrailRef.current;
        if (trail.length === 0) {
          trail.push(leaderFoot);
        } else {
          const head = trail[0];
          if (Math.hypot(leaderFoot.x - head.x, leaderFoot.y - head.y) > 4) {
            trail.unshift(leaderFoot);
            if (trail.length > 60) trail.pop();
          }
        }

        const followStep = (
          actor: { x: number; y: number; dir: Direction; animState: 'idle' | 'walk' },
          targetFoot: Vec2,
          stopDist: number,
          followRatePerSec: number
        ): boolean => {
          const af = unitToFootPx(actor.x, actor.y);
          const ddx = targetFoot.x - af.x;
          const ddy = targetFoot.y - af.y;
          const d = Math.hypot(ddx, ddy);
          if (d <= stopDist) {
            actor.animState = 'idle';
            return false;
          }
          const alpha = 1 - Math.exp(-followRatePerSec * stepDt);
          const step = Math.min(d - stopDist, Math.max(0.8, (d - stopDist) * alpha));
          const nx = af.x + (ddx / d) * step;
          const ny = af.y + (ddy / d) * step;
          const nu = footPxToUnit(nx, ny);
          actor.x = nu.x;
          actor.y = nu.y;
          actor.dir = getDirectionFromVector(ddx, ddy, actor.dir);
          actor.animState = 'walk';
          return true;
        };

        const girlTarget = trail[Math.min(trail.length - 1, 7)] ?? leaderFoot;
        followerMoving = followStep(followerPosRef.current, girlTarget, 42, 12);

        const followerFoot = unitToFootPx(
          followerPosRef.current.x,
          followerPosRef.current.y
        );
        const lunaTarget =
          trail.length > 14 ? trail[Math.min(trail.length - 1, 14)] : followerFoot;
        lunaMoving = followStep(lunaFollowPosRef.current, lunaTarget, 38, 10.5);
      }

      const gx = Math.round(x);
      const gy = Math.round(y);
      const liveUnits = renderStateRef.current.units;
      for (let i = 0; i < liveUnits.length; i++) {
        const u = liveUnits[i];
        const tpl = u.templateId;
        if (tpl === leaderTemplate) {
          u.x = gx;
          u.y = gy;
          u.renderX = x;
          u.renderY = y;
          u.direction = dir;
          u.animState = animState;
          u.animTimer += extraAnimTimer;
        } else if (exp.scene2CMode && tpl === followerTemplate) {
          const fp = followerPosRef.current;
          u.x = Math.round(fp.x);
          u.y = Math.round(fp.y);
          u.renderX = fp.x;
          u.renderY = fp.y;
          u.direction = fp.dir;
          u.animState = fp.animState;
          u.animTimer += followerMoving ? extraAnimTimer : 0;
        } else if (exp.scene2CMode && tpl === 'luna') {
          const lp = lunaFollowPosRef.current;
          u.x = Math.round(lp.x);
          u.y = Math.round(lp.y);
          u.renderX = lp.x;
          u.renderY = lp.y;
          u.direction = lp.dir;
          u.animState = lp.animState;
          u.animTimer += lunaMoving ? extraAnimTimer : 0;
        }
      }
      const refUnits = unitsRef.current;
      for (let i = 0; i < refUnits.length; i++) {
        const ru = refUnits[i];
        if (ru.templateId === leaderTemplate) {
          ru.x = gx;
          ru.y = gy;
          ru.renderX = x;
          ru.renderY = y;
          ru.direction = dir;
          ru.animState = animState;
          break;
        }
      }
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      const exp = explorationRef.current;
      if (
        !exp.active ||
        exp.stage !== 'free_roam' ||
        explorationDialogueRef.current ||
        showShopModalRef.current ||
        showInventoryModalRef.current ||
        momNudgingRef.current
      ) {
        if (
          exp.active &&
          exp.stage === 'free_roam' &&
          !momNudgingRef.current &&
          bunnyPosRef.current.animState !== 'idle'
        ) {
          syncLiveBunnyUnit(
            bunnyPosRef.current.x,
            bunnyPosRef.current.y,
            bunnyPosRef.current.dir,
            'idle'
          );
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      const sceneCfg = getScene25DConfig(exp.scene);
      const hitbox = getFootHitbox25D(exp.scene);
      const bp = bunnyPosRef.current;
      const curFoot = unitToFootPx(bp.x, bp.y);

      // Controla a Tecna (civil) na Cena 4B: idle frontal contínuo -> corrida ágil atrás da Ami rumo ao portal
      if (exp.scene === '4b_zenite') {
        const nextTecna = stepTecna4BState(
          tecna4BStateRef.current,
          {
            amiX: curFoot.x,
            amiY: curFoot.y,
            forceFollowPortal: tecna4BForceFollowRef.current,
          },
          dt
        );
        tecna4BStateRef.current = nextTecna;
        const tUnit = footPxToUnit(nextTecna.x, nextTecna.y);
        const liveUnits4B = renderStateRef.current.units;
        for (let i = 0; i < liveUnits4B.length; i++) {
          const u = liveUnits4B[i];
          if (u.templateId === 'tecna_civil') {
            u.x = Math.round(tUnit.x);
            u.y = Math.round(tUnit.y);
            u.renderX = tUnit.x;
            u.renderY = tUnit.y;
            u.direction = nextTecna.dir;
            u.animState = nextTecna.animState;
            u.animTimer = nextTecna.animTimer;
            break;
          }
        }
      }

      // Atualiza patrulha contínua com colisão a 60 FPS do Estudante Apressado & proximidade justa dos 4 NPCs na Cena 2C
      if (exp.scene === '2a_tokyo' && exp.scene2CMode) {
        const st = tokyoStudentRef.current;
        const loop = TOKYO_2C_NPCS.student.patrolLoop;
        const targetWp = loop[st.wpIdx % loop.length];
        const staticBoxes = getTokyo2CSolidBoxes();
        const distToPlayer = Math.hypot(curFoot.x - st.x, curFoot.y - st.y);
        if (activeTokyoNpcRef.current !== 'student') {
          const stepRes = stepPatrolWithCollision(
            { x: st.x, y: st.y },
            targetWp,
            TOKYO_2C_NPCS.student.speedPxPerSec,
            dt,
            curFoot,
            hitbox,
            sceneCfg,
            staticBoxes,
            38
          );
          if (stepRes.reached) {
            st.wpIdx = (st.wpIdx + 1) % loop.length;
            st.moving = true;
            st.animPhase += dt;
          } else if (stepRes.blocked) {
            st.moving = false;
          } else {
            st.x = stepRes.pos.x;
            st.y = stepRes.pos.y;
            if (Math.abs(stepRes.dy) > Math.abs(stepRes.dx) * 1.15) {
              st.dir = stepRes.dy < 0 ? 'up' : 'down';
            } else if (Math.abs(stepRes.dx) > 0.01) {
              st.dir = stepRes.dx < 0 ? 'left' : 'right';
            }
            st.moving = true;
            st.animPhase += dt;
          }
        } else {
          st.moving = false;
        }

        // Proximidade justa (menor distância real) para o indicador "..." e aceno do vendedor
        const distVendor = Math.min(
          Math.hypot(curFoot.x - TOKYO_2C_NPCS.vendor.x, curFoot.y - TOKYO_2C_NPCS.vendor.y),
          Math.hypot(curFoot.x - TOKYO_2C_NPCS.stall.x, curFoot.y - TOKYO_2C_NPCS.stall.y)
        );
        const distNaru = Math.hypot(curFoot.x - TOKYO_2C_NPCS.naru.x, curFoot.y - TOKYO_2C_NPCS.naru.y);
        const distCitizen = Math.hypot(curFoot.x - TOKYO_2C_NPCS.citizen.x, curFoot.y - TOKYO_2C_NPCS.citizen.y);

        const nextNearby = pickTokyo2CNpcByDistance([
          { id: 'vendor', dist: distVendor, radius: TOKYO_2C_NPCS.vendor.interactRadius },
          { id: 'naru', dist: distNaru, radius: TOKYO_2C_NPCS.naru.interactRadius },
          { id: 'student', dist: distToPlayer, radius: TOKYO_2C_NPCS.student.interactRadius },
          { id: 'citizen', dist: distCitizen, radius: TOKYO_2C_NPCS.citizen.interactRadius },
        ]);

        if (
          tokyoVendorMoodRef.current !== 'offer' &&
          tokyoVendorMoodRef.current !== 'smile'
        ) {
          tokyoVendorMoodRef.current =
            distVendor < TOKYO_2C_NPCS.vendor.waveRadius ? 'wave' : 'idle';
        }

        const nextNpcState: TokyoNpcRenderState = {
          activeNpcId: activeTokyoNpcRef.current,
          vendorMood: tokyoVendorMoodRef.current,
          nearbyNpcId: nextNearby,
          student: {
            x: st.x,
            y: st.y,
            dir: st.dir,
            moving: st.moving,
            animPhase: st.animPhase,
          },
        };
        if (renderStateRef.current.exploration) {
          renderStateRef.current.exploration.tokyoNpcState = nextNpcState;
        }
        if (nextNearby !== nearbyTokyoNpcRef.current) {
          nearbyTokyoNpcRef.current = nextNearby;
          const nextPrompt = juubanLoopCallbacksRef.current.computeNearbyPromptPx(curFoot.x, curFoot.y, exp);
          if (nextPrompt !== lastPromptRef.current) {
            lastPromptRef.current = nextPrompt;
            juubanLoopCallbacksRef.current.updateExploration({ nearbyPrompt: nextPrompt, tokyoNpcState: nextNpcState });
          } else {
            juubanLoopCallbacksRef.current.updateExploration({ tokyoNpcState: nextNpcState });
          }
        }
      }

      // Cena 2D: patrulha dos monstros sombrios & toque para batalha rápida
      if (exp.scene === '2d_praca') {
        const mobs = plazaMonstersRef.current;
        for (let i = 0; i < mobs.length; i++) {
          const m = mobs[i];
          if (m.defeated || m.waypoints.length === 0) continue;
          const wp = m.waypoints[m.waypointIdx % m.waypoints.length];
          const dx = wp.x - m.x;
          const dy = wp.y - m.y;
          const dist = Math.hypot(dx, dy);
          const speed = 52;
          if (dist <= 6) {
            m.waypointIdx = (m.waypointIdx + 1) % m.waypoints.length;
          } else {
            const step = Math.min(dist, speed * dt);
            m.x += (dx / dist) * step;
            m.y += (dy / dist) * step;
            if (Math.abs(dy) > Math.abs(dx) * 1.15) m.dir = dy < 0 ? 'up' : 'down';
            else m.dir = dx < 0 ? 'left' : 'right';
          }
          m.animPhase += dt;
          if (Math.hypot(curFoot.x - m.x, curFoot.y - m.y) < PLAZA_2D_COORDS.monsterTouchRadius) {
            juubanLoopCallbacksRef.current.startPlazaQuickBattle(m.id);
            rafId = requestAnimationFrame(tick);
            return;
          }
        }
        if (renderStateRef.current.exploration) {
          renderStateRef.current.exploration.plazaMonsters = mobs;
        }
      }

      // Cena 2E, Cap. 3 (Escola Juuban) e Centro de Tóquio: estudantes/pedestres caminhando suavemente
      if (
        exp.scene === '2e_escola' ||
        exp.scene === '3b_hall' ||
        exp.scene === '3b_corredor_1f' ||
        exp.scene === '3b_corredor_2f' ||
        exp.scene === '3c_patio' ||
        exp.scene === '5a_centro'
      ) {
        const defs =
          exp.scene === '2e_escola'
            ? SCHOOL_2E_STUDENT_DEFS
            : exp.scene === '5a_centro'
            ? CENTRO_5A_NPC_DEFS
            : exp.scene === '3b_hall'
            ? SCHOOL_CH3_STUDENT_DEFS.hall
            : exp.scene === '3c_patio'
            ? SCHOOL_CH3_STUDENT_DEFS.courtyard
            : SCHOOL_CH3_STUDENT_DEFS.corridor;
        const students = schoolStudentsRef.current;
        for (let i = 0; i < students.length; i++) {
          const s = students[i];
          const def = defs[i];
          if (!def) continue;
          const wp = def.waypoints[s.waypointIdx % def.waypoints.length];
          const dx = wp.x - s.x;
          const dy = wp.y - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 8) {
            if (exp.scene === '2e_escola') {
              if (s.waypointIdx >= def.waypoints.length - 1) {
                s.x = def.waypoints[0].x;
                s.y = def.waypoints[0].y;
                s.waypointIdx = 1;
              } else {
                s.waypointIdx += 1;
              }
            } else {
              s.waypointIdx = (s.waypointIdx + 1) % def.waypoints.length;
            }
          } else {
            const step = Math.min(dist, s.speedPxPerSec * dt);
            s.x += (dx / dist) * step;
            s.y += (dy / dist) * step;
            if (Math.abs(dy) > Math.abs(dx) * 1.15) s.dir = dy < 0 ? 'up' : 'down';
            else s.dir = dx < 0 ? 'left' : 'right';
          }
          s.animPhase += dt;
        }
        if (renderStateRef.current.exploration) {
          renderStateRef.current.exploration.schoolStudents = students;
        }
      }

      // Only static props/furniture/desks block the leader — passive/walking NPCs and followers never trap the player
      const solidNpcBoxes =
        exp.scene === '2a_tokyo' && exp.scene2CMode
          ? getTokyo2CSolidBoxes(null)
          : exp.scene === '2e_escola'
          ? getTokyoPropSolidBoxes('2e_escola')
          : exp.scene === '5a_centro'
          ? getTokyoPropSolidBoxes('5a_centro')
          : exp.scene === '3a_sala'
          ? getClassroom3ASolidBoxes()
          : [];

      let vx = 0;
      let vy = 0;
      let maxStepLen = Infinity;
      const held = heldDirsRef.current;
      let activeGoal = walkGoalRef.current;

      const walkSpeedPx = EXPLORATION_WALK_SPEED_PX;

      if (held.size > 0) {
        walkGoalRef.current = null;
        activeGoal = null;
        let ix = 0;
        let iy = 0;
        if (held.has('left')) ix -= 1;
        if (held.has('right')) ix += 1;
        if (held.has('up')) iy -= 1;
        if (held.has('down')) iy += 1;
        const mag = Math.hypot(ix, iy);
        if (mag > 0) {
          vx = (ix / mag) * walkSpeedPx;
          vy = (iy / mag) * walkSpeedPx;
        }
      } else if (activeGoal) {
        while (activeGoal.waypointIndex < activeGoal.waypoints.length) {
          const wpPx = activeGoal.waypoints[activeGoal.waypointIndex];
          const diffX = wpPx.x - curFoot.x;
          const diffY = wpPx.y - curFoot.y;
          const dist = Math.hypot(diffX, diffY);
          if (dist < WALK_ARRIVAL_EPSILON_PX) {
            activeGoal.waypointIndex += 1;
            continue;
          }
          vx = (diffX / dist) * walkSpeedPx;
          vy = (diffY / dist) * walkSpeedPx;
          maxStepLen = dist;
          break;
        }

        if (activeGoal.waypointIndex >= activeGoal.waypoints.length) {
          const finishedGoal = activeGoal;
          walkGoalRef.current = null;
          activeGoal = null;
          syncLiveBunnyUnit(bp.x, bp.y, bp.dir, 'idle');
          const nextPrompt = juubanLoopCallbacksRef.current.computeNearbyPromptPx(curFoot.x, curFoot.y, exp);
          if (nextPrompt !== lastPromptRef.current) {
            lastPromptRef.current = nextPrompt;
            juubanLoopCallbacksRef.current.updateExploration({ nearbyPrompt: nextPrompt });
          }
          if (finishedGoal.postWalkAction) {
            if (
              finishedGoal.postWalkAction === 'mom_block' &&
              now < momBlockCooldownUntilRef.current
            ) {
              // Ignora disparo imediato durante cooldown da mãe
            } else {
              juubanLoopCallbacksRef.current.triggerExplorationInteractionAt(finishedGoal.postWalkAction);
            }
          }
          rafId = requestAnimationFrame(tick);
          return;
        }
      }

      if (vx !== 0 || vy !== 0) {
        let dx = vx * dt;
        let dy = vy * dt;
        const stepLen = Math.hypot(dx, dy);
        if (stepLen > maxStepLen) {
          const scale = maxStepLen / stepLen;
          dx *= scale;
          dy *= scale;
        }

        const dir = getDirectionFromVector(dx, dy, bp.dir);
        const resolved = resolveAxisSeparatedMove25D(
          curFoot.x,
          curFoot.y,
          dx,
          dy,
          hitbox,
          sceneCfg,
          solidNpcBoxes
        );

        const moved = Math.hypot(resolved.x - curFoot.x, resolved.y - curFoot.y);
        const nextUnit = footPxToUnit(resolved.x, resolved.y);

        // Para suavemente se encostar num obstáculo ao usar toque para andar (sem tremedeira)
        if (activeGoal) {
          if (moved < 0.45 && stepLen > 0.45) {
            activeGoal.stuckTimer += dt;
            if (activeGoal.stuckTimer >= 0.12) {
              walkGoalRef.current = null;
              syncLiveBunnyUnit(nextUnit.x, nextUnit.y, dir, 'idle');
              if (
                exp.scene === '1b_terreo' &&
                exp.momBlockingKitchen &&
                activeGoal.enteringKitchenAfterBlock &&
                now >= momBlockCooldownUntilRef.current
              ) {
                juubanLoopCallbacksRef.current.triggerExplorationInteractionAt('mom_block');
              }
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else {
            activeGoal.stuckTimer = 0;
          }
        }

        const isMovingAnim = moved > 0.15;
        syncLiveBunnyUnit(
          nextUnit.x,
          nextUnit.y,
          dir,
          isMovingAnim ? 'walk' : 'idle',
          isMovingAnim ? dt * 0.25 : 0,
          dt
        );

        // Gatilho automático da escada na Cena 1A
        if (
          exp.scene === '1a_quarto' &&
          pointInRect(resolved.x, resolved.y, HOUSE_1A_COORDS.stairExitZone)
        ) {
          if (exp.bunnyOutfit !== 'uniform') {
            if (now >= stairWarningCooldownUntilRef.current) {
              juubanLoopCallbacksRef.current.triggerExplorationInteractionAt('stair');
            }
          } else {
            heldDirsRef.current.clear();
            walkGoalRef.current = null;
            juubanLoopCallbacksRef.current.startChapter1Scene1B();
          }
          rafId = requestAnimationFrame(tick);
          return;
        }

        if (exp.scene === '1b_terreo') {
          if (HOUSE_1B_COORDS.kitchenInsideCheck(resolved.x, resolved.y)) {
            bunnyInKitchenRef.current = true;
          }

          if (
            exp.toastPickedUp &&
            !exp.momBlockingKitchen &&
            bunnyInKitchenRef.current &&
            HOUSE_1B_COORDS.kitchenDoorExitCheck(resolved.x, resolved.y)
          ) {
            bunnyInKitchenRef.current = false;
            juubanLoopCallbacksRef.current.moveIkukoToBlockKitchen(activeRunIdRef.current);
          }

          if (
            exp.momBlockingKitchen &&
            now >= momBlockCooldownUntilRef.current &&
            pointInRect(resolved.x, resolved.y, HOUSE_1B_COORDS.kitchenBlockTriggerRect) &&
            (vy < -1 || vx > 1 || Boolean(activeGoal?.enteringKitchenAfterBlock))
          ) {
            juubanLoopCallbacksRef.current.triggerExplorationInteractionAt('mom_block');
            rafId = requestAnimationFrame(tick);
            return;
          }

          if (pointInRect(resolved.x, resolved.y, HOUSE_1B_COORDS.genkanExitZone)) {
            juubanLoopCallbacksRef.current.finishChapter1Part1();
            rafId = requestAnimationFrame(tick);
            return;
          }
        }

        if (exp.scene === '2a_tokyo' && exp.scene2CMode) {
          if (pointInRect(resolved.x, resolved.y, TOKYO_2C_EXITS.homeBlocked)) {
            juubanLoopCallbacksRef.current.triggerExplorationInteractionAt('home_blocked');
            rafId = requestAnimationFrame(tick);
            return;
          }
          const inPlazaExit = pointInRect(resolved.x, resolved.y, TOKYO_2C_EXITS.plazaRight);
          const guardRes = updateExitTriggerGuard(
            plazaExitGuardRef.current,
            inPlazaExit,
            performance.now()
          );
          plazaExitGuardRef.current = guardRes.guard;
          if (guardRes.canTrigger) {
            heldDirsRef.current.clear();
            walkGoalRef.current = null;
            juubanLoopCallbacksRef.current.startChapter1Scene2D();
            rafId = requestAnimationFrame(tick);
            return;
          }
          if (pointInRect(resolved.x, resolved.y, TOKYO_2C_EXITS.schoolBridge)) {
            heldDirsRef.current.clear();
            walkGoalRef.current = null;
            juubanLoopCallbacksRef.current.startChapter1Scene2E();
            rafId = requestAnimationFrame(tick);
            return;
          }
          if (
            now >= crownTransitionCooldownUntilRef.current &&
            pointInRect(resolved.x, resolved.y, TOKYO_2C_EXITS.southCenter)
          ) {
            heldDirsRef.current.clear();
            walkGoalRef.current = null;
            if (!canEnterCrownArcade({ rooftopCompleted: ch3PostRooftopActiveRef.current })) {
              crownTransitionCooldownUntilRef.current = now + 1800;
              juubanLoopCallbacksRef.current.showExplorationToast(
                'Luna: Primeiro vamos para a Escola Juuban pela ponte ao norte!',
                2400
              );
              rafId = requestAnimationFrame(tick);
              return;
            }
            startCrownArcSceneRef.current('5a_centro', CENTRO_5A_TRIGGERS.fromTokyoSpawn);
            rafId = requestAnimationFrame(tick);
            return;
          }
        }

        if (
          exp.scene === '2d_praca' &&
          pointInRect(resolved.x, resolved.y, PLAZA_2D_COORDS.returnExitTo2C)
        ) {
          heldDirsRef.current.clear();
          walkGoalRef.current = null;
          juubanLoopCallbacksRef.current.startChapter1Scene2CFromReturn(TOKYO_2C_EXITS.plazaRight.returnPos);
          rafId = requestAnimationFrame(tick);
          return;
        }

        if (
          exp.scene === '2e_escola' &&
          (resolved.y >= SCHOOL_2E_COORDS.noReturnY || resolved.x <= SCHOOL_2E_COORDS.noReturnX)
        ) {
          if (ch3PostRooftopActiveRef.current) {
            heldDirsRef.current.clear();
            walkGoalRef.current = null;
            crownTransitionCooldownUntilRef.current = now + 700;
            juubanLoopCallbacksRef.current.startChapter1Scene2CFromReturn({ x: 390, y: 412 });
            rafId = requestAnimationFrame(tick);
            return;
          }
          const clampFoot = {
            x: Math.max(SCHOOL_2E_COORDS.noReturnX + 26, resolved.x),
            y: Math.min(SCHOOL_2E_COORDS.noReturnY - 22, resolved.y),
          };
          const clampUnit = footPxToUnit(clampFoot.x, clampFoot.y);
          syncLiveBunnyUnit(clampUnit.x, clampUnit.y, 'up', 'idle');
          walkGoalRef.current = null;
          heldDirsRef.current.clear();
          if (now >= noReturnCooldownUntilRef.current) {
            noReturnCooldownUntilRef.current = now + 2200;
            juubanLoopCallbacksRef.current.showExplorationToast(
              'Luna: A porta da Escola Juuban está logo à frente! Vamos entrar.',
              2400
            );
          }
        }

        if (
          exp.scene === '2e_escola' &&
          now >= ch3TransitionCooldownUntilRef.current &&
          Math.hypot(resolved.x - SCHOOL_2E_COORDS.doorPos.x, resolved.y - SCHOOL_2E_COORDS.doorPos.y) < 52
        ) {
          walkGoalRef.current = null;
          heldDirsRef.current.clear();
          const schoolDest = resolveSchoolGateDestination({
            juubanTeacherCutsceneDone: juubanTeacherCutsceneDoneRef.current,
            classroomCompleted: ch3ClassroomCompletedRef.current,
            courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
            darkPortalActive: ch3DarkPortalActiveRef.current,
            rooftopCompleted: ch3PostRooftopActiveRef.current,
            postRooftopActive: ch3PostRooftopActiveRef.current,
            crownMamoruMet: crownMamoruMetRef.current,
            crownSecretDoorOpen: crownSecretDoorOpenRef.current,
            baseScanned: baseScannedRef.current,
          });
          if (schoolDest === '3b_hall') {
            startChapter3SchoolSceneRef.current('3b_hall', { x: 225, y: 582 });
          } else {
            juubanLoopCallbacksRef.current.startChapter1Scene3A();
          }
          rafId = requestAnimationFrame(tick);
          return;
        }

        if (exp.scene === '3a_sala') {
          const roomId = exp.classroomRoomId ?? activeClassroomRoomIdRef.current;
          const isReusable = roomId !== '3a_principal';
          if (
            (isReusable || ch3ClassroomCompletedRef.current) &&
            now >= ch3TransitionCooldownUntilRef.current &&
            pointInRect(resolved.x, resolved.y, CLASSROOM_REUSABLE_EXIT_DOOR)
          ) {
            if (!isReusable && ch3ClassroomCompletedRef.current) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              ch3TransitionCooldownUntilRef.current = now + 700;
              startChapter2Scene4ARef.current();
              rafId = requestAnimationFrame(tick);
              return;
            }
            const roomDef = CLASSROOM_ROOMS[roomId];
            if (roomDef?.returnScene && roomDef.returnSide) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              ch3TransitionCooldownUntilRef.current = now + 700;
              const returnSpawn =
                roomDef.returnSide === 'left'
                  ? SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor.spawn
                  : SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor.spawn;
              startChapter3SchoolSceneRef.current(roomDef.returnScene, returnSpawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
          }
          if (!isReusable) {
            const nextNearby = pickClassroom3ANpcByDistance([
              {
                id: 'haruna',
                dist: Math.hypot(resolved.x - CLASSROOM_3A_NPCS.haruna.x, resolved.y - CLASSROOM_3A_NPCS.haruna.y),
                radius: CLASSROOM_3A_NPCS.haruna.interactRadius,
              },
              {
                id: 'naru',
                dist: Math.hypot(resolved.x - CLASSROOM_3A_NPCS.naru.x, resolved.y - CLASSROOM_3A_NPCS.naru.y),
                radius: CLASSROOM_3A_NPCS.naru.interactRadius,
              },
              {
                id: 'umino',
                dist: Math.hypot(resolved.x - CLASSROOM_3A_NPCS.umino.x, resolved.y - CLASSROOM_3A_NPCS.umino.y),
                radius: CLASSROOM_3A_NPCS.umino.interactRadius,
              },
              {
                id: 'stella',
                dist: Math.hypot(resolved.x - CLASSROOM_3A_NPCS.stella.x, resolved.y - CLASSROOM_3A_NPCS.stella.y),
                radius: CLASSROOM_3A_NPCS.stella.interactRadius,
              },
            ]);
            if (nextNearby !== nearbyClassroomNpcRef.current) {
              nearbyClassroomNpcRef.current = nextNearby;
              juubanLoopCallbacksRef.current.updateExploration({ nearbyClassroomNpcId: nextNearby });
            }
          } else if (nearbyClassroomNpcRef.current !== null) {
            nearbyClassroomNpcRef.current = null;
            juubanLoopCallbacksRef.current.updateExploration({ nearbyClassroomNpcId: null });
          }
        }

        // Transições automáticas ao caminhar pelas portas/escadas do Capítulo 3 (Escola Juuban)
        if (now >= ch3TransitionCooldownUntilRef.current) {
          if (exp.scene === '3b_hall') {
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.hall.courtyardDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3c_patio', SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.hall.stairsUp1F)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3b_corredor_1f', SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.hall.frontExit)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              ch3TransitionCooldownUntilRef.current = now + 700;
              crownTransitionCooldownUntilRef.current = now + 700;
              juubanLoopCallbacksRef.current.startChapter1Scene2CFromReturn({ x: 390, y: 412 });
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else if (exp.scene === '3b_corredor_1f') {
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.stairsDown)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3b_hall', SCHOOL_CH3_TRIGGERS.hall.stairsUp1F.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.stairsUp)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3b_corredor_2f', SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startReusableClassroomSceneRef.current(getCorridorDoorRoomId('3b_corredor_1f', 'left'));
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startReusableClassroomSceneRef.current(getCorridorDoorRoomId('3b_corredor_1f', 'right'));
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else if (exp.scene === '3b_corredor_2f') {
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.stairsDown)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3b_corredor_1f', SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.stairsUp)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3d_telhado', SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startReusableClassroomSceneRef.current(getCorridorDoorRoomId('3b_corredor_2f', 'left'));
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startReusableClassroomSceneRef.current(getCorridorDoorRoomId('3b_corredor_2f', 'right'));
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else if (exp.scene === '3c_patio') {
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.courtyard.hallDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3b_hall', SCHOOL_CH3_TRIGGERS.hall.courtyardDoor.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else if (exp.scene === '3d_telhado') {
            if (pointInRect(resolved.x, resolved.y, SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3SchoolSceneRef.current('3b_corredor_2f', SCHOOL_CH3_TRIGGERS.corridor.stairsUp.spawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (
              shouldTriggerRooftopBattle({
                classroomCompleted: ch3ClassroomCompletedRef.current,
                courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
                darkPortalActive: ch3DarkPortalActiveRef.current,
                rooftopCompleted: ch3PostRooftopActiveRef.current,
              }) &&
              Math.hypot(
                resolved.x - SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos.x,
                resolved.y - SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos.y
              ) < 115
            ) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startChapter3RooftopBattleRef.current();
              rafId = requestAnimationFrame(tick);
              return;
            }
          }
        }

        // Transições livres e gatilhos do Centro Comercial, Salão Crown e Base Secreta
        if (now >= crownTransitionCooldownUntilRef.current) {
          if (exp.scene === '5a_centro') {
            if (pointInRect(resolved.x, resolved.y, CENTRO_5A_TRIGGERS.toTokyoExit)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              crownTransitionCooldownUntilRef.current = now + 700;
              juubanLoopCallbacksRef.current.startChapter1Scene2CFromReturn(TOKYO_2C_EXITS.southCenter.returnPos);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (pointInRect(resolved.x, resolved.y, CENTRO_5A_TRIGGERS.crownDoor)) {
              if (!canEnterCrownArcade({ rooftopCompleted: ch3PostRooftopActiveRef.current })) {
                const safeFoot = { x: resolved.x, y: CENTRO_5A_TRIGGERS.crownDoor.maxY + 18 };
                const safeUnit = footPxToUnit(safeFoot.x, safeFoot.y);
                syncLiveBunnyUnit(safeUnit.x, safeUnit.y, 'down', 'idle');
                walkGoalRef.current = null;
                heldDirsRef.current.clear();
                if (now >= crownLockedCooldownUntilRef.current) {
                  juubanLoopCallbacksRef.current.triggerExplorationInteractionAt('centro_to_crown');
                }
                rafId = requestAnimationFrame(tick);
                return;
              }
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startCrownArcSceneRef.current('5b_crown', CROWN_5B_TRIGGERS.fromCentroSpawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else if (exp.scene === '5b_crown') {
            if (pointInRect(resolved.x, resolved.y, CROWN_5B_TRIGGERS.toCentroExit)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startCrownArcSceneRef.current('5a_centro', CENTRO_5A_TRIGGERS.fromCrownSpawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (
              !crownMamoruMetRef.current &&
              pointInRect(resolved.x, resolved.y, CROWN_5B_TRIGGERS.mamoruTriggerZone)
            ) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              runCrownMamoruCutsceneRef.current();
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (
              crownSecretDoorOpenRef.current &&
              pointInRect(resolved.x, resolved.y, CROWN_5B_TRIGGERS.secretDoor)
            ) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              startCrownArcSceneRef.current('5c_base', BASE_5C_TRIGGERS.fromCrownSpawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
          } else if (exp.scene === '5c_base') {
            if (pointInRect(resolved.x, resolved.y, BASE_5C_TRIGGERS.toCrownExit)) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              if (baseScannedRef.current) {
                setShowCh4Scene1(true);
                rafId = requestAnimationFrame(tick);
                return;
              }
              startCrownArcSceneRef.current('5b_crown', CROWN_5B_TRIGGERS.fromBaseSpawn);
              rafId = requestAnimationFrame(tick);
              return;
            }
            if (
              !baseScannedRef.current &&
              pointInRect(resolved.x, resolved.y, BASE_5C_TRIGGERS.terminalZone)
            ) {
              walkGoalRef.current = null;
              heldDirsRef.current.clear();
              runBaseScanCutsceneRef.current();
              rafId = requestAnimationFrame(tick);
              return;
            }
          }
        }

        const nextPrompt = juubanLoopCallbacksRef.current.computeNearbyPromptPx(resolved.x, resolved.y, exp);
        if (nextPrompt !== lastPromptRef.current) {
          lastPromptRef.current = nextPrompt;
          juubanLoopCallbacksRef.current.updateExploration({ nearbyPrompt: nextPrompt });
        }
      } else if (bp.animState !== 'idle') {
        syncLiveBunnyUnit(bp.x, bp.y, bp.dir, 'idle');
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [battlePhase, screenState]);

  const startBattleDirect = useCallback(
    (
      initialUnits?: Unit[],
      resumeTurn = 1,
      resumeMetrics?: BattleMetrics,
      preservePrologueMode = false,
      preserveTokyoMode = false,
      preservePlazaMode = false,
      preserveZenithMode = false,
      preserveRooftopMode = false
    ) => {
      clearChapterBanner();
      activeRunIdRef.current += 1;
      clearEnemyPhaseTimer();
      explorationMovingRef.current = false;
      setExplorationDialogue(null);
      updateExploration(INACTIVE_EXPLORATION);
      setPrologueBattleMode(preservePrologueMode);
      setShowPrologueTutorial(false);
      setTokyoBattleMode(preserveTokyoMode);
      setPlazaBattleMode(preservePlazaMode);
      setZenithBattleMode(preserveZenithMode);
      setRooftopBattleMode(preserveRooftopMode);
      setScene2BVictory(false);
      const activeMap = preserveRooftopMode
        ? JUUBAN_TELHADO_MAP
        : preserveZenithMode
        ? ZENITH_BATTLE_MAP
        : preservePlazaMode
        ? PLAZA_BATTLE_MAP
        : preserveTokyoMode
        ? TOKYO_BATTLE_MAP
        : GOLDEN_HALL_MAP;
      const rawAlliesAndEnemies = initialUnits ?? [
        createGalaxiaUnit(),
        ...createPrologueBattleEnemies(),
      ];
      // Garante que unidades de Zênite/Telhado carregadas de saves estejam em casas inteiras clicáveis
      const alliesAndEnemies = preserveZenithMode || preserveRooftopMode
        ? rawAlliesAndEnemies.map((u) => {
            const gx = Math.max(0, Math.min(activeMap.cols - 1, Math.round(u.x)));
            const gy = Math.max(0, Math.min(activeMap.rows - 1, Math.round(u.y)));
            return u.x === gx && u.y === gy && u.renderX === gx && u.renderY === gy
              ? u
              : { ...u, x: gx, y: gy, renderX: gx, renderY: gy };
          })
        : rawAlliesAndEnemies;
      const nextVisuals: PrologueVisualState = preservePrologueMode
        ? {
            ...DEFAULT_PROLOGUE_VISUALS,
            cracksVisible: true,
            sphereMode: 'elevated_chaos',
          }
        : { ...DEFAULT_PROLOGUE_VISUALS };
      prologueVisualsRef.current = nextVisuals;
      renderStateRef.current.prologueVisuals = nextVisuals;
      renderStateRef.current.map = activeMap;
      setFinalWhiteFade(false);
      setUnits(alliesAndEnemies);
      unitsRef.current = alliesAndEnemies;
      setTurnNumber(resumeTurn);
      const initMetrics: BattleMetrics = resumeMetrics
        ? { ...resumeMetrics, coinsEarned: resumeMetrics.coinsEarned ?? 0 }
        : {
            turns: resumeTurn,
            damageDealt: 0,
            skillsCast: 0,
            enemiesDefeated: 0,
            coinsEarned: 0,
          };
      setMetrics(initMetrics);
      const firstAlly = alliesAndEnemies.find((u) => u.faction === 'ally') ?? null;
      setSelectedUnitId(firstAlly?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setBattleOutcome('victory');
      updateBattlePhase('player');
      setScreenState('playing');
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        firstAlly,
        preserveRooftopMode || preserveZenithMode || preserveTokyoMode || preservePlazaMode
          ? 1.06
          : 1.28,
        activeMap.id,
        preservePrologueMode
      );
      saveProgress(alliesAndEnemies, resumeTurn, initMetrics, {
        isTokyoBattle: preserveTokyoMode,
        isPlazaBattle: preservePlazaMode,
        isZenithBattle: preserveZenithMode,
        isRooftopBattle: preserveRooftopMode,
      });
      synthAudio.unlock();
      synthAudio.startBgm('battle');
    },
    [
      clearEnemyPhaseTimer,
      saveProgress,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setRooftopBattleMode,
      setTokyoBattleMode,
      setZenithBattleMode,
      updateBattlePhase,
      updateExploration,
    ]
  );

  const startChapter2Scene4A = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    clearChapterBanner();
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    setExplorationDialogue(null);
    setHoveredTile(null);
    setCombatForecast(null);
    setUndoMoveSnapshot(null);
    setCutInData(null);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setShowPrologueTutorial(false);
    setFinalWhiteFade(false);
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(true);
    setScene2BVictory(false);
    activeClassroomNpcRef.current = null;
    nearbyClassroomNpcRef.current = null;
    activeTokyoNpcRef.current = null;
    nearbyTokyoNpcRef.current = null;

    if (battleStartCoinsRef.current === null) {
      battleStartCoinsRef.current = coinsRef.current;
    } else {
      const restored = restoreCoinsAfterRetry(battleStartCoinsRef.current, coinsRef.current);
      coinsRef.current = restored;
      setCoins(restored);
    }

    setTurnNumber(1);
    const initMetrics: BattleMetrics = {
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
      coinsEarned: 0,
    };
    metricsRef.current = initMetrics;
    setMetrics(initMetrics);
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);
    setBattleOutcome('victory');

    // Posições na grade 10×6 de Zênite (Cena 4A)
    const amiSpot = { x: 2, y: 3 };
    const lunaSpot = { x: 1.25, y: 3.35 };
    const tecnaEnterStart = { x: 10.1, y: 1.35 };
    const tecnaSpot = { x: 2.35, y: 1.4 };
    const tecnaBattleSpot = { x: 2, y: 1 };
    const drone1Target = { x: 7, y: 1 };
    const drone2Target = { x: 8, y: 3 };
    const robotTarget = { x: 8, y: 2 };

    const amiUnit: Unit = {
      ...createAmiCivilUnit(amiSpot.x, amiSpot.y),
      renderX: amiSpot.x,
      renderY: amiSpot.y,
      direction: 'right',
      animState: 'idle',
    };
    // Luna surge pela fenda junto com Ami, sem Band-Aid e ainda sem revelar seu nome
    const lunaCleanUnit: Unit = {
      ...createLunaUnit(Math.round(lunaSpot.x), Math.round(lunaSpot.y)),
      name: 'Gatinha',
      templateId: 'luna_clean',
      renderX: lunaSpot.x,
      renderY: lunaSpot.y,
      direction: 'right',
      animState: 'idle',
    };
    const initialUnits: Unit[] = [amiUnit, lunaCleanUnit];
    setUnits(initialUnits);
    unitsRef.current = initialUnits;
    renderStateRef.current.units = initialUnits;
    renderStateRef.current.map = ZENITH_PLATFORM_MAP;
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };

    updateExploration({
      ...INACTIVE_EXPLORATION,
      active: true,
      scene: '4a_zenite',
      stage: 'cutscene',
      transformOverlay: null,
      nearbyPrompt: null,
    });
    updateBattlePhase('chapter2_4a');
    setScreenState('playing');
    synthAudio.unlock();
    synthAudio.setBgmMode('exploration');

    const enterZenithTacticalBattle = () => {
      if (activeRunIdRef.current !== runId) return;
      activeRunIdRef.current = runId + 1;
      dialogueResolverRef.current = null;
      skipCutsceneActionRef.current = null;
      resetCutsceneSpeed();
      clearChapterBanner();
      setExplorationDialogue(null);
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('flash');
      synthAudio.startBgm('battle');

      const mercuryBattleUnit = hydrateFreshHeroFromProgress(
        createSailorMercuryUnit(amiSpot.x, amiSpot.y),
        heroProgressRef.current
      );
      const tecnaBattleUnit = hydrateFreshHeroFromProgress(
        createTecnaWinxUnit(tecnaBattleSpot.x, tecnaBattleSpot.y),
        heroProgressRef.current
      );
      const droneBattle1 = createZenithDroneUnit(1, drone1Target.x, drone1Target.y);
      const droneBattle2 = createZenithDroneUnit(2, drone2Target.x, drone2Target.y);
      const robotBattle = createZenithRobotUnit(1, robotTarget.x, robotTarget.y);

      const battleRoster: Unit[] = [
        mercuryBattleUnit,
        tecnaBattleUnit,
        droneBattle1,
        droneBattle2,
        robotBattle,
      ];
      setUnits(battleRoster);
      unitsRef.current = battleRoster;
      renderStateRef.current.units = battleRoster;
      renderStateRef.current.map = ZENITH_BATTLE_MAP;
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        mercuryBattleUnit,
        1.04,
        ZENITH_BATTLE_MAP.id
      );

      updateExploration({
        ...INACTIVE_EXPLORATION,
        active: false,
      });
      setSelectedUnitId(mercuryBattleUnit.id);
      setActionMode('select');
      setActiveSkill(null);
      updateBattlePhase('player');
      saveProgress(battleRoster, 1, initMetrics, {
        isZenithBattle: true,
        isTokyoBattle: false,
        isPlazaBattle: false,
      });
      synthAudio.playSfx('select');
    };
    skipCutsceneActionRef.current = enterZenithTacticalBattle;

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const patchUnit = (templateId: string, patch: Partial<Unit>) => {
      const next = unitsRef.current.map((u) =>
        u.templateId === templateId ? { ...u, ...patch } : u
      );
      setUnits(next);
      unitsRef.current = next;
      renderStateRef.current.units = next;
    };

    const playMercuryTransformSequence = async (): Promise<boolean> => {
      // Animação sequencial de 9 quadros (3×3) da Sailor Mercury com bolhas cristalinas e spotlight azul-ciano
      const centerPx = { x: 640, y: 545 };
      renderStateRef.current.cameraTarget = {
        x: 640,
        y: 385,
        zoom: 1.12,
      };
      const frames: Array<{
        frameIndex: number;
        duration: number;
        hasWave: boolean;
      }> = [
        { frameIndex: 0, duration: 360, hasWave: true },
        { frameIndex: 1, duration: 340, hasWave: false },
        { frameIndex: 2, duration: 360, hasWave: false },
        { frameIndex: 3, duration: 380, hasWave: true },
        { frameIndex: 4, duration: 340, hasWave: false },
        { frameIndex: 5, duration: 360, hasWave: false },
        { frameIndex: 6, duration: 400, hasWave: true },
        { frameIndex: 7, duration: 420, hasWave: false },
        { frameIndex: 8, duration: 760, hasWave: true },
      ];

      for (const step of frames) {
        if (activeRunIdRef.current !== runId) return false;
        if (step.frameIndex === 0) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('flash');
          renderStateRef.current.shakeTrauma = 0.22;
        } else if (step.frameIndex === 3) {
          synthAudio.playSfx('cutin');
          emitBurst(4.5, 2.2, '#38BDF8', 24);
          renderStateRef.current.shakeTrauma = 0.28;
        } else if (step.frameIndex === 6) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('heal');
          emitBurst(4.5, 2.2, '#BAE6FD', 22);
          renderStateRef.current.shakeTrauma = 0.3;
        } else if (step.frameIndex === 8) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('flash');
          renderStateRef.current.shakeTrauma = 0.42;
          emitBurst(4.5, 2.2, '#FFFFFF', 28);
          emitBurst(4.5, 2.2, '#38BDF8', 26);
        }

        const ok = await animateDeltaTime(
          step.duration,
          (t) => {
            updateExploration({
              transformOverlay: {
                active: true,
                targetTemplateId: 'ami_civil',
                sheetId: 'sailor_mercury_transform',
                vfxId: null,
                frameIndex: step.frameIndex,
                totalFrames: 9,
                vfxIndex: 2,
                vfxScale: 1 + 0.14 * Math.sin(t * Math.PI),
                vfxRotation: t * Math.PI * 0.8,
                vfxAlpha: 0.72,
                x: centerPx.x,
                y: centerPx.y,
                scale: 1.54,
                glowColor: '#38BDF8',
                vignetteColor: '#0C4A6E',
                shockwaveProgress: step.hasWave ? t : 0,
              },
            });
          },
          () => activeRunIdRef.current !== runId
        );
        if (!ok) return false;
      }
      return true;
    };

    void (async () => {
      // 1. Banner cinematográfico do Capítulo 2
      await mostrarBannerCapitulo(
        '1ª TEMPORADA',
        'CAPÍTULO 2',
        'Lógica e Cristal: O Encontro em Zênite!'
      );
      if (activeRunIdRef.current !== runId) return;

      // 2. Ami e Luna (sem Band-Aid) surgem juntas pela fenda luminosa azul
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('flash');
      emitBurst(amiSpot.x, amiSpot.y, '#38BDF8', 22);
      emitBurst(lunaSpot.x, lunaSpot.y, '#BAE6FD', 14);
      patchUnit('ami_civil', { animState: 'surprised' });
      patchUnit('luna_clean', { animState: 'surprised' });
      await sleep(420);
      if (activeRunIdRef.current !== runId) return;

      const l1 = await showLine({
        speakerId: 'ami_civil',
        speakerName: 'Ami Mizuno',
        speakerTitle: 'Estudante · Tóquio',
        portraitMood: 'damage',
        text: 'Onde eu vim parar?! A luz azul engoliu a calçada perto do curso preparatório… Isso não se parece com nenhum lugar da Terra!',
      });
      if (!l1) return;

      // Ami analisa o ambiente no minicomputador (Topo-Dir HD 2x2: Analisando)
      patchUnit('luna_clean', { animState: 'idle' });
      patchUnit('ami_civil', { animState: 'talk' });
      const l2 = await showLine({
        speakerId: 'ami_civil',
        speakerName: 'Ami Mizuno',
        speakerTitle: 'Analisando no Minicomputador',
        portraitMood: 'battle',
        text: 'As leituras de energia aqui são completamente fora do padrão… circuitos flutuantes, cristal puro e um campo gravitacional artificial.',
      });
      if (!l2) return;

      // Ami se agacha para cuidar da gatinha (Luna ainda não fala)
      patchUnit('ami_civil', { animState: 'sit', direction: 'left' });
      const l2b = await showLine({
        speakerId: 'ami_civil',
        speakerName: 'Ami Mizuno',
        speakerTitle: 'Cuidando da Gatinha',
        portraitMood: 'neutral',
        text: 'Ei, pequena… você também atravessou aquela fenda comigo? Que alívio ver que não tem nenhum machucado na sua testa. Fique pertinho de mim.',
      });
      if (!l2b) return;

      patchUnit('luna_clean', { animState: 'perch' });
      const l2c = await showLine({
        speakerId: 'luna_clean',
        speakerName: 'Gatinha',
        speakerTitle: 'Gata Misteriosa',
        portraitMood: 'neutral',
        text: 'Miau…',
      });
      if (!l2c) return;

      // 3. Tecna entra perseguida por 2 Drones Voadores e 1 Robô Guarda Pesado!
      patchUnit('ami_civil', { animState: 'surprised', direction: 'right' });
      patchUnit('luna_clean', { animState: 'surprised', direction: 'right' });
      synthAudio.startBgm('battle');
      synthAudio.playSfx('cutin');
      renderStateRef.current.shakeTrauma = 0.44;

      const tecnaUnit: Unit = {
        ...createTecnaWinxUnit(tecnaSpot.x, tecnaSpot.y),
        renderX: tecnaEnterStart.x,
        renderY: tecnaEnterStart.y,
        direction: 'left',
        animState: 'walk',
      };
      const drone1: Unit = {
        ...createZenithDroneUnit(1, drone1Target.x, drone1Target.y),
        renderX: 11.1,
        renderY: drone1Target.y,
        direction: 'left',
        animState: 'walk',
      };
      const drone2: Unit = {
        ...createZenithDroneUnit(2, drone2Target.x, drone2Target.y),
        renderX: 11.6,
        renderY: drone2Target.y,
        direction: 'left',
        animState: 'walk',
      };
      const robot: Unit = {
        ...createZenithRobotUnit(1, robotTarget.x, robotTarget.y),
        renderX: 11.9,
        renderY: robotTarget.y,
        direction: 'left',
        animState: 'walk',
      };

      const withChase = [...unitsRef.current, tecnaUnit, drone1, drone2, robot];
      setUnits(withChase);
      unitsRef.current = withChase;
      renderStateRef.current.units = withChase;

      const chaseEntered = await animateDeltaTime(
        980,
        (t) => {
          const easeTecna = 1 - Math.pow(1 - Math.min(1, t * 1.15), 3);
          const easeEnemy = 1 - Math.pow(1 - t, 3);
          const next = unitsRef.current.map((u) => {
            if (u.id === tecnaUnit.id) {
              return {
                ...u,
                renderX: tecnaEnterStart.x + (tecnaSpot.x - tecnaEnterStart.x) * easeTecna,
                renderY: tecnaEnterStart.y + (tecnaSpot.y - tecnaEnterStart.y) * easeTecna,
                direction: (t < 0.88 ? 'left' : 'right') as Unit['direction'],
                animState: (t < 0.88 ? 'walk' : 'idle') as Unit['animState'],
              };
            }
            if (u.id === drone1.id) {
              return {
                ...u,
                renderX: 11.1 + (drone1Target.x - 11.1) * easeEnemy,
                renderY: drone1Target.y,
                animState: (t < 0.96 ? 'walk' : 'idle') as Unit['animState'],
              };
            }
            if (u.id === drone2.id) {
              return {
                ...u,
                renderX: 11.6 + (drone2Target.x - 11.6) * easeEnemy,
                renderY: drone2Target.y,
                animState: (t < 0.96 ? 'walk' : 'idle') as Unit['animState'],
              };
            }
            if (u.id === robot.id) {
              return {
                ...u,
                renderX: 11.9 + (robotTarget.x - 11.9) * easeEnemy,
                renderY: robotTarget.y,
                animState: (t < 0.96 ? 'walk' : 'idle') as Unit['animState'],
              };
            }
            return u;
          });
          setUnits(next);
          unitsRef.current = next;
          renderStateRef.current.units = next;
        },
        () => activeRunIdRef.current !== runId
      );
      if (!chaseEntered) return;

      emitBurst(tecnaSpot.x, tecnaSpot.y, '#4ADE80', 18);
      patchUnit('ami_civil', { animState: 'angry' });
      const l3 = await showLine({
        speakerId: 'tecna_winx',
        speakerName: 'Tecna',
        speakerTitle: 'Fada da Tecnologia · Zênite',
        portraitMood: 'battle',
        text: 'Cuidado, saiam da linha de fogo! Eu sou Tecna, Fada da Tecnologia de Zênite. Um vírus mágico corrompeu os drones de segurança e o robô guarda!',
      });
      if (!l3) return;

      // 4. Luna fala pela PRIMEIRA vez, revela seu nome e entrega a Caneta de Transformação!
      patchUnit('luna_clean', { name: 'Luna', animState: 'jump' });
      synthAudio.playSfx('select');
      emitBurst(lunaSpot.x, lunaSpot.y, '#38BDF8', 16);
      const l4 = await showLine({
        speakerId: 'luna_clean',
        speakerName: 'Luna',
        speakerTitle: 'Guia Mística',
        portraitMood: 'battle',
        text: 'Ami, não há mais tempo para guardar segredo! Meu nome é Luna — e você é uma das guerreiras escolhidas!',
      });
      if (!l4) return;

      patchUnit('ami_civil', { animState: 'surprised', direction: 'left' });
      const l5 = await showLine({
        speakerId: 'ami_civil',
        speakerName: 'Ami Mizuno',
        speakerTitle: 'Estudante · Tóquio',
        portraitMood: 'damage',
        text: 'A-a gatinha… está falando comigo?!',
      });
      if (!l5) return;

      patchUnit('luna_clean', { animState: 'talk' });
      emitBurst((amiSpot.x + lunaSpot.x) / 2, amiSpot.y, '#7DD3FC', 20);
      synthAudio.playSfx('heal');
      const l6 = await showLine({
        speakerId: 'luna_clean',
        speakerName: 'Luna',
        speakerTitle: 'Guia Mística',
        portraitMood: 'battle',
        text: 'Pegue esta Caneta de Transformação! Erga-a bem alto e grite: Pelo poder de Mercury, Make UP!',
      });
      if (!l6) return;

      patchUnit('ami_civil', { animState: 'cheer', direction: 'right' });
      const l7 = await showLine({
        speakerId: 'ami_civil',
        speakerName: 'Ami Mizuno',
        speakerTitle: 'Caneta de Transformação',
        portraitMood: 'cutin',
        text: 'Entendido! Vou proteger todos aqui… Pelo poder de Mercury, Make UP!',
      });
      if (!l7) return;

      // 5. Animação de transformação de 9 quadros da Ami -> Sailor Mercury
      const transformed = await playMercuryTransformSequence();
      if (!transformed) return;

      const mercuryOnPlatform: Unit = hydrateFreshHeroFromProgress(
        {
          ...createSailorMercuryUnit(amiSpot.x, amiSpot.y),
          renderX: amiSpot.x,
          renderY: amiSpot.y,
          direction: 'right',
        },
        heroProgressRef.current
      );
      const afterMercury = unitsRef.current.map((u) =>
        u.templateId === 'ami_civil' ? mercuryOnPlatform : u
      );
      setUnits(afterMercury);
      unitsRef.current = afterMercury;
      renderStateRef.current.units = afterMercury;
      renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };
      updateExploration({ transformOverlay: null });

      const l8 = await showLine({
        speakerId: 'sailor_mercury',
        speakerName: 'Sailor Mercury',
        speakerTitle: 'Guerreira da Água e Lógica',
        portraitMood: 'battle',
        text: 'Sou a guerreira do amor e da inteligência, Sailor Mercury! Esfrie sua cabeça e reflita sobre seus atos!',
      });
      if (!l8) return;

      const l9 = await showLine({
        speakerId: 'tecna_winx',
        speakerName: 'Tecna',
        speakerTitle: 'Fada da Tecnologia · Zênite',
        portraitMood: 'battle',
        text: 'Cálculos concluídos: juntas temos 98,4% de chance de neutralizar as unidades corrompidas. Vamos começar!',
      });
      if (!l9) return;

      // 7. Clarão branco -> início imediato da Batalha Tática 2.5D em Zênite (10×6)
      await sleep(220);
      if (activeRunIdRef.current !== runId) return;
      enterZenithTacticalBattle();
    })();
  }, [
    clearEnemyPhaseTimer,
    emitBurst,
    resetCutsceneSpeed,
    saveProgress,
    setPlazaBattleMode,
    setPrologueBattleMode,
    setTokyoBattleMode,
    setZenithBattleMode,
    updateBattlePhase,
    updateExploration,
  ]);
  startChapter2Scene4ARef.current = startChapter2Scene4A;

  const startChapter2Scene4B = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    clearChapterBanner();
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    resetCutsceneSpeed();
    zenithInspectedRef.current = new Set();
    setExplorationDialogue(null);
    setHoveredTile(null);
    setCombatForecast(null);
    setUndoMoveSnapshot(null);
    setCutInData(null);
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setScene2BVictory(false);

    const startUnit = footPxToUnit(
      ZENITH_4B_COORDS.startSpot.x,
      ZENITH_4B_COORDS.startSpot.y
    );
    const tecnaUnitPos = footPxToUnit(
      ZENITH_4B_COORDS.tecnaPos.x,
      ZENITH_4B_COORDS.tecnaPos.y
    );
    const lunaUnitPos = footPxToUnit(
      ZENITH_4B_COORDS.lunaPos.x,
      ZENITH_4B_COORDS.lunaPos.y
    );

    const mercuryUnit = hydrateFreshHeroFromProgress(
      {
        ...createSailorMercuryUnit(startUnit.x, startUnit.y),
        renderX: startUnit.x,
        renderY: startUnit.y,
        direction: 'right',
        animState: 'idle',
      },
      heroProgressRef.current
    );
    const tecnaUnit = hydrateFreshHeroFromProgress(
      {
        ...createTecnaWinxUnit(tecnaUnitPos.x, tecnaUnitPos.y),
        renderX: tecnaUnitPos.x,
        renderY: tecnaUnitPos.y,
        direction: 'left',
        animState: 'idle',
      },
      heroProgressRef.current
    );
    const lunaCleanUnit: Unit = {
      ...createLunaUnit(Math.round(lunaUnitPos.x), Math.round(lunaUnitPos.y)),
      name: 'Luna',
      templateId: 'luna_clean',
      renderX: lunaUnitPos.x,
      renderY: lunaUnitPos.y,
      direction: 'right',
      animState: 'idle',
    };

    const amiCivilUnit: Unit = hydrateFreshHeroFromProgress(
      {
        ...createAmiCivilUnit(Math.round(startUnit.x), Math.round(startUnit.y)),
        x: Math.round(startUnit.x),
        y: Math.round(startUnit.y),
        renderX: startUnit.x,
        renderY: startUnit.y,
        direction: 'right',
        animState: 'idle',
      },
      heroProgressRef.current
    );
    const tecnaCivilUnit: Unit = hydrateFreshHeroFromProgress(
      {
        ...createTecnaCivilUnit(Math.round(tecnaUnitPos.x), Math.round(tecnaUnitPos.y)),
        x: Math.round(tecnaUnitPos.x),
        y: Math.round(tecnaUnitPos.y),
        renderX: tecnaUnitPos.x,
        renderY: tecnaUnitPos.y,
        direction: 'left',
        animState: 'idle',
      },
      heroProgressRef.current
    );

    const civilRoster: Unit[] = [amiCivilUnit, tecnaCivilUnit, lunaCleanUnit];
    const startTransformedRoster: Unit[] = [mercuryUnit, tecnaUnit, lunaCleanUnit];
    setUnits(startTransformedRoster);
    unitsRef.current = startTransformedRoster;
    renderStateRef.current.units = startTransformedRoster;
    renderStateRef.current.map = ZENITH_PLATFORM_MAP;
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };
    bunnyPosRef.current = {
      x: startUnit.x,
      y: startUnit.y,
      dir: 'right',
      animState: 'idle',
    };

    updateExploration({
      ...INACTIVE_EXPLORATION,
      active: true,
      scene: '4b_zenite',
      stage: 'cutscene',
      zenithInspectedIds: [],
      nearbyPrompt: null,
      transformOverlay: null,
    });
    updateBattlePhase('chapter2_4b');
    setScreenState('playing');
    synthAudio.unlock();
    synthAudio.setBgmMode('exploration');

    const enterScene4BFreeRoam = () => {
      if (activeRunIdRef.current !== runId) return;
      activeRunIdRef.current = runId + 1;
      dialogueResolverRef.current = null;
      skipCutsceneActionRef.current = null;
      resetCutsceneSpeed();
      setExplorationDialogue(null);

      // Garante formas civis no modo livre e posiciona Ami em startSpot para explorar
      const freeRoamRoster: Unit[] = [
        {
          ...amiCivilUnit,
          x: Math.round(startUnit.x),
          y: Math.round(startUnit.y),
          renderX: startUnit.x,
          renderY: startUnit.y,
          direction: 'right',
          animState: 'idle',
        },
        {
          ...tecnaCivilUnit,
          x: Math.round(tecnaUnitPos.x),
          y: Math.round(tecnaUnitPos.y),
          renderX: tecnaUnitPos.x,
          renderY: tecnaUnitPos.y,
          direction: 'down',
          animState: 'idle',
        },
        {
          ...lunaCleanUnit,
          x: Math.round(lunaUnitPos.x),
          y: Math.round(lunaUnitPos.y),
          renderX: lunaUnitPos.x,
          renderY: lunaUnitPos.y,
          direction: 'right',
          animState: 'idle',
        },
      ];
      setUnits(freeRoamRoster);
      unitsRef.current = freeRoamRoster;
      renderStateRef.current.units = freeRoamRoster;
      bunnyPosRef.current = {
        x: startUnit.x,
        y: startUnit.y,
        dir: 'right',
        animState: 'idle',
      };
      tecna4BForceFollowRef.current = false;
      tecna4BStateRef.current = createInitialTecna4BState(
        ZENITH_4B_COORDS.tecnaPos.x,
        ZENITH_4B_COORDS.tecnaPos.y
      );

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene: '4b_zenite',
        stage: 'free_roam',
        zenithInspectedIds: Array.from(zenithInspectedRef.current),
        nearbyPrompt: computeNearbyPromptPx(
          ZENITH_4B_COORDS.startSpot.x,
          ZENITH_4B_COORDS.startSpot.y,
          { ...prev, active: true, scene: '4b_zenite', stage: 'free_roam' }
        ),
      }));

      // Salvamento automático no localStorage ao concluir a Cena 4B
      saveUnifiedExplorationState('4b_zenite', { x: ZENITH_4B_COORDS.startSpot.x, y: ZENITH_4B_COORDS.startSpot.y }, 'right');

      showExplorationToast(
        'Cena 4B concluída e salva! Explore a Torreta, converse com Tecna ou examine a Fenda.',
        3400
      );
    };
    skipCutsceneActionRef.current = enterScene4BFreeRoam;

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    void (async () => {
      await sleep(360);
      if (activeRunIdRef.current !== runId) return;

      // Destransformação com flash suave azul-água (#38BDF8) e verde-esmeralda (#4ADE80)
      synthAudio.playSfx('flash');
      setWhiteFlashKey((k) => k + 1);
      emitBurst(startUnit.x, startUnit.y, '#38BDF8', 24);
      emitBurst(tecnaUnitPos.x, tecnaUnitPos.y, '#4ADE80', 24);
      await sleep(260);
      if (activeRunIdRef.current !== runId) return;

      setUnits(civilRoster);
      unitsRef.current = civilRoster;
      renderStateRef.current.units = civilRoster;
      await sleep(420);
      if (activeRunIdRef.current !== runId) return;

      // Sequência oficial de 10 diálogos da Cena 4B ("Análise na Plataforma Tecnológica")
      const lines: ExplorationDialogue[] = [
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Análise no PDA · Zênite',
          portraitMood: 'battle',
          text: 'Os drones de segurança voltaram ao modo de espera... Mas o padrão de interferência que os corrompeu não pertence aos servidores de Zênite.',
        },
        {
          speakerId: 'ami_civil',
          speakerName: 'Ami Mizuno',
          speakerTitle: 'Analisando no Minicomputador',
          portraitMood: 'battle',
          text: 'As frequências do meu minicomputador batem exatamente com as suas! Essa assinatura energética veio da mesma fenda espacial por onde caímos.',
        },
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia · Zênite',
          portraitMood: 'neutral',
          text: 'Impressionante. Pouquíssimas pessoas fora de Zênite conseguem ler matrizes quânticas tão rápido. A propósito, eu sou a Tecna, fada da tecnologia. E você é...?',
        },
        {
          speakerId: 'ami_civil',
          speakerName: 'Ami Mizuno',
          speakerTitle: 'Estudante de Tóquio · Terra',
          portraitMood: 'neutral',
          text: 'Meu nome é Ami Mizuno. Eu sou de Tóquio, na Terra... e pelo visto, acabei de despertar como Sailor Mercury.',
        },
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Guia Mística',
          portraitMood: 'neutral',
          text: 'Vocês duas formaram uma dupla extraordinária lá atrás! Mas não podemos baixar a guarda — aquela distorção dimensional separou a Ami da Bunny e da outra garota de cabelos dourados...',
        },
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Choque · Zênite',
          portraitMood: 'damage',
          text: 'Um... um gato preto que fala?! Espere aí — na minha dimensão existem criaturas mágicas, mas um felino analisando fendas interdimensionais desafia qualquer algoritmo lógico!',
        },
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Sério · Atenção',
          portraitMood: 'battle',
          text: "Eu sou a Luna, e depois explico tudo! Agora, o mais importante é que essa 'garota de cabelos dourados' provavelmente é a Stella, uma fada de Solária e amiga da Tecna!",
        },
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Preocupada · Zênite',
          portraitMood: 'damage',
          text: 'A Stella?! Se ela e a sua amiga Bunny foram puxadas por essa mesma ruptura para a Terra, elas podem estar bem no alvo das forças que corromperam estes robôs!',
        },
        {
          speakerId: 'ami_civil',
          speakerName: 'Ami Mizuno',
          speakerTitle: 'Determinada · Caneta de Transformação',
          portraitMood: 'cutin',
          text: 'Não vamos deixá-las sozinhas. Se combinarmos o meu minicomputador com o seu aparelho de Zênite, podemos rastrear o rastro energético da fenda!',
        },
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Determinada · Zênite',
          portraitMood: 'cutin',
          text: 'Cálculo aceito: duas mentes analíticas trabalhando juntas aumentam nossas chances de sucesso para 99,8%! Venham comigo até o Terminal Central de Zênite!',
        },
      ];

      for (const line of lines) {
        const ok = await showLine(line);
        if (!ok) return;
      }

      // Caminhada sincronizada de Tecna (Civil), Ami (Civil) e Luna rumo à saída norte/direita
      const tecnaExit = footPxToUnit(1065, 386);
      const amiExit = footPxToUnit(985, 404);
      const lunaExit = footPxToUnit(915, 420);

      const walked = await animateDeltaTime(
        1850,
        (t) => {
          const ease = t * t * (3 - 2 * t);
          const dir: Direction = t < 0.78 ? 'right' : 'up';
          const nextAmi = {
            ...amiCivilUnit,
            renderX: startUnit.x + (amiExit.x - startUnit.x) * ease,
            renderY: startUnit.y + (amiExit.y - startUnit.y) * ease,
            direction: dir,
            animState: 'walk' as const,
          };
          const nextTecna = {
            ...tecnaCivilUnit,
            renderX: tecnaUnitPos.x + (tecnaExit.x - tecnaUnitPos.x) * ease,
            renderY: tecnaUnitPos.y + (tecnaExit.y - tecnaUnitPos.y) * ease,
            direction: dir,
            animState: 'walk' as const,
          };
          const nextLuna = {
            ...lunaCleanUnit,
            renderX: lunaUnitPos.x + (lunaExit.x - lunaUnitPos.x) * ease,
            renderY: lunaUnitPos.y + (lunaExit.y - lunaUnitPos.y) * ease,
            direction: dir,
            animState: 'walk' as const,
          };
          const frameRoster = [nextAmi, nextTecna, nextLuna];
          unitsRef.current = frameRoster;
          renderStateRef.current.units = frameRoster;
        },
        () => activeRunIdRef.current !== runId
      );
      if (!walked) return;

      await sleep(320);
      if (activeRunIdRef.current !== runId) return;

      enterScene4BFreeRoam();
    })();
  }, [
    clearEnemyPhaseTimer,
    computeNearbyPromptPx,
    emitBurst,
    resetCutsceneSpeed,
    saveUnifiedExplorationState,
    setPlazaBattleMode,
    setPrologueBattleMode,
    setTokyoBattleMode,
    setZenithBattleMode,
    showExplorationToast,
    updateBattlePhase,
    updateExploration,
  ]);
  startChapter2Scene4BRef.current = startChapter2Scene4B;

  const startChapter3SchoolScene = useCallback(
    (
      scene: '3b_hall' | '3b_corredor_1f' | '3b_corredor_2f' | '3c_patio' | '3d_telhado',
      entryOverride?: Vec2,
      options?: { showIntroToast?: boolean }
    ) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      clearEnemyPhaseTimer();
      dialogueResolverRef.current = null;
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);
      setShowLunaLetter(false);
      setCutInData(null);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setPrologueBattleMode(false);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setScene2BVictory(false);
      setFinalWhiteFade(false);
      activeTokyoNpcRef.current = null;
      nearbyTokyoNpcRef.current = null;
      ch3TransitionCooldownUntilRef.current = performance.now() + 650;

      // Ao entrar no Telhado com o pré-requisito narrativo completo e portal ativo,
      // dispara automaticamente a cutscene de confronto, transformações e batalha 10×6.
      if (
        scene === '3d_telhado' &&
        shouldTriggerRooftopBattle({
          classroomCompleted: ch3ClassroomCompletedRef.current,
          courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
          darkPortalActive: ch3DarkPortalActiveRef.current,
          rooftopCompleted: ch3PostRooftopActiveRef.current,
        })
      ) {
        startChapter3RooftopBattleRef.current();
        return;
      }

      const sceneCfg = getScene25DConfig(scene);
      const hb = getFootHitbox25D(scene);
      const defaultEntry: Vec2 =
        scene === '3b_hall'
          ? SCHOOL_CH3_TRIGGERS.hall.startSpot
          : scene === '3c_patio'
          ? SCHOOL_CH3_TRIGGERS.courtyard.hallDoor.spawn
          : scene === '3d_telhado'
          ? SCHOOL_CH3_TRIGGERS.rooftop.stairsDoor.spawn
          : SCHOOL_CH3_TRIGGERS.corridor.stairsDown.spawn;

      const startFoot = findNearestWalkableSpot25D(
        entryOverride ?? defaultEntry,
        hb,
        sceneCfg
      );
      const stellaRaw: Vec2 = { x: startFoot.x + 48, y: startFoot.y + 8 };
      const stellaStartFoot = findNearestWalkableSpot25D(stellaRaw, hb, sceneCfg);
      const bSpot = footPxToUnit(startFoot.x, startFoot.y);
      const sSpot = footPxToUnit(stellaStartFoot.x, stellaStartFoot.y);

      const bunnyUnit: Unit = {
        ...hydrateFreshHeroFromProgress(
          createBunnyCivilUnit(bSpot.x, bSpot.y),
          heroProgressRef.current
        ),
        renderX: bSpot.x,
        renderY: bSpot.y,
        animState: 'idle',
        direction: 'up',
      };
      const stellaUnit: Unit = {
        ...hydrateFreshHeroFromProgress(
          createStellaCivilUnit(sSpot.x, sSpot.y),
          heroProgressRef.current
        ),
        renderX: sSpot.x,
        renderY: sSpot.y,
        animState: 'idle',
        direction: 'up',
      };

      const nextCast: Unit[] = [bunnyUnit, stellaUnit];
      if (
        scene === '3c_patio' &&
        shouldShowCourtyardMakoto({ rooftopCompleted: ch3PostRooftopActiveRef.current })
      ) {
        const mSpot = footPxToUnit(
          SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.x,
          SCHOOL_CH3_TRIGGERS.courtyard.makotoSpot.y
        );
        nextCast.push({
          ...createMakotoCivilUnit(mSpot.x, mSpot.y),
          renderX: mSpot.x,
          renderY: mSpot.y,
          animState: 'idle',
          direction: 'left',
        });
      }

      const studentDefs =
        scene === '3b_hall'
          ? SCHOOL_CH3_STUDENT_DEFS.hall
          : scene === '3c_patio'
          ? SCHOOL_CH3_STUDENT_DEFS.courtyard
          : scene === '3d_telhado'
          ? []
          : SCHOOL_CH3_STUDENT_DEFS.corridor;

      const students: SchoolStudentWalker[] = studentDefs.map((def, idx) => ({
        id: def.id,
        x: def.waypoints[0].x,
        y: def.waypoints[0].y,
        dir: idx % 2 === 0 ? 'right' : 'left',
        animPhase: idx * 0.7,
        waypointIdx: 1 % def.waypoints.length,
        speedPxPerSec: def.speedPxPerSec,
        variant: def.variant,
      }));
      schoolStudentsRef.current = students;

      const activeMap =
        scene === '3b_corredor_1f' || scene === '3b_corredor_2f'
          ? CORREDOR_SUPERIOR_MAP
          : scene === '3c_patio'
          ? PATIO_INTERNO_MAP
          : scene === '3d_telhado'
          ? JUUBAN_TELHADO_MAP
          : HALL_TERREO_MAP;

      const showPortal = shouldShowSchoolDarkPortal({
        classroomCompleted: ch3ClassroomCompletedRef.current,
        courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
        darkPortalActive: ch3DarkPortalActiveRef.current,
        rooftopCompleted: ch3PostRooftopActiveRef.current,
      });
      const darkPortalPos = showPortal
        ? scene === '3b_hall'
          ? SCHOOL_CH3_TRIGGERS.hall.darkPortalPos
          : scene === '3c_patio'
          ? SCHOOL_CH3_TRIGGERS.courtyard.darkPortalPos
          : scene === '3d_telhado'
          ? SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos
          : SCHOOL_CH3_TRIGGERS.corridor.darkPortalPos
        : null;

      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = activeMap;
      renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: 'up', animState: 'idle' };
      followerPosRef.current = { x: sSpot.x, y: sSpot.y, dir: 'up', animState: 'idle' };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [startFoot];
      lastPromptRef.current = null;

      const floorNum: 0 | 1 | 2 =
        scene === '3b_corredor_1f' ? 1 : scene === '3b_corredor_2f' ? 2 : 0;

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene,
        stage: 'free_roam',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: true,
        tokyoNpcState: null,
        plazaMonsters: [],
        schoolStudents: students,
        schoolFloor: floorNum,
        classroomCompleted: ch3ClassroomCompletedRef.current,
        courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
        darkPortalActive: showPortal,
        rooftopCompleted: ch3PostRooftopActiveRef.current,
        postRooftopActive: ch3PostRooftopActiveRef.current,
        darkPortalPos,
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
      }));
      updateBattlePhase('chapter3_school');
      setScreenState('playing');
      synthAudio.setBgmMode(
        ch3DarkPortalActiveRef.current ? 'rooftop_crisis' : 'juuban_school'
      );
      synthAudio.playSfx('select');

      if (options?.showIntroToast !== false) {
        const toastMsg =
          scene === '3b_hall'
            ? 'Hall Térreo da Escola Juuban'
            : scene === '3b_corredor_1f'
            ? 'Corredor do 1º Andar · Escola Juuban'
            : scene === '3b_corredor_2f'
            ? 'Corredor do 2º Andar · Escola Juuban'
            : scene === '3c_patio'
            ? 'Pátio Interno · Escola Juuban'
            : ch3DarkPortalActiveRef.current
            ? 'Telhado da Escola Juuban · Arena 10×6! A energia de Darcy pulsa aqui!'
            : 'Telhado da Escola Juuban · Arena Tática 10×6';
        showExplorationToast(toastMsg, 2600);
      }

      juubanTeacherCutsceneDoneRef.current = true;
      saveUnifiedExplorationState(scene, startFoot, 'up', {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        classroomCompleted: ch3ClassroomCompletedRef.current,
        courtyardBentoDone: ch3CourtyardBentoDoneRef.current,
        darkPortalActive: showPortal,
        rooftopCompleted: ch3PostRooftopActiveRef.current,
        postRooftopActive: ch3PostRooftopActiveRef.current,
        juubanTeacherCutsceneDone: true,
      });
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      setZenithBattleMode,
      showExplorationToast,
      updateBattlePhase,
      updateExploration,
    ]
  );
  startChapter3SchoolSceneRef.current = startChapter3SchoolScene;

  const startReusableClassroomScene = useCallback(
    (roomId: ClassroomRoomId, entryOverride?: Vec2) => {
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      clearEnemyPhaseTimer();
      dialogueResolverRef.current = null;
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      setExplorationDialogue(null);
      setShowLunaLetter(false);
      setCutInData(null);
      setShowShopModal(false);
      setShowInventoryModal(false);
      setPrologueBattleMode(false);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setScene2BVictory(false);
      setFinalWhiteFade(false);
      activeTokyoNpcRef.current = null;
      nearbyTokyoNpcRef.current = null;
      activeClassroomNpcRef.current = null;
      nearbyClassroomNpcRef.current = null;
      activeClassroomRoomIdRef.current = roomId;
      ch3TransitionCooldownUntilRef.current = performance.now() + 650;

      getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL);

      const sceneCfg = getScene25DConfig('3a_sala');
      const hb = getFootHitbox25D('3a_sala');
      const deskBoxes = getClassroom3ASolidBoxes();
      const startFoot = findNearestWalkableSpot25D(
        entryOverride ?? CLASSROOM_REUSABLE_EXIT_DOOR.spawn,
        hb,
        sceneCfg,
        deskBoxes
      );
      const stellaRaw: Vec2 = { x: startFoot.x + 42, y: startFoot.y + 18 };
      const stellaStartFoot = findNearestWalkableSpot25D(stellaRaw, hb, sceneCfg, deskBoxes);
      const bSpot = footPxToUnit(startFoot.x, startFoot.y);
      const sSpot = footPxToUnit(stellaStartFoot.x, stellaStartFoot.y);

      const bunnyUnit: Unit = {
        ...hydrateFreshHeroFromProgress(
          createBunnyCivilUnit(bSpot.x, bSpot.y),
          heroProgressRef.current
        ),
        renderX: bSpot.x,
        renderY: bSpot.y,
        animState: 'idle',
        direction: 'down',
      };
      const stellaUnit: Unit = {
        ...hydrateFreshHeroFromProgress(
          createStellaCivilUnit(sSpot.x, sSpot.y),
          heroProgressRef.current
        ),
        renderX: sSpot.x,
        renderY: sSpot.y,
        animState: 'idle',
        direction: 'down',
      };

      harunaPoseRef.current = 'explaining';
      harunaDefaultPoseRef.current = 'explaining';

      const nextCast = [bunnyUnit, stellaUnit];
      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = CLASSROOM_3A_MAP;
      renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1.0 };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: 'down', animState: 'idle' };
      followerPosRef.current = { x: sSpot.x, y: sSpot.y, dir: 'down', animState: 'idle' };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [startFoot];
      lastPromptRef.current = null;

      const roomDef = CLASSROOM_ROOMS[roomId];
      const floorNum: 0 | 1 | 2 = roomDef.returnScene === '3b_corredor_2f' ? 2 : 1;
      const collectedSnapshot = Array.from(collectedClassroomSnacksRef.current);

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene: '3a_sala',
        stage: 'free_roam',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: true,
        tokyoNpcState: null,
        plazaMonsters: [],
        schoolStudents: [],
        schoolFloor: floorNum,
        harunaPose: 'explaining',
        nearbyClassroomNpcId: null,
        activeClassroomNpcId: null,
        classroomRoomId: roomId,
        collectedClassroomSnacks: collectedSnapshot,
        bunnySeated3A: false,
        stellaSeated3A: false,
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
      }));
      updateBattlePhase('chapter3_school');
      setScreenState('playing');
      synthAudio.setBgmMode(
        ch3DarkPortalActiveRef.current ? 'rooftop_crisis' : 'juuban_school'
      );
      synthAudio.playSfx('select');
      showExplorationToast(roomDef.label, 2400);

      saveUnifiedExplorationState('3a_sala', startFoot, 'down', {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        classroomRoomId: roomId,
        collectedClassroomSnacks: collectedSnapshot,
      });
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setTokyoBattleMode,
      setZenithBattleMode,
      showExplorationToast,
      updateBattlePhase,
      updateExploration,
    ]
  );
  startReusableClassroomSceneRef.current = startReusableClassroomScene;

  const startCrownArcScene = useCallback(
    (
      scene: '5a_centro' | '5b_crown' | '5c_base',
      entryOverride?: Vec2,
      options?: { showIntroToast?: boolean }
    ) => {
      if (
        (scene === '5b_crown' || scene === '5c_base') &&
        !canEnterCrownArcade({ rooftopCompleted: ch3PostRooftopActiveRef.current })
      ) {
        startCrownArcScene('5a_centro', CENTRO_5A_TRIGGERS.fromCrownSpawn);
        return;
      }
      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;
      dialogueResolverRef.current = null;
      clearEnemyPhaseTimer();
      setCutInData(null);
      setHoveredTile(null);
      setTokyoBattleMode(false);
      setPlazaBattleMode(false);
      setZenithBattleMode(false);
      setRooftopBattleMode(false);
      setPrologueBattleMode(false);
      heldDirsRef.current.clear();
      walkGoalRef.current = null;
      if (scene === '5a_centro') {
        vendingUsedThisVisitRef.current.clear();
      }
      pendingTokyoPropIdRef.current = null;
      setExplorationDialogue(null);
      crownTransitionCooldownUntilRef.current = performance.now() + 700;

      const activeMap =
        scene === '5a_centro'
          ? CENTRO_TOQUIO_MAP
          : scene === '5b_crown'
          ? SALAO_CROWN_MAP
          : BASE_SECRETA_MAP;

      const startFoot: Vec2 = entryOverride ?? (
        scene === '5a_centro'
          ? CENTRO_5A_TRIGGERS.fromTokyoSpawn
          : scene === '5b_crown'
          ? CROWN_5B_TRIGGERS.fromCentroSpawn
          : BASE_5C_TRIGGERS.fromCrownSpawn
      );

      const bSpot = footPxToUnit(startFoot.x, startFoot.y);
      const sSpot = footPxToUnit(startFoot.x - 44, startFoot.y + 10);
      const lSpot = footPxToUnit(startFoot.x + 42, startFoot.y + 10);

      const bunnyUnit = hydrateFreshHeroFromProgress(
        createBunnyCivilUnit(bSpot.x, bSpot.y),
        heroProgressRef.current
      );
      bunnyUnit.renderX = bSpot.x;
      bunnyUnit.renderY = bSpot.y;
      bunnyUnit.direction = scene === '5b_crown' ? 'up' : 'down';

      const stellaUnit = hydrateFreshHeroFromProgress(
        createStellaCivilUnit(sSpot.x, sSpot.y),
        heroProgressRef.current
      );
      stellaUnit.renderX = sSpot.x;
      stellaUnit.renderY = sSpot.y;
      stellaUnit.direction = bunnyUnit.direction;

      const lunaSpot = footPxToUnit(startFoot.x + 42, startFoot.y + 10);
      const lunaUnit = createLunaUnit(lunaSpot.x, lunaSpot.y);
      lunaUnit.templateId = 'luna_clean';
      lunaUnit.renderX = lSpot.x;
      lunaUnit.renderY = lSpot.y;
      lunaUnit.direction = bunnyUnit.direction;

      const nextCast: Unit[] = [bunnyUnit, stellaUnit, lunaUnit];

      if (scene === '5b_crown') {
        const mSpot = footPxToUnit(CROWN_5B_TRIGGERS.mamoruPos.x, CROWN_5B_TRIGGERS.mamoruPos.y);
        const mamoru = createMamoruCivilUnit(mSpot.x, mSpot.y);
        mamoru.renderX = mSpot.x;
        mamoru.renderY = mSpot.y;
        mamoru.direction = 'down';
        nextCast.push(mamoru);
      } else if (scene === '5c_base') {
        const tSpot = footPxToUnit(BASE_5C_TRIGGERS.tecnaPos.x, BASE_5C_TRIGGERS.tecnaPos.y);
        const tecna = createTecnaCivilUnit(tSpot.x, tSpot.y);
        tecna.renderX = tSpot.x;
        tecna.renderY = tSpot.y;
        tecna.direction = 'up';
        nextCast.push(tecna);

        const aSpot = footPxToUnit(BASE_5C_TRIGGERS.amiPos.x, BASE_5C_TRIGGERS.amiPos.y);
        const ami = createAmiCivilUnit(aSpot.x, aSpot.y);
        ami.renderX = aSpot.x;
        ami.renderY = aSpot.y;
        ami.direction = 'up';
        nextCast.push(ami);
      }

      const walkers: SchoolStudentWalker[] =
        scene === '5a_centro'
          ? CENTRO_5A_NPC_DEFS.map((d) => ({
              id: d.id,
              variant: d.variant,
              x: d.waypoints[0].x,
              y: d.waypoints[0].y,
              dir: 'right',
              speedPxPerSec: d.speedPxPerSec,
              waypointIdx: 1,
              animPhase: 0,
            }))
          : [];
      schoolStudentsRef.current = walkers;

      setUnits(nextCast);
      unitsRef.current = nextCast;
      renderStateRef.current.units = nextCast;
      renderStateRef.current.map = activeMap;
      renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };

      bunnyPosRef.current = { x: bSpot.x, y: bSpot.y, dir: bunnyUnit.direction, animState: 'idle' };
      followerPosRef.current = { x: sSpot.x, y: sSpot.y, dir: bunnyUnit.direction, animState: 'idle' };
      lunaFollowPosRef.current = { x: lSpot.x, y: lSpot.y, dir: bunnyUnit.direction, animState: 'idle' };
      activeLeaderRef.current = 'bunny';
      leaderTrailRef.current = [startFoot];
      lastPromptRef.current = null;

      updateExploration((prev) => ({
        ...prev,
        active: true,
        scene,
        stage: 'free_roam',
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        scene2CMode: true,
        tokyoNpcState: null,
        plazaMonsters: [],
        schoolStudents: walkers,
        postRooftopActive: ch3PostRooftopActiveRef.current,
        crownMamoruMet: crownMamoruMetRef.current,
        crownSecretDoorOpen: crownSecretDoorOpenRef.current,
        baseScanned: baseScannedRef.current,
        bunnyBlushActive: false,
        darkPortalActive: false,
        darkPortalPos: null,
        heroProgress: heroProgressRef.current,
        nearbyPrompt: null,
        floatingWardrobe: null,
        transformOverlay: null,
        bunnyBrooch: null,
        portalCrashBeat: null,
      }));
      updateBattlePhase('chapter4_crown');
      setScreenState('playing');
      synthAudio.setBgmMode('crown_arcade');
      synthAudio.playSfx('select');

      if (options?.showIntroToast !== false) {
        const msg =
          scene === '5a_centro'
            ? 'Centro Comercial de Tóquio · Siga até o Salão de Jogos Crown!'
            : scene === '5b_crown'
            ? 'Salão de Jogos Crown'
            : 'Base Secreta Subterrânea · Vá até os computadores centrais';
        showExplorationToast(msg, 2800);
      }

      saveUnifiedExplorationState(scene, startFoot, bunnyUnit.direction, {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        activeLeader: 'bunny',
        postRooftopActive: ch3PostRooftopActiveRef.current,
        crownMamoruMet: crownMamoruMetRef.current,
        crownSecretDoorOpen: crownSecretDoorOpenRef.current,
        baseScanned: baseScannedRef.current,
      });
    },
    [
      clearEnemyPhaseTimer,
      saveUnifiedExplorationState,
      setPlazaBattleMode,
      setPrologueBattleMode,
      setRooftopBattleMode,
      setTokyoBattleMode,
      setZenithBattleMode,
      showExplorationToast,
      updateBattlePhase,
      updateExploration,
    ]
  );
  startCrownArcSceneRef.current = startCrownArcScene;

  const startPostRooftopScene = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    clearEnemyPhaseTimer();
    setCutInData(null);
    setHoveredTile(null);
    setRooftopBattleMode(false);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setPrologueBattleMode(false);
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    ch3ClassroomCompletedRef.current = true;
    ch3DarkPortalActiveRef.current = false;
    ch3PostRooftopActiveRef.current = true;

    const place = (unit: Unit, fx: number, fy: number, dir: Direction) => {
      const u = footPxToUnit(fx, fy);
      unit.x = u.x;
      unit.y = u.y;
      unit.renderX = u.x;
      unit.renderY = u.y;
      unit.direction = dir;
      unit.animState = 'idle';
      return unit;
    };

    const bunny = place(
      hydrateFreshHeroFromProgress(createBunnyCivilUnit(), heroProgressRef.current),
      465,
      405,
      'right'
    );
    const ami = place(createAmiCivilUnit(), 545, 345, 'down');
    const makoto = place(createMakotoCivilUnit(), 645, 342, 'down');
    const stella = place(
      hydrateFreshHeroFromProgress(createStellaCivilUnit(), heroProgressRef.current),
      740,
      362,
      'left'
    );
    const tecna = place(createTecnaCivilUnit(), 785, 428, 'left');
    const lunaBase = createLunaUnit(0, 0);
    lunaBase.templateId = 'luna_clean';
    const luna = place(lunaBase, 618, 430, 'up');

    const cast = [bunny, ami, makoto, stella, tecna, luna];
    setUnits(cast);
    unitsRef.current = cast;
    renderStateRef.current.units = cast;
    renderStateRef.current.map = JUUBAN_TELHADO_MAP;
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };

    const bU = footPxToUnit(465, 405);
    const sU = footPxToUnit(740, 362);
    bunnyPosRef.current = { x: bU.x, y: bU.y, dir: 'right', animState: 'idle' };
    followerPosRef.current = { x: sU.x, y: sU.y, dir: 'left', animState: 'idle' };
    activeLeaderRef.current = 'bunny';
    leaderTrailRef.current = [{ x: 465, y: 405 }];

    updateExploration((prev) => ({
      ...prev,
      active: true,
      scene: '3d_telhado',
      stage: 'cutscene',
      bunnyOutfit: 'uniform',
      stellaOutfit: 'uniform',
      activeLeader: 'bunny',
      scene2CMode: true,
      darkPortalActive: false,
      darkPortalPos: null,
      postRooftopActive: true,
      bunnyBlushActive: false,
      nearbyPrompt: null,
      schoolStudents: [],
    }));
    updateBattlePhase('chapter3_school');
    setScreenState('playing');
    synthAudio.setBgmMode('juuban_school');

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const run = async () => {
      const lines: ExplorationDialogue[] = [
        {
          speakerId: 'bunny_civil',
          speakerName: 'Bunny Tsukino',
          speakerTitle: 'Sailor Moon (Destransformada)',
          portraitMood: 'damage',
          text: 'Ufa... a Darcy fugiu pelo portal... Acho que finalmente podemos destransformar um pouco...',
        },
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã',
          portraitMood: 'cutin',
          text: 'Escutem bem, todas vocês! Ainda existem outras Sailor Senshi adormecidas que precisamos despertar. Principalmente a misteriosa Sailor V, que atua ao lado do gato guardião Artemis. Temos que encontrá-la e reunir as outras!',
        },
        {
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Fada do Sol Reluzente',
          portraitMood: 'battle',
          text: 'Nós também precisamos encontrar o resto do nosso grupo para resolver isso juntas! Com certeza tem dedo das Trix nisso!',
        },
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'neutral',
          text: 'A Stella tem razão. Quanto mais cedo unirmos forças, mais rápido vamos entender quem está por trás desses portais.',
        },
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã',
          portraitMood: 'neutral',
          text: 'Os monstros que enfrentamos nascem de sementes do mal implantadas no coração das pessoas. Para investigar sem chamar atenção, temos um esconderijo secreto escondido no fliperama onde a Bunny costuma jogar — o Salão de Jogos Crown!',
          previewImageUrl: MAP_ASSETS.salao_crown.backgroundUrl ?? undefined,
          previewImageLabel: 'Salão de Jogos Crown · Esconderijo Secreto',
        },
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã',
          portraitMood: 'neutral',
          text: 'Tecna, você é mesmo a fada da tecnologia, não é?',
        },
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'battle',
          text: 'Sou sim! Para ser sincera, os códigos comuns da Terra são bem primitivos para mim... Por acaso existe tecnologia mais avançada nesse esconderijo?',
        },
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã',
          portraitMood: 'battle',
          text: 'Existe sim! Acredito que você e a Ami vão ser muito úteis lá dentro. Vamos descer da escola e ir até o Centro de Tóquio, pela saída Sul da Rua das Cerejeiras!',
        },
      ];

      for (const l of lines) {
        if (!(await showLine(l))) return;
      }

      setExplorationDialogue(null);
      updateExploration({
        stage: 'free_roam',
        classroomCompleted: true,
        rooftopCompleted: true,
        postRooftopActive: true,
        darkPortalActive: false,
        darkPortalPos: null,
        nearbyPrompt: null,
      });
      showExplorationToast('Caminhe para fora da escola e desça pela saída Sul até o Salão Crown!', 3600);
      saveUnifiedExplorationState('3d_telhado', { x: 465, y: 405 }, 'down', {
        scene2CMode: true,
        classroomCompleted: true,
        rooftopCompleted: true,
        postRooftopActive: true,
        darkPortalActive: false,
      });
    };

    void run();
  }, [
    clearEnemyPhaseTimer,
    saveUnifiedExplorationState,
    setPlazaBattleMode,
    setPrologueBattleMode,
    setRooftopBattleMode,
    setTokyoBattleMode,
    setZenithBattleMode,
    showExplorationToast,
    updateBattlePhase,
    updateExploration,
  ]);
  startPostRooftopSceneRef.current = startPostRooftopScene;

  const runCrownMamoruCutscene = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    crownMamoruMetRef.current = true;
    updateExploration({ stage: 'cutscene', nearbyPrompt: null, bunnyBlushActive: true });

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const run = async () => {
      const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
      if (bunny) bunny.direction = 'right';
      const mamoru = unitsRef.current.find((u) => u.templateId === 'mamoru_civil');
      if (mamoru) mamoru.direction = 'left';

      if (
        !(await showLine({
          speakerId: 'bunny_civil',
          speakerName: 'Bunny Tsukino',
          speakerTitle: 'Coração Acelerado...',
          portraitMood: 'damage',
          text: '(...?! Ele está olhando para cá... Por que meu coração disparou de repente assim?!)',
        }))
      ) {
        return;
      }
      if (
        !(await showLine({
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã · Pensativa',
          portraitMood: 'neutral',
          text: '(...Hum. A reação da Bunny... E aquele rapaz... melhor guardar essa observação por enquanto.)',
        }))
      ) {
        return;
      }
      if (
        !(await showLine({
          speakerId: 'mamoru_civil',
          speakerName: 'Mamoru Chiba',
          speakerTitle: 'Atendente · Salão de Jogos Crown',
          portraitMood: 'battle',
          text: 'Sejam bem-vindas ao Salão Crown! Podem ficar à vontade nos fliperamas... Mas e aí, Bunny? Como anda a escola?',
        }))
      ) {
        return;
      }
      updateExploration({ bunnyBlushActive: false });
      if (
        !(await showLine({
          speakerId: 'bunny_civil',
          speakerName: 'Bunny Tsukino',
          speakerTitle: 'Irritada',
          portraitMood: 'battle',
          text: 'Humpf! O que você tem a ver com isso?! Não é da sua conta, seu chato!',
        }))
      ) {
        return;
      }
      if (
        !(await showLine({
          speakerId: 'mamoru_civil',
          speakerName: 'Mamoru Chiba',
          speakerTitle: 'Atendente · Salão de Jogos Crown',
          portraitMood: 'damage',
          text: 'Haha, continua a mesma cabeça-de-vento. Você precisa estudar e se dedicar mais, sabia?',
        }))
      ) {
        return;
      }

      if (bunny) bunny.direction = 'left';
      setExplorationDialogue(null);
      updateExploration({
        stage: 'free_roam',
        crownMamoruMet: true,
        bunnyBlushActive: false,
      });
      showExplorationToast('Bunny virou as costas bufando! Siga até o fliperama da Sailor V.', 3000);
      saveUnifiedExplorationState(
        '5b_crown',
        unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y),
        'left',
        { crownMamoruMet: true }
      );
    };

    void run();
  }, [saveUnifiedExplorationState, showExplorationToast, updateExploration]);
  runCrownMamoruCutsceneRef.current = runCrownMamoruCutscene;

  const runCrownSailorVCutscene = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    updateExploration({ stage: 'cutscene', nearbyPrompt: null });

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const run = async () => {
      if (
        !(await showLine({
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã',
          portraitMood: 'neutral',
          text: 'Esta máquina da Sailor V parece comum, mas funciona como terminal de acesso. Deixem comigo...',
        }))
      ) {
        return;
      }
      synthAudio.playSfx('select');
      await sleep(220);
      synthAudio.playSfx('arcade_chime');
      crownSecretDoorOpenRef.current = true;
      updateExploration({ crownSecretDoorOpen: true });
      if (
        !(await showLine({
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Gata Guardiã',
          portraitMood: 'battle',
          text: 'Código confirmado! A porta metálica secreta logo ao lado está aberta — caminhem até ela para entrar na Base Secreta!',
        }))
      ) {
        return;
      }
      setExplorationDialogue(null);
      updateExploration({ stage: 'free_roam', crownSecretDoorOpen: true });
      showExplorationToast('Porta secreta aberta! Caminhe para a Base Secreta Subterrânea.', 3000);
      saveUnifiedExplorationState(
        '5b_crown',
        unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y),
        'up',
        { crownSecretDoorOpen: true }
      );
    };

    void run();
  }, [saveUnifiedExplorationState, showExplorationToast, updateExploration]);
  runCrownSailorVCutsceneRef.current = runCrownSailorVCutscene;

  const runBaseScanCutscene = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    baseScannedRef.current = true;
    updateExploration({ stage: 'cutscene', nearbyPrompt: null });

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const run = async () => {
      synthAudio.playSfx('terminal_scan');
      if (
        !(await showLine({
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'battle',
          text: 'Uau... este equipamento é mesmo avançado! Iniciando varredura dimensional em Tóquio...',
        }))
      ) {
        return;
      }
      if (
        !(await showLine({
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'damage',
          text: 'Atenção, meninas! Os sensores detectaram múltiplos portais abrindo e fechando em vários pontos da cidade! A situação é muito mais grave do que imaginávamos!',
        }))
      ) {
        return;
      }
      if (
        !(await showLine({
          speakerId: 'ami_civil',
          speakerName: 'Ami Mizuno',
          speakerTitle: 'Sailor Mercury',
          portraitMood: 'battle',
          text: 'Posso cruzar os logs com os meus cálculos! Se rastrearmos os picos de energia, talvez consigamos pistas sobre as outras Sailors e até sobre a Sailor V!',
        }))
      ) {
        return;
      }
      if (
        !(await showLine({
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'neutral',
          text: 'Combinado! Eu e a Ami vamos ficar aqui nos computadores analisando cada sinal. Assim que descobrirmos algo, avisaremos vocês!',
        }))
      ) {
        return;
      }
      setExplorationDialogue(null);
      updateExploration({ stage: 'free_roam', baseScanned: true, nearbyPrompt: null });
      saveUnifiedExplorationState(
        '5c_base',
        unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y),
        'up',
        { baseScanned: true }
      );
      synthAudio.playSfx('cutin');
      setShowCh4Scene1(true);
    };

    void run();
  }, [saveUnifiedExplorationState, updateExploration]);
  runBaseScanCutsceneRef.current = runBaseScanCutscene;

  const runCourtyardBentoCutscene = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    updateExploration({ stage: 'cutscene', nearbyPrompt: null });

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      if (activeRunIdRef.current !== runId) return Promise.resolve(false);
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    };

    const waitMs = async (ms: number): Promise<boolean> => {
      await sleep(ms);
      return activeRunIdRef.current === runId;
    };

    // Posiciona Bunny e Stella diante da mesa de almoço da Makoto
    const bFoot = SCHOOL_CH3_TRIGGERS.courtyard.bunnyCutsceneSpot;
    const sFoot = SCHOOL_CH3_TRIGGERS.courtyard.stellaCutsceneSpot;
    const bUnit = footPxToUnit(bFoot.x, bFoot.y);
    const sUnit = footPxToUnit(sFoot.x, sFoot.y);
    bunnyPosRef.current = { x: bUnit.x, y: bUnit.y, dir: 'right', animState: 'idle' };
    followerPosRef.current = { x: sUnit.x, y: sUnit.y, dir: 'right', animState: 'idle' };
    setUnits((prev) =>
      prev.map((u) => {
        if (u.templateId === 'bunny_civil') {
          return { ...u, x: Math.round(bUnit.x), y: Math.round(bUnit.y), renderX: bUnit.x, renderY: bUnit.y, direction: 'right', animState: 'idle' };
        }
        if (u.templateId === 'stella_civil') {
          return { ...u, x: Math.round(sUnit.x), y: Math.round(sUnit.y), renderX: sUnit.x, renderY: sUnit.y, direction: 'right', animState: 'idle' };
        }
        if (u.templateId === 'makoto_civil') {
          return { ...u, direction: 'left', animState: 'idle' };
        }
        return u;
      })
    );

    const lines: ExplorationDialogue[] = [
      {
        speakerId: 'makoto_civil',
        speakerName: 'Makoto Kino (Civil)',
        speakerTitle: 'Estudante Transferida · Escola Juuban',
        portraitMood: 'neutral',
        text: 'Oi! Vocês parecem estar procurando um lugar para almoçar… Acabei de ser transferida para a Escola Juuban. Sou a Makoto Kino!',
      },
      {
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Uniforme Escolar · Juuban',
        portraitMood: 'battle',
        text: 'Prazer, Makoto! Eu sou a Bunny e essa é a Stella! E… *glup*… que cheiro maravilhoso é esse aí na sua lancheira?!',
      },
      {
        speakerId: 'makoto_civil',
        speakerName: 'Makoto Kino (Civil)',
        speakerTitle: 'Estudante Transferida · Escola Juuban',
        portraitMood: 'battle',
        text: 'Eu sempre preparo um bentô bem generoso! Fiz onigiri, tamagoyaki e almôndegas extras. Podem dividir comigo!',
      },
      {
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Uniforme Escolar · Juuban',
        portraitMood: 'battle',
        text: 'EBAAA! *nhom, nhom, nhom* — Isso está uma DELÍCIA, Makoto!!',
      },
      {
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Princesa de Solária · Uniforme Escolar',
        portraitMood: 'damage',
        text: 'Bunny, que modo de comer é esse?! Bárbaro, selvagem, sem modos! E… como se segura esses dois gravetinhos?!',
      },
      {
        speakerId: 'makoto_civil',
        speakerName: 'Makoto Kino (Civil)',
        speakerTitle: 'Estudante Transferida · Escola Juuban',
        portraitMood: 'battle',
        text: 'Haha, calma! Deixa que eu te ensino a usar os hashi rapidinho: o de baixo fica firme e você só mexe o de cima.',
      },
      {
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Princesa de Solária · Uniforme Escolar',
        portraitMood: 'battle',
        text: 'Acho que peguei o jeito! …Espera. *prova* …OH, PELAS ESTRELAS DE SOLÁRIA! Isso aqui é absurdamente delicioso!',
      },
    ];

    void (async () => {
      synthAudio.playSfx('bento_cheer');
      for (const line of lines) {
        const ok = await showLine(line);
        if (!ok) return;
      }

      // Portal sombrio de Darcy irrompe no centro do pátio / escola!
      ch3CourtyardBentoDoneRef.current = true;
      ch3DarkPortalActiveRef.current = true;
      synthAudio.playSfx('dark_portal');
      synthAudio.setBgmMode('rooftop_crisis');
      const pPos = SCHOOL_CH3_TRIGGERS.courtyard.darkPortalPos;
      const pUnit = footPxToUnit(pPos.x, pPos.y);
      emitBurst(pUnit.x, pUnit.y, '#C084FC', 28);

      updateExploration({
        courtyardBentoDone: true,
        darkPortalActive: true,
        darkPortalPos: pPos,
      });

      if (!(await waitMs(480))) return;

      const alarmLines: ExplorationDialogue[] = [
        {
          speakerId: 'makoto_civil',
          speakerName: 'Makoto Kino (Civil)',
          speakerTitle: 'Estudante Transferida · Escola Juuban',
          portraitMood: 'damage',
          text: 'Que vento gelado é esse?! Olhem ali — um portal sombrio se abriu bem no meio da escola!',
        },
        {
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Princesa de Solária · Uniforme Escolar',
          portraitMood: 'damage',
          text: 'Conheço essa aura venenosa… é a energia ilusória da Darcy! Ela está vindo do alto do prédio!',
        },
        {
          speakerId: 'makoto_civil',
          speakerName: 'Makoto Kino (Civil)',
          speakerTitle: 'Estudante Transferida · Escola Juuban',
          portraitMood: 'cutin',
          text: 'Não sei o que está acontecendo, mas vou proteger todos da escola! Vamos subir até o Telhado da Escola Juuban!',
        },
      ];

      for (const line of alarmLines) {
        const ok = await showLine(line);
        if (!ok) return;
      }

      setExplorationDialogue(null);
      updateExploration({ stage: 'free_roam' });
      saveUnifiedExplorationState('3c_patio', bFoot, 'right', {
        scene2CMode: true,
        bunnyOutfit: 'uniform',
        stellaOutfit: 'uniform',
        courtyardBentoDone: true,
        darkPortalActive: true,
      });
      showExplorationToast('Novo objetivo: Vá até o Telhado da Escola Juuban!', 3600);
    })();
  }, [emitBurst, saveUnifiedExplorationState, showExplorationToast, updateExploration]);
  runCourtyardBentoCutsceneRef.current = runCourtyardBentoCutscene;

  const findFreeRooftopTile = (
    list: Unit[],
    preferred: GridPoint[]
  ): GridPoint => {
    for (const pt of preferred) {
      if (
        pt.x >= 0 &&
        pt.x < JUUBAN_TELHADO_MAP.cols &&
        pt.y >= 0 &&
        pt.y < JUUBAN_TELHADO_MAP.rows &&
        JUUBAN_TELHADO_MAP.terrain[pt.y][pt.x] !== 'void_rift' &&
        !list.some((u) => u.hp > 0 && u.x === pt.x && u.y === pt.y)
      ) {
        return pt;
      }
    }
    for (let y = 0; y < JUUBAN_TELHADO_MAP.rows; y++) {
      for (let x = 0; x < JUUBAN_TELHADO_MAP.cols; x++) {
        if (
          JUUBAN_TELHADO_MAP.terrain[y][x] !== 'void_rift' &&
          !list.some((u) => u.hp > 0 && u.x === x && u.y === y)
        ) {
          return { x, y };
        }
      }
    }
    return { x: 0, y: 0 };
  };

  const showRooftopDialogueLine = useCallback(
    (line: ExplorationDialogue, runId: number): Promise<boolean> => {
      return new Promise((resolve) => {
        if (activeRunIdRef.current !== runId) {
          resolve(false);
          return;
        }
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          setExplorationDialogue(null);
          resolve(activeRunIdRef.current === runId);
        };
        setExplorationDialogue(line);
      });
    },
    []
  );

  const playRooftopTransformOverlay = useCallback(
    async (
      runId: number,
      opts: {
        targetTemplateId:
          | 'bunny_civil'
          | 'stella_civil'
          | 'ami_civil'
          | 'tecna_civil'
          | 'makoto_civil';
        sheetId:
          | 'sailor_moon_transform'
          | 'stella_winx_transform'
          | 'sailor_mercury_transform'
          | 'sailor_jupiter_transform'
          | 'tecna_winx_transform';
        vfxId: 'sailor_moon_vfx' | 'stella_winx_vfx' | null;
        totalFrames: 6 | 9;
        glowColor: string;
        vignetteColor: string;
        scale?: number;
        centerPx?: { x: number; y: number };
      }
    ): Promise<boolean> => {
      const isJupiter = opts.sheetId === 'sailor_jupiter_transform';
      const isMercury = opts.sheetId === 'sailor_mercury_transform';
      const isTecna = opts.sheetId === 'tecna_winx_transform';
      const is3x3 = opts.totalFrames === 9;
      if (is3x3) {
        await waitForTransformFrames(
          opts.sheetId,
          TRANSFORM_ASSETS[opts.sheetId],
          3,
          3,
          isJupiter,
          1500
        );
        if (activeRunIdRef.current !== runId) return false;
      } else if (isTecna) {
        await waitForTransformFrames(
          opts.sheetId,
          TRANSFORM_ASSETS[opts.sheetId],
          3,
          2,
          'magenta_outer_flood',
          2000
        );
        if (activeRunIdRef.current !== runId) return false;
      }
      const center = opts.centerPx ?? { x: 640, y: is3x3 ? 545 : isTecna ? 540 : 500 };
      const steps = isJupiter
        ? getJupiterTransformSteps()
        : isTecna
        ? getTecnaTransformSteps()
        : is3x3
        ? [
            { frameIndex: 0, duration: 360, flash: true, wave: true, sfx: 'flash' as const },
            { frameIndex: 1, duration: 340, flash: false, wave: false, sfx: null },
            { frameIndex: 2, duration: 360, flash: false, wave: true, sfx: null },
            { frameIndex: 3, duration: 380, flash: false, wave: false, sfx: 'cutin' as const },
            { frameIndex: 4, duration: 340, flash: false, wave: true, sfx: null },
            { frameIndex: 5, duration: 360, flash: false, wave: false, sfx: null },
            { frameIndex: 6, duration: 400, flash: true, wave: true, sfx: 'heal' as const },
            { frameIndex: 7, duration: 420, flash: false, wave: false, sfx: null },
            { frameIndex: 8, duration: 760, flash: true, wave: true, sfx: 'flash' as const },
          ]
        : [
            { frameIndex: 0, duration: 320, flash: true, wave: true, sfx: 'cutin' as const },
            { frameIndex: 1, duration: 300, flash: false, wave: false, sfx: null },
            { frameIndex: 2, duration: 320, flash: true, wave: true, sfx: 'cutin' as const },
            { frameIndex: 3, duration: 300, flash: false, wave: false, sfx: null },
            { frameIndex: 4, duration: 300, flash: false, wave: false, sfx: null },
            { frameIndex: 5, duration: 540, flash: true, wave: true, sfx: 'flash' as const },
          ];
      synthAudio.playSfx('transformation_fanfare');
      for (const st of steps) {
        if (activeRunIdRef.current !== runId) return false;
        if (st.flash) {
          setWhiteFlashKey((k) => k + 1);
        }
        if (st.sfx) {
          synthAudio.playSfx(st.sfx);
          renderStateRef.current.shakeTrauma =
            st.frameIndex === steps.length - 1 ? 0.42 : st.frameIndex === 0 ? 0.22 : 0.28;
        }
        if (
          (isJupiter || isMercury) &&
          (st.frameIndex === 3 || st.frameIndex === 6 || st.frameIndex === 8)
        ) {
          const unit = unitsRef.current.find((u) => u.templateId === opts.targetTemplateId && u.hp > 0);
          if (unit) {
            emitBurst(unit.x, unit.y, opts.glowColor, st.frameIndex === 8 ? 28 : 22);
            if (st.frameIndex === 8) {
              emitBurst(unit.x, unit.y, isJupiter ? '#FDE047' : '#FFFFFF', 26);
            }
          }
        } else if (isTecna && (st.frameIndex === 2 || st.frameIndex === 4 || st.frameIndex === 5)) {
          const unit = unitsRef.current.find((u) => u.templateId === opts.targetTemplateId && u.hp > 0);
          if (unit) {
            emitBurst(unit.x, unit.y, '#2DD4BF', st.frameIndex === 5 ? 30 : 20);
            if (st.frameIndex === 5) {
              emitBurst(unit.x, unit.y, '#E0F2FE', 24);
            }
          }
        }
        const ok = await animateDeltaTime(
          st.duration,
          (t) => {
            updateExploration({
              transformOverlay: {
                active: true,
                targetTemplateId: opts.targetTemplateId,
                sheetId: opts.sheetId,
                vfxId: opts.vfxId,
                frameIndex: st.frameIndex,
                totalFrames: opts.totalFrames,
                vfxIndex: isJupiter || isMercury || isTecna ? 2 : st.frameIndex % 3,
                vfxScale: 1 + 0.14 * Math.sin(t * Math.PI),
                vfxRotation: t * Math.PI * (isJupiter || isMercury || isTecna ? 0.8 : 1.1),
                vfxAlpha: opts.vfxId ? 0.85 : 0.72,
                x: center.x,
                y: center.y,
                scale: opts.scale ?? (is3x3 ? 1.54 : isTecna ? 1.48 : 1.32),
                glowColor: opts.glowColor,
                vignetteColor: opts.vignetteColor,
                shockwaveProgress: st.wave ? t : 0,
              },
            });
          },
          () => activeRunIdRef.current !== runId
        );
        if (!ok) return false;
      }
      updateExploration({ transformOverlay: null });
      return true;
    },
    [emitBurst, updateExploration]
  );

  const startChapter3RooftopBattle = useCallback((options?: { forceReplay?: boolean }) => {
    if (!options?.forceReplay && ch3PostRooftopActiveRef.current) {
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
    clearChapterBanner();
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    clearEnemyPhaseTimer();
    dialogueResolverRef.current = null;
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    setExplorationDialogue(null);
    setShowLunaLetter(false);
    setCutInData(null);
    setShowShopModal(false);
    setShowInventoryModal(false);
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(true);
    setScene2BVictory(false);
    setFinalWhiteFade(false);
    rooftopStageRef.current = 0;
    battleStartCoinsRef.current = coinsRef.current;

    const stellaCivil: Unit = {
      ...hydrateFreshHeroFromProgress(createStellaCivilUnit(1, 1), heroProgressRef.current),
      direction: 'right',
    };
    const bunnyCivil: Unit = {
      ...hydrateFreshHeroFromProgress(createBunnyCivilUnit(1, 4), heroProgressRef.current),
      direction: 'right',
    };
    const darcyBase = createPrologueBattleEnemies().find((u) => u.templateId === 'darcy')!;
    const darcyUnit: Unit = {
      ...darcyBase,
      id: 'enemy_darcy_rooftop',
      x: 8,
      y: 2,
      renderX: 8,
      renderY: 2,
      hp: 155,
      maxHp: 155,
      def: 13,
      res: 14,
      direction: 'left',
      isBoss: true,
    };
    const lacaio1: Unit = {
      ...createShadowFiendUnit(1, 7, 1),
      name: 'Lacaio Sombrio 1',
      hp: 68,
      maxHp: 68,
      direction: 'left',
    };
    const lacaio2: Unit = {
      ...createShadowFiendUnit(2, 7, 4),
      name: 'Lacaio Sombrio 2',
      hp: 68,
      maxHp: 68,
      direction: 'left',
    };

    const openingUnits: Unit[] = [stellaCivil, bunnyCivil, darcyUnit, lacaio1, lacaio2];
    setUnits(openingUnits);
    unitsRef.current = openingUnits;
    renderStateRef.current.units = openingUnits;
    renderStateRef.current.map = JUUBAN_TELHADO_MAP;
    renderStateRef.current.cameraTarget = { x: 640, y: 365, zoom: 1.05 };
    updateExploration({
      ...INACTIVE_EXPLORATION,
      scene: '3d_telhado',
      darkPortalActive: true,
      darkPortalPos: SCHOOL_CH3_TRIGGERS.rooftop.darkPortalPos,
      transformOverlay: null,
    });
    setTurnNumber(1);
    const initMetrics: BattleMetrics = {
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
      coinsEarned: 0,
    };
    setMetrics(initMetrics);
    metricsRef.current = initMetrics;
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);
    setBattleOutcome('victory');
    updateBattlePhase('animating');
    setScreenState('playing');
    synthAudio.unlock();
    synthAudio.startBgm('rooftop_crisis');

    void (async () => {
      await mostrarBannerCapitulo(
        '1ª TEMPORADA · CAPÍTULO 3',
        'PARTE 2 · CENA 5C',
        'Batalha no Telhado da Escola Juuban'
      );
      if (activeRunIdRef.current !== runId) return;

      const d1 = await showRooftopDialogueLine(
        {
          speakerId: 'darcy',
          speakerName: 'Darcy',
          speakerTitle: 'Bruxa das Ilusões',
          portraitMood: 'battle',
          text: 'Olha se não é a Fada do Sol! Hahaha! Destruam-na!',
        },
        runId
      );
      if (!d1) return;

      const d2 = await showRooftopDialogueLine(
        {
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Princesa de Solária',
          portraitMood: 'battle',
          text: 'Magic Winx!',
        },
        runId
      );
      if (!d2) return;
      const stellaOk = await playRooftopTransformOverlay(runId, {
        targetTemplateId: 'stella_civil',
        sheetId: 'stella_winx_transform',
        vfxId: 'stella_winx_vfx',
        totalFrames: 6,
        glowColor: '#FB923C',
        vignetteColor: '#7C2D12',
      });
      if (!stellaOk) return;
      const stellaWinx: Unit = {
        ...hydrateFreshHeroFromProgress(createFairyStellaUnit(1, 1), heroProgressRef.current),
        direction: 'right',
      };
      const withStella = unitsRef.current.map((u) =>
        u.id === stellaCivil.id ? stellaWinx : u
      );
      setUnits(withStella);
      unitsRef.current = withStella;
      renderStateRef.current.units = withStella;

      const d3 = await showRooftopDialogueLine(
        {
          speakerId: 'bunny_civil',
          speakerName: 'Bunny',
          speakerTitle: 'Escola Juuban',
          portraitMood: 'battle',
          text: 'Pelo poder do Prisma Lunar, Make UP!',
        },
        runId
      );
      if (!d3) return;
      const bunnyOk = await playRooftopTransformOverlay(runId, {
        targetTemplateId: 'bunny_civil',
        sheetId: 'sailor_moon_transform',
        vfxId: 'sailor_moon_vfx',
        totalFrames: 6,
        glowColor: '#F472B6',
        vignetteColor: '#831843',
      });
      if (!bunnyOk) return;
      const sailorMoon: Unit = {
        ...hydrateFreshHeroFromProgress(createSailorMoonUnit(1, 4), heroProgressRef.current),
        direction: 'right',
      };
      const readyUnits = unitsRef.current.map((u) =>
        u.id === bunnyCivil.id ? sailorMoon : u
      );
      setUnits(readyUnits);
      unitsRef.current = readyUnits;
      renderStateRef.current.units = readyUnits;
      setSelectedUnitId(stellaWinx.id);
      updateExploration({
        darkPortalActive: false,
        darkPortalPos: null,
      });
      updateBattlePhase('player');
      saveProgress(readyUnits, 1, initMetrics, {
        isTokyoBattle: false,
        isPlazaBattle: false,
        isZenithBattle: false,
        isRooftopBattle: true,
      });
    })();
  }, [
    clearEnemyPhaseTimer,
    playRooftopTransformOverlay,
    saveProgress,
    setPlazaBattleMode,
    setPrologueBattleMode,
    setRooftopBattleMode,
    setTokyoBattleMode,
    setZenithBattleMode,
    showRooftopDialogueLine,
    updateBattlePhase,
    updateExploration,
  ]);
  startChapter3RooftopBattleRef.current = startChapter3RooftopBattle;

  const startChapter3Part1 = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    ch3ClassroomCompletedRef.current = true;
    ch3CourtyardBentoDoneRef.current = false;
    ch3DarkPortalActiveRef.current = false;
    ch3PostRooftopActiveRef.current = false;
    startChapter3SchoolScene('3b_hall', SCHOOL_CH3_TRIGGERS.hall.startSpot, {
      showIntroToast: false,
    });
    updateExploration({ stage: 'cutscene' });

    const showLine = (line: ExplorationDialogue): Promise<boolean> => {
      return new Promise((resolve) => {
        dialogueResolverRef.current = () => {
          dialogueResolverRef.current = null;
          resolve(true);
        };
        setExplorationDialogue(line);
      });
    };

    void (async () => {
      await mostrarBannerCapitulo(
        '1ª TEMPORADA',
        'CAPÍTULO 3',
        'Almoço Interdimensional e o Trovão de Júpiter!'
      );
      const introLines: ExplorationDialogue[] = [
        {
          speakerId: 'bunny_civil',
          speakerName: 'Bunny Tsukino',
          speakerTitle: 'Uniforme Escolar · Juuban',
          portraitMood: 'damage',
          text: 'Ai, que fome!',
        },
        {
          speakerId: 'stella_civil',
          speakerName: 'Stella',
          speakerTitle: 'Princesa de Solária · Uniforme Escolar',
          portraitMood: 'neutral',
          text: 'É, até comia alguma coisa! O que vocês comem aqui?',
        },
        {
          speakerId: 'bunny_civil',
          speakerName: 'Bunny Tsukino',
          speakerTitle: 'Uniforme Escolar · Juuban',
          portraitMood: 'damage',
          text: 'Agora nada! Esqueci o almoço!',
        },
      ];
      for (const line of introLines) {
        const ok = await showLine(line);
        if (!ok) return;
      }
      setExplorationDialogue(null);
      updateExploration({ stage: 'free_roam' });
      showExplorationToast('Explore o Hall ou vá ao Pátio Interno pela porta superior esquerda!', 3400);
    })();
  }, [showExplorationToast, startChapter3SchoolScene, updateExploration]);
  startChapter3Part1Ref.current = startChapter3Part1;

  const startPrologue = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    activeRunIdRef.current += 1;
    prologueStageRef.current = 'pre_battle';
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    setExplorationDialogue(null);
    updateExploration(INACTIVE_EXPLORATION);
    setPrologueBattleMode(false);
    setShowPrologueTutorial(false);
    cosmicWaveRunningRef.current = false;
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setScene2BVictory(false);
    setCutInData(null);
    const runId = activeRunIdRef.current;
    prologueVisualsRef.current = { ...DEFAULT_PROLOGUE_VISUALS };
    renderStateRef.current.prologueVisuals = { ...DEFAULT_PROLOGUE_VISUALS };
    renderStateRef.current.map = GOLDEN_HALL_MAP;
    setFinalWhiteFade(false);

    const galaxia = { ...createGalaxiaUnit(), direction: 'up' as const };
    setUnits([galaxia]);
    unitsRef.current = [galaxia];
    setPrologueIndex(0);
    setTurnNumber(1);
    setMetrics({
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
      coinsEarned: 0,
    });
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);
    setBattleOutcome('victory');
    updateBattlePhase('prologue');
    setScreenState('playing');
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };
    synthAudio.unlock();
    synthAudio.setBgmMode('title_prologue');
    void mostrarBannerCapitulo(
      '1ª TEMPORADA',
      'PRÓLOGO',
      'Quando Duas Dimensões Colidem!'
    ).then(() => {
      if (activeRunIdRef.current !== runId) return;
      triggerPrologueBeatEffects(PROLOGUE_SCRIPT[0], runId);
    });
  }, [clearEnemyPhaseTimer, setPrologueBattleMode, setTokyoBattleMode, triggerPrologueBeatEffects, updateBattlePhase, updateExploration]);

  const handleContinueSaved = useCallback(() => {
    if (!savedGame) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    synthAudio.unlock();
    synthAudio.playSfx('select');
    if (typeof savedGame.coins === 'number') {
      coinsRef.current = savedGame.coins;
      setCoins(savedGame.coins);
    }
    if (Array.isArray(savedGame.inventory)) {
      battleInventoryRef.current = savedGame.inventory;
      setBattleInventory(savedGame.inventory);
    }
    const restoredProgress = normalizeHeroProgress(
      savedGame.heroProgress ?? createDefaultHeroProgress()
    );
    heroProgressRef.current = restoredProgress;
    setHeroProgress(restoredProgress);
    juubanTeacherCutsceneDoneRef.current = deriveJuubanTeacherCutsceneDoneFromSave(
      savedGame,
      savedGame.exploration
    );

    if (savedGame.hikawaCompleted && savedGame.overworldUnlocked) {
      if (savedGame.overworldMapId) {
        setOverworldMapId(savedGame.overworldMapId as OverworldMapId);
      }
      hikawaCompletedRef.current = true;
      overworldUnlockedRef.current = true;
      setOverworldUnlocked(true);
      setHikawaCompleted(true);
      setScreenState('playing');
      setShowOverworld(true);
      return;
    }

    const resumeRooftop = Boolean(
      savedGame.isRooftopBattle || savedGame.mapId === 'escola_telhado_battle'
    );
    const resumeZenith = Boolean(
      !resumeRooftop &&
        (savedGame.isZenithBattle || savedGame.mapId === 'plataforma_zenite_battle')
    );
    const resumePlaza = Boolean(
      !resumeRooftop &&
        !resumeZenith &&
        (savedGame.isPlazaBattle || savedGame.mapId === 'praca_comercial_battle')
    );
    const resumeTokyo = Boolean(
      !resumeRooftop &&
        !resumeZenith &&
        !resumePlaza &&
        (savedGame.isTokyoBattle || savedGame.mapId === 'rua_toquio_battle')
    );

    if (
      savedGame.exploration &&
      !resumeRooftop &&
      !resumeZenith &&
      !resumePlaza &&
      !resumeTokyo
    ) {
      const snap = savedGame.exploration;
      collectedClassroomSnacksRef.current = new Set(snap.collectedClassroomSnacks ?? []);
      setUnits(savedGame.units);
      unitsRef.current = savedGame.units;
      if (snap.scene === '2d_praca') {
        startChapter1Scene2D({
          preserveDefeated: true,
          returnPos: { x: snap.bunnyPos.x, y: snap.bunnyPos.y },
          defeatedIdsOverride: snap.defeatedPlazaMonsterIds ?? [],
        });
        return;
      }
      if (snap.scene === '2e_escola') {
        startChapter1Scene2E({ x: snap.bunnyPos.x, y: snap.bunnyPos.y });
        return;
      }
      const continuity = normalizeContinuityFlagsFromSave(snap);
      if (snap.scene === '4b_zenite') {
        ch3ClassroomCompletedRef.current = continuity.classroomCompleted;
        ch3CourtyardBentoDoneRef.current = continuity.courtyardBentoDone;
        ch3DarkPortalActiveRef.current = continuity.darkPortalActive;
        ch3PostRooftopActiveRef.current = continuity.rooftopCompleted;
        setPrologueBattleMode(false);
        setTokyoBattleMode(false);
        setPlazaBattleMode(false);
        setZenithBattleMode(false);
        setRooftopBattleMode(false);
        setScene2BVictory(false);
        setExplorationDialogue(null);
        const startPos = snap.bunnyPos ?? ZENITH_4B_COORDS.startSpot;
        const amiUnitPos = footPxToUnit(startPos.x, startPos.y);
        const tecnaUnitPos = footPxToUnit(ZENITH_4B_COORDS.tecnaPos.x, ZENITH_4B_COORDS.tecnaPos.y);
        const lunaUnitPos = footPxToUnit(ZENITH_4B_COORDS.lunaPos.x, ZENITH_4B_COORDS.lunaPos.y);
        const amiRestored: Unit = {
          ...hydrateFreshHeroFromProgress(
            createAmiCivilUnit(Math.round(amiUnitPos.x), Math.round(amiUnitPos.y)),
            heroProgressRef.current
          ),
          x: Math.round(amiUnitPos.x),
          y: Math.round(amiUnitPos.y),
          renderX: amiUnitPos.x,
          renderY: amiUnitPos.y,
          direction: startPos.dir ?? 'right',
          animState: 'idle',
        };
        const tecnaRestored: Unit = {
          ...hydrateFreshHeroFromProgress(
            createTecnaCivilUnit(Math.round(tecnaUnitPos.x), Math.round(tecnaUnitPos.y)),
            heroProgressRef.current
          ),
          x: Math.round(tecnaUnitPos.x),
          y: Math.round(tecnaUnitPos.y),
          renderX: tecnaUnitPos.x,
          renderY: tecnaUnitPos.y,
          direction: 'down',
          animState: 'idle',
        };
        const lunaRestored: Unit = {
          ...createLunaUnit(Math.round(lunaUnitPos.x), Math.round(lunaUnitPos.y)),
          name: 'Luna',
          templateId: 'luna_clean',
          renderX: lunaUnitPos.x,
          renderY: lunaUnitPos.y,
          direction: 'right',
          animState: 'idle',
        };
        const restoredRoster = [amiRestored, tecnaRestored, lunaRestored];
        setUnits(restoredRoster);
        unitsRef.current = restoredRoster;
        renderStateRef.current.units = restoredRoster;
        renderStateRef.current.map = ZENITH_PLATFORM_MAP;
        renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };
        bunnyPosRef.current = {
          x: amiUnitPos.x,
          y: amiUnitPos.y,
          dir: startPos.dir ?? 'right',
          animState: 'idle',
        };
        tecna4BForceFollowRef.current = false;
        tecna4BStateRef.current = createInitialTecna4BState(
          ZENITH_4B_COORDS.tecnaPos.x,
          ZENITH_4B_COORDS.tecnaPos.y
        );
        updateExploration({
          ...INACTIVE_EXPLORATION,
          active: true,
          scene: '4b_zenite',
          stage: 'free_roam',
          zenithInspectedIds: Array.from(zenithInspectedRef.current),
          nearbyPrompt: null,
          transformOverlay: null,
        });
        updateBattlePhase('chapter2_4b');
        setScreenState('playing');
        synthAudio.unlock();
        synthAudio.setBgmMode('exploration');
        return;
      }
      if (snap.scene === '3a_sala') {
        ch3ClassroomCompletedRef.current = continuity.classroomCompleted;
        ch3CourtyardBentoDoneRef.current = continuity.courtyardBentoDone;
        ch3DarkPortalActiveRef.current = continuity.darkPortalActive;
        ch3PostRooftopActiveRef.current = continuity.rooftopCompleted;
        if (snap.classroomRoomId && snap.classroomRoomId !== '3a_principal') {
          startReusableClassroomSceneRef.current(snap.classroomRoomId, {
            x: snap.bunnyPos.x,
            y: snap.bunnyPos.y,
          });
        } else {
          startChapter1Scene3A({ x: snap.bunnyPos.x, y: snap.bunnyPos.y });
        }
        return;
      }
      if (
        snap.scene === '3b_hall' ||
        snap.scene === '3b_corredor_1f' ||
        snap.scene === '3b_corredor_2f' ||
        snap.scene === '3c_patio' ||
        snap.scene === '3d_telhado'
      ) {
        ch3ClassroomCompletedRef.current = continuity.classroomCompleted;
        ch3CourtyardBentoDoneRef.current = continuity.courtyardBentoDone;
        ch3DarkPortalActiveRef.current = continuity.darkPortalActive;
        ch3PostRooftopActiveRef.current = continuity.rooftopCompleted;
        startChapter3SchoolSceneRef.current(snap.scene, {
          x: snap.bunnyPos.x,
          y: snap.bunnyPos.y,
        });
        return;
      }
      if (
        snap.scene === '5a_centro' ||
        snap.scene === '5b_crown' ||
        snap.scene === '5c_base'
      ) {
        ch3ClassroomCompletedRef.current = continuity.classroomCompleted;
        ch3PostRooftopActiveRef.current = Boolean(snap.rooftopCompleted ?? snap.postRooftopActive ?? true);
        crownMamoruMetRef.current = Boolean(snap.crownMamoruMet);
        crownSecretDoorOpenRef.current = Boolean(snap.crownSecretDoorOpen);
        baseScannedRef.current = Boolean(snap.baseScanned);
        startCrownArcSceneRef.current(snap.scene, {
          x: snap.bunnyPos.x,
          y: snap.bunnyPos.y,
        });
        return;
      }
      if (snap.scene === '2a_tokyo' && snap.scene2CMode) {
        ch3ClassroomCompletedRef.current = continuity.classroomCompleted;
        ch3CourtyardBentoDoneRef.current = continuity.courtyardBentoDone;
        ch3DarkPortalActiveRef.current = continuity.darkPortalActive;
        ch3PostRooftopActiveRef.current = continuity.rooftopCompleted;
        startChapter1Scene2CFromReturn({ x: snap.bunnyPos.x, y: snap.bunnyPos.y });
        return;
      }
    }

    if (resumePlaza && savedGame.exploration?.defeatedPlazaMonsterIds) {
      defeatedPlazaMonsterIdsRef.current = [...savedGame.exploration.defeatedPlazaMonsterIds];
      lastPlazaPosRef.current = {
        x: savedGame.exploration.bunnyPos.x,
        y: savedGame.exploration.bunnyPos.y,
      };
    }

    if (resumeRooftop) {
      const hasJupiter = savedGame.units.some((u) => u.templateId === 'sailor_jupiter');
      const hasTecna = savedGame.units.some((u) => u.templateId === 'tecna_winx');
      rooftopStageRef.current = hasJupiter ? 2 : hasTecna ? 1 : 0;
    }

    const resumePrologue = Boolean(
      !resumeRooftop &&
        !resumeZenith &&
        !resumeTokyo &&
        !resumePlaza &&
        (savedGame.isPrologueBattle ?? !savedGame.prologueCompleted)
    );
    startBattleDirect(
      savedGame.units,
      savedGame.turnNumber,
      savedGame.metrics,
      resumePrologue,
      resumeTokyo,
      resumePlaza,
      resumeZenith,
      resumeRooftop
    );
  }, [
    savedGame,
    startBattleDirect,
    startChapter1Scene2CFromReturn,
    startChapter1Scene2D,
    startChapter1Scene2E,
  ]);

  // Suporte ao parâmetro ?autostart=1 e atalhos Enter/Space/Escape
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startBattleDirect();
    }
  }, [startBattleDirect]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenState === 'title' && !showGallery && !showSettings) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startPrologue();
        }
      } else if (screenState === 'playing') {
        const modalOpen =
          showSettingsRef.current ||
          showGalleryRef.current ||
          showShopModalRef.current ||
          showInventoryModalRef.current ||
          showDialogueLogRef.current ||
          showTutorialRef.current;

        if (e.key === 'Escape') {
          e.preventDefault();
          if (showDialogueLogRef.current) {
            setShowDialogueLog(false);
            return;
          }
          if (combatForecastRef.current) {
            setCombatForecast(null);
            return;
          }
          const escAction = resolveTopModalEscape({
            showSettings: showSettingsRef.current,
            showGallery: showGalleryRef.current,
            showShop: showShopModalRef.current,
            showInventory: showInventoryModalRef.current,
            showTutorial: showTutorialRef.current,
          });
          if (escAction === 'close_settings') setShowSettings(false);
          else if (escAction === 'close_gallery') setShowGallery(false);
          else if (escAction === 'close_shop') {
            setShowShopModal(false);
            activeTokyoNpcRef.current = null;
            const pf = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
            const distV = Math.min(
              Math.hypot(pf.x - TOKYO_2C_NPCS.vendor.x, pf.y - TOKYO_2C_NPCS.vendor.y),
              Math.hypot(pf.x - TOKYO_2C_NPCS.stall.x, pf.y - TOKYO_2C_NPCS.stall.y)
            );
            const nextMood = distV < TOKYO_2C_NPCS.vendor.waveRadius ? 'wave' : 'idle';
            tokyoVendorMoodRef.current = nextMood;
            updateExploration((prev) => ({
              ...prev,
              tokyoNpcState: prev.tokyoNpcState
                ? { ...prev.tokyoNpcState, activeNpcId: null, vendorMood: nextMood }
                : prev.tokyoNpcState,
            }));
          } else if (escAction === 'close_inventory') setShowInventoryModal(false);
          else if (escAction === 'close_tutorial') setShowPrologueTutorial(false);
          else setScreenState('paused');
          return;
        }

        if (e.key.toLowerCase() === 'p' && !modalOpen) {
          e.preventDefault();
          setScreenState('paused');
          return;
        }

        // Block background exploration keys whenever a modal overlay is open
        if (modalOpen) return;

        // While chapter banner is visible, Enter/Space skips it without triggering scene input
        if (chapterBannerRef.current) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            skipChapterBanner();
          }
          return;
        }

        const exp = explorationRef.current;
        if (exp.active) {
          if (exp.stage === 'sleeping' && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleWakeUpBunny();
            return;
          }
          if (explorationDialogueRef.current) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              dismissExplorationDialogue();
            }
            return;
          }
          if (exp.stage === 'free_roam') {
            const k = e.key.toLowerCase();
            if (e.key === 'ArrowUp' || k === 'w') {
              e.preventDefault();
              handleDirectionDown('up');
            } else if (e.key === 'ArrowDown' || k === 's') {
              e.preventDefault();
              handleDirectionDown('down');
            } else if (e.key === 'ArrowLeft' || k === 'a') {
              e.preventDefault();
              handleDirectionDown('left');
            } else if (e.key === 'ArrowRight' || k === 'd') {
              e.preventDefault();
              handleDirectionDown('right');
            } else if (e.key === 'Enter' || e.key === ' ' || k === 'e') {
              e.preventDefault();
              handleExplorationInteract();
            }
          }
        } else if (battlePhaseRef.current === 'player') {
          const k = e.key.toLowerCase();
          if (e.key === 'Backspace' || k === 'z') {
            e.preventDefault();
            handleUndoMoveRef.current();
            return;
          }
        }
      } else if (screenState === 'paused') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (showSettingsRef.current) setShowSettings(false);
          else setScreenState('playing');
        } else if (e.key.toLowerCase() === 'p' && !showSettingsRef.current) {
          e.preventDefault();
          setScreenState('playing');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') handleDirectionUp('up');
      else if (e.key === 'ArrowDown' || k === 's') handleDirectionUp('down');
      else if (e.key === 'ArrowLeft' || k === 'a') handleDirectionUp('left');
      else if (e.key === 'ArrowRight' || k === 'd') handleDirectionUp('right');
    };
    const onWindowBlur = () => {
      clearExplorationInputs();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [
    clearExplorationInputs,
    dismissExplorationDialogue,
    handleDirectionDown,
    handleDirectionUp,
    handleExplorationInteract,
    handleWakeUpBunny,
    screenState,
    showGallery,
    showSettings,
    startPrologue,
  ]);

  const enterPrologueTutorialBattle = useCallback(() => {
    activeRunIdRef.current += 1;
    prologueStageRef.current = 'post_battle';
    clearEnemyPhaseTimer();
    cosmicWaveRunningRef.current = false;
    explorationMovingRef.current = false;
    setExplorationDialogue(null);
    updateExploration(INACTIVE_EXPLORATION);
    setTokyoBattleMode(false);
    setPlazaBattleMode(false);
    setZenithBattleMode(false);
    setRooftopBattleMode(false);
    setScene2BVictory(false);
    setCutInData(null);
    setShowInventoryModal(false);
    if (levelUpBannerTimerRef.current !== null) {
      window.clearTimeout(levelUpBannerTimerRef.current);
      levelUpBannerTimerRef.current = null;
    }
    setLevelUpBanner(null);
    setPrologueBattleMode(true);
    setFinalWhiteFade(false);
    updatePrologueVisuals({
      portalTile: null,
      cracksVisible: true,
      sphereMode: 'elevated_chaos',
    });
    renderStateRef.current.map = GOLDEN_HALL_MAP;
    const galaxia: Unit = {
      ...createGalaxiaUnit(),
      hasMoved: false,
    };
    const battleUnits = [galaxia, ...createPrologueBattleEnemies()];
    setUnits(battleUnits);
    unitsRef.current = battleUnits;
    renderStateRef.current.units = battleUnits;
    setTurnNumber(1);
    setMetrics({
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
      coinsEarned: 0,
    });
    setSelectedUnitId('ally_galaxia');
    setActionMode('select');
    setActiveSkill(null);
    setBattleOutcome('victory');
    updateBattlePhase('player');
    setScreenState('playing');
    setShowPrologueTutorial(true);
    renderStateRef.current.cameraTarget = getTacticalCameraTarget(
      galaxia,
      1.04,
      GOLDEN_HALL_MAP.id,
      true
    );
    synthAudio.unlock();
    synthAudio.startBgm('battle');
  }, [
    clearEnemyPhaseTimer,
    setPrologueBattleMode,
    setTokyoBattleMode,
    updateBattlePhase,
    updateExploration,
    updatePrologueVisuals,
  ]);

  const advancePrologue = useCallback(() => {
    const currentBeat = PROLOGUE_SCRIPT[prologueIndex];
    if (currentBeat?.text) {
      synthAudio.playSfx('select');
    }

    // Parte B: inicia a batalha-tutorial jogável (Galática vs Icy, Darcy & Stormy) com modal visual de 4 passos
    if (currentBeat?.startTutorialBattleAfter) {
      enterPrologueTutorialBattle();
      return;
    }

    const nextIdx = prologueIndex + 1;

    if (nextIdx >= PROLOGUE_SCRIPT.length) {
      // Após o clarão branco do Prólogo, iniciar no Quarto da Bunny (Cena 1A)
      startChapter1Scene1A();
      return;
    }

    const nextBeat = PROLOGUE_SCRIPT[nextIdx];
    setPrologueIndex(nextIdx);
    triggerPrologueBeatEffects(nextBeat, activeRunIdRef.current);
  }, [
    enterPrologueTutorialBattle,
    prologueIndex,
    startChapter1Scene1A,
    triggerPrologueBeatEffects,
  ]);

  // Avança automaticamente gatilhos visuais sem fala (Triggers 3, 5 e 9)
  useEffect(() => {
    if (screenState !== 'playing' || battlePhase !== 'prologue') return;
    const beat = PROLOGUE_SCRIPT[prologueIndex];
    if (!beat?.autoAdvanceMs) return;
    const runId = activeRunIdRef.current;
    const timer = window.setTimeout(() => {
      if (activeRunIdRef.current === runId && battlePhaseRef.current === 'prologue') {
        advancePrologue();
      }
    }, beat.autoAdvanceMs);
    return () => window.clearTimeout(timer);
  }, [advancePrologue, battlePhase, prologueIndex, screenState]);

  const skipPrologue = useCallback(() => {
    synthAudio.playSfx('flash');
    const partCIndex = PROLOGUE_SCRIPT.findIndex(
      (b) => b.id === 't4_galaxia_hurt'
    );
    const isStage2 =
      prologueStageRef.current === 'post_battle' ||
      (partCIndex >= 0 && prologueIndex >= partCIndex);
    if (isStage2) {
      // Estágio 2 (durante ou após a batalha-tutorial): avança direto para Capítulo 1 Cena 1A!
      startChapter1Scene1A();
      return;
    }
    // Estágio 1 (cutscene inicial antes da batalha-tutorial): pula para a batalha-tutorial
    enterPrologueTutorialBattle();
  }, [enterPrologueTutorialBattle, prologueIndex, startChapter1Scene1A]);

  const transitionToProloguePartC = useCallback(
    (runId: number) => {
      prologueStageRef.current = 'post_battle';
      setPrologueBattleMode(false);
      setShowPrologueTutorial(false);
      cosmicWaveRunningRef.current = false;
      const partCIndex = PROLOGUE_SCRIPT.findIndex(
        (b) => b.id === 't4_galaxia_hurt'
      );
      const idx = partCIndex >= 0 ? partCIndex : 0;
      const enemies = createPrologueBattleEnemies();
      const darcy: Unit = {
        ...enemies.find((u) => u.templateId === 'darcy')!,
        x: 8,
        y: 6,
        renderX: 8,
        renderY: 6,
        direction: 'up',
      };
      const icy: Unit = {
        ...enemies.find((u) => u.templateId === 'icy')!,
        x: 9,
        y: 5,
        renderX: 9,
        renderY: 5,
        direction: 'up',
      };
      const stormy: Unit = {
        ...enemies.find((u) => u.templateId === 'stormy')!,
        x: 10,
        y: 6,
        renderX: 10,
        renderY: 6,
        direction: 'up',
      };
      const galaxiaCutscene: Unit = {
        ...createGalaxiaUnit(),
        animState: 'damage',
        direction: 'down',
      };
      const partCUnits = [galaxiaCutscene, darcy, icy, stormy];
      setUnits(partCUnits);
      unitsRef.current = partCUnits;
      setSelectedUnitId(null);
      setActionMode('select');
      setActiveSkill(null);
      setPrologueIndex(idx);
      setScreenState('playing');
      updateBattlePhase('prologue');
      triggerPrologueBeatEffects(PROLOGUE_SCRIPT[idx], runId);
    },
    [setPrologueBattleMode, triggerPrologueBeatEffects, updateBattlePhase]
  );

  const triggerCosmicWaveVictory = useCallback(
    async (runId: number) => {
      if (cosmicWaveRunningRef.current) return;
      cosmicWaveRunningRef.current = true;
      setShowPrologueTutorial(false);
      updateBattlePhase('animating');
      setSelectedUnitId(null);
      setActionMode('select');
      setActiveSkill(null);

      // Restaura Galática no altar com aura dourada (evita Game Over!)
      const livingEnemies = unitsRef.current.filter(
        (u) => u.faction === 'enemy' && u.hp > 0
      );
      const baseGalaxia = createGalaxiaUnit();
      const revivedGalaxia: Unit = {
        ...baseGalaxia,
        hp: Math.max(18, Math.round(baseGalaxia.maxHp * 0.25)),
        animState: 'cast',
        animTimer: 0,
        direction: 'down',
        statusEffects: [
          {
            id: 'cosmic_shield',
            label: 'Escudo Cósmico',
            kind: 'buff',
            turnsRemaining: 2,
          },
        ],
      };
      const stagedUnits = [revivedGalaxia, ...livingEnemies];
      setUnits(stagedUnits);
      unitsRef.current = stagedUnits;
      renderStateRef.current.units = stagedUnits;
      renderStateRef.current.cameraTarget = { x: 639, y: 400, zoom: 1.04 };

      emitBurst(revivedGalaxia.x, revivedGalaxia.y, '#FACC15', 38);
      addPopup(revivedGalaxia.x, revivedGalaxia.y, 'ONDA CÓSMICA!', 'crit');
      synthAudio.playSfx('cutin');
      setCutInData({
        unitTemplateId: 'galaxia',
        unitName: revivedGalaxia.name,
        unitTitle: revivedGalaxia.title,
        faction: 'ally',
        skillName: 'Onda Cósmica Dourada!',
        quote: 'Ninguém tocará na Esfera Galáxia!',
        accentColor: '#FACC15',
      });
      await sleep(1500);
      if (activeRunIdRef.current !== runId) {
        cosmicWaveRunningRef.current = false;
        return;
      }
      setCutInData(null);

      // Dispara raios dourados em todas as Trix restantes
      synthAudio.playSfx('flash');
      setWhiteFlashKey((k) => k + 1);
      renderStateRef.current.shakeTrauma = 0.85;
      const newProjectiles: ActiveProjectile[] = livingEnemies.map((en, idx) => ({
        id: `cosmic_wave_${Date.now()}_${idx}`,
        projectileId: 'galatica_suprema_esfera',
        fromX: revivedGalaxia.x,
        fromY: revivedGalaxia.y,
        toX: en.x,
        toY: en.y,
        progress: 0,
        duration: 0.72,
        color: '#FACC15',
        glowColor: '#FEF08A',
      }));
      projectilesRef.current = [...projectilesRef.current, ...newProjectiles];
      renderStateRef.current.projectiles = projectilesRef.current;
      await sleep(740);
      if (activeRunIdRef.current !== runId) {
        cosmicWaveRunningRef.current = false;
        return;
      }

      synthAudio.playSfx('hit');
      for (const en of livingEnemies) {
        emitBurst(en.x, en.y, '#FDE047', 30);
        addPopup(en.x, en.y, 'CRÍTICO -999!', 'crit');
      }
      const defeatedUnits = [
        { ...revivedGalaxia, animState: 'idle' as const },
        ...livingEnemies.map((en) => ({
          ...en,
          hp: 0,
          animState: 'defeat' as const,
          hitFlashTimer: 0.25,
        })),
      ];
      setUnits(defeatedUnits);
      unitsRef.current = defeatedUnits;
      renderStateRef.current.units = defeatedUnits;
      await sleep(700);
      if (activeRunIdRef.current !== runId) {
        cosmicWaveRunningRef.current = false;
        return;
      }

      transitionToProloguePartC(runId);
    },
    [addPopup, emitBurst, transitionToProloguePartC, updateBattlePhase]
  );

  const resolveBattleOutcome = useCallback(
    (outcome: 'victory' | 'defeat', runId: number) => {
      clearEnemyPhaseTimer();
      setCutInData(null);
      setHoveredTile(null);
      setShowPrologueTutorial(false);
      if (outcome === 'victory') {
        if (isPrologueBattleRef.current) {
          // Fluxo obrigatório ao vencer a batalha do Prólogo: sem modal de vitória; dispara imediatamente a cutscene pós-batalha (Triggers 4–9)
          transitionToProloguePartC(runId);
          return;
        }

        if (isPlazaBattleRef.current) {
          const defeatedId = activePlazaMonsterIdRef.current;
          if (defeatedId && !defeatedPlazaMonsterIdsRef.current.includes(defeatedId)) {
            defeatedPlazaMonsterIdsRef.current = [
              ...defeatedPlazaMonsterIdsRef.current,
              defeatedId,
            ];
          }
          activePlazaMonsterIdRef.current = null;
          battleStartCoinsRef.current = null;
          synthAudio.playSfx('victory');
          showExplorationToast('Vitória! Praça limpa por enquanto.', 2600);
          startChapter1Scene2D({
            preserveDefeated: true,
            returnPos: lastPlazaPosRef.current,
          });
          return;
        }

        if (isTokyoBattleRef.current) {
          startChapter1Scene2BVictory();
          return;
        }

        if (isRooftopBattleRef.current) {
          battleStartCoinsRef.current = null;
          ch3ClassroomCompletedRef.current = true;
          ch3DarkPortalActiveRef.current = false;
          ch3PostRooftopActiveRef.current = true;
          synthAudio.playSfx('victory');
          startPostRooftopSceneRef.current();
          return;
        }

        if (isZenithBattleRef.current) {
          battleStartCoinsRef.current = null;
          setZenithBattleMode(false);
          synthAudio.playSfx('victory');
          startChapter2Scene4BRef.current();
          return;
        }

        synthAudio.playSfx('victory');
        setBattleOutcome('victory');
        updateBattlePhase('victory');
        const earnedXp = metricsRef.current.xpEarned ?? 0;
        const earnedCoins = metricsRef.current.coinsEarned ?? 0;
        showExplorationToast(
          earnedXp > 0 || earnedCoins > 0
            ? `Vitória! +${earnedXp} XP · +${earnedCoins} Moedas · Jogo Salvo`
            : 'Vitória! Jogo Salvo',
          2400
        );
        if (overworldUnlockedRef.current) {
          setShowOverworld(true);
        } else {
          setScreenState('title');
          synthAudio.setBgmMode('title_prologue');
        }
        return;
      }

      // Vitória garantida no tutorial do Prólogo: nunca exibe Game Over — dispara Onda Cósmica Dourada!
      if (isPrologueBattleRef.current) {
        void triggerCosmicWaveVictory(runId);
        return;
      }

      // Somente quando as aliadas ficam com HP <= 0 e ainda há inimigos vivos fora do Prólogo
      if (
        (isTokyoBattleRef.current ||
          isPlazaBattleRef.current ||
          isZenithBattleRef.current ||
          isRooftopBattleRef.current) &&
        battleStartCoinsRef.current !== null
      ) {
        const restored = restoreCoinsAfterRetry(battleStartCoinsRef.current, coinsRef.current);
        coinsRef.current = restored;
        setCoins(restored);
        battleStartCoinsRef.current = null;
      }
      setPrologueBattleMode(false);
      synthAudio.playSfx('defeat');
      setBattleOutcome('defeat');
      updateBattlePhase('defeat');
      setScreenState('gameover');
    },
    [
      clearEnemyPhaseTimer,
      setPrologueBattleMode,
      showExplorationToast,
      startChapter1Scene2BVictory,
      startChapter1Scene2D,
      transitionToProloguePartC,
      triggerCosmicWaveVictory,
      updateBattlePhase,
    ]
  );

  // Executa ataque físico ou habilidade mágica (com Cut-In, zoom, AoE 3x3 e efeitos de 3 frames)
  const executeCombatAction = useCallback(
    async (
      attackerId: string,
      targetId: string,
      kind: 'melee' | 'skill',
      skill?: Skill,
      targetTileOverride?: GridPoint
    ) => {
      const runId = activeRunIdRef.current;
      const attacker = unitsRef.current.find((u) => u.id === attackerId);
      const target = unitsRef.current.find((u) => u.id === targetId);
      const centerTile: GridPoint | null =
        targetTileOverride ?? (target ? { x: target.x, y: target.y } : null);
      if (!attacker || !centerTile) return;
      if (kind !== 'skill' || skill?.type !== 'aoe') {
        if (!target) return;
      }

      const activeMap = isRooftopBattleRef.current
        ? JUUBAN_TELHADO_MAP
        : isZenithBattleRef.current
        ? ZENITH_BATTLE_MAP
        : isPlazaBattleRef.current
        ? PLAZA_BATTLE_MAP
        : isTokyoBattleRef.current
        ? TOKYO_BATTLE_MAP
        : GOLDEN_HALL_MAP;

      updateBattlePhase('animating');
      setActionMode('select');
      setActiveSkill(null);

      // Foca câmera suave entre atacante e alvo com zoom
      const midPoint = {
        x: (attacker.x + centerTile.x) / 2,
        y: (attacker.y + centerTile.y) / 2,
      };
      const wMid = tileToWorld(midPoint, activeMap.id);
      const isCompactArena =
        activeMap.id === 'rua_toquio_battle' ||
        activeMap.id === 'praca_comercial_battle' ||
        activeMap.id === 'plataforma_zenite_battle' ||
        activeMap.id === 'escola_telhado_battle';
      renderStateRef.current.cameraTarget = {
        x: isCompactArena ? 640 + (wMid.x - 640) * 0.25 : wMid.x,
        y: isCompactArena ? 410 + (wMid.y - 410) * 0.22 : wMid.y,
        zoom: isCompactArena ? 1.16 : 1.38,
      };

      const faceDir = getFaceDirection(attacker, centerTile, attacker.direction);
      const speedMode = attacker.faction === 'enemy' ? settingsRef.current.enemySpeed ?? 1 : 1;

      // Cut-in cinematográfico HD: habilidades supremas (incluindo Fulgor Aquático e Tempestade de Dados)
      // e assinatura de ataque do Robô de Zênite disparam PRIMEIRO antes da animação VFX
      const isZenithSupremeCutIn =
        kind === 'skill' &&
        skill &&
        (skill.id === 'mercury_fulgor_aquatico' || skill.id === 'tecna_tempestade_dados');
      const isZenithSignatureCutIn =
        kind === 'skill' &&
        skill &&
        !skill.isSupreme &&
        !isZenithSupremeCutIn &&
        attacker.templateId === 'zenith_robot';
      if (
        kind === 'skill' &&
        skill &&
        (skill.isSupreme || isZenithSupremeCutIn || isZenithSignatureCutIn)
      ) {
        synthAudio.playSfx(isZenithSignatureCutIn ? 'cutin_zenith' : 'cutin');
        setCutInData({
          unitTemplateId: attacker.templateId,
          unitName: attacker.name,
          unitTitle: attacker.title,
          faction: attacker.faction,
          skillName: skill.name,
          quote: skill.quote,
          accentColor: getCutInAccentColor(attacker.templateId),
        });
        await sleep(
          scaleEnemyDelay(isZenithSignatureCutIn ? 920 : 1280, speedMode)
        );
        if (activeRunIdRef.current !== runId) return;
        setCutInData(null);
      }

      // Animação de golpe / conjuração sincronizada imediatamente no canvas
      const animPose =
        kind === 'melee' || skill?.castPose === 'melee'
          ? ('melee' as const)
          : skill?.castPose === 'shield' || skill?.type === 'heal'
          ? ('cheer' as const)
          : skill?.castPose === 'dash'
          ? ('jump' as const)
          : ('cast' as const);
      const castingUnits = unitsRef.current.map((u) =>
        u.id === attacker.id
          ? {
              ...u,
              direction: faceDir,
              animState: animPose,
              animTimer: 0,
            }
          : u
      );
      setUnits(castingUnits);
      unitsRef.current = castingUnits;
      renderStateRef.current.units = castingUnits;

      if (kind === 'melee') {
        synthAudio.playSfx('melee');
        await sleep(scaleEnemyDelay(360, speedMode));
      } else if (skill) {
        const sfxToPlay =
          skill.type === 'heal'
            ? 'cast'
            : getSkillSpecificSfx(attacker.templateId, skill.id);
        synthAudio.playSfx(sfxToPlay);
        if (skill.isSelfBuff) {
          window.setTimeout(() => synthAudio.playSfx('guard_shield'), 90);
        }
        const projSpec =
          PROJECTILE_ASSETS[skill.projectileId] ??
          PROJECTILE_ASSETS.galatica_orbe_estelar;
        const isSixFrameZenithVfx = isSixFrameMagentaVfx(
          projSpec.chromaKey,
          projSpec.frames
        );
        const isFast75MsVfx =
          projSpec.id.startsWith('jupiter_') ||
          projSpec.id.startsWith('stella_') ||
          projSpec.id.startsWith('sailormoon_') ||
          projSpec.id.startsWith('galatica_') ||
          projSpec.id.startsWith('darcy_') ||
          projSpec.id.startsWith('icy_') ||
          projSpec.id.startsWith('stormy_');
        // 6 quadros × 75ms = 0.45s (Júpiter, Stella, Sailor Moon, Galática & Trix) | 6 × 80ms = 0.48s (Zênite)
        const baseDuration = isSixFrameZenithVfx
          ? isFast75MsVfx
            ? 0.45
            : 0.48
          : skill.isSupreme
          ? 0.88
          : projSpec.smooth
          ? projSpec.renderMode === 'area_impact'
            ? 0.78
            : 0.68
          : projSpec.renderMode === 'area_impact'
          ? 0.56
          : 0.42;
        const projDuration =
          !isSixFrameZenithVfx && speedMode === 2
            ? Math.max(0.24, baseDuration * 0.58)
            : baseDuration;
        const nowStamp = Date.now();
        // Firewall Hexagonal e Égide da Galáxia exibem o domo simultaneamente na conjuradora e cada aliada adjacente
        const shieldTargets =
          skill.id === 'tecna_firewall_digital' ||
          skill.id === 'galatica_egide_galaxia'
            ? unitsRef.current.filter(
                (u) =>
                  u.faction === attacker.faction &&
                  u.hp > 0 &&
                  Math.abs(u.x - attacker.x) + Math.abs(u.y - attacker.y) <= 1
              )
            : [];
        const newProjectiles =
          shieldTargets.length > 0
            ? shieldTargets.map((ally, idx) => ({
                id: `${nowStamp}_${idx}`,
                projectileId: skill.projectileId,
                fromX: attacker.x,
                fromY: attacker.y,
                toX: ally.x,
                toY: ally.y,
                progress: 0,
                duration: projDuration,
                color: projSpec.color,
                glowColor: projSpec.glowColor,
              }))
            : [
                {
                  id: `${nowStamp}`,
                  projectileId: skill.projectileId,
                  fromX: attacker.x,
                  fromY: attacker.y,
                  toX: centerTile.x,
                  toY: centerTile.y,
                  progress: 0,
                  duration: projDuration,
                  color: projSpec.color,
                  glowColor: projSpec.glowColor,
                },
              ];
        projectilesRef.current = [...projectilesRef.current, ...newProjectiles];
        renderStateRef.current.projectiles = projectilesRef.current;

        // Sincronia de impacto no frame 2 de 6 (~150ms) para as magias solares da Stella
        if (projSpec.id === 'stella_flash_solar') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 260,
              durationMs: 260,
              alpha: 0.44,
              color: '#FFD700',
            };
          }, 150);
        } else if (projSpec.id === 'stella_explosao_solar') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            // trauma 0.475 / 1.9 = exatamente 250ms de tremor suave
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.475
            );
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 320,
              durationMs: 320,
              alpha: 0.36,
              color: '#FFD700',
            };
          }, 150);
        } else if (projSpec.id === 'sailormoon_suprema_prisma') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            // trauma 0.475 / 1.9 = exatamente 250ms de tremor suave + flash prismático
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.475
            );
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 320,
              durationMs: 320,
              alpha: 0.38,
              color: '#F5D0FE',
            };
          }, 150);
        } else if (projSpec.id === 'galatica_suprema_esfera') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            // trauma 0.532 / 1.9 = exatamente 280ms de tremor suave + pulso dourado-índigo
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.532
            );
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 360,
              durationMs: 360,
              alpha: 0.42,
              color: '#4F46E5',
            };
          }, 150);
        } else if (projSpec.id === 'darcy_eclipse_trevas') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            // trauma 0.494 / 1.9 = exatamente 260ms de tremor + flash índigo-escuro no frame 2 de 6
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.494
            );
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 320,
              durationMs: 320,
              alpha: 0.46,
              color: '#312E81',
            };
          }, 150);
        } else if (projSpec.id === 'icy_nevasca_absoluta') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            // trauma 0.513 / 1.9 = exatamente 270ms de tremor + flash ciano-gelo no frame 2 de 6
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.513
            );
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 340,
              durationMs: 340,
              alpha: 0.44,
              color: '#38BDF8',
            };
          }, 150);
        } else if (projSpec.id === 'stormy_furia_furacao') {
          window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            // trauma 0.532 / 1.9 = exatamente 280ms de tremor + flash elétrico índigo-dourado no frame 2 de 6
            renderStateRef.current.shakeTrauma = Math.max(
              renderStateRef.current.shakeTrauma,
              0.532
            );
            renderStateRef.current.solarFlashSignal = {
              until: performance.now() + 260,
              durationMs: 260,
              alpha: 0.44,
              color: '#6366F1',
            };
            window.setTimeout(() => {
              if (activeRunIdRef.current !== runId) return;
              renderStateRef.current.solarFlashSignal = {
                until: performance.now() + 180,
                durationMs: 180,
                alpha: 0.3,
                color: '#FDE047',
              };
            }, 90);
          }, 150);
        }

        await sleep(Math.round(projDuration * 1000));
      }

      if (activeRunIdRef.current !== runId) return;

      const latestAttacker =
        unitsRef.current.find((u) => u.id === attackerId) ?? attacker;

      const tutorialNoRewards = isPrologueBattleRef.current;
      const enemyDamageMultiplier = getDifficultyDamageMultiplier(
        settingsRef.current.difficulty ?? 'normal'
      );
      let result = null;
      if (kind === 'skill' && skill && skill.type === 'aoe') {
        const aoeSpec = PROJECTILE_ASSETS[skill.projectileId];
        result = resolveAoeStrike(
          unitsRef.current,
          latestAttacker,
          centerTile,
          skill,
          activeMap,
          aoeSpec?.color ?? '#FACC15',
          Math.random,
          { disableRewards: tutorialNoRewards, enemyDamageMultiplier }
        );
        synthAudio.playSfx(result.defeatedCount > 0 ? 'enemy_defeat' : 'hit');
      } else if (kind === 'skill' && skill && skill.type === 'heal' && target) {
        const latestTarget = unitsRef.current.find((u) => u.id === target.id) ?? target;
        result = resolveHealAction(unitsRef.current, latestAttacker, latestTarget, skill, activeMap);
        synthAudio.playSfx('heal');
      } else if (target) {
        const latestTarget = unitsRef.current.find((u) => u.id === target.id) ?? target;
        result = resolveSingleTargetStrike(
          unitsRef.current,
          latestAttacker,
          latestTarget,
          kind,
          activeMap,
          skill,
          Math.random,
          { disableRewards: tutorialNoRewards, enemyDamageMultiplier }
        );
        synthAudio.playSfx(result.defeatedCount > 0 ? 'enemy_defeat' : 'hit');
      }

      if (!result) return;

      if (result.popups.some((p) => p.kind === 'crit')) {
        synthAudio.playSfx('critical_hit');
      }

      const hasCrit = result.popups.some((p) => p.kind === 'crit');
      const isHealImpact = kind === 'skill' && skill?.type === 'heal';
      const isDefeatImpact = result.defeatedCount > 0;
      const impactIntensity = isHealImpact
        ? 'heal'
        : isDefeatImpact
        ? 'defeat'
        : hasCrit
        ? 'crit'
        : 'normal';
      const impactColor = isHealImpact
        ? '#34D399'
        : isDefeatImpact
        ? '#FB7185'
        : hasCrit
        ? '#FACC15'
        : '#FDA4AF';
      const impactAnchor =
        result.bursts[0] ?? (target ? { x: target.x, y: target.y } : centerTile);
      const impactDurationMs = isDefeatImpact ? 520 : hasCrit ? 460 : 380;
      const nowPerf = performance.now();
      renderStateRef.current.impactFeedbackSignal = {
        id: nowPerf + Math.random(),
        x: impactAnchor.x,
        y: impactAnchor.y,
        color: impactColor,
        intensity: impactIntensity,
        until: nowPerf + impactDurationMs,
        durationMs: impactDurationMs,
      };
      if (!isHealImpact && (isDefeatImpact || hasCrit)) {
        renderStateRef.current.hitstopUntil = nowPerf + (isDefeatImpact ? 76 : 54);
      }

      const traumaFloor = isDefeatImpact ? 0.58 : hasCrit ? 0.48 : 0;
      const finalTrauma = Math.max(result.shakeTrauma, traumaFloor);
      if (finalTrauma > 0) {
        renderStateRef.current.shakeTrauma = finalTrauma;
      }
      for (const b of result.bursts) {
        emitBurst(b.x, b.y, b.color, b.count);
      }
      for (const p of result.popups) {
        addPopup(p.x, p.y, p.text, p.kind);
      }

      let nextUnits = result.nextUnits;
      if (latestAttacker.faction === 'ally' && !(kind === 'skill' && skill?.type === 'heal')) {
        if (!tutorialNoRewards && result.coinsGained > 0) {
          setCoins((c) => c + result!.coinsGained);
          window.setTimeout(() => synthAudio.playSfx('coin'), 170);
        }
        let gainedXpThisAction = 0;
        let levelUpsThisAction: Array<{ heroId: HeroId; levelsGained: number }> = [];
        if (!tutorialNoRewards && result.xpGained > 0) {
          gainedXpThisAction = result.xpGained;
          const prevProg = heroProgressRef.current;
          const xpRes = grantPartyXp(prevProg, result.xpGained);
          levelUpsThisAction = xpRes.levelUps.map((lv) => ({
            heroId: lv.heroId,
            levelsGained: lv.levelsGained,
          }));
          heroProgressRef.current = xpRes.progress;
          setHeroProgress(xpRes.progress);
          nextUnits = nextUnits.map((u) => {
            if (u.faction !== 'ally') return u;
            const prevEntry =
              u.templateId === 'sailor_moon' || u.templateId === 'bunny_civil'
                ? prevProg.bunny
                : u.templateId === 'stella_winx' || u.templateId === 'stella_civil'
                ? prevProg.stella
                : u.templateId === 'sailor_mercury' || u.templateId === 'ami_civil'
                ? prevProg.ami
                : u.templateId === 'tecna_winx'
                ? prevProg.tecna
                : u.templateId === 'sailor_jupiter' || u.templateId === 'makoto_civil'
                ? prevProg.makoto
                : undefined;
            return syncUnitWithHeroProgress(u, xpRes.progress, {
              restoreFullOnLevelUp: true,
              previousEntry: prevEntry,
            });
          });
          if (xpRes.levelUps.length > 0) {
            window.setTimeout(() => synthAudio.playSfx('level_up'), 260);
            showLevelUpBanner(xpRes.levelUps);
            for (const hero of nextUnits) {
              if (
                hero.faction === 'ally' &&
                hero.hp > 0 &&
                (hero.templateId === 'sailor_moon' ||
                  hero.templateId === 'stella_winx' ||
                  hero.templateId === 'sailor_mercury' ||
                  hero.templateId === 'tecna_winx' ||
                  hero.templateId === 'sailor_jupiter')
              ) {
                emitBurst(hero.x, hero.y, '#FACC15', 22);
                addPopup(hero.x, hero.y, 'LEVEL UP!', 'crit');
              }
            }
          }
        }
        setMetrics((m) => {
          const nextLevelUps =
            levelUpsThisAction.length > 0
              ? { ...(m.levelUpsByHero ?? {}) }
              : m.levelUpsByHero;
          if (nextLevelUps) {
            for (const lv of levelUpsThisAction) {
              nextLevelUps[lv.heroId] = (nextLevelUps[lv.heroId] ?? 0) + lv.levelsGained;
            }
          }
          return {
            ...m,
            damageDealt: m.damageDealt + result!.totalDamage,
            skillsCast: m.skillsCast + (kind === 'skill' ? 1 : 0),
            enemiesDefeated: m.enemiesDefeated + result!.defeatedCount,
            coinsEarned: tutorialNoRewards
              ? m.coinsEarned ?? 0
              : (m.coinsEarned ?? 0) + result!.coinsGained,
            xpEarned: tutorialNoRewards
              ? m.xpEarned ?? 0
              : (m.xpEarned ?? 0) + gainedXpThisAction,
            levelUpsByHero: nextLevelUps,
          };
        });
      }

      setUnits(nextUnits);
      unitsRef.current = nextUnits;
      await sleep(scaleEnemyDelay(460, speedMode));
      if (activeRunIdRef.current !== runId) return;

      // Remove unidades derrotadas após transição visual
      const cleanedUnits = nextUnits
        .filter((u) => u.hp > 0)
        .map((u) => ({
          ...u,
          animState: 'idle' as const,
        }));
      setUnits(cleanedUnits);
      unitsRef.current = cleanedUnits;

      // Mantém zoom tático focado na arena / personagem ativo
      const focusAfter =
        cleanedUnits.find((u) => u.id === latestAttacker.id) ??
        cleanedUnits.find((u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed) ??
        cleanedUnits.find((u) => u.faction === 'ally' && u.hp > 0) ??
        null;
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        focusAfter,
        1.28,
        activeMap.id,
        isPrologueBattleRef.current
      );

      const outcome = checkBattleOutcome(cleanedUnits);
      if (outcome === 'victory' || outcome === 'defeat') {
        resolveBattleOutcome(outcome, runId);
        return;
      }
    },
    [addPopup, emitBurst, resolveBattleOutcome, showLevelUpBanner, updateBattlePhase]
  );

  // Fase do Inimigo automática com IA tática e regeneração +10 MP no retorno ao jogador
  const runEnemyPhase = useCallback(async () => {
    const runId = activeRunIdRef.current;
    clearEnemyPhaseTimer();

    const initialOutcome = checkBattleOutcome(unitsRef.current);
    if (initialOutcome === 'victory' || initialOutcome === 'defeat') {
      resolveBattleOutcome(initialOutcome, runId);
      return;
    }

    updateBattlePhase('enemy');
    synthAudio.playSfx('tactical_turn_enemy');
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);

    // +10 MP automático no início do turno inimigo
    const regenResult = startFactionTurn(unitsRef.current, 'enemy');
    setUnits(regenResult.units);
    unitsRef.current = regenResult.units;
    for (const ev of regenResult.regenEvents) {
      addPopup(ev.x, ev.y, `+${ev.amount} MP`, 'mp');
    }

    const enemySpeed = settingsRef.current.enemySpeed ?? 1;
    await sleep(scaleEnemyDelay(550, enemySpeed));
    if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;

    const enemyIds = unitsRef.current
      .filter((u) => u.faction === 'enemy' && u.hp > 0)
      .map((u) => u.id);

    const activeMap = isRooftopBattleRef.current
      ? JUUBAN_TELHADO_MAP
      : isZenithBattleRef.current
      ? ZENITH_BATTLE_MAP
      : isPlazaBattleRef.current
      ? PLAZA_BATTLE_MAP
      : isTokyoBattleRef.current
      ? TOKYO_BATTLE_MAP
      : GOLDEN_HALL_MAP;

    const targetFocusCounts: Record<string, number> = {};
    const currentDifficulty = settingsRef.current.difficulty ?? 'normal';

    for (const enemyId of enemyIds) {
      if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;
      const enemy = unitsRef.current.find((u) => u.id === enemyId);
      if (!enemy || enemy.hp <= 0) continue;

      if (
        enemy.stunned ||
        enemy.statusEffects?.some((st) => st.id === 'paralyzed' || st.id === 'freeze')
      ) {
        const isFrozen = Boolean(
          enemy.statusEffects?.some((st) => st.id === 'freeze')
        );
        const isParalyzed = Boolean(
          enemy.statusEffects?.some((st) => st.id === 'paralyzed')
        );
        addPopup(
          enemy.x,
          enemy.y,
          isFrozen ? 'CONGELADO!' : isParalyzed ? 'PARALISADO!' : 'ATORDOADO!',
          'system'
        );
        setUnits((prev) =>
          prev.map((u) =>
            u.id === enemy.id
              ? {
                  ...u,
                  stunned: false,
                  statusEffects: u.statusEffects?.filter(
                    (st) => st.id !== 'paralyzed' && st.id !== 'freeze'
                  ),
                  hasActed: true,
                }
              : u
          )
        );
        await sleep(scaleEnemyDelay(460, enemySpeed));
        continue;
      }

      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        enemy,
        1.26,
        activeMap.id
      );

      const decision = chooseEnemyAction(
        enemy,
        unitsRef.current,
        activeMap,
        { difficulty: currentDifficulty, targetFocusCounts }
      );

      if (decision.moveTo.x !== enemy.x || decision.moveTo.y !== enemy.y) {
        const path = findPath(
          enemy,
          decision.moveTo.x,
          decision.moveTo.y,
          unitsRef.current,
          activeMap
        );
        await animateWalk(enemy.id, path);
        if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;
      }

      if (decision.action !== 'wait' && decision.targetId) {
        if (decision.skill?.type !== 'heal') {
          recordEnemyTargetFocus(targetFocusCounts, decision.targetId);
        }
        await executeCombatAction(
          enemy.id,
          decision.targetId,
          decision.action,
          decision.skill
        );
        const latestPhase = getBattlePhase();
        if (
          activeRunIdRef.current !== runId ||
          latestPhase === 'victory' ||
          latestPhase === 'defeat' ||
          latestPhase === 'chapter1_2b_victory' ||
          latestPhase === 'chapter1_2c' ||
          latestPhase === 'chapter1_2d' ||
          latestPhase === 'chapter1_2e' ||
          latestPhase === 'chapter1_3a' ||
          latestPhase === 'chapter3_school' ||
          latestPhase === 'chapter4_crown' ||
          latestPhase === 'prologue' ||
          latestPhase === 'prologue_end'
        ) {
          return;
        }
        updateBattlePhase('enemy');
      } else {
        setUnits((prev) =>
          prev.map((u) => (u.id === enemy.id ? { ...u, hasActed: true } : u))
        );
      }

      await sleep(scaleEnemyDelay(220, enemySpeed));
    }

    if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;

    const postEnemyOutcome = checkBattleOutcome(unitsRef.current);
    if (postEnemyOutcome === 'victory' || postEnemyOutcome === 'defeat') {
      resolveBattleOutcome(postEnemyOutcome, runId);
      return;
    }

    // Eventos narrativos do Telhado (Cena 5C): Fim do Turno 1 (Tecna/Ami + 2 Lacaios) e Fim do Turno 2 (Makoto -> Sailor Júpiter)
    if (isRooftopBattleRef.current && rooftopStageRef.current === 0) {
      rooftopStageRef.current = 1;
      updateBattlePhase('animating');
      const tecnaTile = findFreeRooftopTile(unitsRef.current, [
        { x: 0, y: 1 },
        { x: 0, y: 2 },
        { x: 1, y: 2 },
        { x: 0, y: 0 },
      ]);
      const amiTile = findFreeRooftopTile(
        [
          ...unitsRef.current,
          { ...createTecnaCivilUnit(tecnaTile.x, tecnaTile.y), id: '_tmp_t' },
        ],
        [
          { x: 0, y: 3 },
          { x: 0, y: 4 },
          { x: 1, y: 3 },
          { x: 0, y: 5 },
        ]
      );
      const lunaTile = findFreeRooftopTile(
        [
          ...unitsRef.current,
          { ...createTecnaCivilUnit(tecnaTile.x, tecnaTile.y), id: '_tmp_t' },
          { ...createAmiCivilUnit(amiTile.x, amiTile.y), id: '_tmp_a' },
        ],
        [
          { x: 0, y: 2 },
          { x: 0, y: 4 },
          { x: 1, y: 2 },
        ]
      );
      const tecnaCivil: Unit = {
        ...hydrateFreshHeroFromProgress(
          createTecnaCivilUnit(tecnaTile.x, tecnaTile.y),
          heroProgressRef.current
        ),
        direction: 'right',
      };
      const amiCivil: Unit = {
        ...hydrateFreshHeroFromProgress(
          createAmiCivilUnit(amiTile.x, amiTile.y),
          heroProgressRef.current
        ),
        direction: 'right',
      };
      const lunaUnit: Unit = {
        ...createLunaUnit(lunaTile.x, lunaTile.y),
        templateId: 'luna_clean',
        direction: 'right',
      };
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('flash');
      emitBurst(tecnaTile.x, tecnaTile.y, '#4ADE80', 22);
      emitBurst(amiTile.x, amiTile.y, '#38BDF8', 22);
      const arrivalList = [...unitsRef.current, tecnaCivil, amiCivil, lunaUnit];
      setUnits(arrivalList);
      unitsRef.current = arrivalList;
      renderStateRef.current.units = arrivalList;
      await sleep(320);
      if (activeRunIdRef.current !== runId) return;

      const s1 = await showRooftopDialogueLine(
        {
          speakerId: 'stella_winx',
          speakerName: 'Stella',
          speakerTitle: 'Fada do Sol',
          portraitMood: 'neutral',
          text: 'Tecna?! Que bom que você está aqui!',
        },
        runId
      );
      if (!s1) return;
      const t1 = await showRooftopDialogueLine(
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'battle',
          text: 'Finalmente te encontrei, Stella! Mas agora vamos acabar com essa bruxa de vez!',
        },
        runId
      );
      if (!t1) return;

      const amiOk = await playRooftopTransformOverlay(runId, {
        targetTemplateId: 'ami_civil',
        sheetId: 'sailor_mercury_transform',
        vfxId: null,
        totalFrames: 9,
        glowColor: '#38BDF8',
        vignetteColor: '#0C4A6E',
      });
      if (!amiOk) return;
      const sailorMercury: Unit = {
        ...hydrateFreshHeroFromProgress(
          createSailorMercuryUnit(amiTile.x, amiTile.y),
          heroProgressRef.current
        ),
        direction: 'right',
      };
      // Ami assume imediatamente sua forma Sailor Mercury enquanto Tecna inicia sua transformação
      const afterAmiJoin = unitsRef.current.map((u) =>
        u.id === amiCivil.id ? sailorMercury : u
      );
      setUnits(afterAmiJoin);
      unitsRef.current = afterAmiJoin;
      renderStateRef.current.units = afterAmiJoin;

      const tTransformLine = await showRooftopDialogueLine(
        {
          speakerId: 'tecna_civil',
          speakerName: 'Tecna',
          speakerTitle: 'Fada da Tecnologia',
          portraitMood: 'battle',
          text: 'Magic Winx!',
        },
        runId
      );
      if (!tTransformLine) return;

      const tecnaOk = await playRooftopTransformOverlay(runId, {
        targetTemplateId: 'tecna_civil',
        sheetId: 'tecna_winx_transform',
        vfxId: null,
        totalFrames: 6,
        glowColor: '#2DD4BF',
        vignetteColor: '#042F2E',
      });
      if (!tecnaOk) return;

      const tecnaWinx: Unit = {
        ...hydrateFreshHeroFromProgress(
          createTecnaWinxUnit(tecnaTile.x, tecnaTile.y),
          heroProgressRef.current
        ),
        direction: 'right',
      };
      const afterHeroJoin = unitsRef.current
        .filter((u) => u.id !== lunaUnit.id)
        .map((u) => (u.id === tecnaCivil.id ? tecnaWinx : u));
      const lac3Tile = findFreeRooftopTile(afterHeroJoin, [
        { x: 9, y: 1 },
        { x: 8, y: 0 },
        { x: 7, y: 0 },
        { x: 9, y: 2 },
      ]);
      const lacaio3: Unit = {
        ...createShadowFiendUnit(3, lac3Tile.x, lac3Tile.y),
        name: 'Lacaio Sombrio 3',
        hp: 62,
        maxHp: 62,
        direction: 'left',
      };
      const lac4Tile = findFreeRooftopTile([...afterHeroJoin, lacaio3], [
        { x: 9, y: 4 },
        { x: 8, y: 5 },
        { x: 7, y: 5 },
        { x: 9, y: 3 },
      ]);
      const lacaio4: Unit = {
        ...createShadowFiendUnit(4, lac4Tile.x, lac4Tile.y),
        name: 'Lacaio Sombrio 4',
        hp: 62,
        maxHp: 62,
        direction: 'left',
      };
      emitBurst(lac3Tile.x, lac3Tile.y, '#C084FC', 18);
      emitBurst(lac4Tile.x, lac4Tile.y, '#C084FC', 18);
      const stage1Units = [...afterHeroJoin, lacaio3, lacaio4];
      setUnits(stage1Units);
      unitsRef.current = stage1Units;
      renderStateRef.current.units = stage1Units;
      addPopup(lac3Tile.x, lac3Tile.y, 'REFORÇO!', 'system');
      addPopup(lac4Tile.x, lac4Tile.y, 'REFORÇO!', 'system');
      await sleep(360);
      if (activeRunIdRef.current !== runId) return;
    } else if (isRooftopBattleRef.current && rooftopStageRef.current === 1) {
      rooftopStageRef.current = 2;
      updateBattlePhase('animating');
      const makotoTile = findFreeRooftopTile(unitsRef.current, [
        { x: 2, y: 3 },
        { x: 2, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 2 },
        { x: 1, y: 3 },
      ]);
      const makotoCivil: Unit = {
        ...hydrateFreshHeroFromProgress(
          createMakotoCivilUnit(makotoTile.x, makotoTile.y),
          heroProgressRef.current
        ),
        direction: 'right',
      };
      const lunaTile = findFreeRooftopTile([...unitsRef.current, makotoCivil], [
        { x: Math.max(0, makotoTile.x - 1), y: makotoTile.y },
        { x: makotoTile.x, y: Math.min(JUUBAN_TELHADO_MAP.rows - 1, makotoTile.y + 1) },
        { x: 0, y: 4 },
      ]);
      const lunaUnit: Unit = {
        ...createLunaUnit(lunaTile.x, lunaTile.y),
        templateId: 'luna_clean',
        direction: 'right',
      };
      const withMakoto = [...unitsRef.current, makotoCivil, lunaUnit];
      setUnits(withMakoto);
      unitsRef.current = withMakoto;
      renderStateRef.current.units = withMakoto;

      const m1 = await showRooftopDialogueLine(
        {
          speakerId: 'makoto_civil',
          speakerName: 'Makoto Kino (Civil)',
          speakerTitle: 'Estudante Transferida · Escola Juuban',
          portraitMood: 'neutral',
          text: 'Bunny! Você deixou cair o seu lenço na escada — vim devolver… Ei! O que está acontecendo aqui?!',
        },
        runId
      );
      if (!m1) return;

      // Darcy dispara um raio sombrio contra Makoto para preparar sua fuga
      const darcyUnit = unitsRef.current.find((u) => u.templateId === 'darcy' && u.hp > 0);
      if (darcyUnit) {
        synthAudio.playSfx('cast');
        emitBurst(makotoTile.x, makotoTile.y, '#C084FC', 26);
        addPopup(makotoTile.x, makotoTile.y, '-18', 'damage');
        renderStateRef.current.shakeTrauma = 0.42;
        setUnits((prev) =>
          prev.map((u) =>
            u.id === makotoCivil.id
              ? { ...u, hitFlashTimer: 0.25, animState: 'damage' as const }
              : u
          )
        );
        await sleep(520);
        if (activeRunIdRef.current !== runId) return;
      }

      const l1 = await showRooftopDialogueLine(
        {
          speakerId: 'luna_clean',
          speakerName: 'Luna',
          speakerTitle: 'Conselheira Lunar',
          portraitMood: 'battle',
          text: 'Makoto, pegue esta Caneta de Transformação! Você também é uma Guerreira Sailor!',
        },
        runId
      );
      if (!l1) return;

      const merc = await showRooftopDialogueLine(
        {
          speakerId: 'sailor_mercury',
          speakerName: 'Sailor Mercury',
          speakerTitle: 'Guerreira da Água',
          portraitMood: 'battle',
          text: "Grita: 'Pelo poder de Júpiter, Make UP!'",
        },
        runId
      );
      if (!merc) return;

      const m2 = await showRooftopDialogueLine(
        {
          speakerId: 'makoto_civil',
          speakerName: 'Makoto Kino (Civil)',
          speakerTitle: 'Despertar de Júpiter',
          portraitMood: 'cutin',
          text: 'Pelo poder de Júpiter, Make UP!',
        },
        runId
      );
      if (!m2) return;

      const jupOk = await playRooftopTransformOverlay(runId, {
        targetTemplateId: 'makoto_civil',
        sheetId: 'sailor_jupiter_transform',
        vfxId: null,
        totalFrames: 9,
        glowColor: '#4ADE80',
        vignetteColor: '#0B0F26',
        scale: 1.54,
        centerPx: { x: 640, y: 545 },
      });
      if (!jupOk) return;

      const sailorJupiter: Unit = {
        ...hydrateFreshHeroFromProgress(
          createSailorJupiterUnit(makotoTile.x, makotoTile.y),
          heroProgressRef.current
        ),
        hasMoved: false,
        hasActed: false,
        direction: 'right',
      };
      emitBurst(makotoTile.x, makotoTile.y, '#4ADE80', 30);
      emitBurst(makotoTile.x, makotoTile.y, '#FDE047', 24);
      const awakenedUnits = unitsRef.current
        .filter((u) => u.id !== lunaUnit.id)
        .map((u) => (u.id === makotoCivil.id ? sailorJupiter : u));
      setUnits(awakenedUnits);
      unitsRef.current = awakenedUnits;
      renderStateRef.current.units = awakenedUnits;
      showExplorationToast('Sailor Júpiter entrou na batalha!', 2600);
      await sleep(320);
      if (activeRunIdRef.current !== runId) return;
    }

    // Volta para a Fase do Jogador +10 MP automático para todas as aliadas
    const nextTurn = turnNumber + 1;
    const prevDisabledById = new Map<string, 'freeze' | 'paralyzed' | 'stun'>();
    for (const u of unitsRef.current) {
      if (u.faction !== 'ally' || u.hp <= 0) continue;
      if (u.statusEffects?.some((st) => st.id === 'freeze')) {
        prevDisabledById.set(u.id, 'freeze');
      } else if (u.statusEffects?.some((st) => st.id === 'paralyzed')) {
        prevDisabledById.set(u.id, 'paralyzed');
      } else if (u.stunned) {
        prevDisabledById.set(u.id, 'stun');
      }
    }
    const playerStartRaw = startFactionTurn(unitsRef.current, 'ally');
    const disabledAllies = playerStartRaw.units.filter(
      (u) =>
        u.faction === 'ally' &&
        u.hp > 0 &&
        (u.stunned ||
          u.statusEffects?.some((st) => st.id === 'paralyzed' || st.id === 'freeze'))
    );
    const playerUnits =
      disabledAllies.length > 0
        ? playerStartRaw.units.map((u) =>
            disabledAllies.some((p) => p.id === u.id)
              ? {
                  ...u,
                  stunned: false,
                  statusEffects: u.statusEffects?.filter(
                    (st) => st.id !== 'paralyzed' && st.id !== 'freeze'
                  ),
                  hasMoved: true,
                  hasActed: true,
                }
              : u
          )
        : playerStartRaw.units;
    for (const p of disabledAllies) {
      const reason = prevDisabledById.get(p.id);
      addPopup(
        p.x,
        p.y,
        reason === 'freeze'
          ? 'CONGELADA!'
          : reason === 'paralyzed'
          ? 'PARALISADA!'
          : 'ATORDOADA!',
        'system'
      );
    }
    setUnits(playerUnits);
    unitsRef.current = playerUnits;
    setTurnNumber(nextTurn);
    synthAudio.playSfx('tactical_turn_ally');
    const updatedMetrics: BattleMetrics = { ...metricsRef.current, turns: nextTurn };
    metricsRef.current = updatedMetrics;
    setMetrics(updatedMetrics);
    saveProgress(playerUnits, nextTurn, updatedMetrics, {
      isTokyoBattle: isTokyoBattleRef.current,
      isPlazaBattle: isPlazaBattleRef.current,
      isZenithBattle: isZenithBattleRef.current,
      isRooftopBattle: isRooftopBattleRef.current,
    });

    if (playerStartRaw.regenEvents.length > 0) {
      synthAudio.playSfx('regen');
      for (const ev of playerStartRaw.regenEvents) {
        addPopup(ev.x, ev.y, `+${ev.amount} MP`, 'mp');
      }
    }

    const nextReady =
      playerUnits.find((u) => u.templateId === 'sailor_jupiter' && u.hp > 0 && !u.hasActed) ??
      playerUnits.find((u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed);
    renderStateRef.current.cameraTarget = getTacticalCameraTarget(
      nextReady ?? playerUnits.find((u) => u.faction === 'ally') ?? null,
      isRooftopBattleRef.current ? 1.06 : 1.28,
      activeMap.id,
      isPrologueBattleRef.current
    );
    setSelectedUnitId(nextReady?.id ?? null);
    updateBattlePhase('player');
  }, [
    addPopup,
    animateWalk,
    clearEnemyPhaseTimer,
    executeCombatAction,
    playRooftopTransformOverlay,
    resolveBattleOutcome,
    saveProgress,
    showExplorationToast,
    showRooftopDialogueLine,
    turnNumber,
    updateBattlePhase,
  ]);

  const scheduleEnemyPhase = useCallback(() => {
    clearEnemyPhaseTimer();
    const runId = activeRunIdRef.current;
    enemyPhaseTimerRef.current = window.setTimeout(() => {
      enemyPhaseTimerRef.current = null;
      if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'player') {
        return;
      }
      void runEnemyPhase();
    }, 420);
  }, [clearEnemyPhaseTimer, runEnemyPhase]);

  const handleEndTurn = useCallback(() => {
    if (battlePhase !== 'player') return;
    synthAudio.playSfx('select');
    clearEnemyPhaseTimer();
    setCombatForecast(null);
    setUndoMoveSnapshot(null);
    void runEnemyPhase();
  }, [battlePhase, clearEnemyPhaseTimer, runEnemyPhase]);

  const handleUndoMove = useCallback(() => {
    if (!undoMoveSnapshot || battlePhase !== 'player') return;
    const unit = unitsRef.current.find((u) => u.id === undoMoveSnapshot.unitId);
    if (!unit || unit.hasActed || !unit.hasMoved) {
      setUndoMoveSnapshot(null);
      return;
    }
    synthAudio.playSfx('select');
    const restored = unitsRef.current.map((u) =>
      u.id === undoMoveSnapshot.unitId
        ? {
            ...u,
            x: undoMoveSnapshot.fromX,
            y: undoMoveSnapshot.fromY,
            renderX: undoMoveSnapshot.fromX,
            renderY: undoMoveSnapshot.fromY,
            direction: undoMoveSnapshot.fromDirection,
            hasMoved: false,
            animState: 'idle' as const,
          }
        : u
    );
    setUnits(restored);
    unitsRef.current = restored;
    renderStateRef.current.units = restored;
    setUndoMoveSnapshot(null);
    setCombatForecast(null);
    setActionMode('select');
    setActiveSkill(null);
  }, [battlePhase, undoMoveSnapshot]);
  handleUndoMoveRef.current = handleUndoMove;

  const handleToggleEnemySpeed = useCallback(() => {
    synthAudio.playSfx('select');
    setSettings((prev) => ({
      ...prev,
      enemySpeed: prev.enemySpeed === 2 ? 1 : 2,
    }));
  }, []);

  const handleWaitUnit = useCallback(() => {
    if (!selectedUnit || battlePhase !== 'player') return;
    synthAudio.playSfx('select');
    setCombatForecast(null);
    setUndoMoveSnapshot(null);
    const updated = unitsRef.current.map((u) =>
      u.id === selectedUnit.id
        ? { ...u, hasMoved: true, hasActed: true }
        : u
    );
    setUnits(updated);
    unitsRef.current = updated;
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);

    const outcome = checkBattleOutcome(updated);
    if (outcome === 'victory' || outcome === 'defeat') {
      resolveBattleOutcome(outcome, activeRunIdRef.current);
      return;
    }

    // Se todas as aliadas já encerraram movimento e ação, encerra turno automaticamente
    const anyReady = updated.some(
      (u) => u.faction === 'ally' && u.hp > 0 && (!u.hasActed || !u.hasMoved)
    );
    if (!anyReady) {
      scheduleEnemyPhase();
    }
  }, [battlePhase, resolveBattleOutcome, scheduleEnemyPhase, selectedUnit]);

  const finishPlayerAction = useCallback(
    (_actedUnitId?: string) => {
      if (battlePhaseRef.current !== 'animating') return;
      const outcome = checkBattleOutcome(unitsRef.current);
      if (outcome === 'victory' || outcome === 'defeat') {
        resolveBattleOutcome(outcome, activeRunIdRef.current);
        return;
      }
      const anyReady = unitsRef.current.some(
        (u) => u.faction === 'ally' && u.hp > 0 && (!u.hasActed || !u.hasMoved)
      );
      updateBattlePhase('player');
      setSelectedUnitId(null);
      setActionMode('select');
      setActiveSkill(null);
      if (!anyReady) {
        scheduleEnemyPhase();
      }
    },
    [resolveBattleOutcome, scheduleEnemyPhase, updateBattlePhase]
  );

  const openForecastForAction = useCallback(
    (pending: PendingCombatAction) => {
      const activeMap = isRooftopBattleRef.current
        ? JUUBAN_TELHADO_MAP
        : isZenithBattleRef.current
        ? ZENITH_BATTLE_MAP
        : isPlazaBattleRef.current
        ? PLAZA_BATTLE_MAP
        : isTokyoBattleRef.current
        ? TOKYO_BATTLE_MAP
        : GOLDEN_HALL_MAP;
      const forecast = buildCombatForecast(pending, unitsRef.current, activeMap);
      if (!forecast) return;
      synthAudio.playSfx('forecast_confirm');
      setCombatForecast(forecast);
    },
    []
  );

  const handleConfirmForecast = useCallback(async () => {
    const forecast = combatForecastRef.current;
    if (!forecast || battlePhaseRef.current !== 'player') return;
    setCombatForecast(null);
    setUndoMoveSnapshot(null);
    const { attackerId, targetId, kind, skill, targetTileOverride } = forecast.pending;
    await executeCombatAction(attackerId, targetId, kind, skill, targetTileOverride);
    finishPlayerAction(attackerId);
  }, [executeCombatAction, finishPlayerAction]);

  const handleSelectUnitFromStrip = useCallback((unitId: string) => {
    const unit = unitsRef.current.find((u) => u.id === unitId && u.hp > 0);
    if (!unit) return;
    synthAudio.playSfx('select');
    setCombatForecast(null);
    setInspectedUnitId(unit.id);
    if (battlePhaseRef.current === 'player') {
      if (undoMoveSnapshot && undoMoveSnapshot.unitId !== unitId) {
        setUndoMoveSnapshot(null);
      }
      setSelectedUnitId(unit.id);
      setActionMode('select');
      setActiveSkill(null);
    }
  }, [undoMoveSnapshot]);

  const handleBuyShopItem = useCallback(
    (itemId: string) => {
      const res = buyShopItem(coinsRef.current, battleInventory, itemId);
      if (!res.ok) {
        return;
      }
      synthAudio.playSfx('coin');
      setCoins(res.coins);
      coinsRef.current = res.coins;
      setBattleInventory(res.inventory);
      updateExploration((prev) => ({
        ...prev,
        inventory: res.inventory,
      }));
    },
    [battleInventory, updateExploration]
  );

  const handleUseInventoryItemOnAlly = useCallback(
    (itemId: string, allyId: string) => {
      const item = battleInventory.find((it) => it.id === itemId && it.quantity > 0);
      if (!item) return;

      const inBattle =
        battlePhase === 'player' &&
        !explorationRef.current.active &&
        Boolean(selectedUnit);

      if (!inBattle && allyId === 'PARTY_ALL') {
        const livingAllies = unitsRef.current.filter((u) => u.faction === 'ally' && u.hp > 0);
        const { nextMembers, summary } = applyItemToPartyResult(livingAllies, (member) =>
          applyItemToUnit(member, item)
        );
        if (summary.appliedCount === 0) {
          showExplorationToast('Toda a equipe já está com HP/MP cheios!', 2400);
          return;
        }
        const byId = new Map(nextMembers.map((m) => [m.id, m]));
        const updatedParty = unitsRef.current.map((u) => byId.get(u.id) ?? u);
        const nextInventory = consumeInventoryItem(battleInventory, itemId);
        synthAudio.playSfx('heal');
        for (const m of nextMembers) {
          emitBurst(m.x, m.y, '#34D399', 10);
        }
        setUnits(updatedParty);
        unitsRef.current = updatedParty;
        renderStateRef.current.units = updatedParty;
        setBattleInventory(nextInventory);
        updateExploration((prev) => ({
          ...prev,
          inventory: nextInventory,
        }));
        const summaryLabel = formatActualHealText(
          summary.totalHealedHp,
          summary.totalHealedMp,
          summary.totalPurified
        );
        showExplorationToast(
          `${item.name} em toda a equipe (${summary.appliedCount}): ${summaryLabel}`,
          3000
        );
        return;
      }

      const targetAlly = unitsRef.current.find(
        (u) => u.id === allyId && u.faction === 'ally' && u.hp > 0
      );
      if (!targetAlly) return;
      if (inBattle && !isAllyInBattleItemRange(selectedUnit, targetAlly)) {
        showExplorationToast('Fora de alcance! Use na própria unidade ou aliada adjacente.', 2400);
        return;
      }

      const applied = applyItemToUnit(targetAlly, item);
      const nextInventory = consumeInventoryItem(battleInventory, itemId);

      synthAudio.playSfx('heal');
      const healLabel = formatActualHealText(
        applied.healedHp,
        applied.healedMp,
        applied.purifiedCount
      );
      emitBurst(
        targetAlly.x,
        targetAlly.y,
        applied.healedMp > 0 && applied.healedHp === 0 ? '#60A5FA' : '#34D399',
        20
      );
      addPopup(
        targetAlly.x,
        targetAlly.y,
        healLabel,
        applied.healedMp > 0 && applied.healedHp === 0 ? 'mp' : 'heal'
      );

      const updated = unitsRef.current.map((u) => {
        if (u.id === targetAlly.id) {
          return {
            ...applied.unit,
            hasMoved: inBattle && selectedUnit?.id === u.id ? true : u.hasMoved,
            hasActed: inBattle && selectedUnit?.id === u.id ? true : u.hasActed,
          };
        }
        if (inBattle && selectedUnit && u.id === selectedUnit.id) {
          return { ...u, hasMoved: true, hasActed: true };
        }
        return u;
      });
      setUnits(updated);
      unitsRef.current = updated;
      renderStateRef.current.units = updated;

      setBattleInventory(nextInventory);
      updateExploration((prev) => ({
        ...prev,
        inventory: nextInventory,
      }));
      showExplorationToast(`${item.name} em ${targetAlly.name}: ${healLabel}`, 2800);

      if (inBattle && selectedUnit) {
        setUndoMoveSnapshot(null);
        setShowInventoryModal(false);
        setActionMode('select');
        setActiveSkill(null);
        setSelectedUnitId(null);
        const anyReady = updated.some(
          (u) => u.faction === 'ally' && u.hp > 0 && (!u.hasActed || !u.hasMoved)
        );
        if (!anyReady) {
          scheduleEnemyPhase();
        }
      }
    },
    [
      addPopup,
      battleInventory,
      battlePhase,
      emitBurst,
      scheduleEnemyPhase,
      selectedUnit,
      showExplorationToast,
      updateExploration,
    ]
  );

  const handleTileClick = useCallback(
    async (tile: GridPoint) => {
      if (
        battlePhase === 'chapter1_1a' ||
        battlePhase === 'chapter1_1b' ||
        battlePhase === 'chapter1_2a' ||
        battlePhase === 'chapter1_2b_ambush' ||
        battlePhase === 'chapter1_2b_victory' ||
        battlePhase === 'chapter1_2c' ||
        battlePhase === 'chapter1_2d' ||
        battlePhase === 'chapter1_2e' ||
        battlePhase === 'chapter1_3a' ||
        battlePhase === 'chapter2_4a' ||
        battlePhase === 'chapter3_school' ||
        battlePhase === 'chapter4_crown'
      ) {
        return;
      }

      if (battlePhase !== 'player') return;
      const activeMap = isRooftopBattleRef.current
        ? JUUBAN_TELHADO_MAP
        : isZenithBattleRef.current
        ? ZENITH_BATTLE_MAP
        : isPlazaBattleRef.current
        ? PLAZA_BATTLE_MAP
        : isTokyoBattleRef.current
        ? TOKYO_BATTLE_MAP
        : GOLDEN_HALL_MAP;

      // Se a previsão de combate estiver aberta, clicar em outro lugar fecha antes de continuar
      if (combatForecastRef.current) {
        setCombatForecast(null);
      }

      // 0. Modo Inspecionar (Lupa HD) -> abre cartão compacto e encerra modo automaticamente
      if (actionMode === 'inspect') {
        const clickedUnit = getUnitAt(unitsRef.current, tile.x, tile.y);
        if (clickedUnit && clickedUnit.hp > 0) {
          synthAudio.playSfx('select');
          setInspectedUnitId(clickedUnit.id);
          setActionMode('select');
        }
        return;
      }

      // 1. Modo Ataque Físico (Melee) -> abre Previsão de Combate
      if (actionMode === 'melee' && selectedUnit) {
        const inRange = tileHighlights.attackTiles.some(
          (t) => t.x === tile.x && t.y === tile.y
        );
        const target = getUnitAt(unitsRef.current, tile.x, tile.y);
        if (inRange && target && target.faction === 'enemy') {
          openForecastForAction({
            attackerId: selectedUnit.id,
            targetId: target.id,
            kind: 'melee',
          });
          return;
        }
      }

      // 4. Modo Habilidade Mágica -> abre Previsão de Combate
      if (actionMode === 'skill' && activeSkill && selectedUnit) {
        const validTiles =
          activeSkill.type === 'heal'
            ? tileHighlights.healTiles
            : tileHighlights.attackTiles;
        const inRange = validTiles.some((t) => t.x === tile.x && t.y === tile.y);

        if (inRange && activeSkill.type === 'aoe') {
          const aoeTiles = computeSkillAoeTiles(
            selectedUnit,
            tile,
            activeSkill,
            activeMap
          );
          const aoeSet = new Set(aoeTiles.map((t) => `${t.x},${t.y}`));
          const hasEnemyInArea = unitsRef.current.some(
            (u) => u.faction === 'enemy' && u.hp > 0 && aoeSet.has(`${u.x},${u.y}`)
          );
          if (hasEnemyInArea) {
            openForecastForAction({
              attackerId: selectedUnit.id,
              targetId: '',
              kind: 'skill',
              skill: activeSkill,
              targetTileOverride: tile,
            });
            return;
          }
          const emptyMsg =
            activeSkill.aoeShape === 'line'
              ? 'Sem inimigos na linha'
              : activeSkill.aoeShape === 'cross'
              ? 'Sem inimigos na cruz'
              : 'Sem inimigos na área 3x3';
          addPopup(tile.x, tile.y, emptyMsg, 'system');
          return;
        }

        const target = getUnitAt(unitsRef.current, tile.x, tile.y);

        if (inRange && target) {
          const validTarget =
            activeSkill.type === 'heal'
              ? target.faction === 'ally'
              : target.faction === 'enemy';
          if (validTarget) {
            openForecastForAction({
              attackerId: selectedUnit.id,
              targetId: target.id,
              kind: 'skill',
              skill: activeSkill,
            });
            return;
          }
        }
      }

      // 5. Selecionar unidade na casa clicada
      const clickedUnit = getUnitAt(unitsRef.current, tile.x, tile.y);
      if (clickedUnit) {
        if (clickedUnit.faction === 'ally') {
          synthAudio.playSfx('select');
          if (undoMoveSnapshot && undoMoveSnapshot.unitId !== clickedUnit.id) {
            setUndoMoveSnapshot(null);
          }
          setSelectedUnitId(clickedUnit.id);
          setActionMode('select');
          setActiveSkill(null);
          return;
        }
        // Clicar diretamente em inimigo adjacente quando unidade aliada pronta está selecionada
        if (
          selectedUnit &&
          selectedUnit.faction === 'ally' &&
          !selectedUnit.hasActed &&
          Math.abs(selectedUnit.x - clickedUnit.x) +
            Math.abs(selectedUnit.y - clickedUnit.y) ===
            1
        ) {
          openForecastForAction({
            attackerId: selectedUnit.id,
            targetId: clickedUnit.id,
            kind: 'melee',
          });
          return;
        }
        synthAudio.playSfx('select');
        setUndoMoveSnapshot(null);
        setSelectedUnitId(clickedUnit.id);
        setActionMode('select');
        setActiveSkill(null);
        return;
      }

      // 6. Mover unidade selecionada para casa azul alcançável (funciona antes OU depois de agir!)
      if (
        selectedUnit &&
        selectedUnit.faction === 'ally' &&
        !selectedUnit.hasMoved
      ) {
        const canReach = tileHighlights.moveTiles.some(
          (t) => t.x === tile.x && t.y === tile.y
        );
        if (canReach) {
          synthAudio.playSfx('tile_blue');
          const prevSnapshot: UndoMoveSnapshot | null = !selectedUnit.hasActed
            ? {
                unitId: selectedUnit.id,
                fromX: selectedUnit.x,
                fromY: selectedUnit.y,
                fromDirection: selectedUnit.direction,
              }
            : null;
          const path = findPath(
            selectedUnit,
            tile.x,
            tile.y,
            unitsRef.current,
            activeMap
          );
          updateBattlePhase('animating');
          await animateWalk(selectedUnit.id, path);
          const movedUnits = unitsRef.current.map((u) =>
            u.id === selectedUnit.id ? { ...u, hasMoved: true } : u
          );
          setUnits(movedUnits);
          unitsRef.current = movedUnits;
          renderStateRef.current.units = movedUnits;
          setUndoMoveSnapshot(prevSnapshot);
          if (battlePhaseRef.current === 'animating') {
            updateBattlePhase('player');
          }
          setActionMode('select');
          if (selectedUnit.hasActed) {
            setUndoMoveSnapshot(null);
            setSelectedUnitId(null);
            const anyReady = movedUnits.some(
              (u) => u.faction === 'ally' && u.hp > 0 && (!u.hasActed || !u.hasMoved)
            );
            if (!anyReady) {
              scheduleEnemyPhase();
            }
          }
          return;
        }
      }

      // Interação com a Esfera Galáxia no centro superior diante do trono (apenas Salão Dourado)
      if (
        activeMap.id === 'salao_dourado' &&
        tile.x === GALAXY_SPHERE_TILE.x &&
        tile.y === GALAXY_SPHERE_TILE.y
      ) {
        synthAudio.playSfx('heal');
        emitBurst(tile.x, tile.y, '#FACC15', 22);
        addPopup(tile.x, tile.y, 'Esfera Galáxia (+3 DEF)', 'system');
      }

      setUndoMoveSnapshot(null);
      setSelectedUnitId(null);
      setActionMode('select');
      setActiveSkill(null);
    },
    [
      actionMode,
      activeSkill,
      addPopup,
      animateWalk,
      battlePhase,
      emitBurst,
      openForecastForAction,
      scheduleEnemyPhase,
      selectedUnit,
      tileHighlights,
      undoMoveSnapshot,
      updateBattlePhase,
    ]
  );

  const handleToggleAudio = useCallback(() => {
    synthAudio.unlock();
    setSettings((prev) => {
      const next = {
        ...prev,
        bgmEnabled: !prev.bgmEnabled,
        sfxEnabled: !prev.bgmEnabled,
      };
      if (next.bgmEnabled) {
        synthAudio.setBgmMode(
          resolveBgmMode({
            screenState,
            battlePhase: battlePhaseRef.current,
            explorationActive: explorationRef.current.active,
            explorationScene: explorationRef.current.scene,
            isRooftopBattle: isRooftopBattleRef.current,
            isBossBattle: unitsRef.current.some(
              (u) => u.faction === 'enemy' && u.hp > 0 && Boolean(u.isBoss)
            ),
            darkPortalActive: ch3DarkPortalActiveRef.current,
          })
        );
      } else {
        synthAudio.stopBgm(true);
      }
      return next;
    });
  }, [screenState]);

  const handleOverworldProgressSync = useCallback(
    (snap: {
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
    }) => {
      setSpecialistsUnlocked((prev) =>
        prev === snap.specialistsUnlocked ? prev : snap.specialistsUnlocked
      );
      setChapter5Completed((prev) => prev || snap.chapter5Completed);
      setChapter6Completed((prev) => prev || snap.chapter6Completed);
      setChapter7Completed((prev) => prev || snap.chapter7Completed);
      setMirtaUnlocked((prev) => prev || snap.mirtaUnlocked);
      setTuxedoUnlocked((prev) => prev || snap.tuxedoUnlocked);
      setFaragondaKeyCollected((prev) => prev || snap.faragondaKeyCollected);
      setDefeatedBossIds((prev) =>
        prev.length === snap.defeatedBossIds.length &&
        prev.every((id, idx) => id === snap.defeatedBossIds[idx])
          ? prev
          : snap.defeatedBossIds
      );
      setOverworldMapId((prev) => (prev === snap.mapId ? prev : snap.mapId));
      try {
        const raw = localStorage.getItem(SAVE_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
        if (parsed) {
          const updated: SavedGameState = {
            ...parsed,
            hikawaCompleted: true,
            overworldUnlocked: true,
            overworldMapId: snap.mapId,
            specialistsUnlocked: snap.specialistsUnlocked,
            chapter5Completed: parsed.chapter5Completed || snap.chapter5Completed,
            chapter6Completed: parsed.chapter6Completed || snap.chapter6Completed,
            chapter7Completed: parsed.chapter7Completed || snap.chapter7Completed,
            mirtaUnlocked: parsed.mirtaUnlocked || snap.mirtaUnlocked,
            tuxedoUnlocked: parsed.tuxedoUnlocked || snap.tuxedoUnlocked,
            faragondaKeyCollected:
              parsed.faragondaKeyCollected || snap.faragondaKeyCollected,
            lightKeysCount: snap.lightKeysCount,
            defeatedBossIds: snap.defeatedBossIds,
            coins: coinsRef.current,
            inventory: battleInventoryRef.current,
          };
          const serialized = JSON.stringify(updated);
          if (serialized !== raw) {
            localStorage.setItem(SAVE_STORAGE_KEY, serialized);
            setSavedGame(updated);
          }
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const hoveredTerrain = useMemo(() => {
    if (!hoveredTile) return null;
    const activeMap = isRooftopBattle
      ? JUUBAN_TELHADO_MAP
      : isZenithBattle
      ? ZENITH_BATTLE_MAP
      : isPlazaBattle
      ? PLAZA_BATTLE_MAP
      : isTokyoBattle
      ? TOKYO_BATTLE_MAP
      : GOLDEN_HALL_MAP;
    return activeMap.terrain[hoveredTile.y]?.[hoveredTile.x] ?? null;
  }, [hoveredTile, isPlazaBattle, isRooftopBattle, isTokyoBattle, isZenithBattle]);

  const turnOrderEntries = useMemo(
    () => computeProjectedTurnOrder(units, battlePhase, 6),
    [battlePhase, units]
  );

  const inspectedUnit = useMemo(
    () =>
      inspectedUnitId
        ? units.find((u) => u.id === inspectedUnitId && u.hp > 0) ?? null
        : null,
    [inspectedUnitId, units]
  );

  return (
    <main className="w-screen h-[100dvh] max-w-full max-h-full box-border bg-[#050611] flex flex-col items-center justify-center gap-1.5 overflow-hidden">
      {/* Aviso sutil fora da moldura 16:9 para nunca sobrepor a caixa de objetivos */}
      {isPortraitMobile && (
        <div className="shrink-0 z-50 px-3 py-1 rounded-lg bg-[#0B0F26]/95 border border-amber-300/50 text-[11px] text-amber-100 flex items-center gap-1.5 whitespace-nowrap pointer-events-none">
          <RotateCw className="w-3.5 h-3.5 text-amber-300" />
          <span>Gire o aparelho para modo paisagem (16:9)</span>
        </div>
      )}
      {/* Moldura travada em 16:9 horizontal responsiva para celular e desktop */}
      <div
        className="game-fullscreen-frame relative w-[min(100vw,calc(100dvh*16/9))] h-[min(100dvh,calc(100vw*9/16))] max-w-full max-h-full aspect-video box-border bg-[#070918] shadow-[0_0_60px_rgba(88,28,135,0.4)] overflow-hidden"
        style={{ containerType: 'size' }}
      >
        {showCrownBasement ? (
          <CrownBasementSceneView
            bgmEnabled={settings.bgmEnabled}
            alreadyCompleted={crownBasementCompleted}
            onToggleAudio={handleToggleAudio}
            onComplete={() => {
              setCrownBasementCompleted(true);
              try {
                localStorage.setItem(CH4_BASEMENT_DONE_KEY, '1');
              } catch {
                // ignore
              }
              showExplorationToast('Jogo Salvo', 2000);
            }}
            onExitToTitle={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowCrownBasement(false);
              setScreenState('title');
            }}
            onOpenJournal={(tplIds) => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              if (tplIds && tplIds.length > 0) setCh4JournalTemplateIds(tplIds);
              setShowJournalModal(true);
            }}
            onContinueToHikawa={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowCrownBasement(false);
              setShowHikawaTemple(true);
            }}
          />
        ) : showHikawaTemple ? (
          <HikawaTempleSceneView
            bgmEnabled={settings.bgmEnabled}
            coins={coins}
            inventory={battleInventory}
            alreadyCompleted={hikawaCompleted || Boolean(savedGame?.hikawaCompleted)}
            onToggleAudio={handleToggleAudio}
            onComplete={() => {
              hikawaCompletedRef.current = true;
              overworldUnlockedRef.current = true;
              setHikawaCompleted(true);
              setOverworldUnlocked(true);
              try {
                // Inicializa/persiste o balanceamento oficial Nível 5 para todas as heroínas ao liberar o Overworld
                const existingOwProgress = localStorage.getItem(OVERWORLD_PROGRESS_STORAGE_KEY);
                if (!existingOwProgress) {
                  saveOverworldProgress(loadOverworldProgress());
                }
                localStorage.setItem(CH4_HIKAWA_DONE_KEY, '1');
                localStorage.setItem(OVERWORLD_UNLOCKED_KEY, '1');
                const raw = localStorage.getItem(SAVE_STORAGE_KEY);
                const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
                if (parsed) {
                  const updated: SavedGameState = {
                    ...parsed,
                    hikawaCompleted: true,
                    overworldUnlocked: true,
                  };
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
                  setSavedGame(updated);
                }
              } catch {
                // ignore
              }
              showExplorationToast('Jogo Salvo', 2000);
            }}
            onOpenJournal={(tplIds) => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              if (tplIds && tplIds.length > 0) setCh4JournalTemplateIds(tplIds);
              setShowJournalModal(true);
            }}
            onOpenGallery={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowGallery(true);
            }}
            onOpenOverworldHook={() => {
              // Apenas libera o Overworld após concluir a batalha e união das 10 heroínas no Templo Hikawa
              const unlockedNow =
                hikawaCompletedRef.current ||
                (() => {
                  try {
                    return localStorage.getItem(CH4_HIKAWA_DONE_KEY) === '1';
                  } catch {
                    return false;
                  }
                })();
              if (!unlockedNow) return;
              hikawaCompletedRef.current = true;
              overworldUnlockedRef.current = true;
              setHikawaCompleted(true);
              setOverworldUnlocked(true);
              synthAudio.unlock();
              synthAudio.playSfx('victory');
              setShowHikawaTemple(false);
              setShowOverworld(true);
            }}
            onExitToTitle={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowHikawaTemple(false);
              setScreenState('title');
            }}
          />
        ) : showOverworld ? (
          <OverworldExplorerView
            bgmEnabled={settings.bgmEnabled}
            coins={coins}
            inventory={battleInventory}
            initialMapId={overworldMapId}
            onChapter5Completed={() => {
              setChapter5Completed(true);
              try {
                const raw = localStorage.getItem(SAVE_STORAGE_KEY);
                const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
                if (parsed) {
                  const updated: SavedGameState = {
                    ...parsed,
                    hikawaCompleted: true,
                    overworldUnlocked: true,
                    chapter5Completed: true,
                  };
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
                  setSavedGame(updated);
                }
              } catch {
                // ignore
              }
            }}
            onChapter6Completed={() => {
              setChapter6Completed(true);
              setTuxedoUnlocked(true);
              try {
                const raw = localStorage.getItem(SAVE_STORAGE_KEY);
                const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
                if (parsed) {
                  const updated: SavedGameState = {
                    ...parsed,
                    hikawaCompleted: true,
                    overworldUnlocked: true,
                    chapter5Completed: true,
                    chapter6Completed: true,
                    tuxedoUnlocked: true,
                  };
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
                  setSavedGame(updated);
                }
              } catch {
                // ignore
              }
            }}
            onChapter7Completed={() => {
              setChapter7Completed(true);
              try {
                const raw = localStorage.getItem(SAVE_STORAGE_KEY);
                const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
                if (parsed) {
                  const updated: SavedGameState = {
                    ...parsed,
                    hikawaCompleted: true,
                    overworldUnlocked: true,
                    chapter5Completed: true,
                    chapter6Completed: true,
                    chapter7Completed: true,
                  };
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
                  setSavedGame(updated);
                }
              } catch {
                // ignore
              }
            }}
            onMapChange={setOverworldMapId}
            onProgressSync={handleOverworldProgressSync}
            onAddCoins={(amount) => {
              setCoins((prev) => prev + amount);
            }}
            onCoinsChange={(nextCoins) => {
              setCoins(nextCoins);
            }}
            onInventoryChange={(nextInv) => {
              setBattleInventory(nextInv);
            }}
            onToggleAudio={handleToggleAudio}
            onOpenJournal={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowJournalModal(true);
            }}
            onOpenGallery={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowGallery(true);
            }}
            onEnterCrownArcade={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowOverworld(false);
              setShowCrownBasement(true);
            }}
            onExitToTitle={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowOverworld(false);
              setScreenState('title');
            }}
          />
        ) : showCh4Scene2 ? (
          <Chapter4Scene2View
            bgmEnabled={settings.bgmEnabled}
            alreadyCompleted={ch4Scene2Completed || Boolean(savedGame?.ch4Scene2Completed)}
            onToggleAudio={handleToggleAudio}
            onComplete={() => {
              setCh4Scene2Completed(true);
              setSailorVenusAwakened(true);
              try {
                localStorage.setItem('winx_sm_ch4_s2_done', '1');
                localStorage.setItem('winx_sm_sailor_venus_awakened', '1');
                const raw = localStorage.getItem(SAVE_STORAGE_KEY);
                const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
                if (parsed) {
                  const updated: SavedGameState = {
                    ...parsed,
                    ch4Scene2Completed: true,
                    sailorVenusAwakened: true,
                  };
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
                  setSavedGame(updated);
                }
              } catch {
                // ignore
              }
              showExplorationToast('Jogo Salvo', 2000);
            }}
            onExitToTitle={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowCh4Scene2(false);
              setScreenState('title');
            }}
            onOpenJournal={(tplIds) => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              if (tplIds && tplIds.length > 0) setCh4JournalTemplateIds(tplIds);
              setShowJournalModal(true);
            }}
          />
        ) : showCh4Scene1 ? (
          <Chapter4Scene1View
            coins={coins}
            inventory={battleInventory}
            alreadyCompleted={ch4Scene1Completed || Boolean(savedGame?.ch4Scene1Completed)}
            venusAwakened={
              sailorVenusAwakened ||
              ch4Scene2Completed ||
              Boolean(savedGame?.sailorVenusAwakened) ||
              Boolean(savedGame?.ch4Scene2Completed)
            }
            bgmEnabled={settings.bgmEnabled}
            onToggleAudio={handleToggleAudio}
            onConsumeInventoryItem={(itemId) => {
              setBattleInventory((prev) => consumeInventoryItem(prev, itemId));
            }}
            onRestoreInventory={(items) => {
              const cloned = items.map((it) => ({ ...it }));
              battleInventoryRef.current = cloned;
              setBattleInventory(cloned);
            }}
            onAwardCoins={(amount) => {
              if (amount <= 0) return;
              const nextCoins = coinsRef.current + amount;
              coinsRef.current = nextCoins;
              setCoins(nextCoins);
            }}
            onOpenSettings={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowSettings(true);
            }}
            onComplete={() => {
              setCh4Scene1Completed(true);
              try {
                localStorage.setItem(CH4_S1_DONE_KEY, '1');
                const raw = localStorage.getItem(SAVE_STORAGE_KEY);
                const parsed = raw ? (JSON.parse(raw) as SavedGameState) : null;
                if (parsed) {
                  const updated: SavedGameState = { ...parsed, ch4Scene1Completed: true };
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
                  setSavedGame(updated);
                }
              } catch {
                // ignore
              }
              showExplorationToast('Jogo Salvo', 2000);
            }}
            onOpenScene2={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowCh4Scene1(false);
              setShowCrownBasement(true);
            }}
            onExitToTitle={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowCh4Scene1(false);
              setScreenState('title');
            }}
            onOpenJournal={(tplIds) => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              if (tplIds && tplIds.length > 0) setCh4JournalTemplateIds(tplIds);
              setShowJournalModal(true);
            }}
          />
        ) : screenState === 'title' ? (
          <TitleScreen
            hasSave={Boolean(savedGame)}
            savedGame={savedGame}
            bgmEnabled={settings.bgmEnabled}
            onStartPrologue={startPrologue}
            onContinue={handleContinueSaved}
            onOpenGallery={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowGallery(true);
            }}
            onOpenSettings={() => {
              synthAudio.unlock();
              synthAudio.playSfx('select');
              setShowSettings(true);
            }}
            onToggleAudio={handleToggleAudio}
            sceneShortcuts={[
              {
                id: 'prologue',
                label: 'Prólogo · Salão Dourado',
                subtitle: 'Galática enfrenta as irmãs Trix',
                kind: 'story',
                onSelect: startPrologue,
              },
              {
                id: 'prologue_battle',
                label: 'Arena Tática (Galática)',
                subtitle: 'Batalha direta contra Icy, Darcy e Stormy',
                kind: 'battle',
                onSelect: () => startBattleDirect(),
              },
              {
                id: 'scene_1a',
                label: 'Cap. 1A · Quarto da Bunny',
                subtitle: 'Acordar atrasada e vestir o uniforme',
                kind: 'story',
                onSelect: startChapter1Scene1A,
              },
              {
                id: 'scene_1b',
                label: 'Cap. 1B · Casa Tsukino',
                subtitle: 'Sala, cozinha e corrida para a escola',
                kind: 'story',
                onSelect: startChapter1Scene1B,
              },
              {
                id: 'scene_2a',
                label: 'Cap. 2A · Rua das Cerejeiras',
                subtitle: 'Encontro com Luna e queda de Stella',
                kind: 'story',
                onSelect: startChapter1Scene2A,
              },
              {
                id: 'scene_2b',
                label: 'Cap. 2B · Emboscada em Tóquio',
                subtitle: 'Transformações e batalha 10×6',
                kind: 'battle',
                onSelect: startChapter1Scene2BAmbush,
              },
              {
                id: 'scene_2c',
                label: 'Cap. 2C · Guarda-Roupa Mágico',
                subtitle: 'Uniforme da Stella e troca de líder',
                kind: 'story',
                onSelect: startChapter1Scene2BVictory,
              },
              {
                id: 'scene_2d',
                label: 'Cap. 2D · Praça Comercial',
                subtitle: 'Área opcional para farmar XP e moedas',
                kind: 'battle',
                onSelect: () => startChapter1Scene2D(),
              },
              {
                id: 'scene_2e',
                label: 'Cap. 2E · Escola Juuban',
                subtitle: 'Portão da escola e estudantes',
                kind: 'story',
                onSelect: () => startChapter1Scene2E(),
              },
              {
                id: 'scene_3a',
                label: 'Cap. 3A · Sala de Aula',
                subtitle: 'Haruna, Naru, Umino e Stella',
                kind: 'story',
                onSelect: () => startChapter1Scene3A(),
              },
              {
                id: 'scene_4a',
                label: 'Cap. 4A · Plataforma de Zênite',
                subtitle: 'Ami, Luna, Tecna e batalha 10×6',
                kind: 'battle',
                onSelect: startChapter2Scene4A,
              },
              {
                id: 'scene_ch3_school',
                label: 'Cap. 3 · Escola Juuban & Makoto',
                subtitle: 'Hall, Corredores, Pátio e Telhado 10×6',
                kind: 'story',
                onSelect: () => startChapter3Part1Ref.current(),
              },
              {
                id: 'scene_5c_rooftop',
                label: 'Cap. 3 · Batalha no Telhado (5C)',
                subtitle: 'Sailor Júpiter, Darcy & equipe 10×6',
                kind: 'battle',
                onSelect: () => startChapter3RooftopBattleRef.current({ forceReplay: true }),
              },
              {
                id: 'scene_ch4_1',
                label: 'Cap. 4 · A Guardiã do Amor (Cena 1)',
                subtitle: 'Sailor V, Artemis, Bloom, Flora vs Morga & Knut',
                kind: 'battle',
                onSelect: () => {
                  synthAudio.unlock();
                  synthAudio.playSfx('select');
                  setShowCh4Scene1(true);
                },
              },
              {
                id: 'scene_ch4_2',
                label: 'Cap. 4 · Nasce Sailor Vênus! (Cena 2)',
                subtitle: 'Sala Secreta Crown · Minako, Artemis & revelação',
                kind: 'story',
                onSelect: () => {
                  synthAudio.unlock();
                  synthAudio.playSfx('select');
                  setShowCh4Scene2(true);
                },
              },
            ]}
          />
        ) : (
          <div className="relative w-full h-full max-w-full box-border overflow-hidden">
            {/* Canvas 2D Top-Down Tático */}
            <TacticalBattleCanvas
              renderStateRef={renderStateRef}
              onTileClick={handleTileClick}
              onTileHover={setHoveredTile}
              onWorldClick={handleWorldClick}
            />

            {/* HUD Tático (durante combate) */}
            {battlePhase !== 'prologue' &&
              battlePhase !== 'prologue_end' &&
              battlePhase !== 'chapter1_1a' &&
              battlePhase !== 'chapter1_1b' &&
              battlePhase !== 'chapter1_2a' &&
              battlePhase !== 'chapter1_2b_ambush' &&
              battlePhase !== 'chapter1_2b_victory' &&
              battlePhase !== 'chapter1_2c' &&
              battlePhase !== 'chapter1_2d' &&
              battlePhase !== 'chapter1_2e' &&
              battlePhase !== 'chapter1_3a' &&
              battlePhase !== 'chapter1_end' &&
              battlePhase !== 'chapter2_4a' &&
              battlePhase !== 'chapter2_4b' &&
              battlePhase !== 'chapter3_school' &&
              battlePhase !== 'chapter4_crown' && (
              <TacticalHud
                turnNumber={turnNumber}
                phase={battlePhase}
                selectedUnit={selectedUnit}
                actionMode={actionMode}
                activeSkillId={activeSkill?.id ?? null}
                inventory={battleInventory}
                coins={coins}
                heroProgress={heroProgress}
                levelUpBanner={levelUpBanner}
                hoveredTerrain={hoveredTerrain}
                bgmEnabled={settings.bgmEnabled}
                canUndoMove={Boolean(
                  undoMoveSnapshot &&
                    selectedUnit &&
                    undoMoveSnapshot.unitId === selectedUnit.id
                )}
                onUndoMove={handleUndoMove}
                turnOrderEntries={turnOrderEntries}
                enemySpeed={settings.enemySpeed ?? 1}
                onSelectUnitFromStrip={handleSelectUnitFromStrip}
                onToggleEnemySpeed={handleToggleEnemySpeed}
                showDangerZone={showDangerZone}
                onToggleDangerZone={() => {
                  synthAudio.playSfx('select');
                  setShowDangerZone((v) => !v);
                }}
                hideTurnStrip={Boolean(combatForecast)}
                isTutorialBattle={isPrologueBattle}
                inspectedUnit={inspectedUnit}
                onCloseInspect={() => {
                  synthAudio.playSfx('select');
                  setInspectedUnitId(null);
                }}
                onSelectMode={(mode, skill) => {
                  synthAudio.playSfx('select');
                  setCombatForecast(null);
                  setInspectedUnitId(null);
                  if (mode === 'select') {
                    setActionMode('select');
                    setActiveSkill(null);
                  } else if (
                    mode === actionMode &&
                    (!skill || skill.id === activeSkill?.id)
                  ) {
                    setActionMode('select');
                    setActiveSkill(null);
                  } else {
                    setActionMode(mode);
                    setActiveSkill(skill ?? null);
                  }
                }}
                onOpenInventory={() => {
                  if (isPrologueBattleRef.current) return;
                  synthAudio.playSfx('select');
                  setCombatForecast(null);
                  setShowInventoryModal(true);
                }}
                onWaitUnit={handleWaitUnit}
                onEndTurn={handleEndTurn}
                onToggleAudio={handleToggleAudio}
                onOpenPause={() => {
                  synthAudio.playSfx('select');
                  setScreenState('paused');
                }}
              />
            )}

            {/* Popup de Previsão de Combate (antes de confirmar ataque/magia/cura) */}
            {combatForecast && battlePhase === 'player' && (
              <CombatForecastModal
                forecast={combatForecast}
                onConfirm={() => {
                  void handleConfirmForecast();
                }}
                onCancel={() => {
                  synthAudio.playSfx('select');
                  setCombatForecast(null);
                }}
              />
            )}

            {/* Modal Visual Passo-a-Passo do Tutorial do Prólogo */}
            {showPrologueTutorial &&
              isPrologueBattle &&
              battlePhase === 'player' && (
                <PrologueTutorialModal
                  onStartBattle={() => {
                    synthAudio.playSfx('select');
                    setShowPrologueTutorial(false);
                  }}
                />
              )}

            {/* HUD de Exploração Livre & Cutscenes dos Capítulos 1 e 2 */}
            {!showLunaLetter &&
              (battlePhase === 'chapter1_1a' ||
              battlePhase === 'chapter1_1b' ||
              battlePhase === 'chapter1_2a' ||
              battlePhase === 'chapter1_2b_ambush' ||
              battlePhase === 'chapter1_2b_victory' ||
              battlePhase === 'chapter1_2c' ||
              battlePhase === 'chapter1_2d' ||
              battlePhase === 'chapter1_2e' ||
              battlePhase === 'chapter1_3a' ||
              battlePhase === 'chapter2_4a' ||
              battlePhase === 'chapter2_4b' ||
              battlePhase === 'chapter3_school' ||
              battlePhase === 'chapter4_crown' ||
              (isRooftopBattle && Boolean(explorationDialogue))) && (
              <ExplorationHud
                exploration={{
                  ...explorationState,
                  inventory: battleInventory,
                  heroProgress,
                  levelUpBanner,
                }}
                dialogue={explorationDialogue}
                coins={coins}
                inventoryCount={battleInventory.reduce((s, it) => s + it.quantity, 0)}
                bgmEnabled={settings.bgmEnabled}
                dialogueSpeed={settings.dialogueSpeed}
                autoPlay={dialogueAutoPlay}
                isAutoPaused={
                  screenState !== 'playing' ||
                  showDialogueLog ||
                  showSettings ||
                  showGallery ||
                  showShopModal ||
                  showInventoryModal ||
                  showJournalModal ||
                  Boolean(chapterBanner)
                }
                onToggleAutoPlay={() => {
                  synthAudio.playSfx('select');
                  setDialogueAutoPlay((v) => !v);
                }}
                onOpenLog={() => {
                  synthAudio.playSfx('select');
                  setShowDialogueLog(true);
                }}
                hideObjectives={
                  isRooftopBattle ||
                  battlePhase === 'chapter1_2b_ambush' ||
                  battlePhase === 'chapter1_2b_victory' ||
                  battlePhase === 'chapter2_4a' ||
                  (battlePhase === 'chapter2_4b' && explorationState.stage === 'cutscene')
                }
                isCutscene={
                  isRooftopBattle ||
                  ((battlePhase === 'chapter2_4a' || battlePhase === 'chapter2_4b') &&
                    explorationState.stage === 'cutscene')
                }
                cutsceneSpeed={cutsceneSpeed}
                onToggleCutsceneSpeed={toggleCutsceneSpeed}
                onSkipCutscene={() => {
                  const fn = skipCutsceneActionRef.current;
                  if (fn) {
                    synthAudio.playSfx('select');
                    fn();
                  }
                }}
                onOpenInventory={() => {
                  synthAudio.playSfx('select');
                  heldDirsRef.current.clear();
                  walkGoalRef.current = null;
                  setShowInventoryModal(true);
                }}
                onOpenJournal={() => {
                  synthAudio.playSfx('select');
                  heldDirsRef.current.clear();
                  walkGoalRef.current = null;
                  setShowJournalModal(true);
                }}
                onWakeUp={handleWakeUpBunny}
                onDirectionDown={handleDirectionDown}
                onDirectionUp={handleDirectionUp}
                onDirectionsClear={clearExplorationInputs}
                onInteract={handleExplorationInteract}
                onSwitchLeader={handleSwitchLeader}
                onDismissDialogue={dismissExplorationDialogue}
                onDialogueChoice={handleExplorationDialogueChoice}
                onToggleAudio={handleToggleAudio}
                onOpenPause={() => {
                  synthAudio.playSfx('select');
                  setScreenState('paused');
                }}
              />
            )}

            {/* Caixa de Diálogo JRPG do Prólogo */}
            {battlePhase === 'prologue' && !chapterBanner && (
              <DialogueBox
                beat={PROLOGUE_SCRIPT[prologueIndex]}
                stepIndex={prologueIndex}
                totalSteps={PROLOGUE_SCRIPT.length}
                speed={settings.dialogueSpeed}
                autoPlay={dialogueAutoPlay}
                isAutoPaused={
                  screenState !== 'playing' ||
                  showDialogueLog ||
                  showSettings ||
                  showGallery ||
                  showShopModal ||
                  showInventoryModal ||
                  Boolean(chapterBanner)
                }
                onToggleAutoPlay={() => {
                  synthAudio.playSfx('select');
                  setDialogueAutoPlay((v) => !v);
                }}
                onOpenLog={() => {
                  synthAudio.playSfx('select');
                  setShowDialogueLog(true);
                }}
                onAdvance={advancePrologue}
                onSkip={skipPrologue}
                skipLabel={
                  prologueStageRef.current === 'post_battle' ||
                  prologueIndex >=
                    PROLOGUE_SCRIPT.findIndex((b) => b.id === 't4_galaxia_hurt')
                    ? 'Ir para Cap. 1'
                    : 'Pular Prólogo'
                }
              />
            )}

            {/* Botão discreto de Tela Cheia durante cutscenes/encerramentos sem HUD superior */}
            {screenState === 'playing' &&
              (battlePhase === 'prologue' ||
                battlePhase === 'prologue_end' ||
                battlePhase === 'chapter1_end') && (
                <div className="pointer-events-auto absolute top-[clamp(6px,1.4cqh,12px)] right-[clamp(8px,1.4cqw,14px)] z-[45]">
                  <FullscreenToggleButton
                    className="h-[clamp(30px,5.5cqh,38px)] w-[clamp(30px,5.5cqh,38px)] rounded-lg bg-[#0B102B]/88 hover:bg-[#192356] border border-[#E5C97B]/50 text-amber-100 flex items-center justify-center cursor-pointer shadow-lg backdrop-blur-sm transition-colors touch-manipulation"
                    iconClassName="w-4 h-4 text-amber-300 shrink-0"
                  />
                </div>
              )}

            {/* Modais artificiais de encerramento de Prólogo e Cap. 1 removidos (fluxo contínuo + Auto-Save) */}

            {/* Faixa de Corte Cinematográfico (Cut-In) antes de Golpes Supremos */}
            <CutInBanner cutIn={cutInData} />

            {/* Animação da carta da Luna (Cena 3A — sem legenda nem caixa de diálogo) */}
            {showLunaLetter && (
              <LunaLetterOverlay
                onDismiss={() => {
                  setShowLunaLetter(false);
                  startChapter2Scene4ARef.current();
                }}
              />
            )}

            {/* Banner Cinematográfico de Transição de Capítulo */}
            <ChapterBanner banner={chapterBanner} onSkip={skipChapterBanner} />

            {/* Clarão Branco de Transição */}
            {whiteFlashKey > 0 && (
              <div
                key={whiteFlashKey}
                className="animate-white-flash absolute inset-0 z-40 bg-white pointer-events-none"
              />
            )}

            {/* Fade to White intenso do Trigger 9 */}
            <div
              className={`absolute inset-0 z-40 bg-white pointer-events-none transition-opacity duration-700 ${
                finalWhiteFade ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        )}

        {/* Modais de Pausa, Resultado, Galeria e Configurações */}
        {screenState === 'paused' && !showSettings && (() => {
          let restartLabel = 'Reiniciar Prólogo';
          let handlePauseRestart = startPrologue;
          if (battlePhase === 'chapter2_4b') {
            restartLabel = 'Reiniciar Cena 4B (Zênite)';
            handlePauseRestart = startChapter2Scene4B;
          } else if (battlePhase === 'chapter4_crown') {
            restartLabel = 'Voltar ao Centro de Tóquio';
            handlePauseRestart = () => startCrownArcSceneRef.current('5a_centro', CENTRO_5A_TRIGGERS.fromTokyoSpawn);
          } else if (battlePhase === 'chapter3_school') {
            restartLabel = 'Reiniciar Capítulo 3 (Escola Juuban)';
            handlePauseRestart = () => startChapter3Part1Ref.current();
          } else if (isRooftopBattle) {
            restartLabel = 'Reiniciar Batalha no Telhado (5C)';
            handlePauseRestart = () => startChapter3RooftopBattleRef.current();
          } else if (battlePhase === 'chapter2_4a' || isZenithBattle) {
            restartLabel = 'Reiniciar Cena 4A (Zênite)';
            handlePauseRestart = startChapter2Scene4A;
          } else if (battlePhase === 'chapter1_3a') {
            restartLabel = 'Reiniciar Sala de Aula (3A)';
            handlePauseRestart = () => startChapter1Scene3A();
          } else if (battlePhase === 'chapter1_2e') {
            restartLabel = 'Reiniciar Portão da Escola (2E)';
            handlePauseRestart = startChapter1Scene2E;
          } else if (battlePhase === 'chapter1_2d' || isPlazaBattle) {
            restartLabel = isPlazaBattle
              ? 'Reiniciar Batalha da Praça'
              : 'Reiniciar Praça (2D)';
            handlePauseRestart = isPlazaBattle
              ? () => startPlazaQuickBattle(activePlazaMonsterIdRef.current ?? 'plaza_mob_1')
              : () => startChapter1Scene2D();
          } else if (
            battlePhase === 'chapter1_2b_ambush' ||
            battlePhase === 'chapter1_2b_victory' ||
            isTokyoBattle
          ) {
            restartLabel = 'Reiniciar Batalha de Tóquio (2B)';
            handlePauseRestart = startChapter1Scene2BAmbush;
          } else if (battlePhase === 'chapter1_2a' || battlePhase === 'chapter1_2c') {
            restartLabel = 'Reiniciar Rua de Tóquio';
            handlePauseRestart = startChapter1Scene2A;
          } else if (battlePhase === 'chapter1_1b') {
            restartLabel = 'Reiniciar Térreo (1B)';
            handlePauseRestart = startChapter1Scene1B;
          } else if (battlePhase === 'chapter1_1a') {
            restartLabel = 'Reiniciar Quarto (1A)';
            handlePauseRestart = startChapter1Scene1A;
          }
          const inTacticalBattle = !explorationState.active && (battlePhase === 'player' || battlePhase === 'enemy');
          return (
            <PauseModal
              restartLabel={restartLabel}
              showDangerZone={inTacticalBattle ? showDangerZone : undefined}
              onToggleDangerZone={
                inTacticalBattle
                  ? () => {
                      synthAudio.playSfx('select');
                      setShowDangerZone((v) => !v);
                    }
                  : undefined
              }
              enemySpeed={inTacticalBattle ? (settings.enemySpeed ?? 1) : undefined}
              onToggleEnemySpeed={inTacticalBattle ? handleToggleEnemySpeed : undefined}
              onResume={() => setScreenState('playing')}
              onRestart={handlePauseRestart}
              onOpenSettings={() => setShowSettings(true)}
              onReturnTitle={() => {
                setScreenState('title');
                synthAudio.setBgmMode('title_prologue');
              }}
            />
          );
        })()}

        {screenState === 'gameover' && battleOutcome === 'defeat' && (
          <OutcomeModal
            outcome={battleOutcome}
            metrics={metrics}
            heroProgress={heroProgress}
            isTokyoBattle={!isRooftopBattle && !isZenithBattle && (isTokyoBattle || isPlazaBattle)}
            isZenithBattle={!isRooftopBattle && isZenithBattle}
            isRooftopBattle={isRooftopBattle}
            hideRewards={isPrologueBattle}
            onReplay={() => {
              if (isRooftopBattle) {
                startChapter3RooftopBattleRef.current();
              } else if (isZenithBattle) {
                startChapter2Scene4A();
              } else if (isPlazaBattle) {
                startPlazaQuickBattle(activePlazaMonsterIdRef.current ?? 'plaza_mob_1');
              } else if (isTokyoBattle) {
                startChapter1Scene2BAmbush();
              } else {
                startPrologue();
              }
            }}
            onReturnTitle={() => {
              setScreenState('title');
              synthAudio.setBgmMode('title_prologue');
            }}
          />
        )}

        {showGallery && (
          <CharacterGalleryModal
            onClose={() => setShowGallery(false)}
            sailorVenusAwakened={
              sailorVenusAwakened ||
              ch4Scene2Completed ||
              Boolean(savedGame?.sailorVenusAwakened) ||
              Boolean(savedGame?.ch4Scene2Completed)
            }
          />
        )}

        <DialogueLogModal
          open={showDialogueLog}
          entries={dialogueLog}
          onClose={() => {
            synthAudio.playSfx('select');
            setShowDialogueLog(false);
          }}
        />

        {showShopModal && (
          <ShopModal
            coins={coins}
            inventory={battleInventory}
            onBuy={handleBuyShopItem}
            onClose={() => {
              synthAudio.playSfx('select');
              setShowShopModal(false);
              activeTokyoNpcRef.current = null;
              const pf = unitToFootPx(bunnyPosRef.current.x, bunnyPosRef.current.y);
              const distV = Math.min(
                Math.hypot(pf.x - TOKYO_2C_NPCS.vendor.x, pf.y - TOKYO_2C_NPCS.vendor.y),
                Math.hypot(pf.x - TOKYO_2C_NPCS.stall.x, pf.y - TOKYO_2C_NPCS.stall.y)
              );
              const nextMood = distV < TOKYO_2C_NPCS.vendor.waveRadius ? 'wave' : 'idle';
              tokyoVendorMoodRef.current = nextMood;
              updateExploration((prev) => ({
                ...prev,
                tokyoNpcState: prev.tokyoNpcState
                  ? { ...prev.tokyoNpcState, activeNpcId: null, vendorMood: nextMood }
                  : prev.tokyoNpcState,
              }));
            }}
          />
        )}

        <InventoryModal
          open={showInventoryModal && !(isPrologueBattle && !explorationState.active)}
          coins={coins}
          inventory={battleInventory}
          allies={units.filter((u) => u.faction === 'ally')}
          activeUnit={explorationState.active ? null : selectedUnit}
          heroProgress={heroProgress}
          mode={explorationState.active ? 'explore' : 'battle'}
          activeChapter={
            isZenithBattle ||
            explorationState.scene === '4a_zenite' ||
            explorationState.scene === '4b_zenite'
              ? 'chapter2_zenith'
              : 'chapter1'
          }
          onUseItemOnAlly={handleUseInventoryItemOnAlly}
          onUseItemOnParty={(itemId) => handleUseInventoryItemOnAlly(itemId, 'PARTY_ALL')}
          onClose={() => {
            synthAudio.playSfx('select');
            setShowInventoryModal(false);
          }}
        />

        {!showCh4Scene1 &&
          !showCrownBasement &&
          !showHikawaTemple &&
          !showOverworld &&
          !showCh4Scene2 &&
          screenState === 'title' &&
          ((hikawaCompleted && overworldUnlocked) ||
            Boolean(savedGame?.hikawaCompleted && savedGame?.overworldUnlocked)) && (
            <button
              type="button"
              onClick={() => {
                synthAudio.unlock();
                synthAudio.playSfx('select');
                setShowOverworld(true);
              }}
              className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 bg-gradient-to-r from-[#E5C97B] to-[#FACC15] hover:brightness-110 text-[#0B0F26] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl border-2 border-white/70 shadow-2xl cursor-pointer transition"
            >
              Explorar Mapa (Overworld) ▸
            </button>
          )}

        <JournalModal
          open={showJournalModal}
          progress={{
            mode: showCh4Scene1 || showCrownBasement || showHikawaTemple || showOverworld || showCh4Scene2
              ? 'exploration'
              : explorationState.active
              ? 'exploration'
              : isPrologueBattle
              ? 'prologue_battle'
              : 'tactical_battle',
            scene: showCrownBasement || showHikawaTemple || showOverworld || showCh4Scene2
              ? '4_2_base_secreta'
              : showCh4Scene1
              ? '4_1_telhado_noturno'
              : explorationState.scene,
            scene2CMode: explorationState.scene2CMode,
            bunnyOutfit: explorationState.bunnyOutfit,
            toastPickedUp: explorationState.toastPickedUp,
            talkedToMom: explorationState.talkedToMom,
            cutsceneDone2A: explorationState.cutsceneDone2A,
            classroomTalkedIds: explorationState.classroomTalkedIds,
            classroomBellRung: explorationState.classroomBellRung,
            collectedClassroomSnacks: explorationState.collectedClassroomSnacks,
            zenithInspectedIds: explorationState.zenithInspectedIds,
            courtyardBentoDone: explorationState.courtyardBentoDone,
            darkPortalActive: explorationState.darkPortalActive,
            postRooftopActive: explorationState.postRooftopActive,
            crownMamoruMet: explorationState.crownMamoruMet,
            crownSecretDoorOpen: explorationState.crownSecretDoorOpen,
            baseScanned: explorationState.baseScanned,
            ch4Scene1Completed: ch4Scene1Completed || Boolean(savedGame?.ch4Scene1Completed),
            ch4Scene2Completed: ch4Scene2Completed || Boolean(savedGame?.ch4Scene2Completed),
            sailorVenusAwakened:
              sailorVenusAwakened ||
              ch4Scene2Completed ||
              Boolean(savedGame?.sailorVenusAwakened) ||
              Boolean(savedGame?.ch4Scene2Completed),
            hikawaCompleted: hikawaCompleted || Boolean(savedGame?.hikawaCompleted),
            overworldUnlocked: Boolean(
              (hikawaCompleted && overworldUnlocked) ||
                (savedGame?.hikawaCompleted && savedGame?.overworldUnlocked)
            ),
            specialistsUnlocked:
              specialistsUnlocked || Boolean(savedGame?.specialistsUnlocked),
            chapter5Completed:
              chapter5Completed || Boolean(savedGame?.chapter5Completed),
            chapter6Completed:
              chapter6Completed || Boolean(savedGame?.chapter6Completed),
            chapter7Completed:
              chapter7Completed || Boolean(savedGame?.chapter7Completed),
            ch8Stage: loadChapter8Stage(),
            mirtaUnlocked:
              mirtaUnlocked || Boolean(savedGame?.mirtaUnlocked),
            tuxedoUnlocked:
              tuxedoUnlocked || chapter6Completed || Boolean(savedGame?.tuxedoUnlocked),
            faragondaKeyCollected:
              faragondaKeyCollected || Boolean(savedGame?.faragondaKeyCollected),
            defeatedBossIds,
            lightKeysCount: getCollectedLightKeys({
              specialistsUnlocked: specialistsUnlocked || Boolean(savedGame?.specialistsUnlocked),
              defeatedBossIds,
              faragondaKeyCollected:
                faragondaKeyCollected || Boolean(savedGame?.faragondaKeyCollected),
              chapter6Completed: chapter6Completed || Boolean(savedGame?.chapter6Completed),
            }).collectedCount,
            battleTemplateIds:
              showCh4Scene1 || showCrownBasement || showHikawaTemple || showCh4Scene2
                ? ch4JournalTemplateIds
                : units.map((u) => u.templateId),
          }}
          onAchievementUnlocked={(ach) => {
            setCoins((prev) => prev + ach.rewardCoins);
            synthAudio.playSfx('level_up');
            setGlobalAchToast(ach);
          }}
          onClose={() => {
            synthAudio.playSfx('select');
            setShowJournalModal(false);
          }}
        />
        <AchievementToast achievement={globalAchToast} />

        {showSettings && (
          <SettingsModal
            settings={settings}
            hasSave={Boolean(savedGame)}
            onChange={setSettings}
            onClearSave={() => {
              try {
                localStorage.removeItem(SAVE_STORAGE_KEY);
                localStorage.removeItem(COINS_STORAGE_KEY);
                localStorage.removeItem(INVENTORY_STORAGE_KEY);
                localStorage.removeItem(CH4_S1_DONE_KEY);
                localStorage.removeItem('winx_sm_ch4_s2_done');
                localStorage.removeItem('winx_sm_sailor_venus_awakened');
                localStorage.removeItem(CH4_BASEMENT_DONE_KEY);
                localStorage.removeItem(CH4_HIKAWA_DONE_KEY);
                localStorage.removeItem(OVERWORLD_UNLOCKED_KEY);
                localStorage.removeItem(SPECIALISTS_UNLOCKED_KEY);
                localStorage.removeItem(RED_FOUNTAIN_STAGE_KEY);
                localStorage.removeItem(CHAPTER5_STAGE_KEY);
                localStorage.removeItem(CHAPTER5_COMPLETED_KEY);
                localStorage.removeItem(CHAPTER6_STAGE_KEY);
                localStorage.removeItem(CHAPTER6_COMPLETED_KEY);
                localStorage.removeItem(CHAPTER7_STAGE_KEY);
                localStorage.removeItem(CHAPTER7_COMPLETED_KEY);
                localStorage.removeItem(MIRTA_UNLOCKED_KEY);
                localStorage.removeItem(TUXEDO_UNLOCKED_KEY);
                localStorage.removeItem(FARAGONDA_KEY_STORAGE_KEY);
                localStorage.removeItem(CLOUD_TOWER_GATE_OPENED_KEY);
                localStorage.removeItem(OVERWORLD_DEFEATED_BOSSES_KEY);
                localStorage.removeItem(OVERWORLD_CHEST_STORAGE_KEY);
                localStorage.removeItem(OVERWORLD_LAST_MAP_STORAGE_KEY);
                localStorage.removeItem(OVERWORLD_LEADER_STORAGE_KEY);
                localStorage.removeItem(OVERWORLD_PROGRESS_STORAGE_KEY);
                localStorage.removeItem(OVERWORLD_SQUAD_STORAGE_KEY);
                clearCh4BattleSnapshot();
              } catch {
                // ignore
              }
              setCh4Scene1Completed(false);
              setCh4Scene2Completed(false);
              setSailorVenusAwakened(false);
              setCrownBasementCompleted(false);
              hikawaCompletedRef.current = false;
              overworldUnlockedRef.current = false;
              setHikawaCompleted(false);
              setOverworldUnlocked(false);
              setSpecialistsUnlocked(false);
              setChapter5Completed(false);
              setChapter6Completed(false);
              setChapter7Completed(false);
              setMirtaUnlocked(false);
              setTuxedoUnlocked(false);
              setFaragondaKeyCollected(false);
              setDefeatedBossIds([]);
              setOverworldMapId(undefined);
              const freshInv = getDefaultInventory();
              const freshProgress = createDefaultHeroProgress();
              setSavedGame(null);
              battleStartCoinsRef.current = null;
              activeClassroomRoomIdRef.current = '3a_principal';
              collectedClassroomSnacksRef.current.clear();
              defeatedPlazaMonsterIdsRef.current = [];
              activePlazaMonsterIdRef.current = null;
              heroProgressRef.current = freshProgress;
              setHeroProgress(freshProgress);
              coinsRef.current = INITIAL_COINS;
              setCoins(INITIAL_COINS);
              battleInventoryRef.current = freshInv;
              setBattleInventory(freshInv);
              updateExploration((prev) => ({
                ...prev,
                inventory: freshInv,
                heroProgress: freshProgress,
                classroomRoomId: '3a_principal',
                collectedClassroomSnacks: [],
              }));
            }}
            onClose={() => setShowSettings(false)}
          />
        )}

        <SceneLoadingBanner visible={isSceneLoading} />
      </div>
      {explorationState.toastNotification &&
        (showCh4Scene1 ||
          showCh4Scene2 ||
          showCrownBasement ||
          showHikawaTemple ||
          showOverworld ||
          screenState === 'title') && (
          <div className="pointer-events-none fixed top-4 left-1/2 -translate-x-1/2 z-[120] px-4 py-1.5 rounded-full bg-[#0B0F26]/92 border border-amber-300/75 text-amber-100 text-xs sm:text-sm font-black shadow-xl backdrop-blur-xs">
            {explorationState.toastNotification}
          </div>
        )}
    </main>
  );
}
