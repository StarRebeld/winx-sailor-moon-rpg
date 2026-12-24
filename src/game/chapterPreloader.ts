import type { BattlePhase, ExplorationRenderState, SavedGameState } from './types';

export type ChapterPackId =
  | 'prologue'
  | 'ch1_part1'
  | 'ch1_part2'
  | 'ch2_zenith'
  | 'ch3_school'
  | 'ch3_crown'
  | 'ch4_scene1'
  | 'ch4_hikawa';

export interface ChapterAssetPackSpec {
  id: ChapterPackId;
  label: string;
  characters: string[];
  projectilePrefixes: string[];
  includeAllRemainingProjectiles?: boolean;
}

export const CHAPTER_PACK_ORDER: readonly ChapterPackId[] = [
  'prologue',
  'ch1_part1',
  'ch1_part2',
  'ch2_zenith',
  'ch3_school',
  'ch3_crown',
  'ch4_scene1',
  'ch4_hikawa',
] as const;

export const CHAPTER_ASSET_PACKS: Record<ChapterPackId, ChapterAssetPackSpec> = {
  prologue: {
    id: 'prologue',
    label: 'Prólogo · Salão Dourado',
    characters: ['galaxia', 'mega_trix', 'icy', 'darcy', 'stormy', 'beryl'],
    projectilePrefixes: ['galatica_', 'galaxia_', 'icy_', 'darcy_', 'stormy_', 'beryl_', 'mega_trix_'],
  },
  ch1_part1: {
    id: 'ch1_part1',
    label: 'Capítulo 1 · Casa Tsukino',
    characters: ['bunny_civil', 'bunny_pajama', 'luna', 'ikuko'],
    projectilePrefixes: [],
  },
  ch1_part2: {
    id: 'ch1_part2',
    label: 'Capítulo 1 · Rua das Cerejeiras',
    characters: ['stella_civil', 'stella_uniform', 'sailor_moon', 'stella_winx', 'shadow_fiend'],
    projectilePrefixes: ['sailormoon_', 'sailor_moon_', 'stella_', 'shadow_'],
  },
  ch2_zenith: {
    id: 'ch2_zenith',
    label: 'Capítulo 2 · Zênite',
    characters: ['ami_civil', 'sailor_mercury', 'tecna_civil', 'tecna_winx', 'zenith_drone', 'zenith_robot'],
    projectilePrefixes: ['mercury_', 'tecna_', 'zenith_'],
  },
  ch3_school: {
    id: 'ch3_school',
    label: 'Capítulo 3 · Escola Juuban',
    characters: ['makoto_civil', 'sailor_jupiter'],
    projectilePrefixes: ['jupiter_'],
  },
  ch3_crown: {
    id: 'ch3_crown',
    label: 'Capítulo 3 · Salão Crown & Base',
    characters: ['mamoru_civil'],
    projectilePrefixes: [],
  },
  ch4_scene1: {
    id: 'ch4_scene1',
    label: 'Capítulo 4 · A Guardiã do Amor',
    characters: [
      'sailor_v',
      'sailor_v_explore',
      'artemis',
      'bloom_civil',
      'bloom_winx',
      'flora_civil',
      'flora_winx',
      'morga',
      'knut',
      'dark_specter',
      'tuxedo_mask',
    ],
    projectilePrefixes: [],
    includeAllRemainingProjectiles: true,
  },
  ch4_hikawa: {
    id: 'ch4_hikawa',
    label: 'Capítulo 4 · Templo Hikawa',
    characters: ['rei_civil', 'sailor_mars', 'musa_civil', 'musa_winx', 'jadeite'],
    projectilePrefixes: ['mars_', 'musa_'],
  },
};

/** Maps a live battle phase / exploration scene to its chapter asset pack. */
export function getChapterPackForPhaseOrScene(
  phase: BattlePhase,
  scene?: ExplorationRenderState['scene']
): ChapterPackId {
  if (scene === '1a_quarto' || scene === '1b_terreo') return 'ch1_part1';
  if (scene === '2a_tokyo' || scene === '2d_praca' || scene === '2e_escola') return 'ch1_part2';
  if (scene === '4a_zenite' || scene === '4b_zenite') return 'ch2_zenith';
  if (
    scene === '3a_sala' ||
    scene === '3b_hall' ||
    scene === '3b_corredor_1f' ||
    scene === '3b_corredor_2f' ||
    scene === '3c_patio' ||
    scene === '3d_telhado'
  ) {
    return 'ch3_school';
  }
  if (scene === '5a_centro' || scene === '5b_crown' || scene === '5c_base') return 'ch3_crown';
  if (scene === '4_1_telhado_noturno') return 'ch4_scene1';

  if (phase === 'chapter1_1a' || phase === 'chapter1_1b') return 'ch1_part1';
  if (
    phase === 'chapter1_2a' ||
    phase === 'chapter1_2b_ambush' ||
    phase === 'chapter1_2b_victory' ||
    phase === 'chapter1_2c' ||
    phase === 'chapter1_2d' ||
    phase === 'chapter1_2e'
  ) {
    return 'ch1_part2';
  }
  if (phase === 'chapter2_4a' || phase === 'chapter2_4b') return 'ch2_zenith';
  if (phase === 'chapter1_3a' || phase === 'chapter3_school') return 'ch3_school';
  if (phase === 'chapter4_crown') return 'ch3_crown';
  if (phase === 'chapter4_scene1') return 'ch4_scene1';

  return 'prologue';
}

/**
 * Determines which chapter pack to prioritize immediately behind the Title screen
 * based on existing localStorage save data. When no save exists, defaults to `'prologue'`.
 */
export function resolveInitialChapterPack(
  saved: SavedGameState | null | undefined
): ChapterPackId {
  if (!saved || saved.isPrologueBattle) return 'prologue';
  if (saved.isCh4Scene1Battle || saved.mapId === 'telhado_noturno_ch4') return 'ch4_scene1';
  if (saved.isRooftopBattle || saved.mapId === 'escola_telhado_battle') return 'ch3_school';
  if (saved.isZenithBattle || saved.mapId === 'plataforma_zenite_battle') return 'ch2_zenith';
  if (
    saved.isTokyoBattle ||
    saved.isPlazaBattle ||
    saved.mapId === 'rua_toquio_battle' ||
    saved.mapId === 'praca_comercial_battle'
  ) {
    return 'ch1_part2';
  }
  const scene = saved.exploration?.scene;
  return getChapterPackForPhaseOrScene(saved.phase, scene);
}

/** Orders all chapter packs with `priorityPack` first, avoiding duplicates. */
export function getPreloadQueueOrder(priorityPack: ChapterPackId): ChapterPackId[] {
  return [
    priorityPack,
    ...CHAPTER_PACK_ORDER.filter((id) => id !== priorityPack),
  ];
}

/** Schedules a task during browser idle time with a safe setTimeout fallback for iOS/Safari. */
export function scheduleIdleTask(cb: () => void, timeoutMs = 1200): () => void {
  const win = typeof window !== 'undefined' ? (window as unknown as {
    requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  }) : undefined;

  if (win?.requestIdleCallback && win?.cancelIdleCallback) {
    const id = win.requestIdleCallback(cb, { timeout: timeoutMs });
    return () => win.cancelIdleCallback?.(id);
  }
  const timer = setTimeout(cb, Math.min(timeoutMs, 900));
  return () => clearTimeout(timer);
}

const warmedImageUrls = new Set<string>();
const inFlightImageUrls = new Map<string, Promise<void>>();

export function getPreloadedImageCount(): number {
  return warmedImageUrls.size;
}

export function resetPreloadCacheForTest(): void {
  warmedImageUrls.clear();
  inFlightImageUrls.clear();
}

function loadAndDecodeSingleImage(src: string): Promise<void> {
  if (warmedImageUrls.has(src)) return Promise.resolve();
  const existing = inFlightImageUrls.get(src);
  if (existing) return existing;

  const task = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      inFlightImageUrls.delete(src);
      if (ok) warmedImageUrls.add(src);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true), () => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = src;
  });

  inFlightImageUrls.set(src, task);
  return task;
}

/**
 * Deduplicated, GPU-decoded image warm-up with bounded concurrency so mobile
 * landscape transitions stay smooth without re-downloading cached assets.
 */
export async function preloadImageUrls(
  urls: string[],
  concurrency = 6
): Promise<void> {
  if (typeof Image === 'undefined' || urls.length === 0) {
    return;
  }
  const pending = Array.from(
    new Set(urls.filter((src) => Boolean(src) && !warmedImageUrls.has(src)))
  );
  if (pending.length === 0) return;

  const limit = Math.max(1, Math.min(12, Math.floor(concurrency)));
  let cursor = 0;
  const worker = async () => {
    while (cursor < pending.length) {
      const idx = cursor++;
      await loadAndDecodeSingleImage(pending[idx]);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(limit, pending.length) }, () => worker())
  );
}

/** Non-blocking idle warm-up helper for upcoming chapter backgrounds and sprites. */
export function warmImageUrlsInBackground(urls: string[]): () => void {
  return scheduleIdleTask(() => {
    void preloadImageUrls(urls, 4);
  }, 600);
}
