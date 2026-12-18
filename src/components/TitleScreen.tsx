import React, { useMemo, useState } from 'react';
import { BookOpen, Play, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import { TITLE_ASSETS } from '../config/assetRegistry';

interface TitleScreenProps {
  hasSave: boolean;
  bgmEnabled: boolean;
  onStartPrologue: () => void;
  onContinue: () => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  onToggleAudio: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  bgmEnabled,
  onStartPrologue,
  onContinue,
  onOpenGallery,
  onOpenSettings,
  onToggleAudio,
}) => {
  const [bgError, setBgError] = useState(false);

  const stars = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${(i * 29 + 7) % 96}%`,
        top: `${(i * 19 + 11) % 88}%`,
        size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
        twinkle: i % 3 === 0,
        delay: `${(i % 6) * 0.5}s`,
        color: i % 3 === 0 ? '#FDE047' : i % 2 === 0 ? '#C084FC' : '#FFFFFF',
      })),
    []
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060714]">
      {/* Arte de fundo 16:9 */}
      {!bgError ? (
        <img
          src={TITLE_ASSETS.backdropUrl}
          alt="Cenário cósmico mágico de Winx X Sailor Moon"
          referrerPolicy="no-referrer"
          onError={() => setBgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 30%, #4C1D95 0%, #1E1B4B 45%, #060714 100%)',
          }}
        />
      )}

      {/* Scrim medido à esquerda para leitura nítida sobre o espaço negativo */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,7,20,0.92) 0%, rgba(10,12,32,0.72) 46%, rgba(6,7,20,0.12) 100%)',
        }}
      />

      {/* Partículas brilhantes douradas e roxas + estrelas */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {stars.map((s) => (
          <span
            key={s.id}
            className={`absolute rounded-full ${s.twinkle ? 'animate-pulse' : ''}`}
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              backgroundColor: s.color,
              boxShadow: `0 0 8px ${s.color}`,
              animationDelay: s.delay,
            }}
          />
        ))}
        {/* Luas crescentes flutuantes decorativas */}
        <svg
          viewBox="0 0 64 64"
          className="absolute right-[12%] top-[16%] w-10 h-10 opacity-75 animate-float-slow"
          aria-hidden="true"
        >
          <path
            d="M38 10C24 12 14 24 16 38C18 50 28 58 40 58C29 53 24 42 26 30C28 20 32 14 38 10Z"
            fill="#FDE047"
          />
        </svg>
      </div>

      {/* Botão de Áudio discreto ancorado no canto superior direito */}
      <div className="absolute top-2 right-2 z-20">
        <button
          type="button"
          onClick={onToggleAudio}
          aria-label={bgmEnabled ? 'Silenciar música e efeitos' : 'Ativar música e efeitos'}
          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1025]/88 border border-amber-300/35 text-amber-100 hover:border-amber-300/70 transition-colors flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow"
        >
          {bgmEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
          <span>{bgmEnabled ? 'Som Ativo' : 'Mudo'}</span>
        </button>
      </div>

      {/* Bloco Principal (Terço Esquerdo): Emblema + Logotipo + 4 Botões */}
      <div className="relative z-10 h-full w-full max-w-[clamp(280px,46cqw,580px)] box-border flex flex-col justify-between px-[clamp(14px,3cqw,34px)] py-[clamp(10px,2.5cqh,22px)] overflow-hidden">
        <div className="pr-[clamp(20px,6cqw,48px)]">
          {/* Emblema SVG exclusivo: Lua Crescente + Asas Cósmicas */}
          <div className="flex items-center gap-2 mb-[clamp(4px,1cqh,8px)]">
            <svg
              viewBox="0 0 88 44"
              className="w-[clamp(34px,4.5cqw,56px)] h-[clamp(17px,2.25cqw,28px)] shrink-0"
              aria-hidden="true"
            >
              <path
                d="M44 4 C34 10 26 8 10 6 C14 18 22 26 34 26 L44 36 L54 26 C66 26 74 18 78 6 C62 8 54 10 44 4 Z"
                fill="rgba(168, 85, 247, 0.35)"
                stroke="#FACC15"
                strokeWidth="1.6"
              />
              <path
                d="M47 10 A11 11 0 1 0 47 32 A8.5 8.5 0 1 1 47 10 Z"
                fill="#FDE047"
              />
              <circle cx="52" cy="21" r="2.2" fill="#FFFBEB" />
            </svg>
            <span className="text-[clamp(9px,1.7cqh,12px)] font-semibold tracking-wider text-amber-200/90 truncate">
              RPG Tático Dimensional · Protótipo Jogável
            </span>
          </div>

          <h1
            className="font-display text-[clamp(20px,5.6cqh,42px)] font-extrabold leading-[1.06] tracking-tight text-amber-50 drop-shadow-[0_3px_14px_rgba(124,58,237,0.65)]"
            style={{ textWrap: 'balance' }}
          >
            Winx <span className="text-amber-300">×</span> Sailor Moon
          </h1>
          <p className="font-display text-[clamp(12px,2.8cqh,20px)] font-bold text-purple-200 mt-0.5 tracking-wide">
            Destruição de Dimensões!
          </p>
        </div>

        {/* Menu de 4 Ações Elegantes */}
        <nav
          aria-label="Menu Principal"
          className="flex flex-col gap-[clamp(5px,1.2cqh,9px)] w-full max-w-[clamp(240px,34cqw,420px)] my-auto"
        >
          <button
            type="button"
            data-start="true"
            onClick={onStartPrologue}
            className="min-h-[clamp(30px,6.4cqh,46px)] px-[clamp(10px,1.6cqw,20px)] py-[clamp(4px,1.1cqh,10px)] rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#090B1A] font-bold text-[clamp(11px,2.2cqh,16px)] shadow-[0_6px_24px_rgba(250,204,21,0.38)] transition-all flex items-center justify-between whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Play className="w-[clamp(13px,2.2cqh,16px)] h-[clamp(13px,2.2cqh,16px)] fill-current" />
              Iniciar História (Prólogo)
            </span>
            <span className="text-[clamp(9px,1.55cqh,11px)] font-mono-nums opacity-80">ENTER</span>
          </button>

          <button
            type="button"
            disabled={!hasSave}
            onClick={onContinue}
            className={`min-h-[clamp(28px,5.8cqh,42px)] px-[clamp(10px,1.6cqw,20px)] py-[clamp(4px,1cqh,8px)] rounded-xl border text-[clamp(10px,1.95cqh,14px)] font-semibold transition-all flex items-center justify-between whitespace-nowrap shrink-0 ${
              hasSave
                ? 'bg-[#121633]/90 hover:bg-[#1B204A] border-purple-300/45 text-slate-100 cursor-pointer'
                : 'bg-[#0B0E22]/60 border-slate-700/50 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2">
              <RotateCcw className="w-[clamp(12px,2cqh,16px)] h-[clamp(12px,2cqh,16px)]" />
              Continuar
            </span>
            <span className="text-[clamp(8.5px,1.55cqh,11px)] font-normal">
              {hasSave ? 'Progresso Salvo' : 'Sem Registro'}
            </span>
          </button>

          <div className="grid grid-cols-12 gap-[clamp(5px,0.8cqw,8px)]">
            <button
              type="button"
              onClick={onOpenGallery}
              className="col-span-7 min-h-[clamp(28px,5.8cqh,42px)] px-[clamp(8px,1cqw,12px)] py-[clamp(4px,1cqh,8px)] rounded-xl bg-[#121633]/85 hover:bg-[#1B204A] border border-purple-400/35 text-purple-100 text-[clamp(9.5px,1.9cqh,14px)] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-[clamp(12px,2cqh,16px)] h-[clamp(12px,2cqh,16px)] text-amber-300 shrink-0" />
              <span className="truncate">Galeria de Personagens</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="col-span-5 min-h-[clamp(28px,5.8cqh,42px)] px-[clamp(8px,1cqw,12px)] py-[clamp(4px,1cqh,8px)] rounded-xl bg-[#121633]/85 hover:bg-[#1B204A] border border-purple-400/35 text-purple-100 text-[clamp(9.5px,1.9cqh,14px)] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-[clamp(12px,2cqh,16px)] h-[clamp(12px,2cqh,16px)] text-amber-300 shrink-0" />
              <span className="truncate">Configurações</span>
            </button>
          </div>
        </nav>

        {/* Dica discreta na margem inferior */}
        <p className="text-[clamp(9px,1.7cqh,12px)] text-slate-300/80 break-words">
          Toque nas casas para mover e atacar · +10 MP por turno
        </p>
      </div>
    </div>
  );
};
