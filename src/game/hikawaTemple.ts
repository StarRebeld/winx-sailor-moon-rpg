import type { PortraitMood, Skill, Unit } from './types';
import { createSailorMoonUnit } from './scenarios';
import { createBloomWinxUnit, createDarkSpecterUnit } from './ch4Scene1';

export const HIKAWA_SCENE_TITLE = 'CAPÍTULO 4 — TEMPLO HIKAWA';
export const HIKAWA_SCENE_SUBTITLE = 'Mars Power, Make Up! Chamas e Melodia no Templo Hikawa!';
export const HIKAWA_NEXT_TITLE = 'Mapa-Múndi (Overworld) — Fendas de Tóquio e Magix';
export const CH4_HIKAWA_DONE_KEY = 'winx_sm_ch4_hikawa_done';
export const OVERWORLD_UNLOCKED_KEY = 'winx_sm_overworld_unlocked';

export const HIKAWA_GRID_COLS = 10;
export const HIKAWA_GRID_ROWS = 6;

/**
 * Coordenadas exatas (espaço lógico 1280×720) do retângulo central de ladrilhos
 * de pedra da arte oficial bg_templo_hikawa (image_7a722b04.png, 1000×563 → 16:9).
 */
export const HIKAWA_GRID_BOUNDS = {
  offsetX: 240,
  offsetY: 297,
  tileW: 80,
  tileH: 46.5,
} as const;

export type HikawaAct = 1 | 2 | 3 | 4;
export type HikawaReactionIcon = '!' | '?' | 'heart' | 'star' | 'note';

export const HIKAWA_ACT_LABELS: Record<HikawaAct, string> = {
  1: 'Ato 1 · Encontro de Rei e Musa no Templo',
  2: 'Ato 2 · Chegada das Aliadas e Jadeite',
  3: 'Ato 3 · Batalha no Pátio do Templo Hikawa',
  4: 'Ato 4 · União das 10 Guardiãs',
};

export type HikawaSpeakerId =
  | 'rei_civil'
  | 'sailor_mars'
  | 'musa_civil'
  | 'musa_winx'
  | 'bloom_civil'
  | 'bunny_civil'
  | 'ami_civil'
  | 'luna'
  | 'jadeite';

export type HikawaEffect =
  | 'musa_enter'
  | 'allies_run_in'
  | 'bosses_appear'
  | 'luna_toss_pen'
  | 'rei_raise_pen'
  | 'musa_ready'
  | 'purify_bosses'
  | 'reunion_center';

export interface HikawaBeat {
  id: string;
  act: 1 | 2 | 4;
  speaker: HikawaSpeakerId;
  speakerName: string;
  speakerTitle: string;
  faction: 'ally' | 'enemy';
  mood: PortraitMood;
  reactionIcon?: HikawaReactionIcon;
  effect?: HikawaEffect;
  text: string;
}

export const HIKAWA_INTRO_SCRIPT: HikawaBeat[] = [
  // ===== ATO 1 — ENCONTRO DE REI E MUSA NO TEMPLO =====
  {
    id: 'hk_a1_rei_1',
    act: 1,
    speaker: 'rei_civil',
    speakerName: 'Rei Hino',
    speakerTitle: 'Sacerdotisa do Templo Hikawa',
    faction: 'ally',
    mood: 'battle',
    reactionIcon: '!',
    effect: 'musa_enter',
    text: 'Quem está aí?! O templo já fechou... mas eu sinto uma energia espiritual muito forte vindo de você.',
  },
  {
    id: 'hk_a1_musa_1',
    act: 1,
    speaker: 'musa_civil',
    speakerName: 'Musa',
    speakerTitle: 'Fada da Música · Melody',
    faction: 'ally',
    mood: 'neutral',
    reactionIcon: 'note',
    text: 'Desculpa invadir! Eu segui uma vibração sombria que atravessou a dimensão e me trouxe direto pra cá. Sou a Musa, fada de Melody.',
  },
  {
    id: 'hk_a1_rei_2',
    act: 1,
    speaker: 'rei_civil',
    speakerName: 'Rei Hino',
    speakerTitle: 'Sacerdotisa do Templo Hikawa',
    faction: 'ally',
    mood: 'battle',
    text: 'Sou Rei Hino. Os amuletos do templo estão ardendo desde o anoitecer... algo maligno está prestes a atacar.',
  },

  // ===== ATO 2 — CHEGADA DAS ALIADAS, APRESENTAÇÃO DE JADEITE E ENTREGA DA CANETA =====
  {
    id: 'hk_a2_bloom_1',
    act: 2,
    speaker: 'bloom_civil',
    speakerName: 'Bloom',
    speakerTitle: 'Fada da Chama do Dragão',
    faction: 'ally',
    mood: 'battle',
    reactionIcon: '!',
    effect: 'allies_run_in',
    text: 'Musa! Ainda bem que chegamos a tempo!',
  },
  {
    id: 'hk_a2_bunny_1',
    act: 2,
    speaker: 'bunny_civil',
    speakerName: 'Bunny Tsukino',
    speakerTitle: 'Guardiã da Lua',
    faction: 'ally',
    mood: 'battle',
    reactionIcon: '!',
    text: 'É ela! A garota do templo que eu me lembrei!',
  },
  {
    id: 'hk_a2_jadeite_1',
    act: 2,
    speaker: 'jadeite',
    speakerName: 'Jadeite',
    speakerTitle: 'Quatro Reis Celestiais · Semente Implantada',
    faction: 'enemy',
    mood: 'cutin',
    reactionIcon: '!',
    effect: 'bosses_appear',
    text: 'Então vocês são as guerreiras que atrapalharam os planos do Reino das Trevas! Eu sou Jadeite, um dos Quatro Reis Celestiais! Com o poder da Semente das Trevas implantada em mim e esta fera de Magix, o Templo Hikawa será o fim de todas vocês!',
  },
  {
    id: 'hk_a2_luna_1',
    act: 2,
    speaker: 'luna',
    speakerName: 'Luna',
    speakerTitle: 'Gata Guardiã da Lua',
    faction: 'ally',
    mood: 'cutin',
    reactionIcon: 'star',
    effect: 'luna_toss_pen',
    text: 'Rei Hino! Você é a guardiã do fogo e da paixão, Sailor Mars! Pegue esta caneta e desperte o seu poder!',
  },
  {
    id: 'hk_a2_rei_transform',
    act: 2,
    speaker: 'rei_civil',
    speakerName: 'Rei Hino',
    speakerTitle: 'Despertar de Marte',
    faction: 'ally',
    mood: 'cutin',
    reactionIcon: 'star',
    effect: 'rei_raise_pen',
    text: 'Mars Power, Make Up!',
  },
  {
    id: 'hk_a2_musa_transform',
    act: 2,
    speaker: 'musa_civil',
    speakerName: 'Musa',
    speakerTitle: 'Fada da Música · Magic Winx',
    faction: 'ally',
    mood: 'cutin',
    reactionIcon: 'note',
    effect: 'musa_ready',
    text: 'Pode contar comigo também! Magic Winx!',
  },
];

export const HIKAWA_POST_SCRIPT: HikawaBeat[] = [
  // ===== ATO 4 — PÓS-BATALHA E UNIÃO DAS 10 GUARDIÃS =====
  {
    id: 'hk_a4_mars_1',
    act: 4,
    speaker: 'sailor_mars',
    speakerName: 'Sailor Mars',
    speakerTitle: 'Guardiã do Fogo e da Paixão',
    faction: 'ally',
    mood: 'neutral',
    reactionIcon: 'star',
    effect: 'purify_bosses',
    text: 'As sementes malignas foram purificadas. O Templo Hikawa está a salvo.',
  },
  {
    id: 'hk_a4_musa_1',
    act: 4,
    speaker: 'musa_winx',
    speakerName: 'Musa (Magic Winx)',
    speakerTitle: 'Fada da Música',
    faction: 'ally',
    mood: 'neutral',
    reactionIcon: 'note',
    effect: 'reunion_center',
    text: 'Que sintonia absurda! Agora as cinco fadas e as cinco guerreiras estão finalmente todas juntas!',
  },
  {
    id: 'hk_a4_bunny_1',
    act: 4,
    speaker: 'bunny_civil',
    speakerName: 'Bunny Tsukino',
    speakerTitle: 'Guardiã da Lua',
    faction: 'ally',
    mood: 'neutral',
    reactionIcon: 'heart',
    text: 'Isso aí! Com as dez guardiãs reunidas, ninguém vai conseguir destruir nossos mundos!',
  },
  {
    id: 'hk_a4_ami_1',
    act: 4,
    speaker: 'ami_civil',
    speakerName: 'Ami Mizuno',
    speakerTitle: 'Guardiã da Água e da Sabedoria',
    faction: 'ally',
    mood: 'battle',
    reactionIcon: '!',
    text: 'As Sementes das Trevas não vieram só para o templo... há várias assinaturas energéticas espalhadas pela região e através da fenda de Magix!',
  },
  {
    id: 'hk_a4_bloom_1',
    act: 4,
    speaker: 'bloom_civil',
    speakerName: 'Bloom',
    speakerTitle: 'Fada da Chama do Dragão',
    faction: 'ally',
    mood: 'battle',
    text: 'Então não podemos ficar paradas! Vamos percorrer cada canto, investigar essas áreas e proteger as pessoas antes que o inimigo aja de novo!',
  },
  {
    id: 'hk_a4_luna_1',
    act: 4,
    speaker: 'luna',
    speakerName: 'Luna',
    speakerTitle: 'Gata Guardiã da Lua',
    faction: 'ally',
    mood: 'neutral',
    reactionIcon: 'star',
    text: 'A partir de agora, o caminho está aberto para vocês. Explorem os locais marcados, fortaleçam seus poderes e descubram quem está por trás dessas sementes!',
  },
];

export const HIKAWA_JOURNAL_TEMPLATE_IDS = [
  'rei_civil',
  'sailor_mars',
  'musa_civil',
  'musa_winx',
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
  'jadeite',
  'minotauro_magix',
  'dark_specter',
];

// ===== Habilidades da Sailor Mars =====
export const SAILOR_MARS_SKILLS: Skill[] = [
  {
    id: 'mars_akuryo_taisan',
    name: 'Akuryo Taisan',
    iconKey: 'flame',
    mpCost: 12,
    minRange: 1,
    maxRange: 3,
    power: 24,
    type: 'damage',
    isSupreme: false,
    projectileId: 'stella_flash_solar',
    description: 'Sela um espírito sombrio com o talismã ofuda em chamas (alc. 3).',
    quote: 'AKURYO TAISAN!!',
    statusEffect: {
      id: 'blind',
      label: 'Exorcismo',
      kind: 'debuff',
      chance: 0.75,
      turns: 2,
      target: 'target',
    },
  },
  {
    id: 'mars_mandalas_ardentes',
    name: 'Mandalas Ardentes',
    iconKey: 'flame',
    mpCost: 16,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'cross',
    power: 21,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'stella_chuva_estrelas',
    description: 'Círculos sagrados de fogo atingem uma área em cruz (alc. 3).',
    quote: 'Mandalas Ardentes!',
  },
  {
    id: 'mars_serpente_de_fogo',
    name: 'Serpente de Fogo',
    iconKey: 'flame',
    mpCost: 18,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'line',
    aoeLength: 3,
    power: 23,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'stella_raio_solaria',
    description: 'Dispara uma serpente flamejante perfurando em linha reta (alc. 4).',
    quote: 'Serpente de Fogo!',
  },
  {
    id: 'mars_chama_sagrada',
    name: 'Chama Sagrada do Templo',
    iconKey: 'sun',
    mpCost: 28,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 34,
    type: 'aoe',
    isSupreme: true,
    guaranteedHit: true,
    projectileId: 'stella_explosao_solar',
    description: 'Suprema 3×3: purifica a área com o fogo espiritual de Hikawa.',
    quote: 'CHAMA SAGRADA DO TEMPLO!!',
  },
];

// ===== Habilidades da Musa (Magic Winx) =====
export const MUSA_WINX_SKILLS: Skill[] = [
  {
    id: 'musa_onda_sonora',
    name: 'Onda Sonora',
    iconKey: 'storm',
    mpCost: 12,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'line',
    aoeLength: 3,
    power: 20,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'galatica_corrente_nebulas',
    description: 'Propaga uma onda musical cortante em linha reta (alc. 4).',
    quote: 'Onda Sonora!',
  },
  {
    id: 'musa_esfera_sonica',
    name: 'Esfera Sônica',
    iconKey: 'star',
    mpCost: 14,
    minRange: 1,
    maxRange: 3,
    power: 22,
    type: 'damage',
    isSupreme: false,
    projectileId: 'stella_flash_solar',
    description: 'Esfera harmônica que causa dano mágico e desorienta o alvo.',
    quote: 'Esfera Sônica!',
    statusEffect: {
      id: 'cosmic_slow',
      label: 'Desarmonia',
      kind: 'debuff',
      chance: 0.75,
      turns: 2,
      target: 'target',
    },
  },
  {
    id: 'musa_crescendo_harmonico',
    name: 'Crescendo Harmônico',
    iconKey: 'heal',
    mpCost: 16,
    minRange: 0,
    maxRange: 3,
    power: 0,
    flatHeal: 28,
    type: 'heal',
    isSupreme: false,
    projectileId: 'stella_raio_solaria',
    description: 'Melodia restauradora que cura 28 PV de uma aliada (alc. 3).',
    quote: 'Crescendo Harmônico!',
  },
  {
    id: 'musa_eco_da_melodia',
    name: 'Eco da Melodia',
    iconKey: 'star',
    mpCost: 26,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 31,
    type: 'aoe',
    isSupreme: true,
    guaranteedHit: true,
    projectileId: 'stella_explosao_solar',
    description: 'Suprema 3×3: sinfonia sônica que abala todos os inimigos na área.',
    quote: 'ECO DA MELODIA!!',
  },
];

// ===== Habilidades dos Chefes =====
const JADEITE_SKILLS: Skill[] = [
  {
    id: 'jadeite_dark_bolt',
    name: 'Raio da Semente',
    iconKey: 'shadow',
    mpCost: 10,
    minRange: 1,
    maxRange: 4,
    power: 20,
    type: 'damage',
    isSupreme: false,
    projectileId: 'darcy_estilhacos',
    description: 'Disparo de relâmpago violeta canalizado pela Semente das Trevas.',
    quote: 'Sintam a força da Semente das Trevas!',
  },
  {
    id: 'jadeite_shadow_tempest',
    name: 'Tempestade das Trevas',
    iconKey: 'shadow',
    mpCost: 18,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'cross',
    power: 23,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'darcy_suprema_eclipse',
    description: 'Onda sombria em cruz sobre o pátio do templo.',
    quote: 'Desapareçam nas trevas!',
  },
];

const MINOTAURO_SKILLS: Skill[] = [
  {
    id: 'minotauro_charge',
    name: 'Investida Sombria',
    iconKey: 'slash',
    mpCost: 8,
    minRange: 1,
    maxRange: 2,
    power: 22,
    type: 'damage',
    isSupreme: false,
    projectileId: 'darcy_estilhacos',
    description: 'Avanço brutal carregado com energia roxa de Magix.',
    quote: 'GRAAAWR!!',
  },
  {
    id: 'minotauro_slam',
    name: 'Esmagamento Sísmico',
    iconKey: 'shadow',
    mpCost: 14,
    minRange: 1,
    maxRange: 1,
    aoeRadius: 1,
    aoeShape: 'cross',
    power: 24,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'darcy_suprema_eclipse',
    description: 'Golpe duplo acima da cabeça que estremece o chão em cruz.',
    quote: 'ROOOOAR!!',
  },
];

export function createSailorMarsUnit(x = 1, y = 2): Unit {
  return {
    id: 'hikawa_sailor_mars',
    templateId: 'sailor_mars',
    name: 'Sailor Mars',
    title: 'Guardiã do Fogo e da Paixão',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 96,
    maxHp: 96,
    mp: 78,
    maxMp: 78,
    atk: 18,
    mag: 24,
    def: 11,
    res: 13,
    mov: 4,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Identidade de batalha de Rei Hino, sacerdotisa do Templo Hikawa. Despertou com a caneta vermelha de Marte entregue por Luna para purificar as Sementes das Trevas com chamas sagradas.',
    skills: SAILOR_MARS_SKILLS.map((s) => ({ ...s })),
  };
}

export function createMusaWinxUnit(x = 1, y = 4): Unit {
  return {
    id: 'hikawa_musa_winx',
    templateId: 'musa_winx',
    name: 'Musa (Magic Winx)',
    title: 'Fada da Música · Melody',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 90,
    maxHp: 90,
    mp: 80,
    maxMp: 80,
    atk: 14,
    mag: 23,
    def: 10,
    res: 14,
    mov: 4,
    spd: 16,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Fada de Melody que seguiu a vibração sombria através da fenda dimensional até o Templo Hikawa. Converte som, ritmo e harmonia em ondas mágicas de ataque e suporte.',
    skills: MUSA_WINX_SKILLS.map((s) => ({ ...s })),
  };
}

export function createJadeiteBossUnit(x = 8, y = 1): Unit {
  return {
    id: 'hikawa_jadeite',
    templateId: 'jadeite',
    name: 'Jadeite (Semente)',
    title: 'Quatro Reis Celestiais · Semente Implantada',
    series: 'Sailor Moon',
    faction: 'enemy',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 118,
    maxHp: 118,
    mp: 70,
    maxMp: 70,
    atk: 18,
    mag: 22,
    def: 11,
    res: 11,
    mov: 4,
    spd: 13,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'Um dos Quatro Reis Celestiais do Reino das Trevas. Com uma Semente das Trevas implantada no peito, lidera o ataque ao Templo Hikawa ao lado do Minotauro de Magix.',
    skills: JADEITE_SKILLS.map((s) => ({ ...s })),
  };
}

export function createMinotauroBossUnit(x = 7, y = 4): Unit {
  return {
    id: 'hikawa_minotauro',
    templateId: 'minotauro_magix',
    name: 'Minotauro de Magix',
    title: 'Fera Corrompida · Semente Implantada',
    series: 'Winx',
    faction: 'enemy',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 132,
    maxHp: 132,
    mp: 50,
    maxMp: 50,
    atk: 23,
    mag: 14,
    def: 13,
    res: 9,
    mov: 3,
    spd: 10,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'Fera colossal invocada através da fenda de Magix e fortalecida por uma Semente das Trevas no peito.',
    skills: MINOTAURO_SKILLS.map((s) => ({ ...s })),
  };
}

export function createHikawaBattleUnits(): Unit[] {
  const moonBase = createSailorMoonUnit(2, 1);
  const sailorMoon: Unit = {
    ...moonBase,
    id: 'hikawa_sailor_moon',
    x: 2,
    y: 1,
    renderX: 2,
    renderY: 1,
    hp: Math.max(moonBase.hp, 98),
    maxHp: Math.max(moonBase.maxHp, 98),
    mp: Math.max(moonBase.mp, 74),
    maxMp: Math.max(moonBase.maxMp, 74),
    direction: 'right',
    hasMoved: false,
    hasActed: false,
  };
  const bloomBase = createBloomWinxUnit(2, 3);
  const bloom: Unit = {
    ...bloomBase,
    id: 'hikawa_bloom_winx',
    name: 'Bloom (Magic Winx)',
    x: 2,
    y: 3,
    renderX: 2,
    renderY: 3,
    direction: 'right',
    hasMoved: false,
    hasActed: false,
  };
  const mars = createSailorMarsUnit(1, 2);
  const musa = createMusaWinxUnit(1, 4);

  const jadeite = createJadeiteBossUnit(8, 1);
  const minotauro = createMinotauroBossUnit(7, 4);
  const specter1 = createDarkSpecterUnit('hikawa_specter_1', 6, 2);
  const specter2 = createDarkSpecterUnit('hikawa_specter_2', 8, 3);

  return [sailorMoon, bloom, mars, musa, jadeite, minotauro, specter1, specter2];
}
