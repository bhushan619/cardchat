import { cardRates, formatDenominations, expandDenominations } from "@/data/mock";
import { currencySymbol } from "@/lib/cardCurrency";
import { isVip, CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";

export type HomeRate = { id: string; card: string; currency: string; format: string; rate: number; range: string; change: number; note: string; regularRate?: number; vip?: boolean };

export function customerRates(vip = isVip(CURRENT_CUSTOMER_ALIAS)): HomeRate[] {
  return cardRates.map(r => ({
    id: String(r.id), card: r.cardType, currency: r.currency, format: r.cardFormat,
    rate: vip ? r.vipBuyRate : r.buyRate, regularRate: r.buyRate, vip,
    range: formatDenominations(r.denominationSpec, currencySymbol(r.currency)),
    change: Number((((r.id * 9301 + 49297) % 233280) / 233280 * 3 - 1.5).toFixed(1)),
    note: r.remarks,
  }));
}

export const rateCards = [...new Set(cardRates.map(r => r.cardType))];
export const CARDS_WITHOUT_CURRENCY = ["Nordstrom"];
export const rateCurrencies = (card: string) => CARDS_WITHOUT_CURRENCY.includes(card) ? [] : [...new Set(cardRates.filter(r => r.cardType === card).map(r => r.currency))];
export const cardHasCurrency = (card: string) => rateCurrencies(card).length > 0;
export const rateFormats = (card: string, currency: string) => [...new Set(cardRates.filter(r => r.cardType === card && r.currency === currency).map(r => r.cardFormat))];
export function findCustomerRate(card: string, currency: string, format: string) {
  const rates = customerRates();
  return rates.find(r => r.card === card && r.currency === currency && r.format === format)
    ?? rates.find(r => r.card === card && r.currency === currency)
    ?? rates.find(r => r.card === card) ?? rates[0];
}
export function cardValues(card: string, currency: string, format: string) {
  const source = cardRates.find(r => r.cardType === card && r.currency === currency && r.cardFormat === format);
  return source ? expandDenominations(source.denominationSpec) : [];
}
export type RateSort = "default" | "high" | "low";
export function acceptsFaceValue(rate: HomeRate, value: number) {
  if (!Number.isFinite(value) || value <= 0) return false;
  const spec = cardRates.find(r => String(r.id) === rate.id)?.denominationSpec;
  if (!spec) return false;
  if (spec.kind === "any") return true;
  if (spec.kind === "list") return spec.values.includes(value);
  if (spec.kind === "range") return value >= spec.min && value <= spec.max;
  return value >= (spec.min ?? spec.of) && value <= (spec.max ?? Infinity) && Math.abs(value / spec.of - Math.round(value / spec.of)) < 1e-9;
}
export function filterCustomerRates(rates: HomeRate[], filters: { card?: string; currency?: string; format?: string; faceValue?: number; sort?: RateSort }) {
  const result = rates.filter(r => (!filters.card || filters.card === "all" || r.card === filters.card)
    && (!filters.currency || r.currency === filters.currency) && (!filters.format || r.format === filters.format)
    && (!filters.faceValue || acceptsFaceValue(r, filters.faceValue)));
  if (filters.sort === "high") result.sort((a,b) => b.rate - a.rate);
  if (filters.sort === "low") result.sort((a,b) => a.rate - b.rate);
  return result;
}
