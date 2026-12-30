import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/server";
import { loadUserDailyActivity } from "@/lib/orchid-db";
import type { GameProgressReport } from "@/lib/hub-bridge";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { synced: false, reason: "unauthorized", reports: [] as GameProgressReport[] },
      { status: 401 },
    );
  }

  const rawDays = Number(req.nextUrl.searchParams.get("days") ?? 14);
  const days = Number.isFinite(rawDays) ? Math.min(60, Math.max(1, Math.floor(rawDays))) : 14;

  try {
    const rows = await loadUserDailyActivity(session, days);
    const reports: GameProgressReport[] = rows.map((row) => ({
      date: row.activity_date,
      status: row.blooms > 0 ? "solved" : "in-progress",
      summaryNote:
        row.blooms > 0
          ? `${row.blooms} bloom${row.blooms === 1 ? "" : "s"}, ${row.care_actions} care actions`
          : `${row.care_actions} care action${row.care_actions === 1 ? "" : "s"}`,
      metrics: {
        score: row.blooms * 100 + row.new_discoveries * 50 + row.care_actions * 5,
        moves: row.care_actions,
      },
      updatedAt: row.updated_at,
    }));

    return NextResponse.json({
      synced: true,
      days,
      reports,
    });
  } catch (error) {
    console.error("GET /api/hub-summary failed:", error);
    return NextResponse.json({
      synced: false,
      days,
      reports: [] as GameProgressReport[],
    });
  }
}
