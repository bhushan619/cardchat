import { describe, expect, it } from "vitest";
import {
  claimRecords, claimTier, creditedTotal, DAY_MS, DEFAULT_REWARD_CONFIG as C, formatCountdown, maxReward, reviewClaim, rewardCost,
  showRewardIcon, successfulTotal, tierStatus, validateConfig, welcomeRewardProgress, type Participant,
} from "@/lib/newUserReward";
import { MIN_WITHDRAWAL, withdrawalWithinLimits } from "@/lib/withdrawalRules";

const T0 = Date.UTC(2026, 11, 10);
const tier = (id: string) => C.tiers.find((t) => t.id === id)!;
const user = (amounts: number[], extra: Partial<Participant> = {}): Participant => ({
  alias: "TEST01", registeredAt: T0, claims: {},
  orders: amounts.map((amount, i) => ({ id: `O${i}`, amount, status: "success", at: T0 + (i + 1) * 3_600_000 })),
  ...extra,
});
const now = T0 + DAY_MS;

describe("new user 7-day trading reward", () => {
  it("shows progress toward the next amount milestone", () => {
    expect(welcomeRewardProgress(62_000, C)).toMatchObject({ target: 150_000, remaining: 88_000, percent: 41, next: { reward: 2_000 } });
    expect(welcomeRewardProgress(58_000, C)).toMatchObject({ target: 150_000, remaining: 92_000, percent: 39 });
    expect(welcomeRewardProgress(50_000, C).target).toBe(150_000);
    expect(welcomeRewardProgress(800_000, C)).toMatchObject({ next: undefined, remaining: 0, percent: 100 });
  });
  it("pays 1,000, 1,500, 2,000, 4,000 and 7,000, up to 15,500", () => {
    expect(C.tiers.map((t) => [t.threshold, t.reward])).toEqual([[0, 1000], [50000, 1500], [150000, 2000], [350000, 4000], [700000, 7000]]);
    expect(maxReward(C)).toBe(15_500);
  });

  it("starts as Not Qualified and unlocks the first reward with any successful order", () => {
    expect(C.tiers.map((t) => tierStatus(user([]), t, C, now))).toEqual(Array(5).fill("not_qualified"));
    const p = user([500]);
    expect(tierStatus(p, tier("first"), C, now)).toBe("ready");
    expect(tierStatus(p, tier("t50k"), C, now)).toBe("not_qualified");
  });

  it("accumulates successful amounts and unlocks a tier at exactly its requirement", () => {
    const p = user([20_000, 30_000]);
    expect(successfulTotal(p, C)).toBe(50_000);
    expect(tierStatus(p, tier("t50k"), C, now)).toBe("ready");
    expect(tierStatus(user([49_999]), tier("t50k"), C, now)).toBe("not_qualified");
  });

  it("excludes cancelled, failed and out-of-period orders", () => {
    const p = user([], { orders: [
      { id: "a", amount: 60_000, status: "cancelled", at: T0 + 1 },
      { id: "b", amount: 60_000, status: "failed", at: T0 + 2 },
      { id: "c", amount: 60_000, status: "success", at: T0 + 7 * DAY_MS },
      { id: "d", amount: 10_000, status: "success", at: T0 + 7 * DAY_MS - 1 },
    ] });
    expect(successfulTotal(p, C)).toBe(10_000);
  });

  it("lets each tier be claimed only once and credits it", () => {
    const once = claimTier(user([60_000]), "t50k", C, now);
    expect(once.claims.t50k).toMatchObject({ status: "claimed", amount: 1_500 });
    expect(claimTier(once, "t50k", C, now + 5)).toBe(once);
    expect(creditedTotal(claimTier(once, "first", C, now))).toBe(2_500);
  });

  it("refuses a claim that is not yet qualified", () => {
    const p = user([10_000]);
    expect(claimTier(p, "t150k", C, now)).toBe(p);
  });

  it("holds a flagged account's reward for review and credits only after approval", () => {
    const held = claimTier(user([60_000], { suspicious: "Same device" }), "first", C, now);
    expect(held.claims.first.status).toBe("in_review");
    expect(creditedTotal(held)).toBe(0);
    expect(creditedTotal(reviewClaim(held, "first", true, now))).toBe(1_000);
  });

  it("keeps later rewards claimable and the trade counted after a rejected first reward", () => {
    const rejected = reviewClaim(claimTier(user([60_000], { suspicious: "Same device" }), "first", C, now), "first", false, now);
    expect(tierStatus(rejected, tier("first"), C, now)).toBe("rejected");
    expect(successfulTotal(rejected, C)).toBe(60_000);
    expect(tierStatus(rejected, tier("t50k"), C, now)).toBe("ready");
    expect(rewardCost([rejected])).toBe(0);
  });

  it("provides one sorted claim feed without treating pending or rejected claims as paid", () => {
    const p = user([60_000], { claims: {
      first: { status: "claimed", amount: 1_000, at: now - 100 },
      t50k: { status: "in_review", amount: 1_500, at: now },
      t150k: { status: "rejected", amount: 2_000, at: now - 50 },
    } });
    expect(claimRecords([p], C).map((r) => [r.id, r.status])).toEqual([
      ["NU-TEST01-t50k", "in_review"],
      ["NU-TEST01-t150k", "rejected"],
      ["NU-TEST01-first", "claimed"],
    ]);
    expect(claimRecords([p], C).filter((r) => r.status === "claimed").reduce((s, r) => s + r.amount, 0)).toBe(rewardCost([p]));
  });

  it("expires qualified unclaimed tiers at the deadline and leaves unreached tiers Not Qualified", () => {
    const after = T0 + 7 * DAY_MS;
    const p = user([60_000]);
    expect(tierStatus(p, tier("t50k"), C, after)).toBe("expired");
    expect(tierStatus(p, tier("t150k"), C, after)).toBe("not_qualified");
    expect(claimTier(p, "t50k", C, after)).toBe(p);
    expect(tierStatus(p, tier("t50k"), C, after - 1)).toBe("ready");
    expect(showRewardIcon(p, C, after)).toBe(false);
    expect(showRewardIcon(user([]), C, after)).toBe(false);
    expect(showRewardIcon(user([]), C, after - 1)).toBe(true);
  });

  it("shows the remaining time and validates rule changes", () => {
    expect(formatCountdown(6 * DAY_MS + 8 * 3_600_000 + 59_000)).toBe("6d 8h");
    expect(formatCountdown(0)).toBe("Ended");
    expect(validateConfig(C)).toBeNull();
    expect(validateConfig({ ...C, tiers: C.tiers.map((t) => (t.id === "t150k" ? { ...t, threshold: 40_000 } : t)) })).toMatch(/higher/);
  });
  it("preserves claimed, review and rejected outcomes after the deadline", () => {
    const p = user([90_000], { claims: {
      first: { status: "claimed", amount: 1000, at: now },
      t50k: { status: "in_review", amount: 1500, at: now },
      t150k: { status: "rejected", amount: 2000, at: now },
    } });
    const after = T0 + 7 * DAY_MS;
    expect(C.tiers.slice(0, 3).map(t => tierStatus(p, t, C, after))).toEqual(["claimed", "in_review", "rejected"]);
    expect(creditedTotal(p)).toBe(1000);
    expect(showRewardIcon(p, C, after)).toBe(true);
  });

  it("restricts eligibility, orders, claims and icon visibility to App users only", () => {
    const waUser = user([100_000], {
      alias: "WA0001",
      channel: "whatsapp",
      claims: { first: { status: "claimed", amount: 1_000, at: now } },
    });
    expect(successfulTotal(waUser, C)).toBe(0);
    expect(tierStatus(waUser, tier("first"), C, now)).toBe("not_qualified");
    expect(tierStatus(waUser, tier("t50k"), C, now)).toBe("not_qualified");
    expect(claimTier(waUser, "t50k", C, now)).toBe(waUser);
    expect(showRewardIcon(waUser, C, now)).toBe(false);
    expect(creditedTotal(waUser)).toBe(0);
    expect(rewardCost([waUser])).toBe(0);
    expect(claimRecords([waUser], C)).toEqual([]);

    const appUserMixedOrders = user([], {
      channel: "app",
      orders: [
        { id: "wa-1", amount: 60_000, status: "success", at: T0 + 1, channel: "whatsapp" },
        { id: "app-1", amount: 20_000, status: "success", at: T0 + 2, channel: "app" },
      ],
    });
    expect(successfulTotal(appUserMixedOrders, C)).toBe(20_000);
    expect(tierStatus(appUserMixedOrders, tier("first"), C, now)).toBe("ready");
    expect(tierStatus(appUserMixedOrders, tier("t50k"), C, now)).toBe("not_qualified");
  });
});

describe("withdrawal limits", () => {
  it("requires at least 8,000 and at most 790,000", () => {
    expect(MIN_WITHDRAWAL).toBe(8_000);
    expect(withdrawalWithinLimits(7_999)).toBe(false);
    expect(withdrawalWithinLimits(8_000)).toBe(true);
    expect(withdrawalWithinLimits(790_000)).toBe(true);
    expect(withdrawalWithinLimits(790_001)).toBe(false);
  });
});
