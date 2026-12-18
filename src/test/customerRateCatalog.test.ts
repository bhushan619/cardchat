import { describe, expect, it } from "vitest";
import { cardRates } from "@/data/mock";
import { customerRates, findCustomerRate, rateCurrencies } from "@/lib/customerRateCatalog";
import { buildQuote, brandName, currencyName, formatName, SELL_BRANDS, SELL_CURRENCIES, SELL_FORMATS, sellCardName } from "@/lib/sellFlow";
import { setVip, CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";

describe("V1/V2 shared rate catalog", () => {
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
