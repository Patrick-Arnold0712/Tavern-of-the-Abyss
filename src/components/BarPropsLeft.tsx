import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, X, Sparkles, Skull } from 'lucide-react';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedSprite } from '../hooks/useKeyedSprite';
import { RitualModifiers, RitualRecipe } from '../game/types';
import {
  generateEnchantedDrinkName,
  getGlassSpec,
  getIngredientSpec,
  getSparkSpec,
  getTechniqueSpec,
} from '../game/ritual';
import { soundEngine } from '../audio/soundEngine';
import { EnchantedGlassVisual } from './EnchantedGlassVisual';

interface BarPropsLeftProps {
  recipe: RitualRecipe;
  mods: RitualModifiers;
  filterCountThisTurn: number; // 0 = free 1st, 1 = costs 3 HP for 2nd, 2 = exhausted
  playerHp: number;
  isFilterMode: boolean;
  disabled: boolean;
  hasHandCards: boolean;
  onStartFilter: () => void;
  onCancelFilter: () => void;
  onDropFilterCard: (cardUid: string) => void;
}

/**
 * Z-2 Left Bar Counter Props:
 * - Miniature forged Enchanted Drink Totem (from Pre-Brewing Ritual) with full hover recipe scroll
 * - Iron-banded Slop Bucket supporting BOTH click-to-filter AND direct drag-and-drop
 *   with acid smoke puff + wooden barrel thud!
 */
export const BarPropsLeft: React.FC<BarPropsLeftProps> = ({
  recipe,
  mods,
  filterCountThisTurn,
  playerHp,
  isFilterMode,
  disabled,
  hasHandCards,
  onStartFilter,
  onCancelFilter,
  onDropFilterCard,
}) => {
  const [isDragOverBucket, setIsDragOverBucket] = useState(false);
  const [smokeSeq, setSmokeSeq] = useState(0);

  const sparkSpec = getSparkSpec(recipe.spark);
  const techSpec = getTechniqueSpec(recipe.technique);
  const glassSpec = getGlassSpec(recipe.glass);
  const drinkName = recipe.drinkName ?? generateEnchantedDrinkName(recipe);

  const rawBucketUrl = useAssetUrl(ASSETS_MANIFEST.props.slopBucket);
  const bucketUrl = useKeyedSprite(rawBucketUrl, false);

  const isSecondPaidFilter = filterCountThisTurn === 1;
  const canFilter =
    !disabled &&
    hasHandCards &&
    (filterCountThisTurn === 0 || (filterCountThisTurn === 1 && playerHp > 3));

  const handleBucketDragOver = (e: React.DragEvent) => {
    if (!canFilter) return;
    e.preventDefault();
    setIsDragOverBucket(true);
  };

  const handleBucketDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverBucket(false);
    if (!canFilter) return;
    const cardUid = e.dataTransfer.getData('text/plain');
    if (cardUid) {
      setSmokeSeq((s) => s + 1);
      soundEngine.playBucketThud();
      onDropFilterCard(cardUid);
    }
  };

  return (
    <div className="flex items-end gap-2 md:gap-3 pointer-events-auto">
      {/* 1. Miniature Forged Enchanted Drink Totem (Persists on Left Bar All Battle!) */}
      <div className="group relative flex flex-col items-center cursor-help">
        <div className="relative flex items-end justify-center transition-transform group-hover:scale-105">
          {/* Contact Shadow */}
          <div
            className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-24 h-6"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.5) 45%, transparent 72%)',
            }}
          />
          <EnchantedGlassVisual
            glassId={recipe.glass}
            ingredients={recipe.ingredients}
            techniqueDone={recipe.technique}
            sparkId={recipe.spark}
            compact
          />
        </div>

        <span
          style={{ borderColor: sparkSpec.accentColor }}
          className="mt-0.5 bg-[#1c1917] text-[#fde68a] border-2 shadow-[2px_2px_0px_#09090b] px-1.5 py-0.2 text-[9px] font-black whitespace-nowrap flex items-center gap-1"
        >
          <Sparkles className="w-2.5 h-2.5" style={{ color: sparkSpec.accentColor }} />
          {sparkSpec.name}
        </span>

        {/* Full Hover Ritual Recipe Scroll */}
        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-0 mb-2 w-72 ink-panel comic-halftone p-3 text-xs text-[#e7dfd1] z-50 space-y-2">
          <div className="border-b border-[#44403c] pb-1.5">
            <div className="font-calligraphy font-black text-sm text-[#fde68a]">
              {drinkName}
            </div>
            <div
              style={{ color: sparkSpec.accentColor }}
              className="text-[11px] font-black mt-0.5 flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>火种【{sparkSpec.name}】· {sparkSpec.archetype}</span>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-[#d6cbb5]">
              {sparkSpec.description}
            </p>
          </div>

          <div className="space-y-1 text-[10.5px]">
            <div className="font-black text-[#ffb703]">
              器皿：{glassSpec.name}（{glassSpec.statTag}） · 技法：{techSpec.name}
            </div>
            {recipe.ingredients.map((id) => {
              const ing = getIngredientSpec(id);
              return (
                <div key={id} className="leading-snug">
                  <span className="font-black text-[#86efac]">✦ {ing.name}：</span>
                  <span className="text-[#d6cbb5]">{ing.playerEffect}</span>
                </div>
              );
            })}
          </div>

          {mods.bossDebuffTags.length > 0 && (
            <div className="border-t border-[#44403c] pt-1.5 flex flex-wrap gap-1 items-center">
              <Skull className="w-3 h-3 text-[#f87171]" />
              {mods.bossDebuffTags.map((d, i) => (
                <span
                  key={i}
                  className="text-[9.5px] font-black bg-[#450a0a] text-[#fca5a5] border border-[#09090b] px-1.5 py-0.2"
                >
                  ▼ {d}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. Iron-Banded Wooden Slop Bucket (Click OR Drag-Drop Hand Card + Acid Smoke Puff!) */}
      <div
        onDragOver={handleBucketDragOver}
        onDragLeave={() => setIsDragOverBucket(false)}
        onDrop={handleBucketDrop}
        className="relative flex flex-col items-center"
      >
        <AnimatePresence>
          {smokeSeq > 0 && (
            <motion.div
              key={smokeSeq}
              initial={{ opacity: 0.9, y: 0, scale: 0.6 }}
              animate={{ opacity: 0, y: -48, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 z-30 w-16 h-16 rounded-full bg-gradient-to-t from-[#4c1d95] via-[#65a30d]/70 to-transparent blur-md"
            />
          )}
        </AnimatePresence>

        {!isFilterMode ? (
          <button
            type="button"
            disabled={!canFilter}
            onClick={() => {
              soundEngine.playButtonClick();
              onStartFilter();
            }}
            title={
              filterCountThisTurn === 0
                ? '点击或拖入 1 张手牌：免费过滤并重抽 1 张'
                : filterCountThisTurn === 1
                ? '点击或拖入 1 张手牌：消耗 3 HP 额外过滤第 2 张'
                : '本回合过滤次数已用尽 (2/2)'
            }
            className={`relative flex flex-col items-center bg-transparent border-0 p-0 ${
              canFilter ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
            }`}
          >
            <div
              className={`relative w-22 h-22 md:w-26 md:h-26 flex items-end justify-center transition-transform ${
                isDragOverBucket ? 'scale-110 drop-shadow-[0_0_16px_#a855f7]' : ''
              }`}
            >
              <div
                className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-28 h-7"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.5) 45%, transparent 72%)',
                }}
              />
              {bucketUrl ? (
                <img
                  src={bucketUrl}
                  alt="吧台废液桶"
                  className="relative z-10 max-w-full max-h-full object-contain object-bottom brightness-[0.9] contrast-[1.08] saturate-[0.96] drop-shadow-[0_6px_12px_rgba(0,0,0,0.92)] select-none transition-transform hover:scale-105"
                />
              ) : (
                <div className="w-20 h-20 ink-panel flex flex-col items-center justify-center p-1 text-center">
                  <Trash2 className="w-6 h-6 text-[#a855f7] stroke-[2.5]" />
                  <span className="mt-0.5 text-[9px] font-black text-[#f5ebd6]">废液桶</span>
                </div>
              )}
            </div>
            <span
              className={`mt-0.5 px-1.5 py-0.2 text-[9px] font-black whitespace-nowrap border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] ${
                isSecondPaidFilter ? 'bg-[#7f1d1d] text-[#fef2f2]' : 'parchment-tag'
              }`}
            >
              {filterCountThisTurn === 0
                ? '废液桶 · 免费 1/1'
                : filterCountThisTurn === 1
                ? '废液桶 · -3HP'
                : '废液桶 · 已满'}
            </span>
          </button>
        ) : (
          <div className="ink-panel p-2 flex flex-col gap-1.5 w-32 mb-2">
            <div className="text-[10px] font-black text-[#ffb703] text-center">
              {isSecondPaidFilter ? '点选1张 (-3HP)' : '点选1张免费换'}
            </div>
            <button
              type="button"
              onClick={onCancelFilter}
              className="w-full py-1 bg-[#292524] hover:bg-[#44403c] text-[#f5ebd6] border-2 border-[#09090b] text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3 text-[#dc2626]" /> 取消
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
