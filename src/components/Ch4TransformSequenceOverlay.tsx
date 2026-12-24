import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SkipForward } from 'lucide-react';
import {
  getProcessedGreenScreenTransformFrames,
  getProcessedTransformFrames,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  getUniversalTransformSteps,
  UNIVERSAL_TRANSFORM_SEQUENCES,
  type TransformParticleKind,
  type UniversalTransformHeroId,
  type UniversalTransformSequenceDef,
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
  kind: TransformParticleKind;
}

interface ShockwaveRing {
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Ch4TransformSequenceOverlayProps {
  queue: UniversalTransformHeroId[];
  onComplete: () => void;
}

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

function loadSequenceFrames(seq: UniversalTransformSequenceDef): HTMLCanvasElement[] | null {
  if (seq.sourceKind === 'green_screen') {
    return getProcessedGreenScreenTransformFrames(
      seq.cacheKey,
      seq.sheetUrl,
      seq.rows,
      seq.cols,
      seq.rowIndex
    );
  }
  return getProcessedTransformFrames(
    seq.cacheKey,
    seq.sheetUrl,
    seq.rows,
    seq.cols,
    seq.preserveBackdrop
  );
}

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
  const [assetTick, setAssetTick] = useState(0);
  const completedRef = useRef(false);
  const mountedAtRef = useRef(performance.now());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  const heroId = queue[Math.min(heroIdx, Math.max(0, queue.length - 1))];
  const def = heroId ? UNIVERSAL_TRANSFORM_SEQUENCES[heroId] : undefined;
  const steps = heroId ? getUniversalTransformSteps(heroId) : [];
  const currentStep = steps[Math.min(stepIdx, Math.max(0, steps.length - 1))];

  const stepRef = useRef(currentStep);
  stepRef.current = currentStep;
  const defRef = useRef(def);
  defRef.current = def;

  // Reset indices if a new queue reference is supplied
  useEffect(() => {
    completedRef.current = false;
    mountedAtRef.current = performance.now();
    setHeroIdx(0);
    setStepIdx(0);
  }, [queue]);

  // Fast-skip via Escape / Enter / Space
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        finishImmediately();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [finishImmediately]);

  // Preload all queued transformation sheets immediately so civil → battle frames play smoothly
  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
    for (const id of queue) {
      const seq = UNIVERSAL_TRANSFORM_SEQUENCES[id];
      if (seq) loadSequenceFrames(seq);
    }
    return unsub;
  }, [queue]);

  // Helper to spawn themed transformation particles & shockwave rings
  const burstEffects = (isBig = false) => {
    const seq = defRef.current;
    if (!seq) return;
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
        vy:
          Math.sin(ang) * spd -
          (seq.particleKind === 'flame' ? 55 : seq.particleKind === 'water' ? -15 : 22),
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
    if (queue.length === 0 || !def || !currentStep) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      return;
    }

    // Briefly wait for frame 0 decoding before starting the timer so the civil pose is always visible
    const loaded = loadSequenceFrames(def);
    if (stepIdx === 0 && !loaded) {
      const waitFallback = window.setTimeout(() => {
        if (stepIdx + 1 < steps.length) {
          setStepIdx(1);
        } else if (heroIdx + 1 < queue.length) {
          setHeroIdx((h) => h + 1);
          setStepIdx(0);
        } else if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }, 900);
      return () => window.clearTimeout(waitFallback);
    }

    const lastFrameIdx = Math.max(0, steps.length - 1);
    const midPeakIdx = Math.max(1, Math.floor(steps.length / 2) - 1);

    if (currentStep.flash) {
      flashRef.current = currentStep.frameIndex === lastFrameIdx ? 0.85 : 0.58;
    }
    if (currentStep.wave) {
      burstEffects(
        currentStep.frameIndex === midPeakIdx || currentStep.frameIndex === lastFrameIdx
      );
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
        onCompleteRef.current();
      }
    }, currentStep.durationMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroIdx, stepIdx, queue, assetTick]);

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
      if (!seq || !step) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const cx = LOGICAL_W / 2;
      const cy = LOGICAL_H / 2 + 16;
      const lastIdx = Math.max(1, seq.frameCount - 1);
      const isFinalFrame = step.frameIndex >= lastIdx;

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

      // Draw current civil → battle transformation frame
      const frames = loadSequenceFrames(seq);
      const frame = frames?.[Math.min(step.frameIndex, Math.max(0, frames.length - 1))];
      if (frame) {
        const targetH = isFinalFrame ? 368 : 344;
        const aspect = frame.width / Math.max(1, frame.height);
        const popScale = isFinalFrame
          ? 1.04 + Math.sin(t * 5) * 0.015
          : 1 + Math.sin(t * 9) * 0.012;
        const dh = targetH * popScale;
        const dw = dh * aspect;
        const floatY = step.frameIndex >= Math.max(1, Math.floor(seq.frameCount / 3))
          ? -Math.abs(Math.sin(t * 3.8)) * 12
          : 0;

        ctx.save();
        ctx.translate(cx, cy + 162 + floatY);
        if (seq.preserveBackdrop === true) {
          // Soft rounded halo frame for painted-backdrop transformation cells (e.g., Sailor Jupiter)
          const rx = -dw / 2;
          const ry = -dh;
          const rad = 28;
          ctx.shadowColor = isFinalFrame ? seq.primaryColor : seq.sparkleColor;
          ctx.shadowBlur = isFinalFrame ? 34 : 22;
          ctx.beginPath();
          ctx.roundRect(rx, ry, dw, dh, rad);
          ctx.fillStyle = `${seq.primaryColor}33`;
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(frame, rx, ry, dw, dh);
          ctx.restore();
          ctx.lineWidth = 4;
          ctx.strokeStyle = isFinalFrame ? seq.primaryColor : seq.sparkleColor;
          ctx.stroke();
        } else {
          ctx.imageSmoothingEnabled = false;
          ctx.shadowColor = step.frameIndex >= lastIdx - 1 ? seq.primaryColor : seq.sparkleColor;
          ctx.shadowBlur = isFinalFrame ? 32 : 22;
          ctx.drawImage(frame, -dw / 2, -dh, dw, dh);
        }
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

      // Update & draw themed particles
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
        } else if (p.kind === 'water') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.1);
          ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.1, p.size * 0.85, p.size, 0, p.size);
          ctx.bezierCurveTo(-p.size * 0.85, p.size, -p.size * 0.85, -p.size * 0.1, 0, -p.size * 1.1);
          ctx.fill();
        } else if (p.kind === 'lightning') {
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(s * 0.15, -s * 1.2);
          ctx.lineTo(-s * 0.55, s * 0.05);
          ctx.lineTo(s * 0.05, s * 0.05);
          ctx.lineTo(-s * 0.25, s * 1.2);
          ctx.lineTo(s * 0.55, -s * 0.12);
          ctx.lineTo(-s * 0.05, -s * 0.12);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'digital') {
          const s = p.size;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.5, s * 0.22);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k;
            const hx = Math.cos(a) * s;
            const hy = Math.sin(a) * s;
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();
        } else if (p.kind === 'note') {
          ctx.beginPath();
          ctx.ellipse(
            -p.size * 0.25,
            p.size * 0.35,
            p.size * 0.45,
            p.size * 0.32,
            -0.35,
            0,
            Math.PI * 2
          );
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
      className="absolute inset-0 z-50 overflow-hidden bg-[#050816]/92 select-none cursor-pointer"
      role="dialog"
      aria-modal="true"
      aria-label={`Transformação de ${def.heroName}`}
      onClick={() => {
        if (performance.now() - mountedAtRef.current < 220) return;
        finishImmediately();
      }}
    >
      <canvas
        ref={canvasRef}
        width={LOGICAL_W}
        height={LOGICAL_H}
        className="w-full h-full block object-cover"
      />

      {/* Icon-only fast-skip button (keeps transformation canvas 100% text-free) */}
      <button
        type="button"
        aria-label="Pular transformação"
        onClick={(e) => {
          e.stopPropagation();
          finishImmediately();
        }}
        className="absolute top-3 right-3 z-10 min-h-[40px] min-w-[40px] rounded-full bg-[#090D24]/70 hover:bg-[#172152]/90 border border-amber-300/60 text-amber-100 flex items-center justify-center shadow-lg backdrop-blur-sm transition-all active:scale-95 cursor-pointer"
      >
        <SkipForward className="w-4 h-4 shrink-0" />
      </button>
    </div>
  );
};
