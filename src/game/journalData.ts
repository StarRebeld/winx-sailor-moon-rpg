import type { ExplorationRenderState, StatusEffectId } from './types';
import { getClassroomRoomSnacks } from './house25d';

export type JournalTabId = 'missions' | 'characters' | 'guide';

export interface JournalMissionItem {
  id: string;
  title: string;
  hint: string;
  chapterLabel: string;
  done: boolean;
  progressText?: string;
}

export interface JournalCharacterEntry {
  id: string;
  templateId: string;
  name: string;
  role: string;
  faction: 'ally' | 'enemy' | 'support';
  element: string;
  strengths: string;
  /** Strictly faithful to Season 1 — NO future spoilers and NO mention of Queen Beryl. */
  bio: string;
  unlockHint: string;
  silhouetteLabel: string;
}

export interface JournalStatusGuideEntry {
  id: StatusEffectId | 'cleanse';
  name: string;
  kind: 'buff' | 'debuff' | 'action';
  accentColor: string;
  durationLabel: string;
  effect: string;
}

export interface JournalCampaignProgressInput {
  mode: 'prologue_battle' | 'exploration' | 'tactical_battle';
  scene?: ExplorationRenderState['scene'];
  scene2CMode?: boolean;
  bunnyOutfit?: ExplorationRenderState['bunnyOutfit'];
  toastPickedUp?: boolean;
  talkedToMom?: boolean;
  cutsceneDone2A?: boolean;
  classroomTalkedIds?: string[];
  classroomBellRung?: boolean;
  collectedClassroomSnacks?: string[];
  zenithInspectedIds?: string[];
  courtyardBentoDone?: boolean;
  darkPortalActive?: boolean;
  postRooftopActive?: boolean;
  crownMamoruMet?: boolean;
  crownSecretDoorOpen?: boolean;
  baseScanned?: boolean;
  /** Optional list of template IDs currently present in battle (unlocks them in the codex). */
  battleTemplateIds?: string[];
}

export const JOURNAL_CHARACTERS: JournalCharacterEntry[] = [
  {
    id: 'galaxia',
    templateId: 'galaxia',
    name: 'Galática',
    role: 'Guardiã do Salão Dourado',
    faction: 'ally',
    element: 'Constelação · Estelar',
    strengths: 'Área 3x3 cósmica, controle de velocidade e barreira dourada em aliadas próximas.',
    bio: 'Soberana do Salão Dourado que protege a Esfera Galáxia contra invasões dimensionais. Segura o portal principal com firmeza e orienta a travessia das novas guardiãs entre os mundos.',
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Guardiã Dourada',
  },
  {
    id: 'sailor_moon',
    templateId: 'sailor_moon',
    name: 'Sailor Moon (Bunny)',
    role: 'Guardiã da Lua · Protagonista',
    faction: 'ally',
    element: 'Luz Lunar · Suporte',
    strengths: 'Cura Lunar restauradora, ataques de luz à distância e suprema prismática em área 3x3.',
    bio: 'Estudante alegre, um pouco atrapalhada e sempre atrasada para as aulas na Escola Juuban. Ao despertar seu poder com o broche mágico entregue por Luna, assume a coragem para proteger quem ama.',
    unlockHint: 'Disponível desde o Capítulo 1',
    silhouetteLabel: 'Guardiã da Lua',
  },
  {
    id: 'stella',
    templateId: 'stella_winx',
    name: 'Stella',
    role: 'Fada do Sol Reluzente',
    faction: 'ally',
    element: 'Sol · Fogo Dourado',
    strengths: 'Alto dano mágico radiante, rajadas solares diretas e ataques contínuos de grande alcance.',
    bio: 'Princesa carismática de Solaria e companheira fiel de Bunny na Rua das Cerejeiras e na Escola Juuban. Mistura humor espontâneo e confiança absoluta no brilho mágico do seu Cetro Solar.',
    unlockHint: 'Encontrada no Capítulo 1 · Rua das Cerejeiras',
    silhouetteLabel: 'Fada Solar',
  },
  {
    id: 'luna',
    templateId: 'luna',
    name: 'Luna',
    role: 'Guia Celestial',
    faction: 'support',
    element: 'Sabedoria · Orientação',
    strengths: 'Conselhos táticos, alertas de missão e orientação direta durante a exploração.',
    bio: 'Uma gatinha misteriosa com uma meia-lua dourada na testa que acompanha Bunny desde o despertar de seus poderes. Paciente na medida certa, nunca deixa a parceira esquecer a hora da escola.',
    unlockHint: 'Encontrada no Capítulo 1 · Casa Tsukino',
    silhouetteLabel: 'Gata Conselheira',
  },
  {
    id: 'darcy',
    templateId: 'darcy',
    name: 'Darcy',
    role: 'Bruxa das Sombras · Trix',
    faction: 'enemy',
    element: 'Trevas · Ilusão',
    strengths: 'Hipnose que reduz acerto e MAG, além de espelhos sombrios que aumentam evasão.',
    bio: 'A mais astuta do trio Trix. Prefere confundir a mente das adversárias com espelhos ilusórios e olhares hipnóticos antes de atacar com estilhaços concentrados de escuridão.',
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Bruxa das Ilusões',
  },
  {
    id: 'icy',
    templateId: 'icy',
    name: 'Icy',
    role: 'Bruxa do Gelo · Trix',
    faction: 'enemy',
    element: 'Gelo · Cristal',
    strengths: 'Congelamento que bloqueia ações por 1 turno e armadura de cristal resistente.',
    bio: 'Líder fria e determinada das Trix. Controla lanças afiadas de gelo e ergue prisões glaciais impiedosas para imobilizar qualquer heroína que cruze o seu caminho.',
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Bruxa do Gelo',
  },
  {
    id: 'stormy',
    templateId: 'stormy',
    name: 'Stormy',
    role: 'Bruxa das Tempestades · Trix',
    faction: 'enemy',
    element: 'Raio · Vento',
    strengths: 'Paralisia elétrica, empurrão de ciclone e Carga de Tempestade que acelera turnos.',
    bio: 'Impulsiva e barulhenta, é a força mais explosiva das Trix. Descarrega relâmpagos velozes e ventos violentos capazes de lançar oponentes para longe e acelerar o próprio ritmo em combate.',
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Bruxa dos Raios',
  },
  {
    id: 'tecna',
    templateId: 'tecna_winx',
    name: 'Tecna',
    role: 'Fada da Tecnologia',
    faction: 'ally',
    element: 'Dados · Eletricidade',
    strengths: 'Firewall protetor em área, sobrecarga elétrica e ataques que ignoram parte da RES.',
    bio: 'Estrategista brilhante vinda de Zênite que analisa anomalias dimensionais com precisão absoluta. Transforma lógica, sensores e circuitos de luz em escudos e descargas precisas.',
    unlockHint: 'Encontrada no Capítulo 2 · Zênite',
    silhouetteLabel: 'Fada de Zênite',
  },
  {
    id: 'sailor_mercury',
    templateId: 'sailor_mercury',
    name: 'Sailor Mercury (Ami)',
    role: 'Guardiã da Água e do Saber',
    faction: 'ally',
    element: 'Água · Névoa',
    strengths: 'Alto poder mágico, barreira curativa precisa e ilusão aquática que empurra alvos.',
    bio: 'Colega tranquila e super dedicada da Escola Juuban. Usa sua inteligência analítica e o poder das águas para proteger a equipe, dissipar armadilhas e abrir vantagens estratégicas.',
    unlockHint: 'Encontrada no Capítulo 2 · Zênite / Escola Juuban',
    silhouetteLabel: 'Guardiã das Águas',
  },
  {
    id: 'sailor_jupiter',
    templateId: 'sailor_jupiter',
    name: 'Sailor Júpiter (Makoto)',
    role: 'Guardiã do Trovão e da Coragem',
    faction: 'ally',
    element: 'Trovão · Força',
    strengths: 'Golpes físicos pesados, resistência elevada e descargas elétricas de impacto.',
    bio: 'Recém-chegada à Escola Juuban, combina coração gentil e talento na cozinha com uma força impressionante para defender as amigas sem hesitar diante de qualquer perigo.',
    unlockHint: 'Encontrada no Capítulo 3 · Escola Juuban',
    silhouetteLabel: 'Guardiã do Trovão',
  },
  {
    id: 'mamoru',
    templateId: 'mamoru_civil',
    name: 'Mamoru Chiba',
    role: 'Atendente do Salão Crown',
    faction: 'support',
    element: 'Mistério · Apoio',
    strengths: 'Observação afiada e presença calma nos bastidores do centro comercial.',
    bio: 'Estudante universitário reservado e gentil que ajuda no balcão dourado do Salão de Jogos Crown. Adora provocar Bunny sobre as notas da escola, mas guarda um olhar misterioso.',
    unlockHint: 'Encontrado no Capítulo 3 · Salão Crown',
    silhouetteLabel: 'Jovem Misterioso',
  },
];

export const JOURNAL_STATUS_GUIDE: JournalStatusGuideEntry[] = [
  {
    id: 'blind',
    name: 'Cegueira',
    kind: 'debuff',
    accentColor: '#94A3B8',
    durationLabel: '2 turnos',
    effect: 'Reduz em 30% a chance de acerto nos ataques e magias da unidade afetada.',
  },
  {
    id: 'hypnosis',
    name: 'Hipnose',
    kind: 'debuff',
    accentColor: '#C084FC',
    durationLabel: '2 turnos',
    effect: 'Aplica −30% de acerto e −25% de MAG por ilusão sombria (Olhar Hipnótico).',
  },
  {
    id: 'freeze',
    name: 'Congelamento',
    kind: 'debuff',
    accentColor: '#38BDF8',
    durationLabel: '1 turno',
    effect: 'Imobiliza a unidade em cristais de gelo, bloqueando sua ação no próximo turno.',
  },
  {
    id: 'paralyzed',
    name: 'Paralisia',
    kind: 'debuff',
    accentColor: '#FACC15',
    durationLabel: '1 turno',
    effect: 'Descarga elétrica que impede a unidade de agir durante 1 turno.',
  },
  {
    id: 'cosmic_slow',
    name: 'Lentidão Cósmica',
    kind: 'debuff',
    accentColor: '#818CF8',
    durationLabel: '2 turnos',
    effect: 'Reduz MOV em −1 e SPD em −4, atrasando a unidade na Timeline de turnos.',
  },
  {
    id: 'mirror_evasion',
    name: 'Espelhos Ilusórios',
    kind: 'buff',
    accentColor: '#D8B4FE',
    durationLabel: '2 turnos',
    effect: 'Concede +25% de Evasão (chance de exibir EVADIU!) e +6 RES.',
  },
  {
    id: 'crystal_armor',
    name: 'Armadura de Cristal',
    kind: 'buff',
    accentColor: '#7DD3FC',
    durationLabel: '2 turnos',
    effect: 'Cria Barreira de Gelo (+20 HP de escudo) e concede +5 DEF e +5 RES.',
  },
  {
    id: 'storm_charge',
    name: 'Carga de Tempestade',
    kind: 'buff',
    accentColor: '#FDE047',
    durationLabel: '2 turnos',
    effect: 'Aumenta SPD em +4 e MAG em +25%, adiantando turnos na Timeline.',
  },
  {
    id: 'cleanse',
    name: 'Purificação',
    kind: 'action',
    accentColor: '#34D399',
    durationLabel: 'Imediato',
    effect: 'Magias de cura lunar e purificação removem efeitos negativos e restauram imobilizações.',
  },
];

export const JOURNAL_TACTICAL_RULES = [
  {
    title: 'Regeneração de MP',
    detail: 'Toda unidade jogável recupera +10 MP automaticamente ao iniciar o seu turno.',
  },
  {
    title: 'Curva de Magias & Suprema',
    detail: 'Habilidades básicas custam 15 / 20 / 25 MP. A Suprema custa 35 MP, exibe Cut-In HD e atinge área 3×3.',
  },
  {
    title: 'Alcance & Posicionamento',
    detail: 'Suportes e escudos das Trix operam em alcance 0–2. Usar o terreno e a Timeline evita golpes em área.',
  },
  {
    title: 'Inspeção & Timeline',
    detail: 'Toque em qualquer retrato da Timeline ou use a Lupa Inspecionar para ver atributos atuais e turnos exatos dos status.',
  },
];

/** Computes the chapter stage tier from campaign state so codex & missions work seamlessly on legacy saves. */
export function getCampaignStageOrder(input: JournalCampaignProgressInput): number {
  if (input.mode === 'prologue_battle') return 0;
  const s = input.scene;
  if (s === '1a_quarto' || s === '1b_terreo') return 1;
  if (s === '2a_tokyo' && !input.scene2CMode) return 2;
  if ((s === '2a_tokyo' && input.scene2CMode) || s === '2d_praca' || s === '2e_escola') return 3;
  if (s === '4a_zenite' || s === '4b_zenite') return 4;
  if (
    s === '3a_sala' ||
    s === '3b_hall' ||
    s === '3b_corredor_1f' ||
    s === '3b_corredor_2f' ||
    s === '3c_patio' ||
    s === '3d_telhado'
  ) {
    return input.postRooftopActive ? 6 : 5;
  }
  if (s === '5a_centro') return 6;
  if (s === '5b_crown') return 7;
  if (s === '5c_base') return 8;
  // Tactical battles after prologue unlock based on participating template IDs
  return 3;
}

export function getUnlockedCharacterIds(input: JournalCampaignProgressInput): Set<string> {
  const stage = getCampaignStageOrder(input);
  const unlocked = new Set<string>(['galaxia', 'darcy', 'icy', 'stormy']);

  // Sailor Moon, Luna & Stella unlock starting Chapter 1
  if (stage >= 1) {
    unlocked.add('sailor_moon');
    unlocked.add('luna');
  }
  if (stage >= 2) {
    unlocked.add('stella');
  }
  // Chapter 2 (Zênite) unlocks Tecna & Sailor Mercury
  if (stage >= 4) {
    unlocked.add('tecna');
    unlocked.add('sailor_mercury');
  }
  // Chapter 3 (Escola Juuban) unlocks Sailor Júpiter
  if (stage >= 5) {
    unlocked.add('sailor_jupiter');
  }
  // Chapter 3 Part 2 (Salão Crown / Base Secreta) unlocks Mamoru
  if (stage >= 7 || input.crownMamoruMet) {
    unlocked.add('mamoru');
  }

  // Always unlock any unit currently seen in an active tactical battle
  const battleIds = input.battleTemplateIds ?? [];
  for (const tid of battleIds) {
    if (tid === 'galaxia') unlocked.add('galaxia');
    if (tid === 'sailor_moon' || tid === 'bunny_civil' || tid === 'bunny_pajama') {
      unlocked.add('sailor_moon');
    }
    if (tid === 'stella_winx' || tid === 'stella_civil' || tid === 'stella_uniform') {
      unlocked.add('stella');
    }
    if (tid === 'sailor_mercury' || tid === 'ami_civil') unlocked.add('sailor_mercury');
    if (tid === 'tecna_winx' || tid === 'tecna_civil') unlocked.add('tecna');
    if (tid === 'sailor_jupiter' || tid === 'makoto_civil') unlocked.add('sailor_jupiter');
    if (tid === 'darcy') unlocked.add('darcy');
    if (tid === 'icy') unlocked.add('icy');
    if (tid === 'stormy') unlocked.add('stormy');
    if (tid === 'luna' || tid === 'luna_clean') unlocked.add('luna');
    if (tid === 'mamoru_civil') unlocked.add('mamoru');
  }

  return unlocked;
}

export function computeJournalMissions(input: JournalCampaignProgressInput): {
  primary: JournalMissionItem;
  secondary: JournalMissionItem[];
} {
  const s = input.scene;
  const collected = new Set(input.collectedClassroomSnacks ?? []);
  const allSchoolRooms = ['3a_principal', '1f_left', '1f_right', '2f_left', '2f_right'] as const;
  let totalSnacks = 0;
  let foundSnacks = 0;
  for (const roomId of allSchoolRooms) {
    const snacks = getClassroomRoomSnacks(roomId);
    totalSnacks += snacks.length;
    foundSnacks += snacks.filter((item) => collected.has(item.key)).length;
  }

  let primary: JournalMissionItem;

  if (input.mode === 'prologue_battle') {
    primary = {
      id: 'prologue_golden_hall',
      title: 'Defender o Salão Dourado',
      hint: 'Use os poderes de Galática para conter Darcy, Icy e Stormy diante da Esfera Galáxia.',
      chapterLabel: 'Prólogo · Salão Dourado',
      done: false,
    };
  } else if (s === '1a_quarto') {
    primary = {
      id: 'ch1_bedroom',
      title: 'Preparar-se para a Escola',
      hint:
        input.bunnyOutfit === 'uniform'
          ? 'Desça pela escada no canto inferior para encontrar sua mãe e Luna no térreo.'
          : 'Vá até o guarda-roupa para vestir o uniforme antes de descer as escadas.',
      chapterLabel: 'Capítulo 1 · Casa da Bunny',
      done: false,
    };
  } else if (s === '1b_terreo') {
    primary = {
      id: 'ch1_downstairs',
      title: 'Sair para a Rua das Cerejeiras',
      hint: 'Pegue a torrada na mesa, fale com a mamãe e saia pela porta da frente à direita.',
      chapterLabel: 'Capítulo 1 · Casa Tsukino',
      done: Boolean(input.toastPickedUp && input.talkedToMom),
    };
  } else if (s === '2a_tokyo' && !input.scene2CMode) {
    primary = {
      id: 'ch1_street_2a',
      title: 'Acompanhar Stella na Rua das Cerejeiras',
      hint: 'Siga pela rua para o norte em direção à ponte e enfrente a emboscada.',
      chapterLabel: 'Capítulo 1 · Rua das Cerejeiras',
      done: Boolean(input.cutsceneDone2A),
    };
  } else if (s === '2a_tokyo' && input.scene2CMode) {
    primary = {
      id: 'ch1_street_2c',
      title: 'Rumo ao Portão da Escola Juuban',
      hint: 'Atravesse a ponte ao norte/esquerda para chegar à escola. A saída da direita leva à Praça Comercial para treino.',
      chapterLabel: 'Capítulo 1 · Rua das Cerejeiras',
      done: false,
    };
  } else if (s === '2d_praca') {
    primary = {
      id: 'ch1_plaza_farm',
      title: 'Treinar na Praça Comercial',
      hint: 'Encoste nos monstros que patrulham o centro para ganhar XP e Moedas. Volte pela borda esquerda.',
      chapterLabel: 'Capítulo 1 · Praça Comercial',
      done: false,
    };
  } else if (s === '2e_escola') {
    primary = {
      id: 'ch1_school_gate',
      title: 'Entrar na Escola Juuban',
      hint: 'Caminhe até o portão principal ao norte junto às estudantes.',
      chapterLabel: 'Capítulo 1 · Portão da Escola Juuban',
      done: false,
    };
  } else if (s === '4a_zenite' || s === '4b_zenite') {
    const inspected = new Set(input.zenithInspectedIds ?? []);
    const allDone = inspected.has('turret') && inspected.has('tecna') && inspected.has('portal');
    primary = {
      id: 'ch2_zenith',
      title: 'Investigar a Fenda em Zênite',
      hint:
        s === '4a_zenite'
          ? 'Avance pelo corredor tecnológico até encontrar Tecna e a anomalia.'
          : 'Escaneie a Torreta de Energia, fale com Tecna e examine a Fenda Dimensional.',
      chapterLabel: 'Capítulo 2 · Zênite',
      done: allDone,
    };
  } else if (s === '3a_sala') {
    const talked = input.classroomTalkedIds ?? [];
    primary = {
      id: 'ch3_classroom',
      title: input.classroomBellRung
        ? 'Encerrar a aula com a Prof. Haruna'
        : 'Conversar com a turma na Sala 3A',
      hint: input.classroomBellRung
        ? 'O sinal tocou! Fale com a Professora Haruna para liberar o intervalo.'
        : talked.includes('haruna')
        ? 'Converse com Naru, Umino e Stella e confira a saída pela porta deslizante.'
        : 'Fale com a Professora Haruna na frente da sala e depois converse com seus colegas.',
      chapterLabel: 'Capítulo 3 · Sala da Escola Juuban',
      done: Boolean(input.classroomBellRung),
    };
  } else if (
    s === '3b_hall' ||
    s === '3b_corredor_1f' ||
    s === '3b_corredor_2f' ||
    s === '3c_patio' ||
    s === '3d_telhado'
  ) {
    primary = {
      id: 'ch3_school_rooftop',
      title: input.postRooftopActive
        ? 'Seguir para o Centro Comercial'
        : input.darkPortalActive
        ? 'Enfrentar a Fenda no Telhado'
        : 'Explorar o Pátio e o Telhado',
      hint: input.postRooftopActive
        ? 'Desça até o Hall Térreo e saia pelo sul em direção ao Centro Comercial e ao Salão Crown.'
        : 'Suba as escadas até o Telhado para investigar o portal sombrio ou descanse no Pátio.',
      chapterLabel: 'Capítulo 3 · Escola Juuban & Telhado',
      done: false,
    };
  } else if (s === '5a_centro') {
    primary = {
      id: 'ch3_mall',
      title: 'Encontrar o Salão de Jogos Crown',
      hint: 'Siga pela calçada do Centro Comercial até a entrada iluminada do Salão Crown ao norte.',
      chapterLabel: 'Capítulo 3 · Centro Comercial',
      done: false,
    };
  } else if (s === '5b_crown') {
    primary = {
      id: 'ch3_crown',
      title: input.crownSecretDoorOpen
        ? 'Descer para a Base Secreta'
        : 'Ativar a passagem no Fliperama Sailor V',
      hint: input.crownSecretDoorOpen
        ? 'Entre pela porta metálica aberta ao fundo do salão.'
        : 'Passe pelo balcão dourado (Mamoru) e interaja com o fliperama da Sailor V ao fundo.',
      chapterLabel: 'Capítulo 3 · Salão de Jogos Crown',
      done: Boolean(input.crownSecretDoorOpen),
    };
  } else if (s === '5c_base') {
    primary = {
      id: 'ch3_base',
      title: 'Analisar os dados na Base Secreta',
      hint: 'Caminhe até os computadores centrais e acompanhe a varredura com Tecna e Ami.',
      chapterLabel: 'Capítulo 3 · Base Secreta',
      done: Boolean(input.baseScanned),
    };
  } else {
    primary = {
      id: 'tactical_battle',
      title: 'Vencer o Confronto Tático',
      hint: 'Observe a Timeline no topo e use a Lupa Inspecionar para planejar fraquezas e status.',
      chapterLabel: 'Combate Tático',
      done: false,
    };
  }

  const secondary: JournalMissionItem[] = [
    {
      id: 'side_snacks',
      title: 'Lanchinhos da Escola Juuban',
      hint: 'Vasculhe as carteiras nas salas do 1º e 2º andar para coletar itens extras de cura.',
      chapterLabel: 'Escola Juuban',
      done: totalSnacks > 0 && foundSnacks >= totalSnacks,
      progressText: `${foundSnacks}/${totalSnacks}`,
    },
    {
      id: 'side_sailor_v',
      title: 'Fliperama da Sailor V',
      hint: 'Visite o fliperama no fundo do Salão de Jogos Crown para revelar a passagem secreta.',
      chapterLabel: 'Salão Crown',
      done: Boolean(input.crownSecretDoorOpen),
    },
    {
      id: 'side_plaza_farm',
      title: 'Treino na Praça Comercial',
      hint: 'Acessível pela saída da direita na Rua das Cerejeiras (Cena 2C) para farmar XP e Moedas.',
      chapterLabel: 'Rua das Cerejeiras',
      done: false,
    },
  ];

  return { primary, secondary };
}
