// Customer order list rules shared by the V1 My Orders screen and the V2 one.
// Prototype data only: account orders are samples and V2 sales are session simulations.
import { parseDateTime } from "@/lib/dateTime";
import { perUnitLabel } from "@/lib/cardCurrency";
import { getTimingSettings, MINUTE_MS, type TimedOrder } from "@/lib/orderTiming";
import { brandName, currencyName, faceLabel, formatName, sellOrderEndedAt, sellOrderStatus, SELL_BRANDS, type SellOrder } from "@/lib/sellFlow";

export type CustomerVisibleStatus = "order_created" | "order_processing" | "success" | "failed";

export interface CustomerOrder {
  id: string;
  cardType: string;
  totalFaceValue: string;
  rate: string;
  totalPayout: string;
  status: CustomerVisibleStatus;
  date: string;
  bank: string;
}

export const STATUS_LABEL: Record<CustomerVisibleStatus, string> = {
  order_created: "Order Created",
  order_processing: "Order Processing",
  success: "Success",
  failed: "Failed",
};

export const STATUS_ORDER: CustomerVisibleStatus[] = ["order_created", "order_processing", "success"];
export const TIMELINE_STEPS = ["Order created", "Order processing", "Success"];

export const ACCOUNT_ORDERS: CustomerOrder[] = [
  { id: "ORD-20260318-001", cardType: "iTunes US", totalFaceValue: "$200", rate: "680", totalPayout: "215,200", status: "success", date: "18/03/2026", bank: "First Bank ****1234" },
  { id: "ORD-20260317-005", cardType: "Amazon US", totalFaceValue: "$150", rate: "620", totalPayout: "93,000", status: "success", date: "17/03/2026", bank: "GTBank ****5678" },
  { id: "ORD-20260316-003", cardType: "Steam US", totalFaceValue: "$200", rate: "600", totalPayout: "120,000", status: "failed", date: "16/03/2026", bank: "Access Bank ****9012" },
  { id: "ORD-20260315-008", cardType: "iTunes UK", totalFaceValue: "$100", rate: "850", totalPayout: "85,000", status: "order_processing", date: "15/03/2026", bank: "First Bank ****1234" },
];

/** One order as the V2 screens show it, whichever list it came from. */
export type OrderView = {
  id: string;
  title: string;
  faceValue: string;
  /** Physical or E-Code; unknown for orders that never recorded it. */
  format?: string;
  /** Index of the card artwork, when the brand has one. */
  brand?: number;
  rate: number;
  rateUnit: string;
  payout: number;
  status: CustomerVisibleStatus;
  placedAt: number;
  creditedAt?: number;
  method?: string;
  /** Processing clock, for orders that recorded when they were created and ended. */
  timing?: TimedOrder;
  agentName?: string;
  /** Why a failed order was rejected, when recorded. */
  failureReason?: string;
  /** Set for session sales, which can be driven by the simulation controls. */
  sellOrderId?: string;
  /** Agent the customer already messaged about this delayed order. */
  helpAgent?: string;
};

const toNumber = (text: string) => Number(text.replace(/,/g, "")) || 0;

export function accountOrderView(order: CustomerOrder): OrderView {
  const brand = SELL_BRANDS.findIndex((name) => order.cardType.toLowerCase().startsWith(name.toLowerCase()));
  const symbol = order.totalFaceValue.match(/^[^\d]+/)?.[0] ?? "$";
  return {
    id: order.id,
    title: order.cardType,
    faceValue: order.totalFaceValue,
    brand: brand >= 0 ? brand : undefined,
    rate: toNumber(order.rate),
    rateUnit: `per ${symbol}1`,
    payout: toNumber(order.totalPayout),
    status: order.status,
    placedAt: parseDateTime(order.date)?.getTime() ?? 0,
  };
}

export function sellOrderView(order: SellOrder, now: number, rules = getTimingSettings().rules): OrderView {
  const state = sellOrderStatus(order, now);
  const endedAt = sellOrderEndedAt(order, now);
  return {
    id: order.id,
    title: brandName(order),
    faceValue: faceLabel(order),
    format: formatName(order),
    brand: order.brand,
    rate: order.rate,
    rateUnit: perUnitLabel(currencyName(order)),
    payout: order.total,
    status: state === "processing" ? "order_processing" : state,
    placedAt: order.submittedAt,
    creditedAt: state === "success" ? endedAt : undefined,
    method: order.agent ? "With an agent" : "Self-service",
    timing: { createdAt: order.submittedAt, endedAt, status: state, targetMinutes: rules.targetMinutes, tiers: rules.tiers },
    failureReason: order.outcome?.reason,
    sellOrderId: order.id,
    helpAgent: order.help?.agent,
  };
}

/**
 * Sample V2 orders that show the processing timer: on time, overdue, compensated and failed.
 * `anchor` is when the visit started, so the live examples keep counting.
 */
let visitStart: number | null = null;
/** When this visit first needed the sample orders, shared by Me and My orders so both agree. */
export const sampleAnchor = () => (visitStart ??= Date.now());

export function timedSampleOrders(anchor: number, rules = getTimingSettings().rules): OrderView[] {
  const day = 24 * 60 * MINUTE_MS;
  const o = (id: string, title: string, brand: number, face: number, rate: number, status: CustomerVisibleStatus, createdAt: number, tookMin: number | null, agentName?: string): OrderView => ({
    id, title, brand, faceValue: `$${face}`, format: "Physical", rate, rateUnit: "per $1", payout: face * rate, status, placedAt: createdAt,
    creditedAt: status === "success" && tookMin != null ? createdAt + tookMin * MINUTE_MS : undefined,
    method: agentName ? "With an agent" : "Self-service", agentName,
    timing: {
      createdAt, endedAt: tookMin == null ? undefined : createdAt + tookMin * MINUTE_MS,
      status: status === "success" ? "success" : status === "failed" ? "failed" : "processing",
      targetMinutes: rules.targetMinutes, tiers: rules.tiers,
    },
  });
  return [
    o("ORD-PT-1012", "iTunes US", 1, 100, 1610, "order_processing", anchor - 3.5 * MINUTE_MS + 2000, null, "Maya"),
    o("ORD-PT-1011", "Steam US", 2, 50, 1200, "order_processing", anchor - 22 * MINUTE_MS, null),
    o("ORD-PT-1009", "iTunes US", 1, 100, 1610, "success", anchor - day - 2 * 60 * MINUTE_MS, 22, "Maya"),
    o("ORD-PT-1006", "Amazon US", 3, 100, 1240, "failed", anchor - 2 * day - 4 * 60 * MINUTE_MS, 27, "Maya"),
  ];
}

/** Every order of the customer, newest first. */
export function orderViews(account: CustomerOrder[], sales: SellOrder[], now: number, extra: OrderView[] = []): OrderView[] {
  return [...sales.map((o) => sellOrderView(o, now)), ...extra, ...account.map(accountOrderView)].sort((a, b) => b.placedAt - a.placedAt);
}

export const ORDER_FILTERS = ["all", "active", "success", "failed"] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

export const isActiveOrder = (order: OrderView) => order.status === "order_created" || order.status === "order_processing";

export function matchesOrderFilter(order: OrderView, filter: OrderFilter): boolean {
  if (filter === "all") return true;
  if (filter === "active") return isActiveOrder(order);
  return order.status === filter;
}

/** Active orders, and the points of successful orders credited in the current calendar month. */
export function ordersSummary(orders: OrderView[], now: number) {
  const today = new Date(now);
  const paidThisMonth = orders
    .filter((o) => o.status === "success")
    .filter((o) => {
      const paid = new Date(o.creditedAt ?? o.placedAt);
      return paid.getFullYear() === today.getFullYear() && paid.getMonth() === today.getMonth();
    })
    .reduce((sum, o) => sum + o.payout, 0);
  return { active: orders.filter(isActiveOrder).length, paidThisMonth };
}

/** Position on the three-step progress shown for an active order. */
export function orderProgress(status: CustomerVisibleStatus) {
  const index = STATUS_ORDER.indexOf(status);
  return { step: index + 1, total: STATUS_ORDER.length, label: index >= 0 ? TIMELINE_STEPS[index] : STATUS_LABEL[status] };
}
