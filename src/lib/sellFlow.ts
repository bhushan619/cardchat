// Calculator-led sell flow (customer app, version 2). Prototype data only:
// quotes, orders and wallet credits here are simulated and never reach the sales system.

export const SELL_BRANDS = ["Razer", "iTunes", "Steam", "Amazon"] as const;
export const SELL_CURRENCIES = ["USD", "GBP", "EUR", "CAD"] as const;
export const SELL_FORMATS = ["Physical", "E-Code"] as const;
export const QUICK_VALUES = [50, 100, 200, 300, 400, 500];
export const PHOTO_LIMIT = 10;
export const RATE_CHANGE_STEP = 10;
export const PROCESSING_MS = 12_000;
export const SELL_ORDERS_KEY = "cc_sell_v2_orders";

// Points per 1 unit of card value: [Physical, E-Code] for each brand, in USD.
const BASE_RATES = [
  [1587, 1550],
  [895, 901],
  [1320, 1310],
  [1110, 1100],
];
const CURRENCY_FACTOR = [1, 1.18, 1.08, 0.74];

/** A device photo is a blob URL; a sample photo is its index in the sample sheet. */
export type SellPhoto = number | string;

export type SellQuote = {
  brand: number;
  value: number;
  format: number;
  currency: number;
  rate: number;
  total: number;
};

export type SellOrder = SellQuote & {
  id: string;
  agent: boolean;
  submittedAt: number;
  completesAt: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function buildQuote(brand: number, value: number, format: number, currency: number, rateOverride?: number): SellQuote {
  const rate = rateOverride ?? Math.round(BASE_RATES[brand][format] * CURRENCY_FACTOR[currency]);
  return { brand, value, format, currency, rate, total: round2(rate * value) };
}

/** The quote a customer must re-confirm after the rate drops. */
export function reviseQuote(q: SellQuote): SellQuote {
  return buildQuote(q.brand, q.value, q.format, q.currency, q.rate - RATE_CHANGE_STEP);
}

export const isPhysical = (q: SellQuote) => q.format === 0;
export const brandName = (q: SellQuote) => SELL_BRANDS[q.brand];
export const formatName = (q: SellQuote) => SELL_FORMATS[q.format];
export const currencyName = (q: SellQuote) => SELL_CURRENCIES[q.currency];
export { formatPoints } from "@/components/PointsAmount";
import { formatPoints } from "@/components/PointsAmount";
import { faceValueLabel } from "@/lib/cardCurrency";
export const faceLabel = (q: SellQuote) => faceValueLabel(currencyName(q), formatPoints(q.value));

/** Custom card value: up to 5 digits and 2 decimals. */
export const isValidAmountText = (text: string) => /^\d{1,5}(\.\d{0,2})?$/.test(text);

/** One code per card; every row must be filled in. */
export function hasAllCodes(codes: string[]): boolean {
  return codes.length > 0 && codes.every((c) => c.trim().length > 0);
}

export function photoCountValid(count: number): boolean {
  return count >= 1 && count <= PHOTO_LIMIT;
}

export function canSubmitSale(draft: { quote: SellQuote; codes: string[]; photos: SellPhoto[]; confirmed: boolean }): boolean {
  if (!draft.confirmed || draft.quote.value <= 0 || !hasAllCodes(draft.codes)) return false;
  return isPhysical(draft.quote) ? photoCountValid(draft.photos.length) : true;
}

export function nextOrderId(existing: SellOrder[], now: number): string {
  const d = new Date(now);
  const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${day}-${String(41 + existing.length).padStart(4, "0")}`;
}

export function createSellOrder(quote: SellQuote, agent: boolean, existing: SellOrder[], now: number): SellOrder {
  return { ...quote, id: nextOrderId(existing, now), agent, submittedAt: now, completesAt: now + PROCESSING_MS };
}

export const isOrderCompleted = (order: SellOrder, now: number) => now >= order.completesAt;

export function loadSellOrders(): SellOrder[] {
  try {
    const raw = sessionStorage.getItem(SELL_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSellOrders(orders: SellOrder[]): void {
  try {
    sessionStorage.setItem(SELL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Storage full or blocked: the orders stay in memory for this visit.
  }
}
