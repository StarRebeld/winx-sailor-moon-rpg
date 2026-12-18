import React, { useEffect, useRef } from 'react';
import {
  CHARACTER_ASSETS,
  MAP_ASSETS,
  PROJECTILE_ASSETS,
} from '../config/assetRegistry';
import {
  GALAXY_SPHERE_TILE,
  MAGIC_ORB_TILE,
} from '../game/scenarios';
import { isPassableTerrain } from '../game/tacticalLogic';
import type {
  ActiveProjectile,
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
  resolveCharacterFrame,
} from './spriteProcessor';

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
  particleBurstSignal: { id: number; x: number; y: number; color: string; count: number } | null;
}

interface TacticalBattleCanvasProps {
  renderStateRef: React.MutableRefObject<CanvasRenderState>;
  onTileClick: (tile: GridPoint) => void;
  onTileHover: (tile: GridPoint | null) => void;
}

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 720;
const MAX_PARTICLES = 160;

export const TacticalBattleCanvas: React.FC<TacticalBattleCanvasProps> = ({
  renderStateRef,
  onTileClick,
  onTileHover,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onTileClickRef = useRef(onTileClick);
  const onTileHoverRef = useRef(onTileHover);
  onTileClickRef.current = onTileClick;
  onTileHoverRef.current = onTileHover;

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
    const bgCacheCanvas = document.createElement('canvas');
    bgCacheCanvas.width = WORLD_WIDTH;
    bgCacheCanvas.height = WORLD_HEIGHT;
    const bgCacheCtx = bgCacheCanvas.getContext('2d')!;
    let cachedBgKey = '';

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
      if (rawDt < 0.028) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const state = renderStateRef.current;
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

      // Câmera suave com amortecimento exponencial e travamento nas bordas do mapa 16:9
      const targetZoom = state.cameraZoomEnabled ? state.cameraTarget.zoom : 1;
      const halfViewW = WORLD_WIDTH / 2 / targetZoom;
      const halfViewH = WORLD_HEIGHT / 2 / targetZoom;
      const rawTargetX = state.cameraZoomEnabled ? state.cameraTarget.x : WORLD_WIDTH / 2;
      const rawTargetY = state.cameraZoomEnabled ? state.cameraTarget.y : WORLD_HEIGHT / 2;

      const targetX = Math.max(halfViewW, Math.min(WORLD_WIDTH - halfViewW, rawTargetX));
      const targetY = Math.max(halfViewH, Math.min(WORLD_HEIGHT - halfViewH, rawTargetY));

      const damp = 1 - Math.exp(-7.5 * dt);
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

      // Limpa canvas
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
        bgCacheCtx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        if (bgImg) {
          bgCacheCtx.save();
          bgCacheCtx.imageSmoothingEnabled = false;
          bgCacheCtx.drawImage(bgImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
          bgCacheCtx.restore();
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
      ctx.drawImage(bgCacheCanvas, 0, 0);

      // 2. Grade tática alinhada exclusivamente sobre as áreas caminháveis do cenário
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

          if (terrain === 'star_rune') {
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

      // 2B. Objeto central da Cena 1 (Esfera Galáxia) ou Cena 2 (Orbe Mágico)
      if (state.map.id === 'salao_dourado') {
        const isChaos = state.prologueVisuals.sphereMode === 'elevated_chaos';
        const gx = ox + (GALAXY_SPHERE_TILE.x + 0.5) * ts;
        const baseGy = oy + (GALAXY_SPHERE_TILE.y + 0.5) * ts;
        const gy = isChaos
          ? baseGy - 28 + Math.sin(now * 0.016) * 4
          : baseGy;
        const pulse = 0.5 + 0.5 * Math.sin(now * (isChaos ? 0.018 : 0.0045));

        const sphereGlow = ctx.createRadialGradient(
          gx,
          gy,
          3,
          gx,
          gy,
          (isChaos ? 44 : 26) + pulse * 10
        );
        sphereGlow.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
        sphereGlow.addColorStop(
          0.35,
          isChaos ? 'rgba(232, 121, 249, 0.85)' : 'rgba(250, 204, 21, 0.72)'
        );
        sphereGlow.addColorStop(
          0.75,
          isChaos ? 'rgba(244, 63, 94, 0.42)' : 'rgba(245, 158, 11, 0.28)'
        );
        sphereGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = sphereGlow;
        ctx.beginPath();
        ctx.arc(gx, gy, (isChaos ? 46 : 28) + pulse * 10, 0, Math.PI * 2);
        ctx.fill();

        // Onda de choque caótica quando elevada no Trigger 4
        if (isChaos) {
          const ringR = 18 + ((now * 0.06) % 44);
          ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - ringR / 62)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(gx, gy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Anel orbital giratório (muito mais rápido em modo caos)
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(now * (isChaos ? 0.015 : 0.0014));
        ctx.strokeStyle = isChaos ? '#F0ABFC' : 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = isChaos ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, isChaos ? 24 : 18, isChaos ? 10 : 8, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        if (isChaos) {
          ctx.rotate(1.1);
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 8, -0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Núcleo dourado da Esfera Galáxia
        ctx.fillStyle = isChaos ? '#FFFBEB' : '#FEF08A';
        ctx.beginPath();
        ctx.arc(gx, gy, (isChaos ? 12 : 9) + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const hoveringSphere =
          state.hoveredTile?.x === GALAXY_SPHERE_TILE.x &&
          state.hoveredTile?.y === GALAXY_SPHERE_TILE.y;
        if (hoveringSphere || state.isPrologue) {
          ctx.font = '700 10px "Cinzel", serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#070918';
          ctx.strokeText('Esfera Galáxia', gx, gy - 22);
          ctx.fillStyle = '#FEF08A';
          ctx.fillText('Esfera Galáxia', gx, gy - 22);
        }
      } else if (state.map.id === 'castelo_beryl') {
        const hasOfficialBg = Boolean(bgImg);
        const mx = ox + (MAGIC_ORB_TILE.x + 0.5) * ts;
        const my = hasOfficialBg
          ? oy + 1.2 * ts
          : oy + (MAGIC_ORB_TILE.y + 0.5) * ts;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);

        if (!hasOfficialBg) {
          // Pedestal sombrio apenas para fallback sem arte oficial
          ctx.fillStyle = '#311052';
          ctx.fillRect(mx - 14, my + 4, 28, 12);
          ctx.strokeStyle = '#A855F7';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(mx - 14, my + 4, 28, 12);
        }

        const orbGlow = ctx.createRadialGradient(
          mx,
          my,
          4,
          mx,
          my,
          (hasOfficialBg ? 52 : 30) + pulse * 10
        );
        orbGlow.addColorStop(
          0,
          hasOfficialBg ? 'rgba(233, 213, 255, 0.38)' : 'rgba(216, 180, 254, 0.95)'
        );
        orbGlow.addColorStop(
          0.45,
          hasOfficialBg ? 'rgba(168, 85, 247, 0.28)' : 'rgba(168, 85, 247, 0.65)'
        );
        orbGlow.addColorStop(0.8, 'rgba(52, 211, 153, 0.2)');
        orbGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(mx, my, (hasOfficialBg ? 52 : 30) + pulse * 10, 0, Math.PI * 2);
        ctx.fill();

        if (!hasOfficialBg) {
          ctx.fillStyle = '#A855F7';
          ctx.beginPath();
          ctx.arc(mx, my - 4, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E9D5FF';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Imagens de portais abertos e dimensões dentro/ao redor do grande Orbe Cósmico (Trigger 7+)
        if (state.prologueVisuals.orbVisionsActive) {
          const visions = [
            { dx: -44, dy: -6, c1: '#38BDF8', c2: '#FEF08A' },
            { dx: 0, dy: -16, c1: '#E879F9', c2: '#FDE047' },
            { dx: 44, dy: -6, c1: '#34D399', c2: '#C084FC' },
          ];
          visions.forEach((v, idx) => {
            const vx = mx + v.dx;
            const vy = my + v.dy + Math.sin(now * 0.004 + idx) * 3;
            ctx.save();
            ctx.fillStyle = 'rgba(15, 10, 35, 0.86)';
            ctx.beginPath();
            ctx.ellipse(vx, vy, 13, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = v.c1;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = v.c2;
            ctx.beginPath();
            ctx.ellipse(vx, vy, 6, 9, now * 0.003 + idx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        }
      }

      // 2C. Portais Dimensionais (Escuro nos Triggers 1, 5, 6 | Brilhante da Oportunidade nos Triggers 8, 9)
      if (state.prologueVisuals.portalTile) {
        const pt = state.prologueVisuals.portalTile;
        const px = ox + (pt.x + 0.5) * ts;
        const py = oy + (pt.y + 0.5) * ts;
        const isOpportunity = state.prologueVisuals.portalStyle === 'opportunity';
        const pPulse = 0.5 + 0.5 * Math.sin(now * 0.007);

        ctx.save();
        const outerR = (isOpportunity ? 38 : 30) + pPulse * 6;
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
        }
      };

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

      // Cursor da casa selecionada / hover (apenas em combate)
      if (!state.isPrologue && state.hoveredTile) {
        const hx = ox + state.hoveredTile.x * ts;
        const hy = oy + state.hoveredTile.y * ts;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(hx + 2, hy + 2, ts - 4, ts - 4);
      }

      // 4. Ordenar unidades por Y para profundidade top-down limpa
      const sortedUnits = [...state.units].sort((a, b) => a.renderY - b.renderY);

      for (const unit of sortedUnits) {
        if (unit.hp <= 0 && unit.animState !== 'defeat') continue;

        const ux = ox + (unit.renderX + 0.5) * ts;
        const uy = oy + (unit.renderY + 0.5) * ts;
        const isSelected = unit.id === state.selectedUnitId;

        // Sombra no chão
        ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
        ctx.beginPath();
        ctx.ellipse(ux, uy + 20, 18, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Anel de seleção ou indicação de unidade pronta (oculto durante cenas do Prólogo)
        if (!state.isPrologue) {
          if (isSelected) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(ux, uy + 18, 23, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (unit.faction === 'ally' && !unit.hasActed) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(ux, uy + 18, 20, 8, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Recorte limpo do Sprite Sheet (sem sangrar quadros vizinhos e ancorado pelos pés)
        const assetSlot =
          CHARACTER_ASSETS[unit.templateId] ?? CHARACTER_ASSETS.galaxia;
        const processedBundle = assetSlot.spriteBundle
          ? getProcessedCharacterAssets(unit.templateId, assetSlot.spriteBundle)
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
          const drawW = 80;
          const drawH = 75;
          const scaleX = drawW / processedBundle.frameWidth;
          const scaleY = drawH / processedBundle.frameHeight;

          // Ancora exatamente no centro inferior (pés da personagem sobre a sombra do tile)
          ctx.translate(ux, uy + 20);
          if (resolved.flipX) {
            ctx.scale(-1, 1);
          }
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

        // Barra de HP (oculta durante cenas do Prólogo)
        if (!state.isPrologue) {
          if (unit.hp > 0) {
            const barW = 42;
            const barH = 5;
            const bx = ux - barW / 2;
            const by = processedBundle ? uy - 42 : uy - 34;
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

      // 7. Popups Flutuantes (Dano, Cura, +10 MP)
      for (const pop of state.popups) {
        const progress = pop.elapsed / pop.duration;
        const px = ox + (pop.x + 0.5) * ts;
        const py = oy + pop.y * ts - 14 - progress * 34;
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
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [renderStateRef]);

  const screenToTile = (clientX: number, clientY: number): GridPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    // Coordenadas lógicas 1280x720 no viewport
    const vx = ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const vy = ((clientY - rect.top) / rect.height) * WORLD_HEIGHT;

    // Inverte transformação da câmera atual
    const cam = camRef.current;
    const wx = (vx - WORLD_WIDTH / 2) / cam.zoom + cam.x;
    const wy = (vy - WORLD_HEIGHT / 2) / cam.zoom + cam.y;

    const state = renderStateRef.current;
    const mapSlot = MAP_ASSETS[state.map.id] ?? MAP_ASSETS.salao_dourado;
    const gx = Math.floor((wx - mapSlot.gridOffsetX) / mapSlot.tileSize);
    const gy = Math.floor((wy - mapSlot.gridOffsetY) / mapSlot.tileSize);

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
        const tile = screenToTile(e.clientX, e.clientY);
        if (tile) onTileClickRef.current(tile);
      }}
      className="w-full h-full block cursor-pointer touch-manipulation pixelated"
    />
  );
};
