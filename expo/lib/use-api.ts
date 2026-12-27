import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { BackendUnavailableError } from "./lovable-api";

export type ApiState<T> = {
  data: T | null;
  loading: boolean;
  /** "unavailable": this preview has no backend; "failed": the request did not work. */
  error: "unavailable" | "failed" | null;
  reload: () => void;
  setData: (next: T) => void;
};

/** Loads when the screen gains focus and again on reload; keeps the last data on screen while it refreshes. */
export function useApi<T>(load: () => Promise<T>): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiState<T>["error"]>(null);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(() => {
    setLoading(true);
    loader
      .current()
      .then((next) => {
        setData(next);
        setError(null);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof BackendUnavailableError ? "unavailable" : "failed");
      })
      .finally(() => setLoading(false));
  }, []);

  useFocusEffect(reload);

  return { data, loading, error, reload, setData };
}
