import { CombatHookListener, CombatHookState } from '../game/eventBus';
import { TAVERN_RELIC_REGISTRY } from '../game/catalysts';
import {
  ABYSS_SPARKS,
  BREW_GLASSES,
  BREW_INGREDIENTS,
  BREW_TECHNIQUES,
} from '../game/ritual';
import { CardTemplate, EnemyEntity, RelicId } from '../game/types';

export type ItemSlotType = 'glass' | 'ingredient' | 'technique' | 'kindling' | 'relic';

export interface ItemUnlockCondition {
  type: 'defeat_enemy' | 'tavern_level' | 'overflow_count';
  targetId?: string;
  value: number;
}

export interface ItemPluginHooks {
  onBattleStart?: (ctx: CombatHookState) => void;
  onTurnStart?: (ctx: CombatHookState) => void;
  onTurnEnd?: (ctx: CombatHookState) => void;
  onCardEnterCup?: (ctx: CombatHookState, slotIndex: number, card: CardTemplate) => void;
  onCupOverflow?: (ctx: CombatHookState, triggeringCard: CardTemplate, finalPotency: number) => void;
  onCardIncinerated?: (ctx: CombatHookState, burnedCard: CardTemplate) => void;
  onShieldChanged?: (ctx: CombatHookState, delta: number, currentShield: number) => void;
  onPlayerDamaged?: (
    ctx: CombatHookState,
    damage: number,
    preHitShield: number,
    attacker?: EnemyEntity | null
  ) => void;
  onSanityBreak?: (ctx: CombatHookState, enemy: EnemyEntity, thresholdIndex: number) => void;
}

export interface ItemPluginConfig {
  id: string;
  name: string;
  image: string; // Shorthand under public/assets/, e.g. 'brewing/glass_rocks.jpg' or 'items/relics/relic_01.png'
  flavorText: string;
  description: string;
  accentColor: string;
  slotType: ItemSlotType;
  archetype?: 'general' | 'frost' | 'fire' | 'thunder' | string;
  unlockedByDefault: boolean;
  unlockCondition?: ItemUnlockCondition;
  /** Glass-exclusive override: e.g. 2-slot speed cup, 3-slot standard cup, or 4-slot giant chalice */
  cupSpecOverride?: { slots: number; basePotency: number };
  hooks: ItemPluginHooks;
}

const GLASS_ARCHETYPE: Record<string, string> = {
  glass_rocks: 'fire',
  glass_chalice: 'frost',
  glass_horn: 'thunder',
};

const ING_ARCHETYPE: Record<string, string> = {
  frost_giant_ice: 'frost',
  styx_nectar: 'general',
  yggdrasil_charcoal: 'fire',
  abyss_lizard_gland: 'thunder',
  thor_beard_crystal: 'thunder',
};

const ING_IMAGE: Record<string, string> = {
  frost_giant_ice: 'brewing/ing_frost_shard.jpg',
  styx_nectar: 'brewing/ing_styx_nectar.jpg',
  yggdrasil_charcoal: 'brewing/ing_yggdrasil_char.jpg',
  abyss_lizard_gland: 'brewing/ing_wyrm_venom.jpg',
  thor_beard_crystal: 'brewing/ing_thor_crystal.png',
};

const TECH_IMAGE: Record<string, string> = {
  boston_shake: 'brewing/tech_hard_shake.jpg',
  glacier_stir: 'brewing/tech_spiral_stir.jpg',
  torch_sear: 'brewing/tech_torch_sear.jpg',
};

const KINDLING_IMAGE: Record<string, string> = {
  karma_flame: 'brewing/kindling_alchemy.jpg',
  frost_ember: 'brewing/kindling_frostfall.jpg',
  tribulation_thunder: 'brewing/kindling_thunder.jpg',
};

const KINDLING_ARCHETYPE: Record<string, string> = {
  karma_flame: 'fire',
  frost_ember: 'frost',
  tribulation_thunder: 'thunder',
};

/**
 * Unified Item & Relic Plugin Registry:
 * Consolidates ALL Glasses (3), Ingredients (5), Techniques (3), Kindlings (3), and Tavern Relics (12)
 * under one standardized `ItemPluginConfig` schema!
 */
export const ITEM_REGISTRY: Record<string, ItemPluginConfig> = {};

// 1. Register 3 Glasses
for (const g of BREW_GLASSES) {
  ITEM_REGISTRY[g.id] = {
    id: g.id,
    name: g.name,
    image: `brewing/${g.id}.jpg`,
    flavorText: g.subtitle,
    description: g.effect,
    accentColor: g.accentColor,
    slotType: 'glass',
    archetype: GLASS_ARCHETYPE[g.id] ?? 'general',
    unlockedByDefault: true,
    cupSpecOverride: { slots: 3, basePotency: 1.0 },
    hooks: {},
  };
}

// 2. Register 5 Ingredients
for (const ing of BREW_INGREDIENTS) {
  ITEM_REGISTRY[ing.id] = {
    id: ing.id,
    name: ing.name,
    image: ING_IMAGE[ing.id] ?? `brewing/ing_${ing.id}.jpg`,
    flavorText: ing.subtitle,
    description: `${ing.playerEffect}｜${ing.bossDebuff}`,
    accentColor: ing.accentColor,
    slotType: 'ingredient',
    archetype: ING_ARCHETYPE[ing.id] ?? 'general',
    unlockedByDefault: ing.id !== 'thor_beard_crystal',
    unlockCondition:
      ing.id === 'thor_beard_crystal'
        ? { type: 'defeat_enemy', targetId: 'thor_boss', value: 1 }
        : undefined,
    hooks: {},
  };
}

// 3. Register 3 Techniques
for (const tech of BREW_TECHNIQUES) {
  ITEM_REGISTRY[tech.id] = {
    id: tech.id,
    name: tech.name,
    image: TECH_IMAGE[tech.id] ?? `brewing/tech_${tech.id}.jpg`,
    flavorText: tech.subtitle,
    description: tech.effect,
    accentColor: tech.accentColor,
    slotType: 'technique',
    archetype:
      tech.id === 'glacier_stir' ? 'frost' : tech.id === 'torch_sear' ? 'fire' : 'thunder',
    unlockedByDefault: true,
    hooks: {},
  };
}

// 4. Register 3 Abyss Kindlings
for (const sp of ABYSS_SPARKS) {
  ITEM_REGISTRY[sp.id] = {
    id: sp.id,
    name: sp.name,
    image: KINDLING_IMAGE[sp.id] ?? `brewing/kindling_${sp.id}.jpg`,
    flavorText: sp.subtitle,
    description: sp.description,
    accentColor: sp.accentColor,
    slotType: 'kindling',
    archetype: KINDLING_ARCHETYPE[sp.id] ?? 'general',
    unlockedByDefault: sp.id !== 'tribulation_thunder',
    unlockCondition:
      sp.id === 'tribulation_thunder'
        ? { type: 'defeat_enemy', targetId: 'thor_boss', value: 1 }
        : undefined,
    hooks: {},
  };
}

// 5. Register all 12 Universal Tavern Relics
for (const relicId of Object.keys(TAVERN_RELIC_REGISTRY) as RelicId[]) {
  const r = TAVERN_RELIC_REGISTRY[relicId];
  ITEM_REGISTRY[relicId] = {
    id: relicId,
    name: r.name,
    image: `items/relics/${relicId}.png`,
    flavorText: relicId.toUpperCase().replace(/_/g, ' '),
    description: r.description,
    accentColor: r.accentColor,
    slotType: 'relic',
    archetype: 'general',
    unlockedByDefault: true,
    hooks: {
      onTurnStart: r.onTurnStart,
      onTurnEnd: r.onTurnEnd,
      onCupOverflow: r.onCupOverflow,
      onCardIncinerated: r.onCardIncinerated,
      onShieldChanged: r.onShieldChanged,
      onPlayerDamaged: r.onPlayerDamaged
        ? (ctx, damage, preHitShield, attacker) =>
            r.onPlayerDamaged?.(ctx, damage, preHitShield, 0, attacker)
        : undefined,
    },
  };
}

export function getItemsBySlotType(slotType: ItemSlotType): ItemPluginConfig[] {
  return Object.values(ITEM_REGISTRY).filter((i) => i.slotType === slotType);
}

/** Converts any `ItemPluginConfig` into a standard `CombatHookListener` for CombatEventBus */
export function itemPluginToHookListener(item: ItemPluginConfig): CombatHookListener {
  return {
    id: item.id,
    name: item.name,
    source: item.slotType,
    accentColor: item.accentColor,
    description: item.description,
    onTurnStart: item.hooks.onTurnStart,
    onTurnEnd: item.hooks.onTurnEnd,
    onCardPlayed: item.hooks.onCardEnterCup
      ? (state, card, isCupSlot, slotIndex) => {
          if (isCupSlot) item.hooks.onCardEnterCup?.(state, slotIndex, card);
        }
      : undefined,
    onCupOverflow: item.hooks.onCupOverflow,
    onCardIncinerated: item.hooks.onCardIncinerated,
    onShieldChanged: item.hooks.onShieldChanged,
    onPlayerDamaged: item.hooks.onPlayerDamaged
      ? (state, damage, preHitShield, _hitIdx, attacker) =>
          item.hooks.onPlayerDamaged?.(state, damage, preHitShield, attacker)
      : undefined,
  };
}

export function registerItemPlugin(plugin: ItemPluginConfig): void {
  ITEM_REGISTRY[plugin.id] = plugin;
}

/*
// === ADD NEW CONTENT TEMPLATE ===
registerItemPlugin({
  id: 'glass_speed_shot',
  name: '极速烈酒子弹杯',
  image: 'items/glass_speed_shot.png',
  flavorText: 'ABYSSAL SHOT GLASS',
  description: '仅 2 格容量即可触发【满溢】，基础风味倍率 0.85！',
  accentColor: '#f59e0b',
  slotType: 'glass',
  archetype: 'thunder',
  unlockedByDefault: true,
  cupSpecOverride: { slots: 2, basePotency: 0.85 },
  hooks: {
    onCupOverflow: (ctx) => {
      ctx.effects.addEnergy += 1;
    },
  },
});
*/
