"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  HeartHandshake,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Sprout,
  Sun,
  Trophy,
  X,
} from "lucide-react";
import {
  getAchievementById,
  MAX_ORCHID_CAPACITY_CEILING,
  type AchievementDefinition,
  type AchievementProgress,
} from "@/lib/orchid-achievements";
import { getBloomColor, getSpecies } from "@/lib/orchid-catalog";
import {
  COSMETIC_CATALOG,
  getCosmeticById,
  type CosmeticCategory,
  type CosmeticItem,
  type GreenhouseSpot,
} from "@/lib/orchid-session";
import {
  diagnoseOrchid,
  getPlantIssues,
  getPollinationCooldownRemainingMs,
  type AwaySummary,
  type BloomDiscoveryEvent,
  type OrchidPlant,
} from "@/lib/orchid-sim";
import { OrchidIllustration } from "./orchid-illustration";

export function AwaySummaryModal({
  summary,
  orchids = [],
  onClose,
}: {
  summary: AwaySummary;
  orchids?: OrchidPlant[];
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="away-summary-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px] sm:items-center"
    >
      <div className="animate-notice-in w-full max-w-md rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#2F5D50] uppercase">
              Welcome back
            </p>
            <h2 id="away-summary-title" className="mt-0.5 text-lg font-semibold text-[#1C2521]">
              While you were away ({summary.elapsedLabel})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summary"
            className="rounded-full p-1.5 text-[#52605A] transition hover:bg-[#EDE9DF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="mt-4 max-h-64 space-y-2.5 overflow-y-auto pr-1">
          {summary.changes.map((item) => {
            const plant = orchids.find((o) => o.id === item.plantId);
            const species = plant ? getSpecies(plant.speciesId) : null;
            const color =
              plant && plant.stage === "bloom"
                ? getBloomColor(plant.speciesId, plant.revealedColorId)
                : null;
            return (
              <li
                key={item.plantId}
                className="flex items-center gap-3 rounded-2xl border border-[#E6E2D8] bg-white px-3 py-2.5"
              >
                {plant && species && (
                  <div className="shrink-0 rounded-xl bg-[#F8F6F1] p-1">
                    <OrchidIllustration
                      silhouette={species.silhouette}
                      stage={plant.stage}
                      stageProgress={plant.stageProgress}
                      health={plant.health}
                      lightPosition={plant.lightPosition}
                      issues={getPlantIssues(plant)}
                      revealedColor={color}
                      reducedMotion
                      size="xs"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1C2521]">
                    {item.nickname}{" "}
                    <span className="font-normal text-[#52605A]">({item.speciesName})</span>
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs text-[#3C4A44]">
                    {item.highlights.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Session updates: propagation progress, new portraits, earned cosmetics, unlocked achievements */}
        {((summary.propagationNotes && summary.propagationNotes.length > 0) ||
          (summary.newPortraitCount && summary.newPortraitCount > 0) ||
          (summary.newCosmeticIds && summary.newCosmeticIds.length > 0) ||
          (summary.newAchievementIds && summary.newAchievementIds.length > 0)) && (
          <div className="mt-3 space-y-2 rounded-2xl border border-[#DCE8E1] bg-[#F2F8F5] p-3 text-xs text-[#264C41]">
            {summary.newAchievementIds && summary.newAchievementIds.length > 0 && (
              <div>
                <p className="font-semibold text-[#1C2521]">
                  Achievements Unlocked
                  {summary.spotsGained && summary.spotsGained > 0
                    ? ` (+${summary.spotsGained} orchid spot${summary.spotsGained === 1 ? "" : "s"} opened)`
                    : ""}
                </p>
                <p className="mt-0.5 text-[#264C41]">
                  {summary.newAchievementIds
                    .map((id) => getAchievementById(id)?.title)
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            )}
            {summary.propagationNotes && summary.propagationNotes.length > 0 && (
              <div>
                <p className="font-semibold text-[#1C2521]">Propagation Bench</p>
                <ul className="mt-0.5 space-y-0.5 text-[#3C4A44]">
                  {summary.propagationNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
            {summary.newPortraitCount && summary.newPortraitCount > 0 ? (
              <p>
                <span className="font-semibold text-[#1C2521]">Bloom Portraits:</span>{" "}
                {summary.newPortraitCount} new portrait card
                {summary.newPortraitCount > 1 ? "s" : ""} saved in your Journal.
              </p>
            ) : null}
            {summary.newCosmeticIds && summary.newCosmeticIds.length > 0 && (
              <p>
                <span className="font-semibold text-[#1C2521]">Cosmetics Earned:</span>{" "}
                {summary.newCosmeticIds
                  .map((id) => getCosmeticById(id)?.name)
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl bg-[#2F5D50] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#264C41] active:scale-[0.99]"
        >
          Back to my orchids
        </button>
      </div>
    </div>
  );
}

export function BloomDiscoveryModal({
  discovery,
  reducedMotion,
  onClose,
  onOpenCollection,
}: {
  discovery: BloomDiscoveryEvent;
  reducedMotion: boolean;
  onClose: () => void;
  onOpenCollection: () => void;
}) {
  const species = getSpecies(discovery.speciesId);
  const color = getBloomColor(discovery.speciesId, discovery.colorId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bloom-discovery-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2521]/50 p-4 backdrop-blur-[2px]"
    >
      <div className="animate-notice-in w-full max-w-sm rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-6 text-center shadow-xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F3E8F0] px-3 py-1 text-xs font-semibold text-[#8B4F78]">
          <Sparkles className="h-3.5 w-3.5" />
          {discovery.isNewColor ? "New Bloom Discovered!" : "Orchid In Bloom!"}
        </div>

        <div className="my-2 flex justify-center">
          <OrchidIllustration
            silhouette={species.silhouette}
            stage="bloom"
            stageProgress={100}
            health={100}
            lightPosition={species.idealLight}
            issues={[]}
            revealedColor={color}
            reducedMotion={reducedMotion}
            size="lg"
          />
        </div>

        <h2 id="bloom-discovery-title" className="text-xl font-semibold text-[#1C2521]">
          {color?.name ?? "Blossom"}
        </h2>
        <p className="mt-1 text-sm text-[#52605A]">
          {discovery.plantNickname} ({species.name}) unfurled its flowers.
        </p>

        {color && (
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#E6E2D8] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2521]">
            <span
              className="h-3.5 w-3.5 rounded-full border border-black/15"
              style={{ backgroundColor: color.petal }}
            />
            <span
              className="h-3.5 w-3.5 rounded-full border border-black/15"
              style={{ backgroundColor: color.lip }}
            />
            <span>
              {discovery.isNewColor ? "Added to your collection" : "Already in your collection"}
            </span>
          </div>
        )}

        {discovery.newlyUnlockedSpeciesIds.length > 0 && (
          <div className="mt-4 rounded-2xl border border-[#CBE0D6] bg-[#EDF6F1] px-3.5 py-2.5 text-left text-xs text-[#23473C]">
            <p className="font-semibold">New species unlocked in Journal!</p>
            <p className="mt-0.5">
              {discovery.newlyUnlockedSpeciesIds
                .map((id) => {
                  const sp = getSpecies(id);
                  return `${sp.name} (${sp.commonName})`;
                })
                .join(", ")}
            </p>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onOpenCollection}
            className="flex-1 rounded-xl border border-[#D8D2C5] bg-white px-3 py-2.5 text-sm font-medium text-[#1C2521] transition hover:bg-[#F3F0E8]"
          >
            Journal
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-[#2F5D50] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#264C41]"
          >
            Admire bloom
          </button>
        </div>
      </div>
    </div>
  );
}

export function DiagnosisModal({
  plant,
  canUseApi,
  canPollinate = false,
  onOpenDecorate,
  onOpenPollinate,
  onClose,
  onRetire,
}: {
  plant: OrchidPlant;
  canUseApi: boolean;
  canPollinate?: boolean;
  onOpenDecorate?: () => void;
  onOpenPollinate?: () => void;
  onClose: () => void;
  onRetire: (plantId: string) => void;
}) {
  const species = getSpecies(plant.speciesId);
  const items = diagnoseOrchid(plant);
  const issues = getPlantIssues(plant);
  const revealedColor =
    plant.stage === "bloom" ? getBloomColor(plant.speciesId, plant.revealedColorId) : null;
  const isBlooming = plant.stage === "bloom";

  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [confirmRetire, setConfirmRetire] = useState(false);

  async function askBotanist() {
    setAiLoading(true);
    setAiError(null);
    setAiNote(null);
    try {
      const res = await fetch("/api/ai-diagnosis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          speciesId: plant.speciesId,
          nickname: plant.nickname,
          stage: plant.stage,
          health: plant.health,
          moisture: plant.moisture,
          humidity: plant.humidity,
          nutrients: plant.nutrients,
          lightPosition: plant.lightPosition,
          potFreshness: plant.potFreshness,
          issues,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; note?: string; message?: string }
        | null;
      if (res.ok && data?.ok && typeof data.note === "string") {
        setAiNote(data.note);
      } else {
        setAiError(data?.message || "Botanist notes are unavailable right now.");
      }
    } catch {
      setAiError("Could not reach the botanist service right now.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="diagnosis-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px] sm:items-center"
    >
      <div className="animate-notice-in max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-[#F0EDE5] p-1">
              <OrchidIllustration
                silhouette={species.silhouette}
                stage={plant.stage}
                stageProgress={plant.stageProgress}
                health={plant.health}
                lightPosition={plant.lightPosition}
                issues={issues}
                revealedColor={revealedColor}
                potId={plant.potId}
                mountId={plant.mountId}
                decorId={plant.decorId}
                reducedMotion
                size="xs"
              />
            </div>
            <div>
              <h2 id="diagnosis-title" className="text-base font-semibold text-[#1C2521]">
                {plant.nickname} Details
              </h2>
              <p className="text-xs text-[#52605A]">
                {species.name} · Ideal light: {species.idealLight}
              </p>
              {plant.isSeedling && plant.parentNames && (
                <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#F3E8F0] px-2 py-0.5 text-[10px] font-medium text-[#7A3F68]">
                  <Sprout className="h-3 w-3" />
                  Seedling of {plant.parentNames[0]} × {plant.parentNames[1]}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plant details"
            className="rounded-full p-1.5 text-[#52605A] transition hover:bg-[#EDE9DF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Plant Detail Actions: Decorate + in-bloom Pollinate */}
        {(onOpenDecorate || (isBlooming && onOpenPollinate)) && (
          <div className="mt-3.5 space-y-1.5">
            <div className="flex flex-wrap gap-2">
              {onOpenDecorate && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDecorate();
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#CBE0D6] bg-[#EDF6F1] px-3.5 text-xs font-semibold text-[#265244] transition hover:bg-[#DFEFE6] active:scale-[0.98]"
                >
                  <Palette className="h-4 w-4 shrink-0" />
                  <span>Decorate</span>
                </button>
              )}
              {isBlooming && onOpenPollinate && (
                <button
                  type="button"
                  disabled={!canPollinate}
                  onClick={() => {
                    onClose();
                    onOpenPollinate();
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#DEC2D5] bg-[#F8EDF4] px-3.5 text-xs font-semibold text-[#7D3A69] transition hover:bg-[#F1DFEB] active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[#E6E2D8] disabled:bg-[#F3F0E8] disabled:text-[#7D8782]"
                >
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>Pollinate</span>
                </button>
              )}
            </div>
            {isBlooming && onOpenPollinate && !canPollinate && (
              <p className="text-[11px] text-[#6B5A66]">
                Bloom a second orchid at the same time to cross-pollinate a mystery seedling.
              </p>
            )}
          </div>
        )}

        {/* Built-in plain-language diagnosis */}
        <div className="mt-4 space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-3.5 ${
                item.severity === "urgent"
                  ? "border-[#E9C4B8] bg-[#FDF4F1]"
                  : item.severity === "caution"
                    ? "border-[#EEDCA8] bg-[#FDF9EC]"
                    : "border-[#CBE0D6] bg-[#EFF7F3]"
              }`}
            >
              <div className="flex items-center gap-2">
                {item.severity === "good" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F5D50]" />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      item.severity === "urgent" ? "text-[#B64935]" : "text-[#A87114]"
                    }`}
                  />
                )}
                <p className="text-sm font-semibold text-[#1C2521]">{item.title}</p>
              </div>
              <p className="mt-1 text-xs text-[#3C4A44]">{item.explanation}</p>
              <p className="mt-1.5 text-xs font-medium text-[#1C2521]">
                Next step: {item.recommendedAction}
              </p>
            </div>
          ))}
        </div>

        {/* Species ideal guide */}
        <div className="mt-4 rounded-2xl border border-[#E6E2D8] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1C2521]">
            <Sun className="h-3.5 w-3.5 text-[#C88A2B]" />
            {species.name} care guide
          </p>
          <p className="mt-1 text-xs text-[#52605A]">{species.careSummary}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-[#F8F6F1] px-2 py-1.5">
              <div className="text-[#52605A]">Moisture</div>
              <div className="font-semibold text-[#1C2521]">
                {species.idealMoisture[0]}–{species.idealMoisture[1]}%
              </div>
            </div>
            <div className="rounded-lg bg-[#F8F6F1] px-2 py-1.5">
              <div className="text-[#52605A]">Humidity</div>
              <div className="font-semibold text-[#1C2521]">
                {species.idealHumidity[0]}–{species.idealHumidity[1]}%
              </div>
            </div>
            <div className="rounded-lg bg-[#F8F6F1] px-2 py-1.5">
              <div className="text-[#52605A]">Light</div>
              <div className="font-semibold capitalize text-[#1C2521]">{species.idealLight}</div>
            </div>
          </div>
        </div>

        {/* Optional AI Botanist Note */}
        {canUseApi && (
          <div className="mt-4 rounded-2xl border border-[#E6E2D8] bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1C2521]">
                <HeartHandshake className="h-3.5 w-3.5 text-[#8B4F78]" />
                Botanist AI Note
              </p>
              <button
                type="button"
                onClick={() => void askBotanist()}
                disabled={aiLoading}
                className="rounded-lg bg-[#F3E8F0] px-2.5 py-1 text-xs font-semibold text-[#7A3F68] transition hover:bg-[#EAD8E5] disabled:opacity-60"
              >
                {aiLoading ? "Consulting…" : aiNote ? "Refresh note" : "Ask Botanist"}
              </button>
            </div>
            {aiNote && <p className="mt-2 text-xs leading-relaxed text-[#2C3A34]">{aiNote}</p>}
            {aiError && (
              <p role="status" className="mt-2 text-xs text-[#6B5A47]">
                {aiError}
              </p>
            )}
          </div>
        )}

        {/* No dead ends: Retire / Start fresh */}
        <div className="mt-4 border-t border-[#E6E2D8] pt-3.5">
          {!confirmRetire ? (
            <button
              type="button"
              onClick={() => setConfirmRetire(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6E2D8] px-3 py-2 text-xs font-medium text-[#52605A] transition hover:bg-[#F3EFE6] hover:text-[#1C2521]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retire this plant (keeps your collection & garden)
            </button>
          ) : (
            <div className="rounded-xl border border-[#E9C4B8] bg-[#FDF4F1] p-3 text-center">
              <p className="text-xs text-[#6F2D20]">
                Retire <strong>{plant.nickname}</strong>? Your unlocked species and discovered colors stay safe.
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRetire(false)}
                  className="flex-1 rounded-lg border border-[#D8D2C5] bg-white py-1.5 text-xs font-medium text-[#1C2521]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRetire(plant.id);
                    onClose();
                  }}
                  className="flex-1 rounded-lg bg-[#B64935] py-1.5 text-xs font-semibold text-white"
                >
                  Retire plant
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CrossPollinateModal({
  bloomingOrchids,
  preferredParentId,
  totalOrchidCount,
  orchidCapacity,
  nextAchievement,
  discoveredVariants,
  nowMs,
  onPollinate,
  onClose,
}: {
  bloomingOrchids: OrchidPlant[];
  preferredParentId?: string;
  totalOrchidCount: number;
  orchidCapacity: number;
  nextAchievement: AchievementProgress | null;
  discoveredVariants: Record<string, string[]>;
  nowMs: number;
  onPollinate: (parentAId: string, parentBId: string, nickname?: string) => void;
  onClose: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const ready = bloomingOrchids.filter(
      (o) => getPollinationCooldownRemainingMs(o, nowMs) === 0,
    );
    const ordered = preferredParentId
      ? [
          ...ready.filter((o) => o.id === preferredParentId),
          ...ready.filter((o) => o.id !== preferredParentId),
        ]
      : ready;
    return ordered.slice(0, 2).map((o) => o.id);
  });
  const [nickname, setNickname] = useState("");

  const isFull = totalOrchidCount >= orchidCapacity;

  function toggleParent(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 2) {
        return [prev[1], id];
      }
      return [...prev, id];
    });
  }

  const parentA = bloomingOrchids.find((o) => o.id === selectedIds[0]) ?? null;
  const parentB = bloomingOrchids.find((o) => o.id === selectedIds[1]) ?? null;

  const readyToPollinate =
    !isFull &&
    Boolean(parentA && parentB) &&
    getPollinationCooldownRemainingMs(parentA!, nowMs) === 0 &&
    getPollinationCooldownRemainingMs(parentB!, nowMs) === 0;

  const parentSpeciesIds = Array.from(
    new Set([parentA?.speciesId, parentB?.speciesId].filter((id): id is string => Boolean(id))),
  );
  const undiscoveredCount = parentSpeciesIds.reduce((sum, spId) => {
    const sp = getSpecies(spId);
    const seen = new Set(discoveredVariants[spId] ?? []);
    return sum + sp.colors.filter((c) => !seen.has(c.id)).length;
  }, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pollinate-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px] sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-notice-in max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-[#8B4F78] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Cross-Pollination
            </p>
            <h2 id="pollinate-title" className="mt-0.5 text-lg font-semibold text-[#1C2521]">
              Grow a Mystery Seedling
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cross-pollination"
            className="rounded-full p-1.5 text-[#52605A] transition hover:bg-[#EDE9DF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[#52605A]">
          Select two blooming orchids to cross-pollinate. The resulting seedling matures through the
          same calm care loop with boosted odds of revealing an undiscovered bloom color from its
          parent species.
        </p>

        {isFull && (
          <div className="mt-3 rounded-2xl border border-[#EEDCA8] bg-[#FDF9EC] px-3 py-2 text-xs leading-relaxed text-[#7D520D]">
            <strong className="font-semibold">
              Your greenhouse is full ({totalOrchidCount}/{orchidCapacity} spots).
            </strong>{" "}
            {nextAchievement
              ? `Earn "${nextAchievement.definition.title}" — ${nextAchievement.definition.goal} (${nextAchievement.progressLabel}) to open another spot.`
              : `You've reached the ${MAX_ORCHID_CAPACITY_CEILING}-spot ceiling. Retire an orchid in Details to make room for a new seedling.`}
          </div>
        )}

        {/* Blooming Parent Grid */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          {bloomingOrchids.map((plant) => {
            const sp = getSpecies(plant.speciesId);
            const color = getBloomColor(plant.speciesId, plant.revealedColorId);
            const remMs = getPollinationCooldownRemainingMs(plant, nowMs);
            const cooling = remMs > 0;
            const secs = Math.ceil(remMs / 1000);
            const selected = selectedIds.includes(plant.id);

            return (
              <button
                key={plant.id}
                type="button"
                disabled={cooling}
                onClick={() => toggleParent(plant.id)}
                className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition active:scale-[0.98] ${
                  cooling
                    ? "cursor-not-allowed border-[#EAE6DD] bg-[#F5F2EB] opacity-65"
                    : selected
                      ? "border-[#8B4F78] bg-[#F8EFF5] shadow-xs"
                      : "border-[#E6E2D8] bg-white hover:border-[#D4B4C9]"
                }`}
              >
                <OrchidIllustration
                  silhouette={sp.silhouette}
                  stage="bloom"
                  stageProgress={100}
                  health={plant.health}
                  lightPosition={plant.lightPosition}
                  issues={getPlantIssues(plant)}
                  revealedColor={color}
                  reducedMotion
                  size="sm"
                />
                <span className="mt-1 w-full truncate text-xs font-semibold text-[#1C2521]">
                  {plant.nickname}
                </span>
                <span className="w-full truncate text-[10px] text-[#52605A]">{sp.commonName}</span>
                {cooling ? (
                  <span className="mt-1 rounded-full bg-[#EAE6DD] px-2 py-0.5 font-mono text-[10px] text-[#52605A]">
                    Resting {secs}s
                  </span>
                ) : color ? (
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#52605A]">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: color.petal }}
                    />
                    {color.name}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Pair Summary */}
        {parentA && parentB && (
          <div className="mt-3.5 rounded-2xl border border-[#E5D3DF] bg-[#FAF4F8] px-3.5 py-2.5 text-xs text-[#4F2D45]">
            <p className="font-semibold">
              {parentA.nickname} × {parentB.nickname}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B4660]">
              {undiscoveredCount > 0
                ? `${undiscoveredCount} undiscovered color${undiscoveredCount === 1 ? "" : "s"} left across ${parentSpeciesIds.length === 1 ? "this species" : "these species"} — boosted surprise odds!`
                : "All colors discovered for these species — the seedling will still bloom in a surprise color."}
            </p>
          </div>
        )}

        {/* Optional Nickname */}
        <label className="mt-3.5 block">
          <span className="text-xs font-medium text-[#3C4A44]">Seedling nickname (optional)</span>
          <input
            type="text"
            maxLength={32}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Mystery Seedling"
            className="mt-1 w-full rounded-xl border border-[#D8D2C5] bg-white px-3 py-2 text-sm text-[#1C2521] placeholder:text-[#8E9893] focus:border-[#8B4F78] focus:outline-none"
          />
        </label>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[#D8D2C5] bg-white px-3 py-2.5 text-sm font-medium text-[#3C4A44] transition hover:bg-[#F3EFE6]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!readyToPollinate}
            onClick={() => {
              if (!parentA || !parentB) return;
              onPollinate(parentA.id, parentB.id, nickname);
              onClose();
            }}
            className="flex-1 rounded-xl bg-[#8B4F78] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#753E64] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Plant Seedling
          </button>
        </div>
      </div>
    </div>
  );
}

export function SessionRewardModal({
  title,
  subtitle,
  cosmetic,
  spot,
  previewPlant,
  reducedMotion,
  onApplyCosmetic,
  onOpenDecorate,
  onOpenGreenhouse,
  onClose,
}: {
  title: string;
  subtitle: string;
  cosmetic?: CosmeticItem | null;
  spot?: GreenhouseSpot | null;
  previewPlant: OrchidPlant;
  reducedMotion: boolean;
  onApplyCosmetic?: (cosmeticId: string) => void;
  onOpenDecorate?: () => void;
  onOpenGreenhouse?: () => void;
  onClose: () => void;
}) {
  const species = getSpecies(previewPlant.speciesId);
  const color =
    previewPlant.stage === "bloom"
      ? getBloomColor(previewPlant.speciesId, previewPlant.revealedColorId)
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-reward-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px]"
    >
      <div
        className={`${reducedMotion ? "" : "animate-notice-in"} w-full max-w-sm rounded-3xl border border-[#E6E2D8] bg-[#FCFBF8] p-5 text-center shadow-xl`}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EF] px-3 py-1 text-xs font-semibold text-[#265244]">
          <Sparkles className="h-3.5 w-3.5" />
          {title}
        </span>

        {cosmetic ? (
          <>
            <h2 id="session-reward-title" className="mt-2 text-lg font-semibold text-[#1C2521]">
              {cosmetic.name}
            </h2>
            <p className="mt-1 text-xs text-[#52605A]">{subtitle}</p>
            <div className="my-3 flex justify-center rounded-2xl border border-[#EFECE4] bg-[#F8F6F1] py-2">
              <OrchidIllustration
                silhouette={species.silhouette}
                stage={previewPlant.stage}
                stageProgress={previewPlant.stageProgress}
                health={previewPlant.health}
                lightPosition={previewPlant.lightPosition}
                issues={getPlantIssues(previewPlant)}
                revealedColor={color}
                reducedMotion={reducedMotion}
                potId={cosmetic.category === "pot" ? cosmetic.id : previewPlant.potId}
                mountId={cosmetic.category === "mount" ? cosmetic.id : previewPlant.mountId}
                decorId={cosmetic.category === "decor" ? cosmetic.id : previewPlant.decorId}
                facing={previewPlant.facing}
                size="md"
              />
            </div>
            <p className="text-[11px] text-[#617068]">{cosmetic.description}</p>
            <div className="mt-4 flex gap-2">
              {onApplyCosmetic && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyCosmetic(cosmetic.id);
                    onClose();
                  }}
                  className="flex-1 rounded-xl bg-[#2F5D50] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#264C41]"
                >
                  Apply to {previewPlant.nickname}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDecorate?.();
                }}
                className="rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-xs font-medium text-[#3C4A44] transition hover:bg-[#F3EFE6]"
              >
                Decorate
              </button>
            </div>
          </>
        ) : spot ? (
          <>
            <h2 id="session-reward-title" className="mt-2 text-lg font-semibold text-[#1C2521]">
              {spot.name}
            </h2>
            <p className="mt-1 text-xs text-[#52605A]">{subtitle}</p>
            <p className="mt-3 rounded-2xl border border-[#EFECE4] bg-[#F8F6F1] px-3.5 py-3 text-xs text-[#3C4A44]">
              {spot.description}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGreenhouse?.();
                }}
                className="flex-1 rounded-xl bg-[#2F5D50] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#264C41]"
              >
                Open Greenhouse
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-xs font-medium text-[#3C4A44] transition hover:bg-[#F3EFE6]"
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full rounded-xl bg-[#2F5D50] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Continue
          </button>
        )}
      </div>
    </div>
  );
}

const STYLE_CATEGORY_LABELS: Record<CosmeticCategory, string> = {
  pot: "Pots",
  mount: "Mounts",
  decor: "Garden Decor",
};

export function StyleOrchidModal({
  plant,
  unlockedCosmeticIds,
  spotDecor,
  reducedMotion,
  onEquipPlantCosmetic,
  onClose,
}: {
  plant: OrchidPlant;
  unlockedCosmeticIds: string[];
  spotDecor: Record<string, string>;
  reducedMotion: boolean;
  onEquipPlantCosmetic: (plantId: string, cosmeticId: string) => void;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<CosmeticCategory>("pot");
  const species = getSpecies(plant.speciesId);
  const color =
    plant.stage === "bloom" ? getBloomColor(plant.speciesId, plant.revealedColorId) : null;
  const unlockedSet = new Set(unlockedCosmeticIds);
  const items = COSMETIC_CATALOG.filter((item) => item.category === category);

  const activeId =
    category === "pot"
      ? plant.potId ?? "pot-terracotta"
      : category === "mount"
        ? plant.mountId ?? "mount-none"
        : plant.decorId ?? (plant.spotId ? spotDecor[plant.spotId] : undefined) ?? "decor-none";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="style-orchid-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${reducedMotion ? "" : "animate-notice-in"} flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#E6E2D8] bg-[#FCFBF8] shadow-2xl sm:rounded-3xl`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#EFECE4] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4EE] text-[#2F5D50]">
              <Palette className="h-4 w-4" />
            </span>
            <div>
              <h2 id="style-orchid-title" className="text-sm font-semibold text-[#1C2521]">
                Decorate {plant.nickname}
              </h2>
              <p className="text-[11px] text-[#617068]">
                Swap earned pots, mounts &amp; decor freely anytime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close decorate menu"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6E2D8] bg-white text-[#52605A] transition hover:bg-[#EDE9DF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Orchid Preview */}
        <div className="flex items-center justify-center border-b border-[#EFECE4] bg-[#F7F4EC]/70 py-2">
          <OrchidIllustration
            silhouette={species.silhouette}
            stage={plant.stage}
            stageProgress={plant.stageProgress}
            health={plant.health}
            lightPosition={plant.lightPosition}
            issues={getPlantIssues(plant)}
            revealedColor={color}
            reducedMotion={reducedMotion}
            potId={plant.potId}
            mountId={plant.mountId}
            decorId={plant.decorId ?? (plant.spotId ? spotDecor[plant.spotId] : undefined)}
            facing={plant.facing}
            size="md"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1.5 border-b border-[#EFECE4] bg-white/80 px-4 py-2.5">
          {(["pot", "mount", "decor"] as CosmeticCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] flex-1 rounded-full border text-xs font-semibold transition ${
                category === cat
                  ? "border-[#2F5D50] bg-[#2F5D50] text-white shadow-xs"
                  : "border-[#E6E2D8] bg-[#FAF8F4] text-[#4A5B52] hover:border-[#2F5D50]/40"
              }`}
            >
              {STYLE_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2.5">
            {items.map((item) => {
              const unlocked = unlockedSet.has(item.id);
              const equipped = activeId === item.id;

              if (!unlocked) {
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-dashed border-[#D6D1C6] bg-[#F5F2EB]/90 p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3DFD5] text-[#7D857F]"
                      >
                        <Lock className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#526059]">{item.name}</p>
                        <p className="text-[10px] text-[#7A847E]">Locked</p>
                      </div>
                    </div>
                    <p className="mt-2 rounded-lg bg-white/80 px-2 py-1.5 text-[10px] font-medium text-[#46564D]">
                      {item.unlockLabel}
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-3 transition ${
                    equipped ? "border-[#2F5D50] ring-1 ring-[#2F5D50]/20" : "border-[#E6E2D8]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      aria-hidden="true"
                      className="h-10 w-10 shrink-0 rounded-xl border border-black/5 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${item.accentColor} 0%, ${item.primaryColor} 55%, ${item.secondaryColor} 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1C2521]">{item.name}</p>
                      <p className="line-clamp-2 text-[10px] text-[#617068]">{item.description}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEquipPlantCosmetic(plant.id, item.id)}
                      className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                        equipped
                          ? "bg-[#EAF4EE] text-[#2F5D50]"
                          : "bg-[#2F5D50] text-white hover:bg-[#254B40]"
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Equipped
                        </>
                      ) : (
                        "Apply"
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InitialAchievementsModal({
  achievements,
  spotsGained,
  reducedMotion,
  onOpenAchievements,
  onClose,
}: {
  achievements: AchievementDefinition[];
  spotsGained: number;
  reducedMotion: boolean;
  onOpenAchievements: () => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="initial-achievements-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2521]/45 p-4 backdrop-blur-[2px] sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${
          reducedMotion ? "" : "animate-notice-in"
        } w-full max-w-md rounded-3xl border border-[#C6DFD3] bg-[#FCFBF8] p-5 shadow-xl`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#EDF6F1] text-[#2F5D50]">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
                Achievements Unlocked
              </p>
              <h2
                id="initial-achievements-title"
                className="mt-0.5 text-lg font-semibold text-[#1C2521]"
              >
                {spotsGained > 0
                  ? `${spotsGained} new orchid spot${spotsGained === 1 ? "" : "s"} opened`
                  : `${achievements.length} achievement${achievements.length === 1 ? "" : "s"} earned`}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss achievements summary"
            className="rounded-full p-1.5 text-[#52605A] transition hover:bg-[#EDE9DF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#52605A]">
          Your existing garden already satisfied {achievements.length === 1 ? "this milestone" : "these milestones"}:
        </p>

        <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
          {achievements.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#D4E4DC] bg-[#F3FAF6] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#1C2521]">{item.title}</p>
                <p className="truncate text-[11px] text-[#52605A]">{item.goal}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#DCECE3] px-2 py-0.5 text-[10px] font-semibold text-[#1F4A3D]">
                +1 spot
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAchievements();
            }}
            className="flex-1 rounded-xl border border-[#D8D2C5] bg-white px-3 py-2.5 text-sm font-medium text-[#1C2521] transition hover:bg-[#F3F0E8]"
          >
            View Achievements
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-[#2F5D50] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#264C41]"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
