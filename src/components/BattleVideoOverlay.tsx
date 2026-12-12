import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkipForward } from 'lucide-react';
import { AssetSpec } from '../config/assetsManifest';
import { soundEngine } from '../audio/soundEngine';

export interface ActiveVideoPlay {
  spec: AssetSpec;
  playbackRate?: number;
  /** Optional time-synced callbacks fired at exact video timestamps (in seconds) */
  cuePoints?: Array<{ atSec: number; callback: () => void }>;
}

interface BattleVideoOverlayProps {
  activeVideo: ActiveVideoPlay | null;
  onComplete: () => void;
}

/**
 * Fullscreen Cutscene & Combat Action Video Director:
 * - Supports `playbackRate` (e.g. 1.5x for `demon_attack_combo.mp4`)
 * - Fires exact timestamp `cuePoints` (e.g. 0.4s / 0.8s / 1.2s synced player damage & shake)
 * - Exits with a 0.3s dark-purple abyssal mist fade-out (`bg-[#160529]`)
 */
export const BattleVideoOverlay: React.FC<BattleVideoOverlayProps> = ({
  activeVideo,
  onComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const firedCuesRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    completedRef.current = false;
    firedCuesRef.current = new Set();
    if (!activeVideo) return;

    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      vid.playbackRate = activeVideo.playbackRate ?? 1.0;
      const playPromise = vid.play();
      if (playPromise) {
        playPromise.catch(() => {
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        });
      }
    }
  }, [activeVideo, onComplete]);

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !activeVideo?.cuePoints) return;
    const t = vid.currentTime;
    activeVideo.cuePoints.forEach((cue, idx) => {
      if (!firedCuesRef.current.has(idx) && t >= cue.atSec) {
        firedCuesRef.current.add(idx);
        cue.callback();
      }
    });
  };

  const handleFinish = () => {
    if (completedRef.current) return;
    // Ensure any remaining unfired cue points trigger cleanly if user skipped early
    if (activeVideo?.cuePoints) {
      activeVideo.cuePoints.forEach((cue, idx) => {
        if (!firedCuesRef.current.has(idx)) {
          firedCuesRef.current.add(idx);
          cue.callback();
        }
      });
    }
    completedRef.current = true;
    onComplete();
  };

  return (
    <AnimatePresence>
      {activeVideo && (
        <motion.div
          key={activeVideo.spec.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="fixed inset-0 z-[60] bg-[#140426] flex items-center justify-center overflow-hidden"
        >
          <video
            ref={videoRef}
            src={activeVideo.spec.path}
            playsInline
            muted={soundEngine.muted}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleFinish}
            onError={handleFinish}
            className="w-full h-full object-cover"
          />

          {/* Top-left scene label */}
          <div className="absolute top-4 left-4 bg-black/80 border-2 border-[#ffb703] px-3 py-1 text-xs font-black text-[#ffb703] tracking-wider">
            CINEMATIC · {activeVideo.spec.label}
          </div>

          {/* Bottom-right comic Skip button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick();
              handleFinish();
            }}
            className="absolute bottom-6 right-6 flex items-center gap-2 px-5 py-2.5 bg-[#ffb703] hover:bg-[#ffc933] text-black border-[3px] border-black shadow-comic font-black text-sm tracking-wider active:translate-y-0.5 cursor-pointer"
          >
            <span>跳过</span>
            <SkipForward className="w-4 h-4 stroke-[3]" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
