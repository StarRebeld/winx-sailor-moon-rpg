import React from 'react';
import { Gem } from 'lucide-react';
import {
  ARTIFACTS_CATALOG,
  type ArtifactId,
  type EquippedArtifactsMap,
  type OwnedArtifactsMap,
  getArtifactById,
  getAvailableArtifactCopies,
  isArtifactId,
} from '../game/artifacts';
import { synthAudio } from '../audio/synthAudio';

interface ArtifactSlotPickerProps {
  heroId: string;
  owned: OwnedArtifactsMap;
  equipped: EquippedArtifactsMap;
  onChange: (heroId: string, artifactId: ArtifactId | null) => void;
  compact?: boolean;
}

export const ArtifactSlotPicker: React.FC<ArtifactSlotPickerProps> = ({
  heroId,
  owned,
  equipped,
  onChange,
  compact = false,
}) => {
  const currentId = equipped[heroId] ?? null;
  const currentDef = getArtifactById(currentId);
  const ownedList = ARTIFACTS_CATALOG.filter((a) => (owned[a.id] ?? 0) > 0);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={
        compact
          ? 'mt-1.5 pt-1.5 border-t border-slate-700/60 flex items-center gap-1.5'
          : 'rounded-xl bg-[#0B112B]/90 border border-[#E5C97B]/35 p-2.5 space-y-2'
      }
    >
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-bold uppercase tracking-wider text-[#E5C97B] flex items-center gap-1.5">
            <Gem className="w-3.5 h-3.5 text-amber-300" />
            Acessório / Artefato
          </span>
          {currentDef ? (
            <span
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${currentDef.bgColor} ${currentDef.borderColor} text-amber-100`}
            >
              {currentDef.bonusSummary}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">Vazio</span>
          )}
        </div>
      )}

      {compact && (
        <Gem
          className={`w-3.5 h-3.5 shrink-0 ${currentDef ? 'text-amber-300' : 'text-slate-500'}`}
        />
      )}

      <select
        aria-label={`Acessório de ${heroId}`}
        value={currentId ?? ''}
        onChange={(e) => {
          const val = e.target.value;
          const nextId = val && isArtifactId(val) ? val : null;
          synthAudio.playSfx('select');
          onChange(heroId, nextId);
        }}
        className={`flex-1 min-w-0 rounded-lg bg-[#070B1E] border text-slate-100 font-semibold cursor-pointer touch-manipulation focus:outline-none focus:border-amber-300 ${
          currentDef ? currentDef.borderColor : 'border-slate-600/70'
        } ${compact ? 'min-h-[30px] px-1.5 py-0.5 text-[10.5px]' : 'min-h-[36px] px-2.5 py-1.5 text-xs sm:text-[13px]'}`}
      >
        <option value="">{compact ? 'Acessório: Nenhum' : 'Nenhum acessório equipado'}</option>
        {ownedList.map((art) => {
          const total = owned[art.id] ?? 0;
          const avail = getAvailableArtifactCopies(owned, equipped, art.id, heroId);
          const isMine = currentId === art.id;
          const statusSuffix = isMine
            ? ''
            : avail > 0
            ? total > 1
              ? ` (${avail} livre)`
              : ''
            : ' (em uso — mover)';
          return (
            <option key={art.id} value={art.id}>
              {art.iconGlyph} {compact ? art.shortName : `${art.name} (${art.bonusSummary})`}
              {statusSuffix}
            </option>
          );
        })}
      </select>

      {!compact && currentDef && (
        <p className="text-[12.5px] text-slate-300 leading-snug">
          {currentDef.iconGlyph} <strong className="text-amber-100">{currentDef.name}:</strong>{' '}
          {currentDef.description}
        </p>
      )}
      {!compact && ownedList.length === 0 && (
        <p className="text-[12px] text-slate-400 leading-snug">
          Encontre artefatos em baús de Alfea, Fonte Rubra e Floresta Negra, ou compre na Loja de Magix.
        </p>
      )}
    </div>
  );
};
