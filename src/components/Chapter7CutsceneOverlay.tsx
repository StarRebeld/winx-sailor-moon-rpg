import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import {
  CH4_SCENE1_ASSETS,
  CHAPTER7_ASSETS,
  CHARACTER_ASSETS,
  EXPLORE_4X4_GREEN_ASSETS,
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
  CHAPTER7_GENERALS_RECTS,
  CHAPTER7_TITLE,
  type Chapter7DialogueLine,
} from '../game/chapter7';
import { getExplore4x4FrameIndex } from '../game/crownBasement';
import { synthAudio } from '../audio/synthAudio';
import { PortraitAvatar } from './PortraitAvatar';
import { FullscreenToggleButton } from './FullscreenToggleButton';

export interface Chapter7CutsceneOverlayProps {
  act: 'act1' | 'act2' | 'act3';
  script: readonly Chapter7DialogueLine[];
  dialogIdx: number;
  onPrev: () => void;
  onNext: () => void;
  onSkipOrFinish: () => void;
}

const STAGE_W = 1280;
const STAGE_H = 720;
const HUMANOID_TARGET_H = 176;
const FLOOR_Y = 478;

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
    scaleMul?: number;
    label?: string;
    labelColor?: string;
  }
): void {
  if (!frame) return;
  const flipX = Boolean(options?.flipX);
  const alpha = options?.alpha ?? 1;
  const bobY = options?.bobY ?? 0;
  const shakeX = options?.shakeX ?? 0;
  const h = Math.round(targetH * (options?.scaleMul ?? 1));
  const aspect = Math.max(0.25, frame.width / Math.max(1, frame.height));
  const dw = Math.round(h * aspect);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Grounded contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
  ctx.beginPath();
  ctx.ellipse(
    x + shakeX,
    y + 4,
    Math.max(20, h * 0.24),
    Math.max(7, h * 0.065),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.translate(x + shakeX, y + bobY);
  if (flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  if (options?.glowColor) {
    ctx.shadowColor = options.glowColor;
    ctx.shadowBlur = 18;
  }
  ctx.drawImage(frame, -dw / 2, -h, dw, h);
  ctx.restore();

  if (options?.label && alpha > 0.2) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(options.label).width + 16;
    const ly = y + bobY - h - 16;
    ctx.fillStyle = 'rgba(8, 12, 32, 0.9)';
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

function drawDarkSeedCore(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  cracking: boolean
): void {
  const pulse = 1 + Math.sin(t * 7.8) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * pulse);
  grad.addColorStop(0, '#FDF4FF');
  grad.addColorStop(0.32, '#E879F9');
  grad.addColorStop(0.65, 'rgba(126, 34, 206, 0.75)');
  grad.addColorStop(1, 'rgba(126, 34, 206, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
  ctx.fill();

  if (cracking) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = '#F0ABFC';
    ctx.shadowBlur = 14;
    const spread = 16 + Math.sin(t * 16) * 6;
    ctx.beginPath();
    ctx.moveTo(-spread, -spread * 0.65);
    ctx.lineTo(-4, -2);
    ctx.lineTo(4, 5);
    ctx.lineTo(spread, spread * 0.7);
    ctx.moveTo(-6, spread * 0.8);
    ctx.lineTo(-1, 2);
    ctx.lineTo(spread * 0.8, -spread * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIceRayBeam(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
  t: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  const ex = x1 + (x2 - x1) * p;
  const ey = y1 + (y2 - y1) * p;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 22 + Math.sin(t * 28) * 4;
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 26;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  if (p >= 0.88) {
    // Ice burst ring at impact point
    const r = 24 + (p - 0.88) * 320 + Math.sin(t * 24) * 8;
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x2, y2, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + t * 2;
      ctx.fillStyle = i % 2 === 0 ? '#7DD3FC' : '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(x2 + Math.cos(ang) * r, y2 + Math.sin(ang) * r);
      ctx.lineTo(
        x2 + Math.cos(ang + 0.25) * (r * 0.65),
        y2 + Math.sin(ang + 0.25) * (r * 0.65)
      );
      ctx.lineTo(
        x2 + Math.cos(ang - 0.25) * (r * 0.65),
        y2 + Math.sin(ang - 0.25) * (r * 0.65)
      );
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDarkPetalsSwirl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  count = 14
): void {
  for (let i = 0; i < count; i++) {
    const ang = t * 1.9 + (i * Math.PI * 2) / count;
    const rad = 58 + Math.sin(t * 2.4 + i) * 28;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad * 0.42 - ((t * 18 + i * 19) % 70) + 35;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang + t * 2);
    ctx.fillStyle = i % 3 === 0 ? '#E879F9' : i % 3 === 1 ? '#9333EA' : '#581C87';
    ctx.shadowColor = '#C084FC';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRainbowCrystalsToTokyo(ctx: CanvasRenderingContext2D, t: number): void {
  const colors = ['#F43F5E', '#FB923C', '#FACC15', '#4ADE80', '#38BDF8', '#818CF8', '#E879F9'];
  for (let i = 0; i < 7; i++) {
    const cx = 310 + i * 110;
    const cy = 175 + Math.sin(t * 2.8 + i * 0.85) * 16;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = colors[i];
    ctx.shadowBlur = 20;
    ctx.fillStyle = colors[i];
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Resonating arc beam pointing left/north toward Tokyo
  ctx.save();
  const beam = ctx.createLinearGradient(310, 175, 970, 175);
  beam.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  beam.addColorStop(0.5, 'rgba(250, 204, 21, 0.45)');
  beam.addColorStop(1, 'rgba(232, 121, 249, 0.55)');
  ctx.strokeStyle = beam;
  ctx.lineWidth = 4 + Math.sin(t * 6) * 1.5;
  ctx.beginPath();
  ctx.moveTo(310, 175);
  ctx.lineTo(970, 175);
  ctx.stroke();
  ctx.restore();
}

export const Chapter7CutsceneOverlay: React.FC<Chapter7CutsceneOverlayProps> = ({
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

  useEffect(() => {
    lineStartedAtRef.current = performance.now();
  }, [act, dialogIdx]);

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

  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
    const bgs: Array<[string, string]> = [
      ['lab', OVERWORLD_MAP_ASSETS.bg_laboratorio_torre_nebulosa],
      ['heart', OVERWORLD_MAP_ASSETS.bg_coracao_torre_nebulosa],
    ];
    for (const [key, url] of bgs) {
      if (!bgImgsRef.current[key]) {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        img.onload = () => setAssetTick((t) => t + 1);
        bgImgsRef.current[key] = img;
      }
    }

    getProcessedGreenScreenGridFrames('ch7_mirta', CHAPTER7_ASSETS.mirtaSheetUrl, 3, 4, true);
    getProcessedGreenScreenCustomRectFrames(
      'ch7_generals',
      CHAPTER7_ASSETS.generalsSheetUrl,
      CHAPTER7_GENERALS_RECTS,
      true
    );
    getProcessedGreenScreenGridFrames('magix_monsters', MAGIX_MONSTERS_ASSETS.sheetUrl, 3, 4, true);
    getProcessedCh4GridFrames('ch4_dark_specter', CH4_SCENE1_ASSETS.darkSpecterBattleUrl, 2, 2);
    getProcessedCh4GridFrames('ch4_bloom_winx_battle', CH4_SCENE1_ASSETS.bloomWinxBattleUrl, 3, 3);
    getProcessedCh4GridFrames('ch4_flora_winx_battle', CH4_SCENE1_ASSETS.floraWinxBattleUrl, 3, 3);
    getProcessedGreenScreenGridFrames('explore_4x4_bloom', EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_flora', EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl, 4, 4);
    for (const tid of ['sailor_moon', 'icy']) {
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

      const bgKey = act === 'act1' ? 'lab' : 'heart';
      const bgImg = bgImgsRef.current[bgKey];
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bgImg, 0, 0, STAGE_W, STAGE_H);
      } else {
        ctx.fillStyle = '#0B061E';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // Moody purple & emerald arcane wash
      const wash = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      wash.addColorStop(0, 'rgba(30, 10, 58, 0.48)');
      wash.addColorStop(0.65, 'rgba(12, 16, 42, 0.25)');
      wash.addColorStop(1, 'rgba(5, 8, 22, 0.86)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      const mirtaFrames = getProcessedGreenScreenGridFrames(
        'ch7_mirta',
        CHAPTER7_ASSETS.mirtaSheetUrl,
        3,
        4,
        true
      );
      const generalsFrames = getProcessedGreenScreenCustomRectFrames(
        'ch7_generals',
        CHAPTER7_ASSETS.generalsSheetUrl,
        CHAPTER7_GENERALS_RECTS,
        true
      );
      const monsterFrames = getProcessedGreenScreenGridFrames(
        'magix_monsters',
        MAGIX_MONSTERS_ASSETS.sheetUrl,
        3,
        4,
        true
      );
      const specterFrames = getProcessedCh4GridFrames(
        'ch4_dark_specter',
        CH4_SCENE1_ASSETS.darkSpecterBattleUrl,
        2,
        2
      );
      const bloomWinxFrames = getProcessedCh4GridFrames(
        'ch4_bloom_winx_battle',
        CH4_SCENE1_ASSETS.bloomWinxBattleUrl,
        3,
        3
      );
      const floraWinxFrames = getProcessedCh4GridFrames(
        'ch4_flora_winx_battle',
        CH4_SCENE1_ASSETS.floraWinxBattleUrl,
        3,
        3
      );
      const bloomCivil = getProcessedGreenScreenGridFrames(
        'explore_4x4_bloom',
        EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl,
        4,
        4
      );
      const floraCivil = getProcessedGreenScreenGridFrames(
        'explore_4x4_flora',
        EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl,
        4,
        4
      );

      const smSlot = CHARACTER_ASSETS.sailor_moon;
      const smProc = smSlot?.spriteBundle
        ? getProcessedCharacterAssets('sailor_moon', smSlot.spriteBundle)
        : null;
      const icySlot = CHARACTER_ASSETS.icy;
      const icyProc = icySlot?.spriteBundle
        ? getProcessedCharacterAssets('icy', icySlot.spriteBundle)
        : null;

      const smFrame = smProc
        ? resolveCharacterFrame(smProc, 'idle', 'right', t).canvas
        : null;
      const icyFrame = icyProc
        ? resolveCharacterFrame(
            icyProc,
            line.effect === 'ice_blast' ? 'cast' : 'idle',
            'left',
            t
          ).canvas
        : null;

      const idleBob = Math.sin(t * 2.8) * 3;

      // ===== ACT 1: Laboratório de Alquimia — Mirta & Icy =====
      if (act === 'act1') {
        const isPickup = dialogIdx >= 5;
        const floraX = isPickup ? 500 + Math.min(80, elapsed * 50) : 330;

        drawNormalizedSprite(ctx, smFrame, 190, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: idleBob,
          label: 'Sailor Moon',
          labelColor: '#FBCFE8',
        });
        drawNormalizedSprite(
          ctx,
          bloomCivil?.[getExplore4x4FrameIndex('right', 0)] ?? bloomWinxFrames?.[0],
          310,
          FLOOR_Y,
          HUMANOID_TARGET_H,
          {
            bobY: Math.sin(t * 2.8 + 1) * 3,
            label: 'Bloom',
            labelColor: '#BAE6FD',
          }
        );
        drawNormalizedSprite(
          ctx,
          floraCivil?.[getExplore4x4FrameIndex('right', isPickup && elapsed < 1 ? Math.floor(t * 7) : 0)] ??
            floraWinxFrames?.[0],
          floraX,
          FLOOR_Y,
          HUMANOID_TARGET_H,
          {
            bobY: idleBob * 0.7,
            glowColor: isPickup ? '#86EFACAA' : undefined,
            label: 'Flora',
            labelColor: '#86EFAC',
          }
        );

        // Mirta states across Act 1
        const showPumpkin = dialogIdx >= 4;
        const isIceHit = line.effect === 'ice_blast';
        if (!showPumpkin) {
          const mirtaCol = isIceHit ? 3 : line.effect === 'mirta_warn' ? 2 : 0;
          const mirtaX = isIceHit ? 610 + Math.sin(t * 48) * 6 : 620;
          drawNormalizedSprite(
            ctx,
            mirtaFrames?.[0 * 4 + mirtaCol],
            mirtaX,
            FLOOR_Y,
            HUMANOID_TARGET_H,
            {
              bobY: isIceHit ? 0 : idleBob * 0.6,
              glowColor: isIceHit ? '#38BDF8CC' : '#F9731688',
              label: isIceHit ? 'Mirta!' : 'Mirta · Aviso',
              labelColor: isIceHit ? '#7DD3FC' : '#FDBA74',
            }
          );
        } else {
          // Cursed Pumpkin Mirta (Row 1, Col 0 idle / Col 1 hopping!)
          const pumpCol = dialogIdx === 4 ? (Math.floor(t * 2.5) % 2) : 0;
          const px = isPickup ? floraX + 54 : 620;
          const py = isPickup ? FLOOR_Y - 56 + Math.sin(t * 3.5) * 4 : FLOOR_Y;
          drawNormalizedSprite(
            ctx,
            mirtaFrames?.[1 * 4 + pumpCol],
            px,
            py,
            isPickup ? 78 : 108,
            {
              bobY: dialogIdx === 4 && pumpCol === 1 ? -Math.abs(Math.sin(t * 6)) * 12 : 0,
              glowColor: '#FB923CAA',
              label: isPickup ? 'Mirta (Abóbora)' : 'Abóbora Amaldiçoada!',
              labelColor: '#FDBA74',
            }
          );
        }

        // Icy entering furiously (lines 2..4) and blasting ice ray!
        if (dialogIdx >= 2 && dialogIdx <= 4) {
          const enterP = dialogIdx === 2 ? Math.min(1, elapsed / 0.6) : 1;
          const retreatP = dialogIdx === 4 ? Math.min(1, elapsed / 1.4) : 0;
          const icyX = 935 + (1 - enterP) * 140 + retreatP * 220;
          const icyAlpha = dialogIdx === 4 ? Math.max(0.1, 1 - retreatP * 0.9) : 1;
          drawNormalizedSprite(ctx, icyFrame, icyX, FLOOR_Y, HUMANOID_TARGET_H, {
            alpha: icyAlpha,
            flipX: false,
            bobY: Math.sin(t * 3.2) * 3,
            glowColor: '#38BDF8AA',
            label: icyAlpha > 0.3 ? 'Icy' : undefined,
            labelColor: '#BAE6FD',
          });

          if (isIceHit) {
            drawIceRayBeam(
              ctx,
              icyX - 38,
              FLOOR_Y - 102,
              635,
              FLOOR_Y - 96,
              Math.min(1, elapsed / 0.35),
              t
            );
          }
        }
      }

      // ===== ACT 2: Câmara do Coração — Confronto com Zoisite & Icy =====
      if (act === 'act2') {
        // Swirling dark petals behind Zoisite
        drawDarkPetalsSwirl(ctx, 860, FLOOR_Y - 92, t, 18);

        // Heroines left
        drawNormalizedSprite(ctx, smFrame, 195, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: idleBob,
          label: 'Sailor Moon',
          labelColor: '#FBCFE8',
        });
        drawNormalizedSprite(
          ctx,
          bloomWinxFrames?.[Math.floor(t * 2.4) % 2],
          325,
          FLOOR_Y,
          HUMANOID_TARGET_H,
          {
            bobY: Math.sin(t * 3 + 0.6) * 3,
            glowColor: '#38BDF866',
            label: 'Bloom',
            labelColor: '#BAE6FD',
          }
        );
        drawNormalizedSprite(
          ctx,
          floraWinxFrames?.[Math.floor(t * 2.4) % 2],
          450,
          FLOOR_Y,
          HUMANOID_TARGET_H,
          {
            bobY: Math.sin(t * 3 + 1.2) * 3,
            glowColor: '#86EFAC66',
            label: 'Flora',
            labelColor: '#86EFAC',
          }
        );

        // Enemies right: Zoisite + Icy + Gargoyle + Specter
        const zPose =
          line.effect === 'zoisite_reveal'
            ? generalsFrames?.[elapsed < 0.7 ? 1 : 2]
            : generalsFrames?.[0];
        const zX = 835;
        drawNormalizedSprite(
          ctx,
          specterFrames?.[Math.floor(t * 2.6) % 2],
          1120,
          FLOOR_Y - 125,
          122,
          {
            alpha: 0.92,
            bobY: Math.sin(t * 3.8) * 10,
            glowColor: '#A855F788',
            label: 'Espectro',
            labelColor: '#E9D5FF',
          }
        );
        drawNormalizedSprite(
          ctx,
          monsterFrames?.[1 * 4 + (Math.floor(t * 2.4) % 2)],
          1040,
          FLOOR_Y - 28,
          164,
          {
            flipX: true,
            bobY: Math.sin(t * 3.1) * 7,
            glowColor: '#C084FC77',
            label: 'Gárgula',
            labelColor: '#D8B4FE',
          }
        );
        drawNormalizedSprite(ctx, icyFrame, 965, FLOOR_Y, HUMANOID_TARGET_H, {
          glowColor: '#38BDF899',
          bobY: idleBob,
          label: 'Icy',
          labelColor: '#BAE6FD',
        });
        drawNormalizedSprite(ctx, zPose, zX, FLOOR_Y, HUMANOID_TARGET_H + 8, {
          glowColor: '#A855F7BB',
          bobY: idleBob * 0.6,
          label: 'Zoisite',
          labelColor: '#86EFAC',
        });
        drawDarkSeedCore(ctx, zX, FLOOR_Y - 104 + idleBob * 0.6, t, false);
      }

      // ===== ACT 3: Semente Estilhaçada, Sombra de Kunzite & Gancho Cap. 8 =====
      if (act === 'act3') {
        const celebrating = dialogIdx >= 3;
        drawNormalizedSprite(ctx, smFrame, 210, FLOOR_Y, HUMANOID_TARGET_H, {
          bobY: celebrating ? -Math.abs(Math.sin(t * 5)) * 7 : idleBob,
          label: 'Sailor Moon',
          labelColor: '#FBCFE8',
        });
        drawNormalizedSprite(
          ctx,
          bloomWinxFrames?.[Math.floor(t * 2.4) % 2],
          335,
          FLOOR_Y,
          HUMANOID_TARGET_H,
          {
            bobY: idleBob,
            label: 'Bloom',
            labelColor: '#BAE6FD',
          }
        );
        drawNormalizedSprite(
          ctx,
          floraWinxFrames?.[Math.floor(t * 2.4) % 2],
          460,
          FLOOR_Y,
          HUMANOID_TARGET_H,
          {
            bobY: idleBob,
            label: 'Flora',
            labelColor: '#86EFAC',
          }
        );

        // Zoisite's Dark Seed shattering!
        if (dialogIdx === 0) {
          const zX = 860;
          const shake = Math.sin(t * 48) * 6;
          drawNormalizedSprite(
            ctx,
            generalsFrames?.[2],
            zX,
            FLOOR_Y,
            HUMANOID_TARGET_H + 8,
            {
              alpha: Math.max(0.28, 1 - elapsed * 0.35),
              shakeX: shake,
              glowColor: '#E879F9CC',
              label: 'Zoisite',
              labelColor: '#E9D5FF',
            }
          );
          drawDarkSeedCore(ctx, zX + shake, FLOOR_Y - 104, t, true);
        }

        // Icy retreating + ominous Kunzite cameo!
        if (dialogIdx === 1 || dialogIdx === 2) {
          const fade = Math.max(0.22, 1 - (dialogIdx === 2 ? elapsed * 0.4 : 0));
          // Towering shadowy Kunzite behind Icy
          drawNormalizedSprite(
            ctx,
            generalsFrames?.[dialogIdx === 2 ? 6 : 4],
            960,
            FLOOR_Y - 8,
            HUMANOID_TARGET_H + 26,
            {
              alpha: dialogIdx === 2 ? 0.85 : 0.48,
              glowColor: '#9333EACC',
              bobY: Math.sin(t * 2) * 3,
              label: 'Kunzite (Cap. 8–9)',
              labelColor: '#E9D5FF',
            }
          );
          drawDarkSeedCore(ctx, 960, FLOOR_Y - 118, t, false);
          if (dialogIdx === 1) {
            drawNormalizedSprite(
              ctx,
              icyFrame,
              810 + elapsed * 35,
              FLOOR_Y,
              HUMANOID_TARGET_H,
              {
                alpha: fade,
                glowColor: '#38BDF8AA',
                label: 'Icy',
                labelColor: '#BAE6FD',
              }
            );
          }
        }

        // 7 Rainbow Crystals resonating toward Tokyo (Chapter 8 hook!)
        if (dialogIdx >= 3) {
          drawRainbowCrystalsToTokyo(ctx, t);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [act, assetTick, dialogIdx, line.effect]);

  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-[#050816] flex flex-col">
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
              ? 'Ato 1 · Laboratório de Alquimia · O Segredo de Mirta'
              : act === 'act2'
              ? 'Ato 2 · Câmara do Coração · Emboscada de Zoisite'
              : 'Ato 3 · Semente Estilhaçada · Rumo ao Capítulo 8'}
          </div>
          <div className="text-xs sm:text-base font-black text-amber-100 truncate">{CHAPTER7_TITLE}</div>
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
                    ? 'Escolher Equipe (4–5) ▸'
                    : act === 'act1'
                    ? 'Ir para Câmara do Coração ▸'
                    : 'Concluir Capítulo 7 ▸'
                  : 'Próximo ▸'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
