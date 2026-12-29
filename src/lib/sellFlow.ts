// Calculator-led sell flow (customer app, version 2). Prototype data only:
// quotes, orders and wallet credits here are simulated and never reach the sales system.

import { findCustomerRate, rateCards, rateCurrencies, customerRates, type HomeRate } from "@/lib/customerRateCatalog";
// Preserve the original four indexes so earlier saved receipts retain their identity.
export const SELL_BRANDS = ["Razer", "iTunes", "Steam", "Amazon", ...rateCards.filter(c => !["Razer Gold", "iTunes US", "Steam US", "Amazon US"].includes(c))];
export const sellCardName = (index: number) => ["Razer Gold", "iTunes US", "Steam US", "Amazon US"][index] ?? SELL_BRANDS[index];
export const SELL_CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD", "HKD"] as const;
export const SELL_FORMATS = ["Physical", "E-Code"] as const;

/** Cards kept selectable for agent help even when the calculator has no currency to quote. */
export const SELL_CARDS_WITHOUT_CURRENCY = ["Nordstrom"];
export const hasSellCurrency = (brand: number) => {
  const card = sellCardName(brand);
  return Boolean(card) && !SELL_CARDS_WITHOUT_CURRENCY.includes(card) && rateCurrencies(card).length > 0;
};
export const sellCurrencies = (brand: number) => hasSellCurrency(brand) ? rateCurrencies(sellCardName(brand)) : [];
export const QUICK_VALUES = [50, 100, 200, 300, 400, 500];
export const PHOTO_LIMIT = 10;
export const RATE_CHANGE_STEP = 10;
export const PROCESSING_MS = 12_000;
export const SELL_ORDERS_KEY = "cc_sell_v2_orders";

/** A device photo is a blob URL; a sample photo is its index in the sample sheet. */
export type SellPhoto = number | string;

export type SellQuote = {
  brand: number;
  cardId?: string;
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
  const card = sellCardName(brand);
  if (card && !hasSellCurrency(brand)) {
    return { brand, cardId: card, value, format, currency: -1, rate: 0, total: 0 };
  }
  const selected = findCustomerRate(card, SELL_CURRENCIES[currency], SELL_FORMATS[format]);
  const rate = rateOverride ?? selected.rate;
  return { brand, cardId: selected.card, value, format: SELL_FORMATS.indexOf(selected.format as typeof SELL_FORMATS[number]), currency: SELL_CURRENCIES.indexOf(selected.currency as typeof SELL_CURRENCIES[number]), rate, total: round2(rate * value) };
}

/** Start on an available Physical card; Razer Gold's catalog entry is E-Code only. */
export const defaultSellQuote = () => buildQuote(1, 100, 0, 0);

/** Carry an available Home quote into self-service selling, retaining its selected rate. */
export function quoteFromHomeRate(rate: HomeRate | undefined, amount: number | undefined): SellQuote | null {
  if (!rate || !Number.isFinite(amount) || amount! <= 0 || !Number.isFinite(rate.rate) || rate.rate <= 0) return null;
  const brand = SELL_BRANDS.findIndex((_, index) => sellCardName(index) === rate.card);
  const currency = SELL_CURRENCIES.indexOf(rate.currency as typeof SELL_CURRENCIES[number]);
  const format = SELL_FORMATS.indexOf(rate.format as typeof SELL_FORMATS[number]);
  if (brand < 0 || currency < 0 || format < 0 || !customerRates().some(r => r.card === rate.card && r.currency === rate.currency && r.format === rate.format)) return null;
  return buildQuote(brand, amount!, format, currency, rate.rate);
}

/** The quote a customer must re-confirm after the rate drops. */
export function reviseQuote(q: SellQuote): SellQuote {
  return buildQuote(q.brand, q.value, q.format, q.currency, q.rate - RATE_CHANGE_STEP);
}

export const isPhysical = (q: SellQuote) => q.format === 0;
export const brandName = (q: SellQuote) => q.cardId ?? SELL_BRANDS[q.brand];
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
  if (!hasSellCurrency(draft.quote.brand) || !draft.confirmed || draft.quote.value <= 0 || !hasAllCodes(draft.codes)) return false;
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
