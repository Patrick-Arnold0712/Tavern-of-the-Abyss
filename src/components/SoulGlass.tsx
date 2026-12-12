import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Shield, Zap, Undo2, Lock, Snowflake, Skull, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { CardInstance, GlassMixFxKind, GlassPreview, GlassSlot } from '../game/types';
import { CARD_TEMPLATES, HoverCardForecast, getGlassLiquidGradient } from '../game/cards';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedSprite } from '../hooks/useKeyedSprite';

interface SoulGlassProps {
  slots: GlassSlot[];
  preview: GlassPreview;
  hoverForecast?: HoverCardForecast | null;
  incomingEnemyDamage?: number;
  currentPlayerShield?: number;
  targetTotalEhp?: number;
  activeBuffChips?: string[];
  activeSlotIndex: number | null;
  servePhase: 'idle' | 'shake' | 'launch';
  mixFx: { kind: GlassMixFxKind; color: string; seq: number };
  hoveredCard?: CardInstance | null;
  canDrop: boolean;
  canWithdraw: boolean;
  onDropCard: (cardUid: string) => void;
  onWithdrawSlot: (slotUid: string) => void;
}

/**
 * Soul Glass Seated on a Circular Singed Parchment Rune Coaster
 * with 3 Recessed Riveted Brass Ingredient Slots (Slot #3 = Thunder-Fire Overflow Ring).
 */
export const SoulGlass: React.FC<SoulGlassProps> = ({
  slots,
  preview,
  hoverForecast,
  incomingEnemyDamage = 0,
  currentPlayerShield = 0,
  targetTotalEhp = 999,
  activeBuffChips = [],
  activeSlotIndex,
  servePhase,
  mixFx,
  hoveredCard,
  canDrop,
  canWithdraw,
  onDropCard,
  onWithdrawSlot,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const rawSoulCupUrl = useAssetUrl(ASSETS_MANIFEST.props.soulCup);
  const soulCupUrl = useKeyedSprite(rawSoulCupUrl, true);

  const hoveredTmpl = hoveredCard ? CARD_TEMPLATES[hoveredCard.templateId] : null;
  const hoveredEntersCup = Boolean(hoveredTmpl && !hoveredTmpl.noCupSlot && !hoveredTmpl.unplayable);
  const forecastSlotIndex = hoveredEntersCup ? Math.min(2, slots.length) : null;
  const willForecastOverflow = forecastSlotIndex === 2;
  const isDraining = mixFx.kind === 'drain';

  // Tactical Forecast Numbers (Live Current vs Hovered Projection)
  const shownDamage = hoverForecast ? hoverForecast.projectedTotalDamage : preview.totalDamage;
  const shownShield = hoverForecast ? hoverForecast.projectedTotalShield : preview.totalShield;
  const shownMult = hoverForecast ? hoverForecast.projectedMultiplier : preview.finalMultiplier;
  const isLethal = shownDamage > 0 && shownDamage >= targetTotalEhp;
  const projectedTotalDefense = currentPlayerShield + shownShield;
  const expectedHpLoss = Math.max(0, incomingEnemyDamage - projectedTotalDefense);
  const surplusShield = Math.max(0, projectedTotalDefense - incomingEnemyDamage);

  const pressurePct =
    slots.length === 0 ? 0 : slots.length === 1 ? 33 : slots.length === 2 ? 66 : 100;
  const isOverload = slots.length === 3;
  const liquidGradient = getGlassLiquidGradient(slots);
  const hasFlameBuff = slots.some((s) => s.damageBuffMult > 1);

  const handleDragOver = (e: React.DragEvent) => {
    if (!canDrop) return;
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!canDrop) return;
    const cardUid = e.dataTransfer.getData('text/plain');
    if (cardUid) {
      onDropCard(cardUid);
    }
  };

  const isAnimatingMove = servePhase !== 'idle';

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex flex-col items-center"
    >
      {/* Overhead WYSIWYG Forecast Banner when Hovering/Dragging a Card into Slot 3 (Overflow!) */}
      <AnimatePresence>
        {willForecastOverflow && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92 }}
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap px-3 py-1 bg-gradient-to-r from-[#581c87] via-[#b45309] to-[#581c87] border-[3px] border-[#09090b] shadow-[3px_4px_0px_#09090b,0_0_20px_rgba(251,191,36,0.75)] text-[#fef08a] text-xs font-black tracking-wide"
          >
            ⚡ 触发【满溢】→ 立即结算 {shownDamage} 伤 / +{shownShield} 盾并清空续杯！
          </motion.div>
        )}
      </AnimatePresence>

      {/* TACTICAL TURN FORECAST DASHBOARD (Lethal / Defense Verdict + Enlarged Live Numbers + Buffs) */}
      <div className="mb-2 flex flex-col items-center gap-1 whitespace-nowrap">
        {/* Row 1: Lethal & Incoming Damage Survival Verdict */}
        <div className="flex items-center justify-center gap-1.5">
          {isLethal && (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-[#991b1b] text-[#fef08a] border-2 border-[#09090b] shadow-[2px_3px_0px_#09090b,0_0_12px_rgba(239,68,68,0.8)] text-[11px] font-black animate-pulse">
              <Skull className="w-3.5 h-3.5" />
              <span>☠ 本杯可斩杀！</span>
            </div>
          )}

          {incomingEnemyDamage <= 0 ? (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-[#082f49]/95 text-[#bae6fd] border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] text-[10px] font-black">
              <CheckCircle2 className="w-3 h-3 text-[#38bdf8]" />
              <span>敌方本回合不攻击 · 放心输出</span>
            </div>
          ) : expectedHpLoss === 0 ? (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-[#14532d]/95 text-[#bbf7d0] border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] text-[10px] font-black">
              <CheckCircle2 className="w-3 h-3 text-[#4ade80]" />
              <span>完防来袭 {incomingEnemyDamage} 伤（余盾 +{surplusShield}）</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-[#450a0a]/95 text-[#fecaca] border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] text-[10px] font-black">
              <AlertTriangle className="w-3 h-3 text-[#f87171]" />
              <span>敌袭 {incomingEnemyDamage} 伤 · 预计掉血 -{expectedHpLoss} HP</span>
            </div>
          )}
        </div>

        {/* Row 2: Bold Enlarged Cup Expectation + Live Hover Delta */}
        <div className="flex items-center justify-center gap-1.5">
          <div
            className={`flex items-center gap-1 px-2.5 py-1 border-[2.5px] border-[#09090b] shadow-[3px_3px_0px_#09090b] transition-colors ${
              hoverForecast && hoverForecast.addedDamage > 0
                ? 'bg-[#431407] ring-2 ring-[#fbbf24]'
                : 'bg-[#1c1917]'
            }`}
          >
            <Flame className="w-4 h-4 text-[#fb923c]" />
            <span className="text-[10px] font-black text-[#d6cbb5]">预计总伤</span>
            <span className="ink-num text-base text-[#ffb703]">{shownDamage}</span>
            {hoverForecast && hoverForecast.addedDamage > 0 && (
              <span className="text-[11px] font-black text-[#4ade80]">
                (+{hoverForecast.addedDamage})
              </span>
            )}
          </div>

          <div
            className={`flex items-center gap-1 px-2.5 py-1 border-[2.5px] border-[#09090b] shadow-[3px_3px_0px_#09090b] transition-colors ${
              hoverForecast && hoverForecast.addedShield > 0
                ? 'bg-[#082f49] ring-2 ring-[#38bdf8]'
                : 'bg-[#1c1917]'
            }`}
          >
            <Shield className="w-4 h-4 text-[#38bdf8]" />
            <span className="text-[10px] font-black text-[#d6cbb5]">预计护盾</span>
            <span className="ink-num text-base text-[#38bdf8]">+{shownShield}</span>
            {hoverForecast && hoverForecast.addedShield > 0 && (
              <span className="text-[11px] font-black text-[#7dd3fc]">
                (+{hoverForecast.addedShield})
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5 parchment-tag px-2 py-1 text-xs font-black">
            <Zap className="w-3.5 h-3.5 text-[#9a3412]" />
            <span>×{shownMult.toFixed(1)}</span>
          </div>
        </div>

        {/* Row 3: Active Multipliers & Buff Breakdown Chips */}
        {(activeBuffChips.length > 0 || preview.dregsPenalty < 0 || preview.willFreezeBoss) && (
          <div className="flex flex-wrap items-center justify-center gap-1 max-w-[380px]">
            {activeBuffChips.map((chip, i) => (
              <span
                key={i}
                className="bg-[#1c1917]/95 text-[#fde68a] border border-[#57534e] px-1.5 py-0.2 text-[9px] font-black shadow-[1px_1px_0px_#09090b]"
              >
                {chip}
              </span>
            ))}
            {preview.dregsPenalty < 0 && (
              <span className="bg-[#4c1d95] text-purple-100 border border-[#09090b] px-1.5 py-0.2 text-[9px] font-black">
                残渣 {preview.dregsPenalty.toFixed(1)}
              </span>
            )}
            {preview.willFreezeBoss && (
              <span className="flex items-center gap-0.5 bg-[#0284c7] text-white border border-[#09090b] px-1.5 py-0.2 text-[9px] font-black">
                <Snowflake className="w-2.5 h-2.5" /> 冻结敌方
              </span>
            )}
          </div>
        )}
      </div>

      {/* Grounded Cup Body Seated on Circular Singed Parchment Coaster */}
      <motion.div
        animate={
          isDraining
            ? { y: [0, -24, -14, 0], rotate: [0, -22, 12, 0], scale: [1, 1.12, 0.94, 1] }
            : { y: 0, rotate: 0, scale: 1 }
        }
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className={`relative w-[124px] h-[106px] flex items-center justify-center transition-all ${
          willForecastOverflow
            ? 'drop-shadow-[0_0_26px_rgba(251,191,36,0.9)]'
            : isDragOver
            ? 'drop-shadow-[0_0_22px_#38bdf8]'
            : ''
        } ${
          isAnimatingMove && servePhase === 'launch'
            ? '-translate-y-28 scale-90 duration-500'
            : isAnimatingMove && servePhase === 'shake'
            ? 'animate-bounce'
            : ''
        }`}
      >
        {/* Circular Singed Rune Coaster & AO Contact Shadow */}
        <div
          className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 w-[156px] h-9 rounded-full border-2 border-[#785a2d]/50"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(120,90,45,0.22) 56%, transparent 74%)',
          }}
        />

        {/* Subtle Pour Stream */}
        <AnimatePresence>
          {mixFx.kind === 'pour' && (
            <motion.div
              key={`pour-${mixFx.seq}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-30"
            >
              <motion.div
                initial={{ scaleY: 0, opacity: 0.9 }}
                animate={{ scaleY: [0, 1, 0], opacity: [0.9, 0.85, 0] }}
                transition={{ duration: 0.32, ease: 'easeOut' }}
                style={{ backgroundColor: mixFx.color, transformOrigin: 'top center' }}
                className="w-2 h-16 rounded-full shadow-[0_0_12px_currentColor]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Rising Liquid Inside Tumbler Cavity */}
        {slots.length > 0 && (
          <div className="pointer-events-none absolute inset-x-[20%] bottom-[13%] top-[24%] rounded-b-lg overflow-hidden mix-blend-screen">
            <motion.div
              initial={false}
              animate={{ height: `${Math.max(20, pressurePct)}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              style={{ background: liquidGradient }}
              className="absolute bottom-0 inset-x-0 opacity-80"
            >
              <svg
                viewBox="0 0 280 18"
                preserveAspectRatio="none"
                className="w-[116%] -ml-[8%] h-3 -mt-1 animate-liquid opacity-80"
              >
                <path
                  d="M0,10 Q35,0 70,10 T140,10 T210,10 T280,10 L280,18 L0,18 Z"
                  fill="rgba(255,255,255,0.65)"
                />
              </svg>
            </motion.div>
          </div>
        )}

        {/* Stir Vortex & Ignite Glow */}
        <AnimatePresence>
          {mixFx.kind === 'stir' && (
            <motion.div
              key={`stir-${mixFx.seq}`}
              initial={{ opacity: 0, rotate: 0, scale: 0.5 }}
              animate={{ opacity: [0, 0.9, 0], rotate: 540, scale: [0.6, 1.15, 1.3] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center mix-blend-screen"
            >
              <div className="w-20 h-20 rounded-full border-4 border-dashed border-[#00f0ff] shadow-[0_0_20px_#00f0ff]" />
            </motion.div>
          )}
        </AnimatePresence>

        {hasFlameBuff && (
          <div className="pointer-events-none absolute inset-x-[16%] bottom-[10%] h-16 rounded-full bg-[#ff6b00]/45 blur-xl mix-blend-screen animate-pulse" />
        )}

        {/* Crystal Tumbler Sprite */}
        {soulCupUrl ? (
          <img
            src={soulCupUrl}
            alt="灵魂酒杯"
            className="pointer-events-none relative z-10 max-w-full max-h-full object-contain object-bottom brightness-[0.9] contrast-[1.08] drop-shadow-[0_6px_12px_rgba(0,0,0,0.92)] select-none"
          />
        ) : (
          <div className="w-32 h-28 ink-panel flex items-center justify-center text-[10px] font-mono text-[#d6cbb5]">
            soul_cup.png
          </div>
        )}
      </motion.div>

      {/* 3 Recessed Riveted Brass Ingredient Slots (with Live Hover Target Forecast!) */}
      <div className="mt-1.5 flex items-center justify-center gap-1.5">
        {[0, 1, 2].map((idx) => {
          const slot = slots[idx];
          const isActive = activeSlotIndex === idx;
          const isOverflowSlot = idx === 2;
          const isForecastTarget = forecastSlotIndex === idx;
          const tmpl = slot ? CARD_TEMPLATES[slot.templateId] : null;
          const removable = Boolean(slot && canWithdraw && slot.canWithdraw);

          if (!slot || !tmpl) {
            return (
              <div
                key={`empty-${idx}`}
                title={isOverflowSlot ? '第 3 格【满溢大招位】：触发满溢效果并清空续杯！' : `酒杯槽位 ${idx + 1}`}
                className={`relative w-[64px] h-[26px] flex items-center justify-center text-[9px] font-black border-2 transition-all ${
                  isForecastTarget && isOverflowSlot
                    ? 'bg-gradient-to-b from-[#6b21a8] to-[#b45309] border-[#fbbf24] text-[#fef08a] shadow-[0_0_18px_rgba(251,191,36,0.95),2px_2px_0px_#09090b] scale-110 animate-pulse'
                    : isForecastTarget
                    ? 'bg-[#78350f]/95 border-[#f59e0b] text-[#fef3c7] shadow-[0_0_14px_rgba(245,158,11,0.9),2px_2px_0px_#09090b] scale-105 animate-pulse'
                    : isOverflowSlot
                    ? 'bg-[#29150c]/90 border-[#ea580c] text-[#fdba74] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),2px_2px_0px_#09090b]'
                    : 'bg-[#1c1917]/90 border-[#57534e] text-[#a8a29e] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),2px_2px_0px_#09090b]'
                }`}
              >
                {isForecastTarget && !isOverflowSlot && (
                  <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.2 bg-[#f59e0b] text-[#09090b] border border-[#09090b] text-[9px] font-black shadow-[1px_2px_0px_#09090b]">
                    ▶ 填入第 {idx + 1} 格
                  </span>
                )}
                {isOverflowSlot ? '⚡满溢位' : `槽位 ${idx + 1}`}
              </div>
            );
          }

          return (
            <button
              type="button"
              key={slot.uid}
              onClick={() => {
                if (removable) onWithdrawSlot(slot.uid);
              }}
              title={
                removable
                  ? `点击将【${tmpl.name}】撤回手牌并返还 ${slot.costPaid} 精力`
                  : '该牌已触发抽牌/焚烧，无法撤回'
              }
              className={`relative px-1.5 py-0.5 min-w-[58px] border-2 border-[#09090b] text-center shadow-[2px_3px_0px_#09090b] transition-colors ${
                isActive
                  ? 'bg-[#ffb703] text-[#09090b] ring-2 ring-white scale-110'
                  : isOverflowSlot
                  ? 'bg-gradient-to-b from-[#7c2d12] to-[#431407] text-[#fef3c7] ring-1 ring-[#fb923c] cursor-pointer'
                  : removable
                  ? 'bg-gradient-to-b from-[#44403c] to-[#1c1917] hover:from-[#57534e] text-[#f5ebd6] cursor-pointer'
                  : 'bg-[#1c1917] text-[#d6cbb5] cursor-default'
              }`}
            >
              {canWithdraw && (
                <span
                  className={`absolute -top-2 -right-1.5 w-3.5 h-3.5 border border-[#09090b] flex items-center justify-center ${
                    slot.canWithdraw ? 'bg-[#b91c1c] text-white' : 'bg-[#44403c] text-[#d6cbb5]'
                  }`}
                >
                  {slot.canWithdraw ? (
                    <Undo2 className="w-2 h-2 stroke-[3]" />
                  ) : (
                    <Lock className="w-2 h-2" />
                  )}
                </span>
              )}
              <div className="text-[9px] font-black leading-none truncate max-w-[56px]">
                {tmpl.name}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
