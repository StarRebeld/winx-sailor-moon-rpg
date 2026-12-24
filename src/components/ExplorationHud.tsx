import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  CheckCircle2,
  ChevronRight,
  Circle,
  Hand,
  Pause,
  Play,
  RefreshCw,
  ScrollText,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CLASSROOM_ROOMS, getClassroomRoomSnacks } from '../game/house25d';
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
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { TvNewsBroadcastModal } from './TvNewsBroadcastModal';
import { HudMedallionButton } from './HudMedallionButton';

interface ExplorationHudProps {
  exploration: ExplorationRenderState;
  dialogue: ExplorationDialogue | null;
  coins: number;
  inventoryCount: number;
  bgmEnabled: boolean;
  dialogueSpeed: GameSettings['dialogueSpeed'];
  autoPlay?: boolean;
  isAutoPaused?: boolean;
  onToggleAutoPlay?: () => void;
  onOpenLog?: () => void;
  hideObjectives?: boolean;
  isCutscene?: boolean;
  cutsceneSpeed?: 1 | 2;
  onToggleCutsceneSpeed?: () => void;
  onSkipCutscene?: () => void;
  onOpenInventory: () => void;
  onOpenJournal?: () => void;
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
  autoPlay = false,
  isAutoPaused = false,
  onToggleAutoPlay,
  onOpenLog,
  hideObjectives = false,
  isCutscene = false,
  cutsceneSpeed = 1,
  onToggleCutsceneSpeed,
  onSkipCutscene,
  onOpenInventory,
  onOpenJournal,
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
  const [showMoveHint, setShowMoveHint] = useState(false);
  const [activeDpadDirs, setActiveDpadDirs] = useState<Partial<Record<Direction, boolean>>>({});
  const [renderedDialogue, setRenderedDialogue] = useState<ExplorationDialogue | null>(dialogue);
  const [isDialogueClosing, setIsDialogueClosing] = useState(false);

  const fullText = dialogue?.text ?? '';
  const isFinished = !dialogue || visibleChars >= fullText.length;

  useEffect(() => {
    if (dialogue) {
      setRenderedDialogue(dialogue);
      setIsDialogueClosing(false);
      return;
    }
    if (!renderedDialogue) return;
    setIsDialogueClosing(true);
    const timer = window.setTimeout(() => {
      setRenderedDialogue(null);
      setIsDialogueClosing(false);
    }, 190);
    return () => window.clearTimeout(timer);
  }, [dialogue, renderedDialogue]);

  useEffect(() => {
    if (!dialogue) return;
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

  // Auto-play: avança falas sem escolhas após pausa proporcional ao tamanho do texto
  const hasChoices = Boolean(dialogue?.choices && dialogue.choices.length > 0);
  useEffect(() => {
    if (!autoPlay || isAutoPaused || !dialogue || !isFinished || hasChoices) return;
    const rawDelay = Math.min(4800, Math.max(1500, 850 + fullText.length * 40));
    const speedFactor = cutsceneSpeed === 2 ? 0.58 : dialogueSpeed === 'fast' ? 0.65 : 1;
    const delayMs = Math.round(rawDelay * speedFactor);
    const timer = window.setTimeout(() => {
      onDismissDialogue();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    autoPlay,
    isAutoPaused,
    dialogue,
    isFinished,
    hasChoices,
    fullText.length,
    cutsceneSpeed,
    dialogueSpeed,
    onDismissDialogue,
  ]);

  useEffect(() => {
    const clearAll = () => {
      onDirectionsClear();
      setActiveDpadDirs({});
    };
    const onVisibility = () => {
      if (document.hidden) clearAll();
    };
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', onVisibility);
      onDirectionsClear();
    };
  }, [onDirectionsClear]);

  const showControls = exploration.stage === 'free_roam' && !dialogue;

  const startDpadDir = (dir: Direction, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
    onDirectionDown(dir);
    setActiveDpadDirs((prev) => (prev[dir] ? prev : { ...prev, [dir]: true }));
  };

  const stopDpadDir = (dir: Direction, e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    onDirectionUp(dir);
    setActiveDpadDirs((prev) => (prev[dir] ? { ...prev, [dir]: false } : prev));
  };

  useEffect(() => {
    if (!showControls) {
      setShowMoveHint(false);
      setActiveDpadDirs({});
      return;
    }
    setShowMoveHint(true);
    const hideTimer = window.setTimeout(() => {
      setShowMoveHint(false);
    }, 4500);
    const dismissOnInput = (ev: Event) => {
      if (ev.type === 'keydown') {
        const key = (ev as KeyboardEvent).key.toLowerCase();
        if (
          key !== 'w' &&
          key !== 'a' &&
          key !== 's' &&
          key !== 'd' &&
          key !== 'arrowup' &&
          key !== 'arrowdown' &&
          key !== 'arrowleft' &&
          key !== 'arrowright'
        ) {
          return;
        }
      }
      setShowMoveHint(false);
    };
    window.addEventListener('keydown', dismissOnInput);
    window.addEventListener('pointerdown', dismissOnInput, { passive: true });
    return () => {
      window.clearTimeout(hideTimer);
      window.removeEventListener('keydown', dismissOnInput);
      window.removeEventListener('pointerdown', dismissOnInput);
    };
  }, [showControls, exploration.scene]);

  const is1A = exploration.scene === '1a_quarto';
  const is2A = exploration.scene === '2a_tokyo';
  const is2D = exploration.scene === '2d_praca';
  const is2E = exploration.scene === '2e_escola';
  const is3A = exploration.scene === '3a_sala';
  const is4A = exploration.scene === '4a_zenite';
  const is4B = exploration.scene === '4b_zenite';
  const is3BHall = exploration.scene === '3b_hall';
  const is3BCor1 = exploration.scene === '3b_corredor_1f';
  const is3BCor2 = exploration.scene === '3b_corredor_2f';
  const is3CPatio = exploration.scene === '3c_patio';
  const is3DRooftop = exploration.scene === '3d_telhado';
  const is5A = exploration.scene === '5a_centro';
  const is5B = exploration.scene === '5b_crown';
  const is5C = exploration.scene === '5c_base';
  const isCrownArc = is5A || is5B || is5C;
  const isCh3School = is3BHall || is3BCor1 || is3BCor2 || is3CPatio || is3DRooftop;
  const activeClassroomRoomId = exploration.classroomRoomId ?? '3a_principal';
  const isReusableClassroom = is3A && activeClassroomRoomId !== '3a_principal';
  const is2C = is2A && Boolean(exploration.scene2CMode);
  const canSwitchDuo =
    (is2C || is2D || is2E || isCh3School || isReusableClassroom || isCrownArc) &&
    Boolean(onSwitchLeader);
  const activeLeader = exploration.activeLeader === 'stella' ? 'stella' : 'bunny';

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
        const roomSnacks = getClassroomRoomSnacks(activeClassroomRoomId);
        const collectedSet = new Set(exploration.collectedClassroomSnacks ?? []);
        const collectedCount = roomSnacks.filter((s) => collectedSet.has(s.key)).length;
        const snacksDone = collectedCount >= roomSnacks.length;
        if (isReusableClassroom) {
          return [
            {
              label: `Lanchinhos nas carteiras (${collectedCount}/${roomSnacks.length})`,
              done: snacksDone,
            },
            {
              label: 'Voltar ao corredor pela porta deslizante',
              done: false,
            },
          ];
        }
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
          {
            label: `Lanchinhos nas carteiras (${collectedCount}/${roomSnacks.length})`,
            done: snacksDone,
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
    : is5A
    ? [
        {
          label: 'Entre no Salão de Jogos Crown',
          done: false,
        },
        {
          label: 'Ou volte para a Rua das Cerejeiras',
          done: false,
        },
      ]
    : is5B
    ? [
        {
          label: 'Passe pelo balcão dourado (Mamoru)',
          done: Boolean(exploration.crownMamoruMet),
        },
        {
          label: 'Use o fliperama da Sailor V ao fundo',
          done: Boolean(exploration.crownSecretDoorOpen),
        },
        ...(exploration.crownSecretDoorOpen
          ? [
              {
                label: 'Entre pela porta metálica aberta',
                done: false,
              },
            ]
          : []),
      ]
    : is5C
    ? [
        {
          label: 'Caminhe até os computadores centrais',
          done: Boolean(exploration.baseScanned),
        },
        {
          label: 'Acompanhe Tecna e Ami nos dados',
          done: Boolean(exploration.baseScanned),
        },
      ]
    : isCh3School
    ? exploration.postRooftopActive
      ? [
          {
            label: 'Desça até o Hall Térreo e saia da escola',
            done: false,
          },
          {
            label: 'Siga ao Sul da Rua para o Salão Crown',
            done: false,
          },
        ]
      : exploration.darkPortalActive
      ? [
          {
            label: 'Vá até o Telhado da Escola Juuban!',
            done: is3DRooftop,
          },
          ...(is3DRooftop
            ? [
                {
                  label: 'Arena Tática 10×6 · Prepare-se para Darcy!',
                  done: false,
                },
              ]
            : [
                {
                  label: is3CPatio
                    ? 'Saia ao Hall e suba as escadas à direita'
                    : is3BHall
                    ? 'Suba a escada direita para o 1º Andar'
                    : is3BCor1
                    ? 'Suba a escada direita para o 2º Andar'
                    : 'Suba a escada direita para o Telhado',
                  done: false,
                },
              ]),
        ]
      : [
          {
            label: 'Vá até o Pátio Interno (porta sup. esq.)',
            done: Boolean(exploration.courtyardBentoDone) || is3CPatio,
          },
          {
            label: 'Converse com Makoto Kino no Pátio',
            done: Boolean(exploration.courtyardBentoDone),
          },
        ]
    : is2E
    ? [
        {
          label: 'Entrar pela porta da Escola Juuban',
          done: false,
        },
        {
          label: exploration.postRooftopActive
            ? 'Saída para a Rua liberada!'
            : 'Retorno às ruas bloqueado',
          done: !exploration.postRooftopActive,
        },
      ]
    : is2C
    ? exploration.postRooftopActive
      ? [
          {
            label: 'Desça pela estrada Sul → Centro de Tóquio',
            done: false,
          },
          {
            label: 'Encontre o Salão de Jogos Crown',
            done: false,
          },
        ]
      : [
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
    if (!dialogue || isDialogueClosing) return;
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
        <div className="pointer-events-auto max-w-[clamp(200px,30cqw,320px)] max-h-[34cqh] overflow-y-auto rounded-xl bg-[#0B0F26]/74 border border-pink-300/35 px-[clamp(8px,1.1cqw,12px)] py-[clamp(5px,0.9cqh,8px)] shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between gap-1.5 mb-[clamp(2px,0.4cqh,4px)]">
            <span className="font-display text-[clamp(13px,2.1cqh,15px)] font-bold text-amber-200 truncate leading-tight">
              {is1A
                ? 'Cena 1A · Quarto da Bunny'
                : is2D
                ? 'Cena 2D · Praça Comercial'
                : is3A
                ? isReusableClassroom
                  ? CLASSROOM_ROOMS[activeClassroomRoomId].label
                  : 'Cena 3A · Sala de Aula Juuban'
                : is4B
                ? 'Cena 4B · Plataforma de Zênite'
                : is4A
                ? 'Cena 4A · Plataforma de Zênite'
                : is3BHall
                ? 'Cap. 3 · Hall Térreo · Juuban'
                : is3BCor1
                ? 'Cap. 3 · Corredor 1º Andar'
                : is3BCor2
                ? 'Cap. 3 · Corredor 2º Andar'
                : is3CPatio
                ? 'Cap. 3 · Pátio Interno'
                : is3DRooftop
                ? 'Cap. 3 · Telhado · Arena 10×6'
                : is5A
                ? 'Centro Comercial de Tóquio'
                : is5B
                ? 'Salão de Jogos Crown'
                : is5C
                ? 'Base Secreta Subterrânea'
                : is2E
                ? 'Cena 2E · Portão da Escola Juuban'
                : is2C
                ? 'Cena 2C · Rua das Cerejeiras'
                : is2A
                ? 'Cena 2A · Rua das Cerejeiras'
                : 'Cena 1B · Casa Tsukino'}
            </span>
          </div>
          <ul className="space-y-[clamp(2px,0.35cqh,4px)]">
            {objectives.map((obj) => (
              <li
                key={obj.label}
                className={`flex items-center gap-1.5 text-[clamp(12px,1.85cqh,13.5px)] leading-tight ${
                  obj.done
                    ? 'text-emerald-300 line-through opacity-85'
                    : 'text-slate-100'
                }`}
              >
                {obj.done ? (
                  <CheckCircle2 className="w-[clamp(13px,1.95cqh,15px)] h-[clamp(13px,1.95cqh,15px)] text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-[clamp(13px,1.95cqh,15px)] h-[clamp(13px,1.95cqh,15px)] text-amber-300/85 shrink-0" />
                )}
                <span className="truncate">{obj.label}</span>
              </li>
            ))}
          </ul>
          {exploration.inventory.length > 0 && (
            <div className="mt-[clamp(3px,0.6cqh,5px)] pt-[clamp(2px,0.4cqh,4px)] border-t border-amber-300/25 flex items-center justify-between gap-1.5 text-[clamp(12px,1.85cqh,13.5px)] font-semibold text-amber-200">
              <span className="truncate">
                Mochila: {inventoryCount} {inventoryCount === 1 ? 'item' : 'itens'}
              </span>
              <span className="text-emerald-300 shrink-0 truncate max-w-[48%]">
                {exploration.inventory[0].name}
              </span>
            </div>
          )}
          {(is2C || is2D || is2E) && exploration.heroProgress && (
            <div className="mt-[clamp(3px,0.55cqh,5px)] pt-[clamp(2px,0.4cqh,4px)] border-t border-amber-300/25 space-y-[3px]">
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
                    className="flex items-center gap-1.5 font-mono-nums text-[clamp(11.5px,1.75cqh,13px)] leading-none"
                  >
                    <span className={`${hero.text} font-bold w-12 truncate shrink-0`}>
                      {hero.label}
                    </span>
                    <span className="text-amber-300 font-bold shrink-0">
                      {formatLevelLabel(entry.level)}
                    </span>
                    <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${hero.accent} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {!isMax && (
                      <span className="text-slate-100 shrink-0 text-right">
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
        <div className="pointer-events-auto flex items-start gap-[clamp(6px,0.85cqw,10px)] shrink-0">
          {/* Contador Global de Moedas */}
          <div
            aria-label={`Saldo: ${coins} Moedas`}
            className="mt-1 h-[clamp(30px,5.4cqh,38px)] px-[clamp(8px,1cqw,12px)] rounded-lg bg-[#0B0F26]/86 border border-amber-300/70 text-amber-200 font-mono-nums text-[clamp(13px,2.1cqh,15px)] font-extrabold flex items-center gap-1.5 shadow-lg whitespace-nowrap shrink-0"
          >
            <EconomyIcon
              id="coin"
              className="w-[clamp(15px,2.5cqh,19px)] h-[clamp(15px,2.5cqh,19px)]"
              alt="Moedas"
            />
            <span>{coins}</span>
          </div>

          {!hideObjectives && (
            <span className="mt-1 hidden lg:inline-flex px-[clamp(8px,1cqw,11px)] py-[clamp(4px,0.75cqh,6px)] rounded-lg bg-[#0B0F26]/74 border border-purple-300/35 text-[clamp(12.5px,1.95cqh,14px)] font-semibold text-pink-100 shadow whitespace-nowrap shrink-0">
              {isCrownArc
                ? 'Capítulo 3 · Parte 2'
                : isCh3School
                ? 'Capítulo 3 · Parte 1'
                : is4A || is4B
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
              className={`mt-1 h-[clamp(30px,5.4cqh,38px)] px-[clamp(8px,1cqw,12px)] rounded-lg border font-mono-nums text-[clamp(13px,2.1cqh,15px)] font-extrabold shadow-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors touch-manipulation ${
                cutsceneSpeed === 2
                  ? 'bg-amber-400 text-[#090B1A] border-amber-200'
                  : 'bg-[#0B0F26]/84 hover:bg-[#1A2454] text-amber-200 border-amber-300/50'
              }`}
            >
              {cutsceneSpeed}×
            </button>
          )}
          {isCutscene && onSkipCutscene && (
            <button
              type="button"
              onClick={onSkipCutscene}
              aria-label="Avançar ou pular cena"
              className="mt-1 h-[clamp(30px,5.4cqh,38px)] px-[clamp(9px,1.1cqw,14px)] rounded-lg bg-[#0B0F26]/88 hover:bg-amber-400/20 border border-amber-300/60 text-amber-100 text-[clamp(12px,2cqh,14px)] font-bold shadow-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors touch-manipulation"
            >
              Avançar &gt;&gt;
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="mt-1 w-[clamp(30px,5.4cqh,38px)] h-[clamp(30px,5.4cqh,38px)] rounded-lg bg-[#0B0F26]/80 hover:bg-[#171F4A] border border-purple-300/40 text-amber-200 flex items-center justify-center shadow-lg cursor-pointer shrink-0"
          >
            {bgmEnabled ? (
              <Volume2 className="w-[clamp(15px,2.4cqh,18px)] h-[clamp(15px,2.4cqh,18px)]" />
            ) : (
              <VolumeX className="w-[clamp(15px,2.4cqh,18px)] h-[clamp(15px,2.4cqh,18px)] text-slate-400" />
            )}
          </button>

          <FullscreenToggleButton
            className="mt-1 w-[clamp(30px,5.4cqh,38px)] h-[clamp(30px,5.4cqh,38px)] rounded-lg bg-[#0B0F26]/80 hover:bg-[#171F4A] border border-purple-300/40 text-amber-200 flex items-center justify-center shadow-lg cursor-pointer shrink-0 transition-colors"
            iconClassName="w-[clamp(15px,2.4cqh,18px)] h-[clamp(15px,2.4cqh,18px)] shrink-0"
          />

          {/* Medalhões HD do HUD de Exploração Livre */}
          {exploration.stage === 'free_roam' && onOpenJournal && (
            <HudMedallionButton
              id="diary"
              label="Diário"
              ariaLabel="Abrir Diário de Missões"
              onClick={onOpenJournal}
            />
          )}

          {exploration.stage === 'free_roam' && (
            <HudMedallionButton
              id="bag"
              label="Mochila"
              ariaLabel="Abrir Itens / Mochila"
              badgeCount={inventoryCount}
              onClick={onOpenInventory}
            />
          )}

          {exploration.stage === 'free_roam' ? (
            <HudMedallionButton
              id="menu"
              label="Menu / Salvar"
              ariaLabel="Abrir Menu e Salvar Jogo"
              onClick={onOpenPause}
            />
          ) : (
            <button
              type="button"
              onClick={onOpenPause}
              aria-label="Pausar jogo"
              className="mt-1 w-[clamp(30px,5.4cqh,38px)] h-[clamp(30px,5.4cqh,38px)] rounded-lg bg-[#0B0F26]/80 hover:bg-[#171F4A] border border-purple-300/40 text-amber-200 flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Pause className="w-[clamp(15px,2.4cqh,18px)] h-[clamp(15px,2.4cqh,18px)]" />
            </button>
          )}
        </div>
      </div>

      {/* Notificação rápida de item obtido ou aviso */}
      {exploration.toastNotification && (
        <div className="absolute top-[clamp(10px,2.2cqh,18px)] left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3">
          <div className="px-[clamp(12px,1.6cqw,18px)] py-[clamp(6px,1.1cqh,9px)] rounded-xl bg-[#0B122E]/94 border border-emerald-300/80 text-emerald-100 text-[clamp(13px,2.2cqh,15px)] font-bold shadow-[0_0_24px_rgba(16,185,129,0.45)] whitespace-nowrap">
            {exploration.toastNotification}
          </div>
        </div>
      )}

      {/* Destaque de Level Up */}
      {exploration.levelUpBanner && (
        <div className="absolute top-[clamp(48px,9cqh,76px)] left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 max-w-[96%]">
          <div className="rounded-xl bg-[#1A1335]/96 border-2 border-amber-300 px-4 py-2 shadow-[0_0_28px_rgba(250,204,21,0.65)] text-center">
            <div className="font-display text-[clamp(14px,2.5cqh,18px)] font-extrabold tracking-wide text-amber-300 leading-tight">
              LEVEL UP! · {formatLevelLabel(exploration.levelUpBanner.newLevel)}
            </div>
            <div className="mt-1 space-y-0.5">
              {exploration.levelUpBanner.entries.map((lv) => (
                <div
                  key={lv.heroId}
                  className="text-[clamp(12.5px,2cqh,14px)] font-semibold text-amber-100 leading-tight whitespace-nowrap"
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
            dialogue ? 'bottom-[35cqh]' : 'bottom-[8cqh]'
          }`}
        >
          <button
            type="button"
            onClick={onWakeUp}
            className="pointer-events-auto px-[clamp(18px,2.6cqw,30px)] py-[clamp(8px,1.5cqh,13px)] rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-pink-300 hover:from-amber-200 hover:to-pink-200 text-[#090B1A] font-display text-[clamp(14px,2.6cqh,18px)] font-extrabold tracking-wide shadow-[0_0_24px_rgba(250,204,21,0.75)] border-2 border-white flex items-center gap-2 cursor-pointer animate-bounce"
          >
            <AlarmClock className="w-[clamp(16px,2.8cqh,22px)] h-[clamp(16px,2.8cqh,22px)] text-rose-600 shrink-0" />
            <span>Acordar!</span>
          </button>
        </div>
      )}

      {/* Controles na Exploração Livre: D-Pad virtual (destaque no mobile, discreto no desktop) + dica + Botões contextuais */}
      {showControls && (
        <div className="absolute inset-x-0 bottom-0 p-[clamp(6px,1.4cqh,14px)] flex items-end justify-between gap-3 pointer-events-none">
          <div className="flex items-end gap-2.5 pointer-events-none">
            <div
              role="group"
              aria-label="Controles direcionais"
              onContextMenu={(e) => e.preventDefault()}
              className="pointer-events-auto touch-none select-none rounded-2xl bg-[#0B0F26]/82 border border-amber-300/35 p-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.55)] backdrop-blur-sm transition-opacity duration-200 md:opacity-60 md:hover:opacity-100"
            >
              <div className="grid grid-cols-3 gap-1">
                <div />
                <button
                  type="button"
                  aria-label="Mover para cima"
                  onPointerDown={(e) => startDpadDir('up', e)}
                  onPointerUp={(e) => stopDpadDir('up', e)}
                  onPointerCancel={(e) => stopDpadDir('up', e)}
                  onLostPointerCapture={(e) => stopDpadDir('up', e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`touch-none select-none w-10 h-10 md:w-8 md:h-8 rounded-lg text-sm md:text-xs font-black border flex items-center justify-center cursor-pointer transition-colors ${
                    activeDpadDirs.up
                      ? 'bg-amber-400 text-[#090B1A] border-white scale-95'
                      : 'bg-[#17204A]/95 hover:bg-[#25326E] text-white border-slate-400/70'
                  }`}
                >
                  ▲
                </button>
                <div />
                <button
                  type="button"
                  aria-label="Mover para esquerda"
                  onPointerDown={(e) => startDpadDir('left', e)}
                  onPointerUp={(e) => stopDpadDir('left', e)}
                  onPointerCancel={(e) => stopDpadDir('left', e)}
                  onLostPointerCapture={(e) => stopDpadDir('left', e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`touch-none select-none w-10 h-10 md:w-8 md:h-8 rounded-lg text-sm md:text-xs font-black border flex items-center justify-center cursor-pointer transition-colors ${
                    activeDpadDirs.left
                      ? 'bg-amber-400 text-[#090B1A] border-white scale-95'
                      : 'bg-[#17204A]/95 hover:bg-[#25326E] text-white border-slate-400/70'
                  }`}
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-label="Mover para baixo"
                  onPointerDown={(e) => startDpadDir('down', e)}
                  onPointerUp={(e) => stopDpadDir('down', e)}
                  onPointerCancel={(e) => stopDpadDir('down', e)}
                  onLostPointerCapture={(e) => stopDpadDir('down', e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`touch-none select-none w-10 h-10 md:w-8 md:h-8 rounded-lg text-sm md:text-xs font-black border flex items-center justify-center cursor-pointer transition-colors ${
                    activeDpadDirs.down
                      ? 'bg-amber-400 text-[#090B1A] border-white scale-95'
                      : 'bg-[#17204A]/95 hover:bg-[#25326E] text-white border-slate-400/70'
                  }`}
                >
                  ▼
                </button>
                <button
                  type="button"
                  aria-label="Mover para direita"
                  onPointerDown={(e) => startDpadDir('right', e)}
                  onPointerUp={(e) => stopDpadDir('right', e)}
                  onPointerCancel={(e) => stopDpadDir('right', e)}
                  onLostPointerCapture={(e) => stopDpadDir('right', e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`touch-none select-none w-10 h-10 md:w-8 md:h-8 rounded-lg text-sm md:text-xs font-black border flex items-center justify-center cursor-pointer transition-colors ${
                    activeDpadDirs.right
                      ? 'bg-amber-400 text-[#090B1A] border-white scale-95'
                      : 'bg-[#17204A]/95 hover:bg-[#25326E] text-white border-slate-400/70'
                  }`}
                >
                  ▶
                </button>
              </div>
            </div>

            <div
              aria-hidden={!showMoveHint}
              className={`hidden sm:block pointer-events-none px-[clamp(10px,1.3cqw,14px)] py-[clamp(4px,0.75cqh,7px)] rounded-xl bg-[#0B0F26]/72 border border-amber-300/30 text-amber-100/90 text-[clamp(11px,1.8cqh,13px)] font-medium tracking-wide shadow-md backdrop-blur-sm transition-opacity duration-700 ${
                showMoveHint ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Toque no chão / WASD
            </div>
          </div>

          {/* Controles direitos: Trocar Líder (Cena 2C) + Botão Interagir contextual */}
          <div className="flex flex-col items-end gap-1.5 pointer-events-none">
            {canSwitchDuo && onSwitchLeader && (
              <button
                type="button"
                onClick={onSwitchLeader}
                className="pointer-events-auto min-h-[clamp(32px,6.2cqh,42px)] px-[clamp(11px,1.4cqw,16px)] py-[clamp(5px,0.85cqh,8px)] rounded-xl border border-amber-300/85 bg-[#0B0F26]/90 hover:bg-[#192252] text-amber-100 font-bold text-[clamp(13px,2.1cqh,15px)] flex items-center gap-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.6),0_0_12px_rgba(250,204,21,0.28)] cursor-pointer transition-all"
              >
                <RefreshCw className="w-[clamp(14px,2.2cqh,17px)] h-[clamp(14px,2.2cqh,17px)] text-amber-300 shrink-0" />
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
            <button
              type="button"
              onClick={onInteract}
              disabled={!exploration.nearbyPrompt}
              className={`pointer-events-auto min-h-[clamp(34px,6.8cqh,46px)] px-[clamp(12px,1.5cqw,18px)] py-[clamp(5px,0.95cqh,9px)] rounded-xl border font-bold text-[clamp(13.5px,2.2cqh,15.5px)] flex items-center gap-1.5 shadow-xl transition-all ${
                exploration.nearbyPrompt
                  ? 'bg-amber-400/95 hover:bg-amber-300 text-[#090B1A] border-white cursor-pointer shadow-[0_0_18px_rgba(250,204,21,0.5)]'
                  : 'bg-[#0B0F26]/62 text-slate-300 border-slate-700/65 cursor-not-allowed'
              }`}
            >
              <Hand className="w-[clamp(14px,2.3cqh,18px)] h-[clamp(14px,2.3cqh,18px)] shrink-0" />
              <span>{exploration.nearbyPrompt ?? 'Interagir'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Prévia visual opcional de cenário durante diálogos (ex.: Salão Crown revelado por Luna) */}
      {renderedDialogue?.previewImageUrl && (
        <div
          key={renderedDialogue.previewImageUrl}
          className={`pointer-events-none absolute top-[clamp(48px,9cqh,74px)] left-1/2 -translate-x-1/2 z-30 w-[min(460px,78cqw)] rounded-2xl overflow-hidden border-2 border-amber-300/85 bg-[#090D22]/95 shadow-[0_14px_38px_rgba(0,0,0,0.85),0_0_24px_rgba(250,204,21,0.3)] ${
            isDialogueClosing ? 'animate-dialogue-preview-out' : 'animate-dialogue-preview-in'
          }`}
        >
          <img
            src={renderedDialogue.previewImageUrl}
            alt={renderedDialogue.previewImageLabel ?? 'Prévia do local'}
            className="w-full aspect-video object-cover block"
          />
          {renderedDialogue.previewImageLabel && (
            <div className="px-3 py-1.5 bg-gradient-to-r from-[#0B0F26] via-[#1B1740] to-[#0B0F26] border-t border-amber-300/40 text-center text-[clamp(12px,1.9cqh,14px)] font-bold tracking-wide text-amber-200">
              {renderedDialogue.previewImageLabel}
            </div>
          )}
        </div>
      )}

      {/* Caixa de Diálogo Fluida da Exploração (<= 34% da altura inferior) */}
      {renderedDialogue && (
        <div
          className={`absolute inset-x-0 bottom-0 z-30 max-h-[34cqh] px-[clamp(8px,1.4cqw,16px)] pb-[clamp(4px,0.9cqh,9px)] pointer-events-none flex flex-col justify-end ${
            isDialogueClosing ? 'animate-dialogue-out' : 'animate-dialogue-in'
          }`}
        >
          <div
            className={`w-full max-w-[min(97cqw,1080px)] mx-auto flex items-end gap-[clamp(7px,1.1cqw,14px)] min-h-0 ${
              isDialogueClosing ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            {renderedDialogue.speakerId === 'tv_news' ? (
              <div
                key={`tv-${renderedDialogue.speakerId}`}
                className="w-[clamp(62px,19cqh,106px)] h-[clamp(62px,19cqh,106px)] rounded-xl border-2 border-sky-400/80 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0C4A6E] shadow-[0_8px_22px_rgba(0,0,0,0.75)] shrink-0 flex flex-col items-center justify-center gap-1 text-sky-200 animate-dialogue-portrait-pop"
              >
                <Tv className="w-[clamp(26px,6.5cqh,40px)] h-[clamp(26px,6.5cqh,40px)]" />
                <span className="font-mono text-[clamp(11px,1.9cqh,13px)] font-extrabold tracking-widest uppercase text-rose-300">
                  TV
                </span>
              </div>
            ) : renderedDialogue.portraitDataUrl ? (
              <div
                key={`${renderedDialogue.speakerId}-${renderedDialogue.portraitDataUrl}`}
                className="w-[clamp(62px,19cqh,106px)] h-[clamp(62px,19cqh,106px)] rounded-xl overflow-hidden border-2 border-amber-300/85 bg-[radial-gradient(circle_at_50%_35%,#FDE68A55_0%,#1E293B_70%,#0B0E22_100%)] shadow-[0_8px_22px_rgba(0,0,0,0.75)] shrink-0 flex items-center justify-center animate-dialogue-portrait-pop"
              >
                <img
                  src={renderedDialogue.portraitDataUrl}
                  alt={renderedDialogue.speakerName}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div
                key={`${renderedDialogue.speakerId}-${renderedDialogue.portraitMood}`}
                className="w-[clamp(62px,19cqh,106px)] h-[clamp(62px,19cqh,106px)] rounded-xl overflow-hidden border-2 border-amber-300/80 bg-[#0B0E22] shadow-[0_8px_22px_rgba(0,0,0,0.75)] shrink-0 animate-dialogue-portrait-pop"
              >
                <PortraitAvatar
                  templateId={renderedDialogue.speakerId}
                  name={renderedDialogue.speakerName}
                  mood={renderedDialogue.portraitMood}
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
              className="flex-1 min-w-0 max-h-[32cqh] text-left rounded-xl border border-amber-300/55 bg-[#0C112B]/95 hover:border-amber-300 px-[clamp(11px,1.5cqw,18px)] py-[clamp(6px,1.1cqh,10px)] shadow-[0_10px_26px_rgba(0,0,0,0.78)] transition-colors cursor-pointer flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-[clamp(2px,0.4cqh,4px)] shrink-0">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-display text-[clamp(14.5px,2.45cqh,16px)] font-bold uppercase tracking-wide text-amber-300 whitespace-nowrap leading-tight">
                    {renderedDialogue.speakerId === 'tv_news'
                      ? 'JORNAL DE TÓQUIO • Transmissão Ao Vivo'
                      : renderedDialogue.speakerName}
                  </span>
                  {renderedDialogue.speakerId !== 'tv_news' && (
                    <span className="text-[clamp(12.5px,2cqh,14px)] text-slate-300/90 truncate hidden sm:inline leading-tight">
                      {renderedDialogue.speakerTitle}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {renderedDialogue.offScreen && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/55 text-[clamp(12px,1.8cqh,13.5px)] font-semibold text-rose-200 shrink-0 leading-none">
                      Fora de tela
                    </span>
                  )}
                  {onOpenLog && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isDialogueClosing) onOpenLog();
                      }}
                      aria-label="Abrir histórico de falas"
                      className="min-h-[26px] px-2 py-0.5 rounded-md bg-[#13193E] hover:bg-[#1E2758] border border-purple-300/45 text-purple-100 text-[clamp(12px,1.8cqh,13.5px)] font-semibold flex items-center gap-1 cursor-pointer shrink-0 leading-none transition-colors"
                    >
                      <ScrollText className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      <span>Log</span>
                    </button>
                  )}
                  {onToggleAutoPlay && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isDialogueClosing) onToggleAutoPlay();
                      }}
                      aria-pressed={autoPlay}
                      aria-label={autoPlay ? 'Desativar avanço automático' : 'Ativar avanço automático'}
                      className={`min-h-[26px] px-2 py-0.5 rounded-md border text-[clamp(12px,1.8cqh,13.5px)] font-semibold flex items-center gap-1 cursor-pointer shrink-0 leading-none transition-colors ${
                        autoPlay
                          ? 'bg-emerald-500/25 hover:bg-emerald-500/35 border-emerald-300/80 text-emerald-100'
                          : 'bg-[#13193E] hover:bg-[#1E2758] border-slate-400/45 text-slate-100'
                      }`}
                    >
                      {autoPlay ? (
                        <Pause className="w-3 h-3 text-emerald-300 shrink-0" />
                      ) : (
                        <Play className="w-3 h-3 text-slate-300 shrink-0" />
                      )}
                      <span>Auto</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="max-h-[18cqh] overflow-y-auto text-[clamp(16px,2.7cqh,19px)] text-slate-50 leading-[1.36] min-h-[clamp(24px,4.8cqh,40px)] break-words">
                {renderedDialogue.text.slice(0, visibleChars)}
              </p>

              {renderedDialogue.choices && renderedDialogue.choices.length > 0 && (isDialogueClosing || isFinished) ? (
                <div className="flex flex-wrap items-center justify-end gap-2 mt-[clamp(5px,0.9cqh,8px)] shrink-0 animate-dialogue-choices-in">
                  {renderedDialogue.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isDialogueClosing) onDialogueChoice?.(ch.id);
                      }}
                      className={`min-h-[clamp(30px,5.2cqh,38px)] px-[clamp(12px,1.6cqw,18px)] py-[clamp(5px,0.8cqh,7px)] rounded-lg border font-bold text-[clamp(13.5px,2.15cqh,15px)] cursor-pointer transition-all shadow-md ${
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
                <div className="flex items-center justify-end gap-1 mt-[clamp(2px,0.45cqh,5px)] text-[clamp(13.5px,2.15cqh,15px)] font-bold text-amber-200 leading-none shrink-0">
                  <span>
                    {isDialogueClosing || isFinished
                      ? exploration.stage === 'sleeping'
                        ? 'Fechar aviso'
                        : 'Continuar'
                      : 'Avançar texto'}
                  </span>
                  <ChevronRight className="w-[clamp(14px,2.2cqh,17px)] h-[clamp(14px,2.2cqh,17px)] shrink-0" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
