import { describe, it, expect } from "vitest";
import { streak, type Session } from "@/lib/store";
const s = (date: string): Session => ({ id: date, date, minutes: 25, at: 0 });
describe("study streak", () => {
  const now = new Date("2026-11-24T12:00:00Z");
  it("counts consecutive days ending today", () => expect(streak([s("2026-11-24"), s("2026-11-23"), s("2026-11-22")], now)).toBe(3));
  it("still counts when today has no session yet", () => expect(streak([s("2026-11-23"), s("2026-11-22")], now)).toBe(2));
  it("breaks on a missed day", () => expect(streak([s("2026-11-24"), s("2026-11-22")], now)).toBe(1));
});
