import { describe, expect, test } from "bun:test";
import { ago } from "./format";

const now = Date.UTC(2026, 11, 20);
const before = (ms: number) => ago(new Date(now - ms).toISOString(), now);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("ago", () => {
  test("just now", () => expect(before(30_000)).toBe("just now"));
  test("minutes", () => expect(before(5 * MIN)).toBe("5 minutes ago"));
  test("hours", () => expect(before(3 * HOUR)).toBe("3 hours ago"));
  test("days", () => expect(before(10 * DAY)).toBe("10 days ago"));
  test("months", () => expect(before(90 * DAY)).toBe("3 months ago"));
  test("years", () => expect(before(1100 * DAY)).toBe("3 years ago"));
  test("singular", () => expect(before(1 * HOUR)).toBe("1 hour ago"));
});
