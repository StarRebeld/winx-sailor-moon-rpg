import React, { useEffect, useState } from 'react';
import { Backpack, ChevronLeft, X } from 'lucide-react';
import { formatItemEffectLabel } from '../game/economy';
import { getBattleItemRangeTag, isAllyInBattleItemRange } from '../game/itemScope';
import type { HeroProgressMap, InventoryItem, Unit } from '../game/types';
import { EconomyIcon } from './EconomyIcon';
import { PortraitAvatar } from './PortraitAvatar';

interface InventoryModalProps {
  open?: boolean;
  coins: number;
  inventory: InventoryItem[];
  allies: Unit[];
  activeUnit?: Unit | null;
  heroProgress?: HeroProgressMap;
  mode: 'explore' | 'battle';
  activeChapter?: 'chapter1' | 'chapter2_zenith';
  onUseItemOnAlly: (itemId: string, allyId: string) => void;
  onUseItemOnParty?: (itemId: string) => void;
  onClose: () => void;
}

interface TechParticle {
  id: number;
  dx: number;
  dy: number;
  size: number;
  delayMs: number;
  color: string;
  shape: 'square' | 'diamond' | 'bar';
}

const TECH_OPEN_PARTICLES: TechParticle[] = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2 === 0 ? 0.12 : -0.1);
  const dist = 115 + (i % 3) * 48;
  const palette = ['#22D3EE', '#34D399', '#A78BFA', '#67E8F9'];
  return {
    id: i,
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist * 0.72),
    size: i % 3 === 0 ? 9 : i % 2 === 0 ? 6 : 5,
    delayMs: (i % 4) * 28,
    color: palette[i % palette.length],
    shape: i % 3 === 0 ? 'diamond' : i % 4 === 1 ? 'bar' : 'square',
  };
});

export const InventoryModal: React.FC<InventoryModalProps> = ({
  open = true,
  coins,
  inventory,
  allies,
  activeUnit = null,
  mode,
  activeChapter,
  onUseItemOnAlly,
  onUseItemOnParty,
  onClose,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isRendered, setIsRendered] = useState(open);
  const [isClosing, setIsClosing] = useState(false);
  const [techBurstKey, setTechBurstKey] = useState(0);
  const [showTechBurst, setShowTechBurst] = useState(false);

  useEffect(() => {
    if (open) {
      setIsRendered(true);
      setIsClosing(false);
      setSelectedItemId(null);
      setFeedback(null);
      setTechBurstKey((k) => k + 1);
      setShowTechBurst(true);
      const burstTimer = window.setTimeout(() => {
        setShowTechBurst(false);
      }, 720);
      return () => window.clearTimeout(burstTimer);
    }
    if (!isRendered) return;
    setIsClosing(true);
    const timer = window.setTimeout(() => {
      setIsRendered(false);
      setIsClosing(false);
      setShowTechBurst(false);
    }, 190);
    return () => window.clearTimeout(timer);
  }, [open, isRendered]);

  if (!isRendered) return null;

  const isZenith =
    activeChapter === 'chapter2_zenith' ||
    allies.some(
      (a) =>
        a.templateId === 'ami_civil' ||
        a.templateId === 'sailor_mercury' ||
        a.templateId === 'tecna_winx'
    );
  const targetAllies = isZenith
    ? allies.filter((a) => a.templateId !== 'luna' && a.templateId !== 'luna_clean')
    : allies;

  const usableItems = inventory.filter((it) => it.quantity > 0);
  const activeItem =
    mode === 'battle' ? usableItems.find((it) => it.id === selectedItemId) ?? null : null;

  const handleUseOnParty = (item: InventoryItem) => {
    const anyNeedsEffect = targetAllies.some((ally) => {
      const needsHp = item.healHp > 0 && ally.hp < ally.maxHp;
      const needsMp = (item.healMp ?? 0) > 0 && ally.mp < ally.maxMp;
      const hasDebuff = Boolean(
        item.purifies &&
          (ally.stunned || ally.statusEffects?.some((s) => s.kind === 'debuff'))
      );
      return needsHp || needsMp || hasDebuff;
    });
    if (!anyNeedsEffect) {
      setFeedback('Toda a equipe já está com HP/MP cheios!');
      return;
    }
    if (onUseItemOnParty) {
      onUseItemOnParty(item.id);
    } else {
      onUseItemOnAlly(item.id, 'PARTY_ALL');
    }
    setFeedback(`${item.name} aplicado em toda a equipe!`);
  };

  const handleUseOn = (ally: Unit) => {
    if (!activeItem) return;
    if (mode === 'battle' && !isAllyInBattleItemRange(activeUnit, ally)) {
      setFeedback(`${ally.name} está fora de alcance (máx. adjacente ortogonal).`);
      return;
    }
    const needsHp = activeItem.healHp > 0 && ally.hp < ally.maxHp;
    const needsMp = (activeItem.healMp ?? 0) > 0 && ally.mp < ally.maxMp;
    const hasDebuff = Boolean(
      activeItem.purifies &&
        (ally.stunned || ally.statusEffects?.some((s) => s.kind === 'debuff'))
    );
    if (!needsHp && !needsMp && !hasDebuff) {
      setFeedback(`${ally.name} já está com HP/MP cheios!`);
      return;
    }
    onUseItemOnAlly(activeItem.id, ally.id);
    if (mode === 'battle') {
      onClose();
      return;
    }
    setFeedback(`Usado em ${ally.name}!`);
    if (activeItem.quantity <= 1) {
      setSelectedItemId(null);
    }
  };

  return (
    <div
      className={`absolute inset-0 z-50 bg-black/74 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 ${
        isClosing
          ? 'animate-modal-backdrop-out pointer-events-none'
          : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Itens e Mochila"
      onClick={(e) => {
        e.stopPropagation();
        if (!isClosing) onClose();
      }}
    >
      {/* Partículas tecnológicas e anel holográfico ao abrir a mochila */}
      {showTechBurst && !isClosing && (
        <div
          key={techBurstKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <div className="absolute left-1/2 top-1/2 w-[min(320px,65cqw)] aspect-square rounded-full border-2 border-cyan-300/75 shadow-[0_0_24px_rgba(34,211,238,0.55)] animate-tech-bag-ring" />
          <div className="absolute left-1/2 top-1/2 w-[min(220px,45cqw)] aspect-square rounded-full border border-emerald-300/65 animate-tech-bag-ring [animation-delay:70ms]" />
          {TECH_OPEN_PARTICLES.map((pt) => (
            <span
              key={pt.id}
              className="absolute left-1/2 top-1/2 animate-tech-bag-particle"
              style={
                {
                  width: pt.shape === 'bar' ? pt.size * 2.2 : pt.size,
                  height: pt.shape === 'bar' ? Math.max(2, pt.size * 0.45) : pt.size,
                  marginLeft: -pt.size / 2,
                  marginTop: -pt.size / 2,
                  backgroundColor: pt.color,
                  boxShadow: `0 0 10px ${pt.color}`,
                  borderRadius: pt.shape === 'diamond' ? '1px' : '2px',
                  clipPath:
                    pt.shape === 'diamond'
                      ? 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
                      : undefined,
                  '--tp-dx': `${pt.dx}px`,
                  '--tp-dy': `${pt.dy}px`,
                  '--tp-delay': `${pt.delayMs}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div
        className={`relative w-full max-w-[min(560px,94cqw)] max-h-[92cqh] flex flex-col overflow-hidden rounded-2xl bg-[#0B0F26]/97 border-2 border-cyan-300/70 shadow-[0_14px_40px_rgba(0,0,0,0.82)] ${
          isClosing ? 'animate-modal-panel-out' : 'animate-tech-bag-panel'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Varredura holográfica sutil ao abrir */}
        {showTechBurst && !isClosing && (
          <div
            key={`scan-${techBurstKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <div className="w-full h-14 bg-gradient-to-b from-transparent via-cyan-300/24 to-transparent animate-tech-bag-scan" />
          </div>
        )}

        {/* Cabeçalho */}
        <div className="shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#12193B] border-b border-cyan-300/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Backpack className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300 shrink-0" />
            <h2 className="font-display text-base sm:text-xl font-bold text-amber-100 truncate">
              {activeItem ? `Usar ${activeItem.name}` : 'Itens / Mochila'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#080C1F] border border-amber-300/60 font-mono-nums text-[13px] sm:text-sm font-extrabold text-amber-200">
              <EconomyIcon id="coin" className="w-4 h-4" alt="Moedas" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar mochila"
              className="w-8 h-8 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-500/50 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Corpo rolável */}
        <div
          key={activeItem ? `targets-${activeItem.id}` : 'items'}
          className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 sm:p-3.5 space-y-2 animate-modal-view-in"
        >
          {!activeItem ? (
            <div className="space-y-2">
              <div
                className={`px-2.5 py-1.5 rounded-lg border text-[12px] sm:text-[13px] font-bold ${
                  mode === 'explore'
                    ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                    : 'bg-sky-950/60 border-sky-400/50 text-sky-200'
                }`}
              >
                {mode === 'explore'
                  ? 'Uso em Grupo · Aplica em todas as heroínas e aliados desbloqueados'
                  : 'Uso Individual · Própria unidade ou aliada adjacente (alcance 1)'}
              </div>
              {usableItems.length === 0 ? (
                <div className="py-6 text-center text-[13.5px] sm:text-sm text-slate-300">
                  Sua mochila está vazia. Visite a Loja Mágica de Magix ou a Banca de Tóquio!
                </div>
              ) : (
                usableItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      if (mode === 'explore') {
                        handleUseOnParty(item);
                      } else {
                        setSelectedItemId(item.id);
                      }
                    }}
                    className="w-full text-left rounded-xl bg-[#111738] hover:bg-[#1A2352] border border-purple-400/35 hover:border-amber-300/75 px-3 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#090D24] border border-amber-300/40 flex items-center justify-center shrink-0 p-1">
                      <EconomyIcon
                        id={item.iconKey ?? 'melonpan'}
                        className="w-8 h-8 sm:w-9 sm:h-9"
                        alt={item.name}
                      />
                    </div>
                    <div className="flex-1 min-w-0 leading-snug">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-[14px] sm:text-base font-bold text-amber-100">
                          {item.name}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[12px] sm:text-[13px] font-bold text-emerald-200 font-mono-nums">
                          {formatItemEffectLabel(item)}
                        </span>
                        {mode === 'explore' && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-300/35 text-[11px] font-bold text-emerald-200">
                            Grupo
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] sm:text-sm text-slate-200 mt-0.5">
                        {item.description}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#080C1F] border border-amber-300/45 font-mono-nums text-[13.5px] sm:text-sm font-extrabold text-amber-200 shrink-0">
                      x{item.quantity}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-[13.5px] sm:text-sm font-semibold text-amber-200/95 px-0.5">
                Escolha a própria unidade ou aliada adjacente (alcance 1) para{' '}
                <span className="text-emerald-300">{formatItemEffectLabel(activeItem)}</span>:
              </div>
              {targetAllies.map((ally) => {
                const hpPct = Math.max(0, Math.min(100, (ally.hp / Math.max(1, ally.maxHp)) * 100));
                const mpPct = Math.max(0, Math.min(100, (ally.mp / Math.max(1, ally.maxMp)) * 100));
                const isDead = ally.hp <= 0;
                const inRange = isAllyInBattleItemRange(activeUnit, ally);
                const disabled = isDead || !inRange;
                const rangeTag = getBattleItemRangeTag(activeUnit, ally);
                return (
                  <button
                    key={ally.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleUseOn(ally)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center gap-3 transition-colors ${
                      disabled
                        ? 'bg-slate-900/70 border-slate-700 opacity-50 cursor-not-allowed'
                        : 'bg-[#111738] hover:bg-[#1B265B] border-amber-300/45 hover:border-amber-300 cursor-pointer'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-lg overflow-hidden border border-amber-300/60 bg-[#080C1F] shrink-0">
                      <PortraitAvatar
                        templateId={ally.templateId}
                        name={ally.name}
                        mood={ally.hp <= ally.maxHp * 0.35 ? 'damage' : 'neutral'}
                      />
                    </div>
                    <div className="flex-1 min-w-0 leading-tight">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[14px] sm:text-base font-bold text-amber-100 truncate">
                          {ally.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                            isDead
                              ? 'bg-slate-800 text-slate-400'
                              : rangeTag === 'Você'
                              ? 'bg-amber-500/20 border border-amber-300/50 text-amber-200'
                              : rangeTag === 'Adjacente'
                              ? 'bg-emerald-500/20 border border-emerald-300/50 text-emerald-200'
                              : 'bg-rose-950/60 border border-rose-400/35 text-rose-300'
                          }`}
                        >
                          {isDead ? 'Derrotada' : rangeTag}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-1 font-mono-nums text-[12.5px] sm:text-[13px]">
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-300 w-6 font-bold">HP</span>
                          <div className="flex-1 h-2 bg-slate-900 rounded-sm overflow-hidden">
                            <div className="h-full bg-emerald-400" style={{ width: `${hpPct}%` }} />
                          </div>
                          <span className="text-slate-50 w-14 text-right font-bold">
                            {ally.hp}/{ally.maxHp}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sky-300 w-6 font-bold">MP</span>
                          <div className="flex-1 h-2 bg-slate-900 rounded-sm overflow-hidden">
                            <div className="h-full bg-sky-400" style={{ width: `${mpPct}%` }} />
                          </div>
                          <span className="text-slate-50 w-14 text-right font-bold">
                            {ally.mp}/{ally.maxMp}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rodapé fixo */}
        <div className="shrink-0 px-3.5 py-2.5 bg-[#0D1330] border-t border-[#E5C97B]/30 flex items-center justify-between gap-2">
          {activeItem ? (
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setSelectedItemId(null);
              }}
              className="min-h-[34px] flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-400/50 text-slate-100 text-[13px] sm:text-sm font-bold cursor-pointer touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4" />
              Voltar
            </button>
          ) : (
            <span className="text-[13px] sm:text-sm font-semibold text-emerald-300 truncate">
              {feedback ??
                (mode === 'explore'
                  ? 'Toque em um item para curar toda a equipe.'
                  : 'Toque em um item para escolher a aliada adjacente.')}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-4 py-1.5 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-amber-300/45 text-amber-100 text-[13px] sm:text-sm font-bold cursor-pointer shrink-0 touch-manipulation"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
