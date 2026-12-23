import type { ClassroomNpcId, HarunaPose } from './types';

export interface ClassroomDialogueEntry {
  speakerName: string;
  speakerTitle: string;
  portraitMood: 'neutral' | 'battle' | 'damage';
  text: string;
  harunaPoseDuring?: HarunaPose;
}

/** Diálogos iniciais da Cena 3A — substitua aqui pelas falas finais do seu roteiro */
export const CLASSROOM_3A_DIALOGUES: Record<ClassroomNpcId, ClassroomDialogueEntry> = {
  haruna: {
    speakerName: 'Professora Haruna',
    speakerTitle: 'Sala de Aula · Escola Juuban',
    portraitMood: 'neutral',
    harunaPoseDuring: 'explaining',
    text: 'Bom dia, Bunny! Que bom que chegou a tempo hoje. Pode ir até o seu lugar perto da janela — já vamos começar a aula.',
  },
  naru: {
    speakerName: 'Naru Osaka',
    speakerTitle: 'Melhor Amiga · Colega de Classe',
    portraitMood: 'neutral',
    text: 'Ei, Bunny! Guardei a carteira perto da janela pra você... e olha, ainda tem uma carteira vazia logo ao lado!',
  },
  umino: {
    speakerName: 'Umino',
    speakerTitle: 'Colega de Classe',
    portraitMood: 'neutral',
    text: 'Ouvi dizer que pode chegar alguém novo na nossa turma hoje! Será que vai sentar naquela carteira vazia ali?',
  },
  stella: {
    speakerName: 'Stella',
    speakerTitle: 'Aluna Nova · Princesa de Solaria',
    portraitMood: 'neutral',
    text: 'Ufa, acho que quase entreguei o disfarce de "aluna de Gardênia"... Mas essa escola cheia de cerejeiras é tão tranquila! Obrigada por deixar eu sentar aqui, Bunny.',
  },
};
