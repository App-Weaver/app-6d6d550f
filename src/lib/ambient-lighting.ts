import type { LightPosition } from "./orchid-catalog";

export type TimeOfDayPhase = "morning" | "midday" | "golden" | "twilight";

export interface AmbientLightingTheme {
  phase: TimeOfDayPhase;
  label: string;
  pageBackground: string;
  stageGlow: string;
  beamGradient: string;
  beamAngleDeg: number;
  beamOpacity: number;
  accentColor: string;
  isEvening: boolean;
}

export function getTimeOfDayPhase(nowMs = Date.now()): TimeOfDayPhase {
  const hour = new Date(nowMs).getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "midday";
  if (hour >= 17 && hour < 20) return "golden";
  return "twilight";
}

const PHASE_BASE: Record<
  TimeOfDayPhase,
  Omit<AmbientLightingTheme, "beamOpacity"> & { baseOpacity: number }
> = {
  morning: {
    phase: "morning",
    label: "Morning Sun",
    pageBackground: "linear-gradient(180deg, #FBF8F1 0%, #F7F5EE 55%, #F4F2EB 100%)",
    stageGlow:
      "radial-gradient(ellipse 68% 58% at 32% 24%, rgba(255, 224, 166, 0.34) 0%, rgba(236, 246, 238, 0.16) 52%, rgba(248, 246, 241, 0) 80%)",
    beamGradient:
      "linear-gradient(112deg, rgba(255, 236, 194, 0.42) 0%, rgba(255, 244, 220, 0.14) 55%, rgba(255, 248, 235, 0) 100%)",
    beamAngleDeg: -16,
    baseOpacity: 0.72,
    accentColor: "#C88A2B",
    isEvening: false,
  },
  midday: {
    phase: "midday",
    label: "Bright Midday",
    pageBackground: "linear-gradient(180deg, #F8F7F2 0%, #F6F6F0 55%, #F3F4EE 100%)",
    stageGlow:
      "radial-gradient(ellipse 72% 58% at 50% 18%, rgba(255, 250, 230, 0.5) 0%, rgba(224, 242, 232, 0.22) 55%, rgba(248, 246, 241, 0) 82%)",
    beamGradient:
      "linear-gradient(180deg, rgba(255, 253, 240, 0.48) 0%, rgba(238, 248, 242, 0.14) 60%, rgba(248, 246, 241, 0) 100%)",
    beamAngleDeg: 0,
    baseOpacity: 0.68,
    accentColor: "#2F5D50",
    isEvening: false,
  },
  golden: {
    phase: "golden",
    label: "Golden Hour",
    pageBackground: "linear-gradient(180deg, #FAF3E8 0%, #F8F1E6 55%, #F4ECE1 100%)",
    stageGlow:
      "radial-gradient(ellipse 70% 60% at 72% 28%, rgba(247, 189, 114, 0.34) 0%, rgba(242, 206, 170, 0.18) 54%, rgba(248, 246, 241, 0) 82%)",
    beamGradient:
      "linear-gradient(244deg, rgba(249, 197, 128, 0.42) 0%, rgba(246, 212, 168, 0.15) 58%, rgba(250, 243, 232, 0) 100%)",
    beamAngleDeg: 18,
    baseOpacity: 0.78,
    accentColor: "#B97324",
    isEvening: false,
  },
  twilight: {
    phase: "twilight",
    label: "Twilight",
    pageBackground: "linear-gradient(180deg, #ECEFF3 0%, #F1F2F1 55%, #F3F2EE 100%)",
    stageGlow:
      "radial-gradient(ellipse 72% 60% at 50% 18%, rgba(168, 184, 216, 0.28) 0%, rgba(203, 215, 224, 0.16) 54%, rgba(241, 242, 241, 0) 82%)",
    beamGradient:
      "linear-gradient(160deg, rgba(178, 194, 226, 0.32) 0%, rgba(210, 220, 236, 0.12) 58%, rgba(241, 242, 241, 0) 100%)",
    beamAngleDeg: 10,
    baseOpacity: 0.62,
    accentColor: "#5A6B8C",
    isEvening: true,
  },
};

export function getAmbientLightingTheme(
  phase: TimeOfDayPhase,
  lightPosition: LightPosition,
): AmbientLightingTheme {
  const base = PHASE_BASE[phase];
  const positionMultiplier =
    lightPosition === "bright" ? 1.2 : lightPosition === "indirect" ? 0.85 : 0.42;

  return {
    phase: base.phase,
    label: base.label,
    pageBackground: base.pageBackground,
    stageGlow: base.stageGlow,
    beamGradient: base.beamGradient,
    beamAngleDeg: base.beamAngleDeg,
    beamOpacity: Math.min(1, Math.round(base.baseOpacity * positionMultiplier * 100) / 100),
    accentColor: base.accentColor,
    isEvening: base.isEvening,
  };
}
