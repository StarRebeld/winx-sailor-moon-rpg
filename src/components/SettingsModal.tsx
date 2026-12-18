import React from 'react';
import { Trash2, X } from 'lucide-react';
import type { GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  hasSave: boolean;
  onChange: (next: GameSettings) => void;
  onClearSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  hasSave,
  onChange,
  onClearSave,
  onClose,
}) => {
  return (
    <div
      className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0B0F26] border border-amber-300/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-700/70">
          <h2 className="font-display text-lg font-bold text-amber-200">
            Configurações
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          {/* Música Sintetizada */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-slate-100">
                Música Cósmica (Web Audio)
              </div>
              <div className="text-xs text-slate-400">
                Trilha ambiente sintetizada no navegador
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({ ...settings, bgmEnabled: !settings.bgmEnabled })
              }
              className={`min-h-[44px] px-4 rounded-xl border font-semibold text-xs cursor-pointer ${
                settings.bgmEnabled
                  ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}
            >
              {settings.bgmEnabled ? 'Ligada' : 'Desligada'}
            </button>
          </div>

          {/* Efeitos Sonoros */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-slate-100">
                Efeitos Sonoros de Batalha
              </div>
              <div className="text-xs text-slate-400">
                Golpes, magias, cut-ins e regeneração de MP
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({ ...settings, sfxEnabled: !settings.sfxEnabled })
              }
              className={`min-h-[44px] px-4 rounded-xl border font-semibold text-xs cursor-pointer ${
                settings.sfxEnabled
                  ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}
            >
              {settings.sfxEnabled ? 'Ligados' : 'Desligados'}
            </button>
          </div>

          {/* Câmera Suave com Zoom */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-slate-100">
                Zoom Dinâmico de Câmera
              </div>
              <div className="text-xs text-slate-400">
                Aproximação suave durante diálogos e ataques
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...settings,
                  cameraZoomEnabled: !settings.cameraZoomEnabled,
                })
              }
              className={`min-h-[44px] px-4 rounded-xl border font-semibold text-xs cursor-pointer ${
                settings.cameraZoomEnabled
                  ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}
            >
              {settings.cameraZoomEnabled ? 'Ativo' : 'Fixo'}
            </button>
          </div>

          {/* Velocidade de Diálogo */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-slate-100">
                Velocidade dos Diálogos
              </div>
              <div className="text-xs text-slate-400">
                Ritmo de escrita das caixas JRPG
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {(['normal', 'fast'] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChange({ ...settings, dialogueSpeed: spd })}
                  className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    settings.dialogueSpeed === spd
                      ? 'bg-purple-600 border-amber-300 text-white'
                      : 'bg-slate-800 border-slate-600 text-slate-300'
                  }`}
                >
                  {spd === 'normal' ? 'Normal' : 'Rápida'}
                </button>
              ))}
            </div>
          </div>

          {/* Opacidade da Grade Tática */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-100">
                Visibilidade da Grade Tática
              </span>
              <span className="font-mono-nums text-amber-200">
                {Math.round(settings.gridOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={settings.gridOpacity}
              onChange={(e) =>
                onChange({ ...settings, gridOpacity: Number(e.target.value) })
              }
              aria-label="Visibilidade da Grade Tática"
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          {hasSave && (
            <div className="pt-2 border-t border-slate-700/70 flex justify-end">
              <button
                type="button"
                onClick={onClearSave}
                className="min-h-[44px] px-4 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Apagar Progresso Salvo</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
