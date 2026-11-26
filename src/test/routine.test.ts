import { describe, expect, it } from "vitest";
import { blockMinutes, hoursLevel } from "@/lib/store";
describe("routine + progress rules", () => {
  it("counts minutes in a block", () => { expect(blockMinutes("09:00", "10:30")).toBe(90); });
  it("end before start is 0", () => { expect(blockMinutes("10:00", "09:00")).toBe(0); });
  it("low hours are red", () => { expect(hoursLevel(1, 3)).toBe("low"); });
  it("near goal is amber", () => { expect(hoursLevel(2, 3)).toBe("mid"); });
  it("goal reached is green", () => { expect(hoursLevel(3, 3)).toBe("good"); });
});
