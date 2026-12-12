import React from 'react';
import { motion } from 'framer-motion';
import { Zap, RotateCcw, Award, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface VictoryComicModalProps {
  onPlayAgain: () => void;
}

export const VictoryComicModal: React.FC<VictoryComicModalProps> = ({ onPlayAgain }) => {
  const panels = [
    {
      num: '01',
      title: '冷酷的【方舟焚神计划】',
      caption:
        '归墟潮汐袭来前夜，索尔亲眼看见独眼父神奥丁启动了冷酷的【方舟焚神计划】——以牺牲凡人与下位神明为代价，换取少数神王逃离纪元终焉。',
      accent: '#b829ff',
      bg: 'from-[#1f0c3b] to-[#0a0414]',
      art: (
        <svg viewBox="0 0 240 120" className="w-full h-28">
          {/* Glowing Golden Ark & Cold One-Eyed Silhouette */}
          <ellipse cx="120" cy="36" rx="85" ry="22" fill="#ffb703" opacity="0.22" />
          <polygon points="70,88 120,18 170,88" fill="#1e1b4b" stroke="#000" strokeWidth="3.5" />
          <circle cx="120" cy="54" r="14" fill="#ff1e56" stroke="#000" strokeWidth="3" />
          <circle cx="120" cy="54" r="5" fill="#fff" />
          <path d="M20,104 Q120,82 220,104" stroke="#b829ff" strokeWidth="4" fill="none" />
          <text x="16" y="24" fill="#ffb703" fontSize="14" fontWeight="900">
            OMEN...
          </text>
        </svg>
      ),
    },
    {
      num: '02',
      title: '逆神之锤 · 粉碎彩虹桥',
      caption:
        '为了掩护阿斯加德的凡人与年轻神明趁乱撤离，索尔高举妙尔尼尔，亲手砸碎了通往神域方舟的彩虹桥！',
      accent: '#00f0ff',
      bg: 'from-[#0c2640] to-[#070b18]',
      art: (
        <svg viewBox="0 0 240 120" className="w-full h-28">
          {/* Shattering Rainbow Bridge */}
          <path d="M15,95 Q120,30 225,95" stroke="#00f0ff" strokeWidth="10" fill="none" strokeDasharray="18 8" />
          <path d="M15,103 Q120,38 225,103" stroke="#ffb703" strokeWidth="6" fill="none" strokeDasharray="14 10" />
          {/* Hammer Strike */}
          <polygon points="95,18 145,14 148,46 92,48" fill="#cbd5e1" stroke="#000" strokeWidth="3.5" />
          <polygon points="118,48 130,85 110,72 124,108" fill="#00f0ff" stroke="#000" strokeWidth="2.5" />
          <text x="155" y="34" fill="#00f0ff" fontSize="16" fontWeight="900">
            CRACK!!
          </text>
        </svg>
      ),
    },
    {
      num: '03',
      title: '背负逃兵骂名 · 独饮虚无毒酒',
      caption:
        '他主动背上“叛徒与逃兵”的千古骂名，独自退守归墟边缘，靠狂饮烈酒麻痹体内不断侵蚀神格的虚无毒素。',
      accent: '#ff6b00',
      bg: 'from-[#3b1318] to-[#0e050a]',
      art: (
        <svg viewBox="0 0 240 120" className="w-full h-28">
          {/* Abyssal Waves & Mead Horn */}
          <path d="M0,96 Q60,72 120,96 T240,96 L240,120 L0,120 Z" fill="#4c1d95" stroke="#000" strokeWidth="3" />
          <path d="M92,34 Q138,32 152,82 Q125,98 96,86 Q106,60 92,34 Z" fill="#f59e0b" stroke="#000" strokeWidth="3.5" />
          <circle cx="72" cy="52" r="10" fill="#b829ff" opacity="0.6" />
          <circle cx="176" cy="46" r="14" fill="#b829ff" opacity="0.5" />
          <text x="156" y="28" fill="#ff6b00" fontSize="14" fontWeight="900">
            GULP...
          </text>
        </svg>
      ),
    },
    {
      num: '04',
      title: '心魔消散 · 雷神归席',
      caption:
        '你递出的灵魂烈酒烧尽了锈蚀妄想。索尔抹去嘴角酒沫，重燃湛蓝雷光：“好酒，凡人店长——这间酒馆，今后由我的雷霆罩着！”',
      accent: '#ffb703',
      bg: 'from-[#382706] to-[#120b1f]',
      art: (
        <svg viewBox="0 0 240 120" className="w-full h-28">
          {/* Radiant Mjölnir + Clinking Glass */}
          <circle cx="120" cy="60" r="42" fill="#ffb703" opacity="0.22" />
          <polygon points="82,36 158,36 144,86 96,86" fill="#00f0ff" stroke="#000" strokeWidth="3.5" />
          <polygon points="100,16 140,16 125,52 145,52 108,98 118,62 96,62" fill="#ffb703" stroke="#000" strokeWidth="3" />
          <text x="155" y="30" fill="#ffb703" fontSize="16" fontWeight="900">
            CHEERS!!
          </text>
        </svg>
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 md:p-6 overflow-y-auto">
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative max-w-5xl w-full bg-[#100820] border-[4px] border-black shadow-neon-gold p-4 md:p-6 my-auto"
      >
        {/* Comic Issue Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-black pb-3 mb-4">
          <div>
            <span className="inline-block bg-[#ff1e56] text-white border-2 border-black px-2.5 py-0.5 text-xs font-black mr-2 -rotate-2">
              真相揭秘 · 4 格回忆杀
            </span>
            <h2 className="inline-block text-2xl md:text-3xl font-black text-[#ffb703] comic-text-stroke-sm">
              雷神索尔并非沉沦于酒精的懦夫！
            </h2>
          </div>
          <span className="font-comic text-xl text-[#00f0ff] comic-text-stroke-sm">
            STAGE CLEAR!
          </span>
        </div>

        {/* 4-Panel American Comic Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {panels.map((panel, idx) => (
            <motion.div
              key={panel.num}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.12 }}
              className={`relative border-[3px] border-black shadow-comic bg-gradient-to-br ${panel.bg} p-3 flex flex-col justify-between comic-halftone`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  style={{ backgroundColor: panel.accent }}
                  className="px-2 py-0.5 text-black font-black text-xs border-2 border-black"
                >
                  PANEL #{panel.num} · {panel.title}
                </span>
              </div>
              <div className="bg-black/45 border-2 border-black mb-2 flex items-center justify-center overflow-hidden">
                {panel.art}
              </div>
              <p className="text-xs md:text-sm text-gray-100 leading-relaxed font-bold bg-black/75 border-2 border-black p-2">
                {panel.caption}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Unlock Reward Banner */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mt-5 bg-gradient-to-r from-[#2c1904] via-[#3a2008] to-[#23103a] border-[3px] border-black shadow-comic p-4 flex flex-col md:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-[#ffb703] border-[3px] border-black shadow-comic-sm flex items-center justify-center text-black shrink-0">
              <Zap className="w-8 h-8 stroke-[3]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 bg-[#00f0ff] text-black text-[11px] font-black px-2 py-0.5 border-2 border-black">
                  <Award className="w-3.5 h-3.5" /> 解锁本命基酒奖励
                </span>
                <span className="text-xs text-purple-200 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffb703]" /> 归墟酒馆迎来第一位常驻神明客卿
                </span>
              </div>
              <div className="mt-1 text-xl md:text-2xl font-black text-[#ffb703] comic-text-stroke-sm">
                【阿斯加德雷霆蜜酒】
              </div>
              <div className="text-xs text-gray-200 font-medium">
                现已加入战前基酒池：满杯 3 格递酒时，追加 25 点雷霆真伤并恢复 5 点吧台结界！
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick();
              onPlayAgain();
            }}
            className="shrink-0 flex items-center gap-2 px-6 py-3 bg-[#ffb703] hover:bg-[#ffc933] text-black border-[3px] border-black shadow-comic font-black text-base md:text-lg active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer"
          >
            <RotateCcw className="w-5 h-5 stroke-[3]" />
            <span>再来一局（切换另一流派体验）</span>
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
};
