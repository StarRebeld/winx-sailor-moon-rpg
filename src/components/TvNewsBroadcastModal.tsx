import React, { useEffect, useRef } from 'react';
import { Tv } from 'lucide-react';
import { TV_NEWS_IMAGE_URL } from '../config/assetRegistry';

interface TvNewsBroadcastModalProps {
  /** Mantém a boca do jornalista animada enquanto o noticiário estiver falando */
  isTalking: boolean;
}

const LOGICAL_W = 672;
const LOGICAL_H = 378;
const TICKER_TEXT =
  'URGENTE: LUZES MISTERIOSAS AVISTADAS NO CÉU DE TÓQUIO...   •   ESPECIALISTAS INVESTIGAM OS ORBES LUMINOSOS SOBRE A TORRE DE TÓQUIO...   •   ';

const SKY_SPARKLES = [
  { nx: 0.674, ny: 0.258, size: 5, speed: 0.0062, phase: 0.0, color: '#FEF08A' },
  { nx: 0.746, ny: 0.236, size: 4, speed: 0.0054, phase: 1.7, color: '#FFFFFF' },
  { nx: 0.794, ny: 0.332, size: 4, speed: 0.0071, phase: 3.1, color: '#F0ABFC' },
  { nx: 0.654, ny: 0.365, size: 3.5, speed: 0.0059, phase: 4.5, color: '#FEF9C3' },
  { nx: 0.728, ny: 0.452, size: 4.5, speed: 0.0066, phase: 2.3, color: '#E9D5FF' },
  { nx: 0.818, ny: 0.278, size: 3.5, speed: 0.0049, phase: 5.2, color: '#BAE6FD' },
];

function drawPixelStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.05) return;
  const r = Math.max(1, Math.round(radius));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(cx - r), Math.round(cy - 1), r * 2, 2);
  ctx.fillRect(Math.round(cx - 1), Math.round(cy - r), 2, r * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(Math.round(cx - 1), Math.round(cy - 1), 2, 2);
  ctx.restore();
}

export const TvNewsBroadcastModal: React.FC<TvNewsBroadcastModalProps> = ({
  isTalking,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const talkingRef = useRef(isTalking);
  talkingRef.current = isTalking;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = TV_NEWS_IMAGE_URL;
    let loaded = false;
    img.onload = () => {
      loaded = true;
    };

    let rafId = 0;
    const startTime = performance.now();

    const draw = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      if (loaded) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 1. Boca pixelada do jornalista (~6 FPS) enquanto o texto do noticiário é exibido
      if (loaded && talkingRef.current) {
        const mouthFrame = Math.floor(elapsedSec * 6) % 4;
        // Frame 0 = boca fechada original; 1 = semiaberta; 2 = aberta falando; 3 = semiaberta
        if (mouthFrame !== 0) {
          const mx = Math.round(LOGICAL_W * 0.2585);
          const my = Math.round(LOGICAL_H * 0.365);
          const mw = Math.round(LOGICAL_W * 0.0155); // ~10px
          const mh = mouthFrame === 2 ? 7 : 4;

          // Sombra de contorno dos lábios
          ctx.fillStyle = '#6B362E';
          ctx.fillRect(mx - 1, my - 1, mw + 2, mh + 2);
          // Interior escuro da boca aberta
          ctx.fillStyle = '#4A1D24';
          ctx.fillRect(mx, my, mw, mh);
          // Língua/lábio inferior em tom suave
          ctx.fillStyle = '#D46E71';
          ctx.fillRect(mx + 2, my + mh - 2, Math.max(2, mw - 4), 2);
          if (mouthFrame === 2) {
            // Faixa discreta dos dentes superiores
            ctx.fillStyle = '#FFF7ED';
            ctx.fillRect(mx + 1, my, Math.max(2, mw - 2), 1);
          }
        }
      }

      // 2. Halos pulsantes (additive 'lighter') e estrelinhas piscando sobre os orbes acima da Torre de Tóquio
      const goldX = LOGICAL_W * 0.7128;
      const goldY = LOGICAL_H * 0.3069;
      const violetX = LOGICAL_W * 0.7525;
      const violetY = LOGICAL_H * 0.3892;

      const goldPulse = 0.5 + 0.5 * Math.sin(now * 0.0048);
      const violetPulse = 0.5 + 0.5 * Math.sin(now * 0.0056 + 1.8);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const gGrad = ctx.createRadialGradient(
        goldX,
        goldY,
        4,
        goldX,
        goldY,
        40 + goldPulse * 18
      );
      gGrad.addColorStop(0, `rgba(255, 250, 210, ${0.42 + goldPulse * 0.25})`);
      gGrad.addColorStop(0.45, `rgba(250, 204, 21, ${0.22 + goldPulse * 0.16})`);
      gGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(goldX, goldY, 40 + goldPulse * 18, 0, Math.PI * 2);
      ctx.fill();

      const vGrad = ctx.createRadialGradient(
        violetX,
        violetY,
        3,
        violetX,
        violetY,
        34 + violetPulse * 16
      );
      vGrad.addColorStop(0, `rgba(250, 232, 255, ${0.38 + violetPulse * 0.24})`);
      vGrad.addColorStop(0.45, `rgba(192, 132, 252, ${0.24 + violetPulse * 0.18})`);
      vGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.arc(violetX, violetY, 34 + violetPulse * 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      for (const s of SKY_SPARKLES) {
        const twinkle = Math.max(0, Math.sin(now * s.speed + s.phase));
        drawPixelStar(
          ctx,
          LOGICAL_W * s.nx,
          LOGICAL_H * s.ny,
          s.size * (0.65 + twinkle * 0.55),
          s.color,
          twinkle * 0.92
        );
      }

      // 3. Faixa inferior deslizante de notícias em loop na barra vermelha
      const tickerY = Math.round(LOGICAL_H * 0.8042);
      const tickerH = Math.round(LOGICAL_H * (0.8757 - 0.8042));
      const clipX = Math.round(LOGICAL_W * 0.165);
      const clipW = Math.round(LOGICAL_W * 0.715);

      ctx.save();
      ctx.beginPath();
      ctx.rect(clipX, tickerY, clipW, tickerH);
      ctx.clip();

      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      const textWidth = ctx.measureText(TICKER_TEXT).width;
      const scrollPx = (elapsedSec * 58) % textWidth;
      const textY = tickerY + tickerH / 2 + 0.5;

      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(69, 10, 10, 0.85)';
      ctx.fillStyle = '#FFFFFF';
      for (let ox = clipX - scrollPx; ox < clipX + clipW + textWidth; ox += textWidth) {
        ctx.strokeText(TICKER_TEXT, ox, textY);
        ctx.fillText(TICKER_TEXT, ox, textY);
      }
      ctx.restore();

      // Subtítulo discreto fixo na faixa azul marinho abaixo
      const subY = Math.round(LOGICAL_H * 0.919);
      ctx.save();
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
      ctx.fillText('JORNAL DE TÓQUIO  •  EDIÇÃO DA MANHÃ', clipX, subY);
      ctx.restore();

      // 4. Indicador piscando "● AO VIVO" no canto superior esquerdo dentro da tela da TV
      const liveBlink = Math.floor(elapsedSec * 2) % 2 === 0;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(14, 12, 82, 22, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = liveBlink ? '#EF4444' : 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.arc(26, 23, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('AO VIVO', 36, 23.5);
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="absolute inset-x-0 top-[clamp(10px,5.5cqh,42px)] z-30 flex justify-center px-3 pointer-events-none">
      <div className="w-[clamp(280px,46cqw,500px)] rounded-2xl bg-[#11172A]/96 border-[3px] border-slate-500/85 shadow-[0_16px_44px_rgba(0,0,0,0.85)] p-[clamp(5px,0.9cqw,9px)] pointer-events-auto">
        <div className="flex items-center justify-between gap-2 mb-1 px-1">
          <div className="flex items-center gap-1.5">
            <Tv className="w-3.5 h-3.5 text-sky-300" />
            <span className="font-mono text-[clamp(9px,1.5cqh,11px)] font-bold tracking-wider text-sky-200 uppercase">
              TV · Jornal de Tóquio
            </span>
          </div>
          <span className="text-[clamp(8px,1.3cqh,9.5px)] font-mono font-bold text-slate-300/90 uppercase tracking-wider">
            Canal 07
          </span>
        </div>

        <div className="relative w-full aspect-[16/9] rounded-lg overflow-hidden border-2 border-slate-700 bg-[#0B1B3A]">
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            aria-label="Transmissão animada do Jornal de Tóquio sobre as luzes no céu"
            className="w-full h-full block pixelated"
          />
        </div>
      </div>
    </div>
  );
};
