import React, { useEffect } from 'react';
import {
  Check,
  Heart,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { CombatForecast } from '../game/types';
import { PortraitAvatar } from './PortraitAvatar';

interface CombatForecastModalProps {
  forecast: CombatForecast;
  onConfirm: () => void;
  onCancel: () => void;
}

export const CombatForecastModal: React.FC<CombatForecastModalProps> = ({
  forecast,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel, onConfirm]);

  const isHeal = forecast.actionKind === 'heal';
  const isAoe = forecast.actionKind === 'aoe';

  return (
    <div
      className="pointer-events-auto absolute bottom-[clamp(10px,2.2cqh,18px)] left-1/2 -translate-x-1/2 z-30 w-[clamp(268px,42cqw,430px)] max-w-[94%] rounded-xl bg-gradient-to-b from-[#121B46]/96 to-[#090D26]/97 border-2 border-[#E5C97B]/88 shadow-[0_12px_36px_rgba(0,0,0,0.82),inset_0_0_0_1px_rgba(255,255,255,0.14)] p-[clamp(8px,1.4cqh,12px)] backdrop-blur-md"
      role="dialog"
      aria-label="Previsão de Combate"
    >
      {/* Cabeçalho compacto */}
      <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#E5C97B]/35">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-[clamp(26px,5.2cqh,34px)] h-[clamp(26px,5.2cqh,34px)] rounded-lg overflow-hidden border border-amber-300/75 bg-[#161F4D] shrink-0">
            <PortraitAvatar
              templateId={forecast.attackerTemplateId}
              name={forecast.attackerName}
              mood={forecast.isSupreme ? 'cutin' : 'battle'}
            />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[clamp(9.5px,1.75cqh,12.5px)] font-bold text-amber-100 truncate">
                {forecast.actionName}
              </span>
              {forecast.isSupreme && (
                <span className="text-[clamp(6.5px,1.15cqh,8px)] font-extrabold tracking-wider px-1 py-[1px] rounded bg-amber-400/25 text-amber-300 border border-amber-300/60 shrink-0">
                  SUPREMA
                </span>
              )}
            </div>
            <div className="text-[clamp(8px,1.4cqh,10px)] text-slate-300 truncate">
              {forecast.attackerName}
              {forecast.mpCost > 0 ? ` · ${forecast.mpCost} MP` : ' · 0 MP'}
              {isAoe ? ` · ${forecast.targets.length} alvos` : ''}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancelar previsão"
          className="w-6 h-6 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Combo em Dupla (quando há aliada adjacente ao atacante ou ao alvo) */}
      {forecast.comboAlly && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-[#2A1E08]/92 border border-amber-300/70 px-2 py-1">
          <div className="w-6 h-6 rounded-md overflow-hidden border border-amber-300/80 shrink-0 bg-[#1B1638]">
            <PortraitAvatar
              templateId={forecast.comboAlly.templateId}
              name={forecast.comboAlly.name}
              mood="battle"
            />
          </div>
          <div className="min-w-0 flex-1 flex items-center justify-between gap-2 text-[clamp(8.5px,1.5cqh,10.5px)]">
            <span className="flex items-center gap-1 font-bold text-amber-200 truncate">
              <Users className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">
                Combo: {forecast.comboAlly.name}
              </span>
            </span>
            <span className="font-mono-nums font-extrabold text-yellow-300 shrink-0">
              +{forecast.comboAlly.bonusDamage} dano
            </span>
          </div>
        </div>
      )}

      {/* Previsão de Cura */}
      {isHeal && forecast.healPreview && (
        <div className="rounded-lg bg-[#0C2722]/90 border border-emerald-400/55 p-2 mb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md overflow-hidden border border-emerald-300/70 shrink-0">
                <PortraitAvatar
                  templateId={forecast.healPreview.templateId}
                  name={forecast.healPreview.name}
                  mood="neutral"
                />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-[clamp(9.5px,1.7cqh,12px)] font-bold text-emerald-100 truncate">
                  {forecast.healPreview.name}
                </div>
                <div className="text-[clamp(8px,1.4cqh,10px)] font-mono-nums text-emerald-200">
                  HP {forecast.healPreview.currentHp} → {forecast.healPreview.projectedHp}/
                  {forecast.healPreview.maxHp}
                </div>
              </div>
            </div>
            <div className="text-right font-mono-nums shrink-0 leading-tight">
              {forecast.healPreview.healAmount > 0 ? (
                <div className="flex items-center justify-end gap-1 text-[clamp(9.5px,1.7cqh,12px)] font-extrabold text-emerald-300">
                  <Heart className="w-3.5 h-3.5 fill-current" />+{forecast.healPreview.healAmount}
                </div>
              ) : (
                <div className="flex items-center justify-end gap-1 text-[clamp(9px,1.6cqh,11px)] font-extrabold text-emerald-300">
                  <Shield className="w-3.5 h-3.5" />-30% Dano
                </div>
              )}
              {forecast.healPreview.barrierAmount > 0 && (
                <div className="flex items-center justify-end gap-1 text-[clamp(8px,1.4cqh,10px)] font-bold text-amber-200">
                  <Shield className="w-3 h-3" />+{forecast.healPreview.barrierAmount} Escudo
                </div>
              )}
            </div>
          </div>
          {forecast.healPreview.affectsAdjacentAllies && (
            <div className="mt-1 text-[clamp(8px,1.35cqh,9.5px)] text-emerald-200 font-semibold">
              Área: conjuradora e aliadas adjacentes (2 turnos)
            </div>
          )}
          {forecast.healPreview.statusLabel && (
            <div className="mt-1 text-[clamp(8px,1.35cqh,9.5px)] text-amber-200 font-semibold">
              Bônus: {forecast.healPreview.statusLabel}
            </div>
          )}
        </div>
      )}

      {/* Previsão de Alvo(s) Ofensivos */}
      {!isHeal && (
        <div className="space-y-1.5 mb-2 max-h-[clamp(96px,26cqh,170px)] overflow-y-auto pr-0.5">
          {forecast.targets.map((t) => {
            const curPct = Math.max(0, Math.min(100, (t.currentHp / t.maxHp) * 100));
            const afterPct = Math.max(0, Math.min(100, (t.projectedHpMax / t.maxHp) * 100));
            const afterMinPct = Math.max(0, Math.min(100, (t.projectedHpMin / t.maxHp) * 100));
            const dmgLabel =
              t.minDamage === t.maxDamage ? `${t.minDamage}` : `${t.minDamage}–${t.maxDamage}`;

            return (
              <div
                key={t.unitId}
                className="rounded-lg bg-[#1A1230]/92 border border-rose-400/45 px-2 py-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-7 h-7 rounded-md overflow-hidden border border-rose-300/70 shrink-0 bg-[#121738]">
                      <PortraitAvatar
                        templateId={t.templateId}
                        name={t.name}
                        mood={t.willDefeatLikely ? 'damage' : 'battle'}
                      />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[clamp(9px,1.65cqh,11.5px)] font-bold text-rose-100 truncate">
                          {t.name}
                        </span>
                        {t.willDefeatGuaranteed ? (
                          <span className="text-[clamp(6.5px,1.15cqh,8px)] font-extrabold px-1 rounded bg-rose-500/35 text-rose-200 border border-rose-300/75 shrink-0">
                            ABATE!
                          </span>
                        ) : t.willDefeatLikely ? (
                          <span className="text-[clamp(6.5px,1.15cqh,8px)] font-extrabold px-1 rounded bg-amber-500/30 text-amber-200 border border-amber-300/65 shrink-0">
                            ALTA CHANCE
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[clamp(7.5px,1.35cqh,9.5px)] font-mono-nums text-slate-300">
                        HP {t.currentHp} → {t.projectedHpMin === t.projectedHpMax ? t.projectedHpMin : `${t.projectedHpMin}–${t.projectedHpMax}`}
                        {t.currentBarrier > 0 ? ` · Escudo ${t.currentBarrier}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono-nums shrink-0 leading-tight">
                    <div className="text-[clamp(10px,1.8cqh,13px)] font-extrabold text-rose-300">
                      -{dmgLabel}
                    </div>
                    <div className="text-[clamp(7.5px,1.35cqh,9.5px)] text-amber-200 flex items-center justify-end gap-0.5">
                      <Zap className="w-2.5 h-2.5" />
                      Crít. {t.critChancePct}%
                    </div>
                  </div>
                </div>

                {/* Barra de HP antes -> depois */}
                <div className="mt-1 relative h-1.5 rounded-sm bg-slate-950 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-rose-500/75"
                    style={{ width: `${curPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-300/55"
                    style={{ width: `${afterPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-emerald-400"
                    style={{ width: `${afterMinPct}%` }}
                  />
                </div>

                {(t.terrainBonus > 0 ||
                  t.guarded ||
                  t.stunChancePct ||
                  t.statusLabel ||
                  t.knockbackTiles ||
                  t.guaranteedHit ||
                  t.ignoreResPct ||
                  t.damageReductionPct) && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[clamp(7.5px,1.3cqh,9px)] text-slate-200/90">
                    {t.terrainBonus > 0 && (
                      <span className="text-sky-200">
                        Terreno +{t.terrainBonus} DEF/RES
                      </span>
                    )}
                    {t.guarded && <span className="text-amber-200">Guarda (-22%)</span>}
                    {t.damageReductionPct ? (
                      <span className="text-emerald-200">
                        Firewall -{t.damageReductionPct}%
                      </span>
                    ) : null}
                    {t.guaranteedHit && (
                      <span className="text-emerald-300 font-bold">100% Acerto</span>
                    )}
                    {t.ignoreResPct ? (
                      <span className="text-violet-200 font-bold">
                        Ignora {Math.round(t.ignoreResPct * 100)}% RES
                      </span>
                    ) : null}
                    {t.knockbackTiles ? (
                      <span className="text-sky-300 font-bold">
                        Empurra +{t.knockbackTiles}
                      </span>
                    ) : null}
                    {t.stunChancePct && (
                      <span className="text-yellow-200">
                        Atordoar {t.stunChancePct}%
                      </span>
                    )}
                    {t.statusLabel && t.statusChancePct && (
                      <span className="text-cyan-200">
                        {t.statusLabel} {t.statusChancePct}%
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Botões de confirmação */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 min-h-[clamp(28px,5.2cqh,36px)] px-3 rounded-lg bg-[#141A3B] hover:bg-[#1F2756] border border-slate-500/55 text-slate-200 font-bold text-[clamp(9.5px,1.7cqh,12px)] cursor-pointer transition-colors"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-[1.35] min-h-[clamp(28px,5.2cqh,36px)] px-3 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 text-[#090B1A] font-display font-extrabold text-[clamp(9.5px,1.7cqh,12px)] flex items-center justify-center gap-1.5 shadow-[0_3px_14px_rgba(250,204,21,0.38)] cursor-pointer transition-all"
        >
          {isHeal ? (
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
          ) : forecast.actionKind === 'melee' ? (
            <Swords className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Check className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>Confirmar</span>
        </button>
      </div>
    </div>
  );
};
