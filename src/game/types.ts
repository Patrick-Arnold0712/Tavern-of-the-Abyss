export type GameAct =
  | 'title'
  | 'dialogue'
  | 'pre_brewing'
  | 'summon_demon'
  | 'combat'
  | 'card_draft'
  | 'tavern_event'
  | 'victory_flash'
  | 'victory_comic'
  | 'defeat';

export type RunStage = 1 | 2 | 3;

/** 7-Node Expedition Progress: 1=Wave1, 2=Event1, 3=Wave2, 4=Event2, 5=Wave3, 6=Event3, 7=Finale Thor Boss */
export type ExpeditionAct = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type EnemyId =
  | 'enemy_act1_berserker'
  | 'enemy_act1_ferryman'
  | 'enemy_act1_dwarf'
  | 'enemy_act1_hound'
  | 'enemy_act2_valkyrie'
  | 'enemy_act2_wyrm_cultist'
  | 'enemy_act2_stitcher'
  | 'enemy_act2_ashkin'
  | 'thor_boss';

export interface EnemyEntity {
  uid: string;
  enemyId: EnemyId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  shield: number;
  frozen: boolean;
  frostImmune: boolean;
  frenzyStacks: number;
  damageScale: number;
  hitFlash: boolean;
  isAttacking: boolean;
}

export interface RunEventBonuses {
  extraMaxHp: number;
  extraMaxEnergy: number;
  extraAttackDmg: number;
  extraStartShield: number;
  sparkEmpowered: boolean;
  overflowAoeDmg: number;
}

export type SynergyId =
  | 'permafrost'
  | 'ash_nova'
  | 'storm_overload'
  | 'thunder_flame'
  | 'frost_flame'
  | 'storm_frost'
  | 'chaos_blend';

export type RelicId =
  | 'valkyrie_flask'
  | 'odin_monocle'
  | 'ash_brazier'
  | 'runic_ice_tongs'
  | 'sober_bell'
  | 'thunder_tuning_fork'
  | 'cursed_corkscrew'
  | 'frost_mirror_shard'
  | 'boiling_kettle'
  | 'abyss_coaster'
  | 'ember_stoker'
  | 'bifrost_shaker';

export type BrewGlassId = 'glass_rocks' | 'glass_chalice' | 'glass_horn';

export type BrewIngredientId =
  | 'frost_giant_ice'
  | 'styx_nectar'
  | 'yggdrasil_charcoal'
  | 'abyss_lizard_gland'
  | 'thor_beard_crystal';

export type BrewTechniqueId = 'boston_shake' | 'glacier_stir' | 'torch_sear';

export type AbyssSparkId = 'karma_flame' | 'frost_ember' | 'tribulation_thunder';

export interface RitualRecipe {
  glass: BrewGlassId;
  ingredients: BrewIngredientId[];
  technique: BrewTechniqueId;
  spark: AbyssSparkId;
  drinkName?: string;
}

export interface RitualModifiers {
  maxPlayerHp: number;
  turn1MaxEnergy: number;
  startPlayerShield: number;
  turn1BonusDraw: number;
  startSoulFire: number;
  damageCardBaseBonus: number;
  soulFirePerStackBonus: number; // 0.25 default, 0.40 with yggdrasil_charcoal
  extraStarterCard07: boolean;
  overloadThreshold: number; // 2 default (3rd card overloads), 3 with styx_nectar (4th card overloads)
  shieldRetainRate: number; // 0.25 with frost_ember, +0.10 with glacier_stir
  baseReflectRate: number; // 0.50 with frost_ember
  burnGrantsMult: boolean; // true with karma_flame
  fullCupPermMultBonus: number; // +0.3 with torch_sear
  fullCupThunderTrigger: boolean; // +12 pierce dmg & draw 1 on 3rd slot with tribulation_thunder
  bossInitialShield: number; // 35 default, 20 with frost_giant_ice (-10 with thor_beard_crystal)
  bossTurn1DamagePerHit: number; // 5 default, 4 with styx_nectar
  dregsCostZero: boolean; // true with abyss_lizard_gland
  freeMjolnirInDeck: boolean; // true with thor_beard_crystal
  synergyId: SynergyId;
  playerBuffTags: string[];
  bossDebuffTags: string[];
}

export type BaseSpiritId = 'asgard_ice' | 'alchemy_flame' | 'thor_thunder';

export interface BaseSpirit {
  id: BaseSpiritId;
  name: string;
  subtitle: string;
  archetype: string;
  description: string;
  accentColor: string;
  badgeText: string;
  unlockedByDefault: boolean;
}

export type CardKind = 'ingredient' | 'operation';
export type CardTheme = 'ice' | 'flame' | 'utility' | 'curse' | 'thunder';

export type CardTemplateId =
  | 'card_01'
  | 'card_02'
  | 'card_03'
  | 'card_04'
  | 'card_05'
  | 'card_06'
  | 'card_07'
  | 'card_08'
  | 'card_09'
  | 'card_10'
  | 'card_11'
  | 'card_12'
  | 'card_14'
  | 'card_15'
  | 'card_16'
  | 'card_17'
  | 'card_18'
  | 'card_19'
  | 'card_20'
  | 'card_21'
  | 'card_22'
  | 'card_23'
  | 'card_spark'
  | 'card_dregs'
  | 'curse_01'
  | 'curse_02'
  | 'curse_03';

export interface CardTemplate {
  id: CardTemplateId;
  number: string;
  name: string;
  subtitle: string;
  subBanner: string;
  cardTypeLabel: string;
  kind: CardKind;
  cost: number;
  theme: CardTheme;
  isAttack: boolean;
  exhaustOnPlay?: boolean; // 【消耗】移出本场战斗
  unplayable?: boolean; // 无法主动打出 (curse_02 雷毒反噬)
  retain?: boolean; // 【留存】回合末留在手牌 (curse_01 宿醉耳鸣)
  noCupSlot?: boolean; // 【瞬发·不入杯】打出后直接生效，不占用酒杯格子
  liquidColor: string;
  description: string;
  icon: string;
  baseDamage?: number;
  baseShield?: number;
}

export interface CardInstance {
  uid: string;
  templateId: CardTemplateId;
  costOverride?: number;
  exhaustOverride?: boolean;
}

export interface GlassSlot {
  uid: string;
  templateId: CardTemplateId;
  slotIndex: number; // 0, 1, 2
  baseDamage: number;
  baseShield: number;
  bonusDamage: number;
  bonusShield: number;
  damageBuffMult: number;
  shieldBuffMult: number;
  /** True damage ignoring Boss Thunder Shield (card_05 / card_14) */
  isPierceTrueDamage?: boolean;
  /** Number of hits resolved for this slot (e.g. 3 for card_14 overflow 3x6) */
  multiHits?: number;
  /** Freezes Boss next turn when placed in 3rd slot (card_05 满溢) */
  freezesBoss?: boolean;
  /** Grants N turns of 85% Ice Reflect (card_04 忘川冰盐杯口) */
  grantsReflectTurns?: number;
  /** Scales +4 damage per card played this turn (card_08 过桶陈酿倾倒) */
  scalesWithCardsPlayed?: boolean;
  /** Doubles damage from 22 -> 44 when Soul Fire is active (card_11 燃烧苦艾酒塔) */
  doublesWithSoulFire?: boolean;
  /** Multiplier penalty applied by this slot (e.g. -0.3 for 浊酒残渣, -0.1 for 彼岸青柠压汁) */
  slotMultDelta?: number;
  /** Exhaust on serve instead of going to discard (浊酒残渣 / 星髓醒神露 / 瓦尔基里蜜酿 / 锈蚀神血) */
  exhaustOnServe?: boolean;
  /** Blocks 3rd-slot 【满溢】 trigger (curse_03 锈蚀神血) */
  blocksOverflow?: boolean;
  liquidColor: string;
  canWithdraw: boolean;
  costPaid: number;
}

export type PendingHandAction = null | 'filter' | 'burn_one' | 'put_on_deck_top' | 'copy_card';

export interface BossIntent {
  turnMod: number; // 0, 1, 2
  name: string;
  type: 'multi_attack' | 'shield_charge' | 'heavy_attack';
  damagePerHit?: number;
  hits?: number;
  shieldGain?: number;
  pierceBonusIfShielded?: number;
  shufflesDregs?: boolean;
  shufflesCurse?: 'curse_01' | 'curse_02' | 'curse_03';
  energyDrainNextTurn?: number; // 冥河摆渡残躯: 下回合最大精力 -1
  stealShieldMax?: number; // 锈甲矮人酒鬼: 吸取玩家最多 8 盾，无盾则 9 伤
  freezeGlassSlot1?: boolean; // 寒霜猎犬狼灵: 冰封酒杯第 1 格 1 回合
  healAmount?: number; // 赫尔海姆缝尸匠: 回血 18（若本回合有焚烧则减半）
  gainFrenzy?: number; // 灰烬巨人火灵: +1 层狂热（攻击永久 +3）
  description: string;
}

export interface CombatPopup {
  id: string;
  target: 'boss' | 'player' | 'glass';
  text: string;
  color: string;
  subtext?: string;
}

export interface ComicBurst {
  id: string;
  word: string;
  color: string;
  x: number;
  y: number;
  rotate: number;
}

export type AttackVfxKind =
  | 'ice_shard'
  | 'flame_blast'
  | 'pierce_beam'
  | 'lime_bolt'
  | 'thunder_strike'
  | 'boss_hammer'
  | 'boss_ragnarok'
  | 'ice_reflect';

export interface AttackVfx {
  id: string;
  kind: AttackVfxKind;
  color: string;
}

export type GlassMixFxKind = 'pour' | 'stir' | 'ignite' | 'withdraw' | 'drain' | null;

export interface GlassPreview {
  totalDamage: number;
  totalShield: number;
  finalMultiplier: number;
  dregsPenalty: number;
  soulFireBonusPct: number;
  slotDamages: number[];
  slotShields: number[];
  willFreezeBoss: boolean;
  grantsReflectTurns: number;
  fullCupBonus: boolean;
}
