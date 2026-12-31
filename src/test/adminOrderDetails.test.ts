import { beforeEach, describe, expect, it } from "vitest";
import { orderAmounts, orderMatchesDates } from "@/lib/adminOrderDetails";
import { loadOrderBuyers, saveOrderBuyer, updateOrderBuyerResult } from "@/lib/orderBuyers";

beforeEach(() => sessionStorage.clear());
describe("Orders shared amounts and dates", () => {
  it("calculates the same total release from explicit row inputs", () => {
    expect(orderAmounts({ unitPrice: 1390, nairaRate: 206.55, amount: 100 })).toEqual({ cardRate: 1390 / 206.55, totalRelease: 139000 });
    expect(orderAmounts({ unitPrice: 1390, nairaRate: 0, amount: 100 })).toEqual({ cardRate: null, totalRelease: null });
  });
  it("includes both date boundaries and excludes rows outside them", () => {
    const from = new Date(2026, 2, 18, 9, 15), to = new Date(2026, 2, 18, 10, 37);
    expect(orderMatchesDates("18/03/2026 · 09:15 AM", from, to)).toBe(true);
    expect(orderMatchesDates("18/03/2026 · 10:37 AM", from, to)).toBe(true);
    expect(orderMatchesDates("18/03/2026 · 08:45 AM", from, to)).toBe(false);
    expect(orderMatchesDates("18/03/2026 · 10:38 AM", from, to)).toBe(false);
    expect(orderMatchesDates("not a date", from, to)).toBe(false);
  });
});
describe("order-linked buyer follow-up", () => {
  it("saves only the selected order's buyer and records acceptance when returned", () => {
    const buyer = { id: "s1", name: "GRTEAM", status: "pending" as const, selectedAt: "2026-12-31T05:00:00Z" };
    saveOrderBuyer("20261231-0045", buyer);
    expect(loadOrderBuyers()["20261231-0045"]).toEqual(buyer);
    expect(loadOrderBuyers()["20261231-0046"]).toBeUndefined();
    updateOrderBuyerResult("20261231-0045", "successful", "2026-12-31T05:01:00Z");
    expect(loadOrderBuyers()["20261231-0045"]).toMatchObject({ name: "GRTEAM", status: "accepted", acceptedAt: "2026-12-31T05:01:00Z" });
  });
  it("does not invent a buyer for a self-service order or a review result", () => {
    updateOrderBuyerResult("unassigned", "successful");
    expect(loadOrderBuyers().unassigned).toBeUndefined();
    saveOrderBuyer("review", { name: "Buyer B", status: "pending", selectedAt: "2026-12-31T05:00:00Z" });
    updateOrderBuyerResult("review", "negotiate");
    expect(loadOrderBuyers().review.status).toBe("review");
    expect(loadOrderBuyers().review.acceptedAt).toBeUndefined();
  });
});
