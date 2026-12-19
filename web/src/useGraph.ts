import { useCallback, useEffect, useState } from "react";
import { fetchGraph, refreshGraph } from "./api";
import type { Graph } from "./types";

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function useGraph() {
  const [graph, setGraph] = useState<Graph | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let live = true;
    fetchGraph()
      .then((g) => live && setGraph(g))
      .catch((e) => live && setError(message(e)));
    return () => {
      live = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      setGraph(await refreshGraph());
    } catch (e) {
      setError(message(e));
    } finally {
      setRefreshing(false);
    }
  }, []);

  return { graph, error, refreshing, refresh };
}
