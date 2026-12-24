import {
  DEFAULT_DIFFICULTY,
  DIFFICULTY_META,
  ENEMY_MP_REGEN_PER_TURN,
  classifyEnemyAiClass,
  computeMageFlyerSpacingBonus,
  computeMageTargetPriorityBonus,
  computeTankInterceptBonus,
  getTargetFocusPenalty,
  isBossAiUnit,
  isSquareOrCrossAoe,
  isTargetAllowedUnderAntiFocus,
  normalizeDifficulty,
  shouldBossCastAoe,
  shouldBossUseSupreme,
  type EnemyTurnContext,
} from './enemyAi';
import {
  getArtifactCritBonusPct,
  getArtifactHealMultiplier,
  getArtifactMagDmgMultiplier,
  getArtifactMpRegenBonus,
} from './artifacts';
import type {
  Faction,
  GridPoint,
  MapConfig,
  Skill,
  TerrainType,
  Unit,
} from './types';

export const MP_REGEN_PER_TURN = ENEMY_MP_REGEN_PER_TURN;

export function manhattanDistance(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function inBounds(x: number, y: number, map: MapConfig): boolean {
  return x >= 0 && y >= 0 && x < map.cols && y < map.rows;
}

export function isPassableTerrain(terrain: TerrainType): boolean {
  return (
    terrain !== 'pillar' &&
    terrain !== 'void_rift' &&
    terrain !== 'throne' &&
    terrain !== 'wall'
  );
}

export function getUnitAt(
  units: Unit[],
  x: number,
  y: number,
  excludeId?: string
): Unit | undefined {
  return units.find(
    (u) => u.hp > 0 && u.id !== excludeId && u.x === x && u.y === y
  );
}

export function hasFirewallHex(unit: Pick<Unit, 'statusEffects'>): boolean {
  return Boolean(unit.statusEffects?.some((eff) => eff.id === 'firewall_hex'));
}

export function getEffectiveStats(unit: Unit) {
  let atk = unit.atk;
  let mag = unit.mag;
  let def = unit.def;
  let res = unit.res;
  let mov = unit.mov;
  let spd = unit.spd;

  for (const eff of unit.statusEffects ?? []) {
    if (eff.id === 'cosmic_shield' || eff.id === 'water_barrier' || eff.id === 'crystal_armor') {
      def += 5;
      res += 5;
    } else if (eff.id === 'cosmic_aegis' || eff.id === 'mirror_evasion') {
      res += 6;
    } else if (eff.id === 'frozen_slow' || eff.id === 'cosmic_slow') {
      mov = Math.max(1, mov - 1);
      spd = Math.max(1, spd - 4);
    } else if (eff.id === 'armor_break') {
      def = Math.max(0, def - 4);
      res = Math.max(0, res - 4);
    } else if (eff.id === 'system_overload') {
      def = Math.max(0, def - 4);
      spd = Math.max(1, spd - 4);
    } else if (eff.id === 'bubble_mist') {
      atk = Math.max(4, Math.round(atk * 0.75));
      mag = Math.max(4, Math.round(mag * 0.78));
      spd = Math.max(1, spd - 3);
    } else if (eff.id === 'hypnosis') {
      mag = Math.max(4, Math.round(mag * 0.75));
    } else if (eff.id === 'storm_charge') {
      mag = Math.round(mag * 1.25);
      spd += 4;
    } else if (eff.id === 'overcharged') {
      atk = Math.round(atk * 1.35);
      mag = Math.round(mag * 1.35);
      mov += 1;
    } else if (eff.id === 'fire_shield') {
      def += 3;
      res += 6;
    } else if (
      eff.id === 'root' ||
      eff.id === 'rooted' ||
      eff.id === 'snared' ||
      eff.id === 'love_chain' ||
      eff.id === 'crystal_prison'
    ) {
      mov = 0;
    } else if (eff.id === 'seal_mag') {
      mag = Math.max(4, Math.round(mag * 0.75));
      spd = Math.max(1, spd - 2);
    } else if (eff.id === 'fragile_resonance') {
      def = Math.max(0, Math.round(def * 0.8));
      res = Math.max(0, Math.round(res * 0.8));
    } else if (eff.id === 'melody_harmony') {
      atk = Math.round(atk * 1.2);
      mag = Math.round(mag * 1.2);
      mov += 1;
    } else if (eff.id === 'magic_silence' || eff.id === 'silenced') {
      spd = Math.max(1, spd - 3);
    } else if (eff.id === 'cursed_constellation') {
      res = Math.max(0, Math.round(res * 0.8));
      spd = Math.max(1, Math.round(spd * 0.8));
    } else if (eff.id === 'def_down_20') {
      def = Math.max(0, Math.round(def * 0.8));
    } else if (eff.id === 'def_res_down_20') {
      def = Math.max(0, Math.round(def * 0.8));
      res = Math.max(0, Math.round(res * 0.8));
    } else if (eff.id === 'pumpkin_curse') {
      atk = Math.max(1, Math.round(atk * 0.5));
      mag = Math.max(1, Math.round(mag * 0.5));
      def = Math.max(0, Math.round(def * 0.5));
    } else if (eff.id === 'atk_down_20') {
      atk = Math.max(1, Math.round(atk * 0.8));
    } else if (eff.id === 'mov_down_2') {
      mov = Math.max(1, mov - 2);
    }
  }

  return { atk, mag, def, res, mov, spd };
}

/**
 * BFS para calcular todas as casas azuis alcançáveis para movimentação.
 * Aliados podem atravessar outros aliados, mas não parar na mesma casa.
 * Inimigos e obstáculos (pilares/fendas) bloqueiam passagem.
 */
export function computeReachableTiles(
  unit: Unit,
  units: Unit[],
  map: MapConfig
): GridPoint[] {
  if (unit.hp <= 0 || unit.hasMoved) return [];
  if (
    unit.stunned ||
    unit.statusEffects?.some(
      (st) =>
        st.id === 'paralyzed' ||
        st.id === 'freeze' ||
        st.id === 'stunned' ||
        st.id === 'frozen'
    )
  ) {
    return [];
  }

  const maxMov = getEffectiveStats(unit).mov;
  if (maxMov <= 0) return [];
  const visited = new Map<string, number>();
  const queue: Array<{ x: number; y: number; cost: number }> = [
    { x: unit.x, y: unit.y, cost: 0 },
  ];
  visited.set(`${unit.x},${unit.y}`, 0);

  const reachable: GridPoint[] = [];
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const occupant = getUnitAt(units, current.x, current.y, unit.id);
    if (!occupant && !(current.x === unit.x && current.y === unit.y)) {
      reachable.push({ x: current.x, y: current.y });
    }

    if (current.cost >= maxMov) continue;

    for (const { dx, dy } of dirs) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (!inBounds(nx, ny, map)) continue;
      if (!isPassableTerrain(map.terrain[ny][nx])) continue;

      const blocker = getUnitAt(units, nx, ny, unit.id);
      if (blocker && blocker.faction !== unit.faction) continue;

      const nextCost = current.cost + 1;
      const key = `${nx},${ny}`;
      const prevCost = visited.get(key);
      if (prevCost === undefined || nextCost < prevCost) {
        visited.set(key, nextCost);
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  return reachable;
}

/**
 * Reconstrói o menor caminho passo a passo até (targetX, targetY) para animação fluida.
 */
export function findPath(
  unit: Unit,
  targetX: number,
  targetY: number,
  units: Unit[],
  map: MapConfig
): GridPoint[] {
  if (unit.x === targetX && unit.y === targetY) return [];

  const maxMov = getEffectiveStats(unit).mov;
  const parent = new Map<string, GridPoint | null>();
  const dist = new Map<string, number>();
  const queue: Array<{ x: number; y: number; cost: number }> = [
    { x: unit.x, y: unit.y, cost: 0 },
  ];

  const startKey = `${unit.x},${unit.y}`;
  parent.set(startKey, null);
  dist.set(startKey, 0);

  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === targetX && cur.y === targetY) break;
    if (cur.cost >= maxMov) continue;

    for (const { dx, dy } of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny, map)) continue;
      if (!isPassableTerrain(map.terrain[ny][nx])) continue;

      const blocker = getUnitAt(units, nx, ny, unit.id);
      if (blocker && blocker.faction !== unit.faction) continue;

      const nextCost = cur.cost + 1;
      const key = `${nx},${ny}`;
      const prev = dist.get(key);
      if (prev === undefined || nextCost < prev) {
        dist.set(key, nextCost);
        parent.set(key, { x: cur.x, y: cur.y });
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  const targetKey = `${targetX},${targetY}`;
  if (!parent.has(targetKey)) return [];

  const path: GridPoint[] = [];
  let cursor: GridPoint | null = { x: targetX, y: targetY };
  while (cursor && !(cursor.x === unit.x && cursor.y === unit.y)) {
    path.push(cursor);
    cursor = parent.get(`${cursor.x},${cursor.y}`) ?? null;
  }
  path.reverse();
  return path;
}

/**
 * Busca de caminho sem limite de MOV para movimentação livre em exploração.
 */
export function findExplorationPath(
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  blockedUnits: Array<{ x: number; y: number }>,
  map: MapConfig
): GridPoint[] {
  if (startX === targetX && startY === targetY) return [];
  if (!inBounds(targetX, targetY, map)) return [];
  if (!isPassableTerrain(map.terrain[targetY][targetX])) return [];

  const blockedSet = new Set(blockedUnits.map((u) => `${u.x},${u.y}`));
  if (blockedSet.has(`${targetX},${targetY}`)) return [];

  const parent = new Map<string, GridPoint | null>();
  const queue: GridPoint[] = [{ x: startX, y: startY }];
  parent.set(`${startX},${startY}`, null);

  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === targetX && cur.y === targetY) break;

    for (const { dx, dy } of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny, map)) continue;
      if (!isPassableTerrain(map.terrain[ny][nx])) continue;
      const key = `${nx},${ny}`;
      if (blockedSet.has(key) || parent.has(key)) continue;

      parent.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  const targetKey = `${targetX},${targetY}`;
  if (!parent.has(targetKey)) return [];

  const path: GridPoint[] = [];
  let cursor: GridPoint | null = { x: targetX, y: targetY };
  while (cursor && !(cursor.x === startX && cursor.y === startY)) {
    path.push(cursor);
    cursor = parent.get(`${cursor.x},${cursor.y}`) ?? null;
  }
  path.reverse();
  return path;
}

/**
 * Calcula casas vermelhas/verdes de alcance de ataque ou habilidade a partir de uma origem.
 */
export function computeRangeTiles(
  originX: number,
  originY: number,
  minRange: number,
  maxRange: number,
  map: MapConfig
): GridPoint[] {
  const tiles: GridPoint[] = [];
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      if (!isPassableTerrain(map.terrain[y][x])) continue;
      const d = Math.abs(x - originX) + Math.abs(y - originY);
      if (d >= minRange && d <= maxRange) {
        tiles.push({ x, y });
      }
    }
  }
  return tiles;
}

/**
 * Calcula área quadrada (ex: aoeRadius=1 => grade 3x3) centrada em (centerX, centerY).
 */
export function computeAoeTiles(
  centerX: number,
  centerY: number,
  radius: number,
  map: MapConfig
): GridPoint[] {
  const tiles: GridPoint[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = centerX + dx;
      const ny = centerY + dy;
      if (inBounds(nx, ny, map) && isPassableTerrain(map.terrain[ny][nx])) {
        tiles.push({ x: nx, y: ny });
      }
    }
  }
  return tiles;
}

/**
 * Computes AoE tiles honoring each skill's declared shape:
 * - 'square' (default): (2r+1)x(2r+1) box centered on target tile (e.g. Bolhas de Sabão)
 * - 'cross': 5-tile '+' cross centered on target tile (e.g. Tempestade de Dados)
 * - 'line': straight line of `aoeLength` tiles fired from caster toward target tile (e.g. Fulgor Aquático)
 */
export function computeSkillAoeTiles(
  caster: GridPoint,
  target: GridPoint,
  skill: Pick<Skill, 'aoeRadius' | 'aoeShape' | 'aoeLength'>,
  map: MapConfig
): GridPoint[] {
  const shape = skill.aoeShape ?? 'square';
  if (shape === 'cross') {
    const r = Math.max(1, skill.aoeRadius ?? 1);
    const tiles: GridPoint[] = [];
    for (let d = -r; d <= r; d++) {
      const x = target.x + d;
      if (inBounds(x, target.y, map) && isPassableTerrain(map.terrain[target.y][x])) {
        tiles.push({ x, y: target.y });
      }
    }
    for (let d = -r; d <= r; d++) {
      if (d === 0) continue;
      const y = target.y + d;
      if (inBounds(target.x, y, map) && isPassableTerrain(map.terrain[y][target.x])) {
        tiles.push({ x: target.x, y });
      }
    }
    return tiles;
  }

  if (shape === 'line') {
    const len = Math.max(1, skill.aoeLength ?? 3);
    const dxRaw = target.x - caster.x;
    const dyRaw = target.y - caster.y;
    let stepX = 1;
    let stepY = 0;
    if (Math.abs(dyRaw) > Math.abs(dxRaw)) {
      stepX = 0;
      stepY = dyRaw >= 0 ? 1 : -1;
    } else if (dxRaw !== 0) {
      stepX = dxRaw > 0 ? 1 : -1;
      stepY = 0;
    }
    const tiles: GridPoint[] = [];
    for (let i = 1; i <= len; i++) {
      const nx = caster.x + stepX * i;
      const ny = caster.y + stepY * i;
      if (!inBounds(nx, ny, map)) break;
      if (!isPassableTerrain(map.terrain[ny][nx])) break;
      tiles.push({ x: nx, y: ny });
    }
    return tiles;
  }

  if (shape === 'cone') {
    const dxRaw = target.x - caster.x;
    const dyRaw = target.y - caster.y;
    let stepX = 1;
    let stepY = 0;
    if (Math.abs(dyRaw) > Math.abs(dxRaw)) {
      stepX = 0;
      stepY = dyRaw >= 0 ? 1 : -1;
    } else if (dxRaw !== 0) {
      stepX = dxRaw > 0 ? 1 : -1;
      stepY = 0;
    }
    const perpX = -stepY;
    const perpY = stepX;
    // 3-tile frontal fan/cone straight ahead of the caster
    const candidates: GridPoint[] = [
      { x: caster.x + stepX, y: caster.y + stepY },
      { x: caster.x + stepX + perpX, y: caster.y + stepY + perpY },
      { x: caster.x + stepX - perpX, y: caster.y + stepY - perpY },
    ];
    return candidates.filter(
      (pt) => inBounds(pt.x, pt.y, map) && isPassableTerrain(map.terrain[pt.y][pt.x])
    );
  }

  return computeAoeTiles(target.x, target.y, skill.aoeRadius ?? 1, map);
}

/**
 * Computes the pushed destination tile when a knockback skill shoves `target`
 * away from `attacker`. Returns null if blocked by map edge, obstacle, or unit.
 */
export function computeKnockbackDestination(
  attacker: GridPoint,
  target: Unit,
  steps: number,
  units: Unit[],
  map: MapConfig
): GridPoint | null {
  if (steps <= 0) return null;
  const dxRaw = target.x - attacker.x;
  const dyRaw = target.y - attacker.y;
  let stepX = 0;
  let stepY = 0;
  if (Math.abs(dxRaw) >= Math.abs(dyRaw)) {
    stepX = dxRaw >= 0 ? 1 : -1;
  } else {
    stepY = dyRaw >= 0 ? 1 : -1;
  }

  let dest: GridPoint | null = null;
  for (let i = 1; i <= steps; i++) {
    const nx = target.x + stepX * i;
    const ny = target.y + stepY * i;
    if (!inBounds(nx, ny, map)) break;
    if (!isPassableTerrain(map.terrain[ny][nx])) break;
    if (getUnitAt(units, nx, ny, target.id)) break;
    dest = { x: nx, y: ny };
  }
  return dest;
}

/**
 * Zona de ameaça vermelha combinada ao redor do alcance de movimento (estilo Fire Emblem).
 */
export function computeAttackThreatTiles(
  unit: Unit,
  reachableTiles: GridPoint[],
  map: MapConfig
): GridPoint[] {
  const reachSet = new Set(reachableTiles.map((p) => `${p.x},${p.y}`));
  reachSet.add(`${unit.x},${unit.y}`);

  const maxSkillRange = unit.skills.reduce(
    (acc, s) => (s.type !== 'heal' && unit.mp >= s.mpCost ? Math.max(acc, s.maxRange) : acc),
    1
  );
  const origins = [{ x: unit.x, y: unit.y }, ...reachableTiles];
  const threatMap = new Map<string, GridPoint>();

  for (const origin of origins) {
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isPassableTerrain(map.terrain[y][x])) continue;
        const d = Math.abs(x - origin.x) + Math.abs(y - origin.y);
        if (d >= 1 && d <= maxSkillRange) {
          const key = `${x},${y}`;
          if (!reachSet.has(key) && !threatMap.has(key)) {
            threatMap.set(key, { x, y });
          }
        }
      }
    }
  }

  return Array.from(threatMap.values());
}

/**
 * Calcula a Zona de Perigo combinada de todos os inimigos vivos no tabuleiro
 * (casas que podem ser alcançadas ou atingidas no próximo turno inimigo).
 */
export function computeEnemyDangerZoneTiles(
  units: Unit[],
  map: MapConfig
): GridPoint[] {
  const enemies = units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  if (enemies.length === 0) return [];

  const zoneMap = new Map<string, GridPoint>();
  for (const enemy of enemies) {
    const virtualEnemy: Unit = { ...enemy, hasMoved: false };
    const reachable = computeReachableTiles(virtualEnemy, units, map);
    const threat = computeAttackThreatTiles(virtualEnemy, reachable, map);

    for (const p of reachable) {
      const key = `${p.x},${p.y}`;
      if (!zoneMap.has(key)) zoneMap.set(key, p);
    }
    for (const p of threat) {
      const key = `${p.x},${p.y}`;
      if (!zoneMap.has(key)) zoneMap.set(key, p);
    }
    const selfKey = `${enemy.x},${enemy.y}`;
    if (!zoneMap.has(selfKey)) {
      zoneMap.set(selfKey, { x: enemy.x, y: enemy.y });
    }
  }

  return Array.from(zoneMap.values());
}

function getTerrainDefenseBonus(terrain: TerrainType | undefined): number {
  if (terrain === 'galaxy_sphere') return 3;
  if (terrain === 'star_rune') return 2;
  return 0;
}

export function calculateMeleeDamage(
  attacker: Unit,
  defender: Unit,
  map: MapConfig,
  options?: { rng?: () => number; useRng?: boolean }
): { damage: number; isCrit: boolean } {
  const aStats = getEffectiveStats(attacker);
  const dStats = getEffectiveStats(defender);
  const terrainBonus = getTerrainDefenseBonus(map.terrain[defender.y]?.[defender.x]);
  const baseRaw = Math.max(4, aStats.atk - (dStats.def + terrainBonus));
  const useRng = Boolean(options?.useRng);
  const roll = options?.rng ?? Math.random;
  const variance = useRng ? 0.88 + roll() * 0.26 : 1;
  const raw = Math.max(4, Math.round(baseRaw * variance));
  const critBonus = Math.max(0, (attacker.basicAttackCritBonusPct ?? 0) / 100);
  const artCrit = getArtifactCritBonusPct(attacker.equippedArtifactId) / 100;
  const isCrit = useRng
    ? roll() < Math.min(0.85, 0.12 + Math.max(0, aStats.spd - dStats.spd) * 0.035 + critBonus + artCrit)
    : aStats.spd - dStats.spd >= 6;
  const critDamage = isCrit ? Math.round(raw * 1.4) : raw;
  const mitigated = hasFirewallHex(defender)
    ? Math.max(2, Math.round(critDamage * 0.7))
    : critDamage;
  return {
    damage: mitigated,
    isCrit,
  };
}

export function calculateSkillDamage(
  caster: Unit,
  target: Unit,
  skill: Skill,
  map: MapConfig,
  options?: { rng?: () => number; useRng?: boolean }
): { amount: number; isCrit: boolean } {
  const cStats = getEffectiveStats(caster);
  if (skill.type === 'heal') {
    const rawHeal =
      skill.flatHeal !== undefined
        ? skill.flatHeal
        : Math.round(cStats.mag * 0.8 + skill.power);
    return {
      amount: Math.round(rawHeal * getArtifactHealMultiplier(caster.equippedArtifactId)),
      isCrit: false,
    };
  }

  const tStats = getEffectiveStats(target);
  const terrainBonus = getTerrainDefenseBonus(map.terrain[target.y]?.[target.x]);
  const resMultiplier = skill.ignoreResPct
    ? Math.max(0, Math.min(1, 1 - skill.ignoreResPct))
    : 1;
  const effectiveDef = skill.hybridScale
    ? Math.round((tStats.def + tStats.res * resMultiplier) * 0.5)
    : Math.round(tStats.res * resMultiplier);
  const offenseStat = skill.hybridScale
    ? Math.round((cStats.atk + cStats.mag) * 0.65)
    : cStats.mag;
  const magMult = getArtifactMagDmgMultiplier(caster.equippedArtifactId);
  const baseRaw = Math.max(
    6,
    Math.round((offenseStat + skill.power - (effectiveDef + terrainBonus)) * magMult)
  );
  const useRng = Boolean(options?.useRng);
  const roll = options?.rng ?? Math.random;
  const variance = useRng ? 0.9 + roll() * 0.24 : 1;
  const raw = Math.max(6, Math.round(baseRaw * variance));
  const critBonus = Math.max(0, (skill.critBonusPct ?? 0) / 100);
  const artCrit = getArtifactCritBonusPct(caster.equippedArtifactId) / 100;
  const isCrit =
    skill.isSupreme ||
    (useRng
      ? roll() < Math.min(0.85, 0.14 + Math.max(0, cStats.spd - tStats.spd) * 0.035 + critBonus + artCrit)
      : cStats.spd - tStats.spd >= 5);
  const afterCrit = isCrit && !skill.isSupreme ? Math.round(raw * 1.35) : raw;
  const mitigated = hasFirewallHex(target)
    ? Math.max(3, Math.round(afterCrit * 0.7))
    : afterCrit;
  return {
    amount: mitigated,
    isCrit: skill.isSupreme || isCrit,
  };
}

/**
 * Regenera +10 MP automaticamente no início do turno para todas as unidades da facção ativa
 * e reseta as flags de movimento/ação.
 */
export function startFactionTurn(
  units: Unit[],
  faction: Faction
): { units: Unit[]; regenEvents: Array<{ unitId: string; x: number; y: number; amount: number }> } {
  const regenEvents: Array<{ unitId: string; x: number; y: number; amount: number }> = [];

  const nextUnits = units.map((u) => {
    if (u.hp <= 0) return u;
    if (u.faction !== faction) {
      return { ...u, hasMoved: false, hasActed: false };
    }

    const prevMp = u.mp;
    const mpGain = MP_REGEN_PER_TURN + getArtifactMpRegenBonus(u.equippedArtifactId);
    const nextMp = Math.min(u.maxMp, u.mp + mpGain);
    const gained = nextMp - prevMp;
    if (gained > 0) {
      regenEvents.push({ unitId: u.id, x: u.x, y: u.y, amount: gained });
    }

    const nextStatuses = (u.statusEffects ?? [])
      .map((eff) => ({ ...eff, turnsRemaining: eff.turnsRemaining - 1 }))
      .filter((eff) => eff.turnsRemaining > 0);

    return {
      ...u,
      mp: nextMp,
      statusEffects: nextStatuses,
      hasMoved: false,
      hasActed: false,
      animState: 'idle' as const,
    };
  });

  return { units: nextUnits, regenEvents };
}

export interface EnemyDecision {
  enemyId: string;
  moveTo: GridPoint;
  action: 'melee' | 'skill' | 'wait';
  skill?: Skill;
  targetId?: string;
}

/**
 * IA Tática Equilibrada para Fase do Inimigo:
 * - Tanques (Troll, Minotauro, Knut): avançam interceptando aliadas e protegendo aliados à distância.
 * - Magos e Voadores (Jadeite, Nephrite, Zoisite, Kunzite, Gárgulas, Espectros): mantêm Alc 3–4,
 *   recuam se cercados corpo a corpo e priorizam alvos com menor RES ou HP < 50%.
 * - Chefes (Trix, Rainha Beryl, Galática e generais): só disparam AoE 3×3/Cruz quando atingem
 *   2+ heroínas simultaneamente e reservam Supremas para HP < 60% ou MP cheio.
 * - Regra Anti-Foco (No Gang-Up): no máximo 2 inimigos focam a mesma heroína no mesmo turno.
 */
export function chooseEnemyAction(
  enemy: Unit,
  units: Unit[],
  map: MapConfig,
  ctx?: EnemyTurnContext
): EnemyDecision {
  const difficulty = normalizeDifficulty(ctx?.difficulty ?? DEFAULT_DIFFICULTY);
  const diffMeta = DIFFICULTY_META[difficulty];
  const focusCounts = ctx?.targetFocusCounts;
  const aiClass = classifyEnemyAiClass(enemy);
  const isBoss = isBossAiUnit(enemy);

  const allies = units.filter((u) => u.faction === 'ally' && u.hp > 0);
  const enemyAllies = units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  const friendlyRanged = enemyAllies.filter(
    (u) => u.id !== enemy.id && classifyEnemyAiClass(u) !== 'tank'
  );
  if (allies.length === 0) {
    return { enemyId: enemy.id, moveTo: { x: enemy.x, y: enemy.y }, action: 'wait' };
  }

  if (
    enemy.stunned ||
    enemy.statusEffects?.some(
      (st) =>
        st.id === 'paralyzed' ||
        st.id === 'freeze' ||
        st.id === 'stunned' ||
        st.id === 'frozen'
    )
  ) {
    return { enemyId: enemy.id, moveTo: { x: enemy.x, y: enemy.y }, action: 'wait' };
  }

  const reachable = computeReachableTiles(enemy, units, map);
  const candidatePositions: GridPoint[] = [{ x: enemy.x, y: enemy.y }, ...reachable];
  const silenced = Boolean(
    enemy.statusEffects?.some(
      (st) =>
        st.id === 'magic_silence' ||
        st.id === 'silenced' ||
        st.id === 'seal_mag'
    )
  );

  const evaluateTargetDamage = (target: Unit, rawDamage: number): number => {
    const effective = hasFirewallHex(target) ? Math.round(rawDamage * 0.7) : rawDamage;
    const shieldPenalty =
      (target.barrierHp ?? 0) > 0 ? Math.min(effective * 0.3, target.barrierHp! * 0.45) : 0;
    const debuffBonus =
      target.statusEffects?.some((e) => e.id === 'armor_break' || e.id === 'system_overload')
        ? 10 + (difficulty === 'veteran' ? 12 : 0)
        : 0;
    const killBonus = effective >= target.hp + (target.barrierHp ?? 0) ? 140 : 0;
    const magePriority =
      aiClass === 'mage_flyer' ? computeMageTargetPriorityBonus(target) : (100 - target.hp) * 0.2;
    const spreadPenalty = getTargetFocusPenalty(target.id, focusCounts, difficulty);
    return (
      Math.max(0, effective - shieldPenalty) +
      debuffBonus +
      killBonus +
      magePriority -
      spreadPenalty
    );
  };

  const evaluatePositionScore = (
    pos: GridPoint,
    minAllyDist: number,
    isRangedSkill: boolean
  ): number => {
    const terrainScore = getTerrainDefenseBonus(map.terrain[pos.y]?.[pos.x]) * 4.5;
    if (aiClass === 'tank') {
      return (
        terrainScore + computeTankInterceptBonus(pos, allies, friendlyRanged, minAllyDist)
      );
    }
    if (aiClass === 'mage_flyer' || (isBoss && isRangedSkill)) {
      return terrainScore + computeMageFlyerSpacingBonus(pos, allies, minAllyDist);
    }
    const spacingScore = isRangedSkill && minAllyDist >= 2 ? 6 : 0;
    return terrainScore + spacingScore;
  };

  let bestScore = -Infinity;
  let bestDecision: EnemyDecision | null = null;

  for (const pos of candidatePositions) {
    const minAllyDist = Math.min(...allies.map((a) => manhattanDistance(pos, a)));

    // 1. Avaliar habilidades de cura e buffs/escudos de suporte (alcance 0-2)
    if (!silenced) {
      for (const skill of enemy.skills) {
        if (skill.type !== 'heal' || enemy.mp < skill.mpCost) continue;
        const isPureSupportBuff =
          (skill.flatHeal === 0 || (skill.flatHeal === undefined && skill.power === 0)) &&
          (Boolean(skill.barrierAmount) || skill.statusEffect?.kind === 'buff');
        for (const mate of enemyAllies) {
          const dist = mate.id === enemy.id ? 0 : manhattanDistance(pos, mate);
          if (dist < skill.minRange || dist > skill.maxRange) continue;

          if (isPureSupportBuff) {
            const alreadyActive =
              skill.statusEffect &&
              mate.statusEffects?.some((st) => st.id === skill.statusEffect!.id);
            if (alreadyActive) continue;
            const urgency = mate.id === enemy.id || mate.isBoss ? 1.2 : 1.0;
            const hpRatio = mate.hp / Math.max(1, mate.maxHp);
            const supportValue =
              (skill.barrierAmount ? skill.barrierAmount * 0.9 : 14) +
              (hpRatio < 0.75 ? 10 : 0);
            const score =
              supportValue * urgency +
              evaluatePositionScore(pos, minAllyDist, skill.maxRange >= 2);
            if (score > bestScore) {
              bestScore = score;
              bestDecision = {
                enemyId: enemy.id,
                moveTo: pos,
                action: 'skill',
                skill,
                targetId: mate.id,
              };
            }
            continue;
          }

          const hpRatio = mate.hp / Math.max(1, mate.maxHp);
          if (hpRatio >= 0.6) continue;
          const healEstimate = Math.max(
            skill.flatHeal ?? 0,
            Math.round(getEffectiveStats(enemy).mag + skill.power)
          );
          const missingHp = Math.max(0, mate.maxHp - mate.hp);
          const effectiveHeal = Math.min(missingHp, healEstimate);
          const urgency = mate.id === enemy.id || mate.isBoss ? 1.35 : 1.1;
          const criticalBonus = hpRatio < 0.3 ? 55 : 0;
          const score =
            effectiveHeal * 1.45 * urgency +
            criticalBonus +
            evaluatePositionScore(pos, minAllyDist, skill.maxRange >= 2);
          if (score > bestScore) {
            bestScore = score;
            bestDecision = {
              enemyId: enemy.id,
              moveTo: pos,
              action: 'skill',
              skill,
              targetId: mate.id,
            };
          }
        }
      }
    }

    // 2. Avaliar ataques físicos e magias ofensivas (single e AoE)
    for (const target of allies) {
      const targetAllowed = isTargetAllowedUnderAntiFocus(
        target.id,
        allies,
        focusCounts,
        difficulty
      );
      const dist = manhattanDistance(pos, target);

      if (dist === 1 && targetAllowed) {
        const { damage } = calculateMeleeDamage(enemy, target, map);
        const score =
          evaluateTargetDamage(target, damage) + evaluatePositionScore(pos, minAllyDist, false);
        if (score > bestScore) {
          bestScore = score;
          bestDecision = {
            enemyId: enemy.id,
            moveTo: pos,
            action: 'melee',
            targetId: target.id,
          };
        }
      }

      if (silenced) continue;

      for (const skill of enemy.skills) {
        if (skill.type === 'heal' || enemy.mp < skill.mpCost) continue;
        if (dist < skill.minRange || dist > skill.maxRange) continue;

        // Trava estratégica de Suprema para chefes: apenas se HP < 60% ou MP cheio (>= 95%)
        if (isBoss && skill.isSupreme && !shouldBossUseSupreme(enemy)) {
          continue;
        }

        let totalScore = 0;
        let hitCount = 0;
        let allowedHitCount = 0;

        if (skill.type === 'aoe') {
          const aoeTiles = computeSkillAoeTiles(pos, target, skill, map);
          for (const ally of allies) {
            if (!aoeTiles.some((t) => t.x === ally.x && t.y === ally.y)) continue;
            const { amount } = calculateSkillDamage(enemy, ally, skill, map);
            totalScore += evaluateTargetDamage(ally, amount) * 1.05;
            hitCount += 1;
            if (isTargetAllowedUnderAntiFocus(ally.id, allies, focusCounts, difficulty)) {
              allowedHitCount += 1;
            }
          }
          // Chefes só disparam AoE 3x3 ou Cruz (+) quando atingem 2+ heroínas simultaneamente
          if (isBoss && isSquareOrCrossAoe(skill) && !shouldBossCastAoe(hitCount)) {
            continue;
          }
          if (allowedHitCount === 0) continue;
          if (hitCount > 1) {
            totalScore += (hitCount - 1) * 20;
          }
        } else {
          if (!targetAllowed) continue;
          const { amount } = calculateSkillDamage(enemy, target, skill, map);
          totalScore = evaluateTargetDamage(target, amount) * 1.12;
          hitCount = 1;
        }

        if (hitCount === 0) continue;

        const debuffUtility =
          skill.statusEffect && skill.statusEffect.kind === 'debuff'
            ? skill.statusEffect.chance * diffMeta.debuffBonus
            : 0;
        const stunUtility = skill.stunChance ? skill.stunChance * (diffMeta.debuffBonus + 6) : 0;
        const supremeBonus = isBoss && skill.isSupreme && shouldBossUseSupreme(enemy) ? 24 : 0;
        const score =
          totalScore +
          debuffUtility +
          stunUtility +
          supremeBonus +
          evaluatePositionScore(pos, minAllyDist, skill.maxRange >= 2);

        if (score > bestScore) {
          bestScore = score;
          bestDecision = {
            enemyId: enemy.id,
            moveTo: pos,
            action: 'skill',
            skill,
            targetId: target.id,
          };
        }
      }
    }
  }

  if (bestDecision) return bestDecision;

  // Sem alvo ao alcance: posicionar conforme arquétipo (Tanques avançam; Magos/Voadores buscam Alc 3–4)
  let closestPos: GridPoint = { x: enemy.x, y: enemy.y };
  let bestAdvanceScore = -Infinity;

  const focusAllies = allies.filter((a) =>
    isTargetAllowedUnderAntiFocus(a.id, allies, focusCounts, difficulty)
  );
  const chasePool = focusAllies.length > 0 ? focusAllies : allies;

  for (const pos of candidatePositions) {
    const minDist = Math.min(...chasePool.map((ally) => manhattanDistance(pos, ally)));
    const terrainScore = getTerrainDefenseBonus(map.terrain[pos.y]?.[pos.x]) * 0.6;
    const advanceScore =
      aiClass === 'tank'
        ? -minDist * 10 + computeTankInterceptBonus(pos, chasePool, friendlyRanged, minDist) * 0.25 + terrainScore
        : aiClass === 'mage_flyer'
        ? -Math.abs(minDist - 3.5) * 8 + computeMageFlyerSpacingBonus(pos, allies, minDist) * 0.35 + terrainScore
        : -minDist * 10 + terrainScore;
    if (advanceScore > bestAdvanceScore) {
      bestAdvanceScore = advanceScore;
      closestPos = pos;
    }
  }

  return {
    enemyId: enemy.id,
    moveTo: closestPos,
    action: 'wait',
  };
}

export function checkBattleOutcome(units: Unit[]): 'ongoing' | 'victory' | 'defeat' {
  const aliveAllies = units.filter((u) => u.faction === 'ally' && u.hp > 0);
  const aliveEnemies = units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  if (aliveEnemies.length === 0) return 'victory';
  if (aliveAllies.length === 0) return 'defeat';
  return 'ongoing';
}
