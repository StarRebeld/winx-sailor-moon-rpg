import {
  getArtifactAccuracyBonusPct,
  getArtifactEvasionBonusPct,
} from './artifacts';
import { computeKnockbackDestination } from './tacticalLogic';
import type {
  ActiveStatusEffect,
  GridPoint,
  MapConfig,
  Skill,
  SkillStatusEffectConfig,
  StatusEffectId,
  Unit,
} from './types';

export type TrappedVisualKind = 'vines' | 'crystals' | 'chains';

const ROOT_STATUS_IDS = new Set<StatusEffectId>([
  'root',
  'rooted',
  'snared',
  'love_chain',
  'crystal_prison',
]);

const SILENCE_STATUS_IDS = new Set<StatusEffectId>([
  'magic_silence',
  'silenced',
  'seal_mag',
]);

const STUN_OR_FREEZE_STATUS_IDS = new Set<StatusEffectId>([
  'paralyzed',
  'freeze',
  'stunned',
  'frozen',
]);

const BLIND_STATUS_IDS = new Set<StatusEffectId>([
  'blind',
  'blinded',
]);

const DEBUFF_CLEANSE_IDS = new Set<StatusEffectId>([
  'burn',
  'poison',
  'mp_drain',
  'magic_silence',
  'silenced',
  'seal_mag',
  'paralyzed',
  'freeze',
  'stunned',
  'frozen',
  'root',
  'rooted',
  'snared',
  'love_chain',
  'crystal_prison',
  'blind',
  'blinded',
  'illusion_blind',
  'hypnosis',
  'confusion',
  'cosmic_slow',
  'frozen_slow',
  'armor_break',
  'bubble_mist',
  'system_overload',
  'fragile_resonance',
  'cursed_constellation',
  'def_down_20',
  'def_res_down_20',
  'atk_down_20',
  'mov_down_2',
  'pumpkin_curse',
]);

/**
 * Retorna true quando a unidade está presa por vinhas, correntes ou Prisão de Cristal
 * (MOV = 0 real: tanto o jogador quanto a IA inimiga são impedidos de deslocá-la).
 */
export function isUnitRooted(unit: Pick<Unit, 'statusEffects'>): boolean {
  return Boolean(unit.statusEffects?.some((st) => ROOT_STATUS_IDS.has(st.id)));
}

/**
 * Retorna true quando a unidade está sob Silêncio / Selamento Mágico
 * (bloqueia todas as 4 skills mágicas com custo de MP, mantendo Ataque Básico 0 MP e movimento).
 */
export function isUnitSilenced(unit: Pick<Unit, 'statusEffects'>): boolean {
  return Boolean(unit.statusEffects?.some((st) => SILENCE_STATUS_IDS.has(st.id)));
}

/**
 * Retorna true quando a unidade está atordoada, paralisada ou congelada
 * (pula integralmente movimento e ação neste turno).
 */
export function isUnitStunnedOrFrozen(
  unit: Pick<Unit, 'statusEffects' | 'stunned'>
): boolean {
  if (unit.stunned) return true;
  return Boolean(
    unit.statusEffects?.some((st) => STUN_OR_FREEZE_STATUS_IDS.has(st.id))
  );
}

/**
 * Rótulo flutuante apropriado para quando a unidade perde o turno por CC.
 */
export function getStunSkipLabel(
  unit: Pick<Unit, 'statusEffects' | 'stunned'>
): 'CONGELADO!' | 'ATORDOADO!' {
  if (unit.statusEffects?.some((st) => st.id === 'freeze' || st.id === 'frozen')) {
    return 'CONGELADO!';
  }
  return 'ATORDOADO!';
}

/**
 * Retorna true quando a unidade sofre Cegueira forte (-60% precisão) ou efeito de ilusão/hipnose.
 */
export function isUnitBlinded(unit: Pick<Unit, 'statusEffects'>): boolean {
  return Boolean(
    unit.statusEffects?.some(
      (st) =>
        BLIND_STATUS_IDS.has(st.id) ||
        st.id === 'illusion_blind' ||
        st.id === 'hypnosis'
    )
  );
}

/**
 * Define o indicador visual desenhado nos pés da unidade presa no grid 10×6.
 */
export function getUnitTrappedVisualKind(
  unit: Pick<Unit, 'statusEffects'>
): TrappedVisualKind | null {
  const effects = unit.statusEffects;
  if (!effects || effects.length === 0) return null;
  if (effects.some((st) => st.id === 'crystal_prison')) return 'crystals';
  if (
    effects.some(
      (st) =>
        st.id === 'love_chain' ||
        (st.id === 'root' && /acorrent|corrente/i.test(st.label))
    )
  ) {
    return 'chains';
  }
  if (
    effects.some(
      (st) => st.id === 'root' || st.id === 'rooted' || st.id === 'snared'
    )
  ) {
    return 'vines';
  }
  return null;
}

/**
 * Verifica se a unidade pode usar uma habilidade (nível, MP, silêncio e atordoamento).
 * Ataques básicos (0 MP) permanecem sempre utilizáveis sob Silêncio Mágico.
 */
export function canUnitUseSkill(
  unit: Pick<Unit, 'mp' | 'level' | 'statusEffects' | 'stunned'>,
  skill: Skill | null
): { allowed: boolean; reason?: 'stunned' | 'silenced' | 'locked' | 'no_mp' } {
  if (isUnitStunnedOrFrozen(unit)) {
    return { allowed: false, reason: 'stunned' };
  }
  if (!skill) {
    return { allowed: true };
  }
  if (typeof skill.unlockLevel === 'number' && (unit.level ?? 99) < skill.unlockLevel) {
    return { allowed: false, reason: 'locked' };
  }
  if (skill.mpCost > 0 && isUnitSilenced(unit)) {
    return { allowed: false, reason: 'silenced' };
  }
  if (unit.mp < skill.mpCost) {
    return { allowed: false, reason: 'no_mp' };
  }
  return { allowed: true };
}

/**
 * Calcula a precisão real de um golpe/habilidade considerando:
 * - Cegueira ('blind' / 'blinded'): -60% de precisão (40% acerto base)
 * - Hipnose ('hypnosis'): -30% de precisão
 * - Ilusão ('illusion_blind'): -25% de precisão
 * - Evasão de Espelhos Ilusórios ('mirror_evasion'): -25%
 * - Bônus/Evasão de artefatos equipados
 */
export function computeUnitHitChancePct(
  attacker: Pick<Unit, 'statusEffects' | 'equippedArtifactId'>,
  kind: 'melee' | 'skill',
  skill?: Skill,
  target?: Pick<Unit, 'statusEffects' | 'equippedArtifactId'>
): number {
  if (kind === 'skill' && skill?.guaranteedHit) return 100;
  let chance = 100;
  if (attacker.statusEffects?.some((st) => BLIND_STATUS_IDS.has(st.id))) {
    chance -= 60;
  } else if (attacker.statusEffects?.some((st) => st.id === 'hypnosis')) {
    chance -= 30;
  } else if (attacker.statusEffects?.some((st) => st.id === 'illusion_blind')) {
    chance -= 25;
  }
  chance += getArtifactAccuracyBonusPct(attacker.equippedArtifactId);
  if (target?.statusEffects?.some((st) => st.id === 'mirror_evasion')) {
    chance -= 25;
  }
  chance -= getArtifactEvasionBonusPct(target?.equippedArtifactId);
  return Math.max(5, Math.min(100, chance));
}

export function rollAttackHits(
  attacker: Pick<Unit, 'statusEffects' | 'equippedArtifactId'>,
  kind: 'melee' | 'skill',
  skill?: Skill,
  target?: Pick<Unit, 'statusEffects' | 'equippedArtifactId'>,
  rng: () => number = Math.random
): { hit: boolean; chancePct: number } {
  const chancePct = computeUnitHitChancePct(attacker, kind, skill, target);
  if (chancePct >= 100) return { hit: true, chancePct: 100 };
  return { hit: rng() * 100 < chancePct, chancePct };
}

export interface TurnStartEffectEvent {
  kind: 'burn' | 'poison' | 'mp_drain' | 'regen';
  amount: number;
  label: string;
  color: string;
}

/**
 * Calcula dano contínuo (Queimadura / Veneno), dreno de MP e Regeneração
 * aplicados no início do turno real da unidade (aliada ou inimiga).
 */
export function resolveTurnStartStatusEffects(
  unit: Pick<Unit, 'hp' | 'maxHp' | 'mp' | 'maxMp' | 'statusEffects'>
): {
  hpDamage: number;
  mpDrain: number;
  hpHeal: number;
  events: TurnStartEffectEvent[];
} {
  let hpDamage = 0;
  let mpDrain = 0;
  let hpHeal = 0;
  const events: TurnStartEffectEvent[] = [];
  const effects = unit.statusEffects ?? [];

  if (effects.some((s) => s.id === 'burn')) {
    const amt = Math.max(8, Math.round(unit.maxHp * 0.1));
    hpDamage += amt;
    events.push({ kind: 'burn', amount: amt, label: `-${amt} QUEIM`, color: '#FB923C' });
  }
  if (effects.some((s) => s.id === 'poison')) {
    const amt = Math.max(6, Math.round(unit.maxHp * 0.08));
    hpDamage += amt;
    events.push({ kind: 'poison', amount: amt, label: `-${amt} VENENO`, color: '#A3E635' });
  }
  if (effects.some((s) => s.id === 'mp_drain') && unit.mp > 0) {
    const amt = Math.min(unit.mp, Math.max(8, Math.round(unit.maxMp * 0.12)));
    mpDrain += amt;
    events.push({ kind: 'mp_drain', amount: amt, label: `-${amt} MP`, color: '#C084FC' });
  }
  if (effects.some((s) => s.id === 'regen') && unit.hp > 0 && unit.hp < unit.maxHp) {
    const amt = Math.min(unit.maxHp - unit.hp, 12);
    if (amt > 0) {
      hpHeal += amt;
      events.push({ kind: 'regen', amount: amt, label: `+${amt} REGEN`, color: '#4ADE80' });
    }
  }

  return { hpDamage, mpDrain, hpHeal, events };
}

/**
 * Aplica um status effect em uma unidade (incluindo flag `stunned` real para CC de perda de turno).
 */
export function applyStatusToUnit(
  unit: Unit,
  cfg: Pick<SkillStatusEffectConfig, 'id' | 'label' | 'kind' | 'turns'>
): { statusEffects: ActiveStatusEffect[]; stunned: boolean } {
  const nextList = [
    ...(unit.statusEffects ?? []).filter((s) => s.id !== cfg.id),
    {
      id: cfg.id,
      label: cfg.label,
      kind: cfg.kind,
      turnsRemaining: cfg.turns,
    },
  ];
  const isStun = STUN_OR_FREEZE_STATUS_IDS.has(cfg.id);
  return {
    statusEffects: nextList,
    stunned: Boolean(unit.stunned) || isStun,
  };
}

/**
 * Remove todos os debuffs e status de controle (usado por cura purificadora / amuletos).
 */
export function cleanseUnitDebuffs(unit: Unit): {
  statusEffects: ActiveStatusEffect[];
  stunned: boolean;
  removedCount: number;
} {
  const prev = unit.statusEffects ?? [];
  const remaining = prev.filter(
    (s) => s.kind === 'buff' && !DEBUFF_CLEANSE_IDS.has(s.id)
  );
  const removedCount = prev.length - remaining.length + (unit.stunned ? 1 : 0);
  return {
    statusEffects: remaining,
    stunned: false,
    removedCount,
  };
}

/**
 * Transfere MP real do alvo para o conjurador (usado em efeitos de dreno de MP).
 */
export function applyMpDrainTransfer(
  caster: Pick<Unit, 'mp' | 'maxMp'>,
  target: Pick<Unit, 'mp'>,
  amount: number
): { targetLoss: number; casterGain: number; nextTargetMp: number; nextCasterMp: number } {
  const targetLoss = Math.max(0, Math.min(target.mp, Math.round(amount)));
  const nextTargetMp = target.mp - targetLoss;
  const nextCasterMp = Math.min(caster.maxMp, caster.mp + targetLoss);
  const casterGain = nextCasterMp - caster.mp;
  return { targetLoss, casterGain, nextTargetMp, nextCasterMp };
}

/**
 * Desloca fisicamente a unidade empurrada no grid 10×6 respeitando limites e obstáculos.
 */
export function applySkillKnockback(
  attacker: GridPoint,
  target: Unit,
  steps: number,
  allUnits: Unit[],
  map: MapConfig
): GridPoint | null {
  const dest = computeKnockbackDestination(attacker, target, steps, allUnits, map);
  if (!dest) return null;
  target.x = dest.x;
  target.y = dest.y;
  target.renderX = dest.x;
  target.renderY = dest.y;
  return dest;
}

/**
 * Desenha um indicador visual nítido nos pés da unidade presa (vinhas verdes, cristais negros ou correntes douradas).
 */
export function drawTrappedFeetOverlay(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  feetY: number,
  kind: TrappedVisualKind,
  timeSec: number,
  depthScale = 1
): void {
  const pulse = 0.86 + 0.14 * Math.sin(timeSec * 5.2);
  ctx.save();
  ctx.translate(centerX, feetY + 2);
  ctx.scale(depthScale, depthScale);

  if (kind === 'vines') {
    // Aura terrosa e anel de vinhas verdes enroladas nos pés
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.92)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#4ADE80';
    ctx.lineWidth = 2.2;
    for (let i = -2; i <= 2; i++) {
      const bx = i * 10;
      const sway = Math.sin(timeSec * 4 + i * 1.1) * 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, 6);
      ctx.quadraticCurveTo(bx + sway + 6, -8, bx - sway * 0.6, -24 * pulse);
      ctx.stroke();

      // Pequena folha verde
      ctx.fillStyle = '#86EFAC';
      ctx.beginPath();
      ctx.ellipse(bx + sway + 3, -12, 4.5, 2.2, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'crystals') {
    // Cristais negros/violetas da Prisão de Cristal Negro do Kunzite
    ctx.fillStyle = 'rgba(88, 28, 135, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const shards = [
      { ox: -18, h: 24, w: 9, tilt: -0.32 },
      { ox: -7, h: 32, w: 10, tilt: -0.1 },
      { ox: 7, h: 30, w: 10, tilt: 0.12 },
      { ox: 18, h: 23, w: 9, tilt: 0.35 },
    ];
    for (const sh of shards) {
      ctx.save();
      ctx.translate(sh.ox, 4);
      ctx.rotate(sh.tilt);
      ctx.fillStyle = '#1E1B4B';
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-sh.w / 2, 0);
      ctx.lineTo(0, -sh.h * pulse);
      ctx.lineTo(sh.w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brilho prismático na face do cristal
      ctx.fillStyle = 'rgba(216, 180, 254, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, -sh.h * pulse);
      ctx.lineTo(sh.w * 0.32, -2);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Correntes douradas da Venus Love-Me Chain
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, -4, 24, 8, 0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -10, 22, 7, -0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    for (let i = 0; i < 4; i++) {
      const ang = timeSec * 2.5 + (i * Math.PI) / 2;
      const sx = Math.cos(ang) * 23;
      const sy = -7 + Math.sin(ang) * 7;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
