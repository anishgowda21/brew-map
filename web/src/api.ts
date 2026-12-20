import type { Graph } from "./types";

const GRAPH_VERSION = 5;

async function request(path: string, init?: RequestInit): Promise<Graph> {
  const res = await fetch(path, init);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? res.statusText);
  if (!body || body.version !== GRAPH_VERSION || !Array.isArray(body.nodes)) {
    throw new Error(
      "The server and the page are out of sync. Rebuild one of them.",
    );
  }
  return body as Graph;
}

export const fetchGraph = () => request("/api/graph");
export const refreshGraph = () => request("/api/refresh", { method: "POST" });
