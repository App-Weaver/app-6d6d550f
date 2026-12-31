"use client";

import { useId } from "react";
import type {
  BloomColorVariant,
  LightPosition,
  OrchidLifecycleStage,
  OrchidSilhouette,
} from "@/lib/orchid-catalog";
import { getCosmeticById, type TidyUpActionType } from "@/lib/orchid-session";
import type { CareActionType, PlantIssueId } from "@/lib/orchid-sim";

interface OrchidIllustrationProps {
  silhouette: OrchidSilhouette;
  stage: OrchidLifecycleStage;
  stageProgress: number;
  health: number;
  lightPosition: LightPosition;
  issues: PlantIssueId[];
  revealedColor: BloomColorVariant | null;
  activeEffect?: CareActionType | TidyUpActionType | null;
  reducedMotion?: boolean;
  locked?: boolean;
  size?: "xs" | "sm" | "md" | "lg" | "hero";
  potId?: string;
  mountId?: string;
  decorId?: string;
  facing?: 1 | -1;
}

function FlowerHead({
  silhouette,
  color,
  x,
  y,
  scale = 1,
  rotation = 0,
  wilting = false,
}: {
  silhouette: OrchidSilhouette;
  color: BloomColorVariant;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  wilting?: boolean;
}) {
  const tilt = wilting ? rotation + 14 : rotation;
  const opacity = wilting ? 0.8 : 1;

  if (silhouette === "paphiopedilum") {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
        <ellipse cx="0" cy="-16" rx="13.5" ry="15.5" fill={color.petal} stroke={color.accent} strokeWidth="1.1" />
        {color.pattern === "striped" && (
          <g stroke={color.accent} strokeWidth="1.3" opacity="0.7">
            <path d="M-5 -28 L-4 -5" />
            <path d="M0 -30 L0 -4" />
            <path d="M5 -28 L4 -5" />
          </g>
        )}
        <ellipse cx="-16" cy="-4" rx="14.5" ry="5.2" transform="rotate(-18 -16 -4)" fill={color.accent} />
        <ellipse cx="16" cy="-4" rx="14.5" ry="5.2" transform="rotate(18 16 -4)" fill={color.accent} />
        <path
          d="M-9.5 -2 C-12.5 12, -7.5 22.5, 0 23.5 C7.5 22.5, 12.5 12, 9.5 -2 C5 2, -5 2, -9.5 -2 Z"
          fill={color.lip}
          stroke={color.accent}
          strokeWidth="1.1"
        />
        <ellipse cx="0" cy="3" rx="6" ry="3" fill={color.petal} opacity="0.55" />
      </g>
    );
  }

  if (silhouette === "cattleya") {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * 1.1})`} opacity={opacity}>
        <ellipse cx="0" cy="-16.5" rx="7.2" ry="16.5" fill={color.petal} />
        <ellipse cx="-13" cy="9" rx="6.5" ry="14" transform="rotate(42 -13 9)" fill={color.petal} />
        <ellipse cx="13" cy="9" rx="6.5" ry="14" transform="rotate(-42 13 9)" fill={color.petal} />
        <ellipse cx="-16.5" cy="-6" rx="15.5" ry="9.5" transform="rotate(-14 -16.5 -6)" fill={color.petal} stroke={color.accent} strokeWidth="0.9" />
        <ellipse cx="16.5" cy="-6" rx="15.5" ry="9.5" transform="rotate(14 16.5 -6)" fill={color.petal} stroke={color.accent} strokeWidth="0.9" />
        <path
          d="M-9.5 0 C-14.5 8, -11.5 18.5, 0 20.5 C11.5 18.5, 14.5 8, 9.5 0 C5 -4, -5 -4, -9.5 0 Z"
          fill={color.accent}
        />
        <ellipse cx="0" cy="6" rx="6.8" ry="7.8" fill={color.lip} />
        <circle cx="0" cy="2" r="2.6" fill="#FFF7D6" />
      </g>
    );
  }

  if (silhouette === "oncidium") {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * 0.88})`} opacity={opacity}>
        <ellipse cx="0" cy="-11" rx="4.6" ry="9.2" fill={color.accent} />
        <ellipse cx="-9" cy="-5" rx="8.2" ry="4.2" transform="rotate(-25 -9 -5)" fill={color.accent} />
        <ellipse cx="9" cy="-5" rx="8.2" ry="4.2" transform="rotate(25 9 -5)" fill={color.accent} />
        <path
          d="M-6 0 C-15.5 6, -15.5 17.5, -4 19.5 C-1 19.5, 0 15.5, 0 15.5 C0 15.5, 1 19.5, 4 19.5 C15.5 17.5, 15.5 6, 6 0 Z"
          fill={color.petal}
          stroke={color.accent}
          strokeWidth="0.8"
        />
        <circle cx="0" cy="1" r="4.2" fill={color.lip} />
        {color.pattern === "speckled" && (
          <g fill={color.lip} opacity="0.72">
            <circle cx="-5" cy="9" r="1.4" />
            <circle cx="5" cy="9" r="1.4" />
            <circle cx="0" cy="12" r="1.3" />
          </g>
        )}
      </g>
    );
  }

  if (silhouette === "miltonia") {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * 1.04})`} opacity={opacity}>
        <circle cx="0" cy="-12" r="10.8" fill={color.petal} />
        <circle cx="-12.2" cy="-3" r="10.8" fill={color.petal} />
        <circle cx="12.2" cy="-3" r="10.8" fill={color.petal} />
        <path
          d="M-14.5 3 C-16.5 17.5, -6 22.5, 0 20.5 C6 22.5, 16.5 17.5, 14.5 3 C8 0, -8 0, -14.5 3 Z"
          fill={color.petal}
          stroke={color.accent}
          strokeWidth="0.9"
        />
        <path d="M-7.5 2 Q0 14.5 7.5 2 Q0 6 -7.5 2 Z" fill={color.accent} />
        <circle cx="0" cy="2" r="4.2" fill={color.lip} />
      </g>
    );
  }

  if (silhouette === "vanda" || silhouette === "dendrobium" || silhouette === "cymbidium") {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
        <ellipse cx="0" cy="-14.5" rx="7.6" ry="14" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="-13.5" cy="-4" rx="13.5" ry="7.6" transform="rotate(-18 -13.5 -4)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="13.5" cy="-4" rx="13.5" ry="7.6" transform="rotate(18 13.5 -4)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="-9.2" cy="10.2" rx="7.2" ry="12.2" transform="rotate(32 -9.2 10.2)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="9.2" cy="10.2" rx="7.2" ry="12.2" transform="rotate(-32 9.2 10.2)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        {color.pattern === "speckled" && (
          <g fill={color.accent} opacity="0.72">
            <circle cx="0" cy="-14" r="1.6" />
            <circle cx="-11" cy="-4" r="1.6" />
            <circle cx="11" cy="-4" r="1.6" />
            <circle cx="-7" cy="9" r="1.5" />
            <circle cx="7" cy="9" r="1.5" />
          </g>
        )}
        <path d="M-5.2 1 C-7.2 10, -3.2 15.5, 0 16.5 C3.2 15.5, 7.2 10, 5.2 1 Z" fill={color.lip} />
        <circle cx="0" cy="0" r="3.1" fill="#FFF9E2" />
      </g>
    );
  }

  // Default: Phalaenopsis moth orchid blossom
  return (
    <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
      <ellipse cx="0" cy="-13.5" rx="8.2" ry="13" fill={color.petal} stroke={color.accent} strokeWidth="0.75" />
      <ellipse cx="-9.2" cy="9.2" rx="7.6" ry="11.8" transform="rotate(35 -9.2 9.2)" fill={color.petal} stroke={color.accent} strokeWidth="0.75" />
      <ellipse cx="9.2" cy="9.2" rx="7.6" ry="11.8" transform="rotate(-35 9.2 9.2)" fill={color.petal} stroke={color.accent} strokeWidth="0.75" />
      <ellipse cx="-14.5" cy="-3" rx="14" ry="10.4" transform="rotate(-12 -14.5 -3)" fill={color.petal} stroke={color.accent} strokeWidth="0.85" />
      <ellipse cx="14.5" cy="-3" rx="14" ry="10.4" transform="rotate(12 14.5 -3)" fill={color.petal} stroke={color.accent} strokeWidth="0.85" />
      {color.pattern === "speckled" && (
        <g fill={color.accent} opacity="0.78">
          <circle cx="-13" cy="-5" r="2.2" />
          <circle cx="-18" cy="0" r="1.7" />
          <circle cx="13" cy="-5" r="2.2" />
          <circle cx="18" cy="0" r="1.7" />
          <circle cx="0" cy="-14" r="2" />
        </g>
      )}
      {color.pattern === "veined" && (
        <g stroke={color.accent} strokeWidth="0.9" opacity="0.55">
          <path d="M-4 -2 L-22 -5" />
          <path d="M4 -2 L22 -5" />
          <path d="M0 -4 L0 -22" />
        </g>
      )}
      <path d="M-5.8 0 C-7.2 7.5, -3 12.5, 0 13.5 C3 12.5, 7.2 7.5, 5.8 0 C3 -3, -3 -3, -5.8 0 Z" fill={color.lip} />
      <circle cx="0" cy="0" r="2.7" fill="#FFF8DC" />
    </g>
  );
}

/** Miniature orchid blossom icon for Catalog & Collection color chips */
export function OrchidBloomIcon({
  silhouette,
  color,
  undiscovered = false,
  className = "h-6 w-6",
}: {
  silhouette: OrchidSilhouette;
  color: BloomColorVariant;
  undiscovered?: boolean;
  className?: string;
}) {
  const displayColor: BloomColorVariant = undiscovered
    ? {
        id: "mystery",
        name: "Undiscovered",
        petal: "#E8E3D8",
        accent: "#C5BEB0",
        lip: "#D5CFC2",
        pattern: "solid",
      }
    : color;

  return (
    <svg
      viewBox="-32 -32 64 64"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <g opacity={undiscovered ? 0.65 : 1}>
        <FlowerHead silhouette={silhouette} color={displayColor} x={0} y={2} scale={0.95} />
      </g>
    </svg>
  );
}

export function OrchidIllustration({
  silhouette,
  stage,
  stageProgress,
  health,
  lightPosition,
  issues,
  revealedColor,
  activeEffect,
  reducedMotion = false,
  locked = false,
  size = "hero",
  potId,
  mountId,
  decorId,
  facing = 1,
}: OrchidIllustrationProps) {
  const uid = useId().replace(/:/g, "");
  const potCosmetic = !locked ? getCosmeticById(potId) : null;
  const potPrimary = potCosmetic?.category === "pot" ? potCosmetic.primaryColor : "#C97E5D";
  const potSecondary = potCosmetic?.category === "pot" ? potCosmetic.secondaryColor : "#965438";
  const potAccent = potCosmetic?.category === "pot" ? potCosmetic.accentColor : "#E8A789";

  const isThirsty = !locked && issues.includes("thirsty");
  const isOverwatered = !locked && issues.includes("overwatered");
  const isSunstressed = !locked && issues.includes("too_bright");
  const isWilting = !locked && (issues.includes("wilting") || health < 42);

  const leafBase = locked
    ? "#C7C2B6"
    : isSunstressed
      ? "#6B8E4E"
      : isOverwatered
        ? "#4A755E"
        : isThirsty
          ? "#557A63"
          : "#356850";
  const leafHighlight = locked ? "#D8D3C7" : isSunstressed ? "#B8A95E" : "#558F71";
  const leafVein = locked ? "#BDB8AC" : "#78AE91";
  const stemColor = locked ? "#BEB9AD" : "#3E7052";
  const droopAngle = isWilting ? 10 : isThirsty ? 6 : 0;

  const spikeHeightFactor =
    stage === "spike"
      ? 0.48 + (stageProgress / 100) * 0.52
      : stage === "bud" || stage === "bloom"
        ? 1
        : 0;

  const showSpike = stage === "spike" || stage === "bud" || stage === "bloom";
  const showBuds = stage === "bud";
  const lockedBloomColor: BloomColorVariant = {
    id: "locked",
    name: "Locked",
    petal: "#DDD8CC",
    accent: "#C3BDB0",
    lip: "#CFC9BC",
    pattern: "solid",
  };
  const effectiveBloomColor = locked ? lockedBloomColor : revealedColor;
  const showBlooms = stage === "bloom" && effectiveBloomColor !== null;

  const dimensions =
    size === "xs"
      ? "h-10 w-10"
      : size === "sm"
        ? "h-24 w-24"
        : size === "md"
          ? "h-44 w-44"
          : size === "lg"
            ? "h-64 w-64 max-w-full sm:h-72 sm:w-72"
            : "h-[min(330px,82vw)] w-[min(330px,82vw)] max-w-full sm:h-[400px] sm:w-[400px]";

  const swayClass = reducedMotion || locked || size === "xs" ? "" : "orchid-sway";
  const bloomPopClass = reducedMotion || locked || size === "xs" ? "" : "orchid-bloom-in";

  const bloomNodes =
    silhouette === "oncidium"
      ? [
          { x: 138, y: 68, scale: 0.9, rot: -8 },
          { x: 162, y: 88, scale: 0.85, rot: 12 },
          { x: 124, y: 94, scale: 0.82, rot: -15 },
          { x: 168, y: 116, scale: 0.78, rot: 18 },
          { x: 146, y: 110, scale: 0.82, rot: 6 },
        ]
      : silhouette === "paphiopedilum"
        ? [{ x: 115, y: 78, scale: 1.36, rot: -4 }]
        : [
            { x: 144, y: 72, scale: 1.12, rot: -6 },
            { x: 167, y: 98, scale: 1.02, rot: 10 },
            { x: 129, y: 104, scale: 0.96, rot: -12 },
          ];

  const isMini = size === "xs";

  return (
    <div className={`relative flex items-center justify-center select-none ${dimensions}`}>
      <svg
        viewBox="0 0 220 245"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`${locked ? "Locked " : ""}${silhouette} orchid in ${stage} stage`}
      >
        <defs>
          <radialGradient id={`sunGlow-${uid}`} cx="50%" cy="22%" r="68%">
            <stop
              offset="0%"
              stopColor={
                locked
                  ? "#EAE6DD"
                  : lightPosition === "bright"
                    ? "#FDE68A"
                    : lightPosition === "indirect"
                      ? "#FEF3C7"
                      : "#CFE3DB"
              }
              stopOpacity={
                locked ? "0.3" : lightPosition === "bright" ? "0.68" : lightPosition === "indirect" ? "0.48" : "0.32"
              }
            />
            <stop offset="100%" stopColor="#F8F6F1" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`potGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={locked ? "#D4CFC4" : potAccent} />
            <stop offset="46%" stopColor={locked ? "#C4BFB4" : potPrimary} />
            <stop offset="100%" stopColor={locked ? "#B2ADA2" : potSecondary} />
          </linearGradient>
          <linearGradient id={`potRim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={locked ? "#DDD8CD" : potAccent} />
            <stop offset="100%" stopColor={locked ? "#BCB7AC" : potSecondary} />
          </linearGradient>
        </defs>

        {/* Ambient conservatory light halo */}
        {!isMini && <circle cx="110" cy="106" r="102" fill={`url(#sunGlow-${uid})`} />}

        {/* Optional Mount behind/under pot */}
        {!isMini && !locked && mountId === "mount-cedar" && (
          <g>
            <rect x="64" y="128" width="92" height="100" rx="10" fill="#8C5D3B" opacity="0.22" />
            <rect x="68" y="132" width="84" height="92" rx="8" fill="#A6744F" stroke="#7A4F30" strokeWidth="1.4" opacity="0.45" />
          </g>
        )}
        {!isMini && !locked && mountId === "mount-brass" && (
          <g stroke="#B8934A" strokeWidth="2.4" fill="none" opacity="0.82">
            <line x1="76" y1="205" x2="70" y2="231" strokeLinecap="round" />
            <line x1="144" y1="205" x2="150" y2="231" strokeLinecap="round" />
            <ellipse cx="110" cy="204" rx="44" ry="8" />
          </g>
        )}
        {!isMini && !locked && mountId === "mount-basket" && (
          <g stroke="#9F764D" strokeWidth="1.8" fill="none" opacity="0.72">
            <line x1="78" y1="176" x2="54" y2="42" strokeDasharray="3 3" />
            <line x1="142" y1="176" x2="166" y2="42" strokeDasharray="3 3" />
            <path d="M68 186 Q110 198 152 186" />
            <path d="M74 202 Q110 214 146 202" />
          </g>
        )}
        {!isMini && !locked && mountId === "mount-slate" && (
          <g>
            <rect x="52" y="220" width="116" height="11" rx="4" fill="#5A666D" />
            <rect x="56" y="221" width="108" height="3.5" rx="2" fill="#8A969D" opacity="0.55" />
          </g>
        )}

        {/* Subtle sun rays when bright light */}
        {!isMini && !locked && lightPosition === "bright" && (
          <g stroke="#EAB308" strokeWidth="1.5" strokeLinecap="round" opacity="0.3">
            <line x1="36" y1="18" x2="58" y2="48" />
            <line x1="70" y1="10" x2="84" y2="44" />
            <line x1="108" y1="6" x2="112" y2="40" />
          </g>
        )}

        {/* Ground shadow & ceramic saucer */}
        <ellipse cx="110" cy="227" rx="56" ry="9.5" fill="#1C2521" opacity={isMini ? 0.06 : 0.1} />
        {!isMini && (
          <path
            d="M74 220 C76 226, 144 226, 146 220 L142 217 L78 217 Z"
            fill={locked ? "#C7C2B6" : potSecondary}
            opacity="0.85"
          />
        )}

        {/* Animated plant group (supports gentle quarter-turn orientation) */}
        <g transform={facing === -1 ? "translate(220 0) scale(-1 1)" : undefined}>
          <g className={swayClass} style={{ transformOrigin: "110px 180px" }}>
          {/* Flower Spike */}
          {showSpike && (
            <g>
              {silhouette === "paphiopedilum" ? (
                <path
                  d={`M110 166 Q108 ${166 - 46 * spikeHeightFactor} 115 ${166 - 88 * spikeHeightFactor}`}
                  fill="none"
                  stroke={stemColor}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d={`M110 166 C105 ${166 - 46 * spikeHeightFactor}, 119 ${166 - 106 * spikeHeightFactor}, ${110 + 57 * spikeHeightFactor} ${166 - 92 * spikeHeightFactor}`}
                  fill="none"
                  stroke={stemColor}
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
              )}

              {/* Support stake & clip */}
              {!isMini && (
                <line
                  x1="101"
                  y1="170"
                  x2="108"
                  y2={168 - 80 * spikeHeightFactor}
                  stroke={locked ? "#C7C2B6" : "#8A7659"}
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.6"
                />
              )}

              {/* Growing spike tip */}
              {stage === "spike" && (
                <circle
                  cx={silhouette === "paphiopedilum" ? 115 : 110 + 57 * spikeHeightFactor}
                  cy={silhouette === "paphiopedilum" ? 166 - 88 * spikeHeightFactor : 166 - 92 * spikeHeightFactor}
                  r="4.8"
                  fill={locked ? "#C7C2B6" : "#6AA378"}
                />
              )}

              {/* Unopened green buds (never spoil hidden color!) */}
              {showBuds &&
                bloomNodes.map((node, i) => (
                  <g key={i} transform={`translate(${node.x}, ${node.y}) rotate(${node.rot})`}>
                    <ellipse
                      cx="0"
                      cy="0"
                      rx={6.8 * node.scale}
                      ry={10 * node.scale}
                      fill={locked ? "#D5D0C4" : "#7DB383"}
                      stroke={locked ? "#BEB9AD" : "#477A57"}
                      strokeWidth="1.2"
                    />
                    <path
                      d="M-3 -4 Q0 -1 3 -4"
                      fill="none"
                      stroke={locked ? "#B2ADA2" : "#477A57"}
                      strokeWidth="1"
                      opacity="0.7"
                    />
                  </g>
                ))}

              {/* Blooms */}
              {showBlooms &&
                bloomNodes.map((node, i) => (
                  <g key={i} className={bloomPopClass}>
                    <FlowerHead
                      silhouette={silhouette}
                      color={effectiveBloomColor}
                      x={node.x}
                      y={node.y}
                      scale={node.scale}
                      rotation={node.rot}
                      wilting={isWilting}
                    />
                  </g>
                ))}
            </g>
          )}

          {/* Foliage per silhouette */}
          {silhouette === "dendrobium" ? (
            <g>
              <path d="M98 172 L93 108" stroke={leafHighlight} strokeWidth="7.5" strokeLinecap="round" />
              <path d="M114 172 L117 100" stroke={leafBase} strokeWidth="8" strokeLinecap="round" />
              <path d="M94 134 C74 123, 66 134, 60 146" stroke={leafBase} strokeWidth="7.5" strokeLinecap="round" fill="none" />
              <path d="M116 125 C136 116, 146 127, 152 140" stroke={leafBase} strokeWidth="7.5" strokeLinecap="round" fill="none" />
              <path d="M96 150 C77 148, 64 158, 58 169" stroke={leafHighlight} strokeWidth="6.5" strokeLinecap="round" fill="none" />
            </g>
          ) : silhouette === "cymbidium" ? (
            <g>
              <path d={`M108 172 Q72 122 42 ${152 + droopAngle}`} fill="none" stroke={leafBase} strokeWidth="8" strokeLinecap="round" />
              <path d={`M110 172 Q84 108 58 ${126 + droopAngle}`} fill="none" stroke={leafHighlight} strokeWidth="7" strokeLinecap="round" />
              <path d={`M112 172 Q140 110 170 ${136 + droopAngle}`} fill="none" stroke={leafBase} strokeWidth="8" strokeLinecap="round" />
              <path d={`M114 172 Q150 132 178 ${162 + droopAngle}`} fill="none" stroke={leafHighlight} strokeWidth="7" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path
                d={`M108 172 C82 165, 53 153, 45 ${168 + droopAngle} C52 ${181 + droopAngle}, 85 181, 108 174 Z`}
                fill={leafBase}
              />
              <path
                d={`M112 172 C138 163, 167 151, 175 ${166 + droopAngle} C168 ${179 + droopAngle}, 135 181, 112 174 Z`}
                fill={leafBase}
              />
              <path
                d={`M108 171 C84 150, 62 132, 55 ${145 + droopAngle} C62 ${160 + droopAngle}, 89 168, 108 172 Z`}
                fill={leafHighlight}
              />
              <path
                d={`M112 171 C134 150, 154 134, 163 ${147 + droopAngle} C154 ${160 + droopAngle}, 129 168, 112 172 Z`}
                fill={leafHighlight}
              />
              {/* Delicate leaf midrib veins */}
              {!isMini && (
                <g stroke={leafVein} strokeWidth="1.1" fill="none" opacity="0.55" strokeLinecap="round">
                  <path d={`M105 170 Q80 156 59 ${149 + droopAngle * 0.8}`} />
                  <path d={`M115 170 Q138 156 159 ${150 + droopAngle * 0.8}`} />
                </g>
              )}
              {silhouette === "paphiopedilum" && !locked && (
                <g fill="#D7E6C8" opacity="0.48">
                  <ellipse cx="78" cy="154" rx="5.2" ry="2.2" transform="rotate(-12 78 154)" />
                  <ellipse cx="140" cy="154" rx="5.2" ry="2.2" transform="rotate(14 140 154)" />
                  <ellipse cx="68" cy="166" rx="4.5" ry="2" />
                </g>
              )}
            </g>
          )}

          {/* Silvery-green aerial orchid roots curling gently over the pot rim */}
          {!isMini && !locked && (
            <g fill="none" stroke="#9BB39E" strokeWidth="2.4" strokeLinecap="round" opacity="0.82">
              <path d="M96 171 C84 166, 74 173, 72 184" />
              <path d="M124 171 C136 168, 146 176, 145 186" />
            </g>
          )}

          {/* Resting indicator */}
          {stage === "resting" && !isMini && !locked && (
            <g fill="#6B7C74" opacity="0.7" fontSize="11" fontWeight="600">
              <text x="148" y="130">z</text>
              <text x="157" y="120" fontSize="13">z</text>
            </g>
          )}
          </g>
        </g>

        {/* Bark mix mound */}
        <ellipse
          cx="110"
          cy="175"
          rx="35"
          ry="8.5"
          fill={locked ? "#BDB8AC" : isOverwatered ? "#3C2F27" : "#5D4536"}
        />
        {isOverwatered && (
          <ellipse cx="110" cy="176" rx="22" ry="3.5" fill="#63A4B8" opacity="0.45" />
        )}

        {/* Ceramic Pot with custom glaze */}
        <path
          d="M71 175 L82 219 C83 222, 95 224, 110 224 C125 224, 137 222, 138 219 L149 175 Z"
          fill={`url(#potGrad-${uid})`}
        />
        <rect
          x="67"
          y="167"
          width="86"
          height="11.5"
          rx="5.5"
          fill={`url(#potRim-${uid})`}
        />
        {!isMini && !locked && (
          <path
            d="M84 184 L90 214"
            stroke={potAccent}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.35"
          />
        )}
        {!isMini && !locked && potId === "pot-stoneware" && (
          <g fill="#6B6254" opacity="0.38">
            <circle cx="98" cy="192" r="1.4" />
            <circle cx="118" cy="202" r="1.6" />
            <circle cx="106" cy="212" r="1.2" />
            <circle cx="128" cy="188" r="1.3" />
          </g>
        )}

        {/* Optional Garden Decor beside pot */}
        {!isMini && !locked && decorId === "decor-stones" && (
          <g>
            <ellipse cx="52" cy="222" rx="11" ry="6" fill="#929992" />
            <ellipse cx="64" cy="224" rx="7.5" ry="4.5" fill="#B5BDB4" />
            <ellipse cx="166" cy="223" rx="9" ry="5" fill="#7D867E" />
          </g>
        )}
        {!isMini && !locked && decorId === "decor-mister" && (
          <g>
            <ellipse cx="171" cy="215" rx="10" ry="12" fill="#D4B06A" stroke="#9F7E3D" strokeWidth="1.2" />
            <rect x="167" y="198" width="8" height="6" rx="2" fill="#A88642" />
            <path d="M175 200 L183 196" stroke="#9F7E3D" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="168" cy="212" rx="2.5" ry="5" fill="#F2DDA8" opacity="0.6" />
          </g>
        )}
        {!isMini && !locked && decorId === "decor-lantern" && (
          <g>
            <circle cx="48" cy="208" r="16" fill="#FDE68A" opacity="0.28" />
            <rect x="40" y="198" width="16" height="24" rx="6" fill="#FFF7E2" stroke="#D2A76A" strokeWidth="1.3" />
            <circle cx="48" cy="210" r="3.5" fill="#F59E0B" opacity="0.7" />
          </g>
        )}
        {!isMini && !locked && decorId === "decor-cloche" && (
          <g>
            <path
              d="M32 224 C32 108, 56 34, 110 34 C164 34, 188 108, 188 224"
              fill="none"
              stroke="#B4C6BF"
              strokeWidth="1.8"
              opacity="0.55"
            />
            <circle cx="110" cy="29" r="4" fill="none" stroke="#B4C6BF" strokeWidth="1.6" opacity="0.65" />
          </g>
        )}

        {/* Active Care Visual Effects */}
        {activeEffect === "water" && (
          <g fill="#3B8296" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <path d="M88 118 C88 118, 82 128, 88 131 C94 128, 88 118, 88 118 Z" />
            <path d="M110 108 C110 108, 104 118, 110 121 C116 118, 110 108, 110 108 Z" />
            <path d="M132 120 C132 120, 126 130, 132 133 C138 130, 132 120, 132 120 Z" />
          </g>
        )}
        {activeEffect === "mist" && (
          <g fill="#60A5BA" opacity="0.7" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <circle cx="72" cy="118" r="3.5" />
            <circle cx="84" cy="104" r="2.5" />
            <circle cx="136" cy="108" r="3.5" />
            <circle cx="148" cy="122" r="2.5" />
            <circle cx="110" cy="94" r="3" />
          </g>
        )}
        {activeEffect === "feed" && (
          <g fill="#D99B26" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <path d="M82 138 L85 130 L88 138 L96 141 L88 144 L85 152 L82 144 L74 141 Z" />
            <path d="M134 126 L136 120 L138 126 L144 128 L138 130 L136 136 L134 130 L128 128 Z" />
          </g>
        )}
        {activeEffect === "repot" && (
          <g fill="#5C8D76" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <circle cx="78" cy="166" r="3" />
            <circle cx="142" cy="166" r="3" />
            <circle cx="110" cy="160" r="3.5" />
          </g>
        )}
        {activeEffect === "wipe_leaves" && (
          <g fill="#F6E5A6" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <path d="M72 150 L74 143 L76 150 L83 152 L76 154 L74 161 L72 154 L65 152 Z" />
            <path d="M144 146 L146 140 L148 146 L154 148 L148 150 L146 156 L144 150 L138 148 Z" />
          </g>
        )}
        {activeEffect === "trim_spent" && (
          <g stroke="#5C8D76" strokeWidth="2" fill="none" strokeLinecap="round" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <path d="M95 128 L108 118" />
            <path d="M126 130 L114 118" />
            <circle cx="111" cy="115" r="2.5" fill="#89B89D" stroke="none" />
          </g>
        )}
        {activeEffect === "turn_light" && (
          <g stroke="#C98A2E" strokeWidth="2" fill="none" strokeLinecap="round" className={reducedMotion ? "" : "orchid-effect-rise"}>
            <path d="M74 196 A44 16 0 0 0 146 196" />
            <path d="M140 191 L147 196 L141 202" />
          </g>
        )}
      </svg>
    </div>
  );
}
