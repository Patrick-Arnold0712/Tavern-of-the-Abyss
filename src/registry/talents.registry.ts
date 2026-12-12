import { CombatHookListener, CombatHookState } from '../game/eventBus';
import { SYNERGY_CATALYSTS } from '../game/catalysts';
import { SYNERGY_SPECS } from '../game/ritual';

/**
 * 1. ARCHETYPE REGISTRY (流派元数据 + 神智异常印记定义)
 */
export interface ArchetypePluginConfig {
  id: string;
  name: string;
  themeColor: string;
  kindlingId: string;
  sanityStatusEffect: {
    id: string;
    name: string;
    triggerSummary: string;
    effectSummary: string;
  };
}

export const ARCHETYPE_REGISTRY: Record<string, ArchetypePluginConfig> = {
  frost: {
    id: 'frost',
    name: '霜陨寒冰流',
    themeColor: '#38bdf8',
    kindlingId: 'frost_ember',
    sanityStatusEffect: {
      id: 'chill_stasis',
      name: '寒意凝滞',
      triggerSummary: '单回合受反伤或冰系满溢伤害 ≥15 点',
      effectSummary: '敌方本回合跳过所有洗入负面诅咒/残渣效果',
    },
  },
  fire: {
    id: 'fire',
    name: '业火焚烧流',
    themeColor: '#fb923c',
    kindlingId: 'karma_flame',
    sanityStatusEffect: {
      id: 'ember_scorch',
      name: '余烬灼心',
      triggerSummary: '焚烧卡牌或打出魂火核心牌叠加 1 层',
      effectSummary: '敌方回合开始每层扣除 3 点神智，且护盾获取 -30%',
    },
  },
  thunder: {
    id: 'thunder',
    name: '劫雷过载流',
    themeColor: '#eab308',
    kindlingId: 'tribulation_thunder',
    sanityStatusEffect: {
      id: 'nerve_paralyze',
      name: '神经麻痹',
      triggerSummary: '单回合受雷系多段穿透伤害 ≥5 次',
      effectSummary: '敌方下回合多段攻击次数 -1（最低降至 1 次）',
    },
  },
};

/**
 * 2. SYNERGY MATRIX REGISTRY (无限扩展的双修/纯系共鸣表)
 * Keyed by sorted `'archetypeA+archetypeB'` (e.g. `'fire+thunder'`, `'fire+frost'`, `'frost+thunder'`)
 * Unregistered combinations smoothly fall back to universal `chaos_blend`!
 */
export interface SynergyPluginConfig {
  id: string;
  pairKey: string; // e.g. 'frost+frost' | 'fire+thunder' | 'universal'
  name: string;
  accentColor: string;
  description: string;
  hookListener: CombatHookListener;
}

export const SYNERGY_REGISTRY: Record<string, SynergyPluginConfig> = {
  'frost+frost': {
    id: 'permafrost',
    pairKey: 'frost+frost',
    name: SYNERGY_SPECS.permafrost.name,
    accentColor: SYNERGY_SPECS.permafrost.accentColor,
    description: SYNERGY_SPECS.permafrost.description,
    hookListener: SYNERGY_CATALYSTS.permafrost,
  },
  'fire+fire': {
    id: 'ash_nova',
    pairKey: 'fire+fire',
    name: SYNERGY_SPECS.ash_nova.name,
    accentColor: SYNERGY_SPECS.ash_nova.accentColor,
    description: SYNERGY_SPECS.ash_nova.description,
    hookListener: SYNERGY_CATALYSTS.ash_nova,
  },
  'thunder+thunder': {
    id: 'storm_overload',
    pairKey: 'thunder+thunder',
    name: SYNERGY_SPECS.storm_overload.name,
    accentColor: SYNERGY_SPECS.storm_overload.accentColor,
    description: SYNERGY_SPECS.storm_overload.description,
    hookListener: SYNERGY_CATALYSTS.storm_overload,
  },
  'fire+thunder': {
    id: 'thunder_flame',
    pairKey: 'fire+thunder',
    name: SYNERGY_SPECS.thunder_flame.name,
    accentColor: SYNERGY_SPECS.thunder_flame.accentColor,
    description: SYNERGY_SPECS.thunder_flame.description,
    hookListener: SYNERGY_CATALYSTS.thunder_flame,
  },
  'fire+frost': {
    id: 'frost_flame',
    pairKey: 'fire+frost',
    name: SYNERGY_SPECS.frost_flame.name,
    accentColor: SYNERGY_SPECS.frost_flame.accentColor,
    description: SYNERGY_SPECS.frost_flame.description,
    hookListener: SYNERGY_CATALYSTS.frost_flame,
  },
  'frost+thunder': {
    id: 'storm_frost',
    pairKey: 'frost+thunder',
    name: SYNERGY_SPECS.storm_frost.name,
    accentColor: SYNERGY_SPECS.storm_frost.accentColor,
    description: SYNERGY_SPECS.storm_frost.description,
    hookListener: SYNERGY_CATALYSTS.storm_frost,
  },
  universal: {
    id: 'chaos_blend',
    pairKey: 'universal',
    name: SYNERGY_SPECS.chaos_blend.name,
    accentColor: SYNERGY_SPECS.chaos_blend.accentColor,
    description: SYNERGY_SPECS.chaos_blend.description,
    hookListener: SYNERGY_CATALYSTS.chaos_blend,
  },
};

export function resolveSynergyByPair(archA: string, archB: string): SynergyPluginConfig {
  const key = [archA, archB].sort().join('+');
  return SYNERGY_REGISTRY[key] ?? SYNERGY_REGISTRY.universal;
}

/**
 * 3. PERMANENT META-TALENT TREE REGISTRY (局末三选一永久点亮天赋树)
 */
export interface TalentPluginConfig {
  id: string;
  name: string;
  image?: string; // Optional shorthand under public/assets/, e.g. 'talents/talent_frost_wall.png'
  archetype: 'universal' | 'frost' | 'fire' | 'thunder' | string;
  maxLevel: 3;
  levelDescriptions: [string, string, string];
  hooks?: {
    onTurnStart?: (ctx: CombatHookState, level: number) => void;
    onCupOverflow?: (ctx: CombatHookState, level: number) => void;
    onCardIncinerated?: (ctx: CombatHookState, level: number) => void;
  };
}

export const TALENT_REGISTRY: Record<string, TalentPluginConfig> = {
  talent_frost_bastion: {
    id: 'talent_frost_bastion',
    name: '永冻壁垒',
    image: 'talents/talent_frost_bastion.png',
    archetype: 'frost',
    maxLevel: 3,
    levelDescriptions: ['每场战斗开局额外 +4 护盾', '每场战斗开局额外 +8 护盾', '每场战斗开局额外 +12 护盾与 +1 荆棘'],
    hooks: {
      onTurnStart: (ctx, lvl) => {
        if (ctx.turn === 1) ctx.effects.addShield += lvl * 4;
      },
    },
  },
  talent_ember_furnace: {
    id: 'talent_ember_furnace',
    name: '丹炉余温',
    image: 'talents/talent_ember_furnace.png',
    archetype: 'fire',
    maxLevel: 3,
    levelDescriptions: ['焚烧首牌获得 +1 魂火', '焚烧首牌获得 +1 魂火与 +3 盾', '焚烧首牌获得 +2 魂火与 +5 盾'],
    hooks: {
      onCardIncinerated: (ctx, lvl) => {
        ctx.effects.addSoulFire += lvl >= 3 ? 2 : 1;
        if (lvl >= 2) ctx.effects.addShield += lvl === 2 ? 3 : 5;
      },
    },
  },
  talent_storm_conduit: {
    id: 'talent_storm_conduit',
    name: '劫雷导流',
    image: 'talents/talent_storm_conduit.png',
    archetype: 'thunder',
    maxLevel: 3,
    levelDescriptions: ['满溢额外造成 3 点穿透雷伤', '满溢额外造成 6 点穿透雷伤', '满溢额外造成 10 点穿透雷伤'],
    hooks: {
      onCupOverflow: (ctx, lvl) => {
        ctx.effects.dealTargetPierceDmg += lvl === 1 ? 3 : lvl === 2 ? 6 : 10;
      },
    },
  },
  talent_tavern_cellar: {
    id: 'talent_tavern_cellar',
    name: '酒窖厚酿',
    image: 'talents/talent_tavern_cellar.png',
    archetype: 'universal',
    maxLevel: 3,
    levelDescriptions: ['结界最大 HP 永久 +5', '结界最大 HP 永久 +10', '结界最大 HP 永久 +16'],
  },
  talent_sober_mastery: {
    id: 'talent_sober_mastery',
    name: '千杯不醉',
    image: 'talents/talent_sober_mastery.png',
    archetype: 'universal',
    maxLevel: 3,
    levelDescriptions: ['满溢时酒杯倍率额外 +0.1', '满溢时酒杯倍率额外 +0.2', '满溢时酒杯倍率额外 +0.3 并清零过载'],
    hooks: {
      onCupOverflow: (ctx, lvl) => {
        ctx.effects.addCupPotency += lvl * 0.1;
        if (lvl >= 3) ctx.effects.resetOverload = true;
      },
    },
  },
};

const TALENT_STORAGE_KEY = 'tavern_of_the_abyss_talents_v1';

export function loadTalentLevels(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TALENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function upgradeTalentLevel(talentId: string): Record<string, number> {
  const levels = loadTalentLevels();
  const cfg = TALENT_REGISTRY[talentId];
  if (!cfg) return levels;
  const next = { ...levels, [talentId]: Math.min(cfg.maxLevel, (levels[talentId] ?? 0) + 1) };
  try {
    window.localStorage.setItem(TALENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

/** Draws up to 3 non-maxed permanent talents matching the player's primary archetype + universal pool */
export function rollEndOfRunTalentChoices(primaryArchetype: string): TalentPluginConfig[] {
  const levels = loadTalentLevels();
  const eligible = Object.values(TALENT_REGISTRY).filter(
    (t) =>
      (levels[t.id] ?? 0) < t.maxLevel &&
      (t.archetype === primaryArchetype || t.archetype === 'universal')
  );
  return [...eligible].sort(() => Math.random() - 0.5).slice(0, 3);
}

export function registerArchetypePlugin(plugin: ArchetypePluginConfig): void {
  ARCHETYPE_REGISTRY[plugin.id] = plugin;
}

export function registerSynergyPlugin(plugin: SynergyPluginConfig): void {
  SYNERGY_REGISTRY[plugin.pairKey] = plugin;
}

export function registerTalentPlugin(plugin: TalentPluginConfig): void {
  TALENT_REGISTRY[plugin.id] = plugin;
}

/*
// === ADD NEW CONTENT TEMPLATE ===
registerArchetypePlugin({
  id: 'venom',
  name: '冥毒蚀魂流',
  themeColor: '#4ade80',
  kindlingId: 'kindling_venom',
  sanityStatusEffect: {
    id: 'abyss_poison',
    name: '蚀魂剧毒',
    triggerSummary: '单回合施加毒伤 ≥10 点',
    effectSummary: '敌方每回合结束额外流失等量神智',
  },
});

registerTalentPlugin({
  id: 'talent_venom_vial',
  name: '毒瓶余韵',
  image: 'talents/talent_venom_vial.png',
  archetype: 'venom',
  maxLevel: 3,
  levelDescriptions: ['满溢附带 +2 毒伤', '满溢附带 +5 毒伤', '满溢附带 +9 毒伤'],
});
*/
