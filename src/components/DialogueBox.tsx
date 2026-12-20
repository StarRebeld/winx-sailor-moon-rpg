import React, { useEffect, useState } from 'react';
import { ChevronRight, FastForward } from 'lucide-react';
import type { PrologueBeat } from '../game/types';
import { PortraitAvatar } from './PortraitAvatar';
import { shouldPlayDialogueBlip } from '../audio/audioProfiles';
import { synthAudio } from '../audio/synthAudio';

interface DialogueBoxProps {
  beat: PrologueBeat;
  stepIndex: number;
  totalSteps: number;
  speed: 'normal' | 'fast';
  onAdvance: () => void;
  onSkip: () => void;
  skipLabel?: string;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  beat,
  stepIndex,
  totalSteps,
  speed,
  onAdvance,
  onSkip,
  skipLabel = 'Pular Prólogo',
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
      setVisibleChars((prev) => {
        const next = Math.min(fullText.length, prev + 2);
        if (shouldPlayDialogueBlip(fullText, prev, next)) {
          synthAudio.playVoiceBlip(beat.speakerId);
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [beat.id, beat.speakerId, fullText, hasText, isFinished, speed]);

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
    ? 'w-[clamp(38px,11.5cqh,74px)] h-[clamp(38px,11.5cqh,74px)]'
    : 'w-[clamp(42px,12.5cqh,80px)] h-[clamp(42px,12.5cqh,80px)]';

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 w-full max-w-full box-border px-[clamp(8px,1.4cqw,16px)] pb-[clamp(5px,0.9cqh,9px)] pointer-events-none flex flex-col justify-end gap-[clamp(3px,0.6cqh,6px)]">
      {/* Barra superior discreta da caixa de cena: indicador de cena + Pular Prólogo */}
      <div className="w-full max-w-[min(96cqw,1024px)] mx-auto box-border flex items-center justify-between gap-2 pointer-events-auto shrink-0">
        <span className="min-w-0 truncate px-[clamp(7px,1cqw,11px)] py-[clamp(2px,0.4cqh,4px)] rounded-md bg-[#0D1026]/86 border border-purple-400/35 text-[clamp(8.5px,1.5cqh,11px)] font-semibold text-amber-100/95 shadow leading-none">
          {sceneLabel}
        </span>
        <button
          type="button"
          onClick={onSkip}
          className="h-[clamp(18px,3.2cqh,25px)] px-[clamp(8px,1.1cqw,12px)] rounded-lg bg-[#0D1026]/88 hover:bg-[#191F45] border border-amber-300/35 text-amber-100 text-[clamp(8.5px,1.5cqh,11px)] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
        >
          <FastForward className="w-[clamp(10px,1.65cqh,13px)] h-[clamp(10px,1.65cqh,13px)] text-amber-300 shrink-0" />
          <span>{skipLabel}</span>
        </button>
      </div>

      {/* Em gatilhos visuais sem fala (Triggers 3, 5, 9), mantém apenas a cena cinematográfica limpa */}
      {hasText && (
        <div className="relative w-full max-w-[min(96cqw,1024px)] mx-auto box-border flex items-end gap-[clamp(6px,1cqw,12px)] pointer-events-auto shrink-0">
          {/* Retrato HD compacto proporcional à altura da caixa */}
          <div
            className={`${leftPortraitSizeClass} rounded-xl overflow-hidden border-2 shadow-[0_8px_22px_rgba(0,0,0,0.72)] shrink-0 ${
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
            className={`flex-1 min-w-0 max-w-full box-border text-left rounded-xl border px-[clamp(10px,1.4cqw,16px)] pt-[clamp(7px,1.2cqh,10px)] pb-[clamp(5px,0.9cqh,8px)] shadow-[0_10px_26px_rgba(0,0,0,0.75)] transition-colors cursor-pointer ${
              isEnemy
                ? 'bg-[#180D2B]/92 border-fuchsia-400/50 hover:border-fuchsia-300'
                : 'bg-[#0C112B]/92 border-amber-300/45 hover:border-amber-300/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-[clamp(2px,0.4cqh,4px)] min-w-0">
              <div className="flex items-baseline gap-2 min-w-0 flex-1 overflow-hidden">
                <span
                  className={`font-display text-[clamp(9.5px,1.9cqh,14px)] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 leading-tight ${
                    isEnemy ? 'text-fuchsia-300' : 'text-amber-300'
                  }`}
                >
                  {beat.speakerName}
                </span>
                <span className="text-[clamp(8px,1.45cqh,10.5px)] text-slate-300/80 truncate min-w-0 hidden sm:inline">
                  {beat.speakerTitle}
                </span>
              </div>
              <span className="text-[clamp(8.5px,1.5cqh,10.5px)] font-mono-nums text-slate-400 shrink-0 leading-none">
                {stepIndex + 1}/{totalSteps}
              </span>
            </div>

            <p
              className="w-full max-w-full max-h-[14cqh] overflow-y-auto pt-[1px] text-[clamp(9.5px,1.85cqh,13px)] text-slate-100 leading-[1.3] min-h-[clamp(16px,3.2cqh,26px)] whitespace-normal break-words"
              style={{ overflowWrap: 'break-word', wordBreak: 'normal' }}
            >
              {fullText.slice(0, visibleChars)}
            </p>

            <div className="flex items-center justify-end gap-1 mt-[clamp(2px,0.45cqh,4px)] text-[clamp(8.5px,1.5cqh,11px)] font-semibold text-amber-200 leading-none">
              <span>{isFinished ? 'Continuar' : 'Avançar texto'}</span>
              <ChevronRight className="w-[clamp(10px,1.7cqh,13px)] h-[clamp(10px,1.7cqh,13px)] shrink-0" />
            </div>
          </button>

          {beat.reactionPortrait && (
            <div
              className="w-[clamp(38px,11.5cqh,74px)] h-[clamp(38px,11.5cqh,74px)] rounded-xl overflow-hidden border-2 border-fuchsia-400/80 bg-[#150A24] shadow-[0_8px_22px_rgba(168,85,247,0.45)] shrink-0"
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
