import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ScrollText,
  Sparkles,
  Flame,
  Shield,
  Dices,
  Hammer,
  Wine,
  Skull,
  Heart,
  Trash2,
} from 'lucide-react';
import {
  BrewIngredientId,
  CardTemplateId,
  RelicId,
  RitualRecipe,
} from '../game/types';
import { CARD_TEMPLATES } from '../game/cards';
import { BREW_INGREDIENTS } from '../game/ritual';
import { TAVERN_RELIC_REGISTRY, rollRandomUnownedRelic } from '../game/catalysts';
import { soundEngine } from '../audio/soundEngine';

export type TavernEventId =
  | 'valkyrie_messenger'
  | 'black_market_alchemist'
  | 'abyss_gamble_table'
  | 'yggdrasil_root_ember'
  | 'styx_ferry_toll'
  | 'broken_thunder_anvil'
  | 'corrupted_cask'
  | 'midnight_hearth';

export const ALL_TAVERN_EVENT_IDS: TavernEventId[] = [
  'valkyrie_messenger',
  'black_market_alchemist',
  'abyss_gamble_table',
  'yggdrasil_root_ember',
  'styx_ferry_toll',
  'broken_thunder_anvil',
  'corrupted_cask',
  'midnight_hearth',
];

export type TavernEventOutcome =
  | { type: 'gain_relic_plus_curse'; relicId: RelicId; curseId: 'curse_01' }
  | { type: 'heal_and_remove_card'; heal: number; removeIndex: number | null }
  | { type: 'lose_hp_pick_rare'; hpLoss: number; cardId: CardTemplateId }
  | { type: 'sacrifice_ingredient_max_hp'; maxHpGain: number }
  | { type: 'gamble_energy_or_curses'; won: boolean }
  | { type: 'extra_elite_battle' }
  | { type: 'empower_spark' }
  | { type: 'add_cards'; cards: CardTemplateId[] }
  | { type: 'toll_shield_pick_card'; shieldPenalty: number; cardId: CardTemplateId }
  | { type: 'mutate_two_basics' }
  | { type: 'anvil_boost_attacks'; bonusDmg: number }
  | { type: 'anvil_overflow_aoe'; aoeDmg: number }
  | { type: 'cask_corrupt_power'; bonusDmg: number; curseId: 'curse_02' }
  | { type: 'cask_safe_shield'; bonusShield: number }
  | { type: 'refill_ingredient'; ingredientId: BrewIngredientId };

interface TavernEventModalProps {
  eventId: TavernEventId;
  eventNumber: number; // 1, 2, 3
  currentHp: number;
  maxHp: number;
  runDeck: CardTemplateId[];
  currentRecipe: RitualRecipe;
  unlockedIngredients: BrewIngredientId[];
  ownedRelics: RelicId[];
  onResolveEvent: (outcome: TavernEventOutcome, summary: string) => void;
}

const RARE_PICK_POOL: CardTemplateId[] = [
  'card_05',
  'card_11',
  'card_14',
  'card_17',
  'card_18',
  'card_19',
  'card_20',
  'card_21',
  'card_22',
];

const EVENT_METADATA: Record<
  TavernEventId,
  { title: string; subtitle: string; flavor: string }
> = {
  valkyrie_messenger: {
    title: '醉倒的瓦尔基里信使',
    subtitle: 'VALKYRIE MESSENGER',
    flavor: '一名折翼女武神趴在角落烂醉如泥，她怀里滚出一件阿斯加德遗物，却也散发着挥之不去的宿醉怨气。',
  },
  black_market_alchemist: {
    title: '黑市炼金走私客',
    subtitle: 'BLACK MARKET ALCHEMIST',
    flavor: '斗篷下露出几支泛着诡异荧光的秘药瓶。“要顶尖配方，就拿血或你柜子里的秘材来换。”',
  },
  abyss_gamble_table: {
    title: '裂隙深渊的赌桌',
    subtitle: 'ABYSSAL GAMBLE TABLE',
    flavor: '虚空裂缝中浮现一张刻满卢恩骰点的骨桌。命运从不怜悯胆小鬼——要么满载精力，要么血债血偿。',
  },
  yggdrasil_root_ember: {
    title: '世界树断根余烬',
    subtitle: 'YGGDRASIL ROOT EMBER',
    flavor: '吧台壁炉深处埋着一截仍在跳动金红火星的世界树断根，足以淬炼你的【归墟火种】。',
  },
  styx_ferry_toll: {
    title: '冥河渡船的过路费',
    subtitle: 'STYX FERRY TOLL',
    flavor: '无面摆渡人停船在酒馆后门，向你伸出枯骨手掌：“交点结界微光，或者把你手里的旧牌扔进冥河重铸。”',
  },
  broken_thunder_anvil: {
    title: '破碎的雷神铁砧',
    subtitle: 'BROKEN THUNDER ANVIL',
    flavor: '雷锤余威仍在铁砧上噼啪作响。你可以用它重锻手里的调酒技法，或是把满溢雷霆烙进酒杯。',
  },
  corrupted_cask: {
    title: '腐化酒桶的异变',
    subtitle: 'CORRUPTED CASK',
    flavor: '地窖最深处的一桶陈年烈酒渗出了黑紫雷毒——喝一口能令杀意暴涨，但也会引来毒雷反噬。',
  },
  midnight_hearth: {
    title: '归墟壁炉的午夜独酌',
    subtitle: 'MIDNIGHT HEARTH',
    flavor: '寒风暂歇。你可以静心擦杯疗伤并整理牌库，也可以趁机往特调杯里再追加一份秘材。',
  },
};

export const TavernEventModal: React.FC<TavernEventModalProps> = ({
  eventId,
  eventNumber,
  currentHp,
  maxHp,
  runDeck,
  currentRecipe,
  unlockedIngredients,
  ownedRelics,
  onResolveEvent,
}) => {
  const [subPicker, setSubPicker] = useState<'none' | 'remove_card' | 'pick_rare' | 'refill_ing'>('none');
  const [pendingMode, setPendingMode] = useState<string>('');

  const meta = EVENT_METADATA[eventId];

  const rareOptions = useMemo(() => {
    const shuffled = [...RARE_PICK_POOL].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }, [eventId]);

  const refillableIngredients = useMemo(
    () =>
      BREW_INGREDIENTS.filter(
        (ing) =>
          unlockedIngredients.includes(ing.id) && !currentRecipe.ingredients.includes(ing.id)
      ),
    [unlockedIngredients, currentRecipe.ingredients]
  );

  const nextRelic: RelicId = useMemo(
    () => rollRandomUnownedRelic(ownedRelics),
    [eventId, ownedRelics]
  );
  const nextRelicMeta = TAVERN_RELIC_REGISTRY[nextRelic];

  const renderChoices = () => {
    switch (eventId) {
      case 'valkyrie_messenger':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playServiceBell();
                onResolveEvent(
                  { type: 'gain_relic_plus_curse', relicId: nextRelic, curseId: 'curse_01' },
                  `获得通用遗物【${nextRelicMeta.name}】（${nextRelicMeta.description}），并洗入 1 张【宿醉耳鸣】`
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#ffb703]">
                <Sparkles className="w-4 h-4" />
                <span>顺走遗物酒囊</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                获得通用遗物 <span className="font-black text-[#fde68a]">【{nextRelicMeta.name}】</span>（{nextRelicMeta.description}），但洗入 1 张 <span className="text-[#f87171] font-black">【宿醉耳鸣】</span>。
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setPendingMode('heal15_remove');
                setSubPicker('remove_card');
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#38bdf8]">
                <Heart className="w-4 h-4" />
                <span>替她醒酒疗伤</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                恢复 <span className="font-black text-[#4ade80]">+15 点结界 HP</span>，并从牌库永久移除 1 张负面牌（或任意牌）。
              </p>
            </button>
          </div>
        );

      case 'black_market_alchemist':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setPendingMode('lose8_rare');
                setSubPicker('pick_rare');
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#fb923c]">
                <Skull className="w-4 h-4" />
                <span>以血换取禁方</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                失去 <span className="font-black text-[#f87171]">8 点结界 HP</span>，立即从 3 张稀有核心牌中挑选 1 张加入牌库。
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playShieldGain();
                onResolveEvent(
                  { type: 'sacrifice_ingredient_max_hp', maxHpGain: 15 },
                  '献祭秘材余料，结界最大 HP 永久 +15！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#4ade80]">
                <Heart className="w-4 h-4" />
                <span>献祭闲置秘材</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                献祭 1 份未使用的储物柜秘材，换取 <span className="font-black text-[#4ade80]">最大结界 HP 永久 +15</span> 并回复等量生命。
              </p>
            </button>
          </div>
        );

      case 'abyss_gamble_table':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                const won = Math.random() < 0.5;
                if (won) soundEngine.playServiceBell();
                else soundEngine.playBossHit(false);
                onResolveEvent(
                  { type: 'gamble_energy_or_curses', won },
                  won
                    ? '🎲 赌局大胜！每回合最大精力永久 +1！'
                    : '🎲 赌局失利！牌库被洗入 2 张【锈蚀神血】！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#c084fc]">
                <Dices className="w-4 h-4" />
                <span>掷下归墟骨骰</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                <span className="font-black text-[#4ade80]">50%</span> 每回合最大精力永久 +1；<span className="font-black text-[#f87171]">50%</span> 洗入 2 张诅咒【锈蚀神血】！
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playBossHit(true);
                onResolveEvent(
                  { type: 'extra_elite_battle' },
                  '⚔️ 砸碎赌桌！迎战额外精英伏击（胜后必掉遗物 + 稀有牌）！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#ef4444]">
                <Flame className="w-4 h-4" />
                <span>掀翻赌桌开战</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                立即触发一场 <span className="font-black text-[#ffb703]">额外精英对战</span>，胜利后必掉遗物与稀有牌！
              </p>
            </button>
          </div>
        );

      case 'yggdrasil_root_ember':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playIgnite();
                onResolveEvent(
                  { type: 'empower_spark' },
                  '🔥 世界树余烬淬炼完成：当前【归墟火种】被动永久强化！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#fb923c]">
                <Flame className="w-4 h-4" />
                <span>淬炼归墟火种</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                永久强化当前【归墟火种】核心数值（业火倍率更强 / 霜陨反震 +15% / 劫雷满溢雷伤 12→18）。
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playServiceBell();
                onResolveEvent(
                  { type: 'add_cards', cards: ['card_07', 'card_07'] },
                  '获得 2 张 0 费【烈酒焚纸滤渣】加入牌库！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#fde68a]">
                <Sparkles className="w-4 h-4" />
                <span>收集滤渣灰烬</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                立即向牌库加入 <span className="font-black text-[#fde68a]">2 张 0 费【烈酒焚纸滤渣】</span>（滤牌回费利器）。
              </p>
            </button>
          </div>
        );

      case 'styx_ferry_toll':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setPendingMode('toll6_rare');
                setSubPicker('pick_rare');
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#38bdf8]">
                <ScrollText className="w-4 h-4" />
                <span>缴纳结界过路费</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                开局护盾 <span className="font-black text-[#f87171]">-6</span>，立即从 3 张核心稀有牌中自选 1 张。
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playServiceBell();
                onResolveEvent(
                  { type: 'mutate_two_basics' },
                  '冥河重铸完成：2 张基础牌随机变异为稀有强力牌！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#c084fc]">
                <Sparkles className="w-4 h-4" />
                <span>冥河随机变异</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                随机将牌库中 <span className="font-black text-[#c084fc]">2 张基础牌</span> 异化升级为稀有卡牌！
              </p>
            </button>
          </div>
        );

      case 'broken_thunder_anvil':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playBossHit(false);
                onResolveEvent(
                  { type: 'anvil_boost_attacks', bonusDmg: 4 },
                  '⚒️ 雷神铁砧重锻：本局所有攻击牌基础伤害永久 +4！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#fb923c]">
                <Hammer className="w-4 h-4" />
                <span>重锻酒具锋芒</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                在铁砧上淬火强化，使本局所有攻击牌基础伤害永久 <span className="font-black text-[#fb923c]">+4</span>！
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playIceReflect();
                onResolveEvent(
                  { type: 'anvil_overflow_aoe', aoeDmg: 5 },
                  '⚡ 铁砧雷纹烙印：每次满溢额外对全体敌方造成 5 点穿透雷伤！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#fde047]">
                <Sparkles className="w-4 h-4" />
                <span>烙印满溢雷纹</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                每次触发第 3 格【满溢】时，额外对 <span className="font-black text-[#fde047]">全体敌方造成 5 点穿透伤害</span>！
              </p>
            </button>
          </div>
        );

      case 'corrupted_cask':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playIgnite();
                onResolveEvent(
                  { type: 'cask_corrupt_power', bonusDmg: 3, curseId: 'curse_02' },
                  '☠️ 饮下腐化烈酒：所有攻击牌永久 +3 伤，并洗入 1 张【雷毒反噬】！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#ef4444]">
                <Skull className="w-4 h-4" />
                <span>豪饮腐化原浆</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                所有攻击牌伤害永久 <span className="font-black text-[#fb923c]">+3</span>，但向牌库洗入 1 张 <span className="font-black text-[#f87171]">【雷毒反噬】</span>。
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playShieldGain();
                onResolveEvent(
                  { type: 'cask_safe_shield', bonusShield: 12 },
                  '🛡️ 封印腐化酒桶：每场战斗开局额外获得 +12 点结界护盾！'
                );
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#38bdf8]">
                <Shield className="w-4 h-4" />
                <span>稳妥封印酒桶</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                用结界封死酒桶，每场战斗开局稳妥获得 <span className="font-black text-[#38bdf8]">+12 点结界护盾</span>。
              </p>
            </button>
          </div>
        );

      case 'midnight_hearth':
      default:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setPendingMode('heal22_remove');
                setSubPicker('remove_card');
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#4ade80]">
                <Heart className="w-4 h-4" />
                <span>擦杯冥想疗伤</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                恢复 <span className="font-black text-[#4ade80]">+22 点结界 HP</span>（当前 {currentHp}/{maxHp}），并永久移除 1 张牌精简牌库。
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                if (refillableIngredients.length > 0) {
                  setSubPicker('refill_ing');
                } else {
                  onResolveEvent(
                    { type: 'cask_safe_shield', bonusShield: 10 },
                    '秘材已满，额外获得 +10 开局护盾！'
                  );
                }
              }}
              className="text-left p-4 bg-[#1c1917] hover:bg-[#292524] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 font-calligraphy text-lg font-black text-[#ffb703]">
                <Wine className="w-4 h-4" />
                <span>二次续杯加料</span>
              </div>
              <p className="mt-1.5 text-xs text-[#d6cbb5] leading-relaxed">
                从储物柜额外再挑 <span className="font-black text-[#ffb703]">1 份秘材</span> 融入当前酒杯，叠加其全部开局增益！
              </p>
            </button>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 px-4 py-6">
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 18 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="w-full max-w-3xl"
      >
        <div className="h-4 w-[102%] -ml-[1%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[3px_3px_0px_#09090b]" />

        <div className="ink-panel comic-halftone p-5 md:p-6 border-y-0">
          <div className="flex items-center justify-between border-b-2 border-[#57534e] pb-3 mb-4">
            <div>
              <div className="text-[11px] font-black tracking-[0.22em] text-[#ffb703]">
                长夜奇遇 · 事件 {eventNumber}/3 · {meta.subtitle}
              </div>
              <h2 className="font-calligraphy text-2xl md:text-3xl font-black text-[#f5ebd6] tracking-wider mt-0.5">
                【{meta.title}】
              </h2>
            </div>
            <div className="parchment-tag px-2.5 py-1 text-xs font-black">
              结界 {currentHp}/{maxHp}
            </div>
          </div>

          <p className="text-sm text-[#d6cbb5] leading-relaxed mb-5 bg-[#120e0c] border-2 border-[#09090b] p-3.5">
            {meta.flavor}
          </p>

          {subPicker === 'none' && renderChoices()}

          {subPicker === 'remove_card' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-black text-[#ffb703]">
                <span className="flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5" />
                  选择 1 张卡牌永久移出牌库（或直接跳过删牌）：
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const heal = pendingMode === 'heal15_remove' ? 15 : 22;
                    onResolveEvent(
                      { type: 'heal_and_remove_card', heal, removeIndex: null },
                      `恢复 +${heal} 点结界 HP！`
                    );
                  }}
                  className="parchment-tag px-2.5 py-1 text-[11px] font-black cursor-pointer"
                >
                  不删牌，仅回血
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                {runDeck.map((cid, idx) => {
                  const tmpl = CARD_TEMPLATES[cid];
                  return (
                    <button
                      key={`${cid}-${idx}`}
                      type="button"
                      onClick={() => {
                        soundEngine.playBurnCard();
                        const heal = pendingMode === 'heal15_remove' ? 15 : 22;
                        onResolveEvent(
                          { type: 'heal_and_remove_card', heal, removeIndex: idx },
                          `恢复 +${heal} HP 并永久移除【${tmpl.name}】！`
                        );
                      }}
                      className={`p-2 text-left border-2 border-[#09090b] hover:bg-[#3f1d1d] cursor-pointer ${
                        tmpl.theme === 'curse' ? 'bg-[#3b0a0a]' : 'bg-[#1c1917]'
                      }`}
                    >
                      <div className="font-black text-xs text-[#f5ebd6] truncate">{tmpl.name}</div>
                      <div className="text-[10px] text-[#a8a29e]">
                        {tmpl.unplayable ? '不可打' : `${tmpl.cost}费`} · {tmpl.theme === 'curse' ? '诅咒' : tmpl.kind === 'operation' ? '操作' : '原料'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {subPicker === 'pick_rare' && (
            <div className="space-y-3">
              <div className="text-xs font-black text-[#ffb703]">挑选 1 张稀有核心牌加入本局牌库：</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {rareOptions.map((cid) => {
                  const tmpl = CARD_TEMPLATES[cid];
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        soundEngine.playServiceBell();
                        if (pendingMode === 'lose8_rare') {
                          onResolveEvent(
                            { type: 'lose_hp_pick_rare', hpLoss: 8, cardId: cid },
                            `失去 8 HP，获得稀有牌【${tmpl.name}】！`
                          );
                        } else {
                          onResolveEvent(
                            { type: 'toll_shield_pick_card', shieldPenalty: 6, cardId: cid },
                            `开局护盾 -6，获得稀有牌【${tmpl.name}】！`
                          );
                        }
                      }}
                      className="p-3.5 text-left bg-[#1c1917] hover:bg-[#292524] border-[2.5px] border-[#09090b] shadow-[3px_3px_0px_#09090b] cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm text-[#fde68a]">{tmpl.name}</span>
                        <span className="px-1.5 py-0.5 bg-[#d6cbb5] text-[#09090b] text-[10px] font-black border border-[#09090b]">
                          {tmpl.cost}费
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#d6cbb5] leading-relaxed">
                        {tmpl.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {subPicker === 'refill_ing' && (
            <div className="space-y-3">
              <div className="text-xs font-black text-[#ffb703]">选择 1 份新秘材二次续杯：</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {refillableIngredients.map((ing) => (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playIceClink(3);
                      onResolveEvent(
                        { type: 'refill_ingredient', ingredientId: ing.id },
                        `二次续杯成功：融入【${ing.name}】！`
                      );
                    }}
                    className="p-3 text-left bg-[#1c1917] hover:bg-[#292524] border-[2.5px] border-[#09090b] cursor-pointer"
                  >
                    <div className="font-black text-sm" style={{ color: ing.accentColor }}>
                      {ing.name}
                    </div>
                    <div className="text-[11px] text-[#d6cbb5] mt-1">{ing.playerEffect}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="h-4 w-[102%] -ml-[1%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]" />
      </motion.div>
    </div>
  );
};
