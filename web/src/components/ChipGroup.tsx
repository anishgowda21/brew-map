export interface ChipOption<T extends string> {
  value: T;
  label: string;
  count: number;
  alert?: boolean;
}

export function ChipGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ChipOption<T>[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-14 shrink-0 pt-1 text-xs text-muted">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`rounded-full border px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 focus-visible:ring-offset-surface ${
                on
                  ? "border-ink bg-ink text-bg"
                  : `border-line bg-surface hover:border-ink ${o.alert ? "text-orphan" : ""}`
              }`}
            >
              {o.label}{" "}
              <span
                className={`tabular-nums ${on ? "opacity-70" : "text-muted"}`}
              >
                {o.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
