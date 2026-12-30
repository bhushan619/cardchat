import { useCallback, useEffect, useState } from "react";
import { getTimingSettings } from "@/lib/orderTiming";
import { loadSellOrders, resolveSellOrder, saveSellOrders, SELL_ORDERS_EVENT, timeOutSellOrder, type SellOrder } from "@/lib/sellFlow";

/** Session sales shared by the customer flow and the admin views, with the simulation actions. */
export function useSellOrders() {
  const [orders, setOrders] = useState<SellOrder[]>(loadSellOrders);
  useEffect(() => {
    const refresh = () => setOrders(loadSellOrders());
    window.addEventListener(SELL_ORDERS_EVENT, refresh);
    return () => window.removeEventListener(SELL_ORDERS_EVENT, refresh);
  }, []);
  const simulate = useCallback((id: string, action: "success" | "failed" | "timeout", reason?: string) => {
    const latest = loadSellOrders();
    const now = Date.now();
    const next = action === "timeout" ? timeOutSellOrder(latest, id, now, getTimingSettings().rules.targetMinutes) : resolveSellOrder(latest, id, action, now, reason);
    saveSellOrders(next);
    setOrders(next);
  }, []);
  return { orders, simulate };
}
