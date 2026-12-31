"use client";

import { useState } from "react";
import { Check, Lock, Plus, Sparkles, Sun } from "lucide-react";
import {
  getBloomColor,
  getUnlockedSpeciesIds,
  ORCHID_SPECIES,
  type OrchidSpecies,
} from "@/lib/orchid-catalog";
import { MAX_GARDEN_ORCHIDS, type GardenState } from "@/lib/orchid-sim";
import { OrchidBloomIcon, OrchidIllustration } from "./orchid-illustration";

interface CatalogViewProps {
  garden: GardenState;
  reducedMotion?: boolean;
  onAdopt: (speciesId: string, nickname?: string) => void;
}

export function CatalogView({ garden, reducedMotion = false, onAdopt }: CatalogViewProps) {
  const unlockedSet = new Set(getUnlockedSpeciesIds(garden.totalBlooms));
  const [selectedSpecies, setSelectedSpecies] = useState<OrchidSpecies | null>(null);
  const [nickname, setNickname] = useState("");
  const isFull = garden.orchids.length >= MAX_GARDEN_ORCHIDS;

  function openAdopt(species: OrchidSpecies) {
    setSelectedSpecies(species);
    const count = garden.orchids.filter((o) => o.speciesId === species.id).length;
    setNickname(count === 0 ? species.commonName : `${species.commonName} #${count + 1}`);
  }

  function confirmAdopt() {
    if (!selectedSpecies) return;
    onAdopt(selectedSpecies.id, nickname.trim() || undefined);
    setSelectedSpecies(null);
    setNickname("");
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="rounded-3xl border border-[#E6E2D8] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#1C2521]">Orchid Catalog</h2>
            <p className="mt-0.5 text-xs text-[#52605A]">
              Bloom orchids to unlock new species. Every new plant grows a surprise color from its species palette.
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isFull ? "bg-[#FDF7E7] text-[#8E5D0E]" : "bg-[#EDF6F1] text-[#2F5D50]"
            }`}
          >
            {garden.orchids.length}/{MAX_GARDEN_ORCHIDS} spots
          </span>
        </div>

        {isFull && (
          <div
            role="status"
            className="mt-3 rounded-2xl border border-[#EEDCA8] bg-[#FDF9EC] px-3.5 py-2.5 text-xs leading-relaxed text-[#7D520D]"
          >
            <strong className="font-semibold">All {MAX_GARDEN_ORCHIDS} orchid spots are full.</strong>{" "}
            To adopt another orchid, open any plant&apos;s{" "}
            <strong className="font-semibold">Check-Up</strong> menu (stethoscope icon on the Garden
            screen) and retire it to free a spot. Your discovered species and bloom colors stay
            saved.
          </div>
        )}
      </div>

      <div className="space-y-3">
        {ORCHID_SPECIES.map((species) => {
          const isUnlocked = unlockedSet.has(species.id);
          const discovered = garden.discoveredVariants[species.id] ?? [];
          const missingCount = species.colors.length - discovered.length;
          const ownedCount = garden.orchids.filter((o) => o.speciesId === species.id).length;
          const previewColor =
            discovered.length > 0
              ? getBloomColor(species.id, discovered[discovered.length - 1])
              : species.colors[0];

          return (
            <div
              key={species.id}
              className={`rounded-3xl border p-4 transition ${
                isUnlocked
                  ? "border-[#E6E2D8] bg-white shadow-xs"
                  : "border-[#EAE6DD] bg-[#F4F1EA]/85"
              }`}
            >
              <div className="flex items-center gap-3.5">
                {/* Featured Orchid Artwork Portrait */}
                <div
                  className={`flex shrink-0 items-center justify-center rounded-2xl p-1.5 ${
                    isUnlocked ? "bg-[#F8F6F1]" : "bg-[#ECE8DE]/75"
                  }`}
                >
                  <OrchidIllustration
                    silhouette={species.silhouette}
                    stage="bloom"
                    stageProgress={100}
                    health={100}
                    lightPosition={species.idealLight}
                    issues={[]}
                    revealedColor={previewColor}
                    reducedMotion={reducedMotion}
                    locked={!isUnlocked}
                    size="sm"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-semibold text-[#1C2521]">{species.name}</h3>
                        {isUnlocked && missingCount > 0 && (
                          <span className="rounded-full bg-[#F6ECF2] px-2 py-0.5 text-[10px] font-semibold text-[#8B4F78]">
                            {missingCount} left
                          </span>
                        )}
                        {isUnlocked && missingCount === 0 && (
                          <span className="rounded-full bg-[#EAF4EE] px-2 py-0.5 text-[10px] font-semibold text-[#2F5D50]">
                            Complete
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#52605A]">{species.commonName}</p>
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        disabled={isFull}
                        title={
                          isFull
                            ? `All ${MAX_GARDEN_ORCHIDS} orchid spots are full. Retire an orchid via Check-Up to make room.`
                            : `Adopt ${species.commonName}`
                        }
                        onClick={() => openAdopt(species)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2F5D50] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#254B40] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#DDD8CC] disabled:text-[#6B7570]"
                      >
                        {isFull ? (
                          "No Spots"
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Adopt
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DDD7C9] bg-[#ECE8DE] px-2.5 py-1 text-[11px] font-medium text-[#52605A]">
                        <Lock className="h-3 w-3" />
                        {species.unlockBloomsRequired} bloom{species.unlockBloomsRequired === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#52605A]">
                    {species.description}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[#52605A]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F6F1] px-2 py-0.5">
                      <Sun className="h-3 w-3 text-[#C88A2B]" />
                      {species.idealLight}
                    </span>
                    <span className="rounded-full bg-[#F8F6F1] px-2 py-0.5">
                      {species.difficulty}
                    </span>
                    {ownedCount > 0 && (
                      <span className="rounded-full bg-[#EAF4EE] px-2 py-0.5 font-medium text-[#2F5D50]">
                        Growing {ownedCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Possible bloom colors with miniature orchid blossom artwork */}
              <div className="mt-3 border-t border-[#F0ECE2] pt-3">
                <div className="flex items-center justify-between text-[11px] text-[#52605A]">
                  <span>Possible bloom colors</span>
                  <span className="font-medium text-[#1C2521]">
                    {discovered.length}/{species.colors.length} discovered
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {species.colors.map((color) => {
                    const seen = discovered.includes(color.id);
                    return (
                      <span
                        key={color.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-1.5 text-[11px] ${
                          seen
                            ? "border-[#CBE0D6] bg-[#F2F8F5] font-medium text-[#1C2521]"
                            : "border-dashed border-[#D7D1C3] bg-[#FAF8F4] text-[#52605A]"
                        }`}
                      >
                        <OrchidBloomIcon
                          silhouette={species.silhouette}
                          color={color}
                          undiscovered={!isUnlocked}
                          className="h-4 w-4"
                        />
                        {color.name}
                        {seen && <Check className="h-3 w-3 text-[#2F5D50]" />}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Guided Adopt Modal featuring live potted orchid artwork (leaves stage, no color spoiler) */}
      {selectedSpecies && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adopt-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px] sm:items-center"
        >
          <div className="animate-notice-in w-full max-w-sm rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-5 shadow-xl">
            <div className="text-center">
              <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
                Adopt a new orchid
              </p>
              <h3 id="adopt-modal-title" className="mt-0.5 text-lg font-semibold text-[#1C2521]">
                {selectedSpecies.name}{" "}
                <span className="font-normal text-[#52605A]">({selectedSpecies.commonName})</span>
              </h3>
            </div>

            <div className="my-2 flex justify-center">
              <OrchidIllustration
                silhouette={selectedSpecies.silhouette}
                stage="leaves"
                stageProgress={20}
                health={92}
                lightPosition={selectedSpecies.idealLight}
                issues={[]}
                revealedColor={null}
                reducedMotion={reducedMotion}
                size="md"
              />
            </div>

            <div className="rounded-2xl border border-[#E8DCE4] bg-[#FBF6FA] p-3 text-xs text-[#59354E]">
              <p className="flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-[#8B4F78]" />
                Surprise bloom color
              </p>
              <p className="mt-1 leading-relaxed">
                This plant will randomly inherit one of the {selectedSpecies.colors.length} listed colors below. You won&apos;t know which one until it blooms!
              </p>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedSpecies.colors.map((color) => {
                const seen = (garden.discoveredVariants[selectedSpecies.id] ?? []).includes(color.id);
                return (
                  <span
                    key={color.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2D8] bg-white py-0.5 pr-2.5 pl-1.5 text-[11px] text-[#1C2521]"
                  >
                    <OrchidBloomIcon
                      silhouette={selectedSpecies.silhouette}
                      color={color}
                      className="h-4 w-4"
                    />
                    {color.name}
                    {!seen && <span className="text-[10px] font-semibold text-[#8B4F78]">new?</span>}
                  </span>
                );
              })}
            </div>

            <label className="mt-4 block text-xs font-medium text-[#52605A]">
              Nickname (optional)
              <input
                type="text"
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={selectedSpecies.commonName}
                className="mt-1 w-full rounded-xl border border-[#D8D2C5] bg-white px-3 py-2 text-sm text-[#1C2521] focus:border-[#2F5D50] focus:ring-2 focus:ring-[#2F5D50]/20 focus:outline-none"
              />
            </label>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedSpecies(null)}
                className="flex-1 rounded-xl border border-[#D8D2C5] bg-white py-2.5 text-sm font-medium text-[#1C2521] transition hover:bg-[#F3F0E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAdopt}
                className="flex-1 rounded-xl bg-[#2F5D50] py-2.5 text-sm font-semibold text-white transition hover:bg-[#254B40]"
              >
                Add to Garden
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
