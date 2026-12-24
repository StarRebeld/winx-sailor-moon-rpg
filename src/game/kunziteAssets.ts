import { KUNZITE_ASSETS } from '../config/assetRegistry';
import type { Skill } from './types';

export const KUNZITE_SHEET_CACHE_KEY = 'kunzite_sheet_4x4';
export const KUNZITE_VFX_CACHE_KEY = 'kunzite_vfx_4x4';
export const KUNZITE_GRID_ROWS = 4;
export const KUNZITE_GRID_COLS = 4;

/**
 * Canto inferior direito (Linha 4, Coluna 4) da folha 4×4 do Kunzite:
 * Retrato de diálogo emoldurado.
 */
export const KUNZITE_PORTRAIT_CELL_INDEX = 15;

/**
 * Poses oficiais da sprite sheet 4×4 do Kunzite ('assets/sprites/kunzite_sheet.png'):
 * - Linha 1 (frames 0–3): Idle em combate
 * - Linha 2 (frames 0–3): Movimento no grid
 * - Linha 3:
 *   • Frame 0 (idx 8): conjuração (esfera negra)
 *   • Frame 1 (idx 9): guarda de espada
 *   • Frame 2 (idx 10): corte energético
 *   • Frame 3 (idx 11): disparo com a mão
 * - Linha 4:
 *   • Frame 0 (idx 12): dano
 *   • Frame 1 (idx 13): derrotado/ajoelhado (também usado antes da dissolução SNES de 400ms)
 */
export type KunziteCombatPose =
  | 'idle'
  | 'walk'
  | 'cast_orb'
  | 'guard'
  | 'slash'
  | 'shot'
  | 'damage'
  | 'defeat';

export function resolveKunziteCombatFrameIndex(
  pose: KunziteCombatPose,
  timeSec = 0
): number {
  switch (pose) {
    case 'idle':
      return Math.floor(Math.max(0, timeSec) * 4.2) % 4;
    case 'walk':
      return 4 + (Math.floor(Math.max(0, timeSec) * 7.5) % 4);
    case 'cast_orb':
      return 8;
    case 'guard':
      return 9;
    case 'slash':
      return 10;
    case 'shot':
      return 11;
    case 'damage':
      return 12;
    case 'defeat':
      return 13;
  }
}

export const KUNZITE_BASIC_ATTACK: Skill = {
  id: 'kunzite_corte_prateado',
  name: 'Corte Prateado',
  iconKey: 'slash',
  mpCost: 0,
  minRange: 1,
  maxRange: 1,
  power: 20,
  type: 'damage',
  damageKind: 'physical',
  isSupreme: false,
  castPose: 'melee',
  projectileId: 'void_orb',
  description: 'Ataque básico (0 MP · Alc 1): golpe físico veloz com a lâmina prateada.',
  quote: 'Sinta o fio da minha espada — Corte Prateado!',
};

export const KUNZITE_SKILLS: readonly Skill[] = [
  {
    id: 'kunzite_lamina_luz_sombria',
    name: 'Lâmina de Luz Sombria',
    iconKey: 'slash',
    mpCost: 15,
    minRange: 1,
    maxRange: 3,
    aoeShape: 'line',
    aoeLength: 3,
    knockbackTiles: 1,
    power: 24,
    type: 'aoe',
    damageKind: 'magical',
    isSupreme: false,
    castPose: 'melee',
    projectileId: 'darcy_suprema_eclipse',
    description: '15 MP · Linha reta (3 quadrados) · Dano mágico cortante e empurra 1 casa para trás.',
    quote: 'Abram caminho — Lâmina de Luz Sombria!',
  },
  {
    id: 'kunzite_esfera_reino_trevas',
    name: 'Esfera do Reino das Trevas',
    iconKey: 'shadow',
    mpCost: 20,
    minRange: 2,
    maxRange: 4,
    power: 32,
    type: 'damage',
    damageKind: 'magical',
    isSupreme: false,
    castPose: 'cast',
    statusEffect: {
      id: 'atk_down_20',
      label: 'ATQ −20%',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: '20 MP · Alc 2–4 (alvo único) · Dano mágico alto + debuff −20% ATQ por 2 turnos.',
    quote: 'Sua força minguará — Esfera do Reino das Trevas!',
  },
  {
    id: 'kunzite_prisao_cristal_negro',
    name: 'Prisão de Cristal Negro',
    iconKey: 'ice',
    mpCost: 25,
    minRange: 2,
    maxRange: 3,
    power: 28,
    type: 'damage',
    damageKind: 'magical',
    isSupreme: false,
    castPose: 'cast',
    statusEffect: {
      id: 'crystal_prison',
      label: 'Prisão de Cristal (MOV=0)',
      kind: 'debuff',
      chance: 1,
      turns: 1,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: '25 MP · Alc 2–3 · Dano mágico + Prisão de Cristal Negro (MOV = 0 por 1 turno).',
    quote: 'Fiquem aprisionadas no abismo — Prisão de Cristal Negro!',
  },
  {
    id: 'kunzite_tempestade_laminas',
    name: 'Tempestade de Lâminas Celestiais',
    iconKey: 'star',
    mpCost: 35,
    minRange: 2,
    maxRange: 3,
    aoeShape: 'cross',
    power: 42,
    type: 'aoe',
    damageKind: 'magical',
    isSupreme: true,
    castPose: 'cast',
    projectileId: 'darcy_suprema_eclipse',
    description:
      'SUPREMA · 35 MP · Alc 2–3 em cruz (+) · Dano mágico alto em área com hit-stop e camera shake.',
    quote: 'Caiam sob o juízo prateado — Tempestade de Lâminas Celestiais!!',
  },
] as const;

export interface KunziteVfxMeta {
  cacheKey: string;
  url: string;
  row: 0 | 1 | 2 | 3;
  mode: 'beam_line' | 'impact';
  size: number;
  durationSec: number;
  hitJuice: 'light' | 'crit' | 'supreme';
}

/**
 * Ligação direta das 4 skills do Kunzite com as 4 linhas da folha 4×4 de VFX ('kunzite_vfx.png'):
 * - Linha 1 (row 0): Lâmina de Luz Sombria
 * - Linha 2 (row 1): Esfera do Reino das Trevas
 * - Linha 3 (row 2): Prisão de Cristal Negro
 * - Linha 4 (row 3): Tempestade de Lâminas Celestiais
 */
export const KUNZITE_VFX_META: Readonly<Record<string, KunziteVfxMeta>> = {
  kunzite_lamina_luz_sombria: {
    cacheKey: KUNZITE_VFX_CACHE_KEY,
    url: KUNZITE_ASSETS.vfxSheetUrl,
    row: 0,
    mode: 'beam_line',
    size: 145,
    durationSec: 0.44,
    hitJuice: 'light',
  },
  kunzite_esfera_reino_trevas: {
    cacheKey: KUNZITE_VFX_CACHE_KEY,
    url: KUNZITE_ASSETS.vfxSheetUrl,
    row: 1,
    mode: 'impact',
    size: 140,
    durationSec: 0.48,
    hitJuice: 'crit',
  },
  kunzite_prisao_cristal_negro: {
    cacheKey: KUNZITE_VFX_CACHE_KEY,
    url: KUNZITE_ASSETS.vfxSheetUrl,
    row: 2,
    mode: 'impact',
    size: 146,
    durationSec: 0.52,
    hitJuice: 'crit',
  },
  kunzite_tempestade_laminas: {
    cacheKey: KUNZITE_VFX_CACHE_KEY,
    url: KUNZITE_ASSETS.vfxSheetUrl,
    row: 3,
    mode: 'impact',
    size: 172,
    durationSec: 0.62,
    hitJuice: 'supreme',
  },
};

export function resolveKunziteVfxMeta(skillId: string | undefined): KunziteVfxMeta | null {
  if (!skillId) return null;
  return KUNZITE_VFX_META[skillId] ?? null;
}

/**
 * Sequência exata de poses da Linha 3 para cada ação do Kunzite:
 * - Corte Prateado (0 MP) / Lâmina de Luz Sombria (15 MP): ['slash'] (Frame 2)
 * - Esfera do Reino das Trevas (20 MP): ['cast_orb'] (Frame 0)
 * - Prisão de Cristal Negro (25 MP): ['shot'] (Frame 3)
 * - Tempestade de Lâminas Celestiais (35 MP): ['cast_orb', 'shot'] (Frame 0 -> Frame 3)
 */
export function resolveKunzitePoseSequenceForSkill(
  skillId: string | undefined
): readonly KunziteCombatPose[] {
  switch (skillId) {
    case 'kunzite_corte_prateado':
    case 'kunzite_lamina_luz_sombria':
      return ['slash'];
    case 'kunzite_esfera_reino_trevas':
      return ['cast_orb'];
    case 'kunzite_prisao_cristal_negro':
      return ['shot'];
    case 'kunzite_tempestade_laminas':
      return ['cast_orb', 'shot'];
    default:
      return ['slash'];
  }
}
