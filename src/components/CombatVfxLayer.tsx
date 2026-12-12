import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AttackVfx } from '../game/types';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedVfxSprite } from '../hooks/useKeyedSprite';

interface CombatVfxLayerProps {
  effects: AttackVfx[];
}

/**
 * Real Keyed Dark-Comic VFX Combat Layer:
 * Uses all 8 hand-drawn dark-comic VFX textures from `public/assets/vfx/`
 * processed through `useKeyedVfxSprite` (luminance-to-alpha + auto-crop)
 * for zero black-box seams and visceral comic impact!
 */
export const CombatVfxLayer: React.FC<CombatVfxLayerProps> = ({ effects }) => {
  const iceShardsUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.iceShards));
  const flameBurstUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.flameBurst));
  const frostVortexUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.frostVortex));
  const liquidSplashUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.liquidSplash));
  const lightningArcUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.lightningArc));
  const runeCircleUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.runeCircle));
  const smokeCloudUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.smokeCloud));
  const speedLinesUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.speedLines));

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <AnimatePresence>
        {effects.map((fx) => {
          // 1. Player -> Enemy: Ice Shards Burst
          if (fx.kind === 'ice_shard') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {iceShardsUrl && (
                  <motion.img
                    src={iceShardsUrl}
                    alt=""
                    initial={{ scale: 0.35, y: '22vh', opacity: 0, rotate: -14 }}
                    animate={{ scale: [0.4, 1.35, 1.42, 1.55], y: ['18vh', '0vh', '-2vh', '-5vh'], opacity: [0, 1, 1, 0], rotate: [-10, 4, 6, 8] }}
                    transition={{ duration: 0.82, times: [0, 0.22, 0.7, 1], ease: 'easeOut' }}
                    className="absolute top-[16%] left-1/2 -translate-x-1/2 w-[340px] md:w-[440px] h-[300px] object-contain"
                  />
                )}
                {frostVortexUrl && (
                  <motion.img
                    src={frostVortexUrl}
                    alt=""
                    initial={{ scale: 0.3, opacity: 0, rotate: 0 }}
                    animate={{ scale: [0.4, 1.25, 1.32], opacity: [0, 0.9, 0.85, 0], rotate: 140 }}
                    transition={{ duration: 0.84, delay: 0.06 }}
                    className="absolute top-[18%] left-1/2 -translate-x-1/2 w-64 h-64 object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 2. Player -> Enemy: Flame Blast + Comic Smoke Cloud
          if (fx.kind === 'flame_blast') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {smokeCloudUrl && (
                  <motion.img
                    src={smokeCloudUrl}
                    alt=""
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.5, 1.4, 1.5], opacity: [0, 0.82, 0.72, 0] }}
                    transition={{ duration: 0.86 }}
                    className="absolute top-[14%] left-1/2 -translate-x-1/2 w-[400px] h-[320px] object-contain"
                  />
                )}
                {flameBurstUrl && (
                  <motion.img
                    src={flameBurstUrl}
                    alt=""
                    initial={{ scale: 0.35, y: '16vh', opacity: 0, rotate: -8 }}
                    animate={{ scale: [0.45, 1.38, 1.42, 1.25], y: ['12vh', '0vh', '-2vh', '-4vh'], opacity: [0, 1, 1, 0], rotate: 6 }}
                    transition={{ duration: 0.84, times: [0, 0.22, 0.68, 1], ease: 'easeOut' }}
                    className="absolute top-[14%] left-1/2 -translate-x-1/2 w-[380px] md:w-[480px] h-[340px] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 3. Player -> Enemy: True-Damage Piercing Frost Vortex + Rune Circle
          if (fx.kind === 'pierce_beam') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {runeCircleUrl && (
                  <motion.img
                    src={runeCircleUrl}
                    alt=""
                    initial={{ scale: 0.3, opacity: 0, rotate: -45 }}
                    animate={{ scale: [0.4, 1.35, 1.42], opacity: [0, 0.95, 0.85, 0], rotate: 60 }}
                    transition={{ duration: 0.86 }}
                    className="absolute top-[14%] left-1/2 -translate-x-1/2 w-[380px] h-[380px] object-contain"
                  />
                )}
                {iceShardsUrl && (
                  <motion.img
                    src={iceShardsUrl}
                    alt=""
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.5, 1.48, 1.56], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.82, delay: 0.06 }}
                    className="absolute top-[16%] left-1/2 -translate-x-1/2 w-[420px] h-[320px] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 4. Quick Splash Strike (Liquid Splash + Spark)
          if (fx.kind === 'lime_bolt') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {liquidSplashUrl && (
                  <motion.img
                    src={liquidSplashUrl}
                    alt=""
                    initial={{ scale: 0.35, y: '20vh', opacity: 0 }}
                    animate={{ scale: [0.45, 1.28, 1.34], y: ['14vh', '0vh', '-2vh'], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.76, ease: 'easeOut' }}
                    className="absolute top-[18%] left-1/2 -translate-x-1/2 w-[300px] h-[260px] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 5. Thunder Strike (Lightning Arc + Rune Circle + Speed Lines)
          if (fx.kind === 'thunder_strike') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {runeCircleUrl && (
                  <motion.img
                    src={runeCircleUrl}
                    alt=""
                    initial={{ scale: 0.35, opacity: 0, rotate: 0 }}
                    animate={{ scale: [0.4, 1.32, 1.38], opacity: [0, 0.9, 0.85, 0], rotate: 90 }}
                    transition={{ duration: 0.86 }}
                    className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[360px] h-[360px] object-contain"
                  />
                )}
                {lightningArcUrl && (
                  <motion.img
                    src={lightningArcUrl}
                    alt=""
                    initial={{ scaleY: 0.3, scaleX: 0.7, opacity: 0 }}
                    animate={{ scaleY: [0.4, 1.15, 1.12, 1.05], scaleX: [0.8, 1.25, 1.22], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.84, times: [0, 0.18, 0.72, 1] }}
                    className="absolute top-[4%] left-1/2 -translate-x-1/2 w-[420px] md:w-[520px] h-[44vh] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 6. Enemy -> Player: Heavy Hammer / Axe Slash (Speed Lines + Smoke)
          if (fx.kind === 'boss_hammer') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {speedLinesUrl && (
                  <motion.img
                    src={speedLinesUrl}
                    alt=""
                    initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
                    animate={{ scale: [0.7, 1.32, 1.38], opacity: [0, 0.9, 0.75, 0], rotate: 4 }}
                    transition={{ duration: 0.72 }}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                {smokeCloudUrl && (
                  <motion.img
                    src={smokeCloudUrl}
                    alt=""
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.5, 1.35, 1.45], opacity: [0, 0.85, 0.7, 0] }}
                    transition={{ duration: 0.78 }}
                    className="absolute bottom-[22%] left-1/2 -translate-x-1/2 w-[360px] h-[260px] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 7. Enemy -> Player: Ragnarök Heavy Thunder (Full-Screen Speed Lines + Lightning Arc)
          if (fx.kind === 'boss_ragnarok') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.28, 0] }}
                  transition={{ duration: 0.38 }}
                  className="absolute inset-0 bg-[#dc2626]"
                />
                {speedLinesUrl && (
                  <motion.img
                    src={speedLinesUrl}
                    alt=""
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: [0.85, 1.25, 1.3], opacity: [0, 0.95, 0.82, 0] }}
                    transition={{ duration: 0.82 }}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                {lightningArcUrl && (
                  <motion.img
                    src={lightningArcUrl}
                    alt=""
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: [0.6, 1.45, 1.5], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.86, times: [0, 0.2, 0.7, 1] }}
                    className="absolute top-[12%] left-1/2 -translate-x-1/2 w-[540px] h-[64vh] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          // 8. Player Shield -> Enemy: Ice Reflect Shatter (Ice Shards + Frost Vortex)
          if (fx.kind === 'ice_reflect') {
            return (
              <motion.div key={fx.id} className="absolute inset-0">
                {frostVortexUrl && (
                  <motion.img
                    src={frostVortexUrl}
                    alt=""
                    initial={{ scale: 0.4, y: '28vh', opacity: 0, rotate: 0 }}
                    animate={{ scale: [0.5, 1.35, 1.42], y: ['24vh', '0vh', '-2vh'], opacity: [0, 0.95, 0.88, 0], rotate: -180 }}
                    transition={{ duration: 0.8 }}
                    className="absolute top-[16%] left-1/2 -translate-x-1/2 w-[320px] h-[320px] object-contain"
                  />
                )}
                {iceShardsUrl && (
                  <motion.img
                    src={iceShardsUrl}
                    alt=""
                    initial={{ scale: 0.35, opacity: 0 }}
                    animate={{ scale: [0.45, 1.4, 1.48], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.82, delay: 0.06 }}
                    className="absolute top-[14%] left-1/2 -translate-x-1/2 w-[380px] h-[300px] object-contain"
                  />
                )}
              </motion.div>
            );
          }

          return null;
        })}
      </AnimatePresence>
    </div>
  );
};
