import {
  CH4_SCENE2_ASSETS,
  EXPLORE_4X4_GREEN_ASSETS,
  EXPLORE_4X4_SPECIALISTS_ASSETS,
  HIKAWA_TEMPLE_ASSETS,
  TRANSFORM_ASSETS,
} from '../config/assetRegistry';
import type { Direction, PortraitMood } from './types';

/**
 * Mapeamento estrito das folhas 4x4 top-down em fundo verde (#00FF00):
 * Linha 0: Baixo (frente) | Linha 1: Esquerda | Linha 2: Direita | Linha 3: Cima (costas)
 * Coluna 0: Idle | Colunas 1..3: ciclo suave de caminhada (3 quadros)
 */
export const EXPLORE_4X4_DIRECTION_ROWS: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

/**
 * Retorna o índice linear (0..15) na grade 4x4 para uma direção e passo de caminhada.
 * walkStep === 0 retorna o quadro parado (coluna 0); valores positivos ciclam suavemente 1 → 2 → 3.
 */
export function getExplore4x4FrameIndex(direction: Direction, walkStep: number): number {
  const row = EXPLORE_4X4_DIRECTION_ROWS[direction] ?? 0;
  if (!Number.isFinite(walkStep) || walkStep <= 0) {
    return row * 4;
  }
  const col = 1 + (Math.floor(walkStep) % 3);
  return row * 4 + col;
}

/**
 * Resolve a direção top-down (down, left, right, up) a partir de um deslocamento (dx, dy).
 */
export function resolveExploreDirection(
  dx: number,
  dy: number,
  fallback: Direction = 'down'
): Direction {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
    return fallback;
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

export type Explore4x4CivilId =
  | 'minako_civil'
  | 'bloom_civil'
  | 'flora_civil'
  | 'rei_civil'
  | 'musa_civil';

export interface Explore4x4CivilEntry {
  templateId: Explore4x4CivilId;
  cacheKey: string;
  name: string;
  sheetUrl: string;
  accentColor: string;
}

/**
 * Registro único das 5 folhas 4×4 top-down em fundo verde (#00FF00) para exploração livre.
 */
export const EXPLORE_4X4_CIVIL_ROSTER: readonly Explore4x4CivilEntry[] = [
  {
    templateId: 'minako_civil',
    cacheKey: 'explore_4x4_minako',
    name: 'Minako',
    sheetUrl: EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl,
    accentColor: '#F59E0B',
  },
  {
    templateId: 'bloom_civil',
    cacheKey: 'explore_4x4_bloom',
    name: 'Bloom',
    sheetUrl: EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl,
    accentColor: '#0EA5E9',
  },
  {
    templateId: 'flora_civil',
    cacheKey: 'explore_4x4_flora',
    name: 'Flora',
    sheetUrl: EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl,
    accentColor: '#EC4899',
  },
  {
    templateId: 'rei_civil',
    cacheKey: 'explore_4x4_rei',
    name: 'Rei Hino',
    sheetUrl: EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl,
    accentColor: '#DC2626',
  },
  {
    templateId: 'musa_civil',
    cacheKey: 'explore_4x4_musa',
    name: 'Musa',
    sheetUrl: EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl,
    accentColor: '#E11D48',
  },
] as const;

export type Explore4x4SpecialistId = 'brandon' | 'sky' | 'timmy' | 'riven';

export interface Explore4x4SpecialistEntry {
  templateId: Explore4x4SpecialistId;
  cacheKey: string;
  name: string;
  sheetUrl: string;
  accentColor: string;
}

/**
 * Registro oficial das 4 folhas 4×4 top-down em fundo verde (#00FF00) dos Especialistas da Fonte Rubra.
 * Ordem das linhas: 0=down, 1=left, 2=right, 3=up | Coluna 0=idle, Colunas 1..3=caminhada suave.
 */
export const EXPLORE_4X4_SPECIALISTS_ROSTER: readonly Explore4x4SpecialistEntry[] = [
  {
    templateId: 'brandon',
    cacheKey: 'explore_4x4_brandon',
    name: 'Brandon',
    sheetUrl: EXPLORE_4X4_SPECIALISTS_ASSETS.brandonUrl,
    accentColor: '#34D399',
  },
  {
    templateId: 'sky',
    cacheKey: 'explore_4x4_sky',
    name: 'Sky',
    sheetUrl: EXPLORE_4X4_SPECIALISTS_ASSETS.skyUrl,
    accentColor: '#38BDF8',
  },
  {
    templateId: 'timmy',
    cacheKey: 'explore_4x4_timmy',
    name: 'Timmy',
    sheetUrl: EXPLORE_4X4_SPECIALISTS_ASSETS.timmyUrl,
    accentColor: '#60A5FA',
  },
  {
    templateId: 'riven',
    cacheKey: 'explore_4x4_riven',
    name: 'Riven',
    sheetUrl: EXPLORE_4X4_SPECIALISTS_ASSETS.rivenUrl,
    accentColor: '#C084FC',
  },
] as const;

export const ALL_EXPLORE_4X4_ROSTER: readonly (Explore4x4CivilEntry | Explore4x4SpecialistEntry)[] = [
  ...EXPLORE_4X4_CIVIL_ROSTER,
  ...EXPLORE_4X4_SPECIALISTS_ROSTER,
];

export const CROWN_BASEMENT_TITLE = 'CAPÍTULO 4 — THE CROWN BASEMENT';
export const CROWN_BASEMENT_SUBTITLE = 'Alerta Duplo na Base Secreta';
export const CROWN_BASEMENT_NEXT_SCENE_TITLE = 'Capítulo 4 — Cena 2: Templo Hikawa';
export const CH4_BASEMENT_DONE_KEY = 'winx_sm_ch4_basement_done';

export const CROWN_BASEMENT_ASSETS = {
  bgUrl: CH4_SCENE2_ASSETS.secretBaseBgUrl,
  sheet1Url: './assets/aistudio/image_8331c593-555f-4fc6-adcb-f93ff45e031d_8233a0c5.jpg',
  sheet2Url: './assets/aistudio/image_5a47171f-8379-4657-a747-4c3871b0099a_c935c7b7.jpg',
} as const;

export type BasementActorId =
  | 'minako'
  | 'flora'
  | 'makoto'
  | 'stella'
  | 'tecna'
  | 'bunny'
  | 'ami'
  | 'bloom'
  | 'luna'
  | 'artemis';

export type BasementPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'talk'
  | 'react'
  | 'jump'
  | 'think'
  | 'computer'
  | 'fist';

export type ReactionIconKind = '!' | '?' | 'heart' | 'star';

export type CrownBasementAct = 1 | 2 | 3;

export type CrownBasementEffect =
  | 'arrival_walk'
  | 'red_alert_run'
  | 'luna_jump_console'
  | 'group_exit_run';

export interface BasementCellSpec {
  sheet: 1 | 2;
  row: number;
  col: number;
}

export interface BasementActorDefinition {
  id: BasementActorId;
  name: string;
  templateId: string;
  /** Natural horizontal orientation of non-idle frames inside the source sheet */
  naturalFacing: 'left' | 'right';
  /** Target pixel render height on the 1280x720 stage */
  displayHeight: number;
  /** Resting positions for the reunion layout on the open blue floor */
  homeX: number;
  homeY: number;
  /** Entry spawn position for actors arriving in Act 1 */
  entryX?: number;
  entryY?: number;
  /** Terminal work position for actors sprinting to the console in Act 2 */
  terminalX?: number;
  terminalY?: number;
  frames: Record<BasementPose, BasementCellSpec>;
}

/**
 * Exact 4x4 grid mapping for both green-screen (#00FF00) civilian sheets.
 * Folha 1: Minako (R0), Flora (R1), Makoto (R2), Stella (R3 C0-C1), Tecna (R3 C2-C3)
 * Folha 2: Bunny (R0), Ami (R1), Bloom (R2), Luna (R3 C0-C1), Artemis (R3 C2-C3)
 */
export const CROWN_BASEMENT_ACTORS: Record<BasementActorId, BasementActorDefinition> = {
  minako: {
    id: 'minako',
    name: 'Minako Aino',
    templateId: 'minako_civil',
    naturalFacing: 'right',
    displayHeight: 112,
    homeX: 430,
    homeY: 462,
    entryX: 196,
    entryY: 545,
    frames: {
      idle: { sheet: 1, row: 0, col: 0 },
      walk: { sheet: 1, row: 0, col: 1 },
      run: { sheet: 1, row: 0, col: 1 },
      talk: { sheet: 1, row: 0, col: 2 }, // mão na cintura
      react: { sheet: 1, row: 0, col: 3 }, // paz e amor / piscadinha
      jump: { sheet: 1, row: 0, col: 3 },
      think: { sheet: 1, row: 0, col: 2 },
      computer: { sheet: 1, row: 0, col: 2 },
      fist: { sheet: 1, row: 0, col: 3 },
    },
  },
  flora: {
    id: 'flora',
    name: 'Flora',
    templateId: 'flora_civil',
    naturalFacing: 'right',
    displayHeight: 110,
    homeX: 525,
    homeY: 492,
    entryX: 248,
    entryY: 572,
    frames: {
      idle: { sheet: 1, row: 1, col: 0 },
      walk: { sheet: 1, row: 1, col: 1 },
      run: { sheet: 1, row: 1, col: 1 },
      talk: { sheet: 1, row: 1, col: 2 }, // conversando sorrindo
      react: { sheet: 1, row: 1, col: 3 }, // mãos no peito / apreensiva
      jump: { sheet: 1, row: 1, col: 2 },
      think: { sheet: 1, row: 1, col: 3 },
      computer: { sheet: 1, row: 1, col: 2 },
      fist: { sheet: 1, row: 1, col: 2 },
    },
  },
  makoto: {
    id: 'makoto',
    name: 'Makoto Kino',
    templateId: 'makoto_civil',
    naturalFacing: 'right',
    displayHeight: 118,
    homeX: 835,
    homeY: 468,
    frames: {
      idle: { sheet: 1, row: 2, col: 0 },
      walk: { sheet: 1, row: 2, col: 1 },
      run: { sheet: 1, row: 2, col: 1 }, // corrida dinâmica
      talk: { sheet: 1, row: 2, col: 2 },
      react: { sheet: 1, row: 2, col: 3 },
      jump: { sheet: 1, row: 2, col: 1 },
      think: { sheet: 1, row: 2, col: 0 },
      computer: { sheet: 1, row: 2, col: 0 },
      fist: { sheet: 1, row: 2, col: 3 }, // punho cerrado pronto para ação
    },
  },
  stella: {
    id: 'stella',
    name: 'Stella',
    templateId: 'stella_civil',
    naturalFacing: 'right',
    displayHeight: 112,
    homeX: 922,
    homeY: 432,
    frames: {
      idle: { sheet: 1, row: 3, col: 0 },
      walk: { sheet: 1, row: 3, col: 0 },
      run: { sheet: 1, row: 3, col: 1 },
      talk: { sheet: 1, row: 3, col: 1 }, // rindo/gesticulando
      react: { sheet: 1, row: 3, col: 1 },
      jump: { sheet: 1, row: 3, col: 1 },
      think: { sheet: 1, row: 3, col: 0 },
      computer: { sheet: 1, row: 3, col: 0 },
      fist: { sheet: 1, row: 3, col: 0 },
    },
  },
  tecna: {
    id: 'tecna',
    name: 'Tecna',
    templateId: 'tecna_civil',
    naturalFacing: 'right',
    displayHeight: 110,
    homeX: 742,
    homeY: 368,
    terminalX: 726,
    terminalY: 280,
    frames: {
      idle: { sheet: 1, row: 3, col: 2 },
      walk: { sheet: 1, row: 3, col: 3 },
      run: { sheet: 1, row: 3, col: 3 },
      talk: { sheet: 1, row: 3, col: 3 },
      react: { sheet: 1, row: 3, col: 2 },
      jump: { sheet: 1, row: 3, col: 2 },
      think: { sheet: 1, row: 3, col: 2 },
      computer: { sheet: 1, row: 3, col: 3 }, // segurando tablet / analisando
      fist: { sheet: 1, row: 3, col: 2 },
    },
  },
  bunny: {
    id: 'bunny',
    name: 'Bunny Tsukino',
    templateId: 'bunny_civil',
    naturalFacing: 'right',
    displayHeight: 112,
    homeX: 642,
    homeY: 422,
    frames: {
      idle: { sheet: 2, row: 0, col: 0 },
      walk: { sheet: 2, row: 0, col: 1 },
      run: { sheet: 2, row: 0, col: 1 },
      talk: { sheet: 2, row: 0, col: 2 },
      react: { sheet: 2, row: 0, col: 2 },
      jump: { sheet: 2, row: 0, col: 2 }, // pulando feliz
      think: { sheet: 2, row: 0, col: 3 }, // mão no queixo pensando
      computer: { sheet: 2, row: 0, col: 3 },
      fist: { sheet: 2, row: 0, col: 2 },
    },
  },
  ami: {
    id: 'ami',
    name: 'Ami Mizuno',
    templateId: 'ami_civil',
    naturalFacing: 'right',
    displayHeight: 108,
    homeX: 540,
    homeY: 368,
    terminalX: 565,
    terminalY: 280,
    frames: {
      idle: { sheet: 2, row: 1, col: 0 },
      walk: { sheet: 2, row: 1, col: 1 },
      run: { sheet: 2, row: 1, col: 1 },
      talk: { sheet: 2, row: 1, col: 3 }, // apontando/explicando
      react: { sheet: 2, row: 1, col: 3 },
      jump: { sheet: 2, row: 1, col: 3 },
      think: { sheet: 2, row: 1, col: 2 },
      computer: { sheet: 2, row: 1, col: 2 }, // digitando no computador/laptop
      fist: { sheet: 2, row: 1, col: 3 },
    },
  },
  bloom: {
    id: 'bloom',
    name: 'Bloom',
    templateId: 'bloom_civil',
    naturalFacing: 'right',
    displayHeight: 112,
    homeX: 462,
    homeY: 416,
    entryX: 164,
    entryY: 505,
    frames: {
      idle: { sheet: 2, row: 2, col: 0 },
      walk: { sheet: 2, row: 2, col: 1 },
      run: { sheet: 2, row: 2, col: 1 }, // corrida dinâmica
      talk: { sheet: 2, row: 2, col: 2 },
      react: { sheet: 2, row: 2, col: 3 },
      jump: { sheet: 2, row: 2, col: 1 },
      think: { sheet: 2, row: 2, col: 0 },
      computer: { sheet: 2, row: 2, col: 2 },
      fist: { sheet: 2, row: 2, col: 3 }, // punho cerrado determinado
    },
  },
  luna: {
    id: 'luna',
    name: 'Luna',
    templateId: 'luna',
    naturalFacing: 'right',
    displayHeight: 58,
    homeX: 678,
    homeY: 368,
    terminalX: 650,
    terminalY: 248, // em cima do console central!
    frames: {
      idle: { sheet: 2, row: 3, col: 0 },
      walk: { sheet: 2, row: 3, col: 1 },
      run: { sheet: 2, row: 3, col: 1 },
      talk: { sheet: 2, row: 3, col: 0 },
      react: { sheet: 2, row: 3, col: 1 },
      jump: { sheet: 2, row: 3, col: 1 }, // pulando sobre o console
      think: { sheet: 2, row: 3, col: 0 },
      computer: { sheet: 2, row: 3, col: 0 },
      fist: { sheet: 2, row: 3, col: 1 },
    },
  },
  artemis: {
    id: 'artemis',
    name: 'Artemis',
    templateId: 'artemis',
    naturalFacing: 'right',
    displayHeight: 58,
    homeX: 376,
    homeY: 484,
    entryX: 132,
    entryY: 572,
    frames: {
      idle: { sheet: 2, row: 3, col: 2 },
      walk: { sheet: 2, row: 3, col: 3 },
      run: { sheet: 2, row: 3, col: 3 },
      talk: { sheet: 2, row: 3, col: 2 },
      react: { sheet: 2, row: 3, col: 3 },
      jump: { sheet: 2, row: 3, col: 3 },
      think: { sheet: 2, row: 3, col: 2 },
      computer: { sheet: 2, row: 3, col: 2 },
      fist: { sheet: 2, row: 3, col: 3 },
    },
  },
};

export const CROWN_BASEMENT_ACTOR_ORDER: BasementActorId[] = [
  'bunny',
  'ami',
  'makoto',
  'minako',
  'bloom',
  'stella',
  'flora',
  'tecna',
  'luna',
  'artemis',
];

export const CROWN_BASEMENT_ACT_LABELS: Record<CrownBasementAct, string> = {
  1: 'Ato 1 · Chegada ao Porão do The Crown',
  2: 'Ato 2 · Alerta no Computador Central',
  3: 'Ato 3 · Saída para o Templo Hikawa',
};

export interface CrownBasementBeat {
  id: string;
  act: CrownBasementAct;
  speaker: BasementActorId;
  speakerName: string;
  speakerTitle: string;
  mood: PortraitMood;
  pose: BasementPose;
  /** Who the speaker turns to face */
  faceTarget?: BasementActorId | 'console' | 'exit';
  reactionIcon?: ReactionIconKind;
  text: string;
  effect?: CrownBasementEffect;
}

export const CROWN_BASEMENT_SCRIPT: CrownBasementBeat[] = [
  // ===== ATO 1 — CHEGADA AO PORÃO DO THE CROWN =====
  {
    id: 'cb_a1_bunny',
    act: 1,
    speaker: 'bunny',
    speakerName: 'Bunny Tsukino',
    speakerTitle: 'Guardiã do Amor e da Justiça',
    mood: 'neutral',
    pose: 'jump',
    faceTarget: 'minako',
    reactionIcon: 'heart',
    text: 'Minako! Bloom! Flora! Vocês conseguiram salvar a mãe da Naru!',
    effect: 'arrival_walk',
  },
  {
    id: 'cb_a1_flora',
    act: 1,
    speaker: 'flora',
    speakerName: 'Flora',
    speakerTitle: 'Fada da Natureza',
    mood: 'neutral',
    pose: 'talk',
    faceTarget: 'bunny',
    text: 'Sim! E com a ajuda da Sailor V, purificamos toda a energia sombria daquela loja.',
  },
  {
    id: 'cb_a1_minako',
    act: 1,
    speaker: 'minako',
    speakerName: 'Minako Aino',
    speakerTitle: 'Estudante · Guardiã de Vênus',
    mood: 'neutral',
    pose: 'talk',
    faceTarget: 'bunny',
    reactionIcon: 'star',
    text: 'Claro! Onde há injustiça, a grande Sailor V sempre aparece na hora certa!',
  },
  {
    id: 'cb_a1_stella',
    act: 1,
    speaker: 'stella',
    speakerName: 'Stella',
    speakerTitle: 'Fada do Sol Reluzente',
    mood: 'neutral',
    pose: 'talk',
    faceTarget: 'flora',
    text: 'Agora só falta encontrar a Musa para o nosso grupo ficar completo!',
  },

  // ===== ATO 2 — ALERTA NO COMPUTADOR CENTRAL E REVELAÇÃO =====
  {
    id: 'cb_a2_tecna',
    act: 2,
    speaker: 'tecna',
    speakerName: 'Tecna',
    speakerTitle: 'Fada da Tecnologia',
    mood: 'battle',
    pose: 'computer',
    faceTarget: 'bunny',
    reactionIcon: '!',
    text: 'Atenção! O radar dimensional acabou de captar um pico duplo de energia na zona sul de Tóquio!',
    effect: 'red_alert_run',
  },
  {
    id: 'cb_a2_ami',
    act: 2,
    speaker: 'ami',
    speakerName: 'Ami Mizuno',
    speakerTitle: 'Guardiã da Água e da Sabedoria',
    mood: 'battle',
    pose: 'computer',
    faceTarget: 'bunny',
    text: 'Uma assinatura pertence a uma fada de Magix... e a outra vem de um templo antigo, com uma forte energia espiritual de fogo!',
  },
  {
    id: 'cb_a2_bunny',
    act: 2,
    speaker: 'bunny',
    speakerName: 'Bunny Tsukino',
    speakerTitle: 'Guardiã do Amor e da Justiça',
    mood: 'damage',
    pose: 'think',
    faceTarget: 'luna',
    reactionIcon: '?',
    text: 'Um templo... espera aí! Eu me lembro de ter visto uma menina de cabelos longos e escuros em um templo anos atrás, mas não consigo lembrar quem é...',
  },
  {
    id: 'cb_a2_luna',
    act: 2,
    speaker: 'luna',
    speakerName: 'Luna',
    speakerTitle: 'Gata Guardiã da Lua',
    mood: 'cutin',
    pose: 'jump',
    faceTarget: 'bunny',
    reactionIcon: '!',
    text: 'Essa garota é a Sailor Mars, Bunny! E pelo nível dessa oscilação sombria, tanto ela quanto a fada estão em perigo agora mesmo!',
    effect: 'luna_jump_console',
  },
  {
    id: 'cb_a2_bloom',
    act: 2,
    speaker: 'bloom',
    speakerName: 'Bloom',
    speakerTitle: 'Fada da Chama do Dragão',
    mood: 'battle',
    pose: 'fist',
    faceTarget: 'stella',
    text: 'Essa assinatura de Magix só pode ser a Musa! Precisamos ir até lá ajudar a Musa imediatamente!',
  },

  // ===== ATO 3 — SAÍDA ANIMADA PARA O TEMPLO HIKAWA =====
  {
    id: 'cb_a3_makoto',
    act: 3,
    speaker: 'makoto',
    speakerName: 'Makoto Kino',
    speakerTitle: 'Guardiã do Trovão e da Coragem',
    mood: 'battle',
    pose: 'fist',
    faceTarget: 'exit',
    text: 'Então não vamos perder nem um segundo! Vamos!',
    effect: 'group_exit_run',
  },
];

export const CROWN_BASEMENT_EXIT_POINT = { x: 205, y: 565 } as const;

export const CROWN_BASEMENT_JOURNAL_TEMPLATE_IDS = [
  'bunny_civil',
  'ami_civil',
  'makoto_civil',
  'minako_civil',
  'bloom_civil',
  'stella_civil',
  'flora_civil',
  'tecna_civil',
  'luna',
  'artemis',
];

/**
 * Resolves whether a sprite needs horizontal flipping to face targetX.
 */
export function resolveActorFacingFlip(
  actorX: number,
  targetX: number,
  naturalFacing: 'left' | 'right' = 'right'
): boolean {
  if (Math.abs(targetX - actorX) < 6) return false;
  const wantRight = targetX > actorX;
  return naturalFacing === 'right' ? !wantRight : wantRight;
}

/**
 * Strict neon green-screen (#00FF00) detector that strips pure chroma green
 * (with JPEG drift tolerance) while strictly protecting Makoto's forest-green
 * skirt/eyes, Flora's green eyes, Stella's lime-yellow top/sandals, and Tecna's
 * lime armband.
 */
export function isChromaGreenBackgroundPixel(r: number, g: number, b: number): boolean {
  const maxRB = r > b ? r : b;
  const excess = g - maxRB;
  // Pure #00FF00 has excess ≈ 255. Even heavy JPEG bleed stays >= 98 while g >= 165.
  // Makoto skirt: g-r ≈ 40-60; Stella lime top: g-r ≈ 30-72; Flora eyes: g-r ≈ 30-55.
  return g >= 165 && excess >= 98;
}

/**
 * Slightly broader edge-only halo detector for flood-fill starting from cell borders.
 */
export function isChromaGreenHaloPixel(r: number, g: number, b: number): boolean {
  const maxRB = r > b ? r : b;
  const excess = g - maxRB;
  return g >= 138 && excess >= 78 && r <= 120 && b <= 120;
}

/**
 * Cleans green-screen (#00FF00) background from raw RGBA pixels in place:
 * 1) Flood-fill from all 4 outer edges using the halo detector (removes edge green + soft anti-aliased edges).
 * 2) Remove isolated enclosed neon-green pockets (e.g., loops between hair, arms, legs, and tails)
 *    using the strict neon detector so green clothing/eyes stay 100% opaque.
 * 3) Apply gentle 1px spill desaturation on opaque border pixels adjacent to transparency
 *    so dark outlines never carry a green fringe against the blue Crown Basement background.
 */
export function applyGreenScreenChromaKeyRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const total = width * height;
  if (total <= 0) return;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (isChromaGreenHaloPixel(data[p], data[p + 1], data[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed flood fill from all 4 cell edges
  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    data[p + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    tryEnqueue(x - 1, y);
    tryEnqueue(x + 1, y);
    tryEnqueue(x, y - 1);
    tryEnqueue(x, y + 1);
  }

  // Pass 2: strip strictly neon #00FF00 enclosed pockets (between legs, hair strands, arms, curled tail)
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (data[p + 3] === 0) continue;
    if (isChromaGreenBackgroundPixel(data[p], data[p + 1], data[p + 2])) {
      data[p + 3] = 0;
    }
  }

  // Pass 3: 1px spill suppression + anti-aliased fringe feathering adjacent to transparent pixels
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;

      const touchesTransparent =
        (x > 0 && data[(idx - 1) * 4 + 3] === 0) ||
        (x < width - 1 && data[(idx + 1) * 4 + 3] === 0) ||
        (y > 0 && data[(idx - width) * 4 + 3] === 0) ||
        (y < height - 1 && data[(idx + width) * 4 + 3] === 0);

      if (!touchesTransparent) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      // Strictly protect cyan/teal capes and eyes (high blue channel relative to red, close to or above green)
      if (b >= 90 && b - r >= 25 && g - b <= 38) continue;
      const maxRB = r > b ? r : b;
      const excess = g - maxRB;

      if (excess >= 58 && g >= 115) {
        // Strong green halo pixel right against background -> knock out cleanly
        data[p + 3] = 0;
      } else if (excess >= 16) {
        // Mild spill along black/dark outline -> clamp green channel cleanly
        data[p + 1] = Math.min(g, maxRB + 10);
      }
    }
  }
}

// =====================================================================
// DETAILED 6-FRAME TRANSFORMATIONS (Minako → Sailor Venus, Bloom, Flora)
// Wing-safe green-screen (#00FF00) chroma key preserving pastel green wings & eyes
// =====================================================================

export type DetailedTransformHeroId =
  | 'sailor_venus'
  | 'bloom_winx'
  | 'flora_winx'
  | 'sailor_mars'
  | 'musa_winx';

export type ExtendedHeroAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'combat_idle'
  | 'combat_dash'
  | 'skill_cast'
  | 'attack';

export const DETAILED_TRANSFORM_ASSETS = {
  venusTransformUrl: './assets/aistudio/image_8eed804a-ce4e-472f-9615-d23673d29811_07a22d4b.jpg',
  winxTransformUrl: './assets/aistudio/image_625a1798-809c-46d5-8c74-1b6355f6aa21_aaf8cb31.jpg',
} as const;

export interface DetailedTransformSequenceDef {
  id: DetailedTransformHeroId;
  cacheKey: string;
  sheetUrl: string;
  rows: number;
  cols: number;
  rowIndex: number;
  heroName: string;
  title: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  sparkleColor: string;
  particleKind: 'star' | 'flame' | 'petal' | 'note';
  frameCount: 6;
}

export const DETAILED_TRANSFORM_SEQUENCES: Record<
  DetailedTransformHeroId,
  DetailedTransformSequenceDef
> = {
  sailor_venus: {
    id: 'sailor_venus',
    cacheKey: 'ch4_transform_venus_6f',
    sheetUrl: DETAILED_TRANSFORM_ASSETS.venusTransformUrl,
    rows: 1,
    cols: 6,
    rowIndex: 0,
    heroName: 'Sailor Vênus',
    title: 'Poder do Planeta Vênus!',
    subtitle: 'Minako Aino → Sailor Vênus',
    primaryColor: '#FACC15',
    secondaryColor: '#FB923C',
    sparkleColor: '#FEF9C3',
    particleKind: 'star',
    frameCount: 6,
  },
  bloom_winx: {
    id: 'bloom_winx',
    cacheKey: 'ch4_transform_bloom_6f',
    sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl,
    rows: 2,
    cols: 6,
    rowIndex: 0,
    heroName: 'Bloom · Magic Winx',
    title: 'Chama do Dragão!',
    subtitle: 'Bloom → Magic Winx (1ª Temp.)',
    primaryColor: '#38BDF8',
    secondaryColor: '#F97316',
    sparkleColor: '#E0F2FE',
    particleKind: 'flame',
    frameCount: 6,
  },
  flora_winx: {
    id: 'flora_winx',
    cacheKey: 'ch4_transform_flora_6f',
    sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl,
    rows: 2,
    cols: 6,
    rowIndex: 1,
    heroName: 'Flora · Magic Winx',
    title: 'Poder da Natureza!',
    subtitle: 'Flora → Magic Winx (1ª Temp.)',
    primaryColor: '#F472B6',
    secondaryColor: '#4ADE80',
    sparkleColor: '#DCFCE7',
    particleKind: 'petal',
    frameCount: 6,
  },
  sailor_mars: {
    id: 'sailor_mars',
    cacheKey: 'ch4_transform_mars_6f',
    sheetUrl: HIKAWA_TEMPLE_ASSETS.transformSheetUrl,
    rows: 2,
    cols: 6,
    rowIndex: 0,
    heroName: 'Sailor Mars',
    title: 'Mars Power, Make Up!',
    subtitle: 'Rei Hino → Sailor Mars',
    primaryColor: '#EF4444',
    secondaryColor: '#FB923C',
    sparkleColor: '#FEF08A',
    particleKind: 'flame',
    frameCount: 6,
  },
  musa_winx: {
    id: 'musa_winx',
    cacheKey: 'ch4_transform_musa_6f',
    sheetUrl: HIKAWA_TEMPLE_ASSETS.transformSheetUrl,
    rows: 2,
    cols: 6,
    rowIndex: 1,
    heroName: 'Musa · Magic Winx',
    title: 'Harmonia da Melodia!',
    subtitle: 'Musa → Magic Winx (1ª Temp.)',
    primaryColor: '#EC4899',
    secondaryColor: '#A855F7',
    sparkleColor: '#A5F3FC',
    particleKind: 'note',
    frameCount: 6,
  },
};

export interface DetailedTransformStep {
  frameIndex: number; // 0..5
  durationMs: number;
  flash: boolean;
  wave: boolean;
  sfx: 'flash' | 'cutin' | 'heal' | 'pair' | null;
}

/**
 * Timed 6-frame progressive transformation schedule (~250ms/frame with radiant 680ms final pose hold).
 */
export function getDetailedTransformSteps(id: DetailedTransformHeroId): DetailedTransformStep[] {
  const accentSfx: 'flash' | 'heal' | 'pair' =
    id === 'flora_winx'
      ? 'heal'
      : id === 'sailor_venus' || id === 'musa_winx'
      ? 'pair'
      : 'flash';
  return [
    { frameIndex: 0, durationMs: 260, flash: true, wave: true, sfx: 'flash' },
    { frameIndex: 1, durationMs: 240, flash: false, wave: true, sfx: null },
    { frameIndex: 2, durationMs: 260, flash: true, wave: true, sfx: 'cutin' },
    { frameIndex: 3, durationMs: 240, flash: false, wave: false, sfx: accentSfx },
    { frameIndex: 4, durationMs: 260, flash: false, wave: true, sfx: null },
    { frameIndex: 5, durationMs: 700, flash: true, wave: true, sfx: 'flash' },
  ];
}

export interface ExtendedPoseSourceRef {
  source: 'civil_sheet' | 'transform_strip';
  sheetUrl: string;
  rows: number;
  cols: number;
  row: number;
  col: number;
}

/**
 * Full 7-state registry (idle, walk, run, combat_idle, combat_dash, skill_cast, attack)
 * unifying the uploaded civil sheets and 6-frame detailed transformation strips.
 */
export const HERO_EXTENDED_STATE_REGISTRIES: Record<
  DetailedTransformHeroId,
  Record<ExtendedHeroAnimState, ExtendedPoseSourceRef>
> = {
  sailor_venus: {
    idle: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl, rows: 4, cols: 4, row: 0, col: 0 },
    walk: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl, rows: 4, cols: 4, row: 0, col: 1 },
    run: { source: 'civil_sheet', sheetUrl: CROWN_BASEMENT_ASSETS.sheet1Url, rows: 4, cols: 4, row: 0, col: 1 },
    combat_idle: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.venusTransformUrl, rows: 1, cols: 6, row: 0, col: 5 },
    combat_dash: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.venusTransformUrl, rows: 1, cols: 6, row: 0, col: 4 },
    skill_cast: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.venusTransformUrl, rows: 1, cols: 6, row: 0, col: 3 },
    attack: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.venusTransformUrl, rows: 1, cols: 6, row: 0, col: 1 },
  },
  bloom_winx: {
    idle: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, rows: 4, cols: 4, row: 0, col: 0 },
    walk: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, rows: 4, cols: 4, row: 0, col: 1 },
    run: { source: 'civil_sheet', sheetUrl: CROWN_BASEMENT_ASSETS.sheet2Url, rows: 4, cols: 4, row: 2, col: 1 },
    combat_idle: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 0, col: 5 },
    combat_dash: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 0, col: 4 },
    skill_cast: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 0, col: 3 },
    attack: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 0, col: 1 },
  },
  flora_winx: {
    idle: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl, rows: 4, cols: 4, row: 0, col: 0 },
    walk: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl, rows: 4, cols: 4, row: 0, col: 1 },
    run: { source: 'civil_sheet', sheetUrl: CROWN_BASEMENT_ASSETS.sheet1Url, rows: 4, cols: 4, row: 1, col: 1 },
    combat_idle: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 1, col: 5 },
    combat_dash: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 1, col: 4 },
    skill_cast: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 1, col: 3 },
    attack: { source: 'transform_strip', sheetUrl: DETAILED_TRANSFORM_ASSETS.winxTransformUrl, rows: 2, cols: 6, row: 1, col: 1 },
  },
  sailor_mars: {
    idle: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl, rows: 4, cols: 4, row: 0, col: 0 },
    walk: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl, rows: 4, cols: 4, row: 0, col: 1 },
    run: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 0, col: 2 },
    combat_idle: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 1, col: 0 },
    combat_dash: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 1, col: 1 },
    skill_cast: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 1, col: 2 },
    attack: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 1, col: 3 },
  },
  musa_winx: {
    idle: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl, rows: 4, cols: 4, row: 0, col: 0 },
    walk: { source: 'civil_sheet', sheetUrl: EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl, rows: 4, cols: 4, row: 0, col: 1 },
    run: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 2, col: 2 },
    combat_idle: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 3, col: 0 },
    combat_dash: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 3, col: 1 },
    skill_cast: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 3, col: 2 },
    attack: { source: 'civil_sheet', sheetUrl: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl, rows: 4, cols: 4, row: 3, col: 3 },
  },
};

/**
 * Wing-safe pure neon #00FF00 detector specifically tuned for transformation sheets:
 * strictly protects Flora's translucent pale mint/lime wings, emerald leaves, green bodice gem,
 * and green eyes while removing pure/JPEG neon chroma background.
 */
export function isChromaGreenTransformBackgroundPixel(
  r: number,
  g: number,
  b: number
): boolean {
  const maxRB = r > b ? r : b;
  const excess = g - maxRB;
  // Flora pastel green wings sit around (165..225, 230..255, 145..205) -> r/b high, excess ~35..75.
  // Pure chroma green #00FF00 (with JPEG drift) stays g>=172, excess>=112, r<=102, b<=102.
  return g >= 172 && excess >= 112 && r <= 102 && b <= 102;
}

/**
 * Even stricter enclosed-pocket detector so pastel wings and glowing green ribbons inside
 * character silhouettes never get punched out.
 */
export function isChromaGreenTransformPocketPixel(
  r: number,
  g: number,
  b: number
): boolean {
  const maxRB = r > b ? r : b;
  const excess = g - maxRB;
  return g >= 188 && excess >= 132 && r <= 72 && b <= 72;
}

/**
 * Processes a green-screen (#00FF00) 6-frame transformation strip in place:
 * 1) Edge-connected BFS flood fill stripping pure/JPEG neon green.
 * 2) Strict enclosed neon-green pocket cleanup (protects Flora's green wings, leaves, and eyes).
 * 3) Soft alpha feathering & gentle despill on 1px border pixels touching transparency.
 */
export function applyGreenScreenTransformChromaKeyRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const total = width * height;
  if (total <= 0) return;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (isChromaGreenTransformBackgroundPixel(data[p], data[p + 1], data[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    tryEnqueue(x - 1, y);
    tryEnqueue(x + 1, y);
    tryEnqueue(x, y - 1);
    tryEnqueue(x, y + 1);
  }

  // Pass 2: remove strictly neon enclosed gaps (between hair, legs, arms) while sparing pastel green wings & leaves
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (data[p + 3] === 0) continue;
    if (isChromaGreenTransformPocketPixel(data[p], data[p + 1], data[p + 2])) {
      data[p + 3] = 0;
    }
  }

  // Pass 3: soft edge feathering + mild green despill only on pixels adjacent to transparent background
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;

      const touchesTransparent =
        (x > 0 && data[(idx - 1) * 4 + 3] === 0) ||
        (x < width - 1 && data[(idx + 1) * 4 + 3] === 0) ||
        (y > 0 && data[(idx - width) * 4 + 3] === 0) ||
        (y < height - 1 && data[(idx + width) * 4 + 3] === 0);

      if (!touchesTransparent) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const maxRB = r > b ? r : b;
      const excess = g - maxRB;

      if (excess >= 116 && g >= 175 && r <= 102 && b <= 102) {
        data[p + 3] = 0;
      } else if (excess >= 102 && g >= 170 && r <= 102 && b <= 102) {
        // Soft anti-aliased edge feathering on true neon-green fringe only
        const fade = Math.max(0.2, 1 - (excess - 102) / 24);
        data[p + 3] = Math.round(data[p + 3] * fade);
        data[p + 1] = Math.min(g, maxRB + 16);
      } else if (excess >= 24 && r <= 110 && b <= 110) {
        data[p + 1] = Math.min(g, maxRB + 14);
      }
    }
  }
}

/**
 * Tight #00FF00 chroma-key tuned for the 4×4 Specialists combat sprite sheet:
 * pure neon background sits strictly within (g >= 180, excess >= 145, r <= 58, b <= 45),
 * preserving 100% of Brandon's glowing green energy sword/slash (b ~ 60..97),
 * Timmy's green-cyan hologram, and all character eyes.
 */
export function isSpecialistPureChromaGreenPixel(
  r: number,
  g: number,
  b: number
): boolean {
  const maxRB = r > b ? r : b;
  const excess = g - maxRB;
  return g >= 180 && excess >= 145 && r <= 58 && b <= 45;
}

export function applySpecialistEmeraldSafeChromaKeyRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const total = width * height;
  if (total <= 0) return;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (isSpecialistPureChromaGreenPixel(data[p], data[p + 1], data[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    tryEnqueue(x - 1, y);
    tryEnqueue(x + 1, y);
    tryEnqueue(x, y - 1);
    tryEnqueue(x, y + 1);
  }

  // Pass 2: remove strictly enclosed pure neon-green pockets between cape/legs/arms
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (data[p + 3] === 0) continue;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxRB = r > b ? r : b;
    if (g >= 205 && g - maxRB >= 165 && r <= 42 && b <= 32) {
      data[p + 3] = 0;
    }
  }

  // Pass 3: very gentle edge fringe cleanup only for pixels touching transparency (spares sword glow & holo)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;

      const touchesTransparent =
        (x > 0 && data[(idx - 1) * 4 + 3] === 0) ||
        (x < width - 1 && data[(idx + 1) * 4 + 3] === 0) ||
        (y > 0 && data[(idx - width) * 4 + 3] === 0) ||
        (y < height - 1 && data[(idx + width) * 4 + 3] === 0);

      if (!touchesTransparent) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const maxRB = r > b ? r : b;
      const excess = g - maxRB;

      if (excess >= 132 && g >= 175 && r <= 56 && b <= 42) {
        data[p + 3] = 0;
      } else if (excess >= 112 && g >= 165 && r <= 58 && b <= 44) {
        const fade = Math.max(0.25, 1 - (excess - 112) / 28);
        data[p + 3] = Math.round(data[p + 3] * fade);
      }
    }
  }
}

export interface FixedGridSplitOverride {
  colSplits?: readonly number[];
  rowSplits?: readonly number[];
  rowColSplits?: readonly (readonly number[])[];
}

export interface StrictGridCellRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface OpaquePixelBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Verified pure-green seam boundaries for green-screen sprite sheets whose artwork
 * has outer horizontal margins or slightly offset columns relative to raw width/cols.
 * All bottom edges preserve 100% of shoes/feet (e.g., Makoto Kino and Bloom).
 */
export const FIXED_GREEN_SHEET_SPLITS: Record<string, FixedGridSplitOverride> = {
  // 1152x864 — 4x4 grid with 136px left/right margins and equal 220px columns (0 border hits)
  cb_sheet1: {
    colSplits: [136, 356, 576, 796, 1016],
    rowSplits: [0, 216, 432, 652, 864],
  },
  // 1152x864 — 4x4 grid with 136px left/right margins and equal 220px columns (y=652 clears Bloom's shoes with 52px gap above Luna/Artemis)
  cb_sheet2: {
    colSplits: [136, 356, 576, 796, 1016],
    rowSplits: [0, 216, 432, 652, 864],
  },
  // 1000x1000 — 4x4 grid with pure-green gaps separating Rei/Mars/Musa rows and attack poses
  hikawa_heroes: {
    colSplits: [60, 277, 488, 697, 980],
    rowSplits: [36, 282, 509, 738, 976],
  },
  // 1000x563 — 2x4 grid with per-row column splits separating Jadeite & Minotauro poses
  hikawa_bosses: {
    colSplits: [0, 235, 477, 712, 1000],
    rowSplits: [0, 282, 563],
    rowColSplits: [
      [0, 230, 454, 674, 1000],
      [0, 240, 500, 751, 1000],
    ],
  },
};

/**
 * Computes strict mathematical fixed-grid cell bounds for a sprite sheet.
 * Applies a small safety inset (default 1.5px) ONLY on internal left/right column seams
 * to prevent neighbor-frame bleed while keeping 100% of the bottom edge intact for feet/shoes.
 */
export function computeStrictGridCellRect(
  sheetW: number,
  sheetH: number,
  rows: number,
  cols: number,
  row: number,
  col: number,
  seamInsetX = 1.5,
  override?: FixedGridSplitOverride
): StrictGridCellRect {
  const safeCols = Math.max(1, cols);
  const safeRows = Math.max(1, rows);
  const rowCols = override?.rowColSplits?.[row] ?? override?.colSplits;
  const colSplits = rowCols && rowCols.length === safeCols + 1 ? rowCols : null;
  const rowSplits =
    override?.rowSplits && override.rowSplits.length === safeRows + 1
      ? override.rowSplits
      : null;

  const x0 = colSplits ? colSplits[col] : (col * sheetW) / safeCols;
  const x1 = colSplits ? colSplits[col + 1] : ((col + 1) * sheetW) / safeCols;
  const y0 = rowSplits ? rowSplits[row] : (row * sheetH) / safeRows;
  const y1 = rowSplits ? rowSplits[row + 1] : ((row + 1) * sheetH) / safeRows;

  const leftInset = col > 0 ? seamInsetX : 0;
  const rightInset = col < safeCols - 1 ? seamInsetX : 0;

  const sx = Math.max(0, Math.min(sheetW - 1, Math.round(x0 + leftInset)));
  const ex = Math.max(sx + 1, Math.min(sheetW, Math.round(x1 - rightInset)));
  const sy = Math.max(0, Math.min(sheetH - 1, Math.floor(y0)));
  const ey = Math.max(sy + 1, Math.min(sheetH, Math.ceil(y1)));

  return {
    sx,
    sy,
    sw: Math.max(1, ex - sx),
    sh: Math.max(1, ey - sy),
  };
}

/**
 * Computes a read-only 1:1 square bust-up portrait crop centered squarely on the
 * character's head, face, and upper shoulders inside a fixed-grid sprite cell.
 */
export function computeFaceCenteredPortraitRect(
  bounds: OpaquePixelBounds | null,
  cellW: number,
  cellH: number
): StrictGridCellRect {
  const safeW = Math.max(1, cellW);
  const safeH = Math.max(1, cellH);

  if (!bounds || bounds.maxX < bounds.minX || bounds.maxY < bounds.minY) {
    const side = Math.min(safeW, safeH);
    return {
      sx: Math.max(0, Math.round((safeW - side) / 2)),
      sy: 0,
      sw: side,
      sh: side,
    };
  }

  const bodyW = bounds.maxX - bounds.minX + 1;
  const bodyH = bounds.maxY - bounds.minY + 1;
  const maxSide = Math.min(safeW, safeH);
  const desiredSide = Math.max(Math.round(bodyH * 0.56), Math.round(bodyW * 0.72));
  const side = Math.max(16, Math.min(maxSide, desiredSide));

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const topPad = Math.round(bodyH * 0.04);
  const sx = Math.max(0, Math.min(safeW - side, Math.round(centerX - side / 2)));
  const sy = Math.max(0, Math.min(safeH - side, Math.round(bounds.minY - topPad)));

  return { sx, sy, sw: side, sh: side };
}

// =====================================================================
// UNIVERSAL 10-HEROINE AUTOMATIC BATTLE TRANSFORMATION REGISTRY
// Covers ALL 5 Sailor Guardians + ALL 5 Winx fairies (text-free canvas)
// =====================================================================

export type UniversalTransformHeroId =
  | 'sailor_moon'
  | 'stella_winx'
  | 'sailor_mercury'
  | 'sailor_jupiter'
  | 'tecna_winx'
  | DetailedTransformHeroId;

export type TransformParticleKind =
  | 'star'
  | 'flame'
  | 'petal'
  | 'note'
  | 'water'
  | 'lightning'
  | 'digital';

export type TransformBackdropModeLite = boolean | 'magenta_outer_flood';

export interface UniversalTransformSequenceDef {
  id: UniversalTransformHeroId;
  sourceKind: 'green_screen' | 'standard';
  cacheKey: string;
  sheetUrl: string;
  rows: number;
  cols: number;
  rowIndex: number;
  frameCount: number;
  preserveBackdrop: TransformBackdropModeLite;
  heroName: string;
  primaryColor: string;
  secondaryColor: string;
  sparkleColor: string;
  particleKind: TransformParticleKind;
}

export const ALL_TRANSFORM_HERO_IDS: readonly UniversalTransformHeroId[] = [
  'sailor_moon',
  'sailor_mercury',
  'sailor_mars',
  'sailor_jupiter',
  'sailor_venus',
  'bloom_winx',
  'stella_winx',
  'flora_winx',
  'musa_winx',
  'tecna_winx',
] as const;

export const UNIVERSAL_TRANSFORM_SEQUENCES: Record<
  UniversalTransformHeroId,
  UniversalTransformSequenceDef
> = {
  sailor_moon: {
    id: 'sailor_moon',
    sourceKind: 'standard',
    cacheKey: 'sailor_moon_transform',
    sheetUrl: TRANSFORM_ASSETS.sailor_moon_transform,
    rows: 2,
    cols: 3,
    rowIndex: 0,
    frameCount: 6,
    preserveBackdrop: false,
    heroName: 'Sailor Moon',
    primaryColor: '#F472B6',
    secondaryColor: '#FACC15',
    sparkleColor: '#FEF9C3',
    particleKind: 'star',
  },
  stella_winx: {
    id: 'stella_winx',
    sourceKind: 'standard',
    cacheKey: 'stella_winx_transform',
    sheetUrl: TRANSFORM_ASSETS.stella_winx_transform,
    rows: 2,
    cols: 3,
    rowIndex: 0,
    frameCount: 6,
    preserveBackdrop: false,
    heroName: 'Stella · Magic Winx',
    primaryColor: '#FACC15',
    secondaryColor: '#FB923C',
    sparkleColor: '#FEF08A',
    particleKind: 'star',
  },
  sailor_mercury: {
    id: 'sailor_mercury',
    sourceKind: 'standard',
    cacheKey: 'sailor_mercury_transform',
    sheetUrl: TRANSFORM_ASSETS.sailor_mercury_transform,
    rows: 3,
    cols: 3,
    rowIndex: 0,
    frameCount: 9,
    preserveBackdrop: false,
    heroName: 'Sailor Mercury',
    primaryColor: '#38BDF8',
    secondaryColor: '#0EA5E9',
    sparkleColor: '#E0F2FE',
    particleKind: 'water',
  },
  sailor_jupiter: {
    id: 'sailor_jupiter',
    sourceKind: 'standard',
    cacheKey: 'sailor_jupiter_transform',
    sheetUrl: TRANSFORM_ASSETS.sailor_jupiter_transform,
    rows: 3,
    cols: 3,
    rowIndex: 0,
    frameCount: 9,
    preserveBackdrop: true,
    heroName: 'Sailor Jupiter',
    primaryColor: '#4ADE80',
    secondaryColor: '#FACC15',
    sparkleColor: '#DCFCE7',
    particleKind: 'lightning',
  },
  tecna_winx: {
    id: 'tecna_winx',
    sourceKind: 'standard',
    cacheKey: 'tecna_winx_transform',
    sheetUrl: TRANSFORM_ASSETS.tecna_winx_transform,
    rows: 3,
    cols: 2,
    rowIndex: 0,
    frameCount: 6,
    preserveBackdrop: 'magenta_outer_flood',
    heroName: 'Tecna · Magic Winx',
    primaryColor: '#A855F7',
    secondaryColor: '#22D3EE',
    sparkleColor: '#E9D5FF',
    particleKind: 'digital',
  },
  sailor_venus: {
    ...DETAILED_TRANSFORM_SEQUENCES.sailor_venus,
    sourceKind: 'green_screen',
    preserveBackdrop: false,
  },
  bloom_winx: {
    ...DETAILED_TRANSFORM_SEQUENCES.bloom_winx,
    sourceKind: 'green_screen',
    preserveBackdrop: false,
  },
  flora_winx: {
    ...DETAILED_TRANSFORM_SEQUENCES.flora_winx,
    sourceKind: 'green_screen',
    preserveBackdrop: false,
  },
  sailor_mars: {
    ...DETAILED_TRANSFORM_SEQUENCES.sailor_mars,
    sourceKind: 'green_screen',
    preserveBackdrop: false,
  },
  musa_winx: {
    ...DETAILED_TRANSFORM_SEQUENCES.musa_winx,
    sourceKind: 'green_screen',
    preserveBackdrop: false,
  },
};

/** Maps any civil or battle template ID to its canonical transformation ID, or null for non-heroines. */
export function mapTemplateIdToTransformHeroId(
  templateId: string
): UniversalTransformHeroId | null {
  switch (templateId) {
    case 'bunny':
    case 'bunny_civil':
    case 'usagi':
    case 'sailor_moon':
      return 'sailor_moon';
    case 'stella':
    case 'stella_civil':
    case 'stella_winx':
      return 'stella_winx';
    case 'ami':
    case 'ami_civil':
    case 'sailor_mercury':
      return 'sailor_mercury';
    case 'makoto':
    case 'makoto_civil':
    case 'sailor_jupiter':
      return 'sailor_jupiter';
    case 'tecna':
    case 'tecna_civil':
    case 'tecna_winx':
      return 'tecna_winx';
    case 'minako':
    case 'minako_civil':
    case 'sailor_v':
    case 'sailor_v_explore':
    case 'sailor_venus':
      return 'sailor_venus';
    case 'bloom':
    case 'bloom_civil':
    case 'bloom_winx':
      return 'bloom_winx';
    case 'flora':
    case 'flora_civil':
    case 'flora_winx':
      return 'flora_winx';
    case 'rei':
    case 'rei_civil':
    case 'sailor_mars':
      return 'sailor_mars';
    case 'musa':
    case 'musa_civil':
    case 'musa_winx':
      return 'musa_winx';
    default:
      return null;
  }
}

/**
 * Extracts a unique, order-preserving queue of ALL transformable ally heroines
 * entering a tactical battle (skips enemies, defeated units, and guests without transform sheets).
 */
export function extractBattleTransformQueue(
  units: ReadonlyArray<{ faction: string; templateId: string; hp?: number }>
): UniversalTransformHeroId[] {
  const seen = new Set<UniversalTransformHeroId>();
  const queue: UniversalTransformHeroId[] = [];
  for (const unit of units) {
    if (unit.faction !== 'ally') continue;
    if (typeof unit.hp === 'number' && unit.hp <= 0) continue;
    const heroId = mapTemplateIdToTransformHeroId(unit.templateId);
    if (heroId && !seen.has(heroId)) {
      seen.add(heroId);
      queue.push(heroId);
    }
  }
  return queue;
}

export type BattleTransformsSetting = 'always' | 'skip_repeat' | 'off';

/**
 * Filters a battle transformation queue according to the player's setting:
 * - 'always': plays every queued heroine transformation.
 * - 'skip_repeat': plays each heroine once per session (mutates seenSet to record newly shown ones).
 * - 'off': skips transformations entirely.
 */
export function filterTransformQueueBySetting(
  queue: readonly UniversalTransformHeroId[],
  setting: BattleTransformsSetting = 'always',
  seenSet?: Set<UniversalTransformHeroId>
): UniversalTransformHeroId[] {
  if (setting === 'off') return [];
  if (setting === 'skip_repeat') {
    const next: UniversalTransformHeroId[] = [];
    for (const heroId of queue) {
      if (seenSet?.has(heroId)) continue;
      seenSet?.add(heroId);
      next.push(heroId);
    }
    return next;
  }
  return [...queue];
}

/**
 * Builds brisk, smooth frame timing for any of the 10 heroines' civil-to-battle transformations.
 * Frame 0 starts in civil pose; the final frame holds briefly in battle pose.
 */
export function getUniversalTransformSteps(
  id: UniversalTransformHeroId
): DetailedTransformStep[] {
  const seq = UNIVERSAL_TRANSFORM_SEQUENCES[id];
  const accentSfx: 'flash' | 'heal' | 'pair' =
    id === 'flora_winx' || id === 'sailor_mercury'
      ? 'heal'
      : id === 'sailor_venus' || id === 'musa_winx' || id === 'sailor_moon'
      ? 'pair'
      : 'flash';
  const count = seq.frameCount;
  const steps: DetailedTransformStep[] = [];
  const midDuration = count >= 9 ? 145 : 180;
  for (let i = 0; i < count; i++) {
    const isFirst = i === 0;
    const isLast = i === count - 1;
    const isMidPeak = i === Math.floor(count / 2) - 1;
    const isAccent = i === Math.max(1, count - 3);
    steps.push({
      frameIndex: i,
      durationMs: isFirst ? (count >= 9 ? 200 : 220) : isLast ? 420 : midDuration,
      flash: isFirst || isMidPeak || isLast,
      wave: isFirst || isMidPeak || i === count - 2 || isLast || i === 1,
      sfx: isFirst
        ? 'flash'
        : isMidPeak
        ? 'cutin'
        : isAccent
        ? accentSfx
        : isLast
        ? 'flash'
        : null,
    });
  }
  return steps;
}


