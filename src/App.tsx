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
  BUNNY_SLEEPING_HEAD_URL,
  CHARACTER_ASSETS,
  GALAXY_SPHERE_SHEET_URL,
  MAP_ASSETS,
  PROJECTILE_ASSETS,
} from './config/assetRegistry';
import {
  getProcessedCharacterAssets,
  getProcessedEffectAssets,
  getProcessedPortraitSet,
  getProcessedStandaloneIcon,
} from './canvas/spriteProcessor';
import {
  BERYL_CASTLE_MAP,
  BUNNY_BED_TILE,
  BUNNY_WAKE_LAND_TILE,
  GALAXY_SPHERE_TILE,
  GOLDEN_HALL_MAP,
  IKUKO_STOVE_TILE,
  OPPORTUNITY_PORTAL_TILE,
  PROLOGUE_SCRIPT,
  QUARTO_BUNNY_MAP,
  QUARTO_STAIR_TILES,
  QUARTO_WARDROBE_TILES,
  TERREO_EXIT_TILES,
  TERREO_STAIR_LAND_TILE,
  TERREO_STAIR_TOP_TILE,
  TERREO_TABLE_TILES,
  TERREO_TSUKINO_MAP,
  createBerylUnit,
  createBunnyCivilUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
} from './game/scenarios';
import {
  calculateMeleeDamage,
  calculateSkillDamage,
  checkBattleOutcome,
  chooseEnemyAction,
  computeAoeTiles,
  computeAttackThreatTiles,
  computeRangeTiles,
  computeReachableTiles,
  findExplorationPath,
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
  outfitSparkleProgress: 0,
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
  nearbyPrompt: null,
};

function isSamePoint(a: GridPoint, b: GridPoint) {
  return a.x === b.x && a.y === b.y;
}

function isAdjacentOrOn(pos: GridPoint, targets: GridPoint[]) {
  return targets.some(
    (t) => Math.abs(pos.x - t.x) + Math.abs(pos.y - t.y) <= 1
  );
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function tileToWorld(tile: GridPoint) {
  const slot = MAP_ASSETS.salao_dourado;
  return {
    x: slot.gridOffsetX + (tile.x + 0.5) * slot.tileSize,
    y: slot.gridOffsetY + (tile.y + 0.5) * slot.tileSize,
  };
}

function getTacticalCameraTarget(
  focusUnit: Unit | null | undefined,
  zoom = 1.28
) {
  const focusTile = focusUnit
    ? { x: focusUnit.x, y: focusUnit.y }
    : { x: 9, y: 6 };
  const w = tileToWorld(focusTile);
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
    getProcessedEffectAssets('galaxy_sphere_loop', {
      sheetUrl: GALAXY_SPHERE_SHEET_URL,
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
      'ikuko',
    ] as const) {
      const slot = CHARACTER_ASSETS[templateId];
      if (slot?.spriteBundle) {
        getProcessedCharacterAssets(templateId, slot.spriteBundle);
      }
      if (slot?.portraitGridUrl) {
        getProcessedPortraitSet(templateId, slot.portraitGridUrl);
      }
    }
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

    if (actionMode === 'melee') {
      return {
        moveTiles: [],
        attackTiles: computeRangeTiles(
          selectedUnit.x,
          selectedUnit.y,
          1,
          1,
          GOLDEN_HALL_MAP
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
        GOLDEN_HALL_MAP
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
          GOLDEN_HALL_MAP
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
    const reachable = computeReachableTiles(selectedUnit, units, GOLDEN_HALL_MAP);
    const threat = computeAttackThreatTiles(selectedUnit, reachable, GOLDEN_HALL_MAP);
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
        : battlePhase === 'chapter1_1b' || battlePhase === 'chapter1_end'
        ? TERREO_TSUKINO_MAP
        : inPrologueFlow && currentBeat?.sceneId === 'castelo_beryl'
        ? BERYL_CASTLE_MAP
        : GOLDEN_HALL_MAP;

    renderStateRef.current.map = nextMap;
    renderStateRef.current.units = units;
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
    prologueIndex,
    settings.cameraZoomEnabled,
    settings.gridOpacity,
    selectedUnitId,
    tileHighlights,
    units,
  ]);

  // Câmera inteligente: visão ampla (1.0x) em cutscenes/diálogos/exploração e zoom na arena em batalha tática
  useEffect(() => {
    if (screenState !== 'playing') return;
    if (
      battlePhase === 'prologue' ||
      battlePhase === 'prologue_end' ||
      battlePhase === 'chapter1_1a' ||
      battlePhase === 'chapter1_1b' ||
      battlePhase === 'chapter1_end'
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
      renderStateRef.current.cameraTarget = getTacticalCameraTarget(focus, 1.28);
    }
  }, [battlePhase, screenState, selectedUnit]);

  const updatePrologueVisuals = useCallback(
    (patch: Partial<PrologueVisualState>) => {
      const next = { ...prologueVisualsRef.current, ...patch };
      prologueVisualsRef.current = next;
      renderStateRef.current.prologueVisuals = next;
    },
    []
  );

  // Anima movimentação passo a passo de uma unidade
  const animateWalk = useCallback(async (unitId: string, path: GridPoint[]) => {
    if (path.length === 0) return;
    for (const step of path) {
      const current = unitsRef.current.find((u) => u.id === unitId);
      if (!current) break;

      const startX = current.renderX;
      const startY = current.renderY;
      const dx = step.x - startX;
      const dy = step.y - startY;
      const dir =
        dx < 0
          ? 'left'
          : dx > 0
          ? 'right'
          : dy < 0
          ? 'up'
          : dy > 0
          ? 'down'
          : current.direction;

      setUnits((prev) =>
        prev.map((u) =>
          u.id === unitId
            ? { ...u, animState: 'walk', direction: dir }
            : u
        )
      );
      synthAudio.playSfx('move');

      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        setUnits((prev) =>
          prev.map((u) =>
            u.id === unitId
              ? {
                  ...u,
                  renderX: startX + (step.x - startX) * t,
                  renderY: startY + (step.y - startY) * t,
                }
              : u
          )
        );
        await sleep(22);
      }

      setUnits((prev) =>
        prev.map((u) =>
          u.id === unitId
            ? { ...u, x: step.x, y: step.y, renderX: step.x, renderY: step.y }
            : u
        )
      );
    }

    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId ? { ...u, animState: 'idle', animTimer: 0 } : u
      )
    );
  }, []);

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
          portalTile: { x: 9, y: 8 },
          portalStyle: 'dark',
          sphereMode: 'normal',
          cracksVisible: false,
          orbVisionsActive: false,
        });
        const beryl = createBerylUnit();
        const enemies = createPrologueBattleEnemies();
        const darcy: Unit = {
          ...enemies.find((u) => u.templateId === 'darcy')!,
          x: 8,
          y: 8,
          renderX: 8,
          renderY: 8,
          direction: 'right',
        };
        const icy: Unit = {
          ...enemies.find((u) => u.templateId === 'icy')!,
          x: 9,
          y: 8,
          renderX: 9,
          renderY: 8,
          direction: 'up',
        };
        const stormy: Unit = {
          ...enemies.find((u) => u.templateId === 'stormy')!,
          x: 10,
          y: 8,
          renderX: 10,
          renderY: 8,
          direction: 'up',
        };
        const scene2Units = [beryl, darcy, icy, stormy];
        setUnits(scene2Units);
        unitsRef.current = scene2Units;
        emitBurst(9, 8, '#C084FC', 26);

        void (async () => {
          await Promise.all([
            animateWalk(darcy.id, [
              { x: 8, y: 7 },
              { x: 8, y: 6 },
            ]),
            animateWalk(icy.id, [
              { x: 9, y: 7 },
              { x: 9, y: 6 },
            ]),
            animateWalk(stormy.id, [
              { x: 10, y: 7 },
              { x: 10, y: 6 },
            ]),
          ]);
          if (activeRunIdRef.current !== runId) return;
          updatePrologueVisuals({ portalTile: null });
          setUnits((prev) =>
            prev.map((u) => ({
              ...u,
              direction:
                u.id === beryl.id
                  ? 'down'
                  : u.templateId === 'darcy'
                  ? 'right'
                  : 'up',
            }))
          );
        })();
      } else if (effect === 't7_orb_vision') {
        updatePrologueVisuals({ orbVisionsActive: true });
        emitBurst(9, 1, '#A855F7', 24);
        synthAudio.playSfx('cast');
        setUnits((prev) =>
          prev.map((u) =>
            u.templateId === 'beryl'
              ? { ...u, animState: 'cast', animTimer: 0, direction: 'down' }
              : u
          )
        );
        void (async () => {
          await animateWalk('enemy_icy', [{ x: 9, y: 5 }]);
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
        emitBurst(9, 3, '#C084FC', 18);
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
            animateWalk('npc_beryl', [
              { x: 9, y: 4 },
              { x: 9, y: 5 },
              { x: 9, y: 6 },
              { x: 9, y: 7 },
              OPPORTUNITY_PORTAL_TILE,
            ]),
            animateWalk('enemy_icy', [
              { x: 9, y: 6 },
              { x: 9, y: 7 },
              OPPORTUNITY_PORTAL_TILE,
            ]),
            animateWalk('enemy_darcy', [
              { x: 8, y: 7 },
              { x: 9, y: 7 },
              OPPORTUNITY_PORTAL_TILE,
            ]),
            animateWalk('enemy_stormy', [
              { x: 10, y: 7 },
              { x: 9, y: 7 },
              OPPORTUNITY_PORTAL_TILE,
            ]),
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
    [animateWalk, emitBurst, updatePrologueVisuals]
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

  const computeNearbyPrompt = useCallback(
    (
      bunnyPos: GridPoint,
      exp: ExplorationRenderState
    ): string | null => {
      if (!exp.active || exp.stage !== 'free_roam') return null;
      if (exp.scene === '1a_quarto') {
        if (
          exp.bunnyOutfit === 'pajama' &&
          isAdjacentOrOn(bunnyPos, QUARTO_WARDROBE_TILES)
        ) {
          return 'Trocar de Roupa';
        }
        if (isAdjacentOrOn(bunnyPos, QUARTO_STAIR_TILES)) {
          return 'Descer Escada';
        }
        return null;
      }
      if (isAdjacentOrOn(bunnyPos, TERREO_EXIT_TILES)) {
        return 'Sair de Casa';
      }
      if (!exp.toastPickedUp && isAdjacentOrOn(bunnyPos, TERREO_TABLE_TILES)) {
        return 'Pegar Pão Torrado';
      }
      if (isAdjacentOrOn(bunnyPos, [IKUKO_STOVE_TILE])) {
        return 'Falar com a Mãe';
      }
      return null;
    },
    []
  );

  const startChapter1Scene1A = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    activeRunIdRef.current += 1;
    clearEnemyPhaseTimer();
    setPrologueBattleMode(false);
    setCutInData(null);
    explorationMovingRef.current = false;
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
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };

    const nextExp: ExplorationRenderState = {
      active: true,
      scene: '1a_quarto',
      stage: 'sleeping',
      bunnyOutfit: 'pajama',
      wardrobeShake: false,
      outfitSparkleProgress: 0,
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
    activeRunIdRef.current = runId;
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    setExplorationDialogue(null);
    setHoveredTile(null);
    synthAudio.playSfx('select');

    const startX = TERREO_STAIR_TOP_TILE.x;
    const startY = TERREO_STAIR_TOP_TILE.y + 0.05;
    const endX = TERREO_STAIR_LAND_TILE.x;
    const endY = TERREO_STAIR_LAND_TILE.y;

    const bunny = {
      ...createBunnyCivilUnit(TERREO_STAIR_TOP_TILE.x, TERREO_STAIR_TOP_TILE.y),
      renderX: startX,
      renderY: startY,
      animState: 'surprised' as const,
      direction: 'down' as const,
    };
    const ikuko = createIkukoUnit(IKUKO_STOVE_TILE.x, IKUKO_STOVE_TILE.y);
    const sceneUnits = [bunny, ikuko];
    setUnits(sceneUnits);
    unitsRef.current = sceneUnits;
    renderStateRef.current.map = TERREO_TSUKINO_MAP;
    renderStateRef.current.cameraTarget = { x: 640, y: 360, zoom: 1 };

    updateExploration((prev) => ({
      active: true,
      scene: '1b_terreo',
      stage: 'stair_fall',
      bunnyOutfit: 'uniform',
      wardrobeShake: false,
      outfitSparkleProgress: 0,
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
      nearbyPrompt: null,
    }));
    updateBattlePhase('chapter1_1b');

    // Sequência animada na escada: "!" (0.3s) -> deslize quicando com poeira (~0.9s) -> tremor 0.25s + estrelas/tonta (~1.0s)
    void (async () => {
      await sleep(300);
      if (activeRunIdRef.current !== runId) return;

      synthAudio.playSfx('melee');
      updateExploration({ stairFallPhase: 'sliding', stairFallProgress: 0 });

      const slideSteps = 28;
      for (let i = 1; i <= slideSteps; i++) {
        if (activeRunIdRef.current !== runId) return;
        const t = i / slideSteps;
        const curY = startY + (endY - startY) * t;
        updateExploration({ stairFallProgress: t });
        setUnits((prev) =>
          prev.map((u) =>
            u.id === bunny.id
              ? {
                  ...u,
                  animState: 'fall',
                  renderX: startX + (endX - startX) * t,
                  renderY: curY,
                }
              : u
          )
        );
        if (i % 3 === 1) {
          emitBurst(startX, curY, '#FFFFFF', 7);
        }
        await sleep(32);
      }

      if (activeRunIdRef.current !== runId) return;

      renderStateRef.current.shakeTrauma = 0.48;
      synthAudio.playSfx('hit');
      emitBurst(endX, endY, '#FEF08A', 20);
      emitBurst(endX, endY, '#FFFFFF', 12);
      addPopup(endX, endY, 'Ai!', 'damage');
      updateExploration({ stairFallPhase: 'dizzy', stairFallProgress: 1 });
      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id
            ? {
                ...u,
                x: endX,
                y: endY,
                renderX: endX,
                renderY: endY,
                animState: 'dizzy',
                animTimer: 0,
              }
            : u
        )
      );

      await sleep(1000);
      if (activeRunIdRef.current !== runId) return;

      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id ? { ...u, animState: 'idle', animTimer: 0 } : u
        )
      );
      updateExploration((prev) => ({
        ...prev,
        stage: 'free_roam',
        stairFallPhase: null,
        stairFallProgress: 0,
        nearbyPrompt: computeNearbyPrompt(
          { x: endX, y: endY },
          {
            ...prev,
            stage: 'free_roam',
          }
        ),
      }));
    })();
  }, [addPopup, clearEnemyPhaseTimer, computeNearbyPrompt, emitBurst, updateBattlePhase, updateExploration]);

  const finishChapter1Part1 = useCallback(() => {
    activeRunIdRef.current += 1;
    explorationMovingRef.current = false;
    setExplorationDialogue(null);
    synthAudio.playSfx('victory');
    setWhiteFlashKey((k) => k + 1);
    updateExploration((prev) => ({ ...prev, nearbyPrompt: null }));
    updateBattlePhase('chapter1_end');
  }, [updateBattlePhase, updateExploration]);

  const handleWakeUpBunny = useCallback(() => {
    if (
      battlePhaseRef.current !== 'chapter1_1a' ||
      explorationRef.current.stage !== 'sleeping'
    ) {
      return;
    }
    setExplorationDialogue(null);
    synthAudio.playSfx('select');

    setUnits((prev) =>
      prev.map((u) =>
        u.templateId === 'bunny_civil'
          ? {
              ...u,
              x: BUNNY_WAKE_LAND_TILE.x,
              y: BUNNY_WAKE_LAND_TILE.y,
              renderX: BUNNY_WAKE_LAND_TILE.x,
              renderY: BUNNY_WAKE_LAND_TILE.y,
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
      next.nearbyPrompt = computeNearbyPrompt(BUNNY_WAKE_LAND_TILE, next);
      return next;
    });
  }, [computeNearbyPrompt, updateExploration]);

  const triggerExplorationInteractionAt = useCallback(
    (kind: 'wardrobe' | 'table' | 'ikuko' | 'stair' | 'exit') => {
      const exp = explorationRef.current;
      if (!exp.active || exp.stage !== 'free_roam') return;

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

      if (kind === 'wardrobe') {
        if (exp.bunnyOutfit === 'uniform') return;
        const runId = activeRunIdRef.current;
        const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
        if (!bunny) return;

        synthAudio.playSfx('select');
        setUnits((prev) =>
          prev.map((u) =>
            u.id === bunny.id
              ? { ...u, animState: 'idle', direction: 'up' }
              : u
          )
        );
        updateExploration({
          stage: 'changing_clothes',
          wardrobeShake: true,
          outfitSparkleProgress: 0,
          nearbyPrompt: null,
        });

        void (async () => {
          // Passo 3A: Guarda-roupa treme por 0.3s (portas abrindo/fechando)
          await sleep(300);
          if (activeRunIdRef.current !== runId) return;

          synthAudio.playSfx('heal');
          emitBurst(bunny.x, bunny.y, '#FACC15', 24);
          emitBurst(bunny.x, bunny.y, '#F472B6', 24);
          updateExploration({
            wardrobeShake: false,
            outfitSparkleProgress: 0.05,
          });

          // Passo 3B: Animação mágica/cômica de estrelinhas douradas e rosa por ~0.8s
          const sparkleSteps = 20;
          let swapped = false;
          for (let i = 1; i <= sparkleSteps; i++) {
            if (activeRunIdRef.current !== runId) return;
            const t = i / sparkleSteps;
            if (!swapped && t >= 0.55) {
              swapped = true;
              synthAudio.playSfx('cutin');
              updateExploration({
                bunnyOutfit: 'uniform',
                outfitSparkleProgress: t,
              });
            } else {
              updateExploration({ outfitSparkleProgress: t });
            }
            await sleep(40);
          }

          if (activeRunIdRef.current !== runId) return;

          setUnits((prev) =>
            prev.map((u) =>
              u.id === bunny.id
                ? { ...u, animState: 'idle', direction: 'down' }
                : u
            )
          );
          updateExploration((prev) => {
            const next: ExplorationRenderState = {
              ...prev,
              stage: 'free_roam',
              bunnyOutfit: 'uniform',
              wardrobeShake: false,
              outfitSparkleProgress: 0,
            };
            next.nearbyPrompt = computeNearbyPrompt(
              { x: bunny.x, y: bunny.y },
              next
            );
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
        synthAudio.playSfx('heal');
        emitBurst(10, 4, '#FACC15', 18);
        addPopup(10, 4, '+Pão Torrado (+40 HP)', 'heal');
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
            next.nearbyPrompt = computeNearbyPrompt(
              { x: bunny.x, y: bunny.y },
              next
            );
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
          text: 'Vai para a Escola, Bunny!',
        });
      }
    },
    [
      addPopup,
      computeNearbyPrompt,
      emitBurst,
      finishChapter1Part1,
      startChapter1Scene1B,
      updateExploration,
    ]
  );

  const stepBunnyDirection = useCallback(
    async (dir: Direction) => {
      const exp = explorationRef.current;
      if (
        !exp.active ||
        exp.stage !== 'free_roam' ||
        explorationDialogueRef.current ||
        explorationMovingRef.current
      ) {
        return;
      }

      const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
      if (!bunny) return;

      const delta =
        dir === 'up'
          ? { dx: 0, dy: -1 }
          : dir === 'down'
          ? { dx: 0, dy: 1 }
          : dir === 'left'
          ? { dx: -1, dy: 0 }
          : { dx: 1, dy: 0 };

      const nx = bunny.x + delta.dx;
      const ny = bunny.y + delta.dy;
      const map =
        exp.scene === '1a_quarto' ? QUARTO_BUNNY_MAP : TERREO_TSUKINO_MAP;

      // Vira Bunny na direção desejada mesmo se houver bloqueio
      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id ? { ...u, direction: dir } : u
        )
      );

      if (nx < 0 || ny < 0 || nx >= map.cols || ny >= map.rows) return;
      if (!isPassableTerrain(map.terrain[ny][nx])) return;
      const blocker = unitsRef.current.find(
        (u) => u.id !== bunny.id && u.x === nx && u.y === ny
      );
      if (blocker) return;

      if (
        exp.scene === '1a_quarto' &&
        QUARTO_STAIR_TILES.some((t) => t.x === nx && t.y === ny) &&
        exp.bunnyOutfit !== 'uniform'
      ) {
        triggerExplorationInteractionAt('stair');
        return;
      }

      const runId = activeRunIdRef.current;
      explorationMovingRef.current = true;
      const startX = bunny.x;
      const startY = bunny.y;
      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id ? { ...u, animState: 'walk', direction: dir } : u
        )
      );

      const subSteps = 6;
      for (let i = 1; i <= subSteps; i++) {
        if (activeRunIdRef.current !== runId) {
          explorationMovingRef.current = false;
          return;
        }
        const t = i / subSteps;
        setUnits((prev) =>
          prev.map((u) =>
            u.id === bunny.id
              ? {
                  ...u,
                  renderX: startX + (nx - startX) * t,
                  renderY: startY + (ny - startY) * t,
                }
              : u
          )
        );
        await sleep(22);
      }

      if (activeRunIdRef.current !== runId) {
        explorationMovingRef.current = false;
        return;
      }

      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id
            ? {
                ...u,
                x: nx,
                y: ny,
                renderX: nx,
                renderY: ny,
                animState: 'idle',
              }
            : u
        )
      );
      explorationMovingRef.current = false;

      const latestExp = explorationRef.current;
      const dest: GridPoint = { x: nx, y: ny };
      if (
        latestExp.scene === '1a_quarto' &&
        QUARTO_STAIR_TILES.some((t) => isSamePoint(t, dest))
      ) {
        triggerExplorationInteractionAt('stair');
        return;
      }
      if (
        latestExp.scene === '1b_terreo' &&
        TERREO_EXIT_TILES.some((t) => isSamePoint(t, dest))
      ) {
        finishChapter1Part1();
        return;
      }

      updateExploration((prev) => ({
        ...prev,
        nearbyPrompt: computeNearbyPrompt(dest, prev),
      }));
    },
    [
      computeNearbyPrompt,
      finishChapter1Part1,
      triggerExplorationInteractionAt,
      updateExploration,
    ]
  );

  const handleExplorationInteract = useCallback(() => {
    const exp = explorationRef.current;
    if (!exp.active || exp.stage !== 'free_roam' || explorationDialogueRef.current) {
      return;
    }
    const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
    if (!bunny) return;
    const pos = { x: bunny.x, y: bunny.y };

    if (exp.scene === '1a_quarto') {
      if (
        exp.bunnyOutfit === 'pajama' &&
        isAdjacentOrOn(pos, QUARTO_WARDROBE_TILES)
      ) {
        triggerExplorationInteractionAt('wardrobe');
        return;
      }
      if (isAdjacentOrOn(pos, QUARTO_STAIR_TILES)) {
        triggerExplorationInteractionAt('stair');
      }
      return;
    }

    if (isAdjacentOrOn(pos, TERREO_EXIT_TILES)) {
      triggerExplorationInteractionAt('exit');
      return;
    }
    if (!exp.toastPickedUp && isAdjacentOrOn(pos, TERREO_TABLE_TILES)) {
      triggerExplorationInteractionAt('table');
      return;
    }
    if (isAdjacentOrOn(pos, [IKUKO_STOVE_TILE])) {
      triggerExplorationInteractionAt('ikuko');
    }
  }, [triggerExplorationInteractionAt]);

  const walkBunnyToAndInteract = useCallback(
    async (
      targetTile: GridPoint,
      postWalkAction?: 'wardrobe' | 'table' | 'ikuko' | 'stair' | 'exit'
    ) => {
      const exp = explorationRef.current;
      if (
        !exp.active ||
        exp.stage !== 'free_roam' ||
        explorationDialogueRef.current ||
        explorationMovingRef.current
      ) {
        return;
      }
      const bunny = unitsRef.current.find((u) => u.templateId === 'bunny_civil');
      if (!bunny) return;

      const map =
        exp.scene === '1a_quarto' ? QUARTO_BUNNY_MAP : TERREO_TSUKINO_MAP;
      const npcs = unitsRef.current.filter((u) => u.id !== bunny.id);

      let path: GridPoint[] = [];
      if (
        postWalkAction === 'wardrobe' ||
        postWalkAction === 'table' ||
        postWalkAction === 'ikuko'
      ) {
        const adjTargets = (
          postWalkAction === 'wardrobe'
            ? QUARTO_WARDROBE_TILES
            : postWalkAction === 'table'
            ? TERREO_TABLE_TILES
            : [targetTile]
        ).flatMap((t) => [
          { x: t.x + 1, y: t.y },
          { x: t.x - 1, y: t.y },
          { x: t.x, y: t.y + 1 },
          { x: t.x, y: t.y - 1 },
        ]);

        let bestPath: GridPoint[] | null = null;
        for (const candidate of adjTargets) {
          if (candidate.x === bunny.x && candidate.y === bunny.y) {
            triggerExplorationInteractionAt(postWalkAction);
            return;
          }
          const candidatePath = findExplorationPath(
            bunny.x,
            bunny.y,
            candidate.x,
            candidate.y,
            npcs,
            map
          );
          if (
            candidatePath.length > 0 &&
            (!bestPath || candidatePath.length < bestPath.length)
          ) {
            bestPath = candidatePath;
          }
        }
        if (!bestPath) return;
        path = bestPath;
      } else {
        path = findExplorationPath(
          bunny.x,
          bunny.y,
          targetTile.x,
          targetTile.y,
          npcs,
          map
        );
        if (path.length === 0) {
          if (
            (postWalkAction === 'stair' &&
              isAdjacentOrOn({ x: bunny.x, y: bunny.y }, QUARTO_STAIR_TILES)) ||
            (postWalkAction === 'exit' &&
              isAdjacentOrOn({ x: bunny.x, y: bunny.y }, TERREO_EXIT_TILES))
          ) {
            triggerExplorationInteractionAt(postWalkAction);
          }
          return;
        }
      }

      const runId = activeRunIdRef.current;
      explorationMovingRef.current = true;
      for (const step of path) {
        if (
          activeRunIdRef.current !== runId ||
          explorationRef.current.stage !== 'free_roam'
        ) {
          explorationMovingRef.current = false;
          return;
        }
        const latestExpBeforeStep = explorationRef.current;
        if (
          latestExpBeforeStep.scene === '1a_quarto' &&
          QUARTO_STAIR_TILES.some((st) => isSamePoint(st, step)) &&
          latestExpBeforeStep.bunnyOutfit !== 'uniform'
        ) {
          setUnits((prev) =>
            prev.map((u) =>
              u.id === bunny.id ? { ...u, animState: 'idle' } : u
            )
          );
          explorationMovingRef.current = false;
          triggerExplorationInteractionAt('stair');
          return;
        }

        const cur = unitsRef.current.find((u) => u.id === bunny.id);
        if (!cur) break;
        const sx = cur.x;
        const sy = cur.y;
        const dx = step.x - sx;
        const dy = step.y - sy;
        const dir: Direction =
          dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';

        setUnits((prev) =>
          prev.map((u) =>
            u.id === bunny.id ? { ...u, animState: 'walk', direction: dir } : u
          )
        );
        for (let i = 1; i <= 5; i++) {
          if (activeRunIdRef.current !== runId) {
            explorationMovingRef.current = false;
            return;
          }
          const t = i / 5;
          setUnits((prev) =>
            prev.map((u) =>
              u.id === bunny.id
                ? {
                    ...u,
                    renderX: sx + dx * t,
                    renderY: sy + dy * t,
                  }
                : u
            )
          );
          await sleep(19);
        }
        setUnits((prev) =>
          prev.map((u) =>
            u.id === bunny.id
              ? {
                  ...u,
                  x: step.x,
                  y: step.y,
                  renderX: step.x,
                  renderY: step.y,
                }
              : u
          )
        );

        const latestExp = explorationRef.current;
        if (
          latestExp.scene === '1a_quarto' &&
          QUARTO_STAIR_TILES.some((st) => isSamePoint(st, step))
        ) {
          explorationMovingRef.current = false;
          triggerExplorationInteractionAt('stair');
          return;
        }
        if (
          latestExp.scene === '1b_terreo' &&
          TERREO_EXIT_TILES.some((ex) => isSamePoint(ex, step))
        ) {
          explorationMovingRef.current = false;
          finishChapter1Part1();
          return;
        }
      }

      if (activeRunIdRef.current !== runId) {
        explorationMovingRef.current = false;
        return;
      }
      setUnits((prev) =>
        prev.map((u) =>
          u.id === bunny.id ? { ...u, animState: 'idle' } : u
        )
      );
      explorationMovingRef.current = false;

      const finalBunny = unitsRef.current.find((u) => u.id === bunny.id);
      if (finalBunny) {
        updateExploration((prev) => ({
          ...prev,
          nearbyPrompt: computeNearbyPrompt(
            { x: finalBunny.x, y: finalBunny.y },
            prev
          ),
        }));
      }

      if (postWalkAction) {
        triggerExplorationInteractionAt(postWalkAction);
      }
    },
    [
      computeNearbyPrompt,
      finishChapter1Part1,
      triggerExplorationInteractionAt,
      updateExploration,
    ]
  );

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
    [clearEnemyPhaseTimer, saveProgress, setPrologueBattleMode, updateBattlePhase, updateExploration]
  );

  const startPrologue = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    activeRunIdRef.current += 1;
    clearEnemyPhaseTimer();
    explorationMovingRef.current = false;
    setExplorationDialogue(null);
    updateExploration(INACTIVE_EXPLORATION);
    setPrologueBattleMode(false);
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
  }, [clearEnemyPhaseTimer, setPrologueBattleMode, triggerPrologueBeatEffects, updateBattlePhase, updateExploration]);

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
              setExplorationDialogue(null);
              setUnits((prev) =>
                prev.map((u) =>
                  u.templateId === 'ikuko'
                    ? { ...u, animState: 'cook', direction: 'right' }
                    : u
                )
              );
            }
            return;
          }
          if (exp.stage === 'free_roam') {
            const k = e.key.toLowerCase();
            if (e.key === 'ArrowUp' || k === 'w') {
              e.preventDefault();
              void stepBunnyDirection('up');
            } else if (e.key === 'ArrowDown' || k === 's') {
              e.preventDefault();
              void stepBunnyDirection('down');
            } else if (e.key === 'ArrowLeft' || k === 'a') {
              e.preventDefault();
              void stepBunnyDirection('left');
            } else if (e.key === 'ArrowRight' || k === 'd') {
              e.preventDefault();
              void stepBunnyDirection('right');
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
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleExplorationInteract,
    handleWakeUpBunny,
    screenState,
    showGallery,
    showSettings,
    startPrologue,
    stepBunnyDirection,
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

        synthAudio.playSfx('victory');
        setBattleOutcome('victory');
        updateBattlePhase('victory');
        setScreenState('gameover');
        return;
      }

      // Somente quando Galática fica com HP <= 0 e ainda há inimigas vivas
      setPrologueBattleMode(false);
      synthAudio.playSfx('defeat');
      setBattleOutcome('defeat');
      updateBattlePhase('defeat');
      setScreenState('gameover');
    },
    [clearEnemyPhaseTimer, setPrologueBattleMode, triggerPrologueBeatEffects, updateBattlePhase]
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

      updateBattlePhase('animating');
      setActionMode('select');
      setActiveSkill(null);

      // Foca câmera suave entre atacante e alvo com zoom
      const midPoint = {
        x: (attacker.x + centerTile.x) / 2,
        y: (attacker.y + centerTile.y) / 2,
      };
      const wMid = tileToWorld(midPoint);
      renderStateRef.current.cameraTarget = { x: wMid.x, y: wMid.y, zoom: 1.38 };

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
        // Habilidade em área 3x3 (ex: Chuva de Meteoros)
        const aoeTiles = computeAoeTiles(
          centerTile.x,
          centerTile.y,
          skill.aoeRadius ?? 1,
          GOLDEN_HALL_MAP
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
          { damage: number; isCrit: boolean; defeated: boolean }
        >();

        for (const enemy of impactedEnemies) {
          const s = calculateSkillDamage(
            latestAttacker,
            enemy,
            skill,
            GOLDEN_HALL_MAP
          );
          const newHp = Math.max(0, enemy.hp - s.amount);
          const defeated = newHp <= 0;
          totalDamage += s.amount;
          if (defeated) defeatedCount += 1;
          damageById.set(enemy.id, {
            damage: s.amount,
            isCrit: s.isCrit,
            defeated,
          });
          addPopup(
            enemy.x,
            enemy.y,
            s.isCrit ? `CRÍTICO -${s.amount}!` : `-${s.amount}`,
            s.isCrit ? 'crit' : 'damage'
          );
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
              hp: Math.max(0, u.hp - hit.damage),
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
          GOLDEN_HALL_MAP
        );
        synthAudio.playSfx('heal');
        emitBurst(latestTarget.x, latestTarget.y, '#34D399', 20);
        addPopup(latestTarget.x, latestTarget.y, `+${amount} HP`, 'heal');

        nextUnits = unitsRef.current.map((u) => {
          if (u.id === latestAttacker.id && u.id === latestTarget.id) {
            return {
              ...u,
              hp: Math.min(u.maxHp, u.hp + amount),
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
            return { ...u, hp: Math.min(u.maxHp, u.hp + amount) };
          }
          return u;
        });
      } else if (target) {
        const latestTarget =
          unitsRef.current.find((u) => u.id === target.id) ?? target;
        const res =
          kind === 'melee'
            ? calculateMeleeDamage(latestAttacker, latestTarget, GOLDEN_HALL_MAP)
            : (() => {
                const s = calculateSkillDamage(
                  latestAttacker,
                  latestTarget,
                  skill!,
                  GOLDEN_HALL_MAP
                );
                return { damage: s.amount, isCrit: s.isCrit };
              })();

        const targetTerrain =
          GOLDEN_HALL_MAP.terrain[latestTarget.y]?.[latestTarget.x];
        const guarded =
          targetTerrain === 'galaxy_sphere' ||
          targetTerrain === 'star_rune' ||
          (latestTarget.templateId === 'galaxia' && res.damage <= 12);

        const finalDamage = guarded
          ? Math.max(2, Math.round(res.damage * 0.78))
          : res.damage;
        const newHp = Math.max(0, latestTarget.hp - finalDamage);
        const defeated = newHp <= 0;

        synthAudio.playSfx('hit');
        renderStateRef.current.shakeTrauma = res.isCrit ? 0.65 : 0.42;
        emitBurst(
          latestTarget.x,
          latestTarget.y,
          guarded ? '#FDE047' : res.isCrit ? '#FACC15' : '#FB7185',
          res.isCrit ? 26 : 16
        );
        addPopup(
          latestTarget.x,
          latestTarget.y,
          guarded
            ? `ESCUDO -${finalDamage}`
            : res.isCrit
            ? `CRÍTICO -${finalDamage}!`
            : `-${finalDamage}`,
          res.isCrit ? 'crit' : 'damage'
        );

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
              direction: defenderDir,
              hitFlashTimer: 0.16,
              animState: defeated ? 'defeat' : guarded ? 'guard' : 'damage',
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
        1.28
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

    for (const enemyId of enemyIds) {
      if (activeRunIdRef.current !== runId || battlePhaseRef.current !== 'enemy') return;
      const enemy = unitsRef.current.find((u) => u.id === enemyId);
      if (!enemy || enemy.hp <= 0) continue;

      renderStateRef.current.cameraTarget = getTacticalCameraTarget(enemy, 1.26);

      const decision = chooseEnemyAction(
        enemy,
        unitsRef.current,
        GOLDEN_HALL_MAP
      );

      if (decision.moveTo.x !== enemy.x || decision.moveTo.y !== enemy.y) {
        const path = findPath(
          enemy,
          decision.moveTo.x,
          decision.moveTo.y,
          unitsRef.current,
          GOLDEN_HALL_MAP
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
      saveProgress(playerStart.units, nextTurn, updated);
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
      1.28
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
      if (battlePhase === 'chapter1_1a' || battlePhase === 'chapter1_1b') {
        const exp = explorationRef.current;
        if (
          !exp.active ||
          exp.stage !== 'free_roam' ||
          explorationDialogueRef.current
        ) {
          return;
        }
        if (exp.scene === '1a_quarto') {
          if (
            exp.bunnyOutfit === 'pajama' &&
            tile.x >= 13 &&
            tile.x <= 15 &&
            tile.y >= 2 &&
            tile.y <= 4
          ) {
            void walkBunnyToAndInteract(QUARTO_WARDROBE_TILES[0], 'wardrobe');
            return;
          }
          if (QUARTO_STAIR_TILES.some((t) => isSamePoint(t, tile))) {
            void walkBunnyToAndInteract(tile, 'stair');
            return;
          }
          void walkBunnyToAndInteract(tile);
          return;
        }

        if (TERREO_EXIT_TILES.some((t) => isSamePoint(t, tile))) {
          void walkBunnyToAndInteract(tile, 'exit');
          return;
        }
        if (
          !exp.toastPickedUp &&
          TERREO_TABLE_TILES.some((t) => isSamePoint(t, tile))
        ) {
          void walkBunnyToAndInteract(tile, 'table');
          return;
        }
        if (
          (tile.x === IKUKO_STOVE_TILE.x && tile.y >= 1 && tile.y <= 3) ||
          (tile.x === IKUKO_STOVE_TILE.x + 1 && (tile.y === 1 || tile.y === 2))
        ) {
          void walkBunnyToAndInteract(IKUKO_STOVE_TILE, 'ikuko');
          return;
        }
        void walkBunnyToAndInteract(tile);
        return;
      }

      if (battlePhase !== 'player') return;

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
            GOLDEN_HALL_MAP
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
            GOLDEN_HALL_MAP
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

      // Interação com a Esfera Galáxia no centro superior diante do trono
      if (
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
      walkBunnyToAndInteract,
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
    return GOLDEN_HALL_MAP.terrain[hoveredTile.y]?.[hoveredTile.x] ?? null;
  }, [hoveredTile]);

  return (
    <main className="w-screen h-[100dvh] max-w-full max-h-full box-border bg-[#050611] flex items-center justify-center overflow-hidden">
      {/* Moldura travada em 16:9 horizontal responsiva para celular e desktop */}
      <div
        className="relative w-[min(100vw,calc(100dvh*16/9))] h-[min(100dvh,calc(100vw*9/16))] max-w-full max-h-full aspect-video box-border bg-[#070918] shadow-[0_0_60px_rgba(88,28,135,0.4)] overflow-hidden"
        style={{ containerType: 'size' }}
      >
        {/* Aviso sutil não-bloqueante se celular estiver na vertical */}
        {isPortraitMobile && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded-lg bg-[#0B0F26]/95 border border-amber-300/50 text-[11px] text-amber-100 flex items-center gap-1.5 whitespace-nowrap pointer-events-none">
            <RotateCw className="w-3.5 h-3.5 text-amber-300" />
            <span>Gire o aparelho para modo paisagem (16:9)</span>
          </div>
        )}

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
            />

            {/* HUD Tático (durante combate) */}
            {battlePhase !== 'prologue' &&
              battlePhase !== 'prologue_end' &&
              battlePhase !== 'chapter1_1a' &&
              battlePhase !== 'chapter1_1b' &&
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

            {/* HUD de Exploração Livre (Capítulo 1, Parte 1 · Casa da Bunny Tsukino) */}
            {(battlePhase === 'chapter1_1a' || battlePhase === 'chapter1_1b') && (
              <ExplorationHud
                exploration={explorationState}
                dialogue={explorationDialogue}
                bgmEnabled={settings.bgmEnabled}
                dialogueSpeed={settings.dialogueSpeed}
                onWakeUp={handleWakeUpBunny}
                onStepDirection={(dir) => {
                  void stepBunnyDirection(dir);
                }}
                onInteract={handleExplorationInteract}
                onDismissDialogue={() => {
                  synthAudio.playSfx('select');
                  setExplorationDialogue(null);
                  setUnits((prev) =>
                    prev.map((u) =>
                      u.templateId === 'ikuko'
                        ? { ...u, animState: 'cook', direction: 'right' }
                        : u
                    )
                  );
                }}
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

            {/* Encerramento do Capítulo 1, Parte 1 (Saída para a Cena 2) */}
            {battlePhase === 'chapter1_end' && screenState === 'playing' && (
              <Chapter1Part1EndModal
                hasToast={explorationState.bunnyHasToast}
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
            onReplay={startPrologue}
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
