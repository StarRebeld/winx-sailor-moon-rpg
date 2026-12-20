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
      <div className="w-full max-w-[min(460px,92cqw)] max-h-[92cqh] flex flex-col overflow-hidden rounded-2xl bg-[#0B0F26]/97 border-2 border-[#E5C97B]/80 shadow-[0_14px_40px_rgba(0,0,0,0.8)]">
        {/* Cabeçalho fixo com saldo de moedas */}
        <div className="shrink-0 px-3 py-1.5 sm:px-3.5 sm:py-2 bg-[#12193B] border-b border-[#E5C97B]/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-bold text-amber-100 truncate">
              Banca de Tóquio · Loja
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#080C1F] border border-amber-300/60 font-mono-nums text-xs sm:text-sm font-extrabold text-amber-200">
              <EconomyIcon id="coin" className="w-4 h-4 sm:w-5 sm:h-5" alt="Moedas" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar loja"
              className="w-7 h-7 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-500/50 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lista compacta dos 3 itens (visíveis sem rolagem em 360px de altura) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2 sm:p-3 space-y-1.5 sm:space-y-2">
          {SHOP_CATALOG.map((item) => {
            const owned = inventory.find((it) => it.id === item.id)?.quantity ?? 0;
            const canAfford = coins >= item.price;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#111738] border border-purple-400/35 px-2.5 py-1.5 sm:px-3 sm:py-2 flex items-center gap-2.5"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#090D24] border border-amber-300/40 flex items-center justify-center shrink-0 p-1">
                  <EconomyIcon id={item.iconKey} className="w-8 h-8 sm:w-10 sm:h-10" alt={item.name} />
                </div>

                <div className="flex-1 min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display text-xs sm:text-sm font-bold text-amber-100">
                      {item.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9.5px] sm:text-[10px] font-bold text-emerald-200 font-mono-nums">
                      {formatItemEffectLabel(item)}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-300 mt-0.5 truncate">
                    {item.description}
                  </div>
                  <div className="text-[9.5px] sm:text-[10px] text-slate-400 font-mono-nums">
                    Na mochila: <span className="text-amber-200 font-bold">{owned}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(item.id, item.name, item.price)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-xl border font-bold text-[11px] sm:text-xs flex items-center gap-1.5 whitespace-nowrap transition-all ${
                    canAfford
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-[#090B1A] border-white cursor-pointer shadow-md'
                      : 'bg-slate-800/80 border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <EconomyIcon id="coin" className="w-3.5 h-3.5" alt="Preço" />
                  <span className="font-mono-nums">{item.price}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Rodapé fixo com feedback & botão Sair */}
        <div className="shrink-0 px-3.5 py-2 bg-[#0D1330] border-t border-[#E5C97B]/30 flex items-center justify-between gap-2">
          <span
            className={`text-[11px] font-semibold truncate ${
              feedback?.includes('insuficientes') ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {feedback ?? 'Escolha um lanche para guardar na mochila.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-amber-300/45 text-amber-100 text-xs font-bold cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
