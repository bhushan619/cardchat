import { describe, expect, it } from "vitest";
import {
  makePointsAdjustment,
  pointsAdjustmentDelta,
  validatePointsAdjustment,
  type PointsAdjustmentRecord,
} from "@/lib/pointsAdjustments";

const draft = {
  alias: "A7X3KP",
  type: "addition" as const,
  amount: 5_000,
  reason: "Goodwill credit",
  orderId: "ORD-SUCCESS-1",
};

describe("points adjustments", () => {
  it("requires a customer, positive amount and reason", () => {
    expect(validatePointsAdjustment(draft)).toBeNull();
    expect(validatePointsAdjustment({ ...draft, alias: "" })).toContain("customer");
    expect(validatePointsAdjustment({ ...draft, amount: 0 })).toContain("greater than zero");
    expect(validatePointsAdjustment({ ...draft, reason: " " })).toContain("reason");
  });

  it("records the adjustment type, reason and optional order", () => {
    const record = makePointsAdjustment(draft, "Admin One", new Date("2026-12-28T10:00:00Z"));
    expect(record.customerAlias).toBe("A7X3KP");
    expect(record.type).toBe("addition");
    expect(record.amount).toBe(5_000);
    expect(record.reason).toBe("Goodwill credit");
    expect(record.orderId).toBe("ORD-SUCCESS-1");
    expect(record.performedBy).toBe("Admin One");
  });

  it("adds and deducts only the selected customer's points", () => {
    const addition = makePointsAdjustment(draft, "Admin One");
    const deduction: PointsAdjustmentRecord = { ...addition, id: "FA-DEDUCT", type: "deduction", amount: 2_000 };
    const otherCustomer: PointsAdjustmentRecord = { ...addition, id: "FA-OTHER", customerAlias: "OTHER", amount: 9_000 };
    expect(pointsAdjustmentDelta([addition, deduction, otherCustomer], "A7X3KP")).toBe(3_000);
    expect(pointsAdjustmentDelta([addition], null)).toBe(0);
  });
});
