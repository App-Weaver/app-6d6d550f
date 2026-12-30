"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrchidariumApp } from "@/components/orchidarium-app";
import {
  createHubBridge,
  isEmbeddedInHub,
  setHubAuthToken,
  type GameProgressReport,
  type HubAuthSession,
  type HubBridge,
} from "@/lib/hub-bridge";
import { HubNavigationProvider } from "./navigation";

export function HubApp() {
  const [pathname, setPathname] = useState("/");
  const [hubSession, setHubSession] = useState<HubAuthSession | null>(null);
  const embedded = useMemo(() => isEmbeddedInHub(), []);
  const bridgeRef = useRef<HubBridge | null>(null);

  useEffect(() => {
    let active = true;
    const bridge = createHubBridge({
      onAuthChange(session) {
        if (!active) return;
        setHubAuthToken(session?.accessToken ?? null);
        setHubSession(session);
      },
    });
    bridgeRef.current = bridge;

    void bridge.getAuthSession().then((session) => {
      if (!active) return;
      setHubAuthToken(session?.accessToken ?? null);
      setHubSession(session);
    });

    return () => {
      active = false;
      bridge.destroy();
      bridgeRef.current = null;
    };
  }, []);

  const handleReportProgress = useCallback((report: GameProgressReport) => {
    void bridgeRef.current?.reportProgress(report);
  }, []);

  const navigate = useCallback((href: string) => {
    const [rawPath = "/"] = href.split("?");
    setPathname(rawPath || "/");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0 });
    }
  }, []);

  return (
    <HubNavigationProvider value={navigate}>
      {pathname === "/auth" ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-[#F8F6F1] p-8 text-center">
          <p className="text-sm text-[#52605A]">
            {hubSession
              ? `Signed in via Game Hub as ${hubSession.user.name || hubSession.user.email}. Manage your account from the Game Hub lobby.`
              : "Sign in from the Game Hub lobby to sync your orchids and bloom collection across devices."}
          </p>
          <div className="flex items-center gap-2">
            {embedded && (
              <button
                type="button"
                onClick={() => bridgeRef.current?.exitToHub()}
                className="rounded-xl bg-[#2F5D50] px-4 py-2 text-sm font-semibold text-white"
              >
                Open Game Hub Lobby
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/")}
              className="rounded-xl border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-[#1C2521]"
            >
              Back to Garden
            </button>
          </div>
        </main>
      ) : (
        <OrchidariumApp
          hubSession={hubSession}
          isHubEmbedded={embedded}
          onReportHubProgress={handleReportProgress}
        />
      )}
    </HubNavigationProvider>
  );
}
