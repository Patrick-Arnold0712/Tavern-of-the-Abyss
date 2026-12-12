import React from 'react';
import { motion } from 'framer-motion';
import { Snowflake, Flame, Zap, ArrowRight, Sparkles } from 'lucide-react';
import { BASE_SPIRITS } from '../game/cards';
import { BaseSpiritId } from '../game/types';
import { soundEngine } from '../audio/soundEngine';

interface BarPrepScreenProps {
  thorUnlocked: boolean;
  onSelectSpirit: (spiritId: BaseSpiritId) => void;
}

export const BarPrepScreen: React.FC<BarPrepScreenProps> = ({
  thorUnlocked,
  onSelectSpirit,
}) => {
  const availableSpirits = BASE_SPIRITS.filter((s) => s.unlockedByDefault || thorUnlocked);

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-[#07040e] comic-halftone px-4 py-10 overflow-hidden">
      {/* Neon Glows */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#00f0ff]/15 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-[#ff6b00]/18 blur-[110px]" />

      <div className="relative z-10 max-w-5xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-[#b829ff] text-white border-[3px] border-black shadow-comic px-4 py-1 text-xs md:text-sm font-black tracking-widest mb-3">
            <Sparkles className="w-4 h-4" />
            战前吧台准备 · 选择今晚的灵魂基酒
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-[#ffb703] comic-text-stroke">
            定下你的调酒流派
          </h2>
          <p className="mt-2 text-sm md:text-base text-purple-200 font-bold">
            基酒被动将贯穿整场【雷神索尔的心魔】Boss 战，直接决定你的制胜打法！
          </p>
        </div>

        {/* Spirit Cards Grid */}
        <div
          className={`grid grid-cols-1 ${
            availableSpirits.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2 max-w-3xl mx-auto'
          } gap-6`}
        >
          {availableSpirits.map((spirit, idx) => {
            const isIce = spirit.id === 'asgard_ice';
            const isFlame = spirit.id === 'alchemy_flame';

            return (
              <motion.div
                key={spirit.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                onClick={() => {
                  soundEngine.playIceClink(isIce ? 2 : 3);
                  onSelectSpirit(spirit.id);
                }}
                className={`group cursor-pointer relative flex flex-col justify-between bg-gradient-to-b ${
                  isIce
                    ? 'from-[#0e2a47] via-[#101630] to-[#080614] hover:shadow-neon-cyan'
                    : isFlame
                    ? 'from-[#471419] via-[#240d1d] to-[#0d050c] hover:shadow-neon-gold'
                    : 'from-[#3b2906] via-[#1f1330] to-[#0b0514] hover:shadow-neon-gold'
                } border-[4px] border-black shadow-comic-lg p-6 transition-shadow`}
              >
                {/* Archetype Corner Ribbon */}
                <div
                  style={{ backgroundColor: spirit.accentColor }}
                  className="absolute -top-3.5 right-4 px-3 py-0.5 text-black font-black text-xs border-[2.5px] border-black shadow-comic-sm rotate-2"
                >
                  {spirit.archetype}
                </div>

                <div>
                  {/* Big Emblem */}
                  <div
                    style={{ borderColor: '#000', backgroundColor: spirit.accentColor }}
                    className="w-16 h-16 rounded-2xl border-[3px] shadow-comic flex items-center justify-center text-black mb-4"
                  >
                    {isIce && <Snowflake className="w-9 h-9 stroke-[2.8]" />}
                    {isFlame && <Flame className="w-9 h-9 stroke-[2.8]" />}
                    {!isIce && !isFlame && <Zap className="w-9 h-9 stroke-[2.8]" />}
                  </div>

                  <h3 className="text-2xl md:text-3xl font-black text-white comic-text-stroke-sm">
                    【{spirit.name}】
                  </h3>
                  <div className="font-comic text-sm tracking-widest text-white/60 mt-0.5">
                    {spirit.subtitle}
                  </div>

                  {/* Passive Highlight Badge */}
                  <div className="mt-4 inline-block bg-black/80 border-2 border-white/25 px-3 py-1 text-xs font-black text-[#ffb703]">
                    {spirit.badgeText}
                  </div>

                  <p className="mt-4 text-sm md:text-base text-gray-100 leading-relaxed font-medium bg-black/45 border-2 border-black p-3.5">
                    {spirit.description}
                  </p>
                </div>

                {/* Action Footer */}
                <div className="mt-6 pt-3 border-t-2 border-white/15 flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-300">
                    {isIce
                      ? '推荐：稳扎稳打，反震震碎雷霆护盾'
                      : isFlame
                      ? '推荐：焚烧过牌，高倍率一发入魂'
                      : '通关解锁：雷神客卿满杯真伤流'}
                  </span>
                  <span
                    style={{ backgroundColor: spirit.accentColor }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-black font-black text-sm border-2 border-black shadow-comic-sm group-hover:translate-x-1 transition-transform"
                  >
                    选定开战 <ArrowRight className="w-4 h-4 stroke-[3]" />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
