"use client";

import { useState } from "react";
import { Camera, Check, Lock, Palette, Sparkles } from "lucide-react";
import { getBloomColor, getSpecies } from "@/lib/orchid-catalog";
import {
  COSMETIC_CATALOG,
  GREENHOUSE_SPOTS,
  type CosmeticCategory,
} from "@/lib/orchid-session";
import { getPlantIssues, type GardenState } from "@/lib/orchid-sim";
import { OrchidIllustration } from "./orchid-illustration";

interface StudioViewProps {
  garden: GardenState;
  activeOrchidId: string;
  onEquipPlantCosmetic: (plantId: string, cosmeticId: string) => void;
  onEquipSpotDecor: (spotId: string, cosmeticId: string) => void;
  onCreatePortrait: (plantId: string) => void;
}

const CATEGORY_LABELS: Record<CosmeticCategory, string> = {
  pot: "Pots",
  mount: "Mounts",
  decor: "Garden Decor",
};

function formatDate(ts: number): string {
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

export function StudioView({
  garden,
  activeOrchidId,
  onEquipPlantCosmetic,
  onEquipSpotDecor,
  onCreatePortrait,
}: StudioViewProps) {
  const [tab, setTab] = useState<"cosmetics" | "portraits">("cosmetics");
  const [category, setCategory] = useState<CosmeticCategory>("pot");
  const [selectedPlantId, setSelectedPlantId] = useState<string>(activeOrchidId);
  const [selectedSpotId, setSelectedSpotId] = useState<string>("east-sill");

  const selectedPlant =
    garden.orchids.find((o) => o.id === selectedPlantId) ?? garden.orchids[0];
  const selectedSpecies = getSpecies(selectedPlant.speciesId);
  const selectedColor = selectedPlant.revealedColorId
    ? getBloomColor(selectedPlant.speciesId, selectedPlant.revealedColorId)
    : null;

  const unlockedCosmetics = new Set(
    garden.unlockedCosmeticIds ?? ["pot-terracotta", "mount-none", "decor-none"],
  );
  const unlockedSpots = GREENHOUSE_SPOTS.filter((s) =>
    (garden.unlockedSpotIds ?? ["east-sill", "fern-shelf"]).includes(s.id),
  );

  const itemsInCategory = COSMETIC_CATALOG.filter((item) => item.category === category);
  const portraits = garden.portraits ?? [];
  const bloomingOrchids = garden.orchids.filter(
    (o) => o.stage === "bloom" && Boolean(o.revealedColorId),
  );

  const activeCosmeticForCategory =
    category === "pot"
      ? selectedPlant.potId ?? "pot-terracotta"
      : category === "mount"
        ? selectedPlant.mountId ?? "mount-none"
        : selectedPlant.decorId ?? "decor-none";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-4 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1C2521]">Studio</h2>
          <p className="text-xs text-[#617068]">
            Purely visual pots, mounts &amp; decor, plus your collected bloom portrait cards.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Studio sections"
          className="inline-flex rounded-full border border-[#E6E2D8] bg-white/85 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "cosmetics"}
            onClick={() => setTab("cosmetics")}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition ${
              tab === "cosmetics"
                ? "bg-[#2C5E4F] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            Cosmetics
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "portraits"}
            onClick={() => setTab("portraits")}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition ${
              tab === "portraits"
                ? "bg-[#2C5E4F] text-white shadow-xs"
                : "text-[#4A5B52] hover:text-[#1C2521]"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Portraits ({portraits.length})
          </button>
        </div>
      </div>

      {tab === "cosmetics" ? (
        <div className="flex flex-col gap-3.5">
          {/* Live plant preview + target selector */}
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-[#E6E2D8] bg-white/92 p-4 sm:flex-row">
            <OrchidIllustration
              silhouette={selectedSpecies.silhouette}
              stage={selectedPlant.stage}
              stageProgress={selectedPlant.stageProgress}
              health={selectedPlant.health}
              lightPosition={selectedPlant.lightPosition}
              issues={getPlantIssues(selectedPlant)}
              revealedColor={selectedColor}
              reducedMotion={garden.reducedMotion}
              potId={selectedPlant.potId}
              mountId={selectedPlant.mountId}
              decorId={selectedPlant.decorId}
              facing={selectedPlant.facing}
              size="md"
            />
            <div className="flex w-full flex-1 flex-col gap-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#617068]">
                  Styling Orchid
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {garden.orchids.map((plant) => {
                    const active = plant.id === selectedPlant.id;
                    return (
                      <button
                        key={plant.id}
                        type="button"
                        onClick={() => setSelectedPlantId(plant.id)}
                        className={`min-h-[36px] rounded-full border px-3 text-xs font-medium transition ${
                          active
                            ? "border-[#2C5E4F] bg-[#2C5E4F] text-white"
                            : "border-[#E6E2D8] bg-[#FAF8F4] text-[#1C2521] hover:border-[#2C5E4F]/50"
                        }`}
                      >
                        {plant.nickname}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-[#617068]">
                Swap earned items anytime at no cost. Cosmetics are purely visual and never change
                plant health, care, or bloom color odds.
              </p>
            </div>
          </div>

          {/* Category pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(["pot", "mount", "decor"] as CosmeticCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[40px] rounded-full border px-4 text-xs font-medium transition ${
                    category === cat
                      ? "border-[#2C5E4F] bg-[#2C5E4F] text-white"
                      : "border-[#E6E2D8] bg-white/90 text-[#4A5B52] hover:border-[#2C5E4F]/40"
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            {category === "decor" && unlockedSpots.length > 0 && (
              <label className="flex items-center gap-1.5 text-[11px] text-[#526059]">
                <span>Shelf spot:</span>
                <select
                  value={selectedSpotId}
                  onChange={(e) => setSelectedSpotId(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-[#E6E2D8] bg-white px-2.5 text-xs text-[#1C2521]"
                >
                  {unlockedSpots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {/* Cosmetic items grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            {itemsInCategory.map((item) => {
              const unlocked = unlockedCosmetics.has(item.id);
              const isEquippedOnPlant = activeCosmeticForCategory === item.id;
              const isEquippedOnSpot =
                category === "decor" && (garden.spotDecor?.[selectedSpotId] ?? "decor-none") === item.id;

              if (!unlocked) {
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-dashed border-[#D6D1C6] bg-[#F5F2EB]/85 p-4"
                  >
                    <div className="flex items-start gap-3">
                      {/* Silhouette preview */}
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3DFD5] text-[#7D857F]"
                      >
                        <Lock className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#526059]">{item.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#758079]">Locked silhouette</p>
                      </div>
                    </div>
                    <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-[11px] font-medium text-[#46564D]">
                      Unlock: {item.unlockLabel}
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white/95 p-4 transition ${
                    isEquippedOnPlant ? "border-[#2C5E4F] ring-1 ring-[#2C5E4F]/20" : "border-[#E6E2D8]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className="h-12 w-12 shrink-0 rounded-2xl border border-black/5 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${item.accentColor} 0%, ${item.primaryColor} 55%, ${item.secondaryColor} 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C2521]">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#617068]">{item.description}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onEquipPlantCosmetic(selectedPlant.id, item.id)}
                      className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium transition active:scale-[0.98] ${
                        isEquippedOnPlant
                          ? "bg-[#EEF4F0] text-[#2C5E4F]"
                          : "bg-[#2C5E4F] text-white hover:bg-[#234B3F]"
                      }`}
                    >
                      {isEquippedOnPlant ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> On {selectedPlant.nickname}
                        </>
                      ) : (
                        <>Apply to {selectedPlant.nickname}</>
                      )}
                    </button>

                    {category === "decor" && unlockedSpots.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onEquipSpotDecor(selectedSpotId, item.id)}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border px-3 text-xs font-medium transition ${
                          isEquippedOnSpot
                            ? "border-[#2C5E4F] bg-[#EEF4F0] text-[#2C5E4F]"
                            : "border-[#E6E2D8] bg-[#FAF8F4] text-[#3C5045] hover:border-[#2C5E4F]"
                        }`}
                      >
                        {isEquippedOnSpot ? "On Spot" : "Place on Spot"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Quick capture strip for currently blooming plants */}
          <div className="rounded-2xl border border-[#E6E2D8] bg-white/92 p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2521]">
              <Sparkles className="h-4 w-4 text-[#C98A2E]" />
              Capture a Bloom Portrait
            </h3>
            {bloomingOrchids.length === 0 ? (
              <p className="mt-1 text-xs text-[#617068]">
                Whenever one of your orchids opens into bloom, you can save a close-up portrait
                card right here or from the garden stage.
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
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2C5E4F] px-3.5 text-xs font-medium text-white transition hover:bg-[#234B3F] active:scale-[0.98]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Portrait of {plant.nickname} ({col?.name ?? sp.commonName})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Portrait Gallery */}
          {portraits.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C8] bg-white/70 p-8 text-center">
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
                        reducedMotion={garden.reducedMotion}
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
                        Discovered {formatDate(card.discoveredAt)}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
