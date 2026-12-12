import { ENEMY_SPECS, EnemyReactiveTrait } from '../game/enemies';
import { THOR_BOSS_CONFIG, getEnemyIntentForTurn } from '../game/boss';
import { BossIntent, EnemyId } from '../game/types';

export interface EnemyPhaseTransition {
  sanityRatioThreshold: number; // e.g. 0.50 for Thor Phase 2 Rage
  name: string;
  damageMultiplier: number;
  turnStartShield: number;
  description: string;
}

export interface EnemyPluginConfig {
  id: string;
  name: string;
  title: string;
  image: string; // Shorthand under public/assets/, e.g. 'enemies/enemy_act1_berserker.jpg'
  tier: 'act1' | 'act2' | 'boss';
  baseSanity: number;
  baseShield: number;
  sanityThresholds: number[]; // e.g. [0.5] for act1, [0.66, 0.33] for act2 & boss
  frenzyThreshold: number; // Default 0.2 (<=20% Desperation Frenzy)
  /** 2 warning tags shown on the pre-battle 【来客暗语笺】 */
  warningTags: [string, string];
  intentPattern: (turn: number, damageScale: number, frenzyStacks: number) => BossIntent;
  reactiveHooks?: EnemyReactiveTrait[];
  phaseTransitions?: EnemyPhaseTransition[];
}

const WARNING_TAGS_MAP: Record<string, [string, string]> = {
  enemy_act1_berserker: ['双斧连劈 · 留存耳鸣', '🩸 嗜血嗅觉：我方0盾时暴击×1.6'],
  enemy_act1_ferryman: ['幽灯吸魂 · 削减精力', '🍺 贪杯抢饮：2/3残杯将被偷喝回血'],
  enemy_act1_dwarf: ['铁锤攫盾 · 洗入残渣', '🍺 贪杯抢饮：2/3残杯将被偷喝回血'],
  enemy_act1_hound: ['三连撕咬 · 冰封第1格', '🩸 嗜血嗅觉：我方0盾时暴击×1.6'],
  enemy_act2_valkyrie: ['锈血穿刺 · 折翼圣盾', '66%/33% 双神智刻度可灌醒打断'],
  enemy_act2_wyrm_cultist: ['毒雷三连 · 雷毒反噬', '66%/33% 双神智刻度可灌醒打断'],
  enemy_act2_stitcher: ['骨针毒线 · 缝合回生', '焚烧卡牌可使缝合治疗量减半'],
  enemy_act2_ashkin: ['余烬狂热 · 熔岩重砸', '叠层永久增伤，尽早击穿刻度打断'],
};

/**
 * Complete Hot-Pluggable Enemy & Boss Registry (All 8 Night Guests + Finale Boss Thor).
 * Adding a new Enemy or Boss automatically registers it into wave pools & Sanity Gauge!
 */
export const ENEMY_REGISTRY: Record<string, EnemyPluginConfig> = {};

// 1. Migrate all 8 mobs from ENEMY_SPECS
for (const id of Object.keys(ENEMY_SPECS) as Exclude<EnemyId, 'thor_boss'>[]) {
  const spec = ENEMY_SPECS[id];
  ENEMY_REGISTRY[id] = {
    id,
    name: spec.name,
    title: spec.title,
    image: `enemies/${id}.jpg`,
    tier: spec.pool,
    baseSanity: spec.baseHp,
    baseShield: spec.baseShield,
    sanityThresholds: spec.sanityTicks,
    frenzyThreshold: 0.2,
    warningTags: WARNING_TAGS_MAP[id] ?? ['归墟来客', '击穿神智刻度可打断'],
    intentPattern: spec.getIntent,
    reactiveHooks: spec.reactiveTrait ? [spec.reactiveTrait] : [],
  };
}

// 2. Register Finale Boss: 雷神索尔的心魔
ENEMY_REGISTRY.thor_boss = {
  id: 'thor_boss',
  name: THOR_BOSS_CONFIG.name,
  title: '锈蚀雷锤与酗酒妄想',
  image: 'thor/thor_demon_idle.jpg',
  tier: 'boss',
  baseSanity: THOR_BOSS_CONFIG.maxHp,
  baseShield: THOR_BOSS_CONFIG.initialShield,
  sanityThresholds: [0.66, 0.33],
  frenzyThreshold: 0.2,
  warningTags: ['⚡ 雷盾反制：单回合第3张操作牌 +8 雷盾', '50% 狂暴二阶段 · 66%/33% 双刻度打断'],
  intentPattern: (turn) => getEnemyIntentForTurn(3, turn, false),
  reactiveHooks: ['thunder_counter'],
  phaseTransitions: [
    {
      sanityRatioThreshold: 0.5,
      name: '半血狂暴觉醒',
      damageMultiplier: THOR_BOSS_CONFIG.rageDamageMult,
      turnStartShield: THOR_BOSS_CONFIG.rageTurnStartShield,
      description: '全攻击 +25%，每回合开始自动获得 +10 雷盾，连砸额外洗入诅咒。',
    },
  ],
};

export function getEnemiesByTier(tier: EnemyPluginConfig['tier']): EnemyPluginConfig[] {
  return Object.values(ENEMY_REGISTRY).filter((e) => e.tier === tier);
}

export function registerEnemyPlugin(plugin: EnemyPluginConfig): void {
  ENEMY_REGISTRY[plugin.id] = plugin;
}

/*
// === ADD NEW CONTENT TEMPLATE ===
registerEnemyPlugin({
  id: 'boss_hel_queen',
  name: '冥界女王海拉的执念',
  title: 'HELHEIM SOVEREIGN',
  image: 'enemies/boss_hel_queen.png',
  tier: 'boss',
  baseSanity: 320,
  baseShield: 30,
  sanityThresholds: [0.66, 0.33],
  frenzyThreshold: 0.2,
  warningTags: ['双面凋零 · 削减护盾', '50% 冥霜降临转阶段'],
  intentPattern: (turn, mult) => ({
    turnMod: turn % 2,
    name: turn % 2 === 1 ? '冥霜镰割' : '亡魂低语',
    type: turn % 2 === 1 ? 'multi_attack' : 'heavy_attack',
    damagePerHit: Math.round((turn % 2 === 1 ? 7 : 18) * mult),
    hits: turn % 2 === 1 ? 2 : 1,
    shufflesCurse: 'curse_01',
    description: '挥舞冥霜巨镰收割神智，并洗入【宿醉耳鸣】。',
  }),
  reactiveHooks: ['bloodlust'],
  phaseTransitions: [
    {
      sanityRatioThreshold: 0.5,
      name: '冥界永夜',
      damageMultiplier: 1.25,
      turnStartShield: 12,
      description: '全伤 +25%，每回合开始获 +12 冥盾。',
    },
  ],
});
*/
