import React, { useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { SHOP_CATALOG, formatItemEffectLabel } from '../game/economy';
import type { InventoryItem } from '../game/types';
import { EconomyIcon } from './EconomyIcon';

interface ShopModalProps {
  coins: number;
  inventory: InventoryItem[];
  onBuy: (itemId: string) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  coins,
  inventory,
  onBuy,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleBuy = (itemId: string, name: string, price: number) => {
    if (coins < price) {
      setFeedback('Moedas insuficientes!');
      return;
    }
    onBuy(itemId);
    setFeedback(`+1 ${name} adicionado à mochila!`);
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/72 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Loja do Vendedor da Banca"
    >
      <div className="w-full max-w-[min(560px,94cqw)] max-h-[92cqh] flex flex-col overflow-hidden rounded-2xl bg-[#0B0F26]/97 border-2 border-[#E5C97B]/80 shadow-[0_14px_40px_rgba(0,0,0,0.8)]">
        {/* Cabeçalho fixo com saldo de moedas */}
        <div className="shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#12193B] border-b border-[#E5C97B]/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
            <h2 className="font-display text-base sm:text-xl font-bold text-amber-100 truncate">
              Banca de Tóquio · Loja
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#080C1F] border border-amber-300/60 font-mono-nums text-[13px] sm:text-sm font-extrabold text-amber-200">
              <EconomyIcon id="coin" className="w-4 h-4 sm:w-5 sm:h-5" alt="Moedas" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar loja"
              className="w-8 h-8 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-500/50 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Lista dos itens com scroll interno */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 sm:p-3.5 space-y-2">
          {SHOP_CATALOG.map((item) => {
            const owned = inventory.find((it) => it.id === item.id)?.quantity ?? 0;
            const canAfford = coins >= item.price;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#111738] border border-purple-400/35 px-3 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-3"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#090D24] border border-amber-300/40 flex items-center justify-center shrink-0 p-1">
                  <EconomyIcon id={item.iconKey} className="w-9 h-9 sm:w-10 sm:h-10" alt={item.name} />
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
                  <div className="text-[12.5px] sm:text-[13px] text-slate-300 font-mono-nums mt-0.5">
                    Na mochila: <span className="text-amber-200 font-bold">{owned}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(item.id, item.name, item.price)}
                  className={`shrink-0 min-h-[38px] px-3 py-1.5 rounded-xl border font-bold text-[13.5px] sm:text-sm flex items-center gap-1.5 whitespace-nowrap transition-all touch-manipulation ${
                    canAfford
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-[#090B1A] border-white cursor-pointer shadow-md'
                      : 'bg-slate-800/80 border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <EconomyIcon id="coin" className="w-4 h-4" alt="Preço" />
                  <span className="font-mono-nums">{item.price}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Rodapé fixo com feedback & botão Sair */}
        <div className="shrink-0 px-3.5 py-2.5 bg-[#0D1330] border-t border-[#E5C97B]/30 flex items-center justify-between gap-2">
          <span
            className={`text-[13px] sm:text-sm font-semibold truncate ${
              feedback?.includes('insuficientes') ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {feedback ?? 'Escolha um lanche para guardar na mochila.'}
          </span>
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
