import type { MapConfig, PortraitMood, Skill, TerrainType, Unit } from './types';
import { MP_REGEN_PER_TURN } from './tacticalLogic';

export const CH4_SCENE1_TITLE = 'Capítulo 4 — Cena 1';
export const CH4_SCENE1_SUBTITLE = 'A Guardiã do Amor e as Fadas de Magix!';

export const TELHADO_NOTURNO_CH4_MAP: MapConfig = {
  id: 'telhado_noturno_ch4',
  name: 'Telhado Noturno de Tóquio',
  subtitle: 'A Guardiã do Amor e as Fadas de Magix!',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, () =>
    Array.from({ length: 10 }, (): TerrainType => 'floor')
  ),
};

export const CH4_ACT1_COORDS = {
  sailorVWatch: { x: 344, y: 404 },
  artemisWatch: { x: 422, y: 422 },
  portalCenter: { x: 760, y: 368 },
  bloomWinxStart: { x: 560, y: 446 },
  floraWinxStart: { x: 492, y: 424 },
  knutPortalStart: { x: 874, y: 440 },
  mayumiStart: { x: 988, y: 404 },
  mayumiCenter: { x: 816, y: 396 },
  tuxedoLand: { x: 642, y: 356 },
  tecnaStart: { x: 1120, y: 92 },
  tecnaLand: { x: 884, y: 362 },
  // Legacy anchors kept for compatibility
  doorEntry: { x: 256, y: 274 },
  bloomStart: { x: 560, y: 446 },
  floraStart: { x: 492, y: 424 },
  artemisStart: { x: 422, y: 422 },
  mistCenter: { x: 760, y: 368, radius: 108 },
  sailorVLand: { x: 344, y: 404 },
  walkBounds: { minX: 112, maxX: 1168, minY: 228, maxY: 556 },
} as const;

export type Ch4ScenePose =
  | 'default'
  | 'watch_tokyo'
  | 'portal_open'
  | 'winx_exit_portal'
  | 'knut_chase'
  | 'mayumi_enter'
  | 'evil_seed_strike'
  | 'morga_transform'
  | 'knut_ally_morga'
  | 'evil_seed_escape'
  | 'tuxedo_appear_throw'
  | 'rose_purify'
  | 'mayumi_saved'
  | 'tuxedo_praise'
  | 'tuxedo_carry_exit'
  | 'tecna_fly_luna'
  | 'tecna_warn';

export interface Ch4DialogueLine {
  speakerId: string;
  speakerName: string;
  speakerTitle: string;
  portraitMood: PortraitMood;
  text: string;
  pose?: Ch4ScenePose;
}

export type Ch4VfxSheetKey =
  | 'sailor_v_vfx'
  | 'bloom_winx_vfx'
  | 'flora_winx_vfx'
  | 'villains_ch4_vfx';

export type Ch4VfxStageAnchor = 'caster' | 'beam' | 'projectile' | 'target' | 'area';

export interface Ch4VfxSequenceStep {
  /** Index in 3×2 row-major grid: [0,0]=0, [1,0]=1, [2,0]=2, [0,1]=3, [1,1]=4, [2,1]=5 */
  cellIndex: number;
  anchor: Ch4VfxStageAnchor;
  /** Fraction of total animation duration (0..1) */
  startFrac: number;
  endFrac: number;
  scale?: number;
  rotateToTarget?: boolean;
}

export interface Ch4VfxSequenceDef {
  sheetKey: Ch4VfxSheetKey;
  duration: number;
  steps: Ch4VfxSequenceStep[];
}

/**
 * 3×2 VFX multi-stage sequences (charge → fire/stretch → impact/wrap/explosion).
 * Falls back automatically to the skill's registered existing projectileId sheet when the 3×2 file is absent.
 */
export const CH4_VFX_SEQUENCES: Record<string, Ch4VfxSequenceDef> = {
  // ===== Sailor V (sailor_v_vfx 3×2) =====
  sv_melee: {
    sheetKey: 'sailor_v_vfx',
    duration: 0.56,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.4, scale: 1.55 },
      { cellIndex: 3, anchor: 'target', startFrac: 0.35, endFrac: 1, scale: 1.8 },
    ],
  },
  sv_crescent_beam: {
    sheetKey: 'sailor_v_vfx',
    duration: 0.84,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.55 },
      { cellIndex: 1, anchor: 'beam', startFrac: 0.2, endFrac: 0.8, scale: 2.35, rotateToTarget: true },
      { cellIndex: 0, anchor: 'target', startFrac: 0.65, endFrac: 1, scale: 2.1 },
    ],
  },
  sv_star_shower: {
    sheetKey: 'sailor_v_vfx',
    duration: 0.84,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.3, scale: 1.55 },
      { cellIndex: 2, anchor: 'area', startFrac: 0.24, endFrac: 1, scale: 2.75 },
    ],
  },
  sv_mirror_crescent: {
    sheetKey: 'sailor_v_vfx',
    duration: 0.72,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.5 },
      { cellIndex: 3, anchor: 'target', startFrac: 0.22, endFrac: 1, scale: 2.3 },
    ],
  },
  sv_venus_love_me_chain: {
    sheetKey: 'sailor_v_vfx',
    duration: 1.05,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.25, scale: 1.7 },
      { cellIndex: 4, anchor: 'beam', startFrac: 0.2, endFrac: 0.7, scale: 2.35, rotateToTarget: true },
      { cellIndex: 5, anchor: 'target', startFrac: 0.56, endFrac: 1, scale: 2.5 },
    ],
  },

  // ===== Bloom Magic Winx (bloom_winx_vfx 3×2) =====
  bloom_melee: {
    sheetKey: 'bloom_winx_vfx',
    duration: 0.72,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.3, scale: 1.55 },
      { cellIndex: 1, anchor: 'projectile', startFrac: 0.22, endFrac: 0.72, scale: 1.85, rotateToTarget: true },
      { cellIndex: 2, anchor: 'target', startFrac: 0.62, endFrac: 1, scale: 2.1 },
    ],
  },
  bloom_fire_sphere: {
    sheetKey: 'bloom_winx_vfx',
    duration: 0.86,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.6 },
      { cellIndex: 1, anchor: 'projectile', startFrac: 0.22, endFrac: 0.72, scale: 1.95, rotateToTarget: true },
      { cellIndex: 2, anchor: 'target', startFrac: 0.62, endFrac: 1, scale: 2.35 },
    ],
  },
  bloom_fire_shield: {
    sheetKey: 'bloom_winx_vfx',
    duration: 0.78,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.45 },
      { cellIndex: 3, anchor: 'target', startFrac: 0.22, endFrac: 1, scale: 2.25 },
    ],
  },
  bloom_flame_wave: {
    sheetKey: 'bloom_winx_vfx',
    duration: 0.9,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.26, scale: 1.55 },
      { cellIndex: 4, anchor: 'area', startFrac: 0.22, endFrac: 0.78, scale: 2.55 },
      { cellIndex: 2, anchor: 'area', startFrac: 0.64, endFrac: 1, scale: 2.65 },
    ],
  },
  bloom_dragon_fury: {
    sheetKey: 'bloom_winx_vfx',
    duration: 1.15,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.22, scale: 1.85 },
      { cellIndex: 4, anchor: 'caster', startFrac: 0.16, endFrac: 0.48, scale: 2.4 },
      { cellIndex: 5, anchor: 'projectile', startFrac: 0.36, endFrac: 0.82, scale: 2.8, rotateToTarget: true },
      { cellIndex: 2, anchor: 'area', startFrac: 0.7, endFrac: 1, scale: 3.15 },
    ],
  },

  // ===== Flora Magic Winx (flora_winx_vfx 3×2) =====
  flora_melee: {
    sheetKey: 'flora_winx_vfx',
    duration: 0.58,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.32, scale: 1.45 },
      { cellIndex: 1, anchor: 'beam', startFrac: 0.22, endFrac: 1, scale: 2.1, rotateToTarget: true },
    ],
  },
  flora_binding_ivy: {
    sheetKey: 'flora_winx_vfx',
    duration: 0.86,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.5 },
      { cellIndex: 1, anchor: 'beam', startFrac: 0.2, endFrac: 0.62, scale: 2.05, rotateToTarget: true },
      { cellIndex: 2, anchor: 'target', startFrac: 0.48, endFrac: 1, scale: 2.35 },
    ],
  },
  flora_petal_breeze: {
    sheetKey: 'flora_winx_vfx',
    duration: 0.82,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.32, scale: 1.55 },
      { cellIndex: 3, anchor: 'target', startFrac: 0.24, endFrac: 1, scale: 2.4 },
    ],
  },
  flora_pollen_veil: {
    sheetKey: 'flora_winx_vfx',
    duration: 0.78,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.3, scale: 1.5 },
      { cellIndex: 4, anchor: 'target', startFrac: 0.22, endFrac: 1, scale: 2.25 },
    ],
  },
  flora_autumn_storm: {
    sheetKey: 'flora_winx_vfx',
    duration: 1.08,
    steps: [
      { cellIndex: 0, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.8 },
      { cellIndex: 5, anchor: 'area', startFrac: 0.22, endFrac: 1, scale: 3.1 },
    ],
  },

  // ===== Vilões Ch. 4 (villains_ch4_vfx 3×2) =====
  morga_melee: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.56,
    steps: [{ cellIndex: 0, anchor: 'target', startFrac: 0, endFrac: 1, scale: 1.95 }],
  },
  morga_hair_whip: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.76,
    steps: [
      { cellIndex: 2, anchor: 'caster', startFrac: 0, endFrac: 0.34, scale: 1.65 },
      { cellIndex: 0, anchor: 'target', startFrac: 0.28, endFrac: 1, scale: 2.2 },
    ],
  },
  morga_drain_ray: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.92,
    steps: [
      { cellIndex: 2, anchor: 'caster', startFrac: 0, endFrac: 0.28, scale: 1.75 },
      { cellIndex: 1, anchor: 'beam', startFrac: 0.2, endFrac: 0.85, scale: 2.4, rotateToTarget: true },
      { cellIndex: 2, anchor: 'target', startFrac: 0.7, endFrac: 1, scale: 2.2 },
    ],
  },
  specter_melee: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.54,
    steps: [{ cellIndex: 0, anchor: 'target', startFrac: 0, endFrac: 1, scale: 1.8 }],
  },
  specter_scratch: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.62,
    steps: [{ cellIndex: 0, anchor: 'target', startFrac: 0, endFrac: 1, scale: 2.0 }],
  },
  knut_melee: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.56,
    steps: [{ cellIndex: 3, anchor: 'target', startFrac: 0, endFrac: 1, scale: 2.05 }],
  },
  knut_heavy_slam: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.66,
    steps: [{ cellIndex: 3, anchor: 'target', startFrac: 0, endFrac: 1, scale: 2.25 }],
  },
  knut_club_quake: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.78,
    steps: [
      { cellIndex: 3, anchor: 'target', startFrac: 0, endFrac: 0.35, scale: 2.0 },
      { cellIndex: 4, anchor: 'target', startFrac: 0.28, endFrac: 1, scale: 2.55 },
    ],
  },
  knut_wild_spin: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.9,
    steps: [
      { cellIndex: 5, anchor: 'caster', startFrac: 0, endFrac: 0.85, scale: 3.15 },
      { cellIndex: 3, anchor: 'area', startFrac: 0.55, endFrac: 1, scale: 2.35 },
    ],
  },
  knut_trix_roar: {
    sheetKey: 'villains_ch4_vfx',
    duration: 0.72,
    steps: [{ cellIndex: 2, anchor: 'caster', startFrac: 0, endFrac: 1, scale: 2.05 }],
  },
};

// ===== ATO 1: Sailor V e Artemis já estão no telhado observando Tóquio =====
export const CH4_ACT1_WATCH_DIALOGUES: Ch4DialogueLine[] = [
  {
    speakerId: 'sailor_v',
    speakerName: 'Sailor V',
    speakerTitle: 'A Guardiã do Amor',
    portraitMood: 'neutral',
    pose: 'watch_tokyo',
    text: 'Que silêncio tenso sobre Tóquio esta noite... Mesmo daqui do alto, dá para sentir a energia sombria vibrando perto da Torre.',
  },
  {
    speakerId: 'artemis',
    speakerName: 'Artemis',
    speakerTitle: 'Gato Guardião de Vênus',
    portraitMood: 'battle',
    pose: 'watch_tokyo',
    text: 'Meus bigodes não mentem, Sailor V. Há uma anomalia dimensional se abrindo exatamente acima deste telhado — fique alerta!',
  },
];

// ===== ATO 2: Portal se abre — Bloom e Flora (Magic Winx) saem perseguidas por Knut =====
export const CH4_ACT2_PORTAL_DIALOGUES: Ch4DialogueLine[] = [
  {
    speakerId: 'bloom_winx',
    speakerName: 'Bloom',
    speakerTitle: 'Magic Winx · Chama do Dragão',
    portraitMood: 'battle',
    pose: 'portal_open',
    text: 'Por aqui, Flora! Atravessamos o portal dimensional — mas onde é que nós viemos parar?!',
  },
  {
    speakerId: 'flora_winx',
    speakerName: 'Flora',
    speakerTitle: 'Magic Winx · Fada da Natureza',
    portraitMood: 'damage',
    pose: 'winx_exit_portal',
    text: 'É uma cidade enorme iluminada à noite... Cuidado, Bloom! O ogro conseguiu nos seguir!',
  },
  {
    speakerId: 'knut',
    speakerName: 'Knut',
    speakerTitle: 'Ogro das Trix',
    portraitMood: 'battle',
    pose: 'knut_chase',
    text: 'GRRR! Não adianta fugir, fadinhas! As Trix mandaram esmagar as duas com a minha clava!',
  },
  {
    speakerId: 'sailor_v',
    speakerName: 'Sailor V',
    speakerTitle: 'A Guardiã do Amor',
    portraitMood: 'battle',
    pose: 'knut_chase',
    text: 'Ei, grandalhão! Bater em garotas voadoras não tem a menor classe! Fiquem atrás de mim — eu sou a Sailor V!',
  },
];

// ===== ATO 3: Mayumi Osaka desnorteada → Semente do Mal → Youma Morga → Aliança =====
export const CH4_ACT3_POSSESSION_DIALOGUES: Ch4DialogueLine[] = [
  {
    speakerId: 'mayumi_osaka',
    speakerName: 'Mayumi Osaka',
    speakerTitle: 'Mãe da Naru',
    portraitMood: 'neutral',
    pose: 'mayumi_enter',
    text: 'Onde estou...? Por que subi até este telhado... minha cabeça...',
  },
  {
    speakerId: 'artemis',
    speakerName: 'Artemis',
    speakerTitle: 'Gato Guardião de Vênus',
    portraitMood: 'damage',
    pose: 'mayumi_enter',
    text: 'Uma civil?! Sailor V, tire ela daqui rápido — algo sombrio está descendo direto para o peito dela!',
  },
  {
    speakerId: 'mayumi_osaka',
    speakerName: 'Mayumi Osaka',
    speakerTitle: 'Possuída pela Semente do Mal',
    portraitMood: 'damage',
    pose: 'evil_seed_strike',
    text: 'AAAAAH!! O que é essa esfera negra?! Que frio... não consigo me mexer...!!',
  },
  {
    speakerId: 'morga',
    speakerName: 'Morga',
    speakerTitle: 'Youma do Reino Sombrio',
    portraitMood: 'battle',
    pose: 'morga_transform',
    text: 'Hehehe... um corpo humano tão gentil... e duas fadinhas junto de uma guardiã mascarada! Que banquete de energia vital!',
  },
  {
    speakerId: 'knut',
    speakerName: 'Knut',
    speakerTitle: 'Ogro das Trix',
    portraitMood: 'battle',
    pose: 'knut_ally_morga',
    text: 'Whoa! Que aura sinistra! Ei, mulher das trevas — eu ajudo você e seus espectros se me deixar esmagar essas garotas!',
  },
  {
    speakerId: 'bloom_winx',
    speakerName: 'Bloom',
    speakerTitle: 'Magic Winx · Chama do Dragão',
    portraitMood: 'battle',
    pose: 'knut_ally_morga',
    text: 'Precisamos libertar aquela mulher dessa magia negra! Sailor V, Flora — vamos lutar juntas!',
  },
];

// ===== ATO 5: Pós-Luta — Tuxedo Mask destrói Semente do Mal, resgata Mayumi e Tecna + Luna chegam =====
export const CH4_ACT5_RESCUE_DIALOGUES: Ch4DialogueLine[] = [
  {
    speakerId: 'morga',
    speakerName: 'Morga',
    speakerTitle: 'Youma do Reino Sombrio',
    portraitMood: 'damage',
    pose: 'evil_seed_escape',
    text: 'Impossível... essa luz dourada... a Semente do Mal está escapando do meu corpo...!',
  },
  {
    speakerId: 'tuxedo_mask',
    speakerName: 'Tuxedo Mask',
    speakerTitle: 'Cavaleiro do Luar',
    portraitMood: 'cutin',
    pose: 'tuxedo_appear_throw',
    text: 'A escuridão não deixará marcas em um coração inocente. Desapareça, Semente do Mal!',
  },
  {
    speakerId: 'sailor_v',
    speakerName: 'Sailor V',
    speakerTitle: 'A Guardiã do Amor',
    portraitMood: 'neutral',
    pose: 'rose_purify',
    text: 'A rosa vermelha partiu a Semente do Mal ao meio em um clarão puro...!',
  },
  {
    speakerId: 'flora_winx',
    speakerName: 'Flora',
    speakerTitle: 'Magic Winx · Fada da Natureza',
    portraitMood: 'neutral',
    pose: 'mayumi_saved',
    text: 'Graças à luz, ela voltou ao normal! Está apenas desacordada, mas respirando tranquila.',
  },
  {
    speakerId: 'tuxedo_mask',
    speakerName: 'Tuxedo Mask',
    speakerTitle: 'Cavaleiro do Luar',
    portraitMood: 'neutral',
    pose: 'tuxedo_praise',
    text: 'Bravo. Sailor V e as fadas de Magix mostraram uma coragem admirável sob o luar de Tóquio.',
  },
  {
    speakerId: 'tuxedo_mask',
    speakerName: 'Tuxedo Mask',
    speakerTitle: 'Cavaleiro do Luar',
    portraitMood: 'neutral',
    pose: 'tuxedo_carry_exit',
    text: 'Vou levar Mayumi Osaka em segurança até a rua principal antes que acorde. Mantenham sua união — a noite apenas começou.',
  },
  {
    speakerId: 'tecna_winx',
    speakerName: 'Tecna',
    speakerTitle: 'Magic Winx · Fada da Tecnologia',
    portraitMood: 'battle',
    pose: 'tecna_fly_luna',
    text: 'Bloom! Flora! Consegui rastrear o pico de energia com a Luna nos braços — temos um alerta máximo!',
  },
  {
    speakerId: 'tecna_winx',
    speakerName: 'Tecna',
    speakerTitle: 'Magic Winx · Fada da Tecnologia',
    portraitMood: 'neutral',
    pose: 'tecna_warn',
    text: 'As meninas da Escola Juuban também despertaram seus poderes Sailor... e múltiplos portais estão se abrindo por toda Tóquio!',
  },
];

// Aliases kept for backwards compatibility
export const CH4_ACT1_INTRO_DIALOGUES = CH4_ACT1_WATCH_DIALOGUES;
export const CH4_ACT2_AMBUSH_DIALOGUES = CH4_ACT3_POSSESSION_DIALOGUES;
export const CH4_ACT3_POST_BATTLE_DIALOGUES = CH4_ACT5_RESCUE_DIALOGUES;

// ===== Habilidades da Sailor V =====
export const SAILOR_V_SKILLS: Skill[] = [
  {
    id: 'sv_crescent_beam',
    name: 'Crescent Beam',
    iconKey: 'sun',
    mpCost: 14,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'line',
    aoeLength: 4,
    power: 22,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'stella_raio_solaria',
    description: 'Feixe dourado em linha reta (alc. 4).',
    quote: 'CRESCENT BEAM!',
  },
  {
    id: 'sv_star_shower',
    name: 'V-Star Shower',
    iconKey: 'star',
    mpCost: 18,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'cross',
    power: 20,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'stella_chuva_estrelas',
    description: 'Chuva estelar em cruz de 5 casas (alc. 3).',
    quote: 'V-STAR SHOWER!',
  },
  {
    id: 'sv_mirror_crescent',
    name: 'Espelho Crescente',
    iconKey: 'moon',
    mpCost: 12,
    minRange: 1,
    maxRange: 2,
    power: 16,
    type: 'damage',
    isSupreme: false,
    projectileId: 'stella_flash_solar',
    description: 'Flash ofuscante que aplica Cegueira (−60% precisão, 2t).',
    quote: 'Espelho Crescente, ilumine!',
    statusEffect: {
      id: 'blind',
      label: 'Cegueira (−60%)',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
  },
  {
    id: 'sv_venus_love_me_chain',
    name: 'Venus Love-Me Chain',
    iconKey: 'sun',
    mpCost: 26,
    minRange: 1,
    maxRange: 3,
    power: 36,
    type: 'damage',
    isSupreme: true,
    guaranteedHit: true,
    projectileId: 'galatica_corrente_nebulas',
    description: 'Corrente dourada de Luz: alto dano e imobiliza por 1 turno.',
    quote: 'VENUS LOVE-ME CHAIN!!',
    statusEffect: {
      id: 'root',
      label: 'Acorrentado',
      kind: 'debuff',
      chance: 1,
      turns: 1,
      target: 'target',
    },
  },
];

// ===== Habilidades da Bloom (Magic Winx) =====
const BLOOM_WINX_SKILLS: Skill[] = [
  {
    id: 'bloom_fire_sphere',
    name: 'Esfera de Fogo',
    iconKey: 'flame',
    mpCost: 12,
    minRange: 1,
    maxRange: 3,
    power: 24,
    type: 'damage',
    isSupreme: false,
    projectileId: 'stella_flash_solar',
    description: 'Esfera ardente da Chama do Dragão (alc. 3) com chance de Queimadura (2t).',
    quote: 'Esfera de Fogo!',
    statusEffect: {
      id: 'burn',
      label: 'Queimadura',
      kind: 'debuff',
      chance: 0.65,
      turns: 2,
      target: 'target',
    },
  },
  {
    id: 'bloom_fire_shield',
    name: 'Escudo de Fogo',
    iconKey: 'shield',
    mpCost: 14,
    minRange: 0,
    maxRange: 2,
    power: 0,
    flatHeal: 0,
    barrierAmount: 24,
    type: 'heal',
    isSupreme: false,
    isSelfBuff: false,
    projectileId: 'stella_raio_solaria',
    description: 'Cria uma barreira ígnea e aumenta a Defesa Mágica (+6 RES, +3 DEF).',
    quote: 'Escudo de Fogo!',
    statusEffect: {
      id: 'fire_shield',
      label: 'Escudo de Fogo',
      kind: 'buff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
  },
  {
    id: 'bloom_flame_wave',
    name: 'Onda Flamejante',
    iconKey: 'flame',
    mpCost: 16,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'cross',
    power: 19,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'stella_chuva_estrelas',
    description: 'Explosão cruzada de chamas vivas (alc. 3) com 50% de chance de Queimadura (1t).',
    quote: 'Chamas, avancem!',
    statusEffect: {
      id: 'burn',
      label: 'Queimadura',
      kind: 'debuff',
      chance: 0.5,
      turns: 1,
      target: 'target',
    },
  },
  {
    id: 'bloom_dragon_fury',
    name: 'Fúria do Dragão',
    iconKey: 'flame',
    mpCost: 28,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 32,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'stella_explosao_solar',
    description: 'Ultimate em área 3×3 invocando a Chama do Dragão.',
    quote: 'FÚRIA DO DRAGÃO!!',
  },
];

// ===== Habilidades da Flora (Magic Winx) =====
const FLORA_WINX_SKILLS: Skill[] = [
  {
    id: 'flora_binding_ivy',
    name: 'Hera Aprisionadora',
    iconKey: 'heal',
    mpCost: 12,
    minRange: 1,
    maxRange: 3,
    power: 18,
    type: 'damage',
    isSupreme: false,
    projectileId: 'mercury_barreira_agua',
    description: 'Vinhas mágicas que causam dano e enraízam o alvo por 1 turno.',
    quote: 'Hera Aprisionadora!',
    statusEffect: {
      id: 'root',
      label: 'Enraizado',
      kind: 'debuff',
      chance: 1,
      turns: 1,
      target: 'target',
    },
  },
  {
    id: 'flora_petal_breeze',
    name: 'Brisa de Pétalas',
    iconKey: 'heal',
    mpCost: 14,
    minRange: 0,
    maxRange: 3,
    power: 0,
    flatHeal: 32,
    type: 'heal',
    isSupreme: false,
    cleanseDebuffs: true,
    projectileId: 'sailormoon_cura_lunar',
    description: 'Restaura +32 HP, remove debuffs e ativa Regeneração por 2 turnos.',
    quote: 'Brisa de Pétalas!',
    statusEffect: {
      id: 'regen',
      label: 'Regeneração',
      kind: 'buff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
  },
  {
    id: 'flora_pollen_veil',
    name: 'Véu de Pólen',
    iconKey: 'shield',
    mpCost: 14,
    minRange: 0,
    maxRange: 2,
    power: 0,
    flatHeal: 12,
    barrierAmount: 20,
    type: 'heal',
    isSupreme: false,
    projectileId: 'jupiter_ciclone_petalas',
    description: 'Protege um aliado com +12 HP e barreira floral (+20).',
    quote: 'Natureza, proteja-nos!',
  },
  {
    id: 'flora_autumn_storm',
    name: 'Tempestade de Outono',
    iconKey: 'storm',
    mpCost: 26,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 28,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'jupiter_ciclone_petalas',
    description: 'Ultimate em área 3×3 com rajada de pétalas e folhas.',
    quote: 'TEMPESTADE DE OUTONO!!',
  },
];

// ===== Habilidades da Morga (Chefe Youma) =====
const MORGA_SKILLS: Skill[] = [
  {
    id: 'morga_hair_whip',
    name: 'Chicote de Cabelo',
    iconKey: 'shadow',
    mpCost: 10,
    minRange: 1,
    maxRange: 2,
    power: 16,
    type: 'damage',
    isSupreme: false,
    projectileId: 'darcy_estilhacos_escuridao',
    description: 'Ataque chicoteante de alcance 2.',
    quote: 'Sinta meus fios cortantes!',
  },
  {
    id: 'morga_drain_ray',
    name: 'Raio Drenador',
    iconKey: 'shadow',
    mpCost: 16,
    minRange: 1,
    maxRange: 3,
    power: 20,
    lifestealPct: 30,
    type: 'damage',
    isSupreme: true,
    projectileId: 'darcy_eclipse_trevas',
    description: 'Drena energia vital (cura 30% do dano causado).',
    quote: 'Entregue sua energia vital!',
  },
];

// ===== Habilidades do Knut (Subchefe 100% MELEE) =====
const KNUT_SKILLS: Skill[] = [
  {
    id: 'knut_heavy_slam',
    name: 'Clavada Pesada',
    iconKey: 'slash',
    mpCost: 8,
    minRange: 1,
    maxRange: 1,
    power: 19,
    type: 'damage',
    isSupreme: false,
    projectileId: 'jupiter_punho_relampago',
    description: 'Pancada corpo a corpo brutal com a clava (alc. 1).',
    quote: 'Clavada pesada!',
  },
  {
    id: 'knut_club_quake',
    name: 'Terremoto de Clava',
    iconKey: 'storm',
    mpCost: 14,
    minRange: 1,
    maxRange: 1,
    power: 18,
    stunChance: 0.45,
    type: 'damage',
    isSupreme: false,
    projectileId: 'jupiter_punho_relampago',
    description: 'Impacto no chão (alc. 1) com chance de atordoar.',
    quote: 'Terremoto de clava!',
  },
  {
    id: 'knut_wild_spin',
    name: 'Giro Selvagem',
    iconKey: 'slash',
    mpCost: 18,
    minRange: 0,
    maxRange: 1,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 17,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'stormy_ciclone_eletrico',
    description: 'Giro 3×3 devastador atingindo todos ao redor de Knut.',
    quote: 'GIRO SELVAGEM!',
  },
  {
    id: 'knut_trix_roar',
    name: 'Rugido das Trix',
    iconKey: 'shadow',
    mpCost: 12,
    minRange: 0,
    maxRange: 0,
    power: 0,
    flatHeal: 0,
    isSelfBuff: true,
    type: 'heal',
    isSupreme: false,
    projectileId: 'stormy_carga_tempestade',
    description: 'Fortalece ATK e MOV para o próximo avanço.',
    quote: 'Pelas Trix, GRRR!',
    statusEffect: {
      id: 'overcharged',
      label: 'Rugido das Trix',
      kind: 'buff',
      chance: 1,
      turns: 2,
      target: 'self',
    },
  },
];

// ===== Espectros Sombrios (Flanqueadores Corpo a Corpo) =====
const SPECTER_SKILLS: Skill[] = [
  {
    id: 'specter_scratch',
    name: 'Arranhão Espectral',
    iconKey: 'shadow',
    mpCost: 6,
    minRange: 1,
    maxRange: 1,
    power: 13,
    type: 'damage',
    isSupreme: false,
    projectileId: 'darcy_estilhacos_escuridao',
    description: 'Corte sombrio rápido de alcance 1.',
    quote: '...',
  },
];

export function applySailorVenusEvolution(unit: Unit): Unit {
  return {
    ...unit,
    templateId: 'sailor_venus',
    name: 'Sailor Vênus',
    title: 'Guardiã do Amor e da Beleza',
    lore: 'Minako Aino assumiu sua verdadeira identidade como Sailor Vênus sem a máscara vermelha, liderando a equipe com sua tiara dourada e as mesmas 4 habilidades estelares.',
  };
}

export function createSailorVUnit(x = 2, y = 2, venusAwakened = false): Unit {
  const base: Unit = {
    id: 'ch4_sailor_v',
    templateId: 'sailor_v',
    name: 'Sailor V',
    title: 'A Guardiã do Amor',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 118,
    maxHp: 118,
    mp: 64,
    maxMp: 64,
    atk: 23,
    mag: 22,
    def: 12,
    res: 12,
    mov: 4,
    spd: 17,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    skills: SAILOR_V_SKILLS,
    hitFlashTimer: 0,
    level: 4,
    xp: 0,
    basicAttackName: 'Chute Acrobático',
    basicAttackCritBonusPct: 12,
    lore: 'Heroína mascarada ágil e carismática que protege Tóquio antes mesmo do despertar completo das outras Sailors.',
  };
  return venusAwakened ? applySailorVenusEvolution(base) : base;
}

export function createBloomWinxUnit(x = 1, y = 4): Unit {
  return {
    id: 'ch4_bloom_winx',
    templateId: 'bloom_winx',
    name: 'Bloom',
    title: 'Magic Winx · Chama do Dragão',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 110,
    maxHp: 110,
    mp: 70,
    maxMp: 70,
    atk: 18,
    mag: 26,
    def: 10,
    res: 13,
    mov: 4,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    skills: BLOOM_WINX_SKILLS,
    hitFlashTimer: 0,
    level: 4,
    xp: 0,
    basicAttackName: 'Punho Chama do Dragão',
    lore: 'Jovem fada da Chama do Dragão recém-chegada de Magix, corajosa e determinada a proteger seus novos aliados.',
  };
}

export function createFloraWinxUnit(x = 1, y = 1): Unit {
  return {
    id: 'ch4_flora_winx',
    templateId: 'flora_winx',
    name: 'Flora',
    title: 'Magic Winx · Fada da Natureza',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 106,
    maxHp: 106,
    mp: 76,
    maxMp: 76,
    atk: 16,
    mag: 24,
    def: 10,
    res: 15,
    mov: 4,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    skills: FLORA_WINX_SKILLS,
    hitFlashTimer: 0,
    level: 4,
    xp: 0,
    basicAttackName: 'Chicote de Vinhas',
    lore: 'Gentil fada da Natureza capaz de prender inimigos com heras vivas e restaurar a equipe com brisas de pétalas.',
  };
}

export function createMorgaUnit(x = 8, y = 2): Unit {
  return {
    id: 'ch4_morga',
    templateId: 'morga',
    name: 'Morga',
    title: 'Youma do Reino Sombrio',
    series: 'Sombra',
    faction: 'enemy',
    level: 5,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 118,
    maxHp: 118,
    mp: 56,
    maxMp: 56,
    atk: 19,
    mag: 20,
    def: 10,
    res: 11,
    mov: 3,
    spd: 13,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    isBoss: true,
    skills: MORGA_SKILLS,
    hitFlashTimer: 0,
    basicAttackName: 'Garras Sombrias',
    aiProfile: 'balanced',
    lore: 'Criatura youma cruel capaz de atacar com cabelos chicoteantes e drenar energia vital à distância.',
  };
}

export function createKnutUnit(x = 7, y = 4): Unit {
  return {
    id: 'ch4_knut',
    templateId: 'knut',
    name: 'Knut',
    title: 'Ogro das Trix',
    series: 'Trix',
    faction: 'enemy',
    level: 5,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 134,
    maxHp: 134,
    mp: 48,
    maxMp: 48,
    atk: 23,
    mag: 10,
    def: 14,
    res: 8,
    mov: 4,
    spd: 9,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    isBoss: true,
    skills: KNUT_SKILLS,
    hitFlashTimer: 0,
    basicAttackName: 'Clavada Pesada',
    aiProfile: 'melee_rusher',
    lore: 'Ogro grandalhão e atrapalhado a serviço das Trix que sempre avança para o combate corpo a corpo com sua clava.',
  };
}

export function createDarkSpecterUnit(id: string, x: number, y: number): Unit {
  return {
    id,
    templateId: 'dark_specter',
    name: 'Espectro Sombrio',
    title: 'Flanqueador da Fenda',
    series: 'Sombra',
    faction: 'enemy',
    level: 5,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 58,
    maxHp: 58,
    mp: 28,
    maxMp: 28,
    atk: 16,
    mag: 10,
    def: 7,
    res: 7,
    mov: 4,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    skills: SPECTER_SKILLS,
    hitFlashTimer: 0,
    basicAttackName: 'Arranhão Espectral',
    aiProfile: 'melee_rusher',
    lore: 'Sombra encapuzada rápida que flanqueia os heróis em busca de ataques surpresa de curto alcance.',
  };
}

export function buildCh4Scene1Units(venusAwakened = false): Unit[] {
  return [
    createSailorVUnit(2, 2, venusAwakened),
    createBloomWinxUnit(1, 4),
    createFloraWinxUnit(1, 1),
    createMorgaUnit(8, 2),
    createKnutUnit(7, 4),
    createDarkSpecterUnit('ch4_specter_1', 6, 1),
    createDarkSpecterUnit('ch4_specter_2', 6, 3),
  ];
}

export type Ch4Scene1SheetKey =
  | 'sailor_v'
  | 'bloom_winx'
  | 'flora_winx'
  | 'morga'
  | 'knut'
  | 'dark_specter';

/**
 * Resolve explicit combat spritesheet key for Chapter 4 Scene 1 rooftop units.
 * Both 'sailor_v' and 'sailor_venus' bind to the official Sailor V combat sheet;
 * 'dark_specter' only matches explicitly so no ally can ever fall back to it.
 */
export function resolveCh4Scene1UnitSheetKey(templateId: string): Ch4Scene1SheetKey | null {
  switch (templateId) {
    case 'sailor_v':
    case 'sailor_venus':
    case 'sailor_v_explore':
      return 'sailor_v';
    case 'bloom_winx':
      return 'bloom_winx';
    case 'flora_winx':
      return 'flora_winx';
    case 'morga':
      return 'morga';
    case 'knut':
      return 'knut';
    case 'dark_specter':
      return 'dark_specter';
    default:
      return null;
  }
}

export function applyCh4TurnStartTick(units: Unit[], faction: 'ally' | 'enemy'): {
  nextUnits: Unit[];
  regenEvents: Array<{ unitId: string; x: number; y: number; amount: number }>;
} {
  const regenEvents: Array<{ unitId: string; x: number; y: number; amount: number }> = [];
  const nextUnits = units.map((u) => {
    if (u.hp <= 0) return u;
    if (u.faction !== faction) return u;
    const hasRegen = u.statusEffects?.some((st) => st.id === 'regen');
    const healAmt = hasRegen ? 12 : 0;
    const nextHp = healAmt > 0 ? Math.min(u.maxHp, u.hp + healAmt) : u.hp;
    if (healAmt > 0 && nextHp > u.hp) {
      regenEvents.push({ unitId: u.id, x: u.x, y: u.y, amount: nextHp - u.hp });
    }
    const nextStatuses = (u.statusEffects ?? [])
      .map((st) => ({ ...st, turnsRemaining: st.turnsRemaining - 1 }))
      .filter((st) => st.turnsRemaining > 0);
    return {
      ...u,
      hp: nextHp,
      mp: Math.min(u.maxMp, u.mp + MP_REGEN_PER_TURN),
      hasMoved: false,
      hasActed: false,
      stunned: false,
      statusEffects: nextStatuses,
    };
  });
  return { nextUnits, regenEvents };
}
