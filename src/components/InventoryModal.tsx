import React, { useState } from 'react';
import { Backpack, ChevronLeft, X } from 'lucide-react';
import { formatItemEffectLabel } from '../game/economy';
import {
  MAX_LEVEL,
  XP_PER_LEVEL,
  formatLevelLabel,
  templateToHeroId,
} from '../game/progression';
import type { HeroProgressMap, InventoryItem, Unit } from '../game/types';
import { EconomyIcon } from './EconomyIcon';
import { PortraitAvatar } from './PortraitAvatar';

interface InventoryModalProps {
  coins: number;
  inventory: InventoryItem[];
  allies: Unit[];
  heroProgress?: HeroProgressMap;
  mode: 'explore' | 'battle';
  activeChapter?: 'chapter1' | 'chapter2_zenith';
  onUseItemOnAlly: (itemId: string, allyId: string) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  coins,
  inventory,
  allies,
  heroProgress,
  mode,
  activeChapter,
  onUseItemOnAlly,
  onClose,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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
  const activeItem = usableItems.find((it) => it.id === selectedItemId) ?? null;

  const handleUseOn = (ally: Unit) => {
    if (!activeItem) return;
    const needsHp = activeItem.healHp > 0 && ally.hp < ally.maxHp;
    const needsMp = (activeItem.healMp ?? 0) > 0 && ally.mp < ally.maxMp;
    if (!needsHp && !needsMp) {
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
      className="absolute inset-0 z-50 bg-black/74 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Itens e Mochila"
    >
      <div className="w-full max-w-[min(560px,94cqw)] max-h-[92cqh] flex flex-col overflow-hidden rounded-2xl bg-[#0B0F26]/97 border-2 border-[#E5C97B]/80 shadow-[0_14px_40px_rgba(0,0,0,0.82)]">
        {/* Cabeçalho */}
        <div className="shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#12193B] border-b border-[#E5C97B]/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Backpack className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300 shrink-0" />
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
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 sm:p-3.5 space-y-2">
          {!activeItem && heroProgress && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2 border-b border-[#E5C97B]/25">
              {(isZenith
                ? ([
                    {
                      id: 'ami',
                      label: 'Ami / Sailor Mercury',
                      accent: 'bg-sky-300',
                      text: 'text-sky-200',
                      unit: targetAllies.find(
                        (a) =>
                          a.templateId === 'ami_civil' || a.templateId === 'sailor_mercury'
                      ),
                    },
                    {
                      id: 'tecna',
                      label: 'Tecna',
                      accent: 'bg-emerald-300',
                      text: 'text-emerald-200',
                      unit: targetAllies.find((a) => a.templateId === 'tecna_winx'),
                    },
                  ] as const)
                : ([
                    {
                      id: 'bunny',
                      label: 'Bunny / Sailor Moon',
                      accent: 'bg-pink-300',
                      text: 'text-pink-200',
                      unit: targetAllies.find(
                        (a) =>
                          a.templateId === 'bunny_civil' || a.templateId === 'sailor_moon'
                      ),
                    },
                    {
                      id: 'stella',
                      label: 'Stella',
                      accent: 'bg-amber-300',
                      text: 'text-amber-200',
                      unit: targetAllies.find(
                        (a) =>
                          a.templateId === 'stella_civil' || a.templateId === 'stella_winx'
                      ),
                    },
                  ] as const)
              ).map((hero) => {
                const entry = heroProgress[hero.id];
                const isMax = entry.level >= MAX_LEVEL;
                const xpPct = isMax
                  ? 100
                  : Math.max(0, Math.min(100, (entry.xp / XP_PER_LEVEL) * 100));
                return (
                  <div
                    key={hero.id}
                    className="rounded-lg bg-[#0F1638] border border-amber-300/30 px-2.5 py-2 leading-tight"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`text-[13px] sm:text-sm font-bold truncate ${hero.text}`}>
                        {hero.label}
                      </span>
                      <span className="font-mono-nums text-[13px] font-extrabold text-amber-300 shrink-0">
                        {formatLevelLabel(entry.level)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 font-mono-nums text-[12px] sm:text-[13px]">
                      <span className="text-amber-200 shrink-0">XP</span>
                      <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                        <div
                          className={`h-full ${hero.accent}`}
                          style={{ width: `${xpPct}%` }}
                        />
                      </div>
                      {!isMax && (
                        <span className="text-slate-100 shrink-0">
                          {entry.xp}/{XP_PER_LEVEL}
                        </span>
                      )}
                    </div>
                    {hero.unit && (
                      <div className="mt-1 font-mono-nums text-[12.5px] sm:text-[13px] text-slate-200 flex items-center justify-between">
                        <span>
                          HP {hero.unit.hp}/{hero.unit.maxHp}
                        </span>
                        <span>Poder +{entry.bonusPower}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!activeItem ? (
            usableItems.length === 0 ? (
              <div className="py-6 text-center text-[13.5px] sm:text-sm text-slate-300">
                Sua mochila está vazia. Visite a Banca de Tóquio para comprar lanches!
              </div>
            ) : (
              usableItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setSelectedItemId(item.id);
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
            )
          ) : (
            <div className="space-y-2">
              <div className="text-[13.5px] sm:text-sm font-semibold text-amber-200/95 px-0.5">
                Escolha qual aliada vai receber{' '}
                <span className="text-emerald-300">{formatItemEffectLabel(activeItem)}</span>:
              </div>
              {targetAllies.map((ally) => {
                const hpPct = Math.max(0, Math.min(100, (ally.hp / Math.max(1, ally.maxHp)) * 100));
                const mpPct = Math.max(0, Math.min(100, (ally.mp / Math.max(1, ally.maxMp)) * 100));
                const isDead = ally.hp <= 0;
                return (
                  <button
                    key={ally.id}
                    type="button"
                    disabled={isDead}
                    onClick={() => handleUseOn(ally)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center gap-3 transition-colors ${
                      isDead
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
                        {(() => {
                          const hid = templateToHeroId(ally.templateId);
                          const entry = hid ? heroProgress?.[hid] : undefined;
                          if (!entry && !ally.level) return null;
                          const lvl = entry?.level ?? ally.level ?? 1;
                          const xp = entry?.xp ?? ally.xp ?? 0;
                          const isMax = lvl >= MAX_LEVEL;
                          return (
                            <span className="font-mono-nums text-[12.5px] sm:text-[13px] font-bold text-amber-300 shrink-0">
                              {isMax
                                ? formatLevelLabel(lvl)
                                : `${formatLevelLabel(lvl)} · ${xp}/${XP_PER_LEVEL} XP`}
                            </span>
                          );
                        })()}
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
              className="min-h-[34px] flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-400/50 text-slate-100 text-[13px] sm:text-sm font-bold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Voltar
            </button>
          ) : (
            <span className="text-[13px] sm:text-sm font-semibold text-emerald-300 truncate">
              {feedback ?? 'Toque em um item para escolher a aliada.'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-4 py-1.5 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-amber-300/45 text-amber-100 text-[13px] sm:text-sm font-bold cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
