import { getSessionUserIds, type VerifiedSession } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import {
  createInitialGardenState,
  sanitizeGardenState,
  type GardenState,
} from "@/lib/orchid-sim";

let schemaEnsured = false;

async function ensureSchema(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  if (schemaEnsured) return true;

  await sql`
    CREATE TABLE IF NOT EXISTS orchidarium_gardens (
      user_id TEXT PRIMARY KEY,
      state JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS orchidarium_daily_activity (
      user_id TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      care_actions INTEGER NOT NULL DEFAULT 0,
      blooms INTEGER NOT NULL DEFAULT 0,
      new_discoveries INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, activity_date)
    )
  `;

  schemaEnsured = true;
  return true;
}

export async function loadUserGarden(
  session: VerifiedSession,
): Promise<{ garden: GardenState; existed: boolean; dbAvailable: boolean }> {
  const ready = await ensureSchema();
  const sql = getSql();
  if (!ready || !sql) {
    return { garden: createInitialGardenState(), existed: false, dbAvailable: false };
  }

  const userIds = getSessionUserIds(session);
  const rows = await sql`
    SELECT user_id, state, updated_at
    FROM orchidarium_gardens
    WHERE user_id = ANY(${userIds})
    ORDER BY updated_at DESC
    LIMIT 1
  `;

  const row = rows[0];
  if (!row || !row.state) {
    return { garden: createInitialGardenState(), existed: false, dbAvailable: true };
  }

  return {
    garden: sanitizeGardenState(row.state),
    existed: true,
    dbAvailable: true,
  };
}

export async function saveUserGarden(
  session: VerifiedSession,
  garden: GardenState,
  activityDelta?: { careActions?: number; blooms?: number; newDiscoveries?: number },
): Promise<{ saved: boolean; dbAvailable: boolean }> {
  const ready = await ensureSchema();
  const sql = getSql();
  if (!ready || !sql) {
    return { saved: false, dbAvailable: false };
  }

  const primaryUserId = session.user.id;
  const serialized = JSON.stringify(garden);

  await sql`
    INSERT INTO orchidarium_gardens (user_id, state, updated_at)
    VALUES (${primaryUserId}, ${serialized}::jsonb, NOW())
    ON CONFLICT (user_id)
    DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()
  `;

  const careDelta = Math.max(0, Math.floor(activityDelta?.careActions ?? 0));
  const bloomDelta = Math.max(0, Math.floor(activityDelta?.blooms ?? 0));
  const discoveryDelta = Math.max(0, Math.floor(activityDelta?.newDiscoveries ?? 0));

  if (careDelta > 0 || bloomDelta > 0 || discoveryDelta > 0) {
    const today = new Date().toISOString().slice(0, 10);
    await sql`
      INSERT INTO orchidarium_daily_activity (
        user_id,
        activity_date,
        care_actions,
        blooms,
        new_discoveries,
        updated_at
      )
      VALUES (
        ${primaryUserId},
        ${today},
        ${careDelta},
        ${bloomDelta},
        ${discoveryDelta},
        NOW()
      )
      ON CONFLICT (user_id, activity_date)
      DO UPDATE SET
        care_actions = orchidarium_daily_activity.care_actions + EXCLUDED.care_actions,
        blooms = orchidarium_daily_activity.blooms + EXCLUDED.blooms,
        new_discoveries = orchidarium_daily_activity.new_discoveries + EXCLUDED.new_discoveries,
        updated_at = NOW()
    `;
  }

  return { saved: true, dbAvailable: true };
}

export interface DailyActivityRow {
  activity_date: string;
  care_actions: number;
  blooms: number;
  new_discoveries: number;
  updated_at: string;
}

export async function loadUserDailyActivity(
  session: VerifiedSession,
  days: number,
): Promise<DailyActivityRow[]> {
  const ready = await ensureSchema();
  const sql = getSql();
  if (!ready || !sql) {
    return [];
  }

  const userIds = getSessionUserIds(session);
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const rows = await sql`
    SELECT
      activity_date,
      SUM(care_actions)::int AS care_actions,
      SUM(blooms)::int AS blooms,
      SUM(new_discoveries)::int AS new_discoveries,
      MAX(updated_at) AS updated_at
    FROM orchidarium_daily_activity
    WHERE user_id = ANY(${userIds})
      AND activity_date >= ${cutoff}
    GROUP BY activity_date
    ORDER BY activity_date DESC
  `;

  return rows.map((r) => ({
    activity_date: String(r.activity_date),
    care_actions: Number(r.care_actions ?? 0),
    blooms: Number(r.blooms ?? 0),
    new_discoveries: Number(r.new_discoveries ?? 0),
    updated_at:
      r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at ?? new Date().toISOString()),
  }));
}
