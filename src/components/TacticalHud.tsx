import React from 'react';
import {
  CheckCircle2,
  Flame,
  Heart,
  Moon,
  Pause,
  Shield,
  SkipForward,
  Sparkles,
  Star,
  Sun,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import type {
  ActionMode,
  BattlePhase,
  Skill,
  SkillIconKey,
  TerrainType,
  Unit,
} from '../game/types';
import { getEffectiveStats } from '../game/tacticalLogic';
import { PortraitAvatar } from './PortraitAvatar';

interface TacticalHudProps {
  turnNumber: number;
  phase: BattlePhase;
  selectedUnit: Unit | null;
  actionMode: ActionMode;
  activeSkillId: string | null;
  hoveredTerrain: TerrainType | null;
  bgmEnabled: boolean;
  onSelectMode: (mode: ActionMode, skill?: Skill) => void;
  onWaitUnit: () => void;
  onEndTurn: () => void;
  onToggleAudio: () => void;
  onOpenPause: () => void;
}

function renderSkillIcon(iconKey: SkillIconKey, active = false) {
  const cls = 'w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0';
  if (active) {
    return <Sparkles className={`${cls} text-[#080B1A]`} />;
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
  hoveredTerrain,
  bgmEnabled,
  onSelectMode,
  onWaitUnit,
  onEndTurn,
  onToggleAudio,
  onOpenPause,
}) => {
  const isPlayerTurn = phase === 'player';
  const eff = selectedUnit ? getEffectiveStats(selectedUnit) : null;
  const canControlSelected =
    isPlayerTurn &&
    selectedUnit &&
    selectedUnit.faction === 'ally' &&
    !selectedUnit.hasActed;

  return (
    <div className="absolute inset-0 z-20 w-full max-w-full box-border overflow-hidden pointer-events-none">
      {/* Faixa Superior: Card da Unidade (Canto Sup. Esq.) · Turno & Encerrar Turno (Canto Sup. Dir.) */}
      <div className="w-full max-w-full box-border flex justify-between items-start gap-2 px-[clamp(8px,1.2cqw,14px)] py-[clamp(4px,1cqh,9px)]">
        {/* Canto Superior Esquerdo: Card compacto da unidade selecionada */}
        <div className="pointer-events-auto min-w-0 w-[clamp(158px,21cqw,240px)] max-w-[44%] box-border">
          {selectedUnit ? (
            <div className="w-full max-h-[clamp(46px,11.5cqh,66px)] box-border rounded-xl bg-[#0B0F26]/86 border border-amber-300/40 px-[clamp(6px,0.8cqw,10px)] py-[clamp(3px,0.6cqh,6px)] shadow-xl flex items-center gap-[clamp(6px,0.7cqw,9px)] overflow-hidden backdrop-blur-sm">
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

                {/* Barras de HP e MP compactas */}
                <div className="mt-0.5 space-y-[2px]">
                  <div className="flex items-center gap-1 text-[clamp(8px,1.4cqh,9.5px)] font-mono-nums leading-none">
                    <span className="text-emerald-300 w-3.5 shrink-0">HP</span>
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
                    <span className="text-sky-300 w-3.5 shrink-0">MP</span>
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
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0B0F26]/78 border border-purple-300/30 px-[clamp(7px,1cqw,10px)] py-[clamp(4px,0.8cqh,6px)] text-[clamp(9px,1.7cqh,11.5px)] text-slate-200 truncate">
              {phase === 'enemy'
                ? 'Turno Inimigo em andamento...'
                : 'Toque em uma aliada no mapa'}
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

        {/* Canto Superior Direito: Indicador compacto de Turno + Encerrar Turno + Som + Menu */}
        <div className="pointer-events-auto flex items-center justify-end gap-[clamp(4px,0.5cqw,6px)] min-w-0 shrink-0 box-border">
          <div
            className={`px-[clamp(6px,0.8cqw,9px)] py-[clamp(3px,0.6cqh,5px)] rounded-lg border text-[clamp(8.5px,1.65cqh,11px)] font-display font-bold tracking-wide shadow-lg whitespace-nowrap shrink-0 ${
              phase === 'enemy'
                ? 'bg-[#2A0E24]/88 border-rose-400/60 text-rose-200'
                : 'bg-[#0C1436]/88 border-amber-300/50 text-amber-100'
            }`}
          >
            {phase === 'enemy'
              ? `Turno ${turnNumber} · Inimigo`
              : `Turno ${turnNumber} · Jogador`}
          </div>

          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={onEndTurn}
            className={`h-[clamp(24px,4.5cqh,32px)] px-[clamp(7px,0.9cqw,11px)] rounded-lg border text-[clamp(8.5px,1.65cqh,11px)] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-all ${
              isPlayerTurn
                ? 'bg-purple-600/95 hover:bg-purple-500 border-amber-300/60 text-white shadow-[0_3px_14px_rgba(147,51,234,0.45)] cursor-pointer'
                : 'bg-slate-800/75 border-slate-700 text-slate-500 cursor-not-allowed'
            }`}
          >
            <SkipForward className="w-[clamp(11px,1.8cqh,14px)] h-[clamp(11px,1.8cqh,14px)] shrink-0" />
            <span>Encerrar Turno</span>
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

      {/* Painel Lateral Direito Vertical Compacto (Todos os 6 botões visíveis sem scroll) */}
      {canControlSelected && (
        <aside
          aria-label="Menu de Ações Táticas"
          className="pointer-events-auto absolute right-[clamp(6px,1cqw,12px)] top-[clamp(34px,7.5cqh,50px)] bottom-[clamp(4px,1cqh,8px)] w-[clamp(146px,18cqw,202px)] max-w-[38%] box-border flex flex-col justify-center overflow-hidden"
        >
          <div className="w-full max-h-full overflow-y-auto overflow-x-hidden rounded-xl bg-[#090D22]/86 border border-purple-400/40 p-[clamp(3px,0.6cqh,6px)] shadow-[0_10px_30px_rgba(0,0,0,0.72)] flex flex-col gap-[clamp(2px,0.5cqh,4px)] box-border backdrop-blur-sm">
            <div className="px-1.5 py-0.5 border-b border-purple-300/20 flex items-center justify-between text-[clamp(7.5px,1.4cqh,9px)] font-display font-bold uppercase tracking-wider text-amber-200/90 shrink-0">
              <span>Comandos</span>
              <span className="text-slate-400 font-sans normal-case font-medium">
                {selectedUnit.hasMoved ? 'Agir' : 'Mover/Agir'}
              </span>
            </div>

            {/* 1) Botão Ataque Físico (0 MP | Alcance 1) */}
            <button
              type="button"
              onClick={() => onSelectMode('melee')}
              className={`w-full box-border min-h-[clamp(24px,5.2cqh,34px)] px-[clamp(6px,0.7cqw,9px)] py-[clamp(2px,0.4cqh,4px)] rounded-lg border text-left transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                actionMode === 'melee'
                  ? 'bg-rose-600/95 border-rose-200 text-white shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                  : 'bg-[#12183A]/92 hover:bg-[#1B2452] border-rose-400/40 text-slate-100'
              }`}
            >
              <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <div className="min-w-0 flex-1 leading-[1.1]">
                <div className="text-[clamp(8.5px,1.65cqh,11px)] font-bold truncate">
                  {selectedUnit.templateId === 'sailor_moon'
                    ? 'Golpe Lunar'
                    : selectedUnit.templateId === 'stella_winx'
                    ? 'Golpe do Cetro de Solaria'
                    : 'Ataque Físico'}
                </div>
                <div className="text-[clamp(7.5px,1.35cqh,9px)] font-mono-nums text-rose-200/90 truncate">
                  0 MP | Alcance 1
                </div>
              </div>
            </button>

            {/* 2 a 5) 4 Skills — APENAS a 4ª (idx === 3) tem borda dourada brilhante e tag "SUPREMA" */}
            {selectedUnit.skills.slice(0, 4).map((skill, idx) => {
              const affordable = selectedUnit.mp >= skill.mpCost;
              const isActive =
                actionMode === 'skill' && activeSkillId === skill.id;
              const isFourthSupreme = idx === 3;

              return (
                <button
                  key={skill.id}
                  type="button"
                  disabled={!affordable}
                  onClick={() => onSelectMode('skill', skill)}
                  title={skill.description}
                  className={`w-full box-border min-h-[clamp(24px,5.2cqh,34px)] px-[clamp(6px,0.7cqw,9px)] py-[clamp(2px,0.4cqh,4px)] rounded-lg border text-left transition-all flex items-center gap-1.5 shrink-0 ${
                    !affordable
                      ? isFourthSupreme
                        ? 'bg-[#141226]/92 border-amber-300/50 text-slate-400 cursor-not-allowed'
                        : 'bg-[#0C1026]/92 border-slate-700/70 text-slate-400 cursor-not-allowed'
                      : isActive
                      ? 'bg-amber-400 border-white text-[#080B1A] shadow-[0_0_16px_rgba(250,204,21,0.65)] cursor-pointer'
                      : isFourthSupreme
                      ? 'bg-[#1A1530]/92 hover:bg-[#251E44] border-amber-300 text-amber-50 shadow-[0_0_12px_rgba(250,204,21,0.45)] cursor-pointer'
                      : 'bg-[#12183A]/92 hover:bg-[#1B2452] border-purple-400/35 text-slate-100 cursor-pointer'
                  }`}
                >
                  {renderSkillIcon(skill.iconKey, isActive)}
                  <div className="min-w-0 flex-1 leading-[1.1]">
                    <div className="text-[clamp(8.5px,1.65cqh,11px)] font-bold truncate">
                      {skill.name}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[clamp(7.5px,1.35cqh,9px)] font-mono-nums truncate ${
                          isActive ? 'text-[#080B1A]/85' : 'text-sky-200/90'
                        }`}
                      >
                        {skill.mpCost} MP |{' '}
                        {skill.minRange <= 1
                          ? `Alcance ${skill.maxRange}`
                          : `Alc ${skill.minRange}-${skill.maxRange}`}
                        {skill.aoeRadius
                          ? ` (${skill.aoeRadius * 2 + 1}x${skill.aoeRadius * 2 + 1})`
                          : ''}
                      </span>
                      {isFourthSupreme && (
                        <span
                          className={`text-[clamp(6.5px,1.15cqh,7.5px)] font-extrabold tracking-wider px-1 py-[1px] rounded shrink-0 leading-none ${
                            isActive
                              ? 'bg-[#080B1A]/20 text-[#080B1A]'
                              : 'bg-amber-400/25 text-amber-300 border border-amber-300/60'
                          }`}
                        >
                          SUPREMA
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* 6) Botão Esperar */}
            <button
              type="button"
              onClick={onWaitUnit}
              className="w-full box-border min-h-[clamp(22px,4.8cqh,32px)] px-[clamp(6px,0.7cqw,9px)] py-[clamp(2px,0.35cqh,4px)] rounded-lg bg-[#101630]/92 hover:bg-[#1A2248] border border-slate-500/45 text-slate-100 text-[clamp(8.5px,1.65cqh,11px)] font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Esperar</span>
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};
