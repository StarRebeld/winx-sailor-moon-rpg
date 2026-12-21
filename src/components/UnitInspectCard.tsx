import React from 'react';
import { Shield, X } from 'lucide-react';
import { getEffectiveStats } from '../game/tacticalLogic';
import type { Unit } from '../game/types';
import { AnimatedStatBar } from './AnimatedStatBar';
import { PortraitAvatar } from './PortraitAvatar';

interface UnitInspectCardProps {
  unit: Unit | null;
  onClose: () => void;
}

export const UnitInspectCard: React.FC<UnitInspectCardProps> = ({
  unit,
  onClose,
}) => {
  if (!unit) return null;

  const eff = getEffectiveStats(unit);
  const isAlly = unit.faction === 'ally';

  const statRows: Array<{ label: string; base: number; value: number }> = [
    { label: 'ATK', base: unit.atk, value: eff.atk },
    { label: 'MAG', base: unit.mag, value: eff.mag },
    { label: 'DEF', base: unit.def, value: eff.def },
    { label: 'RES', base: unit.res, value: eff.res },
    { label: 'SPD', base: unit.spd, value: eff.spd },
  ];

  const statuses = unit.statusEffects ?? [];

  return (
    <div
      className="pointer-events-auto absolute top-[clamp(56px,10.5cqh,86px)] left-1/2 -translate-x-1/2 z-40 w-[min(92vw,372px)] rounded-xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] shadow-[0_14px_34px_rgba(0,0,0,0.82)] p-3 text-slate-100 backdrop-blur-sm"
      role="dialog"
      aria-label={`Inspeção de ${unit.name}`}
    >
      {/* Topo */}
      <div className="flex items-start justify-between gap-2.5 pb-2 border-b border-[#E5C97B]/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#070B1E] border-2 ${
              isAlly ? 'border-sky-300' : 'border-rose-400'
            }`}
          >
            <PortraitAvatar
              templateId={unit.templateId}
              name={unit.name}
              mood={unit.hp <= unit.maxHp * 0.35 ? 'damage' : 'neutral'}
            />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[15.5px] font-bold text-amber-100 leading-tight truncate">
              {unit.name}
            </h3>
            <p className="text-[12.5px] text-slate-300 leading-tight mt-0.5">
              {isAlly ? 'Aliada' : 'Inimiga'}
              {unit.title ? ` · ${unit.title}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar inspeção"
          className="w-7 h-7 rounded-full bg-[#161F49] hover:bg-[#233172] border border-[#E5C97B]/55 text-amber-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* HP / MP / Barreira */}
      <div className="pt-2 space-y-1.5 font-mono-nums text-[12.5px]">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-emerald-300 font-bold">HP</span>
            <span className="text-slate-100">
              {unit.hp}/{unit.maxHp}
              {unit.barrierHp && unit.barrierHp > 0 ? (
                <span className="text-sky-300 ml-1.5 inline-flex items-center gap-0.5">
                  <Shield className="w-3 h-3 inline" />+{unit.barrierHp}
                </span>
              ) : null}
            </span>
          </div>
          <div className="mt-0.5 flex">
            <AnimatedStatBar
              unitKey={unit.id}
              kind="hp"
              value={unit.hp}
              max={unit.maxHp}
              heightClass="h-1.5"
              fillClassName={isAlly ? 'bg-gradient-to-r from-emerald-500 to-emerald-300' : 'bg-gradient-to-r from-rose-500 to-rose-300'}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-sky-300 font-bold">MP</span>
            <span className="text-slate-100">
              {unit.mp}/{unit.maxMp}
            </span>
          </div>
          <div className="mt-0.5 flex">
            <AnimatedStatBar
              unitKey={unit.id}
              kind="mp"
              value={unit.mp}
              max={unit.maxMp}
              heightClass="h-1.5"
            />
          </div>
        </div>
      </div>

      {/* Atributos atuais (ATK, MAG, DEF, RES, SPD) */}
      <div className="grid grid-cols-5 gap-1.5 pt-2.5 text-center font-mono-nums">
        {statRows.map((row) => {
          const delta = row.value - row.base;
          return (
            <div
              key={row.label}
              className="rounded-lg bg-[#121A42]/90 border border-[#E5C97B]/25 py-1.5 px-1"
            >
              <div className="text-[11px] font-bold text-amber-200/85 leading-none">
                {row.label}
              </div>
              <div
                className={`text-[14px] font-extrabold leading-tight mt-0.5 ${
                  delta > 0
                    ? 'text-emerald-300'
                    : delta < 0
                    ? 'text-rose-300'
                    : 'text-slate-100'
                }`}
              >
                {row.value}
                {delta > 0 ? '↑' : delta < 0 ? '↓' : ''}
              </div>
            </div>
          );
        })}
      </div>

      {/* Buffs / Debuffs ativos com turnos exatos */}
      <div className="mt-2.5 pt-2 border-t border-[#E5C97B]/25">
        <div className="text-[12px] font-semibold text-[#E5C97B] mb-1">
          Efeitos Ativos
        </div>
        {statuses.length === 0 ? (
          <p className="text-[12.5px] text-slate-400">Nenhum efeito ativo.</p>
        ) : (
          <div className="space-y-1 max-h-[96px] overflow-y-auto pr-1">
            {statuses.map((st) => {
              const isBuff = st.kind === 'buff';
              const turnsText =
                st.turnsRemaining === 1
                  ? '1 turno'
                  : `${st.turnsRemaining} turnos`;
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 text-[12.5px] leading-tight"
                >
                  <span
                    className={`font-bold truncate ${
                      isBuff ? 'text-sky-300' : 'text-purple-300'
                    }`}
                  >
                    {isBuff ? '▲ ' : '▼ '}
                    {st.label}
                  </span>
                  <span className="font-mono-nums text-amber-100 shrink-0">
                    {turnsText}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
