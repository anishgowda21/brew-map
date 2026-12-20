import CopyButton from "./CopyButton";

export default function CommandBox({
  command,
  label,
}: {
  command: string;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md bg-soft px-3 py-2">
      {label && (
        <span className="w-28 shrink-0 text-xs text-muted">{label}</span>
      )}
      <code
        title={command}
        className="min-w-0 flex-1 truncate font-mono text-xs"
      >
        {command}
      </code>
      <CopyButton text={command} />
    </div>
  );
}
