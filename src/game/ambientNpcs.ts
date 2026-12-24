import type { OverworldMapId } from './overworldData';

export type AmbientNpcCharacterId =
  | 'alfea_student_a'
  | 'alfea_student_b'
  | 'cloud_witch_a'
  | 'cloud_witch_b'
  | 'red_fountain_cadet'
  | 'magix_citizen_m'
  | 'juuban_schoolgirl'
  | 'tokyo_civilian_m';

export interface AmbientNpcSpriteCell {
  row: number;
  idleCol: number;
  walkCol: number;
  /** Natural facing direction of the sprite artwork on the 4x4 sheet */
  naturalFacing: 'left' | 'right';
}

/**
 * Exact 4x4 cell map for the attached ambient NPC green-screen sprite sheet:
 * Each row holds 2 distinct characters × 2 frames (Idle, Walk step).
 */
export const AMBIENT_NPC_CELLS: Record<AmbientNpcCharacterId, AmbientNpcSpriteCell> = {
  alfea_student_a: { row: 0, idleCol: 0, walkCol: 1, naturalFacing: 'right' },
  alfea_student_b: { row: 0, idleCol: 2, walkCol: 3, naturalFacing: 'right' },
  cloud_witch_a: { row: 1, idleCol: 0, walkCol: 1, naturalFacing: 'right' },
  cloud_witch_b: { row: 1, idleCol: 2, walkCol: 3, naturalFacing: 'right' },
  red_fountain_cadet: { row: 2, idleCol: 0, walkCol: 1, naturalFacing: 'right' },
  magix_citizen_m: { row: 2, idleCol: 2, walkCol: 3, naturalFacing: 'right' },
  juuban_schoolgirl: { row: 3, idleCol: 0, walkCol: 1, naturalFacing: 'right' },
  tokyo_civilian_m: { row: 3, idleCol: 2, walkCol: 3, naturalFacing: 'right' },
};

export interface AmbientNpcDef {
  id: string;
  mapId: OverworldMapId;
  character: AmbientNpcCharacterId;
  name: string;
  labelColor: string;
  displayHeight: number;
  /** Soft patrol route — always kept strictly clear of doors, warps & mission triggers */
  waypoints: ReadonlyArray<{ x: number; y: number }>;
  speed: number;
  pauseSeconds: number;
  phaseOffset: number;
  /** Short ambient lines cycled in the compact speech bubble on interaction */
  lines: readonly string[];
}

export const AMBIENT_NPCS: readonly AmbientNpcDef[] = [
  // ===== PÁTIO DE ALFEA =====
  {
    id: 'amb_alfea_patio_a',
    mapId: 'patio_alfea',
    character: 'alfea_student_a',
    name: 'Amaryl',
    labelColor: '#F9A8D4',
    displayHeight: 74,
    waypoints: [
      { x: 458, y: 492 },
      { x: 545, y: 492 },
      { x: 545, y: 548 },
      { x: 458, y: 548 },
    ],
    speed: 44,
    pauseSeconds: 1.6,
    phaseOffset: 0,
    lines: [
      'Ouvi dizer que o Baile de Alfea e o Torneio Mágico vão ser incríveis este ano!',
      'A Diretora Faragonda falou em treinar a magia de convergência com novas aliadas!',
    ],
  },
  {
    id: 'amb_alfea_patio_b',
    mapId: 'patio_alfea',
    character: 'alfea_student_b',
    name: 'Francis',
    labelColor: '#7DD3FC',
    displayHeight: 74,
    waypoints: [
      { x: 742, y: 530 },
      { x: 822, y: 530 },
      { x: 822, y: 472 },
      { x: 742, y: 472 },
    ],
    speed: 40,
    pauseSeconds: 1.8,
    phaseOffset: 2.3,
    lines: [
      'Quando as fadas combinam suas auras em convergência, até a magia sombria recua!',
      'As fontes de Alfea brilham ainda mais perto do dia do Grande Baile.',
    ],
  },

  // ===== SALÃO PRINCIPAL DE ALFEA =====
  {
    id: 'amb_alfea_salao_a',
    mapId: 'salao_alfea',
    character: 'alfea_student_a',
    name: 'Aluna de Alfea',
    labelColor: '#F9A8D4',
    displayHeight: 74,
    waypoints: [
      { x: 356, y: 318 },
      { x: 468, y: 318 },
    ],
    speed: 38,
    pauseSeconds: 2.0,
    phaseOffset: 0.7,
    lines: [
      'O Baile com os Especialistas da Fonte Rubra está chegando!',
      'Você viu o emblema brilhando no centro? Ele responde à magia de convergência!',
    ],
  },
  {
    id: 'amb_alfea_salao_b',
    mapId: 'salao_alfea',
    character: 'alfea_student_b',
    name: 'Fada Estudante',
    labelColor: '#6EE7B7',
    displayHeight: 74,
    waypoints: [
      { x: 808, y: 318 },
      { x: 928, y: 318 },
    ],
    speed: 40,
    pauseSeconds: 1.9,
    phaseOffset: 1.5,
    lines: [
      'Dizem que o Torneio das Fadas vai testar trabalho em equipe e feitiços de luz!',
      'A Sala de Poções fica ali à direita se precisar revisar dano físico e mágico.',
    ],
  },

  // ===== PRAÇA CENTRAL DE MAGIX =====
  {
    id: 'amb_magix_citizen_1',
    mapId: 'praca_magix',
    character: 'magix_citizen_m',
    name: 'Cidadão de Magix',
    labelColor: '#67E8F9',
    displayHeight: 76,
    waypoints: [
      { x: 432, y: 318 },
      { x: 432, y: 422 },
      { x: 492, y: 422 },
      { x: 492, y: 318 },
    ],
    speed: 46,
    pauseSeconds: 1.5,
    phaseOffset: 0.2,
    lines: [
      'Os monstros da Floresta Negra estão agitados esta semana… cuidado na estrada sul!',
      'A água da Fonte de Cristal está sempre revigorando quem passa pela praça.',
    ],
  },
  {
    id: 'amb_magix_citizen_2',
    mapId: 'praca_magix',
    character: 'alfea_student_b',
    name: 'Visitante de Magix',
    labelColor: '#A5F3FC',
    displayHeight: 74,
    waypoints: [
      { x: 860, y: 318 },
      { x: 1020, y: 318 },
      { x: 1020, y: 368 },
      { x: 860, y: 368 },
    ],
    speed: 42,
    pauseSeconds: 1.7,
    phaseOffset: 3.1,
    lines: [
      'Ouvi rumores de Trolls e de um Guardião sombrio rondando a Floresta Negra!',
      'Ainda bem que temos as fadas de Alfea e as Guardiãs protegendo Magix.',
    ],
  },

  // ===== RUAS DE JUUBAN =====
  {
    id: 'amb_juuban_girl',
    mapId: 'ruas_juuban',
    character: 'juuban_schoolgirl',
    name: 'Estudante de Juuban',
    labelColor: '#93C5FD',
    displayHeight: 74,
    waypoints: [
      { x: 455, y: 292 },
      { x: 710, y: 292 },
    ],
    speed: 48,
    pauseSeconds: 1.6,
    phaseOffset: 0.4,
    lines: [
      'As pétalas de cerejeira ficam lindas de noite perto do Templo Hikawa!',
      'Vou passar no Crown Arcade depois do estudo para ver os novos prêmios.',
    ],
  },
  {
    id: 'amb_juuban_visitor',
    mapId: 'ruas_juuban',
    character: 'tokyo_civilian_m',
    name: 'Morador de Tóquio',
    labelColor: '#BFDBFE',
    displayHeight: 76,
    waypoints: [
      { x: 565, y: 398 },
      { x: 742, y: 398 },
      { x: 742, y: 505 },
      { x: 565, y: 505 },
    ],
    speed: 44,
    pauseSeconds: 1.8,
    phaseOffset: 2.0,
    lines: [
      'O letreiro neon do Crown Arcade está brilhando ainda mais forte hoje!',
      'Dizem que o parque a leste tem uma luz azul estranha perto do lago…',
    ],
  },

  // ===== PARQUE DE TÓQUIO =====
  {
    id: 'amb_park_girl',
    mapId: 'parque_portal_tokyo',
    character: 'juuban_schoolgirl',
    name: 'Garota do Parque',
    labelColor: '#93C5FD',
    displayHeight: 74,
    waypoints: [
      { x: 185, y: 245 },
      { x: 270, y: 245 },
      { x: 270, y: 455 },
      { x: 185, y: 455 },
    ],
    speed: 42,
    pauseSeconds: 1.9,
    phaseOffset: 1.1,
    lines: [
      'As cerejeiras do parque combinam tão bem com o brilho da lua sobre o lago.',
      'Não cheguei perto do círculo de pedras a leste… ele parece mágico!',
    ],
  },
  {
    id: 'amb_park_civilian',
    mapId: 'parque_portal_tokyo',
    character: 'tokyo_civilian_m',
    name: 'Caminhante',
    labelColor: '#CBD5E1',
    displayHeight: 76,
    waypoints: [
      { x: 215, y: 525 },
      { x: 300, y: 525 },
    ],
    speed: 36,
    pauseSeconds: 2.4,
    phaseOffset: 0.5,
    lines: [
      'Uma brisa calma dessas traz pétalas direto do lado do Templo Hikawa.',
      'A ponte central atravessa o lago direto para a parte leste do parque.',
    ],
  },

  // ===== TORRE NEBULOSA (ambient witches, clear of gargoyles & gates) =====
  {
    id: 'amb_tower_witch_ext',
    mapId: 'torre_nebulosa',
    character: 'cloud_witch_b',
    name: 'Bruxa da Torre',
    labelColor: '#C4B5FD',
    displayHeight: 76,
    waypoints: [
      { x: 438, y: 312 },
      { x: 522, y: 312 },
    ],
    speed: 36,
    pauseSeconds: 2.1,
    phaseOffset: 0.9,
    lines: [
      'Os braseiros roxos nunca se apagam na névoa da Torre Nebulosa…',
      'As Trix trancaram os portões principais com uma barreira antiga.',
    ],
  },

  // ===== CORREDOR ORGÂNICO DA TORRE NEBULOSA =====
  {
    id: 'amb_tower_corr_a',
    mapId: 'corredor_torre_nebulosa',
    character: 'cloud_witch_a',
    name: 'Aprendiz Lucy',
    labelColor: '#D8B4FE',
    displayHeight: 75,
    waypoints: [
      { x: 215, y: 335 },
      { x: 392, y: 335 },
    ],
    speed: 40,
    pauseSeconds: 1.9,
    phaseOffset: 0.3,
    lines: [
      'Só quero passar nas aulas de alquimia sem irritar a Icy outra vez!',
      'A escada verde ao norte leva direto ao Laboratório de Alquimia.',
    ],
  },
  {
    id: 'amb_tower_corr_b',
    mapId: 'corredor_torre_nebulosa',
    character: 'cloud_witch_b',
    name: 'Bruxa Veterana',
    labelColor: '#C084FC',
    displayHeight: 75,
    waypoints: [
      { x: 845, y: 468 },
      { x: 1025, y: 468 },
    ],
    speed: 38,
    pauseSeconds: 2.0,
    phaseOffset: 2.4,
    lines: [
      'O portal roxo à direita vibra com o poder da Câmara do Coração.',
    ],
  },

  // ===== FONTE RUBRA =====
  {
    id: 'amb_rf_cadet_ext',
    mapId: 'fonte_rubra',
    character: 'red_fountain_cadet',
    name: 'Cadete',
    labelColor: '#7DD3FC',
    displayHeight: 76,
    waypoints: [
      { x: 365, y: 515 },
      { x: 505, y: 515 },
    ],
    speed: 46,
    pauseSeconds: 1.7,
    phaseOffset: 0.6,
    lines: [
      'Sky e Brandon estão sempre prontos para treinar novos recrutas na arena!',
      'A nave dos Especialistas está abastecida para a próxima missão em Magix.',
    ],
  },
  {
    id: 'amb_rf_cadet_int',
    mapId: 'interior_fonte_rubra',
    character: 'red_fountain_cadet',
    name: 'Especialista',
    labelColor: '#67E8F9',
    displayHeight: 76,
    waypoints: [
      { x: 1035, y: 315 },
      { x: 1035, y: 445 },
    ],
    speed: 42,
    pauseSeconds: 1.9,
    phaseOffset: 1.2,
    lines: [
      'A mesa holográfica atualiza os sinais da Torre Nebulosa em tempo real.',
      'Timmy calibrou os painéis de comando para monitorar toda a Dimensão Mágica.',
    ],
  },
];

export interface AmbientNpcLiveState {
  x: number;
  y: number;
  facing: 'left' | 'right';
  moving: boolean;
  frameCol: number;
  bobY: number;
}

/**
 * Deterministic looping patrol state from elapsed time `t` so ambient NPCs
 * never drift, block physics, or get stuck after tab backgrounding.
 */
export function computeAmbientNpcState(
  def: AmbientNpcDef,
  t: number
): AmbientNpcLiveState {
  const cell = AMBIENT_NPC_CELLS[def.character];
  const pts = def.waypoints;
  if (pts.length === 0) {
    return { x: 0, y: 0, facing: 'right', moving: false, frameCol: cell.idleCol, bobY: 0 };
  }
  if (pts.length === 1) {
    return {
      x: pts[0].x,
      y: pts[0].y,
      facing: 'right',
      moving: false,
      frameCol: cell.idleCol,
      bobY: Math.sin(t * 2.2 + def.phaseOffset) * 1.1,
    };
  }

  const segDurations: number[] = [];
  let totalCycle = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const moveDur = Math.max(0.25, dist / Math.max(10, def.speed));
    segDurations.push(moveDur);
    totalCycle += moveDur + def.pauseSeconds;
  }

  const cycleT = ((t + def.phaseOffset * 1.7) % totalCycle + totalCycle) % totalCycle;
  let cursor = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const moveDur = segDurations[i];
    if (cycleT < cursor + moveDur) {
      const f = (cycleT - cursor) / moveDur;
      const dx = b.x - a.x;
      const facing: 'left' | 'right' = dx < -0.5 ? 'left' : dx > 0.5 ? 'right' : 'right';
      const walkStep = Math.floor(t * 5.2 + def.phaseOffset) % 2 === 0;
      return {
        x: a.x + dx * f,
        y: a.y + (b.y - a.y) * f,
        facing,
        moving: true,
        frameCol: walkStep ? cell.walkCol : cell.idleCol,
        bobY: -Math.abs(Math.sin(t * 10.4 + def.phaseOffset)) * 2.4,
      };
    }
    cursor += moveDur;
    if (cycleT < cursor + def.pauseSeconds) {
      const prevA = pts[i];
      const nextB = pts[(i + 1) % pts.length];
      const dx = nextB.x - prevA.x;
      const facing: 'left' | 'right' = dx < -0.5 ? 'left' : 'right';
      return {
        x: b.x,
        y: b.y,
        facing,
        moving: false,
        frameCol: cell.idleCol,
        bobY: Math.sin(t * 2.2 + def.phaseOffset) * 1.1,
      };
    }
    cursor += def.pauseSeconds;
  }

  return {
    x: pts[0].x,
    y: pts[0].y,
    facing: 'right',
    moving: false,
    frameCol: cell.idleCol,
    bobY: Math.sin(t * 2.2 + def.phaseOffset) * 1.1,
  };
}

export function getAmbientNpcsForMap(mapId: OverworldMapId): AmbientNpcDef[] {
  return AMBIENT_NPCS.filter((n) => n.mapId === mapId);
}

/**
 * Draws a compact, non-intrusive speech bubble directly above an ambient NPC.
 */
export function drawAmbientSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  yTop: number,
  text: string,
  accentColor: string,
  alpha = 1
): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = 'bold 11.5px system-ui, sans-serif';

  // Simple word wrap up to ~220px wide
  const maxWidth = 228;
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);

  const lineH = 15;
  const padX = 10;
  const padY = 7;
  const contentW = Math.max(...lines.map((l) => ctx.measureText(l).width), 60);
  const bw = contentW + padX * 2;
  const bh = lines.length * lineH + padY * 2;
  const bx = Math.max(12, Math.min(1268 - bw, x - bw / 2));
  const by = Math.max(66, yTop - bh - 12);

  // Rounded pill bubble
  ctx.fillStyle = 'rgba(11, 15, 38, 0.94)';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  const r = 10;
  ctx.beginPath();
  ctx.moveTo(bx + r, by);
  ctx.lineTo(bx + bw - r, by);
  ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
  ctx.lineTo(bx + bw, by + bh - r);
  ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
  ctx.lineTo(bx + r, by + bh);
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
  ctx.lineTo(bx, by + r);
  ctx.quadraticCurveTo(bx, by, bx + r, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pointer tail
  const tailX = Math.max(bx + 14, Math.min(bx + bw - 14, x));
  ctx.fillStyle = 'rgba(11, 15, 38, 0.94)';
  ctx.beginPath();
  ctx.moveTo(tailX - 6, by + bh - 1);
  ctx.lineTo(tailX + 6, by + bh - 1);
  ctx.lineTo(tailX, by + bh + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tailX - 6, by + bh);
  ctx.lineTo(tailX, by + bh + 8);
  ctx.lineTo(tailX + 6, by + bh);
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, bx + padX, by + padY + idx * lineH);
  });
  ctx.restore();
}
