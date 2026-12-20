import { NavLink, Outlet } from "react-router";
import { useNow } from "../hooks/useNow";
import { ago, hoursSince, plural } from "../lib/format";
import { useGraphStore } from "../store/graph";
import { useThemeStore } from "../store/theme";

const STALE_HOURS = 12;

const btn =
  "rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink";

function Updated() {
  const at = useGraphStore((s) => s.graph?.generated_at);
  const now = useNow(30_000);
  if (!at) return null;
  const stale = hoursSince(at, now) > STALE_HOURS;
  return (
    <span
      className={`text-xs ${stale ? "font-medium text-needed-ink" : "text-muted"}`}
      title={
        stale
          ? "Installs and removals since then won't show. Press Refresh to read Homebrew again."
          : undefined
      }
    >
      Updated {ago(at, now)}
    </span>
  );
}

function Tabs() {
  const removable = useGraphStore((s) => s.counts.removable);
  const tabs = [
    { to: "/packages", label: "Packages", badge: 0 },
    { to: "/commands", label: "Commands", badge: 0 },
    { to: "/cleanup", label: "Cleanup", badge: removable },
    { to: "/insights", label: "Insights", badge: 0 },
  ];
  return (
    <nav aria-label="Sections" className="flex gap-5">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            `-mb-px flex items-center gap-1.5 border-b-2 pb-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
              isActive
                ? "border-ink text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`
          }
        >
          {t.label}
          {t.badge > 0 && (
            <span className="rounded-full bg-orphan px-1.5 text-xs font-semibold tabular-nums text-white">
              {t.badge}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md p-8 text-center">
      <h2 className="text-base font-semibold">Couldn't read Homebrew</h2>
      <p className="mt-2 break-words font-mono text-xs text-muted">{message}</p>
      <p className="mt-3 text-sm text-muted">
        Check that <code className="font-mono">brew</code> runs in the terminal
        where the server started.
      </p>
      <button className={`${btn} mt-4`} onClick={retry}>
        Try again
      </button>
    </div>
  );
}

export default function AppShell() {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggle);
  const graph = useGraphStore((s) => s.graph);
  const counts = useGraphStore((s) => s.counts);
  const error = useGraphStore((s) => s.error);
  const refreshing = useGraphStore((s) => s.refreshing);
  const refresh = useGraphStore((s) => s.refresh);
  const load = useGraphStore((s) => s.load);

  return (
    <div className="flex h-screen flex-col">
      <header className="flex shrink-0 flex-wrap items-end gap-x-6 gap-y-2 border-b border-line bg-surface px-5 pt-3">
        <div className="flex items-baseline gap-4 pb-2">
          <h1 className="text-lg font-semibold tracking-tight">
            Brew dependency map
          </h1>
          {graph && (
            <p className="text-sm text-muted">
              {plural(counts.formulae, "formula", "formulae")} and{" "}
              {plural(counts.casks, "cask")}
            </p>
          )}
        </div>

        <Tabs />

        <div className="ml-auto flex items-center gap-3 pb-2">
          <Updated />
          <button
            className={btn}
            aria-pressed={theme === "dark"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <button
            className="rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-50"
            disabled={refreshing}
            onClick={refresh}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      {graph && error && (
        <div
          role="alert"
          className="shrink-0 border-b border-line bg-surface px-5 py-2 text-sm text-orphan"
        >
          Refresh failed: {error}
        </div>
      )}

      <main className="min-h-0 flex-1 overflow-auto">
        {graph ? (
          <Outlet />
        ) : error ? (
          <LoadError message={error} retry={load} />
        ) : (
          <p className="p-5 text-sm text-muted">Reading Homebrew…</p>
        )}
      </main>
    </div>
  );
}
