import type { SolidFootBox, FootHitbox } from './explorationPhysics';
import type { ExplorationSceneId } from './types';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PolygonCollider {
  id: string;
  points: Vec2[];
  /** Base Y used for 2.5D depth sorting (higher Y = closer to viewer) */
  baseY?: number;
}

export interface InteractZoneRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Scene25DConfig {
  id:
    | '1a_quarto'
    | '1b_terreo'
    | '2a_tokyo'
    | '2d_praca'
    | '2e_escola'
    | '3a_sala'
    | '4b_zenite'
    | '3b_hall'
    | '3b_corredor_1f'
    | '3b_corredor_2f'
    | '3c_patio'
    | '3d_telhado'
    | '3e_sala_aula'
    | '5a_centro'
    | '5b_crown'
    | '5c_base';
  walkablePolygons: PolygonCollider[];
  solidPolygons: PolygonCollider[];
  cameraBounds: { minX: number; maxX: number; minY: number; maxY: number };
  cameraZoom: number;
  /** Optional A* pathfinding step size in px */
  navCellPx: number;
}

/**
 * Ray-casting point-in-polygon check (handles any convex or concave simple polygon).
 */
export function pointInPolygon(x: number, y: number, pts: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInRect(x: number, y: number, r: InteractZoneRect): boolean {
  return x >= r.minX && x <= r.maxX && y >= r.minY && y <= r.maxY;
}

/**
 * Pixel-space key coordinates for the two new 2.5D maps (1280x720 logical space).
 */
export const HOUSE_1A_COORDS = {
  /** Sleeping head aligned cleanly onto the pink bed's white pillow */
  sleepingHead: { x: 248, y: 292 },
  /** Alarm clock face on the nightstand */
  alarmClock: { x: 364, y: 260 },
  /** Floor anchor where Bunny stands right after waking up */
  wakeStandFoot: { x: 356, y: 428 },
  /** Wardrobe door overlay rect for open/close animation */
  wardrobeDoors: { x: 918, y: 140, w: 128, h: 146 },
  /** Upper staircase banister rendered as a foreground occlusion layer above Bunny */
  upperBanisterClip: { x: 910, y: 365, w: 250, h: 95, sortY: 454 },
  /** Camera focus while sleeping */
  sleepCamera: { x: 420, y: 350 },
  /** Interactive zones at foot level */
  wardrobeZone: { minX: 888, maxX: 1084, minY: 342, maxY: 420 } as InteractZoneRect,
  deskZone: { minX: 520, maxX: 704, minY: 348, maxY: 432 } as InteractZoneRect,
  bedZone: { minX: 280, maxX: 378, minY: 342, maxY: 540 } as InteractZoneRect,
  stairExitZone: { minX: 952, maxX: 1126, minY: 576, maxY: 650 } as InteractZoneRect,
};

export const HOUSE_1B_COORDS = {
  /** Top-left wooden staircase start (fall entrance at x ~ 22%, y ~ 24%) */
  stairStartFoot: { x: 282, y: 173 },
  /** Bottom landing after tumbling down stairs (x ~ 33%, y ~ 62%) */
  stairLandingFoot: { x: 422, y: 446 },
  /** Ikuko cooking beside the kitchen stove */
  ikukoStoveFoot: { x: 546, y: 354 },
  /** Ikuko stepping into the kitchen doorway to block return */
  ikukoBlockFoot: { x: 528, y: 362 },
  /** Toast plate center on the kitchen dining table */
  toastPlate: { x: 740, y: 286 },
  /** Stove pot steam anchors */
  stovePots: [
    { x: 496, y: 266 },
    { x: 526, y: 250 },
  ],
  /** Retro CRT TV screen center in tatami room */
  tvScreen: { x: 1018, y: 366 },
  /** Interactive zones at foot level (generous radii for effortless tap/interact) */
  tableZone: { minX: 626, maxX: 918, minY: 222, maxY: 416 } as InteractZoneRect,
  tvZone: { minX: 904, maxX: 1128, minY: 410, maxY: 526 } as InteractZoneRect,
  genkanExitZone: { minX: 552, maxX: 716, minY: 492, maxY: 622 } as InteractZoneRect,
  kitchenInsideCheck: (fx: number, fy: number) => fx > 556 && fy < 368,
  kitchenDoorExitCheck: (fx: number, fy: number) => fx <= 552 && fy >= 352,
  kitchenBlockTriggerRect: { minX: 468, maxX: 584, minY: 298, maxY: 396 } as InteractZoneRect,
};

/**
 * Scene 1A — Bunny's Bedroom (1280x720 perspective 2.5D room)
 */
export const SCENE_1A_25D: Scene25DConfig = {
  id: '1a_quarto',
  cameraBounds: { minX: 30, maxX: 1250, minY: 20, maxY: 700 },
  cameraZoom: 1.24,
  navCellPx: 22,
  walkablePolygons: [
    {
      id: 'bedroom_floor',
      points: [
        { x: 180, y: 318 },
        { x: 1094, y: 318 },
        { x: 1216, y: 650 },
        { x: 64, y: 650 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'bed_frame',
      baseY: 496,
      points: [
        { x: 176, y: 292 },
        { x: 326, y: 292 },
        { x: 294, y: 496 },
        { x: 120, y: 496 },
      ],
    },
    {
      id: 'bed_trunk_plush',
      baseY: 534,
      points: [
        { x: 112, y: 490 },
        { x: 266, y: 490 },
        { x: 266, y: 536 },
        { x: 112, y: 536 },
      ],
    },
    {
      id: 'laundry_basket',
      baseY: 648,
      points: [
        { x: 68, y: 570 },
        { x: 152, y: 570 },
        { x: 152, y: 648 },
        { x: 68, y: 648 },
      ],
    },
    {
      id: 'nightstand',
      baseY: 356,
      points: [
        { x: 334, y: 292 },
        { x: 424, y: 292 },
        { x: 424, y: 356 },
        { x: 334, y: 356 },
      ],
    },
    {
      id: 'study_desk',
      baseY: 356,
      points: [
        { x: 534, y: 292 },
        { x: 692, y: 292 },
        { x: 692, y: 356 },
        { x: 534, y: 356 },
      ],
    },
    {
      id: 'study_chair',
      baseY: 386,
      points: [
        { x: 572, y: 348 },
        { x: 652, y: 348 },
        { x: 652, y: 386 },
        { x: 572, y: 386 },
      ],
    },
    {
      id: 'bookshelf',
      baseY: 348,
      points: [
        { x: 702, y: 292 },
        { x: 862, y: 292 },
        { x: 862, y: 348 },
        { x: 702, y: 348 },
      ],
    },
    {
      id: 'wardrobe',
      baseY: 350,
      points: [
        { x: 896, y: 292 },
        { x: 1068, y: 292 },
        { x: 1068, y: 350 },
        { x: 896, y: 350 },
      ],
    },
    {
      id: 'stair_upper_banister',
      baseY: 468,
      points: [
        { x: 912, y: 440 },
        { x: 1160, y: 440 },
        { x: 1160, y: 468 },
        { x: 912, y: 468 },
      ],
    },
    {
      id: 'stair_diag_railing',
      baseY: 576,
      points: [
        { x: 912, y: 464 },
        { x: 952, y: 464 },
        { x: 1106, y: 558 },
        { x: 1094, y: 584 },
        { x: 938, y: 496 },
        { x: 912, y: 496 },
      ],
    },
    {
      id: 'stairwell_right_edge',
      baseY: 650,
      points: [
        { x: 1110, y: 464 },
        { x: 1228, y: 464 },
        { x: 1228, y: 650 },
        { x: 1122, y: 650 },
        { x: 1104, y: 562 },
      ],
    },
  ],
};

/**
 * Scene 1B — Tsukino House Ground Floor (1280x720 isometric 2.5D cutaway)
 */
export const SCENE_1B_25D: Scene25DConfig = {
  id: '1b_terreo',
  cameraBounds: { minX: 16, maxX: 1264, minY: 20, maxY: 700 },
  cameraZoom: 1.24,
  navCellPx: 20,
  walkablePolygons: [
    {
      // Left hallway around bottom of stairs, phone table, dresser, and plant
      id: 'hallway',
      points: [
        { x: 106, y: 420 },
        { x: 244, y: 344 },
        { x: 372, y: 416 },
        { x: 484, y: 344 },
        { x: 566, y: 372 },
        { x: 526, y: 498 },
        { x: 346, y: 608 },
        { x: 106, y: 468 },
      ],
    },
    {
      // Open doorway connecting hallway ↔ kitchen right past the stove
      id: 'door_hall_kitchen',
      points: [
        { x: 496, y: 330 },
        { x: 586, y: 294 },
        { x: 626, y: 372 },
        { x: 522, y: 400 },
      ],
    },
    {
      // Kitchen floor surrounding counters, fridge, and dining table
      id: 'kitchen',
      points: [
        { x: 536, y: 332 },
        { x: 774, y: 196 },
        { x: 966, y: 298 },
        { x: 734, y: 432 },
      ],
    },
    {
      // Open shoji sliding doorway connecting kitchen corridor ↔ tatami room
      id: 'door_kitchen_tatami',
      points: [
        { x: 822, y: 368 },
        { x: 928, y: 318 },
        { x: 966, y: 454 },
        { x: 842, y: 508 },
      ],
    },
    {
      // Green tatami room floor
      id: 'tatami_room',
      points: [
        { x: 722, y: 540 },
        { x: 968, y: 416 },
        { x: 1216, y: 540 },
        { x: 804, y: 686 },
      ],
    },
    {
      // Wooden step down to genkan entry
      id: 'hall_to_genkan',
      points: [
        { x: 342, y: 586 },
        { x: 516, y: 492 },
        { x: 622, y: 538 },
        { x: 478, y: 648 },
      ],
    },
    {
      // Stone genkan floor in front of wooden double exit door
      id: 'genkan_stone',
      points: [
        { x: 424, y: 618 },
        { x: 562, y: 514 },
        { x: 696, y: 548 },
        { x: 526, y: 682 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'hall_dresser_plant',
      baseY: 458,
      points: [
        { x: 92, y: 398 },
        { x: 220, y: 332 },
        { x: 316, y: 386 },
        { x: 178, y: 460 },
      ],
    },
    {
      id: 'genkan_shoe_cabinet',
      baseY: 530,
      points: [
        { x: 490, y: 472 },
        { x: 588, y: 428 },
        { x: 636, y: 478 },
        { x: 524, y: 534 },
      ],
    },
    {
      id: 'kitchen_counters_stove_fridge',
      baseY: 354,
      points: [
        { x: 462, y: 320 },
        { x: 786, y: 156 },
        { x: 822, y: 204 },
        { x: 514, y: 354 },
      ],
    },
    {
      id: 'kitchen_dining_table',
      baseY: 336,
      points: [
        { x: 688, y: 274 },
        { x: 788, y: 222 },
        { x: 866, y: 270 },
        { x: 760, y: 336 },
      ],
    },
    {
      id: 'tatami_tv_cabinet',
      baseY: 444,
      points: [
        { x: 950, y: 390 },
        { x: 1076, y: 390 },
        { x: 1076, y: 444 },
        { x: 950, y: 444 },
      ],
    },
    {
      id: 'tatami_chabudai_cushions',
      baseY: 606,
      points: [
        { x: 876, y: 534 },
        { x: 988, y: 492 },
        { x: 1104, y: 540 },
        { x: 994, y: 606 },
      ],
    },
    {
      id: 'tatami_side_shelf',
      baseY: 550,
      points: [
        { x: 696, y: 496 },
        { x: 778, y: 460 },
        { x: 810, y: 510 },
        { x: 734, y: 550 },
      ],
    },
    {
      // Solid dividing wall and closed left shoji panel separating kitchen/genkan from tatami room
      id: 'kitchen_tatami_wall_left',
      baseY: 482,
      points: [
        { x: 724, y: 404 },
        { x: 842, y: 352 },
        { x: 856, y: 424 },
        { x: 758, y: 482 },
      ],
    },
    {
      // Solid dividing wall and closed right shoji panel separating kitchen from tatami room
      id: 'kitchen_tatami_wall_right',
      baseY: 432,
      points: [
        { x: 924, y: 294 },
        { x: 1002, y: 332 },
        { x: 978, y: 432 },
        { x: 928, y: 428 },
      ],
    },
  ],
};

/**
 * Pixel-space key coordinates for Scene 2A — Tokyo Cherry Blossom Street (1280x720).
 */
export const TOKYO_STREET_COORDS = {
  /** Bunny enters from the left side of the foreground stone avenue */
  bunnySpawn: { x: 148, y: 628 },
  /** Bunny stops to spot Luna sitting by the stone wall/bridge */
  bunnySpotLuna: { x: 376, y: 562 },
  /** Bunny steps up to peel the band-aid off Luna's forehead */
  bunnyApproachLuna: { x: 426, y: 552 },
  /** Bunny hops back shocked after Luna scratches (main stone sidewalk, x ~ 42%, y ~ 76%) */
  bunnyShockStepBack: { x: 538, y: 547 },
  /** Luna sitting near the foreground stone avenue edge (y ~ 74%) */
  lunaGroundFoot: { x: 504, y: 530 },
  /** Luna perched atop the stone bridge railing right next to Bunny & Stella (y ~ 65%) */
  lunaWallPerchFoot: { x: 486, y: 470 },
  /** Golden-orange dimensional portal high in the sky above the stone sidewalk */
  skyPortal: { x: 538, y: 162 },
  /** Impact landing point where Stella crashes directly onto Bunny (x ~ 42%, y ~ 76%) */
  stellaCrashFoot: { x: 538, y: 547 },
  /** Positions after crash on the main stone sidewalk */
  bunnyAfterCrash: { x: 504, y: 554 },
  stellaAfterCrash: { x: 588, y: 544 },
  /** Center of dark dimensional ambush shadows gathering on the foreground avenue */
  ambushCenter: { x: 656, y: 552 },
  /** Foreground stone avenue positions for the 3 Shadow Fiends during Scene 2A ambush */
  ambushFiends: [
    { x: 660, y: 536 },
    { x: 758, y: 552 },
    { x: 814, y: 538 },
  ],
  /** Interactive ambush zone once Scene 2A free-roam unlocks */
  ambushZone: { minX: 578, maxX: 748, minY: 488, maxY: 574 } as InteractZoneRect,
  /** Hover position right beside Stella for the floating magical wardrobe in Scene 2C */
  wardrobeHoverPos: { x: 646, y: 542 },
  /** Right-side avenue school exit trigger for Scene 2C free roam */
  schoolExitPoint: { x: 960, y: 618 },
  schoolExitZone: { minX: 898, maxX: 1068, minY: 540, maxY: 716 } as InteractZoneRect,
};

/**
 * Depth perspective scale for Tokyo Street:
 * 100% on the foreground stone avenue (y >= 565) smoothly scaling down to ~82% on the upper street (y <= 355).
 */
export function getDepthScale2A(footY: number): number {
  const t = Math.max(0, Math.min(1, (565 - footY) / (565 - 355)));
  return 1 - t * 0.18;
}

/**
 * Post-battle Tokyo Street (Scene 2C) props & 4 NPCs placed strictly on walkable sidewalks.
 */
export const TOKYO_2C_NPCS = {
  /** Banca de Rua Japonesa (Image 1, Row 3 Col 3) — fixed on sidewalk with solid base collision */
  stall: {
    x: 828,
    y: 454,
    solidBox: { minX: 786, maxX: 870, minY: 422, maxY: 456 } as SolidFootBox,
  },
  /** Vendedor da Banca (Image 1, Row 2 + R3C2) — standing clearly beside/by the stall */
  vendor: {
    id: 'vendor' as const,
    name: 'Vendedor da Banca',
    title: 'Sucos & Nikuman',
    x: 766,
    y: 462,
    interactRadius: 86,
    waveRadius: 120,
    solidBox: { minX: 754, maxX: 778, minY: 448, maxY: 464 } as SolidFootBox,
  },
  /** Naru Osaka (Image 1, Row 1) — near the left street entrance / corner */
  naru: {
    id: 'naru' as const,
    name: 'Naru Osaka',
    title: 'Melhor Amiga',
    x: 318,
    y: 584,
    interactRadius: 72,
    solidBox: { minX: 307, maxX: 329, minY: 571, maxY: 586 } as SolidFootBox,
  },
  /** Estudante Apressado (Image 2, Row 1 + Row 3) — patrolling cleanly along the main stone avenue */
  student: {
    id: 'student' as const,
    name: 'Estudante Apressado',
    title: 'Atrasado para a Aula',
    speedPxPerSec: 68,
    interactRadius: 68,
    patrolLoop: [
      { x: 676, y: 544 },
      { x: 868, y: 538 },
      { x: 848, y: 494 },
      { x: 688, y: 500 },
    ] as Vec2[],
  },
  /** Moradora Curiosa (Image 2, Row 2) — standing near the convenience store / vending machines */
  citizen: {
    id: 'citizen' as const,
    name: 'Moradora Curiosa',
    title: 'Moradora de Tóquio',
    x: 956,
    y: 422,
    interactRadius: 72,
    solidBox: { minX: 945, maxX: 967, minY: 409, maxY: 424 } as SolidFootBox,
  },
} as const;

export function getTokyo2CSolidBoxes(studentPos?: Vec2 | null): SolidFootBox[] {
  const boxes: SolidFootBox[] = [
    TOKYO_2C_NPCS.stall.solidBox,
    TOKYO_2C_NPCS.vendor.solidBox,
    TOKYO_2C_NPCS.naru.solidBox,
    TOKYO_2C_NPCS.citizen.solidBox,
  ];
  if (studentPos) {
    boxes.push({
      minX: studentPos.x - 9,
      maxX: studentPos.x + 9,
      minY: studentPos.y - 11,
      maxY: studentPos.y + 1,
    });
  }
  return boxes;
}

/**
 * Scene 2A — Tokyo Cherry Blossom Street (1280x720 Unicorn Overlord + Jeanne d'Arc 2.5D diorama)
 */
export const SCENE_2A_25D: Scene25DConfig = {
  id: '2a_tokyo',
  cameraBounds: { minX: 12, maxX: 1268, minY: 10, maxY: 710 },
  cameraZoom: 1.38,
  navCellPx: 22,
  walkablePolygons: [
    {
      // Main foreground stone avenue (left entrance across intersection to right edge)
      id: 'foreground_avenue',
      points: [
        { x: 0, y: 632 },
        { x: 492, y: 460 },
        { x: 768, y: 412 },
        { x: 1008, y: 526 },
        { x: 1068, y: 718 },
        { x: 878, y: 718 },
        { x: 764, y: 582 },
        { x: 642, y: 584 },
        { x: 392, y: 718 },
        { x: 0, y: 718 },
      ],
    },
    {
      // Asphalt road running up-right past the wooden house and convenience store
      id: 'upper_right_road',
      points: [
        { x: 716, y: 422 },
        { x: 1142, y: 318 },
        { x: 1188, y: 368 },
        { x: 966, y: 486 },
        { x: 750, y: 468 },
      ],
    },
    {
      // Arched stone bridge connecting the avenue to the upper street
      id: 'arched_bridge',
      points: [
        { x: 460, y: 490 },
        { x: 586, y: 446 },
        { x: 468, y: 348 },
        { x: 300, y: 364 },
      ],
    },
    {
      // Upper street behind the bridge near the houses
      id: 'upper_street',
      points: [
        { x: 185, y: 312 },
        { x: 390, y: 332 },
        { x: 468, y: 382 },
        { x: 340, y: 412 },
        { x: 242, y: 372 },
        { x: 162, y: 348 },
      ],
    },
  ],
  solidPolygons: [
    {
      // Bottom foreground stone courtyard wall & stone lantern
      id: 'bottom_courtyard_wall',
      baseY: 718,
      points: [
        { x: 416, y: 696 },
        { x: 682, y: 562 },
        { x: 760, y: 590 },
        { x: 896, y: 718 },
        { x: 416, y: 718 },
      ],
    },
    {
      // Lower stone lantern on right side of intersection
      id: 'intersection_lanterns_right',
      baseY: 532,
      points: [
        { x: 912, y: 464 },
        { x: 1010, y: 464 },
        { x: 1010, y: 536 },
        { x: 912, y: 536 },
      ],
    },
    {
      // A-frame chalkboard sign in lower middle avenue
      id: 'chalkboard_sign_front',
      baseY: 660,
      points: [
        { x: 538, y: 604 },
        { x: 598, y: 604 },
        { x: 598, y: 662 },
        { x: 538, y: 662 },
      ],
    },
    {
      // Small bridge-side A-frame sign (lower-left of bridge entrance)
      id: 'chalkboard_sign_bridge',
      baseY: 526,
      points: [
        { x: 434, y: 478 },
        { x: 476, y: 478 },
        { x: 476, y: 526 },
        { x: 434, y: 526 },
      ],
    },
    {
      // Left canal railing, water & cherry tree
      id: 'canal_water_left',
      baseY: 615,
      points: [
        { x: 0, y: 430 },
        { x: 320, y: 410 },
        { x: 432, y: 492 },
        { x: 0, y: 628 },
      ],
    },
    {
      // Right canal water pocket, cherry tree & fence behind bridge
      id: 'canal_tree_right',
      baseY: 446,
      points: [
        { x: 560, y: 316 },
        { x: 758, y: 316 },
        { x: 758, y: 414 },
        { x: 608, y: 446 },
      ],
    },
    {
      // Houses & cherry tree edge flanking upper street
      id: 'upper_houses_left',
      baseY: 320,
      points: [
        { x: 0, y: 0 },
        { x: 560, y: 0 },
        { x: 560, y: 318 },
        { x: 0, y: 318 },
      ],
    },
    {
      // Vending machines, traditional wooden shop & convenience store on right side of road
      id: 'right_side_houses',
      baseY: 400,
      points: [
        { x: 742, y: 200 },
        { x: 1280, y: 200 },
        { x: 1280, y: 324 },
        { x: 742, y: 416 },
      ],
    },
    {
      // Rightmost house and garden hedge
      id: 'right_hedge_house',
      baseY: 650,
      points: [
        { x: 988, y: 460 },
        { x: 1280, y: 400 },
        { x: 1280, y: 718 },
        { x: 1054, y: 718 },
      ],
    },
  ],
};

/**
 * Exit trigger zones on Scene 2C (Rua das Cerejeiras post-battle).
 */
export const TOKYO_2C_EXITS = {
  /** Bottom-left return toward Tsukino house (blocked by Luna) */
  homeBlocked: {
    minX: 0,
    maxX: 98,
    minY: 608,
    maxY: 720,
    pushBack: { x: 176, y: 600 },
    signPos: { x: 88, y: 660 },
  },
  /** Right upper avenue exit leading to optional Commercial Plaza XP farm (Scene 2D) */
  plazaRight: {
    minX: 1030,
    maxX: 1280,
    minY: 310,
    maxY: 455,
    signPos: { x: 1085, y: 376 },
    /** Free upper-street corridor just left of Moradora Curiosa and the Plaza sign */
    returnPos: { x: 918, y: 438 },
    returnOffsets: {
      stella: { x: -24, y: 6 },
      luna: { x: -24, y: -24 },
    },
  },
  /** North/left arched bridge exit leading directly to Juuban School Gate (Scene 2E, no return) */
  schoolBridge: {
    minX: 155,
    maxX: 350,
    minY: 300,
    maxY: 392,
    signPos: { x: 278, y: 344 },
  },
  /** South asphalt road exit leading to Centro Comercial de Tóquio & Salão Crown (Scene 5A) */
  southCenter: {
    minX: 878,
    maxX: 1068,
    minY: 642,
    maxY: 720,
    signPos: { x: 968, y: 668 },
    returnPos: { x: 958, y: 598 },
  },
} as const;

/**
 * Scene 2D — Praça Comercial Lateral (1280x720 optional XP & coin farm arena)
 */
export const SCENE_2D_25D: Scene25DConfig = {
  id: '2d_praca',
  cameraBounds: { minX: 12, maxX: 1268, minY: 10, maxY: 710 },
  cameraZoom: 1.24,
  navCellPx: 22,
  walkablePolygons: [
    {
      id: 'plaza_center',
      points: [
        { x: 235, y: 392 },
        { x: 452, y: 298 },
        { x: 745, y: 320 },
        { x: 1045, y: 416 },
        { x: 1020, y: 545 },
        { x: 820, y: 690 },
        { x: 520, y: 712 },
        { x: 0, y: 712 },
        { x: 0, y: 558 },
        { x: 190, y: 486 },
      ],
    },
  ],
  solidPolygons: [
    {
      // Planter + cherry tree + bench at top-center/right
      id: 'plaza_bench_planter',
      baseY: 418,
      points: [
        { x: 540, y: 260 },
        { x: 960, y: 260 },
        { x: 960, y: 382 },
        { x: 700, y: 368 },
        { x: 540, y: 315 },
      ],
    },
    {
      // Lower-left stone wall with cherry bush
      id: 'plaza_low_wall_left',
      baseY: 560,
      points: [
        { x: 0, y: 410 },
        { x: 238, y: 492 },
        { x: 238, y: 548 },
        { x: 0, y: 490 },
      ],
    },
  ],
};

export const PLAZA_2D_COORDS = {
  entryFrom2C: { x: 215, y: 615 },
  returnExitTo2C: {
    minX: 0,
    maxX: 112,
    minY: 545,
    maxY: 720,
    signPos: { x: 86, y: 632 },
  },
  monsterTouchRadius: 42,
} as const;

export const PLAZA_2D_MONSTER_DEFS = [
  {
    id: 'plaza_mob_1',
    waypoints: [
      { x: 430, y: 410 },
      { x: 640, y: 392 },
      { x: 585, y: 468 },
      { x: 415, y: 462 },
    ],
  },
  {
    id: 'plaza_mob_2',
    waypoints: [
      { x: 725, y: 455 },
      { x: 925, y: 448 },
      { x: 895, y: 530 },
      { x: 710, y: 515 },
    ],
  },
  {
    id: 'plaza_mob_3',
    waypoints: [
      { x: 470, y: 568 },
      { x: 695, y: 576 },
      { x: 635, y: 636 },
      { x: 450, y: 620 },
    ],
  },
] as const;

/**
 * Scene 2E — Portão da Escola Juuban (1280x720, no return to previous streets)
 */
export const SCENE_2E_25D: Scene25DConfig = {
  id: '2e_escola',
  cameraBounds: { minX: 12, maxX: 1268, minY: 10, maxY: 710 },
  cameraZoom: 1.24,
  navCellPx: 22,
  walkablePolygons: [
    {
      // Front sidewalk + diagonal asphalt road approaching the open gates
      id: 'school_front_road',
      points: [
        { x: 0, y: 442 },
        { x: 465, y: 462 },
        { x: 865, y: 562 },
        { x: 1040, y: 716 },
        { x: 0, y: 716 },
      ],
    },
    {
      // Wide open iron gate + sunlit courtyard up to school entrance doors
      id: 'school_courtyard',
      points: [
        { x: 398, y: 472 },
        { x: 412, y: 315 },
        { x: 785, y: 245 },
        { x: 1125, y: 335 },
        { x: 1020, y: 462 },
        { x: 860, y: 562 },
      ],
    },
  ],
  solidPolygons: [
    {
      // Left gate stone pillar & front fence wall
      id: 'school_wall_left',
      baseY: 468,
      points: [
        { x: 0, y: 360 },
        { x: 412, y: 360 },
        { x: 412, y: 462 },
        { x: 0, y: 432 },
      ],
    },
    {
      // Right guardhouse / pillar
      id: 'school_guardhouse_right',
      baseY: 590,
      points: [
        { x: 862, y: 420 },
        { x: 1280, y: 420 },
        { x: 1280, y: 716 },
        { x: 862, y: 575 },
      ],
    },
    {
      // Courtyard cherry tree island & bench
      id: 'school_tree_island',
      baseY: 310,
      points: [
        { x: 540, y: 215 },
        { x: 752, y: 215 },
        { x: 752, y: 300 },
        { x: 540, y: 300 },
      ],
    },
  ],
};

export const SCHOOL_2E_COORDS = {
  entryPos: { x: 492, y: 585 },
  noReturnY: 690,
  noReturnX: 110,
  doorPos: { x: 965, y: 312 },
} as const;

export const SCHOOL_2E_STUDENT_DEFS = [
  {
    id: 'school_student_1',
    variant: 0 as const,
    speedPxPerSec: 60,
    waypoints: [
      { x: 140, y: 535 },
      { x: 525, y: 505 },
      { x: 645, y: 385 },
      { x: 945, y: 312 },
    ],
  },
  {
    id: 'school_student_2',
    variant: 1 as const,
    speedPxPerSec: 52,
    waypoints: [
      { x: 350, y: 635 },
      { x: 625, y: 550 },
      { x: 760, y: 410 },
      { x: 965, y: 325 },
    ],
  },
  {
    id: 'school_student_3',
    variant: 2 as const,
    speedPxPerSec: 66,
    waypoints: [
      { x: 590, y: 650 },
      { x: 690, y: 525 },
      { x: 825, y: 415 },
      { x: 980, y: 332 },
    ],
  },
] as const;

/**
 * Scene 3A — Sala de Aula da Escola Juuban (1280x720 virtual 2.5D space)
 * Mapped from the empty classroom background (1000x563) and 3x3 classroom sprite sheet.
 */
export const SCENE_3A_25D: Scene25DConfig = {
  id: '3a_sala',
  cameraBounds: { minX: 12, maxX: 1268, minY: 10, maxY: 710 },
  cameraZoom: 1.0,
  navCellPx: 20,
  walkablePolygons: [
    {
      // Main golden wooden classroom floor bounded by window wall, sliding door, and raised teacher stage
      id: 'classroom_main_floor',
      points: [
        { x: 24, y: 348 },
        { x: 604, y: 214 },
        { x: 758, y: 252 },
        { x: 1256, y: 432 },
        { x: 1256, y: 702 },
        { x: 24, y: 702 },
      ],
    },
  ],
  solidPolygons: [
    {
      // Raised wooden stage + chalkboard zone (blocks climbing onto the podium stage)
      id: 'classroom_teacher_stage',
      baseY: 425,
      points: [
        { x: 758, y: 0 },
        { x: 1280, y: 0 },
        { x: 1280, y: 432 },
        { x: 758, y: 252 },
      ],
    },
  ],
};

export type ClassroomDeskOccupant = 'empty' | 'naru' | 'umino' | 'girl' | 'boy';

export interface ClassroomDeskDef {
  id: string;
  row: 1 | 2 | 3;
  col: 1 | 2 | 3;
  x: number;
  y: number;
  occupant: ClassroomDeskOccupant;
  solidBox: SolidFootBox;
}

function makeDeskSolidBox(x: number, y: number): SolidFootBox {
  return {
    minX: x - 42,
    maxX: x + 42,
    minY: y - 28,
    maxY: y - 2,
  };
}

/**
 * 3 isometric rows of desks spread across the center floor aligned to the chalkboard slope (+0.32),
 * with wider corridors and +45% scaled footprints.
 * Rule: EXACTLY 2 side-by-side empty desks ('empty') in row 2 (Bunny near the window + Stella beside her),
 * 1 Naru Osaka, and 1 Umino.
 */
export const CLASSROOM_3A_DESKS: readonly ClassroomDeskDef[] = [
  // Fileira 1 (frente — perto do quadro e da porta)
  {
    id: 'desk_naru',
    row: 1,
    col: 1,
    x: 590,
    y: 378,
    occupant: 'naru',
    solidBox: makeDeskSolidBox(590, 378),
  },
  {
    id: 'desk_umino',
    row: 1,
    col: 2,
    x: 795,
    y: 444,
    occupant: 'umino',
    solidBox: makeDeskSolidBox(795, 444),
  },
  {
    id: 'desk_r1c3',
    row: 1,
    col: 3,
    x: 1000,
    y: 510,
    occupant: 'girl',
    solidBox: makeDeskSolidBox(1000, 510),
  },
  // Fileira 2 (meio — perto da janela com cerejeiras)
  {
    id: 'desk_empty_stella',
    row: 2,
    col: 1,
    x: 415,
    y: 466,
    occupant: 'empty',
    solidBox: makeDeskSolidBox(415, 466),
  },
  {
    id: 'desk_r2c2',
    row: 2,
    col: 2,
    x: 620,
    y: 532,
    occupant: 'empty',
    solidBox: makeDeskSolidBox(620, 532),
  },
  {
    id: 'desk_r2c3',
    row: 2,
    col: 3,
    x: 825,
    y: 598,
    occupant: 'boy',
    solidBox: makeDeskSolidBox(825, 598),
  },
  // Fileira 3 (fundo — mais perto da câmera)
  {
    id: 'desk_r3c1',
    row: 3,
    col: 1,
    x: 240,
    y: 554,
    occupant: 'boy',
    solidBox: makeDeskSolidBox(240, 554),
  },
  {
    id: 'desk_r3c2',
    row: 3,
    col: 2,
    x: 445,
    y: 620,
    occupant: 'girl',
    solidBox: makeDeskSolidBox(445, 620),
  },
  {
    id: 'desk_r3c3',
    row: 3,
    col: 3,
    x: 650,
    y: 686,
    occupant: 'boy',
    solidBox: makeDeskSolidBox(650, 686),
  },
] as const;

export const CLASSROOM_3A_COORDS = {
  /** Sliding wooden classroom door where Bunny enters from Scene 2E */
  doorEntry: { x: 690, y: 268 },
  /** Stella enters right behind Bunny at the sliding wooden door */
  stellaDoorEntry: { x: 724, y: 280 },
  /** Front spot near Professora Haruna where Stella waits and introduces herself */
  stellaFrontSpot: { x: 796, y: 326 },
  /** Bunny's window-side spot at her own empty desk (415, 466) */
  bunnyWindowSpot: { x: 352, y: 448 },
  /** Stella sits/stands at her own separate empty desk (620, 532) right beside Bunny */
  stellaEmptyDeskSpot: { x: 557, y: 514 },
  /** Reference coordinate for the built-in background wooden podium on the raised stage */
  podium: { x: 1008, y: 334, targetHeight: 171 },
} as const;

export const CLASSROOM_3A_NPCS = {
  haruna: {
    id: 'haruna' as const,
    x: 912,
    y: 298,
    targetHeight: 212,
    interactRadius: 128,
    standSpot: { x: 848, y: 342 },
  },
  naru: {
    id: 'naru' as const,
    x: 590,
    y: 378,
    interactRadius: 104,
    standSpot: { x: 590, y: 318 },
  },
  umino: {
    id: 'umino' as const,
    x: 795,
    y: 444,
    interactRadius: 104,
    standSpot: { x: 795, y: 382 },
  },
  stella: {
    id: 'stella' as const,
    x: CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.x,
    y: CLASSROOM_3A_COORDS.stellaEmptyDeskSpot.y,
    interactRadius: 96,
    standSpot: { x: 500, y: 522 },
  },
} as const;

export function getClassroom3ASolidBoxes(): SolidFootBox[] {
  return CLASSROOM_3A_DESKS.map((desk) => desk.solidBox);
}

export function pickClassroom3ANpcByDistance(
  candidates: Array<{ id: 'haruna' | 'naru' | 'umino' | 'stella'; dist: number; radius: number }>
): 'haruna' | 'naru' | 'umino' | 'stella' | null {
  let best: { id: 'haruna' | 'naru' | 'umino' | 'stella'; dist: number } | null = null;
  for (const c of candidates) {
    if (c.dist <= c.radius && (!best || c.dist < best.dist)) {
      best = { id: c.id, dist: c.dist };
    }
  }
  return best ? best.id : null;
}

export const CLASSROOM_3A_SEATED_DESK_IDS = {
  bunny: 'desk_empty_stella',
  stella: 'desk_r2c2',
} as const;

export const CLASSROOM_3A_SEATED_STUDENT_HEIGHT = 180;
export const CLASSROOM_3A_EMPTY_DESK_HEIGHT = 60;

export function computeClassroom3ASeatPlacement(desk: ClassroomDeskDef): {
  seatX: number;
  seatFeetY: number;
  headTopY: number;
  clipBottomY: number;
  scale: number;
  direction: 'right';
} {
  const scale = Math.max(0.76, Math.min(1.18, 0.72 + (desk.y - 340) / 800));
  const seatX = desk.x - 18 * scale;
  const headTopY = desk.y - CLASSROOM_3A_SEATED_STUDENT_HEIGHT * scale;
  const clipBottomY = desk.y - 34 * scale;
  const seatFeetY = desk.y - 14 * scale;
  return {
    seatX,
    seatFeetY,
    headTopY,
    clipBottomY,
    scale,
    direction: 'right',
  };
}

export const ZENITH_4B_COORDS = {
  startSpot: { x: 460, y: 495 },
  portalPos: { x: 205, y: 445, interactRadius: 112 },
  tecnaPos: { x: 645, y: 455, interactRadius: 108 },
  turretPos: { x: 930, y: 468, interactRadius: 120 },
  lunaPos: { x: 350, y: 505 },
} as const;

export const SCENE_4B_25D: Scene25DConfig = {
  id: '4b_zenite',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 24,
  walkablePolygons: [
    {
      id: 'zenith_platform_floor',
      points: [
        { x: 110, y: 342 },
        { x: 1170, y: 342 },
        { x: 1220, y: 650 },
        { x: 60, y: 650 },
      ],
    },
  ],
  solidPolygons: [],
};

export const SCHOOL_CH3_TRIGGERS = {
  hall: {
    startSpot: { x: 295, y: 530 },
    stellaStartSpot: { x: 352, y: 538 },
    courtyardDoor: { minX: 56, maxX: 334, minY: 185, maxY: 268, spawn: { x: 198, y: 312 } },
    courtyardDoorClick: { minX: 56, maxX: 334, minY: 65, maxY: 268 },
    stairsUp1F: { minX: 1035, maxX: 1272, minY: 195, maxY: 398, spawn: { x: 985, y: 326 } },
    stairsUp1FClick: { minX: 1035, maxX: 1272, minY: 65, maxY: 405 },
    classLeftDoor: {
      minX: 105,
      maxX: 282,
      minY: 636,
      maxY: 720,
      clickRect: { minX: 86, maxX: 300, minY: 608, maxY: 720 },
      signPos: { x: 194, y: 646 },
      spawn: { x: 194, y: 584 },
    },
    classRightDoor: {
      minX: 970,
      maxX: 1146,
      minY: 636,
      maxY: 720,
      clickRect: { minX: 952, maxX: 1166, minY: 608, maxY: 720 },
      signPos: { x: 1058, y: 646 },
      spawn: { x: 1058, y: 584 },
    },
    frontExit: { minX: 500, maxX: 780, minY: 636, maxY: 720, signPos: { x: 640, y: 646 } },
    frontExitClick: { minX: 460, maxX: 820, minY: 608, maxY: 720 },
    classLeft: { x: 194, y: 668 },
    classRight: { x: 1058, y: 668 },
    darkPortalPos: { x: 642, y: 425 },
  },
  corridor: {
    stairsDown: { minX: 20, maxX: 268, minY: 175, maxY: 280, spawn: { x: 195, y: 325 } },
    stairsDownClick: { minX: 20, maxX: 268, minY: 85, maxY: 288 },
    stairsUp: { minX: 1012, maxX: 1265, minY: 175, maxY: 280, spawn: { x: 1085, y: 325 } },
    stairsUpClick: { minX: 1012, maxX: 1265, minY: 85, maxY: 288 },
    classLeftDoor: {
      minX: 105,
      maxX: 282,
      minY: 636,
      maxY: 720,
      clickRect: { minX: 86, maxX: 300, minY: 608, maxY: 720 },
      signPos: { x: 194, y: 646 },
      spawn: { x: 194, y: 584 },
    },
    classRightDoor: {
      minX: 970,
      maxX: 1146,
      minY: 636,
      maxY: 720,
      clickRect: { minX: 952, maxX: 1166, minY: 608, maxY: 720 },
      signPos: { x: 1058, y: 646 },
      spawn: { x: 1058, y: 584 },
    },
    leftClassDoor: {
      minX: 105,
      maxX: 282,
      minY: 636,
      maxY: 720,
      signPos: { x: 194, y: 646 },
      spawn: { x: 194, y: 584 },
    },
    rightClassDoor: {
      minX: 970,
      maxX: 1146,
      minY: 636,
      maxY: 720,
      signPos: { x: 1058, y: 646 },
      spawn: { x: 1058, y: 584 },
    },
    leftClassDoorClick: { minX: 86, maxX: 300, minY: 608, maxY: 720 },
    rightClassDoorClick: { minX: 952, maxX: 1166, minY: 608, maxY: 720 },
    darkPortalPos: { x: 642, y: 425 },
  },
  courtyard: {
    hallDoor: { minX: 150, maxX: 334, minY: 138, maxY: 222, spawn: { x: 242, y: 258 } },
    makotoSpot: { x: 450, y: 432, interactRadius: 112 },
    bunnyCutsceneSpot: { x: 355, y: 435 },
    stellaCutsceneSpot: { x: 322, y: 482 },
    fountainPos: { x: 850, y: 390 },
    darkPortalPos: { x: 640, y: 392 },
  },
  rooftop: {
    stairsDoor: { minX: 208, maxX: 400, minY: 156, maxY: 248, spawn: { x: 304, y: 292 } },
    stairsDoorClick: { minX: 208, maxX: 400, minY: 80, maxY: 256 },
    centerSpot: { x: 640, y: 382 },
    darkPortalPos: { x: 880, y: 378 },
  },
  reusableRoom: {
    leftDoorExit: {
      minX: 344,
      maxX: 452,
      minY: 205,
      maxY: 274,
      clickRect: { minX: 318, maxX: 468, minY: 90, maxY: 280 },
      spawn: { x: 398, y: 314 },
      signPos: { x: 398, y: 208 },
    },
    rightDoorExit: {
      minX: 828,
      maxX: 936,
      minY: 205,
      maxY: 274,
      clickRect: { minX: 812, maxX: 962, minY: 90, maxY: 280 },
      spawn: { x: 882, y: 314 },
      signPos: { x: 882, y: 208 },
    },
    teacherSpot: { x: 560, y: 274, interactRadius: 96 },
    desks: [
      { id: 'r1c1', x: 480, y: 372, minX: 438, maxX: 522, minY: 348, maxY: 394 },
      { id: 'r1c2', x: 640, y: 372, minX: 598, maxX: 682, minY: 348, maxY: 394 },
      { id: 'r1c3', x: 800, y: 372, minX: 758, maxX: 842, minY: 348, maxY: 394 },
      { id: 'r2c1', x: 464, y: 462, minX: 418, maxX: 510, minY: 438, maxY: 486 },
      { id: 'r2c2', x: 640, y: 462, minX: 594, maxX: 686, minY: 438, maxY: 486 },
      { id: 'r2c3', x: 816, y: 462, minX: 770, maxX: 862, minY: 438, maxY: 486 },
      { id: 'r3c1', x: 448, y: 562, minX: 398, maxX: 498, minY: 536, maxY: 586 },
      { id: 'r3c2', x: 640, y: 562, minX: 590, maxX: 690, minY: 536, maxY: 586 },
      { id: 'r3c3', x: 832, y: 562, minX: 782, maxX: 882, minY: 536, maxY: 586 },
    ],
  },
} as const;

export type ClassroomFloorId = '3b_hall' | '3b_corredor_1f' | '3b_corredor_2f';
export type ClassroomDoorSide = 'left' | 'right';

export interface ClassroomSnackDef {
  snackId: string;
  deskId: string;
  x: number;
  y: number;
  item: {
    id: string;
    name: string;
    healHp: number;
    healMp: number;
    price: number;
    iconKey: 'melonpan' | 'cereais' | 'chocolate';
    description: string;
  };
}

export interface ClassroomRoomDef {
  roomKey: string;
  label: string;
  teacherLine: string;
  students: Array<{
    deskId: string;
    x: number;
    y: number;
    variant: 0 | 1 | 2;
  }>;
  snacks: ClassroomSnackDef[];
}

export const REUSABLE_CLASSROOM_ROOMS: Record<string, ClassroomRoomDef> = {
  '3b_hall_left': {
    roomKey: '3b_hall_left',
    label: 'Sala Térreo A',
    teacherLine: 'Atenção, turma! Hoje revisaremos história antiga e astronomia básica. Anotem do quadro!',
    students: [
      { deskId: 'r1c1', x: 480, y: 396, variant: 1 },
      { deskId: 'r2c3', x: 816, y: 488, variant: 0 },
      { deskId: 'r3c1', x: 448, y: 588, variant: 2 },
    ],
    snacks: [
      {
        snackId: 'snack_0a_melonpan',
        deskId: 'r1c3',
        x: 800,
        y: 356,
        item: {
          id: 'melonpan',
          name: 'Pão (Melonpan)',
          healHp: 50,
          healMp: 0,
          price: 30,
          iconKey: 'melonpan',
          description: 'Restaura +50 HP de um aliado.',
        },
      },
      {
        snackId: 'snack_0a_pao',
        deskId: 'r3c2',
        x: 640,
        y: 546,
        item: {
          id: 'pao_torrado',
          name: 'Pão Torrado',
          healHp: 40,
          healMp: 0,
          price: 25,
          iconKey: 'melonpan',
          description: 'Restaura +40 HP de um aliado.',
        },
      },
    ],
  },
  '3b_hall_right': {
    roomKey: '3b_hall_right',
    label: 'Sala Térreo B',
    teacherLine: 'Quem terminar o exercício de geometria pode revisar o capítulo sobre prismas!',
    students: [
      { deskId: 'r1c2', x: 640, y: 396, variant: 0 },
      { deskId: 'r2c1', x: 464, y: 488, variant: 2 },
    ],
    snacks: [
      {
        snackId: 'snack_0b_cereais',
        deskId: 'r2c3',
        x: 816,
        y: 446,
        item: {
          id: 'cereais',
          name: 'Cereais',
          healHp: 30,
          healMp: 15,
          price: 45,
          iconKey: 'cereais',
          description: 'Restaura +30 HP e +15 MP de um aliado.',
        },
      },
    ],
  },
  '3b_corredor_1f_left': {
    roomKey: '3b_corredor_1f_left',
    label: 'Sala 1-A',
    teacherLine: 'Silêncio no corredor, pessoal! Vamos resolver essas equações no quadro verde.',
    students: [
      { deskId: 'r1c3', x: 800, y: 396, variant: 1 },
      { deskId: 'r2c2', x: 640, y: 488, variant: 0 },
      { deskId: 'r3c3', x: 832, y: 588, variant: 2 },
    ],
    snacks: [
      {
        snackId: 'snack_1a_choco',
        deskId: 'r1c1',
        x: 480,
        y: 356,
        item: {
          id: 'chocolate',
          name: 'Barra de Chocolate',
          healHp: 0,
          healMp: 40,
          price: 60,
          iconKey: 'chocolate',
          description: 'Restaura +40 MP de um aliado.',
        },
      },
      {
        snackId: 'snack_1a_pao',
        deskId: 'r3c1',
        x: 448,
        y: 546,
        item: {
          id: 'pao_torrado',
          name: 'Pão Torrado',
          healHp: 40,
          healMp: 0,
          price: 25,
          iconKey: 'melonpan',
          description: 'Restaura +40 HP de um aliado.',
        },
      },
    ],
  },
  '3b_corredor_1f_right': {
    roomKey: '3b_corredor_1f_right',
    label: 'Sala 1-B',
    teacherLine: 'A prova de ciências vai cair sobre constelações e fases da Lua. Estudem bastante!',
    students: [
      { deskId: 'r1c1', x: 480, y: 396, variant: 0 },
      { deskId: 'r3c2', x: 640, y: 588, variant: 1 },
    ],
    snacks: [
      {
        snackId: 'snack_1b_melonpan',
        deskId: 'r2c2',
        x: 640,
        y: 446,
        item: {
          id: 'melonpan',
          name: 'Pão (Melonpan)',
          healHp: 50,
          healMp: 0,
          price: 30,
          iconKey: 'melonpan',
          description: 'Restaura +50 HP de um aliado.',
        },
      },
    ],
  },
  '3b_corredor_2f_left': {
    roomKey: '3b_corredor_2f_left',
    label: 'Sala 2-A',
    teacherLine: 'Lembrando: literatura japonesa moderna na página 42. Não esqueçam os resumos!',
    students: [
      { deskId: 'r1c2', x: 640, y: 396, variant: 2 },
      { deskId: 'r2c1', x: 464, y: 488, variant: 1 },
      { deskId: 'r3c3', x: 832, y: 588, variant: 0 },
    ],
    snacks: [
      {
        snackId: 'snack_2a_cereais',
        deskId: 'r1c3',
        x: 800,
        y: 356,
        item: {
          id: 'cereais',
          name: 'Cereais',
          healHp: 30,
          healMp: 15,
          price: 45,
          iconKey: 'cereais',
          description: 'Restaura +30 HP e +15 MP de um aliado.',
        },
      },
    ],
  },
  '3b_corredor_2f_right': {
    roomKey: '3b_corredor_2f_right',
    label: 'Sala 2-B',
    teacherLine: 'Se alguém esquecer o lanche na carteira, lembre-se de guardar depois da aula!',
    students: [
      { deskId: 'r1c1', x: 480, y: 396, variant: 1 },
      { deskId: 'r2c3', x: 816, y: 488, variant: 2 },
    ],
    snacks: [
      {
        snackId: 'snack_2b_choco',
        deskId: 'r2c1',
        x: 464,
        y: 446,
        item: {
          id: 'chocolate',
          name: 'Barra de Chocolate',
          healHp: 0,
          healMp: 40,
          price: 60,
          iconKey: 'chocolate',
          description: 'Restaura +40 MP de um aliado.',
        },
      },
      {
        snackId: 'snack_2b_melonpan',
        deskId: 'r3c2',
        x: 640,
        y: 546,
        item: {
          id: 'melonpan',
          name: 'Pão (Melonpan)',
          healHp: 50,
          healMp: 0,
          price: 30,
          iconKey: 'melonpan',
          description: 'Restaura +50 HP de um aliado.',
        },
      },
    ],
  },
};

export function getReusableClassroomRoom(
  floorId: ClassroomFloorId = '3b_hall',
  doorSide: ClassroomDoorSide = 'left'
): ClassroomRoomDef {
  return (
    REUSABLE_CLASSROOM_ROOMS[`${floorId}_${doorSide}`] ??
    REUSABLE_CLASSROOM_ROOMS['3b_hall_left']
  );
}

export type ClassroomRoomId =
  | '3a_principal'
  | '1f_left'
  | '1f_right'
  | '2f_left'
  | '2f_right';

export interface ClassroomRoomMeta {
  id: ClassroomRoomId;
  label: string;
  returnScene?: '3b_corredor_1f' | '3b_corredor_2f';
  returnSide?: 'left' | 'right';
  snackItems: [
    { itemId: 'melonpan' | 'cereais' | 'chocolate'; deskId: string; standSpot: Vec2 },
    { itemId: 'melonpan' | 'cereais' | 'chocolate'; deskId: string; standSpot: Vec2 }
  ];
}

export interface ClassroomRoomSnackPlacement {
  key: string;
  roomId: ClassroomRoomId;
  itemId: 'melonpan' | 'cereais' | 'chocolate';
  desk: ClassroomDeskDef;
  standSpot: Vec2;
}

export const CLASSROOM_REUSABLE_EXIT_DOOR = {
  minX: 604,
  maxX: 742,
  minY: 212,
  maxY: 274,
  clickRect: { minX: 590, maxX: 760, minY: 130, maxY: 286 },
  spawn: { x: 668, y: 306 },
} as const;

export const CLASSROOM_ROOMS: Record<ClassroomRoomId, ClassroomRoomMeta> = {
  '3a_principal': {
    id: '3a_principal',
    label: 'Cena 3A · Sala de Aula',
    snackItems: [
      { itemId: 'melonpan', deskId: 'desk_empty_stella', standSpot: { x: 352, y: 448 } },
      { itemId: 'cereais', deskId: 'desk_r2c2', standSpot: { x: 557, y: 514 } },
    ],
  },
  '1f_left': {
    id: '1f_left',
    label: 'Sala 1A · 1º Andar',
    returnScene: '3b_corredor_1f',
    returnSide: 'left',
    snackItems: [
      { itemId: 'melonpan', deskId: 'desk_empty_stella', standSpot: { x: 352, y: 448 } },
      { itemId: 'chocolate', deskId: 'desk_r2c2', standSpot: { x: 557, y: 514 } },
    ],
  },
  '1f_right': {
    id: '1f_right',
    label: 'Sala 1B · 1º Andar',
    returnScene: '3b_corredor_1f',
    returnSide: 'right',
    snackItems: [
      { itemId: 'cereais', deskId: 'desk_empty_stella', standSpot: { x: 352, y: 448 } },
      { itemId: 'melonpan', deskId: 'desk_r2c2', standSpot: { x: 557, y: 514 } },
    ],
  },
  '2f_left': {
    id: '2f_left',
    label: 'Sala 2A · 2º Andar',
    returnScene: '3b_corredor_2f',
    returnSide: 'left',
    snackItems: [
      { itemId: 'chocolate', deskId: 'desk_empty_stella', standSpot: { x: 352, y: 448 } },
      { itemId: 'cereais', deskId: 'desk_r2c2', standSpot: { x: 557, y: 514 } },
    ],
  },
  '2f_right': {
    id: '2f_right',
    label: 'Sala 2B · 2º Andar',
    returnScene: '3b_corredor_2f',
    returnSide: 'right',
    snackItems: [
      { itemId: 'melonpan', deskId: 'desk_empty_stella', standSpot: { x: 352, y: 448 } },
      { itemId: 'chocolate', deskId: 'desk_r2c2', standSpot: { x: 557, y: 514 } },
    ],
  },
};

export function getCorridorDoorRoomId(
  scene: '3b_corredor_1f' | '3b_corredor_2f',
  side: 'left' | 'right'
): ClassroomRoomId {
  if (scene === '3b_corredor_1f') {
    return side === 'left' ? '1f_left' : '1f_right';
  }
  return side === 'left' ? '2f_left' : '2f_right';
}

export function getClassroomRoomSnacks(roomId: ClassroomRoomId): ClassroomRoomSnackPlacement[] {
  const def = CLASSROOM_ROOMS[roomId];
  return def.snackItems.map((entry) => {
    const desk =
      CLASSROOM_3A_DESKS.find((d) => d.id === entry.deskId) ?? CLASSROOM_3A_DESKS[3];
    return {
      key: `${roomId}:${desk.id}`,
      roomId,
      itemId: entry.itemId,
      desk,
      standSpot: entry.standSpot,
    };
  });
}

export function pickNearestAvailableClassroomSnack(
  x: number,
  y: number,
  roomId: ClassroomRoomId,
  collected: Iterable<string>,
  maxDist = 112
): ClassroomRoomSnackPlacement | null {
  const collectedSet = collected instanceof Set ? collected : new Set(collected);
  let best: ClassroomRoomSnackPlacement | null = null;
  let bestDist = Infinity;
  for (const snack of getClassroomRoomSnacks(roomId)) {
    if (collectedSet.has(snack.key)) continue;
    const dist = Math.hypot(x - snack.standSpot.x, y - snack.standSpot.y);
    const deskDist = Math.hypot(x - snack.desk.x, y - snack.desk.y);
    const d = Math.min(dist, deskDist);
    if (d <= maxDist && d < bestDist) {
      bestDist = d;
      best = snack;
    }
  }
  return best;
}

export const SCHOOL_CH3_STUDENT_DEFS = {
  hall: [
    {
      id: 'ch3_hall_s1',
      variant: 0 as const,
      speedPxPerSec: 46,
      waypoints: [
        { x: 430, y: 350 },
        { x: 890, y: 350 },
        { x: 890, y: 485 },
        { x: 430, y: 485 },
      ],
    },
    {
      id: 'ch3_hall_s2',
      variant: 1 as const,
      speedPxPerSec: 42,
      waypoints: [
        { x: 960, y: 540 },
        { x: 560, y: 540 },
        { x: 560, y: 345 },
        { x: 960, y: 345 },
      ],
    },
    {
      id: 'ch3_hall_s3',
      variant: 2 as const,
      speedPxPerSec: 36,
      waypoints: [
        { x: 185, y: 320 },
        { x: 265, y: 440 },
        { x: 185, y: 520 },
        { x: 265, y: 440 },
      ],
    },
  ],
  corridor: [
    {
      id: 'ch3_cor_s1',
      variant: 0 as const,
      speedPxPerSec: 44,
      waypoints: [
        { x: 300, y: 335 },
        { x: 980, y: 335 },
      ],
    },
    {
      id: 'ch3_cor_s2',
      variant: 1 as const,
      speedPxPerSec: 38,
      waypoints: [
        { x: 920, y: 520 },
        { x: 360, y: 520 },
      ],
    },
    {
      id: 'ch3_cor_s3',
      variant: 2 as const,
      speedPxPerSec: 34,
      waypoints: [
        { x: 540, y: 435 },
        { x: 760, y: 435 },
      ],
    },
  ],
  courtyard: [
    {
      id: 'ch3_yard_s1',
      variant: 1 as const,
      speedPxPerSec: 34,
      waypoints: [
        { x: 590, y: 245 },
        { x: 960, y: 245 },
      ],
    },
    {
      id: 'ch3_yard_s2',
      variant: 0 as const,
      speedPxPerSec: 38,
      waypoints: [
        { x: 640, y: 575 },
        { x: 1020, y: 575 },
        { x: 1020, y: 485 },
        { x: 640, y: 485 },
      ],
    },
    {
      id: 'ch3_yard_s3',
      variant: 2 as const,
      speedPxPerSec: 32,
      waypoints: [
        { x: 240, y: 585 },
        { x: 350, y: 585 },
        { x: 240, y: 345 },
        { x: 240, y: 585 },
      ],
    },
  ],
} as const;

export const SCENE_3B_HALL_25D: Scene25DConfig = {
  id: '3b_hall',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 24,
  walkablePolygons: [
    {
      id: 'hall_main_floor',
      points: [
        { x: 24, y: 228 },
        { x: 1055, y: 228 },
        { x: 1055, y: 392 },
        { x: 1265, y: 392 },
        { x: 1265, y: 696 },
        { x: 24, y: 696 },
      ],
    },
    {
      id: 'hall_courtyard_door',
      points: [
        { x: 56, y: 185 },
        { x: 334, y: 185 },
        { x: 334, y: 262 },
        { x: 56, y: 262 },
      ],
    },
    {
      id: 'hall_right_stairs',
      points: [
        { x: 1035, y: 195 },
        { x: 1272, y: 195 },
        { x: 1272, y: 405 },
        { x: 1035, y: 405 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'hall_lockers',
      points: [
        { x: 522, y: 195 },
        { x: 832, y: 195 },
        { x: 832, y: 274 },
        { x: 522, y: 274 },
      ],
    },
  ],
};

export const SCENE_3B_CORRIDOR_25D: Scene25DConfig = {
  id: '3b_corredor_1f',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 24,
  walkablePolygons: [
    {
      id: 'corridor_main_floor',
      points: [
        { x: 24, y: 226 },
        { x: 1256, y: 226 },
        { x: 1256, y: 668 },
        { x: 24, y: 668 },
      ],
    },
    {
      id: 'corridor_left_stairs',
      points: [
        { x: 22, y: 172 },
        { x: 266, y: 172 },
        { x: 266, y: 272 },
        { x: 22, y: 272 },
      ],
    },
    {
      id: 'corridor_right_stairs',
      points: [
        { x: 1014, y: 172 },
        { x: 1262, y: 172 },
        { x: 1262, y: 272 },
        { x: 1014, y: 272 },
      ],
    },
  ],
  solidPolygons: [],
};

export const SCENE_3C_COURTYARD_25D: Scene25DConfig = {
  id: '3c_patio',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 24,
  walkablePolygons: [
    {
      id: 'courtyard_main',
      points: [
        { x: 118, y: 185 },
        { x: 1218, y: 185 },
        { x: 1218, y: 650 },
        { x: 118, y: 650 },
      ],
    },
    {
      id: 'courtyard_hall_door',
      points: [
        { x: 162, y: 145 },
        { x: 322, y: 145 },
        { x: 322, y: 210 },
        { x: 162, y: 210 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'courtyard_fountain',
      points: [
        { x: 740, y: 310 },
        { x: 960, y: 310 },
        { x: 960, y: 472 },
        { x: 740, y: 472 },
      ],
    },
    {
      id: 'courtyard_table_nw',
      points: [
        { x: 332, y: 300 },
        { x: 492, y: 300 },
        { x: 492, y: 382 },
        { x: 332, y: 382 },
      ],
    },
    {
      id: 'courtyard_table_sw',
      points: [
        { x: 405, y: 458 },
        { x: 572, y: 458 },
        { x: 572, y: 546 },
        { x: 405, y: 546 },
      ],
    },
    {
      id: 'courtyard_table_e',
      points: [
        { x: 1072, y: 335 },
        { x: 1220, y: 335 },
        { x: 1220, y: 432 },
        { x: 1072, y: 432 },
      ],
    },
  ],
};

export const SCENE_3D_ROOFTOP_25D: Scene25DConfig = {
  id: '3d_telhado',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 24,
  walkablePolygons: [
    {
      id: 'rooftop_deck',
      points: [
        { x: 112, y: 205 },
        { x: 1175, y: 205 },
        { x: 1210, y: 548 },
        { x: 76, y: 548 },
      ],
    },
    {
      id: 'rooftop_stair_door',
      points: [
        { x: 210, y: 150 },
        { x: 396, y: 150 },
        { x: 396, y: 235 },
        { x: 210, y: 235 },
      ],
    },
  ],
  solidPolygons: [],
};

/**
 * Reusable Juuban Classroom (3e_sala_aula) accessed from both lower doorframes
 * of Hall Térreo, 1º Andar, and 2º Andar. South border is a closed wall.
 */
export const SCENE_3E_CLASSROOM_25D: Scene25DConfig = {
  id: '3e_sala_aula',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 22,
  walkablePolygons: [
    {
      id: 'classroom_main_floor',
      points: [
        { x: 240, y: 258 },
        { x: 1020, y: 258 },
        { x: 1140, y: 636 },
        { x: 120, y: 636 },
      ],
    },
    {
      id: 'classroom_left_door',
      points: [
        { x: 344, y: 198 },
        { x: 452, y: 198 },
        { x: 452, y: 274 },
        { x: 344, y: 274 },
      ],
    },
    {
      id: 'classroom_right_door',
      points: [
        { x: 828, y: 198 },
        { x: 936, y: 198 },
        { x: 936, y: 274 },
        { x: 828, y: 274 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'teacher_desk_solid',
      points: [
        { x: 598, y: 280 },
        { x: 682, y: 280 },
        { x: 682, y: 326 },
        { x: 598, y: 326 },
      ],
    },
    ...SCHOOL_CH3_TRIGGERS.reusableRoom.desks.map((d) => ({
      id: `desk_${d.id}`,
      points: [
        { x: d.minX, y: d.minY },
        { x: d.maxX, y: d.minY },
        { x: d.maxX, y: d.maxY },
        { x: d.minX, y: d.maxY },
      ],
    })),
  ],
};

export const CENTRO_5A_TRIGGERS = {
  fromTokyoSpawn: { x: 300, y: 416 },
  toTokyoExit: {
    minX: 100,
    maxX: 430,
    minY: 295,
    maxY: 390,
    signPos: { x: 265, y: 342 },
  },
  fromCrownSpawn: { x: 890, y: 484 },
  crownDoor: {
    minX: 795,
    maxX: 985,
    minY: 390,
    maxY: 454,
    signPos: { x: 890, y: 404 },
    interactRadius: 96,
  },
} as const;

export const CENTRO_5A_NPC_DEFS = [
  {
    id: 'centro_npc_1',
    variant: 0 as const,
    speedPxPerSec: 46,
    waypoints: [
      { x: 360, y: 505 },
      { x: 760, y: 545 },
      { x: 960, y: 520 },
      { x: 620, y: 485 },
    ],
  },
  {
    id: 'centro_npc_2',
    variant: 1 as const,
    speedPxPerSec: 42,
    waypoints: [
      { x: 840, y: 620 },
      { x: 460, y: 635 },
      { x: 410, y: 560 },
      { x: 790, y: 565 },
    ],
  },
  {
    id: 'centro_npc_3',
    variant: 2 as const,
    speedPxPerSec: 38,
    waypoints: [
      { x: 520, y: 472 },
      { x: 860, y: 472 },
    ],
  },
] as const;

export const SCENE_5A_CENTRO_25D: Scene25DConfig = {
  id: '5a_centro',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 24,
  walkablePolygons: [
    {
      id: 'centro_road_crosswalk',
      points: [
        { x: 100, y: 295 },
        { x: 420, y: 295 },
        { x: 520, y: 435 },
        { x: 170, y: 475 },
      ],
    },
    {
      id: 'centro_promenade',
      points: [
        { x: 225, y: 420 },
        { x: 550, y: 410 },
        { x: 765, y: 400 },
        { x: 995, y: 400 },
        { x: 1125, y: 485 },
        { x: 1030, y: 685 },
        { x: 970, y: 718 },
        { x: 300, y: 718 },
        { x: 195, y: 565 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'centro_center_tree',
      baseY: 446,
      points: [
        { x: 618, y: 392 },
        { x: 750, y: 392 },
        { x: 750, y: 448 },
        { x: 618, y: 448 },
      ],
    },
  ],
};

export const CROWN_5B_TRIGGERS = {
  fromCentroSpawn: { x: 418, y: 582 },
  fromBaseSpawn: { x: 922, y: 274 },
  toCentroExit: {
    minX: 255,
    maxX: 405,
    minY: 545,
    maxY: 678,
    signPos: { x: 325, y: 604 },
  },
  mamoruPos: { x: 1086, y: 312 },
  mamoruTriggerZone: {
    minX: 880,
    maxX: 1165,
    minY: 325,
    maxY: 472,
    standSpot: { x: 980, y: 394 },
    interactRadius: 120,
  },
  sailorVPos: {
    x: 768,
    y: 232,
    standSpot: { x: 764, y: 272 },
    interactRadius: 92,
  },
  secretDoor: {
    minX: 855,
    maxX: 1005,
    minY: 195,
    maxY: 268,
    signPos: { x: 926, y: 218 },
  },
} as const;

export const SCENE_5B_CROWN_25D: Scene25DConfig = {
  id: '5b_crown',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 22,
  walkablePolygons: [
    {
      id: 'crown_starry_floor',
      points: [
        { x: 255, y: 515 },
        { x: 425, y: 475 },
        { x: 715, y: 358 },
        { x: 695, y: 215 },
        { x: 1005, y: 215 },
        { x: 1005, y: 320 },
        { x: 1235, y: 418 },
        { x: 1155, y: 718 },
        { x: 255, y: 718 },
      ],
    },
  ],
  solidPolygons: [
    {
      id: 'crown_right_claw',
      baseY: 718,
      points: [
        { x: 1135, y: 495 },
        { x: 1280, y: 495 },
        { x: 1280, y: 720 },
        { x: 1135, y: 720 },
      ],
    },
    {
      id: 'crown_golden_counter',
      baseY: 405,
      points: [
        { x: 942, y: 292 },
        { x: 1280, y: 292 },
        { x: 1280, y: 415 },
        { x: 942, y: 340 },
      ],
    },
  ],
};

export const BASE_5C_TRIGGERS = {
  fromCrownSpawn: { x: 460, y: 486 },
  toCrownExit: {
    minX: 170,
    maxX: 345,
    minY: 455,
    maxY: 575,
    signPos: { x: 245, y: 518 },
  },
  tecnaPos: { x: 545, y: 322, interactRadius: 96 },
  amiPos: { x: 765, y: 322, interactRadius: 96 },
  terminalZone: {
    minX: 430,
    maxX: 880,
    minY: 295,
    maxY: 404,
    standSpot: { x: 655, y: 342 },
    interactRadius: 115,
  },
} as const;

export const SCENE_5C_BASE_25D: Scene25DConfig = {
  id: '5c_base',
  cameraBounds: { minX: 0, maxX: 1280, minY: 0, maxY: 720 },
  cameraZoom: 1,
  navCellPx: 22,
  walkablePolygons: [
    {
      id: 'base_cyber_deck',
      points: [
        { x: 345, y: 295 },
        { x: 990, y: 295 },
        { x: 1215, y: 408 },
        { x: 1135, y: 515 },
        { x: 865, y: 695 },
        { x: 590, y: 695 },
        { x: 172, y: 488 },
        { x: 195, y: 382 },
      ],
    },
  ],
  solidPolygons: [],
};

export function getScene25DConfig(
  scene: ExplorationSceneId
): Scene25DConfig {
  if (scene === '1a_quarto') return SCENE_1A_25D;
  if (scene === '1b_terreo') return SCENE_1B_25D;
  if (scene === '2d_praca') return SCENE_2D_25D;
  if (scene === '2e_escola') return SCENE_2E_25D;
  if (scene === '3a_sala') return SCENE_3A_25D;
  if (scene === '4b_zenite') return SCENE_4B_25D;
  if (scene === '3b_hall') return SCENE_3B_HALL_25D;
  if (scene === '3b_corredor_1f' || scene === '3b_corredor_2f') return SCENE_3B_CORRIDOR_25D;
  if (scene === '3c_patio') return SCENE_3C_COURTYARD_25D;
  if (scene === '3d_telhado') return SCENE_3D_ROOFTOP_25D;
  if (scene === '3e_sala_aula') return SCENE_3E_CLASSROOM_25D;
  if (scene === '5a_centro') return SCENE_5A_CENTRO_25D;
  if (scene === '5b_crown') return SCENE_5B_CROWN_25D;
  if (scene === '5c_base') return SCENE_5C_BASE_25D;
  return SCENE_2A_25D;
}

export function getFootHitbox25D(
  scene: ExplorationSceneId
): FootHitbox {
  if (scene === '1b_terreo') return { halfW: 5.5, height: 8 };
  return { halfW: 8, height: 10 };
}

function boxesOverlap(a: SolidFootBox, b: SolidFootBox): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

export function isPointWalkable25D(
  x: number,
  y: number,
  scene: Scene25DConfig
): boolean {
  let inRoom = false;
  for (const poly of scene.walkablePolygons) {
    if (pointInPolygon(x, y, poly.points)) {
      inRoom = true;
      break;
    }
  }
  if (!inRoom) return false;

  for (const solid of scene.solidPolygons) {
    if (pointInPolygon(x, y, solid.points)) {
      return false;
    }
  }
  return true;
}

export function isFootBlocked25D(
  footX: number,
  footY: number,
  hitbox: FootHitbox,
  scene: Scene25DConfig,
  solidNpcBoxes: SolidFootBox[] = []
): boolean {
  const minX = footX - hitbox.halfW;
  const maxX = footX + hitbox.halfW;
  const minY = footY - hitbox.height;
  const maxY = footY;

  const eps = 0.01;
  const probes: Vec2[] = [
    { x: footX, y: footY - hitbox.height * 0.5 },
    { x: minX + eps, y: minY + eps },
    { x: maxX - eps, y: minY + eps },
    { x: minX + eps, y: maxY - eps },
    { x: maxX - eps, y: maxY - eps },
  ];
  for (const p of probes) {
    if (!isPointWalkable25D(p.x, p.y, scene)) {
      return true;
    }
  }

  const box: SolidFootBox = { minX, maxX, minY, maxY };
  for (const npc of solidNpcBoxes) {
    if (boxesOverlap(box, npc)) {
      return true;
    }
  }
  return false;
}

function resolveAxis25D(
  from: number,
  delta: number,
  isBlocked: (val: number) => boolean
): { value: number; blocked: boolean } {
  if (delta === 0) return { value: from, blocked: false };
  if (isBlocked(from)) {
    return { value: from, blocked: true };
  }
  const maxStepPx = 4;
  const subSteps = Math.max(1, Math.ceil(Math.abs(delta) / maxStepPx));
  let safe = from;
  for (let s = 1; s <= subSteps; s++) {
    const candidate = from + (delta * s) / subSteps;
    if (!isBlocked(candidate)) {
      safe = candidate;
      continue;
    }
    let lo = safe;
    let hi = candidate;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) * 0.5;
      if (isBlocked(mid)) hi = mid;
      else lo = mid;
    }
    return { value: lo, blocked: true };
  }
  return { value: from + delta, blocked: false };
}

/**
 * Bounded radial spiral search that nudges an overlapped foot position
 * smoothly onto the nearest open walkable pixel (never traps the leader).
 */
export function findNearestWalkable25D(
  footX: number,
  footY: number,
  hitbox: FootHitbox,
  scene: Scene25DConfig,
  solidNpcBoxes: SolidFootBox[] = [],
  maxRadius = 48
): Vec2 | null {
  if (!isFootBlocked25D(footX, footY, hitbox, scene, solidNpcBoxes)) {
    return { x: footX, y: footY };
  }
  const ringStep = 4;
  for (let r = ringStep; r <= maxRadius; r += ringStep) {
    const samples = Math.max(8, Math.round((Math.PI * 2 * r) / ringStep));
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      const cx = footX + Math.cos(ang) * r;
      const cy = footY + Math.sin(ang) * r;
      if (!isFootBlocked25D(cx, cy, hitbox, scene, solidNpcBoxes)) {
        return { x: cx, y: cy };
      }
    }
  }
  return null;
}

/**
 * Axis-separated 2.5D polygon movement with <=4px sub-step sweep, automatic
 * nearest-open-floor unstick recovery, binary-search flush stop, and smooth
 * tangential sliding along diagonal polygon walls (e.g., Secret Base, House, School).
 */
export function resolveAxisSeparatedMove25D(
  footX: number,
  footY: number,
  dx: number,
  dy: number,
  hitbox: FootHitbox,
  scene: Scene25DConfig,
  solidNpcBoxes: SolidFootBox[] = []
): { x: number; y: number; blockedX: boolean; blockedY: boolean } {
  let startX = footX;
  let startY = footY;
  if (isFootBlocked25D(startX, startY, hitbox, scene, solidNpcBoxes)) {
    const free = findNearestWalkable25D(startX, startY, hitbox, scene, solidNpcBoxes);
    if (!free) {
      return { x: footX, y: footY, blockedX: true, blockedY: true };
    }
    startX = free.x;
    startY = free.y;
  }
  const stepX = resolveAxis25D(startX, dx, (testX) =>
    isFootBlocked25D(testX, startY, hitbox, scene, solidNpcBoxes)
  );
  const stepY = resolveAxis25D(startY, dy, (testY) =>
    isFootBlocked25D(stepX.value, testY, hitbox, scene, solidNpcBoxes)
  );

  let finalX = stepX.value;
  let finalY = stepY.value;

  // Smooth diagonal wall-sliding when pushing straight into an angled polygon edge
  const reqLen = Math.hypot(dx, dy);
  const movedLen = Math.hypot(finalX - startX, finalY - startY);
  if ((stepX.blocked || stepY.blocked) && reqLen > 0.25 && movedLen < reqLen * 0.45) {
    const baseAngle = Math.atan2(dy, dx);
    const probeOffsets = [0.32, -0.32, 0.62, -0.62, 0.92, -0.92, 1.18, -1.18, 1.36, -1.36];
    let bestX = finalX;
    let bestY = finalY;
    let bestScore = movedLen * 0.9;
    const remLen = reqLen;

    for (let i = 0; i < probeOffsets.length; i++) {
      const ang = baseAngle + probeOffsets[i];
      const candDx = Math.cos(ang) * remLen;
      const candDy = Math.sin(ang) * remLen;
      const tx = startX + candDx;
      const ty = startY + candDy;
      if (!isFootBlocked25D(tx, ty, hitbox, scene, solidNpcBoxes)) {
        // Favor forward progress along the intended direction while keeping smooth speed
        const forward = (candDx * dx + candDy * dy) / reqLen;
        if (forward > 0.05) {
          const score = forward + remLen * 0.25;
          if (score > bestScore) {
            bestScore = score;
            bestX = tx;
            bestY = ty;
          }
        }
      }
    }

    if (bestX !== finalX || bestY !== finalY) {
      finalX = bestX;
      finalY = bestY;
    }
  }

  return {
    x: finalX,
    y: finalY,
    blockedX: stepX.blocked,
    blockedY: stepY.blocked,
  };
}

/**
 * Lightweight A* pathfinder in 2.5D pixel space for smooth tap/click-to-walk across rooms & doorways.
 */
export function findPath25D(
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  hitbox: FootHitbox,
  scene: Scene25DConfig,
  solidNpcBoxes: SolidFootBox[] = []
): Vec2[] {
  const step = scene.navCellPx;
  const cols = Math.ceil(1280 / step);
  const rows = Math.ceil(720 / step);

  const toCell = (x: number, y: number) => ({
    cx: Math.max(0, Math.min(cols - 1, Math.round(x / step))),
    cy: Math.max(0, Math.min(rows - 1, Math.round(y / step))),
  });
  const toPx = (cx: number, cy: number): Vec2 => ({ x: cx * step, y: cy * step });

  const startCell = toCell(startX, startY);
  let targetCell = toCell(goalX, goalY);

  // If the clicked pixel lands inside furniture, snap to the nearest walkable cell within 4 rings
  if (isFootBlocked25D(targetCell.cx * step, targetCell.cy * step, hitbox, scene, solidNpcBoxes)) {
    let foundCx = -1;
    let foundCy = -1;
    let foundDist = Infinity;
    for (let r = 1; r <= 5; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = targetCell.cx + dx;
          const cy = targetCell.cy + dy;
          if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
          const px = cx * step;
          const py = cy * step;
          if (!isFootBlocked25D(px, py, hitbox, scene, solidNpcBoxes)) {
            const d = Math.hypot(px - startX, py - startY) * 0.15 + Math.hypot(dx, dy);
            if (d < foundDist) {
              foundCx = cx;
              foundCy = cy;
              foundDist = d;
            }
          }
        }
      }
      if (foundCx >= 0) break;
    }
    if (foundCx < 0) return [];
    targetCell = { cx: foundCx, cy: foundCy };
  }

  const key = (cx: number, cy: number) => cy * cols + cx;
  const startK = key(startCell.cx, startCell.cy);
  const goalK = key(targetCell.cx, targetCell.cy);
  if (startK === goalK) return [toPx(targetCell.cx, targetCell.cy)];

  const open: number[] = [startK];
  const openSet = new Set<number>([startK]);
  const closed = new Set<number>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startK, 0]]);
  const fScore = new Map<number, number>([
    [startK, Math.hypot(targetCell.cx - startCell.cx, targetCell.cy - startCell.cy)],
  ]);

  const dirs: Array<[number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let iterations = 0;
  while (open.length > 0 && iterations++ < 2600) {
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }
    const curK = open.splice(bestIdx, 1)[0];
    openSet.delete(curK);

    if (curK === goalK) {
      const path: Vec2[] = [];
      let trace: number | undefined = curK;
      while (trace !== undefined && trace !== startK) {
        const cx = trace % cols;
        const cy = Math.floor(trace / cols);
        path.push(toPx(cx, cy));
        trace = cameFrom.get(trace);
      }
      path.reverse();
      return path;
    }

    closed.add(curK);
    const curX = curK % cols;
    const curY = Math.floor(curK / cols);
    const curG = gScore.get(curK) ?? Infinity;

    for (const [dx, dy, cost] of dirs) {
      const nx = curX + dx;
      const ny = curY + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      if (nk !== startK && isFootBlocked25D(nx * step, ny * step, hitbox, scene, solidNpcBoxes)) {
        continue;
      }
      const tentG = curG + cost;
      if (tentG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, curK);
        gScore.set(nk, tentG);
        fScore.set(nk, tentG + Math.hypot(targetCell.cx - nx, targetCell.cy - ny));
        if (!openSet.has(nk)) {
          open.push(nk);
          openSet.add(nk);
        }
      }
    }
  }

  return [];
}
