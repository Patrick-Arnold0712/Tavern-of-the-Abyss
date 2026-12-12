import { BossIntent, EnemyEntity, EnemyId } from './types';

export type EnemyReactiveTrait = 'cup_snatcher' | 'bloodlust' | 'thunder_counter';

export interface EnemySpec {
  id: Exclude<EnemyId, 'thor_boss'>;
  name: string;
  title: string;
  pool: 'act1' | 'act2';
  baseHp: number;
  baseShield: number;
  isWhiteCutout?: boolean;
  /** Sanity Break threshold ratios (e.g. [0.5] for Act 1 mobs, [0.66, 0.33] for Act 2 elites) */
  sanityTicks: number[];
  /** 1v1 Reactive AI dynamic intent shift trait */
  reactiveTrait?: EnemyReactiveTrait;
  getIntent: (turn: number, damageScale: number, frenzyStacks: number) => BossIntent;
}

const scaleDmg = (base: number, mult: number, bonus = 0) =>
  Math.max(1, Math.round(base * mult) + bonus);

export const ENEMY_SPECS: Record<Exclude<EnemyId, 'thor_boss'>, EnemySpec> = {
  enemy_act1_berserker: {
    id: 'enemy_act1_berserker',
    name: '阿斯加德狂战士残魂',
    title: '英灵殿焦灰亡魂',
    pool: 'act1',
    baseHp: 125,
    baseShield: 0,
    isWhiteCutout: true,
    sanityTicks: [0.5],
    reactiveTrait: 'bloodlust',
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const d = scaleDmg(5, mult);
        return {
          turnMod: 0,
          name: '狂斧连劈',
          type: 'multi_attack',
          damagePerHit: d,
          hits: 2,
          description: `连续劈砍 2 次，每次 ${d} 点伤害`,
        };
      }
      const d = scaleDmg(9, mult);
      return {
        turnMod: 1,
        name: '英灵咆哮',
        type: 'heavy_attack',
        damagePerHit: d,
        hits: 1,
        shufflesCurse: 'curse_01',
        description: `造成 ${d} 点伤害，并向弃牌堆洗入 1 张【宿醉耳鸣】`,
      };
    },
  },
  enemy_act1_ferryman: {
    id: 'enemy_act1_ferryman',
    name: '冥河摆渡残躯',
    title: '幽冥渡船守墓人',
    pool: 'act1',
    baseHp: 130,
    baseShield: 0,
    isWhiteCutout: true,
    sanityTicks: [0.5],
    reactiveTrait: 'cup_snatcher',
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const d = scaleDmg(10, mult);
        return {
          turnMod: 0,
          name: '亡魂船桨重击',
          type: 'heavy_attack',
          damagePerHit: d,
          hits: 1,
          description: `造成 ${d} 点冥河重击伤害`,
        };
      }
      const d = scaleDmg(5, mult);
      return {
        turnMod: 1,
        name: '幽灯吸魂',
        type: 'heavy_attack',
        damagePerHit: d,
        hits: 1,
        energyDrainNextTurn: 1,
        description: `造成 ${d} 点伤害，并使你下回合最大精力 -1`,
      };
    },
  },
  enemy_act1_dwarf: {
    id: 'enemy_act1_dwarf',
    name: '锈甲矮人酒鬼',
    title: '尼达维勒铁砧醉徒',
    pool: 'act1',
    baseHp: 135,
    baseShield: 20,
    isWhiteCutout: true,
    sanityTicks: [0.5],
    reactiveTrait: 'cup_snatcher',
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const fallbackDmg = scaleDmg(9, mult);
        return {
          turnMod: 0,
          name: '铁锤攫盾',
          type: 'heavy_attack',
          damagePerHit: fallbackDmg,
          hits: 1,
          stealShieldMax: 8,
          description: `吸取玩家最多 8 点护盾加给自身（无盾则造成 ${fallbackDmg} 点伤害）`,
        };
      }
      const d = scaleDmg(6, mult);
      return {
        turnMod: 1,
        name: '泼洒劣酒',
        type: 'heavy_attack',
        damagePerHit: d,
        hits: 1,
        shufflesDregs: true,
        description: `造成 ${d} 点伤害并向抽牌堆洗入 1 张【浊酒残渣】`,
      };
    },
  },
  enemy_act1_hound: {
    id: 'enemy_act1_hound',
    name: '寒霜猎犬狼灵',
    title: '约顿海姆冻原孤狼',
    pool: 'act1',
    baseHp: 115,
    baseShield: 0,
    isWhiteCutout: true,
    sanityTicks: [0.5],
    reactiveTrait: 'bloodlust',
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const d = scaleDmg(4, mult);
        return {
          turnMod: 0,
          name: '霜牙三连撕咬',
          type: 'multi_attack',
          damagePerHit: d,
          hits: 3,
          description: `连续撕咬 3 次，每次 ${d} 点伤害`,
        };
      }
      const d = scaleDmg(5, mult);
      return {
        turnMod: 1,
        name: '寒息封杯',
        type: 'heavy_attack',
        damagePerHit: d,
        hits: 1,
        freezeGlassSlot1: true,
        description: `造成 ${d} 伤并冰封酒杯第 1 格 1 回合（下回合第 2 张入杯即满溢）`,
      };
    },
  },
  enemy_act2_valkyrie: {
    id: 'enemy_act2_valkyrie',
    name: '堕落瓦尔基里残翼',
    title: '折翼女武神',
    pool: 'act2',
    baseHp: 180,
    baseShield: 20,
    isWhiteCutout: true,
    sanityTicks: [0.66, 0.33],
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const d = scaleDmg(14, mult);
        return {
          turnMod: 0,
          name: '锈血长枪穿刺',
          type: 'heavy_attack',
          damagePerHit: d,
          hits: 1,
          shufflesCurse: 'curse_03',
          description: `造成 ${d} 点伤害，并向抽牌堆洗入 1 张【锈蚀神血】`,
        };
      }
      return {
        turnMod: 1,
        name: '折翼圣盾',
        type: 'shield_charge',
        shieldGain: 15,
        description: '展开残翼结界，自身获得 +15 点护盾',
      };
    },
  },
  enemy_act2_wyrm_cultist: {
    id: 'enemy_act2_wyrm_cultist',
    name: '深渊雷蜥祭司',
    title: '虚无毒雷祈祷者',
    pool: 'act2',
    baseHp: 170,
    baseShield: 0,
    isWhiteCutout: true,
    sanityTicks: [0.66, 0.33],
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const d = scaleDmg(4, mult);
        return {
          turnMod: 0,
          name: '毒雷三连鞭',
          type: 'multi_attack',
          damagePerHit: d,
          hits: 3,
          description: `连续降下 3 道毒雷，每次 ${d} 点伤害`,
        };
      }
      const d = scaleDmg(6, mult);
      return {
        turnMod: 1,
        name: '灌注雷毒',
        type: 'heavy_attack',
        damagePerHit: d,
        hits: 1,
        shufflesCurse: 'curse_02',
        description: `造成 ${d} 点伤害，并向抽牌堆洗入 1 张【雷毒反噬】`,
      };
    },
  },
  enemy_act2_stitcher: {
    id: 'enemy_act2_stitcher',
    name: '赫尔海姆缝尸匠',
    title: '冥界尸骸修补师',
    pool: 'act2',
    baseHp: 195,
    baseShield: 10,
    isWhiteCutout: true,
    sanityTicks: [0.66, 0.33],
    getIntent: (turn, mult) => {
      if (turn % 2 === 1) {
        const d = scaleDmg(11, mult);
        return {
          turnMod: 0,
          name: '骨针毒线',
          type: 'heavy_attack',
          damagePerHit: d,
          hits: 1,
          shufflesCurse: 'curse_02',
          description: `造成 ${d} 点伤害，并洗入 1 张【雷毒反噬】`,
        };
      }
      return {
        turnMod: 1,
        name: '缝合回生',
        type: 'shield_charge',
        healAmount: 18,
        shieldGain: 12,
        description: '回复 18 HP 并获 +12 盾（若本回合触发过焚烧则治疗减半）',
      };
    },
  },
  enemy_act2_ashkin: {
    id: 'enemy_act2_ashkin',
    name: '灰烬巨人火灵',
    title: '穆斯贝尔海姆余烬',
    pool: 'act2',
    baseHp: 175,
    baseShield: 25,
    isWhiteCutout: true,
    sanityTicks: [0.66, 0.33],
    getIntent: (turn, mult, frenzyStacks) => {
      if (turn % 2 === 1) {
        return {
          turnMod: 0,
          name: '余烬狂热',
          type: 'shield_charge',
          shieldGain: 15,
          gainFrenzy: 1,
          description: '获得 +15 护盾与 1 层【狂热】（后续攻击永久 +3 伤害）',
        };
      }
      const d = scaleDmg(15, mult, frenzyStacks * 3);
      return {
        turnMod: 1,
        name: '熔岩重砸',
        type: 'heavy_attack',
        damagePerHit: d,
        hits: 1,
        shufflesCurse: 'curse_01',
        description: `造成 ${d} 点重锤伤害（含狂热加成）并洗入【宿醉耳鸣】`,
      };
    },
  },
};

export const ACT1_ENEMY_IDS: Exclude<EnemyId, 'thor_boss'>[] = [
  'enemy_act1_berserker',
  'enemy_act1_ferryman',
  'enemy_act1_dwarf',
  'enemy_act1_hound',
];

export const ALL_MOB_ENEMY_IDS: Exclude<EnemyId, 'thor_boss'>[] = [
  ...ACT1_ENEMY_IDS,
  'enemy_act2_valkyrie',
  'enemy_act2_wyrm_cultist',
  'enemy_act2_stitcher',
  'enemy_act2_ashkin',
];

let enemyUidCounter = 1;

export function getIntentForEnemyEntity(
  enemy: EnemyEntity,
  turn: number
): BossIntent {
  if (enemy.enemyId === 'thor_boss') {
    throw new Error('Use getEnemyIntentForTurn for Thor Boss');
  }
  const spec = ENEMY_SPECS[enemy.enemyId];
  return spec.getIntent(turn, enemy.damageScale, enemy.frenzyStacks);
}

/**
 * Pure 1v1 Bar-Counter Encounter Spawner (Zero Dual-Enemy Clutter!):
 * - Wave 1: Guaranteed Berserker Revenant (matches opening dialogue!), HP x1.00, dmg x1.00, shield +0
 * - Wave 2: 1 random undefeated mob from full 8-mob pool, HP x1.25, dmg x1.20, shield +6
 * - Wave 3: 1 random undefeated mob from full 8-mob pool, HP x1.55, dmg x1.40, shield +12
 */
export function rollWaveEnemies(
  wave: 1 | 2 | 3,
  defeatedIds: EnemyId[],
  forceExtraElite = false
): EnemyEntity[] {
  const hpMult = wave === 1 ? 1.0 : wave === 2 ? 1.25 : 1.55;
  const dmgMult = wave === 1 ? 1.0 : wave === 2 ? 1.2 : 1.4;
  const bonusShield = wave === 1 ? 0 : wave === 2 ? 6 : 12;

  const basePool = wave === 1 && !forceExtraElite ? ACT1_ENEMY_IDS : ALL_MOB_ENEMY_IDS;
  let available = basePool.filter((id) => !defeatedIds.includes(id));
  if (available.length === 0) {
    available = [...basePool];
  }

  const shuffled = [...available].sort(() => Math.random() - 0.5);
  const chosenId: Exclude<EnemyId, 'thor_boss'> =
    wave === 1 && !forceExtraElite ? 'enemy_act1_berserker' : shuffled[0];

  const spec = ENEMY_SPECS[chosenId];
  const finalHp = Math.round(spec.baseHp * hpMult);
  const finalShield = spec.baseShield + bonusShield;

  return [
    {
      uid: `mob_${chosenId}_${enemyUidCounter++}`,
      enemyId: chosenId,
      name: spec.name,
      title: spec.title,
      hp: finalHp,
      maxHp: finalHp,
      shield: finalShield,
      frozen: false,
      frostImmune: false,
      frenzyStacks: 0,
      damageScale: dmgMult,
      hitFlash: false,
      isAttacking: false,
    },
  ];
}
