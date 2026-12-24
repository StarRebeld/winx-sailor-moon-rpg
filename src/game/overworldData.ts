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
import {
  createGargulaTorreUnit,
  createGuardiaoPantanoUnit,
  createTrollPantanoUnit,
} from './magixMonsters';
import { createSailorMoonUnit } from './scenarios';
import type { Direction, InventoryItem, Unit } from './types';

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
  | 'salao_alfea'
  | 'escritorio_faragonda'
  | 'dormitorio_winx'
  | 'sala_pocoes_alfea'
  | 'fonte_rubra'
  | 'interior_fonte_rubra'
  | 'loja_magix'
  | 'floresta_negra'
  | 'torre_nebulosa'
  | 'corredor_torre_nebulosa'
  | 'coracao_torre_nebulosa'
  | 'laboratorio_torre_nebulosa';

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

export type OverworldSpecialistLeaderId = 'brandon' | 'sky' | 'timmy' | 'riven';

export type OverworldLeaderId = OverworldHeroId | OverworldSpecialistLeaderId;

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

export interface OverworldLeaderDef {
  id: OverworldLeaderId;
  templateId: string;
  name: string;
  shortName: string;
  series: 'Sailor Moon' | 'Winx' | 'Especialistas';
  accentColor: string;
  requiresSpecialistsUnlocked?: boolean;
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

/**
 * Os 4 Especialistas da Fonte Rubra liberados como líderes de exploração livre
 * após concluir o desafio da Arena da Fonte Rubra (desbloqueio permanente).
 */
export const OVERWORLD_SPECIALIST_LEADERS: readonly OverworldLeaderDef[] = [
  {
    id: 'brandon',
    templateId: 'brandon',
    name: 'Brandon',
    shortName: 'Brandon',
    series: 'Especialistas',
    accentColor: '#34D399',
    requiresSpecialistsUnlocked: true,
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_brandon' },
  },
  {
    id: 'sky',
    templateId: 'sky',
    name: 'Sky',
    shortName: 'Sky',
    series: 'Especialistas',
    accentColor: '#38BDF8',
    requiresSpecialistsUnlocked: true,
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_sky' },
  },
  {
    id: 'timmy',
    templateId: 'timmy',
    name: 'Timmy',
    shortName: 'Timmy',
    series: 'Especialistas',
    accentColor: '#60A5FA',
    requiresSpecialistsUnlocked: true,
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_timmy' },
  },
  {
    id: 'riven',
    templateId: 'riven',
    name: 'Riven',
    shortName: 'Riven',
    series: 'Especialistas',
    accentColor: '#C084FC',
    requiresSpecialistsUnlocked: true,
    source: { kind: 'explore4x4', cacheKey: 'explore_4x4_riven' },
  },
] as const;

export const ALL_OVERWORLD_LEADERS: readonly OverworldLeaderDef[] = [
  ...OVERWORLD_HEROES,
  ...OVERWORLD_SPECIALIST_LEADERS,
];

export function getAvailableOverworldLeaders(specialistsUnlocked: boolean): OverworldLeaderDef[] {
  return specialistsUnlocked
    ? [...ALL_OVERWORLD_LEADERS]
    : [...OVERWORLD_HEROES];
}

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
  /** When true, warp is hidden/blocked until all 3 Light Keys unseal Cloud Tower gates */
  requiresCloudTowerUnsealed?: boolean;
}

export type OverworldInteractKind =
  | 'dialogue'
  | 'rest'
  | 'chest'
  | 'seal'
  | 'crown_arcade'
  | 'training'
  | 'shop'
  | 'red_fountain_mission'
  | 'ch5_act1_ring'
  | 'ch5_ambush'
  | 'ch6_rainbow_crystals'
  | 'ch7_act1_mirta'
  | 'ch7_act2_zoisite';

export interface OverworldNpcPlacement {
  id: string;
  name: string;
  sheet: 'alfea_staff' | 'specialists' | 'explore4x4' | 'cb' | 'magix_npcs' | 'ch7_mirta';
  row: number;
  idleCol: number;
  talkCol: number;
  x: number;
  y: number;
  displayHeight: number;
  flipX?: boolean;
  labelColor: string;
  /** Optional 4x4 civil sheet key when sheet === 'explore4x4' */
  exploreCacheKey?: string;
  /** Optional Crown Basement sheet number when sheet === 'cb' */
  cbSheet?: 1 | 2;
  /** Optional facing direction for 4x4 civil NPCs */
  facing?: Direction;
  /** Optional leader id — hides this NPC when the player is currently leading as that character */
  hideWhenLeaderId?: OverworldLeaderId;
  /** Optional clear visual marker rendered above this NPC */
  questMarker?: 'gold_excl' | 'red_swords' | 'green_plus' | 'blue_dollar';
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
  chestItems?: InventoryItem[];
  chestArtifactId?: string;
}

export interface OverworldMonsterSpawn {
  id: string;
  kind:
    | 'dark_specter'
    | 'minotauro_magix'
    | 'jadeite'
    | 'troll_pantano'
    | 'gargula_torre'
    | 'guardiao_pantano';
  label: string;
  encounterTier: 'park' | 'forest' | 'forest_boss' | 'cloud_tower';
  baseX: number;
  baseY: number;
  patrolRadiusX: number;
  patrolRadiusY: number;
  speed: number;
  phaseOffset: number;
  sightRadius?: number;
  chaseSpeed?: number;
  /** Maximum distance from patrol baseX/baseY before dropping aggro and returning. */
  leashRadius?: number;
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
      {
        id: 'ch6_tokyo_crystals',
        label: 'Cap. 6 · Cristais Arco-Íris',
        x: 760,
        y: 292,
        radius: 82,
        kind: 'ch6_rainbow_crystals',
        speakerName: 'Os Sete Cristais Arco-Íris',
        text: 'Os 7 Cristais Arco-Íris vibram diante do portal de Tóquio! Conclua o Capítulo 5 para liberar o confronto e conquistar a Chave de Luz de Tóquio.',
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
        sightRadius: 175,
        chaseSpeed: 132,
        leashRadius: 270,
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
    defaultSpawn: { x: 185, y: 348, dir: 'right' },
    walkBounds: { x: 20, y: 76, w: 1260, h: 644 },
    collisions: [
      { x: 536, y: 296, w: 208, h: 126 },  // Fonte de cristal central (base do tanque)
      { x: 208, y: 265, w: 148, h: 31 },   // Canteiro horizontal sup-esq
      { x: 208, y: 382, w: 148, h: 36 },   // Canteiro horizontal inf-esq
      { x: 924, y: 265, w: 148, h: 31 },   // Canteiro horizontal sup-dir
      { x: 924, y: 382, w: 148, h: 36 },   // Canteiro horizontal inf-dir
      { x: 400, y: 468, w: 102, h: 58 },   // Canteiro curvo inf-esq
      { x: 778, y: 468, w: 102, h: 58 },   // Canteiro curvo inf-dir
      { x: 444, y: 232, w: 54, h: 24 },    // Banco sup-esq
      { x: 782, y: 232, w: 54, h: 24 },    // Banco sup-dir
      { x: 446, y: 442, w: 54, h: 22 },    // Banco inf-esq
      { x: 780, y: 442, w: 54, h: 22 },    // Banco inf-dir
      { x: 0, y: 0, w: 195, h: 195 },      // Casas e árvores atrás do portal azul (sup-esq)
      { x: 195, y: 0, w: 147, h: 215 },    // Parede e barris à esquerda da porta da loja de poções
      { x: 342, y: 0, w: 72, h: 185 },     // Fachada acima da porta da loja de poções (porta livre)
      { x: 414, y: 0, w: 162, h: 180 },    // Torre direita da loja e cipreste antes do arco norte
      { x: 706, y: 0, w: 112, h: 155 },    // Muro norte e cipreste à direita do arco
      { x: 818, y: 0, w: 300, h: 212 },    // Loja das fadas e barraca (sup-dir)
      { x: 1118, y: 0, w: 162, h: 195 },   // Casas e árvores sup-dir
      { x: 1132, y: 208, w: 148, h: 72 },  // Muro baixo acima da estrada leste
      { x: 1132, y: 405, w: 148, h: 55 },  // Muro baixo abaixo da estrada leste
      { x: 0, y: 472, w: 418, h: 248 },    // Café, mesas e cerca viva (inf-esq)
      { x: 418, y: 635, w: 122, h: 85 },   // Arbustos à esquerda da estrada sul
      { x: 868, y: 472, w: 412, h: 248 },  // Loja de cristais e cerca viva (inf-dir)
      { x: 742, y: 635, w: 126, h: 85 },   // Arbustos à direita da estrada sul
      { x: 778, y: 584, w: 86, h: 66 },    // Barraca próxima à saída sul
    ],
    warps: [
      {
        id: 'magix_to_park',
        label: 'Portal → Tóquio',
        x: 20,
        y: 270,
        w: 105,
        h: 145,
        targetMap: 'parque_portal_tokyo',
        spawnX: 870,
        spawnY: 365,
        spawnDir: 'left',
        indicator: 'portal',
      },
      {
        id: 'magix_to_alfea',
        label: 'Pátio de Alfea',
        x: 578,
        y: 78,
        w: 124,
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
        x: 1212,
        y: 288,
        w: 68,
        h: 112,
        targetMap: 'fonte_rubra',
        spawnX: 640,
        spawnY: 570,
        spawnDir: 'up',
        indicator: 'right',
      },
      {
        id: 'magix_to_floresta',
        label: 'Floresta Negra',
        x: 548,
        y: 650,
        w: 184,
        h: 70,
        targetMap: 'floresta_negra',
        spawnX: 125,
        spawnY: 375,
        spawnDir: 'right',
        indicator: 'down',
      },
      {
        id: 'magix_to_loja',
        label: 'Loja Mágica',
        x: 342,
        y: 192,
        w: 72,
        h: 52,
        targetMap: 'loja_magix',
        spawnX: 640,
        spawnY: 525,
        spawnDir: 'up',
        indicator: 'up',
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
        id: 'magix_citizen_info',
        label: 'Cidadã de Magix',
        x: 785,
        y: 376,
        radius: 82,
        kind: 'dialogue',
        speakerName: 'Cidadã de Magix',
        text: 'Sejam bem-vindas à Praça Central! Para abrir o portão da Torre Nebulosa vocês precisam das 3 Chaves de Luz: derrotem o Guardião Corrompido na Floresta Negra (sul), vençam Sky e Brandon na Fonte Rubra (leste) e falem com Faragonda no Escritório de Alfea (norte)!',
      },
    ],
    npcs: [
      {
        id: 'npc_cidada_magix',
        name: 'Cidadã',
        sheet: 'magix_npcs',
        row: 1,
        idleCol: 0,
        talkCol: 1,
        x: 785,
        y: 372,
        displayHeight: 86,
        labelColor: '#67E8F9',
      },
    ],
    monsters: [],
    miniPos: { x: 54, y: 52 },
  },

  loja_magix: {
    id: 'loja_magix',
    name: 'Loja Mágica de Magix',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_loja_magix,
    ambient: 'magix_day',
    defaultSpawn: { x: 640, y: 525, dir: 'up' },
    walkBounds: { x: 48, y: 165, w: 1184, h: 520 },
    collisions: [
      { x: 0, y: 0, w: 1280, h: 215 },      // Parede superior, vitrais e prateleiras
      { x: 405, y: 215, w: 470, h: 102 },   // Balcão central da Lojista
      { x: 0, y: 0, w: 105, h: 542 },       // Parede esquerda e estante de pergaminhos
      { x: 185, y: 300, w: 118, h: 162 },   // Vitrine de vidro esquerda
      { x: 1168, y: 0, w: 112, h: 485 },    // Parede direita e balcão de cristais
      { x: 958, y: 268, w: 152, h: 98 },    // Mesa de poções à direita
      { x: 978, y: 422, w: 148, h: 96 },    // Arara de roupas mágicas
      { x: 1172, y: 488, w: 62, h: 50 },    // Baú no canto inferior direito
      { x: 0, y: 548, w: 520, h: 172 },     // Parede inferior esquerda
      { x: 760, y: 548, w: 520, h: 172 },   // Parede inferior direita
    ],
    warps: [
      {
        id: 'loja_to_magix',
        label: 'Praça de Magix',
        x: 565,
        y: 590,
        w: 150,
        h: 82,
        targetMap: 'praca_magix',
        spawnX: 378,
        spawnY: 282,
        spawnDir: 'down',
        indicator: 'down',
      },
    ],
    interactables: [
      {
        id: 'loja_magic_shop',
        label: 'Lojista · Comprar Itens',
        x: 640,
        y: 342,
        radius: 105,
        kind: 'shop',
        speakerName: 'Lojista de Magix · Boutique de Poções',
        text: 'Bem-vindas à Boutique de Poções de Magix! Escolha Poções de Vida, Éteres de Magix, Elixires Completos e Amuletos Purificadores usando suas moedas.',
      },
      {
        id: 'loja_magix_chest',
        label: 'Baú da Boutique',
        x: 1142,
        y: 518,
        radius: 86,
        kind: 'chest',
        speakerName: 'Baú da Loja Mágica',
        text: 'Você encontrou 90 moedas, 1 Poção de Vida e 1 Éter de Magix esquecidos junto às caixas de estoque!',
        chestCoins: 90,
        chestItemName: 'Poção de Vida + Éter de Magix',
        chestItems: [
          {
            id: 'pocao_vida',
            name: 'Poção de Vida',
            quantity: 1,
            healHp: 50,
            healMp: 0,
            iconKey: 'melonpan',
            description: 'Restaura +50 HP de uma aliada.',
          },
          {
            id: 'eter_magix',
            name: 'Éter de Magix',
            quantity: 1,
            healHp: 0,
            healMp: 30,
            iconKey: 'chocolate',
            description: 'Restaura +30 MP de uma aliada.',
          },
        ],
      },
    ],
    npcs: [
      {
        id: 'npc_lojista_magix',
        name: 'Lojista',
        sheet: 'magix_npcs',
        row: 0,
        idleCol: 0,
        talkCol: 1,
        x: 640,
        y: 238,
        displayHeight: 88,
        labelColor: '#E9D5FF',
      },
    ],
    monsters: [],
    miniPos: { x: 40, y: 40 },
  },

  patio_alfea: {
    id: 'patio_alfea',
    name: 'Pátio Externo de Alfea',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_patio_alfea,
    ambient: 'alfea_day',
    defaultSpawn: { x: 640, y: 605, dir: 'up' },
    walkBounds: { x: 0, y: 164, w: 1280, h: 556 },
    collisions: [
      { x: 0, y: 0, w: 1025, h: 205 },      // Fachada do castelo de Alfea
      { x: 1025, y: 0, w: 54, h: 196 },     // Muro/cipreste à esquerda do portão dourado leste
      { x: 1079, y: 0, w: 72, h: 162 },     // Mata acima do portão dourado leste
      { x: 1151, y: 0, w: 129, h: 720 },    // Muro/árvores laterais leste
      { x: 0, y: 0, w: 112, h: 356 },       // Muro/árvores acima da trilha oeste
      { x: 0, y: 424, w: 112, h: 296 },     // Muro/árvores abaixo da trilha oeste
      { x: 245, y: 310, w: 164, h: 132 },   // Fonte oeste
      { x: 870, y: 310, w: 164, h: 132 },   // Fonte leste
      { x: 0, y: 585, w: 540, h: 135 },     // Cerca viva inf-esq e pilar oeste
      { x: 740, y: 585, w: 540, h: 135 },   // Cerca viva inf-dir e pilar leste
    ],
    warps: [
      {
        id: 'alfea_to_magix',
        label: 'Praça de Magix',
        x: 545,
        y: 650,
        w: 190,
        h: 70,
        targetMap: 'praca_magix',
        spawnX: 640,
        spawnY: 195,
        spawnDir: 'down',
        indicator: 'down',
      },
      {
        id: 'alfea_to_salao',
        label: 'Entrar em Alfea',
        x: 595,
        y: 195,
        w: 90,
        h: 50,
        targetMap: 'salao_alfea',
        spawnX: 640,
        spawnY: 565,
        spawnDir: 'up',
        indicator: 'up',
      },
      {
        id: 'alfea_to_floresta',
        label: 'Floresta Negra',
        x: 0,
        y: 356,
        w: 68,
        h: 68,
        targetMap: 'floresta_negra',
        spawnX: 125,
        spawnY: 375,
        spawnDir: 'right',
        indicator: 'left',
      },
      {
        id: 'alfea_to_fonte',
        label: 'Fonte Rubra',
        x: 1079,
        y: 164,
        w: 72,
        h: 52,
        targetMap: 'fonte_rubra',
        spawnX: 640,
        spawnY: 570,
        spawnDir: 'up',
        indicator: 'right',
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
        text: 'Minhas queridas alunas e Guardiãs! Recuperei 100% do HP e MP de todo o grupo gratuitamente. Para quebrar a barreira roxa da Torre Nebulosa, venham falar comigo no meu Escritório (subindo pelo Salão Principal) para receber a Chave de Luz 3, vençam o treino na Fonte Rubra e derrotem o Guardião na Floresta Negra!',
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
      {
        id: 'ch5_nephrite_ambush',
        label: 'Cap. 5 · Emboscada de Nephrite',
        x: 640,
        y: 430,
        radius: 85,
        kind: 'ch5_ambush',
        speakerName: 'Constelação Sombria',
        text: 'As estrelas sobre o Pátio de Alfea estão pulsando com energia roxa. Uma presença sombria se aproxima do Anel de Solária...',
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

  salao_alfea: {
    id: 'salao_alfea',
    name: 'Salão Principal de Alfea',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_salao_alfea,
    ambient: 'alfea_day',
    defaultSpawn: { x: 640, y: 565, dir: 'up' },
    walkBounds: { x: 24, y: 110, w: 1232, h: 575 },
    collisions: [
      { x: 0, y: 0, w: 588, h: 215 },       // Parede superior esquerda
      { x: 692, y: 0, w: 588, h: 215 },     // Parede superior direita
      { x: 0, y: 215, w: 170, h: 150 },     // Parede acima da ala esquerda
      { x: 0, y: 446, w: 170, h: 274 },     // Parede abaixo da ala esquerda
      { x: 1110, y: 215, w: 170, h: 150 },  // Parede acima da ala direita
      { x: 1110, y: 446, w: 170, h: 274 },  // Parede abaixo da ala direita
      { x: 170, y: 446, w: 155, h: 52 },    // Coluna/divisória inf-esq
      { x: 955, y: 446, w: 155, h: 52 },    // Coluna/divisória inf-dir
      { x: 0, y: 632, w: 530, h: 88 },      // Parede inferior esquerda
      { x: 750, y: 632, w: 530, h: 88 },    // Parede inferior direita
      { x: 525, y: 185, w: 56, h: 132 },    // Corrimão esquerdo da escadaria
      { x: 699, y: 185, w: 56, h: 132 },    // Corrimão direito da escadaria
      { x: 315, y: 195, w: 96, h: 42 },     // Sofá sup-esq
      { x: 870, y: 195, w: 96, h: 42 },     // Sofá sup-dir
      { x: 320, y: 590, w: 86, h: 36 },     // Banco inf-esq
      { x: 875, y: 590, w: 86, h: 36 },     // Banco inf-dir
      { x: 1082, y: 216, w: 48, h: 44 },    // Baú sup-dir
    ],
    warps: [
      {
        id: 'salao_to_patio',
        label: 'Pátio de Alfea',
        x: 585,
        y: 615,
        w: 110,
        h: 72,
        targetMap: 'patio_alfea',
        spawnX: 640,
        spawnY: 280,
        spawnDir: 'down',
        indicator: 'down',
      },
      {
        id: 'salao_to_escritorio',
        label: 'Escritório de Faragonda',
        x: 590,
        y: 116,
        w: 100,
        h: 68,
        targetMap: 'escritorio_faragonda',
        spawnX: 640,
        spawnY: 545,
        spawnDir: 'up',
        indicator: 'up',
      },
      {
        id: 'salao_to_dormitorio',
        label: 'Dormitório das Winx',
        x: 26,
        y: 365,
        w: 96,
        h: 78,
        targetMap: 'dormitorio_winx',
        spawnX: 1085,
        spawnY: 405,
        spawnDir: 'left',
        indicator: 'left',
      },
      {
        id: 'salao_to_pocoes',
        label: 'Sala de Poções',
        x: 1155,
        y: 365,
        w: 98,
        h: 78,
        targetMap: 'sala_pocoes_alfea',
        spawnX: 168,
        spawnY: 396,
        spawnDir: 'right',
        indicator: 'right',
      },
    ],
    interactables: [
      {
        id: 'salao_alfea_chest',
        label: 'Baú Real de Alfea',
        x: 1078,
        y: 268,
        radius: 82,
        kind: 'chest',
        speakerName: 'Baú do Salão Principal',
        text: 'Você encontrou 100 moedas e 1 Poção de Vida escondidas na ala superior do Salão de Alfea!',
        chestCoins: 100,
        chestItemName: 'Poção de Vida',
        chestItems: [
          {
            id: 'pocao_vida',
            name: 'Poção de Vida',
            quantity: 1,
            healHp: 50,
            healMp: 0,
            iconKey: 'melonpan',
            description: 'Restaura +50 HP de uma aliada.',
          },
        ],
      },
      {
        id: 'ch5_stella_ring',
        label: 'Cap. 5 · Anel de Solária',
        x: 640,
        y: 410,
        radius: 85,
        kind: 'ch5_act1_ring',
        speakerName: 'Stella · Anel de Solária',
        text: 'O Anel de Solária está ressoando antes do evento conjunto entre Alfea e os Especialistas da Fonte Rubra!',
      },
    ],
    monsters: [],
    miniPos: { x: 42, y: 12 },
  },

  escritorio_faragonda: {
    id: 'escritorio_faragonda',
    name: 'Escritório da Diretora Faragonda',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_escritorio_faragonda,
    ambient: 'alfea_day',
    defaultSpawn: { x: 640, y: 545, dir: 'up' },
    walkBounds: { x: 170, y: 175, w: 940, h: 515 },
    collisions: [
      { x: 465, y: 145, w: 350, h: 172 },  // Pódio e mesa principal da Diretora Faragonda
      { x: 0, y: 0, w: 465, h: 218 },      // Estantes superiores esq
      { x: 815, y: 0, w: 465, h: 218 },    // Estantes superiores dir
      { x: 0, y: 270, w: 300, h: 155 },    // Estantes centrais esq
      { x: 980, y: 270, w: 300, h: 155 },  // Estantes centrais dir
      { x: 0, y: 455, w: 290, h: 175 },    // Estantes inferiores esq
      { x: 990, y: 455, w: 290, h: 175 },  // Estantes inferiores dir
      { x: 0, y: 625, w: 530, h: 95 },     // Parede inferior esq
      { x: 750, y: 625, w: 530, h: 95 },   // Parede inferior dir
      { x: 1072, y: 238, w: 46, h: 42 },   // Baú sup-dir
    ],
    warps: [
      {
        id: 'escritorio_to_salao',
        label: 'Salão de Alfea',
        x: 585,
        y: 615,
        w: 110,
        h: 72,
        targetMap: 'salao_alfea',
        spawnX: 640,
        spawnY: 255,
        spawnDir: 'down',
        indicator: 'down',
      },
    ],
    interactables: [
      {
        id: 'escritorio_faragonda_npc',
        label: 'Diretora Faragonda',
        x: 640,
        y: 336,
        radius: 96,
        kind: 'rest',
        speakerName: 'Diretora Faragonda',
        text: 'Sejam bem-vindas ao meu escritório! Restaurei gratuitamente 100% do HP e MP de todo o grupo. Como prova da confiança de Alfea, confio a vocês a Chave de Luz 3! Com ela, a chave da Floresta Negra e a da Fonte Rubra, os Portões da Torre Nebulosa se abrirão!',
      },
      {
        id: 'escritorio_griselda_npc',
        label: 'Inspetora Griselda',
        x: 375,
        y: 368,
        radius: 86,
        kind: 'dialogue',
        speakerName: 'Inspetora Griselda',
        text: 'Dica tática: posicione tanques como Brandon ou Makoto à frente para bloquear investidas inimigas e use Timmy, Tecna ou Ami para atingir alvos com alta DEF usando ataques mágicos e efeitos de controle!',
      },
      {
        id: 'escritorio_faragonda_chest',
        label: 'Baú da Diretoria',
        x: 1055,
        y: 288,
        radius: 82,
        kind: 'chest',
        speakerName: 'Baú do Escritório',
        text: 'Você encontrou 150 moedas, 1 Elixir Completo e o artefato Amuleto Guardião (+15% DEF Física e +15% RES Mágica)!',
        chestCoins: 150,
        chestItemName: 'Elixir Completo + Amuleto Guardião',
        chestArtifactId: 'amuleto_guardiao',
        chestItems: [
          {
            id: 'elixir_completo',
            name: 'Elixir Completo',
            quantity: 1,
            healHp: 120,
            healMp: 80,
            purifies: true,
            iconKey: 'cereais',
            description: 'Restaura +120 HP e +80 MP (cura total e purifica debuffs).',
          },
        ],
      },
    ],
    npcs: [
      {
        id: 'npc_faragonda_office',
        name: 'Faragonda',
        sheet: 'alfea_staff',
        row: 0,
        idleCol: 0,
        talkCol: 2,
        x: 640,
        y: 222,
        displayHeight: 88,
        labelColor: '#FDE68A',
      },
      {
        id: 'npc_griselda_office',
        name: 'Griselda',
        sheet: 'alfea_staff',
        row: 1,
        idleCol: 0,
        talkCol: 2,
        x: 370,
        y: 356,
        displayHeight: 90,
        labelColor: '#5EEAD4',
      },
    ],
    monsters: [],
    miniPos: { x: 42, y: 4 },
  },

  dormitorio_winx: {
    id: 'dormitorio_winx',
    name: 'Dormitório das Winx',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_dormitorio_winx,
    ambient: 'alfea_day',
    defaultSpawn: { x: 1085, y: 405, dir: 'left' },
    walkBounds: { x: 160, y: 215, w: 1095, h: 390 },
    collisions: [
      { x: 0, y: 0, w: 1280, h: 218 },     // Parede superior, penteadeiras e quartos
      { x: 1110, y: 0, w: 170, h: 355 },   // Parede direita acima da porta
      { x: 1110, y: 446, w: 170, h: 274 }, // Parede direita abaixo da porta
      { x: 0, y: 268, w: 320, h: 128 },    // Ala lateral esquerda sup
      { x: 0, y: 425, w: 320, h: 190 },    // Ala lateral esquerda inf
      { x: 0, y: 602, w: 1280, h: 118 },   // Parede inferior
      { x: 525, y: 305, w: 230, h: 172 },  // Sofás e mesa de chá central
      { x: 160, y: 210, w: 46, h: 44 },    // Baú sup-esq
    ],
    warps: [
      {
        id: 'dormitorio_to_salao',
        label: 'Salão de Alfea',
        x: 1165,
        y: 355,
        w: 92,
        h: 90,
        targetMap: 'salao_alfea',
        spawnX: 175,
        spawnY: 405,
        spawnDir: 'right',
        indicator: 'right',
      },
    ],
    interactables: [
      {
        id: 'dormitorio_winx_sofas',
        label: 'Sofás (Descansar)',
        x: 640,
        y: 392,
        radius: 150,
        kind: 'rest',
        speakerName: 'Sala Comunal das Winx',
        text: 'Um chá quentinho nos sofás do dormitório renova as forças de todo o grupo! HP e MP restaurados gratuitamente para 100%.',
      },
      {
        id: 'dormitorio_winx_chest',
        label: 'Baú do Dormitório',
        x: 198,
        y: 266,
        radius: 82,
        kind: 'chest',
        speakerName: 'Baú do Dormitório das Winx',
        text: 'Você encontrou 120 moedas, 1 Éter de Magix e o artefato Cristal de Mana (+10 MP Máximo e +3 MP/turno)!',
        chestCoins: 120,
        chestItemName: 'Éter de Magix + Cristal de Mana',
        chestArtifactId: 'cristal_mana',
        chestItems: [
          {
            id: 'eter_magix',
            name: 'Éter de Magix',
            quantity: 1,
            healHp: 0,
            healMp: 30,
            iconKey: 'chocolate',
            description: 'Restaura +30 MP de uma aliada.',
          },
        ],
      },
    ],
    npcs: [
      {
        id: 'npc_bloom_dorm',
        name: 'Bloom',
        sheet: 'explore4x4',
        exploreCacheKey: 'explore_4x4_bloom',
        facing: 'right',
        hideWhenLeaderId: 'bloom',
        row: 0,
        idleCol: 0,
        talkCol: 0,
        x: 472,
        y: 386,
        displayHeight: 76,
        labelColor: '#7DD3FC',
      },
      {
        id: 'npc_flora_dorm',
        name: 'Flora',
        sheet: 'explore4x4',
        exploreCacheKey: 'explore_4x4_flora',
        facing: 'left',
        hideWhenLeaderId: 'flora',
        row: 0,
        idleCol: 0,
        talkCol: 0,
        x: 806,
        y: 382,
        displayHeight: 76,
        labelColor: '#F9A8D4',
      },
      {
        id: 'npc_musa_dorm',
        name: 'Musa',
        sheet: 'explore4x4',
        exploreCacheKey: 'explore_4x4_musa',
        facing: 'down',
        hideWhenLeaderId: 'musa',
        row: 0,
        idleCol: 0,
        talkCol: 0,
        x: 640,
        y: 280,
        displayHeight: 74,
        labelColor: '#FDA4AF',
      },
      {
        id: 'npc_stella_dorm',
        name: 'Stella',
        sheet: 'cb',
        cbSheet: 1,
        facing: 'right',
        hideWhenLeaderId: 'stella',
        row: 3,
        idleCol: 0,
        talkCol: 1,
        x: 536,
        y: 516,
        displayHeight: 76,
        labelColor: '#FDE047',
      },
      {
        id: 'npc_tecna_dorm',
        name: 'Tecna',
        sheet: 'cb',
        cbSheet: 1,
        facing: 'left',
        flipX: true,
        hideWhenLeaderId: 'tecna',
        row: 3,
        idleCol: 2,
        talkCol: 3,
        x: 742,
        y: 516,
        displayHeight: 76,
        labelColor: '#D8B4FE',
      },
    ],
    monsters: [],
    miniPos: { x: 26, y: 12 },
  },

  sala_pocoes_alfea: {
    id: 'sala_pocoes_alfea',
    name: 'Sala de Poções e Magia',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_sala_pocoes_alfea,
    ambient: 'alfea_day',
    defaultSpawn: { x: 168, y: 396, dir: 'right' },
    walkBounds: { x: 24, y: 210, w: 1095, h: 455 },
    collisions: [
      { x: 0, y: 0, w: 165, h: 350 },     // Parede esq acima da porta
      { x: 0, y: 442, w: 165, h: 278 },   // Parede esq abaixo da porta
      { x: 1110, y: 0, w: 170, h: 720 },  // Parede direita e armários
      { x: 0, y: 0, w: 465, h: 215 },     // Estantes sup-esq
      { x: 815, y: 0, w: 465, h: 215 },   // Estantes sup-dir
      { x: 465, y: 135, w: 350, h: 175 }, // Pódio do caldeirão e bancada central
      { x: 215, y: 235, w: 155, h: 52 },  // Bancada sup-esq
      { x: 910, y: 235, w: 155, h: 52 },  // Bancada sup-dir
      { x: 215, y: 326, w: 155, h: 46 },  // Fileira 1
      { x: 418, y: 326, w: 155, h: 46 },
      { x: 706, y: 326, w: 155, h: 46 },
      { x: 910, y: 326, w: 155, h: 46 },
      { x: 215, y: 410, w: 155, h: 46 },  // Fileira 2
      { x: 418, y: 410, w: 155, h: 46 },
      { x: 706, y: 410, w: 155, h: 46 },
      { x: 910, y: 410, w: 155, h: 46 },
      { x: 215, y: 492, w: 155, h: 46 },  // Fileira 3
      { x: 418, y: 492, w: 155, h: 46 },
      { x: 706, y: 492, w: 155, h: 46 },
      { x: 910, y: 492, w: 155, h: 46 },
      { x: 0, y: 602, w: 505, h: 118 },   // Parede inferior esq
      { x: 790, y: 602, w: 490, h: 118 }, // Parede inferior dir
      { x: 505, y: 658, w: 285, h: 62 },  // Fundo do nicho do baú
    ],
    warps: [
      {
        id: 'pocoes_to_salao',
        label: 'Salão de Alfea',
        x: 22,
        y: 350,
        w: 96,
        h: 90,
        targetMap: 'salao_alfea',
        spawnX: 1095,
        spawnY: 405,
        spawnDir: 'left',
        indicator: 'left',
      },
    ],
    interactables: [
      {
        id: 'sala_pocoes_chest',
        label: 'Baú de Poções',
        x: 735,
        y: 616,
        radius: 86,
        kind: 'chest',
        speakerName: 'Baú do Laboratório de Poções',
        text: 'Você encontrou 60 moedas, 2 Poções de Vida e 1 Éter de Magix!',
        chestCoins: 60,
        chestItemName: '2× Poção de Vida + 1× Éter de Magix',
        chestItems: [
          {
            id: 'pocao_vida',
            name: 'Poção de Vida',
            quantity: 2,
            healHp: 50,
            healMp: 0,
            iconKey: 'melonpan',
            description: 'Restaura +50 HP de uma aliada.',
          },
          {
            id: 'eter_magix',
            name: 'Éter de Magix',
            quantity: 1,
            healHp: 0,
            healMp: 30,
            iconKey: 'chocolate',
            description: 'Restaura +30 MP de uma aliada.',
          },
        ],
      },
      {
        id: 'pocoes_livro_fisico',
        label: 'Tomo: Dano Físico',
        x: 495,
        y: 348,
        radius: 78,
        kind: 'dialogue',
        speakerName: 'Tomo: Ataques Físicos vs. DEF',
        text: 'Golpes físicos escalam com ATQ e sofrem redução pela DEF inimiga. Espadachins e guerreiras como Sky, Brandon, Riven e Sailor Jupiter são letais contra magos e bruxas de defesa física baixa!',
      },
      {
        id: 'pocoes_livro_magico',
        label: 'Grimório: Dano Mágico',
        x: 784,
        y: 432,
        radius: 78,
        kind: 'dialogue',
        speakerName: 'Grimório: Ataques Mágicos vs. RES',
        text: 'Feitiços escalam com MAG e ignoram armadura física, sendo reduzidos apenas por RES. Use Bloom, Stella, Ami, Tecna ou Timmy contra monstros blindados de alta DEF como o Minotauro de Magix!',
      },
      {
        id: 'pocoes_caldeirao',
        label: 'Caldeirão Dourado',
        x: 640,
        y: 332,
        radius: 82,
        kind: 'dialogue',
        speakerName: 'Caldeirão do Prof. Palladium',
        text: 'A essência borbulhante ensina uma regra de ouro: contra chefes que aplicam Queimadura, Silêncio ou Paralisia, tenha sempre um Amuleto Purificador ou Elixir Completo na mochila!',
      },
    ],
    monsters: [],
    miniPos: { x: 64, y: 12 },
  },

  fonte_rubra: {
    id: 'fonte_rubra',
    name: 'Pátio da Fonte Rubra',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_fonte_rubra,
    ambient: 'red_fountain',
    defaultSpawn: { x: 640, y: 570, dir: 'up' },
    walkBounds: { x: 96, y: 175, w: 1084, h: 525 },
    collisions: [
      { x: 0, y: 0, w: 200, h: 280 },        // Torre esquerda da fortaleza noroeste
      { x: 200, y: 0, w: 165, h: 230 },      // Fachada superior acima da porta da fortaleza
      { x: 0, y: 280, w: 185, h: 55 },       // Muro/balaustrada inferior da fortaleza
      { x: 365, y: 0, w: 915, h: 175 },      // Muralha norte externa
      { x: 0, y: 265, w: 102, h: 455 },      // Muralha externa esquerda
      { x: 1175, y: 175, w: 105, h: 545 },   // Muralha externa direita
      { x: 0, y: 655, w: 565, h: 65 },       // Muralha inferior esquerda do portão sul
      { x: 715, y: 655, w: 565, h: 65 },     // Muralha inferior direita do portão sul
      { x: 958, y: 195, w: 186, h: 132 },    // Nave dos Especialistas estacionada à direita
      { x: 92, y: 515, w: 72, h: 72 },       // Alvos de treino (inf-esq)
      { x: 140, y: 590, w: 135, h: 58 },     // Três bonecos de treino (inf-esq)
      { x: 48, y: 456, w: 315, h: 36 },      // Mureta divisória interna esquerda
      { x: 918, y: 456, w: 315, h: 36 },     // Mureta divisória interna direita
    ],
    warps: [
      {
        id: 'fonte_to_magix',
        label: 'Praça de Magix',
        x: 565,
        y: 625,
        w: 150,
        h: 72,
        targetMap: 'praca_magix',
        spawnX: 1152,
        spawnY: 344,
        spawnDir: 'left',
        indicator: 'down',
      },
      {
        id: 'fonte_to_interior',
        label: 'Centro Tático',
        x: 225,
        y: 242,
        w: 100,
        h: 64,
        targetMap: 'interior_fonte_rubra',
        spawnX: 640,
        spawnY: 540,
        spawnDir: 'up',
        indicator: 'up',
      },
    ],
    interactables: [
      {
        id: 'fonte_arena_mission',
        label: 'Sky & Brandon · Arena',
        x: 640,
        y: 410,
        radius: 145,
        kind: 'red_fountain_mission',
        speakerName: 'Sky & Brandon · Arena da Fonte Rubra',
        text: 'Quer testar sua formação em um treino tático amistoso 10×6 contra mim, Brandon, Timmy e Riven? Se vencerem, entregaremos a Chave de Luz 2 e estaremos todos prontos para lutar ao seu lado!',
      },
      {
        id: 'fonte_ship',
        label: 'Nave dos Especialistas',
        x: 910,
        y: 375,
        radius: 74,
        kind: 'dialogue',
        speakerName: 'Computador da Nave',
        text: 'Os sensores confirmam que a energia da Torre Nebulosa cresce a cada minuto. Conversem com Timmy e Riven no Centro Tático e vençam o treino de Sky e Brandon na arena!',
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
        hideWhenLeaderId: 'sky',
        questMarker: 'red_swords',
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
        hideWhenLeaderId: 'brandon',
        questMarker: 'red_swords',
      },
    ],
    monsters: [],
    miniPos: { x: 54, y: 82 },
  },

  interior_fonte_rubra: {
    id: 'interior_fonte_rubra',
    name: 'Centro Tático da Fonte Rubra',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_interior_fonte_rubra,
    ambient: 'red_fountain',
    defaultSpawn: { x: 640, y: 540, dir: 'up' },
    walkBounds: { x: 48, y: 150, w: 1184, h: 535 },
    collisions: [
      { x: 48, y: 150, w: 260, h: 72 },     // Suportes de espadas sup-esq
      { x: 48, y: 220, w: 58, h: 350 },     // Parede e armas laterais esq
      { x: 132, y: 272, w: 116, h: 66 },    // Vitrine de espadas
      { x: 132, y: 376, w: 116, h: 68 },    // Vitrine de escudos e bestas
      { x: 132, y: 482, w: 118, h: 56 },    // Bancada de ferramentas inf-esq
      { x: 278, y: 256, w: 34, h: 80 },     // Mesa auxiliar arsenal
      { x: 308, y: 150, w: 102, h: 174 },   // Divisória sup arsenal/comando
      { x: 308, y: 412, w: 102, h: 178 },   // Divisória inf arsenal/comando
      { x: 410, y: 140, w: 462, h: 118 },   // Consoles e telas de comando
      { x: 545, y: 340, w: 190, h: 118 },   // Mesa holográfica azul central
      { x: 872, y: 150, w: 102, h: 174 },   // Divisória sup comando/armários
      { x: 872, y: 412, w: 102, h: 178 },   // Divisória inf comando/armários
      { x: 974, y: 150, w: 162, h: 82 },    // Armários superiores
      { x: 1146, y: 185, w: 54, h: 42 },    // Baú sup-dir sala dos armários
      { x: 1110, y: 286, w: 120, h: 286 },  // Armaduras, capacetes e armários dir
      { x: 974, y: 465, w: 46, h: 85 },     // Terminal inferior direito
      { x: 0, y: 580, w: 582, h: 140 },     // Parede inferior esquerda
      { x: 698, y: 580, w: 582, h: 140 },   // Parede inferior direita
    ],
    warps: [
      {
        id: 'interior_fonte_to_patio',
        label: 'Pátio da Fonte Rubra',
        x: 582,
        y: 602,
        w: 116,
        h: 72,
        targetMap: 'fonte_rubra',
        spawnX: 300,
        spawnY: 348,
        spawnDir: 'down',
        indicator: 'down',
      },
    ],
    interactables: [
      {
        id: 'rf_timmy_tactics',
        label: 'Timmy (Táticas)',
        x: 498,
        y: 316,
        radius: 86,
        kind: 'dialogue',
        speakerName: 'Timmy · Terminais de Comando',
        text: 'Os dados confirmam: ataques Mágicos ignoram DEF e atingem inimigos blindados como o Troll do Pântano, mas monstros místicos como as Gárgulas resistem melhor via RES. Vençam o desafio na arena externa com Sky e Brandon para desbloquear todos os 4 Especialistas!',
      },
      {
        id: 'rf_riven_tactics',
        label: 'Riven (Arsenal)',
        x: 786,
        y: 396,
        radius: 86,
        kind: 'dialogue',
        speakerName: 'Riven · Mesa Holográfica',
        text: 'Dica rápida: golpes Físicos de espadas e punhos perfuram fácil alvos de baixa DEF. Assim que derrotarem o treino da arena lá fora, meu estilo ágil e as defesas de Sky e Brandon estarão liberados na Seleção de Equipe!',
      },
      {
        id: 'interior_fonte_chest',
        label: 'Baú do Arsenal',
        x: 1152,
        y: 256,
        radius: 82,
        kind: 'chest',
        speakerName: 'Baú da Sala dos Armários',
        text: 'Você encontrou 120 moedas, Amuleto Purificador, Poção de Vida e o artefato Manopla da Fonte Rubra (+15% ATQ e +10% Precisão)!',
        chestCoins: 120,
        chestItemName: 'Amuleto Purificador + Manopla da Fonte Rubra',
        chestArtifactId: 'manopla_fonte_rubra',
        chestItems: [
          {
            id: 'amuleto_purificador',
            name: 'Amuleto Purificador',
            quantity: 1,
            healHp: 25,
            healMp: 0,
            purifies: true,
            iconKey: 'cereais',
            description: 'Purifica todos os status negativos e restaura +25 HP.',
          },
          {
            id: 'pocao_vida',
            name: 'Poção de Vida',
            quantity: 1,
            healHp: 50,
            healMp: 0,
            iconKey: 'melonpan',
            description: 'Restaura +50 HP de uma aliada.',
          },
        ],
      },
    ],
    npcs: [
      {
        id: 'npc_timmy_rf',
        name: 'Timmy',
        sheet: 'specialists',
        row: 2,
        idleCol: 0,
        talkCol: 2,
        x: 498,
        y: 306,
        displayHeight: 86,
        labelColor: '#93C5FD',
        hideWhenLeaderId: 'timmy',
      },
      {
        id: 'npc_riven_rf',
        name: 'Riven',
        sheet: 'specialists',
        row: 3,
        idleCol: 0,
        talkCol: 2,
        x: 786,
        y: 386,
        displayHeight: 88,
        flipX: true,
        labelColor: '#F0ABFC',
        hideWhenLeaderId: 'riven',
      },
    ],
    monsters: [],
    miniPos: { x: 40, y: 88 },
  },

  floresta_negra: {
    id: 'floresta_negra',
    name: 'Floresta Negra',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_floresta_negra,
    ambient: 'dark_forest',
    defaultSpawn: { x: 125, y: 375, dir: 'right' },
    walkBounds: { x: 0, y: 118, w: 1280, h: 520 },
    collisions: [
      { x: 0, y: 0, w: 330, h: 270 },      // Mata fechada sup-esq (deixa trilha do baú aberta!)
      { x: 505, y: 0, w: 395, h: 225 },    // Árvores centro-norte
      { x: 900, y: 0, w: 220, h: 242 },    // Rio ao norte da ponte de madeira
      { x: 1120, y: 0, w: 160, h: 225 },   // Árvores ao norte da saída leste
      { x: 900, y: 338, w: 220, h: 160 },  // Rio entre a ponte leste e a passarela inferior
      { x: 1120, y: 365, w: 160, h: 355 }, // Mata ao sul da saída leste
      { x: 0, y: 455, w: 260, h: 265 },    // Pântano abaixo da estrada oeste
      { x: 260, y: 485, w: 175, h: 235 },  // Margem do pântano inf-esq
      { x: 435, y: 505, w: 185, h: 215 },  // Pântano à esquerda da passarela de madeira
      { x: 620, y: 556, w: 255, h: 164 },  // Pântano abaixo da passarela de madeira horizontal
      { x: 875, y: 598, w: 245, h: 122 },  // Pântano abaixo da rampa diagonal da passarela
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
        spawnX: 640,
        spawnY: 600,
        spawnDir: 'up',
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
        spawnY: 392,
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
        text: 'Você encontrou +120 Moedas Estelares e o artefato Botas Aladas de Magix (+1 MOV e +10% Evasão)!',
        chestCoins: 120,
        chestItemName: 'Botas Aladas de Magix',
        chestArtifactId: 'botas_aladas_magix',
      },
    ],
    monsters: [
      {
        id: 'floresta_patrol_1',
        kind: 'troll_pantano',
        label: 'Troll do Pântano Negro',
        encounterTier: 'forest',
        baseX: 525,
        baseY: 365,
        patrolRadiusX: 70,
        patrolRadiusY: 28,
        speed: 1.05,
        phaseOffset: 0,
        sightRadius: 170,
        chaseSpeed: 124,
        leashRadius: 265,
      },
      {
        id: 'floresta_patrol_2',
        kind: 'troll_pantano',
        label: 'Troll do Pântano Negro',
        encounterTier: 'forest',
        baseX: 715,
        baseY: 432,
        patrolRadiusX: 58,
        patrolRadiusY: 30,
        speed: 0.9,
        phaseOffset: 2.2,
        sightRadius: 170,
        chaseSpeed: 124,
        leashRadius: 265,
      },
      {
        id: 'floresta_boss_guardiao',
        kind: 'guardiao_pantano',
        label: 'Guardião Corrompido (Chefe)',
        encounterTier: 'forest_boss',
        baseX: 785,
        baseY: 295,
        patrolRadiusX: 28,
        patrolRadiusY: 10,
        speed: 0.55,
        phaseOffset: 0.6,
        sightRadius: 195,
        chaseSpeed: 108,
        leashRadius: 290,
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
    defaultSpawn: { x: 135, y: 392, dir: 'right' },
    walkBounds: { x: 0, y: 210, w: 1130, h: 375 },
    collisions: [
      { x: 0, y: 0, w: 350, h: 338 },        // Penhasco e parapeito norte da ponte oeste
      { x: 0, y: 448, w: 350, h: 272 },      // Penhasco e parapeito sul da ponte oeste
      { x: 350, y: 0, w: 280, h: 245 },      // Muralha superior esquerda da fortaleza
      { x: 870, y: 0, w: 410, h: 245 },      // Muralha superior direita da fortaleza
      { x: 1125, y: 0, w: 155, h: 720 },     // Penhasco e parapeito leste
      { x: 350, y: 555, w: 265, h: 165 },    // Muralha/grade inferior esquerda
      { x: 615, y: 575, w: 275, h: 145 },    // Muralha/grade inferior central
      { x: 890, y: 555, w: 390, h: 165 },    // Muralha/grade inferior direita
      { x: 612, y: 205, w: 60, h: 66 },      // Estátua de gárgula esquerda
      { x: 828, y: 205, w: 60, h: 66 },      // Estátua de gárgula direita
      { x: 574, y: 262, w: 46, h: 42 },      // Braseiro roxo à esquerda do portão
      { x: 880, y: 262, w: 46, h: 42 },      // Braseiro roxo à direita do portão
      { x: 362, y: 280, w: 42, h: 46 },      // Braseiro roxo entrada sup-esq
      { x: 362, y: 458, w: 42, h: 48 },      // Braseiro roxo entrada inf-esq
      { x: 1082, y: 280, w: 42, h: 46 },     // Braseiro roxo canto sup-dir
      { x: 1082, y: 455, w: 42, h: 48 },     // Braseiro roxo canto inf-dir
      { x: 638, y: 528, w: 44, h: 44 },      // Braseiro roxo inferior esquerdo
      { x: 818, y: 528, w: 44, h: 44 },      // Braseiro roxo inferior direito
      { x: 665, y: 180, w: 170, h: 98 },     // Portão duplo selado pela barreira roxa
    ],
    warps: [
      {
        id: 'torre_to_floresta',
        label: 'Floresta Negra',
        x: 0,
        y: 340,
        w: 62,
        h: 108,
        targetMap: 'floresta_negra',
        spawnX: 1140,
        spawnY: 290,
        spawnDir: 'left',
        indicator: 'left',
      },
      {
        id: 'torre_to_corredor',
        label: 'Interior da Torre',
        x: 685,
        y: 215,
        w: 130,
        h: 60,
        targetMap: 'corredor_torre_nebulosa',
        spawnX: 640,
        spawnY: 530,
        spawnDir: 'up',
        indicator: 'up',
        requiresCloudTowerUnsealed: true,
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
        kind: 'gargula_torre',
        label: 'Gárgula da Torre Nebulosa',
        encounterTier: 'cloud_tower',
        baseX: 590,
        baseY: 412,
        patrolRadiusX: 95,
        patrolRadiusY: 36,
        speed: 1.25,
        phaseOffset: 0.4,
        sightRadius: 185,
        chaseSpeed: 146,
        leashRadius: 295,
      },
      {
        id: 'torre_patrol_2',
        kind: 'gargula_torre',
        label: 'Gárgula da Torre Nebulosa',
        encounterTier: 'cloud_tower',
        baseX: 920,
        baseY: 425,
        patrolRadiusX: 72,
        patrolRadiusY: 45,
        speed: 1.15,
        phaseOffset: 2.6,
        sightRadius: 185,
        chaseSpeed: 146,
        leashRadius: 295,
      },
    ],
    sealedBarrier: { x: 678, y: 196, w: 146, h: 78 },
    miniPos: { x: 88, y: 52 },
  },

  corredor_torre_nebulosa: {
    id: 'corredor_torre_nebulosa',
    name: 'Corredor Orgânico · Torre Nebulosa',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_corredor_torre_nebulosa,
    ambient: 'cloud_tower',
    defaultSpawn: { x: 640, y: 530, dir: 'up' },
    walkBounds: { x: 108, y: 120, w: 1076, h: 550 },
    collisions: [
      { x: 0, y: 0, w: 560, h: 245 },       // Parede superior esquerda, vitral e estandarte
      { x: 720, y: 0, w: 560, h: 245 },     // Parede superior direita, vitral e estandarte
      { x: 0, y: 245, w: 138, h: 475 },     // Parede esquerda e cristais roxos
      { x: 1142, y: 245, w: 138, h: 18 },   // Borda direita acima do portal roxo
      { x: 1138, y: 370, w: 142, h: 350 },  // Parede direita abaixo do portal roxo e cristais
      { x: 0, y: 586, w: 558, h: 134 },     // Balaustrada inferior esquerda
      { x: 722, y: 586, w: 558, h: 134 },   // Balaustrada inferior direita
    ],
    warps: [
      {
        id: 'corredor_to_torre',
        label: 'Portões da Torre',
        x: 568,
        y: 598,
        w: 144,
        h: 68,
        targetMap: 'torre_nebulosa',
        spawnX: 750,
        spawnY: 325,
        spawnDir: 'down',
        indicator: 'down',
      },
      {
        id: 'corredor_to_lab',
        label: 'Laboratório de Alquimia',
        x: 572,
        y: 128,
        w: 136,
        h: 72,
        targetMap: 'laboratorio_torre_nebulosa',
        spawnX: 640,
        spawnY: 535,
        spawnDir: 'up',
        indicator: 'up',
      },
      {
        id: 'corredor_to_coracao',
        label: 'Câmara do Coração',
        x: 1100,
        y: 266,
        w: 80,
        h: 96,
        targetMap: 'coracao_torre_nebulosa',
        spawnX: 195,
        spawnY: 345,
        spawnDir: 'right',
        indicator: 'portal',
      },
    ],
    interactables: [
      {
        id: 'corredor_banner_info',
        label: 'Selo da Torre',
        x: 340,
        y: 288,
        radius: 76,
        kind: 'dialogue',
        speakerName: 'Corredor Orgânico da Torre Nebulosa',
        text: 'As raízes vivas desta torre pulsam com magia roxa e esmeralda. A escadaria verde ao norte leva ao Laboratório de Alquimia; o portal roxo à direita conduz à Câmara do Coração.',
      },
    ],
    monsters: [],
    miniPos: { x: 88, y: 34 },
  },

  coracao_torre_nebulosa: {
    id: 'coracao_torre_nebulosa',
    name: 'Câmara do Coração · Torre Nebulosa',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_coracao_torre_nebulosa,
    ambient: 'cloud_tower',
    defaultSpawn: { x: 195, y: 345, dir: 'right' },
    walkBounds: { x: 52, y: 185, w: 1170, h: 400 },
    collisions: [
      { x: 472, y: 0, w: 336, h: 282 },     // Pedestal e degraus do Coração da Torre Nebulosa
      { x: 402, y: 0, w: 72, h: 248 },      // Coluna esquerda com vidro verde
      { x: 806, y: 0, w: 72, h: 248 },      // Coluna direita com vidro verde
      { x: 0, y: 0, w: 402, h: 224 },       // Parede superior esquerda
      { x: 878, y: 0, w: 402, h: 224 },     // Parede superior direita
      { x: 196, y: 205, w: 108, h: 72 },    // Pedestal de cristal roxo sup-esq
      { x: 974, y: 205, w: 108, h: 72 },    // Pedestal de cristal roxo sup-dir
      { x: 1138, y: 292, w: 142, h: 158 },  // Pedestal de cristal na parede direita
      { x: 1192, y: 0, w: 88, h: 720 },     // Parede direita externa
      { x: 0, y: 0, w: 108, h: 278 },       // Parede esquerda acima do portal roxo
      { x: 0, y: 418, w: 108, h: 302 },     // Parede esquerda abaixo do portal roxo
      { x: 0, y: 562, w: 1280, h: 158 },    // Balaustrada e cristais inferiores
    ],
    warps: [
      {
        id: 'coracao_to_corredor',
        label: 'Corredor Orgânico',
        x: 56,
        y: 284,
        w: 88,
        h: 128,
        targetMap: 'corredor_torre_nebulosa',
        spawnX: 1048,
        spawnY: 315,
        spawnDir: 'left',
        indicator: 'portal',
      },
    ],
    interactables: [
      {
        id: 'coracao_cristal_altar',
        label: 'Coração da Torre Nebulosa',
        x: 640,
        y: 316,
        radius: 92,
        kind: 'dialogue',
        speakerName: 'Coração da Torre Nebulosa',
        text: 'O cristal central suspenso vibra com energia arcana ancestral! Todo o salão do selo no chão está livre para grandes confrontos táticos 10×6.',
      },
      {
        id: 'ch7_heart_zoisite',
        label: 'Emboscada de Zoisite (Cap. 7)',
        x: 640,
        y: 416,
        radius: 118,
        kind: 'ch7_act2_zoisite',
        speakerName: 'Zoisite & Icy',
        text: 'Zoisite e Icy aguardam no selo central com uma Gárgula e um Espectro Sombrio!',
      },
    ],
    monsters: [],
    miniPos: { x: 96, y: 22 },
  },

  laboratorio_torre_nebulosa: {
    id: 'laboratorio_torre_nebulosa',
    name: 'Laboratório de Alquimia · Torre Nebulosa',
    region: 'Dimensão Mágica',
    bgUrl: OVERWORLD_MAP_ASSETS.bg_laboratorio_torre_nebulosa,
    ambient: 'cloud_tower',
    defaultSpawn: { x: 640, y: 535, dir: 'up' },
    walkBounds: { x: 48, y: 155, w: 1184, h: 515 },
    collisions: [
      { x: 480, y: 0, w: 320, h: 242 },     // Caldeirão central e pedestais de orbe roxo
      { x: 0, y: 0, w: 480, h: 196 },       // Estantes de poções e cristais sup-esq
      { x: 800, y: 0, w: 480, h: 196 },     // Estantes de poções e cristais sup-dir
      { x: 118, y: 208, w: 222, h: 72 },    // Mesa de alquimia sup-esq
      { x: 942, y: 208, w: 222, h: 72 },    // Mesa de alquimia sup-dir
      { x: 0, y: 266, w: 92, h: 168 },      // Cápsula verde esquerda
      { x: 1188, y: 266, w: 92, h: 168 },   // Cápsula verde direita
      { x: 102, y: 368, w: 198, h: 86 },    // Mesa de alquimia e banquinho centro-esq
      { x: 1018, y: 368, w: 198, h: 86 },   // Mesa de alquimia e banquinho centro-dir
      { x: 0, y: 468, w: 106, h: 252 },     // Prateleira inferior esquerda
      { x: 1174, y: 468, w: 106, h: 252 },  // Prateleira inferior direita
      { x: 0, y: 594, w: 558, h: 126 },     // Balaustrada inferior esquerda
      { x: 722, y: 594, w: 558, h: 126 },   // Balaustrada inferior direita
    ],
    warps: [
      {
        id: 'lab_to_corredor',
        label: 'Corredor Orgânico',
        x: 568,
        y: 604,
        w: 144,
        h: 62,
        targetMap: 'corredor_torre_nebulosa',
        spawnX: 640,
        spawnY: 265,
        spawnDir: 'down',
        indicator: 'down',
      },
    ],
    interactables: [
      {
        id: 'ch7_lab_mirta',
        label: 'Falar com Mirta (Cap. 7)',
        x: 500,
        y: 392,
        radius: 92,
        kind: 'ch7_act1_mirta',
        speakerName: 'Mirta',
        text: 'Rápido, antes que Icy nos veja! Tenho um aviso urgente sobre a emboscada na Câmara do Coração!',
      },
      {
        id: 'lab_caldeirao_info',
        label: 'Caldeirão Alquímico',
        x: 640,
        y: 284,
        radius: 88,
        kind: 'dialogue',
        speakerName: 'Caldeirão das Bruxas',
        text: 'Vapores esmeralda sobem do caldeirão marcado pela lua crescente. As poções aqui misturam energia da Torre Nebulosa com essências dimensionais.',
      },
      {
        id: 'lab_mesa_info',
        label: 'Grimório de Alquimia',
        x: 356,
        y: 392,
        radius: 74,
        kind: 'dialogue',
        speakerName: 'Grimório das Bruxas',
        text: 'Páginas abertas revelam fórmulas para energizar o Coração da Torre Nebulosa e proteger os selos arcanos do salão principal.',
      },
      {
        id: 'lab_bau_alquimia',
        label: 'Baú Alquímico',
        x: 964,
        y: 536,
        radius: 76,
        kind: 'chest',
        speakerName: 'Baú do Laboratório',
        text: 'Você encontrou 180 moedas e 1 Elixir Completo guardados no Laboratório de Alquimia!',
        chestCoins: 180,
        chestItemName: 'Elixir Completo',
        chestItems: [
          {
            id: 'elixir_completo',
            name: 'Elixir Completo',
            quantity: 1,
            healHp: 120,
            healMp: 80,
            purifies: true,
            iconKey: 'cereais',
            description: 'Restaura +120 HP e +80 MP (cura total e purifica debuffs).',
          },
        ],
      },
    ],
    npcs: [
      {
        id: 'npc_mirta_lab',
        name: 'Mirta',
        sheet: 'ch7_mirta',
        row: 0,
        idleCol: 0,
        talkCol: 2,
        x: 500,
        y: 392,
        displayHeight: 82,
        labelColor: '#FDBA74',
        questMarker: 'gold_excl',
      },
    ],
    monsters: [],
    miniPos: { x: 82, y: 18 },
  },
};

export const OVERWORLD_MAP_LIST: readonly OverworldMapDef[] = Object.values(OVERWORLD_MAPS);

function rectsOverlap(a: OverworldRect, b: OverworldRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export interface WalkabilityOptions {
  /** When true, removes the Cloud Tower purple barrier collision after gathering all 3 Light Keys */
  cloudTowerUnsealed?: boolean;
}

export function isCloudTowerBarrierCollision(map: OverworldMapDef, col: OverworldRect): boolean {
  if (map.id !== 'torre_nebulosa') return false;
  return col.x === 665 && col.y === 180 && col.w === 170 && col.h === 98;
}

export const OVERWORLD_FOOT_HALF_W = 8;
export const OVERWORLD_FOOT_HALF_H = 5;

export function isPointWalkable(
  map: OverworldMapDef,
  x: number,
  y: number,
  halfW = OVERWORLD_FOOT_HALF_W,
  halfH = OVERWORLD_FOOT_HALF_H,
  options?: WalkabilityOptions
): boolean {
  const box: OverworldRect = { x: x - halfW, y: y - halfH, w: halfW * 2, h: halfH * 2 };
  const b = map.walkBounds;
  if (box.x < b.x || box.y < b.y || box.x + box.w > b.x + b.w || box.y + box.h > b.y + b.h) {
    return false;
  }
  for (const col of map.collisions) {
    if (options?.cloudTowerUnsealed && isCloudTowerBarrierCollision(map, col)) {
      continue;
    }
    if (rectsOverlap(box, col)) return false;
  }
  return true;
}

/**
 * Bounded radial spiral search that eases an overlapped foot position
 * smoothly onto the nearest open walkable pixel on an overworld map.
 */
export function findNearestWalkableOverworld(
  map: OverworldMapDef,
  x: number,
  y: number,
  halfW = OVERWORLD_FOOT_HALF_W,
  halfH = OVERWORLD_FOOT_HALF_H,
  options?: WalkabilityOptions,
  maxRadius = 48
): { x: number; y: number } | null {
  if (isPointWalkable(map, x, y, halfW, halfH, options)) {
    return { x, y };
  }
  const ringStep = 4;
  for (let r = ringStep; r <= maxRadius; r += ringStep) {
    const samples = Math.max(8, Math.round((Math.PI * 2 * r) / ringStep));
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      const cx = x + Math.cos(ang) * r;
      const cy = y + Math.sin(ang) * r;
      if (isPointWalkable(map, cx, cy, halfW, halfH, options)) {
        return { x: cx, y: cy };
      }
    }
  }
  return null;
}

export function clampAndSlideMovement(
  map: OverworldMapDef,
  curX: number,
  curY: number,
  dx: number,
  dy: number,
  options?: WalkabilityOptions
): { x: number; y: number } {
  let startX = curX;
  let startY = curY;
  if (!isPointWalkable(map, startX, startY, OVERWORLD_FOOT_HALF_W, OVERWORLD_FOOT_HALF_H, options)) {
    const free = findNearestWalkableOverworld(
      map,
      startX,
      startY,
      OVERWORLD_FOOT_HALF_W,
      OVERWORLD_FOOT_HALF_H,
      options
    );
    if (!free) {
      return { x: curX, y: curY };
    }
    startX = free.x;
    startY = free.y;
  }
  let nextX = startX;
  let nextY = startY;
  if (isPointWalkable(map, startX + dx, startY, OVERWORLD_FOOT_HALF_W, OVERWORLD_FOOT_HALF_H, options)) {
    nextX = startX + dx;
  }
  if (isPointWalkable(map, nextX, startY + dy, OVERWORLD_FOOT_HALF_W, OVERWORLD_FOOT_HALF_H, options)) {
    nextY = startY + dy;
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

/**
 * Resolve o destino real de saídas compartilhadas (caminho oeste da Floresta Negra
 * e portão metálico sul da Fonte Rubra), devolvendo o jogador a Alfea quando entrou
 * por lá ou à Praça Central de Magix por padrão.
 */
export function resolveDynamicWarpDestination(
  fromMap: OverworldMapId,
  warp: OverworldWarpZone,
  returnSourceByMap?: Partial<Record<OverworldMapId, OverworldMapId>>
): Pick<OverworldWarpZone, 'targetMap' | 'spawnX' | 'spawnY' | 'spawnDir' | 'label'> {
  const prev = returnSourceByMap?.[fromMap];
  if (fromMap === 'floresta_negra' && warp.id === 'floresta_to_magix' && prev === 'patio_alfea') {
    return {
      targetMap: 'patio_alfea',
      spawnX: 116,
      spawnY: 390,
      spawnDir: 'right',
      label: 'Pátio de Alfea',
    };
  }
  if (fromMap === 'fonte_rubra' && warp.id === 'fonte_to_magix' && prev === 'patio_alfea') {
    return {
      targetMap: 'patio_alfea',
      spawnX: 1115,
      spawnY: 262,
      spawnDir: 'down',
      label: 'Pátio de Alfea',
    };
  }
  return {
    targetMap: warp.targetMap,
    spawnX: warp.spawnX,
    spawnY: warp.spawnY,
    spawnDir: warp.spawnDir,
    label: warp.label,
  };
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
  tier: 'park' | 'forest' | 'forest_boss' | 'cloud_tower',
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
      { ...spec1, level: 5, hp: 58, maxHp: 58, mag: 13 },
      { ...spec2, level: 5, hp: 58, maxHp: 58, mag: 13 },
      { ...spec3, level: 5, hp: 62, maxHp: 62, mag: 14 },
    ];
  }

  if (tier === 'cloud_tower') {
    const jadeite = createJadeiteBossUnit(8, 1);
    const mino = createMinotauroBossUnit(7, 4);
    const garg1 = createGargulaTorreUnit('ow_ct_gargula_1', 6, 2, 7);
    const garg2 = createGargulaTorreUnit('ow_ct_gargula_2', 8, 3, 7);
    return [
      ...allies,
      { ...jadeite, id: 'ow_ct_jadeite', level: 8, hp: 164, maxHp: 164, mag: 27, atk: 22 },
      { ...mino, id: 'ow_ct_mino', level: 7, hp: 152, maxHp: 152, atk: 25 },
      garg1,
      garg2,
    ];
  }

  if (tier === 'forest_boss') {
    const boss = createGuardiaoPantanoUnit('ow_fr_boss_guardiao', 7, 3, 6);
    const troll1 = createTrollPantanoUnit('ow_fr_boss_troll_1', 6, 1, 5);
    const troll2 = createTrollPantanoUnit('ow_fr_boss_troll_2', 8, 4, 5);
    return [...allies, boss, troll1, troll2];
  }

  const mino = createMinotauroBossUnit(7, 3);
  const troll = createTrollPantanoUnit('ow_fr_troll_1', 6, 1, 5);
  const spec2 = createDarkSpecterUnit('ow_fr_spec_2', 8, 4);
  return [
    ...allies,
    { ...mino, id: 'ow_fr_mino', level: 6, hp: 124, maxHp: 124 },
    troll,
    { ...spec2, level: 5, hp: 64, maxHp: 64 },
  ];
}
