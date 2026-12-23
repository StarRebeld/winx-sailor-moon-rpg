import type { PortraitMood } from './types';

export const CH4_SCENE2_TITLE = 'CAPÍTULO 4 — CENA 2';
export const CH4_SCENE2_SUBTITLE = 'A Verdadeira Identidade: Nasce Sailor Vênus!';
export const CH4_SCENE2_NEXT_SCENE_TITLE = 'Capítulo 4 — Cena 3: Templo Hikawa';

export type Ch4Scene2Act = 1 | 2 | 3;

export type Ch4Scene2Effect =
  | 'scan_pulse'
  | 'door_open'
  | 'minako_enter'
  | 'cats_reunion'
  | 'remove_mask_flash'
  | 'venus_awakened'
  | 'hikawa_alert';

export interface Ch4Scene2Beat {
  id: string;
  act: Ch4Scene2Act;
  speakerId: string;
  speakerName: string;
  speakerTitle: string;
  mood: PortraitMood;
  text: string;
  effect?: Ch4Scene2Effect;
}

export const CH4_SCENE2_SCRIPT: Ch4Scene2Beat[] = [
  // ===== ATO 1 — REUNIÃO NA SALA SECRETA =====
  {
    id: 's2_a1_1',
    act: 1,
    speakerId: 'luna',
    speakerName: 'Luna',
    speakerTitle: 'Gata Guardiã da Lua',
    mood: 'neutral',
    text: 'Obrigada por virem depressa, meninas. Após o resgate de Mayumi Osaka no telhado noturno, as leituras da Esfera Galáctica dispararam nos terminais do Crown Arcade.',
    effect: 'scan_pulse',
  },
  {
    id: 's2_a1_2',
    act: 1,
    speakerId: 'tecna_civil',
    speakerName: 'Tecna',
    speakerTitle: 'Fada da Tecnologia',
    mood: 'battle',
    text: 'Os gráficos mostram três picos de energia cruzando Tóquio e a Dimensão Mágica. A fenda que Morga e Knut abriram deixou ecos dimensionais ativos perto do Templo Hikawa.',
  },
  {
    id: 's2_a1_3',
    act: 1,
    speakerId: 'ami_civil',
    speakerName: 'Ami Mizuno',
    speakerTitle: 'Guardiã da Água e da Sabedoria',
    mood: 'battle',
    text: 'Confirmo os cálculos da Tecna. Mas há outro detalhe: a energia dourada que estabilizou o telhado naquela noite é mais antiga que o despertar das outras Guardiãs.',
  },
  {
    id: 's2_a1_4',
    act: 1,
    speakerId: 'bunny_civil',
    speakerName: 'Bunny Tsukino',
    speakerTitle: 'Guardiã do Amor e da Justiça',
    mood: 'neutral',
    text: 'Você quer dizer... a Sailor V! Uau, eu sempre sonhei em conversar com ela cara a cara e pedir um autógrafo!',
  },
  {
    id: 's2_a1_5',
    act: 1,
    speakerId: 'bloom_civil',
    speakerName: 'Bloom',
    speakerTitle: 'Fada da Chama do Dragão',
    mood: 'neutral',
    text: 'Ela e a Flora salvaram a gente na hora certa lá no telhado! Se ela se juntar a nós, vamos ter muito mais chance contra as Trix, a Rainha Beryl e a Galática.',
  },
  {
    id: 's2_a1_6',
    act: 1,
    speakerId: 'makoto_civil',
    speakerName: 'Makoto Kino',
    speakerTitle: 'Guardiã do Trovão e da Coragem',
    mood: 'neutral',
    text: 'E eu prometi cozinhar um bentô especial para agradecer! Mas espera... alguém acabou de acionar o painel da passagem secreta!',
  },

  // ===== ATO 2 — CHEGADA DE MINAKO E ARTEMIS =====
  {
    id: 's2_a2_1',
    act: 2,
    speakerId: 'stella_civil',
    speakerName: 'Stella',
    speakerTitle: 'Fada do Sol Reluzente',
    mood: 'damage',
    text: 'Ué?! A porta metálica está abrindo sozinha! Será que outro monstro descobriu o esconderijo?!',
    effect: 'door_open',
  },
  {
    id: 's2_a2_2',
    act: 2,
    speakerId: 'minako_civil',
    speakerName: 'Minako Aino',
    speakerTitle: 'Estudante · Escola Shiba Koen',
    mood: 'neutral',
    text: 'Calma, pessoal! Nada de monstros por aqui... só eu mesma e um gato muito falante que insiste que estamos atrasados!',
    effect: 'minako_enter',
  },
  {
    id: 's2_a2_3',
    act: 2,
    speakerId: 'artemis',
    speakerName: 'Artemis',
    speakerTitle: 'Gato Guardião de Vênus',
    mood: 'neutral',
    text: 'Luna! Quanto tempo! Estávamos seguindo os rastros da Aliança Sombria desde a Inglaterra até os telhados de Tóquio.',
    effect: 'cats_reunion',
  },
  {
    id: 's2_a2_4',
    act: 2,
    speakerId: 'luna',
    speakerName: 'Luna',
    speakerTitle: 'Gata Guardiã da Lua',
    mood: 'cutin',
    text: 'Artemis! Que alívio ver você! Meninas, este é o meu antigo parceiro — e a garota ao lado dele é alguém que todas vocês já conhecem muito bem.',
  },
  {
    id: 's2_a2_5',
    act: 2,
    speakerId: 'flora_civil',
    speakerName: 'Flora',
    speakerTitle: 'Fada da Natureza',
    mood: 'neutral',
    text: 'Esse laço vermelho... e essa energia dourada tão gentil! Você é...',
  },
  {
    id: 's2_a2_6',
    act: 2,
    speakerId: 'artemis',
    speakerName: 'Artemis',
    speakerTitle: 'Gato Guardião de Vênus',
    mood: 'battle',
    text: 'Exatamente! Minako Aino é a verdadeira Sailor V — a primeira guerreira a despertar em Tóquio para vigiar as sombras antes mesmo da união do grupo.',
  },
  {
    id: 's2_a2_7',
    act: 2,
    speakerId: 'bunny_civil',
    speakerName: 'Bunny Tsukino',
    speakerTitle: 'Guardiã do Amor e da Justiça',
    mood: 'damage',
    text: 'EHHH?! A Sailor V é uma garota do ensino médio igual a gente?! E ainda por cima super estilosa!',
  },

  // ===== ATO 3 — FIM DA MÁSCARA: NASCE SAILOR VÊNUS =====
  {
    id: 's2_a3_1',
    act: 3,
    speakerId: 'minako_civil',
    speakerName: 'Minako Aino',
    speakerTitle: 'Guardiã do Amor e da Beleza',
    mood: 'cutin',
    text: 'Durante muito tempo precisei agir sozinha usando a máscara vermelha da Sailor V. Mas agora, olhando para vocês — Guardiãs e Fadas de Magix reunidas — não preciso mais me esconder.',
  },
  {
    id: 's2_a3_2',
    act: 3,
    speakerId: 'sailor_v',
    speakerName: 'Sailor V',
    speakerTitle: 'Último Ato da Máscara',
    mood: 'battle',
    text: 'Vou guardar esta máscara com carinho. Chegou a hora de assumir minha verdadeira identidade diante de todas!',
    effect: 'remove_mask_flash',
  },
  {
    id: 's2_a3_3',
    act: 3,
    speakerId: 'sailor_venus',
    speakerName: 'Sailor Vênus',
    speakerTitle: 'Guardiã do Amor e da Beleza',
    mood: 'neutral',
    text: 'Em nome do planeta Vênus, eu sou Sailor Vênus! A partir de hoje luto oficialmente ao lado de vocês — com meu Crescent Beam, V-Star Shower, Espelho Crescente e Venus Love-Me Chain!',
    effect: 'venus_awakened',
  },
  {
    id: 's2_a3_4',
    act: 3,
    speakerId: 'sailor_venus',
    speakerName: 'Sailor Vênus',
    speakerTitle: 'Guardiã do Amor e da Beleza',
    mood: 'battle',
    text: 'A propósito, Bunny... nada de choramingar nos treinos, tá? Nós vamos proteger Tóquio e a Dimensão Mágica juntas!',
  },
  {
    id: 's2_a3_5',
    act: 3,
    speakerId: 'tecna_civil',
    speakerName: 'Tecna',
    speakerTitle: 'Fada da Tecnologia',
    mood: 'battle',
    text: 'Atenção, equipe! Novo alerta crítico no mapa de Tóquio: uma forte anomalia espiritual e chamas sombrias acabaram de surgir no Templo Hikawa!',
    effect: 'hikawa_alert',
  },
  {
    id: 's2_a3_6',
    act: 3,
    speakerId: 'bloom_civil',
    speakerName: 'Bloom',
    speakerTitle: 'Fada da Chama do Dragão',
    mood: 'battle',
    text: 'Se o Templo Hikawa está em perigo, não podemos perder um segundo! Vamos lá — Guardiãs e Winx unidas!',
  },
  {
    id: 's2_a3_7',
    act: 3,
    speakerId: 'luna',
    speakerName: 'Luna',
    speakerTitle: 'Gata Guardiã da Lua',
    mood: 'neutral',
    text: 'Registro atualizado no Diário! Próximo destino desbloqueado: Capítulo 4 — Cena 3, no Templo Hikawa!',
  },
];

export const CH4_SCENE2_ACT_LABELS: Record<Ch4Scene2Act, string> = {
  1: 'Ato 1 · Reunião na Sala Secreta',
  2: 'Ato 2 · Chegada de Minako e Artemis',
  3: 'Ato 3 · Nasce Sailor Vênus!',
};
