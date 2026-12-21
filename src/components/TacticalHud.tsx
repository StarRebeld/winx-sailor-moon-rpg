import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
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
import { HudMedallionButton } from './HudMedallionButton';
import { UnitInspectCard } from './UnitInspectCard';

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
  inspectedUnit?: Unit | null;
  onCloseInspect?: () => void;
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
  inspectedUnit = null,
  onCloseInspect,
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

  const isInspecting = actionMode === 'inspect';
  const isTargeting = actionMode === 'melee' || actionMode === 'skill';

  const targetHint =
    actionMode === 'inspect'
      ? 'Inspecionar — toque em qualquer unidade no tabuleiro'
      : actionMode === 'move'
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
        <div className="pointer-events-none absolute top-[clamp(46px,8.5cqh,72px)] left-1/2 -translate-x-1/2 z-40 px-3 max-w-[96%]">
          <div className="rounded-xl bg-[#1A1335]/96 border-2 border-amber-300 px-4 py-2 shadow-[0_0_28px_rgba(250,204,21,0.65)] text-center">
            <div className="font-display text-[clamp(14px,2.5cqh,18px)] font-extrabold tracking-wide text-amber-300 leading-tight">
              LEVEL UP! · {formatLevelLabel(levelUpBanner.newLevel)}
            </div>
            <div className="mt-1 space-y-0.5">
              {levelUpBanner.entries.map((lv) => (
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
      {/* Barra compacta de seleção de alvo ou modo Inspecionar */}
      {((canControlSelected && isTargeting) || isInspecting) && targetHint && (
        <div className="pointer-events-auto absolute top-[clamp(8px,1.5cqh,14px)] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 rounded-lg bg-[#0A102B]/96 border-2 border-[#E5C97B]/90 px-3.5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.72)] text-[clamp(13px,2.1cqh,15px)] text-amber-100 font-bold backdrop-blur-sm whitespace-nowrap max-w-[92%]">
          <Sparkles className={`w-4 h-4 shrink-0 ${isInspecting ? 'text-cyan-300' : 'text-amber-300'}`} />
          <span className="truncate">{targetHint}</span>
          <button
            type="button"
            onClick={() => {
              setMenuView('main');
              onSelectMode('select');
            }}
            className="text-[clamp(12px,1.9cqh,13.5px)] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-[#E5C97B]/60 text-amber-50 font-bold cursor-pointer shrink-0 transition-colors"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Faixa compacta de Ordem dos Turnos (Timeline 6 turnos por SPD) no topo-centro */}
      {!isTargeting &&
        !isInspecting &&
        !hideTurnStrip &&
        turnOrderEntries.length > 0 &&
        onSelectUnitFromStrip &&
        onToggleEnemySpeed && (
          <div className="pointer-events-none flex absolute top-[clamp(6px,1.2cqh,10px)] left-1/2 -translate-x-1/2 z-20 justify-center">
            <TurnOrderStrip
              entries={turnOrderEntries}
              selectedUnitId={inspectedUnit?.id ?? selectedUnit?.id ?? null}
              enemySpeed={enemySpeed}
              onSelectUnit={onSelectUnitFromStrip}
              onToggleEnemySpeed={onToggleEnemySpeed}
            />
          </div>
        )}

      {/* Cartão compacto de Inspeção de Unidade */}
      {inspectedUnit && onCloseInspect && (
        <UnitInspectCard unit={inspectedUnit} onClose={onCloseInspect} />
      )}

      {/* Faixa Superior: Card da Unidade (Sup. Esq.) · Turno & Encerrar Turno (Sup. Dir.) */}
      <div className="w-full max-w-full box-border flex justify-between items-start gap-2 px-[clamp(8px,1.2cqw,14px)] py-[clamp(4px,1cqh,9px)]">
        <div className="pointer-events-auto min-w-0 w-[clamp(210px,28cqw,305px)] max-w-[46%] box-border">
          {selectedUnit ? (
            <div className="w-full max-h-[clamp(78px,19cqh,116px)] box-border rounded-xl bg-[#0B0F26]/92 border border-amber-300/50 px-[clamp(7px,0.9cqw,11px)] py-[clamp(5px,0.8cqh,8px)] shadow-xl flex items-center gap-[clamp(7px,0.8cqw,10px)] overflow-y-auto backdrop-blur-sm">
              <div className="w-[clamp(38px,8.5cqh,52px)] h-[clamp(38px,8.5cqh,52px)] rounded-lg overflow-hidden border border-amber-300/70 shrink-0 bg-[#121738]">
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
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-[clamp(13.5px,2.2cqh,15.5px)] font-bold uppercase text-amber-100 truncate">
                    {selectedUnit.name}
                  </span>
                  <span className="text-[clamp(11px,1.7cqh,12.5px)] font-bold text-amber-200/90 shrink-0">
                    {selectedUnit.faction === 'ally' ? 'ALIADA' : 'INIMIGA'}
                  </span>
                </div>

                <div className="mt-1 space-y-[3px]">
                  <div className="flex items-center gap-1.5 text-[clamp(12px,1.85cqh,13.5px)] font-mono-nums leading-none">
                    <span className="inline-flex items-center gap-[3px] text-emerald-300 shrink-0 font-bold">
                      <span className="relative inline-flex items-center justify-center w-3 h-3 shrink-0">
                        <Heart
                          aria-hidden="true"
                          className="animate-hud-hp-icon w-3 h-3 text-emerald-300 fill-emerald-400/80"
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
                    <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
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
                    <span className="text-slate-50 font-bold text-right shrink-0">
                      {selectedUnit.hp}/{selectedUnit.maxHp}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[clamp(12px,1.85cqh,13.5px)] font-mono-nums leading-none">
                    <span className="inline-flex items-center gap-[3px] text-sky-300 shrink-0 font-bold">
                      <span className="relative inline-flex items-center justify-center w-3 h-3 shrink-0">
                        <Sparkles
                          aria-hidden="true"
                          className="animate-hud-mp-icon w-3 h-3 text-sky-300"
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
                    <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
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
                    <span className="text-slate-50 font-bold text-right shrink-0">
                      {selectedUnit.mp}/{selectedUnit.maxMp}
                    </span>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between gap-1 text-[clamp(11.5px,1.75cqh,13px)] font-mono-nums leading-none">
                  <span className="text-sky-300 font-semibold whitespace-nowrap shrink-0">
                    +10 MP/t
                    {selectedUnit.barrierHp && selectedUnit.barrierHp > 0
                      ? ` · Escudo ${selectedUnit.barrierHp}`
                      : ''}
                  </span>
                  {eff && (
                    <span className="text-slate-200 hidden lg:inline whitespace-nowrap shrink-0">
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
                    <div className="mt-1 flex items-center gap-1.5 text-[clamp(11.5px,1.75cqh,13px)] font-mono-nums leading-none">
                      <span className="text-amber-300 font-bold shrink-0">
                        {formatLevelLabel(lvl)}
                      </span>
                      <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-amber-300 transition-all"
                          style={{ width: `${xpPct}%` }}
                        />
                      </div>
                      {!isMax && (
                        <span className="text-amber-100 shrink-0">
                          {xp}/{XP_PER_LEVEL}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0B0F26]/90 border border-purple-300/45 px-[clamp(9px,1.1cqw,13px)] py-[clamp(6px,1cqh,8px)] text-[clamp(13.5px,2.15cqh,15px)] font-bold text-slate-100 truncate shadow-lg">
              {phase === 'enemy'
                ? 'Turno Inimigo em andamento...'
                : 'Toque em uma aliada no mapa'}
            </div>
          )}

          {selectedUnit?.statusEffects && selectedUnit.statusEffects.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1 max-h-[12cqh] overflow-y-auto">
              {selectedUnit.statusEffects.map((st) => {
                const isBuff = st.kind === 'buff';
                return (
                  <div
                    key={st.id}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[clamp(11.5px,1.75cqh,13px)] font-bold shadow ${
                      st.id === 'cosmic_shield'
                        ? 'bg-[#2B220B]/94 border-amber-300/85 text-amber-200'
                        : st.id === 'frozen_slow'
                        ? 'bg-[#092335]/94 border-cyan-300/85 text-cyan-200'
                        : st.id === 'overcharged'
                        ? 'bg-[#1A2E05]/94 border-lime-300/85 text-lime-200'
                        : st.id === 'paralyzed'
                        ? 'bg-[#2F2105]/94 border-yellow-300/85 text-yellow-200'
                        : st.id === 'blind'
                        ? 'bg-[#31102D]/94 border-pink-300/85 text-pink-200'
                        : isBuff
                        ? 'bg-[#0B2A22]/94 border-emerald-300/85 text-emerald-200'
                        : 'bg-[#2D0D20]/94 border-rose-400/85 text-rose-200'
                    }`}
                  >
                    {st.id === 'cosmic_shield' ? (
                      <Shield className="w-3 h-3 text-amber-300 shrink-0" />
                    ) : st.id === 'frozen_slow' ? (
                      <Snowflake className="w-3 h-3 text-cyan-300 shrink-0" />
                    ) : st.id === 'overcharged' ? (
                      <Zap className="w-3 h-3 text-lime-300 shrink-0" />
                    ) : st.id === 'paralyzed' ? (
                      <Zap className="w-3 h-3 text-yellow-300 shrink-0" />
                    ) : st.id === 'blind' ? (
                      <EyeOff className="w-3 h-3 text-pink-300 shrink-0" />
                    ) : (
                      <ShieldOff className="w-3 h-3 text-rose-300 shrink-0" />
                    )}
                    <span className="truncate">{st.label}</span>
                    <span className="font-mono-nums opacity-90">
                      {st.turnsRemaining}t
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {hoveredTerrain && hoveredTerrain !== 'floor' && (
            <div className="mt-1 inline-block max-w-full truncate text-[clamp(12px,1.85cqh,13.5px)] font-semibold text-amber-200 bg-[#0B0F26]/90 px-2.5 py-0.5 rounded border border-amber-300/45 shadow">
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

        {/* Canto Superior Direito: Inspecionar (Lupa HD) + Moedas + Turno + Encerrar Turno + Áudio + Pausa */}
        <div className="pointer-events-auto flex items-center justify-end gap-[clamp(5px,0.65cqw,8px)] min-w-0 shrink-0 box-border">
          <HudMedallionButton
            id="inspect"
            label="Inspecionar"
            ariaLabel={isInspecting ? 'Desativar modo Inspecionar' : 'Inspecionar unidade no tabuleiro'}
            active={isInspecting}
            sizeClass="w-[clamp(34px,6.2cqh,46px)] h-[clamp(34px,6.2cqh,46px)]"
            onClick={() => {
              setMenuView('main');
              onSelectMode(isInspecting ? 'select' : 'inspect');
            }}
          />

          {!isTutorialBattle && (
            <div
              aria-label={`Saldo: ${coins} Moedas`}
              className="h-[clamp(28px,5.2cqh,38px)] px-[clamp(7px,0.9cqw,11px)] rounded-lg bg-[#0B0F26]/92 border border-amber-300/70 text-amber-200 font-mono-nums text-[clamp(13px,2.1cqh,15px)] font-extrabold flex items-center gap-1 shadow-lg whitespace-nowrap shrink-0"
            >
              <EconomyIcon
                id="coin"
                className="w-[clamp(15px,2.4cqh,18px)] h-[clamp(15px,2.4cqh,18px)]"
                alt="Moedas"
              />
              <span>{coins}</span>
            </div>
          )}

          <div
            className={`min-h-[clamp(28px,5.2cqh,38px)] flex items-center px-[clamp(8px,1cqw,12px)] py-[clamp(3px,0.6cqh,5px)] rounded-lg border text-[clamp(13px,2.1cqh,15px)] font-display font-bold tracking-wide shadow-lg whitespace-nowrap shrink-0 ${
              phase === 'enemy'
                ? 'bg-[#2A0E24]/92 border-rose-400/70 text-rose-200'
                : 'bg-[#0C1436]/92 border-amber-300/60 text-amber-100'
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
            className={`h-[clamp(28px,5.2cqh,38px)] px-[clamp(9px,1.1cqw,13px)] rounded-lg border text-[clamp(13px,2.1cqh,15px)] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              isPlayerTurn
                ? 'bg-purple-600/95 hover:bg-purple-500 border-amber-300/70 text-white shadow-[0_3px_14px_rgba(147,51,234,0.45)] cursor-pointer'
                : 'bg-slate-800/80 border-slate-700 text-slate-400 cursor-not-allowed'
            }`}
          >
            <SkipForward className="w-[clamp(13px,2.1cqh,16px)] h-[clamp(13px,2.1cqh,16px)] shrink-0" />
            <span className="hidden md:inline">Encerrar </span>
            <span>Turno</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="w-[clamp(28px,5.2cqh,38px)] h-[clamp(28px,5.2cqh,38px)] rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            {bgmEnabled ? (
              <Volume2 className="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-amber-300" />
            ) : (
              <VolumeX className="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pausar jogo"
            className="w-[clamp(28px,5.2cqh,38px)] h-[clamp(28px,5.2cqh,38px)] rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Pause className="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-amber-300" />
          </button>
        </div>
      </div>

      {/* Menu Clássico Final Fantasy Tactics (FFT) em 2 Etapas no Canto Inferior Esquerdo (oculto ao mirar alvo) */}
      {canControlSelected && !isTargeting && (
        <aside
          aria-label="Menu de Comandos Táticos"
          className="pointer-events-auto absolute left-[clamp(8px,1.2cqw,14px)] bottom-[clamp(6px,1.4cqh,12px)] flex flex-col items-start gap-1.5 max-w-[94%] max-h-[68cqh]"
        >
          {/* Aviso curto apenas para modo mover */}
          {actionMode === 'move' && targetHint && (
            <div className="flex items-center gap-2 rounded-lg bg-[#0B102B]/94 border border-sky-300/75 px-3 py-1.5 shadow-lg text-[clamp(13px,2.1cqh,14.5px)] text-sky-100 font-bold backdrop-blur-sm shrink-0">
              <span className="truncate">{targetHint}</span>
              <button
                type="button"
                onClick={() => onSelectMode('select')}
                className="text-[clamp(12.5px,1.95cqh,14px)] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-400/60 text-slate-100 cursor-pointer shrink-0"
              >
                Cancelar
              </button>
            </div>
          )}

          <div className="flex items-end gap-2 max-h-full min-h-0">
            {/* Janela 1: Menu Principal FFT */}
            <div className="w-[clamp(158px,18.5cqw,202px)] max-h-[58cqh] overflow-y-auto rounded-md bg-gradient-to-b from-[#111942]/96 to-[#090E29]/96 border-2 border-[#E5C97B]/88 shadow-[0_6px_22px_rgba(0,0,0,0.75),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-1.5 backdrop-blur-sm shrink-0">
              <div className="px-1.5 pb-1 mb-1 border-b border-[#E5C97B]/35 flex items-center justify-between text-[clamp(12px,1.9cqh,13.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
                <span>Comando</span>
                <span className="text-[clamp(11.5px,1.8cqh,13px)] text-sky-200 font-sans normal-case font-semibold">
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

              <div className="flex flex-col gap-[3px]">
                {/* 1. Mover (oculto durante o tutorial do Prólogo) */}
                {!hideMove && (
                  <button
                    type="button"
                    disabled={selectedUnit.hasMoved}
                    onClick={() => {
                      setMenuView('main');
                      onSelectMode('move');
                    }}
                    className={`w-full min-h-[30px] px-2.5 py-1.5 rounded text-left text-[clamp(13.5px,2.2cqh,15.5px)] font-bold flex items-center justify-between transition-colors ${
                      selectedUnit.hasMoved
                        ? 'text-slate-500 cursor-not-allowed'
                        : actionMode === 'move'
                        ? 'bg-[#2C4496] text-amber-100 ring-1 ring-amber-300/80 cursor-pointer'
                        : 'text-slate-50 hover:bg-[#1E2E68] cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Footprints className="w-4 h-4 text-sky-300 shrink-0" />
                      Mover
                    </span>
                    {selectedUnit.hasMoved ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400/80" />
                    ) : actionMode === 'move' ? (
                      <ChevronRight className="w-4 h-4 text-amber-300" />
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
                    className="w-full min-h-[30px] px-2.5 py-1.5 rounded text-left text-[clamp(13px,2.1cqh,14.5px)] font-bold text-amber-200 hover:bg-[#2A2250] flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Undo2 className="w-4 h-4 text-amber-300 shrink-0" />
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
                  className={`w-full min-h-[30px] px-2.5 py-1.5 rounded text-left text-[clamp(13.5px,2.2cqh,15.5px)] font-bold flex items-center justify-between transition-colors ${
                    selectedUnit.hasActed
                      ? 'text-slate-500 cursor-not-allowed'
                      : menuView === 'act' || menuView === 'magic'
                      ? 'bg-[#2C4496] text-amber-100 ring-1 ring-amber-300/80 cursor-pointer'
                      : 'text-slate-50 hover:bg-[#1E2E68] cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-rose-300 shrink-0" />
                    Agir
                  </span>
                  {selectedUnit.hasActed ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400/80" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-amber-200/85" />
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
                    className={`w-full min-h-[30px] px-2.5 py-1.5 rounded text-left text-[clamp(13px,2.1cqh,15px)] font-bold flex items-center justify-between gap-1 transition-colors ${
                      selectedUnit.hasActed || usableItems.length === 0
                        ? 'text-slate-500 cursor-not-allowed'
                        : 'text-slate-50 hover:bg-[#1E2E68] cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Backpack className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span className="truncate">Itens / Mochila</span>
                    </span>
                    {usableItems.length > 0 && !selectedUnit.hasActed && (
                      <span className="text-[clamp(12px,1.8cqh,13.5px)] font-mono-nums text-emerald-200 shrink-0">
                        {usableItems.reduce((sum, it) => sum + it.quantity, 0)}
                      </span>
                    )}
                  </button>
                )}

                {/* 4. Esperar (encerra turno da unidade) */}
                <button
                  type="button"
                  onClick={onWaitUnit}
                  className="w-full min-h-[30px] px-2.5 py-1.5 rounded text-left text-[clamp(13.5px,2.2cqh,15.5px)] font-bold text-slate-50 hover:bg-[#1E2E68] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                  Esperar
                </button>
              </div>
            </div>

            {/* Janela 2A: Submenu de Ação (Atacar / Magias) */}
            {menuView === 'act' && !selectedUnit.hasActed && (
              <div className="w-[clamp(172px,20cqw,222px)] max-h-[58cqh] overflow-y-auto rounded-md bg-gradient-to-b from-[#131C4A]/97 to-[#090E29]/97 border-2 border-[#E5C97B]/88 shadow-[0_6px_22px_rgba(0,0,0,0.75),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-1.5 backdrop-blur-sm shrink-0">
                <div className="px-1.5 pb-1 mb-1 border-b border-[#E5C97B]/35 flex items-center justify-between text-[clamp(12px,1.9cqh,13.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
                  <span>Agir</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('main');
                    }}
                    className="flex items-center text-[clamp(12px,1.85cqh,13.5px)] font-sans normal-case text-slate-200 hover:text-amber-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Voltar
                  </button>
                </div>

                <div className="flex flex-col gap-[3px]">
                  <button
                    type="button"
                    onClick={() => onSelectMode('melee')}
                    className="w-full min-h-[34px] px-2.5 py-2 rounded text-left text-[clamp(13.5px,2.2cqh,15.5px)] font-bold flex items-center justify-between gap-1.5 transition-colors cursor-pointer text-slate-50 hover:bg-[#1E2E68]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Swords className="w-4 h-4 text-rose-300 shrink-0" />
                      <span className="truncate">
                        {selectedUnit.basicAttackName ?? 'Atacar'}
                      </span>
                    </span>
                    <span className="text-[clamp(11.5px,1.8cqh,13.5px)] font-mono-nums text-rose-200 shrink-0">
                      {selectedUnit.basicAttackCritBonusPct
                        ? `+${selectedUnit.basicAttackCritBonusPct}% Crít`
                        : '0 MP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('magic');
                    }}
                    className="w-full min-h-[34px] px-2.5 py-2 rounded text-left text-[clamp(13.5px,2.2cqh,15.5px)] font-bold text-slate-50 hover:bg-[#1E2E68] flex items-center justify-between gap-1.5 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
                      Magias
                    </span>
                    <ChevronRight className="w-4 h-4 text-amber-200/85 shrink-0" />
                  </button>
                </div>
              </div>
            )}

            {/* Janela 2B: Submenu de Magias (as 4 skills mágicas com scroll interno) */}
            {menuView === 'magic' && !selectedUnit.hasActed && (
              <div className="w-[clamp(260px,34cqw,355px)] max-h-[clamp(180px,56cqh,315px)] overflow-y-auto rounded-md bg-gradient-to-b from-[#131C4A]/97 to-[#090E29]/97 border-2 border-[#E5C97B]/88 shadow-[0_6px_22px_rgba(0,0,0,0.75),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-1.5 backdrop-blur-sm">
                <div className="sticky top-0 z-10 bg-[#131C4A]/98 px-1.5 pb-1 mb-1 border-b border-[#E5C97B]/35 flex items-center justify-between text-[clamp(12px,1.9cqh,13.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
                  <span>Magias</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMode('select');
                      setMenuView('act');
                    }}
                    className="flex items-center text-[clamp(12px,1.85cqh,13.5px)] font-sans normal-case text-slate-200 hover:text-amber-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Voltar
                  </button>
                </div>

                <div className="flex flex-col gap-1">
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
                        className={`w-full px-2.5 py-2 rounded border text-left transition-all flex items-start gap-2 ${
                          !affordable
                            ? isSupreme
                              ? 'bg-[#14122A]/90 border-amber-300/45 text-slate-400 cursor-not-allowed'
                              : 'bg-[#0C1026]/90 border-slate-700/60 text-slate-400 cursor-not-allowed'
                            : isSupreme
                            ? 'bg-[#1F1838]/95 hover:bg-[#2B2050] border-amber-300 text-amber-50 shadow-[0_0_10px_rgba(250,204,21,0.32)] cursor-pointer'
                            : 'bg-[#121B42]/94 hover:bg-[#1E2E68] border-purple-400/45 text-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="pt-0.5 shrink-0">
                          {renderSkillIcon(skill.iconKey, isActive)}
                        </div>
                        <div className="min-w-0 flex-1 leading-[1.22]">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[clamp(13.5px,2.2cqh,15.5px)] font-bold truncate">
                              {skill.name}
                            </span>
                            {isSupreme && (
                              <span className="text-[clamp(10.5px,1.6cqh,12px)] font-extrabold tracking-wide px-1.5 py-[1px] rounded shrink-0 leading-none bg-amber-400/25 text-amber-300 border border-amber-300/65">
                                SUPREMA
                              </span>
                            )}
                          </div>
                          <div className="text-[clamp(12px,1.85cqh,13.5px)] font-mono-nums font-semibold text-sky-200 mt-0.5">
                            {skill.mpCost} MP · Alc{' '}
                            {skill.minRange <= 1
                              ? skill.maxRange
                              : `${skill.minRange}-${skill.maxRange}`}
                            {skill.aoeRadius
                              ? ` (${skill.aoeRadius * 2 + 1}x${skill.aoeRadius * 2 + 1})`
                              : ''}
                          </div>
                          {skill.description && (
                            <div className="text-[clamp(12px,1.8cqh,13.5px)] text-slate-200/90 mt-0.5 line-clamp-2">
                              {skill.description}
                            </div>
                          )}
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
