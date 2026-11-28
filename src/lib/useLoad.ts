import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/api/client";

/** Load once, with refresh. `load` should be stable (wrap in useCallback) or depend only on state you want to re-run on. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const run = useCallback(async () => {
    setLoading(true);
    try {
      setData(await load());
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    run();
  }, [run]);
  return { data, error, loading, reload: run };
}
