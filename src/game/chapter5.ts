import { createDarkSpecterUnit } from './ch4Scene1';
import { createTrollPantanoUnit } from './magixMonsters';
import type { GreenScreenCustomRect } from '../canvas/spriteProcessor';
import type { Skill, Unit } from './types';

export const CHAPTER5_STAGE_KEY = 'winx_sm_ch5_stage_v1';
export const CHAPTER5_COMPLETED_KEY = 'winx_sm_ch5_done_v1';

export const CHAPTER5_TITLE = 'Capítulo 5 — O Anel de Solária e a Sombra de Nephrite!';
export const CHAPTER5_SUBTITLE = 'O Segundo Rei Celestial e a Rosa Carmesim';

/**
 * Estágios do Capítulo 5 conectados ao Overworld:
 * 0 = Início (Ato 1 disponível em Alfea/Fonte Rubra)
 * 1 = Ato 1 concluído (Stella exibiu o Anel de Solária — Ato 2 liberado no Pátio de Alfea)
 * 2 = Emboscada vista (pronto para a Batalha Tática 10×6)
 * 3 = Capítulo 5 concluído! (Nephrite recuou, aviso dos 7 Cristais Arco-Íris — Cap. 6 liberado)
 */
export type Chapter5Stage = 0 | 1 | 2 | 3;

export function loadChapter5Stage(): Chapter5Stage {
  try {
    const raw = Number(localStorage.getItem(CHAPTER5_STAGE_KEY) ?? '0');
    if (!Number.isFinite(raw)) return 0;
    return Math.min(3, Math.max(0, Math.floor(raw))) as Chapter5Stage;
  } catch {
    return 0;
  }
}

export function saveChapter5Stage(stage: Chapter5Stage): void {
  try {
    localStorage.setItem(CHAPTER5_STAGE_KEY, String(stage));
    if (stage >= 3) {
      localStorage.setItem(CHAPTER5_COMPLETED_KEY, 'true');
    }
  } catch {
    // ignore storage errors
  }
}

export function loadChapter5Completed(): boolean {
  try {
    return localStorage.getItem(CHAPTER5_COMPLETED_KEY) === 'true' || loadChapter5Stage() >= 3;
  } catch {
    return false;
  }
}

/**
 * Recortes exatos da folha oficial 1000×563 em fundo verde (#00FF00) do Capítulo 5:
 * - Índices 0..3: Nephrite (Semente Implantada) [Idle, Avanço, Conjuração Estelar, Raio Estelar]
 * - Índices 4..7: Tuxedo Mask [Idle, Corrida, Arremesso de Rosa Carmesim, Golpe com Bengala]
 * As máscaras em Tuxedo Mask Col 2/3 separam perfeitamente a Rosa Carmesim (y <= 398)
 * da ponta da capa (y >= 398) sem cortar nenhum pixel de arte.
 */
export const CHAPTER5_SPRITE_RECTS: readonly GreenScreenCustomRect[] = [
  // Row 0: Nephrite (y: 0..290)
  { x: 20, y: 24, w: 204, h: 262 },
  { x: 235, y: 24, w: 232, h: 262 },
  { x: 472, y: 4, w: 228, h: 282 },
  { x: 700, y: 24, w: 300, h: 262 },
  // Row 1: Tuxedo Mask (y: 292..558)
  { x: 20, y: 292, w: 192, h: 266 },
  { x: 225, y: 292, w: 230, h: 266 },
  {
    x: 465,
    y: 292,
    w: 279,
    h: 266,
    maskRects: [{ x: 720, y: 398, w: 28, h: 162 }],
  },
  {
    x: 720,
    y: 292,
    w: 280,
    h: 266,
    maskRects: [{ x: 718, y: 292, w: 28, h: 106 }],
  },
] as const;

export const NEPHRITE_SKILLS: readonly Skill[] = [
  {
    id: 'nephrite_estrela_trevas',
    name: 'Estrela das Trevas',
    iconKey: 'shadow',
    mpCost: 14,
    minRange: 1,
    maxRange: 4,
    power: 28,
    type: 'damage',
    isSupreme: false,
    projectileId: 'void_orb',
    description: 'Disparo estelar sombrio de longo alcance canalizado pela Semente das Trevas.',
    quote: 'Ouçam o eco sombrio das estrelas — Estrela das Trevas!',
  },
  {
    id: 'nephrite_constelacao_maldita',
    name: 'Constelação Maldita',
    iconKey: 'star',
    mpCost: 18,
    minRange: 1,
    maxRange: 3,
    aoeShape: 'square',
    aoeRadius: 1,
    power: 24,
    type: 'aoe',
    isSupreme: false,
    statusEffect: {
      id: 'cursed_constellation',
      label: 'Constelação Maldita',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'darcy_suprema_eclipse',
    description: 'Área 3×3 · Reduz −20% de Defesa Mágica (RES) e Velocidade (SPD) das heroínas por 2 turnos.',
    quote: 'Os astros conspiram contra vocês — Constelação Maldita!',
  },
  {
    id: 'nephrite_julgamento_estrelas',
    name: 'Julgamento das Estrelas Negras',
    iconKey: 'shadow',
    mpCost: 30,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'line',
    aoeLength: 5,
    power: 42,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'darcy_suprema_eclipse',
    description: 'SUPREMA · Feixe estelar devastador em linha reta que atravessa toda uma fileira.',
    quote: 'Desapareçam sob o céu sem luz — Julgamento das Estrelas Negras!',
  },
] as const;

export const TUXEDO_MASK_SKILLS: readonly Skill[] = [
  {
    id: 'tuxedo_rosa_carmesim',
    name: 'Rosa Carmesim',
    iconKey: 'flame',
    mpCost: 10,
    minRange: 1,
    maxRange: 4,
    power: 26,
    critBonusPct: 45,
    cleanseDebuffs: true,
    type: 'damage',
    isSupreme: false,
    projectileId: 'moon_tiara',
    description: 'Interrompe carregamentos/buffs do inimigo e causa dano crítico elevado.',
    quote: 'Uma rosa para deter as trevas — Rosa Carmesim!',
  },
  {
    id: 'tuxedo_golpe_bengala',
    name: 'Golpe da Bengala',
    iconKey: 'slash',
    mpCost: 16,
    minRange: 1,
    maxRange: 2,
    power: 28,
    knockbackTiles: 1,
    type: 'damage',
    isSupreme: false,
    statusEffect: {
      id: 'def_down_20',
      label: 'Guarda Quebrada',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'spark_bolt',
    description: 'Empurra o inimigo 1 casa para trás e reduz −20% DEF Física por 2 turnos.',
    quote: 'Recue diante do luar — Golpe da Bengala!',
  },
  {
    id: 'tuxedo_la_smoking_bomber',
    name: 'Tuxedo La Smoking Bomber',
    iconKey: 'star',
    mpCost: 28,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'cross',
    power: 46,
    type: 'aoe',
    isSupreme: true,
    projectileId: 'sun_beam',
    description: 'SUPREMA · Explosão de energia dourada em cruz (+) de 5 casas.',
    quote: 'Tuxedo La Smoking Bomber!!',
  },
] as const;

export function createNephriteUnit(
  id = 'boss_nephrite_ch5',
  x = 7,
  y = 2,
  level = 7
): Unit {
  const bonus = Math.max(0, level - 7);
  return {
    id,
    templateId: 'nephrite',
    name: 'Nephrite',
    title: 'General do Reino das Trevas · Semente Implantada',
    series: 'Sailor Moon',
    faction: 'enemy',
    isBoss: true,
    level,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 210 + bonus * 20,
    maxHp: 210 + bonus * 20,
    mp: 96 + bonus * 8,
    maxMp: 96 + bonus * 8,
    atk: 19 + bonus * 2,
    mag: 29 + bonus * 2,
    def: 15 + bonus,
    res: 18 + bonus,
    mov: 3,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'O segundo dos Quatro Reis Celestiais do Reino das Trevas. Desperto pela Semente das Trevas implantada no peito, lê constelações malignas para caçar artefatos de luz como o Anel de Solária.',
    skills: NEPHRITE_SKILLS.map((s) => ({ ...s })),
  };
}

export function createTuxedoMaskUnit(
  id = 'guest_tuxedo_mask',
  x = 2,
  y = 0,
  level = 6,
  isGuest = true
): Unit {
  const bonus = Math.max(0, level - 6);
  return {
    id,
    templateId: 'tuxedo_mask',
    name: 'Tuxedo Mask',
    title: isGuest
      ? 'Cavalheiro Duelista · Aliado Convidado (Cap. 5)'
      : 'Cavalheiro Duelista · Jogável (Cap. 7–8)',
    series: 'Sailor Moon',
    faction: 'ally',
    level,
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 132 + bonus * 12,
    maxHp: 132 + bonus * 12,
    mp: 84 + bonus * 6,
    maxMp: 84 + bonus * 6,
    atk: 28 + bonus * 2,
    mag: 24 + bonus * 2,
    def: 18 + bonus,
    res: 17 + bonus,
    mov: 4,
    spd: 16,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Misterioso cavaleiro de cartola e capa vermelha que surge sob o luar para interceptar Nephrite com sua Rosa Carmesim. Luta como Aliado Convidado no Capítulo 5 e será jogável nos Capítulos 7–8.',
    skills: TUXEDO_MASK_SKILLS.map((s) => ({ ...s })),
  };
}

/**
 * Monta o tabuleiro 10×6 oficial do Capítulo 5 — Ato 3:
 * - Até 4 unidades selecionadas (10 heroínas + 4 Especialistas se desbloqueados)
 * - Tuxedo Mask como Aliado Convidado
 * - Inimigos: Nephrite (Chefe — Semente Implantada), 1 Troll do Pântano Negro e 2 Espectros Sombrios
 */
export function createChapter5BattleUnits(chosenAllies: Unit[]): Unit[] {
  const allyCoords = [
    { x: 1, y: 1 },
    { x: 1, y: 2 },
    { x: 1, y: 3 },
    { x: 1, y: 4 },
  ];
  const allies = chosenAllies.slice(0, 4).map((u, idx) => {
    const pos = allyCoords[idx] ?? { x: 1, y: Math.min(5, idx) };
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

  const tuxedoGuest = createTuxedoMaskUnit('guest_tuxedo_mask', 2, 0, 6, true);
  const nephrite = createNephriteUnit('ch5_boss_nephrite', 7, 2, 7);
  const troll = {
    ...createTrollPantanoUnit('ch5_troll_pantano', 6, 3, 6),
    direction: 'left' as const,
  };
  const specterTop = {
    ...createDarkSpecterUnit('ch5_specter_1', 6, 1),
    level: 6,
    hp: 76,
    maxHp: 76,
    direction: 'left' as const,
  };
  const specterBot = {
    ...createDarkSpecterUnit('ch5_specter_2', 7, 4),
    level: 6,
    hp: 76,
    maxHp: 76,
    direction: 'left' as const,
  };

  return [...allies, tuxedoGuest, nephrite, troll, specterTop, specterBot];
}

export interface Chapter5DialogueLine {
  speaker: string;
  speakerTemplateId?: string;
  text: string;
  effect?: 'ring_glow' | 'constellation' | 'nephrite_appear' | 'rose_block' | 'retreat';
}

export const CHAPTER5_ACT1_SCRIPT: readonly Chapter5DialogueLine[] = [
  {
    speaker: 'Stella',
    speakerTemplateId: 'stella_winx',
    text: 'Olhem só o brilho do meu Anel de Solária! Antes do evento conjunto entre Alfea e os Especialistas da Fonte Rubra, o anel está ressoando como nunca!',
    effect: 'ring_glow',
  },
  {
    speaker: 'Bloom',
    speakerTemplateId: 'bloom_winx',
    text: 'É lindo mesmo, Stella — mas essa vibração parece um alerta. Os Especialistas estão nos esperando na Arena da Fonte Rubra para encerrar nosso treino conjunto!',
  },
  {
    speaker: 'Diretora Faragonda',
    speakerTemplateId: 'faragonda',
    text: 'Vão até o Pátio da Fonte Rubra concluir o Desafio da Arena com Sky, Brandon, Timmy e Riven. Quando estiverem prontas, voltem ao Pátio de Alfea ao cair da noite.',
  },
];

export const CHAPTER5_ACT2_SCRIPT: readonly Chapter5DialogueLine[] = [
  {
    speaker: 'Narrador',
    text: 'No Pátio Externo de Alfea, o céu noturno se parte em uma constelação roxa pulsante. Estrelas negras desenham um selo sinistro sobre as fontes...',
    effect: 'constellation',
  },
  {
    speaker: 'Nephrite',
    speakerTemplateId: 'nephrite',
    text: 'Eu sou Nephrite, o segundo dos Quatro Reis Celestiais do Reino das Trevas! Desperto pela Semente das Trevas, vim reivindicar a luz do Anel de Solária!',
    effect: 'nephrite_appear',
  },
  {
    speaker: 'Stella',
    speakerTemplateId: 'stella_winx',
    text: 'Nem pense em tocar no meu Anel! Um Troll do Pântano e Espectros Sombrios?! Onde estavam os guardas?',
  },
  {
    speaker: 'Tuxedo Mask',
    speakerTemplateId: 'tuxedo_mask',
    text: 'Não tão rápido, Nephrite! O brilho do Sol e da Lua não pertence às suas constelações malditas!',
    effect: 'rose_block',
  },
  {
    speaker: 'Narrador',
    text: 'Uma Rosa Carmesim corta o pátio noturno e bloqueia o raio estelar de Nephrite! Tuxedo Mask desce ao campo de batalha como Aliado Convidado!',
  },
  {
    speaker: 'Tuxedo Mask',
    speakerTemplateId: 'tuxedo_mask',
    text: 'Eu seguro a vanguarda ao lado de vocês. Escolham até 4 integrantes — recomendo levar a Stella — e expulsemos Nephrite de Alfea!',
  },
];

export const CHAPTER5_ACT4_SCRIPT: readonly Chapter5DialogueLine[] = [
  {
    speaker: 'Stella',
    speakerTemplateId: 'stella_winx',
    text: 'Recuperei o Anel de Solária! Ele está brilhando forte de novo — obrigada a todas e ao nosso cavaleiro misterioso!',
    effect: 'ring_glow',
  },
  {
    speaker: 'Nephrite',
    speakerTemplateId: 'nephrite',
    text: 'Argh... a Semente das Trevas no meu peito rachou! Não comemorem ainda... as estrelas anunciam um despertar maior!',
    effect: 'retreat',
  },
  {
    speaker: 'Tuxedo Mask',
    speakerTemplateId: 'tuxedo_mask',
    text: 'Escutem bem antes que eu parta: 7 Cristais Arco-Íris estão despertando entre Tóquio e Magix. Protejam Alfea e preparem-se para o próximo capítulo...',
  },
  {
    speaker: 'Narrador',
    text: 'Tuxedo Mask desaparece entre as sombras do pátio. Capítulo 5 concluído! O caminho para o Capítulo 6 — Os 7 Cristais Arco-Íris — foi registrado no Diário!',
  },
];
