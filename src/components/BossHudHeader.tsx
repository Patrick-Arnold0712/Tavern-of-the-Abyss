import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Snowflake, Skull, Zap, Flame, AlertTriangle } from 'lucide-react';
import { GiThorHammer, GiBeerHorn, GiLightningStorm } from 'react-icons/gi';
import { BossIntent } from '../game/types';
import { THOR_BOSS_CONFIG } from '../game/boss';

export interface SanityGaugeProps {
  sanityTicks: number[]; // e.g. [0.5] for normal mobs, [0.66, 0.33] for elites & Thor
  crossedTicks: number[];
  isInterrupted: boolean;
  isVulnerable: boolean;
  isFrenzy: boolean; // <= 20% Sanity
  thunderHitsThisTurn: number;
  isParalyzedNextTurn: boolean;
  iceDmgThisTurn: number;
  isChilledNoCurse: boolean;
  emberScorchStacks: number;
  reactiveAlert?: {
    kind: 'cup_snatcher' | 'bloodlust' | 'thunder_counter';
    label: string;
    detail: string;
  } | null;
}

interface BossHudHeaderProps {
  enemyName?: string;
  showRageMarker?: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  intent: BossIntent;
  turn: number;
  isRage: boolean;
  isFrozen: boolean;
  isFrostImmune: boolean;
  ritualDebuffs?: string[];
  turn1BaseDmg?: number;
  sanity?: SanityGaugeProps;
}

/**
 * Underground Dark Comic 1v1 【神智条 (Sanity Gauge)】 Command Header:
 * - Brass/Purple-Gold Sanity Break tick marks (50% for mobs; 66%/33% for elites & Boss)
 * - 20% Crimson Desperation Frenzy danger zone (+25% dmg, no shield, +25% pierce/overflow vuln)
 * - 3 Archetype Sanity Status Marks (神经麻痹 / 寒意凝滞 / 余烬灼心)
 * - Live Reactive AI dynamic intent banner & Sanity Break interrupt indicator
 */
export const BossHudHeader: React.FC<BossHudHeaderProps> = ({
  enemyName = THOR_BOSS_CONFIG.name,
  hp,
  maxHp,
  shield,
  intent,
  turn,
  isRage,
  isFrozen,
  isFrostImmune,
  ritualDebuffs = [],
  sanity,
}) => {
  const hpPercent = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const isFrenzy = sanity?.isFrenzy ?? (hp > 0 && hp / Math.max(1, maxHp) <= 0.2);
  const isBloodlust = sanity?.reactiveAlert?.kind === 'bloodlust';
  const isCupSnatch = sanity?.reactiveAlert?.kind === 'cup_snatcher';
  const isInterrupted = Boolean(sanity?.isInterrupted);

  const rageMult = (isRage ? THOR_BOSS_CONFIG.rageDamageMult : 1) * (isFrenzy ? 1.25 : 1) * (isBloodlust ? 1.6 : 1);
  const effectiveBaseDmg = intent.damagePerHit ?? 0;
  const shownHitDmg = effectiveBaseDmg ? Math.round(effectiveBaseDmg * rageMult) : 0;
  const shownHits =
    intent.type === 'multi_attack' && intent.hits
      ? Math.max(1, intent.hits - (sanity?.isParalyzedNextTurn ? 1 : 0))
      : intent.hits ?? 1;

  const sanityTicks = sanity?.sanityTicks ?? [0.66, 0.33];
  const crossedTicks = sanity?.crossedTicks ?? [];
  const nextUnbrokenTick = sanityTicks.find((t) => !crossedTicks.includes(t) && hp / Math.max(1, maxHp) > t);
  const isChargingBreakable =
    !isInterrupted &&
    !isFrozen &&
    nextUnbrokenTick !== undefined &&
    (intent.type === 'heavy_attack' || intent.type === 'multi_attack');

  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,580px)] flex flex-col items-center pointer-events-auto">
      {/* Main Ink-Framed Sanity Gauge Plate */}
      <div
        className={`relative w-full ink-panel comic-halftone px-3.5 py-2 transition-shadow ${
          isFrenzy ? 'ring-2 ring-[#ef4444] shadow-[0_0_24px_rgba(239,68,68,0.65),4px_5px_0px_#09090b]' : ''
        }`}
      >
        {/* Left & Right Hand-Drawn Iron Clasp Studs */}
        <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-7 bg-[#292524] border-[2.5px] border-[#09090b] shadow-[2px_2px_0px_#09090b] flex items-center justify-center text-[#d6cbb5]">
          <Skull className="w-3 h-3" />
        </span>
        <span className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-7 bg-[#292524] border-[2.5px] border-[#09090b] shadow-[2px_2px_0px_#09090b] flex items-center justify-center font-engraved text-[10px] font-black text-[#ffb703]">
          ᚦ
        </span>

        {/* Title Row */}
        <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <h2 className="font-calligraphy text-base md:text-lg font-black text-[#f5ebd6] tracking-wider comic-text-stroke-sm truncate">
              {enemyName}
            </h2>
            {isFrenzy && (
              <span
                title="濒醒狂乱（神智 ≤20%）：敌方攻击 +25%，但防御崩解（禁盾，穿透与满溢伤害 +25%）！"
                className="shrink-0 px-1.5 py-0.5 bg-[#991b1b] text-[#fef08a] border-2 border-[#09090b] text-[10px] font-black shadow-[2px_2px_0px_#09090b] animate-pulse"
              >
                🩸 执念狂乱(+25%伤/禁盾/易伤)
              </span>
            )}
            {isRage && (
              <span
                title="半血狂暴觉醒：全攻击 +25%，每回合开始自动获得 +10 护盾（狂乱禁盾时失效）"
                className="shrink-0 px-1.5 py-0.5 bg-[#7f1d1d] text-[#fef2f2] border-2 border-[#09090b] text-[10px] font-black shadow-[2px_2px_0px_#09090b]"
              >
                狂暴觉醒
              </span>
            )}
            {sanity?.isVulnerable && (
              <span
                title="理智震荡：本回合受到的伤害额外 +20%"
                className="shrink-0 px-1.5 py-0.5 bg-[#b45309] text-[#fef08a] border-2 border-[#09090b] text-[10px] font-black"
              >
                💥 易伤 +20%
              </span>
            )}
            {isFrostImmune && (
              <span
                title="抗寒：本回合免疫冻结效果"
                className="shrink-0 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#0c4a6e] text-[#bae6fd] border-2 border-[#09090b] text-[10px] font-black"
              >
                <Snowflake className="w-3 h-3" /> 抗寒
              </span>
            )}
            {ritualDebuffs.map((debuff, idx) => (
              <span
                key={idx}
                title={`特调引魔虚弱效果：${debuff}`}
                className="shrink-0 px-1.5 py-0.5 bg-[#450a0a] text-[#fca5a5] border-2 border-[#09090b] text-[9.5px] font-black shadow-[1px_1px_0px_#09090b]"
              >
                ▼ {debuff}
              </span>
            ))}
          </div>
          <span className="shrink-0 parchment-tag px-2 py-0.5 text-[10px] font-black">
            第 {turn} 回合
          </span>
        </div>

        {/* 【神智条 SANITY GAUGE】 with Brass/Purple-Gold Ticks + 20% Crimson Danger Zone */}
        <div className="flex items-center gap-2 px-1">
          <div className="relative flex-1 h-6 bg-[#0c0a09] border-[2.5px] border-[#09090b] overflow-hidden">
            {/* 20% Crimson Danger Zone Underlay */}
            <div
              title="20% 濒醒狂乱警戒区：低于此线敌方禁盾且受穿透/满溢伤害 +25%"
              className={`absolute inset-y-0 left-0 w-[20%] z-0 border-r-2 border-dashed border-[#ef4444]/80 ${
                isFrenzy ? 'bg-[#dc2626]/45 animate-pulse' : 'bg-[#7f1d1d]/30'
              }`}
            />

            {/* Delayed white damage trail */}
            <motion.div
              className="absolute inset-y-0 left-0 bg-[#e7dfd1]/85 ink-fill-jagged"
              initial={false}
              animate={{ width: `${hpPercent}%` }}
              transition={{ duration: 0.65, ease: 'easeOut', delay: 0.14 }}
            />

            {/* Jagged Sanity Ink Bar (turns molten crimson under <=20% Frenzy!) */}
            <motion.div
              className={`relative h-full ink-fill-jagged ${
                isFrenzy
                  ? 'bg-gradient-to-r from-[#991b1b] via-[#dc2626] to-[#f97316]'
                  : 'bg-gradient-to-r from-[#581c87] via-[#7e22ce] to-[#a855f7]'
              }`}
              initial={false}
              animate={{ width: `${hpPercent}%` }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            />

            {/* Brass / Purple-Gold Sanity Break Tick Marks */}
            {sanityTicks.map((ratio) => {
              const broken = crossedTicks.includes(ratio) || hp / Math.max(1, maxHp) <= ratio;
              const tickHp = Math.floor(maxHp * ratio);
              return (
                <div
                  key={ratio}
                  style={{ left: `${ratio * 100}%` }}
                  title={`神智刻度 (${Math.round(ratio * 100)}% · ${tickHp} 神智)：${
                    broken ? '已击穿打断' : '击穿即可灌醒打断敌方本回合行动并附加易伤 +20%！'
                  }`}
                  className={`absolute top-0 bottom-0 w-[3px] z-20 -translate-x-1/2 ${
                    broken
                      ? 'bg-[#57534e]/60'
                      : 'bg-[#fbbf24] shadow-[0_0_8px_#fbbf24]'
                  }`}
                />
              );
            })}

            <div className="absolute inset-0 z-20 flex items-center justify-between px-2 text-[11px] ink-num text-white">
              <span className="tracking-wider">神智 SANITY</span>
              <span>
                {hp} / {maxHp}
              </span>
            </div>
          </div>

          {/* Electric-Cyan Shield Block (crossed out in <=20% Frenzy!) */}
          <div
            title={isFrenzy ? '防御崩解（≤20% 神智）：无法获得任何新护盾' : '当前护盾'}
            className={`shrink-0 flex items-center gap-1 border-[2.5px] border-[#09090b] px-2 h-6 text-[11px] ink-num shadow-[2px_2px_0px_#09090b] ${
              isFrenzy
                ? 'bg-[#292524] text-[#78716c] line-through'
                : 'bg-[#082f49] text-[#38bdf8]'
            }`}
          >
            <Shield className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>{shield}</span>
          </div>
        </div>

        {/* 3 Archetype Sanity Status Marks Row */}
        {sanity && (
          <div className="mt-1.5 px-1 flex flex-wrap items-center gap-1.5 text-[10px] font-black">
            <span
              title="雷系印记【神经麻痹】：单回合受穿透雷伤 ≥5 次，下回合多段攻击次数 -1"
              className={`flex items-center gap-0.5 px-1.5 py-0.5 border border-[#09090b] ${
                sanity.isParalyzedNextTurn
                  ? 'bg-[#eab308] text-[#09090b] shadow-[0_0_10px_rgba(234,179,8,0.8)]'
                  : 'bg-[#1c1917] text-[#a8a29e]'
              }`}
            >
              <Zap className="w-3 h-3" />
              {sanity.isParalyzedNextTurn
                ? '神经麻痹(多段-1)'
                : `麻痹 ${sanity.thunderHitsThisTurn}/5`}
            </span>

            <span
              title="冰系印记【寒意凝滞】：单回合受反伤/冰满溢 ≥15 点，跳过本回合洗入诅咒"
              className={`flex items-center gap-0.5 px-1.5 py-0.5 border border-[#09090b] ${
                sanity.isChilledNoCurse
                  ? 'bg-[#38bdf8] text-[#09090b] shadow-[0_0_10px_rgba(56,189,248,0.8)]'
                  : 'bg-[#1c1917] text-[#a8a29e]'
              }`}
            >
              <Snowflake className="w-3 h-3" />
              {sanity.isChilledNoCurse
                ? '寒意凝滞(禁诅咒)'
                : `凝滞 ${sanity.iceDmgThisTurn}/15`}
            </span>

            <span
              title="火系印记【余烬灼心】：每层使敌方回合开始扣 3 点神智，且护盾获取 -30%"
              className={`flex items-center gap-0.5 px-1.5 py-0.5 border border-[#09090b] ${
                sanity.emberScorchStacks > 0
                  ? 'bg-[#9a3412] text-[#fef08a] shadow-[0_0_10px_rgba(249,115,22,0.7)]'
                  : 'bg-[#1c1917] text-[#a8a29e]'
              }`}
            >
              <Flame className="w-3 h-3" />
              {sanity.emberScorchStacks > 0
                ? `余烬灼心 ×${sanity.emberScorchStacks} (-${sanity.emberScorchStacks * 3}神智/-30%盾)`
                : '灼心 0'}
            </span>
          </div>
        )}
      </div>

      {/* Pinned Torn Parchment Sticky-Note Intent Badge (with Charge-Break & Reactive AI!) */}
      <motion.div
        key={`${turn}-${intent.name}-${isFrozen}-${isInterrupted}-${isBloodlust}-${isCupSnatch}`}
        initial={{ y: -8, opacity: 0, rotate: -2 }}
        animate={{ y: 0, opacity: 1, rotate: -0.8 }}
        className="group relative mt-1.5"
      >
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-3.5 h-3.5 rounded-full bg-[#991b1b] border-2 border-[#09090b] shadow-[1px_2px_0px_#09090b]" />

        <div
          className={`parchment-note comic-halftone-dark px-4 py-1 flex flex-col items-center gap-0.5 text-xs md:text-sm font-black tracking-wide ${
            isCupSnatch || isBloodlust ? 'ring-2 ring-[#ef4444]' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {isInterrupted ? (
              <>
                <Zap className="w-4 h-4 shrink-0 text-[#b45309] stroke-[2.8]" />
                <span className="text-[#92400e]">
                  【理智震荡 · 已灌醒打断】取消本回合行动！
                </span>
              </>
            ) : isFrozen ? (
              <>
                <Snowflake className="w-4 h-4 shrink-0 text-[#0369a1] stroke-[2.8]" />
                <span className="text-[#0c4a6e]">已冰封：本回合跳过行动</span>
              </>
            ) : isCupSnatch ? (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#b45309] animate-pulse" />
                <span className="text-[#9a3412]">
                  🍺 【贪杯变招 · 抢杯偷喝】未清杯则清空倍率并回 +15 神智！
                </span>
              </>
            ) : (
              <>
                {intent.type === 'multi_attack' && (
                  <GiThorHammer className="w-4 h-4 shrink-0 text-[#9a3412]" />
                )}
                {intent.type === 'shield_charge' && (
                  <GiBeerHorn className="w-4 h-4 shrink-0 text-[#0369a1]" />
                )}
                {intent.type === 'heavy_attack' && (
                  <GiLightningStorm className="w-4 h-4 shrink-0 text-[#991b1b]" />
                )}
                <span className="text-[#09090b]">
                  {isBloodlust && (
                    <span className="text-[#dc2626] mr-1">🩸【嗜血暴击×1.6】</span>
                  )}
                  【{intent.name}】
                  {intent.type === 'multi_attack' && (
                    <span className="text-[#991b1b]">
                      {' '}
                      {shownHitDmg}×{shownHits} 伤
                      {intent.shufflesDregs ? ' + 浊酒残渣' : ''}
                    </span>
                  )}
                  {intent.type === 'shield_charge' && (
                    <span className="text-[#0369a1]">
                      {' '}
                      {isFrenzy ? '禁盾(狂乱)' : `+${intent.shieldGain} 盾`}
                    </span>
                  )}
                  {intent.type === 'heavy_attack' && (
                    <span className="text-[#991b1b]"> {shownHitDmg} 点单体高伤</span>
                  )}
                </span>
              </>
            )}
          </div>

          {isChargingBreakable && nextUnbrokenTick !== undefined && (
            <span className="text-[10px] font-black text-[#7c2d12]">
              [蓄力中：击穿 {Math.round(nextUnbrokenTick * 100)}% 神智刻度（≤{Math.floor(maxHp * nextUnbrokenTick)}）即可灌醒打断]
            </span>
          )}
        </div>

        {/* Hover Parchment Detail Note */}
        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 top-full mt-2 w-80 ink-panel p-2.5 text-xs text-[#e7dfd1] z-40">
          {sanity?.reactiveAlert ? sanity.reactiveAlert.detail : intent.description}
        </div>
      </motion.div>
    </div>
  );
};
