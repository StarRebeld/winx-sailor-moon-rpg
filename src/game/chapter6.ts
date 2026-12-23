import { createDarkSpecterUnit } from './ch4Scene1';
import { createTuxedoMaskUnit, type Chapter5DialogueLine } from './chapter5';
import { createJadeiteBossUnit } from './hikawaTemple';
import { createGargulaTorreUnit } from './magixMonsters';
import type { Unit } from './types';

export const CHAPTER6_STAGE_KEY = 'winx_sm_ch6_stage_v1';
export const CHAPTER6_COMPLETED_KEY = 'winx_sm_ch6_done_v1';
export const TUXEDO_UNLOCKED_KEY = 'winx_sm_tuxedo_unlocked_v1';
export const OVERWORLD_DEFEATED_BOSSES_KEY = 'winx_sm_overworld_defeated_bosses_v1';
export const FARAGONDA_KEY_STORAGE_KEY = 'winx_sm_faragonda_key_v1';
export const CLOUD_TOWER_GATE_OPENED_KEY = 'winx_sm_tower_gate_opened_v1';

export const CHAPTER6_TITLE = 'Capítulo 6 — Os Sete Cristais Arco-Íris!';
export const CHAPTER6_SUBTITLE = 'O Despertar em Tóquio e os Portões da Torre Nebulosa';

export const PERSISTENT_OVERWORLD_BOSS_IDS: readonly string[] = [
  'floresta_boss_guardiao',
  'ch5_boss_nephrite',
  'ch6_boss_jadeite',
  'ch7_boss_zoisite',
];

/**
 * Estágios do Capítulo 6 conectados ao Overworld:
 * 0 = Disponível após vencer o Capítulo 5 (gatilho em Tóquio / Parque)
 * 1 = Cutscene inicial vista (pronto para a Batalha Tática 10×6 com Tuxedo Mask)
 * 2 = Capítulo 6 concluído! (Tuxedo Mask desbloqueado permanentemente)
 */
export type Chapter6Stage = 0 | 1 | 2;

export function loadChapter6Stage(): Chapter6Stage {
  try {
    const raw = Number(localStorage.getItem(CHAPTER6_STAGE_KEY) ?? '0');
    if (!Number.isFinite(raw)) return 0;
    return Math.min(2, Math.max(0, Math.floor(raw))) as Chapter6Stage;
  } catch {
    return 0;
  }
}

export function saveChapter6Stage(stage: Chapter6Stage): void {
  try {
    localStorage.setItem(CHAPTER6_STAGE_KEY, String(Math.min(2, Math.max(0, Math.floor(stage)))));
    if (stage >= 2) {
      localStorage.setItem(CHAPTER6_COMPLETED_KEY, 'true');
      localStorage.setItem(TUXEDO_UNLOCKED_KEY, 'true');
    }
  } catch {
    // ignore storage errors
  }
}

export function loadChapter6Completed(): boolean {
  try {
    return localStorage.getItem(CHAPTER6_COMPLETED_KEY) === 'true' || loadChapter6Stage() >= 2;
  } catch {
    return false;
  }
}

export function loadTuxedoUnlocked(): boolean {
  try {
    return localStorage.getItem(TUXEDO_UNLOCKED_KEY) === 'true' || loadChapter6Completed();
  } catch {
    return false;
  }
}

export function saveTuxedoUnlocked(unlocked: boolean): void {
  try {
    localStorage.setItem(TUXEDO_UNLOCKED_KEY, unlocked ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadFaragondaKeyCollected(): boolean {
  try {
    return localStorage.getItem(FARAGONDA_KEY_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveFaragondaKeyCollected(collected: boolean): void {
  try {
    localStorage.setItem(FARAGONDA_KEY_STORAGE_KEY, collected ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadCloudTowerGateOpened(): boolean {
  try {
    return localStorage.getItem(CLOUD_TOWER_GATE_OPENED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveCloudTowerGateOpened(opened: boolean): void {
  try {
    localStorage.setItem(CLOUD_TOWER_GATE_OPENED_KEY, opened ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadDefeatedBossIds(): string[] {
  try {
    const raw = localStorage.getItem(OVERWORLD_DEFEATED_BOSSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string' && x.length > 0)));
  } catch {
    return [];
  }
}

export function saveDefeatedBossIds(ids: string[]): void {
  try {
    const unique = Array.from(new Set(ids.filter((x) => typeof x === 'string' && x.length > 0)));
    localStorage.setItem(OVERWORLD_DEFEATED_BOSSES_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

export function markBossDefeated(bossId: string, current: string[] = loadDefeatedBossIds()): string[] {
  if (!bossId) return current;
  const next = current.includes(bossId) ? current : [...current, bossId];
  saveDefeatedBossIds(next);
  return next;
}

export function isPersistentBossId(id: string): boolean {
  return (
    id === 'floresta_boss_guardiao' ||
    id === 'ch5_boss_nephrite' ||
    id === 'ch6_boss_jadeite' ||
    id === 'ch7_boss_zoisite' ||
    id.includes('_boss_')
  );
}

export interface LightKeyStatus {
  id: 'floresta_negra' | 'fonte_rubra' | 'alfea';
  label: string;
  collected: boolean;
  sourceHint: string;
}

export interface LightKeysSummary {
  keys: LightKeyStatus[];
  collectedCount: number;
  total: 3;
  allCollected: boolean;
}

export interface LightKeysInput {
  specialistsUnlocked: boolean;
  defeatedBossIds: readonly string[];
  faragondaKeyCollected?: boolean;
  /** Kept for compatibility with Chapter 6 save/progress callers */
  chapter6Completed?: boolean;
}

/**
 * As 3 Chaves de Luz necessárias para desfazer a barreira roxa da Torre Nebulosa:
 * 1) Chave 1 (Floresta Negra) → derrotar o Guardião Corrompido na Floresta Negra
 * 2) Chave 2 (Fonte Rubra) → falar com Sky/Brandon na Fonte Rubra e vencer o treino tático 10×6
 * 3) Chave 3 (Alfea) → falar com a Diretora Faragonda no Escritório de Alfea
 */
export function getCollectedLightKeys(input: LightKeysInput): LightKeysSummary {
  const forestCleared = input.defeatedBossIds.includes('floresta_boss_guardiao');
  const faragondaCollected = Boolean(input.faragondaKeyCollected);
  const keys: LightKeyStatus[] = [
    {
      id: 'floresta_negra',
      label: 'Chave 1 · Floresta Negra',
      collected: forestCleared,
      sourceHint: 'Derrote o Guardião Corrompido na Floresta Negra',
    },
    {
      id: 'fonte_rubra',
      label: 'Chave 2 · Fonte Rubra',
      collected: Boolean(input.specialistsUnlocked),
      sourceHint: 'Fale com Sky ou Brandon na Fonte Rubra e vença o treino tático',
    },
    {
      id: 'alfea',
      label: 'Chave 3 · Escritório de Alfea',
      collected: faragondaCollected,
      sourceHint: 'Fale com a Diretora Faragonda no Escritório de Alfea',
    },
  ];
  const collectedCount = keys.filter((k) => k.collected).length;
  return {
    keys,
    collectedCount,
    total: 3,
    allCollected: collectedCount === 3,
  };
}

export function isCloudTowerUnlocked(input: LightKeysInput): boolean {
  return getCollectedLightKeys(input).allCollected;
}

/**
 * Monta a batalha tática 10×6 oficial do Capítulo 6 no Parque de Tóquio:
 * - Até 4 unidades selecionadas + Tuxedo Mask (que se junta permanentemente após a vitória!)
 * - Inimigos: Jadeite (Chefe), 1 Gárgula da Torre e 2 Espectros Sombrios disputando os Cristais Arco-Íris
 */
export function createChapter6BattleUnits(chosenAllies: Unit[]): Unit[] {
  const allyCoords = [
    { x: 1, y: 1 },
    { x: 1, y: 2 },
    { x: 1, y: 3 },
    { x: 1, y: 4 },
  ];
  const hasTuxedoSelected = chosenAllies.some((u) => u.templateId === 'tuxedo_mask');
  const filtered = chosenAllies.slice(0, hasTuxedoSelected ? 5 : 4).map((u, idx) => {
    const pos = allyCoords[idx] ?? { x: 2, y: Math.min(5, idx) };
    return {
      ...u,
      x: pos.x,
      y: pos.y,
      renderX: pos.x,
      renderY: pos.y,
      direction: 'right' as const,
      hasMoved: false,
      hasActed: false,
    };
  });

  const allies = hasTuxedoSelected
    ? filtered
    : [...filtered, createTuxedoMaskUnit('ch6_tuxedo_mask', 2, 0, 7, false)];

  const jadeite: Unit = {
    ...createJadeiteBossUnit(8, 2),
    id: 'ch6_boss_jadeite',
    isBoss: true,
    level: 8,
    hp: 205,
    maxHp: 205,
    mag: 30,
    atk: 23,
    direction: 'left',
  };
  const gargoyle: Unit = {
    ...createGargulaTorreUnit('ch6_gargula_1', 6, 3, 7),
    direction: 'left',
  };
  const specterTop: Unit = {
    ...createDarkSpecterUnit('ch6_specter_1', 6, 1),
    level: 7,
    hp: 84,
    maxHp: 84,
    direction: 'left',
  };
  const specterBot: Unit = {
    ...createDarkSpecterUnit('ch6_specter_2', 7, 4),
    level: 7,
    hp: 84,
    maxHp: 84,
    direction: 'left',
  };

  return [...allies, jadeite, gargoyle, specterTop, specterBot];
}

export const CHAPTER6_ACT1_SCRIPT: readonly Chapter5DialogueLine[] = [
  {
    speaker: 'Narrador',
    text: 'No Parque de Tóquio, os 7 Cristais Arco-Íris despertam em volta do Círculo de Runas, tingindo o portal para Magix com um prisma dourado e violeta.',
    effect: 'constellation',
  },
  {
    speaker: 'Tuxedo Mask',
    speakerTemplateId: 'tuxedo_mask',
    text: 'Finalmente chegamos a tempo! A partir de hoje, não lutarei mais apenas das sombras — estou ao lado de vocês para proteger os Cristais Arco-Íris!',
    effect: 'rose_block',
  },
  {
    speaker: 'Jadeite',
    speakerTemplateId: 'jadeite',
    text: 'Tolices! Com o poder dos Cristais Arco-Íris e da Torre Nebulosa, abriremos a fenda definitiva entre Tóquio e Magix!',
    effect: 'nephrite_appear',
  },
  {
    speaker: 'Sailor Moon',
    speakerTemplateId: 'sailor_moon',
    text: 'Vamos proteger o portal e conquistar a Chave de Luz de Tóquio! Com Tuxedo Mask na equipe, nenhuma barreira vai nos deter!',
  },
];

export const CHAPTER6_ACT2_SCRIPT: readonly Chapter5DialogueLine[] = [
  {
    speaker: 'Tuxedo Mask',
    speakerTemplateId: 'tuxedo_mask',
    text: 'Os Cristais Arco-Íris estão a salvo! A Chave de Luz de Tóquio brilha em nossas mãos — conte comigo em todas as próximas batalhas na Seleção de Equipe!',
    effect: 'ring_glow',
  },
  {
    speaker: 'Narrador',
    text: 'Tuxedo Mask foi desbloqueado permanentemente como personagem jogável! Capítulo 6 concluído!',
  },
];
