import type { Pkg } from "../types";

const SIZE = { sm: "size-2.5", md: "size-3" } as const;

export function PkgShape({
  pkg,
  size = "sm",
}: {
  pkg: Pick<Pkg, "type" | "removable">;
  size?: keyof typeof SIZE;
}) {
  const form =
    pkg.type === "cask" ? "rounded-[2px] bg-cask" : "rounded-full bg-formula";
  const ring = pkg.removable
    ? "ring-2 ring-orphan ring-offset-2 ring-offset-surface"
    : "";
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 ${SIZE[size]} ${form} ${ring}`}
    />
  );
}
