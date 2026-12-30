export type LightPosition = "shade" | "indirect" | "bright";

export type OrchidLifecycleStage = "leaves" | "spike" | "bud" | "bloom" | "resting";

export type OrchidSilhouette =
  | "phalaenopsis"
  | "dendrobium"
  | "oncidium"
  | "cattleya"
  | "paphiopedilum"
  | "vanda"
  | "miltonia"
  | "cymbidium";

export interface BloomColorVariant {
  id: string;
  name: string;
  /** Primary petal hex */
  petal: string;
  /** Secondary petal accent / gradient hex */
  accent: string;
  /** Labellum (lip) hex */
  lip: string;
  /** Optional spots/stripes pattern style */
  pattern?: "solid" | "speckled" | "striped" | "blushed" | "veined";
}

export interface OrchidSpecies {
  id: string;
  name: string;
  commonName: string;
  silhouette: OrchidSilhouette;
  description: string;
  careSummary: string;
  difficulty: "Gentle" | "Moderate" | "Attentive";
  unlockBloomsRequired: number;
  idealLight: LightPosition;
  idealMoisture: [number, number];
  idealHumidity: [number, number];
  idealNutrients: [number, number];
  /** Relative growth speed multiplier (1.0 = baseline) */
  growthRate: number;
  /** Base bloom duration in days */
  bloomDurationDays: number;
  colors: BloomColorVariant[];
}

export const ORCHID_SPECIES: OrchidSpecies[] = [
  {
    id: "phalaenopsis",
    name: "Phalaenopsis",
    commonName: "Moth Orchid",
    silhouette: "phalaenopsis",
    description:
      "Graceful arching spikes of broad, wing-like blossoms. Forgiving and steady — the classic conservatory companion.",
    careSummary: "Indirect light, moderate moisture, and gentle humidity.",
    difficulty: "Gentle",
    unlockBloomsRequired: 0,
    idealLight: "indirect",
    idealMoisture: [42, 72],
    idealHumidity: [45, 78],
    idealNutrients: [40, 80],
    growthRate: 1.1,
    bloomDurationDays: 10,
    colors: [
      { id: "ivory-snow", name: "Ivory Snow", petal: "#FAF7F0", accent: "#EDE5D5", lip: "#E0B646", pattern: "solid" },
      { id: "blush-rose", name: "Blush Rose", petal: "#F4C2D0", accent: "#E395AD", lip: "#B8426D", pattern: "blushed" },
      { id: "royal-magenta", name: "Royal Magenta", petal: "#A93878", accent: "#7E1F59", lip: "#F2C14E", pattern: "veined" },
      { id: "golden-honey", name: "Golden Honey", petal: "#F2C96B", accent: "#DC9E32", lip: "#A84A28", pattern: "blushed" },
      { id: "harlequin-speckle", name: "Harlequin Speckle", petal: "#F8EFE6", accent: "#8C2C63", lip: "#6B1A49", pattern: "speckled" },
    ],
  },
  {
    id: "dendrobium",
    name: "Dendrobium",
    commonName: "Cane Orchid",
    silhouette: "dendrobium",
    description:
      "Upright bamboo-like canes crowned with clustered star-shaped blooms that adore a sunnier windowsill.",
    careSummary: "Bright light, airy roots, and a slight dry-out between drinks.",
    difficulty: "Gentle",
    unlockBloomsRequired: 1,
    idealLight: "bright",
    idealMoisture: [35, 65],
    idealHumidity: [40, 72],
    idealNutrients: [45, 82],
    growthRate: 1.05,
    bloomDurationDays: 9,
    colors: [
      { id: "lavender-mist", name: "Lavender Mist", petal: "#C9B1E8", accent: "#9B7BC9", lip: "#6A3E99", pattern: "blushed" },
      { id: "snow-white", name: "Snow White", petal: "#FBFBF9", accent: "#E6EFE7", lip: "#7FB069", pattern: "solid" },
      { id: "sunset-coral", name: "Sunset Coral", petal: "#F28D77", accent: "#D9624B", lip: "#F5CA5C", pattern: "blushed" },
      { id: "chartreuse-lime", name: "Chartreuse Lime", petal: "#CFE37A", accent: "#A3C24A", lip: "#5D7F2B", pattern: "veined" },
    ],
  },
  {
    id: "oncidium",
    name: "Oncidium",
    commonName: "Dancing Lady",
    silhouette: "oncidium",
    description:
      "Airy, branching sprays of ruffled blossoms that shimmer like tiny dancers with every breeze.",
    careSummary: "Bright indirect light, steady moisture, and light misting.",
    difficulty: "Gentle",
    unlockBloomsRequired: 2,
    idealLight: "indirect",
    idealMoisture: [45, 74],
    idealHumidity: [48, 80],
    idealNutrients: [42, 80],
    growthRate: 1.0,
    bloomDurationDays: 8,
    colors: [
      { id: "buttercup-gold", name: "Buttercup Gold", petal: "#F5CF4B", accent: "#D9A11E", lip: "#8F4D1B", pattern: "speckled" },
      { id: "tiger-bronze", name: "Tiger Bronze", petal: "#C97A40", accent: "#7E3F1C", lip: "#F0C44C", pattern: "striped" },
      { id: "crimson-velvet", name: "Crimson Velvet", petal: "#A32A3F", accent: "#6E1627", lip: "#F4D0D7", pattern: "blushed" },
      { id: "cream-sherbet", name: "Cream Sherbet", petal: "#FBF0D9", accent: "#E8B78C", lip: "#D97548", pattern: "blushed" },
    ],
  },
  {
    id: "cattleya",
    name: "Cattleya",
    commonName: "Corsage Orchid",
    silhouette: "cattleya",
    description:
      "Sculptural, fragrant blooms with a dramatic ruffled lip. Rewards bright light and rhythmic watering.",
    careSummary: "Bright light, let bark approach dryness, and feed regularly.",
    difficulty: "Moderate",
    unlockBloomsRequired: 3,
    idealLight: "bright",
    idealMoisture: [32, 62],
    idealHumidity: [45, 75],
    idealNutrients: [50, 85],
    growthRate: 0.95,
    bloomDurationDays: 9,
    colors: [
      { id: "imperial-purple", name: "Imperial Purple", petal: "#9E53A8", accent: "#732C80", lip: "#E9B949", pattern: "veined" },
      { id: "apricot-silk", name: "Apricot Silk", petal: "#F6AE7B", accent: "#DF7A44", lip: "#9C2F3E", pattern: "blushed" },
      { id: "pure-alabaster", name: "Pure Alabaster", petal: "#FCFBF7", accent: "#ECE7DC", lip: "#E8BE4A", pattern: "solid" },
      { id: "ruby-flare", name: "Ruby Flare", petal: "#C43554", accent: "#8C1A35", lip: "#F7CF52", pattern: "veined" },
      { id: "lemon-frost", name: "Lemon Frost", petal: "#F6E57A", accent: "#DEC13C", lip: "#C45D3A", pattern: "blushed" },
    ],
  },
  {
    id: "paphiopedilum",
    name: "Paphiopedilum",
    commonName: "Lady's Slipper",
    silhouette: "paphiopedilum",
    description:
      "Mottled foliage and an unmistakable slipper-shaped pouch bloom that thrives in quiet, dappled shade.",
    careSummary: "Gentle shade, evenly moist roots, and calm humidity.",
    difficulty: "Moderate",
    unlockBloomsRequired: 5,
    idealLight: "shade",
    idealMoisture: [52, 80],
    idealHumidity: [52, 82],
    idealNutrients: [35, 72],
    growthRate: 0.9,
    bloomDurationDays: 12,
    colors: [
      { id: "moss-emerald", name: "Moss Emerald", petal: "#9BC27A", accent: "#5A8746", lip: "#7AA159", pattern: "striped" },
      { id: "mahogany-stripe", name: "Mahogany Stripe", petal: "#D8B99B", accent: "#7D3729", lip: "#6B2A20", pattern: "striped" },
      { id: "rose-slipper", name: "Rose Slipper", petal: "#F0BFD0", accent: "#C96A8E", lip: "#B54A73", pattern: "blushed" },
      { id: "golden-ochre", name: "Golden Ochre", petal: "#E7BE58", accent: "#B57D24", lip: "#C99335", pattern: "veined" },
    ],
  },
  {
    id: "vanda",
    name: "Vanda",
    commonName: "Sky Orchid",
    silhouette: "vanda",
    description:
      "Luminous, wide-open blooms famed for rare blues and jewel tones. Loves bright sun and frequent misting.",
    careSummary: "Bright light, high humidity, frequent misting, and rich nutrients.",
    difficulty: "Attentive",
    unlockBloomsRequired: 7,
    idealLight: "bright",
    idealMoisture: [45, 75],
    idealHumidity: [60, 92],
    idealNutrients: [52, 88],
    growthRate: 0.92,
    bloomDurationDays: 10,
    colors: [
      { id: "sapphire-blue", name: "Sapphire Blue", petal: "#6889D4", accent: "#3F5AA8", lip: "#2A397A", pattern: "veined" },
      { id: "violet-tessellation", name: "Violet Tessellation", petal: "#9769C9", accent: "#623596", lip: "#451E70", pattern: "veined" },
      { id: "tangerine-glow", name: "Tangerine Glow", petal: "#F28B44", accent: "#D45E1A", lip: "#8E2E14", pattern: "speckled" },
      { id: "fuchsia-spark", name: "Fuchsia Spark", petal: "#D94A8C", accent: "#A32161", lip: "#69123E", pattern: "speckled" },
      { id: "lemon-drop", name: "Lemon Drop", petal: "#F2DF63", accent: "#D4B62A", lip: "#9C7814", pattern: "solid" },
    ],
  },
  {
    id: "miltonia",
    name: "Miltonia",
    commonName: "Pansy Orchid",
    silhouette: "miltonia",
    description:
      "Broad, velvety pansy-like flowers painted with waterfall markings. Prefers soft shade and dewy air.",
    careSummary: "Shade or soft indirect light, steady moisture, and high humidity.",
    difficulty: "Attentive",
    unlockBloomsRequired: 9,
    idealLight: "shade",
    idealMoisture: [50, 78],
    idealHumidity: [58, 88],
    idealNutrients: [40, 76],
    growthRate: 0.9,
    bloomDurationDays: 9,
    colors: [
      { id: "berry-waterfall", name: "Berry Waterfall", petal: "#D64C78", accent: "#8C1E47", lip: "#F8E1EA", pattern: "striped" },
      { id: "porcelain-blush", name: "Porcelain Blush", petal: "#F8EFF2", accent: "#E2A5BA", lip: "#C75A80", pattern: "blushed" },
      { id: "burgundy-mask", name: "Burgundy Mask", petal: "#7D233D", accent: "#4A0F22", lip: "#F2C76E", pattern: "veined" },
      { id: "peach-cream", name: "Peach Cream", petal: "#F7C5A8", accent: "#DE8D63", lip: "#A64438", pattern: "blushed" },
    ],
  },
  {
    id: "cymbidium",
    name: "Cymbidium",
    commonName: "Boat Orchid",
    silhouette: "cymbidium",
    description:
      "Fountain-like grassy foliage and stately spikes packed with waxy, long-lasting blooms.",
    careSummary: "Indirect light, balanced moisture, and steady feeding for spikes.",
    difficulty: "Moderate",
    unlockBloomsRequired: 12,
    idealLight: "indirect",
    idealMoisture: [45, 75],
    idealHumidity: [45, 78],
    idealNutrients: [50, 86],
    growthRate: 0.88,
    bloomDurationDays: 14,
    colors: [
      { id: "jade-green", name: "Jade Green", petal: "#A7CC8A", accent: "#6B9952", lip: "#A63A4B", pattern: "speckled" },
      { id: "champagne-gold", name: "Champagne Gold", petal: "#EFE0B4", accent: "#CCB070", lip: "#9C4A33", pattern: "blushed" },
      { id: "rose-quartz", name: "Rose Quartz", petal: "#EFAEC1", accent: "#D17492", lip: "#8E294C", pattern: "veined" },
      { id: "terracotta-spice", name: "Terracotta Spice", petal: "#D67A56", accent: "#A14828", lip: "#F2D492", pattern: "striped" },
      { id: "winter-white", name: "Winter White", petal: "#FAF9F5", accent: "#E3E5DE", lip: "#C74C6B", pattern: "speckled" },
    ],
  },
];

export const SPECIES_BY_ID: Record<string, OrchidSpecies> = Object.fromEntries(
  ORCHID_SPECIES.map((s) => [s.id, s]),
);

export const TOTAL_BLOOM_VARIANTS = ORCHID_SPECIES.reduce(
  (sum, species) => sum + species.colors.length,
  0,
);

export function getSpecies(speciesId: string): OrchidSpecies {
  return SPECIES_BY_ID[speciesId] ?? ORCHID_SPECIES[0];
}

export function getBloomColor(
  speciesId: string,
  colorId: string | null | undefined,
): BloomColorVariant | null {
  if (!colorId) return null;
  const species = getSpecies(speciesId);
  return species.colors.find((c) => c.id === colorId) ?? null;
}

export function pickRandomColorId(speciesId: string): string {
  const species = getSpecies(speciesId);
  const index = Math.floor(Math.random() * species.colors.length);
  return species.colors[index].id;
}

export function getUnlockedSpeciesIds(totalBlooms: number): string[] {
  return ORCHID_SPECIES.filter((s) => totalBlooms >= s.unlockBloomsRequired).map((s) => s.id);
}

export function getNextLockedSpecies(totalBlooms: number): OrchidSpecies | null {
  return ORCHID_SPECIES.find((s) => totalBlooms < s.unlockBloomsRequired) ?? null;
}
