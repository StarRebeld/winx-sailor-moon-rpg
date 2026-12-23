import type { EquippedArtifactsMap } from './artifacts';
import type { Skill } from './types';

export const ACHIEVEMENTS_STORAGE_KEY = 'winx_sm_achievements_v1';
export const COMBAT_GUIDE_DONE_KEY = 'winx_sm_combat_guide_done_v1';

export type AchievementId =
  | 'primeiro_passo_dimensional'
  | 'cacador_tesouros'
  | 'mestre_sincronia'
  | 'estrategista_impecavel'
  | 'colecionador_arcano'
  | 'poder_supremo';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  rewardCoins: number;
  iconGlyph: string;
  progressMax?: number;
}

export const ACHIEVEMENTS_CATALOG: readonly AchievementDef[] = [
  {
    id: 'primeiro_passo_dimensional',
    title: 'Primeiro Passo Dimensional',
    description: 'Vencer a primeira batalha tática.',
    rewardCoins: 100,
    iconGlyph: '⚔️',
  },
  {
    id: 'cacador_tesouros',
    title: 'Caçador de Tesouros',
    description: 'Abrir 5 baús nos mapas.',
    rewardCoins: 150,
    iconGlyph: '🧰',
    progressMax: 5,
  },
  {
    id: 'mestre_sincronia',
    title: 'Mestre da Sincronia',
    description: 'Vencer o Desafio de Treino na Fonte Rubra.',
    rewardCoins: 200,
    iconGlyph: '🛡️',
  },
  {
    id: 'estrategista_impecavel',
    title: 'Estrategista Impecável',
    description: 'Vencer uma batalha sem nenhuma unidade derrotada.',
    rewardCoins: 180,
    iconGlyph: '👑',
  },
  {
    id: 'colecionador_arcano',
    title: 'Colecionador Arcano',
    description: 'Equipar artefatos em 4 personagens diferentes.',
    rewardCoins: 200,
    iconGlyph: '💎',
    progressMax: 4,
  },
  {
    id: 'poder_supremo',
    title: 'Poder Supremo',
    description: 'Usar uma habilidade SUPREMA de Nível 13 em batalha.',
    rewardCoins: 250,
    iconGlyph: '🌟',
  },
] as const;

export const ACHIEVEMENT_BY_ID: Record<AchievementId, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS_CATALOG.map((a) => [a.id, a])
) as Record<AchievementId, AchievementDef>;

export function isAchievementId(val: unknown): val is AchievementId {
  return typeof val === 'string' && val in ACHIEVEMENT_BY_ID;
}

export function getAchievementById(id: AchievementId): AchievementDef {
  return ACHIEVEMENT_BY_ID[id];
}

export type UnlockedAchievementsMap = Partial<Record<AchievementId, number>>;

export function loadUnlockedAchievements(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): UnlockedAchievementsMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: UnlockedAchievementsMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (isAchievementId(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveUnlockedAchievements(
  map: UnlockedAchievementsMap,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): void {
  if (!storage) return;
  try {
    storage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function unlockAchievementPure(
  current: UnlockedAchievementsMap,
  id: AchievementId,
  now = Date.now()
): { unlocked: boolean; nextMap: UnlockedAchievementsMap; def: AchievementDef } {
  const def = ACHIEVEMENT_BY_ID[id];
  if (current[id]) {
    return { unlocked: false, nextMap: current, def };
  }
  return {
    unlocked: true,
    nextMap: { ...current, [id]: now },
    def,
  };
}

export function unlockAchievement(
  id: AchievementId,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): { unlocked: boolean; nextMap: UnlockedAchievementsMap; def: AchievementDef } {
  const cur = loadUnlockedAchievements(storage);
  const res = unlockAchievementPure(cur, id);
  if (res.unlocked) {
    saveUnlockedAchievements(res.nextMap, storage);
  }
  return res;
}

export function countDistinctHeroesWithArtifact(equipped: EquippedArtifactsMap): number {
  return Object.entries(equipped).filter(([, artId]) => Boolean(artId)).length;
}

export function isLevel13SupremeSkill(skill: Pick<Skill, 'isSupreme' | 'unlockLevel'> | null | undefined): boolean {
  if (!skill) return false;
  return Boolean(skill.isSupreme && (skill.unlockLevel === undefined || skill.unlockLevel >= 13));
}

export function countUnlockedAchievements(map: UnlockedAchievementsMap): number {
  return ACHIEVEMENTS_CATALOG.reduce((sum, a) => sum + (map[a.id] ? 1 : 0), 0);
}

/**
 * Avalia conquistas desbloqueadas ao final de uma vitória tática.
 */
export function evaluateBattleVictoryAchievements(input: {
  isArenaMission: boolean;
  allAlliesAlive: boolean;
}): AchievementId[] {
  const earned: AchievementId[] = ['primeiro_passo_dimensional'];
  if (input.isArenaMission) earned.push('mestre_sincronia');
  if (input.allAlliesAlive) earned.push('estrategista_impecavel');
  return earned;
}

export function loadCombatGuideDone(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(COMBAT_GUIDE_DONE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveCombatGuideDone(
  done = true,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): void {
  if (!storage) return;
  try {
    storage.setItem(COMBAT_GUIDE_DONE_KEY, done ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export interface QuickCombatGuideStep {
  step: 1 | 2 | 3;
  title: string;
  body: string;
  accent: string;
}

export const QUICK_COMBAT_GUIDE_STEPS: readonly QuickCombatGuideStep[] = [
  {
    step: 1,
    title: 'Movimento no Grid Azul',
    body: 'Toque em uma heroína e escolha uma casa azul destacada para avançar pelo tabuleiro 10×6. Depois, selecione um ataque ou magia.',
    accent: '#38BDF8',
  },
  {
    step: 2,
    title: 'Físico vs. Mágico no Preview',
    body: 'Ao escolher um alvo, o Preview de Dano mostra dano estimado, Acerto %, Crítico % e o indicador Físico vs. Mágico para explorar fraquezas.',
    accent: '#FACC15',
  },
  {
    step: 3,
    title: '+10 MP Automático por Turno',
    body: 'Todas as heroínas recuperam +10 MP automaticamente no início de cada turno (e +3 MP extras se usarem Cristal de Mana).',
    accent: '#A78BFA',
  },
] as const;
