import { describe, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { addCardFavorite, removeCardFavorites, restoreCardFavorites, matchingFavorites, favoritesCsv, canExportFavorites, favoriteKey, favoriteRateDestination, setCustomerFavorites, FAVORITES_LIMIT, getFavoriteState } from "@/lib/cardFavorites";
import FavoriteCardsPanel from "@/components/admin/FavoriteCardsPanel";
import { rateCards, rateCurrencies } from "@/lib/customerRateCatalog";
const favorite = (card: string, currency = "USD") => ({ card, currency, addedAt: "2026-12-23T09:00:00.000Z" });

describe("card and currency favorites", () => {
  it("keeps each card separate without grouping iTunes as Apple", () => {
    const result = addCardFavorite([], "iTunes US", "USD", 0);
    expect(result.list).toEqual([{ card: "iTunes US", currency: "USD", addedAt: "1970-01-01T00:00:00.000Z" }]);
    expect(addCardFavorite(result.list, "Apple", "USD").error).toBeTruthy();
  });
  it("saves one favorite per card and currency, not one per card", () => {
    const list = [favorite("iTunes US")];
    expect(addCardFavorite(list, "iTunes US", "USD").list).toBe(list);
    const restored = restoreCardFavorites(list, [favorite("iTunes US", "GBP")]);
    expect(restored).toHaveLength(2);
    expect(restored.map(item => favoriteKey(item.card, item.currency))).toEqual(["iTunes US::USD", "iTunes US::GBP"]);
  });
  it("rejects unavailable currencies and cards without currencies", () => {
    expect(addCardFavorite([], "iTunes US", "GBP").error).toContain("currency");
    expect(addCardFavorite([], "Nordstrom", "").error).toContain("no currency");
  });
  it("allows the tenth but refuses the eleventh", () => {
    const nine = rateCards.slice(0, 9).map(card => favorite(card, rateCurrencies(card)[0]));
    const tenthCard = rateCards[9];
    const tenth = addCardFavorite(nine, tenthCard, rateCurrencies(tenthCard)[0]);
    expect(tenth.list).toHaveLength(10);
    const eleventhCard = rateCards[10];
    expect(addCardFavorite(tenth.list, eleventhCard, rateCurrencies(eleventhCard)[0]).error).toContain("10");
    expect(FAVORITES_LIMIT).toBe(10);
  });
  it("removes only the selected card and currency and restores original dates", () => {
    const list = [favorite("iTunes US", "USD"), favorite("iTunes US", "GBP"), favorite("Amazon US")];
    expect(removeCardFavorites(list, [favoriteKey("iTunes US", "USD")])).toEqual([list[1], list[2]]);
    expect(restoreCardFavorites([list[1]], [list[0]])).toEqual([list[1], list[0]]);
  });
  it("opens the exact saved card and currency without freezing the amount", () => {
    const url = new URL(favoriteRateDestination("Steam US", "USD")!, "http://local");
    expect(url.searchParams.get("card")).toBe("Steam US");
    expect(url.searchParams.get("currency")).toBe("USD");
    expect(url.searchParams.get("ratesCard")).toBe("Steam US");
    expect(url.searchParams.has("amount")).toBe(false);
    expect(url.searchParams.has("ratesMode")).toBe(false);
    expect(favoriteRateDestination("Steam US", "GBP")).toBeNull();
    expect(favoriteRateDestination("Delisted card", "USD")).toBeNull();
  });
  it("matches the exact card for admin filters across its currencies", () => {
    expect(matchingFavorites([favorite("iTunes US"), favorite("iTunes UK", "GBP")], "iTunes US")).toEqual([favorite("iTunes US")]);
  });
  it("permits exports for Super Admin and Team Lead only", () => {
    expect(canExportFavorites("super_admin")).toBe(true);
    expect(canExportFavorites("team_lead")).toBe(true);
    for (const role of ["agent", "finance"]) {
      expect(canExportFavorites(role)).toBe(false);
      expect(() => favoritesCsv(role, [], {})).toThrow();
    }
  });
  it("exports the same card filter with the saved currency", () => {
    const state = { APP: [favorite("iTunes US"), favorite("Steam US")], WA: [favorite("iTunes US")] };
    const csv = favoritesCsv("team_lead", [{ alias: "APP", channel: "trtc" }, { alias: "WA", channel: "whatsapp" }], state, "iTunes US");
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain('"Customer ID","Favorite card","Currency","Date added"');
    expect(csv).toContain('"APP","iTunes US","USD"');
    expect(csv).not.toContain("Steam"); expect(csv).not.toContain('"WA"');
  });
  it("migrates existing card-only session entries to the available currency", () => {
    sessionStorage.setItem("cardchat_card_favorites", JSON.stringify({ LEGACY: [{ card: "iTunes US", addedAt: "2026-12-23T09:00:00.000Z" }] }));
    expect(getFavoriteState().LEGACY).toEqual([favorite("iTunes US")]);
    sessionStorage.removeItem("cardchat_card_favorites");
  });
  it("retains favorites when session storage fails", () => {
    setCustomerFavorites("FALLBACK", [favorite("iTunes US")]);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
    setCustomerFavorites("FALLBACK", [favorite("Steam US")]);
    expect(getFavoriteState().FALLBACK).toEqual([favorite("Steam US")]);
    spy.mockRestore();
    setCustomerFavorites("FALLBACK", [favorite("Steam US")]);
  });
  it("updates the agent snapshot only when the conversation reopens", () => {
    setCustomerFavorites("TEST", [favorite("iTunes US")]);
    const view = render(<FavoriteCardsPanel alias="TEST" />);
    expect(screen.getByText("iTunes US · USD")).toBeInTheDocument();
    setCustomerFavorites("TEST", [favorite("Steam US")]);
    view.rerender(<FavoriteCardsPanel alias="TEST" />);
    expect(screen.queryByText("Steam US · USD")).not.toBeInTheDocument();
    cleanup(); render(<FavoriteCardsPanel alias="TEST" />);
    expect(screen.getByText("Steam US · USD")).toBeInTheDocument(); cleanup();
  });
});
