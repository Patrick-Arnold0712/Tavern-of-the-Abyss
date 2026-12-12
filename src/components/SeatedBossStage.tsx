import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ThorMotionController } from '../live2d/ThorMotionController';
import { ThorLive2DCanvas } from './ThorLive2DCanvas';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedVfxSprite, useWhiteKeyedSprite } from '../hooks/useKeyedSprite';
import { EnemyEntity, EnemyId } from '../game/types';

interface SeatedBossStageProps {
  character: 'mobs' | 'berserker' | 'thor' | 'none';
  enemies?: EnemyEntity[];
  controller: ThorMotionController;
  watchCup: boolean;
  showDemon: boolean;
  isRage: boolean;
  isAttacking: boolean;
  hitFlash: boolean;
  isFrozen: boolean;
}

/**
 * Pure 1v1 Bar-Counter Seated Stage:
 * Full 16:9 visual tension for each single opponent seated across the tavern bar.
 */
export const SeatedBossStage: React.FC<SeatedBossStageProps> = ({
  character,
  enemies = [],
  controller,
  watchCup,
  showDemon,
  isRage,
  isAttacking,
  hitFlash,
  isFrozen,
}) => {
  const rageLightningUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.lightningArc));
  const activeMob = enemies.find((e) => e.hp > 0) ?? enemies[0] ?? null;
  const mobSpecId: Exclude<EnemyId, 'thor_boss'> =
    character === 'mobs' && activeMob && activeMob.enemyId !== 'thor_boss'
      ? activeMob.enemyId
      : 'enemy_act1_berserker';
  const mobRawUrl = useAssetUrl(ASSETS_MANIFEST.enemies[mobSpecId]);
  const mobCutoutUrl = useWhiteKeyedSprite(mobRawUrl, 960);

  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (character !== 'berserker' && character !== 'mobs') return;
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x: nx * -7, y: ny * -3.5 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [character]);

  if (character === 'none') return null;

  // Waves 1–3 & Opening Dialogue / Pre-Brewing: Full-presence 1v1 Single Opponent
  if (character === 'berserker' || character === 'mobs') {
    const isCombatMob = character === 'mobs' && activeMob !== null;
    const mobHitFlash = isCombatMob ? hitFlash || activeMob.hitFlash : false;
    const mobAttacking = isCombatMob ? isAttacking || activeMob.isAttacking : false;
    const mobFrozen = isCombatMob ? isFrozen || activeMob.frozen : false;

    return (
      <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-[35vh] z-10 w-[min(96vw,1060px)] h-[60vh] min-h-[340px] flex items-end justify-center">
        <div
          className={`pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[72%] h-[78%] rounded-full blur-[66px] transition-all duration-500 ${
            isRage
              ? 'bg-gradient-to-t from-[#dc2626]/45 via-[#991b1b]/35 to-transparent scale-105'
              : 'bg-gradient-to-t from-[#581c87]/45 via-[#06b6d4]/20 to-transparent'
          }`}
        />

        <motion.div
          animate={
            mobHitFlash
              ? { x: [-11, 11, -7, 7, 0], y: [-4, 2, 0], scale: [1.04, 0.97, 1] }
              : mobAttacking
              ? { y: [0, 20, -4, 0], scale: [1, 1.08, 1] }
              : {
                  x: parallax.x,
                  y: [parallax.y, parallax.y - 6, parallax.y],
                  scale: [1, 1.018, 1],
                  rotate: [-0.55, 0.55, -0.55],
                }
          }
          transition={
            mobHitFlash
              ? { duration: 0.16 }
              : mobAttacking
              ? { duration: 0.36 }
              : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{
            filter: mobHitFlash
              ? 'invert(1) contrast(2.4) brightness(1.15)'
              : mobFrozen
              ? 'hue-rotate(155deg) saturate(1.4) brightness(1.12)'
              : 'contrast(1.06) saturate(1.08)',
          }}
          className="relative w-full h-full flex items-end justify-center"
        >
          {mobCutoutUrl && (
            <img
              src={mobCutoutUrl}
              alt={activeMob?.name ?? '阿斯加德狂战士残魂'}
              draggable={false}
              className="w-[90%] max-w-[800px] h-[96%] object-contain object-bottom select-none"
              style={{
                filter:
                  'drop-shadow(0 12px 28px rgba(0,0,0,0.9)) drop-shadow(0 0 18px rgba(147,51,234,0.35))',
              }}
            />
          )}
        </motion.div>
      </div>
    );
  }

  // Act 7 Finale: Normal Drunk Thor (Dialogue/Victory) -> Storm Demon Pseudo-Live2D (Combat)
  return (
    <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-[27vh] z-10 w-[min(98vw,1080px)] h-[64vh] min-h-[360px] flex items-end justify-center">
      <div
        className={`pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[80%] h-[80%] rounded-full blur-[72px] transition-all duration-700 ${
          isRage
            ? 'bg-gradient-to-t from-[#dc2626]/40 via-[#b829ff]/50 to-transparent scale-110'
            : showDemon
            ? 'bg-[#6b21a8]/30'
            : 'bg-[#00f0ff]/16'
        }`}
      />

      {isRage && showDemon && rageLightningUrl && (
        <motion.img
          src={rageLightningUrl}
          alt=""
          animate={{ opacity: [0.35, 0.85, 0.45, 0.9, 0.35], scale: [0.96, 1.04, 0.98] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 w-[78%] max-w-[720px] h-[88%] object-contain z-0"
        />
      )}

      <motion.div
        animate={
          hitFlash
            ? { x: [-9, 9, -6, 6, 0], y: [-2, 1, 0] }
            : isAttacking
            ? { y: [0, 12, -3, 0], scale: [1, 1.05, 1] }
            : { x: 0, y: 0, scale: 1 }
        }
        transition={{ duration: hitFlash ? 0.14 : 0.34 }}
        style={{
          filter: isFrozen
            ? 'hue-rotate(165deg) saturate(1.35) brightness(1.12)'
            : undefined,
        }}
        className="relative w-full h-full flex items-end justify-center"
      >
        <ThorLive2DCanvas
          controller={controller}
          watchCup={watchCup}
          showDemon={showDemon}
        />
      </motion.div>
    </div>
  );
};
