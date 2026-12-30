import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/server";
import { loadUserGarden, saveUserGarden } from "@/lib/orchid-db";
import { sanitizeGardenState, simulateGardenToNow } from "@/lib/orchid-sim";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { garden: loaded, existed, dbAvailable } = await loadUserGarden(session);
    if (!dbAvailable) {
      return NextResponse.json(
        { error: "Database is not configured yet.", dbAvailable: false },
        { status: 503 },
      );
    }

    const now = Date.now();
    const { garden, awaySummary, discoveries } = simulateGardenToNow(loaded, now, {
      generateAwaySummary: existed,
    });

    if (existed) {
      const bloomDelta = discoveries.length;
      const newDiscoveries = discoveries.filter((d) => d.isNewColor).length;
      await saveUserGarden(session, garden, {
        blooms: bloomDelta,
        newDiscoveries,
      });
    }

    return NextResponse.json({
      existed,
      garden,
      awaySummary,
      discoveries,
    });
  } catch (error) {
    console.error("GET /api/garden failed:", error);
    return NextResponse.json({ error: "Could not load your garden." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      garden?: unknown;
      activityDelta?: { careActions?: number; blooms?: number; newDiscoveries?: number };
    } | null;

    if (!body || !body.garden) {
      return NextResponse.json({ error: "Missing garden payload." }, { status: 400 });
    }

    const sanitized = sanitizeGardenState(body.garden, Date.now());
    const result = await saveUserGarden(session, sanitized, body.activityDelta);

    if (!result.dbAvailable) {
      return NextResponse.json(
        { error: "Database is not configured yet.", dbAvailable: false },
        { status: 503 },
      );
    }

    return NextResponse.json({ ok: true, updatedAt: sanitized.updatedAt });
  } catch (error) {
    console.error("PUT /api/garden failed:", error);
    return NextResponse.json({ error: "Could not save your garden." }, { status: 500 });
  }
}
