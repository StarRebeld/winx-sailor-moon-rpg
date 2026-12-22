import React, { useEffect, useRef } from 'react';
import {
  BERYL_ORB_SHEET_URL,
  BUNNY_SLEEPING_HEAD_URL,
  CHARACTER_ASSETS,
  CLASSROOM_3A_SHEET_URL,
  ECONOMY_ICONS_SHEET_URL,
  FLOATING_WARDROBE_SHEET_URL,
  GALAXY_SPHERE_SHEET_URL,
  HANGING_UNIFORM_URL,
  MAP_ASSETS,
  PORTAL_CRASH_SHEET_URL,
  PROJECTILE_ASSETS,
  TOKYO_NPC_ASSETS,
  TOKYO_STREET_SIGNS_URL,
  TRANSFORM_ASSETS,
} from '../config/assetRegistry';
import {
  GALAXY_SPHERE_TILE,
  MAGIC_ORB_TILE,
} from '../game/scenarios';
import {
  BASE_5C_TRIGGERS,
  CENTRO_5A_TRIGGERS,
  CLASSROOM_3A_DESKS,
  CLASSROOM_3A_EMPTY_DESK_HEIGHT,
  CLASSROOM_3A_NPCS,
  CLASSROOM_3A_SEATED_DESK_IDS,
  CLASSROOM_3A_SEATED_STUDENT_HEIGHT,
  CLASSROOM_REUSABLE_EXIT_DOOR,
  CROWN_5B_TRIGGERS,
  HOUSE_1A_COORDS,
  HOUSE_1B_COORDS,
  PLAZA_2D_COORDS,
  SCENE_1A_25D,
  SCENE_1B_25D,
  SCENE_2A_25D,
  SCENE_2D_25D,
  SCENE_2E_25D,
  SCENE_3A_25D,
  SCHOOL_CH3_TRIGGERS,
  TOKYO_2C_EXITS,
  TOKYO_2C_NPCS,
  TOKYO_STREET_COORDS,
  ZENITH_4B_COORDS,
  getClassroomRoomSnacks,
  getDepthScale2A,
  computeClassroom3ASeatPlacement,
} from '../game/house25d';
import {
  findNearestInteractiveTokyoProp,
  getTokyoPropsForScene,
  isTokyoPropScene,
} from '../game/tokyoStreetProps';
import {
  EXPLORATION_CHARACTER_SCALE,
  computeNpcSpriteHeight,
  computeOverheadBarY,
  computeOverheadBubbleY,
  computeUnitBaseSpriteScale,
} from '../game/spriteScale';
import { isPassableTerrain } from '../game/tacticalLogic';
import type {
  ActiveProjectile,
  ExplorationRenderState,
  FloatingPopup,
  GridPoint,
  MapConfig,
  PrologueVisualState,
  TokyoNpcId,
  Unit,
} from '../game/types';
import {
  getCharacterSpriteSheet,
  getProjectileSpriteSheet,
  loadExternalImage,
} from './spriteGenerator';
import {
  getProcessedCharacterAssets,
  getProcessedClassroom3ASheet,
  getProcessedEconomyIcons,
  getProcessedEffectAssets,
  getProcessedFloatingWardrobeFrames,
  getProcessedPortalCrashFrames,
  getProcessedStandaloneIcon,
  getProcessedTokyoNpcSheets,
  getProcessedTokyoStreetProps,
  getProcessedTransformFrames,
  getProcessedTransformVfxFrames,
  getProcessedZenithEnemiesCache,
  resolveCharacterFrame,
} from './spriteProcessor';
import {
  renderAmbientFloatingParticles,
  renderAmbientSceneUnderlay,
} from './ambientEffects';
import {
  computeCanvasBackingSize,
  drawMagicBloomHalo,
  drawUnitDepthShadow,
  renderCinematicScreenOverlay,
  renderWorldKeyLightPool,
} from './hd25dLighting';
import {
  computeBattlePoseFeedback,
  getTrovaoSupremoCrossOffsets,
  isSixFrameMagentaVfx,
} from '../game/combatVfxHelpers';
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

export interface CameraTarget {
  x: number;
  y: number;
  zoom: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface CanvasRenderState {
  map: MapConfig;
  units: Unit[];
  selectedUnitId: string | null;
  hoveredTile: GridPoint | null;
  moveTiles: GridPoint[];
  attackTiles: GridPoint[];
  attackStyle?: 'melee' | 'skill';
  aoePreviewTiles: GridPoint[];
  threatTiles: GridPoint[];
  dangerZoneTiles?: GridPoint[];
  healTiles: GridPoint[];
  projectiles: ActiveProjectile[];
  popups: FloatingPopup[];
  gridOpacity: number;
  cameraTarget: CameraTarget;
  cameraZoomEnabled: boolean;
  shakeTrauma: number;
  isPrologue: boolean;
  prologueVisuals: PrologueVisualState;
  exploration?: ExplorationRenderState | null;
  particleBurstSignal: { id: number; x: number; y: number; color: string; count: number } | null;
  comboLinkSignal?: {
    id: number;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    until: number;
  } | null;
  solarFlashSignal?: {
    until: number;
    durationMs: number;
    alpha: number;
    color: string;
  } | null;
  impactFeedbackSignal?: {
    id: number;
    x: number;
    y: number;
    color: string;
    intensity: 'normal' | 'crit' | 'defeat' | 'heal';
    until: number;
    durationMs: number;
  } | null;
  hitstopUntil?: number;
}

interface TacticalBattleCanvasProps {
  renderStateRef: React.MutableRefObject<CanvasRenderState>;
  onTileClick: (tile: GridPoint) => void;
  onTileHover: (tile: GridPoint | null) => void;
  onWorldClick?: (worldPt: { x: number; y: number }) => void;
}

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 720;
const MAX_PARTICLES = 160;

export const TacticalBattleCanvas: React.FC<TacticalBattleCanvasProps> = ({
  renderStateRef,
  onTileClick,
  onTileHover,
  onWorldClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onTileClickRef = useRef(onTileClick);
  const onTileHoverRef = useRef(onTileHover);
  const onWorldClickRef = useRef(onWorldClick);
  onTileClickRef.current = onTileClick;
  onTileHoverRef.current = onTileHover;
  onWorldClickRef.current = onWorldClick;

  const camRef = useRef({
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT / 2,
    zoom: 1,
    trauma: 0,
  });

  const lastBurstIdRef = useRef<number>(0);
  const lastImpactIdRef = useRef<number>(0);
  const impactRingsRef = useRef<
    Array<{
      x: number;
      y: number;
      color: string;
      intensity: 'normal' | 'crit' | 'defeat' | 'heal';
      age: number;
      duration: number;
    }>
  >([]);

  // Pool de partículas pré-alocado (Zero-GC dentro do requestAnimationFrame)
  const particlesRef = useRef<Particle[]>(
    Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#FACC15',
    }))
  );
  const particleCursorRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let backingScaleX = 1;
    let backingScaleY = 1;
    const syncCanvasResolution = () => {
      const rect = canvas.getBoundingClientRect();
      const target = computeCanvasBackingSize(
        rect.width,
        rect.height,
        WORLD_WIDTH,
        WORLD_HEIGHT,
        window.devicePixelRatio || 1,
        Boolean(isCoarsePointer)
      );
      if (canvas.width !== target.width || canvas.height !== target.height) {
        canvas.width = target.width;
        canvas.height = target.height;
      }
      backingScaleX = canvas.width / WORLD_WIDTH;
      backingScaleY = canvas.height / WORLD_HEIGHT;
    };
    syncCanvasResolution();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncCanvasResolution())
        : null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', syncCanvasResolution);

    const bgCacheCanvas = document.createElement('canvas');
    bgCacheCanvas.width = WORLD_WIDTH;
    bgCacheCanvas.height = WORLD_HEIGHT;
    const bgCacheCtx = bgCacheCanvas.getContext('2d')!;
    const seatedHeroScratchCanvas = document.createElement('canvas');
    seatedHeroScratchCanvas.width = 360;
    seatedHeroScratchCanvas.height = 320;
    const seatedHeroScratchCtx = seatedHeroScratchCanvas.getContext('2d');
    let cachedBgKey = '';

    // Foreground upper staircase banister cutout for Scene 1A (keeps only wooden balusters/rails)
    const banisterClip = HOUSE_1A_COORDS.upperBanisterClip;
    const banisterCanvas = document.createElement('canvas');
    banisterCanvas.width = banisterClip.w;
    banisterCanvas.height = banisterClip.h;
    const banisterCtx = banisterCanvas.getContext('2d')!;
    let banisterReady = false;

    const spawnParticles = (wx: number, wy: number, color: string, count: number) => {
      const pool = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const idx = particleCursorRef.current % MAX_PARTICLES;
        particleCursorRef.current += 1;
        const p = pool[idx];
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed = 45 + Math.random() * 145;
        p.active = true;
        p.x = wx;
        p.y = wy;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 20;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.35;
        p.size = 2.5 + Math.random() * 3.5;
        p.color = color;
      }
    };

    const drawFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const state = renderStateRef.current;
      const isExplorationActive = Boolean(state.exploration?.active);
      // Exploração em 60 FPS lisos; batalha tática mantém ritmo suave sem saltos
      if (!isExplorationActive && rawDt < 0.028) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      try {
      lastTime = now;
      const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(rawDt, 0.05)) : 0;
      const effectiveMapId =
        state.exploration?.active && state.exploration.scene === '5a_centro'
          ? 'centro_toquio'
          : state.exploration?.active && state.exploration.scene === '5b_crown'
          ? 'salao_crown'
          : state.exploration?.active && state.exploration.scene === '5c_base'
          ? 'base_secreta'
          : state.map.id;
      const mapSlot = MAP_ASSETS[effectiveMapId] ?? MAP_ASSETS.salao_dourado;

      const gridProj = getTacticalGridProjection(state.map.id, {
        isPrologue: state.isPrologue,
        isExploration: isExplorationActive,
      });

      // Dispara partículas se houver novo evento
      if (
        state.particleBurstSignal &&
        state.particleBurstSignal.id !== lastBurstIdRef.current
      ) {
        lastBurstIdRef.current = state.particleBurstSignal.id;
        const burstWorld = gridCenterToWorld(
          { x: state.particleBurstSignal.x, y: state.particleBurstSignal.y },
          gridProj
        );
        spawnParticles(
          burstWorld.x,
          burstWorld.y,
          state.particleBurstSignal.color,
          state.particleBurstSignal.count
        );
      }

      // Dispara anel de choque / flash radial de impacto no alvo
      if (
        state.impactFeedbackSignal &&
        state.impactFeedbackSignal.id !== lastImpactIdRef.current
      ) {
        lastImpactIdRef.current = state.impactFeedbackSignal.id;
        const impactWorld = gridCenterToWorld(
          { x: state.impactFeedbackSignal.x, y: state.impactFeedbackSignal.y },
          gridProj
        );
        const rings = impactRingsRef.current;
        if (rings.length >= 8) rings.shift();
        rings.push({
          x: impactWorld.x,
          y: impactWorld.y,
          color: state.impactFeedbackSignal.color,
          intensity: state.impactFeedbackSignal.intensity,
          age: 0,
          duration: state.impactFeedbackSignal.durationMs / 1000,
        });
      }

      if (state.shakeTrauma > camRef.current.trauma) {
        camRef.current.trauma = prefersReducedMotion ? 0 : state.shakeTrauma;
      }
      state.shakeTrauma = 0;

      // Câmera suave com zoom adaptativo na exploração (preenchendo 100% da tela 16:9 sem sobras escuras)
      let targetZoom = state.cameraZoomEnabled ? state.cameraTarget.zoom : 1;
      let rawTargetX = state.cameraZoomEnabled ? state.cameraTarget.x : WORLD_WIDTH / 2;
      let rawTargetY = state.cameraZoomEnabled ? state.cameraTarget.y : WORLD_HEIGHT / 2;
      let boundsMinX = 0;
      let boundsMaxX = WORLD_WIDTH;
      let boundsMinY = 0;
      let boundsMaxY = WORLD_HEIGHT;

      if (isExplorationActive && state.exploration) {
        const bunnyUnit = state.units.find((u) => u.templateId === 'bunny_civil');
        if (state.exploration.scene === '1a_quarto') {
          targetZoom = SCENE_1A_25D.cameraZoom;
          boundsMinX = SCENE_1A_25D.cameraBounds.minX;
          boundsMaxX = SCENE_1A_25D.cameraBounds.maxX;
          boundsMinY = SCENE_1A_25D.cameraBounds.minY;
          boundsMaxY = SCENE_1A_25D.cameraBounds.maxY;
          if (state.exploration.stage === 'sleeping') {
            rawTargetX = HOUSE_1A_COORDS.sleepCamera.x;
            rawTargetY = HOUSE_1A_COORDS.sleepCamera.y;
          } else if (bunnyUnit) {
            rawTargetX =
              mapSlot.gridOffsetX + (bunnyUnit.renderX + 0.5) * mapSlot.tileSize;
            rawTargetY =
              mapSlot.gridOffsetY + (bunnyUnit.renderY + 0.5) * mapSlot.tileSize - 10;
          }
        } else if (state.exploration.scene === '1b_terreo') {
          targetZoom = SCENE_1B_25D.cameraZoom;
          boundsMinX = SCENE_1B_25D.cameraBounds.minX;
          boundsMaxX = SCENE_1B_25D.cameraBounds.maxX;
          boundsMinY = SCENE_1B_25D.cameraBounds.minY;
          boundsMaxY = SCENE_1B_25D.cameraBounds.maxY;
          if (bunnyUnit) {
            rawTargetX =
              mapSlot.gridOffsetX + (bunnyUnit.renderX + 0.5) * mapSlot.tileSize;
            rawTargetY =
              mapSlot.gridOffsetY + (bunnyUnit.renderY + 0.5) * mapSlot.tileSize - 8;
          }
        } else if (state.exploration.scene === '2d_praca') {
          targetZoom = SCENE_2D_25D.cameraZoom;
          boundsMinX = SCENE_2D_25D.cameraBounds.minX;
          boundsMaxX = SCENE_2D_25D.cameraBounds.maxX;
          boundsMinY = SCENE_2D_25D.cameraBounds.minY;
          boundsMaxY = SCENE_2D_25D.cameraBounds.maxY;
          const leaderUnit =
            state.exploration.activeLeader === 'stella'
              ? state.units.find((u) => u.templateId === 'stella_civil') ?? bunnyUnit
              : bunnyUnit;
          if (leaderUnit) {
            rawTargetX =
              mapSlot.gridOffsetX + (leaderUnit.renderX + 0.5) * mapSlot.tileSize;
            rawTargetY =
              mapSlot.gridOffsetY + (leaderUnit.renderY + 0.5) * mapSlot.tileSize - 14;
          }
        } else if (state.exploration.scene === '2e_escola') {
          targetZoom = SCENE_2E_25D.cameraZoom;
          boundsMinX = SCENE_2E_25D.cameraBounds.minX;
          boundsMaxX = SCENE_2E_25D.cameraBounds.maxX;
          boundsMinY = SCENE_2E_25D.cameraBounds.minY;
          boundsMaxY = SCENE_2E_25D.cameraBounds.maxY;
          const leaderUnit =
            state.exploration.activeLeader === 'stella'
              ? state.units.find((u) => u.templateId === 'stella_civil') ?? bunnyUnit
              : bunnyUnit;
          if (leaderUnit) {
            rawTargetX =
              mapSlot.gridOffsetX + (leaderUnit.renderX + 0.5) * mapSlot.tileSize;
            rawTargetY =
              mapSlot.gridOffsetY + (leaderUnit.renderY + 0.5) * mapSlot.tileSize - 14;
          }
        } else if (state.exploration.scene === '3a_sala') {
          targetZoom = SCENE_3A_25D.cameraZoom;
          boundsMinX = SCENE_3A_25D.cameraBounds.minX;
          boundsMaxX = SCENE_3A_25D.cameraBounds.maxX;
          boundsMinY = SCENE_3A_25D.cameraBounds.minY;
          boundsMaxY = SCENE_3A_25D.cameraBounds.maxY;
          if (bunnyUnit) {
            rawTargetX =
              mapSlot.gridOffsetX + (bunnyUnit.renderX + 0.5) * mapSlot.tileSize;
            rawTargetY =
              mapSlot.gridOffsetY + (bunnyUnit.renderY + 0.5) * mapSlot.tileSize - 10;
          }
        } else if (
          state.exploration.scene === '4a_zenite' ||
          state.exploration.scene === '4b_zenite' ||
          state.exploration.scene === '3b_hall' ||
          state.exploration.scene === '3b_corredor_1f' ||
          state.exploration.scene === '3b_corredor_2f' ||
          state.exploration.scene === '3c_patio' ||
          state.exploration.scene === '3d_telhado' ||
          state.exploration.scene === '5a_centro' ||
          state.exploration.scene === '5b_crown' ||
          state.exploration.scene === '5c_base'
        ) {
          targetZoom = 1;
          boundsMinX = 0;
          boundsMaxX = WORLD_WIDTH;
          boundsMinY = 0;
          boundsMaxY = WORLD_HEIGHT;
          rawTargetX = WORLD_WIDTH / 2;
          rawTargetY = WORLD_HEIGHT / 2;
        } else {
          targetZoom =
            state.exploration.stage === 'cutscene'
              ? state.cameraTarget.zoom
              : SCENE_2A_25D.cameraZoom;
          boundsMinX = SCENE_2A_25D.cameraBounds.minX;
          boundsMaxX = SCENE_2A_25D.cameraBounds.maxX;
          boundsMinY = SCENE_2A_25D.cameraBounds.minY;
          boundsMaxY = SCENE_2A_25D.cameraBounds.maxY;
          if (state.exploration.stage === 'cutscene') {
            rawTargetX = state.cameraTarget.x;
            rawTargetY = state.cameraTarget.y;
          } else {
            const leaderUnit =
              state.exploration.activeLeader === 'stella'
                ? state.units.find((u) => u.templateId === 'stella_civil') ?? bunnyUnit
                : bunnyUnit;
            if (leaderUnit) {
              rawTargetX =
                mapSlot.gridOffsetX + (leaderUnit.renderX + 0.5) * mapSlot.tileSize;
              rawTargetY =
                mapSlot.gridOffsetY + (leaderUnit.renderY + 0.5) * mapSlot.tileSize - 16;
            }
          }
        }
      } else if (state.map.id === 'rua_toquio_battle') {
        boundsMinX = SCENE_2A_25D.cameraBounds.minX;
        boundsMaxX = SCENE_2A_25D.cameraBounds.maxX;
        boundsMinY = SCENE_2A_25D.cameraBounds.minY;
        boundsMaxY = SCENE_2A_25D.cameraBounds.maxY;
      } else if (state.map.id === 'praca_comercial_battle') {
        boundsMinX = SCENE_2D_25D.cameraBounds.minX;
        boundsMaxX = SCENE_2D_25D.cameraBounds.maxX;
        boundsMinY = SCENE_2D_25D.cameraBounds.minY;
        boundsMaxY = SCENE_2D_25D.cameraBounds.maxY;
      } else if (state.map.id === 'plataforma_zenite_battle') {
        boundsMinX = 0;
        boundsMaxX = WORLD_WIDTH;
        boundsMinY = 0;
        boundsMaxY = WORLD_HEIGHT;
      }

      const halfViewW = WORLD_WIDTH / 2 / targetZoom;
      const halfViewH = WORLD_HEIGHT / 2 / targetZoom;
      const clampedMinX = boundsMinX + halfViewW;
      const clampedMaxX = boundsMaxX - halfViewW;
      const clampedMinY = boundsMinY + halfViewH;
      const clampedMaxY = boundsMaxY - halfViewH;

      const targetX =
        clampedMinX <= clampedMaxX
          ? Math.max(clampedMinX, Math.min(clampedMaxX, rawTargetX))
          : (boundsMinX + boundsMaxX) * 0.5;
      const targetY =
        clampedMinY <= clampedMaxY
          ? Math.max(clampedMinY, Math.min(clampedMaxY, rawTargetY))
          : (boundsMinY + boundsMaxY) * 0.5;

      const damp = 1 - Math.exp(-(isExplorationActive ? 9.5 : 7.5) * dt);
      camRef.current.x += (targetX - camRef.current.x) * damp;
      camRef.current.y += (targetY - camRef.current.y) * damp;
      camRef.current.zoom += (targetZoom - camRef.current.zoom) * damp;
      camRef.current.trauma = Math.max(0, camRef.current.trauma - dt * 1.9);

      const isHitstop =
        !prefersReducedMotion &&
        typeof state.hitstopUntil === 'number' &&
        now < state.hitstopUntil;
      const simDt = isHitstop ? 0 : dt;

      const shakePower = prefersReducedMotion
        ? 0
        : camRef.current.trauma * camRef.current.trauma;
      const shakeX = (Math.random() * 2 - 1) * 16 * shakePower;
      const shakeY = (Math.random() * 2 - 1) * 12 * shakePower;

      // Atualiza timers de animação das unidades (congela brevemente em hitstop para dar peso ao impacto)
      for (const u of state.units) {
        u.animTimer = Number.isFinite(u.animTimer) ? Math.max(0, u.animTimer + simDt) : 0;
        if (u.hitFlashTimer > 0) {
          u.hitFlashTimer = Math.max(0, u.hitFlashTimer - simDt);
        }
      }

      // Ajusta matriz HD DPR-aware mantendo coordenadas lógicas 1280x720 idênticas
      ctx.setTransform(backingScaleX, 0, 0, backingScaleY, 0, 0);
      ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.fillStyle = '#070918';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      ctx.save();
      // Aplica câmera suave centrada
      ctx.translate(WORLD_WIDTH / 2 + shakeX, WORLD_HEIGHT / 2 + shakeY);
      ctx.scale(camRef.current.zoom, camRef.current.zoom);
      ctx.translate(-camRef.current.x, -camRef.current.y);

      // 1. Fundo do cenário em cache 1280x720 (Salão Dourado da Galática ou Castelo da Rainha Beryl)
      const ox = mapSlot.gridOffsetX;
      const oy = mapSlot.gridOffsetY;
      const ts = mapSlot.tileSize;
      const th = mapSlot.tileHeight ?? mapSlot.tileSize;
      const cols = state.map.cols;
      const rows = state.map.rows;

      const bgImg = mapSlot.backgroundUrl
        ? loadExternalImage(mapSlot.backgroundUrl)
        : null;
      const nextBgKey = `${effectiveMapId}:${bgImg ? 'img' : 'proc'}`;
      if (cachedBgKey !== nextBgKey) {
        cachedBgKey = nextBgKey;
        banisterReady = false;
        bgCacheCtx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        if (bgImg) {
          bgCacheCtx.save();
          bgCacheCtx.imageSmoothingEnabled = false;
          bgCacheCtx.drawImage(bgImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
          bgCacheCtx.restore();
          if (state.map.id === 'quarto_bunny') {
            // Extrai apenas as ripas/balaústres de madeira do guarda-corpo superior da escada
            banisterCtx.clearRect(0, 0, banisterClip.w, banisterClip.h);
            banisterCtx.drawImage(
              bgCacheCanvas,
              banisterClip.x,
              banisterClip.y,
              banisterClip.w,
              banisterClip.h,
              0,
              0,
              banisterClip.w,
              banisterClip.h
            );
            const imgData = banisterCtx.getImageData(
              0,
              0,
              banisterClip.w,
              banisterClip.h
            );
            const data = imgData.data;
            for (let py = 0; py < banisterClip.h; py++) {
              for (let px = 0; px < banisterClip.w; px++) {
                const i = (py * banisterClip.w + px) * 4;
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                // Remove fundo claro da parede/piso para preservar só a madeira do corrimão/balaústres
                const isLightBg = r > 188 && g > 148 && b > 96;
                const isWoodFloor = py > 62 && r > 158 && g > 110 && b > 65;
                if (isLightBg || isWoodFloor) {
                  data[i + 3] = 0;
                }
              }
            }
            banisterCtx.putImageData(imgData, 0, 0);
            banisterReady = true;
          }
        } else if (state.map.id === 'castelo_beryl') {
          // Cenário 2: Caverna / Castelo Sombrio da Rainha Beryl em 2D top-down pixel art
          const grad = bgCacheCtx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
          grad.addColorStop(0, '#05020E');
          grad.addColorStop(0.35, '#170B2E');
          grad.addColorStop(1, '#070312');
          bgCacheCtx.fillStyle = grad;
          bgCacheCtx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const tx = ox + x * ts;
              const ty = oy + y * ts;
              const terrain = state.map.terrain[y][x];
              if (terrain === 'void_rift') {
                // Abismo com água escura e reflexos arcanos
                bgCacheCtx.fillStyle = '#04081A';
                bgCacheCtx.fillRect(tx, ty, ts, ts);
                bgCacheCtx.fillStyle = (x + y) % 2 === 0 ? '#0D1B3E' : '#08112B';
                bgCacheCtx.fillRect(tx + 4, ty + 6, ts - 8, 6);
                bgCacheCtx.fillStyle = 'rgba(56, 189, 248, 0.22)';
                bgCacheCtx.fillRect(tx + 10, ty + Math.floor(ts * 0.55), ts - 20, 3);
              } else if (terrain === 'wall') {
                bgCacheCtx.fillStyle = y <= 2 ? '#120824' : '#0B0518';
                bgCacheCtx.fillRect(tx, ty, ts, ts);
                bgCacheCtx.fillStyle = '#2A154D';
                bgCacheCtx.fillRect(tx + 3, ty + 3, ts - 6, 9);
                bgCacheCtx.fillStyle = '#4C1D95';
                bgCacheCtx.fillRect(tx + 8, ty + ts - 10, ts - 16, 4);
              } else if (terrain === 'throne') {
                bgCacheCtx.fillStyle = '#1E0D38';
                bgCacheCtx.fillRect(tx, ty, ts, ts);
                bgCacheCtx.fillStyle = '#4C1D95';
                bgCacheCtx.fillRect(tx + 6, ty + 4, ts - 12, ts - 8);
                bgCacheCtx.fillStyle = '#7E22CE';
                bgCacheCtx.fillRect(tx + 14, ty + 8, ts - 28, ts - 16);
                bgCacheCtx.fillStyle = x === 9 ? '#E879F9' : '#C084FC';
                bgCacheCtx.fillRect(tx + ts / 2 - 4, ty + 12, 8, 12);
              } else {
                const isCentralBridge = x >= 8 && x <= 10;
                const isDaisSteps = y === 3 && x >= 7 && x <= 11;
                bgCacheCtx.fillStyle = isDaisSteps
                  ? '#291547'
                  : isCentralBridge
                  ? '#23113D'
                  : (x + y) % 2 === 0
                  ? '#1A0E31'
                  : '#150B29';
                bgCacheCtx.fillRect(tx, ty, ts, ts);
                bgCacheCtx.strokeStyle = 'rgba(139, 92, 246, 0.14)';
                bgCacheCtx.strokeRect(tx + 1, ty + 1, ts - 2, ts - 2);

                if (isDaisSteps) {
                  // Degraus de pedra diante do trono
                  bgCacheCtx.fillStyle = '#3B1E66';
                  bgCacheCtx.fillRect(tx + 2, ty + 14, ts - 4, 4);
                  bgCacheCtx.fillRect(tx + 2, ty + 34, ts - 4, 4);
                }

                if (terrain === 'pillar') {
                  const isCrystal = x === 3 || x === 15 || (y === 3 && (x === 7 || x === 11));
                  if (isCrystal) {
                    // Cristais sombrios brilhantes
                    bgCacheCtx.fillStyle = '#3B0764';
                    bgCacheCtx.fillRect(tx + 12, ty + 18, ts - 24, ts - 24);
                    bgCacheCtx.fillStyle = '#9333EA';
                    bgCacheCtx.fillRect(tx + 18, ty + 10, ts - 36, ts - 18);
                    bgCacheCtx.fillStyle = '#E879F9';
                    bgCacheCtx.fillRect(tx + 24, ty + 14, 10, 18);
                  } else {
                    // Pilares de pedra sombria
                    bgCacheCtx.fillStyle = '#2E1065';
                    bgCacheCtx.fillRect(tx + 12, ty + 8, ts - 24, ts - 14);
                    bgCacheCtx.fillStyle = '#7E22CE';
                    bgCacheCtx.fillRect(tx + 16, ty + 12, ts - 32, 10);
                  }
                }
              }
            }
          }

          // Círculo rúnico central no piso de pedra (onde as Trix se posicionam)
          const rcx = ox + 9.5 * ts;
          const rcy = oy + 6.5 * ts;
          bgCacheCtx.save();
          bgCacheCtx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
          bgCacheCtx.lineWidth = 3;
          bgCacheCtx.beginPath();
          bgCacheCtx.ellipse(rcx, rcy, ts * 1.45, ts * 0.92, 0, 0, Math.PI * 2);
          bgCacheCtx.stroke();
          bgCacheCtx.strokeStyle = 'rgba(232, 121, 249, 0.35)';
          bgCacheCtx.lineWidth = 1.5;
          bgCacheCtx.beginPath();
          bgCacheCtx.ellipse(rcx, rcy, ts * 1.05, ts * 0.65, 0, 0, Math.PI * 2);
          bgCacheCtx.stroke();
          bgCacheCtx.restore();
        } else {
          const grad = bgCacheCtx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
          grad.addColorStop(0, '#1B1438');
          grad.addColorStop(0.5, '#2A1D4D');
          grad.addColorStop(1, '#120E29');
          bgCacheCtx.fillStyle = grad;
          bgCacheCtx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        }
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgCacheCanvas, 0, 0);
      ctx.restore();

      // 1A. Pool suave de luz principal 2.5D alinhado às fontes reais do cenário (sem alterar a arte original)
      renderWorldKeyLightPool(ctx, state.map.id, now);

      // 1B. Efeitos ambientais vivos nos mapas (chamas nos braseiros, cristais, selo mágico, luz solar e TV)
      renderAmbientSceneUnderlay(ctx, state.map.id, now, Boolean(bgImg));

      // 2. Grade tática alinhada exclusivamente sobre as áreas caminháveis do cenário (oculta em exploração livre)
      const isExploration = Boolean(state.exploration?.active);
      if (!isExploration) {
        const usePerspective = gridProj.mode === 'perspective';
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const terrain = state.map.terrain[y][x];
            const walkable = isPassableTerrain(terrain);

            if (!walkable) {
              if (
                !state.isPrologue &&
                state.hoveredTile &&
                state.hoveredTile.x === x &&
                state.hoveredTile.y === y
              ) {
                const blockedQuad = getTileQuad(x, y, gridProj, 0.04);
                traceQuadPath(ctx, blockedQuad);
                ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(251, 113, 133, 0.48)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }
              continue;
            }

            if (!state.isPrologue && terrain === 'star_rune') {
              const pulse = 0.14 + 0.06 * Math.sin(now * 0.003 + x);
              const runeQuad = getTileQuad(x, y, gridProj, 0.08);
              const runeCenter = gridCenterToWorld({ x, y }, gridProj);
              const runeLocal = getTileLocalSize(y, gridProj);
              traceQuadPath(ctx, runeQuad);
              if (state.map.id === 'castelo_beryl') {
                ctx.fillStyle = `rgba(168, 85, 247, ${pulse * 0.7})`;
                ctx.fill();
                ctx.strokeStyle = 'rgba(216, 180, 254, 0.34)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.ellipse(
                  runeCenter.x,
                  runeCenter.y,
                  runeLocal.width * 0.28,
                  runeLocal.height * 0.28,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
              } else {
                ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
                ctx.fill();
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.ellipse(
                  runeCenter.x,
                  runeCenter.y,
                  runeLocal.width * 0.28,
                  runeLocal.height * 0.28,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
              }
            }

            // Na projeção em perspectiva (Tóquio / Salão Dourado em batalha), a grade limpa é desenhada no passo 3
            if (usePerspective) continue;

            const tx = ox + x * ts;
            const ty = oy + y * ts;
            const gridAlpha = state.isPrologue
              ? state.gridOpacity * 0.24
              : state.gridOpacity * 0.5;
            ctx.strokeStyle =
              state.map.id === 'castelo_beryl'
                ? `rgba(192, 132, 252, ${gridAlpha})`
                : `rgba(254, 249, 195, ${gridAlpha})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(tx, ty, ts, ts);
          }
        }
      }

      // 2A. Rachaduras dimensionais no chão do Salão Dourado (Trigger 4+)
      if (state.map.id === 'salao_dourado' && state.prologueVisuals.cracksVisible) {
        const crackCenter = gridCenterToWorld(GALAXY_SPHERE_TILE, gridProj);
        const cx = crackCenter.x;
        const cy = crackCenter.y;
        const crackOffsets: Array<Array<[number, number]>> = [
          [
            [0, 0],
            [-45, 38],
            [-110, 62],
            [-185, 118],
          ],
          [
            [0, 0],
            [52, 34],
            [126, 76],
            [196, 128],
          ],
          [
            [0, 0],
            [-28, 72],
            [-64, 150],
            [-32, 232],
          ],
          [
            [0, 0],
            [36, 86],
            [72, 166],
            [42, 245],
          ],
          [
            [0, 0],
            [-95, -18],
            [-170, 12],
          ],
          [
            [0, 0],
            [92, -14],
            [172, 18],
          ],
        ];
        const shimmer = 0.65 + 0.35 * Math.sin(now * 0.01);
        ctx.save();
        for (const pts of crackOffsets) {
          ctx.beginPath();
          pts.forEach(([dx, dy], idx) => {
            if (idx === 0) ctx.moveTo(cx + dx, cy + dy);
            else ctx.lineTo(cx + dx, cy + dy);
          });
          ctx.strokeStyle = `rgba(168, 85, 247, ${0.75 * shimmer})`;
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.95 * shimmer})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2B. Objeto central da Cena 1 (Esfera Galáxia animada 1x4) ou Cena 2 (Orbe Mágico)
      if (state.map.id === 'salao_dourado') {
        const isChaos = state.prologueVisuals.sphereMode === 'elevated_chaos';
        const sphereBasePos = gridToWorld(
          GALAXY_SPHERE_TILE.x + 0.5,
          GALAXY_SPHERE_TILE.y + 0.36,
          gridProj
        );
        const gx = sphereBasePos.x;
        const floatY = Math.sin(now * 0.0038) * 4;
        const baseGy = sphereBasePos.y + floatY;
        const gy = isChaos
          ? baseGy - 22 + Math.sin(now * 0.016) * 4
          : baseGy;
        const pulse = 0.5 + 0.5 * Math.sin(now * (isChaos ? 0.018 : 0.0045));

        const sphereAnim = getProcessedEffectAssets('galaxy_sphere_loop', {
          sheetUrl: GALAXY_SPHERE_SHEET_URL,
          frames: 4,
          cellAligned: true,
        });

        // Sombra oval suave no altar abaixo da Esfera Galáxia flutuante
        const sphereShadowY = gridToWorld(
          GALAXY_SPHERE_TILE.x + 0.5,
          GALAXY_SPHERE_TILE.y + 0.64,
          gridProj
        ).y;
        const sphereShadowScale = isChaos ? 0.78 : 1 - (floatY + 4) * 0.015;
        ctx.save();
        ctx.translate(gx, sphereShadowY);
        ctx.scale(20 * sphereShadowScale, 7 * sphereShadowScale);
        const sShadow = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
        sShadow.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
        sShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sShadow;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Halo sutil aditivo + anel cósmico girando suavemente atrás da Esfera Galáxia original
        drawMagicBloomHalo(
          ctx,
          gx,
          gy,
          (isChaos ? 64 : 44) + pulse * 10,
          isChaos ? 'rgba(232, 121, 249, 0.52)' : 'rgba(250, 204, 21, 0.28)',
          isChaos ? 'rgba(255, 251, 235, 0.72)' : 'rgba(255, 251, 235, 0.36)',
          isChaos ? 0.9 : 0.72
        );
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(gx, gy);
        ctx.rotate(now * (isChaos ? 0.0022 : 0.0009));
        ctx.strokeStyle = isChaos
          ? `rgba(254, 240, 138, ${0.42 + pulse * 0.25})`
          : `rgba(254, 240, 138, ${0.22 + pulse * 0.14})`;
        ctx.lineWidth = isChaos ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, (isChaos ? 44 : 34), (isChaos ? 16 : 12), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Onda de choque caótica quando elevada no Trigger 4
        if (isChaos) {
          const ringR = 18 + ((now * 0.06) % 44);
          ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - ringR / 62)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(gx, gy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (sphereAnim && sphereAnim.frames.length > 0) {
          const fps = isChaos ? 10 : 6;
          const frameIdx =
            Math.floor((now / 1000) * fps) % sphereAnim.frames.length;
          const frameCanvas = sphereAnim.frames[frameIdx];
          const drawSize = isChaos ? ts * 1.48 : ts * 1.32;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            frameCanvas,
            gx - drawSize / 2,
            gy - drawSize / 2,
            drawSize,
            drawSize
          );
          ctx.restore();
        }

        const hoveringSphere =
          state.hoveredTile?.x === GALAXY_SPHERE_TILE.x &&
          state.hoveredTile?.y === GALAXY_SPHERE_TILE.y;
        if (hoveringSphere || state.isPrologue) {
          ctx.font = '700 10px "Cinzel", serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#070918';
          ctx.strokeText('Esfera Galáxia', gx, gy - 30);
          ctx.fillStyle = '#FEF08A';
          ctx.fillText('Esfera Galáxia', gx, gy - 30);
        }
      } else if (state.map.id === 'castelo_beryl' && !bgImg) {
        const mx = ox + (MAGIC_ORB_TILE.x + 0.5) * ts;
        const my = oy + (MAGIC_ORB_TILE.y + 0.5) * ts;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);

        // Pedestal sombrio apenas para fallback sem arte oficial
        ctx.fillStyle = '#311052';
        ctx.fillRect(mx - 14, my + 4, 28, 12);
        ctx.strokeStyle = '#A855F7';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx - 14, my + 4, 28, 12);

        const orbGlow = ctx.createRadialGradient(mx, my, 4, mx, my, 30 + pulse * 10);
        orbGlow.addColorStop(0, 'rgba(216, 180, 254, 0.95)');
        orbGlow.addColorStop(0.45, 'rgba(168, 85, 247, 0.65)');
        orbGlow.addColorStop(0.8, 'rgba(52, 211, 153, 0.2)');
        orbGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(mx, my, 30 + pulse * 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#A855F7';
        ctx.beginPath();
        ctx.arc(mx, my - 4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E9D5FF';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // 2C. Portais Dimensionais (Escuro nos Triggers 1, 5, 6 | Brilhante da Oportunidade nos Triggers 8, 9)
      if (!state.exploration?.active && state.prologueVisuals.portalTile) {
        const pt = state.prologueVisuals.portalTile;
        const portalPos = gridCenterToWorld(pt, gridProj);
        const px = portalPos.x;
        const py = portalPos.y;
        const isOpportunity = state.prologueVisuals.portalStyle === 'opportunity';
        const pPulse = 0.5 + 0.5 * Math.sin(now * 0.007);
        const outerR = (isOpportunity ? 38 : 30) + pPulse * 6;

        // Reflexo luminoso suave no piso sob o portal dimensional
        drawMagicBloomHalo(
          ctx,
          px,
          py + 4,
          outerR * 1.45,
          isOpportunity ? 'rgba(56, 189, 248, 0.34)' : 'rgba(147, 51, 234, 0.34)',
          isOpportunity ? 'rgba(254, 240, 138, 0.52)' : 'rgba(232, 121, 249, 0.44)',
          0.72
        );
        ctx.save();
        const grad = ctx.createRadialGradient(px, py, 4, px, py, outerR);
        if (isOpportunity) {
          grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
          grad.addColorStop(0.4, 'rgba(254, 240, 138, 0.9)');
          grad.addColorStop(0.75, 'rgba(56, 189, 248, 0.45)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          grad.addColorStop(0, 'rgba(232, 121, 249, 0.95)');
          grad.addColorStop(0.45, 'rgba(147, 51, 234, 0.75)');
          grad.addColorStop(0.8, 'rgba(88, 28, 135, 0.3)');
          grad.addColorStop(1, 'rgba(15, 5, 32, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(px, py, outerR, outerR * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(px, py);
        ctx.rotate(now * 0.003);
        ctx.strokeStyle = isOpportunity ? '#FFFFFF' : '#E879F9';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, isOpportunity ? 24 : 18, isOpportunity ? 13 : 10, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isOpportunity ? '#FFFBEB' : '#090314';
        ctx.beginPath();
        ctx.ellipse(0, 0, isOpportunity ? 14 : 10, isOpportunity ? 8 : 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2D. Elementos interativos da Exploração Livre (Capítulo 1, Parte 1)
      if (state.exploration?.active) {
        const exp = state.exploration;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

        if (exp.scene === '1a_quarto') {
          // Portas do guarda-roupa 2.5D (918, 140, 128x146) abrindo e fechando suavemente
          const wOpen = exp.wardrobeOpenProgress ?? 0;
          if (wOpen > 0.01) {
            const { x: wx, y: wy, w: ww, h: wh } = HOUSE_1A_COORDS.wardrobeDoors;
            const halfW = ww / 2;
            const doorW = Math.max(4, Math.round(halfW * (1 - wOpen * 0.85)));

            ctx.save();
            ctx.fillStyle = '#3B2318';
            ctx.fillRect(wx, wy, ww, wh);
            ctx.fillStyle = '#9A6B4A';
            ctx.fillRect(wx + 4, wy + 20, ww - 8, 4);
            if (exp.bunnyOutfit === 'pajama') {
              const uniformSprite = getProcessedStandaloneIcon(
                'hanging_uniform',
                HANGING_UNIFORM_URL,
                {
                  cleanEnclosedPockets: false,
                  edgeInset: 0,
                  floodMinWhite: 240,
                  floodMaxChroma: 14,
                  cleanCoolNeutralPockets: true,
                }
              );
              if (uniformSprite) {
                const targetH = 114;
                const targetW = Math.round(
                  targetH * (uniformSprite.width / uniformSprite.height)
                );
                const ux = Math.round(wx + halfW - targetW / 2);
                const uy = wy + 16;
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(uniformSprite, ux, uy, targetW, targetH);
              }
            }
            ctx.fillStyle = '#C99163';
            ctx.fillRect(wx, wy, doorW, wh);
            ctx.strokeStyle = '#6E4226';
            ctx.lineWidth = 2;
            ctx.strokeRect(wx, wy, doorW, wh);
            ctx.fillStyle = '#C99163';
            ctx.fillRect(wx + ww - doorW, wy, doorW, wh);
            ctx.strokeRect(wx + ww - doorW, wy, doorW, wh);
            ctx.restore();
          }

          // Static floating wardrobe label removed for cleaner Bedroom 1A diorama presentation

          // Indicação discreta da escada (sem círculo roxo/amarelo no chão)
          if (exp.stage === 'free_roam' && exp.bunnyOutfit === 'uniform') {
            const sx = 1040;
            const sy = 592;
            const bobY = Math.sin(now * 0.007) * 3;
            ctx.save();
            ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#070918';
            ctx.strokeText('Escada ↓', sx, sy + bobY);
            ctx.fillStyle = '#FEF08A';
            ctx.fillText('Escada ↓', sx, sy + bobY);
            ctx.restore();
          }

          // Bunny dormindo no travesseiro da cama rosa (248, 292) + Zzz + despertador vibrando (364, 260)
          if (exp.bunnyInBed) {
            const bx = HOUSE_1A_COORDS.sleepingHead.x;
            const by = HOUSE_1A_COORDS.sleepingHead.y;
            const headIcon = getProcessedStandaloneIcon(
              'bunny_sleeping_head',
              BUNNY_SLEEPING_HEAD_URL
            );

            ctx.save();
            if (headIcon) {
              ctx.imageSmoothingEnabled = false;
              const drawW = 70;
              const drawH = Math.round(
                drawW * (headIcon.height / Math.max(1, headIcon.width))
              );
              ctx.drawImage(
                headIcon,
                bx - drawW / 2,
                by - drawH * 0.5,
                drawW,
                drawH
              );
            } else {
              ctx.fillStyle = '#FACC15';
              ctx.beginPath();
              ctx.arc(bx, by - 4, 18, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#FDE4D2';
              ctx.beginPath();
              ctx.arc(bx, by - 1, 13, 0, Math.PI * 2);
              ctx.fill();
            }

            // Balão animado "Zzz" flutuando suavemente
            const zPhase = (now * 0.0014) % 1;
            const zy = by - 36 - zPhase * 22;
            ctx.globalAlpha = 1 - zPhase * 0.4;
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.beginPath();
            ctx.roundRect(bx + 18, zy - 16, 40, 22, 8);
            ctx.fill();
            ctx.strokeStyle = '#EC4899';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#BE185D';
            ctx.font = 'bold 12px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('Zzz', bx + 38, zy);
            ctx.restore();

            // Despertador redondo no criado-mudo vibrando até acordar
            const ax = HOUSE_1A_COORDS.alarmClock.x;
            const ay = HOUSE_1A_COORDS.alarmClock.y;
            const shakeX = Math.sin(now * 0.065) * 1.8;
            const shakeRot = Math.sin(now * 0.058) * 0.18;
            const ringPulse = Math.sin(now * 0.025) > 0;
            ctx.save();
            ctx.translate(ax + shakeX, ay);
            ctx.rotate(shakeRot);
            ctx.fillStyle = '#F43F5E';
            ctx.beginPath();
            ctx.arc(0, 0, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#FFFBEB';
            ctx.beginPath();
            ctx.arc(0, 0, 7.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.arc(-8, -9.5, 3.8, 0, Math.PI * 2);
            ctx.arc(8, -9.5, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -4.5);
            ctx.moveTo(0, 0);
            ctx.lineTo(3.8, 1.2);
            ctx.stroke();
            if (ringPulse) {
              ctx.strokeStyle = '#FEF08A';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(-15, -6, 6, Math.PI * 0.7, Math.PI * 1.3);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(15, -6, 6, -Math.PI * 0.3, Math.PI * 0.3);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (exp.scene === '1b_terreo') {
          const tx = HOUSE_1B_COORDS.toastPlate.x;
          const ty = HOUSE_1B_COORDS.toastPlate.y;
          if (!exp.toastPickedUp) {
            ctx.save();
            ctx.strokeStyle = `rgba(254, 240, 138, ${0.55 + pulse * 0.35})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(tx, ty + 2, 18, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else {
            // Após pegar, cobre suavemente o pão pintado no fundo com madeira + pratinho vazio
            ctx.save();
            ctx.fillStyle = '#C48F59';
            ctx.beginPath();
            ctx.ellipse(tx, ty + 1, 20, 11, -0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#F8FAFC';
            ctx.beginPath();
            ctx.ellipse(tx, ty + 1, 13, 6.5, -0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();
          }

          // Marcador discreto na TV CRT quando Bunny estiver por perto
          if (exp.stage === 'free_roam' && exp.nearbyPrompt === 'Assistir TV') {
            const tvX = HOUSE_1B_COORDS.tvScreen.x;
            const tvY = HOUSE_1B_COORDS.tvScreen.y - 36;
            ctx.save();
            ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#070918';
            ctx.strokeText('Assistir TV', tvX, tvY + Math.sin(now * 0.008) * 3);
            ctx.fillStyle = '#BAE6FD';
            ctx.fillText('Assistir TV', tvX, tvY + Math.sin(now * 0.008) * 3);
            ctx.restore();
          }
        } else if (exp.scene === '2a_tokyo') {
          // 1. Sombras dimensionais escuras se reunindo no cruzamento da rua (emboscada)
          const darkP = exp.darkAmbushProgress ?? 0;
          if (darkP > 0.01) {
            const ax = TOKYO_STREET_COORDS.ambushCenter.x;
            const ay = TOKYO_STREET_COORDS.ambushCenter.y;
            const maxRx = Math.max(2, 148 * darkP);
            const maxRy = Math.max(2, 52 * darkP);
            ctx.save();
            const shadowGrad = ctx.createRadialGradient(ax, ay, 8, ax, ay, Math.max(12, maxRx));
            shadowGrad.addColorStop(0, `rgba(10, 4, 24, ${(0.82 * darkP).toFixed(3)})`);
            shadowGrad.addColorStop(0.55, `rgba(88, 28, 135, ${(0.48 * darkP).toFixed(3)})`);
            shadowGrad.addColorStop(1, 'rgba(15, 5, 32, 0)');
            ctx.fillStyle = shadowGrad;
            ctx.beginPath();
            ctx.ellipse(ax, ay, maxRx, maxRy, -0.14, 0, Math.PI * 2);
            ctx.fill();

            // Tentáculos/ondas violetas girando no asfalto
            ctx.strokeStyle = `rgba(192, 132, 252, ${(0.55 * darkP * (0.7 + 0.3 * Math.sin(now * 0.007))).toFixed(3)})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(
              ax,
              ay,
              Math.max(12, maxRx * 0.72),
              Math.max(6, maxRy * 0.72),
              -0.14 + Math.sin(now * 0.004) * 0.08,
              0,
              Math.PI * 2
            );
            ctx.stroke();

            // Silhuetas/núcleos sombrios surgindo
            for (let i = 0; i < 3; i++) {
              const ox2 = ax + (i - 1) * 56 * darkP;
              const oy2 = ay + (i === 1 ? -10 : 8) * darkP;
              const r = Math.max(1, (10 + i * 2 + Math.sin(now * 0.008 + i * 2) * 3) * darkP);
              const og = ctx.createRadialGradient(ox2, oy2, 1, ox2, oy2, Math.max(2, r * 2.1));
              og.addColorStop(0, `rgba(216, 180, 254, ${(0.65 * darkP).toFixed(3)})`);
              og.addColorStop(0.45, `rgba(88, 28, 135, ${(0.72 * darkP).toFixed(3)})`);
              og.addColorStop(1, 'rgba(9, 3, 20, 0)');
              ctx.fillStyle = og;
              ctx.beginPath();
              ctx.arc(ox2, oy2, Math.max(2, r * 2.1), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // 1B. Marcadores discretos das 3 saídas na Cena 2C (Rua das Cerejeiras)
          if (exp.scene2CMode && exp.stage === 'free_roam') {
            const drawSignPill = (
              sx: number,
              sy: number,
              label: string,
              borderColor: string,
              textColor: string,
              glowRgb: string,
              bobAxis: 'x' | 'y' = 'x'
            ) => {
              const p = 0.5 + 0.5 * Math.sin(now * 0.005);
              const bob = Math.sin(now * 0.006) * 3.5;
              ctx.save();
              const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 48);
              g.addColorStop(0, `rgba(${glowRgb}, ${(0.34 + p * 0.16).toFixed(3)})`);
              g.addColorStop(1, `rgba(${glowRgb}, 0)`);
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.ellipse(sx, sy, 48, 18, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = `rgba(${glowRgb}, ${(0.58 + p * 0.3).toFixed(3)})`;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.ellipse(sx, sy, 30 + p * 5, 11 + p * 2, 0, 0, Math.PI * 2);
              ctx.stroke();

              ctx.font = 'bold 11px "Fredoka", "Quicksand", sans-serif';
              const textW = ctx.measureText(label).width;
              const pillW = Math.max(76, textW + 20);
              const oxSign = bobAxis === 'x' ? bob : 0;
              const oySign = bobAxis === 'y' ? bob : 0;
              ctx.translate(sx + oxSign, sy - 30 + oySign);
              ctx.fillStyle = 'rgba(11, 15, 38, 0.88)';
              ctx.strokeStyle = borderColor;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(-pillW / 2, -12, pillW, 24, 7);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = textColor;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, 0, 0.5);
              ctx.restore();
            };

            // Saída Direita: Praça Comercial (farm opcional de XP)
            drawSignPill(
              TOKYO_2C_EXITS.plazaRight.signPos.x,
              TOKYO_2C_EXITS.plazaRight.signPos.y,
              'Praça Comercial →',
              'rgba(110, 231, 183, 0.9)',
              '#A7F3D0',
              '52, 211, 153',
              'x'
            );
            // Saída Inferior Esquerda: Casa Tsukino (bloqueada pela Luna)
            drawSignPill(
              TOKYO_2C_EXITS.homeBlocked.signPos.x,
              TOKYO_2C_EXITS.homeBlocked.signPos.y,
              'Casa (Bloqueado)',
              'rgba(251, 113, 133, 0.85)',
              '#FECDD3',
              '244, 63, 94',
              'y'
            );
          }

          // 2. Portal dimensional dourado-alaranjado no céu acima da avenida
          if (exp.skyPortal && exp.skyPortal.progress > 0.01) {
            const sp = exp.skyPortal;
            const pScale = Math.max(0.05, Math.min(1.15, sp.progress));
            const prx = Math.max(2, (76 + Math.sin(now * 0.012) * 5) * pScale);
            const pry = Math.max(2, (32 + Math.sin(now * 0.01) * 3) * pScale);
            const outerR = Math.max(4, prx * 2.1);
            const innerR = Math.min(8, outerR * 0.25);
            ctx.save();
            ctx.translate(sp.x, sp.y);
            ctx.globalCompositeOperation = 'lighter';

            const outerBloom = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
            outerBloom.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * pScale).toFixed(3)})`);
            outerBloom.addColorStop(0.28, `rgba(253, 224, 71, ${(0.78 * pScale).toFixed(3)})`);
            outerBloom.addColorStop(0.62, `rgba(249, 115, 22, ${(0.45 * pScale).toFixed(3)})`);
            outerBloom.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = outerBloom;
            ctx.beginPath();
            ctx.ellipse(0, 0, outerR, Math.max(2, pry * 2.2), 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.rotate(now * 0.004);
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, prx, pry, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.rotate(-now * 0.007);
            ctx.strokeStyle = '#FB923C';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, 0, Math.max(1, prx * 0.72), Math.max(1, pry * 0.72), 0.2, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#FFFBEB';
            ctx.beginPath();
            ctx.ellipse(0, 0, Math.max(1, prx * 0.42), Math.max(1, pry * 0.42), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // 3. Efeito de garras/arranhão vermelho quando a Luna ataca
          if (exp.scratchEffect && exp.scratchEffect.progress > 0 && exp.scratchEffect.progress < 1) {
            const sc = exp.scratchEffect;
            const alpha = Math.sin(sc.progress * Math.PI);
            ctx.save();
            ctx.translate(sc.x, sc.y);
            ctx.rotate(-0.42);
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            for (let k = -1; k <= 1; k++) {
              ctx.strokeStyle = k === 0 ? '#FFFFFF' : '#FB7185';
              ctx.lineWidth = k === 0 ? 3.5 : 2.5;
              ctx.beginPath();
              ctx.moveTo(-28 + k * 7, -24 + sc.progress * 10);
              ctx.quadraticCurveTo(0 + k * 4, 2, 22 + k * 6, 28);
              ctx.stroke();
            }
            ctx.restore();
          }

          // 4. Sinal de susto ("!") cômico sobre a personagem
          if (exp.alertMark && exp.alertMark.progress > 0 && exp.alertMark.progress < 1) {
            const am = exp.alertMark;
            const pop = 0.75 + Math.sin(am.progress * Math.PI) * 0.4;
            ctx.save();
            ctx.translate(am.x, am.y - am.progress * 14);
            ctx.scale(pop, pop);
            ctx.font = '800 28px "Cinzel", serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 4.5;
            ctx.strokeStyle = '#070918';
            ctx.strokeText(am.text, 0, 0);
            ctx.fillStyle = '#FACC15';
            ctx.fillText(am.text, 0, 0);
            ctx.restore();
          }
        } else if (exp.scene === '2d_praca' && exp.stage === 'free_roam') {
          // Marcador discreto de retorno livre para a Rua das Cerejeiras (Cena 2C)
          const sx = PLAZA_2D_COORDS.returnExitTo2C.signPos.x;
          const sy = PLAZA_2D_COORDS.returnExitTo2C.signPos.y;
          const p = 0.5 + 0.5 * Math.sin(now * 0.005);
          const bob = Math.sin(now * 0.006) * 3.5;
          ctx.save();
          const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 48);
          g.addColorStop(0, `rgba(110, 231, 183, ${(0.34 + p * 0.16).toFixed(3)})`);
          g.addColorStop(1, 'rgba(110, 231, 183, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 48, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(110, 231, 183, ${(0.6 + p * 0.3).toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 30 + p * 5, 11 + p * 2, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.font = 'bold 11px "Fredoka", "Quicksand", sans-serif';
          const label = '← Rua das Cerejeiras';
          const pillW = Math.max(92, ctx.measureText(label).width + 20);
          ctx.translate(sx + bob, sy - 30);
          ctx.fillStyle = 'rgba(11, 15, 38, 0.88)';
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(-pillW / 2, -12, pillW, 24, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#A7F3D0';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 0.5);
          ctx.restore();
        }
      }

      // 3. Casas de Alcance Tático (Azul = Movimento, Vermelho = Ataque, Verde = Cura)
      const pulseAlpha = 0.08 * Math.sin(now * 0.005);

      const drawTileOverlay = (
        tiles: GridPoint[],
        fill: string,
        stroke: string
      ) => {
        for (const t of tiles) {
          const outerQuad = getTileQuad(t.x, t.y, gridProj, 0.035);
          const innerQuad = getTileQuad(t.x, t.y, gridProj, 0.06);
          traceQuadPath(ctx, outerQuad);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2;
          traceQuadPath(ctx, innerQuad);
          ctx.stroke();
          // Brilho interno sutil na borda superior para visual diegético 2.5D
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(innerQuad[0].x, innerQuad[0].y + 1);
          ctx.lineTo(innerQuad[1].x, innerQuad[1].y + 1);
          ctx.stroke();
        }
      };

      if (!isExploration) {
        const showZenithGrid = state.map.id === 'plataforma_zenite_battle';
        const showTokyoGrid =
          state.map.id === 'rua_toquio_battle' ||
          state.map.id === 'praca_comercial_battle' ||
          showZenithGrid;
        const showGoldenGrid = state.map.id === 'salao_dourado' && !state.isPrologue;
        if (showTokyoGrid) {
          ctx.save();
          // Fundo translúcido em perspectiva 2.5D demarcando a arena 10x6
          const arenaQuad = getRegionQuad(0, 0, cols, rows, gridProj);
          traceQuadPath(ctx, arenaQuad);
          ctx.fillStyle = showZenithGrid
            ? 'rgba(14, 116, 144, 0.09)'
            : 'rgba(30, 27, 46, 0.11)';
          ctx.fill();
          ctx.strokeStyle = showZenithGrid
            ? 'rgba(103, 232, 249, 0.45)'
            : 'rgba(254, 249, 195, 0.48)';
          ctx.lineWidth = showZenithGrid ? 1.35 : 1.25;
          for (let gy = 0; gy <= rows; gy++) {
            const p0 = gridToWorld(0, gy, gridProj);
            const p1 = gridToWorld(cols, gy, gridProj);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
          for (let gx = 0; gx <= cols; gx++) {
            const p0 = gridToWorld(gx, 0, gridProj);
            const p1 = gridToWorld(gx, rows, gridProj);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
          traceQuadPath(ctx, arenaQuad);
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        } else if (showGoldenGrid) {
          // Grade tática dourada em perspectiva 2.5D cobrindo todo o salão caminhável
          ctx.save();
          const lineAlpha = Math.max(0.52, Math.min(0.9, state.gridOpacity * 1.4));
          for (let gy = 0; gy < rows; gy++) {
            for (let gx = 0; gx < cols; gx++) {
              if (!isPassableTerrain(state.map.terrain[gy][gx])) continue;
              const isMainArena = gx >= 5 && gx <= 14 && gy >= 3 && gy <= 8;
              const cellQuad = getTileQuad(gx, gy, gridProj, 0.015);
              traceQuadPath(ctx, cellQuad);
              ctx.fillStyle = isMainArena
                ? 'rgba(254, 243, 199, 0.09)'
                : 'rgba(15, 23, 42, 0.06)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(10, 12, 28, 0.34)';
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.strokeStyle = isMainArena
                ? `rgba(253, 224, 71, ${lineAlpha.toFixed(3)})`
                : `rgba(254, 243, 199, ${(lineAlpha * 0.62).toFixed(3)})`;
              ctx.lineWidth = isMainArena ? 1.45 : 1.05;
              ctx.stroke();
            }
          }
          // Moldura em perspectiva destacando a arena central 10x6 do Salão Dourado
          const mainArenaQuad = getRegionQuad(5, 3, 15, 9, gridProj);
          traceQuadPath(ctx, mainArenaQuad);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.76)';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();
        }
        if (state.dangerZoneTiles && state.dangerZoneTiles.length > 0) {
          drawTileOverlay(
            state.dangerZoneTiles,
            `rgba(225, 29, 72, ${0.14 + pulseAlpha * 0.28})`,
            'rgba(251, 113, 133, 0.42)'
          );
        }
        drawTileOverlay(
          state.threatTiles,
          `rgba(244, 63, 94, ${0.18 + pulseAlpha * 0.4})`,
          'rgba(251, 113, 133, 0.55)'
        );
        drawTileOverlay(
          state.moveTiles,
          `rgba(56, 189, 248, ${0.32 + pulseAlpha})`,
          'rgba(125, 211, 252, 0.92)'
        );
        drawTileOverlay(
          state.attackTiles,
          state.attackStyle === 'skill'
            ? `rgba(168, 85, 247, ${0.38 + pulseAlpha})`
            : `rgba(239, 68, 68, ${0.38 + pulseAlpha})`,
          state.attackStyle === 'skill'
            ? 'rgba(253, 224, 71, 0.96)'
            : 'rgba(252, 165, 165, 0.95)'
        );
        drawTileOverlay(
          state.aoePreviewTiles,
          `rgba(245, 158, 11, ${0.48 + pulseAlpha})`,
          'rgba(254, 240, 138, 0.98)'
        );
        drawTileOverlay(
          state.healTiles,
          `rgba(16, 185, 129, ${0.36 + pulseAlpha})`,
          'rgba(110, 231, 183, 0.95)'
        );
      }

      // Cursor da casa selecionada / hover (apenas em combate)
      if (!state.isPrologue && !isExploration && state.hoveredTile) {
        const hoverQuad = getTileQuad(
          state.hoveredTile.x,
          state.hoveredTile.y,
          gridProj,
          0.03
        );
        traceQuadPath(ctx, hoverQuad);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // 4. Ordenar unidades por Y para profundidade top-down limpa
      const drawBerylPedestalOrb = () => {
        if (state.map.id !== 'castelo_beryl' || !bgImg) return;
        // Sombra oval suave sob o Orbe Cósmico no topo do pedestal de pedra
        const mx = 640;
        const pedestalTopY = 182;
        const floatY = Math.sin(now * 0.0038) * 2.0;
        const my = 171 + floatY;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);
        const isVision = state.prologueVisuals.orbVisionsActive;

        const orbAnim = getProcessedEffectAssets('beryl_cosmic_orb_loop', {
          sheetUrl: BERYL_ORB_SHEET_URL,
          frames: 4,
          cellAligned: true,
        });

        ctx.save();
        ctx.translate(mx, pedestalTopY + 1);
        ctx.scale(11, 3.5);
        const pShadow = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
        pShadow.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
        pShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pShadow;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Aura compacta aditiva + anel luminoso delicado atrás do Orbe Cósmico original
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glowR = (isVision ? 32 : 24) + pulse * 5;
        const orbGlow = ctx.createRadialGradient(mx, my, 1.5, mx, my, glowR);
        orbGlow.addColorStop(0, isVision ? 'rgba(245, 208, 254, 0.78)' : 'rgba(233, 213, 255, 0.54)');
        orbGlow.addColorStop(0.5, isVision ? 'rgba(192, 132, 252, 0.48)' : 'rgba(168, 85, 247, 0.30)');
        orbGlow.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(mx, my, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(245, 208, 254, ${0.28 + pulse * 0.24})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(mx, pedestalTopY + 1, 14 + pulse * 2.5, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (orbAnim && orbAnim.frames.length > 0) {
          const fps = isVision ? 7 : 6;
          const frameIdx = Math.floor((now / 1000) * fps) % orbAnim.frames.length;
          const frameCanvas = orbAnim.frames[frameIdx];
          const drawSize = isVision ? 52 : 44;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            frameCanvas,
            mx - drawSize / 2,
            my - drawSize / 2,
            drawSize,
            drawSize
          );
          ctx.restore();
        }

        // Visões dimensionais ao redor do Orbe Cósmico (Trigger 7+) sem cobrir o rosto da Rainha Beryl
        if (isVision) {
          const visions = [
            { dx: -44, dy: -6, c1: '#38BDF8', c2: '#FEF08A' },
            { dx: 44, dy: -6, c1: '#34D399', c2: '#C084FC' },
          ];
          visions.forEach((v, idx) => {
            const vx = mx + v.dx;
            const vy = my + v.dy + Math.sin(now * 0.004 + idx) * 2.5;
            ctx.save();
            ctx.fillStyle = 'rgba(15, 10, 35, 0.88)';
            ctx.beginPath();
            ctx.ellipse(vx, vy, 11, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = v.c1;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = v.c2;
            ctx.beginPath();
            ctx.ellipse(vx, vy, 5, 7.5, now * 0.003 + idx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        }
      };

      const footOffsetY = th < ts ? Math.round(th * 0.34) : 20;
      const getUnitFeetPos = (renderX: number, renderY: number) => {
        if (gridProj.mode === 'perspective') {
          return gridToWorld(renderX + 0.5, renderY + 0.8, gridProj);
        }
        return {
          x: ox + (renderX + 0.5) * ts,
          y: oy + (renderY + 0.5) * th + footOffsetY,
        };
      };
      const sortedUnits = [...state.units].sort((a, b) => {
        return getUnitFeetPos(a.renderX, a.renderY).y - getUnitFeetPos(b.renderX, b.renderY).y;
      });
      let berylOrbDrawn = false;

      // Scene 2C post-battle Tokyo street stall & 4 NPCs (interleaved in exact Y-depth sort order)
      const npcState2C =
        isExploration &&
        state.exploration?.scene === '2a_tokyo' &&
        state.exploration.scene2CMode
          ? state.exploration.tokyoNpcState ?? null
          : null;
      const plazaMonsters2D =
        isExploration && state.exploration?.scene === '2d_praca'
          ? state.exploration.plazaMonsters ?? null
          : null;
      const isCh3SchoolScene =
        isExploration &&
        (state.exploration?.scene === '3b_hall' ||
          state.exploration?.scene === '3b_corredor_1f' ||
          state.exploration?.scene === '3b_corredor_2f' ||
          state.exploration?.scene === '3c_patio' ||
          state.exploration?.scene === '3d_telhado');
      const isCrownArcScene =
        isExploration &&
        (state.exploration?.scene === '5a_centro' ||
          state.exploration?.scene === '5b_crown' ||
          state.exploration?.scene === '5c_base');
      const schoolStudents2E =
        isExploration &&
        (state.exploration?.scene === '2e_escola' ||
          isCh3SchoolScene ||
          state.exploration?.scene === '5a_centro')
          ? state.exploration?.schoolStudents ?? null
          : null;
      const isClassroom3A = isExploration && state.exploration?.scene === '3a_sala';
      const classroomSheet3A = isClassroom3A
        ? getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL)
        : null;
      let seatedBunnyReady = false;
      let seatedStellaReady = false;
      const npcSheets2C =
        npcState2C || schoolStudents2E
          ? getProcessedTokyoNpcSheets(TOKYO_NPC_ASSETS.sheet1Url, TOKYO_NPC_ASSETS.sheet2Url)
          : null;

      interface TokyoDrawable {
        sortY: number;
        draw: () => void;
      }
      const drawNpcSpeechBubble = (bx: number, by: number, active: boolean) => {
        const bob = Math.sin(now * 0.0065) * 3;
        ctx.save();
        ctx.translate(bx, by + bob);
        ctx.fillStyle = active ? 'rgba(250, 204, 21, 0.96)' : 'rgba(11, 15, 38, 0.92)';
        ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-18, -14, 36, 22, 10);
        ctx.fill();
        ctx.stroke();
        // Little downward tail
        ctx.beginPath();
        ctx.moveTo(-4, 7);
        ctx.lineTo(0, 12);
        ctx.lineTo(4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Three crisp animated dots "..."
        for (let i = 0; i < 3; i++) {
          const dotAlpha = 0.45 + 0.55 * Math.max(0, Math.sin(now * 0.008 - i * 0.9));
          ctx.fillStyle = active
            ? `rgba(11, 15, 38, ${dotAlpha.toFixed(2)})`
            : `rgba(254, 240, 138, ${dotAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(-8 + i * 8, -3, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      const drawNpcSprite = (
        img: HTMLCanvasElement,
        x: number,
        y: number,
        targetHeight: number,
        flipX = false,
        shadowRx = 18,
        shadowRy = 6.5,
        npcId?: TokyoNpcId,
        isCharacter = true
      ) => {
        const dScale = getDepthScale2A(y);
        const charMult = isCharacter ? EXPLORATION_CHARACTER_SCALE : 1;
        const h = computeNpcSpriteHeight(targetHeight, isCharacter) * dScale;
        const w = (img.width / Math.max(1, img.height)) * h;
        drawUnitDepthShadow(
          ctx,
          state.map.id,
          x,
          y,
          shadowRx * dScale * (isCharacter ? 1 + (charMult - 1) * 0.55 : 1),
          shadowRy * dScale * (isCharacter ? 1 + (charMult - 1) * 0.55 : 1),
          true
        );
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.translate(x, y);
        if (flipX) ctx.scale(-1, 1);
        ctx.drawImage(img, -w / 2, -h, w, h);
        ctx.restore();

        if (npcId && npcState2C?.nearbyNpcId === npcId && !npcState2C.activeNpcId) {
          drawNpcSpeechBubble(x, computeOverheadBubbleY(y, h, 10), true);
        }
      };

      const tokyoDrawQueue: TokyoDrawable[] = [];
      if (npcState2C && npcSheets2C) {
        // 1. Banca de Rua Japonesa (estrutura fixa — mantém tamanho original)
        tokyoDrawQueue.push({
          sortY: TOKYO_2C_NPCS.stall.y,
          draw: () =>
            drawNpcSprite(
              npcSheets2C.stall,
              TOKYO_2C_NPCS.stall.x,
              TOKYO_2C_NPCS.stall.y,
              96,
              false,
              46,
              14,
              undefined,
              false
            ),
        });

        // 2. Vendedor da Banca (Image 1, Row 2 + R3C2)
        tokyoDrawQueue.push({
          sortY: TOKYO_2C_NPCS.vendor.y,
          draw: () => {
            let vFrame = npcSheets2C.vendor[0];
            if (npcState2C.vendorMood === 'offer') {
              vFrame = npcSheets2C.vendor[2];
            } else if (npcState2C.vendorMood === 'smile') {
              vFrame = npcSheets2C.vendorSmile;
            } else if (npcState2C.vendorMood === 'wave') {
              vFrame =
                Math.floor(now / 380) % 2 === 0
                  ? npcSheets2C.vendor[0]
                  : npcSheets2C.vendor[1];
            }
            drawNpcSprite(
              vFrame,
              TOKYO_2C_NPCS.vendor.x,
              TOKYO_2C_NPCS.vendor.y,
              76,
              false,
              18,
              6.5,
              'vendor'
            );
          },
        });

        // 3. Naru Osaka (Image 1, Row 1)
        tokyoDrawQueue.push({
          sortY: TOKYO_2C_NPCS.naru.y,
          draw: () => {
            const nFrame =
              npcState2C.activeNpcId === 'naru'
                ? npcSheets2C.naru[2]
                : npcSheets2C.naru[0];
            drawNpcSprite(
              nFrame,
              TOKYO_2C_NPCS.naru.x,
              TOKYO_2C_NPCS.naru.y,
              76,
              false,
              18,
              6.5,
              'naru'
            );
          },
        });

        // 4. Estudante Apressado (Image 2, Row 1 + Row 3)
        tokyoDrawQueue.push({
          sortY: npcState2C.student.y,
          draw: () => {
            const st = npcState2C.student;
            let sFrame = npcSheets2C.student[0];
            let sFlip = false;
            if (st.moving && npcState2C.activeNpcId !== 'student') {
              if (st.dir === 'up') {
                sFrame = npcSheets2C.studentBack;
              } else {
                const cycle = Math.floor(st.animPhase * 4) % 3;
                sFrame =
                  cycle === 0
                    ? npcSheets2C.student[2]
                    : cycle === 1
                    ? npcSheets2C.studentSide
                    : npcSheets2C.student[1];
                sFlip = st.dir === 'left';
              }
            }
            drawNpcSprite(sFrame, st.x, st.y, 76, sFlip, 17, 6.2, 'student');
          },
        });

        // 5. Moradora Curiosa (Image 2, Row 2)
        tokyoDrawQueue.push({
          sortY: TOKYO_2C_NPCS.citizen.y,
          draw: () => {
            const cFrame =
              npcState2C.activeNpcId === 'citizen'
                ? npcSheets2C.citizen[2]
                : Math.floor(now / 1550) % 2 === 0
                ? npcSheets2C.citizen[0]
                : npcSheets2C.citizen[1];
            drawNpcSprite(
              cFrame,
              TOKYO_2C_NPCS.citizen.x,
              TOKYO_2C_NPCS.citizen.y,
              74,
              false,
              17,
              6.2,
              'citizen'
            );
          },
        });

        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      } else if (plazaMonsters2D && plazaMonsters2D.length > 0) {
        const fiendSlot = CHARACTER_ASSETS.shadow_fiend;
        const fiendBundle = fiendSlot?.spriteBundle
          ? getProcessedCharacterAssets('shadow_fiend', fiendSlot.spriteBundle)
          : null;
        for (const mob of plazaMonsters2D) {
          if (mob.defeated) continue;
          tokyoDrawQueue.push({
            sortY: mob.y,
            draw: () => {
              const dScale = getDepthScale2A(mob.y);
              const mobVisualScale = dScale * EXPLORATION_CHARACTER_SCALE;
              const mobShadowScale = dScale * (1 + (EXPLORATION_CHARACTER_SCALE - 1) * 0.55);
              const pulse = 0.5 + 0.5 * Math.sin(now * 0.007 + mob.x * 0.02);
              // Sombra + anel carmesim discreto no chão marcando a área de encontro
              drawUnitDepthShadow(
                ctx,
                state.map.id,
                mob.x,
                mob.y,
                20 * mobShadowScale,
                7.5 * mobShadowScale,
                true
              );
              ctx.save();
              ctx.fillStyle = `rgba(244, 63, 94, ${(0.1 + pulse * 0.06).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(mob.x, mob.y - 1, 24 * mobShadowScale, 9 * mobShadowScale, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = `rgba(251, 113, 133, ${(0.55 + pulse * 0.28).toFixed(3)})`;
              ctx.lineWidth = 1.7;
              ctx.stroke();
              ctx.restore();

              if (fiendBundle) {
                const resolved = resolveCharacterFrame(
                  fiendBundle,
                  'walk',
                  mob.dir,
                  mob.animPhase
                );
                const drawW = Math.round(80 * 1.18 * mobVisualScale);
                const drawH = Math.round(75 * 1.18 * mobVisualScale);
                const scX = drawW / fiendBundle.frameWidth;
                const scY = drawH / fiendBundle.frameHeight;
                ctx.save();
                ctx.imageSmoothingEnabled = Boolean(fiendBundle.smoothRender);
                if (fiendBundle.smoothRender) ctx.imageSmoothingQuality = 'high';
                ctx.translate(mob.x, mob.y);
                if (resolved.flipX) ctx.scale(-1, 1);
                if (resolved.canvas instanceof HTMLCanvasElement) {
                  ctx.drawImage(
                    resolved.canvas,
                    -fiendBundle.anchorX * scX,
                    -fiendBundle.anchorY * scY,
                    drawW,
                    drawH
                  );
                }
                ctx.restore();
              } else {
                // Fallback discreto caso o sprite sheet ainda esteja carregando
                ctx.save();
                ctx.fillStyle = 'rgba(126, 34, 206, 0.85)';
                ctx.beginPath();
                ctx.ellipse(
                  mob.x,
                  mob.y - 26 * mobVisualScale,
                  15 * mobVisualScale,
                  22 * mobVisualScale,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
                ctx.restore();
              }
            },
          });
        }
        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      } else if (schoolStudents2E && npcSheets2C) {
        for (const st of schoolStudents2E) {
          tokyoDrawQueue.push({
            sortY: st.y,
            draw: () => {
              let frame = npcSheets2C.student[0];
              let flipX = false;
              if (st.variant === 0) {
                if (st.dir === 'up') {
                  frame = npcSheets2C.studentBack;
                } else {
                  const cycle = Math.floor(st.animPhase * 4) % 3;
                  frame =
                    cycle === 0
                      ? npcSheets2C.student[2]
                      : cycle === 1
                      ? npcSheets2C.studentSide
                      : npcSheets2C.student[1];
                  flipX = st.dir === 'left';
                }
              } else if (st.variant === 1) {
                frame =
                  Math.floor(st.animPhase * 3.2) % 2 === 0
                    ? npcSheets2C.naru[0]
                    : npcSheets2C.naru[1];
                flipX = st.dir === 'left';
              } else {
                frame =
                  Math.floor(st.animPhase * 3.0) % 2 === 0
                    ? npcSheets2C.citizen[0]
                    : npcSheets2C.citizen[1];
                flipX = st.dir === 'left';
              }
              drawNpcSprite(frame, st.x, st.y, isCh3SchoolScene ? 76 : 72, flipX, 16, 6);
            },
          });
        }
        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      }

      // Marcadores e portal dimensional das cenas da Escola Juuban (sempre visíveis, independentemente dos NPCs)
      if (isCh3SchoolScene && state.exploration) {
        const expCh3 = state.exploration;
        const sceneId = expCh3.scene;
        const drawFloorMarker = (mx: number, my: number, label: string, color = '#FDE047') => {
          const bob = Math.sin(now * 0.005) * 4;
          ctx.save();
          ctx.font = 'bold 14px system-ui, sans-serif';
          const tw = ctx.measureText(label).width;
          const bw = tw + 22;
          const bh = 28;
          ctx.translate(mx, my + bob);
          ctx.fillStyle = 'rgba(11, 15, 38, 0.9)';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF9C3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 1);
          ctx.restore();
        };
        tokyoDrawQueue.push({
          sortY: 9999,
          draw: () => {
            if (sceneId === '3b_hall') {
              drawFloorMarker(195, 200, '◄ Pátio', '#86EFAC');
              drawFloorMarker(
                1156,
                224,
                '▲ 1º Andar',
                expCh3.darkPortalActive ? '#E879F9' : '#FDE047'
              );
              drawFloorMarker(
                SCHOOL_CH3_TRIGGERS.hall.frontExit.signPos.x,
                SCHOOL_CH3_TRIGGERS.hall.frontExit.signPos.y,
                '▼ Saída da Escola (Rua das Cerejeiras)',
                '#F472B6'
              );
            } else if (sceneId === '3b_corredor_1f') {
              drawFloorMarker(144, 210, '▼ Descer Andar', '#93C5FD');
              drawFloorMarker(
                1138,
                210,
                '▲ Subir Andar',
                expCh3.darkPortalActive ? '#E879F9' : '#FDE047'
              );
              drawFloorMarker(
                SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor.signPos.x,
                SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor.signPos.y,
                '▼ Sala 1A',
                '#FDE047'
              );
              drawFloorMarker(
                SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor.signPos.x,
                SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor.signPos.y,
                '▼ Sala 1B',
                '#FDE047'
              );
            } else if (sceneId === '3b_corredor_2f') {
              drawFloorMarker(144, 210, '▼ Descer Andar', '#93C5FD');
              drawFloorMarker(
                1138,
                210,
                '▲ Subir Andar',
                expCh3.darkPortalActive ? '#E879F9' : '#FDE047'
              );
              drawFloorMarker(
                SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor.signPos.x,
                SCHOOL_CH3_TRIGGERS.corridor.leftClassDoor.signPos.y,
                '▼ Sala 2A',
                '#FDE047'
              );
              drawFloorMarker(
                SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor.signPos.x,
                SCHOOL_CH3_TRIGGERS.corridor.rightClassDoor.signPos.y,
                '▼ Sala 2B',
                '#FDE047'
              );
            } else if (sceneId === '3c_patio') {
              drawFloorMarker(
                242,
                168,
                '↑ Hall Térreo',
                expCh3.darkPortalActive ? '#E879F9' : '#86EFAC'
              );
              if (
                !expCh3.courtyardBentoDone &&
                !expCh3.rooftopCompleted &&
                !expCh3.postRooftopActive &&
                expCh3.stage === 'free_roam'
              ) {
                drawNpcSpeechBubble(
                  450,
                  computeOverheadBubbleY(432, 75 * 1.38 * EXPLORATION_CHARACTER_SCALE, 10),
                  true
                );
              }
            } else if (sceneId === '3d_telhado') {
              const pulse = 0.72 + 0.28 * Math.sin(now * 0.0055);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const doorGrad = ctx.createRadialGradient(304, 212, 6, 304, 212, 58 * pulse);
              doorGrad.addColorStop(0, `rgba(147, 197, 253, ${0.46 * pulse})`);
              doorGrad.addColorStop(0.55, `rgba(56, 189, 248, ${0.24 * pulse})`);
              doorGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
              ctx.fillStyle = doorGrad;
              ctx.beginPath();
              ctx.ellipse(304, 212, 58 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
              drawFloorMarker(304, 178, '▼ Descer (2º Andar)', '#93C5FD');
            }
          },
        });
        if (expCh3.darkPortalActive && expCh3.darkPortalPos) {
          const dpx = expCh3.darkPortalPos.x;
          const dpy = expCh3.darkPortalPos.y;
          tokyoDrawQueue.push({
            sortY: dpy + 12,
            draw: () => {
              const pulse = 0.88 + 0.12 * Math.sin(now * 0.006);
              const spin = now * 0.0028;
              ctx.save();
              ctx.translate(dpx, dpy - 46);
              ctx.globalCompositeOperation = 'lighter';
              const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 96 * pulse);
              grad.addColorStop(0, 'rgba(240, 171, 252, 0.92)');
              grad.addColorStop(0.28, 'rgba(147, 51, 234, 0.78)');
              grad.addColorStop(0.65, 'rgba(76, 29, 149, 0.42)');
              grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.ellipse(0, 0, 58 * pulse, 84 * pulse, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = 'rgba(232, 121, 249, 0.9)';
              ctx.lineWidth = 3;
              for (let k = 0; k < 3; k++) {
                const a = spin + (k * Math.PI * 2) / 3;
                ctx.beginPath();
                ctx.ellipse(0, 0, (24 + k * 12) * pulse, (46 + k * 12) * pulse, a * 0.4, 0, Math.PI * 1.4);
                ctx.stroke();
              }

              ctx.globalCompositeOperation = 'source-over';
              const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 32 * pulse);
              core.addColorStop(0, '#090218');
              core.addColorStop(0.68, '#2E1065');
              core.addColorStop(1, 'rgba(168, 85, 247, 0.1)');
              ctx.fillStyle = core;
              ctx.beginPath();
              ctx.ellipse(0, 0, 26 * pulse, 44 * pulse, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            },
          });
        }
        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      }

      if (
        !isCh3SchoolScene &&
        state.map.id === 'escola_telhado_battle' &&
        state.exploration?.darkPortalActive &&
        state.exploration?.darkPortalPos
      ) {
        const dpx = state.exploration.darkPortalPos.x;
        const dpy = state.exploration.darkPortalPos.y;
        tokyoDrawQueue.push({
          sortY: dpy + 12,
          draw: () => {
            const pulse = 0.88 + 0.12 * Math.sin(now * 0.006);
            const spin = now * 0.0028;
            ctx.save();
            ctx.translate(dpx, dpy - 46);
            ctx.globalCompositeOperation = 'lighter';
            const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 96 * pulse);
            grad.addColorStop(0, 'rgba(240, 171, 252, 0.92)');
            grad.addColorStop(0.28, 'rgba(147, 51, 234, 0.78)');
            grad.addColorStop(0.65, 'rgba(76, 29, 149, 0.42)');
            grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(0, 0, 58 * pulse, 84 * pulse, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(232, 121, 249, 0.9)';
            ctx.lineWidth = 3;
            for (let k = 0; k < 3; k++) {
              const a = spin + (k * Math.PI * 2) / 3;
              ctx.beginPath();
              ctx.ellipse(0, 0, (24 + k * 12) * pulse, (46 + k * 12) * pulse, a * 0.4, 0, Math.PI * 1.4);
              ctx.stroke();
            }

            ctx.globalCompositeOperation = 'source-over';
            const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 32 * pulse);
            core.addColorStop(0, '#090218');
            core.addColorStop(0.68, '#2E1065');
            core.addColorStop(1, 'rgba(168, 85, 247, 0.1)');
            ctx.fillStyle = core;
            ctx.beginPath();
            ctx.ellipse(0, 0, 26 * pulse, 44 * pulse, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          },
        });
        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      }

      if (isCrownArcScene && state.exploration) {
        const expArc = state.exploration;
        const arcScene = expArc.scene;
        const drawArcMarker = (mx: number, my: number, label: string, color = '#FDE047') => {
          const bob = Math.sin(now * 0.005) * 4;
          ctx.save();
          ctx.font = 'bold 14px system-ui, sans-serif';
          const tw = ctx.measureText(label).width;
          const bw = tw + 22;
          const bh = 28;
          ctx.translate(mx, my + bob);
          ctx.fillStyle = 'rgba(11, 15, 38, 0.9)';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF9C3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 1);
          ctx.restore();
        };

        // Animações ambientais vibrantes estilo fliperama anos 90 (abaixo dos personagens)
        if (arcScene === '5a_centro' || arcScene === '5b_crown') {
          tokyoDrawQueue.push({
            sortY: -10,
            draw: () => {
              const t = now * 0.001;
              const palette = ['#22D3EE', '#F472B6', '#FACC15', '#A78BFA', '#4ADE80'];
              // Cintilação rápida de tubo neon anos 90 (determinística, sem travar)
              const flickerWave = (phase: number) => {
                const base = 0.72 + 0.28 * Math.sin(t * 5.2 + phase);
                const hiccup =
                  Math.sin(t * 23.0 + phase * 3.1) > 0.94 &&
                  Math.sin(t * 7.7 + phase) > 0.2
                    ? 0.42
                    : 1;
                return base * hiccup;
              };

              ctx.save();
              ctx.globalCompositeOperation = 'lighter';

              if (arcScene === '5a_centro') {
                // 1. Reflexo vibrante das portas do Salão Crown na calçada ao pôr do sol
                const doorPulse = 0.78 + 0.22 * Math.sin(t * 4.4);
                const spillColor =
                  palette[Math.floor(t * 1.1) % palette.length];
                const spillGrad = ctx.createRadialGradient(895, 424, 18, 895, 434, 185);
                spillGrad.addColorStop(0, `rgba(244, 114, 182, ${(0.28 * doorPulse).toFixed(3)})`);
                spillGrad.addColorStop(0.5, `rgba(56, 189, 248, ${(0.18 * doorPulse).toFixed(3)})`);
                spillGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = spillGrad;
                ctx.beginPath();
                ctx.ellipse(895, 436, 182, 58, -0.06, 0, Math.PI * 2);
                ctx.fill();

                // 2. Painel luminoso vertical de estrelas neon à esquerda da entrada
                const sideIdx = Math.floor(t * 2.2) % palette.length;
                const sideAlpha = 0.34 * flickerWave(1.2);
                ctx.fillStyle = palette[sideIdx];
                ctx.globalAlpha = sideAlpha;
                ctx.beginPath();
                ctx.roundRect(729, 250, 56, 92, 6);
                ctx.fill();
                ctx.fillStyle = palette[(sideIdx + 2) % palette.length];
                ctx.globalAlpha = sideAlpha * 0.85;
                ctx.beginPath();
                ctx.arc(757, 296, 14 + Math.sin(t * 8) * 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;

                // 3. Telas dos fliperamas visíveis através das portas de vidro
                const doorScreens = [
                  { x: 826, y: 294 },
                  { x: 860, y: 291 },
                  { x: 922, y: 289 },
                  { x: 954, y: 294 },
                ];
                doorScreens.forEach((sc, i) => {
                  const col = palette[(Math.floor(t * 2.8) + i) % palette.length];
                  const fl = 0.32 + 0.32 * (0.5 + 0.5 * Math.sin(t * 7.5 + i * 1.9));
                  const sg = ctx.createRadialGradient(sc.x, sc.y, 2, sc.x, sc.y, 22);
                  sg.addColorStop(0, '#FFFFFF');
                  sg.addColorStop(0.35, col);
                  sg.addColorStop(1, 'rgba(0,0,0,0)');
                  ctx.globalAlpha = fl;
                  ctx.fillStyle = sg;
                  ctx.beginPath();
                  ctx.arc(sc.x, sc.y, 22, 0, Math.PI * 2);
                  ctx.fill();
                });

                // 4. Máquina de garra rosa na vitrine direita
                const clawPulse = 0.22 + 0.14 * Math.sin(t * 3.8 + 0.6);
                ctx.globalAlpha = clawPulse;
                ctx.fillStyle = '#F472B6';
                ctx.beginPath();
                ctx.roundRect(1002, 272, 68, 108, 8);
                ctx.fill();

                // 5. Lâmpadas quentes dos postes cintilando suavemente
                ctx.globalAlpha = 1;
                const lamps = [
                  { x: 256, y: 368, r: 58 },
                  { x: 312, y: 366, r: 52 },
                  { x: 658, y: 222, r: 44 },
                  { x: 706, y: 224, r: 42 },
                ];
                lamps.forEach((lp, i) => {
                  const b = 0.16 + 0.08 * Math.sin(t * 3.1 + i * 1.4);
                  const lg = ctx.createRadialGradient(lp.x, lp.y, 2, lp.x, lp.y, lp.r);
                  lg.addColorStop(0, `rgba(254, 240, 138, ${(b * 1.4).toFixed(3)})`);
                  lg.addColorStop(1, 'rgba(251, 191, 36, 0)');
                  ctx.fillStyle = lg;
                  ctx.beginPath();
                  ctx.arc(lp.x, lp.y, lp.r, 0, Math.PI * 2);
                  ctx.fill();
                });

                // 6. Subtle floor accent matching cycling neon color
                ctx.globalAlpha = 0.08 * doorPulse;
                ctx.fillStyle = spillColor;
                ctx.beginPath();
                ctx.ellipse(895, 420, 118, 26, -0.05, 0, Math.PI * 2);
                ctx.fill();
              } else {
                // === INTERIOR 5b_crown: Luzes de fliperama anos 90 ===
                // 1. Onda de neon rosa/ciano nas faixas do teto
                for (let i = 0; i < 6; i++) {
                  const wave = 0.5 + 0.5 * Math.sin(t * 4.5 - i * 0.9);
                  const bx = 95 + i * 210;
                  const by = Math.max(12, 54 - i * 6);
                  const col = i % 2 === 0 ? '244, 114, 182' : '34, 211, 238';
                  const cg = ctx.createRadialGradient(bx, by, 8, bx, by, 135);
                  cg.addColorStop(0, `rgba(${col}, ${(0.18 + wave * 0.24).toFixed(3)})`);
                  cg.addColorStop(1, `rgba(${col}, 0)`);
                  ctx.fillStyle = cg;
                  ctx.beginPath();
                  ctx.ellipse(bx, by, 135, 36, -0.1, 0, Math.PI * 2);
                  ctx.fill();
                }

                // 2. Reflexos coloridos suaves sobre o tapete estrelado azul
                const carpetPools = [
                  { x: 135, y: 315, rx: 120, ry: 55, p: 0 },
                  { x: 470, y: 270, rx: 135, ry: 55, p: 1.3 },
                  { x: 615, y: 392, rx: 145, ry: 60, p: 2.4 },
                  { x: 760, y: 275, rx: 115, ry: 50, p: 3.1 },
                  { x: 1085, y: 382, rx: 130, ry: 48, p: 4.0 },
                ];
                carpetPools.forEach((pool, i) => {
                  const col = palette[(Math.floor(t * 1.4) + i) % palette.length];
                  const a = 0.09 + 0.07 * (0.5 + 0.5 * Math.sin(t * 3.6 + pool.p));
                  ctx.globalAlpha = a;
                  ctx.fillStyle = col;
                  ctx.beginPath();
                  ctx.ellipse(pool.x, pool.y, pool.rx, pool.ry, 0, 0, Math.PI * 2);
                  ctx.fill();
                });

                // 3. Telas dos fliperamas alternando cores e brilho (fileiras esquerda, fundo e centro)
                const arcadeScreens = [
                  // Fileira esquerda frontal
                  { x: 42, y: 198, w: 32, h: 38, tilt: -0.2 },
                  { x: 98, y: 190, w: 34, h: 38, tilt: -0.2 },
                  { x: 155, y: 184, w: 32, h: 36, tilt: -0.2 },
                  // Fileira fundo esquerda
                  { x: 368, y: 152, w: 28, h: 34, tilt: -0.16 },
                  { x: 418, y: 146, w: 28, h: 34, tilt: -0.16 },
                  { x: 465, y: 140, w: 28, h: 32, tilt: -0.16 },
                  { x: 512, y: 134, w: 26, h: 32, tilt: -0.16 },
                  // Fileira central
                  { x: 505, y: 304, w: 36, h: 42, tilt: -0.18 },
                  { x: 566, y: 290, w: 34, h: 40, tilt: -0.18 },
                  { x: 624, y: 276, w: 34, h: 38, tilt: -0.18 },
                ];
                arcadeScreens.forEach((sc, i) => {
                  const colIdx = (Math.floor(t * (2.1 + (i % 3) * 0.55)) + i) % palette.length;
                  const col = palette[colIdx];
                  const intensity = 0.28 + 0.3 * (0.5 + 0.5 * Math.sin(t * (6.2 + i * 0.7) + i * 1.3));
                  const sg = ctx.createRadialGradient(sc.x, sc.y, 4, sc.x, sc.y, sc.w * 1.15);
                  sg.addColorStop(0, '#FFFFFF');
                  sg.addColorStop(0.32, col);
                  sg.addColorStop(1, 'rgba(0,0,0,0)');
                  ctx.globalAlpha = intensity;
                  ctx.fillStyle = sg;
                  ctx.beginPath();
                  ctx.ellipse(sc.x, sc.y, sc.w * 0.95, sc.h * 0.95, sc.tilt, 0, Math.PI * 2);
                  ctx.fill();
                });

                // 4. Máquinas de garra rosa cintilando
                const claws = [
                  { x: 256, y: 222, r: 62 },
                  { x: 366, y: 332, r: 68 },
                  { x: 1222, y: 590, r: 78 },
                ];
                claws.forEach((cl, i) => {
                  const p = 0.16 + 0.12 * Math.sin(t * 4.2 + i * 2.1);
                  const cg = ctx.createRadialGradient(cl.x, cl.y, 6, cl.x, cl.y, cl.r);
                  cg.addColorStop(0, '#FCE7F3');
                  cg.addColorStop(0.45, '#F472B6');
                  cg.addColorStop(1, 'rgba(244, 114, 182, 0)');
                  ctx.globalAlpha = p;
                  ctx.fillStyle = cg;
                  ctx.beginPath();
                  ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
                  ctx.fill();
                });

                // 5. Destaque pulsante vibrante na máquina especial da Sailor V
                const svPulse = 0.55 + 0.45 * Math.sin(t * 6.5);
                const svGrad = ctx.createRadialGradient(750, 162, 6, 750, 162, 72);
                svGrad.addColorStop(0, `rgba(254, 249, 195, ${(0.42 + svPulse * 0.25).toFixed(3)})`);
                svGrad.addColorStop(0.4, `rgba(248, 113, 113, ${(0.28 + svPulse * 0.22).toFixed(3)})`);
                svGrad.addColorStop(1, 'rgba(248, 113, 113, 0)');
                ctx.globalAlpha = 1;
                ctx.fillStyle = svGrad;
                ctx.beginPath();
                ctx.arc(750, 162, 72, 0, Math.PI * 2);
                ctx.fill();

                // 6. Luminárias pendentes com halo quente oscilante
                const pendants = [
                  { x: 178, y: 66, r: 54 },
                  { x: 312, y: 28, r: 58 },
                  { x: 1054, y: 48, r: 56 },
                  { x: 1242, y: 74, r: 54 },
                ];
                pendants.forEach((pd, i) => {
                  const p = 0.22 + 0.1 * Math.sin(t * 3.0 + i * 1.1);
                  const pg = ctx.createRadialGradient(pd.x, pd.y, 4, pd.x, pd.y, pd.r);
                  pg.addColorStop(0, `rgba(254, 249, 195, ${(p * 1.35).toFixed(3)})`);
                  pg.addColorStop(1, 'rgba(251, 191, 36, 0)');
                  ctx.globalAlpha = 1;
                  ctx.fillStyle = pg;
                  ctx.beginPath();
                  ctx.arc(pd.x, pd.y, pd.r, 0, Math.PI * 2);
                  ctx.fill();
                });

                // 7. Faixa neon magenta/rosa pulsante do balcão dourado (Mamoru)
                const barPulse = flickerWave(3.7);
                const barGrad = ctx.createLinearGradient(945, 295, 1272, 345);
                barGrad.addColorStop(0, `rgba(244, 114, 182, ${(0.18 * barPulse).toFixed(3)})`);
                barGrad.addColorStop(0.5, `rgba(251, 191, 36, ${(0.16 * barPulse).toFixed(3)})`);
                barGrad.addColorStop(1, `rgba(34, 211, 238, ${(0.18 * barPulse).toFixed(3)})`);
                ctx.globalAlpha = 1;
                ctx.fillStyle = barGrad;
                ctx.fillRect(945, 286, 326, 62);
              }

              ctx.restore();
            },
          });
        }

        tokyoDrawQueue.push({
          sortY: 9998,
          draw: () => {
            if (arcScene === '5a_centro') {
              const t = now * 0.001;
              // Brilho pulsante e piscadas de neon no letreiro CROWN e na coroa dourada (bem acima dos personagens)
              const crownFlicker =
                0.78 +
                0.22 * Math.sin(t * 5.8) -
                (Math.sin(t * 27.0) > 0.94 && Math.sin(t * 4.3) > 0.15 ? 0.36 : 0);
              const archColor = Math.sin(t * 3.2) >= 0 ? '244, 114, 182' : '34, 211, 238';
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';

              // Halo dourado pulsante atrás da Coroa
              const crownHalo = ctx.createRadialGradient(890, 128, 12, 890, 128, 126);
              crownHalo.addColorStop(0, `rgba(254, 240, 138, ${(0.42 * crownFlicker).toFixed(3)})`);
              crownHalo.addColorStop(0.45, `rgba(251, 191, 36, ${(0.24 * crownFlicker).toFixed(3)})`);
              crownHalo.addColorStop(1, 'rgba(251, 191, 36, 0)');
              ctx.fillStyle = crownHalo;
              ctx.beginPath();
              ctx.ellipse(890, 128, 128, 64, 0, 0, Math.PI * 2);
              ctx.fill();

              // Brilho neon alternando rosa/ciano no arco CROWN
              const archHalo = ctx.createRadialGradient(890, 206, 20, 890, 206, 138);
              archHalo.addColorStop(0, `rgba(${archColor}, ${(0.36 * crownFlicker).toFixed(3)})`);
              archHalo.addColorStop(0.6, `rgba(236, 72, 153, ${(0.18 * crownFlicker).toFixed(3)})`);
              archHalo.addColorStop(1, 'rgba(236, 72, 153, 0)');
              ctx.fillStyle = archHalo;
              ctx.beginPath();
              ctx.ellipse(890, 206, 138, 44, 0.03, 0, Math.PI * 2);
              ctx.fill();

              // Pontas cintilantes (estrelinhas) sobre as joias da coroa
              const tips = [
                { x: 816, y: 100 },
                { x: 856, y: 92 },
                { x: 891, y: 80 },
                { x: 928, y: 98 },
                { x: 965, y: 112 },
              ];
              tips.forEach((pt, idx) => {
                const sp = Math.max(0, Math.sin(t * 7.2 + idx * 1.35));
                if (sp < 0.25) return;
                const r = 4 + sp * 7;
                ctx.fillStyle = `rgba(255, 255, 255, ${(sp * 0.92).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, r * 0.45, 0, Math.PI * 2);
                ctx.fill();
              });

              // Luzes de letreiro correndo no batente da entrada (efeito marquee anos 90)
              const chaseCount = 12;
              for (let i = 0; i < chaseCount; i++) {
                const p = i / (chaseCount - 1);
                const lx = 795 + p * 195;
                const ly = 248 + Math.sin(p * Math.PI) * -14;
                const on = Math.floor(t * 10 + i) % 3 === 0;
                ctx.fillStyle = on
                  ? i % 2 === 0
                    ? 'rgba(254, 240, 138, 0.95)'
                    : 'rgba(103, 232, 249, 0.95)'
                  : 'rgba(244, 114, 182, 0.22)';
                ctx.beginPath();
                ctx.arc(lx, ly, on ? 4.2 : 2.6, 0, Math.PI * 2);
                ctx.fill();
              }

              ctx.restore();

              drawArcMarker(
                CENTRO_5A_TRIGGERS.toTokyoExit.signPos.x,
                CENTRO_5A_TRIGGERS.toTokyoExit.signPos.y - 16,
                '↑ Rua das Cerejeiras',
                '#93C5FD'
              );
            } else if (arcScene === '5b_crown') {
              drawArcMarker(
                CROWN_5B_TRIGGERS.toCentroExit.signPos.x,
                CROWN_5B_TRIGGERS.toCentroExit.signPos.y - 14,
                '↓ Centro de Tóquio',
                '#93C5FD'
              );
              if (!expArc.crownMamoruMet && expArc.stage === 'free_roam') {
                drawNpcSpeechBubble(
                  CROWN_5B_TRIGGERS.mamoruPos.x,
                  computeOverheadBubbleY(
                    CROWN_5B_TRIGGERS.mamoruPos.y,
                    75 * 1.48 * EXPLORATION_CHARACTER_SCALE,
                    10
                  ),
                  true
                );
              }
              drawArcMarker(
                CROWN_5B_TRIGGERS.sailorVPos.x,
                162,
                expArc.crownSecretDoorOpen ? 'Sailor V' : 'Fliperama Sailor V',
                '#F87171'
              );
              if (expArc.crownSecretDoorOpen) {
                // Pulsing cyan secret portal doorway glow
                const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
                ctx.save();
                ctx.fillStyle = `rgba(12, 24, 58, 0.88)`;
                ctx.beginPath();
                ctx.roundRect(862, 62, 134, 158, 8);
                ctx.fill();
                const dGrad = ctx.createRadialGradient(929, 141, 6, 929, 141, 95);
                dGrad.addColorStop(0, `rgba(103, 232, 249, ${(0.88 + pulse * 0.12).toFixed(3)})`);
                dGrad.addColorStop(0.55, `rgba(14, 165, 233, ${(0.45 + pulse * 0.25).toFixed(3)})`);
                dGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
                ctx.fillStyle = dGrad;
                ctx.fillRect(845, 50, 168, 180);
                ctx.restore();
                drawArcMarker(929, 178, '↑ Base Secreta', '#38BDF8');
              }
            } else if (arcScene === '5c_base') {
              drawArcMarker(
                BASE_5C_TRIGGERS.toCrownExit.signPos.x,
                BASE_5C_TRIGGERS.toCrownExit.signPos.y - 14,
                '↓ Salão Crown',
                '#F472B6'
              );
              // Cyber radar pulse on central supercomputer consoles
              const scanPulse = 0.5 + 0.5 * Math.sin(now * 0.0065);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const sGrad = ctx.createRadialGradient(655, 250, 14, 655, 250, 185);
              sGrad.addColorStop(
                0,
                expArc.baseScanned
                  ? `rgba(56, 189, 248, ${(0.3 + scanPulse * 0.2).toFixed(3)})`
                  : `rgba(250, 204, 21, ${(0.22 + scanPulse * 0.18).toFixed(3)})`
              );
              sGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
              ctx.fillStyle = sGrad;
              ctx.beginPath();
              ctx.ellipse(655, 250, 220, 96, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
              if (!expArc.baseScanned) {
                drawArcMarker(655, 286, 'Terminais Centrais', '#38BDF8');
              } else {
                drawArcMarker(655, 286, 'Varredura Ativa · Portais Detectados', '#67E8F9');
              }
            }
          },
        });
        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      }

      // === PROPS DE RUA DE TÓQUIO (3x2 transparente, Y-sorted + indicador sutil de proximidade) ===
      if (isExploration && state.exploration && isTokyoPropScene(state.exploration.scene)) {
        const propScene = state.exploration.scene;
        const shouldShowProps =
          propScene !== '2a_tokyo' || Boolean(state.exploration.scene2CMode);
        const propSprites = shouldShowProps
          ? getProcessedTokyoStreetProps(TOKYO_STREET_SIGNS_URL)
          : null;
        if (shouldShowProps && propSprites) {
          const leaderTemplate =
            state.exploration.activeLeader === 'stella' ? 'stella_civil' : 'bunny_civil';
          const leaderUnit =
            sortedUnits.find((u) => u.templateId === leaderTemplate) ??
            sortedUnits.find((u) => u.faction === 'ally');
          const leaderFeet = leaderUnit
            ? getUnitFeetPos(leaderUnit.renderX, leaderUnit.renderY)
            : null;
          const nearbyProp =
            leaderFeet && state.exploration.stage === 'free_roam'
              ? findNearestInteractiveTokyoProp(propScene, leaderFeet.x, leaderFeet.y)
              : null;

          for (const prop of getTokyoPropsForScene(propScene)) {
            const img = propSprites[prop.kind];
            if (!img) continue;
            const dScale =
              propScene === '5a_centro' ? 1 : getDepthScale2A(prop.y);
            const h = prop.heightPx * dScale;
            const w = (img.width / Math.max(1, img.height)) * h;
            const isNear = nearbyProp?.id === prop.id;
            tokyoDrawQueue.push({
              sortY: prop.y,
              draw: () => {
                // Soft contact shadow anchored beneath prop base
                drawUnitDepthShadow(
                  ctx,
                  state.map.id,
                  prop.x,
                  prop.y,
                  Math.max(16, w * 0.44),
                  Math.max(5.5, h * 0.095),
                  true
                );
                // Crisp subtle neon glow under the Crown easel
                if (prop.kind === 'crown_easel') {
                  const glowPulse = 0.22 + 0.12 * Math.sin(now * 0.0055);
                  ctx.save();
                  ctx.globalCompositeOperation = 'lighter';
                  const eg = ctx.createRadialGradient(
                    prop.x,
                    prop.y - h * 0.48,
                    4,
                    prop.x,
                    prop.y - h * 0.48,
                    h * 0.72
                  );
                  eg.addColorStop(0, `rgba(244, 114, 182, ${glowPulse.toFixed(3)})`);
                  eg.addColorStop(0.55, `rgba(34, 211, 238, ${(glowPulse * 0.65).toFixed(3)})`);
                  eg.addColorStop(1, 'rgba(34, 211, 238, 0)');
                  ctx.fillStyle = eg;
                  ctx.beginPath();
                  ctx.arc(prop.x, prop.y - h * 0.48, h * 0.72, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                }

                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(img, prop.x - w / 2, prop.y - h, w, h);
                ctx.restore();

                // Discrete magnifying glass badge ONLY when the player is close
                if (isNear) {
                  const bob = Math.sin(now * 0.0065) * 2.8;
                  const ix = prop.x;
                  const iy = prop.y - h - 14 + bob;
                  ctx.save();
                  ctx.translate(ix, iy);
                  ctx.fillStyle = 'rgba(11, 15, 38, 0.9)';
                  ctx.strokeStyle = 'rgba(253, 224, 71, 0.95)';
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  ctx.arc(0, 0, 11, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.stroke();

                  // Tiny crisp magnifying glass glyph
                  ctx.strokeStyle = '#FEF08A';
                  ctx.lineWidth = 1.8;
                  ctx.beginPath();
                  ctx.arc(-1.4, -1.4, 3.8, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.beginPath();
                  ctx.moveTo(1.5, 1.5);
                  ctx.lineTo(4.6, 4.6);
                  ctx.stroke();
                  ctx.restore();
                }
              },
            });
          }
          tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
        }
      }

      if (isClassroom3A && classroomSheet3A) {
        const exp3A = state.exploration!;
        const drawClassroomSprite = (
          img: HTMLCanvasElement,
          x: number,
          y: number,
          targetHeight: number,
          shadowRx: number,
          shadowRy: number,
          bubbleNpcId?: 'haruna' | 'naru' | 'umino',
          flipX = false
        ) => {
          // Gentle isometric depth scale matched to the classroom floor perspective
          const tDepth = Math.max(0, Math.min(1, (y - 250) / 410));
          const scale = 0.88 + tDepth * 0.24;
          const h = targetHeight * scale;
          const w = (img.width / Math.max(1, img.height)) * h;
          drawUnitDepthShadow(
            ctx,
            state.map.id,
            x,
            y,
            shadowRx * scale,
            shadowRy * scale,
            true
          );
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.translate(x, y);
          if (flipX) ctx.scale(-1, 1);
          ctx.drawImage(img, -w / 2, -h, w, h);
          ctx.restore();

          if (
            bubbleNpcId &&
            exp3A.nearbyClassroomNpcId === bubbleNpcId &&
            !exp3A.activeClassroomNpcId
          ) {
            drawNpcSpeechBubble(x, y - h - 12, true);
          }
        };

        // 1. Professora Haruna (Row 1: Col 1 idle, Col 2 explaining, Col 3 angry)
        // O púlpito de madeira já existe no cenário de fundo, evitando sprite duplicado sobre o estrado.
        const harunaPose = exp3A.harunaPose ?? 'idle';
        const harunaFrame =
          harunaPose === 'angry'
            ? classroomSheet3A.haruna.angry
            : harunaPose === 'explaining'
            ? classroomSheet3A.haruna.explaining
            : classroomSheet3A.haruna.idle;
        tokyoDrawQueue.push({
          sortY: CLASSROOM_3A_NPCS.haruna.y,
          draw: () =>
            drawClassroomSprite(
              harunaFrame,
              CLASSROOM_3A_NPCS.haruna.x,
              CLASSROOM_3A_NPCS.haruna.y,
              computeNpcSpriteHeight(CLASSROOM_3A_NPCS.haruna.targetHeight, true),
              32 * (1 + (EXPLORATION_CHARACTER_SCALE - 1) * 0.55),
              10 * (1 + (EXPLORATION_CHARACTER_SCALE - 1) * 0.55),
              'haruna'
            ),
        });

        // 2. As 3 fileiras de carteiras (+45% escala e flipX=true voltadas para o quadro negro e Haruna)
        const activeRoomId = exp3A.classroomRoomId ?? '3a_principal';
        const isReusableRoom = activeRoomId !== '3a_principal';
        const collectedSnackSet = new Set(exp3A.collectedClassroomSnacks ?? []);
        const roomSnacks = getClassroomRoomSnacks(activeRoomId);
        const snackByDeskId = new Map(roomSnacks.map((s) => [s.desk.id, s]));
        const econIcons = getProcessedEconomyIcons(ECONOMY_ICONS_SHEET_URL);

        const isCutsceneMainRoom = !isReusableRoom && exp3A.stage === 'cutscene';
        const drawSeatedHeroineAtDesk = (
          hero: 'bunny' | 'stella',
          desk: (typeof CLASSROOM_3A_DESKS)[number],
          deskImg: HTMLCanvasElement
        ) => {
          const placement = computeClassroom3ASeatPlacement(desk);
          const deskH = placement.deskHeight;
          const deskW = (deskImg.width / Math.max(1, deskImg.height)) * deskH;
          const spriteKey = hero === 'bunny' ? 'bunny_civil' : 'stella_uniform';
          const slot = CHARACTER_ASSETS[spriteKey];
          const bundle = slot?.spriteBundle
            ? getProcessedCharacterAssets(spriteKey, slot.spriteBundle)
            : null;

          // Layer 1: Full empty desk (shadow + chair backrest behind heroine + rear legs)
          drawClassroomSprite(
            deskImg,
            desk.x,
            desk.y,
            CLASSROOM_3A_EMPTY_DESK_HEIGHT,
            52,
            17,
            undefined,
            true
          );

          // Layer 2: Existing school-uniform heroine seated calmly facing the blackboard ('right')
          if (bundle) {
            const resolved = resolveCharacterFrame(bundle, 'idle', placement.direction, 0);
            if (resolved.canvas instanceof HTMLCanvasElement) {
              const phase = hero === 'bunny' ? 0.35 : 2.15;
              const breathWave = Math.sin(now * 0.0028 + phase);
              const breathScaleY = 1 + breathWave * 0.018;
              const breathBobY = breathWave * 0.85 * placement.scale;

              const drawH = placement.drawHeight;
              const drawW = (drawH * 128) / 120;
              const scaleX = drawW / bundle.frameWidth;
              const scaleY = drawH / bundle.frameHeight;

              // Offscreen clip buffer for soft bottom fade tucked under the wooden desktop
              const padX = Math.ceil(drawW * 0.25);
              const padTop = Math.ceil(drawH * 0.2);
              const bufW = Math.ceil(drawW + padX * 2);
              const bufH = Math.ceil(drawH + padTop + 24);
              if (seatedHeroScratchCanvas.width < bufW) {
                seatedHeroScratchCanvas.width = bufW;
              }
              if (seatedHeroScratchCanvas.height < bufH) {
                seatedHeroScratchCanvas.height = bufH;
              }
              const tmp = seatedHeroScratchCanvas;
              const tctx = seatedHeroScratchCtx;
              if (tctx) {
                tctx.clearRect(0, 0, tmp.width, tmp.height);
                tctx.imageSmoothingEnabled = true;
                tctx.imageSmoothingQuality = 'high';
                const anchorOutX = bufW * 0.5;
                const anchorOutY = padTop + drawH * (112 / 120);
                tctx.save();
                tctx.translate(anchorOutX, anchorOutY + breathBobY);
                tctx.scale(resolved.flipX ? -1 : 1, breathScaleY);
                tctx.drawImage(
                  resolved.canvas,
                  -bundle.anchorX * scaleX,
                  -bundle.anchorY * scaleY,
                  drawW,
                  drawH
                );
                tctx.restore();

                // Soft short fade strictly under the desktop edge so torso & arms stay 100% opaque
                const localClipY =
                  anchorOutY + (placement.clipBottomY - placement.seatFeetY);
                const fadeHeight = Math.max(6, 10 * placement.scale);
                const fadeStartY = Math.max(0, localClipY - fadeHeight);
                tctx.save();
                tctx.globalCompositeOperation = 'destination-in';
                const maskGrad = tctx.createLinearGradient(0, fadeStartY, 0, localClipY);
                maskGrad.addColorStop(0, 'rgba(255,255,255,1)');
                maskGrad.addColorStop(1, 'rgba(255,255,255,0)');
                tctx.fillStyle = '#FFFFFF';
                tctx.fillRect(0, 0, bufW, fadeStartY);
                tctx.fillStyle = maskGrad;
                tctx.fillRect(0, fadeStartY, bufW, fadeHeight);
                tctx.restore();

                ctx.save();
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(
                  tmp,
                  0,
                  0,
                  bufW,
                  bufH,
                  placement.seatX - anchorOutX,
                  placement.seatFeetY - anchorOutY,
                  bufW,
                  bufH
                );
                ctx.restore();
              }
            }
          }

          // Layer 3: Only the lower front apron & front legs below the desktop top surface
          // so face, hair, collar, torso, and arms remain 100% unobstructed above the desk.
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.translate(desk.x, desk.y);
          ctx.beginPath();
          ctx.moveTo((-0.5 + 0.36) * deskW, -deskH * 0.5);
          ctx.lineTo(deskW * 0.5, -deskH * 0.44);
          ctx.lineTo(deskW * 0.5, 0);
          ctx.lineTo((-0.5 + 0.22) * deskW, 0);
          ctx.lineTo((-0.5 + 0.22) * deskW, -deskH * 0.48);
          ctx.closePath();
          ctx.clip();
          ctx.scale(-1, 1);
          ctx.drawImage(deskImg, -deskW / 2, -deskH, deskW, deskH);
          ctx.restore();
        };

        for (const desk of CLASSROOM_3A_DESKS) {
          const sprite =
            desk.occupant === 'empty'
              ? classroomSheet3A.emptyDesk
              : desk.occupant === 'naru'
              ? classroomSheet3A.naru
              : desk.occupant === 'umino'
              ? classroomSheet3A.umino
              : desk.occupant === 'girl'
              ? classroomSheet3A.girl
              : classroomSheet3A.boy;
          const baseH =
            desk.occupant === 'empty'
              ? CLASSROOM_3A_EMPTY_DESK_HEIGHT
              : CLASSROOM_3A_SEATED_STUDENT_HEIGHT;
          const bubbleId =
            !isReusableRoom && desk.occupant === 'naru'
              ? 'naru'
              : !isReusableRoom && desk.occupant === 'umino'
              ? 'umino'
              : undefined;
          const seatedHero: 'bunny' | 'stella' | null =
            isCutsceneMainRoom &&
            desk.id === CLASSROOM_3A_SEATED_DESK_IDS.bunny &&
            exp3A.bunnySeated3A
              ? 'bunny'
              : isCutsceneMainRoom &&
                desk.id === CLASSROOM_3A_SEATED_DESK_IDS.stella &&
                exp3A.stellaSeated3A
              ? 'stella'
              : null;
          if (seatedHero) {
            const sKey = seatedHero === 'bunny' ? 'bunny_civil' : 'stella_uniform';
            const sSlot = CHARACTER_ASSETS[sKey];
            const sBundle = sSlot?.spriteBundle
              ? getProcessedCharacterAssets(sKey, sSlot.spriteBundle)
              : null;
            const sResolved = sBundle
              ? resolveCharacterFrame(sBundle, 'idle', 'right', 0)
              : null;
            if (sResolved && sResolved.canvas instanceof HTMLCanvasElement) {
              if (seatedHero === 'bunny') seatedBunnyReady = true;
              else seatedStellaReady = true;
            }
          }
          const snackEntry = snackByDeskId.get(desk.id);
          const showSnack = Boolean(
            !seatedHero && snackEntry && !collectedSnackSet.has(snackEntry.key)
          );
          tokyoDrawQueue.push({
            sortY: desk.y,
            draw: () => {
              if (seatedHero) {
                drawSeatedHeroineAtDesk(seatedHero, desk, sprite);
              } else {
                drawClassroomSprite(sprite, desk.x, desk.y, baseH, 52, 17, bubbleId, true);
              }
              if (showSnack && snackEntry) {
                const bob = Math.sin(now * 0.0055 + desk.x * 0.01) * 5;
                const sx = desk.x;
                const sy = desk.y - 84 + bob;
                ctx.save();
                ctx.translate(sx, sy);
                // Brilho suave de item coletável sobre a carteira
                const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
                glow.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
                glow.addColorStop(0.55, 'rgba(244, 114, 182, 0.28)');
                glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 21, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                const iconDataUrl = econIcons?.[snackEntry.itemId];
                if (iconDataUrl) {
                  const iconImg = loadExternalImage(iconDataUrl);
                  if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
                    ctx.drawImage(iconImg, -15, -15, 30, 30);
                  } else {
                    ctx.fillStyle = '#FEF08A';
                    ctx.font = 'bold 16px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('★', 0, 1);
                  }
                } else {
                  ctx.fillStyle = '#FEF08A';
                  ctx.font = 'bold 16px system-ui, sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('★', 0, 1);
                }
                ctx.restore();
              }
            },
          });
        }

        if (isReusableRoom) {
          tokyoDrawQueue.push({
            sortY: 9999,
            draw: () => {
              const bob = Math.sin(now * 0.005) * 4;
              const label = '↑ Voltar ao Corredor';
              ctx.save();
              ctx.font = 'bold 14px system-ui, sans-serif';
              const tw = ctx.measureText(label).width;
              const bw = tw + 22;
              const bh = 28;
              ctx.translate(
                CLASSROOM_REUSABLE_EXIT_DOOR.signPos.x,
                CLASSROOM_REUSABLE_EXIT_DOOR.signPos.y + bob
              );
              ctx.fillStyle = 'rgba(11, 15, 38, 0.9)';
              ctx.strokeStyle = '#93C5FD';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FEF9C3';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, 0, 1);
              ctx.restore();
            },
          });
        }

        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      } else if (isExploration && state.exploration?.scene === '4b_zenite') {
        const exp4B = state.exploration;
        const turretCache = getProcessedZenithEnemiesCache();
        const inspected = exp4B.zenithInspectedIds ?? [];

        // Fenda Dimensional azul cintilante na borda esquerda da plataforma
        tokyoDrawQueue.push({
          sortY: ZENITH_4B_COORDS.portalPos.y - 6,
          draw: () => {
            const px = ZENITH_4B_COORDS.portalPos.x;
            const py = ZENITH_4B_COORDS.portalPos.y - 64;
            const pulse = 0.85 + 0.15 * Math.sin(now * 0.0045);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const outer = ctx.createRadialGradient(px, py, 8, px, py, 78 * pulse);
            outer.addColorStop(0, 'rgba(224,242,254,0.92)');
            outer.addColorStop(0.32, 'rgba(56,189,248,0.68)');
            outer.addColorStop(0.68, 'rgba(37,99,235,0.28)');
            outer.addColorStop(1, 'rgba(14,165,233,0)');
            ctx.fillStyle = outer;
            ctx.beginPath();
            ctx.ellipse(px, py, 44 * pulse, 72 * pulse, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(186,230,253,0.85)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(px, py, 24 * pulse, 48 * pulse, 0.08 * Math.sin(now * 0.003), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            if (!inspected.includes('portal') && exp4B.stage === 'free_roam') {
              drawNpcSpeechBubble(px, py - 84, true);
            }
          },
        });

        // Torreta de Energia (sprite extra Row 2 Col 2 da folha de inimigos de Zênite)
        tokyoDrawQueue.push({
          sortY: ZENITH_4B_COORDS.turretPos.y,
          draw: () => {
            const tx = ZENITH_4B_COORDS.turretPos.x;
            const ty = ZENITH_4B_COORDS.turretPos.y;
            const isScanned = inspected.includes('turret');
            const pulse = 0.78 + 0.22 * Math.sin(now * 0.006);
            drawUnitDepthShadow(ctx, state.map.id, tx, ty, 44, 14, true);

            if (turretCache?.turret) {
              const tImg = turretCache.turret;
              const targetH = 116;
              const targetW = (tImg.width / Math.max(1, tImg.height)) * targetH;
              ctx.save();
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(tImg, tx - targetW / 2, ty - targetH, targetW, targetH);
              ctx.restore();
            }

            // Brilho do núcleo (rosa-vermelho corrompido antes de escanear, azul-esmeralda após estabilizar)
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glowColor = isScanned
              ? 'rgba(56,189,248,0.55)'
              : 'rgba(244,63,94,0.6)';
            const g = ctx.createRadialGradient(tx, ty - 62, 4, tx, ty - 62, 34 * pulse);
            g.addColorStop(0, '#FFFFFF');
            g.addColorStop(0.35, glowColor);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(tx, ty - 62, 34 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            if (!isScanned && exp4B.stage === 'free_roam') {
              drawNpcSpeechBubble(tx, ty - 128, true);
            }
          },
        });

        tokyoDrawQueue.sort((a, b) => a.sortY - b.sortY);
      }
      let nextTokyoDrawIdx = 0;

      // Link luminoso de Combo em Dupla entre aliadas adjacentes (ex: Sailor Mercury & Tecna)
      if (!isExploration && !state.isPrologue) {
        const livingAllies = state.units.filter(
          (u) => u.faction === 'ally' && u.hp > 0
        );
        const activeLink =
          state.comboLinkSignal && performance.now() < state.comboLinkSignal.until
            ? state.comboLinkSignal
            : null;
        for (let i = 0; i < livingAllies.length; i++) {
          for (let j = i + 1; j < livingAllies.length; j++) {
            const a = livingAllies[i];
            const b = livingAllies[j];
            const dist = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
            if (dist !== 1) continue;

            const isMercuryTecna =
              (a.templateId === 'sailor_mercury' && b.templateId === 'tecna_winx') ||
              (a.templateId === 'tecna_winx' && b.templateId === 'sailor_mercury');
            const isSelectedPair =
              state.selectedUnitId === a.id || state.selectedUnitId === b.id;
            const isSignalPair =
              Boolean(activeLink) &&
              ((activeLink!.fromX === a.x &&
                activeLink!.fromY === a.y &&
                activeLink!.toX === b.x &&
                activeLink!.toY === b.y) ||
                (activeLink!.fromX === b.x &&
                  activeLink!.fromY === b.y &&
                  activeLink!.toX === a.x &&
                  activeLink!.toY === a.y));

            const pa = getUnitFeetPos(a.renderX, a.renderY);
            const pb = getUnitFeetPos(b.renderX, b.renderY);
            const ay = pa.y - 24;
            const by = pb.y - 24;
            const mx = (pa.x + pb.x) * 0.5;
            const my = (ay + by) * 0.5 - 6;
            const pulse = 0.55 + 0.45 * Math.sin(now * (isSignalPair ? 0.02 : 0.006));
            const intensity = isSignalPair ? 1 : isSelectedPair ? 0.82 : isMercuryTecna ? 0.55 : 0.34;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const linkGrad = ctx.createLinearGradient(pa.x, ay, pb.x, by);
            if (isMercuryTecna) {
              linkGrad.addColorStop(0, `rgba(56,189,248,${(0.75 * intensity * pulse).toFixed(3)})`);
              linkGrad.addColorStop(0.5, `rgba(254,240,138,${(0.95 * intensity).toFixed(3)})`);
              linkGrad.addColorStop(1, `rgba(74,222,128,${(0.75 * intensity * pulse).toFixed(3)})`);
            } else {
              linkGrad.addColorStop(0, `rgba(251,191,36,${(0.65 * intensity * pulse).toFixed(3)})`);
              linkGrad.addColorStop(0.5, `rgba(254,249,195,${(0.88 * intensity).toFixed(3)})`);
              linkGrad.addColorStop(1, `rgba(244,114,182,${(0.65 * intensity * pulse).toFixed(3)})`);
            }
            ctx.strokeStyle = linkGrad;
            ctx.lineCap = 'round';
            ctx.lineWidth = (isSignalPair ? 11 : isSelectedPair ? 6.5 : 4.2) * (0.8 + 0.3 * pulse);
            ctx.beginPath();
            ctx.moveTo(pa.x, ay);
            ctx.quadraticCurveTo(mx, my, pb.x, by);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,255,255,${(0.9 * intensity).toFixed(3)})`;
            ctx.lineWidth = isSignalPair ? 3.2 : 1.6;
            ctx.stroke();

            // Losango central brilhante do elo de dupla
            const diamondR = isSignalPair ? 9 + pulse * 5 : isSelectedPair ? 6 : 4;
            ctx.fillStyle = isSignalPair
              ? `rgba(254,249,195,${(0.95 * pulse).toFixed(3)})`
              : `rgba(253,224,71,${(0.78 * intensity).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(mx, my - diamondR);
            ctx.lineTo(mx + diamondR, my);
            ctx.lineTo(mx, my + diamondR);
            ctx.lineTo(mx - diamondR, my);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }

      for (const unit of sortedUnits) {
        const unitFeetPos = getUnitFeetPos(unit.renderX, unit.renderY);
        const unitSortY = unitFeetPos.y;
        while (
          nextTokyoDrawIdx < tokyoDrawQueue.length &&
          tokyoDrawQueue[nextTokyoDrawIdx].sortY <= unitSortY
        ) {
          tokyoDrawQueue[nextTokyoDrawIdx++].draw();
        }
        if (!berylOrbDrawn && unit.renderY > 1.85) {
          drawBerylPedestalOrb();
          berylOrbDrawn = true;
        }
        if (unit.hp <= 0 && unit.animState !== 'defeat') continue;
        if (
          isExploration &&
          unit.templateId === 'bunny_civil' &&
          state.exploration?.bunnyInBed
        ) {
          continue;
        }
        if (
          isClassroom3A &&
          state.exploration?.stage === 'cutscene' &&
          (state.exploration?.classroomRoomId ?? '3a_principal') === '3a_principal' &&
          ((unit.templateId === 'bunny_civil' && state.exploration?.bunnySeated3A && seatedBunnyReady) ||
            (unit.templateId === 'stella_civil' && state.exploration?.stellaSeated3A && seatedStellaReady))
        ) {
          continue;
        }
        if (
          state.exploration?.transformOverlay?.active &&
          state.exploration.transformOverlay.targetTemplateId === unit.templateId
        ) {
          continue;
        }
        if (
          isExploration &&
          state.exploration?.scene === '2a_tokyo' &&
          state.exploration.portalCrashBeat &&
          (unit.templateId === 'bunny_civil' || unit.templateId === 'stella_civil')
        ) {
          const loadedCrash = getProcessedPortalCrashFrames(
            'portal_crash_2a',
            PORTAL_CRASH_SHEET_URL
          );
          if (loadedCrash && loadedCrash.length === 3) {
            continue;
          }
        }

        const ux = unitFeetPos.x;
        const uy = gridCenterToWorld({ x: unit.renderX, y: unit.renderY }, gridProj).y;
        const feetAnchorY = unitFeetPos.y;
        const localCell = getTileLocalSize(unit.renderY, gridProj);
        const gridDepthScale = getGridDepthScale(unit.renderY, gridProj);
        const isSelected = unit.id === state.selectedUnitId;
        const depth2A =
          isExploration &&
          (state.exploration?.scene === '2a_tokyo' ||
            state.exploration?.scene === '2d_praca' ||
            state.exploration?.scene === '2e_escola')
            ? getDepthScale2A(feetAnchorY)
            : 1;
        const baseSpriteScale = computeUnitBaseSpriteScale({
          mapId: state.map.id,
          templateId: unit.templateId,
          isExploration,
          explorationScene: state.exploration?.scene,
          feetAnchorY,
          depth2A,
        });
        const spriteScale = baseSpriteScale * gridDepthScale;

        // Sombra 2.5D em camadas (direcional + oclusão ambiente + contato + reflexo de luz no piso)
        const shadowMult = spriteScale > 1 ? 1 + (spriteScale - 1) * 0.55 : 1;
        const shadowRx =
          gridProj.mode === 'perspective'
            ? Math.min(localCell.width * 0.34, (isExploration ? 18 : 22) * shadowMult)
            : (isExploration ? 18 : 21) * shadowMult;
        const shadowRy =
          gridProj.mode === 'perspective'
            ? Math.min(localCell.height * 0.19, (isExploration ? 6.5 : 8) * shadowMult)
            : (isExploration ? 6.5 : 7.5) * shadowMult;
        drawUnitDepthShadow(
          ctx,
          state.map.id,
          ux,
          feetAnchorY,
          shadowRx,
          shadowRy,
          isExploration
        );

        // Anel luminoso discreto nos pés indicando exatamente a célula clicável da unidade
        if (!state.isPrologue && !isExploration) {
          const ringY =
            gridProj.mode === 'perspective'
              ? gridToWorld(unit.renderX + 0.5, unit.renderY + 0.74, gridProj).y
              : feetAnchorY - 2;
          const ringRx =
            gridProj.mode === 'perspective'
              ? Math.max(15, Math.min(localCell.width * 0.36, 36))
              : 21 * shadowMult;
          const ringRy =
            gridProj.mode === 'perspective'
              ? Math.max(6.5, Math.min(localCell.height * 0.22, 13.5))
              : 9 * shadowMult;
          const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

          ctx.save();
          if (isSelected) {
            // Anel dourado luminoso duplo para a unidade selecionada
            ctx.fillStyle = `rgba(250, 204, 21, ${(0.1 + pulse * 0.08).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(ux, ringY, ringRx * 1.06, ringRy * 1.08, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(250, 204, 21, ${(0.45 + pulse * 0.22).toFixed(3)})`;
            ctx.lineWidth = 4.2;
            ctx.stroke();
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(ux, ringY, ringRx, ringRy, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (unit.faction === 'ally') {
            const isReady = !unit.hasActed || !unit.hasMoved;
            if (isReady) {
              ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
              ctx.beginPath();
              ctx.ellipse(ux, ringY, ringRx * 0.94, ringRy * 0.94, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = `rgba(56, 189, 248, ${(0.42 + pulse * 0.16).toFixed(3)})`;
              ctx.lineWidth = 1.75;
              ctx.stroke();
            } else {
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.ellipse(ux, ringY, ringRx * 0.88, ringRy * 0.88, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else {
            // Inimigo: anel carmesim-magenta bem discreto marcando onde clicar para mirar/atacar
            ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
            ctx.beginPath();
            ctx.ellipse(ux, ringY, ringRx * 0.94, ringRy * 0.94, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(251, 113, 133, 0.38)';
            ctx.lineWidth = 1.45;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Anel suave indicando a líder atualmente controlada na exploração em dupla (2C, 2D, 2E)
        if (
          isExploration &&
          (state.exploration?.scene === '2d_praca' ||
            state.exploration?.scene === '2e_escola' ||
            state.exploration?.scene === '5a_centro' ||
            state.exploration?.scene === '5b_crown' ||
            state.exploration?.scene === '5c_base' ||
            (state.exploration?.scene === '2a_tokyo' && state.exploration.scene2CMode)) &&
          state.exploration.stage === 'free_roam'
        ) {
          const isLeader =
            (state.exploration.activeLeader === 'stella' &&
              unit.templateId === 'stella_civil') ||
            (state.exploration.activeLeader !== 'stella' &&
              unit.templateId === 'bunny_civil');
          if (isLeader) {
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
            ctx.save();
            ctx.strokeStyle =
              unit.templateId === 'stella_civil'
                ? `rgba(250, 204, 21, ${(0.7 + pulse * 0.25).toFixed(3)})`
                : `rgba(244, 114, 182, ${(0.7 + pulse * 0.25).toFixed(3)})`;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.ellipse(ux, feetAnchorY, shadowRx + 5, shadowRy + 3, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Recorte limpo do Sprite Sheet (sem sangrar quadros vizinhos e ancorado pelos pés)
        const usePajamaSprite =
          isExploration &&
          unit.templateId === 'bunny_civil' &&
          state.exploration?.bunnyOutfit === 'pajama';
        const useStellaUniformSprite =
          isExploration &&
          unit.templateId === 'stella_civil' &&
          state.exploration?.stellaOutfit === 'uniform';
        const spriteTemplateKey = usePajamaSprite
          ? 'bunny_pajama'
          : useStellaUniformSprite
          ? 'stella_uniform'
          : unit.templateId;
        const assetSlot =
          CHARACTER_ASSETS[spriteTemplateKey] ?? CHARACTER_ASSETS.galaxia;
        const processedBundle = assetSlot.spriteBundle
          ? getProcessedCharacterAssets(spriteTemplateKey, assetSlot.spriteBundle)
          : null;

        ctx.save();
        if (processedBundle?.smoothRender) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
        } else {
          ctx.imageSmoothingEnabled = false;
        }
        if (
          !state.isPrologue &&
          unit.hasActed &&
          unit.hasMoved &&
          unit.faction === 'ally' &&
          unit.animState === 'idle'
        ) {
          ctx.globalAlpha = 0.65;
        }
        if (typeof unit.visualAlpha === 'number') {
          ctx.globalAlpha *= Math.max(0, Math.min(1, unit.visualAlpha));
        }

        if (processedBundle) {
          const resolved = resolveCharacterFrame(
            processedBundle,
            unit.animState,
            unit.direction,
            unit.animTimer
          );
          const drawW = Math.round(80 * spriteScale);
          const drawH = Math.round(75 * spriteScale);
          const scaleX = drawW / processedBundle.frameWidth;
          const scaleY = drawH / processedBundle.frameHeight;

          // Ancora exatamente no centro inferior (pés da personagem sobre a sombra do tile)
          let jumpOffsetY = 0;
          let stairWobbleX = 0;
          if (
            isExploration &&
            unit.templateId === 'bunny_civil' &&
            state.exploration?.stage === 'stair_fall' &&
            state.exploration?.stairFallPhase === 'sliding'
          ) {
            const sp = state.exploration.stairFallProgress ?? 0;
            jumpOffsetY = -Math.abs(Math.sin(sp * Math.PI * 3)) * 12;
            stairWobbleX = Math.sin(sp * Math.PI * 4) * 3.5;
          }

          // Giro rápido de 1 volta no próprio eixo durante a troca de roupa no guarda-roupa (~0.5s)
          const spinAngle =
            isExploration &&
            unit.templateId === 'bunny_civil' &&
            state.exploration?.stage === 'changing_clothes'
              ? state.exploration.bunnySpinAngle ?? 0
              : 0;
          const spinScaleX = spinAngle > 0 ? Math.cos(spinAngle) : 1;
          const spinLiftY = spinAngle > 0 ? -Math.sin(Math.min(Math.PI, spinAngle / 2)) * 12 : 0;

          // Comedic 3-beat portal crash animation (falling -> squashed -> arguing)
          const crashBeat =
            isExploration && state.exploration?.scene === '2a_tokyo'
              ? state.exploration.portalCrashBeat ?? null
              : null;
          let extraScaleX = 1;
          let extraScaleY = 1;
          let extraRot = 0;
          let extraOffsetY = 0;
          if (crashBeat === 'falling' && unit.templateId === 'stella_civil') {
            extraRot = Math.PI + Math.sin(now * 0.014) * 0.25;
            extraOffsetY = -42;
          } else if (crashBeat === 'squashed') {
            if (unit.templateId === 'bunny_civil') {
              extraScaleX = 1.34;
              extraScaleY = 0.44;
              extraOffsetY = 6;
            } else if (unit.templateId === 'stella_civil') {
              extraOffsetY = -18 + Math.abs(Math.sin(now * 0.01)) * -4;
            }
          } else if (crashBeat === 'arguing') {
            if (unit.templateId === 'bunny_civil' || unit.templateId === 'stella_civil') {
              extraScaleY = 0.88 + Math.sin(now * 0.016 + (unit.templateId === 'bunny_civil' ? 0 : Math.PI)) * 0.06;
              extraOffsetY = 8 - Math.abs(Math.sin(now * 0.012 + (unit.templateId === 'bunny_civil' ? 0 : 1.5))) * 5;
              extraRot =
                (unit.templateId === 'bunny_civil' ? 0.08 : -0.08) *
                Math.sin(now * 0.018);
            }
          }

          // Respiração contínua Idle durante cutscenes do Prólogo e exploração
          const isIdleBreath = unit.animState === 'idle' && spinAngle === 0 && !crashBeat;
          const phase = unit.id.length * 0.7;
          const breathClock = isExploration ? now * 0.0034 : unit.animTimer * 3.2;
          const breathWave = isIdleBreath ? Math.sin(breathClock + phase) : 0;
          const breathScaleY = isIdleBreath ? 1 + breathWave * 0.028 : 1;
          const breathBobY = isIdleBreath ? breathWave * 1.1 : 0;

          // Sincronia de pose de combate (breve avanço + pulso sutil na cor da unidade)
          const poseFx = computeBattlePoseFeedback(
            unit.animState,
            unit.direction,
            unit.animTimer,
            isExploration,
            unit.templateId
          );
          if (poseFx.pulseAlpha > 0.01) {
            const isStellaSolarCast =
              unit.templateId === 'stella_winx' && unit.animState === 'cast';
            const isSailorMoonCast =
              unit.templateId === 'sailor_moon' && unit.animState === 'cast';
            const isSailorMoonSupport =
              unit.templateId === 'sailor_moon' && unit.animState === 'cheer';
            const isGalaxiaCast =
              unit.templateId === 'galaxia' && unit.animState === 'cast';
            const isGalaxiaSupport =
              unit.templateId === 'galaxia' && unit.animState === 'cheer';
            const isDarcyPose =
              unit.templateId === 'darcy' &&
              (unit.animState === 'cast' || unit.animState === 'cheer');
            const isIcyPose =
              unit.templateId === 'icy' &&
              (unit.animState === 'cast' || unit.animState === 'cheer');
            const isStormyPose =
              unit.templateId === 'stormy' &&
              (unit.animState === 'cast' || unit.animState === 'cheer');
            const isFeaturedPose =
              isStellaSolarCast ||
              isSailorMoonCast ||
              isSailorMoonSupport ||
              isGalaxiaCast ||
              isGalaxiaSupport ||
              isDarcyPose ||
              isIcyPose ||
              isStormyPose;
            const auraColor = isStellaSolarCast
              ? '#FFD700'
              : isSailorMoonCast
              ? '#FFB6C1'
              : isSailorMoonSupport
              ? '#FEF08A'
              : isGalaxiaCast
              ? '#60A5FA'
              : isGalaxiaSupport
              ? '#FFD700'
              : isDarcyPose
              ? unit.animState === 'cheer'
                ? '#C084FC'
                : '#6D28D9'
              : isIcyPose
              ? unit.animState === 'cheer'
                ? '#BAE6FD'
                : '#38BDF8'
              : isStormyPose
              ? unit.animState === 'cheer'
                ? '#FDE047'
                : '#818CF8'
              : assetSlot.palette.aura;
            const accentColor = isStellaSolarCast
              ? '#FFF8DC'
              : isSailorMoonCast
              ? '#FEF08A'
              : isSailorMoonSupport
              ? '#E2E8F0'
              : isGalaxiaCast
              ? '#FFD700'
              : isGalaxiaSupport
              ? '#FEF08A'
              : isDarcyPose
              ? '#312E81'
              : isIcyPose
              ? '#E0F2FE'
              : isStormyPose
              ? '#FDE047'
              : assetSlot.palette.accent;
            drawMagicBloomHalo(
              ctx,
              ux + poseFx.offsetX,
              feetAnchorY + poseFx.offsetY - drawH * 0.44,
              drawH * (isFeaturedPose ? 0.74 : 0.66),
              auraColor,
              accentColor,
              poseFx.pulseAlpha
            );
          }

          ctx.translate(
            ux + stairWobbleX + poseFx.offsetX,
            feetAnchorY + jumpOffsetY + spinLiftY + breathBobY + extraOffsetY + poseFx.offsetY
          );
          if (extraRot !== 0) {
            ctx.translate(0, -drawH * 0.42);
            ctx.rotate(extraRot);
            ctx.translate(0, drawH * 0.42);
          }
          const dirFlip = resolved.flipX ? -1 : 1;
          const safeSpinX = Math.abs(spinScaleX) < 0.08 ? (spinScaleX < 0 ? -0.08 : 0.08) : spinScaleX;
          const vScale = typeof unit.visualScale === 'number' ? unit.visualScale : 1;
          ctx.scale(
            dirFlip * safeSpinX * extraScaleX * poseFx.scaleX * vScale,
            breathScaleY * extraScaleY * poseFx.scaleY * vScale
          );
          if (resolved.canvas instanceof HTMLCanvasElement) {
            if (
              isExploration &&
              state.exploration?.scene === '5b_crown' &&
              unit.templateId === 'mamoru_civil'
            ) {
              // Clip lower torso cleanly behind the golden counter front edge
              ctx.save();
              ctx.beginPath();
              ctx.rect(-processedBundle.anchorX * scaleX - 20, -drawH - 20, drawW + 40, drawH * 0.56 + 20);
              ctx.clip();
              ctx.drawImage(
                resolved.canvas,
                -processedBundle.anchorX * scaleX,
                -processedBundle.anchorY * scaleY,
                drawW,
                drawH
              );
              ctx.restore();
            } else {
              ctx.drawImage(
                resolved.canvas,
                -processedBundle.anchorX * scaleX,
                -processedBundle.anchorY * scaleY,
                drawW,
                drawH
              );
            }
          }
          // Soft animated anime blush marks on Bunny's cheeks during the Mamoru encounter
          if (
            isExploration &&
            unit.templateId === 'bunny_civil' &&
            state.exploration?.bunnyBlushActive
          ) {
            const blushAlpha = 0.58 + 0.25 * Math.sin(now * 0.008);
            ctx.save();
            ctx.fillStyle = `rgba(251, 113, 133, ${blushAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(-8 * spriteScale, -drawH * 0.67, 5.5 * spriteScale, 2.8 * spriteScale, 0, 0, Math.PI * 2);
            ctx.ellipse(8 * spriteScale, -drawH * 0.67, 5.5 * spriteScale, 2.8 * spriteScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (unit.hitFlashTimer > 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
            ctx.beginPath();
            ctx.arc(0, -26, 22, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (assetSlot.spriteBundle?.layout === 'hero_3x3') {
          // Wait briefly for the Jeanne d'Arc 3x3 battle sprite sheet instead of falling back to old chibi sprites
          const shimmerAlpha = 0.25 + 0.15 * Math.sin(now * 0.008);
          ctx.fillStyle = `rgba(250, 204, 21, ${shimmerAlpha})`;
          ctx.beginPath();
          ctx.ellipse(ux, feetAnchorY - 26, 18 * spriteScale, 28 * spriteScale, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const cfg = assetSlot.spriteConfig;
          const animSpec = cfg.animations[unit.animState] ?? cfg.animations.idle;

          const customImg = assetSlot.spriteSheetUrl
            ? loadExternalImage(assetSlot.spriteSheetUrl)
            : null;
          const sheetSource: HTMLImageElement | HTMLCanvasElement =
            customImg ?? getCharacterSpriteSheet(unit.templateId);

          const rawFrame = Math.max(0, Math.floor((Number.isFinite(unit.animTimer) ? unit.animTimer : 0) * animSpec.fps));
          const frameCol = animSpec.loop
            ? rawFrame % animSpec.frames
            : Math.min(animSpec.frames - 1, rawFrame);

          const sx = cfg.margin + frameCol * (cfg.frameWidth + cfg.spacing);
          const sy = cfg.margin + animSpec.row * (cfg.frameHeight + cfg.spacing);

          const drawSize = 50;
          const fallbackPoseFx = computeBattlePoseFeedback(
            unit.animState,
            unit.direction,
            unit.animTimer,
            isExploration,
            unit.templateId
          );
          if (fallbackPoseFx.pulseAlpha > 0.01) {
            const isStellaSolarCast =
              unit.templateId === 'stella_winx' && unit.animState === 'cast';
            const isSailorMoonCast =
              unit.templateId === 'sailor_moon' && unit.animState === 'cast';
            const isSailorMoonSupport =
              unit.templateId === 'sailor_moon' && unit.animState === 'cheer';
            const isGalaxiaCast =
              unit.templateId === 'galaxia' && unit.animState === 'cast';
            const isGalaxiaSupport =
              unit.templateId === 'galaxia' && unit.animState === 'cheer';
            const isDarcyPose =
              unit.templateId === 'darcy' &&
              (unit.animState === 'cast' || unit.animState === 'cheer');
            const isIcyPose =
              unit.templateId === 'icy' &&
              (unit.animState === 'cast' || unit.animState === 'cheer');
            const isStormyPose =
              unit.templateId === 'stormy' &&
              (unit.animState === 'cast' || unit.animState === 'cheer');
            const isFeaturedPose =
              isStellaSolarCast ||
              isSailorMoonCast ||
              isSailorMoonSupport ||
              isGalaxiaCast ||
              isGalaxiaSupport ||
              isDarcyPose ||
              isIcyPose ||
              isStormyPose;
            const auraColor = isStellaSolarCast
              ? '#FFD700'
              : isSailorMoonCast
              ? '#FFB6C1'
              : isSailorMoonSupport
              ? '#FEF08A'
              : isGalaxiaCast
              ? '#60A5FA'
              : isGalaxiaSupport
              ? '#FFD700'
              : isDarcyPose
              ? unit.animState === 'cheer'
                ? '#C084FC'
                : '#6D28D9'
              : isIcyPose
              ? unit.animState === 'cheer'
                ? '#BAE6FD'
                : '#38BDF8'
              : isStormyPose
              ? unit.animState === 'cheer'
                ? '#FDE047'
                : '#818CF8'
              : assetSlot.palette.aura;
            const accentColor = isStellaSolarCast
              ? '#FFF8DC'
              : isSailorMoonCast
              ? '#FEF08A'
              : isSailorMoonSupport
              ? '#E2E8F0'
              : isGalaxiaCast
              ? '#FFD700'
              : isGalaxiaSupport
              ? '#FEF08A'
              : isDarcyPose
              ? '#312E81'
              : isIcyPose
              ? '#E0F2FE'
              : isStormyPose
              ? '#FDE047'
              : assetSlot.palette.accent;
            drawMagicBloomHalo(
              ctx,
              ux + fallbackPoseFx.offsetX,
              uy - 4 + fallbackPoseFx.offsetY,
              drawSize * (isFeaturedPose ? 1.0 : 0.9),
              auraColor,
              accentColor,
              fallbackPoseFx.pulseAlpha
            );
          }
          ctx.translate(ux + fallbackPoseFx.offsetX, uy - 4 + fallbackPoseFx.offsetY);
          if (unit.direction === 'left') {
            ctx.scale(-1 * fallbackPoseFx.scaleX, fallbackPoseFx.scaleY);
          } else {
            ctx.scale(fallbackPoseFx.scaleX, fallbackPoseFx.scaleY);
          }
          ctx.drawImage(
            sheetSource,
            sx,
            sy,
            cfg.frameWidth,
            cfg.frameHeight,
            -drawSize / 2,
            -drawSize / 2,
            drawSize,
            drawSize
          );
          if (unit.hitFlashTimer > 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath();
            ctx.arc(0, 0, drawSize * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Animação cômica/mágica de estrelinhas e brilhos dourados e rosa cobrindo a Bunny (~0.8s)
        if (
          isExploration &&
          unit.templateId === 'bunny_civil' &&
          state.exploration?.stage === 'changing_clothes' &&
          (state.exploration.outfitSparkleProgress ?? 0) > 0
        ) {
          const sp = Math.max(0, Math.min(1, state.exploration.outfitSparkleProgress ?? 0));
          const env = Math.sin(sp * Math.PI);
          const cy = feetAnchorY - 66;
          ctx.save();
          // Nuvem luminosa dourada e rosa cobrindo a troca de roupa
          const burstGrad = ctx.createRadialGradient(ux, cy, 8, ux, cy, 56 + env * 18);
          burstGrad.addColorStop(0, `rgba(255, 251, 235, ${0.95 * env})`);
          burstGrad.addColorStop(0.45, `rgba(244, 114, 182, ${0.82 * env})`);
          burstGrad.addColorStop(0.8, `rgba(250, 204, 21, ${0.48 * env})`);
          burstGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = burstGrad;
          ctx.beginPath();
          ctx.arc(ux, cy, 68, 0, Math.PI * 2);
          ctx.fill();

          // Fumaça cômica fofa em pétalas ao redor da Bunny
          for (let c = 0; c < 6; c++) {
            const ang = sp * Math.PI * 2.2 + (c * Math.PI * 2) / 6;
            const rad = 18 + Math.sin(sp * Math.PI * 2 + c) * 8;
            const px = ux + Math.cos(ang) * rad;
            const py = cy + Math.sin(ang) * (rad * 0.78);
            ctx.fillStyle =
              c % 2 === 0
                ? `rgba(251, 207, 232, ${0.86 * env})`
                : `rgba(254, 240, 138, ${0.86 * env})`;
            ctx.beginPath();
            ctx.arc(px, py, 16 * env + 4, 0, Math.PI * 2);
            ctx.fill();
          }

          // Estrelinhas e brilhos dourados & rosa girando
          for (let s = 0; s < 10; s++) {
            const ang = sp * Math.PI * 4 + (s * Math.PI * 2) / 10;
            const dist = 24 + Math.sin(sp * Math.PI) * 34 + (s % 2) * 10;
            const sx = ux + Math.cos(ang) * dist;
            const sy = cy + Math.sin(ang) * (dist * 0.85);
            ctx.globalAlpha = Math.max(0, Math.min(1, env * 1.15));
            ctx.fillStyle =
              s % 3 === 0 ? '#FACC15' : s % 3 === 1 ? '#F472B6' : '#FFFFFF';
            ctx.font = `bold ${s % 2 === 0 ? 20 : 15}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(s % 2 === 0 ? '★' : '✦', sx, sy);
          }
          ctx.restore();
        }

        // Efeitos visuais da queda na escada da Cena 1B ("!" e impacto/estrelinhas)
        if (
          isExploration &&
          unit.templateId === 'bunny_civil' &&
          state.exploration?.stage === 'stair_fall'
        ) {
          if (state.exploration.stairFallPhase === 'alert') {
            const popY =
              computeOverheadBubbleY(feetAnchorY, Math.round(75 * spriteScale), 20) +
              Math.sin(now * 0.03) * 3;
            ctx.save();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.roundRect(ux - 16, popY - 22, 32, 30, 8);
            ctx.fill();
            ctx.strokeStyle = '#E11D48';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.fillStyle = '#E11D48';
            ctx.font = '900 20px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', ux, popY - 6);
            ctx.restore();
          } else if (state.exploration.stairFallPhase === 'landed') {
            ctx.save();
            const p = Math.min(1, unit.animTimer / 0.36);
            ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - p)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(ux, feetAnchorY, 20 + p * 36, 8 + p * 15, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else if (state.exploration.stairFallPhase === 'dizzy') {
            ctx.save();
            // Estrelinhas sutis girando sobre a Bunny sentada tonta
            const dizzyY = computeOverheadBubbleY(feetAnchorY, Math.round(62 * spriteScale), 6);
            for (let s = 0; s < 3; s++) {
              const ang = now * 0.008 + (s * Math.PI * 2) / 3;
              const sx = ux + Math.cos(ang) * 24;
              const sy = dizzyY + Math.sin(ang) * 6;
              ctx.fillStyle = s % 2 === 0 ? '#FACC15' : '#FFFFFF';
              ctx.font = 'bold 14px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('★', sx, sy);
            }
            ctx.restore();
          }
        }

        // Estrelinhas girando quando Bunny é esmagada pela Stella no crash do portal
        if (
          isExploration &&
          state.exploration?.scene === '2a_tokyo' &&
          state.exploration.portalCrashBeat === 'squashed' &&
          unit.templateId === 'bunny_civil'
        ) {
          ctx.save();
          const squashStarY = computeOverheadBubbleY(feetAnchorY, Math.round(66 * spriteScale), 8);
          for (let s = 0; s < 4; s++) {
            const ang = now * 0.009 + (s * Math.PI * 2) / 4;
            const sx = ux + Math.cos(ang) * 34;
            const sy = squashStarY + Math.sin(ang) * 9;
            ctx.fillStyle = s % 2 === 0 ? '#FACC15' : '#FFFFFF';
            ctx.font = 'bold 17px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★', sx, sy);
          }
          ctx.restore();
        }

        // Balão de fala flutuante sobre a Stella na Sala de Aula (Cena 3A)
        if (
          isExploration &&
          state.exploration?.scene === '3a_sala' &&
          state.exploration.stage === 'free_roam' &&
          state.exploration.nearbyClassroomNpcId === 'stella' &&
          !state.exploration.activeClassroomNpcId &&
          unit.templateId === 'stella_civil'
        ) {
          drawNpcSpeechBubble(
            ux,
            computeOverheadBubbleY(feetAnchorY, Math.round(75 * spriteScale), 10),
            true
          );
        }

        // Barra de HP (oculta durante cenas do Prólogo e exploração)
        if (!state.isPrologue && !isExploration) {
          if (unit.hp > 0) {
            const barW = 42;
            const barH = 5;
            const bx = ux - barW / 2;
            const by = processedBundle
              ? computeOverheadBarY({
                  feetAnchorY,
                  drawH: Math.round(75 * spriteScale),
                  anchorYRatio: processedBundle.anchorY / Math.max(1, processedBundle.frameHeight),
                  barHeight: barH,
                  gap: 10,
                  minTopY: 16,
                })
              : Math.max(16, uy - 54);
            const ratio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));

            ctx.fillStyle = 'rgba(7, 9, 23, 0.88)';
            ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
            ctx.fillStyle =
              unit.faction === 'ally'
                ? ratio > 0.35
                  ? '#38BDF8'
                  : '#F59E0B'
                : '#F43F5E';
            ctx.fillRect(bx, by, barW * ratio, barH);

            if (unit.barrierHp && unit.barrierHp > 0) {
              ctx.fillStyle = '#FACC15';
              ctx.fillRect(bx, by - 3, barW * Math.min(1, unit.barrierHp / 25), 2);
              ctx.save();
              ctx.strokeStyle = `rgba(250, 204, 21, ${(0.45 + 0.25 * Math.sin(now * 0.008)).toFixed(3)})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(ux, uy - 24 * spriteScale * 0.45, 24 * spriteScale * 0.8, 34 * spriteScale * 0.72, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Auras visuais + ícones flutuantes de Buffs & Debuffs
            if (unit.statusEffects && unit.statusEffects.length > 0) {
              const pulse = 0.5 + 0.5 * Math.sin(now * 0.007 + unit.x);
              for (const st of unit.statusEffects) {
                ctx.save();
                if (st.id === 'cosmic_shield') {
                  // Anel e halo dourado de Escudo Cósmico
                  const auraGrad = ctx.createRadialGradient(
                    ux,
                    feetAnchorY - 28 * spriteScale * 0.55,
                    6,
                    ux,
                    feetAnchorY - 28 * spriteScale * 0.55,
                    36 * shadowMult
                  );
                  auraGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.18 + 0.1 * pulse).toFixed(3)})`);
                  auraGrad.addColorStop(0.65, `rgba(250, 204, 21, ${(0.24 + 0.12 * pulse).toFixed(3)})`);
                  auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
                  ctx.fillStyle = auraGrad;
                  ctx.beginPath();
                  ctx.arc(ux, feetAnchorY - 28 * spriteScale * 0.55, 36 * shadowMult, 0, Math.PI * 2);
                  ctx.fill();

                  ctx.strokeStyle = `rgba(253, 224, 71, ${(0.62 + 0.28 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 27 * shadowMult, 11 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  for (let i = 0; i < 3; i++) {
                    const a = now * 0.0032 + (i * Math.PI * 2) / 3;
                    const px = ux + Math.cos(a) * (25 * shadowMult);
                    const py = feetAnchorY - 24 - Math.sin(a) * 14;
                    ctx.fillStyle = '#FEF08A';
                    ctx.font = 'bold 11px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('✦', px, py);
                  }
                } else if (st.id === 'frozen_slow' || st.id === 'freeze') {
                  // Anel e cristais ciano de Congelado / Lentidão / Congelamento (1t)
                  ctx.strokeStyle = `rgba(34, 211, 238, ${(0.68 + 0.26 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.4;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 26 * shadowMult, 10.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.fillStyle = `rgba(103, 232, 249, ${(0.18 + 0.1 * pulse).toFixed(3)})`;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY - 20 * shadowMult * 0.5, 22 * shadowMult, 28 * shadowMult * 0.72, 0, 0, Math.PI * 2);
                  ctx.fill();
                  for (let i = 0; i < 3; i++) {
                    const a = now * 0.002 + (i * Math.PI * 2) / 3;
                    const px = ux + Math.cos(a) * (24 * shadowMult);
                    const py = feetAnchorY - 22 + Math.sin(a * 1.4) * 10;
                    ctx.fillStyle = '#A5F3FC';
                    ctx.font = 'bold 12px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('❄', px, py);
                  }
                } else if (st.id === 'armor_break') {
                  // Aura magenta/rosa de Defesa Reduzida
                  ctx.strokeStyle = `rgba(244, 63, 94, ${(0.68 + 0.28 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.setLineDash([5, 3]);
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 27 * shadowMult, 11 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  const a = -now * 0.004;
                  ctx.fillStyle = '#FDA4AF';
                  ctx.font = 'bold 11px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('▼', ux + Math.cos(a) * (22 * shadowMult), feetAnchorY - 30);
                  ctx.fillText('▼', ux + Math.cos(a + Math.PI) * (22 * shadowMult), feetAnchorY - 18);
                } else if (st.id === 'water_barrier') {
                  // Esfera translúcida azul de Barreira de Água (DEF/RES↑)
                  const bGrad = ctx.createRadialGradient(
                    ux,
                    feetAnchorY - 24 * spriteScale * 0.55,
                    5,
                    ux,
                    feetAnchorY - 24 * spriteScale * 0.55,
                    33 * shadowMult
                  );
                  bGrad.addColorStop(0, `rgba(224,242,254,${(0.14 + 0.08 * pulse).toFixed(3)})`);
                  bGrad.addColorStop(0.7, `rgba(56,189,248,${(0.24 + 0.1 * pulse).toFixed(3)})`);
                  bGrad.addColorStop(1, 'rgba(14,165,233,0)');
                  ctx.fillStyle = bGrad;
                  ctx.beginPath();
                  ctx.arc(ux, feetAnchorY - 24 * spriteScale * 0.55, 33 * shadowMult, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.strokeStyle = `rgba(125,211,252,${(0.68 + 0.24 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.1;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 26 * shadowMult, 10.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                } else if (st.id === 'firewall_hex') {
                  // Hexágono verde neon de Firewall Hexagonal (-30% dano)
                  const hexR = (25 + 3 * pulse) * shadowMult;
                  ctx.strokeStyle = `rgba(74,222,128,${(0.72 + 0.22 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.beginPath();
                  for (let s = 0; s <= 6; s++) {
                    const ang = (s * Math.PI) / 3 + now * 0.0012;
                    const hx = ux + Math.cos(ang) * hexR;
                    const hy = feetAnchorY - 22 + Math.sin(ang) * hexR * 0.72;
                    if (s === 0) ctx.moveTo(hx, hy);
                    else ctx.lineTo(hx, hy);
                  }
                  ctx.stroke();
                } else if (st.id === 'system_overload') {
                  // Glitch elétrico verde/magenta de Sobrecarga de Sistema (DEF/VEL↓)
                  ctx.strokeStyle = `rgba(163,230,53,${(0.7 + 0.25 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.setLineDash([4, 3]);
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 26 * shadowMult, 10.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  ctx.fillStyle = '#BEF264';
                  ctx.font = 'bold 11px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('⚡', ux + Math.sin(now * 0.01) * 18 * shadowMult, feetAnchorY - 30);
                } else if (st.id === 'bubble_mist') {
                  ctx.strokeStyle = `rgba(186,230,253,${(0.65 + 0.25 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 1.6;
                  for (let i = 0; i < 3; i++) {
                    const ang = now * 0.0028 + (i * Math.PI * 2) / 3;
                    ctx.beginPath();
                    ctx.arc(ux + Math.cos(ang) * 20 * shadowMult, feetAnchorY - 18 - (i * 6), 4.5, 0, Math.PI * 2);
                    ctx.stroke();
                  }
                } else if (st.id === 'overcharged') {
                  // Aura elétrica verde-limão e dourada de Sobrecarregada (+35% ATQ/MAG, +1 MOV)
                  const ocGrad = ctx.createRadialGradient(
                    ux,
                    feetAnchorY - 26 * spriteScale * 0.55,
                    6,
                    ux,
                    feetAnchorY - 26 * spriteScale * 0.55,
                    38 * shadowMult
                  );
                  ocGrad.addColorStop(0, `rgba(217, 249, 157, ${(0.22 + 0.1 * pulse).toFixed(3)})`);
                  ocGrad.addColorStop(0.6, `rgba(132, 204, 22, ${(0.24 + 0.12 * pulse).toFixed(3)})`);
                  ocGrad.addColorStop(1, 'rgba(74, 222, 128, 0)');
                  ctx.fillStyle = ocGrad;
                  ctx.beginPath();
                  ctx.arc(ux, feetAnchorY - 26 * spriteScale * 0.55, 38 * shadowMult, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.strokeStyle = `rgba(163, 230, 53, ${(0.72 + 0.25 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.3;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 27 * shadowMult, 11 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.fillStyle = '#FEF08A';
                  ctx.font = 'bold 12px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('⚡', ux + Math.cos(now * 0.008) * 24 * shadowMult, feetAnchorY - 28);
                  ctx.fillText('⚡', ux - Math.cos(now * 0.008) * 24 * shadowMult, feetAnchorY - 14);
                } else if (st.id === 'blind') {
                  // Pétalas rosadas e névoa de Cegueira (-30% Acerto)
                  ctx.strokeStyle = `rgba(244, 114, 182, ${(0.62 + 0.28 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2;
                  ctx.setLineDash([4, 4]);
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 24 * shadowMult, 9.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  for (let i = 0; i < 3; i++) {
                    const ang = now * 0.0034 + (i * Math.PI * 2) / 3;
                    ctx.fillStyle = '#FBCFE8';
                    ctx.font = 'bold 11px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('✿', ux + Math.cos(ang) * 22 * shadowMult, feetAnchorY - 24 + Math.sin(ang * 1.3) * 8);
                  }
                } else if (st.id === 'paralyzed') {
                  // Arcos amarelos estáticos de Paralisia (perde próximo turno)
                  ctx.strokeStyle = `rgba(250, 204, 21, ${(0.76 + 0.22 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.4;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 26 * shadowMult, 10.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.fillStyle = '#FDE047';
                  ctx.font = 'bold 13px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('⚡', ux + Math.sin(now * 0.014) * 16 * shadowMult, feetAnchorY - 34);
                } else if (st.id === 'hypnosis') {
                  // Espiral violeta de Hipnose (-30% acerto, -25% MAG)
                  ctx.strokeStyle = `rgba(168, 85, 247, ${(0.72 + 0.24 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.setLineDash([5, 4]);
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 26 * shadowMult, 10.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  ctx.fillStyle = '#E9D5FF';
                  ctx.font = 'bold 12px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('◎', ux + Math.cos(now * 0.004) * 18 * shadowMult, feetAnchorY - 34);
                } else if (st.id === 'mirror_evasion') {
                  // Aura violeta-escura de Espelhos Ilusórios (+25% Evasão, +6 RES)
                  ctx.strokeStyle = `rgba(192, 132, 252, ${(0.68 + 0.25 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 27 * shadowMult, 11 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.fillStyle = '#C4B5FD';
                  ctx.font = 'bold 12px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('◆', ux + Math.sin(now * 0.003) * 21 * shadowMult, feetAnchorY - 26);
                } else if (st.id === 'crystal_armor') {
                  // Escudo hexagonal azul-gelo de Armadura de Cristal
                  ctx.strokeStyle = `rgba(125, 211, 252, ${(0.74 + 0.22 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.4;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 28 * shadowMult, 11.5 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                } else if (st.id === 'storm_charge') {
                  // Aura eletromagnética índigo-dourada (+SPD, +25% MAG)
                  ctx.strokeStyle = `rgba(129, 140, 248, ${(0.74 + 0.22 * pulse).toFixed(3)})`;
                  ctx.lineWidth = 2.2;
                  ctx.beginPath();
                  ctx.ellipse(ux, feetAnchorY, 27 * shadowMult, 11 * shadowMult, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.fillStyle = '#FDE047';
                  ctx.font = 'bold 11px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('⚡', ux - Math.cos(now * 0.01) * 18 * shadowMult, feetAnchorY - 28);
                }
                ctx.restore();
              }

              // Selos compactos acima da barra de HP
              ctx.save();
              const badgeGap = 20;
              const totalBadgeW = unit.statusEffects.length * badgeGap;
              let badgeStartX = ux - totalBadgeW / 2 + badgeGap / 2;
              const badgeY = by - (unit.barrierHp && unit.barrierHp > 0 ? 12 : 9);
              for (const st of unit.statusEffects) {
                const bg =
                  st.id === 'cosmic_shield'
                    ? 'rgba(113, 63, 18, 0.94)'
                    : st.id === 'frozen_slow' || st.id === 'freeze'
                    ? 'rgba(8, 51, 68, 0.94)'
                    : st.id === 'crystal_armor'
                    ? 'rgba(12, 74, 110, 0.95)'
                    : st.id === 'hypnosis'
                    ? 'rgba(76, 29, 149, 0.96)'
                    : st.id === 'mirror_evasion'
                    ? 'rgba(49, 46, 129, 0.95)'
                    : st.id === 'storm_charge'
                    ? 'rgba(55, 48, 163, 0.96)'
                    : st.id === 'water_barrier'
                    ? 'rgba(12, 74, 110, 0.94)'
                    : st.id === 'firewall_hex'
                    ? 'rgba(20, 83, 45, 0.94)'
                    : st.id === 'system_overload'
                    ? 'rgba(54, 83, 20, 0.94)'
                    : st.id === 'overcharged'
                    ? 'rgba(26, 46, 5, 0.96)'
                    : st.id === 'paralyzed'
                    ? 'rgba(113, 63, 18, 0.96)'
                    : st.id === 'blind'
                    ? 'rgba(131, 24, 67, 0.96)'
                    : st.id === 'bubble_mist'
                    ? 'rgba(14, 116, 144, 0.94)'
                    : 'rgba(136, 19, 55, 0.94)';
                const stroke =
                  st.id === 'cosmic_shield'
                    ? '#FDE047'
                    : st.id === 'frozen_slow' || st.id === 'freeze'
                    ? '#67E8F9'
                    : st.id === 'crystal_armor'
                    ? '#BAE6FD'
                    : st.id === 'hypnosis'
                    ? '#C084FC'
                    : st.id === 'mirror_evasion'
                    ? '#DDD6FE'
                    : st.id === 'storm_charge'
                    ? '#FDE047'
                    : st.id === 'water_barrier'
                    ? '#7DD3FC'
                    : st.id === 'firewall_hex'
                    ? '#4ADE80'
                    : st.id === 'system_overload'
                    ? '#BEF264'
                    : st.id === 'overcharged'
                    ? '#A3E635'
                    : st.id === 'paralyzed'
                    ? '#FDE047'
                    : st.id === 'blind'
                    ? '#F9A8D4'
                    : st.id === 'bubble_mist'
                    ? '#BAE6FD'
                    : '#FDA4AF';
                const symbol =
                  st.id === 'cosmic_shield'
                    ? '🛡'
                    : st.id === 'frozen_slow' || st.id === 'freeze'
                    ? '❄'
                    : st.id === 'crystal_armor'
                    ? '⬡'
                    : st.id === 'hypnosis'
                    ? '◎'
                    : st.id === 'mirror_evasion'
                    ? '◆'
                    : st.id === 'storm_charge'
                    ? '⚡'
                    : st.id === 'water_barrier'
                    ? '💧'
                    : st.id === 'firewall_hex'
                    ? '⬡'
                    : st.id === 'system_overload'
                    ? '⚡'
                    : st.id === 'overcharged'
                    ? '⚡'
                    : st.id === 'paralyzed'
                    ? '✦'
                    : st.id === 'blind'
                    ? '✿'
                    : st.id === 'bubble_mist'
                    ? '○'
                    : '↓';
                ctx.fillStyle = bg;
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(badgeStartX, badgeY, 7.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = stroke;
                ctx.font = 'bold 9px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(symbol, badgeStartX, badgeY + 0.5);
                badgeStartX += badgeGap;
              }
              ctx.restore();
            }

            if (unit.stunned) {
              ctx.save();
              for (let s = 0; s < 3; s++) {
                const ang = now * 0.009 + (s * Math.PI * 2) / 3;
                const sx = ux + Math.cos(ang) * 18;
                const sy = by - 12 + Math.sin(ang) * 5;
                ctx.fillStyle = s % 2 === 0 ? '#FDE047' : '#F472B6';
                ctx.font = 'bold 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('★', sx, sy);
              }
              ctx.restore();
            }

            if (unit.isBoss) {
              ctx.fillStyle = '#FACC15';
              ctx.font = 'bold 9px "Cinzel", serif';
              ctx.textAlign = 'center';
              ctx.fillText('CHEFE', ux, by - 5);
            }
          }
        }
      }

      while (nextTokyoDrawIdx < tokyoDrawQueue.length) {
        tokyoDrawQueue[nextTokyoDrawIdx++].draw();
      }

      if (!berylOrbDrawn) {
        drawBerylPedestalOrb();
      }

      // 4B. Camadas de primeiro plano / Y-Sorting 2.5D real para a Casa da Bunny
      if (isExploration && state.exploration) {
        if (state.exploration.scene === '1a_quarto' && banisterReady) {
          const bunny = state.units.find((u) => u.templateId === 'bunny_civil');
          const bunnyFootY = bunny ? oy + (bunny.renderY + 0.5) * ts + 20 : 999;
          if (bunnyFootY < banisterClip.sortY) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              banisterCanvas,
              banisterClip.x,
              banisterClip.y
            );
            ctx.restore();
          }
        } else if (state.exploration.scene === '1b_terreo' && bgImg) {
          // Oclusão poligonal 2.5D quando algum personagem passa atrás de móveis sólidos
          const occluders = SCENE_1B_25D.solidPolygons.filter(
            (s) =>
              s.id === 'kitchen_dining_table' ||
              s.id === 'tatami_chabudai_cushions' ||
              s.id === 'tatami_tv_cabinet'
          );
          for (const occ of occluders) {
            const baseY = occ.baseY ?? 0;
            let minX = Infinity;
            let maxX = -Infinity;
            for (const p of occ.points) {
              if (p.x < minX) minX = p.x;
              if (p.x > maxX) maxX = p.x;
            }
            const shouldOcclude = sortedUnits.some((u) => {
              const ux = ox + (u.renderX + 0.5) * ts;
              const uy = oy + (u.renderY + 0.5) * ts + 20;
              return uy < baseY && uy > baseY - 125 && ux > minX - 24 && ux < maxX + 24;
            });
            if (shouldOcclude) {
              ctx.save();
              ctx.beginPath();
              occ.points.forEach((p, idx) => {
                if (idx === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
              });
              ctx.closePath();
              ctx.clip();
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(bgCacheCanvas, 0, 0);
              ctx.restore();
            }
          }
        }
      }

      // 4B. Broche lunar dourado arremessado pela Luna na emboscada (Cena 2B)
      if (state.exploration?.bunnyBrooch && state.exploration.bunnyBrooch.progress > 0) {
        const br = state.exploration.bunnyBrooch;
        const pulse = 0.7 + 0.3 * Math.sin(now * 0.02);
        ctx.save();
        ctx.translate(br.x, br.y);
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        g.addColorStop(0.45, `rgba(250, 204, 21, ${(0.85 * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.rotate(br.progress * Math.PI * 4);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EC4899';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4B-Crash. Folha 1x3 cômica do crash do portal (Cena 2A: Frame 1 = queda, Frame 2 = esmagada, Frame 3 = discussão)
      if (
        isExploration &&
        state.exploration?.scene === '2a_tokyo' &&
        state.exploration.portalCrashBeat
      ) {
        const crashFrames = getProcessedPortalCrashFrames(
          'portal_crash_2a',
          PORTAL_CRASH_SHEET_URL
        );
        const crashBeat = state.exploration.portalCrashBeat;
        const frameIdx = crashBeat === 'falling' ? 0 : crashBeat === 'squashed' ? 1 : 2;
        const frameCanvas = crashFrames?.[frameIdx];
        if (frameCanvas) {
          const anchorX = TOKYO_STREET_COORDS.bunnyShockStepBack.x;
          const anchorY = TOKYO_STREET_COORDS.bunnyShockStepBack.y;
          const depth2A = getDepthScale2A(anchorY);
          const scale = 0.56 * 0.85 * 0.85 * depth2A;
          const drawW = frameCanvas.width * scale;
          const drawH = frameCanvas.height * scale;

          // Sombra suave no chão acompanhando a largura real do quadro
          drawUnitDepthShadow(
            ctx,
            state.map.id,
            anchorX,
            anchorY - 2,
            Math.max(28, drawW * 0.36),
            Math.max(9, 11 * depth2A),
            false
          );

          // Animação cômica sutil (queda / quique do impacto / balanço da discussão)
          let offsetY = 0;
          let scaleX = 1;
          let scaleY = 1;
          if (crashBeat === 'falling') {
            offsetY = -12 + Math.sin(now * 0.018) * 6;
          } else if (crashBeat === 'squashed') {
            const jolt = Math.sin(now * 0.014);
            scaleX = 1 + jolt * 0.025;
            scaleY = 1 - jolt * 0.022;
          } else {
            const bob = Math.abs(Math.sin(now * 0.011));
            offsetY = -bob * 3.5;
            scaleX = 1 + Math.sin(now * 0.015) * 0.012;
          }

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.translate(anchorX, anchorY + offsetY);
          ctx.scale(scaleX, scaleY);
          ctx.drawImage(frameCanvas, -drawW / 2, -drawH, drawW, drawH);
          ctx.restore();
        }
      }

      // 4B-Wardrobe. Guarda-roupa Mágico Flutuante 1x3 (Cena 2C: proporcional ~1.4x Stella com magia viva)
      if (
        isExploration &&
        state.exploration?.scene === '2a_tokyo' &&
        state.exploration.floatingWardrobe &&
        state.exploration.floatingWardrobe.alpha > 0.01
      ) {
        const fw = state.exploration.floatingWardrobe;
        const wFrames = getProcessedFloatingWardrobeFrames(
          'floating_wardrobe_2c',
          FLOATING_WARDROBE_SHEET_URL
        );
        const depth2A = getDepthScale2A(fw.y);
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.0055);
        const hoverY = Math.sin(now * 0.0042) * 5.5;
        const bottomY = fw.y - 16 + hoverY;

        // Sombra suave + anel dourado pulsante no chão sob o guarda-roupa levitando
        const shadowScale = 1 - hoverY * 0.018;
        drawUnitDepthShadow(
          ctx,
          state.map.id,
          fw.x,
          fw.y + 3,
          Math.max(14, 28 * fw.scale * depth2A * shadowScale),
          Math.max(5, 8.5 * fw.scale * depth2A * shadowScale),
          false
        );

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, fw.alpha));
        const ringGlow = ctx.createRadialGradient(fw.x, fw.y + 3, 2, fw.x, fw.y + 3, Math.max(12, 34 * fw.scale * depth2A));
        ringGlow.addColorStop(0, `rgba(253, 224, 71, ${(0.34 + pulse * 0.2).toFixed(3)})`);
        ringGlow.addColorStop(0.55, `rgba(249, 168, 212, ${(0.18 + pulse * 0.14).toFixed(3)})`);
        ringGlow.addColorStop(1, 'rgba(249, 168, 212, 0)');
        ctx.fillStyle = ringGlow;
        ctx.beginPath();
        ctx.ellipse(
          fw.x,
          fw.y + 3,
          Math.max(10, 34 * fw.scale * depth2A),
          Math.max(4, 11 * fw.scale * depth2A),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.strokeStyle = `rgba(254, 240, 138, ${(0.58 + pulse * 0.32).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(
          fw.x,
          fw.y + 3,
          Math.max(8, (22 + pulse * 4) * fw.scale * depth2A),
          Math.max(3, (7 + pulse * 1.5) * fw.scale * depth2A),
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        // Altura proporcional ~1.4x Stella (~112px em escala 1, ~38% do tamanho gigante anterior)
        const targetH = 112 * fw.scale * depth2A;
        const centerAuraY = bottomY - targetH * 0.5;

        // Aura mágico quente dourado-rosado pulsante atrás do guarda-roupa
        drawMagicBloomHalo(
          ctx,
          fw.x,
          centerAuraY,
          (48 + pulse * 10) * fw.scale * depth2A,
          '#FDE047',
          '#FFFBEB',
          fw.frameIndex === 1 ? 0.85 : 0.42 + pulse * 0.18
        );
        drawMagicBloomHalo(
          ctx,
          fw.x,
          centerAuraY,
          (60 + pulse * 12) * fw.scale * depth2A,
          '#F472B6',
          '#FBCFE8',
          0.22 + pulse * 0.14
        );

        const frameCanvas = wFrames?.[fw.frameIndex];
        if (frameCanvas) {
          const baseScale = targetH / Math.max(1, frameCanvas.height);
          const dw = frameCanvas.width * baseScale;
          const dh = frameCanvas.height * baseScale;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(frameCanvas, fw.x - dw / 2, bottomY - dh, dw, dh);
        }

        // Estrelinhas de fada subindo continuamente ao redor do guarda-roupa + burst em transições
        const sp = Math.max(0, Math.min(1, fw.sparkleProgress ?? 0));
        const burstAlpha = sp > 0 && sp < 1 ? Math.sin(sp * Math.PI) : 0;
        ctx.globalCompositeOperation = 'lighter';

        const count = fw.frameIndex === 2 ? 12 : 9;
        for (let i = 0; i < count; i++) {
          const cycle = ((now * 0.00055 + i * 0.19) % 1);
          const spreadX = Math.sin(i * 2.1 + now * 0.0024) * (28 + (i % 3) * 10) * fw.scale * depth2A;
          const riseY = bottomY - cycle * (targetH * 1.18 + 20 * fw.scale);
          const fade = Math.sin(cycle * Math.PI) * (0.55 + (fw.frameIndex > 0 ? 0.3 : 0));
          ctx.fillStyle =
            i % 3 === 0
              ? `rgba(255, 251, 235, ${fade.toFixed(3)})`
              : i % 3 === 1
              ? `rgba(253, 224, 71, ${fade.toFixed(3)})`
              : `rgba(249, 168, 212, ${fade.toFixed(3)})`;
          ctx.font = `bold ${Math.round((8 + (i % 3) * 3) * Math.max(0.65, fw.scale))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(i % 4 === 0 ? '✧' : '✦', fw.x + spreadX, riseY);
        }

        if (burstAlpha > 0.05) {
          for (let i = 0; i < 8; i++) {
            const ang = now * 0.003 + (i * Math.PI * 2) / 8;
            const r = (18 + sp * 46) * fw.scale * depth2A;
            ctx.fillStyle = `rgba(254, 240, 138, ${burstAlpha.toFixed(3)})`;
            ctx.font = `bold ${Math.round(11 * Math.max(0.7, fw.scale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✦', fw.x + Math.cos(ang) * r, centerAuraY + Math.sin(ang) * r * 1.1);
          }
        }
        ctx.restore();
      }

      // 4B-StellaSparkle. Flash de estrelinhas ao trocar Stella para o uniforme escolar
      if (
        isExploration &&
        state.exploration?.scene === '2a_tokyo' &&
        (state.exploration.stellaSparkleProgress ?? 0) > 0 &&
        (state.exploration.stellaSparkleProgress ?? 0) < 1
      ) {
        const stellaU = state.units.find((u) => u.templateId === 'stella_civil');
        if (stellaU) {
          const sp = state.exploration.stellaSparkleProgress ?? 0;
          const sx = ox + (stellaU.renderX + 0.5) * ts;
          const sy = oy + (stellaU.renderY + 0.5) * th + footOffsetY - 46;
          const alpha = Math.sin(sp * Math.PI);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          drawMagicBloomHalo(ctx, sx, sy, 34 + sp * 78, '#FDE047', '#FFFFFF', alpha * 0.92);
          for (let i = 0; i < 10; i++) {
            const ang = sp * Math.PI * 2 + (i * Math.PI * 2) / 10;
            const r = 18 + sp * 66;
            ctx.fillStyle =
              i % 2 === 0
                ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
                : `rgba(253, 224, 71, ${alpha.toFixed(3)})`;
            ctx.font = `bold ${14 + (i % 3) * 4}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✦', sx + Math.cos(ang) * r, sy + Math.sin(ang) * r);
          }
          ctx.restore();
        }
      }

      // 4B-RightPortal. Fenda dimensional VERTICAL girando no lado direito da rua (Cena 2B: x ~ 74%, y ~ 62%)
      if (state.exploration?.rightBattlePortal && state.exploration.rightBattlePortal.progress > 0.01) {
        const rp = state.exploration.rightBattlePortal;
        const pScale = Math.max(0.05, Math.min(1.12, rp.progress));
        const rx = Math.max(4, (44 + Math.sin(now * 0.011) * 4) * pScale);
        const ry = Math.max(8, (112 + Math.cos(now * 0.008) * 6) * pScale);
        ctx.save();
        ctx.translate(rp.x, rp.y);

        // Sombra escura projetada na base da avenida sob o portal vertical
        ctx.fillStyle = `rgba(18, 6, 38, ${(0.58 * pScale).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, ry * 0.92, rx * 1.45, 16 * pScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Halo dimensional violeta/magenta
        ctx.globalCompositeOperation = 'lighter';
        const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, ry * 1.35);
        aura.addColorStop(0, `rgba(233, 213, 255, ${(0.88 * pScale).toFixed(3)})`);
        aura.addColorStop(0.28, `rgba(192, 132, 252, ${(0.72 * pScale).toFixed(3)})`);
        aura.addColorStop(0.62, `rgba(126, 34, 206, ${(0.46 * pScale).toFixed(3)})`);
        aura.addColorStop(1, 'rgba(59, 7, 100, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 2.1, ry * 1.32, 0, 0, Math.PI * 2);
        ctx.fill();

        // Núcleo escuro profundo vertical
        ctx.globalCompositeOperation = 'source-over';
        const coreGrad = ctx.createLinearGradient(0, -ry, 0, ry);
        coreGrad.addColorStop(0, '#1E0836');
        coreGrad.addColorStop(0.5, '#090315');
        coreGrad.addColorStop(1, '#2D0D52');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.78, ry * 0.88, 0, 0, Math.PI * 2);
        ctx.fill();

        // Anéis espirais girando na vertical
        ctx.globalCompositeOperation = 'lighter';
        for (let r = 0; r < 3; r++) {
          const phase = now * (0.004 + r * 0.0014) + r * 2.1;
          const k = 0.68 + r * 0.19;
          ctx.strokeStyle =
            r === 0 ? '#E879F9' : r === 1 ? '#A855F7' : '#38BDF8';
          ctx.lineWidth = r === 0 ? 3.5 : 2.1;
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            rx * k * (0.94 + Math.sin(phase) * 0.08),
            ry * k * (0.96 + Math.cos(phase) * 0.04),
            Math.sin(phase * 0.5) * 0.09,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
        // Raios / faíscas subindo da fenda
        for (let s = 0; s < 8; s++) {
          const ang = now * 0.003 + (s * Math.PI * 2) / 8;
          const sx = Math.cos(ang) * rx * 1.15;
          const sy = Math.sin(ang) * ry * 0.92;
          ctx.fillStyle = s % 2 === 0 ? '#F5D0FE' : '#C4B5FD';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✦', sx, sy);
        }
        ctx.restore();
      }

      // 4C. Sequência de transformação 2x3 ou 3x3 + Iluminação Cênica (Vinheta Spotlight + Ondas de Choque + VFX)
      if (state.exploration?.transformOverlay?.active) {
        const tr = state.exploration.transformOverlay;
        const isMercury = tr.sheetId === 'sailor_mercury_transform';
        const isJupiter = tr.sheetId === 'sailor_jupiter_transform';
        const isTecna = tr.sheetId === 'tecna_winx_transform';
        const isMoon = tr.sheetId === 'sailor_moon_transform';
        const is3x3 = isMercury || isJupiter;
        const totalFrames = tr.totalFrames ?? (is3x3 ? 9 : 6);
        const trFrames = getProcessedTransformFrames(
          tr.sheetId,
          TRANSFORM_ASSETS[tr.sheetId],
          is3x3 ? 3 : isTecna ? 3 : 2,
          is3x3 ? 3 : isTecna ? 2 : 3,
          isJupiter ? 'preserve' : isTecna ? 'magenta_outer_flood' : 'white'
        );
        const vfxFrames = tr.vfxId
          ? getProcessedTransformVfxFrames(tr.vfxId, TRANSFORM_ASSETS[tr.vfxId])
          : null;

        // Vinheta spotlight dramática cobrindo toda a cena atrás da heroína
        ctx.save();
        const spotX = tr.x;
        const spotY = tr.y - 78 * tr.scale;
        const spotGrad = ctx.createRadialGradient(spotX, spotY, 36, spotX, spotY, 540);
        if (isTecna) {
          spotGrad.addColorStop(0, 'rgba(224, 242, 254, 0.28)');
          spotGrad.addColorStop(0.28, 'rgba(45, 212, 191, 0.34)');
          spotGrad.addColorStop(0.62, 'rgba(6, 78, 59, 0.78)');
          spotGrad.addColorStop(1, 'rgba(4, 24, 30, 0.94)');
        } else if (isJupiter) {
          spotGrad.addColorStop(0, 'rgba(220, 252, 231, 0.26)');
          spotGrad.addColorStop(0.28, 'rgba(74, 222, 128, 0.34)');
          spotGrad.addColorStop(0.62, 'rgba(11, 28, 22, 0.78)');
          spotGrad.addColorStop(1, 'rgba(4, 9, 24, 0.94)');
        } else if (isMercury) {
          spotGrad.addColorStop(0, 'rgba(224, 242, 254, 0.24)');
          spotGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.30)');
          spotGrad.addColorStop(0.62, 'rgba(12, 74, 110, 0.72)');
          spotGrad.addColorStop(1, 'rgba(4, 14, 38, 0.92)');
        } else if (isMoon) {
          spotGrad.addColorStop(0, 'rgba(255, 240, 248, 0.14)');
          spotGrad.addColorStop(0.28, 'rgba(244, 114, 182, 0.24)');
          spotGrad.addColorStop(0.62, 'rgba(28, 12, 52, 0.72)');
          spotGrad.addColorStop(1, 'rgba(5, 4, 18, 0.92)');
        } else {
          spotGrad.addColorStop(0, 'rgba(255, 251, 235, 0.18)');
          spotGrad.addColorStop(0.28, 'rgba(251, 146, 60, 0.26)');
          spotGrad.addColorStop(0.62, 'rgba(42, 20, 8, 0.72)');
          spotGrad.addColorStop(1, 'rgba(10, 5, 12, 0.92)');
        }
        ctx.fillStyle = spotGrad;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        // Ondas de choque luminosas expandindo a partir da heroína
        const sw = Math.max(0, Math.min(1, tr.shockwaveProgress ?? 0));
        if (sw > 0.01 && sw < 0.99) {
          ctx.globalCompositeOperation = 'lighter';
          const ringR = 38 + sw * 420;
          const ringAlpha = (1 - sw) * 0.85;
          ctx.strokeStyle = isTecna
            ? `rgba(45, 212, 191, ${ringAlpha.toFixed(3)})`
            : isJupiter
            ? `rgba(134, 239, 172, ${ringAlpha.toFixed(3)})`
            : isMercury
            ? `rgba(125, 211, 252, ${ringAlpha.toFixed(3)})`
            : isMoon
            ? `rgba(251, 207, 232, ${ringAlpha.toFixed(3)})`
            : `rgba(254, 240, 138, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(2, (1 - sw) * 14);
          ctx.beginPath();
          ctx.arc(spotX, spotY, ringR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = isTecna
            ? `rgba(167, 243, 208, ${(ringAlpha * 0.82).toFixed(3)})`
            : isJupiter
            ? `rgba(254, 240, 138, ${(ringAlpha * 0.78).toFixed(3)})`
            : isMercury
            ? `rgba(224, 242, 254, ${(ringAlpha * 0.75).toFixed(3)})`
            : isMoon
            ? `rgba(255, 255, 255, ${(ringAlpha * 0.7).toFixed(3)})`
            : `rgba(251, 146, 60, ${(ringAlpha * 0.7).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, (1 - sw) * 8);
          ctx.beginPath();
          ctx.arc(spotX, spotY, ringR * 0.74, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Bolhas cristalinas (Mercury), centelhas elétricas (Júpiter) ou hologramas digitais (Tecna)
        if (isMercury || isJupiter || isTecna) {
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 14; i++) {
            const ang = now * 0.003 + (i * Math.PI * 2) / 14;
            const r = (74 + (i % 3) * 32) * tr.scale;
            const bx = spotX + Math.cos(ang) * r;
            const by = spotY + Math.sin(ang * 1.15) * (r * 0.65);
            const br = (5 + (i % 4) * 3.2) * tr.scale;
            if (isTecna) {
              const alpha = 0.58 + 0.34 * Math.sin(now * 0.01 + i);
              ctx.strokeStyle =
                i % 2 === 0
                  ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
                  : `rgba(103, 232, 249, ${alpha.toFixed(3)})`;
              ctx.fillStyle =
                i % 2 === 0
                  ? `rgba(52, 211, 153, ${(0.22 + 0.14 * Math.sin(now * 0.008 + i)).toFixed(3)})`
                  : `rgba(56, 189, 248, ${(0.18 + 0.12 * Math.sin(now * 0.008 + i)).toFixed(3)})`;
              ctx.lineWidth = 2;
              if (i % 3 === 0) {
                ctx.save();
                ctx.translate(bx, by);
                ctx.rotate(ang * 0.7 + Math.PI / 4);
                ctx.fillRect(-br * 0.7, -br * 0.7, br * 1.4, br * 1.4);
                ctx.strokeRect(-br * 0.7, -br * 0.7, br * 1.4, br * 1.4);
                ctx.restore();
                continue;
              }
            } else if (isJupiter) {
              const alpha = 0.55 + 0.35 * Math.sin(now * 0.009 + i);
              ctx.strokeStyle =
                i % 2 === 0
                  ? `rgba(134, 239, 172, ${alpha.toFixed(3)})`
                  : `rgba(254, 240, 138, ${alpha.toFixed(3)})`;
              ctx.fillStyle =
                i % 2 === 0
                  ? `rgba(74, 222, 128, ${(0.22 + 0.14 * Math.sin(now * 0.007 + i)).toFixed(3)})`
                  : `rgba(250, 204, 21, ${(0.18 + 0.12 * Math.sin(now * 0.007 + i)).toFixed(3)})`;
            } else {
              ctx.strokeStyle = `rgba(186, 230, 253, ${(0.55 + 0.35 * Math.sin(now * 0.008 + i)).toFixed(3)})`;
              ctx.fillStyle = `rgba(56, 189, 248, ${(0.18 + 0.14 * Math.sin(now * 0.006 + i)).toFixed(3)})`;
            }
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();

        ctx.save();
        // Sombra suave sob os pés da personagem durante a transformação
        drawUnitDepthShadow(ctx, state.map.id, tr.x, tr.y, 26 * tr.scale, 9 * tr.scale, false);

        // Aura radial brilhante no fundo
        drawMagicBloomHalo(
          ctx,
          tr.x,
          tr.y - 68 * tr.scale,
          112 * tr.scale,
          tr.glowColor,
          '#FFFFFF',
          0.72
        );

        // VFX traseiro (starburst / halo)
        const vfxFrame = vfxFrames?.[tr.vfxIndex];
        if (vfxFrame && tr.vfxAlpha > 0.01 && tr.vfxIndex !== 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.max(0, Math.min(1, tr.vfxAlpha));
          ctx.translate(tr.x, tr.y - 68 * tr.scale);
          ctx.rotate(tr.vfxRotation);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const sz = 195 * tr.scale * tr.vfxScale;
          ctx.drawImage(vfxFrame, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }

        // Quadro individual sequencial 2x3 (1..6) ou 3x3 (1..9) da personagem — nunca exibe a grade inteira
        const poseFrame =
          trFrames && trFrames.length >= totalFrames
            ? trFrames[Math.max(0, Math.min(totalFrames - 1, tr.frameIndex))]
            : null;
        if (poseFrame) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const dw = (isJupiter ? 216 : isTecna ? 196 : isMercury ? 182 : 158) * tr.scale;
          const dh = (poseFrame.height / Math.max(1, poseFrame.width)) * dw;
          ctx.drawImage(poseFrame, tr.x - dw / 2, tr.y - dh + 8 * tr.scale, dw, dh);
          ctx.restore();
        }

        // VFX frontal (fitas espirais rosa / solares girando sobre a personagem)
        if (vfxFrame && tr.vfxAlpha > 0.01 && tr.vfxIndex === 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.max(0, Math.min(1, tr.vfxAlpha * 0.92));
          ctx.translate(tr.x, tr.y - 68 * tr.scale);
          ctx.rotate(tr.vfxRotation * 0.12);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const sz = 195 * tr.scale * tr.vfxScale;
          ctx.drawImage(vfxFrame, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }
        ctx.restore();
      }

      // 5. Projéteis & Efeitos Mágicos (3 Frames & 6 Frames 3x2)
      for (const proj of state.projectiles) {
        const spec =
          PROJECTILE_ASSETS[proj.projectileId] ?? PROJECTILE_ASSETS.galatica_orbe_estelar;
        const processedEffect = spec.processedEffectUrl
          ? getProcessedEffectAssets(spec.id, {
              sheetUrl: spec.processedEffectUrl,
              frames: spec.frames,
              cellAligned: spec.cellAligned,
              cols: spec.cols,
              rows: spec.rows,
              insetPx: spec.insetPx,
              chromaKey: spec.chromaKey,
            })
          : null;

        // VFX oficiais 3x2 (6 quadros com chroma-key magenta padrão ou seletivo)
        if (
          processedEffect &&
          isSixFrameMagentaVfx(spec.chromaKey, processedEffect.frames.length)
        ) {
          const p = Math.max(0, Math.min(0.9999, proj.progress));
          const frameIdx = Math.min(
            processedEffect.frames.length - 1,
            Math.floor(p * processedEffect.frames.length)
          );
          const effectFrame = processedEffect.frames[frameIdx];
          const aspect = processedEffect.width / Math.max(1, processedEffect.height);
          const fromW = gridCenterToWorld({ x: proj.fromX, y: proj.fromY }, gridProj);
          const toW = gridCenterToWorld({ x: proj.toX, y: proj.toY }, gridProj);
          const localRef = getTileLocalSize(proj.toY, gridProj);
          const refSpan =
            gridProj.mode === 'perspective'
              ? Math.round((localRef.width + localRef.height) * 0.72)
              : th < ts
              ? Math.round((ts + th) * 0.72)
              : ts;
          const fade = Math.sin(Math.min(1, proj.progress) * Math.PI);
          const aimLeft = toW.x < fromW.x - 1;

          const drawFrameAt = (
            cx: number,
            cy: number,
            w: number,
            h: number,
            opts?: { flipX?: boolean; rotation?: number; bloomScale?: number; bloomAlpha?: number }
          ) => {
            if ((opts?.bloomAlpha ?? 0.36) > 0.01) {
              drawMagicBloomHalo(
                ctx,
                cx,
                cy,
                Math.max(w, h) * (opts?.bloomScale ?? 0.52),
                spec.color,
                spec.glowColor,
                (opts?.bloomAlpha ?? 0.36) * fade
              );
            }
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.translate(cx, cy);
            if (opts?.rotation) ctx.rotate(opts.rotation);
            if (opts?.flipX) ctx.scale(-1, 1);
            ctx.drawImage(effectFrame, -w / 2, -h / 2, w, h);
            ctx.restore();
          };

          if (spec.id === 'mercury_bolhas_sabao') {
            // Centralizado sobre a área 3x3 atingida
            const drawW = refSpan * 3.15;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - 18, drawW, drawH, { bloomAlpha: 0.4 });
          } else if (spec.id === 'tecna_sobrecarga_sistema') {
            // Centralizado sobre a área de efeito (3x3) dos alvos atingidos
            const drawW = refSpan * 2.95;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - 14, drawW, drawH, { bloomAlpha: 0.42 });
          } else if (spec.id === 'mercury_barreira_agua') {
            // Centralizado sobre os pés da aliada protegida
            const drawW = refSpan * 2.0;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.32, drawW, drawH, { bloomAlpha: 0.38 });
          } else if (spec.id === 'tecna_firewall_digital') {
            // Centralizado sobre os pés de cada unidade aliada protegida
            const drawW = refSpan * 2.05;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.32, drawW, drawH, { bloomAlpha: 0.4 });
          } else if (spec.id === 'mercury_ilusao_aquatica') {
            // Orientado da conjuradora ao alvo (espelhando se o alvo estiver à esquerda)
            const tPos =
              frameIdx === 0
                ? 0.2
                : frameIdx === 1
                ? 0.46
                : frameIdx === 2
                ? 0.68
                : 0.94;
            const px = fromW.x + (toW.x - fromW.x) * tPos;
            const py = fromW.y - 16 + (toW.y - fromW.y) * tPos;
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const rawTilt = aimLeft
              ? -Math.atan2(rawDy, Math.max(12, Math.abs(rawDx)))
              : Math.atan2(rawDy, Math.max(12, Math.abs(rawDx)));
            const tilt = Math.max(-0.55, Math.min(0.55, rawTilt));
            const drawW = refSpan * (frameIdx === 2 ? 2.75 : 2.35);
            const drawH = drawW / aspect;
            drawFrameAt(px, py, drawW, drawH, {
              flipX: aimLeft,
              rotation: frameIdx >= 3 ? 0 : tilt,
              bloomAlpha: 0.38,
            });
          } else if (spec.id === 'tecna_raio_tecnologico') {
            // Feixe laser preciso da conjuradora até o alvo (espelhando se o alvo estiver à esquerda)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const beamDist = Math.hypot(rawDx, rawDy);
            const beamTilt = aimLeft
              ? -Math.atan2(rawDy, Math.max(12, Math.abs(rawDx)))
              : Math.atan2(rawDy, Math.max(12, Math.abs(rawDx)));
            if (frameIdx === 0) {
              const drawW = refSpan * 1.65;
              drawFrameAt(fromW.x, fromW.y - 20, drawW, drawW / aspect, {
                flipX: aimLeft,
                bloomAlpha: 0.35,
              });
            } else if (frameIdx === 1 || frameIdx === 2 || frameIdx === 4) {
              const drawW = Math.max(refSpan * 2.25, beamDist + refSpan * 0.7);
              const drawH = Math.min(drawW / aspect, refSpan * 1.85);
              drawFrameAt(
                (fromW.x + toW.x) / 2,
                (fromW.y + toW.y) / 2 - 20,
                drawW,
                drawH,
                {
                  flipX: aimLeft,
                  rotation: Math.max(-0.65, Math.min(0.65, beamTilt)),
                  bloomAlpha: 0.44,
                }
              );
            } else {
              const drawW = refSpan * 2.1;
              drawFrameAt(toW.x, toW.y - 20, drawW, drawW / aspect, {
                flipX: aimLeft,
                bloomAlpha: frameIdx === 3 ? 0.52 : 0.3,
              });
            }
          } else if (spec.id === 'mercury_fulgor_aquatico') {
            // Suprema: linha reta de 3 casas a partir da Sailor Mercury
            const dxg = proj.toX - proj.fromX;
            const dyg = proj.toY - proj.fromY;
            const stepX = Math.abs(dxg) >= Math.abs(dyg) ? Math.sign(dxg) : 0;
            const stepY = Math.abs(dxg) >= Math.abs(dyg) ? 0 : Math.sign(dyg);
            const farW = gridCenterToWorld(
              { x: proj.fromX + (stepX || 1) * 3, y: proj.fromY + stepY * 3 },
              gridProj
            );
            const lineLeft = farW.x < fromW.x - 1;
            const lineDx = farW.x - fromW.x;
            const lineDy = farW.y - fromW.y;
            const lineLen = Math.hypot(lineDx, lineDy);
            const lineTilt = lineLeft
              ? -Math.atan2(lineDy, Math.max(12, Math.abs(lineDx)))
              : Math.atan2(lineDy, Math.max(12, Math.abs(lineDx)));
            if (frameIdx <= 1) {
              const tStart = frameIdx === 0 ? 0.14 : 0.28;
              const drawW = refSpan * 2.4;
              drawFrameAt(
                fromW.x + lineDx * tStart,
                fromW.y - 22 + lineDy * tStart,
                drawW,
                drawW / aspect,
                { flipX: lineLeft, bloomAlpha: 0.46 }
              );
            } else {
              const drawW = Math.max(refSpan * 3.15, lineLen * 1.15);
              const drawH = Math.min(drawW / aspect, refSpan * 2.65);
              drawFrameAt(
                fromW.x + lineDx * 0.56,
                fromW.y - 26 + lineDy * 0.56,
                drawW,
                drawH,
                {
                  flipX: lineLeft,
                  rotation: frameIdx === 2 ? Math.max(-0.55, Math.min(0.55, lineTilt)) : 0,
                  bloomAlpha: 0.54,
                  bloomScale: 0.6,
                }
              );
            }
          } else if (spec.id === 'tecna_tempestade_dados') {
            // Suprema: cruz (+) de 5 casas — base isométrica em cruz encaixada nos tiles alvo
            const drawW = refSpan * 3.5;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.26, drawW, drawH, {
              bloomAlpha: 0.56,
              bloomScale: 0.62,
            });
          } else if (spec.id === 'jupiter_ciclone_petalas') {
            // Orientado da Sailor Júpiter em direção ao cone frontal (espelha se o alvo estiver à esquerda)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const rawTilt = aimLeft
              ? -Math.atan2(rawDy, Math.max(12, Math.abs(rawDx)))
              : Math.atan2(rawDy, Math.max(12, Math.abs(rawDx)));
            const tilt = Math.max(-0.5, Math.min(0.5, rawTilt));
            const cx = fromW.x + rawDx * 0.92;
            const cy = fromW.y + rawDy * 0.92 - 22;
            const drawW = refSpan * 3.05;
            const drawH = drawW / aspect;
            drawFrameAt(cx, cy, drawW, drawH, {
              flipX: aimLeft,
              rotation: tilt,
              bloomAlpha: 0.34,
              bloomScale: 0.5,
            });
          } else if (spec.id === 'jupiter_carga_estatica') {
            // Centralizado sobre os pés da própria Sailor Júpiter ao ativar o buff
            const drawW = refSpan * 2.25;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.30, drawW, drawH, {
              bloomAlpha: 0.42,
              bloomScale: 0.52,
            });
          } else if (spec.id === 'jupiter_punho_relampago') {
            // Centralizado sobre o inimigo atingido no momento do impacto (antes do empurrão)
            const drawW = refSpan * 2.55;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.16, drawW, drawH, {
              flipX: aimLeft,
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.52 : 0.34,
              bloomScale: 0.54,
            });
          } else if (spec.id === 'jupiter_trovao_supremo') {
            // Suprema: nuvem ampla central + raios sincronizados nas 5 casas em cruz (+)
            if (frameIdx <= 1) {
              const cloudW = refSpan * 4.25;
              const cloudH = cloudW / aspect;
              drawFrameAt(toW.x, toW.y - cloudH * 0.40, cloudW, cloudH, {
                bloomAlpha: 0.46,
                bloomScale: 0.58,
              });
            } else if (frameIdx <= 3) {
              // Nuvem ampla de tempestade no topo da cruz (recorte superior do quadro 1)
              const cloudSource = processedEffect.frames[1];
              if (cloudSource) {
                const cloudW = refSpan * 4.6;
                const cloudCropH = Math.max(1, Math.round(cloudSource.height * 0.42));
                const cloudH = (cloudCropH / Math.max(1, cloudSource.width)) * cloudW;
                ctx.save();
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.globalAlpha = 0.88 * Math.min(1, fade * 1.15);
                ctx.drawImage(
                  cloudSource,
                  0,
                  0,
                  cloudSource.width,
                  cloudCropH,
                  toW.x - cloudW / 2,
                  toW.y - refSpan * 2.35,
                  cloudW,
                  cloudH
                );
                ctx.restore();
              }
              // Pilares de raios nas 5 casas da cruz (+)
              for (const off of getTrovaoSupremoCrossOffsets()) {
                const isCenter = off.dx === 0 && off.dy === 0;
                const tileW = gridCenterToWorld(
                  { x: proj.toX + off.dx, y: proj.toY + off.dy },
                  gridProj
                );
                const pillarW = refSpan * (isCenter ? 2.55 : 1.92);
                const pillarH = pillarW / aspect;
                drawFrameAt(
                  tileW.x,
                  tileW.y - pillarH * 0.28,
                  pillarW,
                  pillarH,
                  {
                    bloomAlpha: isCenter ? 0.52 : 0.3,
                    bloomScale: isCenter ? 0.58 : 0.45,
                  }
                );
              }
            } else {
              // Dissipação dos anéis elétricos nas 5 casas da cruz (+)
              for (const off of getTrovaoSupremoCrossOffsets()) {
                const isCenter = off.dx === 0 && off.dy === 0;
                const tileW = gridCenterToWorld(
                  { x: proj.toX + off.dx, y: proj.toY + off.dy },
                  gridProj
                );
                const sparkW = refSpan * (isCenter ? 2.95 : 1.48);
                const sparkH = sparkW / aspect;
                drawFrameAt(
                  tileW.x,
                  tileW.y - sparkH * 0.22,
                  sparkW,
                  sparkH,
                  {
                    bloomAlpha: isCenter ? 0.36 : 0.2,
                    bloomScale: 0.46,
                  }
                );
              }
            }
          } else if (spec.id === 'stella_flash_solar') {
            // Centro do alvo com clarão dourado intenso e escala 1.35x
            const drawW = refSpan * 2.15 * 1.35;
            const drawH = drawW / aspect;
            const peakBoost = frameIdx === 2 ? 0.72 : frameIdx === 1 || frameIdx === 3 ? 0.56 : 0.36;
            drawFrameAt(toW.x, toW.y - drawH * 0.16, drawW, drawH, {
              bloomAlpha: peakBoost,
              bloomScale: frameIdx === 2 ? 0.66 : 0.54,
            });
          } else if (spec.id === 'stella_raio_solaria') {
            // Feixe direcional da Stella ao alvo com rotação Math.atan2 (compensa diagonal nativa -45°)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const beamDist = Math.hypot(rawDx, rawDy);
            const targetAngle = Math.atan2(rawDy, rawDx);
            const diagCompRotation = targetAngle - Math.PI / 4;
            if (frameIdx === 0) {
              const drawW = refSpan * 1.85;
              drawFrameAt(fromW.x, fromW.y - 22, drawW, drawW / aspect, {
                bloomAlpha: 0.45,
                bloomScale: 0.5,
              });
            } else if (frameIdx <= 3) {
              const midT = frameIdx === 1 ? 0.46 : frameIdx === 2 ? 0.58 : 0.68;
              const drawW = Math.max(refSpan * 2.4, beamDist * 1.05 + refSpan * 0.55);
              const drawH = drawW / aspect;
              drawFrameAt(
                fromW.x + rawDx * midT,
                fromW.y + rawDy * midT - 20,
                drawW,
                drawH,
                {
                  rotation: diagCompRotation,
                  bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.58 : 0.44,
                  bloomScale: 0.55,
                }
              );
            } else {
              const drawW = refSpan * 2.1;
              drawFrameAt(toW.x, toW.y - 20, drawW, drawW / aspect, {
                bloomAlpha: frameIdx === 4 ? 0.36 : 0.22,
              });
            }
          } else if (spec.id === 'stella_chuva_estrelas') {
            // Efeito descendente iniciando 40px acima do centro da área alvo até o impacto
            const descentProgress = Math.min(1, p / 0.48);
            const dropOffsetY = -40 * (1 - descentProgress);
            const drawW = refSpan * 3.05;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.14 + dropOffsetY, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.54 : 0.38,
              bloomScale: 0.56,
            });
          } else if (spec.id === 'stella_explosao_solar') {
            // Suprema (35 MP): escala ampliada 1.8x sobre a área 3x3 afetada
            const drawW = refSpan * 2.15 * 1.8;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.26, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.68 : 0.46,
              bloomScale: 0.66,
            });
          } else if (spec.id === 'sailormoon_tiara') {
            // Projétil cortante em arco da Sailor Moon até o alvo (arte nativa aponta para a direita: 0°)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const targetAngle = Math.atan2(rawDy, rawDx);
            if (frameIdx === 0) {
              const drawW = refSpan * 1.65 * 1.35;
              drawFrameAt(fromW.x, fromW.y - 24, drawW, drawW / aspect, {
                bloomAlpha: 0.44,
                bloomScale: 0.5,
              });
            } else if (frameIdx <= 2) {
              const midT = frameIdx === 1 ? 0.46 : 0.88;
              const drawW = refSpan * 1.95 * 1.35;
              const drawH = drawW / aspect;
              drawFrameAt(
                fromW.x + rawDx * midT,
                fromW.y + rawDy * midT - 24,
                drawW,
                drawH,
                {
                  rotation: targetAngle,
                  bloomAlpha: frameIdx === 2 ? 0.62 : 0.46,
                  bloomScale: 0.56,
                }
              );
            } else {
              const drawW = refSpan * 1.88 * 1.35;
              const drawH = drawW / aspect;
              drawFrameAt(toW.x, toW.y - 22, drawW, drawH, {
                bloomAlpha: frameIdx === 3 ? 0.58 : 0.34,
                bloomScale: 0.54,
              });
            }
          } else if (spec.id === 'sailormoon_supersonic') {
            // Onda sonora concêntrica centralizada na própria Sailor Moon (área 3x3), escala 1.5x
            const drawW = refSpan * 2.15 * 1.5;
            const drawH = drawW / aspect;
            drawFrameAt(fromW.x, fromW.y - 18, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.56 : 0.36,
              bloomScale: 0.58,
            });
          } else if (spec.id === 'sailormoon_cura_lunar') {
            // Pilar lunar de cura e purificação centralizado sobre os pés da aliada, escala 1.4x
            const drawW = refSpan * 1.85 * 1.4;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.34, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.58 : 0.4,
              bloomScale: 0.58,
            });
          } else if (spec.id === 'sailormoon_suprema_prisma') {
            // Suprema (35 MP): escala ampliada 1.85x sobre o alvo/área 3x3 após o Cut-In HD
            const drawW = refSpan * 2.15 * 1.85;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.22, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.72 : 0.48,
              bloomScale: 0.68,
            });
          } else if (spec.id === 'galatica_orbe_estelar') {
            // Projétil cósmico direcional da Galática até o alvo (arte nativa aponta para a direita: 0°)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const targetAngle = Math.atan2(rawDy, rawDx);
            if (frameIdx === 0) {
              const drawW = refSpan * 1.6 * 1.35;
              drawFrameAt(fromW.x, fromW.y - 24, drawW, drawW / aspect, {
                bloomAlpha: 0.46,
                bloomScale: 0.52,
              });
            } else if (frameIdx <= 2) {
              const midT = frameIdx === 1 ? 0.42 : 0.88;
              const drawW = refSpan * 1.92 * 1.35;
              const drawH = drawW / aspect;
              drawFrameAt(
                fromW.x + rawDx * midT,
                fromW.y + rawDy * midT - 24,
                drawW,
                drawH,
                {
                  rotation: targetAngle,
                  bloomAlpha: frameIdx === 2 ? 0.62 : 0.48,
                  bloomScale: 0.58,
                }
              );
            } else {
              const drawW = refSpan * 1.95 * 1.35;
              const drawH = drawW / aspect;
              drawFrameAt(toW.x, toW.y - 22, drawW, drawH, {
                bloomAlpha: frameIdx === 3 ? 0.64 : 0.34,
                bloomScale: 0.56,
              });
            }
          } else if (spec.id === 'galatica_corrente_nebulas') {
            // Correntes douradas e safira envolvendo o alvo (Lentidão Cósmica), escala 1.45x
            const drawW = refSpan * 1.95 * 1.45;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.16, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.58 : 0.38,
              bloomScale: 0.58,
            });
          } else if (spec.id === 'galatica_egide_galaxia') {
            // Domo constelar de suporte sobre os pés de Galática e cada aliada adjacente, escala 1.45x
            const drawW = refSpan * 1.9 * 1.45;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.2, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.6 : 0.42,
              bloomScale: 0.6,
            });
          } else if (spec.id === 'galatica_suprema_esfera') {
            // Suprema (35 MP): escala ampliada 1.9x sobre a área 3x3 após o Cut-In HD
            const drawW = refSpan * 2.15 * 1.9;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.18, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.74 : 0.5,
              bloomScale: 0.7,
            });
          } else if (spec.id === 'darcy_olhar_hipnotico') {
            // Darcy (15 MP): espiral hipnótica no alvo (escala 1.35x)
            const drawW = refSpan * 1.95 * 1.35;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.18, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.56 : 0.36,
              bloomScale: 0.56,
            });
          } else if (spec.id === 'darcy_estilhacos_escuridao') {
            // Darcy (20 MP): estilhaços sombrios rotacionados via Math.atan2 (escala 1.35x)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const targetAngle = Math.atan2(rawDy, rawDx);
            if (frameIdx === 0) {
              const drawW = refSpan * 1.55 * 1.35;
              drawFrameAt(fromW.x, fromW.y - 24, drawW, drawW / aspect, {
                bloomAlpha: 0.44,
                bloomScale: 0.5,
              });
            } else if (frameIdx <= 2) {
              const midT = frameIdx === 1 ? 0.44 : 0.88;
              const drawW = refSpan * 1.92 * 1.35;
              drawFrameAt(
                fromW.x + rawDx * midT,
                fromW.y + rawDy * midT - 24,
                drawW,
                drawW / aspect,
                {
                  rotation: targetAngle,
                  bloomAlpha: frameIdx === 2 ? 0.58 : 0.46,
                  bloomScale: 0.56,
                }
              );
            } else {
              const drawW = refSpan * 1.95 * 1.35;
              drawFrameAt(toW.x, toW.y - 22, drawW, drawW / aspect, {
                bloomAlpha: frameIdx === 3 ? 0.62 : 0.32,
                bloomScale: 0.54,
              });
            }
          } else if (spec.id === 'darcy_espelhos_ilusorios') {
            // Darcy (25 MP): molduras e espelhos sombrios de suporte (escala 1.4x)
            const drawW = refSpan * 1.95 * 1.4;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.2, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.58 : 0.4,
              bloomScale: 0.58,
            });
          } else if (spec.id === 'darcy_eclipse_trevas') {
            // Darcy Suprema (35 MP): área 3x3 após Cut-In HD (escala 1.85x)
            const drawW = refSpan * 2.15 * 1.85;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.18, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.72 : 0.48,
              bloomScale: 0.68,
            });
          } else if (spec.id === 'icy_lanca_gelo') {
            // Icy (15 MP): projétil glacial rotacionado via Math.atan2 (escala 1.35x)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const targetAngle = Math.atan2(rawDy, rawDx);
            if (frameIdx === 0) {
              const drawW = refSpan * 1.55 * 1.35;
              drawFrameAt(fromW.x, fromW.y - 24, drawW, drawW / aspect, {
                bloomAlpha: 0.44,
                bloomScale: 0.5,
              });
            } else if (frameIdx <= 2) {
              const midT = frameIdx === 1 ? 0.44 : 0.88;
              const drawW = refSpan * 1.95 * 1.35;
              drawFrameAt(
                fromW.x + rawDx * midT,
                fromW.y + rawDy * midT - 24,
                drawW,
                drawW / aspect,
                {
                  rotation: targetAngle,
                  bloomAlpha: frameIdx === 2 ? 0.6 : 0.48,
                  bloomScale: 0.56,
                }
              );
            } else {
              const drawW = refSpan * 1.92 * 1.35;
              drawFrameAt(toW.x, toW.y - 22, drawW, drawW / aspect, {
                bloomAlpha: frameIdx === 3 ? 0.6 : 0.34,
                bloomScale: 0.54,
              });
            }
          } else if (spec.id === 'icy_prisao_glacial') {
            // Icy (20 MP): cristais de gelo no alvo (escala 1.4x)
            const drawW = refSpan * 1.95 * 1.4;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.2, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.6 : 0.4,
              bloomScale: 0.58,
            });
          } else if (spec.id === 'icy_armadura_cristal') {
            // Icy (25 MP): escudo hexagonal de gelo (escala 1.4x)
            const drawW = refSpan * 1.95 * 1.4;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.2, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.62 : 0.42,
              bloomScale: 0.6,
            });
          } else if (spec.id === 'icy_nevasca_absoluta') {
            // Icy Suprema (35 MP): área 3x3 após Cut-In HD (escala 1.9x)
            const drawW = refSpan * 2.15 * 1.9;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.18, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.74 : 0.5,
              bloomScale: 0.7,
            });
          } else if (spec.id === 'stormy_raio_tempestuoso') {
            // Stormy (15 MP): relâmpago horizontal rotacionado via Math.atan2 (escala 1.35x)
            const rawDx = toW.x - fromW.x;
            const rawDy = toW.y - fromW.y;
            const targetAngle = Math.atan2(rawDy, rawDx);
            if (frameIdx === 0) {
              const drawW = refSpan * 1.55 * 1.35;
              drawFrameAt(fromW.x, fromW.y - 24, drawW, drawW / aspect, {
                bloomAlpha: 0.48,
                bloomScale: 0.52,
              });
            } else if (frameIdx <= 2) {
              const midT = frameIdx === 1 ? 0.44 : 0.88;
              const drawW = refSpan * 1.98 * 1.35;
              drawFrameAt(
                fromW.x + rawDx * midT,
                fromW.y + rawDy * midT - 24,
                drawW,
                drawW / aspect,
                {
                  rotation: targetAngle,
                  bloomAlpha: frameIdx === 2 ? 0.66 : 0.52,
                  bloomScale: 0.58,
                }
              );
            } else {
              const drawW = refSpan * 1.95 * 1.35;
              drawFrameAt(toW.x, toW.y - 22, drawW, drawW / aspect, {
                bloomAlpha: frameIdx === 3 ? 0.64 : 0.34,
                bloomScale: 0.56,
              });
            }
          } else if (spec.id === 'stormy_ciclone_eletrico') {
            // Stormy (20 MP): tornado elétrico com empurrão (escala 1.45x)
            const drawW = refSpan * 1.95 * 1.45;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.22, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.64 : 0.42,
              bloomScale: 0.6,
            });
          } else if (spec.id === 'stormy_carga_tempestade') {
            // Stormy (25 MP): aura eletromagnética de suporte (escala 1.4x)
            const drawW = refSpan * 1.95 * 1.4;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.2, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.62 : 0.42,
              bloomScale: 0.6,
            });
          } else if (spec.id === 'stormy_furia_furacao') {
            // Stormy Suprema (35 MP): área 3x3 após Cut-In HD (escala 1.9x)
            const drawW = refSpan * 2.15 * 1.9;
            const drawH = drawW / aspect;
            drawFrameAt(toW.x, toW.y - drawH * 0.18, drawW, drawH, {
              bloomAlpha: frameIdx === 2 || frameIdx === 3 ? 0.76 : 0.52,
              bloomScale: 0.72,
            });
          }
          continue;
        }

        // VFX exclusivos procedurais de fallback / inimigos do Capítulo 2 (Zênite)
        if (
          spec.id === 'mercury_bolhas_sabao' ||
          spec.id === 'mercury_ilusao_aquatica' ||
          spec.id === 'mercury_barreira_agua' ||
          spec.id === 'mercury_fulgor_aquatico' ||
          spec.id === 'tecna_raio_tecnologico' ||
          spec.id === 'tecna_firewall_digital' ||
          spec.id === 'tecna_sobrecarga_sistema' ||
          spec.id === 'tecna_tempestade_dados' ||
          spec.id === 'drone_laser' ||
          spec.id === 'robot_plasma_slash'
        ) {
          const fromW = gridCenterToWorld({ x: proj.fromX, y: proj.fromY }, gridProj);
          const toW = gridCenterToWorld({ x: proj.toX, y: proj.toY }, gridProj);
          const p = Math.max(0, Math.min(1, proj.progress));
          const fade = Math.sin(p * Math.PI);
          const angle = Math.atan2(toW.y - fromW.y, toW.x - fromW.x);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          if (spec.id === 'mercury_bolhas_sabao') {
            // Neblina cristalina + 14 bolhas iridescentes subindo na área 3x3
            const rMist = (42 + p * 98);
            const mist = ctx.createRadialGradient(toW.x, toW.y, 10, toW.x, toW.y, rMist);
            mist.addColorStop(0, `rgba(186,230,253,${0.48 * fade})`);
            mist.addColorStop(0.55, `rgba(56,189,248,${0.32 * fade})`);
            mist.addColorStop(1, 'rgba(14,165,233,0)');
            ctx.fillStyle = mist;
            ctx.beginPath();
            ctx.ellipse(toW.x, toW.y, rMist * 1.12, rMist * 0.68, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalCompositeOperation = 'source-over';
            for (let i = 0; i < 14; i++) {
              const seed = i * 2.39996;
              const spread = (18 + (i % 4) * 26) * (0.55 + 0.65 * p);
              const bx = toW.x + Math.cos(seed + p * 1.6) * spread;
              const by = toW.y + Math.sin(seed) * spread * 0.48 - p * (36 + (i % 5) * 14);
              const br = (6 + (i % 4) * 4.5) * (0.65 + 0.45 * Math.sin(p * Math.PI));
              const bGrad = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
              bGrad.addColorStop(0, `rgba(255,255,255,${0.85 * fade})`);
              bGrad.addColorStop(0.55, `rgba(125,211,252,${0.42 * fade})`);
              bGrad.addColorStop(1, `rgba(14,165,233,${0.72 * fade})`);
              ctx.fillStyle = bGrad;
              ctx.beginPath();
              ctx.arc(bx, by, br, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = `rgba(224,242,254,${0.92 * fade})`;
              ctx.lineWidth = 1.4;
              ctx.stroke();
            }
          } else if (spec.id === 'mercury_barreira_agua') {
            // Anéis concêntricos de água girando + domo translúcido de escudo
            const r = 34 + Math.sin(p * Math.PI) * 24;
            const dome = ctx.createRadialGradient(toW.x, toW.y - 14, 6, toW.x, toW.y - 14, r * 1.25);
            dome.addColorStop(0, `rgba(224,242,254,${0.45 * fade})`);
            dome.addColorStop(0.65, `rgba(56,189,248,${0.36 * fade})`);
            dome.addColorStop(1, 'rgba(14,165,233,0)');
            ctx.fillStyle = dome;
            ctx.beginPath();
            ctx.arc(toW.x, toW.y - 14, r * 1.25, 0, Math.PI * 2);
            ctx.fill();

            for (let k = 0; k < 3; k++) {
              ctx.strokeStyle = k === 0 ? `rgba(255,255,255,${0.9 * fade})` : `rgba(56,189,248,${0.85 * fade})`;
              ctx.lineWidth = k === 0 ? 3 : 2;
              ctx.beginPath();
              ctx.ellipse(
                toW.x,
                toW.y - 6 - k * 10,
                r * (0.9 + k * 0.14),
                r * 0.34,
                Math.sin(p * Math.PI * 2 + k) * 0.35,
                0,
                Math.PI * 2
              );
              ctx.stroke();
            }
            for (let d = 0; d < 8; d++) {
              const a = p * 5.2 + (d * Math.PI * 2) / 8;
              ctx.fillStyle = `rgba(224,242,254,${0.95 * fade})`;
              ctx.beginPath();
              ctx.arc(toW.x + Math.cos(a) * r, toW.y - 12 + Math.sin(a) * r * 0.55, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (spec.id === 'tecna_raio_tecnologico') {
            // Feixe digital esmeralda-ciano com núcleo branco e losangos de dados
            const endX = fromW.x + (toW.x - fromW.x) * Math.min(1, p * 1.35);
            const endY = fromW.y + (toW.y - fromW.y) * Math.min(1, p * 1.35);
            ctx.strokeStyle = `rgba(74,222,128,${0.52 * fade})`;
            ctx.lineWidth = 18 * (0.5 + 0.5 * fade);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fromW.x, fromW.y - 14);
            ctx.lineTo(endX, endY - 14);
            ctx.stroke();

            ctx.strokeStyle = `rgba(34,211,238,${0.92 * fade})`;
            ctx.lineWidth = 7;
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,255,255,${0.95 * fade})`;
            ctx.lineWidth = 2.6;
            ctx.stroke();

            for (let i = 0; i < 7; i++) {
              const tBit = ((p * 1.6 + i * 0.16) % 1);
              const bx = fromW.x + (toW.x - fromW.x) * tBit;
              const by = fromW.y - 14 + (toW.y - fromW.y) * tBit + Math.sin(tBit * 16 + i) * 12;
              ctx.fillStyle = i % 2 === 0 ? `rgba(134,239,172,${0.92 * fade})` : `rgba(167,139,250,${0.88 * fade})`;
              ctx.fillRect(bx - 4, by - 4, 8, 8);
            }
          } else if (spec.id === 'mercury_ilusao_aquatica') {
            // Anéis aquáticos espiralados + onda de empurrão ciano-índigo
            const vortexR = 24 + p * 44;
            const orbGrad = ctx.createRadialGradient(toW.x, toW.y - 16, 4, toW.x, toW.y - 16, vortexR * 1.25);
            orbGrad.addColorStop(0, `rgba(224,242,254,${0.85 * fade})`);
            orbGrad.addColorStop(0.5, `rgba(56,189,248,${0.55 * fade})`);
            orbGrad.addColorStop(1, 'rgba(30,64,175,0)');
            ctx.fillStyle = orbGrad;
            ctx.beginPath();
            ctx.arc(toW.x, toW.y - 16, vortexR * 1.25, 0, Math.PI * 2);
            ctx.fill();

            for (let k = 0; k < 3; k++) {
              ctx.strokeStyle = k === 0 ? `rgba(255,255,255,${0.92 * fade})` : `rgba(125,211,252,${0.85 * fade})`;
              ctx.lineWidth = k === 0 ? 3.2 : 2.1;
              ctx.beginPath();
              ctx.ellipse(
                toW.x,
                toW.y - 14,
                vortexR * (0.72 + k * 0.2),
                vortexR * 0.34,
                angle + p * 3.8 + k * 0.9,
                0,
                Math.PI * 2
              );
              ctx.stroke();
            }

            // Seta de onda direcional reforçando o empurrão de 1 casa
            const waveDist = 14 + p * 36;
            const wx = toW.x + Math.cos(angle) * waveDist;
            const wy = toW.y - 16 + Math.sin(angle) * waveDist;
            ctx.strokeStyle = `rgba(186,230,253,${0.9 * fade})`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(wx, wy, 18 + p * 12, angle - 0.85, angle + 0.85);
            ctx.stroke();
          } else if (spec.id === 'mercury_fulgor_aquatico') {
            // Feixe congelante reto de 3 casas + cristais de gelo ao longo da linha
            const dirX = proj.toX - proj.fromX;
            const dirY = proj.toY - proj.fromY;
            const stepX = Math.abs(dirX) >= Math.abs(dirY) ? Math.sign(dirX) : 0;
            const stepY = Math.abs(dirX) >= Math.abs(dirY) ? 0 : Math.sign(dirY);
            const farTile = {
              x: proj.fromX + (stepX || 1) * 3,
              y: proj.fromY + stepY * 3,
            };
            const farW = gridCenterToWorld(farTile, gridProj);
            const reach = Math.min(1, p * 1.45);
            const ex = fromW.x + (farW.x - fromW.x) * reach;
            const ey = fromW.y - 16 + (farW.y - fromW.y) * reach;

            ctx.lineCap = 'round';
            ctx.strokeStyle = `rgba(14,165,233,${0.55 * fade})`;
            ctx.lineWidth = 28 * (0.45 + 0.55 * fade);
            ctx.beginPath();
            ctx.moveTo(fromW.x, fromW.y - 16);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.strokeStyle = `rgba(125,211,252,${0.92 * fade})`;
            ctx.lineWidth = 11;
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,255,255,${0.98 * fade})`;
            ctx.lineWidth = 3.5;
            ctx.stroke();

            for (let s = 1; s <= 3; s++) {
              const sW = gridCenterToWorld(
                { x: proj.fromX + (stepX || 1) * s, y: proj.fromY + stepY * s },
                gridProj
              );
              const localFade = Math.max(0, Math.min(1, (p * 1.6 - (s - 1) * 0.25) * 1.4)) * fade;
              if (localFade <= 0.02) continue;
              ctx.save();
              ctx.translate(sW.x, sW.y - 16);
              ctx.rotate(p * 1.8 + s);
              ctx.fillStyle = `rgba(224,242,254,${0.92 * localFade})`;
              const cr = 10 + localFade * 10;
              ctx.beginPath();
              ctx.moveTo(0, -cr);
              ctx.lineTo(cr * 0.58, 0);
              ctx.lineTo(0, cr);
              ctx.lineTo(-cr * 0.58, 0);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
          } else if (spec.id === 'tecna_firewall_digital') {
            // Domo hexagonal verde neon cobrindo Tecna e aliadas adjacentes
            const isSelfCast = proj.fromX === proj.toX && proj.fromY === proj.toY;
            const hexR = (isSelfCast ? 58 : 26) + p * (isSelfCast ? 48 : 36);
            ctx.strokeStyle = `rgba(74,222,128,${0.94 * fade})`;
            ctx.lineWidth = isSelfCast ? 3.8 : 3;
            ctx.beginPath();
            for (let s = 0; s <= 6; s++) {
              const a = (s * Math.PI) / 3 + p * 1.25;
              const hx = toW.x + Math.cos(a) * hexR;
              const hy = toW.y - 14 + Math.sin(a) * hexR * 0.72;
              if (s === 0) ctx.moveTo(hx, hy);
              else ctx.lineTo(hx, hy);
            }
            ctx.stroke();

            ctx.fillStyle = `rgba(34,197,94,${0.18 * fade})`;
            ctx.fill();

            ctx.strokeStyle = `rgba(196,181,253,${0.86 * fade})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (let s = 0; s <= 6; s++) {
              const a = (s * Math.PI) / 3 - p * 2.1;
              const hx = toW.x + Math.cos(a) * hexR * 0.64;
              const hy = toW.y - 14 + Math.sin(a) * hexR * 0.46;
              if (s === 0) ctx.moveTo(hx, hy);
              else ctx.lineTo(hx, hy);
            }
            ctx.stroke();

            if (!isSelfCast) {
              const beam = ctx.createLinearGradient(fromW.x, fromW.y - 16, toW.x, toW.y - 16);
              beam.addColorStop(0, 'rgba(139,92,246,0)');
              beam.addColorStop(0.6, `rgba(34,197,94,${0.62 * fade})`);
              beam.addColorStop(1, `rgba(255,255,255,${0.92 * fade})`);
              ctx.strokeStyle = beam;
              ctx.lineWidth = 9 * fade;
              ctx.beginPath();
              ctx.moveTo(fromW.x, fromW.y - 16);
              ctx.lineTo(toW.x, toW.y - 16);
              ctx.stroke();
            }
          } else if (spec.id === 'tecna_sobrecarga_sistema') {
            // Arco elétrico verde-limão/ciano com pacotes glitch fragmentados no impacto
            const segs = 7;
            ctx.strokeStyle = `rgba(163,230,53,${0.72 * fade})`;
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fromW.x, fromW.y - 16);
            for (let s = 1; s < segs; s++) {
              const t = s / segs;
              const jx = fromW.x + (toW.x - fromW.x) * t + Math.sin(p * 32 + s * 4.2) * 18;
              const jy = fromW.y - 16 + (toW.y - fromW.y) * t + Math.cos(p * 26 + s * 3.1) * 14;
              ctx.lineTo(jx, jy);
            }
            ctx.lineTo(toW.x, toW.y - 16);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,255,255,${0.95 * fade})`;
            ctx.lineWidth = 2.6;
            ctx.stroke();

            for (let b = 0; b < 10; b++) {
              const ang = b * 0.628 + p * 2.4;
              const dist = 12 + p * 48;
              const gx = toW.x + Math.cos(ang) * dist;
              const gy = toW.y - 16 + Math.sin(ang) * dist * 0.62;
              ctx.fillStyle = b % 2 === 0 ? `rgba(190,242,100,${0.92 * fade})` : `rgba(192,132,252,${0.86 * fade})`;
              ctx.fillRect(gx - 5, gy - 3, 10, 6);
            }
          } else if (spec.id === 'tecna_tempestade_dados') {
            // Cruz (+) de 5 casas com colunas de energia digital esmeralda/violeta
            const crossOffsets = [
              { dx: 0, dy: 0 },
              { dx: 1, dy: 0 },
              { dx: -1, dy: 0 },
              { dx: 0, dy: 1 },
              { dx: 0, dy: -1 },
            ];
            for (const off of crossOffsets) {
              const cW = gridCenterToWorld({ x: proj.toX + off.dx, y: proj.toY + off.dy }, gridProj);
              const pillarH = 125 * (0.45 + 0.55 * fade);
              const pillarW = off.dx === 0 && off.dy === 0 ? 44 : 30;
              const pGrad = ctx.createLinearGradient(cW.x, cW.y - pillarH, cW.x, cW.y + 10);
              pGrad.addColorStop(0, 'rgba(139,92,246,0)');
              pGrad.addColorStop(0.55, `rgba(74,222,128,${0.62 * fade})`);
              pGrad.addColorStop(1, `rgba(255,255,255,${0.94 * fade})`);
              ctx.fillStyle = pGrad;
              ctx.fillRect(cW.x - pillarW * 0.5, cW.y - pillarH, pillarW, pillarH + 8);

              ctx.strokeStyle = `rgba(167,139,250,${0.88 * fade})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(cW.x, cW.y, pillarW * 0.72, pillarW * 0.34, 0, 0, Math.PI * 2);
              ctx.stroke();

              for (let q = 0; q < 4; q++) {
                const qy = cW.y - ((p * 140 + q * 32) % 120);
                const qx = cW.x + Math.sin(p * 14 + q * 2 + off.dx) * 14;
                ctx.fillStyle = q % 2 === 0 ? `rgba(134,239,172,${0.92 * fade})` : `rgba(216,180,254,${0.88 * fade})`;
                ctx.fillRect(qx - 3.5, qy - 3.5, 7, 7);
              }
            }
          } else if (spec.id === 'drone_laser') {
            // Laser duplo vermelho-rosa de precisão com explosão de faíscas
            const perpX = -Math.sin(angle) * 5;
            const perpY = Math.cos(angle) * 5;
            for (const off of [-1, 1]) {
              ctx.strokeStyle = `rgba(244,63,94,${0.78 * fade})`;
              ctx.lineWidth = 7;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(fromW.x + perpX * off, fromW.y - 16 + perpY * off);
              ctx.lineTo(toW.x + perpX * off * 0.35, toW.y - 16 + perpY * off * 0.35);
              ctx.stroke();
              ctx.strokeStyle = `rgba(255,255,255,${0.95 * fade})`;
              ctx.lineWidth = 2;
              ctx.stroke();
            }
            const sparkR = 14 + p * 32;
            const sp = ctx.createRadialGradient(toW.x, toW.y - 16, 2, toW.x, toW.y - 16, sparkR);
            sp.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
            sp.addColorStop(0.45, `rgba(251,113,133,${0.7 * fade})`);
            sp.addColorStop(1, 'rgba(244,63,94,0)');
            ctx.fillStyle = sp;
            ctx.beginPath();
            ctx.arc(toW.x, toW.y - 16, sparkR, 0, Math.PI * 2);
            ctx.fill();
          } else if (spec.id === 'robot_plasma_slash') {
            // Arco cortante de plasma magenta/vermelho varrendo o alvo
            const sweepStart = angle - 1.35 + p * 0.45;
            const sweepEnd = sweepStart + 2.25;
            ctx.save();
            ctx.translate(toW.x, toW.y - 16);
            ctx.strokeStyle = `rgba(225,29,72,${0.68 * fade})`;
            ctx.lineWidth = 18 * (0.4 + 0.6 * fade);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, 38 + p * 22, sweepStart, sweepEnd);
            ctx.stroke();
            ctx.strokeStyle = `rgba(244,114,182,${0.9 * fade})`;
            ctx.lineWidth = 7;
            ctx.stroke();
            ctx.strokeStyle = `rgba(255,255,255,${0.95 * fade})`;
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
          continue;
        }

        if (processedEffect && processedEffect.frames.length > 0) {
          const frameIdx = Math.min(
            processedEffect.frames.length - 1,
            Math.floor(proj.progress * processedEffect.frames.length)
          );
          const effectFrame = processedEffect.frames[frameIdx];
          const aspect = processedEffect.width / Math.max(1, processedEffect.height);

          if (spec.renderMode === 'area_impact') {
            const targetWorld = gridCenterToWorld(
              { x: proj.toX, y: proj.toY },
              gridProj
            );
            const tx = targetWorld.x;
            const ty = targetWorld.y;
            const localRef = getTileLocalSize(proj.toY, gridProj);
            const refSpan =
              gridProj.mode === 'perspective'
                ? Math.round((localRef.width + localRef.height) * 0.72)
                : th < ts
                ? Math.round((ts + th) * 0.72)
                : ts;
            const targetW =
              spec.id === 'galatica_suprema_esfera' ||
              spec.id === 'darcy_nevoa_pesadelos' ||
              spec.id === 'icy_nevasca_cortante' ||
              spec.id === 'stormy_nuvem_trovejante'
                ? refSpan * 3.05
                : spec.id === 'sailormoon_suprema_prisma' ||
                  spec.id === 'stella_chuva_estrelas'
                ? refSpan * 2.95
                : spec.id === 'stella_explosao_solar'
                ? refSpan * 2.15 * 1.8
                : spec.id === 'stella_flash_solar'
                ? refSpan * 2.15 * 1.35
                : spec.id === 'sailormoon_supersonic'
                ? refSpan * 2.4
                : spec.id === 'darcy_eclipse_trevas'
                ? refSpan * 2.85
                : spec.id === 'stormy_tornado_raios'
                ? refSpan * 2.35
                : spec.id === 'icy_lancas_gelo'
                ? refSpan * 2.15
                : refSpan * 2.65;
            const targetH = targetW / aspect;
            // Bloom aditivo suave sob o efeito de área preservando 100% do sprite original por cima
            drawMagicBloomHalo(
              ctx,
              tx,
              ty,
              targetW * 0.58,
              spec.color,
              spec.glowColor,
              0.44 * Math.sin(Math.min(1, proj.progress) * Math.PI)
            );
            ctx.save();
            ctx.imageSmoothingEnabled = Boolean(spec.smooth);
            if (spec.smooth) {
              ctx.imageSmoothingQuality = 'high';
            }
            ctx.drawImage(
              effectFrame,
              tx - targetW / 2,
              ty - targetH / 2,
              targetW,
              targetH
            );
            ctx.restore();
          } else {
            // Beam ou Orb com 3 quadros sequenciais (conjuradora -> projétil/feixe -> impacto)
            const tPos =
              frameIdx === 0
                ? 0.08
                : frameIdx === 1
                ? Math.min(0.82, Math.max(0.24, proj.progress))
                : 1;

            const fromWorld = gridCenterToWorld(
              { x: proj.fromX, y: proj.fromY },
              gridProj
            );
            const toWorld = gridCenterToWorld(
              { x: proj.toX, y: proj.toY },
              gridProj
            );
            const px = fromWorld.x + (toWorld.x - fromWorld.x) * tPos;
            const py = fromWorld.y + (toWorld.y - fromWorld.y) * tPos;

            const localRef = getTileLocalSize(
              proj.fromY + (proj.toY - proj.fromY) * tPos,
              gridProj
            );
            const refSpan =
              gridProj.mode === 'perspective'
                ? Math.round((localRef.width + localRef.height) * 0.72)
                : th < ts
                ? Math.round((ts + th) * 0.72)
                : ts;
            const isSupreme =
              spec.id === 'icy_zero_absoluto' ||
              spec.id === 'stormy_furia_tempestade' ||
              spec.id === 'sailormoon_suprema_prisma' ||
              spec.id === 'sailormoon_tiara' ||
              spec.id === 'stella_explosao_solar';
            const baseSpan =
              frameIdx === 2
                ? refSpan * (isSupreme ? 2.55 : 1.75)
                : frameIdx === 1
                ? refSpan * (isSupreme ? 2.05 : 1.48)
                : refSpan * (isSupreme ? 1.55 : 1.28);
            const drawW = aspect >= 1 ? baseSpan : baseSpan * aspect;
            const drawH = aspect >= 1 ? baseSpan / aspect : baseSpan;

            drawMagicBloomHalo(
              ctx,
              px,
              py,
              Math.max(drawW, drawH) * 0.62,
              spec.color,
              spec.glowColor,
              frameIdx === 2 ? 0.56 : 0.38
            );

            ctx.save();
            ctx.imageSmoothingEnabled = Boolean(spec.smooth);
            if (spec.smooth) {
              ctx.imageSmoothingQuality = 'high';
            }
            ctx.translate(px, py);
            if (frameIdx === 1) {
              const angle = Math.atan2(
                toWorld.y - fromWorld.y,
                toWorld.x - fromWorld.x
              );
              ctx.rotate(angle);
            }
            ctx.drawImage(effectFrame, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();
          }
          continue;
        }

        const customProjImg = spec.sheetUrl
          ? loadExternalImage(spec.sheetUrl)
          : null;
        const projSheet =
          customProjImg ?? getProjectileSpriteSheet(proj.projectileId);

        const fallbackFrom = gridCenterToWorld(
          { x: proj.fromX, y: proj.fromY },
          gridProj
        );
        const fallbackTo = gridCenterToWorld(
          { x: proj.toX, y: proj.toY },
          gridProj
        );
        const px = fallbackFrom.x + (fallbackTo.x - fallbackFrom.x) * proj.progress;
        const py = fallbackFrom.y + (fallbackTo.y - fallbackFrom.y) * proj.progress;

        const frameIdx = Math.floor(proj.progress * spec.fps * 0.45) % spec.frames;
        const sx = frameIdx * (spec.frameWidth + spec.spacing);

        drawMagicBloomHalo(ctx, px, py, 34, spec.color, spec.glowColor, 0.38);

        ctx.save();
        ctx.translate(px, py);
        const angle = Math.atan2(
          fallbackTo.y - fallbackFrom.y,
          fallbackTo.x - fallbackFrom.x
        );
        ctx.rotate(angle);
        ctx.drawImage(
          projSheet,
          sx,
          0,
          spec.frameWidth,
          spec.frameHeight,
          -22,
          -22,
          44,
          44
        );
        ctx.restore();
      }

      // 6. Partículas Pooled
      const pool = particlesRef.current;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * simDt;
        p.y += p.vy * simDt;
        p.vy += 120 * simDt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 6A-bis. Anéis de choque / halo radial no ponto de impacto (dano, crítico, abate e cura)
      const rings = impactRingsRef.current;
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.age += dt;
        if (ring.age >= ring.duration) {
          rings.splice(i, 1);
          continue;
        }
        const t = Math.max(0, Math.min(1, ring.age / Math.max(0.001, ring.duration)));
        const easeOut = 1 - Math.pow(1 - t, 3);
        const maxRadius =
          ring.intensity === 'defeat'
            ? 108
            : ring.intensity === 'crit'
            ? 88
            : ring.intensity === 'heal'
            ? 68
            : 58;
        const radius = 10 + maxRadius * easeOut;
        const alpha = (1 - t) * (ring.intensity === 'heal' ? 0.72 : 0.88);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Flash radial breve no centro
        if (t < 0.45) {
          const flashAlpha = (1 - t / 0.45) * (ring.intensity === 'defeat' ? 0.52 : ring.intensity === 'crit' ? 0.42 : 0.28);
          const grad = ctx.createRadialGradient(ring.x, ring.y, 2, ring.x, ring.y, radius * 0.78);
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.45, ring.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = flashAlpha;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, radius * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }

        // Anel externo nítido
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth =
          (ring.intensity === 'defeat' ? 6 : ring.intensity === 'crit' ? 5 : 3.5) * (1 - t * 0.65);
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y, radius, radius * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Segundo anel interno branco em críticos e abates
        if (ring.intensity === 'crit' || ring.intensity === 'defeat') {
          const innerR = radius * 0.62;
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = Math.max(1.5, 3 * (1 - t));
          ctx.beginPath();
          ctx.ellipse(ring.x, ring.y, innerR, innerR * 0.58, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6B. Poeira estelar dourada e faíscas roxas flutuando continuamente pelo cenário
      renderAmbientFloatingParticles(ctx, state.map.id, now, Boolean(bgImg));

      // 7. Popups Flutuantes (Dano, Cura, +10 MP) com pop elástico na entrada
      for (const pop of state.popups) {
        const progress = Math.max(0, Math.min(1, pop.elapsed / Math.max(0.001, pop.duration)));
        const popAnchor = gridToWorld(pop.x + 0.5, pop.y, gridProj);
        const px = popAnchor.x;
        const popupBaseOffset = isExploration
          ? Math.round(95 * EXPLORATION_CHARACTER_SCALE)
          : 54;
        const liftEase = 1 - Math.pow(1 - progress, 2.2);
        const py = Math.max(34, popAnchor.y - popupBaseOffset - liftEase * 38);
        const alpha = progress > 0.7 ? (1 - progress) / 0.3 : 1;

        let popScale = 1;
        if (!prefersReducedMotion && progress < 0.2) {
          const p = progress / 0.2;
          const peak = pop.kind === 'crit' ? 1.48 : 1.28;
          popScale =
            p < 0.45
              ? 0.65 + (peak - 0.65) * (p / 0.45)
              : peak - (peak - 1) * ((p - 0.45) / 0.55);
        }

        ctx.save();
        ctx.translate(px, py);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font =
          pop.kind === 'crit'
            ? '800 23px "Cinzel", serif'
            : '800 19px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.lineWidth = pop.kind === 'crit' ? 7 : 6;
        ctx.strokeStyle = '#060814';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.94)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 3;
        ctx.strokeText(pop.text, 0, 0);

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle =
          pop.kind === 'heal'
            ? '#34D399'
            : pop.kind === 'mp'
            ? '#60A5FA'
            : pop.kind === 'crit'
            ? '#FACC15'
            : pop.kind === 'system'
            ? '#E9D5FF'
            : '#FB7185';
        ctx.fillText(pop.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();

      // 8. Acabamento cinematográfico 2.5D pré-cacheado em espaço de tela (vinheta suave + haze atmosférico)
      renderCinematicScreenOverlay(ctx, state.map.id, WORLD_WIDTH, WORLD_HEIGHT);

      // Vinheta breve de impacto nas bordas da tela em críticos e abates
      const impactSig = state.impactFeedbackSignal;
      if (
        !prefersReducedMotion &&
        impactSig &&
        (impactSig.intensity === 'crit' || impactSig.intensity === 'defeat') &&
        impactSig.until > now
      ) {
        const remain = Math.max(0, impactSig.until - now);
        const ratio = Math.min(1, remain / Math.max(1, impactSig.durationMs));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const vig = ctx.createRadialGradient(
          WORLD_WIDTH * 0.5,
          WORLD_HEIGHT * 0.5,
          WORLD_HEIGHT * 0.28,
          WORLD_WIDTH * 0.5,
          WORLD_HEIGHT * 0.5,
          WORLD_WIDTH * 0.65
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, impactSig.intensity === 'defeat' ? '#FB7185' : '#FACC15');
        ctx.globalAlpha = (impactSig.intensity === 'defeat' ? 0.26 : 0.2) * ratio * ratio;
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        ctx.restore();
      }

      // Flash dourado solar / prismático suave (Stella & Sailor Moon)
      const solarFlash = state.solarFlashSignal;
      if (solarFlash && solarFlash.until > now) {
        const remain = Math.max(0, solarFlash.until - now);
        const ratio = Math.min(1, remain / Math.max(1, solarFlash.durationMs));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (solarFlash.color === '#F5D0FE') {
          const prism = ctx.createRadialGradient(
            WORLD_WIDTH * 0.5,
            WORLD_HEIGHT * 0.45,
            60,
            WORLD_WIDTH * 0.5,
            WORLD_HEIGHT * 0.45,
            WORLD_WIDTH * 0.72
          );
          prism.addColorStop(0, '#FFFFFF');
          prism.addColorStop(0.35, '#FBCFE8');
          prism.addColorStop(0.68, '#BAE6FD');
          prism.addColorStop(1, '#E9D5FF');
          ctx.fillStyle = prism;
        } else if (solarFlash.color === '#4F46E5') {
          // Pulso cósmico dourado-índigo da Suprema Colapso da Esfera Galáctica
          const cosmic = ctx.createRadialGradient(
            WORLD_WIDTH * 0.5,
            WORLD_HEIGHT * 0.46,
            40,
            WORLD_WIDTH * 0.5,
            WORLD_HEIGHT * 0.46,
            WORLD_WIDTH * 0.76
          );
          cosmic.addColorStop(0, '#FEF08A');
          cosmic.addColorStop(0.28, '#FFD700');
          cosmic.addColorStop(0.62, '#4F46E5');
          cosmic.addColorStop(1, '#1E1B4B');
          ctx.fillStyle = cosmic;
        } else {
          ctx.fillStyle = solarFlash.color;
        }
        ctx.globalAlpha = solarFlash.alpha * ratio * ratio;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        ctx.restore();
      }
      } catch (err) {
        console.error('Canvas drawFrame error:', err);
      } finally {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncCanvasResolution);
    };
  }, [renderStateRef]);

  const screenToWorld = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    // Coordenadas lógicas 1280x720 considerando object-cover
    const scale = Math.max(rect.width / WORLD_WIDTH, rect.height / WORLD_HEIGHT);
    const drawnW = WORLD_WIDTH * scale;
    const drawnH = WORLD_HEIGHT * scale;
    const offsetX = (rect.width - drawnW) * 0.5;
    const offsetY = (rect.height - drawnH) * 0.5;
    const vx = (clientX - rect.left - offsetX) / scale;
    const vy = (clientY - rect.top - offsetY) / scale;

    // Inverte transformação da câmera atual
    const cam = camRef.current;
    return {
      x: (vx - WORLD_WIDTH / 2) / cam.zoom + cam.x,
      y: (vy - WORLD_HEIGHT / 2) / cam.zoom + cam.y,
    };
  };

  const screenToTile = (clientX: number, clientY: number): GridPoint | null => {
    const worldPt = screenToWorld(clientX, clientY);
    if (!worldPt) return null;

    const state = renderStateRef.current;
    const gridProj = getTacticalGridProjection(state.map.id, {
      isPrologue: state.isPrologue,
      isExploration: Boolean(state.exploration?.active),
    });

    // Seleção estrita pelos pés: ignora cabeça, cabelo, cajado ou barra de HP
    // que invadam a célula superior, selecionando sempre o quadrado exato sob o toque.
    return pickStrictFeetTile(worldPt.x, worldPt.y, gridProj);
  };

  return (
    <canvas
      ref={canvasRef}
      width={WORLD_WIDTH}
      height={WORLD_HEIGHT}
      data-testid="tactical-canvas"
      onPointerMove={(e) => {
        onTileHoverRef.current(screenToTile(e.clientX, e.clientY));
      }}
      onPointerLeave={() => onTileHoverRef.current(null)}
      onClick={(e) => {
        const worldPt = screenToWorld(e.clientX, e.clientY);
        if (worldPt && renderStateRef.current.exploration?.active && onWorldClickRef.current) {
          onWorldClickRef.current(worldPt);
          return;
        }
        const tile = screenToTile(e.clientX, e.clientY);
        if (tile) onTileClickRef.current(tile);
      }}
      className="w-full h-full object-cover block cursor-pointer touch-manipulation pixelated"
    />
  );
};
