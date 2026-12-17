import { describe, expect, it } from "vitest";
import {
  buildQuote, reviseQuote, canSubmitSale, hasAllCodes, createSellOrder, isOrderCompleted,
  isValidAmountText, PROCESSING_MS,
} from "@/lib/sellFlow";

describe("sell flow quotes", () => {
  it("quotes 100 USD of Razer physical at 1,587 points per dollar", () => {
    const q = buildQuote(0, 100, 0, 0);
    expect(q.rate).toBe(1587);
    expect(q.total).toBe(158700);
  });
  it("uses the E-Code rate and the currency factor", () => {
    expect(buildQuote(1, 200, 1, 0).total).toBe(180200);
    expect(buildQuote(0, 100, 0, 1).rate).toBe(1873);
  });
  it("keeps the quoted rate when only the card value changes", () => {
    expect(buildQuote(0, 125, 0, 0, 1587).total).toBe(198375);
  });
  it("a changed quote is 10 points per unit lower", () => {
    const revised = reviseQuote(buildQuote(0, 100, 0, 0));
    expect(revised.rate).toBe(1577);
    expect(revised.total).toBe(157700);
  });
  it("accepts custom values up to 5 digits and 2 decimals", () => {
    expect(isValidAmountText("12345.67")).toBe(true);
    expect(isValidAmountText("123456")).toBe(false);
    expect(isValidAmountText("1.234")).toBe(false);
  });
});

describe("sell flow submission rules", () => {
  const physical = buildQuote(0, 100, 0, 0);
  const ecode = buildQuote(0, 100, 1, 0);
  it("needs a code for every card", () => {
    expect(hasAllCodes(["A", " "])).toBe(false);
    expect(hasAllCodes(["A", "B"])).toBe(true);
    expect(hasAllCodes([])).toBe(false);
  });
  it("physical cards need 1–10 photos, every code and the quote confirmed", () => {
    const photos = [0, 1, 2, 3];
    expect(canSubmitSale({ quote: physical, codes: ["A"], photos, confirmed: true })).toBe(true);
    expect(canSubmitSale({ quote: physical, codes: ["A"], photos: [], confirmed: true })).toBe(false);
    expect(canSubmitSale({ quote: physical, codes: ["A"], photos: Array.from({ length: 11 }, (_, i) => i), confirmed: true })).toBe(false);
    expect(canSubmitSale({ quote: physical, codes: ["A"], photos, confirmed: false })).toBe(false);
    expect(canSubmitSale({ quote: physical, codes: ["A", ""], photos, confirmed: true })).toBe(false);
  });
  it("e-codes need no photos", () => {
    expect(canSubmitSale({ quote: ecode, codes: ["A"], photos: [], confirmed: true })).toBe(true);
  });
});

describe("sell flow orders", () => {
  it("numbers orders in sequence and credits them after processing", () => {
    const now = new Date(2026, 11, 17, 9, 41).getTime();
    const first = createSellOrder(buildQuote(0, 100, 0, 0), true, [], now);
    const second = createSellOrder(buildQuote(1, 200, 1, 0), false, [first], now);
    expect(first.id).toBe("20261217-0041");
    expect(second.id).toBe("20261217-0042");
    expect(isOrderCompleted(first, now + PROCESSING_MS - 1)).toBe(false);
    expect(isOrderCompleted(first, now + PROCESSING_MS)).toBe(true);
  });
});
