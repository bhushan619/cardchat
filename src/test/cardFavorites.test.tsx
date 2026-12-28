import { describe, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { addCardFavorite, removeCardFavorites, restoreCardFavorites, matchingFavorites, favoritesCsv, canExportFavorites, favoriteRateDestination, setCustomerFavorites, FAVORITES_LIMIT, getFavoriteState } from "@/lib/cardFavorites";
import FavoriteCardsPanel from "@/components/admin/FavoriteCardsPanel";
import { rateCards } from "@/lib/customerRateCatalog";
const favorite = (card: string) => ({ card, addedAt: "2026-12-23T09:00:00.000Z" });

describe("card-only favorites", () => {
  it("keeps each card separate without grouping iTunes as Apple", () => {
    const result = addCardFavorite([], "iTunes US", 0);
    expect(result.list).toEqual([{ card: "iTunes US", addedAt: "1970-01-01T00:00:00.000Z" }]);
    expect(addCardFavorite(result.list, "Apple").error).toBeTruthy();
  });
  it("saves one favorite per card regardless of currency", () => {
    const list = [favorite("iTunes US")];
    expect(addCardFavorite(list, "iTunes US").list).toBe(list);
  });
  it("allows the tenth but refuses the eleventh", () => {
    const nine = rateCards.slice(0, 9).map(favorite);
    const tenth = addCardFavorite(nine, rateCards[9]);
    expect(tenth.list).toHaveLength(10);
    expect(addCardFavorite(tenth.list, rateCards[10]).error).toContain("10");
    expect(FAVORITES_LIMIT).toBe(10);
  });
  it("removes several and restores original dates without duplicate records", () => {
    const list = [favorite("iTunes US"), favorite("Amazon US")];
    expect(removeCardFavorites(list, ["iTunes US", "Amazon US"])).toEqual([]);
    expect(restoreCardFavorites([list[1]], list)).toEqual([list[1], list[0]]);
  });
  it("opens the exact saved card and its rates without freezing currency or amount", () => {
    const url = new URL(favoriteRateDestination("Steam US")!, "http://local");
    expect(url.searchParams.get("card")).toBe("Steam US");
    expect(url.searchParams.get("ratesCard")).toBe("Steam US");
    expect(url.searchParams.has("amount")).toBe(false);
    expect(url.searchParams.has("ratesMode")).toBe(false);
    expect(favoriteRateDestination("Delisted card")).toBeNull();
  });
  it("matches the exact card, not a merged brand", () => {
    expect(matchingFavorites([favorite("iTunes US"), favorite("iTunes UK")], "iTunes US")).toEqual([favorite("iTunes US")]);
  });
  it("permits exports for Super Admin and Team Lead only", () => {
    expect(canExportFavorites("super_admin")).toBe(true);
    expect(canExportFavorites("team_lead")).toBe(true);
    for (const role of ["agent", "finance"]) {
      expect(canExportFavorites(role)).toBe(false);
      expect(() => favoritesCsv(role, [], {})).toThrow();
    }
  });
  it("exports the same card filter, one row per matching App favorite without currency", () => {
    const state = { APP: [favorite("iTunes US"), favorite("Steam US")], WA: [favorite("iTunes US")] };
    const csv = favoritesCsv("team_lead", [{ alias: "APP", channel: "trtc" }, { alias: "WA", channel: "whatsapp" }], state, "iTunes US");
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain('"APP","iTunes US"');
    expect(csv).not.toContain("Steam"); expect(csv).not.toContain('"WA"'); expect(csv).not.toContain("Currency");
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
    expect(screen.getByText("iTunes US")).toBeInTheDocument();
    setCustomerFavorites("TEST", [favorite("Steam US")]);
    view.rerender(<FavoriteCardsPanel alias="TEST" />);
    expect(screen.queryByText("Steam US")).not.toBeInTheDocument();
    cleanup(); render(<FavoriteCardsPanel alias="TEST" />);
    expect(screen.getByText("Steam US")).toBeInTheDocument(); cleanup();
  });
});
