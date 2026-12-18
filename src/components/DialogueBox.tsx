import React, { useEffect, useState } from 'react';
import { ChevronRight, FastForward } from 'lucide-react';
import type { PrologueBeat } from '../game/types';
import { PortraitAvatar } from './PortraitAvatar';

interface DialogueBoxProps {
  beat: PrologueBeat;
  stepIndex: number;
  totalSteps: number;
  speed: 'normal' | 'fast';
  onAdvance: () => void;
  onSkip: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  beat,
  stepIndex,
  totalSteps,
  speed,
  onAdvance,
  onSkip,
}) => {
  const [visibleChars, setVisibleChars] = useState(0);
  const fullText = beat.text;
  const hasText = fullText.length > 0;
  const isFinished = !hasText || visibleChars >= fullText.length;

  useEffect(() => {
    setVisibleChars(0);
  }, [beat.id]);

  useEffect(() => {
    if (!hasText || isFinished) return;
    const intervalMs = speed === 'fast' ? 12 : 24;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => Math.min(fullText.length, prev + 2));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [beat.id, fullText.length, hasText, isFinished, speed]);

  const handleBoxClick = () => {
    if (!hasText) return;
    if (!isFinished) {
      setVisibleChars(fullText.length);
    } else {
      onAdvance();
    }
  };

  const isEnemy = beat.faction === 'enemy';
  const hasDualPortraits = Boolean(beat.reactionPortrait);
  const sceneLabel =
    beat.sceneId === 'castelo_beryl'
      ? 'Cena 2 · Castelo da Rainha Beryl'
      : 'Cena 1 · Salão Dourado da Galática';

  const leftPortraitSizeClass = hasDualPortraits
    ? 'w-[76px] h-[76px] sm:w-[96px] sm:h-[96px] md:w-[115px] md:h-[115px] max-w-[min(22vw,115px)] max-h-[115px]'
    : 'w-20 h-24 sm:w-24 sm:h-28 md:w-32 md:h-36';

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 w-full max-w-full box-border overflow-hidden p-2 sm:p-3.5 pointer-events-none">
      {/* Barra superior discreta da caixa de cena: indicador de cena + Pular Prólogo */}
      <div className="w-full max-w-5xl mx-auto box-border flex items-center justify-between gap-2 mb-1.5 pointer-events-auto">
        <span className="min-w-0 truncate px-2.5 py-1 rounded-lg bg-[#0D1026]/88 border border-purple-400/30 text-[11px] font-semibold text-amber-100/90 shadow">
          {sceneLabel}
        </span>
        <button
          type="button"
          onClick={onSkip}
          className="min-h-[34px] sm:min-h-[40px] px-3 sm:px-3.5 py-1 rounded-xl bg-[#0D1026]/92 hover:bg-[#191F45] border border-amber-300/35 text-amber-100 text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
        >
          <FastForward className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Pular Prólogo</span>
        </button>
      </div>

      {/* Em gatilhos visuais sem fala (Triggers 3, 5, 9), mantém apenas a cena cinematográfica limpa */}
      {hasText && (
        <div className="relative w-full max-w-5xl mx-auto box-border flex items-end gap-2 sm:gap-3 pointer-events-auto overflow-hidden">
          {/* Retrato HD fixo à esquerda bem proporcionado (<= 22% / 115px em diálogos duplos) */}
          <div
            className={`${leftPortraitSizeClass} rounded-xl sm:rounded-2xl overflow-hidden border-2 shadow-[0_10px_28px_rgba(0,0,0,0.72)] shrink-0 ${
              isEnemy
                ? 'border-fuchsia-400/75 bg-[#150A24]'
                : 'border-amber-300/80 bg-[#0B0E22]'
            }`}
          >
            <PortraitAvatar
              templateId={beat.speakerId}
              name={beat.speakerName}
              mood={beat.portraitMood ?? 'neutral'}
            />
          </div>

          <button
            type="button"
            onClick={handleBoxClick}
            className={`flex-1 min-w-0 max-w-full box-border overflow-hidden text-left rounded-xl sm:rounded-2xl border px-3 py-2 sm:px-4 sm:py-3 shadow-[0_12px_32px_rgba(0,0,0,0.75)] transition-colors cursor-pointer ${
              isEnemy
                ? 'bg-[#180D2B]/95 border-fuchsia-400/50 hover:border-fuchsia-300'
                : 'bg-[#0C112B]/95 border-amber-300/45 hover:border-amber-300/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
              <div className="flex items-baseline gap-2 min-w-0 flex-1 overflow-hidden">
                <span
                  className={`font-display text-xs sm:text-sm md:text-base font-bold uppercase tracking-wide whitespace-nowrap shrink-0 ${
                    isEnemy ? 'text-fuchsia-300' : 'text-amber-300'
                  }`}
                >
                  {beat.speakerName}
                </span>
                <span className="text-[10px] sm:text-[11px] text-slate-300/80 truncate min-w-0 hidden sm:inline">
                  {beat.speakerTitle}
                </span>
              </div>
              <span className="text-[11px] font-mono-nums text-slate-400 shrink-0">
                {stepIndex + 1}/{totalSteps}
              </span>
            </div>

            <p
              className="w-full max-w-full text-xs sm:text-sm text-slate-100 leading-snug sm:leading-relaxed min-h-[34px] sm:min-h-[42px] whitespace-normal break-words"
              style={{ overflowWrap: 'break-word', wordBreak: 'normal' }}
            >
              {fullText.slice(0, visibleChars)}
            </p>

            <div className="flex items-center justify-end gap-1 mt-1 text-[11px] sm:text-xs font-semibold text-amber-200">
              <span>{isFinished ? 'Continuar' : 'Avançar texto'}</span>
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </div>
          </button>

          {beat.reactionPortrait && (
            <div
              className="w-[76px] h-[76px] sm:w-[96px] sm:h-[96px] md:w-[115px] md:h-[115px] max-w-[min(22vw,115px)] max-h-[115px] rounded-xl sm:rounded-2xl overflow-hidden border-2 border-fuchsia-400/80 bg-[#150A24] shadow-[0_10px_28px_rgba(168,85,247,0.45)] shrink-0"
              aria-label={`Reação de ${beat.reactionPortrait.name}`}
            >
              <PortraitAvatar
                templateId={beat.reactionPortrait.templateId}
                name={beat.reactionPortrait.name}
                mood={beat.reactionPortrait.mood}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
