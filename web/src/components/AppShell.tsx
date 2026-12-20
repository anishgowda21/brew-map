import { NavLink, Outlet } from "react-router";
import { useNow } from "../hooks/useNow";
import { ago, hoursSince } from "../lib/format";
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
      className={`text-xs max-md:hidden ${stale ? "font-medium text-needed-ink" : "text-muted"}`}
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

const iconBtn =
  "flex size-8 items-center justify-center rounded-md border border-line hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink";

function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {dark ? (
        <>
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </>
      ) : (
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      )}
    </svg>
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
    <nav aria-label="Sections" className="flex gap-5 self-stretch">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            `-mb-px flex items-center gap-1.5 border-b-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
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
    <div role="alert" className="mx-auto h-full max-w-md overflow-auto p-8 text-center">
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
  const error = useGraphStore((s) => s.error);
  const refreshing = useGraphStore((s) => s.refreshing);
  const refresh = useGraphStore((s) => s.refresh);
  const load = useGraphStore((s) => s.load);

  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-11 shrink-0 items-center gap-5 border-b border-line bg-surface px-4">
        <h1 className="shrink-0 text-base font-semibold tracking-tight">Brew dependency map</h1>
        <Tabs />
        <div className="ml-auto flex items-center gap-2">
          <Updated />
          <button
            className={iconBtn}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            onClick={toggleTheme}
          >
            <ThemeIcon dark={theme === "dark"} />
          </button>
          <button
            className="rounded-md bg-ink px-3 py-1 text-sm font-medium text-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-50"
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

      <main className="min-h-0 flex-1 overflow-hidden">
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
