import React, { useEffect, useState } from 'react';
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

  const [previewSettled, setPreviewSettled] = useState(false);

  const forecastKey = `${forecast.attackerTemplateId}:${forecast.actionName}:${forecast.targets
    .map((t) => `${t.unitId}:${t.projectedHpMin}-${t.projectedHpMax}`)
    .join(',')}:${forecast.healPreview ? `${forecast.healPreview.unitId}:${forecast.healPreview.projectedHp}` : ''}`;

  useEffect(() => {
    setPreviewSettled(false);
    const rafId = window.requestAnimationFrame(() => {
      setPreviewSettled(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [forecastKey]);

  const isHeal = forecast.actionKind === 'heal';
  const isAoe = forecast.actionKind === 'aoe';

  return (
    <div
      key={forecastKey}
      className="pointer-events-auto absolute bottom-[clamp(8px,2cqh,16px)] left-1/2 -translate-x-1/2 z-30 w-[clamp(306px,50cqw,520px)] max-w-[95%] max-h-[84cqh] flex flex-col rounded-xl bg-gradient-to-b from-[#121B46]/97 to-[#090D26]/98 border-2 border-[#E5C97B]/90 shadow-[0_12px_36px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,255,255,0.14)] p-[clamp(9px,1.5cqh,14px)] backdrop-blur-md animate-forecast-in"
      role="dialog"
      aria-label="Previsão de Combate"
    >
      {/* Cabeçalho compacto */}
      <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#E5C97B]/35 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-[clamp(34px,6.4cqh,44px)] h-[clamp(34px,6.4cqh,44px)] rounded-lg overflow-hidden border border-amber-300/75 bg-[#161F4D] shrink-0">
            <PortraitAvatar
              templateId={forecast.attackerTemplateId}
              name={forecast.attackerName}
              mood={forecast.isSupreme ? 'cutin' : 'battle'}
            />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[clamp(14px,2.3cqh,16.5px)] font-bold text-amber-100 truncate">
                {forecast.actionName}
              </span>
              {forecast.isSupreme && (
                <span className="text-[clamp(10.5px,1.6cqh,12px)] font-extrabold tracking-wide px-1.5 py-[1px] rounded bg-amber-400/25 text-amber-300 border border-amber-300/65 shrink-0">
                  SUPREMA
                </span>
              )}
            </div>
            <div className="text-[clamp(12.5px,1.95cqh,14px)] text-slate-200 truncate">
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
          className="w-8 h-8 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-500/60 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Combo em Dupla (quando há aliada adjacente ao atacante ou ao alvo) */}
      {forecast.comboAlly && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-[#2A1E08]/94 border border-amber-300/75 px-2.5 py-1.5 shrink-0">
          <div className="w-7 h-7 rounded-md overflow-hidden border border-amber-300/80 shrink-0 bg-[#1B1638]">
            <PortraitAvatar
              templateId={forecast.comboAlly.templateId}
              name={forecast.comboAlly.name}
              mood="battle"
            />
          </div>
          <div className="min-w-0 flex-1 flex items-center justify-between gap-2 text-[clamp(13px,2cqh,14.5px)]">
            <span className="flex items-center gap-1.5 font-bold text-amber-200 truncate">
              <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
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
        <div className="rounded-lg bg-[#0C2722]/92 border border-emerald-400/60 p-2.5 mb-2 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-md overflow-hidden border border-emerald-300/75 shrink-0">
                <PortraitAvatar
                  templateId={forecast.healPreview.templateId}
                  name={forecast.healPreview.name}
                  mood="neutral"
                />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-[clamp(14px,2.2cqh,16px)] font-bold text-emerald-100 truncate">
                  {forecast.healPreview.name}
                </div>
                <div className="text-[clamp(12.5px,1.95cqh,14px)] font-mono-nums text-emerald-200">
                  HP {forecast.healPreview.currentHp} → {forecast.healPreview.projectedHp}/
                  {forecast.healPreview.maxHp}
                </div>
              </div>
            </div>
            <div className="text-right font-mono-nums shrink-0 leading-tight">
              {forecast.healPreview.healAmount > 0 ? (
                <div className="flex items-center justify-end gap-1 text-[clamp(14px,2.2cqh,16px)] font-extrabold text-emerald-300">
                  <Heart className="w-4 h-4 fill-current" />+{forecast.healPreview.healAmount}
                </div>
              ) : forecast.healPreview.affectsAdjacentAllies ? (
                <div className="flex items-center justify-end gap-1 text-[clamp(13.5px,2.1cqh,15px)] font-extrabold text-emerald-300">
                  <Shield className="w-4 h-4" />-30% Dano
                </div>
              ) : (
                <div className="flex items-center justify-end gap-1 text-[clamp(13.5px,2.1cqh,15px)] font-extrabold text-lime-300">
                  <Zap className="w-4 h-4" />Buff
                </div>
              )}
              {forecast.healPreview.barrierAmount > 0 && (
                <div className="flex items-center justify-end gap-1 text-[clamp(12.5px,1.95cqh,14px)] font-bold text-amber-200">
                  <Shield className="w-3.5 h-3.5" />+{forecast.healPreview.barrierAmount} Escudo
                </div>
              )}
            </div>
          </div>
          {forecast.healPreview.healAmount > 0 && (() => {
            const hp = forecast.healPreview;
            const safeMax = Math.max(1, hp.maxHp);
            const curPct = Math.max(0, Math.min(100, (hp.currentHp / safeMax) * 100));
            const projectedPct = Math.max(curPct, Math.min(100, (hp.projectedHp / safeMax) * 100));
            return (
              <div className="mt-2 relative h-1.5 rounded-full bg-slate-950/90 overflow-hidden">
                {/* Segmento previsto de cura com brilho suave */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-200 transition-[width] duration-500 ease-out animate-forecast-heal-shimmer"
                  style={{ width: `${previewSettled ? projectedPct : curPct}%` }}
                />
                {/* HP atual */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                  style={{ width: `${curPct}%` }}
                />
              </div>
            );
          })()}
          {forecast.healPreview.affectsAdjacentAllies && (
            <div className="mt-1 text-[clamp(12px,1.85cqh,13.5px)] text-emerald-200 font-semibold">
              Área: conjuradora e aliadas adjacentes (2 turnos)
            </div>
          )}
          {forecast.healPreview.statusLabel && (
            <div className="mt-1 text-[clamp(12px,1.85cqh,13.5px)] text-amber-200 font-semibold">
              Bônus: {forecast.healPreview.statusLabel}
            </div>
          )}
        </div>
      )}

      {/* Previsão de Alvo(s) Ofensivos */}
      {!isHeal && (
        <div className="space-y-1.5 mb-2 max-h-[clamp(110px,34cqh,220px)] overflow-y-auto pr-0.5">
          {forecast.targets.map((t) => {
            const curPct = Math.max(0, Math.min(100, (t.currentHp / t.maxHp) * 100));
            const afterPct = Math.max(0, Math.min(100, (t.projectedHpMax / t.maxHp) * 100));
            const afterMinPct = Math.max(0, Math.min(100, (t.projectedHpMin / t.maxHp) * 100));
            const dmgLabel =
              t.minDamage === t.maxDamage ? `${t.minDamage}` : `${t.minDamage}–${t.maxDamage}`;

            return (
              <div
                key={t.unitId}
                className="rounded-lg bg-[#1A1230]/94 border border-rose-400/50 px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-md overflow-hidden border border-rose-300/75 shrink-0 bg-[#121738]">
                      <PortraitAvatar
                        templateId={t.templateId}
                        name={t.name}
                        mood={t.willDefeatLikely ? 'damage' : 'battle'}
                      />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[clamp(13.5px,2.15cqh,15.5px)] font-bold text-rose-100 truncate">
                          {t.name}
                        </span>
                        {t.willDefeatGuaranteed ? (
                          <span className="text-[clamp(10.5px,1.6cqh,12px)] font-extrabold px-1.5 rounded bg-rose-500/35 text-rose-100 border border-rose-300/80 shrink-0 animate-forecast-lethal-pulse">
                            ABATE!
                          </span>
                        ) : t.willDefeatLikely ? (
                          <span className="text-[clamp(10.5px,1.6cqh,12px)] font-extrabold px-1.5 rounded bg-amber-500/30 text-amber-200 border border-amber-300/65 shrink-0">
                            ALTA CHANCE
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[clamp(12.5px,1.95cqh,14px)] font-mono-nums text-slate-200">
                        HP {t.currentHp} → {t.projectedHpMin === t.projectedHpMax ? t.projectedHpMin : `${t.projectedHpMin}–${t.projectedHpMax}`}
                        {t.currentBarrier > 0 ? ` · Escudo ${t.currentBarrier}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono-nums shrink-0 leading-tight">
                    <div className="text-[clamp(14.5px,2.3cqh,16.5px)] font-extrabold text-rose-300">
                      -{dmgLabel}
                    </div>
                    <div className="flex items-center justify-end gap-2 text-[clamp(11px,1.75cqh,12.5px)] font-semibold">
                      <span className={t.hitChancePct !== undefined && t.hitChancePct < 100 ? 'text-pink-300' : 'text-sky-200'}>
                        Acerto {t.hitChancePct ?? 100}%
                      </span>
                      <span className="text-amber-200 flex items-center gap-0.5">
                        <Zap className="w-3 h-3" />
                        Crít {t.critChancePct}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Barra de HP antes -> depois com recuo suave e pulso no dano previsto */}
                <div className="mt-1.5 relative h-2 rounded-full bg-slate-950/90 overflow-hidden">
                  {/* Faixa de dano garantido (pulsa suavemente mostrando o que será perdido) */}
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-500 to-rose-400 animate-forecast-damage-sweep"
                    style={{ width: `${curPct}%` }}
                  />
                  {/* Faixa incerta entre dano mínimo e máximo */}
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-amber-300/70 transition-[width] duration-500 ease-out"
                    style={{ width: `${previewSettled ? afterPct : curPct}%` }}
                  />
                  {/* HP restante garantido */}
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 transition-[width] duration-500 ease-out"
                    style={{ width: `${previewSettled ? afterMinPct : curPct}%` }}
                  />
                </div>

                {(t.damageAxis ||
                  t.terrainBonus > 0 ||
                  t.guarded ||
                  t.stunChancePct ||
                  t.statusLabel ||
                  t.knockbackTiles ||
                  t.guaranteedHit ||
                  (t.hitChancePct !== undefined && t.hitChancePct < 100) ||
                  t.ignoreResPct ||
                  t.damageReductionPct) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[clamp(11.5px,1.8cqh,13px)] text-slate-100">
                    {t.damageAxis && (() => {
                      const axisLabel =
                        t.damageAxis === 'physical'
                          ? 'Físico'
                          : t.damageAxis === 'hybrid'
                          ? 'Híbrido'
                          : 'Mágico';
                      if (t.defenseAdvantage === 'strong') {
                        return (
                          <span className="px-1.5 py-[1px] rounded bg-emerald-500/25 border border-emerald-300/70 text-emerald-200 font-bold">
                            ▲ Vantagem ({axisLabel})
                          </span>
                        );
                      }
                      if (t.defenseAdvantage === 'weak') {
                        return (
                          <span className="px-1.5 py-[1px] rounded bg-rose-500/25 border border-rose-300/70 text-rose-200 font-bold">
                            ▼ Resistido ({axisLabel})
                          </span>
                        );
                      }
                      return (
                        <span className="px-1.5 py-[1px] rounded bg-slate-700/60 border border-slate-400/50 text-slate-200 font-semibold">
                          • {axisLabel}
                        </span>
                      );
                    })()}
                    {t.terrainBonus > 0 && (
                      <span className="text-sky-200 font-semibold">
                        Terreno +{t.terrainBonus} DEF/RES
                      </span>
                    )}
                    {t.guarded && <span className="text-amber-200 font-semibold">Guarda (-22%)</span>}
                    {t.damageReductionPct ? (
                      <span className="text-emerald-200 font-semibold">
                        Firewall -{t.damageReductionPct}%
                      </span>
                    ) : null}
                    {t.guaranteedHit && (
                      <span className="text-emerald-300 font-bold">Acerto Garantido</span>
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
                      <span className="text-yellow-200 font-semibold">
                        Atordoar {t.stunChancePct}%
                      </span>
                    )}
                    {t.statusLabel && t.statusChancePct && (
                      <span className="text-cyan-200 font-semibold">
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
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#141A3B] hover:bg-[#1F2756] motion-safe:active:scale-[0.98] border border-slate-400/60 text-slate-100 font-bold text-[clamp(13.5px,2.2cqh,15.5px)] cursor-pointer transition-all touch-manipulation"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-[1.35] min-h-[38px] px-3 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 motion-safe:active:scale-[0.98] text-[#090B1A] font-display font-extrabold text-[clamp(13.5px,2.2cqh,15.5px)] flex items-center justify-center gap-1.5 shadow-[0_3px_14px_rgba(250,204,21,0.38)] cursor-pointer transition-all touch-manipulation"
        >
          {isHeal ? (
            <Sparkles className="w-4 h-4 shrink-0" />
          ) : forecast.actionKind === 'melee' ? (
            <Swords className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 shrink-0" />
          )}
          <span>Confirmar</span>
        </button>
      </div>
    </div>
  );
};
