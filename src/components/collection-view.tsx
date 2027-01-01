"use client";

import { useState } from "react";
import { Award, Camera, CheckCircle2, Leaf, Lock, Plus } from "lucide-react";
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
          {portraits.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C8] bg-white/80 p-8 text-center">
              <p className="text-sm font-medium text-[#3C4B43]">Your portrait gallery is ready</p>
              <p className="mt-1 text-xs text-[#617068]">
                When an orchid is in bloom, tap Portrait on its full-screen view to save an instant
                photo here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 px-2 py-2 sm:grid-cols-2">
              {portraits.map((card, idx) => {
                const sp = getSpecies(card.speciesId);
                const col = getBloomColor(card.speciesId, card.colorId) ?? sp.colors[0];
                const tilts = [
                  "-rotate-[1.25deg]",
                  "rotate-[1.1deg]",
                  "rotate-[0.75deg]",
                  "-rotate-[0.9deg]",
                ];
                const tiltClass = reducedMotion ? "" : `${tilts[idx % tilts.length]} hover:rotate-0 hover:-translate-y-1`;

                return (
                  <article
                    key={card.id}
                    className={`group flex flex-col rounded-[4px] border border-[#E5E0D6] bg-[#FDFDFB] p-3 pb-5 shadow-[0_10px_24px_-10px_rgba(28,37,33,0.22),0_2px_6px_-1px_rgba(28,37,33,0.08)] transition-all duration-300 hover:shadow-[0_16px_30px_-10px_rgba(28,37,33,0.26)] ${tiltClass}`}
                  >
                    {/* Square Polaroid Photo Window */}
                    <div
                      className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[2px] border border-[#DDD7CB]/80 shadow-[inset_0_0_24px_rgba(28,37,33,0.08)]"
                      style={{
                        background: `radial-gradient(circle at 50% 38%, ${col.petal}38 0%, #F7F4EC 68%, #EAE4D7 100%)`,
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
                      {/* Subtle instant-film sheen */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/[0.04] via-transparent to-white/25"
                      />
                    </div>

                    {/* Classic Polaroid Bottom Caption Chin */}
                    <div className="mt-3.5 px-1 text-left">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="truncate font-serif text-base font-semibold tracking-tight text-[#1C2521]">
                          {card.plantNickname}
                        </h4>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[#2C5E4F]">
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: col.petal }}
                          />
                          {col.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-2 text-[11px] text-[#647069]">
                        <p className="truncate">
                          {sp.commonName} · <span className="italic">{sp.name}</span>
                        </p>
                        <time className="shrink-0 font-mono text-[10px] text-[#848F89]">
                          {formatPortraitDate(card.discoveredAt)}
                        </time>
                      </div>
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
