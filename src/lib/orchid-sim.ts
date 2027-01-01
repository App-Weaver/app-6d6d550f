import {
  getBloomColor,
  getSpecies,
  getUnlockedSpeciesIds,
  pickRandomColorId,
  type LightPosition,
  type OrchidLifecycleStage,
  type OrchidSpecies,
} from "./orchid-catalog";
import {
  advancePropagations,
  getCosmeticById,
  getMetricsFromGarden,
  getUnlockedCosmeticIds,
  getUnlockedSpotIds,
  GREENHOUSE_SPOTS,
  sanitizeSessionGardenFields,
  sanitizeSessionPlantFields,
  type BloomPortraitCard,
  type PropagationCutting,
} from "./orchid-session";
import {
  evaluateGardenAchievements,
  getNextAchievableAchievement,
  getOrchidCapacity,
  isPlantStruggling,
  isPlantThriving,
  MAX_ORCHID_CAPACITY_CEILING,
  recordCareDayActivity,
  sanitizeAchievementFields,
  STARTING_ORCHID_CAPACITY,
} from "./orchid-achievements";

export type CareActionType = "water" | "mist" | "feed" | "repot" | "light";

export type PlantIssueId =
  | "overwatered"
  | "thirsty"
  | "too_bright"
  | "too_dim"
  | "low_humidity"
  | "low_nutrients"
  | "needs_repot"
  | "wilting";

export interface OrchidPlant {
  id: string;
  speciesId: string;
  nickname: string;
  createdAt: number;
  ageDays: number;
  health: number; // 0-100
  moisture: number; // 0-100
  lightPosition: LightPosition;
  humidity: number; // 0-100
  nutrients: number; // 0-100
  potFreshness: number; // 0-100
  stage: OrchidLifecycleStage;
  stageProgress: number; // 0-100
  bloomDaysRemaining: number;
  /** Internal random genetic bloom color; never revealed in UI before blooming */
  hiddenColorId: string;
  /** Set once the orchid enters bloom */
  revealedColorId: string | null;
  bloomCount: number;
  cooldowns: Partial<Record<CareActionType, number>>;
  lastSimulatedAt: number;
  lastCareNote?: string;
  isSeedling?: boolean;
  parentNames?: [string, string];
  parentSpeciesIds?: [string, string];
  lastPollinatedAt?: number;
  facing?: 1 | -1;
  potId?: string;
  mountId?: string;
  decorId?: string;
  spotId?: string;
  bloomStartedAt?: number;
  wasStruggling?: boolean;
}

export interface BloomDiscoveryEvent {
  plantId: string;
  plantNickname: string;
  speciesId: string;
  colorId: string;
  isNewColor: boolean;
  newlyUnlockedSpeciesIds: string[];
  timestamp: number;
}

export interface AwayPlantChange {
  plantId: string;
  nickname: string;
  speciesName: string;
  highlights: string[];
}

export interface AwaySummary {
  elapsedMs: number;
  elapsedLabel: string;
  changes: AwayPlantChange[];
  discoveries: BloomDiscoveryEvent[];
  propagationNotes?: string[];
  newPortraitCount?: number;
  newCosmeticIds?: string[];
  newAchievementIds?: string[];
  spotsGained?: number;
}

export interface GardenState {
  version: number;
  orchids: OrchidPlant[];
  /** speciesId -> discovered colorIds */
  discoveredVariants: Record<string, string[]>;
  totalBlooms: number;
  totalCareActions: number;
  onboardingCompleted: boolean;
  reducedMotion: boolean;
  lastVisitAt: number;
  updatedAt: number;
  propagations?: PropagationCutting[];
  portraits?: BloomPortraitCard[];
  unlockedCosmeticIds?: string[];
  unlockedSpotIds?: string[];
  totalPropagationsCompleted?: number;
  totalPortraitsCreated?: number;
  spotDecor?: Record<string, string>;
  baseOrchidCapacity?: number;
  unlockedAchievementIds?: string[];
  achievementsEvaluated?: boolean;
  pendingAchievementNoticeIds?: string[];
  revivedPlantsCount?: number;
  careDayStreak?: number;
  bestCareDayStreak?: number;
  lastCareLocalDate?: string;
  maxThrivingGardenSize?: number;
}

export interface CareActionResult {
  garden: GardenState;
  ok: boolean;
  feedback: string;
  tone: "positive" | "caution" | "neutral";
  discovery: BloomDiscoveryEvent | null;
  newlyUnlockedAchievementIds?: string[];
  spotsGained?: number;
}

export interface PlantStatusBadge {
  label: string;
  tone: "thriving" | "bloom" | "attention" | "warning" | "resting";
  shortHint: string;
}

export interface DiagnosisItem {
  id: PlantIssueId | "healthy";
  severity: "good" | "caution" | "urgent";
  title: string;
  explanation: string;
  recommendedAction: string;
}

export const MAX_GARDEN_ORCHIDS = 12;

export const POLLINATION_COOLDOWN_MS = 180_000;

export const CARE_COOLDOWN_MS: Record<CareActionType, number> = {
  water: 40_000,
  mist: 25_000,
  feed: 80_000,
  repot: 110_000,
  light: 1_500,
};

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `orch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getLightExposureScore(light: LightPosition, ideal: LightPosition): number {
  if (light === ideal) return 100;
  if (
    (light === "indirect" && (ideal === "shade" || ideal === "bright")) ||
    (ideal === "indirect" && (light === "shade" || light === "bright"))
  ) {
    return 65;
  }
  return 28;
}

export function getLightRelation(
  light: LightPosition,
  ideal: LightPosition,
): "ideal" | "too_bright" | "too_dim" {
  const order: Record<LightPosition, number> = { shade: 0, indirect: 1, bright: 2 };
  if (order[light] === order[ideal]) return "ideal";
  return order[light] > order[ideal] ? "too_bright" : "too_dim";
}

export function getPlantIssues(plant: OrchidPlant): PlantIssueId[] {
  const species = getSpecies(plant.speciesId);
  const issues: PlantIssueId[] = [];

  if (plant.moisture > Math.min(86, species.idealMoisture[1] + 12)) {
    issues.push("overwatered");
  } else if (plant.moisture < Math.max(18, species.idealMoisture[0] - 12)) {
    issues.push("thirsty");
  }

  const lightRel = getLightRelation(plant.lightPosition, species.idealLight);
  if (lightRel === "too_bright") {
    issues.push("too_bright");
  } else if (lightRel === "too_dim") {
    issues.push("too_dim");
  }

  if (plant.humidity < species.idealHumidity[0] - 12) {
    issues.push("low_humidity");
  }
  if (plant.nutrients < species.idealNutrients[0] - 14) {
    issues.push("low_nutrients");
  }
  if (plant.potFreshness < 35) {
    issues.push("needs_repot");
  }
  if (plant.health < 42) {
    issues.push("wilting");
  }

  return issues;
}

export function getPlantStatusBadge(plant: OrchidPlant): PlantStatusBadge {
  const issues = getPlantIssues(plant);

  if (issues.includes("overwatered")) {
    return {
      label: "Overwatered",
      tone: "warning",
      shortHint: "Roots are soggy — repot or let bark dry out.",
    };
  }
  if (issues.includes("wilting")) {
    return {
      label: "Struggling",
      tone: "warning",
      shortHint: "Check diagnosis to help it bounce back.",
    };
  }
  if (issues.includes("thirsty")) {
    return {
      label: "Thirsty",
      tone: "attention",
      shortHint: "Bark is dry — give it a gentle watering.",
    };
  }
  if (issues.includes("too_bright")) {
    return {
      label: "Sunstressed",
      tone: "attention",
      shortHint: "Light is too harsh — move to a softer spot.",
    };
  }
  if (issues.includes("too_dim")) {
    return {
      label: "Needs Light",
      tone: "attention",
      shortHint: "Move to a brighter window for spikes.",
    };
  }
  if (issues.includes("low_humidity")) {
    return {
      label: "Dry Air",
      tone: "attention",
      shortHint: "A quick mist will refresh its leaves.",
    };
  }
  if (issues.includes("needs_repot")) {
    return {
      label: "Needs Repot",
      tone: "attention",
      shortHint: "Fresh bark mix will boost root health.",
    };
  }

  if (plant.stage === "bloom") {
    return {
      label: "In Bloom",
      tone: "bloom",
      shortHint: `Blooming brightly (~${Math.max(1, Math.ceil(plant.bloomDaysRemaining))}d left).`,
    };
  }
  if (plant.stage === "bud") {
    return {
      label: "Budding",
      tone: "thriving",
      shortHint: "Buds are swelling — keep care steady!",
    };
  }
  if (plant.stage === "spike") {
    return {
      label: "Spiking",
      tone: "thriving",
      shortHint: "A flower spike is rising!",
    };
  }
  if (plant.stage === "resting") {
    return {
      label: "Resting",
      tone: "resting",
      shortHint: "Recharging after bloom before a new cycle.",
    };
  }

  return {
    label: "Thriving",
    tone: "thriving",
    shortHint: "Healthy foliage building energy for a spike.",
  };
}

export function diagnoseOrchid(plant: OrchidPlant): DiagnosisItem[] {
  const species = getSpecies(plant.speciesId);
  const issues = getPlantIssues(plant);
  const items: DiagnosisItem[] = [];

  if (issues.includes("overwatered")) {
    items.push({
      id: "overwatered",
      severity: "urgent",
      title: "Soggy bark & root stress",
      explanation: `Moisture is at ${Math.round(plant.moisture)}%, above ${species.commonName}'s ideal ${species.idealMoisture[0]}–${species.idealMoisture[1]}% range.`,
      recommendedAction: "Use Repot & Tidy to drain excess water, or wait before watering again.",
    });
  }
  if (issues.includes("thirsty")) {
    items.push({
      id: "thirsty",
      severity: "urgent",
      title: "Dry roots",
      explanation: `Moisture has fallen to ${Math.round(plant.moisture)}%. Dehydrated roots slow growth and can cause bud drop.`,
      recommendedAction: "Tap Water to soak the bark.",
    });
  }
  if (issues.includes("too_bright")) {
    items.push({
      id: "too_bright",
      severity: "caution",
      title: "Too much direct sun",
      explanation: `${species.name} prefers ${species.idealLight} light, but is currently in ${plant.lightPosition} light.`,
      recommendedAction: `Switch light position to ${species.idealLight}.`,
    });
  }
  if (issues.includes("too_dim")) {
    items.push({
      id: "too_dim",
      severity: "caution",
      title: "Not enough light for blooms",
      explanation: `${species.name} needs ${species.idealLight} light to send up a flower spike.`,
      recommendedAction: `Move light position to ${species.idealLight}.`,
    });
  }
  if (issues.includes("low_humidity")) {
    items.push({
      id: "low_humidity",
      severity: "caution",
      title: "Low humidity",
      explanation: `Air humidity is ${Math.round(plant.humidity)}% (prefers ${species.idealHumidity[0]}–${species.idealHumidity[1]}%).`,
      recommendedAction: "Tap Mist to surround the leaves in gentle dew.",
    });
  }
  if (issues.includes("low_nutrients")) {
    items.push({
      id: "low_nutrients",
      severity: "caution",
      title: "Hungry for nutrients",
      explanation: `Nutrient reserves are low (${Math.round(plant.nutrients)}%). Feeding fuels spikes and lasting blooms.`,
      recommendedAction: "Tap Feed to add balanced orchid fertilizer.",
    });
  }
  if (issues.includes("needs_repot")) {
    items.push({
      id: "needs_repot",
      severity: "caution",
      title: "Tired potting mix",
      explanation: "The bark mix has broken down over time and holds less air around the roots.",
      recommendedAction: "Tap Repot & Tidy for fresh bark and trimmed roots.",
    });
  }

  if (items.length === 0) {
    const stageTip =
      plant.stage === "bloom"
        ? "Keep moisture and humidity steady to extend these blooms."
        : plant.stage === "bud"
          ? "Buds are nearly ready to open — avoid overwatering or sudden dryness."
          : plant.stage === "spike"
            ? "The flower spike is climbing well. Gentle feeding helps buds form."
            : plant.stage === "resting"
              ? "Your orchid is resting after flowering. Light watering and patience will wake its next cycle."
              : "Conditions look lovely! Steady care will encourage a new flower spike.";

    items.push({
      id: "healthy",
      severity: "good",
      title: "Balanced & content",
      explanation: `${species.name} is comfortable in ${plant.lightPosition} light with ${Math.round(plant.health)}% health.`,
      recommendedAction: stageTip,
    });
  }

  return items;
}

export function createOrchidPlant(
  speciesId: string,
  options?: {
    nickname?: string;
    now?: number;
    starter?: boolean;
    hiddenColorId?: string;
    isSeedling?: boolean;
    parentNames?: [string, string];
    parentSpeciesIds?: [string, string];
  },
): OrchidPlant {
  const species = getSpecies(speciesId);
  const now = options?.now ?? Date.now();
  const hiddenColorId = options?.hiddenColorId ?? pickRandomColorId(species.id);

  return {
    id: generateId(),
    speciesId: species.id,
    nickname: options?.nickname?.trim() || species.commonName,
    createdAt: now,
    ageDays: options?.starter ? 2 : 0,
    health: options?.starter ? 84 : 88,
    moisture: options?.starter ? 44 : 58,
    lightPosition: species.idealLight,
    humidity: options?.starter ? 52 : 62,
    nutrients: options?.starter ? 55 : 64,
    potFreshness: 96,
    stage: "leaves",
    stageProgress: options?.starter ? 35 : 8,
    bloomDaysRemaining: 0,
    hiddenColorId,
    revealedColorId: null,
    bloomCount: 0,
    cooldowns: {},
    lastSimulatedAt: now,
    lastCareNote: options?.isSeedling
      ? "A freshly potted mystery seedling with quiet promise."
      : options?.starter
        ? "Ready for its first drink of water."
        : "Settled into fresh orchid bark.",
    ...(options?.isSeedling ? { isSeedling: true } : {}),
    ...(options?.parentNames ? { parentNames: options.parentNames } : {}),
    ...(options?.parentSpeciesIds ? { parentSpeciesIds: options.parentSpeciesIds } : {}),
  };
}

export function createInitialGardenState(now = Date.now()): GardenState {
  const starter = createOrchidPlant("phalaenopsis", {
    nickname: "First Moth Orchid",
    now,
    starter: true,
  });

  const base: GardenState = {
    version: 1,
    orchids: [starter],
    discoveredVariants: {},
    totalBlooms: 0,
    totalCareActions: 0,
    onboardingCompleted: false,
    reducedMotion: false,
    lastVisitAt: now,
    updatedAt: now,
    propagations: [],
    portraits: [],
    totalPropagationsCompleted: 0,
    totalPortraitsCreated: 0,
    spotDecor: {},
    baseOrchidCapacity: STARTING_ORCHID_CAPACITY,
    unlockedAchievementIds: [],
    achievementsEvaluated: true,
    pendingAchievementNoticeIds: [],
    revivedPlantsCount: 0,
    careDayStreak: 0,
    bestCareDayStreak: 0,
    maxThrivingGardenSize: 1,
  };
  const metrics = getMetricsFromGarden(base);
  base.unlockedCosmeticIds = getUnlockedCosmeticIds(metrics);
  base.unlockedSpotIds = getUnlockedSpotIds(metrics);
  return base;
}

export function formatElapsedTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) {
    return `${Math.max(1, minutes)} min`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hr${hours === 1 ? "" : "s"}`;
  }
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

function recordBloomDiscovery(
  garden: GardenState,
  plant: OrchidPlant,
  now: number,
): BloomDiscoveryEvent {
  const prevUnlocked = new Set(getUnlockedSpeciesIds(garden.totalBlooms));
  garden.totalBlooms += 1;
  const nextUnlocked = getUnlockedSpeciesIds(garden.totalBlooms);
  const newlyUnlockedSpeciesIds = nextUnlocked.filter((id) => !prevUnlocked.has(id));

  const colorId = plant.revealedColorId ?? plant.hiddenColorId;
  plant.revealedColorId = colorId;
  plant.bloomCount += 1;
  plant.bloomStartedAt = now;

  const existing = garden.discoveredVariants[plant.speciesId] ?? [];
  const isNewColor = !existing.includes(colorId);
  if (isNewColor) {
    garden.discoveredVariants = {
      ...garden.discoveredVariants,
      [plant.speciesId]: [...existing, colorId],
    };
  }

  return {
    plantId: plant.id,
    plantNickname: plant.nickname,
    speciesId: plant.speciesId,
    colorId,
    isNewColor,
    newlyUnlockedSpeciesIds,
    timestamp: now,
  };
}

function computeCareQuality(plant: OrchidPlant, species: OrchidSpecies): number {
  const mScore =
    plant.moisture >= species.idealMoisture[0] && plant.moisture <= species.idealMoisture[1]
      ? 1
      : Math.max(
          0,
          1 -
            Math.min(
              Math.abs(plant.moisture - species.idealMoisture[0]),
              Math.abs(plant.moisture - species.idealMoisture[1]),
            ) /
              38,
        );

  const hScore =
    plant.humidity >= species.idealHumidity[0] && plant.humidity <= species.idealHumidity[1]
      ? 1
      : Math.max(
          0,
          1 -
            Math.min(
              Math.abs(plant.humidity - species.idealHumidity[0]),
              Math.abs(plant.humidity - species.idealHumidity[1]),
            ) /
              42,
        );

  const nScore =
    plant.nutrients >= species.idealNutrients[0] && plant.nutrients <= species.idealNutrients[1]
      ? 1
      : Math.max(
          0,
          1 -
            Math.min(
              Math.abs(plant.nutrients - species.idealNutrients[0]),
              Math.abs(plant.nutrients - species.idealNutrients[1]),
            ) /
              45,
        );

  const lScore = getLightExposureScore(plant.lightPosition, species.idealLight) / 100;
  const pScore = clamp(plant.potFreshness / 60, 0.35, 1);

  return mScore * 0.32 + lScore * 0.28 + hScore * 0.16 + nScore * 0.14 + pScore * 0.1;
}

/**
 * Advances the entire garden to `now`.
 * Away-time decay is intentionally gentle and capped so returning after several days
 * never kills plants or creates dead ends.
 */
export function simulateGardenToNow(
  inputGarden: GardenState,
  now = Date.now(),
  options?: { generateAwaySummary?: boolean },
): { garden: GardenState; awaySummary: AwaySummary | null; discoveries: BloomDiscoveryEvent[] } {
  const garden: GardenState = {
    ...inputGarden,
    discoveredVariants: { ...inputGarden.discoveredVariants },
    orchids: inputGarden.orchids.map((o) => ({ ...o, cooldowns: { ...o.cooldowns } })),
  };

  const elapsedSinceVisit = Math.max(0, now - (garden.lastVisitAt || now));
  const shouldSummarize =
    Boolean(options?.generateAwaySummary) && elapsedSinceVisit >= 5 * 60_000;

  const awayChanges: AwayPlantChange[] = [];
  const discoveries: BloomDiscoveryEvent[] = [];

  for (const plant of garden.orchids) {
    const species = getSpecies(plant.speciesId);
    const rawElapsedMs = Math.max(0, now - (plant.lastSimulatedAt || now));
    if (rawElapsedMs < 1_000) continue;

    const highlights: string[] = [];
    const prevStage = plant.stage;

    // Real calendar age advances gently
    plant.ageDays = round1((now - plant.createdAt) / (24 * 60 * 60 * 1000));

    // Cap effective away decay at 48 hours so players away for a week aren't punished
    const effectiveHours = Math.min(rawElapsedMs / 3_600_000, 48);

    // Gentle resource drift per hour
    const lightDrainFactor =
      plant.lightPosition === "bright" ? 1.2 : plant.lightPosition === "shade" ? 0.8 : 1.0;

    const prevMoisture = plant.moisture;
    plant.moisture = round1(clamp(plant.moisture - effectiveHours * 1.45 * lightDrainFactor, 16, 100));
    plant.humidity = round1(clamp(plant.humidity - effectiveHours * 1.15, 22, 100));
    plant.nutrients = round1(clamp(plant.nutrients - effectiveHours * 0.55, 18, 100));
    plant.potFreshness = round1(
      clamp(
        plant.potFreshness - effectiveHours * (plant.moisture > 80 ? 0.65 : 0.16),
        20,
        100,
      ),
    );

    const careQuality = computeCareQuality(plant, species);

    // Health gently moves toward careQuality * 100, floored at 18 so no silent death
    const healthDelta = (careQuality - 0.56) * effectiveHours * 3.8;
    plant.health = round1(clamp(plant.health + healthDelta, 18, 100));

    // Lifecycle progression
    if (plant.stage === "bloom") {
      // Good care slows bloom aging; neglect speeds wilting
      const bloomRate = careQuality >= 0.72 ? 0.65 : careQuality >= 0.48 ? 1.0 : 1.7;
      plant.bloomDaysRemaining = round1(
        Math.max(0, plant.bloomDaysRemaining - (effectiveHours / 24) * bloomRate),
      );
      if (plant.bloomDaysRemaining <= 0) {
        plant.stage = "resting";
        plant.stageProgress = 0;
        highlights.push("Finished blooming and entered a peaceful rest.");
      } else if (careQuality < 0.42 && shouldSummarize) {
        highlights.push("Flowers are starting to wilt — a little care will extend the bloom.");
      }
    } else if (plant.stage === "resting") {
      // Resting recharges steadily even with light care
      const restGain = effectiveHours * (careQuality >= 0.5 ? 6.5 : 3.2);
      plant.stageProgress = round1(clamp(plant.stageProgress + restGain, 0, 100));
      if (plant.stageProgress >= 100) {
        plant.stage = "leaves";
        plant.stageProgress = 12;
        highlights.push("Woke from rest with fresh leaf growth!");
      }
    } else {
      // leaves -> spike -> bud -> bloom
      if (careQuality >= 0.58 && plant.health >= 48) {
        const progressGain = effectiveHours * 7.2 * species.growthRate * careQuality;
        plant.stageProgress = round1(clamp(plant.stageProgress + progressGain, 0, 100));

        if (plant.stageProgress >= 100) {
          if (plant.stage === "leaves") {
            plant.stage = "spike";
            plant.stageProgress = 10;
            highlights.push("Sent up a new flower spike!");
          } else if (plant.stage === "spike") {
            plant.stage = "bud";
            plant.stageProgress = 10;
            highlights.push("Formed plump flower buds!");
          } else if (plant.stage === "bud") {
            plant.stage = "bloom";
            plant.stageProgress = 100;
            plant.bloomDaysRemaining = species.bloomDurationDays;
            const discovery = recordBloomDiscovery(garden, plant, now);
            discoveries.push(discovery);
            const color = getBloomColor(plant.speciesId, discovery.colorId);
            highlights.push(
              `Bloomed in ${color?.name ?? "a new color"}${discovery.isNewColor ? " (new discovery!)" : ""}!`,
            );
          }
        }
      } else if (plant.stage === "bud" && plant.health < 34 && effectiveHours >= 8) {
        // Severe prolonged neglect can cause bud drop back to spike
        plant.stage = "spike";
        plant.stageProgress = 45;
        highlights.push("Dropped a bud due to stress — gentle care will help it try again.");
      }
    }

    if (shouldSummarize) {
      if (prevMoisture >= species.idealMoisture[0] && plant.moisture < species.idealMoisture[0] - 8) {
        highlights.push("Bark dried out while you were away — ready for a drink.");
      }
      if (prevStage === plant.stage && highlights.length === 0) {
        if (plant.health >= 72) {
          highlights.push("Stayed calm and healthy while you were away.");
        } else {
          highlights.push("Could use a quick check-in to perk back up.");
        }
      }
      if (highlights.length > 0) {
        awayChanges.push({
          plantId: plant.id,
          nickname: plant.nickname,
          speciesName: species.commonName,
          highlights,
        });
      }
    }

    if (isPlantStruggling(plant)) {
      plant.wasStruggling = true;
    }

    plant.lastSimulatedAt = now;
  }

  const previousVisitAt = garden.lastVisitAt || now;
  const { propagations, notes: propagationNotes } = advancePropagations(
    garden.propagations ?? [],
    now,
    shouldSummarize,
  );
  garden.propagations = propagations;

  const metrics = getMetricsFromGarden(garden);
  const prevCosmetics = new Set(garden.unlockedCosmeticIds ?? []);
  const nextCosmetics = getUnlockedCosmeticIds(metrics);
  const newCosmeticIds = nextCosmetics.filter((id) => !prevCosmetics.has(id));
  garden.unlockedCosmeticIds = nextCosmetics;
  garden.unlockedSpotIds = getUnlockedSpotIds(metrics);

  const newPortraitCount = (garden.portraits ?? []).filter(
    (p) => p.createdAt > previousVisitAt,
  ).length;

  let newAchievementIds: string[] = [];
  let spotsGained = 0;
  if (garden.achievementsEvaluated === true) {
    const evalRes = evaluateGardenAchievements(garden);
    garden.unlockedAchievementIds = evalRes.garden.unlockedAchievementIds;
    garden.pendingAchievementNoticeIds = evalRes.garden.pendingAchievementNoticeIds;
    garden.maxThrivingGardenSize = evalRes.garden.maxThrivingGardenSize;
    newAchievementIds = evalRes.newlyUnlocked.map((a) => a.id);
    spotsGained = evalRes.spotsGained;
  }

  garden.lastVisitAt = now;
  garden.updatedAt = now;

  const hasSessionNews =
    propagationNotes.length > 0 ||
    newCosmeticIds.length > 0 ||
    newPortraitCount > 0 ||
    newAchievementIds.length > 0;

  const awaySummary: AwaySummary | null =
    shouldSummarize && (awayChanges.length > 0 || hasSessionNews)
      ? {
          elapsedMs: elapsedSinceVisit,
          elapsedLabel: formatElapsedTime(elapsedSinceVisit),
          changes: awayChanges,
          discoveries,
          propagationNotes,
          newPortraitCount,
          newCosmeticIds,
          newAchievementIds,
          spotsGained,
        }
      : null;

  return { garden, awaySummary, discoveries };
}

export function getActionCooldownRemainingMs(
  plant: OrchidPlant,
  action: CareActionType,
  now = Date.now(),
): number {
  const readyAt = plant.cooldowns[action] ?? 0;
  return Math.max(0, readyAt - now);
}

/**
 * Applies a player care action to a single orchid.
 * Gives visible progress, enforces cooldowns, and produces clear plain-language feedback.
 */
export function applyCareAction(
  inputGarden: GardenState,
  plantId: string,
  action: CareActionType,
  options?: { lightPosition?: LightPosition; now?: number },
): CareActionResult {
  const now = options?.now ?? Date.now();
  const { garden } = simulateGardenToNow(inputGarden, now, { generateAwaySummary: false });

  const idx = garden.orchids.findIndex((o) => o.id === plantId);
  if (idx === -1) {
    return {
      garden,
      ok: false,
      feedback: "Orchid not found.",
      tone: "neutral",
      discovery: null,
    };
  }

  const plant = { ...garden.orchids[idx], cooldowns: { ...garden.orchids[idx].cooldowns } };
  const species = getSpecies(plant.speciesId);
  const wasStrugglingBefore = Boolean(plant.wasStruggling || isPlantStruggling(plant));

  const remaining = getActionCooldownRemainingMs(plant, action, now);
  if (remaining > 0) {
    const secs = Math.ceil(remaining / 1000);
    return {
      garden,
      ok: false,
      feedback: `Give it ${secs}s to absorb your last care before doing that again.`,
      tone: "neutral",
      discovery: null,
    };
  }

  let feedback = "";
  let tone: "positive" | "caution" | "neutral" = "positive";
  let stageBoost = 0;
  let discovery: BloomDiscoveryEvent | null = null;

  if (action === "water") {
    const wasOver = plant.moisture > species.idealMoisture[1] + 4;
    plant.moisture = round1(clamp(plant.moisture + 28, 0, 100));
    if (wasOver || plant.moisture > Math.min(88, species.idealMoisture[1] + 14)) {
      plant.health = round1(clamp(plant.health - 9, 18, 100));
      plant.potFreshness = round1(clamp(plant.potFreshness - 8, 15, 100));
      feedback = "Too much water! Roots are soggy — use Repot & Tidy or let the bark dry out.";
      tone = "caution";
    } else {
      plant.health = round1(clamp(plant.health + 6, 18, 100));
      stageBoost = 16;
      feedback = "Fresh drink absorbed! Roots look plump and silvery-green.";
      tone = "positive";
    }
  } else if (action === "mist") {
    plant.humidity = round1(clamp(plant.humidity + 26, 0, 100));
    plant.moisture = round1(clamp(plant.moisture + 4, 0, 100));
    plant.health = round1(clamp(plant.health + 4, 18, 100));
    stageBoost = 11;
    feedback = "Gentle mist settled on the leaves. Air humidity is refreshed.";
    tone = "positive";
  } else if (action === "feed") {
    if (plant.nutrients > 86) {
      plant.nutrients = round1(clamp(plant.nutrients + 10, 0, 100));
      plant.health = round1(clamp(plant.health - 6, 18, 100));
      plant.potFreshness = round1(clamp(plant.potFreshness - 6, 15, 100));
      feedback = "Slightly overfed — extra fertilizer salts can stress roots. Wait before feeding again.";
      tone = "caution";
    } else {
      plant.nutrients = round1(clamp(plant.nutrients + 30, 0, 100));
      plant.health = round1(clamp(plant.health + 5, 18, 100));
      stageBoost = 22;
      feedback = "Balanced orchid feed added — fueling strong spikes and vibrant blooms.";
      tone = "positive";
    }
  } else if (action === "repot") {
    const wasSoggy = plant.moisture > species.idealMoisture[1] + 8;
    plant.potFreshness = 100;
    if (wasSoggy) {
      plant.moisture = Math.round((species.idealMoisture[0] + species.idealMoisture[1]) / 2);
    }
    plant.health = round1(clamp(plant.health + 14, 18, 100));
    stageBoost = 12;
    feedback = wasSoggy
      ? "Repotted into airy bark and drained excess water — roots can breathe again!"
      : "Tidied leaves and refreshed the orchid bark mix. Roots feel revitalized.";
    tone = "positive";
  } else if (action === "light") {
    const order: LightPosition[] = ["shade", "indirect", "bright"];
    const nextLight =
      options?.lightPosition ?? order[(order.indexOf(plant.lightPosition) + 1) % order.length];
    plant.lightPosition = nextLight;
    const rel = getLightRelation(nextLight, species.idealLight);
    if (rel === "ideal") {
      plant.health = round1(clamp(plant.health + 4, 18, 100));
      stageBoost = 6;
      feedback = `Moved to ${nextLight} light — ${species.name} loves this spot!`;
      tone = "positive";
    } else if (rel === "too_bright") {
      feedback = `Moved to ${nextLight} light — a bit harsh for ${species.commonName}; watch for sunstress.`;
      tone = "caution";
    } else {
      feedback = `Moved to ${nextLight} light — a little dim for ${species.commonName} to spike.`;
      tone = "caution";
    }
  }

  // Apply stage progress boost when conditions are healthy
  const careQuality = computeCareQuality(plant, species);
  if (stageBoost > 0 && tone === "positive") {
    if (plant.stage === "bloom") {
      // Good care extends bloom duration (up to 1.4x species base)
      const maxDays = round1(species.bloomDurationDays * 1.4);
      plant.bloomDaysRemaining = round1(Math.min(maxDays, plant.bloomDaysRemaining + 0.8));
    } else if (plant.stage === "resting") {
      plant.stageProgress = round1(clamp(plant.stageProgress + stageBoost * 1.35, 0, 100));
      if (plant.stageProgress >= 100) {
        plant.stage = "leaves";
        plant.stageProgress = 12;
        feedback = "Your orchid finished resting and unfurled fresh new leaves!";
      }
    } else if (careQuality >= 0.52 && plant.health >= 44) {
      const scaledBoost = stageBoost * species.growthRate * (0.75 + careQuality * 0.5);
      plant.stageProgress = round1(clamp(plant.stageProgress + scaledBoost, 0, 100));

      if (plant.stageProgress >= 100) {
        if (plant.stage === "leaves") {
          plant.stage = "spike";
          plant.stageProgress = 12;
          feedback = "Exciting! A slender flower spike just emerged from the leaves!";
        } else if (plant.stage === "spike") {
          plant.stage = "bud";
          plant.stageProgress = 12;
          feedback = "Plump flower buds are forming along the spike!";
        } else if (plant.stage === "bud") {
          plant.stage = "bloom";
          plant.stageProgress = 100;
          plant.bloomDaysRemaining = species.bloomDurationDays;
          discovery = recordBloomDiscovery(garden, plant, now);
          const color = getBloomColor(plant.speciesId, discovery.colorId);
          feedback = `It bloomed! Revealed ${color?.name ?? "a gorgeous blossom"}!`;
        }
      }
    }
  }

  if (action === "light") {
    plant.spotId = undefined;
  }

  if (isPlantStruggling(plant)) {
    plant.wasStruggling = true;
  } else if (wasStrugglingBefore && isPlantThriving(plant)) {
    plant.wasStruggling = false;
    garden.revivedPlantsCount = (garden.revivedPlantsCount ?? 0) + 1;
  }

  plant.cooldowns[action] = now + CARE_COOLDOWN_MS[action];
  plant.lastCareNote = feedback;
  plant.lastSimulatedAt = now;

  garden.orchids[idx] = plant;
  garden.totalCareActions += 1;
  Object.assign(garden, recordCareDayActivity(garden, now));
  garden.updatedAt = now;

  const evalRes = evaluateGardenAchievements(garden);

  return {
    garden: evalRes.garden,
    ok: true,
    feedback,
    tone,
    discovery,
    newlyUnlockedAchievementIds: evalRes.newlyUnlocked.map((a) => a.id),
    spotsGained: evalRes.spotsGained,
  };
}

export function adoptOrchid(
  inputGarden: GardenState,
  speciesId: string,
  nickname?: string,
  now = Date.now(),
): { garden: GardenState; plant: OrchidPlant | null; error?: string } {
  const capacity = getOrchidCapacity(inputGarden);
  if (inputGarden.orchids.length >= capacity) {
    const nextGoal = getNextAchievableAchievement(inputGarden);
    return {
      garden: inputGarden,
      plant: null,
      error: nextGoal
        ? `Your greenhouse is full (${capacity}/${capacity} spots). Earn "${nextGoal.definition.title}" (${nextGoal.definition.goal} — ${nextGoal.progressLabel}) to open another spot.`
        : `Your greenhouse is at its ${capacity}-orchid ceiling. Retire an orchid via Details to make room.`,
    };
  }

  const unlocked = getUnlockedSpeciesIds(inputGarden.totalBlooms);
  if (!unlocked.includes(speciesId)) {
    return {
      garden: inputGarden,
      plant: null,
      error: "Bloom more orchids to unlock this species first.",
    };
  }

  const species = getSpecies(speciesId);
  const existingOfSpecies = inputGarden.orchids.filter((o) => o.speciesId === speciesId).length;
  const defaultNickname =
    existingOfSpecies === 0
      ? species.commonName
      : `${species.commonName} #${existingOfSpecies + 1}`;

  const plant = createOrchidPlant(speciesId, {
    nickname: nickname?.trim() || defaultNickname,
    now,
  });

  const nextGarden: GardenState = {
    ...inputGarden,
    orchids: [...inputGarden.orchids, plant],
    updatedAt: now,
  };

  return { garden: evaluateGardenAchievements(nextGarden).garden, plant };
}

export function getBloomingOrchids(garden: GardenState): OrchidPlant[] {
  return garden.orchids.filter((o) => o.stage === "bloom");
}

export function getPollinationCooldownRemainingMs(
  plant: OrchidPlant,
  now = Date.now(),
): number {
  if (!plant.lastPollinatedAt) return 0;
  return Math.max(0, plant.lastPollinatedAt + POLLINATION_COOLDOWN_MS - now);
}

/**
 * Cross-pollinates two simultaneously blooming orchids to produce a mystery seedling.
 * The seedling inherits one parent's species and receives boosted odds (75% weighted pool)
 * of revealing an undiscovered bloom color from that species while keeping every listed
 * color possible and hidden until bloom.
 */
export function crossPollinateOrchids(
  inputGarden: GardenState,
  parentAId: string,
  parentBId: string,
  nickname?: string,
  now = Date.now(),
): { garden: GardenState; seedling: OrchidPlant | null; error?: string } {
  const capacity = getOrchidCapacity(inputGarden);
  if (inputGarden.orchids.length >= capacity) {
    const nextGoal = getNextAchievableAchievement(inputGarden);
    return {
      garden: inputGarden,
      seedling: null,
      error: nextGoal
        ? `Your greenhouse is full (${capacity}/${capacity} spots). Earn "${nextGoal.definition.title}" (${nextGoal.definition.goal} — ${nextGoal.progressLabel}) to open another spot.`
        : `Your greenhouse is at its ${capacity}-orchid ceiling. Retire an orchid via Details to make room for a seedling.`,
    };
  }

  if (parentAId === parentBId) {
    return {
      garden: inputGarden,
      seedling: null,
      error: "Choose two different blooming orchids to cross-pollinate.",
    };
  }

  const parentA = inputGarden.orchids.find((o) => o.id === parentAId);
  const parentB = inputGarden.orchids.find((o) => o.id === parentBId);
  if (!parentA || !parentB) {
    return {
      garden: inputGarden,
      seedling: null,
      error: "Both parent orchids must be in your conservatory.",
    };
  }

  if (parentA.stage !== "bloom" || parentB.stage !== "bloom") {
    return {
      garden: inputGarden,
      seedling: null,
      error: "Both parent orchids must be in bloom to cross-pollinate.",
    };
  }

  const remA = getPollinationCooldownRemainingMs(parentA, now);
  const remB = getPollinationCooldownRemainingMs(parentB, now);
  if (remA > 0 || remB > 0) {
    const secs = Math.ceil(Math.max(remA, remB) / 1000);
    return {
      garden: inputGarden,
      seedling: null,
      error: `One of these orchids is still resting from pollination (${secs}s remaining).`,
    };
  }

  const chosenSpeciesId =
    parentA.speciesId === parentB.speciesId
      ? parentA.speciesId
      : Math.random() < 0.5
        ? parentA.speciesId
        : parentB.speciesId;

  const species = getSpecies(chosenSpeciesId);
  const discovered = new Set(inputGarden.discoveredVariants[species.id] ?? []);
  const undiscovered = species.colors.filter((c) => !discovered.has(c.id));

  let hiddenColorId: string;
  if (undiscovered.length > 0 && Math.random() < 0.75) {
    hiddenColorId = undiscovered[Math.floor(Math.random() * undiscovered.length)].id;
  } else {
    hiddenColorId = pickRandomColorId(species.id);
  }

  const existingSeedlings = inputGarden.orchids.filter((o) => o.isSeedling).length;
  const defaultNickname =
    existingSeedlings === 0
      ? `Mystery ${species.commonName}`
      : `Mystery Seedling #${existingSeedlings + 1}`;

  const seedling = createOrchidPlant(species.id, {
    nickname: nickname?.trim() || defaultNickname,
    now,
    hiddenColorId,
    isSeedling: true,
    parentNames: [parentA.nickname, parentB.nickname],
    parentSpeciesIds: [parentA.speciesId, parentB.speciesId],
  });

  const nextOrchids = inputGarden.orchids.map((o) =>
    o.id === parentA.id || o.id === parentB.id ? { ...o, lastPollinatedAt: now } : o,
  );

  const garden: GardenState = {
    ...inputGarden,
    orchids: [...nextOrchids, seedling],
    updatedAt: now,
  };

  return { garden: evaluateGardenAchievements(garden).garden, seedling };
}

export function retireOrchid(
  inputGarden: GardenState,
  plantId: string,
  now = Date.now(),
): GardenState {
  const remaining = inputGarden.orchids.filter((o) => o.id !== plantId);
  // Never leave the player with an empty dead-end garden
  const nextOrchids =
    remaining.length > 0
      ? remaining
      : [
          createOrchidPlant("phalaenopsis", {
            nickname: "Fresh Moth Orchid",
            now,
            starter: true,
          }),
        ];

  return {
    ...inputGarden,
    orchids: nextOrchids,
    updatedAt: now,
  };
}

export function sanitizeGardenState(raw: unknown, now = Date.now()): GardenState {
  if (!raw || typeof raw !== "object") {
    return createInitialGardenState(now);
  }
  const obj = raw as Partial<GardenState>;
  const rawSpotDecor =
    obj.spotDecor && typeof obj.spotDecor === "object"
      ? (obj.spotDecor as Record<string, unknown>)
      : {};
  const orchids = Array.isArray(obj.orchids)
    ? obj.orchids
        .filter((o): o is OrchidPlant => Boolean(o && typeof o === "object" && typeof o.id === "string"))
        .slice(0, MAX_ORCHID_CAPACITY_CEILING)
        .map((o) => {
          const species = getSpecies(o.speciesId);
          const validColorIds = new Set(species.colors.map((c) => c.id));
          const hiddenColorId =
            typeof o.hiddenColorId === "string" && validColorIds.has(o.hiddenColorId)
              ? o.hiddenColorId
              : pickRandomColorId(species.id);
          const revealedColorId =
            typeof o.revealedColorId === "string" && validColorIds.has(o.revealedColorId)
              ? o.revealedColorId
              : null;
          const legacySpot =
            typeof o.spotId === "string"
              ? GREENHOUSE_SPOTS.find((s) => s.id === o.spotId)
              : undefined;
          const resolvedLight: LightPosition = legacySpot
            ? legacySpot.lightPosition
            : o.lightPosition === "shade" ||
                o.lightPosition === "indirect" ||
                o.lightPosition === "bright"
              ? o.lightPosition
              : species.idealLight;
          const sessionPlantFields = sanitizeSessionPlantFields(o);
          const legacyDecorCandidate =
            !sessionPlantFields.decorId && legacySpot
              ? rawSpotDecor[legacySpot.id]
              : undefined;
          const migratedDecor =
            typeof legacyDecorCandidate === "string" &&
            getCosmeticById(legacyDecorCandidate)?.category === "decor"
              ? legacyDecorCandidate
              : undefined;

          return {
            id: o.id,
            speciesId: species.id,
            nickname: typeof o.nickname === "string" && o.nickname.trim() ? o.nickname.slice(0, 40) : species.commonName,
            createdAt: typeof o.createdAt === "number" ? o.createdAt : now,
            ageDays: typeof o.ageDays === "number" ? Math.max(0, o.ageDays) : 0,
            health: clamp(typeof o.health === "number" ? o.health : 80, 18, 100),
            moisture: clamp(typeof o.moisture === "number" ? o.moisture : 55, 0, 100),
            lightPosition: resolvedLight,
            humidity: clamp(typeof o.humidity === "number" ? o.humidity : 60, 0, 100),
            nutrients: clamp(typeof o.nutrients === "number" ? o.nutrients : 60, 0, 100),
            potFreshness: clamp(typeof o.potFreshness === "number" ? o.potFreshness : 95, 0, 100),
            stage:
              o.stage === "leaves" ||
              o.stage === "spike" ||
              o.stage === "bud" ||
              o.stage === "bloom" ||
              o.stage === "resting"
                ? o.stage
                : "leaves",
            stageProgress: clamp(typeof o.stageProgress === "number" ? o.stageProgress : 0, 0, 100),
            bloomDaysRemaining: Math.max(0, typeof o.bloomDaysRemaining === "number" ? o.bloomDaysRemaining : 0),
            hiddenColorId,
            revealedColorId,
            bloomCount: Math.max(0, typeof o.bloomCount === "number" ? Math.floor(o.bloomCount) : 0),
            cooldowns: o.cooldowns && typeof o.cooldowns === "object" ? o.cooldowns : {},
            lastSimulatedAt: typeof o.lastSimulatedAt === "number" ? o.lastSimulatedAt : now,
            lastCareNote: typeof o.lastCareNote === "string" ? o.lastCareNote.slice(0, 160) : undefined,
            ...(o.isSeedling ? { isSeedling: true } : {}),
            ...(Array.isArray(o.parentNames) &&
            o.parentNames.length === 2 &&
            typeof o.parentNames[0] === "string" &&
            typeof o.parentNames[1] === "string"
              ? {
                  parentNames: [
                    o.parentNames[0].slice(0, 40),
                    o.parentNames[1].slice(0, 40),
                  ] as [string, string],
                }
              : {}),
            ...(Array.isArray(o.parentSpeciesIds) &&
            o.parentSpeciesIds.length === 2 &&
            typeof o.parentSpeciesIds[0] === "string" &&
            typeof o.parentSpeciesIds[1] === "string"
              ? {
                  parentSpeciesIds: [
                    getSpecies(o.parentSpeciesIds[0]).id,
                    getSpecies(o.parentSpeciesIds[1]).id,
                  ] as [string, string],
                }
              : {}),
            ...(typeof o.lastPollinatedAt === "number"
              ? { lastPollinatedAt: o.lastPollinatedAt }
              : {}),
            ...sessionPlantFields,
            ...(migratedDecor ? { decorId: migratedDecor } : {}),
            ...(o.wasStruggling ? { wasStruggling: true } : {}),
          };
        })
    : [];

  const discoveredVariants: Record<string, string[]> = {};
  if (obj.discoveredVariants && typeof obj.discoveredVariants === "object") {
    for (const [spId, colors] of Object.entries(obj.discoveredVariants)) {
      if (Array.isArray(colors)) {
        const sp = getSpecies(spId);
        const valid = new Set(sp.colors.map((c) => c.id));
        const filtered = Array.from(new Set(colors.filter((c): c is string => typeof c === "string" && valid.has(c))));
        if (filtered.length > 0) {
          discoveredVariants[sp.id] = filtered;
        }
      }
    }
  }

  const sanitizedBase: GardenState = {
    version: 1,
    orchids: orchids.length > 0 ? orchids : createInitialGardenState(now).orchids,
    discoveredVariants,
    totalBlooms: Math.max(0, typeof obj.totalBlooms === "number" ? Math.floor(obj.totalBlooms) : 0),
    totalCareActions: Math.max(0, typeof obj.totalCareActions === "number" ? Math.floor(obj.totalCareActions) : 0),
    onboardingCompleted: Boolean(obj.onboardingCompleted),
    reducedMotion: Boolean(obj.reducedMotion),
    lastVisitAt: typeof obj.lastVisitAt === "number" ? obj.lastVisitAt : now,
    updatedAt: typeof obj.updatedAt === "number" ? obj.updatedAt : now,
  };

  return {
    ...sanitizedBase,
    ...sanitizeSessionGardenFields(obj, sanitizedBase),
    ...sanitizeAchievementFields(obj, sanitizedBase.orchids.length),
  };
}
