import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Check,
  CheckCircle2,
  EyeOff,
  FastForward,
  Flame,
  Heart,
  Lock,
  Moon,
  Pause,
  Search,
  Sprout,
  Shield,
  ShieldAlert,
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
  formatLevelLabel,
  formatLevelUpGains,
  templateToHeroId,
} from '../game/progression';
import { formatSkillRangeHint } from '../game/tacticalCombat';
import {
  isUnitRooted,
  isUnitSilenced,
  isUnitStunnedOrFrozen,
} from '../game/statusExecution';
import { AnimatedStatBar } from './AnimatedStatBar';
import { EconomyIcon } from './EconomyIcon';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PortraitAvatar } from './PortraitAvatar';
import { UnitInspectCard } from './UnitInspectCard';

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
  showDangerZone?: boolean;
  onToggleDangerZone?: () => void;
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
  phase,
  selectedUnit,
  actionMode,
  activeSkillId,
  inventory,
  coins,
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
  turnOrderEntries,
  enemySpeed = 1,
  onSelectUnitFromStrip,
  onToggleEnemySpeed,
  hideTurnStrip = false,
  heroProgress,
  levelUpBanner = null,
  isTutorialBattle = false,
  inspectedUnit = null,
  onCloseInspect,
  showDangerZone = false,
  onToggleDangerZone,
}) => {
  const [hpFlash, setHpFlash] = useState<'none' | 'loss' | 'gain'>('none');
  const [mpFlash, setMpFlash] = useState<'none' | 'loss' | 'gain'>('none');
  const hpFlashTimerRef = useRef<number | null>(null);
  const hpFlashRafRef = useRef<number | null>(null);
  const mpFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hpFlashTimerRef.current !== null) window.clearTimeout(hpFlashTimerRef.current);
      if (hpFlashRafRef.current !== null) window.cancelAnimationFrame(hpFlashRafRef.current);
      if (mpFlashTimerRef.current !== null) window.clearTimeout(mpFlashTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (hpFlashTimerRef.current !== null) window.clearTimeout(hpFlashTimerRef.current);
    if (hpFlashRafRef.current !== null) window.cancelAnimationFrame(hpFlashRafRef.current);
    if (mpFlashTimerRef.current !== null) window.clearTimeout(mpFlashTimerRef.current);
    setHpFlash('none');
    setMpFlash('none');
  }, [selectedUnit?.id]);

  const handleHpDelta = useCallback((delta: number) => {
    if (hpFlashTimerRef.current !== null) window.clearTimeout(hpFlashTimerRef.current);
    if (hpFlashRafRef.current !== null) window.cancelAnimationFrame(hpFlashRafRef.current);
    const nextFlash = delta < 0 ? 'loss' : 'gain';
    setHpFlash('none');
    hpFlashRafRef.current = window.requestAnimationFrame(() => {
      setHpFlash(nextFlash);
      hpFlashRafRef.current = null;
    });
    hpFlashTimerRef.current = window.setTimeout(() => {
      setHpFlash('none');
      hpFlashTimerRef.current = null;
    }, 560);
  }, []);

  const handleMpDelta = useCallback((delta: number) => {
    if (mpFlashTimerRef.current !== null) window.clearTimeout(mpFlashTimerRef.current);
    setMpFlash(delta < 0 ? 'loss' : 'gain');
    mpFlashTimerRef.current = window.setTimeout(() => {
      setMpFlash('none');
      mpFlashTimerRef.current = null;
    }, 520);
  }, []);

  const isPlayerTurn = phase === 'player';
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

  // Unified tactical keyboard shortcuts: Tab (cycle ready ally), E (end turn), 1-4 (move/attack/skills)
  useEffect(() => {
    if (!isPlayerTurn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'tab' && onSelectUnitFromStrip && turnOrderEntries && turnOrderEntries.length > 0) {
        const readyIds = Array.from(
          new Set(
            turnOrderEntries
              .filter((entry) => entry.faction === 'ally' && !entry.acted && !entry.stunned)
              .map((entry) => entry.unitId)
          )
        );
        if (readyIds.length > 0) {
          e.preventDefault();
          const curIdx = selectedUnit ? readyIds.indexOf(selectedUnit.id) : -1;
          const nextId = readyIds[(curIdx + 1) % readyIds.length];
          onSelectUnitFromStrip(nextId);
        }
        return;
      }

      if (key === 'e') {
        e.preventDefault();
        onEndTurn();
        return;
      }

      if (!selectedUnit || selectedUnit.faction !== 'ally') return;

      if (key === '1' && !hideMove && !selectedUnit.hasMoved && !isUnitRooted(selectedUnit) && !isUnitStunnedOrFrozen(selectedUnit)) {
        e.preventDefault();
        onSelectMode('select');
        return;
      }
      if (key === '2' && !selectedUnit.hasActed && !isUnitStunnedOrFrozen(selectedUnit)) {
        e.preventDefault();
        onSelectMode('melee');
        return;
      }
      if ((key === '3' || key === '4' || key === '5' || key === '6') && !selectedUnit.hasActed && !isUnitStunnedOrFrozen(selectedUnit)) {
        const skillIdx = Number(key) - 3;
        const skill = selectedUnit.skills[skillIdx];
        const locked =
          skill && typeof skill.unlockLevel === 'number' && (selectedUnit.level ?? 99) < skill.unlockLevel;
        const silenced = skill && skill.mpCost > 0 && isUnitSilenced(selectedUnit);
        if (skill && !locked && !silenced && selectedUnit.mp >= skill.mpCost) {
          e.preventDefault();
          onSelectMode('skill', skill);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hideMove,
    isPlayerTurn,
    onEndTurn,
    onSelectMode,
    onSelectUnitFromStrip,
    selectedUnit,
    turnOrderEntries,
  ]);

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

  const targetRangeMeta =
    activeSkill
      ? `${activeSkill.mpCost} MP · ${formatSkillRangeHint(activeSkill)}`
      : actionMode === 'melee'
      ? '0 MP · Alc 1'
      : null;

  return (
    <div className="absolute inset-0 z-20 w-full max-w-full box-border overflow-hidden pointer-events-none @container">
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
        <div className="pointer-events-auto absolute top-[clamp(48px,14.2cqh,60px)] @[860px]:top-[clamp(8px,1.5cqh,14px)] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-xl bg-[#080D26]/95 border-2 border-[#E5C97B]/95 px-[clamp(10px,1.2cqw,16px)] py-[clamp(4px,0.75cqh,7px)] shadow-[0_8px_28px_rgba(0,0,0,0.76)] text-[clamp(11px,1.95cqh,15px)] text-amber-50 font-bold backdrop-blur-sm whitespace-nowrap max-w-[94%]">
          <Sparkles className={`w-3.5 h-3.5 @[860px]:w-4 @[860px]:h-4 shrink-0 ${isInspecting ? 'text-cyan-300' : 'text-amber-300'}`} />
          <span className="truncate">{targetHint}</span>
          {targetRangeMeta && (
            <span className="hidden @[520px]:inline font-mono-nums text-[clamp(10px,1.65cqh,12.5px)] px-2 py-0.5 rounded-md bg-[#162254] border border-sky-300/45 text-sky-200 shrink-0">
              {targetRangeMeta}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              onSelectMode('select');
            }}
            className="min-h-[32px] text-[clamp(10.5px,1.8cqh,13.5px)] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-95 border border-[#E5C97B]/70 text-amber-50 font-bold cursor-pointer shrink-0 transition-all"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Faixa discreta e fina no topo central + Barra de Ordem de Turnos (SPD) */}
      {/* Aviso breve e discreto de transição de fase no topo central (sem fila de retratos) */}
      {!isTargeting && !isInspecting && (
        <div className="pointer-events-none flex flex-col items-center absolute top-[clamp(44px,13.8cqh,54px)] @[860px]:top-[clamp(6px,1.2cqh,10px)] left-1/2 -translate-x-1/2 z-20">
          <div
            aria-live="polite"
            className={`px-[clamp(9px,1.1cqw,14px)] py-[clamp(2px,0.45cqh,4px)] rounded-full border backdrop-blur-sm shadow-md font-display text-[clamp(9.5px,1.6cqh,12.5px)] font-bold uppercase tracking-[0.12em] @[860px]:tracking-[0.18em] leading-none whitespace-nowrap transition-colors ${
              phase === 'enemy'
                ? 'bg-[rgba(42,14,36,0.78)] border-rose-400/60 text-rose-200'
                : 'bg-[rgba(11,15,38,0.78)] border-[#E5C97B]/65 text-amber-100'
            }`}
          >
            {phase === 'enemy' ? 'TURNO DOS INIMIGOS' : 'TURNO DAS ALIADAS'}
          </div>
        </div>
      )}

      {/* Cartão compacto de Inspeção de Unidade */}
      {inspectedUnit && onCloseInspect && (
        <UnitInspectCard unit={inspectedUnit} onClose={onCloseInspect} />
      )}

      {/* Faixa Superior: Cartão Minimalista da Unidade (Sup. Esq.) · Controles Compactos (Sup. Dir.) */}
      <div className="w-full max-w-full box-border flex justify-between items-start gap-[clamp(4px,0.8cqw,8px)] px-[clamp(6px,1cqw,14px)] py-[clamp(4px,0.9cqh,9px)]">
        <div className="pointer-events-auto min-w-0 w-[clamp(142px,23.5cqw,258px)] max-w-[46%] box-border">
          {selectedUnit ? (
            <div
              className={`w-full box-border rounded-xl bg-[rgba(8,12,32,0.88)] border border-[#E5C97B]/75 px-[clamp(6px,0.85cqw,11px)] py-[clamp(5px,0.8cqh,9px)] shadow-[0_8px_24px_rgba(0,0,0,0.6)] flex items-center gap-[clamp(6px,0.8cqw,10px)] backdrop-blur-sm ${
                hpFlash === 'loss' ? 'animate-card-hit-flash border-rose-400/80' : ''
              }`}
            >
              <div
                className={`w-[clamp(36px,6.6cqh,50px)] h-[clamp(36px,6.6cqh,50px)] rounded-lg overflow-hidden border shrink-0 bg-[#121738] ${
                  selectedUnit.faction === 'ally'
                    ? 'border-[#E5C97B]/90'
                    : 'border-purple-400/90'
                }`}
              >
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

              <div className="flex-1 min-w-0 flex flex-col justify-center gap-[clamp(3.5px,0.65cqh,6px)]">
                {/* Linha 1: Nome em branco nítido + nível discreto à direita */}
                <div className="flex items-baseline justify-between gap-1.5 min-w-0 leading-none">
                  <span className="font-sans text-[clamp(11px,1.95cqh,14px)] font-bold text-white truncate">
                    {selectedUnit.name}
                  </span>
                  {(() => {
                    if (isTutorialBattle || selectedUnit.faction !== 'ally') return null;
                    const heroId = templateToHeroId(selectedUnit.templateId);
                    if (!heroId) return null;
                    const entry = heroProgress?.[heroId];
                    const lvl = entry?.level ?? selectedUnit.level ?? 1;
                    return (
                      <span className="font-mono-nums text-[clamp(10px,1.65cqh,12px)] font-bold text-amber-200 shrink-0">
                        {formatLevelLabel(lvl)}
                      </span>
                    );
                  })()}
                </div>

                {/* Linha 2: Barra de HP (gradiente esmeralda) + valores alinhados à direita */}
                <div className="flex items-center gap-[clamp(4px,0.6cqw,8px)] leading-none">
                  <AnimatedStatBar
                    unitKey={selectedUnit.id}
                    kind="hp"
                    value={selectedUnit.hp}
                    max={selectedUnit.maxHp}
                    heightClass="h-[clamp(7px,1.3cqh,9px)]"
                    onDelta={handleHpDelta}
                  />
                  <span
                    className={`font-mono-nums text-[clamp(10.5px,1.75cqh,12.5px)] font-bold tabular-nums shrink-0 min-w-[clamp(42px,4.6cqw,52px)] text-right transition-colors duration-200 ${
                      hpFlash === 'loss'
                        ? 'text-rose-300'
                        : hpFlash === 'gain'
                        ? 'text-emerald-200'
                        : 'text-white'
                    }`}
                  >
                    {selectedUnit.hp}/{selectedUnit.maxHp}
                  </span>
                </div>

                {/* Linha 3: Barra de MP (gradiente azul-safira) + valores alinhados à direita */}
                <div className="flex items-center gap-[clamp(4px,0.6cqw,8px)] leading-none">
                  <AnimatedStatBar
                    unitKey={selectedUnit.id}
                    kind="mp"
                    value={selectedUnit.mp}
                    max={selectedUnit.maxMp}
                    heightClass="h-[clamp(7px,1.3cqh,9px)]"
                    onDelta={handleMpDelta}
                  />
                  <span
                    className={`font-mono-nums text-[clamp(10.5px,1.75cqh,12.5px)] font-bold tabular-nums shrink-0 min-w-[clamp(42px,4.6cqw,52px)] text-right transition-colors duration-200 ${
                      mpFlash === 'gain'
                        ? 'text-cyan-200'
                        : mpFlash === 'loss'
                        ? 'text-sky-300'
                        : 'text-sky-100'
                    }`}
                  >
                    {selectedUnit.mp}/{selectedUnit.maxMp}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[rgba(11,15,38,0.78)] border border-[#E5C97B]/45 px-2.5 py-1.5 text-[clamp(10.5px,1.8cqh,12.5px)] font-medium text-slate-100 truncate shadow-lg backdrop-blur-sm">
              {phase === 'enemy' ? 'Aguardando ação inimiga...' : 'Selecione uma aliada'}
            </div>
          )}

          {/* Apenas ícones compactos de status ativos abaixo do cartão */}
          {selectedUnit?.statusEffects && selectedUnit.statusEffects.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              {selectedUnit.statusEffects.map((st) => {
                const isBuff = st.kind === 'buff';
                return (
                  <div
                    key={st.id}
                    title={`${st.label} (${st.turnsRemaining}t)`}
                    aria-label={`${st.label}: ${st.turnsRemaining} ${st.turnsRemaining === 1 ? 'turno' : 'turnos'}`}
                    className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10.5px] font-mono-nums font-bold shadow backdrop-blur-sm ${
                      st.id === 'burn'
                        ? 'bg-[rgba(69,18,11,0.88)] border-orange-400/80 text-orange-200'
                        : st.id === 'poison'
                        ? 'bg-[rgba(26,46,5,0.88)] border-lime-400/80 text-lime-200'
                        : st.id === 'mp_drain'
                        ? 'bg-[rgba(59,7,100,0.88)] border-purple-400/80 text-purple-200'
                        : st.id === 'magic_silence' || st.id === 'silenced'
                        ? 'bg-[rgba(46,16,66,0.88)] border-purple-400/80 text-purple-200'
                        : st.id === 'seal_mag'
                        ? 'bg-[rgba(59,21,56,0.88)] border-pink-400/80 text-pink-200'
                        : st.id === 'crystal_prison'
                        ? 'bg-[rgba(30,27,75,0.9)] border-purple-300/85 text-purple-100'
                        : st.id === 'love_chain'
                        ? 'bg-[rgba(63,45,6,0.9)] border-amber-300/85 text-amber-100'
                        : st.id === 'root' || st.id === 'rooted' || st.id === 'snared'
                        ? 'bg-[rgba(11,46,28,0.88)] border-emerald-400/80 text-emerald-200'
                        : st.id === 'cosmic_shield'
                        ? 'bg-[rgba(43,34,11,0.86)] border-amber-300/75 text-amber-200'
                        : st.id === 'frozen_slow' || st.id === 'freeze' || st.id === 'frozen'
                        ? 'bg-[rgba(9,35,53,0.86)] border-cyan-300/75 text-cyan-200'
                        : st.id === 'overcharged'
                        ? 'bg-[rgba(26,46,5,0.86)] border-lime-300/75 text-lime-200'
                        : st.id === 'paralyzed' || st.id === 'stunned'
                        ? 'bg-[rgba(47,33,5,0.86)] border-yellow-300/75 text-yellow-200'
                        : st.id === 'blind' || st.id === 'blinded'
                        ? 'bg-[rgba(49,16,45,0.86)] border-pink-300/75 text-pink-200'
                        : isBuff
                        ? 'bg-[rgba(11,42,34,0.86)] border-emerald-300/75 text-emerald-200'
                        : 'bg-[rgba(45,13,32,0.86)] border-rose-400/75 text-rose-200'
                    }`}
                  >
                    {st.id === 'burn' ? (
                      <Flame className="w-3 h-3 text-orange-300 shrink-0" />
                    ) : st.id === 'magic_silence' || st.id === 'silenced' ? (
                      <VolumeX className="w-3 h-3 text-purple-300 shrink-0" />
                    ) : st.id === 'seal_mag' ? (
                      <Lock className="w-3 h-3 text-pink-300 shrink-0" />
                    ) : st.id === 'root' || st.id === 'rooted' || st.id === 'snared' ? (
                      <Sprout className="w-3 h-3 text-emerald-300 shrink-0" />
                    ) : st.id === 'crystal_prison' || st.id === 'love_chain' ? (
                      <Lock className="w-3 h-3 text-purple-200 shrink-0" />
                    ) : st.id === 'cosmic_shield' ? (
                      <Shield className="w-3 h-3 text-amber-300 shrink-0" />
                    ) : st.id === 'frozen_slow' || st.id === 'freeze' || st.id === 'frozen' ? (
                      <Snowflake className="w-3 h-3 text-cyan-300 shrink-0" />
                    ) : st.id === 'overcharged' ? (
                      <Zap className="w-3 h-3 text-lime-300 shrink-0" />
                    ) : st.id === 'paralyzed' || st.id === 'stunned' ? (
                      <Zap className="w-3 h-3 text-yellow-300 shrink-0" />
                    ) : st.id === 'blind' || st.id === 'blinded' ? (
                      <EyeOff className="w-3 h-3 text-pink-300 shrink-0" />
                    ) : (
                      <ShieldOff className="w-3 h-3 text-rose-300 shrink-0" />
                    )}
                    <span className="leading-none">{st.turnsRemaining}t</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Canto Superior Direito: Inspecionar (Lupa compacta) + Moedas + [Desktop: Zona de Perigo + 1×/2×] + Encerrar Turno + Áudio + Tela Cheia + Pausa */}
        <div className="pointer-events-auto flex items-center justify-end gap-[clamp(4px,0.6cqw,7px)] min-w-0 shrink-0 box-border">
          <button
            type="button"
            onClick={() => {
              onSelectMode(isInspecting ? 'select' : 'inspect');
            }}
            aria-pressed={isInspecting}
            aria-label={isInspecting ? 'Desativar modo Inspecionar' : 'Inspecionar unidade'}
            title={isInspecting ? 'Modo Inspecionar ativo — toque para sair' : 'Inspecionar unidade'}
            className={`h-[clamp(30px,5.8cqh,38px)] w-[clamp(30px,5.8cqh,38px)] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-all backdrop-blur-sm ${
              isInspecting
                ? 'bg-cyan-500/90 border-cyan-200 text-[#071326] shadow-[0_0_12px_rgba(34,211,238,0.55)]'
                : 'bg-[rgba(11,15,38,0.78)] hover:bg-[#1E2A64] border-[#E5C97B]/55 text-cyan-200'
            }`}
          >
            <Search className="w-[clamp(13.5px,2.25cqh,16.5px)] h-[clamp(13.5px,2.25cqh,16.5px)] shrink-0" />
          </button>

          {!isTutorialBattle && (
            <div
              aria-label={`Saldo: ${coins} Moedas`}
              className="h-[clamp(30px,5.8cqh,38px)] px-[clamp(6px,0.85cqw,11px)] rounded-lg bg-[rgba(11,15,38,0.78)] backdrop-blur-sm border border-[#E5C97B]/65 text-amber-200 font-mono-nums text-[clamp(11px,2cqh,15px)] font-extrabold flex items-center gap-[clamp(2.5px,0.4cqw,4px)] shadow-lg whitespace-nowrap shrink-0"
            >
              <EconomyIcon
                id="coin"
                className="w-[clamp(14px,2.3cqh,18px)] h-[clamp(14px,2.3cqh,18px)]"
                alt="Moedas"
              />
              <span>{coins}</span>
            </div>
          )}

          {onToggleDangerZone && (
            <button
              type="button"
              onClick={onToggleDangerZone}
              aria-pressed={showDangerZone}
              aria-label={
                showDangerZone
                  ? 'Ocultar Zona de Perigo inimiga'
                  : 'Mostrar Zona de Perigo inimiga'
              }
              title={
                showDangerZone
                  ? 'Zona de Perigo ativa — toque para ocultar'
                  : 'Mostrar alcance combinado dos inimigos'
              }
              className={`flex h-[clamp(30px,5.8cqh,38px)] w-[clamp(30px,5.8cqh,38px)] rounded-lg border items-center justify-center shrink-0 cursor-pointer transition-all backdrop-blur-sm ${
                showDangerZone
                  ? 'bg-rose-600/90 border-rose-200 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'bg-[rgba(11,15,38,0.82)] hover:bg-[#1E2A64] border-[#E5C97B]/55 text-rose-200/90'
              }`}
            >
              <ShieldAlert className="w-[clamp(13.5px,2.25cqh,16.5px)] h-[clamp(13.5px,2.25cqh,16.5px)] shrink-0" />
            </button>
          )}

          {onToggleEnemySpeed && (
            <button
              type="button"
              onClick={onToggleEnemySpeed}
              aria-label={`Velocidade do turno inimigo: ${enemySpeed}x`}
              title={enemySpeed === 2 ? 'Turno inimigo rápido (2×)' : 'Turno inimigo normal (1×)'}
              className={`flex h-[clamp(30px,5.8cqh,38px)] px-[clamp(6px,0.75cqw,9px)] rounded-lg border font-mono-nums text-[clamp(11px,1.8cqh,13.5px)] font-extrabold items-center gap-0.5 shrink-0 cursor-pointer transition-colors backdrop-blur-sm ${
                enemySpeed === 2
                  ? 'bg-amber-400/95 border-amber-200 text-[#090B1A]'
                  : 'bg-[rgba(11,15,38,0.82)] hover:bg-[#1E2A64] border-[#E5C97B]/55 text-amber-100'
              }`}
            >
              <FastForward className="w-[clamp(10.5px,1.75cqh,12px)] h-[clamp(10.5px,1.75cqh,12px)] shrink-0" />
              <span>{enemySpeed}×</span>
            </button>
          )}

          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={onEndTurn}
            aria-label="Encerrar Turno"
            title="Encerrar Turno (E)"
            className={`mx-[clamp(1px,0.4cqw,6px)] h-[clamp(30px,5.8cqh,38px)] px-[clamp(7px,1.05cqw,14px)] rounded-lg border text-[clamp(10.5px,1.9cqh,15px)] font-bold flex items-center gap-[clamp(3px,0.5cqw,6px)] whitespace-nowrap shrink-0 transition-all ${
              isPlayerTurn
                ? 'bg-purple-600/95 hover:bg-purple-500 active:scale-95 border-amber-300/75 text-white shadow-[0_3px_14px_rgba(147,51,234,0.45)] cursor-pointer'
                : 'bg-slate-800/80 border-slate-700 text-slate-400 cursor-not-allowed'
            }`}
          >
            <SkipForward className="w-[clamp(12px,2cqh,16px)] h-[clamp(12px,2cqh,16px)] shrink-0" />
            <span className="hidden @[620px]:inline">Encerrar Turno</span>
            <span className="@[620px]:hidden">Fim</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="w-[clamp(30px,5.8cqh,38px)] h-[clamp(30px,5.8cqh,38px)] rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            {bgmEnabled ? (
              <Volume2 className="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-amber-300" />
            ) : (
              <VolumeX className="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-slate-400" />
            )}
          </button>

          <FullscreenToggleButton
            className="w-[clamp(30px,5.8cqh,38px)] h-[clamp(30px,5.8cqh,38px)] rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            iconClassName="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-amber-300 shrink-0"
          />

          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pausar jogo"
            className="w-[clamp(30px,5.8cqh,38px)] h-[clamp(30px,5.8cqh,38px)] rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Pause className="w-[clamp(14px,2.3cqh,17px)] h-[clamp(14px,2.3cqh,17px)] text-amber-300" />
          </button>
        </div>
      </div>

      {/* Painel Compacto Direto de Ações (estilo Fire Emblem — casas azuis de movimento sempre visíveis enquanto !hasMoved) */}
      {canControlSelected && !isTargeting && !isInspecting && (
        <aside
          aria-label="Menu de Comandos Táticos"
          className="pointer-events-auto absolute left-[clamp(8px,1.2cqw,14px)] bottom-[clamp(6px,1.4cqh,12px)] flex flex-col items-start gap-1 max-w-[94%] max-h-[66cqh]"
        >
          <div className="w-[clamp(210px,24.5cqw,268px)] max-h-[62cqh] overflow-y-auto rounded-lg bg-gradient-to-b from-[#111942]/94 to-[#090E29]/94 border-2 border-[#E5C97B]/85 shadow-[0_8px_24px_rgba(0,0,0,0.75),inset_0_0_0_1px_rgba(255,255,255,0.14)] p-1.5 backdrop-blur-sm">
            <div className="px-1.5 pb-1 mb-1 border-b border-[#E5C97B]/35 flex items-center justify-between gap-1 text-[clamp(11px,1.75cqh,12.5px)] font-display font-bold uppercase tracking-wider text-amber-200">
              <span>Ações</span>
              <span className="text-[clamp(10px,1.55cqh,11.5px)] font-sans normal-case font-semibold text-sky-200 truncate">
                {(() => {
                  const rooted = isUnitRooted(selectedUnit);
                  const stunned = isUnitStunnedOrFrozen(selectedUnit);
                  if (stunned) return 'Atordoada';
                  if (!hideMove && !selectedUnit.hasMoved) {
                    return rooted ? 'Presa (MOV 0)' : 'Azul: mover';
                  }
                  return selectedUnit.hasActed ? 'Feito' : 'Escolha ação';
                })()}
              </span>
            </div>

            <div className="flex flex-col gap-[3px]">
              {/* Ataque Básico (0 MP) */}
              {(() => {
                const stunned = isUnitStunnedOrFrozen(selectedUnit);
                const disabled = selectedUnit.hasActed || stunned;
                return (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectMode('melee')}
                    className={`w-full min-h-[30px] px-2 py-1 rounded border text-left text-[clamp(12px,1.9cqh,13.5px)] font-bold flex items-center justify-between gap-1.5 transition-colors ${
                      disabled
                        ? 'bg-[#0C1026]/70 border-slate-700/50 text-slate-500 cursor-not-allowed'
                        : 'bg-[#172152]/92 hover:bg-[#233276] border-rose-300/45 text-slate-50 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                      <span className="truncate">
                        {selectedUnit.basicAttackName ?? 'Atacar'}
                      </span>
                    </span>
                    <span className="text-[clamp(10.5px,1.6cqh,12px)] font-mono-nums text-rose-200 shrink-0">
                      {selectedUnit.basicAttackCritBonusPct
                        ? `+${selectedUnit.basicAttackCritBonusPct}%`
                        : '0 MP'}
                    </span>
                  </button>
                );
              })()}

              {/* 4 Skills Mágicas diretas */}
              {selectedUnit.skills.slice(0, 4).map((skill, idx) => {
                const unitLevel = selectedUnit.level ?? 99;
                const locked =
                  typeof skill.unlockLevel === 'number' && unitLevel < skill.unlockLevel;
                const silenced = skill.mpCost > 0 && isUnitSilenced(selectedUnit);
                const stunned = isUnitStunnedOrFrozen(selectedUnit);
                const affordable =
                  !selectedUnit.hasActed &&
                  selectedUnit.mp >= skill.mpCost &&
                  !locked &&
                  !silenced &&
                  !stunned;
                const isSupreme = idx === 3;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() => onSelectMode('skill', skill)}
                    title={
                      stunned
                        ? 'Bloqueada por Atordoamento / Congelamento'
                        : locked
                        ? `Desbloqueia no Nv. ${skill.unlockLevel}`
                        : silenced
                        ? 'Bloqueada por Silêncio / Selamento Mágico'
                        : `${skill.name} (${skill.mpCost} MP · ${formatSkillRangeHint(skill)}) — ${skill.description ?? ''}`
                    }
                    className={`w-full min-h-[29px] px-2 py-1 rounded border text-left transition-colors flex items-center justify-between gap-1.5 ${
                      !affordable
                        ? isSupreme
                          ? 'bg-[#14122A]/82 border-amber-300/25 text-slate-500 cursor-not-allowed opacity-75'
                          : 'bg-[#0C1026]/82 border-slate-700/50 text-slate-500 cursor-not-allowed opacity-75'
                        : isSupreme
                        ? 'bg-[#21183D]/95 hover:bg-[#2F2258] border-amber-300/90 text-amber-50 shadow-[0_0_8px_rgba(250,204,21,0.25)] cursor-pointer'
                        : 'bg-[#121B42]/92 hover:bg-[#1E2E68] border-purple-400/40 text-slate-50 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {renderSkillIcon(skill.iconKey, false)}
                      <span className="text-[clamp(11.5px,1.85cqh,13px)] font-bold truncate">
                        {skill.name}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0 font-mono-nums text-[clamp(10px,1.55cqh,11.5px)]">
                      {locked ? (
                        <span className="text-amber-200/80">Nv.{skill.unlockLevel}</span>
                      ) : silenced ? (
                        <Lock className="w-3 h-3 text-purple-300" />
                      ) : (
                        <span className={isSupreme ? 'text-amber-200 font-bold' : 'text-sky-200'}>
                          {skill.mpCost}MP
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}

              {/* Linha compacta inferior: Item + Esperar (+ Undo Move se acabou de andar) */}
              <div className="pt-1 mt-0.5 border-t border-[#E5C97B]/25 flex items-center gap-1">
                {!isTutorialBattle && (
                  <button
                    type="button"
                    disabled={selectedUnit.hasActed || usableItems.length === 0}
                    onClick={() => {
                      onSelectMode('select');
                      onOpenInventory();
                    }}
                    className={`flex-1 min-h-[29px] px-2 py-1 rounded border text-[clamp(11.5px,1.8cqh,12.5px)] font-bold flex items-center justify-center gap-1 transition-colors ${
                      selectedUnit.hasActed || usableItems.length === 0
                        ? 'bg-[#0C1026]/70 border-slate-700/50 text-slate-500 cursor-not-allowed'
                        : 'bg-[#0E2B2A]/90 hover:bg-[#14403E] border-emerald-300/50 text-emerald-100 cursor-pointer'
                    }`}
                  >
                    <Backpack className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>Item</span>
                    {usableItems.length > 0 && !selectedUnit.hasActed && (
                      <span className="font-mono-nums text-[10px] text-emerald-200">
                        {usableItems.reduce((sum, it) => sum + it.quantity, 0)}
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onWaitUnit}
                  className="flex-1 min-h-[29px] px-2 py-1 rounded border border-amber-300/45 bg-[#1B1D42]/92 hover:bg-[#282B5E] text-[clamp(11.5px,1.8cqh,12.5px)] font-bold text-slate-50 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Esperar</span>
                </button>
              </div>

              {!hideMove && canUndoMove && onUndoMove && !selectedUnit.hasActed && (
                <button
                  type="button"
                  onClick={() => {
                    onUndoMove();
                  }}
                  className="w-full min-h-[27px] px-2 py-1 rounded border border-amber-300/55 bg-[#2A2250]/90 hover:bg-[#382C6A] text-[clamp(11px,1.7cqh,12px)] font-bold text-amber-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Desfazer Mover</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
