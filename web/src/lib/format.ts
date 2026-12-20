export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export const hoursSince = (iso: string, now = Date.now()) =>
  (now - new Date(iso).getTime()) / 3.6e6;

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${plural(m, "minute")} ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${plural(h, "hour")} ago`;
  return `${plural(Math.round(h / 24), "day")} ago`;
}

export const installedOn = (sec?: number) =>
  sec
    ? new Date(sec * 1000).toLocaleDateString(undefined, {
        dateStyle: "medium",
      })
    : "";
