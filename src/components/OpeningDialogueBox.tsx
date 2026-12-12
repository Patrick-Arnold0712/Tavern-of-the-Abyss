import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Wine, SkipForward, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface OpeningDialogueBoxProps {
  character: 'berserker' | 'thor';
  onFinishDialogue: () => void;
}

const BERSERKER_LINES = [
  {
    speaker: '阿斯加德狂战士残魂',
    speakerColor: '#a855f7',
    text: '砰——！生锈的双斧狠狠砸在木吧台上。“酒馆还没打烊吧，凡人？！给老子倒酒——英灵殿的灰烬都烧干了，只剩喉咙里这股归墟寒风！”',
  },
  {
    speaker: '归墟店长（你）',
    speakerColor: '#ffb703',
    text: '你身上的神火早就熄了，只剩一具靠执念撑着的亡魂。坐下吧——今晚的第一杯【归墟特调】，正好拿你来试火候。',
  },
  {
    speaker: '阿斯加德狂战士残魂',
    speakerColor: '#ef4444',
    text: '桀桀桀……好狂的酒保！要是你调出来的东西压不住老子的狂斧，今晚就把你这吧台连同招牌一起劈成柴火！',
  },
];

const THOR_LINES = [
  {
    speaker: '雷神索尔（宿醉）',
    speakerColor: '#38bdf8',
    text: '……连英灵殿的旧部残魂都被你灌趴下了吗？凡人店长，别废话，把你吧台里最烈的那杯递过来——最好能把脑子里这群该死的雷声全灌哑。',
  },
  {
    speaker: '归墟店长（你）',
    speakerColor: '#ffb703',
    text: '普通的烈酒压不住你体内的虚无毒素。坐稳了——这杯浸满归墟火种的【引魔灵饮】，就是为你留的压轴局，喝下去，把心底那头雷暴心魔逼出来。',
  },
  {
    speaker: '雷神索尔（按住战斧）',
    speakerColor: '#ef4444',
    text: '呵……有胆量就推过来吧。让我看看，你这间归墟边缘的破酒馆，能不能灌醉阿斯加德的雷神！',
  },
];

export const OpeningDialogueBox: React.FC<OpeningDialogueBoxProps> = ({
  character,
  onFinishDialogue,
}) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    setStep(0);
  }, [character]);

  const lines = character === 'berserker' ? BERSERKER_LINES : THOR_LINES;
  const current = lines[Math.min(step, lines.length - 1)];
  const isLast = step >= lines.length - 1;

  const handleNext = () => {
    soundEngine.playButtonClick();
    if (isLast) {
      onFinishDialogue();
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4 pointer-events-none">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto relative w-full max-w-3xl ink-panel comic-halftone p-5 md:p-6"
      >
        {/* Speaker Name Ribbon */}
        <div
          style={{ backgroundColor: current.speakerColor }}
          className="absolute -top-4 left-5 px-3.5 py-0.5 text-[#09090b] border-[3px] border-[#09090b] shadow-[3px_3px_0px_#09090b] font-calligraphy font-black text-xs md:text-sm tracking-wider"
        >
          {current.speaker}
        </div>

        {/* Skip Dialogue Top-Right */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playButtonClick();
            onFinishDialogue();
          }}
          className="parchment-tag absolute -top-4 right-5 flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-black cursor-pointer hover:brightness-95"
        >
          <span>跳过对话</span>
          <SkipForward className="w-3 h-3" />
        </button>

        {/* Dialogue Text */}
        <AnimatePresence mode="wait">
          <motion.p
            key={`${character}-${step}`}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-1 text-base md:text-lg font-bold text-[#f5ebd6] leading-relaxed min-h-[64px]"
          >
            {current.text}
          </motion.p>
        </AnimatePresence>

        {/* Progress Dots & Action Button */}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {lines.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 border border-[#09090b] transition-all ${
                  idx === step ? 'w-7 bg-[#ffb703]' : 'w-2.5 bg-[#44403c]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="flex items-center gap-1.5 px-5 py-2 bg-gradient-to-b from-[#f5d061] via-[#d99b26] to-[#854d0e] hover:brightness-110 text-[#09090b] border-[3px] border-[#09090b] shadow-[3px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] font-black text-sm tracking-wide cursor-pointer"
          >
            {isLast ? (
              character === 'berserker' ? (
                <>
                  <Wine className="w-4 h-4 stroke-[3]" />
                  <span>开启战前引魔调酒台</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 stroke-[3]" />
                  <span>递出特调 · 唤出雷神心魔</span>
                </>
              )
            ) : (
              <>
                <span>继续</span>
                <ChevronRight className="w-4 h-4 stroke-[3]" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
