import { ORCHID_SPECIES } from "./orchid-catalog";
import type { GardenState, OrchidPlant } from "./orchid-sim";

export const STARTING_ORCHID_CAPACITY = 6;
export const LEGACY_ORCHID_CAPACITY = 12;
export const MAX_ORCHID_CAPACITY_CEILING = 24;

export type AchievementCategory =
  | "bloom"
  | "colors"
  | "species_set"
  | "revive"
  | "care_streak"
  | "thriving_garden";

export interface AchievementDefinition {
  id: string;
  title: string;
  goal: string;
  category: AchievementCategory;
  target: number;
  unitSingular: string;
  unitPlural: string;
}

export interface AchievementProgress {
  definition: AchievementDefinition;
  current: number;
  target: number;
  unlocked: boolean;
  progressLabel: string;
  ratio: number;
}

export interface AchievementEvaluationResult {
  garden: GardenState;
  newlyUnlocked: AchievementDefinition[];
  spotsGained: number;
  wasInitialEvaluation: boolean;
}

/**
 * Fixed, curated set of 18 achievements (6 starting spots + 18 = 24 ceiling).
 * Every achievement shows counts only and never reveals undiscovered bloom colors.
 */
export const ORCHID_ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: "first-bloom",
    title: "First Blossom",
    goal: "Bloom your first orchid",
    category: "bloom",
    target: 1,
    unitSingular: "bloom",
    unitPlural: "blooms",
  },
  {
    id: "colors-3",
    title: "Painter's Palette",
    goal: "Discover 3 different bloom colors",
    category: "colors",
    target: 3,
    unitSingular: "color",
    unitPlural: "colors",
  },
  {
    id: "thriving-3",
    title: "Sunny Windowsill",
    goal: "Grow 3 thriving orchids at once",
    category: "thriving_garden",
    target: 3,
    unitSingular: "thriving orchid",
    unitPlural: "thriving orchids",
  },
  {
    id: "care-streak-2",
    title: "Gentle Routine",
    goal: "Care for your orchids 2 days in a row",
    category: "care_streak",
    target: 2,
    unitSingular: "day",
    unitPlural: "days",
  },
  {
    id: "revive-1",
    title: "Second Wind",
    goal: "Revive a struggling orchid back to thriving",
    category: "revive",
    target: 1,
    unitSingular: "revived orchid",
    unitPlural: "revived orchids",
  },
  {
    id: "colors-6",
    title: "Botanical Rainbow",
    goal: "Discover 6 different bloom colors",
    category: "colors",
    target: 6,
    unitSingular: "color",
    unitPlural: "colors",
  },
  {
    id: "species-set-1",
    title: "First Full Palette",
    goal: "Complete every bloom color of 1 species",
    category: "species_set",
    target: 1,
    unitSingular: "species",
    unitPlural: "species",
  },
  {
    id: "care-streak-4",
    title: "Steady Hands",
    goal: "Care for your orchids 4 days in a row",
    category: "care_streak",
    target: 4,
    unitSingular: "day",
    unitPlural: "days",
  },
  {
    id: "thriving-6",
    title: "Lush Bench",
    goal: "Grow 6 thriving orchids at once",
    category: "thriving_garden",
    target: 6,
    unitSingular: "thriving orchid",
    unitPlural: "thriving orchids",
  },
  {
    id: "colors-10",
    title: "Color Collector",
    goal: "Discover 10 different bloom colors",
    category: "colors",
    target: 10,
    unitSingular: "color",
    unitPlural: "colors",
  },
  {
    id: "revive-3",
    title: "Orchid Healer",
    goal: "Revive 3 struggling orchids back to thriving",
    category: "revive",
    target: 3,
    unitSingular: "revived orchid",
    unitPlural: "revived orchids",
  },
  {
    id: "species-set-2",
    title: "Twin Palettes",
    goal: "Complete every bloom color of 2 species",
    category: "species_set",
    target: 2,
    unitSingular: "species",
    unitPlural: "species",
  },
  {
    id: "care-streak-7",
    title: "Week of Care",
    goal: "Care for your orchids 7 days in a row",
    category: "care_streak",
    target: 7,
    unitSingular: "day",
    unitPlural: "days",
  },
  {
    id: "thriving-10",
    title: "Flourishing Conservatory",
    goal: "Grow 10 thriving orchids at once",
    category: "thriving_garden",
    target: 10,
    unitSingular: "thriving orchid",
    unitPlural: "thriving orchids",
  },
  {
    id: "colors-15",
    title: "Prism Keeper",
    goal: "Discover 15 different bloom colors",
    category: "colors",
    target: 15,
    unitSingular: "color",
    unitPlural: "colors",
  },
  {
    id: "species-set-4",
    title: "Curator's Eye",
    goal: "Complete every bloom color of 4 species",
    category: "species_set",
    target: 4,
    unitSingular: "species",
    unitPlural: "species",
  },
  {
    id: "care-streak-14",
    title: "Seasoned Grower",
    goal: "Care for your orchids 14 days in a row",
    category: "care_streak",
    target: 14,
    unitSingular: "day",
    unitPlural: "days",
  },
  {
    id: "thriving-14",
    title: "Grand Orchidarium",
    goal: "Grow 14 thriving orchids at once",
    category: "thriving_garden",
    target: 14,
    unitSingular: "thriving orchid",
    unitPlural: "thriving orchids",
  },
];

const ACHIEVEMENT_BY_ID = new Map(ORCHID_ACHIEVEMENTS.map((a) => [a.id, a]));

export function getAchievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENT_BY_ID.get(id);
}

/** Local timezone YYYY-MM-DD key (never UTC) for consecutive-day care tracking. */
export function getLocalDateKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDayDiff(fromKey: string, toKey: string): number {
  const fromParts = fromKey.split("-").map(Number);
  const toParts = toKey.split("-").map(Number);
  if (fromParts.length !== 3 || toParts.length !== 3) return 0;
  const fromDate = new Date(fromParts[0], fromParts[1] - 1, fromParts[2], 12, 0, 0);
  const toDate = new Date(toParts[0], toParts[1] - 1, toParts[2], 12, 0, 0);
  return Math.round((toDate.getTime() - fromDate.getTime()) / 86_400_000);
}

export function isPlantThriving(plant: OrchidPlant): boolean {
  return plant.health >= 74 && plant.moisture >= 28 && plant.moisture <= 82;
}

export function isPlantStruggling(plant: OrchidPlant): boolean {
  return plant.health < 52 || plant.moisture < 20 || plant.moisture > 86;
}

export function countDiscoveredBloomColors(garden: GardenState): number {
  return Object.values(garden.discoveredVariants ?? {}).reduce(
    (sum, list) => sum + list.length,
    0,
  );
}

export function countCompletedSpeciesSets(garden: GardenState): number {
  return ORCHID_SPECIES.filter((sp) => {
    const discovered = garden.discoveredVariants?.[sp.id] ?? [];
    return discovered.length >= sp.colors.length;
  }).length;
}

export function countThrivingOrchids(garden: GardenState): number {
  return garden.orchids.filter(isPlantThriving).length;
}

export function getBaseOrchidCapacity(garden: GardenState): number {
  if (typeof garden.baseOrchidCapacity === "number" && Number.isFinite(garden.baseOrchidCapacity)) {
    return Math.max(
      STARTING_ORCHID_CAPACITY,
      Math.min(MAX_ORCHID_CAPACITY_CEILING, Math.floor(garden.baseOrchidCapacity)),
    );
  }
  return LEGACY_ORCHID_CAPACITY;
}

/**
 * Total orchid spots available to this garden.
 * - New players start at 6 and earn +1 per achievement up to 24.
 * - Existing players keep at least 12 (or their existing plant count) and earn +1 per achievement up to 24.
 */
export function getOrchidCapacity(garden: GardenState): number {
  const base = getBaseOrchidCapacity(garden);
  const unlockedCount = (garden.unlockedAchievementIds ?? []).length;
  const fromProgression = Math.min(MAX_ORCHID_CAPACITY_CEILING, base + unlockedCount);
  return Math.max(garden.orchids.length, fromProgression);
}

export function getSpotsOpenedByAchievements(garden: GardenState): number {
  const base = getBaseOrchidCapacity(garden);
  const capacity = getOrchidCapacity(garden);
  return Math.max(0, capacity - base);
}

export function getSpotsRemainingToCeiling(garden: GardenState): number {
  return Math.max(0, MAX_ORCHID_CAPACITY_CEILING - getOrchidCapacity(garden));
}

function getMetricForCategory(garden: GardenState, category: AchievementCategory): number {
  switch (category) {
    case "bloom":
      return garden.totalBlooms ?? 0;
    case "colors":
      return countDiscoveredBloomColors(garden);
    case "species_set":
      return countCompletedSpeciesSets(garden);
    case "revive":
      return garden.revivedPlantsCount ?? 0;
    case "care_streak":
      return Math.max(garden.bestCareDayStreak ?? 0, garden.careDayStreak ?? 0);
    case "thriving_garden":
      return Math.max(garden.maxThrivingGardenSize ?? 0, countThrivingOrchids(garden));
  }
}

export function getAchievementProgressList(garden: GardenState): AchievementProgress[] {
  const unlockedSet = new Set(garden.unlockedAchievementIds ?? []);

  return ORCHID_ACHIEVEMENTS.map((def) => {
    const unlocked = unlockedSet.has(def.id);
    const rawCurrent = getMetricForCategory(garden, def.category);
    const current = unlocked ? def.target : Math.min(def.target, Math.max(0, rawCurrent));
    const unit = def.target === 1 ? def.unitSingular : def.unitPlural;
    const progressLabel = `${current} of ${def.target} ${unit}`;
    const ratio = def.target > 0 ? Math.min(1, current / def.target) : 1;

    return {
      definition: def,
      current,
      target: def.target,
      unlocked,
      progressLabel,
      ratio,
    };
  });
}

/**
 * Returns the single closest locked achievement that can open another spot,
 * or null if the player is already at the 24-spot ceiling or has unlocked all achievements.
 */
export function getNextAchievableAchievement(garden: GardenState): AchievementProgress | null {
  if (getOrchidCapacity(garden) >= MAX_ORCHID_CAPACITY_CEILING) {
    return null;
  }
  const locked = getAchievementProgressList(garden).filter((item) => !item.unlocked);
  if (locked.length === 0) return null;

  return locked.slice().sort((a, b) => {
    if (b.ratio !== a.ratio) return b.ratio - a.ratio;
    return a.target - a.current - (b.target - b.current);
  })[0];
}

/**
 * Evaluates all achievements against the current garden state.
 * Unlocked achievements never re-lock, and each newly unlocked achievement adds +1 spot up to 24.
 */
export function evaluateGardenAchievements(inputGarden: GardenState): AchievementEvaluationResult {
  const prevCapacity = getOrchidCapacity(inputGarden);
  const wasInitialEvaluation = inputGarden.achievementsEvaluated !== true;
  const unlockedSet = new Set(inputGarden.unlockedAchievementIds ?? []);
  const newlyUnlocked: AchievementDefinition[] = [];

  const currentThriving = countThrivingOrchids(inputGarden);
  const maxThrivingGardenSize = Math.max(inputGarden.maxThrivingGardenSize ?? 0, currentThriving);

  const gardenWithPeak: GardenState = {
    ...inputGarden,
    maxThrivingGardenSize,
  };

  for (const def of ORCHID_ACHIEVEMENTS) {
    if (unlockedSet.has(def.id)) continue;
    const current = getMetricForCategory(gardenWithPeak, def.category);
    if (current >= def.target) {
      unlockedSet.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  const nextUnlockedIds = ORCHID_ACHIEVEMENTS.filter((d) => unlockedSet.has(d.id)).map((d) => d.id);
  const pendingNotices = Array.from(
    new Set([
      ...(inputGarden.pendingAchievementNoticeIds ?? []),
      ...(wasInitialEvaluation ? [] : newlyUnlocked.map((d) => d.id)),
    ]),
  );

  const nextGarden: GardenState = {
    ...gardenWithPeak,
    unlockedAchievementIds: nextUnlockedIds,
    achievementsEvaluated: true,
    pendingAchievementNoticeIds: pendingNotices,
  };

  const nextCapacity = getOrchidCapacity(nextGarden);
  const spotsGained = Math.max(0, nextCapacity - prevCapacity);

  return {
    garden: nextGarden,
    newlyUnlocked,
    spotsGained,
    wasInitialEvaluation,
  };
}

/**
 * Updates consecutive local care-day streak on any care action.
 */
export function recordCareDayActivity(
  garden: GardenState,
  nowMs = Date.now(),
): Pick<GardenState, "careDayStreak" | "bestCareDayStreak" | "lastCareLocalDate"> {
  const todayKey = getLocalDateKey(nowMs);
  const prevKey = garden.lastCareLocalDate;
  const prevStreak = Math.max(0, garden.careDayStreak ?? 0);
  const prevBest = Math.max(prevStreak, garden.bestCareDayStreak ?? 0);

  if (!prevKey) {
    const nextStreak = Math.max(1, prevStreak);
    return {
      careDayStreak: nextStreak,
      bestCareDayStreak: Math.max(prevBest, nextStreak),
      lastCareLocalDate: todayKey,
    };
  }

  const diff = getLocalDayDiff(prevKey, todayKey);
  if (diff <= 0) {
    const nextStreak = Math.max(1, prevStreak);
    return {
      careDayStreak: nextStreak,
      bestCareDayStreak: Math.max(prevBest, nextStreak),
      lastCareLocalDate: prevKey,
    };
  }

  if (diff === 1) {
    const nextStreak = prevStreak + 1;
    return {
      careDayStreak: nextStreak,
      bestCareDayStreak: Math.max(prevBest, nextStreak),
      lastCareLocalDate: todayKey,
    };
  }

  return {
    careDayStreak: 1,
    bestCareDayStreak: Math.max(prevBest, 1),
    lastCareLocalDate: todayKey,
  };
}

export function sanitizeAchievementFields(
  raw: Partial<GardenState>,
  orchidsCount: number,
): Pick<
  GardenState,
  | "baseOrchidCapacity"
  | "unlockedAchievementIds"
  | "achievementsEvaluated"
  | "pendingAchievementNoticeIds"
  | "revivedPlantsCount"
  | "careDayStreak"
  | "bestCareDayStreak"
  | "lastCareLocalDate"
  | "maxThrivingGardenSize"
> {
  const validIds = new Set(ORCHID_ACHIEVEMENTS.map((a) => a.id));
  const unlockedAchievementIds = Array.isArray(raw.unlockedAchievementIds)
    ? Array.from(
        new Set(
          raw.unlockedAchievementIds.filter(
            (id): id is string => typeof id === "string" && validIds.has(id),
          ),
        ),
      )
    : [];

  const pendingAchievementNoticeIds = Array.isArray(raw.pendingAchievementNoticeIds)
    ? Array.from(
        new Set(
          raw.pendingAchievementNoticeIds.filter(
            (id): id is string => typeof id === "string" && validIds.has(id),
          ),
        ),
      )
    : [];

  const hasSavedBase =
    typeof raw.baseOrchidCapacity === "number" && Number.isFinite(raw.baseOrchidCapacity);
  const baseOrchidCapacity = hasSavedBase
    ? Math.max(
        STARTING_ORCHID_CAPACITY,
        Math.min(MAX_ORCHID_CAPACITY_CEILING, Math.floor(raw.baseOrchidCapacity!)),
      )
    : Math.max(LEGACY_ORCHID_CAPACITY, Math.min(MAX_ORCHID_CAPACITY_CEILING, orchidsCount));

  const careDayStreak = Math.max(
    0,
    typeof raw.careDayStreak === "number" ? Math.floor(raw.careDayStreak) : 0,
  );
  const bestCareDayStreak = Math.max(
    careDayStreak,
    typeof raw.bestCareDayStreak === "number" ? Math.floor(raw.bestCareDayStreak) : 0,
  );

  return {
    baseOrchidCapacity,
    unlockedAchievementIds,
    achievementsEvaluated: raw.achievementsEvaluated === true,
    pendingAchievementNoticeIds,
    revivedPlantsCount: Math.max(
      0,
      typeof raw.revivedPlantsCount === "number" ? Math.floor(raw.revivedPlantsCount) : 0,
    ),
    careDayStreak,
    bestCareDayStreak,
    lastCareLocalDate:
      typeof raw.lastCareLocalDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastCareLocalDate)
        ? raw.lastCareLocalDate
        : undefined,
    maxThrivingGardenSize: Math.max(
      0,
      typeof raw.maxThrivingGardenSize === "number" ? Math.floor(raw.maxThrivingGardenSize) : 0,
    ),
  };
}
