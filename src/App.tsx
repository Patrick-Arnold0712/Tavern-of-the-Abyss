import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Shield,
  Layers,
  RotateCcw,
  Heart,
  Skull,
  Bell,
  Snowflake,
  AlertTriangle,
} from 'lucide-react';
import {
  AttackVfx,
  AttackVfxKind,
  CardInstance,
  CardTemplateId,
  CombatPopup,
  ComicBurst,
  EnemyEntity,
  EnemyId,
  ExpeditionAct,
  GameAct,
  GlassMixFxKind,
  GlassSlot,
  PendingHandAction,
  RelicId,
  RitualRecipe,
  RunEventBonuses,
  RunStage,
} from './game/types';
import {
  CARD_TEMPLATES,
  STARTER_DECK_LIST,
  THUNDER_DECK_LIST,
  calculateGlassPreview,
  createCardInstance,
  forecastHoveredCard,
  recomputeGlassSlots,
  shuffleArray,
} from './game/cards';
import {
  DEFAULT_RITUAL_RECIPE,
  computeRitualModifiers,
  getSparkSpec,
} from './game/ritual';
import {
  TavernMetaProgress,
  loadMetaProgress,
  unlockThorVictoryRewards,
} from './game/meta';
import {
  BERSERKER_ENEMY_CONFIG,
  THOR_BOSS_CONFIG,
  getEnemyIntentForTurn,
} from './game/boss';
import {
  ENEMY_SPECS,
  getIntentForEnemyEntity,
  rollWaveEnemies,
} from './game/enemies';
import {
  CombatEventBus,
  CombatHookState,
  createEmptyHookEffects,
} from './game/eventBus';
import {
  buildRunCatalysts,
  rollRandomUnownedRelic,
} from './game/catalysts';
import { soundEngine } from './audio/soundEngine';
import { burstShieldShatter, burstVictoryExplosion } from './audio/particleFx';
import { StartScreen } from './components/StartScreen';
import { PreBrewingTable } from './components/PreBrewingTable';
import { SummonDemonOverlay } from './components/SummonDemonOverlay';
import { CardDraftModal } from './components/CardDraftModal';
import {
  ALL_TAVERN_EVENT_IDS,
  TavernEventId,
  TavernEventModal,
  TavernEventOutcome,
} from './components/TavernEventModal';
import { RunProgressBar } from './components/RunProgressBar';
import { BattleLogEntry, BattleLogPanel } from './components/BattleLogPanel';
import { TavernBackdrop } from './components/TavernBackdrop';
import { SeatedBossStage } from './components/SeatedBossStage';
import { BarCounterSurface } from './components/BarCounterSurface';
import { BossHudHeader } from './components/BossHudHeader';
import { BarPropsLeft } from './components/BarPropsLeft';
import { OpeningDialogueBox } from './components/OpeningDialogueBox';
import { ActiveVideoPlay, BattleVideoOverlay } from './components/BattleVideoOverlay';
import { SoulGlass } from './components/SoulGlass';
import { HandArcContainer } from './components/HandArcContainer';
import { ComicOverlay } from './components/ComicOverlay';
import { CombatVfxLayer } from './components/CombatVfxLayer';
import { RulesTooltip } from './components/RulesTooltip';
import { VictoryStoryOverlay } from './components/VictoryStoryOverlay';
import { ThorMotionController } from './live2d/ThorMotionController';
import {
  ASSETS_MANIFEST,
  VideoAssetKey,
  probeAssetExists,
} from './config/assetsManifest';

const MAX_PLAYER_HP = 50;
const BASE_ENERGY = 3;
const BASE_DRAW = 5;
const HAND_LIMIT = 8;
const MAX_SOUL_FIRE = 5;

const COMIC_WORDS_DAMAGE = ['ZAP!!', 'BOOM!!', 'CRACK!!', 'WHAM!!', 'KABOOM!!'];

let fxCounter = 1;

const DEFAULT_EVENT_BONUSES: RunEventBonuses = {
  extraMaxHp: 0,
  extraMaxEnergy: 0,
  extraAttackDmg: 0,
  extraStartShield: 0,
  sparkEmpowered: false,
  overflowAoeDmg: 0,
};

export function App() {
  // High-level game act, meta-persistence & 7-act Roguelike expedition state
  const [act, setAct] = useState<GameAct>('title');
  const [meta, setMeta] = useState<TavernMetaProgress>(() => loadMetaProgress());
  const [runStage, setRunStage] = useState<RunStage>(1);
  const [expeditionAct, setExpeditionAct] = useState<ExpeditionAct>(1);
  const [activeEnemies, setActiveEnemies] = useState<EnemyEntity[]>([]);
  const [targetEnemyUid, setTargetEnemyUid] = useState<string | null>(null);
  const [defeatedEnemyIds, setDefeatedEnemyIds] = useState<EnemyId[]>([]);
  const [seenEventIds, setSeenEventIds] = useState<TavernEventId[]>([]);
  const [activeEventId, setActiveEventId] = useState<TavernEventId>('valkyrie_messenger');
  const [eventBonuses, setEventBonuses] = useState<RunEventBonuses>(DEFAULT_EVENT_BONUSES);
  const [extraElitePendingReward, setExtraElitePendingReward] = useState(false);
  const [nextTurnEnergyDrain, setNextTurnEnergyDrain] = useState(0);
  const [glassSlot1FrozenThisTurn, setGlassSlot1FrozenThisTurn] = useState(false);
  const [runDeckTemplates, setRunDeckTemplates] = useState<CardTemplateId[]>(STARTER_DECK_LIST);
  const [relics, setRelics] = useState<RelicId[]>([]);
  const [ritualRecipe, setRitualRecipe] = useState<RitualRecipe>(DEFAULT_RITUAL_RECIPE);
  const [summonDemonVisible, setSummonDemonVisible] = useState(false);

  const ritualMods = useMemo(() => computeRitualModifiers(ritualRecipe), [ritualRecipe]);
  const maxPlayerHp = ritualMods.maxPlayerHp + eventBonuses.extraMaxHp;
  const targetedMob = useMemo(
    () => activeEnemies.find((e) => e.uid === targetEnemyUid && e.hp > 0) ?? activeEnemies.find((e) => e.hp > 0) ?? null,
    [activeEnemies, targetEnemyUid]
  );
  const activeEnemyConfig = useMemo(() => {
    if (expeditionAct === 7) return THOR_BOSS_CONFIG;
    if (targetedMob) {
      return {
        ...BERSERKER_ENEMY_CONFIG,
        name: targetedMob.name,
        maxHp: targetedMob.maxHp,
        initialShield: targetedMob.shield,
      };
    }
    return BERSERKER_ENEMY_CONFIG;
  }, [expeditionAct, targetedMob]);
  const thorUnlocked = meta.thorDefeated;

  // Speed & audio settings
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);

  // Scene-aware BGM crossfading across all game acts
  useEffect(() => {
    if (act === 'summon_demon' || act === 'combat') {
      soundEngine.playBgm('battle', 750);
    } else if (
      act === 'tavern_event' ||
      act === 'victory_flash' ||
      act === 'victory_comic' ||
      act === 'defeat'
    ) {
      soundEngine.playBgm('rift', 950);
    } else {
      // 'title' | 'dialogue' | 'pre_brewing' | 'card_draft'
      soundEngine.playBgm('tavern', 900);
    }
  }, [act]);

  // Combat core state
  const [turn, setTurn] = useState(1);
  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [playerShield, setPlayerShield] = useState(0);
  const [energy, setEnergy] = useState(BASE_ENERGY);
  const [reflectTurns, setReflectTurns] = useState(0); // 2-turn 75% Ice Reflect from card_04
  const [frostThorns, setFrostThorns] = useState(0); // 【寒霜荆棘】层数（来自冰火淬甲/风雷冰壁，受击额外反伤）
  const [soulFireStacks, setSoulFireStacks] = useState(0); // 【魂火】通用增益，上限 5 层（每层全攻/盾 +2）
  const [cupBonusFlatDamage, setCupBonusFlatDamage] = useState(0); // +12 base dmg from card_10
  const [permanentMult, setPermanentMult] = useState(1.0);
  const [glassMultBonus, setGlassMultBonus] = useState(0);
  const [cardsPlayedThisTurn, setCardsPlayedThisTurn] = useState(0);
  const [zeroCostPlayedThisTurn, setZeroCostPlayedThisTurn] = useState(0); // 【酒精度过载】 tracker
  const [overloadImmuneThisTurn, setOverloadImmuneThisTurn] = useState(false); // From card_15 【超载雷浆】
  const [stormOverloadUsedThisTurn, setStormOverloadUsedThisTurn] = useState(false);
  const [chaosDiscountUsedThisTurn, setChaosDiscountUsedThisTurn] = useState(false);
  const [omniscienceStacks, setOmniscienceStacks] = useState(0); // 【全知】 from card_21
  const [crispBoostActive, setCrispBoostActive] = useState(false); // 【清冽增幅】 from card_23
  const [hoveredHandCard, setHoveredHandCard] = useState<CardInstance | null>(null);
  const [overflowTriggeredThisTurn, setOverflowTriggeredThisTurn] = useState(false);
  const [totalCupCardsThisTurn, setTotalCupCardsThisTurn] = useState(0);
  const [nextTurnBonusDraw, setNextTurnBonusDraw] = useState(0);

  // 1v1 【神智条 (Sanity Gauge)】 Core Tactical State
  const [crossedSanityTicks, setCrossedSanityTicks] = useState<number[]>([]);
  const [enemyInterruptedThisTurn, setEnemyInterruptedThisTurn] = useState(false);
  const [enemyVulnerableThisTurn, setEnemyVulnerableThisTurn] = useState(false);
  const [thunderHitsThisTurn, setThunderHitsThisTurn] = useState(0);
  const [enemyParalyzedNextTurn, setEnemyParalyzedNextTurn] = useState(false);
  const [iceDmgThisTurn, setIceDmgThisTurn] = useState(0);
  const [enemyChilledNoCurseThisTurn, setEnemyChilledNoCurseThisTurn] = useState(false);
  const [emberScorchStacks, setEmberScorchStacks] = useState(0);
  const [opsPlayedThisTurn, setOpsPlayedThisTurn] = useState(0);

  // Boss state
  const [bossHp, setBossHp] = useState(THOR_BOSS_CONFIG.maxHp);
  const [bossShield, setBossShield] = useState(THOR_BOSS_CONFIG.initialShield);
  const [bossHitFlash, setBossHitFlash] = useState(false);
  const [bossAttacking, setBossAttacking] = useState(false);
  const [bossRageActive, setBossRageActive] = useState(false);
  const [bossFrozen, setBossFrozen] = useState(false);
  const [bossFrostImmune, setBossFrostImmune] = useState(false); // 1-turn 【抗寒】 after unfreeze
  const [isDemonPhase, setIsDemonPhase] = useState(false);
  const [whiteFlash, setWhiteFlash] = useState(false);
  const thorControllerRef = useRef<ThorMotionController>(new ThorMotionController());
  const eventBusRef = useRef<CombatEventBus>(new CombatEventBus());
  const corkscrewUsedRef = useRef(false);

  // Sync unified CombatEventBus listeners whenever Recipe, Relics, Bonuses, or Boss Act changes
  useEffect(() => {
    eventBusRef.current.setListeners(
      buildRunCatalysts(ritualRecipe, relics, eventBonuses, expeditionAct === 7)
    );
  }, [ritualRecipe, relics, eventBonuses, expeditionAct]);

  // Deck / Hand / Glass / Discard / Burned
  const [drawPile, setDrawPile] = useState<CardInstance[]>([]);
  const [hand, setHand] = useState<CardInstance[]>([]);
  const [discardPile, setDiscardPile] = useState<CardInstance[]>([]);
  const [burnedCount, setBurnedCount] = useState(0);
  const [glass, setGlass] = useState<GlassSlot[]>([]);

  const buildHookState = useCallback(
    (overrides?: Partial<CombatHookState>): CombatHookState => ({
      turn,
      playerHp,
      maxPlayerHp,
      playerShield,
      energy,
      soulFire: soulFireStacks,
      cupPotency: Number((permanentMult + glassMultBonus).toFixed(2)),
      glassCount: glass.length,
      cardsPlayedThisTurn,
      zeroCostPlayedThisTurn,
      burnedCountTotal: burnedCount,
      corkscrewUsedThisTurn: corkscrewUsedRef.current,
      stormOverloadUsedThisTurn,
      permafrostUsedThisTurn: false,
      enemies: activeEnemies,
      effects: createEmptyHookEffects(),
      ...overrides,
    }),
    [
      activeEnemies,
      burnedCount,
      cardsPlayedThisTurn,
      energy,
      glass.length,
      glassMultBonus,
      maxPlayerHp,
      permanentMult,
      playerHp,
      playerShield,
      soulFireStacks,
      stormOverloadUsedThisTurn,
      turn,
      zeroCostPlayedThisTurn,
    ]
  );

  // Waste barrel & interactive hand-card selection state
  const [filterCountThisTurn, setFilterCountThisTurn] = useState(0); // 0 -> 1 (free), 1 -> 2 (-3 HP)
  const [pendingHandAction, setPendingHandAction] = useState<PendingHandAction>(null);

  // Animation & anti-double-click locks
  const [isResolving, setIsResolving] = useState(false);
  const isResolvingRef = useRef(false);
  const [servePhase, setServePhase] = useState<'idle' | 'shake' | 'launch'>('idle');
  const [mixFx, setMixFx] = useState<{ kind: GlassMixFxKind; color: string; seq: number }>({
    kind: null,
    color: '#00f0ff',
    seq: 0,
  });
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [screenShake, setScreenShake] = useState(false);
  const [combatLog, setCombatLogRaw] = useState<string>('点击或拖拽手牌入杯，开启归墟调酒战！');
  const [combatHistory, setCombatHistory] = useState<BattleLogEntry[]>([]);
  const turnRef = useRef(1);
  turnRef.current = turn;

  const setCombatLog = useCallback((msg: string) => {
    setCombatLogRaw(msg);
    if (!msg.trim()) return;
    const isEnemy =
      /敌方|索尔|心魔|狂战士|摆渡|矮人|猎犬|瓦尔基里|祭司|缝尸|火灵|雷电连砸|重锤|蓄力聚雷|暴风酗酒/.test(
        msg
      ) && !/击溃|准星|你|打出|递酒|反震/.test(msg.slice(0, 8));
    const isSystem =
      /第 \d+ 幕|回合|准星|击溃|赌桌|废液桶|共鸣/.test(msg.slice(0, 10));
    const actor: BattleLogEntry['actor'] = isEnemy
      ? 'enemy'
      : isSystem
      ? 'system'
      : 'player';
    setCombatHistory((prev) => [
      ...prev.slice(-39),
      { id: `log_${fxCounter++}`, turn: turnRef.current, actor, text: msg },
    ]);
  }, []);

  // FX overlays & Timed Video Director
  const [popups, setPopups] = useState<CombatPopup[]>([]);
  const [bursts, setBursts] = useState<ComicBurst[]>([]);
  const [attackVfx, setAttackVfx] = useState<AttackVfx[]>([]);
  const [activeVideo, setActiveVideo] = useState<ActiveVideoPlay | null>(null);
  const videoResolveRef = useRef<(() => void) | null>(null);
  const thorIntroPlayedRef = useRef(false);

  const speedRef = useRef<1 | 2>(1);
  speedRef.current = speed;

  const wait = useCallback((ms: number) => {
    const scaled = Math.round(ms / speedRef.current);
    return new Promise<void>((resolve) => setTimeout(resolve, scaled));
  }, []);

  const triggerShake = useCallback(() => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 240);
  }, []);

  const triggerBossHitFlash = useCallback(() => {
    setBossHitFlash(true);
    setTimeout(() => setBossHitFlash(false), 120);
  }, []);

  const spawnPopup = useCallback(
    (target: CombatPopup['target'], text: string, color: string, subtext?: string) => {
      const id = `pop_${fxCounter++}`;
      setPopups((prev) => [...prev, { id, target, text, color, subtext }]);
      setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1550);
    },
    []
  );

  const spawnBurst = useCallback((word: string, color: string, x?: number, y?: number) => {
    const id = `burst_${fxCounter++}`;
    const bx = x ?? 22 + Math.random() * 56;
    const by = y ?? 15 + Math.random() * 24;
    const rotate = -12 + Math.random() * 24;
    setBursts((prev) => [...prev, { id, word, color, x: bx, y: by, rotate }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1100);
  }, []);

  const spawnAttackVfx = useCallback((kind: AttackVfxKind, color = '#ffb703') => {
    const id = `vfx_${fxCounter++}`;
    setAttackVfx((prev) => [...prev, { id, kind, color }]);
    setTimeout(() => {
      setAttackVfx((prev) => prev.filter((v) => v.id !== id));
    }, 920);
  }, []);

  const triggerMixFx = useCallback((kind: GlassMixFxKind, color: string) => {
    setMixFx((prev) => ({ kind, color, seq: prev.seq + 1 }));
  }, []);

  const playVideoIfAvailable = useCallback(
    async (
      key: VideoAssetKey,
      options?: { playbackRate?: number; cuePoints?: Array<{ atSec: number; callback: () => void }> }
    ): Promise<boolean> => {
      const spec = ASSETS_MANIFEST.videos[key];
      const exists = await probeAssetExists(spec);
      if (!exists) return false;
      await new Promise<void>((resolve) => {
        videoResolveRef.current = resolve;
        setActiveVideo({
          spec,
          playbackRate: options?.playbackRate ?? 1.0,
          cuePoints: options?.cuePoints,
        });
      });
      return true;
    },
    []
  );

  const handleVideoComplete = useCallback(() => {
    setActiveVideo(null);
    if (videoResolveRef.current) {
      const done = videoResolveRef.current;
      videoResolveRef.current = null;
      done();
    }
  }, []);

  // Reset Thor intro flag when returning to title screen
  useEffect(() => {
    if (act === 'title') {
      thorIntroPlayedRef.current = false;
    }
  }, [act]);

  /** Pure helper to draw N cards from drawPile, auto-triggering curse_02 (雷毒反噬) on draw */
  const drawCardsFromPiles = (
    count: number,
    currentHand: CardInstance[],
    currentDraw: CardInstance[],
    currentDiscard: CardInstance[]
  ) => {
    const nextHand = [...currentHand];
    let nextDraw = [...currentDraw];
    let nextDiscard = [...currentDiscard];
    let toxinTriggers = 0;

    for (let i = 0; i < count; i++) {
      if (nextHand.length >= HAND_LIMIT) break;
      if (nextDraw.length === 0) {
        if (nextDiscard.length === 0) break;
        nextDraw = shuffleArray(nextDiscard);
        nextDiscard = [];
      }
      const drawn = nextDraw.shift();
      if (!drawn) break;
      if (drawn.templateId === 'curse_02') {
        // 【雷毒反噬】: instantly triggers -3 piercing HP and exhausts on draw!
        toxinTriggers += 1;
      } else {
        nextHand.push(drawn);
      }
    }

    return { nextHand, nextDraw, nextDiscard, toxinTriggers };
  };

  /** Effective cost calculator: honors costOverride (card_22 copy), Dregs 0-cost, card_18 full cup, Chaos Blend -1 */
  const getEffectiveCost = useCallback(
    (baseCost: number, templateId?: CardTemplateId, card?: CardInstance) => {
      if (card?.costOverride !== undefined) return card.costOverride;
      if (templateId === 'card_spark') return 0;
      if (templateId === 'card_18' && (glass.length >= 3 || overflowTriggeredThisTurn)) return 0;
      if (templateId === 'card_dregs' && ritualMods.dregsCostZero) return 0;
      if (templateId === 'card_14' && ritualMods.freeMjolnirInDeck && turn === 1) return 0;

      let cost = baseCost;
      if (
        cost === 0 &&
        !overloadImmuneThisTurn &&
        zeroCostPlayedThisTurn >= ritualMods.overloadThreshold
      ) {
        cost = 1;
      }

      // 【混沌特调】Synergy: 1st cross-element card each turn costs -1!
      if (
        cost > 0 &&
        templateId &&
        ritualMods.synergyId === 'chaos_blend' &&
        !chaosDiscountUsedThisTurn
      ) {
        const tmpl = CARD_TEMPLATES[templateId];
        const mainTheme =
          ritualRecipe.spark === 'frost_ember'
            ? 'ice'
            : ritualRecipe.spark === 'karma_flame'
            ? 'flame'
            : 'thunder';
        if (tmpl && tmpl.theme !== mainTheme && tmpl.theme !== 'curse') {
          cost = Math.max(0, cost - 1);
        }
      }

      return cost;
    },
    [
      chaosDiscountUsedThisTurn,
      glass.length,
      overloadImmuneThisTurn,
      ritualMods.dregsCostZero,
      ritualMods.freeMjolnirInDeck,
      ritualMods.overloadThreshold,
      ritualMods.synergyId,
      ritualRecipe.spark,
      turn,
      zeroCostPlayedThisTurn,
    ]
  );

  /** Push open the tavern door -> PHASE_INTRO_DIALOGUE */
  const handleEnterTavern = useCallback(() => {
    thorControllerRef.current.reset();
    setSummonDemonVisible(false);
    setRunStage(1);
    setExpeditionAct(1);
    setActiveEnemies([]);
    setTargetEnemyUid(null);
    setDefeatedEnemyIds([]);
    setSeenEventIds([]);
    setEventBonuses(DEFAULT_EVENT_BONUSES);
    setExtraElitePendingReward(false);
    setNextTurnEnergyDrain(0);
    setGlassSlot1FrozenThisTurn(false);
    setRelics([]);
    setAct('dialogue');
  }, []);

  /** Launch Wave 1/2/3 (Expedition Act 1/3/5) or Finale Thor Boss (Act 7) with persistent Deck, Relics & Event Bonuses */
  const beginCombatStage = useCallback(
    (
      targetExpeditionAct: 1 | 3 | 5 | 7,
      recipe: RitualRecipe,
      deckTemplates: CardTemplateId[],
      carryHp: number | null,
      activeRelics: RelicId[],
      bonuses: RunEventBonuses,
      defeatedIds: EnemyId[],
      forceExtraElite = false
    ) => {
      const mods = computeRitualModifiers(recipe);
      const sparkSpec = getSparkSpec(recipe.spark);
      const isBoss = targetExpeditionAct === 7;
      const waveNum: 1 | 2 | 3 = targetExpeditionAct === 1 ? 1 : targetExpeditionAct === 3 ? 2 : 3;

      const fullDeck = shuffleArray(deckTemplates.map((id) => createCardInstance(id)));
      if (mods.freeMjolnirInDeck) {
        fullDeck.unshift(createCardInstance('card_14'));
      }

      const passiveDrawBonus =
        (mods.synergyId === 'chaos_blend' ? 1 : 0) +
        (activeRelics.includes('odin_monocle') ? 1 : 0);
      const initialDrawCount = Math.min(
        HAND_LIMIT,
        BASE_DRAW + mods.turn1BonusDraw + passiveDrawBonus
      );
      const initialHand = fullDeck.slice(0, initialDrawCount);
      const remainingDraw = fullDeck.slice(initialDrawCount);
      if (mods.extraStarterCard07 && initialHand.length < HAND_LIMIT) {
        initialHand.push(createCardInstance('card_07'));
      }

      isResolvingRef.current = false;
      setIsResolving(false);
      setServePhase('idle');
      setMixFx({ kind: null, color: '#00f0ff', seq: 0 });
      setActiveSlotIndex(null);

      const effectiveMaxHp = mods.maxPlayerHp + bonuses.extraMaxHp;
      setExpeditionAct(targetExpeditionAct);
      setRunStage(isBoss ? 3 : 1);
      setRitualRecipe(recipe);
      setTurn(1);
      setPlayerHp(carryHp !== null ? Math.min(effectiveMaxHp, carryHp) : effectiveMaxHp);
      setPlayerShield(Math.max(0, mods.startPlayerShield + bonuses.extraStartShield));
      setEnergy(mods.turn1MaxEnergy + bonuses.extraMaxEnergy);
      setNextTurnEnergyDrain(0);
      setGlassSlot1FrozenThisTurn(false);
      setReflectTurns(0);
      setFrostThorns(0);
      setSoulFireStacks(mods.startSoulFire);
      setCupBonusFlatDamage(0);
      setPermanentMult(1.0);
      setGlassMultBonus(0);
      setCardsPlayedThisTurn(0);
      setZeroCostPlayedThisTurn(0);
      setOverloadImmuneThisTurn(false);
      setStormOverloadUsedThisTurn(false);
      setChaosDiscountUsedThisTurn(false);
      setOmniscienceStacks(0);
      setCrispBoostActive(false);
      setOverflowTriggeredThisTurn(false);
      setTotalCupCardsThisTurn(0);
      setNextTurnBonusDraw(0);
      setCrossedSanityTicks([]);
      setEnemyInterruptedThisTurn(false);
      setEnemyVulnerableThisTurn(false);
      setThunderHitsThisTurn(0);
      setEnemyParalyzedNextTurn(false);
      setIceDmgThisTurn(0);
      setEnemyChilledNoCurseThisTurn(false);
      setEmberScorchStacks(0);
      setOpsPlayedThisTurn(0);

      setBossHitFlash(false);
      setBossAttacking(false);
      setBossRageActive(false);
      setBossFrozen(false);
      setBossFrostImmune(false);
      setIsDemonPhase(false);
      thorControllerRef.current.reset();

      setDrawPile(remainingDraw);
      setHand(initialHand);
      setDiscardPile([]);
      setBurnedCount(0);
      setGlass([]);
      setFilterCountThisTurn(0);
      setPendingHandAction(null);
      setCombatHistory([]);

      if (!isBoss) {
        const rolled = rollWaveEnemies(waveNum, defeatedIds, forceExtraElite);
        setActiveEnemies(rolled);
        setTargetEnemyUid(rolled[0].uid);
        setBossHp(rolled[0].hp);
        setBossShield(rolled[0].shield);
        setSummonDemonVisible(true);
        setCombatLog(
          `${forceExtraElite ? '🎲 赌桌额外精英战！' : `第 ${targetExpeditionAct} 幕 · 波次 ${waveNum}！`}火种【${sparkSpec.name}】点燃，1v1 迎战【${rolled[0].name}】！`
        );
        setAct('combat');
      } else {
        setActiveEnemies([]);
        setTargetEnemyUid(null);
        setBossHp(THOR_BOSS_CONFIG.maxHp);
        setBossShield(mods.bossInitialShield);
        setSummonDemonVisible(false);
        setCombatLog(
          `第 7 幕 · 归墟风眼终局！火种【${sparkSpec.name}】点燃，【${THOR_BOSS_CONFIG.name}】降临！`
        );
        setAct('summon_demon');
      }
    },
    []
  );

  /** Roll a non-repeating Random Tavern Event from the 8-event pool */
  const openNextTavernEvent = useCallback(
    (nextEventAct: 2 | 4 | 6, currentSeen: TavernEventId[]) => {
      const remaining = ALL_TAVERN_EVENT_IDS.filter((id) => !currentSeen.includes(id));
      const pool = remaining.length > 0 ? remaining : ALL_TAVERN_EVENT_IDS;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setSeenEventIds((prev) => [...prev, picked]);
      setActiveEventId(picked);
      setExpeditionAct(nextEventAct);
      setRunStage(2);
      setAct('tavern_event');
    },
    []
  );

  /** Confirm Pre-Brewing Ritual -> starts Wave 1 (Act 1)! */
  const handleConfirmRitual = useCallback(
    (recipe: RitualRecipe) => {
      const initialDeck: CardTemplateId[] =
        recipe.spark === 'tribulation_thunder' ? [...THUNDER_DECK_LIST] : [...STARTER_DECK_LIST];
      setRunDeckTemplates(initialDeck);
      setRelics([]);
      setDefeatedEnemyIds([]);
      setSeenEventIds([]);
      setEventBonuses(DEFAULT_EVENT_BONUSES);
      setExtraElitePendingReward(false);
      beginCombatStage(1, recipe, initialDeck, null, [], DEFAULT_EVENT_BONUSES, []);
    },
    [beginCombatStage]
  );

  /** Post-Wave Card Draft handlers -> advance to next Event Act (2 / 4 / 6) */
  const advanceAfterDraft = useCallback(
    (nextDeck: CardTemplateId[], nextHp: number) => {
      if (extraElitePendingReward) {
        // Finished extra gamble elite battle -> proceed to next combat wave
        setExtraElitePendingReward(false);
        const nextWaveAct: 3 | 5 | 7 = expeditionAct <= 2 ? 3 : expeditionAct <= 4 ? 5 : 7;
        if (nextWaveAct === 7) {
          thorControllerRef.current.reset();
          setSummonDemonVisible(false);
          setExpeditionAct(7);
          setRunStage(3);
          setAct('dialogue');
        } else {
          beginCombatStage(nextWaveAct, ritualRecipe, nextDeck, nextHp, relics, eventBonuses, defeatedEnemyIds);
        }
        return;
      }
      const nextEventAct: 2 | 4 | 6 = expeditionAct === 1 ? 2 : expeditionAct === 3 ? 4 : 6;
      openNextTavernEvent(nextEventAct, seenEventIds);
    },
    [
      beginCombatStage,
      defeatedEnemyIds,
      eventBonuses,
      expeditionAct,
      extraElitePendingReward,
      openNextTavernEvent,
      relics,
      ritualRecipe,
      seenEventIds,
    ]
  );

  const handlePickDraftCard = useCallback(
    (templateId: CardTemplateId) => {
      const nextDeck = [...runDeckTemplates, templateId];
      setRunDeckTemplates(nextDeck);
      advanceAfterDraft(nextDeck, playerHp);
    },
    [advanceAfterDraft, playerHp, runDeckTemplates]
  );

  const handleSkipDraftHeal = useCallback(() => {
    const nextHp = Math.min(maxPlayerHp, playerHp + 8);
    setPlayerHp(nextHp);
    advanceAfterDraft(runDeckTemplates, nextHp);
  }, [advanceAfterDraft, maxPlayerHp, playerHp, runDeckTemplates]);

  /** Resolve any of the 8 Unique Tavern Events -> Advance to Wave 2 (Act 3), Wave 3 (Act 5), or Thor Finale (Act 7)! */
  const handleResolveTavernEvent = useCallback(
    (outcome: TavernEventOutcome, summary: string) => {
      let nextHp = playerHp;
      let nextDeck = [...runDeckTemplates];
      let nextRelics = [...relics];
      let nextRecipe = ritualRecipe;
      let nextBonuses = { ...eventBonuses };
      let triggerExtraElite = false;

      switch (outcome.type) {
        case 'gain_relic_plus_curse':
          nextRelics = Array.from(new Set([...nextRelics, outcome.relicId]));
          nextDeck = [...nextDeck, outcome.curseId];
          break;
        case 'heal_and_remove_card':
          nextHp = Math.min(maxPlayerHp, nextHp + outcome.heal);
          if (outcome.removeIndex !== null) {
            nextDeck = nextDeck.filter((_, idx) => idx !== outcome.removeIndex);
          }
          break;
        case 'lose_hp_pick_rare':
          nextHp = Math.max(1, nextHp - outcome.hpLoss);
          nextDeck = [...nextDeck, outcome.cardId];
          break;
        case 'sacrifice_ingredient_max_hp':
          nextBonuses = { ...nextBonuses, extraMaxHp: nextBonuses.extraMaxHp + outcome.maxHpGain };
          nextHp = nextHp + outcome.maxHpGain;
          break;
        case 'gamble_energy_or_curses':
          if (outcome.won) {
            nextBonuses = { ...nextBonuses, extraMaxEnergy: nextBonuses.extraMaxEnergy + 1 };
          } else {
            nextDeck = [...nextDeck, 'curse_03', 'curse_03'];
          }
          break;
        case 'extra_elite_battle':
          triggerExtraElite = true;
          break;
        case 'empower_spark':
          nextBonuses = { ...nextBonuses, sparkEmpowered: true };
          break;
        case 'add_cards':
          nextDeck = [...nextDeck, ...outcome.cards];
          break;
        case 'toll_shield_pick_card':
          nextBonuses = {
            ...nextBonuses,
            extraStartShield: nextBonuses.extraStartShield - outcome.shieldPenalty,
          };
          nextDeck = [...nextDeck, outcome.cardId];
          break;
        case 'mutate_two_basics': {
          const rarePool: CardTemplateId[] = ['card_05', 'card_11', 'card_14', 'card_17', 'card_19', 'card_21'];
          let mutated = 0;
          nextDeck = nextDeck.map((cid) => {
            if (mutated < 2 && (cid === 'card_01' || cid === 'card_06' || cid === 'card_08' || cid === 'card_12')) {
              mutated++;
              return rarePool[Math.floor(Math.random() * rarePool.length)];
            }
            return cid;
          });
          break;
        }
        case 'anvil_boost_attacks':
          nextBonuses = { ...nextBonuses, extraAttackDmg: nextBonuses.extraAttackDmg + outcome.bonusDmg };
          break;
        case 'anvil_overflow_aoe':
          nextBonuses = { ...nextBonuses, overflowAoeDmg: nextBonuses.overflowAoeDmg + outcome.aoeDmg };
          break;
        case 'cask_corrupt_power':
          nextBonuses = { ...nextBonuses, extraAttackDmg: nextBonuses.extraAttackDmg + outcome.bonusDmg };
          nextDeck = [...nextDeck, outcome.curseId];
          break;
        case 'cask_safe_shield':
          nextBonuses = { ...nextBonuses, extraStartShield: nextBonuses.extraStartShield + outcome.bonusShield };
          break;
        case 'refill_ingredient':
          nextRecipe = {
            ...nextRecipe,
            ingredients: Array.from(new Set([...nextRecipe.ingredients, outcome.ingredientId])),
          };
          break;
      }

      setPlayerHp(nextHp);
      setRunDeckTemplates(nextDeck);
      setRelics(nextRelics);
      setRitualRecipe(nextRecipe);
      setEventBonuses(nextBonuses);
      setCombatLog(summary);

      if (triggerExtraElite) {
        setExtraElitePendingReward(true);
        const eliteWaveAct: 1 | 3 | 5 = expeditionAct <= 2 ? 3 : 5;
        beginCombatStage(eliteWaveAct, nextRecipe, nextDeck, nextHp, nextRelics, nextBonuses, defeatedEnemyIds, true);
        return;
      }

      if (expeditionAct === 2) {
        beginCombatStage(3, nextRecipe, nextDeck, nextHp, nextRelics, nextBonuses, defeatedEnemyIds);
      } else if (expeditionAct === 4) {
        beginCombatStage(5, nextRecipe, nextDeck, nextHp, nextRelics, nextBonuses, defeatedEnemyIds);
      } else {
        // After Event 3 (Act 6) -> Thor enters for Act 7 Finale Dialogue!
        thorControllerRef.current.reset();
        setSummonDemonVisible(false);
        setExpeditionAct(7);
        setRunStage(3);
        setAct('dialogue');
      }
    },
    [
      beginCombatStage,
      defeatedEnemyIds,
      eventBonuses,
      expeditionAct,
      maxPlayerHp,
      playerHp,
      relics,
      ritualRecipe,
      runDeckTemplates,
    ]
  );

  const handleSummonThorDrink = useCallback(() => {
    thorControllerRef.current.triggerDrink(ritualRecipe.spark !== 'frost_ember');
  }, [ritualRecipe.spark]);

  const handleSummonDemonManifest = useCallback(() => {
    setSummonDemonVisible(true);
    triggerShake();
    thorControllerRef.current.triggerChargeRoar();
  }, [triggerShake]);

  const handleSummonComplete = useCallback(() => {
    setAct('combat');
  }, []);

  /** Live preview of the Soul Glass */
  const glassPreview = useMemo(
    () =>
      calculateGlassPreview(
        glass,
        permanentMult,
        glassMultBonus,
        ritualRecipe.spark,
        cardsPlayedThisTurn,
        soulFireStacks,
        cupBonusFlatDamage + eventBonuses.extraAttackDmg,
        bossFrostImmune,
        ritualMods,
        playerShield
      ),
    [
      glass,
      permanentMult,
      glassMultBonus,
      ritualRecipe.spark,
      cardsPlayedThisTurn,
      soulFireStacks,
      cupBonusFlatDamage,
      eventBonuses.extraAttackDmg,
      bossFrostImmune,
      ritualMods,
      playerShield,
    ]
  );

  const hasStyxNectar = ritualRecipe.ingredients.includes('styx_nectar');
  const currentIntent = useMemo(() => {
    if (expeditionAct === 7) {
      return getEnemyIntentForTurn(3, turn, hasStyxNectar);
    }
    if (targetedMob) {
      return getIntentForEnemyEntity(targetedMob, turn);
    }
    return getEnemyIntentForTurn(1, turn, hasStyxNectar);
  }, [expeditionAct, targetedMob, turn, hasStyxNectar]);

  // 1v1 Sanity Gauge Computed Properties & Reactive AI Detection
  const currentSanityTicks = useMemo(() => {
    if (expeditionAct === 7) return [0.66, 0.33];
    if (targetedMob && targetedMob.enemyId !== 'thor_boss') {
      return ENEMY_SPECS[targetedMob.enemyId]?.sanityTicks ?? [0.5];
    }
    return [0.5];
  }, [expeditionAct, targetedMob]);

  const currentReactiveTrait = useMemo(() => {
    if (expeditionAct === 7) return 'thunder_counter' as const;
    if (targetedMob && targetedMob.enemyId !== 'thor_boss') {
      return ENEMY_SPECS[targetedMob.enemyId]?.reactiveTrait ?? null;
    }
    return null;
  }, [expeditionAct, targetedMob]);

  const isSanityFrenzy =
    act === 'combat' && bossHp > 0 && bossHp / Math.max(1, activeEnemyConfig.maxHp) <= 0.2;

  const isCupSnatcherTriggered =
    act === 'combat' &&
    !enemyInterruptedThisTurn &&
    !bossFrozen &&
    currentReactiveTrait === 'cup_snatcher' &&
    glass.length === 2 &&
    (currentIntent.type === 'shield_charge' ||
      Boolean(currentIntent.stealShieldMax) ||
      Boolean(currentIntent.energyDrainNextTurn));

  const isBloodlustTriggered =
    act === 'combat' &&
    !enemyInterruptedThisTurn &&
    !bossFrozen &&
    currentReactiveTrait === 'bloodlust' &&
    playerShield === 0 &&
    (currentIntent.type === 'multi_attack' || currentIntent.type === 'heavy_attack');

  const reactiveAlert = useMemo(() => {
    if (isCupSnatcherTriggered) {
      return {
        kind: 'cup_snatcher' as const,
        label: '贪杯抢饮',
        detail: '【贪杯抢饮】检测到你的酒杯处于 2/3 未满溢状态！回合结束若仍留残酒，怪物将夺杯偷喝、清空倍率并回复 +15 神智！',
      };
    }
    if (isBloodlustTriggered) {
      return {
        kind: 'bloodlust' as const,
        label: '嗜血暴击',
        detail: '【嗜血嗅觉】检测到你当前护盾为 0！攻击当场暴怒升级为 1.6 倍暴击，叠起任意护盾即可压制！',
      };
    }
    return null;
  }, [isBloodlustTriggered, isCupSnatcherTriggered]);

  // Automatic Sanity Break (灌醒打断) when Sanity crosses an unbroken threshold tick!
  useEffect(() => {
    if (act !== 'combat' || bossHp <= 0) return;
    const ratio = bossHp / Math.max(1, activeEnemyConfig.maxHp);
    const newlyCrossed = currentSanityTicks.filter(
      (tick) => !crossedSanityTicks.includes(tick) && ratio <= tick
    );
    if (newlyCrossed.length > 0) {
      setCrossedSanityTicks((prev) => Array.from(new Set([...prev, ...newlyCrossed])));
      setEnemyInterruptedThisTurn(true);
      setEnemyVulnerableThisTurn(true);
      soundEngine.playShieldBreak();
      burstShieldShatter();
      triggerShake();
      spawnBurst('SHATTER!!', '#fbbf24', 50, 22);
      spawnPopup('boss', '理智震荡 · 打断!', '#fbbf24', '本回合行动取消 · 易伤+20%');
      setCombatLog(
        `💥 击穿 ${Math.round(newlyCrossed[0] * 100)}% 神智刻度！触发【灌醒打断】：取消【${activeEnemyConfig.name}】本回合行动，本回合易伤 +20%！`
      );
    }
  }, [
    act,
    activeEnemyConfig.maxHp,
    activeEnemyConfig.name,
    bossHp,
    crossedSanityTicks,
    currentSanityTicks,
    spawnBurst,
    spawnPopup,
    triggerShake,
  ]);

  // Total incoming enemy damage this turn (Pure 1v1, honoring Interrupted, Frozen, Frenzy +25%, Bloodlust x1.6, Paralyzed -1 hit!)
  const incomingEnemyDamage = useMemo(() => {
    if (act !== 'combat' || enemyInterruptedThisTurn || bossFrozen || isCupSnatcherTriggered) return 0;
    if (currentIntent.type === 'shield_charge') return 0;
    if (currentIntent.stealShieldMax && playerShield > 0) return 0;
    const rageMult = expeditionAct === 7 && bossRageActive ? THOR_BOSS_CONFIG.rageDamageMult : 1;
    const frenzyMult = isSanityFrenzy ? 1.25 : 1;
    const bloodMult = isBloodlustTriggered ? 1.6 : 1;
    const perHit = Math.round((currentIntent.damagePerHit ?? 0) * rageMult * frenzyMult * bloodMult);
    const hits =
      currentIntent.type === 'multi_attack' && currentIntent.hits
        ? Math.max(1, currentIntent.hits - (enemyParalyzedNextTurn ? 1 : 0))
        : currentIntent.hits ?? 1;
    return perHit * hits;
  }, [
    act,
    bossFrozen,
    bossRageActive,
    currentIntent,
    enemyInterruptedThisTurn,
    enemyParalyzedNextTurn,
    expeditionAct,
    isBloodlustTriggered,
    isCupSnatcherTriggered,
    isSanityFrenzy,
    playerShield,
  ]);

  // Real-time hover card forecast (exact damage/shield delta & lethal check!)
  const hoverForecast = useMemo(() => {
    if (!hoveredHandCard || act !== 'combat' || isResolving) return null;
    const tmpl = CARD_TEMPLATES[hoveredHandCard.templateId];
    if (tmpl.unplayable) return null;
    return forecastHoveredCard(
      hoveredHandCard.templateId,
      glass,
      glassPreview,
      permanentMult,
      glassMultBonus,
      ritualRecipe.spark,
      cardsPlayedThisTurn,
      soulFireStacks,
      cupBonusFlatDamage + eventBonuses.extraAttackDmg,
      bossFrostImmune,
      ritualMods,
      playerShield,
      crispBoostActive,
      totalCupCardsThisTurn
    );
  }, [
    act,
    bossFrostImmune,
    cardsPlayedThisTurn,
    crispBoostActive,
    cupBonusFlatDamage,
    eventBonuses.extraAttackDmg,
    glass,
    glassMultBonus,
    glassPreview,
    hoveredHandCard,
    isResolving,
    permanentMult,
    playerShield,
    ritualMods,
    ritualRecipe.spark,
    soulFireStacks,
    totalCupCardsThisTurn,
  ]);

  // Active Buffs & Multipliers breakdown chips displayed right above Soul Glass
  const activeBuffChips = useMemo(() => {
    const chips: string[] = [];
    if (soulFireStacks > 0) chips.push(`🔥 魂火×${soulFireStacks} (攻盾+${soulFireStacks * 2})`);
    if (frostThorns > 0) chips.push(`❄ 荆棘×${frostThorns} (反伤+${frostThorns * 2})`);
    if (permanentMult > 1.0) chips.push(`⚡ 永久倍率×${permanentMult.toFixed(1)}`);
    if (crispBoostActive) chips.push('✦ 清冽增幅(下牌+4)');
    if (omniscienceStacks > 0) chips.push(`👁 全知×${omniscienceStacks}(双发)`);
    if (eventBonuses.extraAttackDmg > 0) chips.push(`⚒ 攻击+${eventBonuses.extraAttackDmg}`);
    return chips;
  }, [
    crispBoostActive,
    eventBonuses.extraAttackDmg,
    frostThorns,
    omniscienceStacks,
    permanentMult,
    soulFireStacks,
  ]);
  const turnMaxEnergy = Math.max(
    1,
    (turn === 1 ? ritualMods.turn1MaxEnergy : BASE_ENERGY) +
      eventBonuses.extraMaxEnergy -
      nextTurnEnergyDrain
  );

  // Frost Ember base reflect = 50% (+15% if spark empowered); upgraded to 75% while reflectTurns > 0
  const effectiveReflectRate =
    (reflectTurns > 0 ? 0.75 : ritualMods.baseReflectRate) +
    (eventBonuses.sparkEmpowered && ritualRecipe.spark === 'frost_ember' ? 0.15 : 0);
  const alcoholOverloadActive =
    !overloadImmuneThisTurn && zeroCostPlayedThisTurn >= ritualMods.overloadThreshold;

  // Motion 2: watch_cup when Soul Glass reaches 66% or 100% OVERLOAD
  const watchCupActive = act === 'combat' && !isResolving && glass.length >= 2;
  useEffect(() => {
    thorControllerRef.current.setWatchCup(watchCupActive);
  }, [watchCupActive]);

  // Motion 6: permanent rage_transform when Finale Boss HP reaches <= 140 (Act 7 Thor only!)
  useEffect(() => {
    if (
      act === 'combat' &&
      expeditionAct === 7 &&
      bossHp > 0 &&
      bossHp <= THOR_BOSS_CONFIG.rageThresholdHp &&
      !bossRageActive
    ) {
      setBossRageActive(true);
      thorControllerRef.current.setRageMode(true);
      thorControllerRef.current.triggerChargeRoar();
      soundEngine.playBossHit(true);
      triggerShake();
      setWhiteFlash(true);
      window.setTimeout(() => setWhiteFlash(false), 160);
      spawnBurst('RAGE!!', '#b829ff', 50, 22);
      setCombatLog('⚡ 索尔血量跌至半血 (≤140)！狂暴二阶段觉醒：全攻击 +25%，每回合自动 +10 护盾！');
    }
  }, [act, bossHp, bossRageActive, expeditionAct, spawnBurst, triggerShake]);

  // Keep targeted mob entity synced with live bossHp / bossShield / freeze state
  useEffect(() => {
    if (expeditionAct === 7 || !targetEnemyUid) return;
    setActiveEnemies((prev) =>
      prev.map((e) =>
        e.uid === targetEnemyUid
          ? {
              ...e,
              hp: bossHp,
              shield: bossShield,
              frozen: bossFrozen,
              frostImmune: bossFrostImmune,
              hitFlash: bossHitFlash,
              isAttacking: bossAttacking,
            }
          : e
      )
    );
  }, [bossAttacking, bossFrostImmune, bossFrozen, bossHitFlash, bossHp, bossShield, expeditionAct, targetEnemyUid]);

  /** Victory sequence: Returns true ONLY if the entire wave/boss is defeated; returns false if a dual-enemy survivor remains! */
  const triggerVictorySequence = useCallback(async (fromServe = false): Promise<boolean> => {
    if (expeditionAct < 7) {
      const survivingOther = activeEnemies.find((e) => e.uid !== targetEnemyUid && e.hp > 0);
      if (survivingOther) {
        // Dual encounter: first enemy knocked out! Switch red crosshair onto the survivor and keep fighting!
        soundEngine.playShieldBreak();
        burstShieldShatter();
        spawnBurst('SHATTER!!', '#ef4444', 50, 24);
        setActiveEnemies((prev) =>
          prev.map((e) => (e.uid === targetEnemyUid ? { ...e, hp: 0, shield: 0 } : e))
        );
        setTargetEnemyUid(survivingOther.uid);
        setBossHp(survivingOther.hp);
        setBossShield(survivingOther.shield);
        setBossFrozen(survivingOther.frozen);
        setBossFrostImmune(survivingOther.frostImmune);
        setCombatLog(`💥 击溃一名敌方！准星自动锁定剩余目标：【${survivingOther.name}】！`);
        if (!fromServe) {
          isResolvingRef.current = false;
          setIsResolving(false);
        }
        return false;
      }

      // All enemies in this wave defeated!
      isResolvingRef.current = false;
      setIsResolving(false);
      setIsDemonPhase(false);
      setServePhase('idle');
      setMixFx({ kind: null, color: '#00f0ff', seq: 0 });
      setActiveSlotIndex(null);

      const waveIds = activeEnemies.map((e) => e.enemyId);
      setDefeatedEnemyIds((prev) => Array.from(new Set([...prev, ...waveIds])));

      if (extraElitePendingReward) {
        const bonusRelic: RelicId = rollRandomUnownedRelic(relics);
        setRelics((prev) => Array.from(new Set([...prev, bonusRelic])));
      }

      soundEngine.playServiceBell();
      burstShieldShatter();
      setAct('card_draft');
      return true;
    }

    isResolvingRef.current = false;
    setIsResolving(false);
    setIsDemonPhase(false);
    setServePhase('idle');
    setMixFx({ kind: null, color: '#00f0ff', seq: 0 });
    setActiveSlotIndex(null);

    soundEngine.playShatterVictory();
    burstVictoryExplosion();
    setAct('victory_flash');
    await wait(1650);
    setMeta((prev) => unlockThorVictoryRewards(prev));
    setAct('victory_comic');
    return true;
  }, [activeEnemies, expeditionAct, extraElitePendingReward, relics, spawnBurst, targetEnemyUid, wait]);

  /** Withdraw an accidentally placed ingredient card from the Soul Glass back to hand */
  const handleWithdrawSlot = useCallback(
    (slotUid: string) => {
      if (isResolvingRef.current || act !== 'combat' || pendingHandAction !== null) return;
      const slot = glass.find((s) => s.uid === slotUid);
      if (!slot || !slot.canWithdraw) return;

      soundEngine.playWithdraw();
      const remaining = recomputeGlassSlots(glass.filter((s) => s.uid !== slotUid));
      const restoredCard: CardInstance = {
        uid: slot.uid,
        templateId: slot.templateId,
      };

      setGlass(remaining);
      setHand((prev) => [...prev, restoredCard]);
      setEnergy((prev) => prev + slot.costPaid);
      triggerMixFx('withdraw', slot.liquidColor);
      spawnPopup(
        'player',
        `返还 ${slot.costPaid} 精力`,
        '#00f0ff',
        `撤回【${CARD_TEMPLATES[slot.templateId].name}】`
      );
      setCombatLog(
        `已撤回【${CARD_TEMPLATES[slot.templateId].name}】，返还 ${slot.costPaid} 点精力`
      );
    },
    [act, glass, pendingHandAction, spawnPopup, triggerMixFx]
  );

  /** Direct drag-and-drop onto the Slop Bucket: immediately filter 1 card without entering click-mode */
  const handleDirectDropFilterCard = useCallback(
    (cardUid: string) => {
      if (isResolvingRef.current || act !== 'combat' || pendingHandAction !== null) return;
      if (filterCountThisTurn >= 2) {
        spawnPopup('player', '本回合过滤次数已用尽', '#ff1e56');
        return;
      }
      const isPaidSecond = filterCountThisTurn === 1;
      if (isPaidSecond && playerHp <= 3) {
        spawnPopup('player', '结界 HP 不足 4，无法支付 3 HP 过滤', '#ff1e56');
        return;
      }
      const card = hand.find((c) => c.uid === cardUid);
      if (!card) return;
      const tmpl = CARD_TEMPLATES[card.templateId];

      const remainingHand = hand.filter((c) => c.uid !== cardUid);
      const isDregs = card.templateId === 'card_dregs';
      const nextDiscardStart = isDregs ? [...discardPile] : [...discardPile, card];
      if (isDregs) {
        setBurnedCount((b) => b + 1);
        soundEngine.playBurnCard();
      }
      const res = drawCardsFromPiles(1, remainingHand, drawPile, nextDiscardStart);
      setHand(res.nextHand);
      setDrawPile(res.nextDraw);
      setDiscardPile(res.nextDiscard);
      setFilterCountThisTurn((prev) => prev + 1);

      if (isPaidSecond) {
        const nextHp = Math.max(0, playerHp - 3);
        setPlayerHp(nextHp);
        spawnPopup('player', '-3 HP', '#ff1e56', '废液桶第2次过滤');
        if (nextHp <= 0) setAct('defeat');
      }
      setCombatLog(
        `废液桶${isDregs ? '销毁了【浊酒残渣】' : `过滤了【${tmpl.name}】`}并重抽 1 张牌${
          isPaidSecond ? '（消耗 3 HP）' : '（免费）'
        }！`
      );
    },
    [act, discardPile, drawPile, filterCountThisTurn, hand, pendingHandAction, playerHp, spawnPopup]
  );

  /** Play a card OR handle pending hand-selection action (filter / burn_one / put_on_deck_top) */
  const handlePlayCard = useCallback(
    (cardUid: string) => {
      if (isResolvingRef.current || act !== 'combat') return;

      const cardIndex = hand.findIndex((c) => c.uid === cardUid);
      if (cardIndex === -1) return;
      const card = hand[cardIndex];
      const tmpl = CARD_TEMPLATES[card.templateId];

      // ==================== INTERACTIVE HAND-PICK MODES ====================
      if (pendingHandAction === 'filter') {
        // Slop Bucket filter: 1st free, 2nd costs 3 HP; exhausts 浊酒残渣 or discards normal card, draws 1
        const isPaidSecond = filterCountThisTurn === 1;
        if (isPaidSecond && playerHp <= 3) {
          setPendingHandAction(null);
          return;
        }
        soundEngine.playActionCard();
        const remainingHand = hand.filter((c) => c.uid !== cardUid);
        const isDregs = card.templateId === 'card_dregs';
        const nextDiscardStart = isDregs ? [...discardPile] : [...discardPile, card];
        if (isDregs) {
          setBurnedCount((b) => b + 1);
          soundEngine.playBurnCard();
        }
        const res = drawCardsFromPiles(1, remainingHand, drawPile, nextDiscardStart);
        setHand(res.nextHand);
        setDrawPile(res.nextDraw);
        setDiscardPile(res.nextDiscard);
        setFilterCountThisTurn((prev) => prev + 1);
        setPendingHandAction(null);

        if (isPaidSecond) {
          const nextHp = Math.max(0, playerHp - 3);
          setPlayerHp(nextHp);
          spawnPopup('player', '-3 HP', '#ff1e56', '废液桶第2次过滤');
          if (nextHp <= 0) setAct('defeat');
        }
        setCombatLog(
          `废液桶${isDregs ? '销毁了【浊酒残渣】' : `过滤了【${tmpl.name}】`}并重抽 1 张牌${
            isPaidSecond ? '（消耗 3 HP）' : '（免费）'
          }！`
        );
        return;
      }

      if (pendingHandAction === 'burn_one') {
        // From card_07 烈酒焚纸滤渣: burn chosen hand card, gain +1 energy (+0.4 mult if Alchemy Flame)
        soundEngine.playBurnCard();
        const remainingHand = hand.filter((c) => c.uid !== cardUid);
        setHand(remainingHand);
        setBurnedCount((prev) => prev + 1);
        setEnergy((prev) => prev + 1);
        setPendingHandAction(null);

        if (ritualMods.burnGrantsMult) {
          setPermanentMult((prev) => Number((prev + 0.4).toFixed(2)));
          spawnPopup('glass', '倍率 +0.4', '#ff6b00', '业火残芯');
        }
        spawnPopup('player', '+1 精力', '#ffb703', `焚烧【${tmpl.name}】`);
        setCombatLog(`焚烧了【${tmpl.name}】，恢复 1 点精力！`);
        return;
      }

      if (pendingHandAction === 'put_on_deck_top') {
        // From card_12 彼岸青柠压汁: place chosen hand card on top of draw pile
        soundEngine.playButtonClick();
        const remainingHand = hand.filter((c) => c.uid !== cardUid);
        setHand(remainingHand);
        setDrawPile((prev) => [card, ...prev]);
        setPendingHandAction(null);
        setCombatLog(`已将【${tmpl.name}】放回抽牌堆顶！`);
        return;
      }

      if (pendingHandAction === 'copy_card') {
        // From card_22 虹桥折光镜: create a -1 cost (min 0) + 【消耗】 copy of chosen hand card
        soundEngine.playServiceBell();
        const copyCost = Math.max(0, (card.costOverride ?? tmpl.cost) - 1);
        const copied: CardInstance = {
          ...createCardInstance(card.templateId),
          costOverride: copyCost,
          exhaustOverride: true,
        };
        setHand((prev) => (prev.length < HAND_LIMIT ? [...prev, copied] : prev));
        setPendingHandAction(null);
        spawnPopup('player', `复制【${tmpl.name}】`, '#38bdf8', `${copyCost}费 · 消耗`);
        setCombatLog(`虹桥折光镜复制了【${tmpl.name}】（${copyCost} 费 · 【消耗】）！`);
        return;
      }

      // ==================== NORMAL CARD PLAY ====================
      if (tmpl.unplayable) {
        spawnPopup('player', '此诅咒牌无法主动打出!', '#a855f7');
        return;
      }
      const effectiveCost = getEffectiveCost(tmpl.cost, tmpl.id, card);

      if (energy < effectiveCost) {
        spawnPopup(
          'player',
          effectiveCost > tmpl.cost ? '酒精度过载：需 1 精力!' : '精力不足!',
          '#ff1e56'
        );
        return;
      }

      // Track Chaos Blend 1st cross-element card discount
      if (ritualMods.synergyId === 'chaos_blend' && !chaosDiscountUsedThisTurn) {
        const mainTheme =
          ritualRecipe.spark === 'frost_ember'
            ? 'ice'
            : ritualRecipe.spark === 'karma_flame'
            ? 'flame'
            : 'thunder';
        if (tmpl.cost > 0 && tmpl.theme !== mainTheme && tmpl.theme !== 'curse') {
          setChaosDiscountUsedThisTurn(true);
        }
      }

      let nextHand = hand.filter((c) => c.uid !== cardUid);
      let nextDraw = [...drawPile];
      let nextDiscard = [...discardPile];
      let nextGlass = [...glass];
      let nextEnergy = energy - effectiveCost;
      let nextPermMult = permanentMult;
      let nextBurned = burnedCount;
      let nextHp = playerHp;
      let nextShield = playerShield;
      let nextSoulFire = soulFireStacks;
      let nextCupFlatDmg = cupBonusFlatDamage;
      const priorZeroPlayed = zeroCostPlayedThisTurn;
      const nextZeroPlayed =
        tmpl.cost === 0 && card.templateId !== 'card_spark'
          ? zeroCostPlayedThisTurn + 1
          : zeroCostPlayedThisTurn;
      let nextPending: PendingHandAction = null;
      let logMsg = `打出了【${tmpl.name}】`;

      if (
        tmpl.cost === 0 &&
        card.templateId !== 'card_spark' &&
        !overloadImmuneThisTurn &&
        nextZeroPlayed === ritualMods.overloadThreshold
      ) {
        logMsg += `（⚠ 已打出 ${ritualMods.overloadThreshold} 张 0 费牌，触发【酒精度过载】！）`;
      }

      const applyBurnBonus = (count: number) => {
        if (count <= 0) return;
        nextBurned += count;
        soundEngine.playBurnCard();
        if (ritualMods.burnGrantsMult) {
          nextPermMult = Number((nextPermMult + count * 0.4).toFixed(2));
          spawnPopup('glass', `倍率 +${(count * 0.4).toFixed(1)}`, '#ff6b00', '业火残芯');
        }
      };

      if (tmpl.kind === 'ingredient') {
        const slotIndex = nextGlass.length;
        const fillLevel = (slotIndex + 1) as 1 | 2 | 3;
        soundEngine.playIceClink(fillLevel);
        triggerMixFx('pour', tmpl.liquidColor);

        let triggeredIrreversible = false;

        const newSlot: GlassSlot = {
          uid: card.uid,
          templateId: card.templateId,
          slotIndex,
          baseDamage: tmpl.baseDamage ?? 0,
          baseShield: tmpl.baseShield ?? 0,
          bonusDamage: 0,
          bonusShield: 0,
          damageBuffMult: 1,
          shieldBuffMult: 1,
          exhaustOnServe: Boolean(tmpl.exhaustOnPlay || card.exhaustOverride),
          liquidColor: tmpl.liquidColor,
          canWithdraw: true,
          costPaid: effectiveCost,
        };

        // 【清冽增幅】(from card_23): +4 base damage or +4 base shield on next card!
        if (crispBoostActive && (newSlot.baseDamage > 0 || newSlot.baseShield > 0)) {
          if (newSlot.baseDamage > 0) newSlot.baseDamage += 4;
          else newSlot.baseShield += 4;
          setCrispBoostActive(false);
          triggeredIrreversible = true;
          spawnPopup('glass', '清冽增幅 +4', '#a3e635', tmpl.name);
        }

        // 【全知】(from card_21): next 2 ingredient cards trigger twice!
        const omniActive =
          omniscienceStacks > 0 && card.templateId !== 'card_21' && tmpl.theme !== 'curse';
        if (omniActive) {
          setOmniscienceStacks((s) => Math.max(0, s - 1));
          newSlot.multiHits = (newSlot.multiHits ?? 1) * 2;
          newSlot.baseShield *= 2;
          triggeredIrreversible = true;
          spawnPopup('glass', '全知·双重触发!', '#c084fc', tmpl.name);
        }

        switch (card.templateId) {
          case 'card_01': {
            // 霜冻冰摇壶: 获得 8 点护盾，抽 1 张牌
            const res = drawCardsFromPiles(1, nextHand, nextDraw, nextDiscard);
            nextHand = res.nextHand;
            nextDraw = res.nextDraw;
            nextDiscard = res.nextDiscard;
            triggeredIrreversible = true;
            logMsg += '（+8 护盾入杯，抽 1 张牌）';
            break;
          }
          case 'card_02': {
            // 凿冰球凿: 获得 16 点护盾；第 3 格满溢额外 +8 护盾并立即对 Boss 造成当前护盾 60% 的主动寒冰冲击伤害
            if (slotIndex === 2) {
              triggeredIrreversible = true;
              nextShield += 8;
              const iceSlamDmg = Math.round(nextShield * 0.6);
              soundEngine.playIceReflect();
              spawnPopup('player', '+8 满溢护盾', '#38bdf8', '凿冰球凿·满溢');
              if (iceSlamDmg > 0) {
                spawnAttackVfx('ice_shard', '#00f0ff');
                thorControllerRef.current.triggerHit();
                triggerBossHitFlash();
                const hadBossShield = bossShield > 0;
                const absorbed = Math.min(bossShield, iceSlamDmg);
                const nextBShield = bossShield - absorbed;
                const nextBHp = Math.max(0, bossHp - (iceSlamDmg - absorbed));
                setBossShield(nextBShield);
                setBossHp(nextBHp);
                if (hadBossShield && nextBShield === 0) {
                  soundEngine.playShieldBreak();
                  burstShieldShatter();
                  spawnBurst('SHATTER!!', '#00f0ff', 52, 24);
                }
                spawnPopup('boss', `-${iceSlamDmg}`, '#00f0ff', '满溢寒冰冲击(60%盾)');
                if (nextBHp <= 0) {
                  triggerVictorySequence();
                }
              }
              logMsg += `（第 3 格满溢！+16 盾入杯、立刻 +8 盾并造成 ${iceSlamDmg} 点寒冰冲击！）`;
            } else {
              logMsg += '（+16 护盾入杯）';
            }
            break;
          }
          case 'card_04': {
            // 忘川冰盐杯口: 获得 6 点护盾，获得 2 回合【寒冰反震】（提升至 75%）
            newSlot.grantsReflectTurns = 2;
            logMsg += '（+6 护盾入杯，结算赋予 2 回合 75% 寒冰反震）';
            break;
          }
          case 'card_05': {
            // 零度干冰倾注: 无视护盾 24 穿透寒冰伤；第 3 格满溢额外 +12 盾并冻结下回合
            newSlot.isPierceTrueDamage = true;
            if (slotIndex === 2) {
              newSlot.bonusShield = 12;
              newSlot.freezesBoss = true;
              logMsg += bossFrostImmune
                ? '（第 3 格满溢 +12 盾，但心魔【抗寒】免疫冻结！）'
                : '（第 3 格满溢！+12 护盾并冻结心魔下回合！）';
            } else {
              logMsg += '（24 点穿透寒冰伤害入杯）';
            }
            break;
          }
          case 'card_06': {
            // 炙烤肉桂烟熏 (0费原料): 造成 4 伤，点燃 1 层魂火（若本回合已打过其他 0 费牌，改为自损 2 HP）
            triggeredIrreversible = true;
            if (priorZeroPlayed > 0) {
              nextHp = Math.max(0, nextHp - 2);
              spawnPopup('player', '-2 HP', '#ff1e56', '连续0费反噬');
              logMsg += '（本回合已打过 0 费牌，自损 2 HP！）';
            } else {
              nextSoulFire = Math.min(MAX_SOUL_FIRE, nextSoulFire + 1);
              spawnPopup('glass', `魂火 ${nextSoulFire}/${MAX_SOUL_FIRE}`, '#ff6b00', tmpl.name);
              logMsg += `（点燃 1 层【魂火】，当前 ${nextSoulFire}/${MAX_SOUL_FIRE} 层）`;
            }
            break;
          }
          case 'card_08': {
            // 过桶陈酿倾倒: 7 伤，本回合每打出 1 张牌额外 +4
            newSlot.scalesWithCardsPlayed = true;
            logMsg += `（当前出牌加成 +${(cardsPlayedThisTurn + 1) * 4}！）`;
            break;
          }
          case 'card_09': {
            // 魔鬼椒苦精滴管: 随机焚烧 1 张手牌，伤害倍率永久 +0.4
            nextPermMult = Number((nextPermMult + 0.4).toFixed(2));
            triggeredIrreversible = true;
            if (nextHand.length > 0) {
              const randIdx = Math.floor(Math.random() * nextHand.length);
              const burnedCard = nextHand[randIdx];
              nextHand = nextHand.filter((_, i) => i !== randIdx);
              applyBurnBonus(1);
              logMsg += `（焚烧【${CARD_TEMPLATES[burnedCard.templateId].name}】，伤害倍率永久 +0.4！）`;
            } else {
              logMsg += '（伤害倍率永久 +0.4！）';
            }
            spawnPopup('glass', '倍率永久 +0.4', '#ff1e56', tmpl.name);
            break;
          }
          case 'card_11': {
            // 燃烧苦艾酒塔: 22 伤；若已点燃魂火翻倍为 44
            newSlot.doublesWithSoulFire = true;
            logMsg +=
              nextSoulFire > 0
                ? '（🔥 魂火共鸣！基础伤害翻倍至 44！）'
                : '（22 点基础伤害入杯）';
            break;
          }
          case 'card_12': {
            // 彼岸青柠压汁 (0费原料占1格): 抽 1 张牌，选 1 张手牌放回牌库顶，本杯倍率 -0.1
            newSlot.slotMultDelta = -0.1;
            triggeredIrreversible = true;
            const res = drawCardsFromPiles(1, nextHand, nextDraw, nextDiscard);
            nextHand = res.nextHand;
            nextDraw = res.nextDraw;
            nextDiscard = res.nextDiscard;
            if (nextHand.length > 0) {
              nextPending = 'put_on_deck_top';
              logMsg += '（抽 1 张牌，倍率 -0.1；请选择 1 张手牌放回抽牌堆顶！）';
            } else {
              logMsg += '（本杯倍率 -0.1）';
            }
            break;
          }
          case 'card_14': {
            // 妙尔尼尔残响 (1费原料): 7 点穿透雷伤；第 3 格满溢改为 3 次 6 点穿透雷击并恢复 1 点精力
            newSlot.isPierceTrueDamage = true;
            if (slotIndex === 2) {
              newSlot.baseDamage = 6;
              newSlot.multiHits = 3;
              nextEnergy += 1;
              triggeredIrreversible = true;
              spawnPopup('player', '+1 精力', '#eab308', '妙尔尼尔残响·满溢');
              logMsg += '（⚡ 第 3 格满溢！转为 3×6 穿透雷击并恢复 +1 精力！）';
            } else {
              logMsg += '（7 点穿透雷伤入杯）';
            }
            break;
          }
          case 'card_15': {
            // 超载雷浆 (0费原料): 本杯倍率 +0.4，本回合免疫【酒精度过载】额外费用惩罚
            newSlot.slotMultDelta = 0.4;
            triggeredIrreversible = true;
            setOverloadImmuneThisTurn(true);
            spawnPopup('glass', '倍率 +0.4 · 免疫过载', '#a855f7', tmpl.name);
            logMsg += '（本杯倍率 +0.4，本回合免疫【酒精度过载】！）';
            break;
          }
          case 'card_19': {
            // 星髓醒神露 (0费原料 · 消耗): 恢复 1 精力（满溢 2 精力）并抽 1 张牌
            const gainE = slotIndex === 2 ? 2 : 1;
            nextEnergy += gainE;
            triggeredIrreversible = true;
            const res = drawCardsFromPiles(1, nextHand, nextDraw, nextDiscard);
            nextHand = res.nextHand;
            nextDraw = res.nextDraw;
            nextDiscard = res.nextDiscard;
            if (res.toxinTriggers > 0) {
              nextHp = Math.max(0, nextHp - res.toxinTriggers * 3);
              nextBurned += res.toxinTriggers;
              spawnPopup('player', `-${res.toxinTriggers * 3} HP`, '#a855f7', '雷毒反噬');
            }
            spawnPopup('player', `+${gainE} 精力 · 抽 1 牌`, '#38bdf8', tmpl.name);
            logMsg += `（恢复 ${gainE} 点精力并抽 1 张牌，结算后【消耗】）`;
            break;
          }
          case 'card_20': {
            // 瓦尔基里蜜酿 (1费原料 · 消耗): 恢复 9 HP；若低于 50% 额外 +6 护盾
            const wasLowHp = nextHp < maxPlayerHp * 0.5;
            nextHp = Math.min(maxPlayerHp, nextHp + 9);
            triggeredIrreversible = true;
            if (wasLowHp) {
              nextShield += 6;
              spawnPopup('player', '+9 HP · +6 护盾', '#4ade80', '瓦尔基里蜜酿·低血');
              logMsg += '（恢复 9 点结界 HP，生命低于 50% 额外 +6 护盾！）';
            } else {
              spawnPopup('player', '+9 HP', '#4ade80', tmpl.name);
              logMsg += '（恢复 9 点结界 HP，结算后【消耗】）';
            }
            break;
          }
          case 'card_21': {
            // 奥丁独眼秘汤 (1费原料): 添加 2 层【全知】
            triggeredIrreversible = true;
            setOmniscienceStacks((s) => s + 2);
            spawnPopup('player', '全知 +2 层', '#c084fc', '下 2 张入杯牌双倍触发');
            logMsg += '（获得 2 层【全知】：接下来 2 张入杯卡牌效果连续触发两次！）';
            break;
          }
          case 'curse_03': {
            // 锈蚀神血 (1费诅咒原料): 倍率 -0.4（最低 0.5），不计入满溢，结算后消耗
            newSlot.slotMultDelta = -0.4;
            newSlot.blocksOverflow = true;
            newSlot.exhaustOnServe = true;
            logMsg += '（本杯倍率 -0.4 且阻止第 3 格满溢，结算后【消耗】）';
            break;
          }
          case 'card_dregs': {
            // 浊酒残渣 (1费负面原料): 占 1 格，最终倍率 -0.3，递酒结算后自动【消耗】销毁
            newSlot.slotMultDelta = -0.3;
            newSlot.exhaustOnServe = true;
            logMsg += '（本杯倍率 -0.3，递酒结算后自动消耗销毁）';
            break;
          }
        }

        // 【劫雷初火】Abyss Spark: placing the 3rd ingredient immediately deals 12 piercing thunder dmg + draws 1 card + KRAKOOM!!
        if (slotIndex === 2 && ritualMods.fullCupThunderTrigger) {
          triggeredIrreversible = true;
          const res = drawCardsFromPiles(1, nextHand, nextDraw, nextDiscard);
          nextHand = res.nextHand;
          nextDraw = res.nextDraw;
          nextDiscard = res.nextDiscard;

          spawnAttackVfx('thunder_strike', '#eab308');
          thorControllerRef.current.triggerHit();
          triggerBossHitFlash();
          soundEngine.playBossHit(true);
          triggerShake();
          spawnBurst('KABOOM!!', '#eab308', 50, 26);
          spawnPopup('boss', '-12', '#eab308', '劫雷初火·穿透');
          logMsg += '（⚡ 劫雷初火触发：追加 12 点穿透雷伤并抽 1 张牌！）';

          const nextBossHpAfterSpark = Math.max(0, bossHp - 12);
          setBossHp(nextBossHpAfterSpark);
          if (nextBossHpAfterSpark <= 0) {
            triggerVictorySequence();
          }
        }

        // 【狂雷超载】Synergy: 1st 3rd-slot full cup per turn restores +1 Energy!
        if (
          slotIndex === 2 &&
          ritualMods.synergyId === 'storm_overload' &&
          !stormOverloadUsedThisTurn
        ) {
          nextEnergy += 1;
          setStormOverloadUsedThisTurn(true);
          triggeredIrreversible = true;
          spawnPopup('player', '+1 精力', '#eab308', '共鸣·狂雷超载');
        }

        // 【瓦尔基里酒壶】Relic: every 3rd-slot full cup grants +6 Shield!
        if (slotIndex === 2 && relics.includes('valkyrie_flask')) {
          nextShield += 6;
          triggeredIrreversible = true;
          spawnPopup('player', '+6 护盾', '#38bdf8', '遗物·瓦尔基里酒壶');
        }

        newSlot.canWithdraw = !triggeredIrreversible;
        nextGlass.push(newSlot);
      } else {
        // Operation Cards (do NOT occupy glass slot)
        if (tmpl.exhaustOnPlay || card.exhaustOverride) {
          nextBurned += 1; // 【消耗】移出本场战斗，不进弃牌堆
        } else {
          nextDiscard.push(card);
        }

        switch (card.templateId) {
          case 'card_03': {
            // 螺旋吧勺引流: 当前结界护盾 +40%（单次最多 +15），抽 1 张牌
            soundEngine.playStir();
            triggerMixFx('stir', '#00f0ff');
            const shieldBoost = Math.min(15, Math.round(nextShield * 0.4));
            nextShield += shieldBoost;
            const res = drawCardsFromPiles(1, nextHand, nextDraw, nextDiscard);
            nextHand = res.nextHand;
            nextDraw = res.nextDraw;
            nextDiscard = res.nextDiscard;
            spawnPopup('player', `+${shieldBoost} 护盾`, '#00f0ff', `${tmpl.name}(上限15)`);
            logMsg += `（当前护盾 +${shieldBoost}，抽 1 张牌）`;
            break;
          }
          case 'card_07': {
            // 烈酒焚纸滤渣 (0费操作【消耗】): 选择焚烧 1 张手牌，恢复 1 点精力
            soundEngine.playActionCard();
            if (nextHand.length > 0) {
              nextPending = 'burn_one';
              logMsg += '（【消耗】请选择 1 张手牌焚烧以恢复 1 点精力！）';
            } else {
              logMsg += '（手中无牌可焚烧，已消耗移出）';
            }
            break;
          }
          case 'card_10': {
            // 喷枪焦糖炙烤: 自损 5 HP，点燃 1 层魂火（上限 3）并额外 +12 基础伤害
            soundEngine.playIgnite();
            triggerMixFx('ignite', '#ff6b00');
            nextHp = Math.max(0, nextHp - 5);
            nextSoulFire = Math.min(MAX_SOUL_FIRE, nextSoulFire + 1);
            nextCupFlatDmg += 12;
            spawnPopup('player', '-5 HP', '#ff1e56', '喷枪焦糖炙烤');
            spawnPopup('glass', `魂火 ${nextSoulFire}/${MAX_SOUL_FIRE} · +12伤`, '#ff6b00', tmpl.name);
            logMsg += `（自损 5 HP，点燃【魂火】至 ${nextSoulFire} 层，本杯基础伤害 +12！）`;
            break;
          }
          case 'card_16': {
            // 引雷针冰块 (1费操作): 获得 8 点护盾，将 1 张 0 费【静电火花】置入手牌
            soundEngine.playShieldGain();
            nextShield += 8;
            if (nextHand.length < HAND_LIMIT) {
              nextHand = [...nextHand, createCardInstance('card_spark')];
            }
            spawnPopup('player', '+8 护盾 · +静电火花', '#38bdf8', tmpl.name);
            logMsg += '（获得 8 点护盾，将 1 张 0 费【静电火花】置入手牌！）';
            break;
          }
          case 'card_17': {
            // 黑雷淬火 (2费操作): 造成 12 点穿透雷伤，直接焚烧手牌及抽牌堆中所有【浊酒残渣】及【雷毒反噬】，每焚烧 1 张抽 1 张牌
            const dregsInHand = nextHand.filter((c) => c.templateId === 'card_dregs').length;
            const dregsInDraw = nextDraw.filter((c) => c.templateId === 'card_dregs').length;
            const toxinInDraw = nextDraw.filter((c) => c.templateId === 'curse_02').length;
            const totalBurnedCurses = dregsInHand + dregsInDraw + toxinInDraw;

            nextHand = nextHand.filter((c) => c.templateId !== 'card_dregs');
            nextDraw = nextDraw.filter(
              (c) => c.templateId !== 'card_dregs' && c.templateId !== 'curse_02'
            );
            if (totalBurnedCurses > 0) {
              applyBurnBonus(totalBurnedCurses);
              const res = drawCardsFromPiles(totalBurnedCurses, nextHand, nextDraw, nextDiscard);
              nextHand = res.nextHand;
              nextDraw = res.nextDraw;
              nextDiscard = res.nextDiscard;
            }

            const crispExtra = crispBoostActive ? 4 : 0;
            if (crispBoostActive) setCrispBoostActive(false);
            const toxinBonus = toxinInDraw * 8;
            const pierceDmg = 12 + ritualMods.damageCardBaseBonus + crispExtra + toxinBonus;
            spawnAttackVfx('thunder_strike', '#eab308');
            thorControllerRef.current.triggerHit();
            triggerBossHitFlash();
            soundEngine.playBossHit(true);
            triggerShake();
            spawnPopup(
              'boss',
              `-${pierceDmg}`,
              '#eab308',
              toxinBonus > 0 ? `黑雷淬火+焚毒(+${toxinBonus})` : '黑雷淬火·穿透'
            );
            const nextBHp = Math.max(0, bossHp - pierceDmg);
            setBossHp(nextBHp);
            if (nextBHp <= 0) triggerVictorySequence();

            logMsg += `（造成 ${pierceDmg} 点穿透雷伤，焚烧 ${totalBurnedCurses} 张负面牌并抽 ${totalBurnedCurses} 张牌！）`;
            break;
          }
          case 'card_22': {
            // 虹桥折光镜 (1费操作): 选择手牌中另 1 张牌复制（-1 费且附带【消耗】）
            soundEngine.playActionCard();
            if (nextHand.length > 0) {
              nextPending = 'copy_card';
              logMsg += '（请点击手牌中的 1 张牌进行折光复制：费用 -1 且附带【消耗】！）';
            } else {
              logMsg += '（手牌为空，无可复制目标）';
            }
            break;
          }
          case 'card_23': {
            // 醒酒冰盐轻敲 (0费操作): 本回合酒精度过载计数归零 + 清冽增幅（下张牌基础伤/盾 +4）
            soundEngine.playIceClink(2);
            setZeroCostPlayedThisTurn(0);
            setCrispBoostActive(true);
            spawnPopup('player', '过载清零 · 清冽增幅 +4', '#a3e635', tmpl.name);
            logMsg += '（本回合【酒精度过载】计数归零，获得【清冽增幅】：下 1 张牌基础伤/盾 +4！）';
            break;
          }
          case 'curse_01': {
            // 宿醉耳鸣 (1费诅咒操作 · 留存 · 消耗): 花费 1 费移除，不占酒杯格
            soundEngine.playBurnCard();
            spawnPopup('player', '驱散耳鸣', '#c084fc', '已消耗移除');
            logMsg += '（花费 1 精力驱散了【宿醉耳鸣】！）';
            break;
          }
          case 'card_18': {
            // 诸神黄昏余震 (1费操作，满溢后 0 费): 造成本回合已入杯牌数 × 6 的穿透雷伤
            const cupCountForAftershock = Math.max(nextGlass.length, totalCupCardsThisTurn);
            const aftershockDmg = cupCountForAftershock * 6;
            if (aftershockDmg > 0) {
              spawnAttackVfx('thunder_strike', '#fde047');
              thorControllerRef.current.triggerHit();
              triggerBossHitFlash();
              soundEngine.playBossHit(aftershockDmg >= 18);
              if (aftershockDmg >= 18) {
                triggerShake();
                spawnBurst('KABOOM!!', '#fde047', 50, 26);
              }
              spawnPopup('boss', `-${aftershockDmg}`, '#fde047', `余震(${cupCountForAftershock}格×6)`);
              const nextBHp = Math.max(0, bossHp - aftershockDmg);
              setBossHp(nextBHp);
              if (nextBHp <= 0) triggerVictorySequence();
              logMsg += `（造成 ${aftershockDmg} 点穿透雷伤！）`;
            } else {
              logMsg += '（本回合尚未入杯卡牌，未造成伤害）';
            }
            break;
          }
          case 'card_spark': {
            // 静电火花 (0费瞬发 · 消耗): 造成 4 点穿透雷伤，不触发过载
            const sparkDmg = 4 + ritualMods.damageCardBaseBonus;
            spawnAttackVfx('thunder_strike', '#fde047');
            thorControllerRef.current.triggerHit();
            triggerBossHitFlash();
            soundEngine.playBalatroStep(1, false);
            spawnPopup('boss', `-${sparkDmg}`, '#fde047', '静电火花·穿透');
            const nextBHp = Math.max(0, bossHp - sparkDmg);
            setBossHp(nextBHp);
            if (nextBHp <= 0) triggerVictorySequence();
            logMsg += `（造成 ${sparkDmg} 点穿透雷伤并消耗！）`;
            break;
          }
        }

        // Regular operation cards (not marked noCupSlot) ALSO enter the Soul Glass in sequence!
        if (!tmpl.noCupSlot) {
          // Remove from nextDiscard since it is now sitting in the Soul Glass
          nextDiscard = nextDiscard.filter((c) => c.uid !== card.uid);
          const opSlot: GlassSlot = {
            uid: card.uid,
            templateId: card.templateId,
            slotIndex: nextGlass.length,
            baseDamage: 0,
            baseShield: 0,
            bonusDamage: 0,
            bonusShield: 0,
            damageBuffMult: 1,
            shieldBuffMult: 1,
            exhaustOnServe: Boolean(tmpl.exhaustOnPlay || card.exhaustOverride),
            liquidColor: tmpl.liquidColor,
            canWithdraw: false,
            costPaid: effectiveCost,
          };
          nextGlass = [...nextGlass, opSlot];
          const fillLvl = Math.min(3, nextGlass.length) as 1 | 2 | 3;
          soundEngine.playIceClink(fillLvl);
          triggerMixFx('pour', tmpl.liquidColor);
        }
      }

      if (!tmpl.noCupSlot) {
        setTotalCupCardsThisTurn((c) => c + 1);
      }

      // Track 3 Archetype Sanity Marks & Thor 【雷盾反制】 (3rd operation card -> +8 shield!)
      if (tmpl.kind === 'operation') {
        const nextOps = opsPlayedThisTurn + 1;
        setOpsPlayedThisTurn(nextOps);
        if (expeditionAct === 7 && nextOps === 3 && !isSanityFrenzy) {
          const counterShield = emberScorchStacks > 0 ? Math.round(8 * 0.7) : 8;
          setBossShield((s) => s + counterShield);
          soundEngine.playShieldGain();
          spawnPopup('boss', `+${counterShield} 反制雷盾`, '#38bdf8', '索尔·雷盾反制(第3张操作)');
          setCombatLog(`⚡ 索尔触发【雷盾反制】（本回合第 3 张操作牌）：立即获得 +${counterShield} 点雷盾！`);
        }
      }
      if (nextBurned > burnedCount || (tmpl.id === 'card_11' && nextSoulFire > 0) || tmpl.id === 'card_10') {
        setEmberScorchStacks((s) => s + 1);
      }
      if (tmpl.theme === 'thunder' && (tmpl.isAttack || tmpl.id === 'card_17' || tmpl.id === 'card_18')) {
        const addedHits = tmpl.id === 'card_14' && nextGlass.length >= 3 ? 3 : 1;
        const nextTHits = thunderHitsThisTurn + addedHits;
        setThunderHitsThisTurn(nextTHits);
        if (nextTHits >= 5 && !enemyParalyzedNextTurn) {
          setEnemyParalyzedNextTurn(true);
          spawnPopup('boss', '⚡ 神经麻痹!', '#eab308', '下回合多段攻击 -1');
        }
      }

      // Emit standardized onCardPlayed & onShieldChanged & onCardIncinerated hooks via CombatEventBus
      const playHookState = buildHookState({
        cardsPlayedThisTurn: cardsPlayedThisTurn + 1,
        playerShield: nextShield,
        soulFire: nextSoulFire,
        glassCount: nextGlass.length,
        corkscrewUsedThisTurn: corkscrewUsedRef.current,
      });
      const playedFx = eventBusRef.current.emitCardPlayed(
        playHookState,
        tmpl,
        !tmpl.noCupSlot,
        Math.max(0, nextGlass.length - 1)
      );
      if (nextShield > playerShield) {
        eventBusRef.current.emitShieldChanged(playHookState, nextShield - playerShield, nextShield);
      }
      if (nextBurned > burnedCount) {
        eventBusRef.current.emitCardIncinerated(playHookState, tmpl);
        corkscrewUsedRef.current = playHookState.corkscrewUsedThisTurn;
      }
      if (playedFx.addSoulFire > 0) {
        nextSoulFire = Math.min(MAX_SOUL_FIRE, nextSoulFire + playedFx.addSoulFire);
      }
      if (playedFx.addFrostThorns > 0) {
        setFrostThorns((t) => t + playedFx.addFrostThorns);
      }
      if (playedFx.addShield > 0) nextShield += playedFx.addShield;
      if (playedFx.addEnergy > 0) nextEnergy += playedFx.addEnergy;
      if (playedFx.addCupPotency > 0) {
        setGlassMultBonus((m) => Number((m + playedFx.addCupPotency).toFixed(2)));
      }
      for (const pop of playedFx.popups) {
        spawnPopup(pop.target, pop.text, pop.color, pop.subtext);
      }

      // ==================== 3RD SLOT 【满溢】 AUTO-SETTLE -> 350ms CHUG & REFILL LOOP ====================
      let drainedThisPlay = false;
      if (!tmpl.noCupSlot && nextGlass.length >= 3) {
        drainedThisPlay = true;
        const cupBlockedOverflow = nextGlass.some((s) => s.blocksOverflow);
        const cupPreviewNow = calculateGlassPreview(
          nextGlass,
          nextPermMult,
          glassMultBonus,
          ritualRecipe.spark,
          cardsPlayedThisTurn + 1,
          nextSoulFire,
          nextCupFlatDmg + eventBonuses.extraAttackDmg,
          bossFrostImmune,
          ritualMods
        );

        if (!cupBlockedOverflow) {
          setOverflowTriggeredThisTurn(true);
          spawnBurst('OVERFLOW!!', '#fbbf24', 50, 22);
          // Dispatch unified onCupOverflow hook to ALL 12 Relics & Initial Catalysts!
          const overflowState = buildHookState({
            playerShield: nextShield,
            energy: nextEnergy,
            soulFire: nextSoulFire,
            cupPotency: cupPreviewNow.finalMultiplier,
            glassCount: 3,
          });
          const ovFx = eventBusRef.current.emitCupOverflow(
            overflowState,
            tmpl,
            cupPreviewNow.finalMultiplier
          );
          if (ovFx.addShield > 0) nextShield += ovFx.addShield;
          if (ovFx.addFrostThorns > 0) {
            setFrostThorns((t) => t + ovFx.addFrostThorns);
          }
          if (ovFx.addEnergy > 0) nextEnergy += ovFx.addEnergy;
          if (ovFx.addPermanentMult > 0 && tmpl.kind === 'operation') {
            nextPermMult = Number((nextPermMult + ovFx.addPermanentMult).toFixed(2));
          }
          if (ovFx.resetOverload) {
            setZeroCostPlayedThisTurn(0);
          }
          if (ovFx.drawCards > 0 && tmpl.kind === 'operation') {
            const ovDraw = drawCardsFromPiles(ovFx.drawCards, nextHand, nextDraw, nextDiscard);
            nextHand = ovDraw.nextHand;
            nextDraw = ovDraw.nextDraw;
            nextDiscard = ovDraw.nextDiscard;
          }
          if (ovFx.dealAllEnemiesPierceDmg > 0) {
            const aoe = ovFx.dealAllEnemiesPierceDmg;
            setActiveEnemies((prev) =>
              prev.map((e) => (e.hp > 0 ? { ...e, hp: Math.max(0, e.hp - aoe) } : e))
            );
            setBossHp((hp) => Math.max(0, hp - aoe));
          }
          for (const pop of ovFx.popups) {
            spawnPopup(pop.target, pop.text, pop.color, pop.subtext);
          }
        }

        // Immediately settle full 3-slot cup shield & damage onto enemy!
        if (cupPreviewNow.totalShield > 0) {
          nextShield += cupPreviewNow.totalShield;
          soundEngine.playShieldGain();
          spawnPopup('player', `+${cupPreviewNow.totalShield} 护盾`, '#38bdf8', '满杯痛饮·护盾');
        }
        if (cupPreviewNow.grantsReflectTurns > 0) {
          setReflectTurns((r) => r + cupPreviewNow.grantsReflectTurns);
        }
        if (cupPreviewNow.willFreezeBoss && !bossFrostImmune) {
          setBossFrozen(true);
          spawnPopup('boss', '冻结!', '#00f0ff', '满杯痛饮·冰封');
        }

        const vulnMult = enemyVulnerableThisTurn ? 1.2 : 1;
        const frenzyOverflowMult = isSanityFrenzy ? 1.25 : 1;
        const cupDmg = Math.round(cupPreviewNow.totalDamage * vulnMult * frenzyOverflowMult);
        if (cupDmg > 0) {
          if (ritualRecipe.spark === 'frost_ember' || tmpl.theme === 'ice') {
            const nextIce = iceDmgThisTurn + cupDmg;
            setIceDmgThisTurn(nextIce);
            if (nextIce >= 15 && !enemyChilledNoCurseThisTurn) {
              setEnemyChilledNoCurseThisTurn(true);
              spawnPopup('boss', '❄ 寒意凝滞!', '#38bdf8', '本回合跳过洗入诅咒');
            }
          }
          const hasPierce = nextGlass.some((s) => s.isPierceTrueDamage);
          let curBShield = bossShield;
          let curBHp = bossHp;
          if (hasPierce) {
            curBHp = Math.max(0, curBHp - cupDmg);
          } else {
            const absorbed = Math.min(curBShield, cupDmg);
            curBShield -= absorbed;
            curBHp = Math.max(0, curBHp - (cupDmg - absorbed));
            if (bossShield > 0 && curBShield === 0) {
              soundEngine.playShieldBreak();
              burstShieldShatter();
              spawnBurst('SHATTER!!', '#00f0ff', 54, 24);
            }
          }
          setBossShield(curBShield);
          setBossHp(curBHp);
          thorControllerRef.current.triggerHit();
          triggerBossHitFlash();
          triggerShake();
          soundEngine.playBalatroStep(3, true);
          spawnAttackVfx(
            ritualRecipe.spark === 'karma_flame'
              ? 'flame_blast'
              : ritualRecipe.spark === 'tribulation_thunder'
              ? 'thunder_strike'
              : 'ice_shard',
            tmpl.liquidColor
          );
          spawnPopup(
            'boss',
            `-${cupDmg}`,
            '#fbbf24',
            `满杯痛饮 ×${cupPreviewNow.finalMultiplier.toFixed(1)}`
          );
          if (curBHp <= 0) {
            triggerVictorySequence();
          }
        }

        // Move 3 cup cards to discard (or exhaust) & schedule 350ms drain -> 0/3 reset!
        for (const s of nextGlass) {
          if (s.exhaustOnServe) {
            nextBurned += 1;
          } else {
            nextDiscard.push({ uid: s.uid, templateId: s.templateId });
          }
        }
        setNextTurnBonusDraw((b) => Math.max(b, 1));
        setGlass(nextGlass);
        triggerMixFx('drain', tmpl.liquidColor);
        soundEngine.playGlassShake();
        logMsg = `⚡ 满杯痛饮【满溢】结算（伤害 ${cupDmg} / 护盾 +${cupPreviewNow.totalShield}），酒杯已清空重置为 0/3，可继续续杯！`;

        window.setTimeout(() => {
          setGlass([]);
          setGlassMultBonus(0);
          setCupBonusFlatDamage(0);
        }, 350);
      }

      setHand(nextHand);
      setDrawPile(nextDraw);
      setDiscardPile(nextDiscard);
      if (!drainedThisPlay) {
        setGlass(nextGlass);
        setCupBonusFlatDamage(nextCupFlatDmg);
      }
      setEnergy(nextEnergy);
      setPermanentMult(nextPermMult);
      setBurnedCount(nextBurned);
      setPlayerHp(nextHp);
      setPlayerShield(nextShield);
      setSoulFireStacks(nextSoulFire);
      setCardsPlayedThisTurn((prev) => prev + 1);
      setZeroCostPlayedThisTurn(card.templateId === 'card_23' ? 0 : nextZeroPlayed);
      setPendingHandAction(nextPending);
      setCombatLog(logMsg);

      if (nextHp <= 0) {
        setAct('defeat');
      }
    },
    [
      act,
      bossFrostImmune,
      bossHp,
      burnedCount,
      cardsPlayedThisTurn,
      cupBonusFlatDamage,
      discardPile,
      drawPile,
      energy,
      filterCountThisTurn,
      getEffectiveCost,
      glass,
      hand,
      pendingHandAction,
      permanentMult,
      playerHp,
      playerShield,
      ritualMods,
      soulFireStacks,
      spawnAttackVfx,
      spawnPopup,
      triggerBossHitFlash,
      triggerMixFx,
      triggerVictorySequence,
      zeroCostPlayedThisTurn,
    ]
  );

  /** Serve Drink -> Demon Manifests -> Sequential Resolution -> Timing-Synced Boss Turn -> Next Turn */
  const handleServeDrink = useCallback(async () => {
    if (isResolvingRef.current || act !== 'combat' || pendingHandAction !== null) return;
    isResolvingRef.current = true;
    setIsResolving(true);
    setIsDemonPhase(true);
    soundEngine.playServiceBell();

    const slotsToResolve = [...glass];
    const hasBloodCurse = slotsToResolve.some((s) => s.blocksOverflow);
    const isFullCup = slotsToResolve.length === 3 && !hasBloodCurse;
    const turnCardsPlayed = cardsPlayedThisTurn;
    const activeSoulFire = Math.min(MAX_SOUL_FIRE, soulFireStacks);
    const flatBonus = cupBonusFlatDamage;

    // Compute exact final multiplier including Torch Sear (+0.3 on full cup), slot deltas & Soul Fire
    const slotMultSum = slotsToResolve.reduce((acc, s) => acc + (s.slotMultDelta ?? 0), 0);
    const torchMultAdd = isFullCup ? ritualMods.fullCupPermMultBonus : 0;
    if (torchMultAdd > 0) {
      setPermanentMult((prev) => Number((prev + torchMultAdd).toFixed(2)));
      spawnPopup('glass', `满溢永久 +${torchMultAdd.toFixed(1)}`, '#f97316', '喷枪直火炙烤');
    }
    const multFloor = hasBloodCurse ? 0.5 : 0.2;
    const baseMult = Math.max(
      multFloor,
      Number((permanentMult + glassMultBonus + slotMultSum + torchMultAdd).toFixed(2))
    );
    const finalMultiplier = Number(
      (baseMult * (1 + activeSoulFire * ritualMods.soulFirePerStackBonus)).toFixed(2)
    );

    let simPlayerHp = playerHp;
    let simPlayerShield = playerShield;
    let simReflectTurns = reflectTurns;
    let simBossHp = bossHp;
    let simBossShield = bossShield;
    let simBossFrozen = bossFrozen;
    let simBossFrostImmune = bossFrostImmune;
    let simBossRage = bossRageActive;
    let simBurned = burnedCount;
    let stepIndex = 0;

    if (slotsToResolve.length > 0 || flatBonus > 0) {
      setServePhase('shake');
      soundEngine.playGlassShake();
      await wait(340);

      setServePhase('launch');
      const flameCount = slotsToResolve.filter(
        (s) => CARD_TEMPLATES[s.templateId].theme === 'flame'
      ).length;
      thorControllerRef.current.triggerDrink(flameCount >= Math.ceil(slotsToResolve.length / 2));
      setCombatLog('递出灵魂酒杯！雷神心魔实体降临承受冲击...');
      await wait(480);

      for (let i = 0; i < slotsToResolve.length; i++) {
        const slot = slotsToResolve[i];
        const tmpl = CARD_TEMPLATES[slot.templateId];
        setActiveSlotIndex(i);

        // 1. Shield Gain
        const shieldGain = Math.round((slot.baseShield + slot.bonusShield) * slot.shieldBuffMult);
        if (shieldGain > 0) {
          simPlayerShield += shieldGain;
          setPlayerShield(simPlayerShield);
          soundEngine.playShieldGain();
          spawnPopup('player', `+${shieldGain} 护盾`, '#00f0ff', tmpl.name);
        }

        // 2. 2-Turn 85% Ice Reflect (card_04)
        if (slot.grantsReflectTurns) {
          simReflectTurns = Math.max(simReflectTurns, slot.grantsReflectTurns);
          setReflectTurns(simReflectTurns);
          spawnPopup('player', `寒冰反震 85% (${simReflectTurns}回合)`, '#818cf8', tmpl.name);
        }

        // 3. Boss Freeze (card_05 3rd slot overflow, respects 【抗寒】!)
        if (slot.freezesBoss) {
          if (simBossFrostImmune) {
            spawnPopup('boss', '抗寒免疫!', '#38bdf8', '无法连续冻结');
          } else {
            simBossFrozen = true;
            setBossFrozen(true);
            spawnPopup('boss', '冰封冻结!', '#00f0ff', '下回合跳过行动');
          }
        }

        // 4. Exhaust Dregs visual note
        if (slot.exhaustOnServe) {
          simBurned += 1;
          setBurnedCount(simBurned);
          spawnPopup('glass', '残渣消耗 (-0.3)', '#a855f7', '已自动销毁');
        }

        // 5. Damage Calculation (includes Yggdrasil Charcoal +2 + Ash Nova +2 per 2 cards burned!)
        const ashNovaBonus =
          ritualMods.synergyId === 'ash_nova' ? Math.floor(simBurned / 2) * 2 : 0;
        let rawBase = slot.baseDamage + slot.bonusDamage;
        if (rawBase > 0 && (ritualMods.damageCardBaseBonus > 0 || ashNovaBonus > 0)) {
          rawBase += ritualMods.damageCardBaseBonus + ashNovaBonus;
        }
        if (slot.scalesWithCardsPlayed) {
          rawBase += turnCardsPlayed * 4;
        }
        if (slot.doublesWithSoulFire && activeSoulFire > 0) {
          rawBase *= 2;
        }
        const addFlat = i === slotsToResolve.length - 1 ? flatBonus : 0;
        const perHitDmg =
          rawBase + addFlat > 0
            ? Math.round((rawBase + addFlat) * slot.damageBuffMult * finalMultiplier)
            : 0;
        const hitCount = slot.multiHits ?? 1;
        const isTrueDmg = Boolean(slot.isPierceTrueDamage);

        for (let h = 0; h < hitCount; h++) {
          const dmg = perHitDmg;
          if (dmg <= 0) break;
          const isBigHit = dmg >= 30 || isTrueDmg || isFullCup;

          if (tmpl.theme === 'thunder') {
            spawnAttackVfx('thunder_strike', '#eab308');
          } else if (isTrueDmg) {
            spawnAttackVfx('pierce_beam', '#00f0ff');
          } else if (tmpl.theme === 'ice') {
            spawnAttackVfx('ice_shard', '#00f0ff');
          } else {
            spawnAttackVfx('flame_blast', '#ff6b00');
          }

          thorControllerRef.current.triggerHit();
          triggerBossHitFlash();
          if (isBigHit) {
            triggerShake();
            await wait(90);
          }

          soundEngine.playBalatroStep(stepIndex, isBigHit);
          stepIndex++;

          let shieldBroken = false;
          if (isTrueDmg) {
            simBossHp = Math.max(0, simBossHp - dmg);
          } else {
            const hadShield = simBossShield > 0;
            const absorbed = Math.min(simBossShield, dmg);
            simBossShield -= absorbed;
            simBossHp = Math.max(0, simBossHp - (dmg - absorbed));
            if (hadShield && simBossShield === 0) {
              shieldBroken = true;
            }
          }

          if (simBossHp > 0 && simBossHp <= THOR_BOSS_CONFIG.rageThresholdHp) {
            simBossRage = true;
          }

          setBossShield(simBossShield);
          setBossHp(simBossHp);

          if (shieldBroken) {
            soundEngine.playShieldBreak();
            burstShieldShatter();
            triggerShake();
            spawnBurst('SHATTER!!', '#00f0ff');
          } else if (tmpl.theme === 'thunder' && hitCount > 1 && h === hitCount - 1) {
            spawnBurst('KABOOM!!', '#eab308');
          } else if (isTrueDmg) {
            spawnBurst('PIERCE!!', '#00f0ff');
          } else if (dmg >= 30) {
            spawnBurst(COMIC_WORDS_DAMAGE[stepIndex % COMIC_WORDS_DAMAGE.length], '#ffb703');
          }

          spawnPopup(
            'boss',
            `-${dmg}`,
            tmpl.theme === 'thunder' ? '#eab308' : isTrueDmg ? '#00f0ff' : '#ffb703',
            isTrueDmg ? `${tmpl.name}·穿透` : tmpl.name
          );

          if (simBossHp <= 0) {
            const waveWon = await triggerVictorySequence(true);
            if (waveWon) return;
            const survivor = activeEnemies.find((e) => e.uid !== targetEnemyUid && e.hp > 0);
            if (survivor) {
              simBossHp = survivor.hp;
              simBossShield = survivor.shield;
              simBossFrozen = survivor.frozen;
              simBossFrostImmune = survivor.frostImmune;
            }
          }
          if (hitCount > 1 && h < hitCount - 1) {
            await wait(240);
          }
        }

        await wait(600);
      }

      if (slotsToResolve.length === 0 && flatBonus > 0) {
        const dmg = Math.round(flatBonus * finalMultiplier);
        spawnAttackVfx('flame_blast', '#ff6b00');
        thorControllerRef.current.triggerHit();
        triggerBossHitFlash();
        soundEngine.playBalatroStep(0, false);
        const absorbed = Math.min(simBossShield, dmg);
        simBossShield -= absorbed;
        simBossHp = Math.max(0, simBossHp - (dmg - absorbed));
        setBossShield(simBossShield);
        setBossHp(simBossHp);
        spawnPopup('boss', `-${dmg}`, '#ff6b00', '魂火炙烤');
        await wait(500);
        if (simBossHp <= 0) {
          const waveWon = await triggerVictorySequence(true);
          if (waveWon) return;
          const survivor = activeEnemies.find((e) => e.uid !== targetEnemyUid && e.hp > 0);
          if (survivor) {
            simBossHp = survivor.hp;
            simBossShield = survivor.shield;
            simBossFrozen = survivor.frozen;
            simBossFrostImmune = survivor.frostImmune;
          }
        }
      }

      setActiveSlotIndex(null);
      setServePhase('idle');
    }

    // Move non-exhausted served cards & non-retained hand to discard pile; retain curse_01 (宿醉耳鸣) in hand!
    const servedToDiscard: CardInstance[] = slotsToResolve
      .filter((s) => !s.exhaustOnServe)
      .map((s) => ({ uid: s.uid, templateId: s.templateId }));
    const retainedHand = hand.filter((c) => CARD_TEMPLATES[c.templateId].retain);
    const discardedHand = hand.filter((c) => !CARD_TEMPLATES[c.templateId].retain);
    let endTurnDiscard = [...discardPile, ...servedToDiscard, ...discardedHand];
    let nextDrawAfterBoss = [...drawPile];

    setGlass([]);
    setHand(retainedHand);
    setGlassMultBonus(0);
    setCupBonusFlatDamage(0);
    setDiscardPile(endTurnDiscard);

    const bonusDrawNext = isFullCup ? 1 : 0;
    setNextTurnBonusDraw(bonusDrawNext);

    await wait(320);

    // ==================== ENEMY TURN (PURE 1v1 SANITY GAUGE) ====================
    // Clear previous turn's 【抗寒】 before resolving this Enemy turn
    simBossFrostImmune = false;
    setBossFrostImmune(false);

    const simIsFrenzy = simBossHp > 0 && simBossHp / Math.max(1, activeEnemyConfig.maxHp) <= 0.2;

    // 1. Flame Sanity Mark 【余烬灼心】: burns emberScorchStacks * 3 Sanity at start of enemy turn!
    if (emberScorchStacks > 0 && simBossHp > 0) {
      const scorchDmg = emberScorchStacks * 3;
      simBossHp = Math.max(0, simBossHp - scorchDmg);
      setBossHp(simBossHp);
      soundEngine.playBurnCard();
      spawnPopup('boss', `-${scorchDmg}`, '#fb923c', `余烬灼心 ×${emberScorchStacks}`);
      setCombatLog(`🔥 【余烬灼心】发作：扣除【${activeEnemyConfig.name}】${scorchDmg} 点神智！`);
      await wait(420);
      if (simBossHp <= 0) {
        await triggerVictorySequence(true);
        return;
      }
    }

    // Helper: Enemy shield gain respects <=20% Frenzy (no shield) and Ember Scorch (-30% shield)
    const applyEnemyShieldGain = (rawGain: number): number => {
      if (simIsFrenzy) {
        spawnPopup('boss', '禁盾 (执念狂乱)', '#ef4444', '防御崩解');
        return 0;
      }
      const reduced = emberScorchStacks > 0 ? Math.round(rawGain * 0.7) : rawGain;
      simBossShield += reduced;
      setBossShield(simBossShield);
      return reduced;
    };

    // Rage Awakening passive: +10 Thunder Shield at start of every Thor turn while HP <= 140 (blocked in <=20% Frenzy!)
    if (expeditionAct === 7 && simBossRage && !simIsFrenzy) {
      const gained = applyEnemyShieldGain(THOR_BOSS_CONFIG.rageTurnStartShield);
      if (gained > 0) {
        soundEngine.playShieldGain();
        spawnPopup('boss', `+${gained} 狂暴护盾`, '#b829ff', '半血狂暴觉醒');
        await wait(420);
      }
    }

    const intent = currentIntent;
    const rageDmgMult =
      (expeditionAct === 7 && simBossRage ? THOR_BOSS_CONFIG.rageDamageMult : 1) *
      (simIsFrenzy ? 1.25 : 1) *
      (isBloodlustTriggered ? 1.6 : 1);
    const activeReflect = effectiveReflectRate;
    let permafrostShieldTriggered = false;
    let reflectHitsThisTurn = 0;
    let pendingEnergyDrain = 0;
    let freezeSlot1Next = false;
    let simIceDmgTurn = iceDmgThisTurn;
    let simChilledNoCurse = enemyChilledNoCurseThisTurn;

    // Shared Ice Reflect helper:
    // - Uses pre-hit shield with per-turn multi-hit decay (-15% per subsequent trigger, floor 15%)
    // - Deals 130% shield-break damage against Boss Thunder Shield!
    const applyIceReflectToBoss = (shieldBeforeHit: number) => {
      const thornBonus = frostThorns * 2;
      if ((activeReflect <= 0 || shieldBeforeHit <= 0) && thornBonus <= 0) return;
      if (simPlayerHp <= 0) return;
      const hitReflectRate =
        activeReflect > 0 && shieldBeforeHit > 0
          ? Math.max(0.15, Number((activeReflect - reflectHitsThisTurn * 0.15).toFixed(2)))
          : 0;
      reflectHitsThisTurn += 1;

      const reflectDmg = Math.round(shieldBeforeHit * hitReflectRate) + thornBonus;
      if (reflectDmg <= 0) return;

      spawnAttackVfx('ice_reflect', '#00f0ff');
      thorControllerRef.current.triggerHit();
      triggerBossHitFlash();
      soundEngine.playIceReflect();

      const hadBossShield = simBossShield > 0;
      let hpDmg = reflectDmg;
      let shieldStripped = 0;

      if (hadBossShield) {
        // 130% shield-break specialization against Boss Thunder Shield
        const bonusShieldDmg = Math.round(reflectDmg * 1.3);
        shieldStripped = Math.min(simBossShield, bonusShieldDmg);
        simBossShield -= shieldStripped;
        hpDmg = Math.max(0, reflectDmg - Math.ceil(shieldStripped / 1.3));
      }

      simBossHp = Math.max(0, simBossHp - hpDmg);
      setBossShield(simBossShield);
      setBossHp(simBossHp);

      if (hadBossShield) {
        soundEngine.playShieldBreak();
        burstShieldShatter();
        triggerShake();
        spawnBurst('SHATTER!!', '#00f0ff', 52, 24);
      }

      const totalShown = shieldStripped + hpDmg;
      simIceDmgTurn += totalShown;
      setIceDmgThisTurn(simIceDmgTurn);
      if (simIceDmgTurn >= 15 && !simChilledNoCurse) {
        simChilledNoCurse = true;
        setEnemyChilledNoCurseThisTurn(true);
        spawnPopup('boss', '❄ 寒意凝滞!', '#38bdf8', '跳过本回合洗入诅咒');
      }
      setCombatLog(
        `你触发【寒冰反震】(${Math.round(hitReflectRate * 100)}%)：对${activeEnemyConfig.name}反弹 ${totalShown} 点伤害${hadBossShield ? '（130%破盾）' : ''}！`
      );
      spawnPopup(
        'boss',
        `-${totalShown}`,
        '#00f0ff',
        hadBossShield
          ? `寒冰反震${Math.round(hitReflectRate * 100)}%·130%破盾!`
          : `寒冰反震${Math.round(hitReflectRate * 100)}%`
      );
    };

    if (enemyInterruptedThisTurn) {
      // 【理智震荡 · 灌醒打断】: Cancels enemy's entire turn!
      soundEngine.playShieldBreak();
      spawnPopup('boss', '⚡ 已灌醒打断!', '#fbbf24', '本回合行动取消');
      setCombatLog(`💥 【${activeEnemyConfig.name}】处于【理智震荡】状态，本回合行动被彻底打断！`);
      await wait(750);
    } else if (isCupSnatcherTriggered && glass.length > 0) {
      // Reactive AI 【贪杯抢饮】: Snatches un-emptied 2/3 cup, clears mult, heals +15 Sanity!
      setBossAttacking(true);
      soundEngine.playGlassShake();
      simBossHp = Math.min(activeEnemyConfig.maxHp, simBossHp + 15);
      setBossHp(simBossHp);
      setGlassMultBonus(0);
      spawnPopup('boss', '+15 神智', '#fbbf24', '🍺 贪杯抢饮·偷喝残酒!');
      setCombatLog(`🍺 【${activeEnemyConfig.name}】触发【贪杯抢饮】：夺走未喝完残酒，清空杯中倍率并回复 +15 点神智！`);
      await wait(750);
      setBossAttacking(false);
    } else if (simBossFrozen && intent.type !== 'shield_charge') {
      // Frozen skips attack turn, then grants 1 turn of 【抗寒】
      setBossFrozen(false);
      simBossFrozen = false;
      simBossFrostImmune = true;
      setBossFrostImmune(true);
      soundEngine.playIceReflect();
      spawnBurst('FROZEN!!', '#00f0ff', 50, 26);
      spawnPopup('boss', '冰封跳过!', '#00f0ff', '解除后获得【抗寒】');
      setCombatLog('❄ 雷神心魔被冻结跳过本回合！解除后获得 1 回合【抗寒】免疫连续冻结。');
      await wait(850);
    } else if (intent.type === 'shield_charge') {
      // Turn C: 蓄力聚雷 -> +15 Thunder Shield & purify freeze, no attack!
      const wasFrozen = simBossFrozen;
      if (wasFrozen) {
        simBossFrozen = false;
        setBossFrozen(false);
        simBossFrostImmune = true;
        setBossFrostImmune(true);
      }
      const gain = intent.shieldGain ?? 15;
      let healApplied = 0;
      if (intent.healAmount && intent.healAmount > 0) {
        healApplied = burnedCount > 0 ? Math.round(intent.healAmount * 0.5) : intent.healAmount;
        simBossHp = Math.min(activeEnemyConfig.maxHp, simBossHp + healApplied);
        setBossHp(simBossHp);
      }
      if (intent.gainFrenzy && intent.gainFrenzy > 0 && targetEnemyUid) {
        setActiveEnemies((prev) =>
          prev.map((e) =>
            e.uid === targetEnemyUid ? { ...e, frenzyStacks: e.frenzyStacks + intent.gainFrenzy! } : e
          )
        );
      }
      setCombatLog(
        wasFrozen
          ? `${activeEnemyConfig.name}发动【${intent.name}】净化了冻结！获得 +${gain} 盾与【抗寒】！`
          : `${activeEnemyConfig.name}行动：【${intent.name}】获得 +${gain} 盾${healApplied > 0 ? `并回复 +${healApplied} HP` : ''}${intent.gainFrenzy ? '且获得 1 层【狂热】' : ''}！`
      );
      setBossAttacking(true);
      thorControllerRef.current.triggerChargeRoar();
      soundEngine.playShieldGain();
      const actualGain = applyEnemyShieldGain(gain);
      spawnPopup(
        'boss',
        healApplied > 0 ? `+${healApplied} 神智 / +${actualGain} 盾` : actualGain > 0 ? `+${actualGain} 护盾` : '禁盾!',
        '#00f0ff',
        wasFrozen ? '净化冻结 · 获得抗寒!' : intent.name
      );
      await wait(950);
      setBossAttacking(false);
    } else if (intent.type === 'multi_attack') {
      // Multi-attack: respects 【神经麻痹】 (-1 hit, min 1)
      const dmgPerHit = Math.round((intent.damagePerHit ?? 6) * rageDmgMult);
      const hitCount = Math.max(1, (intent.hits ?? 3) - (enemyParalyzedNextTurn ? 1 : 0));
      setCombatLog(
        `敌方行动：【${intent.name}】${dmgPerHit} × ${hitCount}${
          intent.shufflesDregs ? '，并洗入 1 张【浊酒残渣】！' : '！'
        }`
      );

      for (let h = 0; h < hitCount; h++) {
        if (simPlayerHp <= 0 || simBossHp <= 0) break;
        setBossAttacking(true);
        thorControllerRef.current.triggerChargeRoar();
        spawnAttackVfx('boss_hammer', '#ff6b00');
        soundEngine.playBossHit(false);
        triggerShake();

        // 【极寒永冻】Synergy: +4 shield on first incoming hit each turn!
        if (ritualMods.synergyId === 'permafrost' && !permafrostShieldTriggered) {
          permafrostShieldTriggered = true;
          simPlayerShield += 4;
          spawnPopup('player', '+4 护盾', '#38bdf8', '共鸣·极寒永冻');
        }

        const shieldBeforeHit = simPlayerShield;
        const blocked = Math.min(simPlayerShield, dmgPerHit);
        simPlayerShield -= blocked;
        const hpLoss = dmgPerHit - blocked;
        simPlayerHp = Math.max(0, simPlayerHp - hpLoss);
        setPlayerShield(simPlayerShield);
        setPlayerHp(simPlayerHp);

        if (hpLoss > 0) {
          spawnPopup('player', `-${hpLoss} HP`, '#ff1e56', intent.name);
        } else {
          spawnPopup('player', `格挡 ${blocked}`, '#00f0ff', intent.name);
        }

        await wait(240);
        setBossAttacking(false);

        applyIceReflectToBoss(shieldBeforeHit);

        await wait(300);
        if (simBossHp <= 0 || simPlayerHp <= 0) break;
      }

      // Shuffle 1 【浊酒残渣】 & Phase 2 Curse (skipped if 【寒意凝滞】 triggered!)
      if (!simChilledNoCurse) {
        if (intent.shufflesDregs) {
          nextDrawAfterBoss = shuffleArray([...nextDrawAfterBoss, createCardInstance('card_dregs')]);
          spawnPopup('player', '+1 浊酒残渣', '#a855f7', '洗入抽牌堆');
        }
        if (expeditionAct === 7 && simBossRage) {
          const rageCurseId: CardTemplateId = Math.random() < 0.5 ? 'curse_02' : 'curse_03';
          nextDrawAfterBoss = shuffleArray([...nextDrawAfterBoss, createCardInstance(rageCurseId)]);
          spawnPopup(
            'player',
            `+1 ${CARD_TEMPLATES[rageCurseId].name}`,
            '#dc2626',
            '二阶段诅咒洗入抽牌堆'
          );
        }
      } else if (intent.shufflesDregs || (expeditionAct === 7 && simBossRage)) {
        spawnPopup('boss', '❄ 凝滞禁诅咒', '#38bdf8', '寒意凝滞生效');
      }

      if (simBossHp <= 0) {
        const waveWon = await triggerVictorySequence(true);
        if (waveWon) return;
      }
      if (simPlayerHp <= 0) {
        setAct('defeat');
        isResolvingRef.current = false;
        setIsResolving(false);
        return;
      }
    } else {
      // Heavy / Special Attack (Thor Turn B or Mob Special Attack)
      const dmg = Math.round((intent.damagePerHit ?? 16) * rageDmgMult);
      setCombatLog(`${activeEnemyConfig.name}行动：【${intent.name}】！`);

      thorControllerRef.current.triggerChargeRoar();
      setBossAttacking(true);
      await wait(380);

      setWhiteFlash(true);
      setTimeout(() => setWhiteFlash(false), 160);

      spawnAttackVfx('boss_ragnarok', '#ff1e56');
      soundEngine.playBossHit(true);
      triggerShake();
      spawnBurst('KRAKOOM!!', '#ff1e56', 44, 46);

      const shieldBeforeHit = simPlayerShield;
      if (intent.stealShieldMax && simPlayerShield > 0) {
        // 锈甲矮人酒鬼: steals up to 8 shield from player and adds to self!
        const stolen = Math.min(simPlayerShield, intent.stealShieldMax);
        simPlayerShield -= stolen;
        simBossShield += stolen;
        setPlayerShield(simPlayerShield);
        setBossShield(simBossShield);
        spawnPopup('player', `-${stolen} 被窃盾`, '#38bdf8', intent.name);
        spawnPopup('boss', `+${stolen} 窃取护盾`, '#38bdf8', '铁锤攫盾');
      } else {
        const blocked = Math.min(simPlayerShield, dmg);
        simPlayerShield -= blocked;
        const hpLoss = dmg - blocked;
        simPlayerHp = Math.max(0, simPlayerHp - hpLoss);
        setPlayerShield(simPlayerShield);
        setPlayerHp(simPlayerHp);

        if (hpLoss > 0) {
          spawnPopup('player', `-${hpLoss} HP`, '#ff1e56', intent.name);
        } else {
          spawnPopup('player', `完美格挡 ${blocked}`, '#00f0ff', intent.name);
        }
      }

      await wait(240);
      setBossAttacking(false);

      applyIceReflectToBoss(shieldBeforeHit);

      // Mob special debuffs & curse shuffles
      if (intent.energyDrainNextTurn) {
        pendingEnergyDrain += intent.energyDrainNextTurn;
        spawnPopup('player', `下回合精力 -${intent.energyDrainNextTurn}`, '#a855f7', '幽灯吸魂');
      }
      if (intent.freezeGlassSlot1) {
        freezeSlot1Next = true;
        spawnPopup('glass', '第1格冰封!', '#38bdf8', '下回合第2张即满溢');
      }
      if (!simChilledNoCurse) {
        if (intent.shufflesDregs) {
          nextDrawAfterBoss = shuffleArray([...nextDrawAfterBoss, createCardInstance('card_dregs')]);
          spawnPopup('player', '+1 浊酒残渣', '#a855f7', '洗入抽牌堆');
        }
        if (intent.shufflesCurse === 'curse_01') {
          endTurnDiscard = [...endTurnDiscard, createCardInstance('curse_01')];
          setDiscardPile(endTurnDiscard);
          spawnPopup('player', '+1 宿醉耳鸣', '#a855f7', '洗入弃牌堆');
        } else if (intent.shufflesCurse === 'curse_02' || intent.shufflesCurse === 'curse_03') {
          const cId = intent.shufflesCurse;
          nextDrawAfterBoss = shuffleArray([...nextDrawAfterBoss, createCardInstance(cId)]);
          spawnPopup('player', `+1 ${CARD_TEMPLATES[cId].name}`, '#dc2626', '洗入抽牌堆');
        }
      } else if (intent.shufflesDregs || intent.shufflesCurse) {
        spawnPopup('boss', '❄ 凝滞禁诅咒', '#38bdf8', '寒意凝滞生效');
      }

      await wait(420);

      if (simBossHp <= 0) {
        const waveWon = await triggerVictorySequence(true);
        if (waveWon) return;
      }
      if (simPlayerHp <= 0) {
        setAct('defeat');
        isResolvingRef.current = false;
        setIsResolving(false);
        return;
      }
    }

    // ==================== BACK TO PLAYER TURN ====================
    setIsDemonPhase(false);

    // Emit standardized onTurnEnd & onTurnStart hooks via CombatEventBus (aggregates all Relic/Catalyst retain & draw!)
    corkscrewUsedRef.current = false;
    const endFx = eventBusRef.current.emitTurnEnd(
      buildHookState({ playerShield: simPlayerShield, soulFire: activeSoulFire })
    );
    const totalRetainRate = Math.min(0.85, endFx.extraShieldRetainRate);
    const retainedShield =
      totalRetainRate > 0 ? Math.round(simPlayerShield * totalRetainRate) : 0;
    const decayedSoulFire = Math.max(0, activeSoulFire - 1);

    const startFx = eventBusRef.current.emitTurnStart(
      buildHookState({ turn: turn + 1, playerShield: retainedShield, soulFire: decayedSoulFire })
    );
    if (startFx.dealTargetPierceDmg > 0) {
      setBossHp((hp) => Math.max(0, hp - startFx.dealTargetPierceDmg));
    }
    for (const pop of startFx.popups) {
      spawnPopup(pop.target, pop.text, pop.color, pop.subtext);
    }

    setPlayerShield(retainedShield);
    setSoulFireStacks(decayedSoulFire);
    setReflectTurns(Math.max(0, simReflectTurns - 1));
    setNextTurnEnergyDrain(pendingEnergyDrain);
    setGlassSlot1FrozenThisTurn(freezeSlot1Next);
    setEnergy(Math.max(1, BASE_ENERGY + eventBonuses.extraMaxEnergy - pendingEnergyDrain));
    setFilterCountThisTurn(0);
    setCardsPlayedThisTurn(0);
    setZeroCostPlayedThisTurn(0);
    setOverloadImmuneThisTurn(false);
    setStormOverloadUsedThisTurn(false);
    setChaosDiscountUsedThisTurn(false);
    setCrispBoostActive(false);
    setOverflowTriggeredThisTurn(false);
    setTotalCupCardsThisTurn(0);
    setEnemyInterruptedThisTurn(false);
    setEnemyVulnerableThisTurn(false);
    setThunderHitsThisTurn(0);
    setEnemyParalyzedNextTurn(false);
    setIceDmgThisTurn(0);
    setEnemyChilledNoCurseThisTurn(false);
    setOpsPlayedThisTurn(0);

    const tinnitusDrawPenalty = retainedHand.filter((c) => c.templateId === 'curse_01').length;
    const passiveDrawBonus = startFx.drawCards;
    const drawCount = Math.max(
      1,
      BASE_DRAW + bonusDrawNext + passiveDrawBonus - tinnitusDrawPenalty
    );
    const nextTurnCards = drawCardsFromPiles(
      drawCount,
      retainedHand,
      nextDrawAfterBoss,
      endTurnDiscard
    );
    soundEngine.playCardDraw();
    setHand(nextTurnCards.nextHand);
    setDrawPile(nextTurnCards.nextDraw);
    setDiscardPile(nextTurnCards.nextDiscard);
    setNextTurnBonusDraw(0);

    if (nextTurnCards.toxinTriggers > 0) {
      const toxinDmg = nextTurnCards.toxinTriggers * 3;
      simPlayerHp = Math.max(0, simPlayerHp - toxinDmg);
      setPlayerHp(simPlayerHp);
      setBurnedCount((b) => b + nextTurnCards.toxinTriggers);
      spawnPopup('player', `-${toxinDmg} HP`, '#a855f7', '雷毒反噬·抽牌触发');
      if (simPlayerHp <= 0) {
        setAct('defeat');
        isResolvingRef.current = false;
        setIsResolving(false);
        return;
      }
    }

    const nextTurnNum = turn + 1;
    setTurn(nextTurnNum);
    setCombatLog(
      `第 ${nextTurnNum} 回合！抽 ${nextTurnCards.nextHand.length} 张牌` +
        (bonusDrawNext > 0 ? '（满杯+1）' : '') +
        (retainedShield > 0 ? `，保留 ${retainedShield} 盾` : '') +
        (activeSoulFire > 0 ? `，魂火衰减至 ${decayedSoulFire} 层` : '')
    );

    isResolvingRef.current = false;
    setIsResolving(false);
  }, [
    act,
    bossFrostImmune,
    bossFrozen,
    bossHp,
    bossRageActive,
    bossShield,
    burnedCount,
    cardsPlayedThisTurn,
    cupBonusFlatDamage,
    discardPile,
    drawPile,
    glass,
    glassMultBonus,
    hand,
    pendingHandAction,
    permanentMult,
    playerHp,
    playerShield,
    reflectTurns,
    ritualMods,
    soulFireStacks,
    spawnAttackVfx,
    spawnBurst,
    spawnPopup,
    triggerBossHitFlash,
    triggerShake,
    triggerVictorySequence,
    turn,
    wait,
  ]);

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
    if (!next) soundEngine.playButtonClick();
  };

  return (
    <div
      className={`min-h-screen w-full bg-[#07040e] text-white transition-all ${
        act === 'victory_flash' ? 'victory-invert' : ''
      }`}
    >
      <RulesTooltip
        speed={speed}
        onToggleSpeed={() => setSpeed((s) => (s === 1 ? 2 : 1))}
        muted={muted}
        onToggleMute={handleToggleMute}
      />

      <ComicOverlay
        bursts={bursts}
        popups={popups}
        victoryFlash={act === 'victory_flash'}
      />

      <CombatVfxLayer effects={attackVfx} />

      <AnimatePresence>
        {whiteFlash && (
          <motion.div
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none fixed inset-0 z-[55] bg-white"
          />
        )}
      </AnimatePresence>

      <BattleVideoOverlay
        activeVideo={activeVideo}
        onComplete={handleVideoComplete}
      />

      {act === 'title' && (
        <StartScreen thorUnlocked={thorUnlocked} meta={meta} onEnterTavern={handleEnterTavern} />
      )}

      {(act === 'dialogue' ||
        act === 'pre_brewing' ||
        act === 'summon_demon' ||
        act === 'combat' ||
        act === 'card_draft' ||
        act === 'tavern_event' ||
        act === 'victory_flash' ||
        act === 'victory_comic' ||
        act === 'defeat') && (
        <motion.div
          animate={
            screenShake
              ? { x: [-6, 7, -5, 5, 0], y: [4, -4, 3, -3, 0] }
              : { x: 0, y: 0 }
          }
          transition={{ duration: 0.22 }}
          className="relative w-screen h-screen overflow-hidden select-none"
        >
          {/* Z-0: Fullscreen Tavern Background */}
          <TavernBackdrop />

          {/* Z-1: Pure 1v1 Seated Character Stage (Act 1-5 = Single Mob Opponent; Events = Quiet Bar; Act 7 = Thor!) */}
          <SeatedBossStage
            character={
              act === 'card_draft' || act === 'tavern_event'
                ? 'none'
                : expeditionAct === 7
                ? 'thor'
                : act === 'combat' || act === 'defeat'
                ? 'mobs'
                : 'berserker'
            }
            enemies={activeEnemies}
            controller={thorControllerRef.current}
            watchCup={watchCupActive}
            showDemon={
              act === 'combat' ||
              act === 'victory_flash' ||
              act === 'defeat' ||
              (act === 'summon_demon' && summonDemonVisible)
            }
            isRage={(expeditionAct === 7 && bossRageActive && act !== 'victory_comic') || isSanityFrenzy}
            isAttacking={bossAttacking}
            hitFlash={bossHitFlash}
            isFrozen={bossFrozen}
          />

          {/* Z-2 SHARED BLEND LAYER: Wooden Bar Countertop + Grounded Props */}
          <div className="fixed inset-0 z-20 pointer-events-none">
            <BarCounterSurface />

            {(act === 'combat' || act === 'victory_flash' || act === 'defeat') && (
              <>
                <div className="absolute left-[2.5%] md:left-[5%] bottom-[38%]">
                  <BarPropsLeft
                    recipe={ritualRecipe}
                    mods={ritualMods}
                    filterCountThisTurn={filterCountThisTurn}
                    playerHp={playerHp}
                    isFilterMode={pendingHandAction === 'filter'}
                    disabled={isResolving || (pendingHandAction !== null && pendingHandAction !== 'filter')}
                    hasHandCards={hand.length > 0}
                    onStartFilter={() => {
                      setPendingHandAction('filter');
                      setCombatLog(
                        filterCountThisTurn === 0
                          ? '🗑 废液桶：点击或拖拽 1 张手牌免费丢弃并重抽 1 张！'
                          : '🗑 废液桶：点击或拖拽 1 张手牌（消耗 3 HP）丢弃并重抽 1 张！'
                      );
                    }}
                    onCancelFilter={() => setPendingHandAction(null)}
                    onDropFilterCard={handleDirectDropFilterCard}
                  />
                </div>

                <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-[38%]">
                  <SoulGlass
                    slots={glass}
                    preview={glassPreview}
                    hoverForecast={hoverForecast}
                    incomingEnemyDamage={incomingEnemyDamage}
                    currentPlayerShield={playerShield}
                    targetTotalEhp={bossHp + bossShield}
                    activeBuffChips={activeBuffChips}
                    activeSlotIndex={activeSlotIndex}
                    servePhase={servePhase}
                    mixFx={mixFx}
                    hoveredCard={hoveredHandCard}
                    canDrop={!isResolving && pendingHandAction === null}
                    canWithdraw={!isResolving && pendingHandAction === null}
                    onDropCard={handlePlayCard}
                    onWithdrawSlot={handleWithdrawSlot}
                  />
                </div>

                {/* Right Painted Brass Bell Integrated 【递酒结算】 Interactive Hitbox */}
                <div className="pointer-events-auto absolute right-[0.5%] md:right-[1.5%] bottom-[33%]">
                  <motion.button
                    type="button"
                    whileHover={!isResolving && pendingHandAction === null ? { scale: 1.05 } : undefined}
                    whileTap={!isResolving && pendingHandAction === null ? { scale: 0.94, y: 3 } : undefined}
                    disabled={isResolving || pendingHandAction !== null}
                    onClick={handleServeDrink}
                    title={
                      glass.length === 0
                        ? '敲响吧台黄铜铃：空杯结束本回合'
                        : glass.length === 3
                        ? '敲响吧台黄铜铃：满杯递酒结算（下回合抽牌 +1）'
                        : `敲响吧台黄铜铃：递出 ${glass.length} 格调酒结算`
                    }
                    className={`group relative w-[124px] md:w-[138px] h-[118px] md:h-[128px] flex flex-col items-center justify-end bg-transparent border-0 p-0 focus:outline-none ${
                      isResolving || pendingHandAction !== null
                        ? 'opacity-50 cursor-not-allowed'
                        : 'cursor-pointer'
                    }`}
                  >
                    {/* Warm Candle-Gold Pulsing Halo Over the Painted Brass Bell When Ready */}
                    {glass.length > 0 && !isResolving && (
                      <motion.div
                        animate={{
                          opacity: glass.length === 3 ? [0.45, 0.85, 0.45] : [0.25, 0.55, 0.25],
                          scale: [0.96, 1.05, 0.96],
                        }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute inset-x-1 top-1 bottom-6 rounded-full"
                        style={{
                          background:
                            glass.length === 3
                              ? 'radial-gradient(circle, rgba(255,214,70,0.65) 0%, rgba(255,140,0,0.28) 52%, transparent 74%)'
                              : 'radial-gradient(circle, rgba(255,183,3,0.48) 0%, rgba(217,119,6,0.18) 52%, transparent 74%)',
                        }}
                      />
                    )}

                    {/* Subtle Hover Ring Framing the Bell Dome */}
                    <div
                      className={`pointer-events-none absolute inset-x-3 top-2 bottom-7 rounded-full border-2 border-dashed transition-opacity ${
                        glass.length > 0
                          ? 'border-[#ffe066]/75 opacity-80 group-hover:opacity-100'
                          : 'border-[#d6cbb5]/45 opacity-0 group-hover:opacity-90'
                      }`}
                    />

                    {/* Crimson Wax Seal Crest on Bell Crown When >= 1 Card Loaded */}
                    {glass.length > 0 && !isResolving && (
                      <span className="pointer-events-none absolute top-0 right-3 w-6 h-6 rounded-full bg-gradient-to-br from-[#dc2626] via-[#991b1b] to-[#450a0a] border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] flex items-center justify-center text-[10px] font-black text-[#fde68a]">
                        ✦
                      </span>
                    )}

                    {/* Compact Riveted Brass/Parchment Nameplate Pinned to Bell Base */}
                    <div
                      className={`relative z-10 w-full px-2 py-1 border-[2.5px] border-[#09090b] flex flex-col items-center transition-all ${
                        glass.length === 0
                          ? 'bg-[#1c1917]/95 text-[#d6cbb5] shadow-[3px_3px_0px_#09090b] group-hover:bg-[#292524]'
                          : glass.length === 3
                          ? 'bg-gradient-to-b from-[#ffe066] via-[#d99b26] to-[#854d0e] text-[#09090b] shadow-[0_0_20px_rgba(255,183,3,0.65),3px_4px_0px_#09090b]'
                          : 'bg-gradient-to-b from-[#f5d061] via-[#c28822] to-[#78350f] text-[#09090b] shadow-[0_0_14px_rgba(255,183,3,0.45),3px_4px_0px_#09090b]'
                      }`}
                      style={{ borderRadius: '2px 5px 3px 4px' }}
                    >
                      <span className="flex items-center gap-1 font-calligraphy font-black text-xs md:text-sm leading-tight">
                        <Bell className="w-3.5 h-3.5 stroke-[3]" />
                        递酒结算
                      </span>
                      <span
                        className={`mt-0.5 text-[9px] font-black px-1.5 py-0.2 border border-[#09090b] whitespace-nowrap ${
                          glass.length === 0
                            ? 'bg-[#09090b] text-stone-400'
                            : glass.length === 3
                            ? 'bg-[#09090b] text-[#ffe066]'
                            : 'bg-[#09090b]/90 text-[#d6cbb5]'
                        }`}
                      >
                        {glass.length === 0
                          ? '空杯结束回合'
                          : glass.length === 3
                          ? '⚡ 满杯 · 下回合+1抽'
                          : `摇铃结算 ${glass.length} 格`}
                      </span>
                    </div>
                  </motion.button>
                </div>
              </>
            )}
          </div>

          {/* PHASE_INTRO_DIALOGUE: Act 1 = Berserker Revenant; Act 7 = Drunk Thor Dialogue -> Intro Video -> Summon Demon */}
          {act === 'dialogue' && (
            <OpeningDialogueBox
              character={expeditionAct === 7 ? 'thor' : 'berserker'}
              onFinishDialogue={() => {
                if (expeditionAct < 7) {
                  setAct('pre_brewing');
                } else {
                  void (async () => {
                    if (!thorIntroPlayedRef.current) {
                      thorIntroPlayedRef.current = true;
                      await playVideoIfAvailable('introTransform');
                    }
                    beginCombatStage(7, ritualRecipe, runDeckTemplates, playerHp, relics, eventBonuses, defeatedEnemyIds);
                  })();
                }
              }}
            />
          )}

          {/* PHASE_PRE_BREWING: Pre-Battle Enchanted Brewing Workbench + Bar Hidden Locker */}
          {act === 'pre_brewing' && (
            <PreBrewingTable
              initialRecipe={ritualRecipe}
              meta={meta}
              onConfirmRitual={handleConfirmRitual}
            />
          )}

          {/* PHASE_SUMMON_DEMON: ~2.5s Enchanted Drink Serving -> Storm Demon Awakening */}
          {act === 'summon_demon' && (
            <SummonDemonOverlay
              recipe={ritualRecipe}
              mods={ritualMods}
              onThorDrink={handleSummonThorDrink}
              onDemonManifest={handleSummonDemonManifest}
              onComplete={handleSummonComplete}
            />
          )}

          {/* POST-WAVE 1 CARD DRAFT (3 选 1) */}
          {act === 'card_draft' && (
            <CardDraftModal
              sparkId={ritualRecipe.spark}
              onPickCard={handlePickDraftCard}
              onSkipAndHeal={handleSkipDraftHeal}
            />
          )}

          {/* 8-EVENT NON-REPEATING RANDOM TAVERN EVENTS (Acts 2, 4, 6) */}
          {act === 'tavern_event' && (
            <TavernEventModal
              eventId={activeEventId}
              eventNumber={expeditionAct === 2 ? 1 : expeditionAct === 4 ? 2 : 3}
              currentHp={playerHp}
              maxHp={maxPlayerHp}
              runDeck={runDeckTemplates}
              currentRecipe={ritualRecipe}
              unlockedIngredients={meta.unlockedIngredients}
              ownedRelics={relics}
              onResolveEvent={handleResolveTavernEvent}
            />
          )}

          {/* PHASE_COMBAT: Combat HUD, 7-Node Expedition Ruler & Hand */}
          {(act === 'combat' || act === 'victory_flash' || act === 'defeat') && (
            <>
              <RunProgressBar
                expeditionAct={expeditionAct}
                synergyId={ritualMods.synergyId}
                relics={relics}
              />

              <BattleLogPanel entries={combatHistory} currentTurn={turn} />

              <BossHudHeader
                enemyName={activeEnemyConfig.name}
                showRageMarker={expeditionAct === 7}
                hp={bossHp}
                maxHp={activeEnemyConfig.maxHp}
                shield={bossShield}
                intent={currentIntent}
                turn={turn}
                isRage={expeditionAct === 7 && bossRageActive}
                isFrozen={bossFrozen}
                isFrostImmune={bossFrostImmune}
                ritualDebuffs={expeditionAct === 7 ? ritualMods.bossDebuffTags : []}
                turn1BaseDmg={ritualMods.bossTurn1DamagePerHit}
                sanity={{
                  sanityTicks: currentSanityTicks,
                  crossedTicks: crossedSanityTicks,
                  isInterrupted: enemyInterruptedThisTurn,
                  isVulnerable: enemyVulnerableThisTurn,
                  isFrenzy: isSanityFrenzy,
                  thunderHitsThisTurn,
                  isParalyzedNextTurn: enemyParalyzedNextTurn,
                  iceDmgThisTurn,
                  isChilledNoCurse: enemyChilledNoCurseThisTurn,
                  emberScorchStacks,
                  reactiveAlert,
                }}
              />

              <AnimatePresence>
                {pendingHandAction && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="fixed bottom-[232px] left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 bg-[#ff1e56] text-white border-[3px] border-black shadow-comic font-black text-xs md:text-sm whitespace-nowrap"
                  >
                    {pendingHandAction === 'burn_one' &&
                      '🔥 请点击 1 张手牌进行焚烧（恢复 +1 精力）'}
                    {pendingHandAction === 'put_on_deck_top' &&
                      '🃏 请点击 1 张手牌放回抽牌堆顶'}
                    {pendingHandAction === 'copy_card' &&
                      '🪞 虹桥折光镜：请点击 1 张手牌生成 -1 费【消耗】复制牌'}
                    {pendingHandAction === 'filter' &&
                      (filterCountThisTurn === 0
                        ? '🗑 废液桶：点击 1 张手牌免费重抽'
                        : '🗑 废液桶：点击 1 张手牌（消耗 3 HP）重抽')}
                  </motion.div>
                )}
              </AnimatePresence>

              <HandArcContainer
                hand={hand}
                energy={energy}
                glassCount={glass.length}
                isResolving={isResolving}
                pendingHandAction={pendingHandAction}
                getEffectiveCost={getEffectiveCost}
                hoverForecastTag={hoverForecast?.summaryTag ?? null}
                onHoverCardChange={setHoveredHandCard}
                onPlayCard={handlePlayCard}
              />

              {/* Bottom Woodcut Ink HUD Bar: Jagged Cinnabar HP + Hex Norse Rune Energy Tokens */}
              <div className="fixed inset-x-0 bottom-2 z-40 flex justify-center px-3 pointer-events-none">
                <div className="pointer-events-auto ink-panel flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-1.5 max-w-[96vw] text-[11px] font-black">
                  <div className="flex items-center gap-2.5">
                    {/* Player Barrier HP: Jagged Cinnabar Ink Trough */}
                    <div className="flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-[#dc2626] fill-[#dc2626]" />
                      <span className="text-[#d6cbb5] font-calligraphy">结界</span>
                      <div className="w-20 h-4 bg-[#09090b] border-[2px] border-[#09090b] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] overflow-hidden relative">
                        <motion.div
                          className="h-full ink-fill-jagged bg-gradient-to-r from-[#7f1d1d] via-[#b91c1c] to-[#ef4444]"
                          initial={false}
                          animate={{ width: `${Math.min(100, (playerHp / maxPlayerHp) * 100)}%` }}
                        />
                        <span className="ink-num absolute inset-0 flex items-center justify-center text-[10px] text-[#f5efe6]">
                          {playerHp}/{maxPlayerHp}
                        </span>
                      </div>
                    </div>

                    {/* Player Shield */}
                    <div className="flex items-center gap-1 text-[#38bdf8]">
                      <Shield className="w-3.5 h-3.5" />
                      <span className="ink-num text-xs">{playerShield}</span>
                      {effectiveReflectRate > 0 && (
                        <span className="flex items-center gap-0.5 text-[9px] bg-[#082f49] border-[2px] border-[#09090b] text-[#7dd3fc] px-1 py-0.5">
                          <Snowflake className="w-2.5 h-2.5" />
                          反震{Math.round(effectiveReflectRate * 100)}%
                          {reflectTurns > 0 ? `(${reflectTurns}回合)` : ''}
                        </span>
                      )}
                    </div>

                    {/* Hexagonal Norse Rune Brass/Iron Energy Tokens (Matches Card Art Cost Badge!) */}
                    <div
                      title={
                        alcoholOverloadActive
                          ? `酒精度过载：本回合第 ${ritualMods.overloadThreshold + 1} 张起 0 费卡消耗临时 +1！`
                          : `当前精力 ${energy}/${turnMaxEnergy}`
                      }
                      className={`flex items-center gap-1 px-1.5 py-0.5 border-[2px] border-[#09090b] transition-all ${
                        alcoholOverloadActive
                          ? 'bg-[#450a0a] shadow-[0_0_12px_rgba(220,38,38,0.75)]'
                          : 'bg-[#0f0c0a]'
                      }`}
                    >
                      {(['ᚠ', 'ᚦ', 'ᚨ', 'ᚱ'] as const).slice(0, turnMaxEnergy).map((rune, idx) => {
                        const filled = idx < energy;
                        return (
                          <span
                            key={rune}
                            className={`hex-rune-token w-5 h-5 flex items-center justify-center text-[11px] font-black transition-all ${
                              filled
                                ? alcoholOverloadActive
                                  ? 'bg-gradient-to-b from-[#fca5a5] via-[#dc2626] to-[#7f1d1d] text-[#09090b]'
                                  : 'bg-gradient-to-b from-[#ffe066] via-[#d99b26] to-[#78350f] text-[#09090b]'
                                : 'bg-[#1c1917] text-stone-600 opacity-45 scale-90'
                            }`}
                          >
                            {rune}
                          </span>
                        );
                      })}
                      <span className="ink-num text-[11px] text-[#ffb703] ml-0.5">
                        {energy}/{turnMaxEnergy}
                      </span>
                    </div>

                    {alcoholOverloadActive && (
                      <span
                        title={`酒精度过载：本回合第 ${ritualMods.overloadThreshold + 1} 张起 0 费卡消耗临时 +1`}
                        className="flex items-center gap-0.5 text-[9px] bg-[#991b1b] text-[#fde68a] border-[2px] border-[#09090b] px-1.5 py-0.5 shadow-[2px_2px_0px_#09090b]"
                      >
                        <AlertTriangle className="w-2.5 h-2.5" /> 过载(0费+1)
                      </span>
                    )}

                    {soulFireStacks > 0 && (
                      <div className="flex items-center gap-0.5 text-[#fb923c] bg-[#2a1208] border-[2px] border-[#09090b] px-1.5 py-0.5 text-[10px]">
                        <Flame className="w-3 h-3" /> 魂火 {soulFireStacks}/{MAX_SOUL_FIRE} (+
                        {Math.round(soulFireStacks * ritualMods.soulFirePerStackBonus * 100)}%)
                      </div>
                    )}

                    {omniscienceStacks > 0 && (
                      <span className="bg-[#3b0764] text-[#e9d5ff] border-[2px] border-[#09090b] px-1.5 py-0.5 text-[10px] font-black">
                        👁 全知 ×{omniscienceStacks}
                      </span>
                    )}

                    {frostThorns > 0 && (
                      <span className="bg-[#0e7490] text-[#cffafe] border-[2px] border-[#09090b] px-1.5 py-0.5 text-[10px] font-black">
                        ❄ 寒霜荆棘 ×{frostThorns}
                      </span>
                    )}
                    {crispBoostActive && (
                      <span className="bg-[#14532d] text-[#bbf7d0] border-[2px] border-[#09090b] px-1.5 py-0.5 text-[10px] font-black">
                        ✦ 清冽增幅 +4
                      </span>
                    )}
                  </div>

                  <span className="hidden xl:inline text-[10px] font-bold text-[#d6cbb5]/80 truncate max-w-[260px]">
                    {combatLog}
                  </span>

                  <div className="flex items-center gap-2 border-l-2 border-[#09090b] pl-2.5">
                    <span title="抽牌堆" className="flex items-center gap-1 text-[#38bdf8]">
                      <Layers className="w-3.5 h-3.5" />
                      <span className="ink-num">{drawPile.length}</span>
                    </span>
                    <span title="弃牌堆" className="flex items-center gap-1 text-[#c084fc]">
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="ink-num">{discardPile.length}</span>
                    </span>
                    <span title="已焚烧/消耗" className="flex items-center gap-1 text-[#fb923c]">
                      <Flame className="w-3.5 h-3.5" />
                      <span className="ink-num">{burnedCount}</span>
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </motion.div>
      )}

      {act === 'victory_comic' && (
        <VictoryStoryOverlay onPlayAgain={() => setAct('pre_brewing')} />
      )}

      {/* Defeat Modal: Unfurled Dark Parchment Scroll */}
      {act === 'defeat' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/88 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-md w-full"
          >
            {/* Top Charred Wooden Scroll Roller */}
            <div className="h-5 w-[104%] -ml-[2%] bg-gradient-to-b from-[#4a2b18] via-[#27150b] to-[#120905] border-[3px] border-[#09090b] shadow-[0_4px_12px_rgba(0,0,0,0.9)] flex items-center justify-between px-4">
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
              <span className="font-engraved text-[9px] text-[#ef4444]/90 tracking-[0.25em]">
                TAVERN FALLEN
              </span>
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
            </div>

            <div className="ink-panel p-6 text-center border-y-0">
              <Skull className="w-14 h-14 mx-auto text-[#dc2626] mb-3" />
              <h2 className="font-engraved text-3xl md:text-4xl font-black text-[#ef4444] comic-text-stroke-sm">
                BAR SHATTERED!
              </h2>
              <p className="mt-2 font-calligraphy text-xl font-black text-[#d6cbb5]">
                吧台结界已破碎
              </p>
              <p className="mt-2 text-xs md:text-sm text-[#d6cbb5]/80 leading-relaxed">
                索尔的心魔雷暴吞没了酒馆。注意控制【酒精度过载】节奏、用废液桶或焚烧牌及时清理【浊酒残渣】，并在回合 3 前击破他的护盾以避免 8 点穿透雷击！
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playButtonClick();
                    handleConfirmRitual(ritualRecipe);
                  }}
                  className="px-5 py-2.5 bg-gradient-to-b from-[#f5d061] via-[#d99b26] to-[#854d0e] text-[#09090b] border-[3px] border-[#09090b] shadow-[4px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] font-black cursor-pointer"
                >
                  用当前配方重战
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playButtonClick();
                    setAct('pre_brewing');
                  }}
                  className="px-5 py-2.5 bg-[#991b1b] hover:bg-[#b91c1c] text-[#fde68a] border-[3px] border-[#09090b] shadow-[4px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] font-black cursor-pointer"
                >
                  返回战前调酒台
                </button>
              </div>
            </div>

            {/* Bottom Charred Wooden Scroll Roller */}
            <div className="h-5 w-[104%] -ml-[2%] bg-gradient-to-t from-[#4a2b18] via-[#27150b] to-[#120905] border-[3px] border-[#09090b] shadow-[0_6px_14px_rgba(0,0,0,0.95)] flex items-center justify-between px-4">
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
              <span className="text-[10px] text-[#d6cbb5]/60 font-black tracking-widest">
                ᚠ ᚦ ᚨ ᚱ ᚲ ᛟ
              </span>
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default App;
