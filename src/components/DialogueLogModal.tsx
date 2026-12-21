import React, { useEffect, useRef, useState } from 'react';
import { ScrollText, X } from 'lucide-react';
import type { Faction } from '../game/types';

export interface DialogueLogEntry {
  id: string;
  speakerId: string;
  speakerName: string;
  speakerTitle?: string;
  sceneLabel?: string;
  faction?: Faction;
  text: string;
}

interface DialogueLogModalProps {
  open?: boolean;
  entries: DialogueLogEntry[];
  onClose: () => void;
}

export const DialogueLogModal: React.FC<DialogueLogModalProps> = ({
  open = true,
  entries,
  onClose,
}) => {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const [isRendered, setIsRendered] = useState(open);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setIsRendered(true);
      setIsClosing(false);
      return;
    }
    if (!isRendered) return;
    setIsClosing(true);
    const timer = window.setTimeout(() => {
      setIsRendered(false);
      setIsClosing(false);
    }, 190);
    return () => window.clearTimeout(timer);
  }, [open, isRendered]);

  useEffect(() => {
    if (!open || !isRendered) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [entries.length, open, isRendered]);

  if (!isRendered) return null;

  return (
    <div
      className={`absolute inset-0 z-50 bg-black/78 backdrop-blur-[2px] flex items-center justify-center p-[clamp(8px,2cqh,16px)] ${
        isClosing
          ? 'animate-modal-backdrop-out pointer-events-none'
          : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Histórico de Falas"
      onClick={(e) => {
        e.stopPropagation();
        if (!isClosing) onClose();
      }}
    >
      <div
        className={`w-full max-w-[min(640px,94cqw)] max-h-[86cqh] rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B]/75 shadow-[0_18px_48px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden ${
          isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#E5C97B]/30 bg-gradient-to-r from-[#111942] to-[#0B0F26] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-300/50 flex items-center justify-center shrink-0">
              <ScrollText className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-amber-200 leading-tight truncate">
                Histórico de Falas
              </h2>
              <p className="text-[12.5px] sm:text-[13px] text-slate-300 leading-none">
                {entries.length}{' '}
                {entries.length === 1 ? 'fala registrada' : 'falas registradas'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar histórico"
            className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-[#141B40] hover:bg-[#1E2758] border border-amber-300/40 text-slate-100 flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Fechar</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-3 space-y-2.5">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-[14px] text-slate-300">
              Nenhuma fala registrada ainda nesta sessão.
            </div>
          ) : (
            entries.map((entry, idx) => {
              const isEnemy = entry.faction === 'enemy';
              const prevScene = idx > 0 ? entries[idx - 1].sceneLabel : undefined;
              const showSceneHeader =
                entry.sceneLabel && entry.sceneLabel !== prevScene;

              return (
                <React.Fragment key={entry.id}>
                  {showSceneHeader && (
                    <div className="pt-1 pb-0.5 flex items-center gap-2">
                      <span className="h-px flex-1 bg-purple-400/25" />
                      <span className="text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-wider text-purple-200/90 whitespace-nowrap">
                        {entry.sceneLabel}
                      </span>
                      <span className="h-px flex-1 bg-purple-400/25" />
                    </div>
                  )}
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 ${
                      isEnemy
                        ? 'bg-[#1A0D2E]/90 border-fuchsia-400/35'
                        : 'bg-[#101635]/90 border-amber-300/25'
                    }`}
                  >
                    <div className="flex items-baseline gap-2 mb-1 min-w-0">
                      <span
                        className={`font-display text-[14px] sm:text-[15px] font-bold uppercase tracking-wide shrink-0 ${
                          isEnemy ? 'text-fuchsia-300' : 'text-amber-300'
                        }`}
                      >
                        {entry.speakerName}
                      </span>
                      {entry.speakerTitle && (
                        <span className="text-[12.5px] text-slate-300/85 truncate">
                          {entry.speakerTitle}
                        </span>
                      )}
                    </div>
                    <p className="text-[14px] sm:text-[15px] text-slate-100 leading-[1.4] whitespace-normal break-words">
                      {entry.text}
                    </p>
                  </div>
                </React.Fragment>
              );
            })
          )}
          <div ref={scrollEndRef} />
        </div>

        <div className="px-4 py-2.5 border-t border-slate-700/60 bg-[#090D22] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[12.5px] text-slate-300">
            Role para rever falas anteriores
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#090B1A] font-bold text-[13.5px] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
