import { describe, expect, it } from "vitest";
import { NO_WALLET_FILTER, walletFilterActive, walletTxMatches } from "@/lib/walletFilters";

const now = new Date(2026, 2, 18, 15, 0);
const credit = (date: string) => ({ type: "credit", date });
const withdrawal = (date: string) => ({ type: "withdrawal", date });

describe("wallet history filters", () => {
  it("shows everything without a filter", () => {
    expect(walletTxMatches(credit("01/01/2020"), NO_WALLET_FILTER, now)).toBe(true);
    expect(walletFilterActive(NO_WALLET_FILTER)).toBe(false);
  });

  it("filters by transaction type", () => {
    expect(walletTxMatches(credit("18/03/2026"), { type: "withdrawal", preset: "any" }, now)).toBe(false);
    expect(walletTxMatches(withdrawal("18/03/2026"), { type: "withdrawal", preset: "any" }, now)).toBe(true);
  });

  it("Today covers only the current day", () => {
    expect(walletTxMatches(credit("18/03/2026"), { type: "all", preset: "today" }, now)).toBe(true);
    expect(walletTxMatches(credit("17/03/2026"), { type: "all", preset: "today" }, now)).toBe(false);
  });

  it("Last 7 days covers today and the six days before it", () => {
    expect(walletTxMatches(credit("12/03/2026"), { type: "all", preset: "7d" }, now)).toBe(true);
    expect(walletTxMatches(credit("11/03/2026"), { type: "all", preset: "7d" }, now)).toBe(false);
  });

  it("This month covers the current calendar month", () => {
    expect(walletTxMatches(credit("01/03/2026"), { type: "all", preset: "month" }, now)).toBe(true);
    expect(walletTxMatches(credit("28/02/2026"), { type: "all", preset: "month" }, now)).toBe(false);
  });

  it("a custom range includes both end days", () => {
    const filter = { type: "all" as const, preset: "custom" as const, from: "2026-03-15", to: "2026-03-17" };
    expect(walletTxMatches(credit("15/03/2026"), filter, now)).toBe(true);
    expect(walletTxMatches(credit("17/03/2026"), filter, now)).toBe(true);
    expect(walletTxMatches(credit("18/03/2026"), filter, now)).toBe(false);
    expect(walletTxMatches(credit("14/03/2026"), filter, now)).toBe(false);
  });
});
