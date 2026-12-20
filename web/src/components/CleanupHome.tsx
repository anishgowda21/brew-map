import { useGraphStore } from "../store/graph";
import CommandBox from "./CommandBox";

export default function CleanupHome({ missingId }: { missingId: string }) {
  const removable = useGraphStore((s) => s.counts.removable);

  return (
    <div className="mx-auto max-w-2xl p-8">
      {missingId && (
        <p role="alert" className="mb-5 border-l-4 border-orphan bg-surface px-3 py-2 text-sm">
          No installed package matches <span className="font-mono">{missingId}</span>.
        </p>
      )}
      <h2 className="text-lg font-semibold">Cleanup</h2>
      <p className="mt-2 text-sm text-muted">
        Pick a package from the list to see what removing it would break and what
        it would let Homebrew clean up afterwards.
      </p>
      <h3 className="mt-8 text-sm font-semibold">Everything that's left over</h3>
      {removable > 0 ? (
        <>
          <p className="mt-1 text-sm text-muted">
            The list on the left starts with the {removable} packages{" "}
            <code className="font-mono">brew autoremove</code> would uninstall.
          </p>
          <div className="mt-3 space-y-2">
            <CommandBox label="Preview first" command="brew autoremove --dry-run" />
            <CommandBox label="Then remove all" command="brew autoremove" />
          </div>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">
          Nothing is left over. Every dependency is still needed by something you installed.
        </p>
      )}
    </div>
  );
}
