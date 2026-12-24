import type { Direction, PortraitMood, SpriteAnimState } from '../game/types';
import {
  type EffectChromaKeyMode,
  isOuterDiaryMagentaPixel,
  keyMagentaCosmicPixel,
  keyMagentaPastelPixel,
  keyMagentaSelectivePixel,
  keyMagentaSolarPixel,
  keyMagentaTrixPixel,
  keyMagentaUiMedallionPixel,
  removeStellaEnclosedWhiteIslandsRgba,
} from '../game/combatVfxHelpers';
import { TOKYO_PROPS_GRID, TOKYO_PROP_CELLS, type TokyoPropKind } from '../game/tokyoStreetProps';
import {
  applyGreenScreenChromaKeyRgba,
  applyGreenScreenTransformChromaKeyRgba,
  applySpecialistEmeraldSafeChromaKeyRgba,
  computeFaceCenteredPortraitRect,
  computeStrictGridCellRect,
  FIXED_GREEN_SHEET_SPLITS,
  type OpaquePixelBounds,
} from '../game/crownBasement';
import {
  sliceTransformGridRects,
  stripOuterMagentaFloodFillRgba,
} from '../game/transformSequence';

export interface ProcessedCharacterAssets {
  idle: Record<Direction, HTMLCanvasElement>;
  walk: {
    down: HTMLCanvasElement[];
    left?: HTMLCanvasElement[];
    right: HTMLCanvasElement[];
    up: HTMLCanvasElement[];
  };
  melee: HTMLCanvasElement[];
  cast: HTMLCanvasElement[];
  damage: HTMLCanvasElement[];
  guard: HTMLCanvasElement[];
  defeat: HTMLCanvasElement[];
  extraPoses?: Partial<Record<SpriteAnimState, HTMLCanvasElement[]>>;
  frameWidth: number;
  frameHeight: number;
  anchorX: number;
  anchorY: number;
  walkFps?: number;
  smoothRender?: boolean;
}

export interface ProcessedEffectAssets {
  frames: HTMLCanvasElement[];
  width: number;
  height: number;
}

export type ProcessedPortraitSet = Record<PortraitMood, string>;

export interface CharacterSheetBundleConfig {
  layout?:
    | 'galaxia_3sheet'
    | 'megatrix_2sheet'
    | 'darcy_3x3'
    | 'icy_3x3'
    | 'stormy_3x3'
    | 'beryl_2row'
    | 'bunny_3x3'
    | 'bunny_3x3_dir'
    | 'bunny_pajama_1x4'
    | 'luna_2x3'
    | 'luna_3x3'
    | 'ikuko_2x3'
    | 'hero_3x3'
    | 'ami_3x3'
    | 'tecna_3x2_magenta'
    | 'makoto_3x2_magenta'
    | 'mamoru_3x2_magenta'
    | 'zenith_drone_3x3'
    | 'zenith_robot_3x3'
    | 'ch4_explore_3x3'
    | 'explore_4x4_green'
    | 'ch4_battle_3x3'
    | 'ch4_artemis_2x2_flood'
    | 'ch4_specter_2x2'
    | 'ch4_cutscene_2x2';
  sheet1Url: string;
  sheet2Url?: string;
  sheet3Url?: string;
  smooth?: boolean;
  supersample?: number;
  preserveWhiteClothing?: boolean;
  removeBandAid?: boolean;
}

export interface EffectSheetConfig {
  sheetUrl: string;
  frames: number;
  cellAligned?: boolean;
  cols?: number;
  rows?: number;
  chromaKey?: EffectChromaKeyMode;
  insetPx?: number;
}

interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const NORM_W = 128;
const NORM_H = 120;
const NORM_ANCHOR_X = 64;
const NORM_ANCHOR_Y = 112;
const TARGET_REF_HEIGHT = 86;

const characterAssetCache = new Map<string, ProcessedCharacterAssets>();
const characterLoadingSet = new Set<string>();

const effectAssetCache = new Map<string, ProcessedEffectAssets>();
const effectLoadingSet = new Set<string>();

const portraitAssetCache = new Map<string, ProcessedPortraitSet>();
const portraitLoadingSet = new Set<string>();

const assetListeners = new Set<() => void>();

export function subscribeProcessedAssets(listener: () => void): () => void {
  assetListeners.add(listener);
  return () => {
    assetListeners.delete(listener);
  };
}

function notifyAssetListeners() {
  for (const listener of assetListeners) {
    listener();
  }
}

function loadRawImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function imageToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return c;
}

function isNearWhite(r: number, g: number, b: number, minRgb = 230, maxChroma = 28): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return r >= minRgb && g >= minRgb && b >= minRgb && maxC - minC <= maxChroma;
}

/**
 * Remove fundo branco via flood-fill a partir das bordas externas,
 * preservando destaques internos (brilho nos olhos, núcleos de energia branca).
 * Para sprites chibi, limpa também bolsões internos enclausurados sob os braços/capa
 * sem afetar pequenos reflexos oculares.
 */
function stripWhiteBackground(
  canvas: HTMLCanvasElement,
  options: {
    cleanEnclosedPockets: boolean;
    edgeInset?: number;
    minEnclosedArea?: number;
    floodMinWhite?: number;
    floodMaxChroma?: number;
  }
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const total = w * h;
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const baseMinWhite = options.floodMinWhite ?? 228;
  const baseMaxChroma = options.floodMaxChroma ?? 30;

  const trySeed = (idx: number, minWhite = baseMinWhite, maxChroma = baseMaxChroma) => {
    if (removed[idx]) return;
    const p = idx * 4;
    if (d[p + 3] < 10 || isNearWhite(d[p], d[p + 1], d[p + 2], minWhite, maxChroma)) {
      removed[idx] = 1;
      queue[tail++] = idx;
    }
  };

  const maxInset = Math.max(0, options.edgeInset ?? 0);
  for (let inset = 0; inset <= maxInset; inset++) {
    const minW = inset === 0 ? baseMinWhite : 242;
    const maxC = inset === 0 ? baseMaxChroma : 14;
    const topY = Math.min(h - 1, inset);
    const botY = Math.max(0, h - 1 - inset);
    const leftX = Math.min(w - 1, inset);
    const rightX = Math.max(0, w - 1 - inset);

    for (let x = 0; x < w; x++) {
      trySeed(topY * w + x, minW, maxC);
      trySeed(botY * w + x, minW, maxC);
    }
    for (let y = 0; y < h; y++) {
      trySeed(y * w + leftX, minW, maxC);
      trySeed(y * w + rightX, minW, maxC);
    }
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    if (x > 0) trySeed(idx - 1);
    if (x < w - 1) trySeed(idx + 1);
    if (y > 0) trySeed(idx - w);
    if (y < h - 1) trySeed(idx + w);
  }

  // Opcional: limpa bolsões de fundo branco fechados entre braços/capa em sprites chibi (>= 18 px)
  if (options.cleanEnclosedPockets) {
    const visited = new Uint8Array(total);
    const compQueue = new Int32Array(total);

    for (let start = 0; start < total; start++) {
      if (removed[start] || visited[start]) continue;
      const sp = start * 4;
      if (!isNearWhite(d[sp], d[sp + 1], d[sp + 2], 242, 12)) continue;

      let cHead = 0;
      let cTail = 0;
      visited[start] = 1;
      compQueue[cTail++] = start;
      let touchesDarkOutline = false;

      while (cHead < cTail) {
        const cur = compQueue[cHead++];
        const cx = cur % w;
        const cy = (cur - cx) / w;

        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx < w - 1 ? cur + 1 : -1,
          cy > 0 ? cur - w : -1,
          cy < h - 1 ? cur + w : -1,
        ];

        for (const n of neighbors) {
          if (n < 0 || removed[n]) continue;
          const np = n * 4;
          const nr = d[np];
          const ng = d[np + 1];
          const nb = d[np + 2];
          if (isNearWhite(nr, ng, nb, 240, 14)) {
            if (!visited[n]) {
              visited[n] = 1;
              compQueue[cTail++] = n;
            }
          } else if ((nr + ng + nb) / 3 < 135) {
            touchesDarkOutline = true;
          }
        }
      }

      const minArea = options.minEnclosedArea ?? 18;
      if (cTail >= minArea && touchesDarkOutline) {
        for (let i = 0; i < cTail; i++) {
          removed[compQueue[i]] = 1;
        }
      }
    }
  }

  // Aplica transparência + suavização leve de borda 1px para eliminar halo branco
  for (let idx = 0; idx < total; idx++) {
    const p = idx * 4;
    if (removed[idx]) {
      d[p + 3] = 0;
      continue;
    }

    const x = idx % w;
    const y = (idx - x) / w;
    const hasRemovedNeighbor =
      (x > 0 && removed[idx - 1]) ||
      (x < w - 1 && removed[idx + 1]) ||
      (y > 0 && removed[idx - w]) ||
      (y < h - 1 && removed[idx + w]);

    if (hasRemovedNeighbor) {
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const minCh = Math.min(r, g, b);
      if (minCh >= 205 && chroma <= 34) {
        const faded = Math.max(0, Math.min(255, Math.round((248 - minCh) * 5.2)));
        d[p + 3] = Math.min(d[p + 3], faded);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function findWideSplitGaps(
  hasInk: boolean[],
  expectedSegments: number
): Array<{ start: number; end: number }> {
  const len = hasInk.length;
  let first = -1;
  let last = -1;
  for (let i = 0; i < len; i++) {
    if (hasInk[i]) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1 || last === -1) return [];
  if (expectedSegments <= 1) return [{ start: first, end: last }];

  const gaps: Array<{ start: number; end: number; size: number }> = [];
  let gapStart = -1;
  for (let i = first; i <= last; i++) {
    if (!hasInk[i]) {
      if (gapStart === -1) gapStart = i;
    } else if (gapStart !== -1) {
      gaps.push({ start: gapStart, end: i - 1, size: i - gapStart });
      gapStart = -1;
    }
  }

  // Escolhe exatamente as (expectedSegments - 1) maiores lacunas vazias
  const chosen = [...gaps]
    .sort((a, b) => b.size - a.size)
    .slice(0, expectedSegments - 1)
    .sort((a, b) => a.start - b.start);

  const segments: Array<{ start: number; end: number }> = [];
  let cursor = first;
  for (const gap of chosen) {
    segments.push({ start: cursor, end: gap.start - 1 });
    cursor = gap.end + 1;
  }
  segments.push({ start: cursor, end: last });
  return segments;
}

function computeTightBBox(
  imgData: ImageData,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): BBox | null {
  const { width, data } = imgData;
  let minX = x1;
  let minY = y1;
  let maxX = x0;
  let maxY = y0;
  let found = false;

  for (let y = y0; y <= y1; y++) {
    const rowOff = y * width;
    for (let x = x0; x <= x1; x++) {
      const a = data[(rowOff + x) * 4 + 3];
      if (a > 16) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found) return null;
  return { minX, minY, maxX, maxY };
}

function extractGridClusters(
  cleanCanvas: HTMLCanvasElement,
  rowCounts: number[]
): Array<Array<{ canvas: HTMLCanvasElement; bbox: BBox }>> {
  const w = cleanCanvas.width;
  const h = cleanCanvas.height;
  const ctx = cleanCanvas.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const rowHasInk = new Array<boolean>(h).fill(false);
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (d[(rowOff + x) * 4 + 3] > 16) {
        rowHasInk[y] = true;
        break;
      }
    }
  }

  const rowBands = findWideSplitGaps(rowHasInk, rowCounts.length);
  const result: Array<Array<{ canvas: HTMLCanvasElement; bbox: BBox }>> = [];

  for (let r = 0; r < rowBands.length; r++) {
    const band = rowBands[r];
    const expectedCols = rowCounts[r] ?? 1;
    const colHasInk = new Array<boolean>(w).fill(false);
    for (let x = 0; x < w; x++) {
      for (let y = band.start; y <= band.end; y++) {
        if (d[(y * w + x) * 4 + 3] > 16) {
          colHasInk[x] = true;
          break;
        }
      }
    }

    const colSegs = findWideSplitGaps(colHasInk, expectedCols);
    const rowFrames: Array<{ canvas: HTMLCanvasElement; bbox: BBox }> = [];

    for (const seg of colSegs) {
      const bbox = computeTightBBox(imgData, seg.start, band.start, seg.end, band.end);
      if (!bbox) continue;
      const bw = bbox.maxX - bbox.minX + 1;
      const bh = bbox.maxY - bbox.minY + 1;
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = bw;
      frameCanvas.height = bh;
      const fCtx = frameCanvas.getContext('2d')!;
      fCtx.drawImage(
        cleanCanvas,
        bbox.minX,
        bbox.minY,
        bw,
        bh,
        0,
        0,
        bw,
        bh
      );
      rowFrames.push({ canvas: frameCanvas, bbox });
    }
    result.push(rowFrames);
  }

  return result;
}

/**
 * Normaliza cada quadro para o ponto âncora central inferior (pés da personagem),
 * mantendo proporção exata entre folhas diferentes e zero trepidação.
 */
function normalizeCharacterFrame(
  frameCanvas: HTMLCanvasElement,
  scale: number,
  liftPx = 0,
  opts?: {
    frameW?: number;
    frameH?: number;
    anchorX?: number;
    anchorY?: number;
    smooth?: boolean;
  }
): HTMLCanvasElement {
  const fw = opts?.frameW ?? NORM_W;
  const fh = opts?.frameH ?? NORM_H;
  const ax = opts?.anchorX ?? NORM_ANCHOR_X;
  const ay = opts?.anchorY ?? NORM_ANCHOR_Y;
  const smooth = opts?.smooth ?? false;

  const out = document.createElement('canvas');
  out.width = fw;
  out.height = fh;
  const ctx = out.getContext('2d')!;
  if (smooth) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  } else {
    ctx.imageSmoothingEnabled = false;
  }

  const dw = Math.max(1, Math.round(frameCanvas.width * scale));
  const dh = Math.max(1, Math.round(frameCanvas.height * scale));
  const dx = Math.round(ax - dw / 2);
  const dy = Math.round(ay - dh - liftPx);

  ctx.drawImage(frameCanvas, 0, 0, frameCanvas.width, frameCanvas.height, dx, dy, dw, dh);
  return out;
}

function mirrorCanvasHorizontal(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return out;
}

async function processMegaTrixSheets(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  if (!bundle.sheet2Url) return;
  const [img1, img2] = await Promise.all([
    loadRawImage(bundle.sheet1Url),
    loadRawImage(bundle.sheet2Url),
  ]);

  const clean1 = stripWhiteBackground(imageToCanvas(img1), { cleanEnclosedPockets: true });
  const clean2 = stripWhiteBackground(imageToCanvas(img2), { cleanEnclosedPockets: true });

  // Folha 1 (2x2): Sup-Esq = Frente (Idle), Sup-Dir = Esquerda, Inf-Esq = Direita, Inf-Dir = Costas
  const rows1 = extractGridClusters(clean1, [2, 2]);
  // Folha 2 (2x3): Linha 0 = 3 frames voando de frente; Linha 1 = 3 frames voando para a direita
  const rows2 = extractGridClusters(clean2, [3, 3]);

  const idleDownRaw = rows1[0][0];
  const idleLeftRaw = rows1[0][1];
  const idleRightRaw = rows1[1][0];
  const idleUpRaw = rows1[1][1];

  const walkDownRaw = rows2[0].slice(0, 3);
  const walkRightRaw = rows2[1].slice(0, 3);

  const bossRefHeight = 90;
  const refHeight1 = idleDownRaw.canvas.height;
  const refHeight2 =
    walkDownRaw.reduce((sum, f) => sum + f.canvas.height, 0) /
    Math.max(1, walkDownRaw.length);

  const scale1 = bossRefHeight / refHeight1;
  const scale2 = bossRefHeight / refHeight2;

  const idleUpNorm = normalizeCharacterFrame(idleUpRaw.canvas, scale1);
  // Levitação suave ao voar para cima (costas)
  const walkUp0 = normalizeCharacterFrame(idleUpRaw.canvas, scale1, 0);
  const walkUp1 = normalizeCharacterFrame(idleUpRaw.canvas, scale1, 3);
  const walkUp2 = normalizeCharacterFrame(idleUpRaw.canvas, scale1, 5);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: normalizeCharacterFrame(idleDownRaw.canvas, scale1),
      left: normalizeCharacterFrame(idleLeftRaw.canvas, scale1),
      right: normalizeCharacterFrame(idleRightRaw.canvas, scale1),
      up: idleUpNorm,
    },
    walk: {
      down: walkDownRaw.map((f) => normalizeCharacterFrame(f.canvas, scale2)),
      right: walkRightRaw.map((f) => normalizeCharacterFrame(f.canvas, scale2)),
      up: [walkUp0, walkUp1, walkUp2],
    },
    melee: [
      normalizeCharacterFrame(walkRightRaw[1].canvas, scale2),
      normalizeCharacterFrame(walkRightRaw[2].canvas, scale2),
      normalizeCharacterFrame(walkRightRaw[0].canvas, scale2),
    ],
    // 3º frame da Linha 1 com aura roxa intensa (usado no início do Trigger 2 antes do clarão)
    cast: [normalizeCharacterFrame(walkDownRaw[2].canvas, scale2)],
    damage: [normalizeCharacterFrame(walkDownRaw[0].canvas, scale2, 4)],
    guard: [normalizeCharacterFrame(walkDownRaw[1].canvas, scale2)],
    defeat: [normalizeCharacterFrame(idleDownRaw.canvas, scale1)],
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processDarcySheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: true,
  });

  // Folha 3x3 da Darcy:
  // Linha 0: Idle/Combate, Ataque Físico Melee, Caminhada
  // Linha 1: Conjuração 1, Conjuração 2, Caminhada/Avanço
  // Linha 2: Hurt (Dano), Guard (Escudo Roxo), Defeat (Ajoelhada/KO)
  const rows = extractGridClusters(clean, [3, 3, 3]);
  const idleRaw = rows[0][0];
  const meleeRaw = rows[0][1];
  const walk1Raw = rows[0][2];
  const cast1Raw = rows[1][0];
  const cast2Raw = rows[1][1];
  const walk2Raw = rows[1][2];
  const hurtRaw = rows[2][0];
  const guardRaw = rows[2][1];
  const defeatRaw = rows[2][2];

  const scale = TARGET_REF_HEIGHT / idleRaw.canvas.height;
  const idleRight = normalizeCharacterFrame(idleRaw.canvas, scale);
  const idleLeft = mirrorCanvasHorizontal(idleRight);
  const walk1Norm = normalizeCharacterFrame(walk1Raw.canvas, scale);
  const walk2Norm = normalizeCharacterFrame(walk2Raw.canvas, scale);
  const meleeNorm = normalizeCharacterFrame(meleeRaw.canvas, scale);
  const cast1Norm = normalizeCharacterFrame(cast1Raw.canvas, scale);
  const cast2Norm = normalizeCharacterFrame(cast2Raw.canvas, scale);
  const hurtNorm = normalizeCharacterFrame(hurtRaw.canvas, scale, 4);
  const guardNorm = normalizeCharacterFrame(guardRaw.canvas, scale);
  const defeatNorm = normalizeCharacterFrame(defeatRaw.canvas, scale);

  const walkCycle = [walk1Norm, idleRight, walk2Norm];

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleRight,
      right: idleRight,
      up: idleRight,
      left: idleLeft,
    },
    walk: {
      down: walkCycle,
      right: walkCycle,
      up: walkCycle,
    },
    melee: [idleRight, meleeNorm, meleeNorm],
    cast: [cast1Norm, cast2Norm, cast2Norm],
    damage: [hurtNorm],
    guard: [guardNorm],
    defeat: [defeatNorm],
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processBerylSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: true,
  });

  // Folha 2 linhas da Rainha Beryl:
  // Linha 0 (4): Frente (Idle), Esquerda, Direita, Costas
  // Linha 1 (5): 3 frames caminhando + 2 frames erguendo o cajado com magia roxa
  const rows = extractGridClusters(clean, [4, 5]);
  const idleDownRaw = rows[0][0];
  const idleLeftRaw = rows[0][1];
  const idleRightRaw = rows[0][2];
  const idleUpRaw = rows[0][3];

  const walkRaw = rows[1].slice(0, 3);
  const castRaw = rows[1].slice(3, 5);

  const berylRefHeight = 82;
  const scale = berylRefHeight / idleDownRaw.canvas.height;

  const idleDownNorm = normalizeCharacterFrame(idleDownRaw.canvas, scale);
  const idleLeftNorm = normalizeCharacterFrame(idleLeftRaw.canvas, scale);
  const idleRightNorm = normalizeCharacterFrame(idleRightRaw.canvas, scale);
  const idleUpNorm = normalizeCharacterFrame(idleUpRaw.canvas, scale);

  const walkDownNorm = walkRaw.map((f) => normalizeCharacterFrame(f.canvas, scale));
  const castNorm = castRaw.map((f) => normalizeCharacterFrame(f.canvas, scale));

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleDownNorm,
      left: idleLeftNorm,
      right: idleRightNorm,
      up: idleUpNorm,
    },
    walk: {
      down: walkDownNorm,
      right: [
        idleRightNorm,
        normalizeCharacterFrame(idleRightRaw.canvas, scale, 3),
        idleRightNorm,
      ],
      up: [
        idleUpNorm,
        normalizeCharacterFrame(idleUpRaw.canvas, scale, 3),
        idleUpNorm,
      ],
    },
    melee: [idleDownNorm, ...castNorm],
    cast: castNorm,
    damage: [normalizeCharacterFrame(idleDownRaw.canvas, scale, 4)],
    guard: [castNorm[0]],
    defeat: [idleDownNorm],
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processBunnyCivilSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: true,
    floodMinWhite: 242,
    floodMaxChroma: 14,
  });

  // Folha 3x3 da Bunny (Forma Civil):
  // Linha 0: Frente parada, Correndo com torrada na boca, Caminhada alegre
  // Linha 1: Assustada, Tropeço/Queda, Sentada tonta com estrelinhas
  // Linha 2: Falando/gesticulando, Segurando broche lunar, Caminhada normal
  const rows = extractGridClusters(clean, [3, 3, 3]);
  const idleFrontRaw = rows[0][0];
  const toastRunRaw = rows[0][1];
  const walkHappyRaw = rows[0][2];
  const surprisedRaw = rows[1][0];
  const fallRaw = rows[1][1];
  const dizzyRaw = rows[1][2];
  const talkRaw = rows[2][0];
  const cheerRaw = rows[2][1];
  const walkNormalRaw = rows[2][2];

  const scale = 88 / idleFrontRaw.canvas.height;

  const idleDown = normalizeCharacterFrame(idleFrontRaw.canvas, scale);
  const toastRun = normalizeCharacterFrame(toastRunRaw.canvas, scale);
  const toastRunBob = normalizeCharacterFrame(toastRunRaw.canvas, scale, 3);
  const walkHappy = normalizeCharacterFrame(walkHappyRaw.canvas, scale);
  const walkNormal = normalizeCharacterFrame(walkNormalRaw.canvas, scale);
  const surprised = normalizeCharacterFrame(surprisedRaw.canvas, scale, 2);
  const fall = normalizeCharacterFrame(fallRaw.canvas, scale);
  const dizzy = normalizeCharacterFrame(dizzyRaw.canvas, scale);
  const talk = normalizeCharacterFrame(talkRaw.canvas, scale);
  const cheer = normalizeCharacterFrame(cheerRaw.canvas, scale);

  const idleRight = walkNormal;
  const idleLeft = mirrorCanvasHorizontal(idleRight);
  const walkUp0 = normalizeCharacterFrame(idleFrontRaw.canvas, scale, 0);
  const walkUp1 = normalizeCharacterFrame(idleFrontRaw.canvas, scale, 3);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleDown,
      right: idleRight,
      left: idleLeft,
      up: idleDown,
    },
    walk: {
      down: [walkNormal, walkHappy],
      right: [walkNormal, walkHappy],
      up: [walkUp0, walkUp1],
    },
    melee: [idleDown, surprised, cheer],
    cast: [cheer, cheer],
    damage: [fall],
    guard: [surprised],
    defeat: [dizzy],
    extraPoses: {
      toast_run: [toastRun, toastRunBob],
      fall: [fall],
      dizzy: [dizzy],
      surprised: [surprised],
      talk: [talk],
      cheer: [cheer],
    },
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processBunnyPajamaSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: true,
    floodMinWhite: 242,
    floodMaxChroma: 14,
  });

  // Folha 1x4 da Bunny de Pijama Rosa:
  // Frame 0: deitada (ignorado) | Frame 1: parada bocejando (Idle) | Frames 2 e 3: caminhando de pijama
  const rows = extractGridClusters(clean, [4]);
  const frames = rows[0] ?? [];
  const idleYawnRaw = frames[1] ?? frames[0];
  const walk1Raw = frames[2] ?? idleYawnRaw;
  const walk2Raw = frames[3] ?? walk1Raw;

  const scale = 88 / Math.max(1, idleYawnRaw.canvas.height);

  const idleYawn = normalizeCharacterFrame(idleYawnRaw.canvas, scale);
  const idleLeft = mirrorCanvasHorizontal(idleYawn);
  const walk1 = normalizeCharacterFrame(walk1Raw.canvas, scale);
  const walk2 = normalizeCharacterFrame(walk2Raw.canvas, scale);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleYawn,
      right: idleYawn,
      left: idleLeft,
      up: idleYawn,
    },
    walk: {
      down: [walk1, walk2],
      right: [walk1, walk2],
      up: [walk1, walk2],
    },
    melee: [idleYawn],
    cast: [idleYawn],
    damage: [idleYawn],
    guard: [idleYawn],
    defeat: [idleYawn],
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

/**
 * Processa folhas 3x3 direcionais da Bunny (Pijama e Uniforme Escolar)
 * e, opcionalmente, a folha horizontal 1x4 da queda na escada (sheet2Url).
 * - cleanEnclosedPockets: false para preservar camisa branca, meias e detalhes dos olhos.
 * - Linha 0 = Frente (Down), Linha 1 = Costas (Up), Linha 2 = Direita (espelhada p/ Esquerda).
 * - Ciclo de caminhada: Col 1 -> Col 0 -> Col 2 -> Col 0.
 */
async function processBunny4DirSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const [img1, img2] = await Promise.all([
    loadRawImage(bundle.sheet1Url),
    bundle.sheet2Url ? loadRawImage(bundle.sheet2Url) : Promise.resolve(null),
  ]);

  const isSmooth = Boolean(bundle.smooth);
  const ss = Math.max(1, bundle.supersample ?? 1);
  const frameW = NORM_W * ss;
  const frameH = NORM_H * ss;
  const anchorX = NORM_ANCHOR_X * ss;
  const anchorY = NORM_ANCHOR_Y * ss;
  const normOpts = { frameW, frameH, anchorX, anchorY, smooth: isSmooth };

  const clean1 = stripWhiteBackground(imageToCanvas(img1), {
    cleanEnclosedPockets: false,
    edgeInset: isSmooth ? 0 : undefined,
    floodMinWhite: isSmooth ? 236 : 232,
    floodMaxChroma: isSmooth ? 20 : 22,
  });
  if (isSmooth && !bundle.preserveWhiteClothing) {
    // Limpa bolsões puros #FFFFFF presos entre as maria-chiquinhas e os braços/ombros sem afetar a blusa azulada
    removeCoolNeutralEnclosedPockets(clean1, 60);
  }

  const rows = extractGridClusters(clean1, [3, 3, 3]);
  const downRow = rows[0] ?? [];
  const upRow = rows[1] ?? [];
  const rightRow = rows[2] ?? [];

  const downIdleRaw = downRow[0];
  const downWalk1Raw = downRow[1] ?? downIdleRaw;
  const downWalk2Raw = downRow[2] ?? downIdleRaw;

  const upIdleRaw = upRow[0] ?? downIdleRaw;
  const upWalk1Raw = upRow[1] ?? upIdleRaw;
  const upWalk2Raw = upRow[2] ?? upIdleRaw;

  const rightIdleRaw = rightRow[0] ?? downIdleRaw;
  const rightWalk1Raw = rightRow[1] ?? rightIdleRaw;
  const rightWalk2Raw = rightRow[2] ?? rightIdleRaw;

  // Escala única ancorada nos pés da pose frontal parada para evitar saltos de tamanho
  const scale = (88 * ss) / Math.max(1, downIdleRaw.canvas.height);

  const idleDown = normalizeCharacterFrame(downIdleRaw.canvas, scale, 0, normOpts);
  const walkDown1 = normalizeCharacterFrame(downWalk1Raw.canvas, scale, 0, normOpts);
  const walkDown2 = normalizeCharacterFrame(downWalk2Raw.canvas, scale, 0, normOpts);

  const idleUp = normalizeCharacterFrame(upIdleRaw.canvas, scale, 0, normOpts);
  const walkUp1 = normalizeCharacterFrame(upWalk1Raw.canvas, scale, 0, normOpts);
  const walkUp2 = normalizeCharacterFrame(upWalk2Raw.canvas, scale, 0, normOpts);

  const idleRight = normalizeCharacterFrame(rightIdleRaw.canvas, scale, 0, normOpts);
  const walkRight1 = normalizeCharacterFrame(rightWalk1Raw.canvas, scale, 0, normOpts);
  const walkRight2 = normalizeCharacterFrame(rightWalk2Raw.canvas, scale, 0, normOpts);
  const idleLeft = mirrorCanvasHorizontal(idleRight);

  let extraPoses: Partial<Record<SpriteAnimState, HTMLCanvasElement[]>> | undefined;
  let damageFrames = [idleDown];
  let defeatFrames = [idleDown];

  if (img2) {
    const clean2 = stripWhiteBackground(imageToCanvas(img2), {
      cleanEnclosedPockets: false,
      floodMinWhite: 232,
      floodMaxChroma: 22,
    });
    const tumbleRows = extractGridClusters(clean2, [4]);
    const tFrames = tumbleRows[0] ?? [];
    if (tFrames.length > 0) {
      const slipRaw = tFrames[0];
      const rollRaw = tFrames[1] ?? slipRaw;
      const landRaw = tFrames[2] ?? rollRaw;
      const dizzyRaw = tFrames[3] ?? landRaw;

      // Escala proporcional única para os 4 quadros da queda (evita achatamento/escala irregular)
      const tumbleScale = (78 * ss) / Math.max(1, slipRaw.canvas.height);
      const tumbleSlip = normalizeCharacterFrame(slipRaw.canvas, tumbleScale, 0, normOpts);
      const tumbleRoll = normalizeCharacterFrame(rollRaw.canvas, tumbleScale, 4 * ss, normOpts);
      const tumbleLand = normalizeCharacterFrame(landRaw.canvas, tumbleScale, 0, normOpts);
      const tumbleDizzy = normalizeCharacterFrame(dizzyRaw.canvas, tumbleScale, 0, normOpts);

      extraPoses = {
        stair_slip: [tumbleSlip],
        stair_roll: [tumbleRoll],
        stair_land: [tumbleLand],
        fall: [tumbleSlip, tumbleRoll],
        dizzy: [tumbleDizzy],
        surprised: [tumbleSlip],
      };
      damageFrames = [tumbleLand];
      defeatFrames = [tumbleDizzy];
    }
  }

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleDown,
      up: idleUp,
      right: idleRight,
      left: idleLeft,
    },
    walk: {
      down: [walkDown1, idleDown, walkDown2, idleDown],
      up: [walkUp1, idleUp, walkUp2, idleUp],
      right: [walkRight1, idleRight, walkRight2, idleRight],
    },
    melee: [idleDown],
    cast: [idleDown],
    damage: damageFrames,
    guard: [idleDown],
    defeat: defeatFrames,
    extraPoses,
    frameWidth: frameW,
    frameHeight: frameH,
    anchorX,
    anchorY,
    walkFps: 6,
    smoothRender: isSmooth,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processLunaSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: true,
    floodMinWhite: 242,
    floodMaxChroma: 14,
  });

  // Folha 2x3 da Luna (com 2 band-aids cruzados na testa):
  // Linha 0: Sentada neutra, Sentada feliz, Assustada pulando
  // Linha 1: Andando 1, Andando 2, Sentada falando/repreendendo
  const rows = extractGridClusters(clean, [3, 3]);
  const idleFrontRaw = rows[0][0];
  const happyRaw = rows[0][1];
  const shockedRaw = rows[0][2];
  const walk1Raw = rows[1][0];
  const walk2Raw = rows[1][1];
  const talkRaw = rows[1][2];

  const scale = 50 / idleFrontRaw.canvas.height;

  const idleDown = normalizeCharacterFrame(idleFrontRaw.canvas, scale);
  const happy = normalizeCharacterFrame(happyRaw.canvas, scale);
  const shocked = normalizeCharacterFrame(shockedRaw.canvas, scale, 3);
  const walk1 = normalizeCharacterFrame(walk1Raw.canvas, scale);
  const walk2 = normalizeCharacterFrame(walk2Raw.canvas, scale);
  const talk = normalizeCharacterFrame(talkRaw.canvas, scale);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleDown,
      right: walk1,
      left: mirrorCanvasHorizontal(walk1),
      up: idleDown,
    },
    walk: {
      down: [walk1, walk2],
      right: [walk1, walk2],
      up: [walk1, walk2],
    },
    melee: [shocked],
    cast: [talk],
    damage: [shocked],
    guard: [idleDown],
    defeat: [shocked],
    extraPoses: {
      cheer: [happy],
      surprised: [shocked],
      talk: [talk],
    },
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

function stripLunaBandAid(source: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;
  ctx.drawImage(source, 0, 0);

  const w = out.width;
  const h = out.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const total = w * h;

  const isCoolDarkFur = (idx: number): boolean => {
    const o = idx * 4;
    const a = d[o + 3];
    if (a < 180) return false;
    const r = d[o];
    const g = d[o + 1];
    const b = d[o + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= 18 && lum <= 122 && b >= r - 8 && r - b <= 10;
  };

  const isBeigeCore = (idx: number): boolean => {
    const o = idx * 4;
    if (d[o + 3] < 190) return false;
    const r = d[o];
    const g = d[o + 1];
    const b = d[o + 2];
    return r >= 150 && g >= 110 && b >= 70 && r - g >= 13 && g - b >= 12 && r - b >= 32;
  };

  const visited = new Uint8Array(total);
  const finalMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let patchedAny = false;

  for (let start = 0; start < total; start++) {
    if (visited[start] || !isBeigeCore(start)) continue;
    let qh = 0;
    let qt = 0;
    queue[qt++] = start;
    visited[start] = 1;
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;

    while (qh < qt) {
      const cur = queue[qh++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      if (cx > 0) {
        const n = cur - 1;
        if (!visited[n] && isBeigeCore(n)) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
      if (cx + 1 < w) {
        const n = cur + 1;
        if (!visited[n] && isBeigeCore(n)) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
      if (cy > 0) {
        const n = cur - w;
        if (!visited[n] && isBeigeCore(n)) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
      if (cy + 1 < h) {
        const n = cur + w;
        if (!visited[n] && isBeigeCore(n)) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
    }

    const area = qt;
    if (area < 10) continue;

    // Band-Aid sits surrounded by cool charcoal fur on the forehead
    const pad = 4;
    const x0 = Math.max(0, minX - pad);
    const x1 = Math.min(w - 1, maxX + pad);
    const y0 = Math.max(0, minY - pad);
    const y1 = Math.min(h - 1, maxY + pad);
    let borderChecked = 0;
    let darkFurHits = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (x >= minX && x <= maxX && y >= minY && y <= maxY) continue;
        borderChecked++;
        if (isCoolDarkFur(y * w + x)) darkFurHits++;
      }
    }
    if (borderChecked === 0 || darkFurHits / borderChecked < 0.35) continue;

    patchedAny = true;
    for (let i = 0; i < qt; i++) {
      finalMask[queue[i]] = 1;
    }
  }

  if (!patchedAny) return out;

  // Dilate mask by 2px into thin warm/brown Band-Aid outline without eating cool dark fur
  for (let pass = 0; pass < 2; pass++) {
    const toAdd: number[] = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (finalMask[idx]) continue;
        const o = idx * 4;
        if (d[o + 3] < 140) continue;
        const hasNeighbor =
          finalMask[idx - 1] ||
          finalMask[idx + 1] ||
          finalMask[idx - w] ||
          finalMask[idx + w];
        if (!hasNeighbor) continue;
        const r = d[o];
        const g = d[o + 1];
        const b = d[o + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (r - b >= 12 || (r > b + 6 && lum > 80)) {
          toAdd.push(idx);
        }
      }
    }
    for (const idx of toAdd) finalMask[idx] = 1;
  }

  // Fill each masked pixel by interpolating nearest unmasked cool fur above/below/left/right
  let fallbackR = 60;
  let fallbackG = 60;
  let fallbackB = 74;
  let fbCount = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (let i = 0; i < total; i++) {
    if (finalMask[i]) continue;
    if (!isCoolDarkFur(i)) continue;
    const x = i % w;
    const y = (i - x) / w;
    if (
      (x > 2 && finalMask[i - 3]) ||
      (x + 3 < w && finalMask[i + 3]) ||
      (y > 2 && finalMask[i - 3 * w]) ||
      (y + 3 < h && finalMask[i + 3 * w])
    ) {
      const o = i * 4;
      sumR += d[o];
      sumG += d[o + 1];
      sumB += d[o + 2];
      fbCount++;
    }
  }
  if (fbCount > 0) {
    fallbackR = sumR / fbCount;
    fallbackG = sumG / fbCount;
    fallbackB = sumB / fbCount;
  }

  const copy = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!finalMask[idx]) continue;

      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accW = 0;
      const dirs: ReadonlyArray<[number, number]> = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dx, dy] of dirs) {
        let nx = x + dx;
        let ny = y + dy;
        let dist = 1;
        while (nx >= 0 && nx < w && ny >= 0 && ny < h && dist < 160) {
          const nIdx = ny * w + nx;
          if (!finalMask[nIdx] && copy[nIdx * 4 + 3] >= 180) {
            const no = nIdx * 4;
            const nr = copy[no];
            const ng = copy[no + 1];
            const nb = copy[no + 2];
            const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
            if (lum >= 20 && lum <= 125 && nb >= nr - 8) {
              const weight = 1 / dist;
              accR += nr * weight;
              accG += ng * weight;
              accB += nb * weight;
              accW += weight;
              break;
            }
          }
          nx += dx;
          ny += dy;
          dist++;
        }
      }

      const o = idx * 4;
      if (accW > 0) {
        d[o] = Math.round(accR / accW);
        d[o + 1] = Math.round(accG / accW);
        d[o + 2] = Math.round(accB / accW);
      } else {
        d[o] = Math.round(fallbackR);
        d[o + 1] = Math.round(fallbackG);
        d[o + 2] = Math.round(fallbackB);
      }
      d[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

async function processLuna3x3Sheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const isSmooth = Boolean(bundle.smooth);
  const ss = Math.max(1, bundle.supersample ?? 1);
  const frameW = NORM_W * ss;
  const frameH = NORM_H * ss;
  const anchorX = NORM_ANCHOR_X * ss;
  const anchorY = NORM_ANCHOR_Y * ss;
  const normOpts = { frameW, frameH, anchorX, anchorY, smooth: isSmooth };

  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: false,
    edgeInset: isSmooth ? 0 : undefined,
    floodMinWhite: isSmooth ? 236 : 232,
    floodMaxChroma: isSmooth ? 20 : 22,
  });
  if (isSmooth) {
    removeCoolNeutralEnclosedPockets(clean, 60);
  }

  // Folha 3x3 da Luna (com curativo na testa; removido quando bundle.removeBandAid === true):
  // Linha 0: Sentada neutra (0,0), Andando esquerda (0,1), Andando direita (0,2)
  // Linha 1: Brava/soprando (1,0), Arranhão com arco vermelho (1,1), Pulo no ar (1,2)
  // Linha 2: Sentada empoleirada observando (2,0), Assustada (2,1), Feliz acenando (2,2)
  const rows = extractGridClusters(clean, [3, 3, 3]);
  const r0 = rows[0] ?? [];
  const r1 = rows[1] ?? [];
  const r2 = rows[2] ?? [];

  const maybeClean = (c: HTMLCanvasElement): HTMLCanvasElement =>
    bundle.removeBandAid ? stripLunaBandAid(c) : c;

  const sitRaw = r0[0];
  const walkLeftRaw = r0[1] ?? sitRaw;
  const walkRightRaw = r0[2] ?? sitRaw;
  const angryRaw = r1[0] ?? sitRaw;
  const scratchRaw = r1[1] ?? angryRaw;
  const jumpRaw = r1[2] ?? sitRaw;
  const perchRaw = r2[0] ?? sitRaw;
  const shockRaw = r2[1] ?? sitRaw;
  const happyRaw = r2[2] ?? sitRaw;

  const scale = (62 * ss) / Math.max(1, sitRaw.canvas.height);
  const sit = normalizeCharacterFrame(maybeClean(sitRaw.canvas), scale, 0, normOpts);
  const walkLeft = normalizeCharacterFrame(maybeClean(walkLeftRaw.canvas), scale, 0, normOpts);
  const walkRight = normalizeCharacterFrame(maybeClean(walkRightRaw.canvas), scale, 0, normOpts);
  const angry = normalizeCharacterFrame(maybeClean(angryRaw.canvas), scale, 0, normOpts);
  const scratch = normalizeCharacterFrame(maybeClean(scratchRaw.canvas), scale, 0, normOpts);
  const jump = normalizeCharacterFrame(maybeClean(jumpRaw.canvas), scale, 8 * ss, normOpts);
  const perch = normalizeCharacterFrame(maybeClean(perchRaw.canvas), scale, 0, normOpts);
  const shock = normalizeCharacterFrame(maybeClean(shockRaw.canvas), scale, 0, normOpts);
  const happy = normalizeCharacterFrame(maybeClean(happyRaw.canvas), scale, 0, normOpts);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: sit,
      right: sit,
      left: mirrorCanvasHorizontal(sit),
      up: perch,
    },
    walk: {
      down: [walkRight, sit, mirrorCanvasHorizontal(walkRight), sit],
      right: [walkRight, sit],
      up: [walkLeft, sit],
    },
    melee: [scratch],
    cast: [jump],
    damage: [shock],
    guard: [perch],
    defeat: [shock],
    extraPoses: {
      sit: [sit],
      angry: [angry],
      jump: [jump],
      perch: [perch],
      surprised: [shock],
      cheer: [happy],
      talk: [happy],
    },
    frameWidth: frameW,
    frameHeight: frameH,
    anchorX,
    anchorY,
    walkFps: 6,
    smoothRender: isSmooth,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processIkukoSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: true,
    floodMinWhite: 242,
    floodMaxChroma: 14,
  });

  // Folha 2x3 da Mãe (Ikuko Tsukino):
  // Linha 0: Frente parada, Brava mãos na cintura, Acenando
  // Linha 1: Perfil esquerdo, Perfil direito (sem o frame com fogão desenhado)
  const rows = extractGridClusters(clean, [3, 3]);
  const idleFrontRaw = rows[0][0];
  const angryRaw = rows[0][1];
  const waveRaw = rows[0][2];
  const leftRaw = rows[1][0];
  const rightRaw = rows[1][1];

  const scale = 88 / idleFrontRaw.canvas.height;

  const idleDown = normalizeCharacterFrame(idleFrontRaw.canvas, scale);
  const angry = normalizeCharacterFrame(angryRaw.canvas, scale);
  const wave = normalizeCharacterFrame(waveRaw.canvas, scale);
  const idleLeft = normalizeCharacterFrame(leftRaw.canvas, scale);
  const idleRight = normalizeCharacterFrame(rightRaw.canvas, scale);
  const idleRightBob = normalizeCharacterFrame(rightRaw.canvas, scale, 2);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleDown,
      left: idleLeft,
      right: idleRight,
      up: idleRight,
    },
    walk: {
      down: [idleDown, normalizeCharacterFrame(idleFrontRaw.canvas, scale, 2)],
      right: [idleRight, idleRightBob],
      up: [idleRight, idleRightBob],
    },
    melee: [angry],
    cast: [wave],
    damage: [angry],
    guard: [angry],
    defeat: [idleDown],
    extraPoses: {
      angry: [angry],
      cheer: [wave],
      cook: [idleRight],
      talk: [angry],
    },
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

function cropTightNonEmptyCell(
  clean: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): HTMLCanvasElement {
  const cell = cropCanvasRegion(clean, sx, sy, sw, sh);
  const ctx = cell.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, cell.width, cell.height);
  const bbox = computeTightBBox(imgData, 0, 0, cell.width - 1, cell.height - 1);
  if (!bbox) return cell;
  return cropCanvasRegion(
    cell,
    bbox.minX,
    bbox.minY,
    Math.max(1, bbox.maxX - bbox.minX + 1),
    Math.max(1, bbox.maxY - bbox.minY + 1)
  );
}

/**
 * Slices a uniform 3x3 battle sprite sheet (Sailor Moon, Fairy Stella, Dimensional Shadow Fiend):
 * Row 0: Idle (0,0), Melee (0,1), Walk (0,2)
 * Row 1: Cast (1,0), Guard/Shield Aura (1,1), Dash/Run (1,2)
 * Row 2: Damage (2,0), Guard Stance (2,1), Defeat (2,2)
 */
async function processHero3x3Sheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const isSmooth = bundle.smooth ?? true;
  const ss = Math.max(1, bundle.supersample ?? 2);
  const frameW = NORM_W * ss;
  const frameH = NORM_H * ss;
  const anchorX = NORM_ANCHOR_X * ss;
  const anchorY = NORM_ANCHOR_Y * ss;
  const normOpts = { frameW, frameH, anchorX, anchorY, smooth: isSmooth };

  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: false,
    edgeInset: 0,
    floodMinWhite: 236,
    floodMaxChroma: 20,
  });
  // Only clean enclosed neutral pockets on dark shadow enemies and pure-white enclosed gaps on Stella
  if (templateId === 'shadow_fiend') {
    removeCoolNeutralEnclosedPockets(clean, 110);
  } else if (templateId === 'stella_winx') {
    const sCtx = clean.getContext('2d', { willReadFrequently: true })!;
    const sImg = sCtx.getImageData(0, 0, clean.width, clean.height);
    removeStellaEnclosedWhiteIslandsRgba(sImg.data, clean.width, clean.height, 45);
    sCtx.putImageData(sImg, 0, 0);
  }

  const cellW = Math.floor(clean.width / 3);
  const cellH = Math.floor(clean.height / 3);
  const slice = (r: number, c: number) =>
    cropTightNonEmptyCell(clean, c * cellW, r * cellH, cellW, cellH);

  const idleRaw = slice(0, 0);
  const meleeRaw = slice(0, 1);
  const walkRaw = slice(0, 2);
  const castRaw = slice(1, 0);
  const shieldRaw = slice(1, 1);
  const dashRaw = slice(1, 2);
  const damageRaw = slice(2, 0);
  const guardRaw = slice(2, 1);
  const defeatRaw = slice(2, 2);

  // Use idle height as reference scale so shields/auras don't shrink the character body
  const baseTargetH = templateId === 'shadow_fiend' ? 100 : 92;
  const scale = (baseTargetH * ss) / Math.max(1, idleRaw.height);

  const orientRight = (src: HTMLCanvasElement, facesLeft: boolean) =>
    facesLeft ? mirrorCanvasHorizontal(src) : src;

  const isMoon = templateId === 'sailor_moon';
  const isStella = templateId === 'stella_winx';
  const isJupiter = templateId === 'sailor_jupiter';

  // Verified per-sheet raw orientations so ALL normalized frames face RIGHT by default:
  // - sailor_moon (image_4206a66a): idle/walk/dash/damage/defeat face LEFT; melee/cast/shield/guard face RIGHT
  // - stella_winx (image_8c9fad52): idle/melee/walk/dash/damage/guard/defeat face LEFT; cast/shield face RIGHT
  // - shadow_fiend (image_4633ffb6): all 9 frames already face RIGHT
  // - sailor_jupiter: all 9 frames already face RIGHT (1:guard, 2:melee, 3:victory, 4:cast, 5:buff, 6:run, 7:dmg, 8:block, 9:ko)
  const idleRight = orientRight(
    normalizeCharacterFrame(idleRaw, scale, 0, normOpts),
    isMoon || isStella
  );
  const idleLeft = mirrorCanvasHorizontal(idleRight);
  const melee = orientRight(
    normalizeCharacterFrame(meleeRaw, scale, 0, normOpts),
    isStella
  );
  const walk1 = orientRight(
    normalizeCharacterFrame(walkRaw, scale, 0, normOpts),
    isMoon || isStella
  );
  const dash = orientRight(
    normalizeCharacterFrame(dashRaw, scale, 4 * ss, normOpts),
    isMoon || isStella
  );
  const cast = normalizeCharacterFrame(castRaw, scale, 0, normOpts);
  const shield = normalizeCharacterFrame(
    shieldRaw,
    Math.min(scale, (108 * ss) / Math.max(1, shieldRaw.height)),
    0,
    normOpts
  );
  const damage = orientRight(
    normalizeCharacterFrame(damageRaw, scale, 0, normOpts),
    isMoon || isStella
  );
  const guard = orientRight(
    normalizeCharacterFrame(guardRaw, scale, 0, normOpts),
    isStella
  );
  const defeat = orientRight(
    normalizeCharacterFrame(defeatRaw, scale, 0, normOpts),
    isMoon || isStella
  );

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleRight,
      right: idleRight,
      left: idleLeft,
      up: idleRight,
    },
    walk: {
      down: isJupiter ? [dash, idleRight, dash] : [idleRight, walk1, dash],
      right: isJupiter ? [dash, idleRight, dash] : [idleRight, walk1, dash],
      up: isJupiter ? [dash, idleRight, dash] : [idleRight, walk1, dash],
    },
    melee: [melee, melee, idleRight],
    cast: [cast, cast, cast],
    damage: [damage],
    guard: [guard],
    defeat: [defeat],
    extraPoses: isJupiter
      ? {
          cheer: [walk1],
          jump: [dash],
          talk: [cast],
          angry: [melee],
          guard: [guard],
        }
      : {
          cheer: [shield],
          jump: [dash],
          talk: [cast],
          angry: [melee],
        },
    frameWidth: frameW,
    frameHeight: frameH,
    anchorX,
    anchorY,
    walkFps: 8,
    smoothRender: isSmooth,
  };

  characterAssetCache.set(templateId, processed);

  // Auto-populate square dialogue/HUD portraits only if no dedicated HD 2x2 portrait sheet is registered
  if (
    (templateId === 'sailor_mercury' || templateId === 'tecna_winx') &&
    !PRESERVE_BACKDROP_PORTRAIT_IDS.has(templateId)
  ) {
    portraitAssetCache.set(templateId, {
      neutral: cropSquarePortraitDataUrl(idleRaw),
      battle: cropSquarePortraitDataUrl(castRaw),
      damage: cropSquarePortraitDataUrl(damageRaw),
      cutin: cropSquarePortraitDataUrl(shieldRaw),
    });
  }
  notifyAssetListeners();
}

async function processExplore4x4GreenSheet(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const rows = 4;
  const cols = 4;
  const cellW = img.naturalWidth / cols;
  const cellH = img.naturalHeight / rows;
  const trimmedCells: HTMLCanvasElement[][] = [];

  for (let r = 0; r < rows; r++) {
    const rowArr: HTMLCanvasElement[] = [];
    for (let c = 0; c < cols; c++) {
      const sx = Math.round(c * cellW);
      const sy = Math.round(r * cellH);
      const sw = Math.max(1, Math.round((c + 1) * cellW) - sx);
      const sh = Math.max(1, Math.round((r + 1) * cellH) - sy);

      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = sw;
      rawCanvas.height = sh;
      const rctx = rawCanvas.getContext('2d', { willReadFrequently: true });
      if (!rctx) {
        rowArr.push(rawCanvas);
        continue;
      }
      rctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const imgData = rctx.getImageData(0, 0, sw, sh);
      applyGreenScreenChromaKeyRgba(imgData.data, sw, sh);
      rctx.putImageData(imgData, 0, 0);

      let minX = sw;
      let minY = sh;
      let maxX = -1;
      let maxY = -1;
      const d = imgData.data;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (d[(y * sw + x) * 4 + 3] > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < minX || maxY < minY) {
        rowArr.push(rawCanvas);
        continue;
      }

      const pad = 2;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, minY - pad);
      const bw = Math.min(sw - bx, maxX - minX + 1 + pad * 2);
      const bh = Math.min(sh - by, maxY - minY + 1 + pad * 2);

      const trimmed = document.createElement('canvas');
      trimmed.width = bw;
      trimmed.height = bh;
      const tctx = trimmed.getContext('2d');
      if (tctx) {
        tctx.drawImage(rawCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      }
      rowArr.push(trimmed);
    }
    trimmedCells.push(rowArr);
  }

  // Single uniform scale from idle.down so every direction and walk step shares identical height & foot anchor
  const refHeight = Math.max(1, trimmedCells[0]?.[0]?.height ?? TARGET_REF_HEIGHT);
  const scale = TARGET_REF_HEIGHT / refHeight;
  const smooth = bundle.smooth ?? false;
  const norm = (canvas: HTMLCanvasElement, liftPx = 0) =>
    normalizeCharacterFrame(canvas, scale, liftPx, { smooth });

  const downIdle = norm(trimmedCells[0][0]);
  const leftIdle = norm(trimmedCells[1][0]);
  const rightIdle = norm(trimmedCells[2][0]);
  const upIdle = norm(trimmedCells[3][0]);

  const downWalk = [norm(trimmedCells[0][1]), norm(trimmedCells[0][2]), norm(trimmedCells[0][3])];
  const leftWalk = [norm(trimmedCells[1][1]), norm(trimmedCells[1][2]), norm(trimmedCells[1][3])];
  const rightWalk = [norm(trimmedCells[2][1]), norm(trimmedCells[2][2]), norm(trimmedCells[2][3])];
  const upWalk = [norm(trimmedCells[3][1]), norm(trimmedCells[3][2]), norm(trimmedCells[3][3])];

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: downIdle,
      left: leftIdle,
      right: rightIdle,
      up: upIdle,
    },
    walk: {
      down: downWalk,
      left: leftWalk,
      right: rightWalk,
      up: upWalk,
    },
    melee: [rightIdle, rightWalk[0], rightWalk[2]],
    cast: [downIdle, downWalk[0], downIdle],
    damage: [norm(trimmedCells[0][0], 3)],
    guard: [downIdle],
    defeat: [downIdle],
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
    walkFps: 8,
    smoothRender: smooth,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

async function processCharacterSheets(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  try {
    if (bundle.layout === 'explore_4x4_green') {
      await processExplore4x4GreenSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'megatrix_2sheet') {
      await processMegaTrixSheets(templateId, bundle);
      return;
    }
    if (
      bundle.layout === 'darcy_3x3' ||
      bundle.layout === 'icy_3x3' ||
      bundle.layout === 'stormy_3x3'
    ) {
      await processDarcySheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'beryl_2row') {
      await processBerylSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'bunny_3x3') {
      await processBunnyCivilSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'bunny_3x3_dir') {
      await processBunny4DirSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'bunny_pajama_1x4') {
      await processBunnyPajamaSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'luna_2x3') {
      await processLunaSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'luna_3x3') {
      await processLuna3x3Sheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'ikuko_2x3') {
      await processIkukoSheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'hero_3x3') {
      await processHero3x3Sheet(templateId, bundle);
      return;
    }
    if (bundle.layout === 'ami_3x3') {
      await processAmiCivilBundle(templateId, bundle);
      return;
    }
    if (
      bundle.layout === 'tecna_3x2_magenta' ||
      bundle.layout === 'makoto_3x2_magenta' ||
      bundle.layout === 'mamoru_3x2_magenta'
    ) {
      await processTecnaCivilBundle(
        templateId,
        bundle,
        bundle.layout === 'makoto_3x2_magenta' || bundle.layout === 'mamoru_3x2_magenta'
          ? 0.01
          : 0.025
      );
      return;
    }
    if (bundle.layout === 'zenith_drone_3x3' || bundle.layout === 'zenith_robot_3x3') {
      await processZenithEnemyBundle(
        templateId,
        bundle,
        bundle.layout === 'zenith_drone_3x3' ? 'drone' : 'robot'
      );
      return;
    }

    if (!bundle.sheet2Url || !bundle.sheet3Url) return;
    const [img1, img2, img3] = await Promise.all([
      loadRawImage(bundle.sheet1Url),
      loadRawImage(bundle.sheet2Url),
      loadRawImage(bundle.sheet3Url),
    ]);

    const clean1 = stripWhiteBackground(imageToCanvas(img1), { cleanEnclosedPockets: true });
    const clean2 = stripWhiteBackground(imageToCanvas(img2), { cleanEnclosedPockets: true });
    const clean3 = stripWhiteBackground(imageToCanvas(img3), { cleanEnclosedPockets: true });

    // Folha 1: Linha 0 = Idle Frente, Esquerda, Direita (3); Linha 1 = Idle Costas (1)
    const rows1 = extractGridClusters(clean1, [3, 1]);
    // Folha 2: Linha 0 = Walk (3 frente + 3 lado direito); Linha 1 = Melee (3); Linha 2 = Cast (3)
    const rows2 = extractGridClusters(clean2, [6, 3, 3]);
    // Folha 3: Linha 0 = Hurt, Guard Escudo Dourado, Defeat (3)
    const rows3 = extractGridClusters(clean3, [3]);

    const idleDownRaw = rows1[0][0];
    const idleLeftRaw = rows1[0][1];
    const idleRightRaw = rows1[0][2];
    const idleUpRaw = rows1[1][0];

    const walkDownRaw = rows2[0].slice(0, 3);
    const walkRightRaw = rows2[0].slice(3, 6);
    const meleeRaw = rows2[1].slice(0, 3);
    const castRaw = rows2[2].slice(0, 3);

    const hurtRaw = rows3[0][0];
    const guardRaw = rows3[0][1];
    const defeatRaw = rows3[0][2];

    const refHeight1 = idleDownRaw.canvas.height;
    const refHeight2 =
      walkDownRaw.reduce((sum, f) => sum + f.canvas.height, 0) /
      Math.max(1, walkDownRaw.length);
    const refHeight3 = guardRaw.canvas.height;

    const scale1 = TARGET_REF_HEIGHT / refHeight1;
    const scale2 = TARGET_REF_HEIGHT / refHeight2;
    const scale3 = TARGET_REF_HEIGHT / refHeight3;

    const idleUpNorm = normalizeCharacterFrame(idleUpRaw.canvas, scale1);
    // Passo sutil ao caminhar de costas (sem trepidação e alinhado pelos pés)
    const walkUp0 = normalizeCharacterFrame(idleUpRaw.canvas, scale1, 0);
    const walkUp1 = normalizeCharacterFrame(idleUpRaw.canvas, scale1, 2);
    const walkUp2 = normalizeCharacterFrame(idleUpRaw.canvas, scale1, 0);

    const processed: ProcessedCharacterAssets = {
      idle: {
        down: normalizeCharacterFrame(idleDownRaw.canvas, scale1),
        left: normalizeCharacterFrame(idleLeftRaw.canvas, scale1),
        right: normalizeCharacterFrame(idleRightRaw.canvas, scale1),
        up: idleUpNorm,
      },
      walk: {
        down: walkDownRaw.map((f) => normalizeCharacterFrame(f.canvas, scale2)),
        right: walkRightRaw.map((f) => normalizeCharacterFrame(f.canvas, scale2)),
        up: [walkUp0, walkUp1, walkUp2],
      },
      melee: meleeRaw.map((f) => normalizeCharacterFrame(f.canvas, scale2)),
      cast: castRaw.map((f) => normalizeCharacterFrame(f.canvas, scale2)),
      damage: [normalizeCharacterFrame(hurtRaw.canvas, scale3, 4)],
      guard: [normalizeCharacterFrame(guardRaw.canvas, scale3)],
      defeat: [normalizeCharacterFrame(defeatRaw.canvas, scale3)],
      frameWidth: NORM_W,
      frameHeight: NORM_H,
      anchorX: NORM_ANCHOR_X,
      anchorY: NORM_ANCHOR_Y,
    };

    characterAssetCache.set(templateId, processed);
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar sprite sheets de ${templateId}:`, err);
  } finally {
    characterLoadingSet.delete(templateId);
  }
}

export function getProcessedCharacterAssets(
  templateId: string,
  bundle?: CharacterSheetBundleConfig | null
): ProcessedCharacterAssets | null {
  const cached = characterAssetCache.get(templateId);
  if (cached) return cached;
  if (bundle && !characterLoadingSet.has(templateId)) {
    characterLoadingSet.add(templateId);
    void processCharacterSheets(templateId, bundle);
  }
  return null;
}

export function resolveCharacterFrame(
  assets: ProcessedCharacterAssets,
  animState: SpriteAnimState,
  direction: Direction,
  animTimer: number
): { canvas: HTMLCanvasElement; flipX: boolean } {
  const safeTimer = Number.isFinite(animTimer) && animTimer > 0 ? animTimer : 0;
  const fallback =
    assets.idle[direction] ??
    assets.idle.down ??
    assets.idle.right ??
    assets.idle.left ??
    assets.idle.up;
  const pickLoop = (frames: HTMLCanvasElement[] | undefined, fps: number): HTMLCanvasElement => {
    if (!frames || frames.length === 0) return fallback;
    const raw = Math.floor(safeTimer * fps);
    const idx = ((raw % frames.length) + frames.length) % frames.length;
    return frames[idx] ?? fallback;
  };
  const pickClamped = (frames: HTMLCanvasElement[] | undefined, fps: number): HTMLCanvasElement => {
    if (!frames || frames.length === 0) return fallback;
    const raw = Math.floor(safeTimer * fps);
    const idx = Math.max(0, Math.min(frames.length - 1, raw));
    return frames[idx] ?? fallback;
  };

  const extra = assets.extraPoses?.[animState];
  if (extra && extra.length > 0) {
    return { canvas: pickLoop(extra, 8), flipX: direction === 'left' };
  }

  if (animState === 'idle') {
    // Folha 1 possui frente, esquerda, direita e costas originais (sem espelhar idle)
    return { canvas: fallback, flipX: false };
  }

  if (animState === 'walk') {
    const fps = assets.walkFps ?? 8;
    if (direction === 'left') {
      if (assets.walk.left && assets.walk.left.length > 0) {
        return { canvas: pickLoop(assets.walk.left, fps), flipX: false };
      }
      return { canvas: pickLoop(assets.walk.right, fps), flipX: true };
    }
    if (direction === 'right') {
      return { canvas: pickLoop(assets.walk.right, fps), flipX: false };
    }
    if (direction === 'up') {
      return { canvas: pickLoop(assets.walk.up, fps), flipX: false };
    }
    return { canvas: pickLoop(assets.walk.down, fps), flipX: false };
  }

  if (animState === 'melee') {
    return { canvas: pickClamped(assets.melee, 10), flipX: direction === 'left' };
  }

  if (animState === 'cast') {
    return { canvas: pickClamped(assets.cast, 9), flipX: direction === 'left' };
  }

  if (animState === 'guard') {
    return { canvas: assets.guard[0] ?? fallback, flipX: direction === 'left' };
  }

  if (animState === 'defeat') {
    return { canvas: assets.defeat[0] ?? fallback, flipX: direction === 'left' };
  }

  // damage
  return { canvas: assets.damage[0] ?? fallback, flipX: direction === 'left' };
}

/**
 * Chroma-key suave para VFX em fundo magenta puro (#FF00FF):
 * calcula a contaminação de magenta por pixel, remove o fundo via unmixing
 * aditivo preservando transparências das bolhas/hexágonos/feixes luminosos
 * e aplica despill anti-borda-rosa.
 */
function stripMagentaBackground(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const w = out.width;
  const h = out.height;

  // Amostra o fundo nos 4 cantos (tipicamente 255, 0, 255)
  const corners = [
    [4, 4],
    [Math.max(0, w - 5), 4],
    [4, Math.max(0, h - 5)],
    [Math.max(0, w - 5), Math.max(0, h - 5)],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const [cx, cy] of corners) {
    const cp = (cy * w + cx) * 4;
    bgR += d[cp];
    bgG += d[cp + 1];
    bgB += d[cp + 2];
  }
  bgR /= corners.length;
  bgG /= corners.length;
  bgB /= corners.length;
  const safeBgR = Math.max(200, bgR);
  const safeBgG = Math.min(35, bgG);
  const safeBgB = Math.max(200, bgB);

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const a = d[i + 3];
    if (a === 0) continue;

    // Distância euclidiana direta ao magenta puro de fundo
    const dist = Math.hypot(r - safeBgR, g - safeBgG, b - safeBgB);
    if (dist <= 40) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
      continue;
    }

    // Excesso de magenta: em #FF00FF, R e B são máximos e G é zero
    const magExcess = Math.min(r, b) - g;
    if (magExcess <= 0) {
      // Pixel puramente frio/verde/ciano/branco: preserva 100% intacto
      continue;
    }

    if (magExcess >= 210 && r > 175 && b > 175) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
      continue;
    }

    // Fração de fundo magenta misturada ao brilho aditivo do efeito
    const bgAmt = Math.min(1, magExcess / 238);
    // Rampa suave nas pontas evita serrilhado ou névoa residual rosa
    const smoothBg =
      bgAmt < 0.08 ? bgAmt * 0.65 : Math.min(1, (bgAmt - 0.04) / 0.92);
    const fgAlpha = Math.max(0, Math.min(1, 1 - smoothBg));

    if (fgAlpha <= 0.03) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
      continue;
    }

    const inv = 1 / Math.max(0.14, fgAlpha);
    let nr = (r - smoothBg * safeBgR) * inv;
    let ng = (g - smoothBg * safeBgG) * inv;
    let nb = (b - smoothBg * safeBgB) * inv;

    // Despill suave anti-borda-rosa mantendo o azul das bolhas/água e o verde dos hexágonos
    if (smoothBg > 0.14 && nr > ng + 6) {
      nr = ng + (nr - ng) * 0.18;
    }
    if (smoothBg > 0.35 && nr > ng) {
      nr = ng;
    }

    d[i] = Math.max(0, Math.min(255, Math.round(nr)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(ng)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(nb)));
    d[i + 3] = Math.max(0, Math.min(255, Math.round(a * fgAlpha)));
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

function stripMagentaWithPixelFn(
  src: HTMLCanvasElement,
  keyFn: (
    r: number,
    g: number,
    b: number,
    a: number,
    bgR: number,
    bgG: number,
    bgB: number
  ) => { r: number; g: number; b: number; a: number }
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const w = out.width;
  const h = out.height;

  const corners = [
    [4, 4],
    [Math.max(0, w - 5), 4],
    [4, Math.max(0, h - 5)],
    [Math.max(0, w - 5), Math.max(0, h - 5)],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const [cx, cy] of corners) {
    const cp = (cy * w + cx) * 4;
    bgR += d[cp];
    bgG += d[cp + 1];
    bgB += d[cp + 2];
  }
  bgR /= corners.length;
  bgG /= corners.length;
  bgB /= corners.length;

  for (let i = 0; i < d.length; i += 4) {
    const res = keyFn(d[i], d[i + 1], d[i + 2], d[i + 3], bgR, bgG, bgB);
    d[i] = res.r;
    d[i + 1] = res.g;
    d[i + 2] = res.b;
    d[i + 3] = res.a;
  }
  ctx.putImageData(imgData, 0, 0);
  return out;
}

async function processEffectSheet(
  effectId: string,
  config: EffectSheetConfig
): Promise<void> {
  try {
    const img = await loadRawImage(config.sheetUrl);
    const rawCanvas = imageToCanvas(img);
    const keyMode = config.chromaKey;
    const clean =
      keyMode === 'magenta'
        ? stripMagentaBackground(rawCanvas)
        : keyMode === 'magenta_selective'
        ? stripMagentaWithPixelFn(rawCanvas, keyMagentaSelectivePixel)
        : keyMode === 'magenta_solar'
        ? stripMagentaWithPixelFn(rawCanvas, keyMagentaSolarPixel)
        : keyMode === 'magenta_pastel'
        ? stripMagentaWithPixelFn(rawCanvas, keyMagentaPastelPixel)
        : keyMode === 'magenta_cosmic'
        ? stripMagentaWithPixelFn(rawCanvas, keyMagentaCosmicPixel)
        : keyMode === 'magenta_trix'
        ? stripMagentaWithPixelFn(rawCanvas, keyMagentaTrixPixel)
        : stripWhiteBackground(rawCanvas, {
            cleanEnclosedPockets: false,
            edgeInset: config.cellAligned ? 2 : 0,
            floodMinWhite: config.cellAligned ? 242 : 228,
            floodMaxChroma: config.cellAligned ? 14 : 30,
          });

    // Grade 2D (ex.: 3 colunas × 2 linhas = 6 quadros em ordem de leitura)
    if (config.cols && config.rows && config.cols > 0 && config.rows > 0) {
      const cols = config.cols;
      const rows = config.rows;
      const cellW = Math.floor(clean.width / cols);
      const cellH = Math.floor(clean.height / rows);
      const inset = Math.max(0, Math.floor(config.insetPx ?? 0));
      const normalized: HTMLCanvasElement[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (normalized.length >= config.frames) break;
          const sx = Math.round((c * clean.width) / cols) + inset;
          const sy = Math.round((r * clean.height) / rows) + inset;
          const sw = Math.max(1, Math.min(cellW - inset * 2, clean.width - sx));
          const sh = Math.max(1, Math.min(cellH - inset * 2, clean.height - sy));
          normalized.push(cropCanvasRegion(clean, sx, sy, sw, sh));
        }
      }
      effectAssetCache.set(effectId, {
        frames: normalized,
        width: Math.max(1, cellW - inset * 2),
        height: Math.max(1, cellH - inset * 2),
      });
      notifyAssetListeners();
      return;
    }

    if (config.cellAligned && config.frames > 1) {
      const cols = config.frames;
      const cellW = Math.floor(clean.width / cols);
      const halfH = clean.height / 2;
      const ctx = clean.getContext('2d', { willReadFrequently: true })!;
      const imgData = ctx.getImageData(0, 0, clean.width, clean.height);

      let maxRx = 0;
      let maxRy = 0;
      for (let c = 0; c < cols; c++) {
        const x0 = c * cellW;
        const x1 = Math.min(clean.width - 1, (c + 1) * cellW - 1);
        const cx = x0 + cellW / 2;
        const bbox = computeTightBBox(imgData, x0, 0, x1, clean.height - 1);
        if (!bbox) continue;
        maxRx = Math.max(maxRx, Math.abs(bbox.minX - cx), Math.abs(bbox.maxX - cx));
        maxRy = Math.max(maxRy, Math.abs(bbox.minY - halfH), Math.abs(bbox.maxY - halfH));
      }

      const halfSpan = Math.max(
        16,
        Math.min(
          Math.floor(cellW / 2) - 2,
          Math.floor(clean.height / 2) - 2,
          Math.ceil(Math.max(maxRx, maxRy)) + 4
        )
      );
      const boxSize = halfSpan * 2;
      const sy = Math.round(halfH - halfSpan);

      const normalized: HTMLCanvasElement[] = [];
      for (let c = 0; c < cols; c++) {
        const cx = c * cellW + cellW / 2;
        const sx = Math.round(cx - halfSpan);
        const frame = cropCanvasRegion(clean, sx, sy, boxSize, boxSize);
        normalized.push(frame);
      }

      effectAssetCache.set(effectId, {
        frames: normalized,
        width: boxSize,
        height: boxSize,
      });
      notifyAssetListeners();
      return;
    }

    const rows = extractGridClusters(clean, [config.frames]);
    const rawFrames = rows[0] ?? [];
    if (rawFrames.length === 0) return;

    const maxW = rawFrames.reduce((m, f) => Math.max(m, f.canvas.width), 1);
    const maxH = rawFrames.reduce((m, f) => Math.max(m, f.canvas.height), 1);

    const normalized = rawFrames.map((f) => {
      const c = document.createElement('canvas');
      c.width = maxW;
      c.height = maxH;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      const dx = Math.round((maxW - f.canvas.width) / 2);
      const dy = Math.round((maxH - f.canvas.height) / 2);
      ctx.drawImage(f.canvas, dx, dy);
      return c;
    });

    effectAssetCache.set(effectId, {
      frames: normalized,
      width: maxW,
      height: maxH,
    });
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar efeito mágico ${effectId}:`, err);
  } finally {
    effectLoadingSet.delete(effectId);
  }
}

export function getProcessedEffectAssets(
  effectId: string,
  config?: EffectSheetConfig | null
): ProcessedEffectAssets | null {
  const cached = effectAssetCache.get(effectId);
  if (cached) return cached;
  if (config && !effectLoadingSet.has(effectId)) {
    effectLoadingSet.add(effectId);
    void processEffectSheet(effectId, config);
  }
  return null;
}

function isNearBlack(r: number, g: number, b: number): boolean {
  return r < 85 && g < 85 && b < 85;
}

function findDividerGutter(
  imgData: ImageData,
  axis: 'x' | 'y',
  approxCenter: number
): { start: number; end: number } {
  const { width, height, data } = imgData;
  const searchRadius = Math.max(40, Math.round((axis === 'x' ? width : height) * 0.08));
  const minIdx = Math.max(10, Math.round(approxCenter - searchRadius));
  const maxIdx = Math.min(
    (axis === 'x' ? width : height) - 10,
    Math.round(approxCenter + searchRadius)
  );

  let bestStart = Math.round(approxCenter);
  let bestEnd = Math.round(approxCenter);
  let runStart = -1;
  let longest = 0;

  for (let i = minIdx; i <= maxIdx; i++) {
    let whiteCount = 0;
    let blackCount = 0;
    const sampleCount = axis === 'x' ? height : width;
    for (let s = 0; s < sampleCount; s += 2) {
      const px = axis === 'x' ? i : s;
      const py = axis === 'x' ? s : i;
      const p = (py * width + px) * 4;
      if (isNearWhite(data[p], data[p + 1], data[p + 2], 244, 14)) {
        whiteCount += 1;
      } else if (isNearBlack(data[p], data[p + 1], data[p + 2])) {
        blackCount += 1;
      }
    }
    const ratioWhite = whiteCount / (sampleCount / 2);
    const ratioBlack = blackCount / (sampleCount / 2);
    const isGutterLine = ratioWhite > 0.92 || ratioBlack > 0.72;
    if (isGutterLine) {
      if (runStart === -1) runStart = i;
      if (i - runStart + 1 > longest) {
        longest = i - runStart + 1;
        bestStart = runStart;
        bestEnd = i;
      }
    } else {
      runStart = -1;
    }
  }

  return { start: bestStart, end: bestEnd };
}

function cropCanvasRegion(
  src: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  return out;
}

function trimPanelBorder(canvas: HTMLCanvasElement, maxTrim = 22): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const { data } = ctx.getImageData(0, 0, w, h);

  const isRowBorder = (y: number) => {
    let border = 0;
    for (let x = 0; x < w; x += 2) {
      const p = (y * w + x) * 4;
      if (
        isNearWhite(data[p], data[p + 1], data[p + 2], 244, 14) ||
        isNearBlack(data[p], data[p + 1], data[p + 2])
      ) {
        border += 1;
      }
    }
    return border / (w / 2) > 0.68;
  };
  const isColBorder = (x: number) => {
    let border = 0;
    for (let y = 0; y < h; y += 2) {
      const p = (y * w + x) * 4;
      if (
        isNearWhite(data[p], data[p + 1], data[p + 2], 244, 14) ||
        isNearBlack(data[p], data[p + 1], data[p + 2])
      ) {
        border += 1;
      }
    }
    return border / (h / 2) > 0.68;
  };

  let left = 0;
  let right = w - 1;
  let top = 0;
  let bottom = h - 1;
  while (left < maxTrim && isColBorder(left)) left++;
  while (w - 1 - right < maxTrim && isColBorder(right)) right--;
  while (top < maxTrim && isRowBorder(top)) top++;
  while (h - 1 - bottom < maxTrim && isRowBorder(bottom)) bottom--;

  if (left === 0 && top === 0 && right === w - 1 && bottom === h - 1) return canvas;
  return cropCanvasRegion(canvas, left, top, Math.max(10, right - left + 1), Math.max(10, bottom - top + 1));
}

const PRESERVE_BACKDROP_PORTRAIT_IDS = new Set<string>([
  'ami_civil',
  'sailor_mercury',
  'sailor_jupiter',
  'tecna_winx',
  'tecna_civil',
  'makoto_civil',
  'mamoru_civil',
  'classroom_haruna',
]);

function sampleCornerNavyBg(imgData: ImageData): { r: number; g: number; b: number } {
  const { width, height, data } = imgData;
  const pts = [
    [6, 6],
    [Math.max(0, width - 7), 6],
    [6, Math.max(0, height - 7)],
    [Math.max(0, width - 7), Math.max(0, height - 7)],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  for (const [x, y] of pts) {
    const p = (y * width + x) * 4;
    r += data[p];
    g += data[p + 1];
    b += data[p + 2];
  }
  return { r: r / pts.length, g: g / pts.length, b: b / pts.length };
}

function isDividerPixelOnNavy(
  r: number,
  g: number,
  b: number,
  bg: { r: number; g: number; b: number }
): boolean {
  const dr = r - bg.r;
  const dg = g - bg.g;
  const db = b - bg.b;
  const dist = Math.hypot(dr, dg, db);
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  const lum = (r + g + b) / 3;
  // Thin neutral gray/silver/white divider OR pure black separator
  const isNeutralDivider = dist > 26 && chroma < 48 && lum > 35;
  const isBlackLine = lum < 6 && (bg.r + bg.g + bg.b) / 3 > 12;
  return isNeutralDivider || isBlackLine;
}

function findNavyDividerGutter(
  imgData: ImageData,
  axis: 'x' | 'y',
  approxCenter: number,
  bg: { r: number; g: number; b: number }
): { start: number; end: number; found: boolean } {
  const { width, height, data } = imgData;
  const span = axis === 'x' ? width : height;
  const sampleCount = axis === 'x' ? height : width;
  const radius = Math.max(18, Math.round(span * 0.025));
  const minIdx = Math.max(4, Math.round(approxCenter - radius));
  const maxIdx = Math.min(span - 5, Math.round(approxCenter + radius));

  let bestStart = Math.round(approxCenter);
  let bestEnd = Math.round(approxCenter);
  let runStart = -1;
  let longest = 0;

  for (let i = minIdx; i <= maxIdx; i++) {
    let dividerCount = 0;
    let total = 0;
    for (let s = 0; s < sampleCount; s += 2) {
      const px = axis === 'x' ? i : s;
      const py = axis === 'x' ? s : i;
      const p = (py * width + px) * 4;
      if (isDividerPixelOnNavy(data[p], data[p + 1], data[p + 2], bg)) {
        dividerCount += 1;
      }
      total += 1;
    }
    const isLine = total > 0 && dividerCount / total > 0.62;
    if (isLine) {
      if (runStart === -1) runStart = i;
      if (i - runStart + 1 > longest) {
        longest = i - runStart + 1;
        bestStart = runStart;
        bestEnd = i;
      }
    } else {
      runStart = -1;
    }
  }

  return { start: bestStart, end: bestEnd, found: longest > 0 };
}

function trimNavyPanelBorder(
  canvas: HTMLCanvasElement,
  bg: { r: number; g: number; b: number },
  maxTrim = 12
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const { data } = ctx.getImageData(0, 0, w, h);

  const isRowBorder = (y: number) => {
    let hits = 0;
    let total = 0;
    for (let x = 0; x < w; x += 2) {
      const p = (y * w + x) * 4;
      if (isDividerPixelOnNavy(data[p], data[p + 1], data[p + 2], bg)) {
        hits += 1;
      }
      total += 1;
    }
    return total > 0 && hits / total > 0.62;
  };
  const isColBorder = (x: number) => {
    let hits = 0;
    let total = 0;
    for (let y = 0; y < h; y += 2) {
      const p = (y * w + x) * 4;
      if (isDividerPixelOnNavy(data[p], data[p + 1], data[p + 2], bg)) {
        hits += 1;
      }
      total += 1;
    }
    return total > 0 && hits / total > 0.62;
  };

  let left = 0;
  let right = w - 1;
  let top = 0;
  let bottom = h - 1;
  while (left < maxTrim && isColBorder(left)) left++;
  while (w - 1 - right < maxTrim && isColBorder(right)) right--;
  while (top < maxTrim && isRowBorder(top)) top++;
  while (h - 1 - bottom < maxTrim && isRowBorder(bottom)) bottom--;

  if (left === 0 && top === 0 && right === w - 1 && bottom === h - 1) return canvas;
  return cropCanvasRegion(
    canvas,
    left,
    top,
    Math.max(10, right - left + 1),
    Math.max(10, bottom - top + 1)
  );
}

async function processPortraitGrid(
  templateId: string,
  gridUrl: string
): Promise<void> {
  try {
    const img = await loadRawImage(gridUrl);
    const full = imageToCanvas(img);
    const ctx = full.getContext('2d', { willReadFrequently: true })!;
    const imgData = ctx.getImageData(0, 0, full.width, full.height);

    if (PRESERVE_BACKDROP_PORTRAIT_IDS.has(templateId)) {
      const bg = sampleCornerNavyBg(imgData);
      const gx = findNavyDividerGutter(imgData, 'x', full.width / 2, bg);
      const gy = findNavyDividerGutter(imgData, 'y', full.height / 2, bg);
      const padX = gx.found ? 3 : 2;
      const padY = gy.found ? 3 : 2;
      const leftW = Math.max(10, gx.start - padX);
      const rightX = Math.min(full.width - 10, gx.end + padX + 1);
      const rightW = Math.max(10, full.width - rightX);
      const topH = Math.max(10, gy.start - padY);
      const botY = Math.min(full.height - 10, gy.end + padY + 1);
      const botH = Math.max(10, full.height - botY);

      const tl = trimNavyPanelBorder(cropCanvasRegion(full, 0, 0, leftW, topH), bg, 12);
      const tr = trimNavyPanelBorder(cropCanvasRegion(full, rightX, 0, rightW, topH), bg, 12);
      const bl = trimNavyPanelBorder(cropCanvasRegion(full, 0, botY, leftW, botH), bg, 12);
      const br = trimNavyPanelBorder(cropCanvasRegion(full, rightX, botY, rightW, botH), bg, 12);

      portraitAssetCache.set(templateId, {
        neutral: tl.toDataURL('image/png'),
        battle: tr.toDataURL('image/png'),
        damage: bl.toDataURL('image/png'),
        cutin: br.toDataURL('image/png'),
      });
      notifyAssetListeners();
      return;
    }

    const gx = findDividerGutter(imgData, 'x', full.width / 2);
    const gy = findDividerGutter(imgData, 'y', full.height / 2);

    // Recorta os 4 quadrantes exatamente dentro das divisórias sem bordas brancas/pretas
    const pad = 4;
    const tlRaw = trimPanelBorder(
      cropCanvasRegion(
        full,
        0,
        0,
        Math.max(10, gx.start - pad),
        Math.max(10, gy.start - pad)
      ),
      22
    );
    const trRaw = trimPanelBorder(
      cropCanvasRegion(
        full,
        gx.end + pad,
        0,
        Math.max(10, full.width - (gx.end + pad)),
        Math.max(10, gy.start - pad)
      ),
      22
    );
    const blRaw = trimPanelBorder(
      cropCanvasRegion(
        full,
        0,
        gy.end + pad,
        Math.max(10, gx.start - pad),
        Math.max(10, full.height - (gy.end + pad))
      ),
      10
    );
    const brRaw = trimPanelBorder(
      cropCanvasRegion(
        full,
        gx.end + pad + 2,
        gy.end + pad + 2,
        Math.max(10, full.width - (gx.end + pad + 2)),
        Math.max(10, full.height - (gy.end + pad + 2))
      ),
      10
    );

    const isWhiteFurPortrait = templateId === 'artemis';
    const isCh4FramedPortrait =
      templateId === 'sailor_v' ||
      templateId === 'sailor_venus' ||
      templateId === 'sailor_v_explore' ||
      templateId === 'flora_winx' ||
      templateId === 'knut' ||
      templateId === 'tuxedo_mask' ||
      templateId === 'morga';
    const stripOpts = {
      cleanEnclosedPockets: false,
      edgeInset: isCh4FramedPortrait ? 2 : 4,
      minEnclosedArea: 180,
      floodMinWhite: isWhiteFurPortrait ? 242 : 234,
      floodMaxChroma: isWhiteFurPortrait ? 14 : 24,
    };
    const neutralClean = stripWhiteBackground(tlRaw, stripOpts);
    const battleClean = stripWhiteBackground(trRaw, stripOpts);
    const damageClean = stripWhiteBackground(blRaw, stripOpts);

    const shouldStripBr =
      templateId === 'bunny_civil' ||
      templateId === 'ikuko' ||
      templateId === 'luna' ||
      templateId === 'luna_clean' ||
      templateId === 'stella_civil' ||
      isWhiteFurPortrait ||
      isCh4FramedPortrait ||
      templateId === 'bloom_civil' ||
      templateId === 'bloom_winx' ||
      templateId === 'flora_civil';
    const shouldTrimCutInWhite =
      templateId === 'sailor_moon' || templateId === 'stella_winx';

    let cutinClean: HTMLCanvasElement;
    if (shouldTrimCutInWhite) {
      const stripped = stripWhiteBackground(brRaw, {
        cleanEnclosedPockets: false,
        edgeInset: 2,
        floodMinWhite: 244,
        floodMaxChroma: 12,
      });
      const sCtx = stripped.getContext('2d', { willReadFrequently: true })!;
      const sData = sCtx.getImageData(0, 0, stripped.width, stripped.height);
      const bbox = computeTightBBox(sData, 0, 0, stripped.width - 1, stripped.height - 1);
      cutinClean = bbox
        ? cropCanvasRegion(
            stripped,
            bbox.minX,
            bbox.minY,
            Math.max(1, bbox.maxX - bbox.minX + 1),
            Math.max(1, bbox.maxY - bbox.minY + 1)
          )
        : stripped;
    } else if (shouldStripBr) {
      cutinClean = stripWhiteBackground(brRaw, {
        cleanEnclosedPockets: false,
        edgeInset: isCh4FramedPortrait ? 2 : 4,
        floodMinWhite: isWhiteFurPortrait ? 242 : 234,
        floodMaxChroma: isWhiteFurPortrait ? 14 : 24,
      });
    } else {
      cutinClean = brRaw;
    }

    const maybeCleanPortrait = (c: HTMLCanvasElement): HTMLCanvasElement =>
      templateId === 'luna_clean' ? stripLunaBandAid(c) : c;

    const set: ProcessedPortraitSet = {
      neutral: maybeCleanPortrait(neutralClean).toDataURL('image/png'),
      battle: maybeCleanPortrait(battleClean).toDataURL('image/png'),
      damage: maybeCleanPortrait(damageClean).toDataURL('image/png'),
      cutin: maybeCleanPortrait(cutinClean).toDataURL('image/png'),
    };

    portraitAssetCache.set(templateId, set);
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar retratos HD de ${templateId}:`, err);
  } finally {
    portraitLoadingSet.delete(templateId);
  }
}

export function getProcessedPortraitSet(
  templateId: string,
  gridUrl?: string | null
): ProcessedPortraitSet | null {
  const cached = portraitAssetCache.get(templateId);
  if (cached) return cached;
  if (gridUrl && !portraitLoadingSet.has(templateId)) {
    portraitLoadingSet.add(templateId);
    void processPortraitGrid(templateId, gridUrl);
  }
  return null;
}

export interface StandaloneIconOptions {
  cleanEnclosedPockets?: boolean;
  edgeInset?: number;
  floodMinWhite?: number;
  floodMaxChroma?: number;
  cleanCoolNeutralPockets?: boolean;
}

function removeCoolNeutralEnclosedPockets(
  canvas: HTMLCanvasElement,
  minArea = 100
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);

  for (let start = 0; start < total; start++) {
    if (visited[start]) continue;
    const sp = start * 4;
    if (d[sp + 3] < 10) continue;
    const sr = d[sp];
    const sg = d[sp + 1];
    const sb = d[sp + 2];
    const sMax = Math.max(sr, sg, sb);
    const sMin = Math.min(sr, sg, sb);
    if (sr < 246 || sg < 246 || sb < 246 || sb < sr || sMax - sMin > 6) {
      continue;
    }

    let head = 0;
    let tail = 0;
    visited[start] = 1;
    queue[tail++] = start;
    let touchesDark = false;

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < w - 1 ? cur + 1 : -1,
        cy > 0 ? cur - w : -1,
        cy < h - 1 ? cur + w : -1,
      ];

      for (const n of neighbors) {
        if (n < 0) continue;
        const np = n * 4;
        if (d[np + 3] < 10) continue;
        const nr = d[np];
        const ng = d[np + 1];
        const nb = d[np + 2];
        const nMax = Math.max(nr, ng, nb);
        const nMin = Math.min(nr, ng, nb);
        if (
          nr >= 244 &&
          ng >= 244 &&
          nb >= 244 &&
          nMax - nMin <= 10 &&
          nb >= nr - 2
        ) {
          if (!visited[n]) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        } else if ((nr + ng + nb) / 3 < 135) {
          touchesDark = true;
        }
      }
    }

    if (tail >= minArea && touchesDark) {
      for (let i = 0; i < tail; i++) {
        d[queue[i] * 4 + 3] = 0;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

const standaloneIconCache = new Map<string, HTMLCanvasElement>();
const standaloneIconLoading = new Set<string>();

async function processStandaloneIcon(
  iconKey: string,
  url: string,
  options?: StandaloneIconOptions
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: options?.cleanEnclosedPockets ?? true,
      edgeInset: options?.edgeInset ?? 4,
      floodMinWhite: options?.floodMinWhite ?? 240,
      floodMaxChroma: options?.floodMaxChroma ?? 16,
    });
    if (options?.cleanCoolNeutralPockets) {
      removeCoolNeutralEnclosedPockets(clean, 100);
    }
    const ctx = clean.getContext('2d', { willReadFrequently: true })!;
    const imgData = ctx.getImageData(0, 0, clean.width, clean.height);
    const bbox = computeTightBBox(imgData, 0, 0, clean.width - 1, clean.height - 1);
    if (!bbox) {
      standaloneIconCache.set(iconKey, clean);
    } else {
      const bw = bbox.maxX - bbox.minX + 1;
      const bh = bbox.maxY - bbox.minY + 1;
      const out = cropCanvasRegion(clean, bbox.minX, bbox.minY, bw, bh);
      standaloneIconCache.set(iconKey, out);
    }
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar ícone ${iconKey}:`, err);
  } finally {
    standaloneIconLoading.delete(iconKey);
  }
}

export function getProcessedStandaloneIcon(
  iconKey: string,
  url?: string | null,
  options?: StandaloneIconOptions
): HTMLCanvasElement | null {
  const cached = standaloneIconCache.get(iconKey);
  if (cached) return cached;
  if (url && !standaloneIconLoading.has(iconKey)) {
    standaloneIconLoading.add(iconKey);
    void processStandaloneIcon(iconKey, url, options);
  }
  return null;
}

const transformFramesCache = new Map<string, HTMLCanvasElement[]>();
const transformFramesLoading = new Set<string>();

type TransformBackdropMode = boolean | 'magenta_outer_flood';

function buildTransformCacheKey(
  key: string,
  rows: number,
  cols: number,
  preserveBackdrop: TransformBackdropMode
): string {
  const modeTag =
    preserveBackdrop === 'magenta_outer_flood'
      ? 'magflood'
      : preserveBackdrop
      ? 'bg'
      : 'alpha';
  return `${key}:${rows}x${cols}:${modeTag}`;
}

async function processTransformGrid(
  cacheKey: string,
  url: string,
  rows: number,
  cols: number,
  normMode: 'feet' | 'center',
  preserveBackdrop: TransformBackdropMode = false
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const srcCanvas = imageToCanvas(img);
    const isKeepBackdrop = preserveBackdrop === true;
    const isMagentaOuterFlood = preserveBackdrop === 'magenta_outer_flood';
    let clean: HTMLCanvasElement;
    if (isKeepBackdrop) {
      clean = srcCanvas;
    } else if (isMagentaOuterFlood) {
      clean = document.createElement('canvas');
      clean.width = srcCanvas.width;
      clean.height = srcCanvas.height;
      const cctx = clean.getContext('2d', { willReadFrequently: true })!;
      cctx.drawImage(srcCanvas, 0, 0);
      const imgData = cctx.getImageData(0, 0, clean.width, clean.height);
      stripOuterMagentaFloodFillRgba(imgData.data, clean.width, clean.height);
      cctx.putImageData(imgData, 0, 0);
    } else {
      clean = stripWhiteBackground(srcCanvas, {
        cleanEnclosedPockets: false,
        edgeInset: 0,
        floodMinWhite: 238,
        floodMaxChroma: 18,
      });
    }
    if (!isKeepBackdrop && !isMagentaOuterFlood && normMode === 'feet') {
      removeCoolNeutralEnclosedPockets(clean, 120);
    }

    const rects = sliceTransformGridRects(
      clean.width,
      clean.height,
      rows,
      cols,
      isKeepBackdrop ? 0.05 : isMagentaOuterFlood ? 0.018 : 0.008
    );
    const out: HTMLCanvasElement[] = [];

    for (const cell of rects) {
      if (isKeepBackdrop) {
        // Recorta exatamente 1 quadro individual (ordem 1-2-3 / 4-5-6 / 7-8-9) sem linhas divisórias
        // e funde suavemente as bordas ao spotlight da tela sem contorno quadrado visível.
        const size = 256;
        const frame = document.createElement('canvas');
        frame.width = size;
        frame.height = size;
        const fctx = frame.getContext('2d')!;
        fctx.imageSmoothingEnabled = true;
        fctx.imageSmoothingQuality = 'high';
        fctx.drawImage(clean, cell.sx, cell.sy, cell.sw, cell.sh, 0, 0, size, size);

        fctx.globalCompositeOperation = 'destination-in';
        const feather = fctx.createRadialGradient(
          size / 2,
          size / 2,
          size * 0.34,
          size / 2,
          size / 2,
          size * 0.48
        );
        feather.addColorStop(0, 'rgba(255, 255, 255, 1)');
        feather.addColorStop(0.68, 'rgba(255, 255, 255, 0.88)');
        feather.addColorStop(1, 'rgba(255, 255, 255, 0)');
        fctx.fillStyle = feather;
        fctx.fillRect(0, 0, size, size);
        fctx.globalCompositeOperation = 'source-over';

        out.push(frame);
        continue;
      }

      if (isMagentaOuterFlood) {
        const sub = cropCanvasRegion(clean, cell.sx, cell.sy, cell.sw, cell.sh);
        const sctx = sub.getContext('2d', { willReadFrequently: true })!;
        const sImg = sctx.getImageData(0, 0, sub.width, sub.height);
        stripOuterMagentaFloodFillRgba(sImg.data, sub.width, sub.height);
        sctx.putImageData(sImg, 0, 0);
        const tight = cropTightNonEmptyCell(sub, 0, 0, sub.width, sub.height);
        const fw = 256;
        const fh = 260;
        const targetH = 224;
        const s = Math.min(targetH / Math.max(1, tight.height), 220 / Math.max(1, tight.width));
        out.push(
          normalizeCharacterFrame(tight, s, 0, {
            frameW: fw,
            frameH: fh,
            anchorX: fw / 2,
            anchorY: fh - 16,
            smooth: true,
          })
        );
        continue;
      }

      const tight = cropTightNonEmptyCell(clean, cell.sx, cell.sy, cell.sw, cell.sh);
      if (normMode === 'feet') {
        const fw = 256;
        const fh = 260;
        const targetH = 224;
        const s = Math.min(targetH / Math.max(1, tight.height), 220 / Math.max(1, tight.width));
        out.push(
          normalizeCharacterFrame(tight, s, 0, {
            frameW: fw,
            frameH: fh,
            anchorX: fw / 2,
            anchorY: fh - 16,
            smooth: true,
          })
        );
      } else {
        // Center VFX overlay symmetrically in a square 256x256 canvas for clean rotation
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const s = Math.min(240 / Math.max(1, tight.width), 240 / Math.max(1, tight.height));
        const dw = Math.round(tight.width * s);
        const dh = Math.round(tight.height * s);
        ctx.drawImage(
          tight,
          0,
          0,
          tight.width,
          tight.height,
          Math.round((size - dw) / 2),
          Math.round((size - dh) / 2),
          dw,
          dh
        );
        out.push(canvas);
      }
    }

    transformFramesCache.set(cacheKey, out);
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar sequência ${cacheKey}:`, err);
  } finally {
    transformFramesLoading.delete(cacheKey);
  }
}

/** Slices a 2x3 (or 3x3) transformation sprite sheet into sequential bottom-centered frames (row by row, left->right). */
export function getProcessedTransformFrames(
  key: string,
  url?: string | null,
  rows = 2,
  cols = 3,
  preserveBackdrop: TransformBackdropMode = false
): HTMLCanvasElement[] | null {
  const cacheKey = buildTransformCacheKey(key, rows, cols, preserveBackdrop);
  const cached = transformFramesCache.get(cacheKey);
  if (cached) return cached;
  if (url && !transformFramesLoading.has(cacheKey)) {
    transformFramesLoading.add(cacheKey);
    void processTransformGrid(cacheKey, url, rows, cols, 'feet', preserveBackdrop);
  }
  return null;
}

/** Ensures a transformation sheet is loaded and sliced before frame 1 plays. */
export function waitForTransformFrames(
  key: string,
  url?: string | null,
  rows = 2,
  cols = 3,
  preserveBackdrop: TransformBackdropMode = false,
  timeoutMs = 1500
): Promise<HTMLCanvasElement[] | null> {
  const immediate = getProcessedTransformFrames(key, url, rows, cols, preserveBackdrop);
  if (immediate || !url) return Promise.resolve(immediate);
  const cacheKey = buildTransformCacheKey(key, rows, cols, preserveBackdrop);
  return new Promise((resolve) => {
    let settled = false;
    let unsub: (() => void) | null = null;
    const finish = (frames: HTMLCanvasElement[] | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsub?.();
      resolve(frames);
    };
    const timer = window.setTimeout(() => {
      finish(transformFramesCache.get(cacheKey) ?? null);
    }, timeoutMs);
    unsub = subscribeProcessedAssets(() => {
      const ready = transformFramesCache.get(cacheKey);
      if (ready) finish(ready);
    });
  });
}

/** Slices a 1x3 transformation VFX sheet into 3 centered overlays: [0]=ribbons, [1]=starburst, [2]=halo/ring. */
export function getProcessedTransformVfxFrames(
  key: string,
  url?: string | null
): HTMLCanvasElement[] | null {
  const cached = transformFramesCache.get(key);
  if (cached) return cached;
  if (url && !transformFramesLoading.has(key)) {
    transformFramesLoading.add(key);
    void processTransformGrid(key, url, 1, 3, 'center');
  }
  return null;
}

function findVerticalAlphaValley(
  canvas: HTMLCanvasElement,
  approxX: number,
  searchRadius: number
): number {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const startX = Math.max(1, Math.floor(approxX - searchRadius));
  const endX = Math.min(w - 2, Math.ceil(approxX + searchRadius));
  const regionW = endX - startX + 1;
  const data = ctx.getImageData(startX, 0, regionW, h).data;

  let bestX = Math.round(approxX);
  let bestScore = Infinity;

  for (let lx = 0; lx < regionW; lx++) {
    let solidCount = 0;
    for (let y = 0; y < h; y++) {
      if (data[(y * regionW + lx) * 4 + 3] > 20) {
        solidCount++;
      }
    }
    const worldX = startX + lx;
    // Prefer completely empty columns closest to the nominal split point
    const distBias = Math.abs(worldX - approxX) * 0.001;
    const score = solidCount + distBias;
    if (score < bestScore) {
      bestScore = score;
      bestX = worldX;
    }
  }
  return bestX;
}

async function processPortalCrashSheet(key: string, url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 238,
      floodMaxChroma: 18,
    });
    removeCoolNeutralEnclosedPockets(clean, 100);

    const w = clean.width;
    const h = clean.height;
    const split1 = findVerticalAlphaValley(clean, w / 3, Math.round(w * 0.09));
    const split2 = findVerticalAlphaValley(clean, (w * 2) / 3, Math.round(w * 0.09));

    const ranges: Array<[number, number]> = [
      [0, split1],
      [split1, split2],
      [split2, w],
    ];
    const frames = ranges.map(([x0, x1]) =>
      cropTightNonEmptyCell(clean, x0, 0, Math.max(1, x1 - x0), h)
    );

    transformFramesCache.set(key, frames);
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar sprite sheet de portal crash (${key}):`, err);
  } finally {
    transformFramesLoading.delete(key);
  }
}

/**
 * Slices the 1x3 comical portal crash sprite sheet into 3 tightly cropped frames
 * anchored at bottom-center ground contact:
 * [0] Stella falling upside-down above startled Bunny
 * [1] Bunny squashed flat with swirl eyes & Stella on her back
 * [2] Both kneeling side-by-side pointing and arguing
 */
export function getProcessedPortalCrashFrames(
  key: string,
  url?: string | null
): HTMLCanvasElement[] | null {
  const cached = transformFramesCache.get(key);
  if (cached) return cached;
  if (url && !transformFramesLoading.has(key)) {
    transformFramesLoading.add(key);
    void processPortalCrashSheet(key, url);
  }
  return null;
}

async function processFloatingWardrobeSheet(key: string, url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 240,
      floodMaxChroma: 18,
    });

    const w = clean.width;
    const h = clean.height;
    const split1 = findVerticalAlphaValley(clean, w / 3, Math.round(w * 0.08));
    const split2 = findVerticalAlphaValley(clean, (w * 2) / 3, Math.round(w * 0.08));

    const ranges: Array<[number, number]> = [
      [0, split1],
      [split1, split2],
      [split2, w],
    ];
    const frames = ranges.map(([x0, x1]) =>
      cropTightNonEmptyCell(clean, x0, 0, Math.max(1, x1 - x0), h)
    );

    transformFramesCache.set(key, frames);
    notifyAssetListeners();
  } catch (err) {
    console.warn(`Falha ao processar sprite sheet do guarda-roupa mágico (${key}):`, err);
  } finally {
    transformFramesLoading.delete(key);
  }
}

/**
 * Slices the 1x3 Floating Magical Wardrobe sprite sheet into 3 tightly cropped frames:
 * [0] Closed ornate pink-gold fairy wardrobe
 * [1] Doors opening with golden light burst
 * [2] Wide open revealing the hanging sailor school uniform
 */
export function getProcessedFloatingWardrobeFrames(
  key: string,
  url?: string | null
): HTMLCanvasElement[] | null {
  const cached = transformFramesCache.get(key);
  if (cached) return cached;
  if (url && !transformFramesLoading.has(key)) {
    transformFramesLoading.add(key);
    void processFloatingWardrobeSheet(key, url);
  }
  return null;
}

// ============================================================================
// Title Screen Logo Emblem & 3x3 Animated Mascots Sheet
// ============================================================================

export interface ProcessedMascotsSheet {
  /** Row 0: Luna & Artemis perched together (3 idle frames, bottom-center anchored) */
  cats: HTMLCanvasElement[];
  /** Row 1: Kiko the Blue Bunny (3 joyful frames, bottom-center anchored) */
  kiko: HTMLCanvasElement[];
  /** Row 2: Mini Pixies Lockette & Amore together (3 fluttering frames) */
  pixies: HTMLCanvasElement[];
  /** Optional split of Row 2 into Lockette (left) & Amore (right) flanking the logo */
  lockette?: HTMLCanvasElement[];
  amore?: HTMLCanvasElement[];
}

const titleLogoCache = new Map<string, HTMLCanvasElement>();
const titleLogoLoading = new Set<string>();
const mascotsCache = new Map<string, ProcessedMascotsSheet>();
const mascotsLoading = new Set<string>();

/** Removes large trapped pure-white background holes (e.g. inside crescent/banner gaps) without eating tiny white sparkle highlights */
function removeLargePureWhiteHoles(
  canvas: HTMLCanvasElement,
  minArea = 380
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);

  for (let start = 0; start < total; start++) {
    if (visited[start]) continue;
    const sp = start * 4;
    if (d[sp + 3] < 10) continue;
    const sr = d[sp];
    const sg = d[sp + 1];
    const sb = d[sp + 2];
    const sMax = Math.max(sr, sg, sb);
    const sMin = Math.min(sr, sg, sb);
    if (sMin < 246 || sMax - sMin > 8) continue;

    let head = 0;
    let tail = 0;
    visited[start] = 1;
    queue[tail++] = start;

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < w - 1 ? cur + 1 : -1,
        cy > 0 ? cur - w : -1,
        cy < h - 1 ? cur + w : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || visited[n]) continue;
        const np = n * 4;
        if (d[np + 3] < 10) continue;
        const nr = d[np];
        const ng = d[np + 1];
        const nb = d[np + 2];
        const nMax = Math.max(nr, ng, nb);
        const nMin = Math.min(nr, ng, nb);
        if (nMin >= 244 && nMax - nMin <= 10) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (tail >= minArea) {
      for (let i = 0; i < tail; i++) {
        d[queue[i] * 4 + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

async function processTitleLogo(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 234,
      floodMaxChroma: 22,
    });
    removeLargePureWhiteHoles(clean, 380);
    const tight = cropTightNonEmptyCell(clean, 0, 0, clean.width, clean.height);
    titleLogoCache.set(url, tight);
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar logo da tela inicial:', err);
  } finally {
    titleLogoLoading.delete(url);
  }
}

export function getProcessedTitleLogo(url?: string | null): HTMLCanvasElement | null {
  if (!url) return null;
  const cached = titleLogoCache.get(url);
  if (cached) return cached;
  if (!titleLogoLoading.has(url)) {
    titleLogoLoading.add(url);
    void processTitleLogo(url);
  }
  return null;
}

/** Normalizes a row of 3 cropped mascot frames onto a shared canvas size anchored at bottom-center */
function normalizeMascotRow(frames: HTMLCanvasElement[]): HTMLCanvasElement[] {
  let maxW = 1;
  let maxH = 1;
  for (const f of frames) {
    maxW = Math.max(maxW, f.width);
    maxH = Math.max(maxH, f.height);
  }
  const padX = 4;
  const padBottom = 2;
  const targetW = maxW + padX * 2;
  const targetH = maxH + 4 + padBottom;
  return frames.map((f) => {
    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = targetH;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    const dx = Math.round((targetW - f.width) / 2);
    const dy = Math.round(targetH - padBottom - f.height);
    octx.drawImage(f, dx, dy);
    return out;
  });
}

/** Finds a clean vertical gap near the horizontal center of a pair sprite (Lockette | Amore) */
function findPairSplitColumn(canvas: HTMLCanvasElement): number | null {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const d = ctx.getImageData(0, 0, w, h).data;
  const startX = Math.floor(w * 0.38);
  const endX = Math.floor(w * 0.62);
  let bestX = -1;
  let bestCount = Infinity;
  for (let x = startX; x <= endX; x++) {
    let opaque = 0;
    for (let y = 0; y < h; y++) {
      if (d[(y * w + x) * 4 + 3] > 28) opaque += 1;
    }
    if (opaque < bestCount) {
      bestCount = opaque;
      bestX = x;
    }
  }
  return bestX > 0 && bestCount <= Math.max(4, Math.floor(h * 0.03)) ? bestX : null;
}

async function processMascotsSheet(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    // Preserve Artemis's white fur & Kiko's white tummy/tail by flood-filling only outer edges
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 234,
      floodMaxChroma: 22,
    });

    const cellW = Math.floor(clean.width / 3);
    const cellH = Math.floor(clean.height / 3);
    const sliceRow = (rowIdx: number) =>
      [0, 1, 2].map((colIdx) =>
        cropTightNonEmptyCell(clean, colIdx * cellW, rowIdx * cellH, cellW, cellH)
      );

    const catsRaw = sliceRow(0);
    const kikoRaw = sliceRow(1);
    const pixiesRaw = sliceRow(2);

    const locketteRaw: HTMLCanvasElement[] = [];
    const amoreRaw: HTMLCanvasElement[] = [];
    let splitValid = true;
    for (const p of pixiesRaw) {
      const splitX = findPairSplitColumn(p);
      if (splitX === null) {
        splitValid = false;
        break;
      }
      locketteRaw.push(cropTightNonEmptyCell(p, 0, 0, splitX, p.height));
      amoreRaw.push(
        cropTightNonEmptyCell(p, splitX, 0, Math.max(1, p.width - splitX), p.height)
      );
    }

    const result: ProcessedMascotsSheet = {
      cats: normalizeMascotRow(catsRaw),
      kiko: normalizeMascotRow(kikoRaw),
      pixies: normalizeMascotRow(pixiesRaw),
      lockette: splitValid ? normalizeMascotRow(locketteRaw) : undefined,
      amore: splitValid ? normalizeMascotRow(amoreRaw) : undefined,
    };

    mascotsCache.set(url, result);
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar sprite sheet de mascotes:', err);
  } finally {
    mascotsLoading.delete(url);
  }
}

export function getProcessedMascotsSheet(
  url?: string | null
): ProcessedMascotsSheet | null {
  if (!url) return null;
  const cached = mascotsCache.get(url);
  if (cached) return cached;
  if (!mascotsLoading.has(url)) {
    mascotsLoading.add(url);
    void processMascotsSheet(url);
  }
  return null;
}

// ============================================================================
// Scene 2C — Tokyo Street NPCs & Japanese Street Stall (Two 3x3 PNG Sheets)
// ============================================================================

export interface ProcessedTokyoNpcSheets {
  /** Image 1, Row 0: [idle, walk, surprised] */
  naru: HTMLCanvasElement[];
  /** Image 1, Row 2, Col 0: running */
  naruRun: HTMLCanvasElement;
  /** Image 1, Row 1: [idle, waving, offering juice & nikuman] */
  vendor: HTMLCanvasElement[];
  /** Image 1, Row 2, Col 1: smiling */
  vendorSmile: HTMLCanvasElement;
  /** Image 1, Row 2, Col 2: Japanese Street Stall prop */
  stall: HTMLCanvasElement;
  /** Image 2, Row 0: [watch/idle, walk, run] */
  student: HTMLCanvasElement[];
  /** Image 2, Row 2, Col 0: side walk (facing right) */
  studentSide: HTMLCanvasElement;
  /** Image 2, Row 2, Col 1: back view walking away */
  studentBack: HTMLCanvasElement;
  /** Image 2, Row 1: [idle, looking scared at sky, speaking/surprised] */
  citizen: HTMLCanvasElement[];
  /** Image 2, Row 2, Col 2: walking */
  citizenWalk: HTMLCanvasElement;
  /** Cropped crisp headshot data URLs for JRPG dialogue boxes */
  portraits: {
    naru: string;
    vendorOffer: string;
    vendorSmile: string;
    student: string;
    citizen: string;
  };
}

let tokyoNpcCache: ProcessedTokyoNpcSheets | null = null;
let tokyoNpcLoading = false;

function findAlphaSplitIndices(
  clean: HTMLCanvasElement,
  count: number,
  axis: 'x' | 'y'
): number[] {
  const w = clean.width;
  const h = clean.height;
  const len = axis === 'x' ? w : h;
  const cross = axis === 'x' ? h : w;
  const ctx = clean.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return Array.from({ length: count + 1 }, (_, i) => Math.round((i * len) / count));
  }
  const data = ctx.getImageData(0, 0, w, h).data;
  const splits: number[] = [0];
  const halfWindow = Math.max(8, Math.floor((len / count) * 0.14));

  for (let i = 1; i < count; i++) {
    const ideal = Math.round((i * len) / count);
    const start = Math.max(1, ideal - halfWindow);
    const end = Math.min(len - 2, ideal + halfWindow);
    let bestPos = ideal;
    let bestScore = Infinity;

    for (let pos = start; pos <= end; pos++) {
      let alphaCount = 0;
      for (let k = 0; k < cross; k++) {
        const px = axis === 'x' ? pos : k;
        const py = axis === 'x' ? k : pos;
        if (data[(py * w + px) * 4 + 3] > 24) {
          alphaCount += 1;
        }
      }
      // Small distance tie-breaker favors staying close to the expected 1/3 or 1/2 split
      const score = alphaCount + Math.abs(pos - ideal) * 0.02;
      if (score < bestScore) {
        bestScore = score;
        bestPos = pos;
      }
    }
    splits.push(bestPos);
  }
  splits.push(len);
  return splits;
}

/**
 * Removes thin near-white anti-aliasing halo pixels immediately touching transparency
 * without erasing bright internal details (white cereal bowl, foil, shirts, socks).
 */
function defringeLightEdgeHalo(canvas: HTMLCanvasElement, minLum = 228, maxChroma = 28): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || w < 3 || h < 3) return canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const toFade: number[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (a < 20) continue;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (minC < minLum || maxC - minC > maxChroma) continue;

      let touchesTransparent = false;
      for (let dy = -1; dy <= 1 && !touchesTransparent; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || d[(ny * w + nx) * 4 + 3] < 24) {
            touchesTransparent = true;
            break;
          }
        }
      }
      if (touchesTransparent) {
        toFade.push(idx);
      }
    }
  }
  for (const idx of toFade) {
    d[idx + 3] = Math.round(d[idx + 3] * 0.2);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Computes the horizontal center of the densest head/torso region in the top 55%
 * so floating "!" exclamation marks never pull portrait crops off-center.
 */
function findHeadCenterX(cell: HTMLCanvasElement): number {
  const ctx = cell.getContext('2d', { willReadFrequently: true });
  if (!ctx) return cell.width / 2;
  const w = cell.width;
  const h = cell.height;
  const topH = Math.max(1, Math.round(h * 0.55));
  const data = ctx.getImageData(0, 0, w, topH).data;
  const colWeights = new Float64Array(w);
  let maxCol = 0;
  for (let y = 0; y < topH; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 60) {
        colWeights[x] += 1;
        if (colWeights[x] > maxCol) maxCol = colWeights[x];
      }
    }
  }
  if (maxCol <= 0) return w / 2;
  // Filter out narrow detached exclamation-mark spikes (< 35% of peak head density)
  const threshold = maxCol * 0.35;
  let sumX = 0;
  let sumW = 0;
  for (let x = 0; x < w; x++) {
    if (colWeights[x] >= threshold) {
      sumX += x * colWeights[x];
      sumW += colWeights[x];
    }
  }
  return sumW > 0 ? sumX / sumW : w / 2;
}

function cropSquarePortraitDataUrl(cell: HTMLCanvasElement): string {
  const size = 128;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Take upper ~62% centered on actual head mass (ignoring side "!" marks)
  const srcSide = Math.max(1, Math.min(cell.width, Math.round(cell.height * 0.62)));
  const headX = findHeadCenterX(cell);
  const sx = Math.max(0, Math.min(cell.width - srcSide, Math.round(headX - srcSide / 2)));
  const sy = 0;
  ctx.drawImage(cell, sx, sy, srcSide, srcSide, 4, 6, size - 8, size - 8);
  return out.toDataURL('image/png');
}

/**
 * Normalizes a group of animation frames onto a shared bottom-center canvas
 * scaled consistently to the neutral frame's body span so waving arms, running
 * poses, and floating "!" marks never cause head/body zoom jumps at 60 FPS.
 */
function normalizeNpcFrameGroup(
  frames: HTMLCanvasElement[],
  refFrame: HTMLCanvasElement
): HTMLCanvasElement[] {
  const refH = Math.max(1, refFrame.height);
  const footCenterX = (src: HTMLCanvasElement): number => {
    const ctx = src.getContext('2d', { willReadFrequently: true });
    if (!ctx) return src.width / 2;
    const y0 = Math.floor(src.height * 0.55);
    const hSub = Math.max(1, src.height - y0);
    const data = ctx.getImageData(0, y0, src.width, hSub).data;
    let sumX = 0;
    let count = 0;
    for (let y = 0; y < hSub; y++) {
      for (let x = 0; x < src.width; x++) {
        if (data[(y * src.width + x) * 4 + 3] > 60) {
          sumX += x;
          count += 1;
        }
      }
    }
    return count > 0 ? sumX / count : src.width / 2;
  };

  const anchors = frames.map(footCenterX);
  const half = Math.max(
    ...frames.map((f, i) => Math.max(anchors[i], f.width - anchors[i]))
  );
  const maxW = Math.max(1, Math.ceil(half * 2));
  const maxH = Math.max(...frames.map((f) => f.height), refH);

  return frames.map((frame, i) => {
    const out = document.createElement('canvas');
    out.width = maxW;
    out.height = maxH;
    const ctx = out.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const dx = Math.round(half - anchors[i]);
    const dy = maxH - frame.height;
    ctx.drawImage(frame, dx, dy);
    return out;
  });
}

function sliceStrict3x3Sheet(clean: HTMLCanvasElement): HTMLCanvasElement[][] {
  const xSplits = findAlphaSplitIndices(clean, 3, 'x');
  const ySplits = findAlphaSplitIndices(clean, 3, 'y');
  const rows: HTMLCanvasElement[][] = [];
  for (let r = 0; r < 3; r++) {
    const y0 = ySplits[r];
    const y1 = ySplits[r + 1];
    const cols: HTMLCanvasElement[] = [];
    for (let c = 0; c < 3; c++) {
      const x0 = xSplits[c];
      const x1 = xSplits[c + 1];
      cols.push(cropTightNonEmptyCell(clean, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)));
    }
    rows.push(cols);
  }
  return rows;
}

async function processTokyoNpcSheets(sheet1Url: string, sheet2Url: string): Promise<void> {
  try {
    const [img1, img2] = await Promise.all([loadRawImage(sheet1Url), loadRawImage(sheet2Url)]);
    const cleanOpts = {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 238,
      floodMaxChroma: 20,
    };
    const c1 = stripWhiteBackground(imageToCanvas(img1), cleanOpts);
    const c2 = stripWhiteBackground(imageToCanvas(img2), cleanOpts);

    const g1 = sliceStrict3x3Sheet(c1);
    const g2 = sliceStrict3x3Sheet(c2);

    // Normalize every character's frames to one shared baseline canvas so scale stays rock-solid at 60 FPS
    const naruAll = normalizeNpcFrameGroup([g1[0][0], g1[0][1], g1[0][2], g1[2][0]], g1[0][0]);
    const vendorAll = normalizeNpcFrameGroup([g1[1][0], g1[1][1], g1[1][2], g1[2][1]], g1[1][0]);
    const studentAll = normalizeNpcFrameGroup(
      [g2[0][0], g2[0][1], g2[0][2], g2[2][0], g2[2][1]],
      g2[0][0]
    );
    const citizenAll = normalizeNpcFrameGroup([g2[1][0], g2[1][1], g2[1][2], g2[2][2]], g2[1][0]);

    tokyoNpcCache = {
      naru: [naruAll[0], naruAll[1], naruAll[2]],
      naruRun: naruAll[3],
      vendor: [vendorAll[0], vendorAll[1], vendorAll[2]],
      vendorSmile: vendorAll[3],
      stall: defringeLightEdgeHalo(g1[2][2]),
      student: [studentAll[0], studentAll[1], studentAll[2]],
      studentSide: studentAll[3],
      studentBack: studentAll[4],
      citizen: [citizenAll[0], citizenAll[1], citizenAll[2]],
      citizenWalk: citizenAll[3],
      portraits: {
        naru: cropSquarePortraitDataUrl(g1[0][2]),
        vendorOffer: cropSquarePortraitDataUrl(g1[1][2]),
        vendorSmile: cropSquarePortraitDataUrl(g1[2][1]),
        student: cropSquarePortraitDataUrl(g2[0][0]),
        citizen: cropSquarePortraitDataUrl(g2[1][2]),
      },
    };
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar sprite sheets dos NPCs de Tóquio:', err);
  } finally {
    tokyoNpcLoading = false;
  }
}

export function getProcessedTokyoNpcSheets(
  sheet1Url?: string | null,
  sheet2Url?: string | null
): ProcessedTokyoNpcSheets | null {
  if (tokyoNpcCache) return tokyoNpcCache;
  if (sheet1Url && sheet2Url && !tokyoNpcLoading) {
    tokyoNpcLoading = true;
    void processTokyoNpcSheets(sheet1Url, sheet2Url);
  }
  return null;
}

// ============================================================================
// Economy & Item Icons 2x2 PNG Sheet (Coin Stack, Melonpan, Cereal, Chocolate)
// ============================================================================

export interface ProcessedEconomyIcons {
  coin: string;
  melonpan: string;
  cereais: string;
  chocolate: string;
}

let economyIconsCache: ProcessedEconomyIcons | null = null;
let economyIconsLoading = false;

function canvasToIconDataUrl(cell: HTMLCanvasElement): string {
  const size = 128;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const pad = 8;
  const maxDim = size - pad * 2;
  const scale = Math.min(maxDim / Math.max(1, cell.width), maxDim / Math.max(1, cell.height));
  const dw = cell.width * scale;
  const dh = cell.height * scale;
  ctx.drawImage(cell, (size - dw) / 2, (size - dh) / 2, dw, dh);
  return out.toDataURL('image/png');
}

async function processEconomyIconsSheet(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 238,
      floodMaxChroma: 20,
    });
    const xSplits = findAlphaSplitIndices(clean, 2, 'x');
    const ySplits = findAlphaSplitIndices(clean, 2, 'y');
    const coinCell = defringeLightEdgeHalo(
      cropTightNonEmptyCell(clean, xSplits[0], ySplits[0], xSplits[1] - xSplits[0], ySplits[1] - ySplits[0])
    );
    const melonCell = defringeLightEdgeHalo(
      cropTightNonEmptyCell(clean, xSplits[1], ySplits[0], xSplits[2] - xSplits[1], ySplits[1] - ySplits[0])
    );
    const cerealCell = defringeLightEdgeHalo(
      cropTightNonEmptyCell(clean, xSplits[0], ySplits[1], xSplits[1] - xSplits[0], ySplits[2] - ySplits[1])
    );
    const chocoCell = defringeLightEdgeHalo(
      cropTightNonEmptyCell(clean, xSplits[1], ySplits[1], xSplits[2] - xSplits[1], ySplits[2] - ySplits[1])
    );
    economyIconsCache = {
      coin: canvasToIconDataUrl(coinCell),
      melonpan: canvasToIconDataUrl(melonCell),
      cereais: canvasToIconDataUrl(cerealCell),
      chocolate: canvasToIconDataUrl(chocoCell),
    };
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar sprite sheet de ícones de economia:', err);
  } finally {
    economyIconsLoading = false;
  }
}

export function getProcessedEconomyIcons(url?: string | null): ProcessedEconomyIcons | null {
  if (economyIconsCache) return economyIconsCache;
  if (url && !economyIconsLoading) {
    economyIconsLoading = true;
    void processEconomyIconsSheet(url);
  }
  return null;
}

// ============================================================================
// Scene 3A — Juuban Classroom 3x3 Sprite Sheet
// Row 0: Haruna (idle w/ book), Haruna (explaining), Haruna (angry)
// Row 1: Empty desk, Naru Osaka seated, Umino seated
// Row 2: Female student seated, Male student seated, Teacher podium
// ============================================================================

export interface ProcessedClassroom3ASheet {
  haruna: {
    idle: HTMLCanvasElement;
    explaining: HTMLCanvasElement;
    angry: HTMLCanvasElement;
  };
  emptyDesk: HTMLCanvasElement;
  naru: HTMLCanvasElement;
  umino: HTMLCanvasElement;
  girl: HTMLCanvasElement;
  boy: HTMLCanvasElement;
  podium: HTMLCanvasElement;
  portraits: {
    harunaIdle: string;
    harunaExplaining: string;
    harunaAngry: string;
    naru: string;
    umino: string;
  };
}

let classroom3ACache: ProcessedClassroom3ASheet | null = null;
let classroom3ALoading = false;

/**
 * Removes enclosed near-white background pockets ONLY below `startRatio` of the sprite height
 * so metal desk legs, chair frames, and leg gaps become cleanly transparent without ever
 * erasing white sailor shirts, collars, socks, or eyes on the upper body.
 */
function cleanLowerEnclosedWhitePockets(
  canvas: HTMLCanvasElement,
  startRatio: number,
  options?: { minArea?: number; minWhite?: number; maxChroma?: number }
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || w < 3 || h < 3) return canvas;

  const startY = Math.max(0, Math.min(h - 1, Math.floor(h * startRatio)));
  const minArea = options?.minArea ?? 12;
  const minWhite = options?.minWhite ?? 224;
  const maxChroma = options?.maxChroma ?? 26;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const compQueue = new Int32Array(total);
  const removed = new Uint8Array(total);

  for (let y = startY; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (visited[start]) continue;
      const sp = start * 4;
      if (d[sp + 3] < 24 || !isNearWhite(d[sp], d[sp + 1], d[sp + 2], minWhite, maxChroma)) {
        continue;
      }

      let cHead = 0;
      let cTail = 0;
      visited[start] = 1;
      compQueue[cTail++] = start;
      let touchesBoundary = false;

      while (cHead < cTail) {
        const cur = compQueue[cHead++];
        const cx = cur % w;
        const cy = (cur - cx) / w;

        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx < w - 1 ? cur + 1 : -1,
          cy > startY ? cur - w : -1,
          cy < h - 1 ? cur + w : -1,
        ];

        for (const n of neighbors) {
          if (n < 0) continue;
          const np = n * 4;
          if (d[np + 3] < 24) {
            touchesBoundary = true;
            continue;
          }
          if (!visited[n] && isNearWhite(d[np], d[np + 1], d[np + 2], minWhite - 4, maxChroma + 4)) {
            visited[n] = 1;
            compQueue[cTail++] = n;
          } else if ((d[np] + d[np + 1] + d[np + 2]) / 3 < 150) {
            touchesBoundary = true;
          }
        }
      }

      if (cTail >= minArea && touchesBoundary) {
        for (let i = 0; i < cTail; i++) {
          const idx = compQueue[i];
          d[idx * 4 + 3] = 0;
          removed[idx] = 1;
        }
      }
    }
  }

  // Anti-halo softening pass right along the newly punched desk-leg openings
  for (let y = startY; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (removed[idx]) continue;
      const p = idx * 4;
      if (d[p + 3] < 24) continue;
      const hasRemovedNeighbor =
        (x > 0 && removed[idx - 1]) ||
        (x < w - 1 && removed[idx + 1]) ||
        (y > 0 && removed[idx - w]) ||
        (y < h - 1 && removed[idx + w]);
      if (!hasRemovedNeighbor) continue;
      const minCh = Math.min(d[p], d[p + 1], d[p + 2]);
      const chroma = Math.max(d[p], d[p + 1], d[p + 2]) - minCh;
      if (minCh >= 198 && chroma <= 36) {
        const faded = Math.max(0, Math.min(255, Math.round((244 - minCh) * 4.6)));
        d[p + 3] = Math.min(d[p + 3], faded);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

async function processClassroom3ASheet(sheetUrl: string): Promise<void> {
  try {
    const img = await loadRawImage(sheetUrl);
    const rawCanvas = imageToCanvas(img);

    // Flood-fill outer #FFFFFF while preserving white shirts, collars, eyes, and sneakers on characters
    const cleanChars = stripWhiteBackground(rawCanvas, {
      cleanEnclosedPockets: false,
      edgeInset: 0,
      floodMinWhite: 232,
      floodMaxChroma: 26,
    });
    const grid = sliceStrict3x3Sheet(cleanChars);

    // Normalize Haruna's 3 poses onto a shared baseline so switching expressions never shifts her feet
    const harunaAll = normalizeNpcFrameGroup(
      [grid[0][0], grid[0][1], grid[0][2]],
      grid[0][0]
    ).map((pose) =>
      defringeLightEdgeHalo(
        cleanLowerEnclosedWhitePockets(pose, 0.72, { minArea: 14, minWhite: 228, maxChroma: 24 }),
        220,
        30
      )
    );

    // Clean ALL enclosed white gaps inside the empty desk's metal leg frame + double anti-halo
    const emptyDeskCell = stripWhiteBackground(grid[1][0], {
      cleanEnclosedPockets: true,
      minEnclosedArea: 14,
      edgeInset: 0,
      floodMinWhite: 226,
      floodMaxChroma: 30,
    });
    const cleanEmptyDesk = defringeLightEdgeHalo(
      defringeLightEdgeHalo(
        cleanLowerEnclosedWhitePockets(emptyDeskCell, 0.25, { minArea: 10, minWhite: 222, maxChroma: 30 }),
        214,
        34
      ),
      224,
      28
    );

    // Occupied student desks: remove enclosed white gaps ONLY below the desk top (legs & chair frame)
    // so white sailor collars, blouses, eyes, and socks above the desk remain intact.
    const cleanOccupiedDesk = (cell: HTMLCanvasElement): HTMLCanvasElement =>
      defringeLightEdgeHalo(
        defringeLightEdgeHalo(
          cleanLowerEnclosedWhitePockets(cell, 0.46, {
            minArea: 12,
            minWhite: 222,
            maxChroma: 28,
          }),
          216,
          32
        ),
        226,
        26
      );

    classroom3ACache = {
      haruna: {
        idle: harunaAll[0],
        explaining: harunaAll[1],
        angry: harunaAll[2],
      },
      emptyDesk: cleanEmptyDesk,
      naru: cleanOccupiedDesk(grid[1][1]),
      umino: cleanOccupiedDesk(grid[1][2]),
      girl: cleanOccupiedDesk(grid[2][0]),
      boy: cleanOccupiedDesk(grid[2][1]),
      podium: defringeLightEdgeHalo(grid[2][2]),
      portraits: {
        harunaIdle: cropSquarePortraitDataUrl(grid[0][0]),
        harunaExplaining: cropSquarePortraitDataUrl(grid[0][1]),
        harunaAngry: cropSquarePortraitDataUrl(grid[0][2]),
        naru: cropSquarePortraitDataUrl(grid[1][1]),
        umino: cropSquarePortraitDataUrl(grid[1][2]),
      },
    };
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar sprite sheet da Sala de Aula (Cena 3A):', err);
  } finally {
    classroom3ALoading = false;
  }
}

export function getProcessedClassroom3ASheet(
  sheetUrl?: string | null
): ProcessedClassroom3ASheet | null {
  if (classroom3ACache) return classroom3ACache;
  if (sheetUrl && !classroom3ALoading) {
    classroom3ALoading = true;
    void processClassroom3ASheet(sheetUrl);
  }
  return null;
}

// ============================================================================
// Chapter 2 — Scene 4A: Ami Civil 3x3 & Zenith Drones/Robots 3x3 Sprite Sheets
// ============================================================================

export interface ProcessedAmiCivilSheet {
  idle: HTMLCanvasElement;
  walkFront: HTMLCanvasElement;
  walkBack: HTMLCanvasElement;
  computer: HTMLCanvasElement;
  startled: HTMLCanvasElement;
  worried: HTMLCanvasElement;
  run: HTMLCanvasElement;
  pen: HTMLCanvasElement;
  crouch: HTMLCanvasElement;
  portraits: {
    neutral: string;
    computer: string;
    startled: string;
    worried: string;
    pen: string;
  };
}

let amiCivilCache: ProcessedAmiCivilSheet | null = null;
let amiCivilLoading = false;

async function processAmiCivilBundle(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const ss = Math.max(1, bundle.supersample ?? 2);
  const frameW = NORM_W * ss;
  const frameH = NORM_H * ss;
  const anchorX = NORM_ANCHOR_X * ss;
  const anchorY = NORM_ANCHOR_Y * ss;
  const normOpts = { frameW, frameH, anchorX, anchorY, smooth: true };

  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: false,
    edgeInset: 0,
    floodMinWhite: 236,
    floodMaxChroma: 20,
  });
  const grid = sliceStrict3x3Sheet(clean);

  // Row 0: (0) idle, (1) walk front, (2) walk back
  // Row 1: (0) typing minicomputer, (1) startled w/ "!", (2) worried looking around
  // Row 2: (0) running, (1) raising glowing Transformation Pen, (2) crouching extending hand
  const idleRaw = grid[0][0];
  const walkFrontRaw = grid[0][1];
  const walkBackRaw = grid[0][2];
  const computerRaw = grid[1][0];
  const startledRaw = grid[1][1];
  const worriedRaw = grid[1][2];
  const runRaw = grid[2][0];
  const penRaw = grid[2][1];
  const crouchRaw = grid[2][2];

  const baseTargetH = 90;
  const scale = (baseTargetH * ss) / Math.max(1, idleRaw.height);

  const idleNorm = normalizeCharacterFrame(idleRaw, scale, 0, normOpts);
  const walkFrontNorm = normalizeCharacterFrame(walkFrontRaw, scale, 0, normOpts);
  const walkBackNorm = normalizeCharacterFrame(walkBackRaw, scale, 0, normOpts);
  const computerNorm = normalizeCharacterFrame(computerRaw, scale, 0, normOpts);
  const startledNorm = normalizeCharacterFrame(startledRaw, scale, 0, normOpts);
  const worriedNorm = normalizeCharacterFrame(worriedRaw, scale, 0, normOpts);
  const runNorm = normalizeCharacterFrame(runRaw, scale, 0, normOpts);
  const penNorm = normalizeCharacterFrame(
    penRaw,
    Math.min(scale, (104 * ss) / Math.max(1, penRaw.height)),
    0,
    normOpts
  );
  const crouchNorm = normalizeCharacterFrame(crouchRaw, scale, 0, normOpts);

  amiCivilCache = {
    idle: defringeLightEdgeHalo(idleRaw),
    walkFront: defringeLightEdgeHalo(walkFrontRaw),
    walkBack: defringeLightEdgeHalo(walkBackRaw),
    computer: defringeLightEdgeHalo(computerRaw),
    startled: defringeLightEdgeHalo(startledRaw),
    worried: defringeLightEdgeHalo(worriedRaw),
    run: defringeLightEdgeHalo(runRaw),
    pen: defringeLightEdgeHalo(penRaw),
    crouch: defringeLightEdgeHalo(crouchRaw),
    portraits: {
      neutral: cropSquarePortraitDataUrl(idleRaw),
      computer: cropSquarePortraitDataUrl(computerRaw),
      startled: cropSquarePortraitDataUrl(startledRaw),
      worried: cropSquarePortraitDataUrl(worriedRaw),
      pen: cropSquarePortraitDataUrl(penRaw),
    },
  };

  if (!PRESERVE_BACKDROP_PORTRAIT_IDS.has(templateId)) {
    portraitAssetCache.set(templateId, {
      neutral: amiCivilCache.portraits.neutral,
      battle: amiCivilCache.portraits.pen,
      damage: amiCivilCache.portraits.startled,
      cutin: amiCivilCache.portraits.pen,
    });
  }

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: idleNorm,
      right: idleNorm,
      left: mirrorCanvasHorizontal(idleNorm),
      up: walkBackNorm,
    },
    walk: {
      down: [walkFrontNorm, idleNorm, runNorm],
      right: [walkFrontNorm, idleNorm, runNorm],
      up: [walkBackNorm, idleNorm, walkBackNorm],
    },
    melee: [penNorm],
    cast: [computerNorm],
    damage: [startledNorm],
    guard: [worriedNorm],
    defeat: [crouchNorm],
    extraPoses: {
      talk: [computerNorm],
      surprised: [startledNorm],
      angry: [worriedNorm],
      cheer: [penNorm],
      sit: [crouchNorm],
      toast_run: [runNorm],
    },
    frameWidth: frameW,
    frameHeight: frameH,
    anchorX,
    anchorY,
    walkFps: 8,
    smoothRender: true,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

/**
 * Chroma-key cirúrgico para sprites de personagem em fundo magenta puro (#FF00FF):
 * usa flood-fill a partir das bordas da célula + tolerância estrita para neon magenta,
 * preservando integralmente cabelos rosa-framboesa, olhos e roupas lilás/verde sem halo.
 */
function stripPureMagentaKeyForCharacter(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const w = out.width;
  const h = out.height;

  const isBorderMagenta = (r: number, g: number, b: number): boolean =>
    r > 180 && b > 175 && g < 110 && Math.min(r, b) - g > 90;

  const isEnclosedPureMagenta = (r: number, g: number, b: number): boolean =>
    r > 215 && b > 210 && g < 72 && Math.min(r, b) - g > 145;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (isBorderMagenta(d[p], d[p + 1], d[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x < w - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < h - 1) enqueue(x, y + 1);
  }

  for (let idx = 0; idx < w * h; idx++) {
    const p = idx * 4;
    if (visited[idx] || isEnclosedPureMagenta(d[p], d[p + 1], d[p + 2])) {
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 0;
    }
  }

  // Suaviza franja residual de 1px em contato direto com o magenta removido
  const alphaCopy = new Uint8Array(w * h);
  for (let idx = 0; idx < w * h; idx++) alphaCopy[idx] = d[idx * 4 + 3];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (alphaCopy[idx] === 0) continue;
      const touchesBg =
        alphaCopy[idx - 1] === 0 ||
        alphaCopy[idx + 1] === 0 ||
        alphaCopy[idx - w] === 0 ||
        alphaCopy[idx + w] === 0;
      if (!touchesBg) continue;
      const p = idx * 4;
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      const excess = Math.min(r, b) - g;
      if (excess > 75 && r > 150 && b > 145) {
        d[p + 3] = Math.round(d[p + 3] * 0.25);
        d[p] = Math.max(0, Math.min(255, g + 18));
        d[p + 2] = Math.max(0, Math.min(255, g + 22));
      } else if (excess > 45 && b > 135 && r > 140) {
        d[p + 2] = Math.round(b * 0.72);
        d[p] = Math.round(r * 0.78);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const bbox = computeTightBBox(imgData, 0, 0, w - 1, h - 1);
  if (!bbox) return out;
  const cw = Math.max(1, bbox.maxX - bbox.minX + 1);
  const ch = Math.max(1, bbox.maxY - bbox.minY + 1);
  return cropCanvasRegion(out, bbox.minX, bbox.minY, cw, ch);
}

async function processTecnaCivilBundle(
  templateId: string,
  bundle: CharacterSheetBundleConfig,
  insetPct = 0.025
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const full = imageToCanvas(img);
  const ss = Math.max(1, bundle.supersample ?? 2);
  const frameW = NORM_W * ss;
  const frameH = NORM_H * ss;
  const anchorX = NORM_ANCHOR_X * ss;
  const anchorY = NORM_ANCHOR_Y * ss;
  const normOpts = { frameW, frameH, anchorX, anchorY, smooth: true };

  // Grade estrita 3 colunas x 2 linhas (apara bordas divisórias finas)
  const cellW = full.width / 3;
  const cellH = full.height / 2;
  const insetX = Math.max(2, Math.round(cellW * insetPct));
  const insetY = Math.max(2, Math.round(cellH * insetPct));

  const rawFrames: HTMLCanvasElement[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const sx = Math.round(col * cellW) + insetX;
      const sy = Math.round(row * cellH) + insetY;
      const sw = Math.max(16, Math.round(cellW) - insetX * 2);
      const sh = Math.max(16, Math.round(cellH) - insetY * 2);
      const cell = cropCanvasRegion(full, sx, sy, sw, sh);
      rawFrames.push(stripPureMagentaKeyForCharacter(cell));
    }
  }

  // Ordem de leitura: 0-1 = baixo/frente, 2-3 = cima/costas, 4-5 = direita (espelho p/ esquerda)
  const avgH =
    rawFrames.reduce((sum, c) => sum + c.height, 0) / Math.max(1, rawFrames.length);
  const scale = (96 * ss) / Math.max(1, avgH);

  const down0 = normalizeCharacterFrame(rawFrames[0], scale, 0, normOpts);
  const down1 = normalizeCharacterFrame(rawFrames[1], scale, 0, normOpts);
  const up0 = normalizeCharacterFrame(rawFrames[2], scale, 0, normOpts);
  const up1 = normalizeCharacterFrame(rawFrames[3], scale, 0, normOpts);
  const right0 = normalizeCharacterFrame(rawFrames[4], scale, 0, normOpts);
  const right1 = normalizeCharacterFrame(rawFrames[5], scale, 0, normOpts);

  const processed: ProcessedCharacterAssets = {
    idle: {
      down: down0,
      up: up0,
      right: right0,
      left: mirrorCanvasHorizontal(right0),
    },
    walk: {
      down: [down0, down1],
      up: [up0, up1],
      right: [right0, right1],
    },
    melee: [right0, right1],
    cast: [down0],
    damage: [down0],
    guard: [down0],
    defeat: [down0],
    extraPoses: {
      talk: [down0],
    },
    frameWidth: frameW,
    frameHeight: frameH,
    anchorX,
    anchorY,
    walkFps: 6,
    smoothRender: true,
  };

  characterAssetCache.set(templateId, processed);
  notifyAssetListeners();
}

export function getProcessedAmiCivilSheet(url?: string | null): ProcessedAmiCivilSheet | null {
  if (amiCivilCache) return amiCivilCache;
  if (url && !amiCivilLoading) {
    amiCivilLoading = true;
    void processAmiCivilBundle('ami_civil', {
      layout: 'ami_3x3',
      sheet1Url: url,
      smooth: true,
      supersample: 2,
    })
      .catch((err) => console.warn('Falha ao processar sprite sheet de Ami Civil:', err))
      .finally(() => {
        amiCivilLoading = false;
      });
  }
  return null;
}

export interface ProcessedZenithEnemiesSheet {
  drone: {
    idle: HTMLCanvasElement;
    laser: HTMLCanvasElement;
    damage: HTMLCanvasElement;
    defeated: HTMLCanvasElement;
  };
  robot: {
    idle: HTMLCanvasElement;
    slash: HTMLCanvasElement;
    damage: HTMLCanvasElement;
    defeated: HTMLCanvasElement;
  };
  turret: HTMLCanvasElement;
}

let zenithEnemiesCache: ProcessedZenithEnemiesSheet | null = null;

async function processZenithEnemyBundle(
  templateId: string,
  bundle: CharacterSheetBundleConfig,
  kind: 'drone' | 'robot'
): Promise<void> {
  const img = await loadRawImage(bundle.sheet1Url);
  const ss = Math.max(1, bundle.supersample ?? 2);
  const frameW = NORM_W * ss;
  const frameH = NORM_H * ss;
  const anchorX = NORM_ANCHOR_X * ss;
  const anchorY = NORM_ANCHOR_Y * ss;
  const normOpts = { frameW, frameH, anchorX, anchorY, smooth: true };

  const clean = stripWhiteBackground(imageToCanvas(img), {
    cleanEnclosedPockets: false,
    edgeInset: 0,
    floodMinWhite: 236,
    floodMaxChroma: 20,
  });
  const grid = sliceStrict3x3Sheet(clean);

  // Cache shared raw sheet once (including bonus Energy Turret at Row 2 Col 2)
  zenithEnemiesCache = {
    drone: {
      idle: defringeLightEdgeHalo(grid[0][0]),
      laser: defringeLightEdgeHalo(grid[0][1]),
      damage: defringeLightEdgeHalo(grid[0][2]),
      defeated: defringeLightEdgeHalo(grid[2][0]),
    },
    robot: {
      idle: defringeLightEdgeHalo(grid[1][0]),
      slash: defringeLightEdgeHalo(grid[1][1]),
      damage: defringeLightEdgeHalo(grid[1][2]),
      defeated: defringeLightEdgeHalo(grid[2][1]),
    },
    turret: defringeLightEdgeHalo(grid[2][2]),
  };

  if (kind === 'drone') {
    const idleRaw = grid[0][0];
    const laserRaw = grid[0][1];
    const dmgRaw = grid[0][2];
    const defRaw = grid[2][0];
    const scale = (86 * ss) / Math.max(1, idleRaw.height);
    const idleRight = normalizeCharacterFrame(idleRaw, scale, 0, normOpts);
    const laser = normalizeCharacterFrame(laserRaw, scale, 0, normOpts);
    const damage = normalizeCharacterFrame(dmgRaw, scale, 0, normOpts);
    const defeat = normalizeCharacterFrame(defRaw, scale * 0.9, 0, normOpts);

    portraitAssetCache.set(templateId, {
      neutral: cropSquarePortraitDataUrl(idleRaw),
      battle: cropSquarePortraitDataUrl(laserRaw),
      damage: cropSquarePortraitDataUrl(dmgRaw),
      cutin: cropSquarePortraitDataUrl(laserRaw),
    });

    characterAssetCache.set(templateId, {
      idle: {
        down: idleRight,
        right: idleRight,
        left: mirrorCanvasHorizontal(idleRight),
        up: idleRight,
      },
      walk: {
        down: [idleRight, idleRight, idleRight],
        right: [idleRight, idleRight, idleRight],
        up: [idleRight, idleRight, idleRight],
      },
      melee: [laser, laser, idleRight],
      cast: [laser, laser, idleRight],
      damage: [damage],
      guard: [idleRight],
      defeat: [defeat],
      frameWidth: frameW,
      frameHeight: frameH,
      anchorX,
      anchorY,
      walkFps: 8,
      smoothRender: true,
    });
  } else {
    const idleRaw = grid[1][0];
    const slashRaw = grid[1][1];
    const dmgRaw = grid[1][2];
    const defRaw = grid[2][1];
    const scale = (106 * ss) / Math.max(1, idleRaw.height);
    const idleRight = normalizeCharacterFrame(idleRaw, scale, 0, normOpts);
    const slash = normalizeCharacterFrame(slashRaw, scale, 0, normOpts);
    const damage = normalizeCharacterFrame(dmgRaw, scale, 0, normOpts);
    const defeat = normalizeCharacterFrame(defRaw, scale * 0.92, 0, normOpts);

    portraitAssetCache.set(templateId, {
      neutral: cropSquarePortraitDataUrl(idleRaw),
      battle: cropSquarePortraitDataUrl(slashRaw),
      damage: cropSquarePortraitDataUrl(dmgRaw),
      cutin: cropSquarePortraitDataUrl(slashRaw),
    });

    characterAssetCache.set(templateId, {
      idle: {
        down: idleRight,
        right: idleRight,
        left: mirrorCanvasHorizontal(idleRight),
        up: idleRight,
      },
      walk: {
        down: [idleRight, idleRight, idleRight],
        right: [idleRight, idleRight, idleRight],
        up: [idleRight, idleRight, idleRight],
      },
      melee: [slash, slash, idleRight],
      cast: [slash, slash, idleRight],
      damage: [damage],
      guard: [idleRight],
      defeat: [defeat],
      frameWidth: frameW,
      frameHeight: frameH,
      anchorX,
      anchorY,
      walkFps: 7,
      smoothRender: true,
    });
  }

  notifyAssetListeners();
}

export function getProcessedZenithEnemiesCache(): ProcessedZenithEnemiesSheet | null {
  return zenithEnemiesCache;
}

const teacherBoardFramesCache = new Map<string, HTMLCanvasElement[]>();
const teacherBoardFramesLoading = new Set<string>();

async function processTeacherBoardSheet(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const src = imageToCanvas(img);
    const clean = stripMagentaBackground(src);
    const cols = 3;
    const rows = 2;
    const cellW = Math.floor(clean.width / cols);
    const cellH = Math.floor(clean.height / rows);
    const out: HTMLCanvasElement[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tight = cropTightNonEmptyCell(clean, c * cellW, r * cellH, cellW, cellH);
        const frameW = 148;
        const frameH = 196;
        const scale = Math.min(176 / Math.max(1, tight.height), 132 / Math.max(1, tight.width));
        out.push(
          normalizeCharacterFrame(tight, scale, 0, {
            frameW,
            frameH,
            anchorX: frameW / 2,
            anchorY: frameH - 8,
            smooth: true,
          })
        );
      }
    }

    teacherBoardFramesCache.set(url, out);
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar sprite sheet da Professora no quadro:', err);
  } finally {
    teacherBoardFramesLoading.delete(url);
  }
}

/**
 * Slices the 3x2 magenta-keyed Teacher-at-chalkboard sprite sheet into 6 bottom-centered frames:
 * [0] writing chalk right, [1] writing with open book, [2] reaching high on board,
 * [3] reading open book, [4] looking over shoulder toward class, [5] writing neutral.
 */
export function getProcessedTeacherBoardFrames(url?: string | null): HTMLCanvasElement[] | null {
  if (!url) return null;
  const cached = teacherBoardFramesCache.get(url);
  if (cached) return cached;
  if (!teacherBoardFramesLoading.has(url)) {
    teacherBoardFramesLoading.add(url);
    void processTeacherBoardSheet(url);
  }
  return null;
}

export type HudMedallionKey = 'diary' | 'bag' | 'inspect' | 'menu';

const hudMedallionsCache = new Map<string, Record<HudMedallionKey, string>>();
const hudMedallionsLoading = new Set<string>();

async function processHudMedallionsSheet(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const src = imageToCanvas(img);
    const clean = stripMagentaWithPixelFn(src, keyMagentaUiMedallionPixel);
    const halfW = Math.floor(clean.width / 2);
    const halfH = Math.floor(clean.height / 2);
    const cells: Array<[HudMedallionKey, number, number]> = [
      ['diary', 0, 0],
      ['bag', halfW, 0],
      ['inspect', 0, halfH],
      ['menu', halfW, halfH],
    ];
    const out = {} as Record<HudMedallionKey, string>;
    for (const [key, sx, sy] of cells) {
      const tight = cropTightNonEmptyCell(clean, sx, sy, halfW, halfH);
      const size = Math.max(tight.width, tight.height, 1);
      const sq = document.createElement('canvas');
      sq.width = size;
      sq.height = size;
      const ctx = sq.getContext('2d')!;
      ctx.drawImage(
        tight,
        Math.round((size - tight.width) / 2),
        Math.round((size - tight.height) / 2)
      );
      out[key] = sq.toDataURL('image/png');
    }
    hudMedallionsCache.set(url, out);
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar medalhões do HUD:', err);
  } finally {
    hudMedallionsLoading.delete(url);
  }
}

export function getProcessedHudMedallions(
  url?: string | null
): Record<HudMedallionKey, string> | null {
  if (!url) return null;
  const cached = hudMedallionsCache.get(url);
  if (cached) return cached;
  if (!hudMedallionsLoading.has(url)) {
    hudMedallionsLoading.add(url);
    void processHudMedallionsSheet(url);
  }
  return null;
}

const diaryFrameCache = new Map<string, string>();
const diaryFrameLoading = new Set<string>();

async function processDiaryFrameSheet(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const src = imageToCanvas(img);
    const ctx = src.getContext('2d', { willReadFrequently: true })!;
    const imgData = ctx.getImageData(0, 0, src.width, src.height);
    const d = imgData.data;
    const w = src.width;
    const h = src.height;
    const total = w * h;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const trySeed = (idx: number) => {
      if (visited[idx]) return;
      const p = idx * 4;
      if (isOuterDiaryMagentaPixel(d[p], d[p + 1], d[p + 2])) {
        visited[idx] = 1;
        d[p + 3] = 0;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x);
      trySeed((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      trySeed(y * w);
      trySeed(y * w + (w - 1));
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) trySeed(idx - 1);
      if (x < w - 1) trySeed(idx + 1);
      if (y > 0) trySeed(idx - w);
      if (y < h - 1) trySeed(idx + w);
    }

    ctx.putImageData(imgData, 0, 0);
    diaryFrameCache.set(url, src.toDataURL('image/png'));
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar moldura do Diário:', err);
  } finally {
    diaryFrameLoading.delete(url);
  }
}

export function getProcessedDiaryFrame(url?: string | null): string | null {
  if (!url) return null;
  const cached = diaryFrameCache.get(url);
  if (cached) return cached;
  if (!diaryFrameLoading.has(url)) {
    diaryFrameLoading.add(url);
    void processDiaryFrameSheet(url);
  }
  return null;
}

const tokyoStreetPropsCache = new Map<string, Record<TokyoPropKind, HTMLCanvasElement>>();
const tokyoStreetPropsLoading = new Set<string>();

async function processTokyoStreetPropsSheet(url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const src = imageToCanvas(img);
    const cols = TOKYO_PROPS_GRID.cols;
    const rows = TOKYO_PROPS_GRID.rows;
    const cellW = Math.floor(src.width / cols);
    const cellH = Math.floor(src.height / rows);
    const out = {} as Record<TokyoPropKind, HTMLCanvasElement>;

    for (const [kind, spec] of Object.entries(TOKYO_PROP_CELLS) as Array<
      [TokyoPropKind, (typeof TOKYO_PROP_CELLS)[TokyoPropKind]]
    >) {
      const rawCell = cropCanvasRegion(src, spec.col * cellW, spec.row * cellH, cellW, cellH);
      const cleanCell = stripWhiteBackground(rawCell, {
        cleanEnclosedPockets: false,
        edgeInset: 2,
        floodMinWhite: 234,
        floodMaxChroma: 24,
      });
      const tight = cropTightNonEmptyCell(cleanCell, 0, 0, cleanCell.width, cleanCell.height);
      out[kind] = tight;
    }

    tokyoStreetPropsCache.set(url, out);
    notifyAssetListeners();
  } catch (err) {
    console.warn('Falha ao processar objetos urbanos de Tóquio:', err);
  } finally {
    tokyoStreetPropsLoading.delete(url);
  }
}

export function getProcessedTokyoStreetProps(
  url?: string | null
): Record<TokyoPropKind, HTMLCanvasElement> | null {
  if (!url) return null;
  const cached = tokyoStreetPropsCache.get(url);
  if (cached) return cached;
  if (!tokyoStreetPropsLoading.has(url)) {
    tokyoStreetPropsLoading.add(url);
    void processTokyoStreetPropsSheet(url);
  }
  return null;
}

const ch4GridFramesCache = new Map<string, HTMLCanvasElement[]>();
const ch4GridFramesLoading = new Set<string>();
const ch4GridFramesFailed = new Set<string>();
const ch4PortraitDataUrlCache = new Map<string, string>();

/**
 * Slices a white-background rows×cols sprite sheet strictly cell-by-cell using
 * outer-border flood-fill (preserving white fur on Artemis, white blouse/eyes on Mayumi Osaka,
 * white glowing cores in 3×2 VFX sheets, etc.) and returns tight trimmed canvases in row-major order.
 */
export interface Ch4GridProcessOptions {
  preserveWhiteInterior?: boolean;
  optional?: boolean;
  /** Recorta N px de cada borda da célula antes do chroma-key (remove linhas divisórias finas) */
  cellInsetPx?: number;
  /** Remove bolsões internos brancos (#FFFFFF) dentro de anéis, correntes, vinhas e ciclones */
  cleanEnclosedPockets?: boolean;
  minEnclosedArea?: number;
  floodMinWhite?: number;
  floodMaxChroma?: number;
}

/**
 * Read-only opaque pixel bounding box scanner (never trims or mutates the sprite frame).
 * Used strictly for centering bust-up dialogue portraits on the character's head/face.
 */
function readOpaquePixelBounds(
  canvas: HTMLCanvasElement,
  minAlpha = 24
): OpaquePixelBounds | null {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || w < 1 || h < 1) return null;
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (d[(rowOff + x) * 4 + 3] > minAlpha) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX >= minX && maxY >= minY ? { minX, minY, maxX, maxY } : null;
}

async function processCh4GridSheet(
  cacheKey: string,
  url: string,
  rows: number,
  cols: number,
  options?: Ch4GridProcessOptions
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const src = imageToCanvas(img);
    const out: HTMLCanvasElement[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Strict mathematical fixed-grid division with 1.5px inset ONLY on internal left/right seams.
        // Preserves 100% of the bottom edge so feet/shoes are never clipped.
        const seamInsetX = options?.cleanEnclosedPockets
          ? Math.max(0, options.cellInsetPx ?? 0)
          : Math.max(1.5, options?.cellInsetPx ?? 0);
        const rect = computeStrictGridCellRect(
          src.width,
          src.height,
          rows,
          cols,
          r,
          c,
          seamInsetX
        );
        const rawCell = cropCanvasRegion(src, rect.sx, rect.sy, rect.sw, rect.sh);
        // Flood-fill STRICTLY from each cell's outer border for characters; VFX sheets can opt in to cleanEnclosedPockets.
        const cleanCell = stripWhiteBackground(rawCell, {
          cleanEnclosedPockets: Boolean(options?.cleanEnclosedPockets),
          minEnclosedArea: options?.minEnclosedArea,
          edgeInset: 0,
          floodMinWhite: options?.floodMinWhite ?? (options?.preserveWhiteInterior ? 242 : 234),
          floodMaxChroma: options?.floodMaxChroma ?? (options?.preserveWhiteInterior ? 14 : 24),
        });
        const frame = options?.cleanEnclosedPockets
          ? cropTightNonEmptyCell(cleanCell, 0, 0, cleanCell.width, cleanCell.height)
          : cleanCell;
        out.push(frame);
      }
    }

    ch4GridFramesCache.set(cacheKey, out);
    ch4GridFramesFailed.delete(cacheKey);
    notifyAssetListeners();
  } catch (err) {
    ch4GridFramesFailed.add(cacheKey);
    if (!options?.optional) {
      console.warn(`Falha ao processar sprite sheet Ch4 ${cacheKey}:`, err);
    }
  } finally {
    ch4GridFramesLoading.delete(cacheKey);
  }
}

export function getProcessedCh4GridFrames(
  key: string,
  url: string | null | undefined,
  rows: number,
  cols: number,
  options?: Ch4GridProcessOptions
): HTMLCanvasElement[] | null {
  if (!url) return null;
  const variant = options?.cleanEnclosedPockets
    ? `vfx_${options.cellInsetPx ?? 0}_${options.floodMinWhite ?? 0}`
    : options?.preserveWhiteInterior
    ? 'fur'
    : 'std';
  const cacheKey = `${key}:${rows}x${cols}:${variant}`;
  const cached = ch4GridFramesCache.get(cacheKey);
  if (cached) return cached;
  if (ch4GridFramesFailed.has(cacheKey)) return null;
  if (!ch4GridFramesLoading.has(cacheKey)) {
    ch4GridFramesLoading.add(cacheKey);
    void processCh4GridSheet(cacheKey, url, rows, cols, options);
  }
  return null;
}

/**
 * Memoized PNG data URL extractor for a single frame of a processed Ch4 grid sheet
 * (used for Mayumi Osaka's bottom-row HD portraits inside the mixed 2×2 possession sheet).
 */
export function getProcessedCh4PortraitDataUrl(
  key: string,
  url: string | null | undefined,
  rows: number,
  cols: number,
  frameIndex: number
): string | null {
  const frames = getProcessedCh4GridFrames(key, url, rows, cols, {
    preserveWhiteInterior: true,
  });
  if (!frames || !frames[frameIndex]) return null;
  const memoKey = `${key}:${rows}x${cols}:${frameIndex}`;
  const existing = ch4PortraitDataUrlCache.get(memoKey);
  if (existing) return existing;
  try {
    const dataUrl = frames[frameIndex].toDataURL('image/png');
    ch4PortraitDataUrlCache.set(memoKey, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

/**
 * Convenience loader for 2×2 white-background cutscene sheets (Tuxedo Mask, Tecna Magic Winx + Luna).
 * Returns [topLeft, topRight, bottomLeft, bottomRight].
 */
export function getProcessedCutscene2x2Frames(
  key: string,
  url?: string | null
): HTMLCanvasElement[] | null {
  return getProcessedCh4GridFrames(key, url, 2, 2, { preserveWhiteInterior: true });
}

const greenScreenGridCache = new Map<string, HTMLCanvasElement[]>();
const greenScreenGridLoading = new Set<string>();
const greenScreenGridFailed = new Set<string>();
const greenScreenPortraitCache = new Map<string, string>();

async function processGreenScreenGridSheet(
  cacheKey: string,
  url: string,
  rows: number,
  cols: number,
  wingSafe = false,
  emeraldSafe = false
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const sheetKey = cacheKey.split(':')[0] ?? '';
    const splitOverride = FIXED_GREEN_SHEET_SPLITS[sheetKey];
    const frames: HTMLCanvasElement[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Strict mathematical fixed-grid division with 1.5px inset ONLY on internal left/right seams.
        // Never trims or shifts frames vertically so feet/shoes (e.g., Makoto Kino, Bloom) stay 100% intact.
        const rect = computeStrictGridCellRect(
          img.naturalWidth,
          img.naturalHeight,
          rows,
          cols,
          r,
          c,
          1.5,
          splitOverride
        );

        const rawCanvas = document.createElement('canvas');
        rawCanvas.width = rect.sw;
        rawCanvas.height = rect.sh;
        const rctx = rawCanvas.getContext('2d', { willReadFrequently: true });
        if (!rctx) {
          frames.push(rawCanvas);
          continue;
        }
        rctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, rect.sw, rect.sh);
        const imgData = rctx.getImageData(0, 0, rect.sw, rect.sh);
        if (emeraldSafe) {
          applySpecialistEmeraldSafeChromaKeyRgba(imgData.data, rect.sw, rect.sh);
        } else if (wingSafe) {
          applyGreenScreenTransformChromaKeyRgba(imgData.data, rect.sw, rect.sh);
        } else {
          applyGreenScreenChromaKeyRgba(imgData.data, rect.sw, rect.sh);
        }
        rctx.putImageData(imgData, 0, 0);
        frames.push(rawCanvas);
      }
    }

    greenScreenGridCache.set(cacheKey, frames);
    greenScreenGridFailed.delete(cacheKey);
    notifyAssetListeners();
  } catch (err) {
    greenScreenGridFailed.add(cacheKey);
    console.warn(`Falha ao processar folha green-screen ${cacheKey}:`, err);
  } finally {
    greenScreenGridLoading.delete(cacheKey);
  }
}

/**
 * Slices a green-screen (#00FF00) grid sprite sheet into tight transparent canvases
 * preserving green clothing/eyes (and translucent fairy wings when wingSafe=true).
 */
export function getProcessedGreenScreenGridFrames(
  key: string,
  url: string,
  rows = 4,
  cols = 4,
  wingSafe = false,
  emeraldSafe = false
): HTMLCanvasElement[] | null {
  const cacheKey = `${key}:${rows}x${cols}${wingSafe ? ':ws' : ''}${emeraldSafe ? ':es' : ''}`;
  const cached = greenScreenGridCache.get(cacheKey);
  if (cached) return cached;
  if (greenScreenGridFailed.has(cacheKey)) return null;
  if (!greenScreenGridLoading.has(cacheKey)) {
    greenScreenGridLoading.add(cacheKey);
    void processGreenScreenGridSheet(cacheKey, url, rows, cols, wingSafe, emeraldSafe);
  }
  return null;
}

/**
 * Memoized bust-up PNG portrait cropped from a processed green-screen sprite cell
 * (used as a crisp fallback for characters when a dedicated 2x2 portrait sheet isn't present).
 */
export function getProcessedGreenScreenPortraitUrl(
  key: string,
  url: string,
  rows: number,
  cols: number,
  row: number,
  col: number,
  wingSafe = false
): string | null {
  const frames = getProcessedGreenScreenGridFrames(key, url, rows, cols, wingSafe);
  const idx = row * cols + col;
  const frame = frames?.[idx];
  if (!frame) return null;
  const memoKey = `${key}:${rows}x${cols}${wingSafe ? ':ws' : ''}:p:${row}_${col}`;
  const existing = greenScreenPortraitCache.get(memoKey);
  if (existing) return existing;

  try {
    const out = document.createElement('canvas');
    out.width = 160;
    out.height = 160;
    const octx = out.getContext('2d');
    if (!octx) return null;
    octx.imageSmoothingEnabled = false;
    // Read-only face-centered square bust-up crop inside the strict fixed-grid cell
    const bounds = readOpaquePixelBounds(frame, 24);
    const crop = computeFaceCenteredPortraitRect(bounds, frame.width, frame.height);
    octx.drawImage(frame, crop.sx, crop.sy, crop.sw, crop.sh, 8, 8, 144, 144);
    const dataUrl = out.toDataURL('image/png');
    greenScreenPortraitCache.set(memoKey, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

export { mirrorCanvasHorizontal };

const greenTransformCache = new Map<string, HTMLCanvasElement[]>();
const greenTransformLoading = new Set<string>();
const greenTransformFailed = new Set<string>();

async function processGreenScreenTransformRow(
  cacheKey: string,
  url: string,
  rows: number,
  cols: number,
  rowIndex: number
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const cellW = img.naturalWidth / cols;
    const cellH = img.naturalHeight / rows;
    const frames: HTMLCanvasElement[] = [];

    for (let c = 0; c < cols; c++) {
      const sx = Math.round(c * cellW);
      const sy = Math.round(rowIndex * cellH);
      const sw = Math.max(1, Math.round((c + 1) * cellW) - sx);
      const sh = Math.max(1, Math.round((rowIndex + 1) * cellH) - sy);

      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = sw;
      rawCanvas.height = sh;
      const rctx = rawCanvas.getContext('2d', { willReadFrequently: true });
      if (!rctx) {
        frames.push(rawCanvas);
        continue;
      }
      rctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const imgData = rctx.getImageData(0, 0, sw, sh);
      applyGreenScreenTransformChromaKeyRgba(imgData.data, sw, sh);
      rctx.putImageData(imgData, 0, 0);

      // Trim tight non-transparent bbox with generous padding so wings & glowing rings never clip
      let minX = sw;
      let minY = sh;
      let maxX = -1;
      let maxY = -1;
      const d = imgData.data;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (d[(y * sw + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < minX || maxY < minY) {
        frames.push(rawCanvas);
        continue;
      }

      const pad = 4;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, minY - pad);
      const bw = Math.min(sw - bx, maxX - minX + 1 + pad * 2);
      const bh = Math.min(sh - by, maxY - minY + 1 + pad * 2);

      const trimmed = document.createElement('canvas');
      trimmed.width = bw;
      trimmed.height = bh;
      const tctx = trimmed.getContext('2d');
      if (tctx) {
        tctx.drawImage(rawCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      }
      frames.push(trimmed);
    }

    greenTransformCache.set(cacheKey, frames);
    greenTransformFailed.delete(cacheKey);
    notifyAssetListeners();
  } catch (err) {
    greenTransformFailed.add(cacheKey);
    console.warn(`Falha ao processar transformação green-screen ${cacheKey}:`, err);
  } finally {
    greenTransformLoading.delete(cacheKey);
  }
}

/**
 * Slices a single 6-frame row from a wing-safe green-screen (#00FF00) transformation sheet.
 * Protects translucent pastel green wings (Flora Magic Winx), leaves, gems, and eyes.
 */
export function getProcessedGreenScreenTransformFrames(
  key: string,
  url: string,
  rows: number,
  cols: number,
  rowIndex: number
): HTMLCanvasElement[] | null {
  const cacheKey = `${key}:${rows}x${cols}:r${rowIndex}`;
  const cached = greenTransformCache.get(cacheKey);
  if (cached) return cached;
  if (greenTransformFailed.has(cacheKey)) return null;
  if (!greenTransformLoading.has(cacheKey)) {
    greenTransformLoading.add(cacheKey);
    void processGreenScreenTransformRow(cacheKey, url, rows, cols, rowIndex);
  }
  return null;
}

export interface GreenScreenCustomRect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Optional rects in source-image coordinates to clear before chroma-keying (prevents neighbor overlap). */
  maskRects?: ReadonlyArray<{ x: number; y: number; w: number; h: number }>;
}

const greenCustomRectCache = new Map<string, HTMLCanvasElement[]>();
const greenCustomRectLoading = new Set<string>();
const greenCustomRectFailed = new Set<string>();
const greenCustomPortraitCache = new Map<string, string>();

async function processGreenScreenCustomRectSheet(
  cacheKey: string,
  url: string,
  rects: ReadonlyArray<GreenScreenCustomRect>,
  wingSafe: boolean
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const frames: HTMLCanvasElement[] = [];

    for (const rect of rects) {
      const sx = Math.max(0, Math.min(img.naturalWidth - 1, Math.round(rect.x)));
      const sy = Math.max(0, Math.min(img.naturalHeight - 1, Math.round(rect.y)));
      const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(rect.w)));
      const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(rect.h)));

      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = sw;
      rawCanvas.height = sh;
      const rctx = rawCanvas.getContext('2d', { willReadFrequently: true });
      if (!rctx) {
        frames.push(rawCanvas);
        continue;
      }
      rctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      if (rect.maskRects) {
        for (const mr of rect.maskRects) {
          rctx.clearRect(mr.x - sx, mr.y - sy, mr.w, mr.h);
        }
      }
      const imgData = rctx.getImageData(0, 0, sw, sh);
      if (wingSafe) {
        applyGreenScreenTransformChromaKeyRgba(imgData.data, sw, sh);
      } else {
        applyGreenScreenTransformChromaKeyRgba(imgData.data, sw, sh);
      }
      rctx.putImageData(imgData, 0, 0);

      let minX = sw;
      let minY = sh;
      let maxX = -1;
      let maxY = -1;
      const d = imgData.data;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (d[(y * sw + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX || maxY < minY) {
        frames.push(rawCanvas);
        continue;
      }
      const pad = 4;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, minY - pad);
      const bw = Math.min(sw - bx, maxX - minX + 1 + pad * 2);
      const bh = Math.min(sh - by, maxY - minY + 1 + pad * 2);

      const trimmed = document.createElement('canvas');
      trimmed.width = bw;
      trimmed.height = bh;
      const tctx = trimmed.getContext('2d');
      if (tctx) {
        tctx.drawImage(rawCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      }
      frames.push(trimmed);
    }

    greenCustomRectCache.set(cacheKey, frames);
    greenCustomRectFailed.delete(cacheKey);
    notifyAssetListeners();
  } catch (err) {
    greenCustomRectFailed.add(cacheKey);
    console.warn(`Falha ao processar sprite custom green-screen ${cacheKey}:`, err);
  } finally {
    greenCustomRectLoading.delete(cacheKey);
  }
}

/**
 * Slices custom source rectangles from a neon #00FF00 green-screen sheet while preserving
 * internal green eyes, stems, and details.
 */
export function getProcessedGreenScreenCustomRectFrames(
  key: string,
  url: string,
  rects: ReadonlyArray<GreenScreenCustomRect>,
  wingSafe = true
): HTMLCanvasElement[] | null {
  const cacheKey = `${key}:custom:${rects.length}${wingSafe ? ':ws' : ''}`;
  const cached = greenCustomRectCache.get(cacheKey);
  if (cached) return cached;
  if (greenCustomRectFailed.has(cacheKey)) return null;
  if (!greenCustomRectLoading.has(cacheKey)) {
    greenCustomRectLoading.add(cacheKey);
    void processGreenScreenCustomRectSheet(cacheKey, url, rects, wingSafe);
  }
  return null;
}

/**
 * Memoized bust-up PNG portrait cropped from a custom-rect green-screen sprite frame.
 */
export function getProcessedGreenScreenCustomPortraitUrl(
  key: string,
  url: string,
  rects: ReadonlyArray<GreenScreenCustomRect>,
  frameIndex: number,
  wingSafe = true
): string | null {
  const frames = getProcessedGreenScreenCustomRectFrames(key, url, rects, wingSafe);
  const frame = frames?.[frameIndex];
  if (!frame) return null;
  const memoKey = `${key}:custom:${rects.length}:p:${frameIndex}`;
  const existing = greenCustomPortraitCache.get(memoKey);
  if (existing) return existing;

  try {
    const out = document.createElement('canvas');
    out.width = 160;
    out.height = 160;
    const octx = out.getContext('2d');
    if (!octx) return null;
    octx.imageSmoothingEnabled = false;
    const bounds = readOpaquePixelBounds(frame, 24);
    const crop = computeFaceCenteredPortraitRect(bounds, frame.width, frame.height);
    octx.drawImage(frame, crop.sx, crop.sy, crop.sw, crop.sh, 8, 8, 144, 144);
    const dataUrl = out.toDataURL('image/png');
    greenCustomPortraitCache.set(memoKey, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

const magentaGridCache = new Map<string, HTMLCanvasElement[]>();
const magentaGridLoading = new Set<string>();
const magentaGridFailed = new Set<string>();
const magentaPortraitCache = new Map<string, string>();

async function processMagentaGridSheet(
  cacheKey: string,
  url: string,
  rows: number,
  cols: number,
  mode: 'character' | 'vfx'
): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const cellW = img.width / cols;
    const cellH = img.height / rows;
    const frames: HTMLCanvasElement[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sx = Math.floor(c * cellW);
        const sy = Math.floor(r * cellH);
        const sw = Math.floor((c + 1) * cellW) - sx;
        const sh = Math.floor((r + 1) * cellH) - sy;
        const cellCanvas = document.createElement('canvas');
        cellCanvas.width = sw;
        cellCanvas.height = sh;
        const cctx = cellCanvas.getContext('2d', { willReadFrequently: true })!;
        cctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        const stripped =
          mode === 'vfx'
            ? stripMagentaBackground(cellCanvas)
            : stripPureMagentaKeyForCharacter(cellCanvas);
        frames.push(stripped);
      }
    }
    magentaGridCache.set(cacheKey, frames);
  } catch {
    magentaGridFailed.add(cacheKey);
  } finally {
    magentaGridLoading.delete(cacheKey);
    notifyAssetListeners();
  }
}

/**
 * Slices and memoizes a row-major `rows × cols` sprite or VFX sheet on pure magenta (#FF00FF).
 * Uses surgical outer flood-fill for character sheets and soft additive unmixing for VFX sheets.
 */
export function getProcessedMagentaGridFrames(
  key: string,
  url: string,
  rows: number,
  cols: number,
  mode: 'character' | 'vfx' = 'character'
): HTMLCanvasElement[] | null {
  const cacheKey = `${key}:mg:${rows}x${cols}:${mode}`;
  const cached = magentaGridCache.get(cacheKey);
  if (cached) return cached;
  if (magentaGridFailed.has(cacheKey)) return null;
  if (!magentaGridLoading.has(cacheKey)) {
    magentaGridLoading.add(cacheKey);
    void processMagentaGridSheet(cacheKey, url, rows, cols, mode);
  }
  return null;
}

const rawPortraitLoading = new Set<string>();
const rawPortraitFailed = new Set<string>();

/**
 * Crops a dialogue portrait box directly from a raw cell (e.g., bottom-right framed portrait
 * inside Kunzite's 4×4 magenta sprite sheet) preserving its interior background cleanly.
 */
export function getProcessedMagentaPortraitUrl(
  key: string,
  url: string,
  rows: number,
  cols: number,
  cellIndex: number,
  insetPct = 0.08
): string | null {
  const cacheKey = `${key}:mgp:${rows}x${cols}:${cellIndex}:${insetPct}`;
  const cached = magentaPortraitCache.get(cacheKey);
  if (cached) return cached;
  if (rawPortraitFailed.has(cacheKey)) return null;
  if (!rawPortraitLoading.has(cacheKey)) {
    rawPortraitLoading.add(cacheKey);
    void (async () => {
      try {
        const img = await loadRawImage(url);
        const cellW = img.width / cols;
        const cellH = img.height / rows;
        const r = Math.floor(cellIndex / cols);
        const c = cellIndex % cols;
        const rawX = Math.floor(c * cellW);
        const rawY = Math.floor(r * cellH);
        const rawW = Math.floor((c + 1) * cellW) - rawX;
        const rawH = Math.floor((r + 1) * cellH) - rawY;
        const padX = Math.round(rawW * insetPct);
        const padY = Math.round(rawH * insetPct);
        const sw = Math.max(16, rawW - padX * 2);
        const sh = Math.max(16, rawH - padY * 2);
        const square = Math.min(sw, sh);
        const sx = rawX + padX + Math.floor((sw - square) / 2);
        const sy = rawY + padY + Math.floor((sh - square) / 2);

        // Trim any residual pure magenta outer border from framed portrait cells
        const scan = document.createElement('canvas');
        scan.width = square;
        scan.height = square;
        const sctx = scan.getContext('2d', { willReadFrequently: true })!;
        sctx.drawImage(img, sx, sy, square, square, 0, 0, square, square);
        const data = sctx.getImageData(0, 0, square, square).data;
        let top = 0;
        let left = 0;
        let right = square - 1;
        let bottom = square - 1;
        const isMagenta = (x: number, y: number) => {
          const p = (y * square + x) * 4;
          return data[p] > 180 && data[p + 2] > 175 && data[p + 1] < 105;
        };
        while (top < square / 3 && isMagenta(Math.floor(square / 2), top)) top++;
        while (bottom > (square * 2) / 3 && isMagenta(Math.floor(square / 2), bottom)) bottom--;
        while (left < square / 3 && isMagenta(left, Math.floor(square / 2))) left++;
        while (right > (square * 2) / 3 && isMagenta(right, Math.floor(square / 2))) right--;

        const cropW = Math.max(16, right - left + 1);
        const cropH = Math.max(16, bottom - top + 1);
        const out = document.createElement('canvas');
        out.width = 160;
        out.height = 160;
        const octx = out.getContext('2d')!;
        octx.imageSmoothingEnabled = true;
        octx.drawImage(scan, left, top, cropW, cropH, 0, 0, 160, 160);
        magentaPortraitCache.set(cacheKey, out.toDataURL('image/png'));
      } catch {
        rawPortraitFailed.add(cacheKey);
      } finally {
        rawPortraitLoading.delete(cacheKey);
        notifyAssetListeners();
      }
    })();
  }
  return null;
}


