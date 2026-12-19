import { toggleTheme, useTheme } from "./theme";
import { useGraph } from "./useGraph";

const btn =
  "rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink";

export default function App() {
  const theme = useTheme();
  const { graph, error, refreshing, refresh } = useGraph();

  return (
    <div className="min-h-screen">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-5 py-3">
        <h1 className="text-lg font-semibold tracking-tight">
          Brew dependency map
        </h1>
        <div className="ml-auto flex items-center gap-2">
          <button
            className={btn}
            aria-pressed={theme === "dark"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <button
            className="rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-bg disabled:opacity-50"
            disabled={refreshing}
            onClick={refresh}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      <main className="p-5 text-sm">
        {graph ? (
          <p>
            {graph.nodes.filter((n) => n.type === "formula").length} formulae,{" "}
            {graph.nodes.filter((n) => n.type === "cask").length} casks,{" "}
            {graph.nodes.filter((n) => n.removable).length} removable.
          </p>
        ) : !error ? (
          <p className="text-muted">Reading Homebrew…</p>
        ) : null}
        {error && (
          <p className="mt-2 text-orphan">Couldn't load the graph: {error}</p>
        )}
      </main>
    </div>
  );
}
