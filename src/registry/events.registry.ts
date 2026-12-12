import { BrewIngredientId, CardTemplateId, RelicId, RitualRecipe } from '../game/types';

export interface EventRunStateSnapshot {
  currentHp: number;
  maxHp: number;
  runDeck: CardTemplateId[];
  ownedRelics: RelicId[];
  currentRecipe: RitualRecipe;
  unlockedIngredients: BrewIngredientId[];
}

export interface EventChoiceEffect {
  healHp?: number;
  loseHp?: number;
  maxHpGain?: number;
  addRelic?: boolean;
  addCards?: CardTemplateId[];
  addBonusAttackDmg?: number;
  addBonusStartShield?: number;
  addOverflowAoeDmg?: number;
  empowerSpark?: boolean;
  triggerExtraElite?: boolean;
  summary: string;
}

export interface EventChoicePlugin {
  id: string;
  label: string;
  effectSummary: string;
  disabledIf?: (runState: EventRunStateSnapshot) => boolean;
  onSelect: (runState: EventRunStateSnapshot) => EventChoiceEffect;
}

export interface EventPluginConfig {
  id: string;
  title: string;
  subtitle: string;
  image?: string; // Optional shorthand under public/assets/, e.g. 'events/event_01.png'
  narrative: string;
  condition?: (runState: EventRunStateSnapshot) => boolean;
  choices: EventChoicePlugin[];
}

/**
 * Complete Hot-Pluggable Tavern Random Event Registry (Acts 2, 4, 6 non-repeating pool).
 * Add a new entry via `registerEventPlugin(...)` and it automatically joins the expedition pool!
 */
export const EVENT_REGISTRY: Record<string, EventPluginConfig> = {
  valkyrie_messenger: {
    id: 'valkyrie_messenger',
    title: '醉倒的瓦尔基里信使',
    subtitle: 'VALKYRIE MESSENGER',
    image: 'events/valkyrie_messenger.png',
    narrative:
      '一名折翼女武神趴在角落烂醉如泥，她怀里滚出一件阿斯加德遗物，却也散发着挥之不去的宿醉怨气。',
    choices: [
      {
        id: 'take_relic',
        label: '顺走遗物酒囊',
        effectSummary: '获得 1 件随机通用遗物，并洗入 1 张【宿醉耳鸣】',
        onSelect: () => ({
          addRelic: true,
          addCards: ['curse_01'],
          summary: '顺走了瓦尔基里遗物，但也染上了【宿醉耳鸣】！',
        }),
      },
      {
        id: 'heal_cleanse',
        label: '替她醒酒疗伤',
        effectSummary: '恢复 +15 点结界 HP 并移除 1 张负面牌',
        onSelect: () => ({
          healHp: 15,
          summary: '恢复了 +15 点结界生命！',
        }),
      },
    ],
  },
  black_market_alchemist: {
    id: 'black_market_alchemist',
    title: '黑市炼金走私客',
    subtitle: 'BLACK MARKET ALCHEMIST',
    image: 'events/black_market_alchemist.png',
    narrative: '斗篷下露出几支泛着诡异荧光的秘药瓶。“要顶尖配方，就拿血或你柜子里的秘材来换。”',
    choices: [
      {
        id: 'blood_for_rare',
        label: '以血换取禁方',
        effectSummary: '失去 8 点结界 HP，挑选 1 张稀有核心牌',
        disabledIf: (s) => s.currentHp <= 8,
        onSelect: () => ({
          loseHp: 8,
          summary: '以血换取了黑市禁方！',
        }),
      },
      {
        id: 'sacrifice_ing',
        label: '献祭闲置秘材',
        effectSummary: '最大结界 HP 永久 +15 并回复等量生命',
        onSelect: () => ({
          maxHpGain: 15,
          healHp: 15,
          summary: '献祭秘材余料，最大结界 HP 永久 +15！',
        }),
      },
    ],
  },
  abyss_gamble_table: {
    id: 'abyss_gamble_table',
    title: '裂隙深渊的赌桌',
    subtitle: 'ABYSSAL GAMBLE TABLE',
    image: 'events/abyss_gamble_table.png',
    narrative: '虚空裂缝中浮现一张刻满卢恩骰点的骨桌。命运从不怜悯胆小鬼——要么满载精力，要么血债血偿。',
    choices: [
      {
        id: 'roll_dice',
        label: '掷下归墟骨骰',
        effectSummary: '50% 最大精力永久 +1；50% 洗入 2 张【锈蚀神血】',
        onSelect: () => ({
          summary: '掷下了归墟骨骰！',
        }),
      },
      {
        id: 'flip_table',
        label: '掀翻赌桌开战',
        effectSummary: '立即迎战额外精英战（胜后必掉遗物 + 稀有牌）',
        onSelect: () => ({
          triggerExtraElite: true,
          summary: '掀翻赌桌，迎战额外精英伏击！',
        }),
      },
    ],
  },
  yggdrasil_root_ember: {
    id: 'yggdrasil_root_ember',
    title: '世界树断根余烬',
    subtitle: 'YGGDRASIL ROOT EMBER',
    image: 'events/yggdrasil_root_ember.png',
    narrative: '吧台壁炉深处埋着一截仍在跳动金红火星的世界树断根，足以淬炼你的【归墟火种】。',
    choices: [
      {
        id: 'empower',
        label: '淬炼归墟火种',
        effectSummary: '永久强化当前【归墟火种】核心数值',
        onSelect: () => ({
          empowerSpark: true,
          summary: '世界树余烬淬炼完成，当前火种永久强化！',
        }),
      },
      {
        id: 'collect_ash',
        label: '收集滤渣灰烬',
        effectSummary: '向牌库加入 2 张 0 费【烈酒焚纸滤渣】',
        onSelect: () => ({
          addCards: ['card_07', 'card_07'],
          summary: '收集了 2 张 0 费【烈酒焚纸滤渣】！',
        }),
      },
    ],
  },
  styx_ferry_toll: {
    id: 'styx_ferry_toll',
    title: '冥河渡船的过路费',
    subtitle: 'STYX FERRY TOLL',
    image: 'events/styx_ferry_toll.png',
    narrative: '无面摆渡人停船在酒馆后门，向你伸出枯骨手掌：“交点结界微光，或者把旧牌扔进冥河重铸。”',
    choices: [
      {
        id: 'pay_shield',
        label: '缴纳结界过路费',
        effectSummary: '开局护盾 -6，自选 1 张核心稀有牌',
        onSelect: () => ({
          addBonusStartShield: -6,
          summary: '缴纳了结界过路费，换得稀有核心牌！',
        }),
      },
      {
        id: 'mutate_cards',
        label: '冥河随机变异',
        effectSummary: '随机将 2 张基础牌变异为稀有牌',
        onSelect: () => ({
          summary: '2 张基础牌在冥河中重铸为稀有牌！',
        }),
      },
    ],
  },
  broken_thunder_anvil: {
    id: 'broken_thunder_anvil',
    title: '破碎的雷神铁砧',
    subtitle: 'BROKEN THUNDER ANVIL',
    image: 'events/broken_thunder_anvil.png',
    narrative: '雷锤余威仍在铁砧上噼啪作响。你可以重锻手里的调酒技法，或是把满溢雷霆烙进酒杯。',
    choices: [
      {
        id: 'boost_atk',
        label: '重锻酒具锋芒',
        effectSummary: '本局所有攻击牌基础伤害永久 +4',
        onSelect: () => ({
          addBonusAttackDmg: 4,
          summary: '所有攻击牌基础伤害永久 +4！',
        }),
      },
      {
        id: 'overflow_aoe',
        label: '烙印满溢雷纹',
        effectSummary: '每次【满溢】额外造成 5 点穿透雷伤',
        onSelect: () => ({
          addOverflowAoeDmg: 5,
          summary: '酒杯烙印雷纹：每次满溢额外造成 5 点穿透伤！',
        }),
      },
    ],
  },
  corrupted_cask: {
    id: 'corrupted_cask',
    title: '腐化酒桶的异变',
    subtitle: 'CORRUPTED CASK',
    image: 'events/corrupted_cask.png',
    narrative: '地窖最深处的一桶陈年烈酒渗出了黑紫雷毒——喝一口能令杀意暴涨，但也会引来毒雷反噬。',
    choices: [
      {
        id: 'drink_corrupt',
        label: '豪饮腐化原浆',
        effectSummary: '所有攻击牌永久 +3 伤，并洗入 1 张【雷毒反噬】',
        onSelect: () => ({
          addBonusAttackDmg: 3,
          addCards: ['curse_02'],
          summary: '豪饮腐化原浆：攻击永久 +3，洗入 1 张【雷毒反噬】！',
        }),
      },
      {
        id: 'seal_cask',
        label: '稳妥封印酒桶',
        effectSummary: '每场战斗开局稳妥获得 +12 点结界护盾',
        onSelect: () => ({
          addBonusStartShield: 12,
          summary: '封印酒桶：每场战斗开局获得 +12 盾！',
        }),
      },
    ],
  },
  midnight_hearth: {
    id: 'midnight_hearth',
    title: '归墟壁炉的午夜独酌',
    subtitle: 'MIDNIGHT HEARTH',
    image: 'events/midnight_hearth.png',
    narrative: '寒风暂歇。你可以静心擦杯疗伤并整理牌库，也可以趁机往特调杯里再追加一份秘材。',
    choices: [
      {
        id: 'meditate',
        label: '擦杯冥想疗伤',
        effectSummary: '恢复 +22 点结界 HP 并永久移除 1 张牌',
        onSelect: () => ({
          healHp: 22,
          summary: '擦杯冥想，恢复 +22 点结界生命！',
        }),
      },
      {
        id: 'refill',
        label: '二次续杯加料',
        effectSummary: '从储物柜追加 1 份新秘材融入当前酒杯',
        onSelect: () => ({
          summary: '二次续杯成功，叠加了新的开局秘材增益！',
        }),
      },
    ],
  },
};

export function getEligibleEventPlugins(
  runState: EventRunStateSnapshot,
  seenIds: string[]
): EventPluginConfig[] {
  const unseen = Object.values(EVENT_REGISTRY).filter(
    (ev) => !seenIds.includes(ev.id) && (!ev.condition || ev.condition(runState))
  );
  return unseen.length > 0 ? unseen : Object.values(EVENT_REGISTRY);
}

export function registerEventPlugin(plugin: EventPluginConfig): void {
  EVENT_REGISTRY[plugin.id] = plugin;
}

/*
// === ADD NEW CONTENT TEMPLATE ===
registerEventPlugin({
  id: 'event_09_loki_dice',
  title: '洛基的诡计铜币',
  subtitle: 'LOKI TRICKSTER COIN',
  image: 'events/event_09.png',
  narrative: '吧台角落坐着一名蒙面狡诈客，指尖翻动着一枚两面皆为蛇纹的古铜币。',
  condition: (runState) => runState.currentHp < runState.maxHp * 0.7,
  choices: [
    {
      id: 'accept_coin',
      label: '接下诡计铜币',
      effectSummary: '回复 +18 HP，但洗入 1 张【宿醉耳鸣】',
      onSelect: () => ({ healHp: 18, addCards: ['curse_01'], summary: '接下铜币回复 18 HP！' }),
    },
    {
      id: 'refuse_coin',
      label: '冷眼拒绝',
      effectSummary: '稳妥获得 +8 开局护盾',
      onSelect: () => ({ addBonusStartShield: 8, summary: '识破诡计，获得 +8 开局护盾！' }),
    },
  ],
});
*/
