"use client";

import { useState } from "react";
import {
  Award,
  Camera,
  CheckCircle2,
  Lock,
  Plus,
  Sparkles,
  Sun,
  Trophy,
  X,
} from "lucide-react";
import {
  getAchievementById,
  getAchievementProgressList,
  getNextAchievableAchievement,
  getOrchidCapacity,
  getSpotsOpenedByAchievements,
  getSpotsRemainingToCeiling,
  MAX_ORCHID_CAPACITY_CEILING,
} from "@/lib/orchid-achievements";
import {
  getBloomColor,
  getNextLockedSpecies,
  getSpecies,
  getUnlockedSpeciesIds,
  ORCHID_SPECIES,
  TOTAL_BLOOM_VARIANTS,
  type OrchidSpecies,
} from "@/lib/orchid-catalog";
import type { GardenState } from "@/lib/orchid-sim";
import { OrchidBloomIcon, OrchidIllustration } from "./orchid-illustration";

export type CollectionSection = "blooms" | "portraits" | "achievements";

interface CollectionViewProps {
  garden: GardenState;
  reducedMotion?: boolean;
  section?: CollectionSection;
  onSectionChange?: (section: CollectionSection) => void;
  onAdopt: (speciesId: string, nickname?: string) => void;
  onDismissAchievementNotices?: () => void;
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
  onDismissAchievementNotices,
}: CollectionViewProps) {
  const [internalSection, setInternalSection] = useState<CollectionSection>("blooms");
  const [selectedSpecies, setSelectedSpecies] = useState<OrchidSpecies | null>(null);
  const [nickname, setNickname] = useState("");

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

  const orchidCapacity = getOrchidCapacity(garden);
  const isFull = garden.orchids.length >= orchidCapacity;
  const portraits = garden.portraits ?? [];

  const achievements = getAchievementProgressList(garden);
  const unlockedAchievementCount = achievements.filter((a) => a.unlocked).length;
  const spotsOpened = getSpotsOpenedByAchievements(garden);
  const spotsRemainingToCeiling = getSpotsRemainingToCeiling(garden);
  const nextAchievement = getNextAchievableAchievement(garden);

  const pendingAchievements = (garden.pendingAchievementNoticeIds ?? [])
    .map((id) => getAchievementById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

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
      {/* Dismissible Achievement Unlock Note inside the Journal */}
      {pendingAchievements.length > 0 && (
        <div
          role="status"
          className={`${
            reducedMotion ? "" : "animate-notice-in"
          } flex items-start justify-between gap-3 rounded-2xl border border-[#C6DFD3] bg-[#EDF6F1] px-4 py-3 text-xs text-[#1E4337] shadow-xs`}
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2F5D50] text-white">
              <Trophy className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-semibold">
                {pendingAchievements.length === 1
                  ? `Achievement unlocked: ${pendingAchievements[0].title}`
                  : `${pendingAchievements.length} achievements unlocked`}
              </p>
              <p className="mt-0.5 leading-relaxed text-[#2D584A]">
                {pendingAchievements.length === 1
                  ? "One new orchid spot opened in your greenhouse."
                  : `${pendingAchievements.map((a) => a.title).join(", ")} — ${
                      pendingAchievements.length
                    } new orchid spots opened.`}
              </p>
            </div>
          </div>
          {onDismissAchievementNotices && (
            <button
              type="button"
              onClick={onDismissAchievementNotices}
              aria-label="Dismiss achievement note"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#3D6557] transition hover:bg-[#DCECE3] hover:text-[#1C2521]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Journal Section Switcher: Species & Blooms / Portraits / Achievements */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Journal sections"
          className="grid w-full grid-cols-3 rounded-full border border-[#E6E2D8] bg-white/90 p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "blooms"}
            onClick={() => setSubTab("blooms")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2 text-xs font-semibold transition ${
              subTab === "blooms"
                ? "bg-[#2F5D50] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Award className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Species</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "portraits"}
            onClick={() => setSubTab("portraits")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2 text-xs font-semibold transition ${
              subTab === "portraits"
                ? "bg-[#2F5D50] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Portraits ({portraits.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "achievements"}
            onClick={() => setSubTab("achievements")}
            className={`relative inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2 text-xs font-semibold transition ${
              subTab === "achievements"
                ? "bg-[#2F5D50] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Trophy className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              Achievements
            </span>
            {pendingAchievements.length > 0 && subTab !== "achievements" && (
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-[#C88A2B]"
              />
            )}
          </button>
        </div>
      </div>

      {subTab === "portraits" ? (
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
                const tiltClass = reducedMotion
                  ? ""
                  : `${tilts[idx % tilts.length]} hover:rotate-0 hover:-translate-y-1`;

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
      ) : subTab === "achievements" ? (
        <div className="space-y-4">
          {/* Achievements Progress Summary */}
          <section
            aria-label="Achievements progress summary"
            className="rounded-3xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
                  Greenhouse Progression
                </p>
                <h2 className="mt-0.5 text-xl font-semibold text-[#1C2521]">
                  {unlockedAchievementCount} of {achievements.length} achievements unlocked
                </h2>
                <p className="mt-0.5 text-xs text-[#52605A]">
                  Each milestone opens one extra orchid spot immediately, up to {MAX_ORCHID_CAPACITY_CEILING} spots.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EDF6F1] text-[#2F5D50]">
                <Trophy className="h-5 w-5" />
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEEAE0]">
              <div
                className="h-full rounded-full bg-[#2F5D50] transition-all duration-500"
                style={{
                  width: `${Math.round((orchidCapacity / MAX_ORCHID_CAPACITY_CEILING) * 100)}%`,
                }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-[#F8F6F1] py-2">
                <div className="font-mono text-sm font-semibold text-[#1C2521]">
                  {unlockedAchievementCount}/{achievements.length}
                </div>
                <div className="text-[11px] text-[#52605A]">Unlocked</div>
              </div>
              <div className="rounded-xl bg-[#F8F6F1] py-2">
                <div className="font-mono text-sm font-semibold text-[#2F5D50]">
                  {orchidCapacity} ({spotsOpened > 0 ? `+${spotsOpened}` : "+0"})
                </div>
                <div className="text-[11px] text-[#52605A]">Spots Opened</div>
              </div>
              <div className="rounded-xl bg-[#F8F6F1] py-2">
                <div className="font-mono text-sm font-semibold text-[#1C2521]">
                  {spotsRemainingToCeiling}
                </div>
                <div className="text-[11px] text-[#52605A]">To {MAX_ORCHID_CAPACITY_CEILING} Ceiling</div>
              </div>
            </div>
          </section>

          {/* Full Achievement List */}
          <div className="space-y-2.5">
            {achievements.map((item) => {
              const pct = Math.round(item.ratio * 100);
              return (
                <article
                  key={item.definition.id}
                  className={`rounded-3xl border p-4 transition ${
                    item.unlocked
                      ? "border-[#C6DFD3] bg-[#F3FAF6] shadow-xs"
                      : "border-[#E6E2D8] bg-white shadow-2xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl ${
                          item.unlocked
                            ? "bg-[#2F5D50] text-white"
                            : "bg-[#F3EFE6] text-[#6B7872]"
                        }`}
                      >
                        {item.unlocked ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Trophy className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#1C2521]">
                          {item.definition.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#52605A]">{item.definition.goal}</p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        item.unlocked
                          ? "bg-[#DCECE3] text-[#1F4A3D]"
                          : "border border-[#E6E2D8] bg-[#FAF8F4] text-[#4A5B52]"
                      }`}
                    >
                      {item.unlocked ? "+1 spot opened" : "+1 orchid spot"}
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={
                          item.unlocked
                            ? "font-semibold text-[#265244]"
                            : "font-medium text-[#52605A]"
                        }
                      >
                        {item.progressLabel}
                      </span>
                      <span className="font-mono text-[#6B7872]">
                        {item.unlocked ? "Unlocked" : `${pct}%`}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E3D9]"
                      role="progressbar"
                      aria-valuenow={item.current}
                      aria-valuemin={0}
                      aria-valuemax={item.target}
                      aria-label={`${item.definition.title}: ${item.progressLabel}`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          item.unlocked ? "bg-[#2F5D50]" : "bg-[#7FA697]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Overall Botanical Journal Progress */}
          <div className="rounded-3xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
                  Botanical Journal
                </p>
                <h2 className="mt-0.5 text-xl font-semibold text-[#1C2521]">
                  {discoveredTotal} of {TOTAL_BLOOM_VARIANTS} blooms discovered
                </h2>
                <p className="mt-0.5 text-xs text-[#52605A]">
                  Bloom orchids to unlock species and adopt new plants with surprise colors.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EDF6F1] text-[#2F5D50]">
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
                Next species unlock: <strong>{nextLocked.name}</strong> ({nextLocked.commonName})
                after{" "}
                <strong>
                  {nextLocked.unlockBloomsRequired - garden.totalBlooms} more bloom
                  {nextLocked.unlockBloomsRequired - garden.totalBlooms === 1 ? "" : "s"}
                </strong>
                .
              </p>
            )}

            {/* Capacity messaging ONLY appears when every spot is filled */}
            {isFull && (
              <div
                role="status"
                className="mt-3 rounded-2xl border border-[#EEDCA8] bg-[#FDF9EC] px-3.5 py-3 text-xs leading-relaxed text-[#7D520D]"
              >
                <p>
                  <strong className="font-semibold">
                    Your greenhouse is full ({garden.orchids.length}/{orchidCapacity} spots).
                  </strong>{" "}
                  {nextAchievement ? (
                    <>
                      Earn <strong className="font-semibold">{nextAchievement.definition.title}</strong>{" "}
                      — {nextAchievement.definition.goal} ({nextAchievement.progressLabel}) to open
                      another spot.
                    </>
                  ) : (
                    <>
                      You&apos;ve reached the {MAX_ORCHID_CAPACITY_CEILING}-spot ceiling. Open any
                      plant&apos;s <strong className="font-semibold">Details</strong> menu to
                      retire it and free a spot without losing collection progress.
                    </>
                  )}
                </p>
                {nextAchievement && (
                  <button
                    type="button"
                    onClick={() => setSubTab("achievements")}
                    className="mt-2 inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#E2C887] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#6F4808] transition hover:bg-white active:scale-95"
                  >
                    <Trophy className="h-3 w-3" />
                    View Achievements
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Unified Per-Species Bloom Progress + Adopt Controls */}
          <div className="space-y-3">
            {ORCHID_SPECIES.map((species) => {
              const isUnlocked = unlockedIds.has(species.id);
              const discovered = garden.discoveredVariants[species.id] ?? [];
              const missing = species.colors.length - discovered.length;
              const ownedCount = garden.orchids.filter((o) => o.speciesId === species.id).length;
              const featuredColor =
                discovered.length > 0
                  ? getBloomColor(species.id, discovered[discovered.length - 1])
                  : isUnlocked
                    ? species.colors[0]
                    : null;

              return (
                <div
                  key={species.id}
                  className={`rounded-3xl border p-4 transition ${
                    isUnlocked
                      ? "border-[#E6E2D8] bg-white shadow-xs"
                      : "border-[#EAE6DD] bg-[#F4F1EA]/85"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Species Portrait Artwork */}
                    <div
                      className={`flex shrink-0 items-center justify-center rounded-2xl p-1.5 ${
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
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-base font-semibold text-[#1C2521]">
                              {species.name}
                            </h3>
                            {isUnlocked && missing > 0 && (
                              <span className="rounded-full bg-[#F6ECF2] px-2 py-0.5 text-[10px] font-semibold text-[#8B4F78]">
                                {missing} left
                              </span>
                            )}
                            {isUnlocked && missing === 0 && (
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
                                ? nextAchievement
                                  ? `Greenhouse full (${orchidCapacity}/${orchidCapacity}). Next spot: ${nextAchievement.definition.title} (${nextAchievement.progressLabel}).`
                                  : `Greenhouse at its ${MAX_ORCHID_CAPACITY_CEILING}-spot ceiling.`
                                : `Adopt ${species.commonName}`
                            }
                            onClick={() => openAdopt(species)}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full bg-[#2F5D50] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#254B40] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#DDD8CC] disabled:text-[#6B7570]"
                          >
                            {isFull ? (
                              "Garden Full"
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
                            {species.unlockBloomsRequired} bloom
                            {species.unlockBloomsRequired === 1 ? "" : "s"}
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

                  {/* Bloom Color Progress Grid */}
                  <div className="mt-3 border-t border-[#F0ECE2] pt-3">
                    <div className="flex items-center justify-between text-[11px] text-[#52605A]">
                      <span>Bloom colors</span>
                      <span className="font-medium text-[#1C2521]">
                        {discovered.length}/{species.colors.length} discovered
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                              className="h-6 w-6 shrink-0"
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
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Guided Adopt Modal featuring live potted orchid artwork (leaves stage, no color spoiler) */}
      {selectedSpecies && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adopt-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px] sm:items-center"
        >
          <div
            className={`${
              reducedMotion ? "" : "animate-notice-in"
            } w-full max-w-sm rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-5 shadow-xl`}
          >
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
                This plant will randomly inherit one of the {selectedSpecies.colors.length} listed
                colors below. You won&apos;t know which one until it blooms!
              </p>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedSpecies.colors.map((color) => {
                const seen = (garden.discoveredVariants[selectedSpecies.id] ?? []).includes(
                  color.id,
                );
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
                Add to Greenhouse
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
