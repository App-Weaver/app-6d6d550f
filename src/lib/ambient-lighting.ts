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
    pageBackground: "linear-gradient(165deg, #FDF6E3 0%, #F9F5EB 48%, #EEF4EE 100%)",
    stageGlow:
      "radial-gradient(ellipse 85% 65% at 20% 10%, rgba(255, 214, 140, 0.44) 0%, rgba(235, 245, 236, 0.22) 55%, rgba(248, 246, 241, 0) 85%)",
    beamGradient:
      "linear-gradient(115deg, rgba(255, 232, 178, 0.46) 0%, rgba(255, 243, 214, 0.18) 55%, rgba(255, 248, 235, 0) 100%)",
    beamAngleDeg: -16,
    baseOpacity: 0.78,
    accentColor: "#C88A2B",
    isEvening: false,
  },
  midday: {
    phase: "midday",
    label: "Bright Midday",
    pageBackground: "linear-gradient(180deg, #FBF9F1 0%, #F5F7F1 50%, #ECF2EC 100%)",
    stageGlow:
      "radial-gradient(ellipse 90% 65% at 50% 6%, rgba(255, 248, 214, 0.52) 0%, rgba(214, 238, 224, 0.26) 55%, rgba(248, 246, 241, 0) 86%)",
    beamGradient:
      "linear-gradient(180deg, rgba(255, 252, 232, 0.5) 0%, rgba(232, 246, 238, 0.18) 60%, rgba(248, 246, 241, 0) 100%)",
    beamAngleDeg: 0,
    baseOpacity: 0.74,
    accentColor: "#2F5D50",
    isEvening: false,
  },
  golden: {
    phase: "golden",
    label: "Golden Hour",
    pageBackground: "linear-gradient(195deg, #FCEAD1 0%, #F8EFE1 50%, #F2E7D8 100%)",
    stageGlow:
      "radial-gradient(ellipse 85% 68% at 82% 14%, rgba(247, 176, 92, 0.44) 0%, rgba(242, 198, 152, 0.22) 55%, rgba(248, 246, 241, 0) 86%)",
    beamGradient:
      "linear-gradient(244deg, rgba(249, 188, 108, 0.46) 0%, rgba(246, 206, 156, 0.18) 58%, rgba(250, 243, 232, 0) 100%)",
    beamAngleDeg: 18,
    baseOpacity: 0.82,
    accentColor: "#B97324",
    isEvening: false,
  },
  twilight: {
    phase: "twilight",
    label: "Twilight",
    pageBackground: "linear-gradient(180deg, #DDE3EE 0%, #E8ECF2 48%, #EEEFE9 100%)",
    stageGlow:
      "radial-gradient(ellipse 90% 65% at 50% 8%, rgba(146, 168, 212, 0.36) 0%, rgba(190, 205, 224, 0.2) 55%, rgba(236, 240, 245, 0) 86%)",
    beamGradient:
      "linear-gradient(160deg, rgba(160, 180, 222, 0.36) 0%, rgba(198, 212, 236, 0.15) 58%, rgba(236, 240, 245, 0) 100%)",
    beamAngleDeg: 10,
    baseOpacity: 0.68,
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
