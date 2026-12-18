// Customer order list rules shared by the V1 My Orders screen and the V2 one.
// Prototype data only: account orders are samples and V2 sales are session simulations.
import { parseDateTime } from "@/lib/dateTime";
import { perUnitLabel } from "@/lib/cardCurrency";
import { brandName, currencyName, faceLabel, formatName, isOrderCompleted, SELL_BRANDS, type SellOrder } from "@/lib/sellFlow";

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

export function sellOrderView(order: SellOrder, now: number): OrderView {
  const done = isOrderCompleted(order, now);
  return {
    id: order.id,
    title: brandName(order),
    faceValue: faceLabel(order),
    format: formatName(order),
    brand: order.brand,
    rate: order.rate,
    rateUnit: perUnitLabel(currencyName(order)),
    payout: order.total,
    status: done ? "success" : "order_processing",
    placedAt: order.submittedAt,
    creditedAt: done ? order.completesAt : undefined,
    method: order.agent ? "With an agent" : "Self-service",
  };
}

/** Every order of the customer, newest first. */
export function orderViews(account: CustomerOrder[], sales: SellOrder[], now: number): OrderView[] {
  return [...sales.map((o) => sellOrderView(o, now)), ...account.map(accountOrderView)].sort((a, b) => b.placedAt - a.placedAt);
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
