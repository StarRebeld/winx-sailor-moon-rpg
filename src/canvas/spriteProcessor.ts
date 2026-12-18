import type { Direction, PortraitMood, SpriteAnimState } from '../game/types';

export interface ProcessedCharacterAssets {
  idle: Record<Direction, HTMLCanvasElement>;
  walk: {
    down: HTMLCanvasElement[];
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
    | 'ikuko_2x3';
  sheet1Url: string;
  sheet2Url?: string;
  sheet3Url?: string;
}

export interface EffectSheetConfig {
  sheetUrl: string;
  frames: number;
  cellAligned?: boolean;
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
  liftPx = 0
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = NORM_W;
  out.height = NORM_H;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const dw = Math.max(1, Math.round(frameCanvas.width * scale));
  const dh = Math.max(1, Math.round(frameCanvas.height * scale));
  const dx = Math.round(NORM_ANCHOR_X - dw / 2);
  const dy = Math.round(NORM_ANCHOR_Y - dh - liftPx);

  ctx.drawImage(frameCanvas, 0, 0, frameCanvas.width, frameCanvas.height, dx, dy, dw, dh);
  return out;
}

function mirrorCanvasHorizontal(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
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

  const clean1 = stripWhiteBackground(imageToCanvas(img1), {
    cleanEnclosedPockets: false,
    floodMinWhite: 232,
    floodMaxChroma: 22,
  });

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
  const scale = 88 / Math.max(1, downIdleRaw.canvas.height);

  const idleDown = normalizeCharacterFrame(downIdleRaw.canvas, scale);
  const walkDown1 = normalizeCharacterFrame(downWalk1Raw.canvas, scale);
  const walkDown2 = normalizeCharacterFrame(downWalk2Raw.canvas, scale);

  const idleUp = normalizeCharacterFrame(upIdleRaw.canvas, scale);
  const walkUp1 = normalizeCharacterFrame(upWalk1Raw.canvas, scale);
  const walkUp2 = normalizeCharacterFrame(upWalk2Raw.canvas, scale);

  const idleRight = normalizeCharacterFrame(rightIdleRaw.canvas, scale);
  const walkRight1 = normalizeCharacterFrame(rightWalk1Raw.canvas, scale);
  const walkRight2 = normalizeCharacterFrame(rightWalk2Raw.canvas, scale);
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
      const tumbleScale = 78 / Math.max(1, slipRaw.canvas.height);
      const tumbleSlip = normalizeCharacterFrame(slipRaw.canvas, tumbleScale);
      const tumbleRoll = normalizeCharacterFrame(rollRaw.canvas, tumbleScale, 4);
      const tumbleLand = normalizeCharacterFrame(landRaw.canvas, tumbleScale);
      const tumbleDizzy = normalizeCharacterFrame(dizzyRaw.canvas, tumbleScale);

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
    frameWidth: NORM_W,
    frameHeight: NORM_H,
    anchorX: NORM_ANCHOR_X,
    anchorY: NORM_ANCHOR_Y,
    walkFps: 6,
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

async function processCharacterSheets(
  templateId: string,
  bundle: CharacterSheetBundleConfig
): Promise<void> {
  try {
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
    if (bundle.layout === 'ikuko_2x3') {
      await processIkukoSheet(templateId, bundle);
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
  const extra = assets.extraPoses?.[animState];
  if (extra && extra.length > 0) {
    const idx = Math.floor(animTimer * 8) % extra.length;
    return { canvas: extra[idx], flipX: direction === 'left' };
  }

  if (animState === 'idle') {
    // Folha 1 possui frente, esquerda, direita e costas originais (sem espelhar idle)
    return { canvas: assets.idle[direction] ?? assets.idle.down, flipX: false };
  }

  if (animState === 'walk') {
    const fps = assets.walkFps ?? 8;
    if (direction === 'left') {
      const frames = assets.walk.right;
      const idx = Math.floor(animTimer * fps) % frames.length;
      return { canvas: frames[idx], flipX: true };
    }
    if (direction === 'right') {
      const frames = assets.walk.right;
      const idx = Math.floor(animTimer * fps) % frames.length;
      return { canvas: frames[idx], flipX: false };
    }
    if (direction === 'up') {
      const frames = assets.walk.up;
      const idx = Math.floor(animTimer * fps) % frames.length;
      return { canvas: frames[idx], flipX: false };
    }
    const frames = assets.walk.down;
    const idx = Math.floor(animTimer * fps) % frames.length;
    return { canvas: frames[idx], flipX: false };
  }

  if (animState === 'melee') {
    const frames = assets.melee;
    const idx = Math.min(frames.length - 1, Math.floor(animTimer * 10));
    return { canvas: frames[idx], flipX: direction === 'left' };
  }

  if (animState === 'cast') {
    const frames = assets.cast;
    const idx = Math.min(frames.length - 1, Math.floor(animTimer * 9));
    return { canvas: frames[idx], flipX: direction === 'left' };
  }

  if (animState === 'guard') {
    return { canvas: assets.guard[0], flipX: direction === 'left' };
  }

  if (animState === 'defeat') {
    return { canvas: assets.defeat[0], flipX: direction === 'left' };
  }

  // damage
  return { canvas: assets.damage[0], flipX: direction === 'left' };
}

async function processEffectSheet(
  effectId: string,
  config: EffectSheetConfig
): Promise<void> {
  try {
    const img = await loadRawImage(config.sheetUrl);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: false,
      edgeInset: config.cellAligned ? 2 : 0,
      floodMinWhite: config.cellAligned ? 242 : 228,
      floodMaxChroma: config.cellAligned ? 14 : 30,
    });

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

async function processPortraitGrid(
  templateId: string,
  gridUrl: string
): Promise<void> {
  try {
    const img = await loadRawImage(gridUrl);
    const full = imageToCanvas(img);
    const ctx = full.getContext('2d', { willReadFrequently: true })!;
    const imgData = ctx.getImageData(0, 0, full.width, full.height);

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

    const neutralClean = stripWhiteBackground(tlRaw, {
      cleanEnclosedPockets: true,
      edgeInset: 6,
      minEnclosedArea: 180,
    });
    const battleClean = stripWhiteBackground(trRaw, {
      cleanEnclosedPockets: true,
      edgeInset: 6,
      minEnclosedArea: 180,
    });
    const damageClean = stripWhiteBackground(blRaw, {
      cleanEnclosedPockets: true,
      edgeInset: 6,
      minEnclosedArea: 180,
    });

    const shouldStripBr = templateId === 'bunny_civil' || templateId === 'ikuko';
    const cutinClean = shouldStripBr
      ? stripWhiteBackground(brRaw, {
          cleanEnclosedPockets: true,
          edgeInset: 6,
          minEnclosedArea: 180,
        })
      : brRaw;

    const set: ProcessedPortraitSet = {
      neutral: neutralClean.toDataURL('image/png'),
      battle: battleClean.toDataURL('image/png'),
      damage: damageClean.toDataURL('image/png'),
      cutin: cutinClean.toDataURL('image/png'),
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

const standaloneIconCache = new Map<string, HTMLCanvasElement>();
const standaloneIconLoading = new Set<string>();

async function processStandaloneIcon(iconKey: string, url: string): Promise<void> {
  try {
    const img = await loadRawImage(url);
    const clean = stripWhiteBackground(imageToCanvas(img), {
      cleanEnclosedPockets: true,
      edgeInset: 4,
      floodMinWhite: 240,
      floodMaxChroma: 16,
    });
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
  url?: string | null
): HTMLCanvasElement | null {
  const cached = standaloneIconCache.get(iconKey);
  if (cached) return cached;
  if (url && !standaloneIconLoading.has(iconKey)) {
    standaloneIconLoading.add(iconKey);
    void processStandaloneIcon(iconKey, url);
  }
  return null;
}

export { mirrorCanvasHorizontal };
