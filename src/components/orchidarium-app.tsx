"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Droplets,
  Flower2,
  Leaf,
  LogIn,
  Plus,
  Shovel,
  Sparkles,
  Sprout,
  Stethoscope,
  Sun,
  Wind,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { CatalogView } from "@/components/catalog-view";
import { CollectionView } from "@/components/collection-view";
import { OrchidIllustration } from "@/components/orchid-illustration";
import {
  AwaySummaryModal,
  BloomDiscoveryModal,
  DiagnosisModal,
} from "@/components/orchid-modals";
import {
  getBloomColor,
  getSpecies,
  getUnlockedSpeciesIds,
  type LightPosition,
  type OrchidLifecycleStage,
} from "@/lib/orchid-catalog";
import {
  adoptOrchid,
  applyCareAction,
  createInitialGardenState,
  getActionCooldownRemainingMs,
  getLightRelation,
  getPlantIssues,
  getPlantStatusBadge,
  MAX_GARDEN_ORCHIDS,
  retireOrchid,
  sanitizeGardenState,
  simulateGardenToNow,
  type AwaySummary,
  type BloomDiscoveryEvent,
  type CareActionType,
  type GardenState,
  type PlantStatusBadge,
} from "@/lib/orchid-sim";
import {
  hasHubApiBackend,
  type GameProgressReport,
  type HubAuthSession,
} from "@/lib/hub-bridge";

const LOCAL_STORAGE_KEY = "orchidarium_garden_v1";

type TabId = "garden" | "catalog" | "collection";

export interface OrchidariumUser {
  id: string;
  name: string;
  email: string;
}

interface OrchidariumAppProps {
  initialUser?: OrchidariumUser | null;
  authConfigured?: boolean;
  hubSession?: HubAuthSession | null;
  isHubEmbedded?: boolean;
  onReportHubProgress?: (report: GameProgressReport) => void;
}

const STAGE_ORDER: OrchidLifecycleStage[] = ["leaves", "spike", "bud", "bloom"];
const STAGE_LABELS: Record<OrchidLifecycleStage, string> = {
  leaves: "Leaves",
  spike: "Spike",
  bud: "Buds",
  bloom: "Bloom",
  resting: "Resting",
};

function badgeClasses(tone: PlantStatusBadge["tone"]): string {
  switch (tone) {
    case "bloom":
      return "border-[#E3C6DA] bg-[#F8EDF4] text-[#7D3A69]";
    case "thriving":
      return "border-[#C6DFD3] bg-[#EAF5EF] text-[#265244]";
    case "attention":
      return "border-[#EBD6A0] bg-[#FDF7E7] text-[#8E5D0E]";
    case "warning":
      return "border-[#E8BFB3] bg-[#FDF1EE] text-[#A43C29]";
    case "resting":
      return "border-[#D6DDD9] bg-[#EFF3F1] text-[#4A5A53]";
  }
}

function dotColor(tone: PlantStatusBadge["tone"]): string {
  switch (tone) {
    case "bloom":
      return "bg-[#9E4E86]";
    case "thriving":
      return "bg-[#2F5D50]";
    case "attention":
      return "bg-[#C88A2B]";
    case "warning":
      return "bg-[#C24B36]";
    case "resting":
      return "bg-[#7A8C84]";
  }
}

export function OrchidariumApp({
  initialUser = null,
  authConfigured = false,
  hubSession = null,
  isHubEmbedded = false,
  onReportHubProgress,
}: OrchidariumAppProps) {
  const activeUser = useMemo<OrchidariumUser | null>(() => {
    if (hubSession?.user) {
      return {
        id: hubSession.user.id,
        name: hubSession.user.name || hubSession.user.email,
        email: hubSession.user.email,
      };
    }
    return initialUser;
  }, [hubSession, initialUser]);

  const canSyncCloud = Boolean(activeUser && hasHubApiBackend());

  const [garden, setGarden] = useState<GardenState>(() => createInitialGardenState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("garden");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [feedback, setFeedback] = useState<{ text: string; tone: "positive" | "caution" | "neutral" } | null>(null);
  const [activeEffect, setActiveEffect] = useState<CareActionType | null>(null);
  const [awaySummary, setAwaySummary] = useState<AwaySummary | null>(null);
  const [discoveryQueue, setDiscoveryQueue] = useState<BloomDiscoveryEvent[]>([]);
  const [showDiagnosis, setShowDiagnosis] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(1);
  const [syncState, setSyncState] = useState<"local" | "syncing" | "synced" | "offline">(
    canSyncCloud ? "syncing" : "local",
  );

  // Swipe gesture state
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const effectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingActivityRef = useRef({ careActions: 0, blooms: 0, newDiscoveries: 0 });

  // Clamp selected index whenever orchids list changes
  const safeIndex = Math.min(selectedIndex, Math.max(0, garden.orchids.length - 1));
  const currentPlant = garden.orchids[safeIndex] ?? garden.orchids[0];
  const currentSpecies = getSpecies(currentPlant.speciesId);
  const currentIssues = useMemo(() => getPlantIssues(currentPlant), [currentPlant]);
  const currentBadge = useMemo(() => getPlantStatusBadge(currentPlant), [currentPlant]);
  const revealedColor = useMemo(
    () =>
      currentPlant.stage === "bloom"
        ? getBloomColor(currentPlant.speciesId, currentPlant.revealedColorId)
        : null,
    [currentPlant.speciesId, currentPlant.revealedColorId, currentPlant.stage],
  );

  // Persist to localStorage & debounced cloud sync
  const persistGarden = useCallback(
    (
      nextGarden: GardenState,
      activityDelta?: { careActions?: number; blooms?: number; newDiscoveries?: number },
    ) => {
      try {
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextGarden));
      } catch {
        // Ignore storage quota errors
      }

      if (activityDelta) {
        pendingActivityRef.current.careActions += activityDelta.careActions ?? 0;
        pendingActivityRef.current.blooms += activityDelta.blooms ?? 0;
        pendingActivityRef.current.newDiscoveries += activityDelta.newDiscoveries ?? 0;

        if (onReportHubProgress && (activityDelta.careActions || activityDelta.blooms)) {
          const today = new Date().toISOString().slice(0, 10);
          onReportHubProgress({
            date: today,
            status: nextGarden.totalBlooms > 0 ? "solved" : "in-progress",
            summaryNote: `${nextGarden.totalBlooms} blooms · ${Object.values(nextGarden.discoveredVariants).reduce((s, l) => s + l.length, 0)} colors`,
            metrics: {
              score: nextGarden.totalBlooms * 100 + nextGarden.totalCareActions * 5,
              moves: nextGarden.totalCareActions,
            },
            updatedAt: new Date().toISOString(),
          });
        }
      }

      if (!canSyncCloud) {
        setSyncState("local");
        return;
      }

      setSyncState("syncing");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const deltaToSend = { ...pendingActivityRef.current };
        pendingActivityRef.current = { careActions: 0, blooms: 0, newDiscoveries: 0 };

        void fetch("/api/garden", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ garden: nextGarden, activityDelta: deltaToSend }),
        })
          .then((res) => {
            setSyncState(res.ok ? "synced" : "offline");
          })
          .catch(() => {
            setSyncState("offline");
          });
      }, 450);
    },
    [canSyncCloud, onReportHubProgress],
  );

  // Initial load from localStorage + cloud sync
  useEffect(() => {
    let active = true;

    async function hydrateGarden() {
      const now = Date.now();
      let localGarden: GardenState | null = null;

      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = sanitizeGardenState(JSON.parse(raw), now);
          const sim = simulateGardenToNow(parsed, now, { generateAwaySummary: true });
          localGarden = sim.garden;
          if (!active) return;
          setGarden(sim.garden);
          if (sim.awaySummary) setAwaySummary(sim.awaySummary);
          if (sim.discoveries.length > 0) setDiscoveryQueue((q) => [...q, ...sim.discoveries]);
        } else {
          const initial = createInitialGardenState(now);
          localGarden = initial;
          if (!active) return;
          setGarden(initial);
        }
      } catch {
        const initial = createInitialGardenState(now);
        localGarden = initial;
        if (!active) return;
        setGarden(initial);
      }

      setHydrated(true);

      if (!canSyncCloud) return;

      setSyncState("syncing");
      try {
        const res = await fetch("/api/garden", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setSyncState("offline");
          return;
        }
        const data = (await res.json()) as {
          existed: boolean;
          garden: GardenState;
          awaySummary: AwaySummary | null;
          discoveries: BloomDiscoveryEvent[];
        };
        if (!active) return;

        if (data.existed) {
          const sanitized = sanitizeGardenState(data.garden, Date.now());
          setGarden(sanitized);
          try {
            window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sanitized));
          } catch {
            // ignore
          }
          if (data.awaySummary) setAwaySummary(data.awaySummary);
          if (Array.isArray(data.discoveries) && data.discoveries.length > 0) {
            setDiscoveryQueue((q) => [...q, ...data.discoveries]);
          }
          setSyncState("synced");
        } else if (localGarden) {
          const putRes = await fetch("/api/garden", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ garden: localGarden }),
          });
          if (active) setSyncState(putRes.ok ? "synced" : "offline");
        }
      } catch {
        if (active) setSyncState("offline");
      }
    }

    void Promise.resolve().then(hydrateGarden);

    return () => {
      active = false;
    };
  }, [canSyncCloud]);

  // 1s clock for cooldown countdowns + 30s gentle simulation tick
  useEffect(() => {
    const secInterval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const simInterval = setInterval(() => {
      setGarden((prev) => {
        const { garden: next, discoveries } = simulateGardenToNow(prev, Date.now(), {
          generateAwaySummary: false,
        });
        if (discoveries.length > 0) {
          setDiscoveryQueue((q) => [...q, ...discoveries]);
        }
        return next;
      });
    }, 30_000);

    return () => {
      clearInterval(secInterval);
      clearInterval(simInterval);
    };
  }, []);

  // Keyboard arrow navigation for carousel
  const goPrev = useCallback(() => {
    setSelectedIndex((i) => (i <= 0 ? Math.max(0, garden.orchids.length - 1) : i - 1));
    setFeedback(null);
  }, [garden.orchids.length]);

  const goNext = useCallback(() => {
    setSelectedIndex((i) => (i >= garden.orchids.length - 1 ? 0 : i + 1));
    setFeedback(null);
  }, [garden.orchids.length]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (activeTab !== "garden" || showDiagnosis || awaySummary || discoveryQueue.length > 0) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, awaySummary, discoveryQueue.length, goNext, goPrev, showDiagnosis]);

  const handleCare = useCallback(
    (action: CareActionType, lightPosition?: LightPosition) => {
      const now = Date.now();
      const result = applyCareAction(garden, currentPlant.id, action, { lightPosition, now });
      setNowMs(now);
      setFeedback({ text: result.feedback, tone: result.tone });

      if (!result.ok) return;

      const nextGarden = result.garden;
      if (!nextGarden.onboardingCompleted && onboardingStep === 1) {
        setOnboardingStep(2);
      }

      setGarden(nextGarden);
      setActiveEffect(action);
      if (effectTimeoutRef.current) clearTimeout(effectTimeoutRef.current);
      effectTimeoutRef.current = setTimeout(() => setActiveEffect(null), 950);

      if (result.discovery) {
        setDiscoveryQueue((q) => [...q, result.discovery!]);
      }

      persistGarden(nextGarden, {
        careActions: 1,
        blooms: result.discovery ? 1 : 0,
        newDiscoveries: result.discovery?.isNewColor ? 1 : 0,
      });
    },
    [currentPlant.id, garden, onboardingStep, persistGarden],
  );

  function handleAdopt(speciesId: string, nickname?: string) {
    const { garden: nextGarden, plant, error } = adoptOrchid(garden, speciesId, nickname);
    if (error || !plant) {
      setFeedback({ text: error || "Could not adopt orchid.", tone: "caution" });
      return;
    }
    setGarden(nextGarden);
    setSelectedIndex(nextGarden.orchids.length - 1);
    setActiveTab("garden");
    setFeedback({
      text: `Welcomed ${plant.nickname} to your conservatory! Its bloom color will be a surprise.`,
      tone: "positive",
    });
    persistGarden(nextGarden);
  }

  function handleRetire(plantId: string) {
    const nextGarden = retireOrchid(garden, plantId);
    setGarden(nextGarden);
    setSelectedIndex(0);
    setFeedback({
      text: "Plant retired gently. Your unlocked species and collection remain intact.",
      tone: "neutral",
    });
    persistGarden(nextGarden);
  }

  function toggleReducedMotion() {
    const nextGarden = { ...garden, reducedMotion: !garden.reducedMotion, updatedAt: Date.now() };
    setGarden(nextGarden);
    persistGarden(nextGarden);
  }

  function finishOnboarding() {
    const nextGarden = { ...garden, onboardingCompleted: true, updatedAt: Date.now() };
    setGarden(nextGarden);
    persistGarden(nextGarden);
  }

  // Pointer swipe handlers
  function onStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    pointerStartX.current = e.clientX;
    pointerStartY.current = e.clientY;
  }

  function onStagePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    const dy = e.clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;

    if (garden.orchids.length <= 1) return;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  const unlockedCount = getUnlockedSpeciesIds(garden.totalBlooms).length;
  const discoveredCount = Object.values(garden.discoveredVariants).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const activeDiscovery = discoveryQueue[0] ?? null;

  const lightRel = getLightRelation(currentPlant.lightPosition, currentSpecies.idealLight);

  return (
    <div
      className={`flex min-h-screen flex-col bg-[#F8F6F1] text-[#1C2521] ${
        garden.reducedMotion ? "reduced-motion-enabled" : ""
      }`}
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2D8] bg-[#F8F6F1]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2F5D50] text-white shadow-xs">
              <Flower2 className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-base leading-tight font-semibold tracking-tight text-[#1C2521]">
                Orchidarium
              </h1>
              <p className="text-[11px] text-[#52605A]">
                {discoveredCount} bloom{discoveredCount === 1 ? "" : "s"} collected · {unlockedCount} species
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={garden.reducedMotion}
              title="Toggle reduced motion for plant animations"
              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                garden.reducedMotion
                  ? "border-[#2F5D50] bg-[#EAF4EE] text-[#2F5D50]"
                  : "border-[#DDD7C9] bg-white text-[#52605A] hover:bg-[#F1EDE4]"
              }`}
            >
              {garden.reducedMotion ? "Motion: Off" : "Motion: On"}
            </button>

            {activeUser ? (
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4E4DC] bg-[#EDF6F1] px-2 py-1 text-[11px] font-medium text-[#2F5D50]"
                  title={`Signed in as ${activeUser.email}`}
                >
                  {syncState === "offline" ? (
                    <CloudOff className="h-3 w-3 text-[#A87114]" />
                  ) : (
                    <Cloud className="h-3 w-3" />
                  )}
                  {syncState === "syncing" ? "Saving…" : syncState === "offline" ? "Local" : "Synced"}
                </span>
                {!hubSession && (
                  <SignOutButton className="rounded-lg border border-[#DDD7C9] bg-white px-2 py-1 text-[11px] font-medium text-[#52605A] transition hover:bg-[#F1EDE4] hover:text-[#1C2521]" />
                )}
              </div>
            ) : authConfigured || isHubEmbedded ? (
              <Link
                href="/auth"
                className="inline-flex items-center gap-1 rounded-lg border border-[#2F5D50]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2F5D50] transition hover:bg-[#EDF6F1]"
              >
                <LogIn className="h-3 w-3" />
                Sign in
              </Link>
            ) : (
              <span className="rounded-lg border border-[#DDD7C9] bg-white px-2 py-1 text-[11px] text-[#52605A]">
                Saved locally
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-3 pb-24">
        {!hydrated ? (
          <div className="flex h-72 items-center justify-center text-sm text-[#52605A]">
            Opening conservatory…
          </div>
        ) : activeTab === "garden" ? (
          <div className="space-y-3.5">
            {/* Gentle 2-step Onboarding Banner */}
            {!garden.onboardingCompleted && (
              <div className="animate-notice-in rounded-2xl border border-[#CBE0D6] bg-[#EDF6F1] p-3.5 text-xs text-[#1E4036]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {onboardingStep === 1
                        ? "Step 1 of 2 — Meet your first orchid"
                        : "Step 2 of 2 — Growing toward bloom"}
                    </p>
                    <p className="mt-0.5 leading-relaxed text-[#2F5548]">
                      {onboardingStep === 1
                        ? "Tap Water below to give your Moth Orchid its first drink. Each orchid has its own moisture, light, humidity, and nutrient needs."
                        : "Steady care moves your orchid from Leaves → Spike → Buds → Bloom. Every bloom reveals a surprise color and unlocks new species!"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={finishOnboarding}
                    className="shrink-0 rounded-lg bg-[#2F5D50] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#254B40]"
                  >
                    {onboardingStep === 2 ? "Got it!" : "Skip"}
                  </button>
                </div>
              </div>
            )}

            {/* At-a-glance Plant Switcher Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {garden.orchids.map((plant, idx) => {
                const badge = getPlantStatusBadge(plant);
                const selected = idx === safeIndex;
                return (
                  <button
                    key={plant.id}
                    type="button"
                    onClick={() => {
                      setSelectedIndex(idx);
                      setFeedback(null);
                    }}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
                      selected
                        ? "border-[#2F5D50] bg-[#2F5D50] font-semibold text-white shadow-xs"
                        : "border-[#E2DDD1] bg-white text-[#1C2521] hover:bg-[#F3EFE6]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        selected ? "bg-[#A7E0C4]" : dotColor(badge.tone)
                      }`}
                    />
                    <span className="max-w-[110px] truncate">{plant.nickname}</span>
                    <span
                      className={`text-[10px] ${
                        selected ? "text-white/85" : "text-[#52605A]"
                      }`}
                    >
                      {badge.label}
                    </span>
                  </button>
                );
              })}

              {garden.orchids.length < MAX_GARDEN_ORCHIDS && (
                <button
                  type="button"
                  onClick={() => setActiveTab("catalog")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[#BFCAC4] bg-[#F2F6F3] px-3 py-1.5 text-xs font-medium text-[#2F5D50] transition hover:bg-[#E4EFE9]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add orchid
                </button>
              )}
            </div>

            {/* Swipeable Orchid Stage Card */}
            <section
              aria-label="Current orchid"
              onPointerDown={onStagePointerDown}
              onPointerUp={onStagePointerUp}
              className="relative touch-pan-y overflow-hidden rounded-3xl border border-[#E6E2D8] bg-white p-4 shadow-xs"
            >
              {/* Plant Title + Status Badge */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#1C2521]">
                      {currentPlant.nickname}
                    </h2>
                    {garden.orchids.length > 1 && (
                      <span className="font-mono text-[11px] text-[#6B7872]">
                        {safeIndex + 1}/{garden.orchids.length}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#52605A]">
                    {currentSpecies.name} · Day {Math.max(1, Math.floor(currentPlant.ageDays) + 1)}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClasses(
                    currentBadge.tone,
                  )}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${dotColor(currentBadge.tone)}`} />
                  {currentBadge.label}
                </span>
              </div>

              {/* Carousel Stage with Prev/Next Controls */}
              <div className="relative my-1 flex items-center justify-center">
                {garden.orchids.length > 1 && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous orchid"
                    className="absolute left-0 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E2D8] bg-[#FCFBF8]/90 text-[#1C2521] shadow-xs transition hover:bg-[#F0ECE2] active:scale-95"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                <OrchidIllustration
                  silhouette={currentSpecies.silhouette}
                  stage={currentPlant.stage}
                  stageProgress={currentPlant.stageProgress}
                  health={currentPlant.health}
                  lightPosition={currentPlant.lightPosition}
                  issues={currentIssues}
                  revealedColor={revealedColor}
                  activeEffect={activeEffect}
                  reducedMotion={garden.reducedMotion}
                  size="lg"
                />

                {garden.orchids.length > 1 && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next orchid"
                    className="absolute right-0 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E2D8] bg-[#FCFBF8]/90 text-[#1C2521] shadow-xs transition hover:bg-[#F0ECE2] active:scale-95"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Revealed bloom badge (only shown when actually in bloom!) */}
              {currentPlant.stage === "bloom" && revealedColor ? (
                <div className="mb-3 flex items-center justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#E3C6DA] bg-[#FBF4F9] px-3 py-1 text-xs font-medium text-[#70345D]">
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: revealedColor.petal }}
                    />
                    {revealedColor.name} · ~{Math.max(1, Math.ceil(currentPlant.bloomDaysRemaining))}d of bloom left
                  </span>
                </div>
              ) : (
                <p className="mb-3 text-center text-xs text-[#52605A]">{currentBadge.shortHint}</p>
              )}

              {/* Lifecycle Progress Stepper */}
              <div className="rounded-2xl bg-[#F8F6F1] p-3">
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-[#1C2521]">
                    Stage: <strong>{STAGE_LABELS[currentPlant.stage]}</strong>
                  </span>
                  <span className="font-mono text-[#52605A]">
                    {currentPlant.stage === "bloom"
                      ? "In full flower"
                      : `${Math.round(currentPlant.stageProgress)}%`}
                  </span>
                </div>

                {currentPlant.stage === "resting" ? (
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E3DED3]">
                    <div
                      className="h-full rounded-full bg-[#6C8278] transition-all duration-500"
                      style={{ width: `${currentPlant.stageProgress}%` }}
                    />
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {STAGE_ORDER.map((st, i) => {
                      const currentIdx = STAGE_ORDER.indexOf(currentPlant.stage);
                      const fill =
                        i < currentIdx
                          ? 100
                          : i === currentIdx
                            ? Math.max(12, currentPlant.stageProgress)
                            : 0;
                      return (
                        <div key={st}>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E3DED3]">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                st === "bloom" ? "bg-[#9E4E86]" : "bg-[#2F5D50]"
                              }`}
                              style={{ width: `${fill}%` }}
                            />
                          </div>
                          <div
                            className={`mt-1 text-center text-[10px] ${
                              i === currentIdx ? "font-semibold text-[#1C2521]" : "text-[#6B7872]"
                            }`}
                          >
                            {STAGE_LABELS[st]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* At-a-glance Vital Meters */}
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {[
                  {
                    label: "Health",
                    value: Math.round(currentPlant.health),
                    alert: currentPlant.health < 48,
                    bar: "bg-[#2F5D50]",
                  },
                  {
                    label: "Moisture",
                    value: Math.round(currentPlant.moisture),
                    alert:
                      currentIssues.includes("thirsty") || currentIssues.includes("overwatered"),
                    bar: "bg-[#3B8296]",
                  },
                  {
                    label: "Humidity",
                    value: Math.round(currentPlant.humidity),
                    alert: currentIssues.includes("low_humidity"),
                    bar: "bg-[#5B93A4]",
                  },
                  {
                    label: "Nutrients",
                    value: Math.round(currentPlant.nutrients),
                    alert: currentIssues.includes("low_nutrients"),
                    bar: "bg-[#C88A2B]",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-xl border px-2 py-2 ${
                      stat.alert
                        ? "border-[#E9C4B8] bg-[#FDF4F1]"
                        : "border-[#EEEAE0] bg-[#FCFBF8]"
                    }`}
                  >
                    <div className="text-[10px] font-medium text-[#52605A]">{stat.label}</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#1C2521]">
                      {stat.value}%
                    </div>
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#E6E2D8]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          stat.alert ? "bg-[#C24B36]" : stat.bar
                        }`}
                        style={{ width: `${stat.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Plain-Language Care Feedback */}
            {feedback && (
              <div
                role="status"
                className={`animate-notice-in rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
                  feedback.tone === "caution"
                    ? "border-[#EEDCA8] bg-[#FDF9EC] text-[#7D520D]"
                    : feedback.tone === "positive"
                      ? "border-[#CBE0D6] bg-[#EDF6F1] text-[#214A3D]"
                      : "border-[#E6E2D8] bg-white text-[#3C4A44]"
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* One-Handed Care Action Dock */}
            <section
              aria-label="Care actions"
              className="rounded-3xl border border-[#E6E2D8] bg-white p-3.5 shadow-xs"
            >
              {/* Light Position 3-way Selector */}
              <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-[#F8F6F1] p-1.5">
                <span className="flex items-center gap-1.5 pl-2 text-xs font-medium text-[#52605A]">
                  <Sun className="h-3.5 w-3.5 text-[#C88A2B]" />
                  Light
                </span>
                <div className="flex gap-1">
                  {(["shade", "indirect", "bright"] as LightPosition[]).map((pos) => {
                    const active = currentPlant.lightPosition === pos;
                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => handleCare("light", pos)}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold capitalize transition ${
                          active
                            ? lightRel === "ideal"
                              ? "bg-[#2F5D50] text-white shadow-xs"
                              : "bg-[#C88A2B] text-white shadow-xs"
                            : "text-[#52605A] hover:bg-[#EDE9DF]"
                        }`}
                      >
                        {pos}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Care Buttons */}
              <div className="grid grid-cols-5 gap-2">
                {(
                  [
                    { id: "water", label: "Water", icon: Droplets, accent: "text-[#2D6E82]" },
                    { id: "mist", label: "Mist", icon: Wind, accent: "text-[#427D8F]" },
                    { id: "feed", label: "Feed", icon: Sparkles, accent: "text-[#B57B1B]" },
                    { id: "repot", label: "Repot", icon: Shovel, accent: "text-[#7A543E]" },
                  ] as const
                ).map((btn) => {
                  const Icon = btn.icon;
                  const remMs = getActionCooldownRemainingMs(currentPlant, btn.id, nowMs);
                  const cooling = remMs > 0;
                  const secs = Math.ceil(remMs / 1000);
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      disabled={cooling}
                      onClick={() => handleCare(btn.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 text-xs font-semibold transition active:scale-[0.96] ${
                        cooling
                          ? "cursor-not-allowed border-[#ECE8DF] bg-[#F7F5EF] text-[#8E9893]"
                          : "border-[#E6E2D8] bg-[#FCFBF8] text-[#1C2521] hover:border-[#C6D8CF] hover:bg-[#F2F8F5]"
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${cooling ? "text-[#A0AAA4]" : btn.accent}`} />
                      <span>{cooling ? `${secs}s` : btn.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowDiagnosis(true)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 text-xs font-semibold transition active:scale-[0.96] ${
                    currentIssues.length > 0
                      ? "border-[#E8BFB3] bg-[#FDF1EE] text-[#A43C29] hover:bg-[#FCE6E0]"
                      : "border-[#E6E2D8] bg-[#FCFBF8] text-[#1C2521] hover:bg-[#F2F8F5]"
                  }`}
                >
                  <Stethoscope className="h-4 w-4" />
                  <span>Check</span>
                </button>
              </div>
            </section>
          </div>
        ) : activeTab === "catalog" ? (
          <CatalogView garden={garden} onAdopt={handleAdopt} />
        ) : (
          <CollectionView
            garden={garden}
            onQuickAdopt={(speciesId) => handleAdopt(speciesId)}
          />
        )}
      </main>

      {/* Bottom Tab Navigation (One-Handed Mobile First) */}
      <nav
        aria-label="Primary"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E6E2D8] bg-[#FCFBF8]/95 backdrop-blur-xs"
      >
        <div className="mx-auto grid max-w-xl grid-cols-3 px-2 py-2">
          {(
            [
              { id: "garden", label: "Garden", icon: Sprout },
              { id: "catalog", label: "Catalog", icon: Leaf },
              { id: "collection", label: "Collection", icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-xs font-semibold transition ${
                  active ? "bg-[#EAF4EE] text-[#2F5D50]" : "text-[#52605A] hover:text-[#1C2521]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {awaySummary && (
        <AwaySummaryModal summary={awaySummary} onClose={() => setAwaySummary(null)} />
      )}

      {activeDiscovery && !awaySummary && (
        <BloomDiscoveryModal
          discovery={activeDiscovery}
          reducedMotion={garden.reducedMotion}
          onClose={() => setDiscoveryQueue((q) => q.slice(1))}
          onOpenCollection={() => {
            setDiscoveryQueue((q) => q.slice(1));
            setActiveTab("collection");
          }}
        />
      )}

      {showDiagnosis && (
        <DiagnosisModal
          plant={currentPlant}
          canUseApi={hasHubApiBackend()}
          onClose={() => setShowDiagnosis(false)}
          onRetire={handleRetire}
        />
      )}
    </div>
  );
}
