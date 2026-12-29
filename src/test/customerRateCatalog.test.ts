import { describe, expect, it } from "vitest";
import { cardRates } from "@/data/mock";
import { acceptsFaceValue, filterCustomerRates, customerRates, findCustomerRate, rateCurrencies } from "@/lib/customerRateCatalog";
import { buildQuote, brandName, currencyName, formatName, hasSellCurrency, SELL_BRANDS, SELL_CURRENCIES, SELL_FORMATS, sellCardName } from "@/lib/sellFlow";
import { setVip, CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";

describe("V1/V2 shared rate catalog", () => {
  it("shows all offers by default and narrows to the selected card", () => {
    const rates = customerRates();
    expect(filterCustomerRates(rates, {card: "all"})).toEqual(rates);
    expect(filterCustomerRates(rates, {card: "iTunes US"})).toEqual(rates.filter(r => r.card === "iTunes US"));
  });
  it("sorts by quoted points per unit without changing the source order", () => {
    const rates = customerRates();
    const ids = rates.map(r => r.id);
    expect(filterCustomerRates(rates, {sort: "high"}).map(r => r.rate)).toEqual(rates.map(r => r.rate).sort((a,b) => b-a));
    expect(filterCustomerRates(rates, {sort: "low"}).map(r => r.rate)).toEqual(rates.map(r => r.rate).sort((a,b) => a-b));
    expect(rates.map(r => r.id)).toEqual(ids);
  });
  it("matches accepted lists, continuous ranges, multiples and unrestricted face values", () => {
    const rates = customerRates();
    for (const source of cardRates) {
      const rate = rates.find(r => r.id === String(source.id))!;
      const spec = source.denominationSpec;
      expect(acceptsFaceValue(rate, 0)).toBe(false);
      if (spec.kind === "list") {
        expect(acceptsFaceValue(rate, spec.values[0])).toBe(true);
        expect(acceptsFaceValue(rate, 0.5)).toBe(false);
      } else if (spec.kind === "range") {
        expect(acceptsFaceValue(rate, spec.min + 0.5)).toBe(true);
        expect(acceptsFaceValue(rate, spec.max + 1)).toBe(false);
      } else if (spec.kind === "multiples") {
        expect(acceptsFaceValue(rate, spec.min ?? spec.of)).toBe(true);
        expect(acceptsFaceValue(rate, spec.of + 0.5)).toBe(false);
      } else expect(acceptsFaceValue(rate, 123.5)).toBe(true);
    }
    expect(filterCustomerRates(rates, {faceValue: 25})).toEqual(rates.filter(r => acceptsFaceValue(r, 25)));
  });
  it.each([false, true])("matches every V1 option, note and price for VIP=%s", vip => {
    setVip(CURRENT_CUSTOMER_ALIAS, vip);
    const rates = customerRates();
    expect(rates).toHaveLength(cardRates.length);
    for (const source of cardRates) {
      const rate = rates.find(r => r.id === String(source.id))!;
      expect(rate.card).toBe(source.cardType);
      expect(rate.currency).toBe(source.currency);
      expect(rate.format).toBe(source.cardFormat);
      expect(rate.rate).toBe(vip ? source.vipBuyRate : source.buyRate);
      expect(rate.regularRate).toBe(source.buyRate);
      expect(rate.note).toBe(source.remarks);
      const brand = SELL_BRANDS.findIndex((_, i) => sellCardName(i) === source.cardType);
      const quote = buildQuote(brand, 100, SELL_FORMATS.indexOf(source.cardFormat), SELL_CURRENCIES.indexOf(source.currency as typeof SELL_CURRENCIES[number]));
      if (!hasSellCurrency(brand)) {
        expect(brandName(quote)).toBe(rate.card);
        expect(currencyName(quote)).toBeUndefined();
        expect(quote.rate).toBe(0);
        continue;
      }
      expect(quote.rate).toBe(rate.rate);
      expect(quote.total).toBe(rate.rate * 100);
      expect(brandName(quote)).toBe(rate.card);
      expect(currencyName(quote)).toBe(rate.currency);
      expect(formatName(quote)).toBe(rate.format);
    }
    setVip(CURRENT_CUSTOMER_ALIAS, true);
  });
  it("does not relabel USD rates as CAD or invent an unsupported format", () => {
    expect(rateCurrencies("iTunes US")).toEqual(["USD"]);
    expect(findCustomerRate("iTunes US", "CAD", "Physical").currency).toBe("USD");
    expect(findCustomerRate("Razer Gold", "USD", "Physical").format).toBe("E-Code");
  });
  it("retains earlier saved quote identity and payout", () => {
    const legacy = { brand: 0, value: 100, format: 0, currency: 0, rate: 1587, total: 158700 };
    expect(brandName(legacy)).toBe("Razer");
    expect(legacy.total).toBe(158700);
    expect(SELL_BRANDS.slice(0, 4)).toEqual(["Razer", "iTunes", "Steam", "Amazon"]);
  });
});
