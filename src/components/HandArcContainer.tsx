import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CardInstance, CardTemplateId, PendingHandAction } from '../game/types';
import { CARD_TEMPLATES } from '../game/cards';
import { CocktailCard } from './CocktailCard';

interface HandArcContainerProps {
  hand: CardInstance[];
  energy: number;
  glassCount: number;
  isResolving: boolean;
  pendingHandAction: PendingHandAction;
  getEffectiveCost: (baseCost: number, templateId?: CardTemplateId, card?: CardInstance) => number;
  hoverForecastTag?: string | null;
  onHoverCardChange?: (card: CardInstance | null) => void;
  onPlayCard: (cardUid: string) => void;
}

/**
 * Inscryption-style Fan Arc Hand Container with Neighbor Parting ("邻牌让位"):
 * - Center card sits at 0deg, fanning out smoothly to ±10deg at the outer edges
 * - Outer cards dip vertically by 8px ~ 18px along a natural curve
 * - Hovering any playable card parts left neighbors by -18px and right neighbors by +18px
 */
export const HandArcContainer: React.FC<HandArcContainerProps> = ({
  hand,
  energy,
  glassCount,
  isResolving,
  pendingHandAction,
  getEffectiveCost,
  hoverForecastTag,
  onHoverCardChange,
  onPlayCard,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const total = hand.length;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[32px] z-30 flex items-end justify-center px-4">
      <div className="pointer-events-auto flex items-end justify-center pt-8 pb-1 max-w-full overflow-visible">
        <AnimatePresence>
          {hand.map((card, idx) => {
            const tmpl = CARD_TEMPLATES[card.templateId];
            const effectiveCost = getEffectiveCost(tmpl.cost, tmpl.id, card);
            const isAlcoholOverloaded = tmpl.cost === 0 && effectiveCost > 0;
            // Unlocked 3-slot hard cap: any playable card can be played as long as energy suffices!
            const playable =
              !isResolving &&
              !tmpl.unplayable &&
              energy >= effectiveCost;
            const willTriggerOverflow = !tmpl.noCupSlot && glassCount === 2;

            // Normalized position from center (-1 .. +1)
            const mid = (total - 1) / 2;
            const normPos = total > 1 ? (idx - mid) / Math.max(1, mid) : 0;

            // Fan rotation: 0deg center -> ±10deg edges
            const maxAngle = total <= 2 ? 4 : total <= 4 ? 7 : 10;
            const arcAngle = normPos * maxAngle;

            // Vertical dip: 0px center -> 8px ~ 18px at outer edges
            const maxDrop = total <= 3 ? 8 : 18;
            const arcOffsetY = Math.round(normPos * normPos * maxDrop);

            // Neighbor parting ("邻牌让位"): left cards shift -28px, right cards shift +28px
            let neighborShiftX = 0;
            if (hoveredIndex !== null && hoveredIndex !== idx) {
              neighborShiftX = idx < hoveredIndex ? -28 : 28;
            }

            return (
              <CocktailCard
                key={card.uid}
                card={card}
                index={idx}
                arcAngle={arcAngle}
                arcOffsetY={arcOffsetY}
                neighborShiftX={neighborShiftX}
                isHovered={hoveredIndex === idx}
                willTriggerOverflow={willTriggerOverflow}
                hoverForecastTag={hoveredIndex === idx ? hoverForecastTag : null}
                effectiveCost={effectiveCost}
                isAlcoholOverloaded={isAlcoholOverloaded}
                playable={playable}
                pendingHandAction={pendingHandAction}
                disabled={isResolving}
                onHoverChange={(hovered) => {
                  setHoveredIndex((prev) => (hovered ? idx : prev === idx ? null : prev));
                  onHoverCardChange?.(hovered ? card : null);
                }}
                onPlay={() => {
                  setHoveredIndex(null);
                  onHoverCardChange?.(null);
                  onPlayCard(card.uid);
                }}
              />
            );
          })}
        </AnimatePresence>

        {hand.length === 0 && !isResolving && (
          <div className="text-xs font-black text-amber-200/80 bg-black/75 border-2 border-black px-3 py-1 mb-10">
            手牌已空，点击右侧黄铜铃铛【递酒（结束回合）】！
          </div>
        )}
      </div>
    </div>
  );
};
