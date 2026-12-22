import type { SolidFootBox } from './explorationPhysics';
import type { Vec2 } from './house25d';
import type { Unit } from './types';

export type TokyoPropKind =
  | 'signpost'
  | 'school_pillar'
  | 'crown_easel'
  | 'vending_machine'
  | 'mailbox_sakura'
  | 'bench_hydrant';

export type TokyoPropSceneId = '2a_tokyo' | '2e_escola' | '5a_centro';

export interface TokyoPropCellSpec {
  col: number;
  row: number;
  label: string;
}

export const TOKYO_PROPS_GRID = {
  cols: 3,
  rows: 2,
} as const;

export const TOKYO_PROP_CELLS: Record<TokyoPropKind, TokyoPropCellSpec> = {
  signpost: { col: 0, row: 0, label: 'Poste Direcional' },
  school_pillar: { col: 1, row: 0, label: 'Mural da Escola Juuban' },
  crown_easel: { col: 2, row: 0, label: 'Cavalete Neon Crown' },
  vending_machine: { col: 0, row: 1, label: 'Máquina de Refrigerantes' },
  mailbox_sakura: { col: 1, row: 1, label: 'Caixa Postal de Tóquio' },
  bench_hydrant: { col: 2, row: 1, label: 'Banco de Praça' },
};

export interface TokyoStreetPropDef {
  id: string;
  scene: TokyoPropSceneId;
  kind: TokyoPropKind;
  x: number;
  y: number;
  heightPx: number;
  interactive: boolean;
  interactRadius: number;
  standSpot: Vec2;
  solidBox: SolidFootBox;
  promptLabel?: string;
  speakerName?: string;
  speakerTitle?: string;
  dialogueText?: string;
  clickRadius?: number;
  clickCenterOffsetY?: number;
}

export const TOKYO_PROP_DIALOGUES = {
  signpost:
    'Placa de Juuban: ← Escola Municipal Juuban | → Centro Comercial & Fliperama Crown',
  school_pillar:
    "Escola Municipal Juuban — Mural: 'Bem-vindos ao novo semestre! Respeitem o horário das aulas.'",
  crown_easel:
    'Fliperama Crown → Divirta-se com o novo fliperama da Sailor V! (Aberto)',
  mailbox_sakura:
    'Caixa Postal de Tóquio — Correspondências da família Tsukino.',
  vending_heal: 'Você pegou um suco gelado de pêssego! +15 HP',
  vending_empty:
    'Você já pegou um suco gelado nesta visita. Volte depois para refrescar a equipe!',
} as const;

export const VENDING_MACHINE_HEAL_HP = 15;

export const TOKYO_STREET_PROPS: readonly TokyoStreetPropDef[] = [
  // === 2A / 2C: Rua das Cerejeiras ===
  {
    id: '2c_signpost',
    scene: '2a_tokyo',
    kind: 'signpost',
    x: 618,
    y: 472,
    heightPx: 86,
    interactive: true,
    interactRadius: 72,
    standSpot: { x: 618, y: 500 },
    solidBox: { minX: 604, maxX: 632, minY: 460, maxY: 474 },
    promptLabel: 'Ler Placa de Juuban',
    speakerName: 'Placa de Juuban',
    speakerTitle: 'Sinalização de Rua',
    dialogueText: TOKYO_PROP_DIALOGUES.signpost,
    clickRadius: 42,
    clickCenterOffsetY: -44,
  },
  {
    id: '2c_mailbox',
    scene: '2a_tokyo',
    kind: 'mailbox_sakura',
    x: 162,
    y: 678,
    heightPx: 74,
    interactive: true,
    interactRadius: 70,
    standSpot: { x: 196, y: 662 },
    solidBox: { minX: 139, maxX: 185, minY: 660, maxY: 680 },
    promptLabel: 'Ver Caixa Postal',
    speakerName: 'Caixa Postal',
    speakerTitle: 'Correspondência · Família Tsukino',
    dialogueText: TOKYO_PROP_DIALOGUES.mailbox_sakura,
    clickRadius: 40,
    clickCenterOffsetY: -36,
  },
  {
    id: '2c_vending',
    scene: '2a_tokyo',
    kind: 'vending_machine',
    x: 406,
    y: 668,
    heightPx: 82,
    interactive: true,
    interactRadius: 74,
    standSpot: { x: 376, y: 656 },
    solidBox: { minX: 386, maxX: 426, minY: 648, maxY: 670 },
    promptLabel: 'Máquina de Refrigerantes',
    speakerName: 'Máquina de Bebidas',
    speakerTitle: 'Sucos Gelados · Tóquio',
    clickRadius: 42,
    clickCenterOffsetY: -42,
  },
  {
    id: '2c_bench',
    scene: '2a_tokyo',
    kind: 'bench_hydrant',
    x: 282,
    y: 676,
    heightPx: 66,
    interactive: false,
    interactRadius: 0,
    standSpot: { x: 282, y: 676 },
    solidBox: { minX: 244, maxX: 320, minY: 654, maxY: 678 },
  },

  // === 2E: Portão da Escola Juuban ===
  {
    id: '2e_school_pillar',
    scene: '2e_escola',
    kind: 'school_pillar',
    x: 468,
    y: 426,
    heightPx: 92,
    interactive: true,
    interactRadius: 82,
    standSpot: { x: 508, y: 454 },
    solidBox: { minX: 432, maxX: 504, minY: 404, maxY: 428 },
    promptLabel: 'Ler Mural da Escola',
    speakerName: 'Escola Municipal Juuban',
    speakerTitle: 'Mural de Avisos',
    dialogueText: TOKYO_PROP_DIALOGUES.school_pillar,
    clickRadius: 50,
    clickCenterOffsetY: -46,
  },
  {
    id: '2e_vending',
    scene: '2e_escola',
    kind: 'vending_machine',
    x: 312,
    y: 486,
    heightPx: 84,
    interactive: true,
    interactRadius: 74,
    standSpot: { x: 312, y: 516 },
    solidBox: { minX: 292, maxX: 332, minY: 466, maxY: 488 },
    promptLabel: 'Máquina de Refrigerantes',
    speakerName: 'Máquina de Bebidas',
    speakerTitle: 'Sucos Gelados · Tóquio',
    clickRadius: 42,
    clickCenterOffsetY: -42,
  },
  {
    id: '2e_bench',
    scene: '2e_escola',
    kind: 'bench_hydrant',
    x: 186,
    y: 480,
    heightPx: 68,
    interactive: false,
    interactRadius: 0,
    standSpot: { x: 186, y: 480 },
    solidBox: { minX: 148, maxX: 224, minY: 458, maxY: 482 },
  },

  // === 5A: Centro Comercial / Fachada do Salão Crown ===
  {
    id: '5a_crown_easel',
    scene: '5a_centro',
    kind: 'crown_easel',
    x: 766,
    y: 462,
    heightPx: 76,
    interactive: true,
    interactRadius: 78,
    standSpot: { x: 766, y: 492 },
    solidBox: { minX: 746, maxX: 786, minY: 446, maxY: 464 },
    promptLabel: 'Ler Cavalete Crown',
    speakerName: 'Fliperama Crown',
    speakerTitle: 'Aviso Luminoso',
    dialogueText: TOKYO_PROP_DIALOGUES.crown_easel,
    clickRadius: 42,
    clickCenterOffsetY: -38,
  },
  {
    id: '5a_signpost',
    scene: '5a_centro',
    kind: 'signpost',
    x: 500,
    y: 446,
    heightPx: 86,
    interactive: true,
    interactRadius: 72,
    standSpot: { x: 500, y: 474 },
    solidBox: { minX: 486, maxX: 514, minY: 434, maxY: 448 },
    promptLabel: 'Ler Placa de Juuban',
    speakerName: 'Placa de Juuban',
    speakerTitle: 'Sinalização de Rua',
    dialogueText: TOKYO_PROP_DIALOGUES.signpost,
    clickRadius: 42,
    clickCenterOffsetY: -44,
  },
  {
    id: '5a_vending',
    scene: '5a_centro',
    kind: 'vending_machine',
    x: 1034,
    y: 508,
    heightPx: 84,
    interactive: true,
    interactRadius: 76,
    standSpot: { x: 998, y: 518 },
    solidBox: { minX: 1014, maxX: 1054, minY: 488, maxY: 510 },
    promptLabel: 'Máquina de Refrigerantes',
    speakerName: 'Máquina de Bebidas',
    speakerTitle: 'Sucos Gelados · Tóquio',
    clickRadius: 42,
    clickCenterOffsetY: -42,
  },
  {
    id: '5a_bench',
    scene: '5a_centro',
    kind: 'bench_hydrant',
    x: 320,
    y: 588,
    heightPx: 68,
    interactive: false,
    interactRadius: 0,
    standSpot: { x: 320, y: 588 },
    solidBox: { minX: 280, maxX: 360, minY: 564, maxY: 590 },
  },
];

export function isTokyoPropScene(scene: string | undefined): scene is TokyoPropSceneId {
  return scene === '2a_tokyo' || scene === '2e_escola' || scene === '5a_centro';
}

export function getTokyoPropsForScene(scene: TokyoPropSceneId): TokyoStreetPropDef[] {
  return TOKYO_STREET_PROPS.filter((p) => p.scene === scene);
}

export function getTokyoPropById(propId: string): TokyoStreetPropDef | null {
  return TOKYO_STREET_PROPS.find((p) => p.id === propId) ?? null;
}

export function getTokyoPropSolidBoxes(scene: TokyoPropSceneId): SolidFootBox[] {
  return getTokyoPropsForScene(scene).map((p) => p.solidBox);
}

export function findNearestInteractiveTokyoProp(
  scene: TokyoPropSceneId,
  footX: number,
  footY: number
): TokyoStreetPropDef | null {
  let best: TokyoStreetPropDef | null = null;
  let bestDist = Infinity;
  for (const prop of TOKYO_STREET_PROPS) {
    if (prop.scene !== scene || !prop.interactive) continue;
    const d = Math.hypot(footX - prop.x, footY - prop.y);
    if (d <= prop.interactRadius && d < bestDist) {
      bestDist = d;
      best = prop;
    }
  }
  return best;
}

export function findClickedTokyoProp(
  scene: TokyoPropSceneId,
  worldX: number,
  worldY: number
): TokyoStreetPropDef | null {
  let best: TokyoStreetPropDef | null = null;
  let bestDist = Infinity;
  for (const prop of TOKYO_STREET_PROPS) {
    if (prop.scene !== scene || !prop.interactive) continue;
    const cy = prop.y + (prop.clickCenterOffsetY ?? -prop.heightPx * 0.5);
    const r = prop.clickRadius ?? 44;
    const d = Math.hypot(worldX - prop.x, worldY - cy);
    if (d <= r && d < bestDist) {
      bestDist = d;
      best = prop;
    }
  }
  return best;
}

export interface VendingHealResult<T = Unit> {
  units: T[];
  healedCount: number;
  totalRestored: number;
}

export function applyVendingMachineHeal<
  T extends { faction: string; defeated?: boolean; hp: number; maxHp: number }
>(
  units: T[],
  healAmount = VENDING_MACHINE_HEAL_HP
): VendingHealResult<T> {
  let healedCount = 0;
  let totalRestored = 0;
  const next = units.map((u) => {
    if (u.faction !== 'ally' || u.defeated || u.hp <= 0) return u;
    const newHp = Math.min(u.maxHp, u.hp + healAmount);
    const gained = newHp - u.hp;
    if (gained > 0) {
      healedCount += 1;
      totalRestored += gained;
      return { ...u, hp: newHp };
    }
    return u;
  });
  return { units: next, healedCount, totalRestored };
}
