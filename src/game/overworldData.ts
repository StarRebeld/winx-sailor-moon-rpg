import { OVERWORLD_MAP_ASSETS } from '../config/assetRegistry';
import {
  createBloomWinxUnit,
  createDarkSpecterUnit,
} from './ch4Scene1';
import {
  createJadeiteBossUnit,
  createMinotauroBossUnit,
  createMusaWinxUnit,
  createSailorMarsUnit,
} from './hikawaTemple';
import { createSailorMoonUnit } from './scenarios';
import type { Direction, Unit } from './types';

export const OVERWORLD_LOGICAL_W = 1280;
export const OVERWORLD_LOGICAL_H = 720;
export const OVERWORLD_CHEST_STORAGE_KEY = 'winx_sm_overworld_chests_v1';
export const OVERWORLD_LEADER_STORAGE_KEY = 'winx_sm_overworld_leader_v1';
export const OVERWORLD_LAST_MAP_STORAGE_KEY = 'winx_sm_overworld_map_v1';

export type OverworldMapId =
  | 'ruas_juuban'
  | 'templo_hikawa'
  | 'parque_portal_tokyo'
  | 'praca_magix'
  | 'patio_alfea'
  | 'fonte_rubra'
  | 'floresta_negra'
  | 'torre_nebulosa';

export type OverworldHeroId =
  | 'bunny'
  | 'ami'
  | 'rei'
  | 'makoto'
  | 'minako'
  | 'bloom'
  | 'stella'
  | 'flora'
  | 'tecna'
  | 'musa';

export interface OverworldHeroDef {
  id: OverworldHeroId;
  templateId: string;
  name: string;
  shortName: string;
  series: 'Sailor Moon' | 'Winx';
  accentColor: string;
  source:
    | { kind: 'explore4x4'; cacheKey: string }
    | { kind: 'cb'; sheet: 1 | 2; row: number; idleCol: number; walkCols: [number, number] };
}

/**
 * As 10 heroínas em traje civil disponíveis para liderar a exploração livre.
 * Minako, Bloom, Flora, Rei e Musa usam as grades nativas 4×4 (down/left/right/up).
 * Bunny, Ami, Makoto, Stella e Tecna usam as folhas green-screen 4×4 reunidas.
 */
export const OVERWORLD_HEROES: readonly OverworldHeroDef[] = [
  {
    id: 'bunny',
    templateId: 'bunny_civil',
    name: 'Bunny Tsukino',
    shortName: 'Bunny',
    series: 'Sailor Moon',
    accentColor: '#F472B6',
    source: { kind: 'cb', sheet: 2, row: 0, idleCol: 0, walkCols: [1, 2] },
  },
  {
    id: 'ami',
    templateId: 'ami_civil',
    name: 'Ami Mizuno',
    shortName: 'Ami',
    series: 'Sailor Moon',
    accentColor: '#38BDF8',
    source: { kind: 'cb', sheet: 2, row: 1, idleCol: 0, walkCols: [1, 2] },
  },
  {
    id: 'rei',
    templateId: 'rei_civil',
    name: 'Rei Hino',
    shortName: 'Rei',
    series: 'Sailor Moon',
    accentColor: '#EF4444',
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_rei' },
  },
  {
    id: 'makoto',
    templateId: 'makoto_civil',
    name: 'Makoto Kino',
    shortName: 'Makoto',
    series: 'Sailor Moon',
    accentColor: '#22C55E',
    source: { kind: 'cb', sheet: 1, row: 2, idleCol: 0, walkCols: [1, 2] },
  },
  {
    id: 'minako',
    templateId: 'minako_civil',
    name: 'Minako Aino',
    shortName: 'Minako',
    series: 'Sailor Moon',
    accentColor: '#F59E0B',
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_minako' },
  },
  {
    id: 'bloom',
    templateId: 'bloom_civil',
    name: 'Bloom',
    shortName: 'Bloom',
    series: 'Winx',
    accentColor: '#0EA5E9',
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_bloom' },
  },
  {
    id: 'stella',
    templateId: 'stella_civil',
    name: 'Stella',
    shortName: 'Stella',
    series: 'Winx',
    accentColor: '#FACC15',
    source: { kind: 'cb', sheet: 1, row: 3, idleCol: 0, walkCols: [0, 1] },
  },
  {
    id: 'flora',
    templateId: 'flora_civil',
    name: 'Flora',
    shortName: 'Flora',
    series: 'Winx',
    accentColor: '#EC4899',
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_flora' },
  },
  {
    id: 'tecna',
    templateId: 'tecna_civil',
    name: 'Tecna',
    shortName: 'Tecna',
    series: 'Winx',
    accentColor: '#A855F7',
    source: { kind: 'cb', sheet: 1, row: 3, idleCol: 2, walkCols: [2, 3] },
  },
  {
    id: 'musa',
    templateId: 'musa_civil',
    name: 'Musa',
    shortName: 'Musa',
    series: 'Winx',
    accentColor: '#E11D48',
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_musa' },
  },
] as const;

export interface OverworldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OverworldWarpZone extends OverworldRect {
  id: string;
  label: string;
  targetMap: OverworldMapId;
  spawnX: number;
  spawnY: number;
  spawnDir: Direction;
  indicator: 'up' | 'down' | 'left' | 'right' | 'portal';
}

export type OverworldInteractKind =
  | 'dialogue'
  | 'rest'
  | 'chest'
  | 'seal'
  | 'crown_arcade'
  | 'training'
  | 'shop'
  | 'red_fountain_mission';

export interface OverworldNpcPlacement {
  id: string;
  name: string;
  sheet: 'alfea_staff' | 'specialists';
  row: number;
  idleCol: number;
  talkCol: number;
  x: number;
  y: number;
  displayHeight: number;
  flipX?: boolean;
  labelColor: string;
}

export interface OverworldInteractable {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  kind: OverworldInteractKind;
  speakerName: string;
  text: string;
  chestCoins?: number;
  chestItemName?: string;
}

export interface OverworldMonsterSpawn {
  id: string;
  kind: 'dark_specter' | 'minotauro_magix' | 'jadeite';
  label: string;
  encounterTier: 'park' | 'forest' | 'cloud_tower';
  baseX: number;
  baseY: number;
  patrolRadiusX: number;
  patrolRadiusY: number;
  speed: number;
  phaseOffset: number;
  sightRadius?: number;
  chaseSpeed?: number;
}

export interface OverworldMapDef {
  id: OverworldMapId;
  name: string;
  region: 'Tóquio' | 'Dimensão Mágica';
  bgUrl: string;
  ambient: 'tokyo_night' | 'park_portal' | 'magix_day' | 'alfea_day' | 'red_fountain' | 'dark_forest' | 'cloud_tower' | 'hikawa_night';
  defaultSpawn: { x: number; y: number; dir: Direction };
  walkBounds: OverworldRect;
  collisions: OverworldRect[];
  warps: OverworldWarpZone[];
  interactables: OverworldInteractable[];
  npcs?: OverworldNpcPlacement[];
  monsters: OverworldMonsterSpawn[];
  /** Optional glowing purple barrier visual for Cloud Tower gates */
  sealedBarrier?: OverworldRect;
  /** Coordenadas de exibição no mini-mapa rápido (0..100%) */
  miniPos: { x: number; y: number };
}

export const OVERWORLD_MAPS: Record<OverworldMapId, OverworldMapDef> = {
  ruas_juuban: {
    id: 'ruas_juuban',
    name: 'Ruas de Juuban',
    region: 'Tóquio',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_ruas_juuban,
    ambient: 'tokyo_night',
    defaultSpawn: { x: 635, y: 375, dir: 'down' },
    walkBounds: { x: 24, y: 120, w: 1256, h: 590 },
    collisions: [
      { x: 0, y: 0, w: 205, h: 255 },       // Casa esquerda
      { x: 410, y: 0, w: 720, h: 250 },     // Lojas e prédio superior
      { x: 0, y: 458, w: 188, h: 262 },     // Prédio Escola Juuban (esq)
      { x: 350, y: 458, w: 125, h: 262 },   // Muro leste da Escola Juuban
      { x: 805, y: 448, w: 300, h: 175 },   // Prédio Crown Arcade (porta abaixo fica livre)
      { x: 1125, y: 0, w: 155, h: 235 },    // Árvores canto sup-dir
      { x: 1140, y: 580, w: 140, h: 140 },  // Árvores canto inf-dir
    ],
    warps: [
      {
        id: 'juuban_to_hikawa',
        label: 'Templo Hikawa',
        x: 240,
        y: 128,
        w: 140,
        h: 72,
        targetMap: 'templo_hikawa',
        spawnX: 640,
        spawnY: 505,
        spawnDir: 'up',
        indicator: 'up',
      },
      {
        id: 'juuban_to_park',
        label: 'Parque de Tóquio',
        x: 1218,
        y: 265,
        w: 62,
        h: 220,
        targetMap: 'parque_portal_tokyo',
        spawnX: 115,
        spawnY: 365,
        spawnDir: 'right',
        indicator: 'right',
      },
    ],
    interactables: [
      {
        id: 'juuban_school_gate',
        label: 'Escola Juuban',
        x: 270,
        y: 590,
        radius: 68,
        kind: 'rest',
        speakerName: 'Escola Juuban',
        text: 'As salas estão tranquilas sob o entardecer. O grupo aproveita para recuperar o fôlego — HP e MP totalmente restaurados!',
      },
      {
        id: 'juuban_crown_arcade',
        label: 'Crown Arcade',
        x: 950,
        y: 650,
        radius: 72,
        kind: 'crown_arcade',
        speakerName: 'The Crown Arcade',
        text: 'A luz neon da base secreta brilha logo atrás das máquinas. Quer entrar no porão secreto do The Crown ou apenas descansar?',
      },
    ],
    monsters: [],
    miniPos: { x: 16, y: 52 },
  },

  templo_hikawa: {
    id: 'templo_hikawa',
    name: 'Templo Hikawa',
    region: 'Tóquio',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_templo_hikawa,
    ambient: 'hikawa_night',
    defaultSpawn: { x: 640, y: 505, dir: 'up' },
    walkBounds: { x: 245, y: 300, w: 790, h: 276 },
    collisions: [],
    warps: [
      {
        id: 'hikawa_to_juuban',
        label: 'Ruas de Juuban',
        x: 565,
        y: 530,
        w: 150,
        h: 50,
        targetMap: 'ruas_juuban',
        spawnX: 310,
        spawnY: 280,
        spawnDir: 'down',
        indicator: 'down',
      },
    ],
    interactables: [
      {
        id: 'hikawa_altar_rest',
        label: 'Chama Sagrada',
        x: 640,
        y: 332,
        radius: 82,
        kind: 'rest',
        speakerName: 'Chama Sagrada · Templo Hikawa',
        text: 'A Chama Sagrada de Marte envolve todo o grupo com uma luz purificadora! HP e MP foram restaurados gratuitamente para 100%.',
      },
      {
        id: 'hikawa_brazier_flame',
        label: 'Chama Sagrada',
        x: 752,
        y: 318,
        radius: 76,
        kind: 'rest',
        speakerName: 'Chama Sagrada · Braseiro de Marte',
        text: 'A chama espiritual crepita com serenidade e dissolve o cansaço das batalhas. Todo o HP e MP foram restaurados para 100%!',
      },
    ],
    monsters: [],
    miniPos: { x: 16, y: 20 },
  },

  parque_portal_tokyo: {
    id: 'parque_portal_tokyo',
    name: 'Parque de Tóquio',
    region: 'Tóquio',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_parque_portal_tokyo,
    ambient: 'park_portal',
    defaultSpawn: { x: 115, y: 365, dir: 'right' },
    walkBounds: { x: 0, y: 95, w: 1200, h: 550 },
    collisions: [
      { x: 345, y: 150, w: 320, h: 152 },  // Lago superior
      { x: 345, y: 398, w: 350, h: 188 },  // Lago inferior (ponte central fica livre!)
      { x: 1095, y: 0, w: 185, h: 720 },   // Floresta à direita do portal
      { x: 0, y: 0, w: 1280, h: 105 },     // Copa norte
      { x: 0, y: 635, w: 1280, h: 85 },    // Copa sul
    ],
    warps: [
      {
        id: 'park_to_juuban',
        label: 'Ruas de Juuban',
        x: 0,
        y: 295,
        w: 62,
        h: 140,
        targetMap: 'ruas_juuban',
        spawnX: 1155,
        spawnY: 375,
        spawnDir: 'left',
        indicator: 'left',
      },
      {
        id: 'park_to_magix',
        label: 'Portal → Magix',
        x: 938,
        y: 265,
        w: 112,
        h: 132,
        targetMap: 'praca_magix',
        spawnX: 185,
        spawnY: 355,
        spawnDir: 'right',
        indicator: 'portal',
      },
    ],
    interactables: [
      {
        id: 'park_crystal_note',
        label: 'Runas do Portal',
        x: 845,
        y: 355,
        radius: 62,
        kind: 'dialogue',
        speakerName: 'Círculo de Cristais',
        text: 'As pedras rúnicas pulsam em azul e violeta, mantendo estável a ponte dimensional entre Tóquio e a Praça Central de Magix!',
      },
    ],
    monsters: [
      {
        id: 'park_patrol_1',
        kind: 'dark_specter',
        label: 'Youma do Portal',
        encounterTier: 'park',
        baseX: 745,
        baseY: 455,
        patrolRadiusX: 48,
        patrolRadiusY: 55,
        speed: 1.15,
        phaseOffset: 0.8,
        sightRadius: 190,
        chaseSpeed: 108,
      },
    ],
    miniPos: { x: 34, y: 52 },
  },

  praca_magix: {
    id: 'praca_magix',
    name: 'Praça Central de Magix',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_praca_magix,
    ambient: 'magix_day',
    defaultSpawn: { x: 185, y: 355, dir: 'right' },
    walkBounds: { x: 30, y: 70, w: 1250, h: 650 },
    collisions: [
      { x: 545, y: 272, w: 190, h: 148 },  // Fonte de cristal central
      { x: 0, y: 0, w: 485, h: 235 },      // Loja de poções (sup-esq)
      { x: 800, y: 0, w: 480, h: 235 },    // Loja das fadas (sup-dir)
      { x: 0, y: 470, w: 445, h: 250 },    // Café (inf-esq)
      { x: 835, y: 470, w: 445, h: 250 },  // Loja de cristais (inf-dir)
    ],
    warps: [
      {
        id: 'magix_to_park',
        label: 'Portal → Tóquio',
        x: 20,
        y: 280,
        w: 98,
        h: 140,
        targetMap: 'parque_portal_tokyo',
        spawnX: 870,
        spawnY: 365,
        spawnDir: 'left',
        indicator: 'portal',
      },
      {
        id: 'magix_to_alfea',
        label: 'Pátio de Alfea',
        x: 575,
        y: 72,
        w: 130,
        h: 72,
        targetMap: 'patio_alfea',
        spawnX: 640,
        spawnY: 605,
        spawnDir: 'up',
        indicator: 'up',
      },
      {
        id: 'magix_to_fonte',
        label: 'Fonte Rubra',
        x: 555,
        y: 655,
        w: 170,
        h: 65,
        targetMap: 'fonte_rubra',
        spawnX: 640,
        spawnY: 235,
        spawnDir: 'down',
        indicator: 'down',
      },
      {
        id: 'magix_to_floresta',
        label: 'Floresta Negra',
        x: 1215,
        y: 292,
        w: 65,
        h: 126,
        targetMap: 'floresta_negra',
        spawnX: 125,
        spawnY: 375,
        spawnDir: 'right',
        indicator: 'right',
      },
    ],
    interactables: [
      {
        id: 'magix_fountain_info',
        label: 'Fonte de Magix',
        x: 640,
        y: 452,
        radius: 64,
        kind: 'rest',
        speakerName: 'Fonte de Cristal de Magix',
        text: 'As águas cintilantes de Magix recarregam a energia mágica das heroínas. HP e MP totalmente restaurados!',
      },
      {
        id: 'magix_magic_shop',
        label: 'Loja Mágica',
        x: 345,
        y: 268,
        radius: 82,
        kind: 'shop',
        speakerName: 'Loja de Itens Mágicos de Magix',
        text: 'Bem-vindas ao Empório Arcano! Escolha poções, éteres e amuletos para fortalecer sua expedição.',
      },
    ],
    monsters: [],
    miniPos: { x: 54, y: 52 },
  },

  patio_alfea: {
    id: 'patio_alfea',
    name: 'Pátio Externo de Alfea',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_patio_alfea,
    ambient: 'alfea_day',
    defaultSpawn: { x: 640, y: 605, dir: 'up' },
    walkBounds: { x: 110, y: 205, w: 1060, h: 515 },
    collisions: [
      { x: 0, y: 0, w: 1280, h: 208 },     // Fachada do castelo de Alfea
      { x: 245, y: 295, w: 168, h: 152 },  // Fonte oeste
      { x: 868, y: 295, w: 168, h: 152 },  // Fonte leste
      { x: 0, y: 585, w: 530, h: 135 },    // Cerca viva inf-esq
      { x: 750, y: 585, w: 530, h: 135 },  // Cerca viva inf-dir
    ],
    warps: [
      {
        id: 'alfea_to_magix',
        label: 'Praça de Magix',
        x: 545,
        y: 655,
        w: 190,
        h: 65,
        targetMap: 'praca_magix',
        spawnX: 640,
        spawnY: 195,
        spawnDir: 'down',
        indicator: 'down',
      },
    ],
    interactables: [
      {
        id: 'alfea_faragonda',
        label: 'Diretora Faragonda',
        x: 585,
        y: 248,
        radius: 78,
        kind: 'rest',
        speakerName: 'Diretora Faragonda',
        text: 'Minhas queridas alunas e Guardiãs! Recuperei 100% do HP e MP de todo o grupo gratuitamente. Para quebrar a barreira roxa da Torre Nebulosa, vocês precisarão investigar os 3 Selos das Trevas espalhados entre Tóquio, a Floresta Negra e a Fonte Rubra. Conversem com os Especialistas e preparem seus itens em Magix!',
      },
      {
        id: 'alfea_griselda',
        label: 'Inspetora Griselda',
        x: 695,
        y: 248,
        radius: 72,
        kind: 'dialogue',
        speakerName: 'Inspetora Griselda',
        text: 'Mantenham a disciplina, jovens! Antes de enfrentarem os perigos da Torre Nebulosa, passem na Loja Mágica de Magix para abastecer seu inventário e completem o treino na Arena da Fonte Rubra.',
      },
    ],
    npcs: [
      {
        id: 'npc_faragonda_alfea',
        name: 'Faragonda',
        sheet: 'alfea_staff',
        row: 0,
        idleCol: 0,
        talkCol: 2,
        x: 585,
        y: 244,
        displayHeight: 92,
        labelColor: '#FDE68A',
      },
      {
        id: 'npc_griselda_alfea',
        name: 'Griselda',
        sheet: 'alfea_staff',
        row: 1,
        idleCol: 0,
        talkCol: 2,
        x: 695,
        y: 244,
        displayHeight: 92,
        labelColor: '#5EEAD4',
      },
    ],
    monsters: [],
    miniPos: { x: 54, y: 20 },
  },

  fonte_rubra: {
    id: 'fonte_rubra',
    name: 'Pátio da Fonte Rubra',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_fonte_rubra,
    ambient: 'red_fountain',
    defaultSpawn: { x: 640, y: 235, dir: 'down' },
    walkBounds: { x: 145, y: 155, w: 990, h: 485 },
    collisions: [
      { x: 0, y: 0, w: 390, h: 270 },      // Fortaleza vermelha sup-esq
      { x: 905, y: 195, w: 230, h: 150 },  // Nave dos Especialistas
    ],
    warps: [
      {
        id: 'fonte_to_magix',
        label: 'Praça de Magix',
        x: 565,
        y: 152,
        w: 150,
        h: 62,
        targetMap: 'praca_magix',
        spawnX: 640,
        spawnY: 605,
        spawnDir: 'up',
        indicator: 'up',
      },
    ],
    interactables: [
      {
        id: 'fonte_arena_mission',
        label: 'Arena dos Especialistas',
        x: 640,
        y: 410,
        radius: 105,
        kind: 'red_fountain_mission',
        speakerName: 'Sky · Arena da Fonte Rubra',
        text: 'Conclua os 3 treinos de sincronia contra os Especialistas para desbloquear Sky, Brandon, Timmy e Riven como aliados permanentes!',
      },
      {
        id: 'fonte_ship',
        label: 'Nave dos Especialistas',
        x: 910,
        y: 375,
        radius: 74,
        kind: 'dialogue',
        speakerName: 'Timmy · Nave dos Especialistas',
        text: 'Os sensores de radar confirmam que a energia da Torre Nebulosa cresce a cada minuto. Complete nosso treino na arena para embarcaremos juntos nessa missão!',
      },
    ],
    npcs: [
      {
        id: 'npc_sky_rf',
        name: 'Sky',
        sheet: 'specialists',
        row: 0,
        idleCol: 0,
        talkCol: 2,
        x: 560,
        y: 382,
        displayHeight: 88,
        labelColor: '#7DD3FC',
      },
      {
        id: 'npc_brandon_rf',
        name: 'Brandon',
        sheet: 'specialists',
        row: 1,
        idleCol: 0,
        talkCol: 2,
        x: 722,
        y: 382,
        displayHeight: 88,
        flipX: true,
        labelColor: '#6EE7B7',
      },
      {
        id: 'npc_timmy_rf',
        name: 'Timmy',
        sheet: 'specialists',
        row: 2,
        idleCol: 0,
        talkCol: 2,
        x: 842,
        y: 368,
        displayHeight: 86,
        flipX: true,
        labelColor: '#93C5FD',
      },
      {
        id: 'npc_riven_rf',
        name: 'Riven',
        sheet: 'specialists',
        row: 3,
        idleCol: 0,
        talkCol: 2,
        x: 472,
        y: 445,
        displayHeight: 88,
        labelColor: '#F0ABFC',
      },
    ],
    monsters: [],
    miniPos: { x: 54, y: 82 },
  },

  floresta_negra: {
    id: 'floresta_negra',
    name: 'Floresta Negra',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_floresta_negra,
    ambient: 'dark_forest',
    defaultSpawn: { x: 125, y: 375, dir: 'right' },
    walkBounds: { x: 0, y: 118, w: 1280, h: 420 },
    collisions: [
      { x: 0, y: 0, w: 330, h: 270 },      // Mata fechada sup-esq (deixa trilha pro baú!)
      { x: 505, y: 0, w: 390, h: 245 },    // Árvores centro-norte
      { x: 900, y: 0, w: 220, h: 232 },    // Rio ao norte da ponte
      { x: 900, y: 350, w: 220, h: 370 },  // Rio ao sul da ponte
      { x: 0, y: 525, w: 1280, h: 195 },   // Pântano inferior
    ],
    warps: [
      {
        id: 'floresta_to_magix',
        label: 'Praça de Magix',
        x: 0,
        y: 305,
        w: 62,
        h: 130,
        targetMap: 'praca_magix',
        spawnX: 1165,
        spawnY: 355,
        spawnDir: 'left',
        indicator: 'left',
      },
      {
        id: 'floresta_to_torre',
        label: 'Torre Nebulosa',
        x: 1212,
        y: 235,
        w: 68,
        h: 120,
        targetMap: 'torre_nebulosa',
        spawnX: 135,
        spawnY: 398,
        spawnDir: 'right',
        indicator: 'right',
      },
    ],
    interactables: [
      {
        id: 'floresta_chest_nw',
        label: 'Baú Misterioso',
        x: 392,
        y: 162,
        radius: 72,
        kind: 'chest',
        speakerName: 'Baú da Floresta Negra',
        text: 'Você encontrou um baú antigo escondido entre os cogumelos luminosos! Recebeu +120 Moedas Estelares!',
        chestCoins: 120,
        chestItemName: 'Poção Estelar',
      },
    ],
    monsters: [
      {
        id: 'floresta_patrol_1',
        kind: 'dark_specter',
        label: 'Espectro Sombrio',
        encounterTier: 'forest',
        baseX: 545,
        baseY: 345,
        patrolRadiusX: 75,
        patrolRadiusY: 28,
        speed: 1.3,
        phaseOffset: 0,
      },
      {
        id: 'floresta_patrol_2',
        kind: 'minotauro_magix',
        label: 'Minotauro de Magix',
        encounterTier: 'forest',
        baseX: 760,
        baseY: 420,
        patrolRadiusX: 60,
        patrolRadiusY: 35,
        speed: 0.9,
        phaseOffset: 2.1,
      },
      {
        id: 'floresta_patrol_3',
        kind: 'dark_specter',
        label: 'Espectro da Névoa',
        encounterTier: 'forest',
        baseX: 690,
        baseY: 285,
        patrolRadiusX: 85,
        patrolRadiusY: 16,
        speed: 1.5,
        phaseOffset: 4.0,
      },
    ],
    miniPos: { x: 74, y: 52 },
  },

  torre_nebulosa: {
    id: 'torre_nebulosa',
    name: 'Torre Nebulosa',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_torre_nebulosa,
    ambient: 'cloud_tower',
    defaultSpawn: { x: 135, y: 398, dir: 'right' },
    walkBounds: { x: 0, y: 248, w: 1135, h: 332 },
    collisions: [
      { x: 0, y: 0, w: 360, h: 340 },      // Abismo sup-esq ao lado da ponte
      { x: 0, y: 460, w: 360, h: 260 },    // Abismo inf-esq ao lado da ponte
      { x: 665, y: 180, w: 170, h: 98 },   // Portão principal selado pela barreira roxa
    ],
    warps: [
      {
        id: 'torre_to_floresta',
        label: 'Floresta Negra',
        x: 0,
        y: 345,
        w: 62,
        h: 110,
        targetMap: 'floresta_negra',
        spawnX: 1140,
        spawnY: 292,
        spawnDir: 'left',
        indicator: 'left',
      },
    ],
    interactables: [
      {
        id: 'torre_sealed_gate',
        label: 'Portão Selado',
        x: 750,
        y: 292,
        radius: 82,
        kind: 'seal',
        speakerName: 'Barreira da Torre Nebulosa',
        text: 'Uma barreira mágica roxa envolve os portões principais da Torre Nebulosa! As trevas das Trix e da Rainha Beryl aguardam o próximo capítulo.',
      },
    ],
    monsters: [
      {
        id: 'torre_patrol_1',
        kind: 'jadeite',
        label: 'Eco de Jadeite (Alto Nível)',
        encounterTier: 'cloud_tower',
        baseX: 615,
        baseY: 425,
        patrolRadiusX: 90,
        patrolRadiusY: 36,
        speed: 1.15,
        phaseOffset: 0.4,
      },
      {
        id: 'torre_patrol_2',
        kind: 'minotauro_magix',
        label: 'Guardião de Magix (Alto Nível)',
        encounterTier: 'cloud_tower',
        baseX: 920,
        baseY: 430,
        patrolRadiusX: 70,
        patrolRadiusY: 45,
        speed: 1.0,
        phaseOffset: 2.5,
      },
    ],
    sealedBarrier: { x: 678, y: 196, w: 146, h: 78 },
    miniPos: { x: 92, y: 52 },
  },
};

export const OVERWORLD_MAP_LIST: readonly OverworldMapDef[] = Object.values(OVERWORLD_MAPS);

function rectsOverlap(a: OverworldRect, b: OverworldRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function isPointWalkable(
  map: OverworldMapDef,
  x: number,
  y: number,
  halfW = 14,
  halfH = 10
): boolean {
  const box: OverworldRect = { x: x - halfW, y: y - halfH, w: halfW * 2, h: halfH * 2 };
  const b = map.walkBounds;
  if (box.x < b.x || box.y < b.y || box.x + box.w > b.x + b.w || box.y + box.h > b.y + b.h) {
    return false;
  }
  for (const col of map.collisions) {
    if (rectsOverlap(box, col)) return false;
  }
  return true;
}

export function clampAndSlideMovement(
  map: OverworldMapDef,
  curX: number,
  curY: number,
  dx: number,
  dy: number
): { x: number; y: number } {
  let nextX = curX;
  let nextY = curY;
  if (isPointWalkable(map, curX + dx, curY)) {
    nextX = curX + dx;
  }
  if (isPointWalkable(map, nextX, curY + dy)) {
    nextY = curY + dy;
  }
  return { x: nextX, y: nextY };
}

export function findTriggeredWarp(
  map: OverworldMapDef,
  x: number,
  y: number
): OverworldWarpZone | null {
  for (const w of map.warps) {
    if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) {
      return w;
    }
  }
  return null;
}

export function findNearbyInteractable(
  map: OverworldMapDef,
  x: number,
  y: number
): OverworldInteractable | null {
  let best: OverworldInteractable | null = null;
  let bestDist = Infinity;
  for (const it of map.interactables) {
    const d = Math.hypot(x - it.x, y - it.y);
    if (d <= it.radius && d < bestDist) {
      best = it;
      bestDist = d;
    }
  }
  return best;
}

export interface LivePatrolMonster {
  def: OverworldMonsterSpawn;
  x: number;
  y: number;
  dir: 'left' | 'right';
}

export function computePatrolPosition(
  spawn: OverworldMonsterSpawn,
  t: number
): { x: number; y: number; dir: 'left' | 'right' } {
  const phase = t * spawn.speed + spawn.phaseOffset;
  const x = spawn.baseX + Math.sin(phase) * spawn.patrolRadiusX;
  const y = spawn.baseY + Math.cos(phase * 0.7) * spawn.patrolRadiusY;
  const dir: 'left' | 'right' = Math.cos(phase) >= 0 ? 'right' : 'left';
  return { x, y, dir };
}

/**
 * Monta um encontro tático 10×6 equilibrado para o Parque, Floresta Negra ou Torre Nebulosa.
 * Usa `squadIds` (até 5 heroínas selecionadas na tela pré-batalha) e respeita o progresso salvo (Nv. 5 inicial).
 */
export function createOverworldEncounterUnits(
  tier: 'park' | 'forest' | 'cloud_tower',
  allyUnitsOverride?: Unit[]
): Unit[] {
  let allies: Unit[];
  if (allyUnitsOverride && allyUnitsOverride.length > 0) {
    allies = allyUnitsOverride.map((u, idx) => ({
      ...u,
      x: idx % 2 === 0 ? 1 : 2,
      y: Math.min(5, idx + (allyUnitsOverride.length <= 4 ? 1 : 0)),
      renderX: idx % 2 === 0 ? 1 : 2,
      renderY: Math.min(5, idx + (allyUnitsOverride.length <= 4 ? 1 : 0)),
      direction: 'right' as const,
      hasMoved: false,
      hasActed: false,
    }));
  } else {
    const moonBase = createSailorMoonUnit(1, 1);
    const sailorMoon: Unit = {
      ...moonBase,
      id: `ow_moon_${tier}`,
      x: 1,
      y: 1,
      renderX: 1,
      renderY: 1,
      level: 5,
      hp: Math.max(moonBase.hp, 102),
      maxHp: Math.max(moonBase.maxHp, 102),
      mp: Math.max(moonBase.mp, 80),
      maxMp: Math.max(moonBase.maxMp, 80),
      direction: 'right',
      hasMoved: false,
      hasActed: false,
    };
    const bloomBase = createBloomWinxUnit(2, 2);
    const bloom: Unit = {
      ...bloomBase,
      id: `ow_bloom_${tier}`,
      name: 'Bloom (Magic Winx)',
      x: 2,
      y: 2,
      renderX: 2,
      renderY: 2,
      level: 5,
      direction: 'right',
      hasMoved: false,
      hasActed: false,
    };
    const mars = { ...createSailorMarsUnit(1, 3), id: `ow_mars_${tier}`, level: 5 };
    const musa = { ...createMusaWinxUnit(2, 4), id: `ow_musa_${tier}`, level: 5 };
    allies = [sailorMoon, bloom, mars, musa];
  }

  if (tier === 'park') {
    const spec1 = createDarkSpecterUnit('ow_pk_spec_1', 7, 1);
    const spec2 = createDarkSpecterUnit('ow_pk_spec_2', 6, 3);
    const spec3 = createDarkSpecterUnit('ow_pk_spec_3', 8, 4);
    return [
      ...allies,
      { ...spec1, hp: 50, maxHp: 50, mag: 12 },
      { ...spec2, hp: 50, maxHp: 50, mag: 12 },
      { ...spec3, hp: 54, maxHp: 54, mag: 13 },
    ];
  }

  if (tier === 'cloud_tower') {
    const jadeite = createJadeiteBossUnit(8, 1);
    const mino = createMinotauroBossUnit(7, 4);
    const spec1 = createDarkSpecterUnit('ow_ct_spec_1', 6, 2);
    const spec2 = createDarkSpecterUnit('ow_ct_spec_2', 8, 3);
    return [
      ...allies,
      { ...jadeite, id: 'ow_ct_jadeite', hp: 142, maxHp: 142, mag: 26, atk: 21 },
      { ...mino, id: 'ow_ct_mino', hp: 158, maxHp: 158, atk: 26 },
      { ...spec1, hp: 72, maxHp: 72, mag: 19 },
      { ...spec2, hp: 72, maxHp: 72, mag: 19 },
    ];
  }

  const mino = createMinotauroBossUnit(7, 3);
  const spec1 = createDarkSpecterUnit('ow_fr_spec_1', 6, 1);
  const spec2 = createDarkSpecterUnit('ow_fr_spec_2', 8, 4);
  return [
    ...allies,
    { ...mino, id: 'ow_fr_mino', hp: 112, maxHp: 112 },
    { ...spec1, hp: 58, maxHp: 58 },
    { ...spec2, hp: 58, maxHp: 58 },
  ];
}
