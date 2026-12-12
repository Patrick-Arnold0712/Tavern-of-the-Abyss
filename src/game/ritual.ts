import {
  AbyssSparkId,
  BrewGlassId,
  BrewIngredientId,
  BrewTechniqueId,
  RitualModifiers,
  RitualRecipe,
  SynergyId,
} from './types';

export interface SynergySpec {
  id: SynergyId;
  name: string;
  subtitle: string;
  accentColor: string;
  description: string;
}

export const SYNERGY_SPECS: Record<SynergyId, SynergySpec> = {
  permafrost: {
    id: 'permafrost',
    name: '极寒永冻',
    subtitle: 'PERMAFROST RESONANCE',
    accentColor: '#38bdf8',
    description: '纯寒冰共鸣：每回合首次受击额外获得 +4 点护盾，且寒冰反震倍率 +20%！',
  },
  ash_nova: {
    id: 'ash_nova',
    name: '焚烬核爆',
    subtitle: 'ASH NOVA RESONANCE',
    accentColor: '#f97316',
    description: '纯烈焰共鸣：本局每焚烧 2 张牌，所有攻击牌基础伤害永久 +2！',
  },
  storm_overload: {
    id: 'storm_overload',
    name: '狂雷超载',
    subtitle: 'STORM OVERLOAD RESONANCE',
    accentColor: '#eab308',
    description: '纯劫雷共鸣：每回合首次触发酒杯第 3 格【满溢】时，额外恢复 +1 点精力！',
  },
  thunder_flame: {
    id: 'thunder_flame',
    name: '雷火超频',
    subtitle: 'THUNDER × FLAME BRIDGE',
    accentColor: '#fb923c',
    description: '双修共鸣（劫雷+业火）：每层【魂火】为多段攻击牌提供的每段额外伤害提升至 +2；本回合每【焚烧】1 张牌，当前酒杯风味倍率额外 +0.15！',
  },
  frost_flame: {
    id: 'frost_flame',
    name: '冰火淬甲',
    subtitle: 'FROST × FLAME BRIDGE',
    accentColor: '#f472b6',
    description: '双修共鸣（霜陨+业火）：每【焚烧】1 张牌立即获得 +4 点结界护盾并转化为 +1 层【寒霜荆棘】，滤牌的同时叠盾反伤！',
  },
  storm_frost: {
    id: 'storm_frost',
    name: '风雷冰壁',
    subtitle: 'STORM × FROST BRIDGE',
    accentColor: '#22d3ee',
    description: '双修共鸣（劫雷+霜陨）：每次触发第 3 格【满溢】清杯额外获得 +6 盾与 +2 层【寒霜荆棘】；当前护盾 ≥25 时，所有穿透雷伤每段基础伤害 +1！',
  },
  chaos_blend: {
    id: 'chaos_blend',
    name: '混沌特调',
    subtitle: 'CHAOS BLEND RESONANCE',
    accentColor: '#c084fc',
    description: '三系混搭共鸣：每回合抽牌数 +1，且每回合打出的第 1 张跨属性牌费用 -1！',
  },
};

export function detectRitualSynergy(recipe: RitualRecipe): SynergySpec {
  const has = (id: BrewIngredientId) => recipe.ingredients.includes(id);

  // 1. Pure Mono-Archetype Synergies
  if (
    recipe.glass === 'glass_chalice' &&
    has('frost_giant_ice') &&
    recipe.technique === 'glacier_stir' &&
    recipe.spark === 'frost_ember'
  ) {
    return SYNERGY_SPECS.permafrost;
  }

  if (
    recipe.glass === 'glass_rocks' &&
    has('yggdrasil_charcoal') &&
    recipe.technique === 'torch_sear' &&
    recipe.spark === 'karma_flame'
  ) {
    return SYNERGY_SPECS.ash_nova;
  }

  if (
    recipe.glass === 'glass_horn' &&
    (has('abyss_lizard_gland') || has('thor_beard_crystal')) &&
    recipe.technique === 'boston_shake' &&
    recipe.spark === 'tribulation_thunder'
  ) {
    return SYNERGY_SPECS.storm_overload;
  }

  // 2. Dual-Archetype Bridge Synergies (tally Frost / Flame / Thunder affinities)
  let frostScore = 0;
  let flameScore = 0;
  let thunderScore = 0;

  if (recipe.spark === 'frost_ember') frostScore += 3;
  if (recipe.spark === 'karma_flame') flameScore += 3;
  if (recipe.spark === 'tribulation_thunder') thunderScore += 3;

  if (recipe.glass === 'glass_chalice') frostScore += 1;
  if (recipe.glass === 'glass_rocks') flameScore += 1;
  if (recipe.glass === 'glass_horn') thunderScore += 1;

  if (recipe.technique === 'glacier_stir') frostScore += 1;
  if (recipe.technique === 'torch_sear') flameScore += 1;
  if (recipe.technique === 'boston_shake') thunderScore += 1;

  if (has('frost_giant_ice')) frostScore += 2;
  if (has('yggdrasil_charcoal')) flameScore += 2;
  if (has('abyss_lizard_gland')) thunderScore += 2;
  if (has('thor_beard_crystal')) thunderScore += 2;

  const ranked = [
    { key: 'frost', score: frostScore },
    { key: 'flame', score: flameScore },
    { key: 'thunder', score: thunderScore },
  ].sort((a, b) => b.score - a.score);

  // If two distinct elements are active (top 2 both > 0), trigger their dedicated Dual-Archetype Bridge!
  if (ranked[0].score > 0 && ranked[1].score > 0) {
    const pair = [ranked[0].key, ranked[1].key].sort().join('+');
    if (pair === 'flame+thunder') return SYNERGY_SPECS.thunder_flame;
    if (pair === 'flame+frost') return SYNERGY_SPECS.frost_flame;
    if (pair === 'frost+thunder') return SYNERGY_SPECS.storm_frost;
  }

  return SYNERGY_SPECS.chaos_blend;
}

export interface BrewGlassSpec {
  id: BrewGlassId;
  name: string;
  shortTitle: string;
  subtitle: string;
  accentColor: string;
  statTag: string;
  effect: string;
}

export interface BrewIngredientSpec {
  id: BrewIngredientId;
  name: string;
  subtitle: string;
  accentColor: string;
  liquidColor: string;
  onomatopoeia: string;
  playerEffect: string;
  bossDebuff: string;
  bossDebuffShort: string;
}

export interface BrewTechniqueSpec {
  id: BrewTechniqueId;
  name: string;
  shortTitle: string;
  subtitle: string;
  accentColor: string;
  gestureHint: string;
  effect: string;
  shortTag: string;
}

export interface AbyssSparkSpec {
  id: AbyssSparkId;
  name: string;
  shortPrefix: string;
  subtitle: string;
  archetype: string;
  accentColor: string;
  badgeText: string;
  description: string;
}

export const BREW_GLASSES: BrewGlassSpec[] = [
  {
    id: 'glass_rocks',
    name: '刻痕古典杯',
    shortTitle: '古典杯',
    subtitle: 'SCARRED ROCKS',
    accentColor: '#f59e0b',
    statTag: '攻击 +1',
    effect: '所有伤害牌基础伤害 +1',
  },
  {
    id: 'glass_chalice',
    name: '霜纹高脚杯',
    shortTitle: '高脚杯',
    subtitle: 'FROST CHALICE',
    accentColor: '#38bdf8',
    statTag: '护盾 +12',
    effect: '开局额外获得 +12 点结界护盾',
  },
  {
    id: 'glass_horn',
    name: '符文角杯',
    shortTitle: '角杯',
    subtitle: 'RUNE HORN',
    accentColor: '#c084fc',
    statTag: '首回合抽牌 +1',
    effect: '第 1 回合额外抽取 1 张手牌',
  },
];

export const BREW_INGREDIENTS: BrewIngredientSpec[] = [
  {
    id: 'frost_giant_ice',
    name: '霜巨人碎冰',
    subtitle: 'JOTUNHEIM SHARD',
    accentColor: '#38bdf8',
    liquidColor: '#00f0ff',
    onomatopoeia: 'CLINK!!',
    playerEffect: '开局护盾 +18、首回合抽牌 +1',
    bossDebuff: '心魔开局雷盾 -15（35 → 20）',
    bossDebuffShort: '雷盾 -15',
  },
  {
    id: 'styx_nectar',
    name: '冥河彼岸花蜜',
    subtitle: 'STYX SPIDER NECTAR',
    accentColor: '#4ade80',
    liquidColor: '#22c55e',
    onomatopoeia: 'SPLASH!!',
    playerEffect: '每回合首次【酒精度过载】豁免',
    bossDebuff: '心魔首回合【雷电连砸】降至 4×3',
    bossDebuffShort: '首击 4×3',
  },
  {
    id: 'yggdrasil_charcoal',
    name: '世界树焦炭木屑',
    subtitle: 'YGGDRASIL CHARCOAL',
    accentColor: '#fb923c',
    liquidColor: '#f97316',
    onomatopoeia: 'CRACKLE!!',
    playerEffect: '开局 1 层【魂火】，伤害牌基础 +2',
    bossDebuff: '心魔受到的【魂火】加成额外 +15%',
    bossDebuffShort: '魂火易伤 +15%',
  },
  {
    id: 'abyss_lizard_gland',
    name: '深渊雷蜥毒腺',
    subtitle: 'ABYSS DRAKE GLAND',
    accentColor: '#c084fc',
    liquidColor: '#9333ea',
    onomatopoeia: 'HISS!!',
    playerEffect: '开局手牌置入 1 张 0 费【烈酒焚纸滤渣】',
    bossDebuff: '心魔洗入的【浊酒残渣】变为 0 费',
    bossDebuffShort: '残渣 0 费',
  },
  {
    id: 'thor_beard_crystal',
    name: '雷神胡须雷晶',
    subtitle: 'THOR BEARD CRYSTAL',
    accentColor: '#fde047',
    liquidColor: '#eab308',
    onomatopoeia: 'ZAP!!',
    playerEffect: '开局洗入 1 张 0 费【妙尔尼尔残响】',
    bossDebuff: '心魔初始雷盾 -10',
    bossDebuffShort: '雷晶破盾 -10',
  },
];

export const BREW_TECHNIQUES: BrewTechniqueSpec[] = [
  {
    id: 'boston_shake',
    name: '暴风波士顿摇和',
    shortTitle: '沸腾',
    subtitle: 'TEMPEST SHAKE',
    accentColor: '#ffb703',
    gestureHint: '按住酒杯左右剧烈晃动摇和！',
    effect: '第 1 回合精力上限临时 +1（4/4），最大 HP -5（45）',
    shortTag: '首回合 4 精力 / HP 45',
  },
  {
    id: 'glacier_stir',
    name: '冰川螺旋搅和',
    shortTitle: '凝霜',
    subtitle: 'GLACIER STIR',
    accentColor: '#38bdf8',
    gestureHint: '按住杯口沿圆周画圈搅动 2 圈！',
    effect: '最大 HP +8（58），回合末留盾比例额外 +10%',
    shortTag: 'HP 58 / 留盾 +10%',
  },
  {
    id: 'torch_sear',
    name: '喷枪直火炙烤',
    shortTitle: '炙焰',
    subtitle: 'BLOWTORCH SEAR',
    accentColor: '#f97316',
    gestureHint: '长按酒杯持续喷火炙烤 1.2 秒！',
    effect: '所有第 3 格【满溢】结算最终倍率永久 +0.3',
    shortTag: '满溢倍率永久 +0.3',
  },
];

export const ABYSS_SPARKS: AbyssSparkSpec[] = [
  {
    id: 'karma_flame',
    name: '业火残芯',
    shortPrefix: '业火',
    subtitle: 'KARMA EMBER CORE',
    archetype: '烈焰焚烧流',
    accentColor: '#ff6b00',
    badgeText: '焚烧倍率 +0.4 · 魂火上限 3 层',
    description:
      '继承【炼丹烧刀子】被动：每焚烧 1 张手牌，酒杯最终伤害倍率永久 +0.4；【魂火】上限 3 层（每层 +25% 伤，回合末衰减 1 层）。',
  },
  {
    id: 'frost_ember',
    name: '霜陨余烬',
    shortPrefix: '霜陨',
    subtitle: 'FROSTFALL ASHES',
    archetype: '寒冰反震流',
    accentColor: '#00f0ff',
    badgeText: '留盾 30% · 反震 50%→75% · 连击递减 -15%',
    description:
      '回合结束保留 30% 护盾（冰川搅和达 40%）；受击按【受击前护盾 × 50%】反弹寒冰伤（忘川冰盐杯口升至 75%；单回合多段连击每次递减 15%，最低 15%），对 Boss 雷盾造成 130% 破盾伤害！',
  },
  {
    id: 'tribulation_thunder',
    name: '劫雷初火',
    shortPrefix: '劫雷',
    subtitle: 'TRIBULATION SPARK',
    archetype: '满溢劫雷流',
    accentColor: '#eab308',
    badgeText: '第 3 格满溢：+12 穿透雷伤并抽 1 牌',
    description:
      '每次打出第 3 格【满溢】原料入杯时，立刻引爆 12 点无视护盾的穿透劫雷伤害，并额外抽取 1 张手牌！',
  },
];

export const DEFAULT_RITUAL_RECIPE: RitualRecipe = {
  glass: 'glass_rocks',
  ingredients: ['frost_giant_ice', 'yggdrasil_charcoal'],
  technique: 'glacier_stir',
  spark: 'frost_ember',
  drinkName: '【霜陨·凝霜古典灵酿】',
};

export function getGlassSpec(id: BrewGlassId): BrewGlassSpec {
  return BREW_GLASSES.find((g) => g.id === id) ?? BREW_GLASSES[0];
}

export function getIngredientSpec(id: BrewIngredientId): BrewIngredientSpec {
  return BREW_INGREDIENTS.find((i) => i.id === id) ?? BREW_INGREDIENTS[0];
}

export function getTechniqueSpec(id: BrewTechniqueId): BrewTechniqueSpec {
  return BREW_TECHNIQUES.find((t) => t.id === id) ?? BREW_TECHNIQUES[0];
}

export function getSparkSpec(id: AbyssSparkId): AbyssSparkSpec {
  return ABYSS_SPARKS.find((s) => s.id === id) ?? ABYSS_SPARKS[0];
}

export function generateEnchantedDrinkName(recipe: RitualRecipe): string {
  const spark = getSparkSpec(recipe.spark);
  const tech = getTechniqueSpec(recipe.technique);
  const glass = getGlassSpec(recipe.glass);
  const suffix =
    recipe.spark === 'karma_flame'
      ? '烈饮'
      : recipe.spark === 'frost_ember'
      ? '寒酿'
      : '神饮';
  return `【${spark.shortPrefix}·${tech.shortTitle}${glass.shortTitle}${suffix}】`;
}

export function computeRitualModifiers(recipe: RitualRecipe): RitualModifiers {
  const has = (id: BrewIngredientId) => recipe.ingredients.includes(id);

  let maxPlayerHp = 50;
  let turn1MaxEnergy = 3;
  let shieldRetainRate = recipe.spark === 'frost_ember' ? 0.3 : 0;
  let fullCupPermMultBonus = 0;

  if (recipe.technique === 'boston_shake') {
    maxPlayerHp = 45;
    turn1MaxEnergy = 4;
  } else if (recipe.technique === 'glacier_stir') {
    maxPlayerHp = 58;
    shieldRetainRate += 0.1;
  } else if (recipe.technique === 'torch_sear') {
    fullCupPermMultBonus = 0.3;
  }

  // Vessel micro-bonuses
  const glassDmgBonus = recipe.glass === 'glass_rocks' ? 1 : 0;
  const glassShieldBonus = recipe.glass === 'glass_chalice' ? 12 : 0;
  const glassDrawBonus = recipe.glass === 'glass_horn' ? 1 : 0;

  const startPlayerShield = (has('frost_giant_ice') ? 18 : 0) + glassShieldBonus;
  const turn1BonusDraw = (has('frost_giant_ice') ? 1 : 0) + glassDrawBonus;
  const overloadThreshold = has('styx_nectar') ? 3 : 2;
  const startSoulFire = has('yggdrasil_charcoal') ? 1 : 0;
  const damageCardBaseBonus = (has('yggdrasil_charcoal') ? 2 : 0) + glassDmgBonus;
  const soulFirePerStackBonus = has('yggdrasil_charcoal') ? 0.4 : 0.25;
  const extraStarterCard07 = has('abyss_lizard_gland');

  const bossInitialShield = Math.max(
    0,
    35 - (has('frost_giant_ice') ? 15 : 0) - (has('thor_beard_crystal') ? 10 : 0)
  );
  const bossTurn1DamagePerHit = has('styx_nectar') ? 4 : 5;
  const dregsCostZero = has('abyss_lizard_gland');
  const freeMjolnirInDeck = has('thor_beard_crystal');
  const synergy = detectRitualSynergy(recipe);
  const baseReflectRate =
    recipe.spark === 'frost_ember' ? (synergy.id === 'permafrost' ? 0.7 : 0.5) : 0;

  const playerBuffTags: string[] = [];
  const bossDebuffTags: string[] = [];

  playerBuffTags.push(`${getGlassSpec(recipe.glass).name}：${getGlassSpec(recipe.glass).statTag}`);
  for (const ingId of recipe.ingredients) {
    const spec = getIngredientSpec(ingId);
    playerBuffTags.push(spec.playerEffect);
    bossDebuffTags.push(spec.bossDebuffShort);
  }
  playerBuffTags.push(getTechniqueSpec(recipe.technique).shortTag);

  return {
    maxPlayerHp,
    turn1MaxEnergy,
    startPlayerShield,
    turn1BonusDraw,
    startSoulFire,
    damageCardBaseBonus,
    soulFirePerStackBonus,
    extraStarterCard07,
    overloadThreshold,
    shieldRetainRate: Number(shieldRetainRate.toFixed(2)),
    baseReflectRate,
    burnGrantsMult: recipe.spark === 'karma_flame',
    fullCupPermMultBonus,
    fullCupThunderTrigger: recipe.spark === 'tribulation_thunder',
    bossInitialShield,
    bossTurn1DamagePerHit,
    dregsCostZero,
    freeMjolnirInDeck,
    synergyId: synergy.id,
    playerBuffTags,
    bossDebuffTags,
  };
}
