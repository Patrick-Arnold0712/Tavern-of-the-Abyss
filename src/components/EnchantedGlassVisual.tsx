import React from 'react';
import { motion } from 'framer-motion';
import {
  AbyssSparkId,
  BrewGlassId,
  BrewIngredientId,
  BrewTechniqueId,
} from '../game/types';
import { getIngredientSpec } from '../game/ritual';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedSprite } from '../hooks/useKeyedSprite';
import { PhysicalLiquidCanvas } from './PhysicalLiquidCanvas';

interface EnchantedGlassVisualProps {
  glassId: BrewGlassId;
  ingredients: BrewIngredientId[];
  techniqueDone?: BrewTechniqueId | null;
  sparkId?: AbyssSparkId | null;
  isShaking?: boolean;
  isStirring?: boolean;
  isSearing?: boolean;
  compact?: boolean;
}

/**
 * Physical Enchanted Vessel Visual:
 * - Solid exterior-keyed vessel artwork (`glass_rocks` / `glass_chalice` / `glass_horn`)
 * - 1D Shallow-Water Spring-Wave Physics Liquid (`PhysicalLiquidCanvas`) clipped pixel-tight
 *   inside each vessel's exact inner cavity (with real sloshing, meniscus depth & rising bubbles!)
 * - Organic frost crystalline rim / blowtorch flame / kindling aura particles
 */
export const EnchantedGlassVisual: React.FC<EnchantedGlassVisualProps> = ({
  glassId,
  ingredients,
  techniqueDone = null,
  sparkId = null,
  isShaking = false,
  isStirring = false,
  isSearing = false,
  compact = false,
}) => {
  const rawVesselUrl = useAssetUrl(ASSETS_MANIFEST.brewing[glassId]);
  const keyedVesselUrl = useKeyedSprite(rawVesselUrl, false);

  const color1 = ingredients[0] ? getIngredientSpec(ingredients[0]).liquidColor : null;
  const color2 = ingredients[1] ? getIngredientSpec(ingredients[1]).liquidColor : null;
  const topColor = color2 ?? color1 ?? '#38bdf8';
  const bottomColor = color1 ?? '#1e1b4b';
  const fillLevel = ingredients.length === 0 ? 0 : ingredients.length === 1 ? 0.56 : 0.92;

  const sizeClass = compact ? 'w-20 h-24 md:w-24 md:h-28' : 'w-36 h-40 md:w-44 md:h-48';

  const rimAnchor =
    glassId === 'glass_chalice'
      ? { top: '6%', left: '10%', width: '80%' }
      : glassId === 'glass_horn'
      ? { top: '3%', left: '54%', width: '38%' }
      : { top: '10%', left: '19%', width: '62%' };

  return (
    <div className={`relative ${sizeClass} flex items-end justify-center select-none`}>
      {/* Spark Aura Halo & Floating Particles */}
      {sparkId && (
        <div className="pointer-events-none absolute -inset-3 z-0">
          <motion.div
            animate={{ opacity: [0.35, 0.72, 0.35], scale: [0.95, 1.06, 0.95] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full blur-md"
            style={{
              background:
                sparkId === 'karma_flame'
                  ? 'radial-gradient(circle, rgba(255,107,0,0.52) 0%, rgba(220,38,38,0.18) 52%, transparent 74%)'
                  : sparkId === 'frost_ember'
                  ? 'radial-gradient(circle, rgba(0,240,255,0.5) 0%, rgba(56,189,248,0.18) 52%, transparent 74%)'
                  : 'radial-gradient(circle, rgba(234,179,8,0.55) 0%, rgba(168,85,247,0.22) 52%, transparent 74%)',
            }}
          />

          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              animate={
                sparkId === 'karma_flame'
                  ? { y: [10, -34], opacity: [0, 1, 0], x: [0, (i - 2) * 8] }
                  : sparkId === 'frost_ember'
                  ? { y: [-24, 22], opacity: [0, 0.95, 0], x: [0, Math.sin(i * 2) * 10] }
                  : { opacity: [0, 1, 0, 1, 0], scale: [0.6, 1.25, 0.7] }
              }
              transition={{
                duration: sparkId === 'tribulation_thunder' ? 0.9 : 2.1,
                delay: i * 0.32,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              style={{
                left: `${18 + i * 16}%`,
                top: sparkId === 'frost_ember' ? '15%' : '52%',
                backgroundColor:
                  sparkId === 'karma_flame'
                    ? '#fb923c'
                    : sparkId === 'frost_ember'
                    ? '#67e8f9'
                    : '#fde047',
              }}
              className="absolute w-1.5 h-1.5 rounded-full shadow-[0_0_8px_currentColor]"
            />
          ))}
        </div>
      )}

      {/* Active Gesture Overlays */}
      {isShaking && (
        <div className="pointer-events-none absolute -inset-4 z-30 flex items-center justify-between">
          <div className="w-5 h-20 border-l-[3px] border-dashed border-[#ffb703] opacity-90 animate-pulse" />
          <div className="w-5 h-20 border-r-[3px] border-dashed border-[#00f0ff] opacity-90 animate-pulse" />
        </div>
      )}

      {isStirring && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          style={{ top: rimAnchor.top, left: rimAnchor.left, width: rimAnchor.width }}
          className="pointer-events-none absolute z-30 h-7 rounded-full border-[3px] border-dashed border-[#38bdf8] shadow-[0_0_16px_#38bdf8]"
        />
      )}

      {isSearing && (
        <motion.div
          animate={{ scaleY: [0.85, 1.2, 0.95], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 0.2, repeat: Infinity }}
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-30 w-10 h-16 rounded-full bg-gradient-to-b from-[#fef08a] via-[#f97316] to-transparent blur-[2px]"
        />
      )}

      {/* Main Vessel Container: Inner Wrapper Hugs Exact Auto-Cropped Sprite Dimensions! */}
      <div className="relative z-10 w-full h-full flex items-end justify-center">
        {keyedVesselUrl ? (
          <div className="relative inline-flex items-end justify-center h-full max-w-full">
            <img
              src={keyedVesselUrl}
              alt={glassId}
              draggable={false}
              className="relative z-10 h-full w-auto max-w-full object-contain block drop-shadow-[0_8px_14px_rgba(0,0,0,0.95)]"
            />

            {/* 1D Shallow-Water Spring-Wave Physics Liquid */}
            {ingredients.length > 0 && (
              <PhysicalLiquidCanvas
                glassId={glassId}
                topColor={topColor}
                bottomColor={bottomColor}
                fillLevel={fillLevel}
                techniqueDone={techniqueDone}
                isShaking={isShaking}
                isStirring={isStirring}
                isSearing={isSearing}
                splashSeq={ingredients.length}
              />
            )}

            {/* Organic Crystalline Frost Rim Glow (Glacier Stir Finish) */}
            {techniqueDone === 'glacier_stir' && (
              <div
                style={{
                  top: rimAnchor.top,
                  left: rimAnchor.left,
                  width: rimAnchor.width,
                  background:
                    'radial-gradient(ellipse at center, rgba(186,230,253,0.75) 0%, rgba(56,189,248,0.35) 55%, transparent 78%)',
                }}
                className="pointer-events-none absolute h-3 z-30 rounded-full blur-[1px] mix-blend-screen"
              />
            )}

            {/* Flickering Blowtorch Surface Flames (Torch Sear Finish) */}
            {techniqueDone === 'torch_sear' && (
              <motion.div
                animate={{ scaleY: [0.88, 1.24, 0.92], opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 0.4, repeat: Infinity }}
                style={{
                  top: glassId === 'glass_horn' ? '-8%' : '-2%',
                  left: glassId === 'glass_horn' ? '72%' : '50%',
                }}
                className="pointer-events-none absolute -translate-x-1/2 z-30 w-12 h-11 rounded-full bg-gradient-to-t from-[#f97316] via-[#fde047] to-transparent blur-[2px] mix-blend-screen"
              />
            )}

            {/* Effervescent Boiling Fizz Bubbles (Boston Shake Finish) */}
            {techniqueDone === 'boston_shake' && (
              <div
                style={{ top: rimAnchor.top, left: rimAnchor.left, width: rimAnchor.width }}
                className="pointer-events-none absolute h-6 z-30 flex justify-around items-center"
              >
                {[0, 1, 2, 3].map((b) => (
                  <motion.span
                    key={b}
                    animate={{ y: [6, -12], opacity: [0.95, 0] }}
                    transition={{ duration: 0.75, delay: b * 0.16, repeat: Infinity }}
                    className="w-2 h-2 rounded-full bg-white/90 border border-[#09090b]"
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="w-28 h-28 ink-panel flex items-center justify-center text-[10px] font-black text-[#d6cbb5]">
            {glassId}
          </div>
        )}
      </div>
    </div>
  );
};
