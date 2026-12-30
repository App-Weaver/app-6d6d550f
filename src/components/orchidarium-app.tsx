"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudOff,
  Droplets,
  Flower2,
  Leaf,
  LogIn,
  Plus,
  Shovel,
  SlidersHorizontal,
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
      return "border-[#E3C6DA] bg-[#F8EDF4]/90 text-[#7D3A69]";
    case "thriving":
      return "border-[#C6DFD3] bg-[#EAF5EF]/90 text-[#265244]";
    case "attention":
      return "border-[#EBD6A0] bg-[#FDF7E7]/90 text-[#8E5D0E]";
    case "warning":
      return "border-[#E8BFB3] bg-[#FDF1EE]/90 text-[#A43C29]";
    case "resting":
      return "border-[#D6DDD9] bg-[#EFF3F1]/90 text-[#4A5A53]";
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

  const [feedback, setFeedback] = useState<{
    text: string;
    tone: "positive" | "caution" | "neutral";
  } | null>(null);
  const [activeEffect, setActiveEffect] = useState<CareActionType | null>(null);
  const [awaySummary, setAwaySummary] = useState<AwaySummary | null>(null);
  const [discoveryQueue, setDiscoveryQueue] = useState<BloomDiscoveryEvent[]>([]);
  const [showDiagnosis, setShowDiagnosis] = useState(false);
  const [showVitalsDrawer, setShowVitalsDrawer] = useState(false);
  const [showSwitcherMenu, setShowSwitcherMenu] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(1);
  const [syncState, setSyncState] = useState<"local" | "syncing" | "synced" | "offline">(
    canSyncCloud ? "syncing" : "local",
  );

  // Swipe gesture state
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const pointerStartTime = useRef<number>(0);
  const dragLocked = useRef<"horizontal" | "vertical" | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const effectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingActivityRef = useRef({ careActions: 0, blooms: 0, newDiscoveries: 0 });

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

  const showToast = useCallback(
    (text: string, tone: "positive" | "caution" | "neutral") => {
      setFeedback({ text, tone });
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback((prev) => (prev?.text === text ? null : prev));
      }, 4500);
    },
    [],
  );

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
      showToast(result.feedback, result.tone);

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
    [currentPlant.id, garden, onboardingStep, persistGarden, showToast],
  );

  function handleAdopt(speciesId: string, nickname?: string) {
    const { garden: nextGarden, plant, error } = adoptOrchid(garden, speciesId, nickname);
    if (error || !plant) {
      showToast(error || "Could not adopt orchid.", "caution");
      return;
    }
    setGarden(nextGarden);
    setSelectedIndex(nextGarden.orchids.length - 1);
    setActiveTab("garden");
    showToast(
      `Welcomed ${plant.nickname} to your conservatory! Its bloom color will be a surprise.`,
      "positive",
    );
    persistGarden(nextGarden);
  }

  function handleRetire(plantId: string) {
    const nextGarden = retireOrchid(garden, plantId);
    setGarden(nextGarden);
    setSelectedIndex(0);
    showToast("Plant retired gently. Your unlocked species and collection remain intact.", "neutral");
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

  function onStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointerStartX.current = e.clientX;
    pointerStartY.current = e.clientY;
    pointerStartTime.current = Date.now();
    dragLocked.current = null;
  }

  function onStagePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    const dy = e.clientY - pointerStartY.current;

    if (dragLocked.current === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dragLocked.current = "horizontal";
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if capture is unsupported
        }
      } else {
        dragLocked.current = "vertical";
        return;
      }
    }

    if (dragLocked.current !== "horizontal") return;

    const atStart = safeIndex === 0 && dx > 0;
    const atEnd = safeIndex === garden.orchids.length - 1 && dx < 0;
    const resistantDx = atStart || atEnd ? dx * 0.28 : dx;
    setDragOffsetPx(resistantDx);
  }

  function finishStageDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    const elapsedMs = Math.max(1, Date.now() - pointerStartTime.current);
    const velocity = dx / elapsedMs;
    const wasHorizontal = dragLocked.current === "horizontal";

    pointerStartX.current = null;
    pointerStartY.current = null;
    dragLocked.current = null;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    setIsDragging(false);
    setDragOffsetPx(0);

    if (!wasHorizontal || garden.orchids.length <= 1) return;

    const stageWidth = stageRef.current?.clientWidth || 360;
    const threshold = Math.min(96, stageWidth * 0.22);
    const isFlick = Math.abs(velocity) > 0.35 && Math.abs(dx) > 24;

    if ((dx < -threshold || (isFlick && dx < 0)) && safeIndex < garden.orchids.length - 1) {
      setSelectedIndex(safeIndex + 1);
      setFeedback(null);
    } else if ((dx > threshold || (isFlick && dx > 0)) && safeIndex > 0) {
      setSelectedIndex(safeIndex - 1);
      setFeedback(null);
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
      {/* Whisper-quiet Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2D8]/80 bg-[#F8F6F1]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#2F5D50] text-white shadow-xs">
              <Flower2 className="h-3.5 w-3.5" />
            </span>
            <h1 className="text-sm font-semibold tracking-tight text-[#1C2521]">Orchidarium</h1>
            <span className="hidden text-[11px] text-[#6B7872] sm:inline">
              · {discoveredCount} blooms · {unlockedCount} species
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={garden.reducedMotion}
              title="Toggle reduced motion for plant animations"
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                garden.reducedMotion
                  ? "border-[#2F5D50] bg-[#EAF4EE] text-[#2F5D50]"
                  : "border-[#E2DDD1] bg-white/80 text-[#52605A] hover:bg-white"
              }`}
            >
              {garden.reducedMotion ? "Motion Off" : "Motion On"}
            </button>

            {activeUser ? (
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4E4DC] bg-[#EDF6F1] px-2.5 py-1 text-[11px] font-medium text-[#2F5D50]"
                  title={`Signed in as ${activeUser.email}`}
                >
                  {syncState === "offline" ? (
                    <CloudOff className="h-3 w-3 text-[#A87114]" />
                  ) : (
                    <Cloud className="h-3 w-3" />
                  )}
                  {syncState === "syncing"
                    ? "Saving"
                    : syncState === "offline"
                      ? "Local"
                      : "Synced"}
                </span>
                {!hubSession && (
                  <SignOutButton className="rounded-full border border-[#E2DDD1] bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#52605A] transition hover:bg-white hover:text-[#1C2521]" />
                )}
              </div>
            ) : authConfigured || isHubEmbedded ? (
              <Link
                href="/auth"
                className="inline-flex items-center gap-1 rounded-full border border-[#2F5D50]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2F5D50] transition hover:bg-[#EDF6F1]"
              >
                <LogIn className="h-3 w-3" />
                Sign in
              </Link>
            ) : (
              <span className="rounded-full border border-[#E2DDD1] bg-white/80 px-2.5 py-1 text-[11px] text-[#52605A]">
                Local
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`mx-auto flex w-full flex-1 flex-col ${
          activeTab === "garden" ? "max-w-2xl px-3 pt-2 pb-40" : "max-w-2xl px-4 pt-3 pb-24"
        }`}
      >
        {!hydrated ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[#52605A]">
            Opening conservatory…
          </div>
        ) : activeTab === "garden" ? (
          <div className="relative flex flex-1 flex-col items-center justify-between">
            {/* Compact Onboarding Pill */}
            {!garden.onboardingCompleted && (
              <div className="animate-notice-in mb-2 w-full max-w-lg rounded-2xl border border-[#CBE0D6] bg-[#EDF6F1]/95 px-3.5 py-2.5 text-xs text-[#1E4036] shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="leading-snug">
                    <strong className="font-semibold">
                      {onboardingStep === 1 ? "Step 1/2: " : "Step 2/2: "}
                    </strong>
                    {onboardingStep === 1
                      ? "Tap Water below to tend your first Moth Orchid."
                      : "Steady care grows Leaves → Spike → Buds → Bloom to reveal a surprise color!"}
                  </p>
                  <button
                    type="button"
                    onClick={finishOnboarding}
                    className="shrink-0 rounded-full bg-[#2F5D50] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#254B40]"
                  >
                    {onboardingStep === 2 ? "Done" : "Skip"}
                  </button>
                </div>
              </div>
            )}

            {/* Top Floating Plant Identity + Switcher Trigger */}
            <div className="flex w-full max-w-lg items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => setShowSwitcherMenu((v) => !v)}
                className="group flex items-center gap-2 rounded-2xl border border-[#E6E2D8]/80 bg-white/80 py-1 pr-3 pl-1.5 text-left shadow-xs backdrop-blur-xs transition hover:bg-white"
              >
                <OrchidIllustration
                  silhouette={currentSpecies.silhouette}
                  stage={currentPlant.stage}
                  stageProgress={currentPlant.stageProgress}
                  health={currentPlant.health}
                  lightPosition={currentPlant.lightPosition}
                  issues={currentIssues}
                  revealedColor={revealedColor}
                  reducedMotion
                  size="xs"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="max-w-[150px] truncate text-sm font-semibold text-[#1C2521]">
                      {currentPlant.nickname}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#52605A] transition-transform ${
                        showSwitcherMenu ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-[#52605A]">
                    {currentSpecies.name} · Day {Math.max(1, Math.floor(currentPlant.ageDays) + 1)}
                    {garden.orchids.length > 1
                      ? ` · ${safeIndex + 1}/${garden.orchids.length}`
                      : ""}
                  </p>
                </div>
              </button>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-xs backdrop-blur-xs ${badgeClasses(
                  currentBadge.tone,
                )}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${dotColor(currentBadge.tone)}`} />
                {currentBadge.label}
              </span>
            </div>

            {/* Expandable Conservatory Bench Switcher Menu (with Orchid Artwork!) */}
            {showSwitcherMenu && (
              <div className="animate-notice-in mt-2 w-full max-w-lg rounded-3xl border border-[#E6E2D8] bg-white/95 p-3 shadow-lg backdrop-blur-md">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold tracking-wide text-[#52605A] uppercase">
                    Your Conservatory ({garden.orchids.length}/{MAX_GARDEN_ORCHIDS})
                  </span>
                  {garden.orchids.length < MAX_GARDEN_ORCHIDS && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowSwitcherMenu(false);
                        setActiveTab("catalog");
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EDF6F1] px-2.5 py-1 text-[11px] font-semibold text-[#2F5D50] transition hover:bg-[#DFEFE6]"
                    >
                      <Plus className="h-3 w-3" />
                      Add orchid
                    </button>
                  )}
                </div>
                <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                  {garden.orchids.map((plant, idx) => {
                    const sp = getSpecies(plant.speciesId);
                    const badge = getPlantStatusBadge(plant);
                    const pIssues = getPlantIssues(plant);
                    const pColor =
                      plant.stage === "bloom"
                        ? getBloomColor(plant.speciesId, plant.revealedColorId)
                        : null;
                    const selected = idx === safeIndex;

                    return (
                      <button
                        key={plant.id}
                        type="button"
                        onClick={() => {
                          setSelectedIndex(idx);
                          setShowSwitcherMenu(false);
                          setFeedback(null);
                        }}
                        className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                          selected
                            ? "border-[#2F5D50] bg-[#EDF6F1] shadow-xs"
                            : "border-[#EAE6DD] bg-[#FCFBF8] hover:border-[#C6D8CF] hover:bg-white"
                        }`}
                      >
                        <OrchidIllustration
                          silhouette={sp.silhouette}
                          stage={plant.stage}
                          stageProgress={plant.stageProgress}
                          health={plant.health}
                          lightPosition={plant.lightPosition}
                          issues={pIssues}
                          revealedColor={pColor}
                          reducedMotion
                          size="sm"
                        />
                        <span className="mt-1 w-full truncate text-xs font-semibold text-[#1C2521]">
                          {plant.nickname}
                        </span>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#52605A]">
                          <span className={`h-1.5 w-1.5 rounded-full ${dotColor(badge.tone)}`} />
                          {badge.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* HERO ORCHID ARTWORK STAGE — Open, sunlit, unboxed, finger-tracking carousel */}
            <section
              ref={stageRef}
              aria-label="Current orchid artwork"
              onPointerDown={onStagePointerDown}
              onPointerMove={onStagePointerMove}
              onPointerUp={finishStageDrag}
              onPointerCancel={finishStageDrag}
              className={`relative flex w-full flex-1 touch-pan-y flex-col items-center justify-center overflow-hidden py-2 select-none ${
                garden.orchids.length > 1
                  ? isDragging
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : ""
              }`}
            >
              {garden.orchids.length > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous orchid"
                  className="absolute left-1 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E2D8]/90 bg-white/75 text-[#1C2521] shadow-xs backdrop-blur-xs transition hover:bg-white active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <div className="w-full overflow-hidden">
                <div
                  className="flex w-full will-change-transform"
                  style={{
                    transform: `translate3d(calc(${-safeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
                    transition:
                      isDragging || garden.reducedMotion
                        ? "none"
                        : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {garden.orchids.map((plant, idx) => {
                    const sp = getSpecies(plant.speciesId);
                    const pIssues = getPlantIssues(plant);
                    const pColor =
                      plant.stage === "bloom"
                        ? getBloomColor(plant.speciesId, plant.revealedColorId)
                        : null;
                    const isCurrent = idx === safeIndex;

                    return (
                      <div
                        key={plant.id}
                        aria-hidden={!isCurrent}
                        className="flex w-full shrink-0 items-center justify-center"
                      >
                        <OrchidIllustration
                          silhouette={sp.silhouette}
                          stage={plant.stage}
                          stageProgress={plant.stageProgress}
                          health={plant.health}
                          lightPosition={plant.lightPosition}
                          issues={pIssues}
                          revealedColor={pColor}
                          activeEffect={isCurrent ? activeEffect : null}
                          reducedMotion={garden.reducedMotion || !isCurrent}
                          size="hero"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {garden.orchids.length > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next orchid"
                  className="absolute right-1 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E2D8]/90 bg-white/75 text-[#1C2521] shadow-xs backdrop-blur-xs transition hover:bg-white active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {/* Subtle Bloom / Lifecycle Caption right below the pot */}
              <div className="mt-1 flex flex-col items-center gap-1.5 text-center">
                {currentPlant.stage === "bloom" && revealedColor ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#E3C6DA] bg-white/85 px-3 py-1 text-xs font-medium text-[#70345D] shadow-xs backdrop-blur-xs">
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: revealedColor.petal }}
                    />
                    {revealedColor.name} · ~{Math.max(1, Math.ceil(currentPlant.bloomDaysRemaining))}d left
                  </span>
                ) : (
                  <div className="flex items-center gap-2 rounded-full border border-[#E6E2D8]/80 bg-white/75 px-3 py-1 text-[11px] text-[#52605A] backdrop-blur-xs">
                    <span className="font-semibold text-[#1C2521]">
                      {STAGE_LABELS[currentPlant.stage]}
                    </span>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E3DED3]">
                      <div
                        className="h-full rounded-full bg-[#2F5D50] transition-all duration-500"
                        style={{ width: `${Math.max(10, currentPlant.stageProgress)}%` }}
                      />
                    </div>
                    <span className="font-mono">{Math.round(currentPlant.stageProgress)}%</span>
                  </div>
                )}

                {/* Carousel Dots */}
                {garden.orchids.length > 1 && (
                  <div className="flex items-center gap-1.5 pt-0.5" aria-label="Orchid pagination">
                    {garden.orchids.map((plant, idx) => (
                      <button
                        key={plant.id}
                        type="button"
                        aria-label={`Select ${plant.nickname}`}
                        onClick={() => {
                          setSelectedIndex(idx);
                          setFeedback(null);
                        }}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === safeIndex
                            ? "w-5 bg-[#2F5D50]"
                            : "w-1.5 bg-[#CFCAC0] hover:bg-[#9BA59F]"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : activeTab === "catalog" ? (
          <CatalogView
            garden={garden}
            reducedMotion={garden.reducedMotion}
            onAdopt={handleAdopt}
          />
        ) : (
          <CollectionView
            garden={garden}
            reducedMotion={garden.reducedMotion}
            onQuickAdopt={(speciesId) => handleAdopt(speciesId)}
          />
        )}
      </main>

      {/* Tucked-Away Floating Care Controls (Garden tab only) */}
      {hydrated && activeTab === "garden" && (
        <div className="pointer-events-none fixed right-0 bottom-16 left-0 z-30 px-3">
          <div className="pointer-events-auto mx-auto flex max-w-md flex-col items-center gap-2">
            {/* Ephemeral Care Toast */}
            {feedback && (
              <div
                role="status"
                className={`animate-notice-in w-full rounded-2xl border px-3.5 py-2 text-center text-xs font-medium shadow-md backdrop-blur-md ${
                  feedback.tone === "caution"
                    ? "border-[#EEDCA8] bg-[#FDF9EC]/95 text-[#7D520D]"
                    : feedback.tone === "positive"
                      ? "border-[#CBE0D6] bg-[#EDF6F1]/95 text-[#214A3D]"
                      : "border-[#E6E2D8] bg-white/95 text-[#3C4A44]"
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Collapsible Vitals, Lifecycle & Light Drawer */}
            {showVitalsDrawer && (
              <div className="animate-notice-in w-full rounded-3xl border border-[#E6E2D8] bg-white/95 p-3.5 shadow-xl backdrop-blur-md">
                {/* Light Selector */}
                <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-[#F8F6F1] p-1.5">
                  <span className="flex items-center gap-1.5 pl-2 text-xs font-medium text-[#52605A]">
                    <Sun className="h-3.5 w-3.5 text-[#C88A2B]" />
                    Window Light
                  </span>
                  <div className="flex gap-1">
                    {(["shade", "indirect", "bright"] as LightPosition[]).map((pos) => {
                      const active = currentPlant.lightPosition === pos;
                      return (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => handleCare("light", pos)}
                          className={`rounded-xl px-2.5 py-1 text-xs font-semibold capitalize transition ${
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

                {/* 4 Vital Meters */}
                <div className="grid grid-cols-4 gap-2 text-center">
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
                      className={`rounded-xl border px-2 py-1.5 ${
                        stat.alert
                          ? "border-[#E9C4B8] bg-[#FDF4F1]"
                          : "border-[#EEEAE0] bg-[#FCFBF8]"
                      }`}
                    >
                      <div className="text-[10px] font-medium text-[#52605A]">{stat.label}</div>
                      <div className="font-mono text-xs font-semibold text-[#1C2521]">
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

                {/* Lifecycle Stepper */}
                {currentPlant.stage !== "resting" && (
                  <div className="mt-3 grid grid-cols-4 gap-1.5">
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
            )}

            {/* Sleek Floating Care Pill Dock */}
            <div className="flex items-center gap-1 rounded-full border border-[#E2DDD1] bg-white/92 p-1.5 shadow-lg backdrop-blur-md">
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
                    aria-label={cooling ? `${btn.label} ready in ${secs}s` : btn.label}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                      cooling
                        ? "cursor-not-allowed bg-[#F3F0E8] text-[#8E9893]"
                        : "bg-[#F8F6F1] text-[#1C2521] hover:bg-[#EAF4EE]"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${cooling ? "text-[#A0AAA4]" : btn.accent}`} />
                    <span className="hidden sm:inline">{cooling ? `${secs}s` : btn.label}</span>
                    {cooling && <span className="font-mono text-[10px] sm:hidden">{secs}s</span>}
                  </button>
                );
              })}

              <span className="mx-0.5 h-5 w-px bg-[#E6E2D8]" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setShowVitalsDrawer((v) => !v)}
                aria-expanded={showVitalsDrawer}
                aria-label="Toggle vitals and window light"
                className={`flex items-center gap-1 rounded-full px-2.5 py-2 text-xs font-semibold transition active:scale-95 ${
                  showVitalsDrawer
                    ? "bg-[#2F5D50] text-white"
                    : "bg-[#F8F6F1] text-[#52605A] hover:bg-[#EDE9DF]"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {showVitalsDrawer ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowDiagnosis(true)}
                aria-label="Orchid check-up and diagnosis"
                className={`flex items-center justify-center rounded-full p-2 transition active:scale-95 ${
                  currentIssues.length > 0
                    ? "bg-[#FDF1EE] text-[#A43C29] hover:bg-[#FCE4DD]"
                    : "bg-[#F8F6F1] text-[#52605A] hover:bg-[#EDE9DF]"
                }`}
              >
                <Stethoscope className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Tab Navigation */}
      <nav
        aria-label="Primary"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E6E2D8]/90 bg-[#FCFBF8]/95 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-xl grid-cols-3 px-2 py-1.5">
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
                onClick={() => {
                  setActiveTab(tab.id);
                  setShowSwitcherMenu(false);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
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
        <AwaySummaryModal
          summary={awaySummary}
          orchids={garden.orchids}
          onClose={() => setAwaySummary(null)}
        />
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
