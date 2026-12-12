import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ComicBurst, CombatPopup } from '../game/types';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedVfxSprite } from '../hooks/useKeyedSprite';

interface ComicOverlayProps {
  bursts: ComicBurst[];
  popups: CombatPopup[];
  victoryFlash: boolean;
}

export const ComicOverlay: React.FC<ComicOverlayProps> = ({
  bursts,
  popups,
  victoryFlash,
}) => {
  const sfxShatterUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxShatter));
  const sfxKrakoomUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxKrakoom));
  const sfxOverflowUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxOverflow));
  const sfxOverloadUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxOverload));
  const sfxClinkUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxClink));
  const sfxSplashUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxSplash));
  const sfxShakeUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxShake));
  const sfxIgniteUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxIgnite));

  const pickBurstSprite = (word: string): string | null => {
    const u = word.toUpperCase();
    if (u.includes('SHATTER')) return sfxShatterUrl;
    if (u.includes('KRAKOOM') || u.includes('KABOOM') || u.includes('RAGNAROK')) return sfxKrakoomUrl;
    if (u.includes('OVERFLOW') || u.includes('满溢')) return sfxOverflowUrl;
    if (u.includes('OVERLOAD') || u.includes('过载')) return sfxOverloadUrl;
    if (u.includes('CLINK')) return sfxClinkUrl;
    if (u.includes('SPLASH')) return sfxSplashUrl;
    if (u.includes('SHAKE')) return sfxShakeUrl;
    if (u.includes('IGNITE')) return sfxIgniteUrl;
    return null;
  };

  return (
    <>
      {/* Huge Comic Onomatopoeia Bursts (All 8 Keyed Impact Sprites + Inked Text) */}
      <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        <AnimatePresence>
          {bursts.map((burst) => {
            const spriteUrl = pickBurstSprite(burst.word);

            return (
              <motion.div
                key={burst.id}
                initial={{ scale: 0.3, opacity: 0, rotate: -12 }}
                animate={{
                  scale: [0.3, 1.18, 1.14, 1.16, 1.12],
                  opacity: [0, 1, 1, 1, 0],
                  rotate: [-12, 4, 2, 5, 4],
                }}
                exit={{ scale: 0.85, opacity: 0 }}
                transition={{ duration: 0.95, times: [0, 0.18, 0.55, 0.78, 1], ease: 'easeOut' }}
                style={{
                  left: `${burst.x}%`,
                  top: `${burst.y}%`,
                  color: burst.color,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 font-comic text-5xl md:text-7xl font-black tracking-wider comic-text-stroke-lg whitespace-nowrap select-none"
              >
                {spriteUrl ? (
                  <img
                    src={spriteUrl}
                    alt={burst.word}
                    className="w-56 md:w-72 h-32 md:h-40 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
                  />
                ) : (
                  burst.word
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Floating Combat Numbers — Wide Staggered Spread + Hold-Readable Curve */}
        <AnimatePresence>
          {popups.map((popup, idx) => {
            const posClass =
              popup.target === 'boss'
                ? 'top-[24%] left-1/2'
                : popup.target === 'player'
                ? 'bottom-[34%] left-[24%]'
                : 'top-[48%] left-1/2';
            // Spread simultaneous popups widely across horizontal & vertical slots so they never overlap
            const spreadX = [-128, 128, 0, -76, 76, -165, 165];
            const spreadY = [0, -28, -56, -16, -44, -68, -22];
            const slot = idx % spreadX.length;
            const offsetX = spreadX[slot];
            const baseY = spreadY[slot];

            return (
              <motion.div
                key={popup.id}
                initial={{ opacity: 0, y: baseY + 14, x: offsetX, scale: 0.65 }}
                animate={{
                  opacity: [0, 1, 1, 1, 0],
                  y: [baseY + 14, baseY - 22, baseY - 38, baseY - 54, baseY - 82],
                  x: offsetX,
                  scale: [0.65, 1.24, 1.12, 1.1, 0.96],
                }}
                exit={{ opacity: 0, y: baseY - 100, scale: 0.9 }}
                transition={{
                  duration: 1.45,
                  times: [0, 0.14, 0.55, 0.8, 1],
                  ease: 'easeOut',
                }}
                className={`absolute ${posClass} -translate-x-1/2 flex flex-col items-center`}
              >
                <span
                  style={{ color: popup.color }}
                  className="font-comic text-4xl md:text-5xl font-black comic-text-stroke drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]"
                >
                  {popup.text}
                </span>
                {popup.subtext && (
                  <span className="mt-1 px-2.5 py-0.5 bg-[#09090b]/95 text-[#f5ebd6] text-xs font-black border-2 border-[#d6cbb5] shadow-[2px_3px_0px_#09090b] whitespace-nowrap">
                    {popup.subtext}
                  </span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Victory Full-Screen B&W Inverted Freeze-Frame + SHATTER!! */}
      <AnimatePresence>
        {victoryFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/80 pointer-events-none"
          >
            {/* Comic impact speed lines */}
            <div
              className="absolute inset-0 opacity-40"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, #ffffff 0deg 4deg, transparent 4deg 14deg)',
              }}
            />
            <motion.div
              initial={{ scale: 2.4, rotate: -10, opacity: 0 }}
              animate={{ scale: [2.4, 0.95, 1.05], rotate: [-10, 3, -2], opacity: 1 }}
              transition={{ duration: 0.35 }}
              className="relative z-10 text-center px-6"
            >
              <div className="font-comic text-7xl md:text-9xl font-black text-[#ffb703] comic-text-stroke-lg tracking-widest">
                SHATTER!!
              </div>
              <div className="mt-3 inline-block bg-black border-4 border-white px-6 py-2 shadow-comic-lg">
                <span className="text-3xl md:text-5xl font-black text-white tracking-wider">
                  雷锤粉碎！！
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
