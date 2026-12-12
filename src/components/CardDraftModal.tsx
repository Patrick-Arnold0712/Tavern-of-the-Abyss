import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Heart, SkipForward } from 'lucide-react';
import { AbyssSparkId, CardTemplateId } from '../game/types';
import { CARD_TEMPLATES, shuffleArray } from '../game/cards';
import { getOpenDraftCardIds } from '../registry/cards.registry';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { soundEngine } from '../audio/soundEngine';

interface CardDraftModalProps {
  sparkId: AbyssSparkId;
  onPickCard: (templateId: CardTemplateId) => void;
  onSkipAndHeal: () => void;
}

/**
 * Post-Battle Roguelike 3-Choice Open Card Draft Scroll:
 * Reads directly from `CARD_REGISTRY` via `getOpenDraftCardIds()` so any newly registered
 * card plugin automatically enters the draft pool with zero UI changes!
 */
export const CardDraftModal: React.FC<CardDraftModalProps> = ({
  sparkId,
  onPickCard,
  onSkipAndHeal,
}) => {
  const choices = useMemo(() => {
    return shuffleArray(getOpenDraftCardIds()).slice(0, 3);
  }, [sparkId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/86 p-4 pointer-events-auto">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 18 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="w-full max-w-4xl"
      >
        {/* Top Charred Wooden Scroll Roller */}
        <div className="h-5 w-[102%] -ml-[1%] bg-gradient-to-b from-[#4a2b18] via-[#27150b] to-[#120905] border-[3px] border-[#09090b] shadow-[0_4px_12px_rgba(0,0,0,0.9)] flex items-center justify-between px-4">
          <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
          <span className="font-engraved text-[10px] text-[#fde68a] tracking-[0.25em]">
            POST-BATTLE DRAFT · CHOOSE 1 OF 3
          </span>
          <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
        </div>

        <div className="ink-panel comic-halftone border-y-0 p-5 md:p-7 text-center">
          <div className="parchment-tag inline-flex items-center gap-1.5 px-3 py-0.5 text-xs font-black tracking-widest mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#9a3412]" />
            战后捷报 · 全卡池开放拾遗
          </div>
          <h2 className="font-calligraphy text-2xl md:text-3xl font-black text-[#fde68a] tracking-wider">
            战后拾遗 · 自由混搭三选一
          </h2>
          <p className="mt-1 text-xs text-[#d6cbb5]/80">
            全 23 张卡池已解除流派限制！任选 1 张跨界融入你的牌库，或跳过拾遗恢复 +8 结界生命。
          </p>

          {/* 3 Collectible Full-Bleed Cards */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5 justify-items-center">
            {choices.map((templateId) => {
              const tmpl = CARD_TEMPLATES[templateId];
              const cardSpec = ASSETS_MANIFEST.cards[templateId];
              return (
                <motion.button
                  key={templateId}
                  type="button"
                  whileHover={{ y: -12, scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    soundEngine.playButtonClick();
                    onPickCard(templateId);
                  }}
                  className="group relative flex flex-col items-center bg-transparent border-0 p-0 cursor-pointer"
                >
                  <div
                    className="relative w-44 md:w-48 aspect-[3/4] rounded-[10px] overflow-hidden border-[3px] border-[#09090b] shadow-[5px_7px_0px_#09090b] group-hover:border-[#ffb703] group-hover:shadow-[0_0_24px_rgba(255,183,3,0.55),5px_7px_0px_#09090b] transition-all bg-[#120b09]"
                  >
                    <img
                      src={cardSpec.path}
                      alt={tmpl.name}
                      className="w-full h-full object-cover block"
                    />
                  </div>
                  <div className="mt-2.5 parchment-tag px-3 py-0.5 text-xs font-black group-hover:bg-[#ffb703] transition-colors">
                    收入牌组 · {tmpl.name}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Skip & Heal +8 HP Button */}
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => {
                soundEngine.playShieldGain();
                onSkipAndHeal();
              }}
              className="flex items-center gap-2 px-5 py-2 bg-[#1c1917] hover:bg-[#292524] text-[#86efac] border-[2.5px] border-[#09090b] shadow-[3px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] font-black text-xs md:text-sm cursor-pointer"
            >
              <Heart className="w-4 h-4 text-[#ef4444] fill-[#ef4444]" />
              <span>跳过拾遗，恢复 +8 点结界 HP</span>
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Charred Wooden Scroll Roller */}
        <div className="h-5 w-[102%] -ml-[1%] bg-gradient-to-t from-[#4a2b18] via-[#27150b] to-[#120905] border-[3px] border-[#09090b] shadow-[0_6px_14px_rgba(0,0,0,0.95)] flex items-center justify-between px-4">
          <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
          <span className="text-[10px] text-[#d6cbb5]/60 font-black tracking-widest">
            ᚠ ᚦ ᚨ ᚱ ᚲ ᛟ
          </span>
          <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
        </div>
      </motion.div>
    </div>
  );
};
