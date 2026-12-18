import React, { useEffect, useRef } from 'react';
import {
  BERYL_ORB_SHEET_URL,
  BUNNY_SLEEPING_HEAD_URL,
  CHARACTER_ASSETS,
  GALAXY_SPHERE_SHEET_URL,
  MAP_ASSETS,
  PROJECTILE_ASSETS,
} from '../config/assetRegistry';
import {
  GALAXY_SPHERE_TILE,
  MAGIC_ORB_TILE,
} from '../game/scenarios';
import {
  HOUSE_1A_COORDS,
  HOUSE_1B_COORDS,
  SCENE_1A_25D,
  SCENE_1B_25D,
} from '../game/house25d';
import { isPassableTerrain } from '../game/tacticalLogic';
import type {
  ActiveProjectile,
  ExplorationRenderState,
  FloatingPopup,
  GridPoint,
  MapConfig,
  PrologueVisualState,
  Unit,
} from '../game/types';
import {
  getCharacterSpriteSheet,
  getProjectileSpriteSheet,
  loadExternalImage,
} from './spriteGenerator';
import {
  getProcessedCharacterAssets,
  getProcessedEffectAssets,
  getProcessedStandaloneIcon,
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
  aoePreviewTiles: GridPoint[];
  threatTiles: GridPoint[];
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
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const mapSlot = MAP_ASSETS[state.map.id] ?? MAP_ASSETS.salao_dourado;

      // Dispara partículas se houver novo evento
      if (
        state.particleBurstSignal &&
        state.particleBurstSignal.id !== lastBurstIdRef.current
      ) {
        lastBurstIdRef.current = state.particleBurstSignal.id;
        const px =
          mapSlot.gridOffsetX + (state.particleBurstSignal.x + 0.5) * mapSlot.tileSize;
        const py =
          mapSlot.gridOffsetY + (state.particleBurstSignal.y + 0.5) * mapSlot.tileSize;
        spawnParticles(
          px,
          py,
          state.particleBurstSignal.color,
          state.particleBurstSignal.count
        );
      }

      if (state.shakeTrauma > camRef.current.trauma) {
        camRef.current.trauma = state.shakeTrauma;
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
        } else {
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
        }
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

      const shakePower = camRef.current.trauma * camRef.current.trauma;
      const shakeX = (Math.random() * 2 - 1) * 16 * shakePower;
      const shakeY = (Math.random() * 2 - 1) * 12 * shakePower;

      // Atualiza timers de animação das unidades
      for (const u of state.units) {
        u.animTimer += dt;
        if (u.hitFlashTimer > 0) {
          u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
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
      const cols = state.map.cols;
      const rows = state.map.rows;

      const bgImg = mapSlot.backgroundUrl
        ? loadExternalImage(mapSlot.backgroundUrl)
        : null;
      const nextBgKey = `${state.map.id}:${bgImg ? 'img' : 'proc'}`;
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
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const tx = ox + x * ts;
            const ty = oy + y * ts;
            const terrain = state.map.terrain[y][x];
            const walkable = isPassableTerrain(terrain);

            if (!walkable) {
              if (
                !state.isPrologue &&
                state.hoveredTile &&
                state.hoveredTile.x === x &&
                state.hoveredTile.y === y
              ) {
                ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
                ctx.fillRect(tx + 2, ty + 2, ts - 4, ts - 4);
                ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(tx + 2, ty + 2, ts - 4, ts - 4);
              }
              continue;
            }

            if (!state.isPrologue && terrain === 'star_rune') {
              const pulse = 0.14 + 0.06 * Math.sin(now * 0.003 + x);
              if (state.map.id === 'castelo_beryl') {
                ctx.fillStyle = `rgba(168, 85, 247, ${pulse * 0.7})`;
                ctx.fillRect(tx + 4, ty + 4, ts - 8, ts - 8);
                ctx.strokeStyle = 'rgba(216, 180, 254, 0.34)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.arc(tx + ts / 2, ty + ts / 2, ts * 0.28, 0, Math.PI * 2);
                ctx.stroke();
              } else {
                ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
                ctx.fillRect(tx + 4, ty + 4, ts - 8, ts - 8);
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(tx + ts / 2, ty + ts / 2, ts * 0.28, 0, Math.PI * 2);
                ctx.stroke();
              }
            }

            // Linhas da grade tática nas áreas caminháveis (mais sutis no Prólogo)
            const gridAlpha = state.isPrologue
              ? state.gridOpacity * 0.24
              : state.gridOpacity * 0.48;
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
        const cx = ox + (GALAXY_SPHERE_TILE.x + 0.5) * ts;
        const cy = oy + (GALAXY_SPHERE_TILE.y + 0.5) * ts;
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
        const gx = ox + (GALAXY_SPHERE_TILE.x + 0.5) * ts;
        const floatY = Math.sin(now * 0.0038) * 4;
        const baseGy = oy + (GALAXY_SPHERE_TILE.y + 0.36) * ts + floatY;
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
        const sphereShadowY = oy + (GALAXY_SPHERE_TILE.y + 0.64) * ts;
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
      if (state.prologueVisuals.portalTile) {
        const pt = state.prologueVisuals.portalTile;
        const px = ox + (pt.x + 0.5) * ts;
        const py = oy + (pt.y + 0.5) * ts;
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
              ctx.fillStyle = '#F8FAFC';
              ctx.fillRect(wx + halfW - 15, wy + 26, 30, 38);
              ctx.fillStyle = '#2563EB';
              ctx.fillRect(wx + halfW - 15, wy + 56, 30, 20);
              ctx.fillStyle = '#E11D48';
              ctx.fillRect(wx + halfW - 4, wy + 32, 8, 8);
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

          // Indicação discreta flutuante (sem círculos brilhantes no piso)
          if (exp.stage === 'free_roam' && exp.bunnyOutfit === 'pajama') {
            const wx = 982;
            const wy = 328;
            const bobY = Math.sin(now * 0.007) * 3;
            ctx.save();
            ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#070918';
            ctx.strokeText('Guarda-Roupa ↑', wx, wy + bobY);
            ctx.fillStyle = '#FBCFE8';
            ctx.fillText('Guarda-Roupa ↑', wx, wy + bobY);
            ctx.restore();
          }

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
            const floatY = Math.sin(now * 0.006) * 2.0;
            ctx.save();
            ctx.strokeStyle = `rgba(254, 240, 138, ${0.55 + pulse * 0.35})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(tx, ty + 2, 18, 10, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.2;
            ctx.strokeStyle = '#070918';
            ctx.strokeText('Pão Torrado', tx, ty - 18 + floatY);
            ctx.fillStyle = '#FEF08A';
            ctx.fillText('Pão Torrado', tx, ty - 18 + floatY);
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

          // Marcador discreto na porta frontal dupla do genkan
          if (exp.stage === 'free_roam') {
            const ex = 632;
            const ey = 540;
            const bobY = Math.sin(now * 0.007) * 3;
            ctx.save();
            ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#070918';
            ctx.strokeText('Saída ↓', ex, ey + bobY);
            ctx.fillStyle = '#BAE6FD';
            ctx.fillText('Saída ↓', ex, ey + bobY);
            ctx.restore();
          }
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
          const tx = ox + t.x * ts;
          const ty = oy + t.y * ts;
          ctx.fillStyle = fill;
          ctx.fillRect(tx + 2, ty + 2, ts - 4, ts - 4);
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 3, ty + 3, ts - 6, ts - 6);
          // Brilho interno sutil nas bordas para visual diegético 2.5D
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(tx + 4, ty + 4, ts - 8, 2);
        }
      };

      if (!isExploration) {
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
          `rgba(239, 68, 68, ${0.38 + pulseAlpha})`,
          'rgba(252, 165, 165, 0.95)'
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
        const hx = ox + state.hoveredTile.x * ts;
        const hy = oy + state.hoveredTile.y * ts;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(hx + 2, hy + 2, ts - 4, ts - 4);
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

      const sortedUnits = [...state.units].sort((a, b) => {
        const ay = oy + (a.renderY + 0.5) * ts + 20;
        const by = oy + (b.renderY + 0.5) * ts + 20;
        return ay - by;
      });
      let berylOrbDrawn = false;

      for (const unit of sortedUnits) {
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

        const ux = ox + (unit.renderX + 0.5) * ts;
        const uy = oy + (unit.renderY + 0.5) * ts;
        const isSelected = unit.id === state.selectedUnitId;
        const spriteScale =
          isExploration &&
          (unit.templateId === 'bunny_civil' || unit.templateId === 'ikuko')
            ? state.exploration?.scene === '1b_terreo'
              ? 0.96
              : 1.32
            : state.map.id === 'salao_dourado' || state.map.id === 'castelo_beryl'
            ? 1.45
            : 1;
        const feetAnchorY = uy + 20;

        // Sombra 2.5D em camadas (direcional + oclusão ambiente + contato + reflexo de luz no piso)
        const shadowMult = spriteScale > 1 ? 1 + (spriteScale - 1) * 0.55 : 1;
        const shadowRx = (isExploration ? 18 : 21) * shadowMult;
        const shadowRy = (isExploration ? 6.5 : 7.5) * shadowMult;
        drawUnitDepthShadow(
          ctx,
          state.map.id,
          ux,
          feetAnchorY,
          shadowRx,
          shadowRy,
          isExploration
        );

        // Anel de seleção ou indicação de unidade pronta (oculto durante cenas do Prólogo e exploração)
        if (!state.isPrologue && !isExploration) {
          if (isSelected) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(ux, uy + 18, 23 * shadowMult, 10 * shadowMult, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (unit.faction === 'ally' && !unit.hasActed) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(ux, uy + 18, 20 * shadowMult, 8 * shadowMult, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Recorte limpo do Sprite Sheet (sem sangrar quadros vizinhos e ancorado pelos pés)
        const usePajamaSprite =
          isExploration &&
          unit.templateId === 'bunny_civil' &&
          state.exploration?.bunnyOutfit === 'pajama';
        const spriteTemplateKey = usePajamaSprite ? 'bunny_pajama' : unit.templateId;
        const assetSlot =
          CHARACTER_ASSETS[spriteTemplateKey] ?? CHARACTER_ASSETS.galaxia;
        const processedBundle = assetSlot.spriteBundle
          ? getProcessedCharacterAssets(spriteTemplateKey, assetSlot.spriteBundle)
          : null;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (
          !state.isPrologue &&
          unit.hasActed &&
          unit.faction === 'ally' &&
          unit.animState === 'idle'
        ) {
          ctx.globalAlpha = 0.65;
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

          // Respiração contínua Idle durante cutscenes do Prólogo e exploração
          const isIdleBreath = unit.animState === 'idle' && spinAngle === 0;
          const phase = unit.id.length * 0.7;
          const breathWave = isIdleBreath ? Math.sin(unit.animTimer * 3.2 + phase) : 0;
          const breathScaleY = isIdleBreath ? 1 + breathWave * 0.024 : 1;
          const breathBobY = isIdleBreath ? breathWave * 0.8 : 0;

          ctx.translate(ux + stairWobbleX, feetAnchorY + jumpOffsetY + spinLiftY + breathBobY);
          const dirFlip = resolved.flipX ? -1 : 1;
          const safeSpinX = Math.abs(spinScaleX) < 0.08 ? (spinScaleX < 0 ? -0.08 : 0.08) : spinScaleX;
          ctx.scale(dirFlip * safeSpinX, breathScaleY);
          ctx.drawImage(
            resolved.canvas,
            -processedBundle.anchorX * scaleX,
            -processedBundle.anchorY * scaleY,
            drawW,
            drawH
          );
          if (unit.hitFlashTimer > 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
            ctx.beginPath();
            ctx.arc(0, -26, 22, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const cfg = assetSlot.spriteConfig;
          const animSpec = cfg.animations[unit.animState] ?? cfg.animations.idle;

          const customImg = assetSlot.spriteSheetUrl
            ? loadExternalImage(assetSlot.spriteSheetUrl)
            : null;
          const sheetSource: HTMLImageElement | HTMLCanvasElement =
            customImg ?? getCharacterSpriteSheet(unit.templateId);

          const rawFrame = Math.floor(unit.animTimer * animSpec.fps);
          const frameCol = animSpec.loop
            ? rawFrame % animSpec.frames
            : Math.min(animSpec.frames - 1, rawFrame);

          const sx = cfg.margin + frameCol * (cfg.frameWidth + cfg.spacing);
          const sy = cfg.margin + animSpec.row * (cfg.frameHeight + cfg.spacing);

          const drawSize = 50;
          ctx.translate(ux, uy - 4);
          if (unit.direction === 'left') {
            ctx.scale(-1, 1);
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
            const popY = feetAnchorY - 148 + Math.sin(now * 0.03) * 3;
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
            for (let s = 0; s < 3; s++) {
              const ang = now * 0.008 + (s * Math.PI * 2) / 3;
              const sx = ux + Math.cos(ang) * 24;
              const sy = feetAnchorY - 82 + Math.sin(ang) * 6;
              ctx.fillStyle = s % 2 === 0 ? '#FACC15' : '#FFFFFF';
              ctx.font = 'bold 14px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('★', sx, sy);
            }
            ctx.restore();
          }
        }

        // Barra de HP (oculta durante cenas do Prólogo e exploração)
        if (!state.isPrologue && !isExploration) {
          if (unit.hp > 0) {
            const barW = 42;
            const barH = 5;
            const bx = ux - barW / 2;
            const by = processedBundle
              ? uy - Math.round(42 * spriteScale)
              : uy - 34;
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

            if (unit.isBoss) {
              ctx.fillStyle = '#FACC15';
              ctx.font = 'bold 9px "Cinzel", serif';
              ctx.textAlign = 'center';
              ctx.fillText('CHEFE', ux, by - 5);
            }
          }
        }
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

      // 5. Projéteis & Efeitos Mágicos de 3 Frames
      for (const proj of state.projectiles) {
        const spec =
          PROJECTILE_ASSETS[proj.projectileId] ?? PROJECTILE_ASSETS.galaxia_feixe_estelar;
        const processedEffect = spec.processedEffectUrl
          ? getProcessedEffectAssets(spec.id, {
              sheetUrl: spec.processedEffectUrl,
              frames: spec.frames,
            })
          : null;

        if (processedEffect && processedEffect.frames.length > 0) {
          const frameIdx = Math.min(
            processedEffect.frames.length - 1,
            Math.floor(proj.progress * processedEffect.frames.length)
          );
          const effectFrame = processedEffect.frames[frameIdx];
          const aspect = processedEffect.width / Math.max(1, processedEffect.height);

          if (spec.renderMode === 'area_impact') {
            const tx = ox + (proj.toX + 0.5) * ts;
            const ty = oy + (proj.toY + 0.5) * ts;
            const targetW =
              spec.id === 'galaxia_chuva_meteoros' ||
              spec.id === 'darcy_nevoa_pesadelos' ||
              spec.id === 'icy_nevasca_cortante' ||
              spec.id === 'stormy_nuvem_trovejante'
                ? ts * 3.05
                : spec.id === 'darcy_eclipse_trevas'
                ? ts * 2.85
                : spec.id === 'stormy_tornado_raios'
                ? ts * 2.35
                : spec.id === 'icy_lancas_gelo'
                ? ts * 2.15
                : ts * 2.65;
            const targetH = targetW / aspect;
            // Bloom aditivo suave sob o efeito de área preservando 100% do sprite original por cima
            drawMagicBloomHalo(
              ctx,
              tx,
              ty,
              targetW * 0.62,
              spec.color,
              spec.glowColor,
              0.42 * Math.sin(Math.min(1, proj.progress) * Math.PI)
            );
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              effectFrame,
              tx - targetW / 2,
              ty - targetH / 2,
              targetW,
              targetH
            );
            ctx.restore();
          } else {
            // Beam ou Orb com 3 quadros progressivos (disparo -> voo -> impacto)
            const tPos =
              spec.renderMode === 'beam'
                ? frameIdx === 0
                  ? 0.15
                  : frameIdx === 1
                  ? Math.min(0.85, Math.max(0.2, proj.progress))
                  : 1
                : frameIdx === 2
                ? 1
                : Math.min(0.92, proj.progress * 1.15);

            const px =
              ox + (proj.fromX + (proj.toX - proj.fromX) * tPos + 0.5) * ts;
            const py =
              oy + (proj.fromY + (proj.toY - proj.fromY) * tPos + 0.5) * ts;

            const isSupremeBeam =
              spec.id === 'icy_zero_absoluto' ||
              spec.id === 'stormy_furia_tempestade';
            const baseSpan =
              frameIdx === 2
                ? ts * (isSupremeBeam ? 2.45 : 1.55)
                : ts * (isSupremeBeam ? 1.85 : 1.25);
            const drawW = aspect >= 1 ? baseSpan : baseSpan * aspect;
            const drawH = aspect >= 1 ? baseSpan / aspect : baseSpan;

            drawMagicBloomHalo(
              ctx,
              px,
              py,
              Math.max(drawW, drawH) * 0.65,
              spec.color,
              spec.glowColor,
              frameIdx === 2 ? 0.52 : 0.36
            );

            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.translate(px, py);
            if (spec.renderMode === 'beam' && frameIdx === 1) {
              const angle = Math.atan2(proj.toY - proj.fromY, proj.toX - proj.fromX);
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

        const px =
          ox +
          (proj.fromX + (proj.toX - proj.fromX) * proj.progress + 0.5) * ts;
        const py =
          oy +
          (proj.fromY + (proj.toY - proj.fromY) * proj.progress + 0.5) * ts;

        const frameIdx = Math.floor(proj.progress * spec.fps * 0.45) % spec.frames;
        const sx = frameIdx * (spec.frameWidth + spec.spacing);

        drawMagicBloomHalo(ctx, px, py, 34, spec.color, spec.glowColor, 0.38);

        ctx.save();
        ctx.translate(px, py);
        const angle = Math.atan2(proj.toY - proj.fromY, proj.toX - proj.fromX);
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
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 6B. Poeira estelar dourada e faíscas roxas flutuando continuamente pelo cenário
      renderAmbientFloatingParticles(ctx, state.map.id, now, Boolean(bgImg));

      // 7. Popups Flutuantes (Dano, Cura, +10 MP)
      for (const pop of state.popups) {
        const progress = pop.elapsed / pop.duration;
        const px = ox + (pop.x + 0.5) * ts;
        const popupBaseOffset = isExploration ? 95 : 14;
        const py = oy + pop.y * ts - popupBaseOffset - progress * 34;
        const alpha = progress > 0.7 ? (1 - progress) / 0.3 : 1;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font =
          pop.kind === 'crit'
            ? '800 18px "Cinzel", serif'
            : '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#070918';
        ctx.strokeText(pop.text, px, py);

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
        ctx.fillText(pop.text, px, py);
        ctx.restore();
      }

      ctx.restore();

      // 8. Acabamento cinematográfico 2.5D pré-cacheado em espaço de tela (vinheta suave + haze atmosférico)
      renderCinematicScreenOverlay(ctx, state.map.id, WORLD_WIDTH, WORLD_HEIGHT);

      rafId = requestAnimationFrame(drawFrame);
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
    const mapSlot = MAP_ASSETS[state.map.id] ?? MAP_ASSETS.salao_dourado;
    const gx = Math.floor((worldPt.x - mapSlot.gridOffsetX) / mapSlot.tileSize);
    const gy = Math.floor((worldPt.y - mapSlot.gridOffsetY) / mapSlot.tileSize);

    if (gx < 0 || gy < 0 || gx >= state.map.cols || gy >= state.map.rows) {
      return null;
    }
    return { x: gx, y: gy };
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
