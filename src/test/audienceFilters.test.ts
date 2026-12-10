import { describe, expect, it } from "vitest";
import { matchesAudienceFilter, matchesAudienceFilters, emptyAudienceFilters, audienceFilterError } from "@/lib/audienceFilters";

const single = (value: number) => ({ enabled: true, mode: "single" as const, value, from: 0, to: 0 });
const range = (from: number, to: number) => ({ enabled: true, mode: "range" as const, value: 0, from, to });

describe("audience filters", () => {
  it("single 7 days targets at least 7 but less than 8", () => {
    expect(matchesAudienceFilter(7, single(7))).toBe(true);
    expect(matchesAudienceFilter(7.9, single(7))).toBe(true);
    expect(matchesAudienceFilter(8, single(7))).toBe(false);
    expect(matchesAudienceFilter(6.9, single(7))).toBe(false);
  });
  it("range 0–1 includes new registrations and those under 2 days", () => {
    expect(matchesAudienceFilter(0, range(0, 1))).toBe(true);
    expect(matchesAudienceFilter(1.5, range(0, 1))).toBe(true);
    expect(matchesAudienceFilter(2, range(0, 1))).toBe(false);
  });
  it("applies same logic to amounts and combines filters", () => {
    const f = emptyAudienceFilters();
    f.transactionAmount = range(100, 200);
    f.lastActive = single(3);
    expect(matchesAudienceFilters({ registration: 50, transactionAmount: 200.5, lastActive: 3.2 }, f)).toBe(true);
    expect(matchesAudienceFilters({ registration: 50, transactionAmount: 201, lastActive: 3.2 }, f)).toBe(false);
  });
  it("disabled filters match everyone and invalid ranges error", () => {
    expect(matchesAudienceFilters({ registration: 9, transactionAmount: 0, lastActive: 0 }, emptyAudienceFilters())).toBe(true);
    const f = emptyAudienceFilters(); f.registration = range(5, 2);
    expect(audienceFilterError(f)).toMatch(/From/);
  });
});
