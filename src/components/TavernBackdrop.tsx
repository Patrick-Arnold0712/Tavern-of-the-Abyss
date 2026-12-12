import React from 'react';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';

/**
 * Z-0 Deepest Layer (100vw x 100vh):
 * Auto-loads `public/assets/bg/tavern_bg.(png|jpg)` if present.
 */
export const TavernBackdrop: React.FC = () => {
  const bgUrl = useAssetUrl(ASSETS_MANIFEST.bg.tavernBg);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#06030c]">
      {bgUrl ? (
        <img
          src={bgUrl}
          alt={ASSETS_MANIFEST.bg.tavernBg.label}
          className="w-full h-full object-cover"
        />
      ) : (
        /* Stylized Dark Comic Tavern Interior Placeholder */
        <div className="relative w-full h-full comic-halftone bg-gradient-to-b from-[#0b0618] via-[#130a24] to-[#080410]">
          {/* Distant Abyssal Arch Window Behind Thor */}
          <div className="absolute top-[6%] left-1/2 -translate-x-1/2 w-[560px] max-w-[80vw] h-[48vh] rounded-t-full border-[4px] border-black bg-gradient-to-b from-[#1e103d]/80 via-[#0d1d38]/70 to-[#07040e] shadow-[inset_0_0_80px_rgba(0,240,255,0.22)]">
            {/* Window Mullions */}
            <div className="absolute inset-y-0 left-1/2 w-1 bg-black/80" />
            <div className="absolute inset-x-0 top-1/2 h-1 bg-black/80" />
            {/* Abyssal Rift Glow */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 w-64 h-40 rounded-full bg-[#b829ff]/25 blur-[65px]" />
            <div className="absolute top-24 left-1/2 -translate-x-1/2 w-48 h-32 rounded-full bg-[#00f0ff]/18 blur-[55px]" />
          </div>

          {/* Left & Right Dimly Lit Bottle Shelves (Inscryption / VA-11 Hall-A framing) */}
          <div className="hidden md:block absolute top-[14%] left-[4%] w-44 h-[44vh] border-[3px] border-black/80 bg-[#140a1f]/75 p-3">
            <div className="h-1/3 border-b-[3px] border-black/80 flex items-end justify-around pb-1 opacity-40">
              <div className="w-5 h-12 bg-[#00f0ff]/40 border-2 border-black rounded-t" />
              <div className="w-6 h-14 bg-[#b829ff]/40 border-2 border-black rounded-t" />
              <div className="w-5 h-10 bg-[#ffb703]/40 border-2 border-black rounded-t" />
            </div>
            <div className="h-1/3 border-b-[3px] border-black/80 flex items-end justify-around pb-1 opacity-35">
              <div className="w-6 h-11 bg-[#ff6b00]/40 border-2 border-black rounded-t" />
              <div className="w-5 h-13 bg-[#38bdf8]/40 border-2 border-black rounded-t" />
            </div>
          </div>

          <div className="hidden md:block absolute top-[14%] right-[4%] w-44 h-[44vh] border-[3px] border-black/80 bg-[#140a1f]/75 p-3">
            <div className="h-1/3 border-b-[3px] border-black/80 flex items-end justify-around pb-1 opacity-40">
              <div className="w-6 h-13 bg-[#ffb703]/35 border-2 border-black rounded-t" />
              <div className="w-5 h-11 bg-[#ff1e56]/35 border-2 border-black rounded-t" />
            </div>
            <div className="h-1/3 border-b-[3px] border-black/80 flex items-end justify-around pb-1 opacity-35">
              <div className="w-5 h-12 bg-[#b829ff]/40 border-2 border-black rounded-t" />
              <div className="w-6 h-10 bg-[#00f0ff]/35 border-2 border-black rounded-t" />
            </div>
          </div>

          {/* Subtle Hot-Swap Blueprint Spec Pill */}
          <div className="absolute top-14 left-3 opacity-45 bg-black/75 border border-dashed border-purple-400/60 px-2 py-0.5 text-[10px] font-mono text-purple-200">
            Z-0 占位: public/assets/bg/tavern_bg.png ({ASSETS_MANIFEST.bg.tavernBg.dimensions})
          </div>
        </div>
      )}

      {/* Atmospheric Dark Vignette Overlay (Inscryption mood) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, transparent 32%, rgba(4,2,9,0.58) 78%, rgba(2,1,6,0.88) 100%)',
        }}
      />
    </div>
  );
};
