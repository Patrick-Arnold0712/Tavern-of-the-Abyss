import {
  AbyssSparkId,
  BaseSpirit,
  CardInstance,
  CardTemplate,
  CardTemplateId,
  GlassPreview,
  GlassSlot,
  RitualModifiers,
} from './types';

export const BASE_SPIRITS: BaseSpirit[] = [
  {
    id: 'asgard_ice',
    name: '亚斯加德冰酿',
    subtitle: 'ASGARDIAN FROST BREW',
    archetype: '寒冰反震流',
    description:
      '回合结束保留 25% 当前护盾；受到攻击时反弹等同于护盾值 50% 的寒冰伤害（搭配《忘川冰盐杯口》最高提升至 85%）。',
    accentColor: '#00f0ff',
    badgeText: '留盾 25% · 反震 50%→85%',
    unlockedByDefault: true,
  },
  {
    id: 'alchemy_flame',
    name: '炼丹烧刀子',
    subtitle: 'ALCHEMY SCORCHING BAIJIU',
    archetype: '烈焰焚烧流',
    description:
      '每焚烧 1 张手牌，伤害倍率永久 +0.4；【魂火】上限 3 层（每层 +25% 伤害，每回合结束衰减 1 层）。',
    accentColor: '#ff6b00',
    badgeText: '焚烧倍率 +0.4 · 魂火上限 3 层',
    unlockedByDefault: true,
  },
  {
    id: 'thor_thunder',
    name: '阿斯加德雷霆蜜酒',
    subtitle: 'MEAD OF MJÖLNIR',
    archetype: '雷神客卿限定',
    description: '每回合首次填满 3 格酒杯时，立刻追加 25 点雷霆真实伤害并恢复 5 点吧台结界！',
    accentColor: '#ffb703',
    badgeText: '满杯追加 25 真伤 + 5 结界',
    unlockedByDefault: false,
  },
];

export const CARD_TEMPLATES: Record<CardTemplateId, CardTemplate> = {
  card_01: {
    id: 'card_01',
    number: 'No. 01',
    name: '霜冻冰摇壶',
    subtitle: 'FROSTED COCKTAIL SHAKER',
    subBanner: '【冰镇技法】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'ice',
    isAttack: false,
    liquidColor: '#38bdf8',
    description: '获得 8 点结界护盾，抽取 1 张牌。',
    icon: 'shaker',
    baseDamage: 0,
    baseShield: 8,
  },
  card_02: {
    id: 'card_02',
    number: 'No. 02',
    name: '凿冰球凿',
    subtitle: 'HAND-CARVED ICE PICK',
    subBanner: '【冰镇技法 · 满溢震击】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'ice',
    isAttack: false,
    liquidColor: '#00f0ff',
    description: '获得 16 点结界护盾；若置于第 3 格触发满溢，额外获得 8 点护盾并立即对 Boss 造成当前护盾 60% 的寒冰冲击伤害。',
    icon: 'icepick',
    baseDamage: 0,
    baseShield: 16,
  },
  card_03: {
    id: 'card_03',
    number: 'No. 03',
    name: '螺旋吧勺引流',
    subtitle: 'SPIRAL BAR SPOON STIR',
    subBanner: '【冰镇技法】',
    cardTypeLabel: '操作',
    kind: 'operation',
    cost: 1,
    theme: 'ice',
    isAttack: false,
    liquidColor: '#7dd3fc',
    description: '当前结界护盾 +40%（单次最多额外增加 15 点），抽取 1 张牌。',
    icon: 'spoon',
  },
  card_04: {
    id: 'card_04',
    number: 'No. 04',
    name: '忘川冰盐杯口',
    subtitle: 'FROST-SALT RIMMED GLASS',
    subBanner: '【冰镇技法】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 2,
    theme: 'ice',
    isAttack: false,
    liquidColor: '#818cf8',
    description: '获得 6 点结界护盾，并获得 2 回合【寒冰反震】（将受击前护盾反震倍率提升至 75%，多段连击每次递减 15% 最低 15%，对 Boss 雷盾造成 130% 破盾伤害）。',
    icon: 'saltrim',
    baseDamage: 0,
    baseShield: 6,
  },
  card_05: {
    id: 'card_05',
    number: 'No. 05',
    name: '零度干冰倾注',
    subtitle: 'SUB-ZERO DRY ICE POUR',
    subBanner: '【冰镇极意 · 3杯格】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 3,
    theme: 'ice',
    isAttack: true,
    liquidColor: '#22d3ee',
    description:
      '无视心魔护盾造成 24 点穿透寒冰伤害；若为第 3 格入杯满溢，额外获得 12 点结界护盾并使其下回合冻结（解除后获得 1 回合【抗寒】）。',
    icon: 'dryice',
    baseDamage: 24,
    baseShield: 0,
  },
  card_06: {
    id: 'card_06',
    number: 'No. 06',
    name: '炙烤肉桂烟熏',
    subtitle: 'CHARRED CINNAMON SMOKE',
    subBanner: '【炙烤技法】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 0,
    theme: 'flame',
    isAttack: true,
    liquidColor: '#fb923c',
    description: '造成 4 点伤害，点燃 1 层【魂火】（若本回合已打出过其他 0 费牌，则改为自损 2 点结界 HP）。',
    icon: 'cinnamon',
    baseDamage: 4,
    baseShield: 0,
  },
  card_07: {
    id: 'card_07',
    number: 'No. 07',
    name: '烈酒焚纸滤渣',
    subtitle: 'FIRE-STRAINED LIQUOR',
    subBanner: '【炙烤技法 · 消耗】',
    cardTypeLabel: '操作',
    kind: 'operation',
    cost: 0,
    theme: 'flame',
    isAttack: false,
    exhaustOnPlay: true,
    liquidColor: '#f97316',
    description: '选择焚烧 1 张手牌，恢复 1 点精力。【消耗】',
    icon: 'strainer',
  },
  card_08: {
    id: 'card_08',
    number: 'No. 08',
    name: '过桶陈酿倾倒',
    subtitle: 'CHARRED BARREL AGED POUR',
    subBanner: '【炙烤技法】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'flame',
    isAttack: true,
    liquidColor: '#ff6b00',
    description: '造成 7 点伤害，本回合每打出 1 张牌额外 +4 点。',
    icon: 'barrel',
    baseDamage: 7,
    baseShield: 0,
  },
  card_09: {
    id: 'card_09',
    number: 'No. 09',
    name: '魔鬼椒苦精滴管',
    subtitle: 'DEMON PEPPER BITTERS',
    subBanner: '【炙烤技法】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'flame',
    isAttack: false,
    liquidColor: '#ff1e56',
    description: '随机焚烧 1 张手牌，本杯调酒伤害倍率永久 +0.4。',
    icon: 'pepper',
    baseDamage: 0,
    baseShield: 0,
  },
  card_10: {
    id: 'card_10',
    number: 'No. 10',
    name: '喷枪焦糖炙烤',
    subtitle: 'BLOWTORCH CARAMEL SEAR',
    subBanner: '【炙烤技法】',
    cardTypeLabel: '操作',
    kind: 'operation',
    cost: 2,
    theme: 'flame',
    isAttack: false,
    liquidColor: '#ffb703',
    description: '自损 5 点结界 HP，直接点燃 1 层【魂火】并使本杯额外 +12 点基础伤害。',
    icon: 'torch',
  },
  card_11: {
    id: 'card_11',
    number: 'No. 11',
    name: '燃烧苦艾酒塔',
    subtitle: 'BLAZING ABSINTHE PYRE',
    subBanner: '【炙烤技法 · 满溢终结】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 3,
    theme: 'flame',
    isAttack: true,
    liquidColor: '#e11d48',
    description: '造成 22 点伤害；若已点燃【魂火】，则本次伤害翻倍为 44 点。',
    icon: 'absinthe',
    baseDamage: 22,
    baseShield: 0,
  },
  card_12: {
    id: 'card_12',
    number: 'No. 12',
    name: '彼岸青柠压汁',
    subtitle: 'ABYSS LIME SQUEEZE',
    subBanner: '【萃取润滑】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 0,
    theme: 'utility',
    isAttack: false,
    liquidColor: '#a3e635',
    description: '抽取 1 张牌，随后选择将 1 张手牌放回抽牌堆顶；本杯调酒伤害倍率 -0.1。',
    icon: 'lime',
    baseDamage: 0,
    baseShield: 0,
  },
  card_14: {
    id: 'card_14',
    number: 'No. 14',
    name: '妙尔尼尔残响',
    subtitle: 'MJOLNIR ECHO',
    subBanner: '【劫雷 · 原料】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'thunder',
    isAttack: true,
    liquidColor: '#eab308',
    description: '造成 7 点穿透雷伤（无视护盾）。若置于酒杯第 3 格【满溢】，改为造成 3 次 6 点雷击并恢复 1 点精力。',
    icon: 'mjolnir',
    baseDamage: 7,
    baseShield: 0,
  },
  card_15: {
    id: 'card_15',
    number: 'No. 15',
    name: '超载雷浆',
    subtitle: 'OVERLOADED PLASMA',
    subBanner: '【劫雷 · 原料】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 0,
    theme: 'thunder',
    isAttack: false,
    liquidColor: '#a855f7',
    description: '本杯伤害倍率 +0.4。本回合免疫【酒精度过载】的额外费用惩罚（后续 0 费牌不涨费）。',
    icon: 'plasma',
    baseDamage: 0,
    baseShield: 0,
  },
  card_16: {
    id: 'card_16',
    number: 'No. 16',
    name: '引雷针冰块',
    subtitle: 'LIGHTNING ROD ICE',
    subBanner: '【劫雷 · 操作】',
    cardTypeLabel: '操作',
    kind: 'operation',
    cost: 1,
    theme: 'thunder',
    isAttack: false,
    liquidColor: '#38bdf8',
    description: '获得 8 点结界护盾；将 1 张 0 费衍生物【静电火花】（造成 4 点穿透雷伤，不触发过载，【消耗】）置入手牌。',
    icon: 'rod_ice',
    baseDamage: 0,
    baseShield: 8,
  },
  card_17: {
    id: 'card_17',
    number: 'No. 17',
    name: '黑雷淬火',
    subtitle: 'BLACK LIGHTNING QUENCH',
    subBanner: '【劫雷 · 操作】',
    cardTypeLabel: '操作',
    kind: 'operation',
    cost: 2,
    theme: 'thunder',
    isAttack: true,
    liquidColor: '#facc15',
    description: '造成 12 点穿透雷伤，直接【焚烧】手牌及抽牌堆中所有【浊酒残渣】；每焚烧 1 张额外抽 1 张牌。',
    icon: 'quench',
    baseDamage: 12,
    baseShield: 0,
  },
  card_18: {
    id: 'card_18',
    number: 'No. 18',
    name: '诸神黄昏余震',
    subtitle: 'RAGNAROK AFTERSHOCK',
    subBanner: '【劫雷 · 操作】',
    cardTypeLabel: '操作',
    kind: 'operation',
    cost: 1,
    theme: 'thunder',
    isAttack: true,
    liquidColor: '#fde047',
    description: '造成等同于本回合已入杯牌数 × 6 的穿透雷伤。若本回合已触发第 3 格【满溢】，此牌当前费用变为 0。',
    icon: 'aftershock',
    baseDamage: 0,
    baseShield: 0,
  },
  card_19: {
    id: 'card_19',
    number: 'No. 19',
    name: '星髓醒神露',
    subtitle: 'STAR-MARROW ELIXIR',
    subBanner: '【通用 · 消耗】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 0,
    theme: 'utility',
    isAttack: false,
    exhaustOnPlay: true,
    liquidColor: '#38bdf8',
    description: '恢复 1 点精力并抽 1 张牌（【消耗】）；若置于酒杯第 3 格【满溢】，改为恢复 2 点精力并抽 1 张牌。',
    icon: 'elixir',
    baseDamage: 0,
    baseShield: 0,
  },
  card_20: {
    id: 'card_20',
    number: 'No. 20',
    name: '瓦尔基里蜜酿',
    subtitle: 'VALKYRIE MEAD',
    subBanner: '【通用 · 消耗】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'utility',
    isAttack: false,
    exhaustOnPlay: true,
    liquidColor: '#f59e0b',
    description: '恢复 9 点结界生命值；若当前结界生命低于 50%，额外获得 6 点结界护盾（【消耗】）。',
    icon: 'mead',
    baseDamage: 0,
    baseShield: 0,
  },
  card_21: {
    id: 'card_21',
    number: 'No. 21',
    name: '奥丁独眼秘汤',
    subtitle: 'ALLFATHER BREW',
    subBanner: '【通用 · 全知】',
    cardTypeLabel: '原料',
    kind: 'ingredient',
    cost: 1,
    theme: 'utility',
    isAttack: false,
    liquidColor: '#c084fc',
    description: '获得 2 层【全知】状态：接下来打出的 2 张入杯卡牌会连续触发两次卡牌效果。',
    icon: 'allfather',
    baseDamage: 0,
    baseShield: 0,
  },
  card_22: {
    id: 'card_22',
    number: 'No. 22',
    name: '虹桥折光镜',
    subtitle: 'BIFROST PRISM',
    subBanner: '【通用 · 瞬发操作】',
    cardTypeLabel: '瞬发·不入杯',
    kind: 'operation',
    cost: 1,
    theme: 'utility',
    isAttack: false,
    noCupSlot: true,
    liquidColor: '#38bdf8',
    description: '选择当前手牌中的另 1 张牌，生成 1 张费用 -1（最低 0 费）且附带【消耗】词条的复制牌置入手牌。',
    icon: 'prism',
    baseDamage: 0,
    baseShield: 0,
  },
  card_23: {
    id: 'card_23',
    number: 'No. 23',
    name: '醒酒冰盐轻敲',
    subtitle: 'SOBERING SALT TAP',
    subBanner: '【通用 · 瞬发操作】',
    cardTypeLabel: '瞬发·不入杯',
    kind: 'operation',
    cost: 0,
    theme: 'utility',
    isAttack: false,
    noCupSlot: true,
    liquidColor: '#a3e635',
    description: '立即将本回合累计的【酒精度过载】计数归零，并获得【清冽增幅】（本回合下 1 张牌基础伤害或护盾 +4）。',
    icon: 'salt_tap',
    baseDamage: 0,
    baseShield: 0,
  },
  card_spark: {
    id: 'card_spark',
    number: 'TOKEN',
    name: '静电火花',
    subtitle: 'STATIC SPARK',
    subBanner: '【劫雷衍生 · 瞬发】',
    cardTypeLabel: '瞬发·不入杯',
    kind: 'operation',
    cost: 0,
    theme: 'thunder',
    isAttack: true,
    exhaustOnPlay: true,
    noCupSlot: true,
    liquidColor: '#fde047',
    description: '造成 4 点穿透雷伤（无视护盾），不触发【酒精度过载】。【消耗】',
    icon: 'spark',
    baseDamage: 4,
    baseShield: 0,
  },
  card_dregs: {
    id: 'card_dregs',
    number: 'CURSE',
    name: '浊酒残渣',
    subtitle: 'TURBID ABYSSAL DREGS',
    subBanner: '【负面干扰 · 消耗】',
    cardTypeLabel: '残渣',
    kind: 'ingredient',
    cost: 1,
    theme: 'curse',
    isAttack: false,
    exhaustOnPlay: true,
    liquidColor: '#4c1d95',
    description: '占 1 个酒杯格位，使本杯调酒最终倍率 -0.3；递酒结算后自动【消耗】销毁（可用废液桶或焚烧牌销毁）。',
    icon: 'dregs',
    baseDamage: 0,
    baseShield: 0,
  },
  curse_01: {
    id: 'curse_01',
    number: 'CURSE 01',
    name: '宿醉耳鸣',
    subtitle: 'HANGOVER TINNITUS',
    subBanner: '【诅咒 · 瞬发驱散】',
    cardTypeLabel: '瞬发·不入杯',
    kind: 'operation',
    cost: 1,
    theme: 'curse',
    isAttack: false,
    exhaustOnPlay: true,
    retain: true,
    noCupSlot: true,
    liquidColor: '#4c1d95',
    description: '【留存】回合末未打出则留在手牌并使下回合抽牌 -1；花费 1 费打出不占酒杯格，直接【消耗】移除。',
    icon: 'curse_tinnitus',
    baseDamage: 0,
    baseShield: 0,
  },
  curse_02: {
    id: 'curse_02',
    number: 'CURSE 02',
    name: '雷毒反噬',
    subtitle: 'THUNDER TOXIN BACKLASH',
    subBanner: '【诅咒 · 无法打出】',
    cardTypeLabel: '诅咒',
    kind: 'operation',
    cost: 0,
    theme: 'curse',
    isAttack: false,
    exhaustOnPlay: true,
    unplayable: true,
    liquidColor: '#7e22ce',
    description: '无法主动打出。抽到此牌瞬间扣除 3 点结界 HP（穿透护盾）并【消耗】；若被焚烧，改为对敌方造成 8 点穿透伤害！',
    icon: 'curse_toxin',
    baseDamage: 0,
    baseShield: 0,
  },
  curse_03: {
    id: 'curse_03',
    number: 'CURSE 03',
    name: '锈蚀神血',
    subtitle: 'RUSTED GODBLOOD',
    subBanner: '【诅咒 · 消耗】',
    cardTypeLabel: '诅咒',
    kind: 'ingredient',
    cost: 1,
    theme: 'curse',
    isAttack: false,
    exhaustOnPlay: true,
    liquidColor: '#7f1d1d',
    description: '占 1 个酒杯格，使本杯倍率 -0.4（最低 0.5）且本次入杯不计入第 3 格【满溢】，结算后【消耗】。',
    icon: 'curse_blood',
    baseDamage: 0,
    baseShield: 0,
  },
};

/** 16-card starter deck containing all 12 card templates */
export const STARTER_DECK_LIST: CardTemplateId[] = [
  'card_01',
  'card_01',
  'card_02',
  'card_02',
  'card_03',
  'card_04',
  'card_05',
  'card_06',
  'card_07',
  'card_08',
  'card_08',
  'card_09',
  'card_10',
  'card_11',
  'card_12',
  'card_12',
];

/** 16-card starter deck for Tribulation Thunder (劫雷初火) featuring all 5 Thunder cards */
export const THUNDER_DECK_LIST: CardTemplateId[] = [
  'card_14',
  'card_14',
  'card_15',
  'card_15',
  'card_16',
  'card_16',
  'card_17',
  'card_18',
  'card_18',
  'card_01',
  'card_01',
  'card_02',
  'card_02',
  'card_06',
  'card_12',
  'card_12',
];

let uidCounter = 1;

export function createCardInstance(templateId: CardTemplateId): CardInstance {
  return {
    uid: `card_${uidCounter++}_${templateId}`,
    templateId,
  };
}

export function createStarterDeck(): CardInstance[] {
  return shuffleArray(STARTER_DECK_LIST.map((id) => createCardInstance(id)));
}

export function createDeckForSpark(sparkId: AbyssSparkId): CardInstance[] {
  if (sparkId === 'tribulation_thunder') {
    return shuffleArray(THUNDER_DECK_LIST.map((id) => createCardInstance(id)));
  }
  return createStarterDeck();
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Pure simulation of how the current Soul Glass will resolve sequentially.
 * Accurately reflects: Permanent Mult, Glass Mult Bonus, Dregs (-0.3) & Lime (-0.1) penalties,
 * and Soul Fire (+25% per stack, max 3 stacks).
 */
export function calculateGlassPreview(
  slots: GlassSlot[],
  permanentDamageMult: number,
  glassDamageMultBonus: number,
  _baseSpiritId: string,
  cardsPlayedThisTurn: number,
  soulFireStacks: number,
  cupBonusFlatDamage: number,
  bossFrostImmune: boolean,
  ritualMods?: RitualModifiers,
  currentPlayerShield = 0
): GlassPreview {
  let dregsPenalty = 0;
  let slotMultSum = 0;
  for (const s of slots) {
    if (s.slotMultDelta) {
      slotMultSum += s.slotMultDelta;
      if (s.templateId === 'card_dregs') {
        dregsPenalty += s.slotMultDelta;
      }
    }
  }

  const hasBloodCurse = slots.some((s) => s.blocksOverflow);
  const fullCupBonus = slots.length === 3 && !hasBloodCurse;
  const torchBonus = fullCupBonus && ritualMods ? ritualMods.fullCupPermMultBonus : 0;
  // Universal 【魂火】 (max 5 stacks): each stack adds +2 flat base value to ALL Attack AND Shield cards!
  const clampedSoulFire = Math.min(5, Math.max(0, soulFireStacks));
  const soulFireFlatBonus = clampedSoulFire * 2;
  const soulFireBonusPct = soulFireFlatBonus;
  const dmgCardFlat = ritualMods?.damageCardBaseBonus ?? 0;

  const multFloor = hasBloodCurse ? 0.5 : 0.2;
  const finalMultiplier = Math.max(
    multFloor,
    Number((permanentDamageMult + glassDamageMultBonus + slotMultSum + torchBonus).toFixed(2))
  );

  let totalDamage = 0;
  let totalShield = 0;
  let willFreezeBoss = false;
  let grantsReflectTurns = 0;
  const slotDamages: number[] = [];
  const slotShields: number[] = [];

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const rawShieldBase = slot.baseShield + slot.bonusShield;
    const shieldGain =
      rawShieldBase > 0
        ? Math.round((rawShieldBase + soulFireFlatBonus) * slot.shieldBuffMult)
        : 0;
    if (shieldGain > 0) {
      totalShield += shieldGain;
    }

    if (slot.freezesBoss && !bossFrostImmune) {
      willFreezeBoss = true;
    }
    if (slot.grantsReflectTurns) {
      grantsReflectTurns = Math.max(grantsReflectTurns, slot.grantsReflectTurns);
    }

    let rawBase = slot.baseDamage + slot.bonusDamage;
    const hitCount = slot.multiHits ?? 1;
    if (rawBase > 0) {
      // 【雷火超频】: multi-hit attacks gain full +2 per SoulFire stack per hit (otherwise +1/stack on multi-hit, +2/stack on single-hit)
      const isMultiHit = hitCount > 1;
      const perHitSoulFire =
        isMultiHit && ritualMods?.synergyId !== 'thunder_flame'
          ? clampedSoulFire
          : soulFireFlatBonus;
      // 【风雷冰壁】: when playerShield >= 25, every hit of piercing thunder damage gains +1 base dmg
      const stormFrostBonus =
        ritualMods?.synergyId === 'storm_frost' &&
        currentPlayerShield >= 25 &&
        slot.isPierceTrueDamage
          ? 1
          : 0;
      rawBase += dmgCardFlat + perHitSoulFire + stormFrostBonus;
    }
    if (slot.scalesWithCardsPlayed) {
      rawBase += cardsPlayedThisTurn * 4;
    }
    if (slot.doublesWithSoulFire && clampedSoulFire > 0) {
      rawBase *= 2;
    }

    const addFlat = i === slots.length - 1 ? cupBonusFlatDamage : 0;
    const perHitDmg =
      rawBase + addFlat > 0
        ? Math.round((rawBase + addFlat) * slot.damageBuffMult * finalMultiplier)
        : 0;
    const dmg = perHitDmg * hitCount;

    totalDamage += dmg;
    slotDamages.push(dmg);
    slotShields.push(shieldGain);
  }

  if (slots.length === 0 && cupBonusFlatDamage > 0) {
    totalDamage += Math.round(cupBonusFlatDamage * finalMultiplier);
  }

  return {
    totalDamage,
    totalShield,
    finalMultiplier,
    dregsPenalty: Number(dregsPenalty.toFixed(1)),
    soulFireBonusPct,
    slotDamages,
    slotShields,
    willFreezeBoss,
    grantsReflectTurns,
    fullCupBonus,
  };
}

export interface HoverCardForecast {
  addedDamage: number;
  addedShield: number;
  projectedTotalDamage: number;
  projectedTotalShield: number;
  projectedMultiplier: number;
  isInstantDirect: boolean;
  triggersOverflow: boolean;
  summaryTag: string;
}

/**
 * Pure real-time forecast when hovering a hand card:
 * Computes exact damage/shield delta including SoulFire (+2/stack), Permanent Mult,
 * Cup Potency, Crisp Boost (+4), Event Attack Bonus, and Dual-Archetype Synergy bridges!
 */
export function forecastHoveredCard(
  templateId: CardTemplateId,
  currentGlass: GlassSlot[],
  currentPreview: GlassPreview,
  permanentDamageMult: number,
  glassDamageMultBonus: number,
  spiritId: string,
  cardsPlayedThisTurn: number,
  soulFireStacks: number,
  cupBonusFlatDamage: number,
  bossFrostImmune: boolean,
  ritualMods: RitualModifiers,
  currentPlayerShield: number,
  crispBoostActive: boolean,
  totalCupCardsThisTurn: number
): HoverCardForecast {
  const tmpl = CARD_TEMPLATES[templateId];
  const crispBonus = crispBoostActive ? 4 : 0;
  const clampedSoulFire = Math.min(5, Math.max(0, soulFireStacks));
  const soulFireFlat = clampedSoulFire * 2;
  const dmgFlat = ritualMods.damageCardBaseBonus;
  const willOverflow = !tmpl.noCupSlot && currentGlass.length === 2 && templateId !== 'curse_03';

  // Instant operation / direct-damage cards (show immediate damage/shield impact!)
  if (tmpl.kind === 'operation') {
    let directDmg = 0;
    let directShield = 0;
    let nextFlat = cupBonusFlatDamage;
    let nextSoulFire = soulFireStacks;
    let nextGlass = currentGlass;

    if (templateId === 'card_03') {
      directShield = Math.min(15, Math.round(currentPlayerShield * 0.4));
    } else if (templateId === 'card_10') {
      nextFlat += 12;
      nextSoulFire = Math.min(5, nextSoulFire + 1);
    } else if (templateId === 'card_16') {
      directShield = 8 + crispBonus + soulFireFlat;
    } else if (templateId === 'card_17') {
      directDmg = 12 + dmgFlat + crispBonus + soulFireFlat;
    } else if (templateId === 'card_18') {
      directDmg = Math.max(currentGlass.length, totalCupCardsThisTurn) * 6;
    } else if (templateId === 'card_spark') {
      directDmg = 4 + dmgFlat;
    }

    const projected = calculateGlassPreview(
      nextGlass,
      permanentDamageMult,
      glassDamageMultBonus,
      spiritId,
      cardsPlayedThisTurn + 1,
      nextSoulFire,
      nextFlat,
      bossFrostImmune,
      ritualMods,
      currentPlayerShield + directShield
    );

    const totalDmg = projected.totalDamage + directDmg;
    const totalShd = projected.totalShield + directShield;
    const addDmg = Math.max(0, totalDmg - currentPreview.totalDamage);
    const addShd = Math.max(0, totalShd - currentPreview.totalShield);

    const parts: string[] = [];
    if (addDmg > 0) parts.push(`实打 ${addDmg} 伤`);
    if (addShd > 0) parts.push(`实得 +${addShd} 盾`);
    if (willOverflow) parts.push('⚡ 满溢清杯');

    return {
      addedDamage: addDmg,
      addedShield: addShd,
      projectedTotalDamage: totalDmg,
      projectedTotalShield: totalShd,
      projectedMultiplier: projected.finalMultiplier,
      isInstantDirect: Boolean(tmpl.noCupSlot),
      triggersOverflow: willOverflow,
      summaryTag: parts.length > 0 ? parts.join(' · ') : tmpl.noCupSlot ? '瞬发战术效果' : '入杯增幅',
    };
  }

  // Ingredient card entering the Soul Glass
  const slotIndex = Math.min(2, currentGlass.length);
  const isThird = slotIndex === 2;
  let bonusDmg = crispBonus;
  let bonusShd = crispBonus;
  let multiHits = 1;
  let isPierce = false;
  let slotMultDelta = 0;

  if (templateId === 'card_02' && isThird) {
    bonusShd += 8;
  } else if (templateId === 'card_05') {
    isPierce = true;
    if (isThird) bonusShd += 12;
  } else if (templateId === 'card_14') {
    isPierce = true;
    if (isThird) {
      multiHits = 3;
    }
  } else if (templateId === 'card_09') {
    slotMultDelta = 0.4;
  } else if (templateId === 'card_15') {
    slotMultDelta = 0.4;
  } else if (templateId === 'card_12') {
    slotMultDelta = -0.1;
  } else if (templateId === 'card_dregs') {
    slotMultDelta = -0.3;
  } else if (templateId === 'curse_03') {
    slotMultDelta = -0.4;
  }

  const simulatedSlot: GlassSlot = {
    uid: '__preview__',
    templateId,
    slotIndex,
    baseDamage: templateId === 'card_14' && isThird ? 6 : tmpl.baseDamage ?? 0,
    baseShield: tmpl.baseShield ?? 0,
    bonusDamage: bonusDmg,
    bonusShield: bonusShd,
    damageBuffMult: 1,
    shieldBuffMult: 1,
    isPierceTrueDamage: isPierce,
    multiHits,
    scalesWithCardsPlayed: templateId === 'card_08',
    doublesWithSoulFire: templateId === 'card_11',
    slotMultDelta,
    blocksOverflow: templateId === 'curse_03',
    liquidColor: tmpl.liquidColor,
    canWithdraw: false,
    costPaid: tmpl.cost,
  };

  const simGlass = [...currentGlass.slice(0, 2), simulatedSlot];
  const nextSoulFire = templateId === 'card_06' ? Math.min(5, soulFireStacks + 1) : soulFireStacks;

  const projected = calculateGlassPreview(
    simGlass,
    permanentDamageMult,
    glassDamageMultBonus,
    spiritId,
    cardsPlayedThisTurn + 1,
    nextSoulFire,
    cupBonusFlatDamage,
    bossFrostImmune,
    ritualMods,
    currentPlayerShield
  );

  // Add instant overflow active slam (e.g. card_02 60% shield slam, tribulation_thunder +12 pierce)
  let extraOverflowDmg = 0;
  if (willOverflow && templateId === 'card_02') {
    extraOverflowDmg += Math.round((currentPlayerShield + projected.totalShield) * 0.6);
  }
  if (willOverflow && ritualMods.fullCupThunderTrigger) {
    extraOverflowDmg += 12;
  }

  const totalDmg = projected.totalDamage + extraOverflowDmg;
  const totalShd = projected.totalShield;
  const addDmg = Math.max(0, totalDmg - currentPreview.totalDamage);
  const addShd = Math.max(0, totalShd - currentPreview.totalShield);

  const parts: string[] = [];
  if (addDmg > 0) parts.push(`+${addDmg} 伤`);
  if (addShd > 0) parts.push(`+${addShd} 盾`);
  if (slotMultDelta > 0) parts.push(`倍率+${slotMultDelta.toFixed(1)}`);
  if (willOverflow) parts.push(`⚡满溢总伤 ${totalDmg}`);

  return {
    addedDamage: addDmg,
    addedShield: addShd,
    projectedTotalDamage: totalDmg,
    projectedTotalShield: totalShd,
    projectedMultiplier: projected.finalMultiplier,
    isInstantDirect: false,
    triggersOverflow: willOverflow,
    summaryTag: parts.length > 0 ? parts.join(' · ') : '入杯酿造',
  };
}

/** Recompute slot indices and positional bonuses after a slot is withdrawn */
export function recomputeGlassSlots(slots: GlassSlot[]): GlassSlot[] {
  return slots.map((slot, idx) => {
    const next: GlassSlot = { ...slot, slotIndex: idx };
    if (slot.templateId === 'card_05') {
      next.bonusShield = idx === 2 ? 12 : 0;
      next.freezesBoss = idx === 2;
    }
    return next;
  });
}

/** Blend hex colors of ingredients in the glass into a vivid cocktail gradient */
export function getGlassLiquidGradient(slots: GlassSlot[]): string {
  if (slots.length === 0) {
    return 'linear-gradient(180deg, rgba(184,41,255,0.18) 0%, rgba(16,8,32,0.5) 100%)';
  }
  if (slots.length === 1) {
    return `linear-gradient(180deg, ${slots[0].liquidColor}ee 0%, ${slots[0].liquidColor}88 100%)`;
  }
  if (slots.length === 2) {
    return `linear-gradient(180deg, ${slots[1].liquidColor}f2 0%, ${slots[0].liquidColor}d8 100%)`;
  }
  return `linear-gradient(180deg, ${slots[2].liquidColor}fa 0%, ${slots[1].liquidColor}ea 52%, ${slots[0].liquidColor}e0 100%)`;
}
