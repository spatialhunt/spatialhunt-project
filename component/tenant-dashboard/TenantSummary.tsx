"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/services/http";
import type { TenantSummary } from "@/lib/tenant-summary";

type Value = {
  summary: TenantSummary | null;
  loading: boolean;
  failed: boolean;
  reload: () => void;
};

const SummaryContext = createContext<Value>({
  summary: null,
  loading: true,
  failed: false,
  reload: () => {},
});

/** Loads the tenant's numbers once and refreshes them every minute while the tab is open. */
export function TenantSummaryProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<TenantSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<TenantSummary>("/api/tenant/summary", {}, true).then(
      (s) => {
        if (cancelled) return;
        setSummary(s);
        setFailed(false);
        setLoading(false);
      },
      () => {
        if (cancelled) return;
        setFailed(true); // keep the last numbers we had, if any
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [tick]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") setTick((n) => n + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  const value = useMemo(() => ({ summary, loading, failed, reload }), [summary, loading, failed, reload]);

  return <SummaryContext.Provider value={value}>{children}</SummaryContext.Provider>;
}

export function useTenantSummary(): Value {
  return useContext(SummaryContext);
}