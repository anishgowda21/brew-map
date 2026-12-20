import { isLinked, type Pkg } from "../types";
import { useUiStore } from "../store/ui";
import CopyButton from "./CopyButton";

export default function CommandsTab({ pkg }: { pkg: Pkg }) {
  const query = useUiStore((s) => s.query.trim().toLowerCase());

  if (pkg.executables.length === 0) {
    return (
      <div className="p-6 text-sm text-muted">
        This package installs no commands. That's typical for libraries.
      </div>
    );
  }

  const none = pkg.executables.every((e) => !isLinked(e));

  return (
    <div className="p-6">
      <h3 className="text-sm font-semibold">
        Commands{" "}
        <span className="font-normal tabular-nums text-muted">
          {pkg.executables.length}
        </span>
      </h3>
      {none && (
        <p className="mt-2 border-l-4 border-needed bg-soft px-3 py-2 text-sm">
          None of these are linked into Homebrew's bin folder, so typing the
          name won't run them. The package is keg-only, or other packages
          already own these names. Use the full path.
        </p>
      )}
      <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
        {pkg.executables.map((e) => {
          const hit = query !== "" && e.name.toLowerCase().includes(query);
          return (
            <li
              key={e.path}
              className={`flex items-center gap-3 px-3 py-2 ${hit ? "bg-soft" : ""}`}
            >
              <code
                title={e.name}
                className={`w-40 shrink-0 truncate font-mono text-sm ${hit ? "font-semibold text-formula" : ""}`}
              >
                {e.name}
              </code>
              {!none && !isLinked(e) && (
                <span className="shrink-0 rounded-full border border-line px-2 text-xs text-muted">
                  not on PATH
                </span>
              )}
              <code
                title={e.path}
                className="min-w-0 flex-1 truncate font-mono text-xs text-muted"
              >
                {e.path}
              </code>
              <CopyButton text={e.path} label="Copy path" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
