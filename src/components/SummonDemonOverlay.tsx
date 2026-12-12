import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skull } from 'lucide-react';
import { RitualModifiers, RitualRecipe } from '../game/types';
import { generateEnchantedDrinkName, getSparkSpec } from '../game/ritual';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedVfxSprite } from '../hooks/useKeyedSprite';
import { soundEngine } from '../audio/soundEngine';
import { EnchantedGlassVisual } from './EnchantedGlassVisual';

interface SummonDemonOverlayProps {
  recipe: RitualRecipe;
  mods: RitualModifiers;
  onThorDrink: () => void;
  onDemonManifest: () => void;
  onComplete: () => void;
}

/**
 * PHASE_SUMMON_DEMON (~2.55s):
 * - 0.0s ~ 0.95s: The forged EnchantedGlassVisual slides along the wooden bar toward Thor
 * - 0.95s ~ 1.72s: Black lightning + dark-purple smoke + vfx_rune_circle / vfx_lightning_arc burst as Storm Demon erupts
 * - 1.72s ~ 2.55s: Forged Boss Opening Debuffs stamp onto screen -> enters PHASE_COMBAT
 */
export const SummonDemonOverlay: React.FC<SummonDemonOverlayProps> = ({
  recipe,
  mods,
  onThorDrink,
  onDemonManifest,
  onComplete,
}) => {
  const [stage, setStage] = useState<'serve' | 'erupt' | 'debuff'>('serve');
  const spark = getSparkSpec(recipe.spark);
  const drinkName = recipe.drinkName ?? generateEnchantedDrinkName(recipe);

  const vfxRuneUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.runeCircle));
  const vfxSmokeUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.smokeCloud));
  const vfxLightningUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.lightningArc));

  useEffect(() => {
    onThorDrink();
    soundEngine.playGlassShake();

    const t1 = window.setTimeout(() => {
      setStage('erupt');
      soundEngine.playIgnite();
      soundEngine.playBossHit(true);
      onDemonManifest();
    }, 950);

    const t2 = window.setTimeout(() => {
      setStage('debuff');
      soundEngine.playIceReflect();
    }, 1720);

    const t3 = window.setTimeout(() => {
      onComplete();
    }, 2550);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onComplete, onDemonManifest, onThorDrink]);

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center overflow-hidden">
      {/* Dark-Purple Abyssal Smoke Surge on Eruption */}
      <AnimatePresence>
        {stage === 'erupt' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.88, 0.22] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75 }}
            className="absolute inset-0 flex items-center justify-center"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(168,85,247,0.65) 0%, rgba(15,8,28,0.88) 58%, rgba(5,2,10,0.96) 100%)',
            }}
          >
            {vfxSmokeUrl && (
              <motion.img
                src={vfxSmokeUrl}
                alt=""
                initial={{ scale: 0.7, opacity: 0.9 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 0.75 }}
                className="w-[75vw] max-w-[780px] object-contain mix-blend-screen"
              />
            )}
            {vfxLightningUrl && (
              <motion.img
                src={vfxLightningUrl}
                alt=""
                initial={{ scale: 0.85, opacity: 1 }}
                animate={{ scale: 1.25, opacity: [1, 0.3, 1, 0] }}
                transition={{ duration: 0.55 }}
                className="absolute w-[62vw] max-w-[640px] object-contain mix-blend-screen"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 1: Forged Physical Drink Sliding Forward Along the Bar to Thor */}
      <AnimatePresence>
        {stage === 'serve' && (
          <motion.div
            key="sliding-cup"
            initial={{ y: 120, scale: 1.08, opacity: 0.9 }}
            animate={{ y: -36, scale: 0.76, opacity: 1 }}
            exit={{ y: -85, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.88, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex flex-col items-center"
          >
            {vfxRuneUrl && (
              <img
                src={vfxRuneUrl}
                alt=""
                className="pointer-events-none absolute -bottom-6 w-52 h-24 object-contain mix-blend-screen opacity-80"
              />
            )}
            <EnchantedGlassVisual
              glassId={recipe.glass}
              ingredients={recipe.ingredients}
              techniqueDone={recipe.technique}
              sparkId={recipe.spark}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comic Eruption & Debuff Banners */}
      <AnimatePresence mode="wait">
        {stage === 'serve' && (
          <motion.div
            key="serve-banner"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            className="mt-4 ink-panel px-6 py-2.5 text-center"
          >
            <div className="font-calligraphy text-lg md:text-xl font-black text-[#fde68a] tracking-widest">
              推杯献饮 {drinkName} · 【{spark.name}】引燃雷毒……
            </div>
          </motion.div>
        )}

        {stage === 'erupt' && (
          <motion.div
            key="erupt-banner"
            initial={{ scale: 0.5, opacity: 0, rotate: -6 }}
            animate={{ scale: [1.18, 1], opacity: 1, rotate: -2 }}
            exit={{ opacity: 0 }}
            className="mt-4 text-center relative z-30"
          >
            <div className="font-engraved text-5xl md:text-7xl font-black text-[#c084fc] comic-text-stroke tracking-wider">
              AWAKEN!!
            </div>
            <div className="mt-1 inline-block parchment-tag px-5 py-1 font-calligraphy text-xl md:text-2xl font-black">
              索尔一饮而尽 · 狂暴黑雷心魔破体！！
            </div>
          </motion.div>
        )}

        {stage === 'debuff' && (
          <motion.div
            key="debuff-banner"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-4 ink-panel px-5 py-3 text-center relative z-30"
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-black text-[#f87171] mb-2">
              <Skull className="w-4 h-4" />
              <span>{drinkName} 生效 · 心魔开局虚弱挂载</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {mods.bossDebuffTags.map((tag, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-[#7f1d1d] text-[#fef2f2] border-[2.5px] border-[#09090b] shadow-[3px_3px_0px_#09090b] font-black text-xs md:text-sm"
                >
                  ▼ {tag}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
