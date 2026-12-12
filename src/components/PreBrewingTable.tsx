import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Bell, Flame, RotateCcw, Shield, Skull, Snowflake, Sparkles, Zap, Archive, Lock, X } from 'lucide-react';
import {
  ABYSS_SPARKS,
  BREW_GLASSES,
  BREW_INGREDIENTS,
  BREW_TECHNIQUES,
  computeRitualModifiers,
  detectRitualSynergy,
  generateEnchantedDrinkName,
  getIngredientSpec,
  getSparkSpec,
  getTechniqueSpec,
} from '../game/ritual';
import { TavernMetaProgress } from '../game/meta';
import {
  AbyssSparkId,
  BrewGlassId,
  BrewIngredientId,
  BrewTechniqueId,
  RitualRecipe,
} from '../game/types';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedSprite, useKeyedVfxSprite } from '../hooks/useKeyedSprite';
import { soundEngine } from '../audio/soundEngine';
import { EnchantedGlassVisual } from './EnchantedGlassVisual';
import { PhysicalBarProp } from './PhysicalBarProp';

interface PreBrewingTableProps {
  initialRecipe?: RitualRecipe;
  meta: TavernMetaProgress;
  onConfirmRitual: (recipe: RitualRecipe) => void;
}

/** Bespoke Cast-Iron Mixing Vessel (归墟铸铁调酒壶) — clean solid sprite without duplicate CSS placeholder overlays! */
const MixingVesselVisual: React.FC<{
  keyedUrl: string | null;
  rimGlowColor: string | null;
}> = ({ keyedUrl, rimGlowColor }) => (
  <div className="relative w-36 h-40 md:w-44 md:h-48 flex items-end justify-center select-none">
    {/* Rim Glow from Added Ingredients */}
    {rimGlowColor && (
      <div
        className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-24 h-10 rounded-full blur-md opacity-70"
        style={{ backgroundColor: rimGlowColor }}
      />
    )}

    {keyedUrl ? (
      <img
        src={keyedUrl}
        alt="归墟铸铁调酒壶"
        draggable={false}
        className="relative z-10 max-w-full max-h-full object-contain object-bottom drop-shadow-[0_8px_14px_rgba(0,0,0,0.95)]"
      />
    ) : (
      <svg
        viewBox="0 0 140 160"
        className="relative z-10 w-full h-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.95)]"
      >
        {/* Heavy Cast-Iron Boston Mixing Tin with Riveted Norse Band */}
        <path
          d="M32,36 L108,36 L98,144 L42,144 Z"
          fill="#262220"
          stroke="#09090b"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <ellipse
          cx="70"
          cy="36"
          rx="38"
          ry="7"
          fill={rimGlowColor ?? '#3f3834'}
          stroke="#09090b"
          strokeWidth="4"
        />
        {/* Riveted Brass Band */}
        <path d="M36,74 L104,74 L102,94 L38,94 Z" fill="#855b26" stroke="#09090b" strokeWidth="3.5" />
        <text x="53" y="88" fill="#09090b" fontSize="13" fontWeight="900">
          ᚠ ᚦ ᚨ
        </text>
        {/* Metallic Edge Highlight & Woodcut Hatching */}
        <path d="M44,48 L48,134" stroke="rgba(255,255,255,0.28)" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M90,104 L88,136 M82,108 L80,136" stroke="#09090b" strokeWidth="2.5" opacity="0.65" />
      </svg>
    )}
  </div>
);

/** Bespoke dark-comic woodcut SVG fallbacks for all 13 physical bar props */
const renderGlassSvg = (id: BrewGlassId) => {
  if (id === 'glass_rocks') {
    return (
      <svg viewBox="0 0 80 84" className="w-16 h-16">
        <path d="M18,18 L62,18 L56,74 L24,74 Z" fill="#292524" stroke="#09090b" strokeWidth="3.5" />
        <ellipse cx="40" cy="18" rx="22" ry="4.5" fill="#44403c" stroke="#09090b" strokeWidth="3" />
        <path d="M27,28 L25,64 M53,28 L55,64 M40,26 L40,66" stroke="#f59e0b" strokeWidth="2" opacity="0.65" />
      </svg>
    );
  }
  if (id === 'glass_chalice') {
    return (
      <svg viewBox="0 0 80 84" className="w-16 h-16">
        <path d="M16,14 C16,42 26,52 40,54 C54,52 64,42 64,14 Z" fill="#164e63" stroke="#09090b" strokeWidth="3.5" />
        <ellipse cx="40" cy="14" rx="24" ry="4.5" fill="#38bdf8" fillOpacity="0.4" stroke="#09090b" strokeWidth="3" />
        <path d="M37,54 L37,70 L43,70 L43,54 Z" fill="#57534e" stroke="#09090b" strokeWidth="3" />
        <path d="M24,75 L56,75 L50,70 L30,70 Z" fill="#44403c" stroke="#09090b" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 84" className="w-16 h-16">
      <path d="M16,16 C18,52 34,72 64,76 C58,54 58,34 66,16 Z" fill="#3b0764" stroke="#09090b" strokeWidth="3.5" />
      <path d="M20,28 L61,28 L60,36 L22,36 Z" fill="#b45309" stroke="#09090b" strokeWidth="2.5" />
      <ellipse cx="41" cy="16" rx="25" ry="4.5" fill="#a855f7" fillOpacity="0.35" stroke="#09090b" strokeWidth="3" />
    </svg>
  );
};

const renderIngredientSvg = (id: BrewIngredientId) => {
  if (id === 'frost_giant_ice') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14">
        <polygon points="40,10 64,28 56,66 24,66 16,32" fill="#38bdf8" stroke="#09090b" strokeWidth="3.5" />
        <polygon points="40,10 52,36 40,64 26,38" fill="#bae6fd" opacity="0.7" />
      </svg>
    );
  }
  if (id === 'styx_nectar') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14">
        <rect x="33" y="10" width="14" height="14" fill="#78350f" stroke="#09090b" strokeWidth="3" />
        <path d="M26,24 L54,24 L62,64 C62,70 18,70 18,64 Z" fill="#15803d" stroke="#09090b" strokeWidth="3.5" />
        <path d="M24,44 L56,44 L58,64 L22,64 Z" fill="#4ade80" opacity="0.85" />
      </svg>
    );
  }
  if (id === 'yggdrasil_charcoal') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14">
        <polygon points="18,54 34,20 62,30 56,66 26,68" fill="#292524" stroke="#09090b" strokeWidth="3.5" />
        <path d="M30,44 L44,34 M38,56 L50,48" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="w-14 h-14">
      <path d="M40,12 C56,30 62,48 56,62 C50,72 30,72 24,62 C18,48 24,30 40,12 Z" fill="#6b21a8" stroke="#09090b" strokeWidth="3.5" />
      <circle cx="36" cy="46" r="6" fill="#c084fc" />
      <circle cx="48" cy="54" r="4" fill="#a3e635" />
    </svg>
  );
};

const renderToolSvg = (id: BrewTechniqueId) => {
  if (id === 'boston_shake') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14">
        <path d="M26,14 L54,14 L60,40 L20,40 Z" fill="#78716c" stroke="#09090b" strokeWidth="3.5" />
        <path d="M22,40 L58,40 L52,70 L28,70 Z" fill="#44403c" stroke="#09090b" strokeWidth="3.5" />
        <path d="M30,22 L28,62" stroke="#fde68a" strokeWidth="2.5" opacity="0.7" />
      </svg>
    );
  }
  if (id === 'glacier_stir') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14">
        <path d="M56,12 L28,62" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M56,12 L28,62" stroke="#09090b" strokeWidth="2" strokeDasharray="4 4" />
        <ellipse cx="24" cy="66" rx="9" ry="5" fill="#bae6fd" stroke="#09090b" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="w-14 h-14">
      <rect x="28" y="34" width="22" height="36" rx="3" fill="#92400e" stroke="#09090b" strokeWidth="3.5" />
      <path d="M32,34 L32,20 L58,20 L58,28 L44,28 L44,34 Z" fill="#57534e" stroke="#09090b" strokeWidth="3" />
      <path d="M58,24 L72,18 L68,26 L74,30 L58,26 Z" fill="#f97316" stroke="#09090b" strokeWidth="2" />
    </svg>
  );
};

const renderKindlingSvg = (id: AbyssSparkId) => (
  <div
    style={{
      background:
        id === 'karma_flame'
          ? 'linear-gradient(135deg, #fb923c, #dc2626)'
          : id === 'frost_ember'
          ? 'linear-gradient(135deg, #67e8f9, #0284c7)'
          : 'linear-gradient(135deg, #fde047, #9333ea)',
    }}
    className="w-12 h-12 hex-rune-token flex items-center justify-center text-[#09090b] shadow-[0_0_20px_rgba(255,183,3,0.5)]"
  >
    {id === 'karma_flame' ? (
      <Flame className="w-7 h-7 stroke-[2.8]" />
    ) : id === 'frost_ember' ? (
      <Snowflake className="w-7 h-7 stroke-[2.8]" />
    ) : (
      <Zap className="w-7 h-7 stroke-[2.8]" />
    )}
  </div>
);

/**
 * Spatial Bar-Countertop Pre-Brewing Workbench (Real Bartending Flow):
 * - Step 1: Toss 2 Ingredients into the central Cast-Iron Mixing Vessel (归墟铸铁调酒壶)
 * - Step 2: Perform physical technique (Shake / 2-Circle Stir / 1.2s Torch) on the Mixing Vessel
 * - Step 3: Pick 1 Finished Glass (Rocks / Chalice / Horn) -> triggers tilted Pouring animation & stows Mixing Vessel!
 * - Step 4: Infuse 1 Abyss Kindling into the filled glass -> B&W flash + forged name -> Ring Brass Bell to Summon Demon!
 */
export const PreBrewingTable: React.FC<PreBrewingTableProps> = ({
  meta,
  onConfirmRitual,
}) => {
  const [lockerOpen, setLockerOpen] = useState(false);
  const [lockerTab, setLockerTab] = useState<'ingredients' | 'tools' | 'glasses' | 'sparks'>('ingredients');
  const [ingredients, setIngredients] = useState<BrewIngredientId[]>([]);
  const [activeTool, setActiveTool] = useState<BrewTechniqueId | null>(null);
  const [techniqueDone, setTechniqueDone] = useState<BrewTechniqueId | null>(null);
  const [gestureProgress, setGestureProgress] = useState(0);
  const [isGesturing, setIsGesturing] = useState(false);
  const [stirAngle, setStirAngle] = useState(0);

  const [selectedGlass, setSelectedGlass] = useState<BrewGlassId | null>(null);
  const [isPouring, setIsPouring] = useState(false);
  const [glassFilled, setGlassFilled] = useState(false);

  const [sparkId, setSparkId] = useState<AbyssSparkId | null>(null);
  const [enchantFlash, setEnchantFlash] = useState(false);
  const [comicBubble, setComicBubble] = useState<{
    word: string;
    color: string;
    seq: number;
  } | null>(null);
  const [vfxBurst, setVfxBurst] = useState<{
    kind: 'ice' | 'liquid' | 'rune';
    seq: number;
  } | null>(null);

  const coasterRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    lastX: number;
    lastAngle: number | null;
    progress: number;
    rafId: number;
    lastTick: number;
  }>({
    active: false,
    lastX: 0,
    lastAngle: null,
    progress: 0,
    rafId: 0,
    lastTick: 0,
  });

  // Mixing Vessel (solid keyed) & VFX/Lettering Sprites (additive luminance-to-alpha keyed — ZERO black boxes!)
  const rawMixingVesselUrl = useAssetUrl(ASSETS_MANIFEST.brewing.mixing_vessel);
  const keyedMixingVesselUrl = useKeyedSprite(rawMixingVesselUrl, false);
  const vfxIceUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.iceShards));
  const vfxLiquidUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.liquidSplash));
  const vfxFlameUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.flameBurst));
  const vfxVortexUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.frostVortex));
  const vfxRuneUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.runeCircle));
  const vfxSpeedUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.speedLines));
  const sfxClinkUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxClink));
  const sfxSplashUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxSplash));
  const sfxShakeUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxShake));
  const sfxIgniteUrl = useKeyedVfxSprite(useAssetUrl(ASSETS_MANIFEST.vfx.sfxIgnite));

  // Real Bartending Order: 1 = Ingredients -> 2 = Technique -> 3 = Pick Glass & Pour -> 4 = Kindling -> 5 = Ready!
  const currentStep =
    ingredients.length < 2
      ? 1
      : !techniqueDone
      ? 2
      : !selectedGlass || isPouring
      ? 3
      : !sparkId
      ? 4
      : 5;

  const blendedColor =
    ingredients.length > 0
      ? getIngredientSpec(ingredients[ingredients.length - 1]).liquidColor
      : null;

  const previewRecipe: RitualRecipe = useMemo(() => {
    const base: RitualRecipe = {
      glass: selectedGlass ?? 'glass_rocks',
      ingredients,
      technique: techniqueDone ?? activeTool ?? 'glacier_stir',
      spark: sparkId ?? 'frost_ember',
    };
    return {
      ...base,
      drinkName: sparkId ? generateEnchantedDrinkName(base) : undefined,
    };
  }, [activeTool, ingredients, selectedGlass, sparkId, techniqueDone]);

  const mods = useMemo(() => computeRitualModifiers(previewRecipe), [previewRecipe]);
  const synergy = useMemo(() => detectRitualSynergy(previewRecipe), [previewRecipe]);

  const triggerBubble = (word: string, color: string) => {
    const seq = Date.now();
    setComicBubble({ word, color, seq });
    window.setTimeout(() => {
      setComicBubble((prev) => (prev?.seq === seq ? null : prev));
    }, 820);
  };

  const triggerVfxBurst = (kind: 'ice' | 'liquid' | 'rune', color: string) => {
    const seq = Date.now();
    setVfxBurst({ kind, seq });
    window.setTimeout(() => {
      setVfxBurst((prev) => (prev?.seq === seq ? null : prev));
    }, 760);

    confetti({
      particleCount: kind === 'rune' ? 26 : 16,
      spread: kind === 'rune' ? 80 : 52,
      startVelocity: kind === 'rune' ? 28 : 22,
      origin: { x: 0.5, y: 0.62 },
      colors: [color, '#f5ebd6', '#09090b'],
      scalar: 0.72,
      ticks: 48,
      disableForReducedMotion: true,
    });
  };

  // STEP 1: Toss 2 Ingredients into the Cast-Iron Mixing Vessel
  const handleAddIngredient = (id: BrewIngredientId) => {
    if (techniqueDone || sparkId) return;
    if (ingredients.includes(id) || ingredients.length >= 2) return;

    const spec = getIngredientSpec(id);
    const nextList = [...ingredients, id];
    setIngredients(nextList);
    soundEngine.playIceClink(nextList.length === 1 ? 1 : 2);
    triggerBubble(spec.onomatopoeia, spec.liquidColor);
    triggerVfxBurst(id === 'frost_giant_ice' ? 'ice' : 'liquid', spec.liquidColor);
  };

  // STEP 2: Pick Tool & Perform Physical Gesture on Mixing Vessel
  const handleSelectTool = (id: BrewTechniqueId) => {
    if (ingredients.length < 2 || techniqueDone) return;
    soundEngine.playButtonClick();
    setActiveTool(id);
    setGestureProgress(0);
    gestureRef.current.progress = 0;
  };

  const finishGesture = (tool: BrewTechniqueId) => {
    gestureRef.current.active = false;
    cancelAnimationFrame(gestureRef.current.rafId);
    setIsGesturing(false);
    setGestureProgress(100);
    setTechniqueDone(tool);
    if (tool === 'boston_shake') {
      soundEngine.playGlassShake();
      triggerBubble('FIZZ!!', '#ffb703');
      triggerVfxBurst('liquid', '#ffb703');
    } else if (tool === 'glacier_stir') {
      soundEngine.playStir();
      triggerBubble('FROST!!', '#38bdf8');
      triggerVfxBurst('ice', '#38bdf8');
    } else {
      soundEngine.playIgnite();
      triggerBubble('SEAR!!', '#f97316');
      triggerVfxBurst('rune', '#f97316');
    }
  };

  const handleVesselPointerDown = (e: React.PointerEvent) => {
    if (currentStep !== 2 || !activeTool) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gestureRef.current.active = true;
    gestureRef.current.lastX = e.clientX;
    gestureRef.current.lastAngle = null;
    gestureRef.current.lastTick = performance.now();
    setIsGesturing(true);

    if (activeTool === 'boston_shake') soundEngine.playGlassShake();
    if (activeTool === 'glacier_stir') soundEngine.playStir();
    if (activeTool === 'torch_sear') {
      soundEngine.playIgnite();
      const tickTorch = (now: number) => {
        if (!gestureRef.current.active) return;
        const dt = now - gestureRef.current.lastTick;
        gestureRef.current.lastTick = now;
        const nextP = Math.min(100, gestureRef.current.progress + (dt / 1200) * 100);
        gestureRef.current.progress = nextP;
        setGestureProgress(Math.round(nextP));
        if (nextP >= 100) {
          finishGesture('torch_sear');
          return;
        }
        gestureRef.current.rafId = requestAnimationFrame(tickTorch);
      };
      gestureRef.current.rafId = requestAnimationFrame(tickTorch);
    }
  };

  const handleVesselPointerMove = (e: React.PointerEvent) => {
    if (!gestureRef.current.active || !activeTool || activeTool === 'torch_sear') return;

    if (activeTool === 'boston_shake') {
      const dx = Math.abs(e.clientX - gestureRef.current.lastX);
      gestureRef.current.lastX = e.clientX;
      if (dx > 2) {
        const nextP = Math.min(100, gestureRef.current.progress + dx * 0.22);
        gestureRef.current.progress = nextP;
        setGestureProgress(Math.round(nextP));
        if (nextP >= 100) finishGesture('boston_shake');
      }
    } else if (activeTool === 'glacier_stir' && coasterRef.current) {
      const rect = coasterRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
      if (gestureRef.current.lastAngle !== null) {
        let delta = angle - gestureRef.current.lastAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        const absDeg = Math.abs((delta * 180) / Math.PI);
        if (absDeg < 60) {
          setStirAngle((prev) => prev + (delta * 180) / Math.PI);
          const nextP = Math.min(100, gestureRef.current.progress + (absDeg / 720) * 100);
          gestureRef.current.progress = nextP;
          setGestureProgress(Math.round(nextP));
          if (nextP >= 100) finishGesture('glacier_stir');
        }
      }
      gestureRef.current.lastAngle = angle;
    }
  };

  const handleVesselPointerUp = () => {
    if (!gestureRef.current.active) return;
    gestureRef.current.active = false;
    cancelAnimationFrame(gestureRef.current.rafId);
    setIsGesturing(false);
  };

  useEffect(() => {
    return () => cancelAnimationFrame(gestureRef.current.rafId);
  }, []);

  // STEP 3: Choose Finished Glass -> Trigger Tilted Mixing-Vessel Pouring Animation!
  const handleSelectGlass = (id: BrewGlassId) => {
    if (!techniqueDone || selectedGlass || isPouring) return;
    setSelectedGlass(id);
    setIsPouring(true);
    setGlassFilled(false);
    soundEngine.playIceClink(3);
    triggerBubble('POUR!!', blendedColor ?? '#38bdf8');

    // Fill the chosen glass mid-pour, then stow the mixing vessel
    window.setTimeout(() => {
      setGlassFilled(true);
      triggerVfxBurst('liquid', blendedColor ?? '#38bdf8');
    }, 280);

    window.setTimeout(() => {
      setIsPouring(false);
    }, 900);
  };

  // STEP 4: Infuse Abyss Kindling into Filled Finished Glass
  const handleInfuseSpark = (id: AbyssSparkId) => {
    if (!selectedGlass || isPouring || !techniqueDone) return;
    const spec = getSparkSpec(id);
    setSparkId(id);
    soundEngine.playIgnite();
    soundEngine.playServiceBell();
    setEnchantFlash(true);
    window.setTimeout(() => setEnchantFlash(false), 160);
    triggerBubble('IGNITE!!', spec.accentColor);
    triggerVfxBurst('rune', spec.accentColor);
  };

  const handleReset = () => {
    soundEngine.playWithdraw();
    setIngredients([]);
    setActiveTool(null);
    setTechniqueDone(null);
    setGestureProgress(0);
    setSelectedGlass(null);
    setIsPouring(false);
    setGlassFilled(false);
    setSparkId(null);
    gestureRef.current.progress = 0;
  };

  const handleServeSummon = () => {
    if (currentStep !== 5 || !selectedGlass || !techniqueDone || !sparkId) return;
    soundEngine.playServiceBell();
    onConfirmRitual({
      glass: selectedGlass,
      ingredients,
      technique: techniqueDone,
      spark: sparkId,
      drinkName: generateEnchantedDrinkName(previewRecipe),
    });
  };

  return (
    <div
      className={`fixed inset-0 z-30 pointer-events-none select-none transition-all ${
        enchantFlash ? 'invert contrast-[2.2]' : ''
      }`}
    >
      {/* ==================== TOP-LEFT BAR HIDDEN LOCKER (BACKPACK) TOGGLE & DRAWER ==================== */}
      <div className="pointer-events-auto fixed top-3 left-3 z-50">
        <button
          type="button"
          onClick={() => {
            soundEngine.playButtonClick();
            setLockerOpen((o) => !o);
          }}
          className="ink-panel px-3 py-1.5 flex items-center gap-1.5 text-xs font-black text-[#fde68a] hover:brightness-110 cursor-pointer"
        >
          <Archive className="w-4 h-4 text-[#ffb703]" />
          <span>吧台暗格储物柜</span>
        </button>

        <AnimatePresence>
          {lockerOpen && (
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              className="mt-2 w-80 md:w-96 ink-panel comic-halftone p-3.5 shadow-[6px_7px_0px_#09090b]"
            >
              <div className="flex items-center justify-between border-b-2 border-[#44403c] pb-2 mb-2.5">
                <span className="font-calligraphy font-black text-base text-[#ffb703]">
                  吧台暗格储物柜（自由配装）
                </span>
                <button
                  type="button"
                  onClick={() => setLockerOpen(false)}
                  className="text-[#dc2626] font-black cursor-pointer hover:scale-110"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>

              {/* 4 Category Tabs */}
              <div className="grid grid-cols-4 gap-1 mb-3 text-[10px] font-black">
                {(
                  [
                    ['ingredients', '珍稀素材'],
                    ['tools', '调酒器具'],
                    ['glasses', '酒杯器皿'],
                    ['sparks', '归墟火种'],
                  ] as const
                ).map(([tabKey, tabLabel]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setLockerTab(tabKey)}
                    className={`py-1 border-2 border-[#09090b] cursor-pointer ${
                      lockerTab === tabKey
                        ? 'bg-[#ffb703] text-[#09090b]'
                        : 'bg-[#1c1917] text-[#d6cbb5]'
                    }`}
                  >
                    {tabLabel}
                  </button>
                ))}
              </div>

              {/* Tab Contents */}
              <div className="space-y-1.5 max-h-[42vh] overflow-y-auto pr-0.5">
                {lockerTab === 'ingredients' &&
                  BREW_INGREDIENTS.map((ing) => {
                    const unlocked = meta.unlockedIngredients.includes(ing.id);
                    const picked = ingredients.includes(ing.id);
                    return (
                      <button
                        key={ing.id}
                        type="button"
                        disabled={!unlocked || Boolean(techniqueDone) || (!picked && ingredients.length >= 2)}
                        onClick={() => handleAddIngredient(ing.id)}
                        className={`w-full text-left p-2 border-2 border-[#09090b] transition-colors ${
                          !unlocked
                            ? 'bg-[#120e0c] opacity-55 cursor-not-allowed'
                            : picked
                            ? 'bg-[#2a1f16] border-[#ffb703]'
                            : 'bg-[#181310] hover:bg-[#261d17] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-black">
                          <span style={{ color: unlocked ? ing.accentColor : '#a8a29e' }}>
                            {ing.name}
                          </span>
                          {!unlocked ? (
                            <span className="flex items-center gap-0.5 text-[9px] text-[#ef4444]">
                              <Lock className="w-3 h-3" /> 击败索尔解锁
                            </span>
                          ) : picked ? (
                            <span className="text-[9px] text-[#4ade80]">已入壶</span>
                          ) : null}
                        </div>
                        <div className="text-[10px] text-[#86efac] mt-0.5">▲ {ing.playerEffect}</div>
                        <div className="text-[10px] text-[#fca5a5]">▼ {ing.bossDebuff}</div>
                      </button>
                    );
                  })}

                {lockerTab === 'tools' &&
                  BREW_TECHNIQUES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      disabled={ingredients.length < 2 || Boolean(techniqueDone)}
                      onClick={() => {
                        handleSelectTool(t.id);
                        setLockerOpen(false);
                      }}
                      className="w-full text-left p-2 bg-[#181310] hover:bg-[#261d17] border-2 border-[#09090b] disabled:opacity-50 cursor-pointer"
                    >
                      <div className="text-xs font-black" style={{ color: t.accentColor }}>
                        {t.name}
                      </div>
                      <div className="text-[10px] text-[#d6cbb5] mt-0.5">{t.effect}</div>
                    </button>
                  ))}

                {lockerTab === 'glasses' &&
                  BREW_GLASSES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      disabled={!techniqueDone || Boolean(selectedGlass)}
                      onClick={() => {
                        handleSelectGlass(g.id);
                        setLockerOpen(false);
                      }}
                      className="w-full text-left p-2 bg-[#181310] hover:bg-[#261d17] border-2 border-[#09090b] disabled:opacity-50 cursor-pointer"
                    >
                      <div className="text-xs font-black" style={{ color: g.accentColor }}>
                        {g.name}（{g.statTag}）
                      </div>
                      <div className="text-[10px] text-[#d6cbb5] mt-0.5">{g.effect}</div>
                    </button>
                  ))}

                {lockerTab === 'sparks' &&
                  ABYSS_SPARKS.map((sp) => {
                    const unlocked = meta.unlockedSparks.includes(sp.id);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        disabled={!unlocked || !selectedGlass || isPouring}
                        onClick={() => {
                          handleInfuseSpark(sp.id);
                          setLockerOpen(false);
                        }}
                        className={`w-full text-left p-2 border-2 border-[#09090b] ${
                          !unlocked
                            ? 'bg-[#120e0c] opacity-55 cursor-not-allowed'
                            : 'bg-[#181310] hover:bg-[#261d17] cursor-pointer disabled:opacity-50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-black">
                          <span style={{ color: unlocked ? sp.accentColor : '#a8a29e' }}>
                            {sp.name} · {sp.archetype}
                          </span>
                          {!unlocked && (
                            <span className="flex items-center gap-0.5 text-[9px] text-[#ef4444]">
                              <Lock className="w-3 h-3" /> 击败索尔解锁
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#d6cbb5] mt-0.5">{sp.description}</div>
                      </button>
                    );
                  })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ==================== TOP COMPACT RITUAL PROGRESS BAR ==================== */}
      <div className="pointer-events-auto fixed top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 ink-panel px-3.5 py-1.5">
        {[
          { step: 1, text: `1. 投料入壶 (${ingredients.length}/2)` },
          { step: 2, text: '2. 壶内调制' },
          { step: 3, text: '3. 选杯倾倒' },
          { step: 4, text: '4. 火种附魔' },
        ].map((item) => {
          const done = currentStep > item.step;
          const active = currentStep === item.step;
          return (
            <span
              key={item.step}
              className={`px-2 py-0.5 text-[11px] font-black border-2 border-[#09090b] transition-colors ${
                done
                  ? 'bg-[#166534] text-[#dcfce7]'
                  : active
                  ? 'bg-[#ffb703] text-[#09090b] shadow-[2px_2px_0px_#09090b]'
                  : 'bg-[#1c1917] text-stone-400'
              }`}
            >
              {done ? '✓ ' : ''}
              {item.text}
            </span>
          );
        })}

        {ingredients.length > 0 && (
          <button
            type="button"
            onClick={handleReset}
            title="清空重调"
            className="ml-1 flex items-center gap-1 px-2 py-0.5 bg-[#292524] hover:bg-[#44403c] text-[#d6cbb5] border-2 border-[#09090b] text-[10px] font-black cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> 重调
          </button>
        )}
      </div>

      {/* ==================== LEFT GLASS RACK (STEP 3): FRAMED ON LEFT WOODEN TRAY ==================== */}
      <div className="pointer-events-auto fixed left-3 md:left-5 bottom-3 z-30 flex flex-col items-center">
        <div
          className={`px-2.5 py-0.5 text-[10px] font-black mb-1.5 border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] ${
            currentStep === 3
              ? 'bg-[#ffb703] text-[#09090b] animate-pulse'
              : 'parchment-tag'
          }`}
        >
          步骤 3 · 选成品杯
        </div>
        <div className="flex flex-col gap-2 px-2.5 py-2 bg-[#140e0b]/92 border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]">
          {BREW_GLASSES.map((g) => (
            <PhysicalBarProp
              key={g.id}
              assetSpec={ASSETS_MANIFEST.brewing[g.id]}
              fallbackSvg={renderGlassSvg(g.id)}
              label={g.name}
              subTag={g.statTag}
              noteTitle={`${g.name}（${g.statTag}）`}
              noteBody={g.effect}
              accentColor={g.accentColor}
              isGlassMaterial={g.id !== 'glass_horn'}
              selected={selectedGlass === g.id}
              disabled={!techniqueDone || Boolean(selectedGlass)}
              compact
              dropTargetRef={coasterRef}
              onActivate={() => handleSelectGlass(g.id)}
            />
          ))}
        </div>
      </div>

      {/* ==================== BOTTOM CENTER TRAY: STEP 1 INGREDIENTS -> STEP 4 KINDLING ALTAR (ZERO FACE OBSTRUCTION!) ==================== */}
      <div className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center">
        {currentStep < 4 ? (
          <>
            <div className="parchment-tag px-3 py-0.5 text-[10px] font-black mb-1.5">
              {currentStep === 1
                ? `步骤 1 · 拖拽或点击 2 种搜集素材投入【归墟铸铁调酒壶】（已投 ${ingredients.length}/2）`
                : '吧台秘材架（已投入素材亮起金标）'}
            </div>
            <div className="flex items-end gap-3 md:gap-5 px-4 py-2 bg-[#140e0b]/92 border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]">
              {BREW_INGREDIENTS.filter((ing) => meta.unlockedIngredients.includes(ing.id)).map((ing) => {
                const assetKey =
                  ing.id === 'frost_giant_ice'
                    ? 'ing_frost_shard'
                    : ing.id === 'styx_nectar'
                    ? 'ing_styx_nectar'
                    : ing.id === 'yggdrasil_charcoal'
                    ? 'ing_yggdrasil_char'
                    : ing.id === 'thor_beard_crystal'
                    ? 'ing_thor_crystal'
                    : 'ing_wyrm_venom';
                const aura =
                  ing.id === 'frost_giant_ice'
                    ? 'frost'
                    : ing.id === 'yggdrasil_charcoal'
                    ? 'ember'
                    : ing.id === 'thor_beard_crystal'
                    ? 'thunder'
                    : 'none';
                const picked = ingredients.includes(ing.id);
                return (
                  <PhysicalBarProp
                    key={ing.id}
                    assetSpec={ASSETS_MANIFEST.brewing[assetKey]}
                    fallbackSvg={renderIngredientSvg(ing.id)}
                    label={ing.name}
                    subTag={ing.bossDebuffShort}
                    noteTitle={ing.name}
                    noteBody={`▲ 我方：${ing.playerEffect}`}
                    noteDebuff={`心魔：${ing.bossDebuff}`}
                    accentColor={ing.accentColor}
                    isGlassMaterial={ing.id === 'styx_nectar'}
                    idleAura={aura}
                    selected={picked}
                    disabled={Boolean(techniqueDone) || (!picked && ingredients.length >= 2)}
                    compact
                    dropTargetRef={coasterRef}
                    onActivate={() => handleAddIngredient(ing.id)}
                  />
                );
              })}
            </div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center"
          >
            <div className="bg-[#ffb703] text-[#09090b] border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] px-3 py-0.5 text-[10px] font-black tracking-widest mb-1.5">
              {sparkId ? '✦ 归墟火种已附魔 · 点击右侧黄铜铃推杯唤魔 ✦' : '步骤 4 · 拖拽或点击 1 枚【归墟火种】按入成品杯'}
            </div>
            <div className="flex items-end gap-5 md:gap-8 px-6 py-2.5 bg-[#140e0b]/94 border-[3px] border-[#ffb703] shadow-[0_0_24px_rgba(255,183,3,0.3),4px_5px_0px_#09090b]">
              {ABYSS_SPARKS.map((sp) => {
                const unlocked = meta.unlockedSparks.includes(sp.id);
                const assetKey =
                  sp.id === 'karma_flame'
                    ? 'kindling_alchemy'
                    : sp.id === 'frost_ember'
                    ? 'kindling_frostfall'
                    : 'kindling_thunder';
                const aura =
                  sp.id === 'karma_flame'
                    ? 'kindling_ember'
                    : sp.id === 'frost_ember'
                    ? 'kindling_frost'
                    : 'kindling_thunder';
                return (
                  <PhysicalBarProp
                    key={sp.id}
                    assetSpec={ASSETS_MANIFEST.brewing[assetKey]}
                    fallbackSvg={renderKindlingSvg(sp.id)}
                    label={unlocked ? sp.name : `🔒 ${sp.name}`}
                    subTag={unlocked ? sp.archetype : '击败索尔解锁'}
                    noteTitle={unlocked ? `火种 · ${sp.name}` : `未解锁 · ${sp.name}`}
                    noteBody={unlocked ? sp.description : '击败第 3 幕终极 Boss【雷神索尔的心魔】后永久存入储物柜！'}
                    accentColor={unlocked ? sp.accentColor : '#78716c'}
                    idleAura={unlocked ? aura : 'none'}
                    selected={sparkId === sp.id}
                    disabled={!unlocked}
                    compact
                    dropTargetRef={coasterRef}
                    onActivate={() => unlocked && handleInfuseSpark(sp.id)}
                  />
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* ==================== RIGHT TOOL RACK (STEP 2) OR FORGED RECIPE TAG (STEP 5) ==================== */}
      <div className="pointer-events-auto fixed right-3 md:right-5 bottom-3 z-30 flex flex-col items-center">
        {currentStep < 5 ? (
          <>
            <div
              className={`px-2.5 py-0.5 text-[10px] font-black mb-1.5 border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] ${
                currentStep === 2
                  ? 'bg-[#ffb703] text-[#09090b] animate-pulse'
                  : 'parchment-tag'
              }`}
            >
              步骤 2 · 器具台
            </div>
            <div className="flex flex-col gap-2 px-2.5 py-2 bg-[#140e0b]/92 border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]">
              {BREW_TECHNIQUES.map((tech) => {
                const assetKey =
                  tech.id === 'boston_shake'
                    ? 'tech_hard_shake'
                    : tech.id === 'glacier_stir'
                    ? 'tech_spiral_stir'
                    : 'tech_torch_sear';
                const aura =
                  tech.id === 'glacier_stir'
                    ? 'frost'
                    : tech.id === 'torch_sear'
                    ? 'ember'
                    : 'none';
                return (
                  <PhysicalBarProp
                    key={tech.id}
                    assetSpec={ASSETS_MANIFEST.brewing[assetKey]}
                    fallbackSvg={renderToolSvg(tech.id)}
                    label={tech.name}
                    subTag={tech.shortTag}
                    noteTitle={tech.name}
                    noteBody={tech.effect}
                    accentColor={tech.accentColor}
                    idleAura={aura}
                    selected={activeTool === tech.id || techniqueDone === tech.id}
                    disabled={ingredients.length < 2 || Boolean(techniqueDone)}
                    compact
                    dropTargetRef={coasterRef}
                    onActivate={() => handleSelectTool(tech.id)}
                  />
                );
              })}
            </div>
          </>
        ) : (
          /* Forged Drink Summary Parchment + Illuminated Brass Bell CTA */
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col items-end gap-3 w-64"
          >
            <div className="parchment-note comic-halftone-dark p-3 w-full text-left">
              <div className="font-calligraphy font-black text-sm text-[#09090b] border-b border-[#09090b]/30 pb-1 mb-1.5">
                {previewRecipe.drinkName}
              </div>

              {/* Active Synergy Resonance Badge */}
              <div
                style={{ borderColor: synergy.accentColor }}
                className="mb-2 px-2 py-1 bg-[#140e0b] border-2 text-[#fde68a]"
              >
                <div
                  style={{ color: synergy.accentColor }}
                  className="text-[11px] font-black flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> 流派共鸣：【{synergy.name}】
                </div>
                <div className="text-[9.5px] text-[#e7dcc8] leading-snug mt-0.5">
                  {synergy.description}
                </div>
              </div>
              <div className="space-y-1 text-[10.5px] font-bold text-[#1c1917]">
                <div className="flex items-center gap-1 text-[#166534] font-black">
                  <Shield className="w-3 h-3" /> 我方增益（HP {mods.maxPlayerHp} / 精力 {mods.turn1MaxEnergy}）
                </div>
                {mods.playerBuffTags.map((t, i) => (
                  <div key={i} className="pl-2 leading-snug">
                    ✦ {t}
                  </div>
                ))}
                <div className="flex items-center gap-1 text-[#991b1b] font-black pt-1">
                  <Skull className="w-3 h-3" /> 心魔开局虚弱
                </div>
                <div className="flex flex-wrap gap-1 pl-1">
                  {mods.bossDebuffTags.map((d, i) => (
                    <span
                      key={i}
                      className="px-1.5 py-0.2 bg-[#7f1d1d] text-[#fef2f2] border border-[#09090b] text-[9.5px] font-black"
                    >
                      ▼ {d}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96, y: 2 }}
              onClick={handleServeSummon}
              className="relative w-full py-3 px-4 bg-gradient-to-b from-[#ffe066] via-[#d99b26] to-[#854d0e] text-[#09090b] border-[3px] border-[#09090b] shadow-[0_0_28px_rgba(255,183,3,0.7),4px_5px_0px_#09090b] cursor-pointer flex flex-col items-center"
              style={{ borderRadius: '3px 7px 4px 6px' }}
            >
              <span className="absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-gradient-to-br from-[#dc2626] via-[#991b1b] to-[#450a0a] border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] flex items-center justify-center text-[#fde68a] text-xs font-black">
                ✦
              </span>
              <span className="flex items-center gap-1.5 font-calligraphy font-black text-base tracking-wider">
                <Bell className="w-4 h-4 stroke-[3]" />
                推杯献饮 · 唤出心魔
              </span>
              <span className="text-[9px] font-black bg-[#09090b] text-[#ffe066] px-2 py-0.5 mt-1">
                RING BELL · SUMMON THE STORM DEMON
              </span>
            </motion.button>
          </motion.div>
        )}
      </div>

      {/* ==================== CENTER GLOWING RUNE COASTER: MIXING VESSEL -> POUR -> FINISHED GLASS ==================== */}
      <div className="pointer-events-auto fixed left-1/2 -translate-x-1/2 bottom-[28%] z-35 flex flex-col items-center">
        {/* Forged Drink Name Banner (Step 5) */}
        <AnimatePresence>
          {previewRecipe.drinkName && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="mb-2 px-4 py-1 bg-[#140e0b]/95 border-[3px] border-[#ffb703] shadow-[0_0_20px_rgba(255,183,3,0.45),3px_4px_0px_#09090b] flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-[#ffb703]" />
              <span className="font-calligraphy font-black text-base md:text-lg text-[#fde68a] tracking-widest">
                {previewRecipe.drinkName}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step 2 Physical Gesture Prompt & Progress Bar */}
        {currentStep === 2 && activeTool && (
          <div className="mb-2 ink-panel px-3.5 py-1.5 text-center w-64">
            <div className="text-[11px] font-black text-[#fde68a] mb-1">
              {getTechniqueSpec(activeTool).gestureHint}
            </div>
            <div className="w-full h-3 bg-[#09090b] border-2 border-[#09090b] overflow-hidden relative">
              <div
                style={{ width: `${gestureProgress}%` }}
                className="h-full bg-gradient-to-r from-[#ffb703] via-[#f97316] to-[#38bdf8] transition-all duration-75"
              />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white">
                {gestureProgress}%
              </span>
            </div>
          </div>
        )}

        {/* Step 3 Prompt Banner */}
        {currentStep === 3 && !selectedGlass && (
          <div className="mb-2 ink-panel px-4 py-1 text-center">
            <span className="font-calligraphy font-black text-xs md:text-sm text-[#fde68a]">
              壶内调制完成！请从左侧选 1 只成品杯倾倒盛放
            </span>
          </div>
        )}

        {/* Interactive Coaster Drop Zone & Gesture Surface */}
        <div
          ref={coasterRef}
          onPointerDown={handleVesselPointerDown}
          onPointerMove={handleVesselPointerMove}
          onPointerUp={handleVesselPointerUp}
          onPointerCancel={handleVesselPointerUp}
          className={`relative w-52 h-52 flex items-end justify-center touch-none ${
            currentStep === 2 && activeTool ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
        >
          {/* Grounded Elliptical Contact Shadow on Painted Wooden Rune Coaster (Zero Black Box!) */}
          <div
            className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-44 h-10 rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(255,183,3,0.18) 56%, transparent 76%)',
            }}
          />

          {/* Hot-Swappable VFX Sprite Bursts (True Alpha PNGs, Zero CSS Blend Isolation Bugs!) */}
          <AnimatePresence>
            {vfxBurst && (
              <motion.div
                key={vfxBurst.seq}
                initial={{ opacity: 0.95, scale: 0.45 }}
                animate={{ opacity: 0, scale: 1.35 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: 'easeOut' }}
                className="pointer-events-none absolute -inset-6 z-40 flex items-center justify-center"
              >
                {vfxBurst.kind === 'ice' && vfxIceUrl && (
                  <img src={vfxIceUrl} alt="" className="w-full h-full object-contain" />
                )}
                {vfxBurst.kind === 'liquid' && vfxLiquidUrl && (
                  <img src={vfxLiquidUrl} alt="" className="w-full h-full object-contain" />
                )}
                {vfxBurst.kind === 'rune' && vfxRuneUrl && (
                  <img src={vfxRuneUrl} alt="" className="w-full h-full object-contain" />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Active Gesture Sprite Overlays (Clean Auto-Cropped True-Alpha Hand-Drawn VFX!) */}
          {isGesturing && activeTool === 'boston_shake' && vfxSpeedUrl && (
            <motion.img
              src={vfxSpeedUrl}
              alt=""
              animate={{ scale: [0.95, 1.08, 0.96], rotate: [-4, 4, -4] }}
              transition={{ duration: 0.22, repeat: Infinity }}
              className="pointer-events-none absolute -inset-12 z-30 w-[calc(100%+96px)] h-[calc(100%+96px)] object-contain"
            />
          )}
          {isGesturing && activeTool === 'glacier_stir' && vfxVortexUrl && (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
              <img
                src={vfxVortexUrl}
                alt=""
                style={{
                  transform: `perspective(520px) rotateX(62deg) rotateZ(${stirAngle}deg)`,
                }}
                className="w-60 h-60 object-contain -mt-6"
              />
            </div>
          )}
          {isGesturing && activeTool === 'torch_sear' && vfxFlameUrl && (
            <motion.img
              src={vfxFlameUrl}
              alt=""
              animate={{ scaleY: [0.92, 1.15, 0.96], scaleX: [0.96, 1.06, 0.96] }}
              transition={{ duration: 0.24, repeat: Infinity }}
              className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 z-30 w-44 h-44 object-contain"
            />
          )}

          {/* Hand-Drawn Comic Onomatopoeia Sprite (Falls back to inked comic lettering!) */}
          <AnimatePresence>
            {comicBubble && (() => {
              const sfxSpriteUrl =
                comicBubble.word.includes('CLINK')
                  ? sfxClinkUrl
                  : comicBubble.word.includes('SPLASH') || comicBubble.word.includes('POUR')
                  ? sfxSplashUrl
                  : comicBubble.word.includes('FIZZ') || comicBubble.word.includes('SHAKE')
                  ? sfxShakeUrl
                  : comicBubble.word.includes('IGNITE') || comicBubble.word.includes('SEAR')
                  ? sfxIgniteUrl
                  : null;
              return (
                <motion.div
                  key={comicBubble.seq}
                  initial={{ opacity: 0, y: 12, scale: 0.45, rotate: -12 }}
                  animate={{ opacity: 1, y: -32, scale: [1.22, 1], rotate: -4 }}
                  exit={{ opacity: 0, y: -52, scale: 0.8 }}
                  transition={{ duration: 0.35 }}
                  className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 z-50"
                >
                  {sfxSpriteUrl ? (
                    <img
                      src={sfxSpriteUrl}
                      alt={comicBubble.word}
                      className="w-40 md:w-48 h-24 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.95)]"
                    />
                  ) : (
                    <div
                      style={{ color: comicBubble.color }}
                      className="px-3 py-0.5 bg-[#09090b] border-[3px] border-[#f5ebd6] shadow-[4px_4px_0px_#09090b] font-engraved font-black text-2xl md:text-3xl tracking-wider whitespace-nowrap"
                    >
                      {comicBubble.word}
                    </div>
                  )}
                </motion.div>
              );
            })()}
          </AnimatePresence>

          {/* Tilted Pouring Mixing Vessel + Glowing Liquid Stream (Step 3 Pour Transition!) */}
          <AnimatePresence>
            {isPouring && (
              <>
                <motion.div
                  key="pouring-shaker"
                  initial={{ x: -30, y: -40, rotate: 0, opacity: 1 }}
                  animate={{ x: -58, y: -96, rotate: 52, opacity: 1 }}
                  exit={{ x: -120, y: -120, rotate: 20, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="pointer-events-none absolute z-40 scale-75"
                >
                  <MixingVesselVisual
                    keyedUrl={keyedMixingVesselUrl}
                    rimGlowColor={blendedColor}
                  />
                </motion.div>

                {/* Glowing Poured Spirit Stream */}
                <motion.div
                  key="pour-stream"
                  initial={{ scaleY: 0, opacity: 0.95 }}
                  animate={{ scaleY: [0, 1, 1, 0], opacity: [0.95, 1, 0.9, 0] }}
                  transition={{ duration: 0.72, ease: 'easeInOut' }}
                  style={{
                    backgroundColor: blendedColor ?? '#38bdf8',
                    boxShadow: `0 0 18px ${blendedColor ?? '#38bdf8'}`,
                    transformOrigin: 'top center',
                  }}
                  className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 w-3 h-28 rounded-full"
                />
              </>
            )}
          </AnimatePresence>

          {/* Central Container: Default = Cast-Iron Mixing Vessel; Step 3+ = Chosen Finished Glass! */}
          {!selectedGlass ? (
            <motion.div
              animate={
                isGesturing && activeTool === 'boston_shake'
                  ? { x: [-9, 9, -7, 7, 0], rotate: [-8, 8, -6, 6, 0] }
                  : { x: 0, rotate: 0 }
              }
              transition={
                isGesturing && activeTool === 'boston_shake'
                  ? { duration: 0.22, repeat: Infinity }
                  : { duration: 0.2 }
              }
              className="relative z-20 flex flex-col items-center"
            >
              <MixingVesselVisual
                keyedUrl={keyedMixingVesselUrl}
                rimGlowColor={blendedColor}
              />
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="relative z-20"
            >
              <EnchantedGlassVisual
                glassId={selectedGlass}
                ingredients={glassFilled ? ingredients : []}
                techniqueDone={glassFilled ? techniqueDone : null}
                sparkId={sparkId}
              />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};
