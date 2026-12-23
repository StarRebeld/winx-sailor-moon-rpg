import type { GreenScreenCustomRect } from '../canvas/spriteProcessor';
import { createDarkSpecterUnit } from './ch4Scene1';
import { createGargulaTorreUnit } from './magixMonsters';
import { createPrologueBattleEnemies } from './scenarios';
import type { Skill, Unit } from './types';

export const CHAPTER7_STAGE_KEY = 'winx_sm_ch7_stage_v1';
export const CHAPTER7_COMPLETED_KEY = 'winx_sm_ch7_done_v1';
export const MIRTA_UNLOCKED_KEY = 'winx_sm_mirta_unlocked_v1';

export const CHAPTER7_TITLE =
  'Capítulo 7 — Invasão à Torre Nebulosa, Zoisite e o Segredo de Mirta!';
export const CHAPTER7_SUBTITLE = 'A Emboscada na Câmara do Coração';

/**
 * Estágios do Capítulo 7 dentro da Torre Nebulosa:
 * 0 = Disponível após concluir o Capítulo 6 e abrir os portões da Torre Nebulosa
 * 1 = Ato 1 concluído (Mirta avisou no Laboratório e foi atingida por Icy / recolhida por Flora)
 * 2 = Confronto na Câmara do Coração pronto para batalha tática 10×6
 * 3 = Capítulo 7 concluído! (Zoisite derrotado, Semente estilhaçada, gancho para o Capítulo 8)
 */
export type Chapter7Stage = 0 | 1 | 2 | 3;

export function loadChapter7Stage(): Chapter7Stage {
  try {
    const raw = Number(localStorage.getItem(CHAPTER7_STAGE_KEY) ?? '0');
    if (!Number.isFinite(raw)) return 0;
    return Math.min(3, Math.max(0, Math.floor(raw))) as Chapter7Stage;
  } catch {
    return 0;
  }
}

export function saveChapter7Stage(stage: Chapter7Stage): void {
  try {
    const clamped = Math.min(3, Math.max(0, Math.floor(stage))) as Chapter7Stage;
    localStorage.setItem(CHAPTER7_STAGE_KEY, String(clamped));
    if (clamped >= 3) {
      localStorage.setItem(CHAPTER7_COMPLETED_KEY, 'true');
    }
  } catch {
    // ignore storage errors
  }
}

export function loadChapter7Completed(): boolean {
  try {
    return localStorage.getItem(CHAPTER7_COMPLETED_KEY) === 'true' || loadChapter7Stage() >= 3;
  } catch {
    return false;
  }
}

export function loadMirtaUnlocked(): boolean {
  try {
    return localStorage.getItem(MIRTA_UNLOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMirtaUnlocked(unlocked: boolean): void {
  try {
    localStorage.setItem(MIRTA_UNLOCKED_KEY, unlocked ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

/**
 * Recortes exatos da folha oficial 1536×1024 em fundo verde (#00FF00) dos Generais (Capítulo 7):
 * - Índices 0..3: Zoisite (Semente Implantada) [Idle, Avanço, Redemoinho de Pétalas Sombrias, Rajada de Estilhaços]
 * - Índices 4..7: Kunzite (General Supremo) [Idle, Avanço, Esfera das Trevas, Corte Sombrio]
 * Separa perfeitamente a linha 0 (y <= 474) da linha 1 (y >= 485) e todos os 4 quadros sem cortar
 * pétalas, aura roxa ou o arco dimensional.
 */
export const CHAPTER7_GENERALS_RECTS: readonly GreenScreenCustomRect[] = [
  // Row 0: Zoisite (y: 0..479)
  { x: 24, y: 24, w: 325, h: 447 },
  { x: 378, y: 29, w: 359, h: 450 },
  { x: 779, y: 8, w: 334, h: 465 },
  { x: 1149, y: 9, w: 387, h: 468 },
  // Row 1: Kunzite (y: 480..1023)
  { x: 7, y: 500, w: 336, h: 491 },
  { x: 357, y: 508, w: 363, h: 495 },
  { x: 756, y: 482, w: 381, h: 521 },
  { x: 1138, y: 500, w: 398, h: 493 },
] as const;

export const MIRTA_SKILLS: readonly Skill[] = [
  {
    id: 'mirta_espelho_ilusao',
    name: 'Espelho de Ilusão',
    iconKey: 'shadow',
    mpCost: 12,
    minRange: 1,
    maxRange: 3,
    power: 22,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 5,
    statusEffect: {
      id: 'illusion_blind',
      label: 'Ilusão (−25% Acerto)',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: 'Aplica −25% de Acerto no inimigo por 2 turnos com um reflexo enganador.',
    quote: 'Olhe bem — nem tudo aqui é real! Espelho de Ilusão!',
  },
  {
    id: 'mirta_nevoa_sentimentos',
    name: 'Névoa dos Sentimentos',
    iconKey: 'shadow',
    mpCost: 16,
    minRange: 1,
    maxRange: 3,
    aoeShape: 'square',
    aoeRadius: 1,
    power: 20,
    type: 'aoe',
    isSupreme: false,
    unlockLevel: 7,
    statusEffect: {
      id: 'confusion',
      label: 'Confusão',
      kind: 'debuff',
      chance: 1,
      turns: 1,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: 'Área 3×3 · Envolve os inimigos em emoções turvas, aplicando Confusão por 1 turno.',
    quote: 'Seus medos vão nublar sua mente — Névoa dos Sentimentos!',
  },
  {
    id: 'mirta_veu_sombras_amigas',
    name: 'Véu das Sombras Amigas',
    iconKey: 'shield',
    mpCost: 18,
    minRange: 0,
    maxRange: 2,
    power: 0,
    type: 'heal',
    isSupreme: false,
    unlockLevel: 10,
    statusEffect: {
      id: 'stealth',
      label: 'Furtiva',
      kind: 'buff',
      chance: 1,
      turns: 1,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: 'Envolve uma aliada em sombras protetoras, deixando-a Furtiva/Invisível por 1 turno.',
    quote: 'As sombras podem proteger quem amamos — Véu das Sombras Amigas!',
  },
  {
    id: 'mirta_transmutacao_abobora',
    name: 'Transmutação de Abóbora',
    iconKey: 'star',
    mpCost: 30,
    minRange: 1,
    maxRange: 4,
    power: 38,
    type: 'damage',
    isSupreme: true,
    unlockLevel: 13,
    statusEffect: {
      id: 'pumpkin_curse',
      label: 'Forma de Abóbora',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'void_orb',
    description:
      'SUPREMA · Alvo Único · Transforma o alvo em abóbora, reduzindo −50% ATQ/MAG/DEF por 2 turnos.',
    quote: 'Agora você vai sentir o sabor da minha maldição — Transmutação de Abóbora!!',
  },
] as const;

export const ZOISITE_SKILLS: readonly Skill[] = [
  {
    id: 'zoisite_estilhacos_petalas',
    name: 'Estilhaços de Pétalas Negras',
    iconKey: 'slash',
    mpCost: 14,
    minRange: 1,
    maxRange: 4,
    power: 30,
    type: 'damage',
    isSupreme: false,
    projectileId: 'void_orb',
    description: 'Rajada perfurante de pétalas escuras de longo alcance.',
    quote: 'Cortem essas intrusas em pedaços — Estilhaços de Pétalas Negras!',
  },
  {
    id: 'zoisite_furacao_sombra',
    name: 'Furacão de Sombra',
    iconKey: 'storm',
    mpCost: 18,
    minRange: 1,
    maxRange: 3,
    aoeShape: 'square',
    aoeRadius: 1,
    power: 26,
    knockbackTiles: 1,
    type: 'aoe',
    isSupreme: false,
    statusEffect: {
      id: 'def_res_down_20',
      label: 'Guarda Sombria (−20% DEF/RES)',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'darcy_suprema_eclipse',
    description: 'Área 3×3 · Reduz −20% Defesa Física/Mágica e empurra 1 casa.',
    quote: 'Ajoelhem-se diante do vendaval — Furacão de Sombra!',
  },
  {
    id: 'zoisite_juizo_trevas',
    name: 'Juízo das Trevas',
    iconKey: 'shadow',
    mpCost: 30,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'cross',
    power: 46,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'darcy_suprema_eclipse',
    description: 'SUPREMA · Explosão sombria em cruz (+) de 5 casas.',
    quote: 'Sintam a beleza cruel do abismo — Juízo das Trevas!!',
  },
] as const;

export const KUNZITE_SKILLS: readonly Skill[] = [
  {
    id: 'kunzite_esfera_abismo',
    name: 'Esfera do Abismo',
    iconKey: 'shadow',
    mpCost: 16,
    minRange: 1,
    maxRange: 4,
    power: 34,
    type: 'damage',
    isSupreme: false,
    projectileId: 'void_orb',
    description: 'Orbe gravitacional sombria de longo alcance concentrada por Kunzite.',
    quote: 'Desapareçam no vazio — Esfera do Abismo!',
  },
  {
    id: 'kunzite_lamina_dimensional',
    name: 'Lâmina Dimensional',
    iconKey: 'slash',
    mpCost: 22,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'line',
    aoeLength: 5,
    power: 38,
    type: 'aoe',
    isSupreme: false,
    projectileId: 'darcy_suprema_eclipse',
    description: 'Corte sombrio em linha reta que rasga o espaço e atravessa toda a fileira.',
    quote: 'Nenhuma barreira resiste ao meu corte — Lâmina Dimensional!',
  },
  {
    id: 'kunzite_aniquilacao_trevas',
    name: 'Aniquilação das Trevas',
    iconKey: 'shadow',
    mpCost: 34,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'square',
    aoeRadius: 1,
    power: 52,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'darcy_suprema_eclipse',
    description: 'SUPREMA · Detonação sombria absoluta em área 3×3.',
    quote: 'Este é o fim da luz — Aniquilação das Trevas!!',
  },
] as const;

export function createMirtaUnit(
  id = 'mirta_ally',
  x = 0,
  y = 0,
  level = 5
): Unit {
  const bonus = Math.max(0, level - 5);
  return {
    id,
    templateId: 'mirta',
    name: 'Mirta',
    title: 'Ilusionista · Bruxa-Fada de Controle',
    series: 'Winx',
    faction: 'ally',
    level,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 108 + bonus * 10,
    maxHp: 108 + bonus * 10,
    mp: 92 + bonus * 8,
    maxMp: 92 + bonus * 8,
    atk: 13 + bonus,
    mag: 23 + bonus * 2,
    def: 12 + bonus,
    res: 18 + bonus,
    mov: 3,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Aprendiz gentil de Torre Nebulosa que sonha em se tornar fada ao lado de sua amiga Lucy. Desafiou as Trix em segredo para avisar as Winx e as Sailor Senshi, acabou amaldiçoada em abóbora por Icy e é desbloqueada como aliada jogável secreta por missão secundária.',
    skills: MIRTA_SKILLS.map((s) => ({ ...s })),
  };
}

export function createZoisiteUnit(
  id = 'ch7_boss_zoisite',
  x = 8,
  y = 2,
  level = 9
): Unit {
  const bonus = Math.max(0, level - 9);
  return {
    id,
    templateId: 'zoisite',
    name: 'Zoisite',
    title: 'Mago das Pétalas Sombrias · Semente Implantada',
    series: 'Sailor Moon',
    faction: 'enemy',
    isBoss: true,
    level,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 235 + bonus * 22,
    maxHp: 235 + bonus * 22,
    mp: 110 + bonus * 8,
    maxMp: 110 + bonus * 8,
    atk: 22 + bonus * 2,
    mag: 33 + bonus * 2,
    def: 16 + bonus,
    res: 20 + bonus,
    mov: 3,
    spd: 16,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'O terceiro dos Quatro Reis Celestiais do Reino das Trevas. Com a Semente das Trevas implantada em seu uniforme esmeralda, alia-se às Trix na Câmara do Coração da Torre Nebulosa para emboscar as heroínas e capturar os Cristais Arco-Íris.',
    skills: ZOISITE_SKILLS.map((s) => ({ ...s })),
  };
}

export function createKunziteUnit(
  id = 'boss_kunzite_gallery',
  x = 8,
  y = 2,
  level = 11
): Unit {
  const bonus = Math.max(0, level - 11);
  return {
    id,
    templateId: 'kunzite',
    name: 'Kunzite',
    title: 'General Supremo · Semente Implantada',
    series: 'Sailor Moon',
    faction: 'enemy',
    isBoss: true,
    level,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 290 + bonus * 25,
    maxHp: 290 + bonus * 25,
    mp: 125 + bonus * 10,
    maxMp: 125 + bonus * 10,
    atk: 30 + bonus * 2,
    mag: 36 + bonus * 2,
    def: 20 + bonus,
    res: 22 + bonus,
    mov: 4,
    spd: 17,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'O mais poderoso e temido dos Quatro Reis Celestiais do Reino das Trevas. Guardado para os Capítulos 8 e 9, comanda lâminas dimensionais e a devastadora Aniquilação das Trevas com uma Semente das Trevas brilhando no peito.',
    skills: KUNZITE_SKILLS.map((s) => ({ ...s })),
  };
}

/**
 * Monta a batalha tática 10×6 oficial do Capítulo 7 na Câmara do Coração da Torre Nebulosa:
 * - Até 5 unidades escolhidas (4 ou 5 entre heroínas, Especialistas, Tuxedo Mask e Mirta se desbloqueada)
 * - Inimigos: Zoisite (Chefe), Icy, 1 Gárgula da Torre Nebulosa e 1 Espectro Sombrio
 */
export function createChapter7BattleUnits(chosenAllies: Unit[]): Unit[] {
  const allyCoords = [
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 1, y: 2 },
    { x: 1, y: 3 },
    { x: 1, y: 4 },
  ];
  const allies = chosenAllies.slice(0, 5).map((u, idx) => {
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

  const zoisite = createZoisiteUnit('ch7_boss_zoisite', 8, 2, 9);
  const icyBase = createPrologueBattleEnemies().find((e) => e.templateId === 'icy');
  const icy: Unit = icyBase
    ? {
        ...icyBase,
        id: 'ch7_icy',
        isBoss: true,
        level: 8,
        x: 7,
        y: 4,
        renderX: 7,
        renderY: 4,
        hp: 158,
        maxHp: 158,
        mp: 96,
        maxMp: 96,
        atk: 16,
        mag: 27,
        def: 14,
        res: 17,
        direction: 'left',
        hasMoved: false,
        hasActed: false,
      }
    : {
        ...createDarkSpecterUnit('ch7_icy', 7, 4),
        name: 'Icy',
        templateId: 'icy',
        isBoss: true,
        level: 8,
        hp: 158,
        maxHp: 158,
        direction: 'left',
      };

  const gargoyle: Unit = {
    ...createGargulaTorreUnit('ch7_gargula_1', 6, 1, 8),
    direction: 'left',
  };
  const specter: Unit = {
    ...createDarkSpecterUnit('ch7_specter_1', 6, 3),
    level: 8,
    hp: 96,
    maxHp: 96,
    direction: 'left',
  };

  return [...allies, zoisite, icy, gargoyle, specter];
}

export interface Chapter7DialogueLine {
  speaker: string;
  speakerTemplateId?: string;
  text: string;
  effect?:
    | 'mirta_warn'
    | 'icy_enter'
    | 'ice_blast'
    | 'pumpkin_transform'
    | 'flora_pickup'
    | 'zoisite_reveal'
    | 'seed_shatter'
    | 'kunzite_shadow'
    | 'crystals_tokyo';
}

export const CHAPTER7_ACT1_SCRIPT: readonly Chapter7DialogueLine[] = [
  {
    speaker: 'Mirta',
    speakerTemplateId: 'mirta',
    text: 'Rápido, por aqui! Preciso avisar vocês antes que elas percebam: Icy, Darcy, Stormy e um general chamado Zoisite prepararam uma emboscada na Câmara do Coração para roubar os Cristais Arco-Íris!',
    effect: 'mirta_warn',
  },
  {
    speaker: 'Bloom',
    speakerTemplateId: 'bloom_winx',
    text: 'Uma aprendiz de bruxa está nos ajudando?! Obrigada por arriscar tudo para nos contar, Mirta!',
  },
  {
    speaker: 'Icy',
    speakerTemplateId: 'icy',
    text: 'Ora, ora... uma traidora patética entregando nossos planos às fadas e às Sailors! Você nunca mereceu pisar na Torre Nebulosa, Mirta!',
    effect: 'icy_enter',
  },
  {
    speaker: 'Mirta',
    speakerTemplateId: 'mirta',
    text: 'Aaaah!! Esse gelo... não...!',
    effect: 'ice_blast',
  },
  {
    speaker: 'Icy',
    speakerTemplateId: 'icy',
    text: 'Hmpf! Fique aí como uma abóbora ridícula! Se tiverem coragem, venham me enfrentar na Câmara do Coração ao lado de Zoisite!',
    effect: 'pumpkin_transform',
  },
  {
    speaker: 'Flora',
    speakerTemplateId: 'flora_winx',
    text: 'Coitadinha... o coração dela ainda pulsa forte aqui dentro! Vou levar a Mirta em segurança para Alfea para cuidar dela até encontrarmos uma forma de quebrar a maldição.',
    effect: 'flora_pickup',
  },
  {
    speaker: 'Sailor Moon',
    speakerTemplateId: 'sailor_moon',
    text: 'Nós vamos vingar a Mirta e proteger os Cristais Arco-Íris! Voltem ao Corredor Orgânico e atravessem o portal roxo para a Câmara do Coração!',
  },
];

export const CHAPTER7_ACT2_SCRIPT: readonly Chapter7DialogueLine[] = [
  {
    speaker: 'Zoisite',
    speakerTemplateId: 'zoisite',
    text: 'Bem-vindas ao coração da Torre Nebulosa! Eu sou Zoisite, o terceiro dos Quatro Reis Celestiais. Com esta Semente das Trevas, suas almas e os Cristais Arco-Íris serão nossos!',
    effect: 'zoisite_reveal',
  },
  {
    speaker: 'Icy',
    speakerTemplateId: 'icy',
    text: 'Desta vez não há escapatória! Gárgula, Espectro — tranquem o selo arcano e congelem cada uma delas!',
    effect: 'icy_enter',
  },
  {
    speaker: 'Sailor Moon',
    speakerTemplateId: 'sailor_moon',
    text: 'Pelo que vocês fizeram à Mirta e por Magix e Tóquio, nós não vamos recuar! Escolham 4 ou 5 integrantes e vamos vencer!',
  },
];

export const CHAPTER7_ACT3_SCRIPT: readonly Chapter7DialogueLine[] = [
  {
    speaker: 'Zoisite',
    speakerTemplateId: 'zoisite',
    text: 'Impossível...! A Semente das Trevas no meu peito... está se estilhaçando...!',
    effect: 'seed_shatter',
  },
  {
    speaker: 'Icy',
    speakerTemplateId: 'icy',
    text: 'Malditas! Não pensem que acabou! Darcy, Stormy e o General Supremo Kunzite farão vocês pagarem caro em Tóquio!',
    effect: 'kunzite_shadow',
  },
  {
    speaker: 'Narrador',
    text: 'Antes que a fenda se feche, uma silhueta de cabelos prateados e capa branca brilha sob a aura violeta — Kunzite observa em silêncio e desaparece nas trevas...',
    effect: 'kunzite_shadow',
  },
  {
    speaker: 'Tuxedo Mask',
    speakerTemplateId: 'tuxedo_mask',
    text: 'Os Cristais Arco-Íris estão ressoando juntos... e a luz deles aponta diretamente para Tóquio!',
    effect: 'crystals_tokyo',
  },
  {
    speaker: 'Narrador',
    text: 'Capítulo 7 concluído! O rastro dos Cristais Arco-Íris aponta para Tóquio — o caminho para o Capítulo 8 foi aberto no Diário!',
    effect: 'crystals_tokyo',
  },
];
