import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CustomerSellV2 from "@/pages/customer/CustomerSellV2";
import HomeSheets from "@/components/customer/home/HomeSheets";
import { customerRates } from "@/lib/customerRateCatalog";
import { currencyName, formatName, hasSellCurrency, quoteFromHomeRate, SELL_ORDERS_KEY, sellCardName } from "@/lib/sellFlow";

afterEach(() => { cleanup(); sessionStorage.clear(); });
describe("direct self-service sale", () => {
  it("carries Home's amount into Your card value and recalculates before confirmation", () => {
    const rate = customerRates().find(r => r.card === "Razer Gold" && r.currency === "USD" && r.format === "E-Code")!;
    render(<MemoryRouter initialEntries={[{ pathname: "/customer/sell-v2", state: { directSaleRate: rate, directSaleAmount: 50 } }]}><CustomerSellV2 /></MemoryRouter>);
    const sale = within(screen.getByRole("heading", { name: "Sell Card" }).parentElement!.parentElement!);
    const value = sale.getByRole("textbox", { name: "Your card value" });
    expect(value).toHaveValue("50");
    expect(sale.getByText("Estimated Points")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Gift card code 1"), { target: { value: "CARD-ONE" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Confirm the quote" }));
    fireEvent.change(value, { target: { value: "75.5" } });
    expect(screen.getByRole("checkbox", { name: "Confirm the quote" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Confirm Sale" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Confirm the quote" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Sale" }));
    expect(JSON.parse(sessionStorage.getItem(SELL_ORDERS_KEY)!)[0]).toMatchObject({ value: 75.5, rate: rate.rate, total: Math.round(75.5 * rate.rate * 100) / 100 });
  });
  it("carries Calculator's amount into Sell Card and keeps edits in sync on Back", () => {
    render(<MemoryRouter><CustomerSellV2 /></MemoryRouter>);
    fireEvent.change(screen.getByRole("textbox", { name: "Your card value" }), { target: { value: "300" } });
    fireEvent.click(screen.getByRole("button", { name: "Sell Now" }));
    const sale = within(screen.getByRole("heading", { name: "Sell Card" }).parentElement!.parentElement!);
    const value = sale.getByRole("textbox", { name: "Your card value" });
    expect(value).toHaveValue("300");
    fireEvent.change(value, { target: { value: "" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Confirm the quote" }));
    expect(screen.getByRole("button", { name: "Confirm Sale" })).toBeDisabled();
    fireEvent.change(value, { target: { value: "150" } });
    fireEvent.click(within(screen.getByRole("heading", { name: "Sell Card" }).parentElement!).getByRole("button", { name: "Back" }));
    expect(within(screen.getByRole("heading", { name: "Rate Calculator" }).parentElement!.parentElement!).getByRole("textbox", { name: "Your card value" })).toHaveValue("150");
  });
  it("opens Sell Card with Home's quote, then places one order and opens details on confirmation", () => {
    const rate = customerRates().find(r => r.card === "Razer Gold" && r.currency === "USD" && r.format === "E-Code")!;
    render(<MemoryRouter initialEntries={[{ pathname: "/customer/sell-v2", state: { directSaleRate: rate, directSaleAmount: 50 } }]}><CustomerSellV2 /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Sell Card" })).toBeVisible();
    expect(JSON.parse(sessionStorage.getItem(SELL_ORDERS_KEY) ?? "[]")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Confirm Sale" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Gift card code 1"), { target: { value: "CARD-ONE" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Confirm the quote" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Sale" }));
    expect(screen.getByRole("heading", { name: "Order Details" })).toBeVisible();
    expect(screen.queryByRole("dialog", { name: "Sell this card" })).not.toBeInTheDocument();
    const orders = JSON.parse(sessionStorage.getItem(SELL_ORDERS_KEY)!);
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ cardId: "Razer Gold", value: 50, rate: rate.rate, total: 50 * rate.rate, agent: false });
    fireEvent.click(within(screen.getByRole("heading", { name: "Order Details" }).parentElement!).getByRole("button", { name: "My orders" }));
    expect(screen.getByRole("button", { name: `Order ${orders[0].id}` })).toBeVisible();
  });
  it("Sell now does not start an agent chat or submit an order from the Home modal", () => {
    const onSellNow = vi.fn(), onChat = vi.fn();
    render(<HomeSheets sheet="agent" rate={customerRates()[0]} currency="USD" onClose={vi.fn()} onApply={vi.fn()} onChat={onChat} onSellNow={onSellNow} />);
    fireEvent.click(screen.getByRole("button", { name: "Sell now" }));
    expect(onSellNow).toHaveBeenCalledTimes(1);
    expect(onChat).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Start Chat with Agent Shera" }));
    expect(onChat).toHaveBeenCalledWith("Agent Shera");
  });
  it("retains every supported Home card, currency, format and rate without reinterpreting old indexes", () => {
    for (const rate of customerRates()) {
      const quote = quoteFromHomeRate(rate, 100)!;
      expect(quote).not.toBeNull();
      expect(sellCardName(quote.brand)).toBe(rate.card);
      if (!hasSellCurrency(quote.brand)) {
        expect(currencyName(quote)).toBeUndefined();
        expect(quote.rate).toBe(0);
        continue;
      }
      expect(currencyName(quote)).toBe(rate.currency);
      expect(formatName(quote)).toBe(rate.format);
      expect(quote.total).toBe(rate.rate * 100);
    }
    expect(quoteFromHomeRate(undefined, 100)).toBeNull();
    expect(quoteFromHomeRate(customerRates()[0], 0)).toBeNull();
  });
  it("keeps a no-currency Home card on the calculator instead of opening Sell Card", () => {
    const rate = customerRates().find(r => r.card === "Nordstrom")!;
    render(<MemoryRouter initialEntries={[{ pathname: "/customer/sell-v2", state: { directSaleRate: rate, directSaleAmount: 100 } }]}><CustomerSellV2 /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Rate Calculator" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Sorry, Nordstrom is unavailable" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Sell Card" })).not.toBeInTheDocument();
  });
});