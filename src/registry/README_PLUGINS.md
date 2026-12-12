# 《归墟酒馆：Tavern of the Abyss》全内容插件化开发模板

本项目已建立 **Universal Content Registry（`src/registry/`）** 数据驱动架构。
新增任意卡牌、酒杯、秘材、火种、遗物、流派、永久天赋、随机事件或敌人/Boss，只需 **两步**：
1. 将贴图放入 `public/assets/` 对应子目录（若暂未放图，引擎会自动渲染暗黑羊皮纸符文占位图，绝不破图报错）。
2. 在对应注册表文件末尾调用 `registerXxxPlugin({ ... })` 追加一条配置对象，保存后立即热插拔生效！

---

## 1. 贴图路径规范（`src/registry/assetResolver.ts`）
所有 `image` 字段均支持简写相对路径（自动拼接 `/assets/` 并兼容 `.png` / `.jpg` 双后缀）：
- 卡牌：`'cards/card_24.png'` → `public/assets/cards/card_24.png`
- 遗物/酒杯/素材：`'items/relics/relic_01.png'` → `public/assets/items/relics/relic_01.png`
- 敌方/Boss 立绘：`'enemies/boss_hel_queen.png'` → `public/assets/enemies/boss_hel_queen.png`
- 事件/天赋图标：`'events/event_09.png'` / `'talents/talent_01.png'`

纯黑底贴图自动走离屏 Canvas 抠图管线（`keying: 'black_solid' | 'black_glass' | 'vfx_additive'`）；纯白底角色立绘自动走 `keying: 'white_cutout'`。

---

## 2. 快速新增卡牌（`src/registry/cards.registry.ts`）
```ts
registerCardPlugin({
  id: 'card_24',
  name: '深渊苦艾冰柱',
  image: 'cards/card_24.png',
  category: 'ingredient',      // 'ingredient' | 'action' | 'curse'
  noCupSlot: false,            // true = 瞬发·不入杯
  cost: 1,
  archetype: 'frost',          // 'general' | 'frost' | 'fire' | 'thunder' | 自定义流派 ID
  unlockTier: 'tier2',         // 'starter' | 'tier1' | 'tier2' | 'tier3' | 'token' | 'curse'
  tags: ['shield', 'pierce'],
  description: '获得 10 点护盾并造成 6 点穿透伤害。',
  overflowDescription: '【满溢】额外获得 +2 层【寒霜荆棘】并抽 1 张牌。',
  upgradeConfig: { damageDelta: 3, shieldDelta: 4, bonusText: '神锻 +1：伤害 +3，护盾 +4' },
  onPlay: (ctx) => {
    ctx.gainShield(10);
    ctx.dealDamage(6, { pierce: true, element: 'frost' });
  },
  onOverflow: (ctx) => {
    ctx.addFrostThorns(2);
    ctx.drawCards(1);
  },
});
```

---

## 3. 快速新增酒杯 / 道具 / 遗物（`src/registry/items.registry.ts`）
```ts
registerItemPlugin({
  id: 'glass_speed_shot',
  name: '极速烈酒子弹杯',
  image: 'items/glass_speed_shot.png',
  flavorText: 'ABYSSAL SHOT GLASS',
  description: '仅 2 格容量即可触发【满溢】，基础风味倍率 0.85！',
  accentColor: '#f59e0b',
  slotType: 'glass',           // 'glass' | 'ingredient' | 'technique' | 'kindling' | 'relic'
  archetype: 'thunder',
  unlockedByDefault: true,
  cupSpecOverride: { slots: 2, basePotency: 0.85 },
  hooks: {
    onCupOverflow: (ctx) => {
      ctx.effects.addEnergy += 1;
    },
  },
});
```

---

## 4. 快速新增流派 / 双修共鸣 / 永久天赋（`src/registry/talents.registry.ts`）
```ts
registerTalentPlugin({
  id: 'talent_venom_vial',
  name: '毒瓶余韵',
  image: 'talents/talent_venom_vial.png',
  archetype: 'universal',
  maxLevel: 3,
  levelDescriptions: ['满溢附带 +2 穿透伤', '满溢附带 +5 穿透伤', '满溢附带 +9 穿透伤'],
  hooks: {
    onCupOverflow: (ctx, level) => {
      ctx.effects.dealTargetPierceDmg += level === 1 ? 2 : level === 2 ? 5 : 9;
    },
  },
});
```

---

## 5. 快速新增酒馆随机事件（`src/registry/events.registry.ts`）
```ts
registerEventPlugin({
  id: 'event_09_loki_dice',
  title: '洛基的诡计铜币',
  subtitle: 'LOKI TRICKSTER COIN',
  image: 'events/event_09.png',
  narrative: '吧台角落坐着一名蒙面狡诈客，指尖翻动着一枚两面皆为蛇纹的古铜币。',
  condition: (runState) => runState.currentHp < runState.maxHp * 0.7,
  choices: [
    {
      id: 'accept_coin',
      label: '接下诡计铜币',
      effectSummary: '回复 +18 HP，但洗入 1 张【宿醉耳鸣】',
      onSelect: () => ({ healHp: 18, addCards: ['curse_01'], summary: '接下铜币回复 18 HP！' }),
    },
    {
      id: 'refuse_coin',
      label: '冷眼拒绝',
      effectSummary: '稳妥获得 +8 开局护盾',
      onSelect: () => ({ addBonusStartShield: 8, summary: '识破诡计，获得 +8 开局护盾！' }),
    },
  ],
});
```

---

## 6. 快速新增夜客小怪或新 Boss（`src/registry/enemies.registry.ts`）
```ts
registerEnemyPlugin({
  id: 'boss_hel_queen',
  name: '冥界女王海拉的执念',
  title: 'HELHEIM SOVEREIGN',
  image: 'enemies/boss_hel_queen.png',
  tier: 'boss',                // 'act1' | 'act2' | 'boss'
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
```
