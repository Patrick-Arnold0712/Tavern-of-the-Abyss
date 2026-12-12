import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CardInstance, PendingHandAction } from '../game/types';
import { CARD_TEMPLATES } from '../game/cards';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { burstCardIntoCup } from '../audio/particleFx';

// Inline subtle aged-paper noise grain SVG data URI (zero external requests)
const PAPER_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

interface CocktailCardProps {
  card: CardInstance;
  index: number;
  arcAngle: number;
  arcOffsetY: number;
  neighborShiftX: number;
  isHovered: boolean;
  willTriggerOverflow: boolean;
  hoverForecastTag?: string | null;
  effectiveCost: number;
  isAlcoholOverloaded: boolean;
  playable: boolean;
  pendingHandAction: PendingHandAction;
  disabled: boolean;
  onHoverChange: (hovered: boolean) => void;
  onPlay: () => void;
}

/**
 * Inscryption-grade physical dark-comic cardstock card:
 * - Strict 3:4 aspect ratio, 10px radius, paper-cut inset bevel & deep table shadow
 * - Real-time mouse 3D tilt (perspective 800px, max ±12deg) + archetype ink specular sheen
 * - Aged paper noise texture overlay (opacity 0.08, mix-blend-mode: overlay)
 * - Parabolic wind-up -> dive-into-cup animation with themed particle burst
 */
export const CocktailCard: React.FC<CocktailCardProps> = ({
  card,
  index,
  arcAngle,
  arcOffsetY,
  neighborShiftX,
  isHovered,
  willTriggerOverflow,
  hoverForecastTag,
  effectiveCost,
  isAlcoholOverloaded,
  playable,
  pendingHandAction,
  disabled,
  onHoverChange,
  onPlay,
}) => {
  const template = CARD_TEMPLATES[card.templateId];
  const cardSpec = ASSETS_MANIFEST.cards[card.templateId];
  const [imgFailed, setImgFailed] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Real-time 3D tilt & sheen coordinates
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sheenX: 50, sheenY: 50 });
  const [isDiving, setIsDiving] = useState(false);

  const isSelectingMode = pendingHandAction !== null;
  const canInteract = !disabled && !isDiving && (isSelectingMode || playable);
  const activeLift = isHovered && canInteract;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canInteract || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height; // 0..1
    const nx = (px - 0.5) * 2; // -1..1
    const ny = (py - 0.5) * 2; // -1..1
    setTilt({
      rx: -ny * 12,
      ry: nx * 12,
      sheenX: px * 100,
      sheenY: py * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sheenX: 50, sheenY: 50 });
    onHoverChange(false);
  };

  const handleDragStart = (e: React.DragEvent) => {
    if (!canInteract || isSelectingMode) {
      e.preventDefault();
      return;
    }
    onHoverChange(true);
    e.dataTransfer.setData('text/plain', card.uid);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    onHoverChange(false);
  };

  const handleClick = () => {
    if (!canInteract) return;
    if (isSelectingMode) {
      onPlay();
      return;
    }

    // Parabolic wind-up -> dive-into-cup animation before resolving card effect
    setIsDiving(true);
    onHoverChange(false);
    setTimeout(() => {
      burstCardIntoCup(template.theme);
      onPlay();
    }, 210);
  };

  const sheenColor =
    template.theme === 'ice'
      ? 'rgba(56, 189, 248, 0.25)'
      : template.theme === 'flame'
      ? 'rgba(251, 146, 60, 0.25)'
      : template.theme === 'curse'
      ? 'rgba(168, 85, 247, 0.26)'
      : 'rgba(163, 230, 53, 0.24)';

  const selectRingClass =
    pendingHandAction === 'burn_one'
      ? 'ring-4 ring-[#ff6b00]'
      : pendingHandAction === 'put_on_deck_top'
      ? 'ring-4 ring-[#00f0ff]'
      : pendingHandAction === 'copy_card'
      ? 'ring-4 ring-[#38bdf8]'
      : pendingHandAction === 'filter'
      ? 'ring-4 ring-[#ffb703]'
      : '';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 70, scale: 0.72 }}
      animate={
        isDiving
          ? {
              x: 0,
              y: [-38, -74, -225],
              scale: [1.22, 1.32, 0.22],
              rotate: [0, -6, 14],
              opacity: [1, 1, 0],
            }
          : {
              x: neighborShiftX,
              y: activeLift ? -58 : isSelectingMode ? -14 : arcOffsetY,
              rotate: activeLift || isSelectingMode ? 0 : arcAngle,
              scale: activeLift ? 1.3 : 1,
              opacity: 1,
            }
      }
      exit={{ opacity: 0, y: -50, scale: 0.45 }}
      transition={
        isDiving
          ? { duration: 0.23, times: [0, 0.35, 1], ease: 'easeInOut' }
          : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
      }
      style={{
        zIndex: isDiving ? 60 : activeLift ? 50 : 10 + index,
      }}
      onMouseEnter={() => {
        if (canInteract) onHoverChange(true);
      }}
      onMouseLeave={handleMouseLeave}
      className="-ml-6 first:ml-0 shrink-0 origin-bottom relative"
    >
      {/* Floating Real-Time Calculated Damage/Shield Pill Above Hovered Card */}
      {activeLift && hoverForecastTag && (
        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-50 whitespace-nowrap px-2.5 py-0.5 bg-[#09090b]/95 text-[#fde047] border-2 border-[#fbbf24] shadow-[2px_3px_0px_#09090b] text-[10px] font-black tracking-wide">
          {hoverForecastTag}
        </div>
      )}

      <div
        ref={cardRef}
        draggable={canInteract && !isSelectingMode}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        title={isAlcoholOverloaded ? '酒精度过载：本回合 0 费卡消耗 +1' : template.description}
        style={{
          transform: activeLift
            ? `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
            : 'perspective(800px) rotateX(0deg) rotateY(0deg)',
          transition: activeLift ? 'transform 0.06s ease-out' : 'transform 0.2s ease-out',
          boxShadow:
            activeLift && template.noCupSlot
              ? '0 0 24px rgba(224,242,254,0.9), 0 0 0 2.5px #e0f2fe, 0 12px 24px -5px rgba(0,0,0,0.92)'
              : activeLift && willTriggerOverflow
              ? '0 0 26px rgba(251,191,36,0.92), 0 0 0 2.5px #fbbf24, 0 12px 24px -5px rgba(0,0,0,0.92)'
              : 'inset 0 1px 1px rgba(255,255,255,0.28), inset 0 -2px 4px rgba(0,0,0,0.85), 0 12px 24px -5px rgba(0,0,0,0.92), 0 0 0 2px #09090b',
          filter: !canInteract && !isDiving ? 'brightness(0.55) grayscale(0.3)' : undefined,
        }}
        className={`relative w-[142px] sm:w-[154px] md:w-[166px] aspect-[3/4] rounded-[10px] overflow-hidden select-none bg-[#120b09] ${
          isSelectingMode
            ? `${selectRingClass} cursor-pointer`
            : canInteract
            ? 'cursor-pointer'
            : 'cursor-not-allowed'
        }`}
      >
        {/* Full-Bleed Collectible Card Artwork (direct render, zero async probe delay) */}
        {!imgFailed ? (
          <img
            src={cardSpec.path}
            alt={template.name}
            draggable={false}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover block"
          />
        ) : (
          <div className="w-full h-full p-2.5 flex flex-col justify-between bg-[#1c1310] text-amber-100">
            <div className="flex justify-between items-center text-[10px] font-black">
              <span>{template.cardTypeLabel}</span>
              <span className="text-[#ffb703]">{effectiveCost}费</span>
            </div>
            <div className="text-center font-black text-xs">{template.name}</div>
            <div className="text-[9px] text-center opacity-85 leading-tight">
              {template.description}
            </div>
          </div>
        )}

        {/* Aged Cardstock Paper Noise Overlay (opacity: 0.08, mix-blend-mode: overlay) */}
        <div
          className="pointer-events-none absolute inset-0 mix-blend-overlay opacity-[0.08]"
          style={{ backgroundImage: PAPER_GRAIN_URI }}
        />

        {/* Real-Time Specular Ink Sheen Tracking Mouse Position */}
        {activeLift && (
          <div
            className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-150"
            style={{
              background: `linear-gradient(${
                115 + (tilt.ry / 12) * 35
              }deg, transparent 15%, ${sheenColor} ${
                tilt.sheenX
              }%, rgba(255,255,255,0.22) ${tilt.sheenX + 8}%, transparent 85%)`,
            }}
          />
        )}

        {/* Subtle Inner Paper Cut Rim Highlight */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[10px]"
          style={{
            boxShadow:
              'inset 0 1px 1px rgba(255,255,255,0.28), inset 0 -2px 4px rgba(0,0,0,0.85)',
          }}
        />

        {/* Top-Left Explicit Cup-Entry vs Instant Badge */}
        {!template.unplayable && (
          <div
            className={`pointer-events-none absolute top-1.5 left-1.5 z-30 px-1.5 py-0.5 border-[1.5px] text-[9px] font-black tracking-tight shadow-[1px_2px_0px_#09090b] ${
              template.noCupSlot
                ? 'bg-[#082f49]/95 border-[#e0f2fe] text-[#e0f2fe]'
                : template.kind === 'ingredient'
                ? 'bg-[#29170b]/95 border-[#f59e0b] text-[#fde68a]'
                : 'bg-[#2e1065]/95 border-[#c084fc] text-[#f3e8ff]'
            }`}
          >
            {template.noCupSlot
              ? '瞬发·不入杯'
              : template.kind === 'ingredient'
              ? '入杯·原料'
              : '入杯·操作'}
          </div>
        )}

        {/* Golden Overflow Ready Highlight Ribbon on Hovered Card when Slot 3 is Next! */}
        {activeLift && willTriggerOverflow && (
          <div className="pointer-events-none absolute inset-x-1 bottom-1.5 z-30 px-1.5 py-0.5 bg-gradient-to-r from-[#581c87]/95 via-[#b45309]/95 to-[#581c87]/95 border-[2px] border-[#fbbf24] text-[#fef08a] text-[9px] font-black text-center shadow-[0_0_12px_rgba(251,191,36,0.85)]">
            ⚡ 触发【满溢】强化 → 清空续杯
          </div>
        )}

        {/* Alcohol Overload Red `+1` Warning Badge Over Top-Right Cost */}
        {isAlcoholOverloaded && (
          <div
            title="酒精度过载：本回合 0 费卡消耗 +1"
            className="absolute top-1.5 right-1.5 z-30 px-1.5 py-0.5 rounded-md bg-[#ff1e56] text-white border-2 border-black shadow-[0_0_12px_#ff1e56] font-comic text-xs font-black tracking-wide animate-pulse"
          >
            +1
          </div>
        )}
      </div>
    </motion.div>
  );
};
