import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Users, X } from 'lucide-react';
import {
  ALFEA_SPECIALISTS_ASSETS,
  CH4_SCENE1_ASSETS,
  CHAPTER5_ASSETS,
  CHAPTER7_ASSETS,
  CHARACTER_ASSETS,
  CLASSROOM_3A_SHEET_URL,
  GALAXY_SPHERE_GALLERY_SHEET_URL,
  HIKAWA_TEMPLE_ASSETS,
  JUPITER_PEN_GALLERY_SHEET_URL,
  MAGIX_MONSTERS_ASSETS,
  MERCURY_PEN_GALLERY_SHEET_URL,
  MOON_BROOCH_GALLERY_SHEET_URL,
  SOLARIA_RING_GALLERY_SHEET_URL,
  VENUS_PEN_GALLERY_SHEET_URL,
} from '../config/assetRegistry';
import {
  createBloomWinxUnit,
  createDarkSpecterUnit,
  createFloraWinxUnit,
  createKnutUnit,
  createSailorVUnit,
} from '../game/ch4Scene1';
import {
  CHAPTER5_SPRITE_RECTS,
  createNephriteUnit,
  createTuxedoMaskUnit,
} from '../game/chapter5';
import {
  CHAPTER7_GENERALS_RECTS,
  createKunziteUnit,
  createMirtaUnit,
  createZoisiteUnit,
} from '../game/chapter7';
import {
  createBrandonUnit,
  createRivenUnit,
  createSkyUnit,
  createTimmyUnit,
  isSpecialistId,
  resolveSpecialistCombatFrameIndex,
} from '../game/alfeaSpecialists';
import {
  createJadeiteBossUnit,
  createMinotauroBossUnit,
  createMusaWinxUnit,
  createSailorMarsUnit,
} from '../game/hikawaTemple';
import {
  createGargulaTorreUnit,
  createGuardiaoPantanoUnit,
  createTrollPantanoUnit,
} from '../game/magixMonsters';
import {
  createAmiCivilUnit,
  createBerylUnit,
  createBunnyCivilUnit,
  createFairyStellaUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createLunaUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
  createSailorJupiterUnit,
  createSailorMercuryUnit,
  createSailorMoonUnit,
  createTecnaCivilUnit,
  createMakotoCivilUnit,
  createMamoruCivilUnit,
  createTecnaWinxUnit,
  createZenithDroneUnit,
  createZenithRobotUnit,
} from '../game/scenarios';
import type { PortraitMood, SpriteAnimState, Unit } from '../game/types';
import { getCharacterSpriteSheet } from '../canvas/spriteGenerator';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedClassroom3ASheet,
  getProcessedGreenScreenCustomRectFrames,
  getProcessedGreenScreenGridFrames,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { PortraitAvatar } from './PortraitAvatar';

interface CharacterGalleryModalProps {
  onClose: () => void;
  sailorVenusAwakened?: boolean;
}

const PREVIEW_POSES: Array<{ state: SpriteAnimState; label: string }> = [
  { state: 'idle', label: 'Idle' },
  { state: 'walk', label: 'Andar' },
  { state: 'melee', label: 'Melee' },
  { state: 'cast', label: 'Magia' },
  { state: 'guard', label: 'Escudo' },
  { state: 'damage', label: 'Dano' },
  { state: 'defeat', label: 'KO' },
];

interface GalleryDossier {
  name: string;
  title: string;
  affiliation: string;
  combatStyle: string;
  description: string;
}

interface GalleryArtifact {
  id: string;
  assetKey: string;
  sheetUrl: string;
  rows: number;
  cols: number;
  name: string;
  category: string;
  bearer: string;
  description: string;
  frameLabels: string[];
  registryRef: string;
}

const ARTIFACT_PROCESS_OPTS = {
  preserveWhiteInterior: false,
  cleanEnclosedPockets: true,
  minEnclosedArea: 40,
  floodMinWhite: 230,
  floodMaxChroma: 22,
} as const;

const GALLERY_ARTIFACTS: GalleryArtifact[] = [
  {
    id: 'esfera_galactica',
    assetKey: 'gallery_esfera_galactica',
    sheetUrl: GALAXY_SPHERE_GALLERY_SHEET_URL,
    rows: 1,
    cols: 3,
    name: 'Esfera Galáctica',
    category: 'Artefato Cósmico / Relíquia Interdimensional',
    bearer: 'Galática (cobiçada por Queen Beryl e pelas Trix)',
    description:
      'Uma relíquia ancestral que concentra a energia de múltiplos universos e estabiliza as fronteiras entre as dimensões. Ao ser corrompida e disputada por Galática, Queen Beryl e as Trix (Icy, Darcy e Stormy), sua instabilidade abriu as fendas que conectam Tóquio à Dimensão Mágica.',
    frameLabels: ['Estável', 'Instável', 'Corrompida'],
    registryRef: 'GALAXY_SPHERE_GALLERY_SHEET_URL',
  },
  {
    id: 'broche_transformacao',
    assetKey: 'gallery_broche_transformacao',
    sheetUrl: MOON_BROOCH_GALLERY_SHEET_URL,
    rows: 1,
    cols: 3,
    name: 'Broche de Transformação',
    category: 'Artefato Mágico · Inventário de Bunny',
    bearer: 'Bunny Tsukino / Sailor Moon',
    description:
      'Entregue por Luna, este broche dourado com uma lua crescente e quatro gemas coloridas fica guardado no inventário de Bunny. Ao pronunciar as palavras mágicas, ele libera a luz lunar que a transforma na guerreira Sailor Moon.',
    frameLabels: ['Fechado', 'Brilhando', 'Aberto'],
    registryRef: 'MOON_BROOCH_GALLERY_SHEET_URL',
  },
  {
    id: 'anel_solaria',
    assetKey: 'gallery_anel_solaria',
    sheetUrl: SOLARIA_RING_GALLERY_SHEET_URL,
    rows: 1,
    cols: 3,
    name: 'Anel de Solária (Cetro Solar)',
    category: 'Artefato Mágico Real · Inventário de Stella',
    bearer: 'Stella',
    description:
      'Uma joia real passada de geração em geração pela família real de Solária. Guardado no inventário de Stella em forma de anel dourado, ele se transforma instantaneamente em um poderoso cetro solar capaz de disparar feixes de luz e abrir portais dimensionais entre reinos.',
    frameLabels: ['Anel', 'Brilhando', 'Cetro Solar'],
    registryRef: 'SOLARIA_RING_GALLERY_SHEET_URL',
  },
  {
    id: 'caneta_mercurio',
    assetKey: 'gallery_caneta_mercurio',
    sheetUrl: MERCURY_PEN_GALLERY_SHEET_URL,
    rows: 1,
    cols: 3,
    name: 'Caneta de Transformação de Mercúrio',
    category: 'Artefato Mágico · Inventário de Ami',
    bearer: 'Ami Mizuno / Sailor Mercury',
    description:
      'Entregue por Luna, esta caneta mágica azul-celeste com detalhes dourados e o símbolo de Mercúrio fica guardada no inventário de Ami. Ao erguê-la e pronunciar as palavras de transformação, ela desperta seus poderes aquáticos como Sailor Mercury.',
    frameLabels: ['Repouso', 'Brilhando', 'Transformando'],
    registryRef: 'MERCURY_PEN_GALLERY_SHEET_URL',
  },
  {
    id: 'caneta_jupiter',
    assetKey: 'gallery_caneta_jupiter',
    sheetUrl: JUPITER_PEN_GALLERY_SHEET_URL,
    rows: 1,
    cols: 3,
    name: 'Caneta de Transformação de Júpiter',
    category: 'Artefato Mágico · Relíquia de Makoto',
    bearer: 'Makoto Kino / Sailor Jupiter',
    description:
      'Entregue por Luna quando Makoto despertou como guerreira, esta caneta mágica verde-esmeralda com detalhes dourados e o símbolo planetário de Júpiter canaliza a energia das tempestades para transformá-la em Sailor Jupiter.',
    frameLabels: ['Repouso', 'Brilhando', 'Transformando'],
    registryRef: 'JUPITER_PEN_GALLERY_SHEET_URL',
  },
  {
    id: 'caneta_venus',
    assetKey: 'gallery_caneta_venus',
    sheetUrl: VENUS_PEN_GALLERY_SHEET_URL,
    rows: 1,
    cols: 3,
    name: 'Caneta de Transformação de Vênus',
    category: 'Artefato Mágico · Relíquia de Minako',
    bearer: 'Minako Aino / Sailor Vênus',
    description:
      'Entregue por Artemis para despertar seus poderes celestiais, esta caneta mágica dourada e laranja com o símbolo planetário de Vênus canaliza a energia das estrelas e do amor para transformá-la em Sailor Vênus.',
    frameLabels: ['Repouso', 'Brilhando', 'Transformando'],
    registryRef: 'VENUS_PEN_GALLERY_SHEET_URL',
  },
];

const BUNNY_SAILOR_MOON_DOSSIER: GalleryDossier = {
  name: 'Bunny Tsukino / Sailor Moon',
  title: 'Guardiã do Amor e da Justiça',
  affiliation: 'Tóquio / Guardiãs Lunares',
  combatStyle: 'Luz Lunar & Purificação · Médio Alcance e Suporte',
  description:
    'Uma estudante alegre e um pouco atrapalhada de Tóquio cuja vida muda ao encontrar a gata falante Luna. Usando o Broche de Transformação guardado em seu inventário, Bunny se transforma em Sailor Moon e lidera as Guardiãs ao lado das Fadas de Magix contra Queen Beryl, as Trix e Galática.',
};

const AMI_SAILOR_MERCURY_DOSSIER: GalleryDossier = {
  name: 'Ami Mizuno / Sailor Mercury',
  title: 'Guardiã da Água e da Sabedoria',
  affiliation: 'Tóquio / Guardiãs Lunares',
  combatStyle: 'Água, Névoa e Análise Tática · Suporte e Médio Alcance',
  description:
    'A mente mais brilhante das Guardiãs Lunares e melhor amiga de Bunny. Calma, gentil e altamente estratégica, Ami utiliza sua inteligência excepcional para detectar distorções dimensionais, analisar pontos fracos dos inimigos e proteger a equipe com névoa e rajadas de água.',
};

const MAKOTO_SAILOR_JUPITER_DOSSIER: GalleryDossier = {
  name: 'Makoto Kino / Sailor Jupiter',
  title: 'Guardiã do Trovão e da Coragem',
  affiliation: 'Tóquio / Guardiãs Lunares',
  combatStyle: 'Relâmpagos, Natureza & Força Física · Linha de Frente e Médio Alcance',
  description:
    'Estudante transferida para a Escola Juuban com força física impressionante e um coração protetor. Leal e determinada, Makoto canaliza o poder dos trovões e das plantas para defender suas amigas na linha de frente contra o Reino Sombrio, as Trix e Galática.',
};

const MINAKO_SAILOR_VENUS_DOSSIER: GalleryDossier = {
  name: 'Minako Aino / Sailor Vênus (Sailor V)',
  title: 'Guardiã do Amor e da Beleza',
  affiliation: 'Tóquio / Guardiãs Lunares',
  combatStyle: 'Luz Dourada, Feixes Estelares & Correntes de Amor · Médio/Longo Alcance',
  description:
    'A primeira guerreira a despertar em Tóquio ao lado de seu parceiro Artemis, atuando inicialmente sob a identidade mascarada da lendária Sailor V. Ao se reunir com as outras Guardiãs e as Winx no Crown Arcade, Minako deixa a máscara de lado e assume seu verdadeiro posto como Sailor Vênus.',
};

const STELLA_DOSSIER: GalleryDossier = {
  name: 'Stella',
  title: 'Fada do Sol Reluzente (Magic Winx)',
  affiliation: 'Solária / Alfea — Clube das Winx',
  combatStyle: 'Luz Solar & Rajadas de Energia · Médio/Longo Alcance e Área',
  description:
    'Princesa herdeira de Solária e melhor amiga de Bloom. Otimista e radiante, canaliza o poder do sol e das estrelas através do seu Anel de Solária (Cetro Solar) para iluminar a batalha e proteger suas aliadas.',
};

const MAMORU_TUXEDO_MASK_DOSSIER: GalleryDossier = {
  name: 'Mamoru Chiba / Tuxedo Mask (Príncipe Endymion)',
  title: 'Protetor da Terra & Guardião Mascarado',
  affiliation: 'Tóquio / Reino da Terra (Milênio de Prata)',
  combatStyle:
    'Rosas Carmesim, Bengala Telescópica & Apoio Tático · Médio Alcance e Interrupção',
  description:
    'Um estudante universitário de Tóquio aparentemente reservado que guarda o alter ego do misterioso Tuxedo Mask e a herança ancestral do Príncipe Endymion. Sem precisar de nenhum artefato, ele se transforma automaticamente através de visões e da ressonância com a energia da Terra sempre que Sailor Moon está em perigo, surgindo para arremessar suas rosas vermelhas e proteger ambos os mundos.',
};

const TECNA_DOSSIER: GalleryDossier = {
  name: 'Tecna',
  title: 'Fada da Tecnologia (Magic Winx)',
  affiliation: 'Zênite / Alfea — Clube das Winx',
  combatStyle:
    'Barreiras Digitais, Feixes de Energia & Análise · Defesa e Médio Alcance',
  description:
    'Vinda do reino tecnológico de Zênite, Tecna analisa cada combate com lógica precisa. Seus escudos digitais e feixes energéticos são fundamentais para conter anomalias dimensionais e proteger o grupo.',
};

const GALLERY_DOSSIERS: Record<string, GalleryDossier> = {
  galaxia: {
    name: 'Galática',
    title: 'Soberana do Vazio Dimensional',
    affiliation: 'Dimensões Interdimensionais / Aliança Sombria',
    combatStyle: 'Energia Cósmica Sombria · Longo Alcance e Área',
    description:
      'Uma entidade cósmica de poder avassalador obcecada pelo controle absoluto da Esfera Galáctica. Ao romper as barreiras entre Tóquio e a Dimensão Mágica, Galática forjou uma aliança perigosa com Queen Beryl e as Trix, mergulhando os dois mundos na crise da Destruição de Dimensões.',
  },
  bunny_civil: BUNNY_SAILOR_MOON_DOSSIER,
  sailor_moon: BUNNY_SAILOR_MOON_DOSSIER,
  ami_civil: AMI_SAILOR_MERCURY_DOSSIER,
  sailor_mercury: AMI_SAILOR_MERCURY_DOSSIER,
  makoto_civil: MAKOTO_SAILOR_JUPITER_DOSSIER,
  sailor_jupiter: MAKOTO_SAILOR_JUPITER_DOSSIER,
  sailor_v: MINAKO_SAILOR_VENUS_DOSSIER,
  sailor_venus: MINAKO_SAILOR_VENUS_DOSSIER,
  minako_civil: MINAKO_SAILOR_VENUS_DOSSIER,
  mamoru_civil: MAMORU_TUXEDO_MASK_DOSSIER,
  tuxedo_mask: MAMORU_TUXEDO_MASK_DOSSIER,
  beryl: {
    name: 'Queen Beryl',
    title: 'Rainha do Reino Sombrio',
    affiliation: 'Reino Sombrio',
    combatStyle:
      'Magia Negra, Energia de Metalia & Invocação de Youmas · Longo Alcance',
    description:
      'Governante implacável do Reino Sombrio que serve à entidade maligna Metalia e busca drenar a energia da Terra para conquistar o Cristal de Prata. Ao cruzar caminhos com Galática e as Trix, expandiu suas forças pelas fendas dimensionais entre Tóquio e Magix.',
  },
  icy: {
    name: 'Icy',
    title: 'Bruxa do Gelo (As Trix)',
    affiliation: 'Torre Nebulosa / As Trix',
    combatStyle: 'Gelo Cortante & Rajadas Glaciais · Médio/Longo Alcance',
    description:
      'A fria e calculista líder do trio de bruxas de Torre Nebulosa. Obcecada em roubar a Chama do Dragão de Bloom e dominar a Dimensão Mágica, Icy usa tempestades de gelo para congelar e deter qualquer adversário.',
  },
  darcy: {
    name: 'Darcy',
    title: 'Bruxa das Trevas e das Ilusões (As Trix)',
    affiliation: 'Torre Nebulosa / As Trix',
    combatStyle:
      'Ilusões Ópticas, Hipnose & Trevas · Controle e Longo Alcance',
    description:
      'Manipuladora e estrategista das Trix, especialista em enganar os sentidos de suas vítimas com sombras, multiplicações ilusórias e rajadas de energia escura.',
  },
  stormy: {
    name: 'Stormy',
    title: 'Bruxa das Tempestades e dos Raios (As Trix)',
    affiliation: 'Torre Nebulosa / As Trix',
    combatStyle:
      'Ciclones, Ventos Cortantes & Relâmpagos · Área e Longo Alcance',
    description:
      'A mais explosiva e impetuosa das Trix. Invoca furacões, ventos cortantes e descargas elétricas devastadoras para arrasar o campo de batalha.',
  },
  mega_trix: {
    name: 'Megatrix',
    title: 'Fusão Suprema das Trix',
    affiliation: 'Torre Nebulosa / Aliança Sombria',
    combatStyle:
      'Gelo, Trevas e Tempestades Combinados · Poder Colossal em Área',
    description:
      'A forma monstruosa e suprema resultante da fusão entre Icy, Darcy e Stormy, potencializada no crossover pela energia da Esfera Galáctica. Reunindo gelo absoluto, ilusões sombrias e tempestades cataclísmicas em um único corpo, é a maior ameaça mágica enfrentada pelas Guardiãs e pelas Winx.',
  },
  bloom_winx: {
    name: 'Bloom',
    title: 'Fada da Chama do Dragão (Magic Winx)',
    affiliation: 'Gardênia (Terra) / Alfea — Clube das Winx',
    combatStyle:
      'Fogo Ancestral & Rajadas Ígneas · Médio/Longo Alcance e Alto Dano',
    description:
      'Uma garota criada na Terra que descobriu guardar a Chama do Dragão, a centelha mágica primordial que criou toda a Dimensão Mágica. Corajosa e determinada, lidera as Winx ao lado de Sailor Moon para salvar os dois mundos.',
  },
  stella_civil: STELLA_DOSSIER,
  stella_winx: STELLA_DOSSIER,
  tecna_civil: TECNA_DOSSIER,
  tecna_winx: TECNA_DOSSIER,
  flora_winx: {
    name: 'Flora',
    title: 'Fada da Natureza (Magic Winx)',
    affiliation: 'Linphea / Alfea — Clube das Winx',
    combatStyle:
      'Vinhas, Pétalas & Escudos Botânicos · Controle de Área e Suporte',
    description:
      'Gentil, serena e ligada a toda forma de vida, Flora vem do reino florido de Linphea. Invoca vinhas espinhosas, tempestades de pétalas e barreiras botânicas para prender inimigos e restaurar o equilíbrio.',
  },
  musa_winx: {
    name: 'Musa',
    title: 'Fada da Música (Magic Winx)',
    affiliation: 'Melodia / Alfea — Clube das Winx',
    combatStyle:
      'Ondas Sonoras, Acordes Protetores & Sinfonias · Área e Suporte',
    description:
      'Originária do reino musical de Melodia, Musa converte ritmos e sentimentos em ondas sonoras mágicas que desorientam os oponentes e fortalecem o espírito das aliadas.',
  },
  sailor_mars: {
    name: 'Sailor Mars (Rei Hino)',
    title: 'Guardiã do Fogo e da Paixão',
    affiliation: 'Templo Hikawa — Guerreiras Sailor',
    combatStyle: 'Talismãs Ofuda & Chamas Sagradas · Alto Dano e Área 3×3',
    description:
      'Sacerdotisa do Templo Hikawa que despertou com a caneta vermelha de Marte entregue por Luna. Combina exorcismo espiritual com chamas intensas para purificar as Sementes das Trevas.',
  },
  jadeite: {
    name: 'Jadeite (Semente Implantada)',
    title: 'Um dos Quatro Reis Celestiais',
    affiliation: 'Reino das Trevas',
    combatStyle: 'Relâmpagos Violeta & Tempestade das Trevas',
    description:
      'Comandante sombrio que invadiu o Templo Hikawa usando uma Semente das Trevas implantada no peito e o Minotauro de Magix.',
  },
  minotauro_magix: {
    name: 'Minotauro de Magix',
    title: 'Fera Corrompida pela Semente',
    affiliation: 'Fenda Dimensional de Magix',
    combatStyle: 'Investida Sombria & Esmagamento Sísmico',
    description:
      'Fera colossal trazida pela fenda dimensional e fortalecida pela energia violeta da Semente das Trevas.',
  },
  knut: {
    name: 'Knut',
    title: 'Ogro das Trix',
    affiliation: 'Torre Nebulosa / As Trix',
    combatStyle: 'Tanque Corpo a Corpo · Clava Pesada & Impacto Sísmico',
    description:
      'Ogro grandalhão e atrapalhado a serviço das Trix que sempre avança para bloquear a linha de frente com sua clava, absorvendo golpes e desferindo impactos devastadores.',
  },
  dark_specter: {
    name: 'Youmas (Espectros Sombrios)',
    title: 'Flanqueadores da Fenda Dimensional',
    affiliation: 'Reino das Trevas / Fenda de Magix',
    combatStyle: 'Ataques Sombrios à Distância · Priorizam Alvos Feridos',
    description:
      'Sombras encapuzadas invocadas pelas forças sombrias de Beryl e das Trix. Patrulham o Parque, a Floresta Negra e os arredores da Torre Nebulosa em busca de heroínas vulneráveis.',
  },
  troll_pantano: {
    name: 'Troll do Pântano Negro',
    title: 'Bruto Musgoso · Tanque',
    affiliation: 'Floresta Negra · Dimensão Mágica',
    combatStyle: 'Pancada de Lama, Rugido Tóxico & Impacto Sísmico',
    description:
      'Criatura corpulenta coberta de musgo e contaminada por um cristal violeta no ombro. Patrulha a Floresta Negra liberando névoa tóxica e socando o chão em área.',
  },
  gargula_torre: {
    name: 'Gárgula da Torre Nebulosa',
    title: 'Sentinela Alada · Arcanista',
    affiliation: 'Torre Nebulosa · As Trix',
    combatStyle: 'Garra de Pedra, Olhar Arcano & Mergulho Nebuloso',
    description:
      'Estátua animada por runas sombrias que patrulha os arredores do portão selado da Torre Nebulosa, combinando alta mobilidade aérea com descargas violetas.',
  },
  guardiao_pantano: {
    name: 'Guardião Corrompido do Pântano',
    title: 'Chefe Ancestral da Floresta',
    affiliation: 'Floresta Negra · Núcleo Violeta',
    combatStyle: 'Chicote de Vinha Sombria, Erupção de Raízes & Núcleo Violeta',
    description:
      'Antigo espírito arbóreo corrompido por um núcleo roxo no peito. Guarda o fundo da clareira da Floresta Negra antes da ponte que leva à Torre Nebulosa.',
  },
  nephrite: {
    name: 'Nephrite (Semente Implantada)',
    title: 'Segundo dos Quatro Reis Celestiais',
    affiliation: 'Reino das Trevas · Capítulo 5',
    combatStyle: 'Mago Estelar Sombrio · Estrela das Trevas, Constelação Maldita & Julgamento',
    description:
      'General elegante e implacável do Reino das Trevas despertado pela Semente das Trevas implantada no peito. Lê constelações malignas para localizar e tentar roubar o Anel de Solária no Pátio de Alfea.',
  },
  sky: {
    name: 'Sky',
    title: 'Paladino · Espada de Luz',
    affiliation: 'Especialistas da Fonte Rubra',
    combatStyle: 'Espada de Energia Azul · Ataque Equilibrado & Cura Real',
    description:
      'Líder dos Especialistas da Fonte Rubra e príncipe de Eraklyon. Desbloqueado permanentemente ao concluir o Desafio da Arena da Fonte Rubra.',
  },
  brandon: {
    name: 'Brandon',
    title: 'Tanque Espadachim',
    affiliation: 'Especialistas da Fonte Rubra',
    combatStyle: 'Espada de Energia Verde · Defesa & Varredura Esmeralda',
    description:
      'Escudeiro carismático e resistente que segura a linha de frente com sua espada de energia verde. Desbloqueado ao vencer a Arena da Fonte Rubra.',
  },
  timmy: {
    name: 'Timmy',
    title: 'Atirador / Suporte Tech',
    affiliation: 'Especialistas da Fonte Rubra',
    combatStyle: 'Pistola de Plasma & Holograma Tático · Alcance & Buffs',
    description:
      'Estrategista brilhante dos Especialistas que combina disparos de plasma e scanners holográficos para neutralizar inimigos. Desbloqueado na Arena da Fonte Rubra.',
  },
  riven: {
    name: 'Riven',
    title: 'Assassino Ágil',
    affiliation: 'Especialistas da Fonte Rubra',
    combatStyle: 'Bumerangue de Energia Violeta · Críticos & Mobilidade',
    description:
      'Duelista ágil e impetuoso armado com energia violeta de alto dano crítico. Desbloqueado permanentemente ao concluir o Desafio da Arena da Fonte Rubra.',
  },
  mirta: {
    name: 'Mirta',
    title: 'Ilusionista · Bruxa-Fada de Controle',
    affiliation: 'Torre Nebulosa / Alfea (Aliada Secreta)',
    combatStyle: 'Ilusões, Névoa de Confusão & Transmutação de Abóbora · Controle Tático',
    description:
      'Aprendiz gentil de Torre Nebulosa que sonha em se tornar fada. Avisou as Winx e as Sailors sobre a emboscada na Câmara do Coração, acabou transformada em abóbora por Icy e é desbloqueada como aliada jogável secreta por missão secundária (Nv. 5 com 1ª habilidade liberada).',
  },
  zoisite: {
    name: 'Zoisite (Semente Implantada)',
    title: 'Terceiro dos Quatro Reis Celestiais · Chefe do Cap. 7',
    affiliation: 'Reino das Trevas · Capítulo 7',
    combatStyle: 'Pétalas Negras, Furacão de Sombra & Juízo das Trevas · Área e Debuff',
    description:
      'Comandante sombrio de uniforme esmeralda com uma Semente das Trevas implantada no peito. Embosca as heroínas na Câmara do Coração da Torre Nebulosa ao lado de Icy para capturar os Cristais Arco-Íris.',
  },
  kunzite: {
    name: 'Kunzite (Semente Implantada)',
    title: 'General Supremo · Reservado para os Cap. 8–9',
    affiliation: 'Reino das Trevas · Quatro Reis Celestiais',
    combatStyle: 'Esfera do Abismo, Lâmina Dimensional & Aniquilação das Trevas',
    description:
      'O mais poderoso dos Quatro Reis Celestiais do Reino das Trevas. Aparece em uma silhueta ameaçadora no desfecho do Capítulo 7 e aguarda o confronto decisivo nos Capítulos 8 e 9.',
  },
};

const PREVIEW_MOODS: Array<{ mood: PortraitMood; label: string }> = [
  { mood: 'neutral', label: 'Neutro' },
  { mood: 'battle', label: 'Batalha' },
  { mood: 'damage', label: 'Choque' },
  { mood: 'cutin', label: 'Cut-In' },
];

const SpritePreview: React.FC<{
  templateId: string;
  animState: SpriteAnimState;
}> = ({ templateId, animState }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [assetTick, setAssetTick] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const slot = CHARACTER_ASSETS[templateId] ?? CHARACTER_ASSETS.galaxia;
    let elapsed = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;

      const processed = slot.spriteBundle
        ? getProcessedCharacterAssets(templateId, slot.spriteBundle)
        : null;

      if (templateId === 'classroom_haruna') {
        const sheet3a = getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL);
        if (sheet3a) {
          ctx.imageSmoothingEnabled = true;
          const poseImg =
            animState === 'angry'
              ? sheet3a.haruna.angry
              : animState === 'talk'
              ? sheet3a.haruna.explaining
              : sheet3a.haruna.idle;
          const ratio = poseImg.width / Math.max(1, poseImg.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.drawImage(
            poseImg,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (
        templateId === 'sailor_mars' ||
        templateId === 'musa_winx' ||
        templateId === 'jadeite' ||
        templateId === 'minotauro_magix'
      ) {
        const isBoss = templateId === 'jadeite' || templateId === 'minotauro_magix';
        const frames = getProcessedGreenScreenGridFrames(
          isBoss ? 'hikawa_bosses' : 'hikawa_heroes',
          isBoss ? HIKAWA_TEMPLE_ASSETS.bossesSheetUrl : HIKAWA_TEMPLE_ASSETS.heroesSheetUrl,
          isBoss ? 2 : 4,
          4,
          true
        );
        const row =
          templateId === 'sailor_mars'
            ? 1
            : templateId === 'musa_winx'
            ? 3
            : templateId === 'jadeite'
            ? 0
            : 1;
        const col =
          animState === 'walk'
            ? 1
            : animState === 'cast'
            ? 2
            : animState === 'melee'
            ? 3
            : 0;
        const f = frames?.[row * 4 + col];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (
        templateId === 'troll_pantano' ||
        templateId === 'gargula_torre' ||
        templateId === 'guardiao_pantano'
      ) {
        const frames = getProcessedGreenScreenGridFrames(
          'magix_monsters',
          MAGIX_MONSTERS_ASSETS.sheetUrl,
          3,
          4,
          true
        );
        const row =
          templateId === 'troll_pantano'
            ? 0
            : templateId === 'gargula_torre'
            ? 1
            : 2;
        const col =
          animState === 'walk'
            ? Math.floor(elapsed * 2) % 2
            : animState === 'cast'
            ? 2
            : animState === 'melee'
            ? 3
            : 0;
        const f = frames?.[row * 4 + col];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (templateId === 'nephrite' || templateId === 'tuxedo_mask') {
        const frames = getProcessedGreenScreenCustomRectFrames(
          'chapter5_sheet',
          CHAPTER5_ASSETS.sheetUrl,
          CHAPTER5_SPRITE_RECTS,
          true
        );
        const base = templateId === 'nephrite' ? 0 : 4;
        const col =
          animState === 'walk'
            ? Math.floor(elapsed * 2) % 2
            : animState === 'cast'
            ? 2
            : animState === 'melee'
            ? 3
            : 0;
        const f = frames?.[base + col];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (templateId === 'mirta') {
        const frames = getProcessedGreenScreenGridFrames(
          'ch7_mirta',
          CHAPTER7_ASSETS.mirtaSheetUrl,
          3,
          4,
          true
        );
        const frameIdx =
          animState === 'walk'
            ? 2 * 4 + 1
            : animState === 'cast'
            ? 2 * 4 + 2
            : animState === 'melee'
            ? 2 * 4 + 3
            : animState === 'guard'
            ? 1 * 4 + 0
            : animState === 'damage'
            ? 1 * 4 + 2
            : animState === 'defeat'
            ? 0 * 4 + 3
            : 2 * 4 + 0;
        const f = frames?.[frameIdx];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (templateId === 'zoisite' || templateId === 'kunzite') {
        const frames = getProcessedGreenScreenCustomRectFrames(
          'ch7_generals',
          CHAPTER7_ASSETS.generalsSheetUrl,
          CHAPTER7_GENERALS_RECTS,
          true
        );
        const base = templateId === 'zoisite' ? 0 : 4;
        const col =
          animState === 'walk'
            ? Math.floor(elapsed * 2) % 2
            : animState === 'cast'
            ? 2
            : animState === 'melee'
            ? 3
            : 0;
        const f = frames?.[base + col];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (isSpecialistId(templateId)) {
        const frames = getProcessedGreenScreenGridFrames(
          'specialists_combat_4x4',
          ALFEA_SPECIALISTS_ASSETS.specialistsCombat4x4Url,
          4,
          4,
          false,
          true
        );
        const pose =
          animState === 'walk'
            ? Math.floor(elapsed * 2.2) % 2 === 0
              ? 'walk'
              : 'run'
            : animState === 'cast'
            ? 'skill_cast'
            : animState === 'melee'
            ? 'attack'
            : 'walk';
        const f = frames?.[resolveSpecialistCombatFrameIndex(templateId, pose)];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (templateId === 'knut' || templateId === 'dark_specter') {
        const frames = getProcessedCh4GridFrames(
          templateId === 'knut' ? 'ch4_knut_battle' : 'ch4_specter_battle',
          templateId === 'knut'
            ? CH4_SCENE1_ASSETS.knutBattleUrl
            : CH4_SCENE1_ASSETS.darkSpecterBattleUrl,
          templateId === 'knut' ? 3 : 2,
          templateId === 'knut' ? 3 : 2
        );
        const f = frames?.[animState === 'melee' || animState === 'cast' ? Math.min(frames.length - 1, 1) : 0];
        if (f) {
          const ratio = f.width / Math.max(1, f.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            f,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (processed) {
        const frame = resolveCharacterFrame(
          processed,
          animState,
          animState === 'walk' ? 'right' : 'down',
          elapsed
        );
        const drawW = 78;
        const drawH = 73;
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height - 6);
        if (frame.flipX) ctx.scale(-1, 1);
        const anchorScaleX = drawW / processed.frameWidth;
        const anchorScaleY = drawH / processed.frameHeight;
        ctx.drawImage(
          frame.canvas,
          -processed.anchorX * anchorScaleX,
          -processed.anchorY * anchorScaleY,
          drawW,
          drawH
        );
        ctx.restore();
      } else {
        const sheet = getCharacterSpriteSheet(templateId);
        const cfg = slot.spriteConfig;
        const spec = cfg.animations[animState] ?? cfg.animations.idle;
        const col = Math.floor(elapsed * spec.fps) % spec.frames;
        const sx = cfg.margin + col * (cfg.frameWidth + cfg.spacing);
        const sy = cfg.margin + spec.row * (cfg.frameHeight + cfg.spacing);

        ctx.drawImage(
          sheet,
          sx,
          sy,
          cfg.frameWidth,
          cfg.frameHeight,
          0,
          0,
          canvas.width,
          canvas.height
        );
      }

      elapsed += 0.16;
    };

    draw();
    const timer = window.setInterval(draw, 160);
    return () => window.clearInterval(timer);
  }, [templateId, animState, assetTick]);

  return (
    <canvas
      ref={canvasRef}
      width={84}
      height={84}
      className="w-16 h-16 sm:w-20 sm:h-20 pixelated rounded-xl bg-[#090C1C] border border-purple-300/30 shrink-0"
    />
  );
};

const ArtifactFrameCanvas: React.FC<{
  artifact: GalleryArtifact;
  frameIndex: number | 'auto';
  sizeClass?: string;
  canvasSize?: number;
}> = ({ artifact, frameIndex, sizeClass = 'w-20 h-20 sm:w-24 sm:h-24', canvasSize = 128 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [assetTick, setAssetTick] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let step = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const frames = getProcessedCh4GridFrames(
        artifact.assetKey,
        artifact.sheetUrl,
        artifact.rows,
        artifact.cols,
        ARTIFACT_PROCESS_OPTS
      );
      if (!frames || frames.length === 0) return;
      const idx =
        frameIndex === 'auto'
          ? step % frames.length
          : Math.min(frames.length - 1, Math.max(0, frameIndex));
      const frame = frames[idx];
      if (!frame) return;
      const pad = Math.round(canvas.width * 0.06);
      const maxW = canvas.width - pad * 2;
      const maxH = canvas.height - pad * 2;
      const scale = Math.min(maxW / Math.max(1, frame.width), maxH / Math.max(1, frame.height));
      const dw = frame.width * scale;
      const dh = frame.height * scale;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      step += 1;
    };

    draw();
    if (frameIndex !== 'auto') return;
    const timer = window.setInterval(draw, 950);
    return () => window.clearInterval(timer);
  }, [artifact, frameIndex, assetTick]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasSize}
      height={canvasSize}
      className={`${sizeClass} pixelated block`}
    />
  );
};

export const CharacterGalleryModal: React.FC<CharacterGalleryModalProps> = ({
  onClose,
  sailorVenusAwakened = false,
}) => {
  const allCharacters: Unit[] = [
    createGalaxiaUnit(),
    createMegaTrixBoss(),
    ...createPrologueBattleEnemies(),
    createBerylUnit(),
    createBunnyCivilUnit(),
    createSailorMoonUnit(),
    createBloomWinxUnit(),
    createFairyStellaUnit(),
    createFloraWinxUnit(),
    createSailorMarsUnit(),
    createMusaWinxUnit(),
    createLunaUnit(),
    createIkukoUnit(),
    {
      id: 'npc_classroom_haruna',
      templateId: 'classroom_haruna',
      name: 'Professora Haruna',
      title: 'Professora · Escola Juuban',
      series: 'Sailor Moon',
      faction: 'ally',
      x: 0,
      y: 0,
      renderX: 0,
      renderY: 0,
      hp: 80,
      maxHp: 80,
      mp: 30,
      maxMp: 30,
      atk: 8,
      mag: 10,
      def: 8,
      res: 10,
      mov: 3,
      spd: 10,
      hasMoved: false,
      hasActed: false,
      animState: 'idle',
      animTimer: 0,
      direction: 'down',
      hitFlashTimer: 0,
      lore: 'Professora dedicada da turma de Bunny na Escola Juuban. Rigorosa com atrasos e notas baixas, mas acolhedora com alunas novas como Stella.',
      skills: [],
    },
    createAmiCivilUnit(),
    createSailorMercuryUnit(),
    createTecnaCivilUnit(),
    createTecnaWinxUnit(),
    createMakotoCivilUnit(),
    createSailorJupiterUnit(),
    createSailorVUnit(2, 2, sailorVenusAwakened),
    createMamoruCivilUnit(),
    createZenithDroneUnit(1, 7, 1),
    createZenithRobotUnit(1, 8, 2),
    createJadeiteBossUnit(),
    createMinotauroBossUnit(),
    createKnutUnit(),
    createDarkSpecterUnit('gallery_dark_specter', 0, 0),
    createTrollPantanoUnit('gallery_troll_pantano', 0, 0),
    createGargulaTorreUnit('gallery_gargula_torre', 0, 0),
    createGuardiaoPantanoUnit('gallery_guardiao_pantano', 0, 0),
    createTuxedoMaskUnit('gallery_tuxedo_mask', 0, 0, 6, true),
    createNephriteUnit('gallery_nephrite', 0, 0, 7),
    createSkyUnit(0, 0),
    createBrandonUnit(0, 0),
    createTimmyUnit(0, 0),
    createRivenUnit(0, 0),
    createMirtaUnit('gallery_mirta', 0, 0, 5),
    createZoisiteUnit('gallery_zoisite', 0, 0, 9),
    createKunziteUnit('gallery_kunzite', 0, 0, 11),
  ];

  const [activeTab, setActiveTab] = useState<'characters' | 'artifacts'>('characters');
  const [selectedId, setSelectedId] = useState(allCharacters[0].id);
  const [selectedArtifactId, setSelectedArtifactId] = useState(GALLERY_ARTIFACTS[0].id);
  const [artifactFrameMode, setArtifactFrameMode] = useState<number | 'auto'>('auto');
  const [previewPose, setPreviewPose] = useState<SpriteAnimState>('idle');
  const [previewMood, setPreviewMood] = useState<PortraitMood>('neutral');
  const current =
    allCharacters.find((c) => c.id === selectedId) ?? allCharacters[0];
  const currentArtifact =
    GALLERY_ARTIFACTS.find((a) => a.id === selectedArtifactId) ?? GALLERY_ARTIFACTS[0];
  const currentDossier = GALLERY_DOSSIERS[current.templateId];
  const displayName = currentDossier?.name ?? current.name;
  const displayTitle = currentDossier?.title ?? current.title;
  const hasPortraitGrid =
    Boolean(
      (CHARACTER_ASSETS[current.templateId] ?? CHARACTER_ASSETS.galaxia).portraitGridUrl
    ) ||
    current.templateId === 'zenith_drone' ||
    current.templateId === 'zenith_robot';

  return (
    <div
      className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-[clamp(6px,1.5cqh,16px)]"
      role="dialog"
      aria-modal="true"
      aria-label="Galeria"
    >
      <div className="w-full max-w-[min(896px,95cqw)] max-h-[92cqh] rounded-2xl bg-[#0B0F26] border border-amber-300/40 shadow-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-2.5 border-b border-slate-700/70">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base sm:text-xl font-bold text-amber-200 truncate leading-tight">
              {activeTab === 'characters' ? 'Galeria de Personagens' : 'Galeria · Artefatos'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 truncate leading-tight">
              {activeTab === 'characters'
                ? 'Elenco Dimensional · Retratos HD e Sprites'
                : 'Artefatos & Relíquias · Itens da História'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0 rounded-xl bg-[#070A1B] border border-slate-700/70 p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('characters')}
              className={`min-h-[30px] sm:min-h-[34px] px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                activeTab === 'characters'
                  ? 'bg-amber-400 text-[#080B1A]'
                  : 'text-slate-300 hover:text-amber-100'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Personagens</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('artifacts')}
              className={`min-h-[30px] sm:min-h-[34px] px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                activeTab === 'artifacts'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-300 hover:text-purple-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Artefatos</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar galeria"
            className="min-h-[34px] min-w-[34px] sm:min-h-[38px] sm:min-w-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {activeTab === 'artifacts' ? (
          <div className="flex-1 grid grid-cols-12 overflow-hidden min-h-0">
            {/* Lista lateral de artefatos */}
            <div className="col-span-4 border-r border-slate-700/70 overflow-y-auto p-2 sm:p-3 space-y-1.5">
              <div className="px-1 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-purple-300/90">
                Artefatos / Relíquias
              </div>
              {GALLERY_ARTIFACTS.map((artifact) => {
                const active = artifact.id === currentArtifact.id;
                return (
                  <button
                    key={artifact.id}
                    type="button"
                    onClick={() => {
                      setSelectedArtifactId(artifact.id);
                      setArtifactFrameMode('auto');
                    }}
                    className={`w-full min-h-[44px] px-2 sm:px-2.5 py-1.5 rounded-xl border text-left transition-colors flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-purple-500/20 border-purple-300 text-purple-100'
                        : 'bg-[#101634] hover:bg-[#171F48] border-slate-700/50 text-slate-200'
                    }`}
                  >
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#080B1C] border border-purple-300/35 flex items-center justify-center shrink-0 overflow-hidden">
                      <ArtifactFrameCanvas
                        artifact={artifact}
                        frameIndex={0}
                        sizeClass="w-8 h-8 sm:w-10 sm:h-10"
                        canvasSize={64}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] sm:text-sm font-bold truncate">
                        {artifact.name}
                      </div>
                      <div className="text-[11px] sm:text-xs text-slate-300 truncate">
                        Relíquia
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Ficha detalhada do artefato */}
            <div className="col-span-8 min-w-0 overflow-y-auto overflow-x-hidden p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2.5 sm:gap-4 min-w-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 border-purple-300/60 bg-[radial-gradient(circle_at_50%_50%,rgba(168,85,247,0.22),#080B1C_72%)] flex items-center justify-center shrink-0 overflow-hidden shadow-[0_0_20px_rgba(168,85,247,0.22)]">
                  <ArtifactFrameCanvas
                    artifact={currentArtifact}
                    frameIndex={artifactFrameMode}
                    sizeClass="w-22 h-22 sm:w-26 sm:h-26"
                    canvasSize={160}
                  />
                </div>
                <div className="flex-1 w-full min-w-0 space-y-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-amber-100 break-words leading-tight">
                      {currentArtifact.name}
                    </h3>
                    <p className="text-[12.5px] sm:text-sm text-purple-200 break-words leading-snug">
                      {currentArtifact.category}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setArtifactFrameMode('auto')}
                      className={`px-2 py-1 rounded text-[11px] sm:text-xs font-semibold border cursor-pointer ${
                        artifactFrameMode === 'auto'
                          ? 'bg-amber-400 text-[#080B1A] border-amber-200'
                          : 'bg-[#12183A] text-slate-200 border-slate-600 hover:border-amber-300/60'
                      }`}
                    >
                      Ciclo (3×1)
                    </button>
                    {currentArtifact.frameLabels.map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setArtifactFrameMode(idx)}
                        className={`px-2 py-1 rounded text-[11px] sm:text-xs font-semibold border cursor-pointer ${
                          artifactFrameMode === idx
                            ? 'bg-purple-500 text-white border-purple-300'
                            : 'bg-[#12183A] text-slate-200 border-slate-600 hover:border-purple-300/60'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Prévia dos 3 quadros recortados (3×1) */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                {currentArtifact.frameLabels.map((label, idx) => {
                  const selected = artifactFrameMode === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setArtifactFrameMode(idx)}
                      className={`rounded-xl p-1.5 sm:p-2 border flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-purple-500/20 border-purple-300'
                          : 'bg-[#090C1C] border-slate-700/70 hover:border-purple-300/50'
                      }`}
                    >
                      <ArtifactFrameCanvas
                        artifact={currentArtifact}
                        frameIndex={idx}
                        sizeClass="w-12 h-12 sm:w-16 sm:h-16"
                        canvasSize={112}
                      />
                      <span className="text-[10.5px] sm:text-xs font-semibold text-slate-200 truncate max-w-full">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Ficha completa do artefato */}
              <div className="rounded-xl bg-[#101532] border border-purple-300/35 p-2.5 sm:p-3 space-y-2 min-w-0">
                <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-purple-300">
                  Ficha do Artefato
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 text-[12px] sm:text-[13px] min-w-0">
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0">
                    <span className="text-slate-400 font-semibold">Nome: </span>
                    <span className="text-amber-100 font-semibold break-words">
                      {currentArtifact.name}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0">
                    <span className="text-slate-400 font-semibold">Categoria: </span>
                    <span className="text-purple-200 font-semibold break-words">
                      {currentArtifact.category}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0 sm:col-span-2">
                    <span className="text-slate-400 font-semibold">Portadora / Alvo: </span>
                    <span className="text-rose-200 font-medium break-words">
                      {currentArtifact.bearer}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-2 text-[12.5px] sm:text-[13.5px] leading-relaxed min-w-0">
                  <span className="text-slate-400 font-semibold">Descrição: </span>
                  <span className="text-slate-100 break-words">
                    &ldquo;{currentArtifact.description}&rdquo;
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#070A18] border border-slate-800 px-3 py-2 text-[11.5px] sm:text-[12.5px] text-slate-300 break-words">
                Slot de Asset (3×1 sem fundo):{' '}
                <span className="font-mono-nums text-amber-200">
                  {currentArtifact.registryRef}
                </span>{' '}
                em <span className="text-slate-200">src/config/assetRegistry.ts</span>
              </div>
            </div>
          </div>
        ) : (
        <div className="flex-1 grid grid-cols-12 overflow-hidden min-h-0">
          {/* Lista lateral de seleção */}
          <div className="col-span-4 border-r border-slate-700/70 overflow-y-auto p-2 sm:p-3 space-y-1">
            {allCharacters.map((char) => {
              const active = char.id === current.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(char.id);
                    setPreviewPose('idle');
                    setPreviewMood('neutral');
                  }}
                  className={`w-full min-h-[40px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 rounded-xl border text-left transition-colors flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'bg-amber-400/15 border-amber-300 text-amber-100'
                      : 'bg-[#101634] hover:bg-[#171F48] border-slate-700/50 text-slate-200'
                  }`}
                >
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg overflow-hidden border border-white/20 shrink-0">
                    <PortraitAvatar
                      templateId={char.templateId}
                      name={char.name}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] sm:text-sm font-bold truncate">
                      {char.name}
                    </div>
                    <div className="text-[12px] sm:text-[13px] text-slate-300 truncate">
                      {char.series} · {char.faction === 'ally' ? 'Aliada' : 'Inimiga'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detalhes do personagem selecionado */}
          <div className="col-span-8 min-w-0 overflow-y-auto overflow-x-hidden p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
            <div className="flex flex-col sm:flex-row items-start gap-2.5 sm:gap-4 min-w-0">
              <div className="flex flex-row sm:flex-col items-center gap-2 sm:gap-1.5 w-full sm:w-auto shrink-0">
                <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-amber-300/60 bg-[#080B1C] shrink-0">
                  <PortraitAvatar
                    templateId={current.templateId}
                    name={displayName}
                    mood={previewMood}
                  />
                </div>
                {hasPortraitGrid && (
                  <div className="grid grid-cols-2 gap-1 flex-1 sm:flex-none sm:w-28 min-w-0">
                    {PREVIEW_MOODS.map((m) => {
                      const label =
                        current.templateId === 'mega_trix'
                          ? m.mood === 'neutral'
                            ? 'Curiosa'
                            : m.mood === 'battle'
                            ? 'Calma'
                            : m.mood === 'damage'
                            ? 'Defensiva'
                            : 'Raios'
                          : current.templateId === 'darcy' ||
                            current.templateId === 'icy' ||
                            current.templateId === 'stormy'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Batalha'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Suprema'
                          : current.templateId === 'beryl'
                          ? m.mood === 'neutral'
                            ? 'Boas-vindas'
                            : m.mood === 'battle'
                            ? 'Plano'
                            : m.mood === 'damage'
                            ? 'Séria'
                            : 'Triunfo'
                          : current.templateId === 'bunny_civil'
                          ? m.mood === 'neutral'
                            ? 'Alegre'
                            : m.mood === 'battle'
                            ? 'Desespero'
                            : m.mood === 'damage'
                            ? 'Surpresa'
                            : 'Decidida'
                          : current.templateId === 'luna'
                          ? m.mood === 'neutral'
                            ? 'Curiosa'
                            : m.mood === 'battle'
                            ? 'Brava'
                            : m.mood === 'damage'
                            ? 'Assustada'
                            : 'Chamando'
                          : current.templateId === 'ikuko'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Brava'
                            : m.mood === 'damage'
                            ? 'Surpresa'
                            : 'Acenando'
                          : current.templateId === 'ami_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Analisando'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Determinada'
                          : current.templateId === 'classroom_haruna'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Brava'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Explicando'
                          : current.templateId === 'tecna_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'PDA'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Determinada'
                          : current.templateId === 'makoto_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Bentô'
                            : m.mood === 'damage'
                            ? 'Assustada'
                            : 'Caneta Júpiter'
                          : current.templateId === 'mamoru_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutro'
                            : m.mood === 'battle'
                            ? 'Amigável'
                            : m.mood === 'damage'
                            ? 'Pensativo'
                            : 'Sério'
                          : current.templateId === 'sailor_moon' ||
                            current.templateId === 'bloom_winx' ||
                            current.templateId === 'stella_winx' ||
                            current.templateId === 'flora_winx' ||
                            current.templateId === 'sailor_mercury' ||
                            current.templateId === 'tecna_winx' ||
                            current.templateId === 'sailor_jupiter' ||
                            current.templateId === 'sailor_v' ||
                            current.templateId === 'sailor_venus' ||
                            current.templateId === 'minako_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? current.templateId === 'sailor_jupiter'
                              ? 'Relâmpagos'
                              : 'Batalha'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Cut-In Suprema'
                          : m.label;
                      return (
                        <button
                          key={m.mood}
                          type="button"
                          onClick={() => setPreviewMood(m.mood)}
                          className={`px-1.5 py-1 rounded text-[11px] sm:text-[12px] font-semibold cursor-pointer border truncate min-w-0 ${
                            previewMood === m.mood
                              ? 'bg-amber-400 text-[#080B1A] border-amber-200'
                              : 'bg-[#12183A] text-slate-200 border-slate-600 hover:border-amber-300/60'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex-1 w-full min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-amber-100 break-words leading-tight">
                      {displayName}
                    </h3>
                    <p className="text-[12.5px] sm:text-sm text-purple-200 break-words leading-snug">
                      {displayTitle} · {current.series}
                    </p>
                  </div>
                  <SpritePreview
                    templateId={current.templateId}
                    animState={previewPose}
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {(current.templateId === 'bunny_civil'
                    ? [
                        { state: 'idle' as const, label: 'Idle' },
                        { state: 'walk' as const, label: 'Andar' },
                        { state: 'stair_slip' as const, label: 'Escorregão' },
                        { state: 'stair_roll' as const, label: 'Rolando' },
                        { state: 'stair_land' as const, label: 'Queda' },
                        { state: 'dizzy' as const, label: 'Tonta' },
                      ]
                    : current.templateId === 'luna'
                    ? [
                        { state: 'idle' as const, label: 'Sentada' },
                        { state: 'walk' as const, label: 'Andar' },
                        { state: 'cheer' as const, label: 'Feliz' },
                        { state: 'surprised' as const, label: 'Susto' },
                        { state: 'talk' as const, label: 'Falando' },
                      ]
                    : current.templateId === 'ami_civil'
                    ? [
                        { state: 'idle' as const, label: 'Idle' },
                        { state: 'walk' as const, label: 'Andar' },
                        { state: 'talk' as const, label: 'Computador' },
                        { state: 'surprised' as const, label: 'Susto' },
                        { state: 'cheer' as const, label: 'Caneta' },
                        { state: 'sit' as const, label: 'Agachar' },
                      ]
                    : current.templateId === 'ikuko'
                    ? [
                        { state: 'idle' as const, label: 'Frente' },
                        { state: 'walk' as const, label: 'Perfil' },
                        { state: 'angry' as const, label: 'Brava' },
                        { state: 'cheer' as const, label: 'Acenando' },
                        { state: 'cook' as const, label: 'Fogão' },
                      ]
                    : current.templateId === 'classroom_haruna'
                    ? [
                        { state: 'idle' as const, label: 'Normal' },
                        { state: 'talk' as const, label: 'Explicando' },
                        { state: 'angry' as const, label: 'Brava' },
                      ]
                    : current.templateId === 'tecna_civil' ||
                      current.templateId === 'makoto_civil' ||
                      current.templateId === 'mamoru_civil'
                    ? [
                        { state: 'idle' as const, label: 'Frente' },
                        { state: 'walk' as const, label: 'Andar' },
                      ]
                    : PREVIEW_POSES
                  ).map((p) => (
                    <button
                      key={p.state}
                      type="button"
                      onClick={() => setPreviewPose(p.state)}
                      className={`px-2.5 py-1 rounded text-[12px] sm:text-[13px] font-semibold border cursor-pointer ${
                        previewPose === p.state
                          ? 'bg-purple-500 text-white border-purple-300'
                          : 'bg-[#12183A] text-slate-200 border-slate-600 hover:border-purple-300/60'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {currentDossier ? (
              <div className="rounded-xl bg-[#101532] border border-amber-300/35 p-2.5 sm:p-3 space-y-2 min-w-0">
                <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300">
                  Ficha da Personagem
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 text-[12px] sm:text-[13px] min-w-0">
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0">
                    <span className="text-slate-400 font-semibold">Nome: </span>
                    <span className="text-amber-100 font-semibold break-words">
                      {currentDossier.name}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0">
                    <span className="text-slate-400 font-semibold">Título: </span>
                    <span className="text-purple-200 font-semibold break-words">
                      {currentDossier.title}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0">
                    <span className="text-slate-400 font-semibold">Afiliação: </span>
                    <span className="text-rose-200 font-medium break-words">
                      {currentDossier.affiliation}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-1.5 min-w-0">
                    <span className="text-slate-400 font-semibold">Estilo de Combate: </span>
                    <span className="text-sky-200 font-medium break-words">
                      {currentDossier.combatStyle}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-[#0A0E24] border border-slate-700/70 px-2.5 py-2 text-[12.5px] sm:text-[13.5px] leading-relaxed min-w-0">
                  <span className="text-slate-400 font-semibold">Descrição: </span>
                  <span className="text-slate-100 break-words">
                    &ldquo;{currentDossier.description}&rdquo;
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[13px] sm:text-[14.5px] text-slate-200 leading-relaxed break-words">
                {current.lore}
              </p>
            )}

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-center font-mono-nums">
              {[
                ['HP', current.maxHp],
                ['MP', current.maxMp],
                ['ATQ', current.atk],
                ['MAG', current.mag],
                ['MOV', current.mov],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="rounded-lg bg-[#12183A] border border-slate-600/70 py-1.5"
                >
                  <div className="text-[12px] sm:text-[13px] font-semibold text-slate-300">{label}</div>
                  <div className="text-[15px] sm:text-base font-bold text-amber-200">{val}</div>
                </div>
              ))}
            </div>

            <div>
              <h4 className="text-[13.5px] sm:text-sm font-bold text-slate-200 mb-2">
                Habilidades Mágicas ({current.skills.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {current.skills.map((sk, idx) => (
                  <div
                    key={sk.id}
                    className={`rounded-xl px-3 py-2.5 border ${
                      idx === 3 && sk.isSupreme
                        ? 'bg-[#1A1530] border-amber-300/75 shadow-[0_0_12px_rgba(250,204,21,0.2)]'
                        : 'bg-[#111634] border-slate-700/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[13.5px] sm:text-sm font-bold text-amber-100 truncate">
                          {sk.name}
                        </span>
                        {idx === 3 && sk.isSupreme && (
                          <span className="text-[10.5px] font-extrabold tracking-wide px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-300 border border-amber-300/60 shrink-0 leading-none">
                            SUPREMA
                          </span>
                        )}
                      </div>
                      <span className="text-[12.5px] sm:text-[13px] font-mono-nums font-semibold text-sky-300 shrink-0">
                        {sk.mpCost} MP · Alc {sk.minRange}-{sk.maxRange}
                        {sk.aoeRadius ? ` · ${sk.aoeRadius * 2 + 1}x${sk.aoeRadius * 2 + 1}` : ''}
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-200/90 mt-1 leading-snug">
                      {sk.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#070A18] border border-slate-800 px-3.5 py-2.5 text-[12.5px] sm:text-[13px] text-slate-300">
              Slot de Asset Customizável:{' '}
              <span className="font-mono-nums text-amber-200">
                CHARACTER_ASSETS.{current.templateId}
              </span>{' '}
              em <span className="text-slate-200">src/config/assetRegistry.ts</span>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
