import { BossIntent } from './types';

export interface EnemyConfig {
  id: 'berserker' | 'thor';
  name: string;
  subtitle: string;
  maxHp: number;
  initialShield: number;
  rageThresholdHp: number;
  rageDamageMult: number;
  rageTurnStartShield: number;
}

export const BERSERKER_ENEMY_CONFIG: EnemyConfig = {
  id: 'berserker',
  name: '阿斯加德狂战士残魂',
  subtitle: '浅层暗流 · 失控的英灵殿酒客',
  maxHp: 125,
  initialShield: 15,
  rageThresholdHp: 0, // Outpost enemy has no Phase 2 rage
  rageDamageMult: 1,
  rageTurnStartShield: 0,
};

export const THOR_BOSS_CONFIG: EnemyConfig = {
  id: 'thor',
  name: '雷神索尔的心魔',
  subtitle: '锈蚀雷锤与酗酒妄想',
  maxHp: 280,
  initialShield: 35, // 宿醉雷盾
  rageThresholdHp: 140, // HP <= 140 触发狂暴觉醒
  rageDamageMult: 1.25, // 狂暴后全攻击 +25%
  rageTurnStartShield: 10, // 狂暴后每回合自动 +10 护盾
};

export const BERSERKER_INTENT_CYCLE: BossIntent[] = [
  {
    turnMod: 0,
    name: '狂斧连劈',
    type: 'multi_attack',
    damagePerHit: 7,
    hits: 2,
    shufflesDregs: false,
    description: '挥舞缺口战斧连续劈砍 2 次（每次 7 点伤害）。',
  },
  {
    turnMod: 1,
    name: '狂怒咆哮重击',
    type: 'heavy_attack',
    damagePerHit: 12,
    hits: 1,
    shufflesCurse: 'curse_01',
    description: '蓄力咆哮劈出 12 点单体高伤，并向玩家弃牌堆洗入 1 张诅咒【宿醉耳鸣】！',
  },
];

export const THOR_INTENT_CYCLE: BossIntent[] = [
  {
    turnMod: 0,
    name: '雷电连砸',
    type: 'multi_attack',
    damagePerHit: 6, // Turn 1 overridden to 5 (or 4 with Styx Nectar)
    hits: 3,
    shufflesDregs: true,
    description:
      '挥舞生锈雷锤连续攻击 3 次（首回合试探 5×3，后续 6×3，狂暴后 +25%），并向抽牌堆洗入 1 张【浊酒残渣】！',
  },
  {
    turnMod: 1,
    name: '重锤震击',
    type: 'heavy_attack',
    damagePerHit: 16,
    hits: 1,
    description:
      '高举锈蚀妙尔尼尔重重砸落，造成 16 点单体高额伤害（狂暴后 +25%）！',
  },
  {
    turnMod: 2,
    name: '蓄力聚雷',
    type: 'shield_charge',
    shieldGain: 15,
    description:
      '本回合不发动攻击，自身获得 +15 点雷霆护盾并净化 1 层负面状态，为下回合连砸蓄势！',
  },
];

export function getThorIntentForTurn(turn: number, hasStyxNectar = false): BossIntent {
  const base = THOR_INTENT_CYCLE[(turn - 1) % THOR_INTENT_CYCLE.length];
  if (turn === 1 && base.type === 'multi_attack') {
    const turn1Dmg = hasStyxNectar ? 4 : 5;
    return {
      ...base,
      name: '雷电连砸（试探）',
      damagePerHit: turn1Dmg,
      description: `宿醉试探：挥舞雷锤连续攻击 3 次（每次 ${turn1Dmg} 伤），并洗入 1 张【浊酒残渣】！`,
    };
  }
  return base;
}

export function getEnemyIntentForTurn(
  stage: 1 | 3,
  turn: number,
  hasStyxNectar = false
): BossIntent {
  if (stage === 1) {
    return BERSERKER_INTENT_CYCLE[(turn - 1) % BERSERKER_INTENT_CYCLE.length];
  }
  return getThorIntentForTurn(turn, hasStyxNectar);
}
