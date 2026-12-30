import { NextRequest, NextResponse } from "next/server";
import { runAppAi } from "@/lib/app-ai";
import { getSpecies } from "@/lib/orchid-catalog";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    speciesId?: string;
    nickname?: string;
    stage?: string;
    health?: number;
    moisture?: number;
    humidity?: number;
    nutrients?: number;
    lightPosition?: string;
    potFreshness?: number;
    issues?: string[];
  } | null;

  if (!body || typeof body.speciesId !== "string") {
    return NextResponse.json(
      { ok: false, message: "Missing orchid details for care advice." },
      { status: 400 },
    );
  }

  const species = getSpecies(body.speciesId);
  const nickname =
    typeof body.nickname === "string" && body.nickname.trim()
      ? body.nickname.trim().slice(0, 40)
      : species.commonName;

  const summaryInput = [
    `Orchid: ${nickname} (${species.name} / ${species.commonName})`,
    `Stage: ${String(body.stage ?? "leaves")}`,
    `Health: ${Math.round(Number(body.health ?? 80))}%`,
    `Moisture: ${Math.round(Number(body.moisture ?? 55))}% (ideal ${species.idealMoisture[0]}-${species.idealMoisture[1]}%)`,
    `Light: ${String(body.lightPosition ?? "indirect")} (ideal ${species.idealLight})`,
    `Humidity: ${Math.round(Number(body.humidity ?? 60))}% (ideal ${species.idealHumidity[0]}-${species.idealHumidity[1]}%)`,
    `Nutrients: ${Math.round(Number(body.nutrients ?? 60))}% (ideal ${species.idealNutrients[0]}-${species.idealNutrients[1]}%)`,
    `Pot freshness: ${Math.round(Number(body.potFreshness ?? 90))}%`,
    `Active issues: ${Array.isArray(body.issues) && body.issues.length > 0 ? body.issues.join(", ") : "none"}`,
  ].join("\n");

  const result = await runAppAi({
    operation: "summarize",
    input: summaryInput,
    instructions:
      "Write a calm, encouraging 2-sentence botanical care note explaining what this orchid needs next. Plain text only, no markdown or bullet points.",
    maxOutputTokens: 120,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, message: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    note: result.output.trim(),
  });
}
