"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/services/http";
import { describeApiError } from "@/lib/form-helpers";

type LoadState<T> = { data: T | null; loading: boolean; error: string | null; notFound: boolean };

/**
 * Loads data once and again on reload(). Never falls back to fake data:
 * a failure becomes `error`, a 404 becomes `notFound`.
 * Pass a stable `loader` (a module-level function, or useCallback).
 */
export function useLoad<T>(loader: () => Promise<T>) {
  const [state, setState] = useState<LoadState<T>>({
    data: null,
    loading: true,
    error: null,
    notFound: false,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loader().then(
      (data) => {
        if (!cancelled) setState({ data, loading: false, error: null, notFound: false });
      },
      (err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setState({ data: null, loading: false, error: null, notFound: true });
          return;
        }
        const d = describeApiError(err);
        setState({
          data: null,
          loading: false,
          error: d.network
            ? "Could not reach the server. Check your connection and try again."
            : d.message,
          notFound: false,
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [loader, tick]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setTick((n) => n + 1);
  }, []);

  /** Update loaded data locally after a successful action. */
  const setData = useCallback((updater: (prev: T | null) => T | null) => {
    setState((s) => ({ ...s, data: updater(s.data) }));
  }, []);

  return { ...state, reload, setData };
}