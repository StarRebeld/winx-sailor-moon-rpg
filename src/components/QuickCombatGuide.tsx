import React from 'react';
import { ChevronRight, FastForward, Sparkles } from 'lucide-react';
import { QUICK_COMBAT_GUIDE_STEPS } from '../game/achievements';
import { synthAudio } from '../audio/synthAudio';

interface QuickCombatGuideProps {
  stepIndex: number; // 0..2
  onNext: () => void;
  onSkip: () => void;
}

export const QuickCombatGuide: React.FC<QuickCombatGuideProps> = ({
  stepIndex,
  onNext,
  onSkip,
}) => {
  const step = QUICK_COMBAT_GUIDE_STEPS[stepIndex];
  if (!step) return null;

  const isLast = stepIndex >= QUICK_COMBAT_GUIDE_STEPS.length - 1;
  const posClass =
    stepIndex === 0
      ? 'top-[62px] left-3 sm:left-5'
      : stepIndex === 1
      ? 'top-[62px] right-3 sm:right-5'
      : 'bottom-[138px] left-1/2 -translate-x-1/2';

  return (
    <div
      className={`pointer-events-auto absolute z-40 w-[min(92vw,310px)] ${posClass}`}
      role="dialog"
      aria-label="Guia Rápido de Combate"
    >
      <div
        className="rounded-2xl bg-[#0B0F26]/95 border-2 p-3 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-sm space-y-2"
        style={{ borderColor: step.accent }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: step.accent }} />
            <span
              className="text-[10.5px] font-black uppercase tracking-wider truncate"
              style={{ color: step.accent }}
            >
              Guia Rápido {step.step}/3
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              synthAudio.playSfx('select');
              onSkip();
            }}
            className="text-[10.5px] font-bold text-slate-300 hover:text-white flex items-center gap-0.5 cursor-pointer shrink-0"
          >
            <FastForward className="w-3 h-3" />
            Pular Guia
          </button>
        </div>

        <div>
          <h4 className="text-xs sm:text-[13px] font-black text-amber-100 leading-snug">
            {step.title}
          </h4>
          <p className="text-[11.5px] text-slate-200 leading-relaxed mt-0.5">{step.body}</p>
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1">
            {QUICK_COMBAT_GUIDE_STEPS.map((s, idx) => (
              <span
                key={s.step}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex ? 'w-5' : 'w-1.5 bg-slate-600'
                }`}
                style={idx === stepIndex ? { backgroundColor: step.accent } : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              synthAudio.playSfx('select');
              onNext();
            }}
            className="px-2.5 py-1 rounded-lg bg-[#E5C97B] hover:brightness-110 text-[#0B0F26] text-[11px] font-black flex items-center gap-0.5 cursor-pointer"
          >
            {isLast ? 'Entendi!' : 'Próxima'}
            {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
