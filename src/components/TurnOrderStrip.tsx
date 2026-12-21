import React from 'react';
import { Check, FastForward } from 'lucide-react';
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

  return (
    <div
      className="pointer-events-auto flex items-center gap-1 rounded-xl bg-[#0A0F28]/88 border border-[#E5C97B]/45 px-1.5 py-1 shadow-lg backdrop-blur-sm max-w-[92%]"
      aria-label="Ordem dos Turnos"
    >
      <div className="flex items-center gap-1 overflow-x-auto max-w-[clamp(160px,36cqw,360px)]">
        {entries.map((entry) => {
          const isSelected = entry.unitId === selectedUnitId;
          const hpPct = Math.max(0, Math.min(100, (entry.hp / entry.maxHp) * 100));
          const isAlly = entry.faction === 'ally';

          return (
            <button
              key={entry.unitId}
              type="button"
              onClick={() => onSelectUnit(entry.unitId)}
              title={`${entry.name} · VEL ${entry.spd} · HP ${entry.hp}/${entry.maxHp}`}
              className={`relative shrink-0 flex flex-col items-center rounded-md p-[1.5px] transition-all cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-amber-300 scale-105 bg-amber-300/20'
                  : isAlly
                  ? 'border border-sky-300/55 bg-[#101B47]/90 hover:border-amber-300/80'
                  : 'border border-rose-400/55 bg-[#2A102B]/90 hover:border-rose-300'
              } ${entry.acted ? 'opacity-45 grayscale-[35%]' : ''}`}
            >
              <div className="w-[clamp(28px,5.2cqh,38px)] h-[clamp(28px,5.2cqh,38px)] rounded-[4px] overflow-hidden bg-[#0D1330]">
                <PortraitAvatar
                  templateId={entry.templateId}
                  name={entry.name}
                  mood={entry.hp <= entry.maxHp * 0.35 ? 'damage' : 'neutral'}
                />
              </div>
              <div className="w-full h-[3px] mt-[1px] rounded-full bg-slate-950 overflow-hidden">
                <div
                  className={`h-full ${isAlly ? 'bg-emerald-400' : 'bg-rose-400'}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              {entry.acted && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-[#0A0F28] flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                </span>
              )}
              {entry.stunned && !entry.acted && (
                <span className="absolute -top-1 -right-1 px-1 rounded bg-yellow-400 text-[#090B1A] text-[10px] font-black leading-tight">
                  !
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
        className={`h-[clamp(28px,5.2cqh,38px)] px-2 rounded-md border font-mono-nums text-[clamp(12px,1.9cqh,14px)] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
          enemySpeed === 2
            ? 'bg-amber-400/95 border-amber-200 text-[#090B1A]'
            : 'bg-[#141D48] hover:bg-[#1E2A64] border-purple-300/45 text-amber-100'
        }`}
      >
        <FastForward className="w-3.5 h-3.5 shrink-0" />
        <span>{enemySpeed}×</span>
      </button>
    </div>
  );
};
