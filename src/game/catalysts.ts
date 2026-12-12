import { CombatHookListener } from './eventBus';
import {
  AbyssSparkId,
  BrewGlassId,
  BrewIngredientId,
  BrewTechniqueId,
  RelicId,
  RitualRecipe,
  RunEventBonuses,
  SynergyId,
} from './types';
import { detectRitualSynergy } from './ritual';

/**
 * ============================================================================
 * 12 UNIVERSAL TAVERN RELICS (Rule-Bending Cross-Archetype Catalysts)
 * ============================================================================
 * Every relic registers directly onto the standardized CombatEventBus hooks.
 * To add a 13th relic in the future, simply append a new entry to TAVERN_RELIC_REGISTRY!
 */
export const TAVERN_RELIC_REGISTRY: Record<RelicId, CombatHookListener> = {
  valkyrie_flask: {
    id: 'valkyrie_flask',
    name: '瓦尔基里酒壶',
    source: 'relic',
    priority: 40,
    accentColor: '#38bdf8',
    description: '每次触发酒杯第 3 格【满溢】时，获得 +6 点结界护盾。',
    onCupOverflow(state) {
      state.effects.addShield += 6;
      state.effects.popups.push({
        target: 'player',
        text: '+6 护盾',
        color: '#38bdf8',
        subtext: '遗物·瓦尔基里酒壶',
      });
    },
  },
  odin_monocle: {
    id: 'odin_monocle',
    name: '独眼单片镜',
    source: 'relic',
    priority: 20,
    accentColor: '#fbbf24',
    description: '每回合开始时额外多抽 1 张牌。',
    onTurnStart(state) {
      state.effects.drawCards += 1;
    },
  },
  ash_brazier: {
    id: 'ash_brazier',
    name: '余烬铜炉',
    source: 'relic',
    priority: 35,
    accentColor: '#fb923c',
    description: '每【焚烧】1 张卡牌，立即获得 +1 层【魂火】与 +4 点护盾。',
    onCardIncinerated(state) {
      state.effects.addSoulFire += 1;
      state.effects.addShield += 4;
      state.effects.popups.push({
        target: 'player',
        text: '+1魂火 +4盾',
        color: '#fb923c',
        subtext: '遗物·余烬铜炉',
      });
    },
  },
  runic_ice_tongs: {
    id: 'runic_ice_tongs',
    name: '卢恩冰钳',
    source: 'relic',
    priority: 45,
    accentColor: '#00f0ff',
    description: '每当你获得护盾时，当前酒杯风味倍率（Potency）临时 +0.1。',
    onShieldChanged(state, delta) {
      if (delta > 0) {
        state.effects.addCupPotency += 0.1;
      }
    },
  },
  sober_bell: {
    id: 'sober_bell',
    name: '醒酒银铃',
    source: 'relic',
    priority: 15,
    accentColor: '#bae6fd',
    description: '每回合【酒精度过载】阈值 +1（前 3 张 0 费牌均免费）。',
    onTurnStart(state) {
      state.effects.overloadThresholdBonus += 1;
    },
  },
  thunder_tuning_fork: {
    id: 'thunder_tuning_fork',
    name: '雷霆音叉',
    source: 'relic',
    priority: 42,
    accentColor: '#fde047',
    description: '每次触发【满溢】时，对全体敌方造成 6 点穿透雷伤。',
    onCupOverflow(state) {
      state.effects.dealAllEnemiesPierceDmg += 6;
      state.effects.popups.push({
        target: 'boss',
        text: '-6 全体',
        color: '#fde047',
        subtext: '遗物·雷霆音叉',
      });
    },
  },
  cursed_corkscrew: {
    id: 'cursed_corkscrew',
    name: '诅咒开瓶器',
    source: 'relic',
    priority: 36,
    accentColor: '#c084fc',
    description: '每回合首次【焚烧】卡牌时，立即恢复 +1 点精力。',
    onCardIncinerated(state) {
      if (!state.corkscrewUsedThisTurn) {
        state.corkscrewUsedThisTurn = true;
        state.effects.addEnergy += 1;
        state.effects.popups.push({
          target: 'player',
          text: '+1 精力',
          color: '#c084fc',
          subtext: '遗物·诅咒开瓶器',
        });
      }
    },
  },
  frost_mirror_shard: {
    id: 'frost_mirror_shard',
    name: '寒霜镜片',
    source: 'relic',
    priority: 30,
    accentColor: '#38bdf8',
    description: '每回合首次受到攻击时，寒冰反震倍率额外 +20%。',
    onPlayerDamaged(state, _damage, _preHitShield, hitIndexInTurn) {
      if (hitIndexInTurn === 0) {
        state.effects.extraReflectRate += 0.2;
      }
    },
  },
  boiling_kettle: {
    id: 'boiling_kettle',
    name: '沸腾铜壶',
    source: 'relic',
    priority: 40,
    accentColor: '#f97316',
    description: '每回合每打出第 3 张牌，立即获得 +1 层【魂火】。',
    onCardPlayed(state) {
      if (state.cardsPlayedThisTurn > 0 && state.cardsPlayedThisTurn % 3 === 0) {
        state.effects.addSoulFire += 1;
        state.effects.popups.push({
          target: 'player',
          text: '+1 魂火',
          color: '#f97316',
          subtext: '遗物·沸腾铜壶',
        });
      }
    },
  },
  abyss_coaster: {
    id: 'abyss_coaster',
    name: '归墟杯垫',
    source: 'relic',
    priority: 50,
    accentColor: '#a855f7',
    description: '回合结束时，额外保留 15% 当前剩余结界护盾（可叠加）。',
    onTurnEnd(state) {
      state.effects.extraShieldRetainRate += 0.15;
    },
  },
  ember_stoker: {
    id: 'ember_stoker',
    name: '拨火铁钩',
    source: 'relic',
    priority: 25,
    accentColor: '#ef4444',
    description: '每回合开始时，若当前【魂火】≥ 2 层，对目标造成 6 点穿透焰伤。',
    onTurnStart(state) {
      if (state.soulFire >= 2) {
        state.effects.dealTargetPierceDmg += 6;
        state.effects.popups.push({
          target: 'boss',
          text: '-6 焰伤',
          color: '#ef4444',
          subtext: '遗物·拨火铁钩',
        });
      }
    },
  },
  bifrost_shaker: {
    id: 'bifrost_shaker',
    name: '虹桥摇壶',
    source: 'relic',
    priority: 44,
    accentColor: '#e0f2fe',
    description: '每次触发【满溢】时，抽 1 张牌并触发【清醒】（清零本回合过载计数）。',
    onCupOverflow(state) {
      state.effects.drawCards += 1;
      state.effects.resetOverload = true;
      state.effects.popups.push({
        target: 'player',
        text: '清醒 +1牌',
        color: '#e0f2fe',
        subtext: '遗物·虹桥摇壶',
      });
    },
  },
};

export const ALL_RELIC_IDS: RelicId[] = Object.keys(TAVERN_RELIC_REGISTRY) as RelicId[];

export function rollRandomUnownedRelic(owned: RelicId[]): RelicId {
  const pool = ALL_RELIC_IDS.filter((id) => !owned.includes(id));
  const candidates = pool.length > 0 ? pool : ALL_RELIC_IDS;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * ============================================================================
 * INITIAL CATALYSTS (Pre-Brewing Kindlings, Techniques, Glasses, Ingredients, Synergies)
 * ============================================================================
 * Treated identically to Relics on the CombatEventBus!
 */
export const KINDLING_CATALYSTS: Record<AbyssSparkId, (empowered: boolean) => CombatHookListener> = {
  karma_flame: (empowered) => ({
    id: 'kindling_karma_flame',
    name: '归墟火种 · 业火残芯',
    source: 'kindling',
    priority: 10,
    accentColor: '#f97316',
    description: `每【焚烧】1 张牌，永久伤害倍率 +${empowered ? '0.55' : '0.4'}。`,
    onCardIncinerated(state) {
      const bonus = empowered ? 0.55 : 0.4;
      state.effects.addPermanentMult += bonus;
      state.effects.popups.push({
        target: 'glass',
        text: `倍率+${bonus.toFixed(2)}`,
        color: '#f97316',
        subtext: '业火残芯·焚烧',
      });
    },
  }),
  frost_ember: (empowered) => ({
    id: 'kindling_frost_ember',
    name: '归墟火种 · 霜陨余烬',
    source: 'kindling',
    priority: 10,
    accentColor: '#38bdf8',
    description: `回合末留盾 30%，受击触发 ${empowered ? '65%' : '50%'} 寒冰反震（同回合递减 -15%）。`,
    onTurnEnd(state) {
      state.effects.extraShieldRetainRate += 0.3;
    },
    onPlayerDamaged(state) {
      state.effects.extraReflectRate += empowered ? 0.65 : 0.5;
    },
  }),
  tribulation_thunder: (empowered) => ({
    id: 'kindling_tribulation_thunder',
    name: '归墟火种 · 劫雷初火',
    source: 'kindling',
    priority: 10,
    accentColor: '#eab308',
    description: `每次触发【满溢】，劈出 ${empowered ? '18' : '12'} 点穿透雷伤并抽 1 张牌。`,
    onCupOverflow(state) {
      const dmg = empowered ? 18 : 12;
      state.effects.dealTargetPierceDmg += dmg;
      state.effects.drawCards += 1;
      state.effects.popups.push({
        target: 'boss',
        text: `-${dmg} 劫雷`,
        color: '#eab308',
        subtext: '劫雷初火·满溢',
      });
    },
  }),
};

export const TECHNIQUE_CATALYSTS: Record<BrewTechniqueId, CombatHookListener> = {
  boston_shake: {
    id: 'tech_boston_shake',
    name: '技法 · 暴风波士顿摇和',
    source: 'technique',
    priority: 18,
    accentColor: '#f59e0b',
    description: '第 1 回合精力上限临时 +1（最大 HP -5）。',
  },
  glacier_stir: {
    id: 'tech_glacier_stir',
    name: '技法 · 冰川螺旋搅和',
    source: 'technique',
    priority: 18,
    accentColor: '#38bdf8',
    description: '回合末留盾比例额外 +10%（最大 HP +8）。',
    onTurnEnd(state) {
      state.effects.extraShieldRetainRate += 0.1;
    },
  },
  torch_sear: {
    id: 'tech_torch_sear',
    name: '技法 · 喷枪直火炙烤',
    source: 'technique',
    priority: 18,
    accentColor: '#fb923c',
    description: '每次触发【满溢】时，永久伤害倍率 +0.3。',
    onCupOverflow(state) {
      state.effects.addPermanentMult += 0.3;
      state.effects.popups.push({
        target: 'glass',
        text: '永久倍率+0.3',
        color: '#fb923c',
        subtext: '喷枪直火炙烤',
      });
    },
  },
};

export const SYNERGY_CATALYSTS: Record<SynergyId, CombatHookListener> = {
  permafrost: {
    id: 'synergy_permafrost',
    name: '共鸣 · 极寒永冻',
    source: 'synergy',
    priority: 22,
    accentColor: '#38bdf8',
    description: '每回合首次受击额外获得 +4 点护盾，且反震倍率 +20%。',
    onPlayerDamaged(state) {
      if (!state.permafrostUsedThisTurn) {
        state.permafrostUsedThisTurn = true;
        state.effects.addShield += 4;
        state.effects.popups.push({
          target: 'player',
          text: '+4 护盾',
          color: '#38bdf8',
          subtext: '共鸣·极寒永冻',
        });
      }
      state.effects.extraReflectRate += 0.2;
    },
  },
  ash_nova: {
    id: 'synergy_ash_nova',
    name: '共鸣 · 焚烬核爆',
    source: 'synergy',
    priority: 22,
    accentColor: '#f97316',
    description: '本局每焚烧 2 张牌，所有攻击牌基础伤害永久 +2。',
  },
  storm_overload: {
    id: 'synergy_storm_overload',
    name: '共鸣 · 狂雷超载',
    source: 'synergy',
    priority: 22,
    accentColor: '#eab308',
    description: '每回合首次触发【满溢】时，额外恢复 +1 点精力。',
    onCupOverflow(state) {
      if (!state.stormOverloadUsedThisTurn) {
        state.stormOverloadUsedThisTurn = true;
        state.effects.addEnergy += 1;
        state.effects.popups.push({
          target: 'player',
          text: '+1 精力',
          color: '#fde047',
          subtext: '共鸣·狂雷超载',
        });
      }
    },
  },
  thunder_flame: {
    id: 'synergy_thunder_flame',
    name: '双修 · 雷火超频',
    source: 'synergy',
    priority: 22,
    accentColor: '#fb923c',
    description: '每层【魂火】为多段攻击牌每段提供 +2 基础伤害；本回合每【焚烧】1 张牌，当前酒杯倍率额外 +0.15。',
    onCardIncinerated(state) {
      state.effects.addCupPotency += 0.15;
      state.effects.popups.push({
        target: 'glass',
        text: '倍率+0.15',
        color: '#fb923c',
        subtext: '双修·雷火超频',
      });
    },
  },
  frost_flame: {
    id: 'synergy_frost_flame',
    name: '双修 · 冰火淬甲',
    source: 'synergy',
    priority: 22,
    accentColor: '#f472b6',
    description: '每【焚烧】1 张牌立即获得 +4 盾并转化为 +1 层【寒霜荆棘】。',
    onCardIncinerated(state) {
      state.effects.addShield += 4;
      state.effects.addFrostThorns += 1;
      state.effects.popups.push({
        target: 'player',
        text: '+4盾 +1荆棘',
        color: '#f472b6',
        subtext: '双修·冰火淬甲',
      });
    },
  },
  storm_frost: {
    id: 'synergy_storm_frost',
    name: '双修 · 风雷冰壁',
    source: 'synergy',
    priority: 22,
    accentColor: '#22d3ee',
    description: '每次【满溢】额外获得 +6 盾与 +2 层【寒霜荆棘】；护盾 ≥25 时穿透雷伤每段 +1 基础伤害。',
    onCupOverflow(state) {
      state.effects.addShield += 6;
      state.effects.addFrostThorns += 2;
      state.effects.popups.push({
        target: 'player',
        text: '+6盾 +2荆棘',
        color: '#22d3ee',
        subtext: '双修·风雷冰壁',
      });
    },
  },
  chaos_blend: {
    id: 'synergy_chaos_blend',
    name: '共鸣 · 混沌特调',
    source: 'synergy',
    priority: 22,
    accentColor: '#c084fc',
    description: '每回合额外抽 1 张牌，且首张跨属性牌费用 -1。',
    onTurnStart(state) {
      state.effects.drawCards += 1;
    },
  },
};

/**
 * Extensible Boss Phase Aura Registry:
 * Future Bosses (Odin, Loki, Hel, Surtr...) simply register a CombatHookListener here!
 */
export const THOR_BOSS_AURA: CombatHookListener = {
  id: 'boss_aura_thor',
  name: '雷神心魔 · 狂暴雷霆光环',
  source: 'boss_aura',
  priority: 80,
  accentColor: '#a855f7',
  description: '半血狂暴觉醒：每回合开始获得 +10 雷盾，全攻击伤害 +25%。',
  onEnemyPhaseChange(state, enemy) {
    state.effects.logs.push(`⚡ 【${enemy.name}】触发阶段转换：狂暴雷霆光环激活！`);
  },
};

/**
 * Compiles ALL active Run Catalysts (Pre-Brewing Initial Catalysts + Owned Tavern Relics + Boss Auras)
 * into a single unified listener array for the CombatEventBus.
 */
export function buildRunCatalysts(
  recipe: RitualRecipe,
  ownedRelics: RelicId[],
  bonuses: RunEventBonuses,
  isThorBoss: boolean
): CombatHookListener[] {
  const list: CombatHookListener[] = [];

  // 1. Kindling Initial Catalyst
  list.push(KINDLING_CATALYSTS[recipe.spark](bonuses.sparkEmpowered));

  // 2. Technique Initial Catalyst
  list.push(TECHNIQUE_CATALYSTS[recipe.technique]);

  // 3. Synergy Initial Catalyst
  const synergy = detectRitualSynergy(recipe);
  list.push(SYNERGY_CATALYSTS[synergy.id]);

  // 4. Glass & Ingredient lightweight descriptors (for unified inspection)
  const glassNames: Record<BrewGlassId, string> = {
    glass_rocks: '刻痕古典杯',
    glass_chalice: '霜纹高脚杯',
    glass_horn: '符文角杯',
  };
  list.push({
    id: `glass_${recipe.glass}`,
    name: `器皿 · ${glassNames[recipe.glass]}`,
    source: 'glass',
    priority: 12,
    accentColor: '#d6cbb5',
    description: '初始调酒器皿增益已生效。',
  });

  if (recipe.ingredients.includes('styx_nectar' as BrewIngredientId)) {
    list.push({
      id: 'ing_styx_nectar',
      name: '秘材 · 冥河彼岸花蜜',
      source: 'ingredient',
      priority: 14,
      accentColor: '#a855f7',
      description: '每回合首次【酒精度过载】豁免。',
      onTurnStart(state) {
        state.effects.overloadThresholdBonus += 1;
      },
    });
  }

  // 5. All Owned Universal Tavern Relics
  for (const relicId of ownedRelics) {
    const relic = TAVERN_RELIC_REGISTRY[relicId];
    if (relic) list.push(relic);
  }

  // 6. Event Anvil Overflow AOE Hook
  if (bonuses.overflowAoeDmg > 0) {
    list.push({
      id: 'event_anvil_aoe',
      name: '雷神铁砧 · 满溢雷纹',
      source: 'relic',
      priority: 48,
      accentColor: '#fde047',
      description: `每次【满溢】对全体敌方造成 ${bonuses.overflowAoeDmg} 点穿透雷伤。`,
      onCupOverflow(state) {
        state.effects.dealAllEnemiesPierceDmg += bonuses.overflowAoeDmg;
      },
    });
  }

  // 7. Boss Phase Aura Hook
  if (isThorBoss) {
    list.push(THOR_BOSS_AURA);
  }

  return list;
}
