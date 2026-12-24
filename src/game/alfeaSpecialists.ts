import { addItemToInventory, type ShopItemDefinition } from './economy';
import type { InventoryItem, Skill, Unit } from './types';

export const SPECIALISTS_UNLOCKED_KEY = 'winx_sm_specialists_unlocked_v1';
export const RED_FOUNTAIN_STAGE_KEY = 'winx_sm_red_fountain_stage_v1';

export type SpecialistId = 'sky' | 'brandon' | 'timmy' | 'riven';

export const SPECIALIST_HERO_IDS: readonly SpecialistId[] = ['sky', 'brandon', 'timmy', 'riven'];

export interface SpecialistRosterMeta {
  id: SpecialistId;
  name: string;
  shortName: string;
  roleTitle: string;
  accentColor: string;
  sheetRow: 0 | 1 | 2 | 3;
}

export type SpecialistCombatPose = 'walk' | 'run' | 'skill_cast' | 'attack';

/**
 * Colunas da folha oficial 4×4 de combate/movimento dos Especialistas:
 * Col 0 = Caminhada (walk)
 * Col 1 = Corrida / Dash (run)
 * Col 2 = Conjuração com arma de energia (skill_cast) — espada azul/verde, holograma, bumerangue
 * Col 3 = Ataque / Disparo (attack)
 */
export const SPECIALIST_COMBAT_FRAME_COLS: Record<SpecialistCombatPose, 0 | 1 | 2 | 3> = {
  walk: 0,
  run: 1,
  skill_cast: 2,
  attack: 3,
};

export function resolveSpecialistCombatFrameIndex(
  id: SpecialistId,
  pose: SpecialistCombatPose
): number {
  const row = id === 'sky' ? 0 : id === 'brandon' ? 1 : id === 'timmy' ? 2 : 3;
  return row * 4 + SPECIALIST_COMBAT_FRAME_COLS[pose];
}

export const SPECIALIST_ROSTER: readonly SpecialistRosterMeta[] = [
  {
    id: 'sky',
    name: 'Sky',
    shortName: 'Sky',
    roleTitle: 'Paladino · Espada de Luz',
    accentColor: '#38BDF8',
    sheetRow: 0,
  },
  {
    id: 'brandon',
    name: 'Brandon',
    shortName: 'Brandon',
    roleTitle: 'Tanque Espadachim',
    accentColor: '#34D399',
    sheetRow: 1,
  },
  {
    id: 'timmy',
    name: 'Timmy',
    shortName: 'Timmy',
    roleTitle: 'Atirador / Suporte Tech',
    accentColor: '#60A5FA',
    sheetRow: 2,
  },
  {
    id: 'riven',
    name: 'Riven',
    shortName: 'Riven',
    roleTitle: 'Assassino Ágil',
    accentColor: '#E879F9',
    sheetRow: 3,
  },
] as const;

export function isSpecialistId(id: string): id is SpecialistId {
  return id === 'sky' || id === 'brandon' || id === 'timmy' || id === 'riven';
}

export function loadSpecialistsUnlocked(): boolean {
  try {
    return localStorage.getItem(SPECIALISTS_UNLOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSpecialistsUnlocked(unlocked: boolean): void {
  try {
    localStorage.setItem(SPECIALISTS_UNLOCKED_KEY, unlocked ? 'true' : 'false');
  } catch {
    // ignore
  }
}

/**
 * Estágios da missão de treino da Arena da Fonte Rubra:
 * 0 = Não iniciada (Sky convida para o Desafio 1: Sky & Brandon)
 * 1 = Desafio 1 vencido (Desafio 2: Timmy & Riven)
 * 2 = Desafio 2 vencido (Desafio Final: Todos os 4 Especialistas)
 * 3 = Concluída (Sky, Brandon, Timmy e Riven desbloqueados permanentemente!)
 */
export function loadRedFountainStage(): number {
  try {
    const raw = Number(localStorage.getItem(RED_FOUNTAIN_STAGE_KEY) ?? '0');
    if (!Number.isFinite(raw)) return 0;
    return Math.min(3, Math.max(0, Math.floor(raw)));
  } catch {
    return 0;
  }
}

export function saveRedFountainStage(stage: number): void {
  try {
    localStorage.setItem(RED_FOUNTAIN_STAGE_KEY, String(Math.min(3, Math.max(0, Math.floor(stage)))));
  } catch {
    // ignore
  }
}

export interface RedFountainMissionDef {
  stage: 0 | 1 | 2;
  id: string;
  title: string;
  speaker: string;
  briefing: string;
  rewardCoins: number;
  opponents: SpecialistId[];
}

export const RED_FOUNTAIN_MISSIONS: readonly RedFountainMissionDef[] = [
  {
    stage: 0,
    id: 'rf_trial_1',
    title: 'Treino 1: Sincronia de Espadas',
    speaker: 'Sky',
    briefing:
      'Bem-vindas à Fonte Rubra! Para provar nossa sincronia contra a Torre Nebulosa, enfrente a mim e ao Brandon na arena circular!',
    rewardCoins: 60,
    opponents: ['sky', 'brandon'],
  },
  {
    stage: 1,
    id: 'rf_trial_2',
    title: 'Treino 2: Estratégia & Velocidade',
    speaker: 'Timmy',
    briefing:
      'Impressionante! Agora vamos testar sua leitura tática contra a minha artilharia de precisão e as lâminas duplas do Riven!',
    rewardCoins: 80,
    opponents: ['timmy', 'riven'],
  },
  {
    stage: 2,
    id: 'rf_trial_3',
    title: 'Treino Final: Os 4 Especialistas',
    speaker: 'Brandon',
    briefing:
      'Hora da simulação completa! Vença os quatro Especialistas juntos na arena para liberarmos nosso apoio total às Guardiãs e às Winx!',
    rewardCoins: 180,
    opponents: ['sky', 'brandon', 'timmy', 'riven'],
  },
] as const;

export const SKY_SKILLS: Skill[] = [
  {
    id: 'sky_lamina_eraklyon',
    name: 'Lâmina de Eraklyon',
    iconKey: 'sun',
    mpCost: 10,
    minRange: 1,
    maxRange: 2,
    power: 28,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 5,
    projectileId: 'moon_tiara',
    description: 'Nv. 5 · Golpe de espada energética de luz sagrada em um alvo.',
    quote: 'Pela honra de Eraklyon, Lâmina de Luz!',
  },
  {
    id: 'sky_juramento_radiante',
    name: 'Juramento Radiante',
    iconKey: 'shield',
    mpCost: 16,
    minRange: 0,
    maxRange: 2,
    power: 0,
    flatHeal: 36,
    type: 'heal',
    isSupreme: false,
    unlockLevel: 7,
    projectileId: 'healing_glow',
    description: 'Nv. 7 · Restaura +36 HP de um aliado e inspira coragem real.',
    quote: 'Enquanto eu estiver aqui, ninguém cai!',
  },
  {
    id: 'sky_corte_solar',
    name: 'Corte Solar',
    iconKey: 'sun',
    mpCost: 20,
    minRange: 1,
    maxRange: 3,
    aoeShape: 'line',
    aoeLength: 3,
    power: 32,
    type: 'aoe',
    isSupreme: false,
    unlockLevel: 10,
    projectileId: 'sun_beam',
    description: 'Nv. 10 · Onda luminosa perfurante em linha reta de 3 casas.',
    quote: 'Brilhe, espada — Corte Solar!',
  },
  {
    id: 'sky_julgamento_rei',
    name: 'Julgamento do Rei',
    iconKey: 'star',
    mpCost: 30,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'cross',
    power: 46,
    type: 'aoe',
    isSupreme: true,
    unlockLevel: 13,
    projectileId: 'sun_beam',
    description: 'Nv. 13 (SUPREMA) · Impacto de luz em cruz de 5 casas de alto dano.',
    quote: 'Luz real concentrada — Julgamento do Rei!',
  },
];

export const BRANDON_SKILLS: Skill[] = [
  {
    id: 'brandon_impacto_espada',
    name: 'Impacto de Espada',
    iconKey: 'slash',
    mpCost: 9,
    minRange: 1,
    maxRange: 2,
    power: 26,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 5,
    statusEffect: {
      id: 'armor_break',
      label: 'Defesa Quebrada',
      kind: 'debuff',
      chance: 0.9,
      turns: 2,
      target: 'target',
    },
    projectileId: 'spark_bolt',
    description: 'Nv. 5 · Golpe pesado com a espada verde que reduz a defesa do inimigo.',
    quote: 'Vamos abrir essa guarda — Impacto de Espada!',
  },
  {
    id: 'brandon_postura_aegis',
    name: 'Postura de Aegis',
    iconKey: 'shield',
    mpCost: 14,
    minRange: 0,
    maxRange: 0,
    power: 0,
    flatHeal: 22,
    type: 'heal',
    isSupreme: false,
    isSelfBuff: true,
    unlockLevel: 7,
    statusEffect: {
      id: 'crystal_armor',
      label: 'Escudo Aegis',
      kind: 'buff',
      chance: 1,
      turns: 2,
      target: 'self',
    },
    projectileId: 'healing_glow',
    description: 'Nv. 7 · Recupera +22 HP e reforça a guarda defensiva na linha de frente.',
    quote: 'Eu seguro a linha de frente — pode deixar comigo!',
  },
  {
    id: 'brandon_varredura_esmeralda',
    name: 'Varredura Esmeralda',
    iconKey: 'slash',
    mpCost: 18,
    minRange: 1,
    maxRange: 2,
    aoeShape: 'ring',
    power: 30,
    type: 'aoe',
    isSupreme: false,
    unlockLevel: 10,
    projectileId: 'spark_bolt',
    description: 'Nv. 10 · Giro amplo atingindo inimigos em anel ao redor do alvo.',
    quote: 'Todo mundo para trás — Varredura Esmeralda!',
  },
  {
    id: 'brandon_bastilha_fonte',
    name: 'Bastilha da Fonte Rubra',
    iconKey: 'shield',
    mpCost: 28,
    minRange: 1,
    maxRange: 3,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 44,
    type: 'aoe',
    isSupreme: true,
    unlockLevel: 13,
    projectileId: 'spark_bolt',
    description: 'Nv. 13 (SUPREMA) · Golpe sísmico 3×3 devastando inimigos próximos.',
    quote: 'Força total da Fonte Rubra — Bastilha!',
  },
];

export const TIMMY_SKILLS: Skill[] = [
  {
    id: 'timmy_tiro_plasma',
    name: 'Tiro de Plasma',
    iconKey: 'storm',
    mpCost: 10,
    minRange: 2,
    maxRange: 4,
    power: 25,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 5,
    projectileId: 'techno_beam',
    description: 'Nv. 5 · Disparo de precisão longo alcance da pistola energética.',
    quote: 'Alvo travado na mira — Tiro de Plasma!',
  },
  {
    id: 'timmy_scanner_tatico',
    name: 'Scanner Tático',
    iconKey: 'star',
    mpCost: 14,
    minRange: 1,
    maxRange: 4,
    power: 20,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 7,
    statusEffect: {
      id: 'fragile_resonance',
      label: 'Analisado',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'techno_beam',
    description: 'Nv. 7 · Analisa pontos fracos reduzindo DEF e RES do alvo por 2 turnos.',
    quote: 'Ponto fraco detectado! Atualizando telemetria.',
  },
  {
    id: 'timmy_pulso_pem',
    name: 'Pulso PEM',
    iconKey: 'storm',
    mpCost: 20,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'cross',
    power: 26,
    type: 'aoe',
    isSupreme: false,
    unlockLevel: 10,
    statusEffect: {
      id: 'magic_silence',
      label: 'Silenciado',
      kind: 'debuff',
      chance: 1,
      turns: 1,
      target: 'target',
    },
    projectileId: 'techno_beam',
    description: 'Nv. 10 · Pulso eletromagnético em cruz que bloqueia magias por 1 turno.',
    quote: 'Desativando sistemas inimigos — Pulso PEM!',
  },
  {
    id: 'timmy_artilharia_zenite',
    name: 'Artilharia de Zênite',
    iconKey: 'star',
    mpCost: 30,
    minRange: 2,
    maxRange: 5,
    aoeRadius: 1,
    aoeShape: 'square',
    power: 42,
    mpRestoreAllies: 12,
    type: 'aoe',
    isSupreme: true,
    unlockLevel: 13,
    projectileId: 'techno_beam',
    description: 'Nv. 13 (SUPREMA) · Bombardeio 3×3 que restaura +12 MP a todo o grupo.',
    quote: 'Coordenadas de Zênite confirmadas — fogo!',
  },
];

export const RIVEN_SKILLS: Skill[] = [
  {
    id: 'riven_laminas_violeta',
    name: 'Lâminas Violeta',
    iconKey: 'shadow',
    mpCost: 10,
    minRange: 1,
    maxRange: 2,
    power: 29,
    critBonusPct: 20,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 5,
    projectileId: 'void_orb',
    description: 'Nv. 5 · Ataque duplo veloz com alta chance de golpe crítico.',
    quote: 'Rápido demais para reagir — Lâminas Violeta!',
  },
  {
    id: 'riven_passo_sombrio',
    name: 'Passo Sombrio',
    iconKey: 'shadow',
    mpCost: 14,
    minRange: 1,
    maxRange: 3,
    power: 32,
    type: 'damage',
    isSupreme: false,
    unlockLevel: 7,
    statusEffect: {
      id: 'burn',
      label: 'Corte Profundo',
      kind: 'debuff',
      chance: 1,
      turns: 2,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: 'Nv. 7 · Investida certeira deixando dano contínuo por 2 turnos.',
    quote: 'Nem tente desviar — Passo Sombrio!',
  },
  {
    id: 'riven_corte_fantasma',
    name: 'Corte Fantasma',
    iconKey: 'flame',
    mpCost: 19,
    minRange: 1,
    maxRange: 3,
    aoeShape: 'cone',
    aoeLength: 3,
    power: 31,
    type: 'aoe',
    isSupreme: false,
    unlockLevel: 10,
    statusEffect: {
      id: 'seal_mag',
      label: 'Selamento Mágico',
      kind: 'debuff',
      chance: 0.9,
      turns: 2,
      target: 'target',
    },
    projectileId: 'void_orb',
    description: 'Nv. 10 · Cone frontal de lâminas: Selamento Mágico (bloqueia magias e −25% MAG, 2t).',
    quote: 'Saiam da minha frente — Corte Fantasma!',
  },
  {
    id: 'riven_tempestade_carmesim',
    name: 'Tempestade Carmesim',
    iconKey: 'flame',
    mpCost: 29,
    minRange: 1,
    maxRange: 4,
    aoeShape: 'line',
    aoeLength: 5,
    power: 48,
    critBonusPct: 30,
    type: 'aoe',
    isSupreme: true,
    unlockLevel: 13,
    projectileId: 'void_orb',
    description: 'Nv. 13 (SUPREMA) · Rasgo letal em linha de 5 casas com crítico elevado.',
    quote: 'Acabou — Tempestade Carmesim!',
  },
];

export function createSkyUnit(x = 1, y = 2): Unit {
  return {
    id: 'ally_sky',
    templateId: 'sky',
    name: 'Sky',
    title: 'Paladino · Espada de Luz',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    level: 5,
    xp: 0,
    hp: 108,
    maxHp: 108,
    mp: 74,
    maxMp: 74,
    atk: 26,
    mag: 20,
    def: 19,
    res: 15,
    mov: 4,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Líder dos Especialistas da Fonte Rubra e príncipe de Eraklyon. Empunha sua espada energética azul com bravura, protegendo as fadas e equilibrando ataque e cura.',
    skills: SKY_SKILLS.map((s) => ({ ...s })),
  };
}

export function createBrandonUnit(x = 1, y = 3): Unit {
  return {
    id: 'ally_brandon',
    templateId: 'brandon',
    name: 'Brandon',
    title: 'Tanque Espadachim',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    level: 5,
    xp: 0,
    hp: 124,
    maxHp: 124,
    mp: 66,
    maxMp: 66,
    atk: 25,
    mag: 14,
    def: 23,
    res: 17,
    mov: 4,
    spd: 12,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Escudeiro e melhor amigo de Sky. Carismático e resistente, domina a espada energética verde na linha de frente para segurar os golpes mais pesados.',
    skills: BRANDON_SKILLS.map((s) => ({ ...s })),
  };
}

export function createTimmyUnit(x = 0, y = 2): Unit {
  return {
    id: 'ally_timmy',
    templateId: 'timmy',
    name: 'Timmy',
    title: 'Atirador / Suporte Tech',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    level: 5,
    xp: 0,
    hp: 88,
    maxHp: 88,
    mp: 86,
    maxMp: 86,
    atk: 19,
    mag: 26,
    def: 14,
    res: 19,
    mov: 4,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Estrategista e gênio tecnológico dos Especialistas. Utiliza armas de plasma, scanners táticos e pulsos eletromagnéticos para dar vantagem absoluta à equipe.',
    skills: TIMMY_SKILLS.map((s) => ({ ...s })),
  };
}

export function createRivenUnit(x = 2, y = 4): Unit {
  return {
    id: 'ally_riven',
    templateId: 'riven',
    name: 'Riven',
    title: 'Assassino Ágil',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    level: 5,
    xp: 0,
    hp: 96,
    maxHp: 96,
    mp: 72,
    maxMp: 72,
    atk: 29,
    mag: 16,
    def: 15,
    res: 13,
    mov: 5,
    spd: 18,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Duelista reservado e implacável que empunha duas lâminas energéticas violeta. Sua velocidade letal o torna ideal para eliminar magos inimigos com golpes críticos.',
    skills: RIVEN_SKILLS.map((s) => ({ ...s })),
  };
}

export function createSpecialistUnitById(id: SpecialistId, x = 0, y = 0): Unit {
  switch (id) {
    case 'sky':
      return createSkyUnit(x, y);
    case 'brandon':
      return createBrandonUnit(x, y);
    case 'timmy':
      return createTimmyUnit(x, y);
    case 'riven':
      return createRivenUnit(x, y);
  }
}

export function createFaragondaUnit(): Unit {
  return {
    id: 'npc_faragonda',
    templateId: 'faragonda',
    name: 'Diretora Faragonda',
    title: 'Diretora do Colégio de Alfea',
    series: 'Winx',
    faction: 'ally',
    x: 0,
    y: 0,
    renderX: 0,
    renderY: 0,
    hp: 120,
    maxHp: 120,
    mp: 120,
    maxMp: 120,
    atk: 12,
    mag: 36,
    def: 18,
    res: 28,
    mov: 3,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'down',
    hitFlashTimer: 0,
    lore: 'A sábia e acolhedora diretora do Colégio de Alfea. Guia as fadas e as Guardiãs Lunares na missão dos 3 Selos das Trevas e restaura gratuitamente a energia do grupo.',
    skills: [],
  };
}

export function createGriseldaUnit(): Unit {
  return {
    id: 'npc_griselda',
    templateId: 'griselda',
    name: 'Inspetora Griselda',
    title: 'Inspetora-Chefe de Alfea',
    series: 'Winx',
    faction: 'ally',
    x: 0,
    y: 0,
    renderX: 0,
    renderY: 0,
    hp: 100,
    maxHp: 100,
    mp: 80,
    maxMp: 80,
    atk: 14,
    mag: 24,
    def: 20,
    res: 22,
    mov: 3,
    spd: 13,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'down',
    hitFlashTimer: 0,
    lore: 'Rigorosa, disciplinada e profundamente protetora de suas alunas. Supervisiona a ordem nos portões de Alfea e garante que cada equipe esteja pronta antes de partir.',
    skills: [],
  };
}

/** Catálogo oficial da Loja de Itens Mágicos da Praça Central de Magix */
export interface MagixShopItem extends ShopItemDefinition {
  purifies?: boolean;
}

export const MAGIX_SHOP_CATALOG: readonly MagixShopItem[] = [
  {
    id: 'pocao_vida',
    name: 'Poção de Vida',
    price: 35,
    healHp: 50,
    healMp: 0,
    iconKey: 'melonpan',
    description: 'Restaura +50 HP de uma aliada.',
  },
  {
    id: 'eter_magix',
    name: 'Éter de Magix',
    price: 45,
    healHp: 0,
    healMp: 30,
    iconKey: 'chocolate',
    description: 'Restaura +30 MP de uma aliada.',
  },
  {
    id: 'elixir_completo',
    name: 'Elixir Completo',
    price: 90,
    healHp: 120,
    healMp: 80,
    purifies: true,
    iconKey: 'cereais',
    description: 'Restaura +120 HP e +80 MP (cura total e purifica debuffs).',
  },
  {
    id: 'amuleto_purificador',
    name: 'Amuleto Purificador',
    price: 60,
    healHp: 25,
    healMp: 0,
    purifies: true,
    iconKey: 'cereais',
    description: 'Purifica todos os status negativos e restaura +25 HP.',
  },
] as const;

export function buyMagixShopItem(
  coins: number,
  inventory: InventoryItem[],
  itemId: string
): { ok: boolean; coins: number; inventory: InventoryItem[]; item?: MagixShopItem } {
  const def = MAGIX_SHOP_CATALOG.find((s) => s.id === itemId);
  if (!def || coins < def.price) {
    return { ok: false, coins, inventory };
  }
  return {
    ok: true,
    coins: coins - def.price,
    inventory: addItemToInventory(inventory, {
      id: def.id,
      name: def.name,
      healHp: def.healHp,
      healMp: def.healMp,
      purifies: def.purifies,
      price: def.price,
      iconKey: def.iconKey,
      description: def.description,
    }),
    item: def,
  };
}

export function createRedFountainArenaUnits(
  mission: RedFountainMissionDef,
  allyUnitsOverride: Unit[]
): Unit[] {
  const allies = allyUnitsOverride.map((u, idx) => ({
    ...u,
    x: idx % 2 === 0 ? 1 : 2,
    y: Math.min(5, idx + (allyUnitsOverride.length <= 4 ? 1 : 0)),
    renderX: idx % 2 === 0 ? 1 : 2,
    renderY: Math.min(5, idx + (allyUnitsOverride.length <= 4 ? 1 : 0)),
    direction: 'right' as const,
    hasMoved: false,
    hasActed: false,
  }));

  const spawnCoords = [
    { x: 7, y: 1 },
    { x: 6, y: 3 },
    { x: 8, y: 2 },
    { x: 7, y: 4 },
  ];
  const scaleHp = mission.stage === 2 ? 0.92 : mission.stage === 1 ? 0.85 : 0.8;
  const enemies: Unit[] = mission.opponents.map((specId, idx) => {
    const pos = spawnCoords[idx % spawnCoords.length];
    const base = createSpecialistUnitById(specId, pos.x, pos.y);
    const scaledHp = Math.round(base.maxHp * scaleHp);
    return {
      ...base,
      id: `rf_opp_${specId}`,
      faction: 'enemy',
      direction: 'left',
      hp: scaledHp,
      maxHp: scaledHp,
      atk: Math.max(15, Math.round(base.atk * 0.72)),
      mag: Math.max(14, Math.round(base.mag * 0.72)),
      isBoss: mission.stage === 2 && specId === 'sky',
    };
  });

  return [...allies, ...enemies];
}
