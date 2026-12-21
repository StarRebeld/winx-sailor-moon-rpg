import {
  CHARACTER_ASSETS,
  PROJECTILE_ASSETS,
  type CharacterAssetSlot,
  type ProjectileAssetSlot,
} from '../config/assetRegistry';

const spriteCache = new Map<string, HTMLCanvasElement>();
const projectileCache = new Map<string, HTMLCanvasElement>();
const externalImageCache = new Map<string, HTMLImageElement | 'error'>();

export function loadExternalImage(url: string): HTMLImageElement | null {
  const cached = externalImageCache.get(url);
  if (cached === 'error') return null;
  if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => {
    externalImageCache.set(url, 'error');
  };
  img.src = url;
  externalImageCache.set(url, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Gera um Sprite Sheet pixel-art limpo (48x48 por quadro, margin=1, spacing=2)
 * garantindo que frames vizinhos NUNCA sangrem ou se repitam no recorte.
 * Linhas:
 * 0: idle (4 frames)
 * 1: walk (4 frames)
 * 2: melee (4 frames)
 * 3: cast (4 frames)
 * 4: damage (2 frames)
 * 5: defeat (2 frames)
 */
export function getCharacterSpriteSheet(templateId: string): HTMLCanvasElement {
  const slot: CharacterAssetSlot =
    CHARACTER_ASSETS[templateId] ?? CHARACTER_ASSETS.galaxia;

  const cached = spriteCache.get(templateId);
  if (cached) return cached;

  const cfg = slot.spriteConfig;
  const cols = 4;
  const rows = 6;
  const width = cfg.margin * 2 + cols * cfg.frameWidth + (cols - 1) * cfg.spacing;
  const height = cfg.margin * 2 + rows * cfg.frameHeight + (rows - 1) * cfg.spacing;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const drawCell = (row: number, col: number, drawFn: (cx: number, cy: number) => void) => {
    const ox = cfg.margin + col * (cfg.frameWidth + cfg.spacing);
    const oy = cfg.margin + row * (cfg.frameHeight + cfg.spacing);
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, cfg.frameWidth, cfg.frameHeight);
    ctx.clip();
    drawFn(ox, oy);
    ctx.restore();
  };

  const p = slot.palette;
  const arch = slot.archetype;

  const drawPixelHero = (
    ox: number,
    oy: number,
    pose: {
      bobY: number;
      stride: number;
      armAngle: number;
      auraAlpha: number;
      squashX?: number;
      squashY?: number;
      kneel?: boolean;
      hurt?: boolean;
      slashArc?: number;
    }
  ) => {
    ctx.save();
    const centerX = ox + 24;
    const baseY = oy + 40 + pose.bobY;

    ctx.translate(centerX, baseY);
    ctx.scale(pose.squashX ?? 1, pose.squashY ?? 1);
    ctx.translate(-centerX, -baseY);

    // Aura mágica atrás do sprite
    if (pose.auraAlpha > 0) {
      ctx.fillStyle = p.aura;
      ctx.globalAlpha = pose.auraAlpha;
      ctx.beginPath();
      ctx.arc(centerX, oy + 24 + pose.bobY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Asas (Winx) ou laço/capa (Sailor Moon / Trix)
    if (arch === 'fairy') {
      ctx.fillStyle = p.aura;
      ctx.globalAlpha = 0.78;
      // Asa esquerda e direita
      ctx.fillRect(centerX - 16, oy + 16 + pose.bobY, 8, 10);
      ctx.fillRect(centerX + 8, oy + 16 + pose.bobY, 8, 10);
      ctx.fillStyle = p.accent;
      ctx.fillRect(centerX - 14, oy + 18 + pose.bobY, 4, 5);
      ctx.fillRect(centerX + 10, oy + 18 + pose.bobY, 4, 5);
      ctx.globalAlpha = 1;
    } else if (arch === 'guardian') {
      // Laço traseiro e fitas
      ctx.fillStyle = p.secondary;
      ctx.fillRect(centerX - 9, oy + 24 + pose.bobY, 18, 6);
    } else if (arch === 'witch' || arch === 'boss') {
      // Capa sombria pontiaguda
      ctx.fillStyle = p.secondary;
      ctx.fillRect(centerX - 11, oy + 18 + pose.bobY, 22, 16);
    }

    // Contorno escuro pixel art para silhueta nítida
    const outline = '#0B0F1E';

    if (pose.kneel) {
      // Pose de derrota ajoelhada
      ctx.fillStyle = outline;
      ctx.fillRect(centerX - 9, oy + 22, 18, 18);
      ctx.fillStyle = p.primary;
      ctx.fillRect(centerX - 7, oy + 26, 14, 12);
      ctx.fillStyle = p.hair;
      ctx.fillRect(centerX - 8, oy + 16, 16, 10);
      ctx.fillStyle = p.skin;
      ctx.fillRect(centerX - 5, oy + 20, 10, 7);
      ctx.restore();
      return;
    }

    // Pernas com passada
    const leftLegY = oy + 33 + pose.bobY + (pose.stride > 0 ? -2 : 0);
    const rightLegY = oy + 33 + pose.bobY + (pose.stride < 0 ? -2 : 0);
    ctx.fillStyle = outline;
    ctx.fillRect(centerX - 6, leftLegY, 5, 8);
    ctx.fillRect(centerX + 1, rightLegY, 5, 8);
    ctx.fillStyle = p.skin;
    ctx.fillRect(centerX - 5, leftLegY, 3, 5);
    ctx.fillRect(centerX + 2, rightLegY, 3, 5);
    // Botas
    ctx.fillStyle = p.secondary;
    ctx.fillRect(centerX - 5, leftLegY + 4, 4, 4);
    ctx.fillRect(centerX + 1, rightLegY + 4, 4, 4);

    // Corpo / traje
    ctx.fillStyle = outline;
    ctx.fillRect(centerX - 8, oy + 20 + pose.bobY, 16, 14);
    ctx.fillStyle = p.primary;
    ctx.fillRect(centerX - 7, oy + 21 + pose.bobY, 14, 12);
    // Detalhe central
    ctx.fillStyle = p.secondary;
    ctx.fillRect(centerX - 4, oy + 22 + pose.bobY, 8, 4);
    ctx.fillStyle = p.accent;
    ctx.fillRect(centerX - 1, oy + 23 + pose.bobY, 2, 2);

    // Braços + cetro/espada
    const armOffset = Math.round(Math.sin(pose.armAngle) * 4);
    ctx.fillStyle = p.skin;
    ctx.fillRect(centerX - 10, oy + 21 + pose.bobY, 3, 7);
    ctx.fillRect(centerX + 7, oy + 21 + pose.bobY - armOffset, 3, 7);

    // Cabeça e cabelo
    ctx.fillStyle = outline;
    ctx.fillRect(centerX - 8, oy + 6 + pose.bobY, 16, 15);
    ctx.fillStyle = p.hair;
    ctx.fillRect(centerX - 7, oy + 7 + pose.bobY, 14, 13);

    if (arch === 'boss') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(centerX - 6, oy + 3 + pose.bobY, 3, 4);
      ctx.fillRect(centerX - 1, oy + 1 + pose.bobY, 3, 6);
      ctx.fillRect(centerX + 4, oy + 3 + pose.bobY, 3, 4);
    }

    // Rosto
    ctx.fillStyle = pose.hurt ? '#FCA5A5' : p.skin;
    ctx.fillRect(centerX - 5, oy + 12 + pose.bobY, 10, 8);
    // Olhos expressivos pixel art
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(centerX - 4, oy + 15 + pose.bobY, 2, 3);
    ctx.fillRect(centerX + 2, oy + 15 + pose.bobY, 2, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(centerX - 4, oy + 15 + pose.bobY, 1, 1);
    ctx.fillRect(centerX + 2, oy + 15 + pose.bobY, 1, 1);

    // Tiara / Coroa dourada
    ctx.fillStyle = p.accent;
    ctx.fillRect(centerX - 4, oy + 10 + pose.bobY, 8, 2);

    // Arco de corte Melee
    if (pose.slashArc && pose.slashArc > 0) {
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(centerX + 6, oy + 22, 14, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    ctx.restore();
  };

  // Row 0: IDLE (4 quadros distintos)
  for (let c = 0; c < 4; c++) {
    const bob = c === 1 ? -1 : c === 2 ? -2 : c === 3 ? -1 : 0;
    drawCell(0, c, (ox, oy) =>
      drawPixelHero(ox, oy, {
        bobY: bob,
        stride: 0,
        armAngle: c * 0.4,
        auraAlpha: 0.14 + c * 0.04,
      })
    );
  }

  // Row 1: WALK (4 quadros de caminhada)
  const strides = [1, 0, -1, 0];
  const walkBobs = [-2, 0, -2, 0];
  for (let c = 0; c < 4; c++) {
    drawCell(1, c, (ox, oy) =>
      drawPixelHero(ox, oy, {
        bobY: walkBobs[c],
        stride: strides[c],
        armAngle: strides[c] * 1.1,
        auraAlpha: 0.16,
      })
    );
  }

  // Row 2: MELEE (4 quadros: preparação, avanço, corte, retorno)
  const meleeConfigs = [
    { bobY: 1, stride: -1, armAngle: -1.2, squashX: 0.92, squashY: 1.06, slashArc: 0 },
    { bobY: -2, stride: 1, armAngle: 1.5, squashX: 1.12, squashY: 0.9, slashArc: 1 },
    { bobY: 0, stride: 1, armAngle: 1.8, squashX: 1.06, squashY: 0.95, slashArc: 1 },
    { bobY: 0, stride: 0, armAngle: 0.4, squashX: 1, squashY: 1, slashArc: 0 },
  ];
  for (let c = 0; c < 4; c++) {
    drawCell(2, c, (ox, oy) =>
      drawPixelHero(ox, oy, {
        ...meleeConfigs[c],
        auraAlpha: 0.25,
      })
    );
  }

  // Row 3: CAST (4 quadros: conjuração mágica crescente)
  for (let c = 0; c < 4; c++) {
    drawCell(3, c, (ox, oy) =>
      drawPixelHero(ox, oy, {
        bobY: -2 - (c % 2),
        stride: 0,
        armAngle: 1.7,
        auraAlpha: 0.22 + c * 0.14,
      })
    );
  }

  // Row 4: DAMAGE (2 quadros: recuo de impacto)
  drawCell(4, 0, (ox, oy) =>
    drawPixelHero(ox, oy, {
      bobY: 2,
      stride: -1,
      armAngle: -0.9,
      auraAlpha: 0.08,
      squashX: 1.14,
      squashY: 0.86,
      hurt: true,
    })
  );
  drawCell(4, 1, (ox, oy) =>
    drawPixelHero(ox, oy, {
      bobY: 1,
      stride: 0,
      armAngle: -0.5,
      auraAlpha: 0.05,
      hurt: true,
    })
  );

  // Row 5: DEFEAT (2 quadros: queda/derrota)
  drawCell(5, 0, (ox, oy) =>
    drawPixelHero(ox, oy, {
      bobY: 3,
      stride: 0,
      armAngle: 0,
      auraAlpha: 0,
      kneel: true,
    })
  );
  drawCell(5, 1, (ox, oy) =>
    drawPixelHero(ox, oy, {
      bobY: 4,
      stride: 0,
      armAngle: 0,
      auraAlpha: 0,
      kneel: true,
    })
  );

  spriteCache.set(templateId, canvas);
  return canvas;
}

/**
 * Gera Sprite Sheet de projétil mágico de 3 frames (32x32 por frame, spacing=2)
 */
export function getProjectileSpriteSheet(projectileId: string): HTMLCanvasElement {
  const cached = projectileCache.get(projectileId);
  if (cached) return cached;

  const spec: ProjectileAssetSlot =
    PROJECTILE_ASSETS[projectileId] ?? PROJECTILE_ASSETS.galatica_orbe_estelar;

  const fw = spec.frameWidth;
  const fh = spec.frameHeight;
  const sp = spec.spacing;

  const canvas = document.createElement('canvas');
  canvas.width = fw * 3 + sp * 2;
  canvas.height = fh;
  const ctx = canvas.getContext('2d')!;

  for (let frame = 0; frame < 3; frame++) {
    const ox = frame * (fw + sp);
    const cx = ox + fw / 2;
    const cy = fh / 2;
    const scale = 0.82 + frame * 0.14;

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, 0, fw, fh);
    ctx.clip();

    // Brilho externo
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 13 * scale);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.38, spec.glowColor);
    grad.addColorStop(0.75, spec.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 14 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Forma específica do projétil nos 3 quadros
    ctx.fillStyle = '#FFFFFF';
    if (spec.style === 'crescent') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(frame * 1.1);
      ctx.strokeStyle = spec.glowColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 8, -0.8, 1.9);
      ctx.stroke();
      ctx.restore();
    } else if (spec.style === 'lance') {
      ctx.fillStyle = spec.glowColor;
      ctx.beginPath();
      ctx.moveTo(cx + 11, cy);
      ctx.lineTo(cx - 8, cy - 5);
      ctx.lineTo(cx - 4, cy);
      ctx.lineTo(cx - 8, cy + 5);
      ctx.closePath();
      ctx.fill();
    } else if (spec.style === 'bolt') {
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 5 + frame);
      ctx.lineTo(cx - 1, cy + 2);
      ctx.lineTo(cx + 2, cy - 3);
      ctx.lineTo(cx + 10, cy + 4 - frame);
      ctx.stroke();
    } else {
      // Star / Orb rotativo
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(frame * 0.7);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-3, -7, 6, 14);
      ctx.fillRect(-7, -3, 14, 6);
      ctx.restore();
    }

    ctx.restore();
  }

  projectileCache.set(projectileId, canvas);
  return canvas;
}
