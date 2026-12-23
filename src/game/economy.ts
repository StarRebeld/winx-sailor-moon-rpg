import type { EconomyIconId, InventoryItem, Unit } from './types';

export const INITIAL_COINS = 100;

export const COINS_STORAGE_KEY = 'winx_sailor_tactical_coins_v1';
export const INVENTORY_STORAGE_KEY = 'winx_sailor_tactical_inventory_v1';

export interface ShopItemDefinition {
  id: string;
  name: string;
  price: number;
  healHp: number;
  healMp: number;
  iconKey: Exclude<EconomyIconId, 'coin'>;
  description: string;
}

export const SHOP_CATALOG: ShopItemDefinition[] = [
  {
    id: 'melonpan',
    name: 'Pão (Melonpan)',
    price: 30,
    healHp: 50,
    healMp: 0,
    iconKey: 'melonpan',
    description: 'Restaura +50 HP de um aliado.',
  },
  {
    id: 'cereais',
    name: 'Cereais',
    price: 45,
    healHp: 30,
    healMp: 15,
    iconKey: 'cereais',
    description: 'Restaura +30 HP e +15 MP de um aliado.',
  },
  {
    id: 'chocolate',
    name: 'Barra de Chocolate',
    price: 60,
    healHp: 0,
    healMp: 40,
    iconKey: 'chocolate',
    description: 'Restaura +40 MP de um aliado.',
  },
];

const BOSS_TEMPLATE_IDS = new Set([
  'icy',
  'darcy',
  'stormy',
  'mega_trix',
  'beryl',
  'galaxia',
]);

/**
 * Calculates coin reward when an enemy unit's HP reaches 0 in tactical battle:
 * - Boss (Trix / Rainha Beryl / Galáctica): +100 Moedas
 * - Elite / Portal Guard: +35 Moedas
 * - Common monster: +15 Moedas
 */
export function getEnemyCoinReward(unit: Pick<Unit, 'templateId' | 'title' | 'isBoss'>): number {
  if (unit.isBoss || BOSS_TEMPLATE_IDS.has(unit.templateId)) {
    return 100;
  }
  const idLower = unit.templateId.toLowerCase();
  const titleLower = unit.title.toLowerCase();
  if (
    idLower.includes('elite') ||
    idLower.includes('guard') ||
    titleLower.includes('elite') ||
    titleLower.includes('guarda') ||
    titleLower.includes('chefe')
  ) {
    return 100;
  }
  return 15;
}

export function getDefaultInventory(): InventoryItem[] {
  return [
    {
      id: 'pao_torrado',
      name: 'Pão Torrado',
      quantity: 2,
      healHp: 40,
      healMp: 0,
      iconKey: 'melonpan',
      description: 'Restaura +40 HP de um aliado.',
    },
  ];
}

export function addItemToInventory(
  inventory: InventoryItem[],
  itemDef: Omit<InventoryItem, 'quantity'>,
  addQty = 1
): InventoryItem[] {
  const existing = inventory.find((it) => it.id === itemDef.id);
  if (existing) {
    return inventory.map((it) =>
      it.id === itemDef.id ? { ...it, quantity: it.quantity + addQty } : it
    );
  }
  return [...inventory, { ...itemDef, quantity: addQty }];
}

export function consumeInventoryItem(
  inventory: InventoryItem[],
  itemId: string
): InventoryItem[] {
  return inventory
    .map((it) => (it.id === itemId ? { ...it, quantity: it.quantity - 1 } : it))
    .filter((it) => it.quantity > 0);
}

export function buyShopItem(
  coins: number,
  inventory: InventoryItem[],
  itemId: string
): { ok: boolean; coins: number; inventory: InventoryItem[]; item?: ShopItemDefinition } {
  const def = SHOP_CATALOG.find((s) => s.id === itemId);
  if (!def || coins < def.price) {
    return { ok: false, coins, inventory };
  }
  return {
    ok: true,
    coins: coins - def.price,
    inventory: addItemToInventory(inventory, {
      id: def.id,
      name: def.name,
      healHp: def.healHp,
      healMp: def.healMp,
      price: def.price,
      iconKey: def.iconKey,
      description: def.description,
    }),
    item: def,
  };
}

export function applyItemToUnit(
  unit: Unit,
  item: Pick<InventoryItem, 'healHp' | 'healMp' | 'purifies'>
): { unit: Unit; healedHp: number; healedMp: number; purifiedCount: number } {
  const hpGain = item.healHp > 0 ? Math.min(item.healHp, Math.max(0, unit.maxHp - unit.hp)) : 0;
  const mpAmt = item.healMp ?? 0;
  const mpGain = mpAmt > 0 ? Math.min(mpAmt, Math.max(0, unit.maxMp - unit.mp)) : 0;
  let nextStatuses = unit.statusEffects;
  let purifiedCount = 0;
  let nextStunned = unit.stunned;
  if (item.purifies) {
    if (unit.statusEffects?.length) {
      const remaining = unit.statusEffects.filter((s) => s.kind !== 'debuff');
      purifiedCount = unit.statusEffects.length - remaining.length;
      nextStatuses = remaining.length > 0 ? remaining : undefined;
    }
    if (unit.stunned) {
      nextStunned = false;
      purifiedCount += 1;
    }
  }
  return {
    unit: {
      ...unit,
      hp: Math.min(unit.maxHp, unit.hp + hpGain),
      mp: Math.min(unit.maxMp, unit.mp + mpGain),
      statusEffects: nextStatuses,
      stunned: nextStunned,
    },
    healedHp: hpGain,
    healedMp: mpGain,
    purifiedCount,
  };
}

export function formatItemEffectLabel(
  item: Pick<InventoryItem, 'healHp' | 'healMp' | 'purifies'>
): string {
  const parts: string[] = [];
  if (item.healHp > 0) parts.push(`+${item.healHp} HP`);
  if ((item.healMp ?? 0) > 0) parts.push(`+${item.healMp} MP`);
  if (item.purifies) parts.push('Purifica');
  return parts.join(' / ');
}

export function formatActualHealText(
  healedHp: number,
  healedMp: number,
  purifiedCount = 0
): string {
  const parts: string[] = [];
  if (healedHp > 0) parts.push(`+${healedHp} HP`);
  if (healedMp > 0) parts.push(`+${healedMp} MP`);
  if (purifiedCount > 0) parts.push('Purificado!');
  return parts.length > 0 ? parts.join(' ') : 'Já estava cheio!';
}
