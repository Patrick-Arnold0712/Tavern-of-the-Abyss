import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Zap } from 'lucide-react';
import { GiThorHammer, GiBeerHorn, GiLightningStorm } from 'react-icons/gi';
import { BossIntent } from '../game/types';
import { THOR_BOSS_CONFIG } from '../game/boss';
import { ThorMotionController } from '../live2d/ThorMotionController';
import { ThorLive2DCanvas } from './ThorLive2DCanvas';

interface BossDisplayProps {
  hp: number;
  maxHp: number;
  shield: number;
  intent: BossIntent;
  hitFlash: boolean;
  isAttacking: boolean;
  turn: number;
  controller: ThorMotionController;
  watchCup: boolean;
  isRage: boolean;
}

export const BossDisplay: React.FC<BossDisplayProps> = ({
  hp,
  maxHp,
  shield,
  intent,
  hitFlash,
  isAttacking,
  turn,
  controller,
  watchCup,
  isRage,
}) => {
  const hpPercent = Math.max(0, Math.min(100, (hp / maxHp) * 100));

  const intentBadgeColor =
    intent.type === 'heavy_attack'
      ? 'bg-[#ff1e56] text-white border-black shadow-[0_0_20px_rgba(255,30,86,0.8),4px_4px_0px_#000]'
      : intent.type === 'multi_attack'
      ? 'bg-[#ff6b00] text-black border-black shadow-[0_0_16px_rgba(255,107,0,0.7),4px_4px_0px_#000]'
      : 'bg-[#00f0ff] text-black border-black shadow-[0_0_16px_rgba(0,240,255,0.7),4px_4px_0px_#000]';

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center pt-1">
      {/* Intent Telegraph Bubble Above Boss Head */}
      <motion.div
        key={`${turn}-${intent.name}`}
        initial={{ y: -12, opacity: 0, scale: 0.9 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        className="group relative z-20 mb-2"
      >
        <div
          className={`flex items-center gap-2.5 px-4 py-1.5 border-[3px] font-black text-sm md:text-base tracking-wide ${intentBadgeColor}`}
        >
          {intent.type === 'multi_attack' && <GiThorHammer className="w-5 h-5" />}
          {intent.type === 'shield_charge' && <GiBeerHorn className="w-5 h-5" />}
          {intent.type === 'heavy_attack' && (
            <GiLightningStorm className="w-5 h-5 animate-pulse" />
          )}

          <span>
            意图预告：【{intent.name}】
            {intent.type === 'multi_attack' && ` ${intent.damagePerHit} × ${intent.hits} 伤害`}
            {intent.type === 'shield_charge' && ` +${intent.shieldGain} 雷霆护盾 · 下回合大招`}
            {intent.type === 'heavy_attack' && ` ${intent.damagePerHit} 点毁灭雷击!`}
          </span>
        </div>

        {/* Tooltip on hover */}
        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 bg-[#100820] border-[3px] border-black shadow-comic p-2.5 text-xs text-gray-100 z-30">
          {intent.description}
        </div>
      </motion.div>

      {/* Boss Live2D WebGL2 Canvas + HP/Shield Panel */}
      <div className="w-full flex flex-col md:flex-row items-center justify-center gap-4 px-3">
        {/* WebGL2 2.5D Live2D Portrait Container */}
        <motion.div
          animate={
            isAttacking
              ? { y: [0, 14, -4, 0], scale: [1, 1.05, 1] }
              : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.34 }}
          className={`relative w-64 h-40 md:w-76 md:h-46 min-w-[260px] min-h-[168px] bg-gradient-to-br ${
            isRage
              ? 'from-[#3b0764] via-[#170626] to-[#07040e] shadow-[0_0_28px_rgba(184,41,255,0.8),4px_4px_0px_#000]'
              : 'from-[#221142] via-[#120824] to-[#07040e] shadow-neon-purple'
          } border-[3px] border-black overflow-hidden shrink-0 transition-shadow`}
        >
          <ThorLive2DCanvas controller={controller} watchCup={watchCup} showDemon={true} />

          {/* Subtle red hit rim flash (complements WebGL2 0.08s B&W invert) */}
          {hitFlash && (
            <div className="pointer-events-none absolute inset-0 z-30 border-4 border-[#ff1e56]/80" />
          )}
        </motion.div>

        {/* Boss Name + HP & Thunder Shield Bars */}
        <div className="flex-1 w-full max-w-xl bg-[#100820]/95 border-[3px] border-black shadow-comic p-3 md:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl md:text-2xl font-black text-[#ffb703] comic-text-stroke-sm tracking-wide">
                  {THOR_BOSS_CONFIG.name}
                </h2>
                {isRage && (
                  <span className="px-2 py-0.5 bg-[#ff1e56] text-white border-2 border-black text-[10px] font-black tracking-wider">
                    心魔狂暴
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-purple-300/90">
                {THOR_BOSS_CONFIG.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-black border-2 border-[#b829ff] px-2.5 py-0.5 text-xs font-black text-[#e9d5ff]">
              <Zap className="w-3.5 h-3.5 text-[#ffb703]" />
              第 {turn} 回合
            </div>
          </div>

          {/* HP Bar with Hades-style Delayed White Damage Trail */}
          <div className="relative h-7 bg-[#1a0b2e] border-[3px] border-black shadow-comic-sm overflow-hidden mb-2">
            {/* Delayed white damage trail */}
            <motion.div
              className="absolute inset-y-0 left-0 bg-white/85"
              initial={false}
              animate={{ width: `${hpPercent}%` }}
              transition={{ duration: 0.65, ease: 'easeOut', delay: 0.14 }}
            />
            {/* Actual red-orange HP bar */}
            <motion.div
              className="relative h-full bg-gradient-to-r from-[#ff1e56] via-[#ff4d6d] to-[#ff6b00]"
              initial={false}
              animate={{ width: `${hpPercent}%` }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            />
            {/* 50% Rage Transform Threshold Marker */}
            <div
              title="50% 血量：心魔狂暴变身阈值"
              className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#ffb703]/80 z-10"
            />
            <div className="absolute inset-0 flex items-center justify-between px-3 text-xs md:text-sm font-black comic-text-stroke-sm">
              <span>心魔生命 HP</span>
              <span>
                {hp} / {maxHp}
              </span>
            </div>
          </div>

          {/* Thunder Shield Bar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 h-5 bg-[#0a1324] border-2 border-black overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#0284c7] to-[#00f0ff]"
                initial={false}
                animate={{ width: `${Math.min(100, (shield / 60) * 100)}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              />
              <div className="absolute inset-0 flex items-center justify-between px-2.5 text-[11px] font-black comic-text-stroke-sm">
                <span className="flex items-center gap-1 text-cyan-100">
                  <Shield className="w-3.5 h-3.5 text-[#00f0ff]" /> 雷霆护盾
                </span>
                <span className="text-white">{shield}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
