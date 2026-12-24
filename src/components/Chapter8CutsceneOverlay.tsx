import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import {
  CH4_SCENE1_ASSETS,
  CHARACTER_ASSETS,
  KUNZITE_ASSETS,
  MAGIX_MONSTERS_ASSETS,
  OVERWORLD_MAP_ASSETS,
} from '../config/assetRegistry';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedGreenScreenGridFrames,
  getProcessedMagentaGridFrames,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  KUNZITE_GRID_COLS,
  KUNZITE_GRID_ROWS,
  KUNZITE_SHEET_CACHE_KEY,
  resolveKunziteCombatFrameIndex,
} from '../game/kunziteAssets';
import {
  CHAPTER8_TITLE,
  type Chapter8DialogueLine,
} from '../game/chapter8';
import { synthAudio } from '../audio/synthAudio';
import { PortraitAvatar } from './PortraitAvatar';
import { FullscreenToggleButton } from './FullscreenToggleButton';

export interface Chapter8CutsceneOverlayProps {
  mode: 'magix_alert' | 'juuban_confrontation';
  script: readonly Chapter8DialogueLine[];
  dialogIdx: number;
  kunziteDefeated?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSkipOrFinish: () => void;
}

const STAGE_W = 1280;
const STAGE_H = 720;
const HUMANOID_TARGET_H = 178;
const FLOOR_Y = 482;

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
    glowBlur?: number;
    bobY?: number;
    scaleMul?: number;
    shadowAlpha?: number;
    label?: string;
    labelColor?: string;
  }
): void {
  if (!frame) return;
  const flipX = Boolean(options?.flipX);
  const alpha = options?.alpha ?? 1;
  const bobY = options?.bobY ?? 0;
  const h = Math.round(targetH * (options?.scaleMul ?? 1));
  const aspect = Math.max(0.25, frame.width / Math.max(1, frame.height));
  const dw = Math.round(h * aspect);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Contact shadow grounded at y even when levitating (slightly dimmer when high up)
  const sAlpha = options?.shadowAlpha ?? Math.max(0.24, 0.58 - Math.abs(bobY) * 0.004);
  ctx.fillStyle = `rgba(2, 6, 23, ${sAlpha.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(
    x,
    y + 4,
    Math.max(18, h * 0.25),
    Math.max(6, h * 0.065),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.translate(x, y + bobY);
  if (flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  if (options?.glowColor) {
    ctx.shadowColor = options.glowColor;
    ctx.shadowBlur = options.glowBlur ?? 20;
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
    ctx.roundRect(x - tw / 2, ly - 10, tw, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = options.labelColor ?? '#FDE68A';
    ctx.fillText(options.label, x, ly);
    ctx.restore();
  }
}

function drawSilverBladeAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number
): void {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 4; i++) {
    const angle = t * 1.45 + (i * Math.PI) / 2;
    const bx = Math.cos(angle) * 92;
    const by = Math.sin(angle) * 28 - 18;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(angle + Math.PI / 4);
    const grad = ctx.createLinearGradient(0, -24, 0, 24);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.45, 'rgba(226, 232, 240, 0.9)');
    grad.addColorStop(1, 'rgba(148, 163, 184, 0.15)');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#E2E8F0';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export const Chapter8CutsceneOverlay: React.FC<Chapter8CutsceneOverlayProps> = ({
  mode,
  script,
  dialogIdx,
  kunziteDefeated = false,
  onPrev,
  onNext,
  onSkipOrFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const [, setAssetsTick] = useState(0);
  const line = script[Math.min(script.length - 1, Math.max(0, dialogIdx))];
  const isLast = dialogIdx >= script.length - 1;

  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetsTick((t) => t + 1));
    return unsub;
  }, []);

  useEffect(() => {
    if (mode !== 'juuban_confrontation') return;
    const img = new Image();
    img.src = OVERWORLD_MAP_ASSETS.bg_ruas_juuban;
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== 'juuban_confrontation') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isLast) {
          onSkipOrFinish();
        } else {
          synthAudio.playSfx('select');
          onNext();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (dialogIdx > 0) {
          synthAudio.playSfx('select');
          onPrev();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogIdx, isLast, mode, onNext, onPrev, onSkipOrFinish]);

  useEffect(() => {
    if (mode !== 'juuban_confrontation') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = () => {
      const t = (performance.now() - start) * 0.001;
      const bg = bgImgRef.current;

      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      if (bg && bg.complete) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bg, 0, 0, STAGE_W, STAGE_H);
      } else {
        const fallback = ctx.createLinearGradient(0, 0, 0, STAGE_H);
        fallback.addColorStop(0, '#090B24');
        fallback.addColorStop(1, '#1A1338');
        ctx.fillStyle = fallback;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // Dramatic twilight veil & violet rift behind Kunzite
      const skyVeil = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      skyVeil.addColorStop(0, 'rgba(15, 10, 42, 0.56)');
      skyVeil.addColorStop(0.55, 'rgba(28, 16, 58, 0.34)');
      skyVeil.addColorStop(1, 'rgba(6, 8, 22, 0.72)');
      ctx.fillStyle = skyVeil;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      const rift = ctx.createRadialGradient(930, 260, 16, 930, 260, 320);
      rift.addColorStop(0, 'rgba(226, 232, 240, 0.28)');
      rift.addColorStop(0.42, 'rgba(168, 85, 247, 0.22)');
      rift.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = rift;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Load existing verified sprite frames (official 4x4 magenta sheet for Kunzite)
      const kunziteSheet = getProcessedMagentaGridFrames(
        KUNZITE_SHEET_CACHE_KEY,
        KUNZITE_ASSETS.spriteSheetUrl,
        KUNZITE_GRID_ROWS,
        KUNZITE_GRID_COLS,
        'character'
      );
      const monsters = getProcessedGreenScreenGridFrames(
        'magix_monsters_sheet',
        MAGIX_MONSTERS_ASSETS.sheetUrl,
        4,
        3,
        true
      );
      const specters = getProcessedCh4GridFrames(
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

      const smSlot = CHARACTER_ASSETS.sailor_moon;
      const tuxSlot = CHARACTER_ASSETS.tuxedo_mask;
      const bunnyProc = smSlot?.spriteBundle
        ? getProcessedCharacterAssets('sailor_moon', smSlot.spriteBundle)
        : null;
      const tuxProc = tuxSlot?.spriteBundle
        ? getProcessedCharacterAssets('tuxedo_mask', tuxSlot.spriteBundle)
        : null;

      const showSummons = dialogIdx >= 2;
      const summonFade = showSummons ? Math.min(1, 0.35 + (Math.sin(t * 2.5) * 0.1 + 0.65)) : 0;

      // Kunzite using official 4x4 magenta combat sheet (faces right natively -> flipX: true to face heroes)
      const kunzitePose = kunziteDefeated
        ? 'defeat'
        : dialogIdx === 2
        ? 'cast_orb'
        : dialogIdx === 1
        ? 'slash'
        : 'idle';
      const kunziteFrameIdx = resolveKunziteCombatFrameIndex(kunzitePose, t);
      const kunziteFrame = kunziteSheet?.[kunziteFrameIdx] ?? kunziteSheet?.[0];
      const hoverY = kunziteDefeated ? 0 : -68 + Math.sin(t * 2.1) * 12;

      if (!kunziteDefeated) {
        drawSilverBladeAura(ctx, 930, FLOOR_Y + hoverY - 82, t);
      }
      drawNormalizedSprite(ctx, kunziteFrame, 930, FLOOR_Y, HUMANOID_TARGET_H * 1.18, {
        flipX: true,
        bobY: hoverY,
        glowColor: kunziteDefeated ? undefined : dialogIdx === 2 ? '#C084FC' : '#E2E8F0',
        glowBlur: dialogIdx === 2 ? 28 : 20,
        label: 'Kunzite',
        labelColor: '#E2E8F0',
      });

      // 2 Gargoyles & 2 Dark Specters summoned on line 3+
      if (showSummons) {
        const gargulaFrame =
          monsters?.[4 + (Math.floor(t * 3.5) % 2)] ?? monsters?.[4];
        const specterFrame =
          specters?.[Math.floor(t * 3.5) % 2] ?? specters?.[0];

        drawNormalizedSprite(ctx, gargulaFrame, 760, FLOOR_Y - 26, 146, {
          flipX: true,
          alpha: summonFade,
          bobY: -36 + Math.sin(t * 2.8 + 0.4) * 10,
          glowColor: '#A855F7',
          label: 'Gárgula',
          labelColor: '#D8B4FE',
        });
        drawNormalizedSprite(ctx, gargulaFrame, 1095, FLOOR_Y - 20, 146, {
          flipX: true,
          alpha: summonFade,
          bobY: -30 + Math.sin(t * 2.6 + 1.8) * 10,
          glowColor: '#A855F7',
          label: 'Gárgula',
          labelColor: '#D8B4FE',
        });
        drawNormalizedSprite(ctx, specterFrame, 690, FLOOR_Y + 12, 134, {
          flipX: true,
          alpha: summonFade,
          bobY: Math.sin(t * 3.1 + 1.2) * 5,
          glowColor: '#6366F1',
          label: 'Espectro',
          labelColor: '#A5B4FC',
        });
        drawNormalizedSprite(ctx, specterFrame, 1040, FLOOR_Y + 18, 134, {
          flipX: true,
          alpha: summonFade,
          bobY: Math.sin(t * 3.0 + 2.4) * 5,
          glowColor: '#6366F1',
          label: 'Espectro',
          labelColor: '#A5B4FC',
        });
      }

      // Heroes on the left confronting Kunzite: Tuxedo Mask, Sailor Moon & Bloom
      const tuxFrame = tuxProc
        ? resolveCharacterFrame(tuxProc, dialogIdx === 3 ? 'cast' : 'idle', 'right', t).canvas
        : null;
      const bunnyFrame = bunnyProc
        ? resolveCharacterFrame(bunnyProc, dialogIdx === 4 ? 'cast' : 'idle', 'right', t).canvas
        : null;
      const bloomFrame =
        bloomWinxFrames?.[dialogIdx === 5 ? 2 : Math.floor(t * 2.5) % 2] ??
        bloomWinxFrames?.[0] ??
        null;

      drawNormalizedSprite(ctx, bloomFrame, 215, FLOOR_Y + 12, HUMANOID_TARGET_H, {
        bobY: Math.sin(t * 2.6 + 1.4) * 3,
        glowColor: dialogIdx === 5 ? '#FB923C' : undefined,
        label: 'Bloom',
        labelColor: '#FDBA74',
      });
      drawNormalizedSprite(ctx, bunnyFrame, 330, FLOOR_Y + 20, HUMANOID_TARGET_H, {
        bobY: Math.sin(t * 2.6 + 0.6) * 3,
        glowColor: dialogIdx === 4 ? '#FDE047' : undefined,
        label: 'Sailor Moon',
        labelColor: '#FEF08A',
      });
      drawNormalizedSprite(ctx, tuxFrame, 445, FLOOR_Y + 6, HUMANOID_TARGET_H * 1.04, {
        bobY: Math.sin(t * 2.4) * 2.5,
        glowColor: dialogIdx === 3 ? '#F43F5E' : undefined,
        label: 'Tuxedo Mask',
        labelColor: '#FDA4AF',
      });

      // Soft silver/rainbow crystal drifting particles
      for (let i = 0; i < 18; i++) {
        const px = ((i * 89 + t * (16 + (i % 5) * 6)) % (STAGE_W + 40)) - 20;
        const py = (i * 53 + Math.sin(t * 1.4 + i) * 24) % (FLOOR_Y + 40);
        const colors = ['#E2E8F0', '#FDE047', '#F472B6', '#38BDF8', '#C084FC'];
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 2 + i));
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [dialogIdx, mode]);

  if (mode === 'magix_alert') {
    const accentBorder =
      line.templateId === 'faragonda'
        ? 'border-amber-300/80'
        : line.templateId === 'artemis'
        ? 'border-sky-300/80'
        : 'border-fuchsia-300/80';

    return (
      <div className="absolute inset-0 z-50 bg-[#050816]/65 backdrop-blur-[2px] flex items-end justify-center p-3 sm:p-6">
        <div
          className={`w-full max-w-[780px] rounded-2xl bg-[#0B0F26]/95 border-2 ${accentBorder} shadow-2xl p-3.5 sm:p-4`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-700/70">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-rose-300 truncate">
                Alerta Urgente · {CHAPTER8_TITLE}
              </div>
              <div className="text-[11px] text-amber-200/90 font-semibold truncate">
                {line.speaker} · {line.speakerRole}
              </div>
            </div>
            <button
              type="button"
              onClick={onSkipOrFinish}
              className="shrink-0 h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer touch-manipulation"
            >
              <FastForward className="w-3.5 h-3.5" />
              Fechar
            </button>
          </div>

          <div className="flex items-start gap-3">
            <div className="shrink-0 w-16 h-16">
              <PortraitAvatar
                templateId={line.templateId}
                name={line.speaker}
                className="w-full h-full rounded-xl border-2 border-[#E5C97B]/80 shadow-lg"
              />
            </div>
            <p className="flex-1 text-sm sm:text-[15px] leading-relaxed text-slate-100 font-medium">
              {line.text}
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-700/70 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-400">
              {dialogIdx + 1}/{script.length} · Auto-Save concluído em Magix
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={dialogIdx === 0}
                onClick={() => {
                  synthAudio.playSfx('select');
                  onPrev();
                }}
                className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-bold cursor-pointer touch-manipulation"
              >
                ◂ Anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    onSkipOrFinish();
                  } else {
                    synthAudio.playSfx('select');
                    onNext();
                  }
                }}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#0B0F26] text-xs font-black cursor-pointer touch-manipulation"
              >
                {isLast ? 'Fechar' : 'Próximo ▸'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 bg-[#050816] flex flex-col justify-between overflow-hidden">
      <canvas
        ref={canvasRef}
        width={STAGE_W}
        height={STAGE_H}
        className="w-full h-full object-cover"
      />

      <div className="pointer-events-none absolute top-0 left-0 right-0 p-3 sm:p-4 flex items-start justify-between gap-2">
        <div className="rounded-xl bg-[#0B0F26]/90 border border-[#E5C97B]/80 px-3 py-1.5 shadow-xl">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-300">
            Confronto nas Ruas de Juuban
          </div>
          <div className="text-xs sm:text-sm font-black text-amber-100">
            {CHAPTER8_TITLE}
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <FullscreenToggleButton />
          <button
            type="button"
            onClick={onSkipOrFinish}
            className="h-9 px-3 rounded-xl bg-[#0B0F26]/90 hover:bg-slate-800 border border-slate-600/80 text-slate-100 text-xs font-black flex items-center gap-1.5 cursor-pointer touch-manipulation"
          >
            <FastForward className="w-3.5 h-3.5 text-amber-300" />
            Ir para Equipe
          </button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-4 flex justify-center">
        <div className="w-full max-w-[920px] rounded-2xl bg-[#0B0F26]/94 border-2 border-[#E5C97B] shadow-2xl p-3 sm:p-4">
          <div className="flex items-start gap-3">
            <div className="shrink-0 w-[72px] h-[72px]">
              <PortraitAvatar
                templateId={line.templateId}
                name={line.speaker}
                className="w-full h-full rounded-xl border-2 border-amber-300/80 shadow-lg"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-2 mb-1">
                <span className="text-sm sm:text-base font-black text-amber-200">
                  {line.speaker}
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  {line.speakerRole}
                </span>
              </div>
              <p className="text-sm sm:text-[15px] leading-relaxed text-slate-100 font-medium">
                {line.text}
              </p>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-700/70 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-400">
              Cena {dialogIdx + 1}/{script.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={dialogIdx === 0}
                onClick={() => {
                  synthAudio.playSfx('select');
                  onPrev();
                }}
                className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-bold cursor-pointer touch-manipulation"
              >
                ◂ Anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    onSkipOrFinish();
                  } else {
                    synthAudio.playSfx('select');
                    onNext();
                  }
                }}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#0B0F26] text-xs font-black cursor-pointer touch-manipulation"
              >
                {isLast ? 'Preparar Equipe ▸' : 'Próximo ▸'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
