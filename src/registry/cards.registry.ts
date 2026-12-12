import { CARD_TEMPLATES } from '../game/cards';
import { CardTemplateId } from '../game/types';

/**
 * Standardized Combat Primitives exposed to every Card Plugin's `onPlay(ctx)` and `onOverflow(ctx)` hooks.
 * Adding a new card NEVER requires editing App.tsx — just call these primitives!
 */
export interface CardExecutionContext {
  dealDamage: (amount: number, opts?: { pierce?: boolean; hits?: number; element?: string }) => void;
  gainShield: (amount: number) => void;
  incinerate: (count: number, opts?: { random?: boolean; filter?: 'any' | 'dregs' }) => void;
  addSoulFire: (stacks: number) => void;
  addFrostThorns: (stacks: number) => void;
  modifyPotency: (delta: number, permanent?: boolean) => void;
  drawCards: (count: number) => void;
  gainEnergy: (amount: number) => void;
  healPlayer: (amount: number) => void;
  damagePlayer: (amount: number) => void;
  resetOverload: () => void;
  applySanityStatus: (status: 'freeze' | 'paralyze' | 'chill' | 'scorch', value?: number) => void;
}

export type CardUnlockTier = 'starter' | 'tier1' | 'tier2' | 'tier3' | 'token' | 'curse';

export interface CardUpgradeConfig {
  /** Forged (+1) & Mastery Awaken delta rules */
  damageDelta?: number;
  shieldDelta?: number;
  costDelta?: number;
  bonusText: string;
}

export interface CardPluginConfig {
  id: string;
  name: string;
  image: string; // Shorthand under public/assets/, e.g. 'cards/card_01.jpg'
  category: 'ingredient' | 'action' | 'curse';
  noCupSlot?: boolean; // true = 【瞬发·不入杯】
  cost: number;
  archetype: 'general' | 'thunder' | 'frost' | 'fire' | string;
  unlockTier: CardUnlockTier;
  tags?: string[];
  description: string;
  overflowDescription?: string;
  upgradeConfig?: CardUpgradeConfig;
  onPlay?: (ctx: CardExecutionContext) => void;
  onOverflow?: (ctx: CardExecutionContext) => void;
}

function mapThemeToArchetype(theme: string): CardPluginConfig['archetype'] {
  if (theme === 'ice') return 'frost';
  if (theme === 'flame') return 'fire';
  if (theme === 'thunder') return 'thunder';
  return 'general';
}

function inferUnlockTier(id: CardTemplateId): CardUnlockTier {
  if (id === 'card_spark') return 'token';
  if (id === 'card_dregs' || id.startsWith('curse_')) return 'curse';
  if (['card_01', 'card_02', 'card_06', 'card_08', 'card_12', 'card_14', 'card_15'].includes(id)) {
    return 'starter';
  }
  if (['card_05', 'card_11', 'card_17', 'card_18', 'card_21', 'card_22'].includes(id)) {
    return 'tier3';
  }
  if (['card_04', 'card_09', 'card_10', 'card_16', 'card_19', 'card_20'].includes(id)) {
    return 'tier2';
  }
  return 'tier1';
}

function inferTags(id: CardTemplateId): string[] {
  const tmpl = CARD_TEMPLATES[id];
  const tags: string[] = [];
  if (tmpl.baseShield && tmpl.baseShield > 0) tags.push('shield');
  if (tmpl.isAttack) tags.push('attack');
  if (tmpl.exhaustOnPlay) tags.push('exhaust');
  if (tmpl.retain) tags.push('retain');
  if (tmpl.noCupSlot) tags.push('instant');
  if (['card_05', 'card_14', 'card_17', 'card_18', 'card_spark'].includes(id)) tags.push('pierce');
  if (['card_14'].includes(id)) tags.push('multi_hit');
  if (['card_07', 'card_09', 'card_17'].includes(id)) tags.push('incinerate');
  return tags;
}

/**
 * Complete Hot-Pluggable Card Registry (all 26 existing cards auto-migrated + open for new additions).
 * Draft modal, Codex, and Combat Engine read directly from this registry!
 */
export const CARD_REGISTRY: Record<string, CardPluginConfig> = Object.fromEntries(
  (Object.keys(CARD_TEMPLATES) as CardTemplateId[]).map((id) => {
    const t = CARD_TEMPLATES[id];
    const imgName = id === 'card_dregs' ? 'cards/card_13.jpg' : `cards/${id}.jpg`;
    const cfg: CardPluginConfig = {
      id,
      name: t.name,
      image: imgName,
      category: t.theme === 'curse' ? 'curse' : t.kind === 'operation' ? 'action' : 'ingredient',
      noCupSlot: t.noCupSlot,
      cost: t.cost,
      archetype: mapThemeToArchetype(t.theme),
      unlockTier: inferUnlockTier(id),
      tags: inferTags(id),
      description: t.description,
      overflowDescription: t.description.includes('满溢')
        ? t.description.slice(t.description.indexOf('若'))
        : undefined,
      upgradeConfig: {
        damageDelta: t.baseDamage ? 4 : 0,
        shieldDelta: t.baseShield ? 4 : 0,
        bonusText: t.baseDamage ? '神锻 +1：基础伤害 +4' : t.baseShield ? '神锻 +1：基础护盾 +4' : '神锻 +1：精力消耗 -1',
      },
      onPlay: (ctx) => {
        if (t.baseShield) ctx.gainShield(t.baseShield);
        if (t.baseDamage) {
          ctx.dealDamage(t.baseDamage, {
            pierce: ['card_05', 'card_14', 'card_17', 'card_18', 'card_spark'].includes(id),
            element: mapThemeToArchetype(t.theme),
          });
        }
      },
      onOverflow: (ctx) => {
        if (id === 'card_02') ctx.gainShield(8);
        if (id === 'card_05') {
          ctx.gainShield(12);
          ctx.applySanityStatus('freeze', 1);
        }
        if (id === 'card_14') {
          ctx.dealDamage(6, { pierce: true, hits: 3, element: 'thunder' });
          ctx.gainEnergy(1);
        }
        if (id === 'card_19') ctx.gainEnergy(1);
      },
    };
    return [id, cfg];
  })
);

/** Returns all collectible non-curse, non-token card IDs for the Open 3-Choice Draft Pool */
export function getOpenDraftCardIds(): CardTemplateId[] {
  return Object.values(CARD_REGISTRY)
    .filter((c) => c.unlockTier !== 'curse' && c.unlockTier !== 'token')
    .map((c) => c.id as CardTemplateId);
}

/** Returns all Codex cards in display order */
export function getCodexCardPlugins(): CardPluginConfig[] {
  return Object.values(CARD_REGISTRY).filter((c) => c.unlockTier !== 'token');
}

/** Runtime plugin helper for hot-registering a brand-new card without touching engine code */
export function registerCardPlugin(plugin: CardPluginConfig): void {
  CARD_REGISTRY[plugin.id] = plugin;
}

/*
// === ADD NEW CONTENT TEMPLATE ===
registerCardPlugin({
  id: 'card_24',
  name: '深渊苦艾冰柱',
  image: 'cards/card_24.png',
  category: 'ingredient',
  noCupSlot: false,
  cost: 1,
  archetype: 'frost',
  unlockTier: 'tier2',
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
*/
