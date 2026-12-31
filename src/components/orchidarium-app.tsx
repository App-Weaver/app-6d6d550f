"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Droplets,
  Flower2,
  Lamp,
  Leaf,
  LogIn,
  Moon,
  Palette,
  Plus,
  RotateCw,
  Scissors,
  Shovel,
  Sparkles,
  Sprout,
  Stethoscope,
  Sun,
  Wind,
  X,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { CatalogView } from "@/components/catalog-view";
import { CollectionView } from "@/components/collection-view";
import { GreenhouseView } from "@/components/greenhouse-view";
import { OrchidIllustration } from "@/components/orchid-illustration";
import {
  AwaySummaryModal,
  BloomDiscoveryModal,
  CrossPollinateModal,
  DiagnosisModal,
  SessionRewardModal,
} from "@/components/orchid-modals";
import { StudioView } from "@/components/studio-view";
import { getAmbientLightingTheme, getTimeOfDayPhase } from "@/lib/ambient-lighting";
import {
  cancelPropagation,
  careForPropagation,
  createBloomPortrait,
  equipPlantCosmetic,
  equipSpotDecor,
  getGreenhouseSpotById,
  performTidyUp,
  placeOrchidOnSpot,
  potPropagation,
  startPropagation,
  syncSessionUnlocks,
  TIDY_UP_LABELS,
  type CosmeticItem,
  type GreenhouseSpot,
  type TidyUpActionType,
} from "@/lib/orchid-session";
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
  crossPollinateOrchids,
  getActionCooldownRemainingMs,
  getBloomingOrchids,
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

type TabId = "garden" | "greenhouse" | "studio" | "catalog" | "collection";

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
  const [activeEffect, setActiveEffect] = useState<CareActionType | TidyUpActionType | null>(null);
  const [awaySummary, setAwaySummary] = useState<AwaySummary | null>(null);
  const [discoveryQueue, setDiscoveryQueue] = useState<BloomDiscoveryEvent[]>([]);
  const [sessionReward, setSessionReward] = useState<{
    title: string;
    subtitle: string;
    cosmetic?: CosmeticItem | null;
    spot?: GreenhouseSpot | null;
  } | null>(null);
  const [showDiagnosis, setShowDiagnosis] = useState(false);
  const [showPollinate, setShowPollinate] = useState(false);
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
      if (showSwitcherMenu) {
        if (e.key === "Escape") {
          e.preventDefault();
          setShowSwitcherMenu(false);
        }
        return;
      }
      if (
        showDiagnosis ||
        showPollinate ||
        sessionReward ||
        awaySummary ||
        discoveryQueue.length > 0
      ) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "1") {
        setActiveTab("garden");
        setShowSwitcherMenu(false);
        return;
      }
      if (e.key === "2") {
        setActiveTab("greenhouse");
        setShowSwitcherMenu(false);
        return;
      }
      if (e.key === "3") {
        setActiveTab("studio");
        setShowSwitcherMenu(false);
        return;
      }
      if (e.key === "4") {
        setActiveTab("catalog");
        setShowSwitcherMenu(false);
        return;
      }
      if (e.key === "5") {
        setActiveTab("collection");
        setShowSwitcherMenu(false);
        return;
      }
      if (activeTab !== "garden") return;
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
  }, [
    activeTab,
    awaySummary,
    discoveryQueue.length,
    goNext,
    goPrev,
    showDiagnosis,
    showPollinate,
    sessionReward,
    showSwitcherMenu,
  ]);

  const handleCare = useCallback(
    (action: CareActionType, lightPosition?: LightPosition) => {
      const now = Date.now();
      const result = applyCareAction(garden, currentPlant.id, action, { lightPosition, now });
      setNowMs(now);
      showToast(result.feedback, result.tone);

      if (!result.ok) return;

      const synced = syncSessionUnlocks(result.garden);
      const nextGarden = synced.garden;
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
      if (synced.newlyUnlockedCosmetics.length > 0) {
        const unlocked = synced.newlyUnlockedCosmetics[0];
        setSessionReward({
          title: "Cosmetic Earned",
          subtitle: unlocked.unlockLabel,
          cosmetic: unlocked,
        });
      } else if (synced.newlyUnlockedSpots.length > 0) {
        const spot = synced.newlyUnlockedSpots[0];
        setSessionReward({
          title: "Greenhouse Spot Unlocked",
          subtitle: spot.unlockLabel,
          spot,
        });
      }

      persistGarden(nextGarden, {
        careActions: 1,
        blooms: result.discovery ? 1 : 0,
        newDiscoveries: result.discovery?.isNewColor ? 1 : 0,
      });
    },
    [currentPlant.id, garden, onboardingStep, persistGarden, showToast],
  );

  function announceSessionRewards(
    newlyUnlockedCosmetics: CosmeticItem[],
    newlyUnlockedSpots: GreenhouseSpot[],
  ) {
    if (newlyUnlockedCosmetics.length > 0) {
      const unlocked = newlyUnlockedCosmetics[0];
      setSessionReward({
        title: "Cosmetic Earned",
        subtitle: unlocked.unlockLabel,
        cosmetic: unlocked,
      });
    } else if (newlyUnlockedSpots.length > 0) {
      const spot = newlyUnlockedSpots[0];
      setSessionReward({
        title: "Greenhouse Spot Unlocked",
        subtitle: spot.unlockLabel,
        spot,
      });
    }
  }

  function handleTidyUp(action: TidyUpActionType) {
    const res = performTidyUp(garden, currentPlant.id, action);
    setGarden(res.garden);
    setActiveEffect(action);
    if (effectTimeoutRef.current) clearTimeout(effectTimeoutRef.current);
    effectTimeoutRef.current = setTimeout(() => setActiveEffect(null), 950);
    showToast(res.feedback, "positive");
    announceSessionRewards(res.newlyUnlockedCosmetics, res.newlyUnlockedSpots);
    persistGarden(res.garden);
  }

  function handlePlaceOrchid(plantId: string, spotId: string) {
    const res = placeOrchidOnSpot(garden, plantId, spotId);
    if (res.error) {
      showToast(res.error, "caution");
      return;
    }
    const spot = getGreenhouseSpotById(spotId);
    setGarden(res.garden);
    showToast(`Moved gently to ${spot.name} (${spot.lightPosition} light).`, "positive");
    persistGarden(res.garden);
  }

  function handleStartPropagation(parentPlantId: string) {
    const res = startPropagation(garden, parentPlantId);
    if (res.error || !res.cutting) {
      showToast(res.error || "Could not start cutting.", "caution");
      return;
    }
    setGarden(res.garden);
    showToast("Cutting tucked into damp moss — parent orchid stays completely intact.", "positive");
    persistGarden(res.garden);
  }

  function handleCarePropagation(cuttingId: string) {
    const res = careForPropagation(garden, cuttingId);
    setGarden(res.garden);
    showToast(res.feedback, "positive");
    persistGarden(res.garden);
  }

  function handleCancelPropagation(cuttingId: string) {
    const next = cancelPropagation(garden, cuttingId);
    setGarden(next);
    showToast("Cutting cleared from the moss tray.", "neutral");
    persistGarden(next);
  }

  function handlePotPropagation(cuttingId: string, nickname?: string) {
    const res = potPropagation(garden, cuttingId, MAX_GARDEN_ORCHIDS, nickname);
    if (res.error || !res.plant) {
      showToast(res.error || "Could not pot cutting.", "caution");
      return;
    }
    setGarden(res.garden);
    setSelectedIndex(res.garden.orchids.length - 1);
    setActiveTab("garden");
    showToast(
      `Potted ${res.plant.nickname}! Already sending up a young flower spike.`,
      "positive",
    );
    announceSessionRewards(res.newlyUnlockedCosmetics, res.newlyUnlockedSpots);
    persistGarden(res.garden);
  }

  function handleCreatePortrait(plantId: string) {
    const res = createBloomPortrait(garden, plantId);
    if (res.error || !res.portrait) {
      showToast(res.error || "Could not save portrait.", "caution");
      return;
    }
    setGarden(res.garden);
    showToast("Bloom portrait card saved to your Studio gallery.", "positive");
    announceSessionRewards(res.newlyUnlockedCosmetics, res.newlyUnlockedSpots);
    persistGarden(res.garden);
  }

  function handleEquipPlantCosmetic(plantId: string, cosmeticId: string) {
    const res = equipPlantCosmetic(garden, plantId, cosmeticId);
    if (res.error) {
      showToast(res.error, "caution");
      return;
    }
    setGarden(res.garden);
    showToast("Style updated in place.", "positive");
    persistGarden(res.garden);
  }

  function handleEquipSpotDecor(spotId: string, cosmeticId: string) {
    const res = equipSpotDecor(garden, spotId, cosmeticId);
    if (res.error) {
      showToast(res.error, "caution");
      return;
    }
    setGarden(res.garden);
    showToast("Greenhouse spot decor updated.", "positive");
    persistGarden(res.garden);
  }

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

  function handlePollinate(parentAId: string, parentBId: string, nickname?: string) {
    const { garden: nextGarden, seedling, error } = crossPollinateOrchids(
      garden,
      parentAId,
      parentBId,
      nickname,
    );
    if (error || !seedling) {
      showToast(error || "Could not cross-pollinate these orchids.", "caution");
      return;
    }
    setGarden(nextGarden);
    setSelectedIndex(nextGarden.orchids.length - 1);
    setActiveTab("garden");
    showToast(
      `Planted ${seedling.nickname}! Care for it to reveal its surprise bloom color.`,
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
  const bloomingOrchids = useMemo(() => getBloomingOrchids(garden), [garden]);
  const ambientLighting = useMemo(
    () => getAmbientLightingTheme(getTimeOfDayPhase(nowMs), currentPlant.lightPosition),
    [nowMs, currentPlant.lightPosition],
  );

  return (
    <div
      className={`relative isolate flex min-h-screen flex-col text-[#1C2521] ${
        garden.reducedMotion ? "reduced-motion-enabled" : ""
      }`}
    >
      {/* Full-Screen Ambient Time-of-Day Conservatory Lighting Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-all duration-1000"
        style={{ background: ambientLighting.pageBackground }}
      >
        <div
          className="absolute inset-0 transition-all duration-1000"
          style={{ background: ambientLighting.stageGlow }}
        />
        <div
          className="absolute -top-24 left-1/2 h-[145vh] w-[min(92vw,34rem)] transition-all duration-1000"
          style={{
            opacity: ambientLighting.beamOpacity,
            transform: `translateX(-50%) rotate(${ambientLighting.beamAngleDeg}deg)`,
          }}
        >
          <div
            className={`h-full w-full blur-3xl ${garden.reducedMotion ? "" : "ambient-sunbeam"}`}
            style={{ background: ambientLighting.beamGradient }}
          />
        </div>
      </div>

      {/* Whisper-quiet Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2D8]/60 bg-white/55 backdrop-blur-md">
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
          activeTab === "garden" ? "max-w-2xl px-3 pt-2 pb-56" : "max-w-2xl px-4 pt-3 pb-24"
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

            {/* Top Floating Plant Identity + Tall Conservatory Dropdown */}
            <div
              className={`relative flex w-full max-w-lg items-center justify-between gap-2 px-1 ${
                showSwitcherMenu ? "z-40" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => setShowSwitcherMenu((v) => !v)}
                aria-expanded={showSwitcherMenu}
                aria-haspopup="dialog"
                className="group flex items-center gap-2 rounded-2xl border border-[#E6E2D8]/80 bg-white/80 py-1 pr-3 pl-1.5 text-left shadow-xs backdrop-blur-xs transition hover:bg-white active:scale-[0.98]"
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
                    {currentSpecies.name}
                    {currentPlant.isSeedling ? " · Seedling" : ""} · Day{" "}
                    {Math.max(1, Math.floor(currentPlant.ageDays) + 1)}
                    {garden.orchids.length > 1
                      ? ` · ${safeIndex + 1}/${garden.orchids.length}`
                      : ""}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1.5">
                {currentPlant.stage === "bloom" && bloomingOrchids.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setShowPollinate(true)}
                    className="animate-notice-in inline-flex items-center gap-1 rounded-full border border-[#DEC2D5] bg-[#F8EDF4]/95 px-2.5 py-1.5 text-xs font-semibold text-[#7D3A69] shadow-xs backdrop-blur-xs transition hover:bg-[#F3E2EE] active:scale-95"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Pollinate
                  </button>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-xs backdrop-blur-xs ${badgeClasses(
                    currentBadge.tone,
                  )}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${dotColor(currentBadge.tone)}`} />
                  {currentBadge.label}
                </span>
              </div>

              {/* Tall Floating Conservatory Dropdown */}
              {showSwitcherMenu && (
                <>
                  <div
                    aria-hidden="true"
                    onClick={() => setShowSwitcherMenu(false)}
                    className="fixed inset-0 z-30 bg-[#1C2521]/20 backdrop-blur-[1px]"
                  />
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Your Conservatory"
                    className="animate-notice-in absolute top-full right-0 left-0 z-40 mt-2 flex max-h-[calc(100dvh-9rem)] flex-col overflow-hidden rounded-3xl border border-[#E6E2D8] bg-white/97 shadow-2xl backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#EFECE4] px-4 py-3">
                      <span className="text-xs font-semibold tracking-wide text-[#52605A] uppercase">
                        Your Conservatory ({garden.orchids.length}/{MAX_GARDEN_ORCHIDS})
                      </span>
                      <div className="flex items-center gap-1.5">
                        {bloomingOrchids.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowSwitcherMenu(false);
                              setShowPollinate(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F8EDF4] px-2.5 py-1 text-xs font-semibold text-[#7D3A69] transition hover:bg-[#F2DFEC] active:scale-95"
                          >
                            <Sparkles className="h-3 w-3" />
                            Pollinate
                          </button>
                        )}
                        {garden.orchids.length < MAX_GARDEN_ORCHIDS && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowSwitcherMenu(false);
                              setActiveTab("catalog");
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#EDF6F1] px-2.5 py-1 text-xs font-semibold text-[#2F5D50] transition hover:bg-[#DFEFE6] active:scale-95"
                          >
                            <Plus className="h-3 w-3" />
                            Add
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowSwitcherMenu(false)}
                          aria-label="Close conservatory menu"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E6E2D8] bg-[#F8F6F1] text-[#52605A] transition hover:bg-[#EDE9DF] hover:text-[#1C2521] active:scale-95"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
                              className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition active:scale-[0.98] ${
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
                              <span className="w-full truncate text-[10px] text-[#6B7872]">
                                {sp.name}
                                {plant.isSeedling ? " · Seedling" : ""}
                              </span>
                              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#52605A]">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${dotColor(badge.tone)}`}
                                />
                                {badge.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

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
                          potId={plant.potId}
                          mountId={plant.mountId}
                          decorId={plant.decorId ?? (plant.spotId ? garden.spotDecor?.[plant.spotId] : undefined)}
                          facing={plant.facing}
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
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#E3C6DA] bg-white/85 px-3 py-1 text-xs font-medium text-[#70345D] shadow-xs backdrop-blur-xs">
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: revealedColor.petal }}
                      />
                      {revealedColor.name} · ~{Math.max(1, Math.ceil(currentPlant.bloomDaysRemaining))}d left
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCreatePortrait(currentPlant.id)}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#CBE0D6] bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#265244] shadow-xs transition hover:bg-[#EAF5EF] active:scale-95"
                    >
                      <Camera className="h-3 w-3" />
                      Portrait
                    </button>
                  </div>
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
        ) : activeTab === "greenhouse" ? (
          <GreenhouseView
            garden={garden}
            onPlaceOrchid={handlePlaceOrchid}
            onStartPropagation={handleStartPropagation}
            onCarePropagation={handleCarePropagation}
            onCancelPropagation={handleCancelPropagation}
            onPotPropagation={handlePotPropagation}
            onSelectOrchid={(plantId) => {
              const idx = garden.orchids.findIndex((o) => o.id === plantId);
              if (idx >= 0) setSelectedIndex(idx);
              setActiveTab("garden");
            }}
          />
        ) : activeTab === "studio" ? (
          <StudioView
            garden={garden}
            activeOrchidId={currentPlant.id}
            onEquipPlantCosmetic={handleEquipPlantCosmetic}
            onEquipSpotDecor={handleEquipSpotDecor}
            onCreatePortrait={handleCreatePortrait}
          />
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

      {/* Always-Visible Bottom Vitals & Care Controls Tray (Garden tab only) */}
      {hydrated && activeTab === "garden" && (
        <div className="pointer-events-none fixed right-0 bottom-[58px] left-0 z-30 px-2.5 pb-1.5">
          <div className="pointer-events-auto mx-auto flex max-w-lg flex-col items-center gap-1.5">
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

            {/* Optional After-Care Tidy-Up Strip (appears after water, mist, or feed) */}
            {currentPlant.tidyAvailable && currentPlant.tidyAvailable.length > 0 && (
              <div
                aria-label="Optional after-care tidy-up"
                className={`${garden.reducedMotion ? "" : "animate-notice-in"} flex w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#DCE8E1] bg-[#F4FAF6]/95 px-2.5 py-1.5 shadow-sm backdrop-blur-md`}
              >
                <span className="text-[10px] font-semibold tracking-wide text-[#2F5D50] uppercase">
                  Optional tidy-up:
                </span>
                {currentPlant.tidyAvailable.map((tidyAction) => (
                  <button
                    key={tidyAction}
                    type="button"
                    onClick={() => handleTidyUp(tidyAction)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#C6DFD3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#214A3D] transition hover:bg-[#EAF5EF] active:scale-95"
                  >
                    {tidyAction === "wipe_leaves" ? (
                      <Sparkles className="h-3 w-3 text-[#C88A2B]" />
                    ) : tidyAction === "trim_spent" ? (
                      <Scissors className="h-3 w-3 text-[#2F5D50]" />
                    ) : (
                      <RotateCw className="h-3 w-3 text-[#3B8296]" />
                    )}
                    {TIDY_UP_LABELS[tidyAction].label}
                  </button>
                ))}
              </div>
            )}

            {/* Unified Vitals + Care Controls Panel */}
            <section
              aria-label="Orchid vitals and care controls"
              className="w-full rounded-3xl border border-[#E2DDD1]/90 bg-white/92 p-2.5 shadow-lg backdrop-blur-md"
            >
              {/* Always-Visible 4 Vital Meters */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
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
                    className={`rounded-xl border px-1.5 py-1 transition-colors sm:px-2 ${
                      stat.alert
                        ? "border-[#E9C4B8] bg-[#FDF4F1]"
                        : "border-[#EEEAE0] bg-[#FCFBF8]"
                    }`}
                  >
                    <div className="flex flex-col items-center sm:flex-row sm:items-baseline sm:justify-between sm:gap-1">
                      <span className="text-[10px] leading-tight font-medium text-[#52605A]">
                        {stat.label}
                      </span>
                      <span className="font-mono text-[11px] leading-tight font-semibold text-[#1C2521]">
                        {stat.value}%
                      </span>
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

              {/* Care Actions + Check-Up Row */}
              <div className="mt-2 flex items-center gap-1.5">
                <div className="grid flex-1 grid-cols-4 gap-1.5">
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
                        className={`flex items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-xs font-semibold transition active:scale-95 ${
                          cooling
                            ? "cursor-not-allowed border-[#EDE9DF] bg-[#F3F0E8] text-[#8E9893]"
                            : "border-[#E6E2D8] bg-[#F8F6F1] text-[#1C2521] hover:border-[#C5DBD0] hover:bg-[#EAF4EE]"
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${cooling ? "text-[#A0AAA4]" : btn.accent}`} />
                        <span className="truncate">{cooling ? `${secs}s` : btn.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowDiagnosis(true)}
                  aria-label="Orchid check-up and diagnosis"
                  title="Orchid check-up"
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border transition active:scale-95 ${
                    currentIssues.length > 0
                      ? "border-[#E9C4B8] bg-[#FDF1EE] text-[#A43C29] hover:bg-[#FCE4DD]"
                      : "border-[#E6E2D8] bg-[#F8F6F1] text-[#52605A] hover:bg-[#EDE9DF]"
                  }`}
                >
                  <Stethoscope className="h-4 w-4" />
                  {currentIssues.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C24B36] px-1 text-[9px] font-bold text-white">
                      {currentIssues.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Compact Always-Visible Window Light Selector + Ambient Time-of-Day */}
              <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-[#F8F6F1] px-2 py-1">
                <span className="flex items-center gap-1.5 pl-1 text-[11px] font-medium text-[#52605A]">
                  {ambientLighting.isEvening ? (
                    <Moon
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: ambientLighting.accentColor }}
                    />
                  ) : (
                    <Sun
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: ambientLighting.accentColor }}
                    />
                  )}
                  <span className="truncate">{ambientLighting.label}</span>
                </span>
                <div className="flex gap-1">
                  {(["shade", "indirect", "bright"] as LightPosition[]).map((pos) => {
                    const active = currentPlant.lightPosition === pos;
                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => handleCare("light", pos)}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold capitalize transition active:scale-95 ${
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
            </section>
          </div>
        </div>
      )}

      {/* Bottom Tab Navigation */}
      <nav
        aria-label="Primary"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E6E2D8]/90 bg-[#FCFBF8]/95 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 px-1.5 py-1.5">
          {(
            [
              { id: "garden", label: "Garden", icon: Sprout },
              { id: "greenhouse", label: "Greenhouse", icon: Lamp },
              { id: "studio", label: "Studio", icon: Palette },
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

      {showPollinate && bloomingOrchids.length >= 2 && (
        <CrossPollinateModal
          bloomingOrchids={bloomingOrchids}
          totalOrchidCount={garden.orchids.length}
          discoveredVariants={garden.discoveredVariants}
          nowMs={nowMs}
          onPollinate={handlePollinate}
          onClose={() => setShowPollinate(false)}
        />
      )}

      {sessionReward && !awaySummary && !activeDiscovery && (
        <SessionRewardModal
          title={sessionReward.title}
          subtitle={sessionReward.subtitle}
          cosmetic={sessionReward.cosmetic}
          spot={sessionReward.spot}
          previewPlant={currentPlant}
          reducedMotion={garden.reducedMotion}
          onApplyCosmetic={(cosmeticId) =>
            handleEquipPlantCosmetic(currentPlant.id, cosmeticId)
          }
          onOpenStudio={() => setActiveTab("studio")}
          onOpenGreenhouse={() => setActiveTab("greenhouse")}
          onClose={() => setSessionReward(null)}
        />
      )}
    </div>
  );
}
