import React from 'react';
import { FastForward, Repeat } from 'lucide-react';
import type { TurnOrderEntry } from '../game/types';
import { PortraitAvatar } from './PortraitAvatar';

interface TurnOrderStripProps {
  entries: TurnOrderEntry[];
  selectedUnitId: string | null;
  enemySpeed: 1 | 2;
  onSelectUnit: (unitId: string) => void;
  onToggleEnemySpeed: () => void;
}

export const TurnOrderStrip: React.FC<TurnOrderStripProps> = ({
  entries,
  selectedUnitId,
  enemySpeed,
  onSelectUnit,
  onToggleEnemySpeed,
}) => {
  if (entries.length === 0) return null;

  const visibleEntries = entries.slice(0, 6);

  return (
    <div
      className="pointer-events-auto flex items-center gap-1 rounded-xl bg-[#0B0F26]/92 border border-[#E5C97B]/85 px-1.5 py-1 shadow-[0_6px_20px_rgba(0,0,0,0.68)] backdrop-blur-sm max-w-[96vw]"
      aria-label="Timeline de Ordem dos Turnos"
    >
      <div className="flex items-center gap-1 overflow-x-auto">
        {visibleEntries.map((entry, idx) => {
          const isCurrent = idx === 0;
          const isInspected = entry.unitId === selectedUnitId;
          const hpPct = Math.max(0, Math.min(100, (entry.hp / Math.max(1, entry.maxHp)) * 100));
          const isAlly = entry.faction === 'ally';
          const key = `${entry.unitId}-${entry.slotIndex ?? idx}`;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectUnit(entry.unitId)}
              title={`${entry.name} · SPD ${entry.spd} · HP ${entry.hp}/${entry.maxHp}${
                entry.isRepeat ? ' (turno extra pela velocidade)' : ''
              }`}
              className={`relative shrink-0 flex flex-col items-center rounded-md p-[1.5px] transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                isCurrent
                  ? isAlly
                    ? 'ring-2 ring-[#E5C97B] scale-105 bg-sky-400/20'
                    : 'ring-2 ring-rose-400 scale-105 bg-purple-500/25'
                  : isInspected
                  ? 'ring-2 ring-cyan-300 bg-cyan-400/15'
                  : isAlly
                  ? 'border border-[#E5C97B]/70 bg-gradient-to-b from-[#16316E] to-[#0D1A3D] hover:border-amber-200'
                  : 'border border-rose-400/75 bg-gradient-to-b from-[#45174E] to-[#230E2B] hover:border-rose-300'
              }`}
            >
              <div
                className={`w-[clamp(26px,4.8cqh,36px)] h-[clamp(26px,4.8cqh,36px)] rounded-[4px] overflow-hidden bg-[#070B1E] border ${
                  isAlly ? 'border-sky-300/65' : 'border-purple-300/60'
                }`}
              >
                <PortraitAvatar
                  templateId={entry.templateId}
                  name={entry.name}
                  mood={entry.hp <= entry.maxHp * 0.35 ? 'damage' : 'neutral'}
                />
              </div>

              {/* Barra fina de HP */}
              <div className="w-full h-[3px] mt-[1px] rounded-full bg-slate-950 overflow-hidden">
                <div
                  className={`h-full ${isAlly ? 'bg-sky-300' : 'bg-rose-400'}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              {/* Indicador sutil de turno repetido pela SPD */}
              {entry.isRepeat && (
                <span
                  aria-label="Turno repetido por alta velocidade"
                  className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-[#0B0F26] border border-[#E5C97B] flex items-center justify-center"
                >
                  <Repeat className="w-2 h-2 text-[#E5C97B]" />
                </span>
              )}

              {/* Indicador de unidade imobilizada (congelada/paralisada) */}
              {entry.stunned && (
                <span className="absolute -top-1 -right-1 px-1 rounded bg-sky-400 text-[#090B1A] text-[10px] font-black leading-tight">
                  !
                </span>
              )}

              {/* Indicador discreto de status ativos */}
              {!entry.stunned && (entry.activeStatusesCount ?? 0) > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 min-w-[13px] h-[13px] px-[2px] rounded-full bg-[#0B0F26] border border-amber-300/90 text-[9px] font-mono-nums font-bold text-amber-200 flex items-center justify-center leading-none"
                >
                  {entry.activeStatusesCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleEnemySpeed}
        aria-label={`Velocidade do turno inimigo: ${enemySpeed}x`}
        title={enemySpeed === 2 ? 'Turno inimigo rápido (2×)' : 'Turno inimigo normal (1×)'}
        className={`h-[clamp(28px,5cqh,38px)] px-2 rounded-md border font-mono-nums text-[clamp(11.5px,1.8cqh,13.5px)] font-extrabold flex items-center gap-0.5 shrink-0 cursor-pointer transition-colors ${
          enemySpeed === 2
            ? 'bg-amber-400/95 border-amber-200 text-[#090B1A]'
            : 'bg-[#141D48] hover:bg-[#1E2A64] border-[#E5C97B]/50 text-amber-100'
        }`}
      >
        <FastForward className="w-3 h-3 shrink-0" />
        <span>{enemySpeed}×</span>
      </button>
    </div>
  );
};
