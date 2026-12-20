import type { ReactNode } from "react";

export default function Pane({ children }: { children: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl p-6">{children}</div>
    </div>
  );
}
