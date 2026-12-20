import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  CheckCircle2,
  ChevronRight,
  Circle,
  Hand,
  Pause,
  RefreshCw,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  Direction,
  ExplorationDialogue,
  ExplorationRenderState,
  GameSettings,
} from '../game/types';
import { EconomyIcon } from './EconomyIcon';
import {
  MAX_LEVEL,
  XP_PER_LEVEL,
  formatLevelLabel,
  formatLevelUpGains,
} from '../game/progression';
import { shouldPlayDialogueBlip } from '../audio/audioProfiles';
import { synthAudio } from '../audio/synthAudio';
import { PortraitAvatar } from './PortraitAvatar';
import { TvNewsBroadcastModal } from './TvNewsBroadcastModal';

interface ExplorationHudProps {
  exploration: ExplorationRenderState;
  dialogue: ExplorationDialogue | null;
  coins: number;
  inventoryCount: number;
  bgmEnabled: boolean;
  dialogueSpeed: GameSettings['dialogueSpeed'];
  hideObjectives?: boolean;
  isCutscene?: boolean;
  cutsceneSpeed?: 1 | 2;
  onToggleCutsceneSpeed?: () => void;
  onSkipCutscene?: () => void;
  onOpenInventory: () => void;
  onWakeUp: () => void;
  onDirectionDown: (dir: Direction) => void;
  onDirectionUp: (dir: Direction) => void;
  onDirectionsClear: () => void;
  onInteract: () => void;
  onSwitchLeader?: () => void;
  onDismissDialogue: () => void;
  onDialogueChoice?: (choiceId: string) => void;
  onToggleAudio: () => void;
  onOpenPause: () => void;
}

export const ExplorationHud: React.FC<ExplorationHudProps> = ({
  exploration,
  dialogue,
  coins,
  inventoryCount,
  bgmEnabled,
  dialogueSpeed,
  hideObjectives = false,
  isCutscene = false,
  cutsceneSpeed = 1,
  onToggleCutsceneSpeed,
  onSkipCutscene,
  onOpenInventory,
  onWakeUp,
  onDirectionDown,
  onDirectionUp,
  onDirectionsClear,
  onInteract,
  onSwitchLeader,
  onDismissDialogue,
  onDialogueChoice,
  onToggleAudio,
  onOpenPause,
}) => {
  const [visibleChars, setVisibleChars] = useState(0);

  const fullText = dialogue?.text ?? '';
  const isFinished = !dialogue || visibleChars >= fullText.length;

  useEffect(() => {
    setVisibleChars(0);
  }, [dialogue?.speakerId, dialogue?.text, dialogue?.portraitMood]);

  useEffect(() => {
    if (!dialogue || isFinished) return;
    const intervalMs = dialogueSpeed === 'fast' ? 12 : 22;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        const next = Math.min(fullText.length, prev + 2);
        if (shouldPlayDialogueBlip(fullText, prev, next)) {
          synthAudio.playVoiceBlip(dialogue.speakerId);
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [dialogue, dialogueSpeed, fullText, isFinished]);

  useEffect(() => onDirectionsClear, [onDirectionsClear]);

  const startHold = (dir: Direction) => {
    onDirectionDown(dir);
  };

  const endHold = (dir: Direction) => {
    onDirectionUp(dir);
  };

  const is1A = exploration.scene === '1a_quarto';
  const is2A = exploration.scene === '2a_tokyo';
  const is2D = exploration.scene === '2d_praca';
  const is2E = exploration.scene === '2e_escola';
  const is3A = exploration.scene === '3a_sala';
  const is4A = exploration.scene === '4a_zenite';
  const is4B = exploration.scene === '4b_zenite';
  const is2C = is2A && Boolean(exploration.scene2CMode);
  const canSwitchDuo = (is2C || is2D || is2E) && Boolean(onSwitchLeader);
  const activeLeader = exploration.activeLeader === 'stella' ? 'stella' : 'bunny';
  const showControls = exploration.stage === 'free_roam' && !dialogue;

  const objectives = is1A
    ? [
        {
          label: 'Ir até o guarda-roupa vestir o uniforme',
          done: exploration.bunnyOutfit === 'uniform',
        },
        {
          label: 'Descer a escada',
          done: false,
        },
      ]
    : is2D
    ? [
        {
          label: 'Encostar em monstros para treinar (XP)',
          done: false,
        },
        {
          label: 'Voltar à Rua pela borda esquerda',
          done: false,
        },
      ]
    : is3A
    ? (() => {
        const talked = exploration.classroomTalkedIds ?? [];
        const harunaDone = talked.includes('haruna');
        const classmatesCount = (['naru', 'umino', 'stella'] as const).filter((id) =>
          talked.includes(id)
        ).length;
        const classmatesDone = classmatesCount === 3;
        const bellRung = Boolean(exploration.classroomBellRung);
        return [
          {
            label: 'Falar com a Professora Haruna',
            done: harunaDone,
          },
          {
            label: `Conversar com Naru, Umino e Stella (${classmatesCount}/3)`,
            done: classmatesDone,
          },
          ...(bellRung
            ? [
                {
                  label: 'Intervalo! Fale com Haruna para concluir',
                  done: false,
                },
              ]
            : []),
        ];
      })()
    : is4B
    ? (() => {
        const done = exploration.zenithInspectedIds ?? [];
        const turretDone = done.includes('turret');
        const tecnaDone = done.includes('tecna');
        return [
          {
            label: 'Escanear a Torreta de Energia',
            done: turretDone,
          },
          {
            label: 'Falar com Tecna',
            done: tecnaDone,
          },
          {
            label: 'Examinar a Fenda Dimensional',
            done: done.includes('portal'),
          },
        ];
      })()
    : is2E
    ? [
        {
          label: 'Entrar pela porta da Escola Juuban',
          done: false,
        },
        {
          label: 'Retorno às ruas bloqueado',
          done: true,
        },
      ]
    : is2C
    ? [
        {
          label: 'Praça à direita (farmar XP opcional)',
          done: false,
        },
        {
          label: 'Ponte acima: Escola Juuban (sem volta)',
          done: false,
        },
      ]
    : is2A
    ? [
        {
          label: 'Encontrar a gata Luna na ponte',
          done: Boolean(exploration.cutsceneDone2A),
        },
        {
          label: 'Explorar a rua ou encarar as sombras',
          done: false,
        },
      ]
    : [
        {
          label: 'Pegar Pão Torrado na mesa',
          done: exploration.toastPickedUp,
        },
        {
          label: 'Falar com a Mãe (Ikuko)',
          done: exploration.talkedToMom,
        },
        {
          label: 'Sair pela porta da casa',
          done: false,
        },
      ];

  const handleDialogueClick = () => {
    if (!dialogue) return;
    if (!isFinished) {
      setVisibleChars(fullText.length);
    } else if (!dialogue.choices || dialogue.choices.length === 0) {
      onDismissDialogue();
    }
  };

  return (
    <div className="absolute inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Barra superior: Objetivos discretos (Esquerda) e Controles de Sistema (Direita) */}
      <div className={`flex items-start gap-2 p-[clamp(6px,1.4cqh,12px)] ${hideObjectives ? 'justify-end' : 'justify-between'}`}>
        {!hideObjectives && (
        <div className="pointer-events-auto max-w-[clamp(155px,23cqw,240px)] rounded-xl bg-[#0B0F26]/58 border border-pink-300/30 px-[clamp(7px,1cqw,11px)] py-[clamp(4px,0.85cqh,7px)] shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between gap-1.5 mb-[clamp(2px,0.4cqh,4px)]">
            <span className="font-display text-[clamp(9px,1.8cqh,11.5px)] font-bold text-amber-200 truncate leading-tight">
              {is1A
                ? 'Cena 1A · Quarto da Bunny'
                : is2D
                ? 'Cena 2D · Praça Comercial'
                : is3A
                ? 'Cena 3A · Sala de Aula Juuban'
                : is4B
                ? 'Cena 4B · Plataforma de Zênite'
                : is4A
                ? 'Cena 4A · Plataforma de Zênite'
                : is2E
                ? 'Cena 2E · Portão da Escola Juuban'
                : is2C
                ? 'Cena 2C · Rua das Cerejeiras'
                : is2A
                ? 'Cena 2A · Rua das Cerejeiras'
                : 'Cena 1B · Casa Tsukino'}
            </span>
          </div>
          <ul className="space-y-[clamp(1px,0.3cqh,3px)]">
            {objectives.map((obj) => (
              <li
                key={obj.label}
                className={`flex items-center gap-1 text-[clamp(8.5px,1.65cqh,10.5px)] leading-tight ${
                  obj.done
                    ? 'text-emerald-300 line-through opacity-80'
                    : 'text-slate-100/95'
                }`}
              >
                {obj.done ? (
                  <CheckCircle2 className="w-[clamp(10px,1.7cqh,12px)] h-[clamp(10px,1.7cqh,12px)] text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-[clamp(10px,1.7cqh,12px)] h-[clamp(10px,1.7cqh,12px)] text-amber-300/75 shrink-0" />
                )}
                <span className="truncate">{obj.label}</span>
              </li>
            ))}
          </ul>
          {exploration.inventory.length > 0 && (
            <div className="mt-[clamp(3px,0.6cqh,5px)] pt-[clamp(2px,0.4cqh,4px)] border-t border-amber-300/20 flex items-center justify-between gap-1 text-[clamp(8px,1.55cqh,10px)] font-semibold text-amber-200">
              <span className="truncate">
                Mochila: {inventoryCount} {inventoryCount === 1 ? 'item' : 'itens'}
              </span>
              <span className="text-emerald-300 shrink-0">
                {exploration.inventory[0].name}
              </span>
            </div>
          )}
          {(is2C || is2D || is2E) && exploration.heroProgress && (
            <div className="mt-[clamp(3px,0.55cqh,5px)] pt-[clamp(2px,0.4cqh,4px)] border-t border-amber-300/20 space-y-[2px]">
              {(
                [
                  { id: 'bunny', label: 'Bunny', accent: 'bg-pink-300', text: 'text-pink-200' },
                  { id: 'stella', label: 'Stella', accent: 'bg-amber-300', text: 'text-amber-200' },
                ] as const
              ).map((hero) => {
                const entry = exploration.heroProgress![hero.id];
                const isMax = entry.level >= MAX_LEVEL;
                const pct = isMax
                  ? 100
                  : Math.max(0, Math.min(100, (entry.xp / XP_PER_LEVEL) * 100));
                return (
                  <div
                    key={hero.id}
                    className="flex items-center gap-1.5 font-mono-nums text-[clamp(7.5px,1.35cqh,9px)] leading-none"
                  >
                    <span className={`${hero.text} font-bold w-10 truncate shrink-0`}>
                      {hero.label}
                    </span>
                    <span className="text-amber-300 font-bold shrink-0">
                      {formatLevelLabel(entry.level)}
                    </span>
                    <div className="flex-1 h-1 bg-slate-900 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${hero.accent} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {!isMax && (
                      <span className="text-slate-200/90 shrink-0 w-9 text-right">
                        {entry.xp}/{XP_PER_LEVEL}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* Controles superiores direitos */}
        <div className="pointer-events-auto flex items-center gap-[clamp(4px,0.6cqw,7px)] shrink-0">
          {/* Contador Global de Moedas */}
          <div
            aria-label={`Saldo: ${coins} Moedas`}
            className="h-[clamp(28px,5.2cqh,38px)] px-[clamp(7px,0.9cqw,11px)] rounded-lg bg-[#0B0F26]/82 border border-amber-300/65 text-amber-200 font-mono-nums text-[clamp(9.5px,1.8cqh,12.5px)] font-extrabold flex items-center gap-1.5 shadow-lg whitespace-nowrap shrink-0"
          >
            <EconomyIcon
              id="coin"
              className="w-[clamp(14px,2.4cqh,18px)] h-[clamp(14px,2.4cqh,18px)]"
              alt="Moedas"
            />
            <span>{coins}</span>
          </div>

          {exploration.stage === 'free_roam' && (
            <button
              type="button"
              onClick={onOpenInventory}
              aria-label="Abrir Itens / Mochila"
              className="h-[clamp(28px,5.2cqh,38px)] px-[clamp(7px,0.9cqw,11px)] rounded-lg bg-[#0B0F26]/82 hover:bg-[#1A2454] border border-emerald-300/55 text-emerald-100 text-[clamp(8.5px,1.65cqh,11px)] font-bold flex items-center gap-1.5 shadow-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Backpack className="w-[clamp(12px,2cqh,15px)] h-[clamp(12px,2cqh,15px)] text-emerald-300 shrink-0" />
              <span className="hidden md:inline">Itens / </span>
              <span className="hidden sm:inline">Mochila</span>
              <span className="px-1 py-[1px] rounded bg-emerald-500/25 border border-emerald-300/45 font-mono-nums text-[clamp(7.5px,1.4cqh,9.5px)] text-emerald-200 leading-none">
                {inventoryCount}
              </span>
            </button>
          )}

          {!hideObjectives && (
          <span className="hidden lg:inline-flex px-[clamp(7px,0.9cqw,10px)] py-[clamp(4px,0.7cqh,6px)] rounded-lg bg-[#0B0F26]/68 border border-purple-300/30 text-[clamp(9px,1.7cqh,11px)] font-semibold text-pink-100 shadow whitespace-nowrap shrink-0">
            {is4A || is4B
              ? 'Capítulo 2 · Parte 1'
              : is2A || is2D || is2E
              ? 'Capítulo 1 · Parte 2'
              : 'Capítulo 1 · Parte 1'}
          </span>
          )}
          {isCutscene && onToggleCutsceneSpeed && (
            <button
              type="button"
              onClick={onToggleCutsceneSpeed}
              aria-label={`Velocidade da cena: ${cutsceneSpeed}x`}
              className={`h-[clamp(28px,5.2cqh,38px)] px-[clamp(7px,0.9cqw,11px)] rounded-lg border font-mono-nums text-[clamp(9px,1.7cqh,11.5px)] font-extrabold shadow-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                cutsceneSpeed === 2
                  ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                  : 'bg-[#0B0F26]/78 hover:bg-[#1A2454] text-amber-200 border-amber-300/45'
              }`}
            >
              {cutsceneSpeed}×
            </button>
          )}
          {isCutscene && onSkipCutscene && (
            <button
              type="button"
              onClick={onSkipCutscene}
              aria-label="Pular cena"
              className="h-[clamp(28px,5.2cqh,38px)] px-[clamp(8px,1cqw,12px)] rounded-lg bg-[#0B0F26]/82 hover:bg-amber-400/20 border border-amber-300/55 text-amber-100 text-[clamp(8.5px,1.65cqh,11px)] font-bold shadow-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              Pular
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="w-[clamp(28px,5.2cqh,38px)] h-[clamp(28px,5.2cqh,38px)] rounded-lg bg-[#0B0F26]/72 hover:bg-[#171F4A] border border-purple-300/35 text-amber-200 flex items-center justify-center shadow-lg cursor-pointer shrink-0"
          >
            {bgmEnabled ? (
              <Volume2 className="w-[clamp(13px,2.2cqh,16px)] h-[clamp(13px,2.2cqh,16px)]" />
            ) : (
              <VolumeX className="w-[clamp(13px,2.2cqh,16px)] h-[clamp(13px,2.2cqh,16px)] text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pausar jogo"
            className="w-[clamp(28px,5.2cqh,38px)] h-[clamp(28px,5.2cqh,38px)] rounded-lg bg-[#0B0F26]/72 hover:bg-[#171F4A] border border-purple-300/35 text-amber-200 flex items-center justify-center shadow-lg cursor-pointer"
          >
            <Pause className="w-[clamp(13px,2.2cqh,16px)] h-[clamp(13px,2.2cqh,16px)]" />
          </button>
        </div>
      </div>

      {/* Notificação rápida de item obtido ou aviso */}
      {exploration.toastNotification && (
        <div className="absolute top-[clamp(8px,2cqh,18px)] left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3">
          <div className="px-[clamp(10px,1.5cqw,16px)] py-[clamp(5px,1cqh,8px)] rounded-xl bg-[#0B122E]/92 border border-emerald-300/75 text-emerald-100 text-[clamp(10px,2cqh,13px)] font-bold shadow-[0_0_24px_rgba(16,185,129,0.45)] whitespace-nowrap">
            {exploration.toastNotification}
          </div>
        </div>
      )}

      {/* Destaque de Level Up */}
      {exploration.levelUpBanner && (
        <div className="absolute top-[clamp(44px,8.5cqh,72px)] left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 max-w-[96%]">
          <div className="rounded-xl bg-[#1A1335]/95 border-2 border-amber-300 px-4 py-1.5 shadow-[0_0_28px_rgba(250,204,21,0.65)] text-center">
            <div className="font-display text-[clamp(11px,2.2cqh,15px)] font-extrabold tracking-wide text-amber-300 leading-tight">
              LEVEL UP! · {formatLevelLabel(exploration.levelUpBanner.newLevel)}
            </div>
            <div className="mt-0.5 space-y-0.5">
              {exploration.levelUpBanner.entries.map((lv) => (
                <div
                  key={lv.heroId}
                  className="text-[clamp(8.5px,1.5cqh,10.5px)] font-semibold text-amber-100 leading-tight whitespace-nowrap"
                >
                  {lv.displayName} ({formatLevelLabel(lv.newLevel)}): {formatLevelUpGains(lv.gains)}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tela de TV animada com a imagem real do Jornal de Tóquio */}
      {!is1A && exploration.tvNewsOpen && (
        <TvNewsBroadcastModal isTalking={Boolean(dialogue)} />
      )}

      {/* Botão interativo rápido "Acordar!" na Cena 1A */}
      {is1A && exploration.stage === 'sleeping' && (
        <div
          className={`absolute inset-x-0 flex justify-center pointer-events-none transition-all ${
            dialogue ? 'bottom-[26cqh]' : 'bottom-[8cqh]'
          }`}
        >
          <button
            type="button"
            onClick={onWakeUp}
            className="pointer-events-auto px-[clamp(16px,2.5cqw,28px)] py-[clamp(6px,1.3cqh,12px)] rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-pink-300 hover:from-amber-200 hover:to-pink-200 text-[#090B1A] font-display text-[clamp(11px,2.3cqh,16px)] font-extrabold tracking-wide shadow-[0_0_24px_rgba(250,204,21,0.75)] border-2 border-white flex items-center gap-2 cursor-pointer animate-bounce"
          >
            <AlarmClock className="w-[clamp(14px,2.6cqh,20px)] h-[clamp(14px,2.6cqh,20px)] text-rose-600 shrink-0" />
            <span>Acordar!</span>
          </button>
        </div>
      )}

      {/* Controles Híbridos nos Cantos: D-Pad Virtual Compacto Semitransparente + Botão Interagir */}
      {showControls && (
        <div className="absolute inset-x-0 bottom-0 p-[clamp(6px,1.4cqh,14px)] flex items-end justify-between gap-3 pointer-events-none">
          {/* D-Pad Virtual compacto no canto inferior esquerdo */}
          <div className="pointer-events-auto grid grid-cols-3 gap-[clamp(2px,0.4cqh,4px)] w-[clamp(90px,13cqw,124px)] p-[clamp(4px,0.7cqh,6px)] rounded-2xl bg-[#0B0F26]/55 border border-amber-300/30 shadow-lg backdrop-blur-sm">
            <div />
            <button
              type="button"
              aria-label="Mover para cima"
              onPointerDown={(e) => {
                e.preventDefault();
                startHold('up');
              }}
              onPointerUp={() => endHold('up')}
              onPointerLeave={() => endHold('up')}
              onPointerCancel={onDirectionsClear}
              className="h-[clamp(24px,6cqh,34px)] rounded-lg bg-[#161D42]/80 hover:bg-[#232D63] active:bg-amber-400 active:text-[#090B1A] border border-purple-300/35 text-amber-100 flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-[clamp(12px,2.1cqh,16px)] h-[clamp(12px,2.1cqh,16px)]" />
            </button>
            <div />

            <button
              type="button"
              aria-label="Mover para esquerda"
              onPointerDown={(e) => {
                e.preventDefault();
                startHold('left');
              }}
              onPointerUp={() => endHold('left')}
              onPointerLeave={() => endHold('left')}
              onPointerCancel={onDirectionsClear}
              className="h-[clamp(24px,6cqh,34px)] rounded-lg bg-[#161D42]/80 hover:bg-[#232D63] active:bg-amber-400 active:text-[#090B1A] border border-purple-300/35 text-amber-100 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-[clamp(12px,2.1cqh,16px)] h-[clamp(12px,2.1cqh,16px)]" />
            </button>
            <div className="h-[clamp(24px,6cqh,34px)] rounded-lg bg-[#0D122C]/65 border border-slate-700/50 flex items-center justify-center text-[clamp(7px,1.3cqh,9px)] font-bold text-slate-400">
              MOV
            </div>
            <button
              type="button"
              aria-label="Mover para direita"
              onPointerDown={(e) => {
                e.preventDefault();
                startHold('right');
              }}
              onPointerUp={() => endHold('right')}
              onPointerLeave={() => endHold('right')}
              onPointerCancel={onDirectionsClear}
              className="h-[clamp(24px,6cqh,34px)] rounded-lg bg-[#161D42]/80 hover:bg-[#232D63] active:bg-amber-400 active:text-[#090B1A] border border-purple-300/35 text-amber-100 flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-[clamp(12px,2.1cqh,16px)] h-[clamp(12px,2.1cqh,16px)]" />
            </button>

            <div />
            <button
              type="button"
              aria-label="Mover para baixo"
              onPointerDown={(e) => {
                e.preventDefault();
                startHold('down');
              }}
              onPointerUp={() => endHold('down')}
              onPointerLeave={() => endHold('down')}
              onPointerCancel={onDirectionsClear}
              className="h-[clamp(24px,6cqh,34px)] rounded-lg bg-[#161D42]/80 hover:bg-[#232D63] active:bg-amber-400 active:text-[#090B1A] border border-purple-300/35 text-amber-100 flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-[clamp(12px,2.1cqh,16px)] h-[clamp(12px,2.1cqh,16px)]" />
            </button>
            <div />
          </div>

          {/* Controles direitos: Trocar Líder (Cena 2C) + Botão Interagir contextual */}
          <div className="flex flex-col items-end gap-1.5 pointer-events-none">
            {canSwitchDuo && onSwitchLeader && (
              <button
                type="button"
                onClick={onSwitchLeader}
                className="pointer-events-auto min-h-[clamp(28px,5.8cqh,38px)] px-[clamp(10px,1.3cqw,14px)] py-[clamp(4px,0.8cqh,7px)] rounded-xl border border-amber-300/80 bg-[#0B0F26]/88 hover:bg-[#192252] text-amber-100 font-bold text-[clamp(9.5px,1.8cqh,12px)] flex items-center gap-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.6),0_0_12px_rgba(250,204,21,0.28)] cursor-pointer transition-all"
              >
                <RefreshCw className="w-[clamp(12px,1.9cqh,15px)] h-[clamp(12px,1.9cqh,15px)] text-amber-300 shrink-0" />
                <span>
                  Trocar:{' '}
                  <span
                    className={
                      activeLeader === 'bunny'
                        ? 'text-pink-300 underline decoration-pink-300/70'
                        : 'text-slate-300/80'
                    }
                  >
                    Bunny
                  </span>
                  <span className="text-slate-400 mx-1">/</span>
                  <span
                    className={
                      activeLeader === 'stella'
                        ? 'text-amber-300 underline decoration-amber-300/70'
                        : 'text-slate-300/80'
                    }
                  >
                    Stella
                  </span>
                </span>
              </button>
            )}
            <span className="hidden md:inline-block px-2 py-0.5 rounded bg-[#0B0F26]/65 border border-slate-700/60 text-[clamp(8.5px,1.5cqh,10px)] text-slate-300">
              WASD / Setas ou toque no mapa
            </span>
            <button
              type="button"
              onClick={onInteract}
              disabled={!exploration.nearbyPrompt}
              className={`pointer-events-auto min-h-[clamp(30px,6.5cqh,42px)] px-[clamp(10px,1.4cqw,16px)] py-[clamp(4px,0.9cqh,8px)] rounded-xl border font-bold text-[clamp(10px,1.95cqh,13px)] flex items-center gap-1.5 shadow-xl transition-all ${
                exploration.nearbyPrompt
                  ? 'bg-amber-400/95 hover:bg-amber-300 text-[#090B1A] border-white cursor-pointer shadow-[0_0_18px_rgba(250,204,21,0.5)]'
                  : 'bg-[#0B0F26]/55 text-slate-400 border-slate-700/60 cursor-not-allowed'
              }`}
            >
              <Hand className="w-[clamp(13px,2.1cqh,16px)] h-[clamp(13px,2.1cqh,16px)] shrink-0" />
              <span>{exploration.nearbyPrompt ?? 'Interagir'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Caixa de Diálogo Compacta da Exploração (<= 26% da parte inferior) */}
      {dialogue && (
        <div className="absolute inset-x-0 bottom-0 z-30 max-h-[26cqh] px-[clamp(8px,1.4cqw,16px)] pb-[clamp(4px,1cqh,10px)] pointer-events-none flex flex-col justify-end">
          <div className="w-full max-w-[min(94cqw,960px)] mx-auto flex items-end gap-[clamp(6px,1cqw,12px)] pointer-events-auto">
            {dialogue.speakerId === 'tv_news' ? (
              <div className="w-[clamp(46px,15cqh,88px)] h-[clamp(46px,15cqh,88px)] rounded-xl border-2 border-sky-400/80 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0C4A6E] shadow-[0_8px_22px_rgba(0,0,0,0.75)] shrink-0 flex flex-col items-center justify-center gap-0.5 text-sky-200">
                <Tv className="w-[clamp(20px,5.5cqh,34px)] h-[clamp(20px,5.5cqh,34px)]" />
                <span className="font-mono text-[clamp(7px,1.25cqh,9px)] font-extrabold tracking-widest uppercase text-rose-300">
                  TV
                </span>
              </div>
            ) : dialogue.portraitDataUrl ? (
              <div className="w-[clamp(46px,15cqh,88px)] h-[clamp(46px,15cqh,88px)] rounded-xl overflow-hidden border-2 border-amber-300/85 bg-[radial-gradient(circle_at_50%_35%,#FDE68A55_0%,#1E293B_70%,#0B0E22_100%)] shadow-[0_8px_22px_rgba(0,0,0,0.75)] shrink-0 flex items-center justify-center">
                <img
                  src={dialogue.portraitDataUrl}
                  alt={dialogue.speakerName}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-[clamp(46px,15cqh,88px)] h-[clamp(46px,15cqh,88px)] rounded-xl overflow-hidden border-2 border-amber-300/80 bg-[#0B0E22] shadow-[0_8px_22px_rgba(0,0,0,0.75)] shrink-0">
                <PortraitAvatar
                  templateId={dialogue.speakerId}
                  name={dialogue.speakerName}
                  mood={dialogue.portraitMood}
                />
              </div>
            )}

            <div
              role="button"
              tabIndex={0}
              onClick={handleDialogueClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleDialogueClick();
                }
              }}
              className="flex-1 min-w-0 text-left rounded-xl border border-amber-300/50 bg-[#0C112B]/94 hover:border-amber-300 px-[clamp(9px,1.4cqw,16px)] py-[clamp(5px,1cqh,9px)] shadow-[0_10px_26px_rgba(0,0,0,0.75)] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-[clamp(2px,0.4cqh,4px)]">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-display text-[clamp(10px,2.1cqh,15px)] font-bold uppercase tracking-wide text-amber-300 whitespace-nowrap leading-tight">
                    {dialogue.speakerId === 'tv_news'
                      ? 'JORNAL DE TÓQUIO • Transmissão Ao Vivo'
                      : dialogue.speakerName}
                  </span>
                  {dialogue.speakerId !== 'tv_news' && (
                    <span className="text-[clamp(8.5px,1.6cqh,11px)] text-slate-300/85 truncate hidden sm:inline">
                      {dialogue.speakerTitle}
                    </span>
                  )}
                </div>
                {dialogue.offScreen && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-[clamp(8px,1.5cqh,10px)] font-semibold text-rose-200 shrink-0 leading-none">
                    Fora de tela
                  </span>
                )}
              </div>

              <p className="text-[clamp(10px,2cqh,13.5px)] text-slate-100 leading-[1.3] min-h-[clamp(20px,4cqh,32px)] break-words">
                {fullText.slice(0, visibleChars)}
              </p>

              {dialogue.choices && dialogue.choices.length > 0 && isFinished ? (
                <div className="flex flex-wrap items-center justify-end gap-2 mt-[clamp(4px,0.8cqh,7px)]">
                  {dialogue.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDialogueChoice?.(ch.id);
                      }}
                      className={`px-[clamp(10px,1.4cqw,16px)] py-[clamp(4px,0.75cqh,6px)] rounded-lg border font-bold text-[clamp(9.5px,1.8cqh,12px)] cursor-pointer transition-all shadow-md ${
                        ch.accent === 'primary'
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-[#041612] border-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                          : 'bg-[#171E42] hover:bg-[#253064] text-slate-100 border-slate-400/60'
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-end gap-1 mt-[clamp(2px,0.4cqh,4px)] text-[clamp(9px,1.7cqh,11.5px)] font-semibold text-amber-200 leading-none">
                  <span>
                    {isFinished
                      ? exploration.stage === 'sleeping'
                        ? 'Fechar aviso'
                        : 'Continuar'
                      : 'Avançar texto'}
                  </span>
                  <ChevronRight className="w-[clamp(11px,1.9cqh,14px)] h-[clamp(11px,1.9cqh,14px)] shrink-0" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
