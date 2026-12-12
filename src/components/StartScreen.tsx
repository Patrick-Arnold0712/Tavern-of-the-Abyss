import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Sparkles, Lock, Unlock, BookOpen, Package } from 'lucide-react';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { soundEngine } from '../audio/soundEngine';
import { TavernMetaProgress } from '../game/meta';
import {
  BREW_INGREDIENTS,
  BREW_TECHNIQUES,
  BREW_GLASSES,
  ABYSS_SPARKS,
} from '../game/ritual';
import { CARD_TEMPLATES } from '../game/cards';
import { CardTemplateId } from '../game/types';

interface StartScreenProps {
  thorUnlocked: boolean;
  meta: TavernMetaProgress;
  onEnterTavern: () => void;
}

/** Floating amber embers + subtle dark-purple lightning arcs along screen edges */
const EdgeAtmosphereCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: 34 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vy: 0.35 + Math.random() * 0.78,
      vx: (Math.random() - 0.5) * 0.4,
      r: 1.1 + Math.random() * 2.2,
      a: 0.22 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      isArc: Math.random() < 0.22,
    }));

    let raf = 0;
    const loop = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const e of embers) {
        e.y -= e.vy;
        e.x += e.vx + Math.sin(t * 0.0014 + e.phase) * 0.3;
        if (e.y < -12) {
          e.y = canvas.height + 12;
          e.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        if (e.isArc) {
          ctx.fillStyle = `rgba(168, 85, 247, ${e.a * (0.65 + 0.35 * Math.sin(t * 0.006 + e.phase))})`;
          ctx.shadowBlur = 10;
          ctx.shadowColor = '#a855f7';
        } else {
          ctx.fillStyle = `rgba(251, 146, 60, ${e.a})`;
          ctx.shadowBlur = 8;
          ctx.shadowColor = '#f97316';
        }
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-10" />;
};

const CODEX_CARD_IDS: CardTemplateId[] = [
  'card_01', 'card_02', 'card_03', 'card_04', 'card_05',
  'card_06', 'card_07', 'card_08', 'card_09', 'card_10', 'card_11',
  'card_12', 'card_14', 'card_15', 'card_16', 'card_17', 'card_18',
  'card_19', 'card_20', 'card_21', 'card_22', 'card_23',
  'card_dregs', 'curse_01', 'curse_02', 'curse_03',
];

export const StartScreen: React.FC<StartScreenProps> = ({
  thorUnlocked,
  meta,
  onEnterTavern,
}) => {
  const coverUrl = useAssetUrl(ASSETS_MANIFEST.bg.startCover);
  const [sway, setSway] = useState({ rotate: 0, x: 0 });
  const [lockerOpen, setLockerOpen] = useState(false);
  const [lockerTab, setLockerTab] = useState<'collection' | 'codex'>('collection');

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      setSway({ rotate: nx * 1.9, x: nx * -7 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const totalCollection =
    BREW_INGREDIENTS.length + BREW_TECHNIQUES.length + BREW_GLASSES.length + ABYSS_SPARKS.length;
  const unlockedCollection =
    meta.unlockedIngredients.length +
    BREW_TECHNIQUES.length +
    BREW_GLASSES.length +
    meta.unlockedSparks.length;

  const handleEnter = () => {
    soundEngine.playDoorOpen();
    onEnterTavern();
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-between px-4 pt-6 pb-10 bg-[#09090b] select-none">
      {/* Full-bleed Candlelit Tavern Cover — Zero Clutter in Center! */}
      {coverUrl && (
        <img
          src={coverUrl}
          alt="归墟酒馆"
          className="pointer-events-none fixed inset-0 w-full h-full object-cover brightness-[0.72] contrast-[1.08] saturate-[1.05]"
        />
      )}

      {/* Atmospheric Comic Vignette (lighter center so bar & candlelight shine through) */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(20, 12, 32, 0.08) 0%, rgba(12, 8, 18, 0.48) 62%, rgba(5, 4, 8, 0.92) 100%)',
        }}
      />

      {/* Floating Amber Embers & Purple Abyss Sparks */}
      <EdgeAtmosphereCanvas />

      {/* TOP: Hanging Comic Signboard with Iron-Chain Mouse Sway Parallax */}
      <motion.div
        animate={{ rotate: sway.rotate, x: sway.x }}
        transition={{ type: 'spring', stiffness: 120, damping: 16 }}
        style={{ transformOrigin: '50% -28px' }}
        className="relative z-20 flex flex-col items-center mt-2"
      >
        {/* Two Hanging Iron Chains */}
        <div className="flex justify-between w-64 sm:w-80 -mb-1.5 pointer-events-none">
          <div className="w-2 h-8 bg-gradient-to-b from-[#09090b] via-[#57534e] to-[#292524] border-x-2 border-[#09090b]" />
          <div className="w-2 h-8 bg-gradient-to-b from-[#09090b] via-[#57534e] to-[#292524] border-x-2 border-[#09090b]" />
        </div>

        {/* Riveted Singed Parchment Main Signboard */}
        <div
          className="relative px-10 md:px-16 py-4 md:py-5 border-[4px] border-[#09090b] shadow-[7px_8px_0px_#09090b] comic-halftone-dark"
          style={{
            background:
              'linear-gradient(175deg, #dfd2ba 0%, #c1b090 52%, #9a8565 100%)',
            borderRadius: '4px 10px 5px 8px',
          }}
        >
          <span className="absolute top-2 left-2.5 w-2.5 h-2.5 rounded-full bg-[#292524] border-2 border-[#09090b]" />
          <span className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full bg-[#292524] border-2 border-[#09090b]" />
          <span className="absolute bottom-2 left-2.5 w-2.5 h-2.5 rounded-full bg-[#292524] border-2 border-[#09090b]" />
          <span className="absolute bottom-2 right-2.5 w-2.5 h-2.5 rounded-full bg-[#292524] border-2 border-[#09090b]" />

          <h1 className="font-calligraphy text-5xl sm:text-6xl md:text-7xl font-black tracking-[0.18em] text-[#09090b] drop-shadow-[2px_2px_0px_rgba(255,255,255,0.3)]">
            归墟酒馆
          </h1>
        </div>

        {/* Riveted Brass Subtitle Plaque + ISSUE #01 Strip */}
        <div className="-mt-2.5 relative z-10 px-6 py-1 bg-gradient-to-b from-[#926c34] via-[#6b4c21] to-[#3f2b12] border-[3px] border-[#09090b] shadow-[4px_4px_0px_#09090b]">
          <span className="font-engraved text-xs sm:text-sm font-bold tracking-[0.34em] text-[#fde68a]">
            TAVERN OF THE ABYSS
          </span>
        </div>

        <div className="mt-1.5 px-4 py-0.5 bg-[#1c1917] border-[2px] border-[#09090b] shadow-[2px_2px_0px_#09090b] text-[10px] font-black tracking-[0.26em] text-[#d6cbb5]">
          ISSUE #01 · 归墟边缘
        </div>

        {thorUnlocked && (
          <div className="mt-2.5 parchment-tag px-3.5 py-0.5 text-[11px] font-black flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#9a3412]" />
            <span>已净化雷神心魔 · 客卿索尔常驻</span>
          </div>
        )}
      </motion.div>

      {/* BOTTOM: Clean Minimalist 【推开店门】 Wooden Parchment Button */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.16 }}
        className="relative z-20 mb-3"
      >
        <motion.button
          type="button"
          whileHover={{ y: -3, scale: 1.02 }}
          whileTap={{ x: 3, y: 3, scale: 0.98 }}
          onClick={handleEnter}
          className="group relative px-12 md:px-16 py-4 border-[4px] border-[#09090b] shadow-[6px_7px_0px_#09090b] active:shadow-none cursor-pointer transition-all"
          style={{
            background: 'linear-gradient(175deg, #e5d8bf 0%, #c6b491 58%, #9f8760 100%)',
            borderRadius: '3px 8px 4px 6px',
          }}
        >
          {/* Left Glowing Dark-Red Wax Seal */}
          <span className="absolute -left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-gradient-to-br from-[#dc2626] via-[#991b1b] to-[#450a0a] border-[3px] border-[#09090b] shadow-[2px_3px_0px_#09090b] flex items-center justify-center text-[#fde68a] group-hover:shadow-[0_0_22px_rgba(220,38,38,0.9),2px_3px_0px_#09090b] transition-shadow">
            <Flame className="w-5 h-5" />
          </span>

          {/* Top-Right Tilted Green OPEN! Tag */}
          <span className="absolute -top-3.5 -right-3 rotate-[9deg] px-2.5 py-0.5 bg-[#16a34a] text-[#f0fdf4] border-[2.5px] border-[#09090b] shadow-[2px_2px_0px_#09090b] font-black text-[11px] tracking-widest">
            OPEN!
          </span>

          <span className="pl-3 font-calligraphy text-2xl md:text-3xl font-black text-[#09090b] tracking-[0.22em]">
            推开店门
          </span>
        </motion.button>
      </motion.div>

      {/* BOTTOM-RIGHT CORNER: Bar Hidden Locker Preview Plaque & v1.0 Plate */}
      <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playButtonClick();
            setLockerOpen(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#292524] hover:bg-[#3f3734] text-[#e7dfd1] border-[3px] border-[#09090b] shadow-[3px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] cursor-pointer text-xs font-black"
        >
          {unlockedCollection >= totalCollection ? (
            <Unlock className="w-3.5 h-3.5 text-[#ffb703]" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-[#ffb703]" />
          )}
          <span>
            吧台储物柜 · 已解锁 {unlockedCollection}/{totalCollection}
          </span>
        </button>

        <div className="px-2.5 py-1.5 bg-gradient-to-b from-[#78592b] to-[#3f2b12] border-[3px] border-[#09090b] shadow-[3px_4px_0px_#09090b] text-[11px] font-black text-[#fde68a] tracking-widest">
          v1.0
        </div>
      </div>

      {/* Home Screen Locker & Full Card Codex Scroll Modal */}
      <AnimatePresence>
        {lockerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setLockerOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[84vh] flex flex-col"
            >
              <div className="h-4 w-[102%] -ml-[1%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[3px_3px_0px_#09090b]" />

              <div className="ink-panel comic-halftone p-5 border-y-0 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b-2 border-[#57534e] pb-3 mb-3">
                  <div className="flex items-center gap-3">
                    <h2 className="font-calligraphy text-2xl font-black text-[#ffb703] tracking-wider">
                      吧台暗格储物柜 & 秘酒图鉴
                    </h2>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLockerTab('collection')}
                        className={`flex items-center gap-1 px-2.5 py-1 text-xs font-black border-2 border-[#09090b] cursor-pointer ${
                          lockerTab === 'collection'
                            ? 'parchment-tag'
                            : 'bg-[#1c1917] text-[#d6cbb5]'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>藏品 ({unlockedCollection}/{totalCollection})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLockerTab('codex')}
                        className={`flex items-center gap-1 px-2.5 py-1 text-xs font-black border-2 border-[#09090b] cursor-pointer ${
                          lockerTab === 'codex'
                            ? 'parchment-tag'
                            : 'bg-[#1c1917] text-[#d6cbb5]'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>全卡牌图鉴 ({CODEX_CARD_IDS.length})</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLockerOpen(false)}
                    className="w-7 h-7 flex items-center justify-center font-black text-lg text-[#dc2626] hover:scale-110 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="overflow-y-auto pr-1 space-y-4">
                  {lockerTab === 'collection' ? (
                    <>
                      <div>
                        <div className="text-xs font-black text-[#ffb703] mb-2">
                          【归墟火种】({meta.unlockedSparks.length}/{ABYSS_SPARKS.length})
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          {ABYSS_SPARKS.map((sp) => {
                            const unlocked = meta.unlockedSparks.includes(sp.id);
                            return (
                              <div
                                key={sp.id}
                                className={`p-3 border-[2.5px] border-[#09090b] ${
                                  unlocked
                                    ? 'bg-[#1c1917] text-[#e7dfd1]'
                                    : 'bg-[#0c0a09] text-[#78716c] opacity-75'
                                }`}
                              >
                                <div className="flex items-center justify-between font-black text-sm">
                                  <span style={{ color: unlocked ? sp.accentColor : '#78716c' }}>
                                    {sp.name}
                                  </span>
                                  {!unlocked && <Lock className="w-3.5 h-3.5 text-[#ef4444]" />}
                                </div>
                                <p className="text-[11px] mt-1 leading-relaxed">
                                  {unlocked ? sp.description : '首次击败第 7 幕【雷神索尔的心魔】永久解锁'}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-black text-[#38bdf8] mb-2">
                          【珍稀调酒素材】({meta.unlockedIngredients.length}/{BREW_INGREDIENTS.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                          {BREW_INGREDIENTS.map((ing) => {
                            const unlocked = meta.unlockedIngredients.includes(ing.id);
                            return (
                              <div
                                key={ing.id}
                                className={`p-2.5 border-[2px] border-[#09090b] ${
                                  unlocked
                                    ? 'bg-[#1c1917] text-[#e7dfd1]'
                                    : 'bg-[#0c0a09] text-[#78716c] opacity-75'
                                }`}
                              >
                                <div className="flex items-center justify-between font-black text-xs">
                                  <span style={{ color: unlocked ? ing.accentColor : '#78716c' }}>
                                    {ing.name}
                                  </span>
                                  {!unlocked && <Lock className="w-3 h-3 text-[#ef4444]" />}
                                </div>
                                <div className="text-[11px] mt-1 text-[#d6cbb5]/85">
                                  {unlocked ? ing.playerEffect : '击败索尔后永久解锁'}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                      {CODEX_CARD_IDS.map((cid) => {
                        const c = CARD_TEMPLATES[cid];
                        return (
                          <div
                            key={cid}
                            className="p-2.5 bg-[#171311] border-[2px] border-[#09090b] shadow-[2px_2px_0px_#09090b] text-left"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-black text-xs text-[#f5ebd6] truncate">
                                {c.name}
                              </span>
                              <span className="px-1.5 py-0.5 bg-[#d6cbb5] text-[#09090b] text-[10px] font-black border border-[#09090b]">
                                {c.unplayable ? '不可打' : `${c.cost}费`}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-[#ffb703] mt-0.5">
                              {c.theme === 'curse'
                                ? '诅咒'
                                : c.kind === 'operation'
                                ? '操作'
                                : '原料'}
                            </div>
                            <p className="text-[11px] text-[#d6cbb5]/85 mt-1 leading-snug">
                              {c.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="h-4 w-[102%] -ml-[1%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
