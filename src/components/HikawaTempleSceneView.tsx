import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Home,
  Images,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CH4_SCENE1_ASSETS,
  CHARACTER_ASSETS,
  EXPLORE_4X4_GREEN_ASSETS,
  HIKAWA_TEMPLE_ASSETS,
} from '../config/assetRegistry';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedGreenScreenGridFrames,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { OVERWORLD_AMBIENT_VFX, drawFlameSparks } from '../game/ambientVfx';
import {
  CROWN_BASEMENT_ASSETS,
  EXPLORE_4X4_CIVIL_ROSTER,
  extractBattleTransformQueue,
  filterTransformQueueBySetting,
  getExplore4x4FrameIndex,
  resolveExploreDirection,
  type Explore4x4CivilId,
  type UniversalTransformHeroId,
} from '../game/crownBasement';
import {
  HIKAWA_ACT_LABELS,
  HIKAWA_GRID_BOUNDS,
  HIKAWA_GRID_COLS,
  HIKAWA_GRID_ROWS,
  HIKAWA_INTRO_SCRIPT,
  HIKAWA_JOURNAL_TEMPLATE_IDS,
  HIKAWA_NEXT_TITLE,
  HIKAWA_POST_SCRIPT,
  HIKAWA_SCENE_SUBTITLE,
  HIKAWA_SCENE_TITLE,
  createHikawaBattleUnits,
  type HikawaAct,
  type HikawaBeat,
  type HikawaReactionIcon,
} from '../game/hikawaTemple';
import { loadSavedSettings } from '../game/appHelpers';
import {
  ENEMY_MP_REGEN_PER_TURN,
  recordEnemyTargetFocus,
  scaleEnemyDamageByDifficulty,
} from '../game/enemyAi';
import {
  getDefeatDissolveAlpha,
  isUnitVisibleDuringBattle,
  trackDefeatedUnits,
} from '../game/defeatDissolve';
import { computeProjectedTurnOrder } from '../game/tacticalCombat';
import {
  computeOverworldEnemyDecision,
  getHeroVfx4x4Meta,
  getOverworldAoeTiles,
} from '../game/overworldTacticalSystem';
import {
  buildCombatForecast,
  computeCritChancePct,
} from '../game/tacticalCombat';
import { drawUnitStatusBadgesCanvas } from '../game/statusBadgeMeta';
import type {
  ActionMode,
  BattlePhase,
  Direction,
  InventoryItem,
  MapConfig,
  PendingCombatAction,
  PrologueBeat,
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
import { synthAudio } from '../audio/synthAudio';
import { CombatForecastModal } from './CombatForecastModal';
import { DialogueBox } from './DialogueBox';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PauseModal } from './GameStatusModals';
import { TacticalHud } from './TacticalHud';
import { Ch4TransformSequenceOverlay } from './Ch4TransformSequenceOverlay';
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

const HIKAWA_BATTLE_MAP_CONFIG: MapConfig = {
  id: 'hikawa_10x6',
  name: 'Templo Hikawa',
  subtitle: 'Grade 10×6',
  cols: HIKAWA_GRID_COLS,
  rows: HIKAWA_GRID_ROWS,
  terrain: Array.from({ length: HIKAWA_GRID_ROWS }, () =>
    Array.from({ length: HIKAWA_GRID_COLS }, () => 'floor' as const)
  ),
};

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

const GRID_OFFSET_X = HIKAWA_GRID_BOUNDS.offsetX;
const GRID_OFFSET_Y = HIKAWA_GRID_BOUNDS.offsetY;
const TILE_W = HIKAWA_GRID_BOUNDS.tileW;
const TILE_H = HIKAWA_GRID_BOUNDS.tileH;

type SceneStage = 'intro' | 'transform' | 'battle' | 'post' | 'done' | 'explore';

const EXPLORE_COMPANION_SPOTS: Record<Explore4x4CivilId, { x: number; y: number; dir: Direction }> = {
  minako_civil: { x: 350, y: 500, dir: 'right' },
  bloom_civil: { x: 470, y: 420, dir: 'down' },
  flora_civil: { x: 810, y: 420, dir: 'down' },
  rei_civil: { x: 640, y: 360, dir: 'down' },
  musa_civil: { x: 930, y: 500, dir: 'left' },
};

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
  glow: string;
  life: number;
  maxLife: number;
  isArea: boolean;
  vfxSkillId?: string;
}

interface HikawaTempleSceneViewProps {
  bgmEnabled: boolean;
  coins: number;
  inventory: InventoryItem[];
  alreadyCompleted?: boolean;
  onToggleAudio: () => void;
  onComplete: () => void;
  onOpenJournal: (templateIds?: string[]) => void;
  onOpenGallery: () => void;
  onExitToTitle: () => void;
  onOpenOverworldHook?: () => void;
}

const HIKAWA_PROJ = getTacticalGridProjection('templo_hikawa');

function gridToScreen(gx: number, gy: number): { x: number; y: number } {
  return gridToWorld(gx + 0.5, gy + 0.74, HIKAWA_PROJ);
}

function screenToGrid(px: number, py: number): { x: number; y: number } | null {
  return pickStrictFeetTile(px, py, HIKAWA_PROJ);
}

function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function getAoeTiles(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  skill: Skill
): Array<{ x: number; y: number }> {
  const tiles: Array<{ x: number; y: number }> = [];
  const pushValid = (x: number, y: number) => {
    if (x >= 0 && x < HIKAWA_GRID_COLS && y >= 0 && y < HIKAWA_GRID_ROWS) {
      tiles.push({ x, y });
    }
  };

  if (skill.aoeShape === 'square') {
    const rad = skill.aoeRadius ?? 1;
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        pushValid(targetX + dx, targetY + dy);
      }
    }
    return tiles;
  }
  if (skill.aoeShape === 'cross') {
    pushValid(targetX, targetY);
    pushValid(targetX - 1, targetY);
    pushValid(targetX + 1, targetY);
    pushValid(targetX, targetY - 1);
    pushValid(targetX, targetY + 1);
    return tiles;
  }
  if (skill.aoeShape === 'line') {
    const len = skill.aoeLength ?? 3;
    const dxRaw = targetX - originX;
    const dyRaw = targetY - originY;
    const stepX = Math.abs(dxRaw) >= Math.abs(dyRaw) ? Math.sign(dxRaw || 1) : 0;
    const stepY = stepX === 0 ? Math.sign(dyRaw || 1) : 0;
    for (let i = 1; i <= len; i++) {
      pushValid(originX + stepX * i, originY + stepY * i);
    }
    return tiles;
  }
  pushValid(targetX, targetY);
  return tiles;
}

/**
 * Draws atmospheric 16-bit SNES/HD-2D night-time Hikawa Shrine courtyard (bg_templo_hikawa).
 */
function drawHikawaShrineBackground(
  ctx: CanvasRenderingContext2D,
  t: number,
  mistAmount: number
): void {
  // Deep indigo starry night sky
  const sky = ctx.createLinearGradient(0, 0, 0, 290);
  sky.addColorStop(0, '#070B22');
  sky.addColorStop(0.58, '#141B46');
  sky.addColorStop(1, '#251E4E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, LOGICAL_W, 300);

  // Twinkling stars
  for (let i = 0; i < 48; i++) {
    const sx = (i * 197 + 41) % LOGICAL_W;
    const sy = (i * 89 + 19) % 185;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1.2 + (i % 5) * 0.4) + i));
    ctx.fillStyle = `rgba(255, 250, 224, ${tw * 0.85})`;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }

  // Crescent moon over right ridge
  ctx.save();
  ctx.translate(1030, 82);
  const mg = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
  mg.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
  mg.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#11183D';
  ctx.beginPath();
  ctx.arc(14, -7, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distant wooded shrine hills
  ctx.fillStyle = '#0D132E';
  ctx.beginPath();
  ctx.moveTo(0, 248);
  ctx.quadraticCurveTo(220, 138, 480, 206);
  ctx.quadraticCurveTo(800, 126, 1080, 188);
  ctx.lineTo(LOGICAL_W, 175);
  ctx.lineTo(LOGICAL_W, 300);
  ctx.lineTo(0, 300);
  ctx.closePath();
  ctx.fill();

  // Main Hikawa Shrine pavilion silhouette behind the torii
  ctx.fillStyle = '#23162D';
  ctx.fillRect(465, 132, 350, 96);
  // Warm paper shoji glow inside shrine hall
  const hallGlow = 0.72 + Math.sin(t * 2.1) * 0.08;
  ctx.fillStyle = `rgba(251, 191, 36, ${hallGlow * 0.55})`;
  ctx.fillRect(560, 162, 160, 48);
  ctx.strokeStyle = '#3B1E2E';
  ctx.lineWidth = 3;
  for (let gx = 560; gx <= 720; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, 162);
    ctx.lineTo(gx, 210);
    ctx.stroke();
  }
  // Curved shrine roof
  ctx.fillStyle = '#191224';
  ctx.beginPath();
  ctx.moveTo(418, 138);
  ctx.quadraticCurveTo(640, 74, 862, 138);
  ctx.lineTo(840, 152);
  ctx.lineTo(440, 152);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(426, 139);
  ctx.quadraticCurveTo(640, 78, 854, 139);
  ctx.stroke();

  // Stone courtyard ground
  const floor = ctx.createLinearGradient(0, 218, 0, LOGICAL_H);
  floor.addColorStop(0, '#1D223C');
  floor.addColorStop(0.55, '#222742');
  floor.addColorStop(1, '#14172C');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 218, LOGICAL_W, LOGICAL_H - 218);

  // Subtle paved flagstone strips
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 12; row++) {
    const yy = 232 + row * 44;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(LOGICAL_W, yy);
    ctx.stroke();
  }

  // Central stone walkway leading up to the Torii Gate
  const pathGrad = ctx.createLinearGradient(640, 210, 640, LOGICAL_H);
  pathGrad.addColorStop(0, '#404564');
  pathGrad.addColorStop(1, '#262B47');
  ctx.fillStyle = pathGrad;
  ctx.beginPath();
  ctx.moveTo(575, 224);
  ctx.lineTo(705, 224);
  ctx.lineTo(840, LOGICAL_H);
  ctx.lineTo(440, LOGICAL_H);
  ctx.closePath();
  ctx.fill();

  // Crimson Torii Gate framing the sacred courtyard entrance
  ctx.save();
  // Pillars
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(540, 108, 22, 128);
  ctx.fillRect(718, 108, 22, 128);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(544, 108, 12, 128);
  ctx.fillRect(722, 108, 12, 128);
  // Lower stone bases
  ctx.fillStyle = '#334155';
  ctx.fillRect(535, 222, 32, 16);
  ctx.fillRect(713, 222, 32, 16);
  // Crossbeam (nuki)
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(508, 126, 264, 14);
  // Top beam (kasagi) with slight upturned tips
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.moveTo(490, 96);
  ctx.quadraticCurveTo(640, 108, 790, 96);
  ctx.lineTo(786, 114);
  ctx.quadraticCurveTo(640, 122, 494, 114);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(492, 93, 296, 7);
  // Sacred plaque (gakuzuka)
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(628, 112, 24, 24);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.strokeRect(628, 112, 24, 24);
  // Swaying shide paper streamers
  const sway = Math.sin(t * 2.4) * 3;
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(562, 140);
  ctx.quadraticCurveTo(640, 148 + sway * 0.4, 718, 140);
  ctx.stroke();
  for (const sx of [590, 640, 690]) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(sx - 3 + sway * 0.3, 144, 6, 8);
    ctx.fillRect(sx - 1 + sway * 0.6, 152, 6, 8);
  }
  ctx.restore();

  // Flanking dark pine / bamboo silhouettes
  const drawTree = (tx: number, ty: number, scale: number) => {
    ctx.fillStyle = '#0A1024';
    ctx.fillRect(tx - 8 * scale, ty, 16 * scale, 110 * scale);
    ctx.fillStyle = '#13203B';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(tx, ty - (62 - k * 22) * scale);
      ctx.lineTo(tx - (62 - k * 8) * scale, ty + (8 + k * 20) * scale);
      ctx.lineTo(tx + (62 - k * 8) * scale, ty + (8 + k * 20) * scale);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawTree(85, 165, 1.3);
  drawTree(195, 185, 1.0);
  drawTree(1100, 185, 1.05);
  drawTree(1205, 165, 1.35);

  // Glowing stone lanterns (tōrō) framing the courtyard
  const lanterns: Array<[number, number]> = [
    [390, 240],
    [890, 240],
    [220, 410],
    [1060, 410],
  ];
  for (let i = 0; i < lanterns.length; i++) {
    const [lx, ly] = lanterns[i];
    const flick = 0.8 + 0.2 * Math.sin(t * 4.5 + i * 1.7);
    const halo = ctx.createRadialGradient(lx, ly - 24, 4, lx, ly - 24, 68 * flick);
    halo.addColorStop(0, `rgba(253, 224, 71, ${0.42 * flick})`);
    halo.addColorStop(0.55, `rgba(251, 146, 60, ${0.14 * flick})`);
    halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly - 24, 68 * flick, 0, Math.PI * 2);
    ctx.fill();

    // Stone pedestal
    ctx.fillStyle = '#475569';
    ctx.fillRect(lx - 10, ly - 6, 20, 12);
    ctx.fillRect(lx - 6, ly - 20, 12, 16);
    // Warm fire chamber
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(lx - 8, ly - 32, 16, 12);
    // Roof cap
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(lx - 16, ly - 31);
    ctx.lineTo(lx, ly - 44);
    ctx.lineTo(lx + 16, ly - 31);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting warm shrine embers / fireflies
  for (let i = 0; i < 20; i++) {
    const ex = (i * 93 + t * (12 + (i % 4) * 5)) % LOGICAL_W;
    const ey = 140 + ((i * 71 + Math.sin(t * 1.5 + i) * 32) % 480);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(251, 146, 60, 0.55)' : 'rgba(254, 240, 138, 0.45)';
    ctx.beginPath();
    ctx.arc(ex, ey, i % 4 === 0 ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swirling purple mist when Jadeite & Minotauro appear
  if (mistAmount > 0.01) {
    ctx.save();
    const mist = ctx.createRadialGradient(900, 390, 40, 900, 390, 440);
    mist.addColorStop(0, `rgba(147, 51, 234, ${0.42 * mistAmount})`);
    mist.addColorStop(0.6, `rgba(88, 28, 135, ${0.22 * mistAmount})`);
    mist.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.restore();
  }
}

/**
 * Draws crisp 16-bit pixel-art reaction icons (!, ?, heart, star, note).
 */
function drawReactionIcon(
  ctx: CanvasRenderingContext2D,
  kind: HikawaReactionIcon,
  cx: number,
  cy: number,
  elapsedSec: number
): void {
  const pop = Math.min(1, elapsedSec / 0.18);
  const bounce = Math.sin(elapsedSec * 7.2) * 3.5;
  const scale = pop < 1 ? 0.4 + 0.85 * Math.sin(pop * Math.PI * 0.65) : 1;

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + bounce));
  ctx.scale(scale, scale);

  const borderColor =
    kind === '!'
      ? '#FB7185'
      : kind === '?'
      ? '#38BDF8'
      : kind === 'heart'
      ? '#F472B6'
      : kind === 'note'
      ? '#E879F9'
      : '#FACC15';

  ctx.fillStyle = 'rgba(11, 15, 38, 0.94)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-18, -18, 36, 32, 8);
  ctx.fill();
  ctx.stroke();

  const px = 3.2;
  const drawGrid = (grid: string[], palette: Record<string, string>) => {
    const ox = -(grid[0].length * px) / 2;
    const oy = -(grid.length * px) / 2 - 2;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const col = palette[grid[r][c]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(ox + c * px), Math.round(oy + r * px), Math.ceil(px), Math.ceil(px));
      }
    }
  };

  if (kind === 'note') {
    drawGrid(
      [
        '..PPPPP',
        '..P...P',
        '..P...P',
        '..P...P',
        'PPP.PPP',
        'PPP.PPP',
        '.PP..PP',
      ],
      { P: '#F472B6' }
    );
  } else if (kind === 'heart') {
    drawGrid(
      [
        '.RR.RR.',
        'RWWRRRR',
        'RRRRRRR',
        'RRRRRRR',
        '.RRRRR.',
        '..RRR..',
        '...R...',
      ],
      { R: '#F43F5E', W: '#FBCFE8' }
    );
  } else if (kind === 'star') {
    drawGrid(
      [
        '...Y...',
        '...Y...',
        '.YYYYY.',
        'YYWWYYY',
        '.YYYYY.',
        '..Y.Y..',
        '.Y...Y.',
      ],
      { Y: '#FACC15', W: '#FEF9C3' }
    );
  } else if (kind === '!') {
    drawGrid(
      [
        '.RR.',
        'RWWR',
        'RRRR',
        '.RR.',
        '.RR.',
        '....',
        '.RR.',
      ],
      { R: '#FF4D6D', W: '#FFE4E6' }
    );
  } else {
    drawGrid(
      [
        '.BBB.',
        'BWWWB',
        '...BB',
        '..BB.',
        '..B..',
        '.....',
        '..B..',
      ],
      { B: '#38BDF8', W: '#E0F2FE' }
    );
  }

  ctx.restore();
}

export const HikawaTempleSceneView: React.FC<HikawaTempleSceneViewProps> = ({
  bgmEnabled,
  coins,
  inventory,
  alreadyCompleted = false,
  onToggleAudio,
  onComplete,
  onOpenJournal,
  onOpenGallery,
  onExitToTitle,
  onOpenOverworldHook,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const floatsRef = useRef<FloatingText[]>([]);
  const burstsRef = useRef<SpellBurst[]>([]);
  const shakeRef = useRef<number>(0);
  const combatJuiceRef = useRef(createCombatJuiceState());
  const stageStartRef = useRef<number>(performance.now());
  const beatStartRef = useRef<number>(performance.now());
  const completionSavedRef = useRef(alreadyCompleted);
  const enemyTurnRunningRef = useRef(false);
  const defeatStartedAtRef = useRef<Map<string, number>>(new Map());
  const hikawaSheetsRef = useRef<{
    hikawaHeroes: HTMLCanvasElement[] | null;
    hikawaBosses: HTMLCanvasElement[] | null;
    cb1: HTMLCanvasElement[] | null;
    cb2: HTMLCanvasElement[] | null;
    exploreFramesMap: Record<Explore4x4CivilId, HTMLCanvasElement[] | null>;
    bloomWinxFrames: HTMLCanvasElement[] | null;
    specterFrames: HTMLCanvasElement[] | null;
  }>({
    hikawaHeroes: null,
    hikawaBosses: null,
    cb1: null,
    cb2: null,
    exploreFramesMap: {
      minako_civil: null,
      bloom_civil: null,
      flora_civil: null,
      rei_civil: null,
      musa_civil: null,
    },
    bloomWinxFrames: null,
    specterFrames: null,
  });

  const [stage, setStage] = useState<SceneStage>('intro');
  const [introIdx, setIntroIdx] = useState(0);
  const [postIdx, setPostIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [assetTick, setAssetTick] = useState(0);

  // Tactical 10x6 Battle state
  const [units, setUnits] = useState<Unit[]>(() => createHikawaBattleUnits());
  const [turnNumber, setTurnNumber] = useState(1);
  const [phase, setPhase] = useState<BattlePhase>('player');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>('hikawa_sailor_mars');
  const [actionMode, setActionMode] = useState<ActionMode>('move');
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [undoMove, setUndoMove] = useState<UnifiedUndoMove | null>(null);
  const [inspectedUnitId, setInspectedUnitId] = useState<string | null>(null);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [enemySpeed, setEnemySpeed] = useState<1 | 2>(1);
  const [showDangerZone, setShowDangerZone] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingCombatAction | null>(null);
  const battleStartUnitsRef = useRef<Unit[]>(createHikawaBattleUnits());
  const hikawaBattleTransformQueue = useMemo(
    () => extractBattleTransformQueue(createHikawaBattleUnits()),
    []
  );
  const [transformPreviewQueue, setTransformPreviewQueue] = useState<
    UniversalTransformHeroId[] | null
  >(null);
  // Free-roam 4-direction exploration state (Minako, Bloom, Flora, Rei Hino, Musa)
  const [exploreHero, setExploreHero] = useState<Explore4x4CivilId>('rei_civil');
  const exploreHeroRef = useRef<Explore4x4CivilId>(exploreHero);
  exploreHeroRef.current = exploreHero;
  const explorePlayerRef = useRef<{ x: number; y: number; dir: Direction; moving: boolean }>({
    x: 640,
    y: 530,
    dir: 'down',
    moving: false,
  });
  const exploreKeysRef = useRef<Set<string>>(new Set());

  // Refs synced for 60fps canvas loop
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const introIdxRef = useRef(introIdx);
  introIdxRef.current = introIdx;
  const postIdxRef = useRef(postIdx);
  postIdxRef.current = postIdx;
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
        ? buildCombatForecast(pendingAction, units, HIKAWA_BATTLE_MAP_CONFIG)
        : null,
    [pendingAction, units]
  );

  useEffect(() => {
    if (stage !== 'battle' || phase !== 'player') {
      setPendingAction(null);
    }
  }, [stage, phase]);

  const activeBeat: HikawaBeat | null =
    stage === 'intro'
      ? HIKAWA_INTRO_SCRIPT[Math.min(HIKAWA_INTRO_SCRIPT.length - 1, introIdx)]
      : stage === 'post'
      ? HIKAWA_POST_SCRIPT[Math.min(HIKAWA_POST_SCRIPT.length - 1, postIdx)]
      : null;

  const activeAct: HikawaAct =
    stage === 'battle'
      ? 3
      : stage === 'post' || stage === 'done'
      ? 4
      : activeBeat?.act ?? 1;

  const dialogueBeat: PrologueBeat | null = useMemo(() => {
    if (!activeBeat) return null;
    return {
      id: activeBeat.id,
      triggerNumber: stage === 'intro' ? introIdx + 1 : postIdx + 1,
      sceneId: 'salao_dourado',
      speakerId: activeBeat.speaker,
      speakerName: activeBeat.speakerName,
      speakerTitle: activeBeat.speakerTitle,
      faction: activeBeat.faction,
      portraitMood: activeBeat.mood,
      text: activeBeat.text,
    };
  }, [activeBeat, introIdx, postIdx, stage]);

  // Preload official 16:9 bg_templo_hikawa art + ALL wing-safe green-screen sprite sheets
  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));

    const bgImg = new Image();
    bgImg.src = HIKAWA_TEMPLE_ASSETS.bgUrl;
    bgImg.onload = () => {
      bgImgRef.current = bgImg;
      setAssetTick((t) => t + 1);
    };

    getProcessedGreenScreenGridFrames('hikawa_heroes', HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, 4, 4, true);
    getProcessedGreenScreenGridFrames('hikawa_bosses', HIKAWA_TEMPLE_ASSETS.bossesSheetUrl, 2, 4, true);
    getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
    getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4);
    for (const entry of EXPLORE_4X4_CIVIL_ROSTER) {
      getProcessedGreenScreenGridFrames(entry.cacheKey, entry.sheetUrl, 4, 4);
    }
    getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);

    const moonSlot = CHARACTER_ASSETS.sailor_moon;
    if (moonSlot?.spriteBundle) {
      getProcessedCharacterAssets('sailor_moon', moonSlot.spriteBundle);
    }
    synthAudio.setBgmMode('hikawa_temple');
    return unsub;
  }, []);

  // Memoize Hikawa Temple sprite sheets outside the 60 FPS requestAnimationFrame loop
  useEffect(() => {
    hikawaSheetsRef.current = {
      hikawaHeroes: getProcessedGreenScreenGridFrames('hikawa_heroes', HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, 4, 4, true),
      hikawaBosses: getProcessedGreenScreenGridFrames('hikawa_bosses', HIKAWA_TEMPLE_ASSETS.bossesSheetUrl, 2, 4, true),
      cb1: getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4),
      cb2: getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4),
      exploreFramesMap: {
        minako_civil: getProcessedGreenScreenGridFrames('explore_4x4_minako', EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl, 4, 4),
        bloom_civil: getProcessedGreenScreenGridFrames('explore_4x4_bloom', EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, 4, 4),
        flora_civil: getProcessedGreenScreenGridFrames('explore_4x4_flora', EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl, 4, 4),
        rei_civil: getProcessedGreenScreenGridFrames('explore_4x4_rei', EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl, 4, 4),
        musa_civil: getProcessedGreenScreenGridFrames('explore_4x4_musa', EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl, 4, 4),
      },
      bloomWinxFrames: getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3),
      specterFrames: getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2),
    };
  }, [assetTick]);

  // Switch between mystical Hikawa Temple BGM and boss battle music by stage
  useEffect(() => {
    if (stage === 'battle') {
      synthAudio.setBgmMode('tactical_boss');
    } else if (stage === 'transform') {
      synthAudio.setBgmMode('hikawa_temple');
      synthAudio.playSfx('transformation_fanfare');
    } else {
      synthAudio.setBgmMode('hikawa_temple');
    }
  }, [stage]);

  // Keyboard listener for free-roam 4-direction exploration mode
  useEffect(() => {
    if (stage !== 'explore') {
      exploreKeysRef.current.clear();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        exploreKeysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      exploreKeysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [stage]);

  useEffect(() => {
    beatStartRef.current = performance.now();
    if (!activeBeat) return;
    if (activeBeat.effect === 'bosses_appear') {
      synthAudio.playSfx('hit');
    } else if (activeBeat.effect === 'luna_toss_pen' || activeBeat.effect === 'rei_raise_pen') {
      synthAudio.playSfx('flash');
    } else if (activeBeat.effect === 'purify_bosses') {
      synthAudio.playSfx('heal');
    } else if (activeBeat.reactionIcon === 'note' || activeBeat.reactionIcon === 'heart') {
      synthAudio.playSfx('pair');
    } else if (activeBeat.reactionIcon === '!') {
      synthAudio.playSfx('select');
    }
  }, [activeBeat]);

  const finishScene = useCallback(() => {
    setAutoPlay(false);
    setStage('done');
    synthAudio.playSfx('victory');
    if (!completionSavedRef.current) {
      completionSavedRef.current = true;
      onComplete();
    }
  }, [onComplete]);

  const startBattleStage = useCallback(() => {
    const fresh = createHikawaBattleUnits();
    battleStartUnitsRef.current = cloneRetryUnits(fresh);
    setUnits(fresh);
    setTurnNumber(1);
    setPhase('player');
    setSelectedUnitId('hikawa_sailor_mars');
    setActionMode('move');
    setActiveSkill(null);
    setUndoMove(null);
    setInspectedUnitId(null);
    setPendingAction(null);
    setShowPauseModal(false);
    floatsRef.current = [];
    burstsRef.current = [];
    stageStartRef.current = performance.now();
    setStage('battle');
    synthAudio.playSfx('flash');
  }, []);

  const handleRetryBattle = useCallback(() => {
    const fresh = cloneRetryUnits(battleStartUnitsRef.current);
    setUnits(fresh);
    setTurnNumber(1);
    setPhase('player');
    setSelectedUnitId(fresh[0]?.id ?? 'hikawa_sailor_mars');
    setActionMode('move');
    setActiveSkill(null);
    setUndoMove(null);
    setInspectedUnitId(null);
    setPendingAction(null);
    setShowPauseModal(false);
    floatsRef.current = [];
    burstsRef.current = [];
    defeatStartedAtRef.current.clear();
    stageStartRef.current = performance.now();
    synthAudio.playSfx('flash');
  }, []);

  const handleAdvanceDialogue = useCallback(() => {
    if (stage === 'intro') {
      if (introIdx + 1 < HIKAWA_INTRO_SCRIPT.length) {
        synthAudio.playSfx('select');
        setIntroIdx((i) => i + 1);
      } else {
        setAutoPlay(false);
        setStage('transform');
      }
      return;
    }
    if (stage === 'post') {
      if (postIdx + 1 < HIKAWA_POST_SCRIPT.length) {
        synthAudio.playSfx('select');
        setPostIdx((i) => i + 1);
      } else {
        finishScene();
      }
    }
  }, [finishScene, introIdx, postIdx, stage]);

  const spawnFloat = useCallback((gx: number, gy: number, text: string, color: string) => {
    const pos = gridToScreen(gx, gy);
    floatsRef.current.push({
      x: pos.x,
      y: pos.y - 54,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }, []);

  const spawnBurst = useCallback(
    (
      from: { x: number; y: number },
      to: { x: number; y: number },
      color: string,
      glow: string,
      isArea = false,
      vfxSkillId?: string
    ) => {
      const s = gridToScreen(from.x, from.y);
      const t = gridToScreen(to.x, to.y);
      const meta = getHeroVfx4x4Meta(vfxSkillId);
      const dur = meta ? meta.duration : 0.42;
      burstsRef.current.push({
        sx: s.x,
        sy: s.y - 28,
        tx: t.x,
        ty: t.y - 28,
        color: meta?.glowColor ?? color,
        glow: meta?.glowColor ?? glow,
        life: dur,
        maxLife: dur,
        isArea,
        vfxSkillId,
      });
    },
    []
  );

  // Check victory / defeat automatically after unit updates
  useEffect(() => {
    if (stage !== 'battle') return;
    const aliveEnemies = units.filter((u) => u.faction === 'enemy' && u.hp > 0);
    const aliveAllies = units.filter((u) => u.faction === 'ally' && u.hp > 0);
    if (aliveEnemies.length === 0) {
      const timer = window.setTimeout(() => {
        synthAudio.playSfx('victory');
        setPostIdx(0);
        stageStartRef.current = performance.now();
        setStage('post');
      }, 650);
      return () => window.clearTimeout(timer);
    }
    if (aliveAllies.length === 0) {
      // Friendly auto-revive retry at the shrine so players never get stuck
      const timer = window.setTimeout(() => {
        startBattleStage();
      }, 1200);
      return () => window.clearTimeout(timer);
    }
  }, [stage, startBattleStage, units]);

  const executeSkillOrAttack = useCallback(
    (actor: Unit, targetX: number, targetY: number, skill: Skill | null) => {
      const snapshot = unitsRef.current.map((u) => ({ ...u }));
      const aoeTiles = skill
        ? getOverworldAoeTiles(actor.x, actor.y, targetX, targetY, skill, HIKAWA_GRID_COLS, HIKAWA_GRID_ROWS)
        : [{ x: targetX, y: targetY }];

      if (skill?.type === 'heal') {
        const allyTarget = snapshot.find(
          (u) => u.faction === 'ally' && u.hp > 0 && u.x === targetX && u.y === targetY
        );
        if (!allyTarget) return;
        const healAmt = skill.flatHeal ?? 24;
        if (skill.id === 'musa_harmonia_melody') {
          for (const a of snapshot) {
            if (a.faction === 'ally' && a.hp > 0 && aoeTiles.some((t) => t.x === a.x && t.y === a.y)) {
              a.statusEffects = [
                ...(a.statusEffects ?? []).filter((st) => st.id !== 'melody_harmony'),
                { id: 'melody_harmony', label: 'Harmonia', kind: 'buff', turnsRemaining: 2 },
              ];
              spawnFloat(a.x, a.y, 'HARMONIA!', '#34D399');
            }
          }
          spawnBurst(actor, actor, '#34D399', '#67E8F9', true, skill.id);
        } else if (skill.id === 'mars_chama_da_paixao') {
          for (const a of [snapshot.find((u) => u.id === actor.id), allyTarget]) {
            if (!a) continue;
            a.statusEffects = [
              ...(a.statusEffects ?? []).filter((st) => st.id !== 'passion_crit'),
              { id: 'passion_crit', label: 'Chama da Paixão', kind: 'buff', turnsRemaining: 2 },
            ];
            spawnFloat(a.x, a.y, '+30% CRÍT', '#FACC15');
          }
          spawnBurst(actor, allyTarget, '#EF4444', '#FACC15', true, skill.id);
        } else {
          allyTarget.hp = Math.min(allyTarget.maxHp, allyTarget.hp + healAmt);
          spawnBurst(actor, allyTarget, '#4ADE80', '#BBF7D0', true, skill.id);
          spawnFloat(allyTarget.x, allyTarget.y, `+${healAmt} PV`, '#4ADE80');
        }
        synthAudio.playSfx('heal');
      } else {
        const targets = snapshot.filter(
          (u) =>
            u.faction === 'enemy' &&
            u.hp > 0 &&
            aoeTiles.some((t) => t.x === u.x && t.y === u.y)
        );
        if (targets.length === 0) return;

        const color =
          actor.templateId === 'sailor_mars'
            ? '#FB923C'
            : actor.templateId === 'musa_winx'
            ? '#F472B6'
            : actor.templateId === 'bloom_winx'
            ? '#F97316'
            : '#FACC15';

        if (skill?.id && getHeroVfx4x4Meta(skill.id)) {
          spawnBurst(actor, { x: targetX, y: targetY }, color, '#FEF08A', Boolean(skill.aoeShape), skill.id);
        }

        for (const tgt of targets) {
          let dmg = skill
            ? Math.max(8, Math.round(skill.power + actor.mag * 0.72 - tgt.res * 0.48))
            : Math.max(10, Math.round(actor.atk * 1.15 - tgt.def * 0.45));
          if (skill?.bonusVsDarkPct && (tgt.series === 'Sombra' || tgt.templateId === 'jadeite' || tgt.templateId === 'dark_specter')) {
            dmg = Math.round(dmg * (1 + skill.bonusVsDarkPct / 100));
          }
          const critChance = computeCritChancePct(actor, tgt, skill ? 'skill' : 'melee', skill ?? undefined) / 100;
          const isCrit = Math.random() < critChance;
          if (isCrit) dmg = Math.round(dmg * 1.35);
          tgt.hp = Math.max(0, tgt.hp - dmg);
          tgt.hitFlashTimer = 0.28;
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
          if (!skill?.id || !getHeroVfx4x4Meta(skill.id)) {
            spawnBurst(actor, tgt, color, '#FEF08A', Boolean(skill?.aoeShape), skill?.id);
          }
          spawnFloat(
            tgt.x,
            tgt.y,
            isCrit ? `CRÍTICO -${dmg}!` : `-${dmg}`,
            isCrit || skill?.isSupreme ? '#FACC15' : '#F87171'
          );
        }
        if (skill?.mpRestoreAllies) {
          for (const a of snapshot) {
            if (a.faction === 'ally' && a.hp > 0) {
              a.mp = Math.min(a.maxMp, a.mp + skill.mpRestoreAllies);
              spawnFloat(a.x, a.y, `+${skill.mpRestoreAllies} MP`, '#38BDF8');
            }
          }
        }
        synthAudio.playElementalSkillSfx(skill, actor.templateId);
        if (skill?.isSupreme) {
          window.setTimeout(() => synthAudio.playSfx('flash'), 120);
        }
      }

      const actorIdx = snapshot.findIndex((u) => u.id === actor.id);
      if (actorIdx >= 0) {
        snapshot[actorIdx] = {
          ...snapshot[actorIdx],
          mp: Math.max(0, snapshot[actorIdx].mp - (skill?.mpCost ?? 0)),
          hasMoved: true,
          hasActed: true,
          animState: skill ? 'cast' : 'melee',
          animTimer: 0.42,
          direction: targetX < actor.x ? 'left' : 'right',
        };
      }

      setUnits(snapshot);
      setUndoMove(null);
      setActiveSkill(null);
      setActionMode('select');

      const nextReady = snapshot.find((u) => u.faction === 'ally' && u.hp > 0 && !u.hasActed);
      if (nextReady) {
        setSelectedUnitId(nextReady.id);
      }
    },
    [spawnBurst, spawnFloat]
  );

  const runEnemyTurn = useCallback(async () => {
    if (enemyTurnRunningRef.current) return;
    enemyTurnRunningRef.current = true;
    setPhase('enemy');
    setUndoMove(null);
    setActiveSkill(null);

    const delayMs = enemySpeed === 2 ? 260 : 480;
    const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

    let working = unitsRef.current.map((u) => ({ ...u }));
    const difficulty = loadSavedSettings().difficulty ?? 'normal';
    const targetFocusCounts: Record<string, number> = {};
    const enemyIds = working.filter((u) => u.faction === 'enemy' && u.hp > 0).map((u) => u.id);

    for (const enemyId of enemyIds) {
      if (stageRef.current !== 'battle') break;
      const eIdx = working.findIndex((u) => u.id === enemyId && u.hp > 0);
      if (eIdx < 0) continue;
      const allies = working.filter((u) => u.faction === 'ally' && u.hp > 0);
      if (allies.length === 0) break;

      const enemy = working[eIdx];
      const decision = computeOverworldEnemyDecision(
        enemy,
        working,
        HIKAWA_GRID_COLS,
        HIKAWA_GRID_ROWS,
        { difficulty, targetFocusCounts }
      );

      if (decision.moveX !== enemy.x || decision.moveY !== enemy.y) {
        working[eIdx] = {
          ...enemy,
          x: decision.moveX,
          y: decision.moveY,
          renderX: decision.moveX,
          renderY: decision.moveY,
          direction: decision.moveX < enemy.x ? 'left' : decision.moveX > enemy.x ? 'right' : enemy.direction,
        };
        setUnits([...working]);
        await wait(delayMs);
      }

      const updatedEnemy = working[eIdx];
      const tgt = decision.targetId
        ? working.find((u) => u.id === decision.targetId && u.hp > 0)
        : null;
      if (tgt) {
        recordEnemyTargetFocus(targetFocusCounts, tgt.id);
        const useSkill = decision.skill;
        const aoeTiles = useSkill
          ? getOverworldAoeTiles(updatedEnemy.x, updatedEnemy.y, tgt.x, tgt.y, useSkill, HIKAWA_GRID_COLS, HIKAWA_GRID_ROWS)
          : [{ x: tgt.x, y: tgt.y }];
        const hitAllies = working.filter(
          (u) => u.faction === 'ally' && u.hp > 0 && aoeTiles.some((t) => t.x === u.x && t.y === u.y)
        );
        for (const a of hitAllies) {
          const aIdx = working.findIndex((u) => u.id === a.id);
          if (aIdx < 0) continue;
          const rawDmg = useSkill
            ? Math.max(
                7,
                Math.min(20, Math.round(useSkill.power + updatedEnemy.mag * 0.45 - a.res * 0.5))
              )
            : Math.max(6, Math.round(updatedEnemy.atk * 0.9 - a.def * 0.55));
          const dmg = scaleEnemyDamageByDifficulty(rawDmg, difficulty, 4);
          working[aIdx] = {
            ...working[aIdx],
            hp: Math.max(0, working[aIdx].hp - dmg),
            hitFlashTimer: 0.28,
          };
          spawnBurst(updatedEnemy, a, '#A855F7', '#E879F9', Boolean(useSkill?.aoeShape));
          spawnFloat(a.x, a.y, `-${dmg}`, '#F472B6');
        }
        working[eIdx] = {
          ...updatedEnemy,
          mp: Math.max(0, updatedEnemy.mp - (useSkill?.mpCost ?? 0)),
          animState: useSkill ? 'cast' : 'melee',
          animTimer: 0.38,
        };
        synthAudio.playElementalSkillSfx(useSkill, updatedEnemy.templateId);
        setUnits([...working]);
        await wait(delayMs);
      }
    }

    // Start next player turn with +10 MP regen for BOTH allies and enemies
    working = working.map((u) => {
      if (u.hp <= 0) return u;
      return {
        ...u,
        hasMoved: false,
        hasActed: false,
        animState: 'idle',
        animTimer: 0,
        mp: Math.min(u.maxMp, u.mp + ENEMY_MP_REGEN_PER_TURN),
      };
    });

    setUnits(working);
    setTurnNumber((n) => n + 1);
    setPhase('player');
    const firstAlly = working.find((u) => u.faction === 'ally' && u.hp > 0);
    if (firstAlly) setSelectedUnitId(firstAlly.id);
    setActionMode('move');
    enemyTurnRunningRef.current = false;
  }, [enemySpeed, spawnBurst, spawnFloat]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (stage !== 'battle' || phase !== 'player') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
      const py = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;
      const tile = screenToGrid(px, py);
      if (!tile) return;

      const clickedUnit = units.find((u) => u.hp > 0 && u.x === tile.x && u.y === tile.y);

      if (actionMode === 'inspect') {
        if (clickedUnit) {
          synthAudio.playSfx('select');
          setInspectedUnitId(clickedUnit.id);
        } else {
          setInspectedUnitId(null);
        }
        return;
      }

      // Casting an active skill (heal or attack/aoe) — open Combat Forecast preview first
      if (selectedUnit && actionMode === 'skill' && activeSkill) {
        const dist = manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y);
        if (dist >= activeSkill.minRange && dist <= activeSkill.maxRange) {
          if (activeSkill.type === 'heal' && clickedUnit?.faction === 'ally') {
            const nextPending: PendingCombatAction = {
              attackerId: selectedUnit.id,
              targetId: clickedUnit.id,
              kind: 'skill',
              skill: activeSkill,
            };
            if (buildCombatForecast(nextPending, units, HIKAWA_BATTLE_MAP_CONFIG)) {
              synthAudio.playSfx('select');
              setPendingAction(nextPending);
            } else {
              executeSkillOrAttack(selectedUnit, tile.x, tile.y, activeSkill);
            }
            return;
          }
          if (activeSkill.type !== 'heal') {
            const nextPending: PendingCombatAction = {
              attackerId: selectedUnit.id,
              targetId: clickedUnit?.faction === 'enemy' ? clickedUnit.id : '',
              kind: 'skill',
              skill: activeSkill,
              targetTileOverride: activeSkill.type === 'aoe' ? { x: tile.x, y: tile.y } : undefined,
            };
            if (buildCombatForecast(nextPending, units, HIKAWA_BATTLE_MAP_CONFIG)) {
              synthAudio.playSfx('select');
              setPendingAction(nextPending);
            } else if (clickedUnit?.faction === 'enemy' || activeSkill.type === 'aoe') {
              executeSkillOrAttack(selectedUnit, tile.x, tile.y, activeSkill);
            }
            return;
          }
        }
      }

      // Direct melee attack — preview before confirming
      if (selectedUnit && actionMode === 'melee' && clickedUnit?.faction === 'enemy') {
        if (manhattan(selectedUnit.x, selectedUnit.y, clickedUnit.x, clickedUnit.y) <= 2) {
          const nextPending: PendingCombatAction = {
            attackerId: selectedUnit.id,
            targetId: clickedUnit.id,
            kind: 'melee',
          };
          if (buildCombatForecast(nextPending, units, HIKAWA_BATTLE_MAP_CONFIG)) {
            synthAudio.playSfx('select');
            setPendingAction(nextPending);
          } else {
            executeSkillOrAttack(selectedUnit, clickedUnit.x, clickedUnit.y, null);
          }
          return;
        }
      }

      // Clicking another ally selects them
      if (clickedUnit && clickedUnit.faction === 'ally') {
        synthAudio.playSfx('select');
        setPendingAction(null);
        setInspectedUnitId(null);
        setSelectedUnitId(clickedUnit.id);
        setActiveSkill(null);
        setActionMode(!clickedUnit.hasMoved ? 'move' : 'melee');
        return;
      }

      // Clicking an enemy directly while an ally can act opens preview if in range
      if (
        clickedUnit &&
        clickedUnit.faction === 'enemy' &&
        selectedUnit &&
        !selectedUnit.hasActed &&
        manhattan(selectedUnit.x, selectedUnit.y, clickedUnit.x, clickedUnit.y) <= 2
      ) {
        const nextPending: PendingCombatAction = {
          attackerId: selectedUnit.id,
          targetId: clickedUnit.id,
          kind: 'melee',
        };
        if (buildCombatForecast(nextPending, units, HIKAWA_BATTLE_MAP_CONFIG)) {
          synthAudio.playSfx('select');
          setPendingAction(nextPending);
        } else {
          executeSkillOrAttack(selectedUnit, clickedUnit.x, clickedUnit.y, null);
        }
        return;
      }

      // Moving the selected ally (works in both 'move' and 'select' modes like Juuban School rooftop)
      if (
        selectedUnit &&
        (actionMode === 'move' || actionMode === 'select') &&
        !selectedUnit.hasMoved &&
        !clickedUnit &&
        manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= selectedUnit.mov
      ) {
        setUndoMove(createUndoMoveSnapshot(selectedUnit));
        setUnits((prev) =>
          prev.map((u) =>
            u.id === selectedUnit.id
              ? {
                  ...u,
                  x: tile.x,
                  y: tile.y,
                  hasMoved: true,
                  direction: tile.x < u.x ? 'left' : tile.x > u.x ? 'right' : u.direction,
                }
              : u
          )
        );
        synthAudio.playSfx('move');
        setActionMode('melee');
      }
    },
    [actionMode, activeSkill, executeSkillOrAttack, phase, selectedUnit, stage, units]
  );

  const handleCanvasMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
    const py = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;
    setHoverTile(screenToGrid(px, py));
  }, []);

  const handleCanvasLeave = useCallback(() => {
    setHoverTile(null);
  }, []);

  const handleCanvasContextMenu = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (stage !== 'battle') return;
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
    [actionMode, inspectedUnitId, pendingAction, stage]
  );

  useEffect(() => {
    if (stage !== 'battle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPauseModal) {
          setShowPauseModal(false);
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
  }, [actionMode, inspectedUnitId, pendingAction, showPauseModal, stage]);

  // Auto-advance to enemy turn once every living ally has acted (if enabled in Settings)
  useEffect(() => {
    if (stage !== 'battle' || showPauseModal || pendingAction || enemyTurnRunningRef.current) return;
    if (!shouldAutoEndPlayerTurn(units, phase, loadSavedSettings().autoEndTurn !== false)) return;
    const timer = window.setTimeout(() => {
      if (enemyTurnRunningRef.current) return;
      void runEnemyTurn();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [pendingAction, phase, runEnemyTurn, showPauseModal, stage, units]);

  // Main 60fps canvas animation loop covering Atos 1, 2, 3 e 4
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = now / 1000;
      const st = stageRef.current;
      const beatElapsed = (now - beatStartRef.current) / 1000;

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

      const {
        hikawaHeroes,
        hikawaBosses,
        cb1,
        cb2,
        exploreFramesMap,
        bloomWinxFrames,
        specterFrames,
      } = hikawaSheetsRef.current;
      const minako4 = exploreFramesMap.minako_civil;
      const bloom4 = exploreFramesMap.bloom_civil;
      const flora4 = exploreFramesMap.flora_civil;
      const rei4 = exploreFramesMap.rei_civil;
      const musa4 = exploreFramesMap.musa_civil;

      const currentIntro = HIKAWA_INTRO_SCRIPT[Math.min(HIKAWA_INTRO_SCRIPT.length - 1, introIdxRef.current)];
      const currentPost = HIKAWA_POST_SCRIPT[Math.min(HIKAWA_POST_SCRIPT.length - 1, postIdxRef.current)];
      const mistAmount =
        st === 'intro' && introIdxRef.current >= 5
          ? 0.9
          : st === 'battle'
          ? 0.45
          : st === 'post' && postIdxRef.current === 0
          ? 0.35
          : 0;

      const reducedMotion = Boolean(loadSavedSettings().reducedMotion);
      if (shakeRef.current > 0) {
        combatJuiceRef.current.trauma = Math.max(combatJuiceRef.current.trauma, shakeRef.current);
        shakeRef.current = 0;
      }
      const { shakeX, shakeY } = stepCombatJuice(combatJuiceRef.current, dt, reducedMotion, 11);

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.save();
      if (shakeX !== 0 || shakeY !== 0) ctx.translate(shakeX, shakeY);
      const bgImg = bgImgRef.current;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        // Render official orthogonal 16:9 bg_templo_hikawa courtyard art
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bgImg, 0, 0, LOGICAL_W, LOGICAL_H);

        // Subtle live flicker on the shrine veranda brazier (x≈796, y≈190)
        const flick = 0.45 + 0.2 * Math.sin(t * 9.5) + 0.1 * Math.cos(t * 14.3);
        const brazierGlow = ctx.createRadialGradient(796, 190, 4, 796, 190, 74);
        brazierGlow.addColorStop(0, `rgba(253, 186, 116, ${flick * 0.45})`);
        brazierGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = brazierGlow;
        ctx.beginPath();
        ctx.arc(796, 190, 74, 0, Math.PI * 2);
        ctx.fill();
        drawFlameSparks(ctx, OVERWORLD_AMBIENT_VFX.templo_hikawa.flames[0], t, 0);

        // Atmospheric Dark Seed violet mist during villain scenes/battle
        if (mistAmount > 0) {
          const mg = ctx.createRadialGradient(
            910,
            430,
            40,
            910,
            430,
            340
          );
          mg.addColorStop(0, `rgba(147, 51, 234, ${mistAmount * 0.28})`);
          mg.addColorStop(0.55, `rgba(88, 28, 135, ${mistAmount * 0.14})`);
          mg.addColorStop(1, 'rgba(88, 28, 135, 0)');
          ctx.fillStyle = mg;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        }

        // Gentle drifting shrine embers
        for (let i = 0; i < 14; i++) {
          const ex = (760 + ((i * 83 + t * (16 + (i % 4) * 5)) % 460)) % LOGICAL_W;
          const ey = 560 - ((i * 47 + t * (28 + (i % 3) * 9)) % 360);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(248, 113, 113, 0.45)';
          ctx.fillRect(ex, ey, 3, 3);
        }
      } else {
        drawHikawaShrineBackground(ctx, t, mistAmount);
      }

      const drawSpriteAt = (
        frame: HTMLCanvasElement | null | undefined,
        x: number,
        y: number,
        targetH: number,
        flipX = false,
        shadow = true,
        glow?: string,
        bobY = 0
      ) => {
        if (!frame) return;
        ctx.save();
        if (shadow) {
          ctx.fillStyle = glow ? `${glow}` : 'rgba(2, 6, 23, 0.5)';
          ctx.beginPath();
          ctx.ellipse(x, y + 2, targetH * 0.28, targetH * 0.085, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const aspect = frame.width / Math.max(1, frame.height);
        const dh = targetH;
        const dw = dh * aspect;
        ctx.translate(x, y + bobY);
        if (flipX) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        if (glow) {
          ctx.shadowColor = glow;
          ctx.shadowBlur = 16;
        }
        ctx.drawImage(frame, -dw / 2, -dh, dw, dh);
        ctx.restore();
      };

      const drawDarkSeedPulse = (x: number, y: number, h: number) => {
        const pulse = 0.55 + 0.45 * Math.sin(t * 7);
        const gx = x;
        const gy = y - h * 0.55;
        const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 28 + pulse * 10);
        rg.addColorStop(0, `rgba(216, 180, 254, ${0.75 * pulse})`);
        rg.addColorStop(0.5, `rgba(147, 51, 234, ${0.42 * pulse})`);
        rg.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(gx, gy, 38, 0, Math.PI * 2);
        ctx.fill();
      };

      if (st === 'intro' || st === 'transform' || st === 'post' || st === 'done') {
        const isIntro = st === 'intro' || st === 'transform';
        const beat = isIntro ? currentIntro : currentPost;
        const showAllies = isIntro ? introIdxRef.current >= 3 : true;
        const showBosses = isIntro ? introIdxRef.current >= 5 : postIdxRef.current === 0 && st === 'post';

        type CastDraw = { y: number; draw: () => void };
        const cast: CastDraw[] = [];
        const speakingId = st === 'done' || st === 'transform' ? null : beat?.speaker ?? null;

        const addCast = (
          id: string,
          x: number,
          y: number,
          h: number,
          frame: HTMLCanvasElement | null | undefined,
          flipX = false,
          hasSeed = false
        ) => {
          const isSpeak = speakingId === id;
          const bob = isSpeak ? Math.sin(t * 8.5) * 3 - 2 : Math.sin(t * 2.4 + x * 0.02) * 1.4;
          const glow = isSpeak
            ? 'rgba(250, 204, 21, 0.5)'
            : hasSeed
            ? 'rgba(168, 85, 247, 0.55)'
            : undefined;
          cast.push({
            y,
            draw: () => {
              if (hasSeed) drawDarkSeedPulse(x, y, h);
              drawSpriteAt(frame, x, y, h * (isSpeak ? 1.07 : 1), flipX, true, glow, bob);
              if (isSpeak && beat?.reactionIcon) {
                drawReactionIcon(ctx, beat.reactionIcon, x, y - h * 1.15 - 20 + bob * 0.3, beatElapsed);
              }
            },
          });
        };

        if (isIntro) {
          // Rei (miko) & Musa (civil) inside the orthogonal stone courtyard (x:240..1040, y:297..576)
          const musaWalking = introIdxRef.current === 0 && beatElapsed < 1.1;
          const musaX = introIdxRef.current === 0 ? 730 - Math.min(1, beatElapsed / 1.1) * 125 : 605;
          const musaDir = resolveExploreDirection(465 - musaX, 0, 'left');
          const musaWalkStep = musaWalking ? 1 + Math.floor(t * 8) : 0;
          const musaFrame =
            introIdxRef.current === 1
              ? hikawaHeroes?.[2 * 4 + 3] ?? musa4?.[getExplore4x4FrameIndex(musaDir, 0)]
              : musa4?.[getExplore4x4FrameIndex(musaDir, musaWalkStep)] ??
                hikawaHeroes?.[2 * 4 + (musaWalking ? 1 : 0)];
          const reiFrame =
            introIdxRef.current === 7 || introIdxRef.current === 0
              ? hikawaHeroes?.[0 * 4 + 3] ?? rei4?.[getExplore4x4FrameIndex('right', 0)]
              : rei4?.[getExplore4x4FrameIndex('right', 0)] ?? hikawaHeroes?.[0 * 4 + 0];
          addCast('rei_civil', 465, 392, 102, reiFrame, false);
          addCast('musa_civil', musaX, 412, 98, musaFrame, false);

          // Glowing red Mars Pen tossing arc during Luna's line!
          if (introIdxRef.current === 6) {
            const p = Math.min(1, beatElapsed / 0.85);
            const px = 490 + (465 - 490) * p;
            const py = 468 + (335 - 468) * p - Math.sin(p * Math.PI) * 78;
            ctx.save();
            ctx.fillStyle = '#EF4444';
            ctx.shadowColor = '#FEF08A';
            ctx.shadowBlur = 18;
            ctx.translate(px, py);
            ctx.rotate(t * 9);
            ctx.fillRect(-4, -14, 8, 28);
            ctx.restore();
          }

          if (showAllies) {
            const runT = introIdxRef.current === 3 ? Math.min(1, beatElapsed / 0.7) : 1;
            const shiftY = (1 - runT) * 90;
            const bIdx = runT < 1 ? getExplore4x4FrameIndex('up', 1 + Math.floor(t * 9)) : getExplore4x4FrameIndex('right', 0);
            const fIdx = runT < 1 ? getExplore4x4FrameIndex('up', 1 + Math.floor(t * 9)) : getExplore4x4FrameIndex('right', 0);
            const mIdx = runT < 1 ? getExplore4x4FrameIndex('up', 1 + Math.floor(t * 9)) : getExplore4x4FrameIndex('right', 0);

            addCast('bunny_civil', 355, 456 + shiftY, 94, cb2?.[0 * 4 + 2], false);
            addCast('ami_civil', 292, 418 + shiftY, 92, cb2?.[1 * 4 + 0], false);
            addCast('makoto_civil', 292, 502 + shiftY, 98, cb1?.[2 * 4 + 0], false);
            addCast('minako_civil', 378, 536 + shiftY, 92, minako4?.[mIdx], false);
            addCast('bloom_civil', 442, 470 + shiftY, 94, bloom4?.[bIdx], false);
            addCast('stella_civil', 515, 514 + shiftY, 92, cb1?.[3 * 4 + 0], false);
            addCast('flora_civil', 595, 474 + shiftY, 92, flora4?.[fIdx], false);
            addCast('tecna_civil', 655, 534 + shiftY, 90, cb1?.[3 * 4 + 2], false);
            addCast('luna', introIdxRef.current === 6 ? 492 : 412, 442 + shiftY, 48, cb2?.[3 * 4 + 1], false);
            addCast('artemis', 338, 530 + shiftY, 48, cb2?.[3 * 4 + 2], false);
          }

          if (showBosses) {
            const jFrame = introIdxRef.current === 5 ? hikawaBosses?.[0 * 4 + 2] : hikawaBosses?.[0 * 4 + 0];
            addCast('jadeite', 875, 408, 120, jFrame, true, true);
            addCast('minotauro_magix', 962, 496, 134, hikawaBosses?.[1 * 4 + 0], true, true);
            addCast('spec1', 798, 376, 76, specterFrames?.[0], false, true);
            addCast('spec2', 955, 384, 76, specterFrames?.[0], false, true);
          }
        } else {
          // Ato 4 — Reunion of ALL 10 girls + Luna & Artemis on the stone patio! (NO Tuxedo Mask, NO Trix!)
          if (showBosses) {
            ctx.save();
            ctx.globalAlpha = Math.max(0.15, 1 - beatElapsed / 1.4);
            drawSpriteAt(hikawaBosses?.[0 * 4 + 0], 890, 412, 118, true, false, '#C084FC');
            drawSpriteAt(hikawaBosses?.[1 * 4 + 0], 968, 496, 130, true, false, '#C084FC');
            ctx.restore();
          }
          addCast('sailor_mars', 580, 396, 102, hikawaHeroes?.[1 * 4 + 0], false);
          addCast('musa_winx', 700, 398, 100, hikawaHeroes?.[3 * 4 + 0], true);
          addCast('bunny_civil', 485, 434, 96, cb2?.[0 * 4 + 2], false);
          addCast('ami_civil', 392, 450, 92, cb2?.[1 * 4 + 2], false);
          addCast('makoto_civil', 318, 492, 98, cb1?.[2 * 4 + 3], false);
          addCast('minako_civil', 452, 526, 94, minako4?.[getExplore4x4FrameIndex('up', 0)], false);
          addCast('bloom_civil', 792, 444, 96, bloom4?.[getExplore4x4FrameIndex('left', 0)], false);
          addCast('stella_civil', 882, 466, 94, cb1?.[3 * 4 + 1], true);
          addCast('flora_civil', 775, 522, 92, flora4?.[getExplore4x4FrameIndex('left', 0)], false);
          addCast('tecna_civil', 950, 520, 92, cb1?.[3 * 4 + 3], true);
          addCast('luna', 610, 492, 48, cb2?.[3 * 4 + 0], false);
          addCast('artemis', 666, 514, 48, cb2?.[3 * 4 + 2], true);
        }

        cast.sort((a, b) => a.y - b.y);
        for (const item of cast) item.draw();
      } else if (st === 'explore') {
        // ===== EXPLORAÇÃO LIVRE 4 DIREÇÕES (Minako, Bloom, Flora, Rei Hino, Musa) =====
        const p = explorePlayerRef.current;
        const keys = exploreKeysRef.current;
        let vx = 0;
        let vy = 0;
        if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
        if (keys.has('arrowright') || keys.has('d')) vx += 1;
        if (keys.has('arrowup') || keys.has('w')) vy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) vy += 1;

        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy);
          const speed = 225;
          p.x = Math.max(265, Math.min(1015, p.x + (vx / len) * speed * dt));
          p.y = Math.max(335, Math.min(562, p.y + (vy / len) * speed * dt));
          p.dir = resolveExploreDirection(vx, vy, p.dir);
          p.moving = true;
        } else {
          p.moving = false;
        }

        const activeId = exploreHeroRef.current;
        const drawList: Array<{ y: number; draw: () => void }> = [];

        for (const entry of EXPLORE_4X4_CIVIL_ROSTER) {
          const frames = exploreFramesMap[entry.templateId];
          if (entry.templateId === activeId) {
            const walkStep = p.moving ? 1 + Math.floor(t * 8.5) : 0;
            const frame = frames?.[getExplore4x4FrameIndex(p.dir, walkStep)];
            const bob = p.moving ? -Math.abs(Math.sin(t * 14)) * 4 : Math.sin(t * 2.4) * 1.2;
            drawList.push({
              y: p.y,
              draw: () => {
                ctx.save();
                ctx.strokeStyle = entry.accentColor;
                ctx.globalAlpha = 0.65;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.ellipse(p.x, p.y - 2, 30, 10, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
                drawSpriteAt(frame, p.x, p.y, 118, false, true, `${entry.accentColor}88`, bob);
              },
            });
          } else {
            const spot = EXPLORE_COMPANION_SPOTS[entry.templateId];
            const lookDir = resolveExploreDirection(p.x - spot.x, p.y - spot.y, spot.dir);
            const frame = frames?.[getExplore4x4FrameIndex(lookDir, 0)];
            const bob = Math.sin(t * 2.2 + spot.x * 0.02) * 1.2;
            drawList.push({
              y: spot.y,
              draw: () => {
                drawSpriteAt(frame, spot.x, spot.y, 112, false, true, undefined, bob);
              },
            });
          }
        }

        drawList.sort((a, b) => a.y - b.y);
        for (const item of drawList) item.draw();
      } else {
        // ===== ATO 3: TACTICAL 10×6 COURTYARD GRID =====
        const liveUnits = unitsRef.current;
        const sel = liveUnits.find((u) => u.id === selectedIdRef.current && u.hp > 0) ?? null;
        const mode = actionModeRef.current;
        const sk = activeSkillRef.current;
        const hov = hoverTileRef.current;
        const showDanger = dangerRef.current;

        const aoeSet = new Set<string>();
        if (sel && mode === 'skill' && sk && hov) {
          for (const at of getAoeTiles(sel.x, sel.y, hov.x, hov.y, sk)) {
            aoeSet.add(`${at.x},${at.y}`);
          }
        }

        // Draw tactical 2.5D grid (exact Juuban School rooftop standard)
        const pulseAlpha = 0.08 * Math.sin(now * 0.005);
        drawSchoolStandardGridFrame(ctx, HIKAWA_PROJ);

        const dangerTiles: Array<{ x: number; y: number }> = [];
        const moveTiles: Array<{ x: number; y: number }> = [];
        const meleeTiles: Array<{ x: number; y: number }> = [];
        const skillTiles: Array<{ x: number; y: number }> = [];
        const healTiles: Array<{ x: number; y: number }> = [];
        const aoeList: Array<{ x: number; y: number }> = [];

        for (let gy = 0; gy < HIKAWA_GRID_ROWS; gy++) {
          for (let gx = 0; gx < HIKAWA_GRID_COLS; gx++) {
            if (
              showDanger &&
              liveUnits.some((u) => u.faction === 'enemy' && u.hp > 0 && manhattan(u.x, u.y, gx, gy) <= u.mov + 1)
            ) {
              dangerTiles.push({ x: gx, y: gy });
            }
            if (sel && phaseRef.current === 'player') {
              const dist = manhattan(sel.x, sel.y, gx, gy);
              const occupied = liveUnits.some((u) => u.hp > 0 && u.x === gx && u.y === gy);
              if ((mode === 'move' || mode === 'select') && !sel.hasMoved && dist > 0 && dist <= sel.mov && !occupied) {
                moveTiles.push({ x: gx, y: gy });
              } else if (mode === 'melee' && !sel.hasActed && dist > 0 && dist <= 2) {
                meleeTiles.push({ x: gx, y: gy });
              } else if (mode === 'skill' && sk && dist >= sk.minRange && dist <= sk.maxRange) {
                if (sk.type === 'heal') healTiles.push({ x: gx, y: gy });
                else skillTiles.push({ x: gx, y: gy });
              }
            }
            if (aoeSet.has(`${gx},${gy}`)) {
              aoeList.push({ x: gx, y: gy });
            }
          }
        }

        drawSchoolStandardTileOverlay(ctx, HIKAWA_PROJ, {
          tiles: dangerTiles,
          fill: `rgba(244, 63, 94, ${0.18 + pulseAlpha * 0.4})`,
          stroke: 'rgba(251, 113, 133, 0.55)',
        });
        drawSchoolStandardTileOverlay(ctx, HIKAWA_PROJ, {
          tiles: moveTiles,
          fill: `rgba(56, 189, 248, ${0.32 + pulseAlpha})`,
          stroke: 'rgba(125, 211, 252, 0.92)',
        });
        drawSchoolStandardTileOverlay(ctx, HIKAWA_PROJ, {
          tiles: meleeTiles,
          fill: `rgba(239, 68, 68, ${0.38 + pulseAlpha})`,
          stroke: 'rgba(252, 165, 165, 0.95)',
        });
        drawSchoolStandardTileOverlay(ctx, HIKAWA_PROJ, {
          tiles: skillTiles,
          fill: `rgba(168, 85, 247, ${0.38 + pulseAlpha})`,
          stroke: 'rgba(253, 224, 71, 0.96)',
        });
        drawSchoolStandardTileOverlay(ctx, HIKAWA_PROJ, {
          tiles: healTiles,
          fill: `rgba(16, 185, 129, ${0.36 + pulseAlpha})`,
          stroke: 'rgba(110, 231, 183, 0.95)',
        });
        drawSchoolStandardTileOverlay(ctx, HIKAWA_PROJ, {
          tiles: aoeList,
          fill: `rgba(245, 158, 11, ${0.48 + pulseAlpha})`,
          stroke: 'rgba(254, 240, 138, 0.98)',
        });
        drawSchoolStandardHoverCursor(ctx, HIKAWA_PROJ, hov);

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

        // Draw units sorted by y (with 400ms SNES rapid-blink dissolve for defeated units)
        trackDefeatedUnits(defeatStartedAtRef.current, liveUnits, now);
        const visibleUnits = liveUnits
          .filter((u) => isUnitVisibleDuringBattle(u, defeatStartedAtRef.current, now))
          .sort((a, b) => a.renderY - b.renderY);
        for (const u of visibleUnits) {
          const pos = gridToScreen(u.renderX, u.renderY);
          const isSel = u.hp > 0 && u.id === selectedIdRef.current;
          const depthScale = getGridDepthScale(u.renderY, HIKAWA_PROJ);
          const bob = u.hp > 0 ? Math.sin(t * 3 + u.x) * 1.5 : 0;

          if (u.hp > 0) {
            drawSchoolStandardUnitFeet(ctx, pos.x, pos.y, {
              faction: u.faction,
              isSelected: isSel,
              hasActed: u.hasActed,
              timeSec: t,
              depthScale,
            });
          }

          let frame: HTMLCanvasElement | null | undefined = null;
          let flip = false;
          let h = 76;
          if (u.templateId === 'sailor_mars') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : 0;
            frame = hikawaHeroes?.[1 * 4 + col];
            flip = u.direction === 'left';
            h = 78;
          } else if (u.templateId === 'musa_winx') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : 0;
            frame = hikawaHeroes?.[3 * 4 + col];
            flip = u.direction === 'left';
            h = 76;
          } else if (u.templateId === 'bloom_winx') {
            frame = bloomWinxFrames?.[u.animTimer > 0 ? 5 : 0];
            flip = u.direction === 'left';
            h = 76;
          } else if (u.templateId === 'sailor_moon') {
            const slot = CHARACTER_ASSETS.sailor_moon;
            const processed = slot?.spriteBundle
              ? getProcessedCharacterAssets('sailor_moon', slot.spriteBundle)
              : null;
            if (processed) {
              const r = resolveCharacterFrame(processed, u.animTimer > 0 ? 'cast' : 'idle', u.direction, t);
              frame = r.canvas;
              flip = r.flipX;
            }
            h = 78;
          } else if (u.templateId === 'jadeite') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : 0;
            frame = hikawaBosses?.[0 * 4 + col];
            flip = true;
            h = 90;
            if (u.hp > 0) drawDarkSeedPulse(pos.x, pos.y, h);
          } else if (u.templateId === 'minotauro_magix') {
            const col = u.animTimer > 0 ? (u.animState === 'cast' ? 2 : 3) : 0;
            frame = hikawaBosses?.[1 * 4 + col];
            flip = true;
            h = 96;
            if (u.hp > 0) drawDarkSeedPulse(pos.x, pos.y, h);
          } else if (u.templateId === 'dark_specter') {
            frame = specterFrames?.[u.animTimer > 0 ? 1 : 0];
            h = 64;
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
            true,
            u.hitFlashTimer > 0 ? '#FFFFFF' : undefined,
            bob
          );
          ctx.restore();

          if (u.hp > 0) {
            // Compact HP bar tucked neatly inside the bottom of each square
            const bw = 56;
            const bx = pos.x - bw / 2;
            const by = pos.y + 3;
            const ratio = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
            ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
            ctx.fillStyle = u.faction === 'ally' ? '#4ADE80' : '#F43F5E';
            ctx.fillRect(bx, by, bw * ratio, 4);
            drawUnitStatusBadgesCanvas(ctx, pos.x, pos.y - h - 16, u.statusEffects, u.stunned);
          }
        }

        // Spell bursts, beams & sliced 4×4 green-screen VFX (Sailor Mars & Musa)
        for (let i = burstsRef.current.length - 1; i >= 0; i--) {
          const b = burstsRef.current[i];
          b.life -= dt;
          if (b.life <= 0) {
            burstsRef.current.splice(i, 1);
            continue;
          }
          const p = 1 - b.life / b.maxLife;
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
              }
              ctx.drawImage(frame, -dw / 2, -dh / 2, dw, dh);
              ctx.restore();
              continue;
            }
          }
          const cx = b.sx + (b.tx - b.sx) * p;
          const cy = b.sy + (b.ty - b.sy) * p;
          ctx.save();
          ctx.strokeStyle = b.color;
          ctx.lineWidth = b.isArea ? 6 * (1 - p) : 4;
          ctx.shadowColor = b.glow;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(b.sx, b.sy);
          ctx.lineTo(cx, cy);
          ctx.stroke();

          ctx.fillStyle = b.glow;
          ctx.beginPath();
          ctx.arc(b.tx, b.ty, (b.isArea ? 44 : 24) * p + 6, 0, Math.PI * 2);
          ctx.globalAlpha = 1 - p;
          ctx.fill();
          ctx.restore();
        }

        // Floating damage/heal popups
        for (let i = floatsRef.current.length - 1; i >= 0; i--) {
          const f = floatsRef.current[i];
          f.life -= dt;
          f.y -= dt * 42;
          if (f.life <= 0) {
            floatsRef.current.splice(i, 1);
            continue;
          }
          const isBig = f.color === '#FACC15' || f.text.includes('CRÍT');
          ctx.save();
          ctx.globalAlpha = Math.min(1, f.life / 0.4);
          ctx.font = isBig ? '900 25px system-ui, sans-serif' : '900 21px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = isBig ? 6 : 5;
          ctx.strokeText(f.text, f.x, f.y);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
          ctx.restore();
        }

        // Decay hit flash & anim timers smoothly
        if (liveUnits.some((u) => u.hitFlashTimer > 0 || u.animTimer > 0)) {
          unitsRef.current = liveUnits.map((u) => ({
            ...u,
            hitFlashTimer: Math.max(0, u.hitFlashTimer - dt),
            animTimer: Math.max(0, u.animTimer - dt),
          }));
        }
      }
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [assetTick]);

  return (
    <div className="relative w-full h-full bg-[#050816] select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        width={LOGICAL_W}
        height={LOGICAL_H}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onMouseLeave={handleCanvasLeave}
        onContextMenu={handleCanvasContextMenu}
        className={`w-full h-full block object-cover ${stage === 'battle' ? 'cursor-pointer' : ''}`}
      />

      {/* Minimal cutscene top bar (hidden during Ato 3 so shared TacticalHud owns the screen!) */}
      {stage !== 'battle' && (
        <div className="absolute top-2.5 inset-x-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto rounded-xl bg-[#0B0F26]/90 border border-[#E5C97B]/55 px-3 py-1.5 shadow-lg">
            <div className="text-[10.5px] font-black tracking-widest text-[#FACC15] uppercase leading-tight">
              {HIKAWA_SCENE_TITLE}
            </div>
            <div className="text-xs sm:text-sm font-bold text-amber-50 leading-tight">
              {stage === 'done' ? HIKAWA_NEXT_TITLE : HIKAWA_ACT_LABELS[activeAct]}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {(stage === 'intro' || stage === 'post') && (
              <button
                type="button"
                onClick={stage === 'intro' ? () => setStage('transform') : finishScene}
                aria-label="Avançar ou pular cena"
                className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/92 hover:bg-amber-400/20 border border-amber-300/60 text-amber-100 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                Avançar &gt;&gt;
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenJournal(HIKAWA_JOURNAL_TEMPLATE_IDS)}
              aria-label="Abrir Diário"
              className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-[#E5C97B]/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Diário</span>
            </button>
            <button
              type="button"
              onClick={onOpenGallery}
              aria-label="Abrir Galeria"
              className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/45 text-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation"
            >
              <Images className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Galeria</span>
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer touch-manipulation"
            >
              {bgmEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            <FullscreenToggleButton
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer touch-manipulation"
              iconClassName="w-4 h-4 text-amber-300 shrink-0"
            />
            <button
              type="button"
              onClick={onExitToTitle}
              aria-label="Voltar ao título"
              className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-slate-500/50 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer touch-manipulation"
            >
              <Home className="w-4 h-4 text-slate-200" />
            </button>
          </div>
        </div>
      )}

      {/* DialogueBox for Atos 1, 2 e 4 */}
      {dialogueBeat && (stage === 'intro' || stage === 'post') && (
        <DialogueBox
          beat={dialogueBeat}
          stepIndex={stage === 'intro' ? introIdx : postIdx}
          totalSteps={stage === 'intro' ? HIKAWA_INTRO_SCRIPT.length : HIKAWA_POST_SCRIPT.length}
          speed="normal"
          autoPlay={autoPlay}
          onToggleAutoPlay={() => setAutoPlay((v) => !v)}
          onAdvance={handleAdvanceDialogue}
          onSkip={stage === 'intro' ? () => setStage('transform') : finishScene}
          skipLabel={stage === 'intro' ? 'Avançar >>' : 'Concluir Cena'}
          sceneLabel="Capítulo 4 · Templo Hikawa"
        />
      )}

      {/* Universal text-free civil → battle transformations for ALL deployed heroines */}
      {stage === 'transform' && (
        <Ch4TransformSequenceOverlay
          queue={filterTransformQueueBySetting(
            hikawaBattleTransformQueue,
            loadSavedSettings().battleTransforms ?? 'always'
          )}
          onComplete={startBattleStage}
        />
      )}

      {/* Standard shared TacticalHud for Ato 3 (10x6 Courtyard Battle) */}
      {stage === 'battle' && (
        <TacticalHud
          turnNumber={turnNumber}
          phase={phase}
          selectedUnit={selectedUnit}
          actionMode={actionMode}
          activeSkillId={activeSkill?.id ?? null}
          inventory={inventory}
          coins={coins}
          hoveredTerrain="floor"
          bgmEnabled={bgmEnabled}
          canUndoMove={canUndoSelectedUnitMove(undoMove, selectedUnit, phase)}
          onUndoMove={() => {
            if (!canUndoSelectedUnitMove(undoMove, selectedUnit, phase) || !undoMove) return;
            synthAudio.playSfx('select');
            setPendingAction(null);
            setUnits((prev) => applyUndoMove(prev, undoMove));
            setUndoMove(null);
            setActionMode('move');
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
          onOpenInventory={() => onOpenJournal(HIKAWA_JOURNAL_TEMPLATE_IDS)}
          onWaitUnit={() => {
            if (!selectedUnit) return;
            setUnits((prev) =>
              prev.map((u) =>
                u.id === selectedUnit.id ? { ...u, hasMoved: true, hasActed: true } : u
              )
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
            setShowPauseModal(true);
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

      {stage === 'battle' && showPauseModal && (
        <PauseModal
          restartLabel="Reiniciar Batalha"
          subtitle="Templo Hikawa — reinicie para restaurar HP, MP e reiniciar o turno 1."
          showDangerZone={showDangerZone}
          onToggleDangerZone={() => setShowDangerZone((v) => !v)}
          enemySpeed={enemySpeed}
          onToggleEnemySpeed={() => setEnemySpeed((s) => (s === 1 ? 2 : 1))}
          onResume={() => {
            synthAudio.playSfx('select');
            setShowPauseModal(false);
          }}
          onRestart={handleRetryBattle}
          onOpenSettings={() => {
            synthAudio.playSfx('select');
            onToggleAudio();
          }}
          onReturnTitle={() => {
            synthAudio.playSfx('select');
            setShowPauseModal(false);
            onExitToTitle();
          }}
        />
      )}

      {/* Painel compacto de Previsão de Combate (Dano, Acerto %, Crítico %, Físico vs. Mágico) */}
      {stage === 'battle' && combatForecast && phase === 'player' && (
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

      {/* Scene 2 finale / Overworld hook */}
      {stage === 'done' && (
        <div className="absolute inset-0 z-30 bg-[#050816]/82 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-[min(580px,95cqw)] max-h-[92cqh] overflow-y-auto rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-4 sm:p-5 text-center shadow-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-widest uppercase text-[#FACC15]">
              <Sparkles className="w-3.5 h-3.5" />
              Capítulo 4 — Cena 2 Concluída!
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
              {HIKAWA_SCENE_SUBTITLE}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              <strong>Sailor Mars</strong> e <strong>Musa (Magic Winx)</strong> despertaram seus poderes e purificaram as Sementes das Trevas de <strong>Jadeite</strong> e do <strong>Minotauro de Magix</strong>!
              Agora as <strong>10 heroínas</strong> estão unidas (equipe inicial <strong>Nível 5</strong>) e a exploração livre pelo <strong>Mapa-Múndi (Overworld)</strong> com viagem rápida está oficialmente liberada.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenOverworldHook?.()}
                className="flex items-center gap-1.5 bg-gradient-to-r from-[#E5C97B] to-[#FACC15] hover:brightness-110 text-[#0B0F26] font-black text-xs sm:text-sm px-4 py-2 rounded-xl cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Overworld Liberado ▸
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('explore');
                }}
                className="flex items-center gap-1.5 bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-300/60 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Compass className="w-4 h-4 text-emerald-100" />
                Explorar (5 Heroínas)
              </button>
              <button
                type="button"
                onClick={() => setTransformPreviewQueue(hikawaBattleTransformQueue)}
                className="flex items-center gap-1.5 bg-rose-600/85 hover:bg-rose-500 border border-rose-300/60 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                Transformações (6q)
              </button>
              <button
                type="button"
                onClick={() => onOpenJournal(HIKAWA_JOURNAL_TEMPLATE_IDS)}
                className="flex items-center gap-1.5 bg-[#17204A] hover:bg-[#22306C] border border-[#E5C97B]/60 text-amber-100 font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Diário
              </button>
              <button
                type="button"
                onClick={onOpenGallery}
                className="flex items-center gap-1.5 bg-purple-900/85 hover:bg-purple-800 border border-purple-400/50 text-purple-100 font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Images className="w-4 h-4" />
                Galeria
              </button>
              <button
                type="button"
                onClick={() => {
                  setIntroIdx(0);
                  setPostIdx(0);
                  setStage('intro');
                }}
                className="flex items-center gap-1.5 bg-[#12183A] hover:bg-[#1B2552] border border-slate-600 text-slate-200 font-bold text-xs sm:text-sm px-3 py-2 rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Rever Cena
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Free-roam 4-direction HUD overlay (Minako, Bloom, Flora, Rei Hino, Musa) */}
      {stage === 'explore' && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-end justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl bg-[#0B0F26]/92 border border-[#E5C97B]/55 p-2 shadow-xl">
            <span className="text-[10px] font-black tracking-wider uppercase text-amber-300 px-1.5">
              Controlar:
            </span>
            {EXPLORE_4X4_CIVIL_ROSTER.map((entry) => {
              const active = exploreHero === entry.templateId;
              return (
                <button
                  key={entry.templateId}
                  type="button"
                  onClick={() => {
                    synthAudio.playSfx('select');
                    setExploreHero(entry.templateId);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-[#E5C97B] text-[#0B0F26] border-amber-200'
                      : 'bg-[#17204A] text-slate-100 border-slate-600 hover:border-amber-300/60'
                  }`}
                >
                  {entry.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setStage('done')}
              className="ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#12183A] hover:bg-[#1E295A] text-amber-200 border border-[#E5C97B]/40 cursor-pointer"
            >
              Voltar
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-[#0B0F26]/90 border border-slate-600/70 px-2.5 py-2 shadow-xl">
            <div className="grid grid-cols-3 gap-1">
              <div />
              <button
                type="button"
                aria-label="Mover para cima"
                onPointerDown={() => exploreKeysRef.current.add('arrowup')}
                onPointerUp={() => exploreKeysRef.current.delete('arrowup')}
                onPointerLeave={() => exploreKeysRef.current.delete('arrowup')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                aria-label="Mover para esquerda"
                onPointerDown={() => exploreKeysRef.current.add('arrowleft')}
                onPointerUp={() => exploreKeysRef.current.delete('arrowleft')}
                onPointerLeave={() => exploreKeysRef.current.delete('arrowleft')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ◀
              </button>
              <button
                type="button"
                aria-label="Mover para baixo"
                onPointerDown={() => exploreKeysRef.current.add('arrowdown')}
                onPointerUp={() => exploreKeysRef.current.delete('arrowdown')}
                onPointerLeave={() => exploreKeysRef.current.delete('arrowdown')}
                className="w-8 h-8 rounded-lg bg-[#17204A] hover:bg-[#25326E] text-white text-xs font-black border border-slate-500 cursor-pointer"
              >
                ▼
              </button>
              <button
                type="button"
                aria-label="Mover para direita"
                onPointerDown={() => exploreKeysRef.current.add('arrowright')}
                onPointerUp={() => exploreKeysRef.current.delete('arrowright')}
                onPointerLeave={() => exploreKeysRef.current.delete('arrowright')}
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

      {transformPreviewQueue && (
        <Ch4TransformSequenceOverlay
          queue={transformPreviewQueue}
          onComplete={() => setTransformPreviewQueue(null)}
        />
      )}
    </div>
  );
};
