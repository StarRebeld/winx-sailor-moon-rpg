import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Sparkles } from 'lucide-react';
import {
  getProcessedGreenScreenTransformFrames,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  DETAILED_TRANSFORM_SEQUENCES,
  getDetailedTransformSteps,
  type DetailedTransformHeroId,
} from '../game/crownBasement';
import { synthAudio } from '../audio/synthAudio';

interface MagicParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  color: string;
  kind: 'star' | 'flame' | 'petal' | 'note';
}

interface ShockwaveRing {
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Ch4TransformSequenceOverlayProps {
  queue: DetailedTransformHeroId[];
  onComplete: () => void;
}

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

export const Ch4TransformSequenceOverlay: React.FC<Ch4TransformSequenceOverlayProps> = ({
  queue,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<MagicParticle[]>([]);
  const wavesRef = useRef<ShockwaveRing[]>([]);
  const flashRef = useRef(0);
  const [heroIdx, setHeroIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [, setAssetTick] = useState(0);
  const completedRef = useRef(false);

  const heroId = queue[Math.min(heroIdx, Math.max(0, queue.length - 1))];
  const def = DETAILED_TRANSFORM_SEQUENCES[heroId];
  const steps = getDetailedTransformSteps(heroId);
  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];

  const stepRef = useRef(currentStep);
  stepRef.current = currentStep;
  const defRef = useRef(def);
  defRef.current = def;

  // Preload all queued 6-frame transformation strips
  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
    for (const id of queue) {
      const seq = DETAILED_TRANSFORM_SEQUENCES[id];
      getProcessedGreenScreenTransformFrames(
        seq.cacheKey,
        seq.sheetUrl,
        seq.rows,
        seq.cols,
        seq.rowIndex
      );
    }
    return unsub;
  }, [queue]);

  // Helper to spawn themed transformation particles & shockwave rings
  const burstEffects = (isBig = false) => {
    const seq = defRef.current;
    const cx = LOGICAL_W / 2;
    const cy = LOGICAL_H / 2 + 12;
    const count = isBig ? 34 : 18;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * (isBig ? 230 : 145);
      const color =
        i % 3 === 0
          ? seq.sparkleColor
          : i % 2 === 0
          ? seq.primaryColor
          : seq.secondaryColor;
      particlesRef.current.push({
        x: cx + Math.cos(ang) * (isBig ? 28 : 16),
        y: cy + Math.sin(ang) * (isBig ? 36 : 22),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (seq.particleKind === 'flame' ? 55 : 22),
        size: (isBig ? 7 : 5) + Math.random() * 6,
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 5,
        color,
        kind: seq.particleKind,
      });
    }
    wavesRef.current.push({
      r: 24,
      maxR: isBig ? 340 : 215,
      life: 0.6,
      maxLife: 0.6,
      color: isBig ? seq.primaryColor : seq.secondaryColor,
    });
  };

  // Trigger per-frame timer, SFX, flash, and particle burst
  useEffect(() => {
    if (queue.length === 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
      return;
    }

    if (currentStep.flash) {
      flashRef.current = currentStep.frameIndex === 5 ? 0.85 : 0.58;
    }
    if (currentStep.wave) {
      burstEffects(currentStep.frameIndex === 2 || currentStep.frameIndex === 5);
    }
    if (currentStep.sfx) {
      synthAudio.playSfx(currentStep.sfx);
    }

    const timer = window.setTimeout(() => {
      if (stepIdx + 1 < steps.length) {
        setStepIdx((s) => s + 1);
      } else if (heroIdx + 1 < queue.length) {
        setHeroIdx((h) => h + 1);
        setStepIdx(0);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, currentStep.durationMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroIdx, stepIdx, queue.length]);

  // 60fps canvas animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = now / 1000;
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

      const seq = defRef.current;
      const step = stepRef.current;
      const cx = LOGICAL_W / 2;
      const cy = LOGICAL_H / 2 + 16;

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Deep magical backdrop tinted to heroine's transformation palette
      const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 760);
      bg.addColorStop(0, `${seq.primaryColor}40`);
      bg.addColorStop(0.45, `${seq.secondaryColor}28`);
      bg.addColorStop(1, 'rgba(6, 9, 26, 0.96)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Rotating starlight rays behind the transforming heroine
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.48);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = i % 2 === 0 ? `${seq.primaryColor}1E` : `${seq.sparkleColor}18`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-34, -560);
        ctx.lineTo(34, -560);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Magic circle beneath feet
      ctx.save();
      ctx.translate(cx, cy + 168);
      ctx.scale(1, 0.28);
      ctx.strokeStyle = `${seq.primaryColor}CC`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 145 + Math.sin(t * 4) * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `${seq.sparkleColor}AA`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Expanding shockwave rings
      for (let i = wavesRef.current.length - 1; i >= 0; i--) {
        const w = wavesRef.current[i];
        w.life -= dt;
        if (w.life <= 0) {
          wavesRef.current.splice(i, 1);
          continue;
        }
        const p = 1 - w.life / w.maxLife;
        const r = 24 + (w.maxR - 24) * (1 - Math.pow(1 - p, 3));
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 8 * (1 - p) + 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw current 6-frame transformation sprite with razor-sharp wing-safe transparency
      const frames = getProcessedGreenScreenTransformFrames(
        seq.cacheKey,
        seq.sheetUrl,
        seq.rows,
        seq.cols,
        seq.rowIndex
      );
      const frame = frames?.[step.frameIndex];
      if (frame) {
        const targetH = step.frameIndex === 5 ? 368 : 344;
        const aspect = frame.width / Math.max(1, frame.height);
        const popScale = step.frameIndex === 5 ? 1.04 + Math.sin(t * 5) * 0.015 : 1 + Math.sin(t * 9) * 0.012;
        const dh = targetH * popScale;
        const dw = dh * aspect;
        const floatY = step.frameIndex >= 2 ? -Math.abs(Math.sin(t * 3.8)) * 12 : 0;

        ctx.save();
        ctx.translate(cx, cy + 162 + floatY);
        ctx.imageSmoothingEnabled = false;
        ctx.shadowColor = step.frameIndex >= 4 ? seq.primaryColor : seq.sparkleColor;
        ctx.shadowBlur = step.frameIndex === 5 ? 32 : 22;
        ctx.drawImage(frame, -dw / 2, -dh, dw, dh);
        ctx.restore();
      }

      // Ambient drifting sparkle particles
      if (Math.random() < 0.45 && particlesRef.current.length < 110) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 60 + Math.random() * 140;
        particlesRef.current.push({
          x: cx + Math.cos(ang) * rad,
          y: cy + Math.sin(ang) * rad + 20,
          vx: (Math.random() - 0.5) * 45,
          vy: -35 - Math.random() * 55,
          size: 4 + Math.random() * 5,
          life: 0.9 + Math.random() * 0.5,
          maxLife: 1.4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 4,
          color: Math.random() < 0.5 ? seq.sparkleColor : seq.primaryColor,
          kind: seq.particleKind,
        });
      }

      // Update & draw particles (star / flame / petal)
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life -= dt;
        if (p.life <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        const alpha = Math.max(0, p.life / p.maxLife);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.kind === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'flame') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size);
          ctx.fill();
        } else if (p.kind === 'note') {
          ctx.beginPath();
          ctx.ellipse(-p.size * 0.25, p.size * 0.35, p.size * 0.45, p.size * 0.32, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(p.size * 0.08, -p.size * 0.85, Math.max(2, p.size * 0.2), p.size * 1.15);
          ctx.beginPath();
          ctx.moveTo(p.size * 0.08, -p.size * 0.85);
          ctx.quadraticCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.72, -p.size * 0.12);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(2, p.size * 0.22);
          ctx.stroke();
        } else {
          // 4-point star
          const s = p.size;
          const k = s * 0.3;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(k, -k);
          ctx.lineTo(s, 0);
          ctx.lineTo(k, k);
          ctx.lineTo(0, s);
          ctx.lineTo(-k, k);
          ctx.lineTo(-s, 0);
          ctx.lineTo(-k, -k);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Flash decay
      if (flashRef.current > 0.01) {
        flashRef.current = Math.max(0, flashRef.current - dt * 2.6);
        ctx.fillStyle = `rgba(255, 252, 240, ${flashRef.current * 0.72})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (!def) return null;

  return (
    <div
      className="absolute inset-0 z-50 overflow-hidden bg-[#050816]/92 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Transformação de ${def.heroName}`}
    >
      <canvas
        ref={canvasRef}
        width={LOGICAL_W}
        height={LOGICAL_H}
        className="w-full h-full block object-cover"
      />

      {/* Top banner */}
      <div className="absolute top-3 inset-x-4 flex items-start justify-between gap-2 pointer-events-none">
        <div className="rounded-xl bg-[#0B0F26]/90 border border-[#E5C97B]/65 px-3.5 py-2 shadow-xl">
          <div className="flex items-center gap-1.5 text-[10.5px] font-black tracking-widest uppercase text-[#FACC15]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{def.subtitle}</span>
          </div>
          <div className="text-sm sm:text-lg font-black text-white leading-tight">
            {def.title}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!completedRef.current) {
              completedRef.current = true;
              onComplete();
            }
          }}
          aria-label="Avançar ou pular cena"
          className="pointer-events-auto min-h-[34px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F26]/92 hover:bg-amber-400/20 border border-amber-300/60 text-amber-100 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-lg touch-manipulation"
        >
          <FastForward className="w-3.5 h-3.5 text-amber-300" />
          Avançar &gt;&gt;
        </button>
      </div>

      {/* Bottom 6-frame progress strip */}
      <div className="absolute bottom-4 inset-x-0 flex flex-col items-center gap-1.5 pointer-events-none">
        <div className="flex items-center gap-2 rounded-full bg-[#0B0F26]/85 border border-white/20 px-3.5 py-1.5 shadow-lg">
          {steps.map((s) => {
            const active = s.frameIndex === currentStep.frameIndex;
            const past = s.frameIndex < currentStep.frameIndex;
            return (
              <span
                key={s.frameIndex}
                className="w-2.5 h-2.5 rounded-full transition-all"
                style={{
                  backgroundColor: active
                    ? def.primaryColor
                    : past
                    ? def.secondaryColor
                    : 'rgba(148,163,184,0.35)',
                  transform: active ? 'scale(1.35)' : 'scale(1)',
                  boxShadow: active ? `0 0 10px ${def.primaryColor}` : 'none',
                }}
              />
            );
          })}
          <span className="ml-1 text-[11px] font-mono-nums font-bold text-slate-200">
            Quadro {currentStep.frameIndex + 1}/6
          </span>
        </div>
      </div>
    </div>
  );
};
