"use client";

import { useState } from "react";
import { Award, Camera, CheckCircle2, Leaf, Lock, Plus, Sparkles } from "lucide-react";
import {
  getBloomColor,
  getNextLockedSpecies,
  getSpecies,
  getUnlockedSpeciesIds,
  ORCHID_SPECIES,
  TOTAL_BLOOM_VARIANTS,
} from "@/lib/orchid-catalog";
import { MAX_GARDEN_ORCHIDS, type GardenState } from "@/lib/orchid-sim";
import { CatalogView } from "./catalog-view";
import { OrchidBloomIcon, OrchidIllustration } from "./orchid-illustration";

export type CollectionSection = "blooms" | "adopt" | "portraits";

interface CollectionViewProps {
  garden: GardenState;
  reducedMotion?: boolean;
  section?: CollectionSection;
  onSectionChange?: (section: CollectionSection) => void;
  onAdopt: (speciesId: string, nickname?: string) => void;
  onQuickAdopt: (speciesId: string) => void;
  onCreatePortrait?: (plantId: string) => void;
}

function formatPortraitDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(ts));
  } catch {
    return "Discovered";
  }
}

export function CollectionView({
  garden,
  reducedMotion = false,
  section,
  onSectionChange,
  onAdopt,
  onQuickAdopt,
  onCreatePortrait,
}: CollectionViewProps) {
  const [internalSection, setInternalSection] = useState<CollectionSection>("blooms");
  const subTab = section ?? internalSection;
  const setSubTab = (next: CollectionSection) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };
  const unlockedIds = new Set(getUnlockedSpeciesIds(garden.totalBlooms));
  const discoveredTotal = Object.values(garden.discoveredVariants).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const completionPct = Math.round((discoveredTotal / TOTAL_BLOOM_VARIANTS) * 100);
  const nextLocked = getNextLockedSpecies(garden.totalBlooms);
  const isFull = garden.orchids.length >= MAX_GARDEN_ORCHIDS;
  const portraits = garden.portraits ?? [];
  const bloomingOrchids = garden.orchids.filter(
    (o) => o.stage === "bloom" && Boolean(o.revealedColorId),
  );

  return (
    <div className="space-y-4 pb-6">
      {/* Friendly Collection Section Switcher: My Blooms / Adopt Orchids / Portraits */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Collection sections"
          className="grid w-full grid-cols-3 rounded-full border border-[#E6E2D8] bg-white/90 p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "blooms"}
            onClick={() => setSubTab("blooms")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition ${
              subTab === "blooms"
                ? "bg-[#2F5D50] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Award className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">My Blooms</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "adopt"}
            onClick={() => setSubTab("adopt")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition ${
              subTab === "adopt"
                ? "bg-[#2F5D50] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Leaf className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Adopt Orchids</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "portraits"}
            onClick={() => setSubTab("portraits")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition ${
              subTab === "portraits"
                ? "bg-[#2F5D50] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Portraits ({portraits.length})</span>
          </button>
        </div>
      </div>

      {subTab === "adopt" ? (
        <CatalogView garden={garden} reducedMotion={reducedMotion} onAdopt={onAdopt} />
      ) : subTab === "portraits" ? (
        <div className="space-y-4">
          {onCreatePortrait && (
            <div className="rounded-2xl border border-[#E6E2D8] bg-white/95 p-4 shadow-xs">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2521]">
                <Sparkles className="h-4 w-4 text-[#C98A2E]" />
                Capture a Bloom Portrait
              </h3>
              {bloomingOrchids.length === 0 ? (
                <p className="mt-1 text-xs text-[#617068]">
                  Whenever one of your orchids opens into bloom, save a close-up portrait card here
                  or right from the garden stage.
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {bloomingOrchids.map((plant) => {
                    const sp = getSpecies(plant.speciesId);
                    const col = plant.revealedColorId
                      ? getBloomColor(plant.speciesId, plant.revealedColorId)
                      : null;
                    return (
                      <button
                        key={plant.id}
                        type="button"
                        onClick={() => onCreatePortrait(plant.id)}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#2F5D50] px-3.5 text-xs font-semibold text-white transition hover:bg-[#254B40] active:scale-[0.98]"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Portrait of {plant.nickname} ({col?.name ?? sp.commonName})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {portraits.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C8] bg-white/80 p-8 text-center">
              <p className="text-sm font-medium text-[#3C4B43]">Your portrait gallery is ready</p>
              <p className="mt-1 text-xs text-[#617068]">
                Create close-up botanical cards from your blooming orchids to keep a lasting record
                of every bloom color and discovery date.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {portraits.map((card) => {
                const sp = getSpecies(card.speciesId);
                const col = getBloomColor(card.speciesId, card.colorId) ?? sp.colors[0];
                return (
                  <article
                    key={card.id}
                    className="overflow-hidden rounded-3xl border border-[#E6E2D8] bg-white/95 shadow-xs"
                  >
                    <div
                      className="flex items-center justify-center py-4"
                      style={{
                        background: `radial-gradient(circle at 50% 35%, ${col.petal}33 0%, #FAF8F3 72%)`,
                      }}
                    >
                      <OrchidIllustration
                        silhouette={sp.silhouette}
                        stage="bloom"
                        stageProgress={100}
                        health={100}
                        lightPosition={sp.idealLight}
                        issues={[]}
                        revealedColor={col}
                        reducedMotion={reducedMotion}
                        potId={card.potId}
                        mountId={card.mountId}
                        size="md"
                      />
                    </div>
                    <div className="border-t border-[#EFECE4] px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="truncate text-sm font-semibold text-[#1C2521]">
                          {card.plantNickname}
                        </h4>
                        <span className="shrink-0 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[10px] font-medium text-[#2C5E4F]">
                          {col.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#526059]">
                        {sp.commonName} · <span className="italic">{sp.name}</span>
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#7A847E]">
                        Discovered {formatPortraitDate(card.discoveredAt)}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
      {/* Overall Conservatory Progress */}
      <div className="rounded-3xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
              Botanical Collection
            </p>
            <h2 className="mt-0.5 text-xl font-semibold text-[#1C2521]">
              {discoveredTotal} of {TOTAL_BLOOM_VARIANTS} blooms discovered
            </h2>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF6F1] text-[#2F5D50]">
            <Award className="h-5 w-5" />
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEEAE0]">
          <div
            className="h-full rounded-full bg-[#2F5D50] transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-[#F8F6F1] py-2">
            <div className="font-mono text-sm font-semibold text-[#1C2521]">
              {unlockedIds.size}/{ORCHID_SPECIES.length}
            </div>
            <div className="text-[11px] text-[#52605A]">Species</div>
          </div>
          <div className="rounded-xl bg-[#F8F6F1] py-2">
            <div className="font-mono text-sm font-semibold text-[#1C2521]">
              {garden.totalBlooms}
            </div>
            <div className="text-[11px] text-[#52605A]">Total Blooms</div>
          </div>
          <div className="rounded-xl bg-[#F8F6F1] py-2">
            <div className="font-mono text-sm font-semibold text-[#1C2521]">
              {completionPct}%
            </div>
            <div className="text-[11px] text-[#52605A]">Complete</div>
          </div>
        </div>

        {nextLocked && (
          <p className="mt-3 rounded-xl bg-[#FBF6FA] px-3 py-2 text-xs text-[#6B3A5C]">
            Next species unlock: <strong>{nextLocked.name}</strong> ({nextLocked.commonName}) after{" "}
            <strong>
              {nextLocked.unlockBloomsRequired - garden.totalBlooms} more bloom
              {nextLocked.unlockBloomsRequired - garden.totalBlooms === 1 ? "" : "s"}
            </strong>
            .
          </p>
        )}

        {isFull && (
          <p
            role="status"
            className="mt-3 rounded-xl border border-[#EEDCA8] bg-[#FDF9EC] px-3 py-2 text-xs text-[#7D520D]"
          >
            <strong>All {MAX_GARDEN_ORCHIDS} orchid spots are full.</strong> To grow another
            orchid, retire one from its <strong>Details</strong> menu on the Garden screen — your
            collection progress stays saved.
          </p>
        )}
      </div>

      {/* Per-Species Variant Progress with Orchid Artwork Portraits & Bloom Icons */}
      <div className="space-y-3">
        {ORCHID_SPECIES.map((species) => {
          const isUnlocked = unlockedIds.has(species.id);
          const discovered = garden.discoveredVariants[species.id] ?? [];
          const missing = species.colors.length - discovered.length;
          const featuredColor =
            discovered.length > 0
              ? getBloomColor(species.id, discovered[discovered.length - 1])
              : null;

          return (
            <div
              key={species.id}
              className={`rounded-3xl border p-4 ${
                isUnlocked
                  ? "border-[#E6E2D8] bg-white shadow-xs"
                  : "border-[#EAE6DD] bg-[#F4F1EA]/80"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Species Portrait Artwork */}
                <div
                  className={`flex shrink-0 items-center justify-center rounded-2xl p-1 ${
                    isUnlocked ? "bg-[#F8F6F1]" : "bg-[#ECE8DE]/75"
                  }`}
                >
                  <OrchidIllustration
                    silhouette={species.silhouette}
                    stage={!isUnlocked || featuredColor ? "bloom" : "bud"}
                    stageProgress={100}
                    health={100}
                    lightPosition={species.idealLight}
                    issues={[]}
                    revealedColor={featuredColor}
                    reducedMotion={reducedMotion}
                    locked={!isUnlocked}
                    size="sm"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1C2521]">
                        {species.name}{" "}
                        <span className="font-normal text-[#52605A]">· {species.commonName}</span>
                      </h3>
                      <p className="mt-0.5 text-xs text-[#52605A]">
                        {isUnlocked
                          ? missing === 0
                            ? "All bloom colors discovered!"
                            : `${discovered.length} of ${species.colors.length} colors · ${missing} left to chase`
                          : `Unlocks at ${species.unlockBloomsRequired} total blooms`}
                      </p>
                    </div>

                    {isUnlocked && missing > 0 && !isFull && (
                      <button
                        type="button"
                        onClick={() => onQuickAdopt(species.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CBE0D6] bg-[#EDF6F1] px-2.5 py-1 text-xs font-semibold text-[#2F5D50] transition hover:bg-[#DFEFE6]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Grow
                      </button>
                    )}

                    {!isUnlocked && <Lock className="h-4 w-4 shrink-0 text-[#8A948F]" />}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {species.colors.map((color) => {
                  const found = discovered.includes(color.id);
                  return (
                    <div
                      key={color.id}
                      className={`flex items-center gap-2 rounded-2xl border px-2.5 py-2 text-xs ${
                        found
                          ? "border-[#D4E4DC] bg-[#F7FBF9] text-[#1C2521]"
                          : "border-dashed border-[#DDD7C9] bg-[#FAF8F4] text-[#6E7A74]"
                      }`}
                    >
                      <OrchidBloomIcon
                        silhouette={species.silhouette}
                        color={color}
                        undiscovered={!found}
                        className="h-6 w-6"
                      />
                      <span className="truncate font-medium">
                        {isUnlocked ? color.name : "Undiscovered"}
                      </span>
                      {found && (
                        <CheckCircle2 className="ml-auto h-3.5 w-3.5 shrink-0 text-[#2F5D50]" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}
