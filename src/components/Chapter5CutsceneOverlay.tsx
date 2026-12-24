import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import {
  CH4_SCENE1_ASSETS,
  CHAPTER5_ASSETS,
  CHARACTER_ASSETS,
  EXPLORE_4X4_GREEN_ASSETS,
  EXPLORE_4X4_SPECIALISTS_ASSETS,
  MAGIX_MONSTERS_ASSETS,
  OVERWORLD_MAP_ASSETS,
} from '../config/assetRegistry';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedGreenScreenCustomRectFrames,
  getProcessedGreenScreenGridFrames,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  CHAPTER5_SPRITE_RECTS,
  CHAPTER5_TITLE,
  type Chapter5DialogueLine,
} from '../game/chapter5';
import { CROWN_BASEMENT_ASSETS, getExplore4x4FrameIndex } from '../game/crownBasement';
import { synthAudio } from '../audio/synthAudio';
import { PortraitAvatar } from './PortraitAvatar';
import { FullscreenToggleButton } from './FullscreenToggleButton';

export interface Chapter5CutsceneOverlayProps {
  act: 'act1' | 'act2' | 'act4';
  script: readonly Chapter5DialogueLine[];
  dialogIdx: number;
  onPrev: () => void;
  onNext: () => void;
  onSkipOrFinish: () => void;
}

const STAGE_W = 1280;
const STAGE_H = 720;
const HUMANOID_TARGET_H = 172;
const FLOOR_Y = 472;

/**
 * Computes normalized draw dimensions so every character sprite maintains
 * the exact same visual standing height on stage regardless of source sheet size.
 */
function computeNormalizedSize(
  frame: HTMLCanvasElement,
  targetH: number
): { dw: number; dh: number } {
  const safeH = Math.max(1, frame.height);
  const aspect = Math.max(0.25, frame.width / safeH);
  return { dw: Math.round(targetH * aspect), dh: targetH };
}

function drawNormalizedSprite(
  ctx: CanvasRenderingContext2D,
  frame: HTMLCanvasElement | null | undefined,
  x: number,
  y: number,
  targetH: number,
  options?: {
    flipX?: boolean;
    alpha?: number;
    glowColor?: string;
    bobY?: number;
    shakeX?: number;
    label?: string;
    labelColor?: string;
  }
): void {
  if (!frame) return;
  const flipX = Boolean(options?.flipX);
  const alpha = options?.alpha ?? 1;
  const bobY = options?.bobY ?? 0;
  const shakeX = options?.shakeX ?? 0;
  const { dw, dh } = computeNormalizedSize(frame, targetH);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Grounded contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.56)';
  ctx.beginPath();
  ctx.ellipse(x + shakeX, y + 4, Math.max(22, targetH * 0.24), Math.max(7, targetH * 0.065), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x + shakeX, y + bobY);
  if (flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  if (options?.glowColor) {
    ctx.shadowColor = options.glowColor;
    ctx.shadowBlur = 18;
  }
  ctx.drawImage(frame, -dw / 2, -dh, dw, dh);
  ctx.restore();

  if (options?.label && alpha > 0.2) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(options.label).width + 16;
    const ly = y + bobY - dh - 16;
    ctx.fillStyle = 'rgba(8, 12, 32, 0.88)';
    ctx.strokeStyle = options.labelColor ?? '#E5C97B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + shakeX - tw / 2, ly - 10, tw, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = options.labelColor ?? '#FDE68A';
    ctx.fillText(options.label, x + shakeX, ly);
    ctx.restore();
  }
}

function drawSolariaRingEffect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  intensity = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, intensity));

  // Soft outer solar halo
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 118);
  halo.addColorStop(0, 'rgba(255, 251, 205, 0.92)');
  halo.addColorStop(0.35, 'rgba(250, 204, 21, 0.55)');
  halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();

  // Rotating sun rays
  ctx.save();
  ctx.rotate(t * 0.8);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.5)';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(78 + Math.sin(t * 4 + i) * 14, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Ring band + gem
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#FDE047';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, 22 + Math.sin(t * 4) * 2.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(8, -22);
  ctx.lineTo(0, -12);
  ctx.lineTo(-8, -22);
  ctx.closePath();
  ctx.fill();

  // Sparkle motes
  for (let i = 0; i < 10; i++) {
    const ang = t * 1.4 + (i * Math.PI * 2) / 10;
    const rad = 46 + ((i * 17 + t * 24) % 44);
    const sx = Math.cos(ang) * rad;
    const sy = Math.sin(ang) * rad * 0.72;
    ctx.fillStyle = i % 2 === 0 ? '#FEF9C3' : '#FDE047';
    ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
  }
  ctx.restore();
}

function drawDarkSeedCore(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  cracking: boolean
): void {
  const pulse = 1 + Math.sin(t * 7.5) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * pulse);
  grad.addColorStop(0, '#FDF4FF');
  grad.addColorStop(0.32, '#E879F9');
  grad.addColorStop(0.65, 'rgba(126, 34, 206, 0.72)');
  grad.addColorStop(1, 'rgba(126, 34, 206, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
  ctx.fill();

  if (cracking) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#F0ABFC';
    ctx.shadowBlur = 12;
    const spread = 16 + Math.sin(t * 14) * 5;
    ctx.beginPath();
    ctx.moveTo(-spread, -spread * 0.6);
    ctx.lineTo(-4, -2);
    ctx.lineTo(3, 5);
    ctx.lineTo(spread, spread * 0.7);
    ctx.moveTo(-6, spread * 0.8);
    ctx.lineTo(-1, 2);
    ctx.lineTo(spread * 0.75, -spread * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrimsonRoseProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  t: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Glowing crimson trail behind rose
  const trail = ctx.createLinearGradient(-150, 0, 12, 0);
  trail.addColorStop(0, 'rgba(244, 63, 94, 0)');
  trail.addColorStop(0.6, 'rgba(244, 63, 94, 0.55)');
  trail.addColorStop(1, 'rgba(255, 228, 230, 0.95)');
  ctx.strokeStyle = trail;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();

  // Stem
  ctx.strokeStyle = '#16A34A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(6, 0);
  ctx.stroke();

  // Rose petals head
  ctx.save();
  ctx.translate(10, 0);
  ctx.rotate(Math.sin(t * 16) * 0.2);
  ctx.fillStyle = '#E11D48';
  ctx.shadowColor = '#FB7185';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDA4AF';
  ctx.beginPath();
  ctx.arc(-3, -3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#881337';
  ctx.beginPath();
  ctx.arc(3, 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawRainbowCrystalHooks(ctx: CanvasRenderingContext2D, t: number): void {
  const colors = ['#F43F5E', '#FB923C', '#FACC15', '#4ADE80', '#38BDF8', '#818CF8', '#E879F9'];
  for (let i = 0; i < 7; i++) {
    const cx = 330 + i * 103;
    const cy = 178 + Math.sin(t * 2.4 + i * 0.9) * 14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = colors[i];
    ctx.shadowBlur = 18;
    ctx.fillStyle = colors[i];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export const Chapter5CutsceneOverlay: React.FC<Chapter5CutsceneOverlayProps> = ({
  act,
  script,
  dialogIdx,
  onPrev,
  onNext,
  onSkipOrFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgsRef = useRef<Record<string, HTMLImageElement>>({});
  const lineStartedAtRef = useRef<number>(performance.now());
  const [assetTick, setAssetTick] = useState(0);
  const [fastForward, setFastForward] = useState(false);

  const line = script[Math.min(dialogIdx, script.length - 1)];
  const isLast = dialogIdx >= script.length - 1;

  // Reset per-line motion clock whenever dialogue line or act changes
  useEffect(() => {
    lineStartedAtRef.current = performance.now();
  }, [act, dialogIdx]);

  // Auto-advance when 2× fast-forward is enabled
  useEffect(() => {
    if (!fastForward) return;
    const delayMs = isLast ? 900 : 1050;
    const timer = window.setTimeout(() => {
      if (isLast) {
        setFastForward(false);
        onSkipOrFinish();
      } else {
        onNext();
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [fastForward, isLast, dialogIdx, onNext, onSkipOrFinish]);

  // Preload backgrounds & ensure all Chapter 5 sprites are cached
  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
    const bgs: Array<[string, string]> = [
      ['salao', OVERWORLD_MAP_ASSETS.bg_salao_alfea],
      ['fonte', OVERWORLD_MAP_ASSETS.bg_fonte_rubra],
      ['patio', OVERWORLD_MAP_ASSETS.bg_patio_alfea],
    ];
    for (const [key, url] of bgs) {
      if (!bgImgsRef.current[key]) {
        const img = new Image();
        img.src = url;
        img.onload = () => setAssetTick((t) => t + 1);
        bgImgsRef.current[key] = img;
      }
    }

    getProcessedGreenScreenCustomRectFrames('chapter5_sheet', CHAPTER5_ASSETS.sheetUrl, CHAPTER5_SPRITE_RECTS, true);
    getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
    getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true);
    getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);
    getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
    getProcessedGreenScreenGridFrames('explore_4x4_bloom', EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_brandon', EXPLORE_4X4_SPECIALISTS_ASSETS.brandonUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_sky', EXPLORE_4X4_SPECIALISTS_ASSETS.skyUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_timmy', EXPLORE_4X4_SPECIALISTS_ASSETS.timmyUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_riven', EXPLORE_4X4_SPECIALISTS_ASSETS.rivenUrl, 4, 4);
    for (const tid of ['sailor_moon', 'stella_winx']) {
      const slot = CHARACTER_ASSETS[tid];
      if (slot?.spriteBundle) getProcessedCharacterAssets(tid, slot.spriteBundle);
    }

    return unsub;
  }, []);

  useEffect(() => {
    let rafId = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const t = now * 0.001;
      const elapsed = Math.max(0, (now - lineStartedAtRef.current) * 0.001);

      // 1. Background image matching the exact Act & beat
      const bgKey =
        act === 'act1'
          ? dialogIdx >= 2
            ? 'fonte'
            : 'salao'
          : 'patio';
      const bgImg = bgImgsRef.current[bgKey];
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bgImg, 0, 0, STAGE_W, STAGE_H);
      } else {
        ctx.fillStyle = '#090D24';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 2. Atmosphere / night constellation overlay
      if (act === 'act2' || act === 'act4') {
        const isAct4Clear = act === 'act4' && dialogIdx >= 2;
        const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
        grad.addColorStop(
          0,
          isAct4Clear ? 'rgba(25, 22, 72, 0.56)' : 'rgba(30, 10, 62, 0.72)'
        );
        grad.addColorStop(0.55, isAct4Clear ? 'rgba(15, 23, 58, 0.34)' : 'rgba(59, 7, 100, 0.42)');
        grad.addColorStop(1, 'rgba(5, 8, 22, 0.85)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);

        // Purple constellations in sky
        ctx.save();
        ctx.strokeStyle = isAct4Clear ? 'rgba(196, 181, 253, 0.42)' : 'rgba(216, 180, 254, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const pts: Array<[number, number]> = [
          [180, 105], [320, 65], [475, 138], [620, 74], [790, 126], [960, 62], [1110, 118],
        ];
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.moveTo(pts[2][0], pts[2][1]);
        ctx.lineTo(640, 235);
        ctx.lineTo(pts[4][0], pts[4][1]);
        ctx.stroke();
        for (let i = 0; i < pts.length; i++) {
          const r = 3.5 + Math.sin(t * 3 + i) * 1.6;
          ctx.fillStyle = i % 2 === 0 ? '#F5D0FE' : '#FFFFFF';
          ctx.beginPath();
          ctx.arc(pts[i][0], pts[i][1], r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Warm royal sunlight wash in Act 1
        const wash = ctx.createLinearGradient(0, 0, 0, STAGE_H);
        wash.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
        wash.addColorStop(0.7, 'rgba(15, 23, 42, 0.12)');
        wash.addColorStop(1, 'rgba(5, 8, 22, 0.72)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 3. Load cached sprite frames
      const cb1 = getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
      const chapter5Frames = getProcessedGreenScreenCustomRectFrames('chapter5_sheet', CHAPTER5_ASSETS.sheetUrl, CHAPTER5_SPRITE_RECTS, true);
      const monsterFrames = getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true);
      const specterFrames = getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);
      const bloomWinxFrames = getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
      const bloomCivil = getProcessedGreenScreenGridFrames('explore_4x4_bloom', EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, 4, 4);
      const skyFrames = getProcessedGreenScreenGridFrames('explore_4x4_sky', EXPLORE_4X4_SPECIALISTS_ASSETS.skyUrl, 4, 4);
      const brandonFrames = getProcessedGreenScreenGridFrames('explore_4x4_brandon', EXPLORE_4X4_SPECIALISTS_ASSETS.brandonUrl, 4, 4);
      const timmyFrames = getProcessedGreenScreenGridFrames('explore_4x4_timmy', EXPLORE_4X4_SPECIALISTS_ASSETS.timmyUrl, 4, 4);
      const rivenFrames = getProcessedGreenScreenGridFrames('explore_4x4_riven', EXPLORE_4X4_SPECIALISTS_ASSETS.rivenUrl, 4, 4);

      const smSlot = CHARACTER_ASSETS.sailor_moon;
      const smProc = smSlot?.spriteBundle ? getProcessedCharacterAssets('sailor_moon', smSlot.spriteBundle) : null;
      const stSlot = CHARACTER_ASSETS.stella_winx;
      const stProc = stSlot?.spriteBundle ? getProcessedCharacterAssets('stella_winx', stSlot.spriteBundle) : null;

      const stellaCivilFrame = cb1?.[3 * 4 + 0];
      const stellaWinxFrame = stProc
        ? resolveCharacterFrame(stProc, line.effect === 'ring_glow' ? 'cast' : 'idle', 'right', t).canvas
        : stellaCivilFrame;
      const sailorMoonFrame = smProc
        ? resolveCharacterFrame(smProc, 'idle', 'right', t).canvas
        : null;
      const bloomCivilFrame = bloomCivil?.[getExplore4x4FrameIndex('right', 0)];
      const bloomWinxFrame = bloomWinxFrames?.[Math.floor(t * 2.5) % 2];

      const idleBob = Math.sin(t * 2.8) * 3;

      // ===== ACT 1: Preparação em Alfea / Fonte Rubra =====
      if (act === 'act1') {
        if (dialogIdx < 2) {
          // Stella displaying the Anel de Solária (smooth glow shift between Civil and Magic Winx!)
          const useWinx = dialogIdx === 0 && line.effect === 'ring_glow';
          if (useWinx) {
            drawSolariaRingEffect(ctx, 640, FLOOR_Y - 196, t, 1);
          }
          drawNormalizedSprite(ctx, sailorMoonFrame, 370, FLOOR_Y, HUMANOID_TARGET_H, {
            bobY: idleBob,
            glowColor: '#F472B655',
            label: 'Sailor Moon',
            labelColor: '#FBCFE8',
          });
          drawNormalizedSprite(ctx, bloomCivilFrame, 505, FLOOR_Y, HUMANOID_TARGET_H, {
            bobY: Math.sin(t * 2.8 + 1) * 3,
            glowColor: '#38BDF855',
            label: 'Bloom',
            labelColor: '#BAE6FD',
          });
          drawNormalizedSprite(ctx, useWinx ? stellaWinxFrame : stellaCivilFrame, 640, FLOOR_Y, HUMANOID_TARGET_H, {
            bobY: idleBob * 0.7,
            glowColor: '#FACC15AA',
            label: useWinx ? 'Stella · Anel de Solária' : 'Stella',
            labelColor: '#FDE047',
          });
          // Specialist silhouettes waiting at Red Fountain portal on right
          const specReady = [
            { frames: skyFrames, x: 845, name: 'Sky', color: '#7DD3FC' },
            { frames: brandonFrames, x: 960, name: 'Brandon', color: '#6EE7B7' },
          ];
          for (const s of specReady) {
            drawNormalizedSprite(ctx, s.frames?.[getExplore4x4FrameIndex('left', 0)], s.x, FLOOR_Y, HUMANOID_TARGET_H, {
              alpha: 0.9,
              bobY: Math.sin(t * 2.6 + s.x) * 2.5,
              label: s.name,
              labelColor: s.color,
            });
          }
        } else {
          // Red Fountain Courtyard: Stella + Sailor Moon + Bloom facing all 4 Specialists
          drawNormalizedSprite(ctx, sailorMoonFrame, 220, FLOOR_Y, HUMANOID_TARGET_H, {
            bobY: idleBob,
            label: 'Sailor Moon',
            labelColor: '#FBCFE8',
          });
          drawNormalizedSprite(ctx, bloomCivilFrame, 355, FLOOR_Y, HUMANOID_TARGET_H, {
            bobY: Math.sin(t * 2.8 + 1) * 3,
            label: 'Bloom',
            labelColor: '#BAE6FD',
          });
          drawNormalizedSprite(ctx, stellaWinxFrame, 490, FLOOR_Y, HUMANOID_TARGET_H, {
            bobY: idleBob,
            glowColor: '#FACC1588',
            label: 'Stella',
            labelColor: '#FDE047',
          });
          const specs = [
            { frames: skyFrames, x: 750, name: 'Sky', color: '#7DD3FC' },
            { frames: brandonFrames, x: 880, name: 'Brandon', color: '#6EE7B7' },
            { frames: timmyFrames, x: 1005, name: 'Timmy', color: '#93C5FD' },
            { frames: rivenFrames, x: 1125, name: 'Riven', color: '#F0ABFC' },
          ];
          for (const sp of specs) {
            const step = elapsed < 0.7 ? 1 + Math.floor(t * 8) : 0;
            const slideIn = elapsed < 0.7 ? (1 - elapsed / 0.7) * 55 : 0;
            drawNormalizedSprite(ctx, sp.frames?.[getExplore4x4FrameIndex('left', step)], sp.x + slideIn, FLOOR_Y, HUMANOID_TARGET_H, {
              bobY: Math.sin(t * 2.6 + sp.x) * 2.5,
              glowColor: `${sp.color}66`,
              label: sp.name,
              labelColor: sp.color,
            });
          }
        }
      }

      // ===== ACT 2: Emboscada de Nephrite & Chegada do Tuxedo Mask =====
      if (act === 'act2') {
        // Swirling purple mist on enemy side
        const mistAlpha = Math.min(0.65, 0.25 + dialogIdx * 0.12);
        for (let i = 0; i < 6; i++) {
          const mx = 820 + Math.sin(t * 0.9 + i * 1.4) * 180;
          const my = FLOOR_Y - 35 + Math.cos(t * 1.1 + i) * 32;
          const mGrad = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
          mGrad.addColorStop(0, `rgba(168, 85, 247, ${mistAlpha})`);
          mGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.arc(mx, my, 120, 0, Math.PI * 2);
          ctx.fill();
        }

        // Heroines on left side (Stella defending the Ring!)
        drawNormalizedSprite(ctx, sailorMoonFrame, 195, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: idleBob,
          label: 'Sailor Moon',
          labelColor: '#FBCFE8',
        });
        drawNormalizedSprite(ctx, bloomWinxFrame, 325, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: Math.sin(t * 3 + 0.8) * 3,
          glowColor: '#38BDF866',
          label: 'Bloom',
          labelColor: '#BAE6FD',
        });
        drawNormalizedSprite(ctx, stellaWinxFrame, 455, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: idleBob,
          glowColor: '#FACC1588',
          label: 'Stella',
          labelColor: '#FDE047',
        });

        // Nephrite + Troll + 2 Dark Specters on right
        if (dialogIdx >= 0) {
          const arriveP = dialogIdx === 0 ? Math.min(1, elapsed / 1.1) : 1;
          const nephPose =
            line.effect === 'rose_block'
              ? chapter5Frames?.[3]
              : line.effect === 'nephrite_appear'
              ? chapter5Frames?.[elapsed < 0.7 ? 1 : 2]
              : chapter5Frames?.[0];
          const lungeX = line.effect === 'nephrite_appear' ? -Math.min(55, elapsed * 45) : 0;
          const knockX = line.effect === 'rose_block' && elapsed > 0.38 ? Math.min(28, (elapsed - 0.38) * 65) : 0;
          const nephX = 875 + (1 - arriveP) * 140 + lungeX + knockX;

          // 2 Dark Specters
          drawNormalizedSprite(ctx, specterFrames?.[Math.floor(t * 2.5) % 2], 1030, FLOOR_Y - 125, 118, {
            alpha: arriveP * 0.92,
            bobY: Math.sin(t * 3.8) * 10,
            glowColor: '#A855F788',
            label: 'Espectro',
            labelColor: '#E9D5FF',
          });
          drawNormalizedSprite(ctx, specterFrames?.[(Math.floor(t * 2.5) + 1) % 2], 1160, FLOOR_Y - 65, 118, {
            alpha: arriveP * 0.92,
            bobY: Math.cos(t * 3.6) * 10,
            glowColor: '#A855F788',
          });

          // 1 Swamp Troll
          drawNormalizedSprite(ctx, monsterFrames?.[Math.floor(t * 2.2) % 2], 1045, FLOOR_Y, 174, {
            alpha: arriveP,
            flipX: true,
            bobY: Math.sin(t * 2.4) * 2,
            label: 'Troll do Pântano',
            labelColor: '#86EFAC',
          });

          // Nephrite (Second Heavenly King with pulsing Dark Seed on chest!)
          drawNormalizedSprite(ctx, nephPose, nephX, FLOOR_Y, HUMANOID_TARGET_H, {
            alpha: arriveP,
            flipX: true,
            bobY: idleBob * 0.6,
            glowColor: '#C084FC99',
            label: 'Nephrite',
            labelColor: '#E9D5FF',
          });
          if (arriveP > 0.4) {
            drawDarkSeedCore(ctx, nephX - 4, FLOOR_Y - 102 + idleBob * 0.6, t, false);
          }

          // Dark star beam + Tuxedo Mask Crimson Rose interception!
          if (line.effect === 'rose_block' || dialogIdx >= 3) {
            const tmProgress = dialogIdx === 3 ? Math.min(1, elapsed / 0.48) : 1;
            const tmX = 585 - (1 - tmProgress) * 190;
            const tmY = FLOOR_Y - (1 - tmProgress) * 140;
            const tmFrame =
              line.effect === 'rose_block'
                ? chapter5Frames?.[elapsed < 0.3 ? 5 : 6]
                : chapter5Frames?.[4];

            drawNormalizedSprite(ctx, tmFrame, tmX, tmY, HUMANOID_TARGET_H, {
              glowColor: '#FB718599',
              bobY: idleBob * 0.8,
              label: 'Tuxedo Mask',
              labelColor: '#FECDD3',
            });

            if (line.effect === 'rose_block') {
              const roseP = Math.min(1, elapsed / 0.42);
              const beamEndX = 720;
              // Nephrite dark beam stopped midway
              ctx.save();
              ctx.strokeStyle = '#C084FC';
              ctx.lineWidth = 10;
              ctx.shadowColor = '#A855F7';
              ctx.shadowBlur = 22;
              ctx.beginPath();
              ctx.moveTo(nephX - 24, FLOOR_Y - 102);
              ctx.lineTo(beamEndX, FLOOR_Y - 102);
              ctx.stroke();
              ctx.restore();

              // Crimson Rose flying from Tuxedo Mask to clash point
              const rx = tmX + 42 + (beamEndX - (tmX + 42)) * roseP;
              const ry = FLOOR_Y - 102 - Math.sin(roseP * Math.PI) * 18;
              drawCrimsonRoseProjectile(ctx, rx, ry, 0, t);

              // Clash shockwave burst
              if (roseP >= 0.88) {
                const shock = Math.min(1, (elapsed - 0.35) / 0.45);
                ctx.save();
                ctx.strokeStyle = `rgba(255, 228, 230, ${Math.max(0, 1 - shock)})`;
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(beamEndX, FLOOR_Y - 102, 24 + shock * 86, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = `rgba(251, 113, 133, ${Math.max(0, 0.75 - shock * 0.75)})`;
                ctx.beginPath();
                ctx.arc(beamEndX, FLOOR_Y - 102, 28 + shock * 32, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }
          }
        }
      }

      // ===== ACT 4: Derrota/Recuo de Nephrite & Gancho dos 7 Cristais Arco-Íris =====
      if (act === 'act4') {
        const celebrating = dialogIdx === 0;
        if (celebrating) {
          drawSolariaRingEffect(ctx, 455, FLOOR_Y - 196, t, 1);
        }

        drawNormalizedSprite(ctx, sailorMoonFrame, 195, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: celebrating ? -Math.abs(Math.sin(t * 7)) * 12 : idleBob,
          label: 'Sailor Moon',
          labelColor: '#FBCFE8',
        });
        drawNormalizedSprite(ctx, bloomWinxFrame, 325, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: celebrating ? -Math.abs(Math.sin(t * 7 + 0.8)) * 10 : idleBob,
          label: 'Bloom',
          labelColor: '#BAE6FD',
        });
        drawNormalizedSprite(ctx, stellaWinxFrame, 455, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: celebrating ? -Math.abs(Math.sin(t * 7 + 0.3)) * 14 : idleBob,
          glowColor: '#FACC15AA',
          label: 'Stella · Anel a Salvo!',
          labelColor: '#FDE047',
        });

        // Nephrite recoiling & cracking Dark Seed
        if (dialogIdx <= 1) {
          const retreatP = line.effect === 'retreat' ? Math.min(1, elapsed / 1.4) : 0;
          const nx = 885 + retreatP * 110;
          const nAlpha = Math.max(0.18, 1 - retreatP * 0.72);
          drawNormalizedSprite(ctx, chapter5Frames?.[2], nx, FLOOR_Y, HUMANOID_TARGET_H, {
            flipX: true,
            alpha: nAlpha,
            shakeX: line.effect === 'retreat' ? Math.sin(t * 48) * 5 : 0,
            glowColor: '#A855F788',
            label: 'Nephrite',
            labelColor: '#E9D5FF',
          });
          drawDarkSeedCore(ctx, nx - 4, FLOOR_Y - 102, t, true);
        }

        // Tuxedo Mask warning about the 7 Rainbow Crystals before dissolving into rose shadows
        if (dialogIdx >= 2) {
          drawRainbowCrystalHooks(ctx, t);
          const fadeOut = dialogIdx >= 3 ? Math.max(0, 1 - elapsed / 1.5) : 1;
          drawNormalizedSprite(ctx, chapter5Frames?.[4], 695, FLOOR_Y, HUMANOID_TARGET_H, {
            alpha: fadeOut,
            glowColor: '#FB718588',
            bobY: idleBob * 0.7,
            label: fadeOut > 0.25 ? 'Tuxedo Mask' : undefined,
            labelColor: '#FECDD3',
          });
          if (dialogIdx >= 3) {
            // Swirling shadow & rose petals as Tuxedo Mask vanishes
            for (let i = 0; i < 16; i++) {
              const ang = t * 2.4 + (i * Math.PI * 2) / 16;
              const rad = 28 + elapsed * 72;
              const px = 695 + Math.cos(ang) * rad * 0.85;
              const py = FLOOR_Y - 88 - elapsed * 36 + Math.sin(ang) * 26;
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - elapsed / 1.6);
              ctx.fillStyle = i % 2 === 0 ? '#FB7185' : '#C084FC';
              ctx.beginPath();
              ctx.ellipse(px, py, 7, 4, ang, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [act, assetTick, dialogIdx, line.effect]);

  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-[#050816] flex flex-col">
      {/* Full 16:9 animated pixel-art canvas stage */}
      <canvas
        ref={canvasRef}
        width={STAGE_W}
        height={STAGE_H}
        className="w-full h-full block object-cover"
      />

      {/* Top Header */}
      <div className="absolute top-2 sm:top-3 inset-x-2.5 sm:inset-x-4 z-10 flex items-center justify-between gap-2">
        <div className="rounded-xl bg-[#0B0F26]/92 border border-purple-400/65 px-2.5 py-1 sm:px-3.5 sm:py-1.5 shadow-xl min-w-0">
          <div className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-widest text-purple-300 truncate">
            {act === 'act1'
              ? dialogIdx >= 2
                ? 'Ato 1 · Pátio da Fonte Rubra'
                : 'Ato 1 · Salão Principal de Alfea'
              : act === 'act2'
              ? 'Ato 2 · Emboscada Noturna em Alfea'
              : 'Ato 4 · Epílogo e Gancho do Capítulo 6'}
          </div>
          <div className="text-xs sm:text-base font-black text-amber-100 truncate">{CHAPTER5_TITLE}</div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              synthAudio.playSfx('select');
              setFastForward((v) => !v);
            }}
            aria-pressed={fastForward}
            aria-label={fastForward ? 'Desativar avanço rápido 2x' : 'Ativar avanço rápido 2x'}
            className={`min-h-[34px] px-2.5 py-1.5 rounded-lg border font-mono-nums text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer touch-manipulation shadow-lg transition-colors ${
              fastForward
                ? 'bg-amber-400/95 border-amber-200 text-[#090B1A]'
                : 'bg-[#0B0F26]/92 hover:bg-[#171E47] border-slate-400/45 text-slate-100'
            }`}
          >
            <FastForward className="w-3.5 h-3.5 shrink-0" />
            <span>{fastForward ? '2×' : '1×'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              synthAudio.playSfx('select');
              setFastForward(false);
              onSkipOrFinish();
            }}
            aria-label="Avançar ou pular cena"
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#0B0F26]/92 hover:bg-amber-400/20 border border-amber-300/60 text-xs font-bold text-amber-100 whitespace-nowrap shrink-0 cursor-pointer touch-manipulation shadow-lg transition-colors"
          >
            {act === 'act2' ? 'Avançar >> · Batalha' : 'Avançar >>'}
          </button>
          <FullscreenToggleButton
            className="min-h-[34px] w-[34px] rounded-lg bg-[#0B0F26]/92 hover:bg-[#171E47] border border-purple-300/45 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer shadow-lg transition-colors touch-manipulation"
            iconClassName="w-4 h-4 text-amber-300 shrink-0"
          />
        </div>
      </div>

      {/* Bottom Dialogue Box */}
      <div className="absolute bottom-2 sm:bottom-3 inset-x-2.5 sm:inset-x-4 z-10">
        <div className="w-full max-w-[840px] max-h-[45vh] overflow-y-auto mx-auto rounded-2xl bg-[#0B0F26]/95 border-2 border-[#E5C97B] p-2.5 sm:p-4 shadow-2xl">
          <div className="flex items-start gap-2.5 sm:gap-3">
            {line.speakerTemplateId && (
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 border-[#E5C97B]/80 bg-[#141A3A] shrink-0">
                <PortraitAvatar templateId={line.speakerTemplateId} name={line.speaker} />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#FACC15]">
                {line.speaker}
              </div>
              <p className="mt-0.5 sm:mt-1 text-xs sm:text-base text-slate-100 leading-snug sm:leading-relaxed">{line.text}</p>
            </div>
          </div>
          <div className="mt-2 sm:mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-400">
              {dialogIdx + 1} / {script.length}
            </span>
            <div className="flex items-center gap-2">
              {dialogIdx > 0 && (
                <button
                  type="button"
                  onClick={onPrev}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer touch-manipulation"
                >
                  ◀ Anterior
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  synthAudio.playSfx('select');
                  if (isLast) {
                    onSkipOrFinish();
                  } else {
                    onNext();
                  }
                }}
                className="min-h-[34px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs font-black cursor-pointer touch-manipulation"
              >
                {isLast
                  ? act === 'act2'
                    ? 'Começar Batalha 10×6 ▸'
                    : act === 'act1'
                    ? 'Concluir Ato 1 ▸'
                    : 'Concluir Capítulo 5 ▸'
                  : 'Próximo ▸'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
