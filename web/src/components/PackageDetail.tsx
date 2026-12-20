import { useEffect } from "react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { installedOn } from "../lib/format";
import { cleanupPath } from "../lib/routes";
import { describeStatus } from "../status";
import { useGraphStore } from "../store/graph";
import { useViewStore, viewActions } from "../store/view";
import type { Pkg } from "../types";
import CommandsTab from "./CommandsTab";
import CopyButton from "./CopyButton";
import DependencyGraph from "./DependencyGraph";
import { PkgShape } from "./PkgShape";

const TONE = {
  removable: "border-orphan",
  leaf: "border-line",
  shared: "border-formula",
} as const;
const BADGE = {
  removable: "border-orphan text-orphan",
  shared: "border-formula text-formula",
  leaf: "border-line text-muted",
} as const;

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`-mb-px border-b-2 pb-2 pt-3 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
        active
          ? "border-ink text-ink"
          : "border-transparent text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function ChainControls() {
  const chain = useViewStore((s) => s.chain);
  const helpOpen = useViewStore((s) => s.helpOpen);
  const seg = (on: boolean) =>
    `px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${
      on ? "bg-ink text-bg" : "bg-surface hover:bg-soft"
    }`;
  return (
    <div className="ml-auto flex items-center gap-3 self-center py-1.5">
      <span className="text-xs text-muted">Show</span>
      <div className="inline-flex divide-x divide-line overflow-hidden rounded-md border border-line">
        <button
          type="button"
          aria-pressed={!chain}
          className={seg(!chain)}
          onClick={() => viewActions.setChain(false)}
        >
          Direct links
        </button>
        <button
          type="button"
          aria-pressed={chain}
          className={seg(chain)}
          onClick={() => viewActions.setChain(true)}
        >
          Full chain
        </button>
      </div>
      <button
        type="button"
        aria-expanded={helpOpen}
        aria-controls="chain-help"
        aria-label="What is the difference between direct links and full chain?"
        title="What's the difference?"
        onClick={viewActions.toggleHelp}
        className="flex size-5 items-center justify-center rounded-full border border-muted text-xs font-semibold text-muted hover:border-ink hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 focus-visible:ring-offset-surface"
      >
        ?
      </button>
    </div>
  );
}

export default function PackageDetail({ pkg }: { pkg: Pkg }) {
  const byId = useGraphStore((s) => s.byId);
  const helpOpen = useViewStore((s) => s.helpOpen);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "commands" ? "commands" : "deps";
  const setTab = (t: "deps" | "commands") =>
    setParams(t === "deps" ? {} : { tab: t }, { replace: true });

  useEffect(() => {
    document.title = `${pkg.name}, Brew dependency map`;
    return () => {
      document.title = "Brew dependency map";
    };
  }, [pkg.name]);

  const status = describeStatus(pkg, byId);
  const meta = [
    pkg.type === "cask" ? "Cask" : "Formula",
    pkg.tap && `from ${pkg.tap}`,
    pkg.version && `version ${pkg.version}`,
  ]
    .filter(Boolean)
    .join(", ");
  const when = installedOn(pkg.installed_at);
  const reason = `${pkg.on_request ? "Installed on request" : "Installed as a dependency"}${when ? `, ${when}` : ""}.`;
  const homepage = /^https?:\/\//.test(pkg.homepage ?? "")
    ? pkg.homepage
    : undefined;

  return (
    <section
      aria-label="Selected package"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <details className="group shrink-0 border-b border-line bg-surface">
        <summary className="cursor-pointer list-none px-4 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink [&::-webkit-details-marker]:hidden">
          <div className="flex items-center gap-3">
            <PkgShape pkg={pkg} size="md" />
            <h2
              title={pkg.name}
              className="min-w-0 truncate font-mono text-base font-semibold"
            >
              {pkg.name}
            </h2>
            {pkg.version && (
              <span className="shrink-0 text-xs text-muted">{pkg.version}</span>
            )}
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${BADGE[status.tone]}`}
            >
              {status.tone === "removable"
                ? "Removable"
                : status.tone === "shared"
                  ? pkg.needed_by.length > 0
                    ? `Needed by ${pkg.needed_by.length}`
                    : "Kept"
                  : "Leaf"}
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted">
              Details
              <span
                aria-hidden
                className="transition-transform group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </div>
          {pkg.desc && (
            <p className="mt-0.5 truncate pl-6 text-xs text-muted">
              {pkg.desc}
            </p>
          )}
        </summary>

        <div className="space-y-3 px-4 pb-3 text-sm">
          <p className="text-muted">
            {meta}
            {homepage && (
              <a
                href={homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-3 font-medium text-formula underline underline-offset-2"
              >
                Homepage
              </a>
            )}
          </p>
          {pkg.desc && <p>{pkg.desc}</p>}
          <div className={`border-l-4 bg-soft px-3 py-2 ${TONE[status.tone]}`}>
            <p>{status.text}</p>
            {status.because && (
              <p className="mt-1 font-mono text-xs">
                {status.because.join(", ")}
              </p>
            )}
            <p className="mt-1 text-xs text-muted">{reason}</p>
          </div>
          <Link
            to={cleanupPath(pkg.id)}
            className="inline-block font-medium text-formula underline underline-offset-2"
          >
            What would happen if I remove this?
          </Link>
          {pkg.removable && (
            <div className="rounded-md bg-soft p-3">
              <p className="text-xs text-muted">
                To preview what Homebrew itself would remove, run:
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate font-mono text-xs">
                  brew autoremove --dry-run
                </code>
                <CopyButton text="brew autoremove --dry-run" />
              </div>
            </div>
          )}
        </div>
      </details>

      <div
        role="tablist"
        className="flex shrink-0 flex-wrap items-end gap-x-6 border-b border-line bg-surface px-4"
      >
        <TabButton active={tab === "deps"} onClick={() => setTab("deps")}>
          Dependencies
        </TabButton>
        <TabButton
          active={tab === "commands"}
          onClick={() => setTab("commands")}
        >
          Commands{" "}
          <span className="font-normal tabular-nums text-muted">
            {pkg.executables.length}
          </span>
        </TabButton>
        {tab === "deps" && <ChainControls />}
      </div>

      {tab === "deps" && helpOpen && (
        <div
          id="chain-help"
          className="shrink-0 border-b border-line bg-surface px-4 pb-3 pt-3 text-sm text-muted"
        >
          <p>
            <span className="font-medium text-ink">Direct links</span> shows
            only the packages one step away: what the selected package needs,
            and what needs it.
          </p>
          <p className="mt-1.5">
            <span className="font-medium text-ink">Full chain</span> keeps
            following those links: what its dependencies need in turn, and what
            needs the packages that need it. For example, if wget needs
            openssl@3 and openssl@3 needs ca-certificates, Direct links on wget
            shows only openssl@3, while Full chain also shows ca-certificates.
          </p>
        </div>
      )}

      <div
        key={`${pkg.id}:${tab}`}
        role="tabpanel"
        className={`relative min-h-0 flex-1 bg-bg ${
          tab === "deps" ? "" : "overflow-auto"
        }`}
      >
        {tab === "deps" ? (
          <DependencyGraph pkg={pkg} />
        ) : (
          <CommandsTab pkg={pkg} />
        )}
      </div>
    </section>
  );
}
