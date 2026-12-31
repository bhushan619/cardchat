import { useEffect, useState } from "react";
import { publishSessionKey, shareSessionKey } from "@/lib/sharedSession";

export type OrderBuyer = { id?: string; name: string; information?: string; rate?: number; status: "pending" | "accepted" | "review"; selectedAt: string; acceptedAt?: string };
export const ORDER_BUYERS_KEY = "cc_order_buyers";
const EVENT = "order-buyers-updated";
shareSessionKey(ORDER_BUYERS_KEY, EVENT);
// Existing Orders fixtures, shared with the agent view. Never assign these to new orders.
const samples: Record<string, OrderBuyer> = {
  "ORD-20260318-001": { name: "Liu Yang", status: "accepted", selectedAt: "2026-03-18T10:37:00", acceptedAt: "2026-03-18T10:38:00" },
  "ORD-20260318-002": { name: "Zhang Wei", status: "pending", selectedAt: "2026-03-18T09:15:00" },
  "ORD-20260318-003": { name: "Wang Fang", status: "review", selectedAt: "2026-03-18T08:45:00" },
};
export function loadOrderBuyers(): Record<string, OrderBuyer> {
  try { return { ...samples, ...JSON.parse(sessionStorage.getItem(ORDER_BUYERS_KEY) ?? "{}") }; }
  catch { return { ...samples }; }
}
export function saveOrderBuyer(orderId: string, buyer: OrderBuyer) {
  sessionStorage.setItem(ORDER_BUYERS_KEY, JSON.stringify({ ...loadOrderBuyers(), [orderId]: buyer }));
  publishSessionKey(ORDER_BUYERS_KEY);
  window.dispatchEvent(new Event(EVENT));
}
export function updateOrderBuyerResult(orderId: string, result: string, at = new Date().toISOString()) {
  const buyer = loadOrderBuyers()[orderId];
  if (!buyer) return;
  saveOrderBuyer(orderId, { ...buyer, status: result === "successful" ? "accepted" : result === "pending" ? "pending" : "review", acceptedAt: result === "successful" ? buyer.acceptedAt ?? at : undefined });
}
export function useOrderBuyers() {
  const [buyers, setBuyers] = useState(loadOrderBuyers);
  useEffect(() => { const refresh = () => setBuyers(loadOrderBuyers()); window.addEventListener(EVENT, refresh); return () => window.removeEventListener(EVENT, refresh); }, []);
  return buyers;
}
