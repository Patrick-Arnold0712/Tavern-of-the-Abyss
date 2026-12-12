import { CardTemplate, EnemyEntity } from './types';

/**
 * Queued tactical effects produced by any Catalyst, Relic, Kindling, or Boss Aura hook.
 * The React combat engine drains these effects cleanly to update UI, VFX, SFX, and HP/Shield.
 */
export interface CombatHookEffects {
  addShield: number;
  addEnergy: number;
  drawCards: number;
  addSoulFire: number;
  addFrostThorns: number;
  addCupPotency: number;
  addPermanentMult: number;
  dealTargetPierceDmg: number;
  dealAllEnemiesPierceDmg: number;
  resetOverload: boolean;
  extraReflectRate: number;
  extraShieldRetainRate: number;
  overloadThresholdBonus: number;
  logs: string[];
  popups: Array<{ target: 'player' | 'boss' | 'glass'; text: string; color: string; subtext?: string }>;
}

export function createEmptyHookEffects(): CombatHookEffects {
  return {
    addShield: 0,
    addEnergy: 0,
    drawCards: 0,
    addSoulFire: 0,
    addFrostThorns: 0,
    addCupPotency: 0,
    addPermanentMult: 0,
    dealTargetPierceDmg: 0,
    dealAllEnemiesPierceDmg: 0,
    resetOverload: false,
    extraReflectRate: 0,
    extraShieldRetainRate: 0,
    overloadThresholdBonus: 0,
    logs: [],
    popups: [],
  };
}

/**
 * Shared read/write combat context passed into every standardized Event Bus hook.
 * Designed so new Bosses, Relics, Kindlings, and Cards can subscribe without touching App.tsx!
 */
export interface CombatHookState {
  turn: number;
  playerHp: number;
  maxPlayerHp: number;
  playerShield: number;
  energy: number;
  soulFire: number; // Universal buff (max 5): each stack gives +2 base attack & shield value
  cupPotency: number; // Current cup's accumulated potency multiplier
  glassCount: number;
  cardsPlayedThisTurn: number;
  zeroCostPlayedThisTurn: number;
  burnedCountTotal: number;
  corkscrewUsedThisTurn: boolean;
  stormOverloadUsedThisTurn: boolean;
  permafrostUsedThisTurn: boolean;
  enemies: EnemyEntity[];
  effects: CombatHookEffects;
}

/**
 * Standard Lifecycle Hook Interface for ALL passive triggers:
 * - Initial Catalysts (Glass, Ingredients, Technique, Kindling, Synergy)
 * - 12 Universal Tavern Relics
 * - Boss Phase Auras (extensible for future Bosses!)
 */
export interface CombatHookListener {
  id: string;
  name: string;
  source: 'glass' | 'ingredient' | 'technique' | 'kindling' | 'synergy' | 'relic' | 'boss_aura';
  priority?: number; // Lower runs first (default 50)
  description: string;
  accentColor: string;

  onTurnStart?: (state: CombatHookState) => void;
  onTurnEnd?: (state: CombatHookState) => void;
  onCardPlayed?: (
    state: CombatHookState,
    card: CardTemplate,
    isCupSlot: boolean,
    slotIndex: number
  ) => void;
  onCupOverflow?: (
    state: CombatHookState,
    triggeringCard: CardTemplate,
    finalPotency: number
  ) => void;
  onCardIncinerated?: (state: CombatHookState, burnedCard: CardTemplate) => void;
  onShieldChanged?: (state: CombatHookState, delta: number, currentShield: number) => void;
  onPlayerDamaged?: (
    state: CombatHookState,
    damage: number,
    preHitShield: number,
    hitIndexInTurn: number,
    attacker?: EnemyEntity | null
  ) => void;
  onEnemyTurnStart?: (state: CombatHookState, enemies: EnemyEntity[]) => void;
  onEnemyPhaseChange?: (state: CombatHookState, enemy: EnemyEntity) => void;
}

/**
 * Centralized Combat Event Bus:
 * Replaces scattered `if (kindling === ...)` checks with clean declarative event dispatch.
 */
export class CombatEventBus {
  private listeners: CombatHookListener[] = [];

  public setListeners(next: CombatHookListener[]) {
    this.listeners = [...next].sort((a, b) => (a.priority ?? 50) - (b.priority ?? 50));
  }

  public getListeners(): readonly CombatHookListener[] {
    return this.listeners;
  }

  public emitTurnStart(state: CombatHookState): CombatHookEffects {
    for (const l of this.listeners) l.onTurnStart?.(state);
    return state.effects;
  }

  public emitTurnEnd(state: CombatHookState): CombatHookEffects {
    for (const l of this.listeners) l.onTurnEnd?.(state);
    return state.effects;
  }

  public emitCardPlayed(
    state: CombatHookState,
    card: CardTemplate,
    isCupSlot: boolean,
    slotIndex: number
  ): CombatHookEffects {
    for (const l of this.listeners) l.onCardPlayed?.(state, card, isCupSlot, slotIndex);
    return state.effects;
  }

  public emitCupOverflow(
    state: CombatHookState,
    triggeringCard: CardTemplate,
    finalPotency: number
  ): CombatHookEffects {
    for (const l of this.listeners) l.onCupOverflow?.(state, triggeringCard, finalPotency);
    return state.effects;
  }

  public emitCardIncinerated(
    state: CombatHookState,
    burnedCard: CardTemplate
  ): CombatHookEffects {
    for (const l of this.listeners) l.onCardIncinerated?.(state, burnedCard);
    return state.effects;
  }

  public emitShieldChanged(
    state: CombatHookState,
    delta: number,
    currentShield: number
  ): CombatHookEffects {
    for (const l of this.listeners) l.onShieldChanged?.(state, delta, currentShield);
    return state.effects;
  }

  public emitPlayerDamaged(
    state: CombatHookState,
    damage: number,
    preHitShield: number,
    hitIndexInTurn: number,
    attacker?: EnemyEntity | null
  ): CombatHookEffects {
    for (const l of this.listeners) {
      l.onPlayerDamaged?.(state, damage, preHitShield, hitIndexInTurn, attacker);
    }
    return state.effects;
  }

  public emitEnemyTurnStart(
    state: CombatHookState,
    enemies: EnemyEntity[]
  ): CombatHookEffects {
    for (const l of this.listeners) l.onEnemyTurnStart?.(state, enemies);
    return state.effects;
  }

  public emitEnemyPhaseChange(
    state: CombatHookState,
    enemy: EnemyEntity
  ): CombatHookEffects {
    for (const l of this.listeners) l.onEnemyPhaseChange?.(state, enemy);
    return state.effects;
  }
}
