import type { OverworldMonsterSpawn } from './overworldData';
import type { PlayableSquadId } from './overworldTacticalSystem';

export interface SquadRecommendation {
  id: PlayableSquadId;
  reason: string;
}

export type SquadEncounterContext =
  | { kind: 'ch5' }
  | { kind: 'ch6' }
  | { kind: 'ch7' }
  | { kind: 'ch8' }
  | { kind: 'arena' }
  | { kind: 'overworld'; encounterTier: OverworldMonsterSpawn['encounterTier'] };

export interface SquadPolicy {
  /** Exact max squad size preserved for this battle (4 or 5). */
  maxSize: 4 | 5;
  /** Minimum squad size required to start the battle. */
  minSize: 1 | 4;
  /** Protagonists required by the story cutscene — pre-selected and unremovable ('🔒 LOCK'). */
  lockedIds: readonly PlayableSquadId[];
  /** Optional tactical/narrative suggestions with brief reason hints ('★ Recomendada'). */
  recommended: readonly SquadRecommendation[];
  /** Optional short label for the story lock banner. */
  storyLockLabel?: string;
}

export function resolveSquadPolicy(ctx: SquadEncounterContext): SquadPolicy {
  if (ctx.kind === 'ch5') {
    return {
      maxSize: 4,
      minSize: 1,
      lockedIds: ['stella', 'bloom'],
      storyLockLabel: 'Protagonistas do Cap. 5 · Anel de Solária',
      recommended: [
        { id: 'stella', reason: 'Presente na cena' },
        { id: 'bloom', reason: 'Presente na cena' },
        { id: 'rei', reason: 'Vantagem mágica vs. Semente' },
        { id: 'makoto', reason: 'Linha de frente vs. Troll' },
      ],
    };
  }

  if (ctx.kind === 'ch6') {
    return {
      maxSize: 4,
      minSize: 1,
      lockedIds: ['bunny'],
      storyLockLabel: 'Protagonista do Cap. 6 · Cristais Arco-Íris',
      recommended: [
        { id: 'bunny', reason: 'Presente na cena' },
        { id: 'ami', reason: 'Vantagem mágica · Controle' },
        { id: 'rei', reason: 'Fogo vs. Jadeite' },
        { id: 'minako', reason: 'Alto crítico' },
      ],
    };
  }

  if (ctx.kind === 'ch7') {
    return {
      maxSize: 5,
      minSize: 4,
      lockedIds: ['bunny', 'bloom', 'flora'],
      storyLockLabel: 'Protagonistas do Cap. 7 · Câmara do Coração',
      recommended: [
        { id: 'bunny', reason: 'Presente na cena' },
        { id: 'bloom', reason: 'Presente na cena · Fogo' },
        { id: 'flora', reason: 'Presente na cena · Cura' },
        { id: 'rei', reason: 'Vantagem mágica vs. Icy' },
        { id: 'tuxedo_mask', reason: 'Presente na cena · Duelo' },
        { id: 'stella', reason: 'Luz solar vs. trevas' },
      ],
    };
  }

  if (ctx.kind === 'ch8') {
    return {
      maxSize: 5,
      minSize: 4,
      lockedIds: ['bunny', 'bloom', 'tuxedo_mask'],
      storyLockLabel: 'Protagonistas do Cap. 8 · Ofensiva em Juuban',
      recommended: [
        { id: 'bunny', reason: 'Presente na cena · Cura Lunar' },
        { id: 'bloom', reason: 'Presente na cena · Fogo' },
        { id: 'tuxedo_mask', reason: 'Presente na cena · Duelo' },
        { id: 'rei', reason: 'Purifica Sementes' },
        { id: 'stella', reason: 'Luz solar vs. Kunzite' },
        { id: 'sky', reason: 'Especialista · Defesa' },
      ],
    };
  }

  if (ctx.kind === 'arena') {
    return {
      maxSize: 4,
      minSize: 1,
      lockedIds: [],
      recommended: [
        { id: 'bloom', reason: 'Dano mágico em alcance' },
        { id: 'makoto', reason: 'Resistência física' },
        { id: 'ami', reason: 'Barreira e suporte' },
        { id: 'minako', reason: 'Mobilidade e crítico' },
      ],
    };
  }

  switch (ctx.encounterTier) {
    case 'forest_boss':
      return {
        maxSize: 5,
        minSize: 1,
        lockedIds: [],
        recommended: [
          { id: 'bloom', reason: 'Vantagem mágica · Fogo' },
          { id: 'rei', reason: 'Purifica Sementes' },
          { id: 'flora', reason: 'Cura da equipe' },
          { id: 'makoto', reason: 'Fronte resistente' },
          { id: 'bunny', reason: 'Cura Lunar' },
        ],
      };
    case 'cloud_tower':
      return {
        maxSize: 5,
        minSize: 1,
        lockedIds: [],
        recommended: [
          { id: 'bunny', reason: 'Cura Lunar' },
          { id: 'bloom', reason: 'Vantagem mágica' },
          { id: 'stella', reason: 'Luz solar vs. trevas' },
          { id: 'tecna', reason: 'Escudo & Firewall' },
          { id: 'musa', reason: 'Silencia conjuradoras' },
        ],
      };
    case 'forest':
      return {
        maxSize: 5,
        minSize: 1,
        lockedIds: [],
        recommended: [
          { id: 'bloom', reason: 'Vantagem mágica' },
          { id: 'flora', reason: 'Cura e controle' },
          { id: 'makoto', reason: 'Fronte físico' },
          { id: 'stella', reason: 'Alcance luminoso' },
          { id: 'sky', reason: 'Especialista · Defesa' },
        ],
      };
    default:
      return {
        maxSize: 5,
        minSize: 1,
        lockedIds: [],
        recommended: [
          { id: 'bunny', reason: 'Cura e suporte' },
          { id: 'ami', reason: 'Controle tático' },
          { id: 'minako', reason: 'Crítico rápido' },
          { id: 'musa', reason: 'Dano em área' },
          { id: 'tecna', reason: 'Defesa mágica' },
        ],
      };
  }
}

/**
 * Guarantees all story-locked characters are pre-selected at the front of the squad,
 * removes disallowed/duplicate IDs, and strictly caps length at `policy.maxSize`.
 */
export function enforceSquadPolicy(
  currentSquad: readonly PlayableSquadId[],
  policy: SquadPolicy,
  allowedPool: ReadonlySet<PlayableSquadId>
): PlayableSquadId[] {
  const result: PlayableSquadId[] = [];
  const pushUnique = (id: PlayableSquadId) => {
    if (result.length >= policy.maxSize) return;
    if (result.includes(id)) return;
    result.push(id);
  };

  for (const lockId of policy.lockedIds) {
    pushUnique(lockId);
  }
  for (const id of currentSquad) {
    if (!allowedPool.has(id)) continue;
    pushUnique(id);
  }
  if (result.length === 0) {
    for (const fallbackId of allowedPool) {
      pushUnique(fallbackId);
      if (result.length >= 1) break;
    }
  }
  return result;
}

export type ToggleSquadResult =
  | { next: PlayableSquadId[]; status: 'added' | 'removed' }
  | { next: PlayableSquadId[]; status: 'locked' | 'full' | 'min' | 'unavailable' };

/**
 * Toggles a single member while protecting story-locked protagonists and respecting maxSize.
 */
export function toggleSquadMemberWithPolicy(
  currentSquad: readonly PlayableSquadId[],
  targetId: PlayableSquadId,
  policy: SquadPolicy,
  allowedPool: ReadonlySet<PlayableSquadId>
): ToggleSquadResult {
  const base = enforceSquadPolicy(currentSquad, policy, allowedPool);
  if (!allowedPool.has(targetId) && !policy.lockedIds.includes(targetId)) {
    return { next: base, status: 'unavailable' };
  }
  if (base.includes(targetId)) {
    if (policy.lockedIds.includes(targetId)) {
      return { next: base, status: 'locked' };
    }
    if (base.length <= 1) {
      return { next: base, status: 'min' };
    }
    return {
      next: base.filter((id) => id !== targetId),
      status: 'removed',
    };
  }
  if (base.length >= policy.maxSize) {
    return { next: base, status: 'full' };
  }
  return {
    next: [...base, targetId],
    status: 'added',
  };
}

/**
 * Fills remaining free slots up to `policy.maxSize` using unlocked recommended characters,
 * keeping all story-locked protagonists at the front. Player remains free to swap afterwards.
 */
export function fillRecommendedSquad(
  currentSquad: readonly PlayableSquadId[],
  policy: SquadPolicy,
  allowedPool: ReadonlySet<PlayableSquadId>
): PlayableSquadId[] {
  const next: PlayableSquadId[] = [];
  const pushUnique = (id: PlayableSquadId) => {
    if (next.length >= policy.maxSize) return;
    if (next.includes(id)) return;
    next.push(id);
  };

  for (const lockId of policy.lockedIds) {
    pushUnique(lockId);
  }
  for (const rec of policy.recommended) {
    if (!allowedPool.has(rec.id)) continue;
    pushUnique(rec.id);
  }
  for (const id of currentSquad) {
    if (!allowedPool.has(id)) continue;
    pushUnique(id);
  }
  return next;
}

export function getRecommendationFor(
  policy: SquadPolicy,
  id: PlayableSquadId
): SquadRecommendation | null {
  return policy.recommended.find((r) => r.id === id) ?? null;
}
