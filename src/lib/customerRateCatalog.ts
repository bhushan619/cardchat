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
export const rateCurrencies = (card: string) => [...new Set(cardRates.filter(r => r.cardType === card).map(r => r.currency))];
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