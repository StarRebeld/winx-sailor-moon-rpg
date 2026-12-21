import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Dices,
  Grid3x3,
  Shield,
  ShieldOff,
  Snowflake,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';

interface PrologueTutorialModalProps {
  onStartBattle: () => void;
}

const TOTAL_STEPS = 4;

export const PrologueTutorialModal: React.FC<PrologueTutorialModalProps> = ({
  onStartBattle,
}) => {
  const [step, setStep] = useState(0);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#040717]/74 backdrop-blur-[3px] p-[clamp(6px,1.4cqh,12px)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prologue-tutorial-title"
    >
      <div className="w-full max-w-[min(580px,94cqw)] max-h-[92cqh] flex flex-col rounded-xl bg-gradient-to-b from-[#131D4B]/97 to-[#080C24]/98 border-2 border-[#E8C978] shadow-[0_20px_54px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,244,199,0.2)] overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 border-b border-amber-300/35 bg-gradient-to-r from-[#1D2863]/88 via-[#281F5B]/82 to-[#1D2863]/88 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[12px] sm:text-[13px] font-bold uppercase tracking-[0.14em] text-amber-300 leading-tight">
              Guia Tático · Passo {step + 1} de {TOTAL_STEPS}
            </div>
            <h2
              id="prologue-tutorial-title"
              className="font-display text-base sm:text-xl font-extrabold text-amber-100 leading-tight truncate"
            >
              {step === 0 && 'Ataque Básico vs. Magias'}
              {step === 1 && 'Magias em Área (3×3)'}
              {step === 2 && 'Habilidade Suprema (50 MP)'}
              {step === 3 && 'Sorte (RNG) & Buffs/Debuffs'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {[0, 1, 2, 3].map((idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Ir para passo ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? 'w-6 bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.75)]'
                    : idx < step
                    ? 'w-2 bg-amber-300/60 hover:bg-amber-300/85'
                    : 'w-2 bg-slate-600 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
          {step === 0 && (
            <div className="space-y-2.5">
              <p className="text-[13.5px] sm:text-[15px] text-slate-100 leading-snug">
                No menu <strong className="text-amber-200">Agir</strong>, você escolhe entre um ataque físico gratuito ou as magias cósmicas de Galática. Todo turno você recupera <strong className="text-sky-300">+10 MP</strong> automaticamente.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-[#0C1334] border border-rose-400/55 p-2.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-[14px] sm:text-[15px] font-bold text-rose-200">
                      <Swords className="w-4 h-4 text-rose-300 shrink-0" />
                      Atacar
                    </span>
                    <span className="text-[13px] font-mono-nums font-bold text-emerald-300">
                      0 MP
                    </span>
                  </div>
                  <p className="text-[13px] text-slate-200 leading-snug">
                    Golpe corpo a corpo em inimigos adjacentes. Ideal para economizar MP.
                  </p>
                </div>

                <div className="rounded-lg bg-[#0C1334] border border-sky-400/55 p-2.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-[14px] sm:text-[15px] font-bold text-sky-200">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      Magias
                    </span>
                    <span className="text-[13px] font-mono-nums font-bold text-sky-300">
                      15–35 MP
                    </span>
                  </div>
                  <p className="text-[13px] text-slate-200 leading-snug">
                    Alcance à distância, dano maior e efeitos especiais como área 3×3.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#0A102A]/90 border border-amber-300/35 px-3 py-2 flex items-center justify-between gap-2 text-[13px] sm:text-sm">
                <span className="text-slate-200">Regeneração por turno</span>
                <span className="font-mono-nums font-bold text-sky-300 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-sky-300" />
                  +10 MP a cada início de turno
                </span>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-2.5">
              <p className="text-[13.5px] sm:text-[15px] text-slate-100 leading-snug">
                Magias <strong className="text-purple-200">(3×3)</strong> atingem todas as inimigas próximas ao redor do ponto selecionado de uma só vez.
              </p>

              <div className="flex items-center justify-center gap-4 py-1 flex-wrap sm:flex-nowrap">
                <div className="grid grid-cols-3 gap-1 p-1.5 rounded-lg bg-[#090E27] border border-purple-400/45 shadow-inner shrink-0">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => {
                    const isCenter = cell === 4;
                    const hasEnemy = cell === 1 || cell === 3 || cell === 5;
                    return (
                      <div
                        key={cell}
                        className={`w-8 h-8 rounded flex items-center justify-center border ${
                          isCenter
                            ? 'bg-amber-400/35 border-amber-300 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.45)]'
                            : 'bg-purple-500/25 border-purple-300/55 text-purple-100'
                        }`}
                      >
                        {isCenter ? (
                          <Grid3x3 className="w-4 h-4 text-amber-200" />
                        ) : hasEnemy ? (
                          <span className="w-3 h-3 rounded-full bg-rose-400 border border-white/80 shadow-[0_0_5px_rgba(251,113,133,0.9)]" />
                        ) : (
                          <Sparkles className="w-3 h-3 text-purple-300/75" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 max-w-[290px]">
                  <div className="rounded-lg bg-[#14193E] border border-purple-400/50 px-3 py-2">
                    <div className="text-[14px] font-bold text-purple-100 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      Chuva de Meteoros (35 MP)
                    </div>
                    <div className="text-[13px] text-slate-200 mt-0.5 leading-snug">
                      Atinge uma área <span className="font-mono-nums text-amber-200">3×3</span> inteira com impacto dourado.
                    </div>
                  </div>
                  <p className="text-[13px] text-slate-200 leading-snug">
                    Dica: mire no meio de <strong className="text-rose-200">Icy, Darcy e Stormy</strong> para acertar as três juntas!
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-2.5">
              <p className="text-[13.5px] sm:text-[15px] text-slate-100 leading-snug">
                A 4ª magia de cada heroína é uma <strong className="text-amber-300">Habilidade Suprema (50 MP)</strong>. Ao lançá-la, um <strong className="text-amber-200">Cut-In cinematográfico</strong> aparece antes do golpe devastador.
              </p>

              <div className="rounded-lg border-2 border-amber-300 bg-gradient-to-r from-[#2D1A0B] via-[#4B290F] to-[#1A1335] p-3 shadow-[0_0_18px_rgba(251,191,36,0.28)] relative overflow-hidden">
                <div className="flex items-center justify-between gap-2 relative z-10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-300 flex items-center justify-center shrink-0">
                      <Crown className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[14.5px] sm:text-base font-display font-extrabold text-amber-100 truncate">
                          Supernova Galáctica
                        </span>
                        <span className="text-[10.5px] font-extrabold tracking-wide px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300/75 text-amber-200 shrink-0 leading-none">
                          SUPREMA
                        </span>
                      </div>
                      <div className="text-[13px] text-amber-100/90 italic truncate">
                        “Que a luz cósmica desfaça suas sombras!”
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[14px] font-mono-nums font-extrabold text-amber-300 leading-tight">
                      50 MP
                    </div>
                    <div className="text-[12px] text-amber-100/85 leading-tight">
                      Dano Massivo
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-[13px] text-slate-200 leading-snug">
                No menu de Magias, a Suprema aparece com <strong className="text-amber-300">borda dourada</strong>. Você recupera +10 MP todo turno para usá-la novamente.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-2">
              <p className="text-[13.5px] sm:text-[15px] text-slate-100 leading-snug">
                Cada golpe rola <strong className="text-amber-200">sorte (RNG)</strong> para dano variável, <strong className="text-yellow-300">Críticos</strong> e <strong className="text-sky-200">Buffs / Debuffs</strong> visíveis:
              </p>

              <div className="space-y-1.5">
                <div className="rounded-lg bg-[#0D163A] border border-amber-300/55 px-3 py-2 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-amber-400/20 border border-amber-300/70 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="min-w-0 flex-1 leading-snug">
                    <div className="text-[13.5px] font-bold text-amber-200">
                      Escudo Cósmico <span className="text-[12px] font-normal text-amber-100/90">(Buff · Aura Dourada)</span>
                    </div>
                    <div className="text-[12.5px] sm:text-[13px] text-slate-200">
                      +5 DEF/RES por 2 turnos (Esfera Cósmica).
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-[#0D163A] border border-cyan-300/55 px-3 py-2 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-cyan-400/20 border border-cyan-300/70 flex items-center justify-center shrink-0">
                    <Snowflake className="w-4 h-4 text-cyan-300" />
                  </div>
                  <div className="min-w-0 flex-1 leading-snug">
                    <div className="text-[13.5px] font-bold text-cyan-200">
                      Congelado / Lentidão <span className="text-[12px] font-normal text-cyan-100/90">(Debuff · Aura Ciano)</span>
                    </div>
                    <div className="text-[12.5px] sm:text-[13px] text-slate-200">
                      -1 MOV e -4 SPD por 2 turnos (magias da Icy).
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-[#0D163A] border border-rose-400/55 px-3 py-2 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-rose-500/20 border border-rose-400/70 flex items-center justify-center shrink-0">
                    <ShieldOff className="w-4 h-4 text-rose-300" />
                  </div>
                  <div className="min-w-0 flex-1 leading-snug">
                    <div className="text-[13.5px] font-bold text-rose-200">
                      Defesa Reduzida <span className="text-[12px] font-normal text-rose-100/90">(Debuff · Aura Rosa)</span>
                    </div>
                    <div className="text-[12.5px] sm:text-[13px] text-slate-200">
                      -4 DEF/RES por 2 turnos (Darcy e Stormy).
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[12.5px] sm:text-[13px] text-amber-200 pt-0.5">
                <Dices className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Os ícones e auras aparecem direto na unidade!</span>
              </div>
            </div>
          )}
        </div>

        {/* Fixed footer bar */}
        <div className="shrink-0 px-4 py-2.5 border-t border-amber-300/30 bg-[#0A0F2C]/95 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg border text-[13px] sm:text-sm font-bold flex items-center gap-1 transition-colors ${
              step === 0
                ? 'border-slate-700 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                : 'border-amber-300/45 bg-[#111942] hover:bg-[#1B2866] text-amber-100 cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
              className="min-h-[36px] px-4 py-1.5 rounded-lg border border-amber-200 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-yellow-300 text-[#0B0F26] text-[13px] sm:text-sm font-extrabold flex items-center gap-1 shadow-[0_0_12px_rgba(251,191,36,0.45)] cursor-pointer"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartBattle}
              className="min-h-[36px] px-4 py-1.5 rounded-lg border border-amber-100 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-110 text-[#0B0F26] text-[13px] sm:text-sm font-extrabold flex items-center gap-1.5 shadow-[0_0_16px_rgba(251,191,36,0.65)] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Começar Batalha!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
