import type { ActiveStatusEffect, StatusEffectId } from './types';

export interface StatusBadgeCanvasMeta {
  code: string;
  bg: string;
  border: string;
  color: string;
  label: string;
}

const BADGE_MAP: Partial<Record<StatusEffectId, StatusBadgeCanvasMeta>> = {
  burn: { code: '🔥', bg: '#45120B', border: '#FB923C', color: '#FED7AA', label: 'Queimadura' },
  magic_silence: { code: '🔇', bg: '#2E1042', border: '#C084FC', color: '#F3E8FF', label: 'Silêncio' },
  seal_mag: { code: '🔒', bg: '#3B1538', border: '#F472B6', color: '#FCE7F3', label: 'Selamento' },
  paralyzed: { code: '⚡', bg: '#3F2D06', border: '#FACC15', color: '#FEF08A', label: 'Atordoado' },
  freeze: { code: '❄', bg: '#0B2F4A', border: '#38BDF8', color: '#E0F2FE', label: 'Congelado' },
  frozen_slow: { code: '❄', bg: '#0B2F4A', border: '#67E8F9', color: '#CFFAFE', label: 'Lentidão' },
  cosmic_slow: { code: '⏳', bg: '#1E1B4B', border: '#818CF8', color: '#E0E7FF', label: 'Lentidão' },
  root: { code: '🌿', bg: '#0B2E1C', border: '#4ADE80', color: '#DCFCE7', label: 'Enraizado' },
  rooted: { code: '🌿', bg: '#0B2E1C', border: '#4ADE80', color: '#DCFCE7', label: 'Enraizado' },
  snared: { code: '🌿', bg: '#0B2E1C', border: '#4ADE80', color: '#DCFCE7', label: 'Preso' },
  crystal_prison: { code: '◆', bg: '#1E1B4B', border: '#C084FC', color: '#F3E8FF', label: 'Cristal Negro' },
  love_chain: { code: '⛓', bg: '#3F2D06', border: '#FACC15', color: '#FEF08A', label: 'Acorrentado' },
  silenced: { code: '🔇', bg: '#2E1042', border: '#C084FC', color: '#F3E8FF', label: 'Silêncio' },
  stunned: { code: '⚡', bg: '#3F2D06', border: '#FACC15', color: '#FEF08A', label: 'Atordoado' },
  frozen: { code: '❄', bg: '#0B2F4A', border: '#38BDF8', color: '#E0F2FE', label: 'Congelado' },
  blind: { code: '◌', bg: '#3A112D', border: '#F472B6', color: '#FCE7F3', label: 'Cegueira' },
  blinded: { code: '◌', bg: '#3A112D', border: '#F472B6', color: '#FCE7F3', label: 'Cegueira' },
  illusion_blind: { code: '◌', bg: '#3A112D', border: '#E879F9', color: '#FAE8FF', label: 'Ilusão' },
  confusion: { code: '?', bg: '#3B1D3E', border: '#E879F9', color: '#FAE8FF', label: 'Confusão' },
  hypnosis: { code: '◎', bg: '#31134D', border: '#C084FC', color: '#F3E8FF', label: 'Hipnose' },
  poison: { code: '☠', bg: '#1A2E05', border: '#A3E635', color: '#ECFCCB', label: 'Veneno' },
  mp_drain: { code: '✦', bg: '#3B0764', border: '#C084FC', color: '#F3E8FF', label: 'Dreno MP' },
  armor_break: { code: '▼', bg: '#45121B', border: '#FB7185', color: '#FFE4E6', label: 'DEF-' },
  def_down_20: { code: '▼', bg: '#45121B', border: '#FB7185', color: '#FFE4E6', label: 'DEF-' },
  def_res_down_20: { code: '▼', bg: '#45121B', border: '#F43F5E', color: '#FFE4E6', label: 'DEF/RES-' },
  atk_down_20: { code: '▼', bg: '#3B0764', border: '#C084FC', color: '#F3E8FF', label: 'ATQ-' },
  mov_down_2: { code: '◆', bg: '#1E1B4B', border: '#A78BFA', color: '#EDE9FE', label: 'MOV-2' },
  cosmic_shield: { code: '◆', bg: '#2E2308', border: '#FDE047', color: '#FEF9C3', label: 'Escudo' },
  cosmic_aegis: { code: '◆', bg: '#2E2308', border: '#FACC15', color: '#FEF9C3', label: 'Égide' },
  fire_shield: { code: '◆', bg: '#451A03', border: '#FB923C', color: '#FFEDD5', label: 'Escudo Ígneo' },
  water_barrier: { code: '◆', bg: '#082F49', border: '#38BDF8', color: '#E0F2FE', label: 'Barreira' },
  crystal_armor: { code: '◆', bg: '#0C4A6E', border: '#7DD3FC', color: '#E0F2FE', label: 'Armadura' },
  passion_crit: { code: '★', bg: '#431407', border: '#FACC15', color: '#FEF08A', label: 'Crít+' },
  melody_harmony: { code: '♪', bg: '#052E16', border: '#34D399', color: '#D1FAE5', label: 'Harmonia' },
  overcharged: { code: '⚡', bg: '#1A2E05', border: '#A3E635', color: '#ECFCCB', label: 'Carga' },
  storm_charge: { code: '⚡', bg: '#1A2E05', border: '#FACC15', color: '#FEF9C3', label: 'Tempestade' },
  regen: { code: '+', bg: '#064E3B', border: '#34D399', color: '#D1FAE5', label: 'Regen' },
};

export function getStatusBadgeCanvasMeta(id: StatusEffectId): StatusBadgeCanvasMeta {
  return (
    BADGE_MAP[id] ?? {
      code: '•',
      bg: '#1E1B4B',
      border: '#A78BFA',
      color: '#EDE9FE',
      label: id,
    }
  );
}

/**
 * Draws up to 3 compact circular status icons right above/beside a unit HP bar on canvas.
 */
export function drawUnitStatusBadgesCanvas(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  statusEffects: ActiveStatusEffect[] | undefined,
  stunned?: boolean
): void {
  const list: StatusBadgeCanvasMeta[] = [];
  if (stunned && !statusEffects?.some((s) => s.id === 'paralyzed' || s.id === 'freeze')) {
    list.push(getStatusBadgeCanvasMeta('paralyzed'));
  }
  if (statusEffects) {
    for (const s of statusEffects) {
      if (list.length >= 3) break;
      list.push(getStatusBadgeCanvasMeta(s.id));
    }
  }
  if (list.length === 0) return;

  const size = 14;
  const gap = 3;
  const totalW = list.length * size + (list.length - 1) * gap;
  let sx = centerX - totalW / 2;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 9.5px system-ui, sans-serif';
  for (const badge of list) {
    const cx = sx + size / 2;
    const cy = topY + size / 2;
    ctx.fillStyle = badge.bg;
    ctx.strokeStyle = badge.border;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = badge.color;
    ctx.fillText(badge.code, cx, cy + 0.5);
    sx += size + gap;
  }
  ctx.restore();
}
