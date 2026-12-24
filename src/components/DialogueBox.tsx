import React, { useEffect, useState } from 'react';
import { ChevronRight, FastForward, Pause, Play, ScrollText } from 'lucide-react';
import type { PrologueBeat } from '../game/types';
import { PortraitAvatar } from './PortraitAvatar';
import { shouldPlayDialogueBlip } from '../audio/audioProfiles';
import { synthAudio } from '../audio/synthAudio';

interface DialogueBoxProps {
  beat: PrologueBeat;
  stepIndex: number;
  totalSteps: number;
  speed: 'normal' | 'fast';
  onToggleSpeed?: () => void;
  autoPlay?: boolean;
  isAutoPaused?: boolean;
  onToggleAutoPlay?: () => void;
  onOpenLog?: () => void;
  onAdvance: () => void;
  onSkip: () => void;
  skipLabel?: string;
  sceneLabel?: string;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  beat,
  stepIndex,
  totalSteps,
  speed,
  onToggleSpeed,
  autoPlay = false,
  isAutoPaused = false,
  onToggleAutoPlay,
  onOpenLog,
  onAdvance,
  onSkip,
  skipLabel = 'Pular Prólogo',
  sceneLabel: customSceneLabel,
}) => {
  const [visibleChars, setVisibleChars] = useState(0);
  const [localFast, setLocalFast] = useState(false);
  const effectiveSpeed: 'normal' | 'fast' = onToggleSpeed
    ? speed
    : localFast
    ? 'fast'
    : speed;
  const fullText = beat.text;
  const hasText = fullText.length > 0;
  const isFinished = !hasText || visibleChars >= fullText.length;

  useEffect(() => {
    setVisibleChars(0);
  }, [beat.id]);

  useEffect(() => {
    if (!hasText || isFinished) return;
    const intervalMs = effectiveSpeed === 'fast' ? 8 : 24;
    const stepChars = effectiveSpeed === 'fast' ? 4 : 2;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        const next = Math.min(fullText.length, prev + stepChars);
        if (shouldPlayDialogueBlip(fullText, prev, next)) {
          synthAudio.playVoiceBlip(beat.speakerId);
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [beat.id, beat.speakerId, fullText, hasText, isFinished, effectiveSpeed]);

  // Auto-play: avança após tempo proporcional ao tamanho da fala quando visível e sem pausa
  useEffect(() => {
    const shouldAutoAdvance =
      (!isAutoPaused && hasText && isFinished) && (autoPlay || (localFast && !onToggleSpeed));
    if (!shouldAutoAdvance) return;
    const rawDelay = Math.min(4800, Math.max(1500, 850 + fullText.length * 40));
    const delayMs = effectiveSpeed === 'fast' ? Math.max(260, Math.round(rawDelay * 0.35)) : rawDelay;
    const timer = window.setTimeout(() => {
      onAdvance();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    autoPlay,
    localFast,
    onToggleSpeed,
    isAutoPaused,
    hasText,
    isFinished,
    fullText.length,
    effectiveSpeed,
    onAdvance,
    beat.id,
  ]);

  const handleToggleSpeedClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    synthAudio.playSfx('select');
    if (onToggleSpeed) {
      onToggleSpeed();
    } else {
      setLocalFast((prev) => !prev);
    }
  };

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
    customSceneLabel ??
    (beat.sceneId === 'castelo_beryl'
      ? 'Cena 2 · Castelo da Rainha Beryl'
      : 'Cena 1 · Salão Dourado da Galática');

  const leftPortraitSizeClass = hasDualPortraits
    ? 'w-[clamp(56px,17cqh,96px)] h-[clamp(56px,17cqh,96px)]'
    : 'w-[clamp(62px,18.5cqh,106px)] h-[clamp(62px,18.5cqh,106px)]';

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 w-full max-w-full max-h-[34cqh] box-border px-[clamp(8px,1.4cqw,16px)] pb-[clamp(4px,0.8cqh,8px)] pointer-events-none flex flex-col justify-end gap-[clamp(2px,0.5cqh,5px)] animate-dialogue-in">
      {/* Barra superior discreta da caixa de cena: indicador + Velocidade + Auto + Log + Pular */}
      <div className="w-full max-w-[min(97cqw,1080px)] mx-auto box-border flex items-center justify-between gap-2 pointer-events-auto shrink-0">
        <span className="min-w-0 truncate px-[clamp(8px,1.1cqw,12px)] py-[clamp(3px,0.5cqh,5px)] rounded-md bg-[#0D1026]/90 border border-purple-400/40 text-[clamp(13px,2.1cqh,15px)] font-semibold text-amber-100/95 shadow leading-tight">
          {sceneLabel}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenLog && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLog();
              }}
              aria-label="Abrir histórico de falas"
              className="min-h-[clamp(26px,4.8cqh,34px)] px-[clamp(8px,1.1cqw,12px)] rounded-lg bg-[#0D1026]/92 hover:bg-[#191F45] border border-purple-300/45 text-purple-100 text-[clamp(12.5px,2cqh,14.5px)] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              <ScrollText className="w-[clamp(13px,2.1cqh,16px)] h-[clamp(13px,2.1cqh,16px)] text-purple-300 shrink-0" />
              <span>Log</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleSpeedClick}
            aria-pressed={effectiveSpeed === 'fast'}
            aria-label={effectiveSpeed === 'fast' ? 'Desativar avanço rápido 2x' : 'Ativar avanço rápido 2x'}
            title="Velocidade da cutscene (1× / 2×)"
            className={`min-h-[clamp(28px,5cqh,34px)] px-[clamp(8px,1.1cqw,11px)] rounded-lg border text-[clamp(12px,1.95cqh,14px)] font-mono-nums font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors touch-manipulation ${
              effectiveSpeed === 'fast'
                ? 'bg-amber-400/90 hover:bg-amber-300 border-amber-200 text-[#090B1A]'
                : 'bg-[#0D1026]/92 hover:bg-[#191F45] border-slate-400/45 text-slate-100'
            }`}
          >
            <FastForward className="w-[clamp(12px,1.95cqh,15px)] h-[clamp(12px,1.95cqh,15px)] shrink-0" />
            <span>{effectiveSpeed === 'fast' ? '2×' : '1×'}</span>
          </button>
          {onToggleAutoPlay && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAutoPlay();
              }}
              aria-pressed={autoPlay}
              aria-label={autoPlay ? 'Desativar avanço automático' : 'Ativar avanço automático'}
              className={`min-h-[clamp(28px,5cqh,34px)] px-[clamp(8px,1.1cqw,12px)] rounded-lg border text-[clamp(12px,1.95cqh,14px)] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors touch-manipulation ${
                autoPlay
                  ? 'bg-emerald-500/25 hover:bg-emerald-500/35 border-emerald-300/80 text-emerald-100'
                  : 'bg-[#0D1026]/92 hover:bg-[#191F45] border-slate-400/45 text-slate-100'
              }`}
            >
              {autoPlay ? (
                <Pause className="w-[clamp(12px,1.95cqh,15px)] h-[clamp(12px,1.95cqh,15px)] text-emerald-300 shrink-0" />
              ) : (
                <Play className="w-[clamp(12px,1.95cqh,15px)] h-[clamp(12px,1.95cqh,15px)] text-slate-300 shrink-0" />
              )}
              <span>Auto</span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSkip();
            }}
            className="min-h-[clamp(28px,5cqh,34px)] px-[clamp(9px,1.2cqw,14px)] rounded-lg bg-[#0D1026]/92 hover:bg-amber-400/20 border border-amber-300/55 text-amber-100 text-[clamp(12px,2cqh,14px)] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-lg touch-manipulation"
          >
            <FastForward className="w-[clamp(13px,2.1cqh,16px)] h-[clamp(13px,2.1cqh,16px)] text-amber-300 shrink-0" />
            <span>{skipLabel}</span>
          </button>
        </div>
      </div>

      {/* Em gatilhos visuais sem fala (Triggers 3, 5, 9), mantém apenas a cena cinematográfica limpa */}
      {hasText && (
        <div className="relative w-full max-w-[min(97cqw,1080px)] mx-auto box-border flex items-end gap-[clamp(7px,1.1cqw,14px)] pointer-events-auto shrink-0 min-h-0">
          {/* Retrato HD proporcional à altura da caixa */}
          <div
            key={`${beat.speakerId}-${beat.portraitMood ?? 'neutral'}`}
            className={`${leftPortraitSizeClass} rounded-xl overflow-hidden border-2 shadow-[0_8px_22px_rgba(0,0,0,0.72)] shrink-0 animate-dialogue-portrait-pop ${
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
            className={`flex-1 min-w-0 max-w-full max-h-[26cqh] box-border text-left rounded-xl border px-[clamp(11px,1.5cqw,18px)] pt-[clamp(6px,1.1cqh,9px)] pb-[clamp(5px,0.9cqh,8px)] shadow-[0_10px_26px_rgba(0,0,0,0.78)] transition-colors cursor-pointer flex flex-col ${
              isEnemy
                ? 'bg-[#180D2B]/94 border-fuchsia-400/55 hover:border-fuchsia-300'
                : 'bg-[#0C112B]/94 border-amber-300/50 hover:border-amber-300/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-[clamp(2px,0.4cqh,4px)] min-w-0 shrink-0">
              <div className="flex items-baseline gap-2 min-w-0 flex-1 overflow-hidden">
                <span
                  className={`font-display text-[clamp(14.5px,2.45cqh,16px)] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 leading-tight ${
                    isEnemy ? 'text-fuchsia-300' : 'text-amber-300'
                  }`}
                >
                  {beat.speakerName}
                </span>
                <span className="text-[clamp(12.5px,2cqh,14px)] text-slate-300/90 truncate min-w-0 hidden sm:inline leading-tight">
                  {beat.speakerTitle}
                </span>
              </div>
              <span className="text-[clamp(13px,2.1cqh,15px)] font-mono-nums font-semibold text-slate-300 shrink-0 leading-none">
                {stepIndex + 1}/{totalSteps}
              </span>
            </div>

            <p
              className="w-full max-w-full max-h-[16.5cqh] overflow-y-auto pt-[1px] text-[clamp(16px,2.7cqh,19px)] text-slate-50 leading-[1.36] min-h-[clamp(24px,4.8cqh,38px)] whitespace-normal break-words"
              style={{ overflowWrap: 'break-word', wordBreak: 'normal' }}
            >
              {fullText.slice(0, visibleChars)}
            </p>

            <div className="flex items-center justify-end gap-1 mt-[clamp(2px,0.45cqh,5px)] text-[clamp(13.5px,2.15cqh,15px)] font-bold text-amber-200 leading-none shrink-0">
              <span>{isFinished ? 'Continuar' : 'Avançar texto'}</span>
              <ChevronRight className="w-[clamp(14px,2.2cqh,17px)] h-[clamp(14px,2.2cqh,17px)] shrink-0" />
            </div>
          </button>

          {beat.reactionPortrait && (
            <div
              key={`react-${beat.reactionPortrait.templateId}-${beat.reactionPortrait.mood}`}
              className="w-[clamp(56px,17cqh,96px)] h-[clamp(56px,17cqh,96px)] rounded-xl overflow-hidden border-2 border-fuchsia-400/80 bg-[#150A24] shadow-[0_8px_22px_rgba(168,85,247,0.45)] shrink-0 animate-dialogue-portrait-pop"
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
