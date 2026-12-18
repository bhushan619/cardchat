import { describe, expect, it } from "vitest";
import { ACCOUNT_ORDERS, accountOrderView, matchesOrderFilter, orderProgress, orderViews, ordersSummary, sellOrderView, type OrderView } from "@/lib/customerOrders";
import { buildQuote, createSellOrder, PROCESSING_MS } from "@/lib/sellFlow";

const view = (over: Partial<OrderView>): OrderView => ({
  id: "A", title: "Steam", faceValue: "$50", rate: 100, rateUnit: "per $1", payout: 5000, status: "success", placedAt: 0, ...over,
});

describe("customer orders", () => {
  it("reads an account order's payout and rate as numbers", () => {
    const first = accountOrderView(ACCOUNT_ORDERS[0]);
    expect(first).toMatchObject({ title: "iTunes US", faceValue: "$200", payout: 215200, rate: 680, rateUnit: "per $1", status: "success", brand: 1 });
  });

  it("shows a V2 sale as processing until it is credited, then as success", () => {
    const now = new Date(2026, 11, 18, 9, 0).getTime();
    const order = createSellOrder({ brand: 3, value: 100, format: 0, currency: 3, rate: 821, total: 82100 }, false, [], now);
    expect(sellOrderView(order, now + PROCESSING_MS - 1)).toMatchObject({ status: "order_processing", creditedAt: undefined, format: "Physical", faceValue: "₵100" });
    expect(sellOrderView(order, now + PROCESSING_MS)).toMatchObject({ status: "success", creditedAt: now + PROCESSING_MS, method: "Self-service" });
  });

  it("lists V2 sales and account orders together, newest first", () => {
    const now = new Date(2026, 11, 18, 9, 0).getTime();
    const sale = createSellOrder(buildQuote(0, 50, 1, 0), true, [], now);
    const all = orderViews(ACCOUNT_ORDERS, [sale], now);
    expect(all.map((o) => o.id)).toEqual([sale.id, "ORD-20260318-001", "ORD-20260317-005", "ORD-20260316-003", "ORD-20260315-008"]);
  });

  it("filters by active, success and failed", () => {
    const created = view({ status: "order_created" });
    const processing = view({ status: "order_processing" });
    const success = view({ status: "success" });
    const failed = view({ status: "failed" });
    const pick = (filter: Parameters<typeof matchesOrderFilter>[1]) => [created, processing, success, failed].filter((o) => matchesOrderFilter(o, filter)).map((o) => o.status);
    expect(pick("all")).toHaveLength(4);
    expect(pick("active")).toEqual(["order_created", "order_processing"]);
    expect(pick("success")).toEqual(["success"]);
    expect(pick("failed")).toEqual(["failed"]);
  });

  it("counts active orders and only this month's successful payouts", () => {
    const now = new Date(2026, 11, 18).getTime();
    const summary = ordersSummary([
      view({ status: "success", payout: 5000, placedAt: new Date(2026, 11, 1).getTime() }),
      view({ status: "success", payout: 7000, placedAt: new Date(2026, 10, 30).getTime(), creditedAt: new Date(2026, 11, 1).getTime() }),
      view({ status: "success", payout: 9000, placedAt: new Date(2026, 10, 30).getTime() }),
      view({ status: "failed", payout: 4000, placedAt: now }),
      view({ status: "order_processing", payout: 3000, placedAt: now }),
      view({ status: "order_created", payout: 2000, placedAt: now }),
    ], now);
    expect(summary).toEqual({ active: 2, paidThisMonth: 12000 });
  });

  it("places an order on the three-step progress", () => {
    expect(orderProgress("order_created")).toMatchObject({ step: 1, total: 3, label: "Order created" });
    expect(orderProgress("order_processing")).toMatchObject({ step: 2, total: 3, label: "Order processing" });
    expect(orderProgress("success")).toMatchObject({ step: 3, total: 3 });
  });
});
