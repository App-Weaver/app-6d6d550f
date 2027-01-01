"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CloudSun,
  Droplets,
  Moon,
  Plus,
  Sprout,
  Sun,
  SunDim,
} from "lucide-react";
import { getAmbientLightingTheme, getTimeOfDayPhase } from "@/lib/ambient-lighting";
import { getBloomColor, getSpecies, type LightPosition } from "@/lib/orchid-catalog";
import {
  canPropagateOrchid,
  getPropagationStageLabel,
} from "@/lib/orchid-session";
import {
  getPlantIssues,
  getPlantStatusBadge,
  MAX_GARDEN_ORCHIDS,
  type GardenState,
  type OrchidPlant,
} from "@/lib/orchid-sim";
import { OrchidIllustration } from "./orchid-illustration";

interface GreenhouseViewProps {
  garden: GardenState;
  nowMs: number;
  onChangeLight: (plantId: string, lightPosition: LightPosition) => void;
  onStartPropagation: (parentPlantId: string) => void;
  onCarePropagation: (cuttingId: string) => void;
  onCancelPropagation: (cuttingId: string) => void;
  onPotPropagation: (cuttingId: string, nickname?: string) => void;
  onSelectOrchid: (plantId: string) => void;
  onAddOrchid: () => void;
  onBackToGarden: () => void;
}

const LIGHT_OPTIONS: {
  id: LightPosition;
  label: string;
  fullLabel: string;
  icon: typeof Sun;
}[] = [
  { id: "shade", label: "Shade", fullLabel: "Soft Shade", icon: SunDim },
  { id: "indirect", label: "Indirect", fullLabel: "Indirect Light", icon: CloudSun },
  { id: "bright", label: "Bright", fullLabel: "Bright Light", icon: Sun },
];

const LIGHT_TEXT: Record<LightPosition, string> = {
  bright: "Bright Light",
  indirect: "Indirect Light",
  shade: "Soft Shade",
};

function lightCardBackdrop(light: LightPosition): string {
  if (light === "bright") {
    return "bg-gradient-to-b from-[#FEF8E2]/90 via-white/95 to-[#FBF7EC]/95";
  }
  if (light === "shade") {
    return "bg-gradient-to-b from-[#E8F2EC]/90 via-white/95 to-[#F2F7F4]/95";
  }
  return "bg-gradient-to-b from-[#F5F8F4]/90 via-white/95 to-[#FAF9F4]/95";
}

function lightFitLabel(plant: OrchidPlant): {
  text: string;
  ideal: boolean;
} {
  const sp = getSpecies(plant.speciesId);
  if (sp.idealLight === plant.lightPosition) {
    return { text: "Ideal light", ideal: true };
  }
  return { text: `Prefers ${LIGHT_TEXT[sp.idealLight]}`, ideal: false };
}

export function GreenhouseView({
  garden,
  nowMs,
  onChangeLight,
  onStartPropagation,
  onCarePropagation,
  onCancelPropagation,
  onPotPropagation,
  onSelectOrchid,
  onAddOrchid,
  onBackToGarden,
}: GreenhouseViewProps) {
  const [section, setSection] = useState<"lighting" | "cuttings">("lighting");
  const [zoomingPlantId, setZoomingPlantId] = useState<string | null>(null);
  const [potNicknameByCutting, setPotNicknameByCutting] = useState<Record<string, string>>({});
  const zoomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const propagations = garden.propagations ?? [];
  const isConservatoryFull = garden.orchids.length >= MAX_GARDEN_ORCHIDS;
  const isTrayFull = propagations.length >= 4;

  const ambientTheme = getAmbientLightingTheme(getTimeOfDayPhase(nowMs), "indirect");
  const idealCount = garden.orchids.filter(
    (o) => getSpecies(o.speciesId).idealLight === o.lightPosition,
  ).length;

  useEffect(() => {
    return () => {
      if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    };
  }, []);

  function triggerZoomSelect(plantId: string) {
    if (garden.reducedMotion) {
      onSelectOrchid(plantId);
      return;
    }
    setZoomingPlantId(plantId);
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    zoomTimerRef.current = setTimeout(() => {
      setZoomingPlantId(null);
      onSelectOrchid(plantId);
    }, 180);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 pt-1 pb-24">
      {/* Greenhouse Lighting Conditions Summary */}
      <section
        aria-label="Greenhouse lighting conditions"
        className="rounded-3xl border border-[#E6E2D8] bg-white/92 p-4 shadow-xs backdrop-blur-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              {ambientTheme.isEvening ? (
                <Moon className="h-4 w-4" style={{ color: ambientTheme.accentColor }} />
              ) : (
                <Sun className="h-4 w-4" style={{ color: ambientTheme.accentColor }} />
              )}
              <span className="text-xs font-semibold text-[#2F5D50]">{ambientTheme.label}</span>
              <span className="text-xs text-[#7A8880]">·</span>
              <span className="text-xs text-[#52605A]">
                {idealCount}/{garden.orchids.length} in ideal light
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#1C2521]">
              Greenhouse{" "}
              <span className="font-mono text-sm font-normal text-[#617068]">
                ({garden.orchids.length}/{MAX_GARDEN_ORCHIDS})
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#52605A]">
              Adjust each orchid&apos;s light level directly, or tap a plant to tend it in your
              Garden.
            </p>
          </div>

          {!isConservatoryFull ? (
            <button
              type="button"
              onClick={onAddOrchid}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#CBE0D6] bg-[#EDF6F1] px-3.5 text-xs font-semibold text-[#2F5D50] transition hover:bg-[#DFEFE6] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Adopt Orchid
            </button>
          ) : (
            <span className="inline-flex min-h-[38px] items-center rounded-full border border-[#EEDCA8] bg-[#FDF9EC] px-3 text-xs font-semibold text-[#7D520D]">
              {MAX_GARDEN_ORCHIDS}/{MAX_GARDEN_ORCHIDS} spots full
            </span>
          )}
        </div>

        {/* Section Switcher */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Greenhouse sections"
            className="inline-flex rounded-full border border-[#E6E2D8] bg-[#F8F6F1] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === "lighting"}
              onClick={() => setSection("lighting")}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                section === "lighting"
                  ? "bg-[#2F5D50] text-white shadow-xs"
                  : "text-[#4A5B52] hover:text-[#1C2521]"
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light Levels
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === "cuttings"}
              onClick={() => setSection("cuttings")}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                section === "cuttings"
                  ? "bg-[#2F5D50] text-white shadow-xs"
                  : "text-[#4A5B52] hover:text-[#1C2521]"
              }`}
            >
              <Sprout className="h-3.5 w-3.5" />
              Cuttings{propagations.length > 0 ? ` (${propagations.length})` : ""}
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToGarden}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#E6E2D8] bg-white px-3 text-xs font-semibold text-[#3C4A44] transition hover:bg-[#F3EFE6] active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Garden
          </button>
        </div>
      </section>

      {section === "lighting" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {garden.orchids.map((plant) => {
            const sp = getSpecies(plant.speciesId);
            const color =
              plant.stage === "bloom"
                ? getBloomColor(plant.speciesId, plant.revealedColorId)
                : null;
            const fit = lightFitLabel(plant);
            const badge = getPlantStatusBadge(plant);
            const isZooming = zoomingPlantId === plant.id;

            return (
              <article
                key={plant.id}
                className={`flex flex-col justify-between rounded-3xl border border-[#E6E2D8] p-3.5 shadow-xs transition-all duration-200 ${lightCardBackdrop(
                  plant.lightPosition,
                )} ${isZooming ? "scale-105 opacity-0" : ""}`}
              >
                {/* Tappable Orchid Preview -> opens plant in Garden */}
                <button
                  type="button"
                  onClick={() => triggerZoomSelect(plant.id)}
                  aria-label={`Open ${plant.nickname} (${sp.commonName}) in Garden`}
                  className="flex w-full items-center gap-3 rounded-2xl p-1 text-left transition hover:bg-white/60 active:scale-[0.99]"
                >
                  <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white/75 p-1">
                    <OrchidIllustration
                      silhouette={sp.silhouette}
                      stage={plant.stage}
                      stageProgress={plant.stageProgress}
                      health={plant.health}
                      lightPosition={plant.lightPosition}
                      issues={getPlantIssues(plant)}
                      revealedColor={color}
                      reducedMotion={garden.reducedMotion}
                      potId={plant.potId}
                      mountId={plant.mountId}
                      decorId={
                        plant.decorId ??
                        (plant.spotId ? garden.spotDecor?.[plant.spotId] : undefined)
                      }
                      facing={plant.facing}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1C2521]">
                      {plant.nickname}
                    </p>
                    <p className="truncate text-xs text-[#52605A]">{sp.commonName}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          fit.ideal
                            ? "bg-[#EAF4EE] text-[#265244]"
                            : "bg-[#FDF7E7] text-[#8E5D0E]"
                        }`}
                      >
                        {fit.text}
                      </span>
                      <span className="rounded-full border border-[#E6E2D8] bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[#52605A]">
                        {badge.label}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Simple Per-Plant Light Level Control */}
                <div className="mt-3 border-t border-[#ECE7DC] pt-2.5">
                  <p className="mb-1.5 text-[11px] font-medium text-[#52605A]">Light level</p>
                  <div
                    role="group"
                    aria-label={`Light level for ${plant.nickname}`}
                    className="grid grid-cols-3 gap-1.5"
                  >
                    {LIGHT_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = plant.lightPosition === opt.id;
                      const isIdeal = sp.idealLight === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeLight(plant.id, opt.id)}
                          className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold transition active:scale-95 ${
                            active
                              ? isIdeal
                                ? "border-[#2F5D50] bg-[#2F5D50] text-white shadow-xs"
                                : "border-[#C88A2B] bg-[#C88A2B] text-white shadow-xs"
                              : "border-[#E4DFD4] bg-white/90 text-[#4A5B52] hover:border-[#C5DBD0] hover:bg-[#F3F8F5]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {isConservatoryFull && (
            <div
              role="status"
              className="rounded-2xl border border-[#EEDCA8] bg-[#FDF9EC] px-4 py-3 text-xs leading-relaxed text-[#7D520D]"
            >
              <strong className="font-semibold">
                All {MAX_GARDEN_ORCHIDS} orchid spots are full.
              </strong>{" "}
              You can still root cuttings in the moss tray, and when you&apos;re ready to pot one
              (or adopt a new orchid), open any plant&apos;s{" "}
              <strong className="font-semibold">Details</strong> menu on the Garden screen to retire
              it and free up a spot. Your collection progress stays saved.
            </div>
          )}

          {isTrayFull && (
            <div
              role="status"
              className="rounded-2xl border border-[#E6E2D8] bg-[#FAF8F4] px-4 py-2.5 text-xs text-[#526059]"
            >
              Your propagation moss tray is full (4/4 cuttings). Pot a rooted cutting or stop one to
              start another.
            </div>
          )}

          {/* Active cuttings */}
          <div className="rounded-3xl border border-[#E6E2D8] bg-white/92 p-4">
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
                        <div className="mt-3 space-y-2">
                          <div className="flex flex-col gap-2 sm:flex-row">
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
                              disabled={isConservatoryFull}
                              onClick={() =>
                                onPotPropagation(cutting.id, potNicknameByCutting[cutting.id])
                              }
                              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#2C5E4F] px-4 text-xs font-medium text-white transition hover:bg-[#234B3F] disabled:cursor-not-allowed disabled:bg-[#D5D1C7] disabled:text-[#6B7570]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              {isConservatoryFull ? "No Orchid Spots" : "Pot New Orchid"}
                            </button>
                          </div>
                          {isConservatoryFull && (
                            <p className="text-[11px] font-medium text-[#8E5D0E]">
                              All {MAX_GARDEN_ORCHIDS} orchid spots are full — retire an orchid via
                              its Details menu on the Garden screen to pot this cutting.
                            </p>
                          )}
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
          <div className="rounded-3xl border border-[#E6E2D8] bg-white/92 p-4">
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
