"use client";

import type {
  BloomColorVariant,
  LightPosition,
  OrchidLifecycleStage,
  OrchidSilhouette,
} from "@/lib/orchid-catalog";
import type { CareActionType, PlantIssueId } from "@/lib/orchid-sim";

interface OrchidIllustrationProps {
  silhouette: OrchidSilhouette;
  stage: OrchidLifecycleStage;
  stageProgress: number;
  health: number;
  lightPosition: LightPosition;
  issues: PlantIssueId[];
  revealedColor: BloomColorVariant | null;
  activeEffect?: CareActionType | null;
  reducedMotion?: boolean;
  size?: "md" | "lg" | "sm";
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
    // Iconic Lady's Slipper pouch blossom
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
        {/* Dorsal sepal */}
        <ellipse cx="0" cy="-16" rx="13" ry="15" fill={color.petal} stroke={color.accent} strokeWidth="1.2" />
        {color.pattern === "striped" && (
          <g stroke={color.accent} strokeWidth="1.3" opacity="0.7">
            <path d="M-5 -28 L-4 -5" />
            <path d="M0 -30 L0 -4" />
            <path d="M5 -28 L4 -5" />
          </g>
        )}
        {/* Lateral petals */}
        <ellipse cx="-16" cy="-4" rx="14" ry="5" transform="rotate(-18 -16 -4)" fill={color.accent} />
        <ellipse cx="16" cy="-4" rx="14" ry="5" transform="rotate(18 16 -4)" fill={color.accent} />
        {/* Slipper pouch */}
        <path
          d="M-9 -2 C-12 12, -7 22, 0 23 C7 22, 12 12, 9 -2 C5 2, -5 2, -9 -2 Z"
          fill={color.lip}
          stroke={color.accent}
          strokeWidth="1.1"
        />
        <ellipse cx="0" cy="3" rx="6" ry="3" fill={color.petal} opacity="0.55" />
      </g>
    );
  }

  if (silhouette === "cattleya") {
    // Large dramatic ruffled lip blossom
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * 1.08})`} opacity={opacity}>
        <ellipse cx="0" cy="-16" rx="7" ry="16" fill={color.petal} />
        <ellipse cx="-13" cy="9" rx="6.5" ry="14" transform="rotate(42 -13 9)" fill={color.petal} />
        <ellipse cx="13" cy="9" rx="6.5" ry="14" transform="rotate(-42 13 9)" fill={color.petal} />
        <ellipse cx="-16" cy="-6" rx="15" ry="9" transform="rotate(-14 -16 -6)" fill={color.petal} stroke={color.accent} strokeWidth="0.9" />
        <ellipse cx="16" cy="-6" rx="15" ry="9" transform="rotate(14 16 -6)" fill={color.petal} stroke={color.accent} strokeWidth="0.9" />
        {/* Ruffled trumpet lip */}
        <path
          d="M-9 0 C-14 8, -11 18, 0 20 C11 18, 14 8, 9 0 C5 -4, -5 -4, -9 0 Z"
          fill={color.accent}
        />
        <ellipse cx="0" cy="6" rx="6.5" ry="7.5" fill={color.lip} />
        <circle cx="0" cy="2" r="2.5" fill="#FFF7D6" />
      </g>
    );
  }

  if (silhouette === "oncidium") {
    // Dancing Lady skirted blossom
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * 0.85})`} opacity={opacity}>
        <ellipse cx="0" cy="-11" rx="4.5" ry="9" fill={color.accent} />
        <ellipse cx="-9" cy="-5" rx="8" ry="4" transform="rotate(-25 -9 -5)" fill={color.accent} />
        <ellipse cx="9" cy="-5" rx="8" ry="4" transform="rotate(25 9 -5)" fill={color.accent} />
        {/* Broad dancing skirt */}
        <path
          d="M-6 0 C-15 6, -15 17, -4 19 C-1 19, 0 15, 0 15 C0 15, 1 19, 4 19 C15 17, 15 6, 6 0 Z"
          fill={color.petal}
          stroke={color.accent}
          strokeWidth="0.8"
        />
        <circle cx="0" cy="1" r="4" fill={color.lip} />
        {color.pattern === "speckled" && (
          <g fill={color.lip} opacity="0.7">
            <circle cx="-5" cy="9" r="1.4" />
            <circle cx="5" cy="9" r="1.4" />
            <circle cx="0" cy="12" r="1.3" />
          </g>
        )}
      </g>
    );
  }

  if (silhouette === "miltonia") {
    // Flat velvety pansy blossom
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * 1.02})`} opacity={opacity}>
        <circle cx="0" cy="-12" r="10.5" fill={color.petal} />
        <circle cx="-12" cy="-3" r="10.5" fill={color.petal} />
        <circle cx="12" cy="-3" r="10.5" fill={color.petal} />
        <path
          d="M-14 3 C-16 17, -6 22, 0 20 C6 22, 16 17, 14 3 C8 0, -8 0, -14 3 Z"
          fill={color.petal}
          stroke={color.accent}
          strokeWidth="0.9"
        />
        {/* Waterfall mask */}
        <path d="M-7 2 Q0 14 7 2 Q0 6 -7 2 Z" fill={color.accent} />
        <circle cx="0" cy="2" r="4" fill={color.lip} />
      </g>
    );
  }

  if (silhouette === "vanda" || silhouette === "dendrobium" || silhouette === "cymbidium") {
    // Star-shaped 5-petal orchid with distinct lip
    return (
      <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
        <ellipse cx="0" cy="-14" rx="7.5" ry="13.5" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="-13" cy="-4" rx="13" ry="7.5" transform="rotate(-18 -13 -4)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="13" cy="-4" rx="13" ry="7.5" transform="rotate(18 13 -4)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="-9" cy="10" rx="7" ry="12" transform="rotate(32 -9 10)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        <ellipse cx="9" cy="10" rx="7" ry="12" transform="rotate(-32 9 10)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
        {color.pattern === "speckled" && (
          <g fill={color.accent} opacity="0.7">
            <circle cx="0" cy="-14" r="1.5" />
            <circle cx="-11" cy="-4" r="1.5" />
            <circle cx="11" cy="-4" r="1.5" />
            <circle cx="-7" cy="9" r="1.4" />
            <circle cx="7" cy="9" r="1.4" />
          </g>
        )}
        <path d="M-5 1 C-7 10, -3 15, 0 16 C3 15, 7 10, 5 1 Z" fill={color.lip} />
        <circle cx="0" cy="0" r="3" fill="#FFF9E2" />
      </g>
    );
  }

  // Default: Phalaenopsis moth orchid blossom
  return (
    <g transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
      {/* Sepals */}
      <ellipse cx="0" cy="-13" rx="8" ry="12.5" fill={color.petal} stroke={color.accent} strokeWidth="0.7" />
      <ellipse cx="-9" cy="9" rx="7.5" ry="11.5" transform="rotate(35 -9 9)" fill={color.petal} stroke={color.accent} strokeWidth="0.7" />
      <ellipse cx="9" cy="9" rx="7.5" ry="11.5" transform="rotate(-35 9 9)" fill={color.petal} stroke={color.accent} strokeWidth="0.7" />
      {/* Broad moth wing petals */}
      <ellipse cx="-14" cy="-3" rx="13.5" ry="10" transform="rotate(-12 -14 -3)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
      <ellipse cx="14" cy="-3" rx="13.5" ry="10" transform="rotate(12 14 -3)" fill={color.petal} stroke={color.accent} strokeWidth="0.8" />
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
      {/* Labellum (lip) */}
      <path d="M-5.5 0 C-7 7, -3 12, 0 13 C3 12, 7 7, 5.5 0 C3 -3, -3 -3, -5.5 0 Z" fill={color.lip} />
      <circle cx="0" cy="0" r="2.6" fill="#FFF8DC" />
    </g>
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
  size = "lg",
}: OrchidIllustrationProps) {
  const isThirsty = issues.includes("thirsty");
  const isOverwatered = issues.includes("overwatered");
  const isSunstressed = issues.includes("too_bright");
  const isWilting = issues.includes("wilting") || health < 42;

  const leafBase = isSunstressed
    ? "#6B8E4E"
    : isOverwatered
      ? "#4A755E"
      : isThirsty
        ? "#557A63"
        : "#3B6E57";
  const leafHighlight = isSunstressed ? "#B8A95E" : "#5B9477";
  const droopAngle = isWilting ? 10 : isThirsty ? 6 : 0;

  const spikeHeightFactor =
    stage === "spike"
      ? 0.45 + (stageProgress / 100) * 0.55
      : stage === "bud" || stage === "bloom"
        ? 1
        : 0;

  const showSpike = stage === "spike" || stage === "bud" || stage === "bloom";
  const showBuds = stage === "bud";
  const showBlooms = stage === "bloom" && revealedColor !== null;

  const dimensions =
    size === "sm" ? "h-24 w-24" : size === "md" ? "h-44 w-44" : "h-64 w-64 sm:h-72 sm:w-72";

  const swayClass = reducedMotion ? "" : "orchid-sway";
  const bloomPopClass = reducedMotion ? "" : "orchid-bloom-in";

  // Flower positions along the arching spike
  const bloomNodes =
    silhouette === "oncidium"
      ? [
          { x: 138, y: 74, scale: 0.85, rot: -8 },
          { x: 158, y: 92, scale: 0.8, rot: 12 },
          { x: 126, y: 98, scale: 0.78, rot: -15 },
          { x: 164, y: 118, scale: 0.74, rot: 18 },
          { x: 144, y: 114, scale: 0.78, rot: 6 },
        ]
      : silhouette === "paphiopedilum"
        ? [{ x: 116, y: 84, scale: 1.28, rot: -4 }]
        : [
            { x: 144, y: 78, scale: 1.05, rot: -6 },
            { x: 164, y: 102, scale: 0.96, rot: 10 },
            { x: 130, y: 108, scale: 0.92, rot: -12 },
          ];

  return (
    <div className={`relative flex items-center justify-center select-none ${dimensions}`}>
      <svg
        viewBox="0 0 220 240"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`${silhouette} orchid in ${stage} stage`}
      >
        <defs>
          <radialGradient id="sunGlow" cx="50%" cy="20%" r="65%">
            <stop
              offset="0%"
              stopColor={lightPosition === "bright" ? "#FDE68A" : lightPosition === "indirect" ? "#FEF3C7" : "#D1E3DD"}
              stopOpacity={lightPosition === "bright" ? "0.65" : lightPosition === "indirect" ? "0.45" : "0.28"}
            />
            <stop offset="100%" stopColor="#F8F6F1" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="potGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C98160" />
            <stop offset="48%" stopColor="#B86B4B" />
            <stop offset="100%" stopColor="#945136" />
          </linearGradient>
          <linearGradient id="potRim" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D79272" />
            <stop offset="100%" stopColor="#A65E40" />
          </linearGradient>
        </defs>

        {/* Ambient window light halo */}
        <circle cx="110" cy="105" r="95" fill="url(#sunGlow)" />

        {/* Subtle sun rays when bright light */}
        {lightPosition === "bright" && (
          <g stroke="#EAB308" strokeWidth="1.5" strokeLinecap="round" opacity="0.32">
            <line x1="40" y1="22" x2="62" y2="52" />
            <line x1="72" y1="14" x2="86" y2="48" />
            <line x1="108" y1="10" x2="112" y2="44" />
          </g>
        )}

        {/* Ground shadow */}
        <ellipse cx="110" cy="222" rx="52" ry="9" fill="#1C2521" opacity="0.09" />

        {/* Animated plant group */}
        <g className={swayClass} style={{ transformOrigin: "110px 180px" }}>
          {/* Flower Spike */}
          {showSpike && (
            <g>
              {silhouette === "paphiopedilum" ? (
                <path
                  d={`M110 166 Q108 ${166 - 44 * spikeHeightFactor} 116 ${166 - 82 * spikeHeightFactor}`}
                  fill="none"
                  stroke="#3E6B4F"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d={`M110 166 C106 ${166 - 45 * spikeHeightFactor}, 120 ${166 - 102 * spikeHeightFactor}, ${110 + 54 * spikeHeightFactor} ${166 - 88 * spikeHeightFactor}`}
                  fill="none"
                  stroke="#427355"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                />
              )}

              {/* Support stake */}
              <line
                x1="102"
                y1="170"
                x2="108"
                y2={168 - 76 * spikeHeightFactor}
                stroke="#8A7659"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.65"
              />

              {/* Growing spike tip */}
              {stage === "spike" && (
                <circle
                  cx={silhouette === "paphiopedilum" ? 116 : 110 + 54 * spikeHeightFactor}
                  cy={silhouette === "paphiopedilum" ? 166 - 82 * spikeHeightFactor : 166 - 88 * spikeHeightFactor}
                  r="4.5"
                  fill="#6AA378"
                />
              )}

              {/* Unopened green buds (never reveal hidden color!) */}
              {showBuds &&
                bloomNodes.map((node, i) => (
                  <g key={i} transform={`translate(${node.x}, ${node.y}) rotate(${node.rot})`}>
                    <ellipse
                      cx="0"
                      cy="0"
                      rx={6.5 * node.scale}
                      ry={9.5 * node.scale}
                      fill="#7DB383"
                      stroke="#477A57"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M-3 -4 Q0 -1 3 -4"
                      fill="none"
                      stroke="#477A57"
                      strokeWidth="1"
                      opacity="0.7"
                    />
                  </g>
                ))}

              {/* Blooms (strictly uses revealedColor) */}
              {showBlooms &&
                bloomNodes.map((node, i) => (
                  <g key={i} className={bloomPopClass}>
                    <FlowerHead
                      silhouette={silhouette}
                      color={revealedColor}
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
              {/* Upright canes */}
              <path d="M98 172 L94 112" stroke="#4D7D5C" strokeWidth="7" strokeLinecap="round" />
              <path d="M114 172 L117 104" stroke="#3F6E51" strokeWidth="7.5" strokeLinecap="round" />
              <path d="M94 134 C76 124, 68 134, 62 146" stroke={leafBase} strokeWidth="7" strokeLinecap="round" fill="none" />
              <path d="M116 126 C134 118, 144 128, 150 140" stroke={leafBase} strokeWidth="7" strokeLinecap="round" fill="none" />
              <path d="M96 150 C78 148, 66 158, 60 168" stroke={leafHighlight} strokeWidth="6" strokeLinecap="round" fill="none" />
            </g>
          ) : silhouette === "cymbidium" ? (
            <g>
              {/* Fountain grassy leaves */}
              <path d={`M108 172 Q74 124 46 ${152 + droopAngle}`} fill="none" stroke={leafBase} strokeWidth="7.5" strokeLinecap="round" />
              <path d={`M110 172 Q86 112 62 ${128 + droopAngle}`} fill="none" stroke={leafHighlight} strokeWidth="6.5" strokeLinecap="round" />
              <path d={`M112 172 Q138 114 166 ${138 + droopAngle}`} fill="none" stroke={leafBase} strokeWidth="7.5" strokeLinecap="round" />
              <path d={`M114 172 Q148 134 174 ${162 + droopAngle}`} fill="none" stroke={leafHighlight} strokeWidth="6.5" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              {/* Classic broad basal orchid leaves */}
              <path
                d={`M108 172 C84 166, 56 154, 48 ${168 + droopAngle} C54 ${180 + droopAngle}, 86 180, 108 174 Z`}
                fill={leafBase}
              />
              <path
                d={`M112 172 C136 164, 164 152, 172 ${166 + droopAngle} C166 ${178 + droopAngle}, 134 180, 112 174 Z`}
                fill={leafBase}
              />
              <path
                d={`M108 171 C86 152, 64 134, 58 ${146 + droopAngle} C64 ${160 + droopAngle}, 90 168, 108 172 Z`}
                fill={leafHighlight}
              />
              <path
                d={`M112 171 C132 152, 152 136, 160 ${148 + droopAngle} C152 ${160 + droopAngle}, 128 168, 112 172 Z`}
                fill={leafHighlight}
              />
              {/* Mottled leaf dots for Paphiopedilum */}
              {silhouette === "paphiopedilum" && (
                <g fill="#D7E6C8" opacity="0.45">
                  <ellipse cx="78" cy="154" rx="5" ry="2.2" transform="rotate(-12 78 154)" />
                  <ellipse cx="140" cy="154" rx="5" ry="2.2" transform="rotate(14 140 154)" />
                  <ellipse cx="68" cy="166" rx="4.5" ry="2" />
                </g>
              )}
            </g>
          )}

          {/* Resting badge Zzz / quiet leaf curl */}
          {stage === "resting" && (
            <g fill="#6B7C74" opacity="0.7" fontSize="11" fontWeight="600">
              <text x="148" y="132">z</text>
              <text x="157" y="122" fontSize="13">z</text>
            </g>
          )}
        </g>

        {/* Bark mix mound */}
        <ellipse cx="110" cy="175" rx="34" ry="8" fill={isOverwatered ? "#3C2F27" : "#5D4536"} />
        {isOverwatered && (
          <ellipse cx="110" cy="176" rx="22" ry="3.5" fill="#63A4B8" opacity="0.45" />
        )}

        {/* Terracotta Pot */}
        <path
          d="M72 175 L82 218 C83 221, 95 223, 110 223 C125 223, 137 221, 138 218 L148 175 Z"
          fill="url(#potGrad)"
        />
        <rect x="68" y="168" width="84" height="11" rx="5" fill="url(#potRim)" />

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
      </svg>
    </div>
  );
}
