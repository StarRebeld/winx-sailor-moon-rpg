import { createDarkSpecterUnit } from './ch4Scene1';
import { createKunziteUnit } from './chapter7';
import { createGargulaTorreUnit } from './magixMonsters';
import type { Unit } from './types';

export const CHAPTER8_STAGE_KEY = 'winx_sm_ch8_stage_v1';
export const CHAPTER8_COMPLETED_KEY = 'winx_sm_ch8_done_v1';

export const CHAPTER8_TITLE =
  'Capítulo 8 — Os Sete Cristais Arco-Íris e a Ofensiva de Kunzite';
export const CHAPTER8_SUBTITLE = 'A Investida em Tóquio';

/**
 * Estágios da Parte 1 do Capítulo 8:
 * 0 = Capítulo 7 ainda não concluído (ou alerta inicial em Magix pendente)
 * 1 = Alerta de Luna, Artemis e Faragonda exibido em Magix; jogador viaja livremente até as Ruas de Juuban
 * 2 = Confronto com Kunzite nas Ruas de Juuban concluído; Seleção de Equipe pronta para a batalha 10×6
 * 3 = Reservado para a conclusão da Parte 2 do Capítulo 8
 */
export type Chapter8Stage = 0 | 1 | 2 | 3;

export function loadChapter8Stage(): Chapter8Stage {
  try {
    const raw = Number(localStorage.getItem(CHAPTER8_STAGE_KEY) ?? '0');
    if (!Number.isFinite(raw)) return 0;
    return Math.min(3, Math.max(0, Math.floor(raw))) as Chapter8Stage;
  } catch {
    return 0;
  }
}

export function saveChapter8Stage(stage: Chapter8Stage): void {
  try {
    const clamped = Math.min(3, Math.max(0, Math.floor(stage))) as Chapter8Stage;
    localStorage.setItem(CHAPTER8_STAGE_KEY, String(clamped));
    if (clamped >= 3) {
      localStorage.setItem(CHAPTER8_COMPLETED_KEY, 'true');
    }
  } catch {
    // ignore storage errors
  }
}

export function loadChapter8Completed(): boolean {
  try {
    return localStorage.getItem(CHAPTER8_COMPLETED_KEY) === 'true' || loadChapter8Stage() >= 3;
  } catch {
    return false;
  }
}

export type Chapter8SpeakerSide = 'left' | 'right' | 'center';

export type Chapter8Mood = 'alert' | 'determined' | 'menace' | 'summon' | 'ready';

export interface Chapter8DialogueLine {
  id: string;
  speaker: string;
  speakerRole: string;
  templateId: string;
  side: Chapter8SpeakerSide;
  mood: Chapter8Mood;
  text: string;
}

/**
 * Diálogo curto de alerta exibido em Magix após o Auto-Save silencioso do Capítulo 7.
 * Não teleporta o jogador — orienta a rota livre pelo Overworld até as Ruas de Juuban.
 */
export const CHAPTER8_MAGIX_ALERT_SCRIPT: readonly Chapter8DialogueLine[] = [
  {
    id: 'ch8_alert_1',
    speaker: 'Luna',
    speakerRole: 'Guia Celestial',
    templateId: 'luna',
    side: 'left',
    mood: 'alert',
    text: 'Atenção, meninas! Os sensores lunares dispararam um alerta urgente vindo de Tóquio: Kunzite iniciou uma ofensiva aberta pelos Sete Cristais Arco-Íris!',
  },
  {
    id: 'ch8_alert_2',
    speaker: 'Artemis',
    speakerRole: 'Gato Guardião de Vênus',
    templateId: 'artemis',
    side: 'left',
    mood: 'determined',
    text: 'A assinatura sombria dele se concentra no distrito de Juuban! Precisamos impedir que Kunzite reúna os Sete Cristais Arco-Íris antes que seja tarde.',
  },
  {
    id: 'ch8_alert_3',
    speaker: 'Diretora Faragonda',
    speakerRole: 'Diretora de Alfea',
    templateId: 'faragonda',
    side: 'right',
    mood: 'ready',
    text: 'Reúnam suas forças no Overworld sem pressa. Quando estiverem prontas, sigam até o Portal Dimensional na Praça Central de Magix, atravessem o Parque Dimensional de Tóquio e avancem até as Ruas de Juuban!',
  },
] as const;

/**
 * Cena de confronto disparada SOMENTE quando o jogador caminha pelo Overworld e entra em `ruas_juuban`
 * durante o Capítulo 8. Prepara o jogador para abrir a Seleção de Equipe.
 */
export const CHAPTER8_JUUBAN_CONFRONTATION_SCRIPT: readonly Chapter8DialogueLine[] = [
  {
    id: 'ch8_juuban_1',
    speaker: 'Kunzite',
    speakerRole: 'General Supremo · Reino das Trevas',
    templateId: 'kunzite',
    side: 'right',
    mood: 'menace',
    text: 'Finalmente apareceram... Eu estava esperando por vocês em Juuban! Sinto a ressonância dos Sete Cristais Arco-Íris vibrando bem sob estas ruas.',
  },
  {
    id: 'ch8_juuban_2',
    speaker: 'Kunzite',
    speakerRole: 'General Supremo · Reino das Trevas',
    templateId: 'kunzite',
    side: 'right',
    mood: 'menace',
    text: 'Jadeite, Nephrite e Zoisite caíram por culpa da sua luz insolente. Com minha capa branca e estas lâminas prateadas, eu vou vingar os três e tomar cada cristal!',
  },
  {
    id: 'ch8_juuban_3',
    speaker: 'Kunzite',
    speakerRole: 'General Supremo · Reino das Trevas',
    templateId: 'kunzite',
    side: 'right',
    mood: 'summon',
    text: 'Surjam, criaturas da fenda! Duas Gárgulas da Torre Nebulosa e dois Espectros Sombrios — tranquem Juuban na escuridão!',
  },
  {
    id: 'ch8_juuban_4',
    speaker: 'Tuxedo Mask',
    speakerRole: 'Cavalheiro do Luar',
    templateId: 'tuxedo_mask',
    side: 'left',
    mood: 'determined',
    text: 'Não enquanto eu estiver aqui, Kunzite! Os cidadãos de Tóquio e os Sete Cristais Arco-Íris não pertencem ao Reino das Trevas!',
  },
  {
    id: 'ch8_juuban_5',
    speaker: 'Sailor Moon',
    speakerRole: 'Guardiã da Lua',
    templateId: 'sailor_moon',
    side: 'left',
    mood: 'determined',
    text: 'Nós já vencemos seus aliados antes e vamos proteger Juuban de novo! Bloom, Tuxedo Mask — fiquem comigo!',
  },
  {
    id: 'ch8_juuban_6',
    speaker: 'Bloom',
    speakerRole: 'Fada da Chama do Dragão',
    templateId: 'bloom_winx',
    side: 'left',
    mood: 'ready',
    text: 'Chama do Dragão pronta! Vamos montar nossa equipe e deter Kunzite agora mesmo!',
  },
] as const;

/**
 * Monta a formação tática 10×6 da ofensiva de Kunzite nas Ruas de Juuban:
 * - Até 5 aliados escolhidos na esquerda (colunas 0–2)
 * - Inimigos à direita: Kunzite (Chefe, Lv. 11), 2 Gárgulas da Torre Nebulosa e 2 Espectros Sombrios
 *   em coordenadas únicas dentro do tabuleiro 10×6 (x: 0..9, y: 0..5).
 */
export function createChapter8BattleUnits(chosenAllies: Unit[]): Unit[] {
  const allySlots: ReadonlyArray<{ x: number; y: number }> = [
    { x: 1, y: 2 },
    { x: 1, y: 3 },
    { x: 2, y: 1 },
    { x: 2, y: 4 },
    { x: 0, y: 2 },
  ];

  const allies: Unit[] = chosenAllies.slice(0, 5).map((u, idx) => {
    const slot = allySlots[idx] ?? { x: 0, y: idx % 6 };
    return {
      ...u,
      x: slot.x,
      y: slot.y,
      renderX: slot.x,
      renderY: slot.y,
      direction: 'right',
      hasMoved: false,
      hasActed: false,
      animState: 'idle',
      animTimer: 0,
      hitFlashTimer: 0,
      statusEffects: [],
    };
  });

  const kunzite = createKunziteUnit('ch8_boss_kunzite', 8, 2, 11);
  kunzite.title = 'General Supremo · Ofensiva em Juuban';

  const gargulaTop = createGargulaTorreUnit('ch8_gargula_1', 7, 1);
  const gargulaBottom = createGargulaTorreUnit('ch8_gargula_2', 7, 4);

  const specterTop = createDarkSpecterUnit('ch8_specter_1', 6, 2);
  specterTop.name = 'Espectro Sombrio';
  specterTop.hp = 82;
  specterTop.maxHp = 82;
  specterTop.atk = 21;
  specterTop.def = 11;
  specterTop.res = 10;

  const specterBottom = createDarkSpecterUnit('ch8_specter_2', 6, 3);
  specterBottom.name = 'Espectro Sombrio';
  specterBottom.hp = 82;
  specterBottom.maxHp = 82;
  specterBottom.atk = 21;
  specterBottom.def = 11;
  specterBottom.res = 10;

  return [...allies, kunzite, gargulaTop, gargulaBottom, specterTop, specterBottom];
}
