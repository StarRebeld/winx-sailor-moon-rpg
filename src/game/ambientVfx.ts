import { OVERWORLD_LOGICAL_H, OVERWORLD_LOGICAL_W, type OverworldMapId } from './overworldData';

export interface FlameEmitterSpec {
  x: number;
  y: number;
  radius: number;
  coreColor: string;
  outerColor: string;
  sparkColor: string;
  sparkCount: number;
  riseHeight: number;
  speed: number;
  kind?: 'flame' | 'cauldron_gold' | 'cauldron_green' | 'brazier_purple' | 'crystal_glow' | 'lantern';
}

export interface NeonRectSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  secondaryColor?: string;
  pulseSpeed: number;
  label?: string;
}

export interface ArcaneRingSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  secondaryColor: string;
  speed: number;
  rings: number;
  hasRunes?: boolean;
}

export interface HoloPanelSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  pulseSpeed: number;
  scanline?: boolean;
}

export interface MistBandSpec {
  y: number;
  height: number;
  xStart: number;
  width: number;
  color: string;
  speed: number;
  opacity: number;
}

export interface ParticleFieldSpec {
  kind: 'fairy_dust' | 'pastel_sparkle' | 'sakura_petal' | 'forest_spore' | 'ember_drift' | 'cyber_mote';
  count: number;
  colors: readonly string[];
  area?: { x: number; y: number; w: number; h: number };
}

export interface MapAmbientVfxSpec {
  flames: FlameEmitterSpec[];
  neonRects: NeonRectSpec[];
  arcaneRings: ArcaneRingSpec[];
  holoPanels: HoloPanelSpec[];
  mistBands: MistBandSpec[];
  particles: ParticleFieldSpec[];
  ambientTint?: {
    x: number;
    y: number;
    radius: number;
    color: string;
    pulseSpeed: number;
    maxAlpha: number;
  }[];
  hasDistantLightning?: boolean;
}

const FULL_AREA = { x: 0, y: 0, w: OVERWORLD_LOGICAL_W, h: OVERWORLD_LOGICAL_H };

export const OVERWORLD_AMBIENT_VFX: Record<OverworldMapId, MapAmbientVfxSpec> = {
  ruas_juuban: {
    flames: [
      { x: 449, y: 326, radius: 34, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 20, speed: 1.8, kind: 'lantern' },
      { x: 829, y: 326, radius: 34, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 20, speed: 1.6, kind: 'lantern' },
      { x: 1029, y: 326, radius: 34, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 20, speed: 1.7, kind: 'lantern' },
      { x: 449, y: 198, radius: 28, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 1, riseHeight: 16, speed: 1.5, kind: 'lantern' },
      { x: 732, y: 198, radius: 28, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 1, riseHeight: 16, speed: 1.6, kind: 'lantern' },
      { x: 1009, y: 198, radius: 28, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 1, riseHeight: 16, speed: 1.5, kind: 'lantern' },
    ],
    neonRects: [
      {
        x: 842,
        y: 494,
        w: 222,
        h: 48,
        color: '#F472B6',
        secondaryColor: '#38BDF8',
        pulseSpeed: 3.1,
        label: 'Crown Arcade',
      },
      {
        x: 904,
        y: 550,
        w: 98,
        h: 66,
        color: '#FDE047',
        secondaryColor: '#F472B6',
        pulseSpeed: 2.3,
        label: 'Crown Door',
      },
    ],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'sakura_petal',
        count: 20,
        colors: ['#FBCFE8', '#F9A8D4', '#FCE7F3', '#FDA4AF'],
        area: FULL_AREA,
      },
    ],
  },

  templo_hikawa: {
    flames: [
      // Chama Sagrada principal do Templo Hikawa (alinhada ao braseiro pintado na varanda)
      {
        x: 796,
        y: 190,
        radius: 92,
        coreColor: '#FEF08A',
        outerColor: '#EA580C',
        sparkColor: '#FDBA74',
        sparkCount: 12,
        riseHeight: 92,
        speed: 3.6,
        kind: 'flame',
      },
      // Lanternas de pedra iluminadas
      { x: 196, y: 232, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 2.0, kind: 'lantern' },
      { x: 186, y: 308, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 2.1, kind: 'lantern' },
      { x: 166, y: 528, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 1.9, kind: 'lantern' },
      { x: 472, y: 608, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 2.2, kind: 'lantern' },
      { x: 808, y: 608, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 2.0, kind: 'lantern' },
      { x: 1114, y: 528, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 1.8, kind: 'lantern' },
      { x: 1094, y: 308, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 2.1, kind: 'lantern' },
      { x: 1084, y: 232, radius: 32, coreColor: '#FDE68A', outerColor: '#D97706', sparkColor: '#FEF3C7', sparkCount: 2, riseHeight: 18, speed: 2.0, kind: 'lantern' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'sakura_petal',
        count: 18,
        colors: ['#FBCFE8', '#F9A8D4', '#FCE7F3'],
        area: FULL_AREA,
      },
      {
        kind: 'ember_drift',
        count: 10,
        colors: ['#FDBA74', '#FDE047', '#FB923C'],
        area: { x: 640, y: 60, w: 320, h: 240 },
      },
    ],
  },

  parque_portal_tokyo: {
    flames: [
      { x: 996, y: 256, radius: 110, coreColor: '#E0F2FE', outerColor: '#7C3AED', sparkColor: '#C4B5FD', sparkCount: 8, riseHeight: 74, speed: 2.5, kind: 'crystal_glow' },
      { x: 840, y: 315, radius: 36, coreColor: '#67E8F9', outerColor: '#2563EB', sparkColor: '#BAE6FD', sparkCount: 2, riseHeight: 28, speed: 2.1, kind: 'crystal_glow' },
      { x: 1100, y: 315, radius: 36, coreColor: '#E879F9', outerColor: '#6D28D9', sparkColor: '#F5D0FE', sparkCount: 2, riseHeight: 28, speed: 2.0, kind: 'crystal_glow' },
      { x: 840, y: 412, radius: 36, coreColor: '#67E8F9', outerColor: '#0284C7', sparkColor: '#BAE6FD', sparkCount: 2, riseHeight: 28, speed: 2.2, kind: 'crystal_glow' },
      { x: 1100, y: 412, radius: 36, coreColor: '#E879F9', outerColor: '#7C3AED', sparkColor: '#F5D0FE', sparkCount: 2, riseHeight: 28, speed: 2.1, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [
      { x: 988, y: 356, rx: 92, ry: 40, color: '#67E8F9', secondaryColor: '#C084FC', speed: 0.9, rings: 2, hasRunes: false },
    ],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'sakura_petal',
        count: 22,
        colors: ['#FBCFE8', '#F9A8D4', '#FCE7F3', '#E9D5FF'],
        area: FULL_AREA,
      },
      {
        kind: 'pastel_sparkle',
        count: 14,
        colors: ['#A5F3FC', '#C4B5FD', '#F5D0FE'],
        area: { x: 760, y: 120, w: 460, h: 400 },
      },
    ],
  },

  praca_magix: {
    flames: [
      { x: 640, y: 264, radius: 66, coreColor: '#E0F2FE', outerColor: '#38BDF8', sparkColor: '#BAE6FD', sparkCount: 6, riseHeight: 54, speed: 2.2, kind: 'crystal_glow' },
      { x: 92, y: 355, radius: 80, coreColor: '#E0F2FE', outerColor: '#8B5CF6', sparkColor: '#A5F3FC', sparkCount: 6, riseHeight: 64, speed: 2.6, kind: 'crystal_glow' },
      { x: 548, y: 224, radius: 32, coreColor: '#E0F2FE', outerColor: '#67E8F9', sparkColor: '#BAE6FD', sparkCount: 2, riseHeight: 22, speed: 1.9, kind: 'lantern' },
      { x: 732, y: 224, radius: 32, coreColor: '#E0F2FE', outerColor: '#67E8F9', sparkColor: '#BAE6FD', sparkCount: 2, riseHeight: 22, speed: 2.0, kind: 'lantern' },
      { x: 400, y: 300, radius: 30, coreColor: '#E0F2FE', outerColor: '#67E8F9', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 20, speed: 1.8, kind: 'lantern' },
      { x: 880, y: 300, radius: 30, coreColor: '#E0F2FE', outerColor: '#67E8F9', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 20, speed: 1.8, kind: 'lantern' },
      { x: 554, y: 480, radius: 30, coreColor: '#E0F2FE', outerColor: '#67E8F9', sparkColor: '#FBCFE8', sparkCount: 2, riseHeight: 20, speed: 1.9, kind: 'lantern' },
      { x: 726, y: 480, radius: 30, coreColor: '#E0F2FE', outerColor: '#67E8F9', sparkColor: '#FBCFE8', sparkCount: 2, riseHeight: 20, speed: 2.0, kind: 'lantern' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'pastel_sparkle',
        count: 26,
        colors: ['#FDE68A', '#FBCFE8', '#A5F3FC', '#E9D5FF'],
        area: FULL_AREA,
      },
    ],
  },

  loja_magix: {
    flames: [
      { x: 245, y: 345, radius: 44, coreColor: '#FDE68A', outerColor: '#F472B6', sparkColor: '#FBCFE8', sparkCount: 3, riseHeight: 36, speed: 2.0, kind: 'crystal_glow' },
      { x: 1030, y: 295, radius: 46, coreColor: '#E0F2FE', outerColor: '#C084FC', sparkColor: '#E9D5FF', sparkCount: 4, riseHeight: 38, speed: 2.1, kind: 'crystal_glow' },
      { x: 640, y: 185, radius: 52, coreColor: '#FEF3C7', outerColor: '#F9A8D4', sparkColor: '#FDE68A', sparkCount: 4, riseHeight: 40, speed: 1.8, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'pastel_sparkle',
        count: 24,
        colors: ['#FBCFE8', '#FDE68A', '#BAE6FD', '#DDD6FE'],
        area: { x: 90, y: 120, w: 1100, h: 480 },
      },
    ],
  },

  patio_alfea: {
    flames: [
      { x: 330, y: 348, radius: 62, coreColor: '#E0F2FE', outerColor: '#F9A8D4', sparkColor: '#FDE68A', sparkCount: 5, riseHeight: 46, speed: 2.1, kind: 'crystal_glow' },
      { x: 950, y: 348, radius: 62, coreColor: '#E0F2FE', outerColor: '#F9A8D4', sparkColor: '#FDE68A', sparkCount: 5, riseHeight: 46, speed: 2.0, kind: 'crystal_glow' },
      { x: 530, y: 598, radius: 36, coreColor: '#FEF08A', outerColor: '#38BDF8', sparkColor: '#FBCFE8', sparkCount: 3, riseHeight: 28, speed: 2.2, kind: 'crystal_glow' },
      { x: 750, y: 598, radius: 36, coreColor: '#FEF08A', outerColor: '#38BDF8', sparkColor: '#FBCFE8', sparkCount: 3, riseHeight: 28, speed: 2.3, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'fairy_dust',
        count: 34,
        colors: ['#FDE047', '#F9A8D4', '#FEF08A', '#FBCFE8'],
        area: FULL_AREA,
      },
    ],
  },

  salao_alfea: {
    flames: [
      { x: 252, y: 165, radius: 36, coreColor: '#FBCFE8', outerColor: '#E879F9', sparkColor: '#F5D0FE', sparkCount: 2, riseHeight: 24, speed: 1.9, kind: 'crystal_glow' },
      { x: 425, y: 165, radius: 36, coreColor: '#FBCFE8', outerColor: '#E879F9', sparkColor: '#F5D0FE', sparkCount: 2, riseHeight: 24, speed: 2.1, kind: 'crystal_glow' },
      { x: 794, y: 165, radius: 36, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 3, riseHeight: 26, speed: 2.4, kind: 'flame' },
      { x: 966, y: 165, radius: 36, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 3, riseHeight: 26, speed: 2.3, kind: 'flame' },
      { x: 450, y: 212, radius: 38, coreColor: '#FDE68A', outerColor: '#EC4899', sparkColor: '#FBCFE8', sparkCount: 3, riseHeight: 30, speed: 1.9, kind: 'crystal_glow' },
      { x: 830, y: 212, radius: 38, coreColor: '#E0F2FE', outerColor: '#38BDF8', sparkColor: '#FDE68A', sparkCount: 3, riseHeight: 30, speed: 2.0, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [
      { x: 640, y: 404, rx: 108, ry: 74, color: '#FDE047', secondaryColor: '#F9A8D4', speed: 0.45, rings: 1, hasRunes: false },
    ],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'fairy_dust',
        count: 30,
        colors: ['#FDE047', '#F9A8D4', '#FEF08A', '#FBCFE8'],
        area: { x: 80, y: 80, w: 1120, h: 560 },
      },
    ],
  },

  escritorio_faragonda: {
    flames: [
      { x: 640, y: 165, radius: 60, coreColor: '#FEF08A', outerColor: '#F472B6', sparkColor: '#FDE68A', sparkCount: 4, riseHeight: 42, speed: 1.9, kind: 'crystal_glow' },
      { x: 420, y: 225, radius: 34, coreColor: '#FEF3C7', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 24, speed: 2.0, kind: 'lantern' },
      { x: 860, y: 225, radius: 34, coreColor: '#FEF3C7', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 24, speed: 2.0, kind: 'lantern' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'fairy_dust',
        count: 26,
        colors: ['#FDE047', '#F9A8D4', '#FEF08A', '#F5D0FE'],
        area: { x: 160, y: 110, w: 960, h: 520 },
      },
    ],
  },

  dormitorio_winx: {
    flames: [
      { x: 640, y: 195, radius: 56, coreColor: '#FEF08A', outerColor: '#F9A8D4', sparkColor: '#FBCFE8', sparkCount: 3, riseHeight: 34, speed: 1.7, kind: 'crystal_glow' },
      { x: 350, y: 220, radius: 36, coreColor: '#FBCFE8', outerColor: '#EC4899', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 26, speed: 1.8, kind: 'crystal_glow' },
      { x: 930, y: 220, radius: 36, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FBCFE8', sparkCount: 2, riseHeight: 26, speed: 1.9, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'fairy_dust',
        count: 24,
        colors: ['#FDE047', '#F9A8D4', '#FBCFE8', '#FEF3C7'],
        area: { x: 150, y: 140, w: 980, h: 460 },
      },
    ],
  },

  sala_pocoes_alfea: {
    flames: [
      // Caldeirão dourado central da Sala de Poções de Alfea (coordenada real da arte)
      {
        x: 714,
        y: 190,
        radius: 90,
        coreColor: '#FEF08A',
        outerColor: '#F59E0B',
        sparkColor: '#FDE047',
        sparkCount: 12,
        riseHeight: 92,
        speed: 3.1,
        kind: 'cauldron_gold',
      },
      // Orbes mágicos do pódio
      { x: 443, y: 174, radius: 34, coreColor: '#FBCFE8', outerColor: '#EC4899', sparkColor: '#F9A8D4', sparkCount: 3, riseHeight: 26, speed: 2.0, kind: 'crystal_glow' },
      { x: 856, y: 174, radius: 34, coreColor: '#BAE6FD', outerColor: '#38BDF8', sparkColor: '#E0F2FE', sparkCount: 3, riseHeight: 26, speed: 2.1, kind: 'crystal_glow' },
      { x: 560, y: 224, radius: 28, coreColor: '#BAE6FD', outerColor: '#0284C7', sparkColor: '#E0F2FE', sparkCount: 2, riseHeight: 22, speed: 1.9, kind: 'crystal_glow' },
      { x: 791, y: 224, radius: 28, coreColor: '#FEF08A', outerColor: '#F59E0B', sparkColor: '#FDE68A', sparkCount: 2, riseHeight: 22, speed: 2.0, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'fairy_dust',
        count: 26,
        colors: ['#FDE047', '#F9A8D4', '#FEF08A', '#86EFAC'],
        area: { x: 160, y: 80, w: 960, h: 560 },
      },
    ],
  },

  fonte_rubra: {
    flames: [
      { x: 1095, y: 240, radius: 44, coreColor: '#E0F2FE', outerColor: '#0284C7', sparkColor: '#67E8F9', sparkCount: 5, riseHeight: 36, speed: 3.4, kind: 'crystal_glow' },
      { x: 420, y: 178, radius: 36, coreColor: '#BAE6FD', outerColor: '#0EA5E9', sparkColor: '#67E8F9', sparkCount: 2, riseHeight: 24, speed: 2.1, kind: 'crystal_glow' },
      { x: 1052, y: 178, radius: 36, coreColor: '#BAE6FD', outerColor: '#0EA5E9', sparkColor: '#67E8F9', sparkCount: 2, riseHeight: 24, speed: 2.1, kind: 'crystal_glow' },
      { x: 345, y: 456, radius: 40, coreColor: '#BAE6FD', outerColor: '#0284C7', sparkColor: '#38BDF8', sparkCount: 3, riseHeight: 30, speed: 2.4, kind: 'crystal_glow' },
      { x: 935, y: 456, radius: 40, coreColor: '#BAE6FD', outerColor: '#0284C7', sparkColor: '#38BDF8', sparkCount: 3, riseHeight: 30, speed: 2.4, kind: 'crystal_glow' },
      { x: 316, y: 610, radius: 28, coreColor: '#E0F2FE', outerColor: '#0EA5E9', sparkColor: '#7DD3FC', sparkCount: 2, riseHeight: 18, speed: 1.8, kind: 'lantern' },
      { x: 964, y: 610, radius: 28, coreColor: '#E0F2FE', outerColor: '#0EA5E9', sparkColor: '#7DD3FC', sparkCount: 2, riseHeight: 18, speed: 1.8, kind: 'lantern' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [
      // Plataforma circular azul-ciano da nave dos Especialistas
      { x: 1044, y: 292, rx: 128, ry: 72, color: '#38BDF8', pulseSpeed: 2.6, scanline: true },
      // Anel tático sutil da arena central
      { x: 640, y: 416, rx: 112, ry: 72, color: '#67E8F9', pulseSpeed: 1.6, scanline: false },
    ],
    mistBands: [],
    particles: [
      {
        kind: 'cyber_mote',
        count: 18,
        colors: ['#38BDF8', '#67E8F9', '#BAE6FD'],
        area: FULL_AREA,
      },
    ],
  },

  interior_fonte_rubra: {
    flames: [
      { x: 282, y: 492, radius: 34, coreColor: '#E0F2FE', outerColor: '#0EA5E9', sparkColor: '#67E8F9', sparkCount: 3, riseHeight: 30, speed: 2.6, kind: 'crystal_glow' },
      { x: 360, y: 290, radius: 28, coreColor: '#E0F2FE', outerColor: '#0284C7', sparkColor: '#38BDF8', sparkCount: 2, riseHeight: 20, speed: 2.2, kind: 'crystal_glow' },
      { x: 920, y: 290, radius: 28, coreColor: '#E0F2FE', outerColor: '#0284C7', sparkColor: '#38BDF8', sparkCount: 2, riseHeight: 20, speed: 2.2, kind: 'crystal_glow' },
      { x: 72, y: 500, radius: 34, coreColor: '#BAE6FD', outerColor: '#0EA5E9', sparkColor: '#67E8F9', sparkCount: 3, riseHeight: 28, speed: 2.1, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [
      // Mesa holográfica azul-ciano central
      { x: 640, y: 388, rx: 94, ry: 56, color: '#38BDF8', pulseSpeed: 2.9, scanline: true },
      // Telas / painéis de comando superiores
      { x: 640, y: 102, rx: 58, ry: 30, color: '#22D3EE', pulseSpeed: 3.4, scanline: true },
      { x: 476, y: 126, rx: 44, ry: 22, color: '#38BDF8', pulseSpeed: 2.5, scanline: true },
      { x: 802, y: 126, rx: 44, ry: 22, color: '#38BDF8', pulseSpeed: 2.8, scanline: true },
      { x: 640, y: 152, rx: 146, ry: 22, color: '#0EA5E9', pulseSpeed: 2.1, scanline: false },
    ],
    mistBands: [],
    particles: [
      {
        kind: 'cyber_mote',
        count: 20,
        colors: ['#38BDF8', '#67E8F9', '#A5F3FC'],
        area: { x: 120, y: 80, w: 1040, h: 520 },
      },
    ],
  },

  floresta_negra: {
    flames: [
      // Cogumelos luminosos espalhados na mata/pântano
      { x: 325, y: 168, radius: 32, coreColor: '#67E8F9', outerColor: '#0284C7', sparkColor: '#A5F3FC', sparkCount: 2, riseHeight: 28, speed: 1.5, kind: 'crystal_glow' },
      { x: 500, y: 156, radius: 28, coreColor: '#67E8F9', outerColor: '#0891B2', sparkColor: '#A5F3FC', sparkCount: 2, riseHeight: 24, speed: 1.4, kind: 'crystal_glow' },
      { x: 758, y: 126, radius: 32, coreColor: '#E879F9', outerColor: '#7E22CE', sparkColor: '#D8B4FE', sparkCount: 2, riseHeight: 28, speed: 1.6, kind: 'crystal_glow' },
      { x: 312, y: 632, radius: 34, coreColor: '#E879F9', outerColor: '#7E22CE', sparkColor: '#D8B4FE', sparkCount: 2, riseHeight: 30, speed: 1.4, kind: 'crystal_glow' },
      { x: 1126, y: 205, radius: 30, coreColor: '#67E8F9', outerColor: '#0E7490', sparkColor: '#A5F3FC', sparkCount: 2, riseHeight: 24, speed: 1.5, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [
      // Névoa roxa translúcida deslizando lentamente sobre o pântano inferior e rio
      { y: 505, height: 118, xStart: -120, width: 1520, color: '#9333EA', speed: 14, opacity: 0.2 },
      { y: 575, height: 140, xStart: -180, width: 1640, color: '#6B21A8', speed: -10, opacity: 0.24 },
      { y: 220, height: 95, xStart: 860, width: 320, color: '#7E22CE', speed: 9, opacity: 0.14 },
      { y: 390, height: 145, xStart: 850, width: 340, color: '#A855F7', speed: -11, opacity: 0.17 },
    ],
    particles: [
      {
        kind: 'forest_spore',
        count: 34,
        colors: ['#67E8F9', '#C084FC', '#E879F9', '#A5F3FC', '#86EFAC'],
        area: FULL_AREA,
      },
    ],
  },

  torre_nebulosa: {
    flames: [
      // 10 braseiros roxos reais da entrada da Torre Nebulosa
      { x: 386, y: 224, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.3, kind: 'brazier_purple' },
      { x: 386, y: 326, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.1, kind: 'brazier_purple' },
      { x: 386, y: 464, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.4, kind: 'brazier_purple' },
      { x: 602, y: 260, radius: 54, coreColor: '#F5D0FE', outerColor: '#A855F7', sparkColor: '#F0ABFC', sparkCount: 6, riseHeight: 56, speed: 3.5, kind: 'brazier_purple' },
      { x: 884, y: 260, radius: 54, coreColor: '#F5D0FE', outerColor: '#A855F7', sparkColor: '#F0ABFC', sparkCount: 6, riseHeight: 56, speed: 3.2, kind: 'brazier_purple' },
      { x: 1104, y: 224, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.1, kind: 'brazier_purple' },
      { x: 1104, y: 326, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.3, kind: 'brazier_purple' },
      { x: 1104, y: 464, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.0, kind: 'brazier_purple' },
      { x: 662, y: 558, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.4, kind: 'brazier_purple' },
      { x: 844, y: 558, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 54, speed: 3.2, kind: 'brazier_purple' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [
      { y: 545, height: 155, xStart: -120, width: 1520, color: '#6B21A8', speed: 12, opacity: 0.22 },
    ],
    particles: [
      {
        kind: 'ember_drift',
        count: 18,
        colors: ['#E879F9', '#C084FC', '#F5D0FE'],
        area: FULL_AREA,
      },
    ],
    hasDistantLightning: true,
  },

  corredor_torre_nebulosa: {
    flames: [
      // Braseiros roxos e chamas esmeralda nas colunas do corredor orgânico
      { x: 96, y: 212, radius: 56, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 52, speed: 3.1, kind: 'brazier_purple' },
      { x: 106, y: 502, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 5, riseHeight: 46, speed: 2.8, kind: 'brazier_purple' },
      { x: 1202, y: 540, radius: 52, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 5, riseHeight: 46, speed: 2.9, kind: 'brazier_purple' },
      { x: 514, y: 165, radius: 46, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 5, riseHeight: 46, speed: 2.8, kind: 'cauldron_green' },
      { x: 766, y: 165, radius: 46, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 5, riseHeight: 46, speed: 2.9, kind: 'cauldron_green' },
      { x: 512, y: 594, radius: 42, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 4, riseHeight: 40, speed: 2.6, kind: 'cauldron_green' },
      { x: 768, y: 594, radius: 42, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 4, riseHeight: 40, speed: 2.7, kind: 'cauldron_green' },
      { x: 224, y: 185, radius: 34, coreColor: '#BBF7D0', outerColor: '#15803D', sparkColor: '#86EFAC', sparkCount: 3, riseHeight: 32, speed: 2.4, kind: 'cauldron_green' },
      { x: 1056, y: 185, radius: 34, coreColor: '#BBF7D0', outerColor: '#15803D', sparkColor: '#86EFAC', sparkCount: 3, riseHeight: 32, speed: 2.5, kind: 'cauldron_green' },
      { x: 1246, y: 338, radius: 42, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 4, riseHeight: 40, speed: 2.8, kind: 'cauldron_green' },
      { x: 1160, y: 315, radius: 66, coreColor: '#F5D0FE', outerColor: '#7C3AED', sparkColor: '#E879F9', sparkCount: 5, riseHeight: 54, speed: 2.4, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [
      { y: 595, height: 125, xStart: -120, width: 1520, color: '#7E22CE', speed: 10, opacity: 0.2 },
    ],
    particles: [
      {
        kind: 'forest_spore',
        count: 20,
        colors: ['#C084FC', '#4ADE80', '#E879F9', '#86EFAC'],
        area: FULL_AREA,
      },
    ],
  },

  coracao_torre_nebulosa: {
    flames: [
      // Cristal central gigante da Câmara do Coração
      {
        x: 640,
        y: 118,
        radius: 152,
        coreColor: '#F5D0FE',
        outerColor: '#9333EA',
        sparkColor: '#67E8F9',
        sparkCount: 14,
        riseHeight: 98,
        speed: 2.8,
        kind: 'crystal_glow',
      },
      // Braseiros roxos laterais
      { x: 222, y: 198, radius: 54, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 52, speed: 3.1, kind: 'brazier_purple' },
      { x: 1057, y: 198, radius: 54, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 6, riseHeight: 52, speed: 3.2, kind: 'brazier_purple' },
      { x: 1235, y: 290, radius: 48, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 5, riseHeight: 46, speed: 2.9, kind: 'brazier_purple' },
      { x: 72, y: 470, radius: 48, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 5, riseHeight: 46, speed: 3.0, kind: 'brazier_purple' },
      { x: 1216, y: 470, radius: 48, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 5, riseHeight: 46, speed: 3.1, kind: 'brazier_purple' },
      // Portal esquerdo
      { x: 88, y: 345, radius: 64, coreColor: '#F5D0FE', outerColor: '#7C3AED', sparkColor: '#C084FC', sparkCount: 5, riseHeight: 54, speed: 2.6, kind: 'crystal_glow' },
    ],
    neonRects: [],
    arcaneRings: [
      // Anéis arcanos girando sobre o selo lunar no chão da Câmara do Coração
      {
        x: 640,
        y: 396,
        rx: 204,
        ry: 96,
        color: '#C084FC',
        secondaryColor: '#4ADE80',
        speed: 0.72,
        rings: 3,
        hasRunes: true,
      },
      // Halo horizontal no pedestal do cristal central
      {
        x: 640,
        y: 186,
        rx: 112,
        ry: 32,
        color: '#E879F9',
        secondaryColor: '#34D399',
        speed: -1.15,
        rings: 2,
        hasRunes: false,
      },
    ],
    holoPanels: [],
    mistBands: [
      { y: 585, height: 135, xStart: -120, width: 1520, color: '#6B21A8', speed: 12, opacity: 0.22 },
    ],
    particles: [
      {
        kind: 'forest_spore',
        count: 26,
        colors: ['#E879F9', '#4ADE80', '#C084FC', '#F5D0FE'],
        area: FULL_AREA,
      },
    ],
  },

  laboratorio_torre_nebulosa: {
    flames: [
      // Caldeirão verde borbulhante central da Torre Nebulosa
      {
        x: 640,
        y: 132,
        radius: 108,
        coreColor: '#D9F99D',
        outerColor: '#16A34A',
        sparkColor: '#4ADE80',
        sparkCount: 16,
        riseHeight: 118,
        speed: 3.0,
        kind: 'cauldron_green',
      },
      // Orbes roxos flanqueando o caldeirão
      { x: 548, y: 125, radius: 42, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 4, riseHeight: 34, speed: 2.6, kind: 'brazier_purple' },
      { x: 732, y: 125, radius: 42, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 4, riseHeight: 34, speed: 2.7, kind: 'brazier_purple' },
      // Braseiros e cristais roxos do laboratório
      { x: 74, y: 172, radius: 46, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 4, riseHeight: 40, speed: 2.8, kind: 'brazier_purple' },
      { x: 1205, y: 172, radius: 46, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 4, riseHeight: 40, speed: 2.9, kind: 'brazier_purple' },
      { x: 58, y: 530, radius: 44, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 4, riseHeight: 38, speed: 2.6, kind: 'brazier_purple' },
      { x: 1222, y: 530, radius: 44, coreColor: '#F5D0FE', outerColor: '#9333EA', sparkColor: '#E879F9', sparkCount: 4, riseHeight: 38, speed: 2.7, kind: 'brazier_purple' },
      // Velas nas mesas e tubos verdes laterais
      { x: 142, y: 182, radius: 28, coreColor: '#F5D0FE', outerColor: '#A855F7', sparkColor: '#E879F9', sparkCount: 2, riseHeight: 24, speed: 3.1, kind: 'brazier_purple' },
      { x: 996, y: 186, radius: 28, coreColor: '#F5D0FE', outerColor: '#A855F7', sparkColor: '#E879F9', sparkCount: 2, riseHeight: 24, speed: 3.0, kind: 'brazier_purple' },
      { x: 46, y: 338, radius: 48, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 4, riseHeight: 54, speed: 2.0, kind: 'cauldron_green' },
      { x: 1234, y: 338, radius: 48, coreColor: '#BBF7D0', outerColor: '#16A34A', sparkColor: '#4ADE80', sparkCount: 4, riseHeight: 54, speed: 2.1, kind: 'cauldron_green' },
      { x: 502, y: 598, radius: 34, coreColor: '#BBF7D0', outerColor: '#15803D', sparkColor: '#4ADE80', sparkCount: 2, riseHeight: 26, speed: 2.2, kind: 'cauldron_green' },
      { x: 778, y: 598, radius: 34, coreColor: '#BBF7D0', outerColor: '#15803D', sparkColor: '#4ADE80', sparkCount: 2, riseHeight: 26, speed: 2.2, kind: 'cauldron_green' },
    ],
    neonRects: [],
    arcaneRings: [],
    holoPanels: [],
    mistBands: [],
    particles: [
      {
        kind: 'forest_spore',
        count: 22,
        colors: ['#4ADE80', '#C084FC', '#D9F99D', '#E879F9'],
        area: FULL_AREA,
      },
    ],
  },
};

function hashSeed(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Draws pulsing flame halos, cauldron bubbles, rising sparks, neon facade glow,
 * holographic table/panel pulses, arcane floor rings, and drifting swamp mist.
 */
export function drawFlameGlow(
  ctx: CanvasRenderingContext2D,
  em: FlameEmitterSpec,
  t: number,
  seedOffset = 0
): void {
  const flicker =
    0.76 +
    0.16 * Math.sin(t * em.speed * 3.1 + seedOffset) +
    0.08 * Math.sin(t * em.speed * 7.4 + seedOffset * 1.9);

  ctx.save();
  const grad = ctx.createRadialGradient(em.x, em.y, 2, em.x, em.y, em.radius * (0.94 + flicker * 0.1));
  const baseAlpha = em.kind === 'lantern' ? 0.24 : em.kind === 'crystal_glow' ? 0.3 : 0.42;
  grad.addColorStop(0, hexToRgba(em.coreColor, baseAlpha * flicker));
  grad.addColorStop(0.45, hexToRgba(em.outerColor, baseAlpha * 0.56 * flicker));
  grad.addColorStop(1, hexToRgba(em.outerColor, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(em.x, em.y, em.radius * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFlameSparks(
  ctx: CanvasRenderingContext2D,
  em: FlameEmitterSpec,
  t: number,
  seedOffset = 0
): void {
  if (em.sparkCount <= 0) return;
  ctx.save();
  for (let i = 0; i < em.sparkCount; i++) {
    const h = hashSeed(seedOffset + i * 19.3);
    const speedScale = 0.55 + h * 0.65;
    const progress = (t * 0.48 * em.speed * speedScale * 0.5 + h) % 1;
    const spread = em.kind === 'cauldron_green' || em.kind === 'cauldron_gold' ? 28 : em.kind === 'crystal_glow' ? 32 : 16;
    const sway = Math.sin(t * 2.8 + i * 1.7 + seedOffset) * (6 + h * 8);
    const px = em.x + (h - 0.5) * spread * 2 + sway;
    const py = em.y - progress * em.riseHeight;
    const alpha = Math.sin(progress * Math.PI) * 0.85;

    if ((em.kind === 'cauldron_green' || em.kind === 'cauldron_gold') && i % 3 === 0) {
      // Bubbling cauldron rings rising from brew surface
      const r = 2.5 + progress * 5.2;
      ctx.strokeStyle = hexToRgba(em.sparkColor, alpha * 0.72);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const size = em.kind === 'lantern' ? 1.8 : 2.1 + (1 - progress) * 2.2;
      ctx.fillStyle = hexToRgba(i % 2 === 0 ? em.sparkColor : em.coreColor, alpha);
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 255;
  const g = parseInt(clean.slice(2, 4), 16) || 255;
  const b = parseInt(clean.slice(4, 6), 16) || 255;
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

/**
 * Background ambient layer (drawn right over the painted scene and UNDER characters/wayfinder).
 * Renders ground glows, arcane floor circles, holographic table/console pulses, neon facade aura, and distant lightning.
 */
export function drawAmbientVfxBack(
  ctx: CanvasRenderingContext2D,
  mapId: OverworldMapId,
  t: number
): void {
  const spec = OVERWORLD_AMBIENT_VFX[mapId];
  if (!spec) return;

  // 1) Distant violet cloud lightning flash behind Cloud Tower parapet
  if (spec.hasDistantLightning) {
    const cycle = t % 7.5;
    if (cycle > 5.8 && cycle < 6.18) {
      const flash = Math.sin(((cycle - 5.8) / 0.38) * Math.PI);
      ctx.save();
      ctx.fillStyle = `rgba(216, 180, 254, ${(flash * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, OVERWORLD_LOGICAL_W, 240);
      ctx.restore();
    }
  }

  // 2) Arcane floor energy rings (Heart Chamber, Alfea Hall emblem, Tokyo Portal circle)
  for (const ring of spec.arcaneRings) {
    ctx.save();
    ctx.translate(ring.x, ring.y);
    const pulse = 0.52 + 0.32 * Math.sin(t * 2.2);

    const floorGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, ring.rx);
    floorGlow.addColorStop(0, hexToRgba(ring.color, 0.22 * pulse));
    floorGlow.addColorStop(0.65, hexToRgba(ring.secondaryColor, 0.1 * pulse));
    floorGlow.addColorStop(1, hexToRgba(ring.color, 0));
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.rx * 1.12, ring.ry * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 0; r < ring.rings; r++) {
      const frac = 1 - r * 0.24;
      const rx = ring.rx * frac;
      const ry = ring.ry * frac;
      const rot = t * ring.speed * (r % 2 === 0 ? 1 : -1.35);
      ctx.strokeStyle = hexToRgba(r % 2 === 0 ? ring.color : ring.secondaryColor, 0.42 + pulse * 0.28);
      ctx.lineWidth = r === 0 ? 2.4 : 1.6;
      ctx.setLineDash(r === 0 ? [18, 10] : [10, 12]);
      ctx.lineDashOffset = -rot * 45;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (ring.hasRunes && r === 0) {
        ctx.setLineDash([]);
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2 + rot * 0.65;
          const kx = Math.cos(ang) * rx;
          const ky = Math.sin(ang) * ry;
          ctx.fillStyle = hexToRgba(k % 2 === 0 ? '#F5D0FE' : '#86EFAC', 0.68 * pulse);
          ctx.beginPath();
          ctx.arc(kx, ky, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // 3) Holographic cyan panels & table pulse (Fonte Rubra)
  for (const hp of spec.holoPanels) {
    const pulse = 0.62 + 0.34 * Math.sin(t * hp.pulseSpeed);
    ctx.save();
    ctx.translate(hp.x, hp.y);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, hp.rx * 1.15);
    g.addColorStop(0, hexToRgba('#E0F2FE', 0.32 * pulse));
    g.addColorStop(0.55, hexToRgba(hp.color, 0.24 * pulse));
    g.addColorStop(1, hexToRgba(hp.color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, hp.rx * 1.18, hp.ry * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hexToRgba('#A5F3FC', 0.36 + pulse * 0.26);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, hp.rx * (0.72 + (pulse - 0.5) * 0.08), hp.ry * (0.72 + (pulse - 0.5) * 0.08), 0, 0, Math.PI * 2);
    ctx.stroke();

    if (hp.scanline) {
      const scanFrac = (t * 0.85) % 1;
      const sy = -hp.ry * 0.72 + scanFrac * hp.ry * 1.44;
      const halfSpan = Math.sqrt(Math.max(0, 1 - (sy / Math.max(1, hp.ry * 0.82)) ** 2)) * hp.rx * 0.8;
      if (halfSpan > 4) {
        ctx.strokeStyle = hexToRgba('#E0F2FE', 0.5 * (1 - Math.abs(scanFrac - 0.5) * 1.6));
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-halfSpan, sy);
        ctx.lineTo(halfSpan, sy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 4) Pulsing neon glow on Crown Arcade facade (Ruas de Juuban)
  for (let i = 0; i < spec.neonRects.length; i++) {
    const nr = spec.neonRects[i];
    const pulse = 0.58 + 0.4 * Math.sin(t * nr.pulseSpeed + i * 1.2);
    const cx = nr.x + nr.w / 2;
    const cy = nr.y + nr.h / 2;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(nr.w, nr.h) * 0.78);
    g.addColorStop(0, hexToRgba(nr.color, 0.34 * pulse));
    g.addColorStop(0.55, hexToRgba(nr.secondaryColor ?? nr.color, 0.16 * pulse));
    g.addColorStop(1, hexToRgba(nr.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(nr.x - 42, nr.y - 42, nr.w + 84, nr.h + 84);

    ctx.strokeStyle = hexToRgba(nr.color, 0.48 + pulse * 0.34);
    ctx.lineWidth = 2.2;
    ctx.strokeRect(nr.x, nr.y, nr.w, nr.h);
    ctx.restore();
  }

  // 5) Warm/magic flame & crystal radial light halos
  spec.flames.forEach((em, idx) => {
    drawFlameGlow(ctx, em, t, idx * 7.3);
  });
}

/**
 * Foreground ambient layer (drawn OVER characters, kept airy & translucent so HUD/Wayfinder stay crisp).
 * Renders drifting swamp mist, rising sparks/bubbles, fairy dust, pastel sparkles, sakura petals, and glowing spores.
 */
export function drawAmbientVfxFront(
  ctx: CanvasRenderingContext2D,
  mapId: OverworldMapId,
  t: number
): void {
  const spec = OVERWORLD_AMBIENT_VFX[mapId];
  if (!spec) return;

  // 1) Translucent drifting mist over swamps / dark edges
  for (let i = 0; i < spec.mistBands.length; i++) {
    const m = spec.mistBands[i];
    ctx.save();
    const offset = ((t * m.speed) % 240) - 120;
    const puffs = 5;
    for (let p = 0; p < puffs; p++) {
      const px = m.xStart + (p / puffs) * m.width + offset + Math.sin(t * 0.5 + p + i) * 38;
      const py = m.y + m.height * 0.5 + Math.cos(t * 0.4 + p * 1.4) * 12;
      const rx = m.width / puffs * 0.82;
      const ry = m.height * 0.62;
      const g = ctx.createRadialGradient(px, py, 10, px, py, Math.max(rx, ry));
      g.addColorStop(0, hexToRgba(m.color, m.opacity));
      g.addColorStop(1, hexToRgba(m.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2) Rising sparks & cauldron bubbles
  spec.flames.forEach((em, idx) => {
    drawFlameSparks(ctx, em, t, idx * 7.3);
  });

  // 3) Atmospheric particles per environment
  for (let fIdx = 0; fIdx < spec.particles.length; fIdx++) {
    const field = spec.particles[fIdx];
    const area = field.area ?? FULL_AREA;
    ctx.save();
    for (let i = 0; i < field.count; i++) {
      const s1 = hashSeed(fIdx * 101 + i * 13.7);
      const s2 = hashSeed(fIdx * 101 + i * 29.1);
      const s3 = hashSeed(fIdx * 101 + i * 47.3);
      const color = field.colors[i % field.colors.length];

      if (field.kind === 'sakura_petal') {
        const px = area.x + (((s1 * area.w) + t * (26 + s2 * 22) + Math.sin(t * 1.3 + i) * 28) % area.w);
        const py = area.y + (((s2 * area.h) + t * (24 + s3 * 18)) % area.h);
        const rot = t * (1.2 + s3 * 1.6) + i;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = hexToRgba(color, 0.72);
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.4, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (field.kind === 'fairy_dust' || field.kind === 'pastel_sparkle') {
        const twinkle = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (2.2 + s3 * 2.4) + i * 2.1), 2);
        const px = area.x + ((s1 * area.w + t * (6 + s2 * 9) * (i % 2 === 0 ? 1 : -1) + area.w) % area.w);
        const py = area.y + ((s2 * area.h - t * (8 + s3 * 11) + area.h * 100) % area.h);
        const r = 1.6 + s3 * 2.4;
        ctx.fillStyle = hexToRgba(color, twinkle * (field.kind === 'fairy_dust' ? 0.78 : 0.68));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        if (twinkle > 0.78) {
          ctx.strokeStyle = hexToRgba('#FFFFFF', twinkle * 0.75);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px - r * 2.1, py);
          ctx.lineTo(px + r * 2.1, py);
          ctx.moveTo(px, py - r * 2.1);
          ctx.lineTo(px, py + r * 2.1);
          ctx.stroke();
        }
      } else if (field.kind === 'forest_spore') {
        const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * (1.8 + s3 * 2.1) + i * 1.9));
        const px = area.x + ((s1 * area.w + Math.sin(t * 0.6 + i) * 44 + t * (5 + s2 * 6)) % area.w);
        const py = area.y + ((s2 * area.h - t * (7 + s3 * 8) + area.h * 100) % area.h);
        const r = 2 + s3 * 2.4;
        ctx.fillStyle = hexToRgba(color, pulse * 0.32);
        ctx.beginPath();
        ctx.arc(px, py, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexToRgba(color, pulse * 0.85);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (field.kind === 'cyber_mote') {
        const px = area.x + ((s1 * area.w + Math.cos(t * 0.9 + i) * 18) % area.w);
        const py = area.y + ((s2 * area.h - t * (14 + s3 * 16) + area.h * 100) % area.h);
        const alpha = 0.35 + 0.45 * Math.sin(t * 3.1 + i * 1.3);
        ctx.fillStyle = hexToRgba(color, alpha);
        ctx.fillRect(px, py, 2.5, 6);
      } else {
        // ember_drift
        const px = area.x + ((s1 * area.w + Math.sin(t * 1.6 + i * 2) * 26 + t * 8) % area.w);
        const py = area.y + ((s2 * area.h - t * (22 + s3 * 24) + area.h * 100) % area.h);
        const alpha = 0.35 + 0.55 * Math.sin(t * 3.6 + i);
        ctx.fillStyle = hexToRgba(color, alpha);
        ctx.beginPath();
        ctx.arc(px, py, 2.1 + s3 * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
