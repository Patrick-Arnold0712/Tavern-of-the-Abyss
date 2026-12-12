import { AbyssSparkId, BrewIngredientId, RelicId } from './types';
import { TAVERN_RELIC_REGISTRY } from './catalysts';

const META_STORAGE_KEY = 'tavern_of_the_abyss_meta_v1';

export interface TavernMetaProgress {
  thorDefeated: boolean;
  unlockedSparks: AbyssSparkId[];
  unlockedIngredients: BrewIngredientId[];
}

export interface RelicSpec {
  id: RelicId;
  name: string;
  subtitle: string;
  accentColor: string;
  description: string;
}

export const RELIC_SPECS: Record<RelicId, RelicSpec> = Object.fromEntries(
  (Object.keys(TAVERN_RELIC_REGISTRY) as RelicId[]).map((id) => {
    const r = TAVERN_RELIC_REGISTRY[id];
    return [
      id,
      {
        id,
        name: r.name,
        subtitle: id.toUpperCase().replace(/_/g, ' '),
        accentColor: r.accentColor,
        description: r.description,
      },
    ];
  })
) as Record<RelicId, RelicSpec>;

export const DEFAULT_META_PROGRESS: TavernMetaProgress = {
  thorDefeated: false,
  unlockedSparks: ['karma_flame', 'frost_ember'],
  unlockedIngredients: [
    'frost_giant_ice',
    'styx_nectar',
    'yggdrasil_charcoal',
    'abyss_lizard_gland',
  ],
};

export function loadMetaProgress(): TavernMetaProgress {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return DEFAULT_META_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<TavernMetaProgress>;
    return {
      thorDefeated: Boolean(parsed.thorDefeated),
      unlockedSparks: Array.isArray(parsed.unlockedSparks)
        ? Array.from(new Set([...DEFAULT_META_PROGRESS.unlockedSparks, ...parsed.unlockedSparks]))
        : DEFAULT_META_PROGRESS.unlockedSparks,
      unlockedIngredients: Array.isArray(parsed.unlockedIngredients)
        ? Array.from(
            new Set([
              ...DEFAULT_META_PROGRESS.unlockedIngredients,
              ...parsed.unlockedIngredients,
            ])
          )
        : DEFAULT_META_PROGRESS.unlockedIngredients,
    };
  } catch {
    return DEFAULT_META_PROGRESS;
  }
}

export function saveMetaProgress(meta: TavernMetaProgress): void {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function unlockThorVictoryRewards(current: TavernMetaProgress): TavernMetaProgress {
  const next: TavernMetaProgress = {
    thorDefeated: true,
    unlockedSparks: Array.from(new Set([...current.unlockedSparks, 'tribulation_thunder'])),
    unlockedIngredients: Array.from(
      new Set([...current.unlockedIngredients, 'thor_beard_crystal'])
    ),
  };
  saveMetaProgress(next);
  return next;
}
