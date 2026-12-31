import { getSpecies, pickRandomColorId, type LightPosition } from "./orchid-catalog";
import type { GardenState, OrchidPlant } from "./orchid-sim";

export type TidyUpActionType = "wipe_leaves" | "trim_spent" | "turn_light";

export type GreenhouseSpotKind = "sill" | "shelf" | "lamp";

export type UnlockRule =
  | { type: "starter" }
  | { type: "blooms"; count: number }
  | { type: "tidy_ups"; count: number }
  | { type: "propagations"; count: number }
  | { type: "portraits"; count: number }
  | { type: "species_complete"; speciesId: string };

export interface GreenhouseSpot {
  id: string;
  name: string;
  kind: GreenhouseSpotKind;
  lightPosition: LightPosition;
  description: string;
  capacity: number;
  unlockRule: UnlockRule;
  unlockLabel: string;
}

export type CosmeticCategory = "pot" | "mount" | "decor";

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  unlockRule: UnlockRule;
  unlockLabel: string;
}

export interface PropagationCutting {
  id: string;
  parentPlantId: string;
  parentNickname: string;
  speciesId: string;
  startedAt: number;
  lastUpdatedAt: number;
  /** 0 to 100 over several real days */
  progress: number;
  needsCare: boolean;
  lastCaredAt?: number;
}

export interface BloomPortraitCard {
  id: string;
  plantId: string;
  plantNickname: string;
  speciesId: string;
  colorId: string;
  potId?: string;
  mountId?: string;
  createdAt: number;
  discoveredAt: number;
}

export interface SessionUnlockMetrics {
  totalBlooms: number;
  totalTidyUps: number;
  totalPropagationsCompleted: number;
  totalPortraitsCreated: number;
  discoveredVariants: Record<string, string[]>;
}

export const GREENHOUSE_SPOTS: GreenhouseSpot[] = [
  {
    id: "east-sill",
    name: "East Windowsill",
    kind: "sill",
    lightPosition: "indirect",
    description: "Gentle filtered daylight ideal for moth, pansy, and cane orchids.",
    capacity: 4,
    unlockRule: { type: "starter" },
    unlockLabel: "Included in your conservatory",
  },
  {
    id: "fern-shelf",
    name: "Shaded Fern Shelf",
    kind: "shelf",
    lightPosition: "shade",
    description: "Cool, dappled shelf tucked behind foliage for shade-loving slippers.",
    capacity: 3,
    unlockRule: { type: "starter" },
    unlockLabel: "Included in your conservatory",
  },
  {
    id: "sunlit-glass",
    name: "Sunlit Glass Shelf",
    kind: "shelf",
    lightPosition: "bright",
    description: "Open upper glass tier bathed in bright conservatory light.",
    capacity: 3,
    unlockRule: { type: "starter" },
    unlockLabel: "Included in your conservatory",
  },
  {
    id: "amber-lamp",
    name: "Amber Grow Lamp Corner",
    kind: "lamp",
    lightPosition: "bright",
    description: "Warm full-spectrum lamp corner for bright-light cattleyas and vandas.",
    capacity: 3,
    unlockRule: { type: "tidy_ups", count: 3 },
    unlockLabel: "Complete 3 after-care tidy-ups",
  },
  {
    id: "cedar-shelf",
    name: "Misty Cedar Shelf",
    kind: "shelf",
    lightPosition: "indirect",
    description: "Aromatic cedar bench holding steady indirect conservatory glow.",
    capacity: 3,
    unlockRule: { type: "portraits", count: 1 },
    unlockLabel: "Create your first bloom portrait card",
  },
  {
    id: "canopy-nook",
    name: "Dappled Canopy Lamp",
    kind: "lamp",
    lightPosition: "shade",
    description: "Soft diffuser lamp casting calm dappled shade for delicate blooms.",
    capacity: 3,
    unlockRule: { type: "propagations", count: 1 },
    unlockLabel: "Pot your first propagated orchid cutting",
  },
];

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Pots
  {
    id: "pot-terracotta",
    name: "Classic Terracotta",
    category: "pot",
    description: "Breathable unglazed clay pot with warm earthy tone.",
    primaryColor: "#D18D6B",
    secondaryColor: "#B86E4B",
    accentColor: "#F4C5AC",
    unlockRule: { type: "starter" },
    unlockLabel: "Included with your conservatory",
  },
  {
    id: "pot-celadon",
    name: "Celadon Jade",
    category: "pot",
    description: "Silky pale green ceramic glaze inspired by quiet tea ware.",
    primaryColor: "#A9C7B7",
    secondaryColor: "#7FA591",
    accentColor: "#DCEEE3",
    unlockRule: { type: "tidy_ups", count: 2 },
    unlockLabel: "Complete 2 after-care tidy-ups",
  },
  {
    id: "pot-stoneware",
    name: "Speckled Stoneware",
    category: "pot",
    description: "Hand-thrown oatmeal ceramic with soft mineral speckles.",
    primaryColor: "#DDD5C7",
    secondaryColor: "#BFB4A2",
    accentColor: "#F5F0E6",
    unlockRule: { type: "portraits", count: 1 },
    unlockLabel: "Create 1 bloom portrait card",
  },
  {
    id: "pot-cobalt",
    name: "Midnight Cobalt",
    category: "pot",
    description: "Deep kiln-fired indigo glaze with luminous rim highlights.",
    primaryColor: "#486387",
    secondaryColor: "#304766",
    accentColor: "#9AB4D6",
    unlockRule: { type: "species_complete", speciesId: "phalaenopsis" },
    unlockLabel: "Complete the Moth Orchid color set",
  },
  {
    id: "pot-blush",
    name: "Blush Porcelain",
    category: "pot",
    description: "Delicate rose-cream porcelain vessel with satin finish.",
    primaryColor: "#E4BFC9",
    secondaryColor: "#C596A4",
    accentColor: "#F8E5EA",
    unlockRule: { type: "species_complete", speciesId: "oncidium" },
    unlockLabel: "Complete the Dancing Lady color set",
  },
  {
    id: "pot-honey",
    name: "Honey Ochre",
    category: "pot",
    description: "Warm sunlit amber ceramic that glows on bright shelves.",
    primaryColor: "#DEB36B",
    secondaryColor: "#BA8C42",
    accentColor: "#F8E0B3",
    unlockRule: { type: "species_complete", speciesId: "dendrobium" },
    unlockLabel: "Complete the Cane Orchid color set",
  },
  {
    id: "pot-plum",
    name: "Plum Enamel",
    category: "pot",
    description: "Rich botanical plum ceramic glazed for showpiece blooms.",
    primaryColor: "#8A5677",
    secondaryColor: "#663956",
    accentColor: "#C99FB9",
    unlockRule: { type: "species_complete", speciesId: "cattleya" },
    unlockLabel: "Complete the Corsage Orchid color set",
  },

  // Mounts
  {
    id: "mount-none",
    name: "Open Saucer",
    category: "mount",
    description: "Clean ceramic saucer resting directly on the conservatory bench.",
    primaryColor: "#E6E2D8",
    secondaryColor: "#CFC9BC",
    accentColor: "#F8F6F1",
    unlockRule: { type: "starter" },
    unlockLabel: "Included with your conservatory",
  },
  {
    id: "mount-cedar",
    name: "Cedar Bark Plaque",
    category: "mount",
    description: "Natural weathered cedar backing that frames trailing roots.",
    primaryColor: "#A97D58",
    secondaryColor: "#7F593B",
    accentColor: "#CFA882",
    unlockRule: { type: "tidy_ups", count: 5 },
    unlockLabel: "Complete 5 after-care tidy-ups",
  },
  {
    id: "mount-brass",
    name: "Brass Pedestal",
    category: "mount",
    description: "Slender brushed-brass plant stand lifting your orchid into the light.",
    primaryColor: "#C9A55A",
    secondaryColor: "#9B7B38",
    accentColor: "#E8D19A",
    unlockRule: { type: "propagations", count: 1 },
    unlockLabel: "Pot 1 propagated orchid cutting",
  },
  {
    id: "mount-basket",
    name: "Woven Cedar Basket",
    category: "mount",
    description: "Airy slatted orchid basket cherished for epiphytic display.",
    primaryColor: "#B68C63",
    secondaryColor: "#8C6540",
    accentColor: "#DCBC96",
    unlockRule: { type: "species_complete", speciesId: "paphiopedilum" },
    unlockLabel: "Complete the Lady's Slipper color set",
  },
  {
    id: "mount-slate",
    name: "Carved River Slate",
    category: "mount",
    description: "Cool matte slate plinth that highlights vivid petals.",
    primaryColor: "#636E74",
    secondaryColor: "#465056",
    accentColor: "#9AA5AB",
    unlockRule: { type: "species_complete", speciesId: "vanda" },
    unlockLabel: "Complete the Sky Orchid color set",
  },

  // Garden Decor
  {
    id: "decor-none",
    name: "Clear Sill",
    category: "decor",
    description: "Uncluttered sunlit bench keeping focus on the orchid.",
    primaryColor: "#E6E2D8",
    secondaryColor: "#D6D1C5",
    accentColor: "#FAF8F3",
    unlockRule: { type: "starter" },
    unlockLabel: "Included with your conservatory",
  },
  {
    id: "decor-stones",
    name: "River Pebbles",
    category: "decor",
    description: "Smooth wet-look river stones arranged beside the pot.",
    primaryColor: "#8B9591",
    secondaryColor: "#67726E",
    accentColor: "#BCC4C0",
    unlockRule: { type: "tidy_ups", count: 1 },
    unlockLabel: "Complete your first after-care tidy-up",
  },
  {
    id: "decor-mister",
    name: "Brass Mister",
    category: "decor",
    description: "Vintage hand-pumped brass mister resting on the conservatory ledge.",
    primaryColor: "#CFA95D",
    secondaryColor: "#A07D39",
    accentColor: "#EED7A2",
    unlockRule: { type: "portraits", count: 2 },
    unlockLabel: "Create 2 bloom portrait cards",
  },
  {
    id: "decor-lantern",
    name: "Glass Tea Lantern",
    category: "decor",
    description: "Warm amber glass lantern glowing gently beside your orchids.",
    primaryColor: "#E6B667",
    secondaryColor: "#B38036",
    accentColor: "#FFF0C7",
    unlockRule: { type: "species_complete", speciesId: "cymbidium" },
    unlockLabel: "Complete the Boat Orchid color set",
  },
  {
    id: "decor-cloche",
    name: "Botanical Bell Cloche",
    category: "decor",
    description: "Delicate glass dome silhouette framing the conservatory corner.",
    primaryColor: "#CBE0DA",
    secondaryColor: "#9AB8B0",
    accentColor: "#EEF8F5",
    unlockRule: { type: "species_complete", speciesId: "miltonia" },
    unlockLabel: "Complete the Pansy Orchid color set",
  },
];

export function getCosmeticById(id: string | undefined): CosmeticItem | null {
  if (!id) return null;
  return COSMETIC_CATALOG.find((item) => item.id === id) ?? null;
}

export function getGreenhouseSpotById(id: string | undefined): GreenhouseSpot {
  return GREENHOUSE_SPOTS.find((s) => s.id === id) ?? GREENHOUSE_SPOTS[0];
}

export function isUnlockRuleMet(rule: UnlockRule, metrics: SessionUnlockMetrics): boolean {
  switch (rule.type) {
    case "starter":
      return true;
    case "blooms":
      return metrics.totalBlooms >= rule.count;
    case "tidy_ups":
      return metrics.totalTidyUps >= rule.count;
    case "propagations":
      return metrics.totalPropagationsCompleted >= rule.count;
    case "portraits":
      return metrics.totalPortraitsCreated >= rule.count;
    case "species_complete": {
      const sp = getSpecies(rule.speciesId);
      const seen = new Set(metrics.discoveredVariants[sp.id] ?? []);
      return seen.size >= sp.colors.length;
    }
  }
}

export function getUnlockedCosmeticIds(metrics: SessionUnlockMetrics): string[] {
  return COSMETIC_CATALOG.filter((item) => isUnlockRuleMet(item.unlockRule, metrics)).map(
    (item) => item.id,
  );
}

export function getUnlockedSpotIds(metrics: SessionUnlockMetrics): string[] {
  return GREENHOUSE_SPOTS.filter((spot) => isUnlockRuleMet(spot.unlockRule, metrics)).map(
    (spot) => spot.id,
  );
}

export function getPropagationStageLabel(progress: number): {
  label: string;
  description: string;
  ready: boolean;
} {
  if (progress >= 100) {
    return {
      label: "Ready to Pot",
      description: "Strong young roots have formed — pot this cutting into your conservatory.",
      ready: true,
    };
  }
  if (progress >= 60) {
    return {
      label: "Unfurling Shoots",
      description: "Tiny new shoots are stretching out in the propagation tray.",
      ready: false,
    };
  }
  if (progress >= 25) {
    return {
      label: "Forming Roots",
      description: "Silvery root tips are emerging gently along the stem.",
      ready: false,
    };
  }
  return {
    label: "Settling Cutting",
    description: "Resting in warm, humid moss as the cutting begins to root.",
    ready: false,
  };
}

export const TIDY_UP_LABELS: Record<
  TidyUpActionType,
  { label: string; doneMessage: string }
> = {
  wipe_leaves: {
    label: "Wipe Leaves",
    doneMessage: "Leaves gently wiped — foliage gleams softly in the light.",
  },
  trim_spent: {
    label: "Trim Spent",
    doneMessage: "Tidied stray dry bits — the silhouette looks crisp and calm.",
  },
  turn_light: {
    label: "Turn Pot",
    doneMessage: "Turned the pot a quarter-turn for even, balanced light.",
  },
};

function makeSessionId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getMetricsFromGarden(garden: GardenState): SessionUnlockMetrics {
  return {
    totalBlooms: garden.totalBlooms ?? 0,
    totalTidyUps: garden.totalTidyUps ?? 0,
    totalPropagationsCompleted: garden.totalPropagationsCompleted ?? 0,
    totalPortraitsCreated: (garden.portraits ?? []).length,
    discoveredVariants: garden.discoveredVariants ?? {},
  };
}

export function syncSessionUnlocks(garden: GardenState): {
  garden: GardenState;
  newlyUnlockedCosmetics: CosmeticItem[];
  newlyUnlockedSpots: GreenhouseSpot[];
} {
  const metrics = getMetricsFromGarden(garden);
  const prevCosmetics = new Set(garden.unlockedCosmeticIds ?? []);
  const prevSpots = new Set(garden.unlockedSpotIds ?? []);
  const nextCosmeticIds = Array.from(
    new Set([...prevCosmetics, ...getUnlockedCosmeticIds(metrics)]),
  );
  const nextSpotIds = Array.from(new Set([...prevSpots, ...getUnlockedSpotIds(metrics)]));

  const newlyUnlockedCosmetics = nextCosmeticIds
    .filter((id) => !prevCosmetics.has(id))
    .map((id) => getCosmeticById(id))
    .filter((item): item is CosmeticItem => Boolean(item));

  const newlyUnlockedSpots = nextSpotIds
    .filter((id) => !prevSpots.has(id))
    .map((id) => GREENHOUSE_SPOTS.find((s) => s.id === id))
    .filter((spot): spot is GreenhouseSpot => Boolean(spot));

  return {
    garden: {
      ...garden,
      unlockedCosmeticIds: nextCosmeticIds,
      unlockedSpotIds: nextSpotIds,
    },
    newlyUnlockedCosmetics,
    newlyUnlockedSpots,
  };
}

/**
 * Advances active propagations gently over several real days (~3 days to full maturity).
 * Cuttings never die or lose progress while away.
 */
export function advancePropagations(
  cuttings: PropagationCutting[],
  now: number,
  shouldSummarize: boolean,
): { propagations: PropagationCutting[]; notes: string[] } {
  const notes: string[] = [];
  const next = cuttings.map((cutting) => {
    const elapsedMs = Math.max(0, now - (cutting.lastUpdatedAt || cutting.startedAt || now));
    if (elapsedMs < 60_000) return cutting;

    const elapsedHours = Math.min(elapsedMs / 3_600_000, 96);
    const prevStage = getPropagationStageLabel(cutting.progress).label;
    // Gentle passive rooting over ~72 hours (3 real days)
    const nextProgress = Math.min(100, Math.round((cutting.progress + elapsedHours * 1.45) * 10) / 10);
    const nextStage = getPropagationStageLabel(nextProgress).label;

    const hoursSinceCare = (now - (cutting.lastCaredAt ?? cutting.startedAt)) / 3_600_000;
    const needsCare = nextProgress < 100 && hoursSinceCare >= 8;

    if (shouldSummarize) {
      const sp = getSpecies(cutting.speciesId);
      if (nextProgress >= 100 && cutting.progress < 100) {
        notes.push(`${sp.commonName} cutting is rooted and ready to pot!`);
      } else if (nextStage !== prevStage) {
        notes.push(`${sp.commonName} cutting progressed to ${nextStage} (${Math.round(nextProgress)}%).`);
      } else if (needsCare) {
        notes.push(`${sp.commonName} cutting (${Math.round(nextProgress)}%) would enjoy a gentle mist.`);
      }
    }

    return {
      ...cutting,
      progress: nextProgress,
      needsCare,
      lastUpdatedAt: now,
    };
  });

  return { propagations: next, notes };
}

export function sanitizeSessionPlantFields(
  raw: Partial<OrchidPlant>,
): Partial<OrchidPlant> {
  const validTidy = new Set<TidyUpActionType>(["wipe_leaves", "trim_spent", "turn_light"]);
  const tidyAvailable = Array.isArray(raw.tidyAvailable)
    ? raw.tidyAvailable.filter((a): a is TidyUpActionType => validTidy.has(a))
    : undefined;

  const pot = getCosmeticById(raw.potId);
  const mount = getCosmeticById(raw.mountId);
  const decor = getCosmeticById(raw.decorId);
  const spot = GREENHOUSE_SPOTS.find((s) => s.id === raw.spotId);

  return {
    ...(tidyAvailable && tidyAvailable.length > 0 ? { tidyAvailable } : {}),
    ...(raw.facing === -1 || raw.facing === 1 ? { facing: raw.facing } : {}),
    ...(pot && pot.category === "pot" ? { potId: pot.id } : {}),
    ...(mount && mount.category === "mount" ? { mountId: mount.id } : {}),
    ...(decor && decor.category === "decor" ? { decorId: decor.id } : {}),
    ...(spot ? { spotId: spot.id } : {}),
    ...(typeof raw.bloomStartedAt === "number" ? { bloomStartedAt: raw.bloomStartedAt } : {}),
  };
}

export function sanitizeSessionGardenFields(
  raw: Partial<GardenState>,
  base: GardenState,
): Partial<GardenState> {
  const propagations: PropagationCutting[] = Array.isArray(raw.propagations)
    ? raw.propagations
        .filter((p): p is PropagationCutting => Boolean(p && typeof p.id === "string"))
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          parentPlantId: typeof p.parentPlantId === "string" ? p.parentPlantId : "",
          parentNickname:
            typeof p.parentNickname === "string" ? p.parentNickname.slice(0, 40) : "Parent Orchid",
          speciesId: getSpecies(p.speciesId).id,
          startedAt: typeof p.startedAt === "number" ? p.startedAt : base.updatedAt,
          lastUpdatedAt: typeof p.lastUpdatedAt === "number" ? p.lastUpdatedAt : base.updatedAt,
          progress: Math.max(0, Math.min(100, typeof p.progress === "number" ? p.progress : 0)),
          needsCare: Boolean(p.needsCare),
          ...(typeof p.lastCaredAt === "number" ? { lastCaredAt: p.lastCaredAt } : {}),
        }))
    : [];

  const portraits: BloomPortraitCard[] = Array.isArray(raw.portraits)
    ? raw.portraits
        .filter((c): c is BloomPortraitCard => Boolean(c && typeof c.id === "string"))
        .slice(0, 60)
        .map((c) => {
          const sp = getSpecies(c.speciesId);
          const validColor = sp.colors.some((col) => col.id === c.colorId)
            ? c.colorId
            : sp.colors[0].id;
          return {
            id: c.id,
            plantId: typeof c.plantId === "string" ? c.plantId : "",
            plantNickname:
              typeof c.plantNickname === "string" ? c.plantNickname.slice(0, 40) : sp.commonName,
            speciesId: sp.id,
            colorId: validColor,
            ...(getCosmeticById(c.potId)?.category === "pot" ? { potId: c.potId } : {}),
            ...(getCosmeticById(c.mountId)?.category === "mount" ? { mountId: c.mountId } : {}),
            createdAt: typeof c.createdAt === "number" ? c.createdAt : base.updatedAt,
            discoveredAt: typeof c.discoveredAt === "number" ? c.discoveredAt : base.updatedAt,
          };
        })
    : [];

  const spotDecor: Record<string, string> = {};
  if (raw.spotDecor && typeof raw.spotDecor === "object") {
    for (const [spotId, decorId] of Object.entries(raw.spotDecor)) {
      if (
        GREENHOUSE_SPOTS.some((s) => s.id === spotId) &&
        getCosmeticById(decorId)?.category === "decor"
      ) {
        spotDecor[spotId] = decorId;
      }
    }
  }

  const totalTidyUps = Math.max(
    0,
    typeof raw.totalTidyUps === "number" ? Math.floor(raw.totalTidyUps) : 0,
  );
  const totalPropagationsCompleted = Math.max(
    0,
    typeof raw.totalPropagationsCompleted === "number"
      ? Math.floor(raw.totalPropagationsCompleted)
      : 0,
  );

  const merged: GardenState = {
    ...base,
    propagations,
    portraits,
    totalTidyUps,
    totalPropagationsCompleted,
    totalPortraitsCreated: portraits.length,
    spotDecor,
    unlockedCosmeticIds: Array.isArray(raw.unlockedCosmeticIds)
      ? raw.unlockedCosmeticIds.filter((id): id is string => Boolean(getCosmeticById(id)))
      : [],
    unlockedSpotIds: Array.isArray(raw.unlockedSpotIds)
      ? raw.unlockedSpotIds.filter((id): id is string =>
          GREENHOUSE_SPOTS.some((s) => s.id === id),
        )
      : [],
  };

  const synced = syncSessionUnlocks(merged);
  return {
    propagations: synced.garden.propagations,
    portraits: synced.garden.portraits,
    totalTidyUps: synced.garden.totalTidyUps,
    totalPropagationsCompleted: synced.garden.totalPropagationsCompleted,
    totalPortraitsCreated: synced.garden.totalPortraitsCreated,
    spotDecor: synced.garden.spotDecor,
    unlockedCosmeticIds: synced.garden.unlockedCosmeticIds,
    unlockedSpotIds: synced.garden.unlockedSpotIds,
  };
}

/**
 * Optional after-care tidy-up action. Never harms a plant or gates progression.
 */
export function performTidyUp(
  inputGarden: GardenState,
  plantId: string,
  action: TidyUpActionType,
  now = Date.now(),
): {
  garden: GardenState;
  feedback: string;
  newlyUnlockedCosmetics: CosmeticItem[];
  newlyUnlockedSpots: GreenhouseSpot[];
} {
  const idx = inputGarden.orchids.findIndex((o) => o.id === plantId);
  if (idx === -1) {
    return {
      garden: inputGarden,
      feedback: "Orchid not found.",
      newlyUnlockedCosmetics: [],
      newlyUnlockedSpots: [],
    };
  }

  const plant = { ...inputGarden.orchids[idx] };
  const remaining = (plant.tidyAvailable ?? []).filter((a) => a !== action);
  plant.tidyAvailable = remaining;
  if (action === "turn_light") {
    plant.facing = plant.facing === -1 ? 1 : -1;
  }

  const nextOrchids = [...inputGarden.orchids];
  nextOrchids[idx] = plant;

  const nextGarden: GardenState = {
    ...inputGarden,
    orchids: nextOrchids,
    totalTidyUps: (inputGarden.totalTidyUps ?? 0) + 1,
    updatedAt: now,
  };

  const { garden, newlyUnlockedCosmetics, newlyUnlockedSpots } = syncSessionUnlocks(nextGarden);
  return {
    garden,
    feedback: TIDY_UP_LABELS[action].doneMessage,
    newlyUnlockedCosmetics,
    newlyUnlockedSpots,
  };
}

export function canPropagateOrchid(
  plant: OrchidPlant,
  garden: GardenState,
): { ok: boolean; reason?: string } {
  if (plant.health < 65) {
    return {
      ok: false,
      reason: "Help this orchid reach 65% health before taking a gentle cutting.",
    };
  }
  const isMature = plant.stage !== "leaves" || plant.bloomCount >= 1 || plant.ageDays >= 2;
  if (!isMature) {
    return {
      ok: false,
      reason: "Let this young orchid mature past its early leaf stage first.",
    };
  }
  if ((garden.propagations ?? []).some((c) => c.parentPlantId === plant.id)) {
    return {
      ok: false,
      reason: "A cutting from this orchid is already developing in your Greenhouse.",
    };
  }
  if ((garden.propagations ?? []).length >= 4) {
    return {
      ok: false,
      reason: "Your propagation tray is comfortably full (4 cuttings at once).",
    };
  }
  return { ok: true };
}

/**
 * Takes a gentle cutting from a mature, healthy orchid without changing the parent's
 * health, stage, or bloom record.
 */
export function startPropagation(
  inputGarden: GardenState,
  parentPlantId: string,
  now = Date.now(),
): { garden: GardenState; cutting: PropagationCutting | null; error?: string } {
  const parent = inputGarden.orchids.find((o) => o.id === parentPlantId);
  if (!parent) {
    return { garden: inputGarden, cutting: null, error: "Parent orchid not found." };
  }
  const eligibility = canPropagateOrchid(parent, inputGarden);
  if (!eligibility.ok) {
    return { garden: inputGarden, cutting: null, error: eligibility.reason };
  }

  const cutting: PropagationCutting = {
    id: makeSessionId("cut"),
    parentPlantId: parent.id,
    parentNickname: parent.nickname,
    speciesId: parent.speciesId,
    startedAt: now,
    lastUpdatedAt: now,
    progress: 10,
    needsCare: false,
    lastCaredAt: now,
  };

  return {
    garden: {
      ...inputGarden,
      propagations: [...(inputGarden.propagations ?? []), cutting],
      updatedAt: now,
    },
    cutting,
  };
}

export function careForPropagation(
  inputGarden: GardenState,
  cuttingId: string,
  now = Date.now(),
): { garden: GardenState; feedback: string } {
  const list = inputGarden.propagations ?? [];
  const idx = list.findIndex((c) => c.id === cuttingId);
  if (idx === -1) {
    return { garden: inputGarden, feedback: "Cutting not found." };
  }

  const cutting = list[idx];
  const nextProgress = Math.min(100, Math.round((cutting.progress + 18) * 10) / 10);
  const nextList = [...list];
  nextList[idx] = {
    ...cutting,
    progress: nextProgress,
    needsCare: false,
    lastCaredAt: now,
    lastUpdatedAt: now,
  };

  const stageInfo = getPropagationStageLabel(nextProgress);
  return {
    garden: {
      ...inputGarden,
      propagations: nextList,
      updatedAt: now,
    },
    feedback: stageInfo.ready
      ? "Fresh silvery roots are ready — you can pot this cutting whenever you like!"
      : `Misted the cutting in warm moss (${Math.round(nextProgress)}% · ${stageInfo.label}).`,
  };
}

export function cancelPropagation(
  inputGarden: GardenState,
  cuttingId: string,
  now = Date.now(),
): GardenState {
  return {
    ...inputGarden,
    propagations: (inputGarden.propagations ?? []).filter((c) => c.id !== cuttingId),
    updatedAt: now,
  };
}

/**
 * Pots a finished propagation cutting as a new orchid of the same species.
 * Starts older and further along (skipping the earliest leaf stage) with a fresh random bloom color.
 */
export function potPropagation(
  inputGarden: GardenState,
  cuttingId: string,
  maxGardenOrchids: number,
  nickname?: string,
  now = Date.now(),
): {
  garden: GardenState;
  plant: OrchidPlant | null;
  newlyUnlockedCosmetics: CosmeticItem[];
  newlyUnlockedSpots: GreenhouseSpot[];
  error?: string;
} {
  if (inputGarden.orchids.length >= maxGardenOrchids) {
    return {
      garden: inputGarden,
      plant: null,
      newlyUnlockedCosmetics: [],
      newlyUnlockedSpots: [],
      error: `Your conservatory has ${maxGardenOrchids} orchids. Retire one first if you want to pot this cutting.`,
    };
  }

  const list = inputGarden.propagations ?? [];
  const cutting = list.find((c) => c.id === cuttingId);
  if (!cutting) {
    return {
      garden: inputGarden,
      plant: null,
      newlyUnlockedCosmetics: [],
      newlyUnlockedSpots: [],
      error: "Cutting not found.",
    };
  }
  if (cutting.progress < 100) {
    return {
      garden: inputGarden,
      plant: null,
      newlyUnlockedCosmetics: [],
      newlyUnlockedSpots: [],
      error: "This cutting is still developing roots before potting.",
    };
  }

  const species = getSpecies(cutting.speciesId);
  const defaultName = `${species.commonName} Cutting`;
  const plant: OrchidPlant = {
    id: makeSessionId("orch"),
    speciesId: species.id,
    nickname: nickname?.trim() || defaultName,
    createdAt: now - 5 * 24 * 60 * 60 * 1000,
    ageDays: 5,
    health: 90,
    moisture: 60,
    lightPosition: species.idealLight,
    humidity: 64,
    nutrients: 66,
    potFreshness: 98,
    stage: "spike",
    stageProgress: 22,
    bloomDaysRemaining: 0,
    hiddenColorId: pickRandomColorId(species.id),
    revealedColorId: null,
    bloomCount: 0,
    cooldowns: {},
    lastSimulatedAt: now,
    lastCareNote: `Potted from ${cutting.parentNickname} — already sending up a young flower spike!`,
  };

  const nextGarden: GardenState = {
    ...inputGarden,
    orchids: [...inputGarden.orchids, plant],
    propagations: list.filter((c) => c.id !== cuttingId),
    totalPropagationsCompleted: (inputGarden.totalPropagationsCompleted ?? 0) + 1,
    updatedAt: now,
  };

  const { garden, newlyUnlockedCosmetics, newlyUnlockedSpots } = syncSessionUnlocks(nextGarden);
  return {
    garden,
    plant,
    newlyUnlockedCosmetics,
    newlyUnlockedSpots,
  };
}

/**
 * Places an orchid on an unlocked greenhouse shelf or lamp corner.
 * Updates its light exposure cleanly and never causes damage or loss of progress.
 */
export function placeOrchidOnSpot(
  inputGarden: GardenState,
  plantId: string,
  spotId: string,
  now = Date.now(),
): { garden: GardenState; error?: string } {
  const spot = GREENHOUSE_SPOTS.find((s) => s.id === spotId);
  if (!spot) {
    return { garden: inputGarden, error: "Greenhouse spot not found." };
  }
  const unlocked = new Set(inputGarden.unlockedSpotIds ?? getUnlockedSpotIds(getMetricsFromGarden(inputGarden)));
  if (!unlocked.has(spot.id)) {
    return { garden: inputGarden, error: spot.unlockLabel };
  }
  const idx = inputGarden.orchids.findIndex((o) => o.id === plantId);
  if (idx === -1) {
    return { garden: inputGarden, error: "Orchid not found." };
  }

  const nextOrchids = [...inputGarden.orchids];
  nextOrchids[idx] = {
    ...nextOrchids[idx],
    spotId: spot.id,
    lightPosition: spot.lightPosition,
  };

  return {
    garden: {
      ...inputGarden,
      orchids: nextOrchids,
      updatedAt: now,
    },
  };
}

/**
 * Creates a botanical bloom portrait card from a currently blooming orchid.
 */
export function createBloomPortrait(
  inputGarden: GardenState,
  plantId: string,
  now = Date.now(),
): {
  garden: GardenState;
  portrait: BloomPortraitCard | null;
  newlyUnlockedCosmetics: CosmeticItem[];
  newlyUnlockedSpots: GreenhouseSpot[];
  error?: string;
} {
  const plant = inputGarden.orchids.find((o) => o.id === plantId);
  if (!plant || plant.stage !== "bloom" || !plant.revealedColorId) {
    return {
      garden: inputGarden,
      portrait: null,
      newlyUnlockedCosmetics: [],
      newlyUnlockedSpots: [],
      error: "Portrait cards can be captured whenever an orchid is in bloom.",
    };
  }

  const portrait: BloomPortraitCard = {
    id: makeSessionId("port"),
    plantId: plant.id,
    plantNickname: plant.nickname,
    speciesId: plant.speciesId,
    colorId: plant.revealedColorId,
    potId: plant.potId,
    mountId: plant.mountId,
    createdAt: now,
    discoveredAt: plant.bloomStartedAt ?? now,
  };

  const nextPortraits = [portrait, ...(inputGarden.portraits ?? [])].slice(0, 60);
  const nextGarden: GardenState = {
    ...inputGarden,
    portraits: nextPortraits,
    totalPortraitsCreated: nextPortraits.length,
    updatedAt: now,
  };

  const { garden, newlyUnlockedCosmetics, newlyUnlockedSpots } = syncSessionUnlocks(nextGarden);
  return {
    garden,
    portrait,
    newlyUnlockedCosmetics,
    newlyUnlockedSpots,
  };
}

/**
 * Applies an unlocked purely-visual pot, mount, or decor cosmetic to a plant at no cost.
 */
export function equipPlantCosmetic(
  inputGarden: GardenState,
  plantId: string,
  cosmeticId: string,
  now = Date.now(),
): { garden: GardenState; error?: string } {
  const item = getCosmeticById(cosmeticId);
  if (!item) {
    return { garden: inputGarden, error: "Cosmetic not found." };
  }
  const unlocked = new Set(
    inputGarden.unlockedCosmeticIds ?? getUnlockedCosmeticIds(getMetricsFromGarden(inputGarden)),
  );
  if (!unlocked.has(item.id)) {
    return { garden: inputGarden, error: item.unlockLabel };
  }
  const idx = inputGarden.orchids.findIndex((o) => o.id === plantId);
  if (idx === -1) {
    return { garden: inputGarden, error: "Orchid not found." };
  }

  const nextOrchids = [...inputGarden.orchids];
  const target = { ...nextOrchids[idx] };
  if (item.category === "pot") target.potId = item.id;
  if (item.category === "mount") target.mountId = item.id;
  if (item.category === "decor") target.decorId = item.id;
  nextOrchids[idx] = target;

  return {
    garden: {
      ...inputGarden,
      orchids: nextOrchids,
      updatedAt: now,
    },
  };
}

export function equipSpotDecor(
  inputGarden: GardenState,
  spotId: string,
  cosmeticId: string,
  now = Date.now(),
): { garden: GardenState; error?: string } {
  const item = getCosmeticById(cosmeticId);
  if (!item || item.category !== "decor") {
    return { garden: inputGarden, error: "Decor item not found." };
  }
  const unlocked = new Set(
    inputGarden.unlockedCosmeticIds ?? getUnlockedCosmeticIds(getMetricsFromGarden(inputGarden)),
  );
  if (!unlocked.has(item.id)) {
    return { garden: inputGarden, error: item.unlockLabel };
  }

  return {
    garden: {
      ...inputGarden,
      spotDecor: {
        ...(inputGarden.spotDecor ?? {}),
        [spotId]: item.id,
      },
      updatedAt: now,
    },
  };
}
