import type { ExplorationRenderState, StatusEffectId } from './types';
import { getClassroomRoomSnacks } from './house25d';

export type JournalTabId = 'missions' | 'characters' | 'bestiary' | 'guide' | 'achievements';

export type BestiaryCategory = 'all' | 'monster' | 'boss';

export interface JournalBestiarySkill {
  name: string;
  mpCost: number;
  range: string;
  summary: string;
  isSupreme?: boolean;
}

export interface JournalBestiaryEntry {
  id: string;
  templateId: string;
  name: string;
  title: string;
  tier: 'monster' | 'boss';
  factionLabel: string;
  element: string;
  habitat: string;
  threatLevel: 1 | 2 | 3 | 4 | 5;
  rewards: {
    xp: number;
    coins: number;
  };
  stats: {
    hp: number;
    mp: number;
    atk: number;
    mag: number;
    def: number;
    res: number;
    mov: number;
    spd: number;
  };
  weakness: string;
  strategy: string;
  lore: string;
  skills: JournalBestiarySkill[];
  unlockHint: string;
  silhouetteLabel: string;
}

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
  scene?: ExplorationRenderState['scene'] | '4_2_base_secreta';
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
  ch4Scene1Completed?: boolean;
  ch4Scene2Completed?: boolean;
  sailorVenusAwakened?: boolean;
  hikawaCompleted?: boolean;
  overworldUnlocked?: boolean;
  specialistsUnlocked?: boolean;
  chapter5Completed?: boolean;
  chapter6Completed?: boolean;
  chapter7Completed?: boolean;
  ch8Stage?: number;
  chapter8Completed?: boolean;
  tuxedoUnlocked?: boolean;
  mirtaUnlocked?: boolean;
  faragondaKeyCollected?: boolean;
  lightKeysCount?: number;
  defeatedBossIds?: string[];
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
  {
    id: 'sailor_v',
    templateId: 'sailor_v',
    name: 'Sailor V',
    role: 'A Guardiã do Amor',
    faction: 'ally',
    element: 'Luz · Estrelas',
    strengths: 'Crescent Beam em linha, Espelho Crescente com Cegueira e Venus Love-Me Chain que imobiliza inimigos.',
    bio: 'Heroína mascarada carismática e ágil que protege as noites de Tóquio antes mesmo da união completa das outras Sailors. Combina golpes acrobáticos com feixes dourados de luz.',
    unlockHint: 'Encontrada no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Guardiã Mascarada',
  },
  {
    id: 'sailor_venus',
    templateId: 'sailor_venus',
    name: 'Sailor Vênus',
    role: 'Guardiã do Amor e da Beleza',
    faction: 'ally',
    element: 'Luz · Estrelas',
    strengths: 'Crescent Beam em linha, V-Star Shower, Espelho Crescente e Venus Love-Me Chain (Suprema).',
    bio: 'Identidade verdadeira de Minako Aino. Após guardar a máscara vermelha na Sala Secreta do Crown Arcade, assume seu posto oficial como Sailor Vênus com a tiara dourada na testa.',
    unlockHint: 'Despertada no Capítulo 4 — Cena 2 · Sala Secreta',
    silhouetteLabel: 'Guardiã de Vênus',
  },
  {
    id: 'artemis',
    templateId: 'artemis',
    name: 'Artemis',
    role: 'Gato Guardião de Vênus',
    faction: 'support',
    element: 'Conselho · Sabedoria',
    strengths: 'Rastreamento de fendas dimensionais e orientação tática para Sailor V e as fadas de Magix.',
    bio: 'Gato branco falante marcado por uma lua crescente dourada na testa. Parceiro inseparável de Sailor V, monitora anomalias sombrias sobre a Torre de Tóquio e ajuda as recém-chegadas.',
    unlockHint: 'Encontrado no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Gato Branco Guardião',
  },
  {
    id: 'bloom_winx',
    templateId: 'bloom_winx',
    name: 'Bloom',
    role: 'Fada da Chama do Dragão',
    faction: 'ally',
    element: 'Fogo · Dragão',
    strengths: 'Esfera de Fogo, Escudo de Fogo (+DEF/+RES) e Fúria do Dragão devastadora em área 3×3.',
    bio: 'Jovem corajosa de coração ardente recém-chegada de Magix com suas amigas fadas. Em forma Magic Winx, canaliza a Chama do Dragão para enfrentar as sombras ao lado de Sailor V.',
    unlockHint: 'Encontrada no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Fada do Fogo',
  },
  {
    id: 'flora_winx',
    templateId: 'flora_winx',
    name: 'Flora',
    role: 'Fada da Natureza',
    faction: 'ally',
    element: 'Natureza · Pétalas',
    strengths: 'Hera Aprisionadora que enraíza inimigos, Brisa de Pétalas com cura + regeneração e Véu de Pólen.',
    bio: 'Gentil e sábia fada da Natureza vinda de Magix. Usa vinhas vivas para conter monstros ferozes e pétalas curativas para manter toda a equipe de pé durante o combate.',
    unlockHint: 'Encontrada no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Fada das Flores',
  },
  {
    id: 'tuxedo_mask',
    templateId: 'tuxedo_mask',
    name: 'Tuxedo Mask',
    role: 'Cavalheiro Duelista · Aliado Convidado (Cap. 5)',
    faction: 'support',
    element: 'Luar · Rosas Carmesins',
    strengths: 'Rosa Carmesim (interrompe buffs/crítico alto), Golpe da Bengala (empurra + -20% DEF) e Tuxedo La Smoking Bomber (Cruz +).',
    bio: 'Misterioso cavaleiro de cartola e capa vermelha que protege Stella e enfrenta Nephrite como Aliado Convidado no Capítulo 5. Previsto como unidade jogável nos Capítulos 7–8.',
    unlockHint: 'Encontrado no Capítulo 4 · Telhado Noturno / Capítulo 5 · Alfea',
    silhouetteLabel: 'Cavaleiro Mascarado',
  },
  {
    id: 'mayumi_osaka',
    templateId: 'mayumi_osaka',
    name: 'Mayumi Osaka',
    role: 'Mãe da Naru',
    faction: 'support',
    element: 'Coração Inocente',
    strengths: 'Bondade e coragem serena; alvo inocente da Semente do Mal antes de ser salva.',
    bio: 'Mãe carinhosa da Naru, melhor amiga da Bunny em Tóquio. Atraiu uma Semente do Mal no telhado noturno e foi brevemente transformada na Youma Morga até ser libertada pela rosa vermelha de Tuxedo Mask.',
    unlockHint: 'Encontrada no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Civil de Tóquio',
  },
  {
    id: 'sailor_mars',
    templateId: 'sailor_mars',
    name: 'Sailor Mars (Rei)',
    role: 'Guardiã do Fogo e da Paixão',
    faction: 'ally',
    element: 'Fogo · Amuleto Ofuda',
    strengths: 'Akuryo Taisan, Mandalas Ardentes em cruz, Serpente de Fogo e Chama Sagrada do Templo (3×3).',
    bio: 'Sacerdotisa do Templo Hikawa que sentiu a energia sombria queimar seus amuletos ofuda. Ao receber a caneta vermelha de Marte das mãos de Luna, desperta como Sailor Mars para proteger o templo.',
    unlockHint: 'Despertada no Capítulo 4 · Templo Hikawa',
    silhouetteLabel: 'Guardiã de Marte',
  },
  {
    id: 'musa_winx',
    templateId: 'musa_winx',
    name: 'Musa (Magic Winx)',
    role: 'Fada da Música · Melody',
    faction: 'ally',
    element: 'Som · Melodia',
    strengths: 'Onda Sonora em linha, Esfera Sônica com desarmonia, Crescendo Harmônico (cura) e Eco da Melodia (3×3).',
    bio: 'Fada expressiva do reino musical de Melody que atravessou a fenda dimensional seguindo uma vibração maligna até o Templo Hikawa, completando a união das dez guardiãs.',
    unlockHint: 'Encontrada no Capítulo 4 · Templo Hikawa',
    silhouetteLabel: 'Fada da Música',
  },
  {
    id: 'mirta',
    templateId: 'mirta',
    name: 'Mirta',
    role: 'Ilusionista · Bruxa-Fada de Controle (Secreta)',
    faction: 'support',
    element: 'Ilusão · Sombras Amigas',
    strengths: 'Espelho de Ilusão (-25% acerto), Névoa dos Sentimentos (Confusão 3×3), Véu das Sombras Amigas (Furtiva) e Transmutação de Abóbora (-50% ATQ/MAG/DEF).',
    bio: 'Aprendiz gentil de Torre Nebulosa que arriscou tudo para avisar as Winx e as Sailor Senshi sobre a emboscada na Câmara do Coração. Atingida por um raio glacial de Icy, foi transformada em abóbora e recolhida por Flora para cuidados em Alfea.',
    unlockHint: 'Encontrada no Capítulo 7 · Laboratório de Alquimia (Aliada secreta)',
    silhouetteLabel: 'Aprendiz de Bruxa',
  },
];

export const JOURNAL_BESTIARY: JournalBestiaryEntry[] = [
  {
    id: 'shadow_fiend',
    templateId: 'shadow_fiend',
    name: 'Demônio das Sombras',
    title: 'Criatura Dimensional',
    tier: 'monster',
    factionLabel: 'Horda das Sombras',
    element: 'Trevas · Energia Sombria',
    habitat: 'Rua das Cerejeiras · Praça Comercial · Telhado Juuban (Lacaio)',
    threatLevel: 2,
    rewards: { xp: 35, coins: 15 },
    stats: {
      hp: 62,
      mp: 40,
      atk: 14,
      mag: 15,
      def: 7,
      res: 7,
      mov: 3,
      spd: 11,
    },
    weakness: 'Luz Lunar e ataques solares concentrados',
    strategy:
      'Costuma atacar à distância com Orbe Sombrio. Avance em dupla para ativar Combo e derrubá-lo antes que acumule dano.',
    lore: 'Criatura nascida da fenda dimensional que persegue o poder do portal de Solária. Na Escola Juuban surge também como Lacaio Sombrio reforçado (68 HP) escoltando Darcy.',
    skills: [
      {
        name: 'Orbe Sombrio',
        mpCost: 15,
        range: '1–3',
        summary: 'Esfera de energia roxa sombria (Poder 18).',
      },
    ],
    unlockHint: 'Encontrado no Capítulo 1 · Rua das Cerejeiras / Praça Comercial',
    silhouetteLabel: 'Criatura Sombria',
  },
  {
    id: 'zenith_drone',
    templateId: 'zenith_drone',
    name: 'Drone Voador',
    title: 'Drone Corrompido',
    tier: 'monster',
    factionLabel: 'Forças de Zênite Corrompidas',
    element: 'Tecnologia · Laser',
    habitat: 'Plataforma de Zênite (Capítulo 2)',
    threatLevel: 2,
    rewards: { xp: 35, coins: 15 },
    stats: {
      hp: 58,
      mp: 40,
      atk: 14,
      mag: 15,
      def: 7,
      res: 7,
      mov: 4,
      spd: 13,
    },
    weakness: 'Descargas elétricas e ataques de longo alcance',
    strategy:
      'Sua alta mobilidade (MOV 4) e SPD 13 permitem flanquear rapidamente. Proteja aliadas com Firewall Digital ou Barreira de Água.',
    lore: 'Drone de patrulha automatizado de Zênite cujos circuitos foram corrompidos por uma anomalia mágica vinda da fenda dimensional.',
    skills: [
      {
        name: 'Disparo Laser',
        mpCost: 12,
        range: '1–3',
        summary: 'Feixe laser vermelho de alta precisão (Poder 16).',
      },
    ],
    unlockHint: 'Encontrado no Capítulo 2 · Zênite',
    silhouetteLabel: 'Drone Hostil',
  },
  {
    id: 'darcy',
    templateId: 'darcy',
    name: 'Darcy',
    title: 'Bruxa das Ilusões Sombrias',
    tier: 'boss',
    factionLabel: 'Trio Trix',
    element: 'Trevas · Ilusão',
    habitat: 'Salão Dourado (Prólogo) · Telhado da Escola Juuban (Cap. 3)',
    threatLevel: 4,
    rewards: { xp: 80, coins: 100 },
    stats: {
      hp: 155,
      mp: 80,
      atk: 10,
      mag: 15,
      def: 13,
      res: 14,
      mov: 3,
      spd: 13,
    },
    weakness: 'Purificação Lunar e golpes físicos diretos de alto impacto',
    strategy:
      'Priorize encerrar Hipnose rapidamente com cura lunar e evite agrupar a equipe quando Darcy estiver próxima de 35 MP para o Eclipse das Trevas.',
    lore: 'A mais astuta das Trix. No Prólogo atua com 34 HP ao lado das irmãs, mas no Telhado da Escola Juuban assume papel de chefe (155 HP, DEF 13, RES 14) comandando o portal sombrio.',
    skills: [
      {
        name: 'Olhar Hipnótico',
        mpCost: 15,
        range: '1–3',
        summary: 'Espiral sombria com chance de Hipnose (−30% acerto e −25% MAG por 2 turnos).',
      },
      {
        name: 'Estilhaços de Escuridão',
        mpCost: 20,
        range: '1–3',
        summary: 'Dispara estilhaços perfurantes de obsidiana sombria (Poder 16).',
      },
      {
        name: 'Espelhos Ilusórios',
        mpCost: 25,
        range: '0–2',
        summary: 'Concede +25% de Evasão e +6 RES por 2 turnos em si ou aliada.',
      },
      {
        name: 'Eclipse das Trevas',
        mpCost: 35,
        range: '1–4 (3×3)',
        summary: 'Suprema sombria que detona um eclipse devastador em área 3×3.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Bruxa das Ilusões',
  },
  {
    id: 'icy',
    templateId: 'icy',
    name: 'Icy',
    title: 'Bruxa do Gelo Glacial',
    tier: 'boss',
    factionLabel: 'Trio Trix',
    element: 'Gelo · Cristal',
    habitat: 'Salão Dourado da Galática (Prólogo)',
    threatLevel: 4,
    rewards: { xp: 80, coins: 100 },
    stats: {
      hp: 36,
      mp: 80,
      atk: 12,
      mag: 16,
      def: 7,
      res: 10,
      mov: 3,
      spd: 12,
    },
    weakness: 'Ataques mágicos de área e controle de velocidade',
    strategy:
      'Quebre a Armadura de Cristal (+20 escudo, +5 DEF/RES) com golpes concentrados e mantenha distância da Prisão Glacial para não perder turnos.',
    lore: 'Líder implacável das Trix e bruxa do gelo absoluto. Usa cristais glaciais tanto para imobilizar adversárias quanto para reforçar a própria defesa.',
    skills: [
      {
        name: 'Lança de Gelo',
        mpCost: 15,
        range: '1–3',
        summary: 'Lança glacial perfurante em alta velocidade (Poder 12).',
      },
      {
        name: 'Prisão Glacial',
        mpCost: 20,
        range: '1–3',
        summary: 'Chance de Congelamento (70%) que bloqueia ações por 1 turno.',
      },
      {
        name: 'Armadura de Cristal',
        mpCost: 25,
        range: '0–2',
        summary: 'Ergue Barreira +20 HP, +5 DEF e +5 RES por 2 turnos.',
      },
      {
        name: 'Nevasca Absoluta',
        mpCost: 35,
        range: '1–4 (3×3)',
        summary: 'Suprema glacial em área 3×3 com rajadas absolutas.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Bruxa do Gelo',
  },
  {
    id: 'stormy',
    templateId: 'stormy',
    name: 'Stormy',
    title: 'Bruxa da Tempestade Elétrica',
    tier: 'boss',
    factionLabel: 'Trio Trix',
    element: 'Raio · Vento',
    habitat: 'Salão Dourado da Galática (Prólogo)',
    threatLevel: 4,
    rewards: { xp: 80, coins: 100 },
    stats: {
      hp: 36,
      mp: 80,
      atk: 13,
      mag: 15,
      def: 7,
      res: 8,
      mov: 3,
      spd: 14,
    },
    weakness: 'Defesa mágica baixa (RES 8) e lentidão na Timeline',
    strategy:
      'Atenção à Carga de Tempestade (+4 SPD e +25% MAG): ela pode agir duas vezes seguidas na Timeline se não for desacelerada ou derrotada primeiro.',
    lore: 'Tempestuosa, impulsiva e veloz, é a força mais explosiva das Trix. Combina relâmpagos paralisantes com ciclones que quebram formações.',
    skills: [
      {
        name: 'Raio Tempestuoso',
        mpCost: 15,
        range: '1–3',
        summary: 'Relâmpago com chance de Paralisia (55%) por 1 turno.',
      },
      {
        name: 'Ciclone Elétrico',
        mpCost: 20,
        range: '1–3',
        summary: 'Tornado elétrico que empurra o alvo 1 casa para trás.',
      },
      {
        name: 'Carga de Tempestade',
        mpCost: 25,
        range: '0–2',
        summary: 'Aumenta SPD em +4 e MAG em +25% por 2 turnos.',
      },
      {
        name: 'Fúria do Furacão',
        mpCost: 35,
        range: '1–4 (3×3)',
        summary: 'Suprema elétrica em área 3×3 de caos tempestuoso.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Bruxa dos Raios',
  },
  {
    id: 'zenith_robot',
    templateId: 'zenith_robot',
    name: 'Robô Guarda Pesado',
    title: 'Unidade de Elite Corrompida',
    tier: 'boss',
    factionLabel: 'Forças de Zênite Corrompidas',
    element: 'Plasma · Blindagem',
    habitat: 'Plataforma de Zênite (Capítulo 2)',
    threatLevel: 4,
    rewards: { xp: 80, coins: 100 },
    stats: {
      hp: 88,
      mp: 45,
      atk: 19,
      mag: 16,
      def: 11,
      res: 9,
      mov: 3,
      spd: 10,
    },
    weakness: 'Ataques mágicos de Tecna e Sailor Mercury (RES 9 < DEF 11)',
    strategy:
      'Seu Corte de Plasma tem alcance curto (1–2). Use ataques à distância para mantê-lo fora do alcance e explore sua velocidade baixa (SPD 10).',
    lore: 'Unidade pesada blindada de Zênite armada com garras de plasma vermelhas após ser hackeada pela energia anômala da fenda.',
    skills: [
      {
        name: 'Corte de Plasma',
        mpCost: 16,
        range: '1–2',
        summary: 'Arco cortante de plasma energético (Poder 20).',
      },
    ],
    unlockHint: 'Encontrado no Capítulo 2 · Zênite',
    silhouetteLabel: 'Guardião Blindado',
  },
  {
    id: 'mega_trix',
    templateId: 'mega_trix',
    name: 'Mega Trix',
    title: 'Imperatriz da Fusão Sombria',
    tier: 'boss',
    factionLabel: 'Fusão das Trix',
    element: 'Gelo · Ilusão · Tempestade',
    habitat: 'Salão Dourado da Galática (Prólogo)',
    threatLevel: 5,
    rewards: { xp: 80, coins: 100 },
    stats: {
      hp: 120,
      mp: 80,
      atk: 20,
      mag: 22,
      def: 12,
      res: 12,
      mov: 3,
      spd: 14,
    },
    weakness: 'Energia cósmica combinada e escudos de resistência',
    strategy:
      'Equilibra ATK 20, MAG 22 e alcance longo (1–4). Use barreiras antes de entrar na linha de tiro do Vórtice das Três.',
    lore: 'Fusão instável e monumental de Icy, Darcy e Stormy amplificada pelas fendas dimensionais que invadiram o Salão Dourado.',
    skills: [
      {
        name: 'Vórtice das Três',
        mpCost: 20,
        range: '1–4',
        summary: 'Gelo, ilusão e tempestade fundidos em um único golpe (Poder 18).',
      },
    ],
    unlockHint: 'Encontrada no Prólogo · Salão Dourado',
    silhouetteLabel: 'Fusão Sombria',
  },
  {
    id: 'beryl',
    templateId: 'beryl',
    name: 'Rainha Beryl',
    title: 'Soberana do Reino Sombrio',
    tier: 'boss',
    factionLabel: 'Reino Sombrio',
    element: 'Trevas · Magia Negra',
    habitat: 'Castelo da Rainha Beryl (Prólogo · Cena 2)',
    threatLevel: 5,
    rewards: { xp: 80, coins: 100 },
    stats: {
      hp: 90,
      mp: 80,
      atk: 15,
      mag: 22,
      def: 11,
      res: 15,
      mov: 3,
      spd: 14,
    },
    weakness: 'Ataques físicos diretos (DEF 11 < RES 15)',
    strategy:
      'Extremamente resistente à magia (RES 15). Quando enfrentada, priorize golpes físicos pesados e reduza o ritmo com Lentidão Cósmica.',
    lore: 'Rainha das trevas derrotada pelas Sailor Senshi que forja uma aliança dimensional secreta com o trio Trix para reconquistar a luz.',
    skills: [
      {
        name: 'Domínio Sombrio',
        mpCost: 25,
        range: '1–4',
        summary: 'Energia sombria concentrada do Reino Sombrio (Poder 20).',
      },
    ],
    unlockHint: 'Encontrada no Prólogo · Castelo da Rainha Beryl',
    silhouetteLabel: 'Soberana Sombria',
  },
  {
    id: 'dark_specter',
    templateId: 'dark_specter',
    name: 'Espectro Sombrio',
    title: 'Flanqueador da Fenda',
    tier: 'monster',
    factionLabel: 'Horda das Sombras',
    element: 'Trevas · Névoa',
    habitat: 'Telhado Noturno de Tóquio (Capítulo 4 · Cena 1)',
    threatLevel: 2,
    rewards: { xp: 40, coins: 20 },
    stats: {
      hp: 58,
      mp: 28,
      atk: 16,
      mag: 10,
      def: 7,
      res: 7,
      mov: 4,
      spd: 15,
    },
    weakness: 'Feixes de Luz e ataques de área em cruz',
    strategy:
      'Flanqueadores velozes de curto alcance (MOV 4, SPD 15). Use Hera Aprisionadora ou Venus Love-Me Chain para travá-los longe de Flora.',
    lore: 'Criatura encapuzada formada pela névoa sombria que vaza sobre Tóquio. Age em dupla para cercar defensoras desavisadas.',
    skills: [
      {
        name: 'Arranhão Espectral',
        mpCost: 6,
        range: '1',
        summary: 'Corte sombrio rápido de curto alcance.',
      },
    ],
    unlockHint: 'Encontrado no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Sombra Encapuzada',
  },
  {
    id: 'morga',
    templateId: 'morga',
    name: 'Morga',
    title: 'Youma do Reino Sombrio',
    tier: 'boss',
    factionLabel: 'Reino Sombrio',
    element: 'Trevas · Dreno Vital',
    habitat: 'Telhado Noturno de Tóquio (Capítulo 4 · Cena 1)',
    threatLevel: 4,
    rewards: { xp: 95, coins: 110 },
    stats: {
      hp: 118,
      mp: 56,
      atk: 19,
      mag: 20,
      def: 10,
      res: 11,
      mov: 3,
      spd: 13,
    },
    weakness: 'Chama do Dragão e Luz Dourada concentrada',
    strategy:
      'O Raio Drenador recupera 30% do dano causado. Mantenha Cegueira ou Escudo de Fogo ativos para minimizar sua cura vital.',
    lore: 'Criatura youma cruel capaz de atacar com cabelos chicoteantes e sugar energia vital sob a escuridão noturna de Tóquio.',
    skills: [
      {
        name: 'Chicote de Cabelo',
        mpCost: 10,
        range: '1–2',
        summary: 'Golpe chicoteante de alcance 2 (Poder 16).',
      },
      {
        name: 'Raio Drenador',
        mpCost: 16,
        range: '1–3',
        summary: 'Causa dano mágico e cura 30% do dano causado.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrada no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Youma das Trevas',
  },
  {
    id: 'knut',
    templateId: 'knut',
    name: 'Knut',
    title: 'Ogro das Trix',
    tier: 'boss',
    factionLabel: 'Serviçal das Trix',
    element: 'Força Bruta · Impacto',
    habitat: 'Telhado Noturno de Tóquio (Capítulo 4 · Cena 1)',
    threatLevel: 4,
    rewards: { xp: 95, coins: 110 },
    stats: {
      hp: 134,
      mp: 48,
      atk: 23,
      mag: 10,
      def: 14,
      res: 8,
      mov: 4,
      spd: 9,
    },
    weakness: 'Magia Elemental (RES 8 < DEF 14) e controle de movimento',
    strategy:
      'Knut luta 100% corpo a corpo e sempre avança em linha reta. Imobilize-o com Enraizado ou Corrente Dourada antes do Giro Selvagem.',
    lore: 'Ogro grandalhão e atrapalhado a serviço das Trix. Empunha uma clava pesada e confia apenas em força bruta para esmagar adversários.',
    skills: [
      {
        name: 'Clavada Pesada',
        mpCost: 8,
        range: '1',
        summary: 'Pancada corpo a corpo brutal com a clava.',
      },
      {
        name: 'Terremoto de Clava',
        mpCost: 14,
        range: '1',
        summary: 'Impacto físico com chance de atordoar.',
      },
      {
        name: 'Giro Selvagem',
        mpCost: 18,
        range: '0–1 (3×3)',
        summary: 'Gira a clava atingindo todas as casas ao redor.',
        isSupreme: true,
      },
      {
        name: 'Rugido das Trix',
        mpCost: 12,
        range: 'Pessoal',
        summary: 'Fortalece o próximo avanço corpo a corpo.',
      },
    ],
    unlockHint: 'Encontrado no Capítulo 4 · Telhado Noturno',
    silhouetteLabel: 'Ogro Brutamontes',
  },
  {
    id: 'jadeite',
    templateId: 'jadeite',
    name: 'Jadeite (Semente)',
    title: 'Quatro Reis Celestiais',
    tier: 'boss',
    factionLabel: 'Reino das Trevas',
    element: 'Trevas · Relâmpago Violeta',
    habitat: 'Templo Hikawa (Noite)',
    threatLevel: 5,
    rewards: { xp: 140, coins: 90 },
    stats: {
      hp: 118,
      mp: 70,
      atk: 18,
      mag: 22,
      def: 11,
      res: 11,
      mov: 4,
      spd: 13,
    },
    weakness: 'Fogo Sagrado & Ondas Harmônicas',
    strategy: 'Concentre ataques de Sailor Mars e Musa para purificar rapidamente a Semente das Trevas em seu peito.',
    lore: 'Um dos Quatro Reis Celestiais do Reino das Trevas. Com uma Semente das Trevas implantada no peito, lidera o cerco ao Templo Hikawa.',
    skills: [
      {
        name: 'Raio da Semente',
        mpCost: 10,
        range: '1–4',
        summary: 'Feixe violeta de longa distância canalizado pela semente.',
      },
      {
        name: 'Tempestade das Trevas',
        mpCost: 18,
        range: '1–3 (Cruz)',
        summary: 'Explosão sombria em cruz sobre o pátio do templo.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrado no Capítulo 4 · Templo Hikawa',
    silhouetteLabel: 'General das Trevas',
  },
  {
    id: 'minotauro_magix',
    templateId: 'minotauro_magix',
    name: 'Minotauro de Magix',
    title: 'Fera Corrompida',
    tier: 'boss',
    factionLabel: 'Fenda de Magix · Semente das Trevas',
    element: 'Força Bruta · Energia Sombria',
    habitat: 'Templo Hikawa (Noite)',
    threatLevel: 4,
    rewards: { xp: 120, coins: 75 },
    stats: {
      hp: 132,
      mp: 50,
      atk: 23,
      mag: 14,
      def: 13,
      res: 9,
      mov: 3,
      spd: 10,
    },
    weakness: 'Magia Elemental & Desarmonia',
    strategy: 'Mantenha distância com ataques mágicos e use Crescendo Harmônico para absorver sua investida pesada.',
    lore: 'Fera colossal que atravessou a fenda de Magix e recebeu uma Semente das Trevas no peito para destruir o Templo Hikawa.',
    skills: [
      {
        name: 'Investida Sombria',
        mpCost: 8,
        range: '1–2',
        summary: 'Avanço brutal envolto em raios roxos.',
      },
      {
        name: 'Esmagamento Sísmico',
        mpCost: 14,
        range: '1 (Cruz)',
        summary: 'Impacto duplo que sacode o chão em cruz.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrado no Capítulo 4 · Templo Hikawa',
    silhouetteLabel: 'Fera de Magix',
  },
  {
    id: 'nephrite',
    templateId: 'nephrite',
    name: 'Nephrite (Semente)',
    title: 'Quatro Reis Celestiais',
    tier: 'boss',
    factionLabel: 'Reino das Trevas',
    element: 'Trevas · Constelações Negras',
    habitat: 'Pátio Externo de Alfea (Capítulo 5 · Noite)',
    threatLevel: 5,
    rewards: { xp: 180, coins: 220 },
    stats: {
      hp: 210,
      mp: 96,
      atk: 19,
      mag: 29,
      def: 15,
      res: 18,
      mov: 3,
      spd: 14,
    },
    weakness: 'Rosa Carmesim, Golpe da Bengala (quebra de DEF) e ataques físicos',
    strategy:
      'Use a Rosa Carmesim de Tuxedo Mask para interromper carregamentos e evite alinhar 3+ heroínas diante do Julgamento das Estrelas Negras.',
    lore: 'O segundo dos Quatro Reis Celestiais do Reino das Trevas. Desperto pela Semente das Trevas implantada no peito, invade Alfea à noite para roubar o Anel de Solária de Stella.',
    skills: [
      {
        name: 'Estrela das Trevas',
        mpCost: 14,
        range: '1–4',
        summary: 'Disparo estelar sombrio de longo alcance.',
      },
      {
        name: 'Constelação Maldita',
        mpCost: 18,
        range: '1–3 (3×3)',
        summary: 'Reduz −20% de Defesa Mágica (RES) e Velocidade (SPD) por 2 turnos.',
      },
      {
        name: 'Julgamento das Estrelas Negras',
        mpCost: 30,
        range: '1–4 (Linha)',
        summary: 'Feixe estelar devastador em linha reta que atravessa uma fileira.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrado no Capítulo 5 · Pátio de Alfea',
    silhouetteLabel: 'Rei Celestial das Estrelas',
  },
  {
    id: 'zoisite',
    templateId: 'zoisite',
    name: 'Zoisite (Semente)',
    title: 'Mago das Pétalas Sombrias · Chefe Cap. 7',
    tier: 'boss',
    factionLabel: 'Reino das Trevas · Torre Nebulosa',
    element: 'Trevas · Pétalas Sombrias',
    habitat: 'Câmara do Coração · Torre Nebulosa (Capítulo 7)',
    threatLevel: 5,
    rewards: { xp: 240, coins: 280 },
    stats: {
      hp: 235,
      mp: 110,
      atk: 22,
      mag: 33,
      def: 16,
      res: 20,
      mov: 3,
      spd: 16,
    },
    weakness: 'Ataques físicos diretos e proteção em área contra o Furacão de Sombra',
    strategy:
      'Evite agrupar heroínas em cruz diante do Juízo das Trevas e disperse o grupo quando ele preparar o Furacão de Sombra (3×3 com empurrão).',
    lore: 'O terceiro dos Quatro Reis Celestiais do Reino das Trevas. Com a Semente das Trevas implantada em seu uniforme esmeralda, prepara uma emboscada junto a Icy na Câmara do Coração da Torre Nebulosa.',
    skills: [
      {
        name: 'Estilhaços de Pétalas Negras',
        mpCost: 14,
        range: '1–4',
        summary: 'Rajada perfurante de pétalas escuras de longo alcance.',
      },
      {
        name: 'Furacão de Sombra',
        mpCost: 18,
        range: '1–3 (3×3)',
        summary: 'Reduz −20% Defesa Física/Mágica e empurra 1 casa.',
      },
      {
        name: 'Juízo das Trevas',
        mpCost: 30,
        range: '1–4 (Cruz +)',
        summary: 'Explosão sombria em cruz de 5 casas.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Encontrado no Capítulo 7 · Câmara do Coração',
    silhouetteLabel: 'Mago das Pétalas Sombrias',
  },
  {
    id: 'kunzite',
    templateId: 'kunzite',
    name: 'Kunzite (Semente)',
    title: 'General Supremo · Capítulos 8 e 9',
    tier: 'boss',
    factionLabel: 'Reino das Trevas',
    element: 'Trevas · Lâmina Dimensional',
    habitat: 'Ruas de Juuban (Capítulo 8)',
    threatLevel: 5,
    rewards: { xp: 340, coins: 400 },
    stats: {
      hp: 290,
      mp: 125,
      atk: 30,
      mag: 36,
      def: 20,
      res: 22,
      mov: 4,
      spd: 17,
    },
    weakness: 'Sinergia máxima e purificação em equipe',
    strategy:
      'General Supremo dos Quatro Reis Celestiais. Evite alinhar heroínas diante da Lâmina de Luz Sombria (linha de 3) e disperse o grupo em cruz contra a Tempestade de Lâminas Celestiais.',
    lore: 'O mais temido dos Quatro Reis Celestiais do Reino das Trevas. Com sua capa branca e lâminas prateadas, lidera a ofensiva pelos Sete Cristais Arco-Íris nas Ruas de Juuban.',
    skills: [
      {
        name: 'Corte Prateado',
        mpCost: 0,
        range: '1',
        summary: 'Ataque básico físico com a espada prateada.',
      },
      {
        name: 'Lâmina de Luz Sombria',
        mpCost: 15,
        range: '1–3 (Linha 3)',
        summary: 'Dano mágico em linha reta de 3 quadrados.',
      },
      {
        name: 'Esfera do Reino das Trevas',
        mpCost: 20,
        range: '2–4',
        summary: 'Dano mágico alto + debuff ATQ (−20%) por 2 turnos.',
      },
      {
        name: 'Prisão de Cristal Negro',
        mpCost: 25,
        range: '2–3',
        summary: 'Dano mágico + −2 MOV por 1 turno.',
      },
      {
        name: 'Tempestade de Lâminas Celestiais',
        mpCost: 35,
        range: '2–3 (Cruz +)',
        summary: 'Assinatura mágica em área com hit-stop e camera shake.',
        isSupreme: true,
      },
    ],
    unlockHint: 'Revelado no encerramento do Capítulo 7 · Aguardado nos Cap. 8 e 9',
    silhouetteLabel: 'General Supremo das Trevas',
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
  if (s === '4_2_base_secreta' || input.ch4Scene2Completed) return 10;
  if (s === '4_1_telhado_noturno' || input.ch4Scene1Completed) return 9;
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
  // Chapter 4 Scene 1 (Telhado Noturno de Tóquio) unlocks Sailor V, Artemis, Bloom, Flora, Tuxedo Mask & Mayumi Osaka
  if (stage >= 9 || input.ch4Scene1Completed) {
    unlocked.add('sailor_v');
    unlocked.add('artemis');
    unlocked.add('bloom_winx');
    unlocked.add('flora_winx');
    unlocked.add('tuxedo_mask');
    unlocked.add('mayumi_osaka');
  }
  // Chapter 4 Scene 2 (Sala Secreta do Crown Arcade) awakens Sailor Vênus (unmasked)
  if (stage >= 10 || input.ch4Scene2Completed || input.sailorVenusAwakened) {
    unlocked.add('sailor_venus');
  }
  // Chapter 4 Templo Hikawa awakens Sailor Mars & Musa Magic Winx
  if (input.hikawaCompleted || (input.overworldUnlocked && input.hikawaCompleted !== false)) {
    unlocked.add('sailor_mars');
    unlocked.add('musa_winx');
  }
  if (input.chapter7Completed || input.mirtaUnlocked) {
    unlocked.add('mirta');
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
    if (tid === 'sailor_v' || tid === 'sailor_v_explore') unlocked.add('sailor_v');
    if (tid === 'sailor_venus' || tid === 'minako_civil') unlocked.add('sailor_venus');
    if (tid === 'artemis') unlocked.add('artemis');
    if (tid === 'bloom_winx' || tid === 'bloom_civil') unlocked.add('bloom_winx');
    if (tid === 'flora_winx' || tid === 'flora_civil') unlocked.add('flora_winx');
    if (tid === 'tuxedo_mask') unlocked.add('tuxedo_mask');
    if (tid === 'mayumi_osaka') unlocked.add('mayumi_osaka');
    if (tid === 'sailor_mars' || tid === 'rei_civil') unlocked.add('sailor_mars');
    if (tid === 'musa_winx' || tid === 'musa_civil') unlocked.add('musa_winx');
    if (tid === 'mirta') unlocked.add('mirta');
  }

  return unlocked;
}

export function getUnlockedBestiaryIds(input: JournalCampaignProgressInput): Set<string> {
  const stage = getCampaignStageOrder(input);
  const unlocked = new Set<string>(['darcy', 'icy', 'stormy', 'mega_trix', 'beryl']);

  if (stage >= 2) {
    unlocked.add('shadow_fiend');
  }
  if (stage >= 4) {
    unlocked.add('zenith_drone');
    unlocked.add('zenith_robot');
  }
  if (stage >= 9 || input.ch4Scene1Completed) {
    unlocked.add('dark_specter');
    unlocked.add('morga');
    unlocked.add('knut');
  }
  if (input.hikawaCompleted || (input.overworldUnlocked && input.hikawaCompleted !== false)) {
    unlocked.add('jadeite');
    unlocked.add('minotauro_magix');
  }
  if (input.chapter5Completed || (input.overworldUnlocked && input.hikawaCompleted !== false)) {
    unlocked.add('nephrite');
  }
  if (input.chapter7Completed) {
    unlocked.add('zoisite');
    unlocked.add('kunzite');
  }

  const battleIds = input.battleTemplateIds ?? [];
  for (const tid of battleIds) {
    if (tid === 'shadow_fiend') unlocked.add('shadow_fiend');
    if (tid === 'zenith_drone') unlocked.add('zenith_drone');
    if (tid === 'zenith_robot') unlocked.add('zenith_robot');
    if (tid === 'darcy') unlocked.add('darcy');
    if (tid === 'icy') unlocked.add('icy');
    if (tid === 'stormy') unlocked.add('stormy');
    if (tid === 'mega_trix') unlocked.add('mega_trix');
    if (tid === 'beryl') unlocked.add('beryl');
    if (tid === 'dark_specter') unlocked.add('dark_specter');
    if (tid === 'morga') unlocked.add('morga');
    if (tid === 'knut') unlocked.add('knut');
    if (tid === 'jadeite') unlocked.add('jadeite');
    if (tid === 'minotauro_magix') unlocked.add('minotauro_magix');
    if (tid === 'nephrite') unlocked.add('nephrite');
    if (tid === 'zoisite') unlocked.add('zoisite');
    if (tid === 'kunzite') unlocked.add('kunzite');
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
  } else if (input.overworldUnlocked && input.hikawaCompleted !== false) {
    const forestBossCleared = Boolean(
      input.defeatedBossIds?.includes('floresta_boss_guardiao')
    );
    const computedKeys =
      typeof input.lightKeysCount === 'number'
        ? input.lightKeysCount
        : (forestBossCleared ? 1 : 0) +
          (input.specialistsUnlocked ? 1 : 0) +
          (input.faragondaKeyCollected ? 1 : 0);
    if (!input.chapter5Completed) {
      primary = !input.specialistsUnlocked
        ? {
            id: 'rf_arena_unlock',
            title: 'Desafio da Arena na Fonte Rubra',
            hint: 'Fale com Sky ou Brandon na Fonte Rubra (leste de Magix) e vença o treino tático 10×6 para desbloquear os 4 Especialistas e ganhar a Chave de Luz 2.',
            chapterLabel: 'Exploração Livre · Fonte Rubra',
            done: false,
          }
        : {
            id: 'ch5_nephrite_ring',
            title: 'O Anel de Solária e a Sombra de Nephrite!',
            hint: 'Converse com Stella no Salão Principal de Alfea e enfrente a emboscada de Nephrite no Pátio de Alfea ao lado de Tuxedo Mask.',
            chapterLabel: 'Capítulo 5 · Alfea',
            done: false,
          };
    } else if (!input.chapter6Completed) {
      primary = {
        id: 'ch6_rainbow_crystals',
        title: 'Capítulo 6 — Os 7 Cristais Arco-Íris',
        hint: 'Vá ao Parque de Tóquio, ative os Cristais Arco-Íris junto ao portal, desbloqueie Tuxedo Mask permanentemente e conquiste a Chave de Luz de Tóquio!',
        chapterLabel: 'Capítulo 6 · Parque de Tóquio',
        done: false,
      };
    } else if (computedKeys < 3) {
      primary = !input.defeatedBossIds?.includes('floresta_boss_guardiao')
        ? {
            id: 'light_key_forest',
            title: 'Derrotar o Guardião Corrompido',
            hint: 'Atravesse a Floresta Negra ao sul de Magix e derrote o Guardião Corrompido para obter a Chave de Luz 1.',
            chapterLabel: `Chaves de Luz (${computedKeys}/3)`,
            done: false,
          }
        : !input.specialistsUnlocked
        ? {
            id: 'light_key_rf',
            title: 'Conquistar a Chave da Fonte Rubra',
            hint: 'Fale com Sky ou Brandon na Fonte Rubra e vença o treino tático 10×6 para obter a Chave de Luz 2 e desbloquear os 4 Especialistas.',
            chapterLabel: `Chaves de Luz (${computedKeys}/3)`,
            done: false,
          }
        : {
            id: 'light_key_alfea',
            title: 'Receber a Chave de Luz 3 em Alfea',
            hint: 'Suba até o Escritório da Diretora Faragonda em Alfea e fale com ela para receber a Chave de Luz 3.',
            chapterLabel: `Chaves de Luz (${computedKeys}/3)`,
            done: false,
          };
    } else if (!input.chapter7Completed) {
      primary = {
        id: 'cloud_tower_unsealed',
        title: 'Portões da Torre Nebulosa Desbloqueados!',
        hint: 'Você reuniu as 3 Chaves de Luz! Entre no Laboratório de Alquimia para encontrar Mirta e depois enfrente Zoisite na Câmara do Coração (Capítulo 7)!',
        chapterLabel: 'Capítulo 7 · Torre Nebulosa',
        done: true,
        progressText: '3/3',
      };
    } else {
      const ch8Stage = input.ch8Stage ?? 0;
      primary =
        ch8Stage >= 2 && !input.chapter8Completed
          ? {
              id: 'ch8_kunzite_juuban',
              title: 'Capítulo 8 — Enfrente Kunzite nas Ruas de Juuban',
              hint: 'Kunzite ergueu suas lâminas prateadas em Juuban com 2 Gárgulas e 2 Espectros Sombrios. Prepare a equipe ao lado de Tuxedo Mask, Sailor Moon e Bloom!',
              chapterLabel: 'Capítulo 8 · Ruas de Juuban',
              done: false,
            }
          : {
              id: 'ch8_tokyo_hook',
              title: 'Capítulo 8 — Os Sete Cristais Arco-Íris e a Ofensiva de Kunzite',
              hint: 'Kunzite iniciou uma ofensiva em Tóquio pelos Sete Cristais Arco-Íris! Viaje pelo Overworld: Portal Dimensional na Praça Central de Magix → Parque Dimensional de Tóquio → Ruas de Juuban.',
              chapterLabel: 'Capítulo 8 · Tóquio',
              done: Boolean(input.chapter8Completed),
            };
    }
  } else if (s === '4_2_base_secreta') {
    primary = {
      id: 'ch4_scene2_secret_base',
      title: input.ch4Scene2Completed
        ? 'Sailor Vênus desperta — Novo alerta no Templo Hikawa'
        : 'Testemunhar o despertar de Sailor Vênus',
      hint: input.ch4Scene2Completed
        ? 'Minako guardou a máscara de Sailor V e se uniu ao grupo como Sailor Vênus! Novo alerta detectado no Templo Hikawa.'
        : 'Acompanhe o reencontro de Artemis e Luna na Sala Secreta do Crown Arcade.',
      chapterLabel: 'Capítulo 4 · Cena 2 · Sala Secreta',
      done: Boolean(input.ch4Scene2Completed),
    };
  } else if (s === '4_1_telhado_noturno') {
    primary = {
      id: 'ch4_scene1_rooftop',
      title: input.ch4Scene1Completed
        ? 'Preparar-se para o Capítulo 4 — Cena 2'
        : 'Libertar Mayumi Osaka no Telhado Noturno',
      hint: input.ch4Scene1Completed
        ? 'Tuxedo Mask destruiu a Semente do Mal e levou Mayumi em segurança. Tecna e Luna trouxeram alertas urgentes!'
        : 'Lute ao lado de Sailor V, Bloom e Flora (Magic Winx) contra Morga, Knut e os Espectros Sombrios.',
      chapterLabel: 'Capítulo 4 · Cena 1 · Telhado Noturno',
      done: Boolean(input.ch4Scene1Completed),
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
      id: 'side_venus_awakening',
      title: 'Nasce Sailor Vênus! (Sala Secreta)',
      hint:
        input.ch4Scene2Completed || input.sailorVenusAwakened
          ? 'Minako revelou ser Sailor V, guardou sua máscara vermelha e assumiu seu posto oficial como Sailor Vênus. Templo Hikawa liberado!'
          : 'Conclua o Capítulo 4 — Cena 2 para revelar a verdadeira identidade de Sailor V.',
      chapterLabel: 'Capítulo 4 · Cena 2',
      done: Boolean(input.ch4Scene2Completed || input.sailorVenusAwakened),
    },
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
    ...((input.overworldUnlocked && input.hikawaCompleted !== false) || input.chapter5Completed || input.chapter6Completed
      ? [
          {
            id: 'side_rf_specialists',
            title: 'Especialistas da Fonte Rubra',
            hint: input.specialistsUnlocked
              ? 'Sky, Brandon, Timmy e Riven desbloqueados na Seleção de Equipe e como líderes!'
              : 'Vença os 3 treinos da Arena da Fonte Rubra para desbloquear os 4 Especialistas e obter a Chave de Luz da Fonte Rubra.',
            chapterLabel: 'Fonte Rubra',
            done: Boolean(input.specialistsUnlocked),
          },
          {
            id: 'side_ch5_nephrite',
            title: 'A Sombra de Nephrite (Alfea)',
            hint: input.chapter5Completed
              ? 'Stella recuperou o Anel de Solária, Nephrite recuou com a Semente rachada e Tuxedo Mask avisou sobre os 7 Cristais Arco-Íris!'
              : 'Vença a emboscada de Nephrite no Pátio Externo de Alfea com Tuxedo Mask como Aliado Convidado.',
            chapterLabel: 'Capítulo 5',
            done: Boolean(input.chapter5Completed),
          },
          {
            id: 'side_ch6_rainbow',
            title: 'Os 7 Cristais Arco-Íris (Tóquio)',
            hint: input.chapter6Completed
              ? 'Tuxedo Mask desbloqueado permanentemente e Chave de Luz de Tóquio obtida!'
              : 'Após o Capítulo 5, ative os Cristais Arco-Íris no Parque de Tóquio para desbloquear Tuxedo Mask.',
            chapterLabel: 'Capítulo 6',
            done: Boolean(input.chapter6Completed),
          },
          {
            id: 'side_light_keys',
            title: 'As 3 Chaves de Luz (Torre Nebulosa)',
            hint: 'Chave 1: Guardião Corrompido (Floresta Negra) · Chave 2: Treino com Sky/Brandon (Fonte Rubra) · Chave 3: Faragonda (Escritório de Alfea).',
            chapterLabel: 'Torre Nebulosa',
            done:
              (typeof input.lightKeysCount === 'number'
                ? input.lightKeysCount
                : (input.defeatedBossIds?.includes('floresta_boss_guardiao') ? 1 : 0) +
                  (input.specialistsUnlocked ? 1 : 0) +
                  (input.faragondaKeyCollected ? 1 : 0)) >= 3,
            progressText: `${
              typeof input.lightKeysCount === 'number'
                ? input.lightKeysCount
                : (input.defeatedBossIds?.includes('floresta_boss_guardiao') ? 1 : 0) +
                  (input.specialistsUnlocked ? 1 : 0) +
                  (input.faragondaKeyCollected ? 1 : 0)
            }/3`,
          },
          {
            id: 'side_ch7_mirta_zoisite',
            title: 'Invasão à Torre Nebulosa (Mirta & Zoisite)',
            hint: input.chapter7Completed
              ? 'Zoisite foi derrotado e a Semente estilhaçada! Icy recuou com Kunzite enquanto os Cristais Arco-Íris apontam para Tóquio (Cap. 8).'
              : 'Entre no Laboratório de Alquimia para ouvir o segredo de Mirta e enfrente Zoisite e Icy na Câmara do Coração!',
            chapterLabel: 'Capítulo 7',
            done: Boolean(input.chapter7Completed),
          },
          {
            id: 'side_mirta_secret',
            title: 'O Segredo de Mirta (Aliada Secreta)',
            hint: input.mirtaUnlocked
              ? 'Mirta foi purificada e desbloqueada como Ilusionista jogável na Seleção de Equipe!'
              : 'Flora recolheu Mirta em forma de abóbora para Alfea. Conclua a missão secundária futura para purificá-la e recrutá-la!',
            chapterLabel: 'Secundária · Alfea',
            done: Boolean(input.mirtaUnlocked),
          },
        ]
      : []),
  ];

  return { primary, secondary };
}
