import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  FastForward,
  Home,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { applyUndoMove, canUndoSelectedUnitMove } from '../game/tacticalControls';
import {
  createCombatJuiceState,
  shouldAutoEndPlayerTurn,
  stepCombatJuice,
  triggerHitJuice,
} from '../game/combatJuice';
import { synthAudio } from '../audio/synthAudio';
import {
  getProcessedCh4GridFrames,
  getProcessedCutscene2x2Frames,
  getProcessedEffectAssets,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { CH4_OPTIONAL_VFX_AVAILABLE, CH4_SCENE1_ASSETS, PROJECTILE_ASSETS } from '../config/assetRegistry';
import {
  clearCh4BattleSnapshot,
  cloneInventory,
  computeCh4VictoryReward,
  loadCh4BattleSnapshot,
  saveCh4BattleSnapshot,
} from '../game/ch4BattleState';
import {
  applyCh4TurnStartTick,
  applySailorVenusEvolution,
  buildCh4Scene1Units,
  CH4_ACT1_COORDS,
  CH4_ACT1_WATCH_DIALOGUES,
  CH4_ACT2_PORTAL_DIALOGUES,
  CH4_ACT3_POSSESSION_DIALOGUES,
  CH4_ACT5_RESCUE_DIALOGUES,
  CH4_SCENE1_SUBTITLE,
  CH4_SCENE1_TITLE,
  CH4_VFX_SEQUENCES,
  resolveCh4Scene1UnitSheetKey,
  TELHADO_NOTURNO_CH4_MAP,
  type Ch4DialogueLine,
  type Ch4VfxSheetKey,
} from '../game/ch4Scene1';
import { loadSavedSettings } from '../game/appHelpers';
import {
  getDefeatDissolveAlpha,
  isUnitVisibleDuringBattle,
  trackDefeatedUnits,
} from '../game/defeatDissolve';
import { applyItemToUnit, formatActualHealText } from '../game/economy';
import { isAllyInBattleItemRange } from '../game/itemScope';
import {
  getDifficultyDamageMultiplier,
  recordEnemyTargetFocus,
} from '../game/enemyAi';
import {
  extractBattleTransformQueue,
  filterTransformQueueBySetting,
  type UniversalTransformHeroId,
} from '../game/crownBasement';
import { Ch4TransformSequenceOverlay } from './Ch4TransformSequenceOverlay';
import { drawUnitDepthShadow } from '../canvas/hd25dLighting';
import {
  drawSchoolStandardGridFrame,
  drawSchoolStandardHoverCursor,
  drawSchoolStandardTileOverlay,
} from '../canvas/tacticalGridStyle';
import {
  getGridDepthScale,
  getRegionQuad,
  getTacticalGridProjection,
  getTileLocalSize,
  getTileQuad,
  gridCenterToWorld,
  gridToWorld,
  pickStrictFeetTile,
  traceQuadPath,
} from '../game/gridProjection';
import {
  EXPLORATION_CHARACTER_SCALE,
  TACTICAL_BATTLE_CHARACTER_SCALE,
} from '../game/spriteScale';
import {
  buildCombatForecast,
  computeProjectedTurnOrder,
  resolveAoeStrike,
  resolveHealAction,
  resolveSingleTargetStrike,
  scaleEnemyDelay,
} from '../game/tacticalCombat';
import {
  chooseEnemyAction,
  computeEnemyDangerZoneTiles,
  computeRangeTiles,
  computeReachableTiles,
  computeSkillAoeTiles,
} from '../game/tacticalLogic';
import type {
  ActionMode,
  GridPoint,
  InventoryItem,
  PendingCombatAction,
  Skill,
  UndoMoveSnapshot,
  Unit,
} from '../game/types';
import { CombatForecastModal } from './CombatForecastModal';
import { EconomyIcon } from './EconomyIcon';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PauseModal } from './GameStatusModals';
import { InventoryModal } from './InventoryModal';
import { PortraitAvatar } from './PortraitAvatar';
import { TacticalHud } from './TacticalHud';

type Ch4Stage =
  | 'act1_watch'
  | 'act2_portal'
  | 'act3_possession'
  | 'battle'
  | 'act5_rescue'
  | 'complete';

interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  duration: number;
  size: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  age: number;
  life: number;
}

interface ActiveVfx {
  id: number;
  seqKey: string | null;
  projectileId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  age: number;
  duration: number;
}

interface Chapter4Scene1ViewProps {
  coins: number;
  inventory: InventoryItem[];
  alreadyCompleted?: boolean;
  venusAwakened?: boolean;
  bgmEnabled: boolean;
  onToggleAudio: () => void;
  onConsumeInventoryItem: (itemId: string) => void;
  onRestoreInventory: (items: InventoryItem[]) => void;
  onAwardCoins: (amount: number) => void;
  onOpenSettings: () => void;
  onComplete: () => void;
  onOpenScene2?: () => void;
  onExitToTitle: () => void;
  onOpenJournal: (battleTemplateIds?: string[]) => void;
}

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

const STARS = Array.from({ length: 68 }, (_, i) => ({
  x: ((i * 197 + 43) % 1260) + 10,
  y: ((i * 89 + 19) % 210) + 8,
  r: i % 3 === 0 ? 1.8 : i % 2 === 0 ? 1.2 : 0.9,
  phase: i * 0.77,
}));

const MAP = TELHADO_NOTURNO_CH4_MAP;
const ROOFTOP_PROJ = getTacticalGridProjection('telhado_noturno_ch4');
const TILE_SIZE = Math.round(
  ((ROOFTOP_PROJ.topWidth + ROOFTOP_PROJ.bottomWidth) / 2) / MAP.cols
);

const CH4_VFX_SHEET_URLS: Record<Ch4VfxSheetKey, string> = {
  sailor_v_vfx: CH4_SCENE1_ASSETS.sailorVVfxUrl,
  bloom_winx_vfx: CH4_SCENE1_ASSETS.bloomWinxVfxUrl,
  flora_winx_vfx: CH4_SCENE1_ASSETS.floraWinxVfxUrl,
  villains_ch4_vfx: CH4_SCENE1_ASSETS.villainsCh4VfxUrl,
};

const CH4_VFX_PROCESS_OPTS = {
  preserveWhiteInterior: false,
  optional: true,
  cellInsetPx: 6,
  cleanEnclosedPockets: true,
  minEnclosedArea: 6,
  floodMinWhite: 226,
  floodMaxChroma: 28,
} as const;

function tileToWorld(gx: number, gy: number): { x: number; y: number } {
  return gridCenterToWorld({ x: gx, y: gy }, ROOFTOP_PROJ);
}

function worldToTile(wx: number, wy: number): GridPoint | null {
  return pickStrictFeetTile(wx, wy, ROOFTOP_PROJ);
}

function popupKindColor(kind: 'damage' | 'heal' | 'mp' | 'crit' | 'system'): string {
  switch (kind) {
    case 'heal':
      return '#4ADE80';
    case 'mp':
      return '#38BDF8';
    case 'crit':
      return '#FACC15';
    case 'system':
      return '#E879F9';
    default:
      return '#FB7185';
  }
}

function statusShortLabel(id: string): string {
  switch (id) {
    case 'love_chain':
      return 'Corrente';
    case 'root':
      return 'Preso';
    case 'fire_shield':
      return 'Esc. Fogo';
    case 'regen':
      return 'Regen';
    case 'blind':
      return 'Cegueira';
    case 'overcharged':
      return 'Rugido';
    default:
      return id;
  }
}

function resolveMeleeSeqKey(unit: Unit): string {
  switch (unit.templateId) {
    case 'sailor_v':
      return 'sv_melee';
    case 'bloom_winx':
      return 'bloom_melee';
    case 'flora_winx':
      return 'flora_melee';
    case 'knut':
      return 'knut_melee';
    case 'morga':
      return 'morga_melee';
    default:
      return 'specter_melee';
  }
}

function drawSpriteCentered(
  ctx: CanvasRenderingContext2D,
  frame: HTMLCanvasElement | null | undefined,
  cx: number,
  footY: number,
  targetH: number,
  opts?: {
    flipX?: boolean;
    alpha?: number;
    flashWhite?: boolean;
    bobY?: number;
    shadowRadius?: number;
    rotation?: number;
  }
) {
  const shadowR = opts?.shadowRadius ?? targetH * 0.24;
  ctx.save();
  ctx.globalAlpha = (opts?.alpha ?? 1) * 0.42;
  ctx.fillStyle = '#050816';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 4, shadowR, shadowR * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!frame || frame.width <= 0 || frame.height <= 0) return;
  const aspect = frame.width / frame.height;
  const drawH = targetH;
  const drawW = drawH * aspect;
  const drawY = footY - drawH + (opts?.bobY ?? 0);

  ctx.save();
  ctx.globalAlpha = opts?.alpha ?? 1;
  ctx.translate(cx, drawY + drawH / 2);
  if (opts?.rotation) ctx.rotate(opts.rotation);
  if (opts?.flipX) ctx.scale(-1, 1);
  if (opts?.flashWhite) {
    ctx.filter = 'brightness(2.8) saturate(0.2)';
  }
  ctx.drawImage(frame, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawDimensionalPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
  tSec: number
) {
  if (scale <= 0.02 || alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  const rx = 86 * scale;
  const ry = 112 * scale;
  const outerGlow = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx * 1.45);
  outerGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  outerGlow.addColorStop(0.32, 'rgba(125, 211, 252, 0.85)');
  outerGlow.addColorStop(0.65, 'rgba(168, 85, 247, 0.65)');
  outerGlow.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.45, ry * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();

  const innerGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
  innerGrad.addColorStop(0, '#FFFFFF');
  innerGrad.addColorStop(0.45, '#38BDF8');
  innerGrad.addColorStop(0.82, '#6D28D9');
  innerGrad.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swirling energy rings
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const phase = tSec * (2.6 + i * 0.7) + i * 2.1;
    ctx.strokeStyle =
      i === 0
        ? 'rgba(254, 240, 138, 0.82)'
        : i === 1
        ? 'rgba(186, 230, 253, 0.76)'
        : 'rgba(233, 213, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * (0.45 + i * 0.22), ry * (0.45 + i * 0.22), 0, phase, phase + Math.PI * 1.15);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEvilSeed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  tSec: number,
  alpha = 1
) {
  if (alpha <= 0.02 || radius <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Dark purple aura
  const aura = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 2.6);
  aura.addColorStop(0, 'rgba(192, 132, 252, 0.92)');
  aura.addColorStop(0.45, 'rgba(88, 28, 135, 0.72)');
  aura.addColorStop(1, 'rgba(15, 7, 36, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Jagged purple lightning tendrils
  ctx.strokeStyle = '#E879F9';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 6; i++) {
    const baseAngle = tSec * 4.5 + (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(baseAngle) * radius * 0.6, Math.sin(baseAngle) * radius * 0.6);
    const midR = radius * 1.45;
    const tipR = radius * (2.0 + Math.sin(tSec * 12 + i) * 0.35);
    ctx.lineTo(
      Math.cos(baseAngle + 0.18) * midR,
      Math.sin(baseAngle + 0.18) * midR
    );
    ctx.lineTo(
      Math.cos(baseAngle - 0.12) * tipR,
      Math.sin(baseAngle - 0.12) * tipR
    );
    ctx.stroke();
  }

  // Obsidian core sphere
  const core = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
  core.addColorStop(0, '#D8B4FE');
  core.addColorStop(0.32, '#581C87');
  core.addColorStop(0.85, '#0F0724');
  core.addColorStop(1, '#3B0764');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlyingRedRose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  tSec: number,
  alpha = 1
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft crimson-gold trail glow
  const trail = ctx.createLinearGradient(-56, 0, 14, 0);
  trail.addColorStop(0, 'rgba(244, 63, 94, 0)');
  trail.addColorStop(0.55, 'rgba(251, 113, 133, 0.65)');
  trail.addColorStop(1, 'rgba(254, 240, 138, 0.85)');
  ctx.strokeStyle = trail;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-54, Math.sin(tSec * 14) * 2);
  ctx.lineTo(10, 0);
  ctx.stroke();

  // Stem & green leaves
  ctx.strokeStyle = '#16A34A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 2);
  ctx.lineTo(8, 0);
  ctx.stroke();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(-8, -5, 6, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-12, 6, 6, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Red rose blossom
  ctx.fillStyle = '#BE123C';
  ctx.beginPath();
  ctx.arc(12, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.arc(14, -2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.arc(11, 1, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(14, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function makeFreshSceneAnim() {
  return {
    portalScale: 0,
    portalAlpha: 0,
    bloomX: CH4_ACT1_COORDS.portalCenter.x as number,
    floraX: CH4_ACT1_COORDS.portalCenter.x as number,
    winxAlpha: 0,
    knutX: CH4_ACT1_COORDS.portalCenter.x + 28,
    knutAlpha: 0,
    mayumiX: CH4_ACT1_COORDS.mayumiStart.x as number,
    mayumiAlpha: 0,
    mayumiPossessed: false,
    morgaVisible: false,
    morgaAlpha: 0,
    spectersAlpha: 0,
    evilSeedActive: false,
    evilSeedX: 980,
    evilSeedY: 100,
    evilSeedT: 0,
    redRoseActive: false,
    redRoseT: 0,
    redRoseFromX: 650,
    redRoseFromY: 280,
    redRoseToX: 780,
    redRoseToY: 220,
    mayumiSavedVisible: false,
    tuxedoAlpha: 0,
    tuxedoX: CH4_ACT1_COORDS.tuxedoLand.x as number,
    tuxedoCarryingExit: false,
    tecnaY: CH4_ACT1_COORDS.tecnaStart.y as number,
    tecnaAlpha: 0,
  };
}

export const Chapter4Scene1View: React.FC<Chapter4Scene1ViewProps> = ({
  coins,
  inventory,
  alreadyCompleted = false,
  venusAwakened = false,
  bgmEnabled,
  onToggleAudio,
  onConsumeInventoryItem,
  onRestoreInventory,
  onAwardCoins,
  onOpenSettings,
  onComplete,
  onOpenScene2,
  onExitToTitle,
  onOpenJournal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const [assetTick, setAssetTick] = useState(0);

  // Restore mid-battle autosave once on mount (if present & valid)
  const initialSaveRef = useRef<ReturnType<typeof loadCh4BattleSnapshot> | undefined>(undefined);
  if (initialSaveRef.current === undefined) {
    initialSaveRef.current = loadCh4BattleSnapshot();
  }
  const initialSave = initialSaveRef.current;

  // Automatic 5-act flow (resumes directly in battle when an autosave exists)
  const [stage, setStage] = useState<Ch4Stage>(() => (initialSave ? 'battle' : 'act1_watch'));
  const [dialogueQueue, setDialogueQueue] = useState<Ch4DialogueLine[]>(() =>
    initialSave ? [] : CH4_ACT1_WATCH_DIALOGUES
  );
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [purpleFlash, setPurpleFlash] = useState(0);
  const [goldFlash, setGoldFlash] = useState(0);
  const [transformQueue, setTransformQueue] = useState<UniversalTransformHeroId[] | null>(null);

  const sceneAnimRef = useRef(makeFreshSceneAnim());

  // Tactical Battle state (matches standard TacticalHud contract)
  const [units, setUnits] = useState<Unit[]>(() => {
    const loaded = initialSave?.units ?? buildCh4Scene1Units(venusAwakened);
    return venusAwakened
      ? loaded.map((u) => (u.id === 'ch4_sailor_v' ? applySailorVenusEvolution(u) : u))
      : loaded;
  });
  const [turnNumber, setTurnNumber] = useState<number>(() => initialSave?.turnNumber ?? 1);
  const [activeFaction, setActiveFaction] = useState<'ally' | 'enemy'>('ally');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(
    () => initialSave?.selectedUnitId ?? 'ch4_sailor_v'
  );
  const [actionMode, setActionMode] = useState<ActionMode>('select');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingCombatAction | null>(null);
  const [undoMoveSnapshot, setUndoMoveSnapshot] = useState<UndoMoveSnapshot | null>(null);
  const [inspectedUnitId, setInspectedUnitId] = useState<string | null>(null);
  const [showDangerZone, setShowDangerZone] = useState<boolean>(
    () => initialSave?.showDangerZone ?? false
  );
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [hoveredTile, setHoveredTile] = useState<GridPoint | null>(null);
  const [enemySpeed, setEnemySpeed] = useState<1 | 2>(() => initialSave?.enemySpeed ?? 1);
  const [battleBanner, setBattleBanner] = useState<string | null>(() =>
    initialSave ? `BATALHA RESTAURADA — TURNO ${initialSave.turnNumber}` : null
  );
  const [defeatOverlay, setDefeatOverlay] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [dialogueFastForward, setDialogueFastForward] = useState(false);
  const [savedCompleted, setSavedCompleted] = useState(false);
  const [coinsEarnedReward, setCoinsEarnedReward] = useState(0);

  const unitsRef = useRef<Unit[]>(units);
  unitsRef.current = units;
  const inventoryRef = useRef<InventoryItem[]>(inventory);
  inventoryRef.current = inventory;
  const battleStartInventoryRef = useRef<InventoryItem[]>(
    initialSave && initialSave.initialInventory.length > 0
      ? cloneInventory(initialSave.initialInventory)
      : cloneInventory(inventory)
  );
  const unitVisualPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const popupsRef = useRef<FloatingPopup[]>([]);
  const particlesRef = useRef<BurstParticle[]>([]);
  const vfxRef = useRef<ActiveVfx[]>([]);
  const nextIdRef = useRef(1);
  const shakeRef = useRef(0);
  const combatJuiceRef = useRef(createCombatJuiceState());
  const enemyTurnRunningRef = useRef(false);
  const unitPoseOverrideRef = useRef<Map<string, { pose: number; until: number }>>(new Map());
  const defeatStartedAtRef = useRef<Map<string, number>>(new Map());
  const ch4SheetsRef = useRef<{
    sailorVBattle: HTMLCanvasElement[] | null;
    sailorVExplore: HTMLCanvasElement[] | null;
    artemisFrames: HTMLCanvasElement[] | null;
    mayumiFrames: HTMLCanvasElement[] | null;
    bloomWinx: HTMLCanvasElement[] | null;
    floraWinx: HTMLCanvasElement[] | null;
    morgaBattle: HTMLCanvasElement[] | null;
    knutBattle: HTMLCanvasElement[] | null;
    specterBattle: HTMLCanvasElement[] | null;
    villainsExplore: HTMLCanvasElement[] | null;
    tuxedoCutscene: HTMLCanvasElement[] | null;
    tecnaCutscene: HTMLCanvasElement[] | null;
    ch4VfxSheets: Record<Ch4VfxSheetKey, HTMLCanvasElement[] | null>;
  }>({
    sailorVBattle: null,
    sailorVExplore: null,
    artemisFrames: null,
    mayumiFrames: null,
    bloomWinx: null,
    floraWinx: null,
    morgaBattle: null,
    knutBattle: null,
    specterBattle: null,
    villainsExplore: null,
    tuxedoCutscene: null,
    tecnaCutscene: null,
    ch4VfxSheets: {
      sailor_v_vfx: null,
      bloom_winx_vfx: null,
      flora_winx_vfx: null,
      villains_ch4_vfx: null,
    },
  });
  const completionReportedRef = useRef(false);
  const alreadyCompletedRef = useRef(alreadyCompleted);
  alreadyCompletedRef.current = alreadyCompleted;

  useEffect(() => {
    if (!initialSave) return;
    const t = window.setTimeout(() => {
      setBattleBanner((prev) =>
        prev === `BATALHA RESTAURADA — TURNO ${initialSave.turnNumber}` ? null : prev
      );
    }, 2000);
    return () => window.clearTimeout(t);
  }, [initialSave]);

  const persistBattleSnapshot = useCallback(
    (override?: {
      units?: Unit[];
      turnNumber?: number;
      selectedUnitId?: string | null;
      showDangerZone?: boolean;
      enemySpeed?: 1 | 2;
    }) => {
      const nextUnits = override?.units ?? unitsRef.current;
      const hasAliveAlly = nextUnits.some((u) => u.faction === 'ally' && u.hp > 0);
      const hasAliveEnemy = nextUnits.some((u) => u.faction === 'enemy' && u.hp > 0);
      if (!hasAliveAlly || !hasAliveEnemy) return;
      saveCh4BattleSnapshot({
        turnNumber: override?.turnNumber ?? turnNumber,
        units: nextUnits,
        initialInventory: battleStartInventoryRef.current,
        selectedUnitId:
          override && 'selectedUnitId' in override
            ? override.selectedUnitId ?? null
            : selectedUnitId,
        showDangerZone: override?.showDangerZone ?? showDangerZone,
        enemySpeed: override?.enemySpeed ?? enemySpeed,
      });
    },
    [enemySpeed, selectedUnitId, showDangerZone, turnNumber]
  );

  // Load background image
  useEffect(() => {
    const img = new Image();
    img.src = CH4_SCENE1_ASSETS.rooftopBgUrl;
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  // Preload characters, Mayumi 2×2, optional 3×2 VFX sheets, and fallback existing VFX sheets
  useEffect(() => {
    const triggerLoads = () => {
      getProcessedCh4GridFrames(
        'ch4_sailor_v_battle',
        CH4_SCENE1_ASSETS.sailorVBattleUrl,
        3,
        3
      );
      getProcessedCh4GridFrames('ch4_sailor_v_explore', CH4_SCENE1_ASSETS.sailorVExploreUrl, 3, 3);
      getProcessedCh4GridFrames('ch4_artemis_explore', CH4_SCENE1_ASSETS.artemisExploreUrl, 2, 2, {
        preserveWhiteInterior: true,
      });
      getProcessedCh4GridFrames('ch4_mayumi_possession', CH4_SCENE1_ASSETS.mayumiOsakaPossessionUrl, 2, 2, {
        preserveWhiteInterior: true,
      });
      getProcessedCh4GridFrames('ch4_bloom_winx', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
      getProcessedCh4GridFrames('ch4_flora_winx', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3);
      getProcessedCh4GridFrames('ch4_morga_battle', CH4_SCENE1_ASSETS.morgaBattleUrl, 3, 3);
      getProcessedCh4GridFrames('ch4_knut_battle', CH4_SCENE1_ASSETS.knutBattleUrl, 3, 3);
      getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);
      getProcessedCh4GridFrames('ch4_villains_explore', CH4_SCENE1_ASSETS.villainsExploreUrl, 2, 2);
      getProcessedCutscene2x2Frames('ch4_tuxedo_cutscene', CH4_SCENE1_ASSETS.tuxedoMaskCutsceneUrl);
      getProcessedCutscene2x2Frames('ch4_tecna_cutscene', CH4_SCENE1_ASSETS.tecnaWinxCutsceneUrl);

      // Optional new 3×2 VFX sheets — skip network fetch when absent to avoid 404 console noise
      for (const [key, url] of Object.entries(CH4_VFX_SHEET_URLS)) {
        if (!CH4_OPTIONAL_VFX_AVAILABLE[key as Ch4VfxSheetKey]) continue;
        getProcessedCh4GridFrames(key, url, 2, 3, CH4_VFX_PROCESS_OPTS);
      }

      // Existing fallback VFX sheets so no attack is ever invisible
      const fallbackVfxIds = [
        'stella_raio_solaria',
        'stella_chuva_estrelas',
        'stella_flash_solar',
        'stella_explosao_solar',
        'galatica_corrente_nebulas',
        'mercury_barreira_agua',
        'sailormoon_cura_lunar',
        'jupiter_ciclone_petalas',
        'jupiter_punho_relampago',
        'darcy_estilhacos_escuridao',
        'darcy_eclipse_trevas',
        'stormy_ciclone_eletrico',
        'stormy_carga_tempestade',
      ];
      for (const vid of fallbackVfxIds) {
        const spec = PROJECTILE_ASSETS[vid];
        if (!spec?.processedEffectUrl) continue;
        getProcessedEffectAssets(spec.id, {
          sheetUrl: spec.processedEffectUrl,
          frames: spec.frames,
          cellAligned: spec.cellAligned,
          cols: spec.cols,
          rows: spec.rows,
          chromaKey: spec.chromaKey,
          insetPx: spec.insetPx,
        });
      }
    };
    triggerLoads();
    return subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
  }, [venusAwakened]);

  // Cache all processed sprite sheets outside the 60 FPS requestAnimationFrame loop
  useEffect(() => {
    ch4SheetsRef.current = {
      sailorVBattle: getProcessedCh4GridFrames(
        'ch4_sailor_v_battle',
        CH4_SCENE1_ASSETS.sailorVBattleUrl,
        3,
        3
      ),
      sailorVExplore: getProcessedCh4GridFrames('ch4_sailor_v_explore', CH4_SCENE1_ASSETS.sailorVExploreUrl, 3, 3),
      artemisFrames: getProcessedCh4GridFrames('ch4_artemis_explore', CH4_SCENE1_ASSETS.artemisExploreUrl, 2, 2, {
        preserveWhiteInterior: true,
      }),
      mayumiFrames: getProcessedCh4GridFrames('ch4_mayumi_possession', CH4_SCENE1_ASSETS.mayumiOsakaPossessionUrl, 2, 2, {
        preserveWhiteInterior: true,
      }),
      bloomWinx: getProcessedCh4GridFrames('ch4_bloom_winx', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3),
      floraWinx: getProcessedCh4GridFrames('ch4_flora_winx', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3),
      morgaBattle: getProcessedCh4GridFrames('ch4_morga_battle', CH4_SCENE1_ASSETS.morgaBattleUrl, 3, 3),
      knutBattle: getProcessedCh4GridFrames('ch4_knut_battle', CH4_SCENE1_ASSETS.knutBattleUrl, 3, 3),
      specterBattle: getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2),
      villainsExplore: getProcessedCh4GridFrames('ch4_villains_explore', CH4_SCENE1_ASSETS.villainsExploreUrl, 2, 2),
      tuxedoCutscene: getProcessedCutscene2x2Frames('ch4_tuxedo_cutscene', CH4_SCENE1_ASSETS.tuxedoMaskCutsceneUrl),
      tecnaCutscene: getProcessedCutscene2x2Frames('ch4_tecna_cutscene', CH4_SCENE1_ASSETS.tecnaWinxCutsceneUrl),
      ch4VfxSheets: {
        sailor_v_vfx: CH4_OPTIONAL_VFX_AVAILABLE.sailor_v_vfx
          ? getProcessedCh4GridFrames('sailor_v_vfx', CH4_VFX_SHEET_URLS.sailor_v_vfx, 2, 3, CH4_VFX_PROCESS_OPTS)
          : null,
        bloom_winx_vfx: CH4_OPTIONAL_VFX_AVAILABLE.bloom_winx_vfx
          ? getProcessedCh4GridFrames('bloom_winx_vfx', CH4_VFX_SHEET_URLS.bloom_winx_vfx, 2, 3, CH4_VFX_PROCESS_OPTS)
          : null,
        flora_winx_vfx: CH4_OPTIONAL_VFX_AVAILABLE.flora_winx_vfx
          ? getProcessedCh4GridFrames('flora_winx_vfx', CH4_VFX_SHEET_URLS.flora_winx_vfx, 2, 3, CH4_VFX_PROCESS_OPTS)
          : null,
        villains_ch4_vfx: CH4_OPTIONAL_VFX_AVAILABLE.villains_ch4_vfx
          ? getProcessedCh4GridFrames('villains_ch4_vfx', CH4_VFX_SHEET_URLS.villains_ch4_vfx, 2, 3, CH4_VFX_PROCESS_OPTS)
          : null,
      },
    };
  }, [assetTick, venusAwakened]);

  const currentDialogue =
    dialogueIndex < dialogueQueue.length ? dialogueQueue[dialogueIndex] : null;

  const pushPopup = useCallback((x: number, y: number, text: string, color: string, size = 22) => {
    popupsRef.current.push({
      id: nextIdRef.current++,
      x,
      y,
      text,
      color,
      age: 0,
      duration: 1.35,
      size,
    });
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 20) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 145;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        color,
        size: 3 + Math.random() * 5,
        age: 0,
        life: 0.45 + Math.random() * 0.45,
      });
    }
  }, []);

  const spawnVfx = useCallback(
    (
      projectileId: string,
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      seqKey: string | null = null,
      fallbackDuration = 0.72
    ) => {
      const resolvedId = PROJECTILE_ASSETS[projectileId] ? projectileId : 'galaxia_feixe_estelar';
      const seq = seqKey ? CH4_VFX_SEQUENCES[seqKey] : null;
      vfxRef.current.push({
        id: nextIdRef.current++,
        seqKey,
        projectileId: resolvedId,
        fromX,
        fromY,
        toX,
        toY,
        age: 0,
        duration: seq?.duration ?? fallbackDuration,
      });
    },
    []
  );

  const showBanner = useCallback((text: string, ms = 1400) => {
    setBattleBanner(text);
    window.setTimeout(() => {
      setBattleBanner((prev) => (prev === text ? null : prev));
    }, ms);
  }, []);

  const applyPoseEvent = useCallback(
    (pose: Ch4DialogueLine['pose']) => {
      const sa = sceneAnimRef.current;
      if (pose === 'portal_open') {
        sa.portalAlpha = 1;
        sa.winxAlpha = 1;
        spawnBurst(CH4_ACT1_COORDS.portalCenter.x, CH4_ACT1_COORDS.portalCenter.y, '#38BDF8', 26);
        spawnBurst(CH4_ACT1_COORDS.portalCenter.x, CH4_ACT1_COORDS.portalCenter.y, '#C084FC', 20);
      } else if (pose === 'winx_exit_portal') {
        sa.portalAlpha = 1;
        sa.winxAlpha = 1;
      } else if (pose === 'knut_chase') {
        sa.knutAlpha = 1;
        spawnBurst(CH4_ACT1_COORDS.portalCenter.x + 26, CH4_ACT1_COORDS.portalCenter.y + 40, '#FACC15', 16);
      } else if (pose === 'mayumi_enter') {
        sa.mayumiAlpha = 1;
        sa.mayumiPossessed = false;
      } else if (pose === 'evil_seed_strike') {
        sa.mayumiAlpha = 1;
        sa.mayumiPossessed = true;
        sa.evilSeedActive = true;
        sa.evilSeedT = 0;
        sa.evilSeedX = CH4_ACT1_COORDS.mayumiCenter.x + 190;
        sa.evilSeedY = 120;
        setPurpleFlash(0.85);
        shakeRef.current = 1.6;
        spawnBurst(CH4_ACT1_COORDS.mayumiCenter.x, CH4_ACT1_COORDS.mayumiCenter.y - 44, '#C084FC', 32);
      } else if (pose === 'morga_transform') {
        sa.evilSeedActive = false;
        sa.mayumiAlpha = 0;
        sa.morgaVisible = true;
        sa.morgaAlpha = 1;
        setPurpleFlash(0.95);
        shakeRef.current = 1.8;
        spawnBurst(CH4_ACT1_COORDS.mayumiCenter.x, CH4_ACT1_COORDS.mayumiCenter.y - 48, '#A855F7', 38);
      } else if (pose === 'knut_ally_morga') {
        sa.spectersAlpha = 1;
        sa.portalAlpha = 0.35;
      } else if (pose === 'evil_seed_escape') {
        sa.morgaVisible = true;
        sa.morgaAlpha = 0.85;
        sa.evilSeedActive = true;
        sa.evilSeedT = 0;
        sa.evilSeedX = 816;
        sa.evilSeedY = 340;
        spawnBurst(816, 360, '#A855F7', 22);
      } else if (pose === 'tuxedo_appear_throw') {
        sa.tuxedoAlpha = 1;
        sa.tuxedoX = CH4_ACT1_COORDS.tuxedoLand.x;
        sa.redRoseActive = true;
        sa.redRoseT = 0;
        sa.redRoseFromX = CH4_ACT1_COORDS.tuxedoLand.x + 28;
        sa.redRoseFromY = 278;
        sa.redRoseToX = sa.evilSeedX;
        sa.redRoseToY = Math.min(265, sa.evilSeedY);
        spawnBurst(CH4_ACT1_COORDS.tuxedoLand.x, 300, '#FB7185', 18);
      } else if (pose === 'rose_purify') {
        sa.evilSeedActive = false;
        sa.redRoseActive = false;
        setGoldFlash(0.9);
        shakeRef.current = 1.1;
        spawnBurst(sa.evilSeedX, sa.evilSeedY, '#FEF08A', 36);
        spawnBurst(sa.evilSeedX, sa.evilSeedY, '#FB7185', 28);
        spawnVfx(
          'sailormoon_cura_lunar',
          sa.evilSeedX,
          sa.evilSeedY,
          sa.evilSeedX,
          sa.evilSeedY,
          null,
          0.95
        );
      } else if (pose === 'mayumi_saved') {
        sa.morgaVisible = false;
        sa.morgaAlpha = 0;
        sa.mayumiSavedVisible = true;
        spawnBurst(CH4_ACT1_COORDS.mayumiCenter.x, CH4_ACT1_COORDS.mayumiCenter.y - 24, '#FDE047', 22);
      } else if (pose === 'tuxedo_carry_exit') {
        sa.tuxedoCarryingExit = true;
        sa.mayumiSavedVisible = false;
      } else if (pose === 'tecna_fly_luna') {
        sa.tuxedoAlpha = 0;
        sa.tuxedoCarryingExit = false;
        sa.tecnaAlpha = 1;
        sa.tecnaY = CH4_ACT1_COORDS.tecnaStart.y;
        spawnBurst(CH4_ACT1_COORDS.tecnaLand.x, 220, '#38BDF8', 22);
      }
    },
    [spawnBurst, spawnVfx]
  );

  const startBattleFresh = useCallback(
    (rollbackInventory = false, deferBanner = false) => {
      if (rollbackInventory) {
        onRestoreInventory(cloneInventory(battleStartInventoryRef.current));
      } else {
        battleStartInventoryRef.current = cloneInventory(inventoryRef.current);
      }
      const fresh = buildCh4Scene1Units(venusAwakened);
      setUnits(fresh);
      unitsRef.current = fresh;
      setTurnNumber(1);
      setActiveFaction('ally');
      setSelectedUnitId('ch4_sailor_v');
      setActionMode('select');
      setSelectedSkillId(null);
      setPendingAction(null);
      setUndoMoveSnapshot(null);
      setInspectedUnitId(null);
      setShowDangerZone(false);
      setShowInventoryModal(false);
      setShowPauseModal(false);
      setDefeatOverlay(false);
      setBusyAction(false);
      enemyTurnRunningRef.current = false;
      popupsRef.current = [];
      particlesRef.current = [];
      vfxRef.current = [];
      setStage('battle');
      setDialogueQueue([]);
      setDialogueIndex(0);
      saveCh4BattleSnapshot({
        turnNumber: 1,
        units: fresh,
        initialInventory: battleStartInventoryRef.current,
        selectedUnitId: 'ch4_sailor_v',
        showDangerZone: false,
        enemySpeed,
      });
      if (!deferBanner) {
        showBanner('TURNO 1 — FASE DAS GUARDIÃS', 1800);
      }
    },
    [enemySpeed, onRestoreInventory, showBanner]
  );

  const replayScene = useCallback(() => {
    if (stage === 'battle' || defeatOverlay) {
      onRestoreInventory(cloneInventory(battleStartInventoryRef.current));
    }
    clearCh4BattleSnapshot();
    sceneAnimRef.current = makeFreshSceneAnim();
    popupsRef.current = [];
    particlesRef.current = [];
    vfxRef.current = [];
    setPurpleFlash(0);
    setGoldFlash(0);
    setActionMode('select');
    setSelectedSkillId(null);
    setPendingAction(null);
    setUndoMoveSnapshot(null);
    setInspectedUnitId(null);
    setShowDangerZone(false);
    setShowInventoryModal(false);
    setShowPauseModal(false);
    setDefeatOverlay(false);
    setBusyAction(false);
    enemyTurnRunningRef.current = false;
    setDialogueQueue(CH4_ACT1_WATCH_DIALOGUES);
    setDialogueIndex(0);
    setStage('act1_watch');
  }, [defeatOverlay, onRestoreInventory, stage]);

  const advanceDialogue = useCallback(() => {
    if (dialogueIndex + 1 < dialogueQueue.length) {
      const nextIdx = dialogueIndex + 1;
      const nextLine = dialogueQueue[nextIdx];
      setDialogueIndex(nextIdx);
      applyPoseEvent(nextLine?.pose);
      return;
    }

    // Reached end of current act dialogue queue → advance cleanly to next act!
    if (stage === 'act1_watch') {
      setStage('act2_portal');
      setDialogueQueue(CH4_ACT2_PORTAL_DIALOGUES);
      setDialogueIndex(0);
      applyPoseEvent(CH4_ACT2_PORTAL_DIALOGUES[0]?.pose);
      return;
    }
    if (stage === 'act2_portal') {
      setStage('act3_possession');
      setDialogueQueue(CH4_ACT3_POSSESSION_DIALOGUES);
      setDialogueIndex(0);
      applyPoseEvent(CH4_ACT3_POSSESSION_DIALOGUES[0]?.pose);
      return;
    }
    if (stage === 'act3_possession') {
      setDialogueQueue([]);
      setDialogueIndex(0);
      setDialogueFastForward(false);
      startBattleFresh(false, true);
      const q = filterTransformQueueBySetting(
        extractBattleTransformQueue(buildCh4Scene1Units(venusAwakened)),
        loadSavedSettings().battleTransforms ?? 'always'
      );
      setTransformQueue(q.length > 0 ? q : null);
      return;
    }
    if (stage === 'act5_rescue') {
      setDialogueQueue([]);
      setDialogueIndex(0);
      setDialogueFastForward(false);
      clearCh4BattleSnapshot();
      setStage('complete');
      if (!completionReportedRef.current) {
        completionReportedRef.current = true;
        const reward = computeCh4VictoryReward(alreadyCompletedRef.current);
        setCoinsEarnedReward(reward.coinsEarned);
        if (reward.coinsEarned > 0) {
          onAwardCoins(reward.coinsEarned);
        }
        setSavedCompleted(true);
        onComplete();
      }
    }
  }, [applyPoseEvent, dialogueIndex, dialogueQueue, onAwardCoins, onComplete, stage, startBattleFresh]);

  useEffect(() => {
    if (!dialogueFastForward || !currentDialogue) return;
    const timer = window.setTimeout(() => {
      advanceDialogue();
    }, 850);
    return () => window.clearTimeout(timer);
  }, [advanceDialogue, currentDialogue, dialogueFastForward, dialogueIndex]);

  // Enter / Space advance dialogue; Escape cancels targeting/forecast/inspect during battle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (currentDialogue && (k === 'enter' || k === ' ')) {
        e.preventDefault();
        advanceDialogue();
        return;
      }
      if (stage === 'battle' && k === 'escape') {
        if (pendingAction) {
          e.preventDefault();
          synthAudio.playSfx('select');
          setPendingAction(null);
        } else if (inspectedUnitId) {
          e.preventDefault();
          synthAudio.playSfx('select');
          setInspectedUnitId(null);
        } else if (actionMode !== 'select') {
          e.preventDefault();
          synthAudio.playSfx('select');
          setActionMode('select');
          setSelectedSkillId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentDialogue, advanceDialogue, stage, pendingAction, inspectedUnitId, actionMode]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId && u.hp > 0) ?? null,
    [units, selectedUnitId]
  );

  const inspectedUnit = useMemo(
    () => units.find((u) => u.id === inspectedUnitId && u.hp > 0) ?? null,
    [units, inspectedUnitId]
  );

  const selectedSkill = useMemo(
    () => selectedUnit?.skills.find((s) => s.id === selectedSkillId) ?? null,
    [selectedUnit, selectedSkillId]
  );

  const dangerZoneTiles = useMemo(() => {
    if (stage !== 'battle' || !showDangerZone) return [];
    return computeEnemyDangerZoneTiles(units, MAP);
  }, [stage, showDangerZone, units]);

  const reachableTiles = useMemo(() => {
    if (
      stage !== 'battle' ||
      activeFaction !== 'ally' ||
      !selectedUnit ||
      selectedUnit.faction !== 'ally' ||
      pendingAction
    ) {
      return [];
    }
    if (selectedUnit.hasMoved || busyAction) return [];
    if (actionMode !== 'move' && actionMode !== 'select') return [];
    return computeReachableTiles(selectedUnit, units, MAP);
  }, [stage, activeFaction, selectedUnit, actionMode, busyAction, pendingAction, units]);

  const rangeTiles = useMemo(() => {
    if (
      stage !== 'battle' ||
      activeFaction !== 'ally' ||
      !selectedUnit ||
      selectedUnit.faction !== 'ally'
    ) {
      return [];
    }
    if (selectedUnit.hasActed || busyAction) return [];
    if (actionMode === 'melee') return computeRangeTiles(selectedUnit.x, selectedUnit.y, 1, 1, MAP);
    if (actionMode === 'skill' && selectedSkill) {
      return computeRangeTiles(
        selectedUnit.x,
        selectedUnit.y,
        selectedSkill.minRange,
        selectedSkill.maxRange,
        MAP
      );
    }
    return [];
  }, [stage, activeFaction, selectedUnit, actionMode, selectedSkill, busyAction]);

  const aoePreviewTiles = useMemo(() => {
    if (!hoveredTile || actionMode !== 'skill' || !selectedUnit || !selectedSkill) return [];
    if (selectedSkill.type !== 'aoe') return [];
    const inRange = rangeTiles.some((t) => t.x === hoveredTile.x && t.y === hoveredTile.y);
    if (!inRange) return [];
    return computeSkillAoeTiles(selectedUnit, hoveredTile, selectedSkill, MAP);
  }, [hoveredTile, actionMode, selectedUnit, selectedSkill, rangeTiles]);

  const combatForecast = useMemo(
    () => (pendingAction ? buildCombatForecast(pendingAction, units, MAP) : null),
    [pendingAction, units]
  );

  const turnOrderEntries = useMemo(
    () =>
      stage === 'battle'
        ? computeProjectedTurnOrder(units, activeFaction === 'ally' ? 'player' : 'enemy', 6)
        : [],
    [activeFaction, stage, units]
  );

  const triggerAct5Rescue = useCallback(() => {
    const sa = makeFreshSceneAnim();
    sa.morgaVisible = true;
    sa.morgaAlpha = 0.9;
    sa.evilSeedActive = true;
    sa.evilSeedX = 816;
    sa.evilSeedY = 340;
    sceneAnimRef.current = sa;
    setStage('act5_rescue');
    setDialogueQueue(CH4_ACT5_RESCUE_DIALOGUES);
    setDialogueIndex(0);
    applyPoseEvent(CH4_ACT5_RESCUE_DIALOGUES[0]?.pose);
    setActionMode('select');
    setSelectedSkillId(null);
    setPendingAction(null);
    setUndoMoveSnapshot(null);
    setInspectedUnitId(null);
    setShowDangerZone(false);
    setShowInventoryModal(false);
    setShowPauseModal(false);
    setBusyAction(false);
    enemyTurnRunningRef.current = false;
  }, [applyPoseEvent]);

  const applyCombatResult = useCallback(
    (
      nextUnits: Unit[],
      popups: Array<{
        x: number;
        y: number;
        text: string;
        kind: 'damage' | 'heal' | 'mp' | 'crit' | 'system';
      }>,
      bursts: Array<{ x: number; y: number; color: string; count: number }>,
      shake: number
    ) => {
      setUnits(nextUnits);
      unitsRef.current = nextUnits;
      if (shake > 0) {
        const reducedMotion = Boolean(loadSavedSettings().reducedMotion);
        const hasCrit = popups.some((p) => p.kind === 'crit');
        const kind = shake >= 1.0 ? 'supreme' : hasCrit ? 'crit' : 'light';
        triggerHitJuice(combatJuiceRef.current, kind, reducedMotion);
      }
      for (const p of popups) {
        const w = tileToWorld(p.x, p.y);
        pushPopup(w.x, w.y - 54, p.text, popupKindColor(p.kind), p.kind === 'crit' ? 26 : 22);
      }
      for (const b of bursts) {
        const w = tileToWorld(b.x, b.y);
        spawnBurst(w.x, w.y - 18, b.color, b.count);
      }

      const aliveEnemies = nextUnits.filter((u) => u.faction === 'enemy' && u.hp > 0);
      const aliveAllies = nextUnits.filter((u) => u.faction === 'ally' && u.hp > 0);
      if (aliveEnemies.length === 0) {
        clearCh4BattleSnapshot();
        window.setTimeout(() => {
          triggerAct5Rescue();
        }, 900);
        return 'victory' as const;
      }
      if (aliveAllies.length === 0) {
        clearCh4BattleSnapshot();
        setDefeatOverlay(true);
        return 'defeat' as const;
      }
      persistBattleSnapshot({ units: nextUnits });
      return 'ongoing' as const;
    },
    [persistBattleSnapshot, pushPopup, spawnBurst, triggerAct5Rescue]
  );

  const runSkillVfx = useCallback(
    (attacker: Unit, targetX: number, targetY: number, skill: Skill | null) => {
      const from = tileToWorld(attacker.x, attacker.y);
      const to = tileToWorld(targetX, targetY);
      const now = performance.now();

      if (!skill) {
        unitPoseOverrideRef.current.set(attacker.id, { pose: 2, until: now + 450 });
        synthAudio.playElementalSkillSfx(null, attacker.templateId);
        const meleeVfxId =
          attacker.faction === 'enemy'
            ? attacker.templateId === 'knut'
              ? 'jupiter_punho_relampago'
              : 'darcy_estilhacos_escuridao'
            : attacker.templateId === 'bloom_winx'
            ? 'stella_flash_solar'
            : attacker.templateId === 'flora_winx'
            ? 'jupiter_ciclone_petalas'
            : 'stella_raio_solaria';
        spawnVfx(meleeVfxId, from.x, from.y - 24, to.x, to.y - 24, resolveMeleeSeqKey(attacker), 0.56);
        return;
      }

      const poseIdx = skill.type === 'heal' ? 5 : skill.isSupreme ? 6 : 4;
      unitPoseOverrideRef.current.set(attacker.id, {
        pose: poseIdx,
        until: now + (skill.isSupreme ? 950 : 760),
      });
      synthAudio.playElementalSkillSfx(skill, attacker.templateId);
      if (skill.isSupreme) {
        window.setTimeout(() => synthAudio.playSfx('flash'), 120);
      }
      spawnVfx(
        skill.projectileId,
        from.x,
        from.y - 28,
        to.x,
        to.y - 24,
        skill.id,
        skill.isSupreme ? 0.92 : 0.72
      );
    },
    [spawnVfx]
  );

  const runEnemyTurn = useCallback(async () => {
    if (enemyTurnRunningRef.current) return;
    enemyTurnRunningRef.current = true;
    setBusyAction(true);
    setActionMode('select');
    setSelectedSkillId(null);
    setUndoMoveSnapshot(null);
    setInspectedUnitId(null);
    setShowInventoryModal(false);

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, scaleEnemyDelay(ms, enemySpeed)));

    setActiveFaction('enemy');
    showBanner('FASE DOS INIMIGOS', 1100);

    const tick = applyCh4TurnStartTick(unitsRef.current, 'enemy');
    setUnits(tick.nextUnits);
    unitsRef.current = tick.nextUnits;
    await sleep(600);

    const order = unitsRef.current
      .filter((u) => u.faction === 'enemy' && u.hp > 0)
      .sort((a, b) => b.spd - a.spd);

    const difficulty = loadSavedSettings().difficulty ?? 'normal';
    const enemyDamageMultiplier = getDifficultyDamageMultiplier(difficulty);
    const targetFocusCounts: Record<string, number> = {};

    for (const enemySnap of order) {
      const liveEnemy = unitsRef.current.find((u) => u.id === enemySnap.id && u.hp > 0);
      if (!liveEnemy) continue;
      if (liveEnemy.stunned) {
        const w = tileToWorld(liveEnemy.x, liveEnemy.y);
        pushPopup(w.x, w.y - 54, 'ATORDOADO!', '#FDE047', 20);
        await sleep(500);
        continue;
      }

      const decision = chooseEnemyAction(liveEnemy, unitsRef.current, MAP, {
        difficulty,
        targetFocusCounts,
        turnNumber,
      });
      if (decision.moveTo.x !== liveEnemy.x || decision.moveTo.y !== liveEnemy.y) {
        const movedUnits = unitsRef.current.map((u) =>
          u.id === liveEnemy.id
            ? {
                ...u,
                x: decision.moveTo.x,
                y: decision.moveTo.y,
                direction: decision.moveTo.x < u.x ? ('left' as const) : ('right' as const),
                hasMoved: true,
              }
            : u
        );
        setUnits(movedUnits);
        unitsRef.current = movedUnits;
        unitPoseOverrideRef.current.set(liveEnemy.id, { pose: 1, until: performance.now() + 340 });
        await sleep(420);
      }

      const actingEnemy = unitsRef.current.find((u) => u.id === liveEnemy.id && u.hp > 0);
      if (!actingEnemy) continue;

      if (decision.action === 'wait') {
        await sleep(300);
        continue;
      }

      const target = decision.targetId
        ? unitsRef.current.find((u) => u.id === decision.targetId && u.hp > 0)
        : null;

      if (decision.action === 'skill' && decision.skill) {
        const sk = decision.skill;
        const aim = target ?? actingEnemy;
        if (sk.type !== 'heal') {
          recordEnemyTargetFocus(targetFocusCounts, decision.targetId);
        }
        showBanner(`${actingEnemy.name}: ${sk.name}!`, 1050);
        runSkillVfx(actingEnemy, aim.x, aim.y, sk);
        await sleep(360);

        let res;
        if (sk.type === 'heal') {
          res = resolveHealAction(unitsRef.current, actingEnemy, aim, sk, MAP);
        } else if (sk.type === 'aoe') {
          res = resolveAoeStrike(
            unitsRef.current,
            actingEnemy,
            { x: aim.x, y: aim.y },
            sk,
            MAP,
            '#C084FC',
            Math.random,
            { disableRewards: true, enemyDamageMultiplier }
          );
        } else {
          res = resolveSingleTargetStrike(
            unitsRef.current,
            actingEnemy,
            aim,
            'skill',
            MAP,
            sk,
            Math.random,
            { disableRewards: true, enemyDamageMultiplier }
          );
        }
        const status = applyCombatResult(res.nextUnits, res.popups, res.bursts, res.shakeTrauma);
        if (status !== 'ongoing') {
          enemyTurnRunningRef.current = false;
          setBusyAction(false);
          return;
        }
        await sleep(620);
      } else if (decision.action === 'melee' && target) {
        recordEnemyTargetFocus(targetFocusCounts, target.id);
        runSkillVfx(actingEnemy, target.x, target.y, null);
        await sleep(280);
        const res = resolveSingleTargetStrike(
          unitsRef.current,
          actingEnemy,
          target,
          'melee',
          MAP,
          undefined,
          Math.random,
          { disableRewards: true, enemyDamageMultiplier }
        );
        const status = applyCombatResult(res.nextUnits, res.popups, res.bursts, res.shakeTrauma);
        if (status !== 'ongoing') {
          enemyTurnRunningRef.current = false;
          setBusyAction(false);
          return;
        }
        await sleep(520);
      }
    }

    const nextTurnNum = turnNumber + 1;
    const allyTick = applyCh4TurnStartTick(unitsRef.current, 'ally');
    setUnits(allyTick.nextUnits);
    unitsRef.current = allyTick.nextUnits;
    for (const ev of allyTick.regenEvents) {
      const w = tileToWorld(ev.x, ev.y);
      pushPopup(w.x, w.y - 54, `+${ev.amount} HP`, '#4ADE80', 20);
    }
    const firstAlly = allyTick.nextUnits.find((u) => u.faction === 'ally' && u.hp > 0);
    const nextSelectedId = firstAlly?.id ?? null;
    setSelectedUnitId(nextSelectedId);
    setTurnNumber(nextTurnNum);
    setActiveFaction('ally');
    setActionMode('select');
    setSelectedSkillId(null);
    setPendingAction(null);
    setUndoMoveSnapshot(null);
    setBusyAction(false);
    enemyTurnRunningRef.current = false;
    persistBattleSnapshot({
      units: allyTick.nextUnits,
      turnNumber: nextTurnNum,
      selectedUnitId: nextSelectedId,
    });
    showBanner(`TURNO ${nextTurnNum} — +10 MP!`, 1300);
  }, [applyCombatResult, enemySpeed, persistBattleSnapshot, pushPopup, runSkillVfx, showBanner, turnNumber]);

  const handleEndPlayerTurn = useCallback(() => {
    if (stage !== 'battle' || activeFaction !== 'ally' || busyAction || defeatOverlay) return;
    synthAudio.playSfx('select');
    setPendingAction(null);
    void runEnemyTurn();
  }, [stage, activeFaction, busyAction, defeatOverlay, runEnemyTurn]);

  useEffect(() => {
    if (stage !== 'battle' || busyAction || defeatOverlay || pendingAction || showPauseModal) return;
    if (!shouldAutoEndPlayerTurn(units, activeFaction === 'ally' ? 'player' : 'enemy', loadSavedSettings().autoEndTurn !== false)) {
      return;
    }
    const timer = window.setTimeout(() => {
      void runEnemyTurn();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [activeFaction, busyAction, defeatOverlay, pendingAction, runEnemyTurn, showPauseModal, stage, units]);

  const handleSelectMode = useCallback(
    (mode: ActionMode, skill?: Skill) => {
      synthAudio.playSfx('select');
      setPendingAction(null);
      setInspectedUnitId(null);
      if (mode === 'select') {
        setActionMode('select');
        setSelectedSkillId(null);
        return;
      }
      if (mode === actionMode && (!skill || skill.id === selectedSkillId)) {
        setActionMode('select');
        setSelectedSkillId(null);
        return;
      }
      setActionMode(mode);
      setSelectedSkillId(skill?.id ?? null);
    },
    [actionMode, selectedSkillId]
  );

  const handleUndoMove = useCallback(() => {
    if (busyAction || !canUndoSelectedUnitMove(undoMoveSnapshot, selectedUnit, activeFaction === 'ally' ? 'player' : 'enemy')) {
      return;
    }
    if (!undoMoveSnapshot) return;
    synthAudio.playSfx('select');
    const restored = applyUndoMove(unitsRef.current, undoMoveSnapshot);
    setUnits(restored);
    unitsRef.current = restored;
    setUndoMoveSnapshot(null);
    setPendingAction(null);
    setActionMode('select');
    setSelectedSkillId(null);
    persistBattleSnapshot({ units: restored });
  }, [activeFaction, busyAction, persistBattleSnapshot, selectedUnit, undoMoveSnapshot]);

  const handleWaitUnit = useCallback(() => {
    if (!selectedUnit || selectedUnit.faction !== 'ally' || activeFaction !== 'ally' || busyAction) {
      return;
    }
    synthAudio.playSfx('select');
    const updated = unitsRef.current.map((u) =>
      u.id === selectedUnit.id ? { ...u, hasMoved: true, hasActed: true } : u
    );
    setUnits(updated);
    unitsRef.current = updated;
    setUndoMoveSnapshot(null);
    setPendingAction(null);
    setActionMode('select');
    setSelectedSkillId(null);
    const nextReady = updated.find(
      (u) => u.faction === 'ally' && u.hp > 0 && (!u.hasActed || !u.hasMoved)
    );
    const nextSelected = nextReady?.id ?? selectedUnit.id;
    if (nextReady) setSelectedUnitId(nextReady.id);
    persistBattleSnapshot({ units: updated, selectedUnitId: nextSelected });
  }, [activeFaction, busyAction, persistBattleSnapshot, selectedUnit]);

  const handleUseItemOnAlly = useCallback(
    (itemId: string, allyId: string) => {
      const item = inventory.find((it) => it.id === itemId && it.quantity > 0);
      const target = unitsRef.current.find((u) => u.id === allyId && u.hp > 0);
      if (!item || !target || !selectedUnit || selectedUnit.hasActed) return;
      if (!isAllyInBattleItemRange(selectedUnit, target)) {
        showBanner('Use na própria unidade ou aliada adjacente!', 1600);
        return;
      }
      synthAudio.playSfx('heal');
      const result = applyItemToUnit(target, item);
      const nextUnits = unitsRef.current.map((u) => {
        if (u.id === target.id && u.id === selectedUnit.id) {
          return { ...result.unit, hasActed: true };
        }
        if (u.id === target.id) return result.unit;
        if (u.id === selectedUnit.id) return { ...u, hasActed: true };
        return u;
      });
      setUnits(nextUnits);
      unitsRef.current = nextUnits;
      onConsumeInventoryItem(itemId);
      const w = tileToWorld(target.x, target.y);
      const healLabel = formatActualHealText(result.healedHp, result.healedMp);
      if (healLabel) {
        pushPopup(w.x, w.y - 54, healLabel, popupKindColor('heal'), 22);
      }
      spawnBurst(w.x, w.y - 18, '#4ADE80', 18);
      setUndoMoveSnapshot(null);
      setPendingAction(null);
      setActionMode('select');
      setSelectedSkillId(null);
      persistBattleSnapshot({ units: nextUnits });
    },
    [inventory, onConsumeInventoryItem, persistBattleSnapshot, pushPopup, selectedUnit, spawnBurst]
  );

  const executePendingAction = useCallback(
    async (pending: PendingCombatAction) => {
      const attacker = unitsRef.current.find((u) => u.id === pending.attackerId && u.hp > 0);
      if (!attacker) return;
      const targetTile =
        pending.targetTileOverride ??
        (() => {
          const t = unitsRef.current.find((u) => u.id === pending.targetId && u.hp > 0);
          return t ? { x: t.x, y: t.y } : null;
        })();
      if (!targetTile) return;
      const occupant = unitsRef.current.find((u) => u.id === pending.targetId && u.hp > 0);

      if (pending.kind === 'melee') {
        if (!occupant || occupant.faction !== 'enemy') return;
        setBusyAction(true);
        setUndoMoveSnapshot(null);
        runSkillVfx(attacker, occupant.x, occupant.y, null);
        await new Promise((r) => window.setTimeout(r, 240));
        const res = resolveSingleTargetStrike(
          unitsRef.current,
          attacker,
          occupant,
          'melee',
          MAP,
          undefined,
          Math.random,
          { disableRewards: true }
        );
        applyCombatResult(res.nextUnits, res.popups, res.bursts, res.shakeTrauma);
        setActionMode('select');
        setSelectedSkillId(null);
        setBusyAction(false);
        return;
      }

      const sk = pending.skill;
      if (!sk || sk.mpCost > attacker.mp) return;
      if (sk.type === 'heal') {
        if (!occupant || occupant.faction !== 'ally') return;
        setBusyAction(true);
        setUndoMoveSnapshot(null);
        showBanner(`${attacker.name}: ${sk.name}!`, 1050);
        runSkillVfx(attacker, occupant.x, occupant.y, sk);
        await new Promise((r) => window.setTimeout(r, 340));
        const res = resolveHealAction(unitsRef.current, attacker, occupant, sk, MAP);
        applyCombatResult(res.nextUnits, res.popups, res.bursts, res.shakeTrauma);
        setActionMode('select');
        setSelectedSkillId(null);
        setBusyAction(false);
        return;
      }
      if (sk.type === 'aoe') {
        setBusyAction(true);
        setUndoMoveSnapshot(null);
        showBanner(`${attacker.name}: ${sk.name}!`, 1250);
        runSkillVfx(attacker, targetTile.x, targetTile.y, sk);
        await new Promise((r) => window.setTimeout(r, 420));
        const res = resolveAoeStrike(
          unitsRef.current,
          attacker,
          targetTile,
          sk,
          MAP,
          sk.id.includes('bloom')
            ? '#FB923C'
            : sk.id.includes('flora')
            ? '#86EFAC'
            : '#FDE047',
          Math.random,
          { disableRewards: true }
        );
        applyCombatResult(res.nextUnits, res.popups, res.bursts, res.shakeTrauma);
        setActionMode('select');
        setSelectedSkillId(null);
        setBusyAction(false);
        return;
      }
      if (!occupant || occupant.faction !== 'enemy') return;
      setBusyAction(true);
      setUndoMoveSnapshot(null);
      showBanner(`${attacker.name}: ${sk.name}!`, 1250);
      runSkillVfx(attacker, occupant.x, occupant.y, sk);
      await new Promise((r) => window.setTimeout(r, 420));
      const res = resolveSingleTargetStrike(
        unitsRef.current,
        attacker,
        occupant,
        'skill',
        MAP,
        sk,
        Math.random,
        { disableRewards: true }
      );
      applyCombatResult(res.nextUnits, res.popups, res.bursts, res.shakeTrauma);
      setActionMode('select');
      setSelectedSkillId(null);
      setBusyAction(false);
    },
    [applyCombatResult, runSkillVfx, showBanner]
  );

  const handleConfirmForecast = useCallback(() => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    void executePendingAction(action);
  }, [executePendingAction, pendingAction]);

  const queuePlayerActionPreview = useCallback(
    (attacker: Unit, targetTile: GridPoint) => {
      const occupant = unitsRef.current.find(
        (u) => u.hp > 0 && u.x === targetTile.x && u.y === targetTile.y
      );
      if (actionMode === 'melee') {
        if (!occupant || occupant.faction !== 'enemy') return;
        const nextPending: PendingCombatAction = {
          attackerId: attacker.id,
          targetId: occupant.id,
          kind: 'melee',
        };
        if (buildCombatForecast(nextPending, unitsRef.current, MAP)) {
          synthAudio.playSfx('select');
          setPendingAction(nextPending);
        }
        return;
      }
      if (actionMode === 'skill' && selectedSkill) {
        if (selectedSkill.mpCost > attacker.mp) return;
        if (selectedSkill.type === 'heal') {
          if (!occupant || occupant.faction !== 'ally') return;
          const nextPending: PendingCombatAction = {
            attackerId: attacker.id,
            targetId: occupant.id,
            kind: 'skill',
            skill: selectedSkill,
          };
          if (buildCombatForecast(nextPending, unitsRef.current, MAP)) {
            synthAudio.playSfx('select');
            setPendingAction(nextPending);
          }
          return;
        }
        if (selectedSkill.type === 'aoe') {
          const nextPending: PendingCombatAction = {
            attackerId: attacker.id,
            targetId: occupant?.id ?? attacker.id,
            kind: 'skill',
            skill: selectedSkill,
            targetTileOverride: targetTile,
          };
          if (buildCombatForecast(nextPending, unitsRef.current, MAP)) {
            synthAudio.playSfx('select');
            setPendingAction(nextPending);
          }
          return;
        }
        if (!occupant || occupant.faction !== 'enemy') return;
        const nextPending: PendingCombatAction = {
          attackerId: attacker.id,
          targetId: occupant.id,
          kind: 'skill',
          skill: selectedSkill,
        };
        if (buildCombatForecast(nextPending, unitsRef.current, MAP)) {
          synthAudio.playSfx('select');
          setPendingAction(nextPending);
        }
      }
    },
    [actionMode, selectedSkill]
  );

  const getLogicalPointer = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((ev.clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  };

  const handleCanvasMove = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    if (stage !== 'battle') return;
    const p = getLogicalPointer(ev);
    setHoveredTile(worldToTile(p.x, p.y));
  };

  const handleCanvasLeave = () => {
    setHoveredTile(null);
  };

  const handleCanvasContextMenu = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    if (stage !== 'battle') return;
    ev.preventDefault();
    if (pendingAction) {
      synthAudio.playSfx('select');
      setPendingAction(null);
    } else if (inspectedUnitId) {
      synthAudio.playSfx('select');
      setInspectedUnitId(null);
    } else if (actionMode !== 'select') {
      synthAudio.playSfx('select');
      setActionMode('select');
      setSelectedSkillId(null);
    }
  };

  const handleCanvasClick = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    if (currentDialogue) {
      advanceDialogue();
      return;
    }
    if (
      stage !== 'battle' ||
      transformQueue ||
      busyAction ||
      defeatOverlay ||
      showInventoryModal ||
      showPauseModal
    ) {
      return;
    }
    // Clicking elsewhere closes Combat Forecast cleanly (same as Juuban rooftop)
    if (pendingAction) {
      setPendingAction(null);
    }
    const p = getLogicalPointer(ev);
    const tile = worldToTile(p.x, p.y);
    if (!tile) return;

    const clickedUnit = unitsRef.current.find((u) => u.hp > 0 && u.x === tile.x && u.y === tile.y);

    // 0. Inspect mode -> open compact card and auto-return to 'select' (same as Juuban rooftop)
    if (actionMode === 'inspect') {
      if (clickedUnit) {
        synthAudio.playSfx('select');
        setInspectedUnitId(clickedUnit.id);
        setActionMode('select');
      }
      return;
    }

    if (activeFaction !== 'ally') return;

    // 1. Explicit Melee / Skill targeting mode -> open Combat Forecast
    if ((actionMode === 'melee' || actionMode === 'skill') && selectedUnit) {
      const inRange = rangeTiles.some((t) => t.x === tile.x && t.y === tile.y);
      if (inRange) {
        queuePlayerActionPreview(selectedUnit, tile);
        return;
      }
    }

    // 2. Clicking a unit directly (select ally, attack adjacent enemy, or inspect enemy)
    if (clickedUnit) {
      if (clickedUnit.faction === 'ally') {
        synthAudio.playSfx('select');
        if (undoMoveSnapshot && undoMoveSnapshot.unitId !== clickedUnit.id) {
          setUndoMoveSnapshot(null);
        }
        setSelectedUnitId(clickedUnit.id);
        setInspectedUnitId(null);
        setActionMode('select');
        setSelectedSkillId(null);
        return;
      }
      // Adjacent enemy with ready ally selected -> open melee Combat Forecast immediately
      if (
        selectedUnit &&
        selectedUnit.faction === 'ally' &&
        !selectedUnit.hasActed &&
        Math.abs(selectedUnit.x - clickedUnit.x) +
          Math.abs(selectedUnit.y - clickedUnit.y) ===
          1
      ) {
        queuePlayerActionPreview(selectedUnit, tile);
        return;
      }
      // Non-adjacent enemy -> inspect enemy stats/skills (same as Juuban rooftop)
      synthAudio.playSfx('select');
      setInspectedUnitId(clickedUnit.id);
      setActionMode('select');
      setSelectedSkillId(null);
      return;
    }

    // 3. Direct move to any blue reachable tile (works in both 'select' and 'move' modes, before OR after acting!)
    if (
      selectedUnit &&
      selectedUnit.faction === 'ally' &&
      !selectedUnit.hasMoved &&
      (actionMode === 'move' || actionMode === 'select') &&
      reachableTiles.some((t) => t.x === tile.x && t.y === tile.y)
    ) {
      synthAudio.playSfx('move');
      setUndoMoveSnapshot({
        unitId: selectedUnit.id,
        fromX: selectedUnit.x,
        fromY: selectedUnit.y,
        fromDirection: selectedUnit.direction,
      });
      const moved = unitsRef.current.map((u) =>
        u.id === selectedUnit.id
          ? {
              ...u,
              x: tile.x,
              y: tile.y,
              direction:
                tile.x < u.x ? ('left' as const) : tile.x > u.x ? ('right' as const) : u.direction,
              hasMoved: true,
            }
          : u
      );
      setUnits(moved);
      unitsRef.current = moved;
      unitPoseOverrideRef.current.set(selectedUnit.id, { pose: 1, until: performance.now() + 260 });
      setActionMode('select');
      persistBattleSnapshot({ units: moved });
    }
  };

  // Main Animation & Render Loop
  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const tSec = ts / 1000;
      const sa = sceneAnimRef.current;

      // Update cutscene animations across all 5 acts
      if (stage === 'act2_portal' || stage === 'act3_possession') {
        const targetPortalScale = stage === 'act2_portal' ? 1 : 0.72;
        sa.portalScale += (targetPortalScale - sa.portalScale) * Math.min(1, dt * 4.5);
        sa.bloomX += (CH4_ACT1_COORDS.bloomWinxStart.x - sa.bloomX) * Math.min(1, dt * 4.0);
        sa.floraX += (CH4_ACT1_COORDS.floraWinxStart.x - sa.floraX) * Math.min(1, dt * 3.6);
        if (sa.knutAlpha > 0) {
          sa.knutX += (CH4_ACT1_COORDS.knutPortalStart.x - sa.knutX) * Math.min(1, dt * 3.4);
        }
      }
      if (stage === 'act3_possession') {
        if (sa.mayumiAlpha > 0 && !sa.mayumiPossessed) {
          sa.mayumiX += (CH4_ACT1_COORDS.mayumiCenter.x - sa.mayumiX) * Math.min(1, dt * 3.0);
        }
        if (sa.evilSeedActive) {
          sa.evilSeedT = Math.min(1, sa.evilSeedT + dt * 2.2);
          sa.evilSeedX =
            CH4_ACT1_COORDS.mayumiCenter.x + (1 - sa.evilSeedT) * 210;
          sa.evilSeedY =
            CH4_ACT1_COORDS.mayumiCenter.y - 52 - (1 - sa.evilSeedT) * 180;
        }
      }
      if (stage === 'act5_rescue' || stage === 'complete') {
        if (sa.evilSeedActive) {
          sa.evilSeedT = Math.min(1, sa.evilSeedT + dt * 0.55);
          sa.evilSeedX = 816 - sa.evilSeedT * 36;
          sa.evilSeedY = 330 - sa.evilSeedT * 115;
        }
        if (sa.redRoseActive) {
          sa.redRoseT = Math.min(1, sa.redRoseT + dt * 1.65);
          if (sa.redRoseT > 0.92 && sa.evilSeedActive) {
            sa.evilSeedActive = false;
            sa.redRoseActive = false;
            setGoldFlash(0.85);
            spawnBurst(sa.evilSeedX, sa.evilSeedY, '#FEF08A', 30);
            spawnBurst(sa.evilSeedX, sa.evilSeedY, '#FB7185', 22);
          }
        }
        if (sa.tuxedoCarryingExit) {
          sa.tuxedoX -= dt * 210;
          if (sa.tuxedoX < 90) {
            sa.tuxedoAlpha = Math.max(0, sa.tuxedoAlpha - dt * 2.2);
          }
        }
        if (sa.tecnaAlpha > 0) {
          sa.tecnaY += (CH4_ACT1_COORDS.tecnaLand.y - sa.tecnaY) * Math.min(1, dt * 3.8);
        }
      }

      // Flash & quadratic trauma shake decay (honors reducedMotion setting)
      if (purpleFlash > 0) setPurpleFlash((prev) => Math.max(0, prev - dt * 1.9));
      if (goldFlash > 0) setGoldFlash((prev) => Math.max(0, prev - dt * 1.7));
      const reducedMotion = Boolean(loadSavedSettings().reducedMotion);
      if (shakeRef.current > 0) {
        combatJuiceRef.current.trauma = Math.max(combatJuiceRef.current.trauma, shakeRef.current);
        shakeRef.current = 0;
      }
      const { shakeX, shakeY } = stepCombatJuice(combatJuiceRef.current, dt, reducedMotion, 11);

      // Update particles, VFX & popups
      particlesRef.current = particlesRef.current.filter((p) => {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        return p.age < p.life;
      });
      vfxRef.current = vfxRef.current.filter((v) => {
        v.age += dt;
        return v.age < v.duration;
      });
      popupsRef.current = popupsRef.current.filter((p) => {
        p.age += dt;
        return p.age < p.duration;
      });

      // Smooth unit interpolation
      for (const u of unitsRef.current) {
        u.renderX += (u.x - u.renderX) * Math.min(1, dt * 11);
        u.renderY += (u.y - u.renderY) * Math.min(1, dt * 11);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.save();
        if (shakeX !== 0 || shakeY !== 0) {
          ctx.translate(shakeX, shakeY);
        }

        // 1. Nocturnal Tokyo Rooftop Backdrop
        ctx.fillStyle = '#070B1E';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        if (bgImgRef.current) {
          ctx.save();
          ctx.globalAlpha = 0.64;
          ctx.drawImage(bgImgRef.current, 0, 0, LOGICAL_W, LOGICAL_H);
          ctx.restore();
        }
        const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        skyGrad.addColorStop(0, 'rgba(6, 10, 34, 0.88)');
        skyGrad.addColorStop(0.32, 'rgba(18, 22, 62, 0.72)');
        skyGrad.addColorStop(0.55, 'rgba(20, 18, 52, 0.52)');
        skyGrad.addColorStop(1, 'rgba(8, 10, 26, 0.78)');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Full / Crescent Moon + halo
        ctx.save();
        const moonGrad = ctx.createRadialGradient(184, 92, 12, 184, 92, 130);
        moonGrad.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
        moonGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(184, 92, 130, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(184, 92, 36, 0, Math.PI * 2);
        ctx.fill();
        if (stage !== 'act5_rescue') {
          ctx.fillStyle = '#0D1333';
          ctx.beginPath();
          ctx.arc(198, 84, 30, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Twinkling stars
        for (const st of STARS) {
          const a = 0.45 + Math.sin(tSec * 2.4 + st.phase) * 0.4;
          ctx.fillStyle = `rgba(254, 249, 195, ${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // (Removed triangular Tokyo Tower silhouette to keep nocturnal rooftop sky clean during battle)

        // Read pre-cached processed sprite sheets (zero lookup/allocation overhead inside rAF)
        const {
          sailorVBattle,
          sailorVExplore,
          artemisFrames,
          mayumiFrames,
          bloomWinx,
          floraWinx,
          morgaBattle,
          knutBattle,
          specterBattle,
          villainsExplore,
          tuxedoCutscene,
          tecnaCutscene,
          ch4VfxSheets,
        } = ch4SheetsRef.current;

        // ====== ACTS 1, 2 & 3 (AUTOMATIC CINEMATIC INTRO) ======
        if (stage === 'act1_watch' || stage === 'act2_portal' || stage === 'act3_possession') {
          if (sa.portalAlpha > 0.02) {
            drawDimensionalPortal(
              ctx,
              CH4_ACT1_COORDS.portalCenter.x,
              CH4_ACT1_COORDS.portalCenter.y,
              sa.portalScale,
              sa.portalAlpha,
              tSec
            );
          }

          const drawList: Array<{ y: number; draw: () => void }> = [];

          // Sailor V already watching Tokyo from Act 1
          drawList.push({
            y: CH4_ACT1_COORDS.sailorVWatch.y,
            draw: () =>
              drawSpriteCentered(
                ctx,
                stage === 'act1_watch'
                  ? sailorVExplore?.[3] ?? sailorVBattle?.[0]
                  : sailorVBattle?.[3] ?? sailorVBattle?.[0],
                CH4_ACT1_COORDS.sailorVWatch.x,
                CH4_ACT1_COORDS.sailorVWatch.y,
                90 * EXPLORATION_CHARACTER_SCALE,
                { bobY: Math.sin(tSec * 2.8) * 2.2 }
              ),
          });

          // Artemis beside Sailor V (white fur preserved!)
          drawList.push({
            y: CH4_ACT1_COORDS.artemisWatch.y,
            draw: () =>
              drawSpriteCentered(
                ctx,
                artemisFrames?.[stage === 'act3_possession' ? 3 : 0],
                CH4_ACT1_COORDS.artemisWatch.x,
                CH4_ACT1_COORDS.artemisWatch.y,
                50 * EXPLORATION_CHARACTER_SCALE,
                { bobY: Math.sin(tSec * 3.6 + 0.5) * 1.8 }
              ),
          });

          // Bloom & Flora already transformed in Magic Winx (emerge from portal in Act 2!)
          if (sa.winxAlpha > 0.02) {
            drawList.push({
              y: CH4_ACT1_COORDS.bloomWinxStart.y,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  bloomWinx?.[0],
                  sa.bloomX,
                  CH4_ACT1_COORDS.bloomWinxStart.y,
                  88 * EXPLORATION_CHARACTER_SCALE,
                  { alpha: sa.winxAlpha, bobY: Math.sin(tSec * 3.4) * 3 }
                ),
            });
            drawList.push({
              y: CH4_ACT1_COORDS.floraWinxStart.y,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  floraWinx?.[0],
                  sa.floraX,
                  CH4_ACT1_COORDS.floraWinxStart.y,
                  86 * EXPLORATION_CHARACTER_SCALE,
                  { alpha: sa.winxAlpha, bobY: Math.sin(tSec * 3.1 + 1.1) * 3 }
                ),
            });
          }

          // Knut chasing Bloom & Flora out of the portal
          if (sa.knutAlpha > 0.02) {
            drawList.push({
              y: CH4_ACT1_COORDS.knutPortalStart.y,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  villainsExplore?.[2] ?? knutBattle?.[0],
                  sa.knutX,
                  CH4_ACT1_COORDS.knutPortalStart.y,
                  98 * EXPLORATION_CHARACTER_SCALE,
                  { alpha: sa.knutAlpha, bobY: Math.sin(tSec * 4.2) * 2.4 }
                ),
            });
          }

          // Mayumi Osaka disoriented [0] → struck in chest by Evil Seed [1]
          if (sa.mayumiAlpha > 0.02 && mayumiFrames) {
            drawList.push({
              y: CH4_ACT1_COORDS.mayumiCenter.y,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  sa.mayumiPossessed ? mayumiFrames[1] : mayumiFrames[0],
                  sa.mayumiX,
                  CH4_ACT1_COORDS.mayumiCenter.y,
                  94 * EXPLORATION_CHARACTER_SCALE,
                  {
                    alpha: sa.mayumiAlpha,
                    bobY: sa.mayumiPossessed ? Math.sin(tSec * 28) * 2.5 : Math.sin(tSec * 2.5) * 2,
                  }
                ),
            });
          }

          // Morga transformation
          if (sa.morgaVisible && sa.morgaAlpha > 0.02) {
            drawList.push({
              y: CH4_ACT1_COORDS.mayumiCenter.y,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  villainsExplore?.[0] ?? morgaBattle?.[0],
                  CH4_ACT1_COORDS.mayumiCenter.x,
                  CH4_ACT1_COORDS.mayumiCenter.y,
                  96 * EXPLORATION_CHARACTER_SCALE,
                  { alpha: sa.morgaAlpha, bobY: Math.sin(tSec * 2.8) * 3 }
                ),
            });
          }

          // 2 Dark Specters joining Morga & Knut
          if (sa.spectersAlpha > 0.02) {
            drawList.push({
              y: 344,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  specterBattle?.[0],
                  740,
                  344,
                  76 * EXPLORATION_CHARACTER_SCALE,
                  { alpha: sa.spectersAlpha, bobY: Math.sin(tSec * 3.5) * 4 }
                ),
            });
            drawList.push({
              y: 472,
              draw: () =>
                drawSpriteCentered(
                  ctx,
                  specterBattle?.[0],
                  768,
                  472,
                  76 * EXPLORATION_CHARACTER_SCALE,
                  { alpha: sa.spectersAlpha, bobY: Math.sin(tSec * 3.5 + 1.4) * 4 }
                ),
            });
          }

          drawList.sort((a, b) => a.y - b.y);
          for (const item of drawList) item.draw();

          // Flying Evil Seed striking Mayumi's chest
          if (sa.evilSeedActive) {
            drawEvilSeed(ctx, sa.evilSeedX, sa.evilSeedY, 15, tSec, 1);
          }
        }

        // ====== ACT 4: TACTICAL BATTLE (10×6 · IDENTICAL TO JUUBAN SCHOOL ROOFTOP) ======
        if (stage === 'battle') {
          const pulseAlpha = 0.08 * Math.sin(ts * 0.005);

          // 1. Shared Juuban School rooftop 10x6 2.5D grid lines + golden frame
          drawSchoolStandardGridFrame(ctx, ROOFTOP_PROJ);

          // 2. Shared 2.5D pulsing tile overlays
          drawSchoolStandardTileOverlay(ctx, ROOFTOP_PROJ, {
            tiles: dangerZoneTiles,
            fill: `rgba(244, 63, 94, ${0.18 + pulseAlpha * 0.4})`,
            stroke: 'rgba(251, 113, 133, 0.55)',
          });
          drawSchoolStandardTileOverlay(ctx, ROOFTOP_PROJ, {
            tiles: reachableTiles,
            fill: `rgba(56, 189, 248, ${0.32 + pulseAlpha})`,
            stroke: 'rgba(125, 211, 252, 0.92)',
          });
          if (selectedSkill?.type === 'heal') {
            drawSchoolStandardTileOverlay(ctx, ROOFTOP_PROJ, {
              tiles: rangeTiles,
              fill: `rgba(16, 185, 129, ${0.36 + pulseAlpha})`,
              stroke: 'rgba(110, 231, 183, 0.95)',
            });
          } else {
            drawSchoolStandardTileOverlay(ctx, ROOFTOP_PROJ, {
              tiles: rangeTiles,
              fill:
                actionMode === 'skill'
                  ? `rgba(168, 85, 247, ${0.38 + pulseAlpha})`
                  : `rgba(239, 68, 68, ${0.38 + pulseAlpha})`,
              stroke:
                actionMode === 'skill'
                  ? 'rgba(253, 224, 71, 0.96)'
                  : 'rgba(252, 165, 165, 0.95)',
            });
          }
          drawSchoolStandardTileOverlay(ctx, ROOFTOP_PROJ, {
            tiles: aoePreviewTiles,
            fill: `rgba(245, 158, 11, ${0.48 + pulseAlpha})`,
            stroke: 'rgba(254, 240, 138, 0.98)',
          });

          // 3. Shared golden hover cursor
          drawSchoolStandardHoverCursor(ctx, ROOFTOP_PROJ, hoveredTile);

          // 4. Smooth visual interpolation toward logical tile (x, y) + depth-sorted unit drawing
          const visualMap = unitVisualPosRef.current;
          const lerpFactor = Math.min(1, dt * 11);
          for (const u of unitsRef.current) {
            const cur = visualMap.get(u.id);
            if (!cur) {
              visualMap.set(u.id, { x: u.x, y: u.y });
            } else {
              const dx = u.x - cur.x;
              const dy = u.y - cur.y;
              if (Math.hypot(dx, dy) < 0.015) {
                cur.x = u.x;
                cur.y = u.y;
              } else {
                cur.x += dx * lerpFactor;
                cur.y += dy * lerpFactor;
              }
            }
          }

          trackDefeatedUnits(defeatStartedAtRef.current, unitsRef.current, ts);
          const visibleUnits = unitsRef.current
            .filter((u) => isUnitVisibleDuringBattle(u, defeatStartedAtRef.current, ts))
            .sort((a, b) => {
              const ay = visualMap.get(a.id)?.y ?? a.y;
              const by = visualMap.get(b.id)?.y ?? b.y;
              return ay - by;
            });
          for (const u of visibleUnits) {
            const vp = visualMap.get(u.id) ?? { x: u.x, y: u.y };
            const world = tileToWorld(vp.x, vp.y);
            const localCell = getTileLocalSize(vp.y, ROOFTOP_PROJ);
            const depthScale = getGridDepthScale(vp.y, ROOFTOP_PROJ);
            const feetY = gridToWorld(vp.x + 0.5, vp.y + 0.8, ROOFTOP_PROJ).y;
            const ringY = gridToWorld(vp.x + 0.5, vp.y + 0.74, ROOFTOP_PROJ).y;
            const ringRx = Math.max(15, Math.min(localCell.width * 0.36, 36));
            const ringRy = Math.max(6.5, Math.min(localCell.height * 0.22, 13.5));
            const ringPulse = 0.5 + 0.5 * Math.sin(ts * 0.006);

            const sheetKey = resolveCh4Scene1UnitSheetKey(u.templateId);
            const sheet =
              sheetKey === 'sailor_v'
                ? sailorVBattle
                : sheetKey === 'bloom_winx'
                ? bloomWinx
                : sheetKey === 'flora_winx'
                ? floraWinx
                : sheetKey === 'morga'
                ? morgaBattle
                : sheetKey === 'knut'
                ? knutBattle
                : sheetKey === 'dark_specter'
                ? specterBattle
                : null;

            let frameIdx = 0;
            const ov = unitPoseOverrideRef.current.get(u.id);
            if (u.hp <= 0) {
              frameIdx = u.templateId === 'dark_specter' ? 3 : 8;
            } else if (ov && ov.until > ts) {
              frameIdx = u.templateId === 'dark_specter' ? 1 : ov.pose;
            }
            const frame = sheet?.[Math.min(frameIdx, sheet.length - 1)] ?? null;
            const baseH = u.templateId === 'knut' ? 80 : u.templateId === 'dark_specter' ? 62 : 74;
            const drawH = baseH * TACTICAL_BATTLE_CHARACTER_SCALE * depthScale;
            const isSelected = u.id === selectedUnitId && u.hp > 0;

            // 2.5D layered depth shadow identical to TacticalBattleCanvas
            const shadowRx = Math.min(localCell.width * 0.34, 22 * depthScale);
            const shadowRy = Math.min(localCell.height * 0.19, 8 * depthScale);
            drawUnitDepthShadow(ctx, 'escola_telhado_battle', world.x, feetY, shadowRx, shadowRy, false);

            // Diegetic faction/selection ring marking the exact clickable cell (identical to Juuban rooftop)
            if (u.hp > 0) {
              ctx.save();
              if (isSelected) {
                ctx.fillStyle = `rgba(250, 204, 21, ${(0.1 + ringPulse * 0.08).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(world.x, ringY, ringRx * 1.06, ringRy * 1.08, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(250, 204, 21, ${(0.45 + ringPulse * 0.22).toFixed(3)})`;
                ctx.lineWidth = 4.2;
                ctx.stroke();
                ctx.strokeStyle = '#FEF08A';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(world.x, ringY, ringRx, ringRy, 0, 0, Math.PI * 2);
                ctx.stroke();
              } else if (u.faction === 'ally') {
                const isReady = !u.hasActed || !u.hasMoved;
                if (isReady) {
                  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
                  ctx.beginPath();
                  ctx.ellipse(world.x, ringY, ringRx * 0.94, ringRy * 0.94, 0, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.strokeStyle = `rgba(56, 189, 248, ${(0.42 + ringPulse * 0.16).toFixed(3)})`;
                  ctx.lineWidth = 1.75;
                  ctx.stroke();
                } else {
                  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
                  ctx.lineWidth = 1.2;
                  ctx.beginPath();
                  ctx.ellipse(world.x, ringY, ringRx * 0.88, ringRy * 0.88, 0, 0, Math.PI * 2);
                  ctx.stroke();
                }
              } else {
                ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
                ctx.beginPath();
                ctx.ellipse(world.x, ringY, ringRx * 0.94, ringRy * 0.94, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = 'rgba(251, 113, 133, 0.38)';
                ctx.lineWidth = 1.45;
                ctx.stroke();
              }
              ctx.restore();
            }

            const drawAlpha =
              u.hp <= 0
                ? getDefeatDissolveAlpha(defeatStartedAtRef.current.get(u.id), ts)
                : u.hasActed && u.faction === 'ally'
                ? 0.72
                : 1;
            drawSpriteCentered(ctx, frame, world.x, feetY, drawH, {
              flipX: u.faction === 'enemy' && u.templateId !== 'dark_specter',
              alpha: drawAlpha,
              bobY: u.hp > 0 ? Math.sin(tSec * 3.1 + u.x) * 2.2 : 0,
            });

            if (u.hp > 0) {
              const bw = Math.round(62 * depthScale);
              const bh = 6;
              const bx = world.x - bw / 2;
              const by = Math.max(ROOFTOP_PROJ.topY - 26, feetY - drawH - 14);
              ctx.fillStyle = 'rgba(7, 11, 30, 0.88)';
              ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
              const pct = Math.max(0, Math.min(1, u.hp / u.maxHp));
              ctx.fillStyle = u.faction === 'ally' ? '#38BDF8' : '#FB7185';
              ctx.fillRect(bx, by, bw * pct, bh);
              if (u.barrierHp && u.barrierHp > 0) {
                ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
                ctx.fillRect(bx, by - 3, bw * Math.min(1, u.barrierHp / 30), 2);
              }
              if (u.statusEffects && u.statusEffects.length > 0) {
                const topSt = u.statusEffects[0];
                ctx.fillStyle = topSt.kind === 'buff' ? '#86EFAC' : '#FDE047';
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(statusShortLabel(topSt.id), world.x, by - 5);
              }
            }
          }
        }

        // ====== ACT 5: TUXEDO MASK, ROSE VS EVIL SEED, MAYUMI SAVED, TECNA + LUNA ======
        if (stage === 'act5_rescue' || stage === 'complete') {
          drawSpriteCentered(
            ctx,
            sailorVBattle?.[3] ?? sailorVBattle?.[0],
            356,
            456,
            88 * EXPLORATION_CHARACTER_SCALE,
            { bobY: Math.sin(tSec * 2.8) * 2 }
          );
          drawSpriteCentered(
            ctx,
            bloomWinx?.[0],
            246,
            476,
            86 * EXPLORATION_CHARACTER_SCALE,
            { bobY: Math.sin(tSec * 3.1 + 0.8) * 2.5 }
          );
          drawSpriteCentered(
            ctx,
            floraWinx?.[0],
            162,
            452,
            84 * EXPLORATION_CHARACTER_SCALE,
            { bobY: Math.sin(tSec * 2.9 + 1.4) * 2.5 }
          );
          drawSpriteCentered(
            ctx,
            artemisFrames?.[0],
            436,
            474,
            48 * EXPLORATION_CHARACTER_SCALE
          );

          if (sa.morgaVisible && sa.morgaAlpha > 0.02) {
            drawSpriteCentered(
              ctx,
              morgaBattle?.[8] ?? morgaBattle?.[0],
              CH4_ACT1_COORDS.mayumiCenter.x,
              426,
              88 * EXPLORATION_CHARACTER_SCALE,
              { alpha: sa.morgaAlpha }
            );
          }

          if (sa.mayumiSavedVisible && mayumiFrames) {
            drawSpriteCentered(
              ctx,
              mayumiFrames[0],
              CH4_ACT1_COORDS.mayumiCenter.x,
              442,
              86 * EXPLORATION_CHARACTER_SCALE,
              { rotation: -0.18, shadowRadius: 34 }
            );
          }

          // Tuxedo Mask (Top-Right frame [1] throwing rose!) carrying Mayumi safely off-screen
          if (sa.tuxedoAlpha > 0.02 && tuxedoCutscene) {
            drawSpriteCentered(
              ctx,
              tuxedoCutscene[1] ?? tuxedoCutscene[0],
              sa.tuxedoX,
              442,
              108 * EXPLORATION_CHARACTER_SCALE,
              { alpha: sa.tuxedoAlpha, bobY: Math.sin(tSec * 2.5) * 2 }
            );
            if (sa.tuxedoCarryingExit && mayumiFrames) {
              drawSpriteCentered(
                ctx,
                mayumiFrames[0],
                sa.tuxedoX + 26,
                424,
                72 * EXPLORATION_CHARACTER_SCALE,
                { alpha: sa.tuxedoAlpha, rotation: -0.38 }
              );
            }
          }

          // Flying Evil Seed escaping defeated Morga
          if (sa.evilSeedActive) {
            drawEvilSeed(ctx, sa.evilSeedX, sa.evilSeedY, 16, tSec, 1);
          }

          // Flying Red Rose destroying the Evil Seed!
          if (sa.redRoseActive) {
            const rx =
              sa.redRoseFromX + (sa.redRoseToX - sa.redRoseFromX) * sa.redRoseT;
            const ry =
              sa.redRoseFromY +
              (sa.redRoseToY - sa.redRoseFromY) * sa.redRoseT -
              Math.sin(sa.redRoseT * Math.PI) * 34;
            const ang = Math.atan2(
              sa.redRoseToY - sa.redRoseFromY,
              sa.redRoseToX - sa.redRoseFromX
            );
            drawFlyingRedRose(ctx, rx, ry, ang, tSec, 1);
          }

          // Tecna (Magic Winx) flying holding Luna [0,0]
          if (sa.tecnaAlpha > 0.02 && tecnaCutscene) {
            drawSpriteCentered(
              ctx,
              tecnaCutscene[0],
              CH4_ACT1_COORDS.tecnaLand.x,
              stage === 'complete' ? CH4_ACT1_COORDS.tecnaLand.y : sa.tecnaY,
              106 * EXPLORATION_CHARACTER_SCALE,
              { alpha: sa.tecnaAlpha, bobY: Math.sin(tSec * 3.4) * 5 }
            );
          }
        }

        // ====== VFX OVERLAY (3×2 Sequence when available, auto-fallback to existing sheets!) ======
        for (const v of vfxRef.current) {
          const p = Math.max(0, Math.min(0.9999, v.age / v.duration));
          const seq = v.seqKey ? CH4_VFX_SEQUENCES[v.seqKey] : null;
          const seqSheet = seq ? ch4VfxSheets[seq.sheetKey] : null;

          if (seq && seqSheet && seqSheet.length >= 6) {
            const dx = v.toX - v.fromX;
            const dy = v.toY - v.fromY;
            const dist = Math.hypot(dx, dy);
            const aimLeft = v.toX < v.fromX - 1;
            const tilt = aimLeft
              ? -Math.atan2(dy, Math.max(12, Math.abs(dx)))
              : Math.atan2(dy, Math.max(12, Math.abs(dx)));
            const clampedTilt = Math.max(-0.58, Math.min(0.58, tilt));

            for (const step of seq.steps) {
              if (p < step.startFrac || p > step.endFrac) continue;
              const localP = (p - step.startFrac) / Math.max(0.01, step.endFrac - step.startFrac);
              const frameCanvas = seqSheet[step.cellIndex];
              if (!frameCanvas) continue;
              const aspect = frameCanvas.width / Math.max(1, frameCanvas.height);

              let cx = v.toX;
              let cy = v.toY - 14;
              let drawW = TILE_SIZE * (step.scale ?? 2.2);
              let drawH = drawW / aspect;
              let rot = 0;

              if (step.anchor === 'caster') {
                cx = v.fromX;
                cy = v.fromY - 12;
                const popScale = 0.8 + Math.sin(localP * Math.PI) * 0.35;
                drawW *= popScale;
                drawH *= popScale;
              } else if (step.anchor === 'projectile') {
                cx = v.fromX + dx * localP;
                cy = v.fromY + dy * localP;
                rot = step.rotateToTarget ? clampedTilt : 0;
              } else if (step.anchor === 'beam') {
                cx = v.fromX + dx * 0.5;
                cy = v.fromY + dy * 0.5;
                drawW = Math.max(TILE_SIZE * (step.scale ?? 2.2), dist + TILE_SIZE * 0.45);
                drawH = Math.min(drawW / aspect, TILE_SIZE * 2.15);
                rot = step.rotateToTarget ? clampedTilt : 0;
              } else if (step.anchor === 'area' || step.anchor === 'target') {
                const popScale = 0.85 + Math.sin(Math.min(1, localP * 1.15) * Math.PI) * 0.28;
                drawW *= popScale;
                drawH *= popScale;
              }

              const alpha =
                localP < 0.14
                  ? localP / 0.14
                  : localP > 0.82
                  ? (1 - localP) / 0.18
                  : 1;

              ctx.save();
              ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.translate(cx, cy);
              if (rot) ctx.rotate(rot);
              if (aimLeft && (step.anchor === 'projectile' || step.anchor === 'beam')) {
                ctx.scale(-1, 1);
              }
              ctx.drawImage(frameCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
              ctx.restore();
            }
            continue;
          }

          // Fallback to existing registered VFX sprite sheets
          const spec = PROJECTILE_ASSETS[v.projectileId];
          if (!spec?.processedEffectUrl) continue;
          const processed = getProcessedEffectAssets(spec.id, {
            sheetUrl: spec.processedEffectUrl,
            frames: spec.frames,
            cellAligned: spec.cellAligned,
            cols: spec.cols,
            rows: spec.rows,
            chromaKey: spec.chromaKey,
            insetPx: spec.insetPx,
          });
          if (!processed || processed.frames.length === 0) continue;

          const frameIdx = Math.min(
            processed.frames.length - 1,
            Math.floor(p * processed.frames.length)
          );
          const effectFrame = processed.frames[frameIdx];
          const aspect = processed.width / Math.max(1, processed.height);
          const dx = v.toX - v.fromX;
          const dy = v.toY - v.fromY;
          const dist = Math.hypot(dx, dy);
          const aimLeft = v.toX < v.fromX - 1;
          const tilt = aimLeft
            ? -Math.atan2(dy, Math.max(12, Math.abs(dx)))
            : Math.atan2(dy, Math.max(12, Math.abs(dx)));
          const clampedTilt = Math.max(-0.58, Math.min(0.58, tilt));

          let cx = v.toX;
          let cy = v.toY - 12;
          let drawW = TILE_SIZE * 2.55;
          let drawH = drawW / aspect;
          let rot = 0;

          if (spec.renderMode === 'beam') {
            const tPos = Math.min(
              1,
              0.18 + (frameIdx / Math.max(1, processed.frames.length - 1)) * 0.82
            );
            cx =
              dist > TILE_SIZE * 1.3 && frameIdx >= 1 && frameIdx <= 3
                ? v.fromX + dx * 0.5
                : v.fromX + dx * tPos;
            cy =
              dist > TILE_SIZE * 1.3 && frameIdx >= 1 && frameIdx <= 3
                ? v.fromY + dy * 0.5
                : v.fromY + dy * tPos;
            drawW =
              frameIdx >= 1 && frameIdx <= 3
                ? Math.max(TILE_SIZE * 2.3, dist + TILE_SIZE * 0.55)
                : TILE_SIZE * 2.1;
            drawH = Math.min(drawW / aspect, TILE_SIZE * 2.25);
            rot = frameIdx >= 4 ? 0 : clampedTilt;
          } else if (spec.renderMode === 'orb') {
            cx = v.fromX + dx * p;
            cy = v.fromY + dy * p;
            drawW = TILE_SIZE * 2.2;
            drawH = drawW / aspect;
          } else {
            const isBig =
              spec.id.includes('suprem') ||
              spec.id.includes('eclipse') ||
              spec.id.includes('explosao') ||
              spec.id.includes('corrente') ||
              spec.id.includes('ciclone');
            drawW = TILE_SIZE * (isBig ? 2.95 : 2.35);
            drawH = drawW / aspect;
          }

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.translate(cx, cy);
          if (rot) ctx.rotate(rot);
          if (aimLeft && spec.renderMode !== 'area_impact') ctx.scale(-1, 1);
          ctx.drawImage(effectFrame, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
        }

        // Particles
        for (const pt of particlesRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating damage/heal/status popups
        for (const pp of popupsRef.current) {
          const prog = pp.age / pp.duration;
          ctx.save();
          ctx.globalAlpha = prog > 0.7 ? (1 - prog) / 0.3 : 1;
          ctx.font = `900 ${pp.size}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#070B1E';
          const py = pp.y - prog * 34;
          ctx.strokeText(pp.text, pp.x, py);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, pp.x, py);
          ctx.restore();
        }

        // Dark-purple possession flash (Act 3) & golden purifying flash (Act 5)
        if (purpleFlash > 0.01) {
          ctx.fillStyle = `rgba(126, 34, 206, ${(purpleFlash * 0.65).toFixed(2)})`;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        }
        if (goldFlash > 0.01) {
          ctx.fillStyle = `rgba(254, 240, 138, ${(goldFlash * 0.72).toFixed(2)})`;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        }

        ctx.restore();
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [
    stage,
    purpleFlash,
    goldFlash,
    dangerZoneTiles,
    reachableTiles,
    rangeTiles,
    aoePreviewTiles,
    hoveredTile,
    selectedUnitId,
    selectedSkill,
    actionMode,
    spawnBurst,
  ]);

  return (
    <div className="relative w-full h-full bg-[#070B1E] overflow-hidden select-none flex items-center justify-center">
      <div className="game-fullscreen-frame relative w-full max-w-[1280px] max-h-full aspect-video [container-type:size] overflow-hidden shadow-2xl border border-[#E5C97B]/30 bg-[#070B1E]">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          onMouseMove={handleCanvasMove}
          onMouseLeave={handleCanvasLeave}
          onContextMenu={handleCanvasContextMenu}
          onClick={handleCanvasClick}
          className="w-full h-full block cursor-pointer"
        />

        {/* Minimal top-right controls during cutscenes only (battle uses shared TacticalHud) */}
        {stage !== 'battle' && stage !== 'complete' && (
          <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenJournal([...units.map((u) => u.templateId), 'mayumi_osaka'])}
              className="h-8 px-2.5 flex items-center gap-1 bg-[#0B0F26]/88 hover:bg-[#17204A] border border-[#E5C97B]/45 text-amber-100 text-xs font-bold rounded-lg cursor-pointer transition whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>Diário</span>
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {bgmEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            <FullscreenToggleButton
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              iconClassName="w-4 h-4 text-amber-300 shrink-0"
            />
            <button
              type="button"
              onClick={() => setShowPauseModal(true)}
              aria-label="Pausar jogo"
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Pause className="w-4 h-4 text-amber-300" />
            </button>
          </div>
        )}

        {/* Standard Shared TacticalHud (exact same component as Chapters 1–3!) */}
        {stage === 'battle' && !defeatOverlay && (
          <TacticalHud
            turnNumber={turnNumber}
            phase={activeFaction === 'ally' ? 'player' : 'enemy'}
            selectedUnit={selectedUnit}
            actionMode={actionMode}
            activeSkillId={selectedSkillId}
            inventory={inventory}
            coins={coins}
            hoveredTerrain={
              hoveredTile ? MAP.terrain[hoveredTile.y]?.[hoveredTile.x] ?? null : null
            }
            bgmEnabled={bgmEnabled}
            canUndoMove={canUndoSelectedUnitMove(
              undoMoveSnapshot,
              selectedUnit,
              activeFaction === 'ally' ? 'player' : 'enemy'
            )}
            onUndoMove={handleUndoMove}
            enemySpeed={enemySpeed}
            onToggleEnemySpeed={() => {
              synthAudio.playSfx('select');
              setEnemySpeed((s) => {
                const next = s === 1 ? 2 : 1;
                persistBattleSnapshot({ enemySpeed: next });
                return next;
              });
            }}
            showDangerZone={showDangerZone}
            onToggleDangerZone={() => {
              synthAudio.playSfx('select');
              setShowDangerZone((v) => {
                const next = !v;
                persistBattleSnapshot({ showDangerZone: next });
                return next;
              });
            }}
            isTutorialBattle={false}
            inspectedUnit={inspectedUnit}
            onCloseInspect={() => {
              synthAudio.playSfx('select');
              setInspectedUnitId(null);
            }}
            onSelectMode={handleSelectMode}
            turnOrderEntries={units
              .filter((u) => u.hp > 0)
              .map((u) => ({
                unitId: u.id,
                templateId: u.templateId,
                name: u.name,
                faction: u.faction,
                hp: u.hp,
                maxHp: u.maxHp,
                spd: u.spd,
                acted: u.hasActed,
                stunned: Boolean(u.stunned),
              }))}
            onSelectUnitFromStrip={(id) => {
              const target = units.find((u) => u.id === id && u.hp > 0 && u.faction === 'ally');
              if (!target) return;
              synthAudio.playSfx('select');
              setPendingAction(null);
              setInspectedUnitId(null);
              setSelectedUnitId(target.id);
              setSelectedSkillId(null);
              setActionMode(!target.hasMoved ? 'move' : 'melee');
            }}
            onOpenInventory={() => {
              synthAudio.playSfx('select');
              setPendingAction(null);
              setInspectedUnitId(null);
              setShowInventoryModal(true);
            }}
            onWaitUnit={handleWaitUnit}
            onEndTurn={handleEndPlayerTurn}
            onToggleAudio={onToggleAudio}
            onOpenPause={() => {
              synthAudio.playSfx('select');
              setShowPauseModal(true);
            }}
          />
        )}

        {/* Combat Forecast Modal (confirm/cancel preview before player attacks/heals) */}
        {stage === 'battle' && combatForecast && activeFaction === 'ally' && !defeatOverlay && (
          <CombatForecastModal
            forecast={combatForecast}
            onConfirm={handleConfirmForecast}
            onCancel={() => {
              synthAudio.playSfx('select');
              setPendingAction(null);
            }}
          />
        )}

        {/* Brief skill/turn announcement toast below the top bar */}
        {battleBanner &&
          stage === 'battle' &&
          actionMode === 'select' &&
          !inspectedUnit &&
          !combatForecast && (
            <div className="absolute top-[clamp(74px,21cqh,96px)] @[860px]:top-[clamp(86px,13.5cqh,104px)] left-1/2 -translate-x-1/2 z-10 pointer-events-none bg-[#0B0F26]/90 border border-[#FACC15]/65 px-3 py-0.5 rounded-full text-[clamp(10px,1.75cqh,12.5px)] font-bold tracking-wide text-[#FEF08A] shadow-xl whitespace-nowrap">
              {battleBanner}
            </div>
          )}

        {/* Shared Battle Inventory Modal */}
        <InventoryModal
          open={showInventoryModal}
          coins={coins}
          inventory={inventory}
          allies={units.filter((u) => u.faction === 'ally')}
          activeUnit={selectedUnit}
          mode="battle"
          onUseItemOnAlly={handleUseItemOnAlly}
          onClose={() => setShowInventoryModal(false)}
        />

        {/* Shared Pause Modal */}
        {showPauseModal && (
          <PauseModal
            restartLabel="Reiniciar Cena"
            subtitle={
              stage === 'battle'
                ? 'Seu progresso nesta batalha é salvo automaticamente a cada movimento e turno. Reiniciar restaura seus itens.'
                : 'Cena em andamento — use Continuar para seguir a história ou Reiniciar para voltar ao início do Ato 1.'
            }
            showDangerZone={stage === 'battle' ? showDangerZone : undefined}
            onToggleDangerZone={
              stage === 'battle'
                ? () => {
                    synthAudio.playSfx('select');
                    setShowDangerZone((v) => {
                      const next = !v;
                      persistBattleSnapshot({ showDangerZone: next });
                      return next;
                    });
                  }
                : undefined
            }
            enemySpeed={stage === 'battle' ? enemySpeed : undefined}
            onToggleEnemySpeed={
              stage === 'battle'
                ? () => {
                    synthAudio.playSfx('select');
                    setEnemySpeed((s) => {
                      const next = s === 1 ? 2 : 1;
                      persistBattleSnapshot({ enemySpeed: next });
                      return next;
                    });
                  }
                : undefined
            }
            onResume={() => {
              synthAudio.playSfx('select');
              setShowPauseModal(false);
            }}
            onRestart={() => {
              synthAudio.playSfx('select');
              replayScene();
            }}
            onOpenSettings={() => {
              synthAudio.playSfx('select');
              onOpenSettings();
            }}
            onReturnTitle={() => {
              synthAudio.playSfx('select');
              setShowPauseModal(false);
              onExitToTitle();
            }}
          />
        )}

        {/* Dialogue Box Overlay with 1x/2x fast-forward and skip */}
        {currentDialogue && (
          <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-1.5">
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  synthAudio.playSfx('select');
                  setDialogueFastForward((v) => !v);
                }}
                aria-pressed={dialogueFastForward}
                aria-label={dialogueFastForward ? 'Desativar avanço rápido 2x' : 'Ativar avanço rápido 2x'}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg border font-mono-nums text-xs font-bold flex items-center gap-1 cursor-pointer shadow-lg transition-colors ${
                  dialogueFastForward
                    ? 'bg-amber-400/95 border-amber-200 text-[#090B1A]'
                    : 'bg-[#0B0F26]/92 hover:bg-[#171E47] border-slate-400/45 text-slate-100'
                }`}
              >
                <FastForward className="w-3.5 h-3.5 shrink-0" />
                <span>{dialogueFastForward ? '2×' : '1×'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  synthAudio.playSfx('select');
                  setDialogueFastForward(false);
                  if (stage === 'act1_watch' || stage === 'act2_portal' || stage === 'act3_possession') {
                    setDialogueQueue([]);
                    setDialogueIndex(0);
                    startBattleFresh(false, true);
                    const q = filterTransformQueueBySetting(
                      extractBattleTransformQueue(buildCh4Scene1Units(venusAwakened)),
                      loadSavedSettings().battleTransforms ?? 'always'
                    );
                    setTransformQueue(q.length > 0 ? q : null);
                  } else {
                    advanceDialogue();
                  }
                }}
                className="min-h-[30px] px-3 py-1 rounded-lg bg-[#0B0F26]/92 hover:bg-amber-400/20 border border-amber-300/60 text-xs font-bold text-amber-100 cursor-pointer shadow-lg transition-colors"
              >
                {stage === 'act5_rescue' ? 'Avançar >>' : 'Pular para Batalha >>'}
              </button>
            </div>
            <button
              type="button"
              onClick={advanceDialogue}
              className="w-full text-left flex items-center gap-4 bg-[#0B0F26]/96 hover:bg-[#0E1433]/96 border-2 border-[#E5C97B]/75 rounded-2xl p-3.5 shadow-2xl cursor-pointer transition"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-[#FACC15]/70 shrink-0 bg-[#070B1E]">
                <PortraitAvatar
                  templateId={currentDialogue.speakerId}
                  name={currentDialogue.speakerName}
                  mood={currentDialogue.portraitMood}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base font-black text-[#FACC15]">
                    {currentDialogue.speakerName}
                  </span>
                  <span className="text-[11px] font-bold text-sky-300 uppercase tracking-wide">
                    {currentDialogue.speakerTitle}
                  </span>
                </div>
                <p className="text-sm md:text-[15px] text-slate-100 leading-relaxed font-medium">
                  {currentDialogue.text}
                </p>
                <div className="text-right text-[11px] font-bold text-amber-300/85 mt-1">
                  Clique ou Enter para continuar ({dialogueIndex + 1}/{dialogueQueue.length}) ▸
                </div>
              </div>
            </button>
          </div>
        )}

        {/* Defeat Retry Modal */}
        {defeatOverlay && (
          <div className="absolute inset-0 bg-[#050816]/80 flex items-center justify-center p-4">
            <div className="bg-[#0B0F26] border-2 border-rose-500/70 rounded-2xl p-6 max-w-md text-center shadow-2xl">
              <h3 className="text-xl font-black text-rose-400 mb-2">As Guardiãs Recuaram</h3>
              <p className="text-sm text-slate-200 mb-5">
                Morga e Knut dominaram o telhado desta vez. Seus itens consumidos nesta tentativa
                foram restaurados — use a corrente dourada da Sailor V e as heras da Flora!
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startBattleFresh(true)}
                  className="flex items-center gap-2 bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0F26] font-black text-sm px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Tentar Novamente
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRestoreInventory(cloneInventory(battleStartInventoryRef.current));
                    clearCh4BattleSnapshot();
                    onExitToTitle();
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  Título
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Chapter 4 Scene 1 Completion Overlay */}
        {stage === 'complete' && (
          <div className="absolute inset-0 bg-[#050816]/76 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-[#0B0F26]/95 border-2 border-[#E5C97B] rounded-2xl p-6 max-w-lg text-center shadow-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-black tracking-widest uppercase text-[#FACC15] mb-2">
                <Sparkles className="w-4 h-4" />
                Cena Concluída
              </div>
              <h2 className="text-2xl font-black text-white mb-2">
                {CH4_SCENE1_TITLE}: {CH4_SCENE1_SUBTITLE}
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed mb-4">
                Sailor V, Artemis, Bloom e Flora libertaram Mayumi Osaka com a ajuda de Tuxedo Mask
                sob o luar de Tóquio.
                {savedCompleted
                  ? ' Seu progresso e os novos registros do Diário foram salvos!'
                  : ''}
                {' '}As meninas estão te esperando em The Crown Basement antes da missão no Templo Hikawa!
              </p>
              {coinsEarnedReward > 0 && (
                <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-300/60 font-mono-nums text-sm font-extrabold text-amber-200 shadow-sm">
                  <EconomyIcon id="coin" className="w-4 h-4" alt="Moedas" />
                  <span>+{coinsEarnedReward} Moedas ganhas!</span>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                {onOpenScene2 && (
                  <button
                    type="button"
                    onClick={onOpenScene2}
                    className="flex items-center gap-2 bg-gradient-to-r from-[#E5C97B] to-[#FACC15] hover:brightness-110 text-[#0B0F26] font-black text-sm px-4 py-2.5 rounded-xl cursor-pointer shadow-lg"
                  >
                    <Sparkles className="w-4 h-4" />
                    The Crown Basement ▸
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenJournal([...units.map((u) => u.templateId), 'mayumi_osaka'])}
                  className="flex items-center gap-2 bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0F26] font-black text-sm px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Abrir Diário
                </button>
                <button
                  type="button"
                  onClick={replayScene}
                  className="flex items-center gap-2 bg-[#17204A] hover:bg-[#22306C] border border-[#E5C97B]/50 text-amber-100 font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Rejogar Cena
                </button>
                <button
                  type="button"
                  onClick={onExitToTitle}
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  Voltar ao Título
                </button>
              </div>
            </div>
          </div>
        )}

        {transformQueue && (
          <Ch4TransformSequenceOverlay
            queue={transformQueue}
            onComplete={() => {
              setTransformQueue(null);
              showBanner('TURNO 1 — FASE DAS GUARDIÃS', 1800);
            }}
          />
        )}
      </div>
    </div>
  );
};
