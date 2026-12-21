import React, { useEffect, useRef, useState } from 'react';

interface AnimatedStatBarProps {
  /** Identity of the unit so switching selected units resets instantly without pulsing. */
  unitKey: string;
  kind: 'hp' | 'mp';
  value: number;
  max: number;
  /** Bar track height class (e.g. "h-2" or "h-1.5"). */
  heightClass?: string;
  /** Optional override for fill gradient class. */
  fillClassName?: string;
  /** Optional callback fired when HP drops (useful for pulsing the parent card). */
  onDelta?: (delta: number) => void;
}

type PulseKind = 'none' | 'loss' | 'gain';

export const AnimatedStatBar: React.FC<AnimatedStatBarProps> = ({
  unitKey,
  kind,
  value,
  max,
  heightClass = 'h-2',
  fillClassName,
  onDelta,
}) => {
  const safeMax = Math.max(1, max);
  const clampedPct = Math.max(0, Math.min(100, (value / safeMax) * 100));

  const [trailPct, setTrailPct] = useState(clampedPct);
  const [pulse, setPulse] = useState<PulseKind>('none');

  const prevRef = useRef<{ unitKey: string; value: number; pct: number }>({
    unitKey,
    value,
    pct: clampedPct,
  });
  const trailTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const pulseRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (pulseRafRef.current !== null) window.cancelAnimationFrame(pulseRafRef.current);
    };
  }, []);

  useEffect(() => {
    const prev = prevRef.current;

    if (prev.unitKey !== unitKey) {
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (pulseRafRef.current !== null) window.cancelAnimationFrame(pulseRafRef.current);
      setTrailPct(clampedPct);
      setPulse('none');
      prevRef.current = { unitKey, value, pct: clampedPct };
      return;
    }

    const delta = value - prev.value;
    if (delta === 0) {
      prevRef.current = { unitKey, value, pct: clampedPct };
      return;
    }

    if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    if (pulseRafRef.current !== null) window.cancelAnimationFrame(pulseRafRef.current);

    const nextPulse: PulseKind = delta < 0 ? 'loss' : 'gain';

    if (delta < 0) {
      // Keep the delayed ghost trail at the previous higher percentage, then glide down
      setTrailPct(Math.max(prev.pct, clampedPct));
      trailTimerRef.current = window.setTimeout(() => {
        setTrailPct(clampedPct);
        trailTimerRef.current = null;
      }, 220);
    } else {
      setTrailPct(clampedPct);
    }

    // Briefly clear then reapply the pulse class on next frame so rapid hits retrigger keyframes without remounting width bars
    setPulse('none');
    pulseRafRef.current = window.requestAnimationFrame(() => {
      setPulse(nextPulse);
      pulseRafRef.current = null;
    });

    pulseTimerRef.current = window.setTimeout(() => {
      setPulse('none');
      pulseTimerRef.current = null;
    }, 580);

    onDelta?.(delta);
    prevRef.current = { unitKey, value, pct: clampedPct };
  }, [unitKey, value, clampedPct, onDelta]);

  const isCriticalHp = kind === 'hp' && value > 0 && clampedPct <= 30;

  const defaultFill =
    kind === 'hp'
      ? isCriticalHp
        ? 'bg-gradient-to-r from-rose-600 via-rose-500 to-amber-400'
        : 'bg-gradient-to-r from-emerald-500 to-emerald-300'
      : 'bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-300';

  const trailColor =
    kind === 'hp'
      ? 'bg-gradient-to-r from-rose-400/90 to-amber-200/85'
      : 'bg-gradient-to-r from-cyan-200/80 to-white/75';

  const pulseClass =
    pulse === 'loss'
      ? kind === 'hp'
        ? 'animate-bar-damage-pulse'
        : 'animate-bar-mp-spend-pulse'
      : pulse === 'gain'
      ? kind === 'hp'
        ? 'animate-bar-heal-pulse'
        : 'animate-bar-mp-gain-pulse'
      : isCriticalHp
      ? 'animate-hp-critical-pulse'
      : '';

  return (
    <div
      className={`relative flex-1 ${heightClass} bg-slate-950/85 rounded-full overflow-hidden ${pulseClass}`}
    >
      {/* Delayed drain trail (visible when HP/MP drops) */}
      <div
        className={`absolute inset-y-0 left-0 rounded-full ${trailColor} transition-[width] duration-700 ease-out`}
        style={{ width: `${trailPct}%` }}
      />
      {/* Actual smooth fill */}
      <div
        className={`absolute inset-y-0 left-0 rounded-full ${
          fillClassName ?? defaultFill
        } transition-[width] duration-300 ease-out`}
        style={{ width: `${clampedPct}%` }}
      />
      {/* Subtle sheen highlight when healing or regenerating MP */}
      {pulse === 'gain' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/45 to-transparent pointer-events-none"
        />
      )}
    </div>
  );
};
