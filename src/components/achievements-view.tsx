"use client";

import { CheckCircle2, Trophy, X } from "lucide-react";
import {
  getAchievementById,
  getAchievementProgressList,
  getOrchidCapacity,
  getSpotsOpenedByAchievements,
  getSpotsRemainingToCeiling,
  MAX_ORCHID_CAPACITY_CEILING,
  type AchievementDefinition,
} from "@/lib/orchid-achievements";
import type { GardenState } from "@/lib/orchid-sim";

interface AchievementsViewProps {
  garden: GardenState;
  reducedMotion?: boolean;
  onDismissAchievementNotices?: () => void;
}

export function AchievementsView({
  garden,
  reducedMotion = false,
  onDismissAchievementNotices,
}: AchievementsViewProps) {
  const orchidCapacity = getOrchidCapacity(garden);
  const achievements = getAchievementProgressList(garden);
  const unlockedAchievementCount = achievements.filter((a) => a.unlocked).length;
  const spotsOpened = getSpotsOpenedByAchievements(garden);
  const spotsRemainingToCeiling = getSpotsRemainingToCeiling(garden);

  const pendingAchievements = (garden.pendingAchievementNoticeIds ?? [])
    .map((id) => getAchievementById(id))
    .filter((def): def is AchievementDefinition => Boolean(def));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-24">
      {/* Dismissible Achievement Unlock Note */}
      {pendingAchievements.length > 0 && (
        <div
          role="status"
          className={`${
            reducedMotion ? "" : "animate-notice-in"
          } flex items-start justify-between gap-3 rounded-2xl border border-[#C6DFD3] bg-[#EDF6F1] px-4 py-3 text-xs text-[#1E4337] shadow-xs`}
        >
          <div className="flex items-start gap-2.5">
            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#2F5D50]" />
            <div className="leading-relaxed">
              <p className="font-semibold text-[#1C2521]">
                {pendingAchievements.length === 1
                  ? `${pendingAchievements[0].title} unlocked — 1 orchid spot opened`
                  : `${pendingAchievements.length} achievements unlocked — ${pendingAchievements.length} orchid spots opened`}
              </p>
              <p className="mt-0.5 text-[#36564B]">
                {pendingAchievements.map((a) => a.title).join(", ")}
              </p>
            </div>
          </div>
          {onDismissAchievementNotices && (
            <button
              type="button"
              onClick={onDismissAchievementNotices}
              aria-label="Dismiss achievement note"
              className="shrink-0 rounded-full p-1 text-[#2F5D50] transition hover:bg-[#DCECE3]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Achievements Progress Summary */}
      <section
        aria-label="Achievements progress summary"
        className="rounded-3xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
              Progression
            </p>
            <h2 className="mt-0.5 text-xl font-semibold text-[#1C2521]">
              {unlockedAchievementCount} of {achievements.length} achievements unlocked
            </h2>
            <p className="mt-0.5 text-xs text-[#52605A]">
              Each milestone opens one extra orchid spot immediately, up to{" "}
              {MAX_ORCHID_CAPACITY_CEILING} spots.
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EDF6F1] text-[#2F5D50]">
            <Trophy className="h-5 w-5" />
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-[#F8F6F1] py-2">
            <div className="font-mono text-sm font-semibold text-[#1C2521]">
              {unlockedAchievementCount}/{achievements.length}
            </div>
            <div className="text-[11px] text-[#52605A]">Unlocked</div>
          </div>
          <div className="rounded-xl bg-[#F8F6F1] py-2">
            <div className="font-mono text-sm font-semibold text-[#2F5D50]">
              {orchidCapacity} ({spotsOpened > 0 ? `+${spotsOpened}` : "+0"})
            </div>
            <div className="text-[11px] text-[#52605A]">Spots Opened</div>
          </div>
          <div className="rounded-xl bg-[#F8F6F1] py-2">
            <div className="font-mono text-sm font-semibold text-[#1C2521]">
              {spotsRemainingToCeiling}
            </div>
            <div className="text-[11px] text-[#52605A]">
              To {MAX_ORCHID_CAPACITY_CEILING} Ceiling
            </div>
          </div>
        </div>
      </section>

      {/* Full Achievement List */}
      <div className="space-y-2.5">
        {achievements.map((item) => {
          const pct = Math.round(item.ratio * 100);
          return (
            <article
              key={item.definition.id}
              className={`rounded-3xl border p-4 transition ${
                item.unlocked
                  ? "border-[#C6DFD3] bg-[#F3FAF6] shadow-xs"
                  : "border-[#E6E2D8] bg-white shadow-2xs"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl ${
                      item.unlocked
                        ? "bg-[#2F5D50] text-white"
                        : "bg-[#F3EFE6] text-[#6B7872]"
                    }`}
                  >
                    {item.unlocked ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Trophy className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#1C2521]">
                      {item.definition.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#52605A]">{item.definition.goal}</p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    item.unlocked
                      ? "bg-[#DCECE3] text-[#1F4A3D]"
                      : "border border-[#E6E2D8] bg-[#FAF8F4] text-[#4A5B52]"
                  }`}
                >
                  {item.unlocked ? "+1 spot opened" : "+1 orchid spot"}
                </span>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={
                      item.unlocked
                        ? "font-semibold text-[#265244]"
                        : "font-medium text-[#52605A]"
                    }
                  >
                    {item.progressLabel}
                  </span>
                  <span className="font-mono text-[#6B7872]">
                    {item.unlocked ? "Unlocked" : `${pct}%`}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E3D9]"
                  role="progressbar"
                  aria-valuenow={item.current}
                  aria-valuemin={0}
                  aria-valuemax={item.target}
                  aria-label={`${item.definition.title}: ${item.progressLabel}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.unlocked ? "bg-[#2F5D50]" : "bg-[#7FA697]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
