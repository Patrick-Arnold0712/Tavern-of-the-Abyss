import React from 'react';
import { motion } from 'framer-motion';
import { DoorOpen, Sparkles, Flame, Snowflake } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface TitleScreenProps {
  onEnter: () => void;
  thorUnlocked: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onEnter, thorUnlocked }) => {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden bg-[#07040e] comic-halftone px-4 py-10">
      {/* Dramatic Hades-style Neon Purple / Gold / Electric Blue Background Glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[760px] h-[420px] rounded-full bg-[#b829ff]/25 blur-[110px]" />
        <div className="absolute bottom-[-120px] left-[10%] w-[460px] h-[360px] rounded-full bg-[#00f0ff]/20 blur-[100px]" />
        <div className="absolute bottom-[-100px] right-[10%] w-[460px] h-[360px] rounded-full bg-[#ff6b00]/20 blur-[100px]" />

        {/* Decorative Comic Lightning & Abyssal Horizon */}
        <svg
          className="absolute inset-0 w-full h-full opacity-20"
          preserveAspectRatio="none"
          viewBox="0 0 1200 700"
        >
          <polygon points="120,0 185,220 140,225 220,460 80,260 125,250" fill="#00f0ff" />
          <polygon points="1080,0 1015,210 1060,220 970,450 1120,250 1070,245" fill="#ffb703" />
          <line x1="0" y1="590" x2="1200" y2="590" stroke="#b829ff" strokeWidth="4" strokeDasharray="16 10" />
        </svg>
      </div>

      {/* Main Comic Title Poster */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="relative z-10 max-w-3xl w-full flex flex-col items-center text-center"
      >
        {/* Top Comic Issue Ribbon */}
        <div className="mb-5 inline-flex items-center gap-2 bg-[#ffb703] text-black border-[3px] border-black shadow-comic px-4 py-1 font-black text-xs md:text-sm tracking-widest uppercase -rotate-2">
          <Sparkles className="w-4 h-4 stroke-[2.8]" />
          <span>ISSUE #01 · 归墟静默潮汐边缘 · 末日神明酒馆</span>
        </div>

        {/* Graffiti Thick-Stroke Main Title */}
        <motion.div
          animate={{ rotate: [-1, 1, -1] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className="relative"
        >
          <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#fff3b0] via-[#ffb703] to-[#ff6b00] drop-shadow-[6px_6px_0px_#000] select-none">
            <span className="comic-text-stroke-lg text-[#ffb703]">归墟酒馆</span>
          </h1>
          <div className="mt-2 font-comic text-3xl sm:text-4xl md:text-5xl tracking-[0.18em] text-[#00f0ff] comic-text-stroke">
            TAVERN OF THE ABYSS
          </div>
        </motion.div>

        {/* Atmospheric Story Tagline Box */}
        <div className="mt-7 max-w-xl bg-[#100820]/90 border-[3px] border-black shadow-neon-purple p-4 md:p-5 text-sm md:text-base text-purple-100 leading-relaxed comic-stripes">
          <p className="font-bold">
            在阿斯加德废墟与归墟黑潮的交界，你是唯一还在营业的凡人店长。
          </p>
          <p className="mt-1.5 text-purple-200/90 text-xs md:text-sm">
            今晚推门而入的醉客，是手握锈蚀雷锤、深陷妄想的
            <span className="text-[#ffb703] font-black">【雷神索尔的心魔】</span>
            ——选定你的基酒流派，用三格灵魂酒杯调出击碎神明梦魇的致命烈酒！
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-black">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0b2538] border-2 border-black text-[#00f0ff]">
              <Snowflake className="w-3.5 h-3.5" /> 寒冰反震流
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#3a1219] border-2 border-black text-[#ff6b00]">
              <Flame className="w-3.5 h-3.5" /> 烈焰焚烧流
            </span>
            {thorUnlocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#3d2905] border-2 border-black text-[#ffb703]">
                ⚡ 已解锁客卿：阿斯加德雷霆蜜酒
              </span>
            )}
          </div>
        </div>

        {/* Big Comic CTA Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.06, rotate: -1 }}
          whileTap={{ scale: 0.96, y: 3 }}
          onClick={() => {
            soundEngine.playDoorOpen();
            onEnter();
          }}
          className="mt-8 group relative inline-flex items-center gap-3 px-10 py-4 bg-gradient-to-r from-[#ffb703] via-[#ff8800] to-[#ff1e56] text-black border-[4px] border-black shadow-neon-gold font-black text-2xl md:text-3xl tracking-wider cursor-pointer"
        >
          <DoorOpen className="w-8 h-8 stroke-[3]" />
          <span className="drop-shadow-[1px_1px_0px_rgba(255,255,255,0.5)]">推开店门</span>
          <span className="absolute -top-3.5 -right-5 bg-[#00f0ff] text-black border-2 border-black px-2 py-0.5 text-xs font-black rotate-12 shadow-comic-sm">
            OPEN!
          </span>
        </motion.button>
      </motion.div>
    </div>
  );
};
