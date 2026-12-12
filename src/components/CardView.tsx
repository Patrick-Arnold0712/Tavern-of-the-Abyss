import React from 'react';
import { motion } from 'framer-motion';
import {
  GiFrozenOrb,
  GiIceCube,
  GiSwirlString,
  GiIceShield,
  GiIceSpear,
  GiSmallFire,
  GiBrokenBottle,
  GiFireBottle,
  GiChiliPepper,
  GiFlame,
  GiFireBomb,
  GiLemon,
  GiDrippingGoo,
} from 'react-icons/gi';
import { CardInstance, CardTemplateId, PendingHandAction } from '../game/types';
import { CARD_TEMPLATES } from '../game/cards';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';

interface CardViewProps {
  card: CardInstance;
  index: number;
  total: number;
  effectiveCost: number;
  isAlcoholOverloaded: boolean;
  playable: boolean;
  pendingHandAction: PendingHandAction;
  disabled: boolean;
  onClick: () => void;
}

const renderFallbackIcon = (templateId: CardTemplateId) => {
  const cls = 'w-7 h-7 drop-shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.9)]';
  switch (templateId) {
    case 'card_01':
      return <GiFrozenOrb className={cls} />;
    case 'card_02':
      return <GiIceCube className={cls} />;
    case 'card_03':
      return <GiSwirlString className={cls} />;
    case 'card_04':
      return <GiIceShield className={cls} />;
    case 'card_05':
      return <GiIceSpear className={cls} />;
    case 'card_06':
      return <GiSmallFire className={cls} />;
    case 'card_07':
      return <GiBrokenBottle className={cls} />;
    case 'card_08':
      return <GiFireBottle className={cls} />;
    case 'card_09':
      return <GiChiliPepper className={cls} />;
    case 'card_10':
      return <GiFlame className={cls} />;
    case 'card_11':
      return <GiFireBomb className={cls} />;
    case 'card_dregs':
      return <GiDrippingGoo className={cls} />;
    case 'card_12':
    default:
      return <GiLemon className={cls} />;
  }
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  index,
  total,
  effectiveCost,
  isAlcoholOverloaded,
  playable,
  pendingHandAction,
  disabled,
  onClick,
}) => {
  const template = CARD_TEMPLATES[card.templateId];
  const cardArtUrl = useAssetUrl(ASSETS_MANIFEST.cards[card.templateId]);

  const mid = (total - 1) / 2;
  const offset = index - mid;
  const angle = offset * 2.8;
  const arcY = Math.abs(offset) * Math.abs(offset) * 1.8;

  const isSelectingMode = pendingHandAction !== null;
  const canInteract = !disabled && (isSelectingMode || playable);

  const handleDragStart = (e: React.DragEvent) => {
    if (!canInteract || isSelectingMode) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', card.uid);
    e.dataTransfer.effectAllowed = 'move';
  };

  const badgeText =
    template.theme === 'curse'
      ? '负面 · 1格'
      : template.kind === 'ingredient'
      ? '原料 · 1格'
      : '操作 · 不占格';

  const badgeColor =
    template.theme === 'curse'
      ? 'bg-[#581c87] text-purple-100'
      : template.kind === 'ingredient'
      ? 'bg-[#b829ff] text-white'
      : 'bg-[#fef08a] text-black';

  const themeBg =
    template.theme === 'ice'
      ? 'from-[#0c2d48] via-[#131b3a] to-[#080d1e]'
      : template.theme === 'flame'
      ? 'from-[#4a1219] via-[#2b0d1e] to-[#120710]'
      : template.theme === 'curse'
      ? 'from-[#2e1065] via-[#1a0936] to-[#090314]'
      : 'from-[#1a3314] via-[#12221a] to-[#08120e]';

  const themeAccent =
    template.theme === 'ice'
      ? 'bg-[#00f0ff] text-black'
      : template.theme === 'flame'
      ? 'bg-[#ff6b00] text-black'
      : template.theme === 'curse'
      ? 'bg-[#a855f7] text-black'
      : 'bg-[#a3e635] text-black';

  const selectRingClass =
    pendingHandAction === 'burn_one'
      ? 'ring-4 ring-[#ff6b00] shadow-neon-gold cursor-pointer'
      : pendingHandAction === 'put_on_deck_top'
      ? 'ring-4 ring-[#00f0ff] shadow-neon-cyan cursor-pointer'
      : pendingHandAction === 'filter'
      ? 'ring-4 ring-[#ffb703] shadow-neon-gold cursor-pointer'
      : '';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 60, scale: 0.7 }}
      animate={{
        opacity: canInteract ? 1 : 0.48,
        y: isSelectingMode ? -10 : arcY,
        rotate: isSelectingMode ? 0 : angle,
        scale: 1,
      }}
      exit={{ opacity: 0, y: -45, scale: 0.5 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      whileHover={
        canInteract
          ? {
              y: -24,
              rotate: 0,
              scale: 1.12,
              zIndex: 50,
              transition: { type: 'spring', stiffness: 400, damping: 24 },
            }
          : undefined
      }
      style={{ zIndex: 10 + index }}
      className="-ml-3 first:ml-0 shrink-0"
    >
      <div
        draggable={canInteract && !isSelectingMode}
        onDragStart={handleDragStart}
        onClick={() => {
          if (canInteract) onClick();
        }}
        title={isAlcoholOverloaded ? '酒精度过载：本回合 0 费卡消耗 +1' : template.description}
        className={`group relative w-[124px] md:w-[138px] aspect-[3/4] rounded-lg border-[3px] border-black select-none transition-shadow ${
          isSelectingMode
            ? selectRingClass
            : canInteract
            ? 'shadow-comic hover:shadow-neon-purple cursor-pointer'
            : 'shadow-comic-sm cursor-not-allowed grayscale-[35%]'
        }`}
      >
        {/* Top Outer Mechanism Corner Badge */}
        <span
          className={`absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 text-[9px] font-black border-2 border-black whitespace-nowrap shadow-comic-sm ${badgeColor}`}
        >
          {badgeText}
        </span>

        {/* Alcohol Overload Red Cost Warning Badge (always visible even on full-bleed PNG art!) */}
        {isAlcoholOverloaded && (
          <div
            title="酒精度过载：本回合 0 费卡消耗 +1"
            className="absolute -top-2.5 -right-2.5 z-30 w-7 h-7 rounded-full bg-[#ff1e56] text-white border-2 border-black shadow-[0_0_12px_#ff1e56] flex items-center justify-center font-comic text-base font-black animate-pulse"
          >
            {effectiveCost}
          </div>
        )}

        {cardArtUrl ? (
          <img
            src={cardArtUrl}
            alt={template.name}
            draggable={false}
            className="w-full h-full object-cover rounded-[5px] block"
          />
        ) : (
          <div
            className={`w-full h-full rounded-[5px] bg-gradient-to-b ${themeBg} p-2 pt-3 flex flex-col justify-between overflow-hidden relative`}
          >
            {/* Top-Right Hexagonal Cost Token (turns glowing crimson under Alcohol Overload!) */}
            {!isAlcoholOverloaded && (
              <div className="absolute top-1.5 right-1.5 w-7 h-7 bg-[#ffb703] border-2 border-black shadow-comic-sm flex items-center justify-center font-comic text-base font-black text-black rounded-sm rotate-45">
                <span className="-rotate-45">{effectiveCost}</span>
              </div>
            )}

            {/* Art Box */}
            <div className="mt-1 h-12 rounded border-2 border-black bg-black/60 flex items-center justify-center relative overflow-hidden comic-halftone">
              <div
                style={{ backgroundColor: template.liquidColor }}
                className="absolute inset-0 opacity-20"
              />
              <div
                className={`relative z-10 w-9 h-9 rounded-full border-2 border-black flex items-center justify-center ${themeAccent}`}
              >
                {renderFallbackIcon(card.templateId)}
              </div>
            </div>

            {/* Title + Subtitle */}
            <div className="text-center mt-1">
              <div className="font-black text-[12px] text-[#fef3c7] leading-tight comic-text-stroke-sm">
                {template.name}
              </div>
              <div className="text-[7px] font-bold tracking-wider text-amber-200/70 truncate">
                {template.subtitle}
              </div>
            </div>

            {/* Parchment Effect Box */}
            <div className="mt-1 flex-1 bg-[#1e1510]/90 border-2 border-black rounded p-1 flex flex-col items-center justify-center text-center">
              <div className="text-[8px] font-black text-[#ffb703] leading-none mb-0.5">
                {template.subBanner}
              </div>
              <div className="text-[9px] leading-tight text-amber-50 font-semibold line-clamp-4">
                {template.description}
              </div>
            </div>

            {/* Card Number Footer */}
            <div className="mt-0.5 text-center text-[7px] font-mono text-amber-200/60">
              {template.number} // 归墟酒馆
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
