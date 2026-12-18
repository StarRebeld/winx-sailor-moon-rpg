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
  { x: 522, y: 112, kind: 'purple', scale: 1.02, phase: 0.6 },
  { x: 759, y: 114, kind: 'purple', scale: 1.02, phase: 2.3 },
  { x: 546, y: 612, kind: 'purple', scale: 0.92, phase: 4.1 },
  { x: 733, y: 612, kind: 'purple', scale: 0.92, phase: 5.6 },
];

const BERYL_CRYSTALS: CrystalClusterSpec[] = [
  {
    x: 141,
    y: 136,
    rx: 46,
    ry: 42,
    color: 'rgba(168, 85, 247, 0.34)',
    sparkleOffsets: [
      { dx: -16, dy: -12, phase: 0.1, speed: 2.3 },
      { dx: 12, dy: 8, phase: 2.4, speed: 2.7 },
    ],
  },
  {
    x: 141,
    y: 238,
    rx: 56,
    ry: 52,
    color: 'rgba(192, 132, 252, 0.36)',
    sparkleOffsets: [
      { dx: -18, dy: -16, phase: 1.2, speed: 2.1 },
      { dx: 6, dy: -24, phase: 3.7, speed: 2.9 },
      { dx: 20, dy: 6, phase: 5.1, speed: 2.4 },
    ],
  },
  {
    x: 1134,
    y: 138,
    rx: 46,
    ry: 42,
    color: 'rgba(217, 70, 239, 0.34)',
    sparkleOffsets: [
      { dx: -10, dy: -10, phase: 0.9, speed: 2.5 },
      { dx: 14, dy: 10, phase: 3.4, speed: 2.2 },
    ],
  },
  {
    x: 1133,
    y: 235,
    rx: 56,
    ry: 52,
    color: 'rgba(232, 121, 249, 0.36)',
    sparkleOffsets: [
      { dx: -16, dy: -8, phase: 2.0, speed: 2.6 },
      { dx: 4, dy: -26, phase: 4.5, speed: 2.2 },
      { dx: 18, dy: 8, phase: 0.6, speed: 2.8 },
    ],
  },
  {
    x: 590,
    y: 184,
    rx: 42,
    ry: 42,
    color: 'rgba(192, 132, 252, 0.32)',
    sparkleOffsets: [
      { dx: -12, dy: -14, phase: 1.5, speed: 2.4 },
      { dx: 10, dy: 6, phase: 4.2, speed: 2.8 },
    ],
  },
  {
    x: 691,
    y: 186,
    rx: 42,
    ry: 42,
    color: 'rgba(232, 121, 249, 0.32)',
    sparkleOffsets: [
      { dx: -10, dy: 4, phase: 2.8, speed: 2.5 },
      { dx: 12, dy: -14, phase: 5.4, speed: 2.2 },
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

const BERYL_SPARKS: AmbientMoteSeed[] = Array.from({ length: 22 }, (_, i) => {
  const anchorX =
    i % 4 === 0
      ? 145 + (i * 19) % 90
      : i % 4 === 1
      ? 1040 + (i * 23) % 95
      : i % 4 === 2
      ? 515 + (i * 31) % 250
      : 470 + (i * 43) % 340;
  const minY = i < 6 ? 120 : 210 + ((i * 37) % 180);
  const spanY = 230;
  return {
    baseX: anchorX,
    minY,
    spanY,
    speed: 16 + (i % 5) * 4.5,
    phase: i * 1.61,
    size: i % 3 === 0 ? 3 : 2,
    isStar: i % 6 === 0,
    driftAmp: 7 + (i % 3) * 3,
    color: i % 3 === 0 ? '#F0ABFC' : i % 3 === 1 ? '#C084FC' : '#A855F7',
  };
});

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
    // 1. Círculo mágico vermelho no centro do chão (640, 434) pulsando lentamente ("respirando")
    const breath = 0.5 + 0.5 * Math.sin(tSec * 1.65);
    const cx = 640;
    const cy = 434;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(116 + breath * 10, 96 + breath * 8);
    const sealGrad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    sealGrad.addColorStop(0, `rgba(244, 63, 94, ${0.22 + breath * 0.2})`);
    sealGrad.addColorStop(0.55, `rgba(220, 38, 38, ${0.18 + breath * 0.18})`);
    sealGrad.addColorStop(0.85, `rgba(185, 28, 28, ${0.12 + breath * 0.12})`);
    sealGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = `rgba(248, 113, 113, ${0.26 + breath * 0.34})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 102, 84, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(251, 113, 133, ${0.2 + breath * 0.3})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 56, 46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. Aura de luz violeta pulsante + estrelinhas pixeladas de 4 pontas sobre os cristais
    for (const cluster of BERYL_CRYSTALS) {
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.0 + cluster.x * 0.02);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(cluster.x, cluster.y);
      ctx.scale(cluster.rx + pulse * 10, cluster.ry + pulse * 10);
      const cGrad = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
      cGrad.addColorStop(0, cluster.color);
      cGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.globalAlpha = 0.55 + pulse * 0.45;
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const s of cluster.sparkleOffsets) {
        const wave = Math.sin(tSec * s.speed + s.phase);
        if (wave > 0.3) {
          const strength = (wave - 0.3) / 0.7;
          drawPixelStar4(
            ctx,
            cluster.x + s.dx,
            cluster.y + s.dy,
            2.2 + strength * 2.8,
            '#F5D0FE',
            strength * 0.95
          );
        }
      }
    }

    // 3. Chamas tremeluzentes violetas nas 4 tochas/braseiros de pedra
    for (const torch of BERYL_TORCHES) {
      drawPixelFlame(ctx, torch, tSec);
    }
  }
}

/**
 * Camada superior de partículas flutuantes no ar (poeira estelar dourada e faíscas roxas).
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
  }
}
