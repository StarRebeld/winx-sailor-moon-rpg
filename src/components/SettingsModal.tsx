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
      className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-[clamp(8px,2cqh,16px)]"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações"
    >
      <div className="w-full max-w-[min(560px,94cqw)] max-h-[92cqh] flex flex-col rounded-2xl bg-[#0B0F26] border border-amber-300/40 shadow-2xl overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3 border-b border-slate-700/70">
          <h2 className="font-display text-base sm:text-xl font-bold text-amber-200">
            Configurações
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 sm:p-4 space-y-3 text-[13.5px] sm:text-[15px]">
          {/* Música Sintetizada */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-tight">
                  Música Cósmica (Web Audio)
                </div>
                <div className="text-[12.5px] sm:text-[13px] text-slate-300 leading-snug">
                  Trilhas de abertura, exploração e batalha
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, bgmEnabled: !settings.bgmEnabled })
                }
                className={`min-h-[36px] sm:min-h-[40px] px-4 rounded-xl border font-semibold text-[13px] sm:text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.bgmEnabled
                    ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}
              >
                {settings.bgmEnabled ? 'Ligada' : 'Desligada'}
              </button>
            </div>
            <div className="flex items-center gap-2.5 pl-0.5">
              <span className="text-[13px] text-slate-300 shrink-0 w-16">
                Volume
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.bgmVolume}
                disabled={!settings.bgmEnabled}
                onChange={(e) =>
                  onChange({ ...settings, bgmVolume: Number(e.target.value) })
                }
                aria-label="Volume da Música"
                className="flex-1 accent-amber-400 disabled:opacity-40 cursor-pointer"
              />
              <span className="font-mono-nums text-[13px] font-bold text-amber-200 w-11 text-right shrink-0">
                {Math.round(settings.bgmVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Efeitos Sonoros */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-tight">
                  Efeitos Sonoros e Vozes
                </div>
                <div className="text-[12.5px] sm:text-[13px] text-slate-300 leading-snug">
                  Magias, moedas, diálogos e vitória
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, sfxEnabled: !settings.sfxEnabled })
                }
                className={`min-h-[36px] sm:min-h-[40px] px-4 rounded-xl border font-semibold text-[13px] sm:text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.sfxEnabled
                    ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}
              >
                {settings.sfxEnabled ? 'Ligados' : 'Desligados'}
              </button>
            </div>
            <div className="flex items-center gap-2.5 pl-0.5">
              <span className="text-[13px] text-slate-300 shrink-0 w-16">
                Volume
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                disabled={!settings.sfxEnabled}
                onChange={(e) =>
                  onChange({ ...settings, sfxVolume: Number(e.target.value) })
                }
                aria-label="Volume dos Efeitos"
                className="flex-1 accent-amber-400 disabled:opacity-40 cursor-pointer"
              />
              <span className="font-mono-nums text-[13px] font-bold text-amber-200 w-11 text-right shrink-0">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Câmera Suave com Zoom */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-slate-100 leading-tight">
                Zoom Dinâmico de Câmera
              </div>
              <div className="text-[12.5px] sm:text-[13px] text-slate-300 leading-snug">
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
              className={`min-h-[36px] sm:min-h-[40px] px-4 rounded-xl border font-semibold text-[13px] sm:text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                settings.cameraZoomEnabled
                  ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              {settings.cameraZoomEnabled ? 'Ativo' : 'Fixo'}
            </button>
          </div>

          {/* Dificuldade da IA */}
          <div className="space-y-1.5 rounded-xl bg-slate-900/65 border border-amber-300/25 p-2.5 sm:p-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-tight">
                  Dificuldade da IA
                </div>
                <div className="text-[12px] sm:text-[12.5px] text-amber-200/85 leading-snug">
                  {(settings.difficulty ?? 'normal') === 'story'
                    ? 'Inimigos causam -20% de dano e variam mais os alvos'
                    : (settings.difficulty ?? 'normal') === 'veteran'
                    ? 'IA agressiva que otimiza debuffs e foco tático'
                    : 'IA tática equilibrada completa (padrão)'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'story', label: 'História' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'veteran', label: 'Veterano' },
                  ] as const
                ).map((opt) => {
                  const active = (settings.difficulty ?? 'normal') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ ...settings, difficulty: opt.id })}
                      className={`min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-xl border text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? opt.id === 'veteran'
                            ? 'bg-rose-600 border-amber-300 text-white'
                            : opt.id === 'story'
                            ? 'bg-emerald-600 border-amber-200 text-white'
                            : 'bg-purple-600 border-amber-300 text-white'
                          : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Velocidade de Diálogo */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-slate-100 leading-tight">
                Velocidade dos Diálogos
              </div>
              <div className="text-[12.5px] sm:text-[13px] text-slate-300 leading-snug">
                Ritmo de escrita das caixas JRPG
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {(['normal', 'fast'] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChange({ ...settings, dialogueSpeed: spd })}
                  className={`min-h-[36px] sm:min-h-[40px] px-3.5 rounded-xl border text-[13px] sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.dialogueSpeed === spd
                      ? 'bg-purple-600 border-amber-300 text-white'
                      : 'bg-slate-800 border-slate-600 text-slate-200'
                  }`}
                >
                  {spd === 'normal' ? 'Normal' : 'Rápida'}
                </button>
              ))}
            </div>
          </div>

          {/* Acessibilidade: Reduzir Movimento & Avanço Automático de Turno */}
          <div className="space-y-2.5 rounded-xl bg-slate-900/65 border border-sky-300/25 p-2.5 sm:p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-tight">
                  Reduzir Movimento / Vibração
                </div>
                <div className="text-[12px] sm:text-[12.5px] text-slate-300 leading-snug">
                  Suaviza tremores de câmera e congelamento de impacto (hit-stop)
                </div>
              </div>
              <button
                type="button"
                aria-pressed={Boolean(settings.reducedMotion)}
                onClick={() =>
                  onChange({
                    ...settings,
                    reducedMotion: !settings.reducedMotion,
                  })
                }
                className={`min-h-[34px] sm:min-h-[38px] px-3.5 rounded-xl border font-semibold text-[12.5px] sm:text-[13px] whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.reducedMotion
                    ? 'bg-sky-400 text-[#090B1A] border-sky-200'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}
              >
                {settings.reducedMotion ? 'Ativo' : 'Padrão'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-tight">
                  Avançar Turno Automático
                </div>
                <div className="text-[12px] sm:text-[12.5px] text-slate-300 leading-snug">
                  Inicia a fase inimiga assim que todas as aliadas agirem
                </div>
              </div>
              <button
                type="button"
                aria-pressed={settings.autoEndTurn !== false}
                onClick={() =>
                  onChange({
                    ...settings,
                    autoEndTurn: settings.autoEndTurn === false,
                  })
                }
                className={`min-h-[34px] sm:min-h-[38px] px-3.5 rounded-xl border font-semibold text-[12.5px] sm:text-[13px] whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.autoEndTurn !== false
                    ? 'bg-emerald-500 text-[#090B1A] border-emerald-200'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}
              >
                {settings.autoEndTurn !== false ? 'Ativo' : 'Manual'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1.5 border-t border-slate-700/50">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-tight">
                  Transformações em Batalha
                </div>
                <div className="text-[12px] sm:text-[12.5px] text-slate-300 leading-snug">
                  {(settings.battleTransforms ?? 'always') === 'off'
                    ? 'Inicia o combate direto sem sequência de transformação'
                    : (settings.battleTransforms ?? 'always') === 'skip_repeat'
                    ? 'Mostra cada heroína apenas na 1ª batalha da sessão'
                    : 'Exibe automaticamente ao iniciar batalhas (toque para pular)'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'always', label: 'Sempre' },
                    { id: 'skip_repeat', label: '1ª vez' },
                    { id: 'off', label: 'Desligar' },
                  ] as const
                ).map((opt) => {
                  const active = (settings.battleTransforms ?? 'always') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChange({ ...settings, battleTransforms: opt.id })
                      }
                      className={`min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-xl border text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? opt.id === 'off'
                            ? 'bg-slate-600 border-amber-200 text-white'
                            : opt.id === 'skip_repeat'
                            ? 'bg-sky-500 border-amber-200 text-[#090B1A]'
                            : 'bg-purple-600 border-amber-300 text-white'
                          : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Opacidade da Grade Tática */}
          <div>
            <div className="flex items-center justify-between text-[13.5px] sm:text-sm mb-1">
              <span className="font-semibold text-slate-100">
                Visibilidade da Grade Tática
              </span>
              <span className="font-mono-nums font-bold text-amber-200">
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
        </div>

        {/* Rodapé fixo com Apagar Save + Fechar */}
        <div className="shrink-0 px-4 py-2.5 sm:px-5 border-t border-slate-700/70 bg-[#080C20] flex items-center justify-between gap-2">
          {hasSave ? (
            <button
              type="button"
              onClick={onClearSave}
              className="min-h-[36px] sm:min-h-[40px] px-3.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/45 text-rose-200 text-[13px] sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Apagar Save</span>
            </button>
          ) : (
            <span className="text-[13px] text-slate-300 truncate">
              Sem progresso salvo no momento
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] sm:min-h-[40px] px-4 rounded-xl bg-[#1A2250] hover:bg-[#273373] border border-amber-300/45 text-amber-100 text-[13px] sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
