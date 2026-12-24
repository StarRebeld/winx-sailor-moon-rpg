import React from 'react';
import { Clock, Download, Save, Trash2, Upload, X } from 'lucide-react';
import {
  ALL_SAVE_SLOT_IDS,
  formatSaveTimestamp,
  resolveLeaderPortraitTemplateId,
  type SaveSlotData,
  type SaveSlotId,
  type SaveSlotsRecord,
} from '../game/saveSlots';
import { EconomyIcon } from './EconomyIcon';
import { PortraitAvatar } from './PortraitAvatar';

interface SaveLoadModalProps {
  open: boolean;
  slots: SaveSlotsRecord;
  currentMapName: string;
  currentAvgLevel: number;
  currentCoins: number;
  onSaveManual: (slotId: Exclude<SaveSlotId, 'auto'>) => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  open,
  slots,
  currentMapName,
  currentAvgLevel,
  currentCoins,
  onSaveManual,
  onLoadSlot,
  onDeleteSlot,
  onClose,
}) => {
  if (!open) return null;

  const renderSlotCard = (slotId: SaveSlotId) => {
    const isAuto = slotId === 'auto';
    const data: SaveSlotData | undefined = slots[slotId];
    const title = isAuto
      ? 'Auto-Save'
      : slotId === 'slot_1'
      ? 'Slot Manual 1'
      : slotId === 'slot_2'
      ? 'Slot Manual 2'
      : 'Slot Manual 3';

    return (
      <div
        key={slotId}
        className={`rounded-xl border-2 p-3 flex items-center gap-3 transition ${
          isAuto
            ? data
              ? 'bg-[#101C3E]/95 border-cyan-400/70'
              : 'bg-[#0C142B]/85 border-cyan-400/35'
            : data
            ? 'bg-[#141A40]/95 border-[#E5C97B]/65'
            : 'bg-[#0D1229]/85 border-slate-700/75'
        }`}
      >
        <div
          className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 flex items-center justify-center bg-[#070B1E] ${
            isAuto ? 'border-cyan-300/65' : data ? 'border-[#E5C97B]/75' : 'border-slate-700'
          }`}
        >
          {data ? (
            <PortraitAvatar
              templateId={resolveLeaderPortraitTemplateId(data.leaderId)}
              name={data.leaderId}
              mood="neutral"
            />
          ) : (
            <Save className="w-6 h-6 text-slate-600" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-xs font-black uppercase tracking-wider ${
                isAuto ? 'text-cyan-300' : 'text-[#FACC15]'
              }`}
            >
              {title}
            </span>
            {isAuto && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/45 text-cyan-100">
                Automático (Mapa & Vitória)
              </span>
            )}
            {data?.triggerReason && (
              <span className="text-[10px] font-semibold text-slate-300">
                · {data.triggerReason}
              </span>
            )}
          </div>

          {data ? (
            <>
              <div className="text-sm font-black text-white truncate">
                {data.mapName}{' '}
                <span className="text-xs font-bold text-purple-200">
                  · {data.chapterLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-bold text-slate-200">
                <span className="text-emerald-300">Nv. Médio {data.avgLevel}</span>
                <span className="flex items-center gap-1 text-amber-200">
                  <EconomyIcon id="coin" className="w-3.5 h-3.5" alt="Moedas" />
                  {data.coins}
                </span>
                <span className="text-cyan-200">Chaves {data.lightKeysCount}/3</span>
                <span className="flex items-center gap-1 text-slate-300">
                  <Clock className="w-3 h-3" />
                  {formatSaveTimestamp(data.savedAt)}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400 italic">
              {isAuto
                ? 'Será criado automaticamente ao trocar de mapa ou vencer uma batalha.'
                : 'Espaço vazio — clique em Salvar para gravar seu progresso atual.'}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 shrink-0">
          {!isAuto && (
            <button
              type="button"
              onClick={() => onSaveManual(slotId)}
              className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#0B0F26] text-xs font-black flex items-center justify-center gap-1 border border-amber-200 cursor-pointer touch-manipulation"
            >
              <Upload className="w-3.5 h-3.5" />
              Salvar
            </button>
          )}
          {data && (
            <button
              type="button"
              onClick={() => onLoadSlot(slotId)}
              className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-100 text-xs font-black flex items-center justify-center gap-1 border border-cyan-300/65 cursor-pointer touch-manipulation"
            >
              <Download className="w-3.5 h-3.5" />
              Carregar
            </button>
          )}
          {data && (
            <button
              type="button"
              onClick={() => onDeleteSlot(slotId)}
              aria-label={`Apagar ${title}`}
              className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-800/75 text-rose-200 border border-rose-400/45 flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="absolute inset-0 z-40 bg-[#050816]/84 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3">
      <div className="w-full max-w-[660px] max-h-[94vh] flex flex-col rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B] p-3 sm:p-4 shadow-2xl overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-slate-700/70">
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
              Progresso da Campanha
            </div>
            <h3 className="text-sm sm:text-lg font-black text-amber-100 flex items-center gap-2 truncate">
              <Save className="w-4 h-4 text-[#FACC15] shrink-0" />
              Salvar / Carregar Jogo
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu de salvamento"
            className="w-8 h-8 rounded-lg bg-[#1A2250] hover:bg-[#273373] border border-slate-500/50 text-slate-200 flex items-center justify-center cursor-pointer shrink-0 touch-manipulation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="shrink-0 mt-2 px-3 py-1.5 sm:py-2 rounded-xl bg-[#10173A]/90 border border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200 font-bold">
          <span>
            Atual: <strong className="text-amber-100">{currentMapName}</strong>
          </span>
          <div className="flex items-center gap-3">
            <span className="text-emerald-300">Nv. Médio {currentAvgLevel}</span>
            <span className="flex items-center gap-1 text-amber-200">
              <EconomyIcon id="coin" className="w-3.5 h-3.5" alt="Moedas" />
              {currentCoins}
            </span>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto py-2.5 sm:py-3 space-y-2 sm:space-y-2.5">
          {ALL_SAVE_SLOT_IDS.map((slotId) => renderSlotCard(slotId))}
        </div>

        <div className="shrink-0 pt-2 border-t border-slate-700/70 flex items-center justify-between gap-2">
          <p className="text-[10.5px] sm:text-[11px] text-slate-400 truncate">
            Restaura níveis, equipamentos, inventário, moedas, chaves, baús e história.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-4 py-1.5 rounded-xl bg-[#1A2250] hover:bg-[#273373] border border-amber-300/45 text-amber-100 text-xs font-bold cursor-pointer shrink-0 touch-manipulation"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
