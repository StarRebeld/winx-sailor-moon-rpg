import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { synthAudio } from './audio/synthAudio';
import {
  TacticalBattleCanvas,
  type CanvasRenderState,
} from './canvas/TacticalBattleCanvas';
import { CutInBanner } from './components/CutInBanner';
import { DialogueBox } from './components/DialogueBox';
import { ExplorationHud } from './components/ExplorationHud';
import { CharacterGalleryModal } from './components/CharacterGalleryModal';
import {
  Chapter1Part1EndModal,
  OutcomeModal,
  PauseModal,
  PrologueEndModal,
} from './components/GameStatusModals';
import { SettingsModal } from './components/SettingsModal';
import { TacticalHud } from './components/TacticalHud';
import { TitleScreen } from './components/TitleScreen';
import {
  BERYL_ORB_SHEET_URL,
  BUNNY_SLEEPING_HEAD_URL,
  CHARACTER_ASSETS,
  GALAXY_SPHERE_SHEET_URL,
  HANGING_UNIFORM_URL,
  MAP_ASSETS,
  PORTAL_CRASH_SHEET_URL,
  PROJECTILE_ASSETS,
  TRANSFORM_ASSETS,
} from './config/assetRegistry';
import {
  getProcessedCharacterAssets,
  getProcessedEffectAssets,
  getProcessedPortraitSet,
  getProcessedPortalCrashFrames,
  getProcessedStandaloneIcon,
  getProcessedTransformFrames,
  getProcessedTransformVfxFrames,
} from './canvas/spriteProcessor';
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
  TOKYO_BATTLE_MAP,
  TOKYO_STREET_MAP,
  createBerylUnit,
  createBunnyCivilUnit,
  createFairyStellaUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createLunaUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
  createSailorMoonUnit,
  createShadowFiendUnit,
  createStellaCivilUnit,
} from './game/scenarios';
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
  HOUSE_1A_COORDS,
  HOUSE_1B_COORDS,
  SCENE_1A_25D,
  SCENE_1B_25D,
  SCENE_2A_25D,
  TOKYO_STREET_COORDS,
  findPath25D,
  getFootHitbox25D,
  getScene25DConfig,
  pointInRect,
  resolveAxisSeparatedMove25D,
  type Vec2,
} from './game/house25d';
import {
  calculateMeleeDamage,
  calculateSkillDamage,
  checkBattleOutcome,
  chooseEnemyAction,
  computeAoeTiles,
  computeAttackThreatTiles,
  computeRangeTiles,
  computeReachableTiles,
  findPath,
  getUnitAt,
  isPassableTerrain,
  startFactionTurn,
} from './game/tacticalLogic';
import type {
  ActionMode,
  ActiveProjectile,
  BattleMetrics,
  BattlePhase,
  CutInData,
  Direction,
  ExplorationDialogue,
  ExplorationRenderState,
  FloatingPopup,
  GameScreenState,
  GameSettings,
  GridPoint,
  PrologueBeat,
  PrologueVisualState,
  SavedGameState,
  Skill,
  Unit,
} from './game/types';

const SAVE_STORAGE_KEY = 'winx_sailor_tactical_save_v1';
const SETTINGS_STORAGE_KEY = 'winx_sailor_tactical_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  bgmEnabled: true,
  bgmVolume: 0.35,
  sfxEnabled: true,
  sfxVolume: 0.55,
  gridOpacity: 0.38,
  cameraZoomEnabled: true,
  dialogueSpeed: 'normal',
};

const DEFAULT_PROLOGUE_VISUALS: PrologueVisualState = {
  portalTile: null,
  portalStyle: 'dark',
  sphereMode: 'normal',
  cracksVisible: false,
  orbVisionsActive: false,
};

const INACTIVE_EXPLORATION: ExplorationRenderState = {
  active: false,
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
  bunnyInBed: false,
  bunnyHasToast: false,
  toastPickedUp: false,
  talkedToMom: false,
  inventory: [],
  toastNotification: null,
  wardrobeTiles: [],
  stairTiles: [],
  tableTiles: [],
  exitTiles: [],
  bedTiles: [],
  deskTiles: [],
  tvTiles: [],
  portalCrashBeat: null,
  nearbyPrompt: null,
};

function sleep(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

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
  | 'ambush';

interface ExplorationWalkGoal {
  waypoints: Vec2[];
  waypointIndex: number;
  postWalkAction?: ExplorationInteractKind;
  enteringKitchenAfterBlock?: boolean;
  stuckTimer: number;
}

function animateDeltaTime(
  durationMs: number,
  onTick: (t: number) => void,
  shouldAbort: () => boolean
): Promise<boolean> {
  return new Promise((resolve) => {
    let last = performance.now();
    let elapsed = 0;
    const step = (now: number) => {
      if (shouldAbort()) {
        resolve(false);
        return;
      }
      const dt = Math.min(50, Math.max(0, now - last));
      last = now;
      elapsed += dt;
      const t = Math.min(1, elapsed / Math.max(1, durationMs));
      onTick(t);
      if (t >= 1) {
        resolve(true);
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });
}

function tileToWorld(tile: GridPoint, mapId = 'salao_dourado') {
  const slot = MAP_ASSETS[mapId] ?? MAP_ASSETS.salao_dourado;
  const th = slot.tileHeight ?? slot.tileSize;
  return {
    x: slot.gridOffsetX + (tile.x + 0.5) * slot.tileSize,
    y: slot.gridOffsetY + (tile.y + 0.5) * th,
  };
}

function getTacticalCameraTarget(
  focusUnit: Unit | null | undefined,
  zoom = 1.28,
  mapId = 'salao_dourado'
) {
  if (mapId === 'rua_toquio_battle') {
    const focusTile = focusUnit ? { x: focusUnit.x, y: focusUnit.y } : { x: 4.5, y: 2.5 };
    const w = tileToWorld(focusTile, mapId);
    return {
      x: 640 + (w.x - 640) * 0.22,
      y: 410 + (w.y - 410) * 0.2,
      zoom: 1.06,
    };
  }
  const focusTile = focusUnit
    ? { x: focusUnit.x, y: focusUnit.y }
    : { x: 9, y: 6 };
  const w = tileToWorld(focusTile, mapId);
  return { x: w.x, y: w.y, zoom };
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

  const [cutInData, setCutInData] = useState<CutInData | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const [metrics, setMetrics] = useState<BattleMetrics>({
    turns: 1,
    damageDealt: 0,
    skillsCast: 0,
    enemiesDefeated: 0,
  });

  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore storage failure
    }
    return DEFAULT_SETTINGS;
  });

  const [savedGame, setSavedGame] = useState<SavedGameState | null>(() => {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as SavedGameState;
    } catch {
      // ignore
    }
    return null;
  });

  const unitsRef = useRef<Unit[]>(units);
  unitsRef.current = units;

  const battlePhaseRef = useRef<BattlePhase>('prologue');

  const updateBattlePhase = useCallback((next: BattlePhase) => {
    battlePhaseRef.current = next;
    setBattlePhase(next);
  }, []);

  const getBattlePhase = useCallback((): BattlePhase => battlePhaseRef.current, []);

  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const activeRunIdRef = useRef(0);
  const isPrologueBattleRef = useRef(false);
  const [isPrologueBattle, setIsPrologueBattle] = useState(false);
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

  const explorationMovingRef = useRef(false);
  const heldDirsRef = useRef<Set<Direction>>(new Set());
  const walkGoalRef = useRef<ExplorationWalkGoal | null>(null);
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
  const momBlockCooldownUntilRef = useRef(0);
  const stairWarningCooldownUntilRef = useRef(0);
  const momNudgingRef = useRef(false);
  const bunnyInKitchenRef = useRef(false);
  const lastPromptRef = useRef<string | null>(null);
  const dialogueResolverRef = useRef<(() => void) | null>(null);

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

  // Pré-carrega sprites, efeitos mágicos e retratos HD do Prólogo e do Capítulo 1 (Parte 1)
  useEffect(() => {
    getProcessedStandaloneIcon('bunny_sleeping_head', BUNNY_SLEEPING_HEAD_URL);
    getProcessedStandaloneIcon('hanging_uniform', HANGING_UNIFORM_URL, {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 240,
      floodMaxChroma: 14,
      cleanCoolNeutralPockets: true,
    });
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
    for (const templateId of [
      'galaxia',
      'mega_trix',
      'icy',
      'darcy',
      'stormy',
      'beryl',
      'bunny_civil',
      'bunny_pajama',
      'luna',
      'stella_civil',
      'ikuko',
      'sailor_moon',
      'stella_winx',
      'shadow_fiend',
    ] as const) {
      const slot = CHARACTER_ASSETS[templateId];
      if (slot?.spriteBundle) {
        getProcessedCharacterAssets(templateId, slot.spriteBundle);
      }
      if (slot?.portraitGridUrl) {
        getProcessedPortraitSet(templateId, slot.portraitGridUrl);
      }
    }
    getProcessedTransformFrames(
      'sailor_moon_transform',
      TRANSFORM_ASSETS.sailor_moon_transform
    );
    getProcessedTransformVfxFrames(
      'sailor_moon_vfx',
      TRANSFORM_ASSETS.sailor_moon_vfx
    );
    getProcessedTransformFrames(
      'stella_winx_transform',
      TRANSFORM_ASSETS.stella_winx_transform
    );
    getProcessedTransformVfxFrames(
      'stella_winx_vfx',
      TRANSFORM_ASSETS.stella_winx_vfx
    );
    getProcessedPortalCrashFrames(
      'portal_crash_2a',
      PORTAL_CRASH_SHEET_URL
    );
    for (const proj of Object.values(PROJECTILE_ASSETS)) {
      if (proj.processedEffectUrl) {
        getProcessedEffectAssets(proj.id, {
          sheetUrl: proj.processedEffectUrl,
          frames: proj.frames,
        });
      }
    }
  }, []);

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
    (nextUnits: Unit[], nextTurn: number, nextMetrics: BattleMetrics) => {
      const inPrologue = isPrologueBattleRef.current;
      const payload: SavedGameState = {
        version: 1,
        savedAt: Date.now(),
        turnNumber: nextTurn,
        phase: 'player',
        prologueCompleted: !inPrologue,
        isPrologueBattle: inPrologue,
        units: nextUnits,
        metrics: nextMetrics,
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

    if (selectedUnit.hasActed) {
      return {
        moveTiles: [],
        attackTiles: [],
        aoePreviewTiles: [],
        threatTiles: [],
        healTiles: [],
      };
    }

    const activeBattleMap = isTokyoBattle ? TOKYO_BATTLE_MAP : GOLDEN_HALL_MAP;

    if (actionMode === 'melee') {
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

    if (actionMode === 'skill' && activeSkill) {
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
        aoePreviewTiles = computeAoeTiles(
          hoveredTile.x,
          hoveredTile.y,
          activeSkill.aoeRadius ?? 1,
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

    // Modo padrão 'select' / 'move': casas azuis alcançáveis + alcance vermelho
    const reachable = computeReachableTiles(selectedUnit, units, activeBattleMap);
    const threat = computeAttackThreatTiles(selectedUnit, reachable, activeBattleMap);
    return {
      moveTiles: reachable,
      attackTiles: [],
      aoePreviewTiles: [],
      threatTiles: threat,
      healTiles: [],
    };
  }, [
    actionMode,
    activeSkill,
    battlePhase,
    hoveredTile,
    isTokyoBattle,
    selectedUnit,
    units,
  ]);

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
        : battlePhase === 'chapter1_2a'
        ? TOKYO_STREET_MAP
        : battlePhase === 'chapter1_2b_ambush' ||
          battlePhase === 'chapter1_2b_victory' ||
          isTokyoBattle
        ? TOKYO_BATTLE_MAP
        : battlePhase === 'chapter1_end'
        ? TOKYO_STREET_MAP
        : inPrologueFlow && currentBeat?.sceneId === 'castelo_beryl'
        ? BERYL_CASTLE_MAP
        : GOLDEN_HALL_MAP;

    renderStateRef.current.map = nextMap;
    if (explorationState.active && explorationState.stage === 'free_roam') {
      const bp = bunnyPosRef.current;
      renderStateRef.current.units = units.map((u) =>
        u.templateId === 'bunny_civil'
          ? {
              ...u,
              x: Math.round(bp.x),
              y: Math.round(bp.y),
              renderX: bp.x,
              renderY: bp.y,
              direction: bp.dir,
              animState: bp.animState,
            }
          : u
      );
    } else {
      renderStateRef.current.units = units;
    }
    renderStateRef.current.selectedUnitId = selectedUnitId;
    renderStateRef.current.hoveredTile = hoveredTile;
    renderStateRef.current.moveTiles = tileHighlights.moveTiles;
    renderStateRef.current.attackTiles = tileHighlights.attackTiles;
    renderStateRef.current.aoePreviewTiles = tileHighlights.aoePreviewTiles;
    renderStateRef.current.threatTiles = tileHighlights.threatTiles;
    renderStateRef.current.healTiles = tileHighlights.healTiles;
    renderStateRef.current.gridOpacity = settings.gridOpacity;
    renderStateRef.current.cameraZoomEnabled = settings.cameraZoomEnabled;
    renderStateRef.current.isPrologue = inPrologueFlow;
    renderStateRef.current.prologueVisuals = prologueVisualsRef.current;
    renderStateRef.current.exploration = explorationState;
  }, [
    battlePhase,
    explorationState,
    hoveredTile,
    isTokyoBattle,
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
      battlePhase === 'chapter1_2b_victory'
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
      const mapId = isTokyoBattle ? TOKYO_BATTLE_MAP.id : GOLDEN_HALL_MAP.id;
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(focus, 1.28, mapId);
    }
  }, [battlePhase, isTokyoBattle, screenState, selectedUnit]);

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
          const projSpec = PROJECTILE_ASSETS.stormy_descarga_eletrica;
          projectilesRef.current = [
            ...projectilesRef.current,
            {
              id: `t3_${Date.now()}`,
              projectileId: 'stormy_descarga_eletrica',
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
      if (exp.scene === '2a_tokyo') {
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
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
    setScene2BVictory(false);
    setCutInData(null);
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
    setWhiteFlashKey((k) => k + 1);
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
      nearbyPrompt: null,
    };
    updateExploration(nextExp);
    setExplorationDialogue({
      speakerId: 'ikuko',
      speakerName: 'Mãe da Bunny',
      speakerTitle: 'Ikuko Tsukino · Andar de baixo',
      portraitMood: 'battle',
      text: 'Bunnyyyyy, acooooorda, que já estás atrasada para a escola!',
      offScreen: true,
    });
    updateBattlePhase('chapter1_1a');
    setScreenState('playing');
    synthAudio.unlock();
    synthAudio.startBgm('battle');
    synthAudio.playSfx('regen');
  }, [clearEnemyPhaseTimer, setPrologueBattleMode, updateBattlePhase, updateExploration]);

  const startChapter1Scene1B = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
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
    setWhiteFlashKey((k) => k + 1);
    updateExploration((prev) => ({
      ...prev,
      transformOverlay: null,
      bunnyBrooch: null,
      portalCrashBeat: null,
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_end');
  }, [updateBattlePhase, updateExploration]);

  const startChapter1Scene2BVictory = useCallback(() => {
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    setCutInData(null);
    setHoveredTile(null);
    setTokyoBattleMode(true);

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

    const lunaPerch: Unit = {
      ...createLunaUnit(Math.round(lunaSpot.x), Math.round(lunaSpot.y)),
      renderX: lunaSpot.x,
      renderY: lunaSpot.y,
      direction: 'left',
      animState: 'perch',
    };
    const survivingAllies = unitsRef.current.filter(
      (u) => u.faction === 'ally' && u.hp > 0
    );
    const sailor =
      survivingAllies.find((u) => u.templateId === 'sailor_moon') ??
      createSailorMoonUnit(1, 3);
    const stella =
      survivingAllies.find((u) => u.templateId === 'stella_winx') ??
      createFairyStellaUnit(1, 1);

    const victoryCast: Unit[] = [
      {
        ...sailor,
        x: Math.round(bunnySpot.x),
        y: Math.round(bunnySpot.y),
        renderX: bunnySpot.x,
        renderY: bunnySpot.y,
        animState: 'idle',
        direction: 'right',
      },
      {
        ...stella,
        x: Math.round(stellaSpot.x),
        y: Math.round(stellaSpot.y),
        renderX: stellaSpot.x,
        renderY: stellaSpot.y,
        animState: 'idle',
        direction: 'left',
      },
      lunaPerch,
    ];
    setUnits(victoryCast);
    unitsRef.current = victoryCast;
    renderStateRef.current.units = victoryCast;
    renderStateRef.current.map = TOKYO_STREET_MAP;
    renderStateRef.current.cameraTarget = { x: 430, y: 515, zoom: 1.36 };

    updateExploration((prev) => ({
      ...prev,
      active: true,
      scene: '2a_tokyo',
      stage: 'cutscene',
      bunnyOutfit: 'uniform',
      darkAmbushProgress: 0,
      skyPortal: null,
      scratchEffect: null,
      alertMark: null,
      portalCrashBeat: null,
      transformOverlay: null,
      bunnyBrooch: null,
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_2b_victory');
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
      await sleep(360);
      if (activeRunIdRef.current !== runId) return;

      const v1 = await showLine({
        speakerId: 'sailor_moon',
        speakerName: 'Sailor Moon',
        speakerTitle: 'Guerreira da Lua',
        portraitMood: 'neutral',
        text: 'Vencemos! Viu só?! Eu acabei de me transformar numa guerreira mágica de verdade… e meu cabelo nem desarrumou!',
      });
      if (!v1) return;

      const v2 = await showLine({
        speakerId: 'stella_winx',
        speakerName: 'Stella',
        speakerTitle: 'Fada de Solária',
        portraitMood: 'neutral',
        text: 'Modéstia à parte, meu Cetro de Solária brilhou! Nada mal para nossa estreia juntas, garota da lua!',
      });
      if (!v2) return;

      const v3 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Gata Misteriosa',
        portraitMood: 'battle',
        text: 'Excelente trabalho, meninas! Mas antes de comemorarem… Bunny, você já olhou para o relógio?!',
      });
      if (!v3) return;

      const v4 = await showLine({
        speakerId: 'sailor_moon',
        speakerName: 'Sailor Moon',
        speakerTitle: 'Pânico Total',
        portraitMood: 'damage',
        text: 'O RELÓGIO?! AI, MEU DEUS, EU ESTOU SUPER ATRASADA PRA ESCOLA! A professora vai me matar!',
      });
      if (!v4) return;

      const v5 = await showLine({
        speakerId: 'stella_winx',
        speakerName: 'Stella',
        speakerTitle: 'Princesa Animada',
        portraitMood: 'neutral',
        text: 'Uma escola terráquea?! Perfeito, eu vou junto! Mal posso esperar para conhecer a moda daqui!',
      });
      if (!v5) return;

      const v6 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'Suspirando',
        portraitMood: 'neutral',
        text: 'Eu só posso ter merecido isso… Vamos, corram! A próxima aula já vai começar!',
      });
      if (!v6) return;

      setScene2BVictory(true);
      setWhiteFlashKey((k) => k + 1);
      updateExploration((prev) => ({
        ...prev,
        active: false,
        transformOverlay: null,
        bunnyBrooch: null,
        nearbyPrompt: null,
      }));
      updateBattlePhase('chapter1_end');
    })();
  }, [clearEnemyPhaseTimer, setTokyoBattleMode, updateBattlePhase, updateExploration]);

  const startChapter1Scene2BAmbush = useCallback(() => {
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
    setTokyoBattleMode(true);
    setScene2BVictory(false);
    setTurnNumber(1);
    setMetrics({
      turns: 1,
      damageDealt: 0,
      skillsCast: 0,
      enemiesDefeated: 0,
    });
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);

    // Posições exatas na avenida frontal inferior (Cena 2A SEM grade, y ~ 74%-80%) e Luna no muro (y ~ 65%)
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
    const fiendSpots = TOKYO_STREET_COORDS.ambushFiends.map((pt) =>
      footPxToUnit(pt.x, pt.y)
    );

    const bunnyCivil: Unit = {
      ...createBunnyCivilUnit(Math.round(bunnySpot.x), Math.round(bunnySpot.y)),
      renderX: bunnySpot.x,
      renderY: bunnySpot.y,
      direction: 'right',
      animState: 'idle',
    };
    const stellaCivil: Unit = {
      ...createStellaCivilUnit(Math.round(stellaSpot.x), Math.round(stellaSpot.y)),
      renderX: stellaSpot.x,
      renderY: stellaSpot.y,
      direction: 'right',
      animState: 'idle',
    };
    const lunaPerch: Unit = {
      ...createLunaUnit(Math.round(lunaSpot.x), Math.round(lunaSpot.y)),
      renderX: lunaSpot.x,
      renderY: lunaSpot.y,
      direction: 'right',
      animState: 'perch',
    };

    const initialUnits: Unit[] = [bunnyCivil, stellaCivil, lunaPerch];
    setUnits(initialUnits);
    unitsRef.current = initialUnits;
    renderStateRef.current.units = initialUnits;
    renderStateRef.current.map = TOKYO_STREET_MAP;
    renderStateRef.current.cameraTarget = { x: 540, y: 495, zoom: 1.32 };

    updateExploration((prev) => ({
      ...prev,
      active: true,
      scene: '2a_tokyo',
      stage: 'cutscene',
      bunnyOutfit: 'uniform',
      skyPortal: null,
      scratchEffect: null,
      alertMark: null,
      portalCrashBeat: null,
      darkAmbushProgress: 1,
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
      footPx: { x: number; y: number };
      glowColor: string;
    }): Promise<boolean> => {
      const burstTile = footPxToUnit(opts.footPx.x, opts.footPx.y);
      renderStateRef.current.cameraTarget = {
        x: opts.footPx.x,
        y: opts.footPx.y - 60,
        zoom: 1.38,
      };
      const frames: Array<{
        frameIndex: number;
        vfxIndex: number;
        duration: number;
        baseAlpha: number;
      }> = [
        { frameIndex: 0, vfxIndex: 1, duration: 420, baseAlpha: 0 }, // Frame 1: Brooch / Ring
        { frameIndex: 1, vfxIndex: 1, duration: 520, baseAlpha: 0.95 }, // Frame 2: Effect 2 Starburst / Sunburst
        { frameIndex: 2, vfxIndex: 0, duration: 520, baseAlpha: 0.94 }, // Frame 3: Effect 1 Spiral Ribbons
        { frameIndex: 3, vfxIndex: 0, duration: 520, baseAlpha: 0.96 }, // Frame 4: Effect 1 Spiral Ribbons
        { frameIndex: 4, vfxIndex: 1, duration: 460, baseAlpha: 0.72 }, // Frame 5: Tiara / Wings glow
        { frameIndex: 5, vfxIndex: 2, duration: 760, baseAlpha: 0.98 }, // Frame 6: Effect 3 Halo / Crystal Ring
      ];

      for (const step of frames) {
        if (activeRunIdRef.current !== runId) return false;
        if (step.frameIndex === 1) {
          synthAudio.playSfx('cutin');
          emitBurst(burstTile.x, burstTile.y, opts.glowColor, 20);
        } else if (step.frameIndex === 2) {
          synthAudio.playSfx('heal');
        } else if (step.frameIndex === 5) {
          setWhiteFlashKey((k) => k + 1);
          synthAudio.playSfx('flash');
          emitBurst(burstTile.x, burstTile.y, '#FFFFFF', 24);
          emitBurst(burstTile.x, burstTile.y, opts.glowColor, 22);
        }

        const ok = await animateDeltaTime(
          step.duration,
          (t) => {
            const pulse = 0.88 + 0.24 * Math.sin(t * Math.PI);
            updateExploration({
              transformOverlay: {
                active: true,
                targetTemplateId: opts.targetTemplateId,
                sheetId: opts.sheetId,
                vfxId: opts.vfxId,
                frameIndex: step.frameIndex,
                vfxIndex: step.vfxIndex,
                vfxScale: pulse * (step.frameIndex === 5 ? 1.18 : 1.02),
                vfxRotation:
                  step.vfxIndex === 0
                    ? t * Math.PI * 1.4
                    : step.vfxIndex === 1
                    ? (step.frameIndex + t) * Math.PI * 1.2
                    : t * Math.PI * 0.9,
                vfxAlpha: step.baseAlpha * (step.frameIndex === 1 ? 0.5 + 0.5 * Math.sin(t * Math.PI) : 1),
                x: opts.footPx.x,
                y: opts.footPx.y,
                scale: 1.28,
                glowColor: opts.glowColor,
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
      // 1. Três Demônios das Sombras se materializam na avenida frontal inferior (Cena 2A)
      await sleep(320);
      if (activeRunIdRef.current !== runId) return;

      const streetFiends: Unit[] = fiendSpots.map((spot, idx) => ({
        ...createShadowFiendUnit(idx + 1, Math.round(spot.x), Math.round(spot.y)),
        renderX: spot.x,
        renderY: spot.y,
        direction: 'left',
      }));

      synthAudio.playSfx('hit');
      renderStateRef.current.shakeTrauma = 0.55;
      streetFiends.forEach((f, idx) => {
        emitBurst(
          f.renderX,
          f.renderY,
          idx === 0 ? '#A855F7' : idx === 1 ? '#9333EA' : '#C084FC',
          22
        );
      });

      const withFiends = [...initialUnits, ...streetFiends];
      setUnits(withFiends);
      unitsRef.current = withFiends;
      renderStateRef.current.units = withFiends;

      const l1 = await showLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Assustada',
        portraitMood: 'damage',
        text: 'E-EI! O que são essas criaturas sombrias aparecendo bem no meio da rua?!',
      });
      if (!l1) return;

      const l2 = await showLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'No Muro de Pedra',
        portraitMood: 'battle',
        text: 'Bunny, pegue isto rápido! Você precisa despertar seu poder para salvar todos nós!',
      });
      if (!l2) return;

      // 2. Luna arremessa o broche lunar dourado em arco do muro até a Bunny
      const lunaPx = TOKYO_STREET_COORDS.lunaWallPerchFoot;
      const bunnyPx = TOKYO_STREET_COORDS.bunnyAfterCrash;
      synthAudio.playSfx('heal');
      const tossed = await animateDeltaTime(
        680,
        (t) => {
          const arcY = Math.sin(t * Math.PI) * 90;
          updateExploration({
            bunnyBrooch: {
              x: lunaPx.x + (bunnyPx.x - lunaPx.x) * t,
              y: lunaPx.y - 24 + (bunnyPx.y - 36 - (lunaPx.y - 24)) * t - arcY,
              progress: t,
            },
          });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!tossed) return;
      updateExploration({ bunnyBrooch: null });
      emitBurst(bunnySpot.x, bunnySpot.y, '#FACC15', 22);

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

      // 3. Transformação da Bunny -> Sailor Moon na avenida frontal inferior (sem grade!)
      const bunnyTransformed = await playTransformSequence({
        targetTemplateId: 'bunny_civil',
        sheetId: 'sailor_moon_transform',
        vfxId: 'sailor_moon_vfx',
        footPx: TOKYO_STREET_COORDS.bunnyAfterCrash,
        glowColor: '#F472B6',
      });
      if (!bunnyTransformed) return;

      const sailorOnStreet: Unit = {
        ...createSailorMoonUnit(Math.round(bunnySpot.x), Math.round(bunnySpot.y)),
        renderX: bunnySpot.x,
        renderY: bunnySpot.y,
        direction: 'right',
      };
      const afterSailor = unitsRef.current.map((u) =>
        u.templateId === 'bunny_civil' ? sailorOnStreet : u
      );
      setUnits(afterSailor);
      unitsRef.current = afterSailor;
      renderStateRef.current.units = afterSailor;
      updateExploration({ transformOverlay: null });

      const l5 = await showLine({
        speakerId: 'sailor_moon',
        speakerName: 'Sailor Moon',
        speakerTitle: 'Guerreira da Lua',
        portraitMood: 'battle',
        text: 'Em nome da Lua, vou castigar-te!',
      });
      if (!l5) return;

      // 4. Transformação da Stella -> Magic Winx na avenida frontal inferior (sem grade!)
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
        footPx: TOKYO_STREET_COORDS.stellaAfterCrash,
        glowColor: '#FB923C',
      });
      if (!stellaTransformed) return;

      const stellaOnStreet: Unit = {
        ...createFairyStellaUnit(Math.round(stellaSpot.x), Math.round(stellaSpot.y)),
        renderX: stellaSpot.x,
        renderY: stellaSpot.y,
        direction: 'right',
      };
      const afterStella = unitsRef.current.map((u) =>
        u.templateId === 'stella_civil' ? stellaOnStreet : u
      );
      setUnits(afterStella);
      unitsRef.current = afterStella;
      renderStateRef.current.units = afterStella;
      updateExploration({ transformOverlay: null });

      const l7 = await showLine({
        speakerId: 'stella_winx',
        speakerName: 'Stella',
        speakerTitle: 'Fada de Solária',
        portraitMood: 'battle',
        text: 'Luz de Solária! Agora é com a gente, Sailor Moon!',
      });
      if (!l7) return;

      // 5. Clarão branco cinematográfico -> transição para a Arena Tática Horizontal 10x6 (Cena 2B)
      setWhiteFlashKey((k) => k + 1);
      synthAudio.playSfx('flash');
      await sleep(360);
      if (activeRunIdRef.current !== runId) return;

      const sailorBattleUnit = createSailorMoonUnit(1, 3);
      const stellaBattleUnit = createFairyStellaUnit(1, 1);
      const fiend1 = createShadowFiendUnit(1, 7, 1);
      const fiend2 = createShadowFiendUnit(2, 8, 3);
      const fiend3 = createShadowFiendUnit(3, 7, 4);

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
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    dialogueResolverRef.current = null;
    clearEnemyPhaseTimer();
    setTokyoBattleMode(false);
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
    const stellaCrash = footPxToUnit(
      TOKYO_STREET_COORDS.stellaCrashFoot.x,
      TOKYO_STREET_COORDS.stellaCrashFoot.y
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
        x: 380,
        y: 525,
        zoom: SCENE_2A_25D.cameraZoom,
      };
      setUnits(renderStateRef.current.units.map((u) => ({ ...u })));

      // 7. Discussão cômica entre Bunny e Stella (+ Luna do alto do muro)
      const l6 = await showCutsceneLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Fada de Solaria',
        portraitMood: 'damage',
        text: 'Ai, ai, ai! Meu cetro! Quem deixou uma calçada tão dura bem debaixo do meu portal?!',
      });
      if (!l6) return;

      // Prepara posições individuais Idle e transiciona para Frame 3 (discussão lado a lado)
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
      updateExploration({ portalCrashBeat: 'arguing' });
      const l7 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Estudante Indignada',
        portraitMood: 'battle',
        text: 'Calçada?! Você acabou de cair em cima de MIM! Meu cabelo, minha saia… você tem noção da hora?!',
      });
      if (!l7) return;

      patchLiveUnit('stella_civil', { animState: 'idle', direction: 'left' });
      const l8 = await showCutsceneLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Princesa do Sol',
        portraitMood: 'battle',
        text: 'Desculpa aí, senhorita maria-chiquinha! Não é culpa minha se o portal de Solaria resolveu dar uma parada em… espera, onde estamos?!',
      });
      if (!l8) return;

      const l9 = await showCutsceneLine({
        speakerId: 'bunny_civil',
        speakerName: 'Bunny Tsukino',
        speakerTitle: 'Tóquio',
        portraitMood: 'neutral',
        text: 'Em Tóquio! E eu juro que hoje ia ser só um dia normal…',
      });
      if (!l9) return;

      const l10 = await showCutsceneLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Confiante',
        portraitMood: 'neutral',
        text: 'Relaxa! Como Princesa Stella, vou garantir que tudo volte ao normal num piscar de…',
      });
      if (!l10) return;

      // 8. Sombras dimensionais começam a se reunir na avenida (gancho para a emboscada!)
      updateExploration({ portalCrashBeat: null });
      synthAudio.playSfx('hit');
      renderStateRef.current.cameraTarget = {
        x: 520,
        y: 525,
        zoom: 1.3,
      };
      const ambushUnit = footPxToUnit(
        TOKYO_STREET_COORDS.ambushCenter.x,
        TOKYO_STREET_COORDS.ambushCenter.y
      );
      emitBurst(ambushUnit.x, ambushUnit.y, '#A855F7', 22);
      const shadowed = await animateDeltaTime(
        1100,
        (t) => {
          updateExploration({ darkAmbushProgress: t });
        },
        () => activeRunIdRef.current !== runId
      );
      if (!shadowed) return;

      const l11 = await showCutsceneLine({
        speakerId: 'luna',
        speakerName: 'Luna',
        speakerTitle: 'No Muro de Pedra',
        portraitMood: 'battle',
        text: 'Meninas, chega de discutir! Sombras dimensionais estão se concentrando na avenida… elas sentiram a energia do portal!',
      });
      if (!l11) return;

      const l12 = await showCutsceneLine({
        speakerId: 'stella_civil',
        speakerName: 'Stella',
        speakerTitle: 'Pronta para Lutar',
        portraitMood: 'battle',
        text: 'Chega de papo! Preparem-se, vamos mostrar para essas sombras quem manda aqui!',
      });
      if (!l12) return;

      // 9. Inicia imediatamente a Cena 2B (Emboscada, Transformações & Batalha Tática 10x6)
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
        updateExploration((prev) => {
          const existingToast = prev.inventory.find(
            (item) => item.id === 'pao_torrado'
          );
          const nextInventory = existingToast
            ? prev.inventory.map((item) =>
                item.id === 'pao_torrado'
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              )
            : [
                ...prev.inventory,
                {
                  id: 'pao_torrado',
                  name: 'Pão Torrado',
                  quantity: 1,
                  healHp: 40,
                  description: 'Recupera +40 HP.',
                },
              ];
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
      explorationDialogueRef.current
    ) {
      return;
    }
    walkGoalRef.current = null;
    heldDirsRef.current.add(dir);
  }, []);

  const handleDirectionUp = useCallback((dir: Direction) => {
    heldDirsRef.current.delete(dir);
  }, []);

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

    synthAudio.playSfx('select');
    setExplorationDialogue(null);
    heldDirsRef.current.clear();
    walkGoalRef.current = null;
    updateExploration({ tvNewsOpen: false });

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
  }, [computeNearbyPromptPx, updateExploration]);

  const handleExplorationInteract = useCallback(() => {
    const exp = explorationRef.current;
    if (!exp.active || exp.stage !== 'free_roam' || explorationDialogueRef.current) {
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

    if (exp.scene === '2a_tokyo') {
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
        explorationDialogueRef.current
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

      if (exp.scene === '2a_tokyo') {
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

  // Loop contínuo a 60 FPS para exploração 2.5D fluida (polígonos exatos, hitbox nos pés, ~155 px/s)
  useEffect(() => {
    if (
      screenState !== 'playing' ||
      (battlePhase !== 'chapter1_1a' &&
        battlePhase !== 'chapter1_1b' &&
        battlePhase !== 'chapter1_2a')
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
      extraAnimTimer = 0
    ) => {
      const bp = bunnyPosRef.current;
      bp.x = x;
      bp.y = y;
      bp.dir = dir;
      bp.animState = animState;

      const gx = Math.round(x);
      const gy = Math.round(y);
      const liveUnits = renderStateRef.current.units;
      for (let i = 0; i < liveUnits.length; i++) {
        if (liveUnits[i].templateId === 'bunny_civil') {
          liveUnits[i] = {
            ...liveUnits[i],
            x: gx,
            y: gy,
            renderX: x,
            renderY: y,
            direction: dir,
            animState,
            animTimer: liveUnits[i].animTimer + extraAnimTimer,
          };
          break;
        }
      }
      const refUnits = unitsRef.current;
      for (let i = 0; i < refUnits.length; i++) {
        if (refUnits[i].templateId === 'bunny_civil') {
          refUnits[i] = {
            ...refUnits[i],
            x: gx,
            y: gy,
            renderX: x,
            renderY: y,
            direction: dir,
            animState,
          };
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

      const solidNpcBoxes =
        exp.scene === '1b_terreo'
          ? renderStateRef.current.units
              .filter((u) => u.templateId === 'ikuko')
              .map((u) => {
                const f = unitToFootPx(u.renderX, u.renderY);
                return makeFootBox(f.x, f.y, { halfW: 10, height: 12 });
              })
          : [];

      let vx = 0;
      let vy = 0;
      let maxStepLen = Infinity;
      const held = heldDirsRef.current;
      let activeGoal = walkGoalRef.current;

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
          vx = (ix / mag) * EXPLORATION_WALK_SPEED_PX;
          vy = (iy / mag) * EXPLORATION_WALK_SPEED_PX;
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
          vx = (diffX / dist) * EXPLORATION_WALK_SPEED_PX;
          vy = (diffY / dist) * EXPLORATION_WALK_SPEED_PX;
          maxStepLen = dist;
          break;
        }

        if (activeGoal.waypointIndex >= activeGoal.waypoints.length) {
          const finishedGoal = activeGoal;
          walkGoalRef.current = null;
          activeGoal = null;
          syncLiveBunnyUnit(bp.x, bp.y, bp.dir, 'idle');
          const nextPrompt = computeNearbyPromptPx(curFoot.x, curFoot.y, exp);
          if (nextPrompt !== lastPromptRef.current) {
            lastPromptRef.current = nextPrompt;
            updateExploration({ nearbyPrompt: nextPrompt });
          }
          if (finishedGoal.postWalkAction) {
            if (
              finishedGoal.postWalkAction === 'mom_block' &&
              now < momBlockCooldownUntilRef.current
            ) {
              // Ignora disparo imediato durante cooldown da mãe
            } else {
              triggerExplorationInteractionAt(finishedGoal.postWalkAction);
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
                triggerExplorationInteractionAt('mom_block');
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
          isMovingAnim ? dt * 0.25 : 0
        );

        // Gatilho automático da escada na Cena 1A
        if (
          exp.scene === '1a_quarto' &&
          pointInRect(resolved.x, resolved.y, HOUSE_1A_COORDS.stairExitZone)
        ) {
          if (exp.bunnyOutfit !== 'uniform') {
            if (now >= stairWarningCooldownUntilRef.current) {
              triggerExplorationInteractionAt('stair');
            }
          } else {
            heldDirsRef.current.clear();
            walkGoalRef.current = null;
            startChapter1Scene1B();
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
            moveIkukoToBlockKitchen(activeRunIdRef.current);
          }

          if (
            exp.momBlockingKitchen &&
            now >= momBlockCooldownUntilRef.current &&
            pointInRect(resolved.x, resolved.y, HOUSE_1B_COORDS.kitchenBlockTriggerRect) &&
            (vy < -1 || vx > 1 || Boolean(activeGoal?.enteringKitchenAfterBlock))
          ) {
            triggerExplorationInteractionAt('mom_block');
            rafId = requestAnimationFrame(tick);
            return;
          }

          if (pointInRect(resolved.x, resolved.y, HOUSE_1B_COORDS.genkanExitZone)) {
            finishChapter1Part1();
            rafId = requestAnimationFrame(tick);
            return;
          }
        }

        const nextPrompt = computeNearbyPromptPx(resolved.x, resolved.y, exp);
        if (nextPrompt !== lastPromptRef.current) {
          lastPromptRef.current = nextPrompt;
          updateExploration({ nearbyPrompt: nextPrompt });
        }
      } else if (bp.animState !== 'idle') {
        syncLiveBunnyUnit(bp.x, bp.y, bp.dir, 'idle');
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    battlePhase,
    computeNearbyPromptPx,
    finishChapter1Part1,
    moveIkukoToBlockKitchen,
    screenState,
    startChapter1Scene1B,
    triggerExplorationInteractionAt,
    updateExploration,
  ]);

  const startBattleDirect = useCallback(
    (
      initialUnits?: Unit[],
      resumeTurn = 1,
      resumeMetrics?: BattleMetrics,
      preservePrologueMode = false
    ) => {
      activeRunIdRef.current += 1;
      clearEnemyPhaseTimer();
      explorationMovingRef.current = false;
      setExplorationDialogue(null);
      updateExploration(INACTIVE_EXPLORATION);
      setPrologueBattleMode(preservePrologueMode);
      setTokyoBattleMode(false);
      setScene2BVictory(false);
      const alliesAndEnemies = initialUnits ?? [
        createGalaxiaUnit(),
        ...createPrologueBattleEnemies(),
      ];
      const nextVisuals: PrologueVisualState = preservePrologueMode
        ? {
            ...DEFAULT_PROLOGUE_VISUALS,
            cracksVisible: true,
            sphereMode: 'elevated_chaos',
          }
        : { ...DEFAULT_PROLOGUE_VISUALS };
      prologueVisualsRef.current = nextVisuals;
      renderStateRef.current.prologueVisuals = nextVisuals;
      renderStateRef.current.map = GOLDEN_HALL_MAP;
      setFinalWhiteFade(false);
      setUnits(alliesAndEnemies);
      unitsRef.current = alliesAndEnemies;
      setTurnNumber(resumeTurn);
      setMetrics(
        resumeMetrics ?? {
          turns: resumeTurn,
          damageDealt: 0,
          skillsCast: 0,
          enemiesDefeated: 0,
        }
      );
      const firstAlly = alliesAndEnemies.find((u) => u.faction === 'ally') ?? null;
      setSelectedUnitId(firstAlly?.id ?? null);
      setActionMode('select');
      setActiveSkill(null);
      setBattleOutcome('victory');
      updateBattlePhase('player');
      setScreenState('playing');
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        firstAlly,
        1.28
      );
      saveProgress(alliesAndEnemies, resumeTurn, resumeMetrics ?? {
        turns: resumeTurn,
        damageDealt: 0,
        skillsCast: 0,
        enemiesDefeated: 0,
      });
      synthAudio.unlock();
      synthAudio.startBgm('battle');
    },
    [clearEnemyPhaseTimer, saveProgress, setPrologueBattleMode, setTokyoBattleMode, updateBattlePhase, updateExploration]
  );

  const startPrologue = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    activeRunIdRef.current += 1;
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    setExplorationDialogue(null);
    updateExploration(INACTIVE_EXPLORATION);
    setPrologueBattleMode(false);
    setTokyoBattleMode(false);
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
    });
    setSelectedUnitId(null);
    setActionMode('select');
    setActiveSkill(null);
    setBattleOutcome('victory');
    updateBattlePhase('prologue');
    setScreenState('playing');
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };
    synthAudio.unlock();
    synthAudio.playSfx('select');
    synthAudio.startBgm('battle');
    triggerPrologueBeatEffects(PROLOGUE_SCRIPT[0], runId);
  }, [clearEnemyPhaseTimer, setPrologueBattleMode, setTokyoBattleMode, triggerPrologueBeatEffects, updateBattlePhase, updateExploration]);

  const handleContinueSaved = useCallback(() => {
    if (!savedGame) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    synthAudio.unlock();
    synthAudio.playSfx('select');
    const resumePrologue = Boolean(
      savedGame.isPrologueBattle ?? !savedGame.prologueCompleted
    );
    startBattleDirect(
      savedGame.units,
      savedGame.turnNumber,
      savedGame.metrics,
      resumePrologue
    );
  }, [savedGame, startBattleDirect]);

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
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreenState('paused');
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
        }
      } else if (screenState === 'paused' && !showSettings) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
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

  const advancePrologue = useCallback(() => {
    const currentBeat = PROLOGUE_SCRIPT[prologueIndex];
    if (currentBeat?.text) {
      synthAudio.playSfx('select');
    }

    // Parte B: inicia a batalha-tutorial jogável (Galática vs Icy, Darcy & Stormy) sem caixas intrusivas
    if (currentBeat?.startTutorialBattleAfter) {
      activeRunIdRef.current += 1;
      clearEnemyPhaseTimer();
      setPrologueBattleMode(true);
      updatePrologueVisuals({
        portalTile: null,
        cracksVisible: true,
        sphereMode: 'elevated_chaos',
      });
      const battleUnits = [
        createGalaxiaUnit(),
        ...createPrologueBattleEnemies(),
      ];
      setUnits(battleUnits);
      unitsRef.current = battleUnits;
      setTurnNumber(1);
      setSelectedUnitId('ally_galaxia');
      setActionMode('select');
      setActiveSkill(null);
      updateBattlePhase('player');
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(
        battleUnits[0],
        1.28
      );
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
    clearEnemyPhaseTimer,
    prologueIndex,
    setPrologueBattleMode,
    startChapter1Scene1A,
    triggerPrologueBeatEffects,
    updateBattlePhase,
    updatePrologueVisuals,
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
    activeRunIdRef.current += 1;
    clearEnemyPhaseTimer();
    setPrologueBattleMode(false);
    setCutInData(null);
    synthAudio.playSfx('flash');
    startChapter1Scene1A();
  }, [clearEnemyPhaseTimer, setPrologueBattleMode, startChapter1Scene1A]);

  const resolveBattleOutcome = useCallback(
    (outcome: 'victory' | 'defeat', runId: number) => {
      clearEnemyPhaseTimer();
      setCutInData(null);
      setHoveredTile(null);
      if (outcome === 'victory') {
        if (isPrologueBattleRef.current) {
          // Fluxo obrigatório ao vencer a batalha do Prólogo: sem modal de vitória; dispara imediatamente a cutscene pós-batalha (Triggers 4–9)
          setPrologueBattleMode(false);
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
          return;
        }

        if (isTokyoBattleRef.current) {
          startChapter1Scene2BVictory();
          return;
        }

        synthAudio.playSfx('victory');
        setBattleOutcome('victory');
        updateBattlePhase('victory');
        setScreenState('gameover');
        return;
      }

      // Somente quando as aliadas ficam com HP <= 0 e ainda há inimigos vivos
      setPrologueBattleMode(false);
      synthAudio.playSfx('defeat');
      setBattleOutcome('defeat');
      updateBattlePhase('defeat');
      setScreenState('gameover');
    },
    [clearEnemyPhaseTimer, setPrologueBattleMode, startChapter1Scene2BVictory, triggerPrologueBeatEffects, updateBattlePhase]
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

      const activeMap = isTokyoBattleRef.current ? TOKYO_BATTLE_MAP : GOLDEN_HALL_MAP;

      updateBattlePhase('animating');
      setActionMode('select');
      setActiveSkill(null);

      // Foca câmera suave entre atacante e alvo com zoom
      const midPoint = {
        x: (attacker.x + centerTile.x) / 2,
        y: (attacker.y + centerTile.y) / 2,
      };
      const wMid = tileToWorld(midPoint, activeMap.id);
      renderStateRef.current.cameraTarget = {
        x: activeMap.id === 'rua_toquio_battle' ? 640 + (wMid.x - 640) * 0.25 : wMid.x,
        y: activeMap.id === 'rua_toquio_battle' ? 410 + (wMid.y - 410) * 0.22 : wMid.y,
        zoom: activeMap.id === 'rua_toquio_battle' ? 1.16 : 1.38,
      };

      const faceDir =
        centerTile.x < attacker.x
          ? 'left'
          : centerTile.x > attacker.x
          ? 'right'
          : attacker.direction;

      // Cut-in cinematográfico para habilidades supremas
      if (kind === 'skill' && skill?.isSupreme) {
        synthAudio.playSfx('cutin');
        setCutInData({
          unitTemplateId: attacker.templateId,
          unitName: attacker.name,
          unitTitle: attacker.title,
          faction: attacker.faction,
          skillName: skill.name,
          quote: skill.quote,
          accentColor:
            attacker.templateId === 'icy'
              ? '#38BDF8'
              : attacker.templateId === 'darcy'
              ? '#C084FC'
              : attacker.templateId === 'stormy'
              ? '#EC4899'
              : attacker.templateId === 'sailor_moon'
              ? '#F472B6'
              : attacker.templateId === 'stella_winx'
              ? '#FB923C'
              : '#FACC15',
        });
        await sleep(1450);
        if (activeRunIdRef.current !== runId) return;
        setCutInData(null);
      }

      // Animação de golpe / conjuração
      setUnits((prev) =>
        prev.map((u) =>
          u.id === attacker.id
            ? {
                ...u,
                direction: faceDir,
                animState: kind === 'melee' ? 'melee' : 'cast',
                animTimer: 0,
              }
            : u
        )
      );

      if (kind === 'melee') {
        synthAudio.playSfx('melee');
        await sleep(240);
      } else if (skill) {
        synthAudio.playSfx('cast');
        const projSpec =
          PROJECTILE_ASSETS[skill.projectileId] ??
          PROJECTILE_ASSETS.galaxia_feixe_estelar;
        const projDuration =
          projSpec.renderMode === 'area_impact' ? 0.56 : 0.42;
        projectilesRef.current = [
          ...projectilesRef.current,
          {
            id: `${Date.now()}`,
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
        renderStateRef.current.projectiles = projectilesRef.current;
        await sleep(Math.round(projDuration * 1000));
      }

      if (activeRunIdRef.current !== runId) return;

      const latestAttacker =
        unitsRef.current.find((u) => u.id === attackerId) ?? attacker;

      let nextUnits = unitsRef.current;

      if (kind === 'skill' && skill && skill.type === 'aoe') {
        // Habilidade em área 3x3 (ex: Chuva de Meteoros, Choro Supersônico, Explosão Estelar)
        const aoeTiles = computeAoeTiles(
          centerTile.x,
          centerTile.y,
          skill.aoeRadius ?? 1,
          activeMap
        );
        const aoeKeys = new Set(aoeTiles.map((t) => `${t.x},${t.y}`));
        const targetFaction = latestAttacker.faction === 'ally' ? 'enemy' : 'ally';
        const impactedEnemies = unitsRef.current.filter(
          (u) => u.faction === targetFaction && u.hp > 0 && aoeKeys.has(`${u.x},${u.y}`)
        );

        let totalDamage = 0;
        let defeatedCount = 0;
        const damageById = new Map<
          string,
          { damage: number; hpDamage: number; nextBarrier: number; isCrit: boolean; defeated: boolean; stunned: boolean }
        >();

        for (const enemy of impactedEnemies) {
          const s = calculateSkillDamage(
            latestAttacker,
            enemy,
            skill,
            activeMap
          );
          const curBarrier = enemy.barrierHp ?? 0;
          const absorbed = Math.min(curBarrier, s.amount);
          const hpDamage = s.amount - absorbed;
          const nextBarrier = curBarrier - absorbed;
          const newHp = Math.max(0, enemy.hp - hpDamage);
          const defeated = newHp <= 0;
          const appliedStun =
            !defeated && Boolean(skill.stunChance && Math.random() < skill.stunChance);
          totalDamage += s.amount;
          if (defeated) defeatedCount += 1;
          damageById.set(enemy.id, {
            damage: s.amount,
            hpDamage,
            nextBarrier,
            isCrit: s.isCrit,
            defeated,
            stunned: appliedStun,
          });
          addPopup(
            enemy.x,
            enemy.y,
            absorbed > 0 && hpDamage === 0
              ? 'ABSORVIDO!'
              : s.isCrit
              ? `CRÍTICO -${hpDamage}!`
              : `-${hpDamage}`,
            s.isCrit ? 'crit' : 'damage'
          );
          if (appliedStun) {
            addPopup(enemy.x, enemy.y - 0.35, 'ATORDOADO!', 'system');
          }
        }

        const aoeSpec = PROJECTILE_ASSETS[skill.projectileId];
        synthAudio.playSfx('hit');
        renderStateRef.current.shakeTrauma = 0.62;
        emitBurst(centerTile.x, centerTile.y, aoeSpec?.color ?? '#FACC15', 30);

        if (latestAttacker.faction === 'ally') {
          setMetrics((m) => ({
            ...m,
            damageDealt: m.damageDealt + totalDamage,
            skillsCast: m.skillsCast + 1,
            enemiesDefeated: m.enemiesDefeated + defeatedCount,
          }));
        }

        nextUnits = unitsRef.current.map((u) => {
          if (u.id === latestAttacker.id) {
            return {
              ...u,
              mp: Math.max(0, u.mp - skill.mpCost),
              hasMoved: true,
              hasActed: true,
              animState: 'idle',
            };
          }
          const hit = damageById.get(u.id);
          if (hit) {
            return {
              ...u,
              hp: Math.max(0, u.hp - hit.hpDamage),
              barrierHp: hit.nextBarrier,
              stunned: hit.stunned ? true : u.stunned,
              hitFlashTimer: 0.18,
              animState: hit.defeated ? 'defeat' : 'damage',
              animTimer: 0,
            };
          }
          return u;
        });
      } else if (kind === 'skill' && skill && skill.type === 'heal' && target) {
        const latestTarget =
          unitsRef.current.find((u) => u.id === target.id) ?? target;
        const { amount } = calculateSkillDamage(
          latestAttacker,
          latestTarget,
          skill,
          activeMap
        );
        const barrierGain = skill.barrierAmount ?? 0;
        synthAudio.playSfx('heal');
        emitBurst(latestTarget.x, latestTarget.y, barrierGain > 0 ? '#FDE047' : '#34D399', 22);
        addPopup(
          latestTarget.x,
          latestTarget.y,
          barrierGain > 0 ? `+${amount} HP · Escudo +${barrierGain}` : `+${amount} HP`,
          'heal'
        );

        nextUnits = unitsRef.current.map((u) => {
          if (u.id === latestAttacker.id && u.id === latestTarget.id) {
            return {
              ...u,
              hp: Math.min(u.maxHp, u.hp + amount),
              barrierHp: (u.barrierHp ?? 0) + barrierGain,
              mp: Math.max(0, u.mp - skill.mpCost),
              hasMoved: true,
              hasActed: true,
              animState: 'idle',
            };
          }
          if (u.id === latestAttacker.id) {
            return {
              ...u,
              mp: Math.max(0, u.mp - skill.mpCost),
              hasMoved: true,
              hasActed: true,
              animState: 'idle',
            };
          }
          if (u.id === latestTarget.id) {
            return {
              ...u,
              hp: Math.min(u.maxHp, u.hp + amount),
              barrierHp: (u.barrierHp ?? 0) + barrierGain,
            };
          }
          return u;
        });
      } else if (target) {
        const latestTarget =
          unitsRef.current.find((u) => u.id === target.id) ?? target;
        const res =
          kind === 'melee'
            ? calculateMeleeDamage(latestAttacker, latestTarget, activeMap)
            : (() => {
                const s = calculateSkillDamage(
                  latestAttacker,
                  latestTarget,
                  skill!,
                  activeMap
                );
                return { damage: s.amount, isCrit: s.isCrit };
              })();

        const targetTerrain =
          activeMap.terrain[latestTarget.y]?.[latestTarget.x];
        const guarded =
          targetTerrain === 'galaxy_sphere' ||
          targetTerrain === 'star_rune' ||
          (latestTarget.templateId === 'galaxia' && res.damage <= 12);

        const finalDamage = guarded
          ? Math.max(2, Math.round(res.damage * 0.78))
          : res.damage;
        const curBarrier = latestTarget.barrierHp ?? 0;
        const absorbed = Math.min(curBarrier, finalDamage);
        const hpDamage = finalDamage - absorbed;
        const nextBarrier = curBarrier - absorbed;
        const newHp = Math.max(0, latestTarget.hp - hpDamage);
        const defeated = newHp <= 0;
        const appliedStun =
          !defeated &&
          Boolean(kind === 'skill' && skill?.stunChance && Math.random() < skill.stunChance);

        synthAudio.playSfx('hit');
        renderStateRef.current.shakeTrauma = res.isCrit ? 0.65 : 0.42;
        emitBurst(
          latestTarget.x,
          latestTarget.y,
          absorbed > 0 || guarded ? '#FDE047' : res.isCrit ? '#FACC15' : '#FB7185',
          res.isCrit ? 26 : 16
        );
        addPopup(
          latestTarget.x,
          latestTarget.y,
          absorbed > 0 && hpDamage === 0
            ? 'ABSORVIDO!'
            : absorbed > 0
            ? `BARREIRA -${hpDamage}`
            : guarded
            ? `ESCUDO -${hpDamage}`
            : res.isCrit
            ? `CRÍTICO -${hpDamage}!`
            : `-${hpDamage}`,
          res.isCrit ? 'crit' : 'damage'
        );
        if (appliedStun) {
          addPopup(latestTarget.x, latestTarget.y - 0.35, 'ATORDOADO!', 'system');
        }

        const mpSpent = kind === 'skill' && skill ? skill.mpCost : 0;

        if (latestAttacker.faction === 'ally') {
          setMetrics((m) => ({
            ...m,
            damageDealt: m.damageDealt + finalDamage,
            skillsCast: m.skillsCast + (kind === 'skill' ? 1 : 0),
            enemiesDefeated: m.enemiesDefeated + (defeated ? 1 : 0),
          }));
        }

        const defenderDir =
          latestAttacker.x < latestTarget.x
            ? 'left'
            : latestAttacker.x > latestTarget.x
            ? 'right'
            : latestTarget.direction;

        nextUnits = unitsRef.current.map((u) => {
          if (u.id === latestAttacker.id) {
            return {
              ...u,
              mp: Math.max(0, u.mp - mpSpent),
              hasMoved: true,
              hasActed: true,
              animState: 'idle',
            };
          }
          if (u.id === latestTarget.id) {
            return {
              ...u,
              hp: newHp,
              barrierHp: nextBarrier,
              stunned: appliedStun ? true : u.stunned,
              direction: defenderDir,
              hitFlashTimer: 0.16,
              animState: defeated ? 'defeat' : absorbed > 0 || guarded ? 'guard' : 'damage',
              animTimer: 0,
            };
          }
          return u;
        });
      }

      setUnits(nextUnits);
      unitsRef.current = nextUnits;
      await sleep(460);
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
        activeMap.id
      );

      const outcome = checkBattleOutcome(cleanedUnits);
      if (outcome === 'victory' || outcome === 'defeat') {
        resolveBattleOutcome(outcome, runId);
        return;
      }
    },
    [addPopup, emitBurst, resolveBattleOutcome, updateBattlePhase]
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

    await sleep(550);
    if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;

    const enemyIds = unitsRef.current
      .filter((u) => u.faction === 'enemy' && u.hp > 0)
      .map((u) => u.id);

    const activeMap = isTokyoBattleRef.current ? TOKYO_BATTLE_MAP : GOLDEN_HALL_MAP;

    for (const enemyId of enemyIds) {
      if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;
      const enemy = unitsRef.current.find((u) => u.id === enemyId);
      if (!enemy || enemy.hp <= 0) continue;

      if (enemy.stunned) {
        addPopup(enemy.x, enemy.y, 'ATORDOADO!', 'system');
        setUnits((prev) =>
          prev.map((u) =>
            u.id === enemy.id ? { ...u, stunned: false, hasActed: true } : u
          )
        );
        await sleep(460);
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
        activeMap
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

      await sleep(220);
    }

    if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;

    const postEnemyOutcome = checkBattleOutcome(unitsRef.current);
    if (postEnemyOutcome === 'victory' || postEnemyOutcome === 'defeat') {
      resolveBattleOutcome(postEnemyOutcome, runId);
      return;
    }

    // Volta para a Fase do Jogador +10 MP automático para todas as aliadas
    const nextTurn = turnNumber + 1;
    const playerStart = startFactionTurn(unitsRef.current, 'ally');
    setUnits(playerStart.units);
    unitsRef.current = playerStart.units;
    setTurnNumber(nextTurn);
    setMetrics((m) => {
      const updated = { ...m, turns: nextTurn };
      if (!isTokyoBattleRef.current) {
        saveProgress(playerStart.units, nextTurn, updated);
      }
      return updated;
    });

    if (playerStart.regenEvents.length > 0) {
      synthAudio.playSfx('regen');
      for (const ev of playerStart.regenEvents) {
        addPopup(ev.x, ev.y, `+${ev.amount} MP`, 'mp');
      }
    }

    const nextReady = playerStart.units.find((u) => u.faction === 'ally' && !u.hasActed);
    renderStateRef.current.cameraTarget = getTacticalCameraTarget(
      nextReady ?? playerStart.units.find((u) => u.faction === 'ally') ?? null,
      1.28,
      activeMap.id
    );
    setSelectedUnitId(nextReady?.id ?? null);
    updateBattlePhase('player');
  }, [
    addPopup,
    animateWalk,
    clearEnemyPhaseTimer,
    executeCombatAction,
    resolveBattleOutcome,
    saveProgress,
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
    void runEnemyPhase();
  }, [battlePhase, clearEnemyPhaseTimer, runEnemyPhase]);

  const handleWaitUnit = useCallback(() => {
    if (!selectedUnit || battlePhase !== 'player') return;
    synthAudio.playSfx('select');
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

    // Se todas as aliadas já agiram, encerra turno automaticamente após breve pausa
    const anyReady = updated.some((u) => u.faction === 'ally' && !u.hasActed);
    if (!anyReady) {
      scheduleEnemyPhase();
    }
  }, [battlePhase, resolveBattleOutcome, scheduleEnemyPhase, selectedUnit]);

  const handleTileClick = useCallback(
    async (tile: GridPoint) => {
      if (
        battlePhase === 'chapter1_1a' ||
        battlePhase === 'chapter1_1b' ||
        battlePhase === 'chapter1_2a' ||
        battlePhase === 'chapter1_2b_ambush' ||
        battlePhase === 'chapter1_2b_victory'
      ) {
        return;
      }

      if (battlePhase !== 'player') return;
      const activeMap = isTokyoBattleRef.current ? TOKYO_BATTLE_MAP : GOLDEN_HALL_MAP;

      const finishPlayerAction = () => {
        if (battlePhaseRef.current !== 'animating') return;
        const outcome = checkBattleOutcome(unitsRef.current);
        if (outcome === 'victory' || outcome === 'defeat') {
          resolveBattleOutcome(outcome, activeRunIdRef.current);
          return;
        }
        const anyReady = unitsRef.current.some(
          (u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed
        );
        updateBattlePhase('player');
        setSelectedUnitId(null);
        if (!anyReady) {
          scheduleEnemyPhase();
        }
      };

      // 1. Modo Ataque Físico (Melee)
      if (actionMode === 'melee' && selectedUnit) {
        const inRange = tileHighlights.attackTiles.some(
          (t) => t.x === tile.x && t.y === tile.y
        );
        const target = getUnitAt(unitsRef.current, tile.x, tile.y);
        if (inRange && target && target.faction === 'enemy') {
          await executeCombatAction(selectedUnit.id, target.id, 'melee');
          finishPlayerAction();
          return;
        }
      }

      // 4. Modo Habilidade Mágica
      if (actionMode === 'skill' && activeSkill && selectedUnit) {
        const validTiles =
          activeSkill.type === 'heal'
            ? tileHighlights.healTiles
            : tileHighlights.attackTiles;
        const inRange = validTiles.some((t) => t.x === tile.x && t.y === tile.y);

        if (inRange && activeSkill.type === 'aoe') {
          const aoeTiles = computeAoeTiles(
            tile.x,
            tile.y,
            activeSkill.aoeRadius ?? 1,
            activeMap
          );
          const aoeSet = new Set(aoeTiles.map((t) => `${t.x},${t.y}`));
          const hasEnemyInArea = unitsRef.current.some(
            (u) => u.faction === 'enemy' && u.hp > 0 && aoeSet.has(`${u.x},${u.y}`)
          );
          if (hasEnemyInArea) {
            await executeCombatAction(
              selectedUnit.id,
              '',
              'skill',
              activeSkill,
              tile
            );
            finishPlayerAction();
            return;
          }
          addPopup(tile.x, tile.y, 'Sem inimigos na área 3x3', 'system');
          return;
        }

        const target = getUnitAt(unitsRef.current, tile.x, tile.y);

        if (inRange && target) {
          const validTarget =
            activeSkill.type === 'heal'
              ? target.faction === 'ally'
              : target.faction === 'enemy';
          if (validTarget) {
            await executeCombatAction(
              selectedUnit.id,
              target.id,
              'skill',
              activeSkill
            );
            finishPlayerAction();
            return;
          }
        }
      }

      // 5. Selecionar unidade na casa clicada
      const clickedUnit = getUnitAt(unitsRef.current, tile.x, tile.y);
      if (clickedUnit) {
        if (clickedUnit.faction === 'ally') {
          synthAudio.playSfx('select');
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
          await executeCombatAction(selectedUnit.id, clickedUnit.id, 'melee');
          finishPlayerAction();
          return;
        }
        synthAudio.playSfx('select');
        setSelectedUnitId(clickedUnit.id);
        setActionMode('select');
        setActiveSkill(null);
        return;
      }

      // 6. Mover unidade selecionada para casa azul alcançável
      if (
        selectedUnit &&
        selectedUnit.faction === 'ally' &&
        !selectedUnit.hasMoved &&
        !selectedUnit.hasActed
      ) {
        const canReach = tileHighlights.moveTiles.some(
          (t) => t.x === tile.x && t.y === tile.y
        );
        if (canReach) {
          const path = findPath(
            selectedUnit,
            tile.x,
            tile.y,
            unitsRef.current,
            activeMap
          );
          updateBattlePhase('animating');
          await animateWalk(selectedUnit.id, path);
          setUnits((prev) =>
            prev.map((u) =>
              u.id === selectedUnit.id ? { ...u, hasMoved: true } : u
            )
          );
          if (battlePhaseRef.current === 'animating') {
            updateBattlePhase('player');
          }
          setActionMode('select');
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
      executeCombatAction,
      resolveBattleOutcome,
      scheduleEnemyPhase,
      selectedUnit,
      tileHighlights,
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
        synthAudio.startBgm(screenState === 'title' ? 'title' : 'battle');
      } else {
        synthAudio.stopBgm();
      }
      return next;
    });
  }, [screenState]);

  const hoveredTerrain = useMemo(() => {
    if (!hoveredTile) return null;
    const activeMap = isTokyoBattle ? TOKYO_BATTLE_MAP : GOLDEN_HALL_MAP;
    return activeMap.terrain[hoveredTile.y]?.[hoveredTile.x] ?? null;
  }, [hoveredTile, isTokyoBattle]);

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
        className="relative w-[min(100vw,calc(100dvh*16/9))] h-[min(100dvh,calc(100vw*9/16))] max-w-full max-h-full aspect-video box-border bg-[#070918] shadow-[0_0_60px_rgba(88,28,135,0.4)] overflow-hidden"
        style={{ containerType: 'size' }}
      >
        {screenState === 'title' ? (
          <TitleScreen
            hasSave={Boolean(savedGame)}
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
              battlePhase !== 'chapter1_end' && (
              <TacticalHud
                turnNumber={turnNumber}
                phase={battlePhase}
                selectedUnit={selectedUnit}
                actionMode={actionMode}
                activeSkillId={activeSkill?.id ?? null}
                hoveredTerrain={hoveredTerrain}
                bgmEnabled={settings.bgmEnabled}
                onSelectMode={(mode, skill) => {
                  synthAudio.playSfx('select');
                  if (mode === actionMode && (!skill || skill.id === activeSkill?.id)) {
                    setActionMode('select');
                    setActiveSkill(null);
                  } else {
                    setActionMode(mode);
                    setActiveSkill(skill ?? null);
                  }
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

            {/* HUD de Exploração Livre & Cutscenes do Capítulo 1 */}
            {(battlePhase === 'chapter1_1a' ||
              battlePhase === 'chapter1_1b' ||
              battlePhase === 'chapter1_2a' ||
              battlePhase === 'chapter1_2b_ambush' ||
              battlePhase === 'chapter1_2b_victory') && (
              <ExplorationHud
                exploration={explorationState}
                dialogue={explorationDialogue}
                bgmEnabled={settings.bgmEnabled}
                dialogueSpeed={settings.dialogueSpeed}
                hideObjectives={
                  battlePhase === 'chapter1_2b_ambush' ||
                  battlePhase === 'chapter1_2b_victory'
                }
                onWakeUp={handleWakeUpBunny}
                onDirectionDown={handleDirectionDown}
                onDirectionUp={handleDirectionUp}
                onDirectionsClear={clearExplorationInputs}
                onInteract={handleExplorationInteract}
                onDismissDialogue={dismissExplorationDialogue}
                onToggleAudio={handleToggleAudio}
                onOpenPause={() => {
                  synthAudio.playSfx('select');
                  setScreenState('paused');
                }}
              />
            )}

            {/* Caixa de Diálogo JRPG do Prólogo */}
            {battlePhase === 'prologue' && (
              <DialogueBox
                beat={PROLOGUE_SCRIPT[prologueIndex]}
                stepIndex={prologueIndex}
                totalSteps={PROLOGUE_SCRIPT.length}
                speed={settings.dialogueSpeed}
                onAdvance={advancePrologue}
                onSkip={skipPrologue}
              />
            )}

            {/* Encerramento do Prólogo */}
            {battlePhase === 'prologue_end' && screenState === 'playing' && (
              <PrologueEndModal
                onReplayPrologue={startPrologue}
                onEnterTacticalArena={() => startBattleDirect()}
                onReturnTitle={() => {
                  setScreenState('title');
                  synthAudio.startBgm('title');
                }}
              />
            )}

            {/* Encerramento do Capítulo 1 (Parte 1 ou Cena 2B) */}
            {battlePhase === 'chapter1_end' && screenState === 'playing' && (
              <Chapter1Part1EndModal
                hasToast={explorationState.bunnyHasToast}
                is2BVictory={scene2BVictory}
                onReplayTokyoBattle={startChapter1Scene2BAmbush}
                onReplayChapter1={startChapter1Scene1A}
                onReplayPrologue={startPrologue}
                onEnterTacticalArena={() => startBattleDirect()}
                onReturnTitle={() => {
                  setScreenState('title');
                  synthAudio.startBgm('title');
                }}
              />
            )}

            {/* Faixa de Corte Cinematográfico (Cut-In) antes de Golpes Supremos */}
            <CutInBanner cutIn={cutInData} />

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
        {screenState === 'paused' && !showSettings && (
          <PauseModal
            onResume={() => setScreenState('playing')}
            onRestart={startPrologue}
            onOpenSettings={() => setShowSettings(true)}
            onReturnTitle={() => {
              setScreenState('title');
              synthAudio.startBgm('title');
            }}
          />
        )}

        {screenState === 'gameover' &&
          !(battleOutcome === 'victory' && isPrologueBattle) && (
          <OutcomeModal
            outcome={battleOutcome}
            metrics={metrics}
            isTokyoBattle={isTokyoBattle}
            onReplay={isTokyoBattle ? startChapter1Scene2BAmbush : startPrologue}
            onReturnTitle={() => {
              setScreenState('title');
              synthAudio.startBgm('title');
            }}
          />
        )}

        {showGallery && (
          <CharacterGalleryModal onClose={() => setShowGallery(false)} />
        )}

        {showSettings && (
          <SettingsModal
            settings={settings}
            hasSave={Boolean(savedGame)}
            onChange={setSettings}
            onClearSave={() => {
              try {
                localStorage.removeItem(SAVE_STORAGE_KEY);
              } catch {
                // ignore
              }
              setSavedGame(null);
            }}
            onClose={() => setShowSettings(false)}
          />
        )}
      </div>
    </main>
  );
}
