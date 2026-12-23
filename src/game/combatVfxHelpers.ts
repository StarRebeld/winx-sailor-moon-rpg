import type { Direction, SpriteAnimState } from './types';

export type EffectChromaKeyMode =
  | 'white'
  | 'magenta'
  | 'magenta_selective'
  | 'magenta_solar'
  | 'magenta_pastel'
  | 'magenta_cosmic'
  | 'magenta_trix';

export interface KeyedPixel {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface BattlePoseFeedback {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  pulseAlpha: number;
}

export interface GridOffset {
  dx: number;
  dy: number;
}

const TROVAO_SUPREMO_CROSS_OFFSETS: ReadonlyArray<GridOffset> = [
  { dx: 0, dy: 0 },
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export function getTrovaoSupremoCrossOffsets(): ReadonlyArray<GridOffset> {
  return TROVAO_SUPREMO_CROSS_OFFSETS;
}

export function isSixFrameMagentaVfx(
  chromaKey: EffectChromaKeyMode | undefined,
  frames: number
): boolean {
  return (
    frames === 6 &&
    (chromaKey === 'magenta' ||
      chromaKey === 'magenta_selective' ||
      chromaKey === 'magenta_solar' ||
      chromaKey === 'magenta_pastel' ||
      chromaKey === 'magenta_cosmic' ||
      chromaKey === 'magenta_trix')
  );
}

/**
 * Chroma-key magenta (#FF00FF) proporcional calibrado para os 12 VFX 3x2 das Trix:
 * remove o fundo magenta puro com suavização alfa e despill seletivo preservando
 * sombras obsidiana/índigo profundo (Darcy), névoa glacial translúcida (Icy) e
 * relâmpagos brancos/violetas/dourados (Stormy) sem franja rosada.
 */
export function keyMagentaTrixPixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): KeyedPixel {
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };

  const safeBgR = Math.max(200, bgR);
  const safeBgG = Math.min(35, bgG);
  const safeBgB = Math.max(200, bgB);

  const dist = Math.hypot(r - safeBgR, g - safeBgG, b - safeBgB);
  const magExcess = Math.min(r, b) - g;
  const rbDiff = Math.abs(r - b);
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);

  // 1. Fundo magenta puro (inclui leve drift de compressão)
  if (
    dist <= 52 ||
    (r >= 192 && b >= 192 && g <= 50 && rbDiff <= 46 && magExcess >= 152)
  ) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // 2. Preserva 100% tons neutros/escuros (obsidiana, grafite, nuvem escura, preto)
  //    e brancos brilhantes de núcleos elétricos e gelo
  if (maxC <= 62 && magExcess <= 26) {
    return { r, g, b, a };
  }
  if (minC >= 195 && maxC - minC <= 62) {
    return { r, g, b, a };
  }
  if (magExcess <= 20) {
    return { r, g, b, a };
  }

  // 3. Proteção de índigo profundo, safira, ciano e gelo translúcido (b domina r)
  const isCoolTrixTone =
    b - r >= 16 ||
    (b - r >= 10 && b >= 105 && g >= 24 && r <= 185);
  if (isCoolTrixTone) {
    return { r, g, b, a };
  }

  // 4. Proteção de relâmpagos dourados / molduras douradas de espelhos (r domina b)
  const isWarmGoldTone = r - b >= 18 && r >= 140 && g >= 85;
  if (isWarmGoldTone) {
    return { r, g, b, a };
  }

  // 5. Borda semi-transparente (névoa glacial, fumaça sombria e arcos elétricos)
  const distFactor = Math.max(0, Math.min(1, (dist - 52) / 128));
  const excessFactor = Math.max(0, Math.min(1, 1 - (magExcess - 20) / 222));
  const fgAlpha = Math.max(0, Math.min(1, distFactor * 0.56 + excessFactor * 0.44));

  if (fgAlpha <= 0.05) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const bgAmt = 1 - fgAlpha;
  let nr = r;
  let ng = g;
  let nb = b;
  if (bgAmt > 0.08) {
    // Despill seletivo: remove excesso quente magenta sem achatar índigo/obsidiana/gelo
    if (b >= r) {
      nr = Math.max(0, Math.round(nr - Math.max(0, nr - ng) * bgAmt * 0.64));
      nb = Math.max(0, Math.round(nb - Math.max(0, nb - Math.max(ng, nr)) * bgAmt * 0.1));
    } else {
      nb = Math.max(0, Math.round(nb - Math.max(0, nb - ng) * bgAmt * 0.66));
      nr = Math.max(0, Math.round(nr - Math.max(0, nr - Math.max(ng, nb)) * bgAmt * 0.22));
    }
  }

  return {
    r: Math.max(0, Math.min(255, Math.round(nr))),
    g: Math.max(0, Math.min(255, Math.round(ng))),
    b: Math.max(0, Math.min(255, Math.round(nb))),
    a: Math.max(0, Math.min(255, Math.round(a * fgAlpha))),
  };
}

/**
 * Chroma-key magenta (#FF00FF) cósmico para os 4 VFX da Galática.
 * Remove o fundo magenta puro com suavização de borda preservando tons
 * dourados, azul-safira, índigo profundo, violeta frio, ciano e estrelas brancas.
 */
export function keyMagentaCosmicPixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): KeyedPixel {
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };

  const safeBgR = Math.max(200, bgR);
  const safeBgG = Math.min(35, bgG);
  const safeBgB = Math.max(200, bgB);

  const dist = Math.hypot(r - safeBgR, g - safeBgG, b - safeBgB);
  const magExcess = Math.min(r, b) - g;
  const rbDiff = Math.abs(r - b);

  // 1. Fundo magenta puro (com margem segura para compressão JPEG)
  if (
    dist <= 50 ||
    (r >= 195 && b >= 195 && g <= 48 && rbDiff <= 45 && magExcess >= 158)
  ) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // 2. Preserva 100% pixels dourados, amarelos, laranjas, cianos, verdes e brancos
  if (magExcess <= 18) {
    return { r, g, b, a };
  }
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (minC >= 200 && maxC - minC <= 58) {
    return { r, g, b, a };
  }

  // 3. Proteção explícita dos braços de nebulosa azul-safira, índigo profundo e violeta frio
  //    (em #FF00FF, r ≈ b e g ≈ 0; em índigo/safira, b domina r significativamente)
  const isCoolCosmicBlue =
    b - r >= 24 ||
    (b - r >= 12 && b >= 115 && g >= 28 && r <= 185);
  if (isCoolCosmicBlue) {
    return { r, g, b, a };
  }

  // 4. Proteção de ouro estelar translúcido sobre magenta (r domina b)
  const isWarmGoldGlow = r - b >= 24 && r >= 160 && g >= 90;
  if (isWarmGoldGlow) {
    return { r, g, b, a };
  }

  // 5. Borda semi-transparente contaminada por magenta (suavização alfa + despill)
  const distFactor = Math.max(0, Math.min(1, (dist - 50) / 130));
  const excessFactor = Math.max(0, Math.min(1, 1 - (magExcess - 18) / 225));
  const fgAlpha = Math.max(0, Math.min(1, distFactor * 0.58 + excessFactor * 0.42));

  if (fgAlpha <= 0.05) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const bgAmt = 1 - fgAlpha;
  let nr = r;
  let ng = g;
  let nb = b;
  if (bgAmt > 0.08) {
    // Em vez de puxar azul para baixo (o que mataria índigo/safira), reduz o excesso quente magenta
    const isBlueSide = b >= r;
    if (isBlueSide) {
      nr = Math.max(0, Math.round(nr - Math.max(0, nr - ng) * bgAmt * 0.62));
      nb = Math.max(0, Math.round(nb - Math.max(0, nb - Math.max(ng, nr)) * bgAmt * 0.12));
    } else {
      nb = Math.max(0, Math.round(nb - Math.max(0, nb - ng) * bgAmt * 0.65));
      nr = Math.max(0, Math.round(nr - Math.max(0, nr - Math.max(ng, nb)) * bgAmt * 0.2));
    }
  }

  return {
    r: Math.max(0, Math.min(255, Math.round(nr))),
    g: Math.max(0, Math.min(255, Math.round(ng))),
    b: Math.max(0, Math.min(255, Math.round(nb))),
    a: Math.max(0, Math.min(255, Math.round(a * fgAlpha))),
  };
}

/**
 * Chroma-key magenta (#FF00FF) com suavização alfa proporcional à distância
 * do magenta para preservar halos rosa-pastel translúcidos, ondas sônicas,
 * fitas peroladas e cristais prismáticos arco-íris da Sailor Moon.
 */
export function keyMagentaPastelPixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): KeyedPixel {
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };

  const safeBgR = Math.max(200, bgR);
  const safeBgG = Math.min(35, bgG);
  const safeBgB = Math.max(200, bgB);

  const dist = Math.hypot(r - safeBgR, g - safeBgG, b - safeBgB);
  // 1. Fundo magenta puro (com margem suave para evitar recorte duro)
  if (dist <= 44) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // 2. Preserva 100% tons frios/dourados/arco-íris (ciano, azul, verde, amarelo, branco)
  const magExcess = Math.min(r, b) - g;
  if (magExcess <= 22) {
    return { r, g, b, a };
  }

  // 3. Altas luzes pastel / peroladas / brancas (preserva suavidade sem halo magenta)
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (minC >= 195 && maxC - minC <= 62) {
    return { r, g, b, a };
  }

  // 4. Suavização alfa proporcional à distância do magenta (#FF00FF)
  const distFactor = Math.max(0, Math.min(1, (dist - 44) / 118));
  const excessFactor = Math.max(0, Math.min(1, 1 - (magExcess - 22) / 225));
  // Combina distância euclidiana e excesso de magenta para proteger halos pastel translúcidos
  const blended = Math.max(0, Math.min(1, distFactor * 0.62 + excessFactor * 0.38));

  // Halos rosa-pastel brilhantes (g moderado/alto) ganham piso suave de opacidade para não sumirem
  const isBrightPastel = g >= 115 && dist > 110;
  const fgAlpha = isBrightPastel
    ? Math.max(0.55, Math.min(1, blended * 1.18))
    : Math.max(0, Math.min(1, blended));

  if (fgAlpha <= 0.04) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // Unmixing gentil apenas em pixels com forte influência magenta (mantém rosa-pastel quente!)
  const bgAmt = 1 - fgAlpha;
  let nr = r;
  let ng = g;
  let nb = b;
  if (bgAmt > 0.08 && magExcess > 48) {
    // Reduz a saturação neon magenta preservando brilho perolado/pastel
    const trim = bgAmt * 0.52;
    nb = Math.max(ng, nb - (nb - ng) * trim * 0.82);
    nr = Math.max(ng, nr - (nr - ng) * trim * 0.32);
  }

  return {
    r: Math.max(0, Math.min(255, Math.round(nr))),
    g: Math.max(0, Math.min(255, Math.round(ng))),
    b: Math.max(0, Math.min(255, Math.round(nb))),
    a: Math.max(0, Math.min(255, Math.round(a * fgAlpha))),
  };
}

/**
 * Chroma-key magenta solar (#FF00FF) com suavização de borda:
 * remove o fundo magenta puro e pixels de transição rosados
 * (r - g > 70 && b - g > 70), preservando 100% dos tons dourados,
 * laranjas, amarelos e brancos brilhantes das magias solares (onde r >= g >= b).
 */
export function keyMagentaSolarPixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): KeyedPixel {
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };

  const safeBgR = Math.max(200, bgR);
  const safeBgG = Math.min(35, bgG);
  const safeBgB = Math.max(200, bgB);

  const dist = Math.hypot(r - safeBgR, g - safeBgG, b - safeBgB);
  const rbDiff = Math.abs(r - b);
  const minRB = Math.min(r, b);

  // 1. Fundo magenta puro (inclui drift leve de compressão JPEG)
  if (
    dist <= 52 ||
    (minRB >= 182 && g <= 55 && rbDiff <= 48 && minRB - g >= 152)
  ) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // 2. Preserva integralmente tons dourados, laranjas, amarelos e brancos puros
  const rMinusG = r - g;
  const bMinusG = b - g;
  if (bMinusG <= 18) {
    return { r, g, b, a };
  }
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (minC >= 210 && maxC - minC <= 50) {
    return { r, g, b, a };
  }

  // 3. Pixels de transição rosados / contaminados por magenta (regra explícita r-g>70 && b-g>70)
  const isPinkTransition = rMinusG > 70 && bMinusG > 70;
  if (isPinkTransition) {
    const pinkStrength = Math.min(1, Math.max((bMinusG - 70) / 145, (rMinusG - 70) / 185));
    if (pinkStrength >= 0.72 && g < 72) {
      return { r: 0, g: 0, b: 0, a: 0 };
    }
    // Unmixing suave mantendo o brilho dourado/laranja sem contorno rosa
    const bgAmt = Math.min(1, 0.28 + pinkStrength * 0.72);
    const fgAlpha = Math.max(0, 1 - bgAmt);
    if (fgAlpha <= 0.05) {
      return { r: 0, g: 0, b: 0, a: 0 };
    }
    const inv = 1 / Math.max(0.2, fgAlpha);
    const nr = Math.min(255, Math.max(0, (r - bgAmt * safeBgR * 0.65) * inv * 0.85 + r * 0.15));
    const ng = Math.min(255, Math.max(0, g * 1.04));
    // Puxa o azul para baixo do verde para eliminar qualquer resquício rosa/magenta
    const nb = Math.min(ng * 0.78, Math.max(0, b - (bMinusG + 12) * 0.88));
    return {
      r: Math.round(nr),
      g: Math.round(ng),
      b: Math.round(nb),
      a: Math.max(0, Math.min(255, Math.round(a * fgAlpha))),
    };
  }

  // 4. Transição bem suave em bordas pálidas (b acima de g entre 19 e 70)
  const softExcess = Math.max(0, bMinusG - 18);
  const softFactor = Math.min(1, softExcess / 90);
  const fgAlpha = Math.max(0.18, 1 - softFactor * 0.55);
  const cleanB = Math.max(0, Math.round(b - softExcess * 0.75));
  return {
    r: Math.max(0, Math.min(255, r)),
    g: Math.max(0, Math.min(255, g)),
    b: Math.max(0, Math.min(255, Math.min(cleanB, g))),
    a: Math.max(0, Math.min(255, Math.round(a * fgAlpha))),
  };
}

/**
 * Chroma-key seletivo por pixel para folhas em fundo magenta puro (#FF00FF)
 * que também contêm rosas e pétalas cor-de-rosa/coral.
 *
 * Princípio:
 * - Magenta puro de estúdio tem R e B altos/próximos e G muito baixo (ex.: 255, 0, 255).
 * - Pétalas rosa/coral/carmim têm R bem acima de B (quente) e/ou G moderado/alto,
 *   com excesso de azul (B - G) significativamente menor que o fundo magenta.
 * - Vento verde, brilhos brancos/dourados e partículas frias permanecem intactos.
 */
export function keyMagentaSelectivePixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): KeyedPixel {
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };

  const safeBgR = Math.max(200, bgR);
  const safeBgG = Math.min(35, bgG);
  const safeBgB = Math.max(200, bgB);

  const dist = Math.hypot(r - safeBgR, g - safeBgG, b - safeBgB);
  const rbDiff = Math.abs(r - b);
  const minRB = Math.min(r, b);
  const magExcess = minRB - g;
  const blueExcess = b - g;
  const warmth = r - b;

  // 1. Fundo magenta puro (inclui pequenas variações de compressão JPEG)
  if (
    dist <= 54 ||
    (minRB >= 180 && g <= 52 && rbDiff <= 46 && magExcess >= 158)
  ) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // 2. Preserva 100% pixels verdes, cianos, dourados e brancos puros
  if (magExcess <= 0) {
    return { r, g, b, a };
  }
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (minC >= 205 && maxC - minC <= 55) {
    return { r, g, b, a };
  }

  // 3. Proteção explícita das rosas, pétalas rosa/coral e espinhos avermelhados:
  //    - Quente nítido (r muito acima de b)
  //    - Ou rosa natural (r > b e excesso de azul abaixo do limiar de contaminação magenta)
  //    - Ou vermelho/rosa sombreado (b baixo, nunca confunde com #FF00FF)
  const isProtectedRosePetal =
    warmth >= 50 ||
    (warmth >= 16 && blueExcess < 105) ||
    (r >= 135 && b <= 150 && warmth >= 28) ||
    (g >= 115 && blueExcess < 92 && warmth >= 8);

  if (isProtectedRosePetal) {
    return { r, g, b, a };
  }

  // 4. Borda semi-transparente contaminada por magenta (entre pétala/vento e #FF00FF)
  const bgAmt = Math.min(1, Math.max(magExcess / 238, (blueExcess - 90) / 150));
  const smoothBg =
    bgAmt < 0.08 ? bgAmt * 0.6 : Math.min(1, (bgAmt - 0.04) / 0.88);
  const fgAlpha = Math.max(0, Math.min(1, 1 - smoothBg));

  if (fgAlpha <= 0.04) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const inv = 1 / Math.max(0.18, fgAlpha);
  let nr = (r - smoothBg * safeBgR) * inv;
  let ng = (g - smoothBg * safeBgG) * inv;
  let nb = (b - smoothBg * safeBgB) * inv;

  if (warmth > 12) {
    // Borda de pétala rosa: remove excesso de azul/violeta mantendo o tom quente rosado
    const maxSafeB = Math.max(ng, nr - 28);
    if (nb > maxSafeB) {
      nb = maxSafeB + (nb - maxSafeB) * 0.25;
    }
  } else {
    // Borda de vento verde / brilho branco: despill anti-borda-magenta clássico
    if (smoothBg > 0.14 && nr > ng + 6) {
      nr = ng + (nr - ng) * 0.18;
    }
    if (smoothBg > 0.35 && nr > ng) {
      nr = ng;
    }
    if (smoothBg > 0.28 && nb > ng + 10) {
      nb = ng + (nb - ng) * 0.35;
    }
  }

  return {
    r: Math.max(0, Math.min(255, Math.round(nr))),
    g: Math.max(0, Math.min(255, Math.round(ng))),
    b: Math.max(0, Math.min(255, Math.round(nb))),
    a: Math.max(0, Math.min(255, Math.round(a * fgAlpha))),
  };
}

/**
 * Calcula o breve avanço direcional, micro-escala e pulso luminoso sutil
 * para sincronizar qualquer unidade (heroína ou vilã) durante ataques e magias.
 */
export function computeBattlePoseFeedback(
  animState: SpriteAnimState,
  direction: Direction,
  animTimer: number,
  isExploration: boolean,
  templateId?: string
): BattlePoseFeedback {
  if (isExploration) {
    return { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, pulseAlpha: 0 };
  }

  const t = Number.isFinite(animTimer) && animTimer > 0 ? animTimer : 0;
  const dirX = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
  const dirY = direction === 'up' ? -1 : direction === 'down' ? 1 : 0;
  const pulseWave = 0.65 + 0.35 * Math.sin(t * 16);

  if (animState === 'melee') {
    // Avanço firme em direção ao alvo e sustentação durante o impacto
    const advance = Math.min(1, t / 0.11);
    const eased = 1 - Math.pow(1 - advance, 3);
    const settle = t > 0.34 ? Math.max(0.45, 1 - (t - 0.34) * 1.4) : 1;
    const mag = eased * settle;
    return {
      offsetX: dirX * 14 * mag,
      offsetY: dirY * 6 * mag - Math.sin(Math.min(1, t / 0.24) * Math.PI) * 3,
      scaleX: 1 + 0.05 * mag,
      scaleY: 1 - 0.03 * mag,
      pulseAlpha: 0.34 * Math.min(1, t / 0.08 + 0.25) * pulseWave,
    };
  }

  if (animState === 'cast') {
    const advance = Math.min(1, t / 0.14);
    const eased = 1 - Math.pow(1 - advance, 3);
    const isHero12px =
      templateId === 'stella_winx' ||
      templateId === 'sailor_moon' ||
      templateId === 'galaxia' ||
      templateId === 'darcy' ||
      templateId === 'icy' ||
      templateId === 'stormy';
    const castLungeX = isHero12px ? 12 : 6;
    const castLungeY = isHero12px ? 5 : 3;
    return {
      offsetX: dirX * castLungeX * eased,
      offsetY: dirY * castLungeY * eased - Math.sin(t * 7) * 1.8,
      scaleX: 1 + (isHero12px ? 0.04 : 0.025) * eased,
      scaleY: 1 + (isHero12px ? 0.04 : 0.03) * eased,
      pulseAlpha: (isHero12px ? 0.52 : 0.38) * Math.min(1, t / 0.1 + 0.2) * pulseWave,
    };
  }

  if (animState === 'cheer') {
    // Buff / escudo / suporte: leve elevação e aura sutil na cor da unidade
    const rise = Math.min(1, t / 0.16);
    const isStrongSupport =
      templateId === 'sailor_moon' ||
      templateId === 'galaxia' ||
      templateId === 'darcy' ||
      templateId === 'icy' ||
      templateId === 'stormy';
    return {
      offsetX: 0,
      offsetY: -5 * rise - Math.sin(t * 8) * 1.5,
      scaleX: 1 + 0.03 * rise,
      scaleY: 1 + 0.035 * rise,
      pulseAlpha: (isStrongSupport ? 0.5 : 0.42) * Math.min(1, t / 0.1 + 0.2) * pulseWave,
    };
  }

  if (animState === 'jump') {
    const advance = Math.min(1, t / 0.12);
    return {
      offsetX: dirX * 9 * advance,
      offsetY: -Math.sin(Math.min(1, t / 0.35) * Math.PI) * 10,
      scaleX: 1.03,
      scaleY: 0.98,
      pulseAlpha: 0.32 * pulseWave,
    };
  }

  return { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, pulseAlpha: 0 };
}

/**
 * Global chroma-key for the 2x2 HD HUD medallions sheet (ui_hud_icons_2x2.png/.jpg).
 * Removes BOTH outer #FF00FF magenta AND enclosed magenta pockets inside the golden
 * medallion rings and astrolabe gears, while strictly preserving warm golds, browns,
 * sapphire blues, purple-indigo book cover, bright cyan magnifying glass lens, white
 * sparkles/pages, and dark outlines.
 */
export function keyMagentaUiMedallionPixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): { r: number; g: number; b: number; a: number } {
  if (a <= 0) return { r, g, b, a: 0 };

  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const rbMin = Math.min(r, b);
  const magentaExcess = rbMin - g;

  // Preserve dark outlines / shadows
  if (maxC <= 64) {
    return { r, g, b, a };
  }
  // Preserve white sparkles, book pages, highlights
  if (minC >= 198 && magentaExcess < 38) {
    return { r, g, b, a };
  }
  // Preserve warm golds, bronzes, and leather straps
  if (r - b >= 22 && r >= 88 && g >= 52) {
    return { r, g, b, a };
  }
  // Preserve bright cyan crystal lens glow and sky highlights
  if (g >= 135 && b >= 160 && g >= r - 10) {
    return { r, g, b, a };
  }
  // Preserve sapphire blue bag, blue gems, and deep indigo-violet celestial book cover
  if (b > r + 10 && b >= g + 8) {
    return { r, g, b, a };
  }
  if (b >= 70 && r <= 135 && g <= 115 && b >= r) {
    return { r, g, b, a };
  }

  // Distance to sampled background magenta (tolerates JPEG compression drift)
  const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
  const isPureMagenta =
    (r >= 195 && b >= 185 && g <= 85 && magentaExcess >= 115) ||
    (distBg <= 68 && magentaExcess >= 95);

  if (isPureMagenta) {
    return { r, g, b, a: 0 };
  }

  // Smooth proportional alpha ramp + selective despill on magenta fringe pixels
  if (magentaExcess >= 38 && r >= 130 && b >= 125 && Math.abs(r - b) <= 85 && r - b < 32) {
    const t = Math.min(1, Math.max(0, (magentaExcess - 38) / 80));
    const keepAlpha = Math.round(a * (1 - t * 0.96));
    if (keepAlpha <= 10) {
      return { r, g, b, a: 0 };
    }
    const spill = Math.min(r, b) - g;
    const despillStrength = Math.min(1, t * 0.9);
    const outR = Math.max(g, Math.round(r - spill * despillStrength * 0.45));
    const outB = Math.max(g, Math.round(b - spill * despillStrength * 0.45));
    return { r: outR, g, b: outB, a: keepAlpha };
  }

  return { r, g, b, a };
}

/**
 * Predicate used exclusively during outer-border BFS flood-fill on ui_frame_diario.png/.jpg.
 * Tolerates JPEG compression around #FF00FF while never matching gold trim or navy #0B0F26.
 */
export function isOuterDiaryMagentaPixel(
  r: number,
  g: number,
  b: number,
  bgR = 255,
  bgG = 0,
  bgB = 255
): boolean {
  const rbMin = Math.min(r, b);
  const magentaExcess = rbMin - g;
  if (magentaExcess < 70) return false;
  if (r < 140 || b < 140 || g > 125) return false;
  // Never eat warm gold or dark blue frame pixels
  if (r - b > 65 || b - r > 65) return false;
  const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
  return distBg <= 125 || (r >= 185 && b >= 185 && g <= 90);
}

/**
 * Clears ONLY enclosed pure-white islands (R > 245, G > 245, B > 245) bounded by
 * dark outline pixels ((r+g+b)/3 < 135) with connected area >= minArea.
 * Designed exclusively for Stella Magic Winx's battle sprite sheet so gaps between
 * arms, hair, legs, and scepter turn transparent while tiny eye sparkles and warm
 * scepter highlights remain completely intact.
 */
export function removeStellaEnclosedWhiteIslandsRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  minArea = 45
): number {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let clearedCount = 0;

  for (let start = 0; start < total; start++) {
    if (visited[start]) continue;
    const sp = start * 4;
    if (data[sp + 3] < 10) continue;
    const sr = data[sp];
    const sg = data[sp + 1];
    const sb = data[sp + 2];
    const sMax = Math.max(sr, sg, sb);
    const sMin = Math.min(sr, sg, sb);
    if (sr <= 245 || sg <= 245 || sb <= 245 || sMax - sMin > 10) {
      continue;
    }

    let head = 0;
    let tail = 0;
    visited[start] = 1;
    queue[tail++] = start;
    let touchesDark = false;
    let touchesEdge = false;

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % width;
      const cy = (cur - cx) / width;
      if (cx === 0 || cx === width - 1 || cy === 0 || cy === height - 1) {
        touchesEdge = true;
      }

      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < width - 1 ? cur + 1 : -1,
        cy > 0 ? cur - width : -1,
        cy < height - 1 ? cur + width : -1,
      ];

      for (const n of neighbors) {
        if (n < 0) continue;
        const np = n * 4;
        if (data[np + 3] < 10) continue;
        const nr = data[np];
        const ng = data[np + 1];
        const nb = data[np + 2];
        const nMax = Math.max(nr, ng, nb);
        const nMin = Math.min(nr, ng, nb);
        if (nr > 245 && ng > 245 && nb > 245 && nMax - nMin <= 10) {
          if (!visited[n]) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        } else if ((nr + ng + nb) / 3 < 135) {
          touchesDark = true;
        }
      }
    }

    if (tail >= minArea && touchesDark && !touchesEdge) {
      for (let i = 0; i < tail; i++) {
        data[queue[i] * 4 + 3] = 0;
      }
      clearedCount += tail;
    }
  }

  return clearedCount;
}


