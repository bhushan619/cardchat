import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import SellCalculator from "@/components/customer/sell/SellCalculator";
import SellChat from "@/components/customer/sell/SellChat";
import SellOrder from "@/components/customer/sell/SellOrder";
import { releaseDevicePhotos } from "@/components/customer/sell/SellPhotos";
import { SaleBanner, SellOrderDetail } from "@/components/customer/sell/SellStatus";
import OrdersV2 from "@/components/customer/v2/OrdersV2";
import { getTimingSettings } from "@/lib/orderTiming";
import { ACCOUNT_ORDERS, orderViews, sampleAnchor, timedSampleOrders } from "@/lib/customerOrders";
import {
  defaultSellQuote, createSellOrder, hasSellCurrency, isOrderCompleted, loadSellOrders, recordSellOrderHelp, resolveSellOrder, SELL_ORDERS_EVENT, saveSellOrders, sellCardName, sellOrderStatus, timeOutSellOrder,
  quoteFromHomeRate, type SellOrder as Order, type SellQuote,
} from "@/lib/sellFlow";

type Screen =
  | { key: number; page: "calc" | "order" | "chat" | "orders" }
  | { key: number; page: "detail"; orderId: string };
type NewScreen = { page: "calc" | "order" | "chat" | "orders" } | { page: "detail"; orderId: string };

const BANNER_MS = 12_000;

/** Calculator-led sell flow: a separate version beside the existing chat-based selling. */
export default function CustomerSellV2() {
  const { navigate } = useCustomerNavigation();
  const [params] = useSearchParams();
  const location = useLocation();
  const [entryQuote] = useState(() => quoteFromHomeRate(location.state?.directSaleRate, location.state?.directSaleAmount));
  const entryHasCurrency = entryQuote ? hasSellCurrency(entryQuote.brand) : false;
  const [quote, setQuote] = useState<SellQuote>(() => entryQuote ?? defaultSellQuote());
  const [orders, setOrders] = useState<Order[]>(loadSellOrders);
  const [now, setNow] = useState(() => Date.now());
  const [stack, setStack] = useState<Screen[]>(() => params.get("view") === "orders"
    ? [{ key: 0, page: "calc" }, { key: 1, page: "orders" }]
    : entryHasCurrency ? [{ key: 0, page: "calc" }, { key: 1, page: "order" }] : [{ key: 0, page: "calc" }]);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [simulateChange, setSimulateChange] = useState(false);
  const nextKey = useRef(2);
  const announced = useRef(new Set(orders.filter((o) => isOrderCompleted(o, Date.now())).map((o) => o.id)));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(timer); releaseDevicePhotos(); };
  }, []);

  // Raise one notice per order when it is credited, on whichever screen is open.
  useEffect(() => {
    const fresh = orders.filter((o) => isOrderCompleted(o, now) && !announced.current.has(o.id))
      .sort((a, b) => a.completesAt - b.completesAt).map((o) => o.id);
    if (!fresh.length) return;
    fresh.forEach((id) => announced.current.add(id));
    setAlerts((prev) => [...prev, ...fresh]);
    const timer = setTimeout(() => setAlerts((prev) => prev.filter((id) => !fresh.includes(id))), BANNER_MS);
    return () => clearTimeout(timer);
  }, [now, orders]);

  // Pick up results recorded in another tab of the same browser, such as an admin outcome.
  useEffect(() => {
    const refresh = () => setOrders(loadSellOrders());
    window.addEventListener(SELL_ORDERS_EVENT, refresh);
    return () => window.removeEventListener(SELL_ORDERS_EVENT, refresh);
  }, []);

  const make = (screen: NewScreen): Screen => ({ ...screen, key: nextKey.current++ }) as Screen;
  const push = (screen: NewScreen) => setStack((prev) => [...prev, make(screen)]);
  const back = () => setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  const toCalculator = () => setStack((prev) => [prev[0]]);
  const openOrders = () => setStack((prev) => (prev[prev.length - 1].page === "orders" ? prev : [...prev, make({ page: "orders" })]));
  const openDetail = (orderId: string) => {
    setAlerts((prev) => prev.filter((id) => id !== orderId));
    setStack((prev) => {
      const top = prev[prev.length - 1];
      return top.page === "detail" && top.orderId === orderId ? prev : [...prev, make({ page: "detail", orderId })];
    });
  };

  const submit = useCallback((sold: SellQuote, agent: boolean): Order => {
    const order = createSellOrder(sold, agent, orders, Date.now());
    const next = [order, ...orders];
    setOrders(next);
    saveSellOrders(next);
    return order;
  }, [orders]);

  const change = (update: (current: Order[]) => Order[]) => {
    const next = update(loadSellOrders());
    setOrders(next);
    saveSellOrders(next);
  };
  const simulate = (id: string, action: "success" | "failed" | "timeout") => change((current) => action === "timeout"
    ? timeOutSellOrder(current, id, Date.now(), getTimingSettings().rules.targetMinutes)
    : resolveSellOrder(current, id, action, Date.now()));
  const recordHelp = (id: string, agent: string) => change((current) => recordSellOrderHelp(current, id, agent, Date.now()));

  const busy = orders.some((o) => sellOrderStatus(o, now) === "processing");
  const alertOrder = orders.find((o) => o.id === alerts[0]);
  const top = stack.length - 1;

  return (
    <div className="relative mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden border-x bg-background">
      {stack.map((screen, i) => (
        <div key={screen.key} className={i === top ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
          {screen.page === "calc" && (
            <SellCalculator
              quote={quote} onQuote={setQuote} busy={busy}
              onBack={() => navigate("/customer")} onOrders={openOrders}
              onAgent={() => push({ page: "chat" })} onSell={() => push({ page: "order" })}
              onContactAgent={agent => navigate("/customer/chat", { state: { v2Card: sellCardName(quote.brand), v2Agent: agent } })}
            />
          )}
          {screen.page === "order" && (
            <SellOrder
              quote={quote} onQuote={setQuote} onBack={() => entryQuote && stack.length === 2 ? navigate("/customer/home-v2") : back()} onOrders={openOrders}
              simulateChange={simulateChange} onSimulationUsed={() => setSimulateChange(false)}
              onSubmit={(sold) => {
                setQuote(sold);
                const order = submit(sold, false);
                setStack(prev => [...prev.slice(0, -1), make({ page: "detail", orderId: order.id })]);
              }}
            />
          )}
          {screen.page === "chat" && (
            <SellChat quote={quote} orders={orders} now={now} onBack={back} onOrders={openOrders}
              onSubmit={(sold) => submit(sold, true)} onOpenOrder={openDetail} />
          )}
          {screen.page === "orders" && (
            <OrdersV2
              orders={orderViews(ACCOUNT_ORDERS, orders, now, timedSampleOrders(sampleAnchor()))} now={now}
              onBack={() => params.get("view") === "orders" && stack.length === 2 ? navigate("/customer/me-v2") : back()}
              onSell={toCalculator} onSimulate={simulate} onHelp={recordHelp}
            />
          )}
          {screen.page === "detail" && (() => {
            const order = orders.find((o) => o.id === screen.orderId);
            return order ? (
              <SellOrderDetail order={order} now={now} onClose={back} onOrders={openOrders} onAgain={toCalculator} onBrowse={toCalculator} onSimulate={simulate} onHelp={recordHelp} />
            ) : null;
          })()}
        </div>
      ))}
      {alertOrder && (
        <SaleBanner order={alertOrder} onOpen={() => openDetail(alertOrder.id)} onDismiss={() => setAlerts((prev) => prev.filter((id) => id !== alertOrder.id))} />
      )}
    </div>
  );
}
