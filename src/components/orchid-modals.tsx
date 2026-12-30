"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { getBloomColor, getSpecies } from "@/lib/orchid-catalog";
import {
  diagnoseOrchid,
  getPlantIssues,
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
            <p className="font-semibold">New species unlocked in Catalog!</p>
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
            Collection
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
  onClose,
  onRetire,
}: {
  plant: OrchidPlant;
  canUseApi: boolean;
  onClose: () => void;
  onRetire: (plantId: string) => void;
}) {
  const species = getSpecies(plant.speciesId);
  const items = diagnoseOrchid(plant);
  const issues = getPlantIssues(plant);
  const revealedColor =
    plant.stage === "bloom" ? getBloomColor(plant.speciesId, plant.revealedColorId) : null;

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
                reducedMotion
                size="xs"
              />
            </div>
            <div>
              <h2 id="diagnosis-title" className="text-base font-semibold text-[#1C2521]">
                {plant.nickname} Check-Up
              </h2>
              <p className="text-xs text-[#52605A]">
                {species.name} · Ideal light: {species.idealLight}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close check-up"
            className="rounded-full p-1.5 text-[#52605A] transition hover:bg-[#EDE9DF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
