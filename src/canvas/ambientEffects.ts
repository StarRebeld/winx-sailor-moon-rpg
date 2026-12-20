/**
 * Efeitos ambientais contínuos em Canvas 2D para os 2 cenários do Prólogo:
 * - Salão Dourado da Galática (chamas nos braseiros, poeira estelar dourada e pulso do medalhão)
 * - Castelo Sombrio da Rainha Beryl (cristais pulsando, tochas violetas, selo vermelho e faíscas roxas)
 */

interface BrazierSpec {
  x: number;
  y: number;
  kind: 'purple' | 'red';
  scale: number;
  phase: number;
}

interface CrystalClusterSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  sparkleOffsets: Array<{ dx: number; dy: number; phase: number; speed: number }>;
}

interface AmbientMoteSeed {
  baseX: number;
  minY: number;
  spanY: number;
  speed: number;
  phase: number;
  size: number;
  isStar: boolean;
  driftAmp: number;
  color: string;
}

const SALAO_BRAZIERS: BrazierSpec[] = [
  { x: 224, y: 422, kind: 'red', scale: 1.0, phase: 0.2 },
  { x: 337, y: 425, kind: 'purple', scale: 1.04, phase: 1.7 },
  { x: 496, y: 581, kind: 'purple', scale: 0.94, phase: 3.1 },
  { x: 785, y: 577, kind: 'red', scale: 0.94, phase: 4.4 },
  { x: 944, y: 424, kind: 'purple', scale: 1.04, phase: 2.5 },
  { x: 1055, y: 421, kind: 'red', scale: 1.0, phase: 5.3 },
];

const BERYL_TORCHES: BrazierSpec[] = [
  { x: 360, y: 184, kind: 'purple', scale: 1.04, phase: 0.5 },
  { x: 919, y: 182, kind: 'purple', scale: 1.04, phase: 2.2 },
  { x: 328, y: 543, kind: 'purple', scale: 1.12, phase: 3.9 },
  { x: 951, y: 542, kind: 'purple', scale: 1.12, phase: 5.3 },
];

const BERYL_CRYSTALS: CrystalClusterSpec[] = [
  {
    x: 559,
    y: 90,
    rx: 48,
    ry: 54,
    color: 'rgba(192, 132, 252, 0.36)',
    sparkleOffsets: [
      { dx: -18, dy: -22, phase: 0.4, speed: 2.5 },
      { dx: 12, dy: -8, phase: 2.9, speed: 2.8 },
      { dx: -8, dy: 24, phase: 4.8, speed: 2.2 },
    ],
  },
  {
    x: 714,
    y: 91,
    rx: 48,
    ry: 54,
    color: 'rgba(232, 121, 249, 0.36)',
    sparkleOffsets: [
      { dx: -12, dy: -16, phase: 1.7, speed: 2.4 },
      { dx: 18, dy: -24, phase: 4.1, speed: 2.9 },
      { dx: 6, dy: 20, phase: 5.5, speed: 2.3 },
    ],
  },
  {
    x: 161,
    y: 249,
    rx: 68,
    ry: 60,
    color: 'rgba(168, 85, 247, 0.36)',
    sparkleOffsets: [
      { dx: -26, dy: -22, phase: 0.1, speed: 2.2 },
      { dx: 8, dy: -32, phase: 2.4, speed: 2.7 },
      { dx: 34, dy: -10, phase: 4.3, speed: 2.5 },
      { dx: -10, dy: 22, phase: 1.3, speed: 2.1 },
    ],
  },
  {
    x: 1116,
    y: 246,
    rx: 68,
    ry: 60,
    color: 'rgba(217, 70, 239, 0.36)',
    sparkleOffsets: [
      { dx: -34, dy: -12, phase: 0.9, speed: 2.6 },
      { dx: -4, dy: -34, phase: 3.1, speed: 2.2 },
      { dx: 24, dy: -18, phase: 5.2, speed: 2.8 },
      { dx: 10, dy: 22, phase: 2.0, speed: 2.3 },
    ],
  },
  {
    x: 156,
    y: 470,
    rx: 60,
    ry: 70,
    color: 'rgba(192, 132, 252, 0.35)',
    sparkleOffsets: [
      { dx: -22, dy: -26, phase: 1.2, speed: 2.3 },
      { dx: 10, dy: -38, phase: 3.6, speed: 2.9 },
      { dx: 22, dy: 8, phase: 5.1, speed: 2.4 },
      { dx: -14, dy: 28, phase: 0.7, speed: 2.1 },
    ],
  },
  {
    x: 205,
    y: 541,
    rx: 26,
    ry: 24,
    color: 'rgba(217, 70, 239, 0.3)',
    sparkleOffsets: [
      { dx: 0, dy: -6, phase: 2.6, speed: 2.7 },
    ],
  },
  {
    x: 1129,
    y: 446,
    rx: 60,
    ry: 70,
    color: 'rgba(232, 121, 249, 0.35)',
    sparkleOffsets: [
      { dx: -18, dy: -22, phase: 2.0, speed: 2.5 },
      { dx: 8, dy: -36, phase: 4.5, speed: 2.2 },
      { dx: 20, dy: 12, phase: 0.6, speed: 2.8 },
      { dx: -10, dy: 26, phase: 3.3, speed: 2.4 },
    ],
  },
  {
    x: 1074,
    y: 541,
    rx: 26,
    ry: 24,
    color: 'rgba(192, 132, 252, 0.3)',
    sparkleOffsets: [
      { dx: 0, dy: -6, phase: 4.9, speed: 2.6 },
    ],
  },
];

// Sementes determinísticas pré-alocadas (zero GC por frame)
const SALAO_WINDOW_SPARKLES: Array<{
  x: number;
  y: number;
  phase: number;
  speed: number;
  color: string;
}> = [
  { x: 495, y: 42, phase: 0.2, speed: 2.1, color: '#FEF08A' },
  { x: 548, y: 88, phase: 1.4, speed: 2.6, color: '#FFFFFF' },
  { x: 728, y: 54, phase: 2.7, speed: 2.3, color: '#FDE047' },
  { x: 785, y: 104, phase: 3.9, speed: 2.8, color: '#BAE6FD' },
  { x: 572, y: 126, phase: 5.0, speed: 2.2, color: '#FEF08A' },
  { x: 706, y: 132, phase: 0.9, speed: 2.5, color: '#FFFFFF' },
  { x: 254, y: 92, phase: 1.8, speed: 2.4, color: '#FEF08A' },
  { x: 1024, y: 92, phase: 3.3, speed: 2.4, color: '#FEF08A' },
  { x: 325, y: 655, phase: 2.1, speed: 2.0, color: '#FDE68A' },
  { x: 955, y: 655, phase: 4.4, speed: 2.0, color: '#FDE68A' },
];

const SALAO_DUST_MOTES: AmbientMoteSeed[] = Array.from({ length: 24 }, (_, i) => {
  const isWindow = i < 8;
  const xPool = isWindow
    ? 475 + ((i * 47) % 330)
    : 300 + ((i * 73) % 680);
  const minY = isWindow ? 18 : 220 + ((i * 29) % 140);
  const spanY = isWindow ? 135 : 310;
  return {
    baseX: xPool,
    minY,
    spanY,
    speed: 14 + (i % 5) * 4,
    phase: i * 1.37,
    size: i % 4 === 0 ? 3 : 2,
    isStar: i % 5 === 0,
    driftAmp: 6 + (i % 4) * 3,
    color: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#FEF08A' : '#FACC15',
  };
});

const BERYL_SPARKS: AmbientMoteSeed[] = Array.from({ length: 28 }, (_, i) => {
  const bucket = i % 5;
  const anchorX =
    bucket === 0
      ? 135 + ((i * 23) % 105)
      : bucket === 1
      ? 1045 + ((i * 29) % 105)
      : bucket === 2
      ? 315 + ((i * 37) % 65)
      : bucket === 3
      ? 905 + ((i * 41) % 65)
      : 510 + ((i * 47) % 260);
  const minY = bucket === 4 ? 75 : 155 + ((i * 31) % 150);
  const spanY = bucket === 4 ? 290 : 250;
  return {
    baseX: anchorX,
    minY,
    spanY,
    speed: 14 + (i % 5) * 4.5,
    phase: i * 1.61,
    size: i % 3 === 0 ? 3 : 2,
    isStar: i % 5 === 0,
    driftAmp: 7 + (i % 3) * 3,
    color: i % 3 === 0 ? '#F0ABFC' : i % 3 === 1 ? '#C084FC' : '#A855F7',
  };
});

// Poeira dourada lenta nos feixes de sol do novo Quarto 2.5D da Bunny (Cena 1A)
const QUARTO_SUN_DUST: AmbientMoteSeed[] = Array.from({ length: 20 }, (_, i) => {
  const leftWin = i < 9;
  return {
    baseX: leftWin ? 132 + ((i * 21) % 130) : 345 + ((i * 29) % 175),
    minY: leftWin ? 175 + ((i * 17) % 85) : 95 + ((i * 19) % 80),
    spanY: leftWin ? 210 : 275,
    speed: 7 + (i % 4) * 2.5,
    phase: i * 1.73,
    size: i % 3 === 0 ? 3 : 2,
    isStar: i % 6 === 0,
    driftAmp: 8 + (i % 3) * 4,
    color: i % 2 === 0 ? '#FEF08A' : '#FFFBEB',
  };
});

// Poeira dourada atravessando os feixes solares inclinados das janelas da Sala 3A
const CLASSROOM_SUN_MOTES: AmbientMoteSeed[] = Array.from({ length: 24 }, (_, i) => {
  const beam = i % 3;
  return {
    baseX: beam === 0 ? 110 + ((i * 31) % 210) : beam === 1 ? 290 + ((i * 43) % 260) : 480 + ((i * 37) % 260),
    minY: beam === 0 ? 120 + ((i * 19) % 140) : beam === 1 ? 180 + ((i * 23) % 150) : 250 + ((i * 29) % 140),
    spanY: 220,
    speed: 6 + (i % 4) * 2.2,
    phase: i * 1.49,
    size: i % 3 === 0 ? 3.2 : 2.1,
    isStar: i % 5 === 0,
    driftAmp: 9 + (i % 3) * 4,
    color: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#FEF08A' : '#FDE68A',
  };
});

// Pétalas suaves de cerejeira visíveis pelas janelas à esquerda da Sala 3A
const CLASSROOM_WINDOW_PETALS = Array.from({ length: 14 }, (_, i) => ({
  startX: (i * 53) % 440,
  startY: (i * 37) % 290,
  speedX: 22 + (i % 4) * 7,
  speedY: 16 + (i % 3) * 6,
  swayFreq: 1.4 + (i % 4) * 0.35,
  swayAmp: 8 + (i % 3) * 4,
  spinSpeed: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.5),
  phase: i * 1.13,
  size: 4.5 + (i % 3) * 1.4,
  color: i % 3 === 0 ? '#FCE7F3' : i % 3 === 1 ? '#FBCFE8' : '#F9A8D4',
}));

// Partículas cristalinas e digitais flutuando sobre a Plataforma Tecnológica de Zênite (Cena 4A)
const ZENITH_ENERGY_MOTES: AmbientMoteSeed[] = Array.from({ length: 28 }, (_, i) => ({
  baseX: 90 + ((i * 67) % 1100),
  minY: 95 + ((i * 31) % 320),
  spanY: 260,
  speed: 10 + (i % 5) * 3.5,
  phase: i * 1.43,
  size: i % 3 === 0 ? 3.2 : 2.1,
  isStar: i % 4 === 0,
  driftAmp: 10 + (i % 3) * 4,
  color: i % 3 === 0 ? '#67E8F9' : i % 3 === 1 ? '#4ADE80' : '#C4B5FD',
}));

// Vapor pixelado saindo das duas panelas no fogão isométrico da cozinha (Cena 1B)
const KITCHEN_STEAM_SEEDS = Array.from({ length: 12 }, (_, i) => ({
  baseX: i % 2 === 0 ? 496 : 526,
  baseY: i % 2 === 0 ? 266 : 250,
  phase: i * 0.62,
  speed: 18 + (i % 3) * 5,
  spanY: 46,
  driftAmp: 3.5 + (i % 3) * 1.8,
  size: i % 3 === 0 ? 5 : 4,
}));

// Pétalas de cerejeira (sakura) flutuando ao vento na Rua de Tóquio (Cena 2A)
const TOKYO_SAKURA_PETALS = Array.from({ length: 34 }, (_, i) => ({
  startX: (i * 97) % 1360,
  startY: (i * 53) % 760,
  speedX: 28 + (i % 5) * 9,
  speedY: 22 + (i % 4) * 7,
  swayAmp: 12 + (i % 5) * 4,
  swayFreq: 1.1 + (i % 4) * 0.35,
  spinSpeed: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.5),
  size: 4 + (i % 3) * 1.8,
  phase: i * 1.43,
  color: i % 3 === 0 ? '#FBCFE8' : i % 3 === 1 ? '#F9A8D4' : '#FCE7F3',
}));

// Reflexos cintilantes suaves na água do canal (esquerda e direita da ponte em arco)
const TOKYO_WATER_SHIMMERS = [
  { x: 145, y: 505, w: 34, phase: 0.2 },
  { x: 215, y: 482, w: 42, phase: 1.1 },
  { x: 278, y: 466, w: 28, phase: 2.0 },
  { x: 235, y: 518, w: 36, phase: 2.8 },
  { x: 175, y: 540, w: 26, phase: 3.7 },
  { x: 305, y: 488, w: 30, phase: 4.5 },
  { x: 565, y: 382, w: 28, phase: 1.5 },
  { x: 618, y: 366, w: 22, phase: 3.2 },
];

function drawPixelStar4(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.04) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const arm = Math.max(2, Math.round(radius));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(px - arm, py - 1, arm * 2 + 1, 2);
  ctx.fillRect(px - 1, py - arm, 2, arm * 2 + 1);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px - 1, py - 1, 2, 2);
  ctx.restore();
}

function drawPixelFlame(
  ctx: CanvasRenderingContext2D,
  b: BrazierSpec,
  tSec: number
) {
  const t = tSec * 11 + b.phase;
  const step = Math.floor(t);
  const flickerA = Math.sin(t * 1.35) * 0.5 + 0.5;
  const flickerB = Math.cos(t * 2.1 + b.phase) * 0.5 + 0.5;
  const sway = Math.round(Math.sin(t * 1.7) * 2.2);
  const s = b.scale;

  const isPurple = b.kind === 'purple';
  const glowInner = isPurple
    ? `rgba(217, 70, 239, ${0.34 + flickerA * 0.2})`
    : `rgba(251, 146, 60, ${0.34 + flickerA * 0.2})`;
  const glowOuter = isPurple
    ? 'rgba(147, 51, 234, 0)'
    : 'rgba(239, 68, 68, 0)';

  const outerColor = isPurple
    ? step % 2 === 0
      ? '#9333EA'
      : '#A855F7'
    : step % 2 === 0
    ? '#DC2626'
    : '#EA580C';
  const midColor = isPurple
    ? step % 2 === 0
      ? '#E879F9'
      : '#D946EF'
    : step % 2 === 0
    ? '#F97316'
    : '#FACC15';
  const coreColor = isPurple ? '#FDF4FF' : '#FEF9C3';

  // Halo de luz pulsante suave com globalCompositeOperation: 'lighter'
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowR = (30 + flickerA * 9) * s;
  const grad = ctx.createRadialGradient(b.x, b.y - 4, 2, b.x, b.y - 4, glowR);
  grad.addColorStop(0, glowInner);
  grad.addColorStop(1, glowOuter);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(b.x, b.y - 4, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Chamas pixeladas tremeluzentes em camadas (base, língua média, ponta dançante, núcleo claro)
  const wOuter = Math.round((12 + flickerB * 4) * s);
  const hOuter = Math.round((16 + flickerA * 7) * s);
  const wMid = Math.round((8 + flickerA * 3) * s);
  const hMid = Math.round((11 + flickerB * 5) * s);
  const x0 = Math.round(b.x);
  const y0 = Math.round(b.y + 5 * s);

  ctx.fillStyle = outerColor;
  ctx.fillRect(x0 - Math.floor(wOuter / 2), y0 - hOuter, wOuter, hOuter);
  ctx.fillRect(x0 + sway - 3, y0 - hOuter - Math.round((4 + flickerB * 4) * s), 6, 5);

  ctx.fillStyle = midColor;
  ctx.fillRect(x0 - Math.floor(wMid / 2) + Math.round(sway * 0.5), y0 - hMid, wMid, hMid);
  ctx.fillRect(x0 + sway - 2, y0 - hMid - Math.round((3 + flickerA * 3) * s), 4, 4);

  ctx.fillStyle = coreColor;
  ctx.fillRect(x0 - 2, y0 - Math.round(6 * s), 5, Math.round(5 * s));
  ctx.restore();
}

function drawMotes(
  ctx: CanvasRenderingContext2D,
  seeds: AmbientMoteSeed[],
  tSec: number,
  useLighter: boolean
) {
  ctx.save();
  if (useLighter) {
    ctx.globalCompositeOperation = 'lighter';
  }
  for (const m of seeds) {
    const progress = ((tSec * m.speed + m.phase * 25) % m.spanY) / m.spanY;
    const y = m.minY + (1 - progress) * m.spanY;
    const x = m.baseX + Math.sin(tSec * 1.4 + m.phase) * m.driftAmp;
    const edgeFade = Math.sin(progress * Math.PI);
    const twinkle = 0.55 + 0.45 * Math.sin(tSec * 3.8 + m.phase * 2.1);
    const alpha = Math.max(0, Math.min(0.92, edgeFade * twinkle));
    if (alpha < 0.05) continue;

    if (m.isStar) {
      drawPixelStar4(ctx, x, y, m.size + 1, m.color, alpha);
    } else {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.color;
      ctx.fillRect(Math.round(x), Math.round(y), m.size, m.size);
    }
  }
  ctx.restore();
}

/**
 * Camada inferior de efeitos ambientais (medalhão/selo no piso, chamas dos braseiros e brilhos nos cristais/janelas).
 */
export function renderAmbientSceneUnderlay(
  ctx: CanvasRenderingContext2D,
  mapId: string,
  nowMs: number,
  hasOfficialBg: boolean
) {
  const tSec = nowMs / 1000;

  if (mapId === 'salao_dourado') {
    // 1. Pulso suave de luz dourada no centro da estrela do piso (639, 444)
    const starPulse = 0.5 + 0.5 * Math.sin(tSec * 2.1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(639, 444);
    ctx.scale(96 + starPulse * 14, 82 + starPulse * 12);
    const starGrad = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    starGrad.addColorStop(0, `rgba(254, 240, 138, ${0.26 + starPulse * 0.16})`);
    starGrad.addColorStop(0.55, `rgba(245, 158, 11, ${0.12 + starPulse * 0.08})`);
    starGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Chamas pixeladas animadas com halo 'lighter' nos braseiros do salão
    for (const brazier of SALAO_BRAZIERS) {
      drawPixelFlame(ctx, brazier, tSec);
    }

    // 3. Estrelinhas cintilantes nas janelas estelares e nebulosa ao fundo
    for (const sp of SALAO_WINDOW_SPARKLES) {
      const tw = Math.max(0, Math.sin(tSec * sp.speed + sp.phase));
      if (tw > 0.25) {
        drawPixelStar4(ctx, sp.x, sp.y, 2 + tw * 2.5, sp.color, tw * 0.9);
      }
    }
    return;
  }

  if (mapId === 'castelo_beryl' && hasOfficialBg) {
    // 1. Círculo mágico vermelho no centro do chão (639, 422) pulsando lentamente ("respirando")
    const breath = 0.5 + 0.5 * Math.sin(tSec * 1.55);
    const cx = 639;
    const cy = 422;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(128 + breath * 12, 108 + breath * 10);
    const sealGrad = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    sealGrad.addColorStop(0, `rgba(251, 113, 133, ${0.24 + breath * 0.24})`);
    sealGrad.addColorStop(0.5, `rgba(220, 38, 38, ${0.2 + breath * 0.2})`);
    sealGrad.addColorStop(0.84, `rgba(185, 28, 28, ${0.12 + breath * 0.14})`);
    sealGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = `rgba(248, 113, 113, ${0.26 + breath * 0.36})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 111, 92, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(251, 113, 133, ${0.22 + breath * 0.32})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. Aura de luz violeta pulsante + estrelinhas pixeladas de 4 pontas sobre os cristais
    for (const cluster of BERYL_CRYSTALS) {
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.0 + cluster.x * 0.02);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(cluster.x, cluster.y);
      ctx.scale(cluster.rx + pulse * 12, cluster.ry + pulse * 12);
      const cGrad = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
      cGrad.addColorStop(0, cluster.color);
      cGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.globalAlpha = 0.6 + pulse * 0.4;
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const s of cluster.sparkleOffsets) {
        const wave = Math.sin(tSec * s.speed + s.phase);
        if (wave > 0.1) {
          const strength = (wave - 0.1) / 0.9;
          drawPixelStar4(
            ctx,
            cluster.x + s.dx,
            cluster.y + s.dy,
            2.5 + strength * 3.5,
            '#F5D0FE',
            strength * 0.98
          );
        }
      }
    }

    // 3. Chamas tremeluzentes violetas nas 4 tochas/braseiros de pedra
    for (const torch of BERYL_TORCHES) {
      drawPixelFlame(ctx, torch, tSec);
    }
    return;
  }

  if (mapId === 'quarto_bunny' && hasOfficialBg) {
    // Feixes suaves de luz solar alinhados às duas janelas da nova arte 2.5D (esquerda inclinada + fundo)
    const breath = 0.84 + 0.16 * Math.sin(tSec * 0.9);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Janela do fundo (x=342..514, y=80..226)
    const backGrad = ctx.createLinearGradient(342, 82, 535, 420);
    backGrad.addColorStop(0, `rgba(254, 249, 195, ${0.18 * breath})`);
    backGrad.addColorStop(0.55, `rgba(253, 224, 71, ${0.09 * breath})`);
    backGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.moveTo(342, 82);
    ctx.lineTo(514, 82);
    ctx.lineTo(568, 420);
    ctx.lineTo(352, 420);
    ctx.closePath();
    ctx.fill();

    // Janela lateral esquerda inclinada (caindo sobre a cama)
    const sideGrad = ctx.createLinearGradient(96, 195, 315, 410);
    sideGrad.addColorStop(0, `rgba(254, 249, 195, ${0.16 * breath})`);
    sideGrad.addColorStop(0.6, `rgba(253, 224, 71, ${0.07 * breath})`);
    sideGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.moveTo(96, 178);
    ctx.lineTo(156, 212);
    ctx.lineTo(332, 396);
    ctx.lineTo(164, 430);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    return;
  }

  if (mapId === 'terreo_tsukino' && hasOfficialBg) {
    // 1. Luz solar suave entrando pela janela da cozinha e pela porta de vidro do tatame
    const sunBreath = 0.86 + 0.14 * Math.sin(tSec * 0.85);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const kitchenGrad = ctx.createLinearGradient(806, 198, 926, 360);
    kitchenGrad.addColorStop(0, `rgba(254, 249, 195, ${0.18 * sunBreath})`);
    kitchenGrad.addColorStop(0.55, `rgba(253, 230, 138, ${0.08 * sunBreath})`);
    kitchenGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = kitchenGrad;
    ctx.beginPath();
    ctx.moveTo(806, 198);
    ctx.lineTo(906, 256);
    ctx.lineTo(834, 372);
    ctx.lineTo(726, 310);
    ctx.closePath();
    ctx.fill();

    const gardenGrad = ctx.createLinearGradient(1080, 428, 960, 560);
    gardenGrad.addColorStop(0, `rgba(254, 249, 195, ${0.14 * sunBreath})`);
    gardenGrad.addColorStop(0.55, `rgba(253, 230, 138, ${0.06 * sunBreath})`);
    gardenGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = gardenGrad;
    ctx.beginPath();
    ctx.moveTo(1080, 428);
    ctx.lineTo(1192, 486);
    ctx.lineTo(1062, 608);
    ctx.lineTo(940, 540);
    ctx.closePath();
    ctx.fill();

    // 2. Leve brilho azulado animado na tela da TV CRT da sala de tatame (1018, 366)
    const tvFlicker = 0.5 + 0.5 * Math.sin(tSec * 7.5) * Math.cos(tSec * 3.1);
    const tvGrad = ctx.createRadialGradient(1018, 366, 3, 1018, 372, 44 + tvFlicker * 8);
    tvGrad.addColorStop(0, `rgba(125, 211, 252, ${0.32 + tvFlicker * 0.14})`);
    tvGrad.addColorStop(0.5, `rgba(56, 189, 248, ${0.14 + tvFlicker * 0.08})`);
    tvGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = tvGrad;
    ctx.beginPath();
    ctx.arc(1018, 368, 52, 0, Math.PI * 2);
    ctx.fill();

    // Reflexo sutil na tela escura da TV (linhas de transmissão pixeladas)
    ctx.globalAlpha = 0.22 + tvFlicker * 0.14;
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(1002, 353, 30, 2);
    const scanY = 355 + Math.floor((tSec * 18) % 20);
    ctx.fillRect(1001, scanY, 32, 2);
    ctx.restore();
    return;
  }

  if (mapId === 'rua_toquio' && hasOfficialBg) {
    // 1. Brilho suave da luz solar sobre o canal + ondulações cintilantes na água
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of TOKYO_WATER_SHIMMERS) {
      const wave = 0.5 + 0.5 * Math.sin(tSec * 2.4 + s.phase);
      const driftX = Math.sin(tSec * 0.9 + s.phase) * 6;
      const sx = s.x + driftX;
      const sy = s.y;
      const halfW = s.w * (0.45 + wave * 0.3);
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, halfW);
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.18 + wave * 0.24).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(186, 230, 253, ${(0.10 + wave * 0.14).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, halfW, 3.2 + wave * 1.4, -0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reflexo róseo suave das cerejeiras na superfície do canal
    const blossomPulse = 0.5 + 0.5 * Math.sin(tSec * 1.1);
    const pinkRef = ctx.createRadialGradient(232, 512, 8, 232, 512, 74);
    pinkRef.addColorStop(0, `rgba(251, 207, 232, ${(0.08 + blossomPulse * 0.06).toFixed(3)})`);
    pinkRef.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = pinkRef;
    ctx.beginPath();
    ctx.ellipse(232, 512, 74, 24, -0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Camada superior de partículas flutuantes no ar (poeira estelar dourada, faíscas roxas, poeira solar e vapor da cozinha).
 */
export function renderAmbientFloatingParticles(
  ctx: CanvasRenderingContext2D,
  mapId: string,
  nowMs: number,
  hasOfficialBg: boolean
) {
  const tSec = nowMs / 1000;

  if (mapId === 'salao_dourado') {
    drawMotes(ctx, SALAO_DUST_MOTES, tSec, true);
    return;
  }

  if (mapId === 'castelo_beryl' && hasOfficialBg) {
    drawMotes(ctx, BERYL_SPARKS, tSec, true);
    return;
  }

  if (mapId === 'quarto_bunny' && hasOfficialBg) {
    drawMotes(ctx, QUARTO_SUN_DUST, tSec, true);
    return;
  }

  if (mapId === 'terreo_tsukino' && hasOfficialBg) {
    // Vapor / fumaça pixelada subindo das duas panelas do fogão isométrico
    ctx.save();
    for (const s of KITCHEN_STEAM_SEEDS) {
      const progress = ((tSec * s.speed + s.phase * 18) % s.spanY) / s.spanY;
      const y = s.baseY - progress * s.spanY;
      const x = s.baseX + Math.sin(tSec * 2.2 + s.phase) * s.driftAmp;
      const alpha = Math.sin(progress * Math.PI) * 0.54;
      if (alpha < 0.05) continue;
      const sz = Math.round(s.size + progress * 3.5);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = progress < 0.45 ? '#FFFFFF' : '#E2E8F0';
      ctx.fillRect(Math.round(x - sz / 2), Math.round(y - sz / 2), sz, sz);
    }
    ctx.restore();
    return;
  }

  if ((mapId === 'rua_toquio' || mapId === 'rua_toquio_battle') && hasOfficialBg) {
    // Pétalas de cerejeira (sakura) deslizando diagonalmente pelo vento suave
    ctx.save();
    for (const p of TOKYO_SAKURA_PETALS) {
      const px =
        ((p.startX + tSec * p.speedX) % 1360) -
        40 +
        Math.sin(tSec * p.swayFreq + p.phase) * p.swayAmp;
      const py = ((p.startY + tSec * p.speedY) % 760) - 20;
      const rot = tSec * p.spinSpeed + p.phase;
      const flutter = 0.55 + 0.45 * Math.abs(Math.cos(tSec * 2.1 + p.phase));

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.72 * (0.65 + flutter * 0.35);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.52 * flutter, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (mapId === 'sala_aula_juuban' && hasOfficialBg) {
    // 1. Pétalas de cerejeira (sakura) passando pelas janelas abertas ao topo esquerdo
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 505, 345);
    ctx.clip();
    for (const p of CLASSROOM_WINDOW_PETALS) {
      const px =
        ((p.startX + tSec * p.speedX) % 520) -
        20 +
        Math.sin(tSec * p.swayFreq + p.phase) * p.swayAmp;
      const py = ((p.startY + tSec * p.speedY) % 340) - 10;
      const rot = tSec * p.spinSpeed + p.phase;
      const flutter = 0.55 + 0.45 * Math.abs(Math.cos(tSec * 2.0 + p.phase));

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.68 * (0.65 + flutter * 0.35);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.52 * flutter, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 2. Poeira dourada flutuando nos feixes de sol diagonais da sala de aula
    drawMotes(ctx, CLASSROOM_SUN_MOTES, tSec, true);

    // 3. Algumas pétalas soltas atravessando suavemente a entrada de luz perto da janela
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const p = CLASSROOM_WINDOW_PETALS[i];
      const px =
        60 +
        ((p.startX * 0.9 + tSec * (p.speedX * 0.65)) % 410) +
        Math.sin(tSec * p.swayFreq + p.phase) * (p.swayAmp * 0.8);
      const py = 120 + ((p.startY * 1.1 + tSec * (p.speedY * 0.72)) % 390);
      const rot = tSec * (p.spinSpeed * 0.8) + p.phase;
      const flutter = 0.5 + 0.5 * Math.abs(Math.cos(tSec * 1.8 + p.phase));

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.48 * flutter;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.88, p.size * 0.48 * flutter, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (
    (mapId === 'plataforma_zenite' || mapId === 'plataforma_zenite_battle') &&
    hasOfficialBg
  ) {
    // Pulso energético suave no anel central de cristal
    const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ringGrad = ctx.createRadialGradient(640, 455, 18, 640, 455, 185);
    ringGrad.addColorStop(0, `rgba(103, 232, 249, ${(0.08 + pulse * 0.08).toFixed(3)})`);
    ringGrad.addColorStop(0.6, `rgba(74, 222, 128, ${(0.05 + pulse * 0.06).toFixed(3)})`);
    ringGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.ellipse(640, 455, 195, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawMotes(ctx, ZENITH_ENERGY_MOTES, tSec, true);
  }
}
