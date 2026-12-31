"use client";

import { useEffect, useRef, useState } from "react";
import {
  Droplets,
  GripVertical,
  Lamp,
  Lock,
  Plus,
  Sparkles,
  Sprout,
  Sun,
} from "lucide-react";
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
  getPlantStatusBadge,
  MAX_GARDEN_ORCHIDS,
  type GardenState,
  type OrchidPlant,
} from "@/lib/orchid-sim";
import { OrchidIllustration } from "./orchid-illustration";

interface GreenhouseViewProps {
  garden: GardenState;
  bloomingCount: number;
  onPlaceOrchid: (plantId: string, spotId: string) => void;
  onStartPropagation: (parentPlantId: string) => void;
  onCarePropagation: (cuttingId: string) => void;
  onCancelPropagation: (cuttingId: string) => void;
  onPotPropagation: (cuttingId: string, nickname?: string) => void;
  onSelectOrchid: (plantId: string) => void;
  onAddOrchid: () => void;
  onOpenPollinate: () => void;
}

const LIGHT_TEXT: Record<LightPosition, string> = {
  bright: "Bright Light",
  indirect: "Indirect Light",
  shade: "Soft Shade",
};

function resolvePlantSpotId(plant: OrchidPlant, unlockedSpotIds: Set<string>): string {
  if (plant.spotId && unlockedSpotIds.has(plant.spotId)) {
    return plant.spotId;
  }
  if (plant.lightPosition === "shade" && unlockedSpotIds.has("fern-shelf")) {
    return "fern-shelf";
  }
  if (plant.lightPosition === "bright") {
    if (unlockedSpotIds.has("sunlit-glass")) return "sunlit-glass";
    if (unlockedSpotIds.has("amber-lamp")) return "amber-lamp";
  }
  return "east-sill";
}

function spotVisualBackdrop(spot: GreenhouseSpot): string {
  if (spot.kind === "lamp") {
    return "bg-gradient-to-b from-[#FDF3DE]/95 via-[#FBF7EC]/95 to-[#EFE6D2]/95";
  }
  if (spot.lightPosition === "bright") {
    return "bg-gradient-to-b from-[#FEF8E2]/95 via-[#FCFBF3]/95 to-[#EFECE1]/95";
  }
  if (spot.lightPosition === "shade") {
    return "bg-gradient-to-b from-[#E6F0EA]/95 via-[#F2F7F4]/95 to-[#E5ECE7]/95";
  }
  return "bg-gradient-to-b from-[#F5F8F4]/95 via-[#FAFBF8]/95 to-[#EEECE3]/95";
}

function shelfLedgeStyle(spot: GreenhouseSpot): string {
  if (spot.kind === "lamp") {
    return "from-[#B58958] via-[#9C7043] to-[#7F5831]";
  }
  if (spot.kind === "shelf") {
    return "from-[#A9825A] via-[#8F6A44] to-[#735232]";
  }
  return "from-[#E6DFD1] via-[#D5CCBC] to-[#BDB3A2]";
}

function lightFitLabel(plant: OrchidPlant, spotLight: LightPosition): {
  text: string;
  ideal: boolean;
} {
  const sp = getSpecies(plant.speciesId);
  if (sp.idealLight === spotLight) {
    return { text: "Ideal light", ideal: true };
  }
  return { text: `Prefers ${LIGHT_TEXT[sp.idealLight]}`, ideal: false };
}

interface DragState {
  plantId: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  active: boolean;
}

export function GreenhouseView({
  garden,
  bloomingCount,
  onPlaceOrchid,
  onStartPropagation,
  onCarePropagation,
  onCancelPropagation,
  onPotPropagation,
  onSelectOrchid,
  onAddOrchid,
  onOpenPollinate,
}: GreenhouseViewProps) {
  const [section, setSection] = useState<"shelves" | "propagation">("shelves");
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoveredSpotId, setHoveredSpotId] = useState<string | null>(null);
  const [zoomingPlantId, setZoomingPlantId] = useState<string | null>(null);
  const [potNicknameByCutting, setPotNicknameByCutting] = useState<Record<string, string>>({});
  const zoomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const unlockedSpotIds = new Set(garden.unlockedSpotIds ?? ["east-sill", "fern-shelf"]);
  const propagations = garden.propagations ?? [];
  const isConservatoryFull = garden.orchids.length >= MAX_GARDEN_ORCHIDS;
  const isTrayFull = propagations.length >= 4;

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
    }, 220);
  }

  function findSpotUnderPoint(clientX: number, clientY: number): string | null {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const spotEl = el.closest?.("[data-spot-id]") as HTMLElement | null;
      if (spotEl?.dataset.spotId && spotEl.dataset.spotUnlocked === "true") {
        return spotEl.dataset.spotId;
      }
    }
    return null;
  }

  function handleOrchidPointerDown(e: React.PointerEvent, plantId: string) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragState({
      plantId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      active: false,
    });
  }

  function handleOrchidPointerMove(e: React.PointerEvent) {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    const dist = Math.hypot(dx, dy);
    const active = dragState.active || dist > 10;

    setDragState((prev) =>
      prev
        ? {
            ...prev,
            currentX: e.clientX,
            currentY: e.clientY,
            active,
          }
        : null,
    );

    if (active) {
      setHoveredSpotId(findSpotUnderPoint(e.clientX, e.clientY));
    }
  }

  function handleOrchidPointerUp(e: React.PointerEvent, plantId: string) {
    if (!dragState) return;
    const wasDrag = dragState.active;
    const targetSpot = wasDrag ? findSpotUnderPoint(e.clientX, e.clientY) : null;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    setDragState(null);
    setHoveredSpotId(null);

    if (wasDrag) {
      if (targetSpot) {
        onPlaceOrchid(plantId, targetSpot);
      }
      return;
    }

    // Simple click/tap: zoom in to view this orchid full screen
    triggerZoomSelect(plantId);
  }

  function handleOrchidPointerCancel() {
    setDragState(null);
    setHoveredSpotId(null);
  }

  const draggedPlant = dragState?.active
    ? garden.orchids.find((o) => o.id === dragState.plantId) ?? null
    : null;
  const draggedSpecies = draggedPlant ? getSpecies(draggedPlant.speciesId) : null;
  const draggedColor =
    draggedPlant && draggedPlant.stage === "bloom"
      ? getBloomColor(draggedPlant.speciesId, draggedPlant.revealedColorId)
      : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-2 pt-2 pb-24">
      {/* Greenhouse Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1C2521]">
            Greenhouse{" "}
            <span className="font-mono text-sm font-normal text-[#617068]">
              ({garden.orchids.length}/{MAX_GARDEN_ORCHIDS})
            </span>
          </h2>
          <p className="text-xs text-[#617068]">
            Drag any orchid between locations, or tap an orchid to zoom in full screen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {bloomingCount >= 2 && (
            <button
              type="button"
              onClick={onOpenPollinate}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#DEC2D5] bg-[#F8EDF4] px-3 text-xs font-semibold text-[#7D3A69] transition hover:bg-[#F2DFEC] active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Pollinate
            </button>
          )}
          {!isConservatoryFull ? (
            <button
              type="button"
              onClick={onAddOrchid}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#CBE0D6] bg-[#EDF6F1] px-3 text-xs font-semibold text-[#2F5D50] transition hover:bg-[#DFEFE6] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Adopt
            </button>
          ) : (
            <span className="inline-flex min-h-[36px] items-center rounded-full border border-[#EEDCA8] bg-[#FDF9EC] px-3 text-xs font-semibold text-[#7D520D]">
              {MAX_GARDEN_ORCHIDS}/{MAX_GARDEN_ORCHIDS} spots full
            </span>
          )}
          <div
            role="tablist"
            aria-label="Greenhouse sections"
            className="inline-flex rounded-full border border-[#E6E2D8] bg-white/90 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === "shelves"}
              onClick={() => setSection("shelves")}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition ${
                section === "shelves"
                  ? "bg-[#2F5D50] text-white shadow-xs"
                  : "text-[#4A5B52] hover:text-[#1C2521]"
              }`}
            >
              Layout
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === "propagation"}
              onClick={() => setSection("propagation")}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition ${
                section === "propagation"
                  ? "bg-[#2F5D50] text-white shadow-xs"
                  : "text-[#4A5B52] hover:text-[#1C2521]"
              }`}
            >
              Cuttings{propagations.length > 0 ? ` (${propagations.length})` : ""}
            </button>
          </div>
        </div>
      </div>

      {section === "shelves" ? (
        <div className="flex flex-col gap-3.5">
          {GREENHOUSE_SPOTS.map((spot) => {
            const unlocked = unlockedSpotIds.has(spot.id);
            const placed = garden.orchids.filter(
              (o) => resolvePlantSpotId(o, unlockedSpotIds) === spot.id,
            );
            const spotDecorId = garden.spotDecor?.[spot.id];
            const spotDecor = getCosmeticById(spotDecorId);
            const isDropTarget = Boolean(dragState?.active && hoveredSpotId === spot.id && unlocked);

            if (!unlocked) {
              return (
                <section
                  key={spot.id}
                  data-spot-id={spot.id}
                  data-spot-unlocked="false"
                  className="flex flex-col justify-between rounded-3xl border border-dashed border-[#D6D1C6] bg-[#F5F2EB]/75 px-4 py-3.5 opacity-85"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#526059]">
                      <Lock className="h-3.5 w-3.5 text-[#7A847E]" />
                      {spot.name}
                    </span>
                    <span className="rounded-full bg-[#EAE6DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#526059]">
                      {LIGHT_TEXT[spot.lightPosition]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B7770]">{spot.description}</p>
                  <p className="mt-2.5 inline-flex self-start rounded-xl bg-white/80 px-3 py-1.5 text-[11px] font-medium text-[#46564D]">
                    Unlock: {spot.unlockLabel}
                  </p>
                </section>
              );
            }

            return (
              <section
                key={spot.id}
                data-spot-id={spot.id}
                data-spot-unlocked="true"
                aria-label={`${spot.name}, ${LIGHT_TEXT[spot.lightPosition]}`}
                className={`relative overflow-hidden rounded-3xl border transition-all duration-200 ${spotVisualBackdrop(spot)} ${
                  isDropTarget
                    ? "scale-[1.01] border-[#2F5D50] ring-2 ring-[#2F5D50]/35 shadow-md"
                    : dragState?.active
                      ? "border-[#2F5D50]/45 border-dashed"
                      : "border-[#E4DFD4] shadow-xs"
                }`}
              >
                {/* Location Header */}
                <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1">
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2521]">
                      {spot.kind === "lamp" ? (
                        <Lamp className="h-4 w-4 shrink-0 text-[#C98A2E]" />
                      ) : (
                        <Sun className="h-4 w-4 shrink-0 text-[#2F5D50]" />
                      )}
                      <span className="truncate">{spot.name}</span>
                    </h3>
                    <p className="text-[11px] text-[#617068]">
                      {spot.description}
                      {spotDecor && spotDecor.id !== "decor-none"
                        ? ` · Decor: ${spotDecor.name}`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#D8E5DD] bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-[#2F5D50]">
                    {LIGHT_TEXT[spot.lightPosition]}
                  </span>
                </div>

                {/* Visual Shelf Stage with Draggable Orchid Artwork */}
                <div className="relative px-3 pt-2 pb-1">
                  {placed.length > 0 ? (
                    <div className="flex flex-wrap items-end justify-start gap-2 sm:gap-3">
                      {placed.map((plant) => {
                        const sp = getSpecies(plant.speciesId);
                        const color =
                          plant.stage === "bloom"
                            ? getBloomColor(plant.speciesId, plant.revealedColorId)
                            : null;
                        const fit = lightFitLabel(plant, spot.lightPosition);
                        const badge = getPlantStatusBadge(plant);
                        const isBeingDragged = dragState?.active && dragState.plantId === plant.id;
                        const isZooming = zoomingPlantId === plant.id;

                        return (
                          <div
                            key={plant.id}
                            role="button"
                            tabIndex={0}
                            aria-label={`${plant.nickname} (${sp.commonName}), ${fit.text}. Press Enter to view full screen, or drag to another location.`}
                            onPointerDown={(e) => handleOrchidPointerDown(e, plant.id)}
                            onPointerMove={handleOrchidPointerMove}
                            onPointerUp={(e) => handleOrchidPointerUp(e, plant.id)}
                            onPointerCancel={handleOrchidPointerCancel}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                triggerZoomSelect(plant.id);
                              }
                            }}
                            style={{ touchAction: "none" }}
                            className={`group relative flex w-[132px] cursor-grab flex-col items-center rounded-2xl px-1.5 pt-1 pb-2 text-center select-none transition-all duration-200 active:cursor-grabbing sm:w-[146px] ${
                              isZooming
                                ? "z-20 scale-110 opacity-0"
                                : isBeingDragged
                                  ? "scale-95 opacity-30"
                                  : "hover:bg-white/60 hover:shadow-xs"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="absolute top-1.5 right-1.5 rounded-full bg-white/75 p-0.5 text-[#7A8880] opacity-65 transition group-hover:opacity-100"
                            >
                              <GripVertical className="h-3 w-3" />
                            </span>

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
                              decorId={plant.decorId ?? spotDecorId}
                              facing={plant.facing}
                              size="sm"
                            />

                            <div className="-mt-1 w-full rounded-xl border border-[#EAE5DA] bg-white/90 px-2 py-1 shadow-2xs backdrop-blur-xs">
                              <p className="truncate text-xs font-semibold text-[#1C2521]">
                                {plant.nickname}
                              </p>
                              <p
                                className={`truncate text-[10px] font-medium ${
                                  fit.ideal ? "text-[#2F5D50]" : "text-[#9A6512]"
                                }`}
                              >
                                {fit.text} · {badge.label}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex min-h-[104px] items-center justify-center rounded-2xl border border-dashed border-[#D8D3C6] bg-white/40 px-4 text-center">
                      <p className="text-xs font-medium text-[#6B7770]">
                        {isDropTarget
                          ? `Release to place on ${spot.name}`
                          : "Open space — drag any orchid here"}
                      </p>
                    </div>
                  )}

                  {isDropTarget && placed.length > 0 && (
                    <div className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-2xl bg-[#2F5D50]/12 backdrop-blur-[1px]">
                      <span className="rounded-full bg-[#2F5D50] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                        Drop on {spot.name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Visual Shelf / Sill Ledge */}
                <div
                  aria-hidden="true"
                  className={`h-3 w-full bg-gradient-to-b shadow-inner ${shelfLedgeStyle(spot)}`}
                />
              </section>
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
              <strong className="font-semibold">Check-Up</strong> menu on the Garden screen to
              retire it and free up a spot. Your collection progress stays saved.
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
                              its Check-Up menu on the Garden screen to pot this cutting.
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

      {/* Floating Drag Ghost following pointer */}
      {dragState?.active && draggedPlant && draggedSpecies && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
          style={{ left: dragState.currentX, top: dragState.currentY }}
        >
          <div className="flex flex-col items-center rounded-2xl border border-[#2F5D50]/35 bg-white/90 px-2.5 py-1.5 backdrop-blur-md">
            <OrchidIllustration
              silhouette={draggedSpecies.silhouette}
              stage={draggedPlant.stage}
              stageProgress={draggedPlant.stageProgress}
              health={draggedPlant.health}
              lightPosition={draggedPlant.lightPosition}
              issues={getPlantIssues(draggedPlant)}
              revealedColor={draggedColor}
              reducedMotion
              potId={draggedPlant.potId}
              mountId={draggedPlant.mountId}
              decorId={draggedPlant.decorId}
              facing={draggedPlant.facing}
              size="sm"
            />
            <span className="-mt-1 text-[11px] font-semibold text-[#1C2521]">
              {draggedPlant.nickname}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
