import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import SelfServiceOrdersPanel, { SelfServiceFollowUpMessages } from "@/components/admin/SelfServiceOrders";
import { sellOrderView } from "@/lib/customerOrders";
import { orderTiming } from "@/lib/orderTiming";
import {
  adminSellOrderRow, buildQuote, createSellOrder, loadSellOrders, PROCESSING_MS, recordSellOrderHelp, resolveSellOrder, saveSellOrders,
  selfServiceOrders, sellOrderStatus, SELF_SERVICE_ALIAS, timeOutSellOrder,
} from "@/lib/sellFlow";

import { saveOrderBuyer, updateOrderBuyerResult } from "@/lib/orderBuyers";

const now = Date.now();
const order = createSellOrder(buildQuote(1, 100, 0, 0), false, [], now);

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

describe("self-service order outcomes", () => {
  it("fails a processing order with a reason and never completes it afterwards", () => {
    const [failed] = resolveSellOrder([order], order.id, "failed", now + 1000, "Card code invalid");
    expect(sellOrderStatus(failed, now + PROCESSING_MS * 10)).toBe("failed");
    expect(sellOrderView(failed, now + PROCESSING_MS * 10)).toMatchObject({ status: "failed", creditedAt: undefined, failureReason: "Card code invalid" });
  });

  it("does not change an order that already ended", () => {
    const done = resolveSellOrder([order], order.id, "success", now + 1000);
    expect(resolveSellOrder(done, order.id, "failed", now + 2000)).toEqual(done);
    expect(resolveSellOrder([order], order.id, "failed", now + PROCESSING_MS)[0].outcome).toBeUndefined();
  });

  it("keeps a timed-out order processing and overdue until it is resolved", () => {
    const [held] = timeOutSellOrder([order], order.id, now + 1000, 10);
    const later = now + PROCESSING_MS * 5;
    expect(sellOrderStatus(held, later)).toBe("processing");
    const view = sellOrderView(held, later);
    expect(view.status).toBe("order_processing");
    expect(orderTiming(view.timing!, later).overdue).toBe(true);
    expect(sellOrderStatus(resolveSellOrder([held], order.id, "success", later)[0], later)).toBe("success");
  });

  it("records only the first agent the customer messaged", () => {
    const helped = recordSellOrderHelp([order], order.id, "Agent Shera", now);
    expect(recordSellOrderHelp(helped, order.id, "Justin Hardin", now + 5)[0].help).toEqual({ agent: "Agent Shera", at: now });
  });

  it("lists only sales without an agent in admin, labelled Self-service", () => {
    const withAgent = createSellOrder(buildQuote(1, 50, 0, 0), true, [order], now);
    expect(selfServiceOrders([withAgent, order])).toEqual([order]);
    expect(adminSellOrderRow(order, now, 289)).toMatchObject({ id: order.id, customer: SELF_SERVICE_ALIAS, source: "self-service", amount: 100, unitPrice: order.rate, status: "in_trade" });
    expect(adminSellOrderRow(resolveSellOrder([order], order.id, "failed", now)[0], now, 289).status).toBe("order_cancelled");
  });
});

describe("self-service orders in the customer's chat", () => {
  it("opens the order details and marks the order failed", () => {
    saveSellOrders([timeOutSellOrder([order], order.id, now, 10)[0]]);
    render(<SelfServiceOrdersPanel alias={SELF_SERVICE_ALIAS} />);
    fireEvent.click(screen.getByRole("button", { name: "Self-service orders · 1" }));
    fireEvent.click(screen.getByRole("button", { name: "View details" }));
    const details = within(screen.getByRole("dialog"));
    expect(details.getByText(order.id)).toBeInTheDocument();
    expect(details.getByText("Timed out")).toBeInTheDocument();
    fireEvent.click(details.getByRole("button", { name: "Mark failed" }));
    expect(details.getByText("Card already redeemed")).toBeInTheDocument();
    expect(details.queryByRole("button", { name: "Mark failed" })).not.toBeInTheDocument();
    expect(loadSellOrders()[0].outcome?.status).toBe("failed");
  });

  it("shows nothing for other customers", () => {
    saveSellOrders([order]);
    const { container } = render(<SelfServiceOrdersPanel alias="A7X3KP" />);
    expect(container).toBeEmptyDOMElement();
  });
});

 it("shows the customer follow-up with the order's accepted buyer, never the support agent as buyer", () => {
    saveSellOrders(recordSellOrderHelp([timeOutSellOrder([order], order.id, now, 10)[0]], order.id, "Agent Shera", now));
    saveOrderBuyer(order.id, { name: "GRTEAM", id: "s1", status: "pending", selectedAt: new Date(now).toISOString() });
    updateOrderBuyerResult(order.id, "successful", new Date(now).toISOString());
    render(<SelfServiceFollowUpMessages alias={SELF_SERVICE_ALIAS} />);
    const card = within(screen.getByRole("article", { name: `Customer order follow-up ${order.id}` }));
    expect(card.getByText("My order is taking longer than expected")).toBeInTheDocument();
    expect(card.getByText(`Order number · ${order.id}`)).toBeInTheDocument();
    expect(card.getByText("GRTEAM")).toBeInTheDocument();
    expect(card.getByText(/Accepted ·/)).toBeInTheDocument();
    fireEvent.click(card.getByRole("button", { name: "Open order" }));
    expect(within(screen.getByRole("dialog")).getByText("GRTEAM")).toBeInTheDocument();
 });
