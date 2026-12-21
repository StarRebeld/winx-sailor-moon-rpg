import React from 'react';
import {
  Home,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { BattleMetrics } from '../game/types';
import { EconomyIcon } from './EconomyIcon';
import { MenuMascot } from './MenuMascot';

interface PauseModalProps {
  restartLabel?: string;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  restartLabel = 'Reiniciar Prólogo',
  onResume,
  onRestart,
  onOpenSettings,
  onReturnTitle,
}) => {
  return (
    <div
      className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Jogo Pausado"
    >
      <div className="relative flex items-end justify-center w-full max-w-[540px]">
        {/* Row 1: Luna & Artemis empoleirados no canto inferior esquerdo */}
        <div className="hidden sm:block pointer-events-none shrink-0 -mr-3 z-10 w-[108px] h-[82px]">
          <MenuMascot
            kind="cats"
            fps={2.1}
            alt="Luna e Artemis no menu de pausa"
            className="w-full h-full"
          />
        </div>

        <div className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#0B0F26] border-2 border-[#E5C97B]/65 p-4 sm:p-5 shadow-2xl space-y-2.5 sm:space-y-3 text-center">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-amber-200 leading-tight">
            Batalha Pausada
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-200 leading-snug">
            Seu progresso tático é salvo automaticamente a cada turno.
          </p>

          <div className="flex flex-col gap-1.5 sm:gap-2 pt-0.5">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[40px] sm:min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#090B1A] font-bold text-[14px] sm:text-[15px] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Continuar</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[38px] sm:min-h-[42px] px-4 rounded-xl bg-[#13193B] hover:bg-[#1B2352] border border-purple-400/35 text-slate-100 font-semibold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-amber-300" />
              <span>Configurações</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="min-h-[38px] sm:min-h-[42px] px-4 rounded-xl bg-[#13193B] hover:bg-[#1B2352] border border-purple-400/35 text-slate-100 font-semibold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-sky-300" />
              <span>{restartLabel}</span>
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              className="min-h-[38px] sm:min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Voltar ao Menu Inicial</span>
            </button>
          </div>
        </div>

        {/* Row 2: Kiko saltitando ao lado direito do menu de pausa */}
        <div className="hidden sm:block pointer-events-none shrink-0 -ml-2 z-10 w-[86px] h-[84px] animate-kiko-hop">
          <MenuMascot
            kind="kiko"
            fps={2.8}
            alt="Kiko saltitando ao lado do menu de pausa"
            className="w-full h-full"
          />
        </div>
      </div>
    </div>
  );
};

interface PrologueEndModalProps {
  onReplayPrologue: () => void;
  onEnterTacticalArena: () => void;
  onReturnTitle: () => void;
}

export const PrologueEndModal: React.FC<PrologueEndModalProps> = ({
  onReplayPrologue,
  onEnterTacticalArena,
  onReturnTitle,
}) => {
  return (
    <div
      className="absolute inset-0 z-50 bg-[#050611]/88 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Fim do Prólogo"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#0B0F26] border border-amber-300/55 p-3.5 sm:p-5 shadow-2xl text-center space-y-2.5 sm:space-y-3">
        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400/15 border border-amber-300/50 flex items-center justify-center">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
          </div>
          <span className="text-[12.5px] sm:text-[13px] font-semibold tracking-wider uppercase text-amber-300 leading-none mt-0.5">
            Prólogo Concluído
          </span>
          <h2 className="font-display text-lg sm:text-2xl font-extrabold text-amber-100 leading-tight">
            Aguardando Capítulo 1
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-200 leading-snug">
            Beryl e as irmãs Trix atravessaram o Portal da Oportunidade após o
            colapso da Esfera Galáxia.
          </p>
        </div>

        <div className="flex flex-col gap-1.5 sm:gap-2 pt-0.5">
          <button
            type="button"
            onClick={onEnterTacticalArena}
            className="min-h-[38px] sm:min-h-[42px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#090B1A] font-bold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Swords className="w-4 h-4 shrink-0" />
            <span>Jogar Arena Tática (Demonstração)</span>
          </button>

          <button
            type="button"
            onClick={onReplayPrologue}
            className="min-h-[36px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#13193B] hover:bg-[#1C2454] border border-purple-400/40 text-slate-100 font-semibold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-sky-300 shrink-0" />
            <span>Rever Prólogo</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[36px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Voltar ao Menu Inicial</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface Chapter1Part1EndModalProps {
  hasToast: boolean;
  is2BVictory?: boolean;
  is3AConclusion?: boolean;
  coinsEarned?: number;
  onReplayTokyoBattle?: () => void;
  onReplayScene3A?: () => void;
  onStartChapter2?: () => void;
  onReplayChapter1: () => void;
  onReplayPrologue: () => void;
  onEnterTacticalArena: () => void;
  onReturnTitle: () => void;
}

export const Chapter1Part1EndModal: React.FC<Chapter1Part1EndModalProps> = ({
  hasToast,
  is2BVictory = false,
  is3AConclusion = false,
  coinsEarned = 0,
  onReplayTokyoBattle,
  onReplayScene3A,
  onStartChapter2,
  onReplayChapter1,
  onReplayPrologue,
  onEnterTacticalArena,
  onReturnTitle,
}) => {
  return (
    <div
      className="absolute inset-0 z-50 bg-[#050611]/88 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        is3AConclusion
          ? 'Cena 3A Concluída'
          : is2BVictory
          ? 'Cena 2B Concluída'
          : 'Fim da Parte 1 do Capítulo 1'
      }
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#0B0F26] border border-pink-300/55 p-3.5 sm:p-5 shadow-2xl text-center space-y-2.5 sm:space-y-3">
        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-pink-400/15 border border-pink-300/50 flex items-center justify-center">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-pink-300" />
          </div>
          <span className="text-[12.5px] sm:text-[13px] font-semibold tracking-wider uppercase text-pink-300 leading-none mt-0.5">
            {is3AConclusion
              ? 'Capítulo 1 · Cena 3A Concluída'
              : is2BVictory
              ? 'Capítulo 1 · Cena 2B Concluída'
              : 'Capítulo 1 · Parte 1 Concluída'}
          </span>
          <h2 className="font-display text-lg sm:text-2xl font-extrabold text-amber-100 leading-tight">
            {is3AConclusion
              ? 'Sinal do Intervalo!'
              : is2BVictory
              ? 'Primeira Vitória em Tóquio!'
              : 'Rumo à Escola!'}
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-200 leading-snug">
            {is3AConclusion
              ? 'Bunny e Stella se entrosaram com a turma da Escola Juuban — Naru, Umino e a Professora Haruna! A próxima etapa do capítulo continua a partir do intervalo.'
              : is2BVictory
              ? 'Sailor Moon e Stella derrotaram os Demônios das Sombras! Agora Bunny precisa correr para não perder a aula na Cena 2C.'
              : hasToast
              ? 'Bunny saiu às pressas de casa com o Pão Torrado (+40 HP) guardado na mochila rumo ao caminho da escola — onde um encontro inesperado com Stella a aguarda!'
              : 'Bunny saiu às pressas de casa rumo ao caminho da escola — onde um encontro inesperado com Stella a aguarda na Cena 2!'}
          </p>
          {is2BVictory && !is3AConclusion && coinsEarned > 0 && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-300/60 font-mono-nums text-[13.5px] sm:text-sm font-extrabold text-amber-200 shadow-sm">
              <EconomyIcon id="coin" className="w-4 h-4 sm:w-5 sm:h-5" alt="Moedas" />
              <span>+{coinsEarned} Moedas ganhas!</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5 sm:gap-2 pt-0.5">
          {is3AConclusion && onStartChapter2 && (
            <button
              type="button"
              onClick={onStartChapter2}
              className="min-h-[38px] sm:min-h-[42px] px-3.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#051024] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Avançar para Capítulo 2 — Zênite</span>
            </button>
          )}

          {is3AConclusion && onReplayScene3A && (
            <button
              type="button"
              onClick={onReplayScene3A}
              className={`min-h-[36px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer ${
                onStartChapter2
                  ? 'bg-[#13193B] hover:bg-[#1C2454] border border-sky-300/45 text-sky-100'
                  : 'bg-amber-400 hover:bg-amber-300 text-[#090B1A]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Rejogar Sala de Aula (Cena 3A)</span>
            </button>
          )}

          {is2BVictory && !is3AConclusion && onReplayTokyoBattle && (
            <button
              type="button"
              onClick={onReplayTokyoBattle}
              className="min-h-[36px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#090B1A] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Rejogar Emboscada de Tóquio (Cena 2B)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReplayChapter1}
            className={`min-h-[36px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer ${
              is2BVictory || is3AConclusion
                ? 'bg-[#13193B] hover:bg-[#1C2454] border border-purple-400/40 text-slate-100'
                : 'bg-amber-400 hover:bg-amber-300 text-[#090B1A]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Rejogar Casa da Bunny (Cenas 1A e 1B)</span>
          </button>

          <button
            type="button"
            onClick={onEnterTacticalArena}
            className="min-h-[34px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#13193B] hover:bg-[#1C2454] border border-purple-400/40 text-slate-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
            <span>Jogar Arena Tática (Demonstração)</span>
          </button>

          <button
            type="button"
            onClick={onReplayPrologue}
            className="min-h-[34px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#13193B] hover:bg-[#1C2454] border border-purple-400/40 text-slate-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300 shrink-0" />
            <span>Rever Prólogo</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[34px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Voltar ao Menu Inicial</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  outcome: 'victory' | 'defeat';
  metrics: BattleMetrics;
  isTokyoBattle?: boolean;
  isZenithBattle?: boolean;
  isRooftopBattle?: boolean;
  hideRewards?: boolean;
  onReplay: () => void;
  onReturnTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  outcome,
  metrics,
  isTokyoBattle = false,
  isZenithBattle = false,
  isRooftopBattle = false,
  hideRewards = false,
  onReplay,
  onReturnTitle,
}) => {
  const isVictory = outcome === 'victory';
  const showCoinReward = isVictory && !hideRewards;

  return (
    <div
      className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Vitória na Arena Tática' : 'Derrota'}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#0B0F26] border border-amber-300/50 p-4 sm:p-5 shadow-2xl text-center space-y-3 sm:space-y-4">
        <div className="flex flex-col items-center gap-1.5">
          {isVictory ? (
            <Trophy className="w-8 h-8 sm:w-9 sm:h-9 text-amber-300" />
          ) : (
            <ShieldAlert className="w-8 h-8 sm:w-9 sm:h-9 text-rose-400" />
          )}
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-amber-100 leading-tight">
            {isVictory ? 'Vitória Dimensional!' : 'As Sombras Prevaleceram'}
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-200 leading-snug">
            {isVictory
              ? isRooftopBattle
                ? 'As Sailor Senshi e as Fadas Winx derrotaram Darcy no telhado da Escola Juuban — e Sailor Júpiter despertou!'
                : isZenithBattle
                ? 'Sailor Mercury e Tecna neutralizaram os drones corrompidos na Plataforma de Zênite!'
                : isTokyoBattle
                ? 'Sailor Moon e Stella derrotaram os Demônios das Sombras na Rua das Cerejeiras!'
                : 'Galática conteve as irmãs Trix e protegeu o Salão Dourado!'
              : isRooftopBattle
              ? 'Darcy e seus lacaios dominaram o telhado da Escola Juuban. Reagrupe a equipe e tente novamente.'
              : isZenithBattle
              ? 'Os drones corrompidos dominaram o perímetro. Reagrupe Sailor Mercury e Tecna e tente novamente.'
              : isTokyoBattle
              ? 'Os Demônios das Sombras venceram o confronto. Reagrupe Sailor Moon e Stella e tente novamente.'
              : 'As bruxas Trix dominaram a fenda. Reagrupe suas forças e tente novamente.'}
          </p>
        </div>

        <div className={`grid ${showCoinReward ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2 font-mono-nums`}>
          <div className="rounded-xl bg-[#12183A] border border-slate-700/60 py-2 px-2">
            <div className="text-[12.5px] sm:text-[13px] text-slate-300">Turnos</div>
            <div className="text-base sm:text-lg font-bold text-amber-200">{metrics.turns}</div>
          </div>
          <div className="rounded-xl bg-[#12183A] border border-slate-700/60 py-2 px-2">
            <div className="text-[12.5px] sm:text-[13px] text-slate-300">Dano Total</div>
            <div className="text-base sm:text-lg font-bold text-rose-300">
              {metrics.damageDealt}
            </div>
          </div>
          <div className="rounded-xl bg-[#12183A] border border-slate-700/60 py-2 px-2">
            <div className="text-[12.5px] sm:text-[13px] text-slate-300">Habilidades</div>
            <div className="text-base sm:text-lg font-bold text-sky-300">
              {metrics.skillsCast}
            </div>
          </div>
          {showCoinReward && (
            <div className="rounded-xl bg-[#241B08] border border-amber-300/60 py-2 px-2">
              <div className="text-[12.5px] sm:text-[13px] text-amber-200 flex items-center justify-center gap-1">
                <EconomyIcon id="coin" className="w-3.5 h-3.5" alt="Moedas" />
                <span>Moedas</span>
              </div>
              <div className="text-base sm:text-lg font-bold text-amber-300">
                +{metrics.coinsEarned ?? 0}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onReplay}
            className="flex-1 min-h-[40px] sm:min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#090B1A] font-bold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isVictory ? 'Jogar Novamente' : 'Tentar Novamente'}</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="flex-1 min-h-[40px] sm:min-h-[44px] px-4 rounded-xl bg-[#13193B] hover:bg-[#1C2454] border border-purple-400/40 text-slate-100 font-semibold text-[13.5px] sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Voltar ao Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

