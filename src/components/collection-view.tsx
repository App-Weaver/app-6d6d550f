"use client";

import { Award, CheckCircle2, HelpCircle, Lock, Plus } from "lucide-react";
import {
  getNextLockedSpecies,
  getUnlockedSpeciesIds,
  ORCHID_SPECIES,
  TOTAL_BLOOM_VARIANTS,
} from "@/lib/orchid-catalog";
import { MAX_GARDEN_ORCHIDS, type GardenState } from "@/lib/orchid-sim";

interface CollectionViewProps {
  garden: GardenState;
  onQuickAdopt: (speciesId: string) => void;
}

export function CollectionView({ garden, onQuickAdopt }: CollectionViewProps) {
  const unlockedIds = new Set(getUnlockedSpeciesIds(garden.totalBlooms));
  const discoveredTotal = Object.values(garden.discoveredVariants).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const completionPct = Math.round((discoveredTotal / TOTAL_BLOOM_VARIANTS) * 100);
  const nextLocked = getNextLockedSpecies(garden.totalBlooms);
  const isFull = garden.orchids.length >= MAX_GARDEN_ORCHIDS;

  return (
    <div className="space-y-4 pb-6">
      {/* Overall Conservatory Progress */}
      <div className="rounded-3xl border border-[#E6E2D8] bg-white p-5">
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
      </div>

      {/* Per-Species Variant Progress */}
      <div className="space-y-3">
        {ORCHID_SPECIES.map((species) => {
          const isUnlocked = unlockedIds.has(species.id);
          const discovered = garden.discoveredVariants[species.id] ?? [];
          const missing = species.colors.length - discovered.length;

          return (
            <div
              key={species.id}
              className={`rounded-2xl border p-4 ${
                isUnlocked ? "border-[#E6E2D8] bg-white" : "border-[#EAE6DD] bg-[#F4F1EA]/75"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C2521]">
                    {species.name}{" "}
                    <span className="font-normal text-[#52605A]">· {species.commonName}</span>
                  </h3>
                  <p className="text-xs text-[#52605A]">
                    {isUnlocked
                      ? missing === 0
                        ? "All bloom colors discovered!"
                        : `${discovered.length} of ${species.colors.length} colors found · ${missing} still to discover`
                      : `Unlocks at ${species.unlockBloomsRequired} total blooms`}
                  </p>
                </div>

                {isUnlocked && missing > 0 && !isFull && (
                  <button
                    type="button"
                    onClick={() => onQuickAdopt(species.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#CBE0D6] bg-[#EDF6F1] px-2.5 py-1.5 text-xs font-semibold text-[#2F5D50] transition hover:bg-[#DFEFE6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Grow another
                  </button>
                )}

                {!isUnlocked && <Lock className="h-4 w-4 text-[#8A948F]" />}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {species.colors.map((color) => {
                  const found = discovered.includes(color.id);
                  return (
                    <div
                      key={color.id}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs ${
                        found
                          ? "border-[#D4E4DC] bg-[#F7FBF9] text-[#1C2521]"
                          : "border-dashed border-[#DDD7C9] bg-[#FAF8F4] text-[#6E7A74]"
                      }`}
                    >
                      {found ? (
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-black/15 shadow-xs"
                          style={{
                            background: `radial-gradient(circle at 35% 35%, ${color.petal}, ${color.accent})`,
                          }}
                        />
                      ) : (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-[#C7C0B2] bg-[#F0ECE2]">
                          <HelpCircle className="h-3 w-3 text-[#8E9893]" />
                        </span>
                      )}
                      <span className="truncate font-medium">
                        {isUnlocked ? color.name : "Undiscovered"}
                      </span>
                      {found && <CheckCircle2 className="ml-auto h-3.5 w-3.5 shrink-0 text-[#2F5D50]" />}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
