import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Heart,
  Moon,
  Pause,
  Shield,
  ShieldOff,
  SkipForward,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Swords,
  Undo2,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import type {
  ActionMode,
  BattlePhase,
  HeroProgressMap,
  InventoryItem,
  LevelUpBannerData,
  Skill,
  SkillIconKey,
  TerrainType,
  TurnOrderEntry,
  Unit,
} from '../game/types';
import {
  MAX_LEVEL,
  XP_PER_LEVEL,
  formatLevelLabel,
  formatLevelUpGains,
  templateToHeroId,
} from '../game/progression';
import { getEffectiveStats } from '../game/tacticalLogic';
import { EconomyIcon } from './EconomyIcon';
import { PortraitAvatar } from './PortraitAvatar';
import { TurnOrderStrip } from './TurnOrderStrip';

type FftMenuView = 'main' | 'act' | 'magic' | 'item';

interface TacticalHudProps {
  turnNumber: number;
  phase: BattlePhase;
  selectedUnit: Unit | null;
  actionMode: ActionMode;
  activeSkillId: string | null;
  inventory: InventoryItem[];
  coins: number;
  hoveredTerrain: TerrainType | null;
  bgmEnabled: boolean;
  onSelectMode: (mode: ActionMode, skill?: Skill) => void;
  onOpenInventory: () => void;
  onWaitUnit: () => void;
  onEndTurn: () => void;
  onToggleAudio: () => void;
  onOpenPause: () => void;
  hideMove?: boolean;
  canUndoMove?: boolean;
  onUndoMove?: () => void;
  turnOrderEntries?: TurnOrderEntry[];
  enemySpeed?: 1 | 2;
  onSelectUnitFromStrip?: (unitId: string) => void;
  onToggleEnemySpeed?: () => void;
  hideTurnStrip?: boolean;
  heroProgress?: HeroProgressMap;
  levelUpBanner?: LevelUpBannerData | null;
  isTutorialBattle?: boolean;
}

function renderSkillIcon(iconKey: SkillIconKey, active = false) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  if (active) {
    return <Sparkles className={`${cls} text-[#0B0F26]`} />;
  }
  switch (iconKey) {
    case 'flame':
      return <Flame className={`${cls} text-orange-300`} />;
    case 'moon':
      return <Moon className={`${cls} text-yellow-200`} />;
    case 'sun':
      return <Sun className={`${cls} text-amber-300`} />;
    case 'heal':
      return <Heart className={`${cls} text-emerald-300`} />;
    case 'shield':
      return <Shield className={`${cls} text-sky-300`} />;
    case 'ice':
      return <Sparkles className={`${cls} text-cyan-300`} />;
    case 'shadow':
      return <Wind className={`${cls} text-purple-300`} />;
    case 'storm':
      return <Zap className={`${cls} text-pink-300`} />;
    case 'slash':
      return <Swords className={`${cls} text-rose-300`} />;
    case 'star':
    default:
      return <Star className={`${cls} text-amber-200`} />;
  }
}

export const TacticalHud: React.FC<TacticalHudProps> = ({
  turnNumber,
  phase,
  selectedUnit,
  actionMode,
  activeSkillId,
  inventory,
  coins,
  hoveredTerrain,
  bgmEnabled,
  onSelectMode,
  onOpenInventory,
  onWaitUnit,
  onEndTurn,
  onToggleAudio,
  onOpenPause,
  hideMove = false,
  canUndoMove = false,
  onUndoMove,
  turnOrderEntries = [],
  enemySpeed = 1,
  onSelectUnitFromStrip,
  onToggleEnemySpeed,
  hideTurnStrip = false,
  heroProgress,
  levelUpBanner = null,
  isTutorialBattle = false,
}) => {
  const [menuView, setMenuView] = useState<FftMenuView>('main');

  // Reset submenu whenever unit selection, turn phase, or completed action state changes
  useEffect(() => {
    setMenuView('main');
  }, [selectedUnit?.id, phase, selectedUnit?.hasActed]);

  const isPlayerTurn = phase === 'player';
  const eff = selectedUnit ? getEffectiveStats(selectedUnit) : null;
  const usableItems = inventory.filter((it) => it.quantity > 0);
  const canControlSelected =
    isPlayerTurn &&
    selectedUnit &&
    selectedUnit.faction === 'ally' &&
    (hideMove
      ? !selectedUnit.hasActed
      : !selectedUnit.hasActed || !selectedUnit.hasMoved);

  const activeSkill =
    actionMode === 'skill' && activeSkillId && selectedUnit
      ? selectedUnit.skills.find((s) => s.id === activeSkillId) ?? null
      : null;

  const isTargeting = actionMode === 'melee' || actionMode === 'skill';

  const targetHint =
    actionMode === 'move'
      ? 'Toque numa casa azul para mover'
      : actionMode === 'melee'
      ? 'Atacar — toque no alvo'
      : activeSkill
      ? activeSkill.type === 'heal'
        ? `${activeSkill.name} — toque numa aliada verde`
        : `${activeSkill.name} — toque no alvo`
      : null;

  return (
    <div className="absolute inset-0 z-20 w-full max-w-full box-border overflow-hidden pointer-events-none">
      {levelUpBanner && (
        <div className="pointer-events-none absolute top-[clamp(42px,8cqh,66px)] left-1/2 -translate-x-1/2 z-40 px-3 max-w-[96%]">
          <div className="rounded-xl bg-[#1A1335]/95 border-2 border-amber-300 px-4 py-1.5 shadow-[0_0_28px_rgba(250,204,21,0.65)] text-center">
            <div className="font-display text-[clamp(11px,2.2cqh,15px)] font-extrabold tracking-wide text-amber-300 leading-tight">
              LEVEL UP! · {formatLevelLabel(levelUpBanner.newLevel)}
            </div>
            <div className="mt-0.5 space-y-0.5">
              {levelUpBanner.entries.map((lv) => (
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
      {/* Barra compacta de seleção de alvo no topo-centro (deixa todo o campo de batalha livre!) */}
      {canControlSelected && isTargeting && targetHint && (
        <div className="pointer-events-auto absolute top-[clamp(8px,1.5cqh,14px)] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 rounded-lg bg-[#0A102B]/94 border-2 border-amber-300/85 px-3 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.68)] text-[clamp(9.5px,1.7cqh,12px)] text-amber-100 font-bold backdrop-blur-sm whitespace-nowrap max-w-[90%]">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">{targetHint}</span>
          <button
            type="button"
            onClick={() => {
              setMenuView('main');
              onSelectMode('select');
            }}
            className="text-[clamp(8.5px,1.5cqh,10.5px)] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-amber-300/55 text-amber-50 font-bold cursor-pointer shrink-0 transition-colors"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Faixa compacta de Ordem dos Turnos no topo-centro quando não está mirando alvo */}
      {!isTargeting &&
        !hideTurnStrip &&
        turnOrderEntries.length > 0 &&
        onSelectUnitFromStrip &&
        onToggleEnemySpeed && (
          <div className="pointer-events-none hidden sm:flex absolute top-[clamp(6px,1.2cqh,11px)] left-1/2 -translate-x-1/2 z-20 justify-center">
            <TurnOrderStrip
              entries={turnOrderEntries}
              selectedUnitId={selectedUnit?.id ?? null}
              enemySpeed={enemySpeed}
              onSelectUnit={onSelectUnitFromStrip}
              onToggleEnemySpeed={onToggleEnemySpeed}
            />
          </div>
        )}

      {/* Faixa Superior: Card compacto da Unidade (Sup. Esq.) · Turno & Encerrar Turno (Sup. Dir.) */}
      <div className="w-full max-w-full box-border flex justify-between items-start gap-2 px-[clamp(8px,1.2cqw,14px)] py-[clamp(4px,1cqh,9px)]">
        <div className="pointer-events-auto min-w-0 w-[clamp(158px,21cqw,240px)] max-w-[44%] box-border">
          {selectedUnit ? (
            <div className="w-full max-h-[clamp(54px,13.5cqh,76px)] box-border rounded-xl bg-[#0B0F26]/90 border border-amber-300/45 px-[clamp(6px,0.8cqw,10px)] py-[clamp(3px,0.6cqh,6px)] shadow-xl flex items-center gap-[clamp(6px,0.7cqw,9px)] overflow-hidden backdrop-blur-sm">
              <div className="w-[clamp(28px,6.5cqh,38px)] h-[clamp(28px,6.5cqh,38px)] rounded-lg overflow-hidden border border-amber-300/65 shrink-0 bg-[#121738]">
                <PortraitAvatar
                  templateId={selectedUnit.templateId}
                  name={selectedUnit.name}
                  mood={
                    selectedUnit.animState === 'damage' ||
                    selectedUnit.animState === 'defeat' ||
                    selectedUnit.hp <= selectedUnit.maxHp * 0.35
                      ? 'damage'
                      : 'battle'
                  }
                />
              </div>

              <div className="flex-1 min-w-0 leading-tight">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-[clamp(9.5px,1.8cqh,12px)] font-bold uppercase text-amber-100 truncate">
                    {selectedUnit.name}
                  </span>
                  <span className="text-[clamp(7.5px,1.35cqh,9px)] font-semibold text-amber-200/80 shrink-0">
                    {selectedUnit.faction === 'ally' ? 'ALIADA' : 'INIMIGA'}
                  </span>
                </div>

                <div className="mt-0.5 space-y-[2px]">
                  <div className="flex items-center gap-1 text-[clamp(8px,1.4cqh,9.5px)] font-mono-nums leading-none">
                    <span className="inline-flex items-center gap-[3px] text-emerald-300 shrink-0 w-[26px]">
                      <span className="relative inline-flex items-center justify-center w-2.5 h-2.5 shrink-0">
                        <Heart
                          aria-hidden="true"
                          className="animate-hud-hp-icon w-2.5 h-2.5 text-emerald-300 fill-emerald-400/80"
                        />
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 12 12"
                          className="animate-chapter-star pointer-events-none absolute -top-0.5 -right-1 w-1.5 h-1.5 text-amber-200"
                          style={{ animationDuration: '2.4s', animationDelay: '0.2s' }}
                          fill="currentColor"
                        >
                          <path d="M6 0c.3 2.7 1.2 4.1 6 6-4.8 1.9-5.7 3.3-6 6-.3-2.7-1.2-4.1-6-6 4.8-1.9 5.7-3.3 6-6Z" />
                        </svg>
                      </span>
                      <span>HP</span>
                    </span>
                    <div className="flex-1 h-1 bg-slate-900 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              (selectedUnit.hp / selectedUnit.maxHp) * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-100 w-8 text-right shrink-0">
                      {selectedUnit.hp}/{selectedUnit.maxHp}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-[clamp(8px,1.4cqh,9.5px)] font-mono-nums leading-none">
                    <span className="inline-flex items-center gap-[3px] text-sky-300 shrink-0 w-[26px]">
                      <span className="relative inline-flex items-center justify-center w-2.5 h-2.5 shrink-0">
                        <Sparkles
                          aria-hidden="true"
                          className="animate-hud-mp-icon w-2.5 h-2.5 text-sky-300"
                        />
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 12 12"
                          className="animate-chapter-star pointer-events-none absolute -top-0.5 -right-1 w-1.5 h-1.5 text-amber-200"
                          style={{ animationDuration: '2.2s', animationDelay: '1.1s' }}
                          fill="currentColor"
                        >
                          <path d="M6 0c.3 2.7 1.2 4.1 6 6-4.8 1.9-5.7 3.3-6 6-.3-2.7-1.2-4.1-6-6 4.8-1.9 5.7-3.3 6-6Z" />
                        </svg>
                      </span>
                      <span>MP</span>
                    </span>
                    <div className="flex-1 h-1 bg-slate-900 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              (selectedUnit.mp / selectedUnit.maxMp) * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-100 w-8 text-right shrink-0">
                      {selectedUnit.mp}/{selectedUnit.maxMp}
                    </span>
                  </div>
                </div>

                <div className="mt-0.5 flex items-center justify-between gap-1 text-[clamp(7.5px,1.35cqh,9px)] font-mono-nums leading-none">
                  <span className="text-sky-300 font-semibold whitespace-nowrap shrink-0">
                    +10 MP/turno
                    {selectedUnit.barrierHp && selectedUnit.barrierHp > 0
                      ? ` · Escudo ${selectedUnit.barrierHp}`
                      : ''}
                  </span>
                  {eff && (
                    <span className="text-slate-300/90 hidden lg:inline whitespace-nowrap shrink-0">
                      ATQ {eff.atk} · MAG {eff.mag} · MOV {eff.mov}
                    </span>
                  )}
                </div>

                {(() => {
                  if (isTutorialBattle) return null;
                  const heroId =
                    selectedUnit.faction === 'ally'
                      ? templateToHeroId(selectedUnit.templateId)
                      : null;
                  if (!heroId) return null;
                  const entry = heroProgress?.[heroId];
                  const lvl = entry?.level ?? selectedUnit.level ?? 1;
                  const xp = entry?.xp ?? selectedUnit.xp ?? 0;
                  const isMax = lvl >= MAX_LEVEL;
                  const xpPct = isMax ? 100 : Math.max(0, Math.min(100, (xp / XP_PER_LEVEL) * 100));
                  return (
                    <div className="mt-0.5 flex items-center gap-1 text-[clamp(7.5px,1.3cqh,8.5px)] font-mono-nums leading-none">
                      <span className="text-amber-300 font-bold shrink-0">
                        {formatLevelLabel(lvl)}
                      </span>
                      <div className="flex-1 h-1 bg-slate-900 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-amber-300 transition-all"
                          style={{ width: `${xpPct}%` }}
                        />
                      </div>
                      {!isMax && (
                        <span className="text-amber-100/90 shrink-0">
                          {xp}/{XP_PER_LEVEL}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0B0F26]/82 border border-purple-300/35 px-[clamp(7px,1cqw,10px)] py-[clamp(4px,0.8cqh,6px)] text-[clamp(9px,1.7cqh,11.5px)] text-slate-200 truncate">
              {phase === 'enemy'
                ? 'Turno Inimigo em andamento...'
                : 'Toque em uma aliada no mapa'}
            </div>
          )}

          {selectedUnit?.statusEffects && selectedUnit.statusEffects.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {selectedUnit.statusEffects.map((st) => {
                const isBuff = st.kind === 'buff';
                return (
                  <div
                    key={st.id}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[clamp(7.5px,1.35cqh,9.5px)] font-bold shadow ${
                      st.id === 'cosmic_shield'
                        ? 'bg-[#2B220B]/92 border-amber-300/80 text-amber-200'
                        : st.id === 'frozen_slow'
                        ? 'bg-[#092335]/92 border-cyan-300/80 text-cyan-200'
                        : isBuff
                        ? 'bg-[#0B2A22]/92 border-emerald-300/80 text-emerald-200'
                        : 'bg-[#2D0D20]/92 border-rose-400/80 text-rose-200'
                    }`}
                  >
                    {st.id === 'cosmic_shield' ? (
                      <Shield className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                    ) : st.id === 'frozen_slow' ? (
                      <Snowflake className="w-2.5 h-2.5 text-cyan-300 shrink-0" />
                    ) : (
                      <ShieldOff className="w-2.5 h-2.5 text-rose-300 shrink-0" />
                    )}
                    <span className="truncate">{st.label}</span>
                    <span className="font-mono-nums opacity-85">
                      {st.turnsRemaining}t
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {hoveredTerrain && hoveredTerrain !== 'floor' && (
            <div className="mt-1 inline-block max-w-full truncate text-[clamp(8px,1.5cqh,10px)] text-amber-200 bg-[#0B0F26]/86 px-2 py-0.5 rounded border border-amber-300/35">
              {hoveredTerrain === 'galaxy_sphere'
                ? 'Esfera Galáxia (+3 DEF/RES)'
                : hoveredTerrain === 'star_rune'
                ? 'Runa Estelar (+2 DEF/RES)'
                : hoveredTerrain === 'magic_orb'
                ? 'Orbe Mágico Sombrio'
                : hoveredTerrain === 'throne'
                ? 'Trono (Bloqueado)'
                : hoveredTerrain === 'pillar'
                ? 'Pilar / Cristal (Bloqueado)'
                : 'Área Bloqueada'}
            </div>
          )}
        </div>

        {/* Canto Superior Direito: Moedas + Indicador de Turno + Encerrar Turno + Áudio + Pausa */}
        <div className="pointer-events-auto flex items-center justify-end gap-[clamp(4px,0.5cqw,6px)] min-w-0 shrink-0 box-border">
          {!isTutorialBattle && (
            <div
              aria-label={`Saldo: ${coins} Moedas`}
              className="h-[clamp(24px,4.5cqh,32px)] px-[clamp(6px,0.8cqw,10px)] rounded-lg bg-[#0B0F26]/90 border border-amber-300/65 text-amber-200 font-mono-nums text-[clamp(8.5px,1.65cqh,11.5px)] font-extrabold flex items-center gap-1 shadow-lg whitespace-nowrap shrink-0"
            >
              <EconomyIcon
                id="coin"
                className="w-[clamp(13px,2.2cqh,17px)] h-[clamp(13px,2.2cqh,17px)]"
                alt="Moedas"
              />
              <span>{coins}</span>
            </div>
          )}

          <div
            className={`px-[clamp(6px,0.8cqw,9px)] py-[clamp(3px,0.6cqh,5px)] rounded-lg border text-[clamp(8.5px,1.65cqh,11px)] font-display font-bold tracking-wide shadow-lg whitespace-nowrap shrink-0 ${
              phase === 'enemy'
                ? 'bg-[#2A0E24]/88 border-rose-400/60 text-rose-200'
                : 'bg-[#0C1436]/88 border-amber-300/50 text-amber-100'
            }`}
          >
            {phase === 'enemy' ? (
              <>
                <span className="hidden md:inline">Turno </span>
                <span>T{turnNumber} · Inimigo</span>
              </>
            ) : (
              <>
                <span className="hidden md:inline">Turno </span>
                <span>T{turnNumber} · Jogador</span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={onEndTurn}
            aria-label="Encerrar Turno"
            className={`h-[clamp(24px,4.5cqh,32px)] px-[clamp(7px,0.9cqw,11px)] rounded-lg border text-[clamp(8.5px,1.65cqh,11px)] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-all ${
              isPlayerTurn
                ? 'bg-purple-600/95 hover:bg-purple-500 border-amber-300/60 text-white shadow-[0_3px_14px_rgba(147,51,234,0.45)] cursor-pointer'
                : 'bg-slate-800/75 border-slate-700 text-slate-500 cursor-not-allowed'
            }`}
          >
            <SkipForward className="w-[clamp(11px,1.8cqh,14px)] h-[clamp(11px,1.8cqh,14px)] shrink-0" />
            <span className="hidden md:inline">Encerrar </span>
            <span>Turno</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="w-[clamp(24px,4.5cqh,32px)] h-[clamp(24px,4.5cqh,32px)] rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-purple-300/35 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            {bgmEnabled ? (
              <Volume2 className="w-[clamp(12px,2cqh,15px)] h-[clamp(12px,2cqh,15px)] text-amber-300" />
            ) : (
              <VolumeX className="w-[clamp(12px,2cqh,15px)] h-[clamp(12px,2cqh,15px)] text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pausar jogo"
            className="w-[clamp(24px,4.5cqh,32px)] h-[clamp(24px,4.5cqh,32px)] rounded-lg bg-[#0B0F26]/86 hover:bg-[#171E47] border border-purple-300/35 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Pause className="w-[clamp(12px,2cqh,15px)] h-[clamp(12px,2cqh,15px)] text-amber-300" />
          </button>
        </div>
      </div>

      {/* Menu Clássico Final Fantasy Tactics (FFT) em 2 Etapas no Canto Inferior Esquerdo (oculto ao mirar alvo) */}
      {canControlSelected && !isTargeting && (
        <aside
          aria-label="Menu de Comandos Táticos"
          className="pointer-events-auto absolute left-[clamp(8px,1.2cqw,14px)] bottom-[clamp(8px,1.6cqh,14px)] flex flex-col items-start gap-1.5 max-w-[92%]"
        >
          {/* Aviso curto apenas para modo mover */}
          {actionMode === 'move' && targetHint && (
            <div className="flex items-center gap-2 rounded-lg bg-[#0B102B]/92 border border-sky-300/70 px-2.5 py-1 shadow-lg text-[clamp(8.5px,1.55cqh,10.5px)] text-sky-100 font-semibold backdrop-blur-sm">
              <span className="truncate">{targetHint}</span>
              <button
                type="button"
                onClick={() => onSelectMode('select')}
                className="text-[clamp(7.5px,1.35cqh,9.5px)] px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-500/60 text-slate-100 cursor-pointer shrink-0"
              >
                Cancelar
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            {/* Janela 1: Menu Principal FFT (4 opções compactas) */}
            <div className="w-[clamp(122px,14.5cqw,152px)] rounded-md bg-gradient-to-b from-[#111942]/95 to-[#090E29]/95 border-2 border-[#E5C97B]/85 shadow-[0_6px_22px_rgba(0,0,0,0.72),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-1 backdrop-blur-sm">
              <div className="px-1.5 pb-1 mb-0.5 border-b border-[#E5C97B]/35 flex items-center justify-between text-[clamp(8px,1.4cqh,9.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
                <span>Comando</span>
                <span className="text-[clamp(7px,1.25cqh,8.5px)] text-sky-200/85 font-sans normal-case font-semibold">
                  {hideMove
                    ? selectedUnit.hasActed
                      ? 'Feito'
                      : 'Agir'
                    : selectedUnit.hasMoved && selectedUnit.hasActed
                    ? 'Feito'
                    : selectedUnit.hasMoved
                    ? 'Agir'
                    : selectedUnit.hasActed
                    ? 'Mover'
                    : 'Pronta'}
                </span>
              </div>

              <div className="flex flex-col gap-[2px]">
                {/* 1. Mover (oculto durante o tutorial do Prólogo) */}
                {!hideMove && (
                  <button
                    type="button"
                    disabled={selectedUnit.hasMoved}
                    onClick={() => {
                      setMenuView('main');
                      onSelectMode('move');
                    }}
                    className={`w-full px-2 py-1 rounded text-left text-[clamp(9.5px,1.7cqh,11.5px)] font-bold flex items-center justify-between transition-colors ${
                      selectedUnit.hasMoved
                        ? 'text-slate-500 cursor-not-allowed'
                        : actionMode === 'move'
                        ? 'bg-[#2C4496] text-amber-100 ring-1 ring-amber-300/80 cursor-pointer'
                        : 'text-slate-100 hover:bg-[#1E2E68] cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Footprints className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      Mover
                    </span>
                    {selectedUnit.hasMoved ? (
                      <Check className="w-3 h-3 text-emerald-400/80" />
                    ) : actionMode === 'move' ? (
                      <ChevronRight className="w-3.5 h-3.5 text-amber-300" />
                    ) : null}
                  </button>
                )}

                {/* 1B. Desfazer Movimento (antes de agir!) */}
                {!hideMove && canUndoMove && onUndoMove && !selectedUnit.hasActed && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuView('main');
                      onUndoMove();
                    }}
                    className="w-full px-2 py-1 rounded text-left text-[clamp(9px,1.6cqh,11px)] font-bold text-amber-200 hover:bg-[#2A2250] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Desfazer Mover</span>
                  </button>
                )}

                {/* 2. Agir (abre submenu Atacar / Magias) */}
                <button
                  type="button"
                  disabled={selectedUnit.hasActed}
                  onClick={() => {
                    onSelectMode('select');
                    setMenuView((v) => (v === 'act' || v === 'magic' ? 'main' : 'act'));
                  }}
                  className={`w-full px-2 py-1 rounded text-left text-[clamp(9.5px,1.7cqh,11.5px)] font-bold flex items-center justify-between transition-colors ${
                    selectedUnit.hasActed
                      ? 'text-slate-500 cursor-not-allowed'
                      : menuView === 'act' || menuView === 'magic'
                      ? 'bg-[#2C4496] text-amber-100 ring-1 ring-amber-300/80 cursor-pointer'
                      : 'text-slate-100 hover:bg-[#1E2E68] cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                    Agir
                  </span>
                  {selectedUnit.hasActed ? (
                    <Check className="w-3 h-3 text-emerald-400/80" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-amber-200/85" />
                  )}
                </button>

                {/* 3. Itens / Mochila (abre o inventário compartilhado com escolha de aliada) */}
                {!isTutorialBattle && (
                  <button
                    type="button"
                    disabled={selectedUnit.hasActed || usableItems.length === 0}
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('main');
                      onOpenInventory();
                    }}
                    className={`w-full px-2 py-1 rounded text-left text-[clamp(9px,1.6cqh,11px)] font-bold flex items-center justify-between gap-1 transition-colors ${
                      selectedUnit.hasActed || usableItems.length === 0
                        ? 'text-slate-500 cursor-not-allowed'
                        : 'text-slate-100 hover:bg-[#1E2E68] cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Backpack className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span className="truncate">Itens / Mochila</span>
                    </span>
                    {usableItems.length > 0 && !selectedUnit.hasActed && (
                      <span className="text-[clamp(8px,1.35cqh,9px)] font-mono-nums text-emerald-200/90 shrink-0">
                        {usableItems.reduce((sum, it) => sum + it.quantity, 0)}
                      </span>
                    )}
                  </button>
                )}

                {/* 4. Esperar (encerra turno da unidade) */}
                <button
                  type="button"
                  onClick={onWaitUnit}
                  className="w-full px-2 py-1 rounded text-left text-[clamp(9.5px,1.7cqh,11.5px)] font-bold text-slate-100 hover:bg-[#1E2E68] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  Esperar
                </button>
              </div>
            </div>

            {/* Janela 2A: Submenu de Ação (Atacar / Magias) */}
            {menuView === 'act' && !selectedUnit.hasActed && (
              <div className="w-[clamp(142px,16.5cqw,178px)] rounded-md bg-gradient-to-b from-[#131C4A]/96 to-[#090E29]/96 border-2 border-[#E5C97B]/85 shadow-[0_6px_22px_rgba(0,0,0,0.72),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-1 backdrop-blur-sm">
                <div className="px-1.5 pb-1 mb-0.5 border-b border-[#E5C97B]/35 flex items-center justify-between text-[clamp(8px,1.4cqh,9.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
                  <span>Agir</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('main');
                    }}
                    className="flex items-center text-[clamp(7.5px,1.3cqh,9px)] text-slate-300 hover:text-amber-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    Voltar
                  </button>
                </div>

                <div className="flex flex-col gap-[2px]">
                  <button
                    type="button"
                    onClick={() => onSelectMode('melee')}
                    className="w-full px-2 py-1.5 rounded text-left text-[clamp(9px,1.65cqh,11px)] font-bold flex items-center justify-between gap-1 transition-colors cursor-pointer text-slate-100 hover:bg-[#1E2E68]"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                      Atacar
                    </span>
                    <span className="text-[clamp(7.5px,1.3cqh,9px)] font-mono-nums text-rose-200/90 shrink-0">
                      0 MP
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('magic');
                    }}
                    className="w-full px-2 py-1.5 rounded text-left text-[clamp(9px,1.65cqh,11px)] font-bold text-slate-100 hover:bg-[#1E2E68] flex items-center justify-between gap-1 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      Magias
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-amber-200/85 shrink-0" />
                  </button>
                </div>
              </div>
            )}

            {/* Janela 2B: Submenu de Magias (as 4 skills mágicas da unidade) */}
            {menuView === 'magic' && !selectedUnit.hasActed && (
              <div className="w-[clamp(204px,24cqw,258px)] rounded-md bg-gradient-to-b from-[#131C4A]/96 to-[#090E29]/96 border-2 border-[#E5C97B]/85 shadow-[0_6px_22px_rgba(0,0,0,0.72),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-1 backdrop-blur-sm">
                <div className="px-1.5 pb-1 mb-0.5 border-b border-[#E5C97B]/35 flex items-center justify-between text-[clamp(8px,1.4cqh,9.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
                  <span>Magias</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('act');
                    }}
                    className="flex items-center text-[clamp(7.5px,1.3cqh,9px)] text-slate-300 hover:text-amber-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    Voltar
                  </button>
                </div>

                <div className="flex flex-col gap-[3px]">
                  {selectedUnit.skills.slice(0, 4).map((skill, idx) => {
                    const affordable = selectedUnit.mp >= skill.mpCost;
                    const isActive = false;
                    const isSupreme = idx === 3;

                    return (
                      <button
                        key={skill.id}
                        type="button"
                        disabled={!affordable}
                        onClick={() => onSelectMode('skill', skill)}
                        title={skill.description}
                        className={`w-full px-2 py-1 rounded border text-left transition-all flex items-center gap-1.5 ${
                          !affordable
                            ? isSupreme
                              ? 'bg-[#14122A]/85 border-amber-300/45 text-slate-500 cursor-not-allowed'
                              : 'bg-[#0C1026]/85 border-slate-700/50 text-slate-500 cursor-not-allowed'
                            : isSupreme
                            ? 'bg-[#1F1838]/95 hover:bg-[#2B2050] border-amber-300 text-amber-50 shadow-[0_0_10px_rgba(250,204,21,0.32)] cursor-pointer'
                            : 'bg-[#121B42]/92 hover:bg-[#1E2E68] border-purple-400/35 text-slate-100 cursor-pointer'
                        }`}
                      >
                        {renderSkillIcon(skill.iconKey, isActive)}
                        <div className="min-w-0 flex-1 leading-[1.15]">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[clamp(8.5px,1.6cqh,10.5px)] font-bold truncate">
                              {skill.name}
                            </span>
                            {isSupreme && (
                              <span className="text-[clamp(6.5px,1.15cqh,7.5px)] font-extrabold tracking-wider px-1 py-[1px] rounded shrink-0 leading-none bg-amber-400/25 text-amber-300 border border-amber-300/60">
                                SUPREMA
                              </span>
                            )}
                          </div>
                          <div className="text-[clamp(7.5px,1.3cqh,9px)] font-mono-nums truncate text-sky-200/90">
                            {skill.mpCost} MP · Alc{' '}
                            {skill.minRange <= 1
                              ? skill.maxRange
                              : `${skill.minRange}-${skill.maxRange}`}
                            {skill.aoeRadius
                              ? ` (${skill.aoeRadius * 2 + 1}x${skill.aoeRadius * 2 + 1})`
                              : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Itens agora abrem o InventoryModal compartilhado com seleção de aliada */}
          </div>
        </aside>
      )}
    </div>
  );
};
