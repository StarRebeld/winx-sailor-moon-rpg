export type ArtifactId =
  | 'cristal_mana'
  | 'botas_aladas_magix'
  | 'amuleto_guardiao'
  | 'anel_solar_solaria'
  | 'manopla_fonte_rubra'
  | 'broche_lua_crescente';

export interface ArtifactDef {
  id: ArtifactId;
  name: string;
  shortName: string;
  price: number;
  iconGlyph: string;
  accentColor: string;
  borderColor: string;
  bgColor: string;
  description: string;
  bonusSummary: string;
  sourceHint: string;
  bonusMaxHp?: number;
  bonusMaxMp?: number;
  bonusMpRegen?: number;
  bonusMov?: number;
  bonusEvasionPct?: number;
  bonusDefPct?: number;
  bonusResPct?: number;
  bonusCritPct?: number;
  bonusMagDmgPct?: number;
  bonusAtkPct?: number;
  bonusAccuracyPct?: number;
  bonusHealPct?: number;
}

export const ARTIFACTS_OWNED_KEY = 'winx_sailor_artifacts_owned_v1';
export const ARTIFACTS_EQUIPPED_KEY = 'winx_sailor_artifacts_equipped_v1';

export const ARTIFACTS_CATALOG: readonly ArtifactDef[] = [
  {
    id: 'cristal_mana',
    name: 'Cristal de Mana',
    shortName: 'Cristal Mana',
    price: 180,
    iconGlyph: '💎',
    accentColor: '#38BDF8',
    borderColor: 'border-sky-400/70',
    bgColor: 'bg-sky-950/60',
    description: '+10 MP Máximo e +3 MP de regeneração por turno.',
    bonusSummary: '+10 MP · +3 MP/turno',
    sourceHint: 'Baú do Dormitório das Winx / Loja de Magix',
    bonusMaxMp: 10,
    bonusMpRegen: 3,
  },
  {
    id: 'botas_aladas_magix',
    name: 'Botas Aladas de Magix',
    shortName: 'Botas Aladas',
    price: 210,
    iconGlyph: '🪽',
    accentColor: '#A7F3D0',
    borderColor: 'border-emerald-300/70',
    bgColor: 'bg-emerald-950/60',
    description: '+1 MOV no grid tático e +10% Evasão.',
    bonusSummary: '+1 MOV · +10% Evasão',
    sourceHint: 'Baú da Floresta Negra / Loja de Magix',
    bonusMov: 1,
    bonusEvasionPct: 10,
  },
  {
    id: 'amuleto_guardiao',
    name: 'Amuleto Guardião',
    shortName: 'Amuleto Guard.',
    price: 195,
    iconGlyph: '🛡️',
    accentColor: '#C4B5FD',
    borderColor: 'border-violet-300/70',
    bgColor: 'bg-violet-950/60',
    description: '+15% DEF Física e +15% RES Mágica.',
    bonusSummary: '+15% DEF · +15% RES',
    sourceHint: 'Baú do Escritório da Diretora / Loja de Magix',
    bonusDefPct: 15,
    bonusResPct: 15,
  },
  {
    id: 'anel_solar_solaria',
    name: 'Anel Solar de Solária',
    shortName: 'Anel Solar',
    price: 240,
    iconGlyph: '☀️',
    accentColor: '#FDE047',
    borderColor: 'border-amber-300/75',
    bgColor: 'bg-amber-950/60',
    description: '+15% Chance de Crítico e +10% Dano Mágico.',
    bonusSummary: '+15% Crít · +10% Magia',
    sourceHint: 'Exclusivo da Loja Mágica de Magix',
    bonusCritPct: 15,
    bonusMagDmgPct: 10,
  },
  {
    id: 'manopla_fonte_rubra',
    name: 'Manopla da Fonte Rubra',
    shortName: 'Manopla Rubra',
    price: 220,
    iconGlyph: '🥊',
    accentColor: '#FB7185',
    borderColor: 'border-rose-400/70',
    bgColor: 'bg-rose-950/60',
    description: '+15% Ataque Físico e +10% Precisão.',
    bonusSummary: '+15% ATQ · +10% Precisão',
    sourceHint: 'Baú do Arsenal da Fonte Rubra / Loja de Magix',
    bonusAtkPct: 15,
    bonusAccuracyPct: 10,
  },
  {
    id: 'broche_lua_crescente',
    name: 'Broche da Lua Crescente',
    shortName: 'Broche Lunar',
    price: 230,
    iconGlyph: '🌙',
    accentColor: '#F9A8D4',
    borderColor: 'border-pink-300/75',
    bgColor: 'bg-pink-950/60',
    description: '+25 HP Máximo e +15% eficácia de cura.',
    bonusSummary: '+25 HP · +15% Cura',
    sourceHint: 'Exclusivo da Loja Mágica de Magix',
    bonusMaxHp: 25,
    bonusHealPct: 15,
  },
] as const;

export const ARTIFACT_BY_ID: Record<ArtifactId, ArtifactDef> = Object.fromEntries(
  ARTIFACTS_CATALOG.map((a) => [a.id, a])
) as Record<ArtifactId, ArtifactDef>;

export function isArtifactId(val: unknown): val is ArtifactId {
  return typeof val === 'string' && val in ARTIFACT_BY_ID;
}

export function getArtifactById(id: string | null | undefined): ArtifactDef | null {
  if (!id || !isArtifactId(id)) return null;
  return ARTIFACT_BY_ID[id];
}

export type OwnedArtifactsMap = Partial<Record<ArtifactId, number>>;
export type EquippedArtifactsMap = Record<string, ArtifactId | undefined>;

export function loadOwnedArtifacts(): OwnedArtifactsMap {
  try {
    const raw = localStorage.getItem(ARTIFACTS_OWNED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: OwnedArtifactsMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (isArtifactId(k) && typeof v === 'number' && v > 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveOwnedArtifacts(owned: OwnedArtifactsMap): void {
  try {
    localStorage.setItem(ARTIFACTS_OWNED_KEY, JSON.stringify(owned));
  } catch {
    // ignore storage errors
  }
}

export function loadEquippedArtifacts(): EquippedArtifactsMap {
  try {
    const raw = localStorage.getItem(ARTIFACTS_EQUIPPED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: EquippedArtifactsMap = {};
    for (const [heroId, artId] of Object.entries(parsed)) {
      if (isArtifactId(artId)) {
        out[heroId] = artId;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveEquippedArtifacts(equipped: EquippedArtifactsMap): void {
  try {
    localStorage.setItem(ARTIFACTS_EQUIPPED_KEY, JSON.stringify(equipped));
  } catch {
    // ignore storage errors
  }
}

export function addOwnedArtifactToMap(
  owned: OwnedArtifactsMap,
  artifactId: ArtifactId,
  quantity = 1
): OwnedArtifactsMap {
  const qty = Math.max(1, Math.floor(quantity));
  return {
    ...owned,
    [artifactId]: (owned[artifactId] ?? 0) + qty,
  };
}

export function addOwnedArtifact(artifactId: ArtifactId, quantity = 1): OwnedArtifactsMap {
  const next = addOwnedArtifactToMap(loadOwnedArtifacts(), artifactId, quantity);
  saveOwnedArtifacts(next);
  return next;
}

export function countArtifactEquipped(
  equipped: EquippedArtifactsMap,
  artifactId: ArtifactId,
  excludeHeroId?: string
): number {
  let count = 0;
  for (const [hId, aId] of Object.entries(equipped)) {
    if (excludeHeroId && hId === excludeHeroId) continue;
    if (aId === artifactId) count += 1;
  }
  return count;
}

export function getAvailableArtifactCopies(
  owned: OwnedArtifactsMap,
  equipped: EquippedArtifactsMap,
  artifactId: ArtifactId,
  forHeroId?: string
): number {
  const total = owned[artifactId] ?? 0;
  const usedByOthers = countArtifactEquipped(equipped, artifactId, forHeroId);
  return Math.max(0, total - usedByOthers);
}

/**
 * Equipa ou remove um artefato em uma personagem.
 * Se o jogador possuir menos cópias livres que o necessário, desvincula automaticamente
 * de quem já estava usando a mesma peça para manter o estoque consistente.
 */
export function equipArtifactPure(
  owned: OwnedArtifactsMap,
  equipped: EquippedArtifactsMap,
  heroId: string,
  artifactId: ArtifactId | null
): { equipped: EquippedArtifactsMap; swappedFromHeroId?: string } {
  const next: EquippedArtifactsMap = { ...equipped };
  if (!artifactId) {
    delete next[heroId];
    return { equipped: next };
  }
  const ownedCount = owned[artifactId] ?? 0;
  if (ownedCount <= 0) {
    return { equipped: next };
  }

  let swappedFromHeroId: string | undefined;
  const usedByOthers = Object.entries(next)
    .filter(([id, aId]) => id !== heroId && aId === artifactId)
    .map(([id]) => id);

  if (usedByOthers.length >= ownedCount) {
    swappedFromHeroId = usedByOthers[0];
    delete next[swappedFromHeroId];
  }

  next[heroId] = artifactId;
  return { equipped: next, swappedFromHeroId };
}

export function equipArtifactOnHero(
  heroId: string,
  artifactId: ArtifactId | null
): { equipped: EquippedArtifactsMap; swappedFromHeroId?: string } {
  const result = equipArtifactPure(
    loadOwnedArtifacts(),
    loadEquippedArtifacts(),
    heroId,
    artifactId
  );
  saveEquippedArtifacts(result.equipped);
  return result;
}

export function buyArtifactPure(
  coins: number,
  owned: OwnedArtifactsMap,
  artifactId: ArtifactId
): { ok: boolean; coins: number; owned: OwnedArtifactsMap; artifact?: ArtifactDef } {
  const def = getArtifactById(artifactId);
  if (!def || coins < def.price) {
    return { ok: false, coins, owned };
  }
  return {
    ok: true,
    coins: coins - def.price,
    owned: addOwnedArtifactToMap(owned, def.id, 1),
    artifact: def,
  };
}

export function applyArtifactStatBonuses<
  T extends {
    maxHp: number;
    maxMp: number;
    atk: number;
    def: number;
    res: number;
    mov: number;
  }
>(base: T, artifactId: string | null | undefined): T {
  const art = getArtifactById(artifactId);
  if (!art) return base;
  return {
    ...base,
    maxHp: base.maxHp + (art.bonusMaxHp ?? 0),
    maxMp: base.maxMp + (art.bonusMaxMp ?? 0),
    atk: art.bonusAtkPct ? Math.round(base.atk * (1 + art.bonusAtkPct / 100)) : base.atk,
    def: art.bonusDefPct ? Math.round(base.def * (1 + art.bonusDefPct / 100)) : base.def,
    res: art.bonusResPct ? Math.round(base.res * (1 + art.bonusResPct / 100)) : base.res,
    mov: base.mov + (art.bonusMov ?? 0),
  };
}

export function getArtifactMpRegenBonus(artifactId: string | null | undefined): number {
  return getArtifactById(artifactId)?.bonusMpRegen ?? 0;
}

export function getArtifactAccuracyBonusPct(artifactId: string | null | undefined): number {
  return getArtifactById(artifactId)?.bonusAccuracyPct ?? 0;
}

export function getArtifactEvasionBonusPct(artifactId: string | null | undefined): number {
  return getArtifactById(artifactId)?.bonusEvasionPct ?? 0;
}

export function getArtifactCritBonusPct(artifactId: string | null | undefined): number {
  return getArtifactById(artifactId)?.bonusCritPct ?? 0;
}

export function getArtifactMagDmgMultiplier(artifactId: string | null | undefined): number {
  const pct = getArtifactById(artifactId)?.bonusMagDmgPct ?? 0;
  return pct > 0 ? 1 + pct / 100 : 1;
}

export function getArtifactHealMultiplier(artifactId: string | null | undefined): number {
  const pct = getArtifactById(artifactId)?.bonusHealPct ?? 0;
  return pct > 0 ? 1 + pct / 100 : 1;
}

export function getTotalOwnedArtifactsCount(owned: OwnedArtifactsMap): number {
  return Object.values(owned).reduce((sum, n) => sum + (n ?? 0), 0);
}

/**
 * Converte um ID de ficha do Diário ou templateId em ID de personagem equipável.
 */
export function resolveEquippableHeroId(templateIdOrId: string): string | null {
  const norm = templateIdOrId.toLowerCase();
  const map: Record<string, string> = {
    sailor_moon: 'bunny',
    bunny_civil: 'bunny',
    bunny: 'bunny',
    sailor_mercury: 'ami',
    ami_civil: 'ami',
    ami: 'ami',
    sailor_mars: 'rei',
    rei_civil: 'rei',
    rei: 'rei',
    sailor_jupiter: 'makoto',
    makoto_civil: 'makoto',
    makoto: 'makoto',
    sailor_v: 'minako',
    sailor_venus: 'minako',
    minako_civil: 'minako',
    minako: 'minako',
    bloom_winx: 'bloom',
    bloom_civil: 'bloom',
    bloom: 'bloom',
    fairy_stella: 'stella',
    stella_winx: 'stella',
    stella_civil: 'stella',
    stella: 'stella',
    flora_winx: 'flora',
    flora_civil: 'flora',
    flora: 'flora',
    tecna_winx: 'tecna',
    tecna_civil: 'tecna',
    tecna: 'tecna',
    musa_winx: 'musa',
    musa_civil: 'musa',
    musa: 'musa',
    sky: 'sky',
    brandon: 'brandon',
    timmy: 'timmy',
    riven: 'riven',
    tuxedo_mask: 'tuxedo_mask',
    mamoru: 'tuxedo_mask',
    mirta: 'mirta',
  };
  return map[norm] ?? null;
}
