import { beforeEach, describe, expect, it, vi } from "vitest";
import { receiveSharedMessage } from "@/lib/sharedSession";
import { loadSellOrders, SELL_ORDERS_EVENT, SELL_ORDERS_KEY } from "@/lib/sellFlow";

const order = (id: string) => JSON.stringify([{ id, agent: false }]);

describe("orders shared between tabs of the same browser", () => {
  beforeEach(() => sessionStorage.clear());

  it("a newly opened tab receives the orders another tab already holds", () => {
    const heard = vi.fn();
    window.addEventListener(SELL_ORDERS_EVENT, heard);
    receiveSharedMessage({ type: "snapshot", key: SELL_ORDERS_KEY, value: order("A"), at: 5 }, vi.fn());
    expect(loadSellOrders().map((o) => o.id)).toEqual(["A"]);
    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener(SELL_ORDERS_EVENT, heard);
  });

  it("answers another tab's request with its own orders, and stays silent when it has none", () => {
    const reply = vi.fn();
    receiveSharedMessage({ type: "request", key: SELL_ORDERS_KEY }, reply);
    expect(reply).not.toHaveBeenCalled();
    sessionStorage.setItem(SELL_ORDERS_KEY, order("B"));
    receiveSharedMessage({ type: "request", key: SELL_ORDERS_KEY }, reply);
    expect(reply).toHaveBeenCalledWith(expect.objectContaining({ type: "snapshot", value: order("B") }));
  });

  it("an older snapshot never replaces newer orders, but a live change does", () => {
    receiveSharedMessage({ type: "set", key: SELL_ORDERS_KEY, value: order("new"), at: 10 }, vi.fn());
    receiveSharedMessage({ type: "snapshot", key: SELL_ORDERS_KEY, value: order("old"), at: 3 }, vi.fn());
    expect(loadSellOrders()[0].id).toBe("new");
    receiveSharedMessage({ type: "set", key: SELL_ORDERS_KEY, value: order("newer"), at: 11 }, vi.fn());
    expect(loadSellOrders()[0].id).toBe("newer");
  });

  it("ignores keys that are not shared", () => {
    receiveSharedMessage({ type: "set", key: "adminAuth", value: "x", at: 1 }, vi.fn());
    expect(sessionStorage.getItem("adminAuth")).toBeNull();
  });
});

describe("a newly opened tab asks for everything at once", () => {
  beforeEach(() => sessionStorage.clear());

  it("sends each record it holds, then says it is done", () => {
    sessionStorage.setItem(SELL_ORDERS_KEY, order("C"));
    const reply = vi.fn();
    receiveSharedMessage({ type: "hello" }, reply);
    const types = reply.mock.calls.map(([m]) => m.type);
    expect(reply).toHaveBeenCalledWith(expect.objectContaining({ type: "snapshot", key: SELL_ORDERS_KEY, value: order("C") }));
    expect(types[types.length - 1]).toBe("done");
  });
});
