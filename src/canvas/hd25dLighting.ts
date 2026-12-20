/**
 * Camadas não-destrutivas de iluminação, sombras de contato, oclusão ambiente (AO),
 * bloom aditivo e profundidade atmosférica 2.5D em Canvas 2D.
 *
 * Princípios:
 * - Preserva 100% da arte original (cenários, sprites, poses e efeitos mágicos intactos).
 * - Zero `ctx.filter = blur(...)` (evita lentidão no mobile WebView/Safari).
 * - Overlays estáticos de vinheta/AO/profundidade são pré-renderizados em cache por mapa.
 */

export interface SceneLightingProfile {
  /** Direção da sombra projetada (afastando-se da fonte de luz principal) */
  shadowOffsetX: number;
  shadowOffsetY: number;
  /** Cor/opacidade da sombra projetada */
  castShadowAlpha: number;
  /** Cor da oclusão ambiente nos pés */
  aoColor: string;
  /** Intensidade da oclusão ambiente */
  aoAlpha: number;
  /** Cor principal da luz de contorno/reflexo no piso */
  keyBounceColor: [number, number, number];
  /** Força da vinheta cinematográfica nas bordas (0..1) */
  vignetteStrength: number;
  /** Cor da vinheta */
  vignetteColor: [number, number, number];
  /** Gradiente superior sutil de perspectiva atmosférica 2.5D */
  upperHazeColor: string;
  /** Luz de destaque quente/fria suave vinda da fonte principal */
  keyGlowColor: string;
  keyGlowPos: { x: number; y: number; rx: number; ry: number };
}

export const SCENE_LIGHTING: Record<string, SceneLightingProfile> = {
  salao_dourado: {
    shadowOffsetX: 5,
    shadowOffsetY: 3.5,
    castShadowAlpha: 0.24,
    aoColor: '24, 14, 42',
    aoAlpha: 0.42,
    keyBounceColor: [254, 240, 138],
    vignetteStrength: 0.42,
    vignetteColor: [14, 9, 32],
    upperHazeColor: 'rgba(254, 243, 199, 0.09)',
    keyGlowColor: 'rgba(253, 224, 71, 0.14)',
    keyGlowPos: { x: 640, y: 120, rx: 460, ry: 220 },
  },
  castelo_beryl: {
    shadowOffsetX: 5.5,
    shadowOffsetY: 3.5,
    castShadowAlpha: 0.3,
    aoColor: '8, 3, 20',
    aoAlpha: 0.48,
    keyBounceColor: [192, 132, 252],
    vignetteStrength: 0.52,
    vignetteColor: [6, 2, 18],
    upperHazeColor: 'rgba(139, 92, 246, 0.08)',
    keyGlowColor: 'rgba(192, 132, 252, 0.13)',
    keyGlowPos: { x: 640, y: 155, rx: 380, ry: 210 },
  },
  quarto_bunny: {
    shadowOffsetX: 7,
    shadowOffsetY: 4,
    castShadowAlpha: 0.2,
    aoColor: '72, 42, 34',
    aoAlpha: 0.32,
    keyBounceColor: [254, 243, 199],
    vignetteStrength: 0.18,
    vignetteColor: [58, 34, 28],
    upperHazeColor: 'rgba(255, 251, 235, 0.07)',
    keyGlowColor: 'rgba(253, 230, 138, 0.11)',
    keyGlowPos: { x: 428, y: 160, rx: 380, ry: 210 },
  },
  terreo_tsukino: {
    shadowOffsetX: 6.5,
    shadowOffsetY: 3.5,
    castShadowAlpha: 0.21,
    aoColor: '60, 38, 30',
    aoAlpha: 0.33,
    keyBounceColor: [254, 243, 199],
    vignetteStrength: 0.2,
    vignetteColor: [44, 30, 26],
    upperHazeColor: 'rgba(255, 251, 235, 0.05)',
    keyGlowColor: 'rgba(253, 230, 138, 0.10)',
    keyGlowPos: { x: 856, y: 228, rx: 280, ry: 175 },
  },
  rua_toquio: {
    shadowOffsetX: 6,
    shadowOffsetY: 3.2,
    castShadowAlpha: 0.22,
    aoColor: '52, 42, 62',
    aoAlpha: 0.34,
    keyBounceColor: [253, 186, 212],
    vignetteStrength: 0.14,
    vignetteColor: [38, 28, 52],
    upperHazeColor: 'rgba(254, 242, 248, 0.06)',
    keyGlowColor: 'rgba(254, 249, 195, 0.12)',
    keyGlowPos: { x: 460, y: 120, rx: 460, ry: 220 },
  },
  rua_toquio_battle: {
    shadowOffsetX: 6,
    shadowOffsetY: 3.2,
    castShadowAlpha: 0.24,
    aoColor: '52, 42, 62',
    aoAlpha: 0.36,
    keyBounceColor: [253, 186, 212],
    vignetteStrength: 0.16,
    vignetteColor: [38, 28, 52],
    upperHazeColor: 'rgba(254, 242, 248, 0.05)',
    keyGlowColor: 'rgba(254, 249, 195, 0.14)',
    keyGlowPos: { x: 460, y: 120, rx: 460, ry: 220 },
  },
  plataforma_zenite: {
    shadowOffsetX: 5,
    shadowOffsetY: 3,
    castShadowAlpha: 0.24,
    aoColor: '24, 28, 68',
    aoAlpha: 0.36,
    keyBounceColor: [103, 232, 249],
    vignetteStrength: 0.18,
    vignetteColor: [18, 22, 58],
    upperHazeColor: 'rgba(186, 230, 253, 0.08)',
    keyGlowColor: 'rgba(56, 189, 248, 0.16)',
    keyGlowPos: { x: 640, y: 180, rx: 460, ry: 230 },
  },
  plataforma_zenite_battle: {
    shadowOffsetX: 5,
    shadowOffsetY: 3,
    castShadowAlpha: 0.26,
    aoColor: '20, 24, 64',
    aoAlpha: 0.38,
    keyBounceColor: [74, 222, 128],
    vignetteStrength: 0.2,
    vignetteColor: [14, 18, 52],
    upperHazeColor: 'rgba(186, 230, 253, 0.06)',
    keyGlowColor: 'rgba(34, 211, 238, 0.16)',
    keyGlowPos: { x: 640, y: 200, rx: 460, ry: 230 },
  },
};

export function getLightingProfile(mapId: string): SceneLightingProfile {
  return SCENE_LIGHTING[mapId] ?? SCENE_LIGHTING.salao_dourado;
}

/**
 * Calcula a resolução nítida (DPR-aware) respeitando limites seguros para mobile.
 */
export function computeCanvasBackingSize(
  displayWidth: number,
  displayHeight: number,
  worldWidth: number,
  worldHeight: number,
  devicePixelRatio: number,
  isCoarsePointer: boolean
): { width: number; height: number } {
  const maxDpr = isCoarsePointer ? 1.5 : 2.0;
  const dpr = Math.max(1, Math.min(maxDpr, devicePixelRatio || 1));
  const rawW = Math.round(displayWidth * dpr);
  const rawH = Math.round(displayHeight * dpr);

  // Nunca reduz abaixo da resolução lógica 1280x720 e limita em 2560x1440 para GPU mobile
  const clampedW = Math.max(worldWidth, Math.min(worldWidth * 2, rawW || worldWidth));
  const clampedH = Math.max(worldHeight, Math.min(worldHeight * 2, rawH || worldHeight));
  return { width: clampedW, height: clampedH };
}

/**
 * Cache de overlays cinematográficos 1280x720 (vinheta + haze 2.5D + key light pool).
 */
const atmosphericOverlayCache = new Map<string, HTMLCanvasElement>();

function getAtmosphericOverlayCanvas(
  mapId: string,
  worldWidth: number,
  worldHeight: number
): HTMLCanvasElement {
  const key = `${mapId}:${worldWidth}x${worldHeight}`;
  const cached = atmosphericOverlayCache.get(key);
  if (cached) return cached;

  const profile = getLightingProfile(mapId);
  const off = document.createElement('canvas');
  off.width = worldWidth;
  off.height = worldHeight;
  const ctx = off.getContext('2d')!;

  // 1. Perspectiva atmosférica 2.5D sutil (topo luminoso -> base nítida)
  const topHaze = ctx.createLinearGradient(0, 0, 0, worldHeight * 0.62);
  topHaze.addColorStop(0, profile.upperHazeColor);
  topHaze.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topHaze;
  ctx.fillRect(0, 0, worldWidth, worldHeight * 0.62);

  // 2. Oclusão de borda inferior sutil para ancorar o enquadramento 2.5D
  const bottomAo = ctx.createLinearGradient(0, worldHeight * 0.78, 0, worldHeight);
  const [vr, vg, vb] = profile.vignetteColor;
  bottomAo.addColorStop(0, `rgba(${vr}, ${vg}, ${vb}, 0)`);
  bottomAo.addColorStop(
    1,
    `rgba(${vr}, ${vg}, ${vb}, ${(profile.vignetteStrength * 0.42).toFixed(3)})`
  );
  ctx.fillStyle = bottomAo;
  ctx.fillRect(0, worldHeight * 0.78, worldWidth, worldHeight * 0.22);

  // 3. Vinheta cinematográfica radial suave preservando o centro totalmente limpo
  ctx.save();
  ctx.translate(worldWidth * 0.5, worldHeight * 0.5);
  ctx.scale(worldWidth * 0.64, worldHeight * 0.64);
  const vig = ctx.createRadialGradient(0, 0, 0.52, 0, 0, 1.12);
  vig.addColorStop(0, `rgba(${vr}, ${vg}, ${vb}, 0)`);
  vig.addColorStop(
    0.72,
    `rgba(${vr}, ${vg}, ${vb}, ${(profile.vignetteStrength * 0.34).toFixed(3)})`
  );
  vig.addColorStop(
    1,
    `rgba(${vr}, ${vg}, ${vb}, ${profile.vignetteStrength.toFixed(3)})`
  );
  ctx.fillStyle = vig;
  ctx.beginPath();
  ctx.arc(0, 0, 1.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  atmosphericOverlayCache.set(key, off);
  return off;
}

/**
 * Pool sutil de luz no mundo (alinhado com janelas/cristais/claraboia reais do cenário),
 * desenhado logo acima do fundo sem alterar os pixels da arte original.
 */
export function renderWorldKeyLightPool(
  ctx: CanvasRenderingContext2D,
  mapId: string,
  nowMs: number
) {
  const profile = getLightingProfile(mapId);
  const breath = 0.92 + 0.08 * Math.sin(nowMs * 0.0014);
  const { x, y, rx, ry } = profile.keyGlowPos;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = breath;
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
  grad.addColorStop(0, profile.keyGlowColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Sombra 2.5D em 3 camadas sob cada personagem (não-destrutiva):
 * 1. Sombra projetada direcional alinhada com a fonte de luz do cenário.
 * 2. Oclusão ambiente (AO) suave em torno da base.
 * 3. Contato firme diretamente nos pés + reflexo sutil de luz ambiente (bounce light).
 */
export function drawUnitDepthShadow(
  ctx: CanvasRenderingContext2D,
  mapId: string,
  ux: number,
  feetAnchorY: number,
  shadowRx: number,
  shadowRy: number,
  isExploration: boolean
) {
  const profile = getLightingProfile(mapId);
  const scaleFactor = isExploration ? 0.9 : 1.0;

  // 1. Sombra projetada direcional (inclina para longe da luz principal)
  ctx.save();
  ctx.translate(ux + profile.shadowOffsetX, feetAnchorY + profile.shadowOffsetY);
  ctx.scale(shadowRx * 1.08, shadowRy * 0.95);
  const castGrad = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1);
  castGrad.addColorStop(
    0,
    `rgba(${profile.aoColor}, ${(profile.castShadowAlpha * scaleFactor).toFixed(3)})`
  );
  castGrad.addColorStop(1, `rgba(${profile.aoColor}, 0)`);
  ctx.fillStyle = castGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Oclusão ambiente ampla (ancora o sprite no plano do piso 2.5D)
  ctx.save();
  ctx.translate(ux, feetAnchorY + 0.5);
  ctx.scale(shadowRx * 1.15, shadowRy * 1.18);
  const aoGrad = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
  aoGrad.addColorStop(
    0,
    `rgba(${profile.aoColor}, ${(profile.aoAlpha * 0.62 * scaleFactor).toFixed(3)})`
  );
  aoGrad.addColorStop(1, `rgba(${profile.aoColor}, 0)`);
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Contato firme diretamente sob os pés
  ctx.save();
  ctx.translate(ux, feetAnchorY);
  ctx.scale(shadowRx * 0.64, shadowRy * 0.58);
  const contactGrad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
  contactGrad.addColorStop(
    0,
    `rgba(0, 0, 0, ${(profile.aoAlpha * scaleFactor).toFixed(3)})`
  );
  contactGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = contactGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Reflexo de luz ambiente sutil no piso ao redor dos personagens próximos de fontes mágicas
  let bounceAlpha = 0;
  let br = profile.keyBounceColor[0];
  let bg = profile.keyBounceColor[1];
  let bb = profile.keyBounceColor[2];

  if (mapId === 'castelo_beryl') {
    const dSeal = Math.hypot(ux - 639, feetAnchorY - 422);
    if (dSeal < 165) {
      bounceAlpha = (1 - dSeal / 165) * 0.22;
      br = 251;
      bg = 113;
      bb = 133;
    } else if (feetAnchorY < 260) {
      bounceAlpha = 0.14;
    }
  } else if (mapId === 'salao_dourado') {
    const dStar = Math.hypot(ux - 639, feetAnchorY - 444);
    if (dStar < 175) {
      bounceAlpha = (1 - dStar / 175) * 0.2;
    }
  } else if (mapId === 'terreo_tsukino') {
    const dTv = Math.hypot(ux - 1018, feetAnchorY - 366);
    const dWin = Math.hypot(ux - 856, feetAnchorY - 228);
    if (dTv < 130) {
      bounceAlpha = (1 - dTv / 130) * 0.2;
      br = 125;
      bg = 211;
      bb = 252;
    } else if (dWin < 130) {
      bounceAlpha = (1 - dWin / 130) * 0.14;
    }
  } else if (mapId === 'quarto_bunny') {
    const inBackSun = Math.abs(ux - 428) < 105 && feetAnchorY > 150 && feetAnchorY < 430;
    const inSideSun = ux < 310 && feetAnchorY > 240 && feetAnchorY < 440;
    if (inBackSun || inSideSun) {
      bounceAlpha = 0.15;
    }
  }

  if (bounceAlpha > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(ux, feetAnchorY + 1);
    ctx.scale(shadowRx * 1.4, shadowRy * 1.45);
    const bounceGrad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    bounceGrad.addColorStop(0, `rgba(${br}, ${bg}, ${bb}, ${bounceAlpha.toFixed(3)})`);
    bounceGrad.addColorStop(1, `rgba(${br}, ${bg}, ${bb}, 0)`);
    ctx.fillStyle = bounceGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Realce aditivo de magia (bloom colorido suave atrás do sprite original do feitiço),
 * mantendo 100% do desenho original do efeito preservado por cima.
 */
export function drawMagicBloomHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colorHex: string,
  glowHex: string,
  alpha = 0.45
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const grad = ctx.createRadialGradient(x, y, radius * 0.06, x, y, radius);
  grad.addColorStop(0, glowHex);
  grad.addColorStop(0.45, colorHex);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Camada final cinematográfica em espaço de tela (pré-renderizada por cenário).
 */
export function renderCinematicScreenOverlay(
  ctx: CanvasRenderingContext2D,
  mapId: string,
  worldWidth: number,
  worldHeight: number
) {
  const overlay = getAtmosphericOverlayCanvas(mapId, worldWidth, worldHeight);
  ctx.drawImage(overlay, 0, 0, worldWidth, worldHeight);
}
