import { describe, expect, it } from "vitest";
import { businessDateFor } from "../src/businessDate.js";

describe("business day starts at 06:00 India time", () => {
  it("05:59 belongs to the day before", () => {
    // 05:59 IST on 22 Dec 2026 is 00:29 UTC
    expect(businessDateFor(new Date("2026-12-22T00:29:00Z"))).toBe("2026-12-21");
  });
  it("06:00 starts the new day", () => {
    expect(businessDateFor(new Date("2026-12-22T00:30:00Z"))).toBe("2026-12-22");
  });
  it("23:59 is still the same day", () => {
    expect(businessDateFor(new Date("2026-12-22T18:29:00Z"))).toBe("2026-12-22");
  });
  it("01:00 the next morning is still the previous business day", () => {
    expect(businessDateFor(new Date("2026-12-22T19:30:00Z"))).toBe("2026-12-22");
  });
});
