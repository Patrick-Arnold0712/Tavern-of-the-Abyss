import React from 'react';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';

/**
 * Z-2 Foreground Bar Counter Surface (Bottom ~42vh):
 * Sits in front of Thor's waist (Z-1) for authentic first-person seated perspective.
 * Uses a smooth top-half alpha mask on `bar_counter.jpg` so the black upper region
 * stays transparent (revealing Thor behind the bar) while the scarred wood countertop,
 * glowing Vegvisir rune coaster, and brass bell sit cleanly in the foreground!
 */
export const BarCounterSurface: React.FC = () => {
  const counterUrl = useAssetUrl(ASSETS_MANIFEST.bg.barCounter);

  if (counterUrl) {
    return (
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 47%, rgba(0,0,0,0.85) 54%, black 59%, black 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 47%, rgba(0,0,0,0.85) 54%, black 59%, black 100%)',
        }}
      >
        <img
          src={counterUrl}
          alt={ASSETS_MANIFEST.bg.barCounter.label}
          className="w-full h-full object-cover object-bottom"
        />
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[38vh] z-20 overflow-hidden">
      <div className="relative w-full h-full bg-gradient-to-b from-[#2b1912] via-[#1c100c] to-[#0d0706] border-t-[4px] border-black shadow-[0_-12px_36px_rgba(0,0,0,0.85)]">
        <div className="w-full h-2.5 bg-gradient-to-r from-[#3d2618] via-[#5c3a24] to-[#3d2618] border-b-2 border-black" />
        <div className="w-full h-1 bg-[#ffb703]/25" />
        <div className="absolute top-3.5 right-3 opacity-45 bg-black/75 border border-dashed border-amber-400/60 px-2 py-0.5 text-[10px] font-mono text-amber-200">
          Z-2 占位: public/assets/bg/bar_counter.png ({ASSETS_MANIFEST.bg.barCounter.dimensions})
        </div>
      </div>
    </div>
  );
};
