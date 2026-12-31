"use client";

import { useState } from "react";
import { Check, Droplets, Lamp, Lock, Plus, Sprout, Sun, X } from "lucide-react";
import { getBloomColor, getSpecies, type LightPosition } from "@/lib/orchid-catalog";
import {
  canPropagateOrchid,
  getCosmeticById,
  getPropagationStageLabel,
  GREENHOUSE_SPOTS,
  type GreenhouseSpot,
} from "@/lib/orchid-session";
import {
  getPlantIssues,
  MAX_GARDEN_ORCHIDS,
  type GardenState,
  type OrchidPlant,
} from "@/lib/orchid-sim";
import { OrchidIllustration } from "./orchid-illustration";

interface GreenhouseViewProps {
  garden: GardenState;
  onPlaceOrchid: (plantId: string, spotId: string) => void;
  onStartPropagation: (parentPlantId: string) => void;
  onCarePropagation: (cuttingId: string) => void;
  onCancelPropagation: (cuttingId: string) => void;
  onPotPropagation: (cuttingId: string, nickname?: string) => void;
  onSelectOrchid: (plantId: string) => void;
}

const LIGHT_TEXT: Record<LightPosition, string> = {
  bright: "Bright Light",
  indirect: "Indirect Light",
  shade: "Soft Shade",
};

function lightFitLabel(plant: OrchidPlant, spotLight: LightPosition): {
  text: string;
  tone: "ideal" | "soft" | "bright";
} {
  const sp = getSpecies(plant.speciesId);
  if (sp.idealLight === spotLight) {
    return { text: "Ideal light match", tone: "ideal" };
  }
  if (
    (sp.idealLight === "bright" && spotLight !== "bright") ||
    (sp.idealLight === "indirect" && spotLight === "shade")
  ) {
    return { text: `Prefers ${LIGHT_TEXT[sp.idealLight]}`, tone: "soft" };
  }
  return { text: `Prefers ${LIGHT_TEXT[sp.idealLight]}`, tone: "bright" };
}

export function GreenhouseView({
  garden,
  onPlaceOrchid,
  onStartPropagation,
  onCarePropagation,
  onCancelPropagation,
  onPotPropagation,
  onSelectOrchid,
}: GreenhouseViewProps) {
  const [section, setSection] = useState<"shelves" | "propagation">("shelves");
  const [movingPlantId, setMovingPlantId] = useState<string | null>(null);
  const [potNicknameByCutting, setPotNicknameByCutting] = useState<Record<string, string>>({});

  const unlockedSpotIds = new Set(garden.unlockedSpotIds ?? ["east-sill", "fern-shelf"]);
  const propagations = garden.propagations ?? [];
  const movingPlant = movingPlantId
    ? garden.orchids.find((o) => o.id === movingPlantId) ?? null
    : null;

  const orchidsBySpot = (spot: GreenhouseSpot) =>
    garden.orchids.filter(
      (o) =>
        o.spotId === spot.id ||
        (!o.spotId &&
          ((spot.id === "east-sill" && o.lightPosition === "indirect") ||
            (spot.id === "fern-shelf" && o.lightPosition === "shade"))),
    );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-4 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1C2521]">Greenhouse</h2>
          <p className="text-xs text-[#617068]">
            Arrange shelves &amp; lamp corners freely, or root gentle cuttings over several days.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Greenhouse sections"
          className="inline-flex rounded-full border border-[#E6E2D8] bg-white/85 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === "shelves"}
            onClick={() => setSection("shelves")}
            className={`min-h-[38px] rounded-full px-3.5 text-xs font-medium transition ${
              section === "shelves"
                ? "bg-[#2C5E4F] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            Shelves &amp; Lamps
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === "propagation"}
            onClick={() => setSection("propagation")}
            className={`min-h-[38px] rounded-full px-3.5 text-xs font-medium transition ${
              section === "propagation"
                ? "bg-[#2C5E4F] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            Propagation{propagations.length > 0 ? ` (${propagations.length})` : ""}
          </button>
        </div>
      </div>

      {section === "shelves" ? (
        <div className="flex flex-col gap-3">
          {/* Quick plant mover strip */}
          <div className="rounded-2xl border border-[#E6E2D8] bg-white/90 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1C2521]">
                {movingPlant
                  ? `Choose a spot for ${movingPlant.nickname}`
                  : "Tap an orchid to move it to any unlocked spot"}
              </p>
              {movingPlant && (
                <button
                  type="button"
                  onClick={() => setMovingPlantId(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E6E2D8] px-2.5 py-1 text-[11px] font-medium text-[#526059] hover:bg-[#F5F2EA]"
                >
                  <X className="h-3 w-3" /> Cancel
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[#617068]">
              Rearranging is always gentle — moving plants never wilts them or loses progress.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {garden.orchids.map((plant) => {
                const sp = getSpecies(plant.speciesId);
                const selected = movingPlantId === plant.id;
                return (
                  <button
                    key={plant.id}
                    type="button"
                    onClick={() => setMovingPlantId(selected ? null : plant.id)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3 py-1.5 text-left text-xs transition ${
                      selected
                        ? "border-[#2C5E4F] bg-[#2C5E4F] text-white"
                        : "border-[#E6E2D8] bg-[#FAF8F4] text-[#1C2521] hover:border-[#2C5E4F]/50"
                    }`}
                  >
                    <span className="font-medium">{plant.nickname}</span>
                    <span
                      className={`text-[10px] ${selected ? "text-white/80" : "text-[#617068]"}`}
                    >
                      {LIGHT_TEXT[sp.idealLight]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spot cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            {GREENHOUSE_SPOTS.map((spot) => {
              const unlocked = unlockedSpotIds.has(spot.id);
              const placed = orchidsBySpot(spot);
              const spotDecorId = garden.spotDecor?.[spot.id];
              const spotDecor = getCosmeticById(spotDecorId);

              if (!unlocked) {
                return (
                  <div
                    key={spot.id}
                    className="flex flex-col justify-between rounded-2xl border border-dashed border-[#D6D1C6] bg-[#F5F2EB]/80 p-4 opacity-85"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#526059]">
                          <Lock className="h-3.5 w-3.5 text-[#7A847E]" />
                          {spot.name}
                        </span>
                        <span className="rounded-full bg-[#EAE6DC] px-2 py-0.5 text-[10px] font-medium text-[#526059]">
                          {LIGHT_TEXT[spot.lightPosition]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#6B7770]">{spot.description}</p>
                    </div>
                    <p className="mt-3 rounded-xl bg-white/75 px-3 py-2 text-[11px] font-medium text-[#46564D]">
                      Unlock: {spot.unlockLabel}
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={spot.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white/92 p-4 transition ${
                    movingPlant
                      ? "border-[#2C5E4F]/50 ring-1 ring-[#2C5E4F]/15"
                      : "border-[#E6E2D8]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2521]">
                          {spot.kind === "lamp" ? (
                            <Lamp className="h-4 w-4 text-[#C98A2E]" />
                          ) : (
                            <Sun className="h-4 w-4 text-[#2C5E4F]" />
                          )}
                          {spot.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[#617068]">{spot.description}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#2C5E4F]">
                        {LIGHT_TEXT[spot.lightPosition]}
                      </span>
                    </div>

                    {spotDecor && spotDecor.id !== "decor-none" && (
                      <p className="mt-2 text-[11px] text-[#617068]">
                        Decor: <span className="font-medium text-[#1C2521]">{spotDecor.name}</span>
                      </p>
                    )}

                    {placed.length > 0 ? (
                      <ul className="mt-3 flex flex-col gap-1.5">
                        {placed.map((plant) => {
                          const sp = getSpecies(plant.speciesId);
                          const color = plant.revealedColorId
                            ? getBloomColor(plant.speciesId, plant.revealedColorId)
                            : null;
                          const fit = lightFitLabel(plant, spot.lightPosition);
                          return (
                            <li
                              key={plant.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#EFECE4] bg-[#FAF8F4] px-2.5 py-1.5"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectOrchid(plant.id)}
                                className="flex min-w-0 items-center gap-2 text-left"
                              >
                                <OrchidIllustration
                                  silhouette={sp.silhouette}
                                  stage={plant.stage}
                                  stageProgress={plant.stageProgress}
                                  health={plant.health}
                                  lightPosition={spot.lightPosition}
                                  issues={getPlantIssues(plant)}
                                  revealedColor={color}
                                  reducedMotion={garden.reducedMotion}
                                  potId={plant.potId}
                                  mountId={plant.mountId}
                                  size="xs"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-[#1C2521]">
                                    {plant.nickname}
                                  </p>
                                  <p className="text-[10px] text-[#617068]">{fit.text}</p>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => setMovingPlantId(plant.id)}
                                className="shrink-0 rounded-full border border-[#E6E2D8] bg-white px-2.5 py-1 text-[10px] font-medium text-[#3C5045] hover:border-[#2C5E4F]"
                              >
                                Move
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-3 rounded-xl bg-[#FAF8F4] px-3 py-2 text-[11px] text-[#7A847E]">
                        Open space ready for an orchid.
                      </p>
                    )}
                  </div>

                  {movingPlant && (
                    <button
                      type="button"
                      onClick={() => {
                        onPlaceOrchid(movingPlant.id, spot.id);
                        setMovingPlantId(null);
                      }}
                      className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#2C5E4F] px-3 text-xs font-medium text-white transition hover:bg-[#234B3F] active:scale-[0.98]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Place {movingPlant.nickname} here ({LIGHT_TEXT[spot.lightPosition]})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Active cuttings */}
          <div className="rounded-2xl border border-[#E6E2D8] bg-white/92 p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2521]">
              <Sprout className="h-4 w-4 text-[#2C5E4F]" />
              Developing Cuttings ({propagations.length})
            </h3>
            <p className="mt-0.5 text-xs text-[#617068]">
              Cuttings root gently over several real days. Potted cuttings skip the earliest leaf
              stage and reveal their own fresh random bloom color.
            </p>

            {propagations.length === 0 ? (
              <p className="mt-3 rounded-xl bg-[#FAF8F4] px-3.5 py-3 text-xs text-[#617068]">
                No cuttings in the moss tray right now. Choose any healthy mature orchid below to
                start one whenever you wish.
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-3">
                {propagations.map((cutting) => {
                  const sp = getSpecies(cutting.speciesId);
                  const stageInfo = getPropagationStageLabel(cutting.progress);
                  const pct = Math.round(cutting.progress);
                  return (
                    <div
                      key={cutting.id}
                      className="rounded-2xl border border-[#E6E2D8] bg-[#FAF8F4] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#1C2521]">
                            {sp.commonName} cutting
                          </p>
                          <p className="text-[11px] text-[#617068]">
                            From {cutting.parentNickname} ·{" "}
                            <span className="font-medium text-[#2C5E4F]">{stageInfo.label}</span> (
                            {pct}%)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCancelPropagation(cutting.id)}
                          className="rounded-full border border-[#E6E2D8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#617068] hover:text-[#1C2521]"
                        >
                          Stop
                        </button>
                      </div>

                      <div
                        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E6E2D8]"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${sp.commonName} cutting progress: ${stageInfo.label}`}
                      >
                        <div
                          className="h-full rounded-full bg-[#2C5E4F] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#617068]">{stageInfo.description}</p>

                      {stageInfo.ready ? (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            maxLength={32}
                            value={potNicknameByCutting[cutting.id] ?? ""}
                            onChange={(e) =>
                              setPotNicknameByCutting((prev) => ({
                                ...prev,
                                [cutting.id]: e.target.value,
                              }))
                            }
                            placeholder={`Name (optional, e.g. ${sp.commonName} Jr.)`}
                            className="min-h-[42px] flex-1 rounded-xl border border-[#D8D3C8] bg-white px-3 text-xs text-[#1C2521] placeholder:text-[#8A948E]"
                          />
                          <button
                            type="button"
                            disabled={garden.orchids.length >= MAX_GARDEN_ORCHIDS}
                            onClick={() =>
                              onPotPropagation(cutting.id, potNicknameByCutting[cutting.id])
                            }
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#2C5E4F] px-4 text-xs font-medium text-white transition hover:bg-[#234B3F] disabled:opacity-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Pot New Orchid
                          </button>
                        </div>
                      ) : (
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#526059]">
                            {cutting.needsCare
                              ? "Ready for a gentle misting in warm moss."
                              : "Resting comfortably in damp moss."}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCarePropagation(cutting.id)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2C5E4F]/30 bg-white px-3.5 text-xs font-medium text-[#2C5E4F] transition hover:bg-[#EEF4F0] active:scale-[0.98]"
                          >
                            <Droplets className="h-3.5 w-3.5" />
                            Mist Cutting
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Eligible parent orchids */}
          <div className="rounded-2xl border border-[#E6E2D8] bg-white/92 p-4">
            <h3 className="text-sm font-semibold text-[#1C2521]">Take a Gentle Cutting</h3>
            <p className="mt-0.5 text-xs text-[#617068]">
              Taking a cutting leaves the parent orchid&apos;s health, stage, and bloom record
              completely unchanged.
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {garden.orchids.map((plant) => {
                const sp = getSpecies(plant.speciesId);
                const check = canPropagateOrchid(plant, garden);
                return (
                  <div
                    key={plant.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[#EFECE4] bg-[#FAF8F4] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1C2521]">
                        {plant.nickname}
                      </p>
                      <p className="text-[11px] text-[#617068]">{sp.commonName}</p>
                      {!check.ok && (
                        <p className="mt-0.5 text-[10px] text-[#7A847E]">{check.reason}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!check.ok}
                      onClick={() => onStartPropagation(plant.id)}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-[#2C5E4F] px-3 text-xs font-medium text-white transition hover:bg-[#234B3F] disabled:cursor-not-allowed disabled:bg-[#D5D1C7] disabled:text-[#6B7570]"
                    >
                      <Sprout className="h-3.5 w-3.5" />
                      Start
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
