import { getCollectedLightKeys } from './chapter6';
import {
  OVERWORLD_MAPS,
  type OverworldInteractable,
  type OverworldMapId,
  type OverworldNpcPlacement,
} from './overworldData';

export type OverworldMarkerKind = 'gold_excl' | 'red_swords' | 'green_plus' | 'blue_dollar';

export interface OverworldObjectiveState {
  specialistsUnlocked: boolean;
  defeatedBossIds: readonly string[];
  faragondaKeyCollected: boolean;
  cloudTowerGateOpened: boolean;
  ch5Stage: number;
  chapter6Completed: boolean;
  ch7Stage?: number;
  chapter7Completed?: boolean;
  ch8Stage?: number;
  chapter8Completed?: boolean;
}

export interface OverworldObjectiveInfo {
  text: string;
  targetMap: OverworldMapId;
  collectedKeys: number;
  totalKeys: 3;
  isComplete: boolean;
}

/**
 * Calcula a linha única de objetivo atual exibida no topo da tela de exploração
 * e o mapa de destino usado pela seta dourada pulsante (Wayfinder) nas saídas.
 */
export function resolveCurrentOverworldObjective(
  state: OverworldObjectiveState
): OverworldObjectiveInfo {
  const keys = getCollectedLightKeys({
    specialistsUnlocked: state.specialistsUnlocked,
    defeatedBossIds: state.defeatedBossIds,
    faragondaKeyCollected: state.faragondaKeyCollected,
  });

  if (!keys.allCollected) {
    const forestKey = keys.keys.find((k) => k.id === 'floresta_negra');
    const rfKey = keys.keys.find((k) => k.id === 'fonte_rubra');
    const alfeaKey = keys.keys.find((k) => k.id === 'alfea');

    if (alfeaKey && !alfeaKey.collected && forestKey?.collected && rfKey?.collected) {
      return {
        text: `Chaves de Luz: ${keys.collectedCount}/3 — Fale com Faragonda em Alfea`,
        targetMap: 'escritorio_faragonda',
        collectedKeys: keys.collectedCount,
        totalKeys: 3,
        isComplete: false,
      };
    }
    if (forestKey && !forestKey.collected) {
      return {
        text: `Chaves de Luz: ${keys.collectedCount}/3 — Derrote o Guardião na Floresta Negra`,
        targetMap: 'floresta_negra',
        collectedKeys: keys.collectedCount,
        totalKeys: 3,
        isComplete: false,
      };
    }
    if (rfKey && !rfKey.collected) {
      return {
        text: `Chaves de Luz: ${keys.collectedCount}/3 — Vença o Treino na Fonte Rubra`,
        targetMap: 'fonte_rubra',
        collectedKeys: keys.collectedCount,
        totalKeys: 3,
        isComplete: false,
      };
    }
    return {
      text: `Chaves de Luz: ${keys.collectedCount}/3 — Fale com Faragonda em Alfea`,
      targetMap: 'escritorio_faragonda',
      collectedKeys: keys.collectedCount,
      totalKeys: 3,
      isComplete: false,
    };
  }

  if (!state.cloudTowerGateOpened) {
    return {
      text: 'Chaves de Luz: 3/3 — Abra os Portões da Torre Nebulosa',
      targetMap: 'torre_nebulosa',
      collectedKeys: 3,
      totalKeys: 3,
      isComplete: false,
    };
  }

  if (state.ch5Stage < 3) {
    return {
      text:
        state.ch5Stage === 0
          ? 'Objetivo: Cap. 5 — Fale com Stella no Salão de Alfea'
          : 'Objetivo: Cap. 5 — Enfrente Nephrite no Pátio de Alfea',
      targetMap: state.ch5Stage === 0 ? 'salao_alfea' : 'patio_alfea',
      collectedKeys: 3,
      totalKeys: 3,
      isComplete: false,
    };
  }

  if (!state.chapter6Completed) {
    return {
      text: 'Objetivo: Cap. 6 — Cristais Arco-Íris no Parque de Tóquio',
      targetMap: 'parque_portal_tokyo',
      collectedKeys: 3,
      totalKeys: 3,
      isComplete: false,
    };
  }

  const ch7Stage = state.ch7Stage ?? (state.chapter7Completed ? 3 : 0);
  if (ch7Stage === 0) {
    return {
      text: 'Objetivo: Cap. 7 — Entre no Laboratório da Torre Nebulosa',
      targetMap: 'laboratorio_torre_nebulosa',
      collectedKeys: 3,
      totalKeys: 3,
      isComplete: false,
    };
  }

  if (ch7Stage < 3 && !state.chapter7Completed) {
    return {
      text: 'Objetivo: Cap. 7 — Enfrente Zoisite na Câmara do Coração',
      targetMap: 'coracao_torre_nebulosa',
      collectedKeys: 3,
      totalKeys: 3,
      isComplete: false,
    };
  }

  const ch8Stage = state.ch8Stage ?? 0;
  if (ch8Stage >= 2 && !state.chapter8Completed) {
    return {
      text: 'Cap. 8 — Enfrente Kunzite nas Ruas de Juuban',
      targetMap: 'ruas_juuban',
      collectedKeys: 3,
      totalKeys: 3,
      isComplete: false,
    };
  }

  return {
    text: 'Cap. 8 — Viaje pelo Portal de Magix até as Ruas de Juuban (Tóquio)',
    targetMap: 'ruas_juuban',
    collectedKeys: 3,
    totalKeys: 3,
    isComplete: Boolean(state.chapter8Completed),
  };
}

/**
 * BFS no grafo de saídas/portais entre os 17 mapas para apontar exatamente
 * qual saída (`warp.id`) do mapa atual leva mais rápido ao mapa objetivo.
 */
export function findWayfinderWarpId(
  fromMap: OverworldMapId,
  targetMap: OverworldMapId
): string | null {
  if (fromMap === targetMap) return null;

  const startDef = OVERWORLD_MAPS[fromMap];
  if (!startDef) return null;

  const visited = new Set<OverworldMapId>([fromMap]);
  const queue: Array<{ mapId: OverworldMapId; firstWarpId: string }> = [];

  for (const w of startDef.warps) {
    if (w.targetMap === targetMap) {
      return w.id;
    }
    if (!visited.has(w.targetMap)) {
      visited.add(w.targetMap);
      queue.push({ mapId: w.targetMap, firstWarpId: w.id });
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const def = OVERWORLD_MAPS[cur.mapId];
    if (!def) continue;
    for (const w of def.warps) {
      if (w.targetMap === targetMap) {
        return cur.firstWarpId;
      }
      if (!visited.has(w.targetMap)) {
        visited.add(w.targetMap);
        queue.push({ mapId: w.targetMap, firstWarpId: cur.firstWarpId });
      }
    }
  }

  return null;
}

export interface MarkerContext {
  specialistsUnlocked: boolean;
  faragondaKeyCollected: boolean;
  cloudTowerUnsealed: boolean;
  cloudTowerGateOpened: boolean;
  ch5Stage: number;
  chapter6Completed: boolean;
  ch7Stage?: number;
  chapter7Completed?: boolean;
}

/**
 * Determina o marcador visual claro exibido acima de pontos interativos no mapa:
 * • gold_excl (!)   → Missão Principal / História
 * • red_swords (⚔)  → Desafio de Treino ou Chefe
 * • green_plus (+)  → Cura Gratuita 100% HP/MP
 * • blue_dollar ($) → Loja de Itens Mágicos
 */
export function getInteractableMarkerKind(
  it: OverworldInteractable,
  ctx: MarkerContext
): OverworldMarkerKind | null {
  if (it.id === 'escritorio_faragonda_npc') {
    return ctx.faragondaKeyCollected ? 'green_plus' : 'gold_excl';
  }
  if (it.id === 'alfea_faragonda' || it.id === 'hikawa_altar_rest' || it.id === 'hikawa_brazier_flame') {
    return 'green_plus';
  }
  if (it.kind === 'shop') {
    return 'blue_dollar';
  }
  if (it.kind === 'red_fountain_mission') {
    return 'red_swords';
  }
  if (it.kind === 'seal') {
    return ctx.cloudTowerUnsealed && !ctx.cloudTowerGateOpened ? 'gold_excl' : null;
  }
  if (it.kind === 'ch5_act1_ring') {
    return ctx.ch5Stage === 0 ? 'gold_excl' : null;
  }
  if (it.kind === 'ch5_ambush') {
    return ctx.ch5Stage < 3 ? 'gold_excl' : null;
  }
  if (it.kind === 'ch6_rainbow_crystals') {
    return ctx.ch5Stage >= 3 && !ctx.chapter6Completed ? 'gold_excl' : null;
  }
  if (it.kind === 'ch7_act1_mirta') {
    return ctx.chapter6Completed && (ctx.ch7Stage ?? 0) === 0 ? 'gold_excl' : null;
  }
  if (it.kind === 'ch7_act2_zoisite') {
    return ctx.chapter6Completed && (ctx.ch7Stage ?? 0) >= 1 && !ctx.chapter7Completed
      ? 'red_swords'
      : null;
  }
  if (it.kind === 'rest') {
    return 'green_plus';
  }
  return null;
}

export function getNpcMarkerKind(
  npc: OverworldNpcPlacement,
  ctx: MarkerContext
): OverworldMarkerKind | null {
  if (npc.id === 'npc_sky_rf' || npc.id === 'npc_brandon_rf') {
    return ctx.specialistsUnlocked ? null : 'red_swords';
  }
  if (npc.id === 'npc_faragonda_office') {
    return ctx.faragondaKeyCollected ? 'green_plus' : 'gold_excl';
  }
  if (npc.id === 'npc_faragonda_alfea') {
    return 'green_plus';
  }
  if (npc.id === 'npc_lojista_magix') {
    return 'blue_dollar';
  }
  if (npc.questMarker) {
    return npc.questMarker;
  }
  return null;
}
